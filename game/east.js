'use strict';
const islandRamp={x:1155,start:-2033,end:-1836,width:20};
function rampHeight(x,z){
 const r=islandRamp;
 if(Math.abs(x-r.x)>r.width/2||z<r.start-8||z>r.end)return null;
 const t=clamp((z-r.start-7)/(r.end-r.start-7),0,1);
 return .2+35.8*(1-t*t*(3-2*t));
}
function buildIslandRamp(M){
 const {x,start,end,width}=islandRamp;
 for(let n=0;n<40;n++){
  const a=mix(start,end,n/40),b=mix(start,end,(n+1)/40),h=rampHeight(x,a)+.035,k=rampHeight(x,b)+.035;
  const strip=(left,right,up,color)=>M.quad([x+left,h+up,a],[x+left,k+up,b],[x+right,k+up,b],[x+right,h+up,a],color);
  strip(-width/2,width/2,0,0x53565a);if(n%2===0)strip(-.12,.12,.035,0xf3c460);
  for(const side of [-1,1]){
   const edge=x+side*width/2;
   if(a<start+8)continue;
   M.quad([edge,h-1,a],[edge,k-1,b],[edge,k+.7,b],[edge,h+.7,a],0xa3a4a1);
   if(n%8===4&&h>4)M.box(edge-side,0,a,1.7,h,2.1,0x858884);
  }
 }
}
function addEasternBlocks(blocks){
 const set=(i,j,fn)=>blocks.set(i+','+j,({M,collider,scene,updates},b)=>fn(M,collider,scene,b.x+77,b.z+51,updates));
 for(let j=-23;j<=-17;j++)set(7,j,(M,col,scene,x,z)=>{
   for(const side of [-1,1]){
    const px=x+side*42,h=j===-17?13:22+Math.abs(j%4)*7;
    if(Math.abs(z+2040)<52)continue;
    M.box(px,.2,z,37,h,57,j%2?0xb69c89:0xd0c5ac,j%2?7:6);col(px,z,37,57,h);
    M.box(px,h,z,22,2.8,29,0x888b86);
   }
   M.flat(x,.24,z,14,102,0x53565a);
 });
 for(let j=-29;j<=-26;j++)set(34,j,(M,col,scene,x,z)=>{
   for(let k=0;k<5;k++){const px=x-48+k*24,h=12+(k*11-j*3)%23;
    const center=j===-26?z-6:z;M.box(px,.2,center,22,h,58,0xd3b9a8,6+k%4);col(px,center,22,58,h);
    M.box(px,.3,center+30,22,4,3,0xffffff,16+k);col(px,center+30,22,3,4.3);
   }
 });
 set(29,-23,(M,col,scene,x,z)=>{
   M.flat(x,.25,z,126,74,0x76916c);M.tube(x,.3,z,27,.6,27,0x77a8ae,48);
   M.tube(x,1,z,3,8,5,0xbac3c6,12);
   const globe=new T.Group();globe.position.set(x,23,z);globe.rotation.z=.41;scene.add(globe);
   const steel=new T.MeshPhongMaterial({color:0xc4cccb,shininess:95});
   function ring(radius,y,rotation){const hoop=new T.Mesh(new T.TorusGeometry(radius,.23,5,60),steel);hoop.rotation.set(...rotation);hoop.position.y=y;globe.add(hoop)}
   for(let n=-3;n<=3;n++){const a=n*Math.PI/8;ring(15*Math.cos(a),15*Math.sin(a),[Math.PI/2,0,0])}
   for(let n=0;n<10;n++)ring(15,0,[0,n*Math.PI/10,0]);
   for(let n=0;n<3;n++)ring(18+n,0,[.7+n*.38,.35,n*.7]);
   col(x,z,6,6,8);
 });
 set(30,-23,(M,col,scene,x,z)=>{
   M.flat(x,.25,z,124,76,0x78916d);
   for(let n=0;n<16;n++){const a=n*TAU/16,px=x-21+32*Math.cos(a),pz=z+21*Math.sin(a);
    M.tube(px,.3,pz,1.4,15,1.2,0xaeaba1,10);col(px,pz,2.7,2.7,15);
    M.box(px,15,pz,9,1.2,6,0xd4ac50)}
   for(const [dx,dz,h] of [[28,-14,35],[44,1,45],[30,19,54]]){
    M.tube(x+dx,.3,z+dz,2,h,2,0xa49f94,16);
    M.tube(x+dx,h,z+dz,6,2.4,7,0xdbbd72,24);col(x+dx,z+dz,4,4,h);
   }
 });
 for(let i=29;i<=30;i++)set(i,-24,(M,col,scene,x,z,updates)=>{
   function court(px,pz){
    addTennisMatch(scene,updates,px,pz);
    if(i===30){
      const fans=[];for(const side of [-1,1])for(let n=-5;n<=5;n++)fans.push([n*1.25,.45,side*9]);
      for(const side of [-1,1])M.box(px,.3,pz+side*9,14,.35,.85,0x586873);
      crowd(scene,px,pz,fans);
    }
    M.flat(px,.32,pz,31,17,0x62856b);M.flat(px,.35,pz,23.8,11,0x386aa1);
    for(const side of [-1,1]){M.flat(px+11.9*side,.38,pz,.17,11,0xf2efda);for(const w of [4.1,5.5])M.flat(px,.38,pz+side*w,23.8,.14,0xf2efda);M.flat(px+6.4*side,.38,pz,.14,8.2,0xf2efda)}
    M.flat(px,.38,pz,12.8,.14,0xf2efda);M.box(px,.4,pz,.12,.9,11.7,0xddddce);
   }
   if(i===30){for(const dx of [-45,0,45])for(const dz of [-22,0,22])court(x+dx,z+dz);return}
   court(x,z);const fans=[];buildAisle(M,x,z+15,27,.33);
   for(let n=0;n<64;n++){if(n>=14&&n<=17)continue;const point=(a,r,h)=>[x+55*r*Math.cos(a),h,z+34*r*Math.sin(a)];
    const a=n*TAU/64,b=(n+1)*TAU/64;
    for(let t=0;t<12;t++){const r=.42+t*.05,h=.4+t*1.35;if(t%3===0)fans.push([55*(r+.025)*Math.cos(a),h+1.1,34*(r+.025)*Math.sin(a)]);M.quad(point(a,r,h),point(b,r,h),point(b,r+.05,h+1.35),point(a,r+.05,h+1.35),t%4?0x344e70:0xadb1ac)}
    M.quad(point(a,1,0),point(b,1,0),point(b,1,17),point(a,1,17),0x616973);
    const [cx,,cz]=point(a,1,0);col(cx,cz,4,4,17);
   }
   crowd(scene,x,z,fans);
   for(const side of [-1,1])M.box(x,19,z+side*25,83,2,15,0xcbd1cf);
 });
}

// A rally in court coordinates. Each player tracks the next return and meets it at the baseline.
function addTennisMatch(scene,updates,x,z){
 const group=new T.Group();group.position.set(x,.4,z);scene.add(group);
 const sphere=new T.SphereGeometry(1,10,8),box=new T.BoxGeometry(1,1,1);
 const ring=new T.TorusGeometry(1,.095,6,16);
 function part(parent,geometry,color,px,py,pz,sx,sy,sz){
   const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({color}));
   mesh.position.set(px,py,pz);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh;
 }
 function athlete(side,color){
   const body=new T.Group();group.add(body);body.position.x=side*10.4;body.rotation.y=side>0?Math.PI:0;
   const skin=side>0?0xaa7253:0xd7a580;
   part(body,sphere,skin,0,1.58,0,.15,.18,.15);
   part(body,sphere,0xf2eee0,.04,1.70,0,.19,.075,.15);
   part(body,sphere,color,0,1.15,0,.16,.32,.23);
   part(body,box,0x26374b,0,.82,0,.29,.23,.4);
   const legs=[-.115,.115].map(offset=>{
     const hip=new T.Group();body.add(hip);hip.position.set(0,.77,offset);
     part(hip,box,skin,0,-.34,0,.13,.67,.13);
     part(hip,box,0xf1eee5,.05,-.69,0,.27,.11,.15);return hip;
   });
   part(body,sphere,skin,.07,1.12,-.24,.095,.24,.08);
   const arm=new T.Group();body.add(arm);arm.position.set(.08,1.32,.2);
   part(arm,sphere,skin,.22,-.13,.05,.25,.09,.085);
   part(arm,box,0x36393d,.54,-.14,.05,.33,.045,.045);
   part(arm,ring,0xf68944,.85,-.14,.05,.23,.29,.2);
   for(const q of [-.1,0,.1]){
     part(arm,box,0xbbbdbc,.85+q,-.14,.05,.009,.46,.009);
     part(arm,box,0xbbbdbc,.85,-.14+q,.05,.37,.009,.009);
   }
   return {body,arm,legs};
 }
 const players=[athlete(-1,0x38b8ae),athlete(1,0xe16765)];
 const ball=part(group,sphere,0xe8ff31,0,1,0,.089,.089,.089);
 const seed=Math.abs(Math.sin(x*1.73+z*2.31)),duration=1.46+.3*seed;
 const target=n=>3.2*Math.sin(n*2.13+seed*21);
 updates.push((time,p)=>{
   group.visible=Math.hypot(p.x-x,p.z-z)<400;if(!group.visible)return;
   const phase=time/duration+seed*17,n=Math.floor(phase),f=phase-n;
   const hitter=n%2,side=hitter===0?-1:1,start=target(n),end=target(n+1);
   const bounce=.76;
   const h=f<bounce?mix(1.16,.09,f/bounce)+2.45*Math.sin(Math.PI*f/bounce):
     mix(.09,1.16,(f-bounce)/(1-bounce))+.20*Math.sin(Math.PI*(f-bounce)/(1-bounce));
   ball.position.set(side*9.47*(1-2*f),h,mix(start,end,f));
   players.forEach(({body,arm,legs},index)=>{
     const receiving=index!==hitter,progress=f*f*(3-2*f);
     body.position.z=(receiving?mix(target(n-1),end,progress):start)-(index===0?.25:-.25);
     arm.rotation.y=receiving?.8*Math.sin(Math.PI*f):-1.1*Math.sin(Math.PI*Math.min(1,f*3));
     const stride=receiving?Math.sin(f*4*Math.PI)*Math.sin(f*Math.PI)*.42:0;
     legs[0].rotation.x=stride;legs[1].rotation.x=-stride;
   });
 });
}
