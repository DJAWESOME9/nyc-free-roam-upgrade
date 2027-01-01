'use strict';
function bulletSurface(part){
  if(part==='Tire punctured')return 'rubber';
  if(part==='Glass shattered'||part==='Glass cracked')return 'glass';
  if(part==='Medic hit'||part==='Officer hit'||part==='Shattered pane')return null;
  return 'metal';
}
// Web Audio effects and two local ambience loops start on user input.
// Decoded voices are the biggest audio cost. Phones keep them at 22 kHz.
(()=>{
  const Off=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const Base=window.AudioContext||window.webkitAudioContext;
  if(!Off||!Base||!matchMedia('(pointer:coarse)').matches)return;
  const small=new Off(1,1,22050),decode=small.decodeAudioData.bind(small);
  Base.prototype.decodeAudioData=decode;
})();
function soundEngine(cityAudio, soundBlocked, soundSpace, soundSurface, activityVolume) {
  let ctx,master,bus,noise,wind,engine,exhaust,rotor,bladeRate,turbine,wash,
    skid,gravel,overrun,echoSend,on=false,audible=false;
  let lastTime=-1,oldSpeed=0,oldMode=-1,load=0,decel=0,gear=0,lastShift=-1;
  let lastHit=-1,lastCrash=-1,lastBlast=-5,stepPhase=0,idleTimer=0;
  let nextStreetCue=0,streetCues=[];
  let roomEcho,stepEcho,quietEcho,activeEcho=null;
  const roomEchoes={};
  const surfaces={
    pavement:{step:[350,114,.194,.129,1120,382,.057],tire:[179,8.4,.104,.861]},
    grass:{step:[225,86,.13,.155,670,258,.035],tire:[105,5.8,.064,.55]},
    gravel:{step:[410,138,.148,.16,1840,580,.115],tire:[325,14.8,.16,1.12]},
    puddle:{step:[285,92,.155,.162,2250,690,.136],tire:[610,21.6,.175,.63]}
  };
  const surfaceAt=point=>surfaces[point.surface??soundSurface?.(point)]??surfaces.pavement;
  const limit=x=>Math.min(1,Math.max(0,x)),rnd=(a,b)=>a+Math.random()*(b-a);
  function doppler(source,listener,velocity=source){
    if(!source||!listener)return 1;
    const x=source.x-listener.x,y=source.y-listener.y,z=source.z-listener.z;
    const distance=Math.max(2,Math.hypot(x,y,z));
    const radial=v=>(x*(v.vx||0)+y*(v.vy||0)+z*(v.vz||0))/distance;
    // Use a lower effective speed of sound so the shift is audible at city driving speeds.
    const soundSpeed=180;
    return Math.max(.77,Math.min(1.29,(soundSpeed+radial(listener))/Math.max(soundSpeed/2,soundSpeed+radial(velocity))));
  }
  const shiftPoints=[12.8,21.5,31.7,44.1,58.4,81.3];
  // Pitch ratio, gear spacing, exhaust mix and intake brightness by garage slot.
  const motors=[
    [1,1,1,1],[1.17,1.1,.91,1.19],[.84,.94,1.16,.79],[1.26,.89,.64,1.13],
    [.73,1.04,1.75,.87],[.92,1.08,.48,.72],[.78,.83,1.34,.82],[1.21,.96,.83,1.16],
    [1,1,0,.61],[1.37,1.23,1.24,1.28]
  ];
  const fleet={bus:[.59,.62,1.48,.66],tow:[.64,.71,1.43,.71],truck:[.68,.77,1.4,.73],van:[.82,.8,1.05,.87]};
  let lastMotor=null;
  function gain(value,to) {
    const node=ctx.createGain();node.gain.value=value;if(to)node.connect(to);return node;
  }
  function filter(type,f,q) {
    const node=ctx.createBiquadFilter();node.type=type;node.frequency.value=f;node.Q.value=q;return node;
  }
  function motor(harmonics,hz,hicut,output=bus) {
    const osc=ctx.createOscillator(),spectrum=new Float32Array([0,...harmonics]);
    osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(spectrum.length),spectrum));
    const cut=filter('lowpass',hicut,.25),level=gain(0,output);
    osc.frequency.value=hz;osc.connect(cut);cut.connect(level);osc.start();
    return {osc,cut,level};
  }
  function texture(type,f,q,target) {
    const source=ctx.createBufferSource(),cut=filter(type,f,q),level=gain(0,target||bus);
    source.buffer=noise;source.loop=true;source.connect(cut);cut.connect(level);
    source.start(0,Math.random()*noise.duration);
    return {source,cut,level};
  }
  let exterior,siren,streets,pan,rain,horn,voice=null,radio=null,cast=null;
  const dialogue={},starts={officer:[.65,1.26,.4,1.3,1.15,1.15,1.25,.29],civilian:[1.3,.52,1.15,1.45,1.04,.56,1.51,.5]};
  const playerGroups={cashier:0,pedestrian:8,cash:16,escape:24},playerTakes={},lastPlayerTake={};
  const remoteVoices=new Map(),spatialTails=new Map();
  const worldEngines=new Map(),worldSteps=new Map();
  // Player cues start on three-second boundaries. Allow a short tail before a reply.
  const playerLengths=[
    1.7,2.1,2.5,2.5,1.45,2.4,1.5,1.8,
    1.55,1.1,1.7,1.65,1.25,1.75,1.3,1.25,
    1.3,.98,2.13,1.4,1.27,.92,1.2,1.58,
    1.03,1.35,2.11,1.31,1.81,2.41,1.84,2.19
  ];
  function playVoice(role,offset,duration,distance,after,origin,listener){
    if(!audible||!dialogue[role]||voice)return false;
    const output=origin?spatialTail(origin,listener,duration,.23):bus;
    const source=ctx.createBufferSource(),level=gain(.88/(1+distance*.024),output);
    if(!origin)level.connect(quietEcho);
    source.buffer=dialogue[role];source.connect(level);voice=source;
    source.onended=()=>{
      source.disconnect();level.disconnect();
      if(voice===source){voice=null;after?.()}
    };
    source.start(0,offset,duration);
    return true;
  }
  let walkerSpeech=null,nextWalkerVoice=0;
  const walkerVoices=new WeakMap();
  function stopWalkerLine(){
    if(!walkerSpeech)return;
    walkerSpeech.source.stop();
    walkerSpeech=null;
  }
  function walkerLevel(origin,listener,strong,conversation){
    return origin?(conversation?.63:strong?.94:.76)*distanceGain(origin,listener,conversation?14:13,9):0;
  }
  function walkerLine(cue,strong,speaker,position,listener,conversation=false){
    if(!audible||document.hidden||!dialogue['walker-voices']||conversation&&walkerSpeech&&!walkerSpeech.conversation)return 0;
    const origin=position(),volume=walkerLevel(origin,listener,strong,conversation);
    if(volume<=0)return 0;
    stopWalkerLine();
    // The bump and conversation sections each store four voices in the same order.
    let take=walkerVoices.get(speaker);
    if(take===undefined){take=nextWalkerVoice++%4;walkerVoices.set(speaker,take)}
    const output=spatialOutput(origin,listener,.12);
    const level=gain(volume,output.stereo),source=ctx.createBufferSource();
    source.buffer=dialogue['walker-voices'];source.connect(level);
    walkerSpeech={source,level,output,position,strong,conversation};
    source.onended=()=>{
      source.disconnect();level.disconnect();disconnectSpatialOutput(output);
      if(walkerSpeech?.source===source)walkerSpeech=null;
    };
    const duration=conversation?2.6:3;
    const offset=conversation?120+(take*8+cue)*duration:(take*10+cue)*duration;
    source.start(0,offset,duration);
    return duration;
  }
  function line(role,i,distance=0,origin,listener){
    // The four driver takes start on 3.75-second boundaries.
    if(role==='ticket')return playVoice(role,i===0?0:4.8,i===0?4:4,distance,undefined,origin,listener);
    if(role==='driver')return playVoice(role,3.75*(i+4*Math.floor(Math.random()*3)),3.5,distance,undefined,origin,listener);
    // The extra witness shouts sit after the three original civilian banks.
    if(role==='civilian'&&i>=8)return playVoice(role,72+3*(i-8),2.95,distance,undefined,origin,listener);
    // Every cue has three takes: the original, then two more laid out in the same order.
    const again=Math.floor(Math.random()*3),start=again?0:starts[role][i];
    i+=8*again;
    return playVoice(role,3*i+start,2.9-start,distance,undefined,origin,listener);
  }
  let clerkSpeech=null;
  function clerkLine(event,take){
    if(!audible||!dialogue['store-clerk'])return;
    clerkSpeech?.stop();
    const source=ctx.createBufferSource(),level=gain(.86,bus);
    source.buffer=dialogue['store-clerk'];
    source.connect(level);clerkSpeech=source;
    source.onended=()=>{
      source.disconnect();level.disconnect();
      if(clerkSpeech===source)clerkSpeech=null;
    };
    const slot={threat:0,hit:2,down:4}[event]+take;
    source.start(0,slot*3,3);
  }
  function playerLine(group,after){
    const share=cityAudio?.connected;
    if(!audible&&!share)return false;
    const takes=playerTakes[group]??=[];
    if(!takes.length)for(let i=0;i<8;i++)takes.push(playerGroups[group]+i);
    let index=Math.floor(Math.random()*takes.length);
    if(takes[index]===lastPlayerTake[group])index=(index+1)%takes.length;
    const take=takes[index];
    const played=playVoice('player',take*3,playerLengths[take],0,after);
    if(!played&&!share)return false;
    takes.splice(index,1);
    lastPlayerTake[group]=take;
    if(share)cityAudio.speak(take);
    return played;
  }
  function distanceGain(origin,listener,outdoors,indoors,position=origin){
    if(!listener||(origin.room??null)!==listener.room)return 0;
    const range=origin.room?indoors:outdoors;
    if(!range)return 0;
    const distance=Math.hypot(position.x-listener.x,position.y-listener.y,position.z-listener.z);
    return Math.max(0,1-distance/range)**2;
  }
  function stereoPosition(origin,listener){
    if(!listener||!Number.isFinite(listener.rightX)||!Number.isFinite(listener.rightZ))return 0;
    const x=origin.x-listener.x,z=origin.z-listener.z;
    return .94*(x*listener.rightX+z*listener.rightZ)/Math.max(1,Math.hypot(x,z));
  }
  function selectEcho(space){
    if(space===activeEcho)return;
    activeEcho=space;
    for(const [name,{input,wet}] of Object.entries(roomEchoes)){
      input.gain.setTargetAtTime(name===space?1:0,ctx.currentTime,.06);
      wet.gain.setTargetAtTime(name===space?1:0,ctx.currentTime,.13);
    }
  }
  function reflectionLevel(origin,listener,weight){
    return activeEcho&&listener&&(origin.room??null)===listener.room&&soundSpace?.(origin)===activeEcho?weight:0;
  }
  function spatialOutput(origin,listener,weight=.18,reflect=false){
    const stereo=ctx.createStereoPanner();
    const blocked=!!soundBlocked?.(origin,listener);
    const cutoff=filter('lowpass',blocked?820:20000,.38),level=gain(blocked?.43:1,bus);
    const send=gain(reflectionLevel(origin,listener,weight),roomEcho);
    stereo.pan.value=stereoPosition(origin,listener);
    stereo.connect(cutoff);cutoff.connect(level);
    level.connect(send);
    if(reflect)level.connect(echoSend);
    return {stereo,cutoff,level,send,weight,nextCheck:ctx.currentTime+.12};
  }
  function updateSpatialOutput(output,origin,listener,time){
    output.stereo.pan.setTargetAtTime(stereoPosition(origin,listener),time,.055);
    // The mix follows movement each frame, but geometry probes run at a lower rate.
    if(time<output.nextCheck)return;
    output.nextCheck=time+.12;
    const blocked=!!soundBlocked?.(origin,listener);
    output.cutoff.frequency.setTargetAtTime(blocked?820:20000,time,.085);
    output.level.gain.setTargetAtTime(blocked?.43:1,time,.085);
    output.send.gain.setTargetAtTime(reflectionLevel(origin,listener,output.weight),time,.08);
  }
  function disconnectSpatialOutput({stereo,cutoff,level,send}){
    stereo.disconnect();cutoff.disconnect();level.disconnect();send.disconnect();
  }
  function spatialTail(origin,listener,length,weight,reflect=false){
    const output=spatialOutput(origin,listener,weight,reflect);
    spatialTails.set(output,{origin:{x:origin.x,y:origin.y,z:origin.z,room:origin.room},until:ctx.currentTime+length+.04});
    return output.stereo;
  }
  function clearSpatialTails(){
    for(const output of spatialTails.keys())disconnectSpatialOutput(output);
    spatialTails.clear();
  }
  function clearRemoteVoices(){
    for(const {source} of remoteVoices.values())source.stop();
    remoteVoices.clear();
  }
  function remoteLine(origin,listener){
    if(!origin){clearRemoteVoices();return false}
    if(!audible||!dialogue.player||remoteVoices.has(origin.speaker)||remoteVoices.size>=4||
       !Number.isInteger(origin.take)||!playerLengths[origin.take])return false;
    const volume=.66*distanceGain(origin,listener,55,18);
    if(!(volume>0))return false;
    const output=spatialOutput(origin,listener,.23);
    const source=ctx.createBufferSource(),level=gain(volume,output.stereo);
    source.buffer=dialogue.player;source.connect(level);
    remoteVoices.set(origin.speaker,{source,level,origin,output});
    source.onended=()=>{
      source.disconnect();level.disconnect();disconnectSpatialOutput(output);
      if(remoteVoices.get(origin.speaker)?.source===source)remoteVoices.delete(origin.speaker);
    };
    source.start(0,origin.take*3,playerLengths[origin.take]);
    return true;
  }
  function updateSpatialVoices(listener){
    if(!ctx)return;
    selectEcho(audible?(soundSpace?.(listener)??null):null);
    const time=ctx.currentTime;
    if(walkerSpeech){
      const {position,level,output,strong,conversation}=walkerSpeech,origin=position();
      level.gain.setTargetAtTime(walkerLevel(origin,listener,strong,conversation),time,.065);
      if(origin&&(origin.room??null)===listener?.room)updateSpatialOutput(output,origin,listener,time);
    }
    for(const [output,{origin,until}] of spatialTails){
      if(time>=until){disconnectSpatialOutput(output);spatialTails.delete(output)}
      else updateSpatialOutput(output,origin,listener,time);
    }
    for(const {origin,level,output} of remoteVoices.values()){
      const position=origin.room?origin:cityAudio?.voiceSource(origin.speaker)??origin;
      level.gain.setTargetAtTime(.66*distanceGain(origin,listener,55,18,position),time,.06);
      updateSpatialOutput(output,position,listener,time);
    }
  }
  function ambient(file,output){
    const source=new window.Audio(file);
    source.loop=true;source.preload='auto';
    const level=gain(0,output);
    ctx.createMediaElementSource(source).connect(level);
    return {source,level};
  }
  function buildRoomEcho(taps,cutoff,feedback){
    const input=gain(0),wet=gain(0,bus);
    const damp=filter('lowpass',cutoff,.5);
    roomEcho.connect(input);input.connect(damp);
    for(const [i,[seconds,strength,side]] of taps.entries()){
      const delay=ctx.createDelay(.5),stereo=ctx.createStereoPanner();
      delay.delayTime.value=seconds;stereo.pan.value=side;
      damp.connect(delay);delay.connect(stereo);stereo.connect(gain(strength,wet));
      if(i===taps.length-1){
        const tail=filter('lowpass',cutoff*.55,.5);
        delay.connect(tail);tail.connect(gain(feedback,delay));
      }
    }
    return {input,wet};
  }
  function start() {
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return false;
    ctx=new Audio();
    master=gain(0,ctx.destination);
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-13;limiter.knee.value=8;limiter.ratio.value=5.5;
    limiter.attack.value=.003;limiter.release.value=.162;
    limiter.connect(master);
    bus=filter('highpass',28,.34);bus.connect(limiter);
    for(const name of [...Object.keys(starts),'driver','player','horn','ticket','walker-voices','ferry-guard','store-clerk']){
      fetch(name+'.wav'+(name==='civilian'?'?v=dialogue2':name==='player'?'?v=2':name==='walker-voices'?'?v=chatter2':'?v=3')).then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes)).then(b=>dialogue[name]=b).catch(()=>{});
    }
    if(typeof carRadio==='function')radio=carRadio(ctx,bus);
    if(typeof castVoice==='function')cast=castVoice(ctx,bus,()=>!!voice||!!activitySource);
    exterior=filter('lowpass',18000,.65);exterior.connect(bus);
    pan=ctx.createStereoPanner();pan.connect(exterior);
    siren=ambient('siren.wav',pan);streets=ambient('city.wav',exterior);
    siren.source.preservesPitch=false;
    rain=ambient('rain.wav',exterior);
    horn=ambient('horn.wav',bus);horn.source.loop=false;horn.level.gain.value=.64;
    // A single short, damped delay adds street reflections to impacts.
    echoSend=ctx.createDelay(.25);echoSend.delayTime.value=.113;
    const dark=filter('lowpass',1240,.22),echoReturn=gain(.129,bus);
    echoSend.connect(dark);dark.connect(echoReturn);
    roomEcho=gain(1);stepEcho=gain(.76,roomEcho);quietEcho=gain(.19,roomEcho);
    roomEchoes.tunnel=buildRoomEcho([[.087,.42,-.25],[.176,.24,.27],[.31,.16,-.13]],2650,.38);
    roomEchoes.hall=buildRoomEcho([[.047,.29,.27],[.088,.23,-.25],[.151,.15,.19],[.229,.12,-.16]],3850,.33);
    horn.level.connect(quietEcho);
    noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*3.18),ctx.sampleRate);
    const wave=noise.getChannelData(0);let previous=0;
    for(let i=0;i<wave.length;i++){
      const sample=Math.random()*2-1;
      wave[i]=sample*.764+previous*.236;previous=sample;
    }
    wind=texture('lowpass',470,.24);
    gravel=texture('bandpass',244,.861);
    overrun=texture('bandpass',514,.885);
    skid=texture('bandpass',920,4.73);
    engine=motor([.69,.91,-.316,.34,-.152,.202,.089,-.095,.094,.022,.057],43,530);
    exhaust=motor([.98,.15,.328,-.19,.079],84,540);
    engine.level.connect(quietEcho);exhaust.level.connect(quietEcho);
    rotor=motor([.82,.237,.577,-.18,.214,-.117,.062,.045],42,371);
    turbine=motor([.51,.835,.158,.07],147,621);
    // The blade pulse modulates *before* the helicopter volume, so it cannot
    // bleed through the master mute when walking, driving or after a crash.
    const chop=gain(.62),rotorBus=gain(0,bus);
    chop.connect(rotorBus);wash=texture('lowpass',540,.417,chop);
    wash.level.gain.value=.424;wash.out=rotorBus;
    bladeRate=ctx.createOscillator();bladeRate.type='sine';bladeRate.frequency.value=20;
    const depth=gain(.367);bladeRate.connect(depth);depth.connect(chop.gain);bladeRate.start();
    return true;
  }
  function volume(p) {
    audible=!!(ctx&&on&&!p.paused&&!document.hidden);
    activityVolume?.(audible);
    if(!ctx)return;
    for(const clip of [siren,streets,rain]){
      if(audible)clip.source.play().catch(()=>{});
      else clip.source.pause();
    }
    const t=ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(audible?(p.mapOpen?.14:.573):0,t,audible?.044:.019);
    if(!audible){clerkSpeech?.stop();clerkSpeech=null;stopWalkerLine();stopActivityVoice();cast?.stop();selectEcho(null);voice?.stop();voice=null;clearRemoteVoices();clearSpatialTails();clearWorldSounds();horn.source.pause();horn.source.currentTime=0;lastTime=-1;stepPhase=0}
  }
  function toggle(p) {
    if(!ctx)try{if(!start())return false}catch(_){ctx=null;return false}
    on=!on;clearTimeout(idleTimer);
    if(on){
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
      lastTime=-1;oldMode=-1;volume(p);update(p);
    }else{
      volume(p);
      idleTimer=setTimeout(()=>{if(!on&&ctx.state==='running')ctx.suspend().catch(()=>{})},1900);
    }
    return on;
  }
  function wake(){if(on&&ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})}
  // Voices have finite envelopes and are disconnected when their source ends.
  function accent(type,hz,endHz,level,length,delay=0,attack=.005,q=.52,reflect=true,output=bus,foot=false) {
    if(!audible||level<.0001)return;
    const when=ctx.currentTime+.002+delay,end=when+length;
    const tonal=type==='sine'||type==='triangle';
    const node=tonal?ctx.createOscillator():ctx.createBufferSource();
    const env=gain(0,output);let tone,shaping;
    if(tonal){
      node.type=type;tone=node.frequency;node.connect(env);
    }else{
      node.buffer=noise;node.loop=true;
      shaping=filter(type,hz,q);tone=shaping.frequency;node.connect(shaping);shaping.connect(env);
    }
    if(output===bus){
      if(reflect){env.connect(echoSend);env.connect(roomEcho)}
      if(foot)env.connect(stepEcho);
    }
    tone.setValueAtTime(hz,when);
    tone.exponentialRampToValueAtTime(endHz,when+length*.767);
    env.gain.setValueAtTime(0,when);env.gain.linearRampToValueAtTime(level,when+attack);
    env.gain.exponentialRampToValueAtTime(level*.19,when+length*.419);
    env.gain.exponentialRampToValueAtTime(.000053,end);
    node.onended=()=>{node.disconnect();shaping?.disconnect();env.disconnect()};
    if(tonal)node.start(when);else node.start(when,rnd(0,noise.duration));
    node.stop(end+.009);
  }
  function hit(strength=0) {
    if(!audible||ctx.currentTime-lastHit<.074||ctx.currentTime-lastBlast<.25)return;
    lastHit=ctx.currentTime;
    impactSound(strength,1);
  }
  // Crack frequency, body filter, bass resonance, decay, level and action pitch.
  const weaponSounds={
    2:[3650,1050,133,.12,.76,2640], // Pistol
    3:[3000,840,105,.195,.98,1790], // Revolver
    4:[5100,1570,172,.084,.54,3540], // SMG
    5:[5800,1880,138,.147,.85,2930], // Rifle
    6:[2370,715,76,.278,1.08,1220], // Shotgun
    7:[6800,1230,98,.238,1.04,1920], // Sniper
    9:[4120,1210,153,.10,.67,3210], // Dual pistols
    10:[5450,1450,118,.118,.79,3100], // Burst carbine
    11:[4410,970,91,.174,.92,2270], // LMG
    13:[3850,1240,83,.16,.88,1670] // Aircraft guns
  };
  function gunshot(origin,listener,strength=.65,delay=0,weapon=2){
    const volume=distanceGain(origin,listener,125,28);
    if(!audible||volume<=.001)return;
    const [crack,body,bass,decay,weight,action]=weaponSounds[weapon]??weaponSounds[2];
    const v=volume*limit(strength/.8)*weight,pitch=rnd(.96,1.04);
    const output=spatialTail(origin,listener,.52+delay,.95,true);
    const presence=.4+.6*Math.sqrt(volume);
    accent('highpass',crack*pitch,crack*.63,.76*v*presence,.026+decay*.19,delay,.0008,.65,true,output);
    accent('lowpass',body*pitch,body*.24,.83*v,decay,delay+.002,.0018,.7,true,output);
    accent('sine',bass*pitch,bass*.46,.23*v,decay*.87,delay+.001,.0025,.52,true,output);
    accent('bandpass',action*pitch,action*.74,.16*v*presence,.049,delay+.023+decay*.14,.0018,2.9,true,output);
    if(weapon===6||weapon===7)accent('lowpass',460,116,.27*v,decay*1.21,delay+.026,.009,.61,true,output);
  }
  function glassTick(level,output=bus,delay=0,scale=1){
    accent('highpass',4400,2390,.32*level,.077*scale,delay,.001,.62,true,output);
    for(let i=0;i<4;i++){
      const hz=rnd(2700,6900);
      accent('bandpass',hz,hz*.88,.15*level,rnd(.036,.081)*scale,delay+i*.019*scale,.0018,5,true,output);
    }
  }
  function policeRadio(origin,listener){
    if(!audible)return;
    const level=distanceGain(origin,listener,80,18);
    if(level<=.001)return;
    const output=spatialTail(origin,listener,.32,.24);
    accent('bandpass',1720,1090,.17*level,.185,0,.002,2.8,false,output);
    accent('sine',1180,1140,.048*level,.052,0,.002,.52,false,output);
    accent('sine',1520,1440,.036*level,.057,.165,.002,.52,false,output);
  }
  function bulletImpact(origin,listener,surface,power){
    if(!audible||power<=0)return;
    const volume=distanceGain(origin,listener,54,21);
    if(volume<=.001)return;
    const output=spatialTail(origin,listener,.31,.48,true);
    const v=volume*(.28+.72*Math.sqrt(limit(power/52)));
    if(surface==='glass'){glassTick(v,output);return}
    if(surface==='metal'){
      const bell=rnd(1960,2630);
      accent('bandpass',4800,1270,.31*v,.071,0,.00085,1.82,true,output);
      accent('sine',bell,bell*.985,.068*v,.157,.002,.0013,.52,true,output);
      accent('sine',bell*1.48,bell*1.46,.031*v,.087,.004,.002,.52,true,output);
      return;
    }
    if(surface==='rubber'){
      accent('bandpass',1130,510,.29*v,.093,0,.003,.91,true,output);
      accent('lowpass',354,119,.19*v,.069,0,.003,.55,true,output);
      return;
    }
    accent('bandpass',rnd(1460,2210),570,.28*v,.088,0,.0016,.86,true,output);
    accent('lowpass',570,173,.24*v,.11,.002,.002,.62,true,output);
  }
  function garbageImpact(kind,origin,listener,speed){
    if(!audible||document.hidden)return;
    const volume=distanceGain(origin,listener,kind==='lid'?44:56,15);
    if(volume<=.001)return;
    const output=spatialTail(origin,listener,.34,.29,true);
    if(kind==='lid'){
      const v=volume*(.06+.94*limit(speed/7)**.85),ring=rnd(740,890);
      accent('bandpass',rnd(3550,4800),1820,.24*v,.036,0,.001,2.4,false,output);
      accent('sine',ring,ring*.98,.19*v,.24,0,.001,.52,false,output);
      accent('sine',ring*1.73,ring*1.72,.12*v,.139,.001,.0015,.52,false,output);
      accent('sine',ring*2.91,ring*2.89,.064*v,.085,.002,.0015,.52,false,output);
      return;
    }
    const v=volume*(.34+.66*limit(speed/24));
    accent('lowpass',980,190,.47*v,.121,0,.002,.72,false,output);
    accent('bandpass',rnd(2150,2850),570,.46*v,.092,0,.001,1.21,false,output);
    accent('bandpass',rnd(2850,3700),1070,.26*v,.102,.031,.002,1.8,false,output);
    accent('triangle',rnd(326,391),183,.11*v,.123,.004,.002,.52,false,output);
    accent('highpass',3700,1310,.115*v,.143,.059,.004,.7,false,output);
  }
  function crashImpact(speed,slide=0,glass=0,wet=false){
    if(!audible||ctx.currentTime-lastCrash<.075)return;
    lastCrash=ctx.currentTime;
    const severity=limit((speed-1)/52),weight=severity**.76;
    const level=.075+.925*weight,grind=limit(slide/22);
    accent('lowpass',wet?530:1170-480*weight,90,.72*level,.10+.40*weight,0,.002,.65);
    accent('sine',141-53*weight,64-26*weight,.28*level,.13+.43*weight,0,.003);
    accent('bandpass',wet?580:2050-660*weight,570-320*weight,.34*level,.076+.16*weight,.003,.0017,1.4);
    if(wet){
      accent('bandpass',1930,440,.53*level,.24+.44*weight,.016,.014,.81);
    }else{
      if(grind>.15)accent('bandpass',2870,520,.34*level*grind,.13+.45*grind,.021,.012,2.1);
      if(weight>.27)accent('lowpass',427,75,.40*level,.25+.46*weight,.045,.009,.68);
      if(glass>.35)glassTick(level*glass,bus,.019,1.35);
    }
  }
  function impactSound(strength,volume,delay=0,output=bus){
    const s=limit(strength),v=(.132+.868*Math.sqrt(s))*volume;
    accent('sine',rnd(119,146),rnd(45,61),.202*v,.197+.237*s,delay,.005,.52,true,output);
    accent('lowpass',710+378*s,116,.636*v,.224+.307*s,delay+.002,.003,.52,true,output);
    accent('bandpass',rnd(1062,1539),521,.21*v,.096+.129*s,delay+.005,.003,1.032,true,output);
    if(s>.273){
      accent('triangle',rnd(184,322),89,.053*v,.154+.114*s,delay+rnd(.023,.051),.005,.52,true,output);
      accent('bandpass',rnd(1789,2283),671,.135*v,.134+.17*s,delay+.056,.003,1.95,true,output);
      accent('lowpass',441,87,.269*v,.272+.36*s,delay+.071,.011,.52,true,output);
    }
  }
  function footstep(volume,output=bus,surface=surfaces.pavement){
    const [thud,tail,weight,length,texture,textureTail,detail]=surface.step;
    accent('lowpass',thud*rnd(.84,1.16),tail,weight*volume,length,0,.006,.431,false,output,true);
    accent('bandpass',texture*rnd(.82,1.18),textureTail,detail*volume,length*.68,.015,.004,1.123,false,output,true);
    if(surface===surfaces.gravel||surface===surfaces.puddle){
      accent('bandpass',texture*1.38,textureTail,detail*.34*volume,.095,.046,.004,.86,false,output,true);
    }
  }
  function stopCar({engine,tires,output},fade=0){
    for(const {source,cut,level} of [{source:engine.osc,cut:engine.cut,level:engine.level},tires]){
      level.gain.setTargetAtTime(0,ctx.currentTime,.025);
      source.onended=()=>{source.disconnect();cut.disconnect();level.disconnect()};
      source.stop(ctx.currentTime+fade);
    }
    tires.source.addEventListener('ended',()=>disconnectSpatialOutput(output),{once:true});
  }
  function clearWorldSounds(){
    for(const car of worldEngines.values())stopCar(car);
    worldEngines.clear();worldSteps.clear();
  }
  function updateWorldSounds(listener,dt,feet,traffic,officers=[]){
    if(!audible)return;
    if(!listener){clearWorldSounds();return}
    if(dt<=0)return;
    const walkers=[],cars=[];
    function addWalker(id,point,speed,position=point){
      const volume=distanceGain(point,listener,24,18,position);
      if(volume>0&&speed>.436)walkers.push({id,volume,speed,position,point});
    }
    function addCar(id,point,speed,profile,position=point){
      const volume=distanceGain(point,listener,65,0,position);
      if(volume>0)cars.push({id,volume,speed,profile,position,point,shift:doppler(position,listener,point)});
    }
    if(!listener.room){
      for(const target of feet)addWalker(target.ped,target,target.speed);
      for(const target of officers)addWalker(target.ped,target,target.speed);
      for(const car of traffic){
        if(car.vx==null||car.parked||car.hp===0||car.car?.hp===0)continue;
        addCar(car.car??car,car,Math.hypot(car.vx,car.vz),motors[0]);
      }
    }
    for(const peer of cityAudio?.soundPeers??[]){
      const position=peer.room?peer:cityAudio.voiceSource(peer.id)??peer;
      if(peer.mode===0&&peer.grounded)addWalker(peer.id,peer,Math.abs(peer.speed),position);
      if(peer.mode===1&&peer.running&&!peer.room)addCar(peer.id,peer,Math.abs(peer.speed),fleet[peer.workRig]??motors[peer.carStyle]??motors[0],position);
    }
    const steps=new Map();
    walkers.sort((a,b)=>b.volume-a.volume);
    for(const {id,volume,speed,position,point} of walkers.slice(0,8)){
      let phase=(worldSteps.get(id)??Math.random())+dt*Math.min(3.73,.864+speed*.541);
      if(phase>=1){phase%=1;footstep(.67*volume,spatialTail(position,listener,.19,.76),surfaceAt(point))}
      steps.set(id,phase);
    }
    worldSteps.clear();
    for(const [id,phase] of steps)worldSteps.set(id,phase);
    cars.sort((a,b)=>b.volume-a.volume);
    const active=new Set();
    for(const {id,volume,speed,profile,position,point,shift} of cars.slice(0,6)){
      active.add(id);
      let car=worldEngines.get(id);
      if(!car){
        const output=spatialOutput(position,listener);
        car={output,engine:motor([.69,.72,.32,.21,.1],44,430,output.stereo),tires:texture('bandpass',290,.45,output.stereo)};
        worldEngines.set(id,car);
      }
      const {engine,tires,output}=car;
      updateSpatialOutput(output,position,listener,ctx.currentTime);
      const [pitch,spacing,,brightness]=profile,rev=limit(speed/(25*spacing)),electric=profile===motors[8];
      engine.osc.frequency.setTargetAtTime((electric?92+speed*8.8:(41+rev*75)*pitch)*shift,ctx.currentTime,.085);
      engine.cut.frequency.setTargetAtTime((250+rev*720)*brightness,ctx.currentTime,.12);
      engine.level.gain.setTargetAtTime(volume*(electric?.045*limit(speed/4):.066+.049*rev),ctx.currentTime,.09);
      const [roll,rate,level,resonance]=surfaceAt(point).tire;
      tires.cut.frequency.setTargetAtTime(roll+speed*rate,ctx.currentTime,.12);
      tires.cut.Q.setTargetAtTime(resonance,ctx.currentTime,.12);
      tires.level.gain.setTargetAtTime(volume*level*.58*limit(speed/15),ctx.currentTime,.09);
    }
    for(const [id,car] of worldEngines){
      if(!active.has(id)){stopCar(car,.1);worldEngines.delete(id)}
    }
  }
  let lastVehicleHiss=-Infinity;
  function vehicleHiss(origin,listener,strength,length=1.2){
    if(!audible||length<.04||ctx.currentTime-lastVehicleHiss<.24)return;
    const volume=distanceGain(origin,listener,26,0)*strength;
    if(volume<.012)return;
    lastVehicleHiss=ctx.currentTime;
    const output=spatialTail(origin,listener,1,.07);
    const start=ctx.currentTime+.002,end=start+length;
    const source=ctx.createBufferSource(),shaping=filter('bandpass',3100,.6);
    const env=gain(0,output);
    source.buffer=noise;source.loop=true;source.connect(shaping);shaping.connect(env);
    env.gain.setValueAtTime(0,start);
    env.gain.linearRampToValueAtTime(volume*.24,start+length*.26);
    env.gain.linearRampToValueAtTime(volume*.18,start+length*.64);
    env.gain.linearRampToValueAtTime(0,end);
    source.onended=()=>{source.disconnect();shaping.disconnect();env.disconnect()};
    source.start(start,rnd(0,noise.duration));
    source.stop(end);
  }
  function blast(water=false,origin=null,listener=null) {
    if(!audible||ctx.currentTime-lastBlast<.58)return;
    const volume=origin?distanceGain(origin,listener,130,0):1;
    if(volume<.008)return;
    const output=origin?spatialTail(origin,listener,2.3,.2):bus;
    const layer=(type,from,to,level,length,delay,attack,q)=>accent(type,from,to,level*volume,length,delay,attack,q,true,output);
    lastBlast=ctx.currentTime;
    const wet=!!water;
    // A short pressure transient, a falling resonant body, and a filtered tail.
    layer('sine',119,36,wet?.242:.318,.827,0,.007);
    layer('sine',63,31,.149,1.34,.057,.034);
    layer('lowpass',wet?951:1725,105,wet?.569:.851,wet?.919:1.312,0,.004);
    layer('bandpass',wet?793:1517,291,.269,.37,.002,.003,.817);
    layer('lowpass',421,71,.611,1.96,.071,.048);
    layer('lowpass',694,113,.314,1.329,.193,.051);
    if(wet){
      layer('bandpass',2228,474,.416,1.622,.056,.085,.776);
      layer('lowpass',1480,330,.298,1.998,.187,.178);
      for(let i=0;i<7;i++)layer('bandpass',rnd(931,2667),347,.103,rnd(.11,.388),rnd(.19,1.138),.015,.827);
    }else{
      for(let i=0;i<5;i++)layer('bandpass',rnd(831,2485),223,rnd(.068,.142),rnd(.09,.238),rnd(.104,.853),.003,1.33);
    }
  }
  // Short sounds sit over the street loop and share its cabin and interior filter.
  const streetDetails=[
    // Bus air brakes, a storefront gate rattling shut, and a low train pass.
    [[.18,1.15,1850,680,.18],[.05,.14,390,210,.045]],
    [[0,.18,1690,610,.088],[.15,.15,1480,580,.068],[.28,.23,1310,420,.085],[.48,.25,540,235,.12]],
    [[0,2.6,215,100,.18],[.45,1.8,900,280,.044],[.9,.63,2080,810,.034]]
  ];
  function streetDetail(time,level){
    nextStreetCue=time+rnd(12,23);
    if(!streetCues.length)streetCues=[0,1,2];
    const index=streetCues.splice(Math.floor(Math.random()*streetCues.length),1)[0];
    const stereo=ctx.createStereoPanner();
    stereo.pan.value=(Math.random()<.5?-1:1)*rnd(.36,.82);
    stereo.connect(exterior);
    let remaining=streetDetails[index].length;
    for(const [delay,length,high,low,amount] of streetDetails[index]){
      const at=time+delay;
      const source=ctx.createBufferSource(),cut=filter('bandpass',high,.8),envelope=gain(0,stereo);
      source.buffer=noise;source.loop=true;source.connect(cut);cut.connect(envelope);
      cut.frequency.setValueAtTime(high,at);
      cut.frequency.exponentialRampToValueAtTime(low,at+length);
      envelope.gain.setValueAtTime(0,at);
      envelope.gain.linearRampToValueAtTime(level*amount,at+Math.min(.45,length*.2));
      envelope.gain.linearRampToValueAtTime(0,at+length);
      source.onended=()=>{source.disconnect();cut.disconnect();envelope.disconnect();if(!--remaining)stereo.disconnect()};
      source.start(at,rnd(0,noise.duration));
      source.stop(at+length+.01);
    }
  }
  function update(p,roomSpeed) {
    if(!ctx||!on||!audible){radio?.hide();return}
    radio?.tick(p);cast?.tick(p);
    const time=ctx.currentTime,spd=Math.min(130,Math.abs(roomSpeed??p.speed??0));
    const motor=fleet[p.workRig]||motors[p.carStyle]||motors[0];
    const [tone,spacing,tailpipe,brightness]=motor,electric=motor===motors[8];
    const roadSpeed=spd/spacing;
    const swapped=lastMotor!==motor||p.mode!==oldMode||lastTime<0||time-lastTime>.39;
    // Web Audio has its own timebase; control changes need not run faster than 60 Hz.
    if(!swapped&&time-lastTime<.015)return;
    const dt=swapped?1/60:Math.max(.001,time-lastTime);
    const movingCar=p.mode===1&&!p.disabled&&!p.crashed&&(p.damage||0)<.9999;
    const flying=p.mode===2&&!p.crashed,walking=p.mode===0;
    const target=(param,value,smooth=.073)=>param.setTargetAtTime(value,time,smooth);
    const indoor=roomSpeed!=null||document.body.classList.contains('inRoom');
    const playerSiren=movingCar&&!p.ride&&p.stolen?.cruiser&&p.stolen.siren;
    const distance=playerSiren?0:p.sirenDistance??Infinity;
    // Muffle outdoor sources together. Footsteps and dialogue stay clear.
    target(exterior.frequency,indoor?950:p.mode===1?4300:18000,.18);
    const emergency=(playerSiren||p.wanted||p.emsSiren)&&distance<200;
    const sirenPitch=emergency&&!playerSiren?doppler(p.sirenSource,cityAudio?.ride??p):1;
    const rate=siren.source.playbackRate;
    siren.source.playbackRate=swapped?sirenPitch:rate+(sirenPitch-rate)*(1-Math.exp(-dt*15));
    target(siren.level.gain,emergency?(indoor?.18:p.mode===1?.65:.78)/(1+(distance/48)**2):0,.085);
    target(pan.pan,Math.max(-1,Math.min(1,playerSiren?0:p.sirenPan||0)),.1);
    const wet=p.weather==='Rain';
    target(rain.level.gain,wet?(indoor?.65:p.mode===2?.8:p.mode===1?3.7:5):0,.3);
    target(streets.level.gain,indoor?.04:p.mode===2?.025:p.mode===1?.13:.24,.36);
    if(!nextStreetCue)nextStreetCue=time+6;
    if(time>=nextStreetCue&&!indoor&&!flying&&!emergency&&!voice&&!activitySource&&!cast?.speaking){
      streetDetail(time,p.mode===1?.54:.86);
    }
    const level=(part,v,t)=>target(part.level.gain,v,t);
    if(swapped){
      oldSpeed=spd;decel=load=stepPhase=0;
      gear=0;while(gear<5&&roadSpeed>shiftPoints[gear])gear++;
      lastShift=-1;
    }
    const dv=(spd-oldSpeed)/dt;
    const throttle=Number.isFinite(p.throttle)?Math.abs(p.throttle):limit(dv/6);
    load+=(limit(throttle)-load)*(1-Math.exp(-dt*9.21));
    decel+=(limit((-dv-1.56)/13.46)-decel)*(1-Math.exp(-dt*8.2));
    const reverse=p.speed<-.02;
    if(movingCar&&!reverse&&!electric){
      if(gear<5&&roadSpeed>shiftPoints[gear]){gear++;lastShift=time}
      else if(gear>0&&roadSpeed<shiftPoints[gear-1]*.755){gear--;lastShift=time}
    }else gear=0;
    const shift=lastShift<0?0:limit(1-(time-lastShift)/.183);
    const rev=limit(roadSpeed/(electric?90:reverse?17:shiftPoints[gear])),damage=limit(p.damage||0);
    const rpmHz=electric?92+spd*8.8:(40.5+rev*87.6+load*11.25)*tone+Math.sin(time*8.47)*(.42+damage*1.44);
    const rough=1-damage*.107*(1+Math.sin(time*13.62));
    const pressure=electric?limit(spd/4)*(.017+.019*load+.012*decel):(.058+.034*rev+.071*load)*(1-.42*shift)*rough;
    level(engine,movingCar?pressure:0,movingCar?.063:.034);
    level(exhaust,movingCar?(.016+.024*load+.022*decel)*rough*tailpipe:0,.046);
    target(engine.osc.frequency,rpmHz,.076);
    target(exhaust.osc.frequency,rpmHz*1.994+Math.sin(time*4.94)*.721,.074);
    target(engine.cut.frequency,(281+rev*519+load*476)*brightness,.088);
    target(exhaust.cut.frequency,(393+rev*477)*brightness,.075);
    const grounded=movingCar&&p.grounded!==false;
    const skidAmount=grounded?limit(Math.max(p.slip||0,p.braking?limit((spd-5)/17)*.936:0))*limit((spd-1.2)/5.5):0;
    const surface=indoor?surfaces.pavement:surfaceAt(p);
    const [roll,rollRate,rollLevel,rollQ]=surface.tire;
    // No steady road or wind noise at the wheel: paved roads stay quiet until the tyres slide.
    level(gravel,grounded?((surface===surfaces.pavement?0:rollLevel)+.162*skidAmount)*limit(spd/15):0,.081);
    target(gravel.cut.frequency,roll+spd*rollRate,.116);
    target(gravel.cut.Q,rollQ,.116);
    level(overrun,movingCar&&!electric?.251*decel*limit(spd/8.2):0,.094);
    target(overrun.cut.frequency,167+rev*441,.106);
    level(skid,.369*Math.pow(skidAmount,1.24),skidAmount>.215?.029:.067);
    target(skid.cut.frequency,731+rev*472+61*Math.sin(time*9.7)+31*Math.sin(time*17.41),.031);
    const hover=1-limit((p.clearance||0)/17),lift=limit(Math.abs(p.vy||0)/33);
    const bladeHz=20.66+spd*.021+lift*1.42+.117*Math.sin(time*3.327);
    target(bladeRate.frequency,bladeHz,.132);
    target(rotor.osc.frequency,bladeHz*2.018,.133);
    target(turbine.osc.frequency,162.2+spd*.536+lift*18.39,.137);
    level(rotor,flying?.117+lift*.017+hover*.019:0,flying?.121:.029);
    level(turbine,flying?.021+lift*.009:0,flying?.137:.027);
    target(wash.out.gain,flying?.837+hover*.344:0,flying?.084:.032);
    target(wash.cut.frequency,481+hover*351+spd*4.075,.117);
    target(wind.cut.frequency,330+spd*11.57+.44*Math.min(514,Math.max(0,p.y||0)),.163);
    level(wind,roomSpeed!=null?0:walking?.064+spd*.007:flying?.084+spd*.00196:0,.12);
    if((roomSpeed!=null||walking&&p.grounded!==false)&&spd>.436){
      stepPhase+=dt*Math.min(3.73,.864+spd*.541);
      if(stepPhase>=1){
        stepPhase-=1;
        footstep(1,bus,surface);
      }
    }else stepPhase=0;
    lastMotor=motor;oldMode=p.mode;oldSpeed=spd;lastTime=time;
  }
  function honk(){
    if(!audible||!horn||(!horn.source.paused&&horn.source.currentTime<.33))return;
    horn.source.currentTime=0;
    horn.source.play().catch(()=>{});
  }
  function remoteHorn(origin,listener){
    if(!audible||!dialogue.horn)return;
    const volume=distanceGain(origin,listener,65,0);
    if(!(volume>0))return;
    const output=spatialTail(origin,listener,dialogue.horn.duration,.25);
    const source=ctx.createBufferSource(),level=gain(.64*volume,output);
    source.buffer=dialogue.horn;source.connect(level);
    source.onended=()=>{source.disconnect();level.disconnect()};
    source.start();
  }
  const activityBuffers=new Map();
  let activitySource=null,activityCue=0;
  function stopActivityVoice(){
    activityCue++;
    activitySource?.stop();activitySource=null;
  }
  function activityVoice(folder,id){
    if(!audible)return;
    const path=folder+'/'+id+'.wav?v=kokoro1';
    stopActivityVoice();cast?.stop();
    const cue=activityCue;
    if(!activityBuffers.has(path)){
      activityBuffers.set(path,fetch(path).then(response=>{
        if(!response.ok)throw Error('Activity dialogue unavailable');
        return response.arrayBuffer();
      }).then(bytes=>ctx.decodeAudioData(bytes)).catch(()=>{activityBuffers.delete(path);return null}));
    }
    activityBuffers.get(path).then(buffer=>{
      if(!buffer||!audible||cue!==activityCue)return;
      cast?.stop();
      const source=ctx.createBufferSource(),level=ctx.createGain();
      source.buffer=buffer;level.gain.value=.86;source.connect(level);level.connect(bus);
      activitySource=source;
      source.onended=()=>{source.disconnect();level.disconnect();if(activitySource===source)activitySource=null};
      source.start();
    });
  }
  const fareVoice=id=>activityVoice('fare-voice',id);
  const pickpocketVoice=id=>activityVoice('pickpocket-voice',id);
  const tune=()=>audible&&radio?radio.tune():null;
  function say(who,text){
    if(!audible||!cast)return 0;
    const duration=cast.say(who,text);
    if(duration)stopActivityVoice();
    return duration;
  }
  const react=kind=>!!(audible&&cast&&cast.react(kind));
  function lockClick(){
    if(on&&ctx&&bus)accent('triangle',1420,730,.075,.075,0,.004);
  }
  function doorRip(){
    if(!audible)return;
    // Metallic latch pop, hurried hinge swing, and bang against the check strap.
    accent('bandpass',2280,680,.28,.075,0,.0018,2.1);
    accent('triangle',690,260,.16,.065,0,.0015);
    accent('bandpass',1080,460,.15,.22,.035,.018,1.9);
    accent('lowpass',620,95,.36,.16,.24,.003,.8);
    accent('sine',118,52,.22,.15,.24,.004);
  }
  function bodyThud(strength=.85){
    if(!audible)return;
    const v=limit(strength);
    accent('lowpass',460,82,.56*v,.22,0,.004,.65);
    accent('sine',112,44,.34*v,.19,0,.005);
    accent('bandpass',1340,420,.26*v,.16,.018,.006,1.1);
    accent('highpass',2600,1150,.11*v,.24,.032,.01,.7);
  }
  function scuffle(strength=.65){
    if(!audible)return;
    const v=limit(strength);
    accent('bandpass',1180,490,.19*v,.12,0,.006,1.4);
    accent('lowpass',480,150,.16*v,.10,.01,.005,.7);
  }
  function smashGlass(){if(on&&ctx&&bus)glassTick(.83)}
  let ferryGuardSource;
  function ferryGuard(line,origin,listener){
    if(line>0&&voice&&voice===ferryGuardSource){voice.stop();voice=null}
    const played=playVoice('ferry-guard',line*4,4,Math.hypot(listener.x-origin.x,listener.z-origin.z),
      ()=>{ferryGuardSource=null},origin,listener);
    if(played)ferryGuardSource=voice;
    return played;
  }
  return {vehicleHiss,ferryGuard,walkerLine,clerkLine,lockClick,doorRip,bodyThud,scuffle,smashGlass,say,react,fareVoice,pickpocketVoice,tune,volume,update,toggle,wake,hit,gunshot,policeRadio,bulletImpact,garbageImpact,crashImpact,blast,honk,remoteHorn,line,playerLine,remoteLine,updateSpatialVoices,updateWorldSounds};
}
