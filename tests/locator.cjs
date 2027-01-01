const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/../game/'+name+'.js','utf8');
const src=read('living'),game=read('game');
const ctx=vm.createContext({PI:Math.PI,mix:(a,b,t)=>a+(b-a)*t,clamp:(x,l,h)=>Math.min(h,Math.max(l,x)),upland:()=>0,manhattanData:{names:['Test Street']},
 multiplayer:{},distance:a=>Math.hypot(a.x-ctx.p.x,a.z-ctx.p.z),garageCars:[{name:'Comet GT'}],job:null,tow:null,trip:null,target:null,menu:'',say(){},notices:[],notifyPlayer:m=>ctx.notices.push(m),
 pole:{},pin:{position:{set(){}}},route:{classList:{toggle(){}}},p:{x:0,y:0,z:0,yaw:0,view:0,mode:0,health:100,grounded:true},
 city:{real:true,ground:()=>0,streets:[{x1:0,z1:0,x2:200,z2:0,len:200,dx:200,dz:0,width:9,kind:1,name:0,dir:1}]}});
vm.runInContext(read('navigation'),ctx);
const section=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
vm.runInContext(section(' const directions=navigatorFor',' function transport(')+section(' function navigate(dt',' function barText(')+
 'const world={findCar};'+game.slice(game.indexOf(' let parkedCar=null'),game.indexOf('  if(!enter&&(!p.grounded'))+'}'+
 game.slice(game.indexOf(' function mode(n,force'),game.indexOf('  if(!p.health||p.crashed)return;',game.indexOf(' function mode(n,force')))+'}',ctx);
for(const lifeMode of [true,false]){
 Object.assign(ctx.p,{lifeMode,x:100,mode:0});
 ctx.notices.length=0;
 vm.runInContext('parkedCar=p.parkedVehicle=null;mode(1)',ctx);
 assert.equal(ctx.p.mode,0);
 assert.equal(ctx.p.x,100);
 assert.deepEqual(ctx.notices,['No parked vehicle']);
 vm.runInContext("parkedCar=p.parkedVehicle={x:5,y:0,z:0};target={x:190,z:0,name:'Previous'};mode(1)",ctx);
 assert.equal(ctx.pole.visible,false);
 assert(ctx.p.navigation&&ctx.p.destination.name==='Parked Comet GT');
 assert(ctx.p.navigation.remaining>90&&ctx.p.mode===0&&!ctx.route.hidden);
 ctx.mode(1);assert.equal(ctx.pole.visible,true);assert.equal(ctx.p.destination.name,'Previous');
 assert(ctx.p.navigation&&!ctx.p.navigation.direct);
 assert.match(ctx.route.textContent,/Continue on Test Street/);
 ctx.mode(1);ctx.p.x=8;ctx.navigate(.016,2);assert.equal(ctx.p.destination.name,'Parked Comet GT');
 ctx.p.parkedVehicle=null;ctx.navigate(.016,3);assert.equal(ctx.p.destination.name,'Previous');
}
console.log('Drive key while away routes to parked car in both modes, toggles GPS without clearing on approach, and never spawns a car when none is parked.');
