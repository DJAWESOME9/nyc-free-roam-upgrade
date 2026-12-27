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
