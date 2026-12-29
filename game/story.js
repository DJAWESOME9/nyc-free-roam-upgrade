'use strict';
// A five chapter story that strings the existing jobs together for Vince, Dez and Rosa.
// A chapter is passed when its job's success counter goes up, however the job was started.
const storyChapters=[
 {title:'WELCOME TO THE CITY',who:'VINCE',job:'car',count:'orders',pay:2000,button:'Take order',
  goal:'Vince wants a car. Jack it and deliver it before the clock runs out.',
  intro:'Heard you can drive. Everybody says they can drive. Prove it. Get me the car on the ticket, clean. Scratch it and it comes out of your end.',
  reply:'One car, no scratches. Easy.',
  outro:'Not bad. Not a mark on it, almost. I made a call. Dez wants to see you behind a wheel.'},
 {title:'FAST MONEY',who:'DEZ',job:'race',count:'races',pay:3000,button:'Race',
  goal:'Beat Dez round the blocks.',
  intro:'Vince says you drive. Vince says a lot of things. I say show me. One lap round the blocks, beat my clock, and we talk money.',
  reply:'Start your stopwatch, Dez.',
  outro:'All right, you\'re quick. I hate that. Go see Rosa, she\'s got a problem on her corner, and she doesn\'t like waiting.'},
 {title:'OUR CORNER',who:'ROSA',job:'turf',count:'turf',pay:5000,button:'Take it back',
  goal:'Take Rosa\'s corner back from the Harbor Kings.',
  intro:'The Harbor Kings took my corner. My mother sold flowers on that corner. I want it back today, and I want them to remember who it belongs to.',
  reply:'They picked the wrong corner.',
  outro:'Clean work. The whole block saw it. Now we go bigger. There\'s a cash truck that runs this side of town.'},
 {title:'HEAVY METAL',who:'ROSA',job:'truck',count:'trucks',pay:8000,button:'Find the truck',
  goal:'Stop the Sentinel cash truck and crack it open.',
  intro:'Sentinel truck, same route every week, and they think nobody noticed. Stop it, open it, bring me the bags. The guards are armed, so don\'t get sentimental.',
  reply:'Armored or not, it still has doors.',
  outro:'Look at those bags. You\'re ready. Vince has been saving one job for someone like you, and he hasn\'t slept right since.'},
 {title:'THE BIG SCORE',who:'VINCE',job:'score',count:'scores',pay:25000,button:'Plan it',
  goal:'Case the bank, get the lance, take the vault.',
  intro:'This is the one. Twenty years I\'ve been looking at that bank. Case it, get the lance, take the vault. Do not get greedy and do not get caught.',
  reply:'Twenty years, huh? Watch me do it in one night.',
  outro:'Look at you. You walked in off the street with nothing, and now the whole city knows your name. Don\'t make me regret it.'}
];

function storySystem({data,save,radio,result,pay,money,start}){
 let later=null;
 const state=()=>data().story;
 const chapter=()=>storyChapters[state()?.ch||0];
 const done=()=>(state()?.ch||0)>=storyChapters.length;
 const counted=c=>data()[c.count]||0;
 function begin(){
  const c=chapter();if(!c)return;
  const s=data().story||={ch:0};
  s.on=true;s.hidden=false;s.base??=counted(c);save();
  if(start[c.job]()!==false)radio(c.who,c.intro,c.reply);
 }
 function tick(dt){
  if(later&&(later.wait-=dt)<=0){
   const {ch,n}=later;later=null;
   const next=storyChapters[n];
   result(true,next?'CHAPTER '+n+' COMPLETE':'YOU RUN THIS CITY',ch.title,[['Story bonus',money(ch.pay)],['Next',next?next.title:'Story finished']],'Bonus '+money(ch.pay));
   radio(ch.who,ch.outro);
  }
  const s=state(),c=chapter();
  if(!s?.on||!c||s.base==null||counted(c)<=s.base)return;
  s.ch++;
  const next=chapter();
  s.base=next?counted(next):null;
  later={wait:6,ch:c,n:s.ch};
  pay(c.pay);save();
 }
 // What the objective card shows while no job is running: [title, text, button].
 function hud(tutorialDone){
  const s=state(),c=chapter();
  if(!c||s?.hidden||later)return null;
  if(!s?.on)return tutorialDone?['VINCE IS CALLING','He has work for a new face in town.','Answer']:null;
  return ['STORY '+(s.ch+1)+'/'+storyChapters.length+' · '+c.title,c.goal,c.button];
 }
 function directory(row,note,close){
  const s=state(),c=chapter(),n=s?.ch||0;
  if(!c)return note('STORY · Finished. You run this city.');
  note('STORY · Chapter '+(n+1)+' of '+storyChapters.length+' · '+c.title);
  row(c.who[0]+c.who.slice(1).toLowerCase(),c.goal+' · Bonus '+money(c.pay),'Start',()=>{close();begin()});
  if(!s?.hidden)row('Hide the story card','Keeps your progress','Hide',()=>{(data().story||={ch:0}).hidden=true;save();close()});
 }
 return {begin,tick,hud,directory,get done(){return done()}};
}
