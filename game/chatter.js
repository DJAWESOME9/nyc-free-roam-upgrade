'use strict';

function streetChatter(caption,speak){
 const exchanges=[
  ['Want to grab a coffee?', 'Only if we skip that line.'],
  ['Are we taking the train?', 'Let’s walk. It’s two stops.'],
  ['Did you bring an umbrella?', 'Yeah, get under mine.'],
  ['Think the kitchen’s still open?', 'Let’s check on the way.']
 ];
 const bumpLines=[
  ['Excuse me.', 'Oh, sorry.', 'Pardon me.', 'You all right?', 'My bad.'],
  ['Watch where you’re going!', 'Hey, slow down!', 'Look where you’re going!', 'Come on, give me some room!', 'Easy! You nearly knocked me over.']
 ];
 const bumpQueues=[[],[]],lastBumpLine=[];
 let next=4,hideAt=0,lastPair=[],previousDay=1,reply=null;
 let contactUntil=0,lastContact=-Infinity,hardContact=false;
 const nearby=(p,a,range)=>Math.abs(p.y-a.y)<1.25&&Math.hypot(p.x-a.x,p.z-a.z)<range;
 const available=({ped})=>!ped.gang&&!ped.guard&&!ped.driver&&!ped.panic&&!ped.impact;
 const together=(a,b)=>Math.abs(a.y-b.y)<.8&&Math.hypot(a.x-b.x,a.z-b.z)<3.5;
 function turn(a,exchange,part,time){
  const duration=speak?.(a,exchange*2+part)||0;
  caption.textContent='Pedestrian · '+exchanges[exchange][part];
  caption.hidden=false;hideAt=time+(duration||2.6);
  return duration||2.6;
 }
 function update(p,targets,time,minutes,blocked){
  if(time<contactUntil&&!p.paused&&p.health>0)return;
  if(blocked||p.paused||p.mode!==0||!p.grounded||p.wanted||p.weaponDrawn||
     p.ride||p.restrained||p.health<=0){
   reply=null;
   caption.hidden=true;
   return;
  }
  if(time>=hideAt)caption.hidden=true;
  if(reply&&time>=reply.at){
   const {first,second,exchange}=reply;
   reply=null;
   const a=targets.find(o=>o.ped===first),b=targets.find(o=>o.ped===second);
   if(a&&b&&available(a)&&available(b)&&nearby(p,b,12)&&together(a,b))turn(b,exchange,1,time);
   return;
  }
  if(time<next)return;
  next=time+1;
  const candidates=targets.filter(a=>available(a)&&nearby(p,a,8)&&!lastPair.includes(a.ped));
  for(const a of candidates){
   const b=candidates.find(other=>other.ped!==a.ped&&together(a,other));
   if(!b)continue;
   let exchange;
   if(p.weather==='Rain')exchange=2;
   else if(minutes>=1200||minutes<360)exchange=3;
   else exchange=previousDay=1-previousDay;
   const duration=turn(a,exchange,0,time);
   reply={first:a.ped,second:b.ped,exchange,at:time+duration+.12};
   lastPair=[a.ped,b.ped];next=time+13;
   return;
  }
 }
 update.contact=(strong,time)=>{
  if(time-lastContact<2.7&&(!strong||hardContact))return false;
  lastContact=time;hardContact=strong;reply=null;
  contactUntil=hideAt=time+2.4;
  next=Math.max(next,contactUntil+2);
  const group=+strong,queue=bumpQueues[group];
  if(!queue.length)queue.push(...bumpLines[group]);
  let index=Math.floor(Math.random()*queue.length);
  if(queue[index]===lastBumpLine[group])index=(index+1)%queue.length;
  const line=queue.splice(index,1)[0];
  lastBumpLine[group]=line;
  caption.textContent='Pedestrian · '+line;
  caption.hidden=false;
  // The voice bank uses the same order as bumpLines, with light reactions first.
  return group*bumpLines[0].length+bumpLines[group].indexOf(line);
 };
 return update;
}
