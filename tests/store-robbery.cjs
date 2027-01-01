module.exports=async(page,assert)=>{
 await page.keyboard.press('1');
 const result=await page.evaluate(async()=>{
  const {world,p,doors,render,pursuit,keys}=test;
  const step=n=>{for(let i=0;i<n;i++)render(1/30)};
  const check=(value,message)=>{if(!value)throw Error(message)};
  const enter=door=>{
   Object.assign(p,{x:door.x,z:door.z,y:door.y});
   world.enter(door);
   return world.room;
  };
  const go=(room,x,z)=>room.go({level:0,x,z,yaw:0,pitch:0});
  const staff=room=>room.store.staffDoor;
  const ready=()=>document.querySelector('#storeLock .ready');
  const scan=(confirm)=>{
   const [left,right,set]=document.querySelectorAll('#storeLock button');
   for(let i=0;i<25&&!ready();i++)left.click();
   for(let i=0;i<25&&!ready();i++)right.click();
   check(ready(),'Could not find a dial target');
   if(confirm==='key')world.key('KeyR');else set.click();
  };
  if(p.mode!==0)test.mode(0,true);
  step(55);
  const shops=doors.filter(a=>a.category==='stores');
  check(shops.length===37,'Expected thirty-seven named stores, found '+shops.length);
  let guardsChecked=0;
  for(const site of shops){
   const room=enter(site),door=staff(room);
   const guard=room.store.guard;
   if(guard){
    const initial=guard.snapshot();
    for(const [i,a] of guard.stops.entries()){
     const b=guard.stops[(i+1)%guard.stops.length];
     const samples=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.15);
     for(let j=0;j<=samples;j++){
      const f=j/Math.max(1,samples),x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f;
      check(room.walkable(x,z),site.name+' patrol crosses a blocker at '+x.toFixed(2)+','+z.toFixed(2));
     }
    }
    step(100);
    const moved=guard.snapshot();
    check(Math.hypot(moved.x-initial.x,moved.z-initial.z)>.6&&!world.onHeist,
     site.name+' guard did not patrol before the robbery');
    check(world.indoorPosition().guard.next===moved.next,site.name+' guard was missing from the room save');
    guardsChecked++;
   }
   check(room.store.clerk.visible&&room.store.points[0].name==='Register',site.name+' is missing its checkout');
   check(!room.walkable(door.x,door.z),site.name+' has a passable locked door');
   check(go(room,door.x,door.z+1.4),site.name+' has no front access to the staff door');
   world.key('KeyE');
   check(!world.heists.picking&&!door.open,'Starter tool gate failed');
   for(const publicDoor of room.store.publicDoors){
    check(!room.walkable(publicDoor.x,publicDoor.z),site.name+' has an open public door at entry');
    go(room,publicDoor.x,publicDoor.z+1.15);world.key('KeyE');
    check(publicDoor.open&&room.walkable(publicDoor.x,publicDoor.z),site.name+' public door failed');
   }
   if(room.store.securityPanels.length){
    for(const panel of room.store.securityPanels){
     const position={x:panel.x,z:panel.z+.95};
     if(panel.room===door.name||panel.room===room.store.innerDoor?.name)
      check(!panel.reachable(position),site.name+' control is accessible with its door locked');
    }
    door.unlock();room.store.innerDoor?.unlock();
    for(const panel of room.store.securityPanels){
     const position={x:panel.x,z:panel.z+.95};
     check(panel.reachable(position)&&reachable(room,room.store.exit,position),site.name+' control has no route through '+panel.room);
    }
   }
   world.key('Escape');
  }
  world.setPlayMode(true);
  const retail=[
   ['Deli','Chopped cheese',13],['Records','Midnight Platform LP',24],
   ['Boutique','Atlantic',90],['Electronics','Pocket console',115],
   ['Bookshop','Night Windows',27],['Pharmacy','Cold pack',19]
  ];
  for(const [kind,name,price] of retail){
   const room=enter(shops.find(a=>a.kind===kind)),till=room.store.points[0];
   check(go(room,till.x,till.z+1.45),kind+' register approach blocked');
   world.key('KeyE');
   const row=[...document.querySelectorAll('.rowBtn')].find(b=>b.firstChild.firstChild.textContent===name);
   check(row,kind+' checkout did not offer '+name);
   const cash=world.data.cash;
   row.click();
   check(world.data.cash===cash-price,kind+' checkout charged the wrong price');
   world.close();
   world.key('Escape');
  }
  check(world.data.supplies['Chopped cheese']===1&&world.data.supplies['Cold pack']===1,'Missing consumables');
  check(world.data.outfit===1&&world.data.assets.includes('Atlantic'),'Boutique purchase did not equip');
  const profileAfterShopping=JSON.parse(localStorage.getItem('nyc.lifeMode.1'));
  for(const item of ['Midnight Platform LP','Pocket console','Night Windows'])
   check(profileAfterShopping.shopping[item],item+' purchase was not saved');
  world.setPlayMode(false);
  if(p.mode!==0)test.mode(0,true);
  world.open('Missions');
  [...document.querySelectorAll('.rowBtn')].find(b=>b.textContent.includes('Spare Key')).click();
  check(world.data.starterLockpick===1,'Spare Key did not start');
  const site=shops.find(a=>a.lockpickPractice),room=enter(site);
  const {vince,practice}=room.store.training;
  go(room,vince.position.x,vince.position.z+.75);world.key('KeyE');
  check(world.data.starterLockpick===2,'Vince did not advance Spare Key');
  go(room,practice.x,practice.z+.8);world.key('KeyE');
  check(world.heists.picking,'Practice did not open');
  scan('key');
  check(world.data.starterLockpick===3&&!world.heists.picking,'Tutorial did not award the starter lockpick');
  const profile=JSON.parse(localStorage.getItem(p.lifeMode?'nyc.lifeMode.1':'nyc.freeMode.1'));
  check(profile.starterLockpick===3,'Starter lockpick was not saved');

  world.key('Escape');pursuit.enable(true);
  world.open('Gear');document.querySelector('[data-gear="2"]').click();world.close();step(35);
  const deli=enter(shops.find(a=>a.kind==='Deli')),door=staff(deli),clerk=deli.store.clerk.position;
  check(go(deli,clerk.x-.66,clerk.z+3),'Deli checkout approach is blocked');
  if(!p.weaponDrawn)world.key('KeyZ');
  step(165);
  const heist=world.heists.run;
  check(heist&&deli.store.points[0].taken,'Deli clerk did not hand over the till: '+JSON.stringify({mode:p.mode,drawn:p.weaponDrawn,gear:world.data.gear,wanted:p.wanted,hint:document.querySelector('#heist .instruction').textContent}));
  heist.heroAt=Infinity;
  go(deli,door.x,door.z+1.3);world.key('KeyE');
  check(world.heists.picking,'Could not start staff lock during a robbery');
  const before=heist.time;
  step(12);
  check(heist.time<before,'Picking paused the response timer');
  world.key('Escape');
  check(!door.open&&!world.heists.picking,'Cancelled attempt opened the door');
  world.key('KeyE');
  for(let i=0;i<door.stages;i++)scan('button');
  check(door.open&&deli.walkable(door.x,door.z),'Solved lock still blocks the doorway');
  const indoor=world.indoorPosition();
  check(indoor.openDoors[0],'Open staff door is missing from the saved room');
  const loot=deli.store.points[3];
  go(deli,loot.x,loot.z+2.1);
  for(let i=0;i<4&&!loot.taken;i++){
   world.key('KeyJ');keys.delete('KeyJ');step(80);
   if(!loot.taken)world.key('KeyT');
  }
  check(loot.taken,'Could not collect the locked-room loot');
  check(loot.value>deli.store.points[0].value,'Starter door payout should exceed the till');
  go(deli,0,deli.store.exit.z);world.key('KeyE');pursuit.reset();
  p.x+=110;world.heists.street();world.heists.street();
  check(!world.onHeist&&world.data.heists===1,'Starter robbery did not count as an escape');
  const openAdvancedMission=()=>{
   world.open('Missions');
   return [...document.querySelectorAll('.rowBtn')].find(b=>b.textContent.includes('Second Turn'));
  };
  check(openAdvancedMission()?.textContent.includes('Locked'),'Advanced mission should be locked after one escape');
  world.close();
  const premiumShops=shops.filter(a=>a.stock.values[3]>2400);
  check(premiumShops.length===3,'Expected three high-value stores');
  const premium=premiumShops.find(a=>a.kind==='Electronics'),preview=enter(premium),premiumDoor=staff(preview);
  go(preview,premiumDoor.x,premiumDoor.z+1.35);world.key('KeyE');
  check(premiumDoor.advanced&&!premiumDoor.open&&!world.heists.picking,'Starter pick could open a high-security door');
  const previewGuard=preview.store.guard,tossLane=previewGuard.stops[0].x;
  check(go(preview,tossLane,preview.store.exit.z-1.1),'No clear pre-robbery toss position');
  world.key('KeyF');step(14);
  check(previewGuard.coins===1&&previewGuard.investigating&&previewGuard.distraction==='coin'&&!world.onHeist,
   'A pre-robbery coin did not lure the guard');
  world.key('KeyF');
  check(previewGuard.coins===1,'Coin cooldown allowed a second throw');
  const coinSave=world.indoorPosition();
  world.key('Escape');world.restoreIndoorPosition(coinSave);
  const restoredGuard=world.room.store.guard;
  check(restoredGuard.coins===1&&restoredGuard.investigating,'Coin count or investigation was not restored');
  for(let i=0;i<220&&restoredGuard.inspection!=='inspect';i++)step(1);
  check(restoredGuard.inspection==='inspect','Guard failed to reach the coin landing area');
  const stealthRoom=world.room,coinTarget=restoredGuard.snapshot().noise;
  check(go(stealthRoom,tossLane,coinTarget.z+1.7),'No clear path for the footstep test');
  p.crouchOn=true;step(17);
  const crouchFrom=stealthRoom.location.z;
  keys.add('ShiftLeft');keys.add('KeyW');step(17);
  keys.delete('KeyW');keys.delete('ShiftLeft');
  check(stealthRoom.location.z<crouchFrom-.25&&p.crouch>.5,'Crouch walk did not move the player');
  check(restoredGuard.distraction==='coin'&&restoredGuard.inspection==='inspect',
   'Crouch footsteps interrupted the distraction');
  p.crouchOn=false;step(20);
  check(go(stealthRoom,tossLane,coinTarget.z+2.6),'No clear route to test sprint noise');
  const sprintFrom=stealthRoom.location.z;
  keys.add('ShiftLeft');keys.add('KeyW');step(9);
  keys.delete('KeyW');keys.delete('ShiftLeft');
  const heard=restoredGuard.snapshot().noise;
  check(stealthRoom.location.z<sprintFrom-.75&&heard.kind==='sprint',
   'Sprinting nearby did not pull the guard off the coin');
  check(Math.abs(heard.z-stealthRoom.location.z)<1.2&&Math.abs(heard.z-coinTarget.z)>1,
   'The guard did not target the spot where they heard the footstep');
  step(20);
  check(restoredGuard.snapshot().noise.z===heard.z,'The guard kept tracking the player after footsteps stopped');
  step(120);
  check(!restoredGuard.investigating,'Guard did not finish checking the footsteps');
  world.key('Escape');
  world.data.heists=3;
  openAdvancedMission().click();
  const practiceRoom=enter(site),mentor=practiceRoom.store.training;
  go(practiceRoom,mentor.vince.position.x,mentor.vince.position.z+.75);world.key('KeyE');
  check(world.data.advancedLockpick===2,'Vince did not offer the moving-target tutorial');
  go(practiceRoom,mentor.practice.x,mentor.practice.z+.8);world.key('KeyE');
  function trackTarget(){
   check(document.querySelector('#storeLock').classList.contains('advanced'),'Moving target did not open');
   const track=document.querySelector('#storeLock .lockTrack');
   step(4);
   check(document.querySelector('#storeLock progress').value===0,'Lock advanced without holding Turn');
   world.key('KeyR');
   for(let i=0;i<300&&world.heists.picking;i++){
    const delta=parseFloat(track.style.getPropertyValue('--zone'))-parseFloat(track.style.getPropertyValue('--position'));
    keys.delete('KeyA');keys.delete('KeyD');
    if(Math.abs(delta)>1.9)keys.add(delta<0?'KeyA':'KeyD');
    step(1);
   }
   check(!world.heists.picking,'Moving target did not finish while tracking');
  }
  trackTarget();
  check(world.data.advancedLockpick===3,'Advanced practice did not award the tool');
  const saved=JSON.parse(localStorage.getItem(p.lifeMode?'nyc.lifeMode.1':'nyc.freeMode.1'));
  check(saved.advancedLockpick===3,'Advanced lockpick was not saved');
  world.key('Escape');pursuit.enable(true);
  world.open('Gear');document.querySelector('[data-gear="2"]').click();world.close();step(35);
  const advanced=enter(premium),back=staff(advanced),seller=advanced.store.clerk.position;
  check(go(advanced,seller.x-.66,seller.z+3),'Electronics checkout approach blocked');
  if(!p.weaponDrawn)world.key('KeyZ');
  step(165);
  const premiumHeist=world.heists.run;
  check(premiumHeist&&advanced.store.points[0].taken,'Could not start a high-value robbery');
  premiumHeist.heroAt=Infinity;
  const guard=advanced.store.guard;
  if(!premiumHeist.guardCalled){
   const [offset]=guard.stops;
   guard.restore({x:offset.x,z:offset.z,yaw:Math.PI,next:1,wait:3});
   check(go(advanced,offset.x,offset.z+1.3),'Could not reach the guard test position');
   check(guard.sees(advanced.location,0),'Guard did not see an unobstructed player');
   const time=premiumHeist.time;
   step(48);
   check(premiumHeist.guardCalled&&premiumHeist.time<time-7,'Sustained sight did not trigger the guard report');
  }
  check(premiumHeist.guardCalled,'No guard report was generated');
  const display=advanced.store.points[1];
  check(go(advanced,display.x,display.z+1.65),'Could not reach the glass display');
  for(let i=0;i<4&&premiumHeist.selected!==display;i++)world.key('KeyT');
  check(premiumHeist.selected===display,'Glass display was not selectable');
  world.key('KeyJ');keys.delete('KeyJ');step(2);
  check(!display.cover.visible&&guard.investigating&&guard.distraction==='glass',
   'Breaking a display case did not attract the guard');
  check(advanced.go({level:0,x:guard.stops[0].x,z:advanced.store.exit.z-8.75,yaw:Math.PI,pitch:0}),
   'No clear aisle to lure the guard away from the advanced door');
  world.key('KeyF');step(14);
  check(guard.coins===1&&guard.distraction==='coin'&&guard.investigating,
   'Could not pull the guard away from the display during the robbery');
  go(advanced,back.x,back.z+1.3);world.key('KeyE');
  const responseBefore=premiumHeist.time;
  trackTarget();
  check(back.open&&advanced.walkable(back.x,back.z)&&premiumHeist.time<responseBefore,'Advanced door or live response timer failed');
  const prize=advanced.store.points[3];
  check(prize.value>loot.value*2,'High-security payout barely exceeds the basic reward');
  go(advanced,prize.x,prize.z+2.1);
  for(let i=0;i<4&&!prize.taken;i++){
   world.key('KeyJ');keys.delete('KeyJ');step(83);
   if(!prize.taken)world.key('KeyT');
  }
  check(prize.taken,'Advanced loot could not be collected');
  // Check whole walkable routes as well as the interaction at each door.
  function reachable(room,from,to){
   const stepSize=.25,seen=new Set(),queue=[];
   function add(x,z){
    const id=x+','+z;
    if(seen.has(id)||!room.walkable(x*stepSize,z*stepSize))return;
    seen.add(id);queue.push([x,z]);
   }
   add(Math.round(from.x/stepSize),Math.round(from.z/stepSize));
   for(let i=0;i<queue.length;i++){
    const [x,z]=queue[i];
    if(Math.hypot(x*stepSize-to.x,z*stepSize-to.z)<.4)return true;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])add(x+dx,z+dz);
   }
   return false;
  }
  function collect(heist,prize){
   for(let i=0;i<6&&heist.selected!==prize;i++)world.key('KeyT');
   check(heist.selected===prize,'Locked-room reward did not become selectable');
   world.key('KeyJ');keys.delete('KeyJ');step(85);
   check(prize.taken,prize.name+' could not be collected');
  }
  world.heists.finish(false);pursuit.reset();world.key('Escape');
  let layeredCount=0,controlsCut=0,controlsInterrupted=0;
  for(const site of shops.filter(a=>a.stock.values.length===5)){
   pursuit.enable(true);
   world.open('Gear');document.querySelector('[data-gear="2"]').click();world.close();step(35);
   const room=enter(site),{staffDoor,innerDoor,points,clerk,exit,securityPanels}=room.store;
   check(!staffDoor.advanced&&innerDoor.advanced,'Wrong lock tiers at '+site.name);
   const approach={x:staffDoor.x,z:staffDoor.z+1.25},middle={x:innerDoor.x,z:innerDoor.z+1.25};
   const prizePosition={x:points[4].x,z:points[4].z+1.05};
   check(reachable(room,exit,approach),'No public route to the staff door at '+site.name);
   check(!reachable(room,exit,middle),'A route bypasses the starter door at '+site.name);
   check(go(room,clerk.position.x-.66,clerk.position.z+3),site.name+' checkout approach blocked');
   if(!p.weaponDrawn)world.key('KeyZ');
   step(165);
   const robbery=world.heists.run;
   check(robbery&&points[0].taken,site.name+' did not start a robbery');
   robbery.heroAt=Infinity;
   check(robbery.cameraRecorded,'Visible robbery was not recorded by CCTV at '+site.name);
   check(!room.store.cameras.sees({x:points[3].x,y:0,z:points[3].z},0),'CCTV saw through the locked staff partition');
   go(room,approach.x,approach.z);world.key('KeyE');
   check(document.querySelector('#storeLock').textContent.includes('Find the Click'),site.name+' staff entrance requires the wrong minigame');
   for(let i=0;i<staffDoor.stages;i++)scan('button');
   check(reachable(room,exit,middle),'No route from the staff door to the advanced room at '+site.name);
   check(!reachable(room,exit,prizePosition),'A route bypasses the advanced door at '+site.name);
   go(room,points[3].x,points[3].z+1.65);
   collect(robbery,points[3]);
   check(points[3].value>points[0].value,'The starter room has too little value at '+site.name);
   const cut=panel=>{
    const publicDoor=room.store.publicDoors.find(door=>door.name===panel.room);
    if(publicDoor&&!publicDoor.open){
     go(room,publicDoor.x,publicDoor.z+1.3);world.key('KeyE');
     check(publicDoor.open,'Could not enter '+panel.room+' at '+site.name);
    }
    check(go(room,panel.x,panel.z+.95),'Control room could not be reached at '+site.name);
    world.key('KeyE');step(6);
    const flag=panel.name==='Cameras'?'cameraCut':'alarmCut';
    check(robbery.panelIndex!=null&&!robbery[flag],'Panel finished immediately at '+site.name);
    if(!controlsInterrupted){
     go(room,points[3].x,points[3].z+1.65);step(1);
     check(robbery.panelIndex==null&&!robbery[flag],'Walking away did not interrupt the panel');
     go(room,panel.x,panel.z+.95);world.key('KeyE');
     controlsInterrupted++;
    }
    const time=robbery.time,elapsed=robbery.elapsed,called=robbery.guardCalled;
    step(Math.ceil(panel.duration*30)+2);
    const radioCost=!called&&robbery.guardCalled?7:0;
    check(robbery[flag]&&Math.abs(robbery.time-(time-(robbery.elapsed-elapsed)+panel.delay-radioCost))<.001,
     'Security shutdown changed the wrong timer at '+site.name);
    world.key('KeyE');
    check(robbery.panelIndex==null,'Security shutdown could be repeated');
    if(panel.name==='Cameras')check(!robbery.cameraRecorded,'Camera shutdown did not clear recording');
    controlsCut++;
   };
   for(const panel of securityPanels.filter(a=>a.room!==innerDoor.name)){
    if(site.name==='Marigold Atelier'&&panel.name==='Cameras'){
     check(!robbery.cameraCut&&robbery.cameraRecorded,'Skipped cameras should retain footage');
     continue;
    }
    cut(panel);
   }
   go(room,middle.x,middle.z);world.key('KeyE');
   trackTarget();
   check(reachable(room,exit,prizePosition),'Advanced prize is unreachable at '+site.name);
   for(const panel of securityPanels.filter(a=>a.room===innerDoor.name))cut(panel);
   go(room,prizePosition.x,prizePosition.z);
   collect(robbery,points[4]);
   check(points[4].value>points[3].value*2&&robbery.used===6,'Layered payout or bag space is wrong at '+site.name);
   check(world.indoorPosition().openDoors.filter(Boolean).length>=2,'Both picked doors must persist in a saved visit');
   go(room,0,exit.z);world.key('KeyE');
   const chase=pursuit.activityState(),report=chase.pending?.spot||chase.spot;
   const cameraCut=robbery.cameraCut;
   check(report?.storeIdentity===(cameraCut?'witness':'camera'),'Wrong police identification after '+site.name);
   check(!!report.look===!cameraCut,'Police report included the wrong appearance evidence');
   world.heists.finish(false);pursuit.reset();
   layeredCount++;
  }
  world.data.restock={};
  async function pickQuiet(room,door){
   check(go(room,door.x,door.z+1.3),'Could not reach a quiet entry door');
   world.key('KeyE');await Promise.resolve();
   const h=world.heists.run;
   check(h?.silent&&!h.weapon&&!p.weaponDrawn&&world.heists.picking,'Staff lock did not start a holstered burglary');
   if(door.advanced)trackTarget();
   else for(let i=0;i<door.stages;i++)scan('button');
   check(door.open,'Quiet entry did not unlock the door');
   return h;
  }
  function quietlyTake(room,h,item){
   check(go(room,item.x,item.z+1.7),'Could not reach the quiet loot');
   collect(h,item);
  }
  const quietRoom=enter(shops.find(a=>a.kind==='Deli'&&!a.name.includes('Hudson')));
  const quiet=await pickQuiet(quietRoom,staff(quietRoom)),frozen=quiet.time;
  const quietSave=world.heists.snapshot();
  world.heists.finish(false);world.heists.restore(quietSave);
  const restoredQuiet=world.heists.run;
  check(restoredQuiet?.silent&&!restoredQuiet.weapon&&!restoredQuiet.detected,'Quiet save resumed as an armed job');
  check(go(quietRoom,quietRoom.store.points[3].x,quietRoom.store.points[3].z+1.7),'Quiet office is blocked');
  step(1150);
  check(restoredQuiet.time===frozen&&!p.wanted&&!pursuit.dispatchPending&&!restoredQuiet.response,
   'Police countdown advanced in an unseen office');
  quietlyTake(quietRoom,restoredQuiet,quietRoom.store.points[3]);
  check(!quietRoom.store.points[0].taken&&restoredQuiet.used===quietRoom.store.points[3].slots,
   'Quiet burglary grabbed the register or used the wrong bag space');
  const beforeQuiet=world.data.heists;
  go(quietRoom,0,quietRoom.store.exit.z);world.key('KeyE');
  check(!world.onHeist&&world.data.heists===beforeQuiet+1&&!p.wanted&&!pursuit.dispatchPending,
   'An unseen exit failed to pay out quietly');

  const cameraRoom=enter(shops.find(a=>a.kind==='Deli'&&a.name.includes('Hudson')));
  const cameraJob=await pickQuiet(cameraRoom,staff(cameraRoom));
  quietlyTake(cameraRoom,cameraJob,cameraRoom.store.points[3]);
  const register=cameraRoom.store.points[0];
  go(cameraRoom,register.x,register.z+2.3);
  check(cameraRoom.store.cameras.sees(cameraRoom.location,0),'Camera detection test is out of view');
  const cameraStart=cameraJob.time;step(42);
  check(cameraJob.detected&&cameraJob.cameraRecorded&&cameraJob.time<cameraStart,'CCTV failed to start the response timer');
  go(cameraRoom,0,cameraRoom.store.exit.z);world.key('KeyE');
  check(pursuit.activityState().pending?.spot?.storeIdentity==='camera','Detected burglary did not report footage');
  world.heists.finish(false);pursuit.reset();

  const guardRoom=enter(shops.find(a=>a.name==='Marigold Atelier'));
  guardRoom.store.cameras.sees=()=>false;
  const guardJob=await pickQuiet(guardRoom,staff(guardRoom)),quietGuard=guardRoom.store.guard;
  const post=quietGuard.stops[0];
  quietlyTake(guardRoom,guardJob,guardRoom.store.points[3]);
  quietGuard.restore({x:post.x,z:post.z,yaw:0,next:1,wait:3});
  go(guardRoom,post.x,post.z-1.1);step(48);
  check(guardJob.detected&&guardJob.guardCalled&&!guardJob.cameraRecorded,'Guard sighting failed to trigger a quiet-job response');
  world.heists.finish(false);pursuit.reset();world.key('Escape');

  const alarmRoom=enter(shops.find(a=>a.name==='Folio & Finch'));
  alarmRoom.store.cameras.sees=()=>false;alarmRoom.store.guard.sees=()=>false;
  const alarmJob=await pickQuiet(alarmRoom,staff(alarmRoom));
  await pickQuiet(alarmRoom,alarmRoom.store.innerDoor);
  const alarmItem=alarmRoom.store.points[4];
  check(alarmItem.tamperAlarm&&!alarmJob.detected,'Alarm tripped before touching protected loot');
  quietlyTake(alarmRoom,alarmJob,alarmItem);
  check(alarmJob.detected&&!alarmJob.cameraRecorded&&!alarmJob.guardCalled,'Protected loot did not trigger its alarm');
  world.heists.finish(false);pursuit.reset();world.key('Escape');

  const alleyShops=shops.filter(site=>site.alley);
  check(['free','locked','alarmed'].every(type=>alleyShops.some(site=>site.alley.type===type)),
   'Missing an alley exit type: '+alleyShops.map(site=>site.name+' '+site.alley.type).join(', '));
  for(const site of alleyShops){
   const room=enter(site),{outside}=site.alley,{alleyExit,staffDoor,innerDoor}=room.store;
   check(alleyExit&&test.city.onLand(outside.x,outside.z)&&test.city.obstacle(outside.x,outside.z,.42)<=0,
    site.name+' alley landing is obstructed');
   check(Math.hypot(site.x-outside.x,site.z-outside.z)>5,site.name+' alley lands at the front door');
   staffDoor.unlock();innerDoor?.unlock();
   check(reachable(room,room.store.exit,{x:alleyExit.x,z:alleyExit.z+1.2}),
    site.name+' has no indoor route to the alley');
   world.key('Escape');
  }
  async function alleyRun(type,disableAlarm=false){
   world.data.restock={};
   const site=alleyShops.find(a=>a.alley.type===type);
   const room=enter(site),{alleyExit,staffDoor,innerDoor,points}=room.store;
   room.store.cameras.sees=()=>false;
   if(room.store.guard)room.store.guard.sees=()=>false;
   const h=await pickQuiet(room,staffDoor);
   quietlyTake(room,h,points[3]);
   if(disableAlarm){
    const panel=room.store.securityPanels.find(a=>a.name==='Alarm');
    check(panel,'Alarmed exit has no panel to disable');
    const publicDoor=room.store.publicDoors.find(door=>door.name===panel.room);
    if(publicDoor){
     go(room,publicDoor.x,publicDoor.z+1.25);world.key('KeyE');
    }
    if(innerDoor&&panel.room===innerDoor.name)await pickQuiet(room,innerDoor);
    go(room,panel.x,panel.z+.95);world.key('KeyE');step(Math.ceil(panel.duration*30)+2);
    check(h.alarmCut,'Alarm panel failed to disarm the alley exit');
   }
   if(innerDoor?.contains(alleyExit)&&!innerDoor.open)await pickQuiet(room,innerDoor);
   const approach=alleyExit.z+1.28;
   check(go(room,alleyExit.x,approach),'No approach to alley exit at '+site.name);
   if(type==='locked'){
    world.key('KeyE');
    check(world.heists.picking,'Locked alley exited without a pick');
    for(let i=0;i<alleyExit.stages;i++)scan('button');
    check(alleyExit.open&&!h.detected&&world.indoorPosition().openDoors.at(-1),'Picking and saving the alley lock failed');
   }
   const previous=world.data.heists;
   world.key('KeyE');
   const outside=site.alley.outside;
   check(!world.inside&&p.x===outside.x&&p.z===outside.z,'Exit did not place the player at the alley');
   if(type==='alarmed'&&!disableAlarm){
    const pending=pursuit.activityState().pending;
    check(h.detected&&h.exitAlarm&&pending?.spot.x===outside.x&&pending.spot.z===outside.z,
     'Door alarm did not dispatch police to the alley');
    world.heists.finish(false);pursuit.reset();
   }else check(!p.wanted&&!pursuit.dispatchPending&&world.data.heists===previous+1,'Quiet alley exit did not secure the haul');
  }
  await alleyRun('free');
  await alleyRun('locked');
  await alleyRun('alarmed');
  await alleyRun('alarmed',true);
  world.data.restock={};
  const reactionRoom=enter(shops.find(a=>a.kind==='Deli'));
  const worker=reactionRoom.store.clerk;
  check(go(reactionRoom,worker.position.x-.66,worker.position.z+3),'Clerk reaction approach is blocked');
  if(!p.weaponDrawn)world.key('KeyZ');
  step(3);
  check(worker.userData.surrender&&!world.heists.run,'Clerk did not react before the robbery started');
  world.key('KeyG');step(1);keys.delete('KeyG');
  check(worker.userData.shotHP<40,'A shot before the robbery did not injure the clerk');
  step(10);
  world.key('KeyG');step(1);keys.delete('KeyG');
  check(worker.userData.shotDown&&pursuit.dispatchPending,'Clerk did not go down and trigger a police report');
  step(15);
  check(Math.abs(worker.rotation.x)>1&&!worker.userData.surrender,'Downed clerk did not stay down');
  return {shops:shops.length,layouts:new Set(shops.map(a=>a.kind)).size,loot:heist.value,premium:premiumHeist.value,layeredCount,controlsCut,controlsInterrupted,guardsChecked,alleys:alleyShops.length};
 });
 assert.deepEqual([result.shops,result.layouts],[37,6]);
 assert(result.premium>result.loot*2);
 assert.deepEqual([result.layeredCount,result.controlsCut,result.controlsInterrupted,result.guardsChecked],[3,5,1,6]);
 console.log(result);
};
