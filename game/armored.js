// Armored truck job: run down a moving cash truck, crack it, beat the guards, grab the bags, lose the police.
function armoredSystem(api){
 const {p,city,scene,life,doors}=api;
 const mat=(color,extra)=>new T.MeshLambertMaterial({color,...extra});
 const flash=new T.MeshBasicMaterial({color:0xffd477}),line=new T.BoxGeometry(.026,.026,1);
 const uniform=['SENTINEL','Guard','SENTINEL',0x27384d,0x151b24,0xe8e4d8,'officer'];
 let job=null,clock=0,model=null;
 const block=(parent,m,w,h,d,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o};
 function sign(){
  const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
  g.fillStyle='#e8e4d8';g.fillRect(0,0,512,128);g.fillStyle='#14263c';g.font='900 74px Arial';g.textAlign='center';g.fillText('SENTINEL',256,78);
  g.font='700 30px Arial';g.fillText('ARMORED CASH TRANSIT',256,115);
  return new T.MeshBasicMaterial({map:new T.CanvasTexture(c)});
 }
 // Nose points down local -z, the same way the cars do.
 function build(){
  const root=new T.Group(),shell=mat(0xb9bfc4),navy=mat(0x14263c),dark=mat(0x11151b),glass=mat(0x25404f),gold=mat(0xd9a826);
  block(root,shell,2.6,2.15,4.3,0,1.85,.95);
  block(root,shell,2.5,1.55,1.6,0,1.55,-2);
  block(root,navy,2.4,.75,.85,0,1.15,-3.15);
  block(root,glass,2.2,.6,.06,0,1.9,-2.82);
  for(const s of [-1,1]){
   block(root,glass,.06,.55,.9,s*1.26,1.92,-2);
   block(root,gold,.05,.16,4.3,s*1.32,1.25,.95);
   const board=new T.Mesh(new T.PlaneGeometry(3.4,.85),sign());board.position.set(s*1.315,2.1,.95);board.rotation.y=s*Math.PI/2;root.add(board);
   block(root,mat(0xfff2c0),.4,.2,.05,s*.8,1.15,-3.6);
   block(root,new T.MeshBasicMaterial({color:0xff3b30}),.3,.25,.06,s*1.05,.82,3.14);
  }
  block(root,navy,2.65,.35,6.6,0,.8,-.2);
  block(root,dark,2.3,1.7,.08,0,1.8,3.08);
  const tire=new T.CylinderGeometry(.55,.55,.42,18).rotateZ(Math.PI/2),wheels=[];
  for(const s of [-1,1])for(const z of [-2.35,.9,2.2]){const w=new T.Mesh(tire,dark);w.position.set(s*1.18,.55,z);block(w,shell,.44,.34,.12,0,0,0);root.add(w);wheels.push(w)}
  const hinges=[-1,1].map(s=>{const h=new T.Group();h.position.set(s*1.2,1.8,3.14);block(h,shell,1.19,1.75,.08,-s*.595,0,0);block(h,gold,.08,.3,.05,-s*1.05,0,.06);block(h,gold,1.19,.16,.04,-s*.595,-.55,.05);
   const badge=new T.Mesh(new T.PlaneGeometry(1.08,.4),sign());badge.position.set(-s*.595,.35,.06);h.add(badge);root.add(h);return h});
  return {root,wheels,hinges};
 }
 const local=(x,z)=>{const dx=x-job.x,dz=z-job.z,c=Math.cos(job.yaw),s=Math.sin(job.yaw);return {x:dx*c+dz*s,z:dz*c-dx*s}};
 const world=(x,z)=>{const c=Math.cos(job.yaw),s=Math.sin(job.yaw);return {x:job.x+x*c-z*s,z:job.z+x*s+z*c}};
 function reroute(){
  const banks=doors.filter(a=>{const d=Math.hypot(a.x-job.x,a.z-job.z);return (a.kind==='Bank'||a.kind==='Garage'||a.kind==='Mall')&&d>400&&d<2500});
  for(let n=0;n<8&&banks.length;n++){
   const dest=banks[Math.floor(Math.random()*banks.length)],path=navigationNetwork(city)(dest,false)({x:job.x,y:job.y,z:job.z});
   if(path&&path.length>2){job.path=path;job.at=1;return true}
  }
  return false;
 }
 function start(){
  if(job)return true;
  clear();
  let found=null;
  for(let i=0;i<24&&!found;i++){
   const a=(p.yaw||0)+i*.8,r=110+(i%3)*35,spot=api.road(p.x+Math.sin(a)*r,p.z-Math.cos(a)*r,p.yaw),d=Math.hypot(spot.x-p.x,spot.z-p.z);
   if(d<75||d>260)continue;
   job={phase:'drive',x:spot.x,y:spot.y,z:spot.z,yaw:p.yaw,speed:9,hp:100,hot:false,bump:0,value:0,bags:[],guards:[],forced:false,got:0};
   if(reroute())found=true;else job=null;
  }
  if(!found){api.say('No truck running near here · Try closer to the middle of town');return false}
  const first=job.path[1];job.yaw=Math.atan2(first.x-job.x,job.z-first.z);
  model=build();scene.add(model.root);place();
  api.radio('VINCE','Sentinel truck, full of cash, rolling near you. Ram it or shoot it until the doors give.');
  return true;
 }
 function place(){model.root.position.set(job.x,job.y,job.z);model.root.rotation.y=-job.yaw}
 function clear(){
  if(model){scene.remove(model.root);model=null}
  if(job){
   for(const b of job.bags)scene.remove(b.model);
   for(const g of job.guards)scene.remove(g.model,g.tracer);
  }
  for(let i=life.footTargets.length-1;i>=0;i--)if(life.footTargets[i].ped.guard)life.footTargets.splice(i,1);
  job=null;p.blips=null;
 }
 function cancel(){
  if(!job)return;
  api.clearSave();
  const forced=job.forced;clear();
  if(forced)setTimeout(()=>{if(!job&&!p.wanted)api.calm()},0);
 }
 function fail(title,why){const value=job.value;cancel();api.result(false,title,why,value?[['Bags lost',api.money(value)]]:[],'$0')}
 function damage(n){
  if(!job||job.phase!=='drive')return;
  if(!job.hot){
   job.hot=true;api.radio('SENTINEL DRIVER','We are under attack! Step on it!');
   if(!p.police){job.forced=true;api.chase()}
   api.alarm(3);
  }
  job.hp=Math.max(0,job.hp-n);
  if(!job.hp)burst();
 }
 function burst(){
  job.phase='open';job.speed=0;api.blast();
  api.radio('VINCE','Doors are open! Drop the guards and take the bags.');
  spawnCargo();
 }
 function spawnCargo(){
  const canvas=mat(0x6f7f4a),tag=new T.MeshBasicMaterial({color:0x7dff9b});
  for(const [x,z,value] of [[-1.3,5.2,6500],[.3,6,8000],[1.6,4.9,5500]]){
   const at=world(x,z),bag=new T.Group();
   block(bag,canvas,.75,.5,.55,0,.25,0);block(bag,canvas,.25,.2,.25,0,.6,0);
   block(bag,tag,.3,.3,.02,0,.28,.29);
   const glow=new T.Mesh(new T.CylinderGeometry(.55,.55,5,16,1,true),new T.MeshBasicMaterial({color:0x7dff9b,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false}));
   glow.position.y=2.5;bag.add(glow);
   bag.position.set(at.x,city.ground(at.x,at.z,job.y),at.z);scene.add(bag);job.bags.push({model:bag,x:at.x,z:at.z,value});
  }
  for(const side of [-1,1]){
   const at=world(side*3,3.8),m=createWalker(0,0,false,uniform),gun=carriedModel(2),tracer=new T.Mesh(line,flash);
   m.sockets.hands[1].add(gun);tracer.visible=false;m.position.set(at.x,city.ground(at.x,at.z,job.y),at.z);scene.add(m,tracer);
   const g={gang:true,guard:true,sz:1,impact:null,panic:null,hp:60,model:m,gun,tracer,fireAt:clock+1.6+side*.4,shot:-9,fell:0};
   g.hit=power=>{if(g.impact)return;g.hp-=power||30;if(g.hp<=0){api.ammo(12);g.impact={down:true};g.fell=clock;g.gun.visible=g.tracer.visible=false}};
   job.guards.push(g);
  }
 }
 // Bullets stop on the truck's armor and wear it down.
 function hit(v,power){
  if(!job)return false;
  const at=local(v.x,v.z),h=v.y-job.y;
  if(Math.abs(at.x)>1.38||at.z< -3.6||at.z>3.2||h<.1||h>2.95)return false;
  if(power)damage(power*.22);
  return true;
 }
 function blast(v){if(job&&Math.hypot(v.x-job.x,v.z-job.z)<8)damage(45)}
 function drive(dt){
  const top=job.hot?17:9;
  job.speed+=Math.max(-12*dt,Math.min(5*dt,top-job.speed));
  let step=job.speed*dt;
  while(step>0){
   const next=job.path[job.at];
   if(!next){if(!reroute())return;continue}
   // Keep to the right of the street's center line.
   const prev=job.path[job.at-1],len=Math.hypot(next.x-prev.x,next.z-prev.z)||1,
    tx=next.x-(next.z-prev.z)/len*2.4,tz=next.z+(next.x-prev.x)/len*2.4,d=Math.hypot(tx-job.x,tz-job.z);
   if(d<Math.max(3,step)){job.at++;continue}
   const want=Math.atan2(tx-job.x,job.z-tz),turn=Math.atan2(Math.sin(want-job.yaw),Math.cos(want-job.yaw));
   job.yaw+=Math.max(-2.4*dt,Math.min(2.4*dt,turn));
   // Ease into the corners.
   const go=step*(Math.abs(turn)>.7?.45:1);
   job.x+=Math.sin(job.yaw)*go;job.z-=Math.cos(job.yaw)*go;step=0;
  }
  job.y=city.ground(job.x,job.z,job.y);
  for(const w of model.wheels)w.rotation.x-=job.speed*dt/.55;
 }
 // Keep cars and people out of the bodywork, and make ramming count.
 function collide(dt){
  job.bump=Math.max(0,job.bump-dt);
  if(p.mode>1||Math.abs(p.y-job.y)>2.5)return;
  const at=local(p.x,p.z),w=p.mode===1?2.35:1.75,front=p.mode===1?5.6:4,back=p.mode===1?5.2:3.5;
  if(Math.abs(at.x)>=w||at.z<=-front||at.z>=back)return;
  const vx=Math.sin(job.yaw)*job.speed,vz=-Math.cos(job.yaw)*job.speed,closing=Math.hypot((p.vx||0)-vx,(p.vz||0)-vz);
  const sideways=w-Math.abs(at.x),lengthways=at.z<0?front+at.z:back-at.z;
  const out=sideways<lengthways?world(at.x<0?-w:w,at.z):world(at.x,at.z<0?-front:back);
  p.x=out.x;p.z=out.z;
  if(p.mode===1){
   if(closing>6&&!job.bump&&job.phase==='drive'){
    job.bump=.8;p.damage=Math.min(.85,(p.damage||0)+.04);api.blast(true);damage(Math.min(30,closing*1.5));
   }
   p.speed*=.55;p.vx*=.55;p.vz*=.55;
  }else if(job.speed>4&&!job.bump){job.bump=1;api.hurt(18,job)}
 }
 function guards(dt){
  for(const g of job.guards){
   const v=g.model.position;
   if(g.impact){const k=Math.min(1,(clock-g.fell)/.45);g.model.rotation.x=k*k*1.54;v.y=city.ground(v.x,v.z,v.y)+k*.17;continue}
   const dx=p.x-v.x,dz=p.z-v.z,d=Math.hypot(dx,dz);
   if(p.mode===1&&Math.abs(p.speed)>6&&d<2.1){g.hit(200);continue}
   const near=d<40;
   g.model.rotation.y=Math.atan2(-dx,-dz);
   let pace=0;
   if(near&&d>9){const s=Math.min(dt*3,d),x=v.x+dx/d*s,z=v.z+dz/d*s;if(!(city.obstacle(x,z,.32)>v.y+.45)){v.x=x;v.z=z;v.y=city.ground(x,z,v.y);pace=3}}
   if(near&&clock>=g.fireAt){
    g.fireAt=clock+1.6+Math.random();g.shot=clock;api.gunshot(v);
    const landed=Math.random()<Math.max(.15,.65-d*.017)*(p.mode===1?.5:1);
    if(landed)api.hurt(5,v);
    const from=new T.Vector3(v.x,v.y+1.35,v.z),to=new T.Vector3(p.x+(landed?0:2),p.y+1,p.z);
    g.tracer.position.lerpVectors(from,to,.5);g.tracer.scale.z=from.distanceTo(to);g.tracer.lookAt(to);
   }
   g.tracer.visible=clock-g.shot<.08;g.model.userData.armed=near;
   g.model.userData.aimPitch=near?Math.atan2(v.y-p.y+.2,d):0;
   g.model.userData.update(clock,dt,pace);
   life.footTargets.push({x:v.x,y:v.y,z:v.z,ped:g,speed:pace,fx:-Math.sin(g.model.rotation.y),fz:-Math.cos(g.model.rotation.y)});
  }
 }
 function finish(){
  const {value,got,forced,guards:down}=job,kills=down.filter(g=>g.impact).length;
  api.clearSave();clear();
  if(forced)setTimeout(()=>{if(!job&&!p.wanted)api.calm()},0);
  api.win(value,got,kills);
 }
 // Returns the two lines for the job card.
 function tick(dt){
  if(!job)return null;
  clock+=dt;
  if(!p.health){fail('WASTED','The Sentinel job went bad');return null}
  for(let i=life.footTargets.length-1;i>=0;i--)if(life.footTargets[i].ped.guard)life.footTargets.splice(i,1);
  const far=Math.hypot(job.x-p.x,job.z-p.z);
  if(job.phase==='drive'){
   drive(dt);collide(dt);if(!job)return null;
   if(job.phase==='drive'){
    place();
    if(job.hot&&far>600){fail('TRUCK GOT AWAY','Sentinel made it out of reach');return null}
    p.blips=[{x:job.x,z:job.z,boss:true,color:'#7dff9b'}];
    const ahead=Math.atan2(job.x-p.x,p.z-job.z)-(p.view||0),arrow='↑↗→↘↓↙←↖'[(Math.round(ahead*4/Math.PI)%8+8)%8];
    return ['ARMORED TRUCK · Armor '+Math.ceil(job.hp)+'%',job.hot?arrow+' '+Math.round(far)+' m · Ram it or shoot it open':arrow+' '+Math.round(far)+' m · '+(far<40?'There it is. Ram it or shoot it open.':'Follow the green blip on your map.')];
   }
  }
  collide(dt);
  for(const h of model.hinges)h.rotation.y+=((h.position.x<0?-1:1)*2.1-h.rotation.y)*Math.min(1,dt*5);
  place();guards(dt);
  for(const b of job.bags){
   if(b.taken)continue;
   b.model.rotation.y+=dt*1.2;
   if(p.mode===0&&Math.hypot(p.x-b.x,p.z-b.z)<1.7){
    b.taken=true;scene.remove(b.model);job.value+=b.value;job.got++;api.say('Bag secured · +'+api.money(b.value));
   }
  }
  const left=job.bags.filter(b=>!b.taken);
  // Driving off with at least one bag starts the getaway.
  if(job.phase==='open'&&job.got&&(!left.length||far>45)){
   job.phase='escape';
   for(const b of left)scene.remove(b.model);
  }
  if(job.phase==='open'&&!job.got&&far>220){fail('BAGS LEFT BEHIND','You walked away from the money');return null}
  if(job.phase==='escape'){
   p.blips=null;
   if(!p.wanted&&!api.pending()&&far>90){finish();return null}
   return ['GETAWAY · '+api.money(job.value),p.wanted||api.pending()?'Lose the police to keep the cash.':'Get clear of the truck.'];
  }
  p.blips=[...left.map(b=>({x:b.x,z:b.z,color:'#7dff9b'})),...job.guards.filter(g=>!g.impact).map(g=>({x:g.model.position.x,z:g.model.position.z}))];
  return ['ARMORED TRUCK · Bags '+job.got+'/3',job.got?'Grab the rest or drive off with what you have.':far>40?'Get to the truck · '+Math.round(far)+' m':p.mode?'Get out and grab the bags behind the truck.':'Grab the glowing bags behind the truck.'];
 }
 function snapshot(){
  if(!job)return null;
  const {bags,guards,path,...state}=job;
  // Navigation nodes link back to their edges. Driving only needs their positions.
  const route=path?.map(({x,y,z})=>({x,y,z}));
  return {state:{...state,path:route},clock,bags:bags.map(b=>!!b.taken),guards:guards.map(g=>({
   hp:g.hp,down:!!g.impact,position:g.model.position.toArray(),yaw:g.model.rotation.y,
   fireAt:g.fireAt,fell:g.fell,shot:g.shot
  }))};
 }
 function restore(saved){
  if(job||!['drive','open','escape'].includes(saved?.state?.phase))return;
  clock=saved.clock;
  job={...saved.state,bags:[],guards:[]};
  model=build();scene.add(model.root);place();
  if(job.phase==='drive')return;
  spawnCargo();
  for(const [i,b] of job.bags.entries()){
   b.taken=saved.bags[i];
   if(b.taken||job.phase==='escape')scene.remove(b.model);
  }
  for(const [i,g] of job.guards.entries()){
   const a=saved.guards[i];
   if(!a)continue;
   g.model.position.fromArray(a.position);g.model.rotation.y=a.yaw;
   g.hp=a.hp;g.fireAt=a.fireAt;g.fell=a.fell;g.shot=a.shot;
   if(a.down){g.impact={down:true};g.gun.visible=false}
  }
 }
 return {start,tick,cancel,snapshot,restore,fail,hit,blast,damage,get active(){return !!job},get state(){return job}};
}
