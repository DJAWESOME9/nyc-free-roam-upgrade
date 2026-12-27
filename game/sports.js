'use strict';
const spectatorAisles=[];
function aisleHeight(x,z){
 for(const a of spectatorAisles){
  const d=z-a.z;
  if(Math.abs(x-a.x)<3&&d>0&&d<a.length)return .32+Math.min(d,a.length-d)*a.slope;
 }
 return null;
}
function buildAisle(M,x,z,length,slope){
 spectatorAisles.push({x,z,length,slope});
 for(let n=0;n<2;n++){
  const a=z+n*length/2,b=a+length/2,h=.32+(n?length*slope/2:0),k=.32+(n?0:length*slope/2);
  M.quad([x-3,h,a],[x-3,k,b],[x+3,k,b],[x+3,h,a],0xbab5a8);
 }
}
function crowd(scene,x,z,points){
 const geometry=new T.SphereGeometry(1,6,5),material=new T.MeshLambertMaterial();
 const bodies=new T.InstancedMesh(geometry,material,points.length*2),pose=new T.Object3D(),color=new T.Color();
 const jerseys=[0xd87241,0x457aa1,0xede3ca,0x606855,0x903f48,0x364361];
 points.forEach(([px,y,pz],i)=>{
  for(let head=0;head<2;head++){
   pose.position.set(x+px,y+(head?1.37:.85),z+pz);pose.scale.set(head?.2:.34,head?.23:.42,head?.2:.24);pose.updateMatrix();
   const idx=i*2+head;bodies.setMatrixAt(idx,pose.matrix);bodies.setColorAt(idx,color.setHex(head?[0xc08a65,0x995f42,0xe1af88][i%3]:jerseys[(i*13+Math.floor(i/7))%6]));
  }
 });
 scene.add(bodies);
}
function stadiumGame(scene,updates,M,x,z,kind){
 const hoops=kind==='garden'||kind==='barclays',football=kind==='football';
 const group=new T.Group();group.position.set(x,.43,z);scene.add(group);
 const sphere=new T.SphereGeometry(1,10,8),shirt=[0x295e9d,0xe5dfce];
 function model(parent,shape,tint,a,b,c,sx,sy,sz){
  const obj=new T.Mesh(shape,new T.MeshLambertMaterial({color:tint}));obj.position.set(a,b,c);obj.scale.set(sx,sy,sz);parent.add(obj);return obj;
 }
 const athletes=[];
 for(let n=0;n<(football?22:hoops?10:11);n++){
  const a=new T.Group();group.add(a);athletes.push(a);
  model(a,sphere,shirt[n%2],0,1.08,0,.32,.48,.24);
  model(a,sphere,0xc18b66,0,1.78,0,.2,.22,.19);
  if(football)model(a,sphere,shirt[n%2],0,1.89,0,.23,.17,.22);
  for(const s of [-1,1])model(a,sphere,0x323943,s*.14,.43,0,.12,.43,.13);
 }
 const ball=model(group,sphere,hoops?0xdb782d:football?0x85502d:0xffffff,0,1,0,football?.3:.17,.17,.17);
 if(hoops){
  M.flat(x,.34,z,29,16,0xc99560);
  for(const side of [-1,1]){
   M.flat(x+side*14,.36,z,.11,15,0xfff9df);M.flat(x,.36,z+side*7.5,28,.11,0xfff9df);
   M.flat(x+side*11,.36,z,5.6,4.8,0xa86946);
   M.box(x+side*14,0,z,.18,3.8,.2,0x323943);M.box(x+side*13.55,3,z,.12,1.15,1.75,0xf5efe2);
   const rim=model(group,new T.TorusGeometry(.34,.05,6,20),0xf85020,side*13.1,3,0,1,1,1);rim.rotation.x=Math.PI/2;
  }
  M.flat(x,.37,z,.13,15,0xfff9df);
 }
 updates.push((t,p)=>{
  group.visible=Math.hypot(p.x-x,p.z-z)<600;if(!group.visible)return;
  const phase=t%(hoops?10:football?12:8);
  athletes.forEach((a,n)=>{
   if(hoops){const base=-9+4.1*Math.min(phase,4.4);a.position.set(Math.max(-12,Math.min(12,base+(n%5-2)*2)),.09*Math.abs(Math.sin(t*5+n)),(n%5-2)*2.2+Math.sin(t+n));}
   else if(football){const run=Math.min(phase,6);a.position.set(-26+run*(n===2?7:4)+(n%2)*4,Math.abs(Math.sin(t*5+n))*.12,(Math.floor(n/2)-5)*3.2+Math.sin(t+n));}
   else{const loc=[[0,12],[0,33],[1,34],[-21,12],[21,12],[0,-9],[-28,-5],[30,-7],[-45,-28],[0,-38],[48,-29]][n];a.position.set(loc[0]+Math.sin(t+n)*.65,0,loc[1]);}
  });
  const arc=(a,b,f,h)=>{ball.position.lerpVectors(a,b,f);ball.position.y+=1.3+h*Math.sin(Math.PI*f)};
  if(hoops){
   if(phase<7){ball.position.copy(athletes[2].position);ball.position.z+=.55;ball.position.y=.2+Math.abs(Math.sin(t*6))*1.05}
   else{const f=Math.min(1,(phase-7)/1.6);arc(athletes[2].position,new T.Vector3(13.1,1.7,0),f,2.5);if(f===1)ball.position.y=Math.max(.18,3-(phase-8.6)*5)}
  }else if(football){arc(athletes[10].position,athletes[2].position,clamp((phase-2)/2,0,1),7)}
  else{const bat=athletes[1].position,pitch=athletes[0].position,out=athletes[9].position;
   if(phase<2)arc(pitch,bat,phase/2,.6);else if(phase<5)arc(bat,out,(phase-2)/3,12);else arc(out,pitch,(phase-5)/3,4)}
 });
}
