'use strict';
const parkCircuit=new T.CatmullRomCurve3([
 [-248,-3150],[-156,-3355],[0,-3410],[245,-3402],[264,-3160],[224,-2900],[252,-2680],[210,-2410],[85,-2220],[-147,-2230],[-260,-2480],[-232,-2780]
].map(([x,z])=>new T.Vector3(x,0,z)),true);
const parkTrack=parkCircuit.getSpacedPoints(560);
function buildPark({M,trees,collider,groundPaths,breakable}){
 const rng=seeded(9422),sand=0xd6bd94,leaf=0x416e37,cream=0xffedce;
 function path(points,width,color,y=.27,dashes=false){
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);
   if(!L)continue;
   groundPaths?.push({a,dx,dz,length:L,width:width/2,surface:dashes?'pavement':'gravel'});
   const pt=(p,w,h,e)=>[p.x+(dz*w+dx*e)/L,y+h,p.z+(-dx*w+dz*e)/L];
   function band(l,r,h,end=.12){
    M.quad(pt(a,l,h,-.12),pt(a,r,h,-.12),pt(b,r,h,end),pt(b,l,h,end),color,-1,1,1,[0,1,0]);
   }
   band(-width/2,width/2,0);
   if(dashes){
    const old=color;color=0xf9eac4;
    band(-4,-3.84,.025);band(3.84,4,.025);band(-.09,.09,.026,-L*.54);color=old;
   }
  }
 }
 function walk(points,w=4){
  const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)));
  const line=curve.getSpacedPoints(100);path(line,w,sand);
  return line;
 }
 const ramble=walk([[-231,-2850],[-155,-2880],[-122,-2834],[-52,-2874],[18,-2847],[98,-2882],[146,-2835],[229,-2860]]);
 const spur=walk([[-154,-2630],[-181,-2712],[-142,-2786],[-75,-2822],[-52,-2874],[-109,-2924],[-164,-3010]]);
 walk([[0,-3410],[0,-3310],[0,-3205]],6);
 walk([[298,-3200],[170,-3200],[114,-3167]],5);
 walk([[153,-3225],[153,-3200],[170,-3200]],4);
 walk([[-298,-3062],[-247,-3062],[-167,-3062]],5);
 walk([[298,-3062],[231,-3062],[167,-3062]],5);
 walk([[-173,-2149],[-140,-2225],[-15,-2317],[38,-2442]],5);
 walk([[153,-2730],[202,-2730],[250,-2680]],5);
 const lawn=(x,z)=>Math.hypot(x/167,(z+3062)/144);
 const near=(line,x,z,d)=>line.some(p=>(p.x-x)**2+(p.z-z)**2<d*d);
 for(let i=trees.length-1;i>=0;i--){
  const [x,z]=trees[i];
  if(Math.abs(x)>298||z< -3458||z> -2152)continue;
  if(Math.abs(z+3062)<6||lawn(x,z)<1.09||near(parkTrack,x,z,10)||near(ramble,x,z,6)||near(spur,x,z,6)||
   (x>75&&x<241&&z< -3150&&z> -3394)||(x>108&&z> -2776&&z< -2690)||
   (Math.abs(x)<7&&z< -3200))trees.splice(i,1);
 }
 // A continuous running track around the oval, with alternating mowing stripes.
 const ring=[];
 for(let i=0;i<=120;i++){
  const a=i*TAU/120;
  ring.push({x:167*Math.cos(a),z:-3062+144*Math.sin(a)});
 }
 for(let i=-18;i<18;i++){
  const edge=j=>167*Math.sqrt(Math.max(0,1-(j/18)**2));
  const pt=(j,d)=>[edge(j)*d,.252,-3062+8*j];
  M.quad(pt(i,-1),pt(i,1),pt(i+1,1),pt(i+1,-1),i%2?0x79a84d:0x83ae52,-1,1,1,[0,1,0]);
 }
 path(ring,6,sand,.29);
 for(let i=0;i<120;i+=6){
  const {x,z}=ring[i];streetBench(breakable,x*1.04,-3062+(z+3062)*1.04);
 }
 for(let i=0;i<175;i++){
  const x=rng()*400-200,z=-2910+rng()*115;
  if(Math.abs(x)<lakeWidth(z)+10||near(ramble,x,z,5)||near(spur,x,z,5)||lawn(x,z)<1.06)continue;
  trees.push([x,z,7+rng()*12]);
  if(i%3===0)M.tube(x+1,.2,z,2.1,1.5,1.1,0x858480,6);
 }
 // Formal garden rooms, reflecting pool, clipped hedges and a vine pergola.
 M.flat(153,.255,-3298,132,153,sand);
 for(const s of [-1,1])for(const k of [-1,0,1]){
  const x=153+34*s,z=-3298+49*k;
  M.box(x,.26,z,52,.62,39,leaf);
  M.box(x,.89,z,49,.12,36,0x5c9139);
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const X=x+i*9.3,Z=z+j*6.7;
   M.tube(X,1,Z,2.95,.38,2.45,[0xe887b5,0xf6cb43,0xbe5162,0xc2a3ef,cream][(i*j+9+k)%5],8);
   for(let n=0;n<4;n++)M.box(X+rng()*3-1.5,1.38,Z+rng()*3-1.5,.56,.16,.48,cream);
  }
 }
 roundFloor(M,153,-3298,.32,11,0xc4ad8c);
 M.tube(153,.3,-3298,7,.64,7,cream,32);roundFloor(M,153,-3298,.97,6.4,0x53bdd2);
 M.tube(153,.96,-3298,1,2,.5,0x507c72);M.tube(153,2.9,-3298,1.1,.7,2.6,0x538677);
 for(let i=-6;i<=6;i++){
  for(const s of [-1,1])M.tube(153+i*5,.25,-3379+s*3,.23,4,.23,cream);
  M.box(153+i*5,4.25,-3379,.38,.26,8,0x695641);
  M.box(153+i*5,4.55,-3379,5.1,.5,6.7,leaf);
 }
 for(const s of [-1,1])for(let i=-3;i<=3;i++)if(!near(parkTrack,153+69*s,-3298+i*23,9))trees.push([153+69*s,-3298+i*23,7]);
 // Boathouse faces west over the lake.
 const bx=166,bz=-2730,roof=0x456853;
 M.box(bx,.22,bz,25,6,53,cream);collider(bx,bz,25,53,8);
 for(const s of [-1,1]){
  const e=bx+s*15;
  M.quad([e,6,bz-29],[e,6,bz+29],[bx,11,bz+25],[bx,11,bz-25],roof);
  M.quad([bx-15,6,bz+s*29],[bx+15,6,bz+s*29],[bx,11,bz+s*25],[bx,11,bz+s*25],roof);
  for(let i=-6;i<=6;i++){
   M.box(bx+s*12.55,1,bz+i*4, .2,4.5,3.36,0x416776);
   M.box(bx+s*13,.3,bz+i*4+1.9,.45,5.8,.45,cream);
  }
 }
 M.box(bx,10,bz,6,4,6,cream);M.tube(bx,14,bz,5,3,0,roof,4,-1,PI/4);
 M.box(144,.26,bz,19,.13,56,0xb5956f);
 for(let j=-6;j<=6;j++){
  M.box(149,.38,bz+4*j,.34,5.44,.34,cream);
  if(j%2===0)streetBench(breakable,141,bz+j*4);
 }
 M.box(151,5.68,bz,6.4,.38,55,roof);
 for(let i=-26;i<=26;i++)M.box(144,.394,bz+i,19,.016,.038,0x745539);
 for(let j=-4;j<=4;j++){
  const z=bz+j*5.6,x=Math.min(127,lakeWidth(z)-6);
  M.box((x+137)/2,.32,z-2.2,137-x,.18,1.1,0xa68157);
  M.box(x,.39,z,5,.34,1.64,0x825334);
  for(let side of [-1,1])M.box(x,.7,z+.78*side,5,.29,.14,cream);
  for(let u=-1;u<=1;u++)M.box(x+u*1.6,.72,z,.34,.12,1.5,0xe3b881);
 }
 for(let i=0;i<parkTrack.length-1;i+=12){
  const a=parkTrack[i],b=parkTrack[i+1],r=6/Math.hypot(b.x-a.x,b.z-a.z);
  oldLamp(M,a.x+(b.z-a.z)*r,a.z-(b.x-a.x)*r);
 }
 path(parkTrack,8.6,0x487367,.34,true);
 // Picnic towels and adults in one-piece suits or swim trunks.
 const skin=[0xe5ae84,0x824e37,0xc8885f,0xf0c2a2],colors=[0xf86450,0x1a7ea6,0xffb72d,0x6d51ac,0xe9e8d2];
 for(let i=0;i<86;i++){
  const a=i*2.4,r=24+rng()*104,x=Math.cos(a)*r,z=-3062+Math.sin(a)*r*.84;
  if(Math.abs(z+3062)<20&&Math.abs(x)<64)continue;
  const tan=skin[i%4],suit=colors[i%5];
  M.flat(x,.29,z,1.13,2.42,colors[(i+2)%5]);M.flat(x,.30,z+.97,1.13,.09,cream);
  M.tube(x,.32,z-.79,.163,.26,.16,tan);
  M.box(x,.31,z-.31,.46,.21,.58,i%2?suit:tan);M.box(x,.31,z+.12,.46,.21,.34,suit);
  for(const s of [-1,1]){
   M.box(x+s*.135,.31,z+.63,.17,.16,.73,tan);
   M.box(x+s*.31,.31,z-.25,.12,.14,.68,tan);
  }
 }
 for(const x of [-34,34]){
  const soccer=x<0,w=soccer?38:18,h=soccer?24:9;
  M.flat(x,.27,-3062,w,h,soccer?0x639846:0xd6be8c);
  M.flat(x,.28,-3062,.13,h,cream);
  for(const s of [-1,1]){
   M.flat(x+s*w/2,.28,-3062,.13,h,cream);M.flat(x,.28,-3062+s*h/2,w,.13,cream);
   if(soccer){
    for(const k of [-1,1])M.box(x+s*w/2,.25,-3062+k*2.7,.15,2.4,.15,cream);
    M.box(x+s*w/2,2.6,-3062,.15,.15,5.55,cream);
   }else M.box(x,.25,-3062+s*4.6,.16,2.52,.16,0x4f5551);
  }
 }
 for(let j=0;j<6;j++)M.box(34,1.64+j*.18,-3062,.05,.04,9.2,j===5?cream:0x4b4842);
}
function createParkLife(scene,city,player,life){
 const dummy=new T.Object3D(),axis=new T.Vector3(0,1,0),dir=new T.Vector3(),paint=new T.Color();
 function batch(geo,count){
  const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.82}),count);
  mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);return mesh;
 }
 const rods=batch(new T.CylinderGeometry(1,1,1,6),3500),balls=batch(new T.SphereGeometry(1,10,7),700),wheels=batch(new T.TorusGeometry(.335,.036,5,20),300);
 function put(mesh,color){
  dummy.updateMatrix();mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,paint.setHex(color));
 }
 function sphere(x,y,z,r,c){
  dummy.position.set(x,y,z);dummy.scale.setScalar(r);dummy.rotation.set(0,0,0);put(balls,c);
 }
 function line(a,b,w,color){
  dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  dummy.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
  dummy.scale.set(w,dir.length(),w);dummy.quaternion.setFromUnitVectors(axis,dir.normalize());put(rods,color);
 }
 const kits=[0xe75439,0x208bcb,0xf7b626,0x8150a1,0x2eb499],skin=[0xe3a977,0x77472d,0xf0bd95,0xa66543],ink=0x202632;
 const cyclists=[],rnd=seeded(725);
 function route(path,count,park){
  const length=path.getLength();
  for(let i=0;i<count;i++)cyclists.push({path,park,length,start:(i+rnd()*.55)/count,speed:4.7+rnd()*3,id:cyclists.length});
 }
 route(parkCircuit,56,true);
 // Rounded city blocks use a curbside lane, with the same direction around each block.
 for(const [i,j] of [[-1,-12],[1,-13],[-3,-16],[0,-9],[2,-19],[-2,-4],[0,5],[-3,9],[-4,-26],[2,-25],[2,-30],[-2,-37],[12,-14],[14,-7],[15,-29],[23,8],[24,17],[24,28],[14,32],[-14,-2],[-25,9],[18,43],[30,-12],[41,-9],[48,-1],[57,-3],[62,-25],[29,13],[33,14],[34,19],[37,24],[10,37],[14,-74],[8,-95],[44,46]]){
  const x=i*154,z=j*102;
  const points=[[8,11],[11,8],[143,8],[146,11],[146,91],[143,94],[11,94],[8,91]].map(([a,b])=>new T.Vector3(x+a,0,z+b));
  const path=new T.CatmullRomCurve3(points,true,'catmullrom',.07);
  if(path.getSpacedPoints(100).every(v=>city.ground(v.x,v.z)===0&&city.obstacle(v.x,v.z,1)<0))route(path,6,false);
 }
 function rider(b,t){
  const u=(b.start+t*b.speed/b.length)%1;
  let x,z,y,angle,fall=0;
  if(b.hit){
   const h=b.hit,age=t-h.t;
   if(age>12){b.hit=null;return}
   const flight=Math.min(age,h.up/6),drift=flight+.3*(1-Math.exp(-4*(age-flight)));
   x=h.x+h.vx*drift;z=h.z+h.vz*drift;
   fall=Math.min(PI*.5,age*5);
   y=h.y+Math.max(0,h.up*flight-6*flight*flight)+.17*Math.sin(fall);angle=h.angle;
  }else{
   const v=b.path.getPointAt(u);
   x=v.x;z=v.z;
   if(Math.abs(x-player.x)>210||Math.abs(z-player.z)>210)return;
   const a=b.path.getTangentAt(u);
   angle=Math.atan2(a.z,a.x);y=b.park?.35:.02;
   const dx=x-player.x,dz=z-player.z,s=Math.sin(player.yaw),c=Math.cos(player.yaw),speed=Math.hypot(player.vx,player.vz);
   if(player.mode===1&&!player.crashed&&Math.abs(player.y-y)<1.7&&speed>1&&Math.abs(dx*c+dz*s)<1.42&&Math.abs(dx*s-dz*c)<2.99){
    b.hit={x,y,z,t,angle,up:Math.min(9,1+speed*.23),vx:player.vx*.45,vz:player.vz*.45};
    player.vx*=.87;player.vz*=.87;life.onPedestrianHit?.();
   }
  }
  if(Math.hypot(x-player.x,z-player.z)>210)return;
  const c=Math.cos(angle),s=Math.sin(angle),cf=Math.cos(fall),sf=Math.sin(fall);
  function pt(f,h,l=0){
   const side=l*cf+h*sf;
   return [x+c*f-s*side,y+h*cf-l*sf,z+s*f+c*side];
  }
  const shirt=kits[b.id%5],tan=skin[b.id%4],seat=pt(-.17,.96),pedal=pt(0,.31),bar=pt(.43,1.05);
  for(const side of [-1,1]){
   const hub=pt(.56*side,.37);
   dummy.position.set(...hub);dummy.scale.setScalar(1);dummy.rotation.set(fall,-angle,0,'YXZ');put(wheels,ink);
   line(hub,pedal,.034,shirt);line(hub,side<0?seat:bar,.036,ink);
   const phase=t*b.speed*1.26,foot=pt(.15*side*Math.cos(phase),.31+.15*side*Math.sin(phase),side*.15);
   const knee=pt(.13+.11*side*Math.sin(phase),.69+.12*side*Math.sin(phase),side*.13);
   line(seat,knee,.098,ink);line(knee,foot,.065,tan);
   line(pt(.09,1.42,side*.18),pt(.43,1.05,side*.24),.057,tan);
  }
  line(seat,bar,.036,shirt);line(seat,pedal,.037,shirt);line(bar,pedal,.036,shirt);
  line(pt(.43,1.05,-.26),pt(.43,1.05,.26),.028,ink);
  line(seat,pt(.09,1.42),.205,shirt);
  sphere(...pt(.18,1.61),.15,tan);sphere(...pt(.17,1.7),.155,0xf6f2e4);
 }
 function games(t){
  if(Math.hypot(player.x,player.z+3062)>330)return;
  for(const volley of [false,true]){
   const cx=volley?34:-34,period=volley?1.7:2.6,q=t/period,phase=q%1;
   const bx=(Math.floor(q)%2?-1:1)*(2*phase-1)*(volley?6:12);
   const bz=-3062+Math.sin(q*PI*.5)*(volley?1.6:5);
   sphere(cx+bx,volley?2.52+10*phase*(1-phase):.41+1.3*phase*(1-phase),bz,.16,volley?0xffcb42:0xffffff);
   for(const side of [-1,1])for(let j=-1;j<=1;j++){
    const x=cx+side*((volley?6:12)+.5*j+Math.sin(phase*PI)*(volley?.55:3)),z=bz+j*(volley?2.3:5);
    const jump=volley&&j===0?.32*Math.max(0,1-Math.abs(x-cx-bx)):0;
    const y=.29+jump,tan=skin[j+2],hip=[x,y+.92,z],shoulder=[x,y+1.46,z];
    line(hip,shoulder,.21,side<0?0xcd3639:0x2567c2);sphere(x,y+1.69,z,.17,tan);
    for(const k of [-1,1]){
     const swing=Math.sin(t*8+j)*k;
     line(hip,[x+swing*.23,y,z+k*.15],.091,ink);
     line([x,y+1.44,z+k*.19],[x-side*(volley?.37:swing*.27),y+(volley?2.02:1),z+k*.25],.066,tan);
    }
   }
  }
 }
 // Reuse the park figures and bike lanes. Only nearby paths need animation.
 const paths=metroSights.filter(a=>parkLots.has(a.i+','+a.j));
 function athlete(x,y,z,dx,dz,phase,id,shirt,running=false){
  const len=Math.hypot(dx,dz)||1,c=dx/len,s=dz/len;
  const step=Math.sin(phase)*(running?.49:.27),face=skin[id%4];
  y+=Math.abs(step)*.13;
  const pt=(u,h,v=0)=>[x+c*u-s*v,y+h,z+s*u+c*v];
  const hip=pt(0,.85),neck=pt(.065,1.43);
  line(hip,neck,.204,shirt);
  sphere(...pt(.07,1.63),.17,face);
  sphere(...pt(.025,1.73),.153,id%3?0x352721:0x92684e);
  for(const k of [-1,1]){
   const reach=k*step;
   const foot=pt(reach,.07+.18*Math.max(0,Math.cos(phase)*k),k*.118);
   const knee=pt(reach*.56+.086,.45,k*.118);
   line(pt(0,.85,k*.104),knee,.102,ink);
   line(knee,foot,.078,running?face:ink);
   sphere(...foot,.103,running?0xfffaf2:ink);
   const elbow=pt(-reach*.46,1.11,k*.235);
   line(pt(.055,1.4,k*.19),elbow,.085,shirt);
   line(elbow,pt(.1-reach*.8,running?1.15:.87,k*.245),.066,face);
  }
 }
 function visitors(t){
  for(const a of paths){
   const x=a.x+77,z=a.z+51,k=a.kind;
   if(Math.abs(player.x-x)>289||Math.abs(player.z-z)>255)continue;
   const y=upland(x,z);
   if(k==='fieldPark'){
    // A six-a-side scrimmage. Each pass reaches the next player at foot height.
    const q=t/2.9,step=Math.floor(q),u=q-step;
    function runner(i){
     const side=i%2?1:-1;
     return [x+side*(i>=10?42:13+7*Math.cos(t*.37+i*2)),z+(i>=10?0:Math.floor(i/2)-2)*8+3*Math.sin(.64*t+i)];
    }
    const [ax,az]=runner(step%10),[bx,bz]=runner((step+1)%10);
    const X=ax+(bx-ax)*u,Z=az+(bz-az)*u;
    sphere(X,y+.34+5*u*(1-u),Z,.15,0xf9f6db);
    for(let i=0;i<12;i++){
     const [rx,rz]=runner(i);
     athlete(rx,y+.2,rz,X-rx||.01,Z-rz,t*8+i,i,i%2?0xe84736:0x1264cc,true);
    }
    continue;
   }
   for(let i=0;i<14;i++){
    const dir=i%2?1:-1,jog=i%5===0,along=i%3!==0||k==='beach'||k==='marsh';
    const start=k==='garden'?10:k==='meadow'?12:1,span=(along?67:39)-start;
    const d=(t*(jog?3.45:1.1+i*.055)+i*23)%(span*2),sign=(d<span?1:-1)*dir;
    const u=(start+Math.min(d,2*span-d))*dir,v=(i%4-1.5)*.66;
    const h=k==='marsh'&&u<0&&u>-58?.51:.15;
    athlete(x+(along?u:v),y+h,z+(along?v:u)+(k==='beach'?15:0),along?sign:0,along?0:sign,t*(jog?9:5.5)+i,i,kits[i%5],jog);
   }
  }
 }
 return function(t){
  for(const mesh of [rods,balls,wheels])mesh.count=0;
  for(const b of cyclists)rider(b,t);
  games(t);visitors(t);
  for(const mesh of [rods,balls,wheels])if(mesh.count){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
 };
}
