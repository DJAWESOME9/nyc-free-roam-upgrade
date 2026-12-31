'use strict';
// Jet skis and speedboats on the rivers and harbor, with police water chases.
function boatSystem({p,city,scene,world,pursuit,hurt,notify,character,locked}){
 const T=THREE,SEA=-3,{sin,cos,hypot,min,max,abs,atan2,PI}=Math;
 const wet=(x,z)=>!city.onLand(x,z);
 const wrap=a=>atan2(sin(a),cos(a));
 const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
 const kinds={
  ski:{name:'Jet ski',top:29,power:15,turn:2.1,grip:3.2,deck:.5,helm:.35,cam:[8.5,3.6],nose:1.7},
  boat:{name:'Speedboat',top:38,power:11,turn:1.35,grip:2,deck:.42,helm:1.1,cam:[13,5.2],nose:3.8}
 };
 const material=(color,extra)=>new T.MeshStandardMaterial({color,roughness:.45,metalness:.2,...extra});
 const M={orange:material(0xff6a1f),red:material(0xc92f3c),white:material(0xf4f2ea),navy:material(0x16335c),
  black:material(0x1c2126),metal:material(0x9fadb5,{metalness:.7}),glass:material(0x5fb4d6,{transparent:true,opacity:.55}),
  wood:material(0x9a7650,{roughness:.85,metalness:0}),seat:material(0xd8c6a0),skin:material(0xc98f6b),
  lamp:new T.MeshBasicMaterial({color:0x36e0ff}),lampRed:new T.MeshBasicMaterial({color:0xff2233}),lampBlue:new T.MeshBasicMaterial({color:0x2266ff})};
 function add(group,geometry,mat,x=0,y=0,z=0){const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);group.add(m);return m}
 const box=(g,mat,w,h,l,x,y,z)=>add(g,new T.BoxGeometry(w,h,l),mat,x,y,z);
 // Pointed planform, bow toward -z, extruded upward from the waterline.
 function hull(g,mat,w,l,h,y){
  const s=new T.Shape(),a=w/2,b=l/2;
  s.moveTo(-a*.86,-b);s.lineTo(a*.86,-b);s.lineTo(a,-b*.2);s.quadraticCurveTo(a*.92,b*.6,0,b);
  s.quadraticCurveTo(-a*.92,b*.6,-a,-b*.2);s.closePath();
  const geometry=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:8});
  geometry.rotateX(-PI/2);
  return add(g,geometry,mat,0,y,0);
 }
 function jetSki(color=M.orange){
  const g=new T.Group();
  hull(g,M.white,1.25,3.1,.3,-.12);hull(g,color,1.12,2.9,.24,.18);
  box(g,M.black,.46,.22,1.25,0,.55,.45);
  box(g,color,.62,.3,.7,0,.56,-.6).rotation.x=-.3;
  box(g,M.black,.09,.55,.09,0,.82,-.45).rotation.x=.35;
  box(g,M.metal,.85,.07,.07,0,1.08,-.35);
  return g;
 }
 function speedBoat(color=M.red,police=false){
  const g=new T.Group();
  hull(g,M.white,2.7,7.6,.5,-.2);hull(g,color,2.74,7.64,.22,.3);
  box(g,M.wood,1.9,.04,2.6,0,.55,1.2);
  for(const x of [-1.2,1.2])box(g,M.white,.16,.34,4.2,x,.68,1.4);
  box(g,color,1.9,.34,1.7,0,.68,-1.35);
  const screen=box(g,M.glass,2.2,.55,.07,0,1.05,-.45);screen.rotation.x=.45;
  box(g,M.seat,1.8,.34,.55,0,.72,2.5);box(g,M.seat,1.8,.6,.16,0,.9,2.85);
  box(g,M.black,.6,.75,.45,0,.6,3.95);
  if(police){
   box(g,M.white,1.7,.9,1.3,0,1.05,.2);box(g,M.glass,1.74,.36,1.34,0,1.3,.2);box(g,M.navy,1.9,.1,1.6,0,1.55,.2);
   g.userData.lights=[box(g,M.lampRed,.55,.22,.3,-.45,1.72,.2),box(g,M.lampBlue,.55,.22,.3,.45,1.72,.2)];
   for(const x of [-.6,.6]){
    box(g,M.navy,.46,.75,.3,x,1,1.55);add(g,new T.SphereGeometry(.17,8,6),M.skin,x,1.55,1.55);box(g,M.black,.34,.11,.34,x,1.72,1.55);
   }
  }
  return g;
 }

 // Docks: walk outward from street corners until the river, then keep spread-out spots.
 function findDocks(){
  const found=[],open=(x,z)=>city.onLand(x,z)&&city.obstacle(x,z,.6)<=0;
  const list=[...city.intersections].sort((a,b)=>hypot(a.x-city.start.x,a.z-city.start.z)-hypot(b.x-city.start.x,b.z-city.start.z));
  for(const corner of list){
   if(found.length>=10)break;
   if(found.some(d=>hypot(d.x-corner.x,d.z-corner.z)<900))continue;
   for(let i=0;i<8;i++){
    const yaw=i*PI/4,dx=sin(yaw),dz=-cos(yaw);
    let r=4;while(r<190&&open(corner.x+dx*r,corner.z+dz*r))r+=3;
    if(r>=190||city.onLand(corner.x+dx*r,corner.z+dz*r))continue;
    let low=r-3,high=r;for(let n=0;n<8;n++){const m=(low+high)/2;city.onLand(corner.x+dx*m,corner.z+dz*m)?low=m:high=m}
    const x=corner.x+dx*low,z=corner.z+dz*low;
    if([4,10,18,30,55,85].some(u=>city.onLand(x+dx*u,z+dz*u)))continue;
    if(found.some(d=>hypot(d.x-x,d.z-z)<900))continue;
    found.push({x,z,yaw,dx,dz,name:'Boat dock '+(found.length+1)+' · '+city.district(corner.x,corner.z)});
    break;
   }
  }
  return found;
 }
 const docks=findDocks();
 for(const d of docks){
  const g=new T.Group();g.position.set(d.x,0,d.z);g.rotation.y=-d.yaw;scene.add(g);d.group=g;
  box(g,M.wood,3.4,.28,11,0,-2.55,-6.5);
  const ramp=box(g,M.wood,2.4,.18,3.6,0,-1.22,-.2);ramp.rotation.x=-.8;
  for(const x of [-1.6,1.6])for(let u=2;u<=12;u+=5)box(g,M.black,.3,1.5,.3,x,-2.6,-u);
  box(g,M.metal,.18,9,.18,1.5,2,-.6);
  add(g,new T.SphereGeometry(.6,12,8),M.lamp,1.5,6.8,-.6);
  box(g,M.navy,2.4,.9,.12,1.5,5.4,-.6);
  const ski=jetSki();ski.position.set(-3,SEA+.12,-8);g.add(ski);
  const boat=speedBoat();boat.position.set(3.6,SEA+.1,-9);g.add(boat);
  d.parked={ski,boat};
 }
 window.nycDocks=docks;

 const rides={ski:jetSki(),boat:speedBoat()};
 for(const g of Object.values(rides)){g.visible=false;g.rotation.order='YXZ';scene.add(g)}
 let kind=null,vx=0,vz=0,bump=0,clock=0,chase=null,caught=0,offer=null,message='',messageUntil=0,exit=null;
 const police=[];
 const say=(text,seconds=3.5)=>{message=text;messageUntil=clock+seconds;notify(text)};

 // Wake foam.
 const foam=[],foamGeometry=new T.CircleGeometry(.5,10).rotateX(-PI/2);
 for(let i=0;i<90;i++){
  const m=add(scene,foamGeometry,new T.MeshBasicMaterial({color:0xeaf8ff,transparent:true,opacity:0,depthWrite:false}),0,SEA+.14,0);
  m.visible=false;m.renderOrder=6;foam.push({m,life:0});
 }
 let foamNext=0;
 function splash(x,z,size){
  const f=foam[foamNext=(foamNext+1)%foam.length];
  f.life=1;f.size=size;f.m.visible=true;f.m.position.x=x+(Math.random()-.5);f.m.position.z=z+(Math.random()-.5);
 }

 // Engine note, only once the player has boarded.
 let audio,engine,gain;
 function syncAudio(audible){
  if(audible||!gain)return;
  const t=audio.currentTime;
  gain.gain.cancelScheduledValues(t);gain.gain.setValueAtTime(0,t);
 }
 function motor(level,speed){
  const muted=p.paused||document.hidden||document.getElementById('audioBtn')?.getAttribute('aria-label')==='Turn sound on';
  if(!audio){
   if(!level||muted)return;
   try{
    const Audio=window.AudioContext||window.webkitAudioContext;
    audio=new Audio();engine=audio.createOscillator();gain=audio.createGain();
    const cut=audio.createBiquadFilter();cut.type='lowpass';cut.frequency.value=420;
    engine.type='sawtooth';gain.gain.value=0;engine.connect(cut);cut.connect(gain);gain.connect(audio.destination);engine.start();
   }catch{audio=null;return}
  }
  if(muted){syncAudio(false);return}
  if(level&&audio.state==='suspended')audio.resume().catch(()=>{});
  engine.frequency.setTargetAtTime(48+speed*3.4,audio.currentTime,.08);
  gain.gain.setTargetAtTime(muted||p.paused?0:level*(.05+speed*.0016),audio.currentTime,.1);
 }

 function waterNear(){
  if(p.mode!==0||p.boat||!p.grounded||!p.health||p.crashed||p.ride||p.restrained||p.chute||p.y<-1||p.y>1.5||locked())return null;
  for(const r of [3,6])for(let i=0;i<8;i++){
   const yaw=p.yaw+i*PI/4,x=p.x+sin(yaw)*r,z=p.z-cos(yaw)*r;
   if(wet(x,z)&&wet(x+sin(yaw)*6,z-cos(yaw)*6)&&city.ground(x,z)<0)return{x:x+sin(yaw)*4,z:z-cos(yaw)*4,yaw};
  }
  return null;
 }
 const dockNear=()=>docks.find(d=>hypot(p.x-d.x,p.z-d.z)<9);
 function board(type){
  const dock=dockNear();
  const spot=dock?{x:dock.x+dock.dx*17,z:dock.z+dock.dz*17,yaw:dock.yaw}:waterNear();
  if(!spot||p.mode!==0||!p.health||p.crashed||locked())return false;
  kind=type;p.boat={type};vx=vz=caught=0;exit=null;
  Object.assign(p,{x:spot.x,z:spot.z,y:SEA,yaw:spot.yaw,view:spot.yaw,orbit:0,pitch:0,speed:0,vx:0,vz:0,vy:0,grounded:true,clearance:0,crouchOn:false});
  rides[type].visible=true;if(dock)dock.parked[type].visible=false;
  motor(1,0);
  say(kinds[type].name+' · W throttle, A/D steer, Shift boost, E step off, T water chase',6);
  return true;
 }
 function landing(){
  for(const r of [3,5,7,10,13])for(let i=0;i<12;i++){
   const a=p.yaw+i*PI/6,x=p.x+sin(a)*r,z=p.z-cos(a)*r;
   if(city.onLand(x,z)&&city.obstacle(x,z,.5)<=0)return{x,z};
  }
  const d=docks.find(d=>hypot(p.x-(d.x+d.dx*10),p.z-(d.z+d.dz*10))<15);
  return d?{x:d.x-d.dx*2,z:d.z-d.dz*2}:null;
 }
 function leave(){
  if(!p.boat)return;
  rides[kind].visible=false;p.boat=null;kind=null;vx=vz=0;endChase();motor(0,0);
  for(const d of docks)for(const m of Object.values(d.parked))m.visible=true;
 }
 function stepOff(){
  const spot=exit||landing();
  if(!spot)return say('Pull up to shore or a dock to step off');
  if(abs(p.speed)>9)return say('Slow down to step off');
  if(chase?.mission)say('Water chase abandoned');
  leave();
  Object.assign(p,{x:spot.x,z:spot.z,y:0,speed:0,vx:0,vz:0,vy:0,grounded:true,clearance:0,orbit:0});
 }

 function drive(dt,input,mouse){
  const k=kinds[kind],throttle=input.dir,boost=input.boost&&throttle>0;
  const forward=vx*sin(p.yaw)-vz*cos(p.yaw);
  const view=p.yaw+p.orbit;
  // Rudders need water moving past them.
  p.yaw=wrap(p.yaw+input.turn*k.turn*(.35+min(1,abs(forward)/9)*.65)*(forward<-.5?-1:1)*dt);
  p.orbit=mouse?wrap(view-p.yaw):damp(p.orbit,0,abs(forward)>3?1.6:0,dt);
  const s=sin(p.yaw),c=cos(p.yaw),top=k.top*(boost?1.22:1);
  let ahead=vx*s-vz*c,side=vx*c+vz*s;
  if(throttle>0)ahead+=k.power*(boost?1.4:1)*(1-min(1,max(0,ahead)/top)**2)*dt;
  else if(throttle<0)ahead=max(-7,ahead-(ahead>0?16:5)*dt);
  if(input.brake)ahead=damp(ahead,0,2.2,dt);
  ahead=damp(ahead,0,throttle>0?.04:.45,dt);
  side=damp(side,0,input.brake?1:k.grip,dt);
  vx=s*ahead+c*side;vz=-c*ahead+s*side;
  const x=p.x+vx*dt,z=p.z+vz*dt,n=ahead<0?-k.nose:k.nose;
  if(wet(x,z)&&wet(x+s*n,z-c*n)&&abs(x)<30000&&abs(z)<30000){p.x=x;p.z=z}
  else{
   const hit=hypot(vx,vz);vx*=-.3;vz*=-.3;
   const bx=p.x+vx*dt*3,bz=p.z+vz*dt*3;if(wet(bx,bz)){p.x=bx;p.z=bz}
   if(hit>19&&clock>bump){bump=clock+1;hurt(min(35,(hit-17)*1.6))}
  }
  p.speed=vx*sin(p.yaw)-vz*cos(p.yaw);p.vx=vx;p.vz=vz;p.vy=0;p.y=SEA;p.grounded=true;p.clearance=0;p.view=p.yaw+p.orbit;
  p.steer=input.turn;
 }

 // Police boats.
 function launch(){
  for(let i=0;i<14;i++){
   const a=p.yaw+PI+(i%2?1:-1)*i*.22+(police.length%2?.3:-.3),r=i<7?120:70;
   const x=p.x+sin(a)*r,z=p.z-cos(a)*r;
   if(!wet(x,z)||!wet(x+6,z)||!wet(x-6,z))continue;
   const mesh=speedBoat(M.navy,true);mesh.rotation.order='YXZ';scene.add(mesh);
   police.push({mesh,x,z,yaw:atan2(p.x-x,-(p.z-z)),speed:14,ram:0});
   return;
  }
 }
 function endChase(){
  for(const b of police)scene.remove(b.mesh);
  police.length=0;chase=null;caught=0;
 }
 function startChase(){
  if(!p.boat||chase?.mission)return;
  chase={mission:true,time:60,next:0};
  say('Water chase · Stay loose for 60 seconds or get far away. $1,500',5);
 }
 function payout(amount){
  const d=world.data;
  if(p.lifeMode)d.cash+=amount;else d.lootTotal=(d.lootTotal||0)+amount;
  world.save();
 }
 function busted(){
  const d=world.data,fine=500;
  if(p.lifeMode)d.cash=max(0,d.cash-fine);else d.spent=(d.spent||0)+fine;
  world.save();
  const dock=[...docks].sort((a,b)=>hypot(a.x-p.x,a.z-p.z)-hypot(b.x-p.x,b.z-p.z))[0];
  leave();if(p.wanted)pursuit.reset();
  if(dock)Object.assign(p,{x:dock.x-dock.dx*3,z:dock.z-dock.dz*3,y:0,yaw:dock.yaw,view:dock.yaw,orbit:0,speed:0,vx:0,vz:0,vy:0,grounded:true,clearance:0});
  say('Busted on the water · $500 fine',5);
 }
 function hunt(dt){
  const wanted=p.wanted||0;
  if(!chase&&wanted>0)chase={mission:false,next:clock+1.5};
  if(!chase)return;
  if(!chase.mission&&!wanted){endChase();say('You shook the harbor patrol');return}
  const count=chase.mission?min(4,2+Math.floor((60-chase.time)/20)):min(4,wanted+1);
  if(police.length<count&&clock>=chase.next){launch();chase.next=clock+2}
  let nearest=Infinity;
  for(const b of police){
   const d=hypot(p.x-b.x,p.z-b.z);
   const want=atan2(p.x+vx*.8-b.x,-(p.z+vz*.8-b.z));
   let heading=want;
   for(const turn of [0,.5,-.5,1.1,-1.1,1.8,-1.8,PI]){
    const a=want+turn;
    if(wet(b.x+sin(a)*16,b.z-cos(a)*16)&&wet(b.x+sin(a)*7,b.z-cos(a)*7)){heading=a;break}
   }
   const rate=1.5*dt;b.yaw=wrap(b.yaw+max(-rate,min(rate,wrap(heading-b.yaw))));
   // Fast enough to catch a cruising player, slow enough to lose with boost.
   b.speed=damp(b.speed,d>220?40:d<7?max(4,abs(p.speed)):28,1.1,dt);
   for(const o of police)if(o!==b){
    const gap=hypot(b.x-o.x,b.z-o.z);
    if(gap<7&&gap>.1){const push=(7-gap)*dt,x=b.x+(b.x-o.x)/gap*push,z=b.z+(b.z-o.z)/gap*push;if(wet(x,z)){b.x=x;b.z=z}}
   }
   const x=b.x+sin(b.yaw)*b.speed*dt,z=b.z-cos(b.yaw)*b.speed*dt;
   if(wet(x,z)){b.x=x;b.z=z}else{b.speed*=.4;b.yaw=wrap(b.yaw+2.2*dt)}
   // Hulls never stack on top of the player.
   const gap=hypot(b.x-p.x,b.z-p.z);
   if(gap<6&&gap>.1){const ox=p.x+(b.x-p.x)/gap*6,oz=p.z+(b.z-p.z)/gap*6;if(wet(ox,oz)){b.x=ox;b.z=oz}}
   if(d<6.4&&clock>b.ram){
    b.ram=clock+2.5;
    if(abs(b.speed-p.speed)>5){hurt(6);vx+=(p.x-b.x)/max(1,d)*5;vz+=(p.z-b.z)/max(1,d)*5;b.speed*=.5}
   }
   nearest=min(nearest,d);
   if(hypot(p.x-b.x,p.z-b.z)>900){b.x=p.x;b.z=p.z;b.gone=true}
   splash(b.x-sin(b.yaw)*4,b.z+cos(b.yaw)*4,1.3);
  }
  for(let i=police.length-1;i>=0;i--)if(police[i].gone){scene.remove(police[i].mesh);police.splice(i,1)}
  caught=nearest<10&&abs(p.speed)<4?caught+dt:max(0,caught-dt*2);
  if(caught>2.5)return busted();
  if(chase?.mission){
   chase.time-=dt;
   if(chase.time<=0||chase.time<50&&police.length&&nearest>380){
    payout(1500);endChase();say('You lost the harbor patrol · +$1,500',5);
   }
  }
 }

 // Prompts and touch buttons.
 const bar=document.createElement('div');bar.id='boatBar';
 bar.style.cssText='position:fixed;left:50%;bottom:104px;transform:translateX(-50%);display:flex;gap:8px;align-items:center;z-index:6;white-space:nowrap;font:600 14px/1.2 system-ui,sans-serif;color:#fff';
 document.getElementById('hud').append(bar);
 const info=document.createElement('span');
 info.style.cssText='background:rgba(10,20,32,.85);border-radius:10px;padding:10px 12px';bar.append(info);
 function button(action){
  const b=document.createElement('button');
  b.style.cssText='pointer-events:auto;background:#ffc44d;color:#14202e;border:0;border-radius:10px;padding:10px 14px;font:inherit;cursor:pointer';
  b.onclick=()=>{b.blur();action()};bar.append(b);return b;
 }
 const first=button(()=>p.boat?stepOff():board('ski')),second=button(()=>p.boat?startChase():board('boat'));
 function show(el,text){if(el.hidden!==!text)el.hidden=!text;if(text&&el.textContent!==text)el.textContent=text;el.style.display=text?'':'none'}

 function key(code){
  if(p.boat){
   if(code==='KeyE'){stepOff();return true}
   if(code==='KeyT'){startChase();return true}
   // Everything that would move the walker stays off while afloat.
   return !['Escape','KeyP','KeyM','Tab','KeyL','Slash','Missions'].includes(code);
  }
  if((code==='KeyE'||code==='KeyB')&&offer)return board(code==='KeyE'?'ski':'boat');
  return false;
 }

 function update(t,dt){
  clock=t;
  if(p.boat&&(!p.health||p.crashed||p.mode!==0||p.restrained))leave();
  if(p.paused){motor(p.boat?1:0,0);bar.style.display='none';return}
  bar.style.display='flex';
  offer=p.boat?null:dockNear()&&p.mode===0&&p.y>-1&&!locked()?true:waterNear();
  if(p.boat){
   const speed=abs(p.speed),k=kinds[kind],m=rides[kind];
   const roll=-(p.steer||0)*min(1,speed/18)*(kind==='ski'?.34:.18);
   m.position.set(p.x,SEA+.14+sin(t*2.3)*.05,p.z);
   m.rotation.set(min(.14,speed*.0045),-p.yaw,roll);
   if(speed>2){
    const back=k.nose+.2;splash(p.x-sin(p.yaw)*back,p.z+cos(p.yaw)*back,.45+speed*.03);
   }
   hunt(dt);
   if(p.boat){exit=landing();motor(1,speed)}
  }
  for(const b of police){
   b.mesh.position.set(b.x,SEA+.14+sin(t*2+b.x)*.06,b.z);b.mesh.rotation.set(min(.12,b.speed*.004),-b.yaw,0);
   const lights=b.mesh.userData.lights,on=Math.floor(t*6)%2;lights[0].visible=!!on;lights[1].visible=!on;
  }
  for(const f of foam)if(f.m.visible){
   f.life-=dt*.8;if(f.life<=0){f.m.visible=false;continue}
   f.m.scale.setScalar(f.size*(2.2-f.life*1.4));f.m.material.opacity=f.life*.3;
  }
  if(p.boat){
   const text=chase?(chase.mission?'Water chase · '+Math.ceil(chase.time)+'s':'Harbor patrol after you')+(caught>.2?' · Move!':''):'';
   show(info,text||(clock<messageUntil?message:''));
   show(first,exit&&abs(p.speed)<9?'E · Step off':'');
   show(second,chase?'':'T · Water chase $1,500');
  }else{
   show(info,clock<messageUntil?message:'');
   show(first,offer?'E · Jet ski':'');show(second,offer?'B · Speedboat':'');
  }
 }
 // Stand the character at the helm.
 function pose(model,t){
  if(!p.boat)return;
  const k=kinds[kind];
  model.visible=true;
  model.position.set(p.x-sin(p.yaw)*k.helm,SEA+.14+k.deck+sin(t*2.3)*.05,p.z+cos(p.yaw)*k.helm);
  model.rotation.set(0,-p.yaw,rides[kind].rotation.z*.6,'YXZ');
 }
 function frame(camera){
  const k=kinds[kind],a=p.yaw+p.orbit,d=k.cam[0]*(p.close?.6:1)*(p.zoom||1),h=k.cam[1]*(p.close?.65:1)+p.pitch*8;
  camera.position.set(p.x-sin(a)*d,SEA+max(1.4,h),p.z+cos(a)*d);
  camera.lookAt(p.x+sin(a)*3,SEA+1.4,p.z-cos(a)*3);
 }
 return {update,drive,key,pose,frame,leave,syncAudio,docks,board,model:color=>speedBoat(color),startChase,police,get chase(){return chase}};
}
