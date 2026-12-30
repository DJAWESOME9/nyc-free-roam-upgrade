'use strict';
const helicopterPaints={
 factory:{name:'Factory Gold',color:0xffb30b},
 blue:{name:'Atlantic Blue',color:0x298edb},
 white:{name:'Pearl White',color:0xececeb},
 red:{name:'Signal Red',color:0xd43748},
 green:{name:'Forest Green',color:0x30866a}
};
const cityVenues=[
 ['Cloud Nine','Midtown rooftop',0,-17,162,'bars'],
 ['East River Social','Williamsburg rooftop',12,-5,96,'bars'],
 ['Copper Lantern','West Village bar',-3,-3,0,'bars'],
 ['The Sound Room','Long Island City bar',14,-13,0,'bars'],
 ['Apex Motors','Midtown showroom',3,-12,-1,'cars'],
 ['Eastline Motors','Brooklyn showroom',17,6,-1,'cars'],
 ['Hudson Motors','New Jersey showroom',-17,7,-1,'cars'],
 ['Queens Rotor Works','Long Island City',16,-17,0,'helicopters',['factory','blue','white']],
 ['Hudson Heli Customs','Jersey City',-15,12,0,'helicopters',['factory','red','green']]
].map(([name,area,i,j,h,category,paints])=>({name,area,i,j,h,category,paints,x:i*154+77,z:j*102+51}));
const helipadOffset=23;
// Append only. Saves, paint and assigned work vehicles use these indices.
const garageCars=[
 {name:'Comet GT',type:'Sport coupe',color:0xff650a,power:1,grip:1,price:0},
 {name:'Vortex RS',type:'Track coupe',color:0x197aea,power:1.22,grip:1.06,price:25000},
 {name:'Summit AWD',type:'SUV',color:0x285840,power:.91,grip:1.12,price:16000},
 {name:'Metro Sprint',type:'Hot hatch',color:0xd52448,power:1.08,grip:1.2,price:8500},
 {name:'Breaker V8',type:'Muscle car',color:0xf9bd24,power:1.34,grip:.94,price:28000},
 {name:'Hudson LX',type:'Luxury sedan',color:0x394666,power:1.12,grip:1.09,price:22000},
 {name:'Ridgeback',type:'Pickup',color:0xb74a2a,power:1.04,grip:.98,price:12500},
 {name:'Solstice',type:'Roadster',color:0x00b4ac,power:1.17,grip:1.34,price:32000},
 {name:'Ion EV',type:'Electric fastback',color:0xdee7ee,power:1.58,grip:1.1,price:56000},
 {name:'Apex R',type:'Hypercar',color:0x904be8,power:1.48,grip:1.27,price:89000},
 {name:'Viper 900',type:'Motorcycle',color:0xe01e3c,power:1.55,grip:1.3,price:7500,bike:true},
 {name:'Crusher',type:'Monster truck',color:0x2fbf4a,power:1.35,grip:1.5,price:15000,monster:true}
];
const showroomSpacing=78/garageCars.length;
const showroomOffset=i=>(i-(garageCars.length-1)/2)*showroomSpacing;
function leisurePlaces(){
 return cityVenues.map(({name,area,x,z,h,category})=>{
  const helipad=category==='helicopters';
  return {name,area:helipad?area+' · Helicopter paint shop':area,x,z:helipad?z+helipadOffset:z,fresh:true,roof:h>0,category,helipad,
   views:[[x,h>0?z+10:z+39,0,0],[x,z+54.5,PI/2],
    helipad?[x,z+helipadOffset,0]:[x+24,z,h>0?PI*1.5:PI,.31,h>0?h+14:67]]};
 });
}
function buildHelicopterShop({M,scene,collider},{x,z,name,paints}){
 const accent=helicopterPaints[paints[1]].color;
 const padZ=z+helipadOffset;
 M.box(x,.2,z-20,112,15,40,0x687f91,2);
 collider(x,z-20,112,40,15.2);
 M.box(x,15.2,z-20,116,.6,44,0x283848);
 M.box(x,.23,z+.1,50,9,.28,0x273744);
 for(let y=1;y<9;y++)M.box(x,y,z+.31,49.6,.06,.08,0x607582);
 M.box(x,9.25,z+.35,54,.32,.48,accent,-6);
 shopSign(scene,name.toUpperCase(),x,12.25,z+.4,40,'#20394c',0);
 M.flat(x,.225,padZ,124,43,0x46525d);
 M.tube(x,.227,padZ,15,.017,15,0xffe3a3,40);
 M.tube(x,.247,padZ,14.35,.012,14.35,0x364555,40);
 for(const side of [-1,1]){
  M.flat(x+side*2.7,.267,padZ,1.25,10,0xffe3a3);
  for(const end of [-1,1])M.box(x+side*17,.24,padZ+end*12,.46,.2,.46,accent,-6);
 }
 M.flat(x,.267,padZ,5.4,1.25,0xffe3a3);
}
const displayFleet=[];
// Render the same static models as the lots, once, without drawing over the game.
let garageImages;
function garagePreviews(renderer){
 if(garageImages)return garageImages;
 const w=240,h=120,height=h*garageCars.length,studio=new T.Scene();
 studio.background=new T.Color(0x294258);
 const radius=1.525,extent=radius*garageCars.length;
 const camera=new T.OrthographicCamera(-3.05,3.05,extent,-extent,.1,42);
 camera.position.set(7,3.28,-4.7);camera.lookAt(0,.81,0);
 const key=new T.DirectionalLight(0xfff6e8,2.2);key.position.set(2,6,-4);
 studio.add(key,new T.HemisphereLight(0xe8f7ff,0xa7b4ce,1.95));
 // Stack clones along the camera's vertical axis for a single GPU readback.
 const up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);
 for(let i=0;i<garageCars.length;i++){
  const car=(displayFleet[i]??=createCar(i,true)).clone();
  car.position.copy(up).multiplyScalar(extent-radius*(2*i+1));
  studio.add(car);
 }
 const target=new T.WebGLRenderTarget(w,height,{samples:2});
 target.texture.colorSpace=T.SRGBColorSpace;
 const prev=renderer.getRenderTarget(),pixels=new Uint8Array(w*height*4);
 try{
  renderer.setRenderTarget(target);renderer.render(studio,camera);
  renderer.readRenderTargetPixels(target,0,0,w,height,pixels);
  garageImages=garageCars.map((model,i)=>{
   const canvas=document.createElement('canvas');
   canvas.width=w;canvas.height=h;canvas.setAttribute('aria-hidden','true');
   const drawing=canvas.getContext('2d'),image=drawing.createImageData(w,h);
   for(let y=0;y<h;y++){
    const offset=(height-1-i*h-y)*w*4;
    image.data.set(pixels.subarray(offset,offset+w*4),y*w*4);
   }
   drawing.putImageData(image,0,0);
   return canvas;
  });
 }finally{
  renderer.setRenderTarget(prev);target.dispose();
 }
 return garageImages;
}

function buildLeisure({M,scene,collider,trees},b){
 const venue=cityVenues.find(v=>v.i===b.i&&v.j===b.j);
 if(venue.category==='helicopters')return buildHelicopterShop({M,scene,collider},venue);
 const {x,z,h,name,category}=venue;
 const y=h>0?h:.22,shop=category==='cars';
 const box=(a,l,c,w,t,d,col,k=-1)=>M.box(x+a,y+l,z+c,w,t,d,col,k);
 if(h>0){
  M.box(x,.2,z,112,h-.2,68,0xb0cad9,3,0x535962);
  collider(x,z,112,68,h);
  for(let j=5;j<h;j+=9)M.box(x,j,z,112.4,.31,68.4,0x718491);
  M.tube(x+24,y+.02,z,13,.05,13,0xebe8cf,40);
  M.tube(x+24,y+.08,z,12.4,.03,12.4,0x384955,40);
  for(const s of [-1,1])box(24+s*3,.12,0,1.4,.04,12,0xffefae);
  box(24,.12,0,6,.04,1.4,0xffefae);
  for(const s of [-1,1])for(let k=-50;k<=50;k+=5)box(k,.1,s*33,.32,.16,.32,0xffbe64,-6);
 }else{
  box(0,0,-15,116,23,44,shop?0x9fb3bd:0xad735d,shop?2:8);
  collider(x,z-15,116,44,23.3);
  for(const s of [-1,1])for(let i=0;i<4;i++)trees.push([x+s*49,z+11+i*8,7]);
 }
 const front=h>0?0:30;
 if(shop){
  box(0,.01,22,84,.12,30,0x666e78);
  box(0,7,21,84,.7,31,0x202e40);
  box(0,6.85,21,84,.14,31,0x83d8ff,-6);
  shopSign(scene,name.toUpperCase(),x,y+7.5,z+36.6,26,'#12334a',0);
  for(let i=0;i<garageCars.length;i++){
   const u=showroomOffset(i);
   M.tube(x+u,y+.14,z+24,3.3,.18,3.3,0xadced6,24);
   const car=(displayFleet[i]??=createCar(i,true)).clone();car.position.set(x+u,y+.32,z+24);car.rotation.y=2.48;scene.add(car);
   collider(x+u,z+24,4.6,4.6,2);
   shopSign(scene,garageCars[i].name,x+u,4.9,z+26,6.6,'#173845',0);
  }
  for(const s of [-1,1])box(40*s,0,22,.6,7,.6,0x243446);
  return;
 }
 box(-5,0,front-8,34,.09,22,0x976847);
 box(0,0,front-8,17,4.6,1,0x23333a);
 collider(x,z+front-8,17,1,y+4.6);
 box(0,0,front-3,16,1.18,1.1,0x5e3624);
 collider(x,z+front-3,16,1.1,y+1.18);
 box(0,1.18,front-3,16.4,.14,1.3,0xffcd83,-6);
 for(let j=0;j<3;j++){
  box(0,1+j*.84,front-7.15,15,.13,.65,0xbe8557);
  for(let k=-14;k<=14;k++)M.tube(x+k*.48,y+1.14+j*.84,z+front-7.1,.125,.4+(k+15)%3*.07,.07,[0x58b085,0xeaa354,0x83b4cd][(k+j+15)%3],6);
 }
 for(const s of [-1,1])box(8*s,0,front-3,.22,5,.22,0x2b302e);
 box(0,5,front-5,19,.32,9,0x192936);
 shopSign(scene,name.toUpperCase(),x,y+4.35,z+front-.42,14,'#653043',0);
 for(let i=-4;i<=4;i++){
  M.tube(x+2*i,y+.1,z+front-1,.12,.7,.12,0x262125);
  M.tube(x+2*i,y+.8,z+front-1,.4,.13,.4,0xb94842);
  box(i*2,4.78,front-1,.21,.2,.21,0xffb758,-6);
 }
 // Bartender and terrace patrons.
 function guest(a,c,shirt,skin,seated){
  const lift=seated?-.19:.08;
  for(const side of [-1,1]){
   box(a+side*.11,.12,c,.17,.8+lift,.2,0x243040);
   box(a+side*.26,.92+lift,c,.13,.52,.2,shirt);
  }
  box(a,.86+lift,c,.44,.63,.32,shirt);
  box(a,1.49+lift,c,.31,.35,.31,skin);
  box(a,1.78+lift,c,.33,.12,.33,0x32282a);
 }
 guest(0,front-5,0xf4ebe0,0xc3835b,false);
 guest(-6,front-1,0x345679,0x875840,true);
 guest(6,front-1,0xaa4337,0xe2a176,true);
 for(let i=0;i<5;i++){
  const a=x-15-i%2*6,c=z+front-14+i*4;
  if(i%2===0){
   guest(a-x,c-z+1.55,0x42646b,0xdd9860,true);
   guest(a-x,c-z-1.55,0xad704c,0x8c563b,true);
  }
  M.tube(a,y+.1,c,.15,1,.15,0x393138);
  M.tube(a,y+1.1,c,1.1,.15,1.1,0xb47746,16);
  for(const s of [-1,1])box(a-x,.12,c-z+1.55*s,1.8,.58,.48,0x504438);
 }
}

function parachuteModel(scene){
 const group=new T.Group();scene.add(group);group.visible=false;
 const geo=new T.SphereGeometry(1,12,8);
 for(let i=-6;i<=6;i++){
  const cell=new T.Mesh(geo,new T.MeshStandardMaterial({color:Math.abs(i)===4?0xfff5cf:Math.abs(i)>4?0x162c4e:0xff5b26}));
  cell.position.set(i*.57,6.4-i*i*.042,0);cell.scale.set(.49,.46,1.84);cell.rotation.z=-i*.12;group.add(cell);
 }
 const line=new T.LineBasicMaterial({color:0x353236});
 for(const s of [-1,1])for(const k of [-1,1])for(const i of [2,4,6]){
  const points=[new T.Vector3(s*.23,1.4,0),new T.Vector3(s*i*.57,6.4-i*i*.042,k*1.24)];
  group.add(new T.Line(new T.BufferGeometry().setFromPoints(points),line));
 }
 return group;
}

// Open at both ends, with a covered center that breaks police sight lines.
const hideouts=[
 ['Midtown',-3,-12],['Lower Manhattan',1,6],['Harlem',2,-37],
 ['Brooklyn',16,14],['Queens',19,-15],['Newark',-26,5],['The Bronx',4,-50],['Jersey City',-16,10]
].map(([area,i,j])=>({area,i,j,x:i*154+77,z:j*102+51}));
function inHideout(p){
 return p.y>=-.5&&p.y<5&&hideouts.some(h=>Math.abs(p.x-h.x)<6.8&&Math.abs(p.z-h.z)<24);
}
function buildHideout({M,collider,scene},b){
 const x=b.x+77,z=b.z+51;
 M.flat(x,.22,z,16,82,0x555459);
 for(const s of [-1,1]){
  const u=x+35*s,h=18+Math.abs(b.i+s*3)%5*4;
  M.box(u,.2,z,54,h,70,s>0?0xa76f55:0x956151,8);
  collider(u,z,54,70,h+.2);
  for(const d of [-1,1]){
   M.box(u,.2,z+d*35,48,4.2,.34,0x38404a,18);
   M.box(u,4.3,z+d*35,51,.38,2,0x323e44);
   M.box(x+s*7.7,.2,z+24*d,.45,6,.45,0x31454a);
   M.box(x+s*6,5.6,z+d*24,.32,.24,.33,0x48ffcb,-6);
  }
  for(let n=-22;n<=22;n+=4)M.flat(x+s*6,.24,z+n,.18,2.6,0x64e8bf);
  M.box(x,5.9,z+s*24,16,1.9,.28,0x133931);
  shopSign(scene,'◆  SAFE ALLEY  ◆',x,6.85,z+s*24.16,14,'#13473f',s>0?0:PI);
 }
 M.box(x,6,z,16,.4,48,0x38464b);
 for(let j=-20;j<=20;j+=8)M.box(x,5.85,z+j,9,.11,.27,0xffedb0,-6);
}
