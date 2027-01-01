'use strict';
// Geographic streets are a separate world so regional scenery never obstructs a real block.
// The regional map is too big for a phone browser tab, so phones open Manhattan unless ?regional=1.
const pageQuery=new URLSearchParams(location.search);
const realNY=pageQuery.has('manhattan')||!pageQuery.has('regional')&&typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
const streetName=s=>s.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
function roadKey(q){
 return q.toUpperCase().replace(/\b(EAST|WEST|NORTH|SOUTH)\b/g,s=>s[0]).replace(/(\d+)(ST|ND|RD|TH)\b/g,'$1')
  .replace(/\bSTREET\b/g,'ST').replace(/\bAVENUE\b/g,'AVE').replace(/\bAV\b/g,'AVE')
  .replace(/\b(FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH|EIGHTH|NINTH|TENTH|ELEVENTH|TWELFTH)\b/g,s=>1+'FIRST SECOND THIRD FOURTH FIFTH SIXTH SEVENTH EIGHTH NINTH TENTH ELEVENTH TWELFTH'.split(' ').indexOf(s))
  .replace(/[^A-Z0-9]/g,'');
}
// Static building footprints provide contact shade and warm shop light without
// allocating a light per window. Each texel covers six metres on the street.
function manhattanGroundMap(buildings){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=4096;
 const ctx=canvas.getContext('2d',{alpha:false});
 ctx.fillStyle='#ff0000';ctx.fillRect(0,0,1024,4096);
 ctx.scale(1/6,1/6);ctx.translate(2240,11000);
 for(const [x,z,w] of buildings){
  ctx.fillStyle='#e04900';ctx.fillRect(x-w/2-6,z-w/2-6,w+12,w+12);
 }
 for(const [x,z,w] of buildings){
  ctx.fillStyle='#7ac400';ctx.fillRect(x-w/2-1,z-w/2-1,w+2,w+2);
 }
 const tex=new T.CanvasTexture(canvas);tex.flipY=false;return phoneRelease(tex);
}
function realCity(scene,renderer,atmos,fifthPreview){
 const {names,roads,land,parks,buildings}=manhattanData;
 const {mat,bake}=cityMaterial(atmos,2048),casters=[],elevations=new WeakMap();
 const shops=streetShops(scene,mat,'manhattan');
 mat.uniforms.groundMap.value=manhattanGroundMap(buildings);
 mat.uniforms.hasGroundMap.value=2;
 mat.fragmentShader=mat.fragmentShader.replace('if(tunnelStrip','if(false&&tunnelStrip');
 const M=new MeshBatch(),random=seeded(3485),objects=new Map(),links=new Map(),nodes=new Map(),colliders=[],streets=[],trees=[],routes=[];
 const key=(x,z)=>Math.floor(x/100)*1000+Math.floor(z/100);
 function index(grid,x,z,item){
  const id=key(x,z);
  if(!grid.has(id))grid.set(id,[]);
  grid.get(id).push(item);
 }
 function polygon(coords,height,color){
  const pts=[];
  for(let i=0;i<coords.length;i+=2)pts.push(new T.Vector2(coords[i],coords[i+1]));
  const v=i=>[pts[i].x,height,pts[i].y];
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(pts,[]))M.quad(v(a),v(b),v(c),v(c),color,color===0x719055?-5:-3,1,1,[0,1,0]);
 }
 const landRows=new Map();
 for(const ring of land){
  polygon(ring,-.2,0xa49f94); // kept well under the parks or it shows through them
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
   const edge=[ring[i],ring[i+1],ring[j],ring[j+1]];
   for(let row=Math.floor(Math.min(edge[1],edge[3])/100);row<=Math.floor(Math.max(edge[1],edge[3])/100);row++){
    if(!landRows.has(row))landRows.set(row,[]);
    landRows.get(row).push(edge);
   }
  }
 }
 const parkShapes=parks.map(ring=>{
  polygon(ring,-.045,0x719055);
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
  for(let i=0;i<ring.length;i+=2){
   minX=Math.min(minX,ring[i]);maxX=Math.max(maxX,ring[i]);
   minZ=Math.min(minZ,ring[i+1]);maxZ=Math.max(maxZ,ring[i+1]);
  }
  return {ring,minX,maxX,minZ,maxZ};
 });
 M.finish(scene,mat);
 function strip(r,l,h,y,color,begin,end){
  const {x1,z1,dx,dz,len}=r;
  const p=(t,w)=>[x1+(t*dx-w*dz)/len,y,z1+(t*dz+w*dx)/len];
  M.quad(p(begin,l),p(begin,h),p(end,h),p(end,l),color,color===0x454953?-61:color===0xb9b3a6?-3:-1,1,1,[0,1,0]);
 }
 // Clip paint where a second carriageway covers it, including shallow merges.
 function roadOverlap(x,z,dx,dz,begin,end,road,margin){
  const along=((x-road.x1)*road.dx+(z-road.z1)*road.dz)/road.len;
  const across=((z-road.z1)*road.dx-(x-road.x1)*road.dz)/road.len;
  const alongRate=(dx*road.dx+dz*road.dz)/road.len;
  const acrossRate=(dz*road.dx-dx*road.dz)/road.len;
  for(const [origin,rate,low,high] of [
   [along,alongRate,-.55-margin,road.len+.55+margin],
   [across,acrossRate,-road.width/2-margin,road.width/2+margin]
  ]){
   if(Math.abs(rate)<1e-8){
    if(origin<low||origin>high)return null;
    continue;
   }
   const a=(low-origin)/rate,b=(high-origin)/rate;
   begin=Math.max(begin,Math.min(a,b));end=Math.min(end,Math.max(a,b));
   if(end<=begin)return null;
  }
  return [begin,end];
 }
 function paint(r,l,h,y,color,begin,end,neighbors){
  const offset=(l+h)/2,dx=r.dx/r.len,dz=r.dz/r.len;
  const x=r.x1-offset*dz,z=r.z1+offset*dx;
  const cuts=[];
  for(const other of neighbors){
   const cut=roadOverlap(x,z,dx,dz,begin,end,other,(h-l)/2+.12);
   if(cut)cuts.push(cut);
  }
  cuts.sort((a,b)=>a[0]-b[0]);
  for(const [a,b] of cuts){
   if(a-begin>.15)strip(r,l,h,y,color,begin,a);
   begin=Math.max(begin,b);
  }
  if(end-begin>.15)strip(r,l,h,y,color,begin,end);
 }
 function joinBend(r,previous,width,y,color,material){
  const turn=previous.dx*r.dz-previous.dz*r.dx;
  if(Math.abs(turn)<.001*previous.len*r.len)return;
  const side=-Math.sign(turn)*width;
  const center=[r.x1,y,r.z1];
  const a=[r.x1-side*previous.dz/previous.len,y,r.z1+side*previous.dx/previous.len];
  const b=[r.x1-side*r.dz/r.len,y,r.z1+side*r.dx/r.len];
  const [left,right]=turn>0?[b,a]:[a,b];
  M.quad(center,left,right,right,color,material,1,1,[0,1,0]);
 }
 const chunks=new Map();
 function chunk(x,z){
  const id=Math.floor(x/600)*100+Math.floor(z/600);
  if(!chunks.has(id))chunks.set(id,[]);
  return chunks.get(id);
 }
 for(const [name,kind,width,dir,...points] of roads){
  const path=kind===6||kind===7;
  let previous=null;
  for(let i=2;i<points.length;i+=2){
   const x1=points[i-2],z1=points[i-1],x2=points[i],z2=points[i+1],dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz);
   if(len<.01)continue;
   const r={name,kind,width,dir,x1,z1,x2,z2,dx,dz,len,path,previous};
   previous=r;
   streets.push(r);chunk(x1,z1).push(r);
   const pad=Math.max(25,width/2+4);
   for(let x=Math.floor((Math.min(x1,x2)-pad)/100)*100;x<=Math.max(x1,x2)+pad;x+=100)
    for(let z=Math.floor((Math.min(z1,z2)-pad)/100)*100;z<=Math.max(z1,z2)+pad;z+=100)index(links,x,z,r);
   if(path)continue;
   for(const [x,z] of [[x1,z1],[x2,z2]]){
    const id=x+','+z;
    if(!nodes.has(id))nodes.set(id,{x,z,roads:new Map()});
    nodes.get(id).roads.set(name,r);
   }
   if(kind===1&&len>78)random(); // Preserve the seeded building layout.
  }
 }
 for(const [x,z,w] of buildings)chunk(x,z).push({x,z,w});
 const walks=[];
 const {add:breakable,props,update:updateDebris,finish:finishProps}=breakableMeshes(scene,mat,(x,z)=>onLand(x,z)?0:-3);
 dressParks({parks,buildings,streets,closest,trees,breakable,add:(x,z,deco)=>chunk(x,z).push({deco})});
 for(const batch of chunks.values()){
  for(const r of batch){
   if(r.deco){r.deco(M);continue}
   if(r.len){
    const w=r.width/2;
    if(!r.path)strip(r,-w-2.5,w+2.5,-.026,0xb9b3a6,-1,r.len+1);
    strip(r,-w,w,r.path?-.013:0,r.path?0xcbb490:0x454953,-.55,r.len+.55);
    if(r.previous&&!r.path){
     joinBend(r,r.previous,w+2.5,-.026,0xb9b3a6,-3);
     joinBend(r,r.previous,w,0,0x454953,-61);
    }
    if(r.kind===1&&r.len>45){
     if(Math.min(Math.abs(r.dx),Math.abs(r.dz))<1.1)walks.push(r);
     for(let u=20;u<r.len-15;u+=34){
      const offset=(random()<.5?-1:1)*(w+1.45);
      const x=r.x1+(u*r.dx-offset*r.dz)/r.len,z=r.z1+(u*r.dz+offset*r.dx)/r.len;
      if(random()>.34||!curbClear(x,z))continue;
      const h=6+random()*4;
      trees.push([x,z,h]);
      // Keep the simulation's random stream independent of cosmetic litter.
      const scatter=seeded(Math.round(x*709+z*193));
      M.flat(x,-.019,z,1.32,1.32,0x41403b,-62);
      M.box(x,-.026,z,.28,h*.7+.026,.28,0x6a4c33);
      for(let j=0;j<9;j++){
       const a=scatter()*TAU,r=.72+scatter()*.55;
       const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;
       const dx=.08*scatter(),dz=.04+scatter()*.06;
       M.quad([X-dx,-.016,Z-dz],[X-dz*.5,-.016,Z+dx*.5],
        [X+dx,-.016,Z+dz],[X+dz*.5,-.016,Z-dx*.5],
        [0xad7633,0x75622f,0xd3a552,0x796c43][j%4],-1,1,1,[0,1,0]);
      }
      M.tube(x,h*.43,z,.7,h*.28,h*.29,scatter()<.5?0x425d31:0x355a3c,6,-63);
      M.tube(x,h*.71,z,h*.29,h*.32,.46,scatter()<.5?0x688443:0x547546,6,-63);
     }
    }
    if(!r.path&&r.len>26){
     const neighbors=new Set();
     for(let x=Math.floor((Math.min(r.x1,r.x2)-w)/100)*100;x<=Math.max(r.x1,r.x2)+w;x+=100)
      for(let z=Math.floor((Math.min(r.z1,r.z2)-w)/100)*100;z<=Math.max(r.z1,r.z2)+w;z+=100)
       for(const other of links.get(key(x,z))||[])if(other!==r&&!other.path)neighbors.add(other);
     for(const sign of [-1,1])paint(r,w*sign-.12,w*sign+.12,.012,0xc4c3b8,8,r.len-8,neighbors);
     if(w>=4)for(let t=9;t<r.len-11;t+=10)paint(r,-.09,.09,.018,r.dir?0xe6e6e1:0xe6bb53,t,t+4,neighbors);
     if(r.kind===1&&r.len>55)for(let j=0;j<6;j++){
      const k=w*2/6;
      paint(r,-w+j*k+.14,-w+(j+1)*k-.14,.016,0xe1dfd6,9,12,neighbors);
     }
    }
    continue;
   }
   const {x,z,w}=r;
   const tall=Math.exp(-((z-4180)**2/3300000+x*x/850000))+Math.exp(-((z-9690)**2/620000+(x-1200)**2/720000));
   let h=10+random()*32+tall*random()**2*227;
   if(Math.abs(x-240.8)<17+w/2&&Math.abs(z-5904)<10+w/2){random();random();continue}
   if(Math.abs(x+964)<34+w/2&&Math.abs(z-1012)<22+w/2){random();random();continue}
   // Stepped limestone tower at Fifth & 34th and a stainless crown at Lexington & 42nd.
   const empire=x===734&&z===4868,chrysler=x===1299&&z===4141;
   // Derive architectural choices from the lot, preserving the shared layout seed.
   const hash=(Math.imul(x,73856093)^Math.imul(z,19349663))>>>0;
   const style=hash%7;
   let setback=0,topWidth=w,frontage=0,elevation,store;
   if(empire||chrysler){
    const base=empire?294:236;
    M.box(x,0,z,w,base,w,0xf2eddd,empire?10:12);
    for(let i=0;i<6;i++){
     const span=w*(.96-i*.122);
     M.box(x,base+i*9,z,span,9,span,0xe9e4dc,i%2?-41:-43);
     if(chrysler)M.tube(x,base+i*9,z,span*.63,9,span*.52,0xb7cbd4,16,-43);
    }
    M.tube(x,base+54,z,w*.125,empire?33:14,1.15,0xebe5d5,12,-42);
    M.tube(x,base+(empire?87:68),z,1.18,empire?62:15,.16,0xacaeb4,8,-43);
    h=base+54;
   }else{
    const shop=Math.floor(random()*16),facade=Math.floor(random()*(h>83?5:11))+(h>83?0:5);
    // Opposing addresses used to share the same storefront on a gridded street.
    const address=seeded(hash);
    const hall=style===6||style===1||h>105||(style===4&&address()>.53);
    const lobby=style===6?Math.floor(address()*4):4+Math.floor(address()*12);
    frontage=hall?32+lobby:16+shop;
    store=shops.register(M,x,-.1,z,w,5,w,frontage);
    const glass=facade<5||facade===12;
    const tint=glass?glassTints[(hash>>>3)%glassTints.length]:masonryTints[(hash>>>3)%masonryTints.length];
    const unit=24+((hash>>>10)%12);
    if(h>43&&w>=14&&style!==2&&style!==5){
     setback=4.9+3.7*Math.floor((h-4.9)*[.78,.27,.4,.65,.31,.42,.49][style]/3.7);
     topWidth=w*[.73,.82,1,.86,.72,1,.8][style];
     const lower=style===1?11:style===4?8:style===6?7:facade;
     M.box(x,4.9,z,w,setback-4.9,w,lower===facade?tint:0xeee7da,lower,0x78716c,unit);
    }
    elevation={unit,facade:setback?(style===1?11:style===4?8:style===6?7:facade):facade};
    const floor=setback||4.9;
    M.box(x,floor,z,topWidth,h-floor,topWidth,tint,facade,0x8a8c8e,unit);
    if(w>24&&h<24)M.box(x,h,z,w*.52,3,w*.42,0x71777b);
    dressBuilding(M,{x,z,w,h,top:topWidth,hash,glass,tank:h>=9&&h<102&&w>12&&Math.abs(Math.round(x*73+z*113))%4===0});
   }
   const ob={style,frontage,setback,topHalf:topWidth/2,detailRoof:empire||chrysler?0:h,publicLot:true,mainStreet:(x+z)%5===0,x,z,w:w/2,d:w/2,h:h+(w>24?3:0)};
   if(ob.detailRoof>=9&&h<102&&ob.w>6&&Math.abs(Math.round(x*73+z*113))%4===0)
    ob.tank={x,z,w:2.48,d:2.48,base:ob.h,h:ob.h+8.01};
   if(store){store.host=ob;ob.storefront=true}
   if(elevation)elevations.set(ob,elevation);
   colliders.push(ob);
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)index(objects,x+i*100,z+j*100,ob);
  }
  const mesh=M.finish(scene,mat);if(mesh)casters.push(mesh);
 }
 finishProps();
 let shadowX=Infinity,shadowZ=Infinity,lastSun=new T.Vector3(0,-1,0);
 function shadows(t,p){
  const sun=atmos.uniforms.sunDir.value;
  if(sun.y<.04||p.y>420){mat.uniforms.shadowsOn.value=0;return}
  if(mat.uniforms.shadowsOn.value&&Math.hypot(p.x-shadowX,p.z-shadowZ)<230&&sun.distanceToSquared(lastSun)<.015)return;
  shadowX=p.x;shadowZ=p.z;lastSun.copy(sun);
  bake(renderer,casters.filter(m=>{const b=m.geometry.boundingSphere;
   return Math.hypot(b.center.x-p.x,b.center.z-p.z)<b.radius+1150}),p);
 }
 const homeCollider=(x,z,width,depth,h)=>{
  const ob={publicLot:true,x,z,w:width/2,d:depth/2,h};
  colliders.push(ob);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)index(objects,x+i*100,z+j*100,ob);
 };
 buildRiverside(M,scene,homeCollider,true);buildPapi(M,homeCollider,true);
 M.finish(scene,mat);
 const intersections=[];
 for(const n of nodes.values()){
  const entries=[...n.roads.values()].filter(r=>names[r.name]&&r.kind!==9);
  if(entries.length<2)continue;
  entries.sort((a,b)=>Math.abs(a.dx/a.len)-Math.abs(b.dx/b.len));
  const a=entries[0],b=entries[entries.length-1];
  if(Math.abs(a.dx*b.dz-a.dz*b.dx)<.2*a.len*b.len)continue;
  n.avenue=streetName(names[a.name]);n.street=streetName(names[b.name]);
  n.label=n.avenue+' & '+n.street;
  n.entries=entries.map(r=>streetName(names[r.name]));
  n.keys=n.entries.map(roadKey);
  intersections.push(n);
 }
 function closest(x,z,drive=false,global=false){
  let best=Infinity,point;
  for(const r of global?streets:links.get(key(x,z))||[]){
   if(drive&&r.path)continue;
   const u=clamp(((x-r.x1)*r.dx+(z-r.z1)*r.dz)/(r.len*r.len),0,1);
   const X=r.x1+u*r.dx,Z=r.z1+u*r.dz,d=(X-x)**2+(Z-z)**2;
   if(d<best){best=d;point={x:X,z:Z,r,d:Math.sqrt(d)}}
  }
  return point;
 }
 // Rendering only. The navigation and collision planes remain unchanged.
 function soleHeight(x,z){
  const near=closest(x,z);
  if(!near)return 0;
  if(near.d<=near.r.width*.5)return near.r.path?-.013:0;
  return near.d<near.r.width*.5+2.5?-.026:0;
 }
 function nearest(x,z,yaw,walk=false){
  let a=closest(x,z,!walk);
  if(!a||a.d>22)a=closest(x,z,!walk,true);
  const r=a.r,sign=r.dir||Math.sign(r.dx*Math.sin(yaw)-r.dz*Math.cos(yaw))||1;
  return {x:a.x,z:a.z,yaw:Math.atan2(sign*r.dx,-sign*r.dz)};
 }
 function onLand(x,z){
  let inside=false;
  for(const [X,Z,U,V] of landRows.get(Math.floor(z/100))||[])if((Z>z)!==(V>z)&&x<X+(U-X)*(z-Z)/(V-Z))inside=!inside;
  if(inside||inPark(x,z))return true;
  const p=closest(x,z);return !!p&&p.d<p.r.width/2+2;
 }
 // Parks drawn past the coastline polygons are still solid ground: no boats or jet skis on the grass or ponds.
 function inPark(x,z){
  for(const {ring,minX,maxX,minZ,maxZ} of parkShapes){
   if(x<minX||x>maxX||z<minZ||z>maxZ)continue;
   let yes=false;
   for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)if((ring[i+1]>z)!==(ring[j+1]>z)&&x<ring[i]+(ring[j]-ring[i])*(z-ring[i+1])/(ring[j+1]-ring[i+1]))yes=!yes;
   if(yes)return true;
  }
  return false;
 }
 // The river needs frequent reflection updates only within view of the shore.
 function nearWater(x,z,radius){
  if(!onLand(x,z))return true;
  const limit=radius*radius;
  for(let row=Math.floor((z-radius)/100);row<=Math.floor((z+radius)/100);row++){
   for(const [X,Z,U,V] of landRows.get(row)||[]){
    if(x+radius<Math.min(X,U)||x-radius>Math.max(X,U))continue;
    const dx=U-X,dz=V-Z;
    const t=clamp(((x-X)*dx+(z-Z)*dz)/(dx*dx+dz*dz||1),0,1);
    if((x-X-dx*t)**2+(z-Z-dz*t)**2<=limit)return true;
   }
  }
  return false;
 }
 function obstacle(x,z,radius=0){
  let h=-4;
  for(const b of objects.get(key(x,z))||[])if(Math.abs(b.x-x)<b.w+radius&&Math.abs(b.z-z)<b.d+radius){
   if(b.storefront&&shops.free(b,x,z,radius))continue;
   if(b.setback&&(Math.abs(b.x-x)>=b.topHalf+radius||Math.abs(b.z-z)>=b.topHalf+radius)){
    h=Math.max(h,b.setback);continue;
   }
   const tank=b.tank;
   h=Math.max(h,tank&&Math.abs(b.x-x)<tank.w+radius&&Math.abs(b.z-z)<tank.d+radius?tank.h:b.h);
  }
  return h;
 }
 function district(x,z){
  const a=closest(x,z);
  if(!a||a.d>32)return onLand(x,z)?'Manhattan':'Waterfront';
  const r=a.r,atStart=Math.hypot(r.x1-x,r.z1-z)<24;
  const node=nodes.get(atStart?r.x1+','+r.z1:r.x2+','+r.z2);
  return node?.label&&Math.hypot(x-node.x,z-node.z)<24?node.label:streetName(names[r.name]);
 }
 const start=intersections.find(a=>a.keys.includes('5AVE')&&a.keys.includes('W38ST'))||intersections.find(a=>a.keys.includes('5AVE')&&a.keys.includes('E38ST'));
 const showcase=fifthPreview&&start;
 if(showcase)fifthAvenueMaterial(mat,start);
 const wetReflection=showcase?fifthAvenueReflection(scene,mat):null;
 if(showcase)shops.featured(start);
 function curbClear(x,z){
  if(obstacle(x,z,.35)>0||!onLand(x,z))return false;
  for(const r of links.get(key(x,z))||[]){
   const u=clamp(((x-r.x1)*r.dx+(z-r.z1)*r.dz)/(r.len*r.len),0,1);
   if(Math.hypot(x-r.x1-u*r.dx,z-r.z1-u*r.dz)<r.width/2+.4)return false;
  }
  return true;
 }
 function hydrantClear(x,z){
  if(!curbClear(x,z))return false;
  let sidewalk=false;
  for(const road of links.get(key(x,z))||[]){
   if(road.path)continue;
   const dx=x-road.x1,dz=z-road.z1;
   const along=(dx*road.dx+dz*road.dz)/road.len;
   const across=Math.abs((dz*road.dx-dx*road.dz)/road.len);
   const half=road.width/2;
   if(along>=-1&&along<=road.len+1&&across<half+.75)return false;
   if(along>=0&&along<=road.len&&across>=half+.75&&across<=half+2.1)sidewalk=true;
  }
  return sidewalk;
 }
 function groundSurface(x,y,z){
  if(y>2)return 'pavement';
  if(pondAt(x,z))return 'puddle';
  const near=closest(x,z);
  if(near&&near.d<=near.r.width*.5+(near.r.path?0:2.5))return near.r.path?'gravel':'pavement';
  for(const {ring,minX,maxX,minZ,maxZ} of parkShapes){
   if(x<minX||x>maxX||z<minZ||z>maxZ)continue;
   let inside=false;
   for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const X=ring[i],Z=ring[i+1],U=ring[j],V=ring[j+1];
    if((Z>z)!==(V>z)&&x<X+(U-X)*(z-Z)/(V-Z))inside=!inside;
   }
   if(inside)return 'grass';
  }
  return 'pavement';
 }
 if(showcase)fifthAvenueProps(scene,{start,closest,hydrantClear,soleHeight});
 return {real:true,wetReflection,nearWater,props,soleHeight,groundSurface,inShop:shops.inside,leaveShop:shops.leave,nearbyRegister:shops.nearbyRegister,storeCombat:shops.combatRoom,groundMap:mat.uniforms.groundMap.value,chunks:casters,closest,curbClear,hydrantClear,start,streets,trees,intersections,colliders,nearest,obstacle,onLand,district,ground:(x,z)=>onLand(x,z)?0:-3,
  roads:walks,bridges:[],rampPaths:routes,updates:[updateDebris,shadows,shops.update,blockDetails(scene,{colliders,closest,elevations},mat),cityBirds(scene,streets,(x,z)=>onLand(x,z)?0:-3,obstacle)],landmarks:[],crossing:()=>null,highway:()=>null};
}

function drawManhattan(a,city){
 function fill(ring,col){
  a.beginPath();for(let j=0;j<ring.length;j+=2)a.lineTo(ring[j],ring[j+1]);a.closePath();a.fillStyle=col;a.fill();
 }
 for(const ring of manhattanData.land)fill(ring,'#374754');
 for(const ring of manhattanData.parks)fill(ring,'#487b5a');
 for(const r of city.streets){
  // Keep the citywide atlas legible. At overview scale, the residential grid
  // collapses into a solid knot at the south end; localDetail restores it as
  // soon as the player zooms in.
  if(r.path||(r.kind!==2&&r.kind!==3))continue;
  a.lineWidth=r.path?3:Math.max(7,r.width);
  a.strokeStyle=r.path?'#a6b993':r.kind===2?'#f2c161':'#bdcad3';
  a.beginPath();a.moveTo(r.x1,r.z1);a.lineTo(r.x2,r.z2);a.stroke();
 }
}
function worldSwitch(){
 const button=document.createElement('button');
 button.className='switchWorld';
 button.textContent=realNY?(matchMedia('(pointer:coarse)').matches?'Big map (may crash phones)':'Return to NYC Free Roam'):'Manhattan · Real streets';
 button.onclick=()=>{
  const url=new URL(location.href);
  if(realNY){url.searchParams.delete('manhattan');url.searchParams.set('regional','1')}else{url.searchParams.delete('regional');url.searchParams.set('manhattan','1')}
  location.assign(url.href);
 };
 return button;
}
function showManhattan(content,atlas,p,city,actions,close,arrow){
 content.innerHTML='<div class="trip"><div class="travelmode"></div></div><div class="realExplore"><div class="streetList"><input type="search" aria-label="Street or intersection" placeholder="Try Fifth Ave & 38th St"><div class="catalog"></div></div><canvas id="streetAtlas" aria-label="Manhattan street map"></canvas></div><small>NYC Open Data · Street Centerline, Borough Boundaries and Parks Properties</small>';
 const travel=content.querySelector('.travelmode'),list=content.querySelector('.catalog'),input=content.querySelector('input'),canvas=$('streetAtlas');
 content.querySelector('.trip').append(worldSwitch());
 const category=document.createElement('select');
 category.className='placeCategory';category.setAttribute('aria-label','Place category');
 category.add(new Option('Street corners','streets'));
 const shops=city.stores;
 for(const [id,name] of placeCategories)if(shops.some(a=>a.category===id))category.add(new Option(name,id));
 input.before(category);
 let pins=[];
 category.onchange=()=>{input.value='';input.placeholder=category.value==='streets'?'Try Fifth Ave & 38th St':'Search stores';search()};
 let mode=p.lifeMode?Math.min(p.mode,1):p.mode,focus=null,k,ox,oz;
 if(p.lifeMode)gpsControls(content,p,actions,close);
 else for(const [i,label] of ['Walk','Drive','Fly'].entries()){
  const b=document.createElement('button');b.textContent=label;travel.append(b);
  b.onclick=()=>{mode=i;[...travel.children].forEach((el,j)=>el.setAttribute('aria-pressed',j===mode))};
  b.setAttribute('aria-pressed',i===mode);
 }
 function paint(){
  const g=canvas.getContext('2d'),w=canvas.width=canvas.clientWidth*2,h=canvas.height=canvas.clientHeight*2;
  k=Math.min(w/7200,h/22000);ox=w/2-450*k;oz=h/2-140*k;
  g.fillStyle='#122c41';g.fillRect(0,0,w,h);g.drawImage(atlas,ox-6000*k,oz-13500*k,12000*k,27000*k);
  for(const a of pins){
   g.beginPath();g.arc(ox+a.x*k,oz+a.z*k,9,0,TAU);
   g.fillStyle=heistTypes[a.kind]?.pin??'#548f68';g.strokeStyle='#10283c';g.lineWidth=3;g.fill();g.stroke();
  }
  if(p.navigation)drawGPS(g,p.navigation,ox,oz,k);
  arrow(g,ox+p.x*k,oz+p.z*k,p.yaw,1.35);
  if(focus){g.fillStyle='#ffbd42';g.beginPath();g.arc(ox+focus.x*k,oz+focus.z*k,10,0,TAU);g.fill()}
 }
 function go(x,z,name){
  if(p.lifeMode){close();actions.travel(x,z,name);return}
  if(p.mode!==mode)actions.mode(mode);
  const pos=city.nearest(x,z,p.yaw,mode===0);
  actions.visit({x,z,views:{[mode]:[pos.x,pos.z,pos.yaw,mode===2?.33:0,165]}});close();
 }
 const streetKeys=new Set(city.intersections.flatMap(n=>n.keys));
 const ordered=city.intersections.slice().sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));
 function search(){
  const terms=input.value.split(/&|,|\/|\s+and\s+|\s+at\s+/i).map(roadKey).filter(Boolean);
  list.replaceChildren();let first=null;
  pins=shops.filter(a=>category.value===a.category&&terms.every(q=>roadKey(a.name+' '+a.area).includes(q)));
  if(category.value!=='streets'){
   for(const a of pins){
    const b=document.createElement('button');b.className='destination';
    const span=document.createElement('span');span.className='twoLine';
    const name=document.createElement('b'),detail=document.createElement('small');
    name.textContent=a.name;detail.textContent=a.stock?.summary??a.area;span.append(name,detail);b.append(span);
    b.onclick=()=>selectStore(a);b.onpointerenter=b.onfocus=()=>{focus=a;paint()};list.append(b);
   }
   if(!pins.length)list.textContent='No matching stores.';
   focus=null;paint();return;
  }
  for(const venue of city.venues.filter(a=>terms.every(q=>roadKey(a.name+' '+a.area).includes(q)))
      .sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,terms.length?25:4)){
   const b=document.createElement('button');b.className='destination';
   b.textContent=venue.name+' · '+venue.kind;
   b.onclick=()=>go(venue.x,venue.z,venue.name);
   b.onpointerenter=b.onfocus=()=>{focus=venue;paint()};list.append(b);first??=venue;
  }
  for(const apt of [riversidePlace(true),papiPlace(true)])
  if(terms.every(q=>roadKey(apt.name+' '+apt.area).replace(/'/g,'').includes(q.replace(/'/g,'')))){
   const b=document.createElement('button');b.className='destination';b.textContent=apt.name;
   b.onclick=()=>{if(!p.lifeMode&&p.mode!==mode)actions.mode(mode);close();actions.visit(apt)};
   b.onpointerenter=()=>{focus=apt;paint()};list.append(b);first=apt;
  }
  const match=(k,q)=>{
   if(q==='6AVE'||q==='6')return k==='AVEOFTHEAMERICAS';
   if(/^\d+(ST|AVE)?$/.test(q))return k.replace(/^[EW]/,'').replace(/(AVE|ST)$/,'')===q.replace(/(AVE|ST)$/,'')&&(!/[A-Z]/.test(q)||k.endsWith(q));
   return streetKeys.has(q)?k===q:k.includes(q);
  };
  let shown=0;const unique=new Set();
  for(const n of ordered){
   const selected=terms.map(q=>n.keys.findIndex(k=>match(k,q)));
   if(selected.includes(-1))continue;
   const label=[...new Set([...selected.map(i=>n.entries[i]),n.avenue,n.street])].slice(0,2);
   if(unique.has(label.join()))continue;
   unique.add(label.join());
   const b=document.createElement('button');b.className='destination';b.textContent=label.join(' & ');
   b.onclick=()=>go(n.x,n.z,b.textContent);b.onpointerenter=()=>{focus=n;paint()};list.append(b);first??=n;
   if(++shown>=100)break;
  }
  if(!first&&terms.length===1){
   const seen=new Set();
   for(const r of city.streets){
    const name=manhattanData.names[r.name];
    if(seen.has(name)||!match(roadKey(name),terms[0]))continue;
    seen.add(name);
    const b=document.createElement('button');b.className='destination';b.textContent=streetName(name);
    b.onclick=()=>go(r.x1,r.z1,b.textContent);list.append(b);first??={x:r.x1,z:r.z1};
   }
  }
  if(!first)list.textContent='No matching corner. Try a street name or number.';
  focus=first;paint();
 }
 input.oninput=search;input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')list.querySelector('button')?.click();if(e.key==='Escape')close()};
 function selectStore(a){
  if(!p.lifeMode&&p.mode!==mode)actions.mode(mode);
  close();actions.visit(a);
 }
 canvas.onclick=e=>{
  const a=pins.find(a=>Math.hypot(2*e.offsetX-ox-a.x*k,2*e.offsetY-oz-a.z*k)<21);
  if(a)selectStore(a);else go((2*e.offsetX-ox)/k,(2*e.offsetY-oz)/k);
 };
 search();const observer=new ResizeObserver(paint);observer.observe(canvas);
 return ()=>observer.disconnect();
}
