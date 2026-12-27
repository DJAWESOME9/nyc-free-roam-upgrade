module.exports=async function(page,assert){
 const key=k=>page.keyboard.press(k);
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
 await key('m');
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
 await key('m');await key('y');await silent();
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
};
