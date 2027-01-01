'use strict';
// Stunt ramps around Manhattan. Hit one at speed for a slow-motion side view and a cash bonus.
function stuntRamps({p,city,scene,world,notify}){
 const T=THREE,COUNT=10,PAY=500,BONUS=10000,LEN=9,WIDTH=4.6,SLOPE=.3;
 const {hypot,min,max,abs,exp}=Math;
 // A run-up, the ramp and a long landing all have to be open road.
 function open(x,z,ux,uz,base){
  for(let u=-24;u<=LEN+75;u+=3)for(const v of [-2.6,0,2.6]){
   const X=x+ux*u-uz*v,Z=z+uz*u+ux*v;
   if(!city.onLand(X,Z)||city.obstacle(X,Z,.4)>0||abs(city.ground(X,Z)-base)>.35)return false;
  }
  return true;
 }
 const spots=[],candidates=[];
 for(const r of city.streets){
  if(r.path||r.len<60||r.width<14)continue;
  const way=r.dir<0?-1:1,ux=r.dx/r.len*way,uz=r.dz/r.len*way;
  // Down the middle of the road, between the two traffic lanes.
  const x=r.x1+r.dx*.5-ux*LEN/2,z=r.z1+r.dz*.5-uz*LEN/2;
  const far=hypot(x-city.start.x,z-city.start.z);
  if(far>60&&far<3600)candidates.push({x,z,ux,uz,far});
 }
 // Nearest to 120 m first so there is one close to the start, then spread the rest out.
 candidates.sort((a,b)=>abs(a.far-120)-abs(b.far-120));
 const good=c=>{c.y=city.ground(c.x,c.z);return open(c.x,c.z,c.ux,c.uz,c.y)};
 const first=candidates.find(good);
 if(first){
  spots.push(first);
  const gap=candidates.map(c=>hypot(c.x-first.x,c.z-first.z));
  for(let tries=0;spots.length<COUNT&&tries<600;tries++){
   let pick=0;for(let i=1;i<candidates.length;i++)if(gap[i]>gap[pick])pick=i;
   if(!(gap[pick]>150))break;
   const c=candidates[pick];
   if(!good(c)){gap[pick]=0;continue}
   spots.push(c);
   candidates.forEach((o,i)=>gap[i]=min(gap[i],hypot(o.x-c.x,o.z-c.z)));
  }
 }
 const deck=new T.MeshLambertMaterial({color:0xf28c28,side:T.DoubleSide}),side=new T.MeshLambertMaterial({color:0x2b3440,side:T.DoubleSide});
 const paint=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),arrow=new T.MeshBasicMaterial({color:0x35c8ff,fog:false});
 function face(points,material,group){
  const g=new T.BufferGeometry(),v=[];
  for(let i=1;i<points.length-1;i++)v.push(...points[0],...points[i],...points[i+1]);
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();
  group.add(new T.Mesh(g,material));
 }
 const ramps=spots.map(s=>{
  const g=new T.Group(),h=LEN*SLOPE,w=WIDTH/2;
  const at=(u,v,y)=>[s.x+s.ux*u-s.uz*v,s.y+y,s.z+s.uz*u+s.ux*v];
  face([at(0,-w,.04),at(0,w,.04),at(LEN,w,h),at(LEN,-w,h)],deck,g);
  for(const v of [-w,w])face([at(0,v,0),at(LEN,v,h),at(LEN,v,0)],side,g);
  face([at(LEN,-w,0),at(LEN,w,0),at(LEN,w,h),at(LEN,-w,h)],side,g);
  // White chevrons point up the ramp.
  for(const u of [1.2,3.7,6.2])for(const k of [-1,1])
   face([at(u,k*1.7,u*SLOPE+.05),at(u+1.3,0,(u+1.3)*SLOPE+.05),at(u+2,0,(u+2)*SLOPE+.05),at(u+.7,k*1.7,(u+.7)*SLOPE+.05)],paint,g);
  const mark=new T.Mesh(new T.ConeGeometry(.6,1.2,4),arrow);mark.rotation.x=Math.PI;mark.position.set(...at(LEN/2,0,h+3));g.add(mark);
  g.visible=false;scene.add(g);
  return {g,mark,x:s.x,z:s.z,y:s.y,ux:s.ux,uz:s.uz,len:LEN,half:w,slope:SLOPE};
 });
 const done=()=>world.data.stunts||[];
 let flying=false,view=0,last=0;
 window.nycRamps=ramps;
 window.nycStunts={ramps,done};
 return {
  ramps,
  // Called by the physics as the car leaves the lip.
  launch(vy){flying=vy>3.5;view=flying?1.15:0},
  land(index,seconds){
   flying=false;window.nycSlow=1;
   if(index===undefined||seconds<.8||done().includes(index))return;
   const data=world.data,list=data.stunts=[...done(),index],all=list.length===ramps.length,pay=PAY+(all?BONUS:0);
   if(p.lifeMode)data.cash+=pay;else data.lootTotal=(data.lootTotal||0)+pay;
   world.save();
   notify(all?'Every stunt ramp cleared · +$'+pay.toLocaleString('en-US'):'Stunt ramp '+list.length+' of '+ramps.length+' · +$'+pay);
   return all?'ALL STUNT JUMPS':'STUNT JUMP '+list.length+'/'+ramps.length;
  },
  update(t){
   const dt=max(0,min(.1,t-last));last=t;
   // Ramps are cleared away while a street race has rivals on the road.
   const racing=!!window.nycRivals?.().length;
   window.nycRamps=racing?[]:ramps;
   ramps.forEach((r,i)=>{
    r.g.visible=!racing&&hypot(p.x-r.x,p.z-r.z)<500;
    r.mark.visible=!done().includes(i);
    r.mark.position.y=r.y+LEN*SLOPE+3+Math.sin(t*3+i)*.25;r.mark.rotation.y=t*2;
   });
   if(flying&&(p.grounded||p.mode!==1||p.crashed||!p.health))flying=false;
   // Slow motion and a swing round to the side while airborne.
   window.nycSlow=flying&&!p.paused?.45:1;
   if(view){
    const goal=flying?view:0;
    p.orbit+=(goal-p.orbit)*(1-exp(-dt*(flying?7:5)));
    p.view=p.yaw+p.orbit;
    if(!flying&&abs(p.orbit)<.05){p.orbit=0;p.view=p.yaw;view=0}
    if(p.mode!==1)view=0;
   }
  }
 };
}
