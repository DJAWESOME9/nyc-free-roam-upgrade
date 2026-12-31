'use strict';
// Use the same directed road graph and deck heights as the driving GPS.
// Follow the same fixed yaw and straight pull as the winch animation.
// Probe both ends of the vehicle as well as its center before taking payment.
function winchAccess(city,p,from,road,next){
 const width=p.workRig?1.24:1.04,reach=p.workRig==='bus'?4.4:p.workRig?2:1.35;
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw),length=road.distanceTo(next);
 for(let shift=0;shift<=Math.min(18,length-.2);shift+=2){
  const end=road.clone().lerp(next,shift/length);
  const steps=Math.ceil(from.distanceTo(end)/.65);
  let clear=true;
  for(let i=0;i<=steps&&clear;i++){
   const v=from.clone().lerp(end,i/steps);
   if(Math.abs(city.ground(v.x,v.z,v.y)-v.y)>1.5){clear=false;break}
   for(let d=-reach;d<reach+.01;d+=reach/(p.workRig==='bus'?4:2)){
    if(city.obstacle(v.x+d*s,v.z-d*c,width)>v.y+.45){clear=false;break}
   }
  }
  if(clear)return end;
 }
}
// Shift the whole route into the right-hand lane: each junction becomes the one
// point where the lane coming in meets the lane going out, so the truck never
// steers back to the centerline on its way through.
function keepRight(city,points,path,roadPoints){
 const legs=[];
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],from=roadPoints.get(a),to=roadPoints.get(b);
  if(!from||!to||from===to){legs.push(null);continue}
  const edge=a.links?.find(e=>e.a===b||e.b===b)??a.e??b.e,lane=edge?.lane||0;
  const x=to.x-from.x,z=to.z-from.z,len=Math.hypot(x,z)||1;
  legs.push({x:x/len,z:z/len,sx:-z/len*lane,sz:x/len*lane});
 }
 const moved=new Map(),shifted=new Map();
 // The pickup and the shop door stay put, so pull into the lane just after
 // leaving and hold it until just before arriving.
 for(const [i,inset] of [[1,16],[path.length-1,-6]]){
  const a=roadPoints.get(path[i-1]),b=roadPoints.get(path[i]),leg=legs[i-1];
  if(!leg||a.distanceTo(b)<25)continue;
  const on=inset>0?a.clone().lerp(b,inset/a.distanceTo(b)):b.clone().lerp(a,-inset/a.distanceTo(b));
  const side=on.clone();side.x+=leg.sx;side.z+=leg.sz;
  points.splice(points.indexOf(b),0,on);shifted.set(on,side);
 }
 for(let i=1;i<path.length;i++){
  const at=roadPoints.get(path[i]),into=legs[i-1],out=legs[i]??into;
  if(!at||!into||at===points[0]||at===points[1])continue;
  const v=at.clone(),cross=into.x*out.z-into.z*out.x;
  // Nearly straight (or doubling back): split the difference between the two lanes.
  let dx=(into.sx+out.sx)/2,dz=(into.sz+out.sz)/2;
  if(Math.abs(cross)>.35){
   const t=((out.sx-into.sx)*out.z-(out.sz-into.sz)*out.x)/cross,x=into.sx+into.x*t,z=into.sz+into.z*t;
   if(Math.hypot(x,z)<9){dx=x;dz=z}
  }
  v.x+=dx;v.z+=dz;
  const j=points.indexOf(at);
  if(j>1&&j<points.length-1)shifted.set(at,v);
 }
 for(const [at,v] of shifted)moved.set(points.indexOf(at),v);
 // Anywhere a shifted leg would clip something, stay on the centerline there.
 const clear=(a,b)=>{
  const n=Math.max(1,Math.ceil(a.distanceTo(b)/4)),v=a.clone();
  for(let i=0;i<=n;i++){
   v.lerpVectors(a,b,i/n);
   if(city.obstacle(v.x,v.z,1.45)>=v.y+.45||Math.abs(city.ground(v.x,v.z,v.y)-v.y)>=1.6)return false;
  }
  return true;
 };
 for(let pass=0;pass<2;pass++)for(let j=1;j<points.length;j++){
  if(!moved.has(j)&&!moved.has(j-1))continue;
  if(!clear(moved.get(j-1)??points[j-1],moved.get(j)??points[j])){moved.delete(j);moved.delete(j-1)}
 }
 for(const [j,v] of moved)points[j]=v;
}
function towQuote(city,p,shops){
 let best;
 const plan=navigationNetwork(city);
 for(const shop of [...shops].sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))){
  if(best&&Math.hypot(shop.x-p.x,shop.z-p.z)>=best.distance)break;
  const path=plan(shop,false)?.(p);
  if(!path)continue;
  const points=[new T.Vector3(p.x,p.y,p.z)];
  const roadPoints=new Map();
  for(const a of [...path,shop]){
   const v=new T.Vector3(a.x,a.y??0,a.z);
   if(v.distanceTo(points.at(-1))>.15)points.push(v);
   roadPoints.set(a,points.at(-1));
  }
  if(points.length<2)continue;
  const winch=points.length>2&&Math.hypot(path[0].x-p.x,path[0].z-p.z)>2.5;
  if(winch){
   const access=winchAccess(city,p,points[0],points[1],points[2]);
   if(!access)continue;
   points[1]=access;
  }
  const distance=points.slice(1).reduce((n,v,i)=>n+v.distanceTo(points[i]),0);
  if(best&&distance>=best.distance)continue;
  // The GPS follows road centerlines. Put the tow in the right-hand lane.
  if(winch)roadPoints.set(path[0],points[1]);
  keepRight(city,points,path,roadPoints);
  best={shop,points,winch,distance,fare:100+Math.round(distance*.05)};
 }
 return best;
}
const towBayDuration=6;
function towBayPose(time){
 const backing=T.MathUtils.smoothstep(time,0,3.2);
 const lift=1-T.MathUtils.smoothstep(time,3.2,4.65);
 const departure=T.MathUtils.smoothstep(time,4.65,towBayDuration);
 return {carOffset:6*(1-backing),truckOffset:5.65+6*(1-backing)+5.5*departure,
  lift,extension:.8*departure};
}
function towService(scene,city,p,quote,resume,life){
 const {shop,winch}=quote;
 const pickup=quote.points[0],points=winch?quote.points.slice(1):quote.points;
 const truck=new T.Group(),wheels=[],lamps=[],materials=new Map();
 truck.name='Harbor Towing';scene.add(truck);
 const cube=new T.BoxGeometry(),tire=new T.CylinderGeometry(.46,.46,.34,20);
 tire.rotateZ(Math.PI/2);
 const yellow=0xf3a01a,dark=0x202a35,glass=0x29445b,chrome=0xb5c5cf;
 function part(color,x,y,z,w,h,d,lit=false,shape=cube){
  const key=color+'-'+lit;
  if(!materials.has(key))materials.set(key,lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.56}));
  const mesh=new T.Mesh(shape,materials.get(key));
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);truck.add(mesh);return mesh;
 }
 // Taper the upper panels and rake the windshield back from the hood.
 const cabShell=cube.clone(),vertices=cabShell.attributes.position;
 for(let i=0;i<vertices.count;i++){
  if(vertices.getY(i)<0)continue;
  const front=vertices.getZ(i)<0;
  vertices.setXYZ(i,vertices.getX(i)*.87,vertices.getY(i),front?-.25:.46);
 }
 cabShell.computeVertexNormals();
 part(dark,0,.64,.08,1.84,.34,5.66);
 part(yellow,0,1.07,-1.39,2.13,.65,3.05);
 part(yellow,0,1.14,-2.43,2.19,.53,1.23,false,cabShell);
 part(dark,0,1.79,-1.05,2.04,.92,1.99,false,cabShell);
 part(glass,0,1.78,-1.06,2.07,.77,2.01,false,cabShell);
 part(yellow,0,2.24,-.86,1.83,.13,1.48);
 part(dark,0,1.05,-3.01,1.24,.4,.1);
 part(chrome,0,.73,-3.06,2.2,.17,.2);
 part(dark,0,.94,1.43,2.12,.23,2.79);
 for(let k=0;k<4;k++)part(chrome,0,.91+.09*k,-3.075,1.15,.024,.036);
 part(dark,0,2.35,-.84,1.34,.07,.31);
 for(const s of [-1,1]){
  const pillar=part(yellow,.96*s,1.8,-1.78,.085,.92,.115);
  pillar.rotation.x=.5;pillar.rotation.z=.14*s;
  part(yellow,.97*s,1.79,-.12,.1,.9,.17).rotation.z=.14*s;
  part(dark,1.15*s,1.82,-1.73,.29,.07,.09);
  part(dark,1.28*s,1.86,-1.73,.13,.24,.19);
  part(dark,1.075*s,1.18,-.59,.025,.05,.21);
  part(0xfff6db,.85*s,1.08,-3.002,.43,.16,.085,true);
  part(0xff3125,.91*s,.91,2.86,.33,.12,.1,true);
  part(yellow,.94*s,1.17,1.33,.33,.37,2.61,false,cabShell);
  part(dark,1.11*s,1.18,1.24,.028,.063,1.86);
  for(let i=0;i<5;i++)part(0xffedbf,1.125*s,1.16,2.06+.14*i,.02,.09,.065).rotation.x=-.48;
  lamps.push(part(0xffb310,.39*s,2.42,-.84,.48,.11,.27,true));
  part(yellow,.48*s,1.76,1.25,.15,.16,2.67).rotation.x=-.54;
  part(chrome,.48*s,1.53,1.98,.087,1.04,.087).rotation.x=-.32;
  for(const z of [-2.13,1.73,2.44]){
   const wheel=part(0x16191e,1.03*s,.465,z,1,1,1,false,tire);
   wheels.push(wheel);
   part(0x72828c,1.17*s,.465,z,.22,.61,.61,false,tire);
   part(chrome,1.2*s,.465,z,.2,.29,.29,false,tire);
   for(let i=0;i<6;i++){
    const angle=i*Math.PI/3;
    const lug=part(dark,.193*s,Math.cos(angle)*.19,Math.sin(angle)*.19,.024,.046,.046);
    wheel.add(lug);
   }
  }
 }
 part(yellow,0,2.48,2.4,1.19,.15,.21);
 const boom=part(dark,0,.3,3.53,.28,.22,1.7);
 const fork=part(yellow,0,.16,4.2,2.27,.14,.22);
 const cable=part(dark,0,0,0,.044,.044,1);
 const line=part(chrome,0,0,0,.05,.05,1);
 const origin=points[0],last=points.at(-1),startYaw=resume?.startYaw??p.yaw;
 const smooth=u=>T.MathUtils.smoothstep(u,0,1);
 const angle=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
 const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const offset=(a,yaw,d,side=0)=>new T.Vector3(a.x+Math.sin(yaw)*d+Math.cos(yaw)*side,a.y,a.z-Math.cos(yaw)*d+Math.sin(yaw)*side);
 // Cut back only the ends of street segments to round each intersection.
 const route=[origin];
 for(let i=1;i<points.length-1;i++){
  const a=points[i-1],b=points[i],c=points[i+1];
  const r=Math.min(6,a.distanceTo(b)*.36,b.distanceTo(c)*.36);
  const arc=new T.QuadraticBezierCurve3(b.clone().lerp(a,r/a.distanceTo(b)),b,b.clone().lerp(c,r/b.distanceTo(c)));
  route.push(...arc.getPoints(6));
 }
 route.push(last);
 const lengths=[0];
 for(let i=1;i<route.length;i++)lengths.push(lengths.at(-1)+route[i].distanceTo(route[i-1]));
 const length=lengths.at(-1),finalYaw=angle(route.at(-2),last);
 function sample(d){
  if(d>=length)return offset(last,finalYaw,d-length);
  let i=1,hi=lengths.length-1;
  while(i<hi){const mid=(i+hi)>>1;if(lengths[mid]<d)i=mid+1;else hi=mid}
  return route[i-1].clone().lerp(route[i],(d-lengths[i-1])/Math.max(.001,lengths[i]-lengths[i-1]));
 }
 const heading=angle(origin,sample(9)),hitch=5.65;
 // Check the width of the cab on both sides before it passes the player.
 // In a narrow alley, back down the departure road instead of clipping a wall.
 const pullTime=winch?Math.max(2,pickup.distanceTo(origin)/2.8):0;
 function approachLane(){
  for(const distance of [56,30,16])for(const side of [1,-1]){
   const curve=new T.CatmullRomCurve3([[-distance,3.6],[-10,3.6],[1,3.6],[7,2.6],[11,0],[14,0]]
     .map(([d,s])=>offset(origin,heading,d,s*side)));
   const clear=curve.getSpacedPoints(50).every(v=>
    city.obstacle(v.x,v.z,1.45)<v.y+.45&&Math.abs(city.ground(v.x,v.z,v.y)-v.y)<1.6&&
    Math.hypot(v.x-pickup.x,v.z-pickup.z)>3.15);
   if(clear)return curve;
  }
 }
 const approach=approachLane();
 let {clock=0,travel=0,speed=0,phase='Dispatch',age=0,pass=null}=resume||{};
 function snapshot(){
  return {clock,travel,speed,phase,age,pass,startYaw,orbit:p.orbit,pitch:p.pitch,zoom:p.zoom};
 }
 const state={shop,phase,remaining:length-travel,truck,update,dispose,snapshot,poseLift,rollWheels};
 Object.assign(p,{speed:0,vx:0,vz:0,throttle:0,steer:0,orbit:resume?.orbit??.82,pitch:resume?.pitch??0,zoom:resume?.zoom??p.zoom,close:false,windowAim:false});
 function enter(name){phase=state.phase=name;age=0}
 // Test both halves of the rig, including the rear swinging through turns.
 // Use oriented footprints so a car in the next lane can still pass.
 function clearance(v,yaw,half,width,actor,ped){
  if(Math.abs(v.y-actor.y)>2.35)return Infinity;
  const dx=actor.x-v.x,dz=actor.z-v.z;
  if(dx*dx+dz*dz>225)return Infinity;
  const sx=Math.sin(yaw),cz=Math.cos(yaw);
  const x=dx*cz+dz*sx,z=dx*sx-dz*cz;
  if(ped)return Math.max(Math.abs(x)-width-.48,Math.abs(z)-half-.48);
  const angle=(actor.yaw||0)-yaw,c=Math.cos(angle),s=Math.sin(angle);
  const ac=Math.abs(c),as=Math.abs(s);
  return Math.max(Math.abs(x)-width-1.13*ac-2.55*as,Math.abs(z)-half-2.55*ac-1.13*as,
   Math.abs(x*c-z*s)-1.13-width*ac-half*as,Math.abs(z*c+x*s)-2.55-half*ac-width*as);
 }
 const hazards=[];
 let oldYaw=startYaw,passCheckIn=0,jam=0,ghost=0;
 // A tow must never deadlock. After a few seconds of waiting, the cars and wrecks
 // around the rig are cleared away; if something still blocks it, drive through.
 function clearJam(){
  const until=life.towTime+30;
  for(const a of hazards){
   if(Math.min(Math.hypot(a.x-truck.position.x,a.z-truck.position.z),Math.hypot(a.x-p.x,a.z-p.z))>14)continue;
   if(a.car){a.car.returnAt=until;a.car.towYield=null;a.car.speed=0}
   else if(a.wreck&&a.model){
    const i=life.wrecks.active.indexOf(a);
    if(i>=0){a.model.removeFromParent();life.wrecks.active.splice(i,1)}
   }
  }
 }
 // Ask a stopped driver to make space. Check the whole lateral move before
 // committing, and keep the lane clear until the load has passed.
 function yieldLane(a,from,yaw){
  const car=a.car;
  if(!car||car.speed>1||(!car.e&&!car.body))return;
  if(car.disabled||car.damageParts?.flat||car.towYield)return;
  const axis=car.e?Math.atan2(car.e.dx,-car.e.dz):car.body.yaw;
  const x=Math.cos(axis),z=Math.sin(axis),side=(a.x-from.x)*x+(a.z-from.z)*z;
  if(Math.abs(Math.cos(yaw-axis))<.65)return;
  const current=car.e?car.offset:car.body.offset*(car.body.road.horiz?z:x);
  const limit=car.e?Math.max(3.55,car.e.r.width*.5-1.1):8.7;
  const sign=side<0?-1:1;
  for(const dir of [sign,-sign]){
   const shift=dir*3.63-side;
   if(Math.abs(current+shift)>limit||Math.abs(shift)>4.8)continue;
   let safe=true;
   for(let i=1;i<=6&&safe;i++){
    const v={x:a.x+x*shift*i/6,y:a.y-.88,z:a.z+z*shift*i/6};
    if(Math.abs(city.ground(v.x,v.z,v.y)-v.y)>.6||city.obstacle(v.x,v.z,1.22)>v.y+.35||
       hazards.some(o=>o!==a&&clearance(v,axis,2.54,1.14,o,!!o.ped)<.16))safe=false;
   }
   if(safe){
    car.towYield={offset:(current+shift)*(car.e?1:car.body.road.horiz?z:x)};
    return;
   }
  }
 }
 function passingPoint(d,maneuver){
  const v=sample(d);
  if(!maneuver||d<=maneuver.start||d>=maneuver.end)return v;
  const side=maneuver.side*smooth((d-maneuver.start)/10)*smooth((maneuver.end-d)/10);
  const yaw=angle(sample(d-.5),sample(d+.5));
  return offset(v,yaw,0,side);
 }
 function rigPose(d,maneuver){
  const car=passingPoint(d,maneuver),ahead=passingPoint(d+hitch,maneuver);
  const yaw=angle(car,ahead),front=offset(car,yaw,hitch);
  front.y=ahead.y;
  return {car,front,yaw};
 }
 function planPass(){
  const {front,yaw}=rigPose(travel,null);
  const s=Math.sin(yaw),c=Math.cos(yaw);
  const blocker=hazards.find(a=>{
   const speed=Math.hypot(a.vx??a.car?.speed??0,a.vz??0);
   if(a.ped||Math.abs(a.y-front.y)>2.35||speed>12||
      speed>1&&Math.cos((a.yaw||0)-yaw)<.8)return false;
   const dx=a.x-front.x,dz=a.z-front.z,along=dx*s-dz*c;
   return along>=13&&along<=32&&Math.abs(dx*c+dz*s)<2.7;
  });
  if(!blocker)return null;
  const end=travel+Math.hypot(blocker.x-front.x,blocker.z-front.z)+hitch+17;
  if(end+hitch>=length)return null;
  for(const side of [-4.8,4.8]){
   const maneuver={start:travel+hitch,end,side};
   let clear=true;
   for(let d=travel+.5;d<=end&&clear;d+=.5){
    const {car,front,yaw}=rigPose(d,maneuver);
    for(const [v,half,width] of [[front,3.2,1.25],[car,p.workRig==='bus'?5.6:2.5,p.workRig?1.3:1.08]]){
     clear=!hazards.some(a=>clearance(v,yaw,half,width,a,!!a.ped)<.55);
     for(let at=-half;clear&&at<=half;at+=half){
      const pt=offset(v,yaw,at);
      clear=city.obstacle(pt.x,pt.z,width)<pt.y+.45&&Math.abs(city.ground(pt.x,pt.z,pt.y)-pt.y)<1.6;
     }
     if(!clear)break;
    }
   }
   if(clear)return maneuver;
  }
  return null;
 }
 function blocked(from,to,before,after,half,width){
  const dx=to.x-from.x,dz=to.z-from.z;
  if(Math.abs(dx)+Math.abs(dz)<.00001&&Math.abs(after-before)<.001)return '';
  for(const a of hazards){
   const ped=!!a.ped;
   const gap=clearance(to,after,half,width,a,ped);
   if(gap>.5)continue;
   const prior=clearance(from,before,half,width,a,ped);
   const toward=dx*(a.x-from.x)+dz*(a.z-from.z)>0;
   if(gap>=prior-.00001&&!(ped&&gap<=0&&toward&&gap<=prior+.00001))continue;
   if(ped&&!a.ped.impact&&!(a.ped.panic?.until>=life.towTime)){
    const x=Math.cos(after),z=Math.sin(after);
    const preferred=(a.x-from.x)*x+(a.z-from.z)*z<0?-1:1;
    function escapeRoom(side){
     for(let d=.5;d<=3;d+=.5){
      const px=a.x+side*x*d,pz=a.z+side*z*d;
      const y=city.ground(px,pz,a.y);
      if(Math.abs(y-a.y)>.75||city.obstacle(px,pz,.35)>y+.25)return d-.5;
     }
     return 3;
    }
    const side=escapeRoom(preferred)>=escapeRoom(-preferred)?preferred:-preferred;
    a.ped.panic={x:a.x,z:a.z,fromX:a.x-side*x,fromZ:a.z-side*z,
     start:life.towTime,until:life.towTime+1.45,run:true};
   }
   if(!ped)yieldLane(a,from,after);
   return ped?'pedestrian':'traffic';
  }
  return '';
 }
 function update(dt,fast){
  hazards.length=0;state.waiting='';
  if(life&&dt>0){
   for(const row of life.targets.values())for(const a of row){
    if(Math.hypot(a.x-truck.position.x,a.z-truck.position.z)<50||Math.hypot(a.x-p.x,a.z-p.z)<20)hazards.push(a);
   }
   for(const a of life.nearby)if(!a.car)hazards.push(a);
   for(const a of life.footTargets)if(!a.ped.impact)hazards.push(a);
   for(const a of life.wrecks.active)hazards.push(a);
   if(p.ambulance)hazards.push(p.ambulance);
  }
  passCheckIn-=dt;
  if(ghost>0){ghost-=dt;hazards.length=0}
  if(dt>0&&phase==='Transport'&&hazards.length&&!pass&&passCheckIn<=0){
   pass=planPass();
   passCheckIn=.15;
  }
  // Sweep in short increments even during accelerated transport.
  const steps=Math.max(1,Math.ceil(dt*(fast?4:1)*40));
  for(let i=0;i<steps;i++){
   if(move(dt/steps,fast))return true;
   if(state.waiting)break;
  }
  if(pass&&travel>=pass.end)pass=null;
  if(dt>0){
   jam=state.waiting?jam+dt:Math.max(0,jam-dt*.25);
   if(jam>4)clearJam();
   if(jam>7){ghost=3;jam=0}
  }
  return false;
 }
 function move(dt,fast){
  const oldPhase=phase,oldTravel=travel,oldAge=age;
  const step=dt*(fast&&phase==='Transport'?4:1);
  age+=step;clock+=step;
  let car=pickup.clone(),yaw=heading,truckYaw=heading,front=offset(origin,heading,hitch),lift=0,extension=0;
  if(phase==='Dispatch'){
   const u=1-(1-clamp(age/6,0,1))**1.45;
   if(approach){
    front=approach.getPointAt(u);truckYaw=angle(front,approach.getPointAt(Math.min(1,u+.015)));
   }else{
    const d=mix(Math.min(56,Math.max(15,length)),14,u);
    const merge=smooth((d-14)/9);
    front=offset(origin,heading,d).lerp(sample(d),merge);
    const ahead=offset(origin,heading,d+2).lerp(sample(d+2),smooth((d+2-14)/9));
    truckYaw=angle(front,ahead);
   }
   if(u>.99)truckYaw=heading;
   yaw=startYaw;
   if(age>=6)enter('Backing up');
  }else if(phase==='Backing up'){
   front=offset(origin,heading,mix(14,hitch+1,smooth(age/2.6)));
   yaw=startYaw;if(age>=2.6)enter(winch?'Winching':'Hooking up');
  }else if(phase==='Winching'){
   front=offset(origin,heading,hitch+1);
   car.lerp(origin,smooth(age/pullTime));yaw=startYaw;extension=1;
   if(age>=pullTime)enter('Hooking up');
  }else if(phase==='Hooking up'){
   extension=1-smooth((age-1)/2.1);
   front=offset(origin,heading,hitch+1);
   car=offset(origin,heading,1-extension);
   yaw=startYaw+delta(heading-startYaw)*smooth(age/2.4);
   lift=smooth((age-.8)/2.2);
   if(age>=3.2){travel=1;enter('Transport')}
  }else if(phase==='Transport'){
   const ahead=angle(sample(travel+4),sample(travel+12));
   const bend=Math.abs(delta(ahead-angle(sample(travel),sample(travel+4))));
   const cruise=fast?20:30;
   let limit=Math.min(pass?10:cruise,Math.sqrt(8*(length-travel)),cruise/(1+3*bend));
   if(hazards.length){
    const direction=-truck.rotation.y,s=Math.sin(direction),c=Math.cos(direction);
    for(const a of hazards){
     const dx=a.x-truck.position.x,dz=a.z-truck.position.z;
     const along=dx*s-dz*c,side=dx*c+dz*s;
     if(along<0||Math.abs(side)>(a.ped?1.9:2.55)||Math.abs(a.y-truck.position.y)>2.35)continue;
     limit=Math.min(limit,Math.sqrt(16*Math.max(0,along-(a.ped?4.6:6.5))));
    }
   }
   speed=Math.max(speed-(fast?14:8)*step,Math.min(limit,speed+5*step));
   if(fast)speed=Math.min(speed,cruise);
   travel=Math.min(length,travel+Math.max(.8,speed)*step);
   ({car,front,yaw}=rigPose(travel,pass));
   truckYaw=yaw;
   lift=1;state.remaining=length-travel;
   if(travel>=length){speed=0;enter('Unloading')}
  }else{
   car=last.clone();yaw=truckYaw=finalYaw;
   lift=1-smooth(age/2.3);
   front=offset(last,finalYaw,hitch+15*smooth((age-2.4)/3.1));
  }
  if(hazards.length){
   state.waiting=blocked(truck.position,front,-truck.rotation.y,truckYaw,3.16,1.24)||
    blocked(p,car,oldYaw,yaw,p.workRig==='bus'?5.6:2.5,p.workRig?1.3:1.08);
   if(state.waiting){
    travel=oldTravel;age=oldAge;phase=state.phase=oldPhase;state.remaining=length-travel;
    p.speed=speed=0;
    lamps.forEach((m,i)=>m.visible=Math.floor(clock*6)%2===i);
    return false;
   }
  }
  oldYaw=yaw;
  line.visible=phase==='Winching';
  if(line.visible){
   const anchor=new T.Vector3(0,.36,4.85);
   const end=car.clone().sub(front).applyAxisAngle(new T.Vector3(0,1,0),truckYaw);
   end.y+=.45;
   line.position.lerpVectors(anchor,end,.5);
   line.scale.z=anchor.distanceTo(end);
   line.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),end.sub(anchor).normalize());
  }
  const moved=truck.position.distanceTo(front);
  truck.position.copy(front);
  const grade=lift?Math.atan2(front.y-car.y,hitch):0;
  truck.rotation.set(grade,-truckYaw,0,'YXZ');
  p.towHeading=truckYaw;
  rollWheels(phase==='Backing up'?-moved:moved);
  lamps.forEach((m,i)=>m.visible=Math.floor(clock*6)%2===i);
  poseLift(lift,extension);
  Object.assign(p,{x:car.x,y:car.y+lift*.34,z:car.z,yaw,view:yaw+p.orbit,tilt:.158*lift+grade,roll:0,speed,grounded:!lift});
  return phase==='Unloading'&&age>=5.5;
 }
 function rollWheels(distance){
  for(const wheel of wheels)wheel.rotation.x-=distance/.46;
 }
 function poseLift(lift,extension){
  const forkZ=4.2+extension;
  fork.position.set(0,.15+lift*.64,forkZ);
  boom.position.set(0,.32+lift*.3,(forkZ+2.64)/2);
  boom.scale.z=forkZ-2.64;boom.rotation.x=.25-lift*.46;
  cable.position.set(0,(2.6+fork.position.y)/2,(2.42+forkZ)/2);
  cable.scale.z=Math.hypot(2.6-fork.position.y,forkZ-2.42);
  cable.rotation.x=Math.atan2(2.6-fork.position.y,forkZ-2.42);
 }
 function dispose(){
  truck.removeFromParent();cube.dispose();tire.dispose();cabShell.dispose();
  for(const m of materials.values())m.dispose();
 }
 update(0,false);
 return state;
}
