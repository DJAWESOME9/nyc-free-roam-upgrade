'use strict';
function boot(){
 const canvas=$('game'),renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor(0xa4ccde);
 // Phones drop their copy of the city after upload, so a lost context needs a reload.
 if(matchMedia('(pointer:coarse)').matches)canvas.addEventListener('webglcontextrestored',()=>location.reload());
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,innerWidth/innerHeight,.19,17500);
 const fifthPreview=realNY&&new URLSearchParams(location.search).has('fifth');
 const atmosphere=makeAtmosphere(scene,renderer,camera),city=(realNY?realCity:createCity)(scene,renderer,atmosphere,fifthPreview);
 const weather=weatherSystem(scene,camera,atmosphere);
 if(!realNY)createLiberty(scene);
 const models=[createWalker(),createCar(),createHelicopter()];models.forEach(a=>scene.add(a));models.forEach((a,i)=>a.visible=i==2);
 const cuffShape=new T.TorusGeometry(.052,.012,8,20);
 const cuffMetal=new T.MeshStandardMaterial({color:0xb8c5ce,metalness:.5,roughness:.28});
 const wristCuffs=models[0].sockets.hands.map(hand=>{
  const cuff=new T.Mesh(cuffShape,cuffMetal);
  cuff.name='Police handcuff';cuff.position.z=.035;cuff.visible=false;hand.add(cuff);
  return cuff;
 });
 const cuffLink=new T.Mesh(new T.CylinderGeometry(.009,.009,1,8),cuffMetal);
 cuffLink.visible=false;scene.add(cuffLink);
 const cuffFrom=new T.Vector3(),cuffTo=new T.Vector3(),cuffDirection=new T.Vector3(),cuffUp=new T.Vector3(0,1,0);
 const escapeCard=$('escapeCard'),escapeButton=$('escapeButton'),escapeMeter=$('escapeMeter');
 const escapeKey=$('escapeKey');
 function escapeProgress(){
  if(p.jackGrapple&&transfer?.driver?.jack)return [transfer.driver,6,transfer.driver.deadline,3.4];
  const grip=pursuit.escapeGrip();
  return grip?[grip,7,grip.until,grip.window]:null;
 }
 function updateEscapeCard(){
  const progress=!p.paused&&p.health&&!p.crashed&&escapeProgress();
  escapeCard.hidden=!progress;
  if(!progress)return;
  const [grip,total,deadline,duration]=progress;
  const pressure=grip.taps>=total?total:escapePressure(grip,t);
  const timeLeft=clamp((deadline-t)/duration,0,1);
  escapeCard.style.setProperty('--fill',pressure/total+'turn');
  escapeCard.style.setProperty('--time',timeLeft+'turn');
  escapeCard.classList.toggle('urgent',timeLeft<.28);
  const key=controls.name('KeyG');
  if(escapeKey.textContent!==key)escapeKey.textContent=key;
  escapeMeter.max=total;
  escapeMeter.value=pressure;
 }
 function tryEscape(){
  if(p.paused||!p.health||p.crashed)return;
  if(transfer)p.breakDriverGrip();
  else pursuit.resist();
  updateEscapeCard();
 }
 escapeButton.addEventListener('click',tryEscape);
 function updateArrestVisuals(){
  updateEscapeCard();
  const cuffed=!!p.cuffed&&p.mode===0&&p.health>0;
  $('arrestScreen').hidden=!cuffed||!p.arrested||p.paused;
  for(const [index,cuff] of wristCuffs.entries()){
   const hand=models[0].sockets.hands[index];
   if(cuff.parent!==hand)hand.add(cuff);
   cuff.visible=cuffed;
  }
  cuffLink.visible=cuffed;
  if(!cuffed)return;
  wristCuffs[0].getWorldPosition(cuffFrom);
  wristCuffs[1].getWorldPosition(cuffTo);
  cuffDirection.subVectors(cuffTo,cuffFrom);
  cuffLink.position.copy(cuffFrom).lerp(cuffTo,.5);
  cuffLink.scale.y=cuffDirection.length();
  cuffLink.quaternion.setFromUnitVectors(cuffUp,cuffDirection.normalize());
 }
 const sonic=createSonicBurst(atmosphere.uniforms.noiseTex);
 const helicopter=models[2],fleet=planeTypes.map(type=>type.make());
 const paintKey='nyc.helicopterPaint';
 let helicopterPaint='factory';
 try{
  const saved=localStorage.getItem(paintKey);
  if(Object.hasOwn(helicopterPaints,saved))helicopterPaint=saved;
 }catch{}
 helicopter.userData.setPaint(helicopterPaints[helicopterPaint].color);
 function paintHelicopter(id){
  helicopterPaint=id;
  helicopter.userData.setPaint(helicopterPaints[id].color);
  try{localStorage.setItem(paintKey,id)}catch{}
 }
 for(const plane of fleet){plane.visible=false;scene.add(plane)}
 function aircraft(airport){
  models[2].visible=false;
  p.jetSize=airport?.jetSize||0;
  models[2]=airport?fleet[p.jetSize]:helicopter;
  p.plane=airport;
  p.afterburner=false;
 }
 // Aircraft can be called from a terminal, the phone, or a pilot job.
 // Check the player position and inventory at the actual point of launch.
 function currentAirport(){
  if(realNY||!p.health||p.crashed||p.ride||!p.grounded||Math.abs(p.y) > 1.5)return null;
  return airfield(p.x,p.z)||null;
 }
 function ownsAircraft(size){
  const item=aircraftCatalog[size+1];
  return !!item&&(!p.lifeMode||world.has(item.name));
 }
 function takeoff(request,duty=false){
  if(world.onHeist)return notifyPlayer('Finish the getaway first');
  if(!duty&&world.job)return notifyPlayer('Clock out before changing aircraft');
  const size=request.jetSize??0;
  const a=p.lifeMode?currentAirport():request;
  if(!a||a.code!==request.code||!ownsAircraft(size)){
   notifyPlayer(!ownsAircraft(size)?'Buy this aircraft in Phone › Aircraft':'Go to an airport to call your aircraft');
   return false;
  }
  if(p.mode===1&&!world.job)parkCurrentCar();
  aircraft(size===-1?null:{...a,jetSize:size});
  const yaw=a.dir*PI/2;
  Object.assign(p,{mode:2,x:a.x-a.dir*948,z:a.z,y:.03,yaw,view:yaw,orbit:0,pitch:0,zoom:1,close:false});
  restart();refreshPicker();
  if(p.lifeMode)notifyPlayer(a.code+' · '+aircraftCatalog[size+1].name+(size<0?' · E to lift off':' · Accelerate, then lift at 72 mph'));
  return true;
 }
 const picker=document.createElement('div');
 picker.id='planePicker';picker.className='glass';picker.hidden=true;
 picker.setAttribute('role','group');picker.setAttribute('aria-label','Choose plane');
 const canChoose=()=>!p.workName&&p.plane&&!p.plane.stolen&&p.grounded&&!p.paused&&!p.crashed&&p.health>0&&Math.abs(p.speed)<1&&currentAirport();
 function choosePlane(jetSize){
  const airport=canChoose();
  if(!airport||jetSize===p.jetSize||!ownsAircraft(jetSize))return;
  aircraft({...airport,jetSize});models[2].visible=true;refreshPicker();
 }
 function refreshPicker(){
  picker.hidden=!canChoose();
  if(p.lifeMode&&!picker.hidden)picker.hidden=aircraftCatalog.slice(1).filter((_,i)=>ownsAircraft(i)).length<2;
  if(!picker.hidden)Array.from(picker.children).forEach((b,i)=>{
   b.hidden=!ownsAircraft(i);
   if(b.getAttribute('aria-pressed')!==String(i===p.jetSize))b.setAttribute('aria-pressed',String(i===p.jetSize));
  });
 }
 aircraftCatalog.slice(1).forEach(({name},i)=>{
  const button=document.createElement('button');button.textContent=name;
  button.onclick=()=>choosePlane(i);picker.appendChild(button);
 });
 document.body.appendChild(picker);
 const scenery=cityDetails(scene,city);
 const leaves=createLeaves(scene,[...city.trees,...city.extraTrees]);
 const ferry=ferryService();
 const life=createLife(scene,city.roads,city.bridges,city.rampPaths,city),street=createStreet(scene,city,atmosphere.uniforms.nightT,
  (kind,origin,speed)=>sound.garbageImpact(kind,origin,audioListener(),speed)),harbor=realNY?()=>{}:createHarbor(scene,ferry);
 let lastTrafficShout=-Infinity;
 life.onTrafficDodge=(origin,time)=>{
  if(time-lastTrafficShout<3)return;
  const distance=Math.hypot(origin.x-p.x,origin.z-p.z);
  if(worldLine('civilian',2,distance,origin))lastTrafficShout=time;
 };
 const fx=createImpactFX(scene,city,blastKnockback),spray=pondSpray(scene);
 const keys=new Set(),touchKeys=new Map(),sound=soundEngine(multiplayer,soundBlocked,soundSpace,soundSurface,syncActivityAudio),v=new T.Vector3(),aim=new T.Vector3();
 const chatter=streetChatter($('streetChatter'),walkerChat);
 function openingHeading(){return -.792-clamp((1.33-innerWidth/innerHeight)*.38,0,.32)}
 const start={x:1230,z:2060,y:201,yaw:-.19,view:openingHeading(),orbit:openingHeading()+.19,pitch:0,mode:2,zoom:1,speed:0,vy:0,roll:0,tilt:0,steer:0,close:false};
 if(realNY){
  const at=city.start||city.intersections[0],point=city.nearest(at.x,at.z,0);
  Object.assign(start,{...point,mode:1,y:0,view:point.yaw,orbit:0});
  models.forEach((m,i)=>m.visible=i===1);
 }
 if(fifthPreview){
  const {x,z}=city.start;
  const road=city.closest(x,z,true).r;
  const alongX=road.dx/road.len,alongZ=road.dz/road.len;
  const direction=Math.hypot(road.x1-x,road.z1-z)<2?1:-1;
  for(const side of [-1,1]){
   const offset=side*(road.width*.5+1.25);
   const sx=x+alongX*direction*15-alongZ*offset;
   const sz=z+alongZ*direction*15+alongX*offset;
   if(!city.onLand(sx,sz)||city.obstacle(sx,sz,.35)>0)continue;
   const yaw=Math.atan2(alongX*direction,-alongZ*direction);
   const orbit=-side*direction*.32;
   Object.assign(start,{x:sx,z:sz,yaw,view:yaw+orbit,orbit,mode:0});
   break;
  }
 }
 const streetStart=realNY?start:{...start,x:1160,y:0,z:1220.5,yaw:-PI/2,view:-PI/2,orbit:0,mode:1};
 const lifeMode=savedLifeMode();
 const p={...(lifeMode?streetStart:start),lifeMode,paused:false};
 const footHeight=city.soleHeight||((x,z)=>city.ground(x,z,p.y));
 models.forEach((m,i)=>m.visible=i===p.mode);let t=0,first=true,drag=null,stickX=0,stickY=0,interact=0,ui;
 city.lampPosts=street.lampPosts;city.hydrants=street.hydrants;city.props.push(...street.props); p.health=100;let hitUntil=0,healAt=0,fatalSource=null;
 let lastHealth=100;
 const hurtFlash=document.createElement('div');hurtFlash.id='hurtFlash';hurtFlash.setAttribute('aria-hidden','true');document.body.appendChild(hurtFlash);
 function flashDamage(){
  if(p.health<lastHealth-.5)hurtFlash.animate([{opacity:Math.min(1,.55+(lastHealth-p.health)/60)},{opacity:0}],{duration:700,easing:'ease-out'});
  lastHealth=p.health;
 }
 function hurt(amount,source){
  if(!p.health||t<hitUntil||amount<1)return;
  p.health=Math.max(0,p.health-Math.ceil(amount));hitUntil=t+.9;healAt=t+5;
  if(!p.health)startDeath(source);
 }
 function startDeath(source){
  p.downUntil=t+2;
  fatalSource=Number.isFinite(source?.x)&&Number.isFinite(source?.z)?{x:source.x,z:source.z}:null;
 }
 function blastKnockback(x,y,z){
  if(p.mode!==0||!p.health||p.paused||p.ride||p.boat||transfer||world.room||world.busy||multiplayer.ride)return;
  const dx=p.x-x,dz=p.z-z,horizontal=Math.hypot(dx,dz);
  const distance=Math.hypot(horizontal,p.y+.8-y),strength=1-distance/8;
  if(strength<=0||soundBlocked({x,y,z},{x:p.x,y:p.y,z:p.z,room:null}))return;
  const force=strength**1.25;
  if(p.skate)skate.leave();
  physics.knockDown(horizontal>.01?dx/horizontal:-Math.sin(p.yaw),
   horizontal>.01?dz/horizontal:Math.cos(p.yaw),.9+12*force,.35+5.4*force);
 }
 // Five quiet seconds after the last hit, health creeps back and the bar glows.
 function recoverHealth(dt){
  const regaining=p.health>0&&p.health<100&&!p.crashed&&t>=healAt;
  if(regaining)p.health=Math.min(100,p.health+dt*1.5);
  $('health').classList.toggle('regen',regaining);
 }
 function shootDown(){
  if(p.mode!==2||p.crashed||!p.health)return;
  p.crashed=true;
  crash({...p,water:false});
 }
 life.vehicleFX={
  smoke:(x,y,z,...args)=>{if(Math.hypot(x-p.x,y-p.y,z-p.z)<145)fx.engineSmoke(x,y,z,...args)},
  hiss:(x,y,z,level,length)=>sound.vehicleHiss({x,y,z},audioListener(),level,length),
  spark:fx.spark,glass:fx.glass,fuelStreak:fx.fuelStreak,
  explode:(x,y,z,vx,vy,vz)=>{
   const distance=Math.hypot(x-p.x,y-p.y,z-p.z);
   if(distance<210)fx.blast(x,y,z,vx,vy,vz);
   if(distance<130){
    sound.blast(false,{x,y,z},audioListener());
    streetIncident({x,y,z},'blast',.85,false);
   }
  }
 };
 const pursuit=createPursuit(scene,city,p,life,hurt,shootDown,(strength,origin)=>worldGunshot(origin,strength,strength>=.3?2:undefined,false),worldLine,origin=>sound.policeRadio(origin,audioListener()),policeVehicle,()=>doors,life.vehicleFX);
 let pedestrianReaction=null,lastPedestrianLine=-Infinity,pedestrianLine=0;
 life.onPedestrianHit=(fatal,contact)=>{
  if(fatal)p.reportMurder();
  else p.reportCrime(22,false,null,false,0,pursuit.citations.collision);
  if(!contact)return;
  sound.hit(clamp(contact.strength/32,.06,1));
  if(contact.strength>=5&&t-lastPedestrianLine>=3&&
    (!pedestrianReaction||contact.strength>pedestrianReaction.strength)){
   pedestrianReaction={...contact,expires:t+1.3};
  }
 };
 life.driverLine=worldLine;
 life.onWalkerBump=walkerBump;
 life.driverNotice=notifyPlayer;
 life.driverFooting=seatFooting;
 life.driverReport=pursuit.driverReport;
 const stands=airportStands(scene,p);
 city.parkedAircraft=stands.stands;
 function stealPlane(bay){
  if(world.job||world.onHeist||stands.nearby()!==bay)return;
  const yaw=bay.airport.dir*PI/2;
  aircraft({...bay.airport,jetSize:bay.jetSize,stolen:bay.id});
  Object.assign(p,{mode:2,x:bay.x,z:bay.z,y:.03,yaw,view:yaw,orbit:0,pitch:0,zoom:1,close:false});
  world.clearGPS();restart();stands.update(t);refreshPicker();
  notifyPlayer(planeTypes[bay.jetSize].name+' stolen · W to accelerate · E to lift at 72 mph');
 }
 const parkLife=realNY?()=>{}:createParkLife(scene,city,p,life);
 const jumpKey='nyc.longestJumpFeet';
 let jumpBest=0,jumpUntil=0;
 try{jumpBest=Math.max(0,Number(localStorage.getItem(jumpKey))||0)}catch{}
 const record=$('jumpBest'),jumpResult=$('jumpResult');
 function showRecord(){record.textContent='BEST JUMP  '+jumpBest.toFixed(1)+' ft'}
 showRecord();
 function landed(metres,seconds){
  const feet=Math.round(metres/.3048*10)/10;
  const improved=feet>jumpBest;
  if(improved){
   jumpBest=feet;showRecord();
   try{localStorage.setItem(jumpKey,String(feet))}catch{}
  }
  $('jumpTitle').textContent=improved?'NEW LONGEST JUMP':'STUNT JUMP';
  $('jumpStats').textContent=feet.toFixed(1)+' ft  ·  '+seconds.toFixed(2)+' s airborne';
  jumpUntil=t+4.5;jumpResult.hidden=false;
 }
 const repairs=buildingRepairs(scene,city,p,notifyPlayer,life,fx,impact);
 const missiles=airMissiles(scene,camera,city,p,pursuit,fx,sound,life,harbor,repairs,()=>models[2],worldGunshot,worldBulletImpact);
 const physics=createPhysics(city,p,life,{building:(ob,speed)=>repairs.hit(ob,p.x,p.y,p.z,speed,t),allowed,impact,crash,hurt,landed});
 const respawnTime=2.95,history=[],crashEye=new T.Vector3();
 let shake=0,recordAt=0,queuedJump=false,sid;
 const shadow=makeRotorShadow();
 function makeRotorShadow(){
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d'),gradient=g.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'#030b15dd');gradient.addColorStop(.41,'#051324aa');gradient.addColorStop(1,'#09111e00');
  g.fillStyle=gradient;g.fillRect(0,0,128,128);
  const s=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
  s.visible=false;scene.add(s);return s;
 }
 function updateShadow(){
  const h=Math.max(0,p.clearance);
  shadow.visible=p.mode===2&&!p.crashed&&h<36;
  if(!shadow.visible)return;
  const br=city.crossing(p.x,p.z);
  const floor=p.y-h,angle=br&&Math.abs(br.heightAt(p.x)-floor)<1?Math.atan((br.heightAt(p.x+1)-br.heightAt(p.x-1))*.5):0;
  shadow.position.set(p.x,floor+.053,p.z);shadow.rotation.set(-PI/2,0,angle,'ZXY');shadow.rotateZ(-p.yaw);
  shadow.scale.set(4.4+h*.35,8.9+h*.23,1);shadow.material.opacity=.84*Math.pow(1-h/36,2);
 }
 // A hard hit on a motorcycle puts the rider on the road, once physics has finished.
 let thrown=false;
 const riding=()=>!!garageCars[p.carStyle||0].bike&&!p.workName;
 function throwRider(){
  thrown=false;
  if(p.mode!==1||p.crashed||!p.health||transfer||p.ride||world.job||!riding())return;
  const {vx,vz}=p,speed=Math.hypot(vx,vz),yaw=p.yaw;
  parkCurrentCar();
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  let x=p.x,z=p.z;
  for(const side of [-1,1]){const nx=p.x+side*1.5*c,nz=p.z+side*1.5*s;if(allowed(nx,nz,0)){x=nx;z=nz;break}}
  Object.assign(p,{mode:0,x,z,close:false,orbit:0,pitch:0,view:p.yaw});
  restart();p.flatTires=false;
  physics.knockDown(speed>.1?vx/speed:Math.sin(yaw),speed>.1?vz/speed:-Math.cos(yaw),
   clamp(speed*.56,2,12),clamp(speed*.13,1.3,4.2));
  notifyPlayer('Thrown off the bike');
 }
 function impact(hit){
  const {x,y,z,vx,vy,vz,strength,localX,localZ,glassShock,other,impactSpeed,slide,profile}=hit;
  life.collisionDamage(hit);life.onCruiserCollision(hit,t);
  if(impactSpeed>=6){
   const confirmed=pursuit.reportPatrolCollision(other);
   streetIncident(hit,'crash',Math.min(1,impactSpeed/34),!confirmed);
  }
  if(strength>0)hurt(p.police?Math.min(5,Math.ceil(5*strength)):strength*65);
  models[1].userData.damageHit(localX,localZ,strength,glassShock,null,profile);
  if(strength>.3&&p.mode===1&&riding())thrown=true;
  fx.spark(x,y,z,vx,vy,vz,Math.min(1,Math.max(strength*1.25,(profile?.scrape||0)*.5)));
  if(!(riding()||p.workRig)){
   const front=localZ< -0.9,rearQuarter=Math.abs(localX)>.5&&localZ>.9;
   if(front&&strength>=.14)p.radiatorLeak=true;
   if(rearQuarter&&strength>=.34){
    if(p.fuelLeak)vehicleDamage.ignite(p,t,2.2);
    else{p.fuelLeak=true;notifyPlayer('Fuel tank leaking')}
   }
   if(front&&strength>=.45&&(p.fuelLeak||(p.crashDamage?.engine||0)>=.78&&Math.random()<.35)){
    vehicleDamage.ignite(p,t,4.5);
   }
   if(strength>.16){
    const stage=p.heat?.fireAt!=null?'fire':localZ< -0.7?'steam':'smoke';
    fx.engineSmoke(x,y+.25,z,vx*.25,vz*.25,stage,Math.min(1,.35+strength));
   }
   if(glassShock>.22)fx.glass(x,y+.38,z,vx,vz,Math.min(1,glassShock*1.15));
  }
  if(hit.impactKind!=='garbage')sound.crashImpact(impactSpeed,slide,riding()||p.workRig?0:glassShock);
  shake=Math.max(shake,Math.min(.25,.038+strength*.48));
 }
 function crash(hit){
  const {x,y,z,vx,vy,vz,water,destroyedVehicle}=hit;
  if(p.lifeMode&&p.mode===1){p.damage=1;p.disabled=true;if(water)p.burned=true;world.rememberCar()}
  if(p.mode===2||destroyedVehicle){
   // Vehicle destruction is fatal even during hit immunity.
   p.health=0;p.downUntil=t+respawnTime;
   p.speed=p.vx=p.vy=p.vz=p.throttle=0;
   pursuit.reset();
  }else hurt(p.police&&p.mode===1?5:75);
  crashEye.copy(camera.position);p.recoverIn=respawnTime;p.waterImpact=water;
  streetIncident(hit,'crash',Math.min(1,Math.hypot(vx,vy,vz)/34),false);
  fx.blast(x,y,z,vx,vy,vz,water);sound.crashImpact(Math.hypot(vx,vy,vz),0,0,water);sound.blast(water);
  clear();shake=.44;
 }
 const rideButton=document.createElement('button');rideButton.id='interactButton';
 rideButton.style.cssText='position:fixed;left:50%;bottom:22%;transform:translateX(-50%);z-index:6;padding:12px 20px;background:#ffbf47;color:#142034;font-weight:bold;border-radius:20px';
 rideButton.hidden=true;document.body.appendChild(rideButton);
 function nearbyRide(){
  return !realNY&&p.mode===0&&(ferry.nearby(p,t)||attractions.find(r=>Math.hypot(p.x-r.x,p.z-r.z)<17));
 }
 function board(){
  if(world.onHeist)return notifyPlayer('Finish the getaway first');
  if(p.paused||!p.health||p.crashed||p.restrained||p.knockdown||transfer||bodyLoot||p.towing||multiplayer.ride||world.busy)return;
  if(p.ride?.ferry){
   if(p.lifeMode)return;
   ferry.skip(t);if(ferry.update(t,p))restart();return;
  }
  if(p.ride){
   const r=p.ride;
   Object.assign(p,{x:r.x,z:r.z,yaw:0,view:0,orbit:0,pitch:0,close:false});
   restart();return;
  }
  const r=nearbyRide();if(!r)return;
  if(r.berth){
   if(ferry.isPursuing())return notifyPlayer('Get away from the ferry guard first');
   if(!world.shopPay(ferryFare,'Ferry fare'))return;
   clear();ferry.start(r,t,p);return;
  }
  if(!world.pay(12,'Ride ticket'))return;
  clear();r.start(t);
  Object.assign(p,{ride:r,close:true,orbit:0,pitch:0,yaw:PI,view:PI,speed:0,vx:0,vz:0,vy:0});
 }
 const chute=parachuteModel(scene),cars=[models[1]];
 const status=document.createElement('div');
 status.style.cssText='position:fixed;left:50%;top:14%;transform:translateX(-50%);border-radius:18px;background:#142434df;color:white;padding:8px 15px;z-index:5;pointer-events:none;text-align:center;font:bold 14px sans-serif';
 status.hidden=true;document.body.append(status);
 let delayedSteer=0;
 let drinks=0,nextDrink=0,soberAt=0,notice='',noticeEnd=0,boats=null,casino=null,bounty=null,skate=null,packages=null;
 // Pause stops rendering. Any audio outside the city mixer must receive
 // pause, mute and visibility changes directly rather than in update().
 function syncActivityAudio(audible){
  skate?.syncAudio?.(audible);boats?.syncAudio?.(audible);casino?.syncAudio?.(audible);window.liftSyncAudio?.(audible);
 }
 function notifyPlayer(text){notice=text;noticeEnd=t+3}
 function landedRoof(){
  return !p.plane&&p.mode===2&&p.grounded&&p.y>city.ground(p.x,p.z)+1&&Math.abs(city.obstacle(p.x,p.z,1.26)-p.y)<.3;
 }
 function parkedModel(a){return a.plane?fleet[a.plane.jetSize]:helicopter}
 function nearAircraft(){
  const a=p.parkedAircraft;
  return a&&p.mode===0&&p.grounded&&!p.chute&&Math.abs(p.y-a.y)<1.4&&Math.hypot(p.x-a.x,p.z-a.z)<a.radius;
 }
 function boardAircraft(){
  const a=p.parkedAircraft;
  if(!nearAircraft())return world.findAircraft(a);
  aircraft(a.plane);
  Object.assign(p,{mode:2,x:a.x,y:a.y,z:a.z,yaw:a.yaw,view:a.yaw,pitch:0,orbit:0,zoom:1,close:false});
  restart();notifyPlayer(a.name+' · Ready to fly');
 }
 function exitAircraft(drive=false){
  if(!p.grounded||Math.max(Math.abs(p.speed),Math.hypot(p.vx,p.vz))>1){
   if(drive&&parkedCar)world.findCar(parkedCar);
   return notifyPlayer('Land and stop before leaving the aircraft');
  }
  const roof=landedRoof(),plane=p.plane;
  const side=plane?[3.4,5.5,7,3.2,3.2][p.jetSize]:3;
  const spot={x:p.x,y:p.y,z:p.z,yaw:p.yaw,plane,roof,radius:side+1.7,name:plane?planeTypes[p.jetSize].name:'helicopter'};
  for(const angle of [0,PI,-PI/4,5*PI/4,PI/4,3*PI/4,-PI/2,PI/2]){
   const a=p.yaw+angle,x=p.x+side*Math.cos(a),z=p.z+side*Math.sin(a);
   const y=roof?city.obstacle(x,z):city.ground(x,z,p.y);
   if(Math.abs(y-p.y)>.45||!roof&&(y<0||city.obstacle(x,z,.38)>y+.2||stands.blocks(x,z,.38)))continue;
   if(parkedCar&&Math.hypot(x-parkedCar.x,y-parkedCar.y,z-parkedCar.z)<2.7||
      life.nearby.some(v=>Math.hypot(v.x-x,v.y-y,v.z-z)<2.6))continue;
   p.parkedAircraft=spot;
   aircraft(null);
   Object.assign(p,{mode:0,x,y,z,view:p.yaw,pitch:0,orbit:0,zoom:1,close:false});
   restart(roof);
   if(drive&&parkedCar)return switchSeat(true);
   notifyPlayer(drive?'No parked car · Use the Garage':roof?'Walk to the edge to parachute · Return with '+controls.name('Digit3'):controls.name('Digit3')+' · Return to '+spot.name);
   return;
  }
  notifyPlayer('No clear exit · Move to a flat, open spot');
 }
 life.onPlayerVehicleShot=(lx,lz,strength,glassShock,bullet)=>{
  if(!models[1]||p.mode!==1||riding()||p.workRig)return;
  models[1].userData.damageHit(lx,lz,strength,glassShock,bullet);
  shake=Math.max(shake,Math.min(.14,.025+strength*.35));
 };
 function parkCurrentCar(){
  world.rememberCar();
  parkedCar=p.parkedVehicle={x:p.x,y:p.y,z:p.z,yaw:p.yaw,damage:p.damage,crashDamage:p.crashDamage,heat:p.heat,burnUntil:p.burnUntil,burned:p.burned,disabled:p.disabled,flatTires:p.flatTires,tireMask:p.tireMask||0,fuelLeak:!!p.fuelLeak,radiatorLeak:!!p.radiatorLeak,wreckKind:p.wreckKind||null,tilt:p.tilt,roll:p.roll,plate:p.vehiclePlate};
 }
 let parkedCar=null,transfer=null;
 function nearCar(){
  return parkedCar&&p.mode===0&&Math.hypot(p.x-parkedCar.x,p.y-parkedCar.y,p.z-parkedCar.z)<4.4;
 }
 function seatFooting(x,z,fromY){
  const y=city.ground(x,z,fromY),road=city.highway(x,z,fromY);
  if(Math.abs(y-fromY)>.55||city.obstacle(x,z,.32)>y+.15||road?.gap)return null;
  const bridge=city.crossing(x,z);
  if(bridge&&Math.abs(bridge.heightAt(x)-y)<.55){
   if(!city.crossing(x,z,12.15))return null;
  }else if(!road&&!city.onLand(x,z))return null;
  return y;
 }
 // Is another vehicle standing on this spot? Uses the car's own outline, so traffic in
 // the next lane and wrecks the monster truck has flattened don't count.
 function carAt(x,z){
  return life.nearby.some(a=>{
   if(a.wreck&&a.model?.scale.y<.6)return false;
   const dx=x-a.x,dz=z-a.z,c=Math.cos(a.yaw||0),s=Math.sin(a.yaw||0);
   return Math.abs(dx*c+dz*s)<1.15&&Math.abs(dx*s-dz*c)<2.4;
  });
 }
 function switchSeat(enter,forcedSide=0){
  if(p.towing)return;
  if(transfer||p.restrained||p.crashed||!p.health||p.ride||world.job&&!forcedSide)return;
  if(enter&&!nearCar()){
   if(parkedCar)world.findCar(parkedCar);
   else notifyPlayer('No parked vehicle');
   return;
  }
  if(!enter&&(!p.grounded||Math.abs(p.speed)>(forcedSide?1.5:1)))return notifyPlayer('Stop before getting out');
  const car=enter?parkedCar:{x:p.x,y:p.y,z:p.z,yaw:p.yaw,damage:p.damage,crashDamage:p.crashDamage,heat:p.heat,burnUntil:p.burnUntil,burned:p.burned,disabled:p.disabled,flatTires:p.flatTires,tireMask:p.tireMask||0,fuelLeak:!!p.fuelLeak,radiatorLeak:!!p.radiatorLeak,wreckKind:p.wreckKind||null,tilt:p.tilt,roll:p.roll,plate:p.vehiclePlate};
  const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
  const preferred=enter&&((p.x-car.x)*c+(p.z-car.z)*s)>0?1:-1;
  // Try the doors, then other spots around the car, then the doors again ignoring
  // traffic. Only walls and drops on every side can keep the driver in.
  const sides=forcedSide?[forcedSide]:[preferred,-preferred];
  const tries=sides.map(side=>[side*1.94,0,true]);
  if(!forcedSide){
   for(const [lateral,along] of [[2.7,0],[1.94,-1.9],[1.94,1.9],[2.7,-1.9],[2.7,1.9]])
    for(const side of sides)tries.push([side*lateral,along,true]);
   tries.push([0,-3.9,true],[0,3.9,true]);
   tries.push(...sides.map(side=>[side*1.94,0,false]));
  }
  // Getting back in always works from where the player is standing.
  if(enter)tries.push([preferred*1.94,null,false]);
  for(const [lateral,along,checkTraffic] of tries){
   const here=along===null;
   const x=here?p.x:car.x+lateral*c+along*s,z=here?p.z:car.z+lateral*s-along*c;
   const side=Math.sign(lateral)||preferred;
   if(!here&&(!allowed(x,z,.38)||city.obstacle((x+car.x)/2,(z+car.z)/2,.32)>car.y+.15||seatFooting(x,z,car.y)===null||
      checkTraffic&&carAt(x,z)))continue;
   if(!enter){
    if(p.stolen?.cruiser)p.stolen.siren=false;
    world.rememberCar();parkedCar=car;
    Object.assign(p,{mode:0,x,z,close:false,orbit:0,pitch:0,view:car.yaw});
    restart();p.flatTires=false;
   }
   clear();p.changingSeat=true;transfer={enter,side,car,x,z,start:t,fromX:p.x,fromZ:p.z,
    eye:camera.position.clone(),orientation:camera.quaternion.clone(),fov:camera.fov};
   return;
  }
  if(!forcedSide)notifyPlayer('Both doors blocked');
 }
 p.driverDoorSide=officer=>{
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  const side=(officer.x-p.x)*c+(officer.z-p.z)*s>0?1:-1;
  for(const door of [side,-side]){
   const x=p.x+door*1.94*c,z=p.z+door*1.94*s;
   if(allowed(x,z,.38)&&seatFooting(x,z,p.y)!==null&&!carAt(x,z))return door;
  }
  return side;
 };
 p.policePullOut=side=>{
  if(p.mode!==1||world.room||Math.abs(p.speed)>=1.5)return false;
  switchSeat(false,side);
  if(!transfer)return false;
  if(world.busy)world.close();
  notifyPlayer('Police are pulling you out');
  return true;
 };
 function cancelJack(){
  const jack=runner?.jack;
  if(!jack)return;
  runner.jack=null;jack.car.jacking=false;
  scene.remove(runner.o);runner=null;p.jackGrapple=0;
  models[1].userData.door(0,0);
  selectCar(jack.style,jack.theft?.cruiser);
  if(jack.parked){
   models[1].userData.repair();
   for(const hit of jack.dents||[])models[1].userData.damageHit(...hit);
  }
  p.stolen=jack.theft;parkedCar=p.parkedVehicle=jack.parked;
  if(parkedCar){
   p.vehiclePlate=parkedCar.plate||p.vehiclePlate;
   models[1].userData.setPlate?.(jack.theft?.replacementPlate||p.vehiclePlate,!!jack.theft?.replacementPlate);
   models[1].position.set(parkedCar.x,parkedCar.y,parkedCar.z);
   models[1].rotation.set(0,-parkedCar.yaw,0);
   models[1].visible=true;
  }
 }
 p.breakDriverGrip=()=>{
  if(!p.jackGrapple||p.paused||!p.health||!transfer?.driver?.jack)return;
  const driver=transfer.driver;
  if(t>=driver.deadline||driver.taps>=6)return;
  driver.taps=escapePressure(driver,t)+1;
  driver.tapAt=t;
  return true;
 };
 function wrestleDriver(driver,dt){
  const {car,side,x,z,jackPose}=transfer,avatar=models[0];
  driver.deadline??=t+3.4;
  const age=3.4-(driver.deadline-t),tapAge=t-(driver.tapAt??-Infinity);
  if(driver.taps>=6){
   driver.jack.car.jacking=false;driver.jack.car.returnAt=Infinity;
   driver.jack=null;p.jackGrapple=0;
   p.stolen=pursuit.reportCarjacking(driver,t);
   // Fighters broke free before they could be thrown — shove them back stumbling on their feet.
   driver.stumble={age:0,dx:driver.dx,dz:driver.dz};
   driver.fleeing=false;
   sound.scuffle(.85);
   shake=Math.max(shake,.09);
   if(driver.playerPose){
    avatar.position.copy(driver.playerPose);
    avatar.rotation.y=driver.playerYaw;
   }
   beginJackEntry(avatar);
   return false;
  }
  if(t>=driver.deadline){
   p.jackGrapple=0;
   const retreat=T.MathUtils.smoothstep(t-driver.deadline,0,.55);
   if(driver.playerPose){
    avatar.position.copy(driver.playerPose).lerp(v.set(p.x,p.y,p.z),retreat);
    avatar.rotation.y=driver.playerYaw;
   }
   driver.o.position.set(mix(x,car.x,retreat*.65),car.y,mix(z,car.z,retreat*.65));
   driver.o.rotation.y=-car.yaw;
   driver.o.userData.update(t,dt,0);
   driver.o.userData.seatPose(retreat,side,1-retreat);
   models[1].userData.door(side,1.09*(1-retreat));
   if(retreat===1)cancelJack();
   return true;
  }
  p.jackGrapple=1;
  const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
  const pull=.10*Math.sin(age*10)+.04*Math.sin(age*17);
  const sway=.13*Math.sin(age*6);
  const dx=x+side*c*pull+s*sway,dz=z+side*s*pull-c*sway;
  const goalX=x+side*c*(.76-pull)+s*sway,goalZ=z+side*s*(.76-pull)-c*sway;
  const approach=T.MathUtils.smoothstep(t-transfer.start,0,.27);
  const ax=mix(jackPose.x,goalX,approach),az=mix(jackPose.z,goalZ,approach);
  const ay=seatFooting(ax,az,car.y);
  avatar.position.set(ay===null?x:ax,ay??car.y,ay===null?z:az);
  avatar.visible=true;
  const driverY=seatFooting(dx,dz,car.y);
  driver.o.position.set(driverY===null?x:dx,driverY??car.y,driverY===null?z:dz);
  avatar.rotation.set(0,-Math.atan2(driver.o.position.x-ax,az-driver.o.position.z),0);
  (driver.playerPose??=new T.Vector3()).copy(avatar.position);
  driver.playerYaw=avatar.rotation.y;
  avatar.userData.update(t,dt,0);
  avatar.userData.grapplePose(age,side,tapAge,false);
  driver.o.rotation.set(0,avatar.rotation.y+Math.PI,0);
  driver.o.userData.update(t,dt,0);
  driver.o.userData.grapplePose(age,side,tapAge,true);
  models[1].userData.door(side,1.09);
  return true;
 }
 const jackGrip=new T.Vector3();
 function throwDirection(car,side,elevated){
  const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
  const startX=car.x+side*1.94*c,startZ=car.z+side*1.94*s;
  const candidates=elevated
   ?[[-s,c],[s,-c]]
   :[[side*c*.90-s*.44,side*s*.90+c*.44],[side*c,side*s],[side*c*.90+s*.44,side*s*.90-c*.44],[-s,c],[s,-c]];
  let best=candidates[0],bestDist=-1;
  for(const [dx,dz] of candidates){
   let clear=0;
   for(let d=.25;d<=3.8;d+=.25){
    const nx=startX+dx*d,nz=startZ+dz*d;
    if(!allowed(nx,nz,.36)||seatFooting(nx,nz,car.y)===null||city.obstacle(nx,nz,.3)>car.y+.45)break;
    clear=d;
   }
   if(clear>bestDist){bestDist=clear;best=[dx,dz];if(clear>=3.25)break;}
  }
  return {dx:best[0],dz:best[1]};
 }
 function stepThrownDriver(item,dt){
  const state=item.thrown,o=item.o;
  if(!state)return false;
  state.age+=dt;
  const {dx,dz}=state;
  const stepDist=state.speed*dt;
  if(stepDist>.0001){
   const nx=o.position.x+dx*stepDist,nz=o.position.z+dz*stepDist;
   const foot=seatFooting(nx,nz,state.floor);
   if(foot!==null&&allowed(nx,nz,.36)&&city.obstacle(nx,nz,.3)<state.floor+.45){
    o.position.x=nx;o.position.z=nz;state.floor=foot;
   }else{
    state.speed*=.2;
   }
  }
  o.rotation.order='YXZ';
  const faceYaw=state.heading+Math.PI;
  if(state.phase==='air'){
   state.vy-=11.5*dt;
   state.height+=state.vy*dt;
   if(state.height<=0&&state.vy<0){
    state.height=0;state.vy=0;
    state.phase='skid';state.skidAge=0;
    state.body.landing=state.age;
    state.speed*=.72;
    sound.bodyThud(.92);
    if(Math.hypot(p.x-o.position.x,p.z-o.position.z)<9)shake=Math.max(shake,.11);
   }
   o.position.y=state.floor+state.height;
   o.rotation.x=0;o.rotation.z=0;o.rotation.y=-faceYaw;
   o.userData.update(t,dt,0);
   const airBlend=T.MathUtils.smoothstep(state.age,0,.22);
   o.userData.jackThrowPose(1-airBlend*.45,state.side,state.age*1.4);
   o.userData.collapse(state.age,state.floor,faceYaw,0,state.heading,null,state.body,clamp(airBlend*.85,0,.85));
   return true;
  }
  if(state.phase==='skid'){
   state.skidAge+=dt;
   state.speed*=Math.exp(-dt*4.8);
   o.position.y=state.floor;
   o.rotation.x=0;o.rotation.z=0;o.rotation.y=-faceYaw;
   o.userData.update(t,dt,0);
   o.userData.collapse(state.age,state.floor,faceYaw,0,state.heading,null,state.body,1);
   if(state.skidAge>.42||state.speed<.32){
    state.phase='ground';state.groundAge=0;state.speed=0;
   }
   return true;
  }
  if(state.phase==='ground'){
   state.groundAge+=dt;
   o.position.y=state.floor;
   o.rotation.x=0;o.rotation.z=0;o.rotation.y=-faceYaw;
   o.userData.update(t,dt,0);
   o.userData.collapse(state.age,state.floor,faceYaw,0,state.heading,null,state.body,1);
   if(state.groundAge>.38){
    state.phase='rise';state.riseAge=0;
   }
   return true;
  }
  // Scramble back up onto their feet and sprint away.
  state.riseAge+=dt;
  const rise=clamp(state.riseAge/.48,0,1);
  const weight=1-T.MathUtils.smoothstep(rise,0,1);
  o.position.y=state.floor;
  o.rotation.x=0;o.rotation.z=0;o.rotation.y=-faceYaw;
  o.userData.update(t,dt,0);
  if(weight>.005)o.userData.collapse(state.age,state.floor,faceYaw,0,state.heading,null,state.body,weight);
  if(rise>=1){
   o.rotation.x=0;o.rotation.z=0;
   item.thrown=null;item.fleeing=true;
   item.dx=dx;item.dz=dz;
  }
  return true;
 }
 function animateJackApproach(dt){
  const {car,side,x,z,start,driver}=transfer,avatar=models[0];
  const smooth=T.MathUtils.smoothstep,age=t-start+1.35;
  const walk=smooth(age,0,.36);
  const rawOpen=smooth(age,.34,.62);
  const stopWave=age>.56?Math.sin((age-.56)*28)*Math.exp(-(age-.56)*9):0;
  const doorAngle=clamp(1.18*rawOpen+.19*stopWave,0,1.42);
  transfer.openAngle=doorAngle;
  if(age>=.34&&!transfer.rippedDoor){
   transfer.rippedDoor=true;
   sound.doorRip();
   shake=Math.max(shake,.11);
  }
  const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
  const fighter=!!driver.jack;
  const grab=smooth(age,.56,.74);
  const yank=smooth(age,.68,1.05);
  const follow=fighter?0:smooth(age,1.05,1.28)*(1-smooth(age,1.26,1.35));
  const recoil=fighter?smooth(age,1.00,1.30):0;
  if(age>=.66&&!transfer.grabbedDriver){
   transfer.grabbedDriver=true;
   sound.scuffle(fighter?.78:.82);
  }
  const lateral=-.34+.34*Math.max(rawOpen,grab)+(fighter?0:.18*yank-.10*follow);
  const rear=.39-.37*rawOpen+.68*yank+.26*recoil-.34*follow;
  const goalX=x+side*c*lateral-s*rear;
  const goalZ=z+side*s*lateral+c*rear;
  const ax=mix(transfer.fromX,goalX,walk),az=mix(transfer.fromZ,goalZ,walk);
  const ay=seatFooting(ax,az,car.y);
  const previous=transfer.jackPose;
  if(ay!==null)avatar.position.set(ax,ay,az);
  else if(previous)avatar.position.set(previous.x,previous.y,previous.z);
  models[1].userData.door(side,doorAngle);
  models[1].userData.doorGrip(jackGrip);

  let target;
  if(!fighter&&age>=1.05){
   if(!transfer.thrown){
    transfer.thrown=true;
    const {dx,dz}=throwDirection(car,side,driver.elevated);
    driver.dx=dx;driver.dz=dz;
    driver.thrown={
     phase:'air',age:0,dx,dz,side,
     speed:driver.elevated?4.6:5.5,
     vy:1.45,
     height:clamp(driver.o.position.y-car.y,.08,.22),
     heading:Math.atan2(dx,-dz),
     floor:seatFooting(driver.o.position.x,driver.o.position.z,car.y)??car.y,
     body:{strength:.78,landing:0}
    };
    sound.scuffle(.96);
    shake=Math.max(shake,.10);
   }
   stepThrownDriver(driver,dt);
   target=driver.o.sockets.chest.getWorldPosition(aim);
  }else{
   // Keep the driver seated until after the door begins ripping open (0.56s).
   const rise=fighter?smooth(age,.62,1.22):smooth(age,.56,1.05);
   const dx=mix(car.x,x,.35+.65*rise)+s*(fighter?.14:.26)*rise;
   const dz=mix(car.z,z,.35+.65*rise)-c*(fighter?.14:.26)*rise;
   driver.o.position.set(dx,seatFooting(dx,dz,car.y)??car.y,dz);
   driver.o.rotation.order='YXZ';
   driver.o.rotation.x=0;driver.o.rotation.z=0;
   driver.o.rotation.y=-car.yaw-side*rise*(fighter?1.52:1.25);
   driver.o.userData.update(t,dt,fighter?.85*Math.sin(Math.PI*rise):0);
   driver.o.userData.seatPose(1-rise,side,0);
   if(fighter){
    // Fighters resist the yank, brace their feet, and shove free — never thrown.
    const brace=smooth(age,.68,1.02);
    const shove=smooth(age,1.00,1.28);
    if(age>=1.02&&!transfer.shovedBack){
     transfer.shovedBack=true;
     sound.scuffle(.85);
     shake=Math.max(shake,.07);
    }
    driver.o.userData.bracePose(brace,side,shove);
   }else{
    const drag=smooth(age,.66,1.05);
    driver.o.position.y+=.16*Math.sin(Math.PI*drag);
    driver.o.userData.jackThrowPose(drag,side,age);
   }
   target=jackGrip.lerp(driver.o.sockets.chest.getWorldPosition(aim),smooth(age,.62,.76));
  }

  const facing=-Math.atan2(target.x-avatar.position.x,avatar.position.z-target.z);
  const turn=T.MathUtils.euclideanModulo(facing-transfer.fromYaw+Math.PI,Math.PI*2)-Math.PI;
  avatar.rotation.y=transfer.fromYaw+turn*walk;
  avatar.visible=true;
  avatar.userData.update(t,dt,previous&&dt?Math.min(4,avatar.position.distanceTo(previous)/dt):0);
  const handle=smooth(age,.16,.36)*(1-smooth(age,.64,.76));
  const tug=smooth(age,.62,.78)*(1-smooth(age,1.20,1.35));
  const chest=avatar.sockets.chest;
  chest.rotation.x-=.40*handle+.26*tug-.24*recoil+.34*follow;
  chest.rotation.y+=side*(.42*yank*(1-recoil)+.55*follow);
  chest.rotation.z+=-side*.14*yank;
  avatar.userData.reachFor(target,side,Math.max(handle,tug*(1-recoil)));
  avatar.userData.reachFor(target,-side,.82*tug*(1-recoil));
  (transfer.jackPose??=new T.Vector3()).copy(avatar.position);
  transfer.jackYaw=avatar.rotation.y;
 }
 function beginJackEntry(avatar){
  transfer.start=t;
  transfer.fromX=avatar.position.x;transfer.fromZ=avatar.position.z;
  transfer.jackYaw=avatar.rotation.y;
  transfer.eye.copy(camera.position);transfer.orientation.copy(camera.quaternion);transfer.fov=camera.fov;
 }
 function animateSeat(dt){
  const {enter,side,car,x,z,start}=transfer;
  const avatar=models[0];
  if(transfer.driver&&t<start){
   animateJackApproach(dt);
   return;
  }
  if(transfer.jackPose&&transfer.driver){
   avatar.position.copy(transfer.jackPose);
   avatar.rotation.y=transfer.jackYaw;
  }
  if(transfer.driver?.jack&&wrestleDriver(transfer.driver,dt))return;
  if(transfer.driver){
   if(!transfer.driver.thrown&&!transfer.driver.stumble)transfer.driver.fleeing=true;
   transfer.driver=null;
   if(start===transfer.start)beginJackEntry(avatar);
   return;
  }
  const {fromX,fromZ,jackPose,jackYaw,openAngle}=transfer;
  const u=clamp((t-start)/.95,0,1),f=enter?1-u:u;
  const step=T.MathUtils.smoothstep(f,.14,.86),approach=T.MathUtils.smoothstep(u,0,.32);
  models[1].userData.door(side,(openAngle||1.09)*(jackPose?1-T.MathUtils.smoothstep(u,.5,1):Math.sin(Math.PI*f)));
  avatar.visible=f>.24;
  const bend=1-T.MathUtils.smoothstep(f,.34,.84);
  avatar.userData.seatPose?.(bend,side,Math.sin(Math.PI*f));
  avatar.position.set(mix(car.x,enter?mix(fromX,x,approach):x,.28+.72*step),
    car.y-.03*bend,mix(car.z,enter?mix(fromZ,z,approach):z,.28+.72*step));
  const seatYaw=-car.yaw-side*Math.sin(Math.PI*f)*1.2;
  const turn=jackPose?T.MathUtils.smoothstep(u,0,.46):1;
  avatar.rotation.y=jackPose?jackYaw+(T.MathUtils.euclideanModulo(seatYaw-jackYaw+Math.PI,Math.PI*2)-Math.PI)*turn:seatYaw;
  avatar.rotation.x=-.17*bend;
  if(u<1)return;
  const cruiserEntry=transfer.cruiserEntry;
  transfer=null;
  if(enter){
   Object.assign(p,car,{mode:1,view:car.yaw,orbit:0,close:false,pitch:0});
   p.vehiclePlate=car.plate||p.vehiclePlate;
   restart();Object.assign(p,car);parkedCar=p.parkedVehicle=null;
   if(cruiserEntry){
    p.stolen.witnessed=cruiserEntry.witnessed||pursuit.seesCruiserTheft();
    if(p.stolen.witnessed)pursuit.reportCruiserTheft();
    notifyPlayer(p.stolen.witnessed?'Police saw you take the cruiser':'Stolen cruiser · '+controls.name('KeyF')+' toggles the siren');
   }
  }
 }
 const garagePlate=index=>'NYC '+(7180+index*13);
 function policeVehicle(){
  const style=p.carStyle||0;
  return {style,rig:p.workRig||null,paint:models[1].userData.paintColor??garageCars[style].color,
   plate:p.workRig||garageCars[style].bike||garageCars[style].monster?null:p.stolen?.replacementPlate||p.vehiclePlate||garagePlate(style)};
 }
 // Whatever the monster truck rolls over is flattened into a wreck.
 function crush(t){
  if(p.mode!==1||!garageCars[p.carStyle||0].monster||p.workName||p.crashed||Math.abs(p.speed)<2.5||p.paused)return;
  const s=Math.sin(p.yaw),c=Math.cos(p.yaw),ahead=p.speed<0?-1:1;
  for(const [forward,side] of [[2.6,0],[2.4,1.4],[2.4,-1.4],[0,0]]){
   const point={x:p.x+s*forward*ahead+c*side,y:p.y+.9,z:p.z-c*forward*ahead+s*side};
   const count=life.wrecks.active.length;
   if(!life.missileHit(point,t,true))continue;
   const wreck=life.wrecks.active.length>count&&life.wrecks.active[life.wrecks.active.length-1];
   if(wreck){wreck.model.scale.y=.45;world.data.crushed=(world.data.crushed||0)+1;world.save()}
   models[1].lift=1;shake=Math.max(shake,.5);
   sound.crashImpact(Math.max(12,Math.abs(p.speed)),0,0,false);
  }
  if(life.wrecks.active.some(w=>Math.hypot(w.x-p.x,w.z-p.z)<3.2))models[1].lift=Math.max(models[1].lift||0,.8);
 }
 let cruiserModel;
 function selectCar(index,police=false){
  if(runner?.jack)cancelJack();
  parkedCar=transfer=null;p.stolen=null;
  models[1].userData.door(0,0);
  models[1].visible=false;
  if(police){
   if(!cruiserModel){cruiserModel=createCar(index,false,true);scene.add(cruiserModel)}
   models[1]=cruiserModel;cruiserModel.userData.paint(0xe7edf4);
  }else{
   if(!cars[index]){cars[index]=createCar(index);scene.add(cars[index])}
   models[1]=cars[index];models[1].userData.paint(world.data.colors[index]);
  }
  p.vehiclePlate=garagePlate(index);models[1].userData.setPlate?.(p.vehiclePlate);
  p.carStyle=index;
 }
 function handoverCar(car){
  if(p.mode!==0||transfer||!p.stolen||!car||parkedCar!==car)return false;
  selectCar(world.data.car||0);
  p.parkedVehicle=null;
  world.restoreCar();
  return true;
 }
 function useCar(index,v){
  if(index&&p.lifeMode&&!world.has(garageCars[index].name))return;
  world.rememberCar();selectCar(index);world.data.car=index;world.save();
  Object.assign(p,{mode:1,x:v.x,z:v.z+54.5,yaw:PI/2,view:PI/2,orbit:0,pitch:0,close:false,zoom:1});
  restart();notifyPlayer(garageCars[index].name+' • Ready to drive');
 }
 // Carjacking: pull the driver out of whatever just stopped next to you.
 let runner=null;
 function jackable(){
  if(p.mode!==0||p.restrained||p.towing||transfer||world.job||world.room||!p.grounded||!p.health||p.crashed||p.ride)return null;
  let best=null,near=3.7;
  for(const a of life.nearby){
   if(a.car){
    if(a.police&&!a.car.driverLeft||Math.abs(a.car.speed)>2.5)continue;
   }else if(!pursuit.vacantCruiser(a))continue;
   if(Math.abs(a.y-p.y)>1.4)continue;
   const d=Math.hypot(a.x-p.x,a.z-p.z);
   if(d<near){near=d;best=a}
  }
  return best;
 }
 function jack(){
  const a=jackable();if(!a)return;
  const cruiser=a.police||!a.car;
  const {x,z,yaw}=a,car=a.car||a,old=parkedCar,oldTheft=p.stolen,was=p.carStyle||0,c=Math.cos(yaw),s=Math.sin(yaw);
  const oldDents=models[1].userData.dentsLog.slice();
  // Keep the body you saw: SUVs stay SUVs, sedans and taxis become the sedan.
  // The garage choice is not saved over, so your own car is still yours.
  selectCar(car.kind===2?2:5,cruiser);
  // The model is shared by every car of this shape, so clear the last one's dents.
  models[1].userData.repair();
  const parts=car.damageParts,maxHP=car.maxHP??150,engine=Math.max(0,1-(parts?.engine??85)/85);
  const wear=Math.max(0,1-(parts?.body??car.hp??maxHP)/maxHP);
  const tireMask=[-1,1,-2,2].reduce((mask,id,i)=>mask|(parts?.tires.has(id)?1<<i:0),0);
  if(parts?.dents?.length)for(const hit of parts.dents)models[1].userData.damageHit(...hit);
  else if(parts?.dent)models[1].userData.damageHit(parts.dent.x,parts.dent.z,parts.dent.strength,0);
  const index=life.nearby.indexOf(a);
  life.nearby.splice(index,1);
  parkedCar=p.parkedVehicle={x,y:a.y,z,yaw,damage:wear,crashDamage:engine?{engine,fl:0,fr:0,rl:0,rr:0}:null,
   heat:car.heat,burnUntil:car.burnUntil,disabled:!!car.disabled,burned:false,flatTires:!!tireMask,tireMask,fuelLeak:!!car.fuelLeak,radiatorLeak:!!car.radiatorLeak,wreckKind:car.wreckKind||null,tilt:0,roll:0};
  models[1].position.set(x,parkedCar.y,z);models[1].rotation.set(0,-yaw,0);models[1].visible=true;
  car.plate??=cruiser?'NYC '+(81+(car.index??6)):'NYC '+(1300+Math.floor(Math.random()*5400));
  p.vehiclePlate=parkedCar.plate=car.plate;models[1].userData.setPlate?.(car.plate);
  if(!cruiser&&car.col!=null)models[1].userData.paint(car.col?.getHex?.()??car.col);
  switchSeat(true);
  if(!transfer){
   selectCar(was,oldTheft?.cruiser);
   if(old){
    models[1].userData.repair();
    for(const hit of oldDents)models[1].userData.damageHit(...hit);
   }
   p.stolen=oldTheft;p.vehiclePlate=old?.plate||p.vehiclePlate;models[1].userData.setPlate?.(oldTheft?.replacementPlate||p.vehiclePlate,!!oldTheft?.replacementPlate);parkedCar=p.parkedVehicle=old;models[1].visible=!!old;
   life.nearby.splice(index,0,a);return;
  }
  car.speed=0;
  if(cruiser){
   if(a.car)car.returnAt=Infinity;
   else pursuit.takeCruiser(car);
   p.stolen={cruiser:true,originalPlate:car.plate,siren:false,witnessed:false};
   transfer.cruiserEntry={witnessed:pursuit.seesCruiserTheft()};
   return;
  }
  if(car.driverLeft){
   car.returnAt=Infinity;p.stolen={originalPlate:car.plate};
   notifyPlayer('Taking abandoned car');return;
  }
  if(runner)scene.remove(runner.o);
  const side=transfer.side,o=createWalker(Math.floor(Math.random()*5),Math.floor(Math.random()*3));
  o.position.set(x+side*.68*c,parkedCar.y,z+side*.68*s);
  o.rotation.y=-yaw;
  scene.add(o);
  const elevated=city.crossing(x,z)||city.highway(x,z,a.y);
  runner={o,dx:elevated?-s:side*c,dz:elevated?c:side*s,time:0,fleeing:false,elevated:!!elevated};
  transfer.driver=runner;transfer.start=t+1.35;transfer.fromYaw=-p.yaw;
  if(car.jackFights??=Math.random()<.4){
   car.jacking=true;
   runner.jack={car,parked:old,theft:oldTheft,style:was,dents:oldDents};runner.taps=0;
  }else{
   car.returnAt=Infinity;p.stolen=pursuit.reportCarjacking(runner,t);
  }
 }
 function run(dt){
  if(!runner)return;
  if(transfer?.driver===runner)return;
  if(runner.thrown){stepThrownDriver(runner,dt);return}
  if(runner.stumble){
   const st=runner.stumble,o=runner.o;
   st.age+=dt;
   const speed=3.4*Math.max(0,1-st.age/.55);
   const nx=o.position.x+st.dx*speed*dt,nz=o.position.z+st.dz*speed*dt;
   const ny=seatFooting(nx,nz,o.position.y);
   if(ny!==null&&allowed(nx,nz,.36)&&city.obstacle(nx,nz,.3)<o.position.y+.45){
    o.position.set(nx,ny,nz);
   }
   o.rotation.order='YXZ';o.rotation.x=0;o.rotation.z=0;
   o.rotation.y=-Math.atan2(-st.dx,st.dz);
   o.userData.update(t,dt,speed);
   o.sockets.chest.rotation.x+=.28*Math.sin(Math.PI*clamp(st.age/.55,0,1));
   if(st.age>=.55){runner.stumble=null;runner.fleeing=true;}
   return;
  }
  if(!runner.fleeing){scene.remove(runner.o);runner=null;return}
  const {o}=runner;runner.time+=dt;
  // Angle away from the door and keep the fleeing driver on walkable ground.
  for(const turn of [0,.72,-.72,1.45,-1.45,2.2,-2.2]){
   const c=Math.cos(turn),s=Math.sin(turn),dx=runner.dx*c-runner.dz*s,dz=runner.dx*s+runner.dz*c;
   const x=o.position.x+dx*dt*4.9,z=o.position.z+dz*dt*4.9;
   const y=seatFooting(x,z,o.position.y);
   if(y===null||Math.hypot(x-p.x,z-p.z)<.85)continue;
   if(p.mode===1&&Math.abs((x-p.x)*Math.cos(p.yaw)+(z-p.z)*Math.sin(p.yaw))<1.3&&
      Math.abs((z-p.z)*Math.cos(p.yaw)-(x-p.x)*Math.sin(p.yaw))<2.65)continue;
   o.position.set(x,y,z);o.rotation.y=-Math.atan2(dx,-dz);
   o.userData.update(t,dt,4.9);break;
  }
  if(runner.time>7){scene.remove(o);runner=null}
 }
 let bodyLoot=null,pickpocket;
 function canLoot(){
  return p.mode===0&&p.grounded&&!p.paused&&!p.ride&&!multiplayer.ride&&!p.chute&&
   p.health&&!p.crashed&&!p.knockdown&&!p.restrained&&!transfer&&!world.busy&&!world.onHeist;
 }
 function closeToBody(body){
  return Math.abs(p.y-body.y)<.85&&Math.hypot(p.x-body.x,p.z-body.z)<1.65;
 }
 function startBodyLoot(body){
  if(bodyLoot||!canLoot()||!closeToBody(body)||body.hit.looted||body.hit.collected)return;
  bodyLoot={...body,elapsed:0};
  p.vx=p.vz=p.speed=0;
  const dx=body.x-p.x,dz=body.z-p.z;
  if(Math.hypot(dx,dz)>.1){
   const view=p.yaw+p.orbit;
   p.yaw=Math.atan2(dx,-dz);p.orbit=wrap(view-p.yaw);
  }
  pursuit.witnessLoot();
 }
 function stepBodyLoot(dt){
  if(!bodyLoot)return;
  if(bodyLoot.register){
   const {register}=bodyLoot;
   const current=city.nearbyRegister(p);
   if(!canLoot()||current?.id!==register.id){bodyLoot=null;return}
   if((bodyLoot.elapsed+=dt)<.85)return;
   bodyLoot=null;
   const amount=current.take();
   if(amount){
    world.lootCash(amount,'Register cash');
    if(!p.police)pursuit.enable(true);
    pursuit.reportStoreRobbery(1,'street:'+register.id,false);
    notifyPlayer(current.staffed?'The clerk is calling the police':'Register emptied');
   }
   return;
  }
  if(!canLoot()||!closeToBody(bodyLoot)||bodyLoot.hit.collected){bodyLoot=null;return}
  bodyLoot.elapsed+=dt;
  if(bodyLoot.elapsed>=1.45){
   bodyLoot.hit.looted=true;bodyLoot=null;
   world.lootCash(8+Math.floor(Math.random()*48));
  }
 }
 // Sitting on a bench: the player's spot stays put (so standing up never ends
 // inside the bench) and only the body moves onto the seat.
 let benches=null;
 function benchSeat(){
  if(p.mode!==0||!p.grounded||p.skate||p.roofWalk||p.chute||world.room||world.job||world.busy)return null;
  benches||=city.props.filter(o=>o.bench);
  let best=null,near=1.8;
  for(const ob of benches){
   if(ob.broken||Math.abs(ob.x-p.x)>3.5||Math.abs(ob.z-p.z)>3.5||Math.abs(p.y-ob.base)>.9)continue;
   const [fx,fz]=ob.bench.face,reach=ob.bench.half-.4,s=clamp((p.x-ob.x)*-fz+(p.z-ob.z)*fx,-reach,reach);
   const x=ob.x-fz*s,z=ob.z+fx*s,d=Math.hypot(p.x-x,p.z-z);
   if(d<near){near=d;best={ob,x,z,y:ob.base+ob.bench.top-.39,yaw:Math.atan2(fx,-fz)}}
  }
  return best;
 }
 function sit(seat){
  p.sitting={...seat,px:p.x,pz:p.z,hp:p.health};p.vx=p.vz=p.speed=0;queuedJump=false;
  const view=p.yaw+p.orbit;p.yaw=seat.yaw;p.orbit=wrap(view-p.yaw);
 }
 function seated(){
  const a=p.sitting;if(!a)return false;
  if(p.mode!==0||!p.health||p.health<a.hp||p.knockdown||p.restrained||p.crashed||p.ride||p.skate||world.room||a.ob.broken||Math.hypot(p.x-a.px,p.z-a.pz)>.4)p.sitting=null;
  return !!p.sitting;
 }
 function placeOrSeat(){
  const other=world.nearby();if(other)return other;
  const seat=benchSeat();if(seat)return ['Sit down',()=>sit(seat),controls.name('KeyE')];
 }
 function action(showPractice=false){
  if(p.paused||p.crashed||p.ride||p.knockdown||p.restrained||!p.health)return;
  if(p.towing||transfer||bodyLoot)return;
  if(seated())return ['Stand up',()=>{p.sitting=null},controls.name('KeyE')];
  const till=!world.busy&&!world.onHeist&&!world.job&&city.nearbyRegister(p);
  if(till?.cash)return ['Rob register · $'+till.cash,()=>{
   if(!canLoot())return;
   bodyLoot={register:till,elapsed:0};
   p.vx=p.vz=p.speed=0;
   const view=p.yaw+p.orbit;
   p.yaw=Math.atan2(till.x-p.x,p.z-till.z);
   p.orbit=wrap(view-p.yaw);
  },controls.name('KeyE')];
  if(canLoot()){
   const body=life.lootTargets.reduce((nearest,body)=>{
    if(!closeToBody(body)||body.hit.looted||body.hit.collected)return nearest;
    return !nearest||Math.hypot(p.x-body.x,p.z-body.z)<Math.hypot(p.x-nearest.x,p.z-nearest.z)?body:nearest;
   },null);
   if(body)return ['Loot body',()=>startBodyLoot(body),controls.name('KeyE')];
  }
  const vince=pickpocket.interaction(showPractice);
  if(vince)return vince;
  const lootBag=!world.onHeist&&!world.job&&multiplayer.nearbyBag(cityPose());
  if(lootBag)return ['Pick up loot bag',()=>multiplayer.pickupBag(lootBag),controls.name('KeyE')];
  const targetCar=jackable();
  const theftAction=targetCar?[targetCar.police||!targetCar.car?'Steal police cruiser':'Jack car',jack,controls.name('KeyE')]:undefined;
  if(world.onHeist)return nearCar()?['Get in',()=>switchSeat(true),controls.name('KeyE')]:theftAction;
  const order=!world.busy&&world.orderInteraction();
  if(order)return order;
  if(p.mode===1&&(world.canReplacePlates()||p.lifeMode&&world.needsRepair())&&world.atShop()&&!p.windowAim)
   return [world.serviceHint(),world.repair,controls.name('KeyR')];
  if(p.mode===1&&!world.job&&!p.windowAim&&Math.abs(p.speed)<2&&!(p.stolen>=0&&p.stolen!==null)&&world.atShop())
   return ['Customize car',()=>world.open('Auto shop'),controls.name('KeyK')];
  if(!world.job&&nearAircraft()&&(!nearCar()||Math.hypot(p.x-p.parkedAircraft.x,p.z-p.parkedAircraft.z)<Math.hypot(p.x-parkedCar.x,p.z-parkedCar.z)))return ['Enter '+p.parkedAircraft.name,boardAircraft,controls.name('KeyE')];
  if(!world.job&&nearCar())return [riding()?'Ride bike':'Enter car',()=>switchSeat(true),controls.name('KeyE')];
  if(theftAction)return theftAction;
  if(p.destination?.shiftName||world.job?.bay){
   const work=world.nearby();
   if(work)return work;
  }
  if(!world.job&&!realNY&&(p.mode===0||p.mode===2&&!p.plane&&p.grounded)){
   const shop=cityVenues.find(v=>v.category==='helicopters'
    &&Math.hypot(p.x-v.x,p.z-v.z-helipadOffset)<22
    &&Math.abs(p.y-city.ground(p.x,p.z))<1);
   if(shop&&p.lifeMode&&!world.has('Helicopter'))return ['Aircraft sales',()=>world.open('Aircraft'),'E'];
   if(shop)return ['Customize helicopter',()=>ui.show('helicopterShop',shop),p.mode===2?'K':'E'];
  }
  if(!world.job&&p.mode===2&&p.grounded&&Math.abs(p.speed)<=1)return ['Exit aircraft',()=>exitAircraft(),controls.name('Digit1')];
  if(p.mode!==0||p.chute)return;
  const bay=!world.job&&stands.nearby();
  if(bay)return ['Steal '+planeTypes[bay.jetSize].name,()=>stealPlane(bay),'E'];
  if(p.roofWalk&&!p.grounded&&!p.chute&&p.clearance>1.5)return ['Open parachute',()=>{p.chute=true;p.vy=Math.max(-5,p.vy)}];
  if(p.roofWalk&&p.grounded){
   const dx=Math.sin(p.yaw),dz=-Math.cos(p.yaw);
   if(city.obstacle(p.x+dx*4,p.z+dz*4)<p.y-3)
    return ['Parachute jump',()=>{p.chute=true;p.grounded=false;p.vy=5;p.vx=dx*11;p.vz=dz*11;p.close=false}];
  }
  if(realNY)return placeOrSeat();
  for(const v of cityVenues){
   const dx=p.x-v.x,dz=p.z-v.z;
   if(Math.abs(p.y-Math.max(0,v.h))>2)continue;
   if(v.category==='cars'&&!world.job){
    const index=Math.round((dx-showroomOffset(0))/showroomSpacing);
    const model=garageCars[index];
    if(model&&Math.abs(dz-24)<8){
     const offer=p.lifeMode&&index&&!world.has(model.name)?'Buy $'+model.price.toLocaleString('en-US')+' · ':'Drive ';
     return [offer+model.name,()=>{if(!index||world.buy(model.name,model.price))useCar(index,v)}];
    }
   }else if(v.category==='bars'&&Math.abs(dx)<9&&Math.abs(dz-(v.h?0:30))<6){
    return ['Have a drink · '+(p.lifeMode?'$18':'Free')+' · '+v.name,()=>{
     if(t<nextDrink||!world.pay(18,'Drink'))return;
     drinks=Math.min(5,drinks+1);nextDrink=t+1;soberAt=t+35;
    }];
   }
  }
  return placeOrSeat();
 }
 function interactHere(showPractice=false){
  if(multiplayer.ride)return true;
  if(multiplayer.pickupNearby(cityPose())){
   multiplayer.boardCar();return true;
  }
  const option=action(showPractice);if(!option)return false;
  option[1]();return true;
 }
 function updateActivities(){
  if(drinks&&t>=soberAt){drinks--;soberAt=t+15}
  if(!p.health)drinks=0;
  const sway=drinks>=3?(drinks-2)/3:0;
  if(p.sway!==sway){
   p.sway=sway;
   $('amberTint').style.opacity=sway?String(.38+.62*sway):'0';
  }
  if(p.sway){camera.rotateZ(.075*p.sway*Math.sin(t*2.6));camera.rotateX(.028*p.sway*Math.sin(t*3.1))}
  chute.visible=!!p.chute;
  if(p.chute){chute.position.set(p.x,p.y,p.z);chute.rotation.y=-p.yaw}
  status.textContent=t<noticeEnd?notice:p.flatTires&&p.mode===1?(p.lifeMode?'Flat tires · Find a repair shop':'Flat tires · Tap condition to repair'):drinks?(p.sway?'Drunk':'Drinks')+' • '+drinks+'/5':p.chute?'Gliding • Steer to land':'';
  if(document.body.classList.contains('towing')!==!!world.tow){
   document.body.classList.toggle('towing',!!world.tow);
   $('footAction').textContent=world.tow?'4×':'Brake';
  }
  if(world.tow){
   const tow=world.tow;
   const boost=mouse.desktop?'Hold '+controls.name('Space')+' for 4×':'Hold 4×';
   const boostHint=!world.data.sandbox&&world.data.cash+world.data.bank<towBoostCharge?'4× needs funds':
    (down('Space')?'4×':boost)+(world.data.sandbox?'':' ($'+towBoostCharge+' per '+towBoostMetersPerCharge+' m)');
   status.textContent=tow.waiting?'Tow truck · Yielding to '+tow.waiting:
    tow.phase==='Transport'?'Towing · '+gpsDistance(tow.remaining)+' · '+boostHint:'Tow truck · '+tow.phase;
   rideButton.hidden=true;
  }
  if(!status.textContent&&p.apronHint&&!p.navigation&&!world.job&&!world.onHeist)status.textContent=p.apronHint;
  status.hidden=p.paused||p.callingTow||!status.textContent;
  status.style.top=world.tow?'auto':p.navigation?'58%':p.police?'max(24%, 181px)':p.mode===0?'14%':'max(24%, 124px)';
  status.style.bottom=world.tow?'calc(var(--pad) + 12px)':'auto';
  const pocketHint=pickpocket.hint();
  const option=action(true)||(pocketHint?[pocketHint,pickpocket.key,controls.name('KeyR')]:null);
  if(!p.towing&&!option&&p.lifeMode&&p.mode!==2&&Math.abs(p.speed)<2&&currentAirport()){
   rideButton.hidden=false;rideButton.textContent=p.parkedAircraft?'Aircraft pickup':controls.name('Digit3')+' · Aircraft pickup';
  }
  if(option){if(notice.startsWith('Mouse to look'))status.hidden=true;rideButton.hidden=false;rideButton.textContent=(option[2]||(landedRoof()?'1':'E'))+' · '+option[0]}
 }
 rideButton.onclick=()=>{
  if(interactHere(true)||(pickpocket.hint()||pickpocket.active)&&pickpocket.key())return;
  if(p.lifeMode&&p.mode!==2&&currentAirport()){world.open('Aircraft');return}
  board();
 };
 $('ferryView').onclick=()=>{p.close=!p.close;p.orbit=p.pitch=0;p.zoom=1};
 function restart(onRoof=false){
  bodyLoot=null;
  sonic.reset();
  p.roofWalk=onRoof===true;p.chute=false;p.crouchOn=false;p.crouch=0;
  if(p.mode===2&&p.parkedAircraft){
   parkedModel(p.parkedAircraft).visible=false;p.parkedAircraft=null;
  }
  jumpResult.hidden=true;
  boats?.leave();skate?.leave();
  p.ride=null;ferry.update(t,p);
  clear();history.length=0;recordAt=t;shake=0;p.recoverIn=0;
  delayedSteer=0;missiles.clear();physics.reset();fx.clear();
  p.heat=null;p.burnUntil=0;p.burned=false;p.fuelLeak=false;p.radiatorLeak=false;p.wreckKind=null;p.lastLeak=null;
  if(p.lifeMode&&p.mode===1&&!parkedCar)world.restoreCar();
  else if(!parkedCar&&!p.lifeMode)models[1].userData.repair();
  models.forEach((m,i)=>m.visible=i===p.mode||i===1&&!!parkedCar);
  if(p.parkedAircraft){
   const a=p.parkedAircraft,m=parkedModel(a);
   m.position.set(a.x,a.y+.012,a.z);m.rotation.set(0,-a.yaw,0,'YXZ');m.visible=true;
   m.userData.update(t,0,0,0,{grounded:true});
  }
  life(0,t,p.x,p.z,p);first=true;ui?.update(t,true)
 }
 function recover(){
  if(!p.health)return;
  world.rememberCar();p.flatTires=false;
  if(p.mode===2&&p.lifeMode)return notifyPlayer('Use Aircraft at an airport to change aircraft');
  if(p.plane)return takeoff(p.plane);
  if(p.mode===2){
   const back=history[0]||p;
   p.x=back.x;p.z=back.z;p.yaw=back.yaw;
   p.y=Math.min(735,Math.max(back.y+14,city.obstacle(p.x,p.z,9)+18,city.ground(p.x,p.z)+24));
   if(city.crossing(p.x,p.z,25))p.y=Math.max(p.y,127);
   p.view=p.yaw;p.orbit=0;p.pitch=0;p.zoom=1;p.close=false;
   restart();
  }else{p.crashed=false;mode(p.mode,true)}
 }
 const damp=(a,b,q,dt)=>mix(a,b,1-Math.exp(-q*dt));
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 let selector;
 function clear(){
  selector?.close();pickpocket?.close();
  skate?.cancel?.();keys.clear();touchKeys.clear();stickX=stickY=0;drag=null;sid=null;queuedJump=false;$('stick').firstElementChild.style.transform='none';
 }
 function reset(){
  if(!p.health||p.lifeMode||world.onHeist)return;
  world.endJob();aircraft(null);Object.assign(p,start);
  p.view=realNY?p.yaw:openingHeading();p.orbit=p.view-p.yaw;restart()
 }
 function mode(n,force=false,training=false){
  if(p.skate)skate.leave();
  if(p.boat){if(!force)return notifyPlayer('Step off the boat first');boats.leave()}
  // Vehicles cannot be summoned indoors.
  if(n!==0&&p.health&&!p.crashed)city.leaveShop?.(p);
  if(!force&&multiplayer.ride)return;
  if(p.towing||!force&&p.knockdown)return;
  if(transfer&&!force)return;
  if(!force&&!world.job&&p.health&&!p.crashed&&!p.ride){
   if(n===0&&p.mode===1)return switchSeat(false);
   if(n===1&&p.mode===0)return switchSeat(true);
  }
  if(!p.health||p.crashed)return;
  if(force&&transfer){if(runner?.jack)cancelJack();models[1].userData.door(0,0);transfer=null}
  if(!force&&!p.ride){
   if(p.mode===2&&n!==2&&!world.job)return exitAircraft(n===1);
   if(p.mode===2&&n!==2&&!p.grounded)return notifyPlayer('Land before leaving the aircraft');
   if(p.mode===2&&n===2)return;
   if(n===2&&p.parkedAircraft&&!world.job)return boardAircraft();
  }
  if(!force&&world.job){
   if(p.mode===n)return;
   if(!world.job.bay||n===2)return notifyPlayer('Clock out before switching vehicles');
   if(n===1)return world.job.control.enterCar();
   if(!p.grounded||Math.abs(p.speed)>2)return notifyPlayer('Stop to get out');
   for(const s of [1,-1]){
    const x=p.x+s*2.1*Math.cos(p.yaw),z=p.z+s*2.1*Math.sin(p.yaw);
    if(allowed(x,z)&&Math.abs(city.ground(x,z)-p.y)<1){p.x=x;p.z=z;break}
   }
  }
  if(n===2&&p.lifeMode&&!training){world.open('Aircraft');return}
  if(n==p.mode&&!force&&!p.plane)return;
  if(p.lifeMode&&p.ride?.ferry)return;
  if(p.ride?.ferry){ferry.skip(t);if(ferry.update(t,p))restart()}
  if(p.plane)aircraft(null);
  if(!force&&n===2&&p.mode===1&&!world.job)parkCurrentCar();
  const last=p.mode;
  p.mode=n;p.speed=p.vy=p.tilt=p.roll=p.steer=0;p.zoom=1;p.close=false;p.pitch=0;p.orbit=0;
  if(n==2){
   // Take off in the street. Give the tail and rotor room beside facades and towers.
   if(city.obstacle(p.x,p.z,8)>p.y+4){
    const point=city.nearest(p.x,p.z,p.yaw);if(point){p.x=point.x;p.z=point.z;p.yaw=point.yaw}
   }
   p.y=Math.max(city.ground(p.x,p.z)+7.5,city.obstacle(p.x,p.z,8)+8);
   if(city.crossing(p.x,p.z,25))p.y=121;
  }else{
   let useSpot=last!=2&&!force&&city.ground(p.x,p.z)>=0&&city.obstacle(p.x,p.z,2)<.2;
   if(n==1&&city.ground(p.x,p.z,p.y)-upland(p.x,p.z)>.1&&!city.crossing(p.x,p.z,8.8))useSpot=false;
   if(useSpot&&!allowed(p.x,p.z))useSpot=false;
   if(!useSpot){
    let point=city.nearest(p.x,p.z,p.yaw,n==0);
    if(!realNY&&n==0&&Math.hypot(p.x+880,p.z-2870)<265)point={x:-831,z:2919,yaw:-PI/4};
    if(!realNY&&!force&&last==2&&Math.hypot(p.x-start.x,p.z-start.z)<170)point={x:1160,z:1224-(n==1?3.5:10.8),yaw:-PI/2};
    p.x=point.x;p.z=point.z;p.yaw=point.yaw;
   }
   if(!allowed(p.x,p.z)){
    let br=city.crossing(p.x,p.z,17);
    if(br){p.z=br.z+(p.z<br.z?-1:1)*(n==1?7.35:10.8);p.yaw=Math.sin(p.yaw)<0?-PI/2:PI/2}
    if(!allowed(p.x,p.z)){
     let best=Infinity,spot;
     for(const a of city.intersections){let d=Math.hypot(a.x-p.x,a.z-p.z);if(d<best&&allowed(a.x,a.z)){best=d;spot=a}}
     if(spot){p.x=spot.x;p.z=spot.z;p.yaw=0}
    }
   }
   p.y=city.ground(p.x,p.z);
  }
  p.view=p.yaw+p.orbit;restart()
 }
 function travel(x,z,name='Map pin'){
  if(world.onHeist)return world.mark({x,z,name});
  if(!p.health||p.crashed)return;
  if(p.lifeMode)return world.mark({x,z,name});
  if(world.job)world.endJob();
  if(p.plane)aircraft(null);
  p.x=clamp(x,-6780,10780);p.z=clamp(z,-11660,6510);p.yaw=0;
  if(p.mode==2){p.speed=p.vy=0;p.y=Math.max(230,city.obstacle(p.x,p.z,10)+60);p.orbit=-.32;p.view=p.yaw+p.orbit;p.pitch=0;first=true}
  else mode(p.mode,true);
  if(p.mode==2&&Math.hypot(x+880,z-2870)<235){
   Object.assign(p,{x:-738,y:102,z:3020,yaw:-.48,orbit:-.07,view:-.55,pitch:.031,close:false,zoom:1});
  }
  if(p.mode===2)restart();
 }
 function visit(dest){
  if(world.onHeist)return world.mark(dest);
  if(!p.health||p.crashed)return;
  if(dest.airport)return p.lifeMode?world.routeAirport(dest.airport):takeoff(dest.airport);
  if(p.lifeMode){
   // Prefer a nearby street entrance over a landmark's building footprint.
   const door=doors.find(a=>a.name===dest.name&&Math.hypot(a.x-dest.x,a.z-dest.z)<120);
   if(door)return world.mark(door);
   const entry=dest.views?.[0];
   if(entry&&Math.hypot(entry[0]-dest.x,entry[1]-dest.z)<100&&!dest.roof)
    return travel(entry[0],entry[1],dest.name);
   return travel(dest.x,dest.z,dest.name);
  }
  if(world.job)world.endJob();
  if(p.plane)aircraft(null);
  let point=dest.views[p.mode];
  if(!point){travel(dest.x,dest.z);return}
  const [x,z,yaw,vertical=0,height=0,orbit=0,zoom=1]=point;
  Object.assign(p,{x,z,yaw,view:yaw+orbit,orbit,pitch:vertical,zoom,close:false,speed:0,steer:0,vy:0,roll:0,tilt:0});
  p.y=p.mode===2&&!dest.helipad?Math.max(height,city.ground(x,z)+10,city.obstacle(x,z,6)+7):city.ground(x,z);
  if(dest.roof&&p.mode===0){p.y=city.obstacle(x,z);restart(true);return}
  if(!allowed(x,z)){travel(dest.x,dest.z);return}
  restart()
 }
 // Keep the sky clock independent of movement, traffic and other timers.
 const cityClock={minutes:630,automatic:true};
 let timeChanged=false;
 function setTime(minutes,automatic){
  cityClock.minutes=minutes;
  cityClock.automatic=automatic;
  timeChanged=true;
 }
 const phoneUI=matchMedia('(pointer:coarse)').matches;
 const display={fps:0,quality:phoneUI?'medium':'high',blur:matchMedia('(prefers-reduced-motion: reduce)').matches?0:1,grade:1,minimap:'rotating'};
 try{
  const saved=JSON.parse(localStorage.getItem('nyc-display')||'{}');
  if([0,1,2].includes(saved.blur))display.blur=saved.blur;
  if([0,1].includes(saved.grade))display.grade=saved.grade;
  if([0,60,30,20].includes(saved.fps))display.fps=saved.fps;
  if(['low','medium','high'].includes(saved.quality))display.quality=saved.quality;
  if(['rotating','fixed'].includes(saved.minimap))display.minimap=saved.minimap;
 }catch{}
 const optics=cameraEffects(renderer,camera,display);
 function setDisplay(fps,quality,blur,grade,minimap=display.minimap){
  display.minimap=minimap;
  display.blur=blur;display.grade=grade;
  display.fps=fps;display.quality=quality;
  try{localStorage.setItem('nyc-display',JSON.stringify(display))}catch{}
  size();
 }
 const doors=cityDoors(scene,city),rail=realNY?null:metroRail(scene,city);
 city.streetLabels=street.streetLabels;
 function practiceMode(n,begin=false){
  if(p.towing||p.ride||p.crashed||!p.health||world.busy||world.job||world.room){
   notifyPlayer('Finish your current activity before starting practice');
   return false;
  }
  if(begin){
   p.x=streetStart.x;p.z=streetStart.z;p.y=streetStart.y;p.yaw=streetStart.yaw;
  }
  clear();
  mode(n,true,true);
  return p.mode===n;
 }
 ui=makeInterface(city,p,{pursuit,setPlayMode:on=>world.setPlayMode(on),toggleChase:()=>world.toggleChase(),cityClock,setTime,nextWeather:()=>{weather.next(p);timeChanged=true},display,setDisplay,clear,mode,practiceMode,reset,travel,visit,clearGPS:()=>world.clearGPS(),recover,paintHelicopter,get helicopterPaint(){return helicopterPaint},sound:()=>sound.toggle(p),wake:()=>sound.wake(),volume:()=>sound.volume(p)});
 let resolutionStep=0,basePixelRatio=1;
 let frameSampleTime=0,frameSampleCount=0,stableSamples=0;
 const resolutionScales=[1,.9,.8,.7];
 function resetFrameSample(){
  frameSampleTime=frameSampleCount=stableSamples=0;
 }
 function tuneResolution(elapsed){
  frameSampleTime+=elapsed;
  frameSampleCount++;
  if(frameSampleTime<1250||frameSampleCount<4)return;
  const average=frameSampleTime/frameSampleCount;
  const target=1000/(display.fps||60);
  frameSampleTime=frameSampleCount=0;
  let step=resolutionStep;
  if(average>target*1.3){
   step=Math.min(step+1,resolutionScales.length-1);
   stableSamples=0;
  }else if(step&&average<=target*1.08){
   if(++stableSamples>=6){step--;stableSamples=0}
  }else stableSamples=0;
  if(step!==resolutionStep){
   resolutionStep=step;
   renderer.setPixelRatio(basePixelRatio*resolutionScales[step]);
  }
 }
 function size(){
  // Match the canvas as laid out: on iPhone innerHeight can lag the real box and squash the picture.
  let w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;if(p.mode==2&&p.x==start.x&&p.z==start.z&&p.yaw==start.yaw&&!drag){p.view=openingHeading();p.orbit=p.view-p.yaw}camera.aspect=w/h;camera.updateProjectionMatrix();
  const scale={high:1,medium:.78,low:.55}[display.quality];
  atmosphere.uniforms.cloudDetail.value={high:2,medium:1,low:0}[display.quality];
  atmosphere.setReflectionScale(scale);
  resolutionStep=0;resetFrameSample();
  basePixelRatio=scale*Math.min(devicePixelRatio||1,1.65,Math.sqrt(2650000/(w*h)));
  renderer.setPixelRatio(basePixelRatio);renderer.setSize(w,h,false);first=true;ui.update(t,true)
 }
 size();addEventListener('resize',size);
 if(window.ResizeObserver){let box='';new ResizeObserver(()=>{const next=canvas.clientWidth+'x'+canvas.clientHeight;if(box&&next!==box)size();box=next}).observe(canvas)}
 function press(e,code){
  if(!code)return;
  if(multiplayer.ride&&!["Escape","KeyP","KeyM","Look"].includes(code))return;
  if(!$('phoneShell').hidden&&e.target.closest?.('#phoneBody')&&['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return;
  if(p.callingTow){
   if(['Escape','KeyN','KeyR'].includes(code))world.hangUp();
   else if(code==='KeyM')$('audioBtn').click();
   return;
  }
  if(selector?.active){
   if(code==='Escape'){selector.close();return}
   if(!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','KeyP','KeyM'].includes(code))return;
  }
  if(code==='Look'){if(world.room)return;if(!p.paused){p.orbit=p.pitch=0;p.view=p.yaw}return}
  if(transfer&&code==='KeyG'&&!e.repeat&&!e.altKey&&!e.metaKey){tryEscape();return}
  if((transfer||bodyLoot)&&!['Escape','KeyP','KeyM'].includes(code))return;
  if(e.metaKey||e.altKey)return;
  if(e.ctrlKey&&e.code!=='ControlLeft'){
   if(!keys.has('ControlLeft')||!code||p.paused)return;
   e.preventDefault();
  }
  if(p.restrained&&code==='KeyG'&&!p.paused&&!e.repeat){tryEscape();return}
  if((p.restrained||p.knockdown)&&p.mode===0&&!['Escape','KeyP','KeyM'].includes(code))return;
  if(p.paused&&($('shade').classList.contains('timeOpen')||$('shade').classList.contains('helicopterShopOpen')||e.target?.classList?.contains('placeCategory')||e.target?.classList?.contains('metroSearch'))){
   if(code==='Escape')ui.show('');
   return;
  }
  if(p.mapOpen&&e.target?.matches?.('input,select,textarea,.placeCategory')){if(code==='Escape')ui.show('');return}
  if(!$('phoneShell').hidden&&e.target?.matches?.('input,select,textarea')){if(code==='Escape')world.key(code);return}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Tab'].includes(code))e.preventDefault();
  if(!p.paused&&!e.repeat&&code==='KeyE'&&bounty?.key(code))return;
  if(!p.paused&&p.mode===1&&code==='KeyE'&&!world.job&&!p.ride&&!world.busy){
   if(!e.repeat&&!pursuit.takeTicket())switchSeat(false);
   return;
  }
  if(code==='ControlLeft'&&p.mode===0&&!p.paused&&!p.ride&&p.health&&!p.crashed){
   if(!e.repeat){p.crouchOn=!p.crouchOn;keys.add(code)}
   return;
  }
  if(!e.repeat&&pickpocket.active&&code==='Escape'){pickpocket.close();return}
  if(code==='KeyR'&&pickpocket.active){
   e.preventDefault();
   if(!e.repeat)pickpocket.key();
   return;
  }
  if(p.boat&&!p.paused){e.preventDefault();if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space'].includes(code)){keys.add(code);return}if(e.repeat||bounty.key(code)||boats.key(code))return}
  if(p.skate&&!p.paused){e.preventDefault();if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(code)){keys.add(code);return}if(e.repeat||bounty.key(code)||skate.key(code))return}
  if(casino.active){e.preventDefault();if(!e.repeat)casino.key(code);return}
  if(!e.repeat&&!p.paused&&!p.boat&&!p.skate&&(bounty.key(code)||casino.key(code)||boats.key(code)||skate.key(code)))return;
  if(e.repeat||world.key(code))return;
  if(code=='Escape'||code=='KeyP'){pickpocket.close();ui.show(p.paused||(p.mapOpen&&code=='Escape')?'':'pause');return}
  if(code==='Slash'){e.preventDefault();ui.toggle('controls');return}
  if(code=='Tab'||code=='KeyL'){pickpocket.close();ui.toggle('map');return}
  if(p.paused)return;
  if(code==='KeyV'&&canChoose()){
   for(let step=1;step<fleet.length;step++){
    const next=(p.jetSize+step)%fleet.length;
    if(ownsAircraft(next)){choosePlane(next);return}
   }
   world.open('Aircraft');return;
  }
  if(transfer)return;
  if(code==='KeyE'&&p.mode===0&&interactHere())return;
  if(code==='KeyK'&&p.mode!==0){
   const option=action();
   if(option?.[2]===controls.name('KeyK'))option[1]();
   return;
  }
  if(code==='KeyE'&&(p.ride||nearbyRide())){board();return}
  if(p.ride&&['Digit1','Digit2','Digit3','KeyR'].includes(code))board();
  if(['Digit1','Digit2','Digit3'].includes(code)){mode(Number(code.slice(-1))-1);return}
  if(code==='KeyT'){missiles.switchWeapon();return}
  if(code==='KeyU'&&p.mode===1){sound.tune();return}
  if(code==='KeyG')missiles.queue();
  if(code==='KeyX'){barrelRoll();return}
  if(code==='KeyB'){physics.startLoop();return}
  if(code==='KeyY'&&p.mode===1&&!p.ride&&!p.crashed){sound.honk();multiplayer.hornSound();return}
  if(code==='KeyF'&&p.mode===1){if(!e.repeat)toggleVehicleSignal();return}
  if(code=='KeyR'){
   if(pickpocket.key())return;
   if(p.mode===1&&!p.crashed){
    world.repair();
   }else if(p.mode!==0||p.crashed)recover();
   return;
  }
  if(p.crashed)return;
  if(code==='Space'&&p.mode===0)queuedJump=true;
  if(code=='KeyC'){p.close=!p.close;p.orbit=0;p.pitch=0;p.zoom=1}
  keys.add(code)
 }
 addEventListener('keydown',e=>{if(!ui.tutorialKeyboard(e))press(e,controls.resolve(e.code))});
 function release(code){
  keys.delete(code);
  skate?.release?.(code);
  if(code==='KeyQ')selector?.close(true);
 }
 addEventListener('keyup',e=>release(controls.resolve(e.code)));
 canvas.addEventListener('mousedown',e=>{
  if(p.paused||p.crashed||e.sourceCapabilities?.firesTouchEvents)return;
  const action=controls.resolve('Mouse'+e.button);
  if(action==='KeyG'&&escapeProgress()){e.preventDefault();tryEscape();return}
  if(!mouse.active)return;
  mouse.capture();
  e.preventDefault();canvas.focus();press(e,action);
 });
 addEventListener('mouseup',e=>release(controls.resolve('Mouse'+e.button)));
 addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{clear();sound.volume(p);lastFrame=performance.now()});
 canvas.addEventListener('pointerdown',e=>{if(p.paused||p.crashed||p.callingTow)return;
  if(e.pointerType==='mouse')return;
  canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId}});
 canvas.addEventListener('pointermove',e=>{
  if(!drag||drag.id!=e.pointerId)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
  lookBy(dx*.006,dy*.004);
 });
 function lookBy(dx,dy){
  if(p.paused||p.crashed||transfer||!p.health||world.look(dx,dy))return;
  p.orbit=wrap(p.orbit+dx);
  p.view=wrap(p.yaw+p.orbit);
  p.pitch=clamp(p.pitch+dy,p.mode===2?-.54:-1.15,.92);interact=t;
 }
 for(const e of ['lostpointercapture','pointercancel','pointerup'])canvas.addEventListener(e,ev=>{if(drag&&ev.pointerId!==drag.id)return;drag=null;interact=t});
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(selector?.active){selector.cycle(Math.sign(e.deltaY));return}p.zoom=clamp(p.zoom*Math.exp(e.deltaY*.00086),.77,1.75)},{passive:false});
 function barrelRoll(){
  const left=stickX+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')<-.15;
  physics.startLoop(left?-1:1);
 }
 $('rollBtn').onclick=barrelRoll;
 $('loopBtn').onclick=()=>physics.startLoop();
 const stick=$('stick');
 function axis(e){
  const b=stick.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2,m=Math.max(b.width*(p.mode===1||p.boat||p.skate?.55:.32),Math.hypot(x,y));
  stickX=x/m;stickY=-y/m;
  if(p.mode===1){
   // A thumb resting near the center or just off an axis shouldn't move the car.
   const trim=v=>Math.sign(v)*Math.max(0,(Math.abs(v)-.08)/.92);
   stickX=trim(stickX);stickY=trim(stickY);
  }
  stick.firstElementChild.style.transform='translate('+stickX*b.width*.28+'px,'+-stickY*b.width*.28+'px)';
 }
 stick.onpointerdown=e=>{sid=e.pointerId;stick.setPointerCapture(sid);axis(e)};stick.onpointermove=e=>{if(e.pointerId===sid)axis(e)};
 stick.onlostpointercapture=()=>{sid=null;stickX=stickY=0;stick.firstElementChild.style.transform='none';for(const k of ['left','top','right','bottom'])stick.style.removeProperty(k)};
 // Phones: the joystick appears under the thumb anywhere on the left half.
 canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'||e.clientX>innerWidth*.5||sid!=null||p.paused||p.crashed||p.callingTow)return;
  if(!stick.getClientRects().length)return;
  e.stopImmediatePropagation();
  const size=stick.offsetWidth,hud=stick.offsetParent?.getBoundingClientRect()||{left:0,top:0};
  stick.style.setProperty('left',e.clientX-hud.left-size/2+'px','important');stick.style.setProperty('top',e.clientY-hud.top-size/2+'px','important');
  stick.style.setProperty('right','auto','important');stick.style.setProperty('bottom','auto','important');
  sid=e.pointerId;stick.setPointerCapture(sid);axis(e);
 },true);
 const headlightBtn=$('headlightBtn'),lampIndicator=$('lampIndicator');
 // One shared spotlight lights traffic, cyclists, people and street furniture.
 // Keep it in the scene when off to avoid recompiling materials on every toggle.
 const headlights=new T.SpotLight(0xfff8e9,0,140,.42,.64,.68);
 scene.add(headlights,headlights.target);
 let manualLights=null;
 function updateHeadlights(){
  const driving=p.mode===1&&!p.crashed&&!!p.health;
  if(p.mode!==1)manualLights=null;
  const night=atmosphere.uniforms.nightT.value;
  const tunnel=driving&&p.y<1&&!!tunnelAt(p.x,p.z);
  const on=driving&&(manualLights??(night>.29||tunnel));
  const cruiser=driving&&!!models[1].userData.sirenLights;
  const siren=cruiser&&!!p.stolen?.siren&&!p.ride;
  if(cruiserModel){
   cruiserModel.userData.sirenLights.forEach((lamp,i)=>lamp.visible=siren&&Math.floor(t*8)%2===i);
  }
  const label=cruiser?'Siren':'Headlights',pressed=cruiser?siren:on;
  const title=label+' '+(pressed?'on':'off')+' ('+controls.name('KeyF')+')';
  if(lampIndicator.title!==title||lampIndicator.hidden===driving){
   lampIndicator.hidden=!driving;
   lampIndicator.setAttribute('aria-pressed',pressed);
   lampIndicator.setAttribute('aria-label',label);
   lampIndicator.title=title;
   headlightBtn.textContent=label;
   headlightBtn.setAttribute('aria-pressed',pressed);
  }
  p.headlights=on;
  const {headlamp,beamDir}=atmosphere.uniforms;
  if(!on){headlamp.value.w=headlights.intensity=0;return}
  const dx=Math.sin(p.yaw),dz=-Math.cos(p.yaw),grade=Math.tan(p.tilt);
  const front=p.workRig==='bus'?2.62:2.25*models[1].scale.z;
  const h=p.workRig ? .9 : .66;
  const strength=tunnel?1:.68+.32*night;
  headlights.position.set(p.x+dx*front,p.y+h+grade*front,p.z+dz*front);
  headlights.target.position.set(dx*40,grade*40-.7,dz*40).add(headlights.position);
  headlights.intensity=17*strength;
  headlamp.value.copy(headlights.position).w=strength;
  beamDir.value.set(dx,grade,dz);
 }
 function toggleVehicleSignal(){
  if(p.mode!==1||p.paused||p.crashed||!p.health||p.ride)return;
  if(p.stolen?.cruiser&&models[1].userData.sirenLights){
   p.stolen.siren=!p.stolen.siren;
   notifyPlayer(p.stolen.siren?'Siren on':'Siren off');
  }else manualLights=!p.headlights;
  updateHeadlights();
 }
 headlightBtn.onclick=lampIndicator.onclick=toggleVehicleSignal;
 for(const el of document.querySelectorAll('[data-key]')){
  const key=el.dataset.key;
  el.onpointerdown=e=>{
   if(e.button!==0||p.paused||p.crashed||touchKeys.has(key))return;
   el.setPointerCapture(e.pointerId);
   touchKeys.set(key,e.pointerId);
   if(key==='KeyG')missiles.queue();
   if(p.mode===0&&key==='Space'){if(p.skate)skate.key('Space');else queuedJump=true;}
  };
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
   if(touchKeys.get(key)===e.pointerId){touchKeys.delete(key);if(key==='Space'){if(e.type==='pointerup')skate?.release?.(key);else skate?.cancel?.()}}
  };
 }
 const down=(...args)=>+args.some(k=>keys.has(k)||touchKeys.has(k));
 $('health').onclick=()=>{if(!p.paused&&!world.onHeist)world.open('Health')};
 $('condition').onclick=()=>{if(!p.paused)world.repair()};
 const world=freeLife({trainPickpocket:()=>pickpocket.accept(),hurt,p,city,scene,camera,renderer,life,fx,sound,models,pursuit,ui,doors,rail,clock:cityClock,notify:notifyPlayer,clear,rideButton,mode,takeoff,keys,down,nearby:physics.nearby,restart,recover,setTime,repairs,
  currentAirport,applyMode,worldGunshot,worldBulletImpact,streetIncident,clearActivitySave,walkerBump,handoverCar,
  // The getaway driver leaves your car running at the nearest curb.
  getaway(){
   const r=city.nearest(p.x,p.z,p.yaw),old=parkedCar||{};
   parkedCar=p.parkedVehicle={x:r.x,y:city.ground(r.x,r.z,p.y),z:r.z,yaw:r.yaw,damage:old.damage||0,crashDamage:old.crashDamage||null,disabled:false,flatTires:false,tireMask:0,tilt:0,roll:0};
   models[1].position.set(parkedCar.x,parkedCar.y,parkedCar.z);models[1].rotation.set(0,-r.yaw,0);models[1].visible=true;
   return parkedCar;
  },
  drink(){drinks=Math.min(5,drinks+1);soberAt=t+35},
  arrive(a){
   if(p.plane)aircraft(null);
   const [x,z,yaw]=a.views[0];
   Object.assign(p,{mode:0,x,z,yaw,view:yaw,orbit:0,pitch:0,close:false,zoom:1,flatTires:false});restart();
  },
  car(i){if(p.mode===2)return notifyPlayer('Exit the aircraft before ordering a car');const r=city.nearest(p.x,p.z,p.yaw);useCar(i,{x:r.x,z:r.z-54.5})}
 });
 selector=world.wheel;
 function streetIncident(origin,kind,strength,responsible=true){
  if(world.inside)return;
  life.reactIncident(origin,t,kind,strength);
  pursuit.streetIncident(origin,kind,strength,responsible);
 }
 function worldGunshot(origin,strength,weapon,responsible=origin===p){
  const listener=audioListener();
  if(!listener)return;
  const source=origin===p?listener:{x:origin.x,y:origin.y,z:origin.z,room:null};
  sound.gunshot(source,listener,strength,0,weapon);
  if(weapon)streetIncident(source,'gunfire',weapon===6||weapon===7?.96:.79,responsible);
 }
 function worldBulletImpact(point,surface,power){
  const listener=audioListener();
  if(!listener)return;
  sound.bulletImpact({x:point.x,y:point.y,z:point.z,room:listener.room},listener,surface,power);
 }
 function worldLine(role,index,distance,origin){
  return sound.line(role,index,distance,origin,audioListener());
 }
 function playPedestrianReaction(){
  const reaction=pedestrianReaction;
  if(!reaction)return;
  if(t>reaction.expires||!p.health||p.crashed){pedestrianReaction=null;return}
  if(p.paused)return;
  let speaker=null,nearest=14;
  for(const bystander of life.footTargets){
   if(bystander.ped.impact||bystander.ped.driver||Math.abs(bystander.y-reaction.y)>2)continue;
   const distance=Math.hypot(bystander.x-reaction.x,bystander.z-reaction.z);
   if(distance<nearest){speaker=bystander;nearest=distance}
  }
  if(!speaker)return;
  const distance=Math.hypot(speaker.x-p.x,speaker.y-p.y,speaker.z-p.z);
  if(distance<=32&&worldLine('civilian',8+pedestrianLine,distance,speaker)){
   pedestrianReaction=null;
   pedestrianLine=(pedestrianLine+1)%3;
   lastPedestrianLine=t;
  }
 }
 function walkerBump(strong,speaker,contact){
  if(p.paused||p.health<=0)return;
  const cue=chatter.contact(strong,t);
  if(cue===false)return;
  const listener=audioListener();
  if(!listener)return;
  return sound.walkerLine(cue,strong,speaker,walkerPosition(speaker,contact,listener.room),listener);
 }
 function walkerChat(contact,cue){
  const listener=audioListener();
  if(!listener)return 0;
  const {ped}=contact;
  return sound.walkerLine(cue,false,ped,walkerPosition(ped,contact,null),listener,true);
 }
 function walkerPosition(speaker,contact,room){
  return ()=>{
   const point=room?(speaker.visible?speaker.position:null):life.footTargets.find(a=>a.ped===speaker)??contact;
   return point?{x:point.x,y:point.y+1.45,z:point.z,room}:null;
  };
 }
 function voicePosition(){
  if(!world.inside)return {x:p.x,y:p.y,z:p.z,room:null};
  const location=world.room?.location;
  if(location)return {x:location.x,y:location.y,z:location.z,room:[world.inside.x,world.inside.z,world.room.level].join(',')};
  return null;
 }
 function soundBlocked(origin,listener){
  if(!listener||(origin.room??null)!==listener.room)return false;
  if(listener.room)return world.room?.blocksSound(listener,origin)??false;
  const dx=origin.x-listener.x,dz=origin.z-listener.z,distance=Math.hypot(dx,dz);
  if(distance<1)return false;
  const steps=Math.ceil(distance),tunnel=tunnelAt(listener.x,listener.z);
  const sameTunnel=tunnel&&listener.y<0&&origin.y<0&&tunnelAt(origin.x,origin.z)===tunnel;
  for(let i=1;i<steps;i++){
   const f=i/steps,x=listener.x+f*dx,z=listener.z+f*dz;
   if(sameTunnel&&tunnelAt(x,z)===tunnel)continue;
   const height=mix(listener.y+1.3,origin.y+1,f);
   if(city.obstacle(x,z,.12)>height)return true;
  }
  return false;
 }
 function soundSpace(position){
  if(!position)return null;
  if(position.room)return world.room?.echo??null;
  const tunnel=tunnelAt(position.x,position.z);
  if(!tunnel)return null;
  const floor=tunnelFloor(tunnel,position.x);
  return floor<-.8&&position.y>=floor-.6&&position.y<floor+6.8?'tunnel':null;
 }
 function soundSurface({x,y,z,room}){
  if(room)return 'pavement';
  const surface=city.groundSurface(x,y,z);
  if(p.weather!=='Rain'||surface==='grass'||tunnelAt(x,z))return surface;
  // Stable shallow patches rather than changing the sound of every wet street.
  const ix=Math.floor(x/9),iz=Math.floor(z/9);
  const hash=Math.imul(ix,73856093)^Math.imul(iz,19349663);
  const cx=2+(hash&7)*.65,cz=2+((hash>>>3)&7)*.65;
  return ((hash>>>6)&3)!==0&&Math.hypot(x-ix*9-cx,z-iz*9-cz)<2.1?'puddle':surface;
 }
 const audioRight=new T.Vector3();
 function audioListener(){
  const position=voicePosition();
  if(!position)return null;
  audioRight.set(1,0,0).applyQuaternion(camera.quaternion);
  const horizontal=Math.hypot(audioRight.x,audioRight.z)||1;
  position.rightX=audioRight.x/horizontal;position.rightZ=audioRight.z/horizontal;
  if(!position.room){
   const ride=multiplayer.ride;
   position.vx=ride?.vx??p.vx;position.vy=ride?.vy??p.vy;position.vz=ride?.vz??p.vz;
  }
  return position;
 }
 function cityPose(){
  return {x:p.x,y:p.y,z:p.z,yaw:p.yaw,mode:p.mode,speed:p.speed,indoors:!!world.inside,voiceRoom:world.inside?voicePosition():null,alive:!!p.health,wanted:p.wanted||0,dispatchPending:pursuit.dispatchPending,carriedCash:p.lifeMode?Math.max(0,Math.floor(world.data.cash)):0,
   audioSpeed:p.paused||!p.health?0:world.room?.speed??p.speed,grounded:!!world.room||p.grounded,
   engineRunning:!p.paused&&!!p.health&&p.mode===1&&!p.disabled&&!p.crashed,carStyle:p.carStyle,workRig:p.workRig,
   vx:p.paused?0:p.vx,vy:p.paused?0:p.vy,vz:p.paused?0:p.vz,surface:world.inside?'pavement':soundSurface(p)};
 }
 let forcedBagChase=false;
 multiplayer.init(scene,cityPose,world.receiveCrewPayout,(health,source)=>{
  if(!p.health)return;
  p.health=Math.min(p.health,health);
  if(!p.health)startDeath(source);
  healAt=t+5;
 },bag=>{
  if(bag){
   forcedBagChase=!p.police;
   if(forcedBagChase)pursuit.enable(true);
   pursuit.alarm(3,null,true);
   notifyPlayer('Loot bag picked up · Lose the police');
  }else if(forcedBagChase){
   if(!p.wanted&&!pursuit.dispatchPending)pursuit.enable(false);
   forcedBagChase=false;
  }
 },origin=>sound.remoteLine(origin,audioListener()),(event,origin)=>{
  const listener=audioListener();
  if(event==='horn')sound.remoteHorn(origin,listener);
  else for(let i=0;i<origin.count;i++)sound.gunshot(origin,listener,.65,i*.077,origin.weapons?.[i]);
 });
 const mouse=mouseLook(canvas,p,(dx,dy)=>{
  if(selector.active){selector.move(dx,dy);return}
  const sensitivity=p.scope?.00094:.0027;
  lookBy(dx*sensitivity,dy*sensitivity);
 },clear,()=>ui.show('pause'));
 // Free travel must never move the Life player, even via a mode switch.
 let lifeReturn=null;
 function applyMode(switching=false){
  if(switching&&!p.lifeMode){
   const {x,y,z,yaw,view,orbit,pitch,mode,zoom,close,roofWalk,plane,vx,vy,vz,speed,throttle}=p;
   lifeReturn={pose:{x,y,z,yaw,view,orbit,pitch,mode,zoom,close,roofWalk},plane,parked:p.parkedAircraft,
    motion:{vx,vy,vz,speed,throttle}};
  }
  const i=world.data.car;
  selectCar(i&&garageCars[i]&&world.has(garageCars[i].name)?i:0);
  if(p.parkedAircraft)parkedModel(p.parkedAircraft).visible=false;
  p.parkedAircraft=null;drinks=0;p.flatTires=false;
  if(switching&&p.lifeMode){
   aircraft(lifeReturn?.plane||null);
   Object.assign(p,lifeReturn?.pose||streetStart);
   p.parkedAircraft=lifeReturn?.parked||null;
   restart(!!lifeReturn?.pose.roofWalk);
   if(lifeReturn){
    p.y=lifeReturn.pose.y;
    if(p.mode===2)Object.assign(p,lifeReturn.motion);
   }
  }else restart(p.roofWalk);
  refreshPicker();
 }
 function positionSaveKey(){
  return 'nyc.position.1.'+(realNY?'manhattan':'regional')+'.'+(p.lifeMode?'life':'free');
 }
 let positionSaved='';
 function clearActivitySave(activity){
  const key=positionSaveKey();
  try{
   const saved=JSON.parse(localStorage.getItem(key));
   if(!saved?.[activity])return;
   delete saved[activity];
   localStorage.setItem(key,JSON.stringify(saved));positionSaved='';
  }catch{}
 }
 function savePosition(){
  if(fifthPreview)return;
  if(!p.health||p.crashed||p.cuffed||p.boat||p.ride||p.towing||transfer||multiplayer.ride||
     ui.practicing||p.chute)return;
  const indoor=world.indoorPosition();
  const job=world.jobPosition(),heist=world.heistPosition(),side=world.sidePosition();
  if(world.onHeist&&!heist||
     !indoor&&document.body.classList.contains('inRoom')&&!job?.cab||
     !indoor&&!job&&!heist&&!side&&p.mode!==2&&!p.grounded)return;
  const activity=job||heist||side?{health:p.health,pursuit:pursuit.activityState(),
   parked:parkedCar,style:p.carStyle,stolen:p.stolen,stolenDamage:p.stolen&&p.mode===1?p.damage:undefined}:null;
  const {x,y,z,yaw,view,orbit,pitch,mode,zoom,close,roofWalk,vx,vy,vz,speed,throttle}=p;
  const plane=p.plane?{code:p.plane.code,jetSize:p.jetSize}:null;
  const key=positionSaveKey();
  try{
   const saved=JSON.stringify({x,y,z,yaw,view,orbit,pitch,mode,zoom,close,roofWalk,plane,indoor,job,heist,side,activity,
    flight:mode===2?[vx,vy,vz,speed,throttle]:null});
   if(positionSaved===key+saved)return;
   localStorage.setItem(key,saved);positionSaved=key+saved;
  }catch{}
 }
 function restorePosition(){
  let saved;
  try{saved=JSON.parse(localStorage.getItem(positionSaveKey()))}catch{return}
  if(!saved)return;
  const {x,y,z,yaw,view,orbit,pitch,mode,zoom,close,roofWalk,plane,flight}=saved;
  if(![0,1,2].includes(mode)||![x,y,z,yaw,view,orbit,pitch,zoom].every(Number.isFinite))return;
  const airport=mode===2&&plane&&airports.find(a=>a.code===plane.code);
  aircraft(airport&&fleet[plane.jetSize]?{...airport,jetSize:plane.jetSize}:null);
  Object.assign(p,{x,y,z,yaw,view,orbit,pitch,mode,zoom,close:!!close});
  restart(!!roofWalk);
  p.y=y;
  if(mode===2&&Array.isArray(flight)&&flight.length===5&&flight.every(Number.isFinite)){
   [p.vx,p.vy,p.vz,p.speed,p.throttle]=flight;
  }
  return saved;
 }
 if(!p.lifeMode&&world.data.chase)pursuit.enable(true);
 if(p.lifeMode||world.data.car)applyMode();
 const savedPosition=fifthPreview?null:restorePosition();
 if(fifthPreview){
  Object.assign(p,start,{weather:'Rain',fifthPreview:true});
  setTime(19*60+5,false);
  restart();
 }
 if(p.lifeMode)world.resumeTow();
 if(!world.tow&&!world.inside&&!world.job){
  const {activity,job,heist,side,indoor}=savedPosition||{};
  if(activity&&(job||heist||side)){
   if((heist||side)&&activity.stolen!=null&&Number.isInteger(activity.style)&&garageCars[activity.style]){
    selectCar(activity.style,activity.stolen?.cruiser);p.stolen=activity.stolen;
    if(p.stolen?.originalPlate)p.vehiclePlate=p.stolen.originalPlate;
    models[1].userData.setPlate?.(p.stolen?.replacementPlate||p.vehiclePlate,!!p.stolen?.replacementPlate);
    p.damage=p.mode===1?activity.stolenDamage||0:0;
   }
   if(activity.parked&&p.mode===0&&!job?.progress?.vehicle){
    parkedCar=p.parkedVehicle=activity.parked;
    p.vehiclePlate=activity.parked?.plate||p.stolen?.originalPlate||p.vehiclePlate;
    models[1].userData.setPlate?.(p.stolen?.replacementPlate||p.vehiclePlate,!!p.stolen?.replacementPlate);
    models[1].position.set(parkedCar.x,parkedCar.y,parkedCar.z);
    models[1].rotation.set(parkedCar.tilt||0,-parkedCar.yaw,parkedCar.roll||0);
    models[1].visible=true;
   }
   if(Number.isFinite(activity.health))p.health=clamp(activity.health,1,100);
   pursuit.restoreActivity(activity.pursuit);
  }
  world.restoreIndoorPosition(indoor);
  world.restoreJob(job);
  world.restoreHeist(heist);
  world.restoreSide(side);
 }
 function allowed(x,z,r=p.mode==2?5.4:p.mode==1?1.55:.35){
  if(realNY)return p.mode===2?p.y>city.obstacle(x,z,r):city.onLand(x,z)&&city.obstacle(x,z,r)<0;
  if((x< -6800||x>10800)||z< -11720||z>6530)return false;
  if(p.mode!==2&&p.y<3&&airfield(x,z)&&stands.blocks(x,z,r))return false;
  const ob=city.obstacle(x,z,r);
  if(p.mode==2){
   let b=city.crossing(x,z,20);
   if(b){
    const u=(x-b.x1)/(b.x2-b.x1),tower=Math.min(Math.abs(u-.3),Math.abs(u-.7));
    let cable=b.heightAt(x)+9+Math.max(0,1-tower*5)**2*(b.kind=='brooklyn'?51:68);
    if(p.y<cable)return false;
   }
   return p.y>ob+2
  }
  if(p.mode==0&&Math.hypot(p.x+880,p.z-2870)<90){
   let d=Math.hypot(x+880,z-2870),u=(x+880-z+2870)*.707,v=(x+880+z-2870)*.707;
   return d>43&&d<76&&!(Math.abs(Math.abs(u)-33)<9&&Math.abs(v+52)<10)
  }
  if(city.highway(x,z,p.y))return true;
  if(p.mode===1&&city.highway(p.x,p.z,p.y)?.gap)return true;
  if(p.mode===1&&ob<=0&&!city.onLand(x,z)&&!city.crossing(x,z,16)&&!tunnelAt(p.x,p.z))return true;
  if(p.mode===1&&p.y>upland(p.x,p.z)+3&&city.highway(p.x,p.z,p.y)){
   const join=city.crossing(x,z,9);
   if(!join||Math.abs(join.heightAt(x)-p.y)>3)return false;
  }
  const span=city.crossing(x,z,p.mode===1?8.85:12.25);
  if(span&&p.y>=span.heightAt(x)-2)return true;
  if(tunnelAt(x,z))return true;
  if(ob>0||lakeGround(x,z)===-3)return false;
  if(p.mode===1&&Math.abs(x)<42&&Math.abs(z-lakeZ)<5)return false;
  const ramp=rampHeight(x,z);
  if(ramp!==null){
   if(p.y>=ramp-1.1&&z>islandRamp.start+8&&Math.abs(x-islandRamp.x)>islandRamp.width/2-(p.mode===1?1:.35))return false;
   return true;
  }
  if(p.y<33&&x>=1078&&x<=1232&&Math.abs(z+2040)<18)return city.onLand(x,z);
  let b=city.crossing(x,z,15.5);
  if(b&&p.y>=b.heightAt(x)-2&&x>b.x1+1.4&&x<b.x2-1.4&&Math.abs(z-b.z)>(p.mode==1?8.82:12.3))return false;
  return city.onLand(x,z)||!!(span&&p.y>=span.heightAt(x)-2)
 }

 function impairedControls(input,dt){
  if(!p.sway||p.chute){delayedSteer=0;return}
  if(p.mode===0){input.turn=clamp(input.turn+p.sway*.49*Math.sin(t*2.1),-1,1);return}
  const air=p.mode===2,amount=p.sway;
  const wander=.67*Math.sin(t*1.87)+.33*Math.sin(t*3.63+.72);
  delayedSteer=damp(delayedSteer,input.turn,1/(.06+.3*amount),dt);
  input.turn=clamp(mix(input.turn,delayedSteer,.35+.65*amount)
   +amount*wander*(air?.45:.54),-1,1);
  // Keep the aircraft grounded until the player commands takeoff.
  if(air&&!p.grounded){
   const bob=.7*Math.sin(t*1.57)+.3*Math.sin(t*3.2);
   input.lift=clamp(input.lift*(1-.22*amount)+bob*.31*amount,-1,1);
  }
 }
 let aimTurn=false;
 function advance(dt){
  const dir=clamp(down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+stickY,-1,1),turn=clamp(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+stickX,-1,1),boost=down('ShiftLeft','ShiftRight');
  const input={dir,turn,boost,brake:down('Space'),lift:down('KeyE','Space')-down('KeyQ','ControlLeft','KeyF'),jump:queuedJump};
  if(seated()){
   if(!(dir||turn||input.jump||input.brake)){queuedJump=false;return}
   p.sitting=null;queuedJump=false;
  }
  if(p.boat){queuedJump=false;boats.drive(dt,input,mouse.desktop);return}
  if(p.skate){queuedJump=false;skate.drive(dt,{...input,mouse:mouse.desktop});return}
  if(casino.active){queuedJump=false;Object.assign(input,{dir:0,turn:0,boost:false,brake:false,lift:0,jump:false})}
  const yawBefore=p.yaw;
  const desktopWalk=mouse.desktop&&p.mode===0&&!p.chute;
  const armedFoot=p.mode===0&&!p.chute&&!p.knockdown&&!p.restrained&&!casino.active&&!!models[0].userData.armed;
  if(desktopWalk){
   input.dir=Math.min(1,Math.hypot(dir,turn));input.turn=0;
  }
  p.turnInput=turn;
  if(!desktopWalk)impairedControls(input,dt);
  p.wheelie=p.mode===1&&!!input.boost&&input.dir>0&&!input.brake;
  if(p.mode===0&&(p.crouch>.05||p.restrained)){
   const scale=p.restrained?0:1-.53*p.crouch;
   input.dir*=scale;input.strafe=(input.strafe||0)*scale;input.jump=false;
   if(p.restrained||!realNY&&ferry.nearby(p,t))input.boost=false;
  }
  if(desktopWalk&&input.dir&&!p.knockdown){
   const view=p.yaw+p.orbit;
   const heading=view+Math.atan2(turn,dir);
   const targetYaw=armedFoot?view:heading;
   p.yaw=wrap(p.yaw+wrap(targetYaw-p.yaw)*(1-Math.exp(-16*dt)));
   if(armedFoot){
    const delta=wrap(view-p.yaw);
    if(Math.abs(delta)>1.05)p.yaw=wrap(view-Math.sign(delta)*1.05);
   }
   p.orbit=wrap(view-p.yaw);
   // Movement follows the camera while the avatar turns toward the new heading.
   const speed=input.dir,offset=heading-p.yaw;
   input.dir=speed*Math.cos(offset);
   input.strafe=speed*Math.sin(offset);
   aimTurn=false;
  }else if(armedFoot){
   const view=p.yaw+p.orbit;
   const delta=wrap(view-p.yaw);
   // Turn-in-place: allow a small torso twist, then pivot the hips to follow.
   // Clamp within the torso limit so a quick 180° flick keeps the gun on target.
   if(Math.abs(delta)>.58)aimTurn=true;
   if(aimTurn&&(desktopWalk||!turn)){
    p.yaw=wrap(p.yaw+delta*(1-Math.exp(-12*dt)));
    if(Math.abs(wrap(view-p.yaw))<.05)aimTurn=false;
   }
   const clamped=wrap(view-p.yaw);
   if(Math.abs(clamped)>1.05){
    p.yaw=wrap(view-Math.sign(clamped)*1.05);
    aimTurn=true;
   }
   p.orbit=wrap(view-p.yaw);
  }else aimTurn=false;
  if(armedFoot)models[0].userData.aimYaw=clamp(wrap(p.orbit),-1.15,1.15);
  input.walkingTarget=pickpocket.walkingTarget;
  const steps=Math.ceil(dt*120);
  for(let i=0;i<steps&&!p.crashed;i++){
   input.frameFraction=(i+1)/steps;
   physics.step(dt/steps,input);queuedJump=input.jump=false;
  }
  if(p.crashed){thrown=false;return}
  if(thrown)return throwRider();
  if(p.mode===2&&t>=recordAt&&p.clearance>3&&city.obstacle(p.x,p.z,8)<p.y-1){
   history.push({x:p.x,y:p.y,z:p.z,yaw:p.yaw});if(history.length>7)history.shift();recordAt=t+.18;
  }
  if(mouse.desktop&&p.mode!==0)p.orbit=wrap(p.orbit+yawBefore-p.yaw);
  if(!mouse.desktop&&!drag&&!(p.mode===0&&p.close)&&(Math.abs(dir)>.1||Math.abs(turn)>.1)&&t-interact>.7){p.orbit=damp(p.orbit,0,1.86,dt);p.pitch=damp(p.pitch,0,1.26,dt)}
  // Keep the camera heading independent of the avatar crossing the angle seam.
  p.view=wrap(p.yaw+p.orbit);
 }
 let windowBlend=0,windowOffset=0;
 const windowRotation=new T.Quaternion(),windowAngles=new T.Euler();
 function positionCamera(){
  if(deathAt!==null&&!p.crashed)return frameDeathCamera();
  if(p.cuffing&&!transfer)return frameCamera({...p,view:p.yaw+.78,pitch:0,zoom:.76,close:false});
  if(!transfer){
   const showAction=p.knockdown||bodyLoot||p.fareBoarding||pursuit.escapeGrip()||p.boarding&&['Taxi','Executive driver'].includes(world.job?.name);
   return frameCamera(showAction&&p.close?{...p,close:false}:p);
  }
  const {enter,car,eye,orientation,fov,start}=transfer;
  if(transfer.driver){
   const avatar=models[0],target=transfer.driver.o.position,view=-avatar.rotation.y;
   const focusX=mix(avatar.position.x,target.x,.26),focusZ=mix(avatar.position.z,target.z,.26);
   frameCamera({...p,x:focusX,z:focusZ,view:view+transfer.side*.68,yaw:view,orbit:0,pitch:0,zoom:1.08,close:false});
   const blend=1-T.MathUtils.smoothstep(t-start+1.35,0,.48);
   camera.position.lerp(eye,blend);camera.quaternion.slerp(orientation,blend);
   camera.fov=mix(fov,camera.fov,1-blend);camera.updateProjectionMatrix();
   return;
  }
  frameCamera(enter?{...p,...car,mode:1,view:car.yaw,orbit:0,pitch:0,close:false,grounded:true}:p);
  const u=T.MathUtils.smoothstep((t-start)/.95,0,1);
  camera.position.lerp(eye,1-u);
  camera.quaternion.slerp(orientation,1-u);
  camera.fov=mix(fov,camera.fov,u);camera.updateProjectionMatrix();
 }
 const deathEye=new T.Vector3(),deathOrientation=new T.Quaternion();
 let deathAt=null,deathFov=51,deathView=0,deathHeading=0,deathTravel=0;
 function frameDeathCamera(){
  const pull=T.MathUtils.smoothstep(t-deathAt,0,1.4);
  const foot=p.mode===0;
  const body=models[p.mode].position;
  aim.set(body.x,p.y+(foot?mix(1.18,.42,pull):1.35),body.z);
  const range=(foot?7.4:13)*(camera.aspect<1?1.25:1);
  v.set(aim.x-Math.sin(deathView)*range,aim.y+(foot?3.6:5.2),aim.z+Math.cos(deathView)*range);
  v.lerp(deathEye,1-pull);
  for(let f=.10;f<=1;f+=.035){
   if(city.obstacle(mix(aim.x,v.x,f),mix(aim.z,v.z,f),.26)>mix(aim.y,v.y,f)-.28){
    v.lerp(aim,1-Math.max(.05,f-.055));break;
   }
  }
  camera.position.copy(v);
  camera.lookAt(aim);
  camera.quaternion.slerp(deathOrientation,1-pull);
  camera.fov=mix(deathFov,Math.max(62,deathFov),pull);
  camera.updateProjectionMatrix();
 }
 let camReach=1,camStamp=-1;
 function frameCamera(p){
  if(p.skate&&deathAt===null&&!models[0].userData.armed)return skate.frame(camera);
  if(p.boat)return boats.frame(camera);
  if(p.ride?.ferry){
   if(p.close){
    camera.position.set(p.x+Math.sin(p.yaw)*24,p.y+1.7,p.z-Math.cos(p.yaw)*24);
    camera.rotation.set(-p.pitch-.08,-p.view,0,'YXZ');
   }else{
    if(p.ride.dock){
     const s=ferryStops[p.ride.index],a=s.hudson?PI/2:0;
     const dx=Math.sin(a)*p.ride.dock,dz=Math.cos(a)*p.ride.dock;
     const x=p.x+dx*35,z=p.z+dz*35,r=13*p.zoom,angle=a+p.orbit+.54;
     camera.position.set(x+r*Math.cos(angle),clamp(5+p.pitch*10,2,16),z-r*Math.sin(angle));
     camera.lookAt(x,1,z);return;
    }
    const range=76*p.zoom*(camera.aspect<1?1.45:1);
    const elevation=clamp(.34+p.pitch,.12,1.3);
    camera.position.set(p.x-Math.sin(p.view)*range*Math.cos(elevation),5+range*Math.sin(elevation),p.z+Math.cos(p.view)*range*Math.cos(elevation));
    camera.lookAt(p.x,5,p.z);
   }
   return;
  }
  if(p.ride){
   const d=p.close?0:7;
   camera.position.set(p.x-d*Math.sin(p.view),p.y+(p.close?1.55:4),p.z+d*Math.cos(p.view));
   camera.rotation.set(-p.pitch-(p.close?.12:.33),-p.view,0,'YXZ');
   return;
  }
  let air=p.mode==2,car=p.mode==1;
  if(p.crashed){
   const u=1-p.recoverIn/respawnTime,pull=1-Math.pow(1-u,3);
   camera.fov=58+pull*9;camera.updateProjectionMatrix();
   aim.set(p.x,p.y+1.8+pull*1.95,p.z);
   v.copy(crashEye).sub(aim);v.y=Math.max(3,v.y);
   v.setLength(Math.max(v.length(),14)+pull*12);v.y+=pull*4;v.add(aim);
   // Retreat along the last unobstructed camera ray, even in narrow streets.
   for(let f=.18;f<1;f+=.036){
    const x=mix(aim.x,v.x,f),z=mix(aim.z,v.z,f);
    if(city.obstacle(x,z,.26)>mix(aim.y,v.y,f)-.28){v.lerp(aim,1-f+.05);break}
   }
   camera.position.copy(v);camera.lookAt(aim);return;
  }
  if(!air&&!car&&p.close){
   camera.fov=p.scope?26:74;camera.updateProjectionMatrix();
   camera.position.set(p.x,p.y+1.65-p.eyeDrop,p.z);camera.rotation.set(-p.pitch,-p.view,0,'YXZ');return
  }
  let dist=p.chute?13:(air?p.plane?planeTypes[p.jetSize].camera:p.close?13.8:18.7:car?p.close?5.84:8.35:p.close?2.53:4.7)*p.zoom;
  if(p.towing)dist=15*p.zoom;
  if(car&&p.workRig){dist=Math.max(dist,p.workRig==='tow'?18:13);}
  const indoors=!air&&!car&&!!city.inShop?.(p);
  if(indoors)dist=Math.min(dist,2.3);
  const speed=Number.isFinite(p.speed)?Math.abs(p.speed):0;
  let fov=(air?50:car?62:59)+Math.min(7,speed*.11);
  if(camera.aspect<1.3)dist*=Math.min(1.85,Math.pow(1.3/camera.aspect,.68));
  if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}
  let sx=Math.sin(p.view),cz=Math.cos(p.view),elev=(air?.35:car?.251:.20)+p.pitch;
  // Frame the aircraft below the sight, leaving extra room for the tail
  // on steep views. Weapons and lock detection use this same camera ray.
  const airLift=(.174+.055*Math.abs(Math.sin(elev)))*Math.tan(fov*PI/360)/Math.tan(25*PI/180);
  if(air)dist*=1.12+.74*Math.sin(elev)**2;
  // On steep descents the roof otherwise hides the lit part of the road.
  if(!car&&!air&&p.apronLift&&!models[0].userData.armed){
   dist+=p.apronLift*5;
   elev+=p.apronLift*.86;
  }
  if(car&&p.grounded)elev+=clamp(-p.tilt*Math.cos(p.orbit)-.025,0,.17);
  let base=p.y+(air?p.plane?planeTypes[p.jetSize].height:1.69:car?1.02:p.chute?3.3:1.3-Math.min(1,p.clearance||0)*.47),off=air?1.0:0;
  let centerX=p.x-Math.sin(p.yaw)*off,centerZ=p.z+Math.cos(p.yaw)*off;
  if(car&&p.workRig){
   base+=1.1;elev+=.09;
   const tail=p.workRig==='tow'?3.8:p.workRig==='bus'?1.6:0;
   centerX-=Math.sin(p.yaw)*tail;centerZ+=Math.cos(p.yaw)*tail;
  }
  if(car&&(p.boarding||p.fareBoarding)){
   // The driver sees the curb as passengers or the stretcher move to the door.
   const stop=p.fareBoarding||world.job?.stop;
   if(stop){
    const dx=stop.x+(p.fareBoarding?0:5)-centerX,dz=stop.z-centerZ;
    centerX+=dx*.33;centerZ+=dz*.33;
    elev+=.09;dist=Math.max(dist,Math.hypot(dx,dz)*.9+7);
   }
  }
  if(p.plane&&p.loopPitch){
   // Rotate the chase camera about the wing axis, including through vertical.
   const a=p.loopPitch*clamp((p.loopPitch-.38)/.62,0,1),back=dist*Math.cos(elev-a),height=dist*Math.sin(elev-a);
   camera.position.set(centerX-sx*back,base+height,centerZ+cz*back);
   camera.up.set(-sx*Math.sin(a),Math.cos(a),cz*Math.sin(a));
   camera.lookAt(centerX,base,centerZ);camera.rotateX(airLift);camera.up.set(0,1,0);
   return;
  }
  // Shift the camera to the right shoulder to keep the reticle clear
  // of the player's head. Drag controls the same pitch in both views.
  const aiming=!car&&!air&&!p.chute&&models[0].userData.armed;
  if(aiming){
   const side=Math.min(.95,dist*.2);
   centerX+=cz*side;centerZ+=sx*side;
   base=p.y+1.53;elev=p.pitch+.055;
  }
  if(!car&&!air)base-=p.eyeDrop||0;
  if(p.towing){
   const truck=p.towTruck;
   const weight=Math.min(.44,4/Math.max(1,Math.hypot(truck.x-p.x,truck.z-p.z)));
   centerX=mix(p.x,truck.x,weight);centerZ=mix(p.z,truck.z,weight);
   elev+=.16;
  }
  if(car&&windowBlend){
   centerX+=cz*windowOffset;centerZ+=sx*windowOffset;
   base=mix(base,p.y+(p.workRig?2.62:2.12),windowBlend);
   elev=mix(elev,p.pitch+.075,windowBlend);
  }
  let len=dist*Math.cos(elev);
  v.set(centerX-sx*len,base+Math.sin(elev)*dist,centerZ+cz*len);
  v.y=Math.max(v.y,p.y+(air?1.65:.47));
  if(indoors)v.y=Math.min(v.y,p.y+2.75);
  const walled=f=>{const h=city.obstacle(mix(centerX,v.x,f),mix(centerZ,v.z,f),indoors?.16:.42);return h!==-4&&h>mix(base,v.y,f)-.5};
  const distance=Math.hypot(v.x-centerX,v.y-base,v.z-centerZ);
  const steps=Math.max(1,Math.ceil(distance/.25));
  let reach=1;
  for(let step=1;step<=steps;step++){
   const f=step/steps;
   if(!walled(f))continue;
   // Refine the first blocked interval and leave a small gap at the wall.
   let lo=(step-1)/steps,hi=f;
   for(let i=0;i<6;i++){const mid=(lo+hi)/2;if(walled(mid))hi=mid;else lo=mid}
   reach=Math.max(0,lo-.08/Math.max(distance,.08));break;
  }
  // Pull in immediately at walls and ease back out when the path clears.
  const since=t-camStamp;camStamp=t;
  camReach=since>=0&&since<.2?Math.min(reach,damp(camReach,reach,3,since)):reach;
  if(camReach<1)v.lerpVectors(aim.set(centerX,base,centerZ),v,camReach);
  if(aiming){
   camera.position.copy(v);camera.rotation.set(-p.pitch-.023,-p.view,0,'YXZ');return;
  }
  let target=base+dist*(air?0:car?.092:.06);
  camera.position.copy(v);camera.lookAt(centerX,target,centerZ);
  if(!air&&elev<-.1)camera.rotateX(Math.min(.86,-elev-.1)*.86);
  if(air)camera.rotateX(airLift+Math.max(0,-elev)*.87);
  if(car&&windowBlend){
   windowRotation.setFromEuler(windowAngles.set(-p.pitch-.023,-p.view,0,'YXZ'));
   camera.quaternion.slerp(windowRotation,windowBlend);
  }
 }
 const mirror=$('rearView'),mirrorContext=mirror.getContext('2d',{alpha:false});
 const rearCamera=new T.PerspectiveCamera(31,4,.15,2400);
 let mirrorTime=-1,mirrorVehicle=null,reflectionDeferred=false;
 function mirrorDue(active){
  mirror.hidden=phoneUI||!!p.towing||p.mode===0||p.crashed||!!p.ride;
  if(mirror.hidden){mirrorVehicle=null;return false}
  const rate=display.quality==='high'?20:display.quality==='medium'?15:10;
  return mirrorVehicle!==active||t-mirrorTime>=1/rate;
 }
 function rearView(active){
  mirrorVehicle=active;mirrorTime=t;
  const car=p.mode===1;
  rearCamera.position.set(p.x,p.y+(car?1.55:2.4),p.z);
  const far=Math.min(camera.far,2400+Math.max(0,p.clearance-30)*12);
  if(rearCamera.far!==far){rearCamera.far=far;rearCamera.updateProjectionMatrix()}
  rearCamera.rotation.set((car?-0.075:-.13)-p.tilt,PI-p.yaw,-p.roll,'YXZ');
  // Copy a small rear-facing pass before the main camera clears the frame.
  const scale=renderer.getPixelRatio(),w=Math.min(384,canvas.width,canvas.height*4),h=Math.floor(w/4);
  const visible=active.visible;
  active.visible=false;
  renderer.setScissorTest(true);
  renderer.setScissor(0,0,w/scale,h/scale);
  renderer.setViewport(0,0,w/scale,h/scale);
  renderer.render(scene,rearCamera);
  mirrorContext.drawImage(canvas,0,canvas.height-h,w,h,0,0,384,96);
  renderer.setScissorTest(false);
  renderer.setViewport(0,0,canvas.width/scale,canvas.height/scale);
  active.visible=visible;
 }
 // Docks and the casino are built from Manhattan street data; the regional map keeps its ferries.
 boats=!realNY?{update(){},drive(){},pose(){},ride(){},frame(){},leave(){},key:()=>false}:boatSystem({p,city,scene,world,pursuit,hurt,notify:notifyPlayer,locked:()=>!!(world.busy||world.job||world.room||world.onHeist||multiplayer.ride||transfer||p.towing)});
 casino=!realNY?{update(){},key:()=>false,active:false}:casinoSystem({p,city,scene,world,clear,locked:()=>!!(world.busy||world.job||world.room||world.onHeist||multiplayer.ride||transfer||p.towing)});
 mouse.watchCasino();
 bounty=!realNY?{update(){},key:()=>false}:bountySystem({p,city,scene,world,boats,notify:notifyPlayer,locked:()=>!!(world.job||world.room||world.onHeist||multiplayer.ride||transfer||p.towing)});
 packages=!realNY?{update(){}}:hiddenPackages({p,city,scene,world,notify:notifyPlayer});
 skate=!realNY?{update(){},drive(){},pose(){},frame(){},leave(){},key:()=>false}:skateSystem({p,city,scene,world,life,hurt,notify:notifyPlayer,locked:()=>!!(world.busy||world.job||world.room||world.onHeist||multiplayer.ride||transfer||p.towing)});
 pickpocket=pickpocketSystem({p,world,life,city,scene,doors,pursuit,hurt,sound,notify:notifyPlayer,
  available:()=>!ui.practicing&&!multiplayer.ride&&!transfer&&!bodyLoot&&!p.callingTow&&!p.towing});
 const pocketView=new T.Group();
 scene.add(pocketView);pocketView.visible=false;
 let pocketAvatar,pocketArm;
 function drawPocketArm(avatar){
  if(!p.close||p.mode!==0||!pickpocket.reach)return;
  if(pocketAvatar!==avatar){
   pocketView.clear();pocketAvatar=avatar;pocketArm=avatar.userData.makePickpocketArm();
   pocketView.add(pocketArm.sleeve);
  }
  const reach=pickpocket.reach,{sleeve,forearm}=pocketArm;
  pocketView.position.copy(camera.position);
  pocketView.quaternion.copy(camera.quaternion);
  sleeve.position.set(.34,-.56+.23*reach,-.26);
  sleeve.rotation.set(.66+.96*reach,-.28,.13);
  forearm.rotation.x=.45-.28*reach;
  pocketView.visible=true;
 }
 let prevT=0;
 let reflectionX=Infinity,reflectionZ=Infinity,nearReflectionWater=true;
 const reflectionRates={high:26,medium:14,low:7},inlandReflectionRates={high:7,medium:6,low:4};
 function reflectionRate(){
  const rates=city.nearWater&&camera.position.y<35&&!nearReflectionWater?inlandReflectionRates:reflectionRates;
  return rates[display.quality];
 }
 function updatePersonalVehicle(){
  const occupied=p.mode===1&&!p.crashed&&!riding()&&!p.ride;
  const car=occupied?p:parkedCar;
  if(!car||p.towing)return;
  const {x,y,z,yaw}=car;
  if(car.fuelLeak&&!car.burned){
   const tx=x+Math.cos(yaw)*.72-Math.sin(yaw)*1.45,tz=z+Math.sin(yaw)*.72+Math.cos(yaw)*1.45;
   const prev=car.lastLeak;
   if(prev&&Math.hypot(tx-prev.x,tz-prev.z)>.35){
    fx.fuelStreak(prev.x,prev.y,prev.z,tx,y,tz);
    car.lastLeak={x:tx,y,z:tz};
   }else if(!prev)car.lastLeak={x:tx,y,z:tz};
  }else if(car.lastLeak)car.lastLeak=null;
  if(!car.damage&&(car.fuelLeak||car.radiatorLeak||car.wreckKind)){
   car.fuelLeak=car.radiatorLeak=false;car.wreckKind=null;car.lastLeak=null;
  }
  const beforeFire=car.heat?.fireAt,beforeKind=car.wreckKind;
  const destroyed=vehicleDamage.heat(car,t,life.vehicleFX,x,y,z,yaw,car.damage||0,car.crashDamage?.engine||0);
  if(occupied){
   if(beforeFire==null&&car.heat?.fireAt!=null)notifyPlayer(car.fuelLeak?'Fuel fire · Get out now':'Engine fire · Get out now');
   else if(beforeKind!==car.wreckKind){
    if(car.wreckKind==='steam')notifyPlayer('Radiator blown · Engine overheated');
    else if(car.wreckKind==='seized')notifyPlayer('Engine seized · Car disabled');
    else if(car.wreckKind==='structural')notifyPlayer('Chassis wrecked · Car disabled');
   }
  }
  if(!destroyed)return;
  life.wrecks.destroy(x,y,z,yaw,'player',t,models[1]);
  models[1].visible=false;
  car.burned=true;car.damage=1;car.disabled=true;
  if(occupied){
   const {vx,vy,vz}=p;
   p.crashed=true;p.speed=p.vx=p.vy=p.vz=p.throttle=0;
   crash({x,y,z,vx,vy,vz,water:false,destroyedVehicle:true});
  }else{
   if(transfer?.driver?.jack)cancelJack();
   if(transfer){models[1].userData.door(0,0);transfer=null;p.changingSeat=false}
   world.rememberCar(car);
   parkedCar=p.parkedVehicle=null;
   life.vehicleFX.explode(x,y,z);
   const distance=Math.hypot(p.x-x,p.y-y,p.z-z);
   if(distance<7&&!world.room)hurt((7-distance)*9,car);
  }
 }
 let previousRide;
 function render(dt){
  flashDamage();
  multiplayer.draw(dt);
  const ride=multiplayer.ride;
  if(ride){
   if(!previousRide){keys.clear();p.yaw=p.view=ride.yaw;p.orbit=0}
   const blend=1-Math.exp(-18*dt);
   p.x+=(ride.x-p.x)*blend;p.y+=(ride.y-p.y)*blend;p.z+=(ride.z-p.z)*blend;
   p.yaw=ride.yaw;p.speed=0;p.vy=0;
  }else if(previousRide){
   p.x=previousRide.x+2.1*Math.cos(previousRide.yaw);
   p.z=previousRide.z+2.1*Math.sin(previousRide.yaw);
   p.y=city.ground(p.x,p.z,previousRide.y);
   p.grounded=true;
  }
  previousRide=ride;
  const practiceStart=ui.practicing&&dt>0?{x:p.x,y:p.y,z:p.z,mode:p.mode}:null;
  t+=dt;
  p.crouch=damp(p.crouch||0,p.mode===0&&p.grounded&&!transfer&&!p.ride&&!p.restrained&&p.crouchOn?1:0,13,dt);
  city.flights?.update(t);
  if(cityClock.automatic)cityClock.minutes=(cityClock.minutes+dt*1440/1800)%1440;
  weather.advance(p.paused?0:dt,p);
  p.cityNight=atmosphere.cycle(cityClock.minutes/60).night;
  recoverHealth(dt);
  if(p.health===0){
   if(deathAt===null){
    deathAt=t;deathEye.copy(camera.position);deathOrientation.copy(camera.quaternion);
    deathFov=camera.fov;deathView=p.view;
    const at=world.room?.location||p;
    const dx=fatalSource?at.x-fatalSource.x:0,dz=fatalSource?at.z-fatalSource.z:0;
    // Use the force direction. A hit from ahead sends the player onto their back.
    if(Math.hypot(dx,dz)>.01)deathHeading=Math.atan2(dx,-dz);
    else if(!world.room&&Math.hypot(p.vx,p.vz)>.35)deathHeading=Math.atan2(p.vx,-p.vz);
    else deathHeading=at.yaw;
    fatalSource=null;
    deathTravel=clamp(.48+Math.abs(p.speed)*.075,.48,.95);
    if(p.mode===0&&!p.bodyFall&&!world.room&&!world.busy&&!p.ride&&!p.boat&&!ride){
     if(p.skate)skate.leave();
     physics.knockDown(Math.sin(deathHeading),-Math.cos(deathHeading),deathTravel*2.4,0);
    }
    if(transfer){
     if(transfer.driver?.jack)cancelJack();
     models[1].userData.door(0,0);
     transfer=null;
    }
   }
   if(p.crashed)p.recoverIn=Math.max(0,p.downUntil-t);
   if(t>=p.downUntil&&multiplayer.respawn())world.respawn();
  }
  if(p.health>0)deathAt=null;
  $('deathScreen').hidden=deathAt===null||p.paused||t-deathAt<.84;
  stepBodyLoot(dt);
  const specialFrame=renderer.info.render.frame;
  const indoorForward=clamp(down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+stickY,-1,1);
  const indoorStrafe=mouse.desktop?
   clamp(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+stickX,-1,1):
   +(keys.has('KeyD')||keys.has('ArrowRight'))-+(keys.has('KeyA')||keys.has('ArrowLeft'));
  const indoorTurn=mouse.desktop?0:
   clamp(+(touchKeys.has('KeyD')||touchKeys.has('ArrowRight'))-+(touchKeys.has('KeyA')||touchKeys.has('ArrowLeft'))+stickX,-1,1);
  if(world.special(dt,t,indoorForward,indoorStrafe,indoorTurn,deathAt===null?null:t-deathAt,deathHeading)){
   if(parkedCar&&p.mode!==1)updatePersonalVehicle();
   updateArrestVisuals();
   chatter(p,life.footTargets,t,cityClock.minutes,true);
   const listener=audioListener();
   sound.updateSpatialVoices(listener);sound.updateWorldSounds(listener,dt,[],[]);
   if(renderer.info.render.frame!==specialFrame)optics(dt);
   sound.update(p,world.room?.speed);return
  }
  if(p.health>0&&p.crashed){
   p.recoverIn-=dt;
   if(p.recoverIn<=0){
    if(p.mode!==2&&p.lifeMode)notifyPlayer('Recovery · '+world.bill('Recovery',125));
    recover();
   }
  }else if(p.health>0&&!ride&&!p.ride&&!transfer&&!p.towing&&!bodyLoot)advance(dt);
  else if(!p.health&&p.mode===0&&p.bodyFall&&!ride&&!p.ride){
   const steps=Math.ceil(dt*120);
   for(let i=0;i<steps;i++)physics.tumble(dt/steps);
  }
  const fall=p.knockdown&&!p.bodyFall?Math.min(T.MathUtils.smoothstep(trafficKnockdownTime-p.knockdown,0,.23),
   T.MathUtils.smoothstep(p.knockdown,0,.46)):0;
  p.eyeDrop=p.mode===0?.44*p.crouch+.67*(p.stagger||0)+.9*fall:0;
  if(p.mode===0&&!transfer)world.blockDoor(p);
  if(p.towing)world.towStep(dt);
  if(!realNY){
   const onFoot=!p.paused&&!p.ride&&!ride&&p.mode===0&&p.health&&!p.crashed&&!p.restrained&&!p.knockdown&&
    !transfer&&!bodyLoot&&!p.towing&&!world.busy&&!world.onHeist;
   const patrol=ferry.stepGuards(dt,t,p,onFoot);
   const terminal=onFoot?ferry.nearby(p,t):null;
   const crossing=ferry.walkGangway(terminal,t,p);
   if(crossing?.board){clear();ferry.start(terminal,t,p)}
   const event=patrol||crossing;
   if(event?.message)notifyPlayer(event.message);
   if(event?.line!=null){
    sound.ferryGuard(event.line,{x:event.guard.x,y:1.8,z:event.guard.z},audioListener());
   }
  }
  if(!realNY&&ferry.update(t,p))restart();
  record.hidden=realNY||p.mode!==1||!jumpBest;
  if(t>=jumpUntil)jumpResult.hidden=true;
  const stop=p.ride?null:nearbyRide();
  rideButton.hidden=p.paused||!!(p.lifeMode&&p.ride?.ferry)||!(p.ride||stop);
  if(!rideButton.hidden){
   rideButton.textContent=p.ride?.ferry?'Arrive now · '+p.ride.left+'s left':p.ride?'E · Exit ride':stop?.berth?'E · Pay $'+ferryFare+' · '+ferryStops[stop.i^1].name:'E · Ride '+stop?.name;
  }
  refreshPicker();
  $('ferryView').hidden=p.paused||!p.ride?.ferry;
  $('ferryView').textContent=p.close?'Outside view':'Deck view';
  updateHeadlights();
  $('rollBtn').hidden=false;$('loopBtn').hidden=!!p.plane;
  const active=models[p.mode];
  const hover=p.mode===2&&!p.plane?Math.sin(t*1.23)*.108*clamp(p.clearance/4,0,1):0;
  active.position.set(p.x,p.y+.012+hover+.22*fall,p.z);
  p.footHeight=p.mode===0&&p.grounded&&!p.roofWalk&&!transfer&&!fall?footHeight:null;
  active.rotation.set(p.tilt+1.53*fall,-p.yaw,p.roll,'YXZ');
  // In a pond the body rides low in the water, up to the waist or the door sills.
  const wet=realNY&&p.mode<2&&p.y<.6&&!p.ride?pondAt(p.x,p.z):0;
  active.position.y-=wet*(p.mode===0?.95:.6);
  spray(dt,p.x,p.z,p.speed,wet,p.mode===0?.6:2.1);
  boats.pose(active,t);
  active.userData.update(t,dt,!p.health||p.bodyFall||fall||p.boat||p.skate?0:p.speed,p.steer,p);
  skate.pose(active,p.mode===0);
  boats.ride(active);
  if(seated()){
   const a=p.sitting;active.position.set(a.x,a.y,a.z);active.rotation.set(0,-a.yaw,0,'YXZ');
   active.userData.seatPose(1,0,.35);
  }
  if(bodyLoot){
   const age=bodyLoot.elapsed;
   const bend=bodyLoot.register ? .65*T.MathUtils.smoothstep(age,0,.22)*(1-T.MathUtils.smoothstep(age,.63,.85)):
    T.MathUtils.smoothstep(age,0,.38)*(1-T.MathUtils.smoothstep(age,1.05,1.43));
   active.userData.lootPose(bend,Math.sin(age*17)*bend);
  }
  if(p.bodyFall&&p.mode===0&&!p.ride&&!ride){
   const body=p.bodyFall,floor=p.y-Math.max(0,p.clearance);
   active.userData.collapse(body.age,floor,p.yaw,0,body.heading,null,body,
    p.health?T.MathUtils.smoothstep(p.knockdown,0,.46):1);
  }else if(deathAt!==null&&p.mode===0&&!p.ride&&!ride){
   if(!p.grounded&&p.clearance>0){
    const drop=Math.min(p.clearance,-p.vy*dt+7.7*dt*dt);
    p.vy-=15.4*dt;p.y-=drop;p.clearance-=drop;
    active.position.y-=drop;
   }
   active.userData.collapse(t-deathAt,p.y,p.yaw,deathTravel,deathHeading,
    (x,z)=>city.obstacle(x,z,.32)<p.y+.37);
  }
  if(parkedCar&&p.mode===1&&!transfer&&!world.job)parkedCar=null;
  if(parkedCar&&!world.job)models[1].visible=true;
  if(transfer?.driver?.jack&&(!p.health||p.crashed))cancelJack();
  if(transfer)animateSeat(dt);
  p.changingSeat=!!transfer;
  updatePersonalVehicle();
  world.tune();
  // The rider shows only while the bike is being ridden.
  if(models[1].setRider){
   const rider=models[1].setRider(world.data.outfit,world.data.hair);
   if(rider)rider.visible=p.mode===1&&!transfer&&!p.crashed&&!p.close&&p.health>0;
  }
  windowBlend=p.mode===1&&!transfer&&!p.ride?damp(windowBlend,p.windowAim?1:0,13,dt):0;
  windowOffset=windowBlend?damp(windowOffset,1.72*windowBlend*(p.windowSide||-1),10,dt):0;
  if(p.mode!==0)models[0].visible=false;
  sonic.update(p,models[p.mode],t);
  boats.update(t,dt);casino.update(t);skate.update(t,dt);bounty.update(t,dt);packages.update(t);crush(t);
  fx.update(dt,p);updateShadow();
  for(const update of city.updates)update(t,p);
  positionCamera();
  p.parkedVehicle=parkedCar;life.quality=display.quality;life(dt,t,p.x,p.z,p,camera);playPedestrianReaction();
  run(dt);if(parkedCar&&p.mode===0)life.nearby.push(parkedCar);parkLife(t);stands.update(t);pursuit.update(dt,t,world.inside?.kind==='Garage'?(world.atShop()||world.inside):p.mode===1&&p.stolen?world.atShop():null);life.medical.audio(p);repairs.update(t);scenery(p.x,p.z,p.y,t,display.quality);leaves(p.x,p.z,p.y,t,p.weather==='Rain');street(t,p.x,p.z,p);harbor(t,camera.position,dt);
  // A fixed pedestrian near plane loses centimetre-scale road layers at altitude.
  // Keep the nearest part of the aircraft in view when zoomed or pushed by walls.
  const near=p.mode===2&&!p.crashed?clamp(Math.min(p.clearance*.02,camera.position.distanceTo(p)*.42),.19,8):.19;
  if(Math.abs(near-camera.near)>.005||near===.19&&near!==camera.near){
   camera.near=near;camera.updateProjectionMatrix();
  }
  if(shake>.0005&&p.health>0){
   const a=shake*(matchMedia('(prefers-reduced-motion: reduce)').matches?.15:1);
   camera.position.y+=a*Math.sin(71*t);camera.rotateZ(.057*a*Math.cos(62*t));camera.rotateX(.061*a*Math.sin(91*t));shake*=Math.exp(-dt*5.3)
  }
  weather.drawRain(dt,display.quality);
  pickpocket.tick(t,dt,active);
  sight.update(dt,p.mode,camera);updateActivities();missiles.update(t,dt,down('KeyG'));world.update(dt,t);
  // Animate cloud drift and waves every frame, even at lower reflection rates.
  atmosphere.uniforms.clockT.value=t;
  const forceReflection=first||timeChanged;
  const mirrorActive=models[p.mode],updateMirror=mirrorDue(mirrorActive);
  const beforeReflections=renderer.info.render.frame;
  const wetStreet=city.wetReflection?.(renderer,camera,t,display.quality,atmosphere.water,weather.streaks,forceReflection);
  let drewReflection=renderer.info.render.frame!==beforeReflections;
  const {x:eyeX,z:eyeZ}=camera.position;
  if(city.nearWater&&(forceReflection||(eyeX-reflectionX)**2+(eyeZ-reflectionZ)**2>32**2)){
   reflectionX=eyeX;reflectionZ=eyeZ;
   nearReflectionWater=city.nearWater(eyeX,eyeZ,280);
  }
  if(!drewReflection&&(!wetStreet||nearReflectionWater)&&(forceReflection||t-prevT>1/reflectionRate())){
   // Give an overdue reflection the next frame even when the mirror is due again.
   if(updateMirror&&!forceReflection&&!reflectionDeferred)reflectionDeferred=true;
   else{
    const before=renderer.info.render.frame;
    atmosphere.update(t,mirrorActive,forceReflection);
    drewReflection||=renderer.info.render.frame!==before;
    prevT=t;reflectionDeferred=false;
   }
  }
  pursuit.poseGrip(models[0],t);
  updateArrestVisuals();
  if(updateMirror&&(!drewReflection||forceReflection||wetStreet&&t-mirrorTime>.25))rearView(mirrorActive);
  if(active===models[p.mode]&&!transfer)active.visible=!ride&&!p.crashed&&!p.ride?.ferry&&!(p.mode===0&&p.close&&p.health>0&&!p.knockdown&&!p.cuffing&&!bodyLoot&&!pursuit.escapeGrip());
  drawPocketArm(active);
  const before=renderer.info.render.frame;renderer.render(scene,camera);
  pocketView.visible=false;
  world.drawVenue?.();
  if(renderer.info.render.frame!==before)optics(dt);
  if(practiceStart)ui.practiceMotion(practiceStart,
   !!stickX||!!stickY||down('KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'),
   down('KeyE','Space'));
  chatter(p,life.footTargets,t,cityClock.minutes,ui.practicing||world.busy||!!ride);
  const listener=audioListener();
  sound.updateSpatialVoices(listener);sound.updateWorldSounds(listener,dt,life.footTargets,life.nearby,life.footAudio);
  world.capture();ui.update(t,first||timeChanged);sound.update(p);first=false;timeChanged=false;
 }
 let lastFrame=performance.now();
 let nextFrame=0;
 let nextPositionSave=0;
 function frame(now){
  // Book the next frame first, so one bad frame can never freeze the game.
  requestAnimationFrame(frame);
  if(display.fps){
   const interval=1000/display.fps;
   if(now+.4<nextFrame)return;
   nextFrame=now+interval-((Math.max(0,now-nextFrame))%interval);
  }else nextFrame=now;
  const elapsed=now-lastFrame,dt=clamp(elapsed*.001,0,.09);lastFrame=now;
  if(document.hidden||p.paused||first)resetFrameSample();
  else tuneResolution(elapsed);
  if(!document.hidden){
   if(!p.paused)render(dt);
   else if(first)render(0);
   else if(timeChanged){
    // Preview outdoors without replacing an interior or train view.
    if(!world.busy){
     const active=models[p.mode],visible=active.visible;
     atmosphere.cycle(cityClock.minutes/60);
     weather.drawRain(0,display.quality);
     updateHeadlights();
     if(!city.wetReflection?.(renderer,camera,t,display.quality,atmosphere.water,weather.streaks,true))atmosphere.update(t,active,true);
     active.visible=visible;
     renderer.render(scene,camera);
    }
    timeChanged=false;
   }
   if(now>=nextPositionSave){
    nextPositionSave=now+1000;
    savePosition();
   }
  }
 }
 if(mouse.desktop&&!notice)notifyPlayer('Mouse to look · Hold Alt for cursor');
 render(0);$('startup').hidden=true;ui.firstPlay();lastFrame=performance.now();requestAnimationFrame(frame);
 addEventListener('pagehide',savePosition);
 document.addEventListener('visibilitychange',()=>{
  resetFrameSample();lastFrame=performance.now();
  if(document.hidden)savePosition();
 });
}
function reportBoot(err){console.error(err);$('startupText').textContent='Couldn’t start the 3D view. '+(err.message||err)+' Try a browser with WebGL enabled.';$('startup').hidden=false}
requestAnimationFrame(()=>requestAnimationFrame(()=>{try{boot()}catch(err){reportBoot(err)}}));
