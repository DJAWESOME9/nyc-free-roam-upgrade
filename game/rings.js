'use strict';
// Sky rings: a timed helicopter run through twelve gold rings up the avenue from the start.
function skyRings({p,city,scene,world,notify,fly,locked}){
 const T=THREE,{hypot,max,min,abs,sin,atan2,ceil}=Math;
 const GOLD=55,RADIUS=12,LIMIT=180;
 const side=[0,7,-7,9,-9,0,8,-8,7,-7,0,0],high=[42,55,38,70,50,88,66,40,62,48,74,44];
 let rings=null,run=null;
 const hud=document.createElement('div');hud.id='ringHud';hud.hidden=true;hud.setAttribute('role','status');
 hud.innerHTML='<i></i><b></b><span></span><button>Quit</button>';document.body.append(hud);
 const [arrow,title,detail,quit]=hud.children;quit.onclick=()=>{quit.blur();cancel()};
 const put=(a,text)=>{if(a.textContent!==text)a.textContent=text};
 function build(){
  const shape=new T.TorusGeometry(RADIUS,.75,8,40);
  return side.map((dx,i)=>{
   const x=city.start.x+dx,z=city.start.z-160-i*130;
   const y=max(city.ground(x,z)+high[i],city.obstacle(x,z,RADIUS+2)+RADIUS+4);
   const mesh=new T.Mesh(shape,new T.MeshBasicMaterial({color:0xffc832,transparent:true,fog:false}));
   mesh.position.set(x,y,z);mesh.visible=false;scene.add(mesh);
   return {x,y,z,mesh};
  });
 }
 function show(){
  rings.forEach((r,i)=>{
   const ahead=run?i-run.next:-1;
   r.mesh.visible=ahead>=0;
   r.mesh.material.opacity=ahead===0?1:ahead===1?.55:.25;
   r.mesh.material.color.setHex(ahead===0?0x63ebbf:0xffc832);
   r.mesh.scale.setScalar(1);
  });
 }
 function cancel(){run=null;hud.hidden=true;if(rings)show()}
 function start(){
  if(run)return true;
  if(locked()){notify('Finish your current activity first');return false}
  rings??=build();
  if(p.mode!==2){
   if(p.lifeMode){notify('Call your helicopter first, then start Sky rings');return false}
   fly();
   if(p.mode!==2)return false;
  }
  if(p.plane){notify('Sky rings needs the helicopter');return false}
  // Lined up with the first ring.
  p.x=rings[0].x;p.z=rings[0].z+110;p.y=rings[0].y-2;p.yaw=p.view=0;p.orbit=p.pitch=0;p.speed=p.vx=p.vy=p.vz=0;p.grounded=false;
  run={next:0,time:0,rolling:false};hud.hidden=false;show();
  notify('Fly through all twelve rings · Gold under '+GOLD+' seconds');
  return true;
 }
 let last=0;
 function update(t){
  const dt=max(0,min(.1,t-last));last=t;
  if(!run||p.paused)return;
  if(p.mode!==2||p.plane||p.crashed||!p.health){cancel();notify('Sky rings over');return}
  const r=rings[run.next],distance=hypot(p.x-r.x,p.y+1.7-r.y,p.z-r.z);
  run.rolling||=abs(p.speed)>3;
  if(run.rolling)run.time+=dt;
  if(run.time>LIMIT){cancel();notify('Sky rings · Out of time');return}
  r.mesh.scale.setScalar(1+sin(t*6)*.05);
  if(distance<RADIUS){
   if(++run.next===rings.length)return finish();
   show();
  }
  const next=rings[run.next];
  put(title,'SKY RINGS '+run.next+'/'+rings.length);
  const height=next.y-p.y-1.7;
  put(detail,run.time.toFixed(1)+'s · '+ceil(hypot(p.x-next.x,p.z-next.z))+' m'+(height>8?' · climb':height<-8?' · go down':''));
  arrow.style.transform='rotate('+(atan2(next.x-p.x,p.z-next.z)-(p.yaw+(p.orbit||0)))+'rad)';
 }
 function finish(){
  const time=run.time,data=world.data,best=data.ringBest,gold=time<GOLD,pay=gold?3000:1500;
  run.next=rings.length;cancel();
  if(p.lifeMode)data.cash+=pay;else data.lootTotal=(data.lootTotal||0)+pay;
  data.ringBest=min(best||1e9,time);world.save();
  notify((gold?'Sky rings GOLD · ':'Sky rings cleared · ')+time.toFixed(1)+'s'+(best&&time>=best?' · Best '+best.toFixed(1)+'s':' · New best')+' · +$'+pay.toLocaleString('en-US'));
 }
 const api={start,cancel,update,get active(){return !!run},next:()=>run?rings[run.next]:null,get rings(){return rings}};
 window.nycRings=api;
 return api;
}
