const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const T=require('../game/three.min.js'),clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
const ctx=vm.createContext({T,THREE:T,window:{},clamp,PI:Math.PI,mix:(a,b,f)=>a+(b-a)*f,upland:()=>0,
 document:{createElement(){return {getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},closePath(){},fill(){}})}}},
 cityLabel:()=>{},employers:{},navigationNetwork:()=>dest=>start=>[start,{x:300,y:0,z:0},dest]});
for(const name of ['ground','medical','wrecks'])vm.runInContext(fs.readFileSync(__dirname+'/../game/'+name+'.js','utf8'),ctx);
Object.assign(ctx,ctx.window);
const cruiser=ctx.createCruiser(),other=ctx.createCruiser();
assert.equal(cruiser.lights.length,2);
assert(cruiser.lights.every(l=>l.children.length>=8));
assert.notEqual(cruiser.lights[0],other.lights[0]);
const box=new T.Box3().setFromObject(cruiser.model);
assert(box.min.z< -2.4&&box.max.z>2.2&&box.max.y>1.62);
assert.equal(cruiser.model.children[0].geometry,other.model.children[0].geometry);
console.log('Patrol body, markings, shared geometry and separate flash banks passed');
function setup(){
 const scene=new T.Scene(),city={ground:()=>0,venues:[{kind:'Hospital',x:600,y:0,z:0}]};
 const wrecks=ctx.wreckYard(scene,[]),med=ctx.medicalResponse(scene,city,wrecks);
 const p={x:0,y:0,z:0,reports:0,reportCrime(){this.reports++},reportMurder(){this.reports++}};
 const ped={impact:{x:0,z:0,time:0,vx:0,vz:0,up:1.5,down:true}};
 med.report(ped);let t=0;
 const step=()=>{t+=.05;med.update(.05,t,p)};
 const until=stage=>{while(t<200&&med.phase!==stage)step();assert.equal(med.phase,stage)};
 for(let i=0;i<470;i++)step();
 assert(!p.ambulance);until('Responding');
 const van=scene.getObjectByName('City ambulance'),medic=scene.getObjectByName('City paramedic');
 return {van,medic,med,scene,wrecks,p,step,until,ped,time:()=>t};
}
{
 const {van,med,p,until,step,ped,time}=setup();
 until('Treating');assert(time()>40);
 until('Departing');let previous=van.position.x;
 while(time()<135&&med.phase==='Departing'){
  p.x=van.position.x-10;step();assert(van.visible);
  assert(Math.abs(previous-van.position.x)<1.5);previous=van.position.x;
 }
 assert.equal(med.phase,'At hospital');assert(van.visible&&van.position.x===600&&ped.impact.collected);
 p.x=250;step();assert(!van.visible);
 console.log('Delayed response, 600 m follow, hospital arrival and distant cleanup passed');
}
{
 const {van,med,medic,p,until,step,time,scene}=setup();
 until('Approaching');for(let i=0;i<21;i++)step();
 const aim=medic.position.clone();aim.y+=1;
 assert(med.hit(aim,time(),false,true));assert(medic.visible&&!p.reports);
 assert(med.hit(aim,time(),true,true));assert(!medic.visible&&p.reports===1);
 for(let i=0;i<85;i++)step();
 assert.equal(med.phase,'Departing');assert(van.visible);
 assert(scene.children.some(m=>m.visible&&m.name==='City paramedic'&&m.rotation.x>1.4));
 console.log('Paramedic hit, incident report and persistent fall passed');
}
{
 const {van,med,p,wrecks,time,step}=setup();
 p.x=van.position.x-10;
 const aim=van.position.clone();aim.y+=1.6;
 assert(med.hit(aim,time(),false,true));assert.equal(van.userData.hp,120);
 for(let i=0;i<5;i++)assert.equal(med.hit(aim,time(),true,true,20),'damaged');
 assert.equal(med.hit(aim,time(),true,true,20),'damaged');
 assert(van.visible&&p.reports===6&&!wrecks.active.length);
 for(let i=0;i<95;i++)step();
 assert(van.visible&&!wrecks.active.length);
 for(let i=0;i<110;i++)step();
 assert(van.visible&&med.phase==='Stranded'&&!wrecks.active.length);
 assert.equal(med.hit(van.position.clone().add(new T.Vector3(0,1.6,0)),time(),true,false),true);
 assert(!van.visible&&!p.ambulance);
 assert.equal(wrecks.active.length,1);assert(wrecks.blocks(van.position.clone().add(new T.Vector3(0,1.6,0))));
 console.log('Ambulance structural disable, reporting and missile wreck passed');
}
{
 const van=new T.Group(),a=new T.Vector3(0,0,3.94),b=new T.Vector3(0,0,-11);
 for(const yaw of [0,Math.PI/2,.5]){
  const car={x:0,y:0,z:-6.8,yaw},s=Math.sin(yaw),c=Math.cos(yaw);
  const path=ctx.medicWalk(a,b,van,{parkedVehicle:car});
  for(let i=0;i<=400;i++){
   const {x,z}=path.getPoint(i/400),dz=z-car.z;
   assert(Math.abs(x)>1.7||Math.abs(z)>3.59,'Crossed van');
   assert(Math.abs(x*c+dz*s)>1.58||Math.abs(dz*c-x*s)>3.04,'Crossed parked car');
  }
 }
 console.log('Medic and stretcher routes clear the ambulance and three parked car angles');
}
// Compare the actual grille direction against movement, including diagonals,
// junctions, a sloping road and reuse of the vehicle when it leaves.
for(let i=0;i<8;i++){
 const angle=i*Math.PI/4,x=Math.sin(angle),z=Math.cos(angle);
 const scene=new T.Scene(),hospital={kind:'Hospital',x:180*x+80*z,z:180*z-80*x,y:12};
 const city={ground:()=>0,venues:[hospital]};
 ctx.navigationNetwork=()=>dest=>source=>[source,{x:180*x,z:180*z,y:12},dest];
 const med=ctx.medicalResponse(scene,city,ctx.wreckYard(scene,[])),p={x:0,z:0,y:0};
 med.report({impact:{x:0,z:0,time:0,up:0,vx:0,vz:0}});
 let prev,frames=0,lowest=1;
 for(let j=1;j<2800;j++){
  med.update(.05,j*.05,p);
  const van=scene.getObjectByName('City ambulance');
  if(!van?.visible)continue;
  if(prev){
   const delta=van.position.clone().sub(prev);
   if(delta.length()>.005){
    const nose=new T.Vector3(0,0,-1).applyQuaternion(van.quaternion);
    lowest=Math.min(lowest,nose.dot(delta.normalize()));frames++;
    assert(Math.abs(van.rotation.z)<.001&&Math.abs(van.rotation.x)<.2);
   }
  }
  prev=van.position.clone();
 }
 assert(frames>480&&lowest>.89,'Angle '+i+' worst forward alignment '+lowest+' frames '+frames);
}
console.log('Ambulance faces forward on eight headings, bends, gradients and departure');
{
 const {van,med,p,step,time}=setup();
 p.x=van.position.x;
 const shoot=(x,y,z,apply=true)=>med.hit(van.localToWorld(new T.Vector3(x,y,z)),time(),apply,true,20);
 shoot(1.01,1.8,-2,false);assert(!van.getObjectByName('Impact marks'));
 shoot(1.01,1.8,-2);assert.equal(med.lastHit,'Glass cracked');
 const pane=van.getObjectByName('Cracked glass'),width=pane.scale.x;
 shoot(1.01,1.8,-2);assert(pane.scale.x>width);
 shoot(1.01,1.8,-2);assert.equal(med.lastHit,'Glass shattered');
 shoot(.5,2,2.95);assert.equal(med.lastHit,'Glass cracked');
 shoot(1.1,.4,-2);assert.equal(med.lastHit,'Tire punctured');assert.equal(van.userData.hp,120);
 const origin=van.position.clone();
 for(let i=0;i<45;i++)step();
 const a=van.position.clone();assert(Math.abs(a.z-origin.z)>.25&&a.distanceTo(origin)>10);
 for(let i=0;i<20;i++)step();
 assert(Math.abs(van.position.distanceTo(a)-4.5)<.1);
 shoot(-1.1,.4,1.83);
 for(let i=0;i<40;i++)step();
 assert.equal(med.phase,'Stranded');assert(van.visible&&p.ambulance);
 assert.equal(van.userData.hp,120);
 console.log('EMS glass, single puncture, pull, reduced speed and two-wheel stop passed');
}
{
 const {van,med,p,step,time}=setup();
 p.x=van.position.x;
 for(let i=0;i<5;i++)med.hit(van.localToWorld(new T.Vector3(0,.85,-2.95)),time(),true,true,20);
 assert.equal(med.lastHit,'Engine disabled');
 for(let i=0;i<60;i++)step();
 assert.equal(med.phase,'Stranded');assert(van.visible&&van.userData.hp>0);
 console.log('Ambulance engine failure leaves the van in place');
}
{
 function tire(x,z,speed,wet=false){
  const car={};
  ctx.vehicleDamage.hit(car,null,x,.34,z,20);
  let peak=0,low=0;
  for(let i=0;i<90;i++){
   ctx.vehicleDamage.step(car,1/60,speed,wet);
   peak=Math.max(peak,car.swerve);low=Math.min(low,car.swerve);
  }
  return {peak,low,car};
 }
 const a=tire(.94,-1.42,13),b=tire(-.94,-1.42,13),rear=tire(.94,1.42,13);
 assert(Math.abs(a.car.drift+b.car.drift)<.001);
 assert(a.peak>tire(.94,-1.42,5).peak&&a.peak<tire(.94,-1.42,13,true).peak);
 assert(rear.peak>0&&rear.low<-.02&&a.low===0);
 assert.equal(tire(.94,1.42,0).car.drift,0);
 console.log('Tire direction, speed, wet grip, rear swing and stationary checks passed');
}
