const assert=require('node:assert/strict');
process.chdir(require('node:path').resolve(__dirname,'../game'));
const {chromium}=require('playwright-core'),fs=require('fs'),http=require('http');
const server=http.createServer((req,res)=>{
 let file=req.url.split('?')[0].slice(1)||'index.html';
 if(!/^[\w.-]+$/.test(file)||!fs.existsSync(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({'js':'text/javascript','css':'text/css','html':'text/html','wav':'audio/wav'})[file.split('.').pop()]||'application/octet-stream');
 if(file==='pursuit.js'&&(process.env.PARTS_TEST||process.env.LOCK_TEST||process.env.SEARCH_TEST||process.env.ARREST_TEST||process.env.THREAT_TEST))return res.end(fs.readFileSync(file,'utf8').replace('return {enable,trigger','return {roadblock,footPatrol,exitCruiser,restrain,interceptTarget,drive,scan,lastSeen,jets,shots,airPatrol,aircraft,addAircraft,units,dispatch,get searching(){return searching},get lost(){return lost},enable,trigger'));
 if(file==='living.js'&&(process.env.HEIST_TEST||process.env.ARMS_TEST))return res.end(fs.readFileSync(file,'utf8').replace('return {drawVenue,wheel','return {enter,heists,drawVenue,wheel'));
 if(file==='game.js')return res.end(fs.readFileSync(file,'utf8').replace('lastFrame=performance.now();requestAnimationFrame(frame);','lastFrame=performance.now();').replace(' render(0);$(\'startup\')',' if(FAST)renderer.render=()=>{};window.test={jack,seatFooting,get driver(){return runner?.o},atmosphere,missiles,shootDown,aircraft,restart,hurt,get axes(){return [stickX,stickY]},setTime,scene,camera,doors,fx,display,renderer,life,sight,p,world,city,models,pursuit,mode,render,ui,sound,keys,get parked(){return parkedCar},get transfer(){return transfer},get t(){return t}}; render(0);$(\'startup\')').replace('if(FAST)',process.env.SYSTEMS?'if(true)':'if(false)'));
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
 if(process.env.SHOTS_TEST){await require("./shots.cjs")(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.ARMS_TEST){await require('./arms.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.ARREST_TEST){await require('./arrest.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.SEARCH_TEST){await require('./search.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.THREAT_TEST){await require("./threat.cjs")(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.PARK_TEST){await require("./parking.cjs")(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.AIR_TEST){await require('./air.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.PICKUP_TEST){await require("./pickup.cjs")(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.VISIBILITY_TEST){await require('./visibility.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.FLOW_TEST){await require('./flow.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.STEER_TEST){await require('./steer.cjs')(page,assert);assert.deepEqual(errors,[]);return}
 if(process.env.DRIVE_TEST){await require("./drive.cjs")(page,assert);assert.deepEqual(errors,[]);return}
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
  await tick(.04,prefix+'56');
  await page.evaluate(()=>{
   const {p}=test;
   test.aircraft(null);
   Object.assign(p,{mode:2,x:2500,y:100,z:800,yaw:0,view:0,orbit:0,pitch:0,grounded:false,close:false});test.restart();
  });
  await tick(.5,prefix+'sky56');
  await page.evaluate(()=>{test.p.weather='Rain';test.p.orbit+=.085;test.setTime(17.5*60,false)});
  await tick(.033,prefix+'rain56');
  if(!process.env.REGIONAL){
   for(const [quality,level,grade,count] of [['low',0,0,0],['high',2,1,10]]){
    await key('p');
    await page.selectOption('#quality',quality);
    await page.selectOption('#blurLevel',String(level));
    await page.selectOption('#colorGrade',String(grade));
    await key('p');
    assert.deepEqual(await page.evaluate(()=>[test.atmosphere.uniforms.cloudSteps.value,JSON.parse(localStorage['nyc-display']).blur,test.display.grade]),[count,level,grade]);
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
  await page.mouse.down();await tick(.04,process.env.SYSTEMS?null:'window');await tick(.51);await page.mouse.up();
  const shot=await check();console.log(shot);assert(shot.visible&&shot.cross&&!shot.heat);assert.equal(shot.ammo,10);
  await key('1');await tick(1.15);const foot=await check();assert.equal(foot.mode,0);assert(!foot.visible);assert.equal(foot.ammo,10);
  await key('e');await tick(1.25);assert.equal((await check()).ammo,10);
  await page.evaluate(()=>test.p.damage=.33);
  await key('r');await tick(1.4);const reloaded=await check();assert.equal(reloaded.ammo,12);assert.equal(reloaded.reserve,init.reserve-2);assert.equal(reloaded.damage,.33);
  await key('z');await tick(.45);await page.mouse.click(480,250);await tick(.3);
  const unarmed=await check();assert(!unarmed.visible&&!unarmed.cross);assert.equal(unarmed.ammo,12);
  await key('r');await tick(.1);assert.equal((await check()).damage,0);
  await key('z');await tick(.55);await key('t');await tick(.8);assert.equal((await check()).gear,3);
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
 await key('z');await tick(.4);assert.equal(await page.evaluate(()=>test.world.data.gear),0);
 await key('z');await tick(.4);assert(await page.evaluate(()=>test.world.data.gear)>0);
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
