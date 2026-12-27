'use strict';
function riversidePlace(full){
 const x=full?-964:-720,z=full?1032:-2771;
 return {name:'90 Riverside Drive',area:'Upper West Side · West 81st St',x,z:z-10,fresh:true,
 views:[[x-41,z-10,PI/2,-.19],[full?-1005:-766,z+30,0,0,0,.32],[x-51,z+32,.87,.43,58]]};
}

function buildRiverside(M,scene,collider,full){
 const {x,z}=riversidePlace(full),rand=seeded(9081);
 const brick=0x77493e,stone=0xc6b8a4,cap=0xdedbd2,iron=0x363738;
 const box=(u,y,v,w,h,d,c)=>M.box(x+u,y,z+v,w,h,d,c);
 // Street wing and three returns around two light courts.
 for(const [u,v,w,d] of [[0,0,64,20],[-25,-20,14,20],[25,-20,14,20],[0,-18,12,16]]){
  box(u,0,v,w,46,d,brick);
  box(u,0,v,w+.24,4.7,d+.24,stone);
  for(const h of [4.7,38.4,41.6,45.8])box(u,h,v,w+.65,.35,d+.65,stone);
  box(u,46.15,v,w,.16,d,cap);
  collider(x+u,z+v,w,d,46.4);
 }
 const glass=[0x304151,0x485966,0x26303a,0x889193,0x384650];
 function face(u,v,angle,count,spacing){
  const a=Math.round(Math.cos(angle)),b=Math.round(Math.sin(angle));
  function panel(t,y,w,h,d,c,out=0){
   box(u+a*t+b*out,y,v-b*t+a*out,a?w:d,h,a?d:w,c);
  }
  for(let i=0;i<count;i++){
   const t=(i-(count-1)/2)*spacing,accent=count===13&&(i===4||i===8);
   if(accent)panel(t,5,4.5,40.8,.38,0xaa9989);
   for(let j=0;j<14;j++){
    if(j===0&&angle===-PI/2&&Math.abs(t-10)<3)continue;
    const y=j?5.55+(j-1)*3.14:1.1,o=accent?.22:.14;
    panel(t,y,2.57,2.07,.15,iron,o);
    panel(t,y+.13,2.31,1.79,.09,glass[Math.floor(rand()*glass.length)],o+.1);
    panel(t,y,.11,2,.1,rand()<.6?stone:iron,o+.18);
    panel(t,y-.1,2.83,.15,.53,stone,o);
    if(rand()<.09)panel(t+.57,y,.9,.49,.65,0xaaa69c,o+.18);
   }
  }
 }
 face(0,10,0,13,4.86);
 for(const s of [-1,1]){
  face(32*s,-10,s*PI/2,10,4);
  face(25*s,-30,PI,3,4.4);
  face(12*s,-10,PI,3,3.8);
  box(31.78*s,46.3,-10,.45,.84,40,stone);
  box(31.8*s,4.9,9.86,.77,41,.76,stone);
 }
 face(0,-26,PI,3,3.6);
 box(0,46.3,9.8,64,.8,.43,stone);
 for(let i=-29;i<=29;i+=3){
  box(i,46.31,8.45,2,.48,1,0x835e47);
  box(i,46.79,8.45,1.8,.4+rand()*.85,.9,0x506844);
 }
 box(0,46.31,0,59,3.3,11,brick);
 box(0,49.61,0,59.5,.27,11.5,cap);
 collider(x,z,59,11,50);
 for(let i=-27;i<=27;i+=3)box(i,47,5.54,1.6,1.9,.16,iron);
 for(let i of [-24,-12,15,25])box(i,49.88,-1,3,1.6,3,0x979896);
 box(0,46.31,-16,9,4,10,0x847e75);
 M.tube(x,50.31,z-16,3,5,3,0x926745,16);
 for(let y of [51,53,55])M.tube(x,y,z-16,3.06,.14,3.06,iron,16);
 M.tube(x,55.31,z-16,3.3,1.45,.12,0x545657,16);
 collider(x,z-16,9,10,57);
 box(-32.2,0,0,.45,4,5,iron);
 for(let s of [-1,1]){
  box(-32.48,.2,s,.2,3.3,1.8,0x47616a);
  box(-35.6,0,s*2.7,.15,3.6,.15,0xc79a55);
 }
 box(-34,3.55,0,4,.8,6,0x16362f);
 shopSign(scene,'90  RIVERSIDE DRIVE',x-36.04,3.95,z,5.9,'#18392f',-PI/2);
}

function papiPlace(full){
 const road=full?208.8:-308,z=full?5904:-344;
 return {name:"Papi Ami's house",area:'216 7th Ave · Chelsea',category:'houses',x:road+32,z,fresh:true,
 views:[[road-10,z,PI/2,-.26],[road+3,z+24,0,-.08,0,1.05],[road-30,z+13,1.28,.38,34]]};
}
function buildPapi(M,collider,full){
 const {x,z}=papiPlace(full),brick=0x8f5040,stone=0xc6b9a5,iron=0x322e2b;
 const box=(u,y,v,w,h,d,c)=>M.box(x+u,y,z+v,w,h,d,c);
 collider(x,z,32,19,20.4);
 box(0,.17,0,32,19.7,19,brick);
 box(0,19.88,0,32,.25,19,0xbdbab2);
 for(const s of [-1,1]){
  box(0,20.1,9.4*s,32,.45,.2,brick);
  box(15.9*s,20.1,0,.2,.45,19,brick);
  box(4,20.1,s*6,2,.85,2,0x959798);
  M.tube(x+4,20.95,z+s*6,.71,.06,.71,0x50575a);
 }
 box(1,20.12,2,4,2,7,0x62534a);
 box(1,22.12,2,4.2,.12,7.2,0xa39e95);
 for(let i=0;i<5;i++){
  const y=4.05+i*3.14;
  box(-16.08,y,0,.23,.17,19,0x67392d);
  for(const k of [-7.5,-4,-.65,2.85,6.8]){
   box(-16.06,y+.5,k,.17,2.08,2.55,stone);
   for(const s of [-1,1])box(-16.17,y+.6,k+s*.59,.08,1.88,1.07,(i+k*10)%3?0x35404b:0x948e80);
   box(-16.22,y+1.58,k,.09,.09,2.43,iron);
   box(-16.2,y+.44,k,.38,.14,2.77,stone);
  }
  box(-16.86,y+.33,-.5,1.6,.12,5,iron);
  for(let k=-3;k<=2;k+=.36)box(-17.6,y+.39,k,.055,.93,.045,iron);
  box(-17.6,y+1.32,-.5,.08,.06,5.1,iron);
  if(i<4)for(let k=0;k<13;k++)box(-16.99,y+.46+k*.24,(i%2?-1:1)*(k*.29-1.8)-.5,.94,.085,.34,iron);
 }
 for(const s of [-1,1]){
  const k=s*5;
  box(-16.1,.22,k,.22,3.1,8.3,0x243539);
  for(let n=-4;n<=4;n+=2)box(-16.3,.2,k+n,.2,3.2,.12,0x748689);
  box(-16.38,3.21,k,.84,.67,8.5,s<0?0xe4d7ba:0x155e60);
  for(let n=-3;n<4;n++)box(-16.82,3.37,k+n,.05,.31,.65,s<0?0xa53628:0xe5c580);
 }
 box(-16.12,.2,0,.3,3.63,1.76,iron);
 box(-16.3,.34,0,.1,2.64,1.33,0x536566);
 box(-16.2,19.7,0,.75,.29,19.2,stone);
}
function papiBlock({M,collider},b){
 buildPapi(M,collider,false);
 for(const [u,v,w,d,h] of [[32,31,32,29,24],[32,80,32,11,18],[71,51,44,70,32],[115,51,41,70,27]]){
  collider(b.x+u,b.z+v,w,d,h);
  M.box(b.x+u,.19,b.z+v,w,4,d,0xffffff,18);
  M.box(b.x+u,4.19,b.z+v,w,h-4.19,d,0xe6d3c6,8,0x969997);
 }
}
