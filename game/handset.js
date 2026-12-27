'use strict';
// Phone presentation stays separate from the game's store, job and save logic.
function cityHandset(shell,launcher,p,clock,city,profile,open,close,save){
 const icons={
  Jobs:['#ffb343','#e37222','M3 7h18v13H3z M8 7V4h8v3 M3 12q9 4 18 0 M12 13v3'],
  Heists:['#504d61','#20202f','M3 9l5-5h8l5 5-9 12z M3 9h18 M12 21L8 9l4-5 4 5z'],
  Banking:['#33d998','#008569','M2 9l10-6 10 6z M6 11v7m6-7v7m6-7v7M3 21h18'],
  Rail:['#ff815d','#db3233','M5 16V6q0-3 3-3h8q3 0 3 3v10q0 2-2 2H7q-2 0-2-2 M5 11h14M8 15h.1m7.9 0h.1M8 18l-3 3m11-3 3 3'],
  Property:['#64cfff','#2470e7','M2 11L12 3l10 8M5 10v11h5v-7h4v7h5V10'],
  Aircraft:['#69d7ff','#2065dc','M10 9V5q2-6 4 0v4l8 5v2l-8-2v4l3 2v1l-5-1-5 1v-1l3-2v-4l-8 2v-2z'],
  Gear:['#607789','#223957','M12 2v5m0 10v5M2 12h5m10 0h5 M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0 M12 12h.1'],
  Health:['#ff778b','#e01950','M12 21C-6 10 6-1 12 7c6-8 18 3 0 14 M8 13h8m-4-4v8'],
  Wardrobe:['#dca1ff','#8155da','M8 3q4 6 8 0l6 4-3 5-2-1v10H7V11l-2 1-3-5z'],
  News:['#ff7770','#cb2741','M5 4h16v15q0 2-2 2H5q-3 0-3-3V8h3zM5 4v14 M9 8h8m-8 4h8m-8 4h4'],
  Invest:['#354560','#111a29','M4 20V5M4 20h17M7 15l4-5 3 2 6-7m-5 0h5v5'],
  Services:['#68d9c8','#008a92','M14 4a6 6 0 0 0-5 8l-6 6 3 3 6-6a6 6 0 0 0 8-8l-4 4-3-3 4-4z'],
  Guide:['#ffe066','#f49815','M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1zM12 6v14'],
  Settings:['#9aa8bb','#45536a','M4 6h9m4 0h3M4 12h3m4 0h9M4 18h9m4 0h3M13 6a2 2 0 1 0 4 0 2 2 0 0 0-4 0M7 12a2 2 0 1 0 4 0 2 2 0 0 0-4 0M13 18a2 2 0 1 0 4 0 2 2 0 0 0-4 0'],
  Contacts:['#6ce881','#099d50','M5 3h4l2 5-3 2q2 4 6 6l2-3 5 2v4q-1 3-5 2C8 19 3 12 3 6q0-3 2-3z'],
  Messages:['#8bea55','#18b953','M21 11c0 5-5 8-10 8l-7 2 2-4c-7-5-3-14 6-14 5 0 9 3 9 8z'],
  GPS:['#60caff','#1168fa','M3 11L21 3l-8 18-2-8z'],
  Garage:['#ffaf5a','#ed5023','M3 17v-5l3-7h12l3 7v5z M4 11h16M6 14h2m8 0h2M5 17v3m14-3v3']
 };
 const dock=['Contacts','Messages','GPS','Garage'];
 const make=(parent,tag,cls,text)=>{
  const a=document.createElement(tag);if(cls)a.className=cls;if(text!=null)a.textContent=text;parent.append(a);return a;
 };
 const button=(parent,cls,label,fn)=>{
  const a=make(parent,'button',cls);a.setAttribute('aria-label',label);a.onclick=fn;return a;
 };
 function icon(parent,name){
  const [top,bottom,path]=icons[name],tile=make(parent,'span','mobileIcon');
  tile.style.background='linear-gradient(160deg,'+top+','+bottom+')';
  tile.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(dock.includes(name)&&name!=='Garage'?'white':'none')+'" stroke="white" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>';
  return tile;
 }
 shell.innerHTML='<section id="handset" role="dialog" aria-modal="true" aria-label="City phone"><div class="phoneStatus"><time></time><i></i><svg viewBox="0 0 55 14" aria-hidden="true" fill="currentColor"><path d="M0 12V9h3v3m2 0V7h3v5m2 0V5h3v7m2 0V2h3v10M20 5q7-6 14 0l-2 2q-5-4-10 0zm3 3q4-4 8 0l-4 4z"/><rect x="37" y="2" width="16" height="10" rx="3" stroke="currentColor" fill="none"/><rect x="39" y="4" width="12" height="6" rx="1"/></svg></div><div id="phoneBody"></div><button class="phoneHandle" aria-label="Home"></button></section>';
 const device=shell.firstChild,page=device.querySelector('#phoneBody'),handle=device.lastChild;
 const banner=button(document.body,'cityText','Open new message',()=>{if(latest)conversation(latest.who)});
 banner.hidden=true;icon(banner,'Messages');
 const preview=make(banner,'span','preview'),sender=make(preview,'strong'),snippet=make(preview,'span');
 make(banner,'small','','now');
 let latest=null,expires=0,current='',thread='',lastMinute=-1,history=[];
 const unread=()=>profile().messages.filter(m=>m.unread).length;
 function badges(){
  const n=unread();
  for(const item of [launcher,page.querySelector('[data-app="Messages"] .mobileIcon')]){
   if(!item)continue;
   if(n)item.dataset.unread=n;else delete item.dataset.unread;
  }
 }
 function notify(m){
  latest=m;expires=performance.now()+5400;sender.textContent=m.who;snippet.textContent=m.body;
  badges();
  if(current==='Messages'&&!shell.hidden){open('Messages');return}
  banner.hidden=false;
 }
 function dismiss(){
  banner.hidden=true;history=[];thread='';current='';
 }
 function tick(){
  if(!banner.hidden&&(performance.now()>=expires||!p.health||p.crashed||p.callingTow))banner.hidden=true;
  if(shell.hidden)return;
  if(!p.health||p.crashed||p.restrained||p.ride){close();return}
  const minute=Math.floor(clock.minutes);
  if(lastMinute===minute)return;
  lastMinute=minute;
  const now=formatCityTime(minute);
  device.querySelector('time').textContent=now;
  if(current==='Phone'){
   page.querySelector('.mobileClock').textContent=now.split(' ')[0];
   page.querySelector('.mobilePlace').textContent=city.district(p.x,p.z)+'  ·  '+(p.weather||'Clear');
  }
 }
 function conversation(who){
  thread=who;open('Messages');
 }
 function back(){
  if(current==='Messages'&&thread){thread='';open('Messages');return}
  const previous=history.pop()||'Phone';
  current='';open(previous);
 }
 function show(name){
  if(name==='Phone'){history=[];thread=''}
  else if(current&&current!==name)history.push(current);
  current=name;lastMinute=-1;banner.hidden=true;
  device.classList.toggle('onHome',name==='Phone');
  handle.onclick=()=>name==='Phone'?close():open();
  handle.setAttribute('aria-label',name==='Phone'?'Put phone away':'Home');
  const header=make(page,'header');
  if(name!=='Phone'){
   button(header,'mobileBack','Back',back).textContent='‹';
   make(header,'h2','',name==='Messages'&&thread?thread:name);
  }
  button(header,'mobileClose','Close phone',close).textContent='×';
  if(name!=='Phone')tick();
 }
 function app(parent,name){
  const a=button(parent,'mobileApp',name,()=>{if(name==='Messages')thread='';open(name)});
  a.dataset.app=name;icon(a,name);make(a,'span','appLabel',name);
 }
 function home(inside,job){
  const top=make(page,'div','phoneHero');
  make(top,'div','mobileClock');make(top,'div','mobilePlace');
  if(inside||job){
   const link=button(page,'mobileActivity','Current activity',()=>open(inside?'Inside':'Jobs'));
   link.textContent=(inside?inside.name:job.name+' · '+job.stop.name)+'  ›';
  }
  const grid=make(page,'div','mobileGrid');
  for(const name of Object.keys(icons))if(!dock.includes(name))app(grid,name);
  const mode=button(grid,'modeWidget','Game mode',()=>open('Settings'));
  make(mode,'strong','',p.lifeMode?'Life Mode':'Free Mode');
  make(mode,'span','',p.lifeMode?'$'+Math.round(profile().cash).toLocaleString('en-US')+' cash':'Police '+(p.police?'on':'off'));
  const tray=make(page,'div','mobileTray');
  for(const name of dock)app(tray,name);
  badges();tick();
 }
 function messages(){
  const list=profile().messages;
  if(!list.length){
   const empty=make(page,'div','noTexts');icon(empty,'Messages');
   make(empty,'strong','','No messages yet');make(empty,'small','','Job offers and service updates will appear here.');return;
  }
  if(!thread){
   const seen=new Set();
   for(const m of list){
    if(seen.has(m.who))continue;
    seen.add(m.who);
    const row=button(page,'messageRow',m.who,()=>conversation(m.who));
    row.classList.toggle('unread',list.some(a=>a.who===m.who&&a.unread));
    make(row,'b','',m.who[0]);const text=make(row,'span','preview');
    make(text,'strong','',m.who);make(text,'span','',m.body);make(row,'time','',m.time);
   }
   return;
  }
  for(const m of list.filter(a=>a.who===thread).reverse()){
   m.unread=false;
   const bubble=make(page,'div','textBubble');
   make(bubble,'time','',m.time);make(bubble,'div','',m.body);
   const action=button(bubble,'','Open '+m.app,()=>open(m.app));
   action.textContent='Open '+m.app+'  ›';
  }
  save();badges();page.scrollTop=page.scrollHeight;
 }
 return {page,show,home,tick,dismiss,notify,messages,badges};
}
