'use strict';
// Fares: pick people up at the curb and get them across town before they give up. Streaks raise the tip.
function faresSystem(api){
 const {p,city,scene,doors}=api;
 const pick=list=>list[Math.floor(Math.random()*list.length)];
 const dist=a=>Math.hypot(p.x-a.x,p.z-a.z);
 const riders=[
  {name:'LATE BANKER',on:'Meeting started five minutes ago. Drive.',hit:'Watch it! This suit costs more than the car.',done:'Made it. Keep the change.'},
  {name:'NERVOUS TOURIST',on:'Is this the scenic route? Please say no.',hit:'Oh my god, we are going to die!',done:'Five stars. I think. My hands are shaking.'},
  {name:'NIGHT NURSE',on:'Double shift. Fast, but in one piece.',hit:'Hey! I do not want to end up at my own hospital.',done:'Smooth enough. Thank you.'},
  {name:'GUY WITH A BAG',on:'Do not ask what is in the bag.',hit:'Careful with the bag!',done:'You never saw me.'},
  {name:'DEZ\u2019S COUSIN',on:'Dez says you drive like a maniac. Prove it.',hit:'Okay, maybe less maniac.',done:'Dez was right about you.'}
 ];
 let job=null,model=null,beam=null,streak=0,leaver=null,leaveFor=0;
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
 function drop(){if(model){scene.remove(model);model=null}}
 function offer(){
  drop();
  for(let i=0;i<30;i++){
   const a=Math.random()*Math.PI*2,r=90+Math.random()*130,at=api.road(p.x+Math.sin(a)*r,p.z-Math.cos(a)*r,p.yaw),d=dist(at);
   if(d<60||d>320)continue;
   job={phase:'pickup',at:{x:at.x,y:at.y,z:at.z,yaw:at.yaw,name:'Fare waiting'},who:pick(riders)};
   model=stand(job.at);mark(job.at,0xffd23f);return true;
  }
  job=null;api.say('Nobody is calling for a ride here \u00B7 Move closer to the middle of town');return false;
 }
 function board(){
  const near=doors.filter(a=>a.name&&dist(a)>350&&dist(a)<1500);
  const door=near.length?pick(near):doors.filter(a=>a.name&&dist(a)>350).sort((a,b)=>dist(a)-dist(b))[0];
  if(!door){cancel();return api.say('No destinations on this map')}
  const road=api.road(door.x,door.z,p.yaw),blocks=Math.abs(road.x-p.x)+Math.abs(road.z-p.z);
  drop();
  job={phase:'ride',who:job.who,at:{x:road.x,y:road.y,z:road.z,name:door.name},left:25+blocks/11,fare:Math.round((120+blocks*1.1)/5)*5,damage:p.damage||0,seen:p.damage||0};
  mark(job.at,0x63ebbf);api.radio(job.who.name,job.who.on);
 }
 function arrive(){
  const hurt=Math.min(1,Math.max(0,(p.damage||0)-job.damage)*4),tip=Math.round(job.fare*(.2+Math.min(1,job.left/30)*.3)*(1-hurt)/5)*5;
  streak++;
  const bonus=streak%3===0?500*streak/3:0,total=job.fare+tip+bonus,who=job.who,at=job.at;
  api.radio(who.name,who.done);api.paid(total,'Fare to '+at.name+(bonus?' \u00B7 '+streak+' in a row':''));
  leaver=stand({...at,yaw:p.yaw});leaveFor=4;
  job={phase:'wait',wait:4};beam.visible=false;api.clearGPS();
 }
 function cancel(keepGPS){
  if(!job&&!model)return;
  drop();if(leaver){scene.remove(leaver);leaver=null}
  if(beam)beam.visible=false;
  // Another job may already have set the GPS; leave it alone then.
  job=null;streak=0;if(!keepGPS)api.clearGPS();
 }
 // Returns the objective card's [title, text] while on duty.
 function tick(dt){
  if(leaver&&(leaveFor-=dt)<=0){scene.remove(leaver);leaver=null}
  if(!job)return null;
  if(!p.health){cancel();return null}
  const run=streak?' \u00B7 '+streak+' in a row':'';
  if(job.phase==='wait'){
   if((job.wait-=dt)>0||p.wanted)return ['FARES'+run,p.wanted?'Lose the police before anyone will get in.':'Next call coming in.'];
   if(!offer())return null;
  }
  if(p.wanted){
   if(job.phase==='ride')api.radio(job.who.name,'Cops? Nope. Let me out!');
   drop();beam.visible=false;api.clearGPS();streak=0;job={phase:'wait',wait:2};
   return ['FARES','Lose the police before anyone will get in.'];
  }
  const d=dist(job.at),stopped=p.mode===1&&!p.ride&&!p.crashed&&Math.abs(p.speed)<2.5;
  if(job.phase==='pickup'){
   model.rotation.y=Math.atan2(p.x-model.position.x,p.z-model.position.z)+Math.PI;
   // The distance above was to the pickup, so leave the ride itself for the next frame.
   if(stopped&&d<12){board();return job?['FARE',job.at.name]:null}
   return ['FARES'+run,p.mode!==1?'Get in a car to pick up your fare.':d<25?'Stop beside them to let them in.':job.who.name+' is waiting \u00B7 '+Math.round(d)+' m'];
  }
  job.left-=dt;
  if((p.damage||0)>job.seen+.02){job.seen=p.damage;api.radio(job.who.name,job.who.hit)}
  if(job.left<=0){
   api.radio(job.who.name,'Forget it. I will walk.');streak=0;beam.visible=false;api.clearGPS();job={phase:'wait',wait:5};
   return ['FARES','You lost that one.'];
  }
  if(stopped&&d<14){arrive();return ['FARES \u00B7 '+streak+' in a row','Next call coming in.']}
  return ['FARE \u00B7 '+Math.ceil(job.left)+'s \u00B7 '+api.money(job.fare)+' + tip',p.mode!==1?'Your passenger is waiting. Get back in.':job.at.name+' \u00B7 '+Math.round(d)+' m. Stop there. Dents cost you the tip.'];
 }
 return {start(){cancel();return offer()},cancel,tick,get active(){return !!job},get spot(){return job?.at},get state(){return job}};
}
