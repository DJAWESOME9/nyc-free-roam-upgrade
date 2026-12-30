'use strict';

// Building positions follow the game's compressed Midtown grid.
const midtownPlaces=[
 {name:'Central Park Tower',area:'West 57th Street',x:-262,z:-2093,fresh:true,views:[
  [-253,-2051,0,-.55],[-253,-2043.5,0,-.46],[-477,-2495,2.65,-.11,344]]},
 {name:'One57',area:'West 57th Street',x:-112,z:-2094,fresh:true,views:[
  [-112,-2051,0,-.50],[-112,-2043.5,0,-.36],[-164,-2750,3.10,-.11,295]]},
 {name:'Steinway Tower',area:'111 West 57th Street',x:-46,z:-2096,fresh:true,views:[
  [-46,-2050.7,0,-.55],[-46,-2043.5,0,-.46],[121,-2470,-2.72,-.11,321]]},
 {name:'53W53',area:'West 53rd Street · MoMA',x:-60,z:-1882,fresh:true,views:[
  [-62,-1849,0,-.52],[-62,-1839.5,0,-.40],[-286,-1610,.69,-.03,247]]}
];

function buildMidtownBlocks(){
 const [central,one57,steinway,moma]=midtownPlaces;
 return new Map([
  ['1,-17',buildPark270],
  ['0,-15',buildBankTower],
  ['0,-14',buildBryant],
  ['-5,-28',({M,scene,collider})=>{
   buildRiverside(M,scene,collider,false);
   for(let i=0;i<3;i++)for(let j=0;j<2;j++)
    midtownBox(M,collider,-676+i*17,-2784-j*38,0,16,26,18+i*3+j*5,8+i,0xd8c0ae);
  }],
  ['-5,-10',({M,collider},b)=>{
   for(const [u,v,w,d,h] of [[46,43,45,42,304],[107,63,38,35,214]]){
    const x=b.x+u,z=b.z+v;
    midtownBox(M,collider,x,z,0,w,d,h,1,0xc2dfed);
    M.quad([x-w/2,h,z+d/2],[x+w/2,h,z+d/2],[x+w/2,h+33,z+d/2],[x-w/2,h+3,z+d/2],0xb2ccd5,1);
    M.box(x+w/2,h-37,z,18,2,15,0xc7d4d9);
   }
  }],
  ['2,-26',({M,collider},b)=>{
   for(let i=0;i<8;i++){
    const x=b.x+21+i*16,z=b.z+47;
    midtownBox(M,collider,x,z,0,15,31,16+(i%3),8,[0x967666,0xa47e68,0xb2927a][i%3]);
    for(let j=0;j<5;j++)M.box(x,j*.28,z+19-j*.55,3.8,.28,1,0xb6a99a);
   }
  }],
  ['-2,-21',context=>buildCentralParkTower(context,central)],
  ['-1,-21',context=>{
   buildOne57(context,one57);
   buildSteinwayTower(context,steinway);
  }],
  ['-1,-19',context=>build53W53(context,moma)]
 ]);
}

function midtownBox(M,collider,x,z,y,w,d,h,material,tint){
 M.box(x,y,z,w,h,d,tint,material,0xa4a9ab);
 collider(x,z,w,d,y+h);
}

// Each cross-section is [altitude, west, east, north, south], relative to the building.
function towerRing(x,z,[y,west,east,north,south]){
 return [[x+west,y,z+south],[x+east,y,z+south],[x+east,y,z+north],[x+west,y,z+north]];
}

function glassSection(M,collider,x,z,lower,upper,colors,materials){
 const a=towerRing(x,z,lower),b=towerRing(x,z,upper),height=upper[0]-lower[0];
 for(let face=0;face<4;face++){
  const next=(face+1)%4;
  const width=Math.hypot(a[next][0]-a[face][0],a[next][2]-a[face][2]);
  M.quad(a[face],a[next],b[next],b[face],colors[face],materials[face],width/30,height/29.6);
 }
 const west=Math.min(lower[1],upper[1]),east=Math.max(lower[2],upper[2]);
 const north=Math.min(lower[3],upper[3]),south=Math.max(lower[4],upper[4]);
 collider(x+(west+east)/2,z+(north+south)/2,east-west,south-north,upper[0]);
}

function buildCentralParkTower({M,collider}, {x,z}){
 const glass=0xe0f3fc,steel=0xb4c9d6;
 midtownBox(M,collider,x+7,z+4,.2,82,72,29.8,3,0xe0e7eb);
 midtownBox(M,collider,x-12,z+4,30,28,40,20,0,glass);
 // The eastward overhang begins just above the podium and lower shaft.
 const levels=[
  [-8,30,29,32,64],[2,94,42,32,88],[5,182,36,31,143],
  [7,325,32,29,92],[8,417,30,27,38],[9,455,27,25,17]
 ];
 for(const [offset,y,w,d,h] of levels){
  const cx=x+offset;
  midtownBox(M,collider,cx,z-3,y,w,d,h,3,glass);
  for(const side of [-1,1]){
   for(let n=-3;n<=3;n++){
    M.box(cx+n*(w-.24)/6,y,z-3+side*(d/2+.06),.21,h,.21,steel);
   }
   M.box(cx+side*(w/2+.06),y,z-3,.21,h,.27,steel);
  }
  M.box(cx,y+h-1.3,z-3,w+.24,1.3,d+.24,steel);
 }
 M.box(x-15,4,z+39.2,21,2.6,2.1,0xbac4c9,3);
}

function buildOne57({M,collider}, {x,z}){
 midtownBox(M,collider,x-3,z+8,.2,52,65,25.8,3,0xc9e6f3);
 const profile=[
  [26,27],[85,27],[94,26],[101,23],[106,18],[108,13],
  [148,13],[159,12],[167,9],[173,4],[175,-1],
  [223,-1],[232,-2],[239,-5],[244,-10],[246,-14],
  [282,-14],[292,-15],[300,-19],[304,-23],[306,-26.4]
 ].map(([y,south])=>[y,-19,19,-27,south]);
 const tints=[0xc4e8fb,0xaccbdc,0xc4e0ef,0xb1d9ed],materials=[3,0,3,1];
 for(let n=1;n<profile.length;n++)glassSection(M,collider,x,z,profile[n-1],profile[n],tints,materials);
 M.flat(x,306,z-26.7,38,.6,0xb4cedd);
 // Irregular blue and silver panes distinguish the side curtain walls.
 const random=seeded(1157),palette=[0x80accb,0x30566d,0xd7edf5,0x96aaba,0x648ba6];
 for(const side of [-1,1]){
  for(let n=1;n<profile.length;n++){
   const [y0,,,,south0]=profile[n-1],[y1,,,,south1]=profile[n];
   const edge=Math.min(south0,south1);
   for(let y=Math.ceil(y0/3.75)*3.75;y+3.5<y1;y+=3.75){
    for(let v=-25.5;v+2.6<edge;v+=3.0){
     if(random()>.47)continue;
     const color=palette[Math.floor(random()*palette.length)];
     const X=x+side*19.055,Z=z+v;
     const a=[X,y,Z+2.68],b=[X,y,Z],c=[X,y+3.38,Z],d=[X,y+3.38,Z+2.68];
     if(side===1)M.quad(a,b,c,d,color,3,.095,.118);
     else M.quad(b,a,d,c,color,3,.095,.118);
    }
   }
  }
 }
 M.box(x-3,4.2,z+41.25,29,.65,2,0xc3d9e4,3);
}

function buildSteinwayTower({M,collider,scene}, {x,z}){
 const stone=0xe1c7a3,terracotta=0xd1aa84,bronze=0xc19d77,glass=0xa9d0e5;
 // Steinway Hall's masonry frontage sits in front of the slender shaft.
 midtownBox(M,collider,x,z+30,.2,49,29,15.8,8,stone);
 midtownBox(M,collider,x-2,z+28,16,44,29,13,6,stone);
 midtownBox(M,collider,x+1,z+27,29,35,26,6,6,stone);
 for(const [y,w,v,d] of [[4.5,50,30,29.8],[15.2,50,30,30],[27.8,44.6,28,29.5]]){
  M.box(x,y,z+v,w,.65,d,0xd3b797);
 }
 for(let n=-3;n<=3;n++)M.box(x+n*6,4.8,z+44.4,.55,10.4,.42,stone);

 shopSign(scene,'STEINWAY HALL',x,5.5,z+44.96,12,'#3b3028',0);
 for(let j=-2;j<=2;j++){
  M.box(x+j*5,.2,z+44.6,3.8,4.4,.38,0x293a41);
  M.box(x+j*5,.2,z+44.85,.12,4.4,.11,bronze);
 }
 const setbacks=[
  [0.2,32,16,24],[32,171,12.5,20],[171,211,12.5,18.4],[211,244,12.5,16.7],
  [244,274,12.5,15],[274,298,12.5,12.9],[298,319,12.5,10.8],[319,338,12.5,8.5],
  [338,356,12.5,6.1],[356,370,12.5,3.8],[370,382,12.5,1.7],[382,393,12.5,-.6],
  [393,404,12,-3],[404,413,11,-5.5],[413,422,10,-8],[422,429,8.4,-10.4],
  [429,435,6.2,-12.7]
 ];
 const north=-16.8;
 for(const [bottom,top,half,south] of setbacks){
  const a=[bottom,-half,half,north,south],b=[top,-half,half,north,south];
  glassSection(M,collider,x,z,a,b,[glass,bronze,glass,bronze],[3,1,3,1]);
  for(const [edge,sign] of [[north,-1],[south,1]]){
   for(let j=-4;j<=4;j++)M.box(x+j*half/4,bottom,z+edge+sign*.14,.16,top-bottom,.23,bronze);
   M.box(x,top-.55,z+edge+sign*.18,half*2,.55,.42,0xffde9f,-6);
  }
  M.flat(x,top,z+(north+south)/2,half*2,south-north,0x9f8f84);
  for(const side of [-1,1]){
   for(let v=north+.56;v<south-.35;v+=2.21){
    const rib=Math.round((v-north)/2.21);
    // Fluted ceramic fins vary in depth along the east and west faces.
    for(let y=bottom;y<top;y+=5){
     const depth=.38+.27*Math.sin(y*.084+rib*.66);
     M.box(x+side*(half+depth/2),y,z+v,depth,Math.min(5,top-y),.86+depth,rib%3===1?terracotta:stone);
    }
    M.box(x+side*(half+.21),bottom,z+v+.93,.38,top-bottom,.19,0x977042);
   }
  }
 }
 for(let n=-5;n<=5;n++){
  const top=434.75-Math.abs(n)*.58;
  M.box(x+n*1.06,429,z+n*.11-16,.16,top-429,.18,0xc7aa87);
 }
}

function build53W53({M,collider}, {x,z}){
 midtownBox(M,collider,x+18,z,.2,58,64,9.8,3,0xc0c9cc);
 midtownBox(M,collider,x+24,z,10,46,62,17,1,0xc5ced0);
 const profile=[
  [5,-26,25,-34,30],[48,-25,24,-32,30],[98,-24,23,-30,29],
  [147,-22,21,-28,26],[194,-19,18,-25,22],[236,-15,14,-22,17],
  [271,-11,10,-19,8],[298,-7,6,-16,-3],[320,-2.2,1.1,-13,-9.5]
 ];
 const tint=[0x869da8,0x8498a5,0xa4b9c1,0x899da6];
 for(let n=1;n<profile.length;n++)glassSection(M,collider,x,z,profile[n-1],profile[n],tint,[0,2,3,2]);
 M.flat(x-.55,320,z-11.25,3.3,3.5,0x3a4146);
 // Each face carries asymmetric structural diagonals that follow its changing slope.
 const outward=[[0,.16],[.16,0],[0,-.16],[-.16,0]];
 const pattern=[[.04,.47,.85],[.22,.65,.96],[.12,.44,.76],[.05,.35,.88],
  [.18,.58,.99],[.06,.36,.77],[.23,.63,.94],[.06,.50,.96],[.17,.62,.95]];
 for(let face=0;face<4;face++){
  const [dx,dz]=outward[face],next=(face+1)%4;
  const point=(ring,t)=>[mix(ring[face][0],ring[next][0],t)+dx,ring[face][1],mix(ring[face][2],ring[next][2],t)+dz];
  for(let n=1;n<profile.length;n++){
   const a=towerRing(x,z,profile[n-1]),b=towerRing(x,z,profile[n]);
   const bottom=pattern[(n-1+face*2)%pattern.length],top=pattern[(n+face*2)%pattern.length];
   for(const [start,end] of [[bottom[0],top[1]],[bottom[2],top[1]],[bottom[1],top[2]]]){
    const w=n<6?.031:.045;
    M.quad(point(a,start-w),point(a,start+w),point(b,end+w),point(b,end-w),0x343d44);
   }
  }
 }
}

function buildPark270({M,collider,trees,scene}){
 const x=245,z=-1683,metal=0xb59472;
 midtownBox(M,collider,x,z,.2,48,35,20,2,0x768391);
 for(let j=-3;j<=3;j++){
  trees.push([x+15*j,z+36,7],[x+15*j,z-36,7]);
 }
 shopSign(scene,'JPMORGAN CHASE',x,6,z+17.8,22,'#282321',0);
 // Fan columns carry the stepped volumes above the lobby.
 for(const s of [-1,1]){
  for(const a of [-32,0,32])for(const d of [-1,1]){
   const u=x+a,v=z+s*28;
   M.quad([u-1,.2,v],[u+1,.2,v],[u+15*d+1,20,v],[u+15*d-1,20,v],metal);
   M.quad([u+1,.2,v],[u-1,.2,v],[u+15*d-1,20,v],[u+15*d+1,20,v],metal);
   collider(u,v,2,2,20);
  }
 }
 for(const [y,top,w,d] of [[20,96,94,58],[96,167,80,56],[167,240,66,52],[240,309,54,48],[309,375,43,43],[375,408,33,37],[408,423,25,30]]){
  const h=top-y;
  midtownBox(M,collider,x,z,y,w,d,h,2,0x98867d);
  M.box(x,y,z,w+1,2,d+1,0x504039);
  M.box(x,top-.6,z,w+.8,.6,d+.8,0xffd295,-6);
  for(const side of [-1,1]){
   for(let i=-6;i<=6;i++)M.box(x+i*w/12,y,z+side*d/2,.54,h,.85,metal);
   for(let i=-4;i<=4;i++)M.box(x+side*w/2,y,z+i*d/8,.85,h,.55,metal);
   for(const sign of [-1,1]){
    const X=x+side*(w/2+.55);
    for(const [lo,hi,a,b] of [[y,y+h/2,0,sign*d/2],[y+h/2,top,sign*d/2,0]]){
     const pts=[[X,lo,z+a-1],[X,lo,z+a+1],[X,hi,z+b+1],[X,hi,z+b-1]];
     M.quad(...pts,metal);M.quad(...pts.reverse(),metal);
    }
   }
  }
 }
}
function buildBankTower({M,collider,scene,trees}){
 const x=57,z=-1479,steel=0xc1d6d8;
 midtownBox(M,collider,x+18,z,.2,113,65,21,3,0xa4b9c3);
 shopSign(scene,'ONE BRYANT PARK',x,6,z+32.7,21,'#233743',0);
 for(let j=0;j<6;j++)trees.push([x-30+19*j,z+37,7]);
 const rings=[[21,-35,35,-31,31],[95,-35,35,-31,31],[196,-32,31,-31,29],[239,-29,29,-31,21],[266,-27,24,-31,10],[288,-25,12,-31,-9]];
 for(let i=1;i<rings.length;i++){
  const a=rings[i-1],b=rings[i];
  glassSection(M,collider,x,z,a,b,[0xb3dce2,0x9dcacc,0xc9e4ec,0x98b7ce],[3,0,3,1]);
  const low=towerRing(x,z,a),high=towerRing(x,z,b);
  for(let j=0;j<4;j++){
   const shift=[[0,.17],[.17,0],[0,-.17],[-.17,0]][j];
   const at=(r,f)=>[mix(r[j][0],r[(j+1)%4][0],f)+shift[0],r[j][1],mix(r[j][2],r[(j+1)%4][2],f)+shift[1]];
   for(let k=0;k<12;k++)M.quad(at(low,k/12),at(low,k/12+.008),at(high,k/12+.008),at(high,k/12),steel);
  }
 }
 // The glass screen climbs toward the northwest mast.
 const rim=towerRing(x,z,rings[rings.length-1]);
 const tips=rim.map(([u,y,v],j)=>[u,[292,288.2,297,310][j],v]);
 for(let j=0;j<4;j++){
  const k=(j+1)%4;
  M.quad(rim[j],rim[k],tips[k],tips[j],0xa9dcea,3,.9,.52);
  M.box(tips[j][0],288,tips[j][2],.38,tips[j][1]-288,.38,steel);
 }
 M.quad(...tips,steel);
 collider(x-16,z-21,18,20,310);
 collider(x+2,z-21,18,20,297);
 M.tube(x-18,288,z-24,2.1,28,1.15,steel,12);
 M.tube(x-18,316,z-24,1.15,50,.22,0xb8ecff,10,-6);
 collider(x-18,z-24,4,4,366);
 M.tube(x+6,288,z-18,1,16,.3,steel,8);
 collider(x+6,z-18,2,2,304);
}
function buildBryant({M,trees,collider,breakable},b){
 b.park=true;
 const x=77,z=-1377;
 M.flat(x,.22,z,130,78,0xc8b89f);
 M.flat(x,.24,z,79,39,0x78a14c,-5);
 for(const side of [-1,1]){
  for(let i=-5;i<=5;i++){
   trees.push([x+10*i,z+side*32,10+Math.cos(i)*2]);
   streetBench(breakable,x+10*i,z+side*24,side);
  }
  for(let i=-2;i<=2;i++)trees.push([x+side*58,z+12*i,10]);
 }
 M.tube(x-50,.23,z,4,.7,4,0x8c8172,20);
 M.tube(x-50,.94,z,3.6,.1,3.6,0x72bed0,20);
 M.tube(x-50,1,z,.44,2,.82,0x64594d,12);
 M.tube(x-50,3,z,1,.45,2,0x776758,16);
 collider(x-50,z,7,7,3.45);
}
