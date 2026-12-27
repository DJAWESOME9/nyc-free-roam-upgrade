'use strict';
function bronxName(x,z){
 if(Math.abs(x-1232)<154&&Math.abs(z+5100)<102)return 'Bronx Zoo';
 if(Math.abs(x-1232)<154&&Math.abs(z+5406)<102)return 'New York Botanical Garden';
 if(z>-4794)return x>1386?'East Freight Yards':x>970?'Port Morris':'Mott Haven';
 if(z<-5600)return 'Norwood';
 if(z<-5202)return x<616?'Fordham':x<1078?'Belmont':'Bronx Park';
 return x<616?'Grand Concourse':x<1078?'Morrisania':'West Farms';
}
function addBronx(cell,regional,lots){
 for(let j=-58;j<=-45;j++)for(let i=-1;i<12;i++){
  const park=i>=7&&i<=8&&[-54,-53,-51,-50].includes(j);
  cell(i,j,'bronx',park);
  if(j>=-46&&i>=2&&i<=6)regional.set(i+','+j,riverTowers);
  else if(j>=-47&&i>=9)regional.set(i+','+j,freightYard);
  else if(j<=-56&&i>=6)regional.set(i+','+j,islandHomes);
  else if(i<=3||j===-48)regional.set(i+','+j,concourseBlock);
 }
 for(const j of [-54,-51]){
  const site={park:true,j};
  for(let i=7;i<9;i++)for(let k=j;k<j+2;k++)lots.set(i+','+k,site);
 }
 for(const [name,i,j,shops] of [
  ['Arthur Avenue',5,-53,['Belmont Bakery','Arthur Avenue Pasta','Caffè Roma','La Tavola','Orchard Market','Mozzarella House','Bronx Cannoli','Little Italy Pizza','Olive & Vine','Pasticceria','Casa di Pane','Trattoria']],
  ['Fordham',2,-53,['Fordham Books','Metro Shoes','Kings Coffee','Record Exchange','Bronx Styles','City Sports','Fashion Hall','University Pizza','Corner Pharmacy','Flower Market','The Lunch Counter','Bagel Shop']],
  ['Mott Haven',5,-47,['Bodega','Third Ave Pizza','Boogie Down Records','Bike Works','Sabor Caribe','Café del Sol','Bronx Arts','River Roasters','La Isla','El Mercado','South Bronx Books','The Grill']]
 ]){
  const row=buildShoppingStreet({name,i,j,shops,min:3,range:4,colors:['#7d352e','#205744','#364968','#97592b']});
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j;b++)regional.set(a+','+b,row);
 }
}
function riverTowers({M,collider,trees},b){
 const x=b.x+77,z=b.z+51;
 M.box(x,.2,z,112,8,57,0xa4725e,19);collider(x,z,112,57,8.2);
 for(const s of [-1,1]){
  const u=x+s*30,h=81+((b.i*7-b.j*3+s*4)%12)*6;
  M.box(u,8,z,39,h,38,0x9cc3cf,2);collider(u,z,40,39,h+11);
  for(let a=-18;a<=18;a+=6)M.box(u+a,8,z,.73,h,38.7,0x433f40);
  for(let y=10;y<h+8;y+=7)M.box(u,y,z,40,.42,39,0xd6d7d3);
  M.box(u,h+8,z,25,3,21,0x697680);
  for(let a=-48;a<=48;a+=16)trees.push([x+a,z+s*34,7]);
 }
}
function concourseBlock({M,collider,trees},b){
 for(const s of [-1,1]){
  const x=b.x+77+31*s,z=b.z+51,h=18+((b.i-b.j*3+s)%6)*3.5;
  M.box(x,.21,z,54,h,61,0xc09070,8,0x746959);
  M.box(x,h,z,46,3,49,0xad7657,9);collider(x,z,54,61,h+3);
  for(const d of [-1,1]){
   for(const y of [4,h-2,h])M.box(x,y,z+d*30.6,55,.44,.65,0xe7d4ad);
   for(let a=-1;a<=1;a++)M.box(x+a*2,4,z+d*30.8,1,h-2-Math.abs(a)*2,1,0xecc797);
   M.box(x,.2,z+d*31,4,3.6,.4,0x243d4b);
   M.box(x,3.6,z+d*32,6,.54,3,0x334d47);
   trees.push([x+18,z+35*d,9],[x-18,z+35*d,8]);
  }
 }
}
function freightYard({M,collider,scene},b){
 const x=b.x+77,z=b.z+39;
 M.box(x,.21,z,112,12,44,0x88604d,9);collider(x,z,112,44,12.3);
 shopSign(scene,'EAST FREIGHT  •  '+(b.i-b.j),x,9,z+22.2,27,'#2c434a',0);
 for(let i=-3;i<=3;i++){
  M.box(x+i*15,.2,z+22.1,9,5,.25,0x58656b);
  if(i%2){M.box(x+i*15,.2,z+38,12,3,4,i<0?0x993f2b:0x346879);collider(x+i*15,z+38,12,4,3.2)}
 }
}
function bronxPark({M,scene,trees,collider},site){
 const garden=site.j===-54,x=1232,z=garden?-5406:-5100,r=seeded(garden?112:322);
 const box=(u,y,v,w,h,d,c)=>M.box(x+u,y,z+v,w,h,d,c);
 const lawn=(u,v,w,d,c)=>M.flat(x+u,.26,z+v,w,d,c);
 lawn(0,0,287,183,0x698f48);
 for(const u of [-123,0,123])M.flat(x+u,.275,z,8,182,0xdcc7a1);
 for(const v of [-73,0,73])M.flat(x,.274,z+v,250,8,0xdcc7a1);
 for(const s of [-1,1]){
  for(let a=-135;a<=135;a+=9)if(Math.abs(a)>8)trees.push([x+a,z+s*(82+r()*5),7+r()*10]);
  for(let v=-70;v<=70;v+=9)trees.push([x+135*s,z+v,8+r()*10]);
  box(s*8,.21,87,2,7,2,0xb89570);collider(x+s*8,z+87,2,2,7);
 }
 box(0,6,87,19,2.6,1,0x224b40);
 shopSign(scene,garden?'NEW YORK BOTANICAL GARDEN':'BRONX ZOO',x,7.3,z+87.55,18,'#214638',0);
 if(garden){
  // Glass conservatory with flanking galleries and a ribbed palm dome.
  for(const s of [-1,1]){
   box(s*38,.3,-42,49,8,20,0x91c5cd);collider(x+s*38,z-42,49,20,12);
   for(let j=15;j<=63;j+=3)box(s*j,.3,-42,.25,8.4,20.6,0xfff8e4);
   for(let j=0;j<5;j++)box(s*38,8+j*.8,-42,49,1,21-3*j,j%2?0xb9d8db:0xf0efe5);
  }
  M.tube(x,.3,z-42,17,10,17,0x99c5ca,32);collider(x,z-42,34,34,28);
  for(let i=0;i<12;i++){
   const radius=j=>17*Math.cos(j*PI/24);
   M.tube(x,10+i*1.4,z-42,radius(i),1.4,radius(i+1),i%2?0xc2dee3:0x93bbc3,32);
   M.tube(x,10+i*1.4,z-42,radius(i)+.23,.28,radius(i)+.23,0xfff6e1,32);
  }
  for(let i=0;i<24;i++)M.tube(x+17*Math.sin(i*PI/12),.3,z-42+17*Math.cos(i*PI/12),.27,10,.27,0xfff8e7);
  for(const s of [-1,1])for(const u of [19,47,75,103])for(const v of [18,51,-17,-57]){
   if(v<0&&u<75)continue;
   box(s*u,.27,v,21,.43,23,0x345f35);
   for(let row=0;row<7;row++){
    const c=[0xf5b92b,0xed6088,0xf8f2da,0xad6ad9,0xe64441,0xff9364][(row+u)%6];
    for(let k=0;k<10;k++){
     const a=x+s*u-9+k*2+r()*.6,b=z+v-9+row*3+r(),h=.27+r()*.59;
     M.tube(a,.7,b,.46,h,.24,0x4b8536,5);
     M.tube(a,.7+h,b,.31,.38,.84,c,6);
     M.tube(a,1.08+h,b,.28,.08,.17,0xffd567,5);
    }
   }
  }
  for(const side of [-1,1])for(let a=0;a<24;a++){
   const u=side*(8+4.5*a);
   for(const v of [8,66]){
    M.tube(x+u,.28,z+v,1.9,1.1,1.3,0x345c28,8);
    for(let k=0;k<6;k++)M.tube(x+u+Math.sin(k),1.32,z+v+Math.cos(k),.34,.38,.18,a%2?0xef7095:0xffead6,6);
   }
  }
  for(let u=-110;u<=110;u+=10)if(Math.abs(u)>5)trees.push([x+u,z+35,5+r()*3]);
 }else{
  for(const s of [-1,1])for(const d of [-1,1]){
   const u=61*s,v=36*d;
   M.flat(x+u,.28,z+v,104,54,d>0?0xb3a66c:0x83a55d);
   for(const k of [-1,1])for(const horizontal of [true,false]){
    const a=x+u+(horizontal?0:k*54),b=z+v+(horizontal?k*28:0);
    for(const h of [.68,1.34])M.box(a,h,b,horizontal?108:.2,.13,horizontal?.2:56,0x604936);
    collider(a,b,horizontal?108:.25,horizontal?.25:56,1.5);
    for(let j=-1;j<=1.01;j+=.125)M.box(a+(horizontal?54*j:0),.24,b+(horizontal?0:28*j),.24,1.28,.24,0x493832);
   }
   for(let i=-4;i<=4;i++)trees.push([x+u+10*i,z+v-22+r()*3,7+r()*8]);
   M.tube(x+u+32,.28,z+v-10,9,.06,9,0x529499,16);
   for(let i=0;i<8;i++)M.tube(x+u-38+r()*9,.3,z+v-14+r()*8,2,1+r()*3,1,0x938977,6);
   const name=d>0?(s<0?'GIRAFFES':'ZEBRAS'):(s<0?'ELEPHANTS':'LIONS');
   box(u,1,v+28,7,1,.25,0x234f45);
   shopSign(scene,name,x+u,1.52,z+v+28.14,6.8,'#234f45',0);
  }
 }
}
// Batched ellipsoids for animated wildlife and visitors.
function natureBatch(scene,n){
 const mesh=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshLambertMaterial(),n);
 mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);
 const o=new T.Object3D(),color=new T.Color();
 function part(x,y,z,w,h,d,c,yaw=0,tilt=0){
  o.position.set(x,y,z);o.rotation.set(0,yaw,tilt,'YXZ');o.scale.set(w,h,d);o.updateMatrix();
  mesh.setMatrixAt(mesh.count,o.matrix);mesh.setColorAt(mesh.count++,color.setHex(c));
 }
 part.begin=()=>mesh.count=0;
 part.end=()=>{mesh.visible=mesh.count>0;if(mesh.visible){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}};
 return part;
}
function bronxLife(scene){
 const draw=natureBatch(scene,2300);
 function local(x,z,a,k=1){
  const c=Math.cos(a),s=Math.sin(a);
  return (u,y,v,w,h,d,color,tilt=0)=>draw(x+k*(c*u+s*v),.29+k*y,z+k*(c*v-s*u),w*k,h*k,d*k,color,a,tilt);
 }
 function animal(t,i,s,d){
  const giraffe=d>0&&s<0,zebra=d>0&&s>0,elephant=d<0&&s<0,lion=d<0&&s>0;
  const a=t*.108+i*1.44+s*2+d;
  const x=1232+s*61+(i-1)*27+9*Math.sin(a),z=-5100+d*36+12+9*Math.cos(a);
  const b=local(x,z,a,(elephant?1.62:lion?.88:giraffe?1.28:1.07)*(i===1?.78:1));
  const c=giraffe?0xe6af52:zebra?0xf7f4e9:elephant?0x87888c:0xcb883e,dark=0x292124;
  const y=giraffe?2.25:elephant?1.61:lion?1:1.35,h=giraffe?4.35:elephant?1.84:y+.55;
  b(0,y,0,1.15,.57,.49,c);
  for(const k of [-1,1]){
   for(const j of [-1,1]){
    const step=.27*k*j*Math.sin(t*4+i);
    b(.72*j,y*.5,.29*k,elephant?.21:.114,y*.55,elephant?.2:.11,c,step);
    b(.72*j+step*y*.45,.09,.29*k,.14,.09,.12,dark);
   }
   if(elephant)b(.91,2,k*.51,.44,.58,.15,0x76757c);
   if(zebra)for(let m=-4;m<=4;m++)b(m*.21,y,k*.47*Math.sqrt(1-(m*.19)**2),.063,.49-.014*m*m,.045,dark,.18*Math.sin(m));
   if(giraffe)for(let m=0;m<9;m++)b((m%4-1.5)*.42,y+.21*Math.sin(m*4),k*.442,.14,.14,.049,0x98552b);
   b(1.2,h+.25,k*.22,.09,.19,.085,c);
  }
  if(giraffe||zebra)b(.92,(y+h)/2,0,.27,(h-y)*.62,.24,c,-.29);
  if(giraffe)for(let m=0;m<6;m++)b(.69+m*.09,y+.32*m,0,.28,.1,.251,0x9b592e,-.29);
  if(lion&&i!==1)b(.98,h,0,.51,.61,.59,0x79401e);
  b(1.27,h,0,.41,.36,.36,c);
  b(1.57,h-.09,0,.22,.19,.24,zebra?dark:c);
  for(const k of [-1,1])b(1.5,h+.07,k*.27,.05,.05,.05,dark);
  if(elephant)for(let m=0;m<9;m++)b(1.7+.16*Math.sin(m*.48+t),1.76-.16*m,0,.15,.18,.14,c);
  b(-1.12,y-.29,.18*Math.sin(t*3+i),.06,.54,.065,dark,-.3);
 }
 return (t,p)=>{
  draw.begin();
  if(Math.abs(p.x-1232)<550){
   if(Math.abs(p.z+5100)<390)for(const s of [-1,1])for(const d of [-1,1])for(let i=0;i<3;i++)animal(t,i,s,d);
   for(const z of [-5100,-5406])if(Math.abs(p.z-z)<370)for(let i=0;i<72;i++){
    const horiz=i%2,dir=i%4<2?1:-1,l=horiz?119:70;
    const pos=((t*(1.2+i%5*.14)+i*31.13)%(4*l)),u=l-Math.abs(pos-2*l),sign=pos<2*l?1:-1;
    const lane=(Math.floor(i/2)%3-1)*(horiz?73:123)+dir*1.5;
    const walkZ=z===-5406&&!horiz&&Math.abs(lane)<5?u*.65+24:u;
    const b=local(1232+(horiz?u:lane),z+(horiz?lane:walkZ),horiz?(sign>0?0:PI):-sign*PI/2,i%8===0?.69:1);
    const step=Math.sin(t*7+i)*.43,shirt=[0xd04b34,0x2a698d,0xe9b859,0x377556,0x724d81][i%5];
    b(0,1.13,0,.19,.42,.248,shirt);b(0,1.65,0,.16,.21,.17,[0x945639,0xd3976f,0xf2c29b][i%3]);b(-.02,1.78,0,.172,.12,.18,0x3a2927);
    for(const k of [-1,1]){
     b(k*step*.38,.43,k*.105,.096,.47,.097,0x293749,k*step);
     b(-k*step*.29,1.13,k*.254,.077,.36,.076,shirt,-k*step);
    }
   }
  }
  draw.end();
 };
}
function cityBirds(scene,streets,ground,obstacle){
 const rand=seeded(291),flocks=[],draw=natureBatch(scene,2400);
 for(const {x1,x2,z1,z2,width=20} of streets){
  const length=Math.hypot(x2-x1,z2-z1),dx=(x2-x1)/length,dz=(z2-z1)/length;
  for(let u=26;u<length-10;u+=58+rand()*75){
   const v=(rand()<.5?-1:1)*(width/2+2.4),x=x1+dx*u-dz*v,z=z1+dz*u+dx*v;
   if(obstacle(x,z,1)>0)continue;
   const y=ground(x,z);if(y<0)continue;
   flocks.push({x,z,y,a:rand()*TAU,start:-20});
  }
 }
 return (t,p)=>{
  draw.begin();
  let used=0;
  for(const f of flocks){
   if(Math.abs(p.x-f.x)>85||Math.abs(p.z-f.z)>85||used>=2375)continue;
   if(Math.hypot(p.x-f.x,p.z-f.z)<8&&p.y<f.y+6&&t-f.start>9)f.start=t;
   const flight=Math.max(0,Math.min(1,(t-f.start)/7)),rise=Math.sin(PI*flight);
   for(let i=0;i<5;i++){
    const a=f.a+i*2.39+flight*TAU,k=i<3?1:.63;
    const x=f.x+(1+7*rise)*Math.cos(a),z=f.z+(1+7*rise)*Math.sin(a);
    const y=f.y+.175*k+rise*(5+i)+.065*Math.max(0,Math.sin(5*t+i));
    const c=i<3?0x737c90:0x946643,wing=i<3?0x434958:0x61412f;
    draw(x,y,z,.22*k,.138*k,.13*k,c,-a);
    draw(x+.15*k*Math.cos(a),y+k*(.123+.05*Math.sin(t*4+i)),z+.15*k*Math.sin(a),.098*k,.107*k,.091*k,i<3?0x385954:0x6e4b32);
    draw(x+.26*k*Math.cos(a),y+.12*k,z+.26*k*Math.sin(a),.067*k,.024*k,.032*k,0xcb923e,-a);
    for(const s of [-1,1]){
     const flap=rise>.04?Math.sin(t*19+i):0;
     draw(x-s*.135*k*Math.sin(a),y+flap*.16*k,z+s*.135*k*Math.cos(a),.168*k,.043*k,(rise>.04?.26:.06)*k,wing,-a);
    }
    used+=5;
   }
  }
  draw.end();
 };
}
