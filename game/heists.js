'use strict';
// Each item has a base value, bag space, interaction and collection time.
const heistTypes={
 Bank:{category:'banks',pin:'#69efb3',label:'Bank',color:'#164456',stars:3,response:32,brief:'Grab teller cash or drill the vault. Watch the drill heat.',goods:[
  ['Teller cash',1200,1,'cash',2],['Cash tray',1850,2,'cash',2.6],['Bearer bonds',2600,2,'bonds',3],['Vault reserve',8700,3,'vault',3.6]]},
 Jewelry:{category:'jewelers',pin:'#f597d5',label:'Jewelry store',color:'#432642',stars:2,response:26,brief:'Smash the cases and scoop up the pieces.',goods:[
  ['Register',550,1,'cash',1.2],['Gold watches',1250,2,'watches',1.6],['Emeralds',1800,2,'gems',1.8],['Pink diamonds',3600,3,'diamonds',2.5]]},
 Pawn:{category:'pawn',pin:'#fbc072',label:'Pawn shop',color:'#8d391f',stars:1,response:22,brief:'Appraise secondhand goods before packing them. A rare find can be worth more than a full bag.',goods:[
  ['Register',380,1,'cash',1],['Studio camera',680,2,'camera',1.3],['Turntable',840,3,'vinyl',1.5],['Vintage guitar',1150,3,'guitar',2]]},
 Arms:{category:'arms',pin:'#8eb69a',label:'Gun shop',color:'#304839',stars:2,response:29,brief:'Break the cases for weapons and ammo. Keep the cashier from reaching the exit.',goods:[
  ['Register',420,1,'cash',1.2],['Pistol case',0,1,'weapon',1.5,[[2,36,true]]],['SMG case',0,2,'weapon',2,[[4,90,true]]],
  ['Ammo case',0,2,'ammo',1.8,[[2,36],[4,90],[6,18],[5,90]]]]}
};
// Small shops share the robbery loop and use their own floor plans.
const smallShops={
 Deli:{category:'stores',pin:'#f2b663',label:'Deli',color:'#286052',stars:1,response:28,room:'Office',stages:2,
  brief:'Empty the till or pick the office door for the cash pouch.',
  goods:[['Register',280,1,'cash',1],['Gift card display',140,1,'cards',1],['Delivery receipts',170,1,'cards',1],['Office cash pouch',640,2,'cash',1.7]],
  counters:[[-3.5,4],[4.9,6],[-4.8,10],[2,17]],doorX:-3.5},
 Records:{category:'stores',pin:'#bb97f5',label:'Record shop',color:'#534078',stars:1,response:29,room:'Stockroom',stages:3,
  brief:'Grab the till or take a boxed collectible from the stockroom.',
  goods:[['Register',320,1,'cash',1],['Used turntable',230,2,'vinyl',1.3],['Signed pressing',400,2,'vinyl',1.5],['Boxed original pressing',940,3,'vinyl',2]],
  counters:[[3.8,9],[-4.7,5],[-5.65,7.65],[-2,17]],doorX:3.5},
 Boutique:{category:'stores',pin:'#f19ab9',label:'Boutique',color:'#854a63',stars:1,response:28,room:'Office',stages:2,
  brief:'Clear the till or pick the office door for the deposit pouch.',
  goods:[['Register',360,1,'cash',1],['Designer bag',420,2,'bag',1.4],['Accessory display',280,2,'bag',1.4],['Deposit pouch',780,2,'cash',1.8]],
  counters:[[5.1,5],[-4.9,5],[-4.9,10],[2,17]],doorX:0},
 Electronics:{category:'stores',pin:'#67cbe7',label:'Electronics shop',color:'#28546b',stars:2,response:25,room:'Service room',stages:3,
  brief:'Smash a display for used electronics, or pick the service room door for premium stock.',
  goods:[['Register',390,1,'cash',1],['Handheld consoles',410,2,'devices',1.4],['Camera lenses',550,2,'devices',1.7],['Repaired camera kit',1100,3,'camera',2]],
  counters:[[0,9],[-3.85,5],[3.85,5],[-2,17]],doorX:-5.1}
};
Object.assign(smallShops,{
 Bookshop:{category:'stores',pin:'#d9a56a',label:'Bookshop',color:'#714c34',stars:1,response:29,room:'Rare books room',stages:3,
  brief:'Take the till or pick the rare books room for a first edition.',
  goods:[['Register',260,1,'cash',1],['Art monographs',190,1,'books',1.2],['Signed hardbacks',470,2,'books',1.6],['Rare first edition',930,3,'books',2]],
  counters:[[-4.9,4],[4.65,5],[4.4,10],[2.2,17]],doorX:4.75},
 Pharmacy:{category:'stores',pin:'#73d5a7',label:'Pharmacy',color:'#247260',stars:1,response:27,room:'Dispensary',stages:2,
  brief:'Take the till or pick the dispensary for the cash pouch.',
  goods:[['Register',310,1,'cash',1],['Wellness display',160,1,'cards',1],['Skin care sets',340,2,'bag',1.4],['Dispensary cash pouch',740,2,'cash',1.8]],
  counters:[[3.8,10.2],[-5.3,4],[5.5,5],[-2,17]],doorX:-4}
});
Object.assign(heistTypes,smallShops);

const advancedStoreLoot={
 'Canal Tech Exchange':['Prototype imaging kit',5900],
 'Queens Tech Exchange':['Prototype imaging kit',5900],
 'Yorkville Threads':['Limited-run designer collection',5200],
 'Flushing Threads':['Limited-run designer collection',5200],
 'Bowery Paperback':['Inscribed first-edition set',6400],
 'Bedford Paperback':['Inscribed first-edition set',6400]
};
const layeredShops={
 'Switchyard Electronics':{
  first:'Repair workshop',inner:'Prototype cage',doorX:-4.9,innerX:4.8,left:-8,right:8,depth:19,
  basic:[-4.9,16],premium:[4,23],loot:['Prototype camera crate',6900,3,'camera',2.35]
 },
 'Marigold Atelier':{
  first:'Cutting room',inner:'Sample archive',doorX:0,innerX:5.3,left:2.5,right:8,depth:18,
  basic:[-3.5,16],premium:[5.35,22],loot:['Runway sample collection',6200,3,'bag',2.2]
 },
 'Folio & Finch':{
  first:'Receiving room',inner:'Rare book vault',doorX:4.5,innerX:-5.45,left:-8,right:-3.1,depth:20,
  basic:[3.8,16.3],premium:[-5.45,23.5],loot:['Illustrated first-edition folio',7400,3,'books',2.35]
 }
};
// A panel belongs to a room. Its gate and room bounds apply even when the
// panel is within interaction range on the other side of a partition.
const shopSecurityPlans=[
 [['Switchyard Electronics'],[
  ['Cameras','staff',-1.85,15.4],['Alarm','inner',6.35,22.7,13]]],
 [['Marigold Atelier'],[
  ['Alarm','staff',-5.85,17,10],['Cameras','side',7.25,11.75]]],
 [['Folio & Finch'],[
  ['Cameras','side',-7.2,10.6],['Alarm','inner',-7.15,22.2,12]]],
 [['Inwood Corner Deli'],[
  ['Cameras','side',6.2,11.75],['Alarm','staff',-5.8,18,9]]],
 [['Chelsea Lunch Counter','Bay Ridge Lunch Counter'],[
  ['Alarm','side',6.2,11.75,8],['Cameras','staff',-6,15.8]]],
 [['Fort Tryon Records','Jamaica Record Exchange'],[
  ['Cameras','side',-7.15,11.5],['Alarm','staff',5.7,18.9,10]]],
 [['Village Turntable','Coney Island Records'],[
  ['Alarm','side',-7.15,11.5,8],['Cameras','staff',6.2,18.8]]],
 [['Washington Heights Clothiers','Fordham Clothiers'],[
  ['Cameras','side',7.25,11.75],['Alarm','staff',-5.6,18.3,10]]],
 [['Broadway Bench Electronics','Newark Bench Electronics'],[
  ['Alarm','side',5.55,11.75,8],['Cameras','staff',5.9,18.6]]],
 [['Hudson Heights Books','Riverdale Book Exchange'],[
  ['Cameras','side',-7.2,10.6],['Alarm','staff',-5.7,18.8,10]]],
 [['West Harlem Pharmacy','Bergenfield Pharmacy'],[
  ['Cameras','staff',5.9,17],['Alarm','sales',-6.9,9.8,6]]]
];
const shopSecurity=Object.fromEntries(shopSecurityPlans.flatMap(([names,panels])=>names.map(name=>[name,panels])));
const securityPanelFlag=panel=>panel.name==='Cameras'?'cameraCut':'alarmCut';

// Waypoints are in shop-local coordinates and include a pause at selected posts.
const storeGuardRoutes=Object.fromEntries([
 [['Switchyard Electronics'],[[-2.15,3.25,1],[-2.15,11.55,0],[-4.85,11.55,2.7],[-2.15,11.55,0],[2.15,11.55,.7],[2.15,3.25,1.3]]],
 [['Canal Tech Exchange','Queens Tech Exchange'],[[2.15,6.7,.7],[2.15,11.65,1.4],[-4.95,11.65,2.4],[-2.15,11.65,0],[-2.15,6.7,1]]],
 [['Marigold Atelier'],[[2.65,2.8,1.5],[2.65,8.4,.7],[2.65,12,1.6],[0,12,2.6],[-2.65,12,0],[-2.65,2.8,.65]]],
 [['Yorkville Threads','Flushing Threads'],[[-2.55,6.5,1.3],[2.55,6.5,0],[2.55,12.05,1.2],[0,12.05,2.55],[-2.55,12.05,0]]],
 [['Folio & Finch'],[[.1,3.2,1.6],[2.8,3.2,0],[2.8,11.6,0],[4.55,11.6,2.8],[2.8,11.6,0],[2.8,6.9,0],[.1,6.9,1.2]]],
 [['Bowery Paperback','Bedford Paperback'],[[.1,7.05,1.5],[2.8,7.05,0],[2.8,11.6,0],[5.25,11.6,2.7],[2.8,11.6,0],[2.8,7.05,.6]]]
].flatMap(([names,route])=>names.map(name=>[name,route])));
const storeAlleyExits={
 'Switchyard Electronics':{type:'locked',x:4.45},
 'Marigold Atelier':{type:'alarmed',x:5.2},
 'Folio & Finch':{type:'locked',x:-5.45},
 'Inwood Corner Deli':{type:'free',x:1.1},
 'Chelsea Lunch Counter':{type:'alarmed',x:1.1},
 'Bay Ridge Lunch Counter':{type:'alarmed',x:1.1},
 'Fort Tryon Records':{type:'locked',x:.1},
 'Jamaica Record Exchange':{type:'locked',x:.1},
 'Village Turntable':{type:'free',x:.1},
 'Coney Island Records':{type:'free',x:.1},
 'Riverdale Book Exchange':{type:'free',x:.1},
 'Hudson Heights Books':{type:'free',x:.1}
};
const alleyExitLabel=type=>type==='locked'?'Locked alley exit':type==='alarmed'?'Alarmed alley exit':'Alley exit';
const advancedLockEscapes=3;
const ownsDoorPick=(data,door)=>door.advanced?data.advancedLockpick===3:data.starterLockpick===3;

function shopGoods(place){
 const goods=heistTypes[place.kind].goods;
 if(!smallShops[place.kind])return goods;
 const stock=goods.map(([name,base,...rest],i)=>i===3?
  [...(advancedStoreLoot[place.name]||[name,Math.round(base*1.55)]),...rest]:goods[i]);
 const layered=layeredShops[place.name];
 if(layered){
  stock[3][2]=2;
  stock.push(layered.loot);
 }
 return stock;
}

function storeCameras(k,place,D){
 const {scene,walls,sign,ink}=k;
 const facing=place.shopFacing||1,H=3.65;
 const [tillX,tillDepth]=smallShops[place.kind].counters[0];
 const cameras=[
  {x:-6.9*facing,z:D-2.4,targetX:tillX*facing,targetZ:D-tillDepth+.9},
  {x:6.9*facing,z:D-11,targetX:-1*facing,targetZ:D-6}
 ].map(({x,z,targetX,targetZ})=>{
  const aim=new T.Vector3(targetX-x,-1.9,targetZ-z).normalize();
  const mount=new T.Group();mount.position.set(x,H,z);
  mount.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),aim);scene.add(mount);
  const housing=new T.Mesh(new T.BoxGeometry(.28,.21,.47),new T.MeshStandardMaterial({color:ink}));
  const lens=new T.Mesh(new T.CylinderGeometry(.09,.09,.055,12),new T.MeshStandardMaterial({color:0x496f85}));
  lens.rotation.x=Math.PI/2;lens.position.z=.26;
  const lamp=new T.Mesh(new T.SphereGeometry(.027,6,5),new T.MeshBasicMaterial({color:0x7ec9a8}));
  lamp.position.set(.105,.065,.245);mount.add(housing,lens,lamp);
  sign('CCTV',x,H-.42,z,.68,.22,'#203038');
  return {origin:mount.position,aim,lamp};
 });
 const point=new T.Vector3(),ray=new T.Ray(),box=new T.Box3(),hit=new T.Vector3();
 return {
  sees(location,crouch){
   point.set(location.x,location.y+1.55-.55*crouch,location.z);
   let spotted=false;
   for(const {origin,aim,lamp} of cameras){
    ray.origin.copy(origin);ray.direction.subVectors(point,origin);
    const distance=ray.direction.length();ray.direction.divideScalar(distance||1);
    const visible=distance<16&&aim.dot(ray.direction)>.76&&!walls.some(([x,z,w,d,lo,hi])=>{
     box.min.set(x-w+.29,lo,z-d+.29);box.max.set(x+w-.29,hi,z+d-.29);
     return ray.intersectBox(box,hit)&&hit.distanceTo(origin)<distance-.08;
    });
    lamp.material.color.setHex(visible?0xff522e:0x7ec9a8);
    spotted||=visible;
   }
   return spotted;
  },
  off(){for(const {lamp} of cameras)lamp.material.color.setHex(0x35444b)}
 };
}

function storeGuard(k,place,D){
 const route=storeGuardRoutes[place.name];
 if(!route)return null;
 const {scene,walls,motion}=k,facing=place.shopFacing||1;
 const stops=route.map(([x,depth,wait])=>({x:x*facing,z:D-depth,wait}));
 const outfit=['','','SECURITY',0x4d5866,0x20242c,0xd8bc76,'officer'];
 const person=createWalker(3,0,false,outfit),pos=person.position;
 scene.add(person);pos.set(stops[0].x,0,stops[0].z);
 let next=1,wait=stops[0].wait,noise=null,throwing=null,navigation=null,routeWalls=0,coins=2,cooldown=0,coinGlint=0,footCooldown=0;
 const angle=(a,b)=>-Math.atan2(b.x-a.x,a.z-b.z);
 person.rotation.y=angle(pos,stops[next]);
 const clearFloor=(x,z)=>Math.abs(x)<7.65&&Math.abs(z)<D-.36&&
  !walls.some(([X,Z,w,d,lo,hi])=>lo<1.8&&hi>.04&&Math.abs(X-x)<w&&Math.abs(Z-z)<d);
 const coin=new T.Mesh(new T.CylinderGeometry(.065,.065,.022,12),new T.MeshStandardMaterial({color:0xe0b457,metalness:.7}));
 coin.visible=false;scene.add(coin);
 const ray=new T.Ray(),bounds=new T.Box3(),hit=new T.Vector3();
 function clearRay(distance){
  return !walls.some(([x,z,w,d,lo,hi])=>{
   bounds.min.set(x-w+.29,lo,z-d+.29);bounds.max.set(x+w-.29,hi,z+d-.29);
   return ray.intersectBox(bounds,hit)&&hit.distanceTo(ray.origin)<distance-.08;
  });
 }
 function walkToward(target,dt,speed){
  const dx=target.x-pos.x,dz=target.z-pos.z,distance=Math.hypot(dx,dz);
  if(distance<.001||!dt)return 0;
  const stride=Math.min(distance,dt*speed);
  const yaw=angle(pos,target),gap=Math.atan2(Math.sin(yaw-person.rotation.y),Math.cos(yaw-person.rotation.y));
  person.rotation.y+=gap*(1-Math.exp(-dt*12));
  const x=pos.x+dx/distance*stride,z=pos.z+dz/distance*stride;
  if(!clearFloor(x,z))return 0;
  pos.set(x,0,z);return stride/dt;
 }
 function hear(point,kind){
  ray.origin.set(pos.x,1.3,pos.z);
  ray.direction.set(point.x-pos.x,.65-1.3,point.z-pos.z);
  const distance=ray.direction.length(),range=kind==='glass'?18:kind==='coin'?13:kind==='sprint'?8.5:2.15;
  if(distance>range||!clearFloor(point.x,point.z))return false;
  ray.direction.divideScalar(distance);
  if(!clearRay(distance)&&distance>range*.68)return false;
  noise={x:point.x,z:point.z,homeX:noise?.homeX??pos.x,homeZ:noise?.homeZ??pos.z,
   kind,phase:'approach',age:0};
  return true;
 }
 function investigate(dt){
  noise.age+=dt;
  if(noise.phase==='inspect'){
   if(noise.age<(noise.kind==='coin'?4.8:2.4))return 0;
   noise.phase='return';noise.age=0;
  }
  const returning=noise.phase==='return';
  const target=returning?{x:noise.homeX,z:noise.homeZ}:noise;
  const distance=Math.hypot(pos.x-target.x,pos.z-target.z);
  if(distance<(returning?.04:.32)||!returning&&noise.age>10){
   if(returning){noise=null;navigation=null}
   else{
    if(distance>.04)person.rotation.y=angle(pos,target);
    noise.phase='inspect';noise.age=0;
   }
   return 0;
  }
  if(!navigation||routeWalls!==walls.length){
   navigation=storeRoutes(clearFloor,D);routeWalls=walls.length;
  }
  navigation.track(target.x,target.z);
  return walkToward(navigation.aim(pos,target),dt,returning?1.65:2.25);
 }
 motion.push((t,dt)=>{
  cooldown=Math.max(0,cooldown-dt);footCooldown=Math.max(0,footCooldown-dt);
  coinGlint=Math.max(0,coinGlint-dt);
  if(!throwing&&!coinGlint)coin.visible=false;
  if(throwing){
   throwing.age+=dt;
   const u=Math.min(1,throwing.age/.38);
   coin.position.set(T.MathUtils.lerp(throwing.fromX,throwing.x,u),.04+Math.sin(Math.PI*u)*.9,
    T.MathUtils.lerp(throwing.fromZ,throwing.z,u));
   coin.rotation.x=u*8;
   if(u>=1){
    throwing.onLand(hear(throwing,'coin'));throwing=null;coinGlint=2.3;
   }
  }
  let speed=0;
  if(noise)speed=investigate(dt);
  else if(wait>0)wait=Math.max(0,wait-dt);
  else{
   const stop=stops[next];
   speed=walkToward(stop,dt,1.35);
   if(Math.hypot(stop.x-pos.x,stop.z-pos.z)<.035){
    next=(next+1)%stops.length;wait=stop.wait;
    if(wait>0)person.rotation.y=angle(pos,stops[next]);
   }
  }
  person.userData.update(t,dt,speed);
 });
 return {
  person,stops,hear,
  footstep(location,sprinting){
   if(footCooldown&&!(sprinting&&noise?.kind==='step'))return false;
   if(!sprinting&&noise&&noise.phase!=='return'&&Math.hypot(location.x-pos.x,location.z-pos.z)>1.45)return false;
   const heard=hear(location,sprinting?'sprint':'step');
   if(heard)footCooldown=sprinting?.5:.85;
   return heard;
  },
  get coins(){return coins},
  get investigating(){return !!noise&&noise.phase!=='return'},
  get distraction(){return noise?.kind},
  get inspection(){return noise?.phase},
  get ready(){return coins>0&&cooldown<=0&&!throwing},
  toss(location,onLand){
   if(!this.ready)return false;
   const sx=Math.sin(location.yaw),sz=-Math.cos(location.yaw);
   let reach=0;
   for(let d=.25;d<=7.5;d+=.25){
    if(!clearFloor(location.x+sx*d,location.z+sz*d))break;
    reach=d;
   }
   if(reach<1.5)return false;
   coins--;cooldown=2.8;
   throwing={fromX:location.x,fromZ:location.z,x:location.x+sx*reach,z:location.z+sz*reach,age:0,onLand};
   coin.position.set(location.x,.04,location.z);coin.visible=true;return true;
  },
  sees(location,crouch){
   ray.origin.set(pos.x,1.61,pos.z);
   ray.direction.set(location.x-pos.x,location.y+1.5-.52*crouch-1.61,location.z-pos.z);
   const distance=ray.direction.length(),yaw=person.rotation.y;
   if(distance<.05||distance>9.5||(Math.sin(yaw)*-ray.direction.x-Math.cos(yaw)*ray.direction.z)<distance*.58)return false;
   ray.direction.divideScalar(distance);
   return clearRay(distance);
  },
  snapshot(){
   const toss=throwing&&{fromX:throwing.fromX,fromZ:throwing.fromZ,x:throwing.x,z:throwing.z,age:throwing.age};
   return {x:pos.x,z:pos.z,yaw:person.rotation.y,next,wait,coins,cooldown,footCooldown,noise:noise&&{...noise},toss};
  },
  restore(saved){
   if(!saved||![saved.x,saved.z,saved.yaw,saved.wait].every(Number.isFinite)||!stops[saved.next]||
      !Number.isInteger(saved.next)||!clearFloor(saved.x,saved.z))return;
   pos.set(saved.x,0,saved.z);person.rotation.y=saved.yaw;next=saved.next;wait=clamp(saved.wait,0,4);
   coins=Number.isInteger(saved.coins)?clamp(saved.coins,0,2):2;
   cooldown=Number.isFinite(saved.cooldown)?clamp(saved.cooldown,0,2.8):0;
   footCooldown=Number.isFinite(saved.footCooldown)?clamp(saved.footCooldown,0,.85):0;
   const signal=saved.noise;
   if(signal&&['coin','glass','sprint','step'].includes(signal.kind)&&['approach','inspect','return'].includes(signal.phase)&&
      [signal.x,signal.z,signal.homeX,signal.homeZ,signal.age].every(Number.isFinite)&&
      clearFloor(signal.x,signal.z)&&clearFloor(signal.homeX,signal.homeZ)){
    noise={...signal};navigation=null;
   }
   const toss=saved.toss;
   if(toss&&[toss.fromX,toss.fromZ,toss.x,toss.z,toss.age].every(Number.isFinite)&&clearFloor(toss.x,toss.z)){
    throwing={...toss,age:clamp(toss.age,0,.38),onLand(){}};
    coin.visible=true;
   }
  }
 };
}

function smallShopFloor(k,place){
 const {box,sign,stop,shelf,table,ink,wood}=k;
 const layered=layeredShops[place.name],securityPlan=shopSecurity[place.name]||[];
 const spec=smallShops[place.kind],D=layered?13:11,W=8,H=4.25,z=D-13;
 const mirrored=place.shopFacing===-1,side=x=>mirrored?-x:x;
 const finish=new T.Color(spec.color);
 if(mirrored)finish.offsetHSL(.045,.12,-.05);
 const accent=finish.getHex();
 const trim=mirrored?0xd1d9d1:0xe9decf;
 box(0,-.16,0,W*2,.16,D*2,place.kind==='Records'?0x50445d:place.kind==='Deli'?0xc4cfc0:0xd3bdb1);
 box(0,H,0,W*2,.14,D*2,trim);
 if(!place.alley)box(0,0,-D,W*2,H,.18,trim,true);
 for(const side of [-1,1]){
  // Include the room shell in the camera's collision set. The player still
  // uses the floor bounds, while the follow camera must not slip through the
  // visual-only perimeter and expose the shop from outside.
  box(side*W,0,0,.18,H,D*2,trim,true);
  box(side*(W+1.62)/2,0,D,W-1.62,H,.18,trim,true);
  box(side*(W-.2),.02,0,.1,.16,D*2,accent);
 }
 box(0,2.74,D,3.24,H-2.74,.18,accent);
 sign('EXIT',0,3.06,D-.15,1.8,.37,'#176653','#ffffff',PI);
 for(const x of [-5,0,5])for(const depth of [3,8,12,17]){
  box(x,H-.19,D-depth,2.2,.12,.43,ink);
  box(x,H-.21,D-depth,1.95,.055,.36,0xffe7be,false,1);
 }
 stop('Sales floor',0,D-2.4);
 const makeDoor=(x,z,left,right,h,name,stages)=>shopRoomDoor(k,side(x),z,
  mirrored?-right:left,mirrored?-left:right,h,name,stages,accent);
 const door=makeDoor(layered?.doorX??spec.doorX,z,-W,W,H,layered?.first||spec.room,spec.stages);
 let alleyExit=null;
 if(place.alley){
  const {type,x,outside}=place.alley;
  alleyExit=makeDoor(x,-D+.14,-W,W,H,'Alley exit',type==='locked'?2:0);
  Object.assign(alleyExit,{outside,alarmed:type==='alarmed'});
  if(type!=='free')sign(type==='alarmed'?'ALARMED EXIT':'LOCKED EXIT',alleyExit.x,2.55,-D+.3,1.9,.22,'#763930');
 }
 let innerDoor=null;
 if(layered){
  const innerZ=D-layered.depth;
  innerDoor=makeDoor(layered.innerX,innerZ,layered.left,layered.right,H,layered.inner,0);
  innerDoor.advanced=true;
  innerDoor.contains=pos=>pos.z<innerZ&&side(pos.x)>layered.left&&side(pos.x)<layered.right;
  for(const edge of [layered.left,layered.right]){
   if(Math.abs(edge)<W)box(side(edge),0,(innerZ-D)/2,.21,H,innerZ+D,accent,true);
  }
  sign('HIGH SECURITY',innerDoor.x,2.57,innerZ+.15,1.9,.19,'#6d352c','#fff2c8');
  if(place.kind==='Electronics'){
   for(const x of [-2.3,1.9])shelf(side(x),0,innerZ+2.1,1.6,.8,5,3);
  }else if(place.kind==='Boutique'){
   table(side(1),0,-2.65,wood,1.3);
   table(side(-4.8),0,innerZ-2.4,wood,1.5);
  }else{
   for(const depth of [15.3,17.3])shelf(side(-.4),0,D-depth,2.2,.8,6,4);
  }
 }
 if(advancedStoreLoot[place.name]){
  door.advanced=true;
  sign('HIGH SECURITY',door.x,2.57,z+.15,1.9,.19,'#6d352c','#fff2c8');
 }
 sign(place.name.toUpperCase(),0,3.72,D-.17,5.6,.4,spec.color,'#ffffff',PI);
 const publicDoors=[];
 const sideRoom=(x,depth,left,right,name)=>{
  const Z=D-depth,front=makeDoor(x,Z,left,right,2.85,name,0);
  front.contains=pos=>pos.z<Z&&pos.z>z&&side(pos.x)>left&&side(pos.x)<right;
  for(const edge of [left,right]){
   if(Math.abs(edge)<W)box(side(edge),0,(Z+z)/2,.17,2.85,Z-z,accent,true);
  }
  publicDoors.push(front);
 };
 if(place.kind==='Deli'){
  for(const x of [-1.5,1.65])for(const depth of [6.7,9.35])shelf(side(x),0,D-depth,1.45,.84,4,3);
  sign('DELI & MARKET',0,3.47,z+.12,4.1,.48,spec.color);
  if(securityPlan.some(panel=>panel[1]==='side'))sideRoom(6.3,8.6,4.6,8,'Prep room');
 }else if(place.kind==='Records'){
  for(const x of [-1.8,.75])for(const depth of [4.1,7])shelf(side(x),0,D-depth,1.44,1.02,5,2);
  box(side(-5.65),.01,D-12.05,3.5,.035,1.6,0x8b674f);
  sign('LISTENING ROOM',side(-4.9),2.94,D-9.9,3.1,.38,spec.color);
  sideRoom(-5.8,10,-8,-2.7,'Listening room');
  table(side(-4.2),0,D-12,0x654836,1.4);
 }else if(place.kind==='Boutique'){
  for(const depth of [4,7.5,10.8])table(.1,0,D-depth,0x946f69,1.45);
  box(side(6.25),0,D-11.8,.12,2.55,1.2,accent,true);
  sideRoom(5.25,10,4,8,'Fitting room');
 }else if(place.kind==='Bookshop'){
  for(const depth of [5.3,8.6])for(const x of [-1.55,1.6])shelf(side(x),0,D-depth,1.48,.75,6,4);
  sideRoom(-5.3,7.65,-8,-3.9,'Reading room');
  table(side(-6.15),0,D-11.4,wood,1.3);
  sign('STAFF PICKS',0,3.44,z+.14,3,.44,spec.color);
 }else if(place.kind==='Pharmacy'){
  for(const x of [-2.2,1.25])for(const depth of [4.35,7.4])shelf(side(x),0,D-depth,1.85,.8,7,2);
  box(side(5.7),0,D-9.1,.85,.8,.43,0x86a9a9,true);
  sign('PRESCRIPTIONS',side(3.75),3.41,z+.14,3.1,.42,spec.color);
 }else{
  for(const x of [-6.6,6.6])for(const depth of [4,7.7,10.4])shelf(x,0,D-depth,1.45,.7,3,3);
  sign('TRADE-IN & REPAIR',0,3.4,z+.13,3.3,.44,spec.color);
  if(securityPlan.some(panel=>panel[1]==='side'))sideRoom(5.85,8.8,4.3,8,'Test lab');
 }
 for(const x of [-6.4,6.4])if(!alleyExit||Math.abs(x-alleyExit.x)>2.25)shelf(x,0,-D+1,1.85,.66,4,3);
 const store=heistFloor(k,place,D);
 store.staffDoor=door;store.publicDoors=publicDoors;store.innerDoor=innerDoor;
 store.cameras=storeCameras(k,place,D);
 store.guard=storeGuard(k,place,D);
 store.alleyExit=alleyExit;
 store.doors=[door,...publicDoors,...(innerDoor?[innerDoor]:[]),...(alleyExit?[alleyExit]:[])];
 store.points[3].accessDoor=door;
 if(innerDoor)store.points[4].accessDoor=innerDoor;
 const securityRooms={staff:door,inner:innerDoor,side:publicDoors[0]};
 store.securityPanels=securityPlan.map(([name,room,x,depth,delay=0])=>{
  const X=side(x),Z=D-depth,gate=securityRooms[room];
  const insideRoom=room==='sales'?pos=>pos.z>z:room==='staff'?pos=>pos.z<z&&!innerDoor?.contains(pos):gate.contains;
  box(X,0,Z,.78,1.18,.62,ink,true);
  sign(name.toUpperCase(),X,1.49,Z+.33,1.42,.34,spec.color);
  const consoleColor=name==='Cameras'?0x263a4c:0x5d332f;
  box(X,1.16,Z,.69,.38,.28,consoleColor);
  for(let j=-1;j<=1;j++)box(X+j*.17,1.21,Z+.18,.13,.034,.056,0xadbec4);
  const lamp=new T.Mesh(new T.BoxGeometry(.49,.19,.035),new T.MeshBasicMaterial({color:0x60e0ae}));
  lamp.position.set(X,1.37,Z+.153);k.scene.add(lamp);
  return {x:X,z:Z,name,delay,room:gate?.name||'Sales floor',
   duration:room==='inner'?2.8:room==='sales'?1.8:2.2,
   reachable:pos=>(!gate||gate.open)&&insideRoom(pos),
   cut(){
    lamp.material.color.setHex(0xffa767);
    if(name==='Cameras')store.cameras.off();
   }};
 });
 if(place.lockpickPractice){
  const vince=k.guest(-5.25,0,D-2.4,0,PI,['','','VINCE',0x43515d,0x272934,0xc28a66,'apron']);
  const practice={x:-6.65,z:D-3,stages:1,name:'Practice latch'};
  box(practice.x,0,practice.z,.86,1.55,.52,wood,true);
  box(practice.x,1.17,practice.z+.27,.24,.25,.06,ink);
  sign('PRACTICE LATCH',practice.x,1.83,practice.z+.27,1.75,.32,spec.color);
  store.training={vince,practice};
 }
 return {depth:D,store,height:(x,Z)=>Math.abs(x)<W-.35&&Math.abs(Z)<D-.36?0:null};
}

function shopRoomDoor(k,x,z,leftEdge,rightEdge,height,name,stages,color){
 const {scene,box,wall,walls,motion,sign,brass}=k,half=1.05;
 for(const [left,right] of [[leftEdge,x-half],[x+half,rightEdge]])
  box((left+right)/2,0,z,right-left,height,.22,color,true);
 box(x,2.5,z,half*2,Math.max(.12,height-2.5),.22,color,true);
 sign(name.toUpperCase(),x,2.93,z+.14,1.92,.4,'#22333a');
 const hinge=new T.Group();hinge.position.set(x-half,0,z);scene.add(hinge);
 for(const [w,h,d,c,X,Y,Z] of [[2.08,2.49,.13,color,1.05,1.245,0],[.16,.12,.16,brass,1.88,1.06,.08]]){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c}));
  mesh.position.set(X,Y,Z);hinge.add(mesh);
 }
 wall(x,0,z,2.1,2.5,.15);
 const blocker=walls[walls.length-1];
 const door={x,z,name,stages,open:false,unlock(){
  if(door.open)return;
  door.open=true;walls.splice(walls.indexOf(blocker),1);
 }};
 motion.push((t,dt)=>{if(door.open)hinge.rotation.y=Math.min(PI*.51,hinge.rotation.y+dt*5)});
 return door;
}
// Each branch has a stable stock list. The maximum must fit in the six-slot bag.
function storeStock(a){
 const goods=shopGoods(a);
 const rand=seeded(Math.round(a.b.x*137+a.b.z*991));
 const scale=a.kind==='Bank' ? 1.25+rand()*.65 : a.kind==='Jewelry' ? .8+rand()*.38 : .48+rand()*.28;
 const values=goods.map(([name,base],i)=>{
  const variety=a.kind==='Pawn'&&i ? .72+rand()*.55 : .94+rand()*.12;
  return Math.round(base*scale*variety/5)*5;
 });
 let max=0;
 for(let mask=1;mask<1<<values.length;mask++){
  let slots=0,value=0;
  values.forEach((amount,i)=>{
   if(mask&(1<<i)){slots+=goods[i][2];value+=amount}
  });
  if(slots<=6)max=Math.max(max,value);
 }
 const summary=a.kind==='Arms'?'Weapons & ammunition cases':'$'+values[0].toLocaleString('en-US')+' cash · $'+max.toLocaleString('en-US')+' max';
 return {values,max,summary};
}
function addHeistStores(add,real){
 const spots=real?[
  ['Union Jewelers','Jewelry',250,6410],['Broadway Pawn','Pawn',-410,4600],['Lexington Exchange','Pawn',1100,3390],['Hudson Trust','Bank',-130,4680]
 ]:[
  ['Hudson Trust','Bank',0,-1390],['Uptown Federal','Bank',115,-3350],['Garden State Trust','Bank',-4470,270],
  ['Hudson Gems','Jewelry',-209,-1860],['Kings Gold','Jewelry',2730,2430],['Flushing Diamonds','Jewelry',5240,-2830],
  ['Riverfront Jewelers','Jewelry',-2060,340],['Bronx Watch Co.','Jewelry',675,-5350],
  ['Delancey Pawn','Pawn',454,640],['Crown Exchange','Pawn',2950,1750],['Astoria Trade','Pawn',2800,-2570],
  ['Metro Pawn','Pawn',-4320,405],['Fordham Exchange','Pawn',1040,-5840],['St. George Pawn','Pawn',-1900,5460]
 ];
 for(const s of spots)add(...s);
}
function markHeistStore(a){
 const spec=heistTypes[a.kind];
 if(!spec)return;
 a.category=spec.category;a.stock=storeStock(a);
 cityLabel(a.sign,spec.label.toUpperCase(),0,4.63,.08,spec.color,4.65);
 const trim=new T.Mesh(new T.BoxGeometry(4.85,.1,.88),new T.MeshBasicMaterial({color:0xffca75}));
 trim.position.set(0,3.05,.39);a.sign.add(trim);
}
function heistFloor(k,place,D){
 const {scene,box,sign,guest,ink,brass,white,motion,random}=k;
 const spec=heistTypes[place.kind],bank=place.kind==='Bank',gems=place.kind==='Jewelry',arms=place.kind==='Arms';
 const shop=smallShops[place.kind],checkout=shop?.counters[0]||[-2.25,5.15],facing=place.shopFacing||1;
 const exit={x:0,z:D-1.75},people=[],points=[],assets=new Map();
 function group(parent,x=0,y=0,z=0){
  const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;
 }
 function mesh(parent,shape,c,x,y,z,w,h,d){
  if(!assets.has(shape))assets.set(shape,shape==='gem'?new T.OctahedronGeometry(1):shape==='disk'?new T.CylinderGeometry(1,1,1,32):shape==='ring'?new T.TorusGeometry(1,.08,6,24):new T.BoxGeometry());
  if(!assets.has(c))assets.set(c,new T.MeshStandardMaterial({color:c,roughness:.33,metalness:.23}));
  const m=new T.Mesh(assets.get(shape),assets.get(c));m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m;
 }
 const cube=(g,...args)=>mesh(g,'cube',...args);
 const accent=bank?0x1d4f5b:gems?0x4c3049:arms?0x465a4b:0x853419;
 // Brass-inlaid aisle, with a clear path back from each counter to the door.
 for(const s of [-1,1]){
  box(s*.91,.017,D-9,.04,.014,15,brass);
  for(let j=0;j<5;j++){
   const z=D-4-3*j;
   box(s*2.88,4.1,z,.035,.9,.035,brass);
   box(s*2.88,4.03,z,1.5,.09,.22,0xffe6c1,false,1);
  }
  
 }
 // Hostages: they drop when the gun comes out, and now and then one gets brave.
 const hostages=[[-.95,D-4.6,.5],[1.05,D-6.9,-.7],[-1,D-10.6,.9],[1.1,D-13.2,-.4]].map(([x,z,turn])=>{
  const o=guest(x,0,z,0,PI+turn);people.push(o);return o;
 });
 const clerk=guest(facing*checkout[0],0,D-(shop?checkout[1]+1.23:6.38),0,PI,['','','STAFF',bank?0x235367:gems?0x402d46:0x657382,0x1b2534,0xffdc85,bank||gems?'suit':'apron']);
 const cashierFights=arms&&random()<.42;
 let cashierGun=null,cashierFlash=null;
 if(arms){
  cashierGun=carriedModel(2);
  cashierGun.traverse(o=>{
   if(o.geometry)o.geometry=o.geometry.clone();
   if(o.material)o.material=o.material.clone();
  });
  cashierFlash=new T.Mesh(new T.OctahedronGeometry(.105),new T.MeshBasicMaterial({color:0xffcc70}));
  cashierFlash.position.set(0,.07,-cashierGun.userData.muzzle-.075);
  cashierFlash.visible=cashierGun.visible=false;
  cashierGun.add(cashierFlash);clerk.sockets.hands[1].add(cashierGun);
  motion.push((t,dt)=>{
   if(clerk.userData.counterCrouch)clerk.userData.update(t,dt,0,0,{crouch:clerk.userData.counterCrouch});
  });
 }
 // The live marker follows the current interaction rather than a fixed camera angle.
 const marker=group(scene);marker.visible=false;
 const light=new T.MeshBasicMaterial({color:0xffbc40});
 const point=new T.Mesh(new T.ConeGeometry(.135,.22,4),light);
 point.rotation.z=PI;marker.add(point);
 const response=storeResponse(k,D);
 const exitLight=new T.PointLight(0x3cff95,0,7);
 exitLight.position.set(0,1.9,D-.72);scene.add(exitLight);
 motion.push((t,dt)=>{
  point.position.y=.085*Math.sin(t*4);point.rotation.y=t;
 });
 const beacon=new T.PointLight(0xff3221,0,10);beacon.position.set(0,3.2,D-7);scene.add(beacon);
 const layered=layeredShops[place.name];
 const coords=layered?[...shop.counters.slice(0,3),layered.basic,layered.premium]:shop?.counters||[[-2.22,5.15],[2.35,8.25],[-2.35,11.85],[0,15.85]];
 for(const [i,[name,base,slots,kind,seconds,gear]] of shopGoods(place).entries()){
  const [counterX,depth]=coords[i],x=facing*counterX,z=D-depth,vault=kind==='vault',wide=vault?3.33:2.52;
  const root=group(scene,x,0,z),stock=group(root,0,1.04,0);
  const a={x,z,name,base,slots,kind,seconds,stock,root,gear,glass:(gems||arms)&&i>0||kind==='devices',appraise:!shop&&!bank&&!gems&&!arms&&i>0};
  points.push(a);
  a.tamperAlarm=!!layered&&i===4||!!shop&&!!shopSecurity[place.name]&&a.glass;
  if(a.tamperAlarm)sign('ALARMED',x,2.2,z+.22,1.38,.25,'#812f2b');
  box(x,0,z,wide,.97,1.19,accent,true);
  box(x,.95,z,wide+.07,.08,1.25,bank?0xc4cfd0:ink);
  for(const y of [.1,.85])box(x,y,z+.606,wide,.032,.02,brass);
  sign(name.toUpperCase(),x,.49,z+.621,wide*.89,.41,spec.color,'#fff0c2');
  if(i===0){
   const drawer=cube(root,ink,-.78,1.11,.03,.49,.13,.36);
   motion.push(()=>{drawer.position.z=a.taken?.24:.03});
   cube(root,ink,-.78,1.33,0,.49,.36,.075);
   cube(root,0x6edab4,-.78,1.34,.044,.41,.24,.01);
   sign(bank?'TELLER  01':'CHECKOUT',x,2.74,z,2.4,.47,spec.color);
   for(const dx of [-1.08,1.08])box(x+dx,2.95,z,.02,2.05,.02,brass);
  }
  if(vault){
   for(const s of [-1,1])cube(root,0x4e6173,s*1.52,1.92,0,.27,2.1,1.28);
   cube(root,0x4e6173,0,2.94,0,3.3,.18,1.27);
   cube(root,ink,0,1.91,-.57,3.15,2,.12);
   a.door=group(root,-1.39,1.94,.6);
   cube(a.door,0x788798,1.39,0,0,2.78,1.84,.16);
   for(const [r,c,d] of [[.87,ink,.1],[.78,0xb6c7cf,.16],[.62,0x526474,.22],[.19,brass,.28]])
    mesh(a.door,'disk',c,1.39,0,d,r,.09,r).rotation.x=PI/2;
   for(let n=0;n<3;n++)cube(a.door,brass,1.39,0,.32,.065,1.11,.075).rotation.z=n*PI/3;
   mesh(a.door,'ring',brass,1.39,0,.32,.53,.53,.52);
  }
  if(kind==='cash'||vault||kind==='bonds'){
   const count=vault?15:kind==='bonds'?3:6;
   for(let j=0;j<count;j++){
    const x=(j%3-1)*.42+(i===0?.32:0),y=.061+Math.floor(j/3)*.122;
    cube(stock,kind==='bonds'?0xeedcb5:vault?0xf8b533:0x6bb685,x,y,0,.39,.119,.29);
    cube(stock,white,x,y,0,.077,.127,.307);
   }
  }else if(a.glass){
   a.cover=group(root,0,1.04,0);
   const pane=cube(a.cover,0xa8deef,0,.36,0,2.45,.74,1.17);
   pane.material.transparent=true;pane.material.opacity=.24;pane.material.depthWrite=false;
   for(const s of [-1,1]){
    cube(a.cover,brass,s*1.2,.37,.55,.04,.74,.04);
    cube(a.cover,brass,0,.74,s*.56,2.44,.036,.04);
   }
   if(kind==='weapon'){
    const item=carriedModel(gear[0][0]);
    item.traverse(o=>{
     if(o.geometry)o.geometry=o.geometry.clone();
     if(o.material)o.material=o.material.clone();
    });
    item.rotation.y=PI/2;item.scale.setScalar(2.4);item.position.set(.15,.26,0);stock.add(item);
   }else for(let j=-2;j<=2;j++){
    const pos=j*.44;
    if(kind==='ammo'){
     cube(stock,j%2?0x657758:0xb89356,pos,.16,0,.37,.3,.48);
     cube(stock,white,pos,.22,.246,.21,.12,.014);
     continue;
    }
    cube(stock,0xece0d5,pos,.08,0,.36,.16,.41);
    if(kind==='devices'){
     cube(stock,0x242c38,pos,.26,0,.39,.17,.29);
     cube(stock,0x75c6da,pos,.349,0,.25,.012,.18);
    }else if(kind==='watches'){
     mesh(stock,'ring',brass,pos,.31,0,.132,.15,.13).rotation.y=PI/2;
     mesh(stock,'disk',0xf5c261,pos,.34,.13,.114,.07,.114).rotation.x=PI/2;
    }else{
     const gem=mesh(stock,'gem',kind==='gems'?0x09ce94:0xff78b7,pos,.36,0,.179,.21,.179);
     motion.push(t=>gem.rotation.y=t+j);
    }
   }
   a.fragments=Array.from({length:20},()=>mesh(root,'gem',0xd2f8ff,random()*2.2-1.1,1.35,.57,.036,.112,.051));
   for(const bit of a.fragments)bit.visible=false;
  }else if(kind==='books'){
   for(let j=-2;j<=2;j++){
    cube(stock,j%2?accent:0x9f6d45,j*.26,.16,0,.205,.32,.29);
    cube(stock,0xe8ddc6,j*.26,.29,.01,.18,.06,.26);
   }
  }else if(kind==='bag'||kind==='cards'){
   for(let j=-1;j<=1;j++){
    cube(stock,kind==='bag'?0xac6c52:0xe5b46a,j*.63,.16,0,.49,.32,.32);
    cube(stock,brass,j*.63,.34,.02,.18,.06,.15);
   }
  }else if(kind==='camera'){
   cube(stock,ink,0,.27,0,.85,.53,.38);cube(stock,ink,0,.61,0,.36,.19,.29);
   mesh(stock,'disk',0x456d89,0,.27,.32,.22,.38,.22).rotation.x=PI/2;
  }else if(kind==='vinyl'){
   cube(stock,0xd7c4a1,0,.16,0,1.46,.31,.99);
   mesh(stock,'disk',ink,0,.34,0,.46,.065,.46);
   mesh(stock,'disk',0xee592d,0,.38,0,.16,.019,.16);
   cube(stock,ink,.48,.42,0,.06,.08,.78).rotation.y=.3;
  }else{
   for(const [y,r] of [[.39,.42],[.85,.31]])mesh(stock,'disk',0xec9430,0,y,0,r,.19,r).rotation.x=PI/2;
   mesh(stock,'disk',ink,0,.68,.1,.15,.02,.15).rotation.x=PI/2;
   cube(stock,0x5d2a15,0,1.54,0,.148,1.34,.12);
   for(const dx of [-.04,0,.04])cube(stock,white,dx,1.23,.13,.008,1.85,.008);
  }
  motion.push((t,dt)=>{
   if(a.door&&a.open)a.door.rotation.y=Math.max(-1.77,a.door.rotation.y-dt*2.5);
   if(a.broken!=null&&a.broken<.8){
    a.broken+=dt;const u=a.broken;
    a.fragments.forEach((bit,j)=>{
     bit.visible=u<.75;bit.position.y=Math.max(.06,1.35+u*(j%4)-6*u*u);bit.position.z=.57+Math.min(.75,u)*(.4+j%3*.35);bit.rotation.x=u*j;
    });
   }
   if(a.taken){stock.scale.multiplyScalar(Math.exp(-dt*8));stock.position.y+=dt*.73}
  });
 }
 motion.push(t=>beacon.intensity=clerk.userData.surrender?4+3.5*Math.sin(t*9):0);
 // Thermal drill that clamps onto the vault door while it is being cut.
 const vaultPoint=points.find(a=>a.kind==='vault');
 let drill=null;
 if(vaultPoint){
  const rig=group(vaultPoint.door,1.39,-.02,.46),bit=group(rig);
  cube(rig,0xd8661f,0,0,.2,.34,.26,.34);cube(rig,0x20242c,0,0,.4,.2,.18,.12);
  cube(rig,0x20242c,0,-.2,.2,.09,.22,.09);
  mesh(bit,'disk',0xc9d2da,0,0,-.04,.04,.22,.04).rotation.x=PI/2;
  const glow=new T.PointLight(0xff9a2e,0,4);glow.position.set(0,0,-.05);rig.add(glow);
  const sparkMat=new T.MeshBasicMaterial({color:0xffd36b}),sparkGeo=new T.BoxGeometry(.02,.02,.06);
  const sparks=Array.from({length:26},()=>{const m=new T.Mesh(sparkGeo,sparkMat);rig.add(m);m.visible=false;return m});
  rig.visible=false;
  drill={rig,on:false};
  motion.push(t=>{
   if(!rig.visible)return;
   bit.rotation.z=drill.on?t*40:bit.rotation.z;
   glow.intensity=drill.on?5+3*Math.sin(t*37):0;
   sparks.forEach((m,i)=>{
    m.visible=drill.on;
    const u=(t*2.6+i*.137)%1,a=i*2.399;
    m.position.set(Math.cos(a)*u*.55,Math.sin(a)*u*.45-u*u*.6,.04+u*.35);m.lookAt(0,0,0);
   });
  });
 }
 function stand(o,down){
  o.userData.surrender=true;o.userData.held=true;
  o.rotation.order='YXZ';o.rotation.x=down?-PI/2+.04:0;o.position.y=down?.2:0;
 }
 return {exit,points,response,clerk,hostages,drill,cashierFights,cashierGun,cashierFlash,
  inSight:camera=>cashierInSight(camera,clerk,people,k.walls),
  aimedAt:(camera,o)=>aimingAt(camera,o.position,k.walls),
  down:o=>stand(o,true),
  rise:o=>{stand(o,false);o.userData.surrender=false},
  focus(a,alarm=false){
  marker.visible=!!a;
  if(a){
   marker.position.set(a.x,a===exit?2.22:a.kind==='vault'?3.35:a.kind==='guitar'?3.6:a.glass&&!a.broken?2.08:1.84,a.z);
   light.color.setHex(a===exit?0x43ffc3:alarm?0xff2d2d:0xffbc40);
   if(alarm)marker.position.y=2.25;
  }
  exitLight.intensity=a===exit?5:0;
  if(a===clerk.position)marker.position.set(a.x,2.2,a.z);
 },panic(){
  clerk.userData.surrender=true;
  for(const o of hostages)stand(o,true);
 }};
}

// Is the middle of the screen on this person, standing or flat on the floor?
function aimingAt(camera,at,walls){
 const origin=camera.position,dir=camera.getWorldDirection(new T.Vector3());
 const ray=new T.Ray(origin,dir),hit=new T.Vector3();
 const box=new T.Box3(new T.Vector3(at.x-.55,0,at.z-.55),new T.Vector3(at.x+.55,1.95,at.z+.55));
 if(!ray.intersectBox(box,hit))return false;
 const far=hit.distanceTo(origin),wall=new T.Box3(),point=new T.Vector3();
 if(far>16)return false;
 return !walls.some(([x,z,w,d,low,high])=>{
  wall.min.set(x-w+.3,low,z-d+.3);wall.max.set(x+w-.3,high,z+d-.3);
  return ray.intersectBox(wall,point)&&point.distanceTo(origin)<far-.4;
 });
}

// Optional crew. Each one changes the job and takes a share of the take.
const heistCrew=[
 {id:'hacker',name:'Nyx',role:'Hacker',cut:.12,perk:'Loops the cameras · 12 more seconds before response'},
 {id:'muscle',name:'Big Tony',role:'Crowd control',cut:.14,perk:'Hostages stay scared longer · more time to stop a hero'},
 {id:'driver',name:'Rosa',role:'Driver',cut:.1,perk:'Waits outside with your car running · shake them within 60 m, not 75'}
];

function heistSystem(api){
 const {p,doors,pursuit,money,row,note,save,mark,close,earn,notify,models}=api;
 const make=(tag,id,html)=>{const el=document.createElement(tag);el.id=id;el.hidden=true;el.innerHTML=html;document.body.append(el);return el};
 const panel=make('section','heist','<header><span></span><b></b></header><div class="crowd"><em>CROWD</em><u><i></i></u></div><div class="haul"><strong></strong><div class="space"></div></div><div class="instruction"></div><div class="dial" hidden><i></i><b></b></div><div class="pick"><button></button><button></button></div>');
 const [head,crowdBar,haul,tip,dial,choices]=panel.children;
 const [primary,exit]=choices.children;
 const coinButton=document.createElement('button');coinButton.hidden=true;
 coinButton.className='tossCoin';coinButton.onclick=tossCoin;choices.insertBefore(coinButton,exit);
 const guardStatus=document.createElement('small');
 guardStatus.className='cctvStatus';guardStatus.hidden=true;panel.append(guardStatus);
 const cctvStatus=document.createElement('small');
 cctvStatus.className='cctvStatus';cctvStatus.hidden=true;panel.append(cctvStatus);
 const cycle=document.createElement('button');choices.insertBefore(cycle,exit);
 cycle.textContent=controls.name('KeyT')+' · Next';
 cycle.onclick=nextLoot;
 const marks=Array.from({length:6},()=>haul.lastChild.appendChild(document.createElement('i')));
 const radioBox=make('div','heistRadio','<b></b><span></span>');
 const card=make('div','heistResult','<div><h2></h2><p></p><ul></ul><strong></strong><button>Continue</button></div>');
 card.querySelector('button').onclick=()=>card.hidden=true;
 const put=(el,value)=>{if(el.textContent!==value)el.textContent=value};
 const kindOf=a=>heistTypes[a.kind];
 const robberySpec=a=>layeredShops[a.name]?{...kindOf(a),response:38,
  brief:'Take the till, pick the staff door for loot, or push deeper for the high-security haul.'}:kindOf(a);
 const distance=a=>Math.hypot(p.x-a.x,p.z-a.z);
 const remaining=a=>Math.max(0,Math.ceil(((api.data.restock?.[key(a)]||0)-Date.now())/1000));
 const key=a=>a.kind+'@'+Math.round(a.b.x)+','+Math.round(a.b.z);
 const stars=h=>Math.min(5,h.spec.stars+Number(!!h.prize)+Number(!!h.big)+Number(h.time<=0));
 const crew=()=>heistCrew.filter(c=>(api.data.crew||[]).includes(c.id));
 const escapeRange=h=>h.has.driver?60:75;
 const aim=make('div','cashierAim','');
 const lockPanel=make('section','storeLock','<b>Find the Click</b><p></p><div class="lockTrack" aria-hidden="true"><span></span><i></i></div><progress max="1" value="0" aria-label="Lock progress" hidden></progress><div class="lockButtons"><button>Left</button><button>Right</button><button>Set</button><button>Cancel</button></div>');
 const [lockTitle,lockStatus,track,lockProgress,lockButtons]=lockPanel.children;
 lockStatus.setAttribute('role','status');
 const [left,right,set,cancel]=lockButtons.children;
 const doorButton=document.createElement('button');
 doorButton.hidden=true;
 choices.insertBefore(doorButton,exit);
 doorButton.onclick=interactDoor;
 left.onclick=()=>shiftLock(-1);
 right.onclick=()=>shiftLock(1);
 set.onclick=()=>{if(!attempt?.advanced)setLock()};
 set.onpointerdown=e=>{
  if(!attempt?.advanced||attempt.turnPointer!=null)return;
  attempt.turnPointer=e.pointerId;
  set.setPointerCapture(e.pointerId);
 };
 set.onlostpointercapture=set.onpointercancel=set.onpointerup=e=>{
  if(attempt?.turnPointer===e.pointerId)attempt.turnPointer=null;
 };
 function steerLock(e){
  const bounds=track.getBoundingClientRect();
  attempt.value=clamp((e.clientX-bounds.left)/bounds.width,0,1)*24;
  paintLock();
 }
 track.onpointerdown=e=>{
  if(!attempt?.advanced||attempt.steerPointer!=null)return;
  attempt.steerPointer=e.pointerId;
  track.setPointerCapture(e.pointerId);steerLock(e);
 };
 track.onpointermove=e=>{if(attempt?.steerPointer===e.pointerId)steerLock(e)};
 track.onlostpointercapture=track.onpointercancel=track.onpointerup=e=>{
  if(attempt?.steerPointer===e.pointerId)attempt.steerPointer=null;
 };
 cancel.onclick=cancelLock;
 const lockLeft=['KeyA','ArrowLeft'],lockRight=['KeyD','ArrowRight'];
 let attempt=null;
 const practiceSite=doors.find(a=>a.lockpickPractice);
 const near=(location,point,r=2.05)=>Math.hypot(location.x-point.x,location.z-point.z)<=r;
 function roomAction(){
  const room=api.room,store=room?.store;
  if(!store?.staffDoor||p.paused||p.wanted&&!run||run&&(run.phase!=='collect'||run.response?.grabbed))return null;
  const location=room.location,training=store.training,staff=store.staffDoor;
  if(!run&&training){
   if(api.data.starterLockpick===1&&near(location,training.vince.position))
    return ['Talk to Vince',()=>{
     api.data.starterLockpick=2;save();api.clearGPS();
     radio('VINCE','Try the practice latch beside me. Find the click, then hit Set.');
    }];
   if(api.data.starterLockpick===2&&near(location,training.practice))
    return ['Practice latch',()=>openLock(training.practice,true)];
   if(api.data.advancedLockpick===1&&near(location,training.vince.position))
    return ['Talk to Vince',()=>{
     api.data.advancedLockpick=2;save();api.clearGPS();
     radio('VINCE','Follow the moving zone and hold Turn. Let go any time you need to line up again.');
    }];
   if(api.data.advancedLockpick===2&&near(location,training.practice))
    return ['Practice moving target',()=>openLock({...training.practice,advanced:true},true)];
  }
  const locationPanel=run&&store.securityPanels.find(panel=>panel.reachable(location)&&near(location,panel,1.45));
  if(locationPanel&&!run[securityPanelFlag(locationPanel)]&&(locationPanel.name==='Cameras'||run.time>0)){
   return [run.panelIndex===store.securityPanels.indexOf(locationPanel)?'Disabling '+locationPanel.name.toLowerCase():'Disable '+locationPanel.name.toLowerCase(),()=>{
    if(run.task||run.panelIndex!=null)return;
    run.panelIndex=store.securityPanels.indexOf(locationPanel);
    run.panelTime=0;
   }];
  }
  const alley=store.alleyExit,inner=store.innerDoor;
  if(run&&alley&&staff.open&&location.z<staff.z&&near(location,alley,1.85)&&
     (!inner?.contains(alley)||inner.open&&inner.contains(location))){
   if(alley.stages&&!alley.open){
    return ownsDoorPick(api.data,alley)?['Pick alley exit',()=>openLock(alley,false)]:
     ['Alley exit needs starter lockpick',()=>api.say('Use the front exit or get Vince’s starter lockpick')];
   }
   return [alley.alarmed&&!run.alarmCut?'Open alarmed alley exit':'Leave through alley',()=>depart(alley)];
  }
  const publicDoor=store.publicDoors.find(a=>!a.open&&near(location,a,1.6));
  if(publicDoor)return ['Open '+publicDoor.name,()=>{publicDoor.unlock();store.response.routeChanged()}];
  const lock=staff.open&&inner&&!inner.open&&location.z<staff.z&&near(location,inner,1.85)?inner:
   !staff.open&&near(location,staff,1.85)?staff:null;
  if(lock){
   if(ownsDoorPick(api.data,lock))return ['Pick '+lock.name,()=>openLock(lock,false)];
   return lock.advanced?['Requires advanced lockpick',()=>api.say('Check Second Turn in Phone › Missions')]:
    ['Requires starter lockpick',()=>api.say('Start Spare Key from Phone › Missions')];
  }
  return null;
 }
 function tickSecurity(h,dt){
  if(h.panelIndex==null)return;
  const panel=h.store.securityPanels[h.panelIndex],location=api.room.location;
  if(!panel||!panel.reachable(location)||!near(location,panel,1.45)||h.response?.grabbed||
     panel.name==='Alarm'&&h.time<=0){
   delete h.panelIndex;delete h.panelTime;
   flash(h,'Shutdown interrupted');return;
  }
  h.panelTime+=dt;
  if(h.panelTime<panel.duration){
   flash(h,'Disabling '+panel.name.toLowerCase()+' · '+Math.ceil((panel.duration-h.panelTime)*10)/10+'s');
   return;
  }
  delete h.panelIndex;delete h.panelTime;
  h[securityPanelFlag(panel)]=true;panel.cut();
  if(panel.name==='Cameras'){
   h.cameraRecorded=false;h.cameraExposure=0;
   flash(h,'Cameras offline · Local footage cleared');
  }else{
   h.time+=panel.delay;
   flash(h,'Alarm offline · +'+panel.delay+'s before entry');
  }
 }
 function interactDoor(){
  if(attempt)return false;
  const action=roomAction();
  if(!action)return false;
  action[1]();return true;
 }
 function openLock(door,practice){
  if(!run&&!practice){
   const room=api.room;
   void begin(false,false,true).then(h=>{
    if(h&&run===h&&api.room===room&&near(room.location,door,1.85))openLock(door,false);
   });
   return;
  }
  if(run?.task||run?.panelIndex!=null)return api.say('Finish the current interaction first');
  const advanced=!!door.advanced;
  attempt={room:api.room,door,practice,advanced,value:12,goal:advanced?12:6+Math.floor(Math.random()*13),
   stage:0,delay:0,repeating:0,time:0,progress:0};
  for(const code of [...lockLeft,...lockRight,'KeyR'])api.keys.delete(code);
  lockPanel.hidden=false;
  lockPanel.classList.toggle('advanced',advanced);
  lockProgress.hidden=!advanced;
  lockTitle.textContent=door.name+' · '+(advanced?'Moving Target':'Find the Click');
  set.textContent=controls.name('KeyR')+(advanced?' · Hold Turn':' · Set');
  paintLock();
 }
 function cancelLock(){
  if(!attempt)return;
  attempt=null;lockPanel.hidden=true;
  for(const code of [...lockLeft,...lockRight,'KeyR'])api.keys.delete(code);
 }
 function targetWidth(a){return a.practice?3.2:2.05}
 function onTarget(a){return Math.abs(a.value-a.goal)<=(a.advanced?targetWidth(a):a.practice?2:1)}
 function paintLock(){
  const a=attempt,ready=onTarget(a);
  track.style.setProperty('--position',a.value/24*100+'%');
  track.classList.toggle('ready',ready);
  if(a.advanced){
   track.style.setProperty('--zone',a.goal/24*100+'%');
   track.style.setProperty('--zone-width',targetWidth(a)/12*100+'%');
   lockProgress.value=a.progress;
   put(lockStatus,ready?'In the zone · Hold Turn':'Guide the marker into the moving zone');
   return;
  }
  const remaining=(a.door.stages-a.stage);
  put(lockStatus,remaining+' '+(remaining===1?'stage':'stages')+' left · '+(a.delay?'Try again':ready?'Click! Press Set':'Scan left or right'));
 }
 function shiftLock(delta){
  const a=attempt;if(!a||a.delay)return;
  const wasReady=onTarget(a);
  a.value=Math.max(0,Math.min(24,a.value+delta));
  if(!wasReady&&onTarget(a))api.clickLock();
  paintLock();
 }
 function setLock(){
  const a=attempt;
  if(!a||a.delay)return;
  if(!onTarget(a)){a.delay=.65;paintLock();return}
  if(++a.stage<a.door.stages){
   a.goal=6+(a.goal-6+4+Math.floor(Math.random()*6))%13;
   paintLock();return;
  }
  completeLock(a);
 }
 function completeLock(a){
  cancelLock();
  if(a.practice&&a.advanced){
   api.data.advancedLockpick=3;save();
   radio('VINCE','Keep it. Look for high-security rooms in the Heists directory.');
   notify('Advanced lockpick acquired');
  }else if(a.practice){
   api.data.starterLockpick=3;save();
   radio('VINCE','That’s it. Keep the starter lockpick. Try it on a staff door.');
   notify('Starter lockpick acquired');
  }else{
   a.door.unlock();a.room.store.response.routeChanged();notify(a.door.name+' unlocked');
   if(a.door===a.room.store.alleyExit&&run)flash(run,'Alley exit unlocked · Interact to leave');
  }
 }
 function tickLock(dt){
  const a=attempt;
  if(a){
   if(a.room!==api.room||!p.health||p.paused||run?.response?.grabbed){cancelLock();return}
   if(a.delay){a.delay=Math.max(0,a.delay-dt);paintLock()}
   const dir=Number(lockRight.some(k=>api.keys.has(k)))-Number(lockLeft.some(k=>api.keys.has(k)));
   if(a.advanced){
    a.time+=dt;
    a.goal=12+(a.practice?4:6)*Math.sin(a.time*(a.practice?1:1.65));
    a.value=clamp(a.value+dir*dt*13,0,24);
    if((api.keys.has('KeyR')||a.turnPointer!=null)&&onTarget(a))
     a.progress=Math.min(1,a.progress+dt/(a.practice?1.7:3.2));
    if(a.progress>=1)completeLock(a);
    else paintLock();
   }else if(dir&&(a.repeating-=dt)<=0){a.repeating=.085;shiftLock(dir)}
  }
  const context=run&&roomAction();
  doorButton.hidden=!context||!!attempt;
  if(context)put(doorButton,context[0]);
 }
 addEventListener('blur',()=>{if(attempt)cancelLock()});
 // The Big Score: case a bank, collect the gear, then take the vault for four times the money.
 const goal=make('div','heistGoal','<em></em><span></span><button>GPS</button>');
 // Cash and wanted stars, top right. Free Mode has no wallet, so it shows what you have stolen.
 const wallet=make('div','gtaHud','<strong></strong><em></em><div>★★★★★</div><div class="heatClues" hidden></div><small></small>');
 document.getElementById('hud').append(wallet);wallet.hidden=false;
 const [cash,delta,starRow,heatRow,chase]=wallet.children;
 const heatIcon={vehicle:'🚘',outfit:'👕',camera:'📹',witness:'👁'};
 let displayedHeat='';
 starRow.replaceChildren(...Array.from({length:5},()=>Object.assign(document.createElement('i'),{textContent:'★'})));
 let shown=null,shownLife=null,shownStars=-1,deltaTimer=0,painted=0,rolling=0,liveTimer=0;
 // Count the total from what is on screen to the new balance.
 function roll(){
  cancelAnimationFrame(rolling);
  const from=painted,to=shown,start=performance.now();
  const step=now=>{
   const f=Math.max(0,Math.min(1,(now-start)/900));painted=from+(to-from)*(1-(1-f)**3);
   put(cash,money(painted));if(f<1)rolling=requestAnimationFrame(step);
  };
  rolling=requestAnimationFrame(step);
 }
 // Gains pop up mid-screen and fly into the total. Losses peel off it and drop away.
 function fly(change){
  const up=change>0,chip=document.createElement('b');
  chip.className='moneyFly '+(up?'up':'down');chip.textContent=(up?'+':'−')+money(Math.abs(change));
  document.body.append(chip);
  wallet.classList.add('live');clearTimeout(liveTimer);liveTimer=setTimeout(()=>{wallet.classList.remove('live');deltaTimer=0;put(delta,'');delta.className=''},3200);
  cash.hidden=false;
  const box=cash.getBoundingClientRect(),x=box.width?box.left+box.width/2:innerWidth-90,y=box.width?box.top+box.height/2:130;
  const at=(px,py,size)=>'translate('+px+'px,'+py+'px) translate(-50%,-50%) scale('+size+')';
  const mx=innerWidth/2,my=innerHeight*.36,time=up?1150:1000,land=up?time-60:0;
  chip.animate(up?[
   {transform:at(mx,my+26,.4),opacity:0},{transform:at(mx,my,1.35),opacity:1,offset:.2},
   {transform:at(mx,my-8,1.15),opacity:1,offset:.55,easing:'cubic-bezier(.55,0,.85,.4)'},{transform:at(x,y,.55),opacity:.9}
  ]:[
   {transform:at(x,y,.6),opacity:0},{transform:at(x-24,y+44,1.2),opacity:1,offset:.25},{transform:at(x-44,y+150,.9),opacity:0}
  ],{duration:time,fill:'forwards'}).onfinish=()=>chip.remove();
  setTimeout(()=>{
   roll();
   cash.animate([{transform:'scale(1)',filter:'brightness(1)'},{transform:'scale(1.4)',filter:'brightness(1.8)',color:up?'#d8ffd6':'#ff7a6e',offset:.4},{transform:'scale(1)',filter:'brightness(1)'}],{duration:520});
  },land);
 }
 function walletTick(dt){
  // Free Mode cash is a starting stake plus what jobs paid, less auto shop parts.
  const life=!!p.lifeMode,value=life?api.data.cash+api.data.bank:Math.max(0,10000+(api.data.lootTotal||0)-(api.data.spent||0));
  if(value!==shown||life!==shownLife){
   const change=life===shownLife?value-shown:0;shown=value;shownLife=life;
   wallet.classList.toggle('free',!life);
   if(change){put(delta,(change>0?'+':'−')+money(Math.abs(change)));delta.className=change>0?'up':'down';deltaTimer=3.2;fly(change)}
   else{cancelAnimationFrame(rolling);painted=value;put(cash,money(value));cash.hidden=!life&&!value}
  }
  if(deltaTimer&&(deltaTimer=Math.max(0,deltaTimer-dt))===0){put(delta,'');delta.className=''}
  put(chase,p.police&&(p.roadblockNote||p.chaseNote)||'');
  const clues=pursuit.heatClues();
  const heat=JSON.stringify(clues);
  if(heat!==displayedHeat){
   displayedHeat=heat;
   heatRow.hidden=!clues.length;
   heatRow.replaceChildren(...clues.map(({key,label,changed})=>{
    const chip=document.createElement('span');
    chip.classList.toggle('changed',changed);
    chip.textContent=heatIcon[key]+' '+label+(changed?' ✓':'');
    chip.title=changed?'Description changed':'Police have this clue';
    return chip;
   }));
  }
  const level=p.wanted||0;
  if(level!==shownStars){shownStars=level;[...starRow.children].forEach((el,i)=>el.className=i>=5-level?'on':'');starRow.className=level?'hot':''}
 }
 const scoreDoor=id=>doors.find(a=>kindOf(a)&&key(a)===id);
 const score=()=>api.data.score;
 const steps={
  1:s=>({a:scoreDoor(s.bank),text:'Case '+scoreDoor(s.bank)?.name+'. Walk in calmly and get a look at the vault.'}),
  2:s=>({a:scoreDoor(s.pawn),text:'Pick up the thermal lance at '+scoreDoor(s.pawn)?.name+'. Ask at the counter.'}),
  3:s=>({a:scoreDoor(s.bank),text:'Hit '+scoreDoor(s.bank)?.name+'. Draw on the cashier when you are ready.'})
 };
 // Car orders: jack the body style Vince asks for and drive it to his garage before the clock runs out.
 const orderCooldown=5*60*1000,dropoffRadius=30;
 let boost=null,race=null,orderVince=null;
 const turf=turfSystem({clearSave:()=>api.clearActivitySave('side'),p,city:api.city,scene:api.scene,life:api.life,road:api.road,say:api.say,hurt:api.hurt,gunshot:api.gunshot,ammo:api.ammo,
  mark:a=>api.mark(a),clearGPS:()=>api.clearGPS(),radio:(who,line)=>radio(who,line),result:(...a)=>result(...a),
  win(pay,bodies){
   const d=api.data;d.turf=(d.turf||0)+1;
   if(!p.lifeMode)d.lootTotal=(d.lootTotal||0)+pay;
   save();earn(pay,'Turf war');goal.hidden=true;
   result(true,'CORNER TAKEN','The Harbor Kings are done here',[['Kings down',String(bodies)],['Corners taken',String(d.turf)]],'Your take '+money(pay));
  }});
 const truck=armoredSystem({clearSave:()=>api.clearActivitySave('side'),p,city:api.city,scene:api.scene,life:api.life,doors,road:api.road,say:api.say,hurt:api.hurt,gunshot:api.gunshot,ammo:api.ammo,money,
  radio:(who,line)=>radio(who,line),result:(...a)=>result(...a),blast:api.crash,
  chase:()=>pursuit.enable(true),calm:()=>pursuit.enable(false),alarm:n=>pursuit.alarm(n,{}),pending:()=>p.police&&pursuit.dispatchPending,
  win(value,bags,guards){
   const d=api.data;d.trucks=(d.trucks||0)+1;
   if(!p.lifeMode)d.lootTotal=(d.lootTotal||0)+value;
   save();earn(value,'Armored truck');goal.hidden=true;
   result(true,'TRUCK ROBBED','Sentinel will not forget you',[['Bags',bags+' of 3'],['Guards down',String(guards)],['Trucks robbed',String(d.trucks)]],'Your take '+money(value));
  }});
 const fares=faresSystem({p,models:api.models,city:api.city,scene:api.scene,doors,road:api.road,say:api.say,money,mark:a=>api.mark(a),clearGPS:()=>api.clearGPS(),radio:fareRadio,
  paid(total,label){const d=api.data;d.fares=(d.fares||0)+1;if(!p.lifeMode)d.lootTotal=(d.lootTotal||0)+total;save();earn(total,label)}});
 let tale=null;
 const story=storySystem({real:!!api.city.real,data:()=>api.data,save,money,radio,result:(...a)=>result(...a),
  pay(amount){if(!p.lifeMode)api.data.lootTotal=(api.data.lootTotal||0)+amount;earn(amount,'Story bonus')},
  // Each chapter starts the same job the phone would.
  start:{
   car(){if(api.job)return busy();return startBoost(true)},
   race(){if(api.job)return busy();startRace()},
   turf(){if(api.job)return busy();if(!api.arm())return false;endRace();endBoost();truck.cancel();turf.start()},
   truck(){if(api.job)return busy();if(!api.arm())return false;endRace();endBoost();turf.cancel();truck.start()},
   score(){if(api.job)return busy();if(score())return api.mark(steps[score().step](score()).a);startScore()},
   bounty(){if(api.job)return busy();api.openApp('Bounties')},
   crusher(){if(api.job)return busy();api.openApp('Garage')},
   skate(){if(api.job)return busy();const plaza=window.nycSkate?.[0];if(plaza)api.mark(plaza);api.say('Press B to get on the board')}
  }});
 function busy(){api.say('End your work shift first');return false}
 goal.lastChild.onclick=()=>{const s=score();if(tale)story.begin();else if(turf.active)api.mark(turf.spot);else if(fares.active){if(fares.spot)api.mark(fares.spot)}else if(race)api.mark(race.points[race.next]);else if(boost)api.mark(boost.to);else if(s)api.mark(steps[s.step](s).a)};
 // Street races: beams mark the checkpoints. In Manhattan three rivals line up with you.
 let beams=null,rivals=null;
 const places=['1st','2nd','3rd','4th'];
 function showBeams(){
  beams??=[0,1].map(i=>{
   const m=new T.Mesh(new T.CylinderGeometry(i?3:7,i?3:7,i?28:60,24,1,true),new T.MeshBasicMaterial({color:i?0x63ebbf:0xffc02e,transparent:true,opacity:i?.22:.38,side:T.DoubleSide,depthWrite:false,fog:false}));
   api.scene.add(m);return m;
  });
  beams.forEach((m,i)=>{
   const at=race?.points[race.next+i];m.visible=!!at;
   if(at)m.position.set(at.x,at.y+m.geometry.parameters.height/2,at.z);
  });
 }
 function startRace(){
  const points=[];
  let from={x:p.x,z:p.z},length=0;
  // A lap of the surrounding blocks, snapped to real roads.
  for(const [dx,dz] of [[0,-230],[210,-250],[230,-30],[210,190],[0,200],[0,0]]){
   const at=api.road(p.x+dx,p.z+dz,p.yaw);
   if(Math.hypot(at.x-from.x,at.z-from.z)<60)continue;
   length+=Math.hypot(at.x-from.x,at.z-from.z);from=at;
   points.push({...at,name:'Checkpoint '+(points.length+1)});
  }
  if(points.length<3)return api.say('No room for a race here · Move closer to the middle of town');
  const limit=Math.round(18+length/13);
  endBoost();race={points,next:0,limit,left:limit,started:false,count:3,line:{x:p.x,z:p.z}};
  // On foot, your car is brought round to the curb.
  if(p.mode===0){if(api.inside)api.mark(points[0]);api.getaway()}
  if(api.city.real&&typeof raceRivals==='function'){
   rivals??=raceRivals({city:api.city,scene:api.scene,p});
   window.nycRivals=()=>rivals.cars;
   window.nycRaceLine=()=>race?.field?rivals.line(race.next):[];
   race.field=rivals.start({x:p.x,z:p.z},points);
  }
  // With rivals on the road the timer is only a backstop.
  if(race.field)race.left=limit*2;
  radio('DEZ',race.field?'Three of my drivers against you. Top two get paid.':'One lap. You’ve got '+limit+' seconds. The clock starts when you roll.');
  guide();showBeams();
 }
 // Against rivals the minimap draws their racing line, since GPS would obey one-way streets.
 function guide(){if(race.field)api.clearGPS();else api.mark(race.points[race.next])}
 function endRace(){rivals?.stop();if(race)api.clearActivitySave('side');race=null;api.clearGPS();showBeams();goal.hidden=true}
 function raceTick(dt){
  const r=race,field=r.field&&rivals?.active;
  if(!field)r.started||=p.mode===1&&Math.abs(p.speed)>2;
  else if(!r.started&&p.mode===1&&p.health&&(r.hold||distance(r.line)<70)){
   // On the grid: face down the route and hold still for the count.
   if(!r.hold){r.hold={x:p.x,z:p.z};p.yaw=rivals.cars[0].yaw;p.orbit=0}
   r.count-=dt;p.x=r.hold.x;p.z=r.hold.z;p.speed=p.vx=p.vz=0;
   if(r.count>0)rivals.flash(String(Math.ceil(r.count)));
   else{r.started=true;rivals.go();rivals.flash('GO!',.9)}
  }
  if(r.started)r.left-=dt;
  if(field){
   r.clock=(r.clock||0)+dt;rivals.fade(dt);
   rivals.update(r.clock,dt,rivals.progress(r.next,distance(r.points[r.next])));
  }
  if(!p.health||r.left<=0){
   const got=r.next;endRace();result(false,'RACE LOST','Dez keeps the money',[['Checkpoints',got+' of '+r.points.length]],'$0');return;
  }
  const at=r.points[r.next];
  const spot=field?rivals.position(rivals.progress(r.next,distance(at))):0;
  put(goal.firstChild,field?'STREET RACE · '+places[spot-1]+' of 4 · '+(r.next+1)+'/'+r.points.length:'STREET RACE · '+Math.ceil(r.left)+'s · '+(r.next+1)+'/'+r.points.length);
  put(goal.children[1],p.mode!==1?'Get in a car. Any car, even a borrowed one.':!r.started?(field?(distance(r.line)<70?'Hold on for the count.':'Get back to the start line.'):'Drive to the gold beam. The clock starts when you move.'):Math.round(distance(at))+' m to the gold beam.');
  if(!r.started||p.mode!==1||distance(at)>16)return;
  if(++r.next<r.points.length){guide();showBeams();return}
  const finish=field?rivals.position(rivals.progress(r.next-1,0)):0,time=(field?r.limit*2:r.limit)-r.left,d=api.data,best=d.raceBest;
  if(finish>2){endRace();result(false,'RACE LOST','Dez keeps the money',[['Finished',places[finish-1]+' of 4'],['Your time',time.toFixed(1)+'s']],'$0');return}
  const gold=field?finish===1:r.left>r.limit*.25,pay=gold?5000:field?2000:3000;
  if(!p.lifeMode)d.lootTotal=(d.lootTotal||0)+pay;
  endRace();
  d.raceBest=Math.min(best||Infinity,time);d.races=(d.races||0)+1;save();
  earn(pay,'Street race');
  result(true,field?(gold?'FIRST PLACE':'SECOND PLACE'):gold?'GOLD':'RACE WON','Street race · '+(best&&time>=best?'Best '+best.toFixed(1)+'s':'New best time'),[['Your time',time.toFixed(1)+'s'],field?['Finished',places[finish-1]+' of 4']:['Target',r.limit+'s']],'Your take '+money(pay));
 }
 const orderType=b=>b.anyCar?'Any stolen car':b.suv?'Stolen SUV':'Stolen sedan or taxi';
 const orderRequest=b=>b.anyCar?'a stolen car':b.suv?'a stolen SUV':'a stolen sedan or taxi';
 const orderWait=()=>Math.max(0,Math.ceil(((api.data.nextCarOrder||0)-Date.now())/1000));
 const orderTime=seconds=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
 function checkOrderMessage(){
  if(!api.data.nextCarOrder||orderWait())return;
  delete api.data.nextCarOrder;
  const body='I’ve got another car order ready. Check Missions when you’re free.';
  api.message('Vince',body,'Missions');
  if(radioBox.hidden)radio('TEXT FROM VINCE',body);
  else api.say('New text from Vince · Car order ready');
 }
 function endBoost(){
  if(!boost)return;
  api.clearActivitySave('side');boost=null;api.clearGPS();goal.hidden=true;
  if(orderVince)orderVince.visible=false;
 }
 function placeOrderVince(){
  const a=boost.to;
  const at=[2.8,-2.8,0].map(offset=>({x:a.x+a.v*offset,z:a.z-a.u*offset}))
   .find(({x,z})=>api.city.onLand(x,z)&&api.city.obstacle(x,z,.5)<a.y+.1)||a;
  if(!orderVince){
   orderVince=createWalker(3,0,true);orderVince.name='Vince · Car order';api.scene.add(orderVince);
  }
  orderVince.position.set(at.x,a.y,at.z);orderVince.visible=false;
 }
 function startBoost(anyCar=false){
  if(boost){api.mark(boost.to);return false}
  const wait=orderWait();
  if(wait){api.say('Vince has another order in '+orderTime(wait));return false}
  const garages=doors.filter(a=>a.kind==='Garage'&&distance(a)>500).sort((a,b)=>distance(a)-distance(b));
  if(!garages.length){api.say('No buyer on this map');return false}
  const to=garages[Math.floor(Math.random()*Math.min(3,garages.length))],far=distance(to),suv=!anyCar&&Math.random()<.5;
  endRace();truck.cancel();turf.cancel();fares.cancel();
  boost={to,anyCar,suv,pay:Math.round((2500+far*3)/50)*50,left:Math.round(90+far/9)};
  placeOrderVince();
  radio('VINCE','I need '+(anyCar?'a stolen car':suv?'an SUV':'a sedan')+' at '+to.name+'. Park and come talk to me.');
  api.mark(to);
 }
 function matchesOrder(b){
  if(!p.stolen||p.stolen===-1)return false;
  return b.anyCar||p.carStyle===(b.suv?2:5);
 }
 const atDropoff=(b,car)=>Math.hypot(car.x-b.to.x,car.z-b.to.z)<=dropoffRadius&&Math.abs(car.y-b.to.y)<3;
 function orderInteraction(){
  if(!boost||boost.left<=0||run||api.job||api.inside||p.mode!==0||!p.grounded||p.changingSeat||p.boat||p.skate||
     distance(orderVince.position)>2.5||Math.abs(p.y-orderVince.position.y)>1.4)return;
  return ['Talk to Vince',finishBoost,controls.name('KeyE')];
 }
 function finishBoost(){
  if(!orderInteraction())return;
  const b=boost,car=p.parkedVehicle;
  if(p.wanted)return radio('VINCE','Lose the police first.');
  if(!matchesOrder(b)||!car||!atDropoff(b,car))return radio('VINCE','Park '+orderRequest(b)+' near the garage first.');
  const cut=Math.round(b.pay*Math.min(1,car.damage||0)),net=b.pay-cut;
  if(!api.handoverCar(car))return;
  endBoost();
  const d=api.data;
  d.nextCarOrder=Date.now()+orderCooldown;
  d.orders=(d.orders||0)+1;
  if(!p.lifeMode)d.lootTotal=(d.lootTotal||0)+net;
  earn(net,'Car order · '+b.to.name);save();
  radio('VINCE','I’ll take it from here. I’ll text you when I have another order.');
  result(true,'ORDER PASSED',b.to.name+' · '+(cut?'A few scratches':'Not a mark on it'),[['Price',money(b.pay)],['Damage',(cut?'−':'')+money(cut)]],'Your take '+money(net));
 }
 function boostTick(dt){
  const b=boost,driving=p.mode===1&&!p.ride&&!multiplayer.ride&&!p.changingSeat&&!p.crashed;
  b.left-=dt;
  if(b.left<=0||!p.health){
   endBoost();result(false,'ORDER LOST','Vince found another driver',[['Order',orderType(b)]],'$0');return;
  }
  const near=distance(b.to),car=driving?p:p.parkedVehicle;
  orderVince.visible=!api.inside&&near<110;
  if(orderVince.visible){
   const at=orderVince.position;
   orderVince.rotation.y=-Math.atan2(p.x-at.x,at.z-p.z);
   orderVince.userData.update(-b.left,dt);
  }
  put(goal.firstChild,'CAR ORDER · '+orderTime(Math.ceil(b.left))+' · '+money(b.pay));
  put(goal.children[1],!matchesOrder(b)?'Bring Vince '+orderRequest(b)+' at '+b.to.name+'.':
   !car||!atDropoff(b,car)?'Deliver to '+b.to.name+' · '+gpsDistance(near):
   p.wanted?'Lose the police first':driving?'Park, get out and talk to Vince outside the garage.':'Talk to Vince outside the garage.');
 }
 const nearest=(type,from)=>doors.filter(a=>a.kind===type).sort((a,b)=>Math.hypot(from.x-a.x,from.z-a.z)-Math.hypot(from.x-b.x,from.z-b.z))[0];
 function startScore(){
  const bank=nearest('Bank',p),pawn=bank&&nearest('Pawn',bank);
  if(!pawn)return api.say('No score to plan on this map');
  api.data.score={step:1,bank:key(bank),pawn:key(pawn)};save();
  radio('VINCE','Got a big one for you. Go look at the vault at '+bank.name+'.');
  api.mark(bank);
 }
 function scoreTick(dt=0){
  walletTick(dt);
  const s=score(),valid=s&&scoreDoor(s.bank)&&scoreDoor(s.pawn);
  if(turf.active&&(run||race||boost||truck.active))turf.cancel();
  if(truck.active&&(run||race||boost))truck.cancel();
  const heist=dt?truck.tick(dt):null;
  if(heist){put(goal.firstChild,heist[0]);put(goal.children[1],heist[1])}
  const war=dt?turf.tick(dt):null;
  if(war){put(goal.firstChild,war[0]);put(goal.children[1],war[1])}
  if(dt)story.tick(dt);
  if(fares.active&&(run||race||boost||truck.active||turf.active||api.job))fares.cancel(true);
  const ride=dt?fares.tick(dt):null;
  if(ride){put(goal.firstChild,ride[0]);put(goal.children[1],ride[1])}
  const other=race||boost||turf.active||truck.active||fares.active;
  let seen=false;try{seen=localStorage.getItem('nyc.tutorial.2')==='done'}catch{}
  tale=other||valid||run?null:story.hud(seen);
  goal.hidden=!(valid||other||tale)||!!run||!p.health;
  goal.lastChild.hidden=truck.active;
  put(goal.lastChild,tale?tale[2]:'GPS');
  if(tale){put(goal.firstChild,tale[0]);put(goal.children[1],tale[1])}
  if(race){if(!run&&dt)raceTick(dt)}
  else if(boost){if(!run&&dt)boostTick(dt)}
  if(!valid)return;
  const now=steps[s.step](s);
  if(!other){put(goal.firstChild,'THE BIG SCORE · '+s.step+'/3');put(goal.children[1],now.text)}
  const room=api.room;
  if(run||!room?.store||!api.inside||key(api.inside)!==key(now.a)||s.step>2)return;
  const spot=room.store.points[s.step===1?3:0],{x,z}=room.location;
  if(Math.hypot(spot.x-x,spot.z-z)>(s.step===1?5:3.6))return;
  s.step++;save();
  radio('VINCE',s.step===2?'Thick door. You need a thermal lance. My guy at the pawn shop has one.':'That is the lance. Go take that vault.');
 }
 let run=null,bag=null,radioTimer=0,cardTimer=0,replyTimer=0;
 // The box stays up as long as the recorded line runs. A reply, if any, follows it.
 function fareRadio(who,line,id){radio(who,line,null,id)}
 function pickpocketRadio(who,line,id){radio(who,line,null,null,id)}
 function radio(who,line,reply,fareClip,pocketClip){
  radioBox.firstChild.textContent=who;radioBox.lastChild.textContent=line;radioBox.hidden=false;
  if(fareClip)api.fareVoice?.(fareClip);
  if(pocketClip)api.pickpocketVoice(pocketClip);
  const seconds=pocketClip==='intro'?6.81:pocketClip?5.5:fareClip?4.3:api.voice?.(who,line)||line.split(/\s+/).length/3;
  clearTimeout(replyTimer);if(reply)replyTimer=setTimeout(()=>radio('YOU',reply),Math.max(2400,seconds*1000+240));
  clearTimeout(radioTimer);radioTimer=setTimeout(()=>radioBox.hidden=true,Math.max(3800,seconds*1000+600));
 }
 // A crew member says the line if they were hired; otherwise it comes from your own head.
 const callout=(h,id,line,alone)=>{const c=heistCrew.find(c=>c.id===id);if(h.has[id])radio(c.name.toUpperCase(),line);else if(alone)radio('YOU',alone)};
 function result(passed,title,sub,lines,total){
  const [h2,para,list,sum]=card.firstChild.children;
  card.className=passed?'passed':'failed';
  h2.textContent=title;para.textContent=sub;sum.textContent=total;
  list.replaceChildren(...lines.map(([a,b])=>{const li=document.createElement('li');li.append(Object.assign(document.createElement('span'),{textContent:a}),Object.assign(document.createElement('b'),{textContent:b}));return li}));
  card.hidden=false;
  api.react?.(passed?'passed':'failed');
  clearTimeout(cardTimer);cardTimer=setTimeout(()=>card.hidden=true,passed?12000:5000);
 }
 function specialHeists(d){
  const s=score();
  note('THE BIG SCORE · Three steps, one very fat vault'+(d.scores?' · Pulled off '+d.scores:''));
  if(s)row('Call it off','Step '+s.step+' of 3 in progress','Cancel',()=>{delete api.data.score;save();goal.hidden=true;close()});
  else row('Call Vince','Case a bank, get the gear, take four times the vault money','Start',()=>{close();startScore()});
  if(truck.active)row('Let the truck go','Call off the armored truck job','Cancel',()=>{truck.cancel();goal.hidden=true;close()});
  else row('Armored truck','Run down a cash truck and crack it open · Up to '+money(20000),'Start',()=>{if(!api.arm())return;close();endRace();endBoost();turf.cancel();truck.start()});
 }
 function missionDirectory(){
  const d=api.data;
  if(run)return note('Finish your current heist first.');
  if(api.job)return note('End your work shift first.');
  story.directory(row,note,close);
  if(practiceSite){
   const level=d.starterLockpick||0;
   row('Spare Key · Vince',level===3?'Starter lockpick acquired':'Meet Vince at '+practiceSite.name+' and open his practice latch',
    level===3?'Done':level?'Set GPS':'Start',()=>{
     if(level===3)return;
     if(!level){d.starterLockpick=1;save()}
     close();mark(practiceSite);
     radio('VINCE','Meet me at '+practiceSite.name+'. I have something for those staff doors.');
    });
  }
  const trained=d.lightFingers===2;
  row('Light Fingers · Vince',trained?'Pickpocketing unlocked':'Meet Vince in person and practice on him',
   trained?'Done':d.lightFingers==null?'Start':'Set GPS',()=>{close();if(!trained)api.trainPickpocket()});
  if(practiceSite){
   const level=d.advancedLockpick||0;
   const eligible=d.starterLockpick===3&&(d.heists||0)>=advancedLockEscapes;
   const need='Earn the starter lockpick and complete '+advancedLockEscapes+' successful robberies ('+Math.min(d.heists||0,advancedLockEscapes)+'/'+advancedLockEscapes+').';
   row('Second Turn · Vince',level===3?'Advanced lockpick acquired':eligible||level?
    'Meet Vince at '+practiceSite.name+' and pass the moving target latch':need,
    level===3?'Done':level?'Set GPS':eligible?'Start':'Locked',()=>{
     if(level===3)return;
     if(!eligible&&!level)return api.say(need);
     if(!level){d.advancedLockpick=1;save()}
     close();mark(practiceSite);
     radio('VINCE','I have a new tool for you. Meet me at '+practiceSite.name+'.');
    });
  }
  if(turf.active)row('Back off the corner','Leave the Harbor Kings for later','Cancel',()=>{turf.cancel();goal.hidden=true;close()});
  else row('Turf war','Take a corner back from the Harbor Kings · Pays '+money(7500),'Start',()=>{if(!api.arm())return;close();endRace();endBoost();turf.start()});
  if(fares.active)row('Go off duty','Stop taking fares','Stop',()=>{fares.cancel();goal.hidden=true;close()});
  else row('Fares','Pick people up and race them across town · Tips and streak bonuses'+(d.fares?' · '+d.fares+' driven':''),'Start',()=>{close();endRace();endBoost();turf.cancel();truck.cancel();fares.start()});
  const school=api.city.skateSchool;
  if(school)row('Skate school · Rico',school.level>=3?'Graduated · Faster board, higher ollie':'Lesson '+(school.level+1)+' of 3 · '+school.goal+' · Upgrades speed and jump',
   school.level>=3?'Done':school.active?'Cancel':'Start',()=>{if(school.level>=3)return;close();if(school.active){school.cancel();api.say('Skate school paused');return}const plaza=school.start();if(plaza)api.mark(plaza)});
  const wait=orderWait();
  if(boost)row('Cancel the car order','Order · '+orderType(boost),'Cancel',()=>{endBoost();close()});
  else row('Car order',wait?'Vince has another order in '+orderTime(wait):'Bring Vince a stolen car and hand it over in person',wait?'Waiting':'Start',()=>{
   if(orderWait()){api.say('Vince has another order in '+orderTime(orderWait()));return}
   close();startBoost();
  });
  if(window.nycRings)row(window.nycRings.active?'Quit sky rings':'Sky rings',window.nycRings.active?'Leave the course':'Fly the helicopter through twelve rings · Gold pays '+money(3000)+(d.ringBest?' · Best '+d.ringBest.toFixed(1)+'s':''),window.nycRings.active?'Quit':'Start',()=>{close();if(window.nycRings.active)return window.nycRings.cancel();endRace();endBoost();turf.cancel();truck.cancel();fares.cancel();window.nycRings.start()});
  if(race)row('Quit the race','Checkpoint '+(race.next+1)+' of '+race.points.length,'Quit',()=>{endRace();close()});
  else row('Street race','Race three drivers round the blocks · First pays '+money(5000)+(d.raceBest?' · Best '+d.raceBest.toFixed(1)+'s':''),'Start',()=>{close();startRace()});
  specialHeists(d);
 }
 function directory(){
  const d=api.data;
  if(!run&&!api.job)specialHeists(d);
  note('Successful escapes '+(d.heists||0)+' · Best haul '+money(d.bestHaul||0)+' · Total '+money(d.lootTotal||0));
  if(run)return note('Get away with the bag to secure '+money(run.value)+'.');
  if(api.job)return note('End your work shift first.');
  note('Pick a staff lock to start a quiet burglary, or draw a gun and aim at the cashier for a holdup. See Services › Robbery for entry options.');
  const venues=doors.filter(kindOf).sort((a,b)=>distance(a)-distance(b));
  for(const type of [...Object.keys(smallShops),'Pawn','Jewelry','Bank','Arms']){
   const spec=heistTypes[type];
   note(spec.label.toUpperCase()+'   '+'★'.repeat(spec.stars)+'   ·   '+spec.brief);
   for(const a of venues.filter(o=>o.kind===type)){
    const delay=remaining(a);
    row(a.name,a.area+' · '+gpsDistance(distance(a))+' · '+a.stock.summary+(shopSecurity[a.name]?' · Security controls':'')+(storeGuardRoutes[a.name]?' · Guard patrol':'')+(a.alley?' · '+alleyExitLabel(a.alley.type):'')+(layeredShops[a.name]?' · Basic + advanced locks':advancedStoreLoot[a.name]?' · Advanced lock':'')+(delay?' · Restocking '+delay+'s':''),'Set GPS',()=>mark(a));
   }
  }
 }
 function offer(a){
  const spec=robberySpec(a);
  if(!spec||!api.room?.store||run)return;
  const delay=remaining(a);
  const blocked=api.job?'End your shift first':p.wanted?'Lose the police first':delay?'Restocking · '+delay+'s':'';
  if(a.alley)note(alleyExitLabel(a.alley.type)+' behind the staff door.');
  if(api.room.store.guard)note('Security guard on patrol. Watch the route or toss a coin down a clear aisle.');
  if(api.room.store.securityPanels?.length)note(api.room.store.securityPanels.map(panel=>panel.name+' · '+panel.room).join(' / '));
  row('Robbery',blocked||spec.brief,blocked?'Unavailable':'Plan',()=>{
   if(blocked)return api.say(blocked);
   api.open('Robbery');
  });
 }
 // Rows that switch on and off in place.
 function toggle(button,on,yes,no){button.setAttribute('aria-pressed',String(on));button.lastChild.textContent=on?yes:no}
 function plan(){
  const a=api.inside,spec=a&&robberySpec(a);
  if(!spec||!api.room?.store)return;
  const store=api.room.store,stock=a.stock||storeStock(a);
  note('THE SCORE · '+a.name+' · '+'★'.repeat(spec.stars)+' and up');
  note(stock.summary+' · '+spec.brief);
  note('1. THE CREW · optional, paid out of the take');
  for(const c of heistCrew){
   const button=row(c.name+' · '+c.role,c.perk+' · '+Math.round(c.cut*100)+'% cut','Hire',()=>{
    const list=new Set(api.data.crew||[]);
    list.has(c.id)?list.delete(c.id):list.add(c.id);
    api.data.crew=[...list];save();toggle(button,list.has(c.id),'Hired','Hire');
   });
   button.dataset.crew=c.id;toggle(button,(api.data.crew||[]).includes(c.id),'Hired','Hire');
  }
  note('2. THE TARGET · six bag slots');
  const options=[];
  for(const [i,item] of store.points.entries()){
   if(!i)continue;
   const action=item.glass?'Smash the case':item.appraise?'Appraise first':item.kind==='vault'?'Drill the door':'Grab';
   const desc=(item.gear?'Equipment':item.appraise?'Unknown value':money(stock.values[i]))+' · '+item.slots+' slots · '+action;
   const button=row(item.name,desc,'Target',()=>{
    store.priority=store.priority===item?null:item;
    for(const [o,b] of options)toggle(b,store.priority===o,'Selected','Target');
   });
   button.dataset.loot=i;options.push([item,button]);
   toggle(button,store.priority===item,'Selected','Target');
  }
  note('3. THE ENTRY');
  if(store.staffDoor)row('Sneak in','Pick a staff lock and take back-room loot. The response clock starts if you are detected.','Start quietly',()=>begin(false,false,true));
  row('Masks on',spec.response+'s before response · The clerk bags the register for you','Draw gun',()=>begin(false));
  row('Smash and grab',(spec.response-10)+'s before response · Register is yours at once','Draw gun',()=>begin(true));
  note('Watch the crowd: if someone gets up, put your crosshair on them before they reach the alarm. Press '+controls.name('KeyT')+' to switch loot, '+controls.name('KeyJ')+' to grab or drill, '+controls.name('KeyE')+' at the green exit. A clean job pays 15% more.');
  row('Walk away','Keep browsing the store','Cancel',close);
 }
 let reserving=false,aimRoom=null,aimHeld=0;
 function aimAtCashier(dt,armed){
  armed=armed&&!attempt;
  const room=api.room,site=api.inside;
  if(aimRoom!==room){aimRoom=room;aimHeld=0}
  const ready=armed&&room?.store&&site&&!run&&!api.job&&!p.wanted&&p.mode===0&&p.health&&!remaining(site);
  aim.hidden=!ready;
  const linedUp=ready&&room.store.inSight(api.camera)===true;
  const previous=aimHeld;
  aimHeld=linedUp?Math.min(.7,aimHeld+Math.min(.1,dt)):0;
  aim.classList.toggle('locked',!!linedUp);
  aim.style.setProperty('--lock',aimHeld/.7*360+'deg');
  if(!reserving&&previous<.7&&aimHeld>=.7)void begin(false,true);
 }
 async function begin(rush,direct=false,silent=false){
  const site=api.inside,room=api.room;
  if(!site||!room?.store||silent&&!room.store.staffDoor||run||reserving||p.mode!==0||!p.health)return;
  if(api.job||p.wanted||remaining(site)){
   if(!silent&&!api.bar.hidden&&!p.paused)api.open('Inside');
   api.say(api.job?'End your shift first':p.wanted?'Lose the police first':'Restocking · '+remaining(site)+'s');
   return;
  }
  const weapon=silent?null:api.draw();if(!silent&&!weapon)return;
  if(silent)api.holster();
  let coop=false,online=false;
  if(typeof multiplayer!=='undefined'&&multiplayer.connected){
   reserving=true;
   try{coop=await multiplayer.reserve(key(site),site.name);online=true}
   catch(error){
    if(api.inside===site&&api.room===room)api.restoreBar();
    return api.say(error.message);
   }
   finally{reserving=false}
   if(api.inside!==site||api.room!==room||p.mode!==0||!p.health||p.wanted){
    multiplayer.phase('end');return;
   }
  }
  api.clearGPS();card.hidden=true;
  const spec=robberySpec(site),store=room.store,hired=crew();
  const has=Object.fromEntries(hired.map(c=>[c.id,true]));
  run={site,spec,store,rush,silent,weapon,coop,online,hired,has,selected:store.priority,aimTime:0,phase:silent?'collect':'approach',used:0,value:0,gear:[],
   time:spec.response-(rush?10:0)+(has.hacker?12:0),hint:'',until:0,elapsed:0,clock:0,nerve:0,hero:null,heroAt:5.5,trips:0,
   heat:0,drilled:0,jam:0};
  run.big=!silent&&score()?.step===3&&score().bank===key(site);
  goal.hidden=true;
  const stock=site.stock||storeStock(site);
  store.points.forEach((a,i)=>{a.value=stock.values[i]*(run.big&&i===3?4:1);a.got=0});
  put(cycle,controls.name('KeyT')+' · Next');
  aim.hidden=silent;cctvStatus.hidden=guardStatus.hidden=true;
  api.bar.hidden=true;panel.hidden=false;
  if(silent){
   if(typeof multiplayer!=='undefined')multiplayer.phase('collect');
   flash(run,'Quiet entry · Get to the staff room');
  }else if(direct)start(run);
  updateRoom(0);
  return run;
 }
 function flash(h,text){h.hint=text;h.until=h.elapsed+1.6}
 function restock(h){
  if(h.restocking)return;
  h.restocking=true;
  (api.data.restock??={})[key(h.site)]=Date.now()+180000;
  save();
 }
 function detectBurglary(h,source){
  if(!h.silent||h.detected)return;
  h.detected=true;
  if(!p.police){h.forced=true;pursuit.enable(true)}
  restock(h);
  flash(h,source+' · Response timer started');
 }
 function suspicious(h){
  return !h.silent||h.detected||h.used>0||!!attempt&&!attempt.practice||api.room.location.z<h.store.staffDoor.z;
 }
 function start(h){
  api.playerLine('cashier');
  h.witness=h.store.clerk;
  h.phase='collect';h.store.panic();aim.hidden=true;
  if(typeof multiplayer!=='undefined')multiplayer.phase('collect');
  // A robbery always brings the police, even with the chase switched off in Free Mode.
  if(!p.police){h.forced=true;pursuit.enable(true)}
  restock(h);
  radio(h.big?'VINCE':'YOU',h.big?'This is the one. Everybody down, then the vault.':'Down! Everybody down. Phones on the floor!');
  const till=h.store.points[0];
  h.task={a:till,seconds:h.rush?.01:3.5,clerk:!h.rush};
 }
 const room4=(h,a)=>a.got>0||a.slots+h.used<=6;
 const collectible=(h,a)=>(!h.silent||a.accessDoor)&&!a.taken&&room4(h,a)&&(!a.accessDoor||a.accessDoor.open);
 // Cash lands in the bag as you grab it, so leaving early keeps what you already have.
 function grab(h,a,amount){
  if(!a.got){if(h.silent)restock(h);h.used+=a.slots;if(a===(h.store.points[4]||h.store.points[3]))h.prize=true}
  const part=Math.min(amount,1-a.got);
  h.value+=Math.round(a.value*(a.got+part))-Math.round(a.value*a.got);
  a.got+=part;
  if(h.online)multiplayer.loot(h.value);
  if(a.got>.999){
   a.got=1;a.taken=true;
   if(a.gear)h.gear.push(...a.gear);
   flash(h,a.gear?a.name+' packed':'+'+money(a.value)+' · '+a.name);
   if(a===h.store.points[0])api.playerLine('cash');
   if(h.used===6){h.returning=true;callout(h,'driver','That bag’s full. Come on, out the door.','That’s all it’ll take. I’m out.')}
  }
 }
 function target(h){
  const {x,z,yaw}=api.room.location;
  const dist=a=>Math.hypot(a.x-x,a.z-z);
  const list=h.store.points.filter(a=>collectible(h,a));
  // Keep an explicit selection while passing other counters.
  const near=h.task?.a||(list.includes(h.selected)?h.selected:list.sort((a,b)=>dist(a)-dist(b))[0]);
  const done=h.phase==='collect'&&!list.length;
  const back=h.returning||done;
  const a=back?h.store.exit:near;
  return {a,d:dist(a),arrow:pointer(a),back,done,atExit:dist(h.store.exit)<3};
 }
 function pointer(a){
  const {x,z,yaw}=api.room.location;
  const angle=Math.atan2(a.x-x,z-a.z)-yaw;
  return '↑↗→↘↓↙←↖'[(Math.round(angle*4/PI)%8+8)%8];
 }
 function nextLoot(){
  const h=run;
  if(!h||h.phase!=='collect'||h.task||p.paused)return;
  const list=h.store.points.filter(a=>collectible(h,a));
  if(!list.length)return;
  const i=list.indexOf(target(h).a);
  h.selected=list[(i+1)%list.length];h.returning=false;h.until=0;
 }
 function act(){
  const h=run;if(attempt||h?.phase!=='collect'||p.paused||h.task||h.panelIndex!=null)return;
  const {a,d,back,atExit}=target(h);
  if(back){if(atExit)depart();return}
  if(d>3.05){flash(h,'Move within 3 m of '+a.name);return}
  if(!collectible(h,a))return;
  const door=a.accessDoor,location=api.room.location;
  if(door&&!(door.contains?door.contains(location):location.z<door.z)){
   flash(h,'Go inside '+door.name+' to collect');return;
  }
  if(a.kind==='vault'&&!a.open)return; // drilling is a hold, handled each frame
  if(h.silent&&a.tamperAlarm&&!h.alarmCut)detectBurglary(h,'Tamper alarm tripped');
  if(a.glass&&a.cover.visible){
   a.cover.visible=false;a.broken=0;h.time-=1;api.smashGlass();
   const heard=h.store.guard?.hear({x:a.x,z:a.z+1.03},'glass');
   if(!h.silent||!a.tamperAlarm||h.alarmCut||h.elapsed>=h.until)
    flash(h,heard?'Glass smashed · Guard investigating':'Glass smashed');
   return;
  }
  if(a.appraise)h.task={a,elapsed:0,seconds:1.05,appraise:true};
  else h.task={a,seconds:a.kind==='vault'?4.5:a.seconds*1.15,keep:true};
 }
 let holding=false;
 const drillHeld=()=>holding||api.keys.has('KeyJ');
 function drill(h,a,dt,near){
  const rig=h.store.drill;if(!rig)return;
  const on=near&&!h.jam&&drillHeld();
  rig.on=on;rig.rig.visible=h.drilled>0||on;
  if(h.jam){h.jam=Math.max(0,h.jam-dt);h.heat=Math.max(0,h.heat-dt*.3);return}
  if(!on){h.heat=Math.max(0,h.heat-dt*.55);return}
  if(!h.drilled){callout(h,'hacker','Drill’s biting. Keep an eye on the heat.','It’s biting. Ease up before it burns out.')}
  h.heat+=dt*.34;h.drilled+=dt/(h.big?5:6.5);
  if(h.heat>=1){h.heat=1;h.jam=2.6;rig.on=false;flash(h,'Drill overheated · Let it cool');h.drilled=Math.max(.02,h.drilled-.08)}
  if(h.drilled>=1){
   a.open=true;rig.on=false;rig.rig.visible=false;h.heat=0;
   flash(h,'Vault open · Grab the reserve');callout(h,'muscle','There it is! Get the cash in the bag.','Door’s open.');
  }
 }
 function cashierFight(h,dt){
  if(h.task?.clerk||h.cashierDown)return;
  const {store}=h,{clerk,cashierGun,cashierFlash}=store,v=clerk.position;
  const at=api.room.location,dx=at.x-v.x,dz=at.z-v.z;
  cashierFlash.visible=h.elapsed<(h.cashierFlashUntil||0);
  if(!h.cashierDraw){
   h.cashierNerve=store.aimedAt(api.camera,clerk)?0:(h.cashierNerve||0)+dt;
   if(h.cashierNerve<1.2)return;
   h.cashierDraw=h.elapsed+.8;clerk.userData.held=true;
   clerk.userData.surrender=false;
   flash(h,'Cashier reaching under the counter');
  }
  clerk.rotation.y=-Math.atan2(dx,-dz);
  if(h.elapsed<h.cashierDraw){
   clerk.userData.counterCrouch=Math.sin(Math.PI*(h.cashierDraw-h.elapsed)/.8)*.83;
   return;
  }
  clerk.userData.counterCrouch=0;
  if(!cashierGun.visible){
   cashierGun.visible=clerk.userData.armed=true;
   flash(h,'Cashier armed · Take cover');
  }
  const clear=Math.hypot(dx,dz)<15&&!api.room.blocksSound(v,{...at,y:at.y-(p.crouch||0)*.48});
  if(!clear){h.cashierFireAt=0;return}
  h.cashierFireAt||=h.elapsed+.65;
  if(h.elapsed<h.cashierFireAt)return;
  h.cashierFireAt=h.elapsed+1.45;h.cashierFlashUntil=h.elapsed+.09;
  cashierFlash.visible=true;api.gunshot(p);api.hurt(13,v);
 }
 function hitCashier(){
  const h=run;
  if(!h||h.phase!=='collect'||!h.store.cashierGun?.visible||h.cashierDown)return false;
  const {store}=h;
  if(!store.aimedAt(api.camera,store.clerk))return false;
  h.cashierHits=(h.cashierHits||0)+1;
  h.cashierFireAt=h.elapsed+.95;
  if(h.cashierHits<2){flash(h,'Cashier staggered');return true}
  h.cashierDown=true;
  store.cashierFlash.visible=store.cashierGun.visible=store.clerk.userData.armed=false;
  store.down(store.clerk);
  flash(h,'Cashier down');
  return true;
 }
 function cashierEscape(h,dt){
  const {store}=h,clerk=store.clerk,v=clerk.position;
  const exit={x:store.exit.x,z:store.exit.z+.9};
  if(h.cashierCalled||h.task?.clerk)return;
  const aimed=store.aimedAt(api.camera,clerk);
  if(aimed){
   h.cashierNerve=0;clerk.userData.surrender=true;
   return;
  }
  h.cashierNerve=(h.cashierNerve||0)+dt;
  if(h.cashierNerve<1.15)return;
  if(!h.cashierRoute){
   h.cashierRoute=storeRoutes(api.room.walkable,store.exit.z+1.75);
   h.cashierRoute.track(exit.x,exit.z);
   flash(h,'Cashier heading for the exit');
  }
  clerk.userData.held=true;clerk.userData.surrender=false;
  const goal=h.cashierRoute.aim(v,exit),dx=goal.x-v.x,dz=goal.z-v.z;
  const gap=Math.hypot(dx,dz),stride=Math.min(gap,3.5*dt);
  const yaw=Math.atan2(dx,-dz),towardAisle=v.x<0?1:-1;
  let speed=0;
  // The route grid is coarser than the case corners. Step toward the
  // center aisle when the straight segment clips a case.
  for(const turn of [0,.65*towardAisle,-.65*towardAisle,1.45*towardAisle,-1.45*towardAisle]){
   const angle=yaw+turn,x=v.x+stride*Math.sin(angle),z=v.z-stride*Math.cos(angle);
   if(!api.room.walkable(x,z))continue;
   v.set(x,0,z);clerk.rotation.y=-angle;speed=dt?stride/dt:0;
   break;
  }
  clerk.userData.update(h.elapsed,dt,speed);
  if(Math.hypot(v.x-exit.x,v.z-exit.z)>.45)return;
  h.cashierCalled=true;clerk.visible=false;h.trips++;
  h.time=Math.min(h.time,9);
  pursuit.alarm(stars(h),clerk,true);
  radio('ALARM','Cashier’s outside. They called the police.');
 }
 // Someone on the floor works up the nerve to hit the alarm.
 function crowd(h,dt){
  if(h.task?.clerk)return;
  h.clock+=dt;
  const limit=h.has.muscle?5.2:3.6;
  if(!h.hero){
   if(h.clock<h.heroAt)return;
   const list=h.store.hostages;
   h.hero={o:list[Math.floor(Math.random()*list.length)],left:limit,held:0};
   h.store.rise(h.hero.o);
   callout(h,'muscle','One’s getting up! Keep them down!','Hey! I see you. Stay down.');
   return;
  }
  const hero=h.hero;
  hero.held=h.store.aimedAt(api.camera,hero.o)?hero.held+dt:0;
  if(hero.held>=.35){
   h.store.down(hero.o);h.hero=null;h.heroAt=h.clock+(h.has.muscle?10:6)+Math.random()*3;
   flash(h,'Stay down! · Hostage back on the floor');return;
  }
  hero.left-=dt;
  if(hero.left<=0){
   h.store.down(hero.o);h.hero=null;h.heroAt=h.clock+8;h.trips++;
   h.time=h.trips===1?h.time*.55:h.time-5;
   if(h.trips===1&&!h.guardCalled){
    if(h.store.cameras)pursuit.reportStoreRobbery(stars(h),key(h.site),false,true);
    else pursuit.alarm(stars(h),hero.o,true);
   }
   radio('ALARM','Someone called it in. Police are closing in fast.');
  }
 }
 function depart(alley=null){
  if(attempt){cancelLock();return}
  const h=run;
  if(!h||h.phase==='escape'||h.response?.grabbed)return;
  if(h.phase==='approach'){
   if(typeof multiplayer!=='undefined')multiplayer.phase('end');
   h.store.focus(null);aim.hidden=true;if(!h.online)api.clearActivitySave('heist');run=null;panel.hidden=true;api.restoreBar();return;
  }
  if(h.task?.clerk){flash(h,'Wait for the clerk to hand over the cash');return}
  delete h.panelIndex;delete h.panelTime;
  if(!alley&&!target(h).atExit){
   h.returning=!h.returning;h.task=null;h.until=0;return;
  }
  if(alley?.alarmed&&!h.alarmCut){
   h.exitAlarm=true;
   detectBurglary(h,'Alley door alarm tripped');
   notify('Alley door alarm tripped');
  }
  const store=h.store;
  h.store3=store.points[3].got>0;
  h.phase='escape';h.inside=!h.response;h.store=h.task=h.hero=null;holding=false;cctvStatus.hidden=guardStatus.hidden=true;
  api.leave(false,alley?.outside);
  if(h.silent&&h.detected)pursuit.reportStoreRobbery(stars(h),key(h.site),!!h.cameraRecorded);
  if(!h.silent&&store.cameras){
   if(h.trips||h.guardCalled)pursuit.addStoreFootage(key(h.site),!!h.cameraRecorded);
   else pursuit.reportStoreRobbery(stars(h),key(h.site),!!h.cameraRecorded);
  }else if(!h.silent&&p.police&&!h.trips)pursuit.alarm(stars(h),h.witness);
  if(h.silent&&!h.detected&&!h.online){
   finish(!!(h.value||h.gear.length));return;
  }
  if(!h.value&&!h.gear.length&&!h.silent){finish(false);return}
  if(!h.silent)api.playerLine('escape');
  if(h.has.driver||h.coop)h.car=api.getaway();
  if(typeof multiplayer!=='undefined')multiplayer.phase('escape',h.coop?{car:{x:h.car.x,z:h.car.z}}:undefined);
  callout(h,'driver','I’m at the curb. Get in and drive.','Made it out. Now to shake them.');
  makeBag();street();
 }
 function makeBag(){
  // A separate mesh follows the avatar even when the player's outfit changes.
  bag=new T.Group();
  const geo=new T.BoxGeometry();
  for(const [x,y,z,w,height,d,c] of [[0,.19,.41,.55,.35,.32,0x152432],[-.16,.19,.41,.047,.37,.34,0xd0a15f],[.16,.19,.41,.047,.37,.34,0xd0a15f],[0,.23,.58,.16,.07,.012,0xffc069]]){
   const m=new T.Mesh(geo,new T.MeshLambertMaterial({color:c}));m.scale.set(w,height,d);m.position.set(x,y,z);bag.add(m);
  }
 }
 function sideSnapshot(){
  if(truck.active)return {truck:truck.snapshot()};
  if(turf.active)return {turf:turf.snapshot()};
  if(race)return {race};
  if(boost)return {boost:{...boost,to:key(boost.to)}};
  return null;
 }
 function restoreSide(saved){
  if(!saved)return;
  if(saved.truck){
   truck.restore(saved.truck);
  }else if(saved.turf)turf.restore(saved.turf);
  else if(saved.race?.points[saved.race.next]){
   // Rivals don't survive a reload: finish it as a time trial.
   race=saved.race;if(race.field){race.field=false;race.left=Math.min(race.left,race.limit)}api.mark(race.points[race.next]);showBeams();
  }else if(saved.boost){
   const to=doors.find(a=>a.b&&key(a)===saved.boost.to);
   if(to){boost={...saved.boost,to};placeOrderVince();api.mark(to)}
  }
 }
 function snapshot(){
  if(!run||run.online)return null;
  const h=run,store=h.store;
  const state=Object.fromEntries(Object.entries(h).filter(([,v])=>
   typeof v==='boolean'||typeof v==='string'||Number.isFinite(v)));
  return {site:key(h.site),state,crew:h.hired.map(c=>c.id),gear:h.gear,
   car:h.car?{x:h.car.x,y:h.car.y,z:h.car.z,yaw:h.car.yaw}:null,
   draw:h.weapon?.draw,
   points:store?.points.map(a=>({value:a.value,got:a.got,taken:!!a.taken,open:!!a.open,appraise:a.appraise,broken:a.broken})),
   selected:store?.points.indexOf(h.selected),
   task:h.task?{...h.task,a:store.points.indexOf(h.task.a)}:null,
   hero:h.hero?{left:h.hero.left,held:h.hero.held,index:store.hostages.indexOf(h.hero.o)}:null,
   clerk:store?{position:store.clerk.position.toArray(),yaw:store.clerk.rotation.y,armed:!!store.cashierGun?.visible}:null,
   response:h.response?store.response.snapshot():null};
 }
 function restore(saved){
  if(!saved||run||api.job||!['approach','collect','escape'].includes(saved.state?.phase))return;
  const site=doors.find(a=>a.b&&key(a)===saved.site),state=saved.state;
  if(!site)return;
  const indoors=state.phase!=='escape',store=indoors&&api.inside===site?api.room.store:null;
  if(indoors&&(!store||saved.points?.length!==store.points.length))return;
  const weapon=indoors&&!state.silent?api.draw():null;
  if(indoors&&!state.silent&&!weapon)return;
  if(indoors&&state.silent)api.holster();
  const hired=heistCrew.filter(c=>saved.crew?.includes(c.id)),has=Object.fromEntries(hired.map(c=>[c.id,true]));
  const h=run={...state,site,spec:robberySpec(site),store,weapon,hired,has,gear:saved.gear||[],
   car:saved.car,coop:false,online:false};
  if(h.forced&&!p.police)pursuit.enable(true);
  if(!indoors){
   if(h.car&&!h.drove&&p.parkedVehicle)api.findGetaway(p.parkedVehicle);
   makeBag();street(0);return;
  }
  if(weapon)weapon.draw=saved.draw||0;
  put(cycle,controls.name('KeyT')+' · Next');
  api.bar.hidden=true;panel.hidden=false;goal.hidden=true;
  aim.hidden=h.phase!=='approach';
  if(h.phase==='collect'){
   if(!h.silent){h.witness=store.clerk;store.panic()}
   if(h.securityCut){
    if(site.name==='Switchyard Electronics')h.cameraCut=true;
    if(site.name==='Marigold Atelier')h.alarmCut=true;
   }
   for(const panel of store.securityPanels||[])if(h[securityPanelFlag(panel)])panel.cut();
   saved.points.forEach((point,i)=>{
    const a=store.points[i];
    Object.assign(a,point);
    if(a.door&&a.open)a.door.rotation.y=-1.77;
    if(a.cover&&a.broken!=null)a.cover.visible=false;
    if(a.taken)a.stock.visible=false;
   });
   const a=store.points[saved.task?.a];
   if(a)h.task={...saved.task,a};
   const o=store.hostages[saved.hero?.index];
   if(o){h.hero={o,left:saved.hero.left,held:saved.hero.held};store.rise(o)}
   if(saved.clerk){
    store.clerk.position.fromArray(saved.clerk.position);store.clerk.rotation.y=saved.clerk.yaw;
    if(h.cashierDown)store.down(store.clerk);
    if(h.cashierCalled)store.clerk.visible=false;
    if(store.cashierGun)store.cashierGun.visible=store.clerk.userData.armed=saved.clerk.armed;
   }
   if(saved.response)h.response=store.response.restore(saved.response,api.room,stars(h),p.police,p);
  }else saved.points.forEach((point,i)=>Object.assign(store.points[i],point));
  h.selected=store.points[saved.selected]||store.priority;
 }
 function finish(success,settled=false){
  cancelLock();
  // Arrest and hospital both end here, so a truck job in progress is lost too.
  if(!success&&truck.active)truck.fail(p.health?'BUSTED':'WASTED','The Sentinel job went bad');
  if(!run)return;
  const h=run;if(!h.online)api.clearActivitySave('heist');run=null;panel.hidden=aim.hidden=true;holding=false;
  if(!settled&&typeof multiplayer!=='undefined')multiplayer.phase('end');
  if(h.car)api.clearGPS();
  if(h.forced)setTimeout(()=>{if(!run&&!p.wanted)pursuit.enable(false)},0);
  if(bag){
   bag.removeFromParent();bag.children[0].geometry.dispose();
   bag.children.forEach(o=>o.material.dispose());bag=null;
  }
  if(h.phase==='approach'||h.silent&&!h.value&&!h.gear.length)return;
  if(!success){
   result(false,p.health?'BUSTED':'WASTED','Heist failed · '+h.site.name,[['Bag lost',money(h.value)]],'$0');
   notify('Robbery failed · Bag lost');return;
  }
  const equipment=api.secureGear(h.gear);
  if(settled&&h.coop){
   if(equipment.length)notify('Gear secured · '+equipment.map(([name])=>name).join(', '));
   // The crew payout arrives on its own; the leader still gets credit for The Big Score.
   if(h.big&&h.store3){const d=api.data;delete d.score;d.scores=(d.scores||0)+1;save()}
   return;
  }
  const clean=h.silent?!h.detected:!h.trips&&!h.exitAlarm&&h.inside;
  const bonus=clean?Math.round(h.value*.15):0,gross=h.value+bonus;
  const lines=[['Loot',money(h.value)],...equipment];
  if(bonus)lines.push(['Clean job bonus',money(bonus)]);
  let net=gross;
  for(const c of h.hired){const share=Math.round(gross*c.cut);net-=share;lines.push([c.name+' · '+c.role,'−'+money(share)])}
  lines.push(['Time',Math.floor(h.elapsed/60)+':'+String(Math.floor(h.elapsed%60)).padStart(2,'0')]);
  const d=api.data;
  const big=h.big&&h.store3;
  if(big){delete d.score;d.scores=(d.scores||0)+1}
  d.heists=(d.heists||0)+1;d.bestHaul=Math.max(d.bestHaul||0,net);d.lootTotal=(d.lootTotal||0)+net;
  earn(net,'Escaped · '+h.site.name);
  api.message('Heists',h.site.name+' · '+money(net)+' secured','Heists');
  if(d.sandbox)notify('Escaped · '+money(net)+' scored');
  result(true,big?'THE BIG SCORE':'HEIST PASSED',h.site.name+' · '+(clean?'Not a single alarm':'Loud, but you made it'),lines,'Your take '+money(net));
 }
 function street(dt){
  scoreTick(dt);
  const h=run;if(!h||h.phase!=='escape')return;
  if(!p.health||h.online&&multiplayer.jobLost&&!h.settling)return finish(false);
  const dist=distance(h.site),range=escapeRange(h);
  const reported=p.police&&pursuit.dispatchPending;
  if(!p.wanted&&!reported&&dist>=range){
   if(!h.coop){
    if(!h.online)return finish(true);
    if(!h.settling){
     h.settling=true;
     multiplayer.claimSolo().then(success=>{
      if(run===h)finish(success,success);
     });
    }
    return;
   }
   if(h.drove&&p.mode===1&&multiplayer.canSettle&&!h.settling&&h.elapsed>=(h.retryAt||0)){
    h.settling=true;
    multiplayer.settle().then(success=>{
     h.settling=false;h.retryAt=h.elapsed+1;
     if(success&&run===h)finish(true,true);
    });
   }
  }
  if(h.coop)h.elapsed+=dt||0;
  if(bag.parent!==models[0].sockets.chest)models[0].sockets.chest.add(bag);
  panel.className='getaway';panel.hidden=false;
  crowdBar.hidden=haul.hidden=choices.hidden=dial.hidden=true;
  put(head.firstChild,'GETAWAY');put(head.lastChild,money(h.value));
  const area=dist>=range?'Area clear':Math.ceil(range-dist)+' m to clear area';
  if(h.car&&p.mode===1&&!h.drove){h.drove=true;api.clearGPS();radio('ROSA','Drive! Don’t wait for them!')}
  const next=h.coop&&h.drove&&!multiplayer.canSettle?'Pick up your crew partner':h.car&&!h.drove?'Get in the car · '+Math.ceil(Math.hypot(p.x-h.car.x,p.z-h.car.z))+' m · '+controls.name('KeyE'):reported?'Police called':p.wanted?'Lose the police':'';
  put(tip,next?next+' · '+area:area);
 }
 function updateCoinButton(button){
  const guard=api.room?.store?.guard;
  button.hidden=!guard||!!attempt||!!run&&run.phase!=='collect';
  if(!guard)return;
  button.disabled=!guard.ready||!!run&&(!!run.task||run.panelIndex!=null||!!run.response?.grabbed);
  put(button,controls.name('KeyF')+' · Toss coin ('+guard.coins+')');
 }
 function tossCoin(){
  const room=api.room,guard=room?.store?.guard;
  if(!guard)return false;
  if(p.paused||attempt||run&&(run.phase!=='collect'||run.task||run.panelIndex!=null||run.response?.grabbed))return true;
  if(!guard.ready){api.say(guard.coins?'Wait for the last coin':'No distraction coins left');return true}
  const launched=guard.toss(room.location,heard=>{
   api.clickLock();
   const message=heard?'Guard heard the coin':'Coin landed out of earshot';
   if(run?.store===room.store)flash(run,message);else if(api.room===room)api.say(message);
  });
  if(!launched)api.say('Face a clear aisle to toss a coin');
  return true;
 }
 function watchGuard(h,dt){
  const guard=h.store.guard;
  guardStatus.hidden=!guard;
  if(!guard)return;
  if(!h.guardCalled&&h.time>0){
   const inView=suspicious(h)&&guard.sees(api.room.location,p.crouch||0);
   h.guardExposure=inView?Math.min(1.35,(h.guardExposure||0)+dt):Math.max(0,(h.guardExposure||0)-dt*2.7);
   if(h.guardExposure>=1.35){
    h.guardCalled=true;
    if(h.silent)detectBurglary(h,'Guard radioed in');
    else{
     h.time-=Math.min(7,Math.max(0,h.time-2.5));
     if(!h.trips)pursuit.reportStoreRobbery(stars(h),key(h.site),false,true);
     flash(h,'Guard radioed in · Response closing');
    }
   }
  }
  const noise=guard.distraction==='glass'?'BROKEN GLASS':guard.distraction==='coin'?'NOISE':'FOOTSTEPS';
  const spotting=!h.guardCalled&&h.guardExposure;
  put(guardStatus,spotting?'GUARD · SPOTTING '+Math.floor(h.guardExposure/1.35*100)+'%':
   guard.investigating?'GUARD · CHECKING '+noise:h.guardCalled?'GUARD · REPORT SENT':'GUARD ON PATROL');
 }
 function updateRoom(dt){
  const h=run;
  if(!h||h.phase==='escape')return;
  if(h.coop&&multiplayer.jobLost)return h.phase==='approach'?depart():finish(false);
  h.elapsed+=dt;updateCoinButton(coinButton);
  if(h.phase==='approach'){
   const cashier=h.store.clerk.position,{x,z}=api.room.location;
   const dist=Math.hypot(cashier.x-x,cashier.z-z);
   h.weapon.draw=Math.min(1,h.elapsed/.32);
   const sight=h.weapon.draw===1&&h.store.inSight(api.camera);
   const linedUp=sight===true;
   h.aimTime=linedUp?h.aimTime+Math.min(.1,dt):0;
   aim.classList.toggle('locked',linedUp);
   aim.style.setProperty('--lock',Math.min(1,h.aimTime/.7)*360+'deg');
   h.store.focus(cashier);
   panel.className='aiming';panel.hidden=choices.hidden=haul.hidden=false;
   primary.hidden=cycle.hidden=dial.hidden=crowdBar.hidden=true;exit.disabled=false;
   put(head.firstChild,h.weapon.name.toUpperCase());put(head.lastChild,h.rush?'SMASH AND GRAB':'HOLDUP');
   put(haul.firstChild,h.site.name+(h.hired.length?' · Crew of '+(h.hired.length+1):' · Solo'));marks.forEach(m=>m.classList.remove('filled','planned'));
   put(exit,controls.name('KeyZ')+' · Holster');
   put(tip,sight==='blocked'?'View blocked · Wait for a clear view':linedUp?'Hold steady on the cashier…':pointer(cashier)+'  '+(dist>5?'Move closer':'Aim at the cashier')+(matchMedia('(pointer:fine)').matches?' · Move mouse to look':' · Drag to look'));
   if(h.aimTime>=.7){start(h);updateRoom(0)}
   return;
  }
  const cameras=h.store.cameras;
  if(cameras){
   const offline=h.cameraCut;
   const inView=!offline&&suspicious(h)&&cameras.sees(api.room.location,p.crouch||0);
   h.cameraExposure=inView?Math.min(1,(h.cameraExposure||0)+dt):Math.max(0,(h.cameraExposure||0)-dt*2);
   if(h.cameraExposure>=1){h.cameraRecorded=true;detectBurglary(h,'Camera spotted you')}
   cctvStatus.hidden=false;
   put(cctvStatus,offline?'CCTV OFFLINE · FOOTAGE CLEARED':h.cameraRecorded?'CCTV · SUSPECT RECORDED':
    inView?'CCTV · SPOTTING '+Math.floor(h.cameraExposure*100)+'%':'CCTV ONLINE');
  }
  const before=h.time;
  const clockRunning=!h.silent||h.detected;
  if(clockRunning)h.time-=dt;
  tickSecurity(h,dt);watchGuard(h,dt);
  if(before>8&&h.time<=8)callout(h,'driver','Hear that? Two blocks out. Time to go.','Sirens. Gotta go.');
  if(clockRunning&&h.time<=0){
   h.response=h.store.response.update(Math.min(dt,-h.time),api.room,stars(h),p.police,p,api.hurt);
   if(!p.health)return;
   if(h.response.caught){
    if(p.police){finish(false);api.caught(stars(h))}
    else{finish(false);api.leave()}
    return;
   }
  }
  if(!h.silent&&h.site.kind==='Arms'){
   if(h.store.cashierFights)cashierFight(h,dt);
   else cashierEscape(h,dt);
   if(!p.health)return;
  }
  else if(!h.silent)crowd(h,dt);
  let {a,d,arrow,back,done,atExit}=target(h);
  const task=h.task;
  if(task){
   if(!task.clerk&&d>3.05){h.task=null;flash(h,'Moved away · You keep what you grabbed')}
   else if(task.appraise){
    if((task.elapsed+=dt)>=task.seconds){h.task=null;a.appraise=false;flash(h,a.name+' · '+money(a.value))}
   }else if(task.clerk){
    if((task.elapsed=(task.elapsed||0)+dt)>=task.seconds){h.task=null;grab(h,task.a,1);return updateRoom(0)}
   }else{
    grab(h,task.a,dt/task.seconds);
    if(task.a.taken){h.task=null;return updateRoom(0)}
   }
  }
  const drilling=a.kind==='vault'&&!a.open&&!back;
  if(drilling)drill(h,a,dt,d<=3.05);else if(h.store.drill)h.store.drill.on=false;
  if(h.hero)h.store.focus(h.hero.o.position,true);else h.store.focus(a);
  panel.className=h.hero?'closing hero':h.time<7?'closing':'';
  panel.hidden=choices.hidden=haul.hidden=false;crowdBar.hidden=h.silent;
  const limit=h.has.muscle?5.2:3.6;
  crowdBar.lastChild.firstChild.style.width=(h.hero?100*(1-h.hero.left/limit):0)+'%';
  put(crowdBar.firstChild,h.hero?'HERO! '+pointer(h.hero.o.position):h.trips?'ALARM TRIPPED':'CROWD DOWN');
  const alert=h.response;
  const label=alert?p.police?'POLICE INSIDE':'SECURITY INSIDE':p.police?'RESPONSE IN':'SECURITY IN';
  put(head.firstChild,clockRunning?(p.police?'★'.repeat(stars(h))+' · ':'')+label:'QUIET BURGLARY');
  put(head.lastChild,!clockRunning?'UNDETECTED':alert?(alert.grabbed?'GRABBED':isFinite(alert.near)?Math.ceil(alert.near)+' m':'ENTRY'):Math.ceil(h.time)+'s');
  put(haul.firstChild,money(h.value)+'  ·  '+h.used+'/6');
  marks.forEach((m,i)=>{
   m.classList.toggle('filled',i<h.used);
   m.classList.toggle('planned',!back&&!a.got&&i>=h.used&&i<h.used+a.slots);
  });
  const lock=drilling&&d<=3.05;
  dial.hidden=!lock&&!(h.task&&!h.task.keep);
  if(lock){
   dial.className='dial drilling'+(h.jam?' jammed':h.heat>.72?' hot':'');
   dial.firstChild.style.width=h.drilled*100+'%';dial.firstChild.style.left='0';
   dial.lastChild.style.left=h.heat*98+'%';
  }else if(!dial.hidden){
   dial.className='dial loading';
   dial.lastChild.style.left=h.task.elapsed/h.task.seconds*100+'%';
  }
  const visible=d<=3.05&&!h.task&&!attempt&&h.panelIndex==null;
  const prompt=back?'Leave':lock?(h.jam?'Cooling…':'Hold to drill'):a.glass&&a.cover.visible?'Smash glass':a.appraise?'Appraise':a.got?'Keep grabbing':a.gear?'Grab '+a.name:'Grab '+money(a.value);
  cycle.hidden=!!attempt||!!h.task||done||h.store.points.filter(o=>collectible(h,o)).length<2;
  primary.hidden=!visible||back;
  put(primary,controls.name('KeyJ')+' · '+prompt);
  put(exit,controls.name('KeyE')+' · '+(atExit?'Leave':back&&!done?'Keep looting':'Find exit'));
  exit.disabled=back&&done&&!atExit;
  let detail=back?'Green exit':a.name+' · '+(a.gear?'Gear':a.appraise?'Unknown':money(a.value))+' · '+a.slots+(a.slots===1?' slot':' slots');
  if(d>3.05||back)detail=arrow+'  '+detail+' · '+Math.ceil(d)+' m';
  if(back&&atExit)detail=h.silent&&!h.value?'At the exit · '+controls.name('KeyE')+' to leave':'At the exit · Leave with '+money(h.value);
  if(h.silent&&done&&!h.returning){
   const staff=h.store.staffDoor,locked=!staff.open?staff:h.store.innerDoor;
   if(locked&&!locked.open&&h.store.points.some(item=>item.accessDoor===locked&&!item.taken&&room4(h,item)))
    detail=pointer(locked)+'  Pick '+locked.name+' · '+Math.ceil(Math.hypot(locked.x-api.room.location.x,locked.z-api.room.location.z))+' m';
  }
  if(lock)detail='Drill '+Math.floor(h.drilled*100)+'% · Heat '+Math.round(h.heat*100)+'%';
  if(h.task)detail=h.task.clerk?'Clerk filling the bag…':h.task.appraise?'Appraising…':a.name+' · '+(a.gear?Math.floor(a.got*100)+'% packed':money(Math.round(a.value*a.got))+' of '+money(a.value));
  if(alert?.grabbed){primary.hidden=false;put(primary,'Break free');exit.disabled=true;detail='Grabbed · Tap '+controls.name('KeyG')+' to break free '+alert.taps+'/7'}
  else if(alert?.contact)detail='Move away · '+(p.police?'Arrest':'Caught')+' in '+(1.8-alert.contact).toFixed(1)+'s';
  if(h.silent&&!back&&a.tamperAlarm&&!h.alarmCut&&!h.detected&&!h.task)detail+=' · Alarmed';
  put(tip,!alert?.contact&&h.elapsed<h.until?h.hint:detail);
 }
 primary.onclick=()=>run?.response?.grabbed?run.store.response.resist():act();
 exit.onclick=()=>depart();
 primary.onpointerdown=()=>{if(!run?.response?.grabbed)holding=true};
 for(const type of ['pointerup','pointercancel','blur'])addEventListener(type,()=>holding=false);
 function keyPress(code){
  if(attempt){
   if(code==='Escape'||code==='KeyE')cancelLock();
   else if(code==='KeyR'){
    if(attempt.advanced)api.keys.add(code);else setLock();
   }else if(lockLeft.includes(code)||lockRight.includes(code)){
    api.keys.add(code);
    if(!attempt.advanced){shiftLock(lockLeft.includes(code)?-1:1);attempt.repeating=.22}
   }
   return true;
  }
  if(code==='KeyF'&&tossCoin())return true;
  if(code==='KeyE'&&interactDoor())return true;
  if(!run||run.phase==='escape')return false;
  if(run.response?.grabbed){if(code==='KeyG')run.store.response.resist();return true}
  if(code==='KeyZ'&&run.phase==='approach')depart();
  else if(code==='KeyJ'){api.keys.add(code);act()}
  else if(code==='KeyT')nextLoot();
  else if(code==='KeyE'||code==='Escape')depart();
  else if(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(code))api.keys.add(code);
  return true;
 }
 return {orderInteraction,checkOrderMessage,endBoost,roomAction,interactDoor,tossCoin,updateCoinButton,tickLock,cancelLock,get picking(){return !!attempt},fareRadio,pickpocketRadio,snapshot,restore,sideSnapshot,restoreSide,truck,turf,tick:scoreTick,directory,missionDirectory,offer,plan,aimAtCashier,hitCashier,get weapon(){return run?.weapon},updateRoom,street,keyPress,finish,get run(){return run},get active(){return !!run},get grabbed(){return !!run?.response?.grabbed},get indoors(){return !!run&&run.phase!=='escape'}};
}
