function createPursuit(scene,city,p,life,hurt,shootDown,blast,gunshot,line=()=>{}){
 let now=0,nextVoice=0,nextCivil=0,lastOrder=-1,holdUntil=0,immuneUntil=0,wasSearching=false;
 function callout(id,d,cooldown=3){
  if(now<nextVoice||d>65)return;
  line('officer',id,d);nextVoice=now+cooldown;lastOrder=id;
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
 const units=[],trail=[],officers=[],limits=[10,40,100,250,500];
 let burst=0,quiet=0,contact=0,caution=0;
 // Only Life Mode softens the first three levels. The optional chase
 // challenge in Free Mode keeps its original tuning and high score.
 const patrol=[null,
  {cars:1,range:68,half:.49,escape:10,top:19,attack:.25,pace:3.1},
  {cars:2,range:80,half:.55,escape:14,top:23,attack:.85,pace:3.6},
  {cars:3,range:92,half:.61,escape:18,top:28,attack:1.6,pace:4.1}
 ];
 const easy=()=>p.lifeMode&&patrol[p.wanted];
 const searchTime=()=>easy()?.escape??(p.wanted===5?46:p.wanted===4?36:10+p.wanted*4);
 const agency=()=>city.real?'NYPD':p.x<-1600?'NJ Police':p.z< -6750?'County Police':'NYPD';
 // A stopped pursuit car and its driver have separate positions and sight.
 // Traffic cruisers, airport security, roadblocks and tanks never dispatch here.
 const flashMat=new T.MeshBasicMaterial({color:0xffdf85});
 const tracerShape=new T.BoxGeometry(.026,.026,1.35);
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
  const o={car,model,gun,taser,flash,tracer,door,onFoot:true,maxHP:64,
   home:new T.Vector3(),origin:new T.Vector3(),end:new T.Vector3()};
  car.driver=o;officers.push(o);return o;
 }
 function stow(o){
  o.model.visible=o.flash.visible=o.tracer.visible=o.door.visible=false;
  o.phase=null;o.sees=false;o.car.parked=false;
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
 function footPatrolFull(){
  return officers.filter(o=>o.model.visible&&o.hp>0).length>=[0,1,1,2,2,3][p.wanted];
 }
 function pullOver(car,distance,t){
  if(car.index>=3||car.tank)return false;
  if(p.mode!==0||p.ride||p.crashed||searching||distance>34||Math.abs(p.y-car.y)>2){
   car.stopping=false;return false;
  }
  if(!car.stopping){
   if(distance>25||t<car.reconsider||!car.sees)return false;
   if(footPatrolFull())return false;
   car.reconsider=t+1;
   car.stopping=true;
  }
  if(Math.abs(car.speed)>.5)return true;
  car.stopping=false;
  if(footPatrolFull())return false;
  const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
  for(const side of [-1,1]){
   const x=car.x+side*1.95*c-.36*s,z=car.z+side*1.95*s+.36*c;
   const y=footing(x,z,car.y);
   if(y===null)continue;
   const o=car.driver||createOfficer(car);
   car.parked=true;car.speed=car.vx=car.vz=0;
   o.home.set(x,y,z);
   o.door.position.set(side*1.01,0,-1.05);
   o.model.position.copy(o.home);o.model.rotation.set(0,-car.yaw,0);
   o.model.visible=true;o.gun.visible=false;o.model.userData.armed=false;
   o.taser.visible=false;o.warned=false;o.tasing=false;o.lunge=0;
   callout(p.weaponDrawn?4:2,distance);
   Object.assign(o,{phase:'exit',since:t,side,hp:o.maxHP,sees:false,fireAt:t+2.05,shotAt:-Infinity,stun:0});
   return true;
  }
  return false;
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
  if(leaving){o.phase='run';o.gun.visible=true}
  else{stow(o);car.reconsider=t+8}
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
  if(t<immuneUntil||p.mode!==0||!p.grounded)return;
  p.restrained=kind;holdUntil=t+duration;immuneUntil=holdUntil+3;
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
  gunshot(tasing?.13:.3);
 }
 function updateRound(o,t){
  const age=t-o.shotAt;
  o.flash.visible=age<.075;o.gun.rotation.x=.19*clamp(1-age/.17,0,1);
  if(!o.tracer.visible)return;
  const u=clamp(age/o.travel,0,1);
  o.tracer.position.lerpVectors(o.origin,o.end,u);
  if(u<1)return;
  o.tracer.visible=false;
  if(p.mode===0&&!p.ride&&!hidden&&o.sees&&Math.abs(o.end.y-p.y-1+(p.eyeDrop||0))<.91&&Math.hypot(p.x-o.end.x,p.z-o.end.z)<.53){
   if(o.tasing)restrain(t,'Stunned',2.55);
   else if(!p.restrained)hurt([0,4,6,8,10,12][p.wanted]);
  }
 }
 function footPatrol(dt,t){
  let detained=false,active=0;
  for(const o of officers){
   if(!o.phase)continue;
   const {model,car}=o,v=model.position,d=Math.hypot(p.x-v.x,p.z-v.z);
   updateRound(o,t);
   if(o.phase==='down'){
    const fall=T.MathUtils.smoothstep(t-o.since,0,.48);
    model.rotation.x=fall*1.54;v.y=o.floor+fall*.17;
    if(t-o.since>5){stow(o);car.parked=car.model.visible}
    continue;
   }
   if(d>130){stow(o);car.model.visible=false;continue}
   if(o.phase==='exit'||o.phase==='enter'){doorMotion(o,t,dt);continue}
   if(p.mode!==0||p.ride||p.crashed)o.phase='back';
   else if(o.phase==='back')o.phase='run';
   const back=o.phase==='back';
   if(back&&!car.model.visible){stow(o);continue}
   if(back&&v.distanceTo(o.home)<.35){o.gun.visible=false;o.phase='enter';o.since=t;continue}
   if(!back)active++;
   const clear=!back&&o.sees&&!searching&&t>=o.stun&&Math.abs(v.y-p.y)<2;
   const dangerous=p.wanted>=4||p.weaponDrawn&&p.wanted>=2;
   const shoot=clear&&!p.restrained&&dangerous&&d>3&&d<33;
   const tase=clear&&!dangerous&&!p.restrained&&p.wanted>=2&&d>2.3&&d<9&&t>=immuneUntil;
   const goal=back?o.home:searching?lastSeen:p;
   const stop=back?.15:searching?.5:shoot?7+car.index*1.4:tase?5:1.05;
   const pace=back?5.1:4.75+p.wanted*.43;
   const speed=t<o.stun||Math.hypot(goal.x-v.x,goal.z-v.z)<stop?0:pace;
   const moving=officerStep(o,goal,speed,dt,t);
   o.gun.visible=model.userData.armed=shoot||tase;
   o.taser.visible=tase;
   model.userData.aimPitch=shoot||tase?Math.atan2(v.y-p.y+.2,d):0;
   model.userData.update(t,dt,moving);
   if(clear&&!p.restrained){
    if(tase&&t>o.fireAt-.8&&!o.warned){callout(5,d);o.warned=true;o.fireAt=Math.max(o.fireAt,t+.65)}
    if((shoot||tase)&&t>=o.fireAt){fireOfficer(o,t,d,tase);o.warned=false}
    if(d<1.95&&t>=immuneUntil&&t>o.since+1.25){
     o.lunge=t+.55;restrain(t,'Tackled',1.95);callout(6,d);
    }else if(!shoot&&!tase&&d>4)callout(3,d,6);
   }
   if(o.lunge>t)model.sockets.chest.rotation.x-=.85*Math.sin(Math.PI*(o.lunge-t)/.55);
   if(clear&&d<2.1&&p.restrained)detained=true;
  }
  contact=detained?contact+dt:0;
  if(p.restrained)status.textContent+=' · '+p.restrained;
  else if(active)status.textContent+=' · '+active+' on foot';
  if(contact>=1.3)p.detain?.();
 }
 // Converge the shoulder camera and hand aim at the officer under the reticle.
 function aimDistance(origin,dir,range){
  let distance=range;
  for(const o of officers){
   if(!o.model.visible||!o.hp)continue;
   const v=o.model.position,dx=v.x-origin.x,dz=v.z-origin.z;
   const d=(dx*dir.x+dz*dir.z)/Math.max(.001,dir.x*dir.x+dir.z*dir.z);
   const h=origin.y+dir.y*d-v.y;
   if(d>0&&d<distance&&h>0&&h<2&&Math.hypot(dx-dir.x*d,dz-dir.z*d)<.49)distance=d;
  }
  return distance;
 }
 function hitOfficer(point,t,apply,bullet,power){
  for(const o of officers){
   if(!o.model.visible||!o.hp)continue;
   const v=o.model.position;
   if(Math.abs(point.y-v.y-.94)>1||Math.hypot(point.x-v.x,point.z-v.z)>(bullet?.49:1.4))continue;
   if(apply){
    o.hp=Math.max(0,o.hp-(bullet?power:100));o.stun=t+.18;
    showArmor(o,t);reportCrime(o.hp?14:30);
    if(!o.hp){
     o.phase='down';o.since=t;o.floor=v.y;o.door.visible=false;
     o.gun.visible=false;o.model.userData.armed=false;
    }
   }
   return true;
  }
  return false;
 }

 let elapsed=0,nextBlast=0,warning=null;
 const cube=new T.BoxGeometry();
 function cruiser(index){
  const {model,lights}=createCruiser();
  scene.add(model);model.visible=false;
  return {model,lights,index,hp:100,maxHP:100,speed:0,delay:0,stuck:0,kick(dx,dz){
   this.speed=clamp(this.speed+dx*Math.sin(this.yaw)-dz*Math.cos(this.yaw),-8,55);
   this.delay=.7;
  }};
 }
 const aircraft=[],jets=[],shots=[],blocks=[];
 // Ground security follows a fixed circuit, independent of player position.
 const security=city.real?[]:airports.map((a,i)=>{
  const car=cruiser(i);
  car.center=apronCenter(a);car.airport=true;
  return car;
 });
 function airportPatrol(t,dt){
  for(const car of security){
   if(car.damageParts?.flat||car.engineOut){
    vehicleDamage.step(car,dt,car.speed,p.weather==='Rain');
    car.speed=Math.max(0,car.speed-dt*(car.damageParts.drag||6));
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
   if(!car.hp&&car.model.visible){vehicleDamage.reset(car,car.model);car.hp=car.maxHP}
   car.model.position.set(car.x,car.y,car.z);car.model.rotation.y=-car.yaw;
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
 const shell=new T.Mesh(new T.SphereGeometry(.44,8,6),new T.MeshBasicMaterial({color:0xffc44d}));
 shell.visible=false;scene.add(shell);
 const lastSeen={x:0,y:0,z:0,yaw:0},cones=[];
 let lost=0,searching=false,hidden=false,report=0;
 function description(){
  return {look:p.appearance&&{...p.appearance},mode:p.mode};
 }
 function disguise(){
  const a=lastSeen.look,b=p.appearance;
  if(!a||!b||p.mode!==0||lastSeen.mode!==0)return 0;
  const clothes=a.outfit!==b.outfit,hair=a.hair!==b.hair,watch=a.watch!==b.watch;
  if(p.wanted>=4)return clothes?(p.wanted===5?.12:.23):0;
  return Math.min(.76,(clothes?.52:0)+(hair?.19:0)+(watch?.055:0))*(p.wanted===3?.72:1);
 }
 function remember(){
  Object.assign(lastSeen,description(),{x:p.x,y:p.y,z:p.z,yaw:p.yaw,vx:p.vx||0,vz:p.vz||0});
 }
 let scanId=0,recognition=0;
 function scan(incident=false,dt=0){
  if(!incident){scanId++;recognition=0}
  cones.length=0;
  let spotted=false;
  hidden=!city.real&&inHideout(p);
  // Ordinary patrols can recognize a nearby suspect without joining the chase from across the map.
  const watching=p.restricted||(p.plane?.stolen&&!p.plane.reported);
  const lists=p.wanted?[units,blocks,aircraft,jets,officers]:[life.patrols,security];
  if(p.wanted)lists.push(life.patrols,security);
  const changed=searching&&!incident?disguise():0;
  for(const list of lists)for(const unit of list){
   const cruising=list===life.patrols;
   if(!cruising){
    unit.sees=false;
    if(!unit.model.visible||unit.parked||unit.onFoot&&!unit.hp)continue;
   }
   const air=(list===aircraft||list===jets),v=cruising?unit:unit.model.position,yaw=cruising?unit.yaw:-unit.model.rotation.y;
   const range=unit.onFoot?30+p.wanted*6:unit.airport?114:unit.jet?(p.wanted===5?780:640):air?(p.wanted===5?620:490):unit.tank?145:(easy()?.range??115),half=unit.onFoot?.99:unit.airport?.91:air?(p.wanted===5?1.61:1.4):(easy()?.half??.68);
   const dx=p.x-v.x,dz=p.z-v.z,d=Math.hypot(dx,dz);
   const near=!air&&d<=12&&Math.abs(p.y-v.y)<4;
   if(hidden||!near&&p.wanted&&!incident&&!watching&&(cruising||unit.airport))continue;
   const reach=range*(1-changed*.64);
   if(!hidden)cones.push({x:v.x,z:v.z,yaw,range:cruising&&p.wanted&&!watching?12:reach,half,air,foot:unit.onFoot});
   if(!near&&(d>reach||Math.abs(p.y-v.y)>(air?370:42)||dx*Math.sin(yaw)-dz*Math.cos(yaw)<d*Math.cos(half)))continue;
   let clear=true;
   const stride=incident||unit.onFoot||near?.5:2;
   for(let n=.35;n<d-.25;n+=stride){
    const f=n/d,x=v.x+dx*f,z=v.z+dz*f,y=v.y+(p.y-v.y)*f;
    if(city.obstacle(x,z)>y+1.7-(p.eyeDrop||0)*f||near&&city.ground(x,z,y)>y+1.45){clear=false;break}
    if(unit.onFoot&&(city.ground(x,z,y)>y+1.3||units.some(c=>c.model.visible&&Math.abs(c.y-y)<1.2&&atCar(x,z,c,0))||
       life.nearby.some(c=>Math.abs(c.y-y)<1.2&&atCar(x,z,c,0)))){clear=false;break}
   }
   if(!clear)continue;
   if(!incident&&searching&&p.wanted){
    // One observer must keep sight of the player. A glimpse through a
    // side street or switching observers cannot reset the escape countdown.
    const delay=near?.22+changed*.32:(air?1.45:d<42?.9:1.25)*(1+changed*2.7);
    unit.watch=(unit.scanId===scanId-1?unit.watch:0)+dt;
    unit.scanId=scanId;
    recognition=Math.max(recognition,unit.watch/delay);
    if(unit.watch<delay)continue;
   }
   spotted=true;if(!cruising)unit.sees=true;
  }
  return spotted;
 }
 function tank(index){
  const u=cruiser(index);u.tank=true;u.hp=u.maxHP=300;u.model.clear();u.lights=[];
  function box(x,y,z,w,h,d,color){
   const part=new T.Mesh(cube,new T.MeshStandardMaterial({color}));
   part.position.set(x,y,z);part.scale.set(w,h,d);u.model.add(part);return part;
  }
  box(0,1,0,3.3,1.1,5.9,0x586447);
  for(const sign of [-1,1]){
   box(sign*1.48,.61,0,.8,1.18,6.15,0x262d27);
   for(let i=-3;i<=3;i++)box(sign*1.9,.6,i*.83,.12,.68,.66,0x657159);
   u.lights.push(box(sign*1.2,1.42,-2.96,.4,.24,.14,0xffbc47));
  }
  box(0,1.98,.25,2.64,.97,3.28,0x76835c);
  box(0,2.1,-3.2,.33,.33,4.6,0x384433);
  box(0,2.1,-5.38,.49,.47,.64,0x2b3028);
  return u;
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
 let nextBlock=0;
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
  const goal=searching?{x:lastSeen.x+lastSeen.vx*lead,z:lastSeen.z+lastSeen.vz*lead,y:lastSeen.y}:p;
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
   const angle=t*.32+i*PI;
   const intercept=flying?(p.wanted===5?.48:.34):0;
   const dodge=t<a.evadeUntil?side*32:0;
   const dx=goal.x+p.vx*intercept+42*Math.cos(angle)-v.x-dodge*Math.sin(angle);
   const dz=goal.z+p.vz*intercept+42*Math.sin(angle)-v.z+dodge*Math.cos(angle);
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
 // Each cruiser carries a five-metre section on the approach side.
 const tooth=new T.ConeGeometry(.12,.34,4),steel=new T.MeshStandardMaterial({color:0xe3e7ec});
 const yellow=new T.MeshBasicMaterial({color:0xffbd18}),black=new T.MeshBasicMaterial({color:0x181a20});
 function blockCar(i){
  const b=cruiser(i);
  for(let j=-7;j<=7;j++){
   const base=new T.Mesh(cube,j%2?yellow:black);
   base.scale.set(.48,.065,1/3);base.position.set(6,.055,j/3);
   const tip=new T.Mesh(tooth,steel);tip.position.set(6,.25,j/3);
   b.model.add(base,tip);
  }
  return b;
 }
 function spikes(b,dt){
  if(p.mode!==1||!p.grounded||Math.abs(p.y-b.y)>1.1)return;
  const c=Math.cos(b.yaw),s=Math.sin(b.yaw);
  const x=p.x-b.x,z=p.z-b.z;
  const depth=x*c+z*s-6,across=x*s-z*c;
  const travel=(p.vx*c+p.vz*s)*dt;
  const fraction=travel?clamp(depth/travel,0,1):0;
  if(Math.abs(depth-travel*fraction)<.52&&Math.abs(across-(p.vx*s-p.vz*c)*dt*fraction)<3.35){p.flatTires=true;p.tireMask=15}
 }
 function roadblock(t,dt){
  if(p.wanted<3||easy()&&elapsed<20)return;
  const speed=Math.hypot(p.vx,p.vz);
  if(!searching&&elapsed>=nextBlock&&p.mode===1&&speed>4&&!blocks.some(b=>b.model.visible)){
   nextBlock=elapsed+1;
   const yaw=Math.atan2(p.vx,-p.vz),distance=clamp(speed*4,75,185);
   const x=p.x+distance*Math.sin(yaw),z=p.z-distance*Math.cos(yaw);
   const road=city.nearest(x,z,yaw);
   if(road&&Math.hypot(road.x-x,road.z-z)<10&&Math.cos(road.yaw-yaw)>.94){
    const slots=[];
    for(const offset of (p.wanted===5?[-9,-4,1]:[-5,0])){
     const X=road.x+offset*Math.cos(road.yaw),Z=road.z+offset*Math.sin(road.yaw);
     const y=city.ground(X,Z,p.y);
     if(y<0||Math.abs(y-p.y)>6||city.obstacle(X,Z,2.5)>y)break;
     slots.push({x:X,y,z:Z});
    }
    if(slots.length>=2){
     nextBlock=elapsed+21-2*p.wanted;
     slots.forEach((slot,i)=>{
      if(!blocks[i])blocks.push(blockCar(i));
      const b=blocks[i];
      vehicleDamage.reset(b,b.model);
      Object.assign(b,slot,{hp:b.maxHP,yaw:road.yaw+PI/2,vx:0,vz:0,until:elapsed+18});
      b.model.visible=true;b.model.position.set(b.x,b.y+.03,b.z);b.model.rotation.y=-b.yaw;
     });
    }
   }
  }
  let nearest=Infinity;
  for(const b of blocks){
   if(!b.model.visible)continue;
   const d=Math.hypot(p.x-b.x,p.z-b.z);
   if(elapsed>b.until||d>280){b.model.visible=false;continue}
   spikes(b,dt);
   b.lights.forEach((l,j)=>l.visible=Math.floor(t*8+b.index)%2===j);
   if(d<55)life.nearby.push(b);
   if((b.x-p.x)*p.vx+(b.z-p.z)*p.vz>0)nearest=Math.min(nearest,d);
  }
  if(p.mode===1&&nearest<Infinity)status.textContent+=' · Roadblock '+Math.round(nearest)+' m';
 }
 let pending=null;
 function reset(){
  holdUntil=immuneUntil=nextVoice=0;p.restrained=null;p.stagger=0;wasSearching=false;
  airFrame++;hostileUntil=0;scanId++;recognition=0;pending=null;p.responder=null;p.sirenDistance=Infinity;
  if(p.plane?.stolen)p.plane.reported=false;
  armor.hidden=true;armorUntil=0;
  shell.visible=false;missileReady=lost=report=0;cones.length=0;searching=hidden=false;alertBox.hidden=true;
  for(const a of [...aircraft,...jets]){a.model.visible=false;a.evadeUntil=a.evadeReady=0}
  for(const shot of shots)shot.visible=false;
  for(const o of officers)stow(o);
  contact=burst=quiet=caution=p.crimeScore=p.wanted=0;elapsed=nextBlock=0;nextBlast=70;warning=null;trail.length=0;
  for(const car of [...units,...blocks]){
   car.model.visible=car.parked=car.stopping=car.sees=false;car.reconsider=0;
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
  if(on)while(units.length<9)units.push(units.length>=7?tank(units.length):cruiser(units.length));
  reset();
 }
 function trigger(stars=2,repeat=true){
  if(!repeat&&burst>0)return;
  const reported=reportCrime((repeat?[0,10,22,32,55,85]:[0,10,14,20,30,50])[stars]);
  if(reported&&!repeat)burst=stars===1?1.7:.75;
 }
 p.reportCrime=reportCrime;
 function reportCrime(points,alarm=false,clerk=null,confirmed=false){
  if(p.crashed||!p.health||(!confirmed&&!city.real&&inHideout(p)))return false;
  // A clerk who was directly confronted witnessed the robbery inside.
  // A vehicle alarm or a gunshot alone cannot identify the player.
  const seen=p.police&&(confirmed||!clerk&&scan(true));
  const witnesses=clerk||confirmed?[]:life.footTargets.filter(a=>{
   if(a.ped?.impact||a.ped?.gang)return false;
   const dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz);
   if(d>43||Math.abs(a.y-p.y)>5)return false;
   if(a.fx!=null&&dx*a.fx+dz*a.fz<d*.26)return false;
   for(let i=.45;i<d-.15;i+=.6){
    const f=i/d,x=a.x+dx*f,z=a.z+dz*f,y=a.y+(p.y-a.y-(p.eyeDrop||0))*f+1.5;
    if(city.obstacle(x,z,.06)>y||city.ground(x,z,y)>y)return false;
   }
   return true;
  });
  if(witnesses.length){
   for(const a of witnesses){
    if(!a.ped||a.ped.panic?.until>now)continue;
    const run=Math.random()<.71;
    a.ped.panic={start:now,until:now+3+Math.random()*3,run,x:a.x,z:a.z,fromX:p.x,fromZ:p.z};
   }
   if(now>=nextCivil){
    const d=Math.min(...witnesses.map(a=>Math.hypot(a.x-p.x,a.z-p.z)));
    const options=p.police?[0,1,2,3,4,5,6,7]:[0,2,3,4,6,7];
    line('civilian',options[Math.floor(Math.random()*options.length)],d);nextCivil=now+4.5;
   }
  }
  if(!p.police||!seen&&!clerk&&!witnesses.length)return false;
  const delay=seen?.85:4.5;
  // Only report what the witness saw, even if the player leaves before dispatch.
  const spot={x:p.x,y:p.y,z:p.z,yaw:p.yaw,vx:0,vz:0,...description()};
  if(!pending)pending={left:delay,points:0,spot};
  if(delay<=pending.left){pending.left=delay;pending.spot=spot}
  pending.points=alarm?Math.max(pending.points,points):pending.points+points;
  return true;
 }
 function dispatch({points,spot}){
  const previous=p.wanted;
  quiet=0;
  p.crimeScore=Math.min(999,p.crimeScore+points);
  p.wanted=limits.filter(n=>n<=p.crimeScore).length;
  if(!p.wanted){caution=6;return}
  if(previous!==p.wanted)p.penalty?.(p.wanted);
  if(!previous){elapsed=0;trail.length=0}
  if(p.wanted===5&&previous<5)nextBlast=elapsed+2;
  if(!previous||searching){
   Object.assign(lastSeen,{look:null,mode:null},spot);report=0;lost=0;searching=true;
   for(const car of units)car.inspected=false;
  }
  if(!previous)for(const car of units.slice(0,easy()?.cars??[0,1,3,5,6,9][p.wanted]))spawn(car);
 }
 function spawn(car){
  // Approach the report from behind on its street, independent of the escape direction.
  const anchor=lastSeen;
  const road=city.nearest(anchor.x,anchor.z,anchor.yaw);
  if(!road)return;
  const yaw=road.yaw;
  for(let n=0;n<10;n++){
   const distance=28+car.index*17+n*9;
   const x=road.x-Math.sin(yaw)*distance,z=road.z+Math.cos(yaw)*distance;
   const dx=x-p.x,dz=z-p.z;
   if(dx*dx+dz*dz<24*24)continue;
   if(units.some(other=>other.model.visible&&Math.hypot(x-other.x,z-other.z)<8))continue;
   const y=city.ground(x,z);
   if((y<0&&!tunnelAt(x,z))||city.obstacle(x,z,2)>y||(!city.real&&inHideout({x,y,z})))continue;
   vehicleDamage.reset(car,car.model);
   Object.assign(car,{x,y,z,yaw,hp:car.maxHP,speed:12,delay:0,stuck:0,flat:0});
   car.inspected=car.sees=car.stopping=false;
   car.model.position.set(x,y,z);car.model.rotation.y=-yaw;
   car.model.visible=true;return;
  }
 }
 function drive(car,dt,t){
  if(car.parked){
   car.lights.forEach((light,i)=>light.visible=Math.floor(t*7+car.index)%2===i);
   const distance=Math.hypot(p.x-car.x,p.z-car.z);
   if(car.model.visible&&distance<55)life.nearby.push(car);
   if(!car.driver.phase&&distance>90)car.parked=car.model.visible=false;
   return;
  }
  if(t<car.disabledUntil)return;
  if(searching&&(!car.model.visible||car.stuck>3.5))return;
  if(!car.model.visible||(!searching&&Math.hypot(p.x-car.x,p.z-car.z)>315)||car.stuck>3.5){
   car.model.visible=false;spawn(car);if(!car.model.visible)return;
  }
  const distance=Math.hypot(p.x-car.x,p.z-car.z);
  let target=p;
  if(searching){
   if(Math.hypot(lastSeen.x-car.x,lastSeen.z-car.z)<10)car.inspected=true;
   const phase=t*.48+car.index*2.4;
   target=car.inspected?{x:lastSeen.x+Math.sin(phase)*45,z:lastSeen.z+Math.cos(phase)*45}:lastSeen;
  }
  if(p.wanted&&!searching&&distance>15&&trail.length){
   let nearest=Infinity;
   for(let i=0;i<trail.length;i++){
    const d=Math.hypot(trail[i].x-car.x,trail[i].z-car.z);
    if(d<nearest){nearest=d;target=trail[Math.min(i+3,trail.length-1)]}
   }
  }
  const angle=Math.atan2(target.x-car.x,car.z-target.z)-car.yaw;
  const turn=p.wanted?Math.atan2(Math.sin(angle),Math.cos(angle)):0;
  const flat=car.damageParts?.flat;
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
  const stopping=pullOver(car,distance,t);
  // Match speed behind the target and brake before reaching its footprint.
  // Keep trailing cruisers out of the lead car's braking zone.
  const gap=p.mode===0?8:Math.max(8,15-level)+Math.min(9,Math.abs(p.speed||0)*.32);
  const radial=((p.x-car.x)*(p.vx||0)+(p.z-car.z)*(p.vz||0))/Math.max(1,distance);
  const cap=tune?.top??18+level*9;
  const pace=searching?Math.min(13,Math.hypot(target.x-car.x,target.z-car.z)):Math.min(cap,Math.max(0,radial+1.65*(distance-gap)));
  let speed=stopping?0:Math.min(pace,Math.sqrt(42*Math.max(0,distance-6)));
  speed*=Math.max(0,Math.cos(turn));
  for(const other of units){
   if(other===car||!other.model.visible||Math.abs(other.y-car.y)>2)continue;
   const dx=other.x-car.x,dz=other.z-car.z;
   const along=dx*Math.sin(car.yaw)-dz*Math.cos(car.yaw);
   if(along>0&&Math.abs(dx*Math.cos(car.yaw)+dz*Math.sin(car.yaw))<2.85)
    speed=Math.min(speed,Math.sqrt(38*Math.max(0,along-6.2)));
  }
  if(flat||car.engineOut)car.speed+=clamp(-car.speed,-dt*(car.damageParts.drag||6),dt*6);
  else if(!car.delay)car.speed+=clamp(speed-car.speed,-36*dt,12*dt);
  car.speed=Math.min(car.speed,Math.max(0,distance-5.6)/Math.max(.001,dt));
  if(car.sees&&p.mode===1&&distance<48)callout(lastOrder===0?1:0,distance,7);
  car.vx=Math.sin(car.yaw)*car.speed;car.vz=-Math.cos(car.yaw)*car.speed;
  const x=car.x+car.vx*dt,z=car.z+car.vz*dt,y=city.ground(x,z,car.y);
  if((city.real||!inHideout({x,y,z}))&&Math.abs(car.y-y)<1&&city.obstacle(x,z,1.1)<=y&&(y>=0||tunnelAt(x,z))){
   car.x=x;car.z=z;car.y=y;car.stuck=0;
  }else{car.stuck+=dt;car.speed=0;car.vx=car.vz=0}
  car.model.position.set(car.x,car.y+.03,car.z);
  car.model.rotation.y=-car.yaw;
  car.lights.forEach((light,i)=>light.visible=!!p.wanted&&Math.floor(t*7+car.index)%2===i);
  if(!car.tank&&car.agency!==agency()){
   car.agency=agency();
   for(const m of car.model.children)if(m.scale.x===.04)m.material.color.setHex(car.agency==='NYPD'?0x16539c:car.agency==='NJ Police'?0x172331:0x236148);
  }
  if(distance<55)life.nearby.push(car);

 }
 function update(dt,t){
  now=t;
  if(p.mode!==2||p.grounded)hostileUntil=0;
  if(t>=holdUntil||p.mode!==0||!p.wanted)p.restrained=null;
  p.stagger=((p.stagger||0)+(Number(!!p.restrained)-(p.stagger||0))*(1-Math.exp(-dt*11)));
  p.responder=null;p.sirenDistance=Infinity;
  if(!p.health||!p.police)pending=null;
  if(pending&&(pending.left-=dt)<=0){const incident=pending;pending=null;dispatch(incident)}
  airportPatrol(t,dt);
  if(t>=armorUntil)armor.hidden=true;
  burst=Math.max(0,burst-dt);caution=Math.max(0,caution-dt);quiet+=dt;
  if(!p.wanted&&quiet>9)p.crimeScore=0;
  if(!p.police)return;
  if(!p.health){
   for(const o of officers)o.flash.visible=o.tracer.visible=false;
   status.textContent=p.wanted?'Survived '+clock(elapsed)+' · Respawning':'Respawning';return
  }
  if(p.wanted){
   elapsed+=dt;report=Math.max(0,report-dt);
   const seen=scan(false,dt);checkAirport(seen);
   searching=hidden||(!seen&&!report);
   if(searching&&!wasSearching){
    for(const car of units)car.inspected=false;
    if(elapsed>2)callout(7,10,5);
   }
   wasSearching=searching;
   if(searching){
    lost+=dt;warning=null;shell.visible=false;
    if(lost>=searchTime()){reset();status.textContent='Escaped';return}
   }else{
    lost=0;if(seen)remember();
   }
   if(!searching&&p.mode!==2&&!p.crashed){
    const last=trail[trail.length-1];
    if(!last||Math.hypot(last.x-p.x,last.z-p.z)>4){
     if(last&&Math.hypot(last.x-p.x,last.z-p.z)>160)trail.length=0;
     trail.push({x:p.x,z:p.z});if(trail.length>90)trail.shift();
    }
   }
   const seconds=Math.floor(elapsed+1e-7);
   if(seconds>best){
    best=seconds;showBest();
    try{localStorage.setItem(recordKey,String(best))}catch{}
   }
   status.textContent=agency()+' · '+clock(elapsed)+'  ·  '+'★'.repeat(p.wanted)+'☆'.repeat(5-p.wanted);
   if(p.wanted<5)status.textContent+=' · '+p.crimeScore+'/'+limits[p.wanted];
   if(searching)status.textContent+=(hidden?' · Hidden ':recognition>.15?' · Spotting '+Math.floor(recognition*100)+'% · ':' · Searching ')+Math.max(1,Math.ceil(searchTime()-lost))+'s';
   if(searching&&disguise()>.3&&recognition<.15)status.textContent+=' · Outfit changed';
   if(p.wanted>=4)airPatrol(dt,t);
   if(!p.health)return;
   roadblock(t,dt);
   if(p.wanted===5&&!searching&&elapsed>=nextBlast&&!warning&&p.mode!==2&&!p.crashed){
    const tank=units.find(c=>c.tank&&c.model.visible);
    const origin=tank?tank.model.position.clone().add(new T.Vector3(0,2.1,0)):null;
    warning={x:p.x+p.vx*.85,y:p.y,z:p.z+p.vz*.85,at:t+1.4,origin};
   }
   if(warning){
    status.textContent+=warning.origin?' · Tank fire':' · Blast incoming';
    if(warning.origin){
     const u=clamp(1-(warning.at-t)/1.4,0,1);
     shell.visible=true;shell.position.copy(warning.origin).lerp(warning,u);
     shell.position.y+=36*u*(1-u);
    }
    if(t>=warning.at){
     shell.visible=false;blast(warning);warning=null;nextBlast=elapsed+2.7;
    }
   }
  }
  if(!p.wanted){
   checkAirport(scan());
   if(!p.wanted)status.textContent=hidden?'Hidden':p.restricted?'Restricted · Keep out of sight · ★★★★':p.plane?.stolen&&!p.plane.reported?'Stolen aircraft · Unseen':agency()+(caution?' · Warning '+p.crimeScore+'/10':' · Patrol');
  }
  for(const car of units){
   if(car.index<(easy()?.cars??[0,1,3,5,6,9][p.wanted]))drive(car,dt,t);
   else car.model.visible=false;
  }
  if(pending&&!p.wanted)status.textContent='Incident reported · Dispatch in '+Math.ceil(pending.left)+'s';
  if(p.wanted)for(const car of units){
   if(!car.model.visible||car.tank)continue;
   const distance=car.model.position.distanceTo(p);
   if(distance<p.sirenDistance){
    p.sirenDistance=distance;p.responder=car;
    p.sirenPan=((car.x-p.x)*Math.cos(p.view)+(car.z-p.z)*Math.sin(p.view))/Math.max(1,distance);
   }
   const pulse=(t*2.1+car.index*.31)%1;
   car.lights.forEach((lamp,j)=>{
    const phase=pulse-j*.5;
    lamp.visible=phase>=0&&(phase<.14||phase>.21&&phase<.36);
    if(car.tank)lamp.scale.y=lamp.visible?.29:.21;
   });
  }
  footPatrol(dt,t);
 }
 enable(false);
 const sightOffset=new T.Vector3();
 function lockPolice(origin,ray){
  if(!p.police)return null;
  let closest=null,best=.032;
  for(const list of [aircraft,jets,units,blocks,security])for(const unit of list){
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
 function damageArmor(unit,t,bullet){
  unit.hp=Math.max(0,unit.hp-(bullet?10:65));
  if(unit.damageParts)unit.damageParts.body=unit.hp;
  showArmor(unit,t);
  if(unit.hp)trigger(2,false);
  return unit.hp>0;
 }
 life.onTrafficHit=()=>trigger(3);
 life.onPatrolHit=(car,t,bullet)=>{
  if(damageArmor(car,t,bullet))return true;
  trigger(4);
  return false;
 };
 function missileHit(point,t,apply,bullet=false,airGun=false,power=20){
  if(!p.police)return false;
  if(hitOfficer(point,t,apply,bullet,power))return bullet?'damaged':true;
  for(const list of [aircraft,jets,units,blocks,security])for(const unit of list){
   const v=unit.model.position,air=(list===aircraft||list===jets);
   if((bullet&&air&&!airGun)||!unit.model.visible||Math.hypot(point.x-v.x,point.y-v.y-(air?1.6:.85),point.z-v.z)>(air?5:3))continue;
   let componentHit=false;
   if(bullet&&!air&&!unit.tank){
    const x=point.x-v.x,z=point.z-v.z,y=point.y-v.y;
    const c=Math.cos(unit.yaw),s=Math.sin(unit.yaw),side=c*x+s*z,along=c*z-s*x;
    if(Math.abs(side)>1.14||Math.abs(along)>2.56||y<.05||y>(Math.abs(along)<1.48?1.76:1.04))continue;
    if(apply){
     vehicleDamage.hit(unit,unit.model,side,y,along,power);
     componentHit=true;showArmor(unit,t);
     if(unit.hp>0){trigger(2,false);return 'damaged'}
    }
   }
   if(apply){
    if(air&&airGun){
     unit.rounds=(unit.rounds||0)+1;
     if(unit.rounds<6)return 'damaged';
    }
    unit.rounds=0;
    if(!air&&!componentHit&&damageArmor(unit,t,bullet))return 'damaged';
    if(!air&&!unit.tank)life.wrecks.destroy(v.x,v.y,v.z,-unit.model.rotation.y,3,t);
    unit.model.visible=false;unit.disabledUntil=t+15;
    const i=life.nearby.indexOf(unit);if(i>=0)life.nearby.splice(i,1);
    trigger(air||unit.tank?5:4);
   }
   return true;
  }
  return false;
 }
 function alarm(stars,clerk=null,confirmed=false){
  reportCrime(Math.max(0,limits[stars-1]-(p.crimeScore||0)),true,clerk,confirmed);

 }
 return {enable,trigger,get dispatchPending(){return !!pending},airWeaponFired,alarm,update,reset,missileHit,lockPolice,cones,aimDistance};
}
