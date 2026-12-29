'use strict';
// The public entrance is tied to a street-level facade. Rooms have their own
// camera, light and collision space, so the exterior mesh stays batched.
function cityDoors(scene,city){
 const places=[],used=new Set();
 function add(name,kind,x,z,price=0,requireServiceBay=false){
  let best=Infinity,choice;
  for(const b of city.colliders){
   if(b.rail||b.wheel||b.centerName&&b.centerName!==name||b.w<4||b.d<4||b.h-upland(b.x,b.z)<4||used.has(b))continue;
   const d=Math.hypot(x-b.x,z-b.z);
   if(d>best)continue;
   for(const [u,v] of (kind==='Mall'||name==='JFK Terminal 4'||name==='TWA Hotel'?[[0,-1]]:[[0,1],[-1,0],[1,0],[0,-1]])){
    const X=b.x+u*(b.w+2.7),Z=b.z+v*(b.d+2.7);
    if(!city.onLand(X,Z)||city.obstacle(X,Z,1.35)>0||city.ground(X,Z,upland(X,Z))<0)continue;
    if(requireServiceBay&&!shiftBay({x:X,z:Z,yaw:Math.atan2(-u,v)},city))continue;
    choice={name,kind,x:X,z:Z,u,v,b,price};best=d;break;
   }
  }
  if(!choice)return;
  const a=choice;used.add(a.b);a.b.entry=true;
  a.y=city.ground(a.x,a.z,upland(a.x,a.z));a.yaw=Math.atan2(-a.u,a.v);
  a.area=(kind==='Arms'?'Gun shop':kind)+' · '+city.district(a.x,a.z);a.category=kind==='Arms'?'arms':'indoors';a.fresh=true;
  const r=city.nearest(a.x,a.z,a.yaw);
  a.views=[[a.x,a.z,a.yaw,-.14],[r.x,r.z,r.yaw],[a.x+a.u*75,a.z+a.v*75,a.yaw,.53,90+a.y]];
  const g=a.sign=new T.Group();scene.add(g);
  g.position.set(a.x-a.u*2.08,a.y,a.z-a.v*2.08);g.rotation.y=-a.yaw;
  const color=kind==='Hospital'?'#b32736':kind==='Home'?'#865735':kind==='Police'?'#214279':'#125647';
  cityLabel(g,name,0,3.56,.03,color,Math.min(8,Math.max(5,name.length*.32)));
  markHeistStore(a);
  g.visible=false;places.push(a);
  if(kind==='Mall'){
   const pin=destinations.find(d=>d.name===name);
   const height=a.y+94;
   a.views[2]=[a.b.x+30,a.b.z-153,-Math.PI+.2,.43,height];
   if(pin)Object.assign(pin,{category:'malls',views:a.views,x:a.x,z:a.z,area:'Shopping center · '+(a.x<0?'Bergen County':a.z< -6000?'Westchester':'Queens')});
  }
  if(!realNY)destinations.push(a);
 }
 if(realNY){
  add('Empire State Building','Observation deck',734,4868);
  add('Chrysler Building','Observation deck',1299,4141);
  add('Bryant Park Loft','Home',480,4310,36000);
  add('Canal Street Apartment','Home',195,7560,24500);
  add('Hudson Kitchen','Restaurant',-940,4920,32000);
  add('Midtown Supper Club','Restaurant',-200,3950,49000);
  add('Lexington Coffee','Café',550,3700,17000);
  add('Fifth Avenue Hotel','Hotel',80,3990,94000);
  add('Broadway Fitness','Gym',-480,4300,27500);
  add('Midtown Motor Works','Garage',-620,4720);
  add('Manhattan Medical Center','Hospital',0,3000);add('Downtown Bank','Bank',0,7000);
 }else{
  for(const a of northernTowns)if(['hospital','mall','campus'].includes(a.kind))add(a.name,({hospital:'Hospital',mall:'Mall',campus:'Campus'})[a.kind],a.x+77,a.z+51);
  for(const tuple of [
   ['Midtown Medical Center','Hospital',385,-850],['Brooklyn General','Hospital',2156,2040],['Queens Medical Center','Hospital',2890,-1900],['Newark General','Hospital',-4350,780],['St. George Medical','Hospital',-1870,5510],
   ['Empire State Building','Observation deck',-77,-969],['One World Trade Center','Observation deck',-231,1479],['Rockefeller Center','Observation deck',-77,-1620],
   ['Grand Central Terminal','Station',308,-1428],['Penn Station','Station',-308,-1020],['Westchester Terminal','Airport',2387,-10384],['Newark Terminal A','Airport',-4543,2470],['LaGuardia Terminal B','Airport',4389,-3898],
   ['The Mercer Hotel','Hotel',0,420],['Hudson Cinema','Cinema',-378,-1377],['Village Coffee','Café',-227,180,18000],
   ['Little Italy Kitchen','Restaurant',220,1070,36000],['Fifth Avenue Outfitters','Clothing',70,-1850],['Canal Jewelers','Jewelry',255,622],['Harlem Fitness','Gym',145,-3850],
   ['Downtown Mutual','Bank',-228,1200],['Bergen Savings','Bank',-3930,-3550],['Atlantic Credit','Bank',2200,1420],
   ['Brooklyn Barber','Barber',2550,1750],['Night Shift','Nightclub',2390,1920,72000],['Market Street Deli','Grocery',-4170,105],
   ['Police Plaza','Police',154,1020],['Bergen County Police','Police',-3600,-3890],['Engine 18','Firehouse',-395,-498],
   ['Queens Sporting Arms','Arms',2530,-1180],['Bronx Outfitters','Arms',560,-4780],['Flatbush Motors','Garage',3170,3170,27000],
   ['Newark Studio','Home',-4330,-322,9000],['Bushwick Loft','Home',3610,1510,24500],['Hoboken Brownstone','Home',-2180,80,42000],
   ['Park Slope Townhouse','Home',2070,2450,59000],['Alpine Estate','Home',-2079,-6171,119000],['Hudson Yards Penthouse','Home',-590,-1070,178000],
   ['Bronx Apartment','Home',565,-4930,15500],['Staten Island House','Home',-1930,5680,31500],['Rye Retreat','Home',3115,-8850,82500]
  ])add(...tuple);
  for(const entry of metroEntries)add(...entry);
  for(const d of destinations.slice())if(d.category==='houses'&&/Palisade|Promenade|Papi|Riverside/.test(d.name))add(d.name,'Home',d.x,d.z,53000);
 }
 addWorkplaces(add,realNY);
 addHeistStores(add,realNY);
 for(const [name,x,z] of realNY?[
  ['Hudson Market',-800,3700],['Uptown Grocer',100,-3800],['Broadway Deli',-50,7500]
 ]:[
  ['Village Corner Market',-305,300],['Uptown Grocer',154,-3980],['Hunts Point Market',1300,-5220],
  ['Bedford Deli',2170,1330],['Queens Pantry',3970,-810],['Jamaica Market',6750,1190],
  ['Fort Lee Grocer',-2440,-3290],['St. George Deli',-1610,5370],['Westchester Market',1320,-8750]
 ])add(name,'Grocery',x,z);
 // Append new destinations after established lots so their doors do not move.
 if(realNY)for(const entry of [
  ['Riverside Studio','Home',-1230,1880,8500],
  ['Orchard Street Loft','Home',1320,7620,21400],
  ['East River Penthouse','Home',1740,4740,68000],
  ['West End Coffee','Café',-710,3360,9900],
  ['Market Street Kitchen','Restaurant',1140,7910,19500],
  ['Broadway Noodle House','Restaurant',-245,5560,24000],
  ['Uptown Motors','Garage',290,-2300,27500],
  ['South Street Auto','Garage',1030,9030,31000],
  ['Hudson Cinema','Cinema',-720,5820,37000],
  ['Park Avenue Hotel','Hotel',1110,3200,92000]
 ])add(...entry);
 for(const [name,x,z] of realNY?[
  ['Midtown Sporting Arms',-510,4530],['Canal Arms & Ammo',480,7540],['Uptown Sporting Arms',150,-2550]
 ]:[
  ['Midtown Arms & Ammo',-77,-1110]
 ])add(name,'Arms',x,z);
 // Add repair coverage after existing venues so their entrances keep their lots.
 for(const [name,x,z] of realNY?[
  ['Inwood Auto',-710,-9750],['Fort Tryon Motors',-1050,-7350],
  ['Washington Heights Auto',-890,-5250],['Harlem Motor Works',430,-3600],
  ['Upper West Auto',-870,180],['East Harlem Motors',1820,-1230],
  ['Yorkville Auto',1770,1980],['Kips Bay Motors',1740,5990],
  ['SoHo Motor Works',330,7240],['Tribeca Auto',-80,8400]
 ]:[
  ['Upper Manhattan Auto',-460,-3920],['Fordham Motors',610,-5350],
  ['Yonkers Auto',0,-7280],['White Plains Auto',530,-9350],
  ['Bergen Motor Works',-3280,-5750],['Newark Auto',-4210,1100],
  ['Staten Island Motors',-1250,5350],['Astoria Auto',2630,-2800],
  ['Jamaica Auto',6610,1170],['Coney Island Motors',2060,4770]
 ])add(name,'Garage',x,z,0,true);
 city.venues=places;city.stores=places.filter(a=>a.stock);
 return places;
}
// Build only the room being visited. Static furnishings share geometry by finish.
function roomScene(place,floor,style,top=0,serviceCar=null){
 const scene=new T.Scene(),walls=[],directory=[],motion=[],batches=new Map(),signs=new Map();
 const color=new T.Color(),matrix=new T.Object3D(),random=seeded(371+Math.round(Math.abs(place.x*17+place.z*7)));
 const mall=place.kind==='Mall'&&shoppingCenters[place.name];
 const white=0xf8f5eb,ink=0x202936,brass=0xc39352,wood=0x91583a;
 scene.background=new T.Color(0xcbe7fb);
 scene.add(new T.HemisphereLight(0xfffaf1,0xc3c1c1,1.87));
 const sun=new T.DirectionalLight(0xfff1d9,1.19);sun.position.set(-5,10,5);scene.add(sun);
 function part(shape,x,y,z,w,h,d,c,finish=0,rx=0,ry=0,rz=0){
  const key=shape+finish;
  if(!batches.has(key))batches.set(key,{shape,finish,items:[]});
  matrix.position.set(x,y,z);matrix.scale.set(w,h,d);matrix.rotation.set(rx,ry,rz,'YXZ');matrix.updateMatrix();
  batches.get(key).items.push([matrix.matrix.clone(),c]);
 }
 // Box coordinates use the bottom edge. A floor height is part of every obstacle.
 function block(x,y,z,w,h,d){walls.push([x,z,w*.5+.29,d*.5+.29,y,y+h])}
 function box(x,y,z,w,h,d,c,solid=false,finish=0,rz=0,rx=0,ry=0){
  part('box',x,y+h/2,z,w,h,d,c,finish,rx,ry,rz);
  if(solid)block(x,y,z,w,h,d);
 }
 function orb(x,y,z,w,h,d,c,finish=0){part('ball',x,y,z,w,h,d,c,finish)}
 function drum(x,y,z,r,h,c,solid=false,finish=0){
  part('round',x,y+h/2,z,r,h,r,c,finish);
  if(solid)block(x,y,z,2*r,h,2*r);
 }
 function beam(a,b,r,c,finish=0){
  const u=new T.Vector3(...a),v=new T.Vector3(...b),dir=v.clone().sub(u);
  const center=u.lerp(v,.5),len=dir.length();
  const angles=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()),'YXZ');
  part('round',center.x,center.y,center.z,r,len,r,c,finish,angles.x,angles.y,angles.z);
 }
 function sign(text,x,y,z,w,h,bg='#163744',fg='#fffdf7',yaw=0,font='700'){
  const id=[text,bg,fg,font].join('/');
  if(!signs.has(id)){
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
   const g=canvas.getContext('2d');if(bg){g.fillStyle=bg;g.fillRect(0,0,512,96)}
   g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;g.font=font+' 55px Arial';g.fillText(text,256,51,484);
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   signs.set(id,new T.MeshBasicMaterial({map,transparent:!bg,side:T.FrontSide}));
  }
  const o=new T.Mesh(new T.PlaneGeometry(w,h),signs.get(id));o.position.set(x,y,z);o.rotation.y=yaw;scene.add(o);
 }
 function stop(name,x,z,yaw=0,level=0,action='',pitch=0){
  directory.push({name,x,z,yaw,level,action,pitch});
 }
 function guest(x,y,z,walk=0,yaw=PI,duty=null){
  const n=motion.length,person=createWalker(n%5,n%3,false,duty);
  scene.add(person);const phase=random()*6.28;
  person.position.set(x,y,z);person.rotation.y=yaw;
  motion.push((t,dt)=>{
   if(person.userData.held){person.userData.update(t,dt,0);return}
   if(person.userData.held){person.userData.update(t,dt,0);return}
   if(person.userData.flee){
    person.rotation.y=PI;person.position.z+=dt*4.8;
    person.visible=person.position.z<person.userData.flee;person.userData.update(t,dt,5);return;
   }
   if(walk){
    const d=(phase*walk+t*(1+n%5*.11))%(walk*4);
    person.position.z=z+walk-Math.abs(d-walk*2);person.rotation.y=d<walk*2?PI:0;
   }
   person.userData.update(t,dt,walk?1.25:0);
  });
  return person;
 }
 function plant(x,y,z,size=1,c=0x336946){
  drum(x,y,z,.39*size,.48*size,0xdad0bb,true);drum(x,y+.46*size,z,.4*size,.08*size,brass);
  drum(x,y+.51*size,z,.065*size,.86*size,wood);
  for(let j=0;j<10;j++){
   const a=j*2.4,r=(j%3)*.14*size;
   orb(x+r*Math.cos(a),y+size*(1.16+.52*random()),z+r*Math.sin(a),size*.35,size*.38,size*.31,j%3?c:0x699456);
  }
 }
 function chair(x,y,z,c=0x47676c,side=1,w=1){
  box(x,y,z,w-.16,.35,.68,ink);box(x,y+.32,z,w,.17,.83,c,true);
  box(x,y+.42,z+.37*side,w,.58,.16,c);
 }
 function table(x,y,z,c=wood,w=2){
  box(x,y,z,.23,.76,.32,ink);box(x,y+.75,z,w,.12,1.1,c,true);
  drum(x,y+.87,z,.092,.25,0xd19057);orb(x,y+1.16,z,.13,.14,.13,0x477149);
 }
 function shelf(x,y,z,width,depth,items=5,tiers=3){
  const colors=[0xc54c3c,0x297176,0xe8b052,0x415574,0xe0d2ae,0x868e44];
  block(x,y,z,width,tiers*.56,depth);
  for(const s of [-1,1])box(x+s*(width-.08)/2,y,z,.08,tiers*.56,depth,wood);
  for(let j=0;j<tiers;j++){
   box(x,y+.55*j+.14,z,width,.065,depth,0xcfa981);
   for(let i=0;i<items;i++)box(x+((i+.5)/items-.5)*width,y+.55*j+.21,z,width/items*.74,.16+.29*random(),depth*.73,colors[Math.floor(random()*6)]);
  }
 }
 const kit={scene,walls,wall:block,box,orb,drum,beam,sign,stop,guest,plant,chair,table,shelf,random,motion,white,ink,brass,wood,fit:!!place.embed&&!floor,upper:floor>0&&!mall};
 const layout=mall?shoppingHall(kit,mall,place):buildingRooms(kit,place,floor,style,serviceCar);
 const D=layout.depth,door=layout.store?.response.door||roomDoor(kit,D,!!layout.bay);
 const elevator=top>0&&!mall&&!layout.store&&!['Airport','Station','Observation deck'].includes(place.kind)?roomLift(kit,D,floor,top):null;
 if(elevator)directory.push({name:'Elevator',x:0,z:elevator.front+1.3,yaw:0,level:0,action:'',pitch:0});
 for(const {shape,items,finish} of batches.values()){
  const geometry=shape==='box'?new T.BoxGeometry():shape==='round'?new T.CylinderGeometry(1,1,1,16):new T.SphereGeometry(1,10,7);
  const mat=finish===1?new T.MeshBasicMaterial():finish===2?new T.MeshBasicMaterial({transparent:true,opacity:.19,depthWrite:false}):new T.MeshStandardMaterial({roughness:shape==='box'?.76:.52,metalness:shape==='round'?.11:0});
  const mesh=new T.InstancedMesh(geometry,mat,items.length);
  items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.setHex(c))});
  mesh.computeBoundingSphere();scene.add(mesh);
 }
 batches.clear();
 // Soft contact shadows keep displays and furniture grounded without shadow maps.
 const soft=walls.filter(([x,z,w,d,lo,hi])=>w>.48&&d>.48&&w<6&&d<6&&hi-lo<4.6);
 if(soft.length){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
  const g=canvas.getContext('2d'),falloff=g.createRadialGradient(48,48,0,48,48,48);
  falloff.addColorStop(0,'rgba(47,29,13,.42)');falloff.addColorStop(.53,'rgba(42,26,15,.21)');falloff.addColorStop(1,'rgba(38,28,18,0)');
  g.fillStyle=falloff;g.fillRect(0,0,96,96);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),soft.length);
  soft.forEach(([x,z,w,d,y],i)=>{
   matrix.position.set(x,Math.floor((y+.18)/6)*6+.065,z);
   matrix.rotation.set(-PI/2,0,0);matrix.scale.set(w*2.78,2.78*d,1);matrix.updateMatrix();shadows.setMatrixAt(i,matrix.matrix);
  });
  scene.add(shadows);
 }

 let x=0,z=0,y=0,yaw=0,pitch=0;
 let openTime=0,opening=0,exiting=false,forward=0,side=0,arm=1,walkSpeed=0;
 const footHeight=mall?Object.assign((X,Z)=>layout.footHeight(X,Z,y),{stairs:true}):null;
 function walkHeight(X,Z,Y=y){
  const h=layout.height(X,Z,Y);
  if(h===null||Math.abs(h-Y)>.26)return null;
  for(const [cx,cz,w,d,lo,hi] of walls)if(Math.abs(X-cx)<w&&Math.abs(Z-cz)<d&&lo<h+1.8&&hi>h+.04)return null;
  return h;
 }
 function go(point){
  const h=point.level*6;
  let X=point.x,Z=point.z;
  // A narrower walk-in room can leave furniture on the spot: stand beside it.
  search:for(let r=.25;walkHeight(X,Z,h)===null;r+=.25){
   if(r>2.5)return false;
   for(let i=0;i<16;i++){
    X=point.x+Math.cos(i*PI/8)*r;Z=point.z+Math.sin(i*PI/8)*r;
    if(walkHeight(X,Z,h)!==null)break search;
   }
  }
  forward=side=0;arm=1;
  x=X;z=Z;y=h;yaw=point.yaw;pitch=point.pitch;return true;
 }
 go(directory[0]);
 function here(){
  let near=directory[0],best=Infinity;
  for(const a of directory){
   const d=(a.x-x)**2+(a.z-z)**2+(a.level*6-y)**2*9;
   if(d<best){best=d;near=a}
  }
  return near;
 }


 const nearExit=()=>!floor&&y<.35&&Math.abs(x)<1.76&&z>D-3.25;
 function openExit(){openTime=4;exiting=true}
 function arrive(offset){
  x=offset;z=D-1.16;yaw=0;pitch=.08;opening=1;openTime=1.1;
  if(walkHeight(x,z,0)===null)go(directory[0]);
 }
 function follow(camera,dt,aiming,crouch,pull=0){
  const s=Math.sin(yaw),c=Math.cos(yaw);
  const shoulder=aiming?.66:.28;
  const back=(aiming?2.12:3.18)+2.45*pull;
  const angle=clamp(.195+pitch,-.86,1.12);
  const dx=-s*Math.cos(angle)*back+c*shoulder,dz=c*Math.cos(angle)*back+s*shoulder;
  const dy=Math.sin(angle)*back,base=y+1.39-.44*crouch;
  let free=1;
  // Pull in before walls, cabinets, mezzanines and low ceilings.
  for(let i=1;i<=24;i++){
   const f=i/24,X=x+dx*f,Z=z+dz*f,Y=base+dy*f;
   // A walk-in venue's camera may trail out through its open front.
   const street=api.compose&&Z>0&&Z<D+3&&Math.abs(X)<1.55&&Z>D-.7;
   const outside=!street&&(layout.cameraBlocked?layout.cameraBlocked(X,Z,Y):layout.height(X,Z,y)===null);
   if(outside||Y<y+.45||Y>y+3.28||walls.some(([cx,cz,w,d,lo,hi])=>Y>lo-.17&&Y<hi+.17&&Math.abs(X-cx)<w&&Math.abs(Z-cz)<d)){
    free=(i-1)/24;break;
   }
  }
  arm=Math.min(free,arm+(1-arm)*(1-Math.exp(-9*dt)));
  // When backed against a wall, climb above the shoulder instead of
  // hiding the player or moving the lens inside the character's head.
  const tight=1-T.MathUtils.smoothstep(arm*back,.36,2.12);
  const height=base+dy*arm;
  camera.position.set(x+dx*arm,mix(height,y+3.08,tight),z+dz*arm);
  const elevation=Math.atan2(camera.position.y-(y+.98-.36*crouch),Math.max(.34,back*arm+.43));
  camera.rotation.set(mix(-pitch-(aiming?.045:.15),-elevation,tight),-yaw,0,'YXZ');
  if(pull){
   const target=new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().lookAt(camera.position,new T.Vector3(x,y+.36,z),camera.up));
   camera.quaternion.slerp(target,pull);
  }
  camera.fov=66+6*pull;camera.updateProjectionMatrix();
  return arm;
 }
 function preview(renderer,target){
  const lens=new T.PerspectiveCamera(70,target.width/target.height,.08,200);
  lens.position.set(0,1.56,D-.48);
  const previous=renderer.getRenderTarget();
  try{renderer.setRenderTarget(target);renderer.render(scene,lens)}
  finally{renderer.setRenderTarget(previous)}
 }
 const soundRay=new T.Ray(),soundBox=new T.Box3(),soundEnd=new T.Vector3(),soundHit=new T.Vector3();
 function blocksSound(listener,source){
  soundRay.origin.set(listener.x,listener.y+1.3,listener.z);
  soundEnd.set(source.x,source.y+1,source.z);
  soundRay.direction.subVectors(soundEnd,soundRay.origin);
  const distance=soundRay.direction.length();
  if(distance<.55)return false;
  soundRay.direction.multiplyScalar(1/distance);
  for(const [cx,cz,w,d,lo,hi] of walls){
   // Use the solid fixture without the clearance used by player collision.
   soundBox.min.set(cx-w+.29,lo,cz-d+.29);
   soundBox.max.set(cx+w-.29,hi,cz+d-.29);
   if(soundRay.intersectBox(soundBox,soundHit)){
    const along=soundHit.distanceTo(soundRay.origin);
    if(along>.2&&along<distance-.2)return true;
   }
  }
  return false;
 }
 const bay=layout.bay;
 function drawBayVehicle(model,offset,height,tilt,draw,pose=bay){
  const owner=model.parent,position=model.position.clone(),rotation=model.rotation.clone(),visible=model.visible;
  model.position.set(pose.x+Math.sin(pose.yaw)*offset,height,pose.z-Math.cos(pose.yaw)*offset);
  model.rotation.set(tilt,-pose.yaw,0,'YXZ');
  model.visible=true;scene.add(model);
  try{draw()}finally{
   owner.add(model);model.position.copy(position);model.rotation.copy(rotation);model.visible=visible;
  }
 }
 const exitPath=bay&&new T.CurvePath();
 if(exitPath){
  const start=new T.Vector3(bay.x,0,bay.z),turn=new T.Vector3(-4,0,bay.z);
  const aisle=new T.Vector3(0,0,bay.z+5);
  exitPath.add(new T.LineCurve3(start,turn));
  exitPath.add(new T.QuadraticBezierCurve3(turn,new T.Vector3(0,0,bay.z),aisle));
  exitPath.add(new T.LineCurve3(aisle,new T.Vector3(0,0,D+1.5)));
 }
 let exitDistance=0,exitSpeed=0;
 function driveOut(camera,renderer,t,dt,throttle){
  const length=exitPath.getLength();
  exitSpeed+=(throttle*(throttle<0?2:4)-exitSpeed)*(1-Math.exp(-5*dt));
  exitDistance=clamp(exitDistance+dt*exitSpeed,0,length);
  if(exitDistance>=length)return true;
  const u=exitDistance/length,point=exitPath.getPoint(u),heading=exitPath.getTangent(Math.min(.9999,u));
  const yaw=Math.atan2(heading.x,-heading.z);
  opening=clamp(opening+dt*(point.z>D-12?2.2:-2.2),0,1);
  door(T.MathUtils.smoothstep(opening,0,1));
  camera.position.set(Math.max(bay.x-3.8,point.x-heading.x*5.9),3.65,point.z-heading.z*5.9);
  camera.lookAt(point.x+heading.x*2,1,point.z+heading.z*2);
  camera.fov=66;camera.updateProjectionMatrix();
  serviceCar.userData.update(t,dt,exitSpeed,0,{grounded:true});
  drawBayVehicle(serviceCar,0,0,0,()=>renderer.render(scene,camera),{x:point.x,z:point.z,yaw});
  return false;
 }
 function renderDelivery(camera,renderer,truck,pose){
  camera.position.set(.7,4.55,bay.z+8.8);
  camera.lookAt(bay.x+4,.95,bay.z);
  camera.fov=62;camera.updateProjectionMatrix();
  drawBayVehicle(serviceCar,pose.carOffset,.34*pose.lift,.158*pose.lift,()=>{
   drawBayVehicle(truck,pose.truckOffset,0,0,()=>renderer.render(scene,camera));
  });
 }
 const api={compose:null,lift:elevator,aboard:()=>!!elevator&&elevator.inside(x,z),pose:()=>({x,y,z,yaw,pitch,aft:elevator?z-elevator.back:0}),board(a,from){x=a.x;z=elevator.back+a.aft;yaw=a.yaw;pitch=a.pitch;y=0;forward=side=0;elevator.arrive(from)},scene,directory,go,here,arrive,nearExit,openExit,preview,blocksSound,renderDelivery,driveOut,echo:mall?'hall':layout.echo,get speed(){return walkSpeed},get exiting(){return exiting},store:layout.store,walkable:(X,Z)=>walkHeight(X,Z,0)!==null,get level(){return Math.round(y/6)},get location(){return {x,y,z,yaw}},
  restorePose(pose){
   if(!pose)return;
   const {x:X,y:Y,z:Z,yaw:heading,pitch:look}=pose;
   if(![X,Y,Z,heading,look].every(Number.isFinite))return;
   const h=walkHeight(X,Z,Y);
   if(h===null)return;
   x=X;y=h;z=Z;yaw=heading;pitch=clamp(look,-.98,.98);
   forward=side=0;
  },
  render(camera,renderer,t,dt,dir,turn,drag,lift,run=false,weapon=null,avatar,crouch=0,deathAge=null,deathHeading=yaw){
   if(deathAge!==null)forward=side=0;
   const strafe=matchMedia('(pointer:fine)').matches?turn:0;
   yaw+=(turn-strafe)*dt*2.06+drag;pitch=clamp(pitch+lift,-.98,.98);
   const speed=(crouch>.05?2.75*(1-.53*crouch):run?8.25:2.75)/Math.max(1,Math.hypot(dir,strafe));
   const blend=1-Math.exp(-dt*(dir||strafe?12:17));
   forward+=(dir*speed-forward)*blend;side+=(strafe*speed-side)*blend;
   const steps=Math.max(1,Math.ceil(Math.hypot(forward,side)*dt/.16));
   const s=Math.sin(yaw),c=Math.cos(yaw),ox=x,oz=z;
   for(let i=0;i<steps;i++){
    const X=x+(forward*s+side*c)*dt/steps,Z=z+(side*s-forward*c)*dt/steps;
    const a=walkHeight(X,z);if(a!==null){x=X;y=a}
    const b=walkHeight(x,Z);if(b!==null){z=Z;y=b}
   }
   if(!weapon&&deathAge===null){
    // Walking at the door of a walk-in venue opens it.
    if(api.compose&&dir&&nearExit()&&Math.sign(dir)*Math.cos(yaw)<-.6)openExit();
    openTime=Math.max(0,openTime-dt);
    if(!openTime&&!nearExit())exiting=false;
    opening=clamp(opening+(openTime||exiting?1:-1)*dt*2.65,0,1);
    door(T.MathUtils.smoothstep(opening,0,1));
    if(exiting&&(opening>.82||api.compose)&&nearExit()&&Math.abs(x)<.94&&z>D-.84&&z>=oz&&(!api.compose||dir))return true;
   }
   for(const update of motion)update(t,dt);
   let ride=null,riding=false;
   if(elevator){
    ride=elevator.update(x,z,dt);riding=elevator.inside(x,z);
    // Once aboard and standing still, turn to face the doors.
    if(riding&&!dir&&!turn&&!weapon){const gap=Math.atan2(Math.sin(PI-yaw),Math.cos(PI-yaw));yaw+=gap*(1-Math.exp(-7*dt));pitch=0}
   }
   if(riding&&!weapon&&deathAge===null)elevator.view(camera,x,y,ride.shake||0);
   else follow(camera,dt,!!weapon,crouch,deathAge===null?0:T.MathUtils.smoothstep(deathAge,0,1.4));
   const owner=avatar.parent,visible=avatar.visible;
   const dx=(x-ox)/Math.max(dt,.0001),dz=(z-oz)/Math.max(dt,.0001);
   walkSpeed=Math.hypot(dx,dz);
   const v=walkSpeed*(dx*s-dz*c<-.1&&dir<0?-1:1);
   avatar.position.set(x,y+.015,z);avatar.rotation.set(0,-yaw,0,'YXZ');
   avatar.userData.aimPitch=pitch;avatar.userData.aimYaw=0;
   avatar.userData.lower=weapon?1-weapon.draw:1;avatar.userData.loadPose=avatar.userData.reach=0;
   avatar.userData.update(t,dt,v,0,{sideSpeed:dx*c+dz*s,turnInput:turn,footHeight,crouch});
   if(deathAge!==null)avatar.userData.collapse(deathAge,y,yaw,.42,deathHeading,
    (X,Z)=>walkHeight(X,Z)!==null);
   avatar.visible=true;
   // The city owns this avatar and its attachments even when the room is disposed.
   scene.add(avatar);
   try{
    if(bay)drawBayVehicle(serviceCar,0,0,0,()=>renderer.render(scene,camera));
    else if(api.compose)api.compose(scene,camera);
    else renderer.render(scene,camera);
   }finally{owner.add(avatar);avatar.visible=visible}
   return ride?.swap!==undefined?{floor:ride.swap}:false;
  },
  dispose(){
   const resources=new Set();
   scene.traverse(m=>{
    if(m.isInstancedMesh)resources.add(m);
    if(m.geometry)resources.add(m.geometry);
    if(m.material){resources.add(m.material);if(m.material.map)resources.add(m.material.map)}
   });
   for(const resource of resources)resource.dispose();scene.clear();
  }
 };
 return api;
}
