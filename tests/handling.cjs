const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/../game/'+name+'.js','utf8');
const ctx=vm.createContext({});
vm.runInContext(read('leisure').match(/const garageCars=\[[\s\S]*?\];/)[0]+read('physics'),ctx);
function run(style,hz=120){
 const p={x:0,y:0,z:0,mode:1,yaw:0,carStyle:style};
 const physics=ctx.createPhysics({real:true,ground:()=>0,obstacle:()=>-4,highway:()=>null,crossing:()=>null,closest:()=>({d:0,r:{width:8}})},p,{});
 function step(seconds,dir=1,turn=0,brake=false,boost=false){
  for(let i=0;i<Math.round(seconds*hz);i++)physics.step(1/hz,{dir,turn,brake,boost});
  return p.speed;
 }
 const initial=step(.1),half=step(.4),cruise=step(1.5);
 step(.1,1,1);
 const tap=p.yaw*180/Math.PI;
 step(.6,1,0);const centered=p.steer;
 const fast=step(.4,1,-1);assert(p.yaw<0);
 assert(step(.1,1,0,true)<fast);
 step(4,0,0,true);assert(Math.abs(p.speed)<.01);
 assert(step(.5,-1)<0);
 physics.reset();assert.equal(p.throttle,0);
 p.disabled=true;assert.equal(step(.5),0);
 return {initial,half,cruise,tap,centered};
}
const baseline=run(0);
console.log(baseline);
if(process.env.COMPARE)process.exit();
for(let i=0;i<10;i++){
 const a=run(i),b=run(i,240);
 assert(a.initial<a.half*.14);
 assert(a.tap<1.4&&a.tap>0&&a.centered<.005);
 assert(Math.abs(a.cruise-b.cruise)<.1&&Math.abs(a.tap-b.tap)<.1);
}
console.log('All ten cars passed launch, steering, brake, reverse and step size checks.');
// Replay repeated lane changes, a sustained bend, a stop, and reverse parking
// on an open test surface. Analog inputs use partial stick travel.
function course(style,hz,weather,analog){
 const p={x:0,y:0,z:0,mode:1,yaw:0,carStyle:style,weather};
 const physics=ctx.createPhysics({real:true,ground:()=>0,obstacle:()=>-4,highway:()=>null,crossing:()=>null,closest:()=>({d:0,r:{width:8}})},p,{});
 let path=0,peak=0;
 function step(seconds,dir,turn=0,brake=false){
  for(let i=0;i<Math.round(seconds*hz);i++){
   physics.step(1/hz,{dir,turn,brake,boost:false});
   path+=Math.hypot(p.vx,p.vz)/hz;
   peak=Math.max(peak,p.slip);
  }
 }
 step(4,1);
 for(let j=0;j<12;j++){
  const sign=j%2?1:-1;
  step(analog?.4:.2,0,sign*(analog?.55:1));
  step(analog?.4:.2,0,-sign*(analog?.55:1));
  step(2,1);
 }
 step(.8,0,analog?.8:1);
 const at=path;
 step(5,0,0,true);
 assert(Math.abs(p.speed)<.01);
 const stopping=path-at;
 step(1,-1,analog?-.5:-1);
 assert(p.speed<0);
 step(1,0,0,true);
 assert(Math.abs(p.speed)<.01&&path>1000);
 return {path,stopping,peak};
}
for(let i=0;i<10;i++)for(const analog of [false,true]){
 const dry=course(i,120,'Clear',analog),wet=course(i,120,'Rain',analog);
 const fine=course(i,240,'Rain',analog);
 if(i===0)console.log(analog?'Stick':'Keyboard',{dry,wet,fine});
 assert(wet.stopping>dry.stopping);
 assert(Math.abs(wet.path-fine.path)<wet.path*.02);
}
console.log('Wet and dry long drives passed');
function puncture(mask){
 const p={x:0,y:0,z:0,mode:1,yaw:0,carStyle:0,flatTires:true,tireMask:mask};
 const physics=ctx.createPhysics({real:true,ground:()=>0,obstacle:()=>-4,highway:()=>null,crossing:()=>null,closest:()=>({d:0,r:{width:8}})},p,{});
 for(let i=0;i<240;i++)physics.step(1/120,{dir:1,turn:0,brake:false,boost:false});
 return p;
}
const left=puncture(1),right=puncture(2),rear=puncture(8),both=puncture(3);
assert(left.x<0&&Math.abs(left.x+right.x)<.001&&rear.x>0&&rear.x<right.x);
assert(Math.abs(both.x)<.01&&both.speed<right.speed);
console.log('Personal car puncture direction, axle and drag checks passed');

function railImpact(height){
 const p={x:48,y:0,z:8,mode:1,yaw:0,carStyle:0};
 const rail={x:20,z:0,w:.2,d:30,u:0,v:1,h:1.15,base:-.12,rail:true};
 const impacts=[];
 const physics=ctx.createPhysics({
  real:true,ground:()=>0,obstacle:()=>-4,highway:()=>null,crossing:()=>null,rails:[rail],
  closest:()=>({d:0,r:{width:8}})
 },p,{}, {impact:hit=>impacts.push(hit)});
 Object.assign(p,{y:height,vz:-18,vy:height?3:0,speed:18,grounded:height===0});
 for(let i=0;i<48;i++)physics.step(1/120);
 return {p,impacts};
}
const low=railImpact(.1),high=railImpact(3);
assert(low.p.z>2.49&&low.impacts.length===1,'Airborne car at bumper height hits the rotated rail across the grid boundary');
assert(high.p.z<1&&high.impacts.length===0,'Airborne car clears the rail above its height');
assert.equal(low.impacts[0].impactSpeed,18,'Crash audio receives the closing speed before the bounce');
console.log('Rotated rail contact and airborne clearance passed.');

function damagedDrive(side,front){
 const wall={x:side*1.73,z:0,w:1,d:.2,h:2};
 const p={x:0,y:0,z:front?8:-8,mode:1,yaw:0,carStyle:0};
 const physics=ctx.createPhysics({
  real:true,ground:()=>0,obstacle:()=>-4,highway:()=>null,crossing:()=>null,colliders:[wall],
  closest:()=>({d:0,r:{width:8}})
 },p,{});
 const speed=front?22:-22;
 Object.assign(p,{vz:-speed,speed});
 for(let i=0;i<80&&!p.crashDamage;i++)physics.step(1/120);
 assert(p.crashDamage&&p.damage>0);
 const damage=p.damage,condition=p.crashDamage;
 Object.assign(p,{x:10,z:10,yaw:0});
 physics.reset();
 assert.equal(p.crashDamage,null);
 Object.assign(p,{damage,crashDamage:condition});
 for(let i=0;i<270;i++)physics.step(1/120,{dir:1});
 return p;
}
const nose=damagedDrive(1,true),mirror=damagedDrive(-1,true),tail=damagedDrive(1,false);
assert(nose.crashDamage.engine>.25&&tail.crashDamage.engine===0&&nose.speed<tail.speed);
assert(nose.crashDamage.fr>nose.crashDamage.fl&&nose.x>10&&mirror.x<10);
console.log('Front impacts reduce power, and left and right corner damage pull the steering in opposite directions.');

function propImpact(speed,width){
 const p={x:0,y:0,z:4,mode:1,yaw:0};
 let hits=0;
 const physics=ctx.createPhysics({
  real:true,ground:()=>0,obstacle:()=>-4,highway:()=>null,crossing:()=>null,
  props:[{x:0,z:0,w:width,d:.4,h:1}],closest:()=>({d:0,r:{width:8}})
 },p,{}, {impact:()=>hits++});
 Object.assign(p,{vz:-speed,speed});
 for(let i=0;i<50;i++)physics.step(1/120);
 return {damage:p.damage,hits,speed:p.speed};
}
for(const [speed,width] of [[6,2],[13,.4]]){
 const contact=propImpact(speed,width);
 assert.equal(contact.damage,0);
 assert.equal(contact.hits,0);
 assert(contact.speed<speed,'Gentle contacts still slow the vehicle');
}
for(const [speed,width] of [[13,2],[25,.4]]){
 const contact=propImpact(speed,width);
 assert(contact.damage>0&&contact.hits===1);
}
console.log('Vehicle damage requires a harder impact against small props.');

function crashScenario({position,velocity,rails=[],nearby=[]}){
 const p={x:position.x,y:0,z:position.z,mode:1,yaw:0,carStyle:0};
 const hits=[];
 const physics=ctx.createPhysics({
  real:true,ground:()=>0,obstacle:()=>-4,highway:()=>null,crossing:()=>null,rails,
  closest:()=>({d:0,r:{width:8}})
 },p,{nearby},{impact:hit=>hits.push(hit)});
 Object.assign(p,position,velocity);
 for(let i=0;i<30&&!hits.length;i++)physics.step(1/120);
 assert.equal(hits.length,1);
 return {p,hit:hits[0]};
}
const rail={x:0,z:0,w:.16,d:12,h:.52,rail:true};
const scrape=crashScenario({position:{x:1.17,z:0},velocity:{vx:-4,vz:-24,speed:24},rails:[rail]});
assert(scrape.hit.profile.scrape>.2&&scrape.hit.strength===0&&scrape.hit.glassShock===0);
assert(scrape.p.damage<.025&&scrape.p.crashDamage===null&&!scrape.p.flatTires);

const corner=crashScenario({position:{x:1.17,z:0},velocity:{vx:-32,vz:0},rails:[{...rail,z:-1.42,d:.22}]});
assert(corner.p.flatTires&&corner.p.tireMask===1&&corner.p.crashDamage.fl>corner.p.crashDamage.fr);
assert.equal(corner.p.crashDamage.engine,0);

const landing=crashScenario({position:{x:0,y:.15,z:0,grounded:false,roll:.26},velocity:{vy:-23}});
assert(landing.hit.profile.landing&&landing.p.crashDamage.fl>landing.p.crashDamage.fr);
assert.equal(landing.p.crashDamage.engine,0);

const rearEnd=crashScenario({position:{x:0,z:4.7},velocity:{vz:-24,speed:24},nearby:[{x:0,y:0,z:0,yaw:0}]});
const headOn=crashScenario({position:{x:0,z:4.7},velocity:{vz:-24,speed:24},nearby:[{x:0,y:0,z:0,yaw:Math.PI,vz:9}]});
assert(rearEnd.hit.targetPoint.z>2&&headOn.hit.targetPoint.z>2);
assert(headOn.hit.strength>rearEnd.hit.strength,'Oncoming traffic increases relative impact speed');
console.log('Glancing scrapes, corner punctures, uneven landings and traffic contact points passed.');
