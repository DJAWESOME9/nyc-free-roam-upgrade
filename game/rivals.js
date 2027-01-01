'use strict';
// Three rival drivers for the street race. They follow the real streets between the
// checkpoints, slow for corners, and ease up or push depending on how far ahead they are.
function raceRivals({city,scene,p}){
 const T=THREE,{hypot,min,max,abs,atan2,sin,cos}=Math;
 const drivers=[
  {name:'NICO',paint:0x2f8cff,pace:22,lane:-2.6},
  {name:'TASHA',paint:0x46d66a,pace:24.5,lane:2.6},
  {name:'BOOKER',paint:0xe8466b,pace:27,lane:-2.6}
 ];
 let path=null,cum=null,marks=null,cars=null,active=false,rolling=false,finished=0;
 function graph(){
  const nodes=new Map(),key=(x,z)=>Math.round(x)+','+Math.round(z),segments=[];
  const node=(x,z)=>{let n=nodes.get(key(x,z));if(!n)nodes.set(key(x,z),n={x,z,links:new Set()});return n};
  for(const r of city.streets){
   if(r.path)continue;
   const a=node(r.x1,r.z1),b=node(r.x1+r.dx,r.z1+r.dz);
   if(a===b)continue;
   a.links.add(b);b.links.add(a);segments.push([a,b]);
  }
  // Put a node on the nearest street for a point that sits mid-block.
  function snap(x,z){
   let best=null,far=1e9;
   for(const [a,b] of segments){
    const dx=b.x-a.x,dz=b.z-a.z,u=max(0,min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
    const X=a.x+dx*u,Z=a.z+dz*u,d=hypot(x-X,z-Z);
    if(d<far){far=d;best={a,b,x:X,z:Z}}
   }
   if(!best)return null;
   const n={x:best.x,z:best.z,links:new Set([best.a,best.b])};
   best.a.links.add(n);best.b.links.add(n);segments.push([best.a,n],[n,best.b]);
   return n;
  }
  return {snap};
 }
 function route(from,to){
  const open=new Set([from]),cost=new Map([[from,0]]),back=new Map();
  const guess=n=>hypot(n.x-to.x,n.z-to.z);
  for(let steps=0;open.size&&steps<6000;steps++){
   let n=null,best=1e18;
   for(const o of open){const f=cost.get(o)+guess(o);if(f<best){best=f;n=o}}
   if(n===to){const list=[n];while(back.has(n))list.unshift(n=back.get(n));return list}
   open.delete(n);
   for(const m of n.links){
    const c=cost.get(n)+hypot(m.x-n.x,m.z-n.z);
    if(c<(cost.get(m)??1e18)){cost.set(m,c);back.set(m,n);open.add(m)}
   }
  }
  return null;
 }
 function plan(start,points){
  const {snap}=graph(),stops=[start,...points].map(a=>snap(a.x,a.z));
  if(stops.some(n=>!n))return false;
  path=[stops[0]];cum=[0];marks=[];
  for(let i=1;i<stops.length;i++){
   const leg=route(stops[i-1],stops[i]);
   if(!leg)return false;
   for(const n of leg.slice(1)){
    const last=path[path.length-1],d=hypot(n.x-last.x,n.z-last.z);
    if(d<.5)continue;
    path.push(n);cum.push(cum[cum.length-1]+d);
   }
   marks.push(cum[cum.length-1]);
  }
  return path.length>1;
 }
 // Position and heading a distance along the route.
 function at(s){
  let lo=1,hi=path.length-1;
  while(lo<hi){const mid=lo+hi>>1;if(cum[mid]<s)lo=mid+1;else hi=mid}
  const a=path[lo-1],b=path[lo],u=max(0,min(1,(s-cum[lo-1])/(cum[lo]-cum[lo-1]||1)));
  return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,yaw:atan2(b.x-a.x,a.z-b.z),i:lo};
 }
 const wrap=a=>atan2(sin(a),cos(a));
 // The big 3, 2, 1 in the middle of the screen.
 const banner=document.createElement('div');banner.id='raceCount';banner.hidden=true;document.body.append(banner);
 let bannerTime=0;
 function build(){
  return drivers.map((d,i)=>{
   const model=createCar([0,1,2][i]);model.userData.paint?.(d.paint);model.rotation.order='YXZ';
   // A bright marker over each rival so they read from a block away.
   const flag=new T.Mesh(new T.ConeGeometry(.45,.9,4),new T.MeshBasicMaterial({color:d.paint,fog:false}));
   flag.rotation.x=Math.PI;flag.position.y=3;model.add(flag);
   model.visible=false;scene.add(model);
   return {...d,model};
  });
 }
 function place(car,t,dt){
  const here=at(car.s),side=car.lane+car.dodge,x=here.x+cos(car.yaw)*side,z=here.z+sin(car.yaw)*side;
  car.x=x;car.z=z;
  car.model.position.set(x,city.ground(x,z)+.012,z);car.model.rotation.set(0,-car.yaw,0,'YXZ');
  car.model.userData.update?.(t,dt,car.speed,0,{grounded:true});
 }
 return {
  flash(text,seconds=1.1){if(banner.textContent!==text||banner.hidden){banner.textContent=text;banner.hidden=false;banner.style.animation='none';void banner.offsetWidth;banner.style.animation=''}bannerTime=seconds},
  fade(dt){if(!banner.hidden&&(bannerTime-=dt)<=0)banner.hidden=true},
  start(from,points){
   this.stop();
   if(!city.streets||!plan(from,points))return false;
   cars??=build();active=true;rolling=false;finished=0;
   cars.forEach((car,i)=>{
    Object.assign(car,{s:min(6+i*6,cum[cum.length-1]*.1),speed:0,dodge:0,done:0,model:car.model});
    car.yaw=at(car.s+3).yaw;car.model.visible=true;place(car,0,0);
   });
   return true;
  },
  go(){rolling=true},
  stop(){active=false;rolling=false;banner.hidden=true;for(const car of cars||[])car.model.visible=false},
  // How far the player has got: up to the next checkpoint, less the distance still to it.
  progress(next,distance){return max(next?marks[next-1]:0,(marks[next]??cum[cum.length-1])-distance)},
  update(t,dt,player){
   if(!active||!dt)return;
   const total=cum[cum.length-1];
   for(const car of cars){
    const ahead=at(min(total,car.s+4+car.speed*.9)),turn=abs(wrap(ahead.yaw-at(car.s+1).yaw));
    // Rubber band: ease up when well ahead of the player, push when behind.
    const band=max(.78,min(1.2,1+(player-car.s)/500));
    const target=!rolling?0:car.done?max(0,8-(car.s-total)):min(car.pace*band,turn>.9?9:turn>.4?15:99);
    car.speed+=max(-22*dt,min(8.5*dt,target-car.speed));
    // Swerve off the player's line and lose a little speed on contact.
    const gap=hypot(p.x-car.x,p.z-car.z);
    let dodge=0;
    if(p.mode===1&&gap<4.5){
     const right=(p.x-car.x)*cos(car.yaw)+(p.z-car.z)*sin(car.yaw);
     dodge=(right>0?-1:1)*(4.5-gap)*.8;
     if(gap<2.6)car.speed*=1-min(.5,dt*2);
    }
    // Finishers pull up side by side.
    if(car.done)dodge=(car.done-2)*2.8-car.lane;
    car.dodge+=(dodge-car.dodge)*(1-Math.exp(-dt*6));
    car.s=min(total,car.s+car.speed*dt);
    if(car.s>=total)car.speed=0;
    car.yaw+=wrap(at(car.s+2.5).yaw-car.yaw)*(1-Math.exp(-dt*7));
    if(!car.done&&car.s>=total-1)car.done=++finished;
    place(car,t,dt);
   }
  },
  // The racing line from the last checkpoint to the next one, for the minimap.
  line(next){
   if(!active)return [];
   const from=next?marks[next-1]:0,to=marks[next]??cum[cum.length-1];
   return path.filter((n,i)=>cum[i]>=from-1&&cum[i]<=to+1);
  },
  // 1 is leading. A rival who has already finished is always ahead.
  position(player){return 1+cars.filter(car=>car.done||car.s>player).length},
  get active(){return active},
  get cars(){return active?cars:[]}
 };
}
