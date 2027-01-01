module.exports=async(page,assert)=>{
 const result=await page.evaluate(()=>{
  const {p,pursuit:r,life}=test;
  let t=0;
  r.enable(true);
  const car=r.units[0];
  const step=(n,d=20)=>{
   for(let i=0;i<n;i++){
    life.nearby.length=0;
    Object.assign(car,{x:p.x,z:p.z+d,y:p.y,yaw:0,speed:0});
    car.model.position.set(car.x,car.y,car.z);car.model.rotation.y=0;car.model.visible=true;
    r.update(1/30,t+=1/30);
   }
  };
  r.dispatch({points:10,spot:{x:p.x,z:p.z,y:p.y,yaw:0,vx:0,vz:0}});
  step(18);if(!r.searching||!document.querySelector('#pursuitStatus').textContent.includes('Spotting'))throw Error('instant recognition or no warning');
  step(1,-20);step(18);if(!r.searching||r.lost<1.2)throw Error('broken sight carried over');
  step(11);if(r.searching||r.lost)throw Error('no chase');
  life.patrols.length=0;
  step(239,-20);if(r.searching||r.lost||!p.wanted)throw Error('Brief loss of sight ended an active chase');
  step(1);if(r.searching||r.lost)throw Error('Police failed to regain sight during pursuit');
  step(239,-20);if(r.searching||r.lost)throw Error('Regaining sight did not renew pursuit');
  step(2,-20);if(!r.searching||!p.wanted)throw Error('Police failed to start searching after losing sight');
  step(330,-20);if(!r.searching||!p.wanted)throw Error('Police stopped searching too soon');
  step(330,-20);if(p.wanted)throw Error('Player could not escape after staying out of sight');
  const look={outfit:0,hair:0,watch:false};
  const recognition=(stars,change,d=25,storeIdentity=null)=>{
   r.reset();Object.assign(p,{mode:0,appearance:{...look,...change}});
   r.dispatch({points:stars===5?750:stars===4?375:10,spot:{x:p.x,z:p.z,y:p.y,yaw:0,vx:0,vz:0,mode:0,look:storeIdentity==='witness'?null:look,storeIdentity}});
   for(const c of r.units)c.model.visible=false;
   car.model.position.set(p.x,p.y,p.z+d);car.model.rotation.y=0;car.model.visible=true;
   let frames=0;
   while(frames<100&&!r.scan(false,1/30))frames++;
   return frames;
  };
  recognition(5,{outfit:2},25,'camera');
  const clues=r.heatClues();
  if(!clues.some(clue=>clue.key==='camera'&&clue.changed))throw Error('CCTV clue did not reflect a changed outfit');
  r.reset();
  if(r.heatClues().length)throw Error('Heat clues survived a cleared wanted level');
  const plain=recognition(1,{}),changed=recognition(1,{outfit:2}),minor=recognition(1,{hair:1});
  const high=recognition(4,{hair:1}),elite=recognition(5,{outfit:2}),near=recognition(1,{outfit:2},-6);
  if(!(near<plain&&plain<minor&&minor<changed&&high===plain&&elite<changed))throw Error('Recognition frames '+[plain,changed,minor,high,elite,near]);
  const camera=recognition(1,{},25,'camera'),witness=recognition(1,{},25,'witness');
  if(!(camera===plain&&witness>camera))throw Error('Camera and witness identification frames '+[camera,witness]);
  const ob=test.city.obstacle;test.city.obstacle=()=>100;
  if(recognition(1,{},-6)<100)throw Error('Saw through wall');
  test.city.obstacle=ob;
  r.reset();p.appearance={...look};life.footTargets.length=0;
  life.footTargets.push({x:p.x+1,z:p.z,y:p.y,ped:{},fx:-1,fz:0});
  const origin={x:p.x,z:p.z};
  if(!p.reportCrime(10))throw Error('Missing report');
  p.x+=320;p.appearance={...look,outfit:2};
  let closest=Infinity;
  for(let i=0;i<240;i++){
   r.update(1/30,t+=1/30);
   if(car.model.visible)closest=Math.min(closest,Math.hypot(car.x-origin.x,car.z-origin.z));
  }
  if(closest>10||r.lastSeen.look.outfit!==0||r.lastSeen.x!==origin.x||!r.searching)throw Error('Wrong report '+JSON.stringify([r.lastSeen,closest]));
  const spot={...r.lastSeen};
  r.reset();
  r.dispatch({points:40,spot});
  if(p.wanted!==1)throw Error('Two stars arrived before 60 crime points');
  r.dispatch({points:20,spot});
  if(p.wanted!==2)throw Error('Two stars did not arrive at 60 crime points');
  const cruisers=r.units.slice(0,2);
  for(const c of cruisers){
   Object.assign(c,{x:spot.x,y:spot.y,z:spot.z,yaw:spot.yaw,speed:0});
   c.model.position.set(c.x,c.y,c.z);c.model.visible=true;
  }
  r.update(1/30,t+=1/30);
  const [first,second]=cruisers.map(c=>c.searchTarget);
  if(!first||!second||Math.hypot(first.x-second.x,first.z-second.z)<10)throw Error('Cruisers did not split the search');
  r.update(1/30,t+=1/30);
  if(car.searchTarget!==first)throw Error('Cruiser abandoned a search waypoint early');
  r.reset();
  const backup=r.units[1],city=test.city;
  p.mode=1;p.wanted=3;p.crashed=false;
  let intercept;
  const roads=city.streets.filter(road=>!road.path&&road.len>34&&Math.hypot(road.x1-origin.x,road.z1-origin.z)<260);
  for(const segment of roads){
   const heading=Math.atan2(segment.dx*(segment.dir||1),-segment.dz*(segment.dir||1));
   const start=city.nearest((segment.x1+segment.x2)/2,(segment.z1+segment.z2)/2,heading);
   const x=Math.sin(start.yaw),z=-Math.cos(start.yaw);
   Object.assign(p,{x:start.x,y:city.ground(start.x,start.z),z:start.z});
   Object.assign(r.lastSeen,{x:p.x,y:p.y,z:p.z,vx:x*15,vz:z*15,mode:1});
   for(const side of [-1,1]){
    for(const lead of [40,90,125]){
     const road=city.nearest(start.x+x*lead+z*side*59,start.z+z*lead-x*side*59,start.yaw);
     Object.assign(backup,road,{y:p.y,stuck:0,speed:0,nextIntercept:0});
     const distance=Math.hypot(backup.x-p.x,backup.z-p.z);
     if(r.interceptTarget(car,t,distance))throw Error('Lead cruiser abandoned the chase');
     if(r.interceptTarget(backup,t,distance)){intercept=backup.intercept;break}
    }
    if(intercept)break;
   }
   if(intercept)break;
  }
  if(!intercept)throw Error('No alternate road intercept found');
  backup.model.visible=true;
  const initialDistance=Math.hypot(backup.x-intercept.goal.x,backup.z-intercept.goal.z);
  for(let i=0;i<150;i++)r.drive(backup,1/30,t+=1/30);
  const interceptDistance=Math.hypot(backup.x-intercept.goal.x,backup.z-intercept.goal.z);
  if(intercept.index<2)throw Error('Backup did not follow street waypoints '+JSON.stringify({initialDistance,interceptDistance,index:intercept.index,active:backup.intercept===intercept,stuck:backup.stuck,path:intercept.path.map(({x,z})=>[x,z]),car:[backup.x,backup.z]}));
  p.mode=0;r.interceptTarget(backup,t,100);
  if(backup.intercept)throw Error('Backup kept intercept after player exited the car');
  r.reset();
  const nearest=city.nearest,ground=city.ground,obstacle=city.obstacle,network=navigationNetwork;
  const position={x:p.x,y:p.y,z:p.z};
  try{
   city.nearest=(x,z)=>z<-145?{x,z,yaw:Math.PI}:null;
   city.ground=()=>0;city.obstacle=()=>0;
   navigationNetwork=()=>dest=>car=>[
    {x:car.x,z:car.z},{x:-18,z:car.z},{x:-18,z:dest.z},dest
   ];
   const squad=r.units.slice(1,3);
   const setup=()=>{
    r.reset();
    Object.assign(p,{x:0,y:0,z:0,vx:0,vz:-20,grounded:true,wanted:3,lifeMode:false,mode:1});
    Object.assign(r.lastSeen,{x:0,y:0,z:0,vx:0,vz:-20});
    squad.forEach((c,i)=>{
     Object.assign(c,{x:-42,y:0,z:-160-i*8,yaw:Math.PI/2,speed:0,stuck:0});
     c.model.visible=true;c.model.position.set(c.x,c.y,c.z);
    });
    r.roadblock(t,1/30);
   };
   setup();
   if(squad.some(c=>!c.blockOrder||c.blockUntil||c.x!==-42))throw Error('Backup did not receive a drive-to order');
   r.lastSeen.vz=20;
   r.roadblock(t+=1/30,1/30);
   if(squad.some(c=>c.blockOrder||c.blockUntil))throw Error('Roadblock did not cancel after player turned away');
   setup();
   const step=()=>{
    life.nearby.length=life.footAudio.length=0;r.roadblock(t+=1/30,1/30);
    for(const c of squad)r.drive(c,1/30,t);
    r.footPatrol(1/30,t);
   };
   for(let i=0;i<25;i++)step();
   if(squad.some(c=>c.x<=-41||c.blockUntil||c.strip?.visible))throw Error('Backup failed to drive with spike strips stowed');
   for(let i=0;i<330&&!squad.every(c=>c.blockDeploy);i++)step();
   if(squad.some(c=>!c.driver?.model.visible||c.blockUntil||c.strip?.visible))
    throw Error('Spike strip appeared before an officer stepped out');
   const officer=squad[0].driver;
   for(let i=0;i<130&&officer.phase!=='stripPlace';i++)step();
   if(officer.phase!=='stripPlace'||!officer.bundle.visible||squad[0].blockUntil)
    throw Error('Officer did not carry the strip to the placement spot');
   for(let i=0;i<150&&!squad.every(c=>c.blockUntil);i++)step();
   if(squad.some(c=>!c.blockUntil||!c.strip.visible||Math.abs(c.yaw-Math.PI/2)>.1||c.speed!==0))
    throw Error('Backup did not park across the street '+JSON.stringify(squad.map(c=>({x:c.x,z:c.z,yaw:c.yaw,speed:c.speed,phase:c.blockOrder?.index}))));
   const b=squad[0],pose={x:p.x,z:p.z,yaw:p.yaw,vx:p.vx,vz:p.vz,flatTires:p.flatTires,tireMask:p.tireMask};
   const cx=Math.cos(b.yaw),sz=Math.sin(b.yaw);
   Object.assign(p,{x:b.x+4.58*cx,z:b.z+4.58*sz,yaw:b.yaw+Math.PI/2,vx:20*cx,vz:20*sz,flatTires:false,tireMask:0});
   r.roadblock(t+=1/30,1/30);
   if(p.tireMask!==3)throw Error('Only the front axle should hit first');
   p.x+=2.84*cx;p.z+=2.84*sz;
   r.roadblock(t+=1/30,1/30);
   if(p.tireMask!==15)throw Error('The rear axle did not hit the strip');
   Object.assign(p,pose);
   for(let i=0;i<210&&squad.some(c=>c.driver.phase!=='stripHold');i++)step();
   for(const c of squad){
    const {phase,model}=c.driver;
    const side=(model.position.x-c.x)*Math.cos(c.yaw)+(model.position.z-c.z)*Math.sin(c.yaw);
    if(phase!=='stripHold'||!model.visible||side>=-1.5||!c.strip.visible)
     throw Error('Officer did not take cover on the far side of the cruiser');
   }
   for(const c of squad)c.blockUntil=t-.01;
   for(let i=0;i<270&&squad.some(c=>c.driver.model.visible);i++)step();
   if(squad.some(c=>c.driver.model.visible||c.strip.visible))
    throw Error('Officers did not leave cover and stow the expired roadblock');
  }finally{
   Object.assign(city,{nearest,ground,obstacle});
   navigationNetwork=network;
   Object.assign(p,position);
   r.reset();
  }
  const times=[];
  for(const lifeMode of [true,false]){
   const row=[];
   for(const stars of [1,2,3,4,5]){
    r.reset();Object.assign(p,{lifeMode,wanted:stars,mode:1,y:600});
    let f=0;
    while(p.wanted&&f<1800){
     for(const a of r.aircraft)a.model.visible=false;
     life.nearby.length=0;r.update(1/30,t+=1/30);f++;
    }
    row.push(Math.round(f/30));
   }
   times.push(row);
  }
  return {times,plain,changed,minor,high,elite,near,closest,interceptDistance};
 });
 console.log('Uninterrupted recognition, broken sight, search seconds',result);
 assert.deepEqual(result.times,[[16,21,26,18,22],[20,24,28,18,22]]);
 await page.evaluate(()=>{
  const {p,pursuit:r,world,doors,city,life,render}=test;
  const site=doors.find(a=>a.kind==='Hotel');
  const obstacle=city.obstacle;
  let time=0;
  const tick=()=>r.update(.1,time+=.1);
  r.enable(true);
  life.patrols.length=0;
  const setup=(points)=>{
   r.reset();
   Object.assign(p,{x:site.x,y:site.y,z:site.z,mode:0});
   r.dispatch({points,spot:{x:p.x,y:p.y,z:p.z,yaw:0,vx:0,vz:0}});
   for(const unit of r.units)unit.model.visible=false;
  };
  try{
   setup(750);
   city.obstacle=()=>100;
   world.enter(site);
   for(let i=0;i<180;i++)render(.1);
   if(p.wanted!==5||!p.chaseNote.includes('Hiding indoors'))throw Error('Indoor hideout skipped or cleared five stars too early');
   for(let i=0;i<10;i++)render(.1);
   if(p.wanted)throw Error('Five stars did not clear in a hideout');
   world.leave();
   if(world.inside)throw Error('Could not exit test hideout');
   setup(375);
   city.obstacle=()=>0;
   const cruiser=r.units[0];
   cruiser.model.position.set(p.x,p.y,p.z+6);
   cruiser.model.rotation.y=0;cruiser.model.visible=true;
   world.enter(site);
   for(let i=0;i<200;i++)render(.1);
   if(p.wanted!==4||!p.chaseNote.includes('know this entrance'))throw Error('Witnessed entry worked as a hideout');
   world.leave();
   if(world.inside)throw Error('Could not exit watched hideout');
   setup(750);
   city.obstacle=()=>100;
   p.x+=240;
   tick();
   if(!p.chaseNote.includes('Outside search area'))throw Error('Search perimeter gave no feedback');
   for(let i=1;i<230;i++)tick();
   if(p.wanted)throw Error('Five stars did not clear outside the search perimeter');
  }finally{city.obstacle=obstacle;r.reset()}
 });
};
