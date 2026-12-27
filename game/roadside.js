'use strict';
function roadsidePhone(p,clock,quoteFor,approve){
 const phone=document.createElement('section');
 phone.id='roadside';phone.hidden=true;phone.setAttribute('aria-label','Harbor Towing call');
 phone.innerHTML=`
  <header><time></time><i></i><span>▂▄▆  ▰</span></header>
  <div class="caller"><svg viewBox="0 0 48 48"><path d="M4 31h40v-9l-7-9H27v18M5 31V19l16-7v19M9 18v5q0 4 4 2M31 17v6h12M4 35h4m10 0h12m10 0h4"/><circle cx="13" cy="35" r="4"/><circle cx="35" cy="35" r="4"/></svg></div>
  <h2>Harbor Towing</h2><output aria-live="polite"></output>
  <article><small>PICKUP</small><strong></strong><small>DESTINATION</small><strong></strong><p></p></article>
  <button data-tow="dispatch" disabled>Request tow <em></em></button>
  <button class="hangup" aria-label="End call"><svg viewBox="0 0 24 24"><path d="M2 16l4-2 1-3q5-2 10 0l1 3 4 2 1-4q-11-10-22 0z"/></svg></button>
  <footer>End call</footer>`;
 document.body.append(phone);
 const status=phone.querySelector('output'),action=phone.querySelector('[data-tow]'),[from,to]=phone.querySelectorAll('strong');
 let quote=null,nextCheck=0,elapsed=0,previous='',message='';
 function end(){
  phone.hidden=true;p.callingTow=false;quote=null;
  document.body.classList.remove('onCall');$('game').focus();
 }
 function showQuote(){
  to.textContent=quote?quote.shop.name.replace(' · Repairs',''):'No accessible shop';
  phone.querySelector('time').textContent=formatCityTime(clock.minutes);
  phone.querySelector('p').textContent=quote?gpsDistance(quote.distance)+' · Repairs billed separately':'Move the vehicle to a reachable street.';
  action.querySelector('em').textContent=quote?'$'+quote.fare:'';
 }
 function call(location){
  if(p.callingTow)return;
  quote=quoteFor();nextCheck=0;elapsed=0;message='';previous='';
  from.textContent=location;
  showQuote();
  action.disabled=true;phone.hidden=false;p.callingTow=true;
  document.body.classList.add('onCall');update(0);
 }
 function update(dt){
  if(!p.callingTow)return;
  if(p.mode!==1||!p.health||p.crashed||!p.disabled||!p.lifeMode||p.changingSeat){end();return}
  elapsed+=dt;
  const connected=elapsed>=1.15;
  if(connected&&elapsed>=nextCheck&&(!quote||quote.points[0].distanceTo(p)>1.5)){
   const fresh=quoteFor();
   const changed=fresh?.shop.name!==quote?.shop.name||fresh?.fare!==quote?.fare;
   quote=fresh;showQuote();nextCheck=elapsed+.75;
   if(changed)message='Pickup updated · Check fare';
  }
  phone.querySelector('time').textContent=formatCityTime(clock.minutes);
  const seconds=Math.floor(elapsed-1.15);
  const timer=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  const text=message||(!connected?'Calling…':p.wanted?'Unavailable during pursuit':'Connected · '+timer);
  if(text!==previous){previous=status.textContent=text}
  action.disabled=!connected||!quote||!!p.wanted||quote.points[0].distanceTo(p)>1.5;
  phone.classList.toggle('connected',connected);
 }
 action.onclick=()=>{
  if(!p.callingTow||action.disabled||!quote)return;
  const error=approve(quote);
  if(error){message=error;update(0)}else end();
 };
 phone.querySelector('.hangup').onclick=end;
 return {call,update,end};
}
