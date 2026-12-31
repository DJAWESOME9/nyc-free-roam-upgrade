const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const T=require('../game/three.min.js');
const ctx=vm.createContext({T,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),mix:(a,b,t)=>a+(b-a)*t,
 navigationNetwork:()=>dest=>()=>[{x:0,z:0,y:0},{x:0,z:-120,y:0},dest]});
vm.runInContext(fs.readFileSync(__dirname+'/../game/towing.js','utf8'),ctx);
for(const width of [2.5,6]){
 const city={ground:()=>0,obstacle:(x,z,r)=>Math.abs(x)+r>width&&(x<0||Math.abs(z)>2.5)?10:-4};
 const shop={x:200,y:0,z:-120};
 const scene=new T.Scene(),p={x:9,y:0,z:0,yaw:1.32,zoom:1};
 const quote=ctx.towQuote(city,p,[shop]);assert(quote.winch);
 let tow=ctx.towService(scene,city,p,quote),checks=new Set();
 for(let i=0;i<3000;i++){
  const phase=tow.phase;
  const done=tow.update(.025,false);
  if(['Dispatch','Backing up','Winching'].includes(phase))assert(Math.abs(tow.truck.position.x)+1.45<=width);
  if(tow.phase===phase&&!checks.has(phase)){
   const pose=()=>[p.x,p.z,p.y,p.tilt,p.yaw,...tow.truck.position.toArray()];
   const old=pose(),saved=JSON.parse(JSON.stringify(tow.snapshot()));tow.dispose();
   tow=ctx.towService(scene,city,p,quote,saved);assert.deepEqual(pose(),old);checks.add(phase);
  }
  if(done)break;
 }
 assert.equal(checks.size,6);assert.equal(p.x,shop.x);assert.equal(p.z,shop.z);assert(p.grounded);
 tow.dispose();assert(!scene.children.length);
}
console.log('Narrow and wide pickup, winching, six-stage resume and unloading passed.');
const shop={x:200,y:0,z:-120},p={x:11,y:0,z:0,yaw:0};
const city={ground:()=>0,obstacle:(x,z,r)=>Math.hypot(x-5,z)<r+1?12:-4};
for(const workRig of [null,'tow','bus']){
 const q=ctx.towQuote(city,{...p,workRig},[shop]);
 assert(q?.winch&&q.points[1].z<0);
 assert.equal(q.points[1].x,0);
 console.log('Clear pickup along road',workRig,q.points[1].z);
}
city.obstacle=(x,z,r)=>Math.abs(x-5)<r?10:-4;
assert.equal(ctx.towQuote(city,p,[shop]),undefined);
console.log('No quote through a solid wall');
for(const ped of [true,false]){
 const actor={x:0,y:.8,z:-40,yaw:Math.PI/2,...(ped?{ped:{}}:{car:{},vx:3})};
 const life={targets:new Map([[1,ped?[]:[actor]]]),footTargets:ped?[actor]:[],nearby:[],wrecks:{active:[]},towTime:0};
 const q={shop:{x:0,y:0,z:-120},points:[new T.Vector3(),new T.Vector3(0,0,-120)],winch:false};
 const tow=ctx.towService(new T.Scene(),{ground:()=>0,obstacle:()=>-4},{x:0,y:0,z:0,yaw:0},q,{phase:'Transport',travel:1,speed:14,startYaw:0},life);
 for(let i=0;i<60;i++)tow.update(.05,true);
 assert.equal(tow.waiting,ped?'pedestrian':'traffic');
 assert(tow.truck.position.z>-37);
 if(ped)assert(actor.ped.panic);
 actor.y=7;
 for(let i=0;i<110;i++)tow.update(.05,true);
 assert.equal(tow.phase,'Unloading');tow.dispose();
}
console.log('Tow stops for pedestrians and crossing cars at 4x, resumes under bridge');
{
 const actor={x:1.6,y:.8,z:0,ped:{panic:{until:1}}};
 const life={targets:new Map(),footTargets:[actor],nearby:[],wrecks:{active:[]},towTime:2};
 const q={shop:{x:0,y:0,z:-120},points:[new T.Vector3(),new T.Vector3(0,0,-120)],winch:false};
 const city={ground:()=>0,obstacle:()=>-4};
 const tow=ctx.towService(new T.Scene(),city,{x:0,y:0,z:0,yaw:0},q,{phase:'Transport',travel:1,speed:14,startYaw:0},life);
 actor.z=tow.truck.position.z-2.7;
 const before=tow.truck.position.z;
 tow.update(.05,true);
 assert.equal(tow.waiting,'pedestrian','Tow brakes even when the pedestrian is already alongside its front corner');
 assert.equal(tow.truck.position.z,before);
 assert.equal(actor.ped.panic.start,2,'A pedestrian still in the road can react again after panic expires');
 tow.dispose();
}
for(const narrow of [false,true]){
 const actor={x:0,y:.8,z:-40,yaw:Math.PI/2,car:{disabled:true}};
 const life={targets:new Map([[1,[actor]]]),footTargets:[],nearby:[],wrecks:{active:[]},towTime:0};
 const q={shop:{x:0,y:0,z:-120},points:[new T.Vector3(),new T.Vector3(0,0,-120)],winch:false};
 const p={x:0,y:0,z:0,yaw:0};
 const city={ground:()=>0,obstacle:(x,z,r)=>narrow&&Math.abs(x)+r>2?10:-4};
 const scene=new T.Scene();
 let tow=ctx.towService(scene,city,p,q,{phase:'Transport',travel:1,speed:14,startYaw:0},life);
 let done=false,resumed=false,startedMoving=false;
 for(let i=0;i<800&&!done;i++){
  done=tow.update(.05,false);
  if(tow.snapshot().pass&&p.speed>5)startedMoving=true;
  for(const [v,yaw,half,width] of [[tow.truck.position,-tow.truck.rotation.y,3.16,1.24],[p,p.yaw,2.5,1.08]]){
   const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));
   assert(Math.abs(v.x)>2.55+half*s+width*c||Math.abs(v.z-actor.z)>1.13+half*c+width*s,
    'Tow and load clear the stopped car');
  }
  if(!resumed&&Math.abs(tow.truck.position.x)>1){
   const saved=JSON.parse(JSON.stringify(tow.snapshot())),pose=tow.truck.position.toArray();
   tow.dispose();
   tow=ctx.towService(scene,city,p,q,saved,life);
   assert.deepEqual(tow.truck.position.toArray(),pose);
   resumed=true;
  }
 }
 if(narrow){
  assert(!done&&tow.waiting==='traffic');
  actor.y=7;
  for(let i=0;i<400&&!done;i++)done=tow.update(.05,false);
 }else assert(resumed&&startedMoving);
 assert(done);
 tow.dispose();
}
console.log('Tow passes and resumes on a wide road, waits and resumes on a blocked narrow road');
{
 // A one-lane street with a stopped car: the driver behind goes around it.
 const c2=vm.createContext({T,PI:Math.PI,clamp:ctx.clamp,mix:ctx.mix,vehicleDamage:{step(){}}});
 vm.runInContext(fs.readFileSync(__dirname+'/../game/traffic.js','utf8'),c2);
 const street={x1:0,z1:0,x2:400,z2:0,dx:400,dz:0,len:400,kind:1,dir:1,name:1};
 const next={...street,x1:400,x2:800};
 for(const width of [6,7.2])for(const player of [{mode:1,speed:0},{mode:0,speed:0,parkedVehicle:{x:200,y:0,z:0}}]){
  const made=[];
  const run=c2.manhattanTraffic([{...street,width},{...next,width}],()=>.3,()=>{const car={};made.push(car);return car});
  run(.05,420,0,0,1,player,()=>{});
  const car=made[0];assert(car,'a car spawned');car.u=180;car.x=180;car.speed=0;
  let passed=false;
  for(let i=0;i<600&&!passed;i++){run(.05,200,0,0,1,player,()=>{});passed=car.x>212||car.e.x>=400}
  assert.equal(passed,width===7.2,'traffic passes only when the street has room');
  assert(Math.abs(car.offset)<=width/2-1.1,'traffic stays inside the street');
 }
 console.log('Traffic passes a stopped car when there is room and waits on a narrow street.');
}
for(const sign of [-1,1]){
 const lane=2.1,edge={lane};
 ctx.navigationNetwork=()=>dest=>()=>[{x:0,y:0,z:0,e:edge},{...dest,e:edge}];
 const city={ground:()=>0,obstacle:()=>-4};
 const p={x:0,y:0,z:0,yaw:sign>0?0:Math.PI,zoom:1};
 const shop={x:0,y:0,z:-sign*120};
 const quote=ctx.towQuote(city,p,[shop]);
 const tow=ctx.towService(new T.Scene(),city,p,quote);
 for(let i=0;i<500&&-sign*tow.truck.position.z<55;i++)tow.update(.05,true);
 assert.equal(tow.phase,'Transport');
 assert(Math.abs(tow.truck.position.x-sign*lane)<.01,'Tow follows the right lane in either direction');
 tow.dispose();
}
console.log('Tow transport follows the right lane in both directions');

{
 const city={ground:()=>0,obstacle:()=>-4};
 const near={x:0,y:0,z:-100},direct={x:0,y:0,z:-800};
 ctx.navigationNetwork=()=>dest=>()=>dest===near?
  [{x:0,y:0,z:0},{x:0,y:0,z:600},{x:150,y:0,z:600},{x:150,y:0,z:-100},dest]:
  [{x:0,y:0,z:0},dest];
 const p={x:0,y:0,z:0,yaw:0};
 const quote=ctx.towQuote(city,p,[near,direct]);
 assert.equal(quote.shop,direct,'Choose the shorter driving route');
 const tow=ctx.towService(new T.Scene(),city,p,quote,{phase:'Transport',travel:1});
 for(let i=0;i<100;i++)tow.update(.05,false);
 assert(p.speed>20,'Normal towing exceeds the previous cruising speed on a clear road');
 tow.dispose();
}
console.log('Tow chooses the shorter driving route and cruises faster on clear roads');
