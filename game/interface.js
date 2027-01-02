'use strict';
const $=id=>document.getElementById(id);
function paintHealth(box,value){
 const ratio=clamp(value/100,0,1),prev=box.vitalRatio;
 if(prev===ratio)return;
 const rising=prev!==undefined&&ratio>prev;
 box.vitalRatio=ratio;
 box.style.setProperty('--vital',ratio<=.25?'#ff645e':ratio<=.5?'#ffbf55':'#58edb3');
 const fill=box.querySelector('i'),trail=box.querySelector('em');
 fill.classList.toggle('healing',rising);
 fill.style.transform='scaleX('+ratio+')';
 if(trail){
  trail.style.transition=rising?'none':'';
  trail.style.transform='scaleX('+ratio+')';
 }
 box.setAttribute('aria-label','Health '+(ratio===0?'depleted':ratio<=.25?'critical':ratio<=.5?'low':ratio<1?'partially full':'full')+' · Supplies');
}
function formatCityTime(minutes){
 const hour=Math.floor(minutes/60);
 return (hour%12||12)+':'+String(Math.floor(minutes%60)).padStart(2,'0')+(hour<12?' AM':' PM');
}
function modeSelector(p,choose){
 const box=document.createElement('section');box.className='playModes';
 const choices=document.createElement('div');choices.setAttribute('role','group');choices.setAttribute('aria-label','Game mode');
 const help=document.createElement('p');
 help.textContent=p.lifeMode?'Earn money, follow GPS and pick up purchased aircraft at airports. Police are always on.':'Everything is free. Teleport from Places and turn police chases on or off.';
 for(const life of [false,true]){
  const b=document.createElement('button');
  b.dataset.playMode=life?'life':'free';b.textContent=life?'Life Mode':'Free Mode';
  b.setAttribute('aria-pressed',String(life===p.lifeMode));
  b.onclick=()=>{
   if(life===p.lifeMode)return;
   if(choose(life)===false)help.textContent='Finish your ride or recovery to switch modes.';
  };
  choices.append(b);
 }
 box.append(choices,help);return box;
}
function makeInterface(city,p,actions){
 const mini=$('minimap'),map=mini.getContext('2d'),comp=$('compass'),cg=comp.getContext('2d');
 const north=$('miniBtn').querySelector('.north'),northYaw=realNY?-29*PI/180:0;
 const atlas=document.createElement('canvas');atlas.width=5400;atlas.height=5610;let a=atlas.getContext('2d'),unit=.3;
 if(realNY){
  unit=matchMedia('(pointer:coarse)').matches?.14:.2;atlas.width=12000*unit;atlas.height=27000*unit;a.scale(unit,unit);a.translate(6000,13500);
  a.fillStyle='#122c41';a.fillRect(-6000,-13500,12000,27000);drawManhattan(a,city);
 }else{
 // Map the actual coastline, lots, runways and transport corridors.
 a.fillStyle='#103146';a.fillRect(0,0,atlas.width,atlas.height);a.scale(unit,unit);a.translate(7000,12000);
 a.lineCap=a.lineJoin='round';
 for(const b of city.shore.bands){
  a.beginPath();for(const [x,z] of b.path)a.lineTo(x,z);
  a.strokeStyle='#174456';a.lineWidth=79;a.stroke();
  a.strokeStyle='#245a67';a.lineWidth=24;a.stroke();
 }
 a.fillStyle='#435158';for(const [x,z,X,Z] of city.land)a.fillRect(x-2,z-2,X-x+4,Z-z+4);
 for(const [l,n,r,s] of counties){
  a.fillStyle=n<-58?'#384e44':l>0?'#465357':'#425452';a.fillRect(l*DX,n*DZ,(r-l)*DX,(s-n)*DZ);
 }
 for(const b of city.shore.bands){
  a.beginPath();a.moveTo(b.X,b.Z);for(const [x,z] of b.path)a.lineTo(x,z);
  a.lineTo(b.X+(b.dz?b.len:0),b.Z+(b.dx?b.len:0));a.closePath();
  a.fillStyle=({beach:'#d9bc83',bank:'#4d775b',quay:'#78888a',marsh:'#58856b'})[b.coast];a.fill();
 }
 a.fillStyle='#367058';for(const key of parkLots.keys()){const [i,j]=key.split(',').map(Number);a.fillRect(i*DX,j*DZ,DX,DZ)}
 for(const {x,z,park} of city.blocks){
  a.fillStyle=park?'#3d7157':'#505e65';a.fillRect(x+9,z+9,DX-18,DZ-18)
 }
 for(const {x,z,kind} of northernTowns){
  if(['forest','park','golf'].includes(kind)){a.fillStyle='#356951';a.fillRect(x-2*DX,z-2*DZ,5*DX,5*DZ)}
 }
 a.fillStyle='#3470548c';for(const [x,z,h] of city.forest)a.fillRect(x-h,z-h,2*h,2*h);
 for(const o of city.colliders){
  if(o.z>2400&&o.x<0&&o.x>-1700)continue;
  a.fillStyle=o.residence?'#344548':o.h>105?'#253440':'#33414d';
  a.fillRect(o.x-o.w,o.z-o.d,o.w*2,o.d*2);
 }
 a.beginPath();a.arc(-880,2870,95,0,TAU);a.fillStyle='#538061';a.fill();
 function road(s,width,color){a.beginPath();a.moveTo(s.x1,s.z1);a.lineTo(s.x2,s.z2);a.strokeStyle=color;a.lineWidth=width;a.stroke()}
 for(const s of city.streets){
  const major=s.x1===s.x2?s.x1%(4*DX)===0:s.z1%(4*DZ)===0;
  road(s,major?10:5.5,major?'#96a6ac':'#77878c');
 }
 for(const {x,z,dir} of airports){
  a.fillStyle='#4a6658';a.fillRect(x-1155,z-306,2310,612);
  a.fillStyle='#738083';a.fillRect(x-1100,z+dir*124-32,2200,64);
  const strip={x1:x-1100,x2:x+1100,z1:z,z2:z};
  road(strip,65,'#293945');a.setLineDash([41,27]);road(strip,7,'#d1dee3');a.setLineDash([]);
 }
 for(const {west,east,z} of hudsonTunnels){
  a.setLineDash([34,22]);road({x1:west,x2:east,z1:z,z2:z},13,'#e9b87c');a.setLineDash([]);
 }
 for(let i=0;i<ferryStops.length;i+=2){
  const l=ferryStops[i],r=ferryStops[i+1];a.setLineDash([19,15]);
  road({x1:l.x,z1:l.z,x2:r.x,z2:r.z},9,'#64d5e9');a.setLineDash([]);
 }
 const ways=[...city.rampPaths.map(r=>r.points),...metroRoads.map(({h,line,exits})=>exits.map(v=>({x:(h?v:line)*DX,z:(h?line:v)*DZ})))];
 for(const [width,color] of [[22,'#323d45'],[12,'#e6b068']]){
  a.beginPath();for(const way of ways){
   a.moveTo(way[0].x,way[0].z);for(const point of way)a.lineTo(point.x,point.z);
  }
  a.strokeStyle=color;a.lineWidth=width;a.stroke();
 }
 for(let b of city.bridges){let s={...b,z1:b.z,z2:b.z};road(s,31,'#253442');road(s,17,'#e2e5dc');road(s,7,'#657986')}
 a.fillStyle='#588259';a.fillRect(-1832,116,232,74);
 a.fillStyle='#426a56';a.fillRect(-295,-3455,590,1300);
 a.beginPath();for(const v of parkTrack)a.lineTo(v.x,v.z);a.strokeStyle='#86d7b9';a.lineWidth=8;a.stroke();
 a.beginPath();a.ellipse(0,-3062,167,144,0,0,TAU);a.fillStyle='#85ae60';a.fill();a.strokeStyle='#d5c8a3';a.lineWidth=5;a.stroke();
 a.fillStyle='#b7ae7a';a.fillRect(87,-3375,132,153);
 a.fillStyle='#183f56';for(let z=lakeZ-187;z<lakeZ+187;z+=2){let width=lakeWidth(z);a.fillRect(-width,z,2*width,4)}
 for(const l of railLines){
  a.strokeStyle='#'+l.color.toString(16).padStart(6,'0');a.lineWidth=7;a.beginPath();
  for(const s of l.stops)a.lineTo(s.x,s.z);a.stroke()
 }
 a.fillStyle='#ffffff';for(const s of stations)a.fillRect(s.x-9,s.z-9,18,18);
 road({x1:-39,z1:lakeZ,x2:39,z2:lakeZ},10,'#e0d2b0');
 }
 function arrow(g,x,y,angle,s){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(s,s);
  g.fillStyle='#ffb72d';g.strokeStyle='#fff9e7';g.lineWidth=2.2;g.lineJoin='round';g.shadowColor='#04121c';g.shadowBlur=7;
  g.beginPath();g.moveTo(0,-15);g.lineTo(11.5,12);g.lineTo(0,7);g.lineTo(-11.5,12);g.closePath();g.stroke();g.fill();g.restore()
 }
 function renderMap(){
  let radius=p.mode==2?1660: p.mode==1?540:315;
  if(p.mode!==2&&city.crossing(p.x,p.z,26))radius=950;
  if(p.police)radius=p.mode===2?590:320;
  map.fillStyle='#122c41';map.fillRect(0,0,420,420);
  const fixed=actions.display.minimap==='fixed';
  const heading=fixed?northYaw:p.view;
  map.save();map.translate(210,210);map.rotate(-heading);map.translate(-210,-210);
  map.drawImage(atlas,((realNY?6000:7000)+p.x-radius)*unit,((realNY?13500:12000)+p.z-radius)*unit,radius*2*unit,radius*2*unit,0,0,420,420);
  let ring=map.createRadialGradient(210,210,90,210,210,210);ring.addColorStop(0,'#121c2800');ring.addColorStop(1,'#000e1b68');map.fillStyle=ring;map.fillRect(0,0,420,420);
  if(!realNY)for(const mark of [...city.landmarks,{x:-880,z:2870}]){
   const x=210+(mark.x-p.x)*210/radius,z=210+(mark.z-p.z)*210/radius;
   if(Math.hypot(x-210,z-210)<36)continue;
   map.beginPath();map.arc(x,z,6,0,TAU);map.fillStyle='#e7e4ce';map.fill();map.lineWidth=3;map.strokeStyle='#142c3e';map.stroke();
  }
  // Uncollected hidden packages show as gold diamonds once they are within map range.
  // The next sky ring, pinned to the rim when far off.
  const ring_=window.nycRings?.next();
  if(ring_){
   let x=(ring_.x-p.x)*210/radius,y=(ring_.z-p.z)*210/radius;const far=Math.hypot(x,y);
   if(far>185){x*=185/far;y*=185/far}
   map.beginPath();map.arc(210+x,210+y,11,0,TAU);map.lineWidth=6;map.strokeStyle='#63ebbf';map.stroke();
  }
  // The street race line, in gold.
  const line=window.nycRaceLine?.()||[];
  if(line.length>1){
   map.save();map.beginPath();
   line.forEach((a,i)=>map[i?'lineTo':'moveTo'](210+(a.x-p.x)*210/radius,210+(a.z-p.z)*210/radius));
   map.lineWidth=9;map.lineCap=map.lineJoin='round';map.strokeStyle='#ffc832';map.stroke();map.restore();
  }
  // Street race rivals, pinned to the rim when they are off the map.
  for(const a of window.nycRivals?.()||[]){
   let x=(a.x-p.x)*210/radius,y=(a.z-p.z)*210/radius;const far=Math.hypot(x,y);
   if(far>185){x*=185/far;y*=185/far}
   map.beginPath();map.arc(210+x,210+y,9,0,TAU);map.fillStyle='#'+a.paint.toString(16).padStart(6,'0');map.fill();map.lineWidth=3;map.strokeStyle='#fff';map.stroke();
  }
  // Stunt ramps not yet landed show as blue triangles.
  for(const [i,a] of (window.nycStunts?.ramps||[]).entries()){
   const x=210+(a.x-p.x)*210/radius,y=210+(a.z-p.z)*210/radius;
   if(Math.hypot(x-210,y-210)>190||window.nycStunts.done().includes(i))continue;
   map.beginPath();map.moveTo(x,y-11);map.lineTo(x+10,y+8);map.lineTo(x-10,y+8);map.closePath();
   map.fillStyle='#35c8ff';map.fill();map.lineWidth=3;map.strokeStyle='#0b2a3d';map.stroke();
  }
  for(const a of window.nycPackages?.left()||[]){
   const x=210+(a.x-p.x)*210/radius,y=210+(a.z-p.z)*210/radius;
   if(Math.hypot(x-210,y-210)>190)continue;
   map.beginPath();map.moveTo(x,y-11);map.lineTo(x+9,y);map.lineTo(x,y+11);map.lineTo(x-9,y);map.closePath();
   map.fillStyle='#ffc832';map.fill();map.lineWidth=3;map.strokeStyle='#5a1f14';map.stroke();
  }
  if(p.navigation){
   const k=210/radius;drawGPS(map,p.navigation,210-p.x*k,210-p.z*k,k,true);
  }else if(p.destination){
   map.save();map.lineWidth=5;map.strokeStyle='#61f7d9';map.setLineDash([9,6]);map.beginPath();map.moveTo(210,210);
   map.lineTo(210+(p.destination.x-p.x)*210/radius,210+(p.destination.z-p.z)*210/radius);map.stroke();map.restore();
  }
  if(!realNY&&p.mode!==2)for(const bay of city.parkedAircraft||[]){
    if(!bay.model.visible||Math.abs(bay.x-p.x)>radius||Math.abs(bay.z-p.z)>radius)continue;
    const x=210+(bay.x-p.x)*210/radius,y=210+(bay.z-p.z)*210/radius;
    map.save();map.translate(x,y);map.rotate(bay.airport.dir*PI/2);
    map.fillStyle='#ffb44c';map.strokeStyle='#302018';map.lineWidth=2;
    map.beginPath();map.moveTo(0,-14);map.lineTo(12,5);map.lineTo(3,3);map.lineTo(3,11);map.lineTo(-3,11);map.lineTo(-3,3);map.lineTo(-12,5);map.closePath();map.fill();map.stroke();map.restore();
  }
  if(p.police){
   const scale=210/radius;
   // Every cone is filled once, as one shape per layer. Filling them one by one
   // stacked their tints until a high wanted level painted the whole map blue.
   const at=c=>[210+(c.x-p.x)*scale,210+(c.z-p.z)*scale];
   const sector=c=>{const [x,y]=at(c),a=c.yaw-PI/2;map.moveTo(x,y);map.arc(x,y,c.range*scale,a-c.half,a+c.half);map.closePath()};
   for(const [air,fill,line] of [[true,'#359aff17','#68beff66'],[false,'#359aff42','#68beffb0']]){
    map.beginPath();for(const c of actions.pursuit.cones)if(!!c.air===air)sector(c);
    map.fillStyle=fill;map.fill();map.strokeStyle=line;map.lineWidth=2;map.stroke();
   }
   for(const c of actions.pursuit.cones){
    const [x,y]=at(c);
    if(c.foot){map.fillStyle='#56beff';map.fillRect(x-5,y-5,10,10);map.strokeStyle='white';map.strokeRect(x-5,y-5,10,10);continue}
    map.beginPath();map.arc(x,y,c.air?9:6,0,TAU);map.fillStyle='#1472f2';map.fill();map.strokeStyle='white';map.stroke();
   }
   if(!realNY)for(const h of hideouts){
    const x=210+(h.x-p.x)*scale,y=210+(h.z-p.z)*scale;
    map.fillStyle='#53ffba';map.fillRect(x-6,y-12,12,24);
   }
  }
  // Red radar blips for anyone who is after you. Ones off the map sit on its rim.
  for(const b of p.blips||[]){
   let x=(b.x-p.x)*210/radius,y=(b.z-p.z)*210/radius;const k=Math.min(1,188/(Math.hypot(x,y)||1));x=210+x*k;y=210+y*k;
   map.beginPath();map.arc(x,y,b.boss?18:13,0,TAU);map.fillStyle=b.color||'#ff3b4f';map.fill();map.lineWidth=4;map.strokeStyle=b.boss?'#ffd24a':'#fff';map.stroke();
  }
  map.restore();
  if(!fixed){
   map.save();map.translate(210,210);
   const cone=map.createLinearGradient(0,0,0,-132);cone.addColorStop(0,'#ffc14b60');cone.addColorStop(1,'#ffd77000');
   map.fillStyle=cone;map.beginPath();map.moveTo(0,0);map.lineTo(-92,-132);map.lineTo(92,-132);map.fill();map.restore();
  }
  arrow(map,210,210,p.view-heading,2.25);
  const bearing=northYaw-heading;
  north.style.left=(50+39*Math.sin(bearing))+'%';
  north.style.top=(50-39*Math.cos(bearing))+'%';
 }
 function compass(){
  let w=comp.clientWidth,h=44;
  if(comp.width!==Math.round(w*2)||comp.height!==88){comp.width=w*2;comp.height=88}
  cg.setTransform(2,0,0,2,0,0);cg.clearRect(0,0,w,h);
  const head=(p.view-northYaw)*180/PI,spacing=Math.max(1.75,w/105),dirs=['N','NE','E','SE','S','SW','W','NW'];
  for(let i=Math.floor((head-60)/5)*5;i<head+60;i+=5){
   const x=w/2+(i-head)*spacing,off=Math.abs(x-w/2)/(w/2);if(off>.99)continue;
   cg.globalAlpha=clamp((1-off)*3,0,1);let big=i%15==0;
   cg.fillStyle=big?'white':'#ffffffaf';cg.fillRect(x,12,big?1.45:1,big?10:5);
   if(i%45==0){cg.textAlign='center';cg.font='bold 14px DM,Arial';cg.fillText(dirs[(i/45%8+8)%8],x,39)}
  }
  cg.globalAlpha=1
 }
 let last=-1,oldMode=-1,lastLife;
 function update(t,force=false){
  if(!force&&t-last<.055)return;last=t;
  renderMap();compass();
  if(lastLife!==p.lifeMode){
   lastLife=p.lifeMode;
   const air=document.querySelector('[data-mode="2"]');
   air.querySelector('span').textContent=p.lifeMode?'Aircraft':'Fly';
   air.title=p.lifeMode?'Buy aircraft and call them at airports':'Fly a helicopter';
  }
  if(oldMode!==p.mode){
   oldMode=p.mode;
   document.querySelectorAll('[data-mode]').forEach(b=>{let active=+b.dataset.mode===p.mode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',active)});
   $('rise').hidden=$('altitude').hidden=p.mode!==2;
   $('groundActions').hidden=p.mode===2;

   $('headlightBtn').hidden=p.mode!==1;
   $('footAction').textContent=p.mode===0?'Jump':'Brake';
  }
  const speed=Number.isFinite(p.speed)?Math.abs(p.speed):0;
  $('place').textContent=p.ride?.ferry?'Ferry → '+p.ride.to.name:p.plane?(p.plane.stolen?'Stolen · ':'')+planeTypes[p.jetSize].name+(p.grounded?' · W accelerate · E lift':speed>=machOne?' · Mach '+(speed/machOne).toFixed(2):p.afterburner?' · Afterburner':''):city.district(p.x,p.z);$('speedNum').textContent=Math.round(speed/MPH_TO_MPS);$('altNum').textContent=Math.max(0,Math.round((p.y+3)*3.28084));
  $('speedBar').style.width=clamp(speed/(p.mode===0?9:(p.plane?planeTypes[p.jetSize].speeds:vehicleLimits[p.mode===1?'car':'heli'])[1]*MPH_TO_MPS)*100,0,100)+'%';$('altBar').style.width=clamp(p.y/700*100,0,100)+'%';
  const minutes=actions.cityClock.minutes;
  paintHealth($('health'),p.health);
  const time=formatCityTime(minutes);
  $('dayTime').textContent=time;
  $('timeBtn').setAttribute('aria-label','Time of day, '+time);
  $('dayGlyph').textContent=minutes>=19*60||minutes<6*60?'☾':'☀';
  const condition=$('condition');condition.hidden=p.mode!==1;
  if(p.mode===1){
   const damage=p.crashDamage;
   let state=p.workName||garageCars[p.carStyle||0].name;
   if(p.disabled)state='Disabled';
   else if(p.flatTires)state='Flat tires';
   else if(damage?.engine>.28)state='Engine damage';
   else if(damage&&Math.abs(damage.fl-damage.fr)>.24)state='Steering damage';
   else if(damage&&Math.max(damage.fl,damage.fr,damage.rl,damage.rr)>.24)state='Suspension damage';
   else if(p.damage>0)state='Body damage';
   $('conditionText').textContent=state;
   $('conditionHint').textContent=(p.damage||p.flatTires)?(p.lifeMode?(p.disabled?'Tow / service':'Repair shop'):p.windowAim?controls.name('KeyZ')+' then '+controls.name('KeyR')+' to repair':controls.name('KeyR')+' to repair'):controls.name('Digit1')+' to exit';
   $('conditionBar').style.width=Math.max(3,(1-(p.damage||0))*100)+'%';
   condition.classList.toggle('broken',!!p.disabled);
  }
 }
 const row=(desc,...ks)=>'<div class="row">'+desc+'<span>'+ks.map(k=>'<kbd>'+k+'</kbd>').join('')+'</span></div>';
 const panel=$('panel'),content=$('content');let screen='';
 function showTime(){
  const clock=actions.cityClock;
  const presets=[['Sunrise',360],['Noon',720],['Sunset',1080],['Midnight',0]];
  content.innerHTML=`
   <div class="timePresets">
    ${presets.map(([name,minutes])=>`<button data-minutes="${minutes}">${name}</button>`).join('')}
   </div>
   <input id="timeSlider" type="range" min="0" max="1439" step="1" aria-label="Time of day">
   <div class="timeOptions">
    <label><input type="checkbox" id="autoTime">Auto cycle</label>
    <button class="primary" data-show="">Done</button>
   </div>`;
  const slider=$('timeSlider'),automatic=$('autoTime');
  const buttons=content.querySelectorAll('[data-minutes]');
  function sync(){
   const minutes=Math.floor(clock.minutes),time=formatCityTime(minutes);
   slider.value=minutes;
   slider.setAttribute('aria-valuetext',time);
   $('timeReadout').textContent=time;
   automatic.checked=clock.automatic;
   for(const button of buttons)button.setAttribute('aria-pressed',Number(button.dataset.minutes)===minutes);
  }
  function select(minutes){
   actions.setTime(minutes,false);
   sync();
  }
  for(const button of buttons)button.onclick=()=>select(Number(button.dataset.minutes));
  slider.oninput=()=>select(slider.valueAsNumber);
  automatic.onchange=()=>actions.setTime(clock.minutes,automatic.checked);
  sync();
 }
 const tutorialKey='nyc.tutorial.2';
 const objective=$('tutorialObjective');
 let tutorialSeen=false,practice=-1,progress=0;
 try{tutorialSeen=localStorage.getItem(tutorialKey)==='done'}catch{}
 function finishTutorial(){
  practice=-1;waiting=false;run++;
  objective.hidden=true;
  tutorialSeen=true;
  try{localStorage.setItem(tutorialKey,'done')}catch{}
 }
 // Each part waits for the player: they change vehicles the same way as in
 // normal play, and a finished part stays on screen before the next begins.
 const goals=[15,120,40],pause=3000;
 let waiting=false,run=0;
 function card(title,instruction){
  objective.querySelector('strong').textContent=title;
  objective.querySelector('span').textContent=instruction;
  objective.hidden=false;
 }
 function showPractice(){
  const touch=matchMedia('(pointer:coarse)').matches,key=controls.name;
  const move=key('KeyW')+' / '+key('KeyA')+' / '+key('KeyS')+' / '+key('KeyD');
  const [title,instruction]=[
   ['Walk','Walk around with '+(touch?'the left joystick.':move+'.')],
   p.mode===1?['Drive',touch?'Push the joystick up and drive down the street.':'Hold '+key('KeyW')+' to accelerate, '+key('KeyA')+' / '+key('KeyD')+' to steer, '+key('KeyS')+' to brake.']
    :['Get in a car',touch?'Tap Drive, or walk up to a car and enter it.':'Press 2, or walk up to a car and press '+key('KeyE')+'.'],
   p.mode===2?['Fly','Hold '+(touch?'+':key('KeyE'))+' to climb.']
    :['Get in the helicopter',touch?'Tap Fly.':'Press 3 when you are ready.'],
   ['Pick a destination',touch?'Open Places or the minimap and select a destination.':'Open Places with '+key('KeyL')+' and select a destination.']
  ][practice];
  card((practice+1)+' / 4 · '+title,instruction);
 }
 let shownMode=-1;
 function practiceMotion(before,moving,climbing){
  if(practice<0||practice>2||waiting||!p.health||p.crashed)return;
  if(shownMode!==p.mode){shownMode=p.mode;showPractice()}
  if(p.mode!==practice||before.mode!==p.mode)return;
  if(practice===2){
   if(climbing)progress+=Math.max(0,Math.min(2,p.y-before.y));
  }else if(moving){
   progress+=Math.min(2,Math.hypot(p.x-before.x,p.z-before.z));
  }
  if(progress<goals[practice])return;
  waiting=true;
  card('✓ '+['Walking','Driving','Flying'][practice]+' done',practice===2?'Stay up as long as you like. Next: pick a destination.':'Take your time. The next part is coming up.');
  const token=++run;
  setTimeout(()=>{
   if(token!==run||practice<0)return;
   practice+=practice===1&&p.lifeMode?2:1;progress=0;waiting=false;shownMode=p.mode;
   showPractice();
  },pause);
 }
 function tutorialPage(){
  $('panelTitle').textContent='Welcome to NYC';
  content.innerHTML='<p>Get moving on foot, behind the wheel and in a helicopter. Then pick a destination on the city map.</p><p>Explore freely or switch to Life Mode in Pause. Open Phone → Jobs when you want to earn money on a shift.</p><button id="tutorialNext" class="primary">Start practice</button><button id="tutorialSkip">Skip tutorial</button>';
  $('tutorialNext').onclick=()=>{
   if(!actions.practiceMode(0,true))return;
   practice=0;progress=0;waiting=false;shownMode=p.mode;run++;
   show('');showPractice();
  };
  $('tutorialSkip').onclick=()=>{finishTutorial();show('')};
  $('panelTitle').focus({preventScroll:true});
 }
 function tutorialKeyboard(e){
  if(screen!=='tutorial')return false;
  if(e.key==='Escape'){e.preventDefault();finishTutorial();show('')}
  if(e.key==='Tab'){
   const buttons=[...panel.querySelectorAll('button:not([hidden])')];
   const index=buttons.indexOf(document.activeElement),next=index+(e.shiftKey?-1:1);
   if(next<0||next>=buttons.length||index<0){
    e.preventDefault();buttons[e.shiftKey?buttons.length-1:0].focus();
   }
  }
  return true;
 }
 let closeMap;
 function show(type,shop){
  $('hud').inert=$('game').inert=type==='tutorial';
  $('panelTitle').tabIndex=-1;
  $('exitBtn').hidden=type==='tutorial';
  panel.classList.toggle('tutorialPanel',type==='tutorial');
  controls.cancel();closeMap?.();closeMap=null;
  $('shade').classList.toggle('timeOpen',type==='time');
  $('shade').classList.toggle('helicopterShopOpen',type==='helicopterShop');
  $('hud').hidden=type==='time';
  panel.classList.toggle('atlasPanel',type==='map');panel.scrollTop=0;
  p.mapOpen=type==='map';p.paused=!!type&&!(p.mapOpen&&practice!==3);screen=type;$('shade').hidden=!type;actions.clear();actions.volume();
  if(!type){$('game').focus({preventScroll:true});return}
  $('panelTitle').textContent=type=='controls'?'Controls':type=='map'?(practice===3?'Pick a destination':'City map'):'Paused';
  if(type==='tutorial'){tutorialPage();return}
  if(type==='time'){
   $('panelTitle').innerHTML='Time of day <output id="timeReadout" for="timeSlider"></output>';
   showTime();
  }else if(type==='helicopterShop'){
   $('panelTitle').textContent=shop.name;
   content.innerHTML='<div role="group" aria-label="Helicopter paint" id="paintOptions"></div><button class="primary" data-show="">Back to game</button>';
   const options=$('paintOptions');
   options.style.cssText='display:grid;gap:9px';
   for(const id of shop.paints){
    const {name,color}=helicopterPaints[id],button=document.createElement('button');
    button.className='paintOption';
    button.dataset.paint=id;
    const swatch=document.createElement('span');
    swatch.className='paintSwatch';
    swatch.style.setProperty('--paint','#'+color.toString(16).padStart(6,'0'));
    swatch.setAttribute('aria-hidden','true');
    button.append(swatch,name);
    button.setAttribute('aria-pressed',String(id===actions.helicopterPaint));
    button.onclick=()=>{
     actions.paintHelicopter(id);
     for(const option of options.children)option.setAttribute('aria-pressed',String(option===button));
    };
    options.append(button);
   }
  }else if(type=='controls'){
   content.innerHTML='<p>Press '+controls.name('KeyY')+' to honk while driving with sound enabled. Move the mouse to look and aim. Strafe without turning on foot. Press '+controls.name('Digit2')+' away from your parked car for walking directions. At a building, press '+controls.name('KeyE')+' to open the door, then walk through. Hold Alt to use the HUD. Escape releases the mouse.</p><p>Switch between Free Mode and Life Mode in Pause. Choose a destination with L or Tab. Life Mode gives directions on the minimap. Free Mode lets you travel instantly. In Life Mode, police are always active. Press 3 to buy aircraft, then call one for free at an airport. Police respond after an officer sees you, a witness reports you, or an alarm sounds. Repeat offenses raise your level. Stay out of the blue sight cones until the search ends. At four or five stars, duck into an accessible building after breaking sight, or get away from your last known position without being spotted. Hold '+controls.name('KeyQ')+' and move the mouse or scroll to choose a weapon. Release to equip. Buy weapons and ammo in Phone → Gear. Fire your equipped gun from a side window. R reloads. Holster with '+controls.name('KeyZ')+' and press R, or click the condition meter. Life Mode requires stopping at a repair shop and approving the estimate. Disabled cars can be towed. Free Mode repairs are instant. The missile arrow points toward the incoming threat. Change direction or loop with B or the Loop button. Roadblocks appear from three stars. Avoid yellow spike strips. Release Fire to cool aircraft machine guns. Ten seconds of continuous fire locks them for ten seconds. Police cars can swerve on blown tires, lose engine power and catch fire. Tanks have 300 HP. Interceptors join the chase at four stars. Hold E or + to loop a plane, or tap X or Roll for a barrel roll.</p><p>Press '+controls.name('Missions')+' to open missions. Press H to use a supply. Tap your health bar to pick one or find stores. Health recovers slowly after eight seconds without damage.</p><p>Headlights come on at dusk and in tunnels. Press F or tap Headlights to override until you exit the car.</p><p>Cars have momentum, suspension, tire grip and visible crash damage. Helicopters can descend close to streets. Hard impacts trigger an explosion. Tap the clock to set the time of day. Auto cycle runs a full day in 30 minutes.</p><p>On touchscreens, tap Gear to shop or hold it and slide to a weapon. Use the joystick to move and drag the scenery to look around. Hold Boost to run or drive faster. Tap Jump on foot or Headlights while driving. Use + and − to change altitude.</p><button class="primary" data-show="">Back to game</button>';
   controls.panel(content);
  }else if(type=='pause'){
   content.innerHTML='<button class="primary" data-show="">Resume</button><button data-show="time">Time of day</button><button data-show="map">City map</button><button data-show="controls">Controls</button><button data-show="tutorial">Tutorial</button><button id="reset">Return to East River</button>';
   if(practice>=0){
    const skip=document.createElement('button');skip.textContent='Skip tutorial';
    skip.onclick=()=>{finishTutorial();show('')};content.append(skip);
   }
   content.prepend(modeSelector(p,on=>{
    if(!actions.setPlayMode(on))return false;
    show('pause');
   }));
   const weather=document.createElement('button');
   function syncWeather(){weather.textContent='Weather · '+(p.weather||'Clear')}
   weather.onclick=()=>{
    actions.nextWeather();syncWeather();
   };
   syncWeather();content.insertBefore(weather,$('reset'));
   content.insertBefore(worldSwitch(),$('reset'));
   const police=document.createElement('button');
   const label=()=>{
    police.disabled=p.lifeMode;
    police.textContent=p.lifeMode?'Police chase · Always on':'Police chase · '+(p.police?'On':'Off');
    police.setAttribute('aria-pressed',String(!!p.police));
   };
   label();police.onclick=()=>{actions.toggleChase();label()};
   content.insertBefore(police,$('reset'));
   const settings=document.createElement('div');
   settings.className='displaySettings';
   settings.innerHTML='<label>Frame rate <select id="frameCap"><option value="0">Uncapped</option><option value="60">60 FPS</option><option value="30">30 FPS</option><option value="20">20 FPS</option></select></label><label>Graphics <select id="quality"><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></label>';
   settings.innerHTML+='<label>Motion blur <select id="blurLevel"><option value="0">Off</option><option value="1">Light</option><option value="2">Full</option></select></label><label>Color grading <select id="colorGrade"><option value="1">Film</option><option value="0">Neutral</option></select></label>';
   settings.innerHTML+='<label>Minimap <select id="minimapMode"><option value="rotating">Rotating (Player-Facing)</option><option value="fixed">Fixed (North-Locked)</option></select></label>';
   content.insertBefore(settings,$('reset'));
   $('frameCap').value=String(actions.display.fps);$('quality').value=actions.display.quality;
   $('blurLevel').value=actions.display.blur;$('colorGrade').value=actions.display.grade;
   $('minimapMode').value=actions.display.minimap;
   settings.onchange=()=>actions.setDisplay(Number($('frameCap').value),$('quality').value,+$('blurLevel').value,+$('colorGrade').value,$('minimapMode').value);
   if(document.fullscreenEnabled){
    let toggle=document.createElement('button');toggle.textContent=document.fullscreenElement?'Exit full screen':'Full screen';
    toggle.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();show('')}catch{toggle.textContent='Full screen is unavailable here'}};content.insertBefore(toggle,$('reset'))
   }
   if(p.lifeMode)$('reset').remove();else $('reset').onclick=()=>{actions.reset();show('')};
  }else{
   const select=action=>(...args)=>{
    const result=action(...args);
    if(practice===3&&p.health&&!p.crashed)finishTutorial();
    return result;
   };
   const mapActions={...actions,visit:select(actions.visit),travel:select(actions.travel)};
   if(realNY)closeMap=showManhattan(content,atlas,p,city,mapActions,()=>show(''),arrow);else closeMap=showPlaces(content,atlas,p,mapActions,()=>show(''),arrow,city);
  }
  for(let b of content.querySelectorAll('[data-show]'))b.onclick=()=>show(b.dataset.show);
  $('exitBtn').focus({preventScroll:true});
 }
 for(const btn of document.querySelectorAll('[data-mode]'))btn.onclick=()=>{actions.mode(+btn.dataset.mode);$('game').focus({preventScroll:true})};
 $('timeBtn').onclick=()=>show('time');
 $('placesBtn').onclick=$('miniBtn').onclick=()=>show('map');$('pauseBtn').onclick=()=>show('pause');$('controlsBtn').onclick=()=>show('controls');$('exitBtn').onclick=()=>show('');
 // Sound starts on. Browsers only allow audio after a key or click, so it
// begins with the first one. Muting is remembered.
 let soundOn=false,muted=false;try{muted=localStorage.getItem('nyc.sound')==='off'}catch{}
 const soundIcon=()=>{$('audioBtn').querySelector('use').setAttribute('href',muted?'#mute':'#sound');$('audioBtn').setAttribute('aria-label','Turn sound '+(muted?'on':'off'))};
 const firstSound=e=>{
  if(muted||e.target?.closest?.('#audioBtn'))return;
  if(!soundOn)soundOn=actions.sound();else actions.wake();
 };
 for(const type of ['keydown','pointerdown','pointerup','click'])addEventListener(type,firstSound,true);
 $('audioBtn').onclick=()=>{
  if(soundOn||muted){soundOn=actions.sound();muted=!soundOn}else muted=true;
  try{localStorage.setItem('nyc.sound',muted?'off':'on')}catch{}
  soundIcon();$('game').focus({preventScroll:true});
 };
 soundIcon();
 $('shade').onclick=e=>{if(e.target===$('shade')&&screen!=='tutorial')show('')};
 return {update,show,tutorialKeyboard,practiceMotion,get practicing(){return practice>=0&&practice<3},firstPlay(){if(!tutorialSeen)show('tutorial')},toggle(type){show(screen==type?'':type)}}
}
