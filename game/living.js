'use strict';
const aircraftCatalog=[
 {name:'Helicopter',price:35000},...planeTypes
];
const modeKey='nyc.playMode';
const towBoostMetersPerCharge=100;
const towBoostCharge=2;
function savedLifeMode(){
 try{return localStorage.getItem(modeKey)==='life'}catch{return false}
}
function freeLife(ctx){
 const {p,city,scene,camera,renderer,life,fx,sound,repairs,models,pursuit,ui,doors,rail,clock}=ctx;
 // Keep the original wallet in Life Mode. Free unlocks use their own inventory.
 const lifeKey='nyc.lifeMode.1',freeKey='nyc.freeMode.1';
 function read(key){
  try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}
 }
 function profile(lifeMode){
  const data={supplies:{},cash:4500,bank:8000,assets:[],outfit:0,style:0,hair:0,gear:0,mag:{},reserve:{},rep:0,shifts:0,
  fines:0,insurance:false,sandbox:false,history:[],rent:0,age:0,fit:0,duty:0,loans:0,stock:0,colors:{},decor:{},businessLevels:{},conditions:{},car:0,messages:[],dispatch:0,local:0,drivers:0};
  // Read the pre-mode save only for migration. Keep the original intact.
  const saved=read(lifeMode?lifeKey:freeKey);
  const previous=saved?null:read('nyc.cityLife.1');
  Object.assign(data,saved||(lifeMode||previous?.sandbox?previous:null));
  if(lifeMode&&previous?.sandbox){
   // In an old unlimited wallet only a recorded payment proves purchase.
   data.assets=data.assets.filter(id=>{
    const craft=aircraftCatalog.find(a=>a.name===id);
    return !craft||data.history.some(([name,amount])=>name===id&&amount===-craft.price);
   });
  }
  data.sandbox=!lifeMode;
  return data;
 }
 const profiles=[profile(false),profile(true)];
 let data=profiles[+p.lifeMode];
 const money=n=>'$'+Math.round(n).toLocaleString('en-US');
 const fee=n=>data.sandbox?'Free':money(n);
 const total=()=>data.cash+data.bank;
 const has=id=>data.assets.includes(id);
 let room=null,inside=null,trip=null,menu='',floor=0,target=null,job=null,toast='',jail=0,dragX=0,dragY=0;
 const make=(id,tag='button')=>{const a=document.createElement(tag);a.id=id;a.hidden=true;document.body.append(a);return a};
 const phone=make('cityPhone'),gear=make('gearKey'),fire=make('onFoot'),reload=make('reload'),arrest=make('surrender'),ammo=make('ammoHUD','div'),cross=make('crosshair','div'),route=make('routeHUD','div'),bar=make('roomBar','div'),shell=make('phoneShell','div');
 shell.innerHTML='<section id="phoneBody" role="dialog" aria-modal="true" aria-label="City phone"></section>';
 const page=shell.firstChild;
 const dock=make("lifeDock","div");dock.hidden=false;dock.append(phone,gear);
 phone.title='Phone and wallet · N';phone.hidden=false;gear.textContent='Gear';fire.textContent='Fire · '+controls.name('KeyG');reload.textContent='Reload · '+controls.name('KeyR');arrest.textContent='Surrender';
 const distance=a=>Math.hypot(a.x-p.x,a.z-p.z);
 function nearest(list){return list.reduce((a,b)=>!a||distance(b)<distance(a)?b:a,null)}
 function save(){
  phone.textContent=data.sandbox?'Free Mode':'Life · '+money(total());
  phone.title=(data.sandbox?'Free Mode':'Life Mode')+' · Phone and wallet (N)';
  try{localStorage.setItem(data.sandbox?freeKey:lifeKey,JSON.stringify(data));localStorage.setItem(modeKey,p.lifeMode?'life':'free')}catch{phone.textContent+=' · unsaved'}
 }
 function setPlayMode(lifeMode){
  if(typeof multiplayer!=='undefined'&&multiplayer.hasBag){say('Cash in the loot bag first');return false}
  if(tow){say('Wait for the tow truck to unload');return false}
  if(lifeMode===p.lifeMode)return true;
  if(heists.active){say('Finish the getaway first');return false}
  if(p.plane?.stolen){say('Leave the stolen plane before changing modes');return false}
  if(!p.health||p.crashed||jail||trip||p.ride){
   say('Finish your ride or recovery before switching modes.');return false;
  }
  if(inside)leave();
  rememberCar();heists.endBoost();save();endJob();held=queued=false;loading=burst=nextShot=0;
  p.lifeMode=lifeMode;data=profiles[+lifeMode];
  pursuit.enable(lifeMode||!!data.chase);
  equip();save();ctx.applyMode(true);
  return true;
 }
 function toggleChase(){
  if(typeof multiplayer!=='undefined'&&multiplayer.hasBag)return say('Lose the police before changing chase settings');
  if(heists.active)return say('Finish the getaway first');
  if(p.lifeMode)return;
  data.chase=!p.police;pursuit.enable(data.chase);save();
 }
 function routeAirport(a){
  if(job)return say('End your shift to change GPS');
  if(inside)leave();
  const x=clamp(p.x,a.x-1150,a.x+1150),z=clamp(p.z,a.z-301,a.z+301);
  mark({...a,x,z,name:a.code+' · Aircraft pickup',airportRoute:true});
 }
 let garageTab='Cars';
 function garageMenu(){
  if(p.mode===1&&canReplacePlates())row('Repair shop',serviceHint(),'Service',repair);
  else if(p.mode===1&&needsRepair()){
   if(p.lifeMode)row('Repair shop',serviceHint(),'Service',repair);
   else row('Instant repair','Keep driving','Free',repair);
  }
  if(heists.active)return note('Finish the getaway to order a car.');
  if(job)return note('Clock out to use your personal garage.');
  const tabs=document.createElement('div');tabs.className='garageTabs';page.append(tabs);
  for(const name of ['Cars','Auto shops',...(city.real?['Docks']:[])]){
   const tab=btn(tabs,name,()=>{garageTab=name;open('Garage')});
   tab.setAttribute('aria-pressed',String(garageTab===name));
  }
  if(garageTab==='Docks'){
   note('Walk to a dock or any open river edge, then press E for a jet ski or B for a speedboat. T starts a water chase.');
   for(const a of [...(window.nycDocks||[])].sort((a,b)=>distance(a)-distance(b)))row(a.name,gpsDistance(distance(a)),'Set GPS',()=>{mark({x:a.x-a.dx*2,z:a.z-a.dz*2,name:a.name});close()});
   return;
  }
  if(garageTab==='Auto shops'){
   note('Drive into an auto shop, stop, and press '+controls.name('KeyK')+' to buy engines, wheels, paint and parts.');
   for(const a of [...shops].sort((a,b)=>distance(a)-distance(b)))row(a.name.replace(' · Repairs',''),gpsDistance(distance(a)),'Set GPS',()=>{mark({...a,service:false,name:a.name.replace(' · Repairs','')});close()});
   if(atShop()&&p.mode===1)row('Open the shop','You are parked at one','Open',()=>open('Auto shop'));
   return;
  }
  const current=p.carStyle||0;
  note('Choose a car for street delivery. Acceleration and grip are rated against the Comet GT at 100.');
  const previews=garagePreviews(renderer);
  garageCars.forEach(({name,type,power,grip,price},i)=>{
   const owned=!price||has(name);
   const item=row(name,type,owned?'Drive':fee(price),()=>{
    if(inside||p.wanted||job)return say('Leave the building or finish your current activity');
    if(p.mode===2)return say('Land and exit the aircraft before ordering a car');
    if(price&&!buy(name,price))return;
    close();ctx.car(i);
   });
   item.classList.add('garageCar');item.dataset.car=i;
   item.classList.toggle('selected',i===current);
   const stats=document.createElement('small');
   stats.textContent='Accel '+Math.round(power*100)+' · Grip '+Math.round(grip*100);
   item.firstChild.append(stats);
   item.prepend(previews[i]);
  });
  note('Factory colors shown. All cars reach 200 mph or 250 with boost.');
 }
 // Auto shop: parts are bought per car and always cost money, in both modes.
 const shopCash=()=>data.sandbox?Math.max(0,10000+(data.lootTotal||0)-(data.spent||0)):total();
 function shopPay(cost,label){
  if(!data.sandbox)return pay(cost,label);
  if(shopCash()<cost){say('Not enough cash · Pull a job or a mission');return false}
  data.spent=(data.spent||0)+cost;save();return true;
 }
 const tuneOf=style=>((data.tune??={})[style]??={engine:0,wheels:0,finish:'gloss',own:[]});
 // Fit the current car with its bought parts. Borrowed and work vehicles stay stock.
 let tuned='';
 function tune(){
  const style=p.carStyle||0,mine=!p.workName&&!(p.stolen!=null&&p.stolen>=0),t=mine?data.tune?.[style]:null;
  const engine=shopEngines[t?.engine||0],wheels=t?.wheels||0,finish=t?.finish||'gloss';
  const spoiler=t?.spoiler||0,neon=t?.neon||0,nitro=t?.nitro||0;
  p.nitro=!!nitro;
  const key=[models[1].uuid,engine.power,wheels,finish,spoiler,neon,nitro].join();
  p.tunePower=engine.power;p.tuneTop=engine.top;p.tuneGrip=shopWheels[wheels].grip;
  if(key===tuned)return;
  tuned=key;
  if(models[1].wheelMounts)fitWheels(models[1].wheelMounts,wheels);
  models[1].userData.finish?.(shopFinishes.find(f=>f.id===finish));
  fitMods(models[1],{spoiler,neon,nitro});
 }
 function autoShopMenu(){
  const here=atShop(),style=p.carStyle||0;
  if(p.mode!==1||!here)return note('Drive a car into an auto shop and stop.');
  if(p.workName||p.stolen!=null&&p.stolen>=0)return note('The shop only works on your own cars.');
  const t=tuneOf(style),car=garageCars[style];
  note(here.name.replace(' · Repairs','')+' · '+car.name+' · Cash '+money(shopCash()));
  if(data.sandbox)note('Heists, missions and the story add to your cash.');
  if(needsRepair())row('Repair','Bodywork, engine and tires',data.sandbox?'Free':money(repairCost()),()=>{completeRepair();open('Auto shop')});
  // A bought part can be fitted again for free.
  const part=(id,label,desc,price,fitted,fit,color)=>{
   const owned=!price||t.own.includes(id);
   const button=row(label,desc,fitted?'Fitted':owned?'Fit':money(price),()=>{
    if(fitted)return;
    if(!owned){if(!shopPay(price,label))return;t.own.push(id)}
    fit();save();tune();refresh(label+' fitted');
   });
   button.dataset.part=id;
   if(color!=null)button.style.borderLeft='9px solid #'+color.toString(16).padStart(6,'0');
  };
  note('ENGINE');
  shopEngines.forEach((e,i)=>part('engine'+i,e.name,e.note,e.price,t.engine===i,()=>t.engine=i));
  note('WHEELS');
  shopWheels.forEach((w,i)=>part('wheels'+i,w.name,w.note,w.price,t.wheels===i,()=>t.wheels=i,w.color));
  note('PAINT');
  const worn=data.colors[style]||0;
  for(const [label,tint] of shopPaints)part('paint'+tint,label,'Body color',tint?320:0,worn===tint,()=>{data.colors[style]=tint;models[1].userData.paint(tint)},tint||car.color);
  note('FINISH');
  for(const f of shopFinishes)part('finish-'+f.id,f.name,'Paint finish',f.price,t.finish===f.id,()=>t.finish=f.id);
  if(!car.bike&&!car.monster){
   note('SPOILER');
   shopSpoilers.forEach((s,i)=>part('spoiler'+i,s.name,s.note,s.price,(t.spoiler||0)===i,()=>t.spoiler=i));
  }
  note('UNDERGLOW');
  shopNeons.forEach((n,i)=>part('neon'+i,n.name,n.note,n.price,(t.neon||0)===i,()=>t.neon=i,n.color));
  note('NITRO');
  shopNitros.forEach((n,i)=>part('nitro'+i,n.name,n.note,n.price,(t.nitro||0)===i,()=>t.nitro=i,n.color));
  note('PARTS · fit every car you own');
  for(const [label,cost,desc] of [
   ['Turbo',2500,'25% more acceleration power.'],
   ['Sport tires',1500,'18% more tire grip for braking and cornering.'],
   ['Reinforced chassis',4200,'About 37% less impact damage to the car.']
  ])row(label,desc,has(label)?'Installed':money(cost),()=>{if(!has(label)&&shopPay(cost,label)){data.assets.push(label);save();equip();refresh(label+' installed')}});
  if(p.lifeMode)row('Auto insurance','Half-price repairs and hospital bills',data.insurance?'Insured':'$1,800',()=>{if(!data.insurance&&buy('Insurance',1800)){data.insurance=true;save();refresh()}});
 }
 function aircraftMenu(){
  if(heists.active)return note('Finish the getaway before calling an aircraft.');
  if(realNY)return note('Switch to the regional map for airports and aircraft sales.');
  const here=ctx.currentAirport(),closest=nearest(airports);
  if(p.lifeMode){
   note(here?here.code+' · Ready for pickup. Call an owned aircraft to start on the runway.':'Buy once, then collect at any airport. Replacements after a crash are free.');
   if(!here)row('Nearest airport · '+closest.code,closest.name+' · '+(distance(closest)/1000).toFixed(1)+' km','Set GPS',()=>routeAirport(closest));
  }else note('All aircraft are free. Fly a helicopter here or take off from the nearest runway.');
  note('Helicopter paint is free at all five helicopter shops. Land on the pad and press K. Flight performance is fixed.');
  for(const [i,{name,price,fighter,speeds}] of aircraftCatalog.entries()){
   const own=!p.lifeMode||has(name);
   const desc=!own?'Permanent ownership · All four airports':!p.lifeMode?(i?'Depart from '+closest.code:'Fly from here'):here?'Owned · Free pickup at '+here.code:'Owned · Collect at any airport';
   const stats=fighter?'Fighter · '+speeds[0]+' mph · '+speeds[1]+' boosted · '+(fighter.turn>1.2?'Tight turns':'Top speed')+' · Guns & missiles · ':'';
   row(name,stats+desc,!own?'Buy '+money(price):p.lifeMode&&!here?'Set GPS':'Call free',()=>{
    if(!own){
     if(!buy(name,price))return;
     refresh(name+' purchased · '+(here?'Choose Call free to fly.':'Pick it up at any airport.'));return;
    }
    if(job)return say('End your shift before changing aircraft');
    if(p.lifeMode&&!here)return routeAirport(closest);
    if(inside)leave();else close();
    target=null;
    if(!p.lifeMode&&!i)ctx.mode(2);
    else ctx.takeoff({...(here||closest),jetSize:i-1});
   });
  }
  if(!job){
   note('Restricted stands · Approach on foot and press E inside the gold ring to steal a plane. Stolen planes are temporary. '+(p.police?'Stay outside the blue police cones or get four stars.':'Police are off.'));
   for(const a of [here||closest,...airports.filter(a=>a!==(here||closest))]){
    const stands=apronStands(a);
    row(a.code+' · Restricted stands',stands.map(b=>planeTypes[b.jetSize].name).join(' · '),'Set GPS',()=>{
     if(inside)leave();
     const c=apronCenter(a);
     mark({x:c.x,z:c.z,y:.03,name:a.code+' · Restricted stands',apron:true});
    });
   }
  }
  if(p.lifeMode&&!here){
   note('Other airports');
   for(const a of airports)if(a!==closest)row(a.code+' · '+a.name,(distance(a)/1000).toFixed(1)+' km','Set GPS',()=>routeAirport(a));
  }
 }
 function post(amount,label){
  if(label==='Tow speed boost'&&data.history[0]?.[0]===label)data.history[0][1]+=amount;
  else data.history.unshift([label,amount]);
  if(data.history.length>15)data.history.length=15;save();
 }
 function say(msg){if(menu){toast=msg;const o=page.querySelector('output');if(o)o.textContent=msg}else ctx.notify(msg)}
 function pay(cost,label,force=false){
  if(data.sandbox)return true;
  cost=Math.max(0,Math.round(cost));
  if(total()<cost&&!force){say('Not enough money · Try Jobs or Banking');return false}
  const due=Math.min(total(),cost),cash=Math.min(data.cash,due);
  data.cash-=cash;data.bank-=due-cash;post(-due,label);return true;
 }
 function message(who,body,app){
  data.messages.unshift({who,body,app,time:formatCityTime(clock.minutes)});data.messages.splice(10);save();
  if(menu==='Messages')refresh();
 }
 function lootCash(amount,label='Cash from body'){
  if(data.sandbox){
   data.lootTotal=(data.lootTotal||0)+amount;
   post(amount,label);say(label+' · +'+money(amount));
  }else earn(amount,label);
 }
 function earn(amount,label){if(data.sandbox)return say(label);data.cash+=amount;post(amount,label);say(label+' · +'+money(amount))}
 function buy(label,cost){
  if(has(label))return true;
  if(!pay(cost,label))return false;
  data.assets.push(label);save();return true;
 }
 function bill(label,cost){
  const due=data.sandbox?0:Math.min(total(),Math.round(cost));pay(due,label,true);return fee(due);
 }
 // A work vehicle has its own short-lived record. Personal vehicles use the Life save.
 function rememberCar(car=p){
  if(!p.lifeMode||p.stolen!=null||car===p&&p.mode!==1||p.changingSeat)return;
  const old=job?.bay?job.condition:data.conditions[p.carStyle||0];
  const damage=car.disabled?1:clamp(car.damage||0,0,1),flatTires=!!car.flatTires;
  const tireMask=flatTires?car.tireMask||15:0;
  const crashDamage=car.crashDamage||null;
  const fuelLeak=!!car.fuelLeak,radiatorLeak=!!car.radiatorLeak,wreckKind=car.wreckKind||null;
  if((old?.damage||0)===damage&&!!old?.flatTires===flatTires&&(old?.tireMask||0)===tireMask&&(old?.crashDamage||null)===crashDamage&&!!old?.burned===!!car.burned&&!!old?.fuelLeak===fuelLeak&&!!old?.radiatorLeak===radiatorLeak&&(old?.wreckKind||null)===wreckKind)return;
  const record={damage,flatTires,tireMask,crashDamage,burned:!!car.burned,fuelLeak,radiatorLeak,wreckKind,dents:models[1].userData.dentsLog.slice()};
  if(job?.bay)job.condition=record;
  else{data.conditions[p.carStyle||0]=record;save()}
 }
 function restoreCar(){
  const record=job?.bay?job.condition:data.conditions[p.carStyle||0];
  const model=models[1].userData;
  model.repair();
  p.crashDamage=record?.crashDamage||null;
  p.heat=null;p.burnUntil=0;p.burned=!!record?.burned;
  p.fuelLeak=!!record?.fuelLeak;p.radiatorLeak=!!record?.radiatorLeak;p.wreckKind=record?.wreckKind||null;p.lastLeak=null;
  p.damage=record?.damage||0;p.disabled=p.damage>=1;p.flatTires=!!record?.flatTires;p.tireMask=p.flatTires?record.tireMask||15:0;
  for(const hit of record?.dents||[])model.damageHit(...hit);
 }
 const plateCost=600;
 const canReplacePlates=()=>!!p.stolen&&!p.stolen.replacementPlate&&!job&&!p.changingSeat;
 const needsRepair=()=>p.damage>0||p.flatTires||p.disabled||p.fuelLeak||p.radiatorLeak;
 const shops=doors.filter(a=>a.kind==='Garage'&&/Motors|Motor Works|Auto|Towing/.test(a.name))
  .map(a=>{const bay=shiftBay(a,city);return bay&&{...bay,name:a.name+' · Repairs',service:true}}).filter(Boolean);
 let shopVisit=null,shopDriving=false;
 function atShop(){
  if(shopVisit)return shopVisit;
  return shops.find(a=>distance(a)<=12&&Math.abs(p.y-a.y)<3&&p.grounded);
 }
 function stopped(){return Math.hypot(p.vx||0,p.vz||0)<.5&&Math.abs(p.speed)<.5}
 function serviceHint(){
  if(atShop())return stopped()?(canReplacePlates()?'Review shop services':'Review repair estimate'):'Stop for service';
  return p.disabled?'Call Harbor Towing':'Find repair shop';
 }
 let tow=null,towSaveIn=0,towBoostMeters=0,bayUnload=null;
 const towKey=realNY?'manhattanTow':'regionalTow';
 function checkpointTow(){
  if(!tow||!data[towKey])return;
  data[towKey].progress={...tow.snapshot(),boostMeters:towBoostMeters,bayElapsed:bayUnload?.elapsed};
  save();towSaveIn=.75;
 }
 addEventListener('pagehide',checkpointTow);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpointTow()});
 function startTow(quote,progress){
  tow=towService(scene,city,p,quote,progress,life);
  towBoostMeters=progress?.boostMeters??0;
  p.towing=true;p.towTruck=tow.truck.position;target=quote.shop;
  towSaveIn=.75;
 }
 function resumeTow(){
  const ticket=data[towKey];
  if(!p.lifeMode||!ticket||tow)return;
  const shop=shops.find(a=>a.name===ticket.shop);
  if(!shop||!Array.isArray(ticket.points)||ticket.points.length<2||
     !ticket.points.every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)))return;
  if(!ticket.work&&ticket.car!==(p.carStyle||0))return;
  if(ticket.work){
   // Recreate the employer's vehicle separately from the personal garage.
   const w=ticket.work,site=workplaces.get(w.name)?.find(a=>a.name===w.site);
   const bay=site&&shiftBay(site,city);
   if(!bay)return;
   job={...w,site,bay};
   Object.assign(p,{mode:0,x:bay.x,y:bay.y,z:bay.z,grounded:true});
   equip();job.control=startShift({...ctx,fareRadio:heists.fareRadio},job,endJob,operate);
   job.control.enterCar();
  }
  if(!p.disabled||p.mode!==1){delete data[towKey];save();return}
  if(ticket.delivered){
   enterRepairBay(shop);open('Repair shop');return;
  }
  startTow({shop,winch:ticket.winch,points:ticket.points.map(v=>new T.Vector3(...v))},ticket.progress);
 }
 function parkAtShop(shop){
  Object.assign(p,{x:shop.x,y:shop.y,z:shop.z,yaw:shop.yaw,view:shop.yaw,
   orbit:0,pitch:0,vx:0,vy:0,vz:0,speed:0,sideSpeed:0,tilt:0,roll:0,grounded:true});
 }
 function enterRepairBay(shop){
  parkAtShop(shop);
  shopVisit=shop;
  enter(doors.find(a=>a.kind==='Garage'&&a.name+' · Repairs'===shop.name));
  const bay=room.directory.find(point=>point.name==='Service bay');
  if(bay)room.go(bay);
 }
 function startBayUnload(){
  enterRepairBay(tow.shop);
  const elapsed=data[towKey].progress?.bayElapsed??0;
  const pose=towBayPose(elapsed);
  bayUnload={elapsed,pose};
  tow.poseLift(pose.lift,pose.extension);
  bar.hidden=true;
  checkpointTow();
 }
 function finishTow(delivered){
  tow.dispose();tow=null;p.towing=false;p.towTruck=null;
  document.body.classList.remove('towing');$('footAction').textContent='Brake';
  if(delivered)data[towKey].delivered=true;
  else delete data[towKey];
  target=null;clearGPS();save();
 }
 function towStep(dt){
  if(!tow)return;
  if(!p.health||p.crashed){
   if(bayUnload){bayUnload=null;leave()}
   finishTow(false);return;
  }
  const phase=tow.phase;
  if(phase==='Unloading'){
   if(!bayUnload)startBayUnload();
   const elapsed=Math.min(towBayDuration,bayUnload.elapsed+dt);
   const pose=towBayPose(elapsed);
   tow.rollWheels(pose.truckOffset-bayUnload.pose.truckOffset);
   tow.poseLift(pose.lift,pose.extension);
   bayUnload={elapsed,pose};
   if(elapsed===towBayDuration){
    bayUnload=null;finishTow(true);bar.hidden=false;open('Repair shop');
   }else if((towSaveIn-=dt)<=0)checkpointTow();
   return;
  }
  const fast=phase==='Transport'&&ctx.down('Space')&&(data.sandbox||total()>=towBoostCharge);
  const remaining=tow.remaining;
  tow.update(dt,fast);
  if(fast&&!data.sandbox){
   towBoostMeters+=remaining-tow.remaining;
   const charges=Math.floor(towBoostMeters/towBoostMetersPerCharge);
   if(charges){
    towBoostMeters-=charges*towBoostMetersPerCharge;
    data[towKey].progress={...tow.snapshot(),boostMeters:towBoostMeters};
    pay(charges*towBoostCharge,'Tow speed boost',true);
    towSaveIn=.75;
   }
  }
  if(tow.phase==='Unloading')startBayUnload();
  else{
   towSaveIn-=dt;
   if(towSaveIn<=0||phase!==tow.phase)checkpointTow();
  }
 }
 function shopMenu(){
  const plates=canReplacePlates(),damage=p.lifeMode&&needsRepair();
  if(p.mode!==1||!plates&&!damage)return note('Bring a damaged or stolen car for service.');
  const here=atShop(),closest=nearest(shops);
  if(!closest)return note('No service bay available.');
  note((p.workName||garageCars[p.carStyle||0].name)+' · '+Math.round(100*p.damage)+'% damage'+(p.flatTires?' · Flat tires':'')+(p.disabled?' · Disabled':''));
  if(here){
   if(!stopped())return note('Stop the car at '+here.name+' before requesting service.');
   if(damage)row(here.name,'Repair bodywork, engine and tires',fee(repairCost()),completeRepair);
   if(plates)row('Replace license plates','Fit a new plate number to this car',fee(plateCost),replacePlates);
   return;
  }
  note('Drive to a marked service bay and stop. Open the condition meter or press '+controls.name('KeyR')+' with your weapon holstered to review services.');
  for(const a of [...shops].sort((a,b)=>distance(a)-distance(b))){
   row(a.name,gpsDistance(distance(a)),job?'On shift':'Set GPS',()=>mark(a));
  }
 }
 const roadside=roadsidePhone(p,clock,()=>towQuote(city,p,shops),quote=>{
    if(tow||!p.disabled||p.mode!==1||!p.lifeMode||!p.health||p.crashed||atShop())return 'Pickup unavailable';
    if(p.wanted||heists.active)return 'Finish the getaway first';
    if(total()<quote.fare)return 'Insufficient funds';
    rememberCar();
    // Store the ticket and debit together in the same profile write.
    data[towKey]={shop:quote.shop.name,winch:quote.winch,car:p.carStyle||0,points:quote.points.map(v=>v.toArray()),
     progress:{startYaw:p.yaw},work:job?.bay?{name:job.name,site:job.site.name,type:job.type,
      pay:job.pay,base:job.base,gear:job.gear,condition:job.condition}:null};
    pay(quote.fare,'Tow truck');
    clearGPS();ctx.clear();startTow(quote);
    say('Harbor Towing · Truck dispatched');
 });
 function repairCost(){
  return Math.round(((p.flatTires?90:0)+p.damage*650)*(data.insurance?.5:1)*(1-Math.min(.25,data.drivers*.01)));
 }
 function repair(){
  if(tow)return;
  if(p.mode!==1||p.crashed||!p.health)return;
  if(p.lifeMode){
   if(!needsRepair()&&!canReplacePlates())return say('Car in good condition');
   rememberCar();
   if(p.disabled&&!atShop()){
    if(menu)close();
    ctx.clear();wheel.close();held=queued=false;burst=0;
    roadside.call(city.district(p.x,p.z));return;
   }
   open('Repair shop');return;
  }
  if(canReplacePlates()){open('Repair shop');return}
  completeRepair();
 }
 function replacePlates(){
  if(!canReplacePlates()||p.mode!==1||p.crashed||!p.health||tow)return;
  const shop=atShop();
  if(!shop||!stopped())return say('Stop at a repair shop first');
  if(!pay(plateCost,'License plates'))return;
  const number='NYC-'+Math.floor(1000+Math.random()*9000);
  const result=pursuit.replacePlateReport(shop);
  p.stolen.replacementPlate=number;models[1].userData.setPlate(number,true);
  if(target?.service)clearGPS();
  close();say('New plates · '+number+' · '+fee(plateCost)+(result?' · '+result:''));
 }
 function completeRepair(){
  if(p.mode!==1||p.crashed||!p.health||!needsRepair())return;
  if(p.lifeMode&&(!atShop()||!stopped()))return say('Stop at a repair shop first');
  const cost=repairCost();
  if(cost&&!pay(cost,'Repair'))return;
  if(p.lifeMode)delete data[towKey];
  p.flatTires=false;p.tireMask=0;p.damage=0;p.crashDamage=null;p.disabled=false;p.heat=null;p.burnUntil=0;p.burned=false;p.fuelLeak=false;p.radiatorLeak=false;p.wreckKind=null;p.lastLeak=null;models[1].userData.repair();rememberCar();
  if(target?.service)clearGPS();
  if(menu)close();
  if(shopVisit)showShopActions();
  if(cost)say('Repaired · '+fee(cost));
 }
 function close(){
  if(menu==='Auto shop')Object.assign(p,{orbit:0,zoom:1});
  shell.hidden=true;menu='';toast='';p.paused=false;sound.volume(p);ctx.clear();$('game').focus();
 }
 function btn(parent,label,fn){
  const a=document.createElement('button');a.textContent=label;a.onclick=fn;parent.appendChild(a);return a;
 }
 function row(name,desc,action,fn){
  const a=btn(page,'',fn);a.className='rowBtn';
  const text=document.createElement('span');text.textContent=name;
  const sub=document.createElement('small');sub.textContent=desc;text.append(sub);a.append(text);
  const end=document.createElement('em');end.textContent=action;a.append(end);return a;
 }
 function note(value){const a=document.createElement('p');a.textContent=value;page.appendChild(a)}
 function refresh(msg=''){const pos=page.scrollTop;open(menu);page.scrollTop=pos;if(msg)say(msg)}
 const directions=navigatorFor(city,p);
 let vehicleMarker=null;
 function findCar(car){
  if(vehicleMarker&&!vehicleMarker.aircraft){
   vehicleMarker=null;navigate(0,0);say('Car directions off');return;
  }
  vehicleMarker={name:'Parked '+garageCars[p.carStyle||0].name,x:car.x,y:car.y,z:car.z};
  navigate(0,0);
  if(vehicleMarker)say('GPS · '+vehicleMarker.name);
 }
 function findAircraft(a){
  vehicleMarker={name:'Parked '+a.name,x:a.x,y:a.y,z:a.z,aircraft:true,roof:a.roof,radius:a.radius};
  navigate(0,0);
  if(vehicleMarker)say('GPS · '+vehicleMarker.name);
  else if(p.mode===1)say('Exit the car to board the aircraft');
 }
 function clearGPS(){
  if(job)return;
  vehicleMarker=null;target=p.destination=p.navigation=null;p.jobGPS=false;
  route.hidden=true;pin.visible=false;
 }
 function mark(a){
  if(job)return say('End your shift to change GPS');
  vehicleMarker=null;target=a;if(menu)close();
  navigate(0,0);
  if(!p.lifeMode)say('GPS · '+a.name);
 }
 function transport(a){
  if(heists.active)return say('Finish the getaway first');
  if(p.lifeMode)return mark(a);
  if(p.wanted){say('Lose the police before travelling');return}
  if(job){say('End your shift before travelling');return}
  if(p.mode===2)return say('Land and exit the aircraft before travelling');
  close();ctx.arrive(a);target=null;
 }
 const apps=[['Guide','?'],['Jobs','▣'],['Missions','⚑'],['Heists','◆'],['Banking','$'],['Rail','⇆'],['GPS','↗'],['Property','⌂'],...(city.real?[['Casino','♠'],['Bounties','◎']]:[]),['Garage','⚙'],['Aircraft','✈'],['Gear','◎'],['Shopping bag','▤'],['Health','✚'],['Wardrobe','♙'],['Contacts','☎'],['Messages','✉'],['News','▤'],['Invest','↗'],['Services','✚'],['Settings','☷']];
 const onPhone=name=>name==='Phone'||apps.some(([n])=>n===name);
 let phoneTime=null;
 function income(a,level=data.businessLevels[a.name]||0){
  return Math.round(a.price*.012*(1+level*.25));
 }
 function businessUpgrade(a){
  if(!p.lifeMode||a.kind==='Home'||!a.price||!has(a.name))return;
  const level=data.businessLevels[a.name]||0;
  if(level>=3)return note('Fully upgraded · '+money(income(a))+' per minute');
  const price=Math.round(a.price*(level+1)*.06);
  row('Upgrade '+a.name,money(income(a))+' → '+money(income(a,level+1))+' per minute · Tier '+(level+1)+'/3',fee(price),()=>{
   if(!pay(price,a.name+' upgrade'))return;
   data.businessLevels[a.name]=level+1;save();refresh('Income increased');
  }).dataset.business=a.name;
 }
 function open(name='Phone'){
  if(tow||p.callingTow)return;
  if(!p.health||p.crashed||trip||jail||p.ride||p.mapOpen||p.paused&&!menu)return;
  if(name==='Garage'&&menu!=='Garage')garageTab='Cars';
  ctx.clear();held=queued=false;if(name==='Auto shop'&&menu!=='Auto shop')Object.assign(p,{orbit:2.25,zoom:.65,pitch:0});
  // The phone and its apps leave the city running.
  menu=name;const handset=onPhone(name);p.paused=!handset&&name!=='Repair shop'&&name!=='Auto shop';
  burst=0;
  sound.volume(p);shell.hidden=false;page.replaceChildren();page.scrollTop=0;
  // The shop sits to one side so the car stays in view while parts go on.
  shell.classList.toggle('side',name==='Auto shop');
  shell.classList.toggle('handset',handset);shell.classList.toggle('home',name==='Phone');
  page.setAttribute('aria-modal',String(!handset));
  phoneTime=null;
  if(handset){
   const status=document.createElement('div');status.className='statusBar';
   status.innerHTML='<b></b><i></i><span><u></u><u></u><u></u><u></u><s></s></span>';page.append(status);
   phoneTime=status.firstChild;phoneTime.textContent=formatCityTime(clock.minutes);
  }
  const header=document.createElement('header');page.append(header);
  btn(header,name==='Phone'?'‹':'Home',()=>name==='Phone'?close():open());
  const title=document.createElement('h2');title.textContent=name;header.append(title);btn(header,'×',close);
  const account=document.createElement('div');account.className='account';
  account.innerHTML=data.sandbox&&name==='Auto shop'?'<div><small>Cash to spend</small>'+money(shopCash())+'</div><div><small>Police</small>'+(p.police?'On':'Off')+'</div><div><small>Rep</small>'+data.rep+'</div>':data.sandbox?'<div><small>Free Mode</small>Unlimited</div><div><small>Police</small>'+(p.police?'On':'Off')+'</div><div><small>Rep</small>'+data.rep+'</div>':'<div><small>Cash</small>'+money(data.cash)+'</div><div><small>Bank</small>'+money(data.bank)+'</div><div><small>Rep</small>'+data.rep+'</div>';page.append(account);
  page.append(document.createElement('output'));
  if(handset){const home=btn(page,'',()=>name==='Phone'?close():open());home.className='homeBar';home.setAttribute('aria-label',name==='Phone'?'Put phone away':'Home screen')}
  if(name==='Phone'){
   row(p.lifeMode?'Life Mode':'Free Mode',p.lifeMode?'Wallet active · Police on':'All purchases are free','Switch',()=>open('Settings'));
   if(data.messages.length){const m=data.messages[0];row(m.who,m.body,'Inbox',()=>open('Messages'))}
   if(inside)row(inside.name,'Rooms, floors and activities','Directory',()=>open('Directory'));
   if(job)row(job.name,job.stop.name,'On shift',()=>open('Jobs'));
   const grid=document.createElement('div');grid.className='apps';page.append(grid);
   const tray=document.createElement('div');tray.className='apps tray';
   for(const [n,icon] of apps){const a=btn(['Contacts','Messages','GPS','Jobs'].includes(n)?tray:grid,'',()=>open(n));a.innerHTML='<b>'+icon+'</b>'+n}
   note(formatCityTime(clock.minutes)+'  •  '+city.district(p.x,p.z)+'  •  Saved locally');
   page.append(tray);
  }else if(name==='Guide'){
   note('N opens the phone. Choose Jobs to get directions. Walk to the marker and press E to clock in, then collect your work vehicle. End a shift in Jobs. Jobs have gold action buttons. Tap them or press J, K or U when prompted. Use W and S to drive trains and J for the doors. L opens Places. Press E near a door and walk through. Face the lobby exit and press E to open it. Inside, press '+controls.name('KeyL')+' or choose Directory. Drag to look around and press '+controls.name('KeyE')+' for services.');
   note('Hold '+controls.name('KeyQ')+', point and release to switch weapons. Buy guns and ammo here in Gear. Holster and press R for repair shops in Life Mode or instant repairs in Free Mode. T or the bracket keys switch carried guns. Z holsters or draws. '+controls.name('KeyG')+' fires and R reloads. Press C for first-person aiming. Hold Shift to run.');
   note('Change modes in Pause or Phone › Settings. Each mode saves its own purchases and equipment.');
   if(p.lifeMode){
    note('Life Mode starts with $12,500. Cash is spent first. Hospital care costs 8% of your balance, from $100 to $5,000, limited to what you have. Insurance halves the charge.');
    note('Use Aircraft to buy a helicopter or plane. Reach any airport and press 3 to call it for free, even after a crash. Police are always active. Stay out of sight to escape.');
   }else note('Everything is free. Use 1, 2 and 3 to walk, drive or fly. Choose an airport in Places to fly a plane. Police chases are optional.');
   note(p.lifeMode?'Select a place on the map (M or Tab) to plot a route. Follow the green line. Dots show the final approach or a direct bearing. Use Rail to find a station.':'In the regional world use Rail for trains. You can set directions to a station or travel straight to its entrance.');
  }else if(name==='Banking'){
   if(data.sandbox)return note('Your Free Mode wallet is unlimited. Your bank account and loans are saved separately in Life Mode.');
   for(const n of [500,2500])for(const deposit of [true,false]){
    const from=deposit?'cash':'bank',to=deposit?'bank':'cash';
    row(deposit?'Deposit':'Withdraw',money(n),from+' → '+to,()=>{
     if(data[from]<n)return say('Insufficient '+from);
     data[from]-=n;data[to]+=n;post(0,(deposit?'Deposit ':'Withdrawal ')+money(n));refresh();
    });
   }
   row('Personal loan',data.loans?'Repay principal plus 10%':'One outstanding loan at a time',data.loans?money(data.loans):'+$5,000',()=>{
    if(data.loans){if(!pay(data.loans,'Loan repayment'))return;data.loans=0}
    else{data.loans=5500;earn(5000,'Personal loan')}save();refresh();
   });
   note('Recent transactions');
   for(const [label,n] of data.history.filter(Boolean))note(label+'   '+(n<0?'−':'+')+money(Math.abs(n)));
  }else if(name==='Jobs')jobs();
  else if(name==='Missions')heists.missionDirectory();
  else if(name==='Heists')heists.directory();
  else if(name==='Robbery')heists.plan();
  else if(name==='Inside')services();
  else if(name==='Directory')browseBuilding();
  else if(name==='Tickets')tickets();
  else if(name==='Gear')gearMenu();
  else if(name==='Gun counter')gunShopMenu();
  else if(name==='Checkout')retailMenu();
  else if(name==='Shopping bag')shoppingBag();
  else if(name==='Health')healthMenu();
  else if(name==='Settings'){
   page.append(modeSelector(p,life=>{if(!setPlayMode(life))return false;open('Settings')}));
   if(p.lifeMode)note('Stay out of sight for 4 seconds at one star, 6 at two stars and 8 at three stars.');
   else row('Police chase','Offenses raise your wanted level.',p.police?'On':'Off',()=>{toggleChase();refresh()});
   row('Save progress','Balance, equipment, businesses, upgrades and homes','Save',()=>{save();say('Saved on this device')});
  }else if(name==='Bounties'){
   const hunt=window.nycBounty;
   note('Pick a target. Follow the red beam and the arrow, stop them, and press '+controls.name('KeyE')+' to cuff. Booked so far: '+(data.bounties||0)+'.');
   if(hunt?.job)row(hunt.job.name,'Active contract · '+money(hunt.job.pay),'Drop',()=>{hunt.drop();open('Bounties')});
   else hunt?.offers.forEach((o,i)=>row(o.name+' · '+money(o.pay),o.label+' · '+o.crime,'Take',()=>{if(hunt.accept(i))close()}));
  }else if(name==='Casino'){
   const c=window.nycCasino;
   note('Slots, blackjack and roulette at the Golden Apple. Game money only. Walk up to the door and press '+controls.name('KeyE')+'.');
   if(c)row(c.name,gpsDistance(distance(c)),'Set GPS',()=>{mark({x:c.x+c.nx*2,z:c.z+c.nz*2,name:c.name});close()});
  }else if(name==='Rail'||name==='GPS'){
   if(inside)return note('Exit the building to travel.');
   const list=name==='Rail'?(realNY?[]:stations):doors;
   if(!list.length)return note('Switch to the regional map to ride trains.');
   if(name==='Rail'){
    note(p.lifeMode?'Take the E to Jamaica Station and transfer to AirTrain JFK. Select a station to set GPS.':'JFK connection · Take the E to Jamaica Station, then transfer to AirTrain JFK. You can also start at either station below.');
    for(const stop of ['Jamaica Station','JFK Terminal 4']){
     const a=stations.find(s=>s.name===stop);row(stop,a.area,p.lifeMode?'Set GPS':'Travel',()=>transport(a));
    }
   }
   if((vehicleMarker||target)&&!job)row('Clear GPS',(vehicleMarker||target).name,'Clear',()=>{clearGPS();close()});
   for(const a of list.slice().sort((x,y)=>distance(x)-distance(y))){
    if(name==='Rail'&&p.lifeMode&&['Jamaica Station','JFK Terminal 4'].includes(a.name))continue;
    row(a.name,a.area+' · '+Math.round(distance(a))+' m','GPS',()=>mark(a));
    if(name==='Rail'&&!p.lifeMode)row('Go to '+a.name,'Arrive outside the station on foot','Travel',()=>transport(a));
   }
  }else if(name==='Property'){
   const properties=doors.filter(o=>o.price).sort((a,b)=>Number(has(b.name))-Number(has(a.name))||a.price-b.price);
   if(p.lifeMode){
    const rate=properties.reduce((sum,a)=>sum+(a.kind!=='Home'&&has(a.name)?income(a):0),0);
    row('Collect business income',money(rate)+' per minute while playing',money(data.rent),()=>{
     if(!data.rent)return say('No income to collect yet');
     const n=data.rent;data.rent=0;earn(n,'Business income');refresh('Collected '+money(n));
    });
   }
   for(const a of properties){
    const own=has(a.name);
    row(a.name,own&&p.lifeMode?'Owned · Set GPS':own?(a.kind==='Home'?'Safehouse · Travel home':'Owned · Earns rent'):'Buy '+a.kind.toLowerCase(),own?'Owned':fee(a.price),()=>{
     if(own){if(!inside)transport(a);else say('Exit to travel');return}
     if(buy(a.name,a.price)){save();refresh('Property purchased')}
    }).dataset.property=a.name;
    businessUpgrade(a);
   }
  }else if(name==='Repair shop'){
   shopMenu();
  }else if(name==='Garage'){
   garageMenu();
  }else if(name==='Auto shop'){
   autoShopMenu();
  }else if(name==='Aircraft'){
   aircraftMenu();
  }else if(name==='Wardrobe'){
   if(p.wanted)note('Change out of sight to make recognition harder. At four or five stars, police can recognize you through minor changes.');
   for(const [i,name] of ['Sunset','Atlantic','Forest','Midnight','Ivory'].entries())row(name,'Hoodie and cap',data.outfit===i?'Wearing':!i||has(name)?'Wear':fee(140),()=>{if(!i||buy(name,140)){data.outfit=i;equip();save();refresh()}});
   row('Barber','Change hair color and cap style',fee(45),()=>{if(pay(45,'Barber')){data.hair=(data.hair+1)%3;equip();save();refresh()}});
   row('Gold watch','Accessory',has('Watch')?'Owned':fee(650),()=>{if(buy('Watch',650)){equip();refresh()}});
  }else if(name==='Invest'){
   if(data.sandbox)return note('Investments use the Life Mode wallet. Everything in Free Mode is already free.');
   const price=stockPrice();
   note('Hudson Rail stock · '+money(price)+' per share · '+data.stock+' shares. Price changes every minute.');
   row('Buy a share','Paid from your wallet',money(price),()=>{if(!data.sandbox&&pay(price,'Share purchase')){data.stock++;save();refresh()}});
   row('Sell a share','Current market price',money(price),()=>{if(data.stock&&!data.sandbox){data.stock--;earn(price,'Share sale');refresh()}});
  }else if(name==='Contacts'||name==='Services'){
   note('Community '+data.local+'  ·  Drivers '+data.drivers+'  ·  Dispatch '+data.dispatch);
   note('Community standing earns meal discounts. Drivers reward you with cheaper repairs. Dispatch gives bonuses for completed shifts.');
   row('Paramedics','Restore health without travelling',fee(180),()=>{if(p.health<100&&pay(180,'Medical call')){replenish(100);close();say('Health restored')}});
   if(p.lifeMode&&p.mode===1&&p.disabled&&!atShop())row('Harbor Towing','Roadside assistance','Call',repair);
   row('Mechanic','Delivery and performance upgrades','Call',()=>open('Garage'));
   row('Dispatcher','Available shifts and promotion status','Call',()=>open('Jobs'));
   row('Property manager','View real estate and rent','Call',()=>open('Property'));
   if(p.wanted)row('Turn yourself in','Serve a short sentence and pay a fine','Surrender',surrender);
  }else if(name==='Messages'){
   if(!data.messages.length)note('No new messages. Dispatch will send shift offers here.');
   for(const {who,body,app,time} of data.messages)row(who+' · '+time,body,app,()=>open(app));
  }else if(name==='News'){
   note('Metro bulletin · '+formatCityTime(clock.minutes));
   note(p.wanted?'Police search underway in '+city.district(p.x,p.z)+' · '+p.wanted+' stars.':'No active warrants.');
   note('Transit desk · 10 subway routes, Metro-North, NJ Transit and AirTrain JFK.');
   if(p.lifeMode)note('Local business · Hudson Rail at '+money(stockPrice())+' per share.');
   if(p.lifeMode)for(const [label,n] of data.history.slice(0,4))note(label+' · '+money(Math.abs(n)));
  }
 
 }
 function stockPrice(){return Math.round(90+23*Math.sin(Math.floor(data.age/60)*1.81))}
 shell.onclick=e=>{if(e.target===shell)close()};
 phone.onclick=()=>open();gear.onclick=()=>open('Gear');arrest.onclick=()=>surrender();
 // Dispatch contracts are independent activities. No story progress is needed.
 const careers=shiftCatalog,workplaces=shiftLocations(doors,city);
 function atWork(site){
  if(!site||p.mode!==0||p.ride||trip||p.roofWalk||!p.health||p.crashed)return false;
  if(inside)return inside===site;
  const height=site.y??city.ground(site.x,site.z,upland(site.x,site.z));
  return p.grounded&&distance(site)<(site.lines&&!site.b?12:8)&&Math.abs(p.y-height)<3.5&&(!site.b||site.b.h>height+2);
 }
 function clockIn(name,site){
  if(heists.active)return say('Finish the getaway first');
  if(job||!workplaces.get(name)?.includes(site)||!atWork(site))return say('Walk to the marked staff entrance');
  if(p.wanted)return say('Lose the police first');
  const [,type,base]=careers.find(a=>a[0]===name);
  const bay=type<=1?shiftBay(site,city):null;
  if(type<=1&&!bay)return say('No open curb here · Try another branch');
  const launch=shiftLaunch(type,site);
  if(launch===false)return;
  if(inside)leave();else close();
  clearGPS();
  const pay=wage(base);
  job={name,type,pay,base:pay,site,bay,launch,gear:data.gear};
  if(data.gear)selectGear(0);else equip();
  p.close=false;
  job.control=startShift({...ctx,fareRadio:heists.fareRadio},job,endJob,operate);
  navigate(0,0);
  say('On duty · '+site.name+' · Uniform issued');
 }
 function shiftLaunch(type,site){
  if(type===2||type===3){
   const plane=type===2?0:p.lifeMode?aircraftCatalog.findIndex((a,i)=>i>0&&!a.fighter&&has(a.name)):1;
   if(p.lifeMode&&(plane<0||!has(aircraftCatalog[plane].name))){
    say('Buy a '+(type===2?'helicopter':'passenger plane')+' in Aircraft first');return false;
   }
   const base=realNY?null:airfield(site.x,site.z);
   return ()=>{
    if(!atWork(site))return false;
    if(realNY){ctx.mode(2,true);return true}
    return ctx.takeoff({...base,jetSize:plane-1},true);
   };
  }
 }
 function jobPosition(){
  if(!job)return null;
  const {name,site,pay,base,gear,condition}=job;
  const cab=trip?.cab?{line:trip.l.id,index:trip.index,end:trip.end,view:trip.view,state:trip.cab}:null;
  return {name,site:{name:site.name,x:site.x,z:site.z},pay,base,gear,condition,cab,progress:job.control.snapshot()};
 }
 function restoreJob(saved){
  if(!saved?.progress||job||tow||shopVisit)return;
  const career=careers.find(([name])=>name===saved.name);
  const site=workplaces.get(saved.name)?.find(a=>a.name===saved.site?.name&&a.x===saved.site.x&&a.z===saved.site.z);
  if(!career||!site)return;
  const [name,type]=career,bay=type<=1?shiftBay(site,city):null,launch=shiftLaunch(type,site);
  if(type<=1&&!bay||launch===false)return;
  const {pay,base,gear,condition,cab}=saved;
  job={name,type,pay,base,gear,condition,site,bay,launch};
  job.control=startShift({...ctx,fareRadio:heists.fareRadio},job,endJob,operate,saved.progress);
  equip();
  if(bay&&p.mode===1&&condition)restoreCar();
  const line=cab&&type===4&&rail&&railLines.find(l=>l.id===cab.line);
  if(line&&line.stops[cab.index]&&line.stops[cab.end]&&cab.index!==cab.end){
   operate(line,cab.index,cab.end);
   Object.assign(trip.cab,cab.state);trip.view=cab.view;
   return;
  }
  navigate(0,0);
 }
 function wage(base){
  return Math.round(base*(1+Math.min(.3,data.dispatch*.01)+Math.min(.8,Math.floor(data.shifts/3)*.1)+Math.max(0,data.rep)*.005));
 }
 function jobs(){
  if(job)row(job.name,job.step+' · '+job.stop.name,'End shift',()=>{endJob();refresh()});
  else note('Rank '+(1+Math.floor(data.shifts/3))+' · '+data.shifts+' shifts completed. Follow GPS, walk to the staff entrance and clock in for your uniform and vehicle.');
  if(data.photos?.length){
   const album=document.createElement('div');album.className='workPhotos';
   for(const url of data.photos){
    const image=new Image();image.src=url;image.alt='Street assignment';album.append(image);
   }
   page.append(album);
  }
  if(job)return;
  for(const [name,type,base,description] of careers){
   if(realNY&&type>=(p.lifeMode?2:3))continue;
   const list=workplaces.get(name);
   const site=list.find(atWork)||nearest(list);
   if(!site)continue;
   const local=atWork(site);
   const info=(data.careerWins?.[name]||0)+' completed · '+site.name+' · '+gpsDistance(distance(site))+' · '+employers[name][1]+(p.lifeMode?' · '+money(wage(base)):'');
   const required=p.lifeMode&&(type===2&&!has('Helicopter')||type===3&&!aircraftCatalog.slice(1).some(a=>!a.fighter&&has(a.name)));
   row(name,info+' — '+(required?'Buy a '+(type===2?'helicopter':'passenger plane')+' in Aircraft first':description),local?'Clock in':'Set GPS',()=>{
    if(local)return clockIn(name,site);
    if(inside)leave();
    mark({name:site.name+' · '+name,x:site.x,z:site.z,y:site.y,shiftName:name,site});
   });
  }
 }
 function capture(){
  if(!job?.shutter)return;
  job.shutter=false;
  const canvas=document.createElement('canvas'),source=renderer.domElement;
  canvas.width=360;canvas.height=Math.round(360*source.height/source.width);
  canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);
  data.photos=[canvas.toDataURL('image/jpeg',.8),...(data.photos||[])].slice(0,2);save();
 }
 const pin=new T.Group();scene.add(pin);
 const pole=new T.Mesh(new T.CylinderGeometry(.32,.32,22,8),new T.MeshBasicMaterial({color:0x58efdd,transparent:true,opacity:.38}));pole.position.y=11;pin.add(pole);
 const ring=new T.Mesh(new T.TorusGeometry(4,.085,8,72),new T.MeshBasicMaterial({color:0x50cfff,transparent:true,opacity:.48,depthWrite:false}));ring.rotation.x=PI/2;ring.position.y=.08;pin.add(ring);pin.visible=false;
 function endJob(success=false){
  if(job)ctx.clearActivitySave('job');
  if(success&&job){
   data.dispatch++;
   if(job.type===1)data.drivers+=2;
   if(['Courier','Paramedic','Fire service','Rescue pilot','Police patrol'].includes(job.name))data.local+=3;
   const bonus=job.pay-job.base;
   data.careerWins??={};
    const wins=data.careerWins[job.name]=(data.careerWins[job.name]||0)+1;
    if(wins%5===0){
     const award=500*Math.min(5,wins/5);
     if(p.lifeMode)earn(award,job.name+' service award');
     message('Dispatch',wins+' '+job.name+' shifts completed'+(p.lifeMode?' · '+money(award)+' service award':''),'Jobs');
    }
    data.shifts++;data.rep=Math.min(100,data.rep+2);
   earn(job.pay,job.name+' complete');
   const receipt=money(job.base)+(bonus?' + '+money(bonus)+' bonus':'');
   message('Dispatch',job.name+' complete'+(p.lifeMode?' · '+receipt:''),'Jobs');save()
  }
  const previous=job;
  if(previous?.bay&&data[towKey]?.work?.name===previous.name){delete data[towKey];save()}
  job?.control?.dispose();job=null;clearGPS();
  if(previous?.bay&&p.lifeMode&&p.mode===1)restoreCar();
  if(previous){if(previous.gear)selectGear(previous.gear);else equip()}
 }
 function navigate(dt,t){
  const parked=job?.driving&&p.mode===0?models[1].position:null;
  // Keep the same destination while parked so walking directions can reuse the route.
  if(parked)job.parking??={name:p.workName,x:parked.x,y:parked.y,z:parked.z};
  else if(job)job.parking=null;
  if(vehicleMarker){
   const m=vehicleMarker,v=m.aircraft?p.parkedAircraft:p.parkedVehicle;
   const reached=m.aircraft&&Math.abs(m.y-p.y)<1.4&&Math.hypot(m.x-p.x,m.z-p.z)<m.radius;
   if(p.ride||job||!v||v.x!==m.x||v.z!==m.z||reached)vehicleMarker=null;
  }
  const a=tow?.shop||job?.parking||job?.stop||vehicleMarker||target;
  p.destination=a;route.hidden=!a;pin.visible=!!a;
  p.jobGPS=!!job;
  const nav=p.navigation=a&&!trip&&!p.ride?directions(a):null;
  if(!a)return;
  const d=distance(a),aim=nav?.aim||a,yaw=Math.atan2(aim.x-p.x,p.z-aim.z)-p.view;
  const arrow='↑↗→↘↓↙←↖'[(Math.round(yaw*4/PI)%8+8)%8];
  const backwards=p.mode===1&&nav&&!nav.direct&&!nav.finalApproach&&Math.cos(yaw+p.view-p.yaw)<-.72;
  const turnNow=nav?.turnAt<(p.mode===1?16:7);
  const turnSoon=nav?.turnAt<(p.mode===1?Math.max(90,Math.abs(p.speed||0)*7):65);
  let hint=arrow+' Continue'+(nav?.currentStreet?' on '+nav.currentStreet:'');
  if(nav?.direct)hint=(p.mode===2?'Flight':a.name==='Statue of Liberty'?'By air':'Bearing')+' '+arrow;
  else if(nav?.finalApproach)hint=arrow+' Destination ahead';
  else if(nav?.rejoin)hint=arrow+' Return to '+(p.mode===0?'the route':'the road');
  else if(backwards)hint='↶ Turn around';
  else if(nav?.turn&&turnSoon){
   const symbol=nav.turn==='Right'?'↱':nav.turn==='Left'?'↰':'↶';
   hint=symbol+' '+nav.turn+(turnNow?' now':' in '+gpsDistance(nav.turnAt))+
    (nav.streetName?' · '+nav.streetName:'');
  }
  route.classList.toggle('guided',!!nav);
  route.textContent=(nav?hint+' · ':arrow+' ')+a.name+' · '+(nav?gpsDistance(nav.remaining):Math.round(d)+' m');
  if(job&&!tow){job.guide=hint;route.hidden=true;pin.visible=!p.photoMode||d>24}
  const surface=a.y??(nav?.arrival&&Math.hypot(nav.arrival.x-a.x,nav.arrival.z-a.z)<16?nav.arrival.y:upland(a.x,a.z));
  pole.visible=a!==vehicleMarker;
  pin.position.set(a.x,(vehicleMarker&&a===vehicleMarker?a.y:city.ground(a.x,a.z,surface))+.12,a.z);
  if(a===vehicleMarker&&a.roof&&a.y-p.y>1.4)route.textContent+=' · Roof '+Math.round(a.y-p.y)+' m up';
  if(tow||vehicleMarker)return;
  if(!job){
   if(a.meetVince)return;
   if(a.service){if(atShop())route.textContent=serviceHint()+' · '+a.name;return}
   if(a.shiftName){
    if(atWork(a.site)){route.hidden=true;pin.visible=false}
    else if(d<32)route.textContent='Walk to '+a.site.name+' · '+gpsDistance(d);
    return;
   }
   if(a.apron){
    if(d<26){clearGPS();say('Look for the orange lines · Approach a plane on foot')}
    return;
   }
   if(a.airportRoute&&ctx.currentAirport()?.code===a.code){clearGPS();say('Airport reached · Press 3 or tap Aircraft for pickup')}
   else if(!a.airportRoute&&!trip&&!p.ride){
    const near=d<(nav?.direct||nav?.finalApproach?[9,22,55][p.mode]:6);
    const curb=nav?.finalApproach&&p.mode===1&&d<35&&distance(nav.arrival)<14;
    if((near||curb)&&(!nav||p.mode===2||Math.abs(p.y-surface)<7)){
     clearGPS();if(nav)say('Arrived · '+a.name);
    }
   }
   return;
  }
  job.control.update(dt,t);
 }
 function barText(label,actions){
  bar.replaceChildren();bar.hidden=false;
  const span=document.createElement('span');span.textContent=label;bar.append(span);
  for(const [name,fn] of actions)btn(bar,name,fn);
 }
 // Shops, food, hotels, homes, gyms, garages and hospitals on the Manhattan map are built inside their own buildings.
 const venues=realNY?doors.filter(a=>a.b&&['Jewelry','Pawn','Bank','Café','Restaurant','Hotel','Home','Gym','Garage','Hospital'].includes(a.kind)):[];
 for(const a of venues){a.embed=true;a.b.venue={x:a.u,z:a.v}}
 let shown=null;
 function venueRoom(a){
  if(shown?.a===a)return shown.room;
  shown?.room.dispose();
  const room=roomScene(a,0,data.decor[a.name]??data.style,topFloor(a)),free=room.dispose;
  room.dispose=()=>{free();if(shown?.room===room)shown=null};
  shown={a,room};return room;
 }
 const placed=new T.Matrix4(),lens=new T.PerspectiveCamera(),view=new T.Matrix4(),one=new T.Vector3(1,1,1);
 const place=a=>placed.compose(new T.Vector3(a.b.x,a.y+.03,a.b.z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(a.u,a.v)),one);
 // Draw the room over the city with a shared depth buffer. Each keeps its own lights.
 function overlay(roomView,cam){
  const auto=renderer.autoClear,back=roomView.background;
  renderer.autoClear=false;roomView.background=null;
  try{renderer.render(roomView,cam)}finally{renderer.autoClear=auto;roomView.background=back}
 }
 function follow(cam,matrix){
  cam.updateMatrixWorld();view.multiplyMatrices(matrix,cam.matrixWorld);
  lens.fov=cam.fov;lens.aspect=cam.aspect;lens.near=cam.near;lens.far=cam.far;lens.updateProjectionMatrix();
  view.decompose(lens.position,lens.quaternion,lens.scale);return lens;
 }
 const composeFor=a=>(roomView,cam)=>{a.frame?.slide(room?.nearExit()?1:0);renderer.render(scene,follow(cam,place(a)));overlay(roomView,cam)};
 // From the pavement: the nearest venue's room, seen through its front.
 function drawVenue(){
  if(inside||!venues.length)return;
  let best=null,range=70;
  for(const a of venues){const d=Math.hypot(p.x-a.x,p.z-a.z);if(d<range){range=d;best=a}}
  if(!best||p.y>40)return;
  const room=venueRoom(best);
  place(best).invert();
  overlay(room.scene,follow(camera,placed));
 }
 const portals=streetEntrances(scene,city,doors,renderer,a=>a.embed?venueRoom(a):roomScene(a,0,data.decor[a.name]??data.style,topFloor(a)));
 function hideCity(on,walking=false){
  document.body.classList.toggle('inRoom',on);
  if(!walking)ctx.clear();
  else for(const code of ctx.keys)if(!['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(code))ctx.keys.delete(code);
  dragX=dragY=0;wheel.close();
  if(on){
   viewRig.visible=windowRig.visible=false;held=queued=false;burst=0;motion=null;
   ctx.rideButton.hidden=gear.hidden=ammo.hidden=fire.hidden=reload.hidden=cross.hidden=route.hidden=arrest.hidden=true;
   $('rise').hidden=true;$('groundActions').hidden=true;
  }else{
   bar.hidden=true;$('groundActions').hidden=p.mode===2;$('rise').hidden=p.mode!==2;camera.up.set(0,1,0);
  }
 }
 const heists=heistSystem({openApp:name=>open(name),p,doors,clearActivitySave:ctx.clearActivitySave,handoverCar:ctx.handoverCar,pursuit,money,row,note,save,close,earn,notify:ctx.notify,models,keys:ctx.keys,
  bar,clearGPS,leave,open,say,surrender,message,camera,clickLock:sound.lockClick,smashGlass:sound.smashGlass,
  getaway(){const car=ctx.getaway();findCar(car);return car},findGetaway:findCar,
  city,life,hurt:ctx.hurt,gunshot:origin=>ctx.worldGunshot(origin,.3,2,false),playerLine:sound.playerLine,voice:sound.say,fareVoice:sound.fareVoice,pickpocketVoice:sound.pickpocketVoice,trainPickpocket:ctx.trainPickpocket,react:sound.react,
  crash:soft=>{soft?sound.hit(.7):(sound.blast())},
  secureGear(gear){
   const items=new Map();
   for(const [i,rounds,weapon] of gear){
    const [name]=gearList[i];
    if(weapon&&!owns(i)){data.assets.push(name);data.mag[i]=0}
    data.reserve[i]=(data.reserve[i]??0)+rounds;
    items.set(i,(items.get(i)||0)+rounds);
   }
   if(items.size)save();
   return [...items].map(([i,rounds])=>[gearList[i][0],rounds+' rounds']);
  },
  ammo(n){if(firearms.includes(data.gear)){data.reserve[data.gear]=(data.reserve[data.gear]||0)+n;save()}},
  arm(){
   const i=[data.gear,data.lastGun,...firearms].find(id=>firearms.includes(id)&&owns(id));
   // Vince lends a pistol to anyone who turns up empty handed, and tops up a dry one.
   const gun=i||2;
   if(!i){data.assets.push(gearList[gun][0]);data.mag[gun]=0;data.reserve[gun]=0}
   const cap=gearList[gun][2];
   if((data.mag[gun]||0)+(data.reserve[gun]||0)<cap*3){data.mag[gun]=cap;data.reserve[gun]=Math.max(data.reserve[gun]||0,cap*3)}
   if(menu)close();selectGear(gun);save();return true;
  },
  scene:ctx.scene,road:(x,z,yaw)=>({...ctx.city.nearest(x,z,yaw),y:ctx.city.ground(x,z,0)}),
  caught(level){
   // The clerk and arriving officers have already witnessed this incident.
   p.wanted=Math.max(p.wanted||0,level);surrender();
  },
  draw(){
   const i=[data.gear,data.lastGun,...firearms].find(id=>firearms.includes(id)&&owns(id));
   if(!i){open('Gear');return null}
   if(menu)close();
   selectGear(i);
   for(const {item,firstPerson,side} of weapons)if(firstPerson){
    const x=Math.min(.177,camera.aspect*.136)*side;
    item.position.set(x,-.208,-.396);item.rotation.set(.072,x*.86,0);
   }
   return {rig:viewRig,name:gearList[i][0],draw:0};
  },
  mark(a){if(inside)leave();mark(a)},
  get room(){return room},get inside(){return inside},get data(){return data},get job(){return job},
  holster(){if(menu)close();if(data.gear)selectGear(0)},
  restoreBar(){selectGear(0);bar.hidden=false}
 });
 const indoorAimPose={draw:1};
 function inRepairShop(){return inside?.kind==='Garage'}
 function canDrawIndoors(){return !!room&&!jail&&!shopDriving&&!bayUnload}
 function indoorGunDrawn(){return canDrawIndoors()&&firearms.includes(data.gear)}
 function toggleIndoorGun(){
  if(indoorGunDrawn())selectGear(0);
  else{
   const gun=[data.lastGun,...firearms].find(id=>firearms.includes(id)&&owns(id));
   if(gun)selectGear(gun);
   else say('Equip a firearm in Gear first');
  }
 }
 let registerGrab=null;
 const registerKey=register=>JSON.stringify([inside.name,inside.x,inside.z,floor,register.id]);
 const registerCash=register=>55+register.id%7*10;
 function nearbyIndoorRegister(){
  if(!room?.registers.length||menu||jail||job||heists.active||p.paused||!p.health||room.exiting)return null;
  const {x,y,z}=room.pose();
  return room.registers.find(register=>{
   const approach=(register.x-x)*register.side;
   return Math.abs(y-register.y)<.65&&approach>.45&&approach<1.7&&Math.abs(z-register.z)<.8;
  });
 }
 function startRegisterGrab(){
  const register=nearbyIndoorRegister();
  if(!register||registerGrab||(data.indoorRegisterRestock?.[registerKey(register)]||0)>Date.now())return false;
  if(indoorGunDrawn())selectGear(0);
  registerGrab={register,elapsed:0};
  return true;
 }
 function finishRegisterGrab(dt){
  if(!registerGrab)return;
  if(nearbyIndoorRegister()!==registerGrab.register){registerGrab=null;return}
  if((registerGrab.elapsed+=dt)<.85)return;
  const {register}=registerGrab,key=registerKey(register),now=Date.now();
  registerGrab=null;
  const restock=data.indoorRegisterRestock??={};
  for(const id of Object.keys(restock))if(restock[id]<=now)delete restock[id];
  restock[key]=now+90000;
  register.take();
  if(!p.police)pursuit.enable(true);
  pursuit.reportStoreRobbery(1,'indoor:'+key,false,false,inside);
  lootCash(registerCash(register),'Register cash');
  ctx.notify(register.cashier.userData.shotDown?'Register emptied':'The clerk is calling the police');
 }
 function enter(a,n=0,arrival=null){
  if(menu)close();
  setClerkThreat(null);
  if(room)room.dispose();
  registerGrab=null;
  if(!inside&&a.kind!=='Garage'&&!heists.indoors)pursuit.enterShelter(a);
  inside=a;floor=n;room=arrival?.room??(a.embed&&!n&&!shopVisit?venueRoom(a):roomScene(a,n,data.decor[a.name]??data.style,topFloor(a),shopVisit?models[1]:null));
  room.onWalkerBump=ctx.walkerBump;
  for(const register of room.registers)register.setEmpty((data.indoorRegisterRestock?.[registerKey(register)]||0)>Date.now());
  // The street is only drawn behind the room for someone who walked in from it.
  room.compose=!shopVisit&&a.embed&&!n&&(arrival||Math.hypot(p.x-a.x,p.z-a.z)<8)?composeFor(a):null;
  if(arrival)room.arrive(arrival.side);
  hideCity(true,!!arrival);
  if(shopVisit)showShopActions();
  else barText(a.name+(n?' · Floor '+n:''),[['Directory',()=>open('Directory')],['Services',()=>open(nearGunCounter()?'Gun counter':'Inside')],['Exit',leave]]);
  bar.children[1].append(Object.assign(document.createElement('kbd'),{textContent:controls.name('KeyL')}));
  if(!shopVisit&&canDrawIndoors()&&!job&&!p.wanted)btn(bar,controls.name('KeyZ')+' · Draw / holster',toggleIndoorGun);
  if(room.registers.length){
   const button=btn(bar,'Rob register',startRegisterGrab);
   button.className='storeRegister';button.hidden=true;
  }
  if(room.store?.staffDoor){
   const button=btn(bar,'',()=>heists.interactDoor());
   button.className='storeDoorAction';button.hidden=true;
   const checkout=btn(bar,'Checkout',()=>open('Checkout'));
   checkout.className='storeCheckout';checkout.hidden=true;
   if(room.store.guard){
    const coin=btn(bar,'Toss coin',heists.tossCoin);
    coin.className='storeCoin';heists.updateCoinButton(coin);
   }
  }
 }
 function indoorPosition(){
  if(!room||!inside||trip||jail||shopVisit)return null;
  const {name,x,z}=inside;
  const store=room.store;
  const openDoors=store?.doors?.map(door=>door.open);
  return {name,x,z,floor,pose:room.pose(),openDoors,guard:store?.guard?.snapshot()};
 }
 function restoreIndoorPosition(saved){
  if(!saved||inside||tow||job)return;
  const a=doors.find(a=>a.name===saved.name&&a.x===saved.x&&a.z===saved.z);
  if(!a||!Number.isInteger(saved.floor)||saved.floor<0||saved.floor>topFloor(a))return;
  enter(a,saved.floor);
  const store=room.store,staff=store?.staffDoor,inner=store?.innerDoor;
  if(saved.openDoors&&store?.doors){
   store.doors.forEach((door,i)=>{
    if(saved.openDoors[i]&&(!door.advanced&&!door.stages||ownsDoorPick(data,door))&&
     (door!==inner||staff.open))door.unlock();
   });
  }
  store?.guard?.restore(saved.guard);
  // A saved visit from before the security upgrade can resume safely at the entrance.
  if(staff&&!staff.open&&saved.pose?.z<staff.z||inner&&!inner.open&&saved.pose&&inner.contains(saved.pose))return;
  room.restorePose(saved.pose);
 }
 function showShopActions(){
  barText(inside.name,needsRepair()?
   [['Repair estimate',()=>open('Repair shop')],['Exit',leave]]:
   [['Get in car',boardShopCar]]);
  if(canDrawIndoors())btn(bar,controls.name('KeyZ')+' · Draw / holster',toggleIndoorGun);
 }
 function boardShopCar(){
  if(!shopVisit||needsRepair()||shopDriving)return;
  ctx.clear();shopDriving=true;
  const hint=matchMedia('(pointer:coarse)').matches?'Push the stick forward to drive out':
   'Drive out · '+controls.name('KeyW')+' to accelerate · '+controls.name('KeyS')+' to reverse';
  barText(hint,[]);
 }
 // The lift has shut its doors: swap floors underneath it and carry on riding.
 function rideTo(n){
  const from=floor,pose=room.pose();
  enter(inside,n);room.board(pose,from);
 }
 function leave(walkOut=false,outside=null){
  if(bayUnload)return;
  if(menu)close();
  const walking=walkOut===true&&inside?.u!=null&&!shopVisit;
  const drivingOut=shopDriving;
  if(shopVisit){
   parkAtShop(shopVisit);shopVisit=null;shopDriving=false;
  }else if(outside||inside?.u!=null){
   const a=outside||inside,yaw=outside?a.yaw:a.yaw+Math.PI;
   Object.assign(p,{x:a.x,y:a.y,z:a.z,yaw,view:yaw,orbit:0,pitch:0,vx:0,vz:0,vy:0,speed:0,sideSpeed:0,grounded:true});
  }
  portals.reset();
  registerGrab=null;
  heists.cancelLock();
  pursuit.leaveShelter();
  setClerkThreat(null);room?.dispose();room=inside=null;heists.aimAtCashier(0,false);hideCity(false,walking||drivingOut);
 }
 function topFloor(a){
  return a.kind!=='Mall'&&!smallShops[a.kind]&&a.b&&a.b.h-a.y>12?Math.max(1,Math.floor((a.b.h-a.y)/4)-1):0;
 }
 function floorPicker(top){
  const lift=document.createElement('div');lift.className='liftPanel';
  const pick=document.createElement('select');pick.setAttribute('aria-label','Destination floor');
  for(let level=0;level<=top;level++){
   const item=new Option(level?'Floor '+level+(level===top?' · Top':''):'Ground floor',String(level));
   item.selected=level===floor;pick.add(item);
  }
  lift.append(pick);btn(lift,'Go to floor',()=>{
   if(+pick.value===floor)return say('Already on this floor');
   enter(inside,+pick.value);open('Directory');
  });
  page.append(lift);
 }
 function browseBuilding(){
  if(!room)return;
  const mall=inside.kind==='Mall',current=room.here(),top=topFloor(inside);
  note(inside.name+' · '+(mall?'Level '+(room.level+1):floor?'Floor '+floor:'Ground floor')+' · '+current.name);
  if(top)floorPicker(top);
  if(inside.name==='American Dream')note('The ski slope, waterpark and coasters are viewing areas. Board the Dream Wheel outside the main entrance.');
  const search=document.createElement('input');
  search.type='search';search.placeholder=mall?'Find a shop, attraction or floor':'Find a room or activity';
  search.setAttribute('aria-label','Search building directory');search.className='metroSearch';
  page.append(search);
  const sections=[];
  for(let i=0;i<=Math.max(...room.directory.map(a=>a.level));i++){
   const group=document.createElement('section');page.append(group);
   if(mall){
    const heading=document.createElement('h3');
    heading.textContent='Level '+(i+1)+(room.level===i?' · You are here':'');group.append(heading);
   }
   const rows=[];
   for(const a of room.directory.filter(a=>a.level===i)){
    const action=mall?(a.action==='View'?'Observation window':a.action):indoorActivityLabels[a.action];
    const button=row(a.name,action||'',a===current?'Here':'Go',()=>{
     if(room.go(a)){
      dragX=dragY=0;
      if(mall?a.action&&a.action!=='View':action&&a.action!=='Skyline')open('Inside');
      else close();
     }else say('This room is unavailable');
    });
    rows.push([button,(a.name+' '+(action||'')+(mall?' level '+(i+1)+' floor '+(i+1):'')).toLowerCase()]);
    group.append(button);
   }
   sections.push({group,rows});
  }
  const empty=document.createElement('p');empty.textContent='No matches.';empty.hidden=true;page.append(empty);
  search.oninput=()=>{
   const words=search.value.toLowerCase().trim().split(/\s+/);let any=false;
   for(const {group,rows} of sections){
    let hits=0;
    for(const [button,text] of rows){button.hidden=!words.every(word=>text.includes(word));if(!button.hidden)hits++}
    group.hidden=hits===0;any=any||hits>0;
   }
   empty.hidden=any;
  };
  search.onkeydown=e=>{
   if(e.key==='Tab')return;
   e.stopPropagation();
   if(e.key==='Enter'){e.preventDefault();page.querySelector('section .rowBtn:not([hidden])')?.click()}
   else if(e.key==='Escape')close();
  };
 }
 const supplies=[
  {name:'Energy bar',cost:8,gain:15,size:'Small'},
  {name:'Bandage pack',cost:35,gain:30,size:'Medium'},
  {name:'First aid kit',cost:95,gain:60,size:'Large'}
 ];
 const retailCatalog={
  Deli:[
   {name:'Chopped cheese',cost:13,gain:24,size:'Restores 24 health'},
   {name:'Egg and cheese roll',cost:8,gain:12,size:'Restores 12 health'},
   {name:'Ginger soda',cost:4,gain:6,size:'Restores 6 health'}
  ],
  Records:[
   {name:'Midnight Platform LP',cost:24,detail:'Original local jazz pressing'},
   {name:'Last Train Home EP',cost:12,detail:'Independent dance single'},
   {name:'City Frequencies cassette',cost:9,detail:'Underground compilation'}
  ],
  Boutique:[
   {name:'Atlantic',cost:90,detail:'Blue hoodie and cap',outfit:1},
   {name:'Midnight',cost:120,detail:'Black hoodie and cap',outfit:3},
   {name:'Ivory',cost:110,detail:'Light hoodie and cap',outfit:4},
   {name:'Gold watch',cost:480,detail:'Wearable accessory',asset:'Watch'}
  ],
  Electronics:[
   {name:'Pocket console',cost:115,detail:'Refurbished handheld'},
   {name:'Compact digital camera',cost:145,detail:'Used camera with strap'},
   {name:'Studio headphones',cost:72,detail:'Closed-back headphones'}
  ],
  Bookshop:[
   {name:'The Boroughs on Foot',cost:18,detail:'Paperback walking guide'},
   {name:'Night Windows',cost:27,detail:'City photography hardback'},
   {name:'Rooftop Gardens',cost:16,detail:'Illustrated field guide'}
  ],
  Pharmacy:[
   ...supplies.filter(item=>item.gain>=30),
   {name:'Cold pack',cost:19,gain:20,size:'Restores 20 health'}
  ]
 };
 const retailSupplies=[...new Map([...supplies,...Object.values(retailCatalog).flat().filter(item=>item.gain)]
  .map(item=>[item.name,item])).values()].sort((a,b)=>a.gain-b.gain);
 const healthStores=['Grocery','Mall','Hospital','Airport'];
 function nearRetailCounter(){
  const till=room?.store?.points[0];
  if(!till||!retailCatalog[inside?.kind]||heists.active)return false;
  const {x,z}=room.location;
  return Math.hypot(x-till.x,z-till.z)<2.8;
 }
 function merchandiseOwned(item){
  return item.outfit!=null||item.asset?has(item.asset||item.name):!!data.shopping?.[item.name];
 }
 function wearMerchandise(item){
  if(item.outfit!=null)data.outfit=item.outfit;
  equip();save();refresh(item.name+' equipped');
 }
 function retailMenu(){
  const items=retailCatalog[inside?.kind];
  if(!items||!nearRetailCounter())return note('Walk up to the register to shop.');
  if(indoorGunDrawn())return note('Holster your weapon to shop.');
  if(p.wanted)return note('Lose the police before shopping.');
  note(inside.name);
  for(const item of items){
   if(item.gain){
    const count=data.supplies[item.name]||0;
    row(item.name,'Restores '+item.gain+' health · '+count+' in bag','Buy · '+fee(item.cost),()=>{
     if(!pay(item.cost,item.name))return;
     data.supplies[item.name]=(data.supplies[item.name]||0)+1;save();refresh(item.name+' added to your bag');
    });
    continue;
   }
   const owned=merchandiseOwned(item),wearable=item.outfit!=null||item.asset;
   const action=owned?(wearable?'Equip':'Owned'):'Buy · '+fee(item.cost);
   row(item.name,item.detail,action,()=>{
    const alreadyOwned=merchandiseOwned(item);
    if(!alreadyOwned){
     if(wearable){if(!buy(item.asset||item.name,item.cost))return}
     else{
      if(!pay(item.cost,item.name))return;
      (data.shopping??={})[item.name]=true;save();
     }
    }
    if(wearable)wearMerchandise(item);
    else if(!alreadyOwned)refresh(item.name+' added to your bag');
   });
  }
 }
 function shoppingBag(){
  let empty=true;
  for(const [kind,items] of Object.entries(retailCatalog)){
   const owned=items.filter(item=>item.gain?data.supplies[item.name]>0:merchandiseOwned(item));
   if(!owned.length)continue;
   empty=false;note(smallShops[kind].label);
   for(const item of owned){
    if(item.gain)row(item.name,data.supplies[item.name]+' in bag','Use',()=>useSupply(item));
    else if(item.outfit!=null||item.asset)row(item.name,item.detail,'Equip',()=>wearMerchandise(item));
    else note(item.name+' · '+item.detail);
   }
  }
  if(empty)note('Your shopping bag is empty. Visit a walk-in store and check out at the register.');
 }
 function healthMeter(){
  const box=document.createElement('div');box.className='supplyMeter';
  box.innerHTML='<b>Health</b><span class="vitalTrack"><i></i></span>';
  page.append(box);paintHealth(box,p.health);
 }
 function replenish(amount){
  p.health=Math.min(100,p.health+amount);
  paintHealth($('health'),p.health);
 }
 // A single press spends the smallest item that covers the missing
 // health, falling back to the largest supply left in the bag.
 function quickHeal(){
  if(p.health>=100)return healingNote('Health is full');
  const available=retailSupplies.filter(item=>data.supplies[item.name]>0);
  if(!available.length)return healingNote('Out of supplies · Phone › Health for stores');
  useSupply(available.find(item=>item.gain>=100-p.health)||available.at(-1));
 }
 const healToast=make('healToast','output');
 healToast.setAttribute('role','status');
 let hideHeal;
 function healingNote(msg){
  healToast.textContent=msg;healToast.hidden=false;
  clearTimeout(hideHeal);hideHeal=setTimeout(()=>healToast.hidden=true,1900);
 }
 function useSupply(item){
  if(!data.supplies[item.name])return say('Pick up supplies at a grocery store or mall');
  if(p.health>=100)return say('Health is full · Saved for later');
  data.supplies[item.name]--;replenish(item.gain);save();
  if(menu)refresh(item.name+' used');
  else healingNote(item.name+' used · '+data.supplies[item.name]+' left');
 }
 function healthMenu(){
  healthMeter();
  note('Recovery starts eight seconds after the last hit. Press H during play to use one supply instantly, or choose an item below.');
  for(const item of retailSupplies){
   const count=data.supplies[item.name]||0;
   if(count||supplies.includes(item))row(item.name,'Restores '+item.gain+' health · '+count+' in bag',count?'Use':'Empty',()=>useSupply(item));
  }
  if(inside&&healthStores.includes(inside.kind)){
   const point=room.here();
   const local=point.action==='Supplies'||inside.kind==='Mall'&&(!point.action||point.action==='Market');
   row('Find supplies',inside.name,local?'Shop':'Directory',()=>open(local?'Inside':'Directory'));
  }
  else if(!job){
   note('Nearby stores · Enter on foot and choose Services');
   const shops=doors.filter(a=>healthStores.includes(a.kind)).sort((a,b)=>distance(a)-distance(b));
   for(const a of shops.slice(0,4))row(a.name,a.kind+' · '+gpsDistance(distance(a)),p.lifeMode?'Set GPS':'Travel',()=>{
    if(inside)leave();
    if(p.lifeMode)mark(a);else transport(a);
   });
  }
 }
 function supplyShop(){
  healthMeter();
  note('Take supplies with you · Press H for quick healing or choose an item in Phone › Health.');
  for(const item of supplies){
   const count=data.supplies[item.name]||0;
   row(item.name,item.size+' boost · '+count+' in bag','Buy · '+fee(item.cost),()=>{
    if(!pay(item.cost,item.name))return;
    data.supplies[item.name]=(data.supplies[item.name]||0)+1;
    save();refresh(item.name+' added to your bag');
   });
   if(count)row('Use '+item.name,'Restore health now','Use',()=>useSupply(item));
  }
 }
 function restore(label,cost,amount){
  cost=Math.round(cost*(1-Math.min(.3,data.local*.02)));
  row(label,amount===100?'Full recovery':'Restore health now',fee(cost),()=>{
   if(p.health>=100)return say('Health is already full');
   if(pay(cost,label)){replenish(amount);refresh('Health restored')}
  });
 }
 function storeMenu(){
  const a=room.here();
  note(inside.name+' · Level '+(room.level+1)+' · '+a.name);
  if(a.action==='View')note('View through the glass. This attraction has no ride entrance.');
  const items={
   Clothing:['City hoodie',68],Sneakers:['Running shoes',95],Jewelry:['Silver bracelet',125],
   Tech:['Headphones',90],Beauty:['Fragrance',48],Toys:['Model taxi',23],Books:['City guide',14],
   Market:['Gift basket',29],Home:['Desk lamp',35]
  };
  if(a.action==='Food'){
   restore('Order lunch',19,30);
  }else if(items[a.action]){
   const [product,cost]=items[a.action],key=a.name+' · '+product;
   row(product,'Add to your shopping bag',has(key)?'Owned':fee(cost),()=>{
    if(buy(key,cost))refresh(product+' in your bag');
   });
   if(['Jewelry','Clothing','Sneakers','Beauty'].includes(a.action))row('Wardrobe','Change your outfit or accessories','Browse',()=>open('Wardrobe'));
  }
  if(!a.action||a.action==='Market')supplyShop();
  row('Mall directory','Shops, dining and floor access','Browse',()=>open('Directory'));
  const bag=room.directory.filter(a=>items[a.action]&&has(a.name+' · '+items[a.action][0]));
  if(bag.length)note('In your bag · '+bag.map(a=>items[a.action][0]).join(', '));
 }
 function nearGunCounter(){
  if(inside?.kind!=='Arms'||floor||!room)return false;
  const counter=room.directory.find(point=>point.action==='Arms');
  const at=room.location;
  return !!counter&&Math.hypot(at.x-counter.x,at.z-counter.z)<2.7;
 }
 function roomServices(a,point){
  const activity=point.action;
  if(activity==='Coffee')restore('Order coffee',6,6);
  if(activity==='Dinner')restore('Order a meal',a.kind==='Home'?0:28,26);
  if(activity==='Rest')row('Take a seat','Advance the clock 30 game minutes','Sit',()=>{
   ctx.setTime((clock.minutes+30)%1440,clock.automatic);close();
  });
  if(activity==='Supplies')supplyShop();
  if(nearGunCounter())row('Guns & ammunition','Shop at the counter','Browse',()=>open('Gun counter'));
  else if(a.kind==='Arms')note('Walk to the gun counter to shop.');
  if(activity==='Treatment')restore('Treatment',120,100);
  if(activity==='Training')row('Personal training','Improve sprint speed · Fitness '+data.fit+'/5',data.fit>=5?'Maxed':fee(140),()=>{
   if(data.fit<5&&pay(140,'Training')){data.fit++;equip();save();refresh('Fitness '+data.fit+'/5')}
  });
  if(activity==='Screening')row('Harbor Lights','Advance the clock two hours','Ticket · '+fee(18),()=>{
   if(pay(18,'Cinema')){ctx.setTime((clock.minutes+120)%1440,clock.automatic);close()}
  });
  if(activity==='Cocktail')row('Cocktail','Alcohol affects driving and flying',fee(18),()=>{
   if(pay(18,'Cocktail')){ctx.drink();close()}
  });
  if(activity==='Rail'){
   const station=nearest(stations);
   if(station)row('Train departures',station.name,'Tickets',()=>tickets(station));
   else note('Train services are available on the regional map.');
  }
  if(activity==='Aircraft')row('Terminal departures','Choose a helicopter or plane','Aircraft',()=>open('Aircraft'));
  if(shopVisit&&needsRepair())row('Repair shop','Review repair estimate','Open',()=>open('Repair shop'));
  if(['Banking','Wardrobe','Garage'].includes(activity))row(activity,indoorActivityLabels[activity],'Open',()=>open(activity));
  if(activity==='Museum guide'){
   const exhibits={
    'Painting gallery':['Harbor at dusk','The painter used warm color for dock lights and blue-gray for the shoreline. Look for the broken reflections along the bottom.'],
    Sculpture:['Three forms in bronze','Each piece twists around a vertical axis. Walk around the plinths to see how the silhouettes change.'],
    'Modern art':['City in fragments','The repeating rectangles take their shapes from windows, traffic lights and scaffolding.']
   };
   const [title,description]=exhibits[point.name];
   note(title+' · '+description);
  }
 }
 function services(){
  const a=inside,k=a.kind,point=room.here();
  if(k!=='Mall'){
   note(a.name+' · '+point.name);
   row('Building directory','Rooms, floors and activities','Browse',()=>open('Directory'));
   roomServices(a,point);
  }
  if(retailCatalog[k])row('Checkout','Buy merchandise at the register','Shop',()=>{
   if(nearRetailCounter())open('Checkout');else say('Walk up to the register to shop');
  });
  heists.offer(a);
  if(a.price&&k!=='Home'){
   if(!has(a.name))row('Buy '+a.name,'Earn '+money(income(a))+' per minute in Life Mode',fee(a.price),()=>{if(buy(a.name,a.price))refresh('Property purchased')});
   else businessUpgrade(a);
  }
  if(!job)for(const n of a.shifts||[]){
   if(realNY&&careers.find(c=>c[0]===n)[1]>=(p.lifeMode?2:3))continue;
   row(n,employers[n][1]+' · Staff entrance','Clock in',()=>clockIn(n,a));
  }
  if(k==='Mall')storeMenu();
  if(k==='Hotel'||k==='Home'){
   if(k==='Home'&&a.price&&!has(a.name))row('Buy this home',p.lifeMode?'Unlock sleeping and redecorating at home':'Unlock sleeping, redecorating and quick travel',fee(a.price),()=>{if(buy(a.name,a.price)){if(!has(a.name))data.assets.push(a.name);save();refresh()}});
   else{
    row('Sleep eight hours','Restore health and advance the clock',k==='Hotel'?fee(145):'Free',()=>{
     if(k==='Hotel'&&!pay(145,'Hotel room'))return;
     replenish(100);ctx.setTime((clock.minutes+480)%1440,clock.automatic);enter(a,k==='Hotel'?Math.min(8,Math.max(1,Math.floor((a.b.h-a.y)/4)-1)):0);
    });
    const styles=['Evergreen','Terracotta','Indigo'],current=(data.decor[a.name]??data.style)%3;
    row('Change décor',styles[current]+' → '+styles[(current+1)%3]+' · This address only',fee(220),()=>{
     if(pay(220,'Décor')){data.decor[a.name]=(current+1)%3;save();enter(a,floor)}
    });
   }
  }
  if(k==='Airport'&&a.name==='JFK Terminal 4'){
   const station=stations.find(s=>s.name==='JFK Terminal 4');
   if(station)row('AirTrain JFK','Jamaica Station · Transfer to E','Tickets',()=>tickets(station));
  }
  if(k!=='Arms'&&a.b&&a.b.h-a.y>12){
   if(k!=='Mall'){
    const top=topFloor(a);
    if(top>3)floorPicker(top);
    const floors=new Set([0,Math.max(0,floor-1),Math.min(top,floor+1),top]);
    for(const level of floors)if(level!==floor)row('Elevator',level===top?'Top floor':level?'Passenger lift':'Lobby',level?'Floor '+level:'Ground',()=>enter(a,level));
   }
   row('Rooftop','Walk outside · E to parachute','Go up',()=>{
    leave();const b=a.b;Object.assign(p,{x:b.x,z:b.z,y:city.obstacle(b.x,b.z,1),mode:0});ctx.restart(true)
   });
  }
  const apps={Police:['Jobs'],Firehouse:['Jobs'],Home:['Wardrobe','News']};
  for(const app of apps[k]||[])row(app,'','Open',()=>open(app));
  row('Leave building','Back to the street','Exit',leave);
 }
 let station=null;
 function tickets(s=station){
  station=s;
  if(menu!=='Tickets'){open('Tickets');return}
  note(s.name+' · Direct services. Choose a destination to board. Train time is compressed.');
  for(const {l,index} of s.lines.slice().sort((a,b)=>Number(b.l.name==='AirTrain JFK')-Number(a.l.name==='AirTrain JFK'))){
   note(l.name);
   l.stops.forEach((a,i)=>{
    if(index===i)return;
    const transfers=stations.find(st=>st.x===a.x&&st.z===a.z).lines.filter(o=>o.l!==l).map(o=>o.l.name.split(' · ')[0]);
    row(a.name,Math.abs(i-index)+' stops'+(transfers.length?' · Transfer to '+transfers.join(', '):''),fee(l.fare),()=>{
     if(p.wanted)return say('Lose the police before boarding');
     if(job)return say(job.type===4?'Use Take controls at your assigned station':'Finish your shift before boarding');
     if(!pay(l.fare,l.name))return;
     if(inside)leave();else close();
     trip=rail.board(l,index,i);hideCity(true);
     const options=[['Change view',()=>trip.view=(trip.view+1)%3]];
     if(!p.lifeMode)options.push(['Arrive now',()=>alight(true)]);
     barText(l.name,options);
    });
   });
  }
 }
 function operate(l,index,end){
  trip=rail.board(l,index,end);trip.cab={distance:0,speed:0,power:0,doors:0,ready:false,penalty:0};
  job.control.hidePanel();
  trip.view=2;hideCity(true);bar.classList.add('operator');
  const cab=trip.cab;
  barText(l.name,[['Power',()=>cab.power=1],['Coast',()=>cab.power=0],['Brake',()=>cab.power=-1],['Doors · J',trainDoors],['View',()=>trip.view=(trip.view+1)%3],['Quit',quitTrain]]);
 }
 function trainDoors(){
  const cab=trip.cab;
  if(cab.ready&&!cab.doors){cab.doors=2.5;cab.power=0}
 }
 function quitTrain(){
  bar.classList.remove('operator');endJob();alight();
 }
 function driveTrain(dt,dir){
  const {cab:c,index,train,l}=trip,leg=train.legs[Math.min(index,index+trip.dir)];
  const goal=l.stops[index+trip.dir];
  c.ready=false;
  if(c.doors>0){
   c.doors=Math.max(0,c.doors-dt);
   if(!c.doors){
    trip.index+=trip.dir;c.distance=c.power=c.speed=0;c.emergency=false;
    if(trip.index===trip.end){
     job.pay+=Math.max(0,180-c.penalty);
     bar.classList.remove('operator');alight();return;
    }
   }
  }else{
   const power=dir||c.power;
   c.speed=clamp(c.speed+dt*(power>0?4:power<0?-6:-.3),0,32);
   c.distance+=dt*c.speed;
   if(c.distance>=leg.length){
    if(c.speed>4){c.penalty+=90;c.emergency=true}
    c.distance=leg.length;c.speed=0;c.power=0;
   }
   c.ready=leg.length-c.distance<17&&c.speed<.1;
  }
  const left=Math.max(0,leg.length-c.distance);
  const hint=c.doors?'Boarding · '+Math.ceil(c.doors)+'s':c.ready?'Open doors':c.speed>0&&left<=c.speed*c.speed/12+30?'Brake now':!c.speed?'Apply power':'Brake in '+Math.round(left-c.speed*c.speed/12)+' m';
  bar.firstChild.textContent=goal.name+' · '+Math.round(c.speed*2.237)+' mph · '+Math.round(left)+' m · '+(c.emergency?'Auto brake · ':'')+hint;
  if(c.doors)c.emergency=false;
  bar.children[4].disabled=!c.ready;
  for(let i=1;i<=3;i++)bar.children[i].classList.toggle('engaged',(dir||c.power)===2-i);
 }
 function alight(skip=false){
  const a=trip.l.stops[skip?trip.end:trip.index];
  if(job?.type===4&&trip.index===trip.end&&!skip)endJob(true);
  rail.exit();trip=null;hideCity(false);ctx.arrive(stations.find(s=>s.x===a.x&&s.z===a.z));
  if(!job&&a.name==='JFK Terminal 4'&&(!target||distance(target)<8)){
   target=doors.find(d=>d.name===a.name);
   if(target)say('Follow the marker to Terminal 4 · E to enter');
  }
 }
 function special(dt,t,dir,strafe,turn,deathAge,deathHeading){
  heists.checkOrderMessage();
  if(trip){
   rail.ambient(t,p);
   if(trip.cab){driveTrain(dt,dir);if(!trip)return true}
   const r=rail.ride(dt,camera,renderer);p.x=r.x;p.z=r.z;
   if(trip.cab)return true;
   bar.firstChild.textContent=trip.l.name+' · '+r.next+' '+Math.round(100*r.progress)+'%';
   if(r.done)alight();return true;
  }
  if(!inside)return false;
  const policeNote=pursuit.updateIndoorSearch(dt,t);
  if(deathAge!==null&&room){
   cross.hidden=fire.hidden=reload.hidden=true;
   room.render(camera,renderer,t,dt,0,0,0,0,0,false,null,models[0],p.crouch,deathAge,deathHeading);
   return true;
  }
  if(bayUnload){
   cross.hidden=fire.hidden=reload.hidden=true;
   towStep(dt);
   if(bayUnload){room.renderDelivery(camera,renderer,t,dt,tow.truck,bayUnload.pose);return true}
   if(!inside)return false;
  }
  if(shopDriving){
   cross.hidden=fire.hidden=reload.hidden=true;
   if(room.driveOut(camera,renderer,t,dt,dir))leave();
   return true;
  }
  projectiles(dt,t);
  heists.tick();heists.tickLock(dt);
  const picking=heists.picking;
  const armed=indoorGunDrawn()&&!room.exiting;
  const ready=armed&&!menu&&!p.paused&&!picking&&!heists.grabbed&&!wheel.active&&!registerGrab;
  fire.hidden=reload.hidden=!ready;
  cross.hidden=!ready||!!loading;
  const label='Fire · '+controls.name('KeyG');
  if(fire.textContent!==label)fire.textContent=label;
  if(ready)stepReload(dt);
  if(heists.indoors){
   room.render(camera,renderer,t,dt,heists.grabbed||picking?0:dir,heists.grabbed||picking?0:strafe,picking?0:turn,picking?0:dragX,picking?0:dragY,ctx.down('ShiftLeft','ShiftRight'),armed?(heists.weapon||indoorAimPose):null,models[0],p.crouch);
   dragX=dragY=0;
   indoorClerkThreat(t,ready);stepIndoorFire(t,ready);heists.updateRoom(dt);return true;
  }
  if(jail>0){jail=Math.max(0,jail-dt);bar.firstChild.textContent='In custody · '+Math.ceil(jail)+'s';if(!jail){leave();say('Released from custody')} }
  if(policeNote)bar.firstChild.textContent=policeNote;
  const locked=picking||registerGrab;
  const crossed=room.render(camera,renderer,t,dt,locked?0:dir,locked?0:strafe,locked?0:turn,locked?0:dragX,locked?0:dragY,
   ctx.down('ShiftLeft','ShiftRight'),armed?indoorAimPose:null,models[0],p.crouch,null,undefined,registerGrab);
  finishRegisterGrab(dt);
  if(crossed?.floor!==undefined){if(!jail)rideTo(crossed.floor);return true}
  if(crossed&&!jail){leave(true);return true}
  stepIndoorFire(t,ready);
  indoorClerkThreat(t,ready);
  heists.aimAtCashier(dt,ready);
  liftButtons();
  const register=nearbyIndoorRegister(),robButton=bar.querySelector('.storeRegister');
  const cash=register&&(data.indoorRegisterRestock?.[registerKey(register)]||0)<=Date.now()?registerCash(register):0;
  if(register)register.setEmpty(!cash);
  if(robButton){
   robButton.hidden=!cash||!!registerGrab;
   const label='Rob register · '+money(cash);
   if(cash&&robButton.textContent!==label)robButton.textContent=label;
  }
  if(registerGrab){
   bar.firstChild.textContent='Grabbing register cash…';
  }else if(cash){
   bar.firstChild.textContent=controls.name('KeyE')+' · Rob register';
  }else if(room&&!jail&&!p.wanted&&!policeNote){
   const level=inside.kind==='Mall'?'L'+(room.level+1)+' · ':floor?'Floor '+floor+' · ':'';
   const label=shopVisit&&!needsRepair()?controls.name('KeyE')+' · Get in car':room.nearExit()&&Math.cos(room.location.yaw)<-.32?
    (room.exiting?'Walk outside':controls.name('KeyE')+' · Open exit'):(innerWidth>760?inside.name+' · ':'')+level+room.here().name;
   const car=room.lift;
   const shopping=nearGunCounter(),retail=nearRetailCounter()&&!indoorGunDrawn();
   const coin=bar.querySelector('.storeCoin');
   if(coin)heists.updateCoinButton(coin);
   const checkout=bar.querySelector('.storeCheckout');
   if(checkout)checkout.hidden=!retail||picking;
   if(inside.kind==='Arms'&&bar.children[2]){
    const label=shopping?'Shop':'Services';
    if(bar.children[2].textContent!==label)bar.children[2].textContent=label;
   }
   const text=shopping?controls.name('KeyE')+' · Shop guns & ammo':car?.busy?'Elevator · '+(car.floor?'Floor '+car.floor:'Ground floor'):room.aboard()?controls.name('KeyE')+' · Up · Q · Down':label;
   const action=heists.roomAction(),doorButton=bar.querySelector('.storeDoorAction');
   if(doorButton){
    doorButton.hidden=!action||picking;
    if(action&&doorButton.textContent!==action[0])doorButton.textContent=action[0];
   }
   const prompt=action&&!picking?controls.name('KeyE')+' · '+action[0]:retail?controls.name('KeyE')+' · Checkout':text;
   if(bar.firstChild.textContent!==prompt)bar.firstChild.textContent=prompt;
  }
  dragX=dragY=0;return true;
 }
 function liftStep(by){
  const car=room.lift;if(!room.aboard()||car.busy||jail||p.wanted)return;
  if(!car.call(by))say(by>car.floor?'Top floor':'Already on the ground floor');
 }
 // Floor buttons appear while you stand in the car.
 function liftButtons(){
  const show=!!room?.lift&&room.aboard()&&!room.lift.busy&&!p.wanted,old=bar.querySelector('.liftKeys');
  if(!show){old?.remove();return}
  if(old)return;
  const keys=document.createElement('span');keys.className='liftKeys';bar.append(keys);
  const car=()=>room.lift;
  for(const [name,to] of [['▲ Up',()=>car().floor+1],['▼ Down',()=>car().floor-1],['Top '+room.lift.top,()=>car().top],['Lobby',()=>0]])btn(keys,name,()=>liftStep(to()));
 }
 function nearby(){
  if(p.mode!==0||p.roofWalk||!p.grounded||heists.active)return;
  if(target?.shiftName&&atWork(target.site)){
   const {shiftName,site}=target;
   return ['Clock in · '+shiftName,()=>clockIn(shiftName,site)];
  }
  if(job?.control?.nearCar())return ['Enter '+p.workName,job.control.enterCar];
  if(job?.stage===0&&job.type!==4){
   if(job.launch&&atWork(job.site))return ['Board '+p.workName,()=>job.control.choose()];
   return;
  }
  if(!realNY){
   if(job?.type===4&&atWork(job.site))return ['Take controls',()=>job.control.choose()];
   const a=nearest(stations);
   if(a&&Math.hypot(p.x-a.x-10,p.z-a.z-8)<10||a&&distance(a)<13)return ['Trains · '+a.name,()=>tickets(a)];
  }
  return portals.action(p);
 }
 // Keep the original item numbers stable so older saves retain their ammo.
 const gearList=[
  ['Unarmed',0,0,0,0],['Bat',90,0,.56,2.4],['Pistol',480,12,.29,70],['Revolver',790,6,.51,90],
  ['SMG',1450,30,.09,65],['Rifle',2500,30,.15,145],['Shotgun',1650,6,.7,33],['Sniper',3800,5,1,255],['Grenade',220,1,1,28],
  ['Dual pistols',1250,24,.135,68],['Burst carbine',2850,27,.09,125],['LMG',3950,80,.105,115]
 ];
 const firearms=[2,3,9,4,5,10,6,7,11];
 const officerDamage=[0,25,24,42,16,28,48,70,70,19,21,26];
 const descriptions=['Holster','Melee','Sidearm','Six shots','Rapid fire','Automatic','Close range','Zoom with C','Throwable','Alternating','Three-round burst','Heavy automatic'];
 const owns=i=>!i||has(gearList[i][0]);
 const carried=()=>firearms.filter(owns);
 for(const profile of profiles){
  if(profile.sandbox&&!profile.individualGunOwnership){
   // Older Free Mode saves granted every gun, so only equipped and last-used guns identify a loadout.
   const used=[profile.gear,profile.lastGun];
   const automatic=firearms.filter(i=>!used.includes(i)).map(i=>gearList[i][0]);
   profile.assets=profile.assets.filter(name=>!automatic.includes(name));
   profile.individualGunOwnership=true;
  }
  for(const i of [...firearms,1,8]){
   const [name,,cap]=gearList[i];
   if(profile.sandbox&&!firearms.includes(i)&&!profile.assets.includes(name))profile.assets.push(name);
   if(profile.assets.includes(name)){profile.mag[i]??=cap;profile.reserve[i]??=cap*3}
  }
  if(!gearList[profile.gear]||profile.gear&&!profile.assets.includes(gearList[profile.gear][0]))profile.gear=0;
 }
 let outfitKey='',held=false,queued=false,nextShot=0,loading=0,burst=0,leftShot=false;
 let motion=null;
 const smooth=T.MathUtils.smoothstep;
 function animateGear(i){
  if(motion||i===data.gear||!owns(i))return;
  loading=burst=0;held=queued=false;
  if(data.gear)motion={kind:'lower',left:.26,duration:.26,next:i};
  else drawGear(i);
 }
 function drawGear(i){
  selectGear(i);
  if(i)motion={kind:'draw',left:.34,duration:.34};
 }
 function stepGear(dt,available){
  if(!available){burst=loading=0;motion=null;queued=held=false}
  if(motion){
   motion.left-=dt;
   if(motion.left<=0){
    const done=motion;motion=null;
    if(done.kind==='lower')drawGear(done.next);
   }
  }
  const state=models[0].userData;
  state.lower=motion?smooth(motion.kind==='lower'?1-motion.left/motion.duration:motion.left/motion.duration,0,1):0;
  const f=loading?1-loading/reloadDuration():0;
  state.loadPose=smooth(f,0,.23)*(1-smooth(f,.75,1));
  state.reach=smooth(f,.12,.29)*(1-smooth(f,.71,.91));
 }
 const mounts=[],weapons=[],viewRig=new T.Group();
 const sleeveShape=new T.CylinderGeometry(.048,.079,1,12);
 const sleeveFinish=new T.MeshStandardMaterial({color:0x283b53,roughness:.85,envMapIntensity:.28});
 const axisY=new T.Vector3(0,1,0),wrist=new T.Vector3(),directionToWrist=new T.Vector3();
 function sleeve(){
  const mesh=new T.Mesh(sleeveShape,sleeveFinish);viewRig.add(mesh);mounts.push(mesh);
  return mesh;
 }
 function positionSleeve(mesh,item,hand,side){
  mesh.visible=hand.visible;
  if(!mesh.visible)return;
  wrist.copy(hand.position).applyQuaternion(item.quaternion).add(item.position);
  directionToWrist.set(.35*side,-.55,-.13);
  mesh.position.lerpVectors(directionToWrist,wrist,.5);
  directionToWrist.subVectors(wrist,directionToWrist);
  mesh.scale.y=directionToWrist.length();
  mesh.quaternion.setFromUnitVectors(axisY,directionToWrist.normalize());
 }
 scene.add(viewRig);viewRig.visible=false;
 const sparks=new T.MeshBasicMaterial({color:0xffc35a});
 const flareGeometry=new T.OctahedronGeometry(.056);

 function weaponAt(socket,i,side,firstPerson){
  const item=carriedModel(i);socket.add(item);mounts.push(item);
  const flash=new T.Mesh(flareGeometry,sparks);flash.visible=false;
  flash.scale.set(1,1,2);flash.position.set(0,.069,-item.userData.muzzle-.07);item.add(flash);
  let glove;
  if(firstPerson){
   glove=gloveModel(side);
   glove.position.set(.028*side,-.058,.065);glove.rotation.x=.39;item.add(glove);
  }
  const feed=item.getObjectByName('Feed');
  let support;
  if(firstPerson&&feed&&i!==9){
   support=gloveModel(-side);item.add(support);
  }
  weapons.push({item,flash,side,firstPerson,feed,support,glove,arm:glove&&sleeve(),other:support&&sleeve(),fired:-Infinity});
 }
 function poseWeapons(foot,t){
  viewRig.visible=!!(foot&&p.close&&data.gear&&(!p.scope||loading||motion));
  if(!foot)return;
  if(data.gear){
   const direction=sight.ray(camera);
   const yaw=Math.atan2(direction.x,-direction.z)-p.yaw;
   models[0].userData.aimPitch=-Math.asin(clamp(direction.y,-1,1));
   const aimYaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
   models[0].userData.aimYaw=p.skate?aimYaw:clamp(aimYaw,-1.15,1.15);
  }else models[0].userData.aimYaw=0;
  if(viewRig.visible){
   viewRig.position.copy(camera.position);viewRig.quaternion.copy(camera.quaternion);
   viewRig.translateY(.007*Math.sin(t*10)*Math.min(Math.abs(p.speed)/4,1));
  }
  for(const w of weapons){
   const {item,side,firstPerson}=w,age=t-w.fired;
   if(data.gear===8)item.visible=t<throwAt+.26||!!data.mag[8];
   const i=data.gear,recoil=sight.travel(i,age);
   const {lower,loadPose,reach}=models[0].userData;
   const phase=loading?1-loading/reloadDuration():0;
   const cycle=i===9?clamp(phase*2-(side<0?1:0),0,1):phase;
   const out=smooth(cycle,.2,.45)*(1-smooth(cycle,.51,.72));
   const seat=smooth(cycle,.72,.79)*(1-smooth(cycle,.79,.89));
   w.flash.visible=age<.052&&!motion&&!loading;
   item.rotation.set(.11*recoil+.2*loadPose-.08*seat-.88*lower+(firstPerson?.077:0),
     side*(.58*loadPose+.14*lower),side*(-.66*loadPose-.27*lower),'YXZ');
   if(w.feed){
    const mag=i!==3&&i!==6;
    w.feed.position.set(i===3?-.073*out:0,mag?-.18*out:0,i===6?.115*seat:mag?.034*out:0);
    if(w.support){
     w.support.visible=reach>0;
     w.support.position.set(-.04-.22*(1-reach),-.11-.17*out-.19*(1-reach),i===3?-.03:i===6?-.29+.12*seat:i===2?.02:-.09);
    }
   }
   if(firstPerson){
    const x=Math.min(.245,camera.aspect*.225)*side;
    item.position.set(x*(1-.5*loadPose)+side*.08*lower,-.242+.19*loadPose-.31*lower,-.52+.029*recoil-.12*loadPose);
    if(i===8){const lift=models[0].userData.throwPose||0;item.position.y+=lift*.37;item.position.z+=lift*.17}
    item.rotation.y+=x*.44;
    positionSleeve(w.arm,item,w.glove,side);
    if(w.other)positionSleeve(w.other,item,w.support,-1);
   }
  }
 }
 // The side window facing the reticle supplies a single firing point.
 const windowRig=new T.Group(),windowArm=new T.Mesh(sleeveShape,sleeveFinish);
 const windowHand=gloveModel(-1),windowFlash=new T.Mesh(flareGeometry,sparks);
 const windowStart=new T.Vector3(),elbow=new T.Vector3(),windowRay=new T.Vector3(),barrelAxis=new T.Vector3(0,0,-1);
 let windowGun=null,windowShot=-Infinity,windowSide=-1,windowRound=null;
 const tracer=new T.Mesh(new T.BoxGeometry(.016,.016,1),new T.MeshBasicMaterial({color:0xffd389,transparent:true,opacity:.8,depthWrite:false}));
 tracer.visible=false;windowRig.add(tracer);
 windowRig.name='Window weapon';windowRig.visible=false;
 windowHand.name='Window weapon hand';
 windowRig.add(windowArm,windowHand);scene.add(windowRig);
 windowHand.scale.setScalar(1.08);
 windowFlash.scale.set(1.6,1.6,3);
 function poseWindow(active,t){
  windowRig.visible=!!(active&&windowGun);
  if(!windowRig.visible)return;
  const car=models[1],lateral=Math.sin(p.orbit);
  if(Math.abs(lateral)>.075)windowSide=Math.sign(lateral);
  p.windowSide=windowSide;
  const lower=Math.max(models[0].userData.lower,models[0].userData.loadPose);
  const kick=sight.travel(data.gear,t-windowShot);
  const height=p.workRig==='bus'?1.92:p.workRig?1.49:1.075;
  car.localToWorld(elbow.set(windowSide*.78,height-.11,-.16));
  car.localToWorld(windowStart.set(windowSide*(1.26-.38*lower),height+.04-.08*lower,-.29));
  windowHand.position.copy(windowStart);
  windowArm.position.lerpVectors(elbow,windowStart,.5);
  elbow.sub(windowStart);windowArm.scale.y=elbow.length();
  windowArm.quaternion.setFromUnitVectors(axisY,elbow.normalize());
  windowGun.position.copy(windowStart);windowGun.position.y+=.053;
  sight.ray(camera,windowRay);
  windowGun.quaternion.setFromUnitVectors(barrelAxis,windowRay);
  windowGun.rotateX(.113*kick+.65*lower);
  windowFlash.visible=t-windowShot<.075;
  tracer.visible=false;
 }
 function equip(){
  if(windowGun)windowGun.removeFromParent();
  windowGun=null;windowRound=null;windowShot=-Infinity;windowRig.visible=false;
  if(firearms.includes(data.gear)){
   windowGun=carriedModel(data.gear);windowRig.add(windowGun);
   windowGun.add(windowFlash);windowFlash.position.set(0,.069,-windowGun.userData.muzzle-.08);
  }
  p.turbo=has('Turbo');p.fit=data.fit;p.sport=has('Sport tires');p.armor=has('Reinforced chassis');
  // Detach shared meshes before disposing an old character's geometry.
  for(const item of mounts)item.removeFromParent();
  mounts.length=weapons.length=0;viewRig.visible=false;
  p.appearance={outfit:job?.name||data.outfit,hair:data.hair,watch:has('Watch')};
  const key=[data.outfit,data.hair,has('Watch'),job?.name].join('/');
  if(key!==outfitKey){
   outfitKey=key;const old=models[0];scene.remove(old);models[0]=createWalker(data.outfit,data.hair,has('Watch'),job&&employers[job.name]);scene.add(models[0]);models[0].visible=p.mode===0;
   old.traverse(o=>{o.geometry?.dispose();if(o.userData.patch){o.material.map.dispose();o.material.dispose()}});
  }
  const avatar=models[0],{hands,chest,hips}=avatar.sockets,i=data.gear;
  p.weaponDrawn=!!i;avatar.userData.armed=!!i;avatar.userData.dual=i===9;avatar.userData.longGun=[4,5,6,7,10,11].includes(i);
  if(i)for(const side of i===9?[1,-1]:[1]){
   weaponAt(hands[side>0?1:0],i,side,false);weaponAt(viewRig,i,side,true);
  }
  const spare=ids=>!job&&[data.lastGun,...ids].find(n=>ids.includes(n)&&n!==i&&owns(n));
  const long=spare([5,10,6,7,11,4]),small=spare([2,3,9]);
  if(long){
   const sling=carriedModel(long);chest.add(sling);mounts.push(sling);
   sling.position.set(-.062,.18,.343);sling.rotation.set(Math.PI/2,0,-.56,'ZXY');
  }
  if(small){
   const belt=carriedModel(small);hips.add(belt);mounts.push(belt);
   belt.position.set(.209,.017,.029);belt.rotation.x=-1.4;belt.scale.setScalar(.82);
  }
  updateStrip();
 }
 function selectGear(i){
  if(i==null||!owns(i))return;
  motion=null;
  if(firearms.includes(data.gear))data.lastGun=data.gear;
  if(p.mode===1&&firearms.includes(i))ctx.notify(gearList[i][0]+' equipped');
  data.gear=i;loading=burst=0;held=queued=leftShot=false;
  equip();save();
 }
 function swap(step=1){
  if(p.mode===2||p.ride||p.paused||p.crashed||!p.health||inside||trip)return;
  const list=carried(),at=list.indexOf(data.gear);
  if(step===0&&data.gear){animateGear(0);return}
  if(!list.length){open('Gear');return}
  const last=list.includes(data.lastGun)?data.lastGun:list[0];
  const i=step===0||at<0?last:list[(at+step+list.length)%list.length];
  if(i!==data.gear)animateGear(i);
  else if(loading)loading=0;
  else say('Open Gear to add another gun');
 }
 // Side profiles use the same silhouettes in Gear and the quick selector.
 const icons=[
  'M17 23V10h4v8h2V4h4v13h2V2h4v15h2V5h4v13h2v-8h4v14l-6 7H25Z',
  'M9 26L48 4q7-3 9 4t-4 8L11 29Z',
  'M12 6h39v9H32l-3 6h-7l-1 8H10l5-14h-3ZM23 15v4h5l1-4Z',
  'M7 8h10V5h11v3h29v6H30v4h-8l-5 11H6l6-14H7Z',
  'M4 9h42v3h12v4H35l-1 12h-7l-1-12h-6l-4 9h-6l2-10H4Z',
  'M1 10h17V7h16v3h16v2h13v3H32l4 11-7 2-5-12h-4l-3 9h-6l3-10L1 20Z',
  'M1 12h19l2-2h41v4H47v4H29v-3h-8l-7 5-2-3-11 6Z',
  'M1 12h18V9H14V4h21v5h-6v3h34v3H30v6h-7v-5h-4l-5 8H9l4-8-12 5Z',
  'M25 7h11v4q13 13-1 19H24q-10-10 1-19ZM25 2h13l8 9-3 2-7-7H25Z',
  'M4 3h31v7H16l-4 12H4l4-12H4ZM25 13h34v7H37l-4 11h-8l4-11h-4Z',
  'M2 10h15V6h13v4h19v2h12v4H36l2 10h-7l-4-10h-5l-3 8h-6l2-9-13 4Z',
  'M1 10h17V7h24v3h10v2h11v4H40v11H24V16h-4l-3 8h-6l3-9-13 5Z'
 ];
 const silhouette=i=>'<svg viewBox="0 0 64 32" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" stroke="none" d="'+icons[i]+'"/></svg>';
 const wheel=weaponWheel({
  items:gearList,icon:silhouette,
  inspect(i){
   const owned=owns(i),blocked=i&&(p.mode===1||inside)&&!firearms.includes(i);
   const cap=gearList[i][2],count=cap?(data.mag[i]??0)+' / '+(data.reserve[i]??0):descriptions[i];
   return {owned,allowed:owned&&!blocked,category:descriptions[i],
    count:blocked?'On foot':count,
    info:blocked?'On foot only':cap?count:i?'Close range':'Empty hands',
    hint:blocked?'Unavailable':'Release '+controls.name('KeyQ')+' to equip'};
  },
  commit(i){
   if(p.paused||p.crashed||!p.health||p.changingSeat||p.ride||p.mode===2||tow)return;
   if(inside){selectGear(i);return}
   if(motion?.next===i||!motion&&i===data.gear)return;
   motion=null;animateGear(i);
  }
 });
 function choose(){
  held=queued=false;burst=0;ctx.keys.delete('KeyG');
  wheel.show(motion?.next??data.gear);
 }
 wheel.bindTouch(gear,choose,()=>!gear.hidden&&!p.paused&&!p.callingTow&&!wheel.active&&document.hasFocus());
 const slot=btn(ammo,'',()=>open('Gear')),swapBtn=btn(ammo,'',()=>swap()),stowBtn=btn(ammo,'',()=>swap(0));
 slot.className='heldGear';slot.title='Open Gear';
 swapBtn.innerHTML='Swap <kbd>T</kbd>';swapBtn.title='Next gun (T)';stowBtn.title='Holster or draw (Z)';
 let ammoCount;
 function updateStrip(){
  const i=data.gear,n=carried().length;
  slot.innerHTML=silhouette(i)+'<span>'+gearList[i][0]+'<small></small></span>';
  ammoCount=slot.querySelector('small');swapBtn.hidden=n<2;
  stowBtn.innerHTML=(i?'Holster':'Draw')+' <kbd>Z</kbd>';
  stowBtn.hidden=!i&&!n;controls.syncHints();
 }
 function buyWeapon(i){
  const [name,price,cap]=gearList[i];
  if(owns(i)||!buy(name,price))return false;
  data.mag[i]??=cap;data.reserve[i]??=cap*3;save();
  return true;
 }
 const ammoPrice=i=>i===8?300:75;
 function buyAmmo(i){
  const cap=gearList[i][2],cost=ammoPrice(i);
  if(!cap||!owns(i)||!pay(cost,'Ammunition'))return false;
  data.reserve[i]=(data.reserve[i]??0)+cap*3;save();
  return true;
 }
 function gunShopMenu(){
  if(!nearGunCounter())return note('Walk to the gun counter to shop.');
  for(const i of firearms){
   const [name,price,cap]=gearList[i];
   if(!owns(i)){
    row(name,descriptions[i],'Buy · '+fee(price),()=>{
     if(nearGunCounter()&&buyWeapon(i))refresh(name+' added to your gear');
    }).dataset.shopWeapon=i;
   }else{
    row(name+' ammo',cap*3+' rounds · '+(data.reserve[i]??0)+' in reserve','Buy · '+fee(ammoPrice(i)),()=>{
     if(nearGunCounter()&&buyAmmo(i))refresh('Ammo added');
    }).dataset.shopAmmo=i;
   }
  }
  row('Back to shop','Close the counter menu','Done',close);
 }
 function gearMenu(){
  if(p.mode===1)note('Only firearms can be used from a car. Holster to access vehicle service.');
  if(room?.store)note('Select a firearm, close Gear and press ' + controls.name('KeyZ') + ' or tap Draw gun to aim.');
  note(p.lifeMode?'Carry every gun you buy. Select a price to buy and equip.':'Select Free to add a gun to your pack and equip it.');
  const wheel=document.createElement('div');wheel.className='wheel';page.append(wheel);
  for(const i of [...firearms,1,0,8]){
   const [name,price,cap]=gearList[i],owned=owns(i);
   const b=btn(wheel,'',()=>{
    if(!owned&&!buyWeapon(i))return;
    motion=null;animateGear(i);refresh(i?name+' · '+descriptions[i]:'Unarmed');
   });
   b.dataset.gear=i;b.setAttribute('aria-pressed',String(i===(motion?.next??data.gear)));
   b.classList.toggle('chosen',i===(motion?.next??data.gear));
   const info=owned?cap?data.mag[i]+' / '+data.reserve[i]:i?'Equip':'Holster':fee(price);
   b.innerHTML=silhouette(i)+'<strong>'+name+'</strong><small>'+info+'</small>';
   b.title=descriptions[i];b.setAttribute('aria-label',name+' · '+descriptions[i]+' · '+info);
  }
  const selected=motion?.next??data.gear,[name,,cap]=gearList[selected],cost=ammoPrice(selected);
  if(cap)row(name+' ammo',cap*3+' rounds',fee(cost),()=>{if(buyAmmo(selected))refresh()});
  row('Back to game',controls.name('KeyT')+' swaps guns · '+controls.name('KeyZ')+' holsters or draws · '+controls.name('KeyG')+' fires · '+controls.name('KeyR')+' reloads','Done',close);
 }
 const reloadDuration=()=>data.gear===11?2.2:1.2;
 function reloadNow(){
  const i=data.gear;
  if(!motion&&!loading&&data.reserve[i]&&data.mag[i]<gearList[i][2]){loading=reloadDuration();burst=0}
 }
 function stepReload(dt){
  const i=data.gear;
  if(loading>0&&(loading=Math.max(0,loading-dt))===0){
   const n=Math.min(data.reserve[i],gearList[i][2]-data.mag[i]);data.mag[i]+=n;data.reserve[i]-=n;save();wheel.refresh(i);
  }
 }
 const clerkDialogue={
  threat:["Okay! Please, don't shoot.", "Easy! I've got my hands up."],
  hit:["I'm hit! Please stop!", "Help! Somebody call for help!"],
  down:["Ah!", "Oh!"]
 };
 function clerkLine(clerk,event){
  const take=clerk.voiceTake??=Math.floor(Math.random()*2);
  sound.clerkLine(event,take);
  ctx.notify('Clerk · '+clerkDialogue[event][take]);
 }
 let threatenedClerk=null;
 function setClerkThreat(clerk,street=false){
  if((threatenedClerk?.clerk??null)===clerk)return;
  if(threatenedClerk){
   threatenedClerk.state.threatened=false;
   if(!threatenedClerk.street&&heists.run?.phase!=='collect')threatenedClerk.state.surrender=false;
   if(threatenedClerk.street)threatenedClerk.state.animate(clerkThreatTime,0);
  }
  threatenedClerk=clerk?{clerk,state:street?clerk:clerk.userData,street}:null;
  if(threatenedClerk){
   const {state}=threatenedClerk;
   state.threatened=true;
   if(street)state.animate(clerkThreatTime,0);
   else state.surrender=true;
   if(clerkThreatTime>=(state.nextPlea??0)){
    state.nextPlea=clerkThreatTime+4;
    clerkLine(state,'threat');
   }
  }
 }
 let clerkThreatTime=0;
 function indoorClerkThreat(t,ready){
  clerkThreatTime=t;
  const target=ready&&(!heists.indoors||heists.run.phase==='approach')?room.aimTarget(camera,12):null;
  setClerkThreat(target?.userData.storeClerk?target:null);
 }
 function reportClerkHit(down,entrance,id){
  if(down)p.reportMurder();
  else p.reportCrime(18,false,null,false,0,pursuit.citations.shooting);
  if(p.police)pursuit.reportStoreRobbery(down?2:1,id,false,true,entrance);
 }
 function stepIndoorFire(t,ready){
  if(ready&&!loading&&t>=nextShot&&(queued||held||ctx.down('KeyG'))){
   const i=data.gear;
   if(!data.mag[i]){
    reloadNow();
    if(!loading)say('Out of ammo · Phone → Gear');
    nextShot=t+.5;
   }else{
    const [,,,rate,range]=gearList[i];
    nextShot=t+rate;
    data.mag[i]--;save();
    ctx.worldGunshot(p,.65,i);multiplayer.fireSound(i);
    const impact=room.shotImpact(camera,range,t,officerDamage[i],heists.run?.store?.response);
    if(impact?.person){
     if(impact.person.userData.storeClerk){
      clerkLine(impact.person.userData,impact.down?'down':'hit');
      heists.hitCashier(impact);
      reportClerkHit(impact.down,inside,'clerk:'+inside.name);
     }else if(impact.down)p.reportMurder();
     else p.reportCrime(18,false,null,false,0,pursuit.citations.shooting);
     confirmHit(t);
    }else if(impact)ctx.worldBulletImpact(impact.point,'wall',officerDamage[i]);
    const hand=i===9&&leftShot?-1:1;
    for(const weapon of weapons){
     weapon.flash.visible=!weapon.firstPerson&&weapon.side===hand;
     if(weapon.side===hand)weapon.fired=t;
    }
    if(i===9)leftShot=!leftShot;
   }
  }
  for(const weapon of weapons)if(!ready||t-weapon.fired>.052)weapon.flash.visible=false;
  queued=false;
 }
 // A thrown grenade belongs to the world until its fuse expires.
 const grenades=[],rounds=[],grenadePool=[];
 let throwAt=-Infinity,hitUntil=0;
 function confirmHit(t){
  hitUntil=t+.16;cross.dataset.hit='1';
 }
 function strike(o,v,dir,power,t,explosion=false){
  const {x,z,ped}=o,height=(v.y-o.y)/(ped.sz||1);
  const low=height<.73,high=height>1.48;
  const force=explosion?6:clamp(power*.048,.64,3.25);
  const shot=power>0;
  if(ped.gang){ped.hit(explosion?200:power);confirmHit(t);return}
  const lateral=Math.abs((x-v.x)*dir.z-(z-v.z)*dir.x);
  if(shot&&!explosion&&power<32&&(low||lateral>.23)&&!(ped.woundedUntil>t)){
   // A graze breaks stride without using the downed pose or scheduling EMS.
   ped.woundedUntil=t+7;
   ped.panic={start:t,until:t+5,run:true,x,z,fromX:x-dir.x,fromZ:z-dir.z,limp:low,flinch:true};
   p.reportCrime(18,false,null,false,0,pursuit.citations.shooting);confirmHit(t);return;
  }
  ped.panic=null;
  ped.impact={time:t,x,z,vx:dir.x*force,vz:dir.z*force,up:explosion?3:shot?low?.2:high?.85:.52:0,
   shot,low,duration:low?.36:high?.42:.66-force*.048,down:shot,fatal:shot};
  if(shot){
   life.medical.report(ped);
   p.reportMurder();
  }else p.reportCrime(25,false,null,false,0,pursuit.citations.assault);
  confirmHit(t);
 }
 life.hitPedestrian=(point,t,dir,power)=>{
  const person=life.footTargets.find(({x,y,z,ped})=>!ped.impact&&
   (x-point.x)**2+(z-point.z)**2<(.34*(ped.sz||1))**2&&point.y>=y&&point.y<=y+1.86*(ped.sz||1));
  if(!person)return false;
  strike(person,point,dir,power,t);
  return true;
 };
 function throwGrenade(t,dir){
  const model=grenadePool.pop()||carriedModel(8);
  model.name='Thrown grenade';model.visible=false;model.scale.setScalar(1.42);scene.add(model);
  throwAt=t;
  const origin=new T.Vector3(p.x,p.y+1.57-(p.eyeDrop||0),p.z);
  const velocity=dir.clone().multiplyScalar(16);
  velocity.y+=6.9;velocity.x+=p.vx*.38;velocity.z+=p.vz*.38;
  grenades.push({model,origin,velocity,release:t+.26,fuse:t+2.95});
 }
 function detonate(v,t){
  fx.blast(v.x,v.y,v.z);sound.blast();heists.truck.blast(v);
  const dir=new T.Vector3();
  function exposed(target){
   dir.subVectors(target,v);const d=dir.length();
   if(d>7.5)return false;
   dir.normalize();
   for(let a=.24;a<d-.2;a+=.32)if(city.obstacle(v.x+dir.x*a,v.z+dir.z*a,.04)>v.y+dir.y*a)return false;
   return true;
  }
  if(!inside&&exposed(new T.Vector3(p.x,p.y+.85,p.z)))ctx.hurt(Math.ceil(92*(1-v.distanceTo(p)/8)),v);
  for(const o of life.footTargets){
   const pt=new T.Vector3(o.x,o.y+.85,o.z);
   if(exposed(pt))strike(o,pt,dir,80,t,true);
  }
  for(const row of life.targets.values())for(const o of row)if(exposed(o))life.missileHit(o,t,true);
  for(const label of ['City paramedic','City ambulance']){
   const actor=scene.getObjectByName(label);
   if(!actor?.visible)continue;
   const pt=actor.position.clone();pt.y+=1;
   if(exposed(pt))life.medical.hit(pt,t,true,false);
  }
  if(p.parkedVehicle?.fuelLeak&&v.distanceTo(p.parkedVehicle)<8.5){
   vehicleDamage.ignite(p.parkedVehicle,t,.55);
  }
  for(const car of life.nearby)if(car.model?.visible&&exposed(car))pursuit.missileHit(car.model.position,t,true);
  repairs.missile(v,new T.Vector3(0,-1,0),t);ctx.streetIncident(v,'blast',1,false);
 }
 function parkedHit(v,t,power=0,dir=null){
  const a=p.parkedVehicle;
  if(!a||p.mode!==0||p.changingSeat)return false;
  const dx=v.x-a.x,dz=v.z-a.z,c=Math.cos(a.yaw),s=Math.sin(a.yaw);
  const x=dx*c+dz*s,z=dz*c-dx*s,h=v.y-a.y;
  if(Math.abs(x)>1.08||Math.abs(z)>2.4||h<.04||h>(Math.abs(z)<1.32?1.48:.88))return false;
  if(!power)return true;
  const tire=Math.abs(x)>.62&&Math.hypot(Math.abs(z)-1.43,h-.34)<.46;
  const glass=h>.92&&!tire,engine=z< -1.25&&h>.28&&!tire&&!glass;
  const radiator=engine&&z< -1.55;
  const fuel=!tire&&!glass&&!engine&&Math.abs(x)>.7&&z>1.0&&z<1.9&&h>.42&&h<.88;
  if(tire){
   a.tireMask=(a.flatTires?a.tireMask||15:0)|((x<0?1:2)<<(z<0?0:2));
   a.flatTires=true;
  }
  if(radiator)a.radiatorLeak=true;
  const strength=power*(tire?.0005:fuel?.014:engine?.0065:glass?.0009:.002);
  if(engine||fuel){
   const old=a.crashDamage||{engine:0,fl:0,fr:0,rl:0,rr:0};
   a.crashDamage={...old,engine:Math.min(1,old.engine+power*(fuel?.018:.014))};
  }
  a.damage=Math.min(1,(a.damage||0)+strength);
  a.disabled=a.damage>=1||a.crashDamage?.engine>=1;
  if(a.disabled)a.damage=1;
  if(fuel){
   if(a.fuelLeak)vehicleDamage.ignite(a,t,.6);
   else a.fuelLeak=true;
   fx.spark(v.x,v.y,v.z,0,1.2,0,.85);
   fx.engineSmoke(v.x,v.y+.1,v.z,0,0,a.heat?.fireAt!=null?'fire':'smoke',Math.min(1,.55+(a.damage||0)*.45));
  }else if(engine){
   if(a.crashDamage?.engine>=1&&a.fuelLeak)vehicleDamage.ignite(a,t,1.8);
   const stage=a.heat?.fireAt!=null?'fire':a.radiatorLeak?'steam':'smoke';
   fx.engineSmoke(v.x,v.y+.12,v.z,0,0,stage,Math.min(1,.3+(a.crashDamage?.engine||0)*.7));
  }
  const mark=dir&&!glass&&!tire?[h,dir.x*c+dir.z*s,dir.y,dir.z*c-dir.x*s]:null;
  models[1].userData.damageHit(x,z,tire||glass?0:strength,glass?Math.min(.83,power*.028):0,mark);
  models[1].userData.update(t,.04,0,0,a);
  rememberCar(a);confirmHit(t);
  return tire?'rubber':glass?'glass':'metal';
 }
 function roundPoint(round,distance,point){
  point.copy(round.start).addScaledVector(round.dir,distance);
  point.y-=4.905*(distance/round.speed)**2;
  return point;
 }
 function drawWindowTracer(t){
  const r=windowRound;
  if(!r||!windowRig.visible||t-windowShot>=.052)return;
  const end=Math.min(16+r.muzzle,r.travel);
  if(end<=r.muzzle)return;
  roundPoint(r,(r.muzzle+end)/2,tracer.position);
  tracer.quaternion.setFromUnitVectors(barrelAxis,r.dir);
  tracer.scale.z=end-r.muzzle;tracer.visible=true;
 }
 const impactProbe=new T.Vector3(),impactNormal=new T.Vector3();
 function worldRoundImpact(round,previous,surface){
  let low=previous,high=round.travel;
  const wall=surface==='wall';
  const blocked=(x,y,z)=>wall?city.obstacle(x,z,0)>y:y<city.ground(x,z,y);
  for(let i=0;i<6;i++){
   const d=(low+high)/2;
   const {x,y,z}=roundPoint(round,d,impactProbe);
   if(blocked(x,y,z))high=d;else low=d;
  }
  roundPoint(round,high,impactProbe);
  const {x,y,z}=impactProbe,dir=round.dir,epsilon=.035;
  if(!wall)impactNormal.set(0,1,0);
  else{
   impactNormal.set(
    Number(blocked(x-epsilon,y,z))-Number(blocked(x+epsilon,y,z)),
    Number(blocked(x,y-epsilon,z))-Number(blocked(x,y+epsilon,z)),
    Number(blocked(x,y,z-epsilon))-Number(blocked(x,y,z+epsilon))
   );
   if(!impactNormal.lengthSq())impactNormal.copy(dir).negate();
   else impactNormal.normalize();
  }
  round.travel=high;round.point?.copy(impactProbe);
  fx.bulletImpact(impactProbe,dir,'stone',impactNormal);
  ctx.worldBulletImpact(impactProbe,'stone',round.power);
 }
 function projectiles(dt,t){
  if(t>hitUntil&&cross.dataset.hit)delete cross.dataset.hit;
  models[0].userData.throwPose=t-throwAt<.61?Math.sin(Math.PI*(t-throwAt)/.61):0;
  for(let i=grenades.length-1;i>=0;i--){
   const g=grenades[i],v=g.model.position,u=g.velocity;
   if(t<g.release)continue;
   if(!g.model.visible){
    g.model.visible=true;
    if(!inside&&p.mode===0&&!p.close&&p.health){
     models[0].sockets.hands[1].getWorldPosition(v);
     if(v.distanceTo(g.origin)>2||city.obstacle(v.x,v.z,.1)>v.y)v.copy(g.origin);
    }else v.copy(g.origin);
    p.reportCrime(12);
   }
   const span=Math.min(dt,t-g.release),n=Math.ceil(span*120);
   for(let j=0;j<n;j++){
    const h=span/n;u.y-=12*h;
    for(const axis of ['x','z']){
     const old=v[axis];v[axis]+=u[axis]*h;
     if(city.obstacle(v.x,v.z,.09)>v.y-.04||parkedHit(v,t)||life.missileHit(v,t,false,true)){
      v[axis]=old;u[axis]*=-.48;
     }
    }
    v.y+=u.y*h;
    const floor=city.ground(v.x,v.z,v.y)+.1;
    if(v.y<floor){
     v.y=floor;u.y=Math.abs(u.y)>.9?Math.abs(u.y)*.37:0;
     const drag=Math.exp(-h*6);u.x*=drag;u.z*=drag;
    }
    g.model.rotation.x+=h*Math.hypot(u.x,u.z)*.9;
   }
   if(t>=g.fuse){
    detonate(v,t);g.model.removeFromParent();grenadePool.push(g.model);grenades.splice(i,1);
   }
  }
  let remaining=0;
  for(const r of rounds){
   const stop=Math.min(r.range,r.travel+dt*r.speed);
   let hit=false,surface=null,power=r.power;
   const reportPart=part=>{surface=bulletSurface(part)};
   while(r.travel<stop){
    const previous=r.travel,s=r.travel=Math.min(stop,previous+.12);
    const v=roundPoint(r,s,r.point);
    hit=true;
    const cover=r.shop?.cover(v);
    if(cover??(city.obstacle(v.x,v.z,0)>v.y)){
     if(cover)surface='wood';
     else worldRoundImpact(r,previous,'wall');
     break;
    }
    if(v.y<city.ground(v.x,v.z,v.y)){worldRoundImpact(r,previous,'road');break}
    power=Math.round(r.power*(1-.26*Math.max(0,s/r.range-.4)));
    const clerk=power&&r.shop?.target(v);
    if(clerk){
     const down=clerk.hit(power,t);
     clerkLine(clerk,down?'down':'hit');
     reportClerkHit(down,p,'street:'+clerk.id);
     confirmHit(t);break;
    }
    if(repairs.panelHit(v,t,true)){surface='metal';break}
    if(heists.truck.hit(v,power)){confirmHit(t);surface='metal';break}
    const parked=parkedHit(v,t,power,r.dir);
    if(parked){surface=parked;break}
    if(power&&typeof multiplayer!=='undefined'&&multiplayer.hitPlayer(v,killed=>{if(killed)p.reportMurder();confirmHit(t)}))break;
    if(pursuit.missileHit(v,t,true,true,false,power,reportPart)){confirmHit(t);break}
    life.lastHit='';
    const result=life.missileHit(v,t,true,true,power);
    if(result){
     if(life.lastHit)confirmHit(t);
     if(result==='damaged')surface=bulletSurface(life.lastHit);
     else{fx.blast(v.x,v.y,v.z);sound.blast()}
     break;
    }
    if(life.hitPedestrian(v,t,r.dir,power))break;
    hit=false;
   }
   if(surface){
    fx.bulletImpact(r.point,r.dir,surface);
    ctx.worldBulletImpact(r.point,surface,power);
   }
   if(!hit&&r.travel<r.range)rounds[remaining++]=r;
  }
  rounds.length=remaining;
  drawWindowTracer(t);
 }
 function shoot(t){
  const i=data.gear,[,,cap,rate,range]=gearList[i];
  if(motion||loading||t<nextShot)return;
  if(!i){
   nextShot=t+.45;
   models[0].userData.punchAt=t;
   if(pursuit.punch(t)){sound.hit(.2);confirmHit(t)}
   return;
  }
  if(cap&&!data.mag[i]){reloadNow();if(!loading)say('Out of ammo · Phone → Gear');nextShot=t+.5;return}
  if(i===10&&!burst)burst=Math.min(3,data.mag[i]);
  if(burst)burst--;
  nextShot=t+(i===10&&!burst ? .42 : rate);
  const shotHand=i===9&&leftShot?-1:1;
  if(cap){
   data.mag[i]--;save();
   if(i!==8){
    for(const w of weapons)if(w.side===shotHand)w.fired=t;
    if(i===9)leftShot=!leftShot;
   }
  }
  if(firearms.includes(i)){
   ctx.worldGunshot(p,.65,i);
   multiplayer.fireSound(i);
  }else if(i!==8)sound.hit(.2);
  const dir=sight.ray(camera);
  if(i===8){throwGrenade(t,dir);return}
  const focus=range+camera.position.distanceTo(new T.Vector3(p.x,p.y,p.z));
  const aim=new T.Vector3();
  const shop=firearms.includes(i)?city.storeCombat(p):null;
  const limit=pursuit.aimDistance(camera.position,dir,focus);
  // Trace from the camera for aim, then fire from the player to respect nearby cover.
  const origin=camera.position;
  for(let d=Math.min(.2,limit);;){
   aim.copy(origin).addScaledVector(dir,d);
   if(shop?.target(aim)||(shop?.cover(aim)??(city.obstacle(aim.x,aim.z,.05)>aim.y))||aim.y<=city.ground(aim.x,aim.z,aim.y)||heists.truck.hit(aim,0)||parkedHit(aim,t)||life.missileHit(aim,t,false,true)||
      pursuit.missileHit(aim,t,false,true,false,0)||d>=limit)break;
   d=Math.min(limit,d+.25);
  }
  // Use horizontal depth for a standing target so steep views still aim at
  // the torso intersection, where the round actually travels.
  const horizontal=dir.x**2+dir.z**2;
  let depth=aim.distanceTo(origin);
  if(horizontal>.001)for(const o of life.footTargets){
   if(o.ped.impact)continue;
   const dx=o.x-origin.x,dz=o.z-origin.z;
   const d=(dx*dir.x+dz*dir.z)/horizontal;
   if(d<=0||d>=depth||Math.hypot(dx-d*dir.x,dz-d*dir.z)>=.34)continue;
   const height=origin.y+d*dir.y-o.y;
   if(height<0||height>1.86*(o.ped.sz||1))continue;
   depth=d;
   aim.copy(origin).addScaledVector(dir,d);
  }
  sight.kick(i,i===9?shotHand:0);
  const driving=p.mode===1;
  const start=driving?windowGun.position.clone():p.close&&firearms.includes(i)?camera.position.clone():new T.Vector3(p.x,p.y+1.34-(p.eyeDrop||0),p.z);
  if(driving){
   start.y+=.069;windowShot=t;windowFlash.visible=true;
  }
  // A third-person camera can see a surface behind the muzzle. Keep the
  // shot forward along the sight in that case.
  const muzzleRay=aim.sub(start);
  if(muzzleRay.dot(dir)>.01)dir.copy(muzzleRay).normalize();
  if(driving)windowGun.quaternion.setFromUnitVectors(barrelAxis,dir);
  const speed=[0,300,365,425,350,815,395,900,0,350,710,765][i];
  const shot={start,dir,range,speed,shop,power:i===1?0:officerDamage[i],travel:0,point:start.clone()};
  rounds.push(shot);
  if(driving){
   shot.muzzle=windowGun.userData.muzzle+.08;
   windowRound=shot;
  }

 }
 // A brief sweep of the sight should not panic the whole sidewalk.
 let aimedPed=null,aimTime=0,nextCry=0;
 const aimRay=new T.Vector3(),probe=new T.Vector3(),eye=new T.Vector3(),point=new T.Vector3();
 function streetClerkThreat(t,enabled){
  clerkThreatTime=t;
  const shop=enabled&&city.storeCombat(p);
  if(shop){
   sight.ray(camera,aimRay);
   for(let d=.15;d<=12;d+=.15){
    point.copy(camera.position).addScaledVector(aimRay,d);
    if(shop.cover(point))break;
    const clerk=shop.target(point);
    if(!clerk)continue;
    eye.set(p.x,p.y+1.34-(p.eyeDrop||0),p.z);
    const distance=eye.distanceTo(point);
    for(let step=.15;step<distance;step+=.15){
     probe.lerpVectors(eye,point,step/distance);
     if(shop.cover(probe)!==false){setClerkThreat(null);return}
    }
    setClerkThreat(clerk,true);return;
   }
  }
  setClerkThreat(null);
 }
 function intimidate(dt,t,enabled){
  let nearest=null,along=Infinity;
  if(enabled){
   sight.ray(camera,aimRay);
   const origin=camera.position;
   for(const a of life.footTargets){
    if(a.ped.impact||a.ped.gang)continue;
    const dx=a.x-origin.x,dz=a.z-origin.z;
    const d=(dx*aimRay.x+dz*aimRay.z)/Math.max(.001,aimRay.x**2+aimRay.z**2);
    const y=origin.y+d*aimRay.y-a.y;
    if(d<=0||d>=along||y<.06||y>1.87*(a.ped.sz||1))continue;
    if(Math.hypot(dx-d*aimRay.x,dz-d*aimRay.z)>.38)continue;
    nearest=a;along=d;
   }
  }
  if(!nearest||nearest.ped.impact){aimedPed=null;aimTime=0;return}
  const a=nearest,ped=a.ped,dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz);
  if(d>32||d>3&&a.fx!=null&&dx*a.fx+dz*a.fz<-.15*d){
   aimedPed=null;aimTime=0;return;
  }
  if(aimedPed!==ped){aimedPed=ped;aimTime=0}
  aimTime+=dt;
  if(aimTime<.16)return;
  point.copy(camera.position).addScaledVector(aimRay,along);
  if(p.mode===1)eye.copy(windowGun.position);
  else eye.set(p.x,p.y+1.42-(p.eyeDrop||0),p.z);
  for(const origin of [camera.position,eye]){
   const distance=origin.distanceTo(point);
   for(let n=.16;n<distance-.12;n+=.36){
    probe.lerpVectors(origin,point,n/distance);
    if(city.obstacle(probe.x,probe.z,.04)>probe.y||city.ground(probe.x,probe.z,probe.y)>=probe.y||
       parkedHit(probe,t)||life.missileHit(probe,t,false,true)||pursuit.missileHit(probe,t,false,true)){
     aimTime=0;return;
    }
   }
  }
  if(ped.panic){
   if(!ped.panic.run)ped.panic.until=Math.max(ped.panic.until,t+1);
   return;
  }
  ped.panic={start:t,until:t+3.8,flinch:true,run:Math.random()<.68,x:a.x,z:a.z,fromX:p.x,fromZ:p.z,
   fx:dx/Math.max(.01,d),fz:dz/Math.max(.01,d)};
  if(t>=nextCry){
   const panic=ped.panic;
   const reply=()=>{if(ped.panic===panic)pursuit.queueWitnessVoice(ped)};
   if(!sound.playerLine('pedestrian',reply))reply();
   nextCry=t+4;
  }
 }
 function surrender(){
  if(!p.wanted)return;
  if(typeof multiplayer!=='undefined')multiplayer.abandonBag();
  heists.finish(false);
  const cost=bill('Court fine',p.wanted*350);data.rep=Math.max(-100,data.rep-p.wanted);save();
  if(inside)leave();else if(menu)close();
  endJob();pursuit.reset();const a=nearest(doors.filter(a=>a.kind==='Police'))||nearest(doors);
  ctx.arrive(a);enter(a);jail=6;barText('In custody · '+cost,[]);
 }
 function respawn(){
  heists.finish(false);
  const due=bill('Hospital',clamp(total()*.08,100,5000)*(data.insurance?.5:1));
  if(inside)leave();
  endJob();p.health=100;pursuit.reset();const a=nearest(doors.filter(a=>a.kind==='Hospital'));
  if(a)ctx.arrive(a);else ctx.recover();
  const receipt=(a?.name||'Hospital')+(p.lifeMode?' · Medical bill '+due:' · Free treatment');
  if(p.lifeMode)message('Medical services',receipt,'Banking');
  say(receipt);
 }
 function update(dt,t){
  if((menu==='Repair shop'||menu==='Auto shop')&&(!p.health||p.crashed||p.mode!==1))close();
  if(menu&&onPhone(menu)&&(!p.health||p.crashed||jail||trip||p.ride))close();
  if(menu&&phoneTime){const now=formatCityTime(clock.minutes);if(phoneTime.textContent!==now)phoneTime.textContent=now}
  roadside.update(dt);rememberCar();heists.street(dt);
  rail?.ambient(t,p);
  const arrival=portals.update(p,dt,ctx.nearby);
  if(arrival){enter(arrival.a,0,arrival);return}
  const foot=p.mode===0&&p.health&&!p.knockdown&&!p.crashed&&!p.ride&&!p.changingSeat;
  const driving=!tow&&!p.callingTow&&p.mode===1&&p.health&&!p.crashed&&!p.ride&&!p.changingSeat;
  const available=foot||driving,canFire=foot||driving&&firearms.includes(data.gear);
  if(!available)wheel.close();
  stepGear(dt,available);
  p.windowAim=!!(driving&&canFire);
  poseWindow(p.windowAim,t);
  gear.hidden=!available;fire.hidden=p.cuffing||!canFire&&!p.jackGrapple;
  const fireLabel=p.jackGrapple||p.restrained==='Grabbed'?'Break free':(data.gear?'Fire':'Punch')+' · '+controls.name('KeyG');
  if(fire.textContent!==fireLabel)fire.textContent=fireLabel;
  ammo.hidden=!available||!data.gear&&stowBtn.hidden;reload.hidden=!canFire||data.gear<2;
  arrest.hidden=!p.wanted||!p.health||p.crashed;
  const arrestLabel=pursuit.canTakeTicket()?'Accept ticket':'Surrender';
  if(arrest.textContent!==arrestLabel)arrest.textContent=arrestLabel;
  phone.hidden=!!tow||!p.health||p.crashed||!!p.ride;
  const i=data.gear;p.scope=foot&&i===7&&!loading&&!motion;
  cross.hidden=!canFire||!i||!!loading||!!motion;
  streetClerkThreat(t,foot&&!cross.hidden&&!wheel.active&&!p.restrained&&firearms.includes(i));
  intimidate(dt,t,!cross.hidden&&!wheel.active&&!p.restrained&&firearms.includes(i)&&(!driving||!!windowGun));
  stepReload(dt);

  if(canFire&&!wheel.active&&!p.restrained){
   if(queued||i&&(burst||held||ctx.down('KeyG')))shoot(t);
  }
  projectiles(dt,t);
  poseWeapons(foot,t);
  if(!ammo.hidden){
   const count=motion?(motion.kind==='draw'?'Drawing':motion.next?'Swapping':'Holstering'):!i?'Hold '+controls.name('KeyQ'):i===1?'Melee':loading?'Reloading '+Math.floor(100*(1-loading/reloadDuration()))+'%':data.mag[i]+' / '+data.reserve[i];
   if(ammoCount.textContent!==count)ammoCount.textContent=count;
  }
  queued=false;
  const tick=Math.floor(data.age/60);data.age+=dt;
  if(Math.floor(data.age/60)>tick){
   if(!job&&!heists.active&&!p.wanted&&tick%3===0){
    const offer=careers[(tick*7+data.shifts)%(realNY?14:16)][0];
    message('Dispatch',offer+' shift available. Check Jobs for pay.','Jobs');say('New text · '+offer+' shift');
   }
   if(!data.sandbox)for(const a of doors)if(a.price&&a.kind!=='Home'&&has(a.name))data.rent+=income(a);
   save();
  }
  navigate(dt,t);
 }
 function key(k){
  if(tow&&!p.paused&& !['Escape','KeyP','KeyM','Space'].includes(k))return true;
  if(menu){
   if(['Escape','KeyN','KeyQ'].includes(k)||menu==='Directory'&&k==='KeyL'||menu==='Missions'&&k==='Missions'){close();return true}
   if(onPhone(menu)){
    if(k==='KeyP'){close();return false}
    if(k==='Missions'){open('Missions');return true}
    if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight'].includes(k))ctx.keys.add(k);
   }
   return true}
  if(p.paused)return false;
  if(!p.health||jail||p.crashed)return true;
  if(registerGrab){if(k==='Escape')registerGrab=null;return true}
  if(k==='KeyH'){quickHeal();return true}
  if(k==='Missions'){open('Missions');return true}
  if(trip?.cab){
   if(k==='KeyJ')trainDoors();
   if(k==='KeyC')trip.view=(trip.view+1)%3;
   if(k==='Escape')quitTrain();
   if(['KeyW','KeyS','ArrowUp','ArrowDown'].includes(k))ctx.keys.add(k);
   return true;
  }
  if(trip){if(k==='KeyC')trip.view=(trip.view+1)%3;if(!p.lifeMode&&(k==='KeyE'||k==='Escape'))alight(true);return true}
  if(inside&&!heists.picking&&!heists.grabbed&&(k==='KeyG'||k==='KeyR')){
   if(indoorGunDrawn()&&!room.exiting&&!wheel.active){
    if(k==='KeyR')reloadNow();
    else if(!loading){queued=true;ctx.keys.add(k)}
   }
   return true;
  }
  if(heists.keyPress(k))return true;
  if(canDrawIndoors()&&(k==='KeyZ'||k==='KeyQ'&&!room.aboard())){
   if(k==='KeyQ')choose();else toggleIndoorGun();
   return true;
  }
  if(shopDriving){
   if(['KeyW','KeyS','ArrowUp','ArrowDown'].includes(k))ctx.keys.add(k);
   return true;
  }
  if(shopVisit&&!needsRepair()&&k==='KeyE'){boardShopCar();return true}
  if(shopVisit&&!needsRepair()&&k==='Escape')return true;
  if(inside&&k==='KeyE'&&room.nearExit()&&Math.cos(room.location.yaw)<-.32){room.openExit();return true}
  if(inside&&room.lift&&room.aboard()&&(k==='KeyE'||k==='KeyQ')){
   const car=room.lift;liftStep(k==='KeyQ'?car.floor-1:car.floor<car.top?car.floor+1:0);return true;
  }
  if(inside&&k==='KeyE'&&startRegisterGrab())return true;
  if(inside&&k==='KeyE'&&nearGunCounter()){open('Gun counter');return true}
  if(inside&&k==='KeyE'&&nearRetailCounter()&&!indoorGunDrawn()){open('Checkout');return true}
  if(inside){if(k==='Escape')leave();else if(k==='KeyL'||k==='Tab')open('Directory');else if(k==='KeyE'||k==='KeyN')open('Inside');else ctx.keys.add(k);return true}
  if(job&&['KeyJ','KeyK','KeyU'].includes(k)){job.control.choose(['KeyJ','KeyK','KeyU'].indexOf(k));return true}
  if(k==='KeyN'){open();return true}
  if((p.mode===0||p.mode===1)&&!p.ride){
   if(k==='KeyQ'){choose();return true}
   if(k==='KeyT'||k==='BracketRight'||k==='BracketLeft'){swap(k==='BracketLeft'?-1:1);return true}
   if(k==='KeyZ'){swap(0);return true}
   if(k==='KeyR'&&(p.mode===0?data.gear>1:firearms.includes(data.gear))){reloadNow();return true}
   if(k==='KeyG'){if(p.mode===1&&!firearms.includes(data.gear)){say('Equip a firearm · '+controls.name('KeyQ'));return true}if(motion||loading)return true;queued=true;ctx.keys.add(k);return true}
  }
  return false;
 }
 phone.onclick=()=>open();gear.onclick=()=>open('Gear');arrest.onclick=()=>{if(arrest.textContent==='Accept ticket')pursuit.takeTicket();else surrender()};reload.onclick=reloadNow;
 fire.onpointerdown=e=>{if(p.jackGrapple){p.breakDriverGrip();return}if(p.restrained){pursuit.resist();return}fire.setPointerCapture(e.pointerId);held=queued=true};fire.onlostpointercapture=()=>held=false;
 addEventListener('blur',()=>held=queued=false);
 p.policeTicket=fine=>bill('Police citation',fine);
 p.detain=surrender;p.penalty=n=>{data.local=Math.max(0,data.local-n);data.rep=Math.max(-100,data.rep-n);save()};
 models[1].userData.paint(data.colors[0]);equip();save();
 function receiveCombatCash(receipt){
  const life=profiles[1];
  if(life.combatReceipts?.includes(receipt.id))return;
  const label=receipt.amount>0?'Cash taken from player':'Cash lost to player';
  life.combatReceipts=[...(life.combatReceipts||[]),receipt.id];
  life.cash=Math.max(0,life.cash+receipt.amount);
  if(data===life)post(receipt.amount,label);
  else{
   life.history=[[label,receipt.amount],...life.history].slice(0,15);
   try{localStorage.setItem(lifeKey,JSON.stringify(life))}catch{}
  }
  say(label+' · '+money(Math.abs(receipt.amount)));
 }
 function receiveCrewPayout(receipt){
  if(receipt.kind==='pvp')return receiveCombatCash(receipt);
  if(profiles.some(profile=>profile.crewPayouts?.includes(receipt.id)))return;
  data.crewPayouts=[...(data.crewPayouts||[]),receipt.id];
  data.heists=(data.heists||0)+1;
  data.bestHaul=Math.max(data.bestHaul||0,receipt.amount);
  data.lootTotal=(data.lootTotal||0)+receipt.amount;
  const label=(receipt.kind==='stolen-bag'?'Recovered loot · ':'Crew payout · ')+receipt.name;
  earn(receipt.amount,data.sandbox?label+' · '+money(receipt.amount):label);
  save();
 }
 function pickpocketCash(amount){
  const label='Pickpocket cash';
  if(!data.sandbox){earn(amount,label);return}
  data.lootTotal=(data.lootTotal||0)+amount;
  post(amount,label);say(label+' · +'+money(amount));
 }
 return {drawVenue,wheel,orderInteraction:heists.orderInteraction,lootCash,pickpocketCash,pickpocketDialogue:heists.pickpocketRadio,indoorPosition,restoreIndoorPosition,jobPosition,restoreJob,heistPosition:heists.snapshot,restoreHeist:heists.restore,sidePosition:heists.sideSnapshot,restoreSide:heists.restoreSide,findCar,receiveCrewPayout,findAircraft,blockDoor:portals.block,tune,atShop,hangUp:roadside.end,get room(){return room},get inside(){return inside},get data(){return data},save,resumeTow,get tow(){return tow},towStep,rememberCar,restoreCar,serviceHint,needsRepair,canReplacePlates,setPlayMode,toggleChase,routeAirport,mark,clearGPS,open,close,repair,update,capture,nearby,special,respawn,key,pay,shopPay,bill,has,buy,surrender,endJob,get job(){return job},get onHeist(){return heists.active},get inRepairShop(){return inRepairShop()},get busy(){return !!(inside||trip||menu)},look(dx,dy){if(!inside)return false;dragX+=dx;dragY+=dy;return true}};
}
