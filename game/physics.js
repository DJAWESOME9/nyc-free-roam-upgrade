'use strict';
// One metre per world unit. The local +X axis points right and -Z points forward.
// Flight, wheel and foot motion all use world-space velocity and fixed-size substeps.
const MPH_TO_MPS=.44704;
const vehicleLimits={car:[200,250],heli:[200,230]};
const trafficKnockdownTime=1.6;
// Permit movement out of an overlap when a walker steps into the player.
function walkerBlocks(x,z,X,Z,body,radius){
  const dx=X-body.x,dz=Z-body.z;
  return dx*dx+dz*dz<radius*radius&&dx*dx+dz*dz<(x-body.x)**2+(z-body.z)**2;
}
function createPhysics(city,p,life,callbacks={}) {
  const {abs,sin,cos,sign,min,max,hypot,exp,sqrt}=Math;
  const limit=(v,a,b)=>max(a,min(b,v));
  const damp=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt));
  const slow=(v,delta)=>sign(v)*max(0,abs(v)-delta);
  const allowed=callbacks.allowed||((x,z,r)=>city.ground(x,z)>=0&&city.obstacle(x,z,r)<=0);
  let mode,spin,yawRate,springV,hitDelay,reverseDelay,pedal,boostLevel,handbrakeSlip;
  const empty=[],grid=new Map(),treesByCell=new Map(),key=(i,j)=>i*1024+j;
  // Each cell includes a halo wider than the tail rotor. A single lookup covers
  // the whole vehicle even at cell boundaries, without scanning the skyline.
  function insert(box) {
    const {x,z,w,d}=box;
    const u=abs(box.u??1),v=abs(box.v??0);
    const reachX=w*u+d*v,reachZ=w*v+d*u;
    for(let i=Math.floor((x-reachX-9)/48);i<=Math.floor((x+reachX+9)/48);i++)
      for(let j=Math.floor((z-reachZ-9)/48);j<=Math.floor((z+reachZ+9)/48);j++){
        const id=key(i,j);
        if(!grid.has(id))grid.set(id,[]);
        grid.get(id).push(box);
      }
  }
  function nearby(x,z){return grid.get(key(Math.floor(x/48),Math.floor(z/48)))||empty;}
  const buildings=new Set(city.colliders||empty);
  for(const ob of buildings){insert(ob);if(ob.tank)insert(ob.tank)}
  for(const ob of city.props||empty)insert(ob);
  for(const ob of city.fittings||empty)insert(ob);
  city.nearbyBuildings=(x,z)=>nearby(x,z).filter(ob=>buildings.has(ob));
  for(const rail of city.rails||empty)insert(rail);
  // Thin street things a skateboard can clip: hydrants, poles, trunks, cans,
  // signs and benches. Low ones can be jumped. Returns what is in the way of the
  // step from (x0,z0) to (x1,z1) at board height y, or null.
  const hydrantCells=new Map(),cell=(x,z)=>key(Math.floor(x/48),Math.floor(z/48));
  for(const h of city.hydrants||empty){const id=cell(h[0],h[1]);if(!hydrantCells.has(id))hydrantCells.set(id,[]);hydrantCells.get(id).push(h)}
  city.streetHit=(x0,z0,x1,z1,y,r=.24)=>{
    const steps=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)/.15));
    for(let n=1;n<=steps;n++){
      const x=x0+(x1-x0)*n/steps,z=z0+(z1-z0)*n/steps,i=Math.floor(x/48),j=Math.floor(z/48);
      // Something already overlapping the start never pins the board there.
      const inside=test=>test(x,z)&&!test(x0,z0);
      for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
        const id=key(i+dx,j+dz);
        for(const [a,b,base] of hydrantCells.get(id)||empty)
          if(y<base+.9&&y>base-1&&inside((u,v)=>Math.hypot(u-a,v-b)<.24+r))return 'a hydrant';
        for(const [a,b] of treesByCell.get(id)||empty)
          if(inside((u,v)=>Math.hypot(u-a,v-b)<.2+r))return 'a pole';
      }
      for(const ob of nearby(x,z)){
        if(!ob.breakSpeed||ob.broken||y+.25>=ob.h||y+1.35<ob.base)continue;
        const c=ob.u??1,s=ob.v??0;
        if(inside((a,b)=>{const dx=a-ob.x,dz=b-ob.z;return Math.abs(dx*c+dz*s)<ob.w+r&&Math.abs(dz*c-dx*s)<ob.d+r}))
          return ob.w<.2?'a signpost':ob.w<.5&&ob.d<.5?'a trash can':'street furniture';
      }
    }
    return null;
  };
  let bridgeLift=0;function solid(x,z,w,d,h,base=-5,belowDeck=false){insert({x,z,w,d,belowDeck,h:h+bridgeLift,base:base+bridgeLift});}
  for(const [x,z,h] of [...(city.forest||empty),...(city.trees||empty),...(city.lampPosts||empty)]){
    const id=key(Math.floor(x/48),Math.floor(z/48));
    if(!treesByCell.has(id))treesByCell.set(id,[]);
    treesByCell.get(id).push([x,z]);solid(x,z,.19,.19,upland(x,z)+h*.84,upland(x,z)-.2);
  }


  // Model open spans rather than filling everything below the suspension
  // cables. This leaves the road, tower portals and shipping channels usable.
  for(const b of city.bridges||empty){
    bridgeLift=b.heightAt(b.x1);const {x1,x2,z}=b,heightAt=x=>b.heightAt(x)-bridgeLift,L=x2-x1,bk=b.kind==='brooklyn';
    const saddle=bk?86.6:103,truss=bk?4.4:7.4;
    for(const side of [-1,1]){
      const tower=x1+L*(side<0?.3:.7),anchor=tower+side*.145*L;
      const inset=b.kind==="queensboro"&&side<0?9:0;
      solid(anchor+inset/2,z,11.5-inset/2,16,heightAt(anchor)-1.3,-5,true);
      for(const s of [-1,1]){
        solid(anchor,z+s*14.2,10.3,2.65,heightAt(anchor)+7.5,heightAt(anchor)-2);
        solid(tower,z+s*(bk?16.3:15.4),bk?6.3:4.6,3,bk?87:109);
      }
      if(b.kind==='gwb'){
        for(const h of [-65,-24,22,70,102])solid(tower,z,6.5,13,h+1,h-5);
      }else if(bk){
        solid(tower,z,8.35,19.7,33);
        solid(tower,z,6.4,15.5,46.3,43.75);
        solid(tower,z,6.3,2.65,81,46);
        solid(tower,z,6.9,19.6,86.7,74.5);
      }else{
        solid(tower,z,9.7,21,9);
        for(const h of [15,25,54,76,98])solid(tower,z,4.3,15.5,h+.94,h-.94);
      }
      for(let j=1;j<=4;j++){
        const x=(side<0?x1:x2)-side*L*j*.037+(b.kind==="queensboro"&&side<0&&j===4?10:0),H=heightAt(x)-truss;
        if(H>1)for(const s of [-1,1])solid(x,z+8.8*s,2.3,2.3,H);
      }
    }
    const steps=Math.ceil(L/5),span=L/steps;
    for(let j=0;j<steps;j++){
      const f=(j+.5)/steps,x=x1+f*L,h=heightAt(x),u=min(f,1-f);
      let cable=h+1.6;
      if(u>=.3)cable=41.4+(saddle-41.4)*((.5-u)/.2)**2;
      else if(u>.155){
        const a=heightAt(x1+L*.155)+6.8,t=(u-.155)/.145;
        cable=a+(saddle-a)*(.43*t+.57*t*t);
      }
      if((bk||b.kind==='manhattan')&&x>x2-10)continue;
      for(const s of [-1,1])if(!(b.kind==="queensboro"&&s===1&&Math.abs(x-islandRamp.x)<17))solid(x,z+13.25*s,span*.51,.55,cable+.35,h-truss-.3);
    }
  }
  bridgeLift=0;
  if(!city.real)for(let z=islandRamp.start+9;z<islandRamp.end-2;z+=2){
    const h=rampHeight(islandRamp.x,z);
    for(const side of [-1,1])solid(islandRamp.x+side*islandRamp.width/2,z,.16,1.02,h+.72,h-.85);
  }
  // Ground height may mean a bridge deck or the water below it. The lake
  // uses the same map sentinel as the sea but is rendered at park elevation.
  function terrain(x,z,y){
    let h=city.ground(x,z),water=h<0;
    const bridge=city.crossing(x,z,13.2);
    if(bridge){
      h=bridge.heightAt(x);water=false;
      if(y<h-1.6){water=!city.onLand(x,z);h=water?-3:0;}
    }else if(water&&city.onLand(x,z))h=.265;
    const roof=city.obstacle(x,z,1.26);
    if(roof>h&&roof<=y+.03){h=roof;water=false;}
    return {h,water};
  }
  let loop=null,jumpFlight=null,pullTime=0,planeRadius=0,barrel=null;
  function startLoop(side=0){
    if(loop||barrel||p.mode!==2||p.paused||p.crashed||!p.health||p.grounded)return;
    if(p.plane){
      if(side&&p.speed>=32&&!p.loopPitch)barrel={side,time:0,bank:p.roll};
      return;
    }
    loop={side,forward:limit(p.speed,18,84),x:p.x,y:p.y,z:p.z,time:0,radius:limit(p.speed*.4,15,28),pitch:p.tilt,roll:p.roll};
    yawRate=0;
  }
  function flyLoop(dt){
    if(loop.side){
      // Helical path around a horizontal axis. Ease in and out upright.
      const u=min(1,(loop.time+=dt)/1.9),a=2*Math.PI*u*u*(3-2*u);
      const rate=12*Math.PI*u*(1-u)/1.9,s=sin(p.yaw),c=cos(p.yaw);
      const offset=loop.side*8*sin(a),forward=loop.forward*1.9*u;
      const x=loop.x+s*forward+c*offset,z=loop.z-c*forward+s*offset,y=loop.y+8*(1-cos(a));
      const surface=terrain(x,z,y);
      if(y<=surface.h||blocked(x,z,y,s,c)||city.obstacle(x,z,6)>y+1-6*abs(sin(a)))return crash(surface.water&&y<=surface.h);
      const lateral=loop.side*8*cos(a)*rate;
      p.x=x;p.y=y;p.z=z;p.clearance=y-surface.h;p.speed=loop.forward;
      p.vx=s*p.speed+c*lateral;p.vy=8*sin(a)*rate;p.vz=-c*p.speed+s*lateral;
      p.roll=loop.roll*(1-u)-loop.side*a;p.tilt=loop.pitch*(1-u);
      if(u===1){p.roll=0;loop=null}
      return;
    }
    const u=min(1,(loop.time+=dt)/2.4),angle=u*2*Math.PI;
    const s=sin(p.yaw),c=cos(p.yaw),forward=loop.radius*sin(angle);
    const x=loop.x+s*forward,z=loop.z-c*forward,y=loop.y+loop.radius*(1-cos(angle));
    const surface=terrain(x,z,y);
    if(y<=surface.h||blocked(x,z,y,s,c)||city.obstacle(x,z,6)>y+1-6*abs(sin(angle)))return crash(surface.water&&y<=surface.h);
    p.speed=loop.radius*2*Math.PI/2.4*cos(angle);
    p.vx=s*p.speed;p.vz=-c*p.speed;p.vy=loop.radius*2*Math.PI/2.4*sin(angle);
    p.x=x;p.y=y;p.z=z;p.clearance=y-surface.h;
    p.tilt=angle+loop.pitch*(1-u);p.roll=loop.roll*(1-u);
    if(u===1){loop=null;p.tilt=0}
  }
  function reset(){
    jumpFlight=null;loop=null;pullTime=p.loopPitch=0;barrel=null;
    mode=p.mode;spin=yawRate=springV=hitDelay=reverseDelay=pedal=boostLevel=handbrakeSlip=0;
    Object.assign(p,{vx:0,vy:0,vz:0,speed:0,throttle:0,tilt:0,roll:0,steer:0,accel:0,lateral:0,
      braking:false,slip:0,damage:0,crashDamage:null,disabled:false,crashed:false,suspension:0,
      clearance:0,landing:0,knockdown:0,bodyFall:null,grounded:true});
    if(mode===2){
      const surface=terrain(p.x,p.z,p.y);
      p.clearance=max(0,p.y-surface.h);p.grounded=!surface.water&&p.clearance<.001;
    }else{
      if(!p.roofWalk||mode!==0)p.y=city.ground(p.x,p.z);
      if(mode===1)wheels(0);
    }
  }

  function hitsProp(x,z,radius,y=p.y){
    for(const ob of nearby(x,z)){
      if(!ob.breakSpeed||ob.broken||y+.38>=ob.h||y+1.35<ob.base)continue;
      const dx=x-ob.x,dz=z-ob.z,u=ob.u??1,v=ob.v??0;
      if(abs(dx*u+dz*v)<ob.w+radius&&abs(dz*u-dx*v)<ob.d+radius)return true;
    }
    return false;
  }
  function hitsPost(x,z){
    for(const ob of nearby(x,z))if(!ob.breakSpeed&&ob.w<.25&&ob.d<.25&&abs(ob.x-x)<.5&&abs(ob.z-z)<.5)return true;
    return false;
  }
  function freeFoot(x,z,y=p.y){
    return !hitsPost(x,z)&&!hitsProp(x,z,.35,y)&&allowed(x,z,.35)&&!treeAt(x,z);
  }
  function unstickFoot(x,z,y=p.y,bx=0,bz=0){
    if(freeFoot(x,z,y))return {x,z};
    const base=hypot(bx,bz)>.001?Math.atan2(bz,bx):0;
    for(let r=.1;r<=1.8;r+=.1)
      for(let i=0;i<16;i++){
        const a=base+(i%2?-1:1)*Math.ceil(i/2)*Math.PI/8;
        const X=x+cos(a)*r,Z=z+sin(a)*r;
        if(freeFoot(X,Z,y))return {x:X,z:Z};
      }
    return {x,z};
  }
  city.freeFoot=freeFoot;
  city.unstickFoot=unstickFoot;

  function knockDown(nx,nz,speed,lift){
    const strength=limit(speed/11,0,1);
    p.bodyFall={heading:Math.atan2(nx,-nz),age:0,strength,landing:0};
    p.knockdown=trafficKnockdownTime;
    p.vx=nx*speed;p.vz=nz*speed;
    p.vy=max(p.vy||0,lift);
    if(p.vy>.1)p.grounded=false;
    p.sitting=null;p.crouchOn=false;p.chute=false;
  }

  function tumble(dt){
    const fall=p.bodyFall;
    fall.age+=dt;
    const drag=exp(-(p.grounded?9:.7)*dt);
    p.vx*=drag;p.vz*=drag;
    const x=p.x+p.vx*dt,z=p.z+p.vz*dt;
    if(allowed(x,p.z,.35)&&!hitsProp(x,p.z,.35)&&!treeAt(x,p.z))p.x=x;
    else p.vx*=-.18;
    if(allowed(p.x,z,.35)&&!hitsProp(p.x,z,.35)&&!treeAt(p.x,z))p.z=z;
    else p.vz*=-.18;
    const floor=city.ground(p.x,p.z,p.y);
    p.y+=p.vy*dt-7.7*dt*dt;p.vy-=15.4*dt;
    if(p.y<=floor){
      if(!p.grounded)fall.landing=fall.age;
      p.y=floor;p.vy=0;p.grounded=true;
    }else p.grounded=false;
    p.clearance=p.y-floor;p.speed=hypot(p.vx,p.vz);
    p.knockdown=max(p.grounded?0:.46,p.knockdown-dt);
    if(p.health&&!p.knockdown)p.bodyFall=null;
  }

  function walk(dt,dir,turn,boost,jump,strafe=0,walkingTarget){
    if(p.bodyFall){tumble(dt);return}
    function hitsWalker(X,Z,pace){
      for(const a of life.footTargets||empty){
        const ped=a.ped;
        if(ped.impact||p.y>=a.y+1.36*(ped.sz||1)||p.y+1.36<=a.y)continue;
        if(!walkerBlocks(p.x,p.z,X,Z,a,.32+.31*(ped.sz||1)))continue;
        life.bumpWalker?.(a,p,pace);
        return true;
      }
      return false;
    }
    const down=p.knockdown>0;
    if(down){
      p.knockdown=max(0,p.knockdown-dt);
      dir=turn=strafe=0;boost=jump=false;
    }
    if(jump&&p.grounded){p.vy=4.35;p.grounded=false;p.landing=0}
    let paceLimit=boost?8.25+(p.fit||0)*.4:2.75;
    if(walkingTarget&&p.grounded){
      const {x,z,fx,fz,ped,speed=0}=walkingTarget;
      const dx=x-p.x,dz=z-p.z,distance=hypot(dx,dz)||.001;
      const yaw=p.yaw+turn*2.18*dt;
      const forwardX=sin(yaw),forwardZ=-cos(yaw);
      const toward=((dir*forwardX-strafe*forwardZ)*dx+(dir*forwardZ+strafe*forwardX)*dz)/
        (distance*(hypot(dir,strafe)||1));
      const buffer=.55+.31*(ped.sz||1);
      const gap=distance-buffer;
      // Catch up under the player's own input and match the walker once alongside.
      paceLimit=limit(max(.65,speed)+max(0,distance-1.2)*max(0,toward)*1.6,.65,4);
      if(toward>.01){
        const movingAway=speed*((fx||0)*dx+(fz||0)*dz)/distance;
        paceLimit=min(paceLimit,max(0,movingAway+gap*4)/toward);
      }
      const current=hypot(p.vx,p.vz);
      if(current>paceLimit){
        p.vx*=paceLimit/current;p.vz*=paceLimit/current;
      }
    }
    const lateralSpeed=strafe*paceLimit;
    if(p.roofWalk){
      p.yaw+=turn*(p.chute?1.42:2.18)*dt;
      const s=sin(p.yaw),c=cos(p.yaw),speed=p.chute?10+dir*6:dir*paceLimit;
      const steer=p.grounded||p.chute?7:1.05;
      p.vx=damp(p.vx,s*speed+c*lateralSpeed,steer,dt);p.vz=damp(p.vz,-c*speed+s*lateralSpeed,steer,dt);
      const x=p.x+p.vx*dt,z=p.z+p.vz*dt;
      const pace=hypot(p.vx,p.vz);
      if(city.obstacle(x,p.z,.18)<=p.y+.38&&!hitsProp(x,p.z,.18)&&!hitsWalker(x,p.z,pace))p.x=x;else p.vx=0;
      if(city.obstacle(p.x,z,.18)<=p.y+.38&&!hitsProp(p.x,z,.18)&&!hitsWalker(p.x,z,pace))p.z=z;else p.vz=0;
      const roof=city.obstacle(p.x,p.z),street=city.ground(p.x,p.z,p.y);
      const floor=max(street,roof);
      p.vy=p.chute?max(-5,p.vy-12*dt):p.vy-15.4*dt;
      p.y+=p.vy*dt;p.speed=speed;
      if(p.y<=floor&&p.vy<=0){
       if(p.vy< -11)callbacks.hurt?.(min(100,(-p.vy-11)*5));
       p.y=floor;p.grounded=true;p.vy=0;p.chute=false;
       p.roofWalk=roof>street+.4;
       if(floor<0&&!tunnelAt(p.x,p.z))callbacks.hurt?.(100);
      }else p.grounded=false;
      p.clearance=p.y-floor;
      return;
    }
    p.yaw+=turn*2.18*dt;
    // Wading is slow going.
    const wade=city.real&&typeof pondAt==='function'&&pondAt(p.x,p.z)?.55:1;
    const s=sin(p.yaw),c=cos(p.yaw),speed=dir*paceLimit*wade;
    const k=down?6:p.grounded?(dir||strafe?12:17):1.05;
    p.vx=damp(p.vx,s*speed+c*lateralSpeed,k,dt);p.vz=damp(p.vz,-c*speed+s*lateralSpeed,k,dt);
    let x=p.x+dt*p.vx,z=p.z+dt*p.vz;
    const pace=hypot(p.vx,p.vz);
    if(!hitsPost(x,p.z)&&!hitsProp(x,p.z,.35)&&allowed(x,p.z,.35)&&!treeAt(x,p.z)&&!hitsWalker(x,p.z,pace))p.x=x;else p.vx=0;
    if(!hitsPost(p.x,z)&&!hitsProp(p.x,z,.35)&&allowed(p.x,z,.35)&&!treeAt(p.x,z)&&!hitsWalker(p.x,z,pace))p.z=z;else p.vz=0;
    for(const car of life.nearby||empty){
      if(abs(p.y-car.y)>1.5)continue;
      const dx=p.x-car.x,dz=p.z-car.z,cs=cos(car.yaw),sn=sin(car.yaw);
      const lx=dx*cs+dz*sn,lz=-dx*sn+dz*cs;
      const qx=limit(lx,-1.35,1.35),qz=limit(lz,-2.65,2.65);
      const ex=lx-qx,ez=lz-qz,dist=hypot(ex,ez);
      if(dist>=.36)continue;
      let nx,nz;
      if(dist>.0001){nx=(ex*cs-ez*sn)/dist;nz=(ex*sn+ez*cs)/dist;}
      else if(abs(lx/1.35)>abs(lz/2.65)){nx=sign(lx||1)*cs;nz=sign(lx||1)*sn;}
      else{nx=-sign(lz||1)*sn;nz=sign(lz||1)*cs;}
      const push=.36-dist+.005;
      if(allowed(p.x+nx*push,p.z+nz*push,.35)&&!hitsProp(p.x+nx*push,p.z+nz*push,.35)&&!treeAt(p.x+nx*push,p.z+nz*push)){
        p.x+=nx*push;p.z+=nz*push;
      }
      const closing=(p.vx-(car.vx||0))*nx+(p.vz-(car.vz||0))*nz;
      if(closing<0){
        const impactSpeed=(car.vx||0)*nx+(car.vz||0)*nz;
        const damaging=lz<2.65&&impactSpeed>=7&&closing<=-7;
        const speed=min(impactSpeed,-closing);
        if(damaging)callbacks.hurt?.((speed-2)*3,{x:p.x-nx,z:p.z-nz});
        p.vx-=nx*closing*.72;p.vz-=nz*closing*.72;
        if(!down&&damaging){
          const view=p.yaw+(p.orbit||0);
          p.yaw=Math.atan2(-nx,nz);
          p.orbit=Math.atan2(sin(view-p.yaw),cos(view-p.yaw));
          knockDown(nx,nz,min(13,speed*.62),min(5.2,.8+speed*.072));
        }
      }
      break;
    }
    if(p.bodyFall)return;
    const h=city.ground(p.x,p.z,p.y);
    p.y+=p.vy*dt-7.7*dt*dt;p.vy-=15.4*dt;
    if(p.y<=h||(p.grounded&&p.y-h<.28)){p.y=h;p.vy=0;p.grounded=true;}
    else p.grounded=false;
    p.clearance=p.y-h;p.speed=p.vx*s-p.vz*c;
    if(abs(p.speed)<.012)p.speed=0;
  }

  function treeAt(x,z){
    const i=Math.floor(x/48),j=Math.floor(z/48);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)
      for(const tree of treesByCell.get(key(i+dx,j+dz))||empty)
        if(hypot(x-tree[0],z-tree[1])<.68)return true;
    return false;
  }

  // Four tyre patches give a gradual pitch change at curbs and cresting ramps.
  // The body is sprung independently, so a wheel strikes the curb first.
  function wheels(dt){
    const s=sin(p.yaw),c=cos(p.yaw),x=p.x,z=p.z;
    const a=1.41*s,b=1.41*c,u=.86*c,v=.86*s;
    // Keep wheels on the current deck when one tyre crosses a ramp edge.
    const center=city.ground(x,z,p.y);
    function contact(X,Z){
      const height=city.ground(X,Z,center);
      return abs(height-center)>.85?center:height;
    }
    const fl=contact(x+a-u,z-b-v),fr=contact(x+a+u,z-b+v);
    const rl=contact(x-a-u,z+b-v),rr=contact(x-a+u,z+b+v);
    let front=(fl+fr)*.5,rear=(rl+rr)*.5;
    const bank=Math.atan((fr+rr-fl-rl)/3.44);
    p.roll=dt?damp(p.roll,bank,22,dt):bank;
    const h=(front+rear)*.5,grade=Math.atan((front-rear)/2.82),delta=h-p.y;
    if(dt){
      p.suspension-=limit((delta-p.vy*dt)*.47,-.055,.055);
      springV+=(-180*p.suspension-14*springV)*dt;
      p.suspension=limit(p.suspension+springV*dt,-.078,.078);
      p.vy=damp(p.vy,limit(delta/dt,-6,6),16,dt);
      p.tilt=damp(p.tilt,grade,24,dt);
    }else p.tilt=grade;
    p.y=h;
  }

  function damageRunningGear(x,z,strength,endWeight,landing=false){
    const old=p.crashDamage;
    const wheelLoad=(side,axle)=>strength*(landing?limit(.7+side*x*.35+axle*z*.24,.12,1.3):
      max(0,1-abs(x-side*.88)/1.16)*max(0,1-abs(z-axle*1.42)/1.38)*1.85);
    p.crashDamage={
      engine:min(1,(old?.engine||0)+strength*max(0,(-z-.75)/1.55)*1.25*endWeight),
      fl:min(1,(old?.fl||0)+wheelLoad(-1,-1)),
      fr:min(1,(old?.fr||0)+wheelLoad(1,-1)),
      rl:min(1,(old?.rl||0)+wheelLoad(-1,1)),
      rr:min(1,(old?.rr||0)+wheelLoad(1,1))
    };
    // A hard blow near a wheel can flatten that tire as well as bend the suspension.
    if(!landing&&strength>=.26&&abs(x)>.65&&abs(abs(z)-1.42)<.68){
      p.tireMask=(p.flatTires?p.tireMask||15:0)|((x<0?1:2)<<(z<0?0:2));
      p.flatTires=true;
    }
  }

  // Closing speed drives dents. Sliding along the side can scuff the paint.
  function impulse(nx,nz,other=null,contact=null,surface=null,breaking=false){
    const breakSpeed=breaking?surface.breakSpeed:0;
    const s=sin(p.yaw),c=cos(p.yaw);
    const right=-nx*c-nz*s,back=nx*s-nz*c;
    const bike=garageCars[p.carStyle||0]?.bike&&!p.workRig;
    const halfWidth=bike?.42:.99,halfLength=bike?1.15:2.3;
    const localX=abs(right)>.16?sign(right)*halfWidth:
      limit(contact?contact.x*c+contact.z*s:0,-halfWidth,halfWidth);
    const localZ=abs(back)>.16?sign(back)*halfLength:
      limit(contact?contact.z*c-contact.x*s:0,-halfLength,halfLength);
    const armX=localX*c-localZ*s,armZ=localX*s+localZ*c;
    const arm=armX*nz-armZ*nx;
    const vx=p.vx,vz=p.vz,dx=vx-(other?.vx||0),dz=vz-(other?.vz||0);
    const closing=-dx*nx-dz*nz-(spin+yawRate)*arm;
    if(closing<=0)return;
    const restitution=closing>3?.23:.025;
    const resistance=min(1,breakSpeed/8);
    const j=(breakSpeed?.18*resistance:1+restitution)*closing/((other?1.9:1)+arm*arm*.16);
    const tangential=dx*nz-dz*nx;
    const friction=limit(tangential*.17,-j*.33,j*.33);
    const jx=nx*j-nz*friction,jz=nz*j+nx*friction;
    p.vx+=jx;p.vz+=jz;
    spin=limit(spin+arm*j*.135,-2.75,2.75);
    if(other)other.kick?.(-jx*.9,-jz*.9);
    if(hitDelay>0||p.disabled)return;
    const slide=abs(tangential);
    const smallProp=surface&&!other&&!surface.rail&&!buildings.has(surface)&&max(surface.w,surface.d)<.8;
    const severity=breaking?min(6,closing*.22)*resistance:closing*(other ? .685 : surface?.rail ? .82 : 1);
    const strength=closing>=(smallProp?20:8)?min(1-p.damage,(max(0,severity-1.6)/(p.armor?58:42))**1.44):0;
    const scrape=!breaking&&!smallProp&&closing>=1.8&&abs(right)>.55?
      limit((slide-1.35*closing)/27,0,.38):0;
    if(strength<.003&&scrape<.035)return;
    p.damage=min(1,p.damage+strength+scrape*.045);
    p.disabled=p.damage>=.999;
    if(p.disabled)p.damage=1;
    const endWeight=abs(back)/(abs(right)+abs(back));
    if(strength>0){damageRunningGear(localX,localZ,strength,endWeight);springV-=min(1.35,closing*.055)}
    const glassShock=limit((severity-6)/26,0,1)*((smallProp||surface?.rail) ? .45 : 1);
    const height=Number.isFinite(surface?.h)?limit(surface.h-p.y-.12,.14,.65):.65;
    const targetPoint=other&&contact?{x:p.x+contact.x,z:p.z+contact.z}:null;
    hitDelay=.115;
    callbacks.impact?.({x:p.x+armX,y:p.y+height,z:p.z+armZ,vx,vy:p.vy,vz,
      localX,localZ,strength,glassShock,other,targetPoint,impactKind:surface?.impactKind,
      impactSpeed:closing,slide,profile:{height,scrape,endWeight}});
  }
  // Separating-axis test for two oriented rectangles. The dynamic hull follows
  // the visible bumpers, even when the car is yawed sideways during a slide.
  function carContact(ob,traffic){
    // A monster truck drives over traffic instead of bouncing off it.
    if(traffic&&garageCars[p.carStyle||0]?.monster&&!p.workRig)return;
    if(ob.broken||ob.belowDeck&&city.crossing(p.x,p.z,10))return;
    const dx=p.x-ob.x,dz=p.z-ob.z,w=traffic?1:ob.w,d=traffic?2.32:ob.d;
    if(traffic?abs(p.y-ob.y)>1.45:(p.y>=ob.h||p.y+1.42<(ob.base??-5)))return;
    const s=sin(p.yaw),c=cos(p.yaw),u=traffic?cos(ob.yaw):ob.u??1,v=traffic?sin(ob.yaw):ob.v??0;
    const bike=garageCars[p.carStyle||0]?.bike&&!p.workRig;
    const halfWidth=bike?.42:.99,halfLength=bike?1.15:2.3;
    const extentX=w*abs(u)+d*abs(v)+halfWidth*abs(c)+halfLength*abs(s);
    const extentZ=w*abs(v)+d*abs(u)+halfWidth*abs(s)+halfLength*abs(c);
    if(abs(dx)>=extentX||abs(dz)>=extentZ)return;
    let depth=Infinity,nx=0,nz=0;
    function overlap(x,z){
      const dist=x*dx+z*dz;
      const penetration=abs(c*x+s*z)*halfWidth+abs(c*z-s*x)*halfLength+
        w*abs(u*x+v*z)+d*abs(u*z-v*x)-abs(dist);
      if(penetration<=0)return false;
      if(penetration<depth){
        const dir=dist<0?-1:1;
        depth=penetration;nx=x*dir;nz=z*dir;
      }
      return true;
    }
    if(!overlap(u,v)||!overlap(-v,u)||!overlap(c,s)||!overlap(-s,c))return;
    // Use the middle of the overlapping faces along the contact tangent.
    const tx=-nz,tz=nx;
    const center=-dx*tx-dz*tz;
    const playerSpan=halfWidth*abs(c*tx+s*tz)+halfLength*abs(c*tz-s*tx);
    const otherSpan=w*abs(u*tx+v*tz)+d*abs(u*tz-v*tx);
    const tangent=(max(-playerSpan,center-otherSpan)+min(playerSpan,center+otherSpan))*.5;
    const closing=-nx*p.vx-nz*p.vz;
    const reach=halfWidth*abs(c*nx+s*nz)+halfLength*abs(c*nz-s*nx);
    const contact={x:tx*tangent-nx*reach,z:tz*tangent-nz*reach};
    if(!traffic&&ob.breakSpeed&&closing>=ob.breakSpeed){
      ob.breakApart(nx,nz,closing);
      impulse(nx,nz,null,contact,ob,true);
      return;
    }
    // Never teleport a newly spawned vehicle a full car length just because a
    // traffic lane was occupied. Overlap correction is bounded during contact.
    const correction=traffic?min(.17,depth*.61+.002):ob.rail?depth+.002:min(.7,depth+.002);
    p.x+=nx*correction;p.z+=nz*correction;
    if(!traffic&&!ob.breakSpeed&&buildings.has(ob))callbacks.building?.(ob,closing);
    impulse(nx,nz,traffic&&!ob.wreck?ob:null,contact,ob);
  }
  function airborneCar(dt){
    if(jumpFlight)jumpFlight.seconds+=dt;
    p.vy-=9.81*dt;
    p.x+=p.vx*dt;
    p.z+=p.vz*dt;
    p.y+=p.vy*dt;
    p.yaw+=spin*dt;spin*=exp(-1.35*dt);
    for(const ob of nearby(p.x,p.z))carContact(ob,false);
    for(const ob of life.nearby||empty)carContact(ob,true);
    p.speed=p.vx*sin(p.yaw)-p.vz*cos(p.yaw);
    const floor=city.ground(p.x,p.z,p.y);
    p.tilt=damp(p.tilt,limit(Math.atan2(p.vy,max(8,abs(p.speed))),-.65,.42),3,dt);
    p.clearance=max(0,p.y-floor);
    if(p.y>floor||p.vy>0)return;
    p.y=floor;
    if(floor<0&&!tunnelAt(p.x,p.z))return crash(true);
    if(jumpFlight){
      const distance=hypot(p.x-jumpFlight.x,p.z-jumpFlight.z);
      callbacks.landed?.(distance,jumpFlight.seconds);
      jumpFlight=null;
    }
    const strength=limit((-p.vy-8)/26,0,1);
    if(strength>0){
      p.damage=min(1,p.damage+strength*.75);
      p.disabled=p.damage>=1;
      const localX=limit(-p.roll*3,-.85,.85),localZ=limit(p.tilt*2.2,-1.4,1.4);
      damageRunningGear(localX,localZ,strength,0,true);
      callbacks.impact?.({x:p.x,y:p.y+.3,z:p.z,vx:p.vx,vy:p.vy,vz:p.vz,
        localX,localZ,strength,glassShock:max(0,strength-.48)*.62,impactSpeed:-p.vy,slide:0,
        profile:{height:.16,landing:true}});
    }
    p.grounded=true;p.vy=0;p.suspension=-.07;
  }
  function car(dt,dir,turn,boost,brake){
    if(!p.grounded)return airborneCar(dt);
    const oldX=p.x,oldZ=p.z,oldVx=p.vx,oldVz=p.vz;
    const speed=abs(p.speed),wear=p.damage,drive=p.disabled?0:dir;
    const bridge=city.crossing(p.x,p.z,13);
    const road=city.real?city.closest(p.x,p.z,true):null;
    const offRoad=city.real?(!road||road.d>road.r.width*.5+.4):!bridge&&!city.highway(p.x,p.z,p.y)&&rampHeight(p.x,p.z)===null&&city.ground(p.x,p.z,p.y)-upland(p.x,p.z)>.1;
    // Bits from low to high are front left, front right, rear left, rear right.
    const mask=p.flatTires?p.tireMask||15:0;
    const fl=mask&1,fr=(mask>>1)&1,rl=(mask>>2)&1,rr=(mask>>3)&1;
    const flats=fl+fr+rl+rr;
    const damage=p.crashDamage;
    const frontAxle=damage?(damage.fl+damage.fr)*.5:0;
    const rearAxle=damage?(damage.rl+damage.rr)*.5:0;
    const alignment=damage?(damage.fr-damage.fl)*.29+(damage.rr-damage.rl)*.13:0;
    const engineDamage=damage?.engine||0;
    const grip=(p.weather==='Rain'?.83:1)*(p.sport?1.18:1)*(1-.155*flats)*(offRoad?.68:1)*(1-.23*wear)*(1-.17*frontAxle-.12*rearAxle);
    const drift=brake&&abs(turn)>.13&&speed>3;
    handbrakeSlip=damp(handbrakeSlip,drift?1:0,drift?18:7,dt);
    const reversing=drive*p.speed<-.1;
    if(reversing&&speed>.45)reverseDelay=.115;
    else reverseDelay=max(0,reverseDelay-dt);
    p.braking=!!(brake||reversing||reverseDelay>0||p.disabled);
    // Fade steering assistance as the handbrake breaks rear traction.
    const mph=speed/MPH_TO_MPS;
    const agility=limit((60-mph)/30,0,1)*(1-handbrakeSlip);
    const fast=limit((mph-30)/120,0,1);
    const cornering=fast*(2-fast)*(1-handbrakeSlip);
    // Give small stick movements more travel. Ramp keyboard inputs progressively
    // and unwind quickly on release so tapping a key does not keep turning.
    const high=speed*speed/(speed*speed+18*18);
    const input=turn*(.68+.32*turn*turn);
    const pull=(alignment+(fr-fl)*.105+(rr-rl)*.036)*min(1,speed/9);
    const targetSteer=limit(input*(1-.16*(fl+fr))*(1-.31*frontAxle)+pull,-1,1);
    const unwind=abs(targetSteer)<abs(p.steer)||targetSteer*p.steer<0;
    const response=fl+fr?5:unwind?13:drift?11:8.4-3.6*high;
    p.steer=damp(p.steer,targetSteer,response,dt);
    const model=garageCars[p.carStyle||0];
    const heavy=p.workRig==='bus'?.45:p.workRig==='tow'?.53:p.workRig?.62:1;
    const rubber=model.grip*(p.tuneGrip||1);
    const lateralLimit=(18+14*handbrakeSlip+6*agility+46*cornering)*rubber;
    const lock=min(speed*(.195+.08*agility),1.65+.49*agility,lateralLimit/(speed+1))*Math.sqrt(heavy);
    yawRate=damp(yawRate,p.steer*sign(p.speed)*lock*(1-.18*high+handbrakeSlip*.26)*(.65+.35*min(1,grip)),unwind?15:11,dt);
    p.yaw+=(yawRate+spin)*dt;spin*=exp(-2.8*dt);
    const s=sin(p.yaw),c=cos(p.yaw);
    let forward=p.vx*s-p.vz*c,side=p.vx*c+p.vz*s;
    const engine=(1-.13*flats)*(1-.63*wear**1.6)*(1-.62*engineDamage)*(offRoad?.74:1);
    // Reset torque under braking and at direction changes. Ease into boost
    // instead of switching power and the speed governor in a single frame.
    if(p.braking||drive*pedal<0)pedal=0;
    pedal=damp(pedal,p.braking?0:drive,abs(drive)>abs(pedal)?6.6:18,dt);
    boostLevel=damp(boostLevel,boost&&drive>0&&!p.braking?1:0,7,dt);
    // Nitro adds a harder shove and a little more top end while boosting.
    const shot=p.nitro?boostLevel:0;p.nitroOn=shot>.25;
    const maxMph=(vehicleLimits.car[0]+(vehicleLimits.car[1]-vehicleLimits.car[0])*boostLevel)*(1+.08*shot);
    const top=(flats?max(.32,.8-.12*flats):1)*(drive<0?14:maxMph*MPH_TO_MPS*heavy*(p.tuneTop||1))*(1-.5*wear**1.7)*(1-.38*engineDamage);
    const slopeForce=9.81*sin(p.tilt);
    if(!drive&&abs(forward)<.15&&abs(slopeForce)<3)forward=0;
    else forward-=slopeForce*dt;
    if(p.braking){
      const braking=(p.disabled?7:drift?8.7:brake?23:20)*Math.sqrt(model.grip);
      forward=slow(forward,braking*grip*dt);
    }else if(drive){
      const power=(p.turbo?1.25:1)*(drive<0?8:12.4+5.2*boostLevel)*engine*heavy*model.power*(p.tunePower||1)*(1+.35*shot);
      const ratio=abs(forward)/top;
      if(ratio<1)forward=limit(forward+pedal*power*(1-.82*ratio**2)*dt,-top,top);
      else forward=slow(forward,min(abs(forward)-top,dt*6.8));
    }else forward=slow(forward,(1.85+speed*.13+speed*speed*.0015)*dt);
    // Water drags the car down to a crawl.
    const deep=city.real&&typeof pondAt==='function'?pondAt(p.x,p.z):0;
    if(deep&&abs(forward)>4.5)forward=slow(forward,min(abs(forward)-4.5,dt*42*deep));
    // A finite lateral tyre force makes inertia visible through turns. Locking
    // the rear tyres lowers available grip and releases it smoothly on exit.
    forward=slow(forward,(flats*(.25+speed*.032)+(frontAxle+rearAxle)*(.55+speed*.045))*dt);
    const roadGrip=brake?13.5:(26+50*cornering)*rubber;
    const maxGrip=(roadGrip+(5.2-roadGrip)*handbrakeSlip)*grip*(1-.14*(rl+rr));
    const recovery=14+18*cornering;
    const lateralDamping=recovery+(2.8-recovery)*handbrakeSlip;
    side=slow(side,min(abs(side)*(1-exp(-lateralDamping*dt)),maxGrip*dt));
    if(abs(side)<.008)side=0;
    p.slip=damp(p.slip,limit((abs(side)-.7)/6+(brake?speed*.013:0),0,1),12,dt);
    p.vx=s*forward+c*side;p.vz=-c*forward+s*side;
    p.x+=p.vx*dt;p.z+=p.vz*dt;
    for(const ob of nearby(p.x,p.z))carContact(ob,false);
    for(const ob of life.nearby||empty)carContact(ob,true);
    const exit=city.highway(oldX,oldZ,p.y);
    const gapExit=exit?.gap&&!city.highway(p.x,p.z,p.y);
    if(!gapExit&&!allowed(p.x,p.z,0)){
      // Shorelines and bridge guardrails are map constraints, not building
      // boxes. Resolve them independently so grazing a rail never sticks.
      const dx=p.x-oldX,dz=p.z-oldZ;
      if(dx&&!allowed(p.x,oldZ,0)){p.x=oldX;impulse(-sign(dx),0);}
      if(dz&&!allowed(p.x,p.z,0)){p.z=oldZ;impulse(0,-sign(dz));}
      if(!allowed(p.x,p.z,0)){p.x=oldX;p.z=oldZ;}
    }
    p.speed=p.vx*s-p.vz*c;
    if((!drive||p.braking)&&hypot(p.vx,p.vz)<.015)p.speed=p.vx=p.vz=0;
    const ax=(p.vx-oldVx)/dt,az=(p.vz-oldVz)/dt;
    p.accel=damp(p.accel,limit(ax*s-az*c,-55,40),13,dt);
    p.lateral=damp(p.lateral,limit(ax*c+az*s,-48,48),10,dt);
    for(const [x,z,d=1,slope=.31] of (city.real?empty:jumps)){
      const u=(p.x-x)*d;
      if(abs(p.z-z)>3||u<0||(oldX-x)*d>12||p.vx*d<=0)continue;
      const base=upland(p.x,p.z);
      if(p.y>base+4.5||p.y<base-.5)continue;
      p.y=base+.04+slope*min(12,u);
      p.tilt=Math.atan(slope);
      if(u>=12){
        p.grounded=false;p.vy=slope*d*p.vx;
        jumpFlight={x:p.x,z:p.z,seconds:0};
      }
      return;
    }
    const below=city.ground(p.x,p.z,p.y);
    if(gapExit||p.y-below>1.1){
      p.grounded=false;
      if(gapExit)jumpFlight={x:p.x,z:p.z,seconds:0};
      p.vy=gapExit?max(2,abs(p.speed)*.16):max(0,p.vy);
      return;
    }
    wheels(dt);
  }

  // A low skid can settle on a roof while the wider rotor disk clears it.
  // Test the spinning disk, fuselage and tail at their own heights.
  function blocked(x,z,y,s,c){
    const list=nearby(x,z);
    for(const ob of list){
      if(ob.rail||ob.broken)continue;
      const base=ob.base??-5;
      if(y>=ob.h-.001||y+3.79<base)continue;
      const dx=x-ob.x,dz=z-ob.z,w=ob.w,d=ob.d;
      if(abs(dx)>w+8.2||abs(dz)>d+8.2)continue;
      if(y+3.38<ob.h&&y+3.79>base&&max(0,abs(dx)-w)**2+max(0,abs(dz)-d)**2<5.86**2)return true;
      if(y+2.95>base&&(
        max(0,abs(dx+1.38*s)-w)**2+max(0,abs(dz-1.38*c)-d)**2<1.37**2||
        max(0,abs(dx-1.05*s)-w)**2+max(0,abs(dz+1.05*c)-d)**2<1.37**2))return true;
      if(y+1.36<ob.h&&y+3.53>base&&abs(dx-7.05*s)<w+.87&&abs(dz+7.05*c)<d+.87)return true;
    }
    for(const b of city.bridges||empty){
      const dz=abs(z-b.z);
      if(x<b.x1-5.86||x>b.x2+5.86||dz>19.1)continue;
      const h=b.heightAt(x);
      if((dz<15.45&&y<h-.12&&y+2.85>h-1.5)||(y+3.38<h&&y+3.79>h-1.5))return true;
    }
    return false;
  }
  function crash(water=false,contact=null){
    if(p.crashed)return;
    const {x,y,z,vx,vy,vz}=p;
    if(!water&&p.mode===2){
      let best=contact?0:8,wall=contact;
      for(const ob of nearby(x,z)){
        if(!buildings.has(ob)||y>=ob.h)continue;
        const distance=hypot(max(0,abs(x-ob.x)-ob.w),max(0,abs(z-ob.z)-ob.d));
        if(distance<best){best=distance;wall=ob}
      }
      if(wall)callbacks.building?.(wall,hypot(vx,vy,vz));
    }
    p.crashed=true;p.grounded=false;p.speed=p.vx=p.vy=p.vz=p.throttle=0;
    callbacks.crash?.({x,y,z,vx,vy,vz,water});
  }
  const jetSamples=[[0,18],[0,14],[0,10],[0,6],[0,-7],[0,-11],[0,-15],[0,-18]];
  for(const side of [-1,1])for(let n=4;n<=16;n+=4)jetSamples.push([side*n,2-n*.36]);
  function airplane(dt,dir,turn,boost,lift){
    const {fighter,speeds}=planeTypes[p.jetSize];
    p.afterburner=!!(fighter&&boost&&dir>0);
    const acceleration=dir>0?(fighter?fighter.accel*(boost?1.37:1):10):dir<0?(fighter?-57:-15):p.grounded?-3:-.4;
    p.speed=limit(p.speed+acceleration*dt,0,speeds[+boost]*MPH_TO_MPS);
    if(p.grounded&&p.speed>=32&&lift>0)p.grounded=false;
    // Short pulls climb normally. Sustained back pressure rotates the velocity
    // with the aircraft. Releasing eases back to the nearest upright attitude.
    const pulling=!p.grounded&&lift>.55&&p.speed>=36&&!barrel;
    pullTime=pulling?pullTime+dt:0;
    const full=2*Math.PI;
    let angle=p.loopPitch;
    // Fix the radius at entry. Accelerating on the downward arc should
    // bring the aircraft back to its entry height, not below the runway.
    if(!angle&&pullTime>1.3&&p.clearance>20){
      planeRadius=p.speed/(fighter?.loop??(1.46-.11*p.jetSize));
      angle=max(.001,Math.atan2(p.vy,p.speed));
    }
    if(angle){
      const delta=max(32,p.speed)*dt/planeRadius;
      angle+=pulling||angle>=Math.PI?delta:-delta;
      if(angle<=0||angle>=full){angle=0;pullTime=0;p.vy=p.tilt=0}
    }
    p.loopPitch=angle;
    p.steer=damp(p.steer,angle||barrel?0:turn,fighter?8.5:4,dt);
    p.yaw+=p.steer*(p.grounded?.62:(fighter?.turn??.47))*min(1,p.speed/8)*dt;
    const s=sin(p.yaw),c=cos(p.yaw);
    let forward=p.speed,side=0;
    if(angle){
      forward=p.speed*cos(angle);
      p.vy=p.speed*sin(angle);
      p.tilt=angle;
    }else{
      const climb=p.speed<28?-(28-p.speed)*.65:lift*min(fighter?.climb??29,p.speed*(fighter?.78:.42));
      p.vy=p.grounded?0:damp(p.vy,climb,fighter?5.6:2.8,dt);
      if(p.y>=735&&p.vy>0)p.vy=0;
      p.tilt=damp(p.tilt>Math.PI?p.tilt-full:p.tilt,Math.atan2(p.vy,max(p.speed,25)),fighter?8:4,dt);
    }
    if(barrel){
      const duration=fighter?.roll??2.1,u=min(1,(barrel.time+=dt)/duration),a=full*u*u*(3-2*u);
      const rate=full*6*u*(1-u)/duration,r=fighter?6:7+4*p.jetSize;
      side=barrel.side*r*cos(a)*rate;
      p.vy=r*sin(a)*rate;
      p.roll=barrel.bank*(1-u)-barrel.side*a;
      if(u===1){barrel=null;p.roll=0}
    }else p.roll=damp(p.roll,p.grounded?0:-p.steer*(fighter?1.07:.64),fighter?7:3,dt);
    p.vx=s*forward+c*side;p.vz=-c*forward+s*side;
    p.x=limit(p.x+p.vx*dt,city.real?-5800:-6800,city.real?5700:10800);
    p.z=limit(p.z+p.vz*dt,city.real?-13000:-11720,city.real?13400:6530);
    p.y+=p.vy*dt;
    const floor=city.ground(p.x,p.z,p.y);
    if(p.jetSize){
      const scale=fighter?.44:p.jetSize===2?1.6:1;
      for(const [right,forward] of jetSamples){
        const along=forward*cos(p.tilt),lateral=right*cos(p.roll);
        const x=p.x+(c*lateral+s*along)*scale,z=p.z+(s*lateral-c*along)*scale;
        const y=p.y+(2+forward*sin(p.tilt)+right*sin(p.roll))*scale;
        for(const ob of nearby(x,z)){
          if(!buildings.has(ob)||ob.h<=y||ob.h<=city.ground(x,z)+.2)continue;
          if(abs(x-ob.x)<ob.w+2*scale&&abs(z-ob.z)<ob.d+2*scale)return crash(false,ob);
        }
      }
    }
    if(city.obstacle(p.x,p.z,6)>p.y+.3||blocked(p.x,p.z,p.y,s,c))return crash();
    if(p.y<=floor+.001&&p.vy<=0){
      if(floor<0||p.vy< -7||(!p.grounded&&!airfield(p.x,p.z)))return crash(floor<0);
      p.y=floor;p.vy=0;p.grounded=true;
    }else p.grounded=false;
    p.clearance=max(0,p.y-floor);
  }
  function fly(dt,dir,turn,boost,lift){
    const oldYaw=p.yaw,oldVx=p.vx,oldVz=p.vz;
    const held=p.grounded&&lift<=0;
    p.steer=damp(p.steer,turn,6.4,dt);
    yawRate=damp(yawRate,held?0:p.steer*1.14,8,dt);
    p.yaw+=yawRate*dt;
    let s=sin(p.yaw),c=cos(p.yaw);
    const nearGround=limit(1-p.clearance/28,0,1);
    // Low-speed assistance gives street-level control. Boost leaves enough
    // momentum to fly fast passes and deliberately overrides the landing flare.
    const target=held?0:dir*(dir<0?26:vehicleLimits.heli[+boost]*MPH_TO_MPS)*(boost?1:1-.61*nearGround);
    const response=dir?1.03+nearGround*.69:1.55+nearGround*1.57;
    const ax=target*s-p.vx,az=-target*c-p.vz;
    const gain=min(1-exp(-response*dt),dt*(boost?42:32)/max(.001,hypot(ax,az)));
    p.vx+=ax*gain;p.vz+=az*gain;
    if(hypot(p.vx,p.vz)<.013)p.vx=p.vz=0;
    let x=limit(p.x+p.vx*dt,city.real?-5800:-6800,city.real?5700:10800),z=limit(p.z+p.vz*dt,city.real?-13000:-11720,city.real?13400:6530);
    if(x===p.x&&p.vx)p.vx=0;
    if(z===p.z&&p.vz)p.vz=0;
    if((x!==p.x||z!==p.z||p.yaw!==oldYaw)&&blocked(x,z,p.y,s,c)){
      if(hypot(p.vx,p.vz)>5.8)return crash();
      if(blocked(p.x,p.z,p.y,s,c)){
        p.yaw=oldYaw;yawRate=0;s=sin(p.yaw);c=cos(p.yaw);
      }
      if(blocked(x,p.z,p.y,s,c)){x=p.x;p.vx=0;}
      if(blocked(x,z,p.y,s,c)){z=p.z;p.vz=0;}
    }
    p.x=x;p.z=z;
    const surface=terrain(x,z,p.y),agl=max(0,p.y-surface.h);
    const speed=hypot(p.vx,p.vz);
    const rate=lift>=0?(boost?68:38):(boost?67:min(34,1.2+.58*agl));
    p.vy=damp(p.vy,lift*rate,lift&&boost?3.7:6.6,dt);
    if(abs(p.vy)<.013)p.vy=0;
    const y=p.y+p.vy*dt;
    if(y<=surface.h+.0001&&lift<=0){
      p.y=surface.h;p.clearance=0;
      if(surface.water||p.vy< -5.7||speed>10.5||surface.h-y>.5)return crash(surface.water);
      p.grounded=true;p.vy=0;p.vx=p.vz=0;
    }else if(y>735){
      p.y=735;p.vy=0;p.grounded=false;
    }else if(y!==p.y&&blocked(x,z,y,s,c)){
      if(abs(p.vy)>4.8||speed>5.8)return crash();
      p.vy=0;
    }else{
      p.y=y;p.grounded=false;
    }
    p.clearance=max(0,p.y-surface.h);
    p.speed=p.vx*s-p.vz*c;
    const dx=(p.vx-oldVx)/dt,dz=(p.vz-oldVz)/dt;
    p.accel=damp(p.accel,limit(dx*s-dz*c,-45,45),8,dt);
    p.lateral=damp(p.lateral,limit(dx*c+dz*s,-45,45),8,dt);
    const bank=-yawRate*.142-p.lateral*.0056;
    const pitch=-p.speed*.0022-p.accel*.0038;
    const blend=limit(p.clearance*.84,0,1);
    p.roll=damp(p.roll,limit(bank,-.38,.38)*blend,4.8,dt);
    p.tilt=damp(p.tilt,limit(pitch,-.29,.23)*blend,4.7,dt);
  }

  function step(dt,input={}){
    if(mode!==p.mode)reset();
    // A bad speed value can poison the camera projection as well as the HUD.
    // Drop invalid velocity state before it spreads through the next update.
    if(!Number.isFinite(p.speed))p.speed=0;
    if(!Number.isFinite(p.vx))p.vx=0;
    if(!Number.isFinite(p.vy))p.vy=0;
    if(!Number.isFinite(p.vz))p.vz=0;
    if(p.crashed||dt<=0)return;
    const {dir=0,turn=0,boost=false,brake=false,lift=0,jump=false}=input;
    hitDelay=max(0,hitDelay-dt);
    if(mode===2&&p.plane)airplane(dt,dir,turn,boost,lift);else if(loop)flyLoop(dt);else if(mode===2)fly(dt,dir,turn,boost,lift);
    else if(mode===1)car(dt,dir,turn,boost,brake);
    else {
      const falling=!p.grounded&&p.vy< -2;
      walk(dt,dir,turn,boost,jump,input.strafe,input.walkingTarget);
      p.landing=falling&&p.grounded?.2:max(0,(p.landing||0)-dt);
      p.sideSpeed=p.vx*cos(p.yaw)+p.vz*sin(p.yaw);
      if(abs(p.sideSpeed)>.01)p.speed=hypot(p.vx,p.vz)*(p.speed<-.1&&dir<0?-1:1);
    }
    if(!Number.isFinite(p.speed))p.speed=0;
    if(mode===2&&!p.crashed&&city.flights?.contact(p,input.frameFraction??1))crash();
    p.throttle=p.crashed||p.disabled||p.braking?0:abs(mode===1?pedal:dir);
  }
  reset();
  return {nearby,step,reset,startLoop,knockDown,tumble};
}
