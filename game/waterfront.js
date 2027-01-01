function buildTerminal({M,scene,collider},b){
 const x=b.x+77,z=b.z+51,copper=0x548d80,stone=0xa67c55;
 M.box(x,.2,z,123,13,56,stone,8);
 M.box(x,13,z,126,2,59,copper);
 collider(x,z,123,56,15);
 for(let i=-5;i<=5;i++){
  M.box(x+i*10,.2,z-28.2,7,9,.6,0x38505a);
  M.box(x+i*10,9.2,z-28.2,8,.6,.8,0xe3ceaa);
 }
 const X=x+42,Z=z-23;
 M.box(X,12,Z,13,37,13,copper);
 for(const s of [-1,1])for(const q of [-1,1])M.box(X+s*6.4,13,Z+q*6.4,1,38,1,0x8bc2ac);
 M.box(X,47,Z,16,1.5,16,0x385f56);
 M.box(X,48,Z,14,14,14,0x497866);
 M.box(X,62,Z,16,1,16,copper);
 M.tube(X,63,Z,11,12,.6,copper,4,-1,PI/4);
 M.tube(X,75,Z,.5,5,.18,0xdab87a);
 collider(X,Z,15,15,80);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const g=canvas.getContext('2d');g.translate(128,128);
 g.fillStyle='#fff0cb';g.beginPath();g.arc(0,0,126,0,TAU);g.fill();
 g.fillStyle='#253b37';
 for(let n=0;n<60;n++){g.fillRect(-2,-120,n%5?2:5,n%5?7:20);g.rotate(TAU/60)}
 g.rotate(-PI/3);g.fillRect(-5,-68,10,72);g.rotate(PI*2/3);g.fillRect(-3,-96,6,100);
 const face=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas)});
 for(let i=0;i<4;i++){
  const a=i*PI/2,clock=new T.Mesh(new T.CircleGeometry(5.65,48),face);
  clock.rotation.y=a;clock.position.set(X+7.1*Math.sin(a),55,Z+7.1*Math.cos(a));scene.add(clock);
 }
}
function pierPark({M,trees,barrier,breakable}){
 M.box(-1716,-5,153,232,5.2,76,0x666458,-1,0x669354);
 M.flat(-1716,.24,153,232,5,0xd7c6a5);
 for(const side of [-1,1]){
  M.flat(-1716,.25,153+side*34,232,6,0xc8bda8);
  M.flat(-1716+side*112,.26,153,6,72,0xc8bda8);
  for(let i=0;i<11;i++){
   const x=-1813+i*19;
   trees.push([x,153+side*26,8+i%3]);
   breakable(x,.26,153+side*30,3,.75,.47,8,M=>M.box(0,0,0,3,.47,.75,0x895940)).bench={face:[0,-side],half:1.5,top:.47};
   M.box(x,-4,153+side*37,.19,5.25,.19,0x373f42);
  }
  barrier(-1716,1.18,153+side*37,232,.12,.12,0x40484c,8,.2);
 }
}
const attractions=[];
function buildBoardwalk({M,collider,scene,updates},b){
 const x=b.x+77,z=b.z+51;
 M.flat(x,.24,z,133,81,0xd4b884);
 const ride={x,z:z+32,name:b.i===16?'Ferris wheel':'Roller coaster'};
 attractions.push(ride);
 const material=color=>new T.MeshStandardMaterial({color});
 const steel=material(0xf5ead4),red=material(0xc63931),blue=material(0x215475);
 const cube=new T.BoxGeometry();
 function box(parent,x,y,z,w,h,d,mat){
  const o=new T.Mesh(cube,mat);o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o;
 }
 const faces=[0x81543e,0xe6b38c,0xb77954,0xf1c9aa].map(material);
 const shirts=[red,blue,material(0xe0b12e),material(0x348271)];
 const hair=material(0x372b27);
 const sphere=new T.SphereGeometry(.19,10,8);
 function passenger(parent,side,index,height){
  const rider=new T.Group();rider.name='Ride passenger';
  rider.position.set(side*.75,height,0);parent.add(rider);
  const skin=faces[index%4],shirt=shirts[(index+1)%4];
  box(rider,0,.53,0,.44,.69,.32,shirt);
  const head=new T.Mesh(sphere,skin);head.position.y=1.07;rider.add(head);
  box(rider,0,1.21,0,.35,.13,.32,hair);
  for(const s of [-1,1]){
   box(rider,s*.12,.21,.19,.2,.19,.56,blue);
   box(rider,s*.12,.03,.41,.18,.39,.18,blue);
   const arm=box(rider,s*.3,.69,.12,.12,.62,.13,skin);
   arm.rotation.x=index%3?-.64:.2;arm.rotation.z=index%3?0:-s*.42;
   if(index%3===0)arm.position.y=.99;
  }
 }
 if(b.i===16){
  const wheel=new T.Group();wheel.position.set(x,34,z);scene.add(wheel);
  for(const s of [-1,1]){
   const rim=new T.Mesh(new T.TorusGeometry(31,.44,6,96),red);
   rim.position.z=s*1.8;wheel.add(rim);
   for(const q of [-1,1])box(scene,x+q*8,17,z+s*4,1.4,38,1.4,blue).rotation.z=q*.44;
  }
  const cabins=[];
  for(let i=0;i<16;i++){
   const a=i*TAU/16;
   box(wheel,0,0,0,.25,62,.26,steel).rotation.z=a;
   const cabin=new T.Group();wheel.add(cabin);cabins.push(cabin);
   cabin.position.set(Math.sin(a)*31,-Math.cos(a)*31,0);
   const paint=[blue,red,shirts[2]][i%3];
   passenger(cabin,-1,i,-.36);
   if(i%3)passenger(cabin,1,i+1,-.36);
   box(cabin,0,-1.1,0,4,1.1,4,paint);
   box(cabin,0,1.75,0,4.2,.27,4.2,paint);
   for(const side of [-1,1])for(const end of [-1,1])box(cabin,1.8*side,.5,1.8*end,.11,2.5,.11,steel);
  }
  collider(x,z,66,9,68);
  ride.start=t=>{ride.angle=Math.round(t*.14/(TAU/16))*(TAU/16);ride.time=t};
  updates.push((t,p)=>{
   const angle=ride.time===undefined?t*.14:ride.angle+(t-ride.time)*.14;
   wheel.rotation.z=angle;
   for(const c of cabins)c.rotation.z=-angle;
   if(p.ride===ride){
    const a=(t-ride.time)*.14;
    p.x=x+31*Math.sin(a);p.y=33.47-31*Math.cos(a);p.z=z;
   }
  });
 }else{
  const path=new T.CatmullRomCurve3([[0,2,24],[-37,3,24],[-56,10,11],[-48,23,-13],[-20,35,-23],[7,5,-22],[30,18,-21],[56,7,-9],[53,10,13],[30,4,24]].map(([u,h,v])=>new T.Vector3(x+u,h,z+v)),true);
  const rail=new T.Mesh(new T.TubeGeometry(path,240,.48,8,true),red);scene.add(rail);
  for(const point of path.getSpacedPoints(66)){
   box(scene,point.x,point.y/2,point.z,.52,point.y,.52,steel);
   box(scene,point.x,point.y-.32,point.z,2.8,.35,2.8,blue);
  }
  collider(x,z,118,53,36);
  const cars=[red,blue,red].map((mat,i)=>{
   const car=new T.Group();scene.add(car);
   box(car,0,0,0,2.5,1.1,3.1,mat);
   passenger(car,-1,i,.55);
   if(i)passenger(car,1,i+1,.55);
   box(car,0,.99,.68,2.48,.11,.13,steel);
   return car;
  });
  let phase=0,last=0;
  ride.start=()=>{phase=0};
  updates.push((t,p)=>{
   const speed=Math.sqrt(100+19.62*Math.max(0,35-path.getPointAt(phase).y));
   phase=(phase+Math.min(.09,t-last)*speed/path.getLength())%1;last=t;
   cars.forEach((car,i)=>{
    const u=(phase+1-i*3.5/path.getLength())%1;
    car.position.copy(path.getPointAt(u));car.position.y+=1;
    car.lookAt(car.position.clone().add(path.getTangentAt(u)));
   });
   if(p.ride===ride){
    const pos=cars[0].position,d=path.getTangentAt(phase);
    p.x=pos.x;p.y=pos.y+.56;p.z=pos.z;p.yaw=Math.atan2(d.x,-d.z);p.view=p.yaw+p.orbit;
   }
  });
 }
}
