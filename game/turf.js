// Turf war: a rival crew, the Harbor Kings, holds a corner. Clear their lookouts, hold off the backup, then drop the boss.
function turfSystem(api){
 const {p,city,scene,life}=api;
 const flash=new T.MeshBasicMaterial({color:0xffd477}),line=new T.BoxGeometry(.026,.026,1);
 const crew=['KINGS','Gang','HK',0x8e1222,0x16181d,0xd9a826,'suit'],chief=['KINGS','Boss','HK',0xd9a826,0x16181d,0x8e1222,'suit'];
 let war=null,members=[],beam=null,clock=0;
 const solid=(x,z,y)=>city.obstacle(x,z,.32)>y+.45;
 function add(x,z,boss){
  const y=city.ground(x,z,p.y),model=createWalker(0,boss?0:members.length%3,false,boss?chief:crew),gun=carriedModel(boss?4:2);
  model.sockets.hands[1].add(gun);gun.visible=false;
  const tracer=new T.Mesh(line,flash);tracer.visible=false;
  if(boss)model.scale.multiplyScalar(1.16);
  model.position.set(x,y,z);model.rotation.y=Math.random()*6.28;scene.add(model,tracer);
  const m={gang:true,boss,sz:boss?1.16:1,impact:null,panic:null,hp:boss?280:55,model,gun,tracer,fireAt:0,shot:-9,fell:0};
  m.hit=power=>{
   if(m.impact)return;
   m.hp-=power||30;if(war)war.hot=true;
   if(m.hp<=0){p.reportMurder();api.ammo(6);m.impact={down:true};m.fell=clock;m.gun.visible=m.tracer.visible=false}
  };
  members.push(m);return m;
 }
 function spawn(count,boss,ring=3){
  const at=war.at;let placed=0;
  for(let i=0;i<60&&placed<count;i++){
   const a=i*2.4,r=ring+i*.35,x=at.x+Math.cos(a)*r,z=at.z+Math.sin(a)*r;
   if(solid(x,z,city.ground(x,z,p.y)))continue;
   add(x,z,boss&&!placed);placed++;
  }
  return placed;
 }
 function clear(){
  for(const m of members)scene.remove(m.model,m.tracer);
  members=[];p.blips=null;
  for(let i=life.footTargets.length-1;i>=0;i--)if(life.footTargets[i].ped.gang)life.footTargets.splice(i,1);
  if(beam)beam.visible=false;
 }
 function start(){
  if(war)return true;
  let at=null;
  for(let i=0;i<24&&!at;i++){
   const a=(p.yaw||0)+i*.8,r=95+(i%3)*30,spot=api.road(p.x+Math.sin(a)*r,p.z-Math.cos(a)*r,p.yaw),d=Math.hypot(spot.x-p.x,spot.z-p.z);
   if(d>65&&d<230&&!solid(spot.x,spot.z,spot.y))at={x:spot.x,y:spot.y,z:spot.z,name:'Kings corner'};
  }
  if(!at){api.say('No Kings around here · Try closer to the middle of town');return false}
  clear();war={at,wave:1,hot:false,done:0};
  spawn(4);
  showBeam(at);
  api.radio('VINCE','The Harbor Kings took our corner. Go take it back. Bring a gun.');
  api.mark(at);return true;
 }
 function showBeam(at){
  beam??=new T.Mesh(new T.CylinderGeometry(5,5,70,24,1,true),new T.MeshBasicMaterial({color:0xff3b4f,transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false,fog:false}));
  scene.add(beam);beam.position.set(at.x,at.y+35,at.z);beam.visible=true;
 }
 function cancel(){if(!war&&!members.length)return;if(war)api.clearSave();war=null;clear();api.clearGPS()}
 function sees(m,d){
  const v=m.model.position;
  for(let s=1;s<d;s+=1){const k=s/d;if(city.obstacle(v.x+(p.x-v.x)*k,v.z+(p.z-v.z)*k,.05)>v.y+1.3+(p.y-v.y)*k)return false}
  return true;
 }
 // Returns the two lines for the job card while the war is on.
 function tick(dt){
  if(!war){
   // Bodies stay on the street for a few seconds after a win.
   if(members.length&&(clock+=dt)-Math.max(...members.map(m=>m.fell))>9)clear();
   else for(const m of members)fall(m);
   return null;
  }
  clock+=dt;
  if(!p.health){cancel();api.result(false,'CORNER LOST','The Harbor Kings still hold it',[],'$0');return null}
  const far=Math.hypot(war.at.x-p.x,war.at.z-p.z);
  if(war.hot&&far>320){cancel();api.say('Turf war abandoned');return null}
  if(!war.hot&&far<34){war.hot=true;api.radio('KINGS','That is him. Light him up!')}
  for(let i=life.footTargets.length-1;i>=0;i--)if(life.footTargets[i].ped.gang)life.footTargets.splice(i,1);
  let left=0;
  for(const m of members){
   const v=m.model.position;
   if(m.impact){fall(m);continue}
   left++;
   const dx=p.x-v.x,dz=p.z-v.z,d=Math.hypot(dx,dz);
   // Running them over counts.
   if(p.mode===1&&Math.abs(p.speed)>6&&d<2.1&&Math.abs(p.y-v.y)<2){m.hit(200);continue}
   let pace=0,aim=false;
   if(war.hot){
    m.model.rotation.y=Math.atan2(-dx,-dz);
    const clear=d<60&&Math.abs(p.y-v.y)<6&&sees(m,d);
    aim=clear&&d<42;
    if(d>(m.boss?10:8.5)||!clear){
     const step=Math.min(dt*(m.boss?3:3.8),d),x=v.x+dx/d*step,z=v.z+dz/d*step;
     if(!solid(x,z,v.y)){v.x=x;v.z=z;v.y=city.ground(x,z,v.y);pace=m.boss?3:3.8}
    }
    if(!aim)m.fireAt=clock+1.1+Math.random();
    else if(clock>=m.fireAt){
     m.fireAt=clock+(m.boss?.8:1.7)+Math.random()*1.1;m.shot=clock;api.gunshot(v);
     const hit=Math.random()<Math.max(.15,.7-d*.017)*(p.mode===1?.5:1);
     if(hit)api.hurt(m.boss?7:5,v);
     const from=new T.Vector3(v.x,v.y+1.35,v.z),to=new T.Vector3(p.x+(hit?0:(Math.random()-.5)*4),p.y+1,p.z+(hit?0:(Math.random()-.5)*4));
     m.tracer.position.lerpVectors(from,to,.5);m.tracer.scale.z=from.distanceTo(to);m.tracer.lookAt(to);
    }
   }
   m.tracer.visible=clock-m.shot<.08;
   m.gun.visible=m.model.userData.armed=war.hot;
   m.model.userData.aimPitch=aim?Math.atan2(v.y-p.y+.2,d):0;
   m.model.userData.update(clock,dt,pace);
   life.footTargets.push({x:v.x,y:v.y,z:v.z,ped:m,speed:pace,fx:-Math.sin(m.model.rotation.y),fz:-Math.cos(m.model.rotation.y)});
  }
  if(!left){
   // Backup runs in from down the street, then the boss shows himself.
   if(war.wave===1){war.wave=2;spawn(5,false,20);api.radio('KINGS','Backup! Get down here!');return tick(0)}
   if(war.wave===2){war.wave=3;spawn(4,true);api.radio('KINGS','You want the corner? Come take it from me.');return tick(0)}
   const pay=7500;api.clearSave();war=null;p.blips=null;api.clearGPS();beam.visible=false;api.win(pay,members.length);return null;
  }
  p.blips=members.filter(m=>!m.impact).map(m=>({x:m.model.position.x,z:m.model.position.z,boss:m.boss}));
  const near=far<60;
  const boss=members.find(m=>m.boss&&!m.impact);
  return ['TURF WAR · '+['Lookouts','Backup','The boss'][war.wave-1]+' · '+left+' left',
   !near?'Take back the corner · '+Math.round(far)+' m':boss?'Drop the boss · '+Math.max(0,Math.ceil(boss.hp/2.8))+'% health':'Clear the Harbor Kings off the corner.'];
 }
 function fall(m){
  if(!m.impact)return;
  const k=Math.min(1,(clock-m.fell)/.45);
  m.model.rotation.x=k*k*1.54;m.model.position.y=city.ground(m.model.position.x,m.model.position.z,m.model.position.y)+k*.17;
 }
 function snapshot(){
  if(!war)return null;
  return {war,clock,members:members.map(m=>({
   boss:m.boss,hp:m.hp,down:!!m.impact,position:m.model.position.toArray(),
   yaw:m.model.rotation.y,fireAt:m.fireAt,shot:m.shot,fell:m.fell
  }))};
 }
 function restore(saved){
  if(war||!saved?.war?.at)return;
  clear();({war,clock}=saved);
  for(const a of saved.members){
   const m=add(a.position[0],a.position[2],a.boss);
   m.model.position.fromArray(a.position);m.model.rotation.y=a.yaw;
   m.hp=a.hp;m.fireAt=a.fireAt;m.shot=a.shot;m.fell=a.fell;
   if(a.down)m.impact={down:true};
  }
  showBeam(war.at);api.mark(war.at);
 }
 return {start,tick,cancel,snapshot,restore,get active(){return !!war},get spot(){return war?.at},get members(){return members}};
}
