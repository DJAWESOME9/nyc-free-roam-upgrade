'use strict';
// Sample each exposed block edge once. Use the same contours for the rendered
// terrain, waterfront collision and both navigation maps.
function buildShore(M,blocks,flush,forest){
 const cells=new Set(),bands=[],index=new Map(),rand=seeded(39003);
 const key=(i,j)=>i*1024+j;
 for(const b of blocks)cells.add(key(b.i,b.j));
 for(const [l,n,r,s] of counties)for(let i=l;i<r;i++)for(let j=n;j<s;j++)cells.add(key(i,j));
 function put(i,j,band){
  const id=key(i,j);if(!index.has(id))index.set(id,[]);
  index.get(id).push(band);
 }
 // The outer headlands have more room to wander than the ferry channels.
 const corners=new Map();
 function registerEnd(x,z,b,n){
  const id=key(x/DX,z/DZ);
  if(!corners.has(id))corners.set(id,[]);
  corners.get(id).push({x,z,b,r:b.edge[n]});
 }
 function draw(i,j,dx,dz){
  const X=i*DX+(dx===1?DX:0),Z=j*DZ+(dz===1?DZ:0),len=dx?DZ:DX;
  if(airfield(X+(dx?0:77),Z+(dx?51:0)))return;
  // Leave ferry berths, bridge landings and the vertical Palisades intact.
  if(X<=-1828&&Z<=-2244&&(Z>-3468||X>-1900&&dx===1)||ferryStops.some(s=>Math.hypot(s.x-X-(dx?0:77),s.z-Z-(dx?51:0))<118))return;
  const beach=dz===1&&Z>=4284&&X>2000;
  const bay=X>=5500&&Z>2900&&Z<4500;
  const urban=!beach&&!bay&&X>-2600&&X<2000&&Z>-4550&&Z<2270;
  const coast=beach?'beach':bay?'marsh':urban?'quay':'bank';
  const dx0=dx||0,dz0=dz||0,steps=dx?8:12,step=len/steps;
  const point=(t,d,h)=>[X+(dx?0:t)+dx0*d,h,Z+(dx?t:0)+dz0*d];
  const band={X,Z,dx,dz,len,step,coast,edge:[],path:[]};
  const high=upland(X,Z)>0;
  const sound=(X>=1500&&Z<=-3672&&!high),outer=(X<=-4200||X>=9900||Z<=-9000||Z>=5200);
  const natural=sound||outer||bay;
  // Keep enough space for the opposite bank, even in narrow inlets.
  let limit=natural?360:92;
  for(let q=1;q<=7;q++)if(cells.has(key(i+dx*q,j+dz*q))){
   limit=Math.min(limit,(q-1)*(dx?DX:DZ)*.41);break;
  }
  if(high)limit=Math.min(limit,148);
  if(dx<0)limit=Math.min(limit,X+6795);
  if(dx>0)limit=Math.min(limit,10795-X);
  if(dz<0)limit=Math.min(limit,Z+11715);
  if(dz>0)limit=Math.min(limit,6525-Z);
  const f=beach?12:urban?1.1:5;
  let prev;
  for(let n=0;n<=steps;n++){
   const t=n*step,[x,,z]=point(t,0,0),u=x+.77*z;
   const wave=.47*Math.sin(u*.021)+.34*Math.sin(u*.009+2.14)+.19*Math.sin(u*.064);
   let width=beach?69+29*wave:bay?45+21*wave:urban?25+4*wave:35+12*wave;
   if(natural&&!beach){
    const lobe=.48+.23*Math.sin(u*.0062)+.19*Math.sin(u*.0131+2)+.10*Math.cos(u*.0018);
    width+=lobe*(outer||sound?290:126)+wave*19;
   }
   if(airfield(x+dx*width,z+dz*width)||tunnelAt(x,z))width=19;
   width=clamp(width,19,limit);
   const pts=[point(t,11,.037),point(t,19,.058),point(t,width,.069),point(t,width+f,-3.11-upland(x+dx*(width+f),z+dz*(width+f))),point(t,width+f+9,-3.49)];
   if(prev){
    const face=(a,b,c,s=-1)=>M.quad(prev[a],pts[a],pts[b],prev[b],c,s,1,1,[0,1,0]);
    face(0,1,beach?0xbe965f:0x909085,beach?-51:-3);
    face(1,2,beach?0xd5b275:urban?0xaaa697:bay?0x61744a:0x54744d,beach?-51:urban?-3:-5);
    face(2,3,beach?0xb19362:urban?0x665e53:0x595950,beach?-51:-4);
    if(natural&&!beach&&width>62&&n<steps&&rand()>.45){
     const [tx,,tz]=point(t,31+rand()*(width-40),0);
     if(!airfield(tx,tz)){
      const h=bay?1.4+rand()*2.3:5+rand()*11;
      M.box(tx,.06,tz,.32,h*.63,.32,0x695246);
      M.tube(tx,h*.31,tz,h*.25,h*.43,h*.33,0x426039,6);
      M.tube(tx,h*.74,tz,h*.33,h*.34,.08,0x4f723f,6);
      if(!bay)forest.push([tx,tz,h]);
     }
    }
    if(!urban&&!high&&n%2===0){
     const [a,,b]=point(t,width+f*.68,0);
     if(!beach){
      for(let j=0;j<5;j++){
       const r=.64+rand()*2.1;
       M.tube(a+(rand()-.5)*7,-3.5,b+(rand()-.5)*7,r,1.4+rand()*2.35,r*.62,[0x786e65,0x696657,0x817a6c][j%3],5,-4);
      }
     }
    }
    if(beach){
     const foam=(s,h)=>point(s,band.edge[n-1]+f-.64,h);
     M.quad(foam(t-step,-2.94),point(t,width+f-.64,-2.94),point(t,width+f+2.7,-2.94),point(t-step,band.edge[n-1]+f+2.7,-2.94),0xbcdad3,-52,1,1,[0,1,0]);
    }
   }
   band.edge.push(width);band.path.push([pts[2][0],pts[2][2]]);prev=pts;
  }
  if(beach){
   M.flat(X+77,.094,Z+22,154,4.8,0xa78561);
   for(let q=0;q<4;q++)M.flat(X+77,.1,Z+20+q*1.3,154,.053,0x644c38);
   for(let n=0;n<8;n++){
    const u=X+11+n*17,v=Z+28+rand()*10,c=[0xa72e3d,0xf3c252,0x19758d,0xe9edda][n%4];
    M.flat(u+1.3,.13,v,1.35,2.41,c);M.box(u,.1,v,.085,2,.085,0x916b49);
    M.tube(u,2,v,1.76,.68,.1,c,10);M.tube(u,1.95,v,1.8,.09,1.8,0xf1e7cc,10);
   }
   if(i%3===1){
    for(const s of [-1,1])for(const m of [-1,1])M.box(X+75+s*1.65,.08,Z+29+1.5*m,.17,3.4,.17,0xf2ebde);
    M.box(X+75,2.65,Z+29,4.8,.36,4.2,0xf3e7ce);M.box(X+75,3,Z+29,3.55,1.6,3.36,0x5dabad);
    M.box(X+75,4.6,Z+29,3.67,1.3,3.41,0x3b5967);M.box(X+75,5.9,Z+29,4.4,.3,4,0xf0dec5);
    for(let n=0;n<8;n++)M.box(X+78+n*.33,2.62-n*.33,Z+29,.36,.15,1.48,0xe7d5b9);
   }
  }
  bands.push(band);put(i,j,band);
  for(let q=1;q<=Math.ceil(Math.max(...band.edge)/(dx?DX:DZ));q++)put(i+dx*q,j+dz*q,band);
  registerEnd(X,Z,band,0);
  registerEnd(X+(dz?len:0),Z+(dx?len:0),band,steps);
  if(M.v.length>380000)flush();
 }
 for(const id of cells){
  const i=Math.round(id/1024),j=id-i*1024;
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]])if(!cells.has(key(i+dx,j+dz)))draw(i,j,dx,dz);
 }
 // Round convex corners with the same polygon for the terrain and map.
 for(const ends of corners.values()){
  if(ends.length!==2||ends[0].b.dx===ends[1].b.dx||ends[0].b.dz===ends[1].b.dz)continue;
  const [e,f]=ends[0].b.dx?ends:[ends[1],ends[0]];
  const {x:X,z:Z}=e,dx=e.b.dx,dz=f.b.dz;
  const i=X/DX-(dx>0?1:0),j=Z/DZ-(dz>0?1:0);
  if(!cells.has(key(i,j))||cells.has(key(i+dx,j+dz)))continue;
  const coast=f.b.coast==='beach'?'beach':e.b.coast;
  const arc={X,Z,dx,dz,len:0,coast,path:[],corner:true,rx:e.r,rz:f.r};
  const material=coast==='beach'?[0xd5b275,-51]:coast==='quay'?[0xaaa697,-3]:[0x54744d,-5];
  let prev;
  for(let n=0;n<=12;n++){
   const a=n*PI/24,u=dx*Math.cos(a),v=dz*Math.sin(a);
   const width=mix(e.b.coast==='quay'?1.1:5,f.b.coast==='beach'?12:f.b.coast==='quay'?1.1:5,n/12);
   const x=X+u*e.r,z=Z+v*f.r,b=x+u*width,c=z+v*width;
   const top=[x,.069,z],base=[b,-3.11-upland(b,c),c];
   if(prev){
    M.quad([X,.065,Z],prev.top,top,top,...material,1,1,[0,1,0]);
    M.quad(prev.top,top,base,prev.base,0x746b57,-4);
   }
   arc.path.push([x,z]);prev={top,base};
  }
  bands.push(arc);
  const radius=Math.max(e.r,f.r);
  for(let a=1;a<=Math.ceil(radius/DX);a++)for(let b=1;b<=Math.ceil(radius/DZ);b++)put(i+a*dx,j+b*dz,arc);
 }
 flush();
 function at(x,z){
  const rows=index.get(key(Math.floor(x/DX),Math.floor(z/DZ)));if(!rows)return;
  for(const b of rows){
   if(b.corner){
    const u=(x-b.X)*b.dx,v=(z-b.Z)*b.dz;
    if(u<0||v<0)continue;
    const n=Math.min(11,Math.floor(Math.atan2(v/b.rz,u/b.rx)*24/PI));
    const [x1,z1]=b.path[n],[x2,z2]=b.path[n+1];
    if(((x2-x1)*(z-z1)-(z2-z1)*(x-x1))*b.dx*b.dz>=0)return b;
    continue;
   }
   const d=(x-b.X)*b.dx+(z-b.Z)*b.dz,t=b.dx?z-b.Z:x-b.X;
   if(d<11||t<0||t>b.len)continue;
   const u=t/b.step,i=Math.min(b.edge.length-2,Math.floor(u));
   if(d<=mix(b.edge[i],b.edge[i+1],u-i))return b;
  }
 }
 return {bands,at};
}

// Soft directional shadows in outlying areas beyond the downtown depth map.
// This map is sampled only at street level, never on roofs or bridge decks.
function groundShade(colliders,trees,forest){
 const size=3072,scale=size/19200;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const c=canvas.getContext('2d',{alpha:false});
 c.fillStyle='#fff';c.fillRect(0,0,size,size);c.scale(scale,scale);c.translate(7200,12000);
 for(const b of colliders){
  if(!b.publicLot||b.w<2||b.d<2)continue;
  const x=b.x-b.w,X=b.x+b.w,z=b.z-b.d,Z=b.z+b.d;
  const h=clamp(b.h-upland(b.x,b.z),2,86),u=.56*h,v=-.31*h;
  c.fillStyle='#b7b7b7';c.fillRect(x-1.7,z-1.7,X-x+3.4,Z-z+3.4);
  c.fillStyle='#626262';c.beginPath();c.moveTo(x,z);c.lineTo(X,z);c.lineTo(X+u,z+v);c.lineTo(X+u,Z+v);c.lineTo(x+u,Z+v);c.lineTo(x,Z);c.fill();
 }
 c.fillStyle='#6c6c6c';
 for(const set of [trees,forest])for(const [x,z,h] of set){
  c.beginPath();c.ellipse(x+h*.26,z+h*.17,h*.41,h*.32,.4,0,TAU);c.fill();
 }
 const map=new T.CanvasTexture(canvas);map.flipY=false;map.generateMipmaps=true;return map;
}

// Reuse small meshes for the visible few blocks. The same lots keep their
// positions and colours on subsequent visits, including after a repair.
function cityDetails(scene,city){
 const tiles=new Map(),grid=(a,b)=>a*1024+b,stuff=[],green=[];
 const iron=0x363938,steel=0x8a959a,ivory=0xe1dbca,tan=0xa88861,brick=0x934b35;
 const colors=[0x236058,0x964032,0x283b53,0x7f4141,0x76552c,0x485743];
 const cars=[0xe9e7e0,0x46545e,0x23455e,0xbdc4c6,0x943127,0x24282d];
 function add(x,z,o){
  const k=grid(Math.floor(x/128),Math.floor(z/128));
  if(!tiles.has(k))tiles.set(k,[]);
  tiles.get(k).push(o);
 }
 const rnd=seeded(56411);
 for(const b of city.colliders){
  if(!b.publicLot||b.centerName||b.w<4||b.d<4)continue;
  const {x,z}=b,ground=upland(x,z),h=b.h-ground;
  if(h<5||h>148&&!b.detailRoof)continue;
  const residence=b.residence;
  const seed=Math.floor(rnd()*32767);
  add(x,z,{x,z,b,ground,seed,original:b.h});
  if(realNY||!residence||residence.dense)continue;
  const Z=residence.groundZ-30,side=x-b.w*.7;
  if(seed%3!==0&&!city.highway(side,Z,Infinity,5)){
   const h=6+seed%7;
   green.push([side,Z,h]);stuff.push({x:side,z:Z,w:.18,d:.18,h:ground+h*.7,base:ground-.05});
  }
  if(seed%4===0||city.highway(x+4,Z,Infinity,3))continue;
  const v=Z+(seed%3)-1;
  stuff.push({x:x+4,z:v,w:.96,d:2.17,h:ground+1.6,base:ground+.08});
  add(x+4,v,{x:x+4,z:v,ground,seed,car:true});
 }
 // Put street furniture on sidewalks, away from intersections, doorways,
 // pedestrian crossings, jump ramps, train platforms and elevated decks.
 if(!realNY){
  const spans=new Set();
  for(const b of city.colliders){
   if(!b.publicLot||b.centerName||b.residence&&!b.residence.dense||b.h-upland(b.x,b.z)<8)continue;
   const i=Math.floor(b.x/154),j=Math.floor(b.z/102),id=grid(i,j);
   if(spans.has(id))continue;
   spans.add(id);
   if(parkLots.has(i+','+j)||airfield(i*154+77,j*102+51)||i>=-2&&i<=1&&j>=-34&&j<-21)continue;
   const center=i*154+77,z0=j*102+51;
   if(b.d>32||b.w>47)continue;
   for(const s of [-1,1]){
    const rot=s>0?0:PI;
    if(!city.segments.get('x'+(j+(s>0?1:0)))?.has(i))continue;
    const v=z0+s*36.8;
    for(const offset of [-45,-13,23,49]){
     const x=center+offset;
     if(city.obstacle(x,v,3.35)>0||city.highway(x,v,Infinity,5)||tunnelAt(x,v))continue;
     const seed=Math.floor(rnd()*65535);
     if(seed%7===0)continue;
     if(offset===-13||offset===49){
      if(seed%3===1)continue;
      const h=6+seed%5;
      green.push([x,v,h]);
      stuff.push({x,z:v,w:.17,d:.17,h:upland(x,v)+h*.75,base:upland(x,v)});
      continue;
     }
     const type=seed%10;
     if(!b.mainStreet&&type>=4)continue;
     const ground=upland(x,v)+(northLand(x,v)?.14:.2);
     add(x,v,{x,z:v,ground,seed,rot,street:true,type});
     stuff.push({x,z:v,w:type===0?2.5:1.37,d:type===0?.86:.57,h:ground+(type<2?2.96:1.02),base:ground});
    }
   }
  }
 }
 city.fittings=stuff;
 function pool(geo,n,mat=new T.MeshStandardMaterial({roughness:.78,metalness:.04,envMapIntensity:.28})){
  const o=new T.InstancedMesh(geo,mat,n);o.frustumCulled=false;o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(o);return o;
 }
 const boxes=pool(new T.BoxGeometry(),24500),pillars=pool(new T.CylinderGeometry(1,1,1,10),4200),
  hats=pool(new T.ConeGeometry(1,1,10),820),tops=pool(new T.IcosahedronGeometry(1,0),12500),
  lights=pool(new T.BoxGeometry(),2100,new T.MeshBasicMaterial());
 const batches=[boxes,pillars,hats,tops,lights],o=new T.Object3D(),color=new T.Color();
 function put(m,x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
  if(m.count>=m.instanceMatrix.count)return;
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz,'YXZ');o.updateMatrix();
  m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count++,color.setHex(c));
 }
 function box(x,y,z,w,h,d,c,rz=0,rx=0){put(boxes,x,y+h/2,z,w,h,d,c,rx,0,rz)}
 function tube(x,y,z,r,h,c){put(pillars,x,y+h/2,z,r,h,r,c)}
 function vegetation(x,z,h,g,i){
  const tint=[0x285238,0x3a6239,0x447239,0x304d31,0x577640,0x465f30];
  tube(x,g,z,.205,h*.68,0x5b4635);
  for(let j=0;j<5;j++){
   const a=i+j*2.4,r=j===4?0:.175*h;
   put(tops,x+r*Math.cos(a),g+h*(.62+j*.056),z+r*Math.sin(a),h*.283,h*.314,h*.245,tint[(i+j%2)%6],a*.12,a,.12*j);
  }
 }
 // Forest trees already have complete models in the baked map.
 for(const [x,z,h] of green)add(x,z,{x,z,h,tree:true,seed:Math.floor(rnd()*255),ground:upland(x,z)});
 city.extraTrees=green;
 function furniture(a){
  const {x,z,seed,ground:y,type}=a,s=a.rot===0?1:-1,c=colors[seed%6];
  if(type===0){
   box(x,y,z-.68*s,4.84,2.54,.15,0x537383);
   for(const q of [-1,0,1])box(x+q*2.42,y,z-.65*s,.12,2.87,.14,steel);
   box(x,y+2.68,z,5.31,.22,2.13,iron);
   box(x,y+.49,z,3.6,.13,.63,steel);
   for(const q of [-1,1])box(x+q*1.6,y,z,.13,.5,.46,iron);
   box(x-1.61,y+.6,z-.5*s,1.28,1.91,.16,0xf1dfba);
   for(let j=0;j<5;j++)box(x-1.58,y+.8+j*.31,z-.386*s,1.02,.08,.075,colors[j]);
   put(lights,x,y+2.69,z+.94*s,4.9,.066,.02,0xffe7af);
  }else if(type===1){
   box(x,y+.18,z,2.65,1.1,1.14,steel);
   box(x,y+1.26,z,2.78,.1,1.26,ivory);
   for(const q of [-1,1]){
    box(x+q,y+1.35,z,.055,1.34,.055,iron);
    put(pillars,x+q,y+.33,z+s*.54,.33,.14,.33,iron,PI/2);
   }
   for(let j=-5;j<=5;j++)box(x+j*.28,y+2.61,z,.28,.27,1.98,j%2?0xecbe41:0xb83c21);
   for(let j=0;j<6;j++)tube(x-.82+j*.29,y+1.36,z,.099,.27,j%2?brick:0xd8a432);
  }else if(type<5){
   for(const q of [-1,1])box(x+q,y,z,.12,.56,.56,iron);
   for(let i=-1;i<2;i++)box(x,y+.51,z+i*.22,2.77,.1,.19,tan);
   for(let i=0;i<3;i++)box(x,y+.7+i*.19,z-s*.31,2.77,.15,.085,tan);
   if(type===4){
    box(x+1.98,y,z,.68,1.13,.73,0x24476c);box(x+1.98,y+.78,z+s*.38,.5,.18,.09,iron);
   }
  }else{
   box(x,y,z,2.68,.52,1.15,0x847b71);
   for(let j=-2;j<=2;j++){
    put(tops,x+j*.48,y+.71,z,.51,.44,.49,0x446532);
    put(tops,x+j*.46,y+.91,z+.21*s,.18,.17,.13,j%2?0xd88c72:0xffca5c);
   }
  }
 }
 function parked({x,z,ground,seed}){
  const y=ground+.18,c=cars[seed%6];
  box(x,y+.28,z,1.94,.66,4.36,c);
  box(x,y+.91,z+.25,1.75,.68,2.46,0x203548);
  box(x,y+1.55,z+.31,1.73,.104,2.35,c);
  for(const s of [-1,1]){
   box(x+s*.89,y+.9,z+.27,.065,.68,.155,iron);
   box(x+s*.59,y+.59,z-2.19,.53,.18,.043,0xf0ead8);
   box(x+s*.62,y+.59,z+2.19,.45,.17,.043,0xc52225);
   for(const q of [-1,1])put(pillars,x+s*.94,y+.33,z+q*1.38,.345,.18,.345,0x202327,0,0,PI/2);
  }
 }
 function block(a,near){
  const {b,x,z,seed,ground:g}=a;
  if(b.h<a.original-.4)return;
  const H=b.h,T=H-g,w=b.w,d=b.d,res=b.residence,front=z-d,paint=colors[seed%6];
  if(res&&!res.dense){
   const y=g+res.h;
   box(x+w*.46,y+.14,z+3,1.32,3.8,1.28,brick);
   box(x+w*.46,y+3.85,z+3,1.53,.28,1.55,ivory);
   box(x-3,g+3.05,front-1.66,5,.31,3.36,paint);
   if(!near)return;
   for(const side of [-1,1]){
    box(x-3+side*2.18,g+.15,front-3,.19,2.94,.19,ivory);
    box(x+side*(w-.22),g+.15,z,.24,res.h,.31,ivory);
    box(x+side*w,y,z,.44,.32,2*d+.8,ivory);
    for(let j=0;j<4;j++)box(x-3+side*1.44,g+.17+j*.165,front-3.12+j*.37,.17,.18,.44,ivory);
   }
   for(let i=0;i<4;i++)box(x+4,g+.5+i*.65,front-.4,4.99,.055,.05,0x73797d);
   box(x-3,g+.15,front-1.29,4.69,.23,2.5,0x9d9287);
   if(w>8)box(x-w+1,g+.17,front-1,2.4,.84,1.4,0x4a653e);
   if(seed%4!==0){
    const v=res.groundZ+33;
    box(x,g+.14,v,w*1.75,1.22,.39,seed%2?0x6d5945:0x435a32);
    for(let j=-3;j<=3;j++)box(x+w*j*.282,g+.11,v,.14,1.44,.51,0x645342);
   }
   return;
  }
  // Four-sided trims stay above entrance height. Use the roof slab height,
  // which can sit several metres below the rooftop machinery collider.
  if(near&&w>=5&&d>=5&&T>10&&w<=32&&d<=32){
   const roof=b.setback||b.detailRoof||H;
   const high=roof-g>63;
   const trim=high?[0xabbabe,0x566774,0x958575][seed%3]:[0xb8a58c,0x77564a,0xe1cdb0,0x665148][seed%4];
   function belt(y,h,depth,c){
    for(const side of [-1,1]){
     box(x,y,z+side*d,2*w+depth,h,depth,c);
     box(x+side*w,y,z,depth,h,2*d,c);
    }
   }
   belt(g+4.92,.24,.56,trim);
   belt(roof-.48,.42,.76,trim);
   belt(roof-.67,.18,.48,iron);
   if(high||seed%3===0){
    const count=high?4:2;
    for(const side of [-1,1])for(let n=0;n<=count;n++){
     const u=(2*n/count-1)*.96;
     box(x+w*u,g+5.15,z+d*side,.27,roof-g-5.7,.49,trim);
     box(x+w*side,g+5.15,z+d*u,.49,roof-g-5.7,.27,trim);
    }
   }else if(seed%3===1){
    for(let j=-3;j<=3;j++)for(const side of [-1,1]){
     box(x+j*w*.29,roof-1.07,z+d*side,.36,.43,.69,trim);
     box(x+w*side,roof-1.07,z+j*d*.29,.69,.43,.36,trim);
    }
   }
  }
  // Stream Manhattan rooftop equipment and fire escapes only once, in blocks.js.
  if(b.detailRoof||w>30||d>32||T>115)return;
  if(seed%3!==2){
   const u=x-w*.44,v=z+d*.37;
   box(u,H+.06,v,Math.min(5,w*.77),1.04,3.15,steel);
   if(near){
    for(const s of [-1,1])tube(u+s*.88,H+1.08,v,.62,.17,iron);
    box(u,H+.26,z,1.05,.52,d*.81,0x929293);
   }
  }
  if(T>16&&T<75&&w>8&&d>8&&seed%5===1){
   const u=x+w*.45,v=z-d*.38;
   for(const s of [-1,1])for(const q of [-1,1])box(u+s*1.32,H,v+q*1.32,.21,2.75,.21,iron);
   tube(u,H+2.56,v,2.26,4,0x7b543f);
   for(let n=0;n<4;n++)tube(u,H+2.73+n*1.15,v,2.32,.13,iron);
   put(hats,u,H+7.4,v,2.64,1.76,2.64,0x40474a);
  }
  if(!near)return;
  if(b.mainStreet){
   for(const t of [-1,1]){
    const face=z+t*(d+1.44);
    box(x,g+3.63,face,2*w-.92,.24,2.75,paint,0,t*.19);
    for(let i=-5;i<=5;i++)box(x+i*(2*w-1)/11,g+3.03,face+t*1.33,(2*w-1)/11,.47,.12,i%2?paint:ivory);
    for(let j=-2;j<=2;j++)put(lights,x+j*3,g+3.29,face,.55,.06,.26,0xffdb89);
   }
  }
  if(T>10&&T<49&&w>6&&d>6&&seed%3!==1){
   // Fire escapes are mounted above the lobby, entirely on the building side.
   const t=seed%2?1:-1,X=x+w*.35,Z=z+t*(d+.74);
   const edge=Math.abs(z+t*d-Math.round((z+t*d)/102)*102);
   if(!realNY&&edge<12.45)return;
   for(let n=0;n<Math.min(9,Math.floor((T-5)/3.38));n++){
    const h=g+4.58+n*3.38;
    box(X,h,Z,4.66,.135,1.48,iron);
    box(X,h+1.13,Z+t*.69,4.67,.082,.094,iron);
    for(let j=-3;j<=3;j++)box(X+j*.75,h,Z+t*.69,.063,1.17,.085,iron);
    if(n)for(const q of [-1,1])box(X,h-3.79,Z+q*.42,.1,4.34,.08,iron,n%2?.64:-.64);
   }
  }
  if(res||b.mainStreet)for(const s of [-1,1])box(x,H-.26,z+s*d,2*w+.14,.33,.58,ivory);
 }
 let lastX=1e8,lastZ=1e8,lastY=1e8,lastQuality='',lastT=-1;
 return function(x,z,y,t,quality){
  const altitude=y-upland(x,z);
  const radius=quality==='low'?215:quality==='medium'?348:Math.max(470,Math.min(730,altitude*2.55));
  if(lastQuality===quality&&Math.hypot(lastX-x,lastZ-z,lastY-y)<17&&t-lastT<1.25)return;
  lastQuality=quality;lastX=x;lastZ=z;lastY=y;lastT=t;
  // Bound geometry beyond the atmospheric haze, keeping the distant skyline.
  const far=realNY?({low:2050,medium:2750,high:3650}[quality]+Math.min(4700,Math.max(0,altitude-18)*11)):
   Math.min({low:3750,medium:5400,high:7150}[quality],{low:1950,medium:2650,high:3600}[quality]+Math.max(0,altitude-16)*12);
  for(const mesh of city.chunks||[]){
   const {center,radius}=mesh.geometry.boundingSphere;
   mesh.visible=(center.x-x)**2+(center.z-z)**2<(radius+far)**2;
  }
  for(const b of batches)b.count=0;
  const layers=[[],[],[]];
  for(let i=Math.floor((x-radius)/128);i<=Math.floor((x+radius)/128);i++)for(let j=Math.floor((z-radius)/128);j<=Math.floor((z+radius)/128);j++){
   const list=tiles.get(grid(i,j));if(!list)continue;
   for(const a of list){
    const dist=(a.x-x)**2+(a.z-z)**2;
    if(dist<radius*radius)layers[dist<170**2?0:dist<300**2?1:2].push(a);
   }
  }
  for(let j=0;j<3;j++)for(const a of layers[j]){
   if(a.tree)vegetation(a.x,a.z,a.h,a.ground,a.seed);
   else if(a.street){if(j<2)furniture(a)}
   else if(a.car){if(j<2)parked(a)}
   else block(a,j===0||j===1&&quality!=='low');
  }
  for(const b of batches){
   b.visible=b.count>0;
   if(!b.visible)continue;
   for(const attribute of [b.instanceMatrix,b.instanceColor]){
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0,b.count*attribute.itemSize);
    attribute.needsUpdate=true;
   }
  }
 };
}
