'use strict';
// Spoken story, job and passenger lines, plus things the player mutters. Clips live in cast.wav.
function castVoice(ctx,out,busy){
  const lines={
    "VINCE|Heard you can drive. Everybody says they can drive. Prove it. Get me the car on the ticket, clean. Scratch it and it comes out of your end.":[0.0,5.072],
    "YOU|I’ll check it before I bring it in.":[5.322,2.3689],
    "VINCE|Not bad. Not a mark on it, almost. I made a call. Dez wants to see you behind a wheel.":[7.9409,3.648],
    "DEZ|Vince sent you? All right. One lap. Beat the time on the dash and I’ll pay you myself.":[11.8389,7.2021],
    "YOU|You can pay me at the finish.":[19.291,1.9989],
    "DEZ|You were quick through that last turn. Go see Rosa. She’s been waiting all morning.":[21.5399,6.1381],
    "ROSA|You know the corner with the flower stand? My mom ran it for thirty years. The Kings cleared it out. I want that corner back.":[27.9279,7.2023],
    "YOU|I know the stand. I’ll go.":[35.3802,2.5886],
    "ROSA|I saw the shutters go back up. Thank you. There’s something else. You ever seen the Sentinel truck come through here?":[38.2188,6.6254],
    "ROSA|Same Sentinel truck, same run every week. Get the doors open and bring me the bags. Watch the guards.":[45.0943,6.3651],
    "YOU|I’ll call when I have the bags.":[51.7094,2.2186],
    "ROSA|Put the bags down. Take a breath. Vince has a job he’s been sitting on for years. I told him you’re ready.":[54.1779,6.1398],
    "VINCE|This is the one. Twenty years I've been looking at that bank. Case it, get the lance, take the vault. Do not get greedy and do not get caught.":[60.5677,4.979],
    "YOU|I’ll take a look first. Then we’ll talk.":[65.7967,3.1667],
    "VINCE|Look at you. You walked in off the street with nothing, and now the whole city knows your name. Don't make me regret it.":[69.2134,4.259],
    "VINCE|The Harbor Kings took our corner. Go take it back. Bring a gun.":[73.7224,2.494],
    "KINGS|That’s the one. Move!":[76.4664,1.9874],
    "KINGS|We need help down here. Now!":[78.7038,2.3224],
    "KINGS|You still here? This is our corner!":[81.2763,2.4151],
    "VINCE|Sentinel truck, full of cash, rolling near you. Ram it or shoot it until the doors give.":[83.9414,3.647],
    "SENTINEL DRIVER|They’re on us! Go, go!":[87.8384,2.2534],
    "VINCE|Doors are open! Drop the guards and take the bags.":[90.3418,2.171],
    "VINCE|Thick door. You need a thermal lance. My guy at the pawn shop has one.":[92.7627,3.004],
    "VINCE|That is the lance. Go take that vault.":[96.0168,1.542],
    "VINCE|This is the one. Everybody down, then the vault.":[97.8088,1.764],
    "YOU|Down! Everybody down. Phones on the floor!":[99.8227,4.1366],
    "ALARM|Cashier’s outside. They called the police.":[104.2093,3.3342],
    "ALARM|Someone called it in. Police are closing in fast.":[107.7935,3.7334],
    "ROSA|Drive! Don’t wait for them!":[111.7769,1.8101],
    "ROSA|That bag’s full. Come on, out the door.":[113.837,2.599],
    "YOU|That’s all it’ll take. I’m out.":[116.686,2.5656],
    "NYX|Drill’s biting. Keep an eye on the heat.":[119.5016,2.9227],
    "YOU|It’s biting. Ease up before it burns out.":[122.6743,3.2014],
    "BIG TONY|There it is! Get the cash in the bag.":[126.1256,2.9009],
    "YOU|Door’s open.":[129.2765,1.2922],
    "BIG TONY|One’s getting up! Keep them down!":[130.8187,2.5997],
    "YOU|Hey! I see you. Stay down.":[133.6685,3.1089],
    "ROSA|I’m at the curb. Get in and drive.":[137.0274,2.1092],
    "YOU|Made it out. Now to shake them.":[139.3866,2.704],
    "ROSA|Hear that? Two blocks out. Time to go.":[142.3406,2.9449],
    "YOU|Sirens. Gotta go.":[145.5354,2.2188],
    "LATE BANKER|Meeting started five minutes ago. Drive.":[148.0043,1.718],
    "LATE BANKER|Watch it! This suit costs more than the car.":[149.9723,1.608],
    "LATE BANKER|Made it. Keep the change.":[151.8303,0.901],
    "LATE BANKER|Cops? Nope. Let me out!":[152.9812,1.526],
    "LATE BANKER|Forget it. I will walk.":[154.7572,0.917],
    "NERVOUS TOURIST|Is this the scenic route? Please say no.":[155.9243,1.846],
    "NERVOUS TOURIST|Oh my god, we are going to die!":[158.0203,1.91],
    "NERVOUS TOURIST|Five stars. I think. My hands are shaking.":[160.1803,2.451],
    "NERVOUS TOURIST|Cops? Nope. Let me out!":[162.8812,1.685],
    "NERVOUS TOURIST|Forget it. I will walk.":[164.8162,1.145],
    "NIGHT NURSE|Double shift. Fast, but in one piece.":[166.2113,1.996],
    "NIGHT NURSE|Hey! I do not want to end up at my own hospital.":[168.4572,2.324],
    "NIGHT NURSE|Smooth enough. Thank you.":[171.0312,1.248],
    "NIGHT NURSE|Cops? Nope. Let me out!":[172.5292,2.277],
    "NIGHT NURSE|Forget it. I will walk.":[175.0563,1.239],
    "GUY WITH A BAG|Do not ask what is in the bag.":[176.5453,1.155],
    "GUY WITH A BAG|Careful with the bag!":[177.9503,0.837],
    "GUY WITH A BAG|You never saw me.":[179.0373,0.667],
    "GUY WITH A BAG|Cops? Nope. Let me out!":[179.9543,1.811],
    "GUY WITH A BAG|Forget it. I will walk.":[182.0153,1.169],
    "DEZ’S COUSIN|Dez says you drive like a maniac. Prove it.":[183.4342,2.091],
    "DEZ’S COUSIN|Okay, maybe less maniac.":[185.7752,1.3],
    "DEZ’S COUSIN|Dez was right about you.":[187.3253,1.15],
    "DEZ’S COUSIN|Cops? Nope. Let me out!":[188.7252,1.718],
    "DEZ’S COUSIN|Forget it. I will walk.":[190.6933,1.173],
    "DEZ|One lap. You’ve got *":[192.1163,5.3747],
    "DEZ|Car’s at the curb. You’ve got *":[197.741,3.5655],
    "VINCE|I need an SUV at *":[201.5565,2.89],
    "VINCE|I need a sedan at *":[204.6965,2.84],
    "VINCE|Got a big one for you.*":[207.7865,1.535]
  };
  const reactions={"carjack":[[209.5715,1.355],[211.1765,0.958],[212.3845,1.288],[213.9225,1.146]],"crash":[[215.3185,0.998],[216.5665,0.912],[217.7285,1.776],[219.7545,1.133]],"wanted":[[221.1375,0.518],[221.9055,0.723],[222.8785,1.13],[224.2585,0.891]],"escaped":[[225.3995,0.926],[226.5755,1.215],[228.0405,0.734],[229.0245,1.194]],"hurt":[[230.4685,0.739],[231.4575,0.365],[232.0725,0.521],[232.8435,0.909]],"passed":[[234.0025,0.834],[235.0865,0.338],[235.6745,2.012],[237.9365,1.682]],"failed":[[239.8685,1.069],[241.1875,0.516],[241.9535,0.7],[242.9035,0.85]]};
  const level=ctx.createGain();level.gain.value=1;level.connect(out);
  let clips=null,asked=false,source=null,pending=null,last=null,nextReact=0;
  const used={};
  function load(){
    if(asked)return;asked=true;
    fetch('cast.wav?v=dialogue2').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>{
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
    s.onended=()=>{s.disconnect();if(source===s)source=null};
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
  return {say,react,tick,stop,find,get speaking(){return !!(source||pending)}};
}
