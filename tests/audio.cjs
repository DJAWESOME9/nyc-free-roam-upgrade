module.exports=async function(page,assert){
 const key=k=>page.keyboard.press(k);
 await page.evaluate(()=>$('audioBtn').click());
 await key('y');
 assert.equal(await page.evaluate(()=>clips.length),0);
 await page.evaluate(()=>{test.p.weather='Rain'});
 await page.evaluate(()=>{
  window.motorNodes=[];
  const create=AudioContext.prototype.createOscillator;
  AudioContext.prototype.createOscillator=function(){
   const osc=create.call(this);motorNodes.push(osc);return osc;
  };
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(to,...args){this.nextNode=to;return connect.call(this,to,...args)};
 });
 await page.evaluate(()=>$('audioBtn').click());
 await key('x');
 const groups=['cashier','pedestrian','cash','escape'];
 const takes=await page.evaluate(async groups=>{
  const offsets=[];
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(when,offset,duration){
   if(this.buffer.duration===groups.length*24)offsets.push(offset);
   return start.call(this,when,offset,duration);
  };
  const {p,sound}=test;
  try{
   // Cancel each player line through the pause path.
   for(const group of groups){
    for(let i=0;i<8;i++){
     p.paused=true;sound.volume(p);
     if(sound.playerLine(group))throw Error('Player dialogue played while paused');
     p.paused=false;sound.volume(p);
     const deadline=performance.now()+5000;
     while(!sound.playerLine(group)){
      if(performance.now()>deadline)throw Error('Player dialogue unavailable');
      await new Promise(resolve=>setTimeout(resolve,50));
     }
    }
   }
  }finally{
   AudioBufferSourceNode.prototype.start=start;
   p.paused=true;sound.volume(p);
   p.paused=false;sound.volume(p);
  }
  return offsets;
 },groups);
 for(let i=0;i<groups.length;i++){
  const first=i*8;
  assert.deepEqual(takes.slice(first,first+8).sort((a,b)=>a-b),Array.from({length:8},(_,j)=>(first+j)*3));
 }
 console.log('All 32 player cues played from their event pools without repeats');
 const spatial=await page.evaluate(()=>{
  const {p,sound}=test;
  const heard=[],levels=[],panValues=[],pans=new Set();
  const setTarget=AudioParam.prototype.setTargetAtTime,createPanner=AudioContext.prototype.createStereoPanner;
  AudioContext.prototype.createStereoPanner=function(){
   const node=createPanner.call(this);pans.add(node.pan);return node;
  };
  AudioParam.prototype.setTargetAtTime=function(value,...args){
   (pans.has(this)?panValues:levels).push(value);
   return setTarget.call(this,value,...args);
  };
  const cue={speaker:'peer',take:8,x:0,y:0,z:0,room:null};
  const at=(x,rightX=1)=>({x,y:0,z:0,room:null,rightX,rightZ:0});
  try{
   heard.push(sound.remoteLine(cue,at(55)),sound.remoteLine(cue,at(5)),sound.remoteLine(cue,at(5)));
   for(const distance of [5,22,55])sound.updateSpatialVoices(at(distance));
   const distanceLevels=levels.slice();
   sound.updateSpatialVoices(at(5,-1));
   const direction=[panValues[0],panValues.at(-1)];
   levels.length=0;
   sound.updateSpatialVoices({...at(5),room:'other room'});
   const roomLevel=levels[0];
   p.paused=true;sound.volume(p);
   heard.push(sound.remoteLine({...cue,speaker:'another'},at(5)));
   return {heard,distanceLevels,roomLevel,direction};
  }finally{
   AudioContext.prototype.createStereoPanner=createPanner;
   AudioParam.prototype.setTargetAtTime=setTarget;
   p.paused=false;sound.volume(p);
  }
 });
 assert.deepEqual(spatial.heard,[false,true,false,false]);
 const [near,far,cutoff]=spatial.distanceLevels;
 assert(near>far&&far>0);
 assert.equal(cutoff,0);
 assert.equal(spatial.roomLevel,0);
 assert(spatial.direction[0]<-.8&&spatial.direction[1]>.8);
 console.log('Remote dialogue attenuated with distance, panned on turning, and respected pause and room boundaries');
 const worldAudio=await page.evaluate(()=>{
  const {sound}=test,listener={x:0,y:0,z:0,room:null};
  const point=x=>({x,y:0,z:0,room:null});
  const levels=[];
  const ramp=AudioParam.prototype.linearRampToValueAtTime,target=AudioParam.prototype.setTargetAtTime;
  AudioParam.prototype.linearRampToValueAtTime=function(value,...args){
   levels.push(value);
   return ramp.call(this,value,...args);
  };
  AudioParam.prototype.setTargetAtTime=function(value,...args){
   if(value<=.5)levels.push(value);
   return target.call(this,value,...args);
  };
  const sample=fn=>{levels.length=0;fn();return Math.max(0,...levels)};
  const car={};
  try{
   return [
    [4,49,125].map(x=>sample(()=>sound.gunshot(point(x),listener))),
    [2,12,24].map(x=>sample(()=>sound.updateWorldSounds(listener,1,[{...point(x),ped:{},speed:2}],[]))),
    [4,30,65].map(x=>sample(()=>sound.updateWorldSounds(listener,1,[],[{...point(x),car,vx:12,vz:0}])))
   ];
  }finally{
   AudioParam.prototype.linearRampToValueAtTime=ramp;
   AudioParam.prototype.setTargetAtTime=target;
  }
 });
 for(const [near,far,outside] of worldAudio)assert(near>far&&far>outside&&outside===0);
 console.log('Spatial gunshots, footsteps and engines faded with distance in solo play');
 const stereo=await page.evaluate(()=>{
  const {sound}=test;
  const listener={x:0,y:0,z:0,room:null,rightX:1,rightZ:0};
  const point=(x,z=0)=>({x,y:0,z,room:null});
  const panners=[],changes=[];
  const create=AudioContext.prototype.createStereoPanner,target=AudioParam.prototype.setTargetAtTime;
  AudioContext.prototype.createStereoPanner=function(){
   const node=create.call(this);panners.push(node);return node;
  };
  const car={};
  try{
   sound.gunshot(point(-8),listener);
   sound.gunshot(point(0,-8),listener);
   sound.updateWorldSounds(listener,1,[{...point(6),ped:{},speed:2}],[]);
   sound.updateWorldSounds(listener,1,[],[{...point(-12),car,vx:4,vz:0}]);
   const initial=panners.map(node=>node.pan.value);
   const carPan=panners.at(-1).pan;
   AudioParam.prototype.setTargetAtTime=function(value,...args){
    if(this===carPan)changes.push(value);
    return target.call(this,value,...args);
   };
   sound.updateWorldSounds(listener,1,[],[{...point(12),car,vx:4,vz:0}]);
   sound.updateWorldSounds({...listener,rightX:-1},1,[],[{...point(12),car,vx:4,vz:0}]);
   sound.updateWorldSounds(listener,1,[],[]);
   return {initial,changes,count:panners.length};
  }finally{
   AudioContext.prototype.createStereoPanner=create;
   AudioParam.prototype.setTargetAtTime=target;
  }
 });
 assert.equal(stereo.count,4);
 assert(stereo.initial[0]<-.8&&stereo.initial[1]===0&&stereo.initial[2]>.8&&stereo.initial[3]<-.8);
 assert(stereo.changes[0]>.8&&stereo.changes[1]<-.8);
 console.log('Shots and steps panned by source position, and one car panner followed both motion and camera turns');
 const pitchShift=await page.evaluate(()=>{
  const {p,sound}=test,listener={x:0,y:0,z:0,room:null};
  const params=new Set(),frequencies=[];
  const create=AudioContext.prototype.createOscillator,target=AudioParam.prototype.setTargetAtTime;
  AudioContext.prototype.createOscillator=function(){
   const osc=create.call(this);params.add(osc.frequency);return osc;
  };
  AudioParam.prototype.setTargetAtTime=function(value,...args){
   if(params.has(this))frequencies.push(value);
   return target.call(this,value,...args);
  };
  const siren=clips.find(a=>a.src.endsWith('siren.wav')),rates=[],car={};
  try{
   for(const [i,x] of [12,-12].entries()){
    const source={x,y:0,z:0,vx:-22,vz:0};
    sound.updateWorldSounds(listener,1,[],[{...source,car}]);
    sound.update({...p,...listener,vx:0,vy:0,vz:0,wanted:1,sirenDistance:12,sirenSource:source,carStyle:i+1});
    rates.push(siren.playbackRate);
   }
   sound.updateWorldSounds(listener,1,[],[]);
   return {frequencies,rates,preservesPitch:siren.preservesPitch};
  }finally{
   AudioContext.prototype.createOscillator=create;
   AudioParam.prototype.setTargetAtTime=target;
  }
 });
 assert(pitchShift.frequencies[0]>pitchShift.frequencies[1]*1.15);
 assert(pitchShift.rates[0]>1&&pitchShift.rates[1]<1&&!pitchShift.preservesPitch);
 console.log('Engines and sirens pitched up on approach and down after passing');
 const materials=await page.evaluate(()=>{
  const {sound}=test,listener={x:0,y:0,z:0,room:null};
  const changes=[];
  const target=AudioParam.prototype.setTargetAtTime;
  const setValue=AudioParam.prototype.setValueAtTime;
  AudioParam.prototype.setTargetAtTime=function(value,...args){
   changes.push(value);return target.call(this,value,...args);
  };
  AudioParam.prototype.setValueAtTime=function(value,...args){
   changes.push(value);return setValue.call(this,value,...args);
  };
  const car={},ped={};
  try{
   return ['pavement','grass','gravel','puddle'].map(surface=>{
    const source={x:3,y:0,z:0,surface};
    changes.length=0;
    sound.updateWorldSounds(listener,1,[{...source,ped,speed:2}],[]);
    const step=Math.max(...changes);
    changes.length=0;
    sound.updateWorldSounds(listener,1,[],[{...source,car,vx:12,vz:0}]);
    const tire=changes.at(-3);
    return {step,tire};
   });
  }finally{
   sound.updateWorldSounds(listener,1,[],[]);
   AudioParam.prototype.setTargetAtTime=target;
   AudioParam.prototype.setValueAtTime=setValue;
  }
 });
 assert(materials[1].step<materials[0].step&&materials[0].step<materials[2].step&&materials[2].step<materials[3].step);
 assert(materials[1].tire<materials[0].tire&&materials[0].tire<materials[2].tire&&materials[2].tire<materials[3].tire);
 const mapMaterials=await page.evaluate(()=>{
  const {city}=test;
  if(!city.real)return [];
  const found=new Set(city.streets.map(r=>city.groundSurface((r.x1+r.x2)/2,0,(r.z1+r.z2)/2)));
  for(const ring of manhattanData.parks){
   let x=0,z=0;
   for(let i=0;i<ring.length;i+=2){x+=ring[i];z+=ring[i+1]}
   found.add(city.groundSurface(x*2/ring.length,0,z*2/ring.length));
   if(found.size===3)break;
  }
  return [...found].sort();
 });
 if(mapMaterials.length)assert.deepEqual(mapMaterials,['grass','gravel','pavement']);
 console.log('Grass, pavement, gravel and puddles used distinct footstep and tire profiles');
 const occlusion=await page.evaluate(async()=>{
  const {p,sound,city}=test;
  const listener={x:0,y:0,z:0,room:null,rightX:1,rightZ:0},point=(x,y=0,z=0)=>({x,y,z,room:null});
  const filters=[];
  const create=AudioContext.prototype.createBiquadFilter,connect=AudioNode.prototype.connect,obstacle=city.obstacle;
  AudioContext.prototype.createBiquadFilter=function(){
   const filter=create.call(this);
   filters.push(filter);
   return filter;
  };
  AudioNode.prototype.connect=function(to,...args){
   if(filters.includes(this)&&to instanceof GainNode)this.testLevel=to;
   return connect.call(this,to,...args);
  };
  // A solid building spans the positive X path, with a clear path to the left and above it.
  city.obstacle=(x,z)=>x>3&&x<7&&Math.abs(z)<3?8:-4;
  function mixFor(play){
   filters.length=0;
   play();
   return filters.find(node=>node.frequency.value===820||node.frequency.value===20000);
  }
  function state(filter){return [filter.frequency.value,filter.testLevel.gain.value]}
  try{
   const blocked=state(mixFor(()=>sound.gunshot(point(10),listener)));
   const clear=state(mixFor(()=>sound.gunshot(point(-10),listener)));
   const above=state(mixFor(()=>sound.gunshot(point(10,10),point(0,10))));
   const peer=state(mixFor(()=>sound.remoteLine({...point(10),speaker:'behind-building',take:3},listener)));
   const car={};
   const drive=z=>sound.updateWorldSounds(listener,1,[],[{...point(10,0,z),car,vx:4,vz:0}]);
   const carFilter=mixFor(()=>drive(0)),before=state(carFilter);
   const deadline=performance.now()+2000;
   while(carFilter.frequency.value<=10000&&performance.now()<deadline){
    drive(14);
    await new Promise(resolve=>setTimeout(resolve,50));
   }
   await new Promise(resolve=>setTimeout(resolve,150));
   return {blocked,clear,above,peer,before,after:state(carFilter)};
  }finally{
   city.obstacle=obstacle;
   AudioNode.prototype.connect=connect;
   AudioContext.prototype.createBiquadFilter=create;
   p.paused=true;sound.volume(p);
   p.paused=false;sound.volume(p);
  }
 });
 assert.deepEqual(occlusion.clear,[20000,1]);
 assert.deepEqual(occlusion.above,occlusion.clear);
 assert.equal(occlusion.blocked[0],820);
 assert(occlusion.blocked[1]>.4&&occlusion.blocked[1]<.5);
 assert.deepEqual(occlusion.peer,occlusion.blocked);
 assert.deepEqual(occlusion.before,occlusion.blocked);
 assert(occlusion.after[0]>10000&&occlusion.after[1]>.75);
 console.log('Buildings muffled solo and multiplayer sources, with clear sound returning when a car cleared cover');
 await page.waitForFunction(()=>clips.some(a=>a.src.endsWith('rain.wav')&&a.currentTime>.1&&a.level.gain.value>.6));
 await key('y');
 await page.waitForFunction(()=>clips.some(a=>a.src.endsWith('horn.wav')&&!a.paused&&a.currentTime>0));
 const silent=async()=>assert(await page.evaluate(()=>clips.every(a=>a.paused)));
 await page.waitForFunction(()=>test.sound.line('officer',0,5));
 assert(!await page.evaluate(()=>test.sound.line('civilian',1,3)));
 await key('p');await silent();assert(!await page.evaluate(()=>test.sound.line('officer',1,5)));
 await key('p');await page.waitForFunction(()=>test.sound.line('civilian',1,3));
 console.log('Police and civilian audio loaded, played exclusively, stopped on pause and resumed');
 await page.evaluate(()=>{test.p.weather='Clear';test.sound.update(test.p)});
 await page.waitForFunction(()=>clips.some(a=>a.src.endsWith('rain.wav')&&!a.paused&&a.level.gain.value<.05));
 const levels=await page.evaluate(async()=>{
  const rows=[];
  for(const [mode,inside] of [[0,false],[1,false],[0,true],[0,false]]){
   const p={...test.p,mode,wanted:2,sirenDistance:12,weather:'Rain'};
   test.sound.update(p,inside?0:undefined);
   await new Promise(resolve=>setTimeout(resolve,1400));
   const level=file=>clips.find(a=>a.src.endsWith(file+'.wav')).level;
   rows.push(['city','siren','rain'].map(f=>level(f).gain.value).concat(level('city').nextNode.frequency.value));
  }
  return rows;
 });
 console.log('Street, car, indoor and back outdoors',levels);
 for(let i=0;i<4;i++){
  assert(levels[0][i]>levels[1][i]&&levels[1][i]>levels[2][i]&&levels[2][i]>0);
  assert(Math.abs(levels[3][i]/levels[0][i]-1)<.05);
 }
 const profiles=await page.evaluate(async()=>{
  const {sound,p}=test;
  const vals=[];
  for(let i=0;i<14;i++){
   const workRig=[null,'bus','truck','tow','van'][Math.max(0,i-9)];
   sound.update({...p,carStyle:i%10,workRig,speed:18,throttle:.7});
   await new Promise(resolve=>setTimeout(resolve,360));
   const [engine,exhaust]=motorNodes;
   vals.push([engine.frequency.value,exhaust.nextNode.nextNode.gain.value]);
  }
  return vals;
 });
 console.log('Engine Hz and exhaust level',profiles.map(([hz,v])=>[Math.round(hz),v.toFixed(4)]));
 assert(profiles.every(([hz])=>hz>20&&hz<1000));
 assert(profiles[8][1]<.0002&&profiles[8][0]>200);
 assert(profiles[4][1]>profiles[5][1]*2);
 assert(profiles[9][0]>profiles[10][0]*1.8);
 await page.evaluate(()=>$('audioBtn').click());await key('y');await silent();
 await page.evaluate(()=>{
  const map={};
  for(const code of ['KeyW','KeyY'])map[code]=controls.resolve(code);
  if(map.KeyY!=='KeyY')throw Error('Horn binding');
  const old={};
  for(const code of [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c=>'Key'+c).concat(['BracketLeft','BracketRight','Mouse0','Mouse2','ShiftLeft','ShiftRight','ControlLeft','Digit1','Digit2','Digit3','Space','Slash','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Tab'])){
   const action=controls.resolve(code);
   if(action&&action!=='KeyY')old[action]=code;
  }
  old.KeyW='KeyY';localStorage.setItem('nyc.controls.1',JSON.stringify(old));
 });
 await page.reload();await page.waitForFunction(()=>window.test);
 assert.deepEqual(await page.evaluate(()=>[controls.resolve('KeyY'),controls.resolve('KeyI')]),['KeyW','KeyY']);
 console.log('Horn playback, rain gain, pause, mute and old custom bindings passed');
 await module.exports.effects(page,assert);
 const tails=await page.evaluate(async()=>{
  const sampleRate=24000;
  async function tail(space,event){
   const context=new OfflineAudioContext(2,sampleRate*2,sampleRate);
   const RealContext=window.AudioContext,RealAudio=window.Audio;
   context.createMediaElementSource=()=>context.createGain();
   window.AudioContext=function(){return context};
   window.Audio=class {
    play(){return Promise.resolve()}
    pause(){}
   };
   try{
    const room=space==='hall'?'hall':null;
    const listener={x:0,y:0,z:0,room,space};
    const source={x:3,y:0,z:0,room,space};
    const peer=room&&event==='step'?{id:'guest',mode:0,grounded:true,speed:2,...source}:null;
    const engine=soundEngine(peer?{soundPeers:[peer]}:null,undefined,position=>position?.space??null);
    if(!engine.toggle({mode:1,disabled:true,paused:false,grounded:true,speed:0}))throw Error('Offline mixer unavailable');
    engine.updateSpatialVoices(listener);
    if(event==='step'){
     engine.updateWorldSounds(listener,1,peer?[]:[{...source,ped:{},speed:2}],[]);
    }else engine.gunshot(source,listener);
   }finally{
    window.AudioContext=RealContext;window.Audio=RealAudio;
   }
   const rendered=await context.startRendering();
   const left=rendered.getChannelData(0);
   const earlyStart=event==='step'?.23:.76,earlyEnd=event==='step'?.46:1.15;
   const segment=left.subarray(earlyStart*sampleRate,earlyEnd*sampleRate);
   return Math.sqrt(segment.reduce((sum,n)=>sum+n*n,0)/segment.length);
  }
  return Promise.all(['step','shot'].map(async event=>{
   const dry=await tail(null,event),hall=await tail('hall',event),tunnel=await tail('tunnel',event);
   return {event,dry,hall,tunnel};
  }));
 });
 for(const {event,dry,hall,tunnel} of tails){
  assert(hall>Math.max(dry*4,.00001),event+' hall echo');
  assert(tunnel>Math.max(dry*4,.00001),event+' tunnel echo');
 }
 console.log('Rendered footsteps and gunshots left audible tails in halls and tunnels');
};

module.exports.effects=async(page,assert)=>{
 const rendered=await page.evaluate(async()=>{
  const rate=24000;
  async function sample(kind,id){
   const offline=new OfflineAudioContext(1,rate,rate),Audio=window.Audio,Context=window.AudioContext;
   const random=Math.random;let seed=7819;
   offline.createMediaElementSource=()=>offline.createGain();
   window.AudioContext=function(){return offline};
   window.Audio=class {play(){return Promise.resolve()} pause(){}};
   try{
    Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    const engine=soundEngine();
    if(!engine.toggle({mode:1,disabled:true,paused:false,grounded:true,speed:0}))throw Error('Offline mixer unavailable');
    const point={x:0,y:0,z:0,room:null};
    if(kind==='shot')engine.gunshot(point,point,.65,0,id);
    else if(kind==='impact')engine.bulletImpact(point,point,id,30);
    else engine.crashImpact(id);
   }finally{window.Audio=Audio;window.AudioContext=Context;Math.random=random}
   const pcm=(await offline.startRendering()).getChannelData(0);
   const rms=(from,to)=>{
    const span=pcm.subarray(from*rate,to*rate);
    return Math.sqrt(span.reduce((sum,v)=>sum+v*v,0)/span.length);
   };
   return {early:rms(0,.095),tail:rms(.13,.36),low:rms(.22,.47)};
  }
  const guns=await Promise.all([2,3,4,5,6,7,9,10,11].map(id=>sample('shot',id)));
  const [metal,glass,stone,rubber,slow,medium,fast]=await Promise.all([
   ...['metal','glass','stone','rubber'].map(id=>sample('impact',id)),
   ...[4,19,46].map(id=>sample('crash',id))
  ]);
  return {guns,metal,glass,stone,rubber,slow,medium,fast};
 });
 const {guns,metal,glass,stone,rubber,slow,medium,fast}=rendered;
 for(const effect of [...guns,metal,glass,stone,rubber,slow,medium,fast])assert(effect.early>.0001);
 assert.equal(new Set(guns.map(gun=>[gun.early,gun.tail,gun.low].map(n=>n.toFixed(5)).join(','))).size,guns.length);
 assert(guns[4].tail>guns[2].tail*2,'Shotgun has a heavier tail than the SMG');
 assert(metal.tail>glass.tail,'The metal ring outlasts the glass shards');
 assert(fast.early>medium.early&&medium.early>slow.early&&fast.low>medium.low&&medium.low>slow.low,
  'Crash energy and tail rise with closing speed');
 console.log('Rendered nine gun sounds, four impact surfaces and speed-scaled crash audio');
};
