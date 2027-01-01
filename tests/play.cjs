const assert=require('node:assert/strict');
process.chdir(require('node:path').resolve(__dirname,'../game'));
const {chromium}=require('playwright-core'),fs=require('fs'),http=require('http');
const server=http.createServer((req,res)=>{
 let file=req.url.split('?')[0].slice(1)||'index.html';
 if(!/^[\w.-]+$/.test(file)||!fs.existsSync(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({'js':'text/javascript','css':'text/css','html':'text/html','wav':'audio/wav'})[file.split('.').pop()]||'application/octet-stream');
 if(file==='pursuit.js'&&(process.env.PARTS_TEST||process.env.LOCK_TEST||process.env.SEARCH_TEST||process.env.CRUISER_TEST||process.env.ESCAPE_TEST||process.env.TACTICS_TEST||process.env.CHASE_TEST||process.env.ARREST_TEST||process.env.THREAT_TEST))return res.end(fs.readFileSync(file,'utf8').replace('return {enable,trigger','return {roadblock,inspectionSite,blockTiers,get airWatching(){return airWatching},footPatrol,exitCruiser,restrain,interceptTarget,drive,scan,lastSeen,jets,shots,airPatrol,aircraft,addAircraft,units,dispatch,streetIncident,get searching(){return searching},get lost(){return lost},enable,trigger'));
 if(file==='ground.js'&&process.env.INCIDENT_TEST)return res.end(fs.readFileSync(file,'utf8').replace('    return update;','    update.stepReaction=reaction;return update;'));
 if(file==='pursuit.js'&&process.env.INCIDENT_TEST)return res.end(fs.readFileSync(file,'utf8').replace('return {enable,trigger','return {get investigation(){return investigation},units,enable,trigger'));
 if(file==='living.js'&&(process.env.SEARCH_TEST||process.env.HEIST_TEST||process.env.STORE_ROBBERY_TEST||process.env.ARMS_TEST||process.env.ACTIVITY_SAVE_TEST))return res.end(fs.readFileSync(file,'utf8').replace('return {drawVenue,wheel','return {enter,leave,heists,clockIn,workplaces,drawVenue,wheel'));
 if(file==='living.js'&&process.env.BALLISTICS_TEST)return res.end(fs.readFileSync(file,'utf8').replace('return {drawVenue,wheel','return {parkedHit,worldRoundImpact,drawVenue,wheel'));
 if(file==='game.js')return res.end(fs.readFileSync(file,'utf8').replace('lastFrame=performance.now();requestAnimationFrame(frame);','lastFrame=performance.now();').replace(' render(0);$(\'startup\')',' if(FAST)renderer.render=()=>{};window.test={jack,seatFooting,get driver(){return runner?.o},atmosphere,weather,missiles,shootDown,aircraft,restart,hurt,get axes(){return [stickX,stickY]},setTime,scene,camera,doors,fx,display,renderer,life,sight,p,world,city,models,pursuit,mode,render,ui,sound,keys,get parked(){return parkedCar},get transfer(){return transfer},get t(){return t}}; render(0);$(\'startup\')').replace('if(FAST)',process.env.SYSTEMS?'if(true)':'if(false)'));
 res.end(fs.readFileSync(file));
});
server.listen(0,'127.0.0.1',async()=>{
 let browser;
 try{
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const errors=[];const page=await browser.newPage({hasTouch:!!process.env.TOUCH_TEST,viewport:{width:800,height:500}});page.setDefaultTimeout(95000);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,500));if(/Shader Error|GL_INVALID|WebGLProgram/.test(m.text()))errors.push(m.text().slice(0,500))}});
 await page.addInitScript(()=>{localStorage.setItem('nyc-display',JSON.stringify({quality:'medium'}));window.clips=[];
 const create=AudioContext.prototype.createMediaElementSource;
 AudioContext.prototype.createMediaElementSource=function(a){
  const node=create.call(this,a),connect=node.connect;
  node.connect=function(level){a.level=level;return connect.call(this,level)};
  return node;
 };const A=Audio;window.Audio=function(file){const a=new A(file);clips.push(a);return a}});
 if(!process.env.TUTORIAL_TEST)await page.addInitScript(()=>localStorage.setItem('nyc.tutorial.2','done'));
 await page.goto('http://127.0.0.1:'+server.address().port+(process.env.REGIONAL?'/':'/?manhattan=1'));
 await page.waitForFunction(()=>window.test||document.querySelector('#startupText').textContent.includes('3D view.'));
 console.log(await page.evaluate(()=>[document.querySelector('#startupText').textContent,window.test?.p.mode]));

 if(!await page.evaluate(()=>!!window.test))throw Error('Game failed to boot');
 if(process.env.CRUISER_TEST){
  await require('./cruiser.cjs')(page,assert);
  assert.deepEqual(errors,[]);return;
 }
 if(process.env.CAR_ORDER_TEST){
  await require('./car-order.cjs')(page,assert);
  assert.deepEqual(errors,[]);return;
 }
 if(process.env.CORNER_TEST){
  await require('./corners.cjs')(page,assert);
  assert.deepEqual(errors,[]);return;
 }
 if(process.env.ACTIVITY_SAVE_TEST){
  await require('./activity-save.cjs')(page,assert);
  assert.deepEqual(errors,[]);return;
 }
 if(process.env.POSITION_TEST){
  const pose=()=>page.evaluate(()=>{
   const {x,y,z,yaw,mode}=test.p;
   return {x,y,z,yaw,mode};
  });
  for(const mode of [1,0]){
   await page.evaluate(mode=>{
    const {p,restart}=test;
    Object.assign(p,{x:p.x+8,z:p.z-12,yaw:1.2,view:1.2,mode});
    restart();
   },mode);
   const before=await pose();
   await page.reload();
   await page.waitForFunction(()=>window.test&&document.querySelector('#startup').hidden);
   assert.deepEqual(await pose(),before);
  }
  await page.evaluate(()=>{
   const {doors,world,render,keys}=test;
   const hotel=doors.find(a=>a.name===(realNY?'Fifth Avenue Hotel':'The Mercer Hotel'));
   const {name,x,z}=hotel;
   world.restoreIndoorPosition({name,x,z,floor:2});
   world.look(.37,.19);
   keys.add('KeyW');
   render(.09);
   keys.delete('KeyW');
  });
  const indoor=()=>page.evaluate(()=>test.world.indoorPosition());
  const before=await indoor();
  assert.equal(before.floor,2);
  await page.reload();
  await page.waitForFunction(()=>window.test&&document.querySelector('#startup').hidden);
  assert.deepEqual(await indoor(),before);
  await page.evaluate(()=>test.world.key('Escape'));
  assert.equal(await indoor(),null);
  const outside=await pose();
  await page.reload();
  await page.waitForFunction(()=>window.test&&document.querySelector('#startup').hidden);
  assert.equal(await indoor(),null);
  assert.deepEqual(await pose(),outside);
  assert.deepEqual(errors,[]);
  console.log('Driving, walking and upper-floor positions restored after reload');
  return;
 }
 if(process.env.TUTORIAL_TEST){
  const title=page.locator('#panelTitle');
  const next=page.locator('#tutorialNext');
  assert.equal(await title.textContent(),'Welcome to NYC');
  assert.equal(await page.evaluate(()=>test.p.paused),true);
  await page.keyboard.press('Tab');
  assert.equal(await next.evaluate(el=>document.activeElement===el),true);
  await page.keyboard.press('Space');
  const objective=page.locator('#tutorialObjective strong');
  assert.match(await objective.textContent(),/Walk/);
  await page.evaluate(()=>{for(let i=0;i<30;i++)test.render(1/30)});
  assert.match(await objective.textContent(),/Walk/);
  for(const [mode,input,label] of [[0,'w','Drive'],[1,'w','Fly'],[2,'e','Pick a destination']]){
   await page.keyboard.down(input);
   await page.evaluate(mode=>{
    for(let i=0;i<240&&test.p.mode===mode&&!test.p.paused;i++)test.render(1/30);
   },mode);
   await page.keyboard.up(input);
   assert.match(await objective.textContent(),new RegExp(label));
  }
  assert.equal(await title.textContent(),'Pick a destination');
  assert.equal(await page.evaluate(()=>localStorage.getItem('nyc.tutorial.2')),null);
  await page.locator('#panel canvas').first().click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('nyc.tutorial.2')),'done');
  assert.equal(await page.locator('#tutorialObjective').isVisible(),false);
  await page.reload();
  await page.waitForFunction(()=>window.test&&document.querySelector('#startup').hidden);
  assert.equal(await page.evaluate(()=>test.p.paused),false);
  await page.keyboard.press('p');
  await page.getByRole('button',{name:'Tutorial',exact:true}).click();
  assert.equal(await title.textContent(),'Welcome to NYC');
  await page.getByRole('button',{name:'Skip tutorial',exact:true}).click();
  assert.equal(await page.evaluate(()=>test.p.paused),false);
  assert.deepEqual(errors,[]);
  console.log('Walking, driving, climbing, choosing a destination, reload and replay passed.');
  return;
 }
 await page.evaluate(()=>test.walkIn=d=>{
  const {p,render,keys,world}=test;
  Object.assign(p,{yaw:d.yaw,view:d.yaw,orbit:0,vx:0,vz:0,vy:0,speed:0,grounded:true});
  for(let i=0;i<14;i++)render(1/30);
  if(world.room)throw Error('Door skipped walking');
  keys.add('KeyW');
  for(let i=0;i<42&&!world.room;i++)render(1/30);
  keys.delete('KeyW');render(.03);
  if(!world.room)throw Error('Cannot enter '+d.name+' '+[p.x-d.x,p.z-d.z,p.y]);
 });
 const key=k=>page.keyboard.press(k);
 if(process.env.PARTS_TEST){await require('./parts.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.STORE_ROBBERY_TEST){await require('./store-robbery.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.HEIST_TEST){await require('./heist.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.INTERIORS_TEST){
  await page.evaluate(()=>{
   const {p,doors,world}=test;
   test.mode(0,true);
   window.visit=(kind,tall=false)=>{
    if(world.room)world.key('Escape');
    const door=doors.find(d=>d.kind===kind&&(!tall||d.b.h-d.y>12));
    Object.assign(p,{x:door.x,y:door.y,z:door.z,yaw:door.yaw,grounded:true});
    world.nearby()[1]();test.walkIn(door);
   };
   visit('Café');
  });
  const directory=page.locator('#roomBar button').filter({hasText:'Directory'});
  const search=page.getByRole('searchbox',{name:'Search building directory'});
  await directory.click();
  await search.fill('pastries');
  await search.press('Enter');
  assert.match(await page.locator('#phoneBody').innerText(),/Order coffee/);
  assert.equal(await page.evaluate(()=>test.world.room.here().name),'Pastries');
  await key('Escape');
  await key('Tab');
  assert(await search.isVisible());
  await key('Escape');
  await page.evaluate(()=>visit('Gym'));
  await directory.click();
  await search.fill('free weights');
  await search.press('Enter');
  const fit=await page.evaluate(()=>test.world.data.fit);
  await page.getByRole('button',{name:/Personal training/}).click();
  assert.equal(await page.evaluate(()=>test.world.data.fit),fit+1);
  await key('Escape');
  const failures=await page.evaluate(()=>{
   const problems=[],{doors}=test;
   for(const kind of new Set(test.doors.map(door=>door.kind))){
    visit(kind);
    const room=test.world.room;
    for(const point of room.directory)if(!room.go(point))problems.push([kind,point.name]);
   }
   visit(doors.some(d=>d.kind==='Office'&&d.b.h-d.y>12)?'Office':'Hotel',true);
   return problems;
  });
  assert.deepEqual(failures,[]);
  await directory.click();
  await page.getByLabel('Destination floor').selectOption('1');
  await page.getByRole('button',{name:'Go to floor'}).click();
  assert.match(await page.locator('#phoneBody').innerText(),/Floor 1/);
  assert.equal(await page.locator('section .rowBtn').filter({hasText:'Reception'}).count(),0);
  assert.deepEqual(errors,[]);return;
 }
 if(process.env.TOW_FLOW){
  const state=await page.evaluate(()=>{
   const {p,world,render,keys,life}=test;
   world.setPlayMode(true);
   if(!test.city.real){
    const a=test.city.nearest(2680,1760,0);
    Object.assign(p,{mode:1,x:a.x,z:a.z,y:test.city.ground(a.x,a.z),yaw:a.yaw,grounded:true,speed:0,vx:0,vz:0,vy:0});
    test.restart();
   }
   Object.assign(p,{disabled:true,damage:1});world.repair();
   for(let i=0;i<55;i++)render(.033);
   document.querySelector('[data-tow]').click();keys.add('Space');
   if(!world.tow)throw Error('No dispatch');
   const phases=[];let waited=0;
   for(let i=0;i<2200&&world.tow;i++){
    const a=world.tow;
    if(phases.at(-1)!==a.phase)phases.push(a.phase);
    waited=a.waiting?waited+1:0;
    if(waited>340)break;
    render(.05);
   }
   const a=world.tow,b=a?.truck.position;
   return {phases,done:!a,remaining:a?.remaining,waiting:a?.waiting,b,yaw:a&&-a.truck.rotation.y,
    near:b&&[...life.targets.values()].flat().filter(o=>Math.hypot(b.x-o.x,b.z-o.z)<12).map(o=>[o.x-b.x,o.z-b.z,o.car.speed,o.yaw,o.car.offset,o.car.e?.r.width,o.car.towYield])};
  });console.log(state);assert(state.done);assert.deepEqual(errors,[]);return
 }
 if(process.env.STREET_TEST){await require("./street.cjs")(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.CRASH_TEST){
  const read=()=>page.evaluate(()=>{
   const {p,models}=test;
   const damage=models[1].userData.dentsLog;
   let dents=0,glass=0,paint=0;
   models[1].traverse(mesh=>{
    const a=mesh.geometry?.attributes;
    if(!a?.crush)return;
    if(mesh.material.customProgramCacheKey()==='fractured-glass'){
     for(const value of a.crush.array)glass=Math.max(glass,value);
    }else{
     for(const value of a.crush.array)paint=Math.max(paint,value);
     for(let i=0;i<a.position.array.length;i++)dents=Math.max(dents,Math.abs(a.position.array[i]-a.restPoint.array[i]));
    }
   });
   return {condition:p.crashDamage,damage,dents,glass,paint};
  });
  const scrape=()=>page.evaluate(()=>test.models[1].userData.damageHit(-.99,0,0,0,null,{height:.45,scrape:.32,endWeight:0}));
  await scrape();
  const scraped=await read();
  assert(scraped.paint>.2&&scraped.dents===0&&scraped.glass===0);
  await page.evaluate(()=>{
   const {p,world,models,render}=test;
   world.setPlayMode(true);
   p.damage=.57;p.crashDamage={engine:.5,fl:0,fr:.43,rl:0,rr:0};
   models[1].userData.damageHit(.99,-1.42,.57,.84);
   render(.03);
   const preview=new THREE.WebGLRenderer(),scene=new THREE.Scene();
   const camera=new THREE.PerspectiveCamera(40,1,.1,30),car=models[1].clone();
   car.position.set(0,0,0);car.rotation.set(0,0,0);car.visible=true;
   camera.position.set(4,2.6,-5);camera.lookAt(0,.8,0);
   scene.add(car,new THREE.HemisphereLight(0xffffff,0x909090,2));
   preview.setSize(256,256);preview.render(scene,camera);preview.dispose();
  });
  const damaged=await read();
  assert(damaged.dents>.15&&damaged.glass>.75);
  const settleSeat=()=>page.evaluate(()=>{
   const {renderer,render}=test,draw=renderer.render;
   renderer.render=()=>{};
   try{for(let i=0;i<35;i++)render(.03)}
   finally{renderer.render=draw}
  });
  await key('1');await settleSeat();
  assert(await page.evaluate(()=>test.parked?.crashDamage?.engine===.5));
  await key('e');await settleSeat();
  assert.deepEqual(await read(),damaged);
  await page.reload();await page.waitForFunction(()=>window.test);
  assert.deepEqual(await read(),damaged);
  await page.evaluate(()=>{
   const {p,world,models,render}=test;
   world.setPlayMode(false);
   p.damage=.57;p.crashDamage={engine:.5,fl:0,fr:.43,rl:0,rr:0};
   models[1].userData.damageHit(.99,-1.42,.57,.84);
   world.repair();render(.03);
  });
  assert.deepEqual(await read(),{condition:null,damage:[],dents:0,glass:0,paint:0});
  assert.deepEqual(errors,[]);console.log('Crash geometry, glass, parking, save and repair passed');return;
 }
 if(process.env.BALLISTICS_TEST){
  await key('1');await page.evaluate(()=>{for(let i=0;i<38;i++)test.render(.03)});
  const hits=await page.evaluate(()=>{
   const {world,parked:a,models,fx,scene,t}=test;
   const c=Math.cos(a.yaw),s=Math.sin(a.yaw);
   const direction=new THREE.Vector3(-c,0,-s);
   const hit=(x,y,z,power=24)=>world.parkedHit(
    new THREE.Vector3(a.x+c*x-s*z,a.y+y,a.z+s*x+c*z),t,power,direction
   );
   hit(1.04,.6,0,0);
   if(a.damage)throw Error('Aim probe applied damage');
   const body=hit(1.04,.6,0),marks=models[1].getObjectByName('Body bullet marks').children.length;
   const afterBody=a.damage;
   const tire=hit(1.04,.34,-1.43),afterTire=a.damage;
   const glass=hit(.8,1.09,0),afterGlass=a.damage;
   const engine=hit(1.02,.58,-1.86),afterEngine=a.damage;
   const normal=new THREE.Vector3(0,1,0),point=new THREE.Vector3(a.x,a.y,a.z);
   world.worldRoundImpact({
    start:point.clone().addScaledVector(normal,1),dir:normal.clone().negate(),speed:300,travel:1.06
   },.94,'road');
   const street=scene.getObjectByName('Street bullet impacts');
   if(street.children.length!==1||Math.abs(street.children[0].position.y-a.y-.012)>.015)throw Error('Road mark is off the surface');
   const preview=new THREE.WebGLRenderer(),closeup=new THREE.Scene();
   const camera=new THREE.PerspectiveCamera(48,1,.02,6),mark=street.children[0].clone();
   mark.position.set(0,0,0);camera.position.set(.4,1,.7);camera.lookAt(0,0,0);
   closeup.add(mark);preview.setSize(128,128);preview.render(closeup,camera);preview.dispose();
   for(let i=0;i<130;i++)fx.bulletImpact(point,direction,'stone',normal);
   return {body,marks,tire,glass,engine,afterBody,afterTire,afterGlass,afterEngine,
    engineLoad:a.crashDamage.engine,tireMask:a.tireMask,streetMarks:scene.getObjectByName('Street bullet impacts').children.length};
  });
  assert.deepEqual([hits.body,hits.tire,hits.glass,hits.engine],['metal','rubber','glass','metal']);
  assert.equal(hits.marks,1);assert.equal(hits.tireMask,2);assert.equal(hits.streetMarks,112);
  assert(hits.afterEngine-hits.afterGlass>hits.afterBody&&hits.afterTire-hits.afterBody<hits.afterBody);
  await key('e');await page.evaluate(()=>{for(let i=0;i<38;i++)test.render(.03)});
  assert.deepEqual(await page.evaluate(()=>[test.p.mode,test.p.crashDamage.engine,test.p.tireMask]),[1,hits.engineLoad,2]);
  await page.evaluate(()=>test.world.repair());
  assert.equal(await page.evaluate(()=>test.models[1].getObjectByName('Body bullet marks').children.length),0);
  assert.deepEqual(errors,[]);console.log('Body marks, tire punctures, glass, engine damage and bounded street marks passed');return;
 }
 if(process.env.INCIDENT_TEST){
  await page.evaluate(()=>{
   const {p,life,city}=test;
   const time=test.t+1;
   life(0,time,p.x,p.z,{...p,mode:0});
   const person=life.footTargets.find(a=>a.speed>0&&!a.ped.panic&&Math.hypot(a.x-p.x,a.z-p.z)<70);
   if(!person)throw Error('No pedestrian near the starting point');
   const ground=city.ground,obstacle=city.obstacle,shout=life.onTrafficDodge;
   const {x,y,z,fx,fz,ped}=person;
   const car={...p,x:x+fx*14,y,z:z+fz*14,mode:1,grounded:true};
   let warning;
   life.onTrafficDodge=origin=>{warning=origin};
   city.ground=()=>y;
   const step=(speed,t=time)=>life(1/30,t,car.x,car.z,{...car,speed,vx:-fx*speed,vz:-fz*speed});
   try{
    city.obstacle=()=>y;
    step(-18);
    if(ped.panic?.traffic)throw Error('Pedestrian reacted to a car moving away');
    step(5);
    if(ped.panic?.traffic)throw Error('Pedestrian reacted to a slow car');
    city.obstacle=(a,b)=>Math.hypot(a-(x+fx*7),b-(z+fz*7))<2?y+4:y;
    step(18);
    if(ped.panic?.traffic)throw Error('Pedestrian saw the car through a wall');
    city.obstacle=()=>y;
    warning=null;
    step(18);
    if(!ped.panic?.traffic||!warning)throw Error('Approaching car did not trigger a dodge and voice cue');
    if(ped.panic.flinch)throw Error('Traffic dodge layered a flinch onto the running pose');
    for(let i=1;i<=20;i++)step(18,time+i/30);
    const moved=life.footTargets.find(a=>a.ped===ped);
    if(!moved||Math.abs((moved.x-x)*fz-(moved.z-z)*fx)<2.5)throw Error('Pedestrian did not clear the car’s path');
   }finally{
    city.ground=ground;city.obstacle=obstacle;life.onTrafficDodge=shout;
   }
  });
  console.log('Pedestrians dodge and call out with a clear view of an oncoming fast car');
  const outcome=await page.evaluate(()=>{
   const {p,life,city,pursuit}=test;
   const ground=city.ground,obstacle=city.obstacle;
   const origin={x:p.x-8,y:0,z:p.z},base={x:p.x,z:p.z},time=test.t;
   city.ground=()=>0;
   city.obstacle=(x,z)=>x>base.x-4&&x<base.x+.25&&z>base.z+3&&z<base.z+5?5:0;
   try{
    const pedestrian={x:base.x,y:0,z:base.z,ped:{}},upstairs={...pedestrian,y:22,ped:{}};
    const driver={speed:12};
    life.footTargets.splice(0,life.footTargets.length,pedestrian,upstairs);
    life.nearby.splice(0,life.nearby.length,{x:base.x+5,y:0,z:base.z,yaw:Math.PI/2,car:driver});
    life.reactIncident(origin,time,'gunfire',1);
    for(let i=0;i<130;i++)life.stepReaction(pedestrian.ped,time+i/30,1/30);
    const shelter=pedestrian.ped.panic;
    const pedestrianResult={covered:shelter?.sheltered,running:shelter?.run,upstairs:!!upstairs.ped.panic};
    const wall=life.incidentSignal(origin,{x:base.x+1,y:0,z:base.z+9},52);
    const open=life.incidentSignal(origin,{x:base.x+1,y:0,z:base.z-9},52);
    const driverResult={offset:driver.alert.offset,speed:driver.alert.speed};
    const stopped={speed:13};
    life.nearby.splice(0,life.nearby.length,{x:base.x+18,y:0,z:base.z,yaw:Math.PI/2,car:stopped});
    life.reactIncident({x:base.x+27,y:0,z:base.z},time,'crash',1);
    life.footTargets.length=life.nearby.length=0;
    life.patrols.splice(0,life.patrols.length,{x:base.x+20,y:0,z:base.z,yaw:Math.PI/2});
    pursuit.enable(true);
    pursuit.update(0,time);
    pursuit.streetIncident({x:p.x,y:p.y,z:p.z},'gunfire',1);
    pursuit.update(0,time+.2);
    const heard={wanted:p.wanted,dispatch:pursuit.dispatchPending,note:p.chaseNote};
    for(let i=0;i<200;i++)pursuit.update(.02,time+.22+i*.02);
    const responding=!!pursuit.investigation?.route&&pursuit.units[0].model.visible;
    const wantedWhileInvestigating=p.wanted;
    pursuit.reset();pursuit.update(0,time+6);
    life.patrols[0].yaw=-Math.PI/2;
    pursuit.streetIncident({x:p.x,y:p.y,z:p.z},'gunfire',1);
    pursuit.update(1,time+7);
    const seen=p.wanted;
    pursuit.reset();pursuit.update(0,time+8);
    Object.assign(life.patrols[0],{x:p.x+7,y:p.y,z:p.z,yaw:Math.PI/2});
    pursuit.streetIncident({x:p.x,y:p.y,z:p.z},'gunfire',1);
    const nearby=p.wanted===1&&!pursuit.dispatchPending;
    return {pedestrianResult,driverResult,wall,open,pulledOver:stopped.alert.speed===0,heard,responding,wantedWhileInvestigating,seen,nearby};
   }finally{
    city.ground=ground;city.obstacle=obstacle;
   }
  });
  assert.deepEqual(outcome.pedestrianResult,{covered:true,running:false,upstairs:false});
  assert(outcome.wall<outcome.open);
  assert(outcome.driverResult.offset!==0&&outcome.driverResult.speed<12&&outcome.pulledOver);
  assert.deepEqual(outcome.heard,{wanted:0,dispatch:false,note:'Investigating gunfire'});
  assert(outcome.responding&&outcome.wantedWhileInvestigating===0&&outcome.seen===1&&outcome.nearby);
  assert.deepEqual(errors,[]);console.log('Cover seeking, driver steering and stopping, and police hearing versus sight passed');return;
 }
 if(process.env.SHOTS_TEST){await require("./shots.cjs")(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.ARMS_TEST){await require('./arms.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.ARREST_TEST){await require('./arrest.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.ESCAPE_TEST){
  const result=await page.evaluate(()=>{
   const {p,life,city,pursuit,doors}=test;
   const original={obstacle:city.obstacle,ground:city.ground,nearest:city.nearest};
   const garage=doors.find(entry=>entry.kind==='Garage');
   city.obstacle=()=>0;city.ground=()=>garage.y;
   city.nearest=(x,z,yaw)=>({x,z,y:garage.y,yaw});
   try{
    Object.assign(p,{x:garage.x+8,z:garage.z,y:garage.y,yaw:0,mode:1,grounded:true,vehiclePlate:'NYC 1234'});
    life.patrols.length=0;
    pursuit.enable(true);
    p.wanted=1;
    const cruiser=pursuit.units[0];
    const observe=(distance)=>{
     Object.assign(cruiser,{x:p.x,y:p.y,z:p.z+distance,yaw:0,speed:0,stuck:0});
     cruiser.model.position.set(cruiser.x,cruiser.y,cruiser.z);
     cruiser.model.rotation.y=0;cruiser.model.visible=true;
    };
    observe(20);pursuit.update(.1,1);
    const recorded=pursuit.lastSeen.vehicle?.plate;
    const site=pursuit.inspectionSite(cruiser,0);
    city.obstacle=()=>100;
    p.vehiclePlate='NYC 5678';p.x+=12;
    pursuit.update(.1,1.1);
    city.obstacle=()=>0;
    observe(43);pursuit.update(.1,1.2);
    const remembered=pursuit.lastSeen.vehicle?.plate;
    observe(20);pursuit.update(.1,1.3);
    const noSnap=pursuit.lastSeen.vehicle?.plate===recorded;
    for(let i=0;i<26;i++){observe(20);pursuit.update(.1,1.4+i*.1)}
    const newPlate=pursuit.lastSeen.vehicle?.plate;
    pursuit.reset();
    pursuit.dispatch({points:10,spot:{x:garage.x,y:garage.y,z:garage.z,yaw:0,vx:0,vz:0}});
    Object.assign(cruiser,site.road,{speed:0,inspection:site.site,searchTarget:site.road,nextSearch:99,inspected:true});
    life.nearby.length=0;
    cruiser.model.visible=true;cruiser.model.position.set(cruiser.x,cruiser.y,cruiser.z);
    pursuit.drive(cruiser,1/30,5);
    const gotOut=cruiser.driver?.inspection?.label==='Checking a garage';
    for(let i=0;i<95;i++)pursuit.footPatrol(1/30,5+i/30);
    const checked=document.querySelector('#pursuitStatus').textContent.includes('Checking a garage');
    return {recorded,remembered,noSnap,newPlate,site:site?.site.label,gotOut,checked};
   }finally{Object.assign(city,original);pursuit.reset()}
  });
  assert.deepEqual(result,{recorded:'NYC 1234',remembered:'NYC 1234',noSnap:true,newPlate:'NYC 5678',site:'Checking a garage',gotOut:true,checked:true});
  assert.deepEqual(errors,[]);console.log('Police remember plates, investigate garage entrances and take time to identify a switched car');return;
 }
 if(process.env.TACTICS_TEST){
  const result=await page.evaluate(()=>{
   const {p,life,city,pursuit}=test;
   const original={obstacle:city.obstacle,ground:city.ground,highway:city.highway};
   const origin={x:p.x,z:p.z};
   city.obstacle=()=>0;city.ground=()=>0;
   try{
    pursuit.enable(true);
    pursuit.addAircraft();
    const air=pursuit.aircraft[0];
    Object.assign(p,{y:0,mode:1,grounded:true,wanted:4,vx:0,vz:0});
    life.patrols.length=0;
    const place=()=>{
     air.model.visible=true;
     air.model.position.set(origin.x,90,origin.z+90);
     air.model.rotation.y=Math.PI;
    };
    const check=()=>pursuit.airWatching;
    place();pursuit.update(.1,1);
    const tracked=check()&&pursuit.lastSeen.x===origin.x&&p.chaseNote.includes('Air unit tracking');
    p.x+=24;
    city.highway=(x,z,height)=>height===Infinity&&Math.abs(x-p.x)<2?{h:8,gap:false}:null;
    place();pursuit.update(.1,1.1);
    const underDeck=!check()&&pursuit.lastSeen.x===origin.x;
    city.highway=()=>null;
    city.obstacle=(x,z)=>z>origin.z+39&&z<origin.z+50?120:0;
    place();pursuit.update(.1,1.2);
    const behindBuilding=!check()&&pursuit.lastSeen.x===origin.x;
    city.obstacle=()=>0;
    place();pursuit.update(.1,1.3);
    const regained=check()&&pursuit.lastSeen.x===p.x;
    const [three,four,five]=Object.values(pursuit.blockTiers);
    return {tracked,underDeck,behindBuilding,regained,
     tiers:three.width<four.width&&four.width<five.width&&three.delay>four.delay&&four.delay>five.delay};
   }finally{
    Object.assign(city,original);pursuit.reset();
   }
  });
  assert.deepEqual(result,{tracked:true,underDeck:true,behindBuilding:true,regained:true,tiers:true});
  assert.deepEqual(errors,[]);console.log('Tactical tiers, helicopter reports, roof and building occlusion, and reacquisition passed');return;
 }
 if(process.env.CHASE_TEST){
  const details=await page.evaluate(()=>{
   const {p,city,life,pursuit}=test;
   const obstacle=city.obstacle,ground=city.ground;
   const start={x:p.x,y:p.y,z:p.z,yaw:p.yaw,mode:p.mode};
   let t=test.t;
   city.obstacle=()=>0;city.ground=()=>0;
   try{
    Object.assign(p,{y:0,yaw:0,mode:1});
    pursuit.enable(true);
    const addPatrol=(dx,dz,yaw)=>{
     const origin={kind:3,speed:10,hp:74,maxHP:100};
     const target={x:p.x+dx,y:.88,z:p.z+dz,yaw,car:origin};
     life.patrols.push(target);
     life.nearby.push({...target,y:0});
     return target;
    };
    life.patrols.length=life.nearby.length=0;
    const watcher=addPatrol(0,31,0),away=addPatrol(0,42,Math.PI),obscured=addPatrol(22,33,Math.atan2(-22,33));
    pursuit.scan(false,.3);
    if(watcher.car.onPursuit)throw Error('A patrol chased a player with no wanted level');
    pursuit.dispatch({points:60,spot:{x:p.x,y:p.y,z:p.z,yaw:0,mode:1,vx:0,vz:0}});
    const delayed=pursuit.units[1].respondAt>t&&!pursuit.units[1].model.visible;
    const playerX=p.x;
    city.obstacle=x=>x>playerX+8?4:0;
    for(let i=0;i<6;i++)pursuit.scan(false,.25);
    const joined=pursuit.units.find(unit=>unit.localPatrol===watcher.car);
    if(!joined)throw Error('A patrol with sight did not join');
    const handoff=joined.x===watcher.x&&joined.z===watcher.z&&joined.speed===10&&joined.hp===74&&
     !life.nearby.some(contact=>contact.car===watcher.car);
    const ignored=!away.car.onPursuit&&!obscured.car.onPursuit;
    for(let i=0;i<26;i++)pursuit.scan(false,.05);
    const unique=pursuit.units.filter(unit=>unit.localPatrol===watcher.car).length;
    for(let i=0;i<100;i++){life.nearby.length=0;pursuit.update(.04,t+=.04)}
    const moving=Math.hypot(joined.x-watcher.x,joined.z-watcher.z)>2;
    const backup=pursuit.units[1].model.visible;
    const known={x:pursuit.lastSeen.x,z:pursuit.lastSeen.z};
    city.obstacle=()=>100;
    p.x+=70;
    for(let i=0;i<280;i++){life.nearby.length=0;pursuit.update(.04,t+=.04)}
    const searched=pursuit.searching&&pursuit.lastSeen.x===known.x&&pursuit.lastSeen.z===known.z;
    pursuit.reset();
    const released=!watcher.car.onPursuit&&!joined.model.visible&&!joined.localPatrol;
    Object.assign(p,start,{y:0,yaw:0,mode:1});
    city.obstacle=()=>0;
    life.patrols.length=life.nearby.length=0;
    const hit=addPatrol(0,-4,0);
    const side=addPatrol(15,0,0);
    const blocked=addPatrol(-15,0,0);
    if(pursuit.reportPatrolCollision({car:{kind:0}})||p.wanted)throw Error('Civilian crash treated as police contact');
    if(!pursuit.reportPatrolCollision(life.nearby[0])||p.wanted!==1||pursuit.searching||!hit.car.onPursuit)
     throw Error('Police collision did not start a pursuit');
    city.obstacle=x=>x<p.x-6?5:0;
    for(let i=0;i<6;i++)pursuit.scan(false,.25);
    if(!side.car.onPursuit||blocked.car.onPursuit)throw Error('Nearby patrol recognition failed');
    pursuit.reset();
    return {delayed,handoff,ignored,unique,moving,backup,searched,released};
   }finally{Object.assign(city,{obstacle,ground});Object.assign(p,start)}
  });
  assert.deepEqual(details,{delayed:true,handoff:true,ignored:true,unique:1,moving:true,backup:true,searched:true,released:true});
  assert.deepEqual(errors,[]);console.log('Sight-based patrol recruitment, delayed backup, pursuit movement, last known position and reset passed');return;
 }
 if(process.env.SEARCH_TEST){await require('./search.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.THREAT_TEST){await require("./threat.cjs")(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.PARK_TEST){await require("./parking.cjs")(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.AIR_TEST){await require('./air.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.PICKUP_TEST){await require("./pickup.cjs")(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.VISIBILITY_TEST){await require('./visibility.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.FLOW_TEST){await require('./flow.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.STEER_TEST){await require('./steer.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.DRIVE_TEST){await require("./drive.cjs")(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.SFX_TEST){
  await require('./audio.cjs').effects(page,assert);assert.deepEqual(errors,[]);return;
 }
 if(process.env.AUDIO_TEST){
  await require('./audio.cjs')(page,assert);assert.deepEqual(errors,[]);return;
 }
 if(process.env.SYSTEMS&&!process.env.REGION_TEST&&!process.env.WINDOW_TEST&&!process.env.DOOR_TEST){
  await require(process.env.TOUCH_TEST?'./touch.cjs':process.env.EXPLORE_TEST?'./explore.cjs':process.env.CITY_TEST?'./city.cjs':process.env.SHOP_TEST?'./shop.cjs':'./systems.cjs')(page,assert);assert.deepEqual(errors,[]);return;
 }
 const tick=async(seconds,label)=>{
  const state=await page.evaluate(([seconds,label])=>{
   const {p,render,renderer,camera,models}=test;
   const n=Math.max(1,Math.ceil(seconds*30)),draw=renderer.render;
   let jump=0;
   // Draw the last frame of each sample. Integrate gameplay at 30 Hz between samples.
   for(let i=0;i<n;i++){
    const pos=camera.position.clone();
    renderer.render=label&&i===n-1?draw:()=>{};
    render(seconds/n);
    jump=Math.max(jump,pos.distanceTo(camera.position));
   }
   renderer.render=draw;
   if(label&&renderer.info.render.calls===0)throw Error('No WebGL draw calls');
   return {mode:p.mode,speed:p.speed,damage:p.damage,walker:models[0].visible,car:models[1].visible,jump,wanted:p.wanted};
  },[seconds,label]);
  if(label){
   await page.screenshot({path:'/private/tmp/nyc-'+label+'.jpg',quality:86});
   console.log(label,state);
  }
  return state;
 };
 if(process.env.FRONT_TEST){
  await require('./fronts.cjs')(page,assert,process.env.FRONT_TEST);
  assert.deepEqual(errors,[]);return;
 }
 if(process.env.GRAPHICS_TEST){
  const prefix=process.env.REGIONAL?'regional':'city';
  const states=await page.evaluate(()=>{
   const {atmosphere,p,weather}=test;
   return [119,1,5,5,80,5,55,5,5].map(dt=>{
    weather.advance(dt,p);
    return [p.weather,...atmosphere.uniforms.weather.value.toArray()];
   });
  });
  assert.deepEqual(states,[
   ['Clear',0,0],['Rain',0,0],['Rain',.5,0],['Rain',1,0],
   ['Fog',1,0],['Fog',.5,.5],['Clear',0,1],['Clear',0,.5],['Clear',0,0]
  ]);
  await tick(.04,prefix+'56');
  await page.evaluate(()=>{
   const {p}=test;
   test.aircraft(null);
   Object.assign(p,{mode:2,x:2500,y:100,z:800,yaw:0,view:0,orbit:0,pitch:0,grounded:false,close:false});test.restart();
  });
  await tick(.5,prefix+'sky56');
  await key('p');
  await page.getByRole('button',{name:'Weather · Clear'}).click();
  assert.deepEqual(await page.evaluate(()=>test.atmosphere.uniforms.weather.value.toArray()),[1,0]);
  await key('p');
  await page.evaluate(()=>{test.p.orbit+=.085;test.setTime(17.5*60,false)});
  await tick(.033,prefix+'rain56');
  await key('p');
  await page.getByRole('button',{name:'Weather · Rain'}).click();
  await key('p');
  await tick(.033,prefix+'fog56');
  if(!process.env.REGIONAL){
   for(const [quality,level,grade,count] of [['low',0,0,0],['high',2,1,2]]){
    await key('p');
    await page.selectOption('#quality',quality);
    await page.selectOption('#blurLevel',String(level));
    await page.selectOption('#colorGrade',String(grade));
    await key('p');
    assert.deepEqual(await page.evaluate(()=>[test.atmosphere.uniforms.cloudDetail.value,JSON.parse(localStorage['nyc-display']).blur,test.display.grade]),[count,level,grade]);
    await page.evaluate(()=>{test.p.weather='Clear';test.setTime(13*60,false);test.p.pitch=-.2});
    await tick(.03,prefix+quality+'56');
   }
  }
  assert.deepEqual(errors,[]);return;
 }
 if(process.env.MOTION_TEST){await require("./motion.cjs")(page,assert,tick);assert.deepEqual(errors,[]);return}
 if(process.env.LOCK_TEST){await require('./locks.cjs')(page,assert,tick);assert.deepEqual(errors,[]);return}
 if(process.env.HEIGHT_TEST){
  await page.evaluate(()=>{
   const {p,renderer,camera}=test;
   Object.assign(p,{mode:2,y:720,pitch:.86,view:0,yaw:0,orbit:0,zoom:1});test.restart();
   const draw=renderer.render;
   renderer.render=function(scene,c,...args){
    if(c===camera&&window.before){c.near=.19;c.updateProjectionMatrix()}
    return draw.call(this,scene,c,...args);
   };
  });
  for(const [h,before] of [[720,true],[720,false],[360,false]]){
   await page.evaluate(([h,before])=>{test.p.y=h;window.before=before;test.restart()},[h,before]);
   await tick(.02,(process.env.REGIONAL?'regional-':'')+'height'+h+(before?'old':''));
   const near=await page.evaluate(()=>test.camera.near);
   console.log(h,before,near);assert(before?near===.19:near>2);
  }
  await page.evaluate(()=>test.mode(0,true));await tick(.03);
  assert.equal(await page.evaluate(()=>test.camera.near),.19);assert.deepEqual(errors,[]);return;
 }
 if(process.env.REGION_TEST){await require('./region.cjs')(page,assert,tick);assert.deepEqual(errors,[]);return}
 if(process.env.EMERGENCY_TEST){await require("./emergency.cjs")(page,assert,tick);assert.deepEqual(errors,[]);return}
 if(process.env.DOOR_TEST){await require('./doors.cjs')(page,assert,tick);assert.deepEqual(errors,[]);return}
 if(process.env.WHEEL_TEST){await require('./wheel.cjs')(page,assert,tick);assert.deepEqual(errors,[]);return}
 if(process.env.RESPONSE_VIEW){
  await page.evaluate(()=>{
   const {p,life}=test;
   const victim=life.footTargets.filter(a=>a.ped.speed&&a.z>p.z+6).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z-18)-Math.hypot(b.x-p.x,b.z-p.z-18))[0];
   const {x,z,ped}=victim;
   ped.impact={x,z,time:0,up:1.5,vx:0,vz:0,down:true};life.medical.report(ped);
   p.view=Math.atan2(x-p.x,p.z-z);p.orbit=p.view-p.yaw;p.pitch=-.09;
  });
  const seek=async name=>page.evaluate(name=>{
   const {life,renderer,render,p,scene}=test,draw=renderer.render;
   renderer.render=()=>{};
   for(let i=0;i<1100&&life.medical.phase!==name;i++)render(.09);
   renderer.render=draw;
   if(life.medical.phase!==name)throw Error('Stage missing '+name);
   return {phase:life.medical.phase,truck:scene.getObjectByName('City ambulance').position.toArray(),p:[p.x,p.z]};
  },name);
  console.log(await seek('Treating'));
  await tick(1.2,'medical');
  console.log(await seek('Loading'));await tick(.55,'stretcher');
  await page.evaluate(()=>{
   const {p,city}=test;
   const b=city.colliders.find(o=>o.detailRoof>20&&o.detailRoof<40&&o.w>7&&Math.abs(Math.round(o.x*73+o.z*113))%4===0&&Math.hypot(o.x-p.x,o.z-p.z)<380);
   if(!b)throw Error('No detail building');const top=city.obstacle(b.x,b.z,1);
   if(top<b.h+8)throw Error('Missing tower collision');
   Object.assign(p,{mode:2,x:b.x+9,y:top+9,z:b.z+8,yaw:-.844,view:-.844,orbit:0,pitch:.43});
  });
  await tick(.45,'roofs');
  assert.deepEqual(errors,[]);return;
 }
 if(process.env.TOW_VIEW){
  await page.evaluate(()=>{const {world,p}=test;world.setPlayMode(true);Object.assign(p,{disabled:true,damage:1});world.repair()});
  await tick(1.55,'call');await page.locator('[data-tow]').click();
  await page.evaluate(()=>{test.p.orbit=.87;test.p.pitch=.014});
  await tick(5.1,'arrive');await tick(5.9,'lift');await tick(4.5,'transport');
  assert.deepEqual(errors,[]);return;
 }
 if(process.env.WINDOW_TEST){
  const check=()=>page.evaluate(()=>{
   const {p,world,models,scene}=test,rig=scene.getObjectByName('Window weapon');
   return {gear:world.data.gear,ammo:world.data.mag[2],reserve:world.data.reserve[2],mode:p.mode,visible:rig.visible,heat:!$('gunHeat').hidden,cross:!$('crosshair').hidden,damage:p.damage,guns:!!models[1].userData.guns};
  });
  await tick(.1);const init=await check();console.log(init);
  assert(!init.guns&&!init.heat&&!init.visible&&!init.cross);
  await page.mouse.down();await tick(.6);await page.mouse.up();assert.deepEqual(await check(),init);
  await page.evaluate(()=>test.world.open('Gear'));await page.locator('[data-gear="2"]').click();await key('Escape');await tick(.55);
  await page.mouse.move(400,250);await page.mouse.move(480,250);await tick(.55);
  const armed=await check();
  await page.mouse.down();await tick(.04,process.env.SYSTEMS?null:'window');await tick(.51);await page.mouse.up();
  const shot=await check();console.log(shot);assert(shot.visible&&shot.cross&&!shot.heat);assert.equal(shot.ammo,10);
  await key('1');await tick(1.15);const foot=await check();assert.equal(foot.mode,0);assert(!foot.visible);assert.equal(foot.ammo,10);
  await key('e');await tick(1.25);assert.equal((await check()).ammo,10);
  await page.evaluate(()=>test.p.damage=.33);
  await key('r');await tick(1.4);const reloaded=await check();assert.equal(reloaded.ammo,12);assert.equal(reloaded.reserve,armed.reserve-2);assert.equal(reloaded.damage,.33);
  await key('i');await tick(.45);await page.mouse.click(480,250);await tick(.3);
  const unarmed=await check();assert(!unarmed.visible&&!unarmed.cross);assert.equal(unarmed.ammo,12);
  await key('r');await tick(.1);assert.equal((await check()).damage,0);
  await page.evaluate(()=>test.world.open('Gear'));
  await page.locator('[data-gear="3"]').click();
  await key('Escape');await tick(.8);assert.equal((await check()).gear,3);
  await key('t');await tick(.8);assert.equal((await check()).gear,2);
  await key('i');await tick(.55);assert.equal((await check()).gear,0);
  await key('t');await tick(.8);assert.equal((await check()).gear,2);
  await key('t');await tick(.8);assert.equal((await check()).gear,3);
  for(const id of [1,8]){
   await page.evaluate(()=>test.world.open('Gear'));await page.locator('[data-gear="'+id+'"]').click();await key('Escape');await tick(.85);
   const before=await page.evaluate(()=>test.world.data.mag[8]);
   await page.mouse.click(480,250);await tick(.1);
   const blocked=await check();assert.equal(blocked.gear,id);assert(!blocked.visible&&!blocked.cross&&!blocked.heat);
   assert.equal(await page.evaluate(()=>test.world.data.mag[8]),before);
  }
  await key('3');await tick(.3);await key('t');await tick(.3);const plane=await check();console.log(plane);assert(plane.mode===2&&plane.heat&&!plane.visible);
  assert.deepEqual(errors,[]);console.log('Window shooting passed');return;
 }
 await page.evaluate(()=>{test.p.damage=.42;test.p.flatTires=true});
 await key('1');assert((await tick(.48,'door')).jump<.45);await tick(.64,'foot');
 await key('e');const back=await tick(1.2,'back');assert(back.jump<.45);assert.equal(back.walker,false);assert.equal(back.damage,.42);
 await key('1');await tick(1.3);
 await page.keyboard.down('w');await tick(.8,'walk');
 await page.keyboard.down('Shift');await tick(.85,'run');await page.keyboard.up('Shift');await page.keyboard.up('w');
 await tick(.4);await page.evaluate(()=>test.world.open('Gear'));await page.locator('[data-gear="2"]').click();await key('Escape');
 await tick(.45);await key('c');await tick(.1);
 await page.mouse.click(530,215);await tick(.04,'aim');
 await key('r');await tick(.49,'reload');
 assert.equal(await page.evaluate(()=>test.world.data.mag[2]),11);
 await tick(.8);assert.equal(await page.evaluate(()=>test.world.data.mag[2]),12);
 await key('t');await tick(.15,'swap');await tick(.6);
 assert.notEqual(await page.evaluate(()=>test.world.data.gear),2);
 await key('i');await tick(.4);assert.equal(await page.evaluate(()=>test.world.data.gear),0);
 await key('i');await tick(.4);assert(await page.evaluate(()=>test.world.data.gear)>0);
 await key('c');await tick(.3);
 await page.mouse.click(485,200);await tick(.1);await key('r');await tick(.51,'thirdreload');await tick(.9);
 await page.evaluate(()=>{
  const {life,p,t}=test;
  const row=Array.from(life.targets.values()).flat()[0];
  row.x=p.x+Math.sin(p.yaw)*6+Math.cos(p.yaw)*2;row.z=p.z-Math.cos(p.yaw)*6+Math.sin(p.yaw)*2;row.y=.9;
  row.yaw=p.yaw+.66;row.car.kind=1;
  life.targets.set(Math.floor(row.x/32)*2048+Math.floor(row.z/32),[row]);
  if(!life.missileHit(row,t,true))throw Error('No traffic impact');
  test.fx.blast(row.x,.5,row.z);
 });
 await tick(2.6,'wreck');
 
 await key('/');await page.screenshot({path:'/private/tmp/nyc-keys.jpg'});
 assert.deepEqual(errors,[]);
 }catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});
