'use strict';
// Floating button prompts come from different systems, each with its own fixed
// spot, so two can land on each other. This keeps them apart: fixed controls stay
// put and each prompt slides up (or down, near the top) until it has clear space.
(()=>{
 const fixed='#health,#miniBtn,#local,#modes,#stick,#groundActions button,#rise button,.stats,#actions,#ammoHUD,#roomBar,#workPanel,#heist,#skatePad,#bagHud,#crewHud,#hud .glass';
 // Earlier ones keep their place; later ones move around them.
 const prompts='#lifeDock,#gtaHud,#heistGoal,#interactButton,#onFoot,#reload,#surrender,#skateBtn,#ferryView,#casinoDoor,#boatBar,#radioPill,#bountyBar';
 const gap=8,offsets=new WeakMap();
 const box=(el,[x,y]=[0,0])=>{
  if(!el.getClientRects().length||getComputedStyle(el).visibility==='hidden')return null;
  const r=el.getBoundingClientRect();
  return r.width&&r.height?{left:r.left-x,right:r.right-x,top:r.top-y,bottom:r.bottom-y}:null;
 };
 const hit=(a,b)=>a.left<b.right+gap&&a.right>b.left-gap&&a.top<b.bottom+gap&&a.bottom>b.top-gap;
 function arrange(){
  const taken=[...document.querySelectorAll(fixed)].filter(el=>!el.matches(prompts)&&!el.querySelector(prompts)).map(el=>box(el)).filter(Boolean);
  const list=prompts.split(',').flatMap(s=>[...document.querySelectorAll(s)]);
  for(const el of list){
   const now=offsets.get(el)||[0,0],home=box(el,now);
   let x=0,y=0;
   if(home){
    let r=home;
    if(taken.some(o=>hit(home,o))){
     // The nearest clear spot, preferring to move up or down over sideways.
     const w=home.right-home.left,h=home.bottom-home.top,xs=[home.left],ys=[home.top];
     for(const o of taken){xs.push(o.left-gap-w-1,o.right+gap+1);ys.push(o.top-gap-h-1,o.bottom+gap+1)}
     let best=Infinity;
     for(const left of xs)for(const top of ys){
      const cost=Math.abs(left-home.left)*1.5+Math.abs(top-home.top);
      if(cost>=best||left<4||top<4||left+w>innerWidth-4||top+h>innerHeight-4)continue;
      const c={left,right:left+w,top,bottom:top+h};
      if(!taken.some(o=>hit(c,o))){best=cost;r=c}
     }
     x=r.left-home.left;y=r.top-home.top;
    }
    taken.push(r);
   }
   if(x!==now[0]||y!==now[1]){offsets.set(el,[x,y]);el.style.translate=x||y?x+'px '+y+'px':''}
  }
 }
 // Small phones have less room, so the prompts get tighter there.
 const css=document.createElement('style');
 css.textContent='@media(max-width:420px),(max-height:420px){#interactButton,#casinoDoor,#skateBtn,#ferryView{padding:7px 10px!important;font-size:12px!important;min-height:36px}#heistGoal{max-width:150px!important;padding:6px 8px!important;font-size:11px}}';
 document.head.append(css);
 // Multiplayer needs the local server, so the web build hides its button on phones.
 if(location.hostname.endsWith('github.io'))document.body.classList.add('webHost');
 // Phones: keep the screen from dimming while the game is in front.
 if(navigator.wakeLock&&matchMedia('(pointer:coarse)').matches){
  let lock=null,asking=false;
  const awake=()=>{if(asking||document.hidden||lock&&!lock.released)return;asking=true;navigator.wakeLock.request('screen').then(l=>{lock=l}).catch(()=>{}).finally(()=>{asking=false})};
  addEventListener('pointerup',awake);document.addEventListener('visibilitychange',awake);
 }
 window.arrangePrompts=arrange;
 setInterval(()=>{if(!document.hidden)arrange()},150);
 addEventListener('resize',arrange);
})();
