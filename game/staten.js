'use strict';
const islandSpans=[
 {name:'Bayonne Bridge',northSouth:true,start:4692,end:5508,line:-2464,rise:42},
 {name:'Verrazzano-Narrows Bridge',northSouth:false,start:924,end:2156,line:4182,rise:57}
];
function addStatenIsland(cell,regional){
 const downtown=buildShoppingStreet({name:'St. George',i:1,j:51,min:2,range:4,
  colors:['#1c5260','#963f34','#384771','#437052'],
  shops:['Harbor Roast','Ferry Pizza','Richmond Books','The Lighthouse','Island Deli','Bay Street Bakery','St. George Market','Pier Fish House','North Shore Café','Victory Flowers','Harbor Arts','The Corner Grill']});
 // North Shore, the Narrows headland and the residential South Shore.
 const rows=[[4,6],[4,6],[4,6],[4,6],[3,6],[3,6],[2,6],[2,6],[1,6],[0,6],[-2,6],[-4,6],[-6,6],[-10,6],[-18,6],[-18,5],[-19,4],[-19,3],[-18,2],[-16,1],[-13,-1],[-10,-3]];
 rows.forEach(([l,r],row)=>{
  const j=row+40;
  for(let i=l;i<r;i++){
   const shops=i>=0&&i<=2&&(j===50||j===51);
   const park=!shops&&(j===40||(i===r-1&&j%3===0)||(i>=-9&&i<=-6&&j>=55&&j<=57)||(i+j*5)%11===0);
   cell(i,j,'staten',park);
   if(!park)regional.set(i+','+j,shops?downtown:islandHomes);
  }
 });
}
function islandHomes({M,trees,collider},b){
 const random=seeded(5019+b.i*59+b.j*179);
 M.flat(b.x+77,.216,b.z+51,133,81,0x729550,-5);
 for(const side of [-1,1])for(let n=0;n<4;n++){
  const x=b.x+29+32*n,z=b.z+51+side*(16+random()*4);
  const h=5+Math.floor(random()*3)*1.56,w=7+random()*2,front=z+side*9;
  const paint=[0xe5d7b7,0xa5b4b7,0xb27055,0xd3c9bb,0x93a594][Math.floor(random()*5)];
  const roof=random()<.5?0x404750:0x655349,trim=0xf6ecdb;
  M.box(x,.23,z,w*2,h,18,paint);collider(x,z,2*w,18,h+3.4);
  for(const s of [-1,1]){
   const edge=x+s*(w+.6),end=z+s*9;
   M.quad([edge,h+.23,z-9.6],[edge,h+.23,z+9.6],[x,h+3.4,z+9.6],[x,h+3.4,z-9.6],roof);
   M.quad([x-w,h+.22,end],[x+w,h+.22,end],[x,h+3.4,end],[x,h+3.4,end],paint);
   for(let y=1.4;y<h-1.5;y+=3.3){
    M.box(x+s*w*.59,y,front+side*.09,2.45,1.65,.2,0x354d5c);
    M.box(x+s*w*.59,y-.13,front+side*.18,2.8,.14,.34,trim);
   }
   M.box(x+s*2.45,.22,front+side*2.5,.23,3,.23,trim);
  }
  M.box(x,.23,front+side*.14,1.75,2.75,.28,0x55322a);
  M.box(x,3.14,front+side*1.5,5.8,.31,3.4,roof);
  M.flat(x,.24,(front+b.z+51+side*40)/2,2,40-Math.abs(front-b.z-51),0xcdbfa9);
  M.flat(x+w+3,.24,b.z+51+side*23,5,34,0x868689);
  trees.push([x-10,b.z+51+side*32,6+random()*6]);
 }
}
function buildIslandSpans(M,route,colliders){
 for(const span of islandSpans){
  const {name,northSouth:arch,start,end,line,rise}=span,L=end-start;
  const at=(f,h,q=0)=>arch?[line+q,h,start+L*f]:[start+L*f,h,line+q];
  const deck=f=>.035+rise*Math.sin(PI*f)**2;
  const points=Array.from({length:51},(_,i)=>at(i/50,deck(i/50)));
  route(name,points,10);
  const steel=arch?0x87979e:0x96afb5,dark=arch?0x465861:0x526e78;
  function box(f,h,q,length,height,width,color,solid=false){
   const [x,y,z]=at(f,h,q),w=arch?width:length,d=arch?length:width;
   M.box(x,y,z,w,height,d,color);
   if(solid)colliders.push({x,z,w:w/2,d:d/2,h:y+height,base:y});
  }
  function beam(a,b,w,col){
   const u=new T.Vector3(...a),v=new T.Vector3(...b),dir=v.clone().sub(u).normalize();
   const right=dir.clone().cross(Math.abs(dir.y)>.98?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize();
   const up=dir.clone().cross(right);
   const pt=(p,i)=>p.clone().addScaledVector(right,i%4<2?w:-w).addScaledVector(up,i%4===1||i%4===2?w:-w).toArray();
   for(let j=0;j<4;j++)M.quad(pt(u,j),pt(u,j+1),pt(v,j+1),pt(v,j),col);
  }
  for(let i=1;i<100;i++){
   const f=i/100,h=deck(f);
   for(const s of [-1,1]){
    box(f,h+.04,5*s,3,.035,.15,0xfff5d8);
    box(f,h-.7,10*s,L/100+.1,1.55,.43,steel,true);
    if(i%4===0){
     box(f,h,9.65*s,.19,6,.19,dark);
     M.box(...at(f,h+6,s*9.1),.8,.27,1.6,0xffe9b4,-6);
    }
   }
  }
  for(const f of [.065,.125,.185,.815,.875,.935]){
   const height=deck(f);
   box(f,-5,0,5,height+4,18,0x899294,true);
   box(f,height-2,0,7,1.4,20,steel);
  }
  for(const f of [.24,.76]){
   box(f,-6,0,18,deck(f)+3,30,0x848a8c,true);
   box(f,deck(f)-3.1,0,12,2.5,24,steel);
   if(!arch){
    for(const s of [-1,1]){
     box(f,-4,s*12,10,160,5,steel,true);
     box(f,155,s*12,8,3,4,dark);
     box(f,158,s*12,.8,1,.8,0xff4227);
    }
    for(const y of [54,96,136,150])box(f,y,0,7,4,24,steel,true);
   }
  }
  if(arch){
   const crown=u=>deck(.24)-3+100*(1-(2*u-1)**2);
   for(let i=0;i<36;i++){
    const u=i/36,v=(i+1)/36,f=.24+.52*u,g=.24+.52*v;
    for(const s of [-1,1]){
     const q=s*11.3;
     for(const dy of [0,10])beam(at(f,crown(u)+dy,q),at(g,crown(v)+dy,q),.95,steel);
     beam(at(f,crown(u)+(i%2?10:0),q),at(g,crown(v)+(i%2?0:10),q),.53,dark);
     if(i>0)beam(at(f,deck(f),q),at(f,crown(u),q),.27,dark);
     if(i>1&&i<34&&i%2===0)beam(at(f,crown(u),q),at(g,crown(v),-q),.41,steel);
    }
    if(i>1&&i<35)box(f,crown(u),0,1,1.2,23,steel,true);
   }
  }else{
   const cable=f=>f<.24?4+150*(f/.24)**1.65:f>.76?4+150*((1-f)/.24)**1.65:65+89*((f-.5)/.26)**2;
   for(let i=0;i<100;i++){
    const f=i/100,g=(i+1)/100;
    for(const s of [-1,1]){
     beam(at(f,cable(f),11*s),at(g,cable(g),11*s),.61,dark);
     if(i%2===0)beam(at(f,deck(f),10*s),at(f,cable(f),11*s),.19,steel);
    }
   }
  }
 }
}
