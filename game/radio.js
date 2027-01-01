'use strict';
// Car radio: four stations with music played live by Web Audio, hosts from radio.wav, police bulletins when wanted.
function carRadio(ctx,out){
  const SLOT=7,stations=[
    {name:'HARBOR FM 98.7',style:'Night drive synth',bpm:104},
    {name:'BLOCK BEAT 104',style:'Hip hop',bpm:88},
    {name:'BLUE HOUR 88.1',style:'Late night jazz',bpm:116},
    {name:'WRECK ROCK 101',style:'Loud guitars',bpm:138}
  ];
  // Spoken durations in radio.wav slot order, including a short tail.
  const lengths=[3.16,3.26,3.40,2.74,3.30,3.36,4.80,3.32,2.80,3.06,2.46,3.28,2.46,2.20,3.64,4.06,4.88,5.02,3.70,4.52];
  const music=ctx.createGain(),talk=ctx.createGain(),noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
  music.gain.value=0;music.connect(out);talk.gain.value=1.05;talk.connect(out);
  const hostFilter=ctx.createBiquadFilter(),dispatchFilter=ctx.createBiquadFilter(),voiceLevel=ctx.createDynamicsCompressor();
  hostFilter.type='highpass';hostFilter.frequency.value=110;hostFilter.Q.value=.7;
  dispatchFilter.type='bandpass';dispatchFilter.frequency.value=1700;dispatchFilter.Q.value=.6;
  voiceLevel.threshold.value=-18;voiceLevel.knee.value=9;voiceLevel.ratio.value=2.5;
  voiceLevel.attack.value=.004;voiceLevel.release.value=.11;
  hostFilter.connect(voiceLevel);dispatchFilter.connect(voiceLevel);voiceLevel.connect(talk);
  {const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const drive=ctx.createWaveShaper(),driveCut=ctx.createBiquadFilter(),driveOut=ctx.createGain();
  drive.curve=Float32Array.from({length:512},(_,i)=>Math.tanh((i/256-1)*5));
  driveCut.type='lowpass';driveCut.frequency.value=2600;driveOut.gain.value=.3;
  drive.connect(driveCut);driveCut.connect(driveOut);driveOut.connect(music);
  const hz=n=>440*2**((n-69)/12);
  function env(t,peak,attack,length,to=music){
    const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+attack);
    g.gain.exponentialRampToValueAtTime(.0001,t+length);g.connect(to);return g;
  }
  function tone(type,note,t,length,peak,cut,attack=.008,to){
    const o=ctx.createOscillator();o.type=type;o.frequency.value=hz(note);
    const g=env(t,peak,attack,length,to);
    if(cut){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;o.connect(f);f.connect(g)}else o.connect(g);
    o.start(t);o.stop(t+length+.02);
  }
  function hiss(type,f,t,length,peak){
    const s=ctx.createBufferSource(),cut=ctx.createBiquadFilter();s.buffer=noise;cut.type=type;cut.frequency.value=f;
    s.connect(cut);cut.connect(env(t,peak,.002,length));s.start(t,Math.random()*.5,length+.02);
  }
  function kick(t,peak=.9){
    const o=ctx.createOscillator();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+.13);
    o.connect(env(t,peak,.003,.26));o.start(t);o.stop(t+.3);
  }
  const snare=(t,p=.5)=>{hiss('bandpass',1900,t,.17,p);tone('triangle',55,t,.09,p*.5)};
  // One sixteenth of a station. step counts from the start of the loop, d is the length of a sixteenth.
  function play(id,step,t,d){
    const s=step%16,bar=Math.floor(step/16),c=bar%4,part=Math.floor(bar/8)%2;
    if(id===0){
      const root=[45,41,48,43][c],chord=[[57,60,64],[53,57,60],[55,60,64],[55,59,62]][c];
      if(s%4===0)kick(t,.75);if(s===4||s===12)snare(t,.4);if(s%4===2)hiss('highpass',7500,t,.07,.2);
      if(s%2===0)tone('sawtooth',root-12+(s%4===2?12:0),t,d*1.8,.3,520);
      if(s===0)for(const n of chord)tone('sawtooth',n,t,d*16,.075,1500,.25);
      if(bar%16>=4)tone('square',chord[[0,1,2,1][s%4]]+12+(part&&s>7?12:0),t,d*1.4,.07,2400);
    }else if(id===1){
      const root=[38,43,36,45][c],chord=[[53,57,60,64],[53,57,59,62],[52,55,59,62],[55,58,61,64]][c];
      const late=s%4===2?d*.28:0;
      if([0,7,10].includes(s)||s===3&&c%2)kick(t,.95);if(s===4||s===12)snare(t,.55);if(s%2===0)hiss('highpass',8500,t+late,.05,s%4?.13:.2);
      if([0,7,10].includes(s))tone('sine',root-(s===10?5:0),t,d*(s?2.5:5),.55);
      if(s===0||s===10)for(const n of chord)tone('triangle',n,t,d*(s?4:8),.11,1800,.02);
      if(part&&[2,6,14].includes(s))tone('sine',chord[(s+c)%4]+12,t+late,d*3,.12,0,.02);
    }else if(id===2){
      const walk=[[38,41,45,44],[43,47,50,49],[36,40,43,44],[45,43,41,39]][c],chord=[[53,57,60,64],[53,57,59,64],[52,55,59,62],[55,58,61,65]][c];
      // Swung eighths: the off beat lands two thirds of the way through the beat.
      const swing=s%4===2?d*.67:0;
      if(s%4===0){tone('triangle',walk[s/4],t,d*3.6,.5,700,.015);hiss('highpass',6200,t,.24,.11)}
      if(s===6||s===14)hiss('highpass',6200,t+swing,.12,.08);if(s===4||s===12)hiss('bandpass',4200,t,.09,.12);
      if(s===2||s===8&&c%2)for(const n of chord)tone('triangle',n,t+swing,d*3,.085,2200,.012);
      if(bar%8>=2&&s%2===0&&(step*7+bar)%5<2)tone('sine',chord[(step+bar)%4]+12,t+swing,d*2.6,.14,0,.015);
    }else{
      const root=[40,40,43,45][c]+(part&&c===3?2:0);
      if(s===0||s===8||s===10)kick(t,.85);if(s===4||s===12)snare(t,.65);if(s%2===0)hiss('highpass',7000,t,.06,.16);
      if(s===0&&c===0)hiss('highpass',4500,t,.9,.25);
      if(s%2===0){const push=s===14&&c%2?2:0;for(const n of [root,root+7,root+12])tone('sawtooth',n+push,t,d*(s%4?1.2:1.9),.2,0,.006,drive);tone('triangle',root-12,t,d*1.8,.26,600)}
      if(part&&s%4===0)tone('square',root+24+[0,3,5,7][(s/4+c)%4],t,d*3,.055,3000,.02);
    }
  }
  let station=0,step=0,next=0,inCar=false,speech=null,talkAt=0,newsAt=0,voices=null,asked=false,heard=0,label='',shownUntil=0;
  try{const saved=+localStorage.getItem('nyc.radio');if(saved>=0&&saved<=stations.length&&localStorage.getItem('nyc.radio')!==null)station=saved}catch{}
  const said=stations.map(()=>0);
  let pill=null;
  if(typeof document!=='undefined'){
    pill=document.createElement('button');pill.id='radioPill';pill.type='button';
    pill.style.cssText='position:fixed;z-index:30;display:none;border:1px solid rgba(255,255,255,.22);border-radius:999px;background:rgba(10,12,18,.72);color:#fff;font:600 12px system-ui,sans-serif;letter-spacing:.08em;padding:6px 14px;white-space:nowrap;cursor:pointer;pointer-events:auto';
    pill.addEventListener('pointerdown',e=>e.stopPropagation());
    pill.addEventListener('click',e=>{e.stopPropagation();tune();pill.blur()});
    // Above the speedometer on a desktop; under the mirror on small and touch screens.
    const css=document.createElement('style');
    css.textContent='#radioPill{right:24px;bottom:140px}@media (pointer:coarse),(max-width:700px){#radioPill{right:auto;bottom:auto;left:50%;top:118px;transform:translateX(-50%)}}';
    document.head.append(css);
    document.body.append(pill);
  }
  function show(){
    if(!pill)return;
    const s=stations[station],full=ctx.currentTime<shownUntil;
    const key=(typeof controls!=='undefined'?controls.name('KeyU'):'U');
    const text=s?'\u266A '+s.name+(full?'  \u00B7  '+s.style+'  \u00B7  '+key+' to change':''):'RADIO OFF  \u00B7  '+key;
    if(text!==label)pill.textContent=label=text;
    pill.style.display=inCar?'block':'none';
  }
  function hush(){if(speech){try{speech.stop()}catch{}speech=null}}
  function say(slot){
    if(!voices||speech)return false;
    const source=ctx.createBufferSource();
    source.buffer=voices;source.connect(slot>=16?dispatchFilter:hostFilter);
    speech=source;
    source.onended=()=>{if(speech===source)speech=null};
    source.start(ctx.currentTime+.06,slot*SLOT,lengths[slot]);
    return true;
  }
  function fresh(){
    hush();step=0;next=ctx.currentTime+.06;talkAt=ctx.currentTime+1.2;shownUntil=ctx.currentTime+4;
    music.gain.cancelScheduledValues(ctx.currentTime);music.gain.setValueAtTime(0,ctx.currentTime);
  }
  function tune(){
    station=(station+1)%(stations.length+1);
    try{localStorage.setItem('nyc.radio',station)}catch{}
    fresh();shownUntil=ctx.currentTime+4;show();return station;
  }
  function tick(p){
    const riding=p.mode===1&&!p.crashed&&!p.ride&&p.health!==0;
    if(riding!==inCar){
      inCar=riding;
      if(riding){fresh();newsAt=ctx.currentTime+8}else{hush();music.gain.setTargetAtTime(0,ctx.currentTime,.05)}
    }
    const now=ctx.currentTime;show();
    if(!inCar)return;
    if(!asked){asked=true;fetch('radio.wav').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>voices=b).catch(()=>{asked=false})}
    const s=stations[station];
    if(!s){music.gain.setTargetAtTime(0,now,.05);return}
    const wanted=p.wanted||0;
    // Slots: four lines per station, then four police bulletins.
    if(wanted>=2&&wanted>heard&&now>newsAt&&say(16+Math.floor(Math.random()*4))){heard=wanted;newsAt=now+45}
    if(wanted<2)heard=0;
    if(now>talkAt&&say(station*4+said[station]%4)){said[station]++;talkAt=now+32+Math.random()*16}
    music.gain.setTargetAtTime(speech?.09:.42,now,speech?.035:.28);
    const d=15/s.bpm;
    if(next<now)next=now+.03;
    while(next<now+.45){play(station,step,next,d);step++;next+=d}
  }
  // For tests: schedules one station up to a given time without a running clock.
  function sketch(id,seconds){
    music.gain.value=.42;const d=15/stations[id].bpm;
    for(let i=0;i*d<seconds;i++)play(id,i+64*(i*d>seconds/2),i*d,d);
  }
  return {tick,tune,sketch,stations,hide(){if(inCar){inCar=false;hush();if(pill)pill.style.display='none';music.gain.setTargetAtTime(0,ctx.currentTime,.05)}}};
}
