'use strict';
// Spoken story, job and passenger lines, plus things the player mutters. Clips live in cast.wav.
function castVoice(ctx,out,busy){
  const lines={"VINCE|Heard you can drive. Everybody says they can drive. Prove it. Get me the car on the ticket, clean. Scratch it and it comes out of your end.":[0.0,5.072],"YOU|One car, no scratches. Easy.":[5.322,1.674],"VINCE|Not bad. Not a mark on it, almost. I made a call. Dez wants to see you behind a wheel.":[7.246,3.648],"DEZ|Vince says you drive. Vince says a lot of things. I say show me. One lap round the blocks, beat my clock, and we talk money.":[11.144,5.712],"YOU|Start your stopwatch, Dez.":[17.106,1.108],"DEZ|All right, you're quick. I hate that. Go see Rosa, she's got a problem on her corner, and she doesn't like waiting.":[18.465,5.026],"ROSA|The Harbor Kings took my corner. My mother sold flowers on that corner. I want it back today, and I want them to remember who it belongs to.":[23.741,6.658],"YOU|They picked the wrong corner.":[30.649,0.916],"ROSA|Clean work. The whole block saw it. Now we go bigger. There's a cash truck that runs this side of town.":[31.814,4.712],"ROSA|Sentinel truck, same route every week, and they think nobody noticed. Stop it, open it, bring me the bags. The guards are armed, so don't get sentimental.":[36.776,6.727],"YOU|Armored or not, it still has doors.":[43.753,1.795],"ROSA|Look at those bags. You're ready. Vince has been saving one job for someone like you, and he hasn't slept right since.":[45.797,5.732],"VINCE|This is the one. Twenty years I've been looking at that bank. Case it, get the lance, take the vault. Do not get greedy and do not get caught.":[51.779,4.979],"YOU|Twenty years, huh? Watch me do it in one night.":[57.008,1.8],"VINCE|Look at you. You walked in off the street with nothing, and now the whole city knows your name. Don't make me regret it.":[59.058,4.259],"VINCE|The Harbor Kings took our corner. Go take it back. Bring a gun.":[63.567,2.494],"KINGS|That is him. Light him up!":[66.311,1.139],"KINGS|Backup! Get down here!":[67.7,1.128],"KINGS|You want the corner? Come take it from me.":[69.078,1.458],"VINCE|Sentinel truck, full of cash, rolling near you. Ram it or shoot it until the doors give.":[70.786,3.647],"SENTINEL DRIVER|We are under attack! Step on it!":[74.683,1.52],"VINCE|Doors are open! Drop the guards and take the bags.":[76.453,2.171],"VINCE|Thick door. You need a thermal lance. My guy at the pawn shop has one.":[78.874,3.004],"VINCE|That is the lance. Go take that vault.":[82.127,1.542],"VINCE|This is the one. Everybody down, then the vault.":[83.92,1.764],"YOU|Everybody down! Nobody touches a phone!":[85.934,1.82],"ALARM|The cashier got outside and called the police.":[88.004,1.81],"ALARM|A bystander called the police. They are coming sooner.":[90.064,2.295],"ROSA|Go go go!":[92.609,0.659],"ROSA|Bag is full. Get out of there.":[93.518,1.592],"YOU|Bag is full. Time to go.":[95.36,1.191],"NYX|Drill is in. Watch the heat.":[96.801,1.351],"YOU|Drill is in. Ease off before it cooks.":[98.402,1.754],"BIG TONY|She is open! Fill the bag!":[100.406,1.874],"YOU|We are in.":[102.53,0.458],"BIG TONY|Hero on the floor! Point at them!":[103.237,1.409],"YOU|Someone is getting up. Aim at them!":[104.896,1.208],"ROSA|Car is at the curb. Get in and drive!":[106.354,1.98],"YOU|Outside. Now lose them.":[108.585,1.217],"ROSA|Sirens two blocks out. Wrap it up!":[110.052,1.96],"YOU|Sirens. Wrap it up.":[112.262,1.094],"LATE BANKER|Meeting started five minutes ago. Drive.":[113.606,1.718],"LATE BANKER|Watch it! This suit costs more than the car.":[115.574,1.608],"LATE BANKER|Made it. Keep the change.":[117.432,0.901],"LATE BANKER|Cops? Nope. Let me out!":[118.583,1.526],"LATE BANKER|Forget it. I will walk.":[120.358,0.917],"NERVOUS TOURIST|Is this the scenic route? Please say no.":[121.526,1.846],"NERVOUS TOURIST|Oh my god, we are going to die!":[123.622,1.91],"NERVOUS TOURIST|Five stars. I think. My hands are shaking.":[125.782,2.451],"NERVOUS TOURIST|Cops? Nope. Let me out!":[128.483,1.685],"NERVOUS TOURIST|Forget it. I will walk.":[130.417,1.145],"NIGHT NURSE|Double shift. Fast, but in one piece.":[131.812,1.996],"NIGHT NURSE|Hey! I do not want to end up at my own hospital.":[134.058,2.324],"NIGHT NURSE|Smooth enough. Thank you.":[136.632,1.248],"NIGHT NURSE|Cops? Nope. Let me out!":[138.13,2.277],"NIGHT NURSE|Forget it. I will walk.":[140.656,1.239],"GUY WITH A BAG|Do not ask what is in the bag.":[142.146,1.155],"GUY WITH A BAG|Careful with the bag!":[143.551,0.837],"GUY WITH A BAG|You never saw me.":[144.638,0.667],"GUY WITH A BAG|Cops? Nope. Let me out!":[145.555,1.811],"GUY WITH A BAG|Forget it. I will walk.":[147.616,1.169],"DEZ’S COUSIN|Dez says you drive like a maniac. Prove it.":[149.035,2.091],"DEZ’S COUSIN|Okay, maybe less maniac.":[151.375,1.3],"DEZ’S COUSIN|Dez was right about you.":[152.926,1.15],"DEZ’S COUSIN|Cops? Nope. Let me out!":[154.325,1.718],"DEZ’S COUSIN|Forget it. I will walk.":[156.293,1.173],"DEZ|Loop the blocks.*":[157.716,3.85],"DEZ|Your car is at the curb.*":[161.816,3.26],"VINCE|I need an SUV at *":[165.326,2.89],"VINCE|I need a sedan at *":[168.466,2.84],"VINCE|Got a big one for you.*":[171.556,1.535]};
  const reactions={"carjack":[[173.341,1.355],[174.947,0.958],[176.155,1.288],[177.693,1.146]],"crash":[[179.089,0.998],[180.337,0.912],[181.499,1.776],[183.525,1.133]],"wanted":[[184.908,0.518],[185.676,0.723],[186.648,1.13],[188.028,0.891]],"escaped":[[189.17,0.926],[190.346,1.215],[191.811,0.734],[192.795,1.194]],"hurt":[[194.24,0.739],[195.228,0.365],[195.843,0.521],[196.615,0.909]],"passed":[[197.774,0.834],[198.858,0.338],[199.446,2.012],[201.708,1.682]],"failed":[[203.64,1.069],[204.959,0.516],[205.726,0.7],[206.675,0.85]]};
  const level=ctx.createGain();level.gain.value=1;level.connect(out);
  let clips=null,asked=false,source=null,pending=null,last=null,nextReact=0;
  const used={};
  function load(){
    if(asked)return;asked=true;
    fetch('cast.wav').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>{
      clips=b;
      // A line asked for while the file was still loading plays if it is still fresh.
      if(pending&&ctx.currentTime-pending.at<2.5)play(pending.clip);pending=null;
    }).catch(()=>{asked=false});
  }
  function stop(){if(source){try{source.stop()}catch{}source=null}pending=null}
  function play([start,length]){
    stop();
    if(!clips){pending={clip:[start,length],at:ctx.currentTime};load();return}
    const s=ctx.createBufferSource();s.buffer=clips;s.connect(level);
    s.onended=()=>{if(source===s)source=null};
    source=s;s.start(0,start,length);
  }
  function find(who,line){
    const exact=lines[who+'|'+line];if(exact)return exact;
    // Lines with a number or a place name in them are matched by how they start.
    for(const key in lines)if(key.endsWith('*')&&(who+'|'+line).startsWith(key.slice(0,-1)))return lines[key];
    return null;
  }
  // Returns how long the line lasts, or 0 if there is no recording of it.
  function say(who,line){const clip=find(who,line);if(!clip)return 0;play(clip);return clip[1]}
  // The player reacts now and then, never over someone else.
  function react(kind){
    const list=reactions[kind],now=ctx.currentTime;
    if(!list||source||pending||now<nextReact||busy?.())return false;
    const left=used[kind]?.length?used[kind]:used[kind]=list.map((_,i)=>i);
    play(list[left.splice(Math.floor(Math.random()*left.length),1)[0]]);
    nextReact=now+9;return true;
  }
  function tick(p){
    load();
    const now={stolen:p.stolen??-1,damage:p.damage||0,wanted:p.wanted||0,health:p.health,mode:p.mode};
    const was=last;last=now;
    if(!was||!now.health)return;
    if(now.stolen>=0&&now.stolen!==was.stolen)react('carjack');
    else if(now.wanted&&!was.wanted)react('wanted');
    // Police stars also clear on arrest or death, which leaves the health or the wheel behind.
    else if(!now.wanted&&was.wanted&&!p.cuffed&&!p.disabled)react('escaped');
    else if(now.mode===1&&was.mode===1&&now.damage>was.damage+.06)react('crash');
    else if(was.health-now.health>=15)react('hurt');
  }
  return {say,react,tick,stop,find};
}
