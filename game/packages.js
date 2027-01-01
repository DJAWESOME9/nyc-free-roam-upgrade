'use strict';
// Hidden packages: twenty gold parcels around Manhattan. Walk, drive or skate into one to take it.
function hiddenPackages({p,city,scene,world,notify}){
 const T=THREE,COUNT=20,PAY=750,BONUS=15000;
 const clear=(x,z)=>city.onLand(x,z)&&city.obstacle(x,z,1.5)<=0&&Math.abs(city.ground(x,z))<.5;
 // Street corners, so every spot can be reached on foot or by car. Order is fixed, so saves stay valid.
 const corners=[];
 for(const c of city.intersections)for(const [dx,dz] of [[11,11],[-11,-11],[11,-11],[-11,11]]){
  const x=c.x+dx,z=c.z+dz;
  if(Math.hypot(x-city.start.x,z-city.start.z)<3600&&clear(x,z)){corners.push({x,z});break}
 }
 const from=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 // The first one sits just up the street from the start; the rest spread out as far as possible.
 const first=corners.reduce((best,c)=>Math.abs(from(c,city.start)-90)<Math.abs(from(best,city.start)-90)?c:best,corners[0]);
 const spots=first?[first]:[];
 const gap=corners.map(c=>first?from(c,first):0);
 while(spots.length<COUNT&&spots.length<corners.length){
  let pick=0;for(let i=1;i<corners.length;i++)if(gap[i]>gap[pick])pick=i;
  spots.push(corners[pick]);
  corners.forEach((c,i)=>gap[i]=Math.min(gap[i],from(c,corners[pick])));
 }
 const found=()=>world.data.packages||[];
 const gold=new T.MeshBasicMaterial({color:0xffc832}),ribbon=new T.MeshBasicMaterial({color:0xc0392b});
 const beam=new T.MeshBasicMaterial({color:0xffd257,transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending});
 const cube=new T.BoxGeometry(.9,.9,.9),band=new T.BoxGeometry(.94,.94,.16),shaft=new T.CylinderGeometry(.35,.55,28,10,1,true);
 const parcels=spots.map(s=>{
  const g=new T.Group(),box=new T.Group();
  box.add(new T.Mesh(cube,gold),new T.Mesh(band,ribbon));
  const side=new T.Mesh(band,ribbon);side.rotation.y=Math.PI/2;box.add(side);
  const light=new T.Mesh(shaft,beam);light.position.y=14;
  g.add(box,light);g.position.set(s.x,city.ground(s.x,s.z),s.z);g.visible=false;scene.add(g);
  return {g,box,x:s.x,z:s.z,y:g.position.y};
 });
 const left=()=>parcels.filter((_,i)=>!found().includes(i));
 window.nycPackages={left,parcels,found};
 function update(t){
  const got=found();
  for(let i=0;i<parcels.length;i++){
   const a=parcels[i],d=Math.hypot(p.x-a.x,p.z-a.z);
   a.g.visible=d<450&&!got.includes(i);
   if(!a.g.visible)continue;
   a.box.position.y=1+Math.sin(t*2.4+i)*.14;a.box.rotation.y=t*1.6+i;
   if(d>(p.mode===1?3.2:1.8)||Math.abs(p.y-a.y)>3||p.paused||!p.health||p.crashed||world.room)continue;
   const data=world.data,list=data.packages=[...got,i],all=list.length===parcels.length,pay=PAY+(all?BONUS:0);
   if(p.lifeMode)data.cash+=pay;else data.lootTotal=(data.lootTotal||0)+pay;
   world.save();a.g.visible=false;
   notify(all?'All '+parcels.length+' hidden packages found · +$'+pay.toLocaleString('en-US'):'Hidden package '+list.length+' of '+parcels.length+' · +$'+pay);
   return;
  }
 }
 return {update};
}
