'use strict';
const fareDialogue=[
 ["LATE BANKER", "Black car? Great. Hang on, that’s my briefcase.", "They started without me. Let’s move.", "If my phone rings, I’m in the elevator.", "Brake! That coffee was full!", "Right here. Keep it. I’ve got a room upstairs.", "Forget the drop-off. I can make better time on foot.", "That’s a fresh dent. How are the brakes?", "I’m late enough already. I’ll call another car.", "Pull over! Right here. I’m out."],
 ["NERVOUS TOURIST", "Hi! Is this mine? I just waved at a bus.", "Thanks. I got lost coming out of the subway. Twice.", "Wait, is that the bridge from all the postcards?", "Whoa! Could we take the next turn a little slower?", "There it is! I recognize the awning. Thank you!", "I think I’ll get out here. I can see it on the map.", "Oh. Is that door supposed to close all the way?", "Sorry, I think I’ll wait for another car.", "Please pull over! I need to get out."],
 ["NIGHT NURSE", "That’s me. One second, my badge is caught.", "Double shift. If I fall asleep, you can just say hospital.", "I just drank coffee out of a specimen cup. Clean one.", "Easy! I’m due on the ward. I’d like to walk in.", "Made handover. You just saved me a phone call.", "I’ll walk from here. I could use the air.", "That’s had a rough shift, too. Take it easy, yeah?", "I’m on call. I’ll get a car that can make it.", "Find me a curb, please. I’m getting out."],
 ["GUY WITH A BAG", "Yeah. Me, with the bag. Hold up.", "I’ll keep this on my lap. No trunk.", "Can you roll that window up? All the way.", "Hey! There’s glass in here!", "By the shutter. I’ve got the bag.", "Let me out here. I’ll carry it the rest.", "That door still latches, right?", "No. This thing rattles standing still. I’ll walk.", "Curb. Now. The bag comes with me."],
 ["DEZ’S COUSIN", "Over here! Dez said I’d know the car.", "Dez gave me your number. Said he owes you one.", "He told the last cabbie the same thing, by the way.", "Okay! Okay. I see why Dez trusts your brakes.", "Look at that. I might actually beat Dez here.", "I’m hopping out. Tell Dez he can meet me halfway.", "Dez said you had a car. He didn’t say it had a story.", "No chance. Dez can come get me himself.", "Pull over! I’m calling Dez from the sidewalk."]
];
function fareLine(play,rider,event){
 const [name,...lines]=fareDialogue[rider];
 play(name,lines[event],rider+'-'+event);
}
function fareVehicleDamage(p){
 return Math.min(1,(p.damage||0)+(p.flatTires?.12:0));
}
function fareRefusesCar(p,rider){
 const tolerance=[.58,.38,.53,.82,.72][rider];
 return p.disabled||fareVehicleDamage(p)>=tolerance;
}
function fareCarWrecked(p){
 return p.crashed||p.disabled||(p.damage||0)>=.88;
}
function fareExitCurb(city,car){
 const curb=car.localToWorld(new T.Vector3(3.2,0,.2));
 curb.y=city.ground(curb.x,curb.z,car.position.y);
 if(city.obstacle(curb.x,curb.z,.35)>curb.y+.45){
  curb.copy(car.localToWorld(new T.Vector3(-3.2,0,.2)));
  curb.y=city.ground(curb.x,curb.z,car.position.y);
 }
 return curb;
}
function fareRefusalPath(city,start,car){
 const end=car.localToWorld(new T.Vector3(0,0,3.5)).sub(car.position).add(start);
 end.y=city.ground(end.x,end.z,start.y);
 if(city.obstacle(end.x,end.z,.35)>end.y+.45){
  end.addScaledVector(start.clone().sub(end),2);
  end.y=city.ground(end.x,end.z,start.y);
 }
 return end;
}
function fareWalkAway(rider,start,end,k,time,dt){
 rider.position.lerpVectors(start,end,k);
 rider.rotation.y=Math.atan2(start.x-end.x,start.z-end.z);
 rider.userData.update(time,dt,1.65);
}
function fareRideDialogue(initialDamage,speak){
 let seen=initialDamage,complaintWait=0,chatWait=12;
 return (dt,damage)=>{
  chatWait-=dt;
  complaintWait-=dt;
  seen=Math.min(seen,damage);
  if(damage-seen>=.018&&complaintWait<=0){
   seen=damage;complaintWait=5;chatWait=16;
   speak(3);
  }else if(chatWait<=0){
   chatWait=22;
   speak(2);
  }
 };
}
function seatFarePassenger(rider,car,time,dt){
 if(rider.parent!==car.fareSeat){
  car.fareSeat.add(rider);
  rider.position.set(0,0,0);
  rider.rotation.set(0,0,0);
  rider.scale.setScalar(1);
 }
 rider.visible=true;
 car.userData.fareGlass(true);
 rider.userData.update(time,dt,0);
 rider.userData.seatPose(1,1,0);
 rider.getObjectByName('Foot shadow').visible=false;
}
function unseatFarePassenger(rider,car,parent){
 if(rider.parent!==car.fareSeat)return;
 rider.removeFromParent();
 parent?.add(rider);
 car.userData.fareGlass(false);
}
// Keep the walking model through the approach, door swing, and seated pose.
function farePassengerPose(rider,car,curb,progress,time,dt,leaving=false){
 const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
 const k=leaving?1-progress:progress;
 const side=car.worldToLocal(curb.clone()).x<0?-1:1;
 const door=car.localToWorld(new T.Vector3(side*1.54,0,-.26));
 const seat=car.fareSeat.getWorldPosition(new T.Vector3());
 const sit=smooth(k,.60,.88);
 rider.position.copy(curb).lerp(door,smooth(k,0,.62)).lerp(seat,sit);
 const heading=Math.atan2(curb.x-door.x,curb.z-door.z)+(leaving?Math.PI:0);
 rider.rotation.set(0,heading+Math.atan2(Math.sin(car.rotation.y-heading),Math.cos(car.rotation.y-heading))*sit,0);
 rider.scale.setScalar(T.MathUtils.lerp(1,car.fareSeat.scale.x,sit));
 rider.userData.update(time,dt,k>.01&&k<.60?2.1:0);
 rider.userData.seatPose(sit,side,Math.sin(Math.PI*smooth(k,.45,.89)));
 car.userData.fareGlass(sit>.35);
 car.userData.door?.(side,1.12*smooth(k,.37,.58)*(1-smooth(k,.88,1)));
}
// Fares: pick people up at the curb and get them across town before they give up. Streaks raise the tip.
function faresSystem(api){
 const {p,city,scene,doors}=api;
 const pick=list=>list[Math.floor(Math.random()*list.length)];
 const dist=a=>Math.hypot(p.x-a.x,p.z-a.z);
 let job=null,model=null,beam=null,streak=0,time=0,car=null;
 const speak=event=>fareLine(api.radio,job.rider,event);
 const who=()=>fareDialogue[job.rider][0];
 function clearCar(){
  car?.userData.door?.(1,0);car?.userData.fareGlass(false);car=null;p.fareBoarding=null;
 }
 function mark(at,color){
  if(!beam){
   beam=new T.Mesh(new T.CylinderGeometry(3,3,34,20,1,true),new T.MeshBasicMaterial({color,transparent:true,opacity:.3,side:T.DoubleSide,depthWrite:false,fog:false}));
   scene.add(beam);
  }
  beam.material.color.set(color);beam.position.set(at.x,at.y+17,at.z);beam.visible=true;api.mark(at);
 }
 function curb(at){const yaw=at.yaw??0,x=at.x+Math.cos(yaw)*5.5,z=at.z+Math.sin(yaw)*5.5;return {x,z,y:city.ground(x,z,at.y)}}
 function stand(at){
  const m=createWalker(Math.floor(Math.random()*5),Math.floor(Math.random()*3)),spot=curb(at);
  m.position.set(spot.x,spot.y,spot.z);scene.add(m);return m;
 }
 function drop(){
  if(!model)return;
  if(car)unseatFarePassenger(model,car);
  model.removeFromParent();model=null;
 }
 function offer(){
  drop();
  for(let i=0;i<30;i++){
   const a=Math.random()*Math.PI*2,r=90+Math.random()*130,at=api.road(p.x+Math.sin(a)*r,p.z-Math.cos(a)*r,p.yaw),d=dist(at);
   if(d<60||d>320)continue;
   job={phase:'pickup',at:{x:at.x,y:at.y,z:at.z,yaw:at.yaw,name:'Fare waiting'},rider:Math.floor(Math.random()*fareDialogue.length)};
   model=stand(job.at);mark(job.at,0xffd23f);return true;
  }
  job=null;api.say('Nobody is calling for a ride here \u00B7 Move closer to the middle of town');return false;
 }
 function board(){
  const near=doors.filter(a=>a.name&&dist(a)>350&&dist(a)<1500);
  const door=near.length?pick(near):doors.filter(a=>a.name&&dist(a)>350).sort((a,b)=>dist(a)-dist(b))[0];
  if(!door){cancel();return api.say('No destinations on this map')}
  const road=api.road(door.x,door.z,p.yaw),blocks=Math.abs(road.x-p.x)+Math.abs(road.z-p.z);
  car.userData.door(1,0);p.fareBoarding=null;
  seatFarePassenger(model,car,time,0);
  const damage=fareVehicleDamage(p),commented=job.commented;
  job={phase:'ride',rider:job.rider,at:{x:road.x,y:road.y,z:road.z,name:door.name},left:25+blocks/11,
   fare:Math.round((120+blocks*1.1)/5)*5,damage,peakDamage:damage,talk:fareRideDialogue(damage,speak)};
  mark(job.at,0x63ebbf);if(!commented)speak(1);
 }
 function arrive(){
  const hurt=Math.min(1,job.damage+Math.max(0,job.peakDamage-job.damage)*4);
  const tip=Math.round(job.fare*(.2+Math.min(1,job.left/30)*.3)*(1-hurt)/5)*5;
  streak++;
  const bonus=streak%3===0?500*streak/3:0,total=job.fare+tip+bonus;
  api.paid(total,'Fare to '+job.at.name+(bonus?' · '+streak+' in a row':''));
  drop();clearCar();job={phase:'wait',wait:4};beam.visible=false;api.clearGPS();
 }
 function cancel(keepGPS){
  if(!job&&!model)return;
  drop();clearCar();
  if(beam)beam.visible=false;
  job=null;streak=0;if(!keepGPS)api.clearGPS();
 }
 function walkOut(event,failed){
  unseatFarePassenger(model,car,scene);
  if(event!==null)speak(event);
  job.phase='exit';job.elapsed=0;job.failed=failed;
  job.curb=fareExitCurb(city,car);model.visible=true;
 }
 function lose(){
  drop();clearCar();beam.visible=false;api.clearGPS();streak=0;job={phase:'wait',wait:5};
 }
 // Returns the objective card's [title, text] while on duty.
 function tick(dt){
  time+=dt;
  if(!job)return null;
  if(!p.health||p.crashed&&(p.waterImpact||!['ride','exit'].includes(job.phase))){cancel();return null}
  if(job.phase==='refused'){
   job.elapsed+=dt;
   fareWalkAway(model,job.curb,job.away,Math.min(1,job.elapsed/2.2),time,dt);
   if(job.elapsed>=2.2)lose();
   return ['FARES','Passenger refused the ride · Repair your car before the next pickup.'];
  }
  const run=streak?' · '+streak+' in a row':'';
  if(job.phase==='wait'){
   if((job.wait-=dt)>0||p.wanted)return ['FARES'+run,p.wanted?'Lose the police before anyone will get in.':'Next call coming in.'];
   if(!offer())return null;
  }
  const d=dist(job.at);
  const stopped=p.mode===1&&!p.ride&&!p.changingSeat&&!garageCars[p.carStyle||0].bike&&Math.abs(p.speed)<1.35;
  if(job.phase==='ride'&&api.models[1]!==car){lose();return ['FARES','You switched cars and lost the fare.']}
  if(job.phase==='ride'&&p.mode===1&&fareCarWrecked(p)&&!job.wrecked){
   job.wrecked=true;speak(8);beam.visible=false;api.clearGPS();
  }
  if(p.wanted&&job.phase!=='exit'&&!job.wrecked){
   if(job.phase==='ride'&&stopped)walkOut(5,true);
   else if(job.phase!=='ride'){lose();return ['FARES','Lose the police before picking up a passenger.']}
   else job.left=0;
  }
  if(job.phase==='pickup'){
   model.rotation.y=Math.atan2(model.position.x-p.x,model.position.z-p.z);
   model.userData.update(time,dt,0);
   if(stopped&&d<12&&Math.abs(p.y-job.at.y)<1.8){
    car=api.models[1];job.elapsed=0;job.curb=model.position.clone();
    if(fareRefusesCar(p,job.rider)){
     job.phase='refused';job.away=fareRefusalPath(city,job.curb,car);
     speak(7);beam.visible=false;api.clearGPS();
     return ['FARES','Passenger refused the ride · Car too damaged.'];
    }
    job.phase='board';
    job.duration=Math.max(2.8,1+job.curb.distanceTo(car.position)/2.3);
    job.commented=fareVehicleDamage(p)>=.08;
    p.fareBoarding=job.curb;speak(job.commented?6:0);
   }
   return ['FARES'+run,p.mode!==1||garageCars[p.carStyle||0].bike?'Get in a car to pick up your fare.':d<25?'Stop beside them to let them in.':who()+' is waiting · '+Math.round(d)+' m'];
  }
  if(job.phase==='board'||job.phase==='exit'){
   const leaving=job.phase==='exit';
   if((!stopped&&!(leaving&&job.wrecked&&p.mode===0&&!p.changingSeat))||car!==api.models[1]){
    if(leaving){
     if(job.wrecked&&car===api.models[1]){
      job.phase='ride';car.userData.door(1,0);p.fareBoarding=null;
      seatFarePassenger(model,car,time,dt);
      return ['FARE CANCELLED','Pull over to let the passenger out.'];
     }
     lose();return null;
    }
    clearCar();model.position.copy(job.curb);model.scale.setScalar(1);job.phase='pickup';
    return ['FARES','Stop to let the passenger in.'];
   }
   p.fareBoarding=job.curb;
   const duration=leaving?2.3:job.duration;
   const progress=Math.min(1,(job.elapsed+=dt)/duration);
   farePassengerPose(model,car,job.curb,progress,time,dt,leaving);
   if(progress===1){if(!leaving)board();else if(job.failed)lose();else arrive()}
   return [leaving&&job?.wrecked?'FARE CANCELLED':'FARES',leaving?'Passenger getting out':'Passenger getting in'];
  }
  if(job.wrecked){
   const canExit=stopped||p.mode===0&&!p.changingSeat;
   if(canExit)walkOut(null,true);
   return ['FARE CANCELLED',canExit?'Passenger getting out.':'Pull over to let the passenger out.'];
  }
  seatFarePassenger(model,car,time,dt);
  job.left=Math.max(0,job.left-dt);
  const damage=fareVehicleDamage(p);
  if(p.mode===1)job.peakDamage=Math.max(job.peakDamage,damage);
  if(!job.left){
   if(stopped)walkOut(5,true);
   else if(p.mode!==1){speak(5);lose();return ['FARES','You lost that fare.']}
   return ['FARES','The passenger wants out. Pull over.'];
  }
  if(stopped&&d<14&&Math.abs(p.y-job.at.y)<1.8){walkOut(4,false);return ['FARES','Passenger getting out']}
  if(p.mode===1)job.talk(dt,damage);
  return ['FARE · '+Math.ceil(job.left)+'s · '+api.money(job.fare)+' + tip',p.mode!==1?'Your passenger is waiting. Get back in.':job.at.name+' · '+Math.round(d)+' m. Stop there. Dents cost you the tip.'];
 }

 return {start(){cancel();return offer()},cancel,tick,get active(){return !!job},get spot(){return job?.at},get state(){return job}};
}
