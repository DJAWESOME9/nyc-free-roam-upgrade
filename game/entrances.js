'use strict';
// Shared geometry for street entrances. The two leaves slide behind the jambs.
function streetEntrances(scene,city,sites,renderer,createRoom){
 const target=new T.WebGLRenderTarget(320,368);
 const view=new T.Mesh(new T.PlaneGeometry(2.48,2.84),new T.MeshBasicMaterial({map:target.texture}));
 view.position.set(0,1.46,-.16);
 let pending=null;
 const cube=new T.BoxGeometry(),finish=new T.MeshLambertMaterial(),local=new Map(),pool=[];
 const doorGlass=new T.MeshBasicMaterial({color:0x81b0ca,transparent:true,opacity:.14,depthWrite:false});
 const named=new Set(sites.map(a=>a.b));
 // Named venues keep their own doors and rooms, so their windows stay shut.
 named.forEach(b=>b.portalOnly=true);
 let active=null,hold=0,amount=0;
 // One instanced draw for the jamb and one for each independently moving leaf.
 const dummy=new T.Object3D(),color=new T.Color();
 function part(batch,x,y,z,w,h,d,c){
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();
  batch.setMatrixAt(batch.count,dummy.matrix);batch.setColorAt(batch.count++,color.setHex(c));
 }
 function build(){
  const g=new T.Group(),leaves=[],frame=new T.InstancedMesh(cube,finish,8);
  g.add(frame);frame.count=0;

  part(frame,0,.035,.08,2.74,.07,.88,0x93867a);
  part(frame,0,2.94,0,2.79,.14,.68,0x23333b);
  part(frame,0,2.85,0,2.32,.04,.25,0xffedb0);
  for(const s of [-1,1]){
   part(frame,s*1.32,1.45,0,.13,2.9,.68,0x263741);
   part(frame,s*1.32,1.43,.35,.052,2.84,.024,0xd1ae72);
   const leaf=new T.InstancedMesh(cube,finish,7);leaf.count=0;g.add(leaf);leaves.push(leaf);
   const glass=new T.Mesh(cube,doorGlass);glass.position.y=1.52;glass.scale.set(1.12,2.58,.018);leaf.add(glass);
   for(const edge of [-1,1])part(leaf,edge*.59,1.45,0,.072,2.87,.08,0x172b38);
   part(leaf,0,2.82,0,1.17,.1,.08,0x172b38);
   part(leaf,0,.14,0,1.17,.26,.08,0x172b38);
   part(leaf,0,1.08,.015,1.14,.04,.04,0x918369);
   part(leaf,-s*.48,1.24,.117,.053,.64,.087,0xffcd79);
   part(leaf,0,.19,.05,1.17,.22,.04,0xa98c5c);
  }
  g.slide=f=>leaves.forEach((m,i)=>{m.position.x=(i?1:-1)*(.63+1.23*f)});
  g.slide(0);scene.add(g);return g;
 }
 function mount(a){
  const g=a.frame=pool.pop()||build();
  g.visible=true;g.slide(0);
  g.position.set(a.x-a.u*2.08,a.y,a.z-a.v*2.08);
  g.rotation.y=-a.yaw;
 }
 function frontage(b){
  const kind=b.indoorKind||['Restaurant','Home','Café','Office','Clothing','Grocery','Bank','Gym','Hotel'][Math.floor(Math.abs(b.x*13+b.z*7))%9];
  let best,score=Infinity;
  for(const [u,v] of [[0,1],[1,0],[0,-1],[-1,0]]){
   const x=b.x+u*(b.w+2.7),z=b.z+v*(b.d+2.7);
   if(!city.onLand(x,z)||city.obstacle(x,z,.8)>0)continue;
   const y=city.ground(x,z,upland(x,z));
   if(y<0)continue;
   const d=city.closest?.(x,z)?.d??0;
   if(d>=score)continue;
   score=d;best={name:city.district(x,z)+' '+kind,kind,b,x,y,z,u,v,yaw:Math.atan2(-u,v)};
  }
  return best;
 }
 function update(p,dt,near){
  const walking=p.mode===0&&!p.ride&&p.health&&!p.crashed&&!p.roofWalk;
  for(const a of sites){
   const visible=a.sign.visible=Math.hypot(p.x-a.x,p.z-a.z)<240&&a.b.h>a.y+2;
   if(visible&&!a.frame)mount(a);
   if(a.frame)a.frame.visible=visible;
  }
  for(const [b,a] of local)if(!walking||Math.abs(p.x-b.x)>b.w+34||Math.abs(p.z-b.z)>b.d+34){
   if(a){a.frame.visible=false;pool.push(a.frame);a.frame=null}
   local.delete(b);
  }
  if(walking)for(const b of near(p.x,p.z)){
   if(!b.publicLot||b.w<5||b.d<5||b.h-p.y<5||named.has(b)||local.has(b)||b.storefront||Math.abs(p.x-b.x)>b.w+30||Math.abs(p.z-b.z)>b.d+30)continue;
   const a=frontage(b);local.set(b,a);if(a)mount(a);
  }
  if(!active)return;
  const a=active;
  if(!walking||!a.frame||Math.hypot(p.x-a.x,p.z-a.z)>6){reset();return}
  const {depth,side}=offset(a,p);
  if(depth>1.2||Math.abs(side)>1.3)hold-=dt;
  amount=clamp(amount+(hold>0?1:-1)*dt*2.65,0,1);
  a.frame.slide(T.MathUtils.smoothstep(amount,0,1));
  if(!amount&&hold<=0){reset();return}
  if(amount>.82&&p.grounded&&Math.abs(side)<.91&&depth<.43&&depth>-.34&&Math.abs(p.y-a.y)<.7){
   const room=pending;pending=null;reset();return {a,side,room};
  }
 }
 function offset(a,p){
  return {depth:(p.x-a.x)*a.u+(p.z-a.z)*a.v+2.08,side:(p.x-a.x)*a.v-(p.z-a.z)*a.u};
 }
 function reset(){
  view.removeFromParent();pending?.dispose();pending=null;
  active?.frame?.slide(0);active=null;hold=amount=0;
 }
 function open(a){
  reset();active=a;hold=5;
  if(!a.frame)mount(a);
  pending=createRoom(a);
  if(!a.embed)pending.preview(renderer,target);
  // A walk-in venue is already there behind the doors.
  if(!a.embed)a.frame.add(view);
 }
 // The wall collision plane sits behind the doors. Keep the walker outside
 // until there is enough clearance between the moving leaves.
 function block(p){
  if(!p.grounded||p.roofWalk)return;
  function stop(a){
   if(!a?.frame?.visible||Math.abs(p.y-a.y)>.7)return;
   const {depth,side}=offset(a,p);
   if(depth>=.54||depth<-.4||Math.abs(side)>1.52)return;
   if(a===active&&amount>.82&&Math.abs(side)<.91)return;
   p.x+=a.u*(.54-depth);p.z+=a.v*(.54-depth);
   const dot=p.vx*a.u+p.vz*a.v;
   if(dot<0){p.vx-=dot*a.u;p.vz-=dot*a.v}
  }
  sites.forEach(stop);local.forEach(stop);
 }
 function action(p){
  let best=null,range=3.3;
  function consider(a){
   if(!a||a.b.h<=a.y+2||Math.abs(a.y-p.y)>1)return;
   const {depth,side}=offset(a,p),d=Math.hypot(depth,side);
   if(depth<-.34||Math.abs(side)>1.95||d>=range)return;
   best=a;range=d;
  }
  sites.forEach(consider);local.forEach(consider);
  if(!best)return;
  if(active===best)return ['Walk through · '+best.name,()=>{hold=5},'↑'];
  return ['Open door · '+best.name,()=>open(best),controls.name('KeyE')];
 }
 return {update,action,reset,block};
}
