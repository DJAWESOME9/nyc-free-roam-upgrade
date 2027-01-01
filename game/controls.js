'use strict';
const controls=(()=>{
 const labels={
  KeyG:'Fire / use weapon',Look:'Center camera',KeyR:'Pickpocket / reload / repair / recover',KeyQ:'Hold weapon wheel / descend',KeyT:'Next weapon',KeyZ:'Draw / holster',Missions:'Missions',BracketLeft:'Previous gun',BracketRight:'Next gun',
  KeyW:'Forward / throttle',KeyS:'Reverse / slow',KeyA:'Strafe / steer left',KeyD:'Strafe / steer right',ShiftLeft:'Sprint / boost',Space:'Jump / duck in car (with brake: handbrake) / climb',KeyE:'Interact / enter or exit car / climb',KeyC:'Change view',KeyF:'Headlights / descend',KeyY:'Car horn',
  Digit1:'Walk / exit vehicle',Digit2:'Drive / find car',Digit3:'Fly / find aircraft',KeyH:'Quick heal',KeyU:'Car radio station',KeyN:'Phone',KeyL:'Map / building directory',KeyP:'Pause',Slash:'Controls',KeyV:'Switch aircraft',KeyX:'Roll',KeyB:'Loop',KeyJ:'Job 1 / train doors',KeyK:'Job 2 / helicopter shop',KeyU:'Job 3',
  ArrowUp:'Forward (alternate)',ArrowDown:'Reverse (alternate)',ArrowLeft:'Left (alternate)',ArrowRight:'Right (alternate)',ShiftRight:'Boost (alternate)',ControlLeft:'Toggle crouch / hold to descend',Tab:'Map / building directory (alternate)'
 };
 const defaults=Object.fromEntries(Object.keys(labels).map(k=>[k,k]));
 defaults.KeyL='KeyM';defaults.Missions='KeyZ';defaults.KeyZ='KeyI';defaults.KeyG='Mouse0';defaults.Look='Mouse2';
 const key='nyc.controls.1';
 let map={...defaults},capture=null;
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved&&typeof saved==='object'&&!('KeyY' in saved)){
   const used=new Set(Object.values(saved));
   saved.KeyY=['KeyY','KeyI','KeyO','KeyG',...Object.values(defaults)].find(k=>!used.has(k));
  }
  if(saved&&typeof saved==='object'&&saved.KeyM!==undefined){delete saved.KeyM;if(!Object.entries(saved).some(([k,v])=>k!=='KeyL'&&v==='KeyM'))saved.KeyL='KeyM'}
  // Z opens missions now. Older saved layouts move whatever sat on Z to a free key.
  if(saved&&typeof saved==='object'&&saved.Missions===undefined){
   const held=Object.keys(saved).find(k=>saved[k]==='KeyZ');
   if(held)saved[held]=['KeyI','KeyO',...Object.values(defaults)].find(k=>k!=='KeyZ'&&!Object.values(saved).includes(k));
   saved.Missions='KeyZ';
  }
  if(saved&&Object.keys(labels).every(k=>typeof saved[k]==='string')&&new Set(Object.values(saved)).size===Object.keys(labels).length)map=saved;
 }catch{}
 const name=k=>({Mouse0:'Left click',Mouse1:'Middle click',Mouse2:'Right click',Mouse3:'Mouse 4',Mouse4:'Mouse 5',BracketLeft:'[',BracketRight:']',Slash:'/'}[map[k]]||map[k].replace(/^(Key|Digit)/,'').replace(/(Left|Right)$/,' $1'));
 const resolve=code=>code==='Escape'?code:Object.keys(map).find(k=>map[k]===code);
 function panel(parent){
  const box=document.createElement('div');box.id='bindings';parent.prepend(box);
  const hint=document.createElement('p'),reset=document.createElement('button');
  const message='Hold Alt to use the HUD. Choose a binding, then press a key or mouse button. Esc cancels.';
  hint.textContent=message;hint.setAttribute('aria-live','polite');reset.textContent='Restore defaults';
  box.append(hint,reset);
  function save(){
   capture=null;
   try{localStorage.setItem(key,JSON.stringify(map));hint.textContent='Saved. '+message}catch{hint.textContent='Changed for this session only.'}
   for(const b of box.querySelectorAll('[data-bind]'))b.textContent=name(b.dataset.bind);
   $('onFoot').textContent='Fire · '+name('KeyG');
   $('gearKey').textContent='Gear';
   $('reload').textContent='Reload · '+name('KeyR');
   syncHints();
  }
  reset.onclick=()=>{map={...defaults};save()};
  for(const [k,label] of Object.entries(labels)){
   const row=document.createElement('div'),b=document.createElement('button');
   row.textContent=label;b.textContent=name(k);b.dataset.bind=k;b.setAttribute('aria-label',label);
   b.onclick=()=>{
    b.textContent='Listening…';
    capture=code=>{
     const conflict=resolve(code);
     if(code==='Escape'){capture=null;b.textContent=name(k);hint.textContent=message;return}
     if(conflict&&conflict!==k){b.textContent='Used by '+labels[conflict];return}
     if(!code||/^(Meta|Alt|F\d+$)/.test(code)){b.textContent='Reserved';return}
     map[k]=code;save();
    };
   };
   row.append(b);box.append(row);
  }
 }
 for(const type of ['keydown','pointerdown'])addEventListener(type,e=>{
  if(!capture)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(type==='pointerdown')addEventListener('click',block,{capture:true,once:true,signal:AbortSignal.timeout(450)});
  if(!e.repeat)capture(type==='keydown'?e.code:'Mouse'+e.button);
 },true);
 function block(e){e.stopImmediatePropagation();e.preventDefault()}
 addEventListener('contextmenu',e=>{if(e.target===$('game')||e.target.closest('#bindings'))e.preventDefault()});
 function syncHints(){
  for(const b of document.querySelectorAll('#modes button')){
   const kbd=b.querySelector('kbd');if(kbd)kbd.textContent=name('Digit'+(+b.dataset.mode+1));
  }
  const labels={placesBtn:['Places','KeyL'],miniBtn:['City map','Tab'],controlsBtn:['Controls','Slash'],pauseBtn:['Pause','KeyP']};
  for(const [id,[title,code]] of Object.entries(labels))$(id).title=title+' ('+name(code)+')';
  const badges=document.querySelectorAll('#ammoHUD kbd');
  if(badges.length===2){badges[0].textContent=name('KeyT');badges[1].textContent=name('KeyZ')}
 }
 return {resolve,name,panel,syncHints,cancel(){capture=null}};
})();

const sight=(()=>{
 // Camera rise and lateral kick in degrees, weapon travel, recovery and rise speed.
 const profiles=[null,null,[.66,.07,.85,10,4.5],[1.32,.17,1.35,8.5,5],[.27,.09,.4,15,5.5],
  [.53,.065,.71,12,4.7],[1.66,.13,1.64,8,5.3],[1.43,.045,1.31,8.8,4.9],null,[.48,.16,.74,11,4.6],
  [.38,.055,.56,13,5.2],[.58,.12,.92,10,4.2],[.12,.01,.35,14,4],[.18,.012,.42,13,4]];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const rad=Math.PI/180;
 const impulses=[];
 let last=-1,alternate=1;
 function ray(camera,out=new T.Vector3()){
  return camera.getWorldDirection(out);
 }
 function pulse(slow,ratio){
  return slow-slow**ratio;
 }
 const peaks=profiles.map(p=>{
  if(!p)return 0;
  const ratio=p[4];
  return 1/pulse(ratio**(-1/(ratio-1)),ratio);
 });
 function kick(i,hand=0){
  const profile=profiles[i];
  if(!profile)return;
  const [rise,side,,rate,ratio]=profile,gain=peaks[i]*rad;
  const direction=hand||(i===4||i===11?alternate:i===3||i===7?-1:1);
  alternate=-alternate;
  impulses.push({age:0,rise:rise*gain,side:side*gain*direction,rate,ratio});
 }
 function travel(i,age){
  const p=profiles[i];
  if(!p||age<0||age>.42)return 0;
  return p[2]*peaks[i]*pulse(Math.exp(-age*(p[3]+8)),p[4])*(reduced.matches?.25:1);
 }
 function update(dt,mode,camera){
  if(last!==mode){impulses.length=0;last=mode;alternate=1}
  let rise=0,side=0,remaining=0;
  for(const impulse of impulses){
   impulse.age+=dt;
   const slow=Math.exp(-impulse.age*impulse.rate);
   if(slow<.0001)continue;
   const gain=pulse(slow,impulse.ratio);
   rise+=impulse.rise*gain;side+=impulse.side*gain;
   impulses[remaining++]=impulse;
  }
  impulses.length=remaining;
  // Keep the sight and camera on the same ray without changing mouse input.
  const scale=Math.min(1,Math.tan(camera.fov*rad/2)/.58)*(reduced.matches?.25:1);
  camera.rotateY(Math.max(-.015,Math.min(.015,side))*scale);
  camera.rotateX(Math.min(.042,rise)*scale);
 }
 return {ray,kick,update,travel};
})();
