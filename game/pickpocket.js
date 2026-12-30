'use strict';
const pickpocketLines={
 intro:'Try it on me. Press once to start, then again when the moving ring reaches the marked band.',
 retry:'Again. Watch the band.',
 next:'Clean. One more, a little quicker.',
 pass:'You got it. Try it on the street with your weapon holstered.',
 hit:'Hey! Get off me!',
 flee:'Back off! Get away from me!',
 call:'Hello? Police? Somebody just went for my wallet.'
};

function pickpocketSystem({p,world,life,city,scene,doors,pursuit,hurt,sound,notify,available}){
 const cafe=doors.find(a=>a.name===(city.real?'Lexington Coffee':'Village Coffee'))||
  doors.find(a=>a.kind==='Café')||doors[0];
 const meet=cafe&&[2.5,-2.5,0].map(offset=>{
  const x=cafe.x+cafe.v*offset,z=cafe.z-cafe.u*offset;
  return {name:'Meet Vince · '+cafe.name,x,z,y:city.ground(x,z,cafe.y),meetVince:true};
 }).find(a=>city.onLand(a.x,a.z)&&Math.abs(a.y-cafe.y)<.35&&city.obstacle(a.x,a.z,.75)<a.y+.2);
 let vince,leaveAt=0,completedProfile;
 const panel=document.createElement('section');
 panel.id='pickpocket';panel.hidden=true;
 panel.innerHTML='<strong></strong><svg viewBox="0 0 144 144" aria-hidden="true"><circle class="pocketBand" cx="72" cy="72" r="37"/><circle class="pocketRing" cx="72" cy="72" r="63"/></svg><button type="button"></button>';
 document.body.append(panel);
 const [title,graphic,button]=panel.children;
 const ring=graphic.lastElementChild;
 const spent=new WeakSet();
 const reachRange=1.9, suspicionLimit=1;
 let attempt=null;
 let time=0;
 let reach=0;

 const ready=()=>available()&&p.mode===0&&p.grounded&&p.health&&!p.paused&&!p.mapOpen&&
  !p.knockdown&&!p.restrained&&!p.ride&&!p.crashed&&!p.chute&&!world.busy&&!world.onHeist&&!world.job&&!world.data.gear;
 const pending=()=>Number.isInteger(world.data.lightFingers)&&world.data.lightFingers<2;
 const training=()=>pending()&&world.data.metVince;
 const nearVince=range=>meet&&within(meet,range);
 const eligible=a=>a.ped&&!a.ped.impact&&(!a.ped.panic||a.ped.panic.bump&&!a.ped.panic.strong)&&
  !a.ped.guard&&!a.ped.gang&&!a.ped.driver&&!spent.has(a.ped);
 function within(a,range){
  if(Math.abs(a.y-p.y)>.8||Math.hypot(a.x-p.x,a.z-p.z)>range)return false;
  return city.obstacle((a.x+p.x)/2,(a.z+p.z)/2,.1)<Math.max(a.y,p.y)+.55;
 }
 function nearby(){
  let best=null,range=1.65;
  for(const a of life.footTargets){
   if(!eligible(a)||!within(a,range))continue;
   best=a;range=Math.hypot(a.x-p.x,a.z-p.z);
  }
  return best;
 }
 function say(id,who='VINCE'){
  world.pickpocketDialogue(who,pickpocketLines[id],id);
 }
 function accept(){
  if(!meet){notify('Vince’s meetup is unavailable here.');return}
  if(world.data.lightFingers===2)return;
  world.data.lightFingers??=0;
  world.save();
  world.mark(meet);
  notify('Meet Vince outside '+cafe.name);
 }
 function meetVince(){
  if(!pending()||training()||!ready()||!nearVince(2.15))return;
  world.data.lightFingers=0;
  world.data.metVince=true;
  world.save();
  if(p.destination===meet)world.clearGPS();
  say('intro');
 }
 function interaction(includePractice){
  if(!pending()||!ready())return null;
  if(training()){
   if(includePractice&&!attempt&&nearVince(1.9))return ['Practice on Vince',key,controls.name('KeyR')];
  }else if(nearVince(2.15))return ['Talk to Vince',meetVince,controls.name('KeyE')];
  return null;
 }
 function close(){
  attempt=null;reach=0;panel.hidden=true;
 }
 function target(){
  if(!attempt?.ped)return null;
  return life.footTargets.find(a=>a.ped===attempt.ped);
 }
 function suspicious(a){
  spent.add(a.ped);
  const dx=a.x-p.x,dz=a.z-p.z,distance=Math.hypot(dx,dz)||1;
  a.ped.panic={x:a.x,z:a.z,start:time,until:time+2.5,fromX:p.x,fromZ:p.z,
   flinch:true,walkAway:true,fx:dx/distance,fz:dz/distance};
  notify('They felt something and moved away');
  close();
 }
 function key(){
  if(!ready()){close();return false}
  if(attempt){
   const current=attempt,a=target();
   if(current.elapsed<.3||!current.practice&&a&&eligible(a)&&!within(a,reachRange))return true;
   const r=radius(current);
   close();
   if(current.data!==world.data||(current.practice?!nearVince(2.45):!a||!eligible(a)))return true;
   if(current.practice){
    if(Math.abs(r-37)>current.window){say('retry');return true}
    world.data.lightFingers++;
    world.save();
    say(training()?'next':'pass');
    if(!training()){
     leaveAt=time+4;
     completedProfile=world.data;
     notify('Light Fingers complete · Pickpocketing unlocked');
    }
    return true;
   }
   spent.add(a.ped);
   if(Math.abs(r-37)<=current.window){
    world.pickpocketCash(12+Math.floor(Math.random()*49));
    sound.react('passed');
    return true;
   }
   const roll=Math.random();
   const outcome=roll<.33?'hit':roll<.67||!p.police?'flee':'call';
   const distance=Math.hypot(p.x-a.x,p.z-a.z)||1;
   a.ped.panic={x:a.x,z:a.z,start:time,until:time+4,fromX:p.x,fromZ:p.z,
    run:outcome==='flee',walkAway:outcome==='call',strike:outcome==='hit',
    fx:(p.x-a.x)/distance,fz:(p.z-a.z)/distance};
   say(outcome,'PEDESTRIAN');
   if(outcome==='hit'){hurt(12,a);sound.hit(.35)}
   if(outcome==='call')pursuit.reportPickpocket(a.ped);
   return true;
  }
  if(pending()&&!training()&&nearVince(2.15)){
   notify('Talk to Vince · '+controls.name('KeyE'));
   return true;
  }
  const practice=training()&&nearVince(1.9);
  const a=!practice&&world.data.lightFingers===2?nearby():null;
  if(!practice&&!a)return false;
  if(practice&&p.destination===meet)world.clearGPS();
  const first=practice&&world.data.lightFingers===0;
  attempt={practice,ped:a?.ped,data:world.data,elapsed:0,suspicion:0,duration:first?2.5:practice?1.85:2.2,
   window:first?8:practice?6.5:5};
  panel.classList.remove('inBand','outOfReach');
  ring.setAttribute('r',63);
  graphic.firstElementChild.setAttribute('stroke-width',2*attempt.window);
  title.textContent=practice?'Practice on Vince · '+(world.data.lightFingers+1)+'/2':'Pickpocket';
  button.textContent='Press when the ring hits the band · '+controls.name('KeyR');
  panel.hidden=false;
  return true;
 }
 function radius(a){return Math.max(13,63-50*a.elapsed/a.duration)}
 function tick(t,dt,avatar){
  time=t;
  const show=meet&&(pending()||completedProfile===world.data&&time<leaveAt)&&Math.hypot(p.x-meet.x,p.z-meet.z)<110;
  if(show&&!vince){
   vince=createWalker(3,0,true);
   vince.name='Vince';vince.position.set(meet.x,meet.y,meet.z);scene.add(vince);
  }
  if(vince){
   vince.visible=!!show&&!world.room;
   if(vince.visible){
    const facing=Math.atan2(p.x-meet.x,meet.z-p.z);
    vince.rotation.y=-facing+(training()&&nearVince(3)?Math.PI:0);
    vince.userData.update(t,dt);
   }
  }
  if(!attempt)return;
  const subject=attempt.practice?(nearVince(2.45)?meet:null):target();
  if(!ready()||attempt.data!==world.data||!subject){close();return}
  if(!attempt.practice&&!eligible(subject)){
   if(subject.ped.panic?.bump&&subject.ped.panic.strong)suspicious(subject);
   else close();
   return;
  }
  const outOfReach=!attempt.practice&&!within(subject,reachRange);
  if(outOfReach){
   reach=0;
   attempt.suspicion+=dt*(Math.hypot(subject.x-p.x,subject.z-p.z)>3.2?2:1);
   if(attempt.suspicion>=suspicionLimit){suspicious(subject);return}
   panel.classList.toggle('outOfReach',true);
   panel.classList.toggle('inBand',false);
   title.textContent='Keep up · They’re getting suspicious';
   return;
  }
  if(!attempt.practice)title.textContent='Pickpocket';
  panel.classList.toggle('outOfReach',false);
  attempt.elapsed+=dt;
  const r=radius(attempt);
  ring.setAttribute('r',r);
  panel.classList.toggle('inBand',Math.abs(r-37)<=attempt.window);
  const progress=attempt.elapsed/attempt.duration;
  if(progress>=1){key();return}
  const heading=Math.atan2(subject.x-p.x,p.z-subject.z);
  const offset=heading+avatar.rotation.y;
  reach=Math.sin(Math.PI*progress**.65)**2;
  avatar.userData.pickpocketPose(reach,Math.atan2(Math.sin(offset),Math.cos(offset)));
 }
 function hint(){
  if(!ready()||attempt)return null;
  if(world.data.lightFingers===2&&nearby())return 'Pickpocket';
  return null;
 }
 button.onclick=key;
 addEventListener('blur',close);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)close()});
 return {key,tick,hint,interaction,accept,close,get active(){return !!attempt},get reach(){return reach},
  get walkingTarget(){
   const a=target();
   return a&&ready()&&attempt.data===world.data&&eligible(a)?a:null;
  }};
}
