'use strict';
// One local ambulance responds to nearby incidents. A patient stays down until
// collection, and their pedestrian slot is recycled only outside the scene.
function medicalResponse(scene,city,wrecks){
 let lastHit="";
 const fallen=[];let player=null;
 const cases=new Map();
 let unit=null,call=null,phase='',elapsed=0,progress=0;
 function report(ped){
  const hit=ped.impact;
  if(!hit||cases.has(ped))return;
  const slide=hit.vehicle?(hit.flight??hit.up/6)+.2:ped.speed||hit.shot?hit.up/6+.25:0;
  cases.set(ped,{ped,hit,x:hit.x+hit.vx*slide,z:hit.z+hit.vz*slide});
 }
 function build(){
  const van=new T.Group(),cot=new T.Group(),lights=[],wheels=[];
  van.name='City ambulance';cot.name='Stretcher';
  const cube=new T.BoxGeometry(),wheel=new T.CylinderGeometry(.405,.405,.27,16);
  wheel.rotateZ(Math.PI/2);
  const white=0xe7eeee,red=0xc53326,blue=0x135992,black=0x172838,steel=0x83969e;
  const finishes=new Map();
  function part(g,c,x,y,z,w,h,d,glow=false,geo=cube){
   const key=c+'-'+glow;
   if(!finishes.has(key))finishes.set(key,glow?new T.MeshBasicMaterial({color:c}):new T.MeshLambertMaterial({color:c}));
   const m=new T.Mesh(geo,finishes.get(key));m.scale.set(w,h,d);m.position.set(x,y,z);g.add(m);return m;
  }
  part(van,black,0,.63,0,2.18,.39,5.86);
  part(van,white,0,1.67,.81,2.31,2.22,4.21);
  part(van,white,0,.99,-2.12,2.07,.81,1.88);
  part(van,black,0,1.78,-1.99,2.02,.82,1.28);
  part(van,white,0,2.21,-1.99,2.15,.12,1.46);
  part(van,black,0,.97,-3.075,1.1,.47,.05);
  part(van,steel,0,.57,-3.12,2.27,.18,.25);
  part(van,red,0,1.22,.82,2.34,.33,4.24);
  part(van,blue,0,1,.82,2.35,.08,4.25);
  for(const s of [-1,1]){
   part(van,steel,s*1.04,1.79,-2.52,.08,.84,.1);
   part(van,0xfff1b0,s*.79,1.07,-3.084,.38,.21,.04,true);
   part(van,black,s*.52,1.99,2.933,.74,.72,.055);
   part(van,steel,s*.07,1.54,2.94,.05,1.88,.05);
   part(van,red,s*.98,.91,2.94,.16,.33,.04,true);
   for(const z of [-1.32,2.93]){
    lights.push(part(van,s>0?0x258dff:0xff3034,s*.79,2.61,z,.53,.21,.09,true));
   }
   for(const z of [-1,2.62])lights.push(part(van,0xff321f,s*1.17,2.59,z,.08,.18,.36,true));
   for(const z of [-2,1.83]){
    const t=part(van,0x202328,s*1.04,.41,z,1,1,1,false,wheel);wheels.push(t);
    part(van,steel,s*1.16,.41,z,.43,.53,.53,false,wheel);
   }
   for(let j=0;j<3;j++)part(van,blue,s*1.171,2,.72,.041,1.04,.25).rotation.x=j*Math.PI/3;
   part(van,white,s*1.197,2,.72,.02,.72,.048);
   for(const dir of [-1,1]){
    part(cot,steel,s*.29,.405,0,.04,.045,1.62).rotation.x=dir*.35;
    part(cot,black,s*.29,.095,dir*.76,.33,.22,.22,false,wheel);
   }
   part(cot,0xe09a24,s*.32,.87,0,.043,.045,1.97);
  }
  cityLabel(van,'EMS',0,2.43,2.98,'#154270',1.15);
  part(cot,0xf4ad36,0,.74,0,.75,.12,2);
  part(cot,white,0,.89,.12,.56,.27,1.56);
  part(cot,black,0,1,-.75,.27,.26,.31);
  const medic=createWalker(0,0,false,employers.Paramedic);
  medic.name='City paramedic';scene.add(van,cot,medic);
  return {van,cot,medic,lights,wheels};
 }
 function stage(next){phase=next;elapsed=progress=0}
 function clear(){
  if(unit)unit.van.visible=unit.cot.visible=unit.medic.visible=false;
  call=null;stage('');
 }
 function roadPath(a,b,stop,forward){
  const points=navigationNetwork(city)(b,false)?.(a);
  if(!points)return null;
  const v=[];
  for(const pt of points){
   const x=new T.Vector3(pt.x,pt.y??0,pt.z);
   if(!v.length||v.at(-1).distanceTo(x)>.3)v.push(x);
  }
  if(v.length<2)return null;
  const curve=new T.CurvePath();
  let from=v[0];
  if(stop){
   // Join the return route at road speed instead of blending two positions.
   // If the hospital is behind us, turn through a loop at the pickup.
   const out=v[1].clone().sub(v[0]).normalize();
   const join=v[0].clone().lerp(v[1],Math.min(.45,(out.dot(forward)<-.75?16:6)/v[0].distanceTo(v[1])));
   const control=stop.clone().addScaledVector(forward,5);
   if(out.dot(forward)<-.75){
    const side=new T.Vector3(forward.z,0,-forward.x).multiplyScalar(3.4);
    const mid=stop.clone().addScaledVector(forward,3.4).add(side);
    curve.add(new T.QuadraticBezierCurve3(stop,stop.clone().addScaledVector(forward,3.4),mid));
    const far=mid.clone().add(side);
    curve.add(new T.CubicBezierCurve3(mid,far,join.clone().addScaledVector(out,-6),join));
   }else curve.add(new T.CubicBezierCurve3(stop,control,join.clone().addScaledVector(out,-3),join));
   from=join;
  }
  for(let j=1;j<v.length-1;j++){
   const a=v[j-1],b=v[j],c=v[j+1];
   const r=Math.min(6,a.distanceTo(b)*.4,b.distanceTo(c)*.4);
   const entry=b.clone().lerp(a,r/b.distanceTo(a)),exit=b.clone().lerp(c,r/b.distanceTo(c));
   curve.add(new T.LineCurve3(from,entry));
   curve.add(new T.QuadraticBezierCurve3(entry,b,exit));
   from=exit;
  }
  curve.add(new T.LineCurve3(from,v.at(-1)));
  return curve;
 }
 function dispatch(c){
  call=c;call.y=city.ground(c.x,c.z,upland(c.x,c.z));
  const hospital=city.venues?.filter(a=>a.kind==='Hospital').sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z))[0];
  const incoming=hospital&&roadPath(hospital,c);
  if(!incoming){c.unreachable=true;clear();return}
  const len=incoming.getLength();
  const stop=incoming.getPoint(Math.max(0,len-6)/len);
  if(Math.hypot(stop.x-c.x,stop.z-c.z)>48||Math.abs(stop.y-call.y)>3){c.unreachable=true;clear();return}
  const forward=incoming.getPoint(Math.max(0,len-5.8)/len).sub(stop).normalize();
  const outgoing=roadPath(c,hospital,stop,forward);
  if(!outgoing){c.unreachable=true;clear();return}
  c.incoming=incoming;c.outgoing=outgoing;c.stop=stop;c.travel=Math.max(.1,Math.min(335,len-6));
  c.initial=Math.max(0,len-6-c.travel);
  c.patient=new T.Vector3(c.x,c.y,c.z);
  unit??=build();unit.van.visible=true;unit.van.userData.hp=c.hp=120;
  vehicleDamage.reset(c,unit.van);c.speed=0;
  for(const wheel of unit.wheels){wheel.scale.y=wheel.scale.z=1;wheel.position.y=.41}
  unit.medic.rotation.set(0,0,0);stage('Responding');
 }
 // Body and vehicle checks are also used by the camera's non-damaging aim pass.
 const localHit=new T.Vector3();
 function hit(v,t,apply,bullet,power=20){
  if(!call||!unit)return false;
  const {medic,van,cot}=unit;
  const dx=v.x-medic.position.x,dz=v.z-medic.position.z,h=v.y-medic.position.y;
  if(medic.visible&&!call.down&&dx*dx+dz*dz<.45**2&&h>=0&&h<(phase==='Treating'?1.58:1.95)){
   if(apply){
    player?.reportMurder?.();
    lastHit="Medic hit";call.down=true;call.interrupted=t;
    fallen.push({body:medic.clone(),time:t,y:medic.position.y});
    scene.add(fallen.at(-1).body);medic.visible=false;
    if(cot.visible)cot.position.y=0;
   }
   return 'damaged';
  }
  if(!van.visible)return false;
  if(Math.abs(v.x-van.position.x)>3.9||Math.abs(v.z-van.position.z)>3.9)return false;
  const {x,y,z:along}=van.worldToLocal(localHit.set(v.x,v.y,v.z));
  if(Math.abs(x)>1.19||along< -3.23||along>2.99||y<.05||y>(along< -2.7?1.43:along< -1.3?2.36:2.81))return false;
  if(!apply)return 'damaged';
  player?.reportCrime?.(18,true);
  if(bullet){
   lastHit=vehicleDamage.hit(call,van,x,y,along,power,true);
   van.userData.hp=call.hp;
   if(!call.hp){call.engineOut=true;lastHit='Ambulance disabled'}
   return 'damaged';
  }
  destroyVan(t);
  return true;
 }
 function destroyVan(t){
  const {van,medic}=unit;
  call.hp=van.userData.hp=0;
  wrecks.destroy(van.position.x,van.position.y,van.position.z,-van.rotation.y,'ems',t,van);
  van.visible=false;player.ambulance=null;
  call.disabled=true;
  if(!medic.visible)clear();
 }
 function update(dt,t,p,fx){
  player=p;p.ambulance=null;
  for(let i=fallen.length-1;i>=0;i--){
   const {body,time,y}=fallen[i],f=T.MathUtils.smoothstep(t-time,0,.43);
   body.rotation.order='YXZ';body.rotation.x=1.52*f;body.position.y=y+.18*f;
   if(t-time>90&&Math.hypot(p.x-body.position.x,p.z-body.position.z)>200){
    body.removeFromParent();fallen.splice(i,1);
   }
  }
  for(const [ped,c] of cases){
   const far=Math.hypot(p.x-c.x,p.z-c.z)>170;
   if(c===call){
    const distance=Math.hypot(p.x-unit.van.position.x,p.z-unit.van.position.z);
    // Follow the actual vehicle, even when the original incident is far behind.
    if(far&&distance>320&&phase!=='Departing')clear();
    else if(!c.hit.collected)continue;
   }
   if(c!==call&&far&&t-c.hit.time>90){if(ped.impact===c.hit)ped.impact=null;cases.delete(ped);continue}
   if(!call&&!c.unreachable&&!c.disabled&&!c.down&&!c.hit.collected&&!far&&t-c.hit.time>=24)dispatch(c);
  }
  if(!call)return;
  elapsed+=dt;
  const {van,medic,cot,lights,wheels}=unit,c=call;
  const {x,y,z}=van.position;
  if(van.visible&&vehicleDamage.heatParts(c,t,fx,x,y,z,-van.rotation.y,true)){
   fx?.explode?.(x,y,z);
   destroyVan(t);
   return;
  }
  if(phase==='Stranded'){
   p.ambulance=van.position;
   if(Math.hypot(p.x-van.position.x,p.z-van.position.z)>320){c.unreachable=true;clear()}
   return;
  }
  if(phase==='At hospital'){
   if(Math.hypot(p.x-van.position.x,p.z-van.position.z)>240)clear();
   else p.ambulance=van.position;
   return;
  }
  if(phase==='Waiting'&&!c.down){medic.userData.update(t,dt,0);return}
  if(c.down&&phase!=='Departing'){
   if(t-c.interrupted<2.5){if(van.visible)p.ambulance=van.position;return}
   cot.visible=false;
   if(c.disabled){clear();return}
   stage('Departing');
  }
  const rolling=phase==='Responding'||phase==='Departing';
  lights.forEach((l,i)=>l.visible=Math.floor(t*6)%2===Math.floor(i/4));
  medic.visible=!rolling;cot.visible=phase==='Loading';
  if(rolling){
   const incoming=phase==='Responding',path=incoming?c.incoming:c.outgoing;
   const length=path.getLength(),goal=incoming?c.travel:length;
   const cruise=incoming?Math.min(13,Math.sqrt(Math.max(1,9*(goal-progress)))):Math.min(16,4*elapsed,Math.sqrt(Math.max(1,9*(goal-progress))));
   const flat=c.damageParts?.flat;
   vehicleDamage.step(c,dt,c.speed,p.weather==='Rain');
   const limit=c.disabled||c.engineOut||c.damageParts?.tires.size>1?0:flat?4.5:Infinity;
   const speed=c.speed=Math.min(cruise,Math.max(limit,c.speed-(c.damageParts?.drag||6)*dt));
   progress=Math.min(goal,progress+speed*dt);
   const u=clamp(((incoming?c.initial:0)+progress)/length,0,1);
   const pos=path.getPoint(u);
   // The grille is local -Z. Use the wheelbase chord, including at the
   // terminal stop, with yaw applied before the road grade and no body roll.
   const lead=path.getPoint(Math.min(1,u+1.9/length));
   const rear=path.getPoint(Math.max(0,u-1.9/length));
   const dx=lead.x-rear.x,dz=lead.z-rear.z,span=Math.hypot(dx,dz);
   van.position.copy(pos);
   if(span>.001){
    const pitch=clamp(Math.atan2(lead.y-rear.y,span),-.18,.18);
    const yaw=Math.atan2(dx,-dz);
    if(flat){
     const x=pos.x+Math.cos(yaw)*c.drift,z=pos.z+Math.sin(yaw)*c.drift;
     if((city.obstacle?.(x,z,1.2)??-4)<=pos.y+.4){van.position.x=x;van.position.z=z}
    }
    van.rotation.set(pitch,-yaw-(c.swerve||0),c.damageParts?.roll||0,'YXZ');
   }
   for(const w of wheels){
    const id=Math.sign(w.position.x)*(w.position.z<0?1:2);
    const radius=flat&&c.damageParts.tires.has(id)?.7+.3*c.damageParts.inflation:1;
    w.scale.y=w.scale.z=radius;w.position.y=.41*radius;w.rotation.x-=speed*dt/(.405*radius);
   }
   if(!speed&&!limit){
    stage('Stranded');lights.forEach(l=>l.visible=false);p.ambulance=van.position;return;
   }
   if(progress>=goal){
    if(!incoming){
     lights.forEach(l=>l.visible=false);stage('At hospital');
     if(Math.hypot(p.x-van.position.x,p.z-van.position.z)>240)clear();
     else p.ambulance=van.position;
     return;
    }
    c.speed=0;c.drift=0;c.swerve=0;
    c.door=van.localToWorld(new T.Vector3(0,0,3.94));
    c.walk=medicWalk(c.door,c.patient,van,p);
    c.walkTime=Math.max(1,c.walk.getLength()/2.25);stage('Approaching');
   }
  }else{
   const loading=phase==='Loading',care=phase==='Treating';
   const f=care?1:clamp(elapsed/c.walkTime,0,1);
   const path=c.walk,span=Math.max(.1,path.getLength()),step=Math.min(.28,.78/span);
   const along=loading?1-f:f;
   // Pull from the treatment position without snapping across the patient.
   const at=Math.max(0,loading?along-step:along*(1-step));
   medic.position.copy(path.getPoint(at));
   const front=path.getPoint(Math.min(1,at+.38/span)),back=path.getPoint(Math.max(0,at-.38/span));
   medic.rotation.y=Math.atan2(back.x-front.x,back.z-front.z)+(loading?Math.PI:0);
   medic.userData.update(t,dt,care||loading&&at===0?0:2.25,0);
   if(care)medic.userData.seatPose(.92,1,.35);
   if(loading){
    cot.position.copy(path.getPoint(along));
    const tip=path.getPoint(Math.min(1,along+.75/span)),tail=path.getPoint(Math.max(0,along-.75/span));
    cot.rotation.y=Math.atan2(tip.x-tail.x,tip.z-tail.z);
   }
   if(care&&elapsed>=6){c.hit.collected=true;stage('Loading')}
   else if(!care&&f===1){
    if(loading&&c.disabled){stage('Waiting');cot.visible=true}
    else stage(loading?'Departing':'Treating');
   }
  }
  if(van.visible)p.ambulance=van.position;
 }
 function audio(p){
  p.emsSiren=false;
  if(!p.ambulance||!['Responding','Departing'].includes(phase))return;
  const a=p.ambulance,d=a.distanceTo(p);
  if(d>=p.sirenDistance)return;
  p.sirenDistance=d;p.emsSiren=true;
  const heading=unit.van.rotation.y,speed=call?.speed||0;
  p.sirenSource={x:a.x,y:a.y,z:a.z,vx:-Math.sin(heading)*speed,vz:-Math.cos(heading)*speed};
  p.sirenPan=((a.x-p.x)*Math.cos(p.view)+(a.z-p.z)*Math.sin(p.view))/Math.max(1,d);
 }
 return {report,update,audio,hit,get lastHit(){return lastHit},get phase(){return phase},get count(){return cases.size}};
}
// A short visibility graph around stopped vehicles, calculated once at pickup.
// Reuse the same clear path in reverse when rolling the stretcher back.
function medicWalk(start,end,van,p){
 const points=[start,end],blocks=[];
 function add(x,z,yaw,w,d){
  const s=Math.sin(yaw),c=Math.cos(yaw);
  const local=v=>[(v.x-x)*c+(v.z-z)*s,(v.z-z)*c-(v.x-x)*s];
  const inside=v=>{const [a,b]=local(v);return Math.abs(a)<w&&Math.abs(b)<d};
  // A casualty may already be under a vehicle after a collision.
  if(inside(end)||inside(start))return;
  blocks.push({local,w,d});
  for(const a of [-w-.14,w+.14])for(const b of [-d-.14,d+.14])
   points.push(new T.Vector3(x+a*c-b*s,start.y,z+a*s+b*c));
 }
 add(van.position.x,van.position.z,-van.rotation.y,1.76,3.62);
 for(const car of [p.parkedVehicle,p.mode===1?p:null,...(p.wrecks||[])]){
  if(!car||Math.abs(car.y-start.y)>2||Math.hypot(car.x-start.x,car.z-start.z)>start.distanceTo(end)+5)continue;
  add(car.x,car.z,car.yaw||0,car.large?1.78:1.62,car.large?3.7:3.08);
 }
 function clear(a,b){
  for(const {local,w,d} of blocks){
   const A=local(a),B=local(b);
   let lo=0,hi=1;
   for(let j=0;j<2;j++){
    const extent=j?d:w,delta=B[j]-A[j];
    if(Math.abs(delta)<1e-7){if(Math.abs(A[j])>=extent){hi=-1;break}continue}
    const l=(-extent-A[j])/delta,r=(extent-A[j])/delta;
    lo=Math.max(lo,Math.min(l,r));hi=Math.min(hi,Math.max(l,r));
   }
   if(lo<hi)return false;
  }
  return true;
 }
 const costs=points.map(()=>Infinity),prev=[],seen=new Set();costs[0]=0;
 while(true){
  let n=-1;
  for(let i=0;i<points.length;i++)if(!seen.has(i)&&costs[i]<(n<0?Infinity:costs[n]))n=i;
  if(n<0||n===1)break;
  seen.add(n);
  for(let j=1;j<points.length;j++){
   const cost=costs[n]+points[n].distanceTo(points[j]);
   if(!seen.has(j)&&cost<costs[j]&&clear(points[n],points[j])){costs[j]=cost;prev[j]=n}
  }
 }
 const path=new T.CurvePath();
 for(let i=1;i;i=prev[i]||0)path.curves.unshift(new T.LineCurve3(points[prev[i]||0],points[i]));
 return path;
}
