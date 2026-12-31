module.exports=async(page,assert)=>{
 const key=k=>page.keyboard.press(k);
 const tick=()=>page.evaluate(()=>test.render(.03));
 const read=()=>page.evaluate(()=>{
  const {p,world,models}=test;
  return {life:p.lifeMode,damage:p.damage,flat:p.flatTires,disabled:p.disabled,shop:world.atShop()?.name,interior:world.inside?.name,cash:world.data.cash,log:models[1].userData.dentsLog.length};
 });
 await page.evaluate(()=>{
  const {world,p,models,render}=test;
  world.setPlayMode(true);
  Object.assign(p,{damage:.56,flatTires:true});
  models[1].userData.damageHit(.3,-2,.56);render(.03);
 });
 const damaged=await read();console.log('Initial',damaged);assert(damaged.life&&damaged.flat&&!damaged.shop);
 await page.reload();await page.waitForFunction(()=>window.test);
 assert.deepEqual(await read(),damaged);
 console.log('Reload preserved damage and tires');
 await key('r');console.log(await page.locator('#phoneBody').innerText());assert.deepEqual(await read(),damaged);
 assert(await page.evaluate(()=>{
  const {p,t,render}=test;
  render(.03);
  return !p.paused&&test.t>t&&!$('phoneShell').hidden&&!document.body.classList.contains('mousePlay');
 }),'The repair menu keeps the simulation running and releases the mouse');
 await page.getByText('Set GPS',{exact:true}).first().click();
 const bay=await page.evaluate(()=>test.p.destination);assert(bay.service);
 await page.evaluate(()=>{test.world.setPlayMode(false);test.world.repair();test.world.setPlayMode(true)});
 assert.deepEqual(await read(),damaged);
 await page.evaluate(()=>test.world.open('Garage'));
 assert.equal(await page.getByText('Instant repair').count(),0);
 await page.locator('[data-car="0"]').click();await tick();assert.deepEqual(await read(),damaged);
 await page.evaluate(a=>{Object.assign(test.p,{x:a.x,z:a.z,y:a.y,grounded:true,speed:5,vx:5});test.world.repair()},bay);
 assert.match(await page.locator('#phoneBody').innerText(),/Stop the car/);await key('Escape');
 await page.evaluate(()=>{Object.assign(test.p,{speed:0,vx:0,vz:0});$('condition').click()});
 console.log('Arrival',await read());
 await page.getByText('Repair bodywork, engine and tires').click();
 const fixed=await read();console.log('Repaired',fixed);
 assert.equal(fixed.damage,0);assert(!fixed.flat&&!fixed.log);assert.equal(fixed.cash,damaged.cash-454);
 await page.evaluate(regional=>{
  const {p,world,city}=test;
  // The Brooklyn Bridge model has navigable water below it. Start on the deck.
  const x=regional?1160:793,z=regional?1224:4516.4,y=city.ground(x,z);
  if(y<0)throw Error('Invalid tow pickup surface');
  Object.assign(p,{x,y,z,grounded:true,speed:0,vx:0,vy:0,vz:0,damage:1,disabled:true});
  world.repair();
 },!!process.env.REGIONAL);
 const dispatch=page.locator('[data-tow]');
 const connect=async()=>page.evaluate(()=>{
  const {p,render,t}=test;
  if(p.paused||!p.callingTow)throw Error('Call paused the game');
  for(let n=0;n<40;n++)render(1/30);
  if(!p.callingTow)throw Error('Call closed '+JSON.stringify([p.y,p.crashed,p.disabled,p.health]));
  if(test.t-t<1.25||p.paused)throw Error('Street simulation stopped during call');
 });
 assert(await dispatch.isDisabled());await connect();
 await page.locator('#roadside .hangup').click();
 assert.equal((await read()).cash,fixed.cash);assert(!await page.evaluate(()=>test.p.callingTow||test.p.towing));
 await key('r');await connect();
 console.log('Quote',await page.locator('#roadside').innerText());
 await page.screenshot({path:'/private/tmp/nyc-phone-test.jpg'});
 const fare=Number((await dispatch.locator('em').innerText()).replace(/[^0-9]/g,''));
 assert(fare>=100);
 await page.evaluate(()=>{const d=test.world.data;d.cash=d.bank=0});
 await dispatch.click();assert(!await page.evaluate(()=>test.p.towing));
 await page.evaluate(cash=>{const d=test.world.data;d.cash=cash;d.bank=8000},fixed.cash);
 await dispatch.click();
 const start=await read();assert(start.disabled&&!start.shop&&start.cash===fixed.cash-fare);
 await key('e');await key('r');await key('1');await key('n');
 const pose=()=>page.evaluate(()=>{
  const {p,world}=test,tow=world.tow;
  return {phase:tow?.phase,x:p.x,z:p.z,truck:tow?.truck.position.toArray(),remaining:tow?.remaining,
   cash:world.data.cash,damage:p.damage,paid:world.data.history.filter(h=>h[0]==='Tow truck').length};
 });
 async function reloadTrip(phase){
  const before=await pose();assert.equal(before.phase,phase);
  await page.reload();await page.waitForFunction(()=>window.test);
  const after=await pose();console.log('Reload',phase,after);
  assert.deepEqual(after,before);
 }
 if(process.env.REGIONAL){
  await page.evaluate(()=>{for(let i=0;i<450;i++)test.world.tow?.waiting?test.render(.05):test.world.towStep(.05)});
  await reloadTrip('Transport');
 }else if(process.env.RESUME){
  for(const phase of ['Dispatch','Hooking up','Transport','Unloading']){
   await page.evaluate(phase=>{
    const {world}=test;
    for(let i=0;i<5000&&world.tow&&world.tow.phase!==phase;i++)world.tow.waiting?test.render(.05):world.towStep(.1);
    for(let i=0;i<(phase==='Transport'?184:13);i++)world.towStep(.071);
   },phase);
   await reloadTrip(phase);
  }
 }
 await page.keyboard.down('Space');
 const stages=await page.evaluate(()=>{
  const {world,p,render,renderer,models}=test,stages=[],truck=world.tow.truck,car=models[1];
  let sawRaisedCar=false,sawCarLowered=false;
  let guestIdleHeight,guestAnimated=false;
  let maxMove=0,maxLift=0,boostDistance=0,prev=p.x,z=p.z;
  for(let j=0;j<6000&&world.tow;j++){
   const {phase,remaining}=world.tow;
   const phaseChanged=stages.at(-1)!==phase;
   if(phaseChanged)stages.push(phase);
   if(phase==='Unloading'){
    const draw=renderer.render;
    renderer.render=(roomScene,camera)=>{
     if(truck.parent===roomScene&&car.parent===roomScene){
      if(car.position.y>.3)sawRaisedCar=true;
      if(car.position.y<.02)sawCarLowered=true;
      const height=roomScene.children.find(o=>o.sockets?.hips)?.sockets.hips.position.y;
      if(height!==undefined){
       guestIdleHeight??=height;
       guestAnimated||=height!==guestIdleHeight;
      }
     }
     draw.call(renderer,roomScene,camera);
    };
    try{render(.05)}finally{renderer.render=draw}
   }else if(phaseChanged||world.tow.waiting)render(.05);
   else world.towStep(.05);
   if(phase==='Unloading'&&world.tow){
    if(!world.inside||!document.querySelector('#phoneShell').hidden)throw Error('Tow must unload inside before opening the repair estimate');
   }
   if(phase==='Transport')boostDistance+=remaining-world.tow.remaining;
   maxMove=Math.max(maxMove,Math.hypot(p.x-prev,p.z-z));prev=p.x;z=p.z;
   maxLift=Math.max(maxLift,p.tilt);
   if(p.mode!==1||!p.disabled)throw Error('Lost disabled vehicle');
  }
  return {stages,maxMove,maxLift,boostDistance,sawRaisedCar,sawCarLowered,guestAnimated,removed:!truck.parent,paid:world.data.history.filter(a=>a[0]==='Tow truck').length};
 });
 await page.keyboard.up('Space');console.log('Trip',stages);
 assert.deepEqual(stages.stages,process.env.REGIONAL?['Transport','Unloading']:process.env.RESUME?['Unloading']:['Dispatch','Backing up','Hooking up','Transport','Unloading']);
 assert(stages.sawRaisedCar&&stages.sawCarLowered);
 assert(stages.guestAnimated,'Shop guests animate during tow unloading');
 assert(stages.removed&&stages.maxMove<=4.01&&stages.maxLift>.08&&stages.paid===1);
 const towed=await read();console.log('Towed',towed);assert(towed.disabled&&towed.shop===towed.interior+' · Repairs'&&towed.cash===fixed.cash-fare-2*Math.floor(stages.boostDistance/100));
 assert.equal(await page.evaluate(()=>test.world.room.here().name),'Service bay');
 if(process.env.RESUME){
  await page.reload();await page.waitForFunction(()=>window.test);
  assert.deepEqual(await read(),towed);
 }
 await page.getByText('Repair bodywork, engine and tires').click();
 const repaired=await read();assert(!repaired.disabled&&repaired.interior===towed.interior);
 assert(await page.evaluate(()=>{
  const {world,render}=test;
  const yaw=world.room.location.yaw;
  document.dispatchEvent(new MouseEvent('mousemove',{movementX:45}));
  render(.03);
  return document.body.classList.contains('mousePlay')&&world.room.location.yaw!==yaw;
 }),'Mouse movement turns the repair bay camera without dragging');
 await page.evaluate(()=>{const {data}=test.world;data.assets.push('Pistol');data.lastGun=2});
 await key('z');
 assert.equal(await page.evaluate(()=>test.world.data.gear),2);
 await key('z');
 assert.equal(await page.evaluate(()=>test.world.data.gear),0);
 await page.keyboard.down('Alt');
 await page.getByRole('button',{name:'Get in car'}).click();
 await page.keyboard.up('Alt');
 assert(await page.evaluate(()=>{
  const {world,render}=test;
  const hips=world.room.scene.children.find(o=>o.sockets?.hips)?.sockets.hips;
  const height=hips?.position.y;
  for(let i=0;i<40;i++)render(.05);
  return hips&&hips.position.y!==height;
 }),'Shop guests animate while the player is in the car');
 assert.equal((await read()).interior,towed.interior);
 await page.keyboard.down('w');
 const droveOut=await page.evaluate(()=>{
  for(let i=0;i<300&&test.world.inside;i++)test.render(.05);
  return !test.world.inside&&test.p.mode===1&&test.p.grounded;
 });
 await page.keyboard.up('w');
 assert(droveOut);
 assert(await page.evaluate(()=>!test.world.data.manhattanTow&&!test.world.data.regionalTow));
 await page.evaluate(()=>{test.world.setPlayMode(false);Object.assign(test.p,{damage:.7,flatTires:true});test.world.repair()});
 const free=await read();assert(!free.life&&!free.damage&&!free.flat);
 console.log('Shop tests passed');
};
