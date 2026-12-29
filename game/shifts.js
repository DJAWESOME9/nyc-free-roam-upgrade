'use strict';
// Independent shifts. Only the current shift owns scenery, vehicle fittings and inputs.
const shiftCatalog=[
 ['Taxi',1,420,'Answer a hail, run the meter and earn a tip'],
 ['Pizza delivery',1,360,'Keep the order hot and find the right customer'],
 ['Paramedic',1,820,'Triage a patient and bring them to the ER'],
 ['Tow truck',1,650,'Winch a disabled car to the repair yard'],
 ['Fire service',1,930,'Connect the hose and knock down three fires'],
 ['Police patrol',1,720,'Interview a witness and identify a vehicle'],
 ['Executive driver',1,950,'Handle luggage and drive smoothly to the hotel'],
 ['Bus driver',1,780,'Work three stops and manage boarding'],
 ['Road race',1,1800,'Beat the clock through four gates'],
 ['Mechanic',0,480,'Diagnose a roadside breakdown and test the repair'],
 ['Courier',0,300,'Scan a parcel and get a signature'],
 ['Photographer',0,390,'Frame two street photos for the city desk'],
 ['Rescue pilot',2,2300,'Winch up a survivor and land at a rescue base'],
 ['Skyline tour',2,1900,'Give passengers a steady view of three sights'],
 ['Airline pilot',3,5200,'Board, climb, land on a runway and taxi in'],
 ['Train operator',4,900,'Drive two station stops and work the doors']
];
const shiftFleet=new Map();
function raceLeg(from,to,path){
 const points=[from,...(path||[]),to];
 let length=0,angle=0;
 for(let i=1;i<points.length;i++){
  const dx=points[i].x-points[i-1].x,dz=points[i].z-points[i-1].z;
  const distance=Math.hypot(dx,dz);
  length+=distance;
  // Ignore the final pin offset when the route ends at a snapped road point.
  if(distance>.01&&(!path||i<points.length-1))angle=Math.atan2(dx,dz);
 }
 return {length,angle};
}
function startShift(ctx,job,finish,operate,saved){
 const {scene,p,models,city,doors,camera,notify}=ctx;
 const {name,type}=job;
 // Recreate the same stops and choices even if the player has traveled since clock-in.
 const origin=saved?.origin??{x:p.x,z:p.z};
 const seed=saved?.seed??Math.floor(Math.random()*2**32);
 let randomState=seed,restoring=!!saved,flightOrigin=saved?.flightOrigin;
 const previousView=p.close;
 const personal=models[1],style=p.carStyle;
 let vehicle,privateAircraft;
 p.workName=employers[name][1];
 // Keep the player's garage and aircraft separate from the fleet.
 function assign(slot,build){
  const id=type===3?name+p.jetSize:name;
  if(!shiftFleet.has(id))shiftFleet.set(id,build());
  models[slot].visible=false;
  vehicle=models[slot]=shiftFleet.get(id);
  scene.add(vehicle);vehicle.visible=true;vehicle.add(kit);
 }
 function release(slot,original){
  if(!vehicle)return;
  vehicle.removeFromParent();
  models[slot]=original;original.visible=p.mode===slot&&!p.crashed;
  if(original.visible){
   original.position.set(p.x,p.y,p.z);
   original.rotation.set(p.tilt,-p.yaw,p.roll,'YXZ');
  }
 }
 function nearCar(){
  return !destroyed&&!!job.bay&&p.mode===0&&p.grounded&&!p.roofWalk&&!p.ride&&
   gap(vehicle.position)<9&&Math.abs(vehicle.position.y-p.y)<3.5;
 }
 function enterCar(){
  if(!nearCar())return notify('Walk up to your '+p.workName.toLowerCase());
  const {x,y,z}=vehicle.position,yaw=-vehicle.rotation.y;
  Object.assign(p,{x,y,z,yaw,view:yaw,mode:1,pitch:0,orbit:0,close:false,zoom:1});
  ctx.restart();
  if(index===0){site.visible=true;next()}
 }
 const root=new T.Group(),site=new T.Group(),kit=new T.Group(),carry=new T.Group();
 scene.add(root);root.add(site);
 const materials=new Map(),cube=new T.BoxGeometry(),round=new T.SphereGeometry(1,10,8),labels=[];
 function part(parent,x,y,z,w,h,d,color,lit=false,shape=cube){
  const key=color+':'+lit;
  if(!materials.has(key))materials.set(key,lit?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color}));
  const o=new T.Mesh(shape,materials.get(key));o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;
 }
 function sign(parent,text,x,y,z,width,bg='#163650',rotation=0){
  const o=cityLabel(parent,text,x,y,z,bg,width);o.rotation.y=rotation;labels.push(o);return o;
 }
 const blue=0x1262a0,red=0xcf3227,yellow=0xffb525,white=0xe6eef0,black=0x202a35,glass=0x274359;
 const gap=(a,b=p)=>Math.hypot(a.x-b.x,a.z-b.z);
 const grade=a=>city.ground(a.x,a.z,a.y??upland(a.x,a.z));
 const nearest=(list,from=p)=>list.reduce((best,a)=>!best||gap(a,from)<gap(best,from)?a:best,null);
 const random=list=>{
  randomState=(Math.imul(randomState,1664525)+1013904223)>>>0;
  return list[Math.floor(randomState/2**32*list.length)];
 };
 const corners=city.intersections.filter(a=>gap(a,origin)<2600&&gap(a,origin)>45&&grade(a)>=0&&city.obstacle(a.x,a.z,2)<upland(a.x,a.z)+.4&&!city.highway(a.x,a.z));
 const used=[];
 function street(from,min,max,title){
  const pool=corners.filter(c=>used.every(u=>gap(c,u)>65));
  const c=random(pool.filter(a=>gap(a,from)>min&&gap(a,from)<max))||nearest(pool,from)||nearest(city.intersections,from);
  used.push(c);
  const a={x:c.x,z:c.z,y:grade(c),name:title||c.label||city.district(c.x,c.z)};
  // Put curbside calls along a block, away from cross traffic. Keep
  // intersections for race gates and for the separate street atlas.
  if(!city.real&&name!=='Road race'&&name!=='Photographer'){
   const blocks=city.segments.get('z'+Math.round(c.x/154));
   for(const s of [1,-1]){
    const z=c.z+51*s,x=c.x+4,y=upland(x,z);
    if(!blocks?.has(Math.round(c.z/102)+(s<0?-1:0))||city.highway(x,z)||city.crossing(x,z,16))continue;
    if(city.ground(x,z,y)<0||[0,5,8].some(dx=>city.obstacle(x+dx,z,2)>y+.5))continue;
    Object.assign(a,{x,z,y});break;
   }
  }
  return a;
 }
 const service=(kind,from,label)=>{
  const site=nearest(doors.filter(d=>d.kind===kind&&gap(d,from)>90),from);
  if(!site)return street(from,350,980,label);
  const road=city.nearest(site.x,site.z,0);
  return {x:road.x,z:road.z,name:site.name};
 };
 const stops=[],walkers=[],rims=[],lights=[];
 let current=null,index=-1,phase=0,elapsed=0,working=false,ready=false,buttonMode='',destroyed=false;
 let quality=100,lastDamage=p.damage||0,mileage=0,clock=0;
 const stats={};
 const box=document.createElement('section');box.id='workPanel';
 box.innerHTML='<div class="dutyTitle"><b></b><span></span></div><strong></strong><div class="workHint"></div><progress max="1"></progress><div class="workActions"></div>';
 document.body.append(box);
 const [title,number]=box.firstChild.children,task=box.querySelector('strong'),hint=box.querySelector('.workHint'),progress=box.querySelector('progress'),actions=box.lastChild;
 title.textContent=name;
 const text=(el,s)=>{if(el.textContent!==s)el.textContent=s};
 function step(stop,mode,objective,action,opts={}){
  stops.push({stop,mode,objective,action,...opts});
 }
 function next(){
  p.boarding=working=ready=false;elapsed=phase=0;actions.replaceChildren();buttonMode='';
  if(++index===stops.length){
   if(stats.bonus)job.pay+=Math.round(stats.bonus);
   finish(true);return;
  }
  current=stops[index];job.driving=current.mode===1;job.stop=current.stop;job.step=current.objective;job.stage=index;
  site.position.set(job.stop.x,grade(job.stop)+.06,job.stop.z);
  current.enter?.();
  text(task,current.objective);text(number,job.launch&&!index?'CREW CHECK':(index+1)+' / '+stops.length);
 }
 function choose(n=0){
  if(!ready||working||p.paused||!p.health||p.crashed||destroyed)return;
  if(current.options){
   if(n>=current.options.length)return;
   if(n!==current.correct){notify(current.retry||'Check the details and try again');quality=Math.max(0,quality-15);return}
  }else if(n)return;
  if(current.onPress){current.onPress();return}
  working=true;elapsed=0;
 }
 function buttons(){
  const items=current.options||[current.action],key=items.join('|');
  if(key===buttonMode)return;
  buttonMode=key;actions.replaceChildren();
  items.forEach((item,n)=>{
   const b=document.createElement('button');b.textContent=item;
   const k=document.createElement('kbd');k.textContent=['J','K','U'][n];b.prepend(k);
   b.onclick=()=>choose(n);actions.append(b);
  });
 }
 function update(dt,t){
  if(destroyed)return;

  if(p.health&&current.interrupt?.(dt,t))return;
  if(p.crashed||!p.health){finish(false);notify('Shift ended · Vehicle or crew unavailable');return}
  if(p.ride){p.boarding=false;box.hidden=true;return}
  box.hidden=false;
  if(clock>0&&(clock-=dt)<=0){finish(false);notify('Time expired · Race over');return}
  if(job.bay&&p.mode===0)vehicle.visible=true;
  if(carry.children.length&&carry.parent!==models[0])models[0].add(carry);
  if(p.mode===1){
   mileage+=Math.abs(p.speed)*dt;
   quality=clamp(quality-Math.max(0,(p.damage||0)-lastDamage)*170-dt*(Math.max(0,Math.abs(p.lateral||0)-7)+Math.max(0,Math.abs(p.accel||0)-8)),0,100);
   lastDamage=p.damage||0;
  }
  for(const w of rims)if(w.parent.parent===kit)w.rotation.x-=dt*p.speed/.38;
  lights.forEach((o,i)=>o.visible=(Math.floor(t*5)+i)%2===0);
  for(const o of walkers)if(o.visible)o.userData.update(t,dt,o.userData.stride||0);
  const c=current,d=gap(c.stop),speed=Math.abs(p.speed),mode=c.mode;
  if(mode===1&&p.mode===0){
   if(working&&['Taxi','Executive driver'].includes(name))vehicle?.userData.door?.(1,0);
   ready=working=false;elapsed=0;actions.hidden=progress.hidden=true;
   text(hint,nearCar()?'Enter your vehicle to continue':p.workName+' · '+gpsDistance(gap(vehicle.position)));
   return;
  }
  if(p.photoMode)document.body.classList.toggle('viewfinder',mode===p.mode&&d<28);
  const moving=mode===1?speed>1.35:mode===0?speed>1.1:false;
  const valid=mode===p.mode&&(mode!==2||!!p.plane===(type===3));
  const ground=mode===2||p.grounded&&Math.abs(p.y-grade(c.stop))<4.5;
  const near=d<(c.range??(mode===0?5:15));
  const ok=valid&&ground&&near&&(c.moving||!moving)&&(!c.test||c.test());
  ready=!!ok;
  if(p.photoMode)document.body.classList.toggle('framed',ready);
  const status=!near?c.stop.name+' · '+gpsDistance(d):
   !valid?['Switch to Walk','Switch to Drive',type===3?'Use a plane':'Use a helicopter'][mode]:!ground?'Reach street level':!c.moving&&moving?'Come to a stop':'';
  const extra=c.info?.(d)||'';
  if(working&&!ready){working=false;elapsed=0}
  if(ready&&(working||!c.action)){
   elapsed+=dt;phase=clamp(elapsed/(c.duration||.01),0,1);
  }else phase=0;
  c.animate?.(phase,dt,t);
  if(destroyed)return;
  text(hint,[!near?job.guide:'',status,extra,clock>0?Math.ceil(clock)+' s':''].filter(Boolean).join(' · '));
  progress.hidden=!(phase>0&&c.duration);progress.value=phase;
  actions.hidden=!ready||!c.action||working;
  if(!actions.hidden)buttons();
  p.boarding=working&&['Taxi','Bus driver','Executive driver','Paramedic'].includes(name);
  if(phase===1){c.done?.();if(!destroyed)next()}
 }
 function dispose(){
  vehicle?.userData.door?.(1,0);
  vehicle?.userData.fareGlass?.(false);
  if(stats.fareExit)p.fareBoarding=null;
  destroyed=true;box.remove();root.removeFromParent();kit.removeFromParent();carry.removeFromParent();
  for(const o of labels){o.material.map.dispose();o.material.dispose();o.geometry.dispose()}
  for(const o of walkers){
   if(vehicle?.fareSeat)unseatFarePassenger(o,vehicle);
   o.traverse(m=>{if(m.isMesh&&m.geometry.attributes.color){m.geometry.dispose();m.material.dispose()}});
  }
  for(const m of materials.values())m.dispose();
  cube.dispose();round.dispose();p.workRig=p.workName=null;p.boarding=false;
  if(job.bay){release(1,personal);p.carStyle=style}
  if(privateAircraft)release(2,privateAircraft);
  if(p.photoMode&&p.mode===0)p.close=previousView;
  p.photoMode=false;document.body.classList.remove('viewfinder','framed');
 }
 function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
 }
 function person(parent,x=0,z=0,style=1){
  const o=createWalker(style,style%3);parent.add(o);o.position.set(x,0,z);walkers.push(o);return o;
 }
 function beam(o,a,b,r){
  o.position.lerpVectors(a,b,.5);o.scale.set(r,r,a.distanceTo(b));
  o.lookAt(b);
 }
 function tires(parent,z,x=1){
  for(const s of [-1,1]){
   const wheel=group(parent,s*x,.37,z);rims.push(wheel);
   part(wheel,0,0,0,.17,.39,.39,0x141a22,false,round);
   part(wheel,s*.13,0,0,.07,.21,.21,0xb8bdc1,false,round);
   part(wheel,s*.2,0,0,.018,.35,.05,black);
  }
 }
 function sedan(parent,color,x=0,z=0){
  const car=group(parent,x,0,z);
  part(car,0,.67,0,1.94,.7,4.2,color);
  part(car,0,1.16,.15,1.73,.62,2.38,glass);
  part(car,0,1.52,.15,1.8,.11,2.44,color);
  for(const s of [-1,1]){
   part(car,.64*s,.79,2.12,.47,.18,.07,red,true);
   part(car,.64*s,.79,-2.12,.47,.18,.07,white,true);
   part(car,.88*s,1.24,0,.04,.48,.12,color);
   part(car,.98*s,.64,0,.04,.09,4,black);
  }
  tires(car,-1.38,.88);tires(car,1.38,.88);
  return car;
 }
 function livery(tag,color,base=white){
  for(const s of [-1,1]){
   part(kit,s*1.01,.79,.12,.035,.36,3.8,color);
   sign(kit,tag,s*1.037,.79,0,1.85,'#173349',s*PI/2);
  }
  if(name==='Taxi'||name==='Pizza delivery'){
   part(kit,0,1.61,0,1.08,.31,.42,color);
   sign(kit,tag,0,1.62,.22,1.06,name==='Taxi'?'#ce8100':'#aa2c1c');return;
  }
  if(name!=='Bus driver')for(const s of [-1,1])lights.push(part(kit,s*.34,1.64,-.35,.64,.19,.3,s<0?red:blue,true));
  if(name==='Police patrol')return;
  const bus=name==='Bus driver',tow=name==='Tow truck',rear=bus?4.6:tow?2.68:3.08;
  p.workRig=bus?'bus':tow?'tow':'truck';
  if(!bus){
   // Raised cab and service body on the fleet chassis.
   part(kit,0,1.22,-.87,2.08,.66,2.51,base);
   part(kit,0,1.72,-.69,2.02,.84,1.7,glass);
   part(kit,0,2.16,-.69,2.12,.12,1.81,base);
   for(const s of [-1,1]){
    part(kit,s*.995,1.79,-1.49,.09,.75,.12,base);
    part(kit,s*1.088,1.75,-1.29,.14,.25,.28,black);
    part(kit,s*.74,.86,-2.22,.45,.19,.16,white,true);
    part(kit,s*1.05,1.16,-.89,.05,.2,2.35,color);
   }
   for(const light of lights)light.position.y=2.31;
  }
  if(tow){
   part(kit,0,1.13,1.96,2.2,.24,1.75,black);
   for(const s of [-1,1])part(kit,.56*s,1.84,2,.16,.18,2.1,yellow).rotation.x=-.54;
   part(kit,0,2.36,2.86,1.35,.17,.19,yellow);
   return;
  }
  const front=bus?-2.56:.2,len=rear-front,h=bus?3.22:2.8;
  part(kit,0,h/2+.27,(front+rear)/2,2.32,h-.54,len,base);
  part(kit,0,.57,rear,2.39,.19,.15,black);
  part(kit,0,1.3,rear+.02,2.31,.23,.045,color);
  sign(kit,tag,0,h-.38,rear+.04,2.06,'#122f44');
  for(const s of [-1,1]){
   part(kit,s*1.17,1.28,(rear+front)/2,.06,.24,len,color);
   part(kit,s*.97,.85,rear+.03,.19,.32,.08,red,true);
   part(kit,s*.97,h-.12,rear+.03,.22,.13,.065,yellow,true);
   if(!bus){
    part(kit,s*.51,1.92,rear+.035,.83,.47,.05,glass);
    part(kit,s*.49,1.63,rear+.027,.018,1.84,.02,black);
    sign(kit,tag,s*1.19,1.99,1.6,2,'#102f45',s*PI/2);
   }
  }
  tires(kit,rear-1.07,1.13);tires(kit,-1.51,bus?1.13:.98);
  if(bus){
   for(const s of [-1,1])for(let j=0;j<7;j++)part(kit,s*1.176,2.15,-2+j,.04,1.05,.84,glass);
   part(kit,0,2,front-.04,2.16,1.27,.1,glass);
   part(kit,0,2.05,rear+.04,2.06,.79,.06,glass);
   for(let j=0;j<2;j++)part(kit,0,h+.09,j*2.8,1.7,.18,1.3,0xb9c5cd);
  }
  if(name==='Fire service'){
   for(const s of [-1,1]){
    part(kit,s*.38,h+.1,.62,.09,.13,4.9,0xcdd4d9);
    part(kit,s*.38,h+.39,.62,.09,.09,4.9,0xcdd4d9);
    for(let k=0;k<12;k++)part(kit,s*.38,h+.25,-1.57+k*.39,.046,.053,.49,white).rotation.x=k%2?.65:-.65;
    for(let k=0;k<3;k++){
     part(kit,s*1.17,1.51,.68+k*.93,.055,.43,.77,0x98a6b0);
     part(kit,s*1.21,1.59,.68+k*.93,.04,.069,.26,black);
    }
   }
   part(kit,0,h+.23,1.78,.69,.37,1.55,red);
   for(let i=0;i<13;i++)part(kit,0,h+.12,-1.73+i*.38,.72,.065,.07,white);
  }
 }
 // Walk from the stop to the actual car door (or out of it), regardless of heading.
 const local=(x,y,z)=>site.worldToLocal(models[1].localToWorld(new T.Vector3(x,y,z)));
 function transfer(o,from,to,k){
  o.position.lerpVectors(from,to,k);
  o.rotation.y=Math.atan2(from.x-to.x,from.z-to.z);
  o.userData.stride=k>0&&k<1?1.6:0;
 }
 function rideParty(bus,executive){
  const rider=executive?0:seed%fareDialogue.length;
  let boarded=false,leaving=false,talk=null,exitStart=null,exitEnd=null,exitTime=0;
  const say=event=>{if(!restoring)fareLine(ctx.fareRadio,rider,event)};
  const meter=()=>Math.min(180,Math.floor((mileage-stats.fareStart)*.14));
  const tip=()=>Math.round(quality*(executive?2:.8)*(1-(stats.pickupDamage||0)));
  const riders=Array.from({length:bus?5:1},(_,i)=>person(site,0,0,executive?3:i%5));
  const bag=group(site);bag.visible=executive;
  part(bag,0,.43,0,.52,.79,.26,0x6b4834);part(bag,0,.9,0,.22,.18,.06,black);
  const flag=group(site,7,0,-1.8);
  part(flag,0,1.37,0,.09,2.7,.09,black);
  sign(flag,bus?'CITY BUS':executive?'CAR SERVICE':'TAXI',0,2.55,0,2.9,bus?'#135280':'#b47200');
  const a=street(origin,125,430),b=street(a,260,600);
  const runs=bus?[a,b,street(b,360,720)]:[a,executive?service('Hotel',a,'Hotel entrance'):street(a,520,1100)];
  stats.fareStart=0;
  const aboard=group(kit);aboard.visible=false;
  for(let j=0;bus&&j<3;j++){
   const x=-.55,y=1.88,z=4.69;
   part(aboard,x+j*.54,y,z,.165,.24,.144,[blue,red,yellow][j],false,round);
   part(aboard,x+j*.54,y+.24,z,.122,.14,.114,0xb97a54,false,round);
   part(aboard,x+j*.54,y+.32,z,.131,.083,.122,black,false,round);
  }
  if(bus){
   // Passenger silhouettes behind the rear glass.
   part(aboard,0,2.09,4.7,1.81,.63,.025,0x1b384c);
   aboard.children.slice(0,-1).forEach(o=>o.position.z+=.052);
  }
  if(executive)step(a,1,'Load the client’s luggage','Load trunk',{duration:1.8,enter(){riders[0].position.set(7,0,0);bag.position.set(6,0,0)},animate(k){bag.position.lerpVectors(new T.Vector3(6,0,0),local(0,1,2),k)},done(){bag.visible=false}});
  runs.forEach((stop,j)=>{
   const off=bus?[0,2,3][j]:j,on=bus?[3,2,0][j]:1-j;
   step(stop,1,bus?'Stop '+(j+1)+' · '+[off?off+' exiting':'',on?on+' boarding':''].filter(Boolean).join(', '):j?executive?'Unload bags at the hotel':'Pull over and settle the fare':executive?'Welcome the client':'Stop for the waving passenger',bus?'Open doors':j?'Let out':'Board',{
    duration:bus?4:3.1,range:12,
    enter(){
     if(!j)stats.fareStart=mileage;
     aboard.visible=bus&&j>0;
     if(!bus&&j)seatFarePassenger(riders[0],vehicle,0,0);
     else riders.forEach((o,i)=>o.visible=i<on);
    },
    interrupt(dt,time){
     if(bus)return false;
     const o=riders[0],car=vehicle;
     const stopped=Math.abs(p.speed)<1.35&&!p.changingSeat;
     if(!stats.fareExit){
      if(j&&p.mode===1&&fareCarWrecked(p)){
       stats.fareExit='wreck';say(8);
      }else if(!j&&working&&p.mode===1&&stopped&&!p.crashed&&fareRefusesCar(p,rider)){
       stats.fareExit='refused';say(7);
      }else return false;
     }
     const refused=stats.fareExit==='refused';
     box.hidden=false;actions.hidden=progress.hidden=true;ready=false;
     text(task,refused?'Passenger refused the ride':'Passenger ended the ride');
     if(!refused&&p.crashed&&p.waterImpact){finish(false);return true}
     if(!refused&&!stopped){
      car.userData.door(1,0);p.fareBoarding=null;
      seatFarePassenger(o,car,time,dt);exitStart=null;exitTime=0;
      text(hint,'Pull over to let the passenger out.');
      return true;
     }
     if(!exitStart){
      exitStart=o.getWorldPosition(new T.Vector3());
      exitEnd=refused?fareRefusalPath(city,exitStart,car):fareExitCurb(city,car);
      unseatFarePassenger(o,car,site);
      if(refused){car.userData.door(1,0);car.userData.fareGlass(false);o.scale.setScalar(1);}
     }
     const k=Math.min(1,(exitTime+=dt)/(refused?2.2:2.3));
     if(refused)fareWalkAway(o,exitStart,exitEnd,k,time,dt);
     else{
      p.fareBoarding=exitEnd;
      farePassengerPose(o,car,exitEnd,k,time,dt,true);
     }
     site.worldToLocal(o.position);
     text(hint,refused?'Car too damaged.':'Passenger getting out.');
     if(k===1){
      finish(false);
      notify(refused?'Passenger refused the damaged car · No fare':'Passenger got out · No fare');
     }
     return true;
    },
    info(){
     if(bus)return ['First stop','3 aboard','Last stop'][j];
     if(!j)return 'Pull in beside the sign';
     return executive?'Comfort '+Math.round(quality)+'% · Avoid sharp turns':'Meter $'+meter()+' · Tip $'+tip();
    },
    animate(k,dt,time){
     if(!bus){
      const o=riders[0],car=models[1];
      const curb=site.localToWorld(new T.Vector3(7,0,0));
      if(j&&!k){
       if(leaving)car.userData.door?.(1,0);
       seatFarePassenger(o,car,time,dt);
       if(p.mode===1){
        const damage=fareVehicleDamage(p);
        talk??=fareRideDialogue(damage,say);
        talk(dt,damage);
       }
       leaving=false;
      }else{
       if(!j&&k>0&&!boarded){
        stats.pickupDamage=fareVehicleDamage(p);
        say(stats.pickupDamage>=.08?6:0);boarded=true;
       }
       if(j&&!leaving){unseatFarePassenger(o,car,site);say(4);leaving=true}
       if(!k)boarded=false;
       farePassengerPose(o,car,curb,k,time,dt,!!j);
       // The shift's stop owns the model; the shared pose is in world coordinates.
       site.worldToLocal(o.position);
      }
      if(executive&&j){bag.visible=k>.22;bag.position.lerpVectors(local(0,1,2),new T.Vector3(6,0,0),k)}
      return;
     }
     const door=local(1.25,0,-1.55);
     riders.forEach((o,i)=>{
      const leaving=i<off,m=i-off;
      const u=clamp((k*(off+on+1.5)-i)/1.5,0,1);
      const point=new T.Vector3(7,0,(leaving?-1-i:m)*1.1);
      o.visible=leaving?u>0:m<on&&u<1;
      if(o.visible)transfer(o,leaving?door:point,leaving?point:door,u);
      if(!k&&o.visible)o.rotation.y=Math.atan2(point.x-door.x,point.z-door.z);
     });
    },
    done(){
     if(bus)return;
     if(j){stats.bonus=tip()+(executive?0:meter());return}
     stats.fareStart=mileage;
     if(!restoring)talk=fareRideDialogue(fareVehicleDamage(p),say);
     if(!(stats.pickupDamage>=.08))say(1);
    }
   });
  });
 }
 function parcels(pizza){
  const a={...job.bay,name:job.site.name},b=street(a,pizza?340:130,pizza?770:330,'Delivery address');
  const desk=group(site,5,0,0);
  part(desk,0,.6,0,2.8,1.17,1.1,pizza?red:blue);
  for(const s of [-1,1])part(desk,1.25*s,1.84,0,.07,1.59,.07,black);
  part(desk,0,2.64,0,3,.12,1.58,white);
  sign(desk,pizza?'FRESH PIZZA':'PARCEL POST',0,2.37,.52,2.63,pizza?'#b93325':'#2854a0');
  const clerk=person(desk,0,-.85,2),recipient=person(site,4,0,4);clerk.rotation.y=PI;recipient.visible=false;
  const parcel=group(site),h=pizza?.22:.49;
  part(parcel,0,h*.5,0,.6,h,.5,pizza?white:0xb98151);
  part(parcel,0,h+.012,0,pizza?.4:.085,.023,.51,pizza?red:0xe5ba7c);
  sign(parcel,pizza?'PIZZA':'EXPRESS',0,h/2,.257,.56,pizza?'#c92f23':'#194574');
  const label=random(pizza?['Maya','Nico','Lee']:['3A','4B','7C']),choices=pizza?['Maya','Nico','Lee']:['3A','4B','7C'];
  stats.heat=100;
  step(a,1,pizza?'Check the order and pack it':'Scan the shipping label',pizza?'Pack order':'Scan parcel',{
   range:12,duration:1.6,info:()=>pizza?'Order for '+label+' · Two pies':'Signature required · Apt '+label,
   animate(k){parcel.position.set(5,1.2+.5*k,.05+k);parcel.rotation.y=k*.8},
   done(){desk.visible=false;recipient.visible=true;parcel.rotation.y=0;kit.add(parcel);parcel.position.set(0,1.03,1.84)}
  });
  step(b,1,'Park near the customer',pizza?'Take pizzas':'Unload parcel',{duration:.7,info:()=>pizza?label+' · '+Math.round(stats.heat)+'% heat':'Apt '+label,animate(k,dt){stats.heat=Math.max(0,stats.heat-dt*.65)},done(){carry.add(parcel);parcel.position.set(0,1,-.39);if(!restoring)ctx.mode(0)}});
  step(b,0,pizza?'Confirm the customer’s name':'Match the apartment buzzer','Confirm',{
   range:7,options:choices,correct:choices.indexOf(label),retry:'Wrong recipient · Check the order',info:()=>pizza?'Ticket for '+label:'Label reads '+label,done(){recipient.rotation.y=PI/2}
  });
  step(b,0,pizza?'Hand over the pizza':'Collect recipient signature',pizza?'Deliver':'Sign here',{
   duration:1.8,range:7,
   animate(k){
    if(!k){if(parcel.parent!==carry){carry.add(parcel);parcel.position.set(0,1,-.4)}return}
    if(parcel.parent!==site)site.attach(parcel);
    const from=site.worldToLocal(models[0].localToWorld(new T.Vector3(0,1,-.4)));
    parcel.position.lerpVectors(from,new T.Vector3(3.7,1,0),k);
   },done(){stats.bonus=Math.round((pizza?stats.heat:quality)*.65)}
  });
 }
 function roadside(){
  const a=street(origin,110,420,'Breakdown'),car=sedan(site,0x437d91,6);
  const cones=group(site);
  for(let i=0;i<4;i++){
   part(cones,4,.21,i*1.7-2.5,.26,.41,.26,0xf57421);part(cones,4,.32,i*1.7-2.5,.27,.08,.27,white);
  }
  const driver=person(site,8,1,2);
  if(name==='Tow truck'){
   const cable=part(site,0,0,0,1,1,1,black);cable.visible=false;
   const tail=()=>local(0,.32,5.3);
   step(a,1,'Winch the stalled car onto the lift','Attach winch',{
    range:10,duration:3,info:()=>'Stop within 10 m',
    animate(k){
     cable.visible=k>0;
     car.position.lerpVectors(new T.Vector3(6,0,0),tail(),k);
     car.rotation.y=-p.yaw*k;car.rotation.x=.12*k;
     if(k)beam(cable,local(0,2.34,2.8),car.position.clone().add(new T.Vector3(0,1,0)),.055);
    },
    done(){kit.add(car,cable);car.position.set(0,.32,5.3);car.rotation.y=0;cable.position.set(0,1.71,3.21);cable.rotation.set(.9,0,0);cable.scale.set(.06,.06,1.58);driver.visible=cones.visible=false}
   });
   step(service('Garage',a,'Repair yard'),1,'Bring the tow to the repair yard','Release car',{
    duration:2,range:18,info:()=>'Tow attached · Keep turns gentle',
    animate(k,dt){car.rotation.y=mix(car.rotation.y,clamp(p.steer*.34,-.4,.4),Math.min(dt*4,1));car.position.y=.32*(1-k);car.position.z=5.3+1.4*k;cable.visible=k<.25}
   });
  }else{
   const hood=group(car,0,1,-1.04);part(hood,0,0,-.51,1.91,.07,1.04,0x437d91);
   const lamp=part(car,0,1.06,-1.55,.65,.1,.4,red,true);
   const issue=random([0,1,2]),faults=['Low battery voltage','Oil filter blocked','Coolant low'];
   const tools=['Battery','Filter','Coolant'];
   const station={...a,x:a.x+4,z:a.z-2};
   // Keep the vehicle alongside the road marker.
   car.position.x-=4;car.position.z+=2;driver.position.set(4,0,3);cones.position.set(-4,0,2);
   step(station,1,'Drive the service van to the breakdown','Park & get tools',{duration:.7,done(){if(!restoring)ctx.mode(0)}});
   step(station,0,'Inspect the car and read the fault','Run diagnostics',{duration:2,animate(k){hood.rotation.x=1.2*k}});
   step(station,0,'Choose the replacement','Repair',{options:tools,correct:issue,info:()=>faults[issue],duration:2.5,retry:'Part mismatch · Check the fault',done(){lamp.material=part(car,0,1.08,-1.55,.65,.11,.4,0x24dc86,true).material}});
   step(station,0,'Verify the repair and close the hood','Test engine',{duration:2,animate(k){hood.rotation.x=1.2*(1-k);car.position.y=.018*Math.sin(150*k)}});
  }
 }
 function medic(){
  const a=street(origin,120,570,'Medical call'),stretcher=group(site,6,0,0);
  part(stretcher,0,.69,0,.8,.2,2.13,white);
  for(const s of [-1,1]){
   part(stretcher,s*.34,.37,0,.065,.63,1.86,yellow);
   for(const z of [-.72,.72])part(stretcher,s*.34,.12,z,.12,.22,.2,black);
  }
  const patient=person(stretcher);patient.rotation.x=PI/2;patient.position.set(0,1,-.89);
  const medic=person(site,7,0,1);medic.rotation.y=PI/2;
  step(a,1,'Park the ambulance beside the patient','Assess patient',{duration:2,info:()=>'Medical team standing by'});
  const code=random(['Alpha','Bravo','Delta']);
  step(a,1,'Confirm the dispatch code','Confirm',{options:['Alpha','Bravo','Delta'],correct:['Alpha','Bravo','Delta'].indexOf(code),info:()=>'Patient wristband · '+code,retry:'Check the patient wristband'});
  step(a,1,'Stabilize the patient','Start monitor',{duration:3,info:()=>phase>.7?'Stable · Ready for transfer':'Monitoring pulse '+Math.round(128-43*phase)+' bpm',animate(k){medic.rotation.z=.28*Math.sin(k*PI)}});
  step(a,1,'Load the stretcher','Load patient',{duration:2.6,animate(k){stretcher.position.lerpVectors(new T.Vector3(6,0,0),local(0,.74,2.25),k);stretcher.rotation.y=-p.yaw*k},done(){stretcher.visible=medic.visible=false}});
  step(service('Hospital',a,'Emergency room'),1,'Transfer the patient to the ER','Hand over',{duration:2.7,range:20,info:()=>'Patient comfort '+Math.round(quality)+'%',animate(k){stretcher.visible=k>0;medic.visible=true;stretcher.rotation.y=-p.yaw*(1-k);stretcher.position.lerpVectors(local(0,.74,2.25),new T.Vector3(6,0,0),k)},done(){stats.bonus=Math.round(quality)}});
 }
 function fire(){
  const a=street(origin,160,620,'Street fire'),stream=group(site),flames=[];
  const hose=part(site,0,0,0,1,1,1,black);hose.visible=stream.visible=false;
  const hydrant=group(site,7,0,4);
  part(hydrant,0,.55,0,.42,1.1,.42,red);
  part(hydrant,0,.72,0,.72,.22,.23,yellow);
  const crew=person(site,4,3,0);crew.rotation.y=-PI/2;
  for(let i=0;i<3;i++){
   part(site,7,.52,i*2.4-3,1.65,1,1.9,0x47525a);
   const g=group(site,7,1,i*2.4-3);flames.push(g);
   for(let j=0;j<10;j++)part(g,Math.sin(j)*.59,.7,Math.cos(j)*.56,.38,1,.37,j%2?0xffb212:0xfb4514,true,round);
   for(let j=0;j<5;j++)part(g,0,2+j*.6,0,.7,.75,.7,0x4d5054,false,round);
  }
  const water=Array.from({length:22},()=>part(stream,0,0,0,.105,.125,.13,0x90dfff,true,round));
  const aim=(k,dt,t)=>{
   const hit=index-2;
   hose.visible=hit>=0||k>0;
   if(hose.visible)beam(hose,local(0,.8,3),new T.Vector3(7,.72,4),.11);
   stream.visible=hit>=0&&working;
   flames.forEach((g,i)=>{
    g.visible=i>=hit;
    g.scale.y=i===hit?1-k:1;
    g.children.forEach((o,j)=>{
     if(j<10)o.scale.y=1+.64*Math.sin(t*10+j);
     else{o.position.y=2+((j+t*1.35)%5);o.position.x=.42*Math.sin(t+j)}
    });
   });
   for(let i=0;i<water.length;i++){
    const u=(i+(t*30)%1)/water.length;
    water[i].position.set(4+3*u,1.3+4*u*(1-u),3+(hit*2.4-6)*u);
   }
  };
  step(a,1,'Park and connect to the hydrant','Connect hose',{duration:1.5,animate:aim});
  for(let i=0;i<3;i++)step(a,1,'Extinguish fire '+(i+1)+' of 3','Spray',{
   duration:2.1,options:['Left','Center','Right'],correct:i,info:()=>['Left bin','Center bin','Right bin'][i]+' · Select nozzle direction',animate:aim,retry:'Aim at the indicated bin'
  });
 }
 function patrol(){
  const a=street(origin,90,430,'Witness'),b=street(a,245,580,'Reported vehicle');
  const witness=person(site,6,0,4);witness.rotation.y=PI/2;
  const plates=['NY 328','NY 823','NY 238'],match=random([0,1,2]);
  const cars=plates.map((plate,i)=>{
   const car=sedan(site,[blue,white,red][i],(i-1)*2.6,-6);
   sign(car,plate,0,.7,2.17,1.19);car.visible=false;return car;
  });
  step(a,1,'Take a witness statement','Interview',{duration:2.5,done(){witness.visible=false;cars.forEach(o=>o.visible=true)}});
  step(b,1,'Identify the car from the report','Check plates',{options:['Blue','White','Red'],correct:match,range:12,info:()=>'Witness saw plate '+plates[match],retry:'Plate does not match · Check again'});
  step(b,1,'Report the vehicle location','Radio dispatch',{duration:1.5,info:()=>plates[match]+' confirmed',done(){stats.bonus=Math.round(quality*.75)}});
 }
 function race(){
  let prev=street(origin,165,410,'Starting line');
  const gate=group(site);
  for(const s of [-1,1])part(gate,s*8,3.8,0,.43,7.6,.5,yellow,true);
  for(let j=0;j<32;j++)for(let i=0;i<2;i++)part(gate,j*.5-7.75,7.55+i*.5,0,.5,.5,.4,(j+i)%2?white:black,true);
  const plan=navigationNetwork(city);
  step(prev,1,'Line up at the checkered gate','Start race',{duration:3,info:()=>working?String(Math.ceil(3*(1-phase))):'Four checkpoints · No stopping'});
  let length=0;
  for(let j=1;j<=4;j++){
   const a=street(prev,240,510,j===4?'Finish line':'Gate '+j);
   const leg=raceLeg(prev,a,plan(a,false)(prev));
   length+=leg.length;prev=a;
   step(a,1,j===4?'Cross the finish line':'Pass checkpoint '+j+' / 4',null,{
    range:18,moving:true,enter(){if(j===1)clock=Math.max(85,length/10);gate.rotation.y=leg.angle},
    done(){if(j===4)stats.bonus=Math.min(500,Math.round(clock*5))}
   });
  }
 }
 function photo(){
  const a=street(origin,90,250,'Street portrait'),b=street(a,120,295,'Yellow cab');
  const model=person(site,0,0,2),cab=sedan(site,yellow);cab.visible=false;
  part(cab,0,1.66,0,.64,.26,.25,white);
  step(a,1,'Drive the press wagon to the shoot','Park & get camera',{duration:.7,done(){if(!restoring)ctx.mode(0)}});
  const shot=()=>{job.shutter=true;working=true;notify('Photo captured · Saved to Jobs')};
  for(const [i,spot] of [a,b].entries())step(spot,0,'Frame the '+(i?'yellow taxi':'person in green'),'Take photo',{
   range:21,moving:true,enter(){p.close=p.photoMode=true;model.visible=!i;cab.visible=!!i},
   test(){
    camera.updateMatrixWorld();
    const v=new T.Vector3(spot.x,grade(spot)+1,spot.z).project(camera);
    return gap(spot)>3&&Math.abs(v.x)<.37&&Math.abs(v.y)<.38&&Math.abs(v.z)<1;
   },
   info:()=>gap(spot)<3.1?'Step back at least 3 m':'Stand 3–21 m away · Center the subject',
   animate(){model.rotation.y=Math.atan2(spot.x-p.x,spot.z-p.z)},
   duration:.7,onPress:shot
  });
 }
 function aviation(){
  const rescue=name==='Rescue pilot';
  const base=airports.find(a=>a.code===flightOrigin.airport)||nearest(airports,flightOrigin);
  const ring=group(site);
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16;
   part(ring,Math.sin(a),Math.cos(a),0,.165,.035,.04,i%4===0?yellow:0x65ffdf,true).rotation.z=-a;
  }
  function beacon(altitude,radius){
   ring.visible=true;ring.scale.setScalar(radius);ring.position.y=altitude-site.position.y;
   ring.rotation.y=Math.atan2(p.x-site.position.x,p.z-site.position.z);
  }
  if(type===3){
   const dest=airports[(airports.indexOf(base)+1)%airports.length],a={...base,...flightOrigin,name:base.code+' departure'};
   step(a,2,'Board passengers and close the doors','Board flight',{range:100,duration:3,test:()=>p.grounded&&Math.abs(p.speed)<1,enter(){ring.visible=false},info:()=>working?Math.floor(phase*[8,128,296][p.jetSize])+' aboard':'Stop on the runway'});
   step({...dest,name:dest.code+' departure route'},2,'Take off and climb above 120 m',null,{range:40000,test:()=>!p.grounded&&p.y>120,info:()=>'W accelerate · E lift at 72 mph · Release between climbs'});
   step({...dest,name:dest.code+' airspace'},2,'Enter destination airspace',null,{range:1850,test:()=>!p.grounded&&p.y>40,info:()=>'Stay above 40 m until approach',animate(){beacon(120,93)}});
   step({...dest,name:dest.code+' runway'},2,'Land on the marked runway',null,{range:1140,test:()=>p.grounded&&Math.abs(p.z-dest.z)<32,enter(){ring.visible=false},info:()=>'Runway runs east–west · Q descends'});
   step({...dest,name:dest.code+' apron',z:dest.z+dest.dir*118},2,'Taxi in and park at the terminal','Disembark',{range:120,duration:3,test:()=>p.grounded&&Math.abs(p.speed)<2,info:()=>'Brake with S · Stop at the marker'});
  }else if(rescue){
   const a=realNY?street(flightOrigin,250,700,'Street rescue'):{x:-1260,z:-815,name:'Hudson rescue raft'};
   const boat=group(site,0,-grade(a),0);part(boat,0,.33,0,4,.6,6,0xff7624);
   const survivor=person(boat,0,0,4);survivor.position.y=.67;
   const line=part(site,0,0,0,.05,1,.05,yellow,true);line.visible=ring.visible=false;
   const hover=()=>p.y-site.position.y;
   step(a,2,'Hold a low hover over the survivor','Lower winch',{range:24,duration:5,test:()=>hover()>7&&hover()<55&&Math.abs(p.speed)<9,info:()=>'7–55 m above raft · Below 20 mph',
    animate(k){
     const top=new T.Vector3(p.x-a.x,hover()-1,p.z-a.z),bottom=new T.Vector3(0,.67+boat.position.y,0);
     survivor.position.lerpVectors(bottom,top,Math.max(0,2*k-1));survivor.position.y-=boat.position.y;
     line.visible=k>0;
     if(k)beam(line,top,top.clone().lerp(bottom,1-Math.abs(1-2*k)),.105);
    },done(){boat.visible=line.visible=false}
   });
   step(realNY?street(a,310,720,'Rescue base'):{x:base.x,z:base.z,name:base.code+' rescue base'},2,'Land for the medical handoff','Transfer survivor',{range:realNY?27:360,duration:2,test:()=>p.grounded&&Math.abs(p.speed)<2,info:()=>'Survivor aboard · Touch down'});
  }else{
   const views=realNY?[street(flightOrigin,310,650),street(flightOrigin,860,1200),street(flightOrigin,1500,1950)]:
    [{x:1040,z:1224,name:'Brooklyn Bridge'},{x:-630,z:2760,name:'Statue of Liberty'},{x:-1140,z:1200,name:'Lower Manhattan'}];
   views.forEach((a,i)=>step(a,2,'Give passengers a steady view · '+(i+1)+'/3',null,{range:135,duration:3.5,test:()=>p.y>105&&p.y<310&&Math.abs(p.speed)<24,info:()=>'105–310 m altitude · Below 53 mph',animate(){beacon(200,80)}}));
  }
 }
 function roadFleet(){
  const {x,y,z,yaw}=job.bay;
  const paint={Taxi:0xffba15,'Executive driver':0x111827,'Fire service':red,Paramedic:0xfaf9ef,'Police patrol':0xffffff,'Tow truck':0xde9f26,'Bus driver':0xd3deee,'Pizza delivery':red,'Road race':0xdb2019,Mechanic:blue,Courier:0x623928,Photographer:0xe3dfd1}[name];
  p.carStyle=({'Road race':1,'Pizza delivery':3,Photographer:2,Mechanic:2,Courier:2})[name]||0;
  assign(1,()=>createCar(p.carStyle));
  vehicle.userData.repair();vehicle.userData.paint(paint);
  vehicle.position.set(x,y+.012,z);vehicle.rotation.set(0,-yaw,0);
  vehicle.userData.update(0,0,0,0,p);
  if(name==='Courier'||name==='Mechanic'){
   const parcel=name==='Courier',trim=parcel?yellow:white;
   p.workRig='van';
   part(kit,0,1.64,.85,2.14,1.78,3.11,paint);
   part(kit,0,2.56,.85,2.16,.09,3.16,trim);
   part(kit,0,1.59,2.42,.04,1.74,.05,black);
   part(kit,0,.58,2.4,2.13,.19,.23,black);
   sign(kit,parcel?'CITY PARCEL':'ROADSIDE SERVICE',0,1.98,2.46,1.86);
   for(const s of [-1,1]){
    part(kit,1.079*s,1,.85,.04,.16,3.1,trim);
    sign(kit,employers[name][2],s*1.081,1.81,.85,2.65,parcel?'#b47717':'#125ba1',s*PI/2);
    part(kit,s*.96,1.05,2.42,.14,.42,.07,red,true);
    if(!parcel)part(kit,s*.38,2.67,.82,.065,.12,3.1,black);
   }
   if(!parcel)for(let i=0;i<9;i++)part(kit,0,2.67,-.52+i*.34,.77,.07,.05,white);
  }else if(name==='Photographer'){
   part(kit,0,1.99,.2,1.23,.34,1.81,black);
   sign(kit,'PRESS',0,1.98,1.12,1.13);
   for(const s of [-1,1])sign(kit,'METRO PRESS',s*1.027,.78,.15,1.92,'#8e3929',s*PI/2);
  }else if(name==='Road race'){
   for(const s of [-1,1]){
    part(kit,.29*s,1.52,0,.21,.04,1.21,white);
    part(kit,.65*s,1.14,1.98,.08,.49,.17,black);
    sign(kit,'27',1.04*s,.78,.02,1.36,'#151a25',s*PI/2);
   }
   part(kit,0,1.38,1.98,2.17,.08,.44,black);
  }else if(name==='Police patrol'){
   for(const s of [-1,1])part(kit,s*.49,.59,-2.37,.11,.76,.13,black);
   part(kit,0,.62,-2.39,1.57,.14,.11,black);
  }else if(name==='Executive driver'){
   for(const s of [-1,1])part(kit,s*1.016,.72,.19,.025,.035,2.52,0xd7bf83);
   sign(kit,'PARK AVE',0,.64,2.33,.7,'#171721');
  }
  site.visible=false;
  if(!restoring){p.view=p.yaw=Math.atan2(x-p.x,p.z-z);p.orbit=p.pitch=0}
  step({...job.bay,name:p.workName},0,'Collect your '+p.workName.toLowerCase(),'Start engine',{range:9,onPress:enterCar});
 }
 function flightFleet(){
  const rescue=name==='Rescue pilot';
  function boardFlight(){
   privateAircraft=models[2];
   const jet=p.jetSize>0;
   assign(2,()=>type===2?createHelicopter():jet?makeAirliner(0x086b86,p.jetSize===2):makePlane());
   if(type===2){
    vehicle.userData.setPaint(rescue?0xff4b12:0x008d89);
    for(const s of [-1,1]){
     sign(kit,rescue?'AIR RESCUE':'SKY TOURS',s*1.12,1,.1,1.85,rescue?'#bc341b':'#035265',s*PI/2);
     if(!rescue)part(kit,1.1*s,.3,0,.22,.24,1.91,0x219e98,false,round);
    }
    if(rescue){
     part(kit,1.16,2.37,0,1.36,.14,.15,black);
     part(kit,1.75,2.22,0,.34,.36,.47,yellow);
     part(kit,1.76,1.92,0,.07,.32,.07,black);
    }
   }else for(const s of [-1,1])sign(kit,'HUDSON AIR',s*(jet?2.26:1.09),jet?3.31:1.31,0,jet?5:2.5,'#045a78',s*PI/2);
   aviation();
  }
  step(job.site,0,'Report for boarding','Board '+p.workName,{range:8,info:()=>job.site.name,onPress(){
   if(!job.launch())return;
   flightOrigin={x:p.x,z:p.z,airport:(p.plane||ctx.currentAirport())?.code};
   boardFlight();next();
  }});
  if(flightOrigin)boardFlight();
 }
 if(job.bay)roadFleet();
 switch(name){
  case 'Taxi':livery('TAXI',yellow);rideParty(false,false);break;
  case 'Executive driver':rideParty(false,true);break;
  case 'Bus driver':livery('CITY BUS',blue);rideParty(true,false);break;
  case 'Pizza delivery':livery('PIZZA',red);parcels(true);break;
  case 'Courier':parcels(false);break;
  case 'Tow truck':livery('TOW',yellow);roadside();break;
  case 'Mechanic':roadside();break;
  case 'Paramedic':livery('AMBULANCE',red);medic();break;
  case 'Police patrol':livery('PATROL',blue);patrol();break;
  case 'Fire service':livery('ENGINE 18',white,red);fire();break;
  case 'Road race':race();break;
  case 'Photographer':photo();break;
  case 'Train operator':{
   const station=job.site;
   const {l,index:i}=station.lines[0],dir=i+2<l.stops.length?1:i>=2?-1:1;
   const end=clamp(i+2*dir,0,l.stops.length-1);
   step(station,0,'Report to the operator cab','Take controls',{range:12,info:()=>l.name+' · '+l.stops[end].name,onPress:()=>operate(l,i,end)});break;
  }
  default:flightFleet();
 }
 next();
 if(saved){
  // Rebuild props and cargo left by finished steps before restoring the active timer.
  const stage=Math.min(stops.length-1,Math.max(0,saved.stage|0));
  while(index<stage){current.done?.();next()}
  if(job.bay){
   site.visible=index>0;
   if(saved.vehicle){
    const {x,y,z,yaw}=saved.vehicle;
    if([x,y,z,yaw].every(Number.isFinite)){
     vehicle.position.set(x,y,z);vehicle.rotation.set(0,-yaw,0);
    }
   }
  }
  ({elapsed,working,quality,lastDamage,mileage,clock}=saved);
  Object.assign(stats,saved.stats);
  restoring=false;
 }
 function snapshot(){
  const parked=job.bay&&p.mode===0?vehicle:null;
  return {seed,origin,flightOrigin,stage:index,elapsed,working,quality,lastDamage,mileage,clock,stats,
   vehicle:parked?{x:parked.position.x,y:parked.position.y,z:parked.position.z,yaw:-parked.rotation.y}:null};
 }
 return {update,dispose,choose,nearCar,enterCar,snapshot,hidePanel(){box.hidden=true}};
}
