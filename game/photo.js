'use strict';
// Phone camera: the HUD goes away, time crawls, drag to frame the shot, then save or share it.
function photoCamera({canvas,shoot,p,place}){
 const filters=[['Normal',''],['Noir','grayscale(1) contrast(1.25)'],['Vintage','sepia(.55) contrast(1.05) saturate(1.2)'],['Vice','saturate(1.6) hue-rotate(-18deg) contrast(1.08)']];
 const ui=document.createElement('div');ui.id='photoUI';ui.hidden=true;
 ui.innerHTML='<div class="photoBar"><button data-do="exit">Close</button><button data-do="filter">Filter: Normal</button><button data-do="close">Zoom</button><button data-do="snap" aria-label="Take photo"></button></div><div class="photoCard" hidden><img alt="Your photo"><div><button data-do="retake">Retake</button><button data-do="save">Save photo</button></div></div><div class="photoHint">Drag to look around</div>';
 document.body.append(ui);
 const bar=ui.querySelector('.photoBar'),card=ui.querySelector('.photoCard'),picture=card.querySelector('img'),label=ui.querySelector('[data-do="filter"]');
 let filter=0,file=null,wasClose=false,zoom=1,watch=0;
 const look=value=>{canvas.style.filter=value};
 function open(){
  if(!ui.hidden)return;
  wasClose=p.close;zoom=p.zoom;ui.hidden=false;card.hidden=true;bar.hidden=false;
  document.body.classList.add('photo');window.nycPhoto=true;look(filters[filter][1]);
  document.exitPointerLock?.();
  // A death, crash, arrest or menu brings the game screen back.
  watch=setInterval(()=>{if(!p.health||p.crashed||p.paused)exit()},250);
 }
 function exit(){
  if(ui.hidden)return;
  clearInterval(watch);ui.hidden=true;document.body.classList.remove('photo');window.nycPhoto=false;look('');p.close=wasClose;p.zoom=zoom;canvas.focus();
 }
 // The same looks painted into the saved picture (canvas filters are missing on iPhone).
 function tint(g,w,h){
  const wash=(mode,color,alpha=1)=>{g.globalCompositeOperation=mode;g.globalAlpha=alpha;g.fillStyle=color;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';g.globalAlpha=1};
  const name=filters[filter][0];
  if(name==='Noir'){wash('saturation','#808080');wash('overlay','#808080');wash('soft-light','#000',.35)}
  if(name==='Vintage'){wash('saturation','#808080',.45);wash('multiply','#ffe0ac',.75)}
  if(name==='Vice'){wash('soft-light','#ff2f9e',.5);wash('screen','#1b0a4a',.35)}
 }
 function snap(){
  const source=shoot(),out=document.createElement('canvas'),w=out.width=source.width,h=out.height=source.height,g=out.getContext('2d');
  g.drawImage(source,0,0);tint(g,w,h);
  const size=Math.max(14,Math.round(Math.min(w,h)*.04));
  g.font='900 '+size+'px system-ui,sans-serif';g.textAlign='right';g.fillStyle='#fff';g.shadowColor='#000a';g.shadowBlur=8;
  g.fillText('NYC FREE ROAM',w-size,h-size*1.9);
  g.font='600 '+Math.round(size*.7)+'px system-ui,sans-serif';g.fillText(place(),w-size,h-size*.9);
  picture.src=out.toDataURL('image/jpeg',.92);file=null;
  out.toBlob(blob=>{if(blob&&window.File)file=new File([blob],'nyc-free-roam.jpg',{type:'image/jpeg'})},'image/jpeg',.92);
  card.hidden=false;bar.hidden=true;
  ui.classList.remove('flash');void ui.offsetWidth;ui.classList.add('flash');
 }
 async function save(){
  // Phones get the share sheet (Save Image, Messages); computers get a download.
  if(file&&matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
  }
  const a=document.createElement('a');a.href=picture.src;a.download='nyc-free-roam.jpg';a.click();
 }
 ui.addEventListener('click',e=>{
  const action=e.target.dataset.do;
  if(action==='exit')exit();
  if(action==='filter'){filter=(filter+1)%filters.length;label.textContent='Filter: '+filters[filter][0];look(filters[filter][1])}
  if(action==='close'){p.close=!p.close;p.zoom=1}
  if(action==='snap')snap();
  if(action==='retake'){card.hidden=true;bar.hidden=false}
  if(action==='save')save();
 });
 addEventListener('keydown',e=>{
  if(ui.hidden||e.metaKey||e.ctrlKey||e.code==='Tab')return;
  // Nothing else in the game reacts to keys while you are framing.
  e.preventDefault();e.stopImmediatePropagation();
  if(e.code!=='Escape'&&e.code!=='Enter')return;
  if(e.code==='Enter'){if(card.hidden)snap()}else if(!card.hidden){card.hidden=true;bar.hidden=false}else exit();
 },true);
 return {open,exit,get active(){return !ui.hidden}};
}
