'use strict';
// Capture only during gameplay. Menus and holding Alt return the native pointer.
function mouseLook(canvas,p,look,clear,pause,indoorExplore){
 const fine=matchMedia('(pointer:fine)');
 let alt=false,pending=false,releasing=false,retryAt=0,active=false;
 const locked=()=>document.pointerLockElement===canvas;
 const playing=()=>fine.matches&&document.hasFocus()&&!document.hidden&&!p.paused&&$('phoneShell').hidden&&!p.callingTow&&!$('multiplayerDialog')?.open&&!alt&&!indoorExplore();
 function sync(){
  active=playing();
  document.body.classList.toggle('mousePlay',active);
  if(!active&&locked()){
   releasing=true;document.exitPointerLock();
  }
 }
 function capture(){
  sync();
  if(!active||pending||locked()||performance.now()<retryAt||!navigator.userActivation?.isActive)return;
  if(!canvas.requestPointerLock)return;
  pending=true;
  try{
   canvas.requestPointerLock()?.catch(()=>{pending=false;retryAt=performance.now()+1200});
  }catch{pending=false;retryAt=performance.now()+1200}
 }
 document.addEventListener('pointerlockerror',()=>{pending=false;retryAt=performance.now()+1200});
 document.addEventListener('pointerlockchange',()=>{
  pending=false;
  if(locked()){retryAt=0;releasing=false;sync();return}
  if(!releasing||!indoorExplore())clear();
  if(!releasing&&playing())pause();
  releasing=false;sync();
 });
 document.addEventListener('mousemove',e=>{
  if(!active||!playing()||e.sourceCapabilities?.firesTouchEvents)return;
  if(e.movementX||e.movementY)look(e.movementX,e.movementY);
 });
 addEventListener('keydown',e=>{
  if(e.code==='AltLeft'||e.code==='AltRight'){alt=true;clear();sync();return}
  if(!e.repeat&&e.code!=='Escape'&&!e.metaKey&&!e.ctrlKey&&!e.altKey)capture();
 },true);
 addEventListener('keyup',e=>{
  if(e.code==='AltLeft'||e.code==='AltRight'){alt=false;capture()}
 });
 addEventListener('blur',()=>{alt=false;sync()});
 addEventListener('focus',sync);fine.addEventListener('change',sync);
 document.addEventListener('visibilitychange',sync);
 const menus=new MutationObserver(()=>{if(!active&&playing())capture();else sync()});
 for(const id of ['shade','phoneShell','roadside','roomBar'])menus.observe($(id),{attributes:true,attributeFilter:['hidden']});
 const multiplayerDialog=$('multiplayerDialog');
 if(multiplayerDialog)menus.observe(multiplayerDialog,{attributes:true,attributeFilter:['open']});
 let exploring=indoorExplore();
 new MutationObserver(()=>{
  const next=indoorExplore();
  if(next!==exploring){exploring=next;sync()}
 }).observe(document.body,{attributes:true,attributeFilter:['class']});
 sync();
 return {capture,get active(){return active},get desktop(){return fine.matches}};
}
