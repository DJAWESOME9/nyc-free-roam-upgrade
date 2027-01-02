'use strict';
// Driving combos: near misses, drifts and air time stack up, then pay out. A hit loses the lot.
function drivingCombo({p,life,world,notify}){
 const {hypot,atan2,abs,min,max,round,cos,sin}=Math;
 const box=document.createElement('div');box.id='combo';box.hidden=true;box.setAttribute('role','status');
 box.innerHTML='<b></b><span></span><i></i>';document.body.append(box);
 const [label,total,bar]=box.children,WINDOW=3,CAP=500;
 let points=0,count=0,left=0,drift=0,air=0,last=0,lastSpeed=0,lastDamage=0,showUntil=0,lastX=0,lastZ=0;
 const passes=new Map();
 const put=(a,text)=>{if(a.textContent!==text)a.textContent=text};
 const multiplier=()=>min(5,1+(count>>1));
 const cash=()=>min(CAP,round(points*multiplier()/5));
 function reset(){points=count=left=drift=air=0;passes.clear()}
 function end(banked,t){
  const pay=cash();reset();
  if(!pay){box.hidden=true;return}
  if(banked){
   const data=world.data;if(p.lifeMode)data.cash+=pay;else data.lootTotal=(data.lootTotal||0)+pay;
   data.bestCombo=max(data.bestCombo||0,pay);world.save();
  }
  box.className=banked?'banked':'lost';put(label,banked?'COMBO PAID':'COMBO LOST');put(total,(banked?'+$':'$')+pay);
  bar.style.width='0';showUntil=t+1.6;box.hidden=false;
 }
 function add(name,value,t){
  if(!points){box.className='';count=0}
  points+=value;count++;left=WINDOW;showUntil=0;
  box.className='';box.hidden=false;put(label,name);
  box.style.animation='none';void box.offsetWidth;box.style.animation='';
 }
 return {
  update(t){
   const dt=max(0,min(.1,t-last));last=t;
   if(showUntil&&t>showUntil){box.hidden=true;showUntil=0}
   const jumped=hypot(p.x-lastX,p.z-lastZ);lastX=p.x;lastZ=p.z;
   const speed=p.mode===1?abs(p.speed):0,damage=p.damage||0;
   const hit=damage>lastDamage+.004||lastSpeed-speed>7;
   lastSpeed=speed;lastDamage=damage;
   const driving=p.mode===1&&!p.crashed&&p.health>0&&!world.room&&!world.job&&jumped<12;
   if(!driving){if(points)end(false,t);else passes.clear();return}
   if(p.paused||!dt)return;
   if(hit){if(points)end(false,t);passes.clear();return}
   // Near miss: a car that came within a couple of metres and is now pulling away.
   const seen=new Set();
   for(const ob of life.nearby||[]){
    const key=ob.car||ob,gap=hypot(ob.x-p.x,ob.z-p.z);
    if(gap>9||abs((ob.y||0)-p.y)>2.5)continue;
    seen.add(key);
    const pass=passes.get(key);
    if(!pass){passes.set(key,{min:gap,done:false,fast:speed>16});continue}
    if(gap<pass.min){pass.min=gap;pass.fast=speed>16}
    else if(!pass.done&&gap>pass.min+1.2){
     pass.done=true;
     if(pass.fast&&pass.min<4.3&&pass.min>1.9)add('NEAR MISS',100,t);
    }
   }
   for(const key of passes.keys())if(!seen.has(key))passes.delete(key);
   // Drift: the car is sliding at an angle to where it points.
   const vx=p.vx||0,vz=p.vz||0,forward=vx*sin(p.yaw)-vz*cos(p.yaw),side=vx*cos(p.yaw)+vz*sin(p.yaw);
   const sliding=p.grounded&&speed>7&&forward>0&&abs(atan2(side,forward))>.15;
   drift=sliding?drift+dt:0;
   if(drift>.3){if(drift-dt<=.3)add('DRIFT',40,t);else{points+=60*dt;left=WINDOW;put(label,'DRIFT')}}
   air=!p.grounded&&speed>10?air+dt:0;
   if(air>.4){if(air-dt<=.4)add('BIG AIR',80,t);else{points+=120*dt;left=WINDOW}}
   if(!points)return;
   left-=dt;
   if(left<=0)return end(true,t);
   put(total,'$'+cash()+(multiplier()>1?'  ×'+multiplier():''));
   bar.style.width=left/WINDOW*100+'%';
  }
 };
}
