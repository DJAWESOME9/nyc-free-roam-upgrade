module.exports=async(page,assert)=>{
 const reload=async()=>{
  await page.reload();
  await page.waitForFunction(()=>window.test&&document.querySelector('#startup').hidden);
 };
 const jobState=()=>page.evaluate(()=>{
  const {world:w,p}=test,j=w.job;
  return {stage:j.stage,stop:j.stop,step:j.step,x:p.x,z:p.z,mode:p.mode};
 });
 await page.evaluate(()=>{
  const {world:w,p,restart,render}=test,site=w.workplaces.get('Taxi')[0];
  Object.assign(p,{x:site.x,y:site.y,z:site.z,mode:0});
  restart();w.clockIn('Taxi',site);
  const b=w.job.bay;
  Object.assign(p,{x:b.x,y:b.y,z:b.z,grounded:true});
  w.job.control.enterCar();
  const stop=w.job.stop;
  Object.assign(p,{x:stop.x,y:stop.y,z:stop.z});
  render(.03);
  w.job.control.choose();
  render(.09);
 });
 const job=await jobState();
 assert.equal(job.stage,1);
 await reload();
 assert.deepEqual(await jobState(),job);
 assert(await page.evaluate(()=>test.world.job.control.snapshot().working));
 await page.evaluate(()=>{
  const {world:w,p,doors,render}=test;
  w.endJob();
  test.mode(0,true);
  const site=doors.find(a=>a.kind==='Bank');
  Object.assign(p,{x:site.x,y:site.y,z:site.z});
  w.open('Gear');document.querySelector('[data-gear="2"]').click();w.close();
  w.enter(site);
  const room=w.room,c=room.store.clerk.position;
  if(!room.go({level:0,x:c.x-.66,z:c.z+3,yaw:0,pitch:0}))throw Error('Unwalkable bank position');
  if(!p.weaponDrawn)w.key('KeyZ');
  for(let i=0;i<160;i++)render(1/30);
 });
 const heistState=()=>page.evaluate(()=>{
  const w=test.world,h=w.heists.run;
  return {phase:h.phase,value:h.value,used:h.used,time:h.time,room:w.indoorPosition()};
 });
 const heist=await heistState();
 assert.equal(heist.phase,'collect');
 assert(heist.value>0);
 await reload();
 assert.deepEqual(await heistState(),heist);
 await page.evaluate(()=>{
  const {world:w}=test,h=w.heists.run;
  w.room.go({level:0,x:0,z:h.store.exit.z,yaw:Math.PI,pitch:0});
  w.key('KeyE');
 });
 const getaway=await heistState();
 assert.equal(getaway.phase,'escape');
 await reload();
 assert.deepEqual(await heistState(),getaway);
 assert.equal(await page.evaluate(()=>test.p.police),true);
 console.log('Taxi objective, bank loot and getaway restored after reload');
};
