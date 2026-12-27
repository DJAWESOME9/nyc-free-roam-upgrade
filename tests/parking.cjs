module.exports=async(page,assert)=>{
 const key=k=>page.keyboard.press(k);
 const state=()=>page.evaluate(()=>{
  const {p,models}=test;
  return [p.mode,p.grounded,p.destination?.name||'',!!p.navigation,models[1].visible,models[2].visible,p.parkedAircraft?.name||''];
 });
 const tick=(n=1)=>page.evaluate(n=>{while(n--)test.render(1/30)},n);
 const regional=!!process.env.REGIONAL;
 if(regional){
  await key('1');await key('2');assert.equal((await state())[0],2);
  await page.evaluate(()=>{
   const {p}=test,a=airports[0];
   test.aircraft({...a,jetSize:3});
   Object.assign(p,{x:a.x,z:a.z,y:160,yaw:Math.PI/2});test.restart();
  });
  await key('1');assert.equal((await state())[0],2);
  await page.evaluate(()=>{test.p.y=0;test.restart();test.p.speed=18});
  await key('2');assert.equal((await state())[0],2);
  await page.evaluate(()=>{test.p.speed=0});
  await page.evaluate(()=>{test.jet=test.models[2]});
  await key('1');await tick();assert(await page.evaluate(()=>test.jet.visible));console.log('Parked jet',await state());
  assert.equal((await state())[6],'Kestrel');
  await page.evaluate(()=>{test.p.x+=90;test.restart()});
  await key('3');await tick();assert.equal((await state())[2],'Parked Kestrel');
  await page.evaluate(()=>{const {p}=test;p.x=p.parkedAircraft.x;test.restart()});
  await key('e');await tick();assert.equal((await state())[0],2);
  assert.equal(await page.evaluate(()=>test.p.plane.jetSize),3);
  return;
 }
 await page.evaluate(()=>test.world.mark({x:120,z:4700,name:'Previous'}));
 await key('3');await tick();
 await key('1');await key('2');assert.equal((await state())[0],2);
 await key('2');assert.equal((await state())[2],'Previous');
 console.log('Blocked midair',await state());await page.locator('[data-mode="0"]').evaluate(btn=>btn.click());assert.equal((await state())[0],2);
 await page.evaluate(()=>{
  const {p,city}=test;
  const a=city.intersections.find(a=>Math.hypot(p.x-a.x,p.z-a.z)>110&&city.onLand(a.x,a.z)&&city.obstacle(a.x,a.z,7)<0);
  Object.assign(p,{x:a.x,z:a.z,y:0});test.restart();
 });
 console.log('Touchdown',await state());await key('2');await tick();
 console.log('Landed',await state());
 assert.deepEqual(await state(),[0,true,'Parked Comet GT',true,true,true,'helicopter']);
 await page.evaluate(()=>{const {p}=test;p.x=p.parkedVehicle.x+2;p.z=p.parkedVehicle.z;test.restart()});
 await tick();assert.equal((await state())[2],'Parked Comet GT');
 await key('3');await tick();assert.equal((await state())[2],'Parked helicopter');
 await key('2');await tick(35);console.log('Driving to helicopter',await state());
 assert.deepEqual(await state(),[1,true,'Parked helicopter',true,true,true,'helicopter']);
 await key('1');await tick(35);
 await page.evaluate(()=>{const {p}=test;p.x=p.parkedAircraft.x+3;p.z=p.parkedAircraft.z;test.restart()});
 await tick();assert.equal((await state())[2],'Previous');
 await key('3');await tick();console.log('Reboarded',await state());
 assert.deepEqual(await state(),[2,true,'Previous',false,true,true,'']);
 await page.evaluate(()=>{
  const {p,city,world}=test;world.setPlayMode(true);
  const roof=city.colliders.find(b=>b.w>9&&b.d>9&&b.h>10&&city.obstacle(b.x,b.z,1.26)===b.h);
  Object.assign(p,{mode:2,x:roof.x,y:roof.h,z:roof.z,yaw:0});test.restart();
 });
 await key('1');await tick();assert(await page.evaluate(()=>test.p.roofWalk&&test.p.parkedAircraft.roof));
 await page.evaluate(()=>{const {p,city}=test,a=city.start;p.x=a.x;p.z=a.z;test.restart()});
 await key('3');await tick();assert.equal((await state())[2],'Parked helicopter');
 console.log('Life Mode rooftop locator',await state());
};
