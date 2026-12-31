'use strict';
// Build one navigation field per store, only once a response unit is dispatched.
// All officers follow the same field and use the same walkable floor as the player.
function storeRoutes(walkable,D){
 const step=.42,w=Math.ceil(35/step),h=Math.ceil(D*2/step),count=w*h;
 const cells=new Array(count),queue=new Int32Array(count),next=new Int32Array(count);
 const index=(x,z)=>Math.round((z+D)/step)*w+Math.round((x+17.5)/step);
 for(let i=0;i<count;i++){
  const x=i%w*step-17.5,z=Math.floor(i/w)*step-D;
  if(walkable(x,z))cells[i]={x,z};
 }
 function closest(x,z){
  const n=index(x,z);
  if(cells[n])return n;
  let best=Infinity,id=-1;
  for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
   const i=n+j*w+k,c=cells[i];if(!c)continue;
   const d=(x-c.x)**2+(z-c.z)**2;
   if(d<best){id=i;best=d}
  }
  return id;
 }
 const dirs=[1,-1,w,-w];
 let last=-1;
 function track(x,z){
  const goal=closest(x,z);
  if(goal===last||goal<0)return;
  last=goal;next.fill(-1);next[goal]=goal;queue[0]=goal;
  let end=1;
  for(let j=0;j<end;j++){
   const i=queue[j];
   for(const dir of dirs){
    const n=i+dir;
    if(!cells[n]||next[n]!==-1)continue;
    const a=cells[n],b=cells[i];
    if(!walkable((a.x+b.x)/2,(a.z+b.z)/2))continue;
    next[n]=i;queue[end++]=n;
   }
  }
 }
 function clear(a,b){
  const steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.13);
  for(let j=1;j<steps;j++)if(!walkable(a.x+(b.x-a.x)*j/steps,a.z+(b.z-a.z)*j/steps))return false;
  return true;
 }
 function aim(a,b){
  if(clear(a,b))return b;
  let n=closest(a.x,a.z),target=cells[n]||a;
  for(let i=0;i<10&&next[n]>=0;i++){
   n=next[n];
   if(!clear(a,cells[n]))break;
   target=cells[n];
  }
  return target;
 }
 return {track,aim,clear};
}

function roomDoor(k,D,garage=false){
 const {scene,box,ink}=k;
 const doors=[],wide=garage?3/1.62:1,tall=garage?4.2/2.74:1;
 if(k.upper){
  // Upper floors end in a picture window rather than a street door.
  box(0,0,D,3.26,.55,.16,ink);box(0,.55,D+.03,3.26,2.19,.02,0x9fd5ed,false,1);
  for(let i=-1;i<=1;i++)box(i*1.08,.55,D-.02,.07,2.19,.08,ink);
  box(0,1.6,D-.02,3.26,.06,.08,ink);return ()=>{};
 }
 // Sliding entrance with a short vestibule outside the playable floor.
 for(const s of [-1,1]){
  for(const [x,y,z,w,h,d,c] of [[.81,1.37,0,1.61,2.74,.1,ink],[.81,1.65,-.07,1.32,1.71,.05,0x46677e],[.17,1.15,-.13,.06,.56,.08,0xd8b76e]]){
   // A walk-in venue uses the street doors instead, with no vestibule.
   if(k.fit)continue;
   const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color:c}));
   part.position.set(x*s*wide,y*tall,D-.2+z);part.scale.set(wide,tall,1);
   doors.push({part,x:x*s*wide,s});scene.add(part);
  }
  if(!k.fit)box(s*1.73*wide,0,D+1.5,.18,3.1*tall,3.5,ink);
 }
 if(!k.fit)box(0,-.15,D+1.5,3.6*wide,.15,3.6,0x77828b);
 if(!k.fit)box(0,0,D+3.4,3.6*wide,3.1*tall,.1,0x12283e);
 return fraction=>{for(const {part,x,s} of doors)part.position.x=x+s*fraction*1.62*wide};
}
function storeResponse(k,D){
 const {scene}=k,door=roomDoor(k,D),squad=[];
 const lights=[-1,1].map(s=>{
  const light=new T.PointLight(s<0?0xff1937:0x2677ff,0,7);
  light.position.set(s,2,D+.35);scene.add(light);return light;
 });
 let routes=null,time=0,contact=0,nextStrike=0,grabUntil=0,taps=0,immuneUntil=0;
 function resist(){
  if(!grabUntil)return;
  if(++taps>=7){grabUntil=0;immuneUntil=time+2.5}
 }
 function spawn(police){
   const outfit=police?employers['Police patrol']:['','','SECURITY',0x626c7a,0x202734,0xdac88b,'officer'];
   const unit=createWalker(3,0,false,outfit);
   unit.position.set(squad.length%2?-.66:.66,0,D+1.48);
   unit.userData.shotState={hp:police?44:40};
   scene.add(unit);squad.push(unit);
 }
 function update(dt,room,level,police,playerState,hurt){
  const player=room.location;
  routes??=storeRoutes(room.walkable,D);
  time+=dt;
  door(Math.min(1,time*2.4));
  lights.forEach((l,i)=>l.intensity=Math.floor(time*6)%2===i?10:0);
  if(squad.length<(police?Math.min(4,level):1)&&time>.25+squad.length*1.7){
   spawn(police);
  }
  routes.track(player.x,player.z);
  let near=Infinity;
  for(const [i,unit] of squad.entries()){
   const shot=unit.userData.shotState,age=time-(shot.at??-Infinity);
   if(!shot.hp){
    unit.rotation.x=T.MathUtils.smoothstep(age,0,.38)*1.52;
    unit.userData.update(time,dt,0);continue;
   }
   if(age<.52){
    unit.userData.update(time,dt,0,0,{stagger:.8*Math.sin(Math.PI*clamp(age/.52,0,1))});
    continue;
   }
   const a=unit.position,entering=a.z>D-.9;
   const goal=entering?{x:a.x,z:D-1.05}:routes.aim(a,player);
   const distance=Math.hypot(a.x-player.x,a.z-player.z);
   const dx=goal.x-a.x,dz=goal.z-a.z,length=Math.hypot(dx,dz);
   const close=!entering&&distance<1.36&&routes.clear(a,player);
   const speed=close&&distance<.93?0:2.65+.18*level+.07*i;
   const fraction=length?Math.min(1,speed*dt/length):0;
   let x=a.x+dx*fraction,z=a.z+dz*fraction;
   if(!entering){
    for(const other of squad){
     if(other===unit||!other.userData.shotState.hp)continue;
     const vx=x-other.position.x,vz=z-other.position.z,d=Math.hypot(vx,vz);
     if(d>0&&d<.72){x+=vx/d*(.72-d)*.5;z+=vz/d*(.72-d)*.5}
    }
    if(!room.walkable(x,z)){x=a.x+dx*fraction;z=a.z+dz*fraction}
   }
   if(entering||room.walkable(x,z))a.set(x,0,z);
   if(length>.01)unit.rotation.y=-Math.atan2(dx,-dz);
   if(dt&&police&&close&&!grabUntil&&time>=nextStrike&&time>=immuneUntil){
    unit.userData.punchAt=time;nextStrike=time+1.2;
    hurt(12,a);
    if(playerState.health>0&&playerState.health<=55){grabUntil=time+2.55;taps=0}
   }
   unit.userData.update(time,dt,speed);
   if(close||distance>=1.36)near=Math.min(near,distance);
  }
  if(police)return {count:squad.length,near,grabbed:!!grabUntil,taps,caught:!!grabUntil&&time>=grabUntil};
  contact=near<1.36?contact+dt:0;
  return {count:squad.length,near,contact,caught:contact>=1.8};
 }
 function snapshot(){
  return {time,contact,nextStrike,grabUntil,taps,immuneUntil,units:squad.map(o=>({position:o.position.toArray(),yaw:o.rotation.y,shot:o.userData.shotState}))};
 }
 function restore(saved,room,level,police,p){
  ({time,contact,nextStrike,grabUntil,taps,immuneUntil}=saved);
  for(const unit of saved.units){
   spawn(police);
   const o=squad.at(-1);o.position.fromArray(unit.position);o.rotation.y=unit.yaw;
   if(unit.shot)o.userData.shotState={...unit.shot};
  }
  return update(0,room,level,police,p,()=>{});
 }
 function hit(unit,damage){
  const state=unit.userData.shotState;
  state.hp=Math.max(0,state.hp-damage);state.at=time;
  unit.userData.punchAt=-Infinity;
  grabUntil=0;immuneUntil=time+.9;nextStrike=time+.75;
  return !state.hp;
 }
 return {update,squad,hit,door,resist,snapshot,restore,routeChanged(){routes=null}};
}

// Test the center of the shoulder view against the cashier and store geometry.
function cashierInSight(camera,clerk,people,walls){
 const {x,z}=clerk.position;
 const origin=camera.position,dir=camera.getWorldDirection(new T.Vector3());
 const ray=new T.Ray(origin,dir),hit=new T.Vector3();
 const target=new T.Box3(new T.Vector3(x-.29,.96,z-.22),new T.Vector3(x+.29,1.89,z+.22));
 if(!ray.intersectBox(target,hit))return false;
 const distance=hit.distanceTo(origin);
 if(distance<.45||distance>7.2)return false;
 const obstacle=new T.Box3(),at=new T.Vector3();
 function blocked(x,z,w,d,low,high){
  obstacle.min.set(x-w,low,z-d);obstacle.max.set(x+w,high,z+d);
  return ray.intersectBox(obstacle,at)&&at.distanceTo(origin)<distance;
 }
 for(const [x,z,w,d,low,high] of walls)if(blocked(x,z,w-.29,d-.29,low,high))return 'blocked';
 return people.some(o=>o.visible&&blocked(o.position.x,o.position.z,.22,.21,0,1.83))?'blocked':true;
}
