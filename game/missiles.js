'use strict';
function airMissiles(scene,camera,city,p,pursuit,fx,sound,life,harbor,repairs,currentAircraft,playShot,playImpact){
 const reticle=$('missileAim'),fire=$('fireBtn'),up=new T.Vector3(0,1,0);
 const aim=new T.Vector3(),ray=new T.Vector3(),nose=new T.Vector3();
 const smokeMaterial=new T.MeshBasicMaterial({color:0xe6e8e7,transparent:true,opacity:.45,depthWrite:false});
 const smokeShape=new T.IcosahedronGeometry(1,0);
 const pool=Array.from({length:6},()=>{
  const model=new T.Group();
  function part(r1,r2,h,y,c){
   const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,8),new T.MeshBasicMaterial({color:c}));
   m.position.y=y;model.add(m);
  }
  part(.16,.16,1.45,0,0x464e5b);part(.01,.16,.49,.96,0xe4532e);
  part(.21,.01,2,-1.72,0xff8e22);part(.24,.12,.75,-1.1,0xffef8e);
  scene.add(model);model.visible=false;
  const trail=Array.from({length:17},()=>{const m=new T.Mesh(smokeShape,smokeMaterial);scene.add(m);m.visible=false;return m});
  return {model,trail,dir:new T.Vector3(),distance:0};
 });
 let ready=0,side=1,queued=false;
 const acquireTime=1.2,axis=new T.Vector3();
 let tracking=null,tracked=0;
 function acquire(candidate,dt){
  if(!candidate||candidate.model!==tracking)tracked=0;
  tracking=candidate?.model||null;
  if(tracking)tracked=Math.min(acquireTime,tracked+Math.min(dt,.1));
  const locked=tracked>=acquireTime-1e-6;
  reticle.classList.toggle('tracking',!!tracking&&!locked);
  reticle.classList.toggle('locked',locked);
  if(tracking&&!locked)reticle.style.setProperty('--track',Math.floor(tracked/acquireTime*100)+'%');
  return locked?candidate:null;
 }
 const enabled=()=>p.mode===2&&!p.crashed&&p.health>0&&!p.paused;
 function queue(){if(enabled())queued=true}
 function solid(v){return v.y<=city.ground(v.x,v.z)||v.y<=city.obstacle(v.x,v.z,.15)}
 function target(v,t,apply){
  const police=pursuit.missileHit(v,t,apply);if(police)return police;
  const heavy=city.flights?.missileHit(v,t,apply)||harbor.missileHit?.(v,t,apply);
  if(heavy&&apply)pursuit.trigger(5);
  return heavy||life.missileHit(v,t,apply);
 }
 function launch(t,lock){
  const shot=pool.find(s=>!s.model.visible);
  if(!shot)return;
  // Aim through the sight, compensating for the chase camera's offset.
  pursuit.airWeaponFired(t);pursuit.trigger(3,false);
  shot.lock=lock;
  const pilot=lock?.pilot;
  if(pilot&&!(t<pilot.evadeReady)){
   pilot.evadeUntil=t+.65;pilot.evadeReady=t+4;
  }
  const fighter=p.plane&&planeTypes[p.jetSize].fighter;
  shot.speed=fighter?860:285;
  const range=camera.position.distanceTo(nose);
  for(let d=range+4;d<=1200;d+=2){
   aim.copy(camera.position).addScaledVector(ray,d);
   if(solid(aim)||target(aim,t,false))break;
  }
  const m=shot.model;
  const offset=side*(p.plane?4:1.5);
  if(fighter)m.position.set(offset,1.22,-.6).applyQuaternion(currentAircraft().quaternion).add(currentAircraft().position);
  else{m.position.copy(nose);m.position.x+=offset*Math.cos(p.yaw);m.position.z+=offset*Math.sin(p.yaw)}
  shot.dir.copy(aim).sub(m.position).normalize();m.quaternion.setFromUnitVectors(up,shot.dir);
  shot.distance=0;m.visible=true;side*=-1;ready=t+.8;sound.hit(.38);
 }
 let automatic=false;
 const selector=document.createElement('button');
 selector.id='weaponSwitch';selector.className='glass';selector.hidden=true;
 selector.title='Switch aircraft weapon (T)';
 selector.onclick=switchWeapon;document.body.appendChild(selector);
 function switchWeapon(){
  if(!enabled())return;
  automatic=!automatic;queued=false;acquire(null,0);
 }
 const pods=new T.Group(),muzzles=[];
 const steel=new T.MeshStandardMaterial({color:0x303b48,metalness:.55,roughness:.44});
 for(const side of [-1,1]){
  const mount=new T.Group();pods.add(mount);
  const barrel=new T.Mesh(new T.CylinderGeometry(.1,.12,1.66,10),steel);
  barrel.rotation.x=Math.PI/2;mount.add(barrel);
  const caseMesh=new T.Mesh(new T.BoxGeometry(.38,.45,.95),steel);
  caseMesh.position.z=.55;mount.add(caseMesh);
  const flash=new T.Mesh(new T.ConeGeometry(.21,.95,8),new T.MeshBasicMaterial({color:0xffca56}));
  flash.rotation.x=-Math.PI/2;flash.position.z=-1.27;mount.add(flash);
  muzzles.push({mount,flash,side});
 }
 const bullets=Array.from({length:32},()=>{
  const mesh=new T.Mesh(new T.BoxGeometry(.085,.085,1.7),new T.MeshBasicMaterial({color:0xffc14a}));
  mesh.visible=false;scene.add(mesh);return mesh;
 });
 const forward=new T.Vector3(0,0,-1),offset=new T.Vector3();
 let nextRound=0,heat=0,cooldown=0,lastShot=-Infinity;
 const capacity=10,lockSeconds=10;
 const meter=document.createElement('div');
 meter.id='gunHeat';meter.hidden=true;
 meter.innerHTML='<div><span>GUN HEAT</span><b></b></div><progress aria-label="Gun heat" max="10" value="0"></progress>';
 $('hud').appendChild(meter);
 const fill=meter.lastChild,label=meter.querySelector('span'),value=meter.querySelector('b');
 function updateHeat(t,dt,pressed){
  const armed=enabled()&&automatic;
  const firing=armed&&pressed&&cooldown<=0;
  if(cooldown>0){
   cooldown=Math.max(0,cooldown-dt);
   if(cooldown<1e-7)cooldown=0;
   heat=capacity*cooldown/lockSeconds;
  }else if(firing){
   heat+=dt;
   if(heat>=capacity-1e-7){heat=capacity;cooldown=lockSeconds}
  }else heat=Math.max(0,heat-dt*.6);
  meter.hidden=!armed;
  if(armed){
   meter.classList.toggle('hot',heat>=7.5);
   meter.classList.toggle('locked',cooldown>0);
   fill.value=heat;
   label.textContent=cooldown?'COOLING':'GUN HEAT';
   value.textContent=cooldown?Math.ceil(cooldown-1e-7)+'s':Math.floor(heat*10+1e-7)+'%';
  }
  const shot=firing&&t>=nextRound;
  if(shot)lastShot=t;
  const pulse=Math.max(0,1-(t-lastShot)/.075);
  pods.visible=armed;
  if(armed){
   if(pods.parent!==currentAircraft())currentAircraft().add(pods);
   const fighter=p.plane&&planeTypes[p.jetSize].fighter,large=p.jetSize>0&&!fighter;
   for(const {mount,flash,side} of muzzles){
    if(fighter)mount.position.set(side*1.65,1.36,-1.28);
    else mount.position.set(side*(large?4:p.plane?1.65:1.27),large?2.58:p.plane?1.04:1.15,large?-1.6:p.plane?-1.1:-1.65);
    flash.visible=pulse>0;flash.scale.setScalar(pulse);
   }
  }
  machineGuns(t,dt,shot);
 }
 function machineGuns(t,dt,shot){
  if(shot){
   nextRound=t+.13;pursuit.airWeaponFired(t);pursuit.trigger(1,false);playShot(p,.58,13);
   const orientation=new T.Euler(p.tilt,-p.yaw,p.roll,'YXZ');
   {
    sight.kick(13);
    const start=camera.position.distanceTo(currentAircraft().position);
    for(let d=start+3;d<start+700;d+=2){
     aim.copy(camera.position).addScaledVector(ray,d);
     if(solid(aim)||target(aim,t,false))break;
    }
   }
   for(const {flash} of muzzles){
    const b=bullets.find(b=>!b.visible);if(!b)break;
    b.rotation.copy(orientation);
    flash.getWorldPosition(b.position);
    b.quaternion.setFromUnitVectors(forward,offset.copy(aim).sub(b.position).normalize());
    b.visible=true;b.distance=0;
   }
  }
  for(const b of bullets){
   if(!b.visible)continue;
   let part='';
   const reportPart=value=>{part=value};
   for(let left=dt*740;left>0&&b.visible;left-=.24){
    const d=Math.min(.24,left);b.translateZ(-d);b.distance+=d;
    const v=b.position;
    const dir=offset.copy(forward).applyQuaternion(b.quaternion);
    if(city.obstacle(v.x,v.z,0)>v.y||v.y<=city.ground(v.x,v.z,v.y)){
     b.visible=false;fx.bulletImpact(v,dir,'stone');playImpact(v,'stone',20);break;
    }
    life.lastHit='';
    const hit=pursuit.missileHit(v,t,true,true,true,20,reportPart)||life.missileHit(v,t,true,true);
    if(hit==='damaged'){
     b.visible=false;
     const surface=bulletSurface(part||life.lastHit);
     if(surface){fx.bulletImpact(v,dir,surface);playImpact(v,surface,20)}
    }else if(hit||city.flights?.missileHit(v,t,true)){
     if(!hit&&v.y>city.ground(v.x,v.z)+6)pursuit.trigger(5);
     b.visible=false;fx.blast(v.x,v.y,v.z);sound.blast();
    }else if(life.hitPedestrian?.(v,t,dir,20)){
     b.visible=false;
    }else{
     const panel=repairs.panelHit(v,t,true);
     if(panel||repairs.bullet(v,dir,t)){
      b.visible=false;fx.spark(v.x,v.y,v.z,0,1,0,.25);
      playImpact(v,panel?'metal':'stone',20);
     }else if(b.distance>700)b.visible=false;
    }
   }
  }
 }
 function clear(){
  lastShot=-Infinity;nextRound=0;for(const b of bullets)b.visible=false;
  queued=false;ready=0;acquire(null,0);
  for(const s of pool){s.model.visible=false;for(const puff of s.trail)puff.visible=false}
 }
 function update(t,dt,held){
  selector.hidden=!enabled();
  selector.textContent=automatic?'Machine guns ⇄':'Missiles ⇄';
  selector.setAttribute('aria-pressed',String(automatic));
  const on=enabled();fire.hidden=!on;reticle.hidden=!on;
  let lock=null;
  if(on){
   sight.ray(camera,ray);
   if(on&&!automatic)lock=pursuit.lockPolice(camera.position,ray);
  }
  if(!p.paused)updateHeat(t,dt,held||queued);
  lock=acquire(lock,dt);
  if(on&&!automatic&&(held||queued)&&t>=ready){
   nose.set(p.x,p.y+1.5,p.z);launch(t,lock);
  }
  queued=false;
  reticle.classList.toggle('loading',automatic?cooldown>0:t<ready);
  fire.textContent=automatic?(cooldown?Math.ceil(cooldown)+"s":"Fire"):t<ready?(ready-t).toFixed(1):'Fire';
  for(const s of pool){
   const m=s.model;if(!m.visible)continue;
   if(s.lock?.model.visible){
    aim.copy(s.lock.model.position);aim.y+=s.lock.height;
    aim.sub(m.position).normalize();
    const angle=s.dir.angleTo(aim),limit=dt*(s.speed>500?1.15:.85);
    // A hard crossing or overshoot breaks guidance for the rest of this flight.
    if(angle>.61)s.lock=null;
    else{
     if(angle<=limit)s.dir.copy(aim);
     else s.dir.applyAxisAngle(axis.crossVectors(s.dir,aim).normalize(),limit);
     m.quaternion.setFromUnitVectors(up,s.dir);
    }
   }else s.lock=null;
   for(let left=dt*s.speed;left>0&&m.visible;left-=1){
    const step=Math.min(1,left);m.position.addScaledVector(s.dir,step);s.distance+=step;
    const v=m.position;
    const vehicle=target(v,t,true);
    const sign=!vehicle&&repairs.panelHit(v,t);
    if(vehicle||sign||solid(v)){
     if(!vehicle&&!sign&&v.y>city.ground(v.x,v.z))repairs.missile(v,s.dir,t);
     const water=v.y<0&&city.ground(v.x,v.z)<0;
     if(vehicle==='damaged'){fx.spark(v.x,v.y,v.z,0,2,0,1);sound.hit(.95)}
     else if(!p.crashed){fx.blast(v.x,v.y,v.z,0,0,0,water);sound.blast(water)}
     m.visible=false;
    }else if(s.distance>1200)m.visible=false;
   }
   s.trail.forEach((puff,i)=>{
    puff.visible=m.visible&&s.distance>i*1.7;
    puff.position.copy(m.position).addScaledVector(s.dir,-2-i*1.7);
    puff.scale.setScalar(.19+i*.043);
   });
  }
 }
 return {queue,update,clear,switchWeapon};
}
