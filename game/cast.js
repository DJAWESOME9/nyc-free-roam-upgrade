'use strict';
// Spoken story, job and passenger lines, plus things the player mutters. Clips live in cast.wav.
function castVoice(ctx,out,busy){
  const lines={
    "VINCE|Heard you can drive. Everybody says they can drive. Prove it. Get me the car on the ticket, clean. Scratch it and it comes out of your end.":[0.0,7.0418],
    "YOU|I’ll check it before I bring it in.":[7.2917,1.9305],
    "VINCE|Not bad. Not a mark on it, almost. I made a call. Dez wants to see you behind a wheel.":[9.4722,4.6243],
    "DEZ|Vince sent you? All right. One lap. Beat the time on the dash and I’ll pay you myself.":[14.3464,4.4547],
    "YOU|You can pay me at the finish.":[19.0511,1.5795],
    "DEZ|You were quick through that last turn. Go see Rosa. She’s been waiting all morning.":[20.8806,4.1179],
    "ROSA|You know the corner with the flower stand? My mom ran it for thirty years. The Kings cleared it out. I want that corner back.":[25.2485,7.6133],
    "YOU|I know the stand. I’ll go.":[33.1118,1.66],
    "ROSA|I saw the shutters go back up. Thank you. There’s something else. You ever seen the Sentinel truck come through here?":[35.0218,6.3976],
    "ROSA|Same Sentinel truck, same run every week. Get the doors open and bring me the bags. Watch the guards.":[41.6694,6.464],
    "YOU|I’ll call when I have the bags.":[48.3834,1.7067],
    "ROSA|Put the bags down. Take a breath. Vince has a job he’s been sitting on for years. I told him you’re ready.":[50.34,6.2829],
    "VINCE|This is the one. Twenty years I've been looking at that bank. Case it, get the lance, take the vault. Do not get greedy and do not get caught.":[56.8729,6.5755],
    "YOU|I’ll take a look first. Then we’ll talk.":[63.6984,2.3555],
    "VINCE|Look at you. You walked in off the street with nothing, and now the whole city knows your name. Don't make me regret it.":[66.3038,5.6642],
    "VINCE|The Harbor Kings took our corner. Go take it back. Bring a gun.":[72.218,3.2969],
    "KINGS|That’s the one. Move!":[75.7649,1.024],
    "KINGS|We need help down here. Now!":[77.0388,1.4062],
    "KINGS|You still here? This is our corner!":[78.695,1.6623],
    "VINCE|Sentinel truck, full of cash, rolling near you. Ram it or shoot it until the doors give.":[80.6073,4.9098],
    "SENTINEL DRIVER|They’re on us! Go, go!":[85.767,1.4754],
    "VINCE|Doors are open! Drop the guards and take the bags.":[87.4924,2.8022],
    "VINCE|Thick door. You need a thermal lance. My guy at the pawn shop has one.":[90.5445,3.9144],
    "VINCE|That is the lance. Go take that vault.":[94.7089,2.2585],
    "VINCE|This is the one. Everybody down, then the vault.":[97.2174,2.777],
    "YOU|Down! Everybody down. Phones on the floor!":[100.2444,2.8303],
    "ALARM|Cashier’s outside. They called the police.":[103.3246,2.121],
    "ALARM|Someone called it in. Police are closing in fast.":[105.6956,2.881],
    "ROSA|Drive! Don’t wait for them!":[108.8265,1.6411],
    "ROSA|That bag’s full. Come on, out the door.":[110.7176,2.1443],
    "YOU|That’s all it’ll take. I’m out.":[113.1119,1.7912],
    "NYX|Drill’s biting. Keep an eye on the heat.":[115.1531,2.2925],
    "YOU|It’s biting. Ease up before it burns out.":[117.6956,2.5887],
    "BIG TONY|There it is! Get the cash in the bag.":[120.5343,2.2873],
    "YOU|Door’s open.":[123.0715,1.0043],
    "BIG TONY|One’s getting up! Keep them down!":[124.3258,2.1631],
    "YOU|Hey! I see you. Stay down.":[126.7389,1.5846],
    "ROSA|I’m at the curb. Get in and drive.":[128.5735,2.0053],
    "YOU|Made it out. Now to shake them.":[130.8288,1.874],
    "ROSA|Hear that? Two blocks out. Time to go.":[132.9527,2.4717],
    "YOU|Sirens. Gotta go.":[135.6744,1.4517],
    "LATE BANKER|Meeting started five minutes ago. Drive.":[137.3761,2.3893],
    "LATE BANKER|Watch it! This suit costs more than the car.":[140.0153,2.0337],
    "LATE BANKER|Made it. Keep the change.":[142.299,1.275],
    "LATE BANKER|Cops? Nope. Let me out!":[143.824,1.2366],
    "LATE BANKER|Forget it. I will walk.":[145.3106,1.211],
    "NERVOUS TOURIST|Is this the scenic route? Please say no.":[146.7716,2.1454],
    "NERVOUS TOURIST|Oh my god, we are going to die!":[149.1669,1.8596],
    "NERVOUS TOURIST|Five stars. I think. My hands are shaking.":[151.2765,2.4056],
    "NERVOUS TOURIST|Cops? Nope. Let me out!":[153.9321,1.472],
    "NERVOUS TOURIST|Forget it. I will walk.":[155.6541,1.4916],
    "NIGHT NURSE|Double shift. Fast, but in one piece.":[157.3956,2.2109],
    "NIGHT NURSE|Hey! I do not want to end up at my own hospital.":[159.8565,2.6902],
    "NIGHT NURSE|Smooth enough. Thank you.":[162.7966,1.3866],
    "NIGHT NURSE|Cops? Nope. Let me out!":[164.4332,1.472],
    "NIGHT NURSE|Forget it. I will walk.":[166.1551,1.4009],
    "GUY WITH A BAG|Do not ask what is in the bag.":[167.806,1.9185],
    "GUY WITH A BAG|Careful with the bag!":[169.9744,1.4215],
    "GUY WITH A BAG|You never saw me.":[171.6459,1.4391],
    "GUY WITH A BAG|Cops? Nope. Let me out!":[173.335,1.5507],
    "GUY WITH A BAG|Forget it. I will walk.":[175.1357,1.6341],
    "DEZ’S COUSIN|Dez says you drive like a maniac. Prove it.":[177.0198,2.7839],
    "DEZ’S COUSIN|Okay, maybe less maniac.":[180.0537,1.9321],
    "DEZ’S COUSIN|Dez was right about you.":[182.2358,1.7382],
    "DEZ’S COUSIN|Cops? Nope. Let me out!":[184.224,1.6073],
    "DEZ’S COUSIN|Forget it. I will walk.":[186.0812,1.7015],
    "DEZ|One lap. You’ve got *":[188.0327,2.2229],
    "DEZ|Car’s at the curb. You’ve got *":[190.5055,2.962],
    "VINCE|I need an SUV at *":[193.7175,3.522],
    "VINCE|I need a sedan at *":[197.4894,3.3337],
    "VINCE|Got a big one for you.*":[201.0731,2.3266],
    "VINCE|Try the practice latch beside me. Find the click, then hit Set.":[203.6497,3.5694],
    "VINCE|Follow the moving zone and hold Turn. Let go any time you need to line up again.":[207.4691,4.4754],
    "VINCE|Keep it. Look for high-security rooms in the Heists directory.":[212.1944,3.2878],
    "VINCE|That’s it. Keep the starter lockpick. Try it on a staff door.":[215.7322,3.2456],
    "VINCE|I need any car at *":[219.2278,3.671],
    "VINCE|Meet me at *":[223.1488,3.3082],
    "VINCE|I have a new tool for you. Meet me at *":[226.7069,2.3456]
  };
  const reactions={"carjack":[[229.3025,1.7585],[231.311,1.661],[233.222,1.4779],[234.9499,1.7825],[236.9824,1.1937],[238.4261,1.9707]],"crash":[[240.6468,2.2024],[243.0991,1.129],[244.4781,1.121],[245.8492,1.1898],[247.2889,0.7746],[248.3135,1.0176]],"wanted":[[249.581,1.3268],[251.1578,1.0045],[252.4123,1.2553],[253.9176,1.4665],[255.634,1.9224],[257.8064,1.379]],"escaped":[[259.4354,0.8527],[260.5381,1.4969],[262.2849,1.0195],[263.5544,1.5005],[265.3049,1.7002],[267.2551,1.1274]],"hurt":[[268.6325,0.9796],[269.862,0.6172],[270.7293,1.1527],[272.132,1.337],[274.9644,0.8112]],"passed":[[276.0256,0.8543],[277.1299,1.3744],[278.7542,0.9899],[279.9941,0.8964],[281.1405,1.2651],[282.6556,1.4507]],"failed":[[284.3563,1.282],[285.8883,1.7922],[287.9305,1.3516],[289.5321,1.6772],[291.4592,1.2615],[292.9707,1.2739]]};
  const level=ctx.createGain();level.gain.value=1;level.connect(out);
  let clips=null,asked=false,source=null,pending=null,last=null,nextReact=0;
  const used={};
  function load(){
    if(asked)return;asked=true;
    fetch('cast.wav?v=kokoro1').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>{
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
