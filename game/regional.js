'use strict';

// Footprints and spacing follow the game's compressed street grid.
const oakwoodLot={i:-16,j:-38,x:-2405,z:-3841};
function westDistrict(j){
 if(j<=-34)return 'Englewood';
 if(j<=-26)return 'Fort Lee';
 if(j<=-12)return 'Edgewater';
 return 'Jersey City';
}

function buildRegionalBlocks(){
 const blocks=new Map();
 const add=(i,j,layers)=>blocks.set(i+','+j,({M,collider},b)=>{
  const x=b.x+DX/2,z=b.z+DZ/2;
  let bottom=.2;
  for(const [w,d,h,surface,tint] of layers){
   M.box(x,bottom,z,w,h,d,tint,surface,0x92979a);
   collider(x,z,w,d,bottom+h);
   bottom+=h;
  }
 });
 const glass=0xe0eff6, silver=0xf1efe7, beige=0xe5d3b8, dark=0x87828a, bronze=0xb59c7e;

 // Exchange Place and the Newport waterfront.
 add(-13,13,[[117,65,13,5,beige],[52,43,209,1,glass],[46,36,12,3,glass],[33,21,4,1,glass]]); // 30 Hudson
 add(-14,11,[[110,71,20,5,silver],[47,47,217,3,glass],[39,42,22,3,silver],[27,35,12,1,glass]]); // 99 Hudson
 add(-15,10,[[90,64,19,8,silver],[68,42,126,6,beige],[47,32,19,4,glass]]);
 add(-13,8,[[91,53,13,5,silver],[43,33,119,0,glass],[31,26,9,0,glass]]);
 add(-14,4,[[103,60,11,5,silver],[56,36,142,1,glass]]);
 add(-17,12,[[108,59,17,8,beige],[52,44,184,11,silver],[44,35,23,1,glass]]);

 // Court Square and Queens Plaza.
 add(13,-16,[[100,69,14,5,silver],[56,44,187,3,glass],[50,33,31,3,glass]]); // Skyline Tower
 add(14,-16,[[92,59,14,5,silver],[57,39,181,0,0x8cbbb3],[55,39,5,0,0xaed4c9]]); // One Court Square
 add(14,-19,[[116,69,22,5,silver],[52,45,204,3,glass],[43,37,6,3,glass]]); // Sven
 add(15,-18,[[116,71,22,6,silver],[64,42,181,1,glass],[53,32,45,3,glass]]);
 add(12,-15,[[84,52,16,7,beige],[42,33,120,1,glass]]);
 add(12,-18,[[104,58,13,5,silver],[47,38,137,4,glass]]);

 // Downtown Brooklyn behind the preserved DUMBO waterfront.
 blocks.set('14,16',({M,collider},b)=>{
  const x=b.x+DX/2,z=b.z+DZ/2;
  M.box(x,.2,z,88,16,64,beige,8);
  collider(x,z,88,64,16.2);
  for(const [y,r,h] of [[16.2,31,72],[88.2,26,149],[237.2,23,63],[300.2,19,25]]){
   M.tube(x,y,z,r,h,r,dark,6,2);
   M.tube(x,y+h-2,z,r+.35,2,r+.35,bronze,6);
   collider(x,z,r*1.8,r*1.74,y+h);
   for(let n=0;n<6;n++){
    const angle=n*TAU/6;
    M.box(x+r*Math.cos(angle),y,z+r*Math.sin(angle),.66,h,.66,bronze);
   }
  }
 }); // The Brooklyn Tower
 add(13,16,[[99,63,17,8,beige],[65,45,177,3,glass],[53,36,25,3,glass]]); // Brooklyn Point
 add(14,15,[[97,59,13,8,silver],[53,48,163,1,glass],[35,29,4,1,glass]]); // 388 Bridge
 add(13,18,[[109,67,15,6,beige],[67,44,172,3,silver]]); // 11 Hoyt
 add(12,15,[[99,61,15,8,beige],[51,41,132,11,silver]]);
 add(15,17,[[102,65,16,7,beige],[47,40,141,1,glass]]);

 // Edgewater's lower, wider waterfront buildings.
 add(-13,-18,[[122,59,8,6,silver],[106,50,34,3,glass],[70,41,8,3,glass]]);
 add(-13,-20,[[114,67,8,7,beige],[99,49,26,5,silver],[62,38,9,1,glass]]);
 add(-13,-16,[[122,61,9,5,silver],[96,50,24,3,glass]]);
 add(-14,-19,[[106,53,8,6,beige],[47,36,77,5,silver],[36,30,9,5,silver]]);
 add(-14,-22,[[108,58,8,7,beige],[93,46,34,8,beige]]);

 // The Modern's matching glass towers anchor Fort Lee.
 const modern=[[88,64,9,5,silver],[50,40,150,3,glass],[48,38,5,3,glass]];
 add(-14,-30,modern);
 add(-14,-29,modern);
 add(-13,-31,[[94,63,8,6,beige],[44,39,95,5,silver]]);
 add(-15,-29,[[109,63,11,7,beige],[44,40,82,1,glass]]);
 add(-15,-31,[[116,64,12,8,silver],[48,37,103,1,glass]]);
 blocks.set('-17,-29',buildPalisadeHouse);
 return blocks;
}

function buildEnglewood({M,scene,collider,trees},b){
 const {i,j,x,z}=b;
 const addressBlock=i===oakwoodLot.i&&j===oakwoodLot.j;
 M.flat(x+77,.215,z+51,132,80,0x648551,-5);
 for(let n=0;n<4;n++){
  if(addressBlock&&n===1)continue;
  const hx=x+24+n*35,hz=z+40+(n%2)*8;
  const siding=[0xbf9e8d,0xdfd4bd,0xb3aca0,0xc0c7b2][(i+j+n+120)%4];
  const roof=0x615950;
  const w=15+n%2*3,d=11;
  M.flat(hx+6,.225,z+(hz-z)/2+3,3.8,hz-z-15,0xa5a39c);
  M.box(hx,.2,hz,w,4.3,d,siding);
  collider(hx,hz,w,d,6.7);
  for(const s of [-1,1]){
   M.quad([hx-s*w/2,4.5,hz+s*(d/2+.35)],[hx+s*w/2,4.5,hz+s*(d/2+.35)],[hx+s*w/2,6.7,hz],[hx-s*w/2,6.7,hz],roof);
   M.quad([hx+s*w/2,4.5,hz+s*d/2],[hx+s*w/2,4.5,hz-s*d/2],[hx+s*w/2,6.7,hz],[hx+s*w/2,6.7,hz],siding);
  }
  M.box(hx,.2,hz-d/2-.045,1.15,2.35,.1,0x644e43);
  for(const s of [-1,1])M.box(hx+s*w*.28,1.55,hz-d/2-.055,2.9,1.65,.13,0x48565e);
  if(westDistrict(j)==='Englewood'){
   const front=hz-d/2;
   M.flat(hx,.25,(front+z+10)/2,1.7,front-z-10,0xc8bca8);
   M.box(hx,.23,front-1.45,5,.38,3,0xbba287);
   M.box(hx,3.05,front-1.55,5.6,.32,3.35,0x534d47);
   M.box(hx-w*.28,4.3,hz+2,1.25,2.68,1.5,0x954e3e);
   M.box(hx-w*.28,6.97,hz+2,1.5,.22,1.7,0x594e47);
   for(const side of [-1,1]){
    M.box(hx+side*2.18,.6,front-2.58,.22,2.5,.22,0xf2e8d5);
    const wx=hx+side*w*.28;
    M.box(wx,1.46,front-.14,3.3,.15,.44,0xf1e5cd);
    M.box(wx,1.55,front-.16,.1,1.65,.1,0xeee6d7);
    for(const s of [-1,1])M.box(wx+s*1.73,1.55,front-.14,.47,1.7,.16,0x354c43);
    M.box(hx+side*5,.24,front-4,4.5,.88,1.33,0x4c713a);
    M.box(hx+side*11,.25,hz,1,1.26,23,0x4c6f39);
   }
   M.box(hx-3,.23,z+13,.16,1.15,.16,0x443c39);
   M.box(hx-3,1.36,z+13,.47,.38,.72,0x303841);
  }
  trees.push([hx-10,z+24,8+n%3],[hx+9,z+73,10+n%3]);
 }
 if(addressBlock)buildOakwoodHouse({M,scene,collider,trees});
}

function buildOakwoodHouse({M,scene,collider,trees}){
 const {x,z}=oakwoodLot;
 // Local coordinates run from left to right when viewed from the street.
 const point=([u,y,v])=>[x-u,y,z+v];
 const box=(u,y,v,w,h,d,color)=>M.box(x-u,y,z+v,w,h,d,color);
 const flat=(u,y,v,w,d,color,surface=-1)=>M.flat(x-u,y,z+v,w,d,color,surface);
 function surface(vertices,color,material=-1){
  const [a,b,c,d=c]=vertices.map(point);
  const normalY=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
  if(normalY<0){
   if(vertices.length===3)M.quad(a,c,b,b,color,material);
   else M.quad(a,d,c,b,color,material);
  }else M.quad(a,b,c,d,color,material);
 }

 const siding=0xc9cfcb,trim=0xe0e0d7,foundation=0xa29f92,glass=0x3c4b4d;
 const front=-7.6,eave=5.95,ridge=9.4;
 box(0,.2,-1,24,.44,13.2,foundation);
 box(0,.64,-1,24,eave-.64,13.2,siding);
 box(8.15,.2,10.6,7.7,.44,10,foundation);
 box(8.15,.64,10.6,7.7,eave-.64,10,siding);
 collider(x,z-1,24,13.2,ridge);
 collider(x-8.15,z+10.6,7.7,10,ridge);

 const a=[-12.5,eave,-8],b=[12.5,eave,-8],c=[12.5,eave,16];
 const d=[3.9,eave,16],valley=[3.9,eave,6],f=[-12.5,eave,6];
 const westPeak=[-8.2,ridge,-1],junction=[8.2,ridge,-1],wingPeak=[8.2,ridge,12];
 surface([a,b,junction,westPeak],0x40464c,-4);
 surface([a,westPeak,f],0x3a4046,-4);
 surface([f,westPeak,junction,valley],0x34393e,-4);
 surface([b,c,wingPeak,junction],0x363c43,-4);
 surface([valley,junction,wingPeak,d],0x42484e,-4);
 surface([c,d,wingPeak],0x363c41,-4);
 box(0,eave-.17,-7.85,25,.17,.2,trim);
 box(-12.35,eave-.17,-1,.2,.17,14,0xa9aeaa);
 box(12.35,eave-.17,4,.2,.17,24,0xa9aeaa);
 box(8.2,eave-.17,15.85,8.6,.17,.2,0xa9aeaa);
 for(let y=.92;y<eave-.2;y+=.32)box(0,y,front-.018,23.8,.027,.047,0xb8bfba);

 function frontWindows(u,y,count,width,height){
  const inset=.105,gap=.065,pane=(width-inset*2-gap*(count-1))/count;
  box(u,y,front-.065,width,height,.15,trim);
  for(let n=0;n<count;n++){
   const paneU=u-width/2+inset+pane/2+n*(pane+gap);
   box(paneU,y+inset,front-.151,pane,height-2*inset,.026,n%2?glass:0x46585c);
   box(paneU,y+height*.68,front-.169,pane,.035,.024,0x8c9892);
  }
  box(u,y-.075,front-.116,width+.13,.09,.23,0xc5c8bf);
 }
 frontWindows(-7.1,4.36,3,3.1,.73);
 frontWindows(.1,4.36,5,5.8,.73);
 frontWindows(7.65,4.36,3,3.3,.73);
 frontWindows(-7.1,1.32,3,4.55,1.35);
 frontWindows(7.65,1.32,3,4.55,1.35);
 box(.1,.48,front-.12,1.73,2.3,.17,trim);
 box(.1,.53,front-.225,1.37,2.09,.09,0x535a51);
 box(-.26,1.55,front-.282,.37,.82,.025,glass);
 box(-.44,1.35,front-.302,.084,.065,.042,0xc6b18c);
 for(const [u,v,rear] of [[-7,5.6,true],[-1,5.6,true],[8.15,15.6,true],[12,-3,false],[12,8,false]]){
  for(const y of [1.57,4.22]){
   box(u+(rear?0:.038),y,v+(rear?.038:0),rear?2.4:.14,1.1,rear?.14:2.4,trim);
   box(u+(rear?0:.116),y+.11,v+(rear?.116:0),rear?2.17:.026,.88,rear?.026:2.17,glass);
   box(u+(rear?0:.139),y+.11,v+(rear?.139:0),.07,.88,.07,trim);
  }
 }

 // Curved canopy and steps at the centered front entrance.
 const arch=(angle,y,w,depth)=>[.1+w*Math.cos(angle),y,front-depth*Math.sin(angle)];
 for(let n=0;n<16;n++){
  const start=n*PI/16,end=(n+1)*PI/16;
  surface([[.1,3.11,front],arch(start,3.11,3.15,1.84),arch(end,3.11,3.15,1.84)],0x50575a,-4);
  const canopied=[.1,2.91,front],lowStart=arch(start,2.91,3.15,1.84),lowEnd=arch(end,2.91,3.15,1.84);
  M.quad(...[canopied,lowStart,lowEnd,lowEnd].map(point),0x888d88);
  M.quad(...[arch(end,2.91,3.15,1.84),arch(start,2.91,3.15,1.84),
   arch(start,3.11,3.15,1.84),arch(end,3.11,3.15,1.84)].map(point),0x9da59f);
 }
 box(.1,.2,front-.76,3.9,.14,1.9,0x9c9b90);
 box(.1,.34,front-.49,3.2,.14,1.22,0xb5b4a7);

 // Driveway, garden walk and terrace.
 flat(15.3,.285,-2.8,5.25,44.4,0x515458,-4);
 for(let n=0;n<7;n++){
  const u=.1+Math.sin(n*.43)*1.2;
  flat(u,.27,-10.06-n*1.9,2.2,.99,n%2?0xa6a89b:0x93968b,-4);
 }
 const patioU=-6.2,patioV=13.25;
 for(let n=0;n<18;n++){
  const angle=n*TAU/18,next=(n+1)*TAU/18;
  const p=a=>[patioU+5.4*Math.cos(a),.27,patioV+5.0*Math.sin(a)];
  surface([[patioU,.27,patioV],p(angle),p(next)],0x9e9f93,-4);
 }
 const umbrellaU=-6.7,umbrellaV=13.6;
 M.tube(x-umbrellaU,.24,z+umbrellaV,.055,2.13,.05,0x585950,8);
 M.tube(x-umbrellaU,.95,z+umbrellaV,.81,.075,.8,0x737b76,12);
 for(let n=0;n<8;n++){
  const edge=a=>[umbrellaU+1.48*Math.cos(a),2.15,umbrellaV+1.48*Math.sin(a)];
  surface([edge(n*TAU/8),edge((n+1)*TAU/8),[umbrellaU,2.77,umbrellaV]],n%2?0xe0ded1:0xf1eee0);
 }
 for(const [u,v,h] of [[-16,-16,15],[-13,3,12],[-13,18,13],[-3,22,15],[4,24,17],[16,24,15],[21,-5,14],[-15,27,16],[-9,27,13],[11,27,14],[18,17,15],
  [-11,8,2.4],[-7,8.8,1.95],[-3,8.2,2.5],[-11,-9,1.6],[10.4,-9.2,1.4]]){
  trees.push([x-u,z+v,h]);
 }

 const signU=8.4,signV=-21.8;
 box(signU,.2,signV,.22,1.12,.22,0x4f4a43);
 const face=document.createElement('canvas');
 face.width=128;face.height=64;
 const pen=face.getContext('2d');
 pen.fillStyle='#293931';pen.fillRect(0,0,128,64);
 pen.fillStyle='#fff4da';pen.font='bold 42px sans-serif';pen.textAlign='center';
 pen.fillText('288',64,48);
 const map=new T.CanvasTexture(face);
 map.colorSpace=T.SRGBColorSpace;
 const number=new T.Mesh(new T.PlaneGeometry(1.24,.62),new T.MeshBasicMaterial({map}));
 number.rotation.y=PI;
 number.position.set(x-signU,upland(x-signU,z+signV)+1.48,z+signV-.13);
 scene.add(number);
}

function buildPalisadeHouse({M,collider,trees},block){
 const x=block.x+77,z=block.z+51;
 const box=(a,y,b,w,h,d,c)=>M.box(x+a,y,z+b,w,h,d,c);
 const flat=(a,y,b,w,d,c)=>M.flat(x+a,y,z+b,w,d,c);
 flat(0,.22,0,111,76,0x567147);
 flat(7,.25,26,10,39,0x797877);
 function wing(a,b,w,d,h){
  box(a,.26,b,w,2.25,d,0x979084);
  box(a,2.51,b,w,h-2.51,d,0x64483e);
  collider(x+a,z+b,w,d,h);
  const X=x+a,Z=z+b,W=w/2+.5,D=d/2+.55,H=h+2.7;
  const corners=[[-W,-D],[W,-D],[W,D],[-W,D]].map(([u,v])=>[X+u,h,Z+v]);
  const ridge=w>d?[[X-W+D*.65,H,Z],[X+W-D*.65,H,Z]]:[[X,H,Z-D+W*.65],[X,H,Z+D-W*.65]];
  for(let n=0;n<4;n++){
   const j=(n+1)%4,idx=k=>w>d?+(k===1||k===2):+(k>=2);
   M.quad(corners[n],corners[j],ridge[idx(j)],ridge[idx(n)],n%2?0x45464b:0x55565b);
  }
  for(const side of [-1,1]){
   box(a,h-.14,b+side*d/2,w+.5,.22,.32,0xd9d4cc);
   for(let k=-1;k<=1;k++){box(a+k*w*.3,h-1.94,b+side*(d/2+.05),1.38,1.35,.14,0xdad6cc);box(a+k*w*.3,h-1.82,b+side*(d/2+.14),1.12,1.09,.08,0x49565a)}
  }
 }
 wing(-3,1,21,11,6.4);wing(7,7,10,19,6.65);
 for(const a of [4.65,9.35]){
  box(a,.3,16.56,4.15,2.3,.16,0xaaa8a2);
  for(let n=1;n<5;n++)box(a,.3+n*.45,16.66,3.95,.035,.05,0x888780);
 }
 flat(1,.26,-16,32,23,0xd3c5ac);
 const edge=(n,pad,y)=>{const t=n*TAU/60,r=1+.19*Math.sin(2*t)-.17*Math.cos(3*t);
  return [x+1+(10*r+pad)*Math.cos(t),y,z-17+(5.6*r+pad)*Math.sin(t)]};
 for(let n=0;n<60;n++){
  M.quad(edge(n,.38,.33),edge(n+1,.38,.33),edge(n+1,0,.33),edge(n,0,.33),0xefe5cd);
  M.quad(edge(n,0,.31),edge(n+1,0,.31),[x+1,.31,z-17],[x+1,.31,z-17],0x25aac0);
 }
 for(const a of [-17,19])box(a,.26,-13,.18,1.35,28,0x9c9990);
 box(1,.26,-27,36,1.35,.18,0x9c9990);
 for(const [a,b,h] of [[-20,5,13],[-21,-16,14],[17,-30,12],[-13,-31,11],[19,17,10]])trees.push([x+a,z+b,h]);
}

function buildNewark(blocks){
 blocks.set('-29,2',({M,collider,trees},b)=>{
  const x=b.x+77,z=b.z+51;
  M.flat(x,.23,z,127,75,0xbdbbb3);
  M.box(x,.24,z,109,8,50,0x8facbc,3);
  collider(x,z,109,50,8.3);
  for(const side of [-1,1]){
   const X=x+side*27,Z=z+side*5,H=91+side*3;
   M.box(X,8,Z,47,H-8,37,0xb1d5e3,1);
   collider(X,Z,47,37,H);
   for(let floor=0;floor<19;floor++){
    M.box(X,8+floor*(H-8)/19,Z,47.4,.37,37.4,0x859eae);
   }
   for(const face of [-1,1]){
    for(let k=-5;k<=5;k++)M.box(X+k*4.5,8,Z+face*18.7,.21,H-8,.42,0xd4dfe3);
    M.box(X+face*23.5,8,Z,.6,H-8,37.5,0xb5c7d2,3);
   }
   M.box(X,H,Z,48,.8,38,0xdee3e4);
   M.box(X,H+.8,Z,23,3,15,0x93a2a8);
   for(let k=-2;k<=2;k++)trees.push([x+side*59,z+k*14,7]);
  }
  M.box(x,0,z,8,89,33,0x5a839e,3);
  collider(x,z,8,33,89);
  M.box(x,6,z+26,23,.55,11,0xe0e7e6);
 });
 blocks.set('-31,7',({M,collider},b)=>{
  const x=b.x+77,z=b.z+51;
  M.box(x,.2,z,93,16,62,0xc7bbae,8);
  collider(x,z,93,62,16.2);
  M.box(x,16,z,46,156,35,0x90b3ca,1);
  collider(x,z,46,35,172);
  for(let n=0;n<40;n++)M.box(x,16+n*3.9,z,46.3,.23,35.3,0x738896);
  for(const side of [-1,1]){
   const Z=z+side*17.85;
   for(let k=-5;k<=5;k++)M.box(x+k*4.5,16,Z,.24,156,.33,0xcbd8df);
   const edge=(u,h)=>[x+u,139+side*u*.63+h,Z+side*.33];
   M.quad(edge(-23,0),edge(23,0),edge(23,10),edge(-23,10),0x233d52);
   for(const h of [0,10])M.quad(edge(-23,h),edge(23,h),edge(23,h+1.15),edge(-23,h+1.15),0xf4eee6);
   for(let k=-21;k<=21;k+=3)M.box(x+k,139+side*k*.63,Z+side*.55,.18,10,.3,0xbbcbd1);
  }
  M.box(x,172,z,47,.9,36,0xe5e7e6);
  M.box(x,173,z,26,4,17,0x8195a5);
 });
 // A limestone Art Deco crown surrounded by office slabs and glass towers.
 blocks.set('-30,4',({M,collider},b)=>{
  const x=b.x+77,z=b.z+51;
  for(const [y,w,d,h] of [[0,104,64,28],[28,74,50,49],[77,50,39,52],[129,39,31,12],[141,28,24,9]]){
   M.box(x,y,z,w,h,d,0xd6c1a1,6,0x89827a);
   for(const s of [-1,1])for(let i=-3;i<=3;i++)
    M.box(x+i*w/8,y,z+s*d/2,1.25,h,.9,0xe3d5bd);
  }
  M.tube(x,150,z,17,12,4,0x628a7b,4,-1,PI/4);
  M.tube(x,162,z,1,13,.25,0xd5c7af);
  collider(x,z,104,64,175);
 });
 for(const [i,j,h,k] of [[-31,4,120,1],[-29,4,99,3],[-30,3,135,11],[-31,3,86,8],[-29,5,110,0],[-30,6,93,5],[-32,5,81,1],[-28,3,78,6]]){
  blocks.set(i+','+j,({M,collider},b)=>{
   const x=b.x+77,z=b.z+51;
   M.box(x,0,z,108,12,63,0xbcb9af,16);
   M.box(x,12,z,74,h-12,46,0xd8dfe2,k);
   for(let y=21;y<h;y+=13)M.box(x,y,z,75,.85,47,0xbfc5c7);
   M.box(x,h,z,38,5,22,0x93999b);
   collider(x,z,108,63,12);collider(x,z,74,46,h+5);
  });
 }
}

function buildHoboken({M,trees,collider},b){
 const brick=[0x994f3b,0x834937,0xa96b50,0x825345,0x956047,0xb98060];
 const trim=0xe0cbb1,iron=0x343638;
 const avenue=b.i===-14;
 const count=avenue?8:6,lot=120/count;
 M.flat(b.x+77,.21,b.z+51,122,23,0x637950);
 for(const side of [-1,1]){
  const z=b.z+51+side*19,face=z+side*12;
  for(let i=0;i<count;i++){
   const x=b.x+17+lot*(i+.5),id=i+31*b.i+17*b.j+600+(side+1)*5;
   const shop=avenue&&(i===2||i===3||i===6);
   const coffee=i===3||(i===6&&b.j%2===0);
   const h=shop?15.6:11.8+3.3*(id%3);
   const tint=brick[id%brick.length];
   M.box(x,.22,z,lot-.16,h,24,tint,8,0x69635e);
   M.box(x,h-.2,face,lot,.56,.76,iron);
   M.box(x,h+.39,face,lot,.16,.87,trim);
   collider(x,z,lot,24,h+.6);
   if(shop){
    M.box(x,.23,face+side*.13,lot-.3,4.25,.37,0xffffff,coffee?19:21);
    const shade=coffee?0x1f5652:0xa1342b;
    M.box(x,3.2,face+side*1.39,lot-.54,.17,2.5,shade);
    for(let k=0;k<13;k++)M.box(x+(k-6)*1.1,2.92,face+side*2.61,1.1,.39,.09,k%2?shade:0xffecd0);
    for(const dx of [-4,4]){
     const tz=face+side*4.4;
     M.tube(x+dx,.22,tz,.07,.82,.07,iron,6);
     M.tube(x+dx,1.04,tz,.68,.09,.68,0xc99863,12);
     for(const s of [-1,1])M.box(x+dx+s*1.12,.23,tz,.54,.51,.55,shade);
    }
   }else{
    M.box(x,1.39,face+side*.16,2.2,2.95,.34,iron);
    M.box(x,1.46,face+side*.35,1.76,2.65,.09,id%2?0x315247:0x5a3028);
    for(let n=0;n<5;n++)M.box(x,.21,face+side*(3.6-n*.7),3.1,.24*(n+1),.74,0xb8987c);
    collider(x,face+side*2,3.1,4,1.45);
    for(const s of [-1,1])M.box(x+s*1.58,.22,face+side*2,.16,1.67,3.8,iron);
   }
   for(let y=5.1;y<h-2.4;y+=3.3)for(const dx of [-lot*.31,0,lot*.31]){
    M.box(x+dx,y,face+side*.08,1.74,2.22,.24,0x324352);
    M.box(x+dx,y+2.21,face+side*.18,2.15,.24,.36,trim);
    M.box(x+dx,y+.99,face+side*.23,1.78,.09,.08,trim);
   }
   if(!shop&&i%2===0)trees.push([x+lot*.36,face+side*6.1,7+id%4]);
  }
 }
}

function newarkNeighborhood(i,j){
 if(i< -37||i> -24)return '';
 if(j>=-9&&j<=-2&&i<=-27)return 'Forest Hill';
 if(i<=-34&&j>=-1&&j<=12)return 'Vailsburg';
 if(j>=13&&j<=18&&i<=-27)return 'Weequahic';
 return '';
}

function newarkHomes({M,trees,collider},b){
 const area=newarkNeighborhood(b.i,b.j);
 const lots=area==='Forest Hill'?4:5;
 const width=126/lots;
 const siding=[0xe2d6b8,0x97aaa2,0xab6956,0xc3ccd2,0xd7c7ad,0x9fabb7];
 M.flat(b.x+77,.22,b.z+51,132,80,0x668752,-5);
 for(const side of [-1,1])for(let n=0;n<lots;n++){
  const id=1000+b.i*13+b.j*7+n*5+side;
  const x=b.x+14+width*(n+.5),z=b.z+51+side*(15+id%4);
  const w=width*.54,h=area==='Forest Hill'?7.9:6.1+id%3*.6;
  const front=z+side*8,color=siding[id%siding.length];
  M.box(x,.23,z,w,h,16,color,id%3===0?8:-1);
  collider(x,z,w,16,h+3.6);
  const ridge=[x,h+3.6,z],roof=id%2?0x49484a:0x64534b;
  for(const s of [-1,1]){
   const X=x+s*(w/2+.45);
   M.quad([X,h+.22,z-8.5],[X,h+.22,z+8.5],[x,ridge[1],z+8.5],[x,ridge[1],z-8.5],roof);
   const Z=z+s*8;
   M.quad([x-w/2,h+.22,Z],[x+w/2,h+.22,Z],[x,ridge[1],Z],[x,ridge[1],Z],color);
   for(const y of [1.4,4.6])M.box(x+s*w*.29,y,front+side*.09,2,1.4,.2,0x405665);
   M.box(x+s*2.4,.25,front+side*2.5,.2,3,.2,0xf3ecda);
  }
  M.box(x,.24,front+side*.13,1.45,2.6,.28,0x52382f);
  M.box(x,3.19,front+side*1.4,5.5,.28,3,0xf2e5cb);
  M.flat(x,.245,(front+b.z+51+side*40)/2,1.7,40-Math.abs(front-b.z-51),0xbfb9a8);
  M.flat(x+w/2+2.6,.24,b.z+51+side*23,4.2,34,0x84817c);
  trees.push([x-w*.47,b.z+51+side*33,8+id%5]);
 }
}

// Broadway runs south from Jersey City through a narrowing residential peninsula.
function addBayonne(cell,regional){
 for(let j=36;j<=45;j++){
  const west=j<39?-20:j<43?-19:-18;
  const east=j<38?-13:j<42?-14:j<45?-15:-16;
  for(let i=west;i<=east;i++){
   const park=(i===west&&j===39)||(i===east&&j===41)||j===45;
   cell(i,j,'jersey',park);
   if(!park)regional.set(i+','+j,(i===-17||i===-16)&&j>=39&&j<42?bayonneShops:newarkHomes);
  }
 }
}
function bayonneShops({M,scene,trees,collider},b){
 const shops=['Harbor Coffee','Broadway Pizza','Bayonne Books','Hudson Flowers',
 'The Corner Deli','Pearl Bakery','Bayonne Cinema','Parkside Grill',
 'Broadway Market','Bay Cycle','Pier Ice Cream','South End Café',
 'Bergen Bagels','Bayonne Shoes','Garden Pharmacy','Broadway Kitchen',
 'City Records','The Tea Room','Newark Bay Fish','Hudson Hardware',
 'Bayonne Barber','The Music Shop','Portside Pasta','Book Nook'];
 const colors=['#175752','#963e30','#223d60','#674039','#3c5e44','#8a4e21'];
 const side=b.i===-17?1:-1,front=-2464-side*19;
 for(let n=0;n<4;n++){
  const id=(b.j-39)*4+n+(side<0?12:0),z=b.z+21+n*20;
  const h=id===6?14:8.6+((id*5+b.j)%3)*3.6;
  const brick=[0xb56448,0x985848,0xe5c99e,0xc59069][(id+b.j)%4],trim=0xf3dfbc;
  const box=(u,y,v,w,height,d,color)=>M.box(front+side*u,y,z+v,w,height,d,color);
  M.box(front-side*18,.21,z,36,h,19.8,brick,8,0x75675f);
  collider(front-side*18,z,36,19.8,h+.9);
  box(0,h,0,1.3,.8,20,trim);
  box(.12,.28,0,.4,3.7,19.3,0x223848);
  for(let k=-4;k<=4;k++)box(.4,.27,k*2.3,.24,3.6,.14,trim);
  for(const s of [-1,1]){
   box(.4,.42,s*5.25,.28,.65,7.6,brick);
   box(.42,3.18,s*5.25,.28,.15,7.6,0xffdf87);
  }
  const color=colors[id%colors.length];
  shopSign(scene,shops[id],front+side*.62,4.58,z,18.8,color,side*PI/2);
  for(let k=-4;k<=4;k++)box(1.15,3.2,k*2,2.2,.31,2,k%2?trim:parseInt(color.slice(1),16));
  for(let y=6;y<h-1;y+=3.6)for(let v=-6;v<=6;v+=4){
   box(.12,y,v,.3,2,2,0x384a55);box(.23,y-.13,v,.5,.21,2.44,trim);
  }
  if(id===6){
   box(1,6,8,1.6,10,2.3,0xa12e28);
   for(let k=0;k<12;k++)box(1.86,6.5+k*.77,8,.15,.27,.27,0xffdb6b);
  }
  trees.push([front+side*5,z+7,6+id%4]);
 }
 // Smaller houses and gardens behind the commercial frontage.
 for(const s of [-1,1])for(let k=0;k<3;k++){
  const x=front-side*(70+k*25),z=b.z+51+s*19;
  M.flat(x,.22,z,24,36,0x739352,-5);
  M.box(x,.24,z,16,7.6,19,0xdcb993,11);collider(x,z,16,19,10);
  M.box(x,7.84,z,17,.45,20,0x565559);
  M.box(x,.25,z+s*9.7,2,2.7,.5,0x244545);
  M.flat(x,.26,z+s*13.8,2,8,0xbab4a5);
  trees.push([x+6,z+s*13,7+k]);
 }
}
