'use strict';

const multiplayer = (() => {
 let session, stream, timer, posePending=false;
 let currentJob, pending=Promise.resolve();
 let scene, readPose, status, roster, jobs, join, leave, combatHandler, voiceHandler, shotHandler, pendingVoice;
 let audioPeers=[],shotSounds=[],hornUntil=0;
 let combatRevision=0, combatDead=false, respawnPending=false;
 let crew, sharedJob, ride, rideModel, receiptHandler, crewPanel, crewForm, crewLeave, crewInfo, board, crewHud;
 const acknowledged=new Set();
 let boarding=false,boardNotice,boardNoticeUntil=0;
 const peers=new Map();
 const bagModels=new Map();
 let bags=[], carriedBag, bagHandler, bagHud, bagBusy=false, nextCash=0;


 async function post(route, data, target=session){
  const response=await fetch('multiplayer/'+route,{
   method:'POST',headers:{
    'Content-Type':'application/json',
    ...(target?{Authorization:'Bearer '+target.ticket}:{})
   },body:JSON.stringify(data),signal:AbortSignal.timeout(5000)
  });
  if(!response.headers.get('content-type')?.includes('application/json')){
   throw Error('Open the game through the multiplayer server.');
  }
  const result=await response.json();
  if(!response.ok)throw Object.assign(Error(result.error),{status:response.status});
  return result;
 }

 function disconnect(message){
  const previous=session;
  session=null;currentJob=null;crew=sharedJob=ride=null;
  pendingVoice=undefined;audioPeers=[];shotSounds=[];hornUntil=0;voiceHandler?.(null);
  boardNoticeUntil=0;combatRevision=0;combatDead=false;respawnPending=false;
  updateCrew();
  updateBags([],null);
  stream?.close();
  clearInterval(timer);
  peers.forEach(removePeer);
  peers.clear();
  roster.textContent=jobs.textContent=jobs.dataset.labels='';
  status.textContent=message;
  join.disabled=false;
  leave.disabled=true;
  if(previous)post('leave',{},previous).catch(()=>{});
 }

 function init(world, getPose, receive, receiveCombat, receiveBag, receiveVoice, receiveShot){
  scene=world;readPose=getPose;receiptHandler=receive;combatHandler=receiveCombat;bagHandler=receiveBag;voiceHandler=receiveVoice;shotHandler=receiveShot;
  bagHud=document.createElement('aside');
  bagHud.className='glass';
  bagHud.hidden=true;
  bagHud.setAttribute('role','status');
  bagHud.id='bagHud';bagHud.style.cssText='position:fixed;z-index:8;left:16px;bottom:155px;padding:10px;color:white;background:#17232e';
  document.body.append(bagHud);
  const button=document.createElement('button');
  button.type='button';button.className='glass';
  button.title='Multiplayer';button.setAttribute('aria-label','Multiplayer');
  button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/></svg><span>Multiplayer</span>';
  document.getElementById('actions').prepend(button);
  const dialog=document.createElement('dialog');
  dialog.id='multiplayerDialog';dialog.className='glass';
  dialog.style.cssText='color:#fff;background:#17232e;padding:24px;max-width:min(420px,85vw);border-radius:12px';
  dialog.innerHTML='<form><h2>Shared city</h2><p>Leave the code blank to create a city.</p><label>City code <input name="code" maxlength="8" autocomplete="off" spellcheck="false"></label> <button type="submit">Connect</button></form><p role="status"></p><p></p><ul></ul><button type="button" disabled>Leave city</button> <button type="button">Close</button>';
  document.body.append(dialog);
  const form=dialog.querySelector('form');
  join=form.querySelector('button');
  [status,roster]=dialog.querySelectorAll(':scope > p');
  jobs=dialog.querySelector('ul');
  [leave]=dialog.querySelectorAll(':scope > button');
  dialog.lastElementChild.onclick=()=>dialog.close();
  leave.onclick=()=>disconnect('Left the city.');
  crewPanel=document.createElement('section');
  crewPanel.hidden=true;
  crewPanel.innerHTML='<h3>Heist crew</h3><p role="status"></p><form><label>Crew code <input name="code" maxlength="8" autocomplete="off" placeholder="Blank to create"></label> <button>Connect to crew</button></form><button type="button">Leave crew</button>';
  dialog.insertBefore(crewPanel,leave);
  crewForm=crewPanel.querySelector('form');
  crewInfo=crewPanel.querySelector('p');
  crewLeave=crewPanel.lastElementChild;
  crewForm.onsubmit=async event=>{
   event.preventDefault();
   try{await post('crew/join',{code:crewForm.elements.code.value})}
   catch(error){crewInfo.textContent=error.message}
  };
  crewLeave.onclick=async()=>{
   try{await post('crew/leave',{})}
   catch(error){crewInfo.textContent=error.message}
  };
  crewHud=document.createElement('aside');
  crewHud.id='crewHud';
  crewHud.className='glass';
  crewHud.hidden=true;
  crewHud.id='crewHud';crewHud.style.cssText='position:fixed;z-index:8;left:16px;bottom:155px;padding:10px;color:white;background:#17232e';
  crewHud.append(document.createElement('span'));
  board=document.createElement('button');
  board.textContent='Board getaway car';
  board.className='glass';
  board.onclick=boardCar;
  crewHud.append(board);
  document.body.append(crewHud);
  button.onclick=()=>dialog.showModal();
  dialog.addEventListener('keydown',event=>event.stopPropagation());
  dialog.addEventListener('keyup',event=>{if(event.key!=='Alt')event.stopPropagation()});
  form.onsubmit=async event=>{
   event.preventDefault();
   if(session)return;
   join.disabled=true;
   status.textContent='Connecting…';
   try{
    session=await post('join',{code:form.elements.code.value,map:realNY?'manhattan':'regional'});
    status.textContent='City code '+session.code;
    button.title='City '+session.code;
    leave.disabled=false;
    updateCrew();
    const target=session;
    stream=new EventSource('multiplayer/events?ticket='+encodeURIComponent(target.ticket));
    stream.onerror=()=>{
     if(session===target){audioPeers=[];status.textContent='Reconnecting to city '+target.code+'…'}
    };
    stream.onopen=()=>{
     if(session===target)status.textContent='City code '+target.code;
    };
    stream.addEventListener('voice',event=>{
     if(session===target)voiceHandler(JSON.parse(event.data));
    });
    stream.addEventListener('shot',event=>{
     if(session===target)shotHandler('shot',JSON.parse(event.data));
    });
    stream.addEventListener('horn',event=>{
     if(session===target)shotHandler('horn',JSON.parse(event.data));
    });
    stream.onmessage=event=>{
     if(session!==target)return;
     const snapshot=JSON.parse(event.data);
     audioPeers=snapshot.audioPeers??[];
     roster.textContent=snapshot.count+' / '+target.capacity+' players';
     const labels=snapshot.jobs.map(job=>job.name+' · '+{
      approach:'Approaching',collect:'Collecting loot',escape:'Getaway'
     }[job.phase]);
     if(labels.join('\n')!==jobs.dataset.labels){
      jobs.dataset.labels=labels.join('\n');
      jobs.replaceChildren(...labels.map(label=>Object.assign(document.createElement('li'),{textContent:label})));
     }
     crew=snapshot.crew;sharedJob=snapshot.job;ride=snapshot.ride;
     const combat=snapshot.combat;
     if(combat.revision>combatRevision){
      combatRevision=combat.revision;
      combatDead=!combat.health;
      if(combat.health<100)combatHandler(combat.health,combat.fatalSource);
     }
     if(currentJob?.coop&&sharedJob?.id===currentJob.id)currentJob.observed=true;
     if(currentJob?.coop&&currentJob.observed&&sharedJob?.id!==currentJob.id&&!currentJob.settling)currentJob.lost=true;
     for(const receipt of snapshot.receipts){
      if(acknowledged.has(receipt.id))continue;
      receiptHandler(receipt);
      acknowledged.add(receipt.id);
      post('job/ack',{id:receipt.id},target).catch(()=>acknowledged.delete(receipt.id));
     }
     updateCrew();
     updateBags(snapshot.bags,snapshot.carriedBag);
     syncPeers(snapshot.nearby.filter(pose=>pose.alive&&pose.id!==ride?.id));
    };
    let failures=0;
    timer=setInterval(async()=>{
     if(posePending||session!==target)return;
     posePending=true;
     try{
      const pose=readPose();
      if(pendingVoice){
       if(performance.now()<pendingVoice.until)pose.voice=pendingVoice.take;
       pendingVoice=undefined;
      }
      const now=performance.now();
      const weapons=shotSounds.filter(shot=>now-shot.time<350).map(shot=>shot.weapon);
      pose.shots=weapons.length;
      if(weapons.length)pose.shotWeapons=weapons;
      shotSounds=[];
      if(hornUntil){pose.horn=performance.now()<hornUntil;hornUntil=0}
      await post('pose',pose,target);failures=0;
      if(session===target)tryCash(pose);
      const job=currentJob;
      if(job?.loot>job.sentLoot&&job.collecting&&performance.now()-job.lastLoot>=250){
       sendLoot(job);
      }
     }
     catch(error){
      if(session===target&&(error.status===401||++failures>=3))disconnect('Connection lost. Rejoin the city.');
     }finally{posePending=false}
    },100);
   }catch(error){disconnect(error.message)}
  };
  addEventListener('pagehide',()=>{
   if(session)fetch('multiplayer/leave',{
    method:'POST',keepalive:true,
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.ticket},body:'{}'
   }).catch(()=>{});
  });
 }

 function updateCrew(){
  crewPanel.hidden=!session;
  crewForm.hidden=!!crew;
  crewLeave.hidden=!crew;
  const label=crew?'Crew '+crew.code+' · '+crew.count+' / 2 · '+(crew.leader?'Leader':'Partner'):'Create a crew or enter your leader’s code.';
  if(crewInfo.dataset.label!==label){
   crewInfo.dataset.label=label;crewInfo.textContent=label;
  }
  crewLeave.disabled=!!sharedJob;
  crewHud.hidden=!sharedJob||sharedJob.members.length<2;
  const partner=sharedJob?.leader!==session?.id;
  board.hidden=!partner||sharedJob?.phase!=='escape'||!!ride;
  if(crewHud.hidden)return;
  const car=sharedJob.car;
  const pose=readPose();
  const distance=car?Math.round(Math.hypot(pose.x-car.x,pose.z-car.z)):0;
  const pickup=car&&partner?'Getaway pickup · '+distance+' m':null;
  const hint=ride?'Passenger':pickup&&performance.now()<boardNoticeUntil?boardNotice
   :pickup||(car?'Board together, then lose the police':'Crew job');
  crewHud.firstElementChild.textContent=hint+' · Shared bag $'+sharedJob.loot.toLocaleString()+' ';
 }

 async function boardCar(){
  if(!sharedJob||ride||boarding||sharedJob.leader===session?.id)return false;
  boarding=true;
  try{
   await post('job/board',{id:sharedJob.id});
   boardNoticeUntil=0;
   return true;
  }catch(error){
   boardNotice=error.message;boardNoticeUntil=performance.now()+3000;
   if(session)updateCrew();
   return false;
  }finally{boarding=false}
 }

 function pickupNearby(pose){
  const car=sharedJob?.car;
  return car&&sharedJob.leader!==session?.id&&!ride&&!pose.indoors&&pose.mode===0
   &&Math.hypot(pose.x-car.x,pose.z-car.z)<=9;
 }

 let geometry,material;
 function model(){
  geometry??=new T.BoxGeometry();
  material??=new T.MeshLambertMaterial({color:0x56d5ec});
  const group=new T.Group();
  const body=new T.Mesh(geometry,material);
  const marker=new T.Mesh(geometry,material);
  marker.scale.setScalar(.22);marker.rotation.z=Math.PI/4;
  const walker=createWalker(1,0);
  walker.scale.setScalar(.98);
  group.add(body,marker,walker);
  return group;
 }

 function removePeer(peer){
  scene.remove(peer.model);
  // Only the baked walker owns its meshes. Marker and vehicle resources are shared.
  peer.model.children[2].traverse(part=>{
   part.geometry?.dispose();
   part.material?.dispose();
  });
 }

 function syncPeers(positions){
  const visible=new Set(positions.map(pose=>pose.id));
  for(const [id,peer] of peers){
   if(visible.has(id))continue;
   removePeer(peer);peers.delete(id);
  }
  for(const pose of positions){
   const {id,x,y,z,mode}=pose;
   let peer=peers.get(id);
   if(!peer){
    peer={model:model()};
    peer.model.position.set(x,y,z);
    scene.add(peer.model);peers.set(id,peer);
   }
   peer.pose=pose;
   const [body,marker,walker]=peer.model.children;
   body.visible=mode!==0;walker.visible=mode===0;
   const [width,height,length]=[[.55,1.65,.38],[1.85,1.5,4.2],[2.2,2.1,5]][mode];
   body.scale.set(width,height,length);
   body.position.y=height/2;
   marker.position.y=height+.45;
   marker.material=pose.carryingLoot?lootMarker():material;
  }
 }

 let bagBody, bagStripe, bagMaterial, stripeMaterial;
 function lootMarker(){
  return stripeMaterial??=new T.MeshBasicMaterial({color:0xffc069});
 }
 function updateBags(dropped, carried){
  bags=dropped||[];
  const ids=new Set(bags.map(bag=>bag.id));
  for(const [id,model] of bagModels){
   if(ids.has(id))continue;
   scene.remove(model);bagModels.delete(id);
  }
  for(const bag of bags){
   if(bagModels.has(bag.id))continue;
   bagBody??=new T.BoxGeometry(.65,.38,.35);
   bagStripe??=new T.BoxGeometry(.12,.39,.36);
   bagMaterial??=new T.MeshLambertMaterial({color:0x282b32});
   lootMarker();
   const model=new T.Group();
   const body=new T.Mesh(bagBody,bagMaterial);
   const stripe=new T.Mesh(bagStripe,stripeMaterial);
   const marker=new T.Mesh(bagStripe,stripeMaterial);
   marker.position.y=.65;marker.rotation.z=.62;
   model.add(body,stripe,marker);
   model.position.set(bag.x,bag.y+.25,bag.z);
   scene.add(model);bagModels.set(bag.id,model);
  }
  const previous=carriedBag;
  carriedBag=carried;
  if(previous?.id!==carried?.id)bagHandler(carried);
  bagHud.hidden=!carried;
  if(carried){
   const pose=readPose();
   const distance=Math.max(0,Math.ceil(75-Math.hypot(pose.x-carried.x,pose.z-carried.z)));
   const instructions=pose.wanted||pose.dispatchPending||!carried.sawPolice?'Lose the police':distance?'Clear the pickup area · '+distance+' m':'Cashing in';
   const text='Stolen bag $'+carried.amount.toLocaleString()+' · '+instructions;
   if(bagHud.textContent!==text)bagHud.textContent=text;
  }
 }

 function nearbyBag(pose){
  if(carriedBag||ride||pose.indoors||pose.mode!==0||!pose.alive)return;
  return bags.find(bag=>Math.hypot(pose.x-bag.x,pose.y-bag.y,pose.z-bag.z)<=2.8);
 }

 async function pickupBag(bag){
  if(bagBusy||!session)return;
  bagBusy=true;
  try{
   await post('pose',readPose());
   await post('bag/pickup',{id:bag.id});
  }catch{ /* The next city snapshot reflects a bag claimed by someone else. */ }
  finally{bagBusy=false}
 }

 function tryCash(pose){
  const bag=carriedBag;
  if(!bag?.sawPolice||!pose.alive||pose.indoors||pose.mode===2||pose.wanted||pose.dispatchPending||bagBusy
   ||performance.now()<nextCash||Math.hypot(pose.x-bag.x,pose.z-bag.z)<75)return;
  bagBusy=true;nextCash=performance.now()+500;
  post('bag/cash',{id:bag.id}).catch(()=>{}).finally(()=>{bagBusy=false});
 }

 function abandonBag(){
  if(carriedBag&&session)post('bag/abandon',{id:carriedBag.id}).catch(()=>{});
 }

 let destination;
 let poseTime=0;
 function draw(dt){
  if(ride&&!rideModel){
   rideModel=createCar();scene.add(rideModel);
  }
  if(rideModel){
   rideModel.visible=!!ride;
   if(ride){
    rideModel.position.set(ride.x,ride.y,ride.z);
    rideModel.rotation.y=-ride.yaw;
   }
  }
  if(!peers.size)return;
  destination??=new T.Vector3();
  poseTime+=dt;
  const blend=1-Math.exp(-dt*15);
  for(const {model,pose} of peers.values()){
   model.position.lerp(destination.set(pose.x,pose.y,pose.z),blend);
   if(pose.mode===0)model.children[2].userData.update(poseTime,dt,pose.speed||0);
   const delta=-pose.yaw-model.rotation.y;
   model.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*blend;
  }
 }

 async function reserve(site,name){
  const target=session;
  await pending;
  if(target!==session)throw Error('City connection changed');
  const {id,coop}=await post('job/start',{site,name},target);
  if(target!==session)throw Error('City connection changed');
  currentJob={id,target,coop,loot:0,sentLoot:0,lastLoot:0};
  return coop;
 }
 function send(job,phase,details={}){
  const operation=pending.then(()=>post('job/update',{id:job.id,phase,...details},job.target));
  pending=operation.catch(()=>{});
  return operation;
 }
 function sendLoot(job){
  job.sentLoot=job.loot;job.lastLoot=performance.now();
  return send(job,'loot',{loot:job.sentLoot}).catch(()=>{job.lost=true});
 }
 function phase(phase,details){
  const job=currentJob;
  if(!job)return;
  if(phase==='end')currentJob=null;
  if(phase==='collect')job.collecting=true;
  if(phase==='escape'){
   job.collecting=false;
   details={...details,loot:job.loot};
  }
  send(job,phase,details).catch(()=>{job.lost=true});
 }
 async function claimSolo(){
  const job=currentJob;
  if(!job||job.coop||job.lost)return false;
  try{
   await send(job,'claim');
   if(currentJob===job)currentJob=null;
   return true;
  }catch{return false}
 }

 async function settle(){
  const job=currentJob;
  if(!job?.coop||job.settling||job.lost)return false;
  job.settling=true;
  try{
   await post('pose',readPose(),job.target);
   await send(job,'complete');
   if(currentJob===job)currentJob=null;
   return true;
  }catch(error){
   if(error.status!==409)job.lost=true;
   return false;
  }finally{job.settling=false}
 }
 function hitPlayer(point,confirm){
  if(!session||!peers.size||combatDead||ride||readPose().mode!==0)return false;
  for(const {model,pose} of peers.values()){
   const {x,y,z}=model.position;
   if(pose.mode===2||point.y<y||point.y>y+1.65
    ||Math.hypot(point.x-x,point.z-z)>(pose.mode===1?1.25:.45))continue;
   post('combat/hit',{target:pose.id,x:point.x,y:point.y,z:point.z}).then(result=>confirm(result.killed)).catch(()=>{});
   return true;
  }
  return false;
 }

 function respawn(){
  if(!session||!combatDead)return true;
  if(!respawnPending){
   respawnPending=true;
   const target=session;
   post('combat/respawn',{},target).then(()=>{
    if(session===target)combatDead=false;
   }).catch(()=>{}).finally(()=>{
    if(session===target)respawnPending=false;
   });
  }
  return false;
 }
 return {init,draw,reserve,phase,settle,boardCar,pickupNearby,hitPlayer,respawn,nearbyBag,pickupBag,abandonBag,claimSolo,
  speak(take){if(session)pendingVoice={take,until:performance.now()+500}},
  fireSound(weapon=2){
   if(!session)return;
   if(shotSounds.length===2)shotSounds.shift();
   shotSounds.push({time:performance.now(),weapon});
  },
  hornSound(){if(session)hornUntil=performance.now()+350},
  get soundPeers(){return audioPeers},
  voiceSource(id){return peers.get(id)?.model.position??(ride?.id===id?ride:null)},
  get hasBag(){return !!carriedBag},
  loot(value){if(currentJob)currentJob.loot=value},
  get canSettle(){return !!sharedJob?.passenger&&!currentJob?.settling},
  get jobLost(){return !currentJob||currentJob.lost},
  get ride(){return ride},
  get connected(){return !!session}
 };
})();
