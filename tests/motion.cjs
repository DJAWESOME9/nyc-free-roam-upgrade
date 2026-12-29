module.exports=async(page,assert,tick)=>{
 const key=k=>page.keyboard.press(k);
 if(await page.locator('#tutorialSkip').isVisible())await page.locator('#tutorialSkip').click();
 await key('1');await tick(1.25);
 await key('Control');await tick(.45);
 assert(await page.evaluate(()=>test.p.crouch>.98));
 await key('Control');await tick(.42);
 assert(await page.evaluate(()=>test.p.crouch<.02));
 await key('Space');await tick(.27,'jump54');
 const motion=await page.evaluate(()=>{
  const {models,p,render,city}=test;
  const shadow=models[0].getObjectByName('Foot shadow');
  const samples=[];
  for(let i=0;i<21;i++){
   const v=shadow.getWorldPosition(new THREE.Vector3());
   samples.push([p.clearance,v.y-city.ground(p.x,p.z,p.y),shadow.material.opacity,p.landing]);
   render(1/30);
  }
  return samples;
 });
 console.log('Jump apex, contact, settled',motion[0],motion[10],motion.at(-1));
 assert(motion[0][0]>.55&&motion[0][0]<.66&&motion[0][2]<.5);
 assert(motion.every(v=>v[1]>.01&&v[1]<.045));
 assert(motion.some(v=>v[3]>0)&&motion.at(-1)[0]===0);
 await page.evaluate(()=>test.world.open('Gear'));await page.locator('[data-gear="2"]').click();await key('Escape');await tick(.8);
 const fear=await page.evaluate(()=>{
  const {world,life,p,city,camera}=test;
  camera.position.set(p.x,p.y+1.36,p.z);camera.rotation.set(0,0,0);
  const ped={sz:1},other={sz:1};
  life.footTargets.length=0;
  life.footTargets.push({x:p.x,y:p.y,z:p.z-5,ped,fx:0,fz:1},{x:p.x+2,y:p.y,z:p.z-5,ped:other});
  const original=city.obstacle,car=p.parkedVehicle;
  const mag=world.data.mag[2];
  let t=test.t;
  function advance(){for(let i=0;i<7;i++)world.update(1/30,t+=1/30)}
  city.obstacle=()=>50;advance();const wall=!!ped.panic;
  city.obstacle=()=>-4;
  p.parkedVehicle={x:p.x,y:p.y,z:p.z-2.5,yaw:0};advance();const blocked=!!ped.panic;
  p.parkedVehicle=null;advance();
  city.obstacle=original;p.parkedVehicle=car;
  return [wall,blocked,!!ped.panic?.flinch,!!other.panic,mag===world.data.mag[2],!!ped.impact];
 });
 console.log('Wall, car, flinch, bystander, ammo unchanged, injury',fear);
 assert.deepEqual(fear,[false,false,true,false,true,false]);
 const hit=await page.evaluate(()=>{
  const {p,life,models,keys,render,renderer}=test;
  const original=renderer.render;
  renderer.render=()=>{};
  function step(){life.nearby.length=0;render(1/30)}
  function impact(speed){
   life.nearby.splice(0,life.nearby.length,{x:p.x,y:p.y,z:p.z+2.85,yaw:0,vx:0,vz:-speed});
   render(1/30);
  }
  try{
   const initialHealth=p.health;
   impact(5);
   const light={knockdown:p.knockdown,damage:initialHealth-p.health};
   for(let i=0;i<30;i++)step();
   const before=p.health;
   p.close=true;
   impact(12);
   for(let i=0;i<12;i++)step();
   const down={health:p.health,before,angle:models[0].rotation.x,visible:models[0].visible};
   const position=[p.x,p.z];
   keys.add('KeyW');
   for(let i=0;i<15;i++)step();
   const drift=Math.hypot(p.x-position[0],p.z-position[1]);
   for(let i=0;i<30;i++)step();
   return {light,down,drift,recovered:p.knockdown===0&&Math.abs(models[0].rotation.x)<.01&&Math.abs(p.speed)>1};
  }finally{
   keys.delete('KeyW');renderer.render=original;
  }
 });
 assert.deepEqual(hit.light,{knockdown:0,damage:0});
 assert(hit.down.health<hit.down.before&&hit.down.health>0);
 assert(hit.down.angle>1.4&&hit.down.visible);
 assert(hit.drift<.25);
 assert(hit.recovered);
};
