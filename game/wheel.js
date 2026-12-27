'use strict';
function weaponWheel({items,icon,inspect,commit}){
 const order=[2,3,9,4,5,0,10,11,7,6];
 const root=document.createElement('div');
 root.id='weaponWheel';root.hidden=true;
 root.innerHTML='<div class="dial"><div class="hub" aria-live="polite"></div><i></i></div>';
 document.body.append(root);
 const dial=root.firstChild,hub=dial.firstChild,needle=dial.lastChild;
 const parts=new Map(order.map(id=>{
  const box=document.createElement('div');
  box.innerHTML='<svg viewBox="-100 -100 200 200"><path/></svg>';
  const label=document.createElement('span');
  label.innerHTML=icon(id)+'<small></small>';box.append(label);dial.append(box);
  return [id,{box,label,path:box.querySelector('path')}];
 }));
 let slots=[],step=0,start=0,x=0,y=0,choice=-1;
 function angle(n){return start+n*step}
 function slotAt(dx,dy){
  const n=Math.round((Math.atan2(dx,-dy)-start)/step);
  return (n%slots.length+slots.length)%slots.length;
 }
 function highlight(n){
  if(n===choice)return;
  if(choice>=0)parts.get(slots[choice]).box.classList.remove('selected');
  choice=n;
  const id=slots[n],state=inspect(id);
  parts.get(id).box.classList.add('selected');
  needle.style.transform='rotate('+angle(n)+'rad)';
  hub.innerHTML='<small>'+state.category+'</small><strong>'+items[id][0]+'</strong><b>'+state.info+'</b><span>'+state.hint+'</span>';
  root.dataset.selection=id;
 }
 function show(current){
  x=y=0;choice=-1;
  slots=order.filter(id=>inspect(id).owned);
  step=2*Math.PI/slots.length;
  const holster=slots.indexOf(0);
  start=Math.PI-holster*step;
  // Leave a small seam between wedges, including the single-slot ring.
  const edge=step/2-.008,large=2*edge>Math.PI?1:0;
  const sx=Math.sin(edge),cy=-Math.cos(edge);
  const shape=`M${-98*sx} ${98*cy} A98 98 0 ${large} 1 ${98*sx} ${98*cy} L${51*sx} ${51*cy} A51 51 0 ${large} 0 ${-51*sx} ${51*cy} Z`;
  parts.forEach(({box,label,path},id)=>{
   const n=slots.indexOf(id);
   box.hidden=n<0;
   if(box.hidden)return;
   const state=inspect(id),a=angle(n);
   box.className='sector'+(state.allowed?'':' disabled')+(id===current?' equipped':'');
   box.style.setProperty('--angle',a+'rad');
   path.setAttribute('d',shape);
   label.style.left=(50+37*Math.sin(a))+'%';label.style.top=(50-37*Math.cos(a))+'%';
   label.querySelector('small').textContent=state.count;
  });
  root.hidden=false;document.body.classList.add('choosingGear');
  highlight(slots.includes(current)?slots.indexOf(current):holster);
 }
 function move(dx,dy){
  x+=dx;y+=dy;
  const d=Math.hypot(x,y);
  if(d<13)return;
  if(d>76){x*=76/d;y*=76/d}
  highlight(slotAt(x,y));
 }
 function cycle(dir){
  for(let j=1;j<=slots.length;j++){
   const n=(choice+dir*j+slots.length)%slots.length;
   if(inspect(slots[n]).allowed){
    highlight(n);x=45*Math.sin(angle(n));y=-45*Math.cos(angle(n));return;
   }
  }
 }
 function close(apply=false){
  if(root.hidden)return;
  root.hidden=true;document.body.classList.remove('choosingGear');
  const id=slots[choice];
  if(apply&&inspect(id).allowed)commit(id);
 }
 function refresh(id){
  if(root.hidden||!slots.includes(id))return;
  const state=inspect(id);
  parts.get(id).label.querySelector('small').textContent=state.count;
  if(id===slots[choice])hub.querySelector('b').textContent=state.info;
 }
 // A short tap still opens the shop. Holding and dragging uses the live wheel.
 function bindTouch(button,begin,canBegin){
  let pointer=null,timer=null,tracking=false,valid=false,suppress=false;
  function reset(){
   clearTimeout(timer);pointer=null;tracking=valid=false;
  }
  button.addEventListener('pointerdown',e=>{
   suppress=false;
   if(e.pointerType==='mouse'||pointer!==null||!canBegin())return;
   pointer=e.pointerId;button.setPointerCapture(pointer);
   timer=setTimeout(()=>{
    if(!canBegin()||pointer===null)return;
    tracking=suppress=true;begin();
    hub.querySelector('span').textContent='Slide to a weapon';
   },230);
  });
  button.addEventListener('pointermove',e=>{
   if(pointer!==e.pointerId||!tracking||root.hidden)return;
   const rect=dial.getBoundingClientRect(),dx=e.clientX-rect.left-rect.width/2,dy=e.clientY-rect.top-rect.height/2;
   const d=Math.hypot(dx,dy)/rect.width;
   valid=d>.21&&d<.59;
   if(valid){
    highlight(slotAt(dx,dy));
    const state=inspect(slots[choice]);
    hub.querySelector('span').textContent=state.allowed?'Lift to equip':state.hint;
   }else hub.querySelector('span').textContent='Lift to cancel';
  });
  button.addEventListener('pointerup',e=>{
   if(pointer!==e.pointerId)return;
   if(tracking)close(valid);
   reset();
  });
  for(const event of ['pointercancel','lostpointercapture'])button.addEventListener(event,e=>{
   if(pointer!==e.pointerId)return;
   if(tracking)close();reset();
  });
  button.addEventListener('click',e=>{
   if(suppress){suppress=false;e.preventDefault();e.stopImmediatePropagation()}
  },true);
 }
 return {show,move,cycle,close,refresh,bindTouch,get active(){return !root.hidden}};
}
