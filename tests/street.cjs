module.exports=async(page,assert)=>{
 const key=k=>page.keyboard.press(k);
 const tick=secs=>page.evaluate(s=>{for(let i=0;i<30*s;i++)test.render(1/30)},secs);
 await key('m');await key('1');await tick(1.3);
 const actions=await page.evaluate(()=>{
  const {life,p,scene,render}=test;
  const target=Array.from(life.targets.values()).flat().find(a=>a.car.kind!==3&&a.car.speed>6&&a.car.e&&a.car.e.r.len-a.car.u>25);
  const car=target.car;
  function hit(x,y,z){
   const a=target.yaw,c=Math.cos(a),s=Math.sin(a);
   life.missileHit({x:target.x+x*c-z*s,y:target.y-.88+y,z:target.z+x*s+z*c},test.t,true,true,24);
   return life.lastHit;
  }
  const glass=hit(.76,1.2,.4),body=hit(.82,.72,.35),motor=hit(0,.65,-2),wheel=hit(.92,.33,-1.42);
  const speed=car.speed;
  for(let j=0;j<66;j++)render(1/30);
  return {glass,body,motor,wheel,speed,after:car.speed,drift:car.drift,marks:scene.getObjectByName('Vehicle damage').count,flat:car.damageParts?.flat};
 });
 console.log('Parts',actions);
 assert(actions.flat&&actions.after<.1&&actions.drift>.15&&actions.marks>0&&actions.glass==='Glass shattered');
 await page.keyboard.down('Control');await page.keyboard.down('w');await tick(.55);
 const duck=await page.evaluate(()=>[test.p.crouch,test.p.speed,test.models[0].sockets.hips.position.y]);
 console.log('Crouch',duck);assert(duck[0]>.98&&duck[1]>1&&duck[1]<1.5&&duck[2]<.59);
 await page.keyboard.up('w');await page.keyboard.up('Control');await tick(.6);
 assert(await page.evaluate(()=>test.p.crouch>.98));
 await key('Control');await tick(.5);assert(await page.evaluate(()=>test.p.crouch<.02));
 const crowd=await page.evaluate(()=>{
  const {p,life,render,pursuit}=test;
  const targets=life.footTargets.filter(o=>o.ped.speed&&Math.hypot(o.x-p.x,o.z-p.z)<40);
  const orig=Math.random;
  try{
   let k=0;Math.random=()=>++k%4===3?.95:.05;
   for(const a of targets){
    a.ped.panic=null;
    const d=Math.hypot(p.x-a.x,p.z-a.z);
    a.fx=(p.x-a.x)/d;a.fz=(p.z-a.z)/d;
   }
   p.reportCrime(20);
  }finally{Math.random=orig}
  for(let j=0;j<34;j++)render(1/30);
  const seen=targets.filter(a=>a.ped.panic);
  return [seen.length,seen.filter(a=>!a.ped.panic.run).length,seen.filter(a=>Math.hypot(a.x-a.ped.panic.x,a.z-a.ped.panic.z)>1).length];
 });
 console.log('Witnesses, frozen, fleeing',crowd);
 const police=await page.evaluate(()=>{
  const {p,life,pursuit}=test;
  const results=[];let now=test.t;
  const detain=p.detain;p.detain=()=>{};
  for(const [mode,score] of [[1,110],[0,15],[0,48],[0,255]]){
   pursuit.enable(true);Object.assign(p,{mode,weaponDrawn:false,health:100,grounded:true,vx:0,vz:0,speed:0});
   life.patrols.length=0;life.footTargets.length=0;life.nearby.length=0;
   life.footTargets.push({x:p.x+2,y:p.y,z:p.z,fx:-1,fz:0,ped:{}});
   p.reportCrime(score);
   let min=Infinity,out=false,attack='',shots=0;
   for(let i=0;i<510;i++){
    life.nearby.length=0;
    pursuit.update(1/30,now+=1/30);
    const c=p.responder;if(!c)continue;
    min=Math.min(min,Math.hypot(c.x-p.x,c.z-p.z));
    const o=c.driver;
    if(o?.phase==='run')out=true;
    if(o?.shotAt===now&&!o.tasing)shots++;
    if(p.restrained){attack=p.restrained;break}
   }
   results.push({mode,score,min,out,attack,shots,wanted:p.wanted});
  }
  p.detain=detain;pursuit.enable(false);p.mode=0;p.health=100;return results;
 });
 console.log('Response',police);
 await page.evaluate(()=>test.world.open('Gear'));await page.locator('[data-gear="8"]').click();await key('Escape');await tick(1);
 await page.mouse.down();await page.mouse.up();await tick(.12);
 const locate=()=>page.evaluate(()=>{const m=test.scene.getObjectByName('Thrown grenade');return m?[m.visible,m.position.y,test.t]:null});
 const before=await locate();await tick(.4);const early=await locate();await key('t');await tick(1.8);const late=await locate();await tick(.9);const after=await locate();
 console.log('Throw',before,early,late,after);assert(before&&!before[0]&&early[0]&&early[1]>1&&late[0]&&!after);
 await page.evaluate(()=>test.world.open('Gear'));await page.locator('[data-gear="2"]').click();await key('Escape');await tick(.8);
 const parked=await page.evaluate(()=>{
  const {parked:a,p,render,world}=test;
  const c=Math.cos(a.yaw),s=Math.sin(a.yaw);
  const x=a.x-.96*c+1.43*s,z=a.z-.96*s-1.43*c;
  Object.assign(p,{x:x-3*c,z:z-3*s,yaw:a.yaw+Math.PI/2,view:a.yaw+Math.PI/2,pitch:Math.atan2(1.65-.34,3),orbit:0,close:true,vx:0,vz:0});
  for(let i=0;i<10;i++)render(1/30);
  world.key('KeyG');render(.04);test.keys.delete('KeyG');render(.04);
  const cross=document.querySelector('#crosshair');
  return [a.flatTires,a.damage,a.tireMask,cross.dataset.hit,getComputedStyle(cross,'::before').content];
 });
 console.log('Parked tire',parked);assert(parked[0]&&parked[1]<1&&parked[2]===1&&parked[3]==='1');
 assert(!/hit|tire|puncture|glass|body|engine/i.test(parked[4]));
 await key('2');await tick(1.3);
 assert(await page.evaluate(()=>test.p.mode===1&&test.p.flatTires&&test.p.tireMask===1));
 const reaction=await page.evaluate(()=>{
  const {p,world,life,sight,camera,t}=test;
  const ped={sz:1,speed:1};
  const target=camera.position.clone().addScaledVector(sight.ray(camera),camera.position.distanceTo(new THREE.Vector3(p.x,p.y,p.z))+5);
  life.footTargets.length=0;life.footTargets.push({ped,x:target.x,z:target.z,y:target.y-.43});
  world.key('KeyG');world.update(.06,t);test.keys.delete('KeyG');
  const graze=!!(ped.panic?.limp&&!ped.impact);
  world.key('KeyG');world.update(.06,t+.45);test.keys.delete('KeyG');
  return [graze,ped.impact?.down];
 });
 console.log('First graze and second impact',reaction);assert.deepEqual(reaction,[true,true]);
 assert(crowd[1]&&crowd[2]);
 assert(police.every(r=>r.min>=5.5)&&police[1].attack==='Tackled'&&police[2].attack==='Stunned'&&police[3].shots);
};
