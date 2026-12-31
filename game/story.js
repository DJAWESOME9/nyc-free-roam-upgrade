'use strict';
// A story that strings the existing jobs together for Vince, Dez and Rosa.
// Chapters marked `city` need Manhattan-only features and are left off the regional map.
// A chapter is passed when its job's success counter goes up, however the job was started.
const storyChapters=[
 {title:'WELCOME TO THE CITY',who:'VINCE',job:'car',count:'orders',pay:2000,button:'Take order',
  goal:'Bring Vince any stolen car and talk to him at the garage before time runs out.',
  intro:'Heard you can drive. Everybody says they can drive. Prove it. Get me the car on the ticket, clean. Scratch it and it comes out of your end.',
  reply:'I’ll check it before I bring it in.',
  outro:'Not bad. Not a mark on it, almost. I made a call. Dez wants to see you behind a wheel.'},
 {title:'FAST MONEY',who:'DEZ',job:'race',count:'races',pay:3000,button:'Race',
  goal:'Beat Dez round the blocks.',
  intro:'Vince sent you? All right. One lap. Beat the time on the dash and I’ll pay you myself.',
  reply:'You can pay me at the finish.',
  outro:'You were quick through that last turn. Go see Rosa. She’s been waiting all morning.'},
 {title:'OUR CORNER',who:'ROSA',job:'turf',count:'turf',pay:5000,button:'Take it back',
  goal:'Take Rosa\'s corner back from the Harbor Kings.',
  intro:'You know the corner with the flower stand? My mom ran it for thirty years. The Kings cleared it out. I want that corner back.',
  reply:'I know the stand. I’ll go.',
  outro:'I saw the shutters go back up. Thank you. There’s something else. You ever seen the Sentinel truck come through here?'},
 {title:'HEAVY METAL',who:'ROSA',job:'truck',count:'trucks',pay:8000,button:'Find the truck',
  goal:'Stop the Sentinel cash truck and crack it open.',
  intro:'Same Sentinel truck, same run every week. Get the doors open and bring me the bags. Watch the guards.',
  reply:'I’ll call when I have the bags.',
  outro:'Put the bags down. Take a breath. Vince has a job he’s been sitting on for years. I told him you’re ready.'},
 {title:'THE BIG SCORE',who:'VINCE',job:'score',count:'scores',pay:25000,button:'Plan it',
  goal:'Case the bank, get the lance, take the vault.',
  intro:'This is the one. Twenty years I\'ve been looking at that bank. Case it, get the lance, take the vault. Do not get greedy and do not get caught.',
  reply:'I’ll take a look first. Then we’ll talk.',
  outro:'Look at you. You walked in off the street with nothing, and now the whole city knows your name. Don\'t make me regret it.'},
 {title:'DEAD OR ALIVE',city:true,who:'DEZ',job:'bounty',count:'bounties',pay:10000,button:'Bounties',
  goal:'Book any bounty from the phone.',
  intro:'Big man now. Somebody skipped out on money he owes me. Pick up a contract, any contract, and bring one in.',
  reply:'Send me the list.',
  outro:'Booked and delivered. Rosa says the Kings are parking on her block again. Go see what you can do about that.'},
 {title:'CRUSH HOUR',city:true,who:'ROSA',job:'crusher',count:'crushed',need:5,pay:12000,button:'Garage',
  goal:'Flatten 5 cars with the Crusher monster truck.',
  intro:'They think parking outside my stand is funny. There is a truck in your garage called Crusher. Go be funny back.',
  reply:'How flat do you want them?',
  outro:'I heard it from three blocks away. Beautiful. Vince wants you. He will not say why, he sounds embarrassed.'},
 {title:'SHOWTIME',city:true,who:'VINCE',job:'skate',count:'skateRuns',pay:15000,button:'Find plaza',
  goal:'Skate to a plaza and grab all of S-K-A-T-E in 60 seconds.',
  intro:'Do not laugh. I bet a man from Queens you could skate. B gets you on the board. Get every letter before the clock runs out.',
  reply:'What did you bet?',
  outro:'You just won me a very ugly watch. Twenty years, a bank, and this is my proudest day. You run this city.'}
];

function storySystem({data,save,radio,result,pay,money,start,real}){
 const chapters=storyChapters.filter(c=>real||!c.city);
 let later=null;
 const state=()=>data().story;
 const chapter=()=>chapters[state()?.ch||0];
 const done=()=>(state()?.ch||0)>=chapters.length;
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
   const next=chapters[n];
   result(true,next?'CHAPTER '+n+' COMPLETE':'YOU RUN THIS CITY',ch.title,[['Story bonus',money(ch.pay)],['Next',next?next.title:'Story finished']],'Bonus '+money(ch.pay));
   radio(ch.who,ch.outro);
  }
  const s=state(),c=chapter();
  if(!s?.on||!c||s.base==null||counted(c)<s.base+(c.need||1))return;
  s.ch++;
  const next=chapter();
  s.base=next?counted(next):null;
  later={wait:6,ch:c,n:s.ch};
  pay(c.pay);save();
 }
 const progress=(c,s)=>c.need&&s?.base!=null?' · '+Math.min(c.need,counted(c)-s.base)+'/'+c.need:'';
 // What the objective card shows while no job is running: [title, text, button].
 function hud(tutorialDone){
  const s=state(),c=chapter();
  if(!c||s?.hidden||later)return null;
  if(!s?.on)return tutorialDone?['VINCE IS CALLING','He has work for a new face in town.','Answer']:null;
  return ['STORY '+(s.ch+1)+'/'+chapters.length+' · '+c.title,c.goal+progress(c,s),c.button];
 }
 function directory(row,note,close){
  const s=state(),c=chapter(),n=s?.ch||0;
  if(!c)return note('STORY · Finished. You run this city.');
  note('STORY · Chapter '+(n+1)+' of '+chapters.length+' · '+c.title);
  row(c.who[0]+c.who.slice(1).toLowerCase(),c.goal+progress(c,s)+' · Bonus '+money(c.pay),'Start',()=>{close();begin()});
  if(!s?.hidden)row('Hide the story card','Keeps your progress','Hide',()=>{(data().story||={ch:0}).hidden=true;save();close()});
 }
 return {begin,tick,hud,directory,get done(){return done()}};
}
