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
 const actor={x:0,y:.8,z:-40,yaw:Math.PI/2,...(ped?{ped:{}}:{car:{}})};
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
