'use strict';
const controls=(()=>{
 const labels={
  KeyG:'Fire / use weapon',Look:'Center camera',KeyR:'Reload / repair / recover',KeyQ:'Hold weapon wheel / descend',KeyT:'Next weapon',KeyZ:'Draw / holster',BracketLeft:'Previous gun',BracketRight:'Next gun',
  KeyW:'Forward / throttle',KeyS:'Reverse / slow',KeyA:'Strafe / steer left',KeyD:'Strafe / steer right',ShiftLeft:'Sprint / boost',Space:'Jump / handbrake / climb',KeyE:'Interact / enter or exit car / climb',KeyC:'Change view',KeyF:'Headlights / descend',KeyY:'Car horn',
  Digit1:'Walk / exit vehicle',Digit2:'Drive / find car',Digit3:'Fly / find aircraft',KeyH:'Quick heal',KeyU:'Car radio station',KeyN:'Phone',KeyL:'Map / building directory',KeyP:'Pause',Slash:'Controls',KeyV:'Switch aircraft',KeyX:'Roll',KeyB:'Loop',KeyJ:'Job 1 / train doors',KeyK:'Job 2 / helicopter shop',KeyU:'Job 3',
  ArrowUp:'Forward (alternate)',ArrowDown:'Reverse (alternate)',ArrowLeft:'Left (alternate)',ArrowRight:'Right (alternate)',ShiftRight:'Boost (alternate)',ControlLeft:'Toggle crouch / hold to descend',Tab:'Map / building directory (alternate)'
 };
 const defaults=Object.fromEntries(Object.keys(labels).map(k=>[k,k]));
 defaults.KeyL='KeyM';defaults.KeyG='Mouse0';defaults.Look='Mouse2';
 const key='nyc.controls.1';
 let map={...defaults},capture=null;
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved&&typeof saved==='object'&&!('KeyY' in saved)){
   const used=new Set(Object.values(saved));
   saved.KeyY=['KeyY','KeyI','KeyO','KeyG',...Object.values(defaults)].find(k=>!used.has(k));
  }
  if(saved&&typeof saved==='object'&&saved.KeyM!==undefined){delete saved.KeyM;if(!Object.entries(saved).some(([k,v])=>k!=='KeyL'&&v==='KeyM'))saved.KeyL='KeyM'}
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
 // Peak angles in degrees, weapon travel and recovery rate.
 const profiles=[null,null,[.58,.045,.85,10],[1.12,.09,1.25,8.7],[.25,.035,.48,13],
  [.44,.04,.74,11],[1.45,.11,1.45,8.4],[1.32,.04,1.34,8.2],null,[.42,.05,.7,11.5],
  [.34,.04,.62,12],[.49,.065,.8,10.5],[.12,.01,.35,14],[.18,.012,.42,13]];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const rad=Math.PI/180;
 // Two decays with equal starting values give a continuous rise and a
 // non-oscillating return. Separate shots add without restarting recovery.
 const normalizer=1/(Math.pow(.25,1/3)-Math.pow(.25,4/3));
 let up=0,rise=0,side=0,sway=0,last=-1,hand=1,rate=10;
 function ray(camera,out=new T.Vector3()){
  return camera.getWorldDirection(out);
 }
 function kick(i){
  const profile=profiles[i];
  if(!profile)return;
  rate=profile[3];
  const gain=normalizer*rad*(reduced.matches?.25:1);
  const dy=profile[0]*gain,dx=profile[1]*gain*hand;
  up+=dy;rise+=dy;side+=dx;sway+=dx;hand=-hand;
 }
 function travel(i,age){
  if(!profiles[i]||age<0||age>.32)return 0;
  const f=Math.exp(-age*19);
  return profiles[i][2]*normalizer*(f-f**4);
 }
 function update(dt,mode,camera){
  if(last!==mode){up=rise=side=sway=0;last=mode;hand=1}
  if(!up)return;
  const slow=Math.exp(-dt*rate),fast=slow**4;
  up*=slow;side*=slow;rise*=fast;sway*=fast;
  if(up<1e-6){up=rise=side=sway=0;return}
  // The base camera is rebuilt every frame. Never write recoil to mouse input.
  const scale=Math.min(1,Math.tan(camera.fov*rad/2)/.58);
  camera.rotateY((side-sway)*scale);
  camera.rotateX(Math.min(.042,up-rise)*scale);
 }
 return {ray,kick,update,travel};
})();
