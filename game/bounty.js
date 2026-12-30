'use strict';
// Bounty hunter contracts: track a target, chase them on foot, by car or by boat, cuff them.
function bountySystem({p,city,scene,world,notify,locked,boats}){
 const T=THREE,{sin,cos,hypot,atan2,PI,floor,random,max,min,abs,round}=Math;
 const money=n=>'$'+round(n).toLocaleString('en-US');
 const pick=list=>list[floor(random()*list.length)];
 const wrap=a=>atan2(sin(a),cos(a));
 const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
 const heading=(x,z)=>atan2(x,-z);

 // Road graph from the street segments, so runners and getaway cars stay on the streets.
 const nodes=new Map(),id=(x,z)=>round(x)+','+round(z);
 function node(x,z){let n=nodes.get(id(x,z));if(!n)nodes.set(id(x,z),n={x,z,links:[]});return n}
 for(const r of city.streets){
  if(r.path)continue;
  const a=node(r.x1,r.z1),b=node(r.x1+r.dx,r.z1+r.dz);
  if(a!==b){a.links.push(b);b.links.push(a)}
 }
 const corners=[...nodes.values()].filter(n=>n.links.length>2&&city.onLand(n.x,n.z));
 function spot(near,far){
  const list=corners.filter(n=>{const d=hypot(n.x-p.x,n.z-p.z);return d>near&&d<far});
  return list.length?pick(list):pick(corners);
 }

 const first=['Tommy','Vera','Marco','Dee','Lenny','Rita','Sal','Nina','Ozzie','Carla','Benny','Roxy'];
 const alias=['Two-Tone','the Ghost','Fast Hands','Switchblade','Lucky','the Accountant','Big Tuna','Nine Lives'];
 const crimes={runner:['skipped bail','pickpocket ring','jewelry snatch'],driver:['armored car tip-off','chop shop boss','hit and run'],boat:['harbor smuggling','stolen art by boat','contraband runner']};
 const kinds={runner:{label:'On foot',pay:900},driver:{label:'Getaway car',pay:2000},boat:{label:'On the water',pay:3200}};
 const offer=type=>({type,name:pick(first)+' "'+pick(alias)+'"',crime:pick(crimes[type]),pay:kinds[type].pay+floor(random()*6)*100,label:kinds[type].label});
 const offers=['runner','driver','boat'].map(offer);
 let job=null,clock=0,taken=0;

 const beam=new T.Mesh(new T.CylinderGeometry(.9,.9,60,16,1,true),new T.MeshBasicMaterial({color:0xff3b4e,transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false,fog:false}));
 beam.visible=false;scene.add(beam);

 const bar=document.createElement('div');bar.id='bountyBar';
 bar.style.cssText='position:fixed;left:50%;top:118px;transform:translateX(-50%);display:none;gap:10px;align-items:center;z-index:6;white-space:nowrap;font:600 14px/1.2 system-ui,sans-serif;color:#fff;background:rgba(40,8,14,.9);border:2px solid #ff5566;border-radius:12px;padding:9px 14px';
 const arrow=document.createElement('b'),text=document.createElement('span');arrow.textContent='▲';arrow.style.cssText='display:inline-block;color:#ff8a95;font-size:18px';
 const action=document.createElement('button');
 action.style.cssText='pointer-events:auto;background:#ffc44d;color:#14202e;border:0;border-radius:9px;padding:8px 13px;font:700 14px system-ui,sans-serif;cursor:pointer';
 action.onclick=()=>{action.blur();cuff()};
 bar.append(arrow,text,action);document.getElementById('hud').append(bar);

 const walker=()=>createWalker(floor(random()*5),floor(random()*3));
 function accept(index){
  const o=offers[index];
  if(!o)return false;
  if(job){notify('Finish or drop your current contract first');return false}
  if(locked()){notify('Finish your current activity first');return false}
  let model,x,z,node_=null;
  if(o.type==='boat'){
   const docks=[...boats.docks].sort((a,b)=>hypot(a.x-p.x,a.z-p.z)-hypot(b.x-p.x,b.z-p.z));
   const d=docks[0];
   if(!d){notify('No boat targets right now');return false}
   x=d.x+d.dx*140;z=d.z+d.dz*140;
   if(city.onLand(x,z)){x=d.x+d.dx*60;z=d.z+d.dz*60}
   model=boats.model(0x20232b);model.rotation.order='YXZ';
   // Black hull with the suspect at the helm, so it cannot be mistaken for yours.
   const black=new T.MeshStandardMaterial({color:0x17181d,roughness:.45,metalness:.3});
   model.traverse(o=>{if(o.material?.color?.getHex()===0xf4f2ea)o.material=black});
   const rider=walker();rider.position.set(0,.56,1.1);rider.userData.update(0,0,0);model.add(rider);
  }else{
   node_=spot(130,320);x=node_.x;z=node_.z;
   model=o.type==='driver'?createCar(pick([0,1,2])):walker();
   if(o.type==='driver')model.userData.paint?.(0x17181d);
  }
  scene.add(model);
  job={...o,index,model,x,z,y:0,yaw:0,speed:0,from:node_,to:null,s:0,phase:'waiting',health:o.type==='runner'?1:4,hit:0,far:0,tired:0,done:0};
  beam.visible=true;
  if(o.type==='boat')world.mark({x:boats.docks.reduce((a,d)=>hypot(d.x-x,d.z-z)<hypot(a.x-x,a.z-z)?d:a).x,z:boats.docks.reduce((a,d)=>hypot(d.x-x,d.z-z)<hypot(a.x-x,a.z-z)?d:a).z,name:'Dock near '+o.name});
  else world.mark({x,z,name:o.name});
  notify(o.type==='boat'?o.name+' is on a black boat offshore · Take a jet ski':o.type==='driver'?o.name+' is in a car · Ram it until it stops':o.name+' is on the street · Catch up and cuff them');
  return true;
 }
 function clear(){
  if(!job)return;
  job.model.removeFromParent();job.walker?.removeFromParent();job=null;beam.visible=false;bar.style.display='none';world.clearGPS();
 }
 function drop(){if(!job)return;clear();notify('Contract dropped')}
 function finish(){
  const d=world.data,pay=job.pay,name=job.name,index=job.index,type=job.type;
  if(p.lifeMode)d.cash+=pay;else d.spent=(d.spent||0)-pay;
  d.bounties=(d.bounties||0)+1;world.save();taken++;
  clear();offers[index]=offer(type);
  notify(name+' booked · +'+money(pay));
 }

 // The distance at which the player can put the cuffs on.
 function cuffable(){
  if(!job||job.phase==='cuffed'||!p.health||p.crashed)return false;
  const d=hypot(p.x-job.x,p.z-job.z);
  if(job.type==='boat')return !!p.boat&&job.phase==='stopped'&&d<9&&abs(p.speed)<8;
  if(p.mode!==0||p.boat||p.y>2.5)return false;
  return job.type==='runner'?d<2.4:job.phase==='stopped'&&d<4;
 }
 function cuff(){
  if(!cuffable())return false;
  job.phase='cuffed';job.done=clock+1.6;job.speed=0;
  notify('Got you, '+job.name);
  return true;
 }
 const key=code=>code==='KeyE'&&cuff();

 // Follow streets, turning away from the player at each corner.
 function steer(dt,speed){
  if(!job.to){
   const away=heading(job.x-p.x,job.z-p.z);
   let best=null,score=-Infinity;
   for(const n of job.from.links){
    let value=cos(heading(n.x-job.from.x,n.z-job.from.z)-away)+random()*.5;
    if(n===job.last)value-=1.6;
    if(!n.links.some(m=>m!==job.from))value-=1.2;
    if(value>score){score=value;best=n}
   }
   job.to=best;job.s=0;
   if(!best)return;
  }
  const dx=job.to.x-job.from.x,dz=job.to.z-job.from.z,len=hypot(dx,dz)||1;
  job.s+=speed*dt;
  const u=min(1,job.s/len);
  job.x=job.from.x+dx*u;job.z=job.from.z+dz*u;
  job.yaw=wrap(job.yaw+wrap(heading(dx,dz)-job.yaw)*(1-Math.exp(-9*dt)));
  if(u===1){job.last=job.from;job.from=job.to;job.to=null}
 }
 function sail(dt,speed){
  let want=heading(job.x-p.x,job.z-p.z);
  for(const turn of [0,.6,-.6,1.2,-1.2,1.9,-1.9,PI]){
   const a=want+turn;
   if([9,22,45].every(r=>!city.onLand(job.x+sin(a)*r,job.z-cos(a)*r))){want=a;break}
  }
  job.yaw=wrap(job.yaw+max(-1.3*dt,min(1.3*dt,wrap(want-job.yaw))));
  const x=job.x+sin(job.yaw)*speed*dt,z=job.z-cos(job.yaw)*speed*dt;
  if(!city.onLand(x,z)){job.x=x;job.z=z}else job.yaw=wrap(job.yaw+2.5*dt);
 }

 function ram(){
  const vehicle=job.type==='boat'?!!p.boat:p.mode===1&&!p.boat;
  if(!vehicle||job.phase==='stopped'||clock<job.hit)return;
  const reach=job.type==='boat'?7:job.type==='driver'?4.3:1.9;
  const d=hypot(p.x-job.x,p.z-job.z);
  if(d>reach||abs(p.y-job.y)>4)return;
  const vx=sin(job.yaw)*job.speed,vz=-cos(job.yaw)*job.speed;
  const closing=hypot((p.vx||0)-vx,(p.vz||0)-vz);
  if(closing<3.5&&!(job.type==='runner'&&abs(p.speed)>4))return;
  job.hit=clock+1.1;job.health--;
  if(job.type!=='runner'){p.vx*=.55;p.vz*=.55}
  if(job.phase==='waiting')job.phase='fleeing';
  if(job.health<=0){
   job.phase='stopped';job.speed=0;
   if(job.type==='driver'){
    // The driver bails out beside the wreck.
    job.walker=walker();scene.add(job.walker);
    job.car={x:job.x,z:job.z,yaw:job.yaw};
    for(const side of [1.9,-1.9,0]){
     const x=job.x+cos(job.yaw)*side,z=job.z+sin(job.yaw)*side;
     if(city.obstacle(x,z,.4)<=0){job.x=x;job.z=z;break}
    }
    notify('Car is wrecked · Get out and cuff '+job.name);
   }else notify(job.type==='boat'?'Engine is dead · Pull alongside and press E':job.name+' is down · Press E to cuff');
  }else notify('Hit! '+job.health+' more to stop them');
 }

 function update(t,dt){
  clock=t;
  if(!job){return}
  if(!p.health){clear();return}
  const d=hypot(p.x-job.x,p.z-job.z);
  if(job.phase==='waiting'&&d<(job.type==='runner'?28:job.type==='boat'?75:45)){
   job.phase='fleeing';world.clearGPS();notify(job.name+' spotted you · Chase them down');
  }
  if(p.paused){bar.style.display='none';return}
  if(job.phase==='fleeing'){
   if(job.type==='runner'){
    job.tired+=dt;job.speed=job.tired<22?6.3:4.4;steer(dt,job.speed);
   }else if(job.type==='driver'){
    job.speed=damp(job.speed,d>200?17:d<25?30:24,.8,dt);steer(dt,job.speed);
   }else{
    job.speed=damp(job.speed,d>220?18:d<30?30:25,.9,dt);sail(dt,job.speed);
   }
   job.far=d>(job.type==='runner'?320:620)?job.far+dt:0;
   if(job.far>6){const name=job.name;clear();notify(name+' got away');return}
  }
  ram();
  if(job.phase==='cuffed'&&clock>job.done){finish();return}

  const down=job.phase==='cuffed'||job.phase==='stopped'&&job.type==='runner';
  if(job.type==='boat'){
   job.y=-3;job.model.position.set(job.x,-2.86+sin(t*2.1)*.06,job.z);job.model.rotation.set(min(.12,job.speed*.004),-job.yaw,0);
  }else if(job.type==='driver'){
   const at=job.car||job;
   job.y=city.ground(job.x,job.z);
   job.model.position.set(at.x,city.ground(at.x,at.z)+.012,at.z);job.model.rotation.set(0,-at.yaw,0,'YXZ');
   job.model.userData.update(t,dt,job.car?0:job.speed,0,{grounded:true});
   if(job.walker){
    job.walker.position.set(job.x,job.y,job.z);job.walker.rotation.set(0,-heading(p.x-job.x,p.z-job.z),0,'YXZ');
    job.walker.userData.update(t,dt,0);
   }
  }else{
   job.y=city.ground(job.x,job.z);
   job.model.position.set(job.x,job.y+(down&&job.phase!=='cuffed'?.2:0),job.z);
   job.model.rotation.set(down&&job.phase!=='cuffed'?PI/2:0,-job.yaw,0,'YXZ');
   job.model.userData.update(t,dt,job.phase==='fleeing'?job.speed:0);
  }
  beam.position.set(job.x,job.y+36,job.z);

  const range=hypot(p.x-job.x,p.z-job.z),ready=cuffable();
  bar.style.display='flex';
  arrow.style.transform='rotate('+wrap(heading(job.x-p.x,job.z-p.z)-(p.yaw+(p.orbit||0)))+'rad)';
  const status=job.phase==='cuffed'?'Booking…':job.phase==='stopped'?'Stopped':job.type==='runner'?'On foot':'Hits left '+job.health;
  const line=job.name+' · '+money(job.pay)+' · '+round(range)+' m · '+status;
  if(text.textContent!==line)text.textContent=line;
  action.style.display=ready?'':'none';if(ready&&action.textContent!=='E · Cuff')action.textContent='E · Cuff';
 }
 const api={update,key,accept,drop,offers,get job(){return job},get taken(){return taken}};
 window.nycBounty=api;
 return api;
}
