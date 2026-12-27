// Keep the original three indices stable for saved ownership and pilot shifts.
const planeTypes=[
 {name:'Twin prop',price:48000,speeds:[360,410],camera:26,height:1.69,make:()=>makePlane()},
 {name:'Airliner',price:160000,speeds:[550,600],camera:66,height:3.19,make:()=>makeAirliner(0x176bb3)},
 {name:'Jumbo jet',price:350000,speeds:[550,600],camera:105,height:4.69,make:()=>makeAirliner(0xb32d32,true)},
 {name:'Kestrel',price:425000,speeds:[900,1100],camera:27,height:2.1,make:()=>makeFighter(false),
  fighter:{turn:1.35,climb:112,roll:1.05,accel:49,loop:2.95}},
 {name:'Specter',price:620000,speeds:[1050,1300],camera:30,height:2.25,make:()=>makeFighter(true),
  fighter:{turn:1.12,climb:134,roll:1.23,accel:58,loop:2.65}}
];
function makeFighter(stealth){
 const jet=new T.Group(),gear=new T.Group(),plumes=[];
 const skin=stealth?0x394555:0x9cabbb,trim=stealth?0x192332:0x384e67;
 const accent=stealth?0x52dfec:0xff843e,metal=0x586374,black=0x141b23;
 const materials=new Map();
 function part(shape,color,x=0,y=0,z=0,parent=jet){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.47,metalness:.23}));
  const m=new T.Mesh(shape,materials.get(color));m.position.set(x,y,z);parent.add(m);return m;
 }
 function oval(c,x,y,z,w,h,d){
  const o=part(new T.SphereGeometry(1,20,12),c,x,y,z);o.scale.set(w,h,d);return o;
 }
 // Cross sections from the radome to the exhaust, with a flattened belly.
 const verts=[],indices=[],rings=[[-8.5,.04,.055],[-6,.61,.55],[-3.4,.97,.82],[-1,1.39,.96],[2,1.54,.82],[5.9,1.27,.65],[6.25,1.19,.57]];
 rings.forEach(([z,w,h],i)=>{
  for(let j=0;j<12;j++){
   const a=j*TAU/12,b=i*12+j,n=i*12+(j+1)%12;
   verts.push(Math.cos(a)*w,1.64+Math.sin(a)*h,z);
   if(i)indices.push(b-12,n-12,b,n-12,n,b);
  }
 });
 const fuselage=new T.BufferGeometry();
 fuselage.setAttribute('position',new T.Float32BufferAttribute(verts,3));fuselage.setIndex(indices);fuselage.computeVertexNormals();
 part(fuselage,skin);
 oval(trim,0,2.11,-3.02,.78,.68,2.48);
 const canopy=oval(0x316284,0,2.24,-3.06,.695,.7,2.13);
 canopy.material.roughness=.12;
 oval(trim,0,2.28,-2.45,.73,.71,.115);
 const wheel=new T.CylinderGeometry(.31,.31,.23,12);
 for(const [x,z] of [[0,-4.5],[-1.4,1.4],[1.4,1.4]]){
  part(wheel,black,x,.31,z,gear).rotation.z=PI/2;
  part(new T.BoxGeometry(.11,1.14,.15),metal,x,.84,z,gear);
 }
 jet.add(gear);
 function foil(s,points,y,depth,color){
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(s*x,-z)));
  const o=part(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),color,0,y,0);
  o.rotation.x=-PI/2;return o;
 }
 for(const s of [-1,1]){
  const span=stealth?7.9:6.7;
  foil(s,stealth?[[.6,-5.5],[span,2.8],[span,3.6],[3.4,5.2],[.6,4.1]]:[[.65,-4.3],[span,1.8],[span,3.1],[.65,3.95]],1.45,.22,skin);
  foil(s,[[1,3.8],[4.1,6.3],[3.8,7.3],[.83,6.3]],1.61,.13,trim);
  foil(s,[[1.7,2.65],[5.2,2.32],[4.65,3.13],[1.9,3.53]],1.675,.02,trim);
  const fin=new T.Shape([new T.Vector2(2.15,0),new T.Vector2(4.94,stealth?2.4:3.15),new T.Vector2(6.34,stealth?2.4:3.15),new T.Vector2(6.12,0)]);
  const tail=part(new T.ExtrudeGeometry(fin,{depth:.13,bevelEnabled:false}),trim,s*1.35,1.65,0);
  tail.rotation.set(0,-PI/2,-s*(stealth?.62:.32),'ZXY');
  const band=part(new T.BoxGeometry(.17,.26,1.48),accent);
  tail.add(band);band.position.set(5.61,stealth?2.09:2.84,.065);band.rotation.y=PI/2;
  oval(skin,s*.91,1.52,1.96,.81,.76,4.75);
  oval(black,s*1.07,1.46,-2.24,.56,.5,.34);
  const nozzle=part(new T.CylinderGeometry(.57,.69,1.2,16),metal,s*.91,1.52,6.27);
  nozzle.rotation.x=PI/2;
  const ember=part(new T.CircleGeometry(.49,20),black,s*.91,1.52,6.89);
  ember.material=new T.MeshBasicMaterial({color:0xff641f});
  const flame=part(new T.ConeGeometry(.48,1,16,1,true),accent,s*.91,1.52,7.4);
  flame.rotation.x=PI/2;flame.material=new T.MeshBasicMaterial({color:stealth?0x73dcff:0xff9342,transparent:true,opacity:.67,blending:T.NormalBlending,depthWrite:false,side:T.DoubleSide});
  plumes.push({flame,ember});
  const pod=part(new T.CylinderGeometry(.13,.13,2.9,10),0xe0e6ea,s*4,1.22,1.4);pod.rotation.x=PI/2;
  part(new T.BoxGeometry(.56,.08,.5),trim,s*4,1.22,2.6);
  part(new T.ConeGeometry(.13,.6,10),trim,s*4,1.22,-.35).rotation.x=-PI/2;
  const lamp=oval(accent,s*(span-.1),1.58,stealth?3.25:2.64,.105,.11,.37);
  lamp.material=new T.MeshBasicMaterial({color:s>0?0x37ffab:0xff403b});
 }
 jet.userData.update=(t,dt,speed,steer,p)=>{
  gear.visible=!p||p.grounded||p.clearance<12;
  for(const {flame,ember} of plumes){
   const boost=p?.afterburner;
   flame.material.opacity=boost?.7:.37;
   const length=(boost?5.2:1.22)*(.95+.07*Math.sin(47*t));
   flame.visible=speed>10;flame.scale.y=length;flame.position.z=6.89+length/2;
   ember.material.color.setHex(boost?0xfff6cc:speed>10?0xff7930:0x39292c);
  }
 };
 return jet;
}

const airports=[
 {name:'LaGuardia Airport',code:'LGA',x:4389,z:-3774,dir:-1},
 {name:'Newark Liberty Airport',code:'EWR',x:-4543,z:2346,dir:1},
 {name:'Westchester County Airport',code:'HPN',x:2387,z:-10608,dir:1},
 {name:'John F. Kennedy International Airport',code:'JFK',x:8547,z:2754,dir:-1}
];
// Keep the restricted stands away from the terminal, runway and paid pickup.
function apronCenter(a){
 return {x:a.x-460*a.dir,z:a.z+124*a.dir};
}
function apronStands(a){
 const center=apronCenter(a),small=a.code==='LGA'||a.code==='HPN';
 return [small?0:1,small?3:4].map((jetSize,i)=>({
  x:center.x+(i? -43:43)*a.dir,z:center.z+(i?-13:9)*a.dir,
  id:a.code+i,airport:a,jetSize,w:jetSize===1?23:14,d:jetSize===1?21:12
 }));
}
function airportStands(scene,p){
 const stands=[];
 if(!realNY)for(const airport of airports)for(const bay of apronStands(airport)){
  const model=planeTypes[bay.jetSize].make();
  model.position.set(bay.x,.05,bay.z);model.rotation.y=-airport.dir*PI/2;
  model.visible=false;scene.add(model);
  const radius=bay.jetSize===1?9:7;
  const ring=new T.Mesh(new T.RingGeometry(radius-.18,radius,48),new T.MeshBasicMaterial({color:0xffbc42,side:T.DoubleSide}));
  ring.rotation.x=-PI/2;ring.position.set(bay.x,.095,bay.z);scene.add(ring);
  stands.push({...bay,model,ring,radius});
 }
 function update(t){
  p.restricted=false;p.apronHint='';p.apronLift=0;
  let nearest=Infinity;
  for(const bay of stands){
   const d=Math.hypot(bay.x-p.x,bay.z-p.z);
   if(p.plane?.stolen===bay.id)bay.vacant=true;
   else if(d>240)bay.vacant=false;
   bay.model.visible=!bay.vacant&&d<1650;
   bay.ring.visible=bay.model.visible&&p.mode===0&&d<110;
   if(!bay.model.visible||p.mode!==0||p.workName||p.roofWalk||p.y>3||d>85)continue;
   if(d>=nearest)continue;
   nearest=d;
   p.apronLift=1-T.MathUtils.smoothstep(d,7,17);
   p.restricted=Math.abs(bay.x-p.x)<bay.w&&Math.abs(bay.z-p.z)<bay.d;
   if(d>=bay.radius)p.apronHint=planeTypes[bay.jetSize].name+' · '+Math.round(d)+' m · Walk to the gold ring';
  }
 }
 function nearby(){
  return stands.find(b=>b.model.visible&&p.mode===0&&p.grounded&&p.y<2&&Math.hypot(p.x-b.x,p.z-b.z)<b.radius);
 }
 function blocks(x,z,r){
  for(const b of stands){
   if(!b.model.visible)continue;
   const dx=Math.abs(x-b.x),dz=Math.abs(z-b.z);
   if(dx>b.w+3||dz>b.d+3)continue;
   const big=b.jetSize===1;
   if(dx<(big?19:7)+r&&dz<(big?2.1:1.3)+r)return true;
   if(!big&&dx<1.42+r&&dz<5.65+r)return true;
  }
  return false;
 }
 return {update,nearby,blocks,stands};
}
function airfield(x,z){
 return airports.find(a=>Math.abs(x-a.x)<=1155&&Math.abs(z-a.z)<=306);
}
function buildAirport({M,collider},a){
 const {x,z,dir}=a;
 const apron=z+dir*124;
 M.box(x,-5,z,2310,5,612,0x717e56);
 M.flat(x,.025,z,2200,60,0x404449);
 M.flat(x,.022,apron,2240,64,0x878988);
 for(let u=-1020;u<=1020;u+=60){
  M.flat(x+u,.055,z,31,1.5,0xf6f3de);
  for(const s of [-1,1])M.box(x+u,.04,z+s*29,.9,.26,.9,0xfff4cb,-6);
 }
 for(const s of [-1,1]){
  M.flat(x,.05,z+s*27,2200,.6,0xffffff);
  for(let k=-5;k<=5;k++)M.flat(x+s*1062,.06,z+k*4,34,2.3,0xffffff);
  M.flat(x+s*993,.035,z+dir*70,38,123,0x686b6d);
 }
 for(const b of apronStands(a)){
  const {w,d}=b;
  for(const s of [-1,1]){
   M.flat(b.x+s*w,.064,b.z,.35,d*2,0xe5683c);
   M.flat(b.x,.064,b.z+s*d,2*w,.35,0xe5683c);
   for(let k=0;k<4;k++)M.flat(b.x+s*(w-1-k*1.2),.067,b.z-d+1,.6,1.7,0xffbf43);
  }
 }
 const terminal=z+dir*224;
 M.box(x,0,terminal,515,19,75,0xbcd4de,3);
 M.box(x,19,terminal,526,2,82,0xdfe3e6);
 collider(x,terminal,515,75,21);
 for(let u=-225;u<=225;u+=50){
  M.box(x+u,4,terminal-dir*52,7,5,31,0xb9c2c5);
  M.box(x+u,0,terminal-dir*65,7,9,8,0x777f88);
  collider(x+u,terminal-dir*52,7,32,9);
 }
 M.tube(x+340,0,terminal,8,48,6,0xd3d1c9,12);
 M.tube(x+340,48,terminal,10,9,15,0x516874,12);
 M.tube(x+340,57,terminal,16,2,16,0xf0f0ec,12);
 collider(x+340,terminal,26,26,59);
}
function makePlane(){
 const model=new T.Group();
 function part(geo,color,x,y,z){
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.53}));
  mesh.position.set(x,y,z);model.add(mesh);return mesh;
 }
 function oval(x,y,z,w,h,d,color){
  const o=part(new T.SphereGeometry(1,24,12),color,x,y,z);o.scale.set(w,h,d);return o;
 }
 const white=0xf3f4ef,blue=0x154c83;
 oval(0,1.48,0,1.07,1.04,5.95,white);
 oval(0,1.97,-2.1,.94,.76,1.95,0x233e51);
 oval(0,1.32,-.3,1.1,.27,5.6,blue);
 for(const side of [-1,1]){
  const wing=part(new T.BoxGeometry(7.6,.19,1.95),white,side*3.75,1.34,.25);
  wing.rotation.y=-side*.17;wing.rotation.z=side*.065;
  oval(side*7.4,1.59,.88,.33,.21,1,0xdf482c);
  oval(side*2.47,1.28,-.72,.49,.51,1.52,blue);
  const prop=part(new T.BoxGeometry(.1,2.48,.09),0x252b32,side*2.47,1.28,-2.2);
  prop.name='prop';
  oval(side*1.43,.31,.52,.19,.32,.32,0x25272a);
  part(new T.BoxGeometry(.13,1,.14),blue,side*1.43,.81,.52);
  oval(side*.93,1.85,.57,.14,.31,.47,0x294558);
 }
 oval(0,.33,-3,.18,.32,.32,0x25272a);
 part(new T.BoxGeometry(.14,1,.15),blue,0,.85,-3);
 oval(0,1.66,4.55,2.95,.14,.89,white);
 oval(0,2.35,4.63,.18,1.6,.99,blue).rotation.x=.34;
 model.userData.update=(t,dt,speed)=>{for(const mesh of model.children)if(mesh.name==='prop')mesh.rotation.z+=dt*(5+speed*1.5)};
 return model;
}
function makeAirliner(color,jumbo=false){
 const jet=new T.Group();
 const white=0xf1f3f5;
 function piece(geometry,tint,x,y,z){
  const part=new T.Mesh(geometry,new T.MeshStandardMaterial({color:tint,roughness:.48}));
  part.position.set(x,y,z);
  jet.add(part);
  return part;
 }
 function oval(x,y,z,w,h,d,tint){
  const part=piece(new T.SphereGeometry(1,20,12),tint,x,y,z);
  part.scale.set(w,h,d);
 }
 function slab(x,y,z,w,h,d,tint){
  return piece(new T.BoxGeometry(w,h,d),tint,x,y,z);
 }
 oval(0,3.6,0,2.24,2.25,20,white);
 oval(0,4.1,-16,1.23,.62,2.95,0x263e56);
 oval(0,2.86,0,2.19,1.32,19.4,color);
 for(const s of [-1,1]){
  slab(s*9,3,1,18,.52,3.9,0xc4cbd1).rotation.y=-s*.38;
  slab(s*17.35,3.94,4.3,.23,2,1.85,color).rotation.z=-s*.23;
  slab(s*4.3,4.25,15.3,9,.35,2.3,white).rotation.y=-s*.35;
  oval(s*6.2,1.91,-2.6,1.24,1.24,2.65,color);
  oval(s*6.2,1.91,-4.76,1,1,.32,0x27313c);
  for(let i=-12;i<=12;i++){
   const x=2.24*Math.sqrt(1-(i/20)**2-.06);
   oval(s*x,4.14,i,.075,.23,.17,0x243547);
  }
 }
 slab(0,7,15.4,.42,8,4.6,color).rotation.x=.42;
 const gear=new T.Group();
 for(const [x,z] of [[0,-11],[-2,2],[2,2]]){
  const wheel=slab(x,.54,z,.66,1.08,1.4,0x21242a);
  const strut=slab(x,1.46,z,.2,1.9,.2,0x747c83);
  gear.add(wheel,strut);
 }
 if(jumbo){
  jet.scale.setScalar(1.6);
  oval(0,5.05,-7,1.75,1.38,9,white);
  for(const s of [-1,1]){
   oval(s*11.7,1.94,.1,1.1,1.1,2.4,color);
   oval(s*11.7,1.94,-1.92,.86,.86,.31,0x27313c);
   for(let k=-5;k<=5;k++)oval(s*1.45,5.71,k-7,.12,.17,.2,0x243547);
  }
 }
 jet.add(gear);
 jet.userData.update=()=>{gear.visible=jet.position.y<38};
 return jet;
}

function airportFlights(scene){
 const updates=[],traffic=[];
 let now=0;
 // Local boxes follow the banked fuselage, swept wings, engines and tail.
 const jet=[[0,3.6,0,2.2,2.2,14],[0,3.6,-16,1.45,1.44,3.6],[0,4,16,1.3,1.4,3.5],[0,7,15.5,.3,4,2.2]];
 const prop=[[0,1.45,0,1,1,5.5],[0,1.66,4.55,2.95,.2,.89],[0,2.35,4.63,.2,1.6,1]];
 const heliBody=[[0,1.65,-.5,1.35],[0,1.55,-2,1],[0,1.7,1.5,1],[0,2,3,.62],[0,2.25,5,.62],[0,2.4,6.6,.88],[0,3.4,0,.66]];
 const planeBody=[[0,1.5,0,1.1],[0,2.8,4.6,.84]];
 for(let i=-5;i<=5;i++)planeBody.push([0,1.5,i,.99-.012*i*i]);
 for(const side of [-1,1]){
  jet.push([side*6.2,1.91,-2.6,1.24,1.24,2.65],[side*4.3,4.25,15.3,4.3,.32,1.4]);
  prop.push([side*2.47,1.28,-1,.56,.56,1.6]);
  for(let i=0;i<8;i++){
   jet.push([side*(i+.5)*2.2,3,-2+i*.82,1.14,.34,2.05]);
   prop.push([side*(i+.5)*.95,1.34+i*.06,-.35+i*.17,.5,.2,1]);
   planeBody.push([side*(i+.5)*.95,1.34+i*.06,-.35+i*.17,.61]);
  }
  planeBody.push([side*2.47,1.28,-1.4,.83],[side*2,1.66,4.55,.91]);
 }
 for(let ring=1;ring<=4;ring++)for(let i=0;i<ring*7;i++){
  const a=TAU*i/(ring*7);heliBody.push([1.36*ring*Math.cos(a),3.58,1.36*ring*Math.sin(a),.78]);
 }
 const center=new T.Vector3(),delta=new T.Vector3(),sample=new T.Vector3();
 const inverse=new T.Quaternion(),relative=new T.Quaternion(),angles=new T.Euler();
 function contact(p,f){
  for(const flight of traffic){
   const {aircraft,from,boxes}=flight;
   if(!aircraft.visible)continue;
   center.lerpVectors(from,aircraft.position,f);
   delta.set(p.x,p.y,p.z).sub(center);
   if(delta.lengthSq()>32*32)continue;
   inverse.copy(aircraft.quaternion).invert();
   delta.applyQuaternion(inverse);
   relative.setFromEuler(angles.set(p.tilt,-p.yaw,p.roll,'YXZ')).premultiply(inverse);
   for(const [x,y,z,r] of p.plane?planeBody:heliBody){
    sample.set(x,y,z).applyQuaternion(relative).add(delta);
    for(const [u,v,w,a,b,c] of boxes){
     const dx=Math.max(0,Math.abs(sample.x-u)-a),dy=Math.max(0,Math.abs(sample.y-v)-b),dz=Math.max(0,Math.abs(sample.z-w)-c);
     if(dx*dx+dy*dy+dz*dz>r*r)continue;
     aircraft.visible=false;flight.returnAt=now+25;
     return true;
    }
   }
  }
  return false;
 }
 for(const airport of airports){
  const {x,z,dir}=airport;
  // Approach, runway roll, climb, downwind leg and final turn.
  const points=[[-1770,234,0],[-1100,112,0],[-650,26,0],[-450,.12,0],
   [-230,.12,0],[180,.12,0],[380,18,0],[1040,183,0],[1810,326,0],
   [2610,460,240],[3190,535,1200],[2860,610,2300],[1100,635,3180],
   [-800,620,2800],[-1920,510,1720],[-2160,350,540]]
   .map(([u,h,v])=>new T.Vector3(x+dir*u,h,z-dir*v));
  const path=new T.CatmullRomCurve3(points,true);
  path.arcLengthDivisions=1600;
  const target=new T.Vector3();
  for(let i=0;i<4;i++){
   const aircraft=i===3?makePlane():makeAirliner([0x175994,0xbc3d36,0x174d48][i]);
   scene.add(aircraft);
   const flight={aircraft,boxes:i===3?prop:jet,from:new T.Vector3(),returnAt:0};
   traffic.push(flight);
   let previous=0;
   updates.push(t=>{
    const f=(t/225+i/4+.098)%1;
    const pos=path.getPointAt(f),heading=path.getTangentAt(f);
    const next=path.getTangentAt((f+.009)%1);
    pos.y=Math.max(.12,pos.y);
    flight.from.copy(previous===0?pos:aircraft.position);
    aircraft.visible=t>=flight.returnAt;
    aircraft.position.copy(pos);
    aircraft.lookAt(target.copy(pos).sub(heading));
    aircraft.rotateZ(clamp((heading.x*next.z-heading.z*next.x)*3,-.48,.48));
    aircraft.userData.update(t,t-previous,60);
    previous=t;
   });
  }
 }
 function update(t){now=t;for(const move of updates)move(t)}
 const local=new T.Vector3(),rotation=new T.Quaternion();
 function missileHit(v,t,apply){
  for(const flight of traffic){
   const m=flight.aircraft;
   if(!m.visible||v.distanceToSquared(m.position)>25*25)continue;
   local.copy(v).sub(m.position).applyQuaternion(rotation.copy(m.quaternion).invert());
   for(const [x,y,z,w,h,d] of flight.boxes){
    if(Math.abs(local.x-x)>w+.65||Math.abs(local.y-y)>h+.65||Math.abs(local.z-z)>d+.65)continue;
    if(apply){flight.returnAt=t+25;m.visible=false}
    return true;
   }
  }
  return false;
 }
 return {update,contact,missileHit};
}

// Airspeed in metres per second. Allow a little margin before a second crossing.
const machOne=343;
function createSonicBurst(noiseTex){
 const wave=new T.Group(),age={value:0};
 wave.name='Mach vapor';
 // A hollow shell keeps the fuselage visible from the chase camera.
 const shell=new T.CylinderGeometry(1,1,1,72,24,true);
 shell.rotateX(Math.PI/2);
 const mist=new T.ShaderMaterial({
  uniforms:{age,noiseTex},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   uniform float age;
   varying vec3 flow;
   void main(){
    float u=position.z+.5;
    float radius=(1.2+9.4*pow(u,.84))*(.45+.55*smoothstep(0.,.31,age)+.35*age);
    vec3 v=vec3(position.xy*radius,-4.8+10.*u+6.*age*age);
    flow=vec3(position.xy,u);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
   }`,
  fragmentShader:`
   uniform sampler2D noiseTex;
   uniform float age;
   varying vec3 flow;
   void main(){
    float u=flow.z;
    vec2 q=flow.xy*(12.+u*4.)+vec2(8.*u-12.*age,9.*age);
    float wisps=texture2D(noiseTex,q/256.).r*.64+texture2D(noiseTex,q*3.3/256.).g*.36;
    float edge=u+.22*(wisps-.5);
    float cloud=smoothstep(.04,.83,edge)*(1.-smoothstep(.77,1.,edge));
    float fade=smoothstep(0.,.13,age)*(1.-smoothstep(.29,1.,age));
    gl_FragColor=vec4(mix(vec3(.65,.83,1.),vec3(1.),wisps),cloud*fade*(.24+.6*wisps));
   }`
 });
 const cone=new T.Mesh(shell,mist);
 cone.frustumCulled=false;
 const ring=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{age},transparent:true,side:T.DoubleSide,depthWrite:false,
  vertexShader:`varying vec2 coord;
   void main(){
    coord=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform float age;
   varying vec2 coord;
   void main(){
    float d=length(coord);
    float halo=smoothstep(.6,.93,d)*(1.-smoothstep(.93,1.,d));
    float rim=1.-smoothstep(0.,.018,abs(d-.94));
    gl_FragColor=vec4(.87,.96,1.,(.22*halo+.36*rim)*(1.-smoothstep(.05,.68,age)));
   }`
 }));
 wave.add(cone,ring);
 let armed=false,start=-Infinity;
 function reset(){
  armed=false;start=-Infinity;wave.removeFromParent();
 }
 function update(p,active,t){
  if(!p.plane||p.mode!==2||p.grounded||p.crashed||!p.health){
   if(armed||wave.parent)reset();
   return;
  }
  if(p.speed<machOne*(start===-Infinity?1:.96))armed=true;
  if(armed&&p.speed>=machOne){
   start=t;armed=false;active.add(wave);
  }
  if(!wave.parent)return;
  age.value=(t-start)/1.38;
  if(age.value>=1){wave.removeFromParent();return}
  ring.visible=age.value<.68;
  ring.scale.setScalar(2+38*age.value);
  ring.position.z=-4+17*age.value;
 }
 return {reset,update};
}
