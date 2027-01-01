'use strict';
// The Village, Lower Manhattan, and the Lake use the same streets and terrain
// as the rest of the city. Plaza paths, stairs and parks are open to walkers.
function sculptBlock(b){
 const {i,j}=b;
 if((i===-1||i===-2)&&j>=-16&&j<=-14)return buildTimesSquare;
 if(i===0&&j===-6||i===1&&j===-14)return buildClassic;
 if((i===11||i===12)&&j>=8&&j<=11)return buildDumbo;
 if(i===0&&j===-7)return madisonPark;
 if(i===-1&&j===0)return buildWashingtonSquare;
 if((i===0||i===1)&&j>=8&&j<=10)return buildChinatown;
 if(i>=-2&&i<=1&&j>=-29&&j<=-24)return landscapeLake;
}
function roundFloor(M,x,z,y,r,c,n=48){
 for(let i=0;i<n;i++){
  let a=i*TAU/n,b=(i+1)*TAU/n;
  M.quad([x,y,z],[x+r*Math.cos(b),y,z+r*Math.sin(b)],[x+r*Math.cos(a),y,z+r*Math.sin(a)],[x,y,z],c,-1,1,1,[0,1,0])
 }
}
function streetBench(breakable,x,z,side=1){
 const ob=breakable(x,.2,z,2.53,.68,1.06,8,M=>benchModel(M,0,0,side,-.2));
 ob.bench={face:[0,-side],half:1.26,top:.5};
}
function benchModel(M,x,z,side,offset){
 const iron=0x343a32,oak=0x875934;
 for(let j of [-.92,.92]){
  for(let k of [-.24,.24])M.box(x+j,.2+offset,z+k,.082,.51,.084,iron);
  M.box(x+j,.65+offset,z+.265*side,.07,.61,.075,iron);
 }
 for(let n=0;n<5;n++)M.box(x,.67+offset,z-.28+.14*n,2.53,.064,.12,oak);
 for(let n=0;n<3;n++)M.box(x,.825+.153*n+offset,z+.281*side,2.53,.118,.073,oak);
}
function oldLamp(M,x,z){
 M.tube(x,.2,z,.275,.38,.18,0x293330,8);M.tube(x,.58,z,.085,3.46,.069,0x293330,7);
 M.tube(x,4,z,.16,.15,.27,0x222b27,8);M.tube(x,4.15,z,.235,.51,.3,0xffebc1,8,-6);
 M.tube(x,4.66,z,.356,.18,.055,0x283531,8);M.tube(x,4.84,z,.065,.21,.02,0x283531,6);
}
function buildWashingtonSquare({M,trees,collider,updates,scene,breakable},b){
 const x=b.x+77,z=b.z+21.5,marble=0xe1d5bb,shadow=0xab9981,high=0xffefcf;
 const box=(dx,bottom,dz,w,h,d,col=marble)=>M.box(x+dx,bottom,z+dz,w,h,d,col);
 M.flat(x,.215,51,133,81,0x668142,-5);
 M.flat(x,.23,51,17.6,81,0xcab697);M.flat(x,.24,61,133,9.6,0xcab697);
 roundFloor(M,x,61,.251,24,0xd1bfa4);roundFloor(M,x,61,.27,18,0x988978);roundFloor(M,x,61,.28,17.1,0xd8c3aa);
 roundFloor(M,x,z,.274,14.8,0xcdbda7);
 const R=5.45,H=9.47,d=2.59;
 for(let s of [-1,1]){
  let a=s*8.55;
  collider(x+a,z,6.35,5.65,22.75);
  box(a,.26,0,6.7,.55,6.02,shadow);box(a,.8,0,6.44,.68,5.8,high);
  box(a,1.48,0,6.16,14.92,5.18);
  for(let j=0;j<15;j++)box(a,j*.91+1.5,0,6.2,.055,5.24,0xc3b69e);
  box(a,9.14,0,6.3,.45,5.55,high);
  for(let face of [-1,1]){
   for(let l of [-1,1]){
    let u=a+l*2.21;
    M.tube(x+u,1.54,z+face*2.66,.47,14.58,.397,0xe2d4b8,10);
    box(u,1.35,face*2.67,1.08,.55,1.1,high);box(u,15.6,face*2.67,1.16,.57,1.1,high);
   }
   box(a,4.55,face*2.73,3.42,.6,1.25,high);
   box(a,5.15,face*2.76,2.4,.6,.93,shadow);
   // Shallow sculptural niches beside the arch.
   M.tube(x+a,5.75,z+face*2.77,1.04,3.27,.67,marble,7);
   M.tube(x+a,8.97,z+face*2.78,.48,.78,.34,high,8);
   box(a,10.2,face*2.66,3.44,.36,.54,high);
  }
 }
 for(let j=0;j<33;j++){
  const A=j*PI/33,B=(j+1)*PI/33;
  const arc=(a,u,v)=>[x+Math.cos(a)*u,H+Math.sin(a)*u,z+v];
  const y=16.46;
  for(let s of [-1,1]){
   let a=arc(A,R,s*d),b=arc(B,R,s*d);
   M.quad(a,b,[b[0],y,b[2]],[a[0],y,a[2]],marble,-1,1,1,[0,0,s]);
   M.quad(arc(A,R,s*2.82),arc(B,R,s*2.82),arc(B,R+.68,s*2.82),arc(A,R+.68,s*2.82),j%2?high:0xe8d9bd,-1,1,1,[0,0,s]);
  }
  M.quad(arc(A,R,-d),arc(B,R,-d),arc(B,R,d),arc(A,R,d),shadow)
 }
 box(0,16.23,0,23.81,.85,6.42,high);box(0,17.08,0,23.2,1.01,6,shadow);
 for(let j=-13;j<=13;j++)box(j*.87,17.24,0,.46,.73,6.3,high);
 box(0,18,0,24.32,.72,6.72,high);box(0,18.72,0,22.9,3.54,5.66);
 box(0,22.26,0,23.61,.46,6.27,high);
 for(let f of [-1,1])for(let i=-3;i<=3;i++){box(i*3.12,19.12,f*2.86,2.85,2.54,.18,0xbfb199);box(i*3.12,19.22,f*2.98,2.65,2.31,.11,marble)}
 for(let f of [-1,1])for(let a of [14,25,42,55]){
  let off=a*f;
  for(let i=0;i<4;i++)trees.push([x+off+Math.sin(i*3.39+off)*3.8,17+21.9*i+Math.cos(off)*3,7.5+3*(i%2)])
 }
 for(let s of [-1,1])for(let n=0;n<4;n++){
  streetBench(breakable,x+s*(17+n*8.5),54,-1);streetBench(breakable,x+s*(17+n*8.5),68,1);
  oldLamp(M,x+s*(20+n*11),n%2?56:66)
 }
 // Circular fountain, with a low granite rim and a moving spray.
 const fz=61;
 M.tube(x,.23,fz,11.3,.46,11.3,0x978679,56);M.tube(x,.69,fz,11.53,.2,11.53,0xd7c7b3,56);
 roundFloor(M,x,fz,.903,10.76,0x5ba5ab,56);M.tube(x,.91,fz,1.08,.52,.45,0x928674,14);
 collider(x,fz,19,19,1.31);
 const drops=new T.BufferGeometry(),pos=new Float32Array(3*350);
 drops.setAttribute('position',new T.BufferAttribute(pos,3));
 const water=new T.Points(drops,new T.PointsMaterial({size:.114,color:0xecfcff,transparent:true,opacity:.85,depthWrite:false}));
 water.frustumCulled=false;scene.add(water);
 updates.push((time,p)=>{
  water.visible=Math.hypot(p.x-x,p.z-fz)<320;if(!water.visible)return;
  for(let i=0;i<350;i++){
   const h=(i*.0161+time*(i%4===0?.49:.71))%1,a=i*2.39996,w=h*(i%4===0?1.3:6.4);
   pos[i*3]=x+w*Math.cos(a);pos[3*i+1]=1.43-h*.51+4*h*(1-h)*(i%4===0?4.6:1.93);pos[i*3+2]=fz+w*Math.sin(a)
  }drops.attributes.position.needsUpdate=true;
 });
}
function chinatownSigns(scene){
 const cvs=document.createElement('canvas');cvs.width=2048;cvs.height=1024;
 const g=cvs.getContext('2d'),items=[
  ['金 龍 茶 樓','GOLDEN DRAGON TEA HOUSE','#ac2829'],['永 安 藥 房','WING ON HERBAL SHOP','#116750'],['新 記 餅 家','SUN KEE BAKERY','#d9ab54'],['南 華 海 鮮','SOUTH CHINA SEAFOOD','#891f27'],
  ['東 方 書 店','EASTERN BOOKS','#22424e'],['福 星 麵 家','LUCKY STAR NOODLES','#a32b24'],['四 季 鮮 果','FOUR SEASONS MARKET','#2f6a50'],['茉 莉 花 茶','JASMINE TEA','#6c2531']
 ];
 for(let j=0;j<8;j++){
  let x=(j%2)*1024,y=Math.floor(j/2)*256;g.fillStyle=items[j][2];g.fillRect(x,y,1024,256);
  g.strokeStyle='#ffdd91';g.lineWidth=5;g.strokeRect(x+10,y+10,1004,236);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=j==2?'#761f22':'#fff0bc';g.font='bold 126px "PingFang TC","Noto Sans CJK TC",sans-serif';
  g.fillText(items[j][0],x+512,y+96,935);g.font='bold 44px Arial';g.fillText(items[j][1],x+512,y+201,960)
 }
 const tex=new T.CanvasTexture(cvs);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const geo=new T.BufferGeometry(),p=[],uv=[],idx=[],group=new T.Group();scene.add(group);
 const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),mesh=new T.Mesh(geo,mat);group.add(mesh);
 return {group,add(x,z,w,h,j,face){
  let i=p.length/3,u=(j%2)*.5,v=1-(Math.floor(j/2)+1)*.25,a=z+face*w/2,b=z-face*w/2;
  p.push(x,3.4,a,x,3.4,b,x,3.4+h,b,x,3.4+h,a);
  uv.push(u,v,u+.5,v,u+.5,v+.25,u,v+.25);idx.push(i,i+1,i+2,i,i+2,i+3);
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
 }};
}
function buildChinatown(context,b){
 const {scene,M,trees,updates,collider}=context,{i,j,x,z}=b,sign=i===0?1:-1;
 let dir=x+(sign===1?DX-17:17),front=dir+sign*.16;
 const rng=seeded(33541+i*3321+j);
 if(!context.shopSigns){
  const signs=context.shopSigns=chinatownSigns(scene);
  updates.push((t,p)=>signs.group.visible=Math.hypot(p.x-154,p.z-966)<680);
 }
 const iron=0x282e31;
 for(let k=0;k<5;k++){
  let mid=z+23.76+k*13.63,h=16+Math.floor(rng()*4)*3.67,cx=dir-sign*17.5;
  const brick=[7,9,10,13,14][Math.floor(rng()*5)],type=(i*5+j*2+k)%8;
  M.box(cx,.19,mid,35,4.56,13.56,0xe5e5df,16+type,0x757778);
  M.box(cx,4.75,mid,35,h-4.75,13.56,0xf3eae3,brick,0x786f6a,33);
  collider(cx,mid,35,13.56,h);
  M.box(cx,h,mid,35.8,.48,13.78,0x654c40);M.box(cx,h+.48,mid,35.23,.34,13.63,0xb2997d);
  M.box(front,3.31,mid,.56,3.25,13.48,0x473932);
  context.shopSigns.add(front+sign*.296,mid,13.18,3.01,type,sign);
  for(let v=0;v<9;v++){
   let col=v%2?0xf5dba4:[0xb53528,0x2e5e45,0x94301f][type%3];
   M.box(front+sign*.9,3.05,mid-5.97+v*1.493,1.85,.26,1.5,col);
   M.box(front+sign*1.76,2.80,mid-5.97+v*1.493,.14,.32,1.5,col);
  }
  for(let q=7.79;q<h-1;q+=3.68){
   M.box(front+sign*.73,q,mid,1.42,.13,6.2,iron);
   M.box(front+sign*1.42,q+.9,mid,.067,.067,6.2,iron);
   for(let n=-6;n<=6;n++)M.box(front+sign*1.41,q+.13,mid+n*.5,.04,.79,.041,iron);
   for(let f of [-.48,.48])M.box(front+sign*1.21,q,mid+1.69+f,.084,3.68,.082,iron);
   for(let f=0;f<9;f++)M.box(front+sign*1.22,q+f*.395,mid+1.69,.069,.043,.99,iron)
  }
  if(k%2==0){
   M.box(cx,h,mid,3,2.9,3,0x373c3c);M.tube(cx,h+2.9,mid,2.85,4.1,2.85,0x71503b,10);M.tube(cx,h+7,mid,3.17,1.56,.13,0x453b37,10)
  }
 }
 for(let k=0;k<3;k++){
  let w=66,d=21.9,cx=dir-sign*75,cz=z+27.9+k*23.24,h=18.5+Math.floor(rng()*5)*3.65;
  M.box(cx,.19,cz,w,4.41,d,0xffffff,19+k,0x867e77);M.box(cx,4.6,cz,w,h-4.6,d,0xf1e2d1,[9,7,10][k],0x897e79);
  collider(cx,cz,w,d,h);M.box(cx,h,cz,w+.9,.58,d+.78,0x725546)
 }
 if(i===0){
  for(let l=0;l<4;l++){
   let dz=z+22+l*19.3;
   const sag=a=>7.42+2.69*a*a;
   for(let k=-8;k<=8;k++){
    let x=154+k*1.91,y=sag(k/8),sz=k%3==0?1.21:.92;
    if(k<8){
     let h=sag((k+1)/8);
     M.quad([x,y,dz],[x+1.91,h,dz],[x+1.91,h+.042,dz],[x,y+.042,dz],0x403d36);
    }
    M.tube(x,y-.43,dz,.045,.45,.045,0x62382b,4);
    M.tube(x,y-.56,dz,.205*sz,.15,.165*sz,0xe6b64a,6);
    M.tube(x,y-.84*sz,dz,.427*sz,.34*sz,.19*sz,0xd91e1a,8);
    M.tube(x,y-1.09*sz,dz,.42*sz,.28*sz,.428*sz,0xff3d19,8);
    M.tube(x,y-1.38*sz,dz,.183*sz,.3*sz,.428*sz,0xca1b19,8);
    M.tube(x,y-1.48*sz,dz,.192*sz,.104*sz,.198*sz,0xffb435,6);
    M.tube(x,y-1.83*sz,dz,.041,.35*sz,.055,0xffb42d,4);
   }
  }
 }
}
const lakeZ=-2630;
function lakeWidth(z){
 let t=(z-lakeZ)/187;if(Math.abs(t)>=1)return 0;
 return (26+143*(1-Math.exp(-t*t*9.7)))*Math.sqrt(1-t*t)*(1+.067*Math.sin(14*t)+.05*Math.sin(23*t))
}
function lakeGround(x,z){
 if(Math.abs(x)>211||Math.abs(z-lakeZ)>190)return null;
 if(Math.abs(z-lakeZ)<3.4&&Math.abs(x)<39)return .32+3.55*(1-x*x/(39*39));
 if(Math.abs(x)<lakeWidth(z))return -3;
 return .24;
}
function landscapeLake(ctx,b){
 const {scene,trees,M,updates,breakable}=ctx;
 let lo=b.i===-2?10:0,hi=b.i===1?10:0;
 M.flat(b.x+(DX+lo-hi)/2,.214,b.z+51,DX-lo-hi,102,0x6b8c4d,-5);
 let rand=seeded(18023+b.i*57+b.j*131);
 for(let n=0;n<49;n++){
  let x=b.x+lo+rand()*(DX-hi-lo),z=b.z+rand()*DZ;
  if(Math.abs(x)<lakeWidth(z)+14||Math.abs(z-lakeZ)<8||Math.abs(x)>287||Math.abs(z-lakeZ)<35&&Math.abs(x)<92)continue;
  trees.push([x,z,6+rand()*9.5]);
 }
 if(ctx.lake)return;ctx.lake=true;
 let vertices=[],indices=[],bank=0xa3987c,paving=0xcbb895;
 let path=(x,z,x1,z1,w,y,col)=>{
  let a=Math.atan2(x1-x,z1-z),dx=Math.cos(a)*w,dz=-Math.sin(a)*w;
  M.quad([x-dx,y,z-dz],[x+dx,y,z+dz],[x1+dx,y,z1+dz],[x1-dx,y,z1-dz],col,-1,1,1,[0,1,0]);
 };
 for(let i=0;i<=124;i++){
  const z=lakeZ-187+i*374/124,w=lakeWidth(z),Z=z+374/124,W=lakeWidth(Z);
  vertices.push(-w,.265,z,w,.265,z);
  if(i===124)break;
  let n=i*2;indices.push(n,n+2,n+1,n+1,n+2,n+3);
  for(let s of [-1,1]){
   path(w*s,z,W*s,Z,1.24,.31,bank);
   path((w+6)*s,z,(W+6)*s,Z,2.18,.285,paving)
  }
 }
 const lake=new T.BufferGeometry();lake.setAttribute('position',new T.Float32BufferAttribute(vertices,3));lake.setIndex(indices);
 const water=new T.Mesh(lake,new T.ShaderMaterial({uniforms:{uTime:{value:0}},side:T.DoubleSide,
  vertexShader:`varying vec3 world;void main(){world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 world; uniform float uTime;
   void main(){vec2 p=world.xz;float t=uTime;
    float rip=sin(p.y*8.+sin(p.x*3.+t*.87)*.7+t*1.46)+.73*sin(p.y*13.37+p.x*2.2-t*1.62)+sin(p.y*4.29-p.x*.69+t*.82);
    vec3 n=normalize(vec3(.034*rip,1.,.049*rip));
    vec3 v=normalize(cameraPosition-world);float fres=pow(1.-abs(dot(v,n)),3.);
    vec3 col=mix(vec3(.156,.382,.387),vec3(.432,.599,.641),fres);
    col+=.032*rip+.035*sin(p.x*.071+p.y*.062);
    col+=vec3(.95,.87,.66)*pow(max(dot(reflect(-v,n),normalize(vec3(-.94,.145,-.32))),0.),226.);
    gl_FragColor=vec4(mix(col,vec3(.68,.76,.84),smoothstep(410.,3800.,distance(world,cameraPosition))),1.);}`}));
 scene.add(water);updates.push(t=>water.material.uniforms.uTime.value=t);
 // Bow Bridge's low elliptical span and looped cast iron parapets.
 const trim=0xe3d8ba,iron=0x555946,wood=0x95795d;
 const y=x=>.32+3.55*(1-x*x/(39*39));
 const rib=(a,b,low,high,z,c)=>{
  M.quad([a,y(a)+low,z],[b,y(b)+low,z],[b,y(b)+high,z],[a,y(a)+high,z],c,-1,1,1,[0,.4,Math.sign(z-lakeZ)*.92])
 };
 for(let i=0;i<64;i++){
  let x=-39+i*78/64,X=x+78/64;
  M.quad([x,y(x),lakeZ+3.4],[X,y(X),lakeZ+3.4],[X,y(X),lakeZ-3.4],[x,y(x),lakeZ-3.4],i%2?wood:0xa1896b);
  for(let s of [-1,1]){
   const z=lakeZ+s*3.39;
   rib(x,X,-.62,.16,z,trim);rib(x,X,-.44,-.21,z+s*.03,iron);
   rib(x,X,1.09,1.19,z,trim);rib(x,X,.24,.33,z,trim);
   M.box(x,y(x)+.09,z,.099,1.11,.15,trim);
   let cx=(x+X)/2;
   for(let k=0;k<10;k++){
    let p=(l,r)=>[cx+Math.cos(l*TAU/10)*r*1.24,y(cx)+.697+Math.sin(l*TAU/10)*r,z];
    M.quad(p(k,.343),p(k+1,.343),p(k+1,.397),p(k,.397),trim,-1,1,1,[0,.25,s]);
   }
   if(i%12===2){
    M.box(x,y(x),z,.44,1.41,.5,trim);M.tube(x,y(x)+1.41,z,.2,.48,.52,0xdfd4bd);
    M.tube(x,y(x)+1.89,z,.52,.28,.19,0x65803f);M.tube(x,y(x)+2.17,z,.28,.17,.055,0xf7647b)
   }
  }
 }
 for(let s of [-1,1]){
  path(38*s,lakeZ,298*s,lakeZ,3.34,.26,paving);
  for(let k=0;k<8;k++){
   let x=(46+k*25)*s;
   oldLamp(M,x,lakeZ-4.2);streetBench(breakable,x,lakeZ+4.6);
  }
 }
 // Empty wooden rowboats moored along the lakeshore.
 for(let i=0;i<6;i++){
  const x=[-71,-76,-81,35,22,12][i],z=lakeZ+[-111,-107,-103,74,81,93][i];
  M.box(x,.36,z,1.7,.23,4.41,0x644632);
  for(let s of [-1,1])M.box(x+s*.8,.46,z,.12,.38,4.77,0xb88a5a);
  for(let j=-1;j<=1;j++)M.box(x,.68,z+j*1.33,1.71,.15,.39,0x9c754e);
 }
}
function madisonPark({M,trees,breakable},b){
 M.flat(77,.228,-663,134,82,0x6d9149,-5);
 M.flat(77,.243,-663,134,7.4,0xd5bd9f);
 M.flat(77,.245,-663,12.5,82,0xd5bd9f);
 roundFloor(M,77,-663,.26,18,0xc9b9a1);
 let r=seeded(7816);
 for(let i=0;i<48;i++){
  let x=18+r()*118,z=-699+r()*71;
  if(Math.abs(x-77)>25&&Math.abs(z+663)>8)trees.push([x,z,7+r()*8]);
 }
 for(let side of [-1,1])for(let j=0;j<4;j++){
  streetBench(breakable,77+side*(21+j*10),-668,-1);oldLamp(M,77+side*(21+j*10),-658);
 }
}
