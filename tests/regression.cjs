const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const context=vm.createContext({clamp:(x,l,h)=>Math.min(h,Math.max(l,x)),mix:(a,b,u)=>a+(b-a)*u,upland:()=>0,manhattanData:{names:['Test Street']}});
for(const script of ['navigation','traffic','shifts'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../game',script+'.js'),'utf8'),context);
const {navigationNetwork,manhattanTraffic}=context;
const edge=(x1,z1,x2,z2,dir=1)=>({x1,z1,x2,z2,dx:x2-x1,dz:z2-z1,len:Math.hypot(x1-x2,z1-z2),width:9,kind:1,name:0,dir});
const streets=[edge(0,0,100,0),edge(100,0,100,100),edge(100,100,0,100),edge(0,100,0,0)];
const plan=navigationNetwork({real:true,streets});
const start={x:80,z:0},goal={x:20,z:0};
assert.equal(plan(goal,false)(start).length,6,'wrong way requires full loop');
assert.equal(plan(goal,true)(start).length,2,'walk against traffic');
assert.equal(plan(start,false)(goal).length,2,'drive forward');
assert.equal(navigationNetwork({real:true,streets:[edge(0,0,100,0,-1)]})(start,false)(goal),null);
assert.equal(plan({x:100,z:0},false)({x:0,z:0}).length,2);
const raceStart={x:100,z:0},raceFinish={x:20,z:0};
const racePath=plan(raceFinish,false)(raceStart);
const leg=context.raceLeg(raceStart,raceFinish,racePath);
assert.equal(leg.length,320,'race timing includes the one-way detour');
assert.equal(leg.angle,Math.PI/2,'gate faces the legal approach, even when the previous gate lies east');
const offsetFinish={x:20,z:1};
assert.equal(context.raceLeg(raceStart,offsetFinish,plan(offsetFinish,false)(raceStart)).angle,Math.PI/2,
 'a snapped finish pin offset does not rotate the gate across the wrong street');
// The curb offset should not affect the turn or the direction to drive.
const driver={x:97,z:-3,y:0,yaw:Math.PI/2,mode:1};
const directions=context.navigatorFor({real:true,streets},driver);
const aroundCorner={x:100,z:70};
const upcoming=directions(aroundCorner);
assert.equal(upcoming.turn,'Right');
assert.equal(upcoming.turnAt,3,'The cue stays active until the intersection');
assert(Math.abs(upcoming.aim.z-driver.z)<.01,'Follow the street heading instead of the curb connector');
Object.assign(driver,{x:100,z:4,yaw:Math.PI});
assert.equal(directions(aroundCorner).turn,'','The turn clears after entering the next block');
Object.assign(driver,{x:100,z:63});
assert(directions(aroundCorner).finalApproach);
Object.assign(driver,{x:23,z:4,yaw:Math.PI/2});
assert(directions(goal).remaining>350,'GPS retains the legal one-way approach near the pin');
Object.assign(driver,{x:80,z:-30});
assert(directions(aroundCorner).rejoin);
driver.mode=2;
assert(directions(aroundCorner).direct,'Aircraft retain direct guidance');
let seed=356,count=0;
const step=manhattanTraffic(streets,()=>((seed=(1664525*seed+1013904223)>>>0)/2**32),()=>({id:++count}));
const last=new Map(),edges=new Set();
let stopped=false;
for(let frame=0;frame<1800;frame++){
 step(1/30,200,0,200,frame/30,null,c=>{
  const prev=last.get(c.id);
  if(prev)assert(Math.hypot(c.x-prev.x,c.z-prev.z)<2,'no teleportation');
  last.set(c.id,{x:c.x,z:c.z});
  if(c.id===1)edges.add(c.e);
  if(c.speed<.1)stopped=true;
 });
}
assert(edges.size>=3);assert(stopped);
console.log('Directed driving, walking, disconnected routes, continuous traffic and stopping passed.');
// Spawn one car facing a red signal. A car parked exactly at the line must
// remain there for the rest of the red phase, then resume without a push.
const signal=manhattanTraffic(streets,()=>.20,()=>({}));
let first;
for(let i=0;i<200;i++){
 signal(.05,220,0,200,i*.05,{},car=>{first=car});
 if(i>165)assert.equal(first.u,93);
}
signal(.05,220,0,200,10.01,{},()=>{});
assert(first.u>93);
console.log('Red light hold and release passed.');
// Stop at the recovery truck ahead, then move when the lane clears.
const towing=manhattanTraffic(streets,()=>.20,()=>({}));
const player={mode:1,towTruck:{x:70,y:0,z:0}};
let car;
for(let i=0;i<180;i++)towing(.05,20,0,90,i*.05,player,c=>{car=c});
assert(Math.abs(car.x-62)<.05&&car.speed<.1,'Allow eight metres for the tow truck');
player.towTruck=null;
for(let i=180;i<230;i++)towing(.05,20,0,90,i*.05,player,c=>{car=c});
assert(car.x>70,'Resume once the truck leaves');
console.log('Traffic yields to tow truck and resumes.');
{
 const laneRoads=[
  {x1:0,z1:0,x2:400,z2:0,dx:400,dz:0,len:400,kind:1,width:10,dir:1,name:1},
  {x1:400,z1:0,x2:800,z2:0,dx:400,dz:0,len:400,kind:1,width:10,dir:1,name:1}
 ];
 const follow=manhattanTraffic(laneRoads,()=>.3,()=>({}));
 let driver;
 follow(.05,420,0,0,1,{mode:2},c=>{driver=c});
 assert(driver);
 const tow={mode:2,towHeading:Math.PI/2,towTruck:{x:driver.x-30,y:0,z:1.65}};
 follow(.05,420,0,0,1.05,tow,()=>{});
 assert(driver.lane===1&&driver.speed>8,'Moving traffic changes lanes to clear the tow lane');
}
for(const emergency of ['ambulance','responder']){
 const fleet=manhattanTraffic(streets,()=>.20,()=>({}));
 const scene={mode:1,ambulance:{x:90,z:90},responder:{x:90,z:90},[emergency]:{x:70,z:0}};
 for(let i=0;i<180;i++)fleet(.05,20,0,90,i*.05,scene,c=>{car=c});
 assert(Math.abs(car.x-64.2)<.05&&car.speed<.1,emergency);
 scene[emergency]=null;
 for(let i=180;i<230;i++)fleet(.05,20,0,90,i*.05,scene,c=>{car=c});
 assert(car.x>70);
}
console.log('Traffic accounts for ambulance and police simultaneously.');
for(const blocked of [false,true]){
 const drive=manhattanTraffic(streets,()=>.20,()=>({}));
 const scene={mode:1,parkedVehicle:{x:65,z:1.65,y:0},wrecks:blocked?[{x:65,z:-1.65,y:0}]:[]};
 let passed=false;
 for(let i=0;i<280;i++){
  drive(.05,20,0,90,i*.05,scene,c=>{car=c});
  if(i===145&&blocked){
   assert(Math.abs(car.x-59.2)<.05&&car.lane===0&&car.speed<.1);
   scene.wrecks=[];
  }
  if(Math.abs(car.x-65)<4.8){
   assert(car.z<-.55,'leave room alongside stopped car');
   passed=true;
  }
 }
 assert(passed&&car.x>74&&car.lane===0);
}
const queue=manhattanTraffic(streets,()=>.20,()=>({}));
const jam={parkedVehicle:{x:100,z:6,y:0}};
for(let i=0;i<175;i++)queue(.05,20,0,90,10+i*.05,jam,c=>{car=c});
assert.equal(car.x,93);
jam.parkedVehicle=null;
for(let i=0;i<42;i++)queue(.05,20,0,90,18.75+i*.05,jam,c=>{if(c.x>80)car=c});
assert(car.z>0&&car.x>97);
console.log('Passing, two blocked lanes and queued intersection passed.');

// The same lane must allow an unavoidable bumper contact and a safe yield.
for(const {speed,distance,contact} of [
 {speed:13,distance:4,contact:true},
 {speed:13,distance:25,contact:false},
 {speed:3,distance:4,contact:false}
]){
 const drive=manhattanTraffic(streets.map(r=>({...r,width:7})),()=>.20,()=>({}));
 drive(0,220,0,200,11,{},c=>{car=c});
 car.speed=speed;
 const x=car.x+distance,z=car.z;
 let impactSpeed=0;
 for(let i=1;i<=200;i++){
  drive(.02,x,0,z,11+i*.02,{mode:0},c=>{car=c});
  if(x-car.x<3&&x>=car.x&&Math.abs(z-car.z)<1.35){
   impactSpeed=car.speed;
   break;
  }
 }
 if(contact)assert(impactSpeed>8,'Late crossing reaches the bumper with momentum');
 else{
  assert.equal(impactSpeed,0,'Traffic yields when it can stop');
  assert(car.speed<.1,'Car remains stopped for the pedestrian');
 }
}
console.log('Pedestrian yields and unavoidable traffic contact passed.');

const deadEnd=manhattanTraffic([edge(0,0,100,0),edge(100,0,130,0)],()=>.20,()=>({}));
let stoppedCar;
for(let i=0;i<400;i++){
 deadEnd(.05,0,0,220,i*.05,null,c=>{stoppedCar??=c},()=>true);
}
assert(stoppedCar.wait>3,'Car reaches the dead end and waits');
let drawn=false;
deadEnd(.05,0,0,220,20,null,c=>{drawn||=c===stoppedCar},()=>true);
assert(drawn,'Car remains visible after the dead-end timeout');
drawn=false;
deadEnd(.05,0,0,220,20.05,null,c=>{drawn||=c===stoppedCar},()=>false);
assert(!drawn,'Car is recycled once the camera looks away');
console.log('Visible dead-end traffic is retained until the camera looks away.');

const THREE=require('../game/three.min.js');
const ground=vm.createContext({
 THREE,window:{},pedestrianYieldSpeed:4,hudsonTunnels:[],realNY:false,upland:()=>0,highwayTrafficRoutes:()=>[],
 document:{createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}})})},
 wreckYard:()=>({active:[],update(){}}),medicalResponse:()=>({update(){}})
});
for(const script of ['leisure','ground'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../game',script+'.js'),'utf8'),ground);
const scene=new THREE.Scene();
const life=ground.window.createLife(scene,[edge(0,0,100,0)],[],[],{venues:[],ground:()=>0,obstacle:()=>0});
const camera=new THREE.PerspectiveCamera(60,1,.1,1000);
camera.position.set(115,2,0);camera.lookAt(80,1,0);
const update=(dt,t)=>life(dt,t,115,0,undefined,camera);
update(0,0);
const walker=life.footTargets.find(a=>a.ped.dir===1).ped;
const turn=(100-walker.u)/walker.speed;
update(.05,turn-.025);
const before=life.footTargets.find(a=>a.ped===walker);
update(.05,turn+.025);
const after=life.footTargets.find(a=>a.ped===walker);
assert(before&&after&&before.fx===1&&after.fx===-1&&Math.abs(after.x-before.x)<.1);

const regionalCar=[...life.targets.values()].flat().find(a=>a.car.body?.lane.sign===1).car;
regionalCar.u=99.9;
update(.05,0);
assert(regionalCar.u>99.9,'Car waits at the visible route end');
camera.lookAt(140,2,0);
update(.05,.05);
assert(regionalCar.u<1,'Car wraps once the camera looks away');
console.log('Pedestrians reverse at route ends and regional cars wrap off screen.');

const closeBatches=scene.children.filter(o=>o.name==='Pedestrians');
const distantBatches=scene.children.filter(o=>o.name==='Distant pedestrians');
assert.equal(distantBatches.length,12);
for(const [i,batch] of distantBatches.entries()){
 assert(batch.geometry.index.count<closeBatches[i].geometry.index.count/4,
  'Distant pedestrians use less than a quarter of the close-up triangles');
}
const nearActors=life.footTargets.map(a=>a.ped);
life(0,.05,225,0,undefined,camera);
assert(life.footTargets.some(a=>nearActors.includes(a.ped)&&a.ped.outfit!==undefined),
 'Moving away retains pedestrian identities within the extended range');
assert(distantBatches.some(batch=>batch.count>0),'Extended-range walkers submit the lighter meshes');
assert(closeBatches.every(batch=>batch.count===0),'No close-up walkers are submitted beyond 125 metres');
console.log('Extended-range pedestrians retain their identities and use lighter animated meshes.');

const clearLife=ground.window.createLife(new THREE.Scene(),[edge(0,0,100,0)],[],[],{venues:[],ground:()=>0,obstacle:()=>0});
const observer={x:50,y:0,z:0,mode:0,yaw:0};
clearLife(0,0,observer.x,observer.z,observer,camera);
const approaching=clearLife.footTargets.find(a=>a.fx===1&&a.x<85);
assert(approaching,'A walker is approaching from the left');
const blocker={x:approaching.x+4,y:approaching.y,z:approaching.z,yaw:Math.PI/4};
observer.responder=blocker;
const walkerAt=()=>clearLife.footTargets.find(a=>a.ped===approaching.ped);
for(let i=1;i<=180;i++){
 clearLife(1/30,i/30,observer.x,observer.z,observer,camera);
 const a=walkerAt(),dx=a.x-blocker.x,dz=a.z-blocker.z;
 assert(Math.abs((dx+dz)*Math.SQRT1_2)>=1.39||Math.abs((dx-dz)*Math.SQRT1_2)>=2.74,
  'Walker stays outside the rotated car footprint');
}
assert(walkerAt().x<blocker.x,'Walker waits for the car to clear');
observer.responder=null;
for(let i=181;i<=240;i++)clearLife(1/30,i/30,observer.x,observer.z,observer,camera);
assert(walkerAt().x>blocker.x,'Walker resumes once the car clears');
console.log('Pedestrians wait outside an occupied path and resume when the vehicle clears.');
