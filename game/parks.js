'use strict';
// Plants the real-street parks: groves and meadows, ponds, rocks, flower beds, benches, lamps and ball fields.
// Everything is laid out from fixed seeds and handed to the map's own chunks, so it culls with the streets.
// Ponds laid out below. Depth runs from 0 at the bank to 1 a few metres out.
const parkPonds=[];
function pondAt(x,z){
 for(const {shore,cx,cz,reach} of parkPonds){
  if(Math.abs(x-cx)>reach||Math.abs(z-cz)>reach)continue;
  let inside=false,edge=Infinity;
  for(let i=0,j=shore.length-1;i<shore.length;j=i++){
   const [X,Z]=shore[i],[U,V]=shore[j],dx=U-X,dz=V-Z;
   if((Z>z)!==(V>z)&&x<X+dx*(z-Z)/dz)inside=!inside;
   const k=Math.max(0,Math.min(1,((x-X)*dx+(z-Z)*dz)/(dx*dx+dz*dz||1)));
   edge=Math.min(edge,Math.hypot(x-X-dx*k,z-Z-dz*k));
  }
  if(inside)return Math.min(1,.25+edge/3);
 }
 return 0;
}
// Droplets and spreading rings around whoever is moving through a pond.
function pondSpray(scene){
 const drop=new T.InstancedMesh(new T.BoxGeometry(.09,.13,.09),new T.MeshBasicMaterial({color:0xdcf2fb}),90);
 const ring=new T.InstancedMesh(new T.RingGeometry(.86,1,28).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xd8eef6,transparent:true,opacity:.45,depthWrite:false}),10);
 const drops=Array.from({length:90},()=>({life:0})),rings=Array.from({length:10},()=>({age:9})),o=new T.Object3D();
 for(const m of [drop,ring]){m.frustumCulled=false;m.visible=false;scene.add(m)}
 let next=0,nextRing=0,since=0,was=false;
 return function(dt,x,z,speed,wet,size){
  const moving=Math.abs(speed);
  if(wet){
   since+=dt;
   if(since>(moving>.5?.22:1.1)){since=0;Object.assign(rings[nextRing++%10],{x,z,age:0,size})}
   const count=!was?36:Math.min(6,Math.floor(moving*size*.5*dt*30));
   for(let i=0;i<count;i++){
    const a=Math.random()*Math.PI*2,r=size*(.4+Math.random()*.6);
    Object.assign(drops[next++%90],{x:x+Math.cos(a)*r,y:.05,z:z+Math.sin(a)*r,vx:Math.cos(a)*(1+moving*.12),vz:Math.sin(a)*(1+moving*.12),vy:1.5+Math.random()*(!was?3.5:1.2+moving*.2),life:1});
   }
  }
  was=!!wet;
  let live=false;
  drops.forEach((d,i)=>{
   if(d.life>0){d.vy-=9.8*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.life=d.y<0?0:d.life-dt*.8;live=true}
   o.position.set(d.x||0,d.y||0,d.z||0);o.scale.setScalar(d.life>0?size*.5+.6:0);o.updateMatrix();drop.setMatrixAt(i,o.matrix);
  });
  drop.visible=live;drop.instanceMatrix.needsUpdate=true;live=false;
  rings.forEach((w,i)=>{
   if(w.age<1.6){w.age+=dt;live=true}
   o.position.set(w.x||0,.03,w.z||0);o.scale.setScalar(w.age<1.6?w.size*(.5+w.age*1.4):0);o.updateMatrix();ring.setMatrixAt(i,o.matrix);
  });
  ring.visible=live;ring.instanceMatrix.needsUpdate=true;
 };
}
function dressParks({parks,buildings,streets,closest,trees,breakable,add}){
 const rng=seeded(5151),rr=(a,b)=>a+rng()*(b-a),pick=list=>list[Math.floor(rng()*list.length)];
 // Smooth noise decides where the woods are and where the lawns stay open.
 const hash=(x,z)=>{const n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n)};
 function noise(x,z,size){
  const u=x/size,v=z/size,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,s=a*a*(3-2*a),t=b*b*(3-2*b);
  return (hash(i,j)*(1-s)+hash(i+1,j)*s)*(1-t)+(hash(i,j+1)*(1-s)+hash(i+1,j+1)*s)*t;
 }
 function inside(ring,x,z){
  let yes=false;
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
   const X=ring[i],Z=ring[i+1],U=ring[j],V=ring[j+1];
   if((Z>z)!==(V>z)&&x<X+(U-X)*(z-Z)/(V-Z))yes=!yes;
  }
  return yes;
 }
 const lots=new Map(),lot=(x,z)=>Math.floor(x/100)*1000+Math.floor(z/100);
 for(const [x,z,w] of buildings)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const id=lot(x+i*100,z+j*100);if(!lots.has(id))lots.set(id,[]);lots.get(id).push([x,z,w/2]);
 }
 const taken=[];
 // Free of streets, paths, buildings and earlier ponds or ball fields by at least this much.
 function clear(x,z,room){
  const near=closest(x,z);
  if(near&&near.d<near.r.width/2+room)return false;
  if((lots.get(lot(x,z))||[]).some(([X,Z,h])=>Math.abs(X-x)<h+room&&Math.abs(Z-z)<h+room))return false;
  return !taken.some(([X,Z,r])=>Math.hypot(X-x,Z-z)<r+room);
 }
 const up=[0,1,0];
 const fan=(M,pts,y,color,k)=>{
  const cx=pts.reduce((n,p)=>n+p[0],0)/pts.length,cz=pts.reduce((n,p)=>n+p[1],0)/pts.length;
  for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];M.quad([cx,y,cz],[a[0],y,a[1]],[b[0],y,b[1]],[b[0],y,b[1]],color,k,1,1,up)}
 };
 const blob=(x,z,r,n,wobble=.3)=>{const turn=rng()*TAU;return Array.from({length:n},(_,i)=>{const a=turn+i*TAU/n,d=r*(1+rr(-wobble,wobble));return [x+Math.cos(a)*d,z+Math.sin(a)*d]})};
 // A rounded faceted shape stacked from rings of [height, radius]; darker underneath.
 function puff(M,x,z,rings,color,n=6){
  const turn=rng()*TAU,p=([y,r],i)=>[x+Math.cos(turn+i*TAU/n)*r,y,z+Math.sin(turn+i*TAU/n)*r];
  for(let j=1;j<rings.length;j++){
   const a=rings[j-1],b=rings[j],tint=channels(shade(color,.82+.22*j/(rings.length-1)));
   for(let i=0;i<n;i++){
    if(b[1])M.triangle(p(a,i),p(b,i),p(b,i+1),tint);
    if(a[1])M.triangle(p(a,i),p(b,i+1),p(a,i+1),tint);
   }
  }
 }
 const dome=(M,x,z,r,h,color,n=6)=>puff(M,x,z,[[-.1,r],[h*.62,r*.8],[h,0]],color,n);
 const crown=(M,x,z,low,high,r,color,n=6)=>puff(M,x,z,[[low,0],[low+(high-low)*.28,r],[low+(high-low)*.72,r*.86],[high,0]],color,n);
 const shade=(c,f)=>((c>>16&255)*f<<16)|((c>>8&255)*f<<8)|((c&255)*f|0);
 // A box turned to lie along (dx,dz).
 function beam(M,x,z,dx,dz,along,across,y,h,color,k=-1){
  const a=[x-dx*along/2-dz*across/2,z-dz*along/2+dx*across/2],b=[x+dx*along/2-dz*across/2,z+dz*along/2+dx*across/2];
  const c=[x+dx*along/2+dz*across/2,z+dz*along/2-dx*across/2],d=[x-dx*along/2+dz*across/2,z-dz*along/2-dx*across/2];
  const q=[a,b,c,d];
  for(let i=0;i<4;i++){const u=q[i],v=q[(i+1)%4];M.quad([u[0],y,u[1]],[v[0],y,v[1]],[v[0],y+h,v[1]],[u[0],y+h,u[1]],color,k)}
  M.quad([a[0],y+h,a[1]],[b[0],y+h,b[1]],[c[0],y+h,c[1]],[d[0],y+h,d[1]],color,k,1,1,up);
 }
 function tree(x,z){
  const kind=rng(),h=rr(6.5,12.5);
  if(kind<.14){ // pine
   add(x,z,M=>{M.box(x,0,z,.34,h*.3,.34,0x5c4330);for(let i=0;i<3;i++)puff(M,x,z,[[h*(.22+.2*i),0],[h*(.27+.2*i),h*(.25-.055*i)],[h*(.62+.19*i),0]],0x2f5a3a)});
   trees.push([x,z,h,1]);
  }else if(kind<.2){ // blossom
   const tint=pick([0xe9a7c0,0xf1c3d2,0xf4efe2]);
   add(x,z,M=>{M.box(x,0,z,.3,h*.42,.3,0x6a4c3b);crown(M,x,z,h*.3,h*.78,h*.28,tint,7)});
   trees.push([x,z,h*.8,1]);
  }else{ // broadleaf, crowned with leaves up close like the street trees
   const tint=pick([0x4a7036,0x3d6334,0x5d8040,0x6f8c3f,0x557a3a]);
   add(x,z,M=>{M.box(x,0,z,.36,h*.56,.36,0x66492f);crown(M,x,z,h*.42,h*.94,h*.27,tint)});
   trees.push([x,z,h]);
  }
 }
 function pond(x,z,r){
  const shore=blob(x,z,r,18,.22),mid=[x,z];taken.push([x,z,r*1.3]);
  parkPonds.push({shore,cx:x,cz:z,reach:r*1.3});
  const ring=(f)=>shore.map(([a,b])=>[mid[0]+(a-mid[0])*f,mid[1]+(b-mid[1])*f]);
  add(x,z,M=>{
   fan(M,ring(1.14),.005,0xb9ab8c,-1);fan(M,ring(1),.01,0x3f7f92,-9);fan(M,ring(.62),.014,0x2f6580,-9);
   for(let i=0;i<shore.length;i++){const [a,b]=ring(1.09)[i];if(i%2)dome(M,a,b,rr(.7,1.5),rr(.5,1),0x8d8a82,5)}
   for(let i=0;i<r/3;i++){const a=rng()*TAU,d=rng()*r*.75,X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;
    fan(M,blob(X,Z,rr(.5,1),7,.15),-.014,0x5f8f3f,-1);if(i%3===0)M.box(X,-.014,Z,.28,.2,.28,0xf3d7e6)}
   // Reeds along the bank and a few ducks out on the water.
   for(const [a,b] of ring(.96))if(rng()<.55)for(let i=0;i<7;i++){const X=a+rr(-.8,.8),Z=b+rr(-.8,.8),h=rr(.55,1.25);M.box(X,-.05,Z,.06,h,.06,0x5f7d38);if(i%3===0)M.box(X,h-.1,Z,.13,.26,.13,0x70492e)}
   for(let i=0;i<5;i++){const a=rng()*TAU,d=rr(.25,.7)*r,X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d,body=i%2?0x8a6a48:0xece9e0;
    dome(M,X,Z,.34,.34,body);M.box(X+.24,.2,Z,.17,.2,.17,i%2?0x2f6b43:body);M.box(X+.38,.27,Z,.12,.05,.09,0xe8a033)}
  });
 }
 function diamond(x,z){
  taken.push([x,z,34]);
  add(x,z,M=>{
   fan(M,[[x,z+18],[x-22,z-4],[x-18,z-15],[x-8,z-22],[x+8,z-22],[x+18,z-15],[x+22,z-4]],-.028,0xbe9868,-1);
   fan(M,[[x,z+13],[x-11,z+2],[x,z-9],[x+11,z+2]],-.022,0x6d9347,-5);
   for(const [a,b] of [[0,15],[-13,2],[0,-11],[13,2]])M.flat(x+a,-.012,z+b,.9,.9,0xf4f0e4);
   fan(M,blob(x,z+2,1.8,10,0),-.016,0xbe9868,-1);
   for(const s of [-1,1])for(let i=1;i<=4;i++){const X=x+s*i*2.2,Z=z+22-i*1.1;M.box(X,0,Z,.14,3.4,.14,0x8f969a)}
   beam(M,x-4.6,z+20.2,.894,.447,9.8,.08,3.2,.12,0x8f969a);beam(M,x+4.6,z+20.2,.894,-.447,9.8,.08,3.2,.12,0x8f969a);
  });
 }
 const done=new Set();
 const flowers=[0xe8577a,0xf3c23a,0xefe7da,0x9a78d0,0xe8803a];
 for(const ring of parks){
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,area=0;
  for(let i=0;i<ring.length;i+=2){
   const x=ring[i],z=ring[i+1],j=(i+2)%ring.length;
   minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
   area+=x*ring[j+1]-ring[j]*z;
  }
  area=Math.abs(area/2);
  if(area<400)continue;
  // Ponds and ball fields claim their ground before anything is planted.
  const spot=(room)=>{
   for(let i=0;i<60;i++){
    const x=rr(minX,maxX),z=rr(minZ,maxZ);
    if(inside(ring,x,z)&&clear(x,z,room)&&[0,1,2,3].every(k=>inside(ring,x+Math.cos(k*PI/2)*room,z+Math.sin(k*PI/2)*room)))return [x,z];
   }
  };
  if(area>60000)for(let i=Math.min(14,Math.round(area/230000)+1);i>0;i--){
   for(const r of [38,26,17,11]){const at=spot(r*1.35);if(at){pond(...at,r);break}}
  }
  if(area>150000)for(let i=Math.min(7,Math.round(area/450000)+1);i>0;i--){const at=spot(34);if(at)diamond(...at)}
  // Lighter and darker patches keep the lawns from reading as one flat sheet.
  for(let z=minZ+12;z<maxZ;z+=40)for(let x=minX+12;x<maxX;x+=40){
   const X=x+rr(-14,14),Z=z+rr(-14,14);
   if(!inside(ring,X,Z)||!clear(X,Z,1))continue;
   const near=closest(X,Z),room=near?near.d-near.r.width/2-1:30,r=Math.min(rr(9,21),room);
   if(r<4)continue;
   const color=noise(X,Z,90)>.5?pick([0x5f853f,0x67893f]):pick([0x82a052,0x8aa257]),pts=blob(X,Z,r*.8,8,.25),y=-.04+rng()*.006;
   add(X,Z,M=>fan(M,pts,y,color,-5));
  }
  const step=area>40000?27:17;
  for(let z=minZ+step/2;z<maxZ;z+=step)for(let x=minX+step/2;x<maxX;x+=step){
   const X=x+rr(-.42,.42)*step,Z=z+rr(-.42,.42)*step;
   if(!inside(ring,X,Z))continue;
   const woods=noise(X,Z,120)*.72+noise(X+900,Z-300,42)*.28;
   if(woods>.5){if(rng()<.82&&clear(X,Z,3.2))tree(X,Z)}
   else if(woods<.28&&rng()<.09&&clear(X,Z,4)){
    const n=2+Math.floor(rng()*3);
    add(X,Z,M=>{for(let i=0;i<n;i++)dome(M,X+rr(-3,3),Z+rr(-3,3),rr(1,2.6),rr(.7,1.7),pick([0x7d7a73,0x8b877d,0x6f6c67]))});
   }else if(rng()<.05&&clear(X,Z,3))tree(X,Z);
  }
  // Furnish the park's own paths and drives.
  for(const s of streets){
   if(!s.path||done.has(s))continue;
   const dx=(s.x2-s.x1)/s.len,dz=(s.z2-s.z1)/s.len;
   if(!(s.len>2)||s.x1<minX-9||s.x1>maxX+9||s.z1<minZ-9||s.z1>maxZ+9)continue;
   if(inside(ring,(s.x1+s.x2)/2,(s.z1+s.z2)/2))done.add(s);else continue;
   for(let u=(Math.abs(s.x1*7+s.z1*3)%9)+2;u<s.len;u+=16){
    const side=rng()<.5?-1:1,w=s.width/2,x=s.x1+dx*u,z=s.z1+dz*u,at=off=>[x-dz*side*off,z+dx*side*off];
    const what=rng(),[X,Z]=at(w+(what<.34?1.5:rr(2.2,3.6)));
    if(!inside(ring,X,Z)||!clear(X,Z,.8))continue;
    if(what<.17)(breakable(X,0,Z,2.3,.65,1.02,8,M=>{ // bench, back away from the path
     beam(M,0,0,dx,dz,2.3,.55,.44,.08,0x875934);
     beam(M,-dz*side*.27,dx*side*.27,dx,dz,2.3,.08,.62,.4,0x875934);
     for(const k of [-.9,.9])beam(M,dx*k,dz*k,dx,dz,.1,.5,0,.44,0x343a32);
    },dx,dz).bench={face:[dz*side,-dx*side],half:1.15,top:.52});
    else if(what<.34)add(X,Z,M=>{ // lamp that lights at night
     M.box(X,0,Z,.14,3.9,.14,0x27322e);M.box(X,3.9,Z,.44,.5,.44,0xffebc1,-6);M.box(X,4.4,Z,.6,.14,.6,0x27322e);
    });
    else if(what<.62)add(X,Z,M=>dome(M,X,Z,rr(.55,1),rr(.8,1.4),pick([0x3f6b33,0x4f7c3a,0x5b8a3e])));
    else if(what<.74){
     const color=pick(flowers),bed=blob(X,Z,1.5,7,.2),dots=Array.from({length:11},()=>[X+rr(-1.2,1.2),Z+rr(-1.2,1.2)]);
     add(X,Z,M=>{fan(M,bed,-.018,0x4b3b2a,-1);for(const [a,b] of dots){M.box(a,0,b,.05,.24,.05,0x3f6b33);M.box(a,.24,b,.27,.14,.27,color)}});
    }
   }
  }
 }
}
