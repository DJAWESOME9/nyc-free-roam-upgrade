'use strict';

function streetChatter(caption){
 const lines={
  day:[
   'I left ten minutes early and I’m still late.',
   'If you hit the river, you walked too far.',
   'Meet me by the corner cart. You’ll smell the onions.',
   'I’m on the avenue. Which avenue are you on?',
   'Tell them I’m downstairs. I’m almost downstairs.',
   'The coffee’s fine. It’s the price that woke me up.',
   'I bought a plant. Now I have to get it home on the train.',
   'There’s a little bakery around the corner. Go before they sell out.',
   'I walked all the way back for my keys. They were in my coat.',
   'I thought you meant the other entrance.',
   'Could you grab me a bagel while you’re there?',
   'We could take the bus, but look at that line.',
   'My lunch break starts as soon as I find somewhere to sit.',
   'She said five minutes. I know what her five minutes means.',
   'I can see your building. I just can’t figure out how to get to it.',
   'That cart takes cash. There’s a machine inside the deli.',
   'I told him to meet us on this side of the street.',
   'I’m going to walk it. Call me when you get there.'
  ],
  rain:[
   'The forecast said a light drizzle. Look at this.',
   'Don’t stand by the curb. That puddle’s got your name on it.',
   'I brought the umbrella with the broken handle again.',
   'I can wait under the awning. Come get me when you’re close.',
   'My socks are wet. I’m taking the train home.',
   'You can share mine if we walk single file.',
   'The wind turned my umbrella inside out at the corner.',
   'Can we duck into the deli until this lets up?',
   'I could’ve sworn I put a dry shirt in my bag.',
   'The gutter’s overflowing. Cross at the next light.',
   'I’m holding a coffee and an umbrella. You’re getting a voice note.',
   'Watch that tile. I nearly went over just now.'
  ],
  night:[
   'Are they still serving? I just got off work.',
   'Come downstairs when I call. It’s cold out here.',
   'I can make the last train if I cut through the station.',
   'I don’t mind walking. The sidewalks finally cleared out.',
   'I forgot how quiet this block gets after the shops close.',
   'Text me when you’re inside. I’ll wait here.',
   'I can still smell the pizza from half a block away.',
   'My shift starts in six hours. Why am I still out?',
   'The kitchen’s closed, but they said there’s still a slice left.',
   'I’m taking the long way home. I’ve been inside all day.',
   'Did you leave the hall light on? I can see it from here.',
   'Meet me under the sign. I’ll be the one trying to stay awake.'
  ]
 };
 const queues={};
 let next=4,hideAt=0,lastSpeaker;
 return function update(p,targets,time,minutes,blocked){
  if(blocked||p.paused||p.mode!==0||!p.grounded||p.wanted||p.weaponDrawn||
     p.ride||p.restrained||p.health<=0){
   caption.hidden=true;
   return;
  }
  if(time>=hideAt)caption.hidden=true;
  if(time<next)return;
  next=time+1;
  let speaker,nearest=36;
  for(const {x,y,z,ped} of targets){
   if(ped===lastSpeaker||ped.gang||ped.guard||ped.panic||ped.impact||Math.abs(p.y-y)>1.6)continue;
   const distance=(p.x-x)**2+(p.z-z)**2;
   if(distance<nearest){nearest=distance;speaker=ped}
  }
  if(!speaker){lastSpeaker=null;return}
  const group=p.weather==='Rain'?'rain':minutes>=1200||minutes<360?'night':'day';
  const queue=queues[group]??=([]);
  if(!queue.length)queue.push(...lines[group]);
  const index=Math.floor(Math.random()*queue.length);
  caption.textContent='Pedestrian · '+queue.splice(index,1)[0];
  caption.hidden=false;
  lastSpeaker=speaker;
  hideAt=time+4;
  next=time+18;
 };
}
