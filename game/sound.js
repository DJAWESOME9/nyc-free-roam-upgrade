'use strict';
// Web Audio effects and two local ambience loops start on user input.
function soundEngine() {
  let ctx,master,bus,noise,wind,engine,exhaust,rotor,bladeRate,turbine,wash,
    skid,gravel,overrun,echoSend,on=false,audible=false;
  let lastTime=-1,oldSpeed=0,oldMode=-1,load=0,decel=0,gear=0,lastShift=-1;
  let lastHit=-1,lastBlast=-5,stepPhase=0,idleTimer=0;
  const limit=x=>Math.min(1,Math.max(0,x)),rnd=(a,b)=>a+Math.random()*(b-a);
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
  function motor(harmonics,hz,hicut) {
    const osc=ctx.createOscillator(),spectrum=new Float32Array([0,...harmonics]);
    osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(spectrum.length),spectrum));
    const cut=filter('lowpass',hicut,.25),level=gain(0,bus);
    osc.frequency.value=hz;osc.connect(cut);cut.connect(level);osc.start();
    return {osc,cut,level};
  }
  function texture(type,f,q,target) {
    const source=ctx.createBufferSource(),cut=filter(type,f,q),level=gain(0,target||bus);
    source.buffer=noise;source.loop=true;source.connect(cut);cut.connect(level);
    source.start(0,Math.random()*noise.duration);
    return {cut,level};
  }
  let exterior,siren,streets,pan,rain,horn,voice=null;
  const dialogue={},starts={officer:[.65,1.26,.4,1.3,1.15,1.15,1.25,.29],civilian:[1.3,.52,1.15,1.45,1.04,.56,1.51,.5]};
  function line(role,i,distance=0){
    if(!audible||!dialogue[role]||voice)return false;
    const source=ctx.createBufferSource(),level=gain(.88/(1+distance*.024),bus);
    source.buffer=dialogue[role];source.connect(level);voice=source;
    source.onended=()=>{source.disconnect();level.disconnect();if(voice===source)voice=null};
    const start=starts[role][i];
    source.start(0,3*i+start,2.9-start);
    return true;
  }
  function ambient(file,output){
    const source=new window.Audio(file);
    source.loop=true;source.preload='auto';
    const level=gain(0,output);
    ctx.createMediaElementSource(source).connect(level);
    return {source,level};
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
    for(const name of Object.keys(starts))fetch(name+'.wav').then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes)).then(b=>dialogue[name]=b).catch(()=>{});
    exterior=filter('lowpass',18000,.65);exterior.connect(bus);
    pan=ctx.createStereoPanner();pan.connect(exterior);
    siren=ambient('siren.wav',pan);streets=ambient('city.wav',exterior);
    rain=ambient('rain.wav',exterior);
    horn=ambient('horn.wav',bus);horn.source.loop=false;horn.level.gain.value=.64;
    // A single short, damped delay adds street reflections to impacts.
    echoSend=ctx.createDelay(.25);echoSend.delayTime.value=.113;
    const dark=filter('lowpass',1240,.22),echoReturn=gain(.129,bus);
    echoSend.connect(dark);dark.connect(echoReturn);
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
    if(!ctx)return;
    for(const clip of [siren,streets,rain]){
      if(audible)clip.source.play().catch(()=>{});
      else clip.source.pause();
    }
    const t=ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(audible?.573:0,t,audible?.044:.019);
    if(!audible){voice?.stop();voice=null;horn.source.pause();horn.source.currentTime=0;lastTime=-1;stepPhase=0}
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
  // Voices have finite envelopes and are disconnected when their source ends.
  function accent(type,hz,endHz,level,length,delay=0,attack=.005,q=.52,reflect=true) {
    if(!audible||level<.0001)return;
    const when=ctx.currentTime+.002+delay,end=when+length;
    const tonal=type==='sine'||type==='triangle';
    const node=tonal?ctx.createOscillator():ctx.createBufferSource();
    const env=gain(0,bus);let tone;
    if(tonal){
      node.type=type;tone=node.frequency;node.connect(env);
    }else{
      node.buffer=noise;node.loop=true;
      const cut=filter(type,hz,q);tone=cut.frequency;node.connect(cut);cut.connect(env);
    }
    if(reflect)env.connect(echoSend);
    tone.setValueAtTime(hz,when);
    tone.exponentialRampToValueAtTime(endHz,when+length*.767);
    env.gain.setValueAtTime(0,when);env.gain.linearRampToValueAtTime(level,when+attack);
    env.gain.exponentialRampToValueAtTime(level*.19,when+length*.419);
    env.gain.exponentialRampToValueAtTime(.000053,end);
    node.onended=()=>{node.disconnect();env.disconnect()};
    if(tonal)node.start(when);else node.start(when,rnd(0,noise.duration));
    node.stop(end+.009);
  }
  function hit(strength=0) {
    if(!audible||ctx.currentTime-lastHit<.074||ctx.currentTime-lastBlast<.25)return;
    lastHit=ctx.currentTime;
    const s=limit(strength),v=.132+.868*Math.sqrt(s);
    accent('sine',rnd(119,146),rnd(45,61),.202*v,.197+.237*s);
    accent('lowpass',710+378*s,116,.636*v,.224+.307*s,.002,.003);
    accent('bandpass',rnd(1062,1539),521,.21*v,.096+.129*s,.005,.003,1.032);
    if(s>.273){
      accent('triangle',rnd(184,322),89,.053*v,.154+.114*s,rnd(.023,.051));
      accent('bandpass',rnd(1789,2283),671,.135*v,.134+.17*s,.056,.003,1.95);
      accent('lowpass',441,87,.269*v,.272+.36*s,.071,.011);
    }
  }
  function blast(water=false) {
    if(!audible||ctx.currentTime-lastBlast<.58)return;
    lastBlast=ctx.currentTime;
    const wet=!!water;
    // A short pressure transient, a falling resonant body, and a filtered tail.
    accent('sine',119,36,wet?.242:.318,.827,0,.007);
    accent('sine',63,31,.149,1.34,.057,.034);
    accent('lowpass',wet?951:1725,105,wet?.569:.851,wet?.919:1.312,0,.004);
    accent('bandpass',wet?793:1517,291,.269,.37,.002,.003,.817);
    accent('lowpass',421,71,.611,1.96,.071,.048);
    accent('lowpass',694,113,.314,1.329,.193,.051);
    if(wet){
      accent('bandpass',2228,474,.416,1.622,.056,.085,.776);
      accent('lowpass',1480,330,.298,1.998,.187,.178);
      for(let i=0;i<7;i++)accent('bandpass',rnd(931,2667),347,.103,rnd(.11,.388),rnd(.19,1.138),.015,.827);
    }else{
      for(let i=0;i<5;i++)accent('bandpass',rnd(831,2485),223,rnd(.068,.142),rnd(.09,.238),rnd(.104,.853),.003,1.33);
    }
  }
  function update(p,roomSpeed) {
    if(!ctx||!on||!audible)return;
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
    const distance=p.sirenDistance??Infinity;
    // Muffle outdoor sources together. Footsteps and dialogue stay clear.
    target(exterior.frequency,indoor?950:p.mode===1?4300:18000,.18);
    const emergency=(p.wanted||p.emsSiren)&&distance<200;
    target(siren.level.gain,emergency?(indoor?.18:p.mode===1?.65:.78)/(1+(distance/48)**2):0,.085);
    target(pan.pan,Math.max(-1,Math.min(1,p.sirenPan||0)),.1);
    const wet=p.weather==='Rain';
    target(rain.level.gain,wet?(indoor?.65:p.mode===2?.8:p.mode===1?3.7:5):0,.3);
    target(streets.level.gain,indoor?.04:p.mode===2?.025:p.mode===1?.13:.24,.36);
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
    level(gravel,grounded?(.104+.162*skidAmount)*limit(spd/15):0,.081);
    target(gravel.cut.frequency,179+spd*8.419,.116);
    level(overrun,movingCar&&!electric?(.021+.251*decel)*limit(spd/8.2):0,.094);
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
    level(wind,roomSpeed!=null?0:walking?.064+spd*.007:flying?.084+spd*.00196:movingCar?.039+spd*.00267:0,.12);
    if((roomSpeed!=null||walking&&p.grounded!==false)&&spd>.436){
      stepPhase+=dt*Math.min(3.73,.864+spd*.541);
      if(stepPhase>=1){
        stepPhase-=1;
        accent('lowpass',rnd(279,406),114,.194,.129,0,.006,.431,false);
        accent('bandpass',rnd(912,1374),382,.057,.084,.015,.004,1.123,false);
      }
    }else stepPhase=0;
    lastMotor=motor;oldMode=p.mode;oldSpeed=spd;lastTime=time;
  }
  function honk(){
    if(!audible||!horn||(!horn.source.paused&&horn.source.currentTime<.33))return;
    horn.source.currentTime=0;
    horn.source.play().catch(()=>{});
  }
  return {volume,update,toggle,hit,blast,honk,line};
}
