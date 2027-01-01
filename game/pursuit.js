function escapePressure(grip,t){
 const idle=Math.max(0,t-(grip.tapAt??t)-.10);
 return Math.max(0,(grip.taps??0)-idle*1.8);
}

function createPursuit(scene,city,p,life,hurt,shootDown,gunshot,line=()=>{},radio=()=>{},vehicle=()=>null,entrances=()=>[],vehicleFX={}){
 let now=0,nextVoice=0,nextCivil=0,lastOrder=-1,holdUntil=0,immuneUntil=0,wasSearching=false;
 function callout(id,d,origin,cooldown=3){
  if(now<nextVoice||d>65)return;
  line('officer',id,d,origin);nextVoice=now+cooldown;lastOrder=id;
 }
 const status=document.createElement('div');
 status.id='pursuitStatus';status.hidden=true;document.body.appendChild(status);
 const bestBadge=document.createElement('div');
 bestBadge.id='chaseBest';
 document.getElementById('actions').appendChild(bestBadge);
 const recordKey='nyc.chaseBestSeconds';
 let best=0;
 try{best=Number(localStorage.getItem(recordKey))||0}catch{}
 function clock(seconds){
  const whole=Math.floor(seconds+1e-7);
  return String(Math.floor(whole/60)).padStart(2,'0')+':'+String(whole%60).padStart(2,'0');
 }
 function showBest(){bestBadge.textContent='BEST  '+clock(best)}
 showBest();
 const units=[],trail=[],officers=[],regularCruisers=7,limits=[10,60,150,375,750];
 let burst=0,quiet=0,caution=0,grab=null;
 const citations={
  traffic:{offense:'Traffic violation',fine:350},
  collision:{offense:'Reckless driving',fine:250},
  theft:{offense:'Vehicle theft',fine:500},
  pickpocket:{offense:'Attempted pickpocketing',fine:200},
  assault:{offense:'Assault',fine:400},
  shooting:{offense:'Firearm assault',fine:450}
 };
 let fastDriveTime=0,gunThreat=null;
 const drivingAway=()=>p.mode===1&&Math.abs(p.speed)>=5&&fastDriveTime>=.65;
 let pullOverAt=null,trafficStop=false,fledStop=false,ticketOffered=false,citation=null,receiptUntil=0;
 const ticketCard=document.createElement('aside');
 ticketCard.id='policeCitation';ticketCard.hidden=true;
 const ticketTitle=document.createElement('strong'),ticketDetails=document.createElement('span');
 ticketCard.setAttribute('aria-live','polite');ticketCard.append(ticketTitle,ticketDetails);
 document.body.appendChild(ticketCard);
 function showCitation(title,details){
  if(ticketTitle.textContent!==title)ticketTitle.textContent=title;
  if(ticketDetails.textContent!==details)ticketDetails.textContent=details;
  ticketCard.hidden=false;
 }
 const shock=document.createElement('div');
 shock.id='policeShock';shock.hidden=true;document.body.appendChild(shock);
 const stoppedDriver=()=>p.wanted>0&&p.mode===1&&p.grounded&&!p.changingSeat&&Math.abs(p.speed)<1.5;
 function releaseGrab(escaped=false){
  grab=null;p.restrained=null;p.cuffing=p.cuffed=p.arrested=false;
  if(escaped){immuneUntil=now+2.5;status.textContent='Broke free'}
 }
 function resist(){
  if(!escapeGrip()||now>=grab.until)return false;
  grab.taps=escapePressure(grab,now)+1;
  grab.tapAt=now;
  if(grab.taps>=7){
   grab.officer.stun=now+1.1;
   releaseGrab(true);
  }
  return true;
 }
 // Only Life Mode softens the first three levels. The optional chase
 // challenge in Free Mode keeps its original tuning and high score.
 const patrol=[null,
  {cars:1,range:68,half:.49,escape:16,top:19,attack:.25,pace:3.1},
  {cars:2,range:80,half:.55,escape:21,top:23,attack:.85,pace:3.6},
  {cars:3,range:92,half:.61,escape:26,top:28,attack:1.6,pace:4.1}
 ];
 const easy=()=>p.lifeMode&&patrol[p.wanted];
 const roster=(level=p.wanted)=>p.lifeMode&&patrol[level]?patrol[level].cars:[0,1,3,5,6,7][level];
 let lead=null,interceptor=null,nextAssignment=0,backupUntil=0,reserveAt=0,reserveRequested=false;
 const searchTime=()=>easy()?.escape??(p.wanted===5?55:p.wanted===4?44:16+p.wanted*4);
 const searchRadius=()=>p.wanted===5?230:175;
 const beyondSearch=()=>p.wanted>=4&&p.mode!==2&&
  Math.hypot(p.x-lastSeen.x,p.z-lastSeen.z)>searchRadius();
 const escapeSeconds=(rate=1)=>Math.max(1,Math.ceil((searchTime()-lost)/rate));
 const agency=()=>city.real?'NYPD':p.x<-1600?'NJ Police':p.z< -6750?'County Police':'NYPD';
 // A stopped pursuit car and its driver have separate positions and sight.
 // Patrol cars can join from the street without spawning at a new position.
 const flashMat=new T.MeshBasicMaterial({color:0xffdf85});
 const tracerShape=new T.BoxGeometry(.026,.026,1.35);
 const paperShape=new T.BoxGeometry(.13,.2,.003),paperMaterial=new T.MeshBasicMaterial({color:0xfff5d9});
 function createOfficer(car){
  const model=createWalker(3,0,false,employers['Police patrol']);
  const gun=carriedModel(2),flash=new T.Mesh(new T.OctahedronGeometry(.09),flashMat);
  flash.position.set(0,.07,-gun.userData.muzzle-.07);flash.scale.z=1.85;
  model.sockets.hands[1].add(gun);gun.add(flash);
  const tracer=new T.Mesh(tracerShape,flashMat);
  model.visible=flash.visible=tracer.visible=false;
  scene.add(model,tracer);
  const door=new T.Group();
  function panel(y,w,h,d,tint){
   const mesh=new T.Mesh(cube,new T.MeshStandardMaterial({color:tint}));
   mesh.scale.set(w,h,d);mesh.position.set(0,y,.64);door.add(mesh);
  }
  panel(.68,.09,.86,1.3,0xeef4fb);panel(.85,.11,.26,1.3,0x16539c);
  panel(1.35,.06,.52,1.24,0x26394b);panel(1.62,.08,.05,1.29,0xeef4fb);
  door.visible=false;car.model.add(door);
  const taser=new T.Mesh(new T.BoxGeometry(.078,.1,.19),new T.MeshLambertMaterial({color:0xffc128}));
  taser.position.set(0,.055,-.07);gun.add(taser);taser.visible=false;
  const paper=new T.Mesh(paperShape,paperMaterial);
  paper.position.set(0,-.035,-.075);paper.visible=false;model.sockets.hands[1].add(paper);
  const o={car,model,gun,taser,flash,tracer,door,paper,onFoot:true,maxHP:44,
   home:new T.Vector3(),origin:new T.Vector3(),end:new T.Vector3()};
  car.driver=o;officers.push(o);return o;
 }
 function stow(o){
  o.model.visible=o.flash.visible=o.tracer.visible=o.door.visible=o.paper.visible=false;
  if(o.bundle)o.bundle.visible=false;
  o.phase=null;o.combat=null;o.sees=false;o.stripDuty=false;o.inspection=null;o.car.parked=false;o.car.blockDeploy=false;
 }
 function atCar(x,z,car,pad){
  const dx=x-car.x,dz=z-car.z,c=Math.cos(car.yaw),s=Math.sin(car.yaw);
  return Math.abs(dx*c+dz*s)<1+pad&&Math.abs(dz*c-dx*s)<2.4+pad;
 }
 function footing(x,z,y){
  const ground=city.ground(x,z,y);
  if(Math.abs(ground-y)>.56||ground<0&&!tunnelAt(x,z)||city.obstacle(x,z,.32)>ground+.38)return null;
  for(const car of life.nearby)if(Math.abs(car.y-ground)<1.5&&atCar(x,z,car,.3))return null;
  return ground;
 }
 const hasActiveDriver=car=>!car.parked||!!(car.driver?.phase&&car.driver.phase!=='down');
 function footPatrolFull(){
  return officers.filter(o=>o.model.visible&&o.hp>0&&!o.stripDuty&&
   o.phase!=='back'&&o.phase!=='enter'&&o.phase!=='down'&&
   Math.hypot(o.model.position.x-p.x,o.model.position.z-p.z)<48).length>=[0,1,1,2,3,4][p.wanted];
 }
 function pullOver(car,distance,t){
  if(car.engineOut||car.burnUntil)return false;
  const available=units.filter(unit=>unit.model.visible&&!unit.engineOut&&!unit.blockDeploy&&
   hasActiveDriver(unit)&&Math.hypot(unit.x-p.x,unit.z-p.z)<42);
  const reserve=available.length>=3&&available.every(unit=>unit===car||Math.hypot(unit.x-p.x,unit.z-p.z)<=distance+.01);
  if(reserve){car.stopping=false;return false}
  if(p.wanted===1&&p.mode===1){
   if(pullOverAt===null&&car.sees&&!searching&&distance<48){
    pullOverAt=t;
    callout(0,distance,car);
   }
   if(pullOverAt===null)return false;
   status.textContent+=fledStop?' · Fleeing a stop · Arrest pursuit':' · Police: Pull over';
   if(t<pullOverAt+1)return false;
  }
  const driver=stoppedDriver();
  if(drivingAway()||hidden||(p.mode!==0||searching)&&!driver||p.ride||p.crashed||distance>34||Math.abs(p.y-car.y)>2){
   car.stopping=false;return false;
  }
  if(!car.stopping){
   if(distance>(driver?18:25)||t<car.reconsider||!car.sees&&!driver)return false;
   if(footPatrolFull())return false;
   car.reconsider=t+1;
   car.stopping=true;
   if(driver&&p.wanted===1)trafficStop=true;
  }
  if(Math.abs(car.speed)>.5)return true;
  car.stopping=false;
  if(footPatrolFull())return false;
  const onFoot=officers.filter(o=>o.model.visible&&o.hp>0&&!o.stripDuty);
  const cover=p.wanted>=3&&distance>=8&&onFoot.some(o=>!o.cover)&&!onFoot.some(o=>o.cover);
  const far=(p.x-car.x)*Math.cos(car.yaw)+(p.z-car.z)*Math.sin(car.yaw)>0?-1:1;
  for(const side of cover?[far,-far]:[-1,1]){
   const officer=exitCruiser(car,side,t);
   if(!officer)continue;
   officer.cover=cover;
   callout(p.weaponDrawn?4:2,distance,car);
   return true;
  }
  return false;
 }
 function exitCruiser(car,side,t){
  const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
  const x=car.x+side*1.95*c-.36*s,z=car.z+side*1.95*s+.36*c;
  const y=footing(x,z,car.y);
  if(y===null)return null;
  const o=car.driver||createOfficer(car);
  car.parked=true;car.speed=car.vx=car.vz=0;
  o.home.set(x,y,z);
  o.door.position.set(side*1.01,0,-1.05);
  o.model.position.copy(o.home);o.model.rotation.set(0,-car.yaw,0);
  o.model.visible=true;o.gun.visible=false;o.model.userData.armed=false;
  o.taser.visible=false;o.model.userData.grabbing=false;o.warned=false;o.tasing=false;o.punchUntil=0;o.doorAt=0;o.ticketSpoken=false;o.ticketFarewell=0;o.strikeAt=0;o.nextStrike=t+1.5;
  Object.assign(o,{phase:'exit',since:t,side,hp:o.maxHP,cover:false,sees:false,fireAt:t+2.05,shotAt:-Infinity,stun:0,hitAt:-Infinity});
  return o;
 }
 function doorMotion(o,t,dt){
  const car=o.car,leaving=o.phase==='exit',u=clamp((t-o.since)/.92,0,1);
  const progress=leaving?u:1-u;
  const open=Math.min(1,progress*4,(1-progress)*4);
  o.door.visible=open>0;o.door.rotation.y=o.side*open*1.16;
  o.model.position.lerpVectors(car.model.position,o.home,.32+.68*T.MathUtils.smoothstep(progress,.17,.78));
  o.model.position.y-=.32*(1-progress);
  o.model.userData.update(t,dt,2);
  if(u<1)return;
  if(leaving){
   o.phase=car.blockDeploy?'stripWalk':'run';
   if(car.blockDeploy)o.bundle.visible=true;
   else o.gun.visible=true;
   if(o.cover){o.door.visible=true;o.door.rotation.y=o.side*1.16}
  }
  else{stow(o);car.reconsider=fledStop?t:t+8}
 }
 function officerStep(o,goal,speed,dt,t){
  const v=o.model.position,dx=goal.x-v.x,dz=goal.z-v.z,d=Math.hypot(dx,dz);
  const angle=Math.atan2(dx,-dz),stride=Math.min(speed*dt,d);
  const heading=d<.3&&searching?angle+Math.sin(t*2)*1.2:angle;
  const turn=heading+o.model.rotation.y;
  o.model.rotation.y-=clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-dt*6,dt*6);
  if(stride<=0)return 0;
  // Try either side of a parked vehicle or corner instead of walking through it.
  for(const offset of [0,.68,-.68,1.35,-1.35,1.7,-1.7]){
   const a=angle+offset*o.side;
   const x=v.x+stride*Math.sin(a),z=v.z-stride*Math.cos(a);
   const y=footing(x,z,v.y);
   if(y===null||officers.some(b=>b!==o&&b.model.visible&&b.hp&&Math.hypot(x-b.model.position.x,z-b.model.position.z)<.78))continue;
   v.set(x,y,z);return speed;
  }
  return 0;
 }
 function restrain(t,kind,duration){
  if(t<immuneUntil||p.mode!==0||!p.grounded||grab)return;
  p.restrained=kind;holdUntil=t+duration;shockUntil=holdUntil;immuneUntil=holdUntil+3;
  p.vx=p.vz=p.speed=0;
 }
 const electric=new T.MeshBasicMaterial({color:0x66ecff});
 function fireOfficer(o,t,distance,tasing){ 
  o.tasing=tasing;o.tracer.material=tasing?electric:flashMat;
  o.tracer.scale.z=tasing?1.9:1;
  o.flash.getWorldPosition(o.origin);
  const spread=tasing?.19:(.056-.007*p.wanted)*distance+.12;
  o.end.set(p.x+(Math.random()-.5)*spread*2,p.y+1.05-(p.eyeDrop||0)+(Math.random()-.5)*spread,p.z+(Math.random()-.5)*spread*2);
  o.tracer.position.copy(o.origin);o.tracer.lookAt(o.end);o.tracer.visible=o.flash.visible=true;
  o.shotAt=t;o.travel=Math.max(.065,o.origin.distanceTo(o.end)/(tasing?37:96));
  o.fireAt=t+[0,2.5,1.95,1.55,1.2,.94][p.wanted]+Math.random()*.47;
  if(tasing)o.fireAt=t+5;
  gunshot(tasing?.13:.3,o.origin);
 }
 function updateRound(o,t){
  const age=t-o.shotAt;
  o.flash.visible=age<.075;o.gun.rotation.x=.19*clamp(1-age/.17,0,1);
  if(!o.tracer.visible)return;
  const u=clamp(age/o.travel,0,1);
  o.tracer.position.lerpVectors(o.origin,o.end,u);
  if(u<1)return;
  o.tracer.visible=false;
  if(p.mode===0&&!p.ride&&!p.boat&&!hidden&&o.sees&&Math.abs(o.end.y-p.y-1+(p.eyeDrop||0))<.91&&Math.hypot(p.x-o.end.x,p.z-o.end.z)<.53){
   if(o.tasing)restrain(t,'Stunned',2.55);
   else if(!p.restrained)hurt([0,4,6,8,10,12][p.wanted],o.origin);
  }else if(p.mode===1&&!p.ride&&!p.boat&&!hidden&&o.sees&&!o.tasing){
   const dx=o.end.x-p.x,dz=o.end.z-p.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
   const lx=dx*c+dz*s,lz=dz*c-dx*s,h=o.end.y-p.y;
   if(Math.abs(lx)<1.18&&Math.abs(lz)<2.48&&h>0&&h<1.65){
    const armor=p.armor?.5:1;
    const tire=Math.abs(lx)>.64&&Math.hypot(Math.abs(lz)-1.43,h-.34)<.48;
    const glass=h>.92&&!tire,engine=lz< -1.25&&h>.28&&!tire&&!glass;
    const radiator=engine&&lz< -1.55;
    const fuel=!tire&&!glass&&!engine&&Math.abs(lx)>.7&&lz>1.0&&lz<1.9&&h>.42&&h<.88;
    if(tire){p.tireMask=(p.flatTires?p.tireMask||15:0)|((lx<0?1:2)<<(lz<0?0:2));p.flatTires=true;}
    if(radiator)p.radiatorLeak=true;
    const hitStrength=(tire?.01:fuel?.14:engine?.07:glass?.015:.025)*armor;
    if(engine||fuel){
     const old=p.crashDamage||{engine:0,fl:0,fr:0,rl:0,rr:0};
     p.crashDamage={...old,engine:Math.min(1,old.engine+(fuel?.22:.16)*armor)};
    }
    if(fuel){
     if(p.fuelLeak)vehicleDamage.ignite(p,t,.9);
     else p.fuelLeak=true;
     vehicleFX.spark?.(o.end.x,o.end.y,o.end.z,0,1.2,0,.85);
     vehicleFX.smoke?.(o.end.x,o.end.y+.1,o.end.z,p.vx||0,p.vz||0,p.heat?.fireAt!=null?'fire':'smoke',.75);
    }else if(engine){
     if(p.crashDamage?.engine>=1&&p.fuelLeak)vehicleDamage.ignite(p,t,2.2);
     const stage=p.heat?.fireAt!=null?'fire':p.radiatorLeak?'steam':'smoke';
     vehicleFX.smoke?.(o.end.x,o.end.y+.12,o.end.z,p.vx||0,p.vz||0,stage,Math.min(1,.35+(p.crashDamage?.engine||0)*.65));
    }else if(glass){
     vehicleFX.glass?.(o.end.x,o.end.y,o.end.z,p.vx||0,p.vz||0,.45);
    }else{
     vehicleFX.spark?.(o.end.x,o.end.y,o.end.z,p.vx||0,0,p.vz||0,.48);
    }
    p.damage=Math.min(1,(p.damage||0)+hitStrength);
    p.disabled=p.damage>=1||p.crashDamage?.engine>=1;
    if(p.disabled)p.damage=1;
    const bdx=o.end.x-o.origin.x,bdy=o.end.y-o.origin.y,bdz=o.end.z-o.origin.z;
    const blen=Math.hypot(bdx,bdy,bdz)||1;
    life.onPlayerVehicleShot?.(lx,lz,tire||glass?0:hitStrength,glass?.45:0,[h,(bdx*c+bdz*s)/blen,bdy/blen,(bdz*c-bdx*s)/blen]);
   }
  }
 }
 function footSearchGoal(o,t){
  const v=o.model.position;
  if(o.searchAnchorX!==lastSeen.x||o.searchAnchorZ!==lastSeen.z){
   o.searchAnchorX=lastSeen.x;o.searchAnchorZ=lastSeen.z;o.searchGoal=null;o.searchPass=0;
  }
  if(!o.searchPass&&Math.hypot(v.x-lastSeen.x,v.z-lastSeen.z)>3)return lastSeen;
  if(o.searchGoal&&t<o.searchUntil&&Math.hypot(v.x-o.searchGoal.x,v.z-o.searchGoal.z)>1.25)return o.searchGoal;
  const first=lastSeen.yaw+(o.car.index+o.searchPass++)*Math.PI/2;
  for(const angle of [first,first+.74,first-.74,first+Math.PI]){
   const x=lastSeen.x+Math.sin(angle)*12,z=lastSeen.z-Math.cos(angle)*12;
   if(footing(x,z,lastSeen.y)===null)continue;
   o.searchUntil=t+4;
   return o.searchGoal={x,z};
  }
  return lastSeen;
 }
 function inspectOnFoot(o,t,dt){
  const check=o.inspection,v=o.model.position;
  if(!searching||o.sees){o.inspection=null;return false}
  if(t>=check.until)check.returning=true;
  const goal=check.returning?o.home:check;
  const close=Math.hypot(goal.x-v.x,goal.z-v.z)<.68;
  if(close){
   if(check.returning){o.inspection=null;o.phase='enter';o.since=t;return true}
   checkedSites.add(check.key);
   check.until=Math.min(check.until,t+1.8);
  }
  const speed=officerStep(o,goal,close?0:3.4,dt,t);
  o.gun.visible=false;o.model.userData.armed=false;
  o.model.userData.update(t,dt,speed);
  life.footAudio.push({x:v.x,y:v.y,z:v.z,ped:o,speed});
  status.textContent+=' · '+check.label;
  return true;
 }
 function combatBlocked(a,b,cars,eye,limit=Infinity){
  const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
  for(let n=.35;n<Math.min(limit,d-.4);n+=.55){
   const f=n/d,x=a.x+dx*f,z=a.z+dz*f,y=mix(a.y+eye,b.y+1.35,f);
   if(city.obstacle(x,z,.08)>y)return true;
   for(const car of cars){
    const h=y-car.y;
    if(h<.1||h>1.46||!atCar(x,z,car,0))continue;
    const along=(z-car.z)*Math.cos(car.yaw)-(x-car.x)*Math.sin(car.yaw);
    if(h<.94||Math.abs(along)<1.4)return true;
   }
  }
  return false;
 }
 function combatPosition(x,z,v){
  const y=footing(x,z,v.y);
  if(y===null)return null;
  const dx=x-v.x,dz=z-v.z,d=Math.hypot(dx,dz);
  for(let n=1;n<d;n+=1){
   if(footing(v.x+dx*n/d,v.z+dz*n/d,v.y)===null)return null;
  }
  return {x,y,z};
 }
 function takeCover(o,target,cars){
  const v=o.model.position;
  let best=null,score=Infinity;
  for(const radius of [0,2,4,6,8]){
   if(radius>score)break;
   for(let i=0;i<(radius?12:1);i++){
    const angle=i*PI/6,x=v.x+radius*Math.cos(angle),z=v.z+radius*Math.sin(angle);
    if(officers.some(other=>other!==o&&other.combat?.role==='hold'&&other.combat.goal&&
      Math.hypot(x-other.combat.goal.x,z-other.combat.goal.z)<1.3))continue;
    const y=footing(x,z,v.y);
    if(y===null||!combatBlocked({x,y,z},target,cars,1.04,3.2))continue;
    const goal=combatPosition(x,z,v);
    if(!goal)continue;
    const dx=target.x-x,dz=target.z-z,d=Math.hypot(dx,dz)||1;
    let peek=null;
    for(const side of [-1,1]){
     const q=combatPosition(x+side*dz/d*1.65,z-side*dx/d*1.65,goal);
     if(q&&!combatBlocked(q,target,cars,1.55)){peek=q;break}
    }
    const cost=radius+(peek?0:3);
    if(cost<score){best={goal,peek};score=cost}
   }
  }
  return best;
 }
 function flankPosition(o,target,cars,side){
  const v=o.model.position,angle=Math.atan2(v.z-target.z,v.x-target.x);
  const range=clamp(Math.hypot(v.x-target.x,v.z-target.z),6,17);
  for(const turn of [.8,.55,.32,-.8,-.55,-.32]){
   const a=angle+turn*side;
   const goal=combatPosition(target.x+Math.cos(a)*range,target.z+Math.sin(a)*range,v);
   if(goal&&!combatBlocked(goal,target,cars,1.55))return goal;
  }
  return null;
 }
 function combatOfficer(o,t,dt,role,side,cars){
  const {model}=o,v=model.position;
  const target=o.sees?p:gunThreat;
  const old=o.combat;
  if(!old||old.role!==role||(!old.goal&&t>=old.retry)||
     (old.goal&&t>=old.retry&&(Math.hypot(old.x-target.x,old.z-target.z)>2.5||
      role==='hold'&&!combatBlocked(old.goal,target,cars,1.04,3.2)))){
   const plan=role==='flank'?{goal:flankPosition(o,target,cars,side)}:takeCover(o,target,cars);
   o.combat={...plan,role,x:target.x,z:target.z,retry:t+(plan?.goal?1.1:.7),since:t};
  }
  const {goal,peek,since}=o.combat;
  const peeking=role==='hold'&&peek&&(t-since)%3.2>1.8;
  const destination=peeking?peek:goal;
  const arrived=!destination||Math.hypot(v.x-destination.x,v.z-destination.z)<.28;
  const crouch=role==='hold'&&!!goal&&!peeking&&arrived;
  const moving=t<o.stun||arrived?0:role==='flank'?6.8:5;
  const speed=officerStep(o,moving?destination:target,moving,dt,t);
  if(moving&&!speed&&t>=o.combat.retry)o.combat.goal=null;
  const distance=Math.hypot(target.x-v.x,target.z-v.z);
  const aiming=!speed||peeking||role==='hold';
  const eye=crouch?1.04:1.55;
  o.ducking=crouch;
  o.gun.visible=model.userData.armed=aiming;
  o.taser.visible=model.userData.grabbing=false;
  model.userData.aimPitch=Math.atan2(v.y+eye-target.y-1.05,distance);
  model.userData.update(t,dt,speed,0,{crouch:crouch?.85:0});
  if(speed)life.footAudio.push({x:v.x,y:v.y,z:v.z,ped:o,speed});
  if(aiming&&arrived&&o.sees&&p.mode===0&&distance>2&&distance<33&&t>=o.fireAt&&t>=o.stun&&
     !combatBlocked(v,p,cars,eye))fireOfficer(o,t,distance,false);
 }
 function footPatrol(dt,t){
  ticketOffered=false;
  if(p.mode===1&&Math.abs(p.speed)>=8)fastDriveTime+=dt;
  else if(p.mode!==1||Math.abs(p.speed)<5)fastDriveTime=0;
  if(trafficStop&&!grab&&(p.mode===0&&!p.ride||p.mode===1&&Math.abs(p.speed)>=1.5))fledStop=true;
  const squad=gunThreat&&t<gunThreat.until&&p.wanted&&!searching&&!hidden&&p.mode<2&&
   !p.restrained&&!grab&&!p.crashed&&!p.ride&&!drivingAway()
   ?officers.filter(o=>o.phase==='run'&&o.hp&&!o.stripDuty&&!o.car.departure&&
     Math.hypot(o.model.position.x-gunThreat.x,o.model.position.z-gunThreat.z)<42&&
     Math.abs(o.model.position.y-gunThreat.y)<2.2):[];
  const combatCars=squad.length?[...new Set([...life.nearby,...units.filter(car=>car.model.visible)])]
   .filter(car=>Math.hypot(car.x-gunThreat.x,car.z-gunThreat.z)<55):[];
  const activeOfficers=officers.filter(u=>u.model.visible&&u.hp>0&&!u.stripDuty&&
   !u.car.departure&&u.phase!=='down'&&u.phase!=='back'&&u.phase!=='enter');
  const activeCount=activeOfficers.length;
  const hasPrimary=activeOfficers.some(u=>!u.cover);
  const hasDoorCover=squad.some(o=>o.cover&&o.car.model.visible&&!o.car.burnUntil);
  let flankers=0,active=0;
  for(const o of officers){
   if(!o.phase)continue;
   const {model,car}=o,v=model.position,d=Math.hypot(p.x-v.x,p.z-v.z);
   o.ducking=false;
   o.paper.visible=false;model.userData.ticketPose=model.userData.cuffing=false;
   updateRound(o,t);
   if(o.ticketFarewell){
    if(t>o.ticketFarewell||line('ticket',1,d,v))o.ticketFarewell=0;
   }
   if(o.phase==='down'){
    const fall=T.MathUtils.smoothstep(t-o.since,0,.48);
    model.rotation.x=fall*1.54;v.y=o.floor+fall*.17;
    if(t-o.since>5){stow(o);car.parked=car.model.visible}
    continue;
   }
   if(t<o.stun&&t-o.hitAt<.55){
    const recoil=Math.sin(Math.PI*clamp((t-o.hitAt)/.55,0,1));
    model.rotation.z=o.hitSide*.27*recoil;
    o.gun.visible=o.taser.visible=model.userData.armed=false;
    model.userData.update(t,dt,0,0,{stagger:.62*recoil});
    continue;
   }
   model.rotation.z=0;
   if(o.stripDuty){
    if(o.phase==='exit'||o.phase==='enter')doorMotion(o,t,dt);
    else deployStrip(o,t,dt);
    continue;
   }
   if(d>130){stow(o);car.model.visible=false;continue}
   if(o.phase==='exit'||o.phase==='enter'){doorMotion(o,t,dt);continue}
   const clearPath=o.sees||city.obstacle((v.x+p.x)/2,(v.z+p.z)/2,.1)<=v.y+1.7;
   const closeChase=o.phase!=='back'&&p.mode===0&&!searching&&!hidden&&!p.restrained&&Math.abs(v.y-p.y)<2&&(o.sees&&d<6.5||d<4.8&&clearPath);
   const playerSide=(p.x-car.x)*Math.cos(car.yaw)+(p.z-car.z)*Math.sin(car.yaw);
   const doorExposed=p.mode===0&&(closeChase||d<6.5&&clearPath||o.sees&&d<11&&playerSide*o.side>.4);
   if(o.cover&&hasPrimary&&!doorExposed&&car.model.visible&&!car.burnUntil&&!car.departure&&
      p.mode<2&&!p.ride&&!p.crashed&&p.wanted&&!drivingAway()&&d<48){
    o.door.visible=true;
    officerStep(o,o.sees?p:lastSeen,0,dt,t);
    o.gun.visible=model.userData.armed=true;
    o.taser.visible=false;model.userData.grabbing=false;
    model.userData.aimPitch=Math.atan2(v.y-p.y+.2,d);
    model.userData.update(t,dt,0,0,{crouch:.8});
    if(o.sees&&!searching&&p.mode===0&&(p.weaponDrawn||p.wanted>=4)&&t>=o.fireAt)fireOfficer(o,t,d,false);
    continue;
   }
   if(o.cover){o.cover=false;o.door.visible=false}
   if(squad.length>1&&squad.includes(o)&&!closeChase){
    const flank=(hasDoorCover||o!==squad[0])&&flankers<Math.floor(squad.length/2);
    combatOfficer(o,t,dt,flank?'flank':'hold',flankers%2?-1:1,combatCars);
    if(flank)flankers++;
    active++;continue;
   }
   o.combat=null;
   if(o.inspection&&inspectOnFoot(o,t,dt))continue;
   if(stoppedDriver()&&!hidden&&!p.crashed&&!p.ride&&!(fledStop&&o.phase==='back')){
    const side=p.driverDoorSide?.(v)??-1,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    const goal={x:p.x+side*1.94*c,z:p.z+side*1.94*s};
    const atDoor=Math.hypot(goal.x-v.x,goal.z-v.z)<.65&&Math.abs(v.y-p.y)<1;
    const moving=officerStep(o,atDoor?p:goal,atDoor||t<o.stun?0:5,dt,t);
    o.gun.visible=model.userData.armed=false;
    const canApproach=atDoor&&t>=o.stun&&t>=immuneUntil;
    if(canApproach&&!o.doorAt){o.doorAt=t+.65;callout(2,d,v)}
    if(!canApproach)o.doorAt=0;
    const ready=canApproach&&t>=o.doorAt;
    const offering=ready&&p.wanted===1&&!fledStop&&t<o.doorAt+8;
    o.paper.visible=model.userData.ticketPose=offering;
    model.userData.update(t,dt,moving);
    life.footAudio.push({x:v.x,y:v.y,z:v.z,ped:o,speed:moving});
    if(offering){
     ticketOffered=o;
     if(!o.ticketSpoken)o.ticketSpoken=line('ticket',0,d,v);
     const {offense,fine}=citation??citations.traffic;
     showCitation('Police citation',offense+' · $'+fine+' · '+controls.name('KeyE')+' to accept');
    }else if(ready&&p.policePullOut?.(side)){
     grab={officer:o,taps:0,side:o.side,window:2.4,until:t+3.35};
     p.restrained='Grabbed';o.phase='run';o.doorAt=0;
    }
    continue;
   }
   o.doorAt=0;
   if(car.departure||p.mode===2||drivingAway()||p.ride||p.boat||p.crashed)o.phase='back';
   else if(o.phase==='back'&&(p.mode===0||p.mode===1))o.phase='run';
   const back=o.phase==='back';
   if(back&&!car.model.visible){stow(o);continue}
   if(back&&v.distanceTo(o.home)<.35){o.gun.visible=false;o.phase='enter';o.since=t;continue}
   if(!back)active++;
   const clear=p.mode===0&&!back&&o.sees&&!searching&&t>=o.stun&&Math.abs(v.y-p.y)<2;
   const dangerous=p.wanted>=4||p.weaponDrawn&&p.wanted>=2;
   const shoot=clear&&!p.restrained&&dangerous&&!closeChase&&d>4.5&&d<33;
   const tase=clear&&!dangerous&&!p.restrained&&p.wanted>=1&&d>2.3&&d<9&&t>=immuneUntil;
   const holding=grab?.officer===o;
   const cuffing=holding&&p.cuffing;
   if(!searching)o.searchAnchorX=null;
   const goal=cuffing?{x:p.x-Math.sin(p.yaw)*.66,z:p.z+Math.cos(p.yaw)*.66}:
    back?o.home:searching?footSearchGoal(o,t):o.sees||closeChase?p:lastSeen;
   const stop=cuffing?.11:back?.15:searching?.5:shoot?(activeCount===1?4:7+car.index*1.4):tase?3.4:holding?.82:1.05;
   const pace=cuffing?2.8:holding?4:back?6.3:searching?4:d>5?7.4:5.2;
   const speed=t<o.stun||Math.hypot(goal.x-v.x,goal.z-v.z)<stop?0:pace;
   const moving=officerStep(o,cuffing&&!speed?p:goal,speed,dt,t);
   life.footAudio.push({x:v.x,y:v.y,z:v.z,ped:o,speed:moving});
   o.gun.visible=model.userData.armed=shoot||tase;
   o.taser.visible=tase;
   model.userData.aimPitch=shoot||tase?Math.atan2(v.y-p.y+.2,d):0;
   model.userData.grabbing=cuffing;
   model.userData.cuffing=cuffing;
   model.userData.melee=t<o.punchUntil?Math.sin(Math.PI*clamp(1-(o.punchUntil-t)/.52,0,1)):0;
   model.userData.update(t,dt,moving);
   if(clear&&!p.restrained){
    if(tase&&t>o.fireAt-.8&&!o.warned){callout(5,d,v);o.warned=true;o.fireAt=Math.max(o.fireAt,t+.65)}
    if((shoot||tase)&&t>=o.fireAt){fireOfficer(o,t,d,tase);o.warned=false}
    if(fledStop&&d<1.75&&p.grounded&&!p.changingSeat&&t>=immuneUntil){
     grab={officer:o,taps:0,side:o.side,window:2.55,until:t+2.55};p.restrained='Grabbed';
     p.vx=p.vz=p.speed=0;callout(6,d,v);
    }else if(d<1.75&&p.grounded&&t>=o.nextStrike&&t>=immuneUntil){
     o.strikeAt=t+.27;o.punchUntil=t+.52;o.nextStrike=t+1.25;
    }else if(!shoot&&!tase&&d>4)callout(3,d,v,6);
   }
   if(o.strikeAt&&t>=o.strikeAt){
    o.strikeAt=0;
    if(clear&&d<1.85&&p.grounded&&!p.restrained){
     hurt(12,v);
     if(p.health&&p.health<=55){
      grab={officer:o,taps:0,side:o.side,window:2.55,until:t+2.55};p.restrained='Grabbed';
      p.vx=p.vz=p.speed=0;callout(6,d,v);
     }
    }
   }
   if(!grab&&clear&&d<1.75&&p.restrained==='Stunned'&&holdUntil-t<1.5){
    grab={officer:o,taps:0,side:o.side,window:2.55,until:t+2.55};p.restrained='Grabbed';callout(6,d,v);
   }
  }
  if(grab){
   const o=grab.officer,v=o.model.position;
   if(!o.hp||!p.health||p.crashed||p.mode!==0||Math.hypot(p.x-v.x,p.z-v.z)>2.8)releaseGrab();
   else if(!p.changingSeat&&t>=grab.until){
    if(!p.cuffing){
     p.cuffing=true;
     p.yaw=Math.atan2(p.x-v.x,v.z-p.z);
     grab.cuffStart=t;
     grab.lockAt=t+.8;
    }
    if(!p.cuffed&&t>=grab.lockAt){
     p.cuffed=true;
     grab.bannerAt=t+.35;
     grab.detainAt=grab.bannerAt+1.7;
    }
    if(p.cuffed&&t>=grab.bannerAt)p.arrested=true;
    if(p.arrested&&t>=grab.detainAt){p.detain?.();return}
   }
  }
  if(grab)status.textContent+=' · '+(p.cuffing?'Handcuffing':p.changingSeat?'Pulled from car':
   'Grabbed');
  else if(p.restrained)status.textContent+=' · '+p.restrained;
  else if(active)status.textContent+=' · '+active+' on foot';
 }
 function punch(t){
  const c=Math.cos(p.view),s=Math.sin(p.view);
  let target=null,nearest=1.95;
  for(const o of officers){
   if(!o.model.visible||!o.hp)continue;
   const v=o.model.position,dx=v.x-p.x,dz=v.z-p.z,d=Math.hypot(dx,dz);
   if(d>=nearest||Math.abs(v.y-p.y)>1.15||dx*s-dz*c<d*.4)continue;
   if(city.obstacle((v.x+p.x)/2,(v.z+p.z)/2,.1)>p.y+1.1)continue;
   target=o;nearest=d;
  }
  if(!target)return false;
  damageOfficer(target,t,23);
  return true;
 }
 // Converge the shoulder camera and hand aim at the officer under the reticle.
 function aimDistance(origin,dir,range){
  let distance=range;
  for(const o of officers){
   if(!o.model.visible||!o.hp)continue;
   const v=o.model.position,dx=v.x-origin.x,dz=v.z-origin.z;
   const d=(dx*dir.x+dz*dir.z)/Math.max(.001,dir.x*dir.x+dir.z*dir.z);
   const h=origin.y+dir.y*d-v.y;
   if(d>0&&d<distance&&h>0&&h<(o.ducking?1.48:1.86)&&Math.hypot(dx-dir.x*d,dz-dir.z*d)<.49)distance=d;
  }
  return distance;
 }
 function hitOfficer(point,t,apply,bullet,power){
  for(const o of officers){
   if(!o.model.visible||!o.hp)continue;
   const v=o.model.position;
   if(Math.abs(point.y-v.y-.94)>1||Math.hypot(point.x-v.x,point.z-v.z)>(bullet?.49:1.4))continue;
   const height=point.y-v.y;
   if(bullet&&(height<.08||height>(o.ducking?1.48:1.86)))continue;
   if(apply)damageOfficer(o,t,bullet?power*(height>1.52?1.6:height<.72?.8:1):100,point);
   return true;
  }
  return false;
 }

 function damageOfficer(o,t,power,point=p){
  o.hp=Math.max(0,o.hp-power);o.stun=t+.58;o.strikeAt=o.punchUntil=0;
  o.hitAt=t;
  o.hitSide=(point.x-o.model.position.x)*Math.cos(o.model.rotation.y)-(point.z-o.model.position.z)*Math.sin(o.model.rotation.y)>0?1:-1;
  o.fireAt=Math.max(o.fireAt,o.stun+.35);
  if(grab?.officer===o)releaseGrab();
  o.model.rotation.z=0;
  showArmor(o,t);
  if(o.hp){reportCrime(14,false,null,false,0,citations.assault);return}
  reportMurder();
  o.phase='down';o.since=t;o.floor=o.model.position.y;o.door.visible=false;
  if(o.car.blockDeploy&&!o.car.blockUntil&&o.car.strip)o.car.strip.visible=false;
  o.car.blockDeploy=false;
  if(o.bundle)o.bundle.visible=false;
  o.gun.visible=false;o.model.userData.armed=false;
 }

 let elapsed=0;
 const cube=new T.BoxGeometry();
 function cruiser(index){
  const {model,lights}=createCruiser(index);
  scene.add(model);model.visible=false;
  return {model,lights,index,hp:100,maxHP:100,speed:0,delay:0,stuck:0,kick(dx,dz){
   this.speed=clamp(this.speed+dx*Math.sin(this.yaw)-dz*Math.cos(this.yaw),-8,55);
   this.delay=.7;
  }};
 }
 function vacantCruiser(car){
  return units.includes(car)&&car.model.visible&&car.parked&&car.hp>0&&
   !car.blockDeploy&&!car.blockUntil&&car.driver?.phase!=='exit'&&car.driver?.phase!=='enter';
 }
 function takeCruiser(car){
  car.model.visible=car.parked=car.stopping=false;
  car.departure=null;car.respondAt=0;car.disabledUntil=now+12;
  if(car.localPatrol&&!car.localPatrol.airport)car.localPatrol.returnAt=Infinity;
  releaseLocalPatrol(car);
 }
 function seesCruiserTheft(){
  return p.police&&scan(true,0,true);
 }
 function reportCruiserTheft(){
  if(!p.police)return;
  dispatch({points:10,spot:{x:p.x,y:p.y,z:p.z,yaw:p.yaw,vx:0,vz:0,...description(true)},offense:citations.theft});
  plateRead=true;remember();lost=0;searching=false;contact=pursuitGrace();
 }
 const cruiserBluff=()=>p.mode===1&&p.stolen?.cruiser&&!p.stolen.witnessed&&p.stolen.siren&&!p.crashed&&!p.ride;
 function destroyCruiser(car,t){
  const v=car.model.position;
  life.wrecks.destroy(v.x,v.y,v.z,car.yaw,3,t);
  car.model.visible=false;car.disabledUntil=t+15;car.burnUntil=0;car.heat=null;car.hp=0;
  const origin=car.localPatrol;
  if(origin&&!origin.airport){
   origin.damageParts=origin.heat=null;origin.burnUntil=origin.smokeAt=0;
   origin.fuelLeak=origin.radiatorLeak=false;origin.wreckKind=null;origin.lastLeak=null;
   origin.engineOut=origin.disabled=false;origin.hp=origin.maxHP;
   origin.returnAt=t+24;
  }
  car.blockDeploy=false;
  if(car.localPatrol)releaseLocalPatrol(car);
  clearBlock(car);
  const i=life.nearby.indexOf(car);if(i>=0)life.nearby.splice(i,1);
  trigger(4);
 }
 function damageReaction(car,t){
  if(!car.model.visible)return false;
  const v=car.model.position;
  if(vehicleDamage.heatParts(car,t,vehicleFX,v.x,v.y,v.z,car.yaw)){
   vehicleFX.explode?.(v.x,v.y,v.z,car.vx,0,car.vz);
   destroyCruiser(car,t);
   return true;
  }
  if(car.heat?.fireAt!=null&&car.driver?.cover){
   car.driver.cover=false;car.driver.door.visible=false;
  }
  return false;
 }
 const aircraft=[],jets=[],shots=[];
 // Ground security follows a fixed circuit, independent of player position.
 const security=city.real?[]:airports.map((a,i)=>{
  const car=cruiser(i);
  car.center=apronCenter(a);car.airport=true;
  return car;
 });
 function airportPatrol(t,dt){
  for(const car of security){
   if(car.onPursuit)continue;
   if(car.damageParts?.flat||car.engineOut){
    vehicleDamage.step(car,dt,car.speed,p.weather==='Rain');
    car.speed=Math.max(0,car.speed-dt*(car.damageParts?.drag||6));
    car.patrolTime=(car.patrolTime??t)+dt*car.speed/14.1;
   }else{car.patrolTime=t;car.speed=14.1}
   const phase=car.patrolTime*.15+car.index*1.7,s=Math.sin(phase),c=Math.cos(phase);
   car.x=car.center.x+94*s;car.z=car.center.z+40*c;car.y=.05;
   car.yaw=Math.atan2(14.1*c,6*s)+(car.swerve||0);
   car.x+=Math.cos(car.yaw)*(car.drift||0);car.z+=Math.sin(car.yaw)*(car.drift||0);
   car.vx=car.speed*c;car.vz=-6*s*car.speed/14.1;
   const d=Math.hypot(p.x-car.x,p.z-car.z);
   car.model.visible=p.police&&d<1000&&!(t<car.disabledUntil);
   if(!car.model.visible)continue;
   if(!car.hp){vehicleDamage.reset(car,car.model);car.hp=car.maxHP}
   car.model.position.set(car.x,car.y,car.z);car.model.rotation.y=-car.yaw;
   car.model.rotation.z=car.damageParts?.roll||0;
   if(damageReaction(car,t))continue;
   car.lights.forEach((light,i)=>light.visible=p.wanted>=4&&Math.floor(t*7)%2===i);
   if(d<52)life.nearby.push(car);
  }
 }
 function checkAirport(seen){
  const stolen=p.plane?.stolen&&!p.plane.reported;
  if(!seen||!(p.restricted||stolen))return;
  if(stolen)p.plane.reported=true;
  if(p.wanted<4)alarm(4);
 }
 const armor=document.createElement('div');
 armor.id='targetArmor';armor.hidden=true;
 armor.innerHTML='<progress aria-label="Health"></progress>';
 document.body.appendChild(armor);
 let armorUntil=0;
 function showArmor(unit,t){
  armor.hidden=false;armorUntil=t+2.2;
  armor.lastChild.max=unit.maxHP;armor.lastChild.value=unit.hp;
 }
 const lastSeen={x:0,y:0,z:0,yaw:0},cones=[],checkedSites=new Set();
 const pursuitGrace=()=>8+2*(p.wanted-1);
 let lost=0,searching=false,hidden=false,report=0,contact=0,plateRead=false;
 function description(readPlate=false){
  const car=p.mode===1?vehicle():null;
  return {look:p.appearance&&{...p.appearance},mode:p.mode,vehicle:car&&{...car,plate:readPlate?car.plate:null}};
 }
 function sameVehicleLook(a,b){
  return !!a&&!!b&&a.style===b.style&&a.rig===b.rig&&a.paint===b.paint;
 }
 function changedVehicle(current){
  const known=lastSeen.vehicle;
  if(lastSeen.mode===1&&p.mode===0)return !!known;
  if(p.mode!==1)return false;
  if(lastSeen.mode===0)return true;
  return !!known&&(!sameVehicleLook(known,current)||!!known.plate&&known.plate!==current?.plate);
 }
 function heatClues(){
  if(!p.wanted)return [];
  const {vehicle:car,look,storeIdentity}=lastSeen;
  const clues=[];
  if(car)clues.push({key:'vehicle',label:car.plate?'Plate '+car.plate:'Vehicle',changed:changedVehicle(p.mode===1?vehicle():null)});
  if(look)clues.push({key:'outfit',label:'Outfit',changed:disguise()>0});
  if(storeIdentity==='camera')clues.push({key:'camera',label:'CCTV',changed:disguise()>0});
  if(storeIdentity==='witness')clues.push({key:'witness',label:'Witness',changed:false});
  return clues;
 }
 function disguise(){
  const a=lastSeen.look,b=p.appearance;
  if(!a||!b||p.mode!==0||lastSeen.mode!==0)return 0;
  const clothes=a.outfit!==b.outfit,hair=a.hair!==b.hair,watch=a.watch!==b.watch;
  if(p.wanted>=4)return clothes?(p.wanted===5?.12:.23):0;
  return Math.min(.76,(clothes?.52:0)+(hair?.19:0)+(watch?.055:0))*(p.wanted===3?.72:1);
 }
 function remember(){
  const observed=description(plateRead);
  if(observed.vehicle&&!observed.vehicle.plate&&sameVehicleLook(lastSeen.vehicle,observed.vehicle)&&!changedVehicle(vehicle())){
   observed.vehicle.plate=lastSeen.vehicle.plate;
  }
  Object.assign(lastSeen,observed,{indoorRegister:false,storeSite:null,storeIdentity:null,x:p.x,y:p.y,z:p.z,yaw:p.yaw,vx:p.vx||0,vz:p.vz||0});
 }
 function announceBackup(source){
  if(now<backupUntil)return;
  backupUntil=now+4;
  radio(source.model?.position??source);
 }
 function releaseLocalPatrol(car){
  const origin=car.localPatrol;
  if(!origin)return;
  if(origin.airport){
   origin.onPursuit=false;
   origin.disabledUntil=now+12;
  }else life.releasePatrol(origin,now);
  car.localPatrol=null;
 }
 function joinPatrol(unit,street){
  if(unit.onPursuit||unit.car?.onPursuit||unit.engineOut||unit.damageParts?.flat||unit.hp<=0)return;
  const origin=street?life.takePatrol(unit):unit;
  if(!origin)return;
  origin.onPursuit=true;
  const car=units.find(candidate=>candidate.index>=regularCruisers&&!candidate.localPatrol&&!(now<candidate.disabledUntil))||cruiser(units.length);
  if(car.index===units.length)units.push(car);
  if(car.driver?.phase)stow(car.driver);
  clearBlock(car);vehicleDamage.reset(car,car.model);
  const at=street?unit:unit.model.position,y=street?unit.y-.88:at.y;
  Object.assign(car,{x:at.x,y,z:at.z,yaw:unit.yaw,speed:origin.speed||0,hp:origin.hp??100,
   vx:Math.sin(unit.yaw)*(origin.speed||0),vz:-Math.cos(unit.yaw)*(origin.speed||0),
   inspected:false,searchTarget:null,searchRoute:null,searchPass:0,intercept:null,nextIntercept:0,
   departure:null,parked:false,delay:0,stuck:0,disabledUntil:0,stopping:false,reconsider:0,sees:true,localPatrol:origin});
  if(origin.damageParts)car.damageParts=origin.damageParts;
  car.heat=origin.heat;
  car.model.position.set(car.x,y,car.z);car.model.rotation.y=-car.yaw;
  car.model.visible=true;
  if(!street){
   origin.model.visible=false;
   const index=life.nearby.indexOf(origin);
   if(index!==-1)life.nearby.splice(index,1);
  }
  nextAssignment=0;
  announceBackup(car);
 }
 let scanId=0,recognition=0;
 let airWatching=false,airLostAt=-Infinity;
 function overheadCover(){
  if(!city.real&&p.y<-.6&&tunnelAt(p.x,p.z))return true;
  const eye=p.y+1.55-(p.eyeDrop||0);
  if(city.obstacle(p.x,p.z,.08)>eye)return true;
  const bridge=city.crossing(p.x,p.z,11.8);
  if(bridge&&bridge.heightAt(p.x)>eye)return true;
  const deck=city.highway(p.x,p.z,Infinity);
  return !!deck&&!deck.gap&&deck.h>eye;
 }
 function helicopterSight(v,covered){
  if(covered||v.y<p.y+9)return false;
  const d=Math.hypot(p.x-v.x,p.z-v.z);
  if(Math.hypot(d,(v.y-p.y)*.7)>(p.wanted===5?460:365))return false;
  const eye=p.y+1.4-(p.eyeDrop||0),steps=Math.max(2,Math.ceil(d/2.3));
  for(let i=1;i<steps;i++){
   const f=i/steps,x=mix(v.x,p.x,f),z=mix(v.z,p.z,f),y=mix(v.y,eye,f);
   if(city.obstacle(x,z,.12)>y||city.ground(x,z,y)>y)return false;
  }
  return true;
 }
 function scan(incident=false,dt=0,strictFacing=false,onNearby=null){
  if(!incident){scanId++;recognition=0;plateRead=false}
  cones.length=0;
  let spotted=false;
  hidden=!city.real&&inHideout(p);
  const lists=p.wanted?[units,aircraft,jets,officers]:[life.patrols,security,units,officers];
  if(p.wanted)lists.push(life.patrols,security);
  const changed=searching&&!incident?disguise():0;
  const bluff=!incident&&p.wanted&&cruiserBluff();
  const switched=p.wanted&&!incident&&changedVehicle(p.mode===1?vehicle():null);
  const streetTarget=p.mode!==2||p.grounded;
  const covered=streetTarget&&p.wanted>=4&&aircraft.some(a=>a.model.visible)&&overheadCover();
  let airFix=false;
  for(const list of lists)for(const unit of list){
   const cruising=list===life.patrols;
   if(unit.onPursuit||unit.car?.onPursuit||unit.car?.driverLeft)continue;
   if(!cruising){
    unit.sees=false;
    if(!unit.model.visible||unit.parked||unit.onFoot&&!unit.hp)continue;
   }
   const helicopter=list===aircraft&&streetTarget,air=(list===aircraft||list===jets);
   if(streetTarget&&list===jets)continue;
   const v=cruising?unit:unit.model.position,yaw=cruising?unit.yaw:-unit.model.rotation.y;
   const range=unit.onFoot?30+p.wanted*6:unit.airport?114:unit.jet?(p.wanted===5?780:640):air?(p.wanted===5?620:490):(easy()?.range??115),half=unit.onFoot?.99:unit.airport?.91:air?(p.wanted===5?1.61:1.4):(easy()?.half??.68);
   const dx=p.x-v.x,dz=p.z-v.z,d=Math.hypot(dx,dz);
   const local=cruising||unit.airport;
   const nearbyPatrol=local&&p.wanted&&!incident;
   const near=!air&&d<=(nearbyPatrol?18:12)&&Math.abs(p.y-v.y)<4;
   if(hidden)continue;
   const vague=p.wanted&&lastSeen.storeIdentity==='witness'&&p.mode===0&&!incident;
   const reach=range*(1-changed*.64)*(vague?.82:1);
   if(!hidden)cones.push({x:v.x,z:v.z,yaw,range:reach,half,air,foot:unit.onFoot});
   const facing=dx*Math.sin(yaw)-dz*Math.cos(yaw);
   const nearbyWitness=onNearby&&near;
   if(!helicopter&&!nearbyWitness&&(!near||strictFacing||local&&!nearbyPatrol)&&(d>reach||Math.abs(p.y-v.y)>(air?370:42)||facing<d*Math.cos(half)))continue;
   let clear=!helicopter||helicopterSight(v,covered);
   const stride=incident||unit.onFoot||near?.5:2;
   for(let n=.35;!helicopter&&n<d-.25;n+=stride){
    const f=n/d,x=v.x+dx*f,z=v.z+dz*f,y=v.y+(p.y-v.y)*f;
    if(city.obstacle(x,z)>y+1.7-(p.eyeDrop||0)*f||near&&city.ground(x,z,y)>y+1.45){clear=false;break}
    if(unit.onFoot&&(city.ground(x,z,y)>y+1.3||units.some(c=>c.model.visible&&Math.abs(c.y-y)<1.2&&atCar(x,z,c,0))||
       life.nearby.some(c=>Math.abs(c.y-y)<1.2&&atCar(x,z,c,0)))){clear=false;break}
   }
   if(!clear)continue;
   if(nearbyWitness)onNearby(unit,cruising,d);
   const continuous=unit.confirmedScan===scanId-1;
   const unfamiliar=switched&&!continuous;
   if(bluff&&!air&&d>10)continue;
   if(!bluff&&unfamiliar&&(air||d>27))continue;
   if(!incident&&p.wanted&&(searching||unfamiliar||bluff&&!air)){
    // One observer must keep sight of the player. A glimpse through a
    // side street or switching observers cannot reset the escape countdown.
    const delay=bluff&&!air?3.2:unfamiliar?(near?1.6:2.4):near?.22+changed*.32:(air?1.45:d<42?.9:1.25)*(1+changed*2.7);
    unit.watch=(unit.scanId===scanId-1?unit.watch:0)+dt;
    unit.scanId=scanId;
    recognition=Math.max(recognition,unit.watch/delay);
    if(unit.watch<delay*(vague?1.55:1))continue;
   }
   if(!incident){
    unit.confirmedScan=scanId;
    if(!air&&p.mode===1&&d<24&&Math.abs(p.y-v.y)<3)plateRead=true;
   }
   spotted=true;if(!cruising)unit.sees=true;
   if(helicopter)airFix=true;
   if(p.wanted&&!incident&&(cruising||unit.airport))joinPatrol(unit,cruising);
  }
  if(!incident){
   if(airWatching&&!airFix)airLostAt=now;
   airWatching=airFix;
  }
  return spotted;
 }
 const alertBox=document.createElement('div');
 alertBox.id='airAlert';alertBox.hidden=true;
 alertBox.innerHTML='<span>↑</span><b></b>';
 document.body.appendChild(alertBox);
 let missileReady=0,hostileUntil=0,airFrame=0,lockWarning=0;
 function airWeaponFired(t){
  if(p.police&&p.mode===2&&!p.grounded)hostileUntil=t+20;
 }
 function warn(shot,range){
  const dx=shot.position.x-p.x,dz=shot.position.z-p.z;
  alertBox.hidden=false;
  alertBox.firstChild.style.transform='rotate('+(Math.atan2(dx,-dz)-p.view)+'rad)';
  const dy=shot.position.y-p.y;
  alertBox.lastChild.textContent='MISSILE · '+Math.ceil(range)+' m'+(dy>9?' · ABOVE':dy< -9?' · BELOW':'');
 }
 let nextBlock=0,blockSetup=null;
 function addAircraft(){
  const model=createHelicopter(true);
  model.name='Police air unit';
  const lamps=[-1,1].map(side=>{
   const light=new T.Mesh(cube,new T.MeshBasicMaterial({color:side<0?0xff2020:0x258aff}));
   light.position.set(side*1.27,1.55,0);light.scale.set(.24,.24,1.3);model.add(light);return light;
  });
  scene.add(model);model.visible=false;
  aircraft.push({model,lamps});
 }
 function addJet(){
  const model=new T.Group(),lamps=[];
  model.name='Police interceptor';
  function piece(x,y,z,w,h,d,color,shape=cube){
   const m=new T.Mesh(shape,new T.MeshStandardMaterial({color,roughness:.45}));
   m.scale.set(w,h,d);m.position.set(x,y,z);model.add(m);return m;
  }
  const sphere=new T.SphereGeometry(1,14,10);
  piece(0,1,0,1.12,1.04,8.8,0xd1dce6,sphere);
  piece(0,1.86,-2.85,.79,.66,2.3,0x173448,sphere);
  for(const side of [-1,1]){
   piece(side*1.03,1,2,1.03,1.45,8.9,0x405469);
   piece(side*3.55,1,.6,6.4,.29,2.7,0x9caecc).rotation.y=-side*.51;
   piece(side*3,1,5.8,4,.24,1.46,0x273d58).rotation.y=-side*.43;
   piece(side*1.6,2.62,5.3,.23,3.5,2.4,0x235ca6).rotation.set(.41,0,-side*.27);
   piece(side*4.6,.62,.94,.35,.36,3,0xe4eaf0);
   const lamp=new T.Mesh(cube,new T.MeshBasicMaterial({color:side<0?0xff233a:0x2789ff}));
   lamp.position.set(side*6.24,1.17,2.05);lamp.scale.set(.46,.26,1.16);lamps.push(lamp);model.add(lamp);
   const exhaust=piece(side*1.03,1,6.8,.44,.51,1.2,0xf67734,sphere);
   exhaust.material.emissive.setHex(0xff6210);
  }
  scene.add(model);model.visible=false;
  jets.push({model,lamps,yaw:0,jet:true});
 }
 function attack(unit,target,t,jet,dt){
  const pos=unit.model.position,range=pos.distanceTo(target);
  const fullSquad=p.wanted===5;
  if(!unit.sees||t>=hostileUntil||unit.cool>0||t<missileReady||range<(jet?62:12)||range>(jet?410:fullSquad?255:205))return false;
  const delay=fullSquad?2.4:3;
  unit.tracking=(unit.airFrame===airFrame-1?unit.tracking:0)+dt;
  unit.airFrame=airFrame;
  if(unit.tracking<delay){
   if(unit.tracking/delay>lockWarning){
    lockWarning=unit.tracking/delay;
    alertBox.hidden=false;
    alertBox.firstChild.style.transform='rotate('+(Math.atan2(pos.x-p.x,p.z-pos.z)-p.view)+'rad)';
    alertBox.lastChild.textContent='MISSILE LOCK · '+Math.floor(lockWarning*100)+'%';
   }
   return false;
  }
  unit.tracking=0;
  // Predict a short flight, then leave the projectile on that course so a
  // change in direction after the warning still works.
  const duration=(fullSquad?.94:1.12)+(jet?.14:0);
  const aim=target.clone().addScaledVector(new T.Vector3(p.vx,p.vy,p.vz),duration);
  // The smaller four-star squad aims more precisely. Five stars emphasizes volume.
  const error=(fullSquad?3.35:2.95)*Math.sin(t*1.77+(jet?1.2:0));
  aim.x+=Math.cos(p.yaw)*error;aim.z+=Math.sin(p.yaw)*error;
  fire(pos,aim,duration);
  missileReady=t+(fullSquad?1.32:1.95);
  unit.cool=jet?(fullSquad?3.1:3.9):(fullSquad?3.6:4.4);
  return true;
 }
 function jetPatrol(dt,t,target,flying){
  const fullSquad=p.wanted===5;
  if(p.mode!==2||p.crashed){
   for(const j of jets)j.model.visible=false;
   return false;
  }
  let firing=false;
  for(let i=0;i<(fullSquad?2:1);i++){
   if(!jets[i])addJet();
   const j=jets[i],m=j.model,v=m.position,side=i?-1:1;
   if(t<j.disabledUntil)continue;
   if(!m.visible||v.distanceTo(target)>1050){
    if(searching){m.visible=false;continue}
    const a=p.yaw+side*.57;
    v.set(target.x-315*Math.sin(a),target.y+50+i*34,target.z+315*Math.cos(a));
    v.y=Math.max(v.y,city.obstacle(v.x,v.z,9)+30);
    j.rounds=0;j.yaw=a;j.cool=1.15+i*.5;j.pass=0;m.visible=true;
   }
   j.cool-=dt;
   const range=v.distanceTo(target),lead=searching?0:Math.min(.92,range/(fullSquad?330:370));
   const dx=target.x+p.vx*lead-v.x,dz=target.z+p.vz*lead-v.z;
   if(range<58&&t>=j.pass)j.pass=t+1.16;
   const delta=Math.atan2(dx,-dz)-j.yaw;
   const turn=t<j.evadeUntil?side*1.36:t<j.pass?side*.22:clamp(Math.atan2(Math.sin(delta),Math.cos(delta))*2.7,fullSquad?-1.74:-1.48,fullSquad?1.74:1.48);
   j.yaw+=turn*dt;
   const speed=searching?105:clamp(Math.hypot(p.vx,p.vz)+range*.46,119,fullSquad?340:305);
   const sx=Math.sin(j.yaw),cz=-Math.cos(j.yaw);
   const x=v.x+sx*speed*dt,z=v.z+cz*speed*dt;
   const floor=Math.max(city.obstacle(x,z,7),city.ground(x,z))+12;
   let altitude=Math.max(floor,target.y+(t<j.pass?86:24+i*16));
   for(let k=1;k<=5;k++)altitude=Math.max(altitude,city.obstacle(x+sx*k*22,z+cz*k*22,8)+26);
   const climb=clamp((altitude-v.y)*2,-95,155);
   v.set(x,Math.max(floor,v.y+climb*dt),z);
   m.rotation.set(Math.atan2(climb,speed),-j.yaw,-turn*.48,'YXZ');
   j.lamps.forEach((l,n)=>l.visible=Math.floor(t*9)%2===n);
   if(flying&&!(t<j.evadeUntil)&&t>=j.pass&&dx*sx+dz*cz>Math.hypot(dx,dz)*(fullSquad?.79:.86)){
    if(attack(j,target,t,true,dt))firing=true;
   }
  }
  return firing;
 }
 function fire(pos,target,duration){
  let shot=shots.find(s=>!s.visible);
  if(!shot){
   shot=new T.Mesh(cube,new T.MeshBasicMaterial({color:0xff5738}));
   const trail=new T.Mesh(cube,new T.MeshBasicMaterial({color:0xffda88,transparent:true,opacity:.78}));
   trail.scale.set(.52,.52,3.8);trail.position.z=-2.4;shot.add(trail);
   shot.scale.set(.64,.64,2.6);
   scene.add(shot);shots.push(shot);
  }
  shot.visible=true;shot.position.copy(pos);shot.lookAt(target);
  shot.velocity=target.clone().sub(pos);
  shot.speed=shot.velocity.length()/duration;shot.duration=duration;
  shot.velocity.normalize().multiplyScalar(shot.speed);
  shot.previous=new T.Vector3(p.x,p.y+1.6,p.z);
  shot.travel=0;shot.fresh=true;
 }
 function airPatrol(dt,t){
  airFrame++;lockWarning=0;alertBox.hidden=true;
  const flying=!searching&&p.mode===2&&!p.grounded&&!p.crashed;
  const lead=Math.min(lost,2.6);
  const streetTarget=p.mode!==2||p.grounded;
  const goal=searching||streetTarget?{x:lastSeen.x+(lastSeen.vx||0)*lead,z:lastSeen.z+(lastSeen.vz||0)*lead,y:lastSeen.y}:p;
  const target=new T.Vector3(goal.x,goal.y+1.6,goal.z);
  let firing=jetPatrol(dt,t,target,flying);
  for(let i=0;i<(p.wanted===5?2:1);i++){
   if(!aircraft[i])addAircraft();
   const a=aircraft[i],m=a.model,v=m.position,side=i?-1:1;
   if(t<a.disabledUntil)continue;
   if(!m.visible||v.distanceTo(target)>650){
    v.set(goal.x+side*155,goal.y+65,goal.z+115);
    v.y=Math.max(v.y,city.obstacle(v.x,v.z,7)+15);
    m.visible=true;a.cool=2;a.rounds=0;
   }
   const angle=t*(streetTarget?.23:.32)+i*PI;
   const orbit=streetTarget?(searching?95+i*24:65+i*24):42;
   const intercept=flying?(p.wanted===5?.48:.34):0;
   const dodge=t<a.evadeUntil?side*32:0;
   const dx=goal.x+p.vx*intercept+orbit*Math.cos(angle)-v.x-dodge*Math.sin(angle);
   const dz=goal.z+p.vz*intercept+orbit*Math.sin(angle)-v.z+dodge*Math.cos(angle);
   const step=Math.min(dt*2.7,dt*(p.wanted===5?192:155)/Math.max(.01,Math.hypot(dx,dz)));
   const x=v.x+dx*step,z=v.z+dz*step;
   const floor=Math.max(city.obstacle(x,z,7),city.ground(x,z))+10;
   const height=Math.max(floor,goal.y+(flying?15:64),city.obstacle(x+dx*step*5,z+dz*step*5,7)+12);
   v.y+=clamp(height-v.y,-62*dt,86*dt);
   if(v.y>=floor){v.x=x;v.z=z}
   m.rotation.y=Math.atan2(v.x-goal.x,v.z-goal.z)+(searching?Math.sin(t*1.6+i)*1.35:0);
   m.userData.update(t);a.lamps.forEach((l,j)=>l.visible=Math.floor(t*8)%2===j);
   a.cool-=dt;
   if(flying&&!dodge&&attack(a,target,t,false,dt))firing=true;
  }
  if(flying)status.textContent+=firing?' · Missile launched':' · Air pursuit';
  else if(airWatching)status.textContent+=' · Air unit tracking';
  else if(aircraft.some(a=>a.model.visible))status.textContent+=now-airLostAt<4?' · Air unit lost sight':' · Air unit sweeping';
  for(const s of shots){
   if(!s.visible)continue;
   if(!flying){s.visible=false;continue}
   if(s.fresh){s.fresh=false;warn(s,s.position.distanceTo(target));continue}
   const steps=Math.ceil((dt*s.speed+s.previous.distanceTo(target))/1.5);
   const center=new T.Vector3();
   for(let j=0;j<steps;j++){
    const v=s.position.addScaledVector(s.velocity,dt/steps);
    s.travel+=s.speed*dt/steps;
    if(s.travel>(s.duration+.18)*s.speed||city.obstacle(v.x,v.z,.2)>=v.y||city.ground(v.x,v.z)>v.y){s.visible=false;break}
    center.lerpVectors(s.previous,target,(j+1)/steps);
    if(v.distanceToSquared(center)<5.76){s.visible=false;alertBox.hidden=true;shootDown();return}
   }
   s.previous.copy(target);
   if(s.visible){
    const delta=s.position.clone().sub(target);
    warn(s,delta.length());
   }
  }
 }
 const blockTiers={
  3:{lead:8,delay:15,hold:18,width:2.5,spacing:8},
  4:{lead:8.8,delay:11,hold:23,width:2.9,spacing:10},
  5:{lead:9.5,delay:8,hold:29,width:3.25,spacing:13}
 };
 // Each cruiser carries a five-metre section on the approach side.
 const tooth=new T.ConeGeometry(.12,.34,4),steel=new T.MeshStandardMaterial({color:0xe3e7ec});
 const yellow=new T.MeshBasicMaterial({color:0xffbd18}),black=new T.MeshBasicMaterial({color:0x181a20});
 function spikeStrip(){
  const strip=new T.Group();
  for(let j=-7;j<=7;j++){
   const base=new T.Mesh(cube,j%2?yellow:black);
   base.scale.set(.48,.065,1/3);base.position.set(6,.055,j/3);
   const tip=new T.Mesh(tooth,steel);tip.position.set(6,.25,j/3);
   strip.add(base,tip);
  }
  return strip;
 }
 function beginStrip(car,t){
  const o=exitCruiser(car,1,t);
  if(!o)return;
  car.blockDeploy=o.stripDuty=true;
  o.stripDeadline=t+7;
  const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
  const beside=(x,z)=>new T.Vector3(car.x+x*c-z*s,car.y,car.z+x*s+z*c);
  o.stripGoal=beside(5.5,0);
  o.coverPath=[beside(1.85,-3.35),beside(-1.85,-3.35),beside(-1.85,0)];
  o.coverIndex=0;
  if(!o.bundle){
   o.bundle=new T.Mesh(cube,yellow);
   o.bundle.scale.set(.17,.2,.41);
   o.bundle.position.set(.04,-.06,-.12);
   o.model.sockets.hands[1].add(o.bundle);
  }
  o.bundle.visible=false;
 }
 function returnFromStrip(car){
  const o=car.driver;
  car.blockDeploy=false;
  if(car.strip&&!car.blockUntil)car.strip.visible=false;
  o.bundle.visible=false;
  if(o.phase==='exit'||o.phase==='down'){
   if(o.phase==='exit')stow(o);
   return;
  }
  if(o.phase!=='stripCover'&&o.phase!=='stripHold')o.coverIndex=-1;
  o.phase='stripReturn';
 }
 function deployStrip(o,t,dt){
  const {car,model}=o,v=model.position;
  if(!car.model.visible){stow(o);return}
  if(car.blockDeploy&&t>o.stripDeadline)returnFromStrip(car);
  if(o.phase==='stripPlace'){
   const progress=clamp((t-o.since)/.95,0,1);
   const crouch=Math.sin(Math.PI*progress);
   model.userData.update(t,dt,0,0,{crouch});
   model.sockets.chest.rotation.x-=crouch*.4;
   if(progress>=.4){
    if(!car.strip){car.strip=spikeStrip();car.model.add(car.strip)}
    o.bundle.visible=false;
    car.strip.visible=true;
    car.strip.scale.z=(car.stripWidth/2.5)*(.1+.9*T.MathUtils.smoothstep(progress,.4,.95));
   }
   if(progress<1)return;
   const tier=blockTiers[p.wanted]??blockTiers[3];
   car.blockUntil=t+tier.hold;
   nextBlock=elapsed+tier.delay;
   car.blockDeploy=false;
   o.phase='stripCover';
   return;
  }
  if((o.phase==='stripCover'||o.phase==='stripHold')&&!car.blockUntil){
   o.coverIndex=Math.min(o.coverIndex-1,o.coverPath.length-2);
   returnFromStrip(car);
  }
  if(o.phase==='stripHold'){
   const facing=car.yaw+PI/2+model.rotation.y;
   model.rotation.y-=clamp(Math.atan2(Math.sin(facing),Math.cos(facing)),-dt*6,dt*6);
   model.userData.update(t,dt,0,0,{crouch:1});
   return;
  }
  const takingCover=o.phase==='stripCover',returning=o.phase==='stripReturn';
  const goal=takingCover?o.coverPath[o.coverIndex]:returning?(o.coverPath[o.coverIndex]||o.home):o.stripGoal;
  if(Math.hypot(goal.x-v.x,goal.z-v.z)<.25){
   if(takingCover){
    o.coverIndex++;
    if(o.coverIndex===o.coverPath.length)o.phase='stripHold';
   }else if(returning&&o.coverIndex>=0)o.coverIndex--;
   else{o.phase=returning?'enter':'stripPlace';o.since=t}
   return;
  }
  const moving=officerStep(o,goal,t<o.stun?0:3.65,dt,t);
  model.userData.update(t,dt,moving);
  life.footAudio.push({x:v.x,y:v.y,z:v.z,ped:o,speed:moving});
 }
 function spikes(b,dt){
  if(p.mode!==1||!p.grounded||Math.abs(p.y-b.y)>1.1)return;
  const c=Math.cos(b.yaw),s=Math.sin(b.yaw),pc=Math.cos(p.yaw),ps=Math.sin(p.yaw);
  const motionX=p.vx*dt,motionZ=p.vz*dt;
  const width=b.stripWidth??2.5;
  let mask=p.flatTires?p.tireMask||15:0;
  for(const axle of [1,-1])for(const side of [-1,1]){
   const bit=(side<0?1:2)<<(axle<0?2:0);
   if(mask&bit)continue;
   const x=p.x-b.x+pc*side*.87+ps*axle*1.42;
   const z=p.z-b.z+ps*side*.87-pc*axle*1.42;
   const depth=x*c+z*s-6,across=x*s-z*c;
   const advance=motionX*c+motionZ*s;
   const ahead=advance?clamp(depth/advance,0,1):0;
   if(Math.abs(depth-advance*ahead)<.31&&Math.abs(across-(motionX*s-motionZ*c)*ahead)<width+.12)mask|=bit;
  }
  if(mask){p.flatTires=true;p.tireMask=mask}
 }
 function planRoadblock(speed){
  const available=units.filter(car=>car.index>0&&car!==lead&&car.model.visible&&!car.parked&&!car.blockUntil&&!car.blockDeploy&&
   !car.engineOut&&!car.damageParts?.flat&&car.stuck<.5&&now>=(car.disabledUntil||0));
  if(!available.length)return null;
  const yaw=Math.atan2(lastSeen.vx,-lastSeen.vz);
  const tier=blockTiers[p.wanted];
  const dx=Math.sin(yaw),dz=-Math.cos(yaw);
  const distanceAhead=clamp(speed*tier.lead,105,290);
  for(const offsetAhead of [0,30,-24,60,-48,90,-72]){
   const distance=distanceAhead+offsetAhead;
   if(distance<65)continue;
   const x=lastSeen.x+distance*dx,z=lastSeen.z+distance*dz;
   const road=city.nearest(x,z,yaw);
   if(!road||Math.hypot(road.x-x,road.z-z)>10||Math.abs(Math.cos(road.yaw-yaw))<.94)continue;
   const orders=[];
   for(const offset of [0,tier.spacing]){
    const X=road.x+offset*dx,Z=road.z+offset*dz;
    const y=city.ground(X,Z,lastSeen.y);
    const approach={x:X-3*Math.cos(yaw),y,z:Z-3*Math.sin(yaw)};
    if(y<0||Math.abs(y-lastSeen.y)>6||city.obstacle(X,Z,2.5)>y||city.obstacle(approach.x,approach.z,1.1)>y)continue;
    const route=navigationNetwork(city)(approach,false);
    const cap=easy()?.top??18+p.wanted*9;
    let best=cap*Math.max(0,(distance+offset)/speed-2),order;
    for(const car of available){
     if(orders.some(o=>o.car===car))continue;
     const nearby=Math.hypot(car.x-X,car.z-Z)<8;
     const path=nearby?[]:route(car);
     if(!path||path.length&&Math.hypot(path.at(-1).x-approach.x,path.at(-1).z-approach.z)>10)continue;
     const waypoints=[...path.slice(0,-1),approach];
     let length=0,previous=car;
     for(const point of waypoints){
      length+=Math.hypot(point.x-previous.x,point.z-previous.z);previous=point;
     }
     if(length<best){
      best=length;order={car,path:waypoints,slot:{x:X,y,z:Z},index:0,parking:false};
     }
    }
    if(order){order.width=tier.width;orders.push(order)}
   }
   if(orders.length)return {road,yaw,orders};
  }
  return null;
 }
 function clearBlock(car){
  car.blockOrder=null;car.blockUntil=0;
  if(car.strip)car.strip.visible=false;
 }
 function roadblock(t,dt){
  const speed=Math.hypot(lastSeen.vx,lastSeen.vz);
  const eligible=p.wanted>=3&&(!easy()||elapsed>=10)&&!searching&&p.mode===1&&p.grounded&&!p.crashed&&speed>4;
  if(blockSetup){
   const {road,yaw,orders}=blockSetup;
   const dx=road.x-lastSeen.x,dz=road.z-lastSeen.z;
   const ahead=dx*Math.sin(yaw)-dz*Math.cos(yaw);
   const lateral=dx*Math.cos(yaw)+dz*Math.sin(yaw);
   const heading=Math.atan2(lastSeen.vx,-lastSeen.vz);
   if(!eligible||ahead<12||Math.abs(lateral)>18||Math.cos(heading-yaw)<.85||
      orders.every(({car})=>!car.blockOrder&&!car.blockDeploy)){
    for(const {car} of orders){
     car.blockOrder=null;
     if(car.blockDeploy)returnFromStrip(car);
    }
    blockSetup=null;nextBlock=Math.max(nextBlock,elapsed+3);
   }
  }
  const activeAhead=units.some(car=>car.blockUntil&&(p.wanted<5||
   (car.x-lastSeen.x)*lastSeen.vx+(car.z-lastSeen.z)*lastSeen.vz>0));
  if(eligible&&!blockSetup&&elapsed>=nextBlock&&!activeAhead){
   nextBlock=elapsed+1;
   blockSetup=planRoadblock(speed);
   if(blockSetup)for(const order of blockSetup.orders){
    order.yaw=blockSetup.yaw+PI/2;order.car.blockOrder=order;order.car.stripWidth=order.width;order.car.intercept=null;
   }
  }
  if(blockSetup){
   const note=blockSetup.orders.some(({car})=>car.blockDeploy)?'Officers laying spike strips':'Roadblock units en route';
   status.textContent+=' · '+note;
   p.roadblockNote=note;
  }
  let nearest=Infinity;
  for(const car of units){
   if(!car.blockUntil)continue;
   const distance=Math.hypot(p.x-car.x,p.z-car.z);
   if(!car.model.visible||t>car.blockUntil||distance>280){clearBlock(car);continue}
   spikes(car,dt);
   if(distance<55)life.nearby.push(car);
   if((car.x-p.x)*p.vx+(car.z-p.z)*p.vz>0)nearest=Math.min(nearest,distance);
  }
  if(p.mode===1&&nearest<Infinity){
   p.roadblockNote='Spike strips · '+Math.round(nearest)+' m';
   status.textContent+=' · '+p.roadblockNote;
  }
 }
 let pending=null,witnessVoice=null,shockUntil=0,shopVisit=null,investigation=null,nextIncident=0,indoorShelter=null;
 function reset(keepOfficer=null){
  fastDriveTime=0;gunThreat=null;pullOverAt=null;trafficStop=fledStop=ticketOffered=false;citation=null;receiptUntil=0;ticketCard.hidden=true;
  witnessVoice=null;nextCivil=0;shopVisit=indoorShelter=null;p.chaseNote=p.roadblockNote='';investigation=null;nextIncident=0;
  holdUntil=immuneUntil=nextVoice=shockUntil=0;releaseGrab();shock.hidden=true;p.stagger=0;wasSearching=false;
  airFrame++;hostileUntil=0;airWatching=false;airLostAt=-Infinity;scanId++;recognition=0;pending=blockSetup=null;p.responder=null;p.sirenDistance=Infinity;
  if(p.policeCars)p.policeCars.length=0;
  if(p.plane?.stolen)p.plane.reported=false;
  armor.hidden=true;armorUntil=0;
  missileReady=lost=report=contact=0;cones.length=0;searching=hidden=false;alertBox.hidden=true;
  for(const a of [...aircraft,...jets]){a.model.visible=false;a.evadeUntil=a.evadeReady=0}
  for(const shot of shots)shot.visible=false;
  for(const o of officers)if(o!==keepOfficer)stow(o);
  checkedSites.clear();
  lead=interceptor=null;nextAssignment=backupUntil=reserveAt=0;reserveRequested=false;
  burst=quiet=caution=p.crimeScore=p.wanted=0;elapsed=nextBlock=0;trail.length=0;
  for(const car of units){
   car.departure=null;car.respondAt=0;
   releaseLocalPatrol(car);
   if(car===keepOfficer?.car)continue;
   clearBlock(car);
   car.model.visible=car.parked=car.stopping=car.sees=false;car.reconsider=0;car.intercept=null;car.nextIntercept=0;
   const index=life.nearby.indexOf(car);
   if(index>=0)life.nearby.splice(index,1);
  }
  bestBadge.hidden=status.hidden=!p.police;
  status.textContent='Police patrol';
 }
 function enable(on){
  if(!on&&p.lifeMode&&p.police)return;
  on=p.lifeMode||on;
  p.police=on;
  if(on)while(units.length<regularCruisers)units.push(cruiser(units.length));
  reset();
 }
 function trigger(stars=2,repeat=true){
  if(!repeat&&burst>0)return;
  const reported=reportCrime((repeat?[0,10,22,32,55,85]:[0,10,14,20,30,50])[stars]);
  if(reported&&!repeat)burst=stars===1?1.7:.75;
 }
 function reportMurder(){
  if(p.wanted<2)alarm(2);
 }
 p.reportMurder=reportMurder;
 p.reportCrime=reportCrime;
 function seesStreetCrime(a,range){
   if(a.ped?.impact||a.ped?.gang||a.ped?.driver)return false;
   const dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz);
   if(d>range||Math.abs(a.y-p.y)>5)return false;
   if(a.fx!=null&&dx*a.fx+dz*a.fz<d*.26)return false;
   for(let i=.45;i<d-.15;i+=.6){
    const f=i/d,x=a.x+dx*f,z=a.z+dz*f,y=a.y+(p.y-a.y-(p.eyeDrop||0))*f+1.5;
    if(city.obstacle(x,z,.06)>y||city.ground(x,z,y)>y)return false;
   }
   return true;
 }
 function witnessLoot(){
  let caller=null;
  for(const a of life.footTargets){
   if(!a.ped||a.ped.guard||!seesStreetCrime(a,21))continue;
   const calls=!caller&&p.police&&!p.wanted&&!pending&&Math.random()<.24;
   if(calls)caller=a;
   a.ped.panic={start:now,until:now+6,x:a.x,z:a.z,fromX:p.x,fromZ:p.z,walkAway:true};
  }
  if(!caller)return;
  queueWitnessVoice(caller.ped,5);
  const spot={x:p.x,y:p.y,z:p.z,yaw:p.yaw,vx:0,vz:0,...description()};
  queueReport(limits[0]-(p.crimeScore||0),4.5,spot,true);
 }
 function crimeSight(strictFacing){
  let observer=null;
  const seen=scan(true,0,strictFacing,(unit,street,distance)=>{
   if(!observer||distance<observer.distance)observer={unit,street,distance};
  });
  return {seen,observer};
 }
 function reportCrime(points,alarm=false,clerk=null,confirmed=false,minDelay=0,offense=null,strictFacing=false){
  if(p.crashed||!p.health||(!confirmed&&!city.real&&inHideout(p)))return false;
  // A clerk who was directly confronted witnessed the robbery inside.
  // A vehicle alarm or a gunshot alone cannot identify the player.
  const sight=p.police&&!confirmed?crimeSight(strictFacing):null;
  const seen=p.police&&(confirmed||!clerk&&sight?.seen);
  const witnesses=clerk||confirmed?[]:life.footTargets.filter(a=>seesStreetCrime(a,43));
  if(witnesses.length){
   for(const a of witnesses){
    if(!a.ped||a.ped.panic?.until>now)continue;
    const run=Math.random()<.71;
    a.ped.panic={start:now,until:now+3+Math.random()*3,run,x:a.x,z:a.z,fromX:p.x,fromZ:p.z};
   }
   if(!witnessVoice&&now>=nextCivil){
    let speaker,d=Infinity;
    for(const a of witnesses){
     const distance=Math.hypot(a.x-p.x,a.z-p.z);
     if(distance<d){speaker=a;d=distance}
    }
    const lines=p.police?[0,1,3,4,5,6,7]:[0,3,4,6,7];
    queueWitnessVoice(speaker.ped,lines[Math.floor(Math.random()*lines.length)]);
   }
  }
  if(sight?.observer){
   confirmCrime(points,offense,sight.observer);
   return true;
  }
  if(!p.police||!seen&&!clerk&&!witnesses.length)return false;
  const delay=Math.max(minDelay,seen?.85:4.5);
  // Only report what the witness saw, even if the player leaves before dispatch.
  const spot={x:p.x,y:p.y,z:p.z,yaw:p.yaw,vx:0,vz:0,...description()};
  queueReport(points,delay,spot,alarm,offense);
  return true;
 }
 function confirmCrime(points,offense,{unit,street}){
  const spot={x:p.x,y:p.y,z:p.z,yaw:p.yaw,vx:p.vx||0,vz:p.vz||0,...description(true)};
  investigation=null;
  dispatch({points,spot,offense},true,unit);
  if(!p.wanted)return;
  plateRead=p.mode===1;
  remember();
  contact=pursuitGrace();
  lost=0;searching=false;
  if(street||unit.airport)joinPatrol(unit,street);
  else if(!unit.onFoot)unit.departure=null;
 }
 function reportPatrolCollision(other){
  if(!other||!p.police||!p.health||p.crashed||p.ride)return false;
  const street=other.car&&life.patrols.find(unit=>unit.car===other.car);
  const local=street||security.find(unit=>unit===other&&unit.model.visible);
  const responder=units.find(unit=>unit===other&&unit.model.visible);
  if(!local&&!responder)return false;
  investigation=null;
  if(!p.wanted){
   const spot={x:p.x,y:p.y,z:p.z,yaw:p.yaw,vx:p.vx||0,vz:p.vz||0,...description(true)};
   dispatch({points:limits[0],spot,offense:citations.collision});
  }
  plateRead=p.mode===1;
  remember();
  contact=pursuitGrace();
  lost=0;searching=false;
  if(local)joinPatrol(local,!!street);
  if(responder){responder.departure=null;responder.sees=true}
  return true;
 }
 function streetIncident(source,kind,strength,responsible=true){
  if(!p.police||!p.health)return;
  const gunfire=kind==='gunfire',crash=kind==='crash';
  if(gunfire&&responsible&&!p.crashed&&p.mode<2){
   gunThreat={x:source.x,y:p.y,z:source.z,until:now+7};
  }
  if(responsible&&!p.crashed&&now>=nextIncident){
   const points=gunfire?10:crash&&strength>.32?4:0;
   if(points&&reportCrime(points,false,null,false,0,gunfire?citations.shooting:citations.collision,true)){
    nextIncident=now+(gunfire?1.7:3);
    return;
   }
  }
  if(p.wanted||pending||investigation||now<nextIncident)return;
  const radius=gunfire?98:crash?19+60*strength:112;
  const hear=at=>life.incidentSignal(source,at,radius)>.2;
  let heard=life.patrols.find(hear);
  if(!heard)for(const list of [units,officers,security]){
   const observer=list.find(unit=>unit.model.visible&&!unit.parked&&(!unit.onFoot||unit.hp)&&hear(unit.model.position));
   if(observer){heard={yaw:observer.yaw??-observer.model.rotation.y};break}
  }
  if(!heard)return;
  // A sound gives dispatch a location. A visual report supplies a suspect.
  const spot={x:source.x,y:source.y,z:source.z,yaw:heard.yaw||0};
  investigation={spot,kind,ready:now+1.2,until:now+19,route:null};
  nextIncident=now+1.7;
 }
 function queueReport(points,delay,spot,alarm=false,offense=null){
  if(!pending)pending={left:delay,points:0,spot};
  if(delay<=pending.left){pending.left=delay;pending.spot=spot}
  if(offense&&(!pending.offense||offense.fine>pending.offense.fine))pending.offense=offense;
  pending.points=alarm?Math.max(pending.points,points):pending.points+points;
 }
 function driverReport(car,collision=false){
  const spot={x:car.x,y:car.y-.88,z:car.z,yaw:car.yaw,vx:0,vz:0,...description()};
  return ()=>{if(p.police&&p.health&&!p.crashed)queueReport(10,1,spot,false,collision?citations.collision:citations.theft)};
 }
 function queueWitnessVoice(ped,reply=null){
  if(witnessVoice||now<nextCivil||!p.health||p.crashed)return;
  witnessVoice={ped,reactionAt:now+.15,replyAt:now+2+Math.random()*.4,reply,reacted:false};
  nextCivil=now+4.5;
 }
 // Witnesses work through different shouts before any of them comes round again.
 let cries=[],lastCry=-1;
 function nextCry(reply){
  if(!cries.some(i=>i!==reply&&i!==lastCry))cries=[0,2,3,4,6,7,8,9,10];
  const choices=cries.filter(i=>i!==reply&&i!==lastCry);
  return lastCry=choices[Math.floor(Math.random()*choices.length)];
 }
 function updateWitnessVoice(t){
  if(!witnessVoice)return;
  const cue=witnessVoice;
  if(!p.health||p.crashed||t>cue.replyAt+1||cue.ped?.impact){
   witnessVoice=null;return;
  }
  if(t<cue.reactionAt)return;
  const speaker=life.footTargets.find(a=>a.ped===cue.ped);
  if(!speaker){witnessVoice=null;return}
  const distance=Math.hypot(speaker.x-p.x,speaker.y-p.y,speaker.z-p.z);
  if(distance>43)return;
  if(!cue.reacted&&t<=cue.reactionAt+.5){
   cue.first??=nextCry(cue.reply);
   cue.reacted=line('civilian',cue.first,distance,speaker);
   if(cue.reacted)cries.splice(cries.indexOf(cue.first),1);
  }
  const policeCall=cue.reply===1||cue.reply===5;
  if(cue.reply===null||policeCall&&!p.police){
   if(cue.reacted||t>cue.reactionAt+.5)witnessVoice=null;
  }else if(t>=cue.replyAt&&line('civilian',cue.reply,distance,speaker)){
   witnessVoice=null;
  }
 }
 function reportPickpocket(witness){
  return reportCrime(10,false,witness,false,3.5,citations.pickpocket);
 }
 function reportCarjacking(driver,t){
  const delay=13;
  reportCrime(10,false,driver,false,delay,citations.theft);
  if(pending?.offense===citations.theft&&p.parkedVehicle){
   const car=vehicle();
   if(car)Object.assign(pending.spot,{mode:1,vehicle:{...car}});
  }
  return {reportedAt:t+delay,originalPlate:p.parkedVehicle?.plate||null};
 }
 function dispatch({points,spot,offense},charge=true,observer=null){
  if(offense&&(!citation||offense.fine>citation.fine))citation=offense;
  const previous=p.wanted;
  quiet=0;
  p.crimeScore=Math.min(999,p.crimeScore+points);
  p.wanted=limits.filter(n=>n<=p.crimeScore).length;
  if(!p.wanted){caution=6;return}
  if(charge&&previous!==p.wanted)p.penalty?.(p.wanted);
  if(!previous){elapsed=0;trail.length=0;nextAssignment=0}
  if(!previous||searching){
   checkedSites.clear();
   Object.assign(lastSeen,{indoorRegister:false,look:null,mode:null,vehicle:null,storeSite:null,storeIdentity:null},spot);report=contact=lost=0;searching=true;
   for(const car of units){car.inspected=false;car.searchTarget=null;car.searchRoute=null;car.inspection=null;car.searchPass=0;car.intercept=null;car.nextIntercept=0;}
  }
  if(!previous){
   const first=units[0];
   if(first.departure)first.departure=null;
   else if(first!==observer)spawn(first);
  }
  if(p.wanted>previous){
   for(let i=Math.max(1,roster(previous));i<roster();i++){
    const car=units[i];
    if(!car.model.visible&&!car.respondAt)car.respondAt=now+2+i*.8;
   }
   if(roster()>1)announceBackup(units[0].model.visible?units[0]:spot);
  }
 }
 function spawnBlocked(x,y,z){
  const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
  const step=Math.max(2,d/24);
  for(let n=step;n<d-1;n+=step){
   const f=n/d,sx=p.x+dx*f,sz=p.z+dz*f,sy=p.y+1.6+(y+1.1-(p.y+1.6))*f;
   if(city.obstacle(sx,sz,.12)>sy)return true;
  }
  return false;
 }
 function spawnClear(x,z,playerSpeed,fx,fz,driving){
  const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
  const minDist=driving?Math.max(48,Math.min(150,playerSpeed*1.8)):24;
  if(d<minDist)return false;
  if(driving&&playerSpeed>12){
   const ahead=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);
   const clearAhead=Math.max(120,Math.min(340,playerSpeed*3.2));
   if(ahead>-10&&side<18+Math.max(0,ahead)*.28&&d<clearAhead)return false;
  }
  return true;
 }
 function spawn(car,anchor=lastSeen){
  if(now<car.disabledUntil)return;
  // The lead cruiser approaches the report directly. Backup can enter
  // from either side of the reported street.
  const side=car.index%2?1:-1;
  const offset=car.index?side*(42+Math.floor((car.index-1)/2)*42):0;
  const driving=p.mode===1&&!p.crashed;
  const vel=driving?Math.hypot(p.vx||0,p.vz||0):0;
  const playerSpeed=driving?(vel||Math.abs(p.speed||0)):0;
  const fx=vel>2?p.vx/vel:Math.sin(p.yaw||0);
  const fz=vel>2?p.vz/vel:-Math.cos(p.yaw||0);
  const chaseAnchor=anchor===lastSeen&&!searching;
  const base=chaseAnchor&&driving?Math.max(28+car.index*17,Math.min(180,playerSpeed*1.9)):28+car.index*17;
  const offsets=car.index?[offset,-offset,0]:[0,42,-42];
  const stepDist=chaseAnchor&&driving?14:9;
  for(const off of offsets){
   const road=city.nearest(anchor.x+Math.cos(anchor.yaw)*off,anchor.z+Math.sin(anchor.yaw)*off,anchor.yaw);
   if(!road)continue;
   const dir=Math.cos(road.yaw-anchor.yaw)>=0?1:-1;
   const yaw=dir===1?road.yaw:road.yaw+Math.PI;
   for(let n=0;n<12;n++){
    const distance=base+n*stepDist;
    const x=road.x-Math.sin(yaw)*distance,z=road.z+Math.cos(yaw)*distance;
    if(!spawnClear(x,z,chaseAnchor?playerSpeed:0,fx,fz,driving))continue;
    if(units.some(other=>other!==car&&other.model.visible&&Math.hypot(x-other.x,z-other.z)<8))continue;
    if(security.some(other=>!other.onPursuit&&other.model.visible&&Math.hypot(x-other.x,z-other.z)<8))continue;
    if(life.nearby.some(other=>Math.hypot(x-other.x,z-other.z)<7))continue;
    const y=city.ground(x,z,anchor.y);
    if(chaseAnchor&&driving&&p.grounded&&Math.abs(y-(anchor.y??0))>10)continue;
    if((y<0&&!tunnelAt(x,z))||city.obstacle(x,z,2)>y||(!city.real&&inHideout({x,y,z})))continue;
    const d=Math.hypot(x-p.x,z-p.z);
    if(d<220&&life.inCamera?.(x,y+.9,z,4)&&!spawnBlocked(x,y,z))continue;
    if(car.driver?.phase)stow(car.driver);
    vehicleDamage.reset(car,car.model);
    const cap=easy()?.top??18+p.wanted*9;
    const spawnSpeed=chaseAnchor&&driving?clamp(Math.max(12,Math.min(playerSpeed*.85,cap)),12,cap):12;
    Object.assign(car,{x,y,z,yaw,hp:car.maxHP,speed:spawnSpeed,delay:0,stuck:0,flat:0});
    car.inspected=car.sees=car.stopping=false;car.searchTarget=null;car.searchRoute=null;car.inspection=null;car.searchPass=0;car.intercept=null;car.nextIntercept=0;
    car.model.position.set(x,y,z);car.model.rotation.y=-yaw;
    car.model.visible=true;return;
   }
  }
 }
 function searchWaypoint(car,goal){
  const cached=car.searchRoute;
  if(cached?.goal!==goal||Math.hypot(cached.x-goal.x,cached.z-goal.z)>12){
   const dx=goal.x-car.x,dz=goal.z-car.z,d=Math.hypot(dx,dz);
   let blocked=false;
   for(let i=3;i<d-2;i+=4){
    const f=i/d,x=car.x+dx*f,z=car.z+dz*f,y=car.y+((goal.y??car.y)-car.y)*f;
    if(city.obstacle(x,z,1.05)>y+.22||Math.abs(city.ground(x,z,y)-y)>1){blocked=true;break}
   }
   const route=blocked?navigationNetwork(city)(goal,false)?.(car):null;
   const end=route?.at(-1);
   const path=end&&Math.hypot(end.x-goal.x,end.z-goal.z)<30?route.slice(1):[];
   car.searchRoute={goal,path,index:0,x:goal.x,z:goal.z};
  }
  const route=car.searchRoute;
  while(route.index<route.path.length&&Math.hypot(route.path[route.index].x-car.x,route.path[route.index].z-car.z)<4)route.index++;
  return route.path[route.index]??goal;
 }
 function inspectionSite(car,heading){
  const options=[];
  for(const entrance of entrances()){
   if(entrance.kind!=='Garage'||Math.hypot(entrance.x-lastSeen.x,entrance.z-lastSeen.z)>68)continue;
   if(Math.abs(entrance.y-lastSeen.y)>3)continue;
   const x=entrance.x+Math.sin(entrance.yaw||0)*2,z=entrance.z-Math.cos(entrance.yaw||0)*2;
   if(footing(x,z,entrance.y)!==null)options.push({x,z,y:entrance.y,label:'Checking a garage'});
  }
  for(const angle of [heading+.9,heading-.9,heading+1.57]){
   const x=lastSeen.x+Math.sin(angle)*18,z=lastSeen.z-Math.cos(angle)*18;
   const y=footing(x,z,lastSeen.y);
   if(y===null)continue;
   const verge=city.obstacle(x+Math.cos(angle)*1.7,z+Math.sin(angle)*1.7)>y+1||
    city.obstacle(x-Math.cos(angle)*1.7,z-Math.sin(angle)*1.7)>y+1;
   if(verge)options.push({x,y,z,label:'Checking an alley'});
  }
  options.sort((a,b)=>Math.hypot(a.x-car.x,a.z-car.z)-Math.hypot(b.x-car.x,b.z-car.z));
  for(const option of options){
   option.key=Math.round(option.x/4)+','+Math.round(option.z/4);
   if(checkedSites.has(option.key))continue;
   const road=city.nearest(option.x,option.z,heading);
   if(road&&Math.hypot(road.x-option.x,road.z-option.z)<17)return {road,site:option};
  }
  return null;
 }
 function searchTarget(car,t){
  if(!car.inspected){
   if((!lead||car===lead)&&Math.hypot(lastSeen.x-car.x,lastSeen.z-car.z)>=10)return searchWaypoint(car,lastSeen);
   car.inspected=true;
  }
  const target=car.searchTarget;
  if(car.inspection&&target&&t<car.nextSearch&&Math.hypot(target.x-car.x,target.z-car.z)<7)return target;
  if(target&&t<car.nextSearch&&Math.hypot(target.x-car.x,target.z-car.z)>7)return searchWaypoint(car,target);
  const pass=car.searchPass++;
  const heading=lastSeen.yaw+((car.index*2+pass*3)%9)*Math.PI*2/9;
  const radius=36+(car.index%2)*15+Math.min(3,pass)*14;
  const x=lastSeen.x+Math.sin(heading)*radius,z=lastSeen.z-Math.cos(heading)*radius;
  car.nextSearch=t+9;
  const check=pass%2===0&&!units.some(unit=>unit!==car&&(unit.inspection||unit.driver?.inspection))?inspectionSite(car,heading):null;
  car.inspection=check?.site??null;
  car.searchTarget=check?.road??city.nearest(x,z,heading)??lastSeen;
  return searchWaypoint(car,car.searchTarget);
 }
 function coordinate(t,seen){
  if(seen&&p.wanted>=2&&elapsed>=7&&!reserveRequested&&roster()<regularCruisers){
   reserveRequested=true;reserveAt=t+3.8;
   announceBackup(units.find(car=>car.sees&&car.model.visible)??lastSeen);
  }
  if(t<nextAssignment)return;
  nextAssignment=t+1.35;
  const available=units.filter(car=>car.model.visible&&!car.departure&&!car.blockOrder&&!car.blockUntil&&
   !car.blockDeploy&&!car.parked&&!car.engineOut&&!car.damageParts?.flat&&car.stuck<1);
  const distance=car=>Math.hypot(car.x-lastSeen.x,car.z-lastSeen.z);
  available.sort((a,b)=>(distance(a)-(a.sees?24:0))-(distance(b)-(b.sees?24:0)));
  lead=available[0]??null;
  const side=lastSeen.vx||0,forward=lastSeen.vz||0,magnitude=Math.hypot(side,forward)||1;
  const flank=car=>Math.abs((car.x-lastSeen.x)*forward-(car.z-lastSeen.z)*side)/magnitude;
  const choices=available.slice(1).filter(car=>distance(car)<240);
  choices.sort((a,b)=>(flank(b)-distance(b)*.3)-(flank(a)-distance(a)*.3));
  const previous=interceptor;
  interceptor=!searching&&choices.includes(previous)&&previous.intercept?previous:choices[0]??null;
  if(previous&&previous!==interceptor)previous.intercept=null;
 }
 function interceptTarget(car,t,distance){
  const speed=Math.hypot(lastSeen.vx,lastSeen.vz);
  if(p.wanted<2||(lead?car!==interceptor:car.index!==1)||searching||lastSeen.mode!==1||p.mode!==1||p.crashed||speed<9||
     distance>260||car.stuck>.75||car.engineOut||car.damageParts?.flat){
   car.intercept=null;return null;
  }
  const x=lastSeen.vx/speed,z=lastSeen.vz/speed;
  const active=car.intercept;
  if(active){
   const ahead=(active.goal.x-lastSeen.x)*x+(active.goal.z-lastSeen.z)*z;
   if(t<active.until&&ahead>2&&x*active.x+z*active.z>.78){
    while(active.index<active.path.length-1&&Math.hypot(active.path[active.index].x-car.x,active.path[active.index].z-car.z)<5)active.index++;
    return active.path[active.index];
   }
   car.intercept=null;
  }
  if(distance<18||t<(car.nextIntercept||0))return null;
  car.nextIntercept=t+2.5;
  const horizon=8;
  const destination={x:lastSeen.x+lastSeen.vx*horizon,y:lastSeen.y,z:lastSeen.z+lastSeen.vz*horizon};
  const path=navigationNetwork(city)(destination,false)(car);
  if(!path||path.length<3)return null;
  const goal=path.at(-1);
  if(Math.hypot(goal.x-destination.x,goal.z-destination.z)>24)return null;
  let length=Math.hypot(path[0].x-car.x,path[0].z-car.z),alternate=false;
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i];
   length+=Math.hypot(b.x-a.x,b.z-a.z);
   if(Math.abs((b.x-lastSeen.x)*z-(b.z-lastSeen.z)*x)>16)alternate=true;
  }
  const cap=easy()?.top??18+p.wanted*9;
  if(!alternate||length>cap*(horizon+1.5))return null;
  car.intercept={path,goal,index:0,until:t+horizon+2,x,z};
  return path[0];
 }
 function observeShop(shop){
  if(shopVisit?.shop===shop)return;
  if(!shop){
   if(shopVisit?.watched&&p.wanted){
    plateRead=false;remember();report=Math.max(report,3);lost=0;searching=wasSearching=false;
   }
   shopVisit=null;
   return;
  }
  const watched=!!(p.police&&(p.wanted||pending)&&scan(true));
  if(watched){plateRead=false;remember()}
  shopVisit={shop,watched,slots:new Map()};
 }
 function replacePlateReport(shop){
  observeShop(shop);
  if(shopVisit?.watched)return 'Police waiting outside';
  if(!p.wanted&&!pending)return '';
  return 'Police still searching for the old plates';
 }
 function shopWaitSlot(car){
  const {shop,slots}=shopVisit;
  if(!slots.has(car)){
   const x=Math.sin(shop.yaw),z=-Math.cos(shop.yaw);
   const side=(car.x-shop.x)*x+(car.z-shop.z)*z<0?-1:1;
   const gap=side*(19+car.index*7);
   const goal={x:shop.x+x*gap,z:shop.z+z*gap,yaw:shop.yaw};
   slots.set(car,city.nearest(goal.x,goal.z,goal.yaw)||goal);
  }
  return slots.get(car);
 }
 function departureTarget(car){
  const route=car.departure;
  let target=route.path?.[route.index];
  while(target&&Math.hypot(target.x-car.x,target.z-car.z)<4)target=route.path[++route.index];
  if(target)return target;
  const ahead={x:car.x+Math.sin(car.yaw)*85,y:car.y,z:car.z-Math.cos(car.yaw)*85};
  const road=city.nearest(ahead.x,ahead.z,car.yaw)||ahead;
  const path=navigationNetwork(city)(road,false)?.(car);
  route.path=path?.length>1?path.slice(1):[road];
  route.index=0;
  return route.path[0];
 }
 function investigationTarget(car,t){
  const response=investigation;
  if(!response||p.wanted||car!==units[0]||car.departure||t<response.ready)return null;
  if(!response.route){
   spawn(car,response.spot);
   if(!car.model.visible){investigation=null;return null}
   const goal=city.nearest(response.spot.x,response.spot.z,response.spot.yaw)||response.spot;
   const route=navigationNetwork(city)(goal,false)?.(car);
   response.route=route?.length>1?route.slice(1):[goal];
   response.index=0;
  }
  while(response.index<response.route.length-1&&Math.hypot(response.route[response.index].x-car.x,response.route[response.index].z-car.z)<6)response.index++;
  return response.route[response.index];
 }
 const cruiserHalf=2.45,cruiserWidth=1.05;
 function cruiserBox(car){
  const yaw=car.yaw||0;
  return {s:Math.sin(yaw),c:Math.cos(yaw),half:cruiserHalf,width:cruiserWidth};
 }
 function boxExtent(b,x,z){
  return Math.abs(x*b.s-z*b.c)*b.half+Math.abs(x*b.c+z*b.s)*b.width;
 }
 function activeCruisers(){
  const list=[];
  for(const car of units)if(car.model.visible&&car.hp>0)list.push(car);
  for(const car of security)if(!car.onPursuit&&car.model.visible&&car.hp>0)list.push(car);
  return list;
 }
 function canPlaceCruiser(car,x,z){
  const y=city.ground(x,z,car.y);
  return (city.real||!inHideout({x,y,z}))&&Math.abs(car.y-y)<1&&city.obstacle(x,z,1.1)<=y&&(y>=0||tunnelAt(x,z))?y:null;
 }
 function cruiserFixed(car){
  return !!(car.parked||car.blockUntil||car.blockDeploy||(car.airport&&!car.onPursuit));
 }
 function nudgeCruiser(car,dx,dz){
  const y=canPlaceCruiser(car,car.x+dx,car.z+dz);
  if(y!==null){car.x+=dx;car.z+=dz;car.y=y;return true}
  return false;
 }
 function separateCruisers(){
  const list=activeCruisers();
  if(list.length<2)return;
  const moved=new Set();
  for(let pass=0;pass<3;pass++){
   let any=false;
   for(let i=0;i<list.length;i++){
    const a=list[i],fixedA=cruiserFixed(a),boxA=cruiserBox(a);
    for(let j=i+1;j<list.length;j++){
     const b=list[j],fixedB=cruiserFixed(b);
     if(fixedA&&fixedB||Math.abs((a.y??0)-(b.y??0))>2.1)continue;
     const dx=a.x-b.x,dz=a.z-b.z;
     if(dx*dx+dz*dz>38)continue;
     const boxB=cruiserBox(b);
     let depth=Infinity,nx=0,nz=0,hit=true;
     for(let k=0;k<4;k++){
      const v=k<2?boxA:boxB,ax=k%2?v.c:v.s,az=k%2?v.s:-v.c;
      const dist=dx*ax+dz*az,overlap=boxExtent(boxA,ax,az)+boxExtent(boxB,ax,az)-Math.abs(dist);
      if(overlap<=0){hit=false;break}
      if(overlap<depth){
       const side=dist<0?-1:dist>0?1:(a.index??i)<(b.index??j)?-1:1;
       nx=ax*side;nz=az*side;depth=overlap;
      }
     }
     if(!hit)continue;
     any=true;
     const push=depth+.025;
     if(fixedA){
      if(nudgeCruiser(b,-nx*push,-nz*push))moved.add(b);
     }else if(fixedB){
      if(nudgeCruiser(a,nx*push,nz*push))moved.add(a);
     }else{
      const halfPush=push*.5;
      const okA=nudgeCruiser(a,nx*halfPush,nz*halfPush);
      const okB=nudgeCruiser(b,-nx*halfPush,-nz*halfPush);
      if(okA)moved.add(a);
      if(okB)moved.add(b);
      if(okA&&!okB)nudgeCruiser(a,nx*halfPush,nz*halfPush);
      else if(okB&&!okA)nudgeCruiser(b,-nx*halfPush,-nz*halfPush);
     }
     const closing=((b.vx||0)-(a.vx||0))*nx+((b.vz||0)-(a.vz||0))*nz;
     if(closing>0){
      const impulse=closing*(fixedA||fixedB?1:.55);
      if(!fixedA){
       const df=nx*boxA.s-nz*boxA.c;
       a.speed=clamp(a.speed+impulse*df,-8,65);
       a.vx=boxA.s*a.speed;a.vz=-boxA.c*a.speed;
      }
      if(!fixedB){
       const df=nx*boxB.s-nz*boxB.c;
       b.speed=clamp(b.speed-impulse*df,-8,65);
       b.vx=boxB.s*b.speed;b.vz=-boxB.c*b.speed;
      }
     }
    }
   }
   if(!any)break;
  }
  for(const car of moved)car.model.position.set(car.x,car.y+.03,car.z);
 }
 function drive(car,dt,t,waiting=false){
  if(car.blockUntil||car.blockDeploy){
   if(car.blockDeploy&&Math.hypot(p.x-car.x,p.z-car.z)<55)life.nearby.push(car);
   return;
  }
  if(car.blockOrder&&(!car.model.visible||car.stuck>.9||car.engineOut||car.damageParts?.flat||t<car.disabledUntil))car.blockOrder=null;
  if(car.parked){
   car.speed=car.vx=car.vz=0;
   const crewActive=hasActiveDriver(car);
   car.lights.forEach((light,i)=>light.visible=!car.departure&&crewActive&&Math.floor(t*7+car.index)%2===i);
   const distance=Math.hypot(p.x-car.x,p.z-car.z);
   if(car.model.visible&&distance<55)life.nearby.push(car);
   if(!car.driver?.phase&&distance>90)car.parked=car.model.visible=false;
   return;
  }
  if(t<car.disabledUntil)return;
  const investigating=investigationTarget(car,t);
  if(!p.wanted&&!car.departure&&!investigating)return;
  if(searching&&!car.model.visible)return;
  if(car.localPatrol&&!car.model.visible)return;
  if(searching&&car.stuck>2.8){car.searchTarget=null;car.searchRoute=null;car.stuck=0}
  const playerSpeed=p.mode===1?Math.hypot(p.vx||0,p.vz||0)||Math.abs(p.speed||0):0;
  const farRange=Math.max(315,Math.min(520,playerSpeed*7));
  const outOfView=Math.hypot(car.x-p.x,car.z-p.z)>480||!life.inCamera?.(car.x,(car.y??0)+.9,car.z,4)||spawnBlocked(car.x,car.y??0,car.z);
  const needsRelocate=!car.localPatrol&&outOfView&&(
   (!searching&&Math.hypot(lastSeen.x-car.x,lastSeen.z-car.z)>farRange)||
   (car.heat?.fireAt==null&&car.stuck>3.5)
  );
  if(!car.departure&&(!car.model.visible||needsRelocate)){
   spawn(car,investigating?investigation.spot:lastSeen);if(!car.model.visible)return;
  }
  const distance=Math.hypot(p.x-car.x,p.z-car.z);
  const leaving=!!car.departure;
  let target=p.wanted&&!car.sees?lastSeen:p;
  if(searching)target=searchTarget(car,t);
  if(p.wanted&&!searching&&!car.sees&&distance>15&&trail.length){
   let nearest=Infinity;
   for(let i=0;i<trail.length;i++){
    const d=Math.hypot(trail[i].x-car.x,trail[i].z-car.z);
    if(d<nearest){nearest=d;target=trail[Math.min(i+3,trail.length-1)]}
   }
  }
  if(p.wanted&&!searching&&!car.sees&&!waiting&&!leaving)target=searchWaypoint(car,target);
  const order=waiting?null:car.blockOrder;
  const intercept=order||waiting?null:interceptTarget(car,t,distance);
  if(waiting)target=shopWaitSlot(car);
  if(leaving)target=departureTarget(car);
  if(investigating)target=investigating;
  if(intercept)target=intercept;
  if(order){
   const path=order.path;
   while(order.index<path.length-1&&Math.hypot(path[order.index].x-car.x,path[order.index].z-car.z)<5)order.index++;
   target=path[order.index];
   if(order.index===path.length-1&&Math.hypot(target.x-car.x,target.z-car.z)<.85&&car.speed<2)order.parking=true;
   if(order.parking)target=order.slot;
  }
  const remaining=Math.hypot(target.x-car.x,target.z-car.z);
  const parkedAtSlot=order?.parking&&remaining<.75;
  const atIntercept=intercept&&target===car.intercept.goal&&remaining<2.8;
  const desired=atIntercept?Math.atan2(car.intercept.z,car.intercept.x):
   parkedAtSlot?order.yaw:Math.atan2(target.x-car.x,car.z-target.z);
  const angle=desired-car.yaw;
  let turn=p.wanted||leaving||investigating?Math.atan2(Math.sin(angle),Math.cos(angle)):0;
  const others=activeCruisers().filter(other=>other!==car&&Math.abs((other.y??0)-(car.y??0))<=2);
  const flat=car.damageParts?.flat;
  if(!order&&!leaving&&!flat&&!car.engineOut&&others.length){
   const s0=Math.sin(car.yaw),c0=Math.cos(car.yaw);
   let dodge=0;
   for(const other of others){
    const dx=other.x-car.x,dz=other.z-car.z;
    const along=dx*s0-dz*c0;
    if(along<=0)continue;
    const otherBox=cruiserBox(other);
    const alongGap=along-(boxExtent(otherBox,s0,-c0)+cruiserHalf+1);
    if(alongGap>=12)continue;
    const lat=dx*c0+dz*s0;
    const latLimit=boxExtent(otherBox,c0,s0)+cruiserWidth+.35;
    if(Math.abs(lat)>=latLimit)continue;
    const prefer=Math.abs(lat)<.25?(car.index%2?1:-1):(lat>0?-1:1);
    const side=canPlaceCruiser(car,car.x+prefer*c0*2.5+s0*4,car.z+prefer*s0*2.5-c0*4)!==null?prefer:
     canPlaceCruiser(car,car.x-prefer*c0*2.5+s0*4,car.z-prefer*s0*2.5-c0*4)!==null?-prefer:0;
    if(side)dodge+=side*clamp(1-Math.max(0,alongGap)/12,0,1)*.95;
   }
   turn=Math.atan2(Math.sin(turn+dodge),Math.cos(turn+dodge));
  }
  if(flat){
   const previous=car.swerve||0;
   vehicleDamage.step(car,dt,car.speed,p.weather==='Rain');
   car.yaw+=car.swerve-previous;
   car.model.rotation.z=car.damageParts.roll;
  }
  const steering=flat?Math.min(1,Math.abs(car.speed)*.09)*(car.damageParts.front?.32:.62):car.engineOut?0:2.4;
  car.yaw+=clamp(turn,-dt*steering,dt*steering);
  car.delay=Math.max(0,car.delay-dt);
  const level=p.wanted,tune=easy();
  const stopping=!investigating&&!leaving&&!waiting&&!order&&pullOver(car,distance,t);
  if(car.parked)return;
  // Match speed behind the target and brake before reaching its footprint.
  // Keep trailing cruisers out of the lead car's braking zone.
  const observation=car.sees?p:lastSeen;
  const gap=(observation.mode===0?8:Math.max(8,15-level))+Math.min(9,Math.hypot(observation.vx||0,observation.vz||0)*.32)+(lead&&car!==lead?4:0);
  const targetDistance=Math.hypot(observation.x-car.x,observation.z-car.z);
  const radial=((observation.x-car.x)*(observation.vx||0)+(observation.z-car.z)*(observation.vz||0))/Math.max(1,targetDistance);
  const engine=clamp((car.damageParts?.engine??85)/85,.25,1);
  const cap=(tune?.top??18+level*9)*engine;
  const pace=searching?Math.min(13,remaining):Math.min(cap,Math.max(0,radial+1.65*(targetDistance-gap)));
  let speed=stopping?0:searching?pace:Math.min(pace,Math.sqrt(42*Math.max(0,targetDistance-6)));
  if(intercept&&!stopping){
   speed=atIntercept?0:Math.min(cap,Math.sqrt(34*remaining));
  }
  if(order){
   const finalApproach=order.index===order.path.length-1;
   speed=parkedAtSlot?0:Math.min(order.parking?4:cap,Math.sqrt(30*Math.max(0,remaining-(finalApproach ? .6 : 0))));
   if(finalApproach)speed=Math.min(speed,remaining*3);
  }
  if(waiting)speed=Math.min(12,Math.sqrt(30*Math.max(0,remaining-2)));
  if(investigating){
   speed=Math.min(13,Math.sqrt(18*Math.max(0,remaining-2.5)));
   if(remaining<5)investigation.until=Math.min(investigation.until,t+4);
  }
  if(leaving){
   speed=Math.min(12,Math.sqrt(30*remaining));
   const dx=p.x-car.x,dz=p.z-car.z;
   const along=dx*Math.sin(car.yaw)-dz*Math.cos(car.yaw);
   if(along>0&&Math.abs(dx*Math.cos(car.yaw)+dz*Math.sin(car.yaw))<2.4)
    speed=Math.min(speed,Math.sqrt(38*Math.max(0,along-5)));
  }
  speed*=Math.max(0,Math.cos(turn));
  const headingS=Math.sin(car.yaw),headingC=Math.cos(car.yaw);
  for(const other of others){
   const dx=other.x-car.x,dz=other.z-car.z;
   const along=dx*headingS-dz*headingC;
   if(along<=0)continue;
   const otherBox=cruiserBox(other);
   const alongGap=along-(boxExtent(otherBox,headingS,-headingC)+cruiserHalf+1);
   if(Math.abs(dx*headingC+dz*headingS)<boxExtent(otherBox,headingC,headingS)+cruiserWidth+.35)
    speed=Math.min(speed,Math.sqrt(38*Math.max(0,alongGap)));
  }
  if(flat||car.engineOut)car.speed+=clamp(-car.speed,-dt*(car.damageParts?.drag||6),dt*6);
  else if(!car.delay)car.speed+=clamp(speed-car.speed,-36*dt,12*engine*dt);
  if(!leaving&&!searching&&!waiting&&!investigating)car.speed=Math.min(car.speed,Math.max(0,distance-5.6)/Math.max(.001,dt));
  if(Math.abs(car.speed)>.01&&others.length){
   const dir=Math.sign(car.speed),stepDt=Math.max(.001,dt);
   for(const other of others){
    const dx=other.x-car.x,dz=other.z-car.z;
    const along=(dx*headingS-dz*headingC)*dir;
    if(along<=0)continue;
    const otherBox=cruiserBox(other);
    if(Math.abs(dx*headingC+dz*headingS)>=boxExtent(otherBox,headingC,headingS)+cruiserWidth+.05)continue;
    const maxTravel=Math.max(0,along-(boxExtent(otherBox,headingS,-headingC)+cruiserHalf+.1));
    const maxSpeed=maxTravel/stepDt;
    if(Math.abs(car.speed)>maxSpeed)car.speed=dir*maxSpeed;
   }
  }
  if(level>=2&&car.sees&&p.mode===1&&distance<48)callout(lastOrder===0?1:0,distance,car,7);
  car.vx=headingS*car.speed;car.vz=-headingC*car.speed;
  const x=car.x+car.vx*dt,z=car.z+car.vz*dt,y=city.ground(x,z,car.y);
  if((city.real||!inHideout({x,y,z}))&&Math.abs(car.y-y)<1&&city.obstacle(x,z,1.1)<=y&&(y>=0||tunnelAt(x,z))){
   car.x=x;car.z=z;car.y=y;car.stuck=0;
  }else{
   if(flat&&Math.abs(car.speed)>10&&!car.burnUntil){
    car.hp=Math.max(1,car.hp-Math.abs(car.speed)*3);
    car.damageParts.body=car.hp;
    car.damageParts.engine=Math.min(30,car.damageParts.engine);
    car.engineOut=true;
    vehicleFX.spark?.(x,y+.4,z,car.vx,0,car.vz,.7);
   }
   car.stuck+=dt;car.speed=0;car.vx=car.vz=0;
  }
  car.model.position.set(car.x,car.y+.03,car.z);
  car.model.rotation.y=-car.yaw;
  if(searching&&car.inspection&&Math.hypot(car.searchTarget.x-car.x,car.searchTarget.z-car.z)<7&&car.speed<2.5){
   const site=car.inspection;
   car.inspection=null;car.searchTarget=null;car.searchRoute=null;
   const side=(site.x-car.x)*Math.cos(car.yaw)+(site.z-car.z)*Math.sin(car.yaw)>0?1:-1;
   const officer=exitCruiser(car,side,t)||exitCruiser(car,-side,t);
   if(officer)officer.inspection={...site,until:t+9,returning:false};
  }
  if(parkedAtSlot&&car.speed<.2&&Math.abs(turn)<.08){
   car.blockOrder=null;car.vx=car.vz=car.speed=0;
   beginStrip(car,t);
  }
  car.lights.forEach((light,i)=>light.visible=!!(p.wanted||investigating)&&Math.floor(t*7+car.index)%2===i);
  if(car.agency!==agency()){
   car.agency=agency();
   for(const m of car.model.children)if(m.scale.x===.04)m.material.color.setHex(car.agency==='NYPD'?0x16539c:car.agency==='NJ Police'?0x172331:0x236148);
  }
  if(distance<55)life.nearby.push(car);

 }
 function update(dt,t,shop=null){
  now=t;ticketOffered=false;p.roadblockNote='';
  ticketCard.hidden=t>=receiptUntil;
  observeShop(shop);
  updateWitnessVoice(t);
  if(p.mode!==2||p.grounded)hostileUntil=0;
  if(!p.wanted||!p.health){if(grab)releaseGrab();shockUntil=0}
  if(!grab&&(t>=holdUntil||p.mode!==0||!p.wanted||!p.health))p.restrained=null;
  shock.hidden=t>=shockUntil;
  if(!shock.hidden)shock.style.opacity=String(Math.min(1,(shockUntil-t)*1.75));
  p.stagger=((p.stagger||0)+(Number(!!p.restrained)-(p.stagger||0))*(1-Math.exp(-dt*11)));
  p.responder=null;p.sirenSource=null;p.sirenDistance=Infinity;
  const activePolice=p.policeCars??=[];
  activePolice.length=0;
  if(!p.health||!p.police){pending=null;investigation=null}
  if(investigation&&t>=investigation.until)investigation=null;
  tickReport(dt);
  airportPatrol(t,dt);
  if(t>=armorUntil)armor.hidden=true;
  burst=Math.max(0,burst-dt);caution=Math.max(0,caution-dt);quiet+=dt;
  if(!p.wanted&&quiet>9)p.crimeScore=0;
  if(!p.police)return;
  if(!p.health){
   for(const car of units)if(car.model.visible&&!(t<car.disabledUntil))activePolice.push(car);
   for(const car of security)if(car.model.visible&&!(t<car.disabledUntil))activePolice.push(car);
   for(const o of officers)o.flash.visible=o.tracer.visible=false;
   status.textContent=p.wanted?'Survived '+clock(elapsed)+' · Respawning':'Respawning';return
  }
  if(p.wanted&&shopVisit?.watched){
   searching=false;lost=0;alertBox.hidden=true;cones.length=0;
   for(const o of officers){
    o.sees=o.flash.visible=o.tracer.visible=false;
    if(o.phase==='exit'||o.phase==='enter')doorMotion(o,t,dt);
    else if(o.phase&&o.phase!=='down'){
     o.gun.visible=o.model.userData.armed=false;
     o.model.userData.update(t,dt,0);
    }
   }
   status.textContent=agency()+' · '+'★'.repeat(p.wanted)+' · Police waiting outside the auto shop';
   updateCruisers(dt,t,true);
   return;
  }
  if(p.wanted){
   elapsed+=dt;report=Math.max(0,report-dt);
   const seen=!shopVisit&&scan(false,dt);checkAirport(seen);
   if(shopVisit){hidden=true;cones.length=0;airWatching=false}
   // Give pursuing units time to follow the last known route around a corner.
   const bluff=cruiserBluff()&&!airWatching;
   contact=hidden?0:seen?pursuitGrace():Math.max(0,contact-dt*(bluff?6:1));
   const clearOfSearch=!seen&&beyondSearch()&&recognition===0;
   const rate=bluff?4:clearOfSearch?2.5:1;
   searching=hidden||(!report&&(!contact||clearOfSearch));
   if(searching&&!wasSearching){
    checkedSites.clear();
    for(const car of units){car.inspected=false;car.searchTarget=null;car.searchRoute=null;car.inspection=null;car.searchPass=0;car.intercept=null;car.nextIntercept=0;}
    if(elapsed>2){
     let speaker,d=Infinity;
     for(const car of units){
      if(!car.model.visible)continue;
      const distance=Math.hypot(car.x-p.x,car.z-p.z);
      if(distance<d){speaker=car;d=distance}
     }
     callout(7,speaker?d:10,speaker,5);
    }
   }
   wasSearching=searching;
   if(searching){
    lost+=dt*rate;
    if(lost>=searchTime()){reset();status.textContent='Escaped';return}
   }else{
    lost=0;if(seen)remember();
   }
   if(!searching&&seen&&p.mode!==2&&!p.crashed){
    const last=trail[trail.length-1];
    if(!last||Math.hypot(last.x-p.x,last.z-p.z)>4){
     if(last&&Math.hypot(last.x-p.x,last.z-p.z)>160)trail.length=0;
     trail.push({x:p.x,z:p.z});if(trail.length>90)trail.shift();
    }
   }
   coordinate(t,seen);
   const seconds=Math.floor(elapsed+1e-7);
   if(seconds>best){
    best=seconds;showBest();
    try{localStorage.setItem(recordKey,String(best))}catch{}
   }
   status.textContent=agency()+' · '+clock(elapsed)+'  ·  '+'★'.repeat(p.wanted)+'☆'.repeat(5-p.wanted);
   if(p.wanted<5)status.textContent+=' · '+p.crimeScore+'/'+limits[p.wanted];
   if(searching)status.textContent+=' · '+searchLabel()+' '+escapeSeconds(rate)+'s';
   if(searching&&lastSeen.vehicle?.plate)status.textContent+=' · Plate '+lastSeen.vehicle.plate;
   if(bluff)status.textContent+=' · Cruiser disguise';
   if(searching&&disguise()>.3&&recognition<.15)status.textContent+=' · Outfit changed';
   if(p.wanted>=4)airPatrol(dt,t);
   if(!p.health)return;
   roadblock(t,dt);
  }
  if(!p.wanted){
   const seen=!shopVisit&&scan();
   checkAirport(seen);
   if(seen&&p.mode===1&&!p.ride&&!p.crashed&&!p.changingSeat&&t>=p.stolen?.reportedAt&&!p.stolen.replacementPlate&&!p.stolen.cited&&!pending){
    reportCrime(10,false,null,true,0,citations.theft);
   }
   if(!p.wanted)status.textContent=hidden?'Hidden':p.restricted?'Restricted · Keep out of sight · ★★★★':p.plane?.stolen&&!p.plane.reported?'Stolen aircraft · Unseen':agency()+(caution?' · Warning '+p.crimeScore+'/10':' · Patrol');
  }
  updateCruisers(dt,t);
  footPatrol(dt,t);
 }
 function searchLabel(){
  if(hidden)return 'Hidden';
  if(recognition>.15)return 'Spotting '+Math.floor(recognition*100)+'%';
  return beyondSearch()&&recognition===0?'Outside search area':'Searching';
 }
 function updateCruisers(dt,t,waiting=false){
  for(const car of units){
   if(damageReaction(car,t))continue;
   if(car.model.visible&&car.heat?.fireAt!=null&&!p.wanted)continue;
   if(car.departure){
    if(Math.hypot(p.x-car.x,p.z-car.z)>145||!car.model.visible){
     if(car.driver.phase)stow(car.driver);
     car.departure=null;car.model.visible=false;
    }else drive(car,dt,t);
    continue;
   }
   const reserved=reserveAt&&t>=reserveAt&&car.index===roster()&&car.index<regularCruisers;
   const assigned=car.index<roster()||reserved;
   if(p.wanted&&assigned&&!car.model.visible&&!car.respondAt&&!(t<car.disabledUntil))car.respondAt=t+2;
   if(p.wanted&&assigned&&!car.model.visible&&car.respondAt&&car.respondAt<=t&&!(t<car.disabledUntil)){
    spawn(car);car.respondAt=car.model.visible?0:t+2;
   }
   if(p.wanted&&(car.localPatrol||assigned&&car.model.visible)||car.index===0&&investigation&&t>=investigation.ready)drive(car,dt,t,waiting);
   else car.model.visible=false;
   if(car.localPatrol&&!car.model.visible)releaseLocalPatrol(car);
  }
  separateCruisers();
  if(p.wanted&&t<backupUntil)status.textContent+=' · Backup requested';
  if(units.some(car=>car.intercept&&car.model.visible))status.textContent+=' · Backup intercepting';
  else if(p.wanted&&units.some(car=>car.localPatrol&&car.model.visible))status.textContent+=' · Local patrols responding';
  const checking=!p.wanted&&investigation?(investigation.kind==='gunfire'?'Investigating gunfire':investigation.kind==='crash'?'Checking a crash':'Investigating an explosion'):'';
  if(checking)status.textContent=agency()+' · '+checking;
  if(pending&&!p.wanted)status.textContent='Incident reported · Dispatch in '+Math.ceil(pending.left)+'s';
  // The star meter carries only what the player has to act on.
  p.chaseNote=pending&&!p.wanted?'Police called · '+Math.ceil(pending.left)+'s':!p.wanted?(p.restricted?'Restricted area':checking)
   :!searching?(airWatching?'Air unit tracking · Get under cover':p.wanted>=4?'Break sight, then find shelter or get clear':t<backupUntil?'Backup requested':'')
   :searchLabel()+' · '+escapeSeconds(cruiserBluff()&&!airWatching?4:!hidden&&beyondSearch()&&recognition===0?2.5:1)+'s';
  if(checking&&units[0]?.model.visible&&!units[0].departure)p.responder=units[0];
  if(p.wanted)for(const car of units){
   if(!car.model.visible||car.departure)continue;
   if(!hasActiveDriver(car)){car.lights.forEach(lamp=>lamp.visible=false);continue}
   const distance=car.model.position.distanceTo(p);
   if(distance<p.sirenDistance){
    p.sirenDistance=distance;p.responder=car;p.sirenSource=car;
    p.sirenPan=((car.x-p.x)*Math.cos(p.view)+(car.z-p.z)*Math.sin(p.view))/Math.max(1,distance);
   }
   const pulse=(t*2.1+car.index*.31)%1;
   car.lights.forEach((lamp,j)=>{
    const phase=pulse-j*.5;
    lamp.visible=phase>=0&&(phase<.14||phase>.21&&phase<.36);
   });
  }
  const activePolice=p.policeCars??=[];
  activePolice.length=0;
  for(const car of units)if(car.model.visible&&!(t<car.disabledUntil))activePolice.push(car);
  for(const car of security)if(car.model.visible&&!(t<car.disabledUntil))activePolice.push(car);
 }
 enable(false);
 const sightOffset=new T.Vector3();
 function lockPolice(origin,ray){
  if(!p.police)return null;
  let closest=null,best=.032;
  for(const list of [aircraft,jets,units,security])for(const unit of list){
   if(!unit.model.visible)continue;
   sightOffset.copy(unit.model.position).sub(origin);
   sightOffset.y+=(list===aircraft||list===jets)?1.6:.85;
   const along=sightOffset.dot(ray);
   if(along<4||along>600)continue;
   const error=sightOffset.addScaledVector(ray,-along).length()/along;
   if(error>=best)continue;
   const air=list===aircraft||list===jets,height=air?1.6:.85,v=unit.model.position;
   let blocked=false;
   for(let d=1;d<along-1;d+=2){
    const f=d/along,x=origin.x+(v.x-origin.x)*f,z=origin.z+(v.z-origin.z)*f;
    if(city.obstacle(x,z,.1)>origin.y+(v.y+height-origin.y)*f){blocked=true;break}
   }
   if(!blocked){best=error;closest={model:unit.model,height,pilot:air?unit:null}}
  }
  return closest;
 }
 function damagePatrolBody(unit,bullet){
  unit.hp=Math.max(0,unit.hp-(bullet?10:65));
  if(unit.damageParts)unit.damageParts.body=unit.hp;
  if(unit.hp){unit.speed*=.6;unit.delay=Math.max(unit.delay||0,.55);trigger(2,false)}
  return unit.hp>0;
 }
 life.onCruiserCollision=(hit,t)=>{
  const {other:car,strength,x,y,z,targetPoint}=hit;
  if(!targetPoint||!car?.model||strength<.16||(!units.includes(car)&&!security.includes(car)))return;
  if(!car.model.visible||car.hp<=0)return;
  const c=Math.cos(car.yaw),s=Math.sin(car.yaw),dx=targetPoint.x-car.x,dz=targetPoint.z-car.z;
  const side=clamp(c*dx+s*dz,-.95,.95),end=clamp(c*dz-s*dx,-2.46,2.26);
  vehicleDamage.hit(car,car.model,side,.68,end,strength*96);
  if(end<-1.1&&strength>=.16)car.radiatorLeak=true;
  if(Math.abs(side)>.55&&end>1.0&&strength>=.32){
   if(car.fuelLeak)vehicleDamage.ignite(car,t,1.6);
   else car.fuelLeak=true;
  }
  const dents=car.damageParts.dents??=[];
  if(dents.length<48)dents.push([side,end,strength,hit.glassShock>0?hit.glassShock:0]);
  if(!car.hp)car.engineOut=true;
  if(strength>.65){
   const glass=vehicleDamage.hit(car,car.model,side,1.2,clamp(end,-1.3,1.3),strength*52);
   if(glass==='Glass shattered')vehicleFX.glass?.(x,y+.3,z,car.vx||0,car.vz||0,strength);
  }
 };
 life.onTrafficHit=()=>trigger(3);
 life.onPatrolHit=(car,t,bullet)=>{
  if(damagePatrolBody(car,bullet))return true;
  trigger(4);
  return false;
 };
 function missileHit(point,t,apply,bullet=false,airGun=false,power=20,onPart){
  if(!p.police)return false;
  if(hitOfficer(point,t,apply,bullet,power)){if(apply)onPart?.('Officer hit');return bullet?'damaged':true;}
  for(const list of [aircraft,jets,units,security])for(const unit of list){
   const v=unit.model.position,air=(list===aircraft||list===jets);
   if((bullet&&air&&!airGun)||!unit.model.visible||Math.hypot(point.x-v.x,point.y-v.y-(air?1.6:.85),point.z-v.z)>(air?5:3))continue;
   if(bullet&&!air){
    const x=point.x-v.x,z=point.z-v.z,y=point.y-v.y;
    const c=Math.cos(unit.yaw),s=Math.sin(unit.yaw),side=c*x+s*z,along=c*z-s*x;
    if(Math.abs(side)>1.14||Math.abs(along)>2.56||y<.05||y>(Math.abs(along)<1.48?1.76:1.04))continue;
    if(apply){
     const part=vehicleDamage.hit(unit,unit.model,side,y,along,power);
     if(part==='Body hit'||part==='Engine hit'){unit.speed*=.94;unit.delay=Math.max(unit.delay,.18)}
     onPart?.(part);
     if(part==='Glass shattered')vehicleFX.glass?.(point.x,point.y,point.z,unit.vx||0,unit.vz||0,.39);
     else if(part==='Fuel tank hit'){
      vehicleFX.spark?.(point.x,point.y,point.z,0,1.2,0,.85);
      vehicleFX.smoke?.(point.x,point.y+.1,point.z,unit.vx||0,unit.vz||0,unit.heat?.fireAt!=null?'fire':'smoke',.75);
     }else if(part==='Engine hit'||part==='Engine disabled'){
      const stage=unit.heat?.fireAt!=null?'fire':unit.radiatorLeak?'steam':'smoke';
      vehicleFX.smoke?.(point.x,point.y+.12,point.z,unit.vx||0,unit.vz||0,stage,part==='Engine disabled'?.75:.45);
     }
     if(unit.hp<=0)unit.engineOut=true;
     trigger(2,false);return 'damaged';
    }
   }
   if(apply){
    if(air&&airGun){
     unit.rounds=(unit.rounds||0)+1;
     if(unit.rounds<6)return 'damaged';
    }
    unit.rounds=0;
    if(!air){
     onPart?.('Body hit');
     if(damagePatrolBody(unit,bullet))return 'damaged';
    }
    if(!air){destroyCruiser(unit,t);return true}
    unit.model.visible=false;unit.disabledUntil=t+15;
    const i=life.nearby.indexOf(unit);if(i>=0)life.nearby.splice(i,1);
    trigger(air?5:4);
   }
   return true;
  }
  return false;
 }
 function alarm(stars,clerk=null,confirmed=false){
  reportCrime(Math.max(0,limits[stars-1]-(p.crimeScore||0)),true,clerk,confirmed);

 }
 function tickReport(dt){
  if(pending&&(pending.left-=dt)<=0){
   const incident=pending;pending=null;investigation=null;dispatch(incident);
  }
 }
 function enterShelter(site){
  if(indoorShelter?.site===site)return;
  const watched=!!(p.wanted>=4&&scan(true));
  indoorShelter={site,watched};
  if(watched){
   remember();
   lost=0;searching=wasSearching=false;
  }
 }
 function leaveShelter(){
  if(indoorShelter?.watched&&p.wanted)report=Math.max(report,3);
  indoorShelter=null;
 }
 function updateIndoorSearch(dt,t){
  if(!p.police||!p.health){if(pending?.spot.indoorRegister)pending=null;return ''}
  if(pending?.spot.indoorRegister||indoorShelter&&p.wanted>=4){now=t;tickReport(dt)}
  if(!p.wanted)return '';
  if(p.wanted<4||!indoorShelter)return 'Police searching outside';
  const {site,watched}=indoorShelter;
  const reportedHere=lastSeen.indoorRegister&&lastSeen.x===site.x&&lastSeen.z===site.z;
  if(watched||reportedHere){
   const note='Police know this entrance · Find another exit or keep moving';
   p.chaseNote=note;
   return note;
  }
  cones.length=0;alertBox.hidden=true;
  contact=report=0;searching=true;
  lost+=dt*3;
  if(lost>=searchTime()){
   reset();status.textContent='Escaped';
   return 'Escaped';
  }
  const note='Hiding indoors · '+escapeSeconds(3)+'s';
  p.chaseNote=note;
  status.textContent=agency()+' · '+'★'.repeat(p.wanted)+' · '+note;
  return note;
 }
 function reportStoreRobbery(stars,site,footage,urgent=false,entrance=p){
  if(!p.police||!p.health||p.crashed)return;
  const points=Math.max(0,limits[stars-1]-(p.crimeScore||0));
  if(entrance===p&&site?.startsWith('street:')){
   const {observer}=crimeSight(true);
   if(observer){confirmCrime(points,null,observer);return}
  }
  const identity=footage?'camera':'witness';
  const {x,y,z,yaw}=entrance;
  const spot={x,y,z,yaw,vx:0,vz:0,mode:0,indoorRegister:entrance!==p,
   look:footage?description().look:null,storeSite:site,storeIdentity:identity};
  queueReport(points,urgent?.85:4.5,spot,true);
 }
 function addStoreFootage(site,recorded){
  if(!recorded)return;
  const report=pending?.spot?.storeSite===site?pending.spot:lastSeen.storeSite===site?lastSeen:null;
  if(report)Object.assign(report,{storeIdentity:'camera',look:description().look});
 }
 function activityState(){
  return {police:p.police,score:p.crimeScore,spot:lastSeen,searching,lost,quiet,pending};
 }
 function restoreActivity(saved){
  if(saved?.police&&!p.police)enable(true);
  if(!p.police||!saved)return;
  if(saved.score>0&&saved.spot){
   dispatch({points:saved.score,spot:saved.spot},false);
   searching=!!saved.searching;lost=saved.lost||0;quiet=saved.quiet||0;
  }
  pending=saved.pending||null;
 }
 function canTakeTicket(){
  return ticketOffered&&p.wanted===1&&stoppedDriver()&&p.health&&!p.crashed&&!p.ride;
 }
 function takeTicket(){
  if(!canTakeTicket())return false;
  const incident=pending,officer=ticketOffered;
  const {offense,fine}=citation??citations.traffic;
  const paid=p.policeTicket(fine);
  if(citation===citations.theft&&p.stolen)p.stolen.cited=true;
  reset(officer);
  officer.phase='back';officer.paper.visible=officer.model.userData.ticketPose=false;
  officer.ticketFarewell=now+4;
  officer.car.departure={path:null,index:0};
  officer.car.lights.forEach(light=>light.visible=false);
  pending=incident;
  receiptUntil=now+4;
  showCitation('Citation paid',offense+' · '+paid);
  return true;
 }
 function escapeGrip(){
  return grab&&!p.changingSeat&&!p.cuffing&&p.mode===0&&!p.crashed&&p.health?grab:null;
 }
 function poseGrip(avatar,t){
  const grip=grab;
  if(!grip||p.changingSeat||p.mode!==0||p.crashed||!p.health)return;
  const officer=grip.officer.model,v=officer.position;
  if(p.cuffing){
   const phase=p.cuffed?1:clamp((t-grip.cuffStart)/(grip.lockAt-grip.cuffStart),0,1);
   avatar.userData.cuffPose(phase,grip.side,false);
   officer.userData.cuffPose(phase,grip.side,true);
   return;
  }
  grip.visualStart??=t;
  const age=t-grip.visualStart,tapAge=t-(grip.tapAt??-Infinity);
  const yaw=-Math.atan2(v.x-p.x,p.z-v.z);
  const turn=yaw-avatar.rotation.y;
  avatar.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*T.MathUtils.smoothstep(age,0,.24);
  avatar.userData.grapplePose(age,grip.side,tapAge,false);
  officer.userData.grapplePose(age,grip.side,tapAge,true);
 }
 return {enable,trigger,vacantCruiser,takeCruiser,seesCruiserTheft,reportCruiserTheft,heatClues,escapeGrip,poseGrip,witnessLoot,activityState,restoreActivity,takeTicket,canTakeTicket,citations,punch,resist,reportCarjacking,reportPickpocket,replacePlateReport,driverReport,reportPatrolCollision,streetIncident,queueWitnessVoice,get dispatchPending(){return !!pending},airWeaponFired,alarm,reportStoreRobbery,enterShelter,leaveShelter,updateIndoorSearch,addStoreFootage,update,reset,missileHit,lockPolice,cones,aimDistance};
}
