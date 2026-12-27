'use strict';
// Keep the regional block edge and every traffic lane clear of the complex.
const shoppingCenters={
 'American Dream':{id:'dream',levels:3,bays:8,accent:0x087986,trim:0xc38a51,anchors:['SAKS FIFTH AVENUE','THE AVENUE'],court:'Garden Court'},
 'Garden State Plaza':{id:'plaza',levels:2,bays:7,accent:0xb32c39,trim:0xa57e54,anchors:['NORDSTROM','MACY’S'],court:'Garden Court'},
 'Bergen Town Center':{id:'bergen',levels:2,bays:5,accent:0x344849,trim:0x965034,anchors:['TARGET','WHOLE FOODS MARKET'],court:'Market Square'},
 'The Westchester':{id:'west',levels:3,bays:5,accent:0x2e4b49,trim:0xab8747,anchors:['NEIMAN MARCUS','NORDSTROM'],court:'Sculpture Court'},
 'The Shops at Riverside':{id:'river',levels:2,bays:6,accent:0x363332,trim:0xc59c5a,anchors:['BLOOMINGDALE’S','RIVERSIDE DINING'],court:'Luxe Court'},
 'Queens Center':{id:'queens',levels:4,bays:5,accent:0x174971,trim:0x906046,anchors:['MACY’S','JCPENNEY'],court:'Queens Atrium'}
};
function mallExterior({scene,M,collider,updates},a,x,z){
 const p=shoppingCenters[a.name],{id,anchors,trim,accent}=p;
 const dream=id==='dream',plaza=id==='plaza',bergen=id==='bergen',river=id==='river',west=id==='west',queens=id==='queens';
 const H=dream?24:queens?29:west?22:bergen?12:16,base=z+6,F=base-23;
 const white=0xf5f3eb,iron=0x384553,glass=0x527689;
 const shell=queens?0xae735b:west?0xe4cfaf:bergen?0xc3af93:river?0xada298:0xe5e6e3;
 const box=(u,b,v,w,h,d,c,k=-1)=>M.box(x+u,b,F+v,w,h,d,c,k);
 function word(text,u,y,v,w,fg='#ffffff',bg=''){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=128;
  const g=canvas.getContext('2d');if(bg){g.fillStyle=bg;g.fillRect(0,0,768,128)}
  g.font=text==='Westfield'?'italic bold 86px Georgia':west?'bold 77px Georgia':'bold 84px Arial';g.textAlign='center';g.fillStyle=fg;g.fillText(text,384,92,744);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(w,w/6),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  m.rotation.y=PI;m.position.set(x+u,y+upland(x+u,F+v),F+v);scene.add(m);
 }
 M.flat(x,.09,z,132,80,0x697076);
 const b=collider(x,base,124,46,H);b.indoorKind='Mall';b.centerName=a.name;
 box(0,.08,23,124,H,46,shell);box(0,H,23,125,.5,47,white);
 for(let u=-59;u<=59;u+=4.6)if(Math.abs(u)>15&&(!dream||u>0))M.flat(x+u,.13,F-14,.13,12,white);
 M.flat(x,.15,F-10,16,21,0xcdc8bd);
 for(let n=-3;n<=3;n++)M.flat(x+n*2,.16,F-18,1,5,white);
 for(const s of [-1,1]){
  box(s*47,0,21,30,H+1.1,44,bergen?0xba7555:s<0?shell:0xd5cfc1);
  box(s*47,H+1,21,30.5,.55,44.6,white);
  for(let n=0;n<4;n++)box(s*(33+7*n),H+1.53,23+n%2*9,4,1.22,4,0x8a9497);
  for(let j=0;j<4;j++)box(s*47,.5+j*3.1,-1.08,29,.15,.18,0xeee4d3);
  word(anchors[s<0?0:1],47*s,H*.73,-1.18,24,'#282728','#eeeae0');
  for(let j=0;j<6;j++){
   const u=s*(16+j*7.9);
   box(u,0,-1.21,7.7,5.85,.51,glass,2);box(u+3.87,0,-1.28,.27,6.1,.6,white);
  }
  box(38*s,5.85,-1.65,47,.39,3,iron);box(38*s,5.73,-3.1,47,.14,.16,0xfbeac9,-6);
  for(let j=0;j<4;j++){
   box(s*62.1,2+j*3.3,23,.25,.65,43,j%2?trim:white);
   box(s*(j+1)*14,.1,46.1,.44,H,.38,white);
  }
  if(!dream||s>0)for(let j=0;j<3;j++){
   const u=s*(19+j*18);
   box(u,0,-7,.38,4,.38,0x705145);
   M.tube(x+u,2,F-7,1.8,3.8,.84,0x49835f,8);
   box(u,.12,-7,3,.68,3,0xaca9a1);
  }
 }
 // A steel-and-glass entry with an illuminated canopy and automatic doors.
 const W=plaza?34:river?27:24;
 box(0,0,-.75,W,H+.5,1.8,glass,3);
 for(let u=-W/2;u<=W/2+.1;u+=W/10)box(u,.1,-1.75,.15,H+.8,.3,white);
 for(let y=3;y<H;y+=3)box(0,y,-1.77,W,.12,.22,iron);
 box(0,4.72,-3.4,W+1,.42,6.6,white);
 box(0,4.66,-6.61,W+.7,.12,.13,0xffecc3,-6);
 for(const s of [-1,1])box(s*(W*.5-1),0,-5.6,.42,4.8,.42,iron);
 const title=plaza?'Westfield':dream?'American Dream':a.name.toUpperCase();
 if(!plaza)box(0,H*.63-2.05,-2,W+3,4.1,.4,river?iron:white);
 else{
  for(let j=-23;j<=23;j++)box(j*.7,12,-1.93,.085,4.9,.18,0xd4e4e4);
  for(const side of [-1,1])box(19*side,0,-.57,3,19,3,iron);
 }
 word(title,0,H*.63,-2.25,plaza?28:W+2,plaza?'#fa2637':river?'#ffffff':'#233746');
 if(plaza)word('G A R D E N   S T A T E   P L A Z A',0,6.69,-2.2,18);
 if(queens||west){
  for(let y=7;y<H-1;y+=4.4)for(const s of [-1,1])box(24*s,y,-.65,16,2,1.5,queens?0x3e556d:0xc4ac89);
  if(queens)for(let i=0;i<12;i++)M.tube(x,H+i*.48,z+6,15-i,.55,14-i,i%3?0x658fa8:iron,16);
  else for(let i=-3;i<=3;i++){
   const u=i*10;
   box(u,H+.4,21,9.65,1.85,23,0x669699);
   box(u,H+2.24,21,10,.24,23.3,0x385456);
   for(let j=-2;j<=2;j++)box(u+j*1.86,H+2.48,21,.22,.15,23.3,0xd4d8cb);
  }
  for(let s of [-1,1])box(s*14,0,-1.1,2,H+2,3,white);
 }else if(bergen){
  for(const s of [-1,1]){
   box(s*40,5.93,-1.14,12,9.37,1.31,0xb46d4c);
   box(s*40,14.82,-1.11,12.52,.57,1.52,white);
   box(s*40,10,-1.86,9,.4,.36,white);
   for(let j=-2;j<=2;j++)box(s*40+j*1.64,6.41,-1.86,1.2,2.69,.15,glass);
  }
  for(const s of [-1,1])for(let j=0;j<2;j++){
   const u=s*(21+8*j);box(u,0,-1,2,14,2,iron);box(u,13,-1,3,1.8,2.5,white);
  }
 }else{
  for(let i=0;i<16;i++){
   const u=(i-8)*.15,v=u+.15;
   const point=(angle,d)=>[x+12*Math.sin(angle),H+7*(Math.cos(angle)-.28)+1,F+d];
   M.quad(point(u,1),point(u,44),point(v,44),point(v,1),i%2?0x79a7b9:0x628ca0);
   const [X,Y]=point(u,1);M.box(X,Y,F+22.5,.19,.19,43,white);
   M.quad(point(u,1),point(v,1),[x,H, F+1],[x,H,F+1],0x809eaa);
  }
  if(river)for(let i=-8;i<=8;i++)box(i*1.7,H*.82,-1.9,.34,4.6+2*Math.cos(i),.54,trim);
 }
 if(dream){
  // Faceted white cladding and the blue, sloping indoor ski enclosure.
  for(const s of [-1,1])for(let i=0;i<4;i++)for(let j=0;j<3;j++){
   const L=x+(13+4.6*i)*s,R=L+4.6*s,Y=6.4+j*5.8;
   const a=[L,Y,F-.24],b=[R,Y,F-.24],c=[R,Y+5.8,F-.24],d=[L,Y+5.8,F-.24],m=[(L+R)/2,Y+3,F-1.7];
   for(const [u,v,col] of [[a,b,0xbdc8cc],[b,c,white],[c,d,0xe1e8ef],[d,a,0xd3d9dc]])M.quad(u,v,m,m,col);
  }
  for(let n=0;n<9;n++){
   const u=9+n*6,h=H+3*n;
   for(const d of [21,44]){
    const v=F+d;
    M.quad([x+u,H,v],[x+u+6,H,v],[x+u+6,h+5,v],[x+u,h+2,v],n%2?0x33759a:0x418eb6);
    M.quad([x+u,h+1,v-.08],[x+u+6,h+4,v-.08],[x+u+6,h+5,v-.08],[x+u,h+2,v-.08],white);
   }
   M.quad([x+u,h+2,F+21],[x+u+6,h+5,F+21],[x+u+6,h+5,F+44],[x+u,h+2,F+44],0xe7eff4);
   const rib=collider(x+u+3,F+32.5,6,23,h+4);rib.publicLot=false;
  }
  box(9,H,32.5,.2,2,23,0x4589af);box(62.85,H,32.5,.3,29,23,0x33779b);word('BIG SNOW',49,H+8,20.87,21);
  dreamWheel(scene,collider,updates,x-33,F-13);
 }
}
function dreamWheel(scene,collider,updates,x,z){
 const y=upland(x,z),R=28,N=28,H=32;
 const wheel=new T.Group(),support=new T.Group(),pods=[];
 wheel.position.set(x,y+H,z);support.position.set(x,y,z);scene.add(wheel,support);
 const snow=new T.MeshStandardMaterial({color:0xf1f2f3}),navy=new T.MeshStandardMaterial({color:0x174068}),light=new T.MeshBasicMaterial({color:0x9ceafd}),cube=new T.BoxGeometry();
 function frame(parent,x,y,z,w,h,d,mat,angle=0){
  const m=new T.Mesh(cube,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=angle;parent.add(m);
 }
 for(const side of [-1,1]){
  for(const r of [R,R-1.4]){
   const rim=new T.Mesh(new T.TorusGeometry(r,.19,6,96),r===R?light:snow);rim.position.z=side*1.26;wheel.add(rim);
  }
  for(const s of [-1,1])frame(support,10*s,H/2,side*3,1.35,38,1.32,snow,s*.55);
 }
 frame(support,0,1.1,0,14,2.2,9,navy);
 for(let i=0;i<N;i++){
  const a=i*TAU/N;
  frame(wheel,0,0,0,.105,R*2, .13,i%2?light:snow,a*.5);
  const car=new T.Group();wheel.add(car);pods.push(car);car.position.set(R*Math.sin(a),-R*Math.cos(a),0);
  frame(car,0,-.88,0,3.34,.64,3.62,navy);frame(car,0,1.27,0,3.24,.35,3.64,snow);
  for(const s of [-1,1])for(const q of [-1,1])frame(car,s*1.5,.2,q*1.66,.12,2,.12,snow);
 }
 const b=collider(x,z,59,7,62);b.publicLot=false;b.wheel=true;
 const ride={name:'Dream Wheel',x,z:z-6.2,start(t){this.time=t;this.phase=Math.round(t*.085*N/TAU)*TAU/N}};
 attractions.push(ride);
 destinations.push({name:'Dream Wheel',category:'landmarks',area:'American Dream · Outdoor ride',x:ride.x,z:ride.z,fresh:true,
  views:[[ride.x,ride.z,PI,-.21],[x, z-17,PI/2],[x+32,z-109,-PI+.28,.26,y+63]]});
 updates.push((t,p)=>{
  const angle=ride.time===undefined?t*.085:ride.phase+(t-ride.time)*.085;
  wheel.rotation.z=angle;for(const car of pods)car.rotation.z=-angle;
  if(p.ride===ride){const a=(t-ride.time)*.085;p.x=x+R*Math.sin(a);p.y=y+H-.52-R*Math.cos(a);p.z=z}
 });
}
