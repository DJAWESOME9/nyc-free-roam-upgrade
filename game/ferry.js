'use strict';
const ferryFare=5;
// Both slips open onto the same clear stretch of Upper New York Bay.
const ferryStops=[
 {name:'Whitehall',area:'Lower Manhattan',shore:2142,dir:1},
 {name:'St. George',area:'Staten Island',shore:4998,dir:-1}
].map((s,i)=>({...s,i,x:77,z:s.shore+s.dir*43,berth:s.shore+s.dir*88,yaw:i?0:PI}));
for(const [name,area,shore,z,dir] of [
 ['Hoboken','New Jersey',-1848,-51,1],['West Village','Manhattan',-770,-51,-1],
 ['Edgewater','New Jersey',-1848,-1683,1],['West Midtown','Manhattan',-924,-1683,-1]
]){
 ferryStops.push({name,area,shore,z,dir,i:ferryStops.length,hudson:true,x:shore+43*dir,berth:shore+88*dir,yaw:dir*PI/2});
}
function ferryPier(x,z){
 return ferryStops.find(s=>s.hudson?Math.abs(z-s.z)<23&&(x-s.shore)*s.dir>=9&&(x-s.shore)*s.dir<=54:Math.abs(x-s.x)<35&&(z-s.shore)*s.dir>=9&&(z-s.shore)*s.dir<=54);
}
function buildFerryTerminals({M,scene,collider,barrier,breakable}){
 const steel=0x416076,white=0xe9e7d9,orange=0xff8629;
 for(const stop of ferryStops){
  if(stop.hudson){
   const {shore,z,dir,i}=stop,X=u=>shore+dir*u;
   const block=(u,v,y,w,h,d,c,k=-1)=>M.box(X(u),y,z+v,w,h,d,c,k);
   block(31.5,0,-3.5,45,3.7,46,0xada795);
   for(const side of [-1,1]){
    block(30,side*15,.2,26,6,12,0x295267);
    collider(X(30),z+side*15,26,12,6.2);
    for(let j=17;j<=43;j+=3)block(j,side*15,.2,.24,6.4,12.4,white);
    block(30,side*15,3.5,26.4,.3,12.5,white);
    block(30,side*8,6,27,.16,.5,0xffefbb,-6);
    barrier(X(32),.2,z+side*22,43,1,.2,steel,8);
    barrier(X(53),.2,z+side*15,.3,1,14,steel,8);
    for(let j=56;j<=90;j+=8){
     block(j,side*10,-4,1.3,6,1.3,steel);
     block(j,side*10,2,1.4,.35,1.4,white);
    }
   }
   block(30,0,6.2,31,.54,44,steel);
   block(30,0,6.74,31,.23,44,0x39b4be);
   for(let j=17;j<44;j+=4)block(j,0,6.97,2,.17,14,0x7baabe);
   for(const side of [-1,1]){
    const u=30+side*15;
    block(u,0,4.4,.5,2,17,steel);
    shopSign(scene,(side===1?stop.name:'BOARD  •  '+ferryStops[i^1].name).toUpperCase(),X(u+side*.28),5.4,z,15,'#12394a',side*dir*PI/2);
   }
   for(let j=0;j<4;j++)block(46+j,0,.21,.15,.02,13,orange);
   continue;
  }
  const {x,shore,dir,i}=stop,Z=u=>shore+dir*u;
  const box=(offset,u,y,w,h,d,color,lit=false)=>M.box(x+offset,y,Z(u),w,h,d,color,lit?-6:-1);
  const sign=(label,u,y,w,h,face)=>{
   const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;
   const g=canvas.getContext('2d');g.fillStyle='#102d42';g.fillRect(0,0,1024,128);
   g.fillStyle='#ff8629';g.fillRect(0,116,1024,12);
   g.fillStyle='#fff4df';g.font='bold 69px Arial';g.textAlign='center';g.fillText(label,512,83,982);
   const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
   const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));
   mesh.position.set(x,y,Z(u));mesh.rotation.y=face*dir===1?0:PI;scene.add(mesh);
  };
  box(0,31.5,-3.5,70,3.7,45,0xaaa49a);
  for(let k=-6;k<=6;k++)box(k*5,32,.205,.045,.01,44,0x7a8281);
  for(const side of [-1,1]){
   const dx=side*20;
   box(dx,29,.21,21,8.6,28,i?0x966342:0x537b8b);
   collider(x+dx,Z(29),21,28,9);
   for(let j=0;j<2;j++){
    box(dx,29,1+4*j,21.2,2.9,28.3,0x294a59);
    for(let k=-3;k<=3;k++)box(dx+k*3.24,29,1+4*j,.21,3,28.6,white);
    for(let k=-4;k<=4;k++)box(dx,29+k*3.25,1+4*j,21.6,3,.2,white);
   }
   for(let u=16;u<=42;u+=6){
    box(side*8,u,.21,.4,8.6,.4,steel);
    box(side*5,u,8.28,3,.1,.29,0xfff4c7,true);
   }
   for(let k=0;k<4;k++){
    streetBench(breakable,x+side*5,Z(22+k*5),dir);
    box(side*34,15+k*10,.2,.2,1.2,.2,steel);
   }
   barrier(x+side*34,1.34,Z(32),.18,.18,43,steel,8,.2);
   barrier(x+side*22,1.35,Z(53),24,.18,.22,steel,8,.2);
   for(let u=56;u<92;u+=7){
    box(side*10,u,-4,1.5,7,1.5,0x614c39);
    box(side*10,u,3,1.6,.38,1.6,white);
    box(side*10,u,3.4,.35,.45,.35,side<0?0xf45742:0x48f7b4,true);
   }
   box(side*10,72,-1,.6,2,40,0x3d4044);
   if(!i){
    box(dx,29,9,15,3,22,0x7b9dab);
    for(let k=-4;k<=4;k++)box(dx+k*1.8,29,9,.25,3.2,23,white);
    box(dx,29,12,18,.45,24,steel);
   }else{
    M.tube(x+dx,9,Z(29),12,5,1,0x48746c,4,-1,PI/4);
    box(dx,29,14,1,3,1,white);
   }
  }
  box(0,29,8.64,66,.62,34,steel);
  box(0,29,9.26,66,.24,34,orange);
  for(let u=17;u<=42;u+=5)box(0,u,9.5,12,.16,4.5,0x94bcc4);
  for(const u of [12,46])box(0,u,6.1,22,2.8,.38,steel);
  sign('STATEN ISLAND FERRY',11.76,7.5,21.8,2.75,-1);
  sign(stop.name.toUpperCase()+'  •  '+stop.area.toUpperCase(),46.24,7.5,21.8,2.75,1);
  box(0,42,4.88,15,1.7,.3,steel);
  sign('BOARD  →  '+ferryStops[1-i].name.toUpperCase(),41.82,5.73,14.8,1.7,-1);
  for(let k=-2;k<=2;k++)box(0,43+k*1.7,.22,11,.018,.22,orange);
 }
}
function ferryService(){
 const exchangePeriod=75,exchangeDuration=7;
 const blockedUntil=ferryStops.map(()=>0),nextWarning=ferryStops.map(()=>0);
 let trip=null,sneakingStop=null,pursuing=null;
 const patrolRoute=[[-13,3.9],[4,3.9]];
 function pierPoint(s,forward,across){
  return {x:s.x+(s.hudson?forward*s.dir:across),z:s.z+(s.hudson?across:forward*s.dir)};
 }
 const guards=ferryStops.map(stop=>({
  ...pierPoint(stop,stop.i%2?-8:2,3.9),stop,target:stop.i%2?1:0,waitUntil:0,yaw:0,speed:0
 }));
 function pose(index,time){
  const s=ferryStops[index],d=s.dir,angle=s.hudson?PI/2:0;
  const active=trip&&(trip.index>>1)===(index>>1);
  const elapsed=active?time-trip.time:0;
  const scheduled=(active?trip.time:time)+index*13;
  const cycle=Math.floor(scheduled/exchangePeriod);
  const arrival=active&&elapsed>=7+trip.crossing;
  const exchangeStart=arrival?trip.time+7+trip.crossing:cycle*exchangePeriod-index*13;
  const u=active?clamp((elapsed-7)/trip.crossing,0,1):0;
  const span=Math.abs(ferryStops[index^1].berth-s.berth);
  const f=u-Math.sin(TAU*u)/TAU;
  const forward=s.berth+d*span*f,side=-d*60*Math.sin(PI*f)**2;
  return {x:s.hudson?forward:s.x+side,z:s.hudson?s.z-side:forward,
   heading:angle+Math.atan(-60*PI*Math.sin(TAU*f)/span),
   speed:active?span*(1-Math.cos(TAU*u))/trip.crossing:0,
   index,cycle,arrival,home:-d,
   dock:u===0?-d:u===1?d:0,
   exchange:Math.min((arrival||!active||u===0?time:trip.time+7)-exchangeStart,exchangeDuration)};
 }
 function nearby(p,t){
  return ferryStops.find(s=>!(t<s.returnAt)&&Math.abs(s.x-p.x)<(s.hudson?14:8)&&Math.abs(s.z-p.z)<(s.hudson?8:14));
 }
 function start(s,t,p){
  sneakingStop=null;
  const crossing=s.hudson?30:64;
  trip={ferry:true,time:t,index:s.i,to:ferryStops[s.i^1],crossing,left:crossing+14};
  Object.assign(p,{ride:trip,close:false,orbit:-.54,pitch:0,yaw:s.yaw,view:s.yaw,speed:0,vx:0,vy:0,vz:0});
 }
 function update(t,p){
  if(!trip)return;
  const riding=p.ride===trip;
  trip.left=Math.ceil(trip.crossing+14-(t-trip.time));
  if(!riding||trip.left<=0){
   const to=trip.to;trip=null;
   if(riding){
    Object.assign(p,{x:to.x-(to.hudson?8*to.dir:0),z:to.z-(to.hudson?0:8*to.dir),y:.21,yaw:to.yaw+PI,view:to.yaw+PI,orbit:0,pitch:0,close:false,speed:0});
    return true;
   }
   return;
  }
  const b=pose(trip.index,t);
  trip.dock=b.dock;
  p.x=b.x;p.z=b.z;p.y=10.45;p.speed=b.speed;
  const from=ferryStops[trip.index];
  p.yaw=from.yaw-b.heading+(from.hudson?PI/2:0);
  p.view=p.yaw+p.orbit;
 }
 function guardAt(s){return guards[s.i]}
 function pierDepth(s,p){return ((s.hudson?p.x:p.z)-(s.hudson?s.x:s.z))*s.dir}
 function pierOffset(s,p){return s.hudson?p.z-s.z:p.x-s.x}
 function moveGuard(g,target,pace,dt){
  const dx=target.x-g.x,dz=target.z-g.z,distance=Math.hypot(dx,dz);
  const step=Math.min(distance,pace*dt);
  g.speed=dt>0?step/dt:0;
  if(distance>.001){
   g.yaw=Math.atan2(-dx,-dz);
   g.x+=dx*step/distance;g.z+=dz*step/distance;
  }
  return distance<=step+.001;
 }
 function stepGuards(dt,t,p,canChase){
  let event;
  for(const g of guards){
   const s=g.stop;
   if(g===pursuing){
    if(!canChase||pierDepth(s,p)<-34||Math.hypot(g.x-p.x,g.z-p.z)>14){
     pursuing=null;g.speed=0;
     if(canChase)event={guard:g,message:'You got away from the ferry guard'};
     continue;
    }
    const target=pierPoint(s,clamp(pierDepth(s,p),-33.5,10.7),clamp(pierOffset(s,p),-4.2,4.2));
    moveGuard(g,target,5.2,dt);
    if(t>=g.catchAfter&&p.grounded&&p.y<1.1&&Math.hypot(g.x-p.x,g.z-p.z)<1.05){
     pursuing=null;g.speed=0;
     blockedUntil[s.i]=t+12;
     if(pierDepth(s,p)>-1.8)Object.assign(p,pierPoint(s,-1.8,clamp(pierOffset(s,p),-3,3)));
     p.speed=p.vx=p.vz=0;
     event={guard:g,line:2,message:'The ferry guard caught you and denied boarding'};
    }
    continue;
   }
   if(t<g.waitUntil){g.speed=0;continue}
   if(moveGuard(g,pierPoint(s,...patrolRoute[g.target]),1.65,dt)){
    g.yaw=s.hudson?0:PI/2;
    g.waitUntil=t+(g.target===1?2.2:.75);
    g.target=1-g.target;
   }
  }
  return event;
 }
 function walkGangway(s,t,p){
  if(!s||!p.grounded||p.y>.9){sneakingStop=null;return}
  const forward=pierDepth(s,p),across=pierOffset(s,p),g=guardAt(s);
  if(forward<.7||forward>12||Math.abs(across)>3.1){sneakingStop=null;return}
  if(pursuing){
   if(forward>=10.65){
    Object.assign(p,pierPoint(s,10.6,across));
    p.speed=p.vx=p.vz=0;
   }
   return;
  }
  const crouched=p.crouchOn&&p.crouch>.6;
  const blocked=t<blockedUntil[s.i];
  if(crouched&&!blocked&&(sneakingStop===s||forward<2)){
   const dx=p.x-g.x,dz=p.z-g.z,dist=Math.hypot(dx,dz);
   const seen=dist<8.5&&(-Math.sin(g.yaw)*dx-Math.cos(g.yaw)*dz)>.5*dist;
   if(seen){
    pursuing=g;g.catchAfter=t+.65;sneakingStop=null;
    return {guard:g,line:1,message:'The ferry guard spotted you'};
   }
   sneakingStop=s;
   if(forward>=10.65)return {board:true};
   return;
  }
  sneakingStop=null;
  Object.assign(p,pierPoint(s,.65,across));
  p.speed=p.vx=p.vz=0;
  if(!blocked&&t>=nextWarning[s.i]){
   nextWarning[s.i]=t+5;
   return {guard:g,line:0};
  }
 }
 return {pose,nearby,start,update,guardAt,stepGuards,walkGangway,isPursuing:()=>!!pursuing,
  skip(t){if(trip)trip.time=t-trip.crossing-14}};
}

// Use the same instanced characters and gait as the street crowd.
function ferryPassengers(group){
 const batches=Array.from({length:12},(_,style)=>{
  const source=pedestrianModel(style);
  const mesh=new T.InstancedMesh(source.geometry,source.material,96);
  mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.name='Ferry passengers';group.add(mesh);return mesh;
 });
 const part=new T.Object3D(),world=new T.Matrix4();
 function person(pose,boat,t,end,slot,cohort,lane,progress,walking,inbound){
  const hash=Math.imul(cohort+1,1103515245)^Math.imul(pose.index*16+(end===1?8:0)+slot+1,1597334677);
  const style=(hash>>>0)%batches.length,mesh=batches[style],i=mesh.count++;
  const row=slot>>1,z=end*(28.45+row*.92+progress*(16-row*.92));
  const step=walking?t*10+slot*1.7:0;
  part.position.set(lane*(.8+.13*row),3.21+.018*Math.sin(step)**2,z);
  part.rotation.y=(inbound?end:-end)===1?0:PI;
  part.scale.setScalar(.92+((hash>>>12)&15)*.011);
  part.updateMatrix();world.multiplyMatrices(boat,part.matrix);
  // Plant feet on the fixed pier once the passenger clears the deck.
  const pier=clamp((Math.abs(z)-33)/1.5,0,1);
  world.elements[13]=mix(world.elements[13],.21,pier);
  mesh.setMatrixAt(i,world);
  mesh.geometry.attributes.swing.array[i]=walking?.44*Math.sin(step):0;
  mesh.geometry.attributes.strideRate.array[i]=walking?Math.cos(step):0;
 }
 function draw(pose,boat,t){
  for(const end of [-1,1])for(let slot=0;slot<8;slot++){
   const lane=slot%2?1:-1;
   const atHome=end===pose.home;
   const rotation=(slot+pose.cycle+pose.index)%3;
   const cohort=atHome?pose.cycle-rotation:0;
   const exchange=atHome?rotation===0:pose.arrival&&slot%3!==0;
   if(!exchange){
    person(pose,boat,t,end,slot,cohort,lane,0,false,false);
    continue;
   }
   const phase=atHome&&pose.arrival?7:pose.exchange,delay=(slot>>1)*.27;
   const off=clamp((phase-delay)/5.8,0,1);
   const on=clamp((phase-.3-delay)/5.8,0,1);
   if(off<1)person(pose,boat,t,end,slot,atHome?cohort-3:0,mix(lane,-1,clamp(off*4,0,1)),off,off>0,false);
   if(on>0)person(pose,boat,t,end,slot,atHome?cohort:pose.cycle+1,mix(lane,1,clamp((1-on)*4,0,1)),1-on,on<1,on<1);
  }
 }
 return {
  begin(){for(const mesh of batches)mesh.count=0},
  draw,
  end(){for(const mesh of batches){
   mesh.instanceMatrix.needsUpdate=true;
   mesh.geometry.attributes.swing.needsUpdate=true;
   mesh.geometry.attributes.strideRate.needsUpdate=true;
  }}
 };
}
