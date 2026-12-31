// Called from play.cjs in an isolated browser context. Exercise real game systems
// with fixed time steps. No state is written to a player's browser profile.
module.exports=async function systems(page,assert){
 const key=k=>page.keyboard.press(k);
 const tick=s=>page.evaluate(s=>{for(let j=0;j<Math.round(30*s);j++)test.render(1/30)},s);
 await page.evaluate(()=>{test.renderer.render=()=>{}});
 const report=await page.evaluate(()=>{
  const {p,life,pursuit,city,doors}=test,results={};
  const check=(v,label)=>{if(!v)throw Error(label)};
  let now=0;
  function pass(seconds){for(let i=0;i<Math.round(seconds*20);i++)pursuit.update(.05,now+=.05)}
  pursuit.enable(true);life.footTargets.length=life.patrols.length=0;
  p.reportCrime(15);pass(5);check(!p.wanted,'Empty street');
  p.reportCrime(35,true);pursuit.alarm(3);pass(5);check(!p.wanted,'Unwitnessed alarm');
  const bystander={x:p.x+2,z:p.z,y:p.y,fx:1,fz:0,ped:{}};
  life.footTargets.push(bystander);p.reportCrime(35);pass(5);check(!p.wanted,'Facing away');
  bystander.fx=-1;bystander.ped.impact={down:true};p.reportCrime(35);pass(5);check(!p.wanted,'Downed victim');
  bystander.ped.impact=null;
  const walls=city.obstacle;city.obstacle=()=>50;p.reportCrime(35);city.obstacle=walls;
  pass(5);check(!p.wanted,'Blocked sight');
  p.reportCrime(15);pass(4.3);
  check(!p.wanted,'Witness delay');pass(.3);check(p.wanted===1,'Civilian report');
  results.civilian=p.wanted;
  pursuit.reset();life.footTargets.length=0;
  life.patrols.push({x:p.x,z:p.z+7,y:p.y,yaw:Math.PI});
  city.obstacle=()=>50;p.reportCrime(15);city.obstacle=walls;
  check(!p.wanted&&!pursuit.dispatchPending,'Patrol sight blocked by a wall');
  p.reportCrime(15);
  check(p.wanted===1&&!pursuit.dispatchPending,'Immediate nearby patrol detection');
  pass(.05);
  check(p.responder,'Cruiser arrived');const car=p.responder;
  const signals=new Set();
  for(let i=0;i<12;i++){pass(.05);signals.add(car.lights.map(l=>Number(l.visible)).join(''))}
  results.lights=[...signals];check(signals.has('10')&&signals.has('01'),'Light cycle '+[...signals]);
  for(let i=0;i<10;i++)pursuit.missileHit(car.model.position.clone().add(new THREE.Vector3(0,.82,0)),now,true,true);
  pass(1);check(!life.wrecks.active.length&&car.heat?.fireAt>now,'Cruiser vents before ignition');
  pass(4);check(!life.wrecks.active.length&&car.burnUntil>now,'Cruiser burns before exploding');
  pass(5.5);check(life.wrecks.active.length===1,'Destroyed cruiser');
  pursuit.reset();pursuit.enable(false);life.patrols.length=0;
  const target=Array.from(life.targets.values()).flat().find(a=>a.car.kind===1);
  check(target&&life.missileHit(target,now,true),'Traffic hit');
  check(life.wrecks.active.length===2,'Traffic wreck');
  const yard=life.wrecks,w=yard.active.at(-1),near=[];
  yard.update(now+130,w.x,w.z,near);
  check(near.includes(w)&&w.model.visible&&yard.blocks(target),'Wreck nearby');
  yard.update(now+131,w.x+1000,w.z+1000,[]);
  check(!yard.active.length,'Distant cleanup');results.wrecks='passed';
  const route=navigatorFor(city,p);
  results.gps=doors.map(d=>route(d)).filter(a=>!a.direct).length;
  results.venues=doors.length;
  return results;
 });
 console.log('Systems',report);
 await key('1');await tick(1.2);
 const pose=()=>page.evaluate(()=>{const {p}=test;return {yaw:p.yaw,view:p.view,pitch:p.pitch,x:p.x,z:p.z,locked:!!document.pointerLockElement,cursor:getComputedStyle($('game')).cursor}});
 await page.evaluate(()=>{
  const yaw=-Math.PI+.1;
  Object.assign(test.p,{yaw,view:yaw,orbit:0});
 });
 const initial=await pose();
 await page.mouse.move(400,250);await page.mouse.move(456,227);await tick(.1);
 const next=await pose();console.log('Mouse',initial,next);
 assert.equal(next.cursor,'none');assert(Math.abs(initial.view-next.view)>.01);
 await page.keyboard.down('a');await tick(.6);await page.keyboard.up('a');
 const side=await pose();
 // The avatar turns across the angle seam when strafing from this heading.
 assert(Math.abs(side.yaw-next.yaw)>Math.PI);
 assert(Math.abs(side.view-next.view)<.0001);assert(Math.hypot(next.x-side.x,next.z-side.z)>.5);
 await page.evaluate(()=>{
  const {data}=test.world;
  data.assets.push('Pistol');
  data.mag[2]=12;data.reserve[2]=36;
 });
 await page.keyboard.down('q');await page.mouse.move(456,130);await tick(.18);
 assert.equal((await pose()).cursor,'none');assert(Math.abs((await pose()).view-side.view)<.0001);
 assert(await page.evaluate(()=>!test.p.paused&&test.world.wheel.active&&$('weaponWheel').dataset.selection==='2'));
 await page.keyboard.up('q');await tick(.5);
 assert.equal(await page.evaluate(()=>test.world.data.gear),2);
 await page.keyboard.down('Alt');await page.waitForFunction(()=>!document.pointerLockElement);
 assert.notEqual((await pose()).cursor,'none');
 await page.mouse.move(510,190);await tick(.1);assert(Math.abs((await pose()).view-side.view)<.0001);
 await page.keyboard.up('Alt');assert.equal((await pose()).cursor,'none');
 await page.mouse.click(510,190,{button:'right'});await tick(.05);
 assert.equal((await pose()).pitch,0);
 console.log('Strafe, menu, Alt and centering passed');
 const results=await page.evaluate(()=>{
  const {world,doors,render,p,parked}=test;
  const checked=[];
  for(const d of doors.filter(a=>['Garage','Home','Observation deck','Restaurant','Hotel'].includes(a.kind))){
   Object.assign(p,{x:d.x,y:d.y,z:d.z});const option=world.nearby();
   if(!option)throw Error('No entrance '+d.name);
   option[1]();test.walkIn(d);
   if(!world.busy)throw Error('Not inside '+d.name);
   checked.push(d.name);
   world.key('KeyE');
   const lift=Array.from(document.querySelectorAll('#phoneBody button')).find(b=>b.textContent.includes('Elevator'));
   if(lift){lift.click();render(.03);checked.push('Floor changed')}
   if(!document.querySelector('#phoneShell').hidden)world.close();
   world.key('Escape');render(.03);
  }
  Object.assign(p,{x:parked.x+2,y:parked.y,z:parked.z});
  return checked;
 });
 console.log('Visits',results);
 assert(results.includes('Market Street Kitchen'));
 await page.evaluate(()=>test.world.open('Gear'));await page.locator('[data-gear="2"]').click();await key('Escape');await tick(.45);
 const pistolAmmo=()=>page.evaluate(()=>[test.world.data.mag[2],test.world.data.reserve[2]]);
 await page.mouse.click(540,200);await tick(.1);
 const beforeReload=await pistolAmmo();
 assert.equal(beforeReload[0],11,'The shot must leave a round to reload');
 await key('r');await tick(.3);
 assert.match(await page.locator('#ammoHUD').innerText(),/Reloading/);
 await key('t');await tick(1.3);
 assert.deepEqual(await pistolAmmo(),beforeReload,'Interrupted reload must preserve magazine and reserve ammo');
 await key('r');await tick(1.3);
 assert.deepEqual(await pistolAmmo(),[12,beforeReload[1]-1],'A fresh reload can complete after the interruption');
 await key('/');await page.click('[data-bind=KeyG]');await key('w');
 assert.match(await page.locator('[data-bind=KeyG]').innerText(),/Used by/);
 await key('g');assert.equal(await page.locator('[data-bind=KeyG]').innerText(),'G');
 await page.getByText('Restore defaults').click();assert.equal(await page.locator('[data-bind=KeyG]').innerText(),'Left click');
 console.log('Interrupted reload and controls passed');
 await key('Escape');
 await key('2');await tick(1.15);
 assert.equal(await page.evaluate(()=>test.p.mode),1);
 const car=await pose();await page.keyboard.down('w');await page.keyboard.down('d');await tick(.7);await page.keyboard.up('w');await page.keyboard.up('d');
 const drove=await pose();console.log('Steering',car,drove);
 assert(Math.abs(car.view-drove.view)<.001);assert(Math.abs(car.yaw-drove.yaw)>.05);
 await page.evaluate(()=>test.world.open('Gear'));await page.locator('[data-gear="2"]').click();await key('Escape');await tick(.9);
 const impact=await page.evaluate(()=>{
  const {life,p,world,scene,camera,sight,t}=test;
  const ped=life.footTargets.find(a=>a.ped.speed)?.ped;
  if(!ped)throw Error('Missing street pedestrian');
  const glove=scene.getObjectByName('Window weapon hand');
  const pos=glove.position;
  const lateral=(pos.x-p.x)*Math.cos(p.yaw)+(pos.z-p.z)*Math.sin(p.yaw);
  const target=camera.position.clone().addScaledVector(sight.ray(camera),camera.position.distanceTo(pos)+5);
  life.footTargets.length=0;
  life.footTargets.push({ped,x:target.x,z:target.z,y:target.y-.95});
  world.key('KeyG');world.update(.03,t);test.keys.delete('KeyG');
  life(.03,t+6,p.x,p.z,p);
  return {lateral,down:ped.impact?.down,retargeted:life.footTargets.some(a=>a.ped===ped)};
 });
 console.log('Window hit after 6s',impact);
 assert(Math.abs(impact.lateral)>1);assert(impact.down&&!impact.retargeted);
 

 const rescue=await page.evaluate(()=>{
  const {life,p,t,scene}=test,med=life.medical,phases=new Set(),lights=new Set();
  let siren=false,position;
  for(let i=1;i<3000;i++){
   med.update(.1,t+6+i*.1,p);p.sirenDistance=Infinity;med.audio(p);siren ||=p.emsSiren;
   if(med.phase==='At hospital')med.update(.1,t+6+i*.1,{x:p.x+600,z:p.z+600});
   if(med.phase)phases.add(med.phase);
   if(!med.phase&&phases.has('Departing'))break;
   const van=scene.getObjectByName('City ambulance');
   if(van?.visible){lights.add(van.children.filter(o=>o.material?.color?.getHex()===0xff3034&&o.visible).length);
    if(med.phase==='Treating')position=van.position.toArray()}
  }
  const hidden=!scene.getObjectByName('City ambulance')?.visible;
  const count=med.count;
  med.update(.1,t+110,{x:p.x+300,z:p.z});
  return {phases:[...phases],position,lights:[...lights],siren,hidden,count,remaining:med.count};
 });
 console.log('EMS',rescue);
 assert.deepEqual(rescue.phases,['Responding','Approaching','Treating','Loading','Departing']);
 assert(rescue.siren&&rescue.hidden&&rescue.count===1&&!rescue.remaining&&rescue.lights.length===2);
};
