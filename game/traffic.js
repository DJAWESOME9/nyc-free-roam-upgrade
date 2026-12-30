'use strict';
const pedestrianYieldSpeed=4;

// Directed lane segments. Keep simulation local, and recycle only outside view.
function manhattanTraffic(streets,random,makeCar){
 const links=new Map(),tiles=new Map(),cars=[];
 const key=(x,z)=>x+','+z;
 function add(r,s){
  const x=s>0?r.x1:r.x2,z=s>0?r.z1:r.z2;
  const edge={r,x,z,dx:s*r.dx/r.len,dz:s*r.dz/r.len,end:key(s>0?r.x2:r.x1,s>0?r.z2:r.z1),cars:new Set()};
  for(const [map,id] of [[links,key(x,z)],[tiles,key(Math.floor(x/200),Math.floor(z/200))]]){
   if(!map.has(id))map.set(id,[]);
   map.get(id).push(edge);
  }
 }
 for(const r of streets){
  if(r.path||r.kind!==1||r.width<4.8)continue;
  if(r.dir>=0)add(r,1);
  if(r.dir<=0)add(r,-1);
 }
 for(const batch of links.values())for(const e of batch){
  const out=links.get(e.end)||[];
  e.next=out.filter(a=>a.r!==e.r&&a.dx*e.dx+a.dz*e.dz>-.72);
  e.signal=out.some(a=>Math.abs(a.dx*e.dz-a.dz*e.dx)>.5);
 }
 let lastX=Infinity,lastZ=Infinity,nextSpawn=0,seeds=[];
 function spawn(px,pz){
  if(Math.hypot(px-lastX,pz-lastZ)>90){
   lastX=px;lastZ=pz;seeds=[];
   for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)
    for(const e of tiles.get(key(Math.floor(px/200)+i,Math.floor(pz/200)+j))||[])
     if(e.r.len>40&&e.next.length)seeds.push(e);
  }
  for(let k=0;k<35&&cars.length<155&&seeds.length;k++){
   const e=seeds[Math.floor(random()*seeds.length)],u=random()*(e.r.len-24)+12;
   const x=e.x+e.dx*u,z=e.z+e.dz*u,d=Math.hypot(x-px,z-pz);
   if(d<76||d>655||e.cars.size)continue;
   const car=Object.assign(makeCar(),{e,u,x,z,speed:9,top:9+random()*5,lane:0,yaw:Math.atan2(e.dx,-e.dz),wait:0,offset:0});
   e.cars.add(car);cars.push(car);
  }
 }
 return (dt,px,py,pz,t,player,draw,inCamera)=>{
  if(t>=nextSpawn){spawn(px,pz);nextSpawn=t+.22}
  for(let i=cars.length-1;i>=0;i--){
   const c=cars[i],e=c.e,remaining=e.r.len-c.u,d2=(px-c.x)**2+(pz-c.z)**2;
   if(c.onPursuit||c.returnAt||d2>800**2||c.wait>3&&d2>190**2&&!inCamera?.(c.x,.9,c.z,3)){e.cars.delete(c);cars.splice(i,1);continue}
   if(c.jacking)continue;
   const multi=e.r.dir&&e.r.width>=8;
   const center=e.r.dir?0:Math.min(2.1,e.r.width*.23);
   const lane=multi?1.65:0;
   const red=e.signal&&(Math.abs(e.dx)>Math.abs(e.dz))===(t%20<10);
   // Hold at the stop line even when a time step lands exactly on it.
   const stop=Math.min(7,e.r.len*.4);
   let gap=red&&remaining>=stop-.001?remaining-stop:Infinity;
   if(!e.next.length)gap=Math.min(gap,remaining-3);
   // Commit to an exit before entering the junction so a queue can hold
   // us at the line, even when the signal turns green.
   if(!c.exit&&remaining<30&&e.next.length){
    const straight=e.next.find(n=>n.r.name===e.r.name);
    c.exit=straight&&random()<.72?straight:e.next[Math.floor(random()*e.next.length)];
   }
   const exit=remaining>=stop-.001?c.exit:null;
   let right=Infinity,left=Infinity,pass=false,pedestrianGap=Infinity;
   let behindStopped=null;
   function avoid(x,z,clearance=5.8,speed=0,onFoot=false,stopped=false){
    // A driver already going around a stopped car no longer queues for it.
    if(stopped&&c.around){
     if((x-c.x)*e.dx+(z-c.z)*e.dz>-7)c.passing=true;
     return;
    }
    if(stopped){
     const along=(x-c.x)*e.dx+(z-c.z)*e.dz,side=(z-c.z)*e.dx-(x-c.x)*e.dz;
     if(along>0&&along<clearance+3.5&&Math.abs(side)<2.24)behindStopped=side+c.offset+(c.drift||0);
    }
    function limitGap(distance){
     if(onFoot)pedestrianGap=Math.min(pedestrianGap,distance);
     else gap=Math.min(gap,distance);
    }
    if(exit){
     const ex=x-exit.x,ez=z-exit.z,u=ex*exit.dx+ez*exit.dz;
     if(u>=0&&u<clearance+4&&Math.abs(ex*exit.dz-ez*exit.dx)<2.6&&speed<2)
      limitGap(remaining-stop);
    }
    const dx=x-c.x,dz=z-c.z,along=dx*e.dx+dz*e.dz;
    if(along>=35||along<=-Math.max(clearance+1,5+(speed-c.speed)*1.45))return;
    const lateral=dz*e.dx-dx*e.dz;
    if(along>0&&Math.abs(lateral)<2.24)limitGap(along-clearance);
    if(!multi)return;
    const across=lateral+c.offset+(c.drift||0);
    if(Math.abs(across-lane)<2.3){
     right=Math.min(right,along-clearance);
     if(along>0&&along-clearance<28&&speed<c.top-1)pass=true;
    }
    if(Math.abs(across+lane)<2.3)left=Math.min(left,along-clearance);
   }
   c.passing=false;
   if(Math.abs(py)<2.5&&player?.mode!==2)avoid(px,pz,5.8,0,player?.mode===0,player?.mode===1&&Math.abs(player.speed||0)<1);
   const truck=player?.towTruck,parked=player?.parkedVehicle;
   const towAlong=truck?(truck.x-c.x)*e.dx+(truck.z-c.z)*e.dz:0;
   const towAcross=truck?(truck.z-e.z)*e.dx-(truck.x-e.x)*e.dz:Infinity;
   const towHeading=player?.towHeading;
   const clearTowLane=multi&&truck&&Math.abs(truck.y??0)<2.5&&towAlong<3&&towAlong>-42&&
    Math.abs(towAcross-lane)<2.2&&Number.isFinite(towHeading)&&Math.sin(towHeading)*e.dx-Math.cos(towHeading)*e.dz>.8;
   if(truck&&Math.abs(truck.y??0)<2.5)avoid(truck.x,truck.z,8);
   if(parked&&Math.abs(parked.y??0)<2.5)avoid(parked.x,parked.z,5.8,0,false,true);
   if(d2<250**2)for(const w of player?.wrecks||[])if(Math.abs(w.y)<2)avoid(w.x,w.z);
   function yieldTo(unit){
    if(!unit||Math.abs(unit.y??0)>2.5||Math.hypot(unit.x-c.x,unit.z-c.z)>=28)return;
    avoid(unit.x,unit.z);
    if((unit.x-c.x)*e.dx+(unit.z-c.z)*e.dz<0)gap=Math.min(gap,4);
   }
   yieldTo(player?.ambulance);yieldTo(player?.responder);
   for(const a of e.cars)if(a!==c)avoid(a.x,a.z,5.8,a.speed);
   if(c.exit)for(const a of c.exit.cars)avoid(a.x,a.z,5.8,a.speed);
   // Keep the passing lane until the rear bumper has cleared the hazard.
   if(!c.damageParts?.flat&&!c.disabled){
    if(!multi)c.lane=0;
    else if(c.lane&&!clearTowLane&&right>12&&(left<12||right===Infinity))c.lane=0;
    else if(!c.lane&&remaining>18&&left>12&&(clearTowLane||pass&&left>right+6))c.lane=1;
   }
   // The two lanes converge at the junction. Let the vehicle in front clear.
   if(multi&&remaining<22)for(const a of e.cars){
    if(a!==c&&(a.u>c.u||a.u===c.u&&c.lane>a.lane))gap=Math.min(gap,a.u-c.u-5.8);
   }
   if(c.towYield&&(!truck||Math.hypot(c.x-truck.x,c.z-truck.z)>18))c.towYield=null;
   if(c.towYield)gap=0;
   // Stuck behind a stopped car on a green light: pull out and pass it.
   c.held=behindStopped!==null&&!red&&c.speed<1&&!c.disabled&&!c.damageParts?.flat?(c.held||0)+dt:0;
   if(c.held>2.5){c.around={offset:behindStopped+(behindStopped<-.5?3.2:-3.2)};c.held=0}
   else if(c.around&&!c.passing)c.around=null;
   if(c.alert?.until<=t)c.alert=null;
   const laneOffset=(center+(c.lane?-lane:lane))*Math.min(1,remaining/9,c.u/9);
   const dodge=clamp(laneOffset+(c.alert?.offset||0),-e.r.width/2+1.1,e.r.width/2-1.1);
   const offset=c.towYield?.offset??c.around?.offset??dodge;
   c.offset+=clamp((offset-c.offset)*(1-Math.exp(-dt*4)),-dt*3.4,dt*3.4);
   const flat=c.damageParts?.flat;
   if(flat)vehicleDamage.step(c,dt,c.speed,player?.weather==='Rain');
   // Brake for pedestrians, but let a fast car carry momentum into foot contact.
   const brakingGap=Math.min(gap,pedestrianGap);
   const target=flat||c.disabled||c.driverLeft||c.pullOver?0:Math.min(c.alert?.speed??Infinity,c.around?(Math.abs(c.offset-c.around.offset)>.9?1.2:5):c.top,Math.sqrt(9*Math.max(0,brakingGap)),remaining<10?8:Infinity);
   c.speed+=clamp(target-c.speed,-dt*(flat?c.damageParts.drag:10),dt*3.4);
   if(c.speed<=pedestrianYieldSpeed)gap=brakingGap;
   c.u+=Math.min(dt*c.speed,Math.max(0,gap));
   c.wait=!e.next.length&&remaining<3.1?c.wait+dt:0;
   if(c.u>=e.r.len&&e.next.length){
    const next=c.exit||e.next[0];c.exit=null;
    e.cars.delete(c);next.cars.add(c);c.e=next;c.u-=e.r.len;
   }
   const a=c.e,angle=Math.atan2(a.dx,-a.dz)-c.yaw;
   c.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*7));
   const lateral=c.offset+(c.drift||0);
   c.x=a.x+a.dx*c.u-a.dz*lateral;c.z=a.z+a.dz*c.u+a.dx*lateral;
   if(dt>0&&typeof trafficJammed==='function'&&trafficJammed(c,c.x,c.z,t,!inCamera||inCamera(c.x,.9,c.z,3))){
    a.cars.delete(c);cars.splice(i,1);continue;
   }
   if(d2>620**2&&!inCamera?.(c.x,.9,c.z,3))continue;
   draw(c,d2);
  }
 };
}
