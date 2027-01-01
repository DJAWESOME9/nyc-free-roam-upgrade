'use strict';
const pedestrianYieldSpeed=4;

function trafficSteer(offset,target,dt,travel){
 const limit=Math.min(dt*3.4,Math.abs(travel)*.65);
 return Math.max(-limit,Math.min(limit,(target-offset)*(1-Math.exp(-dt*4))));
}

function trafficActive(car,time){
 return !car.onPursuit&&!(time<car.returnAt);
}

// Route distance can change during collision separation. Rebuild the order
// from actual positions and exclude cars that have left the traffic stream.
function trafficHeadways(cars,time,length,loop){
 const active=cars.filter(car=>trafficActive(car,time)&&!car.routeFinished).sort((a,b)=>a.u-b.u);
 return active.map((car,i)=>{
  const next=active[i+1]||(loop?active[0]:null);
  const before=active[i-1]||(loop?active.at(-1):null);
  return {car,next,ahead:next?next.u-car.u+(i===active.length-1?length:0):Infinity,
   back:before?car.u-before.u+(i===0?length:0):Infinity};
 });
}

function finishTrafficRoute(car,nextU,length,time,exitVisible){
 if(nextU<length&&(car.endWait===undefined||nextU<length-.01)){
  car.u=nextU;car.endWait=undefined;return;
 }
 // Briefly hold at a visible exit. A camera watching the exit indefinitely
 // must not turn it into a permanent red light.
 if(exitVisible&&time-(car.endWait??=time)<2){
  car.u=length-.001;car.speed=0;return;
 }
 car.routeFinished=true;car.endWait=undefined;
}

function restartTrafficRoute(car,cars,time,entryClear,speed){
 if(!entryClear||cars.some(other=>other!==car&&!other.routeFinished&&trafficActive(other,time)&&other.u<8))return;
 car.routeFinished=false;car.u=0;car.speed=speed;
 car.body=null;car.bypass=null;car.backingOut=false;
}

function policeUnits(player){
 const list=[],seen=new Set();
 const add=unit=>{
  if(!unit||!Number.isFinite(unit.x)||!Number.isFinite(unit.z)||seen.has(unit))return;
  seen.add(unit);list.push(unit);
 };
 if(player?.policeCars)for(const unit of player.policeCars)add(unit);
 add(player?.responder);
 return list;
}

function policeBoxClearance(unit,dx,dz,fallbackAlong=5.8,fallbackLat=2.3){
 if(!Number.isFinite(unit?.yaw))return {along:fallbackAlong,lat:fallbackLat};
 const c=Math.cos(unit.yaw),s=Math.sin(unit.yaw);
 const half=unit.half??2.4,width=unit.width??1.05;
 const unitAlong=Math.abs(dx*c+dz*s)*width+Math.abs(dx*s-dz*c)*half;
 const unitLat=Math.abs(-dz*c+dx*s)*width+Math.abs(-dz*s-dx*c)*half;
 return {along:Math.max(4.8,unitAlong+3.4),lat:Math.max(fallbackLat,unitLat+1.25)};
}

function policeChaseZones(player,units=policeUnits(player)){
 if(!(player?.wanted>0)||!units.length)return [];
 const active=units.filter(unit=>!unit.departure);
 const visited=new Set(),zones=[];
 for(let i=0;i<active.length;i++){
  if(visited.has(i))continue;
  visited.add(i);
  const cluster=[active[i]];
  for(let q=0;q<cluster.length;q++){
   const a=cluster[q];
   for(let j=0;j<active.length;j++){
    if(visited.has(j))continue;
    const b=active[j];
    if(Math.abs((a.y??0)-(b.y??0))<5&&Math.hypot(a.x-b.x,a.z-b.z)<=55){
     visited.add(j);cluster.push(b);
    }
   }
  }
  const hasBlock=cluster.some(unit=>unit.blockUntil||unit.blockDeploy);
  if(cluster.length<2&&!hasBlock)continue;
  let x=0,y=0,z=0;
  for(const unit of cluster){x+=unit.x;y+=unit.y??0;z+=unit.z}
  x/=cluster.length;y/=cluster.length;z/=cluster.length;
  let spread=0;
  for(const unit of cluster)spread=Math.max(spread,Math.hypot(unit.x-x,unit.z-z));
  zones.push({x,y,z,radius:Math.min(80,Math.max(40,spread+30)),count:cluster.length});
 }
 return zones;
}

function inPoliceChaseZone(x,z,y,zones,pad=0){
 for(const zone of zones){
  if(Math.abs((y??0)-zone.y)>5)continue;
  if(Math.hypot(x-zone.x,z-zone.z)<zone.radius+pad)return zone;
 }
 return null;
}

function approachingPoliceChase(x,z,y,dx,dz,zones,buffer=18){
 let hold=Infinity,inside=false;
 for(const zone of zones){
  if(Math.abs((y??0)-zone.y)>5)continue;
  const toX=zone.x-x,toZ=zone.z-z,d=Math.hypot(toX,toZ);
  if(d<zone.radius)inside=true;
  if(d<.01||d>=zone.radius+buffer)continue;
  if((toX*dx+toZ*dz)/d>.2)hold=Math.min(hold,d-zone.radius);
 }
 return {hold,inside};
}

// Directed lane segments. Keep simulation local, and recycle only outside view.
function manhattanTraffic(streets,random,makeCar){
 const links=new Map(),tiles=new Map(),cars=[];
 const laneCenter=(r,lane)=>r.dir&&r.width<8?0:r.width/4*(lane?-1:1);
 const key=(x,z)=>x+','+z;
 function add(r,s){
  const x=s>0?r.x1:r.x2,z=s>0?r.z1:r.z2;
  const edge={r,x,z,dx:s*r.dx/r.len,dz:s*r.dz/r.len,end:key(s>0?r.x2:r.x1,s>0?r.z2:r.z1),cars:new Set()};
  for(const [map,id] of [[links,key(x,z)],[tiles,key(Math.floor(x/200),Math.floor(z/200))]]){
   if(!map.has(id))map.set(id,[]);
   map.get(id).push(edge);
  }
 }
 for(const r of streets){
  if(r.path||r.kind!==1||r.width<4.8)continue;
  if(r.dir>=0)add(r,1);
  if(r.dir<=0)add(r,-1);
 }
 for(const batch of links.values())for(const e of batch){
  const out=links.get(e.end)||[];
  e.next=out.filter(a=>a.r!==e.r&&a.dx*e.dx+a.dz*e.dz>-.72);
  e.opposite=out.find(a=>a.r===e.r);
  e.signal=out.some(a=>Math.abs(a.dx*e.dz-a.dz*e.dx)>.5);
 }
 let lastX=Infinity,lastZ=Infinity,nextSpawn=0,seeds=[],showcaseSeeded=false;
 function seedShowcase(px,pz){
  const candidates=[];
  const tx=Math.floor(px/200),tz=Math.floor(pz/200);
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   for(const e of tiles.get(key(tx+dx,tz+dz))||[]){
    if(e.r.len<30||!e.next.length||e.cars.size)continue;
    const offset=laneCenter(e.r,0);
    const u=e.r.len*.52;
    const x=e.x+e.dx*u-e.dz*offset,z=e.z+e.dz*u+e.dx*offset;
    const distance=Math.hypot(x-px,z-pz);
    if(distance>=22&&distance<=72)candidates.push({e,u,x,z,offset,distance});
   }
  }
  candidates.sort((a,b)=>a.distance-b.distance);
  for(const [index,{e,u,x,z,offset}] of candidates.slice(0,5).entries()){
   if(cars.some(car=>Math.hypot(car.x-x,car.z-z)<9))continue;
   const car=Object.assign(makeCar(index===2?1:0),{e,u,x,z,offset,speed:6,top:11,lane:0,yaw:Math.atan2(e.dx,-e.dz),wait:0});
   e.cars.add(car);
   cars.push(car);
  }
 }
 function spawn(px,pz,police=[],chaseZones=[],player=null,inCamera=null){
  if(Math.hypot(px-lastX,pz-lastZ)>90){
   lastX=px;lastZ=pz;seeds=[];
   for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)
    for(const e of tiles.get(key(Math.floor(px/200)+i,Math.floor(pz/200)+j))||[])
     if(e.r.len>40&&e.next.length)seeds.push(e);
  }
  const driving=player?.mode===1;
  const vel=Math.hypot(player?.vx||0,player?.vz||0);
  const speed=driving?(vel||Math.abs(player?.speed||0)):0;
  const forwardRange=driving?Math.max(160,Math.min(420,speed*3.2)):95;
  const fx=vel>2?player.vx/vel:Math.sin(player?.yaw||0);
  const fz=vel>2?player.vz/vel:-Math.cos(player?.yaw||0);
  for(let k=0;k<35&&cars.length<155&&seeds.length;k++){
   const e=seeds[Math.floor(random()*seeds.length)],u=random()*(e.r.len-24)+12;
   const offset=laneCenter(e.r,0);
   const x=e.x+e.dx*u-e.dz*offset,z=e.z+e.dz*u+e.dx*offset,dx=x-px,dz=z-pz,d=Math.hypot(dx,dz);
   if(d<76||d>655||e.cars.size)continue;
   if(d<forwardRange){
    if(inCamera?.(x,.9,z,4))continue;
    if(driving&&speed>15){
     const ahead=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);
     if(ahead>0&&side<14+ahead*.26)continue;
    }
   }
   if(chaseZones.length&&inPoliceChaseZone(x,z,0,chaseZones,16))continue;
   if(police.some(unit=>Math.abs((unit.y??0))<2.5&&Math.hypot(unit.x-x,unit.z-z)<8))continue;
   const car=Object.assign(makeCar(),{e,u,x,z,speed:9,top:9+random()*5,lane:0,yaw:Math.atan2(e.dx,-e.dz),wait:0,offset});
   e.cars.add(car);cars.push(car);
  }
 }
 return (dt,px,py,pz,t,player,draw,inCamera)=>{
  if(player?.fifthPreview&&!showcaseSeeded){
   showcaseSeeded=true;
   seedShowcase(px,pz);
  }
  const police=policeUnits(player),chaseZones=policeChaseZones(player,police);
  if(t>=nextSpawn){spawn(px,pz,police,chaseZones,player,inCamera);nextSpawn=t+.22}
  for(let i=cars.length-1;i>=0;i--){
   const c=cars[i],e=c.e,remaining=e.r.len-c.u,d2=(px-c.x)**2+(pz-c.z)**2;
   if(c.onPursuit||c.returnAt||d2>800**2||c.wait>3&&d2>190**2&&!inCamera?.(c.x,.9,c.z,3)){e.cars.delete(c);cars.splice(i,1);continue}
   if(c.jacking)continue;
   const multi=e.r.dir&&e.r.width>=8;
   const lane=laneCenter(e.r,0);
   const red=e.signal&&(Math.abs(e.dx)>Math.abs(e.dz))===(t%20<10);
   // Hold at the stop line even when a time step lands exactly on it.
   const stop=Math.min(7,e.r.len*.4);
   let gap=red&&remaining>=stop-.001?remaining-stop:Infinity;
   if(!e.next.length)gap=Math.min(gap,remaining-3);
   // Commit to an exit before entering the junction so a queue can hold
   // us at the line, even when the signal turns green. Avoid exits into a chase.
   const exitCongested=n=>chaseZones.length>0&&(
    !!inPoliceChaseZone(n.x+n.dx*Math.min(20,n.r.len),n.z+n.dz*Math.min(20,n.r.len),0,chaseZones)||
    !!inPoliceChaseZone(n.x+n.dx*Math.min(40,n.r.len),n.z+n.dz*Math.min(40,n.r.len),0,chaseZones)
   );
   if(c.exit&&remaining>=stop-.001&&e.next.length>1&&exitCongested(c.exit)){
    const clear=e.next.filter(n=>!exitCongested(n));
    if(clear.length)c.exit=clear[Math.floor(random()*clear.length)];
   }
   if(!c.exit&&remaining<30&&e.next.length){
    const clear=chaseZones.length?e.next.filter(n=>!exitCongested(n)):e.next;
    const pool=clear.length?clear:e.next;
    const straight=pool.find(n=>n.r.name===e.r.name);
    c.exit=straight&&random()<.72?straight:pool[Math.floor(random()*pool.length)];
   }
   const exit=remaining>=stop-.001?c.exit:null;
   let right=Infinity,left=Infinity,pass=false,pedestrianGap=Infinity;
   let behindStopped=null,rearRoom=Infinity,rightRearClear=true,leftRearClear=true;
   function avoid(x,z,clearance=5.8,speed=0,onFoot=false,stopped=false,latClear=2.3){
    if(stopped){
     const along=(x-c.x)*e.dx+(z-c.z)*e.dz,side=(z-c.z)*e.dx-(x-c.x)*e.dz;
     const lateral=side+c.offset+(c.drift||0);
     if(c.around&&Math.abs(lateral-c.around.offset)>=2.24&&along>-7&&along<16){
      c.passing=true;
      if(Math.abs(side)>=2.24)return;
     }
     if(along>0&&along<clearance+8&&Math.abs(side)<2.24)behindStopped=lateral;
    }
    function limitGap(distance){
     if(onFoot)pedestrianGap=Math.min(pedestrianGap,distance);
     else gap=Math.min(gap,distance);
    }
    if(exit){
     const ex=x-exit.x,ez=z-exit.z,u=ex*exit.dx+ez*exit.dz;
     if(u>=0&&u<clearance+4&&Math.abs(ex*exit.dz-ez*exit.dx)<Math.max(2.6,latClear)&&speed<2)
      limitGap(remaining-stop);
    }
    const dx=x-c.x,dz=z-c.z,along=dx*e.dx+dz*e.dz;
    if(along>=35||along<=-Math.max(clearance+1,5+(speed-c.speed)*1.45))return;
    const lateral=dz*e.dx-dx*e.dz;
    if(along<=0&&Math.abs(lateral)<Math.max(3,latClear+.5))rearRoom=Math.min(rearRoom,-along-clearance);
    if(along>0&&Math.abs(lateral)<latClear)limitGap(along-clearance);
    if(!multi)return;
    const across=lateral+c.offset+(c.drift||0);
    const rightLane=Math.abs(across-lane)<latClear,leftLane=Math.abs(across+lane)<latClear;
    if(along<=0){
     if(rightLane)rightRearClear=false;
     if(leftLane)leftRearClear=false;
     return;
    }
    if(rightLane){
     right=Math.min(right,along-clearance);
     if(along>0&&along-clearance<28&&speed<c.top-1)pass=true;
    }
    if(leftLane)left=Math.min(left,along-clearance);
   }
   c.passing=false;
   if(Math.abs(py)<2.5&&player?.mode!==2)avoid(px,pz,5.8,0,player?.mode===0,player?.mode===1&&Math.abs(player.speed||0)<1);
   const truck=player?.towTruck,parked=player?.parkedVehicle;
   const towAlong=truck?(truck.x-c.x)*e.dx+(truck.z-c.z)*e.dz:0;
   const towAcross=truck?(truck.z-e.z)*e.dx-(truck.x-e.x)*e.dz:Infinity;
   const towHeading=player?.towHeading;
   const clearTowLane=multi&&truck&&Math.abs(truck.y??0)<2.5&&towAlong<3&&towAlong>-42&&
    Math.abs(towAcross-lane)<2.2&&Number.isFinite(towHeading)&&Math.sin(towHeading)*e.dx-Math.cos(towHeading)*e.dz>.8;
   if(truck&&Math.abs(truck.y??0)<2.5)avoid(truck.x,truck.z,8);
   if(parked&&Math.abs(parked.y??0)<2.5)avoid(parked.x,parked.z,5.8,0,false,true);
   if(d2<250**2)for(const w of player?.wrecks||[])if(Math.abs(w.y)<2)avoid(w.x,w.z,5.8,0,false,true);
   function yieldTo(unit){
    if(!unit||Math.abs(unit.y??0)>2.5||Math.hypot(unit.x-c.x,unit.z-c.z)>=35)return;
    const {along:clearance,lat}=policeBoxClearance(unit,e.dx,e.dz);
    avoid(unit.x,unit.z,clearance,0,false,false,lat);
    const ahead=(unit.x-c.x)*e.dx+(unit.z-c.z)*e.dz;
    const lateral=(unit.z-c.z)*e.dx-(unit.x-c.x)*e.dz;
    if(ahead>-.8&&ahead<=0&&Math.abs(lateral)<lat)gap=0;
    else if(ahead<0)gap=Math.min(gap,4);
   }
   yieldTo(player?.ambulance);
   for(const unit of police)yieldTo(unit);
   const chase=chaseZones.length?approachingPoliceChase(c.x,c.z,0,e.dx,e.dz,chaseZones,18):{hold:Infinity,inside:false};
   c.chaseHold=chase.hold>=-2&&chase.hold<=2;
   if(chase.hold>=-2&&chase.hold<18)gap=Math.min(gap,Math.max(0,chase.hold));
   for(const a of e.cars)if(a!==c)avoid(a.x,a.z,5.8,a.speed,false,a.disabled||a.driverLeft||a.damageParts?.flat);
   if(c.around&&e.opposite)for(const a of e.opposite.cars)avoid(a.x,a.z,6);
   if(c.exit)for(const a of c.exit.cars)avoid(a.x,a.z,5.8,a.speed,false,a.disabled||a.driverLeft||a.damageParts?.flat);
   // Keep the passing lane until the rear bumper has cleared the hazard.
   if(!c.damageParts?.flat&&!c.disabled&&!c.driverLeft){
    if(!multi)c.lane=0;
    else if(c.lane&&!clearTowLane&&right>12&&rightRearClear&&(!pass||left<12))c.lane=0;
    else if(!c.lane&&remaining>18&&left>12&&leftRearClear&&(clearTowLane||pass&&left>right+6))c.lane=1;
   }
   // The two lanes converge at the junction. Let the vehicle in front clear.
   if(multi&&remaining<22)for(const a of e.cars){
    if(a!==c&&(a.u>c.u||a.u===c.u&&c.lane>a.lane))gap=Math.min(gap,a.u-c.u-5.8);
   }
   if(c.towYield&&(!truck||Math.hypot(c.x-truck.x,c.z-truck.z)>18))c.towYield=null;
   // Stuck behind a stopped car on a green light: pull out and pass it.
   c.held=behindStopped!==null&&!red&&c.speed<1&&!c.disabled&&!c.damageParts?.flat?(c.held||0)+dt:0;
   if(!multi&&c.held>2.5&&!c.around&&remaining>stop+5){
    const bound=e.r.width/2-1.1,preferred=behindStopped+(behindStopped<-.5?3.2:-3.2);
    for(const candidate of [preferred,2*behindStopped-preferred]){
     const offset=clamp(candidate,-bound,bound);
     if(Math.abs(offset-behindStopped)<2.4)continue;
     const occupied=[...e.cars,...(e.opposite?.cars||[])].some(a=>{
      const ahead=(a.x-c.x)*e.dx+(a.z-c.z)*e.dz;
      const side=(a.z-e.z)*e.dx-(a.x-e.x)*e.dz;
      return a!==c&&ahead>-8&&ahead<(a.e===e?22:40)&&Math.abs(side-offset)<2.7;
     });
     if(!occupied){c.around={offset};break}
    }
    c.held=0;
   }
   else if(c.around&&!c.passing)c.around=null;
   if(c.alert?.until<=t)c.alert=null;
   const straight=c.exit&&c.exit.dx*e.dx+c.exit.dz*e.dz>.99;
   const laneOffset=laneCenter(e.r,c.lane)*Math.min(1,straight?1:remaining/9,c.straightEntry?1:c.u/9);
   const dodge=clamp(laneOffset+(c.alert?.offset||0),-e.r.width/2+1.1,e.r.width/2-1.1);
   const offset=c.towYield?.offset??c.around?.offset??dodge;
   const flat=c.damageParts?.flat;
   if(flat)vehicleDamage.step(c,dt,c.speed,player?.weather==='Rain');
   // Brake for pedestrians, but let a fast car carry momentum into foot contact.
   const brakingGap=Math.min(gap,pedestrianGap);
   const steering=Math.abs(offset-c.offset)>.12;
   const yielding=c.towYield||c.alert?.speed===0;
   const canDrive=!flat&&!c.disabled&&!c.driverLeft&&!c.pullOver;
   const chaseCap=chase.inside?6:Infinity;
   const target=!canDrive?0:Math.min(chaseCap,yielding?(steering?2:0):c.alert?.speed??Infinity,c.around?5:c.top,Math.sqrt(9*Math.max(0,brakingGap)),remaining<10?8:Infinity);
   c.speed+=clamp(target-c.speed,-dt*(flat?c.damageParts.drag:10),dt*3.4);
   if(c.speed<=pedestrianYieldSpeed)gap=brakingGap;
   let travel=Math.min(dt*c.speed,Math.max(0,gap));
   // A stopped driver can back up to steer around a blockage before the stop line.
   const backingRoom=3;
   const clearOfSignal=!red||remaining>stop+backingRoom;
   c.backingOut=steering&&behindStopped!==null&&(c.around||multi&&c.lane)&&
    clearOfSignal&&canDrive&&!yielding&&pedestrianGap>0&&rearRoom>0&&(c.backingOut?gap<backingRoom:gap<.02);
   if(c.backingOut){
    travel=-Math.min(dt*1.8,c.u,rearRoom);
    c.speed=0;
   }
   const shift=trafficSteer(c.offset,offset,dt,travel);
   c.offset+=shift;
   c.u+=travel;
   c.wait=!e.next.length&&remaining<3.1?c.wait+dt:0;
   if(c.u>=e.r.len&&e.next.length){
    const next=c.exit||e.next[0];c.exit=null;
    c.straightEntry=next.dx*e.dx+next.dz*e.dz>.99;
    e.cars.delete(c);next.cars.add(c);c.e=next;c.u-=e.r.len;
   }
   const steer=travel===0?0:Math.atan2(shift*Math.sign(travel),Math.abs(travel));
   c.vx=dt>0?(e.dx*travel-e.dz*shift)/dt:0;
   c.vz=dt>0?(e.dz*travel+e.dx*shift)/dt:0;
   const a=c.e,angle=Math.atan2(a.dx,-a.dz)+steer-c.yaw;
   c.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*7));
   const lateral=c.offset+(c.drift||0);
   c.x=a.x+a.dx*c.u-a.dz*lateral;c.z=a.z+a.dz*c.u+a.dx*lateral;
   if(dt>0&&typeof trafficJammed==='function'&&trafficJammed(c,c.x,c.z,t,!inCamera||inCamera(c.x,.9,c.z,3))){
    a.cars.delete(c);cars.splice(i,1);continue;
   }
   if(d2>620**2&&!inCamera?.(c.x,.9,c.z,3))continue;
   draw(c,d2);
  }
 };
}
