'use strict';
// Rooflines, cornices and trim that give each Manhattan lot its own silhouette.
// Everything comes from the lot's hash, so the city's layout seed is untouched.
const masonryTints=[0xffceb4,0xfff7e8,0xc98d76,0xded1c5,0xb9d0d6,0xe8c387,0xffcfac,0xc4d3b4,0xd99a8b,0xf3e3bd,0xa9b7c9,0xbd8f6b,0xeeeeea,0xcdb1c4];
const glassTints=[0x84b9ab,0xdbdbe7,0xbacafa,0x9ea4ae,0xf8ebdb,0xa9d6df,0xc1beb9,0x7fa8e0,0xd8b98a,0x6fc4bd,0xe0b7a8,0x8d97b8];
function dressBuilding(M,{x,z,w,h,top,hash,tank,glass}){
 const pick=(list,shift)=>list[(hash>>>shift)%list.length];
 const variant=(hash>>>5)%5,half=top/2,metal=pick([0x2f3438,0xb9c2c8,0xc3a064],9);
 const copper=pick([0x4f9a86,0x5d6a74,0x8a4b3c,0x39576e],13),stone=pick([0xf1e7d2,0x8d4b3a,0x3f4a52,0xd9b56f,0x7e8f7a,0xe8ded0],17);
 // A band proud of the wall on all four sides.
 const band=(y,height,out,color,size=top)=>M.box(x,y,z,size+out*2,height,size+out*2,color);
 // Sloped roof: four faces from a wide base to a smaller cap.
 function hip(y,base,cap,rise,color){
  const a=base/2,b=cap/2,Y=y+rise;
  const low=[[x-a,y,z+a],[x+a,y,z+a],[x+a,y,z-a],[x-a,y,z-a]],high=[[x-b,Y,z+b],[x+b,Y,z+b],[x+b,Y,z-b],[x-b,Y,z-b]];
  for(let i=0;i<4;i++){const j=(i+1)%4;M.quad(low[i],low[j],high[j],high[i],color)}
  M.quad(high[0],high[1],high[2],high[3],color);
 }
 // Every block gets a shopfront cornice in its own colour.
 band(5.05,.42,.3,stone,w);
 if(h<24){
  band(h-.55,.9,.55,stone);
  if(variant<2){hip(h+.35,top+.5,top*.62,2.9,copper);for(const s of [-1,1])for(const t of [-.25,.25]){M.box(x+t*top,h+.8,z+s*half*.93,1.5,1.7,.9,stone);M.box(x+s*half*.93,h+.8,z+t*top,.9,1.7,1.5,stone)}}
  else if(variant===2&&!tank){M.box(x,h,z,top*.86,.3,top*.86,0x5f7f43);for(const [u,v] of [[-.3,-.3],[.3,-.25],[-.25,.3],[.28,.3],[0,0]]){M.tube(x+u*top,h+.3,z+v*top,.16,1.1,.16,0x6b4a33,6);M.tube(x+u*top,h+1.2,z+v*top,1.15,1.7,.15,0x4f8a45,8)}}
  else for(let i=-2;i<=2;i++)for(const s of [-1,1]){M.box(x+i*top*.21,h+.3,z+s*half,1.1,1.1,.6,stone);M.box(x+s*half,h+.3,z+i*top*.21,.6,1.1,1.1,stone)}
  return;
 }
 if(h<78){
  band(h-1,1.3,.6,stone);
  if(variant===0){hip(h+.3,top+.4,top*.55,5.2,copper);M.box(x,h+5.5,z,top*.2,2.2,top*.2,stone)}
  else if(variant===1&&!tank){
   // Art deco: piers running up into a stepped crown.
   for(const s of [-1,1])for(const t of [-.5,0,.5]){M.box(x+t*top*.92,h-9,z+s*(half+.22),.7,t?11.2:13,.44,stone);M.box(x+s*(half+.22),h-9,z+t*top*.92,.44,t?11.2:13,.7,stone)}
   for(let i=0;i<3;i++)M.box(x,h+i*2.2,z,top*(.66-i*.19),2.2,top*(.66-i*.19),i%2?metal:stone);
  }else if(variant===2&&!tank){
   // Rooftop billboard.
   const color=pick([0xe2463c,0x1d9bd1,0xf2b52c,0x7b4fc9,0x23a46d],21),span=top*.82;
   for(const s of [-1,1])M.box(x+s*span*.36,h,z,.3,3.2,.3,0x33373b);
   M.box(x,h+3,z,span,5.2,.45,color);M.box(x,h+4.3,z,span*.7,1.1,.6,0xfff6e0);M.box(x,h+6.1,z,span*.45,.7,.6,0xfff6e0);
  }else band(h+.3,.8,.15,metal);
  return;
 }
 band(h-1.4,1.6,.45,metal);
 if(variant===0){hip(h+.2,top,0,Math.min(24,top*.95),copper)}
 else if(variant===1){
  // Slanted glass crown.
  const a=half*.96,H=Math.min(17,top*.7),p=[[x-a,h,z+a],[x+a,h,z+a],[x+a,h,z-a],[x-a,h,z-a]],q=[[x-a,h+H,z+a],[x+a,h+2,z+a],[x+a,h+2,z-a],[x-a,h+H,z-a]],c=pick([0x8fc4d8,0x9ad1b9,0xc7d3e8,0xe2c58f],21);
  for(let i=0;i<4;i++){const j=(i+1)%4;M.quad(p[i],p[j],q[j],q[i],c)}
  M.quad(q[0],q[1],q[2],q[3],metal);
 }else if(variant===2){
  for(let i=0;i<4;i++)M.box(x,h+i*3.4,z,top*(.78-i*.17),3.4,top*(.78-i*.17),i%2?stone:metal);
  M.tube(x,h+13.6,z,.7,Math.min(30,h*.16),.08,0xd7dde2,8);
 }else if(variant===3){
  // Corner blades that rise past the roof.
  const color=pick([0xf4f1e6,0x2b3138,0xc3a064,0x3f8f9c,0xa8443a],21);
  for(const i of [-1,1])for(const j of [-1,1])M.box(x+i*half,h*.55,z+j*half,.9,h*.45+7,.9,color);
  band(h+4.6,.5,.2,color);
 }else{
  M.tube(x,h,z,top*.34,4.5,top*.34,stone,16);M.tube(x,h+4.5,z,top*.34,5.5,.3,copper,16);
 }
}
