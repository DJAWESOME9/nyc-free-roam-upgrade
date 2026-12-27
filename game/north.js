'use strict';
// Parcels use the same 154 x 102 m grid as the main regional map.
const counties=[
 [-36,-93,-12,-39],[-36,-39,-21,-27],[-4,-66,0,-45],[12,-66,21,-45],[0,-66,12,-58],
 [-4,-114,23,-66],[23,-114,34,-85],[21,-59,24,-54],[22,-54,24,-51]
];
const northernTowns=[
 ['Hackensack',-27,-34,'city'],['Garden State Plaza',-31,-41,'mall'],['Bergen Town Center',-28,-42,'mall'],
 ['American Dream',-32,-30,'mall'],['Paramus',-31,-47,'shops'],['Teaneck',-24,-40],['Leonia',-22,-33],
 ['Palisades Park',-23,-29],['Bergenfield',-24,-48],['Englewood Cliffs',-14,-42,'estate'],
 ['Tenafly',-19,-48,'estate'],['Cresskill',-19,-53],['Demarest',-19,-58],['Closter',-19,-64],
 ['Alpine',-14,-61,'estate'],['Fair Lawn',-34,-49],['Ridgewood',-31,-57,'shops'],['Saddle River',-30,-70,'estate'],
 ['Mahwah',-34,-87],['Overpeck County Park',-24,-35,'park'],['Palisades Forest',-15,-75,'forest'],
 ['Ramapo Valley',-32,-80,'forest'],['Hackensack University Medical Center',-29,-34,'hospital'],
 ['Riverdale',-3,-60,'estate'],['Woodlawn',5,-63],['Fordham University',10,-59,'campus'],['Co-op City',17,-62,'towers'],
 ['Pelham Bay Park',19,-57,'park'],['City Island',23,-53,'harbor'],['Hunts Point',14,-46,'freight'],
 ['Throggs Neck',19,-48,'harbor'],['Bronx Medical Center',6,-60,'hospital'],['Yonkers',0,-72,'city'],
 ['Mount Vernon',6,-70,'shops'],['New Rochelle',15,-74,'city'],['Scarsdale',7,-84,'estate'],['White Plains',8,-94,'city'],
 ['White Plains Hospital',11,-94,'hospital'],['Tarrytown',0,-100,'shops'],['Harrison',15,-88,'estate'],
 ['Rye',20,-87,'harbor'],['Rye Playland',21,-90,'play'],['Greenwich',29,-99,'estate'],
 ['Westchester County Airport',16,-104,'field'],['Rockefeller Preserve',2,-108,'forest'],['Bronx River Woods',9,-77,'forest'],
 ['Van Cortlandt Park',1,-63,'park'],['Westchester Hills Golf Club',12,-89,'golf']
].map(([name,i,j,kind='home'])=>({name,i,j,kind,x:i*154,z:j*102}));
function northLand(x,z){return counties.some(([l,n,r,s])=>x>=l*154-12&&x<=r*154+12&&z>=n*102-12&&z<=s*102+12)}
function northName(x,z){
 if(!northLand(x,z))return '';
 let best=Infinity,name='';
 for(const a of northernTowns){const d=(a.x-x)**2+(a.z-z)**2;if(d<best){best=d;name=a.name}}
 return name;
}
function northGrid(connect){
 function link(i,j,h){
  const field=airfield((i+(h?.5:0))*154,(j+(h?0:.5))*102);
  if(field&&!(field.code==='JFK'&&h&&j===24))return;
  if(!metroParkLane(i,j,h)||expressTiles.has((h?'x':'z')+(h?j:i)+','+(h?i:j)))connect(i,j,h)
 }
 for(const [l,n,r,s] of counties){
  for(let i=l;i<=r;i++)for(let j=n;j<=s;j++){
   const near=l>=7&&n>=-36||n===-27||northernTowns.some(a=>Math.abs(a.i-i)<=2&&Math.abs(a.j-j)<=2&&!['forest','park','golf'].includes(a.kind));
   if(i<r&&(near||expressTiles.has('x'+j+','+i)||j%6===0||j===n||j===s||j===-90||j===-56))link(i,j,true);
   if(j<s&&(near||expressTiles.has('z'+i+','+j)||i%4===0||i===l||i===r||[-31,-22,-14,0,6,15,20,29].includes(i)))link(i,j,false);
  }
 }
 for(const a of northernTowns)for(let k=-2;k<=2;k++){
  if(northLand(a.x+154*(k+.5),a.z))link(a.i+k,a.j,true);
  if(northLand(a.x,a.z+102*(k+.5)))link(a.i,a.j+k,false);
 }
}
function buildNorth({M,trees,collider,scene,updates},land,streets,flush){
 const forest=[];
 const rnd=seeded(34064),colors=[0xa65646,0xe6dabe,0x94a8af,0xc3ab82];
 for(const [l,n,r,s] of counties){
  const w=(r-l)*154;
  const edges=[n,...[-30,-22].filter(j=>j>n&&j<s),s];
  for(let k=1;k<edges.length;k++){
   const a=edges[k-1],b=edges[k];
   M.box((l+r)*77,-5,(a+b)*51,w,4.98,(b-a)*102,0x655e4c,-1,0x476d41);
  }
  land.push([l*154,n*102,r*154,s*102]);
 }
 for(const s of streets){
  const h=s.z1===s.z2;
  for(let x=s.x1,z=s.z1;h?x<s.x2:z<s.z2;h?x+=154:z+=102){
   const X=x+(h?77:0),Z=z+(h?0:51);
   if(!northLand(X,Z))continue;
   const major=!h&&[-31,-22,0,6,15].includes(x/154);
   M.flat(X,.012,Z,h?155:20,h?20:103,major?0x353e47:0x494d51,-2);
   M.flat(X,.029,Z,h?133:.17,h?.17:81,0xf6d27b);
   if(major)for(const side of [-1,1])M.flat(X+side*8,.031,Z,.16,81,0xedeade);
  }
 }
 flush();
 const lots=buildMetroParcels({M,trees,scene,collider,updates},forest,flush);
 function roof(x,z,w,d,h){
  for(const side of [-1,1]){
   M.quad([x-w/2,h,z+side*d/2],[x+w/2,h,z+side*d/2],[x+w/2,h+3,z],[x-w/2,h+3,z],0x42505b);
   const q=x+w/2*side;
   M.quad([q,h,z-d/2],[q,h,z+d/2],[q,h+3,z],[q,h+3,z],0xc6b7a2);
  }
 }
 // Central lots first, so a neighbouring town cannot replace a landmark.
 for(const radius of [0,1])for(const a of northernTowns)for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++){
  const x=a.x+dx*154+77,z=a.z+dz*102+51,key=x+','+z;
  if(lots.has(key)||!northLand(x,z)||airfield(x,z)||a.region||a.kind==='skyline')continue;
  const k=radius?(a.kind==='city'?'shops':a.kind==='towers'?'towers':'home'):a.kind;
  if(['park','forest','golf'].includes(a.kind))continue;
  lots.add(key);
  M.flat(x,.08,z,131,79,0xa29d92,-3);
  if(k==='home'||k==='estate'||k==='harbor'){
   M.flat(x,.13,z,126,74,0x81a461,-5);
   const count=k==='estate'?2:4;
   for(let i=0;i<count;i++){
    const X=x-60+120*(i+.5)/count,w=k==='estate'?40:23,h=6+rnd()*4,d=23;
    M.box(X,.16,z,w,h,d,colors[Math.floor(rnd()*4)],9);
    collider(X,z,w,d,h+3);roof(X,z,w+1,d+1,h+.16);
    M.box(X,.2,z+11.6,3,3,.3,0x44372d);M.flat(X,.21,z+25,3,27,0xd5ccbd);
    M.box(X-6,.2,z+11.65,6,2.9,.31,0xe3ded6);M.flat(X-6,.2,z+25,6.4,27,0x99948a);
    if(k==='estate'){M.flat(X,.23,z-24,26,16,0xe0d1be);M.flat(X,.24,z-24,23,13,0x3baec6)}
    trees.push([X+9,z+28,9+rnd()*6]);
   }
  }else if(k==='play'){
   const wheel=new T.Group();scene.add(wheel);wheel.position.set(x,26,z);
   wheel.add(new T.Mesh(new T.TorusGeometry(23,.65,6,40),new T.MeshStandardMaterial({color:0xe94138})));
   for(let i=0;i<16;i++){
    const angle=i*Math.PI/8;
    const spoke=new T.Mesh(new T.BoxGeometry(.27,46,.27),new T.MeshBasicMaterial({color:0xffdf89}));spoke.rotation.z=angle;wheel.add(spoke);
    const cab=new T.Mesh(new T.BoxGeometry(3,3,4),new T.MeshStandardMaterial({color:i%2?0xe23f3a:0x209bce}));cab.position.set(23*Math.sin(angle),23*Math.cos(angle),0);wheel.add(cab);
   }
   updates.push(t=>wheel.rotation.z=t*.14);
   M.box(x,0,z,3,26,4,0x4f7299);
  }else if(k==='mall'){
   mallExterior({M,scene,collider,updates},a,x,z);
  }else if(k==='freight'||k==='field'){
   M.box(x,.13,z-9,117,14,44,0xd3cdc5,16,0x959a9c);collider(x,z-9,117,44,14);
   for(let n=-8;n<=8;n++){
    M.flat(x+n*6,.16,z+28,.2,14,0xffffff);
    if(k==='freight')M.box(x+n*6,.2,z+27,5,5,12,n%2?0x984539:0x406789);
   }
  }else{
   const count=k==='shops'?5:k==='towers'?3:2;
   for(let n=0;n<count;n++){
    const X=x+116*((n+.5)/count-.5),w=116/count-3;
    const h=k==='city'?83+rnd()*92:k==='towers'?69+rnd()*41:k==='shops'?10+rnd()*12:31;
    M.box(X,.1,z,w,5,46,0xffffff,16+n);M.box(X,5,z,w,h,46,0xefeae4,k==='city'?2:8,0x999999);
    collider(X,z,w,46,h+5);
    if(k==='campus')M.box(X,h+5,z,8,15,8,0x9f6756,8);
    if(k==='hospital')for(const [W,H] of [[9,3],[3,9]])M.box(X,19-H/2,z-23.15,W,H,.25,0xe33737,-6);
   }
  }
  if(M.v.length>480000)flush();
 }
 flush();
 for(const [l,n,r,s] of counties)for(let i=l;i<r;i++)for(let j=n;j<s;j++){
  const x=i*154+77,z=j*102+51;
  if(lots.has(x+','+z)||airfield(x,z))continue;
  const park=northernTowns.find(a=>['park','forest','golf'].includes(a.kind)&&Math.abs(a.i-i)<3&&Math.abs(a.j-j)<3);
  const dense=park?.kind==='forest';
  const count=park?.kind==='golf'?2:dense?38:park?15:2;
  if(park){
   M.flat(x,.07,z,127,3,0xc6b694);
   M.flat(x,.072,z,3,78,0xc6b694);
   if(dense&&i%2===0&&j%2===0){
    M.box(x+3,0,z+3,.16,2.4,.16,0x67523b);M.box(x+3,1.8,z+3,2.2,.48,.17,0x3f5f4d);
    M.box(x+3,1.98,z+2.9,1,.1,.07,0xf2d388);
    for(const s of [-1,1])M.box(x-3,.05,z+5+s*.9,.44,.5,.15,0x3b433e);
    M.box(x-3,.55,z+5,.7,.13,2.3,0x876043);M.box(x-3.3,.64,z+5,.1,.54,2.3,0x876043);
   }
   if(!dense){M.flat(x-30,.06,z-20,38,21,0x488e9a);M.tube(x+31,.1,z+19,.19,4,.19,0xe8e5de);M.box(x+32,3,z+19,2,1,.15,0xeacad1)}
  }
  // Forest clusters use a low-poly canopy and trunks.
  for(let k=0;k<count;k++){
   const X=x+(rnd()-.5)*114,Z=z+(rnd()-.5)*64,h=8+rnd()*13;
   if(park&&(Math.abs(X-x)<4||Math.abs(Z-z)<4))continue;
   if(park)forest.push([X,Z,h]);
   M.box(X,0,Z,.7,h*.62,.7,0x66503a);
   if(dense&&k%3===0){
    M.tube(X,h*.35,Z,h*.34,h*.32,h*.28,0x43653a,6);
    M.tube(X,h*.67,Z,h*.28,h*.23,h*.11,0x587637,6);
    M.tube(X,.07,Z,3.7,.02,3.6,0x44633c,7);
    M.tube(X+2,.08,Z+1,1.4,.87,.68,0x80867b,5);
    continue;
   }
   if(park&&k%2===0)M.tube(X,h*.14,Z,h*.28,h*.48,.16,0x294f33,5);

   M.tube(X,h*.27,Z,h*.38,h*.84,.15,[0x335e38,0x477447,0x5e8844,0x244f39][k%4],5);
  }
  if(M.v.length>480000)flush();
 }
 flush();return forest;
}
