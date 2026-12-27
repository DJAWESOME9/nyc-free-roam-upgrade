'use strict';
// Compact named interiors use the same colliders as the visible buildings.
const metroEntries=[];
const serviceLots=new Map([
 ['Jamaica',['Jamaica Medical Center','Hospital']],['Bayside',['Bayside Motors','Garage',29000]],
 ['Forest Hills',['Austin Street Bistro','Restaurant',32000]],['Hollis',['Hollis Community Bank','Bank']],
 ['Queens Village',['Queens Village House','Home',24800]],['Rockaway Park',['Surfside Inn','Hotel']],
 ['Far Rockaway',['Rockaway Beach House','Home',55000]],['Howard Beach',['Bayview Grill','Nightclub',45000]],
 ['Jackson Heights',['Roosevelt Market','Grocery']],['Sunnyside',['Sunnyside Studio','Home',18500]],
 ['East New York',['East New York General','Hospital']],['Bedford-Stuyvesant',['Bedford Brownstone','Home',42000]],
 ['Canarsie',['Canarsie Auto','Garage',26000]],['Brighton Beach',['Brighton Beach Club','Nightclub',63000]],
 ['Bay Ridge',['Bay Ridge Hotel','Hotel']],['Greenpoint',['Greenpoint Coffee','Café',21000]],
 ['Sheepshead Bay',['Emmons Avenue Seafood','Restaurant']],['Midwood',['Midwood Outfitters','Clothing']],
 ['Ridgewood',['Ridgewood Coffee Co.','Café',23000]],['Ramsey',['Ramsey House','Home',51000]],
 ['Paramus',['Paramus Auto Mall','Garage',48000]],['Westwood',['Westwood Cinema','Cinema']],
 ['Teaneck',['Cedar Lane Books & Coffee','Café']],['East Rutherford',['Meadowlands Hotel','Hotel']],
 ['Mahwah',['Ramapo Valley Clinic','Hospital']],['Rutherford',['Rutherford Police','Police']],
 ['Elmhurst',['Elmhurst Hospital','Hospital']],['Brownsville',['Brooklyn East Precinct','Police']],
 ['St. Albans',['Queens South Precinct','Police']],['Glen Rock',['Glen Rock Market','Grocery']]
]);
function buildKennedy({M,scene,collider}){
 const a=airports.find(a=>a.code==='JFK'),{x,z}=a;
 const terminal=z-224;
 // Terminal frontage, arrivals arcade and hotel with a split wing roof.
 for(const s of [-1,1]){
  M.box(x+s*207,.08,terminal-18,92,27,45,0x9fc0d1,2);
  M.box(x+s*207,27,terminal-18,97,1,49,0xeeeeea);
  collider(x+s*207,terminal-18,92,45,28);
  M.box(x+s*404,.04,terminal-5,116,12,48,0xcec8ba,8);
  collider(x+s*404,terminal-5,116,48,12);
  for(let i=-4;i<=4;i++){
   const X=x+404*s+i*12;
   M.flat(X,.1,terminal-50,.21,18,0xf5f3ef);
  }
 }
 for(let i=-12;i<=12;i++){
  const X=x+i*12;
  M.box(X,0,terminal-48,.65,6,.65,0xd6e1e4);
  M.box(X,5.9,terminal-44,12.1,.65,15,0xf2f2ef);
  M.box(X,6.2,terminal-51.6,11.9,.23,.2,0x8deaff,-6);
 }
 M.flat(x,.06,z-300,1830,22,0x454c56);
 for(let i=-44;i<=44;i++)M.flat(x+i*20,.08,z-300,9,.19,0xffffff);
 for(const [offset,label] of [[-192,'TERMINAL  1'],[0,'JFK   •   TERMINAL  4'],[192,'TERMINAL  8']]){
  shopSign(scene,label,x+offset,14,terminal-41,offset?48:79,'#092848');
 }
 const X=x-617;
 M.box(X,0,terminal,117,18,36,0x95b1c2,1);collider(X,terminal,117,36,18);
 for(let s of [-1,1])for(let k=0;k<12;k++){
  const h=14+.11*k*k;
  M.box(X+s*(k*4.6+2),h,terminal-24,5,1.3,35,0xfaf7e8);
 }
 M.box(X,0,terminal-27,57,13,19,0x9ac6da,3);collider(X,terminal-27,57,19,13);
 shopSign(scene,'TWA   HOTEL',X,10,terminal-37,28,'#be272d');
 metroEntries.push(['TWA Hotel','Hotel',X,terminal-27],['JFK Terminal 4','Airport',x,terminal]);
}
function buildMetroParcels(ctx,forest,flush){
 const {M,scene,trees,collider,updates}=ctx,lots=new Set();
 const panes=[0xb96853,0x965649,0xe1c7a2,0xa5acaf,0xd8dfda,0xc49b80],roof=0x5a5d64;
 const accents=[0x1b6766,0xb24334,0x245186,0x80475b,0xca942c];
 const green=0x68914f,stone=0xd8cfbb,white=0xf4f2ed,slate=0x354b5b,brass=0xe4ab52;
 const key=(x,z)=>x+','+z;
 function solid(x,z,w,d,h,kind){
  const b=collider(x,z,w,d,h);if(b&&kind)b.indoorKind=kind;return b;
 }
 function tree(x,z,h=9,c=0x477442){
  M.box(x,0,z,.36,h*.61,.36,0x70503b);
  M.tube(x,h*.3,z,h*.17,h*.53,h*.19,c,6);
  M.tube(x,h*.83,z,h*.19,h*.2,0,c,6);forest.push([x,z,h]);
 }
 function lawn(x,z,w,d,c){
  const r=c>>16,g=c>>8&255;
  M.flat(x,.086,z,w,d,c,g>r?-5:c===0xeed59a?-51:-3);
 }
 function streetfront(a,x,z,rng){
  const large=a.kind==='hub'||a.kind==='city',town=a.region==='bergen',count=large?4:5;
  const height=town?1+Math.abs(a.i+a.j)%3:3,spacing=121/count;
  const special=serviceLots.get(a.name);
  lawn(x,z,134,82,0xbeb8ac);
  for(let n=0;n<count;n++){
   const X=x-60.5+spacing*(n+.5),w=spacing-1,h=(height+Math.floor(rng()*(large?9:3)))*3.55;
   const shop=16+Math.floor(rng()*16);
   M.box(X,.12,z,w,4.4,44,white,shop);
   M.box(X,4.52,z,w,h,44,panes[Math.floor(rng()*6)],town?9:7,roof);
   M.box(X,h+4.45,z,w+.6,.52,44.5,stone);
   M.box(X,h+5,z+5,w*.31,1.45,6,0x919999);
   for(const s of [-1,1]){
    M.box(X,3.89,z+s*22.51,w-.9,.47,1.4,accents[(n+Math.abs(a.i))%5]);
    M.box(X,.18,z+s*22.07,2,2.98,.18,slate);
   }
   const primary=n===Math.floor(count/2);
   const shopBlock=solid(X,z,w,44,h+5,primary&&special?special[1]:['Café','Restaurant','Grocery','Clothing','Bank'][n]);
   if(shopBlock)shopBlock.mainStreet=true;
   if(primary){
    if(special)metroEntries.push([special[0],special[1],X,z,special[2]]);
    shopSign(scene,a.name.toUpperCase(),X,6,z-22.3,w*.94,'#224740');
   }
  }
  for(const s of [-1,1])for(let n=-2;n<=2;n++){
   if(n===0)continue;
   M.box(x+n*25,.13,z+s*30,3.4,.52,2.4,0x6e7175);
   tree(x+n*25,z+s*30,6.1+rng()*2);
   M.box(x+n*25+4,.47,z+s*30,3,.21,.75,0x896647);
  }
 }
 function tower(x,z,w,d,h,c,type){
  M.box(x,.1,z,w+6,6,d+4,white,17);
  M.box(x,6,z,w,10,d,c,8);
  const smooth=type%3===1;
  const levels=smooth?1:3;
  for(let k=0;k<levels;k++){
   const y=16+(h-16)*k/levels,H=(h-16)/levels,W=w-k*3,D=d-k*3;
   M.box(x,y,z,W,H,D,c,type%2?2:3,0xbac2c4);
   for(const s of [-1,1]){
    M.box(x+s*(W/2-.9),y,z,2,H,D+.5,type%2?0x404959:0xe6e6dd);
    for(let n=-1;n<=1;n++)M.box(x+n*W*.24,y,z+s*D/2,.51,H,.45,0xe0e1d9);
   }
   M.box(x,y+H-.9,z,W+.52,.8,D+.52,white);
   for(let u=5;u<H;u+=8)M.box(x,y+u,z,W+.22,.22,D+.22,type%2?0x466073:white);
  }
  M.box(x,h,z,w*.55,5,d*.6,0x8a979d,2);M.box(x,h+5,z,w*.57,.5,d*.61,0xc7f4fa,-6);
  if(type%3===0)M.tube(x,h+5,z,.55,12,.14,0xe0dfdf,6);
  solid(x,z,w+6,d+4,h+5.5,'Office');
 }
 function skyline(a,x,z,dx,dz,rng){
  const wp=a.name==='White Plains',center=!dx&&!dz;
  const main=wp?'Ritz-Carlton Towers':'New Rochelle Tower';
  lawn(x,z,134,82,0xbdbbb4);
  if(center){
   if(wp){
    for(const s of [-1,1])tower(x+s*28,z,34,41,s===1?173:157,0x9db9cf,2);
   }else{
    tower(x-28,z,34,41,79,0xd6b892,1);
    tower(x+28,z,34,41,129,0xe1c4a2,3);
    for(const s of [-1,1])M.box(x+28+s*13,92,z,4,47,37,0xcda879,8);
    M.box(x+28,132,z,22,6,27,0x729fb0,3);
    M.tube(x+28,138,z,13,13,2,0x60847d,8);
   }
   shopSign(scene,wp?'WHITE PLAINS':'NEW ROCHELLE',x+28,4,z-22.2,25,'#244a69');
   metroEntries.push([main,'Observation deck',x+28,z],[wp?'White Plains Sky Lounge':'New Roc Social','Nightclub',x-28,z,81000]);
  }else{
   const length=2+Math.floor(rng()*2);
   for(let i=0;i<length;i++){
    const X=x-56+(i+.5)*112/length;
    const h=35+Math.floor(rng()*(wp?83:70))+(dx===1&&!dz?14:0);
    if(!wp&&i===0){
     M.box(X,.1,z,31,8,33,0xe1c9ae,20);M.tube(X,8,z,15,h,15,0x85a2bd,18,2);
     for(let j=8;j<h;j+=5)M.tube(X,j,z,15.3,.46,15.3,white,18);
     solid(X,z,31,33,h+8,'Office');continue;
    }
    tower(X,z+(i%2?6:-6),length===2?35:26,29,h,[0xa9c8d1,0xb2c4df,0xd5c7b7,0x7f9ebb][Math.floor(rng()*4)],Math.floor(rng()*5));
   }
  }
  for(let j=-2;j<=2;j++)if(j!==0)tree(x+23*j,z-33,8);
 }
 function housing(x,z,i,j,rng,urban,detail){
  const dense=urban&&((i<42&&j<35)||j<0&&i<52);
  const estate=!urban&&j<-55,coastal=j>=43&&i>=35;
  const count=dense?(detail?7:4+Math.floor(rng()*3)):estate?3:coastal||detail?5:3+Math.floor(rng()*2);
  const step=120/count,facade=Math.floor(rng()*6);
  const gardens=[0x789862,0x668d54,0x668365,0x8a9e68];
  lawn(x,z,134,82,dense?0xaaa89f:gardens[Math.floor(rng()*4)]);
  for(const side of [-1,1]){
   M.flat(x,.124,z+side*39.3,134,3.4,0xbfbab2,-3);
   M.flat(x+side*65.3,.124,z,3.4,75.2,0xbfbab2,-3);
  }
  // Back-to-back terraces or two wings enclosing a planted court.
  // Keep the rear doors and stoops inside each block's sidewalk.
  const layout=rng();
  if(dense&&layout<.57){
   const court=layout<.23,units=court?3:4+Math.floor(rng()*3),pitch=120/units;
   const baseHeight=court?17+Math.floor(rng()*10):6.7+Math.floor(rng()*4);
   M.flat(x,.145,z,119,court?20:12,0x709359,-5);
   for(const side of [-1,1]){
    for(let k=0;k<units;k++){
     if(court&&k===1&&side===1)continue;
     const X=x-60+(k+.5)*pitch,h=baseHeight+Math.floor(rng()*3)*3.1;
     const d=court?21+rng()*2:23+rng()*4,w=pitch-(court?1.5:.5);
     const Z=z+side*(32-d*.5-rng()*2),style=(facade+k+(side>0?1:0))%5;
     const tile=[7,9,10,8,14][style],roof=[0x514d4a,0x87807a,0xb2aea0,0x6a6a68,0x595a60][style];
     M.box(X,.14,Z,w,h,d,panes[style],tile);
     M.box(X,h,Z,w+.11,.51,d+.11,0xafa294,-1,roof);
     const b=solid(X,Z,w,d,h+.51,'Home');
     if(b)b.residence={dense,style,h,groundZ:z};
     const front=Z+side*d/2;
     M.box(X-4,.14,front+side*.2,2.23,2.91,.45,slate);
     M.box(X-4,3,front+side*.72,3.01,.23,1.68,accents[style]);
     if(court){
      for(const q of [-1,1])M.box(X+q*(w/2-1.1),.15,front+side*.26,.76,h,.54,stone);
      M.box(X+7,h+.46,Z-2,5.4,2.98,4,0x716f6b,-1,0x525656);
     }
    }
   }
   for(const off of [-47,-19,19,47])tree(x+off,z,7+rng()*6);
   if(court){
    M.flat(x,.16,z+19,4,38,0xb7ab99,-3);
    for(const q of [-1,1]){
     M.flat(x+q*10,.16,z+18,14,33,0x688953,-5);
     tree(x+q*10,z+22,9+rng()*5);
     M.box(x+q*5,.15,z+12,1,.48,4,0x975931);
    }
   }
   return;
  }
  const offset=(rng()-.5)*(dense?15:10);
  for(let k=0;k<count;k++){
   const X=x-60+(k+.5)*step,Z=z+offset+(rng()-.5)*(dense?2:8);
   const h=dense?9+3.25*Math.floor(rng()*(detail?5:4)):5.8+Math.floor(rng()*4);
   const w=step*(dense?.97:estate?.7:.56+rng()*.20),d=dense?31+Math.floor(rng()*12):19+rng()*8;
   const c=panes[(k+facade)%panes.length],front=Z-d/2,style=(facade+k)%5;
   const cladding=dense?[7,8,10,9,14]:[6,8,11,14,15];
   const shingles=[0x4c5761,0x656163,0x704e41,0x575657,0x465055][style];
   const rise=dense?.65:2.7+rng()*2.25;
   M.box(X,.14,Z,w,h,d,dense?c:coastal?[0xd6ece9,0xc2dded,0xf7e9ce,0xefeceb,0xdccab8][style]:0xefe4d3,cladding[style],shingles);
   const b=solid(X,Z,w,d,h+rise,'Home');
   if(b)b.residence={dense,estate,style,h,groundZ:z};
   if(dense){
    M.box(X,h,Z,w+.32,.68,d+.29,0xb5aaa0,-1,[0xb3ac9e,0x575452,0x8f8b86,0x686a6d,0x94887a][style]);
    if(detail){
     for(let f=0;f<4;f++)M.box(X-3,.12,front-2.4+f*.56,3,.23+f*.24,.6,stone);
     for(let f=4;f<h-2;f+=3.25)M.box(X+2.5,f,front-.66,4,.23,1.5,slate);
    }
    M.box(X-3,detail?1:.15,front-.08,1.8,2.7,.2,slate);
   }else{
    const hip=style===1||style===4?d*.28:0;
    for(const s of [-1,1]){
     const edge=X+s*(w/2+.4),start=Z-d/2-.41,end=Z+d/2+.41;
     M.quad([edge,h,start],[edge,h,end],[X,h+rise,end-hip],[X,h+rise,start+hip],shingles,-4);
     const face=Z+s*(d/2+.41),top=[X,h+rise,face-s*hip];
     M.quad([X-w/2-.4,h,face],[X+w/2+.4,h,face],top,top,hip?shingles:c,hip?-4:-1);
    }
    const len=front-z+41;
    M.flat(X+4,.17,front-len*.5,5.6,len,0xa79e90,-3);
    M.box(X+4,.14,front-.18,5.1,2.9,.4,white);
    M.box(X-3,.15,front-.13,1.95,2.9,.3,0x354c46);
    M.flat(X-3,.16,front-len*.5,1.45,len,0xb6afa1,-3);
    if(estate&&rng()<.49){
     M.flat(X,.15,Z+21,13,7,stone);M.flat(X,.17,Z+21,11.7,5.9,0x228c9d);
    }
   }
   if(k%2===(facade%2)){
    const U=X-w*.37,V=z+(dense?33:29)+(rng()-.5)*5,H=7+rng()*8;
    if(detail)tree(U,V,H);
    else{
     M.box(U,.1,V,.36,H*.56,.36,0x584635);
     M.tube(U,H*.32,V,H*.26,H*.56,H*.17,0x3b6743,6);
     forest.push([U,V,H]);
    }
   }
  }
 }
 function park(a,x,z,main,rng){
  const k=a.kind,beach=k==='beach',marsh=k==='marsh';
  lawn(x,z,154,102,beach?0xeed59a:marsh?0x789354:green);
  const trail=beach?0xaf855a:stone;
  M.flat(x,.112,z,154,4,trail);M.flat(x,.12,z,4,102,trail);
  if(beach){
   M.flat(x,.15,z+15,154,9,0xbf9461);
   for(let i=-12;i<=12;i++)M.flat(x+i*6,.16,z+15,.09,9,0x7c644e);
   for(let i=-4;i<=4;i++){
    const X=x+i*13,Z=z-9-rng()*20;
    M.box(X,.1,Z,.13,2.1,.13,white);
    M.tube(X,2.2,Z,2.5,.95,.12,i%2?0xff6146:0x219db7,9);
    M.flat(X+1,.13,Z+1,1.1,2.4,i%2?0x409aca:0xf66945);
   }
  }else if(marsh||k==='meadow'&&!main){
   for(let i=0;i<22;i++)M.flat(x+Math.sin(i*.25)*8-30,.14,z-25+i*2.5,26+11*Math.cos(i*.18),2.51,0x3996a6);
   M.box(x-30,.21,z,57,.3,4.4,0x946944);
   for(let i=0;i<18;i++)M.box(x-56+i*3,.2,z+2,.14,1.2,.14,0x584830);
  }else if(main&&k==='fieldPark'){
   M.flat(x,.18,z,91,55,white);M.flat(x,.19,z,90,54,0x5b9b56);
   M.flat(x,.2,z,.3,54,white);
   for(const s of [-1,1]){
    for(const t of [-1,1])M.box(x+s*45,.2,z+t*4,.21,2.5,.22,white);
    M.box(x+s*45,2.7,z,.21,.2,8.2,white);
    for(const t of [-1,1]){
     M.flat(x+s*37.5,.21,z+t*14,15,.22,white);
     for(let j=0;j<5;j++){
      M.box(x+t*21,.18,z+s*(29+j),25,.4+j*.43,1,0xa8b6b9);
      M.box(x+t*21,.58+j*.43,z+s*(29+j),25,.1,.75,0x335479);
     }
    }
    M.flat(x+s*30,.21,z,.27,28,white);
   }
  }else if(main&&k==='garden'){
   for(const s of [-1,1])for(const t of [-1,1]){
    const X=x+25*s,Z=z+16*t;
    for(let i=-4;i<=4;i++)M.box(X+.2,.13,Z+i*1.85,33,.53,1.4,[0xd15b78,0xef814a,0xe9bf52,0x8f64bd][(i+4)%4]);
   }
   M.tube(x,.12,z,8,.55,8,stone,22);M.tube(x,.68,z,7,.1,7,0x54a6b6,22);
   M.tube(x,.71,z,1.23,3,.46,stone);M.tube(x,3.71,z,.4,1,2.5,white,16);
  }else if(main&&k==='meadow'){
   M.tube(x,.11,z,12,.2,12,stone,24);
   for(let i=0;i<8;i++)M.tube(x+7*Math.sin(i*PI/4),.21,z+7*Math.cos(i*PI/4),.39,5,.34,white);
   M.tube(x,5.2,z,9.5,4,.25,0x476c63,12);
  }
  const count=k==='woods'?39:beach?0:17;
  for(let n=0;n<count;n++){
   const X=x+(rng()-.5)*118,Z=z+(rng()-.5)*68;
   if(Math.abs(X-x)<4||Math.abs(Z-z)<4||main&&k!=='woods'&&Math.abs(X-x)<48||marsh&&X<x)continue;
   tree(X,Z,7+rng()*11,[0x336545,0x51804a,0x599140][n%3]);
  }
  if(main){
   for(const s of [-1,1])M.box(x-11+s*4,0,z-37,.23,3,.23,slate);
   shopSign(scene,a.name,x-11,2.6,z-37.2,12,'#1a5947');
  }
 }
 function sight(a,x,z,rng){
  const k=a.kind,front=z-22;
  if(k==='mallHall'){
   mallExterior(ctx,a,x,z);metroEntries.push([a.name,'Mall',x,z+6]);return;
  }
  if(parkLots.has(a.i+','+a.j))return park(a,x,z,true,rng);
  lawn(x,z,134,82,k==='pier'?0xab9069:green);
  M.flat(x,.12,z-25,24,30,stone);
  let kind='Museum',X=x,Z=z;
  if(k==='arch'){
   M.tube(x,.11,z,33,.1,33,stone,40);
   for(const s of [-1,1]){
    M.box(x+s*10,.2,z,7,21,14,0xd3c7af);solid(x+s*10,z,7,14,21,'Museum');
    for(const t of [-1,1])M.tube(x+s*10,1,z+t*7,1.35,17,1.1,white);
    M.box(x+s*10,17,z-7.6,5,1.5,1,0x997742);
   }
   M.box(x,20,z,30,5,16,stone);M.box(x,25,z,32,1,17,white);
   M.tube(x,26,z,3,4,.53,0x477067,7);return;
  }
  if(k==='lighthouse'){
   M.tube(x,0,z,7,24,4.3,white,16);M.tube(x,18,z,5.1,5,4.7,0xa42c26,16);
   M.tube(x,24,z,6,1,6,slate,16);M.tube(x,25,z,3.5,4,3.5,0xffe496,12,-6);M.tube(x,29,z,5,3,.6,slate,12);
   solid(x,z,12,12,30,'Observation deck');kind='Observation deck';
  }else if(k==='castle'||k==='fort'){
   M.box(x,.15,z,51,16,30,0xb8b1a0,8);
   for(const s of [-1,1])for(const t of [-1,1]){
    const X=x+s*24,Z=z+t*14,h=k==='fort'?16:26;
    M.tube(X,.1,Z,7.5,h,7.5,0xa39b87,12,9);M.tube(X,h,Z,8,1.5,8,stone,12);
    for(let j=0;j<12;j++)M.box(X+7*Math.cos(j*PI/6),h+1,Z+7*Math.sin(j*PI/6),1.8,2,1.8,stone);
    solid(X,Z,14,14,h+3,kind);
   }
   M.box(x,.1,z-15,6,7,1,slate);solid(x,z,51,30,16,kind);
  }else if(k==='arena'){
   for(let n=0;n<26;n++){
    const angle=n*TAU/26;
    if(n===13)continue;
    const X=x+46*Math.sin(angle),Z=z+27*Math.cos(angle);
    M.box(X,0,Z,12,13,9,0x8998a2,6);
    solid(X,Z,12,9,13,'Cinema');
    for(let j=0;j<5;j++)M.box(x+(39-j)*Math.sin(angle),9-j*1.45,z+(22-j)*Math.cos(angle),9,1,3,0x345479);
   }
   M.flat(x,.13,z,60,25,0xa16b43);M.box(x,0,z+10,29,2,8,slate);M.box(x,1,z+14,27,13,1,0x152739);
   for(let i=-5;i<=5;i++)M.box(x+i*2.3,7,z+13,1.6,2+Math.abs(i),.5,accents[Math.abs(i)%5],-6);
   shopSign(scene,a.name,x,11,z+12,21,'#7b3040');return;
  }else if(k==='dam'){
   M.box(x,0,z+14,124,31,16,0xb7b7b2);solid(x,z+14,124,16,31,'Observation deck');
   for(let i=-6;i<=6;i++)M.box(x+9*i,0,z+3,4,29,8,0x969a97);
   for(const s of [-1,1])M.box(x+53*s,29,z+14,11,9,15,stone);
   M.flat(x,.15,z-18,100,21,0x508a9d);Z=z+14;kind='Observation deck';
  }else if(k==='farm'||k==='zoo'){
   for(let i=-5;i<=5;i++)M.box(x+i*9,.16,z-17,7,.9,24,i%2?0x7da144:0x63833f);
   for(const s of [-1,1]){
    M.box(x+s*36,.14,z+15,31,10,25,0xb34838,9);solid(x+s*36,z+15,31,25,10,'Museum');
    M.tube(x+s*54,0,z+17,4,14,4,0xd4d6cc,12);
   }
   for(let i=-4;i<=4;i++){
    const X=x+10*i,Z=z-13+6*Math.sin(i*9),c=i%2?0xd6be95:0x6b4a35;
    M.box(X,.73,Z,1.6,.77,.8,c);M.box(X+.85,1.15,Z,.5,.74,.52,c);
    for(const s of [-1,1])for(const t of [-1,1])M.box(X+s*.53,.13,Z+t*.3,.16,.69,.15,slate);
   }
   X=x+36;Z=z+15;
  }else if(k==='octagon'){
   M.tube(x,.1,z,18,14,18,0xd78677,8,8);M.tube(x,14,z,20,9,7,slate,8);M.tube(x,23,z,6,6,5,white,8);
   M.tube(x,29,z,6,4,.23,slate);solid(x,z,34,34,29,kind);
  }else if(k==='pier'){
   for(const s of [-1,1])for(let i=-8;i<=8;i++)M.box(x+i*7,0,z+s*24,.55,1.5,.55,slate);
   M.box(x,1,z,84,.35,25,0x886646);M.box(x,0,z+12,19,7,11,white,16);
   solid(x,z+12,19,11,7,'Café');kind='Café';Z=z+12;
  }else{
   const civic=['museum','campusHall','manor'].includes(k),w=k==='manor'?42:74;
   kind=({theater:'Cinema',campusHall:'Campus',hangar:'Museum'})[k]||kind;
   M.box(x,0,z,w,18,44,civic?0xe3c7a6:0xb7b9c1,civic?8:3);
   solid(x,z,w,44,19,kind);
   M.box(x,18,z,w+2,1,46,stone);
   if(civic){
    for(let i=-4;i<=4;i++)M.tube(x+i*4,.15,front-3,1.09,14,.84,white,9);
    M.box(x,14,front-3,39,1.5,8,white);
    M.quad([x-20,15,front-7],[x+20,15,front-7],[x,21,front-7],[x,21,front-7],stone);
    M.tube(x,19,z,10,4,9,white,18,9);M.tube(x,23,z,10,7,3,0x547068,18);
   }else{
    M.box(x,4,front-3,w*.74,2.9,6,0x922c31);
    shopSign(scene,a.name,x,5.4,front-6.1,23,'#832d34');
    for(let i=-7;i<=7;i++)M.box(x+i*3,4,front-6.14,.2,.25,.08,0xffdc8c,-6);
   }
  }
  metroEntries.push([a.name,kind,X,Z]);
  for(const s of [-1,1])for(let n=-1;n<=1;n++)tree(x+s*59,z+n*24,9+rng()*4);
 }
 // Process nearby blocks in the same batch for frustum culling.
 const parcels=new Map();
 function plan(i,j,build){
  const x=i*154+77,z=j*102+51,id=key(x,z);
  if(lots.has(id)||!northLand(x,z)||airfield(x,z))return;
  lots.add(id);
  const chunk=Math.floor(i/5)+','+Math.floor(j/7);
  if(!parcels.has(chunk))parcels.set(chunk,[]);
  parcels.get(chunk).push(()=>build(x,z,seeded((i+100)*7631+(j+200)*2417)));
 }
 for(const a of districtVenues)plan(a.i,a.j,()=>buildLeisure(ctx,a));
 for(const a of districtAlleys)plan(a.i,a.j,()=>buildHideout(ctx,{i:a.i,j:a.j,x:a.i*154,z:a.j*102}));
 for(const a of metroSights)plan(a.i,a.j,(x,z,r)=>sight(a,x,z,r));
 for(const a of northernTowns)if(a.region&&a.region!=='sights')plan(a.i,a.j,(x,z,r)=>streetfront(a,x,z,r));
 for(const a of northernTowns)if(a.kind==='skyline')for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
  plan(a.i+i,a.j+j,(x,z,r)=>skyline(a,x,z,i,j,r));
 for(const [id,a] of parkLots){
  const [i,j]=id.split(',').map(Number);plan(i,j,(x,z,r)=>park(a,x,z,false,r));
 }
 for(const a of northernTowns)if(a.region&&a.region!=='sights'){
  const urban=a.region!=='bergen';
  for(let i=a.i-1;i<=a.i+1;i++)for(let j=a.j-1;j<=a.j+1;j++){
   if(metroLots.has(i+','+j))continue;
   plan(i,j,(x,z,r)=>housing(x,z,i,j,r,urban,true));
  }
 }
 for(const a of northernTowns)if(a.kind==='skyline')for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
  if(metroLots.has((a.i+i)+','+(a.j+j)))continue;
  plan(a.i+i,a.j+j,(x,z,rng)=>housing(x,z,a.i+i,a.j+j,rng,Math.abs(i)+Math.abs(j)<4,false));
 }
 for(const [l,n,r,s] of eastDistricts)for(let i=l;i<r;i++)for(let j=n;j<s;j++){
  if(i===44&&j>=34&&j<43||i>=61&&j>=31&&j<43&&i<63)continue;
  plan(i,j,(x,z,rng)=>{
   if((i*11+j*17)%13===0&&rng()<.48)park({kind:'meadow'},x,z,false,rng);
   else housing(x,z,i,j,rng,true,false);
  });
 }
 for(const group of parcels.values()){
  for(const build of group){build();if(M.v.length>420000)flush()}
  flush();
 }
 return lots;
}
