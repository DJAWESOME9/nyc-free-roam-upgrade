'use strict';
// Skateboard: cruise the streets, ollie, flip, spin, grind, and bank combos.
function skateSystem({p,city,scene,world,notify,locked,life,hurt}){
 const T=THREE,{sin,cos,hypot,atan2,PI,floor,max,min,abs,round}=Math;
 const wrap=a=>atan2(sin(a),cos(a));
 const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
 const mat=(color,extra)=>new T.MeshStandardMaterial({color,roughness:.55,metalness:.25,...extra});
 const M={grip:mat(0x17181b,{roughness:.95}),deck:mat(0xff6a1f),truck:mat(0xb9c2c8,{metalness:.8}),wheel:mat(0xfff3c4),
  ramp:mat(0x9a7a52),lip:mat(0xe9edf0,{metalness:.8}),rail:mat(0xffc21f,{metalness:.7}),dark:mat(0x30343a)};
 const add=(g,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o};
 const box=(g,m,w,h,l,x,y,z)=>add(g,new T.BoxGeometry(w,h,l),m,x,y,z);

 // The board: its nose points to -z. "flip" rolls it, "shove" spins it flat.
 const board=new T.Group(),flip=new T.Group();board.add(flip);board.rotation.order='YXZ';board.visible=false;scene.add(board);
 box(flip,M.deck,.32,.035,.86,0,.13,0);box(flip,M.grip,.3,.012,.84,0,.153,0);
 for(const s of [-1,1]){
  const tip=box(flip,M.deck,.3,.035,.2,0,.16,s*.5);tip.rotation.x=-s*.36;
  box(flip,M.truck,.3,.05,.07,0,.085,s*.3);
  for(const x of [-.15,.15])add(flip,new T.CylinderGeometry(.055,.055,.06,12),M.wheel,x,.055,s*.3).rotation.z=PI/2;
 }

 // Rotate tricks around the deck, not the pavement.
 flip.position.y=.13;for(const part of flip.children)part.position.y-=.13;
 board.name="Skateboard";

 // Skate plazas: open ground near the start with two kickers facing each other and a grind rail.
 const ramps=[],rails=[];
 function open(x,z){return city.onLand(x,z)&&city.obstacle(x,z,1.2)<=0&&!(city.trees||[]).some(t=>abs(t[0]-x)<2&&abs(t[1]-z)<2)}
 function findPlazas(){
  const found=[],origin=city.start;
  for(let r=40;r<900&&found.length<3;r+=20)for(let i=0;i<24&&found.length<3;i++){
   const a=i*PI/12,x=origin.x+sin(a)*r,z=origin.z-cos(a)*r;
   if(found.some(f=>hypot(f.x-x,f.z-z)<220))continue;
   for(const yaw of [0,PI/2,.5,-.5,1.05,-1.05]){
    const dx=sin(yaw),dz=-cos(yaw);let clear=true;
    for(let u=-14;u<=14&&clear;u+=3.5)for(let v=-4.5;v<=4.5&&clear;v+=3){
     const X=x+dx*u-dz*v,Z=z+dz*u+dx*v,road=city.closest(X,Z);
     if(!open(X,Z)||road&&road.d<road.r.width/2+1)clear=false;
    }
    if(clear){found.push({x,z,yaw,name:'Skate plaza '+(found.length+1)});break}
   }
  }
  return found;
 }
 const plazas=findPlazas();
 function kicker(x,z,yaw){
  const g=new T.Group();g.position.set(x,city.ground(x,z),z);g.rotation.y=-yaw;scene.add(g);
  const shape=new T.Shape();shape.moveTo(-1.6,0);shape.quadraticCurveTo(.2,.05,1.6,1.15);shape.lineTo(1.6,0);shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:3,bevelEnabled:false,curveSegments:10});
  geo.translate(0,0,-1.5);geo.rotateY(PI/2);
  add(g,geo,M.ramp);box(g,M.lip,3.04,.08,.12,0,1.15,-1.6);
  ramps.push({x,z,dx:sin(yaw),dz:-cos(yaw),y:g.position.y});
 }
 function rail(x,z,yaw){
  const g=new T.Group();g.position.set(x,city.ground(x,z),z);g.rotation.y=-yaw;scene.add(g);
  box(g,M.rail,.12,.12,7,0,.62,0);for(const u of [-3,0,3])box(g,M.dark,.1,.6,.1,0,.3,u);
  rails.push({x,z,dx:sin(yaw),dz:-cos(yaw),y:g.position.y+.68});
 }
 for(const s of plazas){
  const dx=sin(s.yaw),dz=-cos(s.yaw);
  kicker(s.x+dx*10,s.z+dz*10,s.yaw);kicker(s.x-dx*10,s.z-dz*10,wrap(s.yaw+PI));
  rail(s.x-dz*3.2,s.z+dx*3.2,s.yaw);
 }

 // Height of the ramp surface under a point, or 0.
 function rampAt(x,z){
  for(const r of ramps){
   const u=(x-r.x)*r.dx+(z-r.z)*r.dz,v=-(x-r.x)*r.dz+(z-r.z)*r.dx;
   if(abs(u)<=1.6&&abs(v)<=1.55){const t=(u+1.6)/3.2;return {h:1.15*t*t,slope:.72*t,ramp:r}}
  }
  return null;
 }
 const floorAt=(x,z,y)=>city.ground(x,z,y)+(rampAt(x,z)?.h||0);

 // Every skate sound is made here. A few looping layers follow what the board is
 // doing (speed, carving, grinding, air) and short hits mark each event.
 let audio,hiss,master,voices=null,seam=0,kicked=false,crunch=0,under='sidewalk';
 // Overall level of every skate sound.
 const LOUD=.55;
 // What the wheels sit on: [filter, pitch, pitch per speed, Q, roll level, texture pitch, texture level, joint spacing, joint level].
 const grounds={
  road:    ['bandpass',250,12,.8,1.15,2400,0,7,.5],
  sidewalk:['bandpass',850,28,1.2,.85,2400,0,1.8,1.25],
  grass:   ['lowpass', 420,8,.6,.8,3800,.3,0,0],
  dirt:    ['bandpass',620,10,.5,.75,1700,.35,0,0],
  wet:     ['bandpass',1250,30,.5,.7,4200,.55,0,0],
  wood:    ['bandpass',230,14,.7,1,2400,0,0,0]
 };
 function surfaceUnder(){
  if(rampAt(p.x,p.z))return 'wood';
  const surface=city.groundSurface(p.x,p.y,p.z);
  if(surface==='grass')return 'grass';
  if(surface==='gravel')return 'dirt';
  if(surface==='puddle'||p.weather==='Rain')return 'wet';
  const near=city.closest?.(p.x,p.z);
  return near&&!near.r.path&&near.d<=near.r.width*.5?'road':'sidewalk';
 }
 const soft=()=>under==='grass'||under==='dirt';
 const muted=()=>p.paused||document.hidden||document.getElementById('audioBtn')?.getAttribute('aria-label')==='Turn sound on';
 const levels={};
 function hush(){for(const k in voices){const g=voices[k].gain.gain,t=audio.currentTime;g.cancelScheduledValues(t);g.value=0;levels[k]=0}}
 function syncAudio(audible){
  if(!master)return;
  master.gain.value=audible?LOUD:0;
  if(!audible)hush();
 }
 function sound(){
  if(muted())return null;
  try{
   if(!audio){
    const Audio=window.AudioContext||window.webkitAudioContext;
    audio=new Audio();master=audio.createGain();master.gain.value=LOUD;master.connect(audio.destination);
    hiss=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
    const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const layer=(type,hz,q)=>{
     const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
     source.buffer=hiss;source.loop=true;filter.type=type;filter.frequency.value=hz;filter.Q.value=q;gain.gain.value=0;
     source.connect(filter);filter.connect(gain);gain.connect(master);source.start(0,Math.random());
     return {filter,gain};
    };
    voices={roll:layer('bandpass',480,.7),carve:layer('bandpass',1900,1.6),grind:layer('bandpass',2900,7),wind:layer('lowpass',650,.5),texture:layer('bandpass',2400,.6)};
   }
   if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{audio=null;voices=null}
  return audio;
 }
 function set(name,level,hz){
  const v=voices[name],t=audio.currentTime;
  levels[name]=level;v.gain.gain.setTargetAtTime(level,t,.04);
  if(hz)v.filter.frequency.setTargetAtTime(hz,t,.05);
 }
 // One short filtered burst. `to` sweeps the pitch, `delay` places a second tap.
 function knock(freq,level=.5,length=.09,delay=0,to=0,q=2){
  if(muted()||!sound())return;
  const n=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),at=audio.currentTime+delay;
  n.buffer=hiss;f.type='bandpass';f.frequency.setValueAtTime(freq,at);f.Q.value=q;
  if(to)f.frequency.exponentialRampToValueAtTime(to,at+length);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(level,at+(to?length*.45:.004));g.gain.exponentialRampToValueAtTime(.001,at+length);
  n.connect(f);f.connect(g);g.connect(master);n.start(at,Math.random()*.4);n.stop(at+length+.02);
 }
 const flick={KeyJ:()=>knock(1400,.34,.24,0,4200),KeyK:()=>{knock(900,.3,.2,0,2100);knock(520,.25,.08,.12)},KeyX:()=>knock(4200,.32,.27,0,1300)};
 function mix(dt){
  if(muted()){if(voices)hush();return}
  if(!sound())return;
  const pace=min(1,speed/16),ground=!air&&!grind,moving=speed>.35;
  // Wheels: louder and brighter with speed, with their own voice on each surface.
  if(ground)under=surfaceUnder();
  const [type,base,rise,q,gain,grit,gritLevel,gap,joint]=grounds[under],rolling=ground&&moving;
  const level=rolling?min(.075,.008+speed*.0045):0;
  if(voices.roll.filter.type!==type)voices.roll.filter.type=type;
  voices.roll.filter.Q.value=q;
  set('roll',level*gain,base+speed*rise);
  // Blades brushing, loose grit or spray, depending on the ground. It flutters so it does not sound like a steady hiss.
  set('texture',level*gritLevel*(.75+.25*sin(clock*31)*sin(clock*12.7)),grit+speed*40);
  // Carving scrapes the urethane, harder the faster and tighter the turn. Grass and dirt swallow it.
  set('carve',ground&&speed>2?min(.045,abs(lean)*pace*.07)*(soft()?.15:1):0,1500+abs(lean)*900+speed*40);
  set('grind',grind?.11+.035*sin(clock*47)+.02*sin(clock*71):0,2500+speed*90);
  set('wind',air?.02+min(.05,abs(vy)*.006+abs(spin)*.008):0,420+speed*35+abs(vy)*60);
  // Joints clack front wheels then back: every slab on a sidewalk, only now and then on the road.
  if(rolling&&gap){
   seam+=speed*dt;
   if(seam>gap){seam=0;knock(720,(.035+pace*.09)*joint,.035);knock(640,(.025+pace*.07)*joint,.035,min(.12,.5/speed))}
  }
  // Loose stones tick and crackle under the wheels on dirt paths.
  if(rolling&&under==='dirt'){
   crunch-=speed*dt;
   if(crunch<0){crunch=.25+Math.random()*.6;knock(1300+Math.random()*3000,.05+Math.random()*.08+pace*.05,.02+Math.random()*.02,0,0,3)}
  }
  // The rear foot scuffs the ground once per push.
  if(ground&&stride>.28&&stride<.6){if(!kicked){kicked=true;knock(soft()?300:520,.2+(1-pace)*.12,.2,0,soft()?600:980,1)}}
  else kicked=false;
 }

 // Skate run: five floating letters at every plaza. The first grab starts the clock.
 const RUN=60,PRIZE=1000,letters=[];
 function letterSprite(ch){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  g.fillStyle='#ff6a1f';g.beginPath();g.arc(64,64,58,0,PI*2);g.fill();g.lineWidth=8;g.strokeStyle='#fff';g.stroke();
  g.fillStyle='#fff';g.font='900 78px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ch,64,69);
  const o=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c)}));o.scale.set(1.1,1.1,1);o.visible=false;scene.add(o);return o;
 }
 // [along the plaza, across it, height]: two need a kicker jump, one a grind.
 const spots=[[0,0,.95],[13.2,0,2.6],[-13.2,0,2.6],[0,3.2,1.5],[0,-3.4,.95]];
 for(const s of plazas){
  const dx=sin(s.yaw),dz=-cos(s.yaw);
  spots.forEach(([u,v,h],i)=>{
   const x=s.x+dx*u-dz*v,z=s.z+dz*u+dx*v,o=letterSprite('SKATE'[i]),y=city.ground(s.x,s.z)+h;
   o.position.set(x,y,z);letters.push({o,i,x,y,z,plaza:s});
  });
 }
 // After a finished or timed-out run the letters stay away for a few seconds, and its result stays on screen.
 let run=null,restUntil=0;
 function endRun(){run=null}
 function rest(){endRun();restUntil=clock+6}
 function collect(dt){
  if(run){run.left-=dt;if(run.left<=0){say('Time up · '+run.got.size+' of 5 letters. Grab one to try again.',4);rest()}}
  for(const l of letters){
   const here=!run||run.plaza===l.plaza;
   l.o.visible=p.skate&&clock>=restUntil&&here&&!run?.got.has(l.i);
   if(!l.o.visible)continue;
   l.o.position.y=l.y+sin(clock*3+l.i)*.08;
   if(hypot(p.x-l.x,p.z-l.z)>1.4||abs(p.y+.9-l.y)>1.2)continue;
   run||={plaza:l.plaza,got:new Set(),left:RUN};
   run.got.add(l.i);l.o.visible=false;knock(3200,.5,.18);
   if(run.got.size<5){say('SKATE'[l.i]+' · '+(5-run.got.size)+' to go',2);continue}
   const d=world.data,time=RUN-run.left,record=!d.skateRun||time<d.skateRun;
   if(p.lifeMode)d.cash+=PRIZE;else d.spent=(d.spent||0)-PRIZE;
   if(record)d.skateRun=time;
   d.skateRuns=(d.skateRuns||0)+1;
   world.save();rest();
   say('S-K-A-T-E complete in '+time.toFixed(1)+' s · +$'+PRIZE.toLocaleString('en-US')+(record?' · Fastest yet!':''),5);
   break;
  }
 }

 let speed=0,vy=0,air=false,airTime=0,spinRate=0,carve=0,settle=0,wobble=0,spin=0,trick=null,grab=0,grind=null,clock=0;
 let charge=null,grabbing=false,pending=null,landing=0,lean=0,stride=0,stepOff=null,mounting=null,stopOnLand=false;
 // Seconds to get the board out and hop on, and when the feet reach the deck.
 const MOUNT=.8,HOP=.55;
 const smooth=T.MathUtils.smoothstep;
 let combo=[],points=0,chain=0,score=0,messageUntil=0,message='';
 const tricks={KeyJ:{code:'KeyJ',name:'Kickflip',points:300,time:.37,axis:'z'},KeyK:{code:'KeyK',name:'Shove-it',points:250,time:.34,axis:'y'},KeyX:{code:'KeyX',name:'Heelflip',points:350,time:.4,axis:'z',back:true}};
 const say=(text,seconds=2.5)=>{message=text;messageUntil=clock+seconds};
 const best=()=>world.data.skateBest||0;

 // Skate school (Missions): three lessons, each one makes the board faster and
 // the ollie higher. Progress within a lesson lasts until a bail or reload.
 const lessons=[
  {name:'Speed',goal:'Hold full speed for 4 seconds'},
  {name:'Pop',goal:'Land 3 fully charged ollies (hold Space until the bar turns green)'},
  {name:'Flow',goal:'Land a Kickflip, Shove-it and Heelflip without bailing'}];
 const level=()=>min(3,world.data.skateLevel||0),flipsDone=new Set();
 let progress=0;
 const enrolled=()=>!!world.data.skateSchool&&level()<3;
 const tally=()=>level()===0?progress.toFixed(1)+' / 4 s':level()===1?progress+' / 3':flipsDone.size+' / 3';
 function graduate(){
  const done=level();world.data.skateLevel=done+1;progress=0;flipsDone.clear();
  if(done+1>=3)world.data.skateSchool=false;
  world.save();knock(2600,.25,.1,0,0,12);knock(3900,.25,.2,.1,0,12);
  say(done+1>=3?'Skate school complete · Top speed and jump fully upgraded!':'Lesson '+(done+1)+' done · Faster and higher! Next: '+lessons[done+1].goal,6);
 }
 function landedForSchool(){
  if(!enrolled())return;
  if(level()===1&&fullPop){if(++progress>=3)graduate()}
  else if(level()===2){for(const n of airFlips)flipsDone.add(n);if(flipsDone.size>=3)graduate()}
  fullPop=false;airFlips.length=0;
 }
 city.skateSchool={
  get level(){return level()},get active(){return enrolled()},get goal(){return lessons[min(2,level())].goal},
  start(){
   world.data.skateSchool=true;progress=0;flipsDone.clear();world.save();
   say('Skate school · '+lessons[level()].goal+' · B to get on the board',6);
   notify?.('Skate school · '+lessons[level()].goal);
   return plazas.reduce((a,b)=>hypot(p.x-b.x,p.z-b.z)<hypot(p.x-a.x,p.z-a.z)?b:a,plazas[0]);
  },
  cancel(){world.data.skateSchool=false;progress=0;flipsDone.clear();world.save()}
 };

 function mount(){
  if(p.skate||p.mode!==0||p.boat||p.paused||!p.health||p.crashed||p.ride||p.restrained||p.chute||p.knockdown||p.roofWalk||!p.grounded||locked())return false;
  p.skate=true;p.crouchOn=false;speed=min(4,hypot(p.vx||0,p.vz||0));mounting=0;vy=0;air=false;grind=null;trick=null;combo=[];points=chain=0;
  charge=null;board.visible=true;stepOff=null;pending=null;landing=lean=stride=seam=0;stopOnLand=false;kicked=false;sound();knock(700,.18,.07);
  say('W push · A/D carve · Space ollie (hold to jump higher) · J Kickflip · K Shove-it · X Heelflip · Shift grab in air',7);
  return true;
 }
 function leave(){
  if(!p.skate&&!stepOff)return;
  charge=null;p.skate=false;stepOff=null;mounting=null;stopOnLand=false;pending=null;board.visible=false;endRun();for(const l of letters)l.o.visible=false;combo=[];points=chain=0;grind=null;air=false;
  if(voices)hush();
 }
 function dismount(){
  if(stepOff)return;
  if(air){stopOnLand=true;return}
  bank();charge=null;
  if(voices)hush();
  // Foot down, board up into the hand, then strapped to the pack.
  knock(260,.3,.09,.08);knock(1100,.25,.07,.45);knock(2300,.16,.05,1.1);
  // Moving fast, he hops off and runs it out before picking the board up.
  stepOff={t:0,run:mounting===null&&speed>3?speed:0,yaw:p.yaw};mounting=null;
  if(!stepOff.run)settleStepOff();
  speed=0;p.vy=0;p.grounded=true;p.clearance=0;
  endRun();for(const l of letters)l.o.visible=false;
 }
 function settleStepOff(){
  const x=p.x,z=p.z,y=p.y,yaw=stepOff.yaw,sideX=cos(yaw),sideZ=sin(yaw);
  const side=[1,-1].find(d=>city.onLand(x+d*.46*sideX,z+d*.46*sideZ)&&city.obstacle(x+d*.46*sideX,z+d*.46*sideZ,.22)<=y+.35)||0;
  Object.assign(stepOff,{run:0,x,z,y,sideX:side*sideX,sideZ:side*sideZ});p.vx=p.vz=p.speed=0;
 }
 // Keep rolling along the heading unless something is in the way.
 function coast(v,dt){
  const x=p.x+sin(p.yaw)*v*dt,z=p.z-cos(p.yaw)*v*dt;
  if(city.streetHit?.(p.x,p.z,x,z,p.y)||!city.onLand(x,z)||city.obstacle(x,z,.3)>p.y+.35)return false;
  p.x=x;p.z=z;p.y=floorAt(x,z,p.y);p.vx=sin(p.yaw)*v;p.vz=-cos(p.yaw)*v;p.speed=v;return true;
 }
 function addTrick(name,value){combo.push(name);points+=value;chain++}
 function bank(){
  if(!combo.length)return;
  const total=points*chain;score+=total;
  const record=total>best();
  if(record){world.data.skateBest=total;world.save();knock(2600,.2,.1,.1,0,12);knock(3900,.2,.16,.19,0,12)}
  say(combo.slice(-4).join(' + ')+' · +'+total.toLocaleString('en-US')+(record?' · New best!':''),3);
  combo=[];points=chain=0;
 }
 function bail(why){
  combo=[];points=chain=0;
  flipsDone.clear();progress=0;
  leave();
  // Body slam, then the loose board clattering away.
  knock(150,.8,.28);[.14,.27,.36,.43].forEach((t,i)=>knock(1150-i*140,.38-i*.07,.07,t));
  p.y=city.ground(p.x,p.z,p.y);p.vx=p.vz=p.vy=0;p.speed=0;p.grounded=true;p.clearance=0;p.knockdown=1.6;
  say(why,2.5);
 }
 const FULL=.6;
 let fullPop=false;
 const airFlips=[];
 // Hold to wind up, release to pop. A tap is the normal ollie; a full charge clears a car.
 const power=()=>(grind?5.1:6.15)+level()*.15+(2.65+level()*.5)*min(1,(charge||0)/FULL);
 function release(code){
  if(code!=='Space'||charge===null)return;
  if(p.skate&&!stepOff&&!air&&!p.paused)pop(power());
  charge=null;
 }
 function cancel(){charge=null}
 function pop(power){
  fullPop=charge!==null&&charge>=FULL;airFlips.length=0;charge=null;
  air=true;airTime=0;spin=spinRate=settle=wobble=0;grab=0;grind=null;vy=power;
  // Tail snap, then the nose clicking up.
  knock(950,.55,.07);knock(2400,.28,.05,.045);
 }
 function land(y){
  // How far the board is from pointing along the line of travel, forwards or backwards.
  const miss=abs(spin-round(spin/PI)*PI);
  if(miss>1.36&&speed>6)return bail('Bailed · landed sideways');
  const sketchy=miss>.95;
  if(sketchy){speed*=.65;wobble=1;say('Sketchy landing · Saved it',1.6)}else landedForSchool();
  settle=spin-round(spin/PI)*PI;spinRate=0;
  trick=null;pending=null;
  const half=sketchy?0:round(abs(spin)/PI);
  if(half){addTrick(half*180+'',half*200)}
  if(grab>.25)addTrick('Grab',round(grab*300));
  if(airTime>.9)addTrick('Big air',round(airTime*200));
  const hard=min(1,abs(vy)/10+airTime*.25);
  air=false;vy=0;p.y=y;landing=1;
  // Both trucks hit, heavier the further you fell.
  under=surfaceUnder();
  knock(380-hard*200,.3+hard*.5,.1+hard*.09);knock(soft()?450:900,(.18+hard*.25)*(soft()?.35:1),.07,.035);
  if(stopOnLand){stopOnLand=false;dismount()}
 }

 function drive(dt,input){
  if(stepOff){
   const a=stepOff;
   if(a.run){
    a.run=max(0,a.run-7*dt);
    if(a.run<1.6||!coast(a.run,dt))settleStepOff();
    return;
   }
   a.t+=dt;
   const step=smooth(a.t,.06,.43);p.x=a.x+a.sideX*.46*step;p.z=a.z+a.sideZ*.46*step;
   p.y=city.ground(p.x,p.z,a.y);
   if(a.t>=1.5)leave();
   return;
  }
  if(mounting!==null){
   const before=mounting;mounting+=dt;
   if(speed&&!coast(speed,dt))speed=0;
   if(before<HOP&&mounting>=HOP){speed=max(speed,4);landing=.8;knock(330,.4,.11)}
   if(mounting>=MOUNT)mounting=null;
   p.vx=sin(p.yaw)*speed;p.vz=-cos(p.yaw)*speed;p.speed=speed;
   return;
  }
  landing=max(0,landing-dt*4.4);
  wobble=max(0,wobble-dt*1.4);settle=damp(settle,0,9,dt);
  carve=damp(carve,input.turn,input.turn?10:14,dt);
  if(charge!==null)charge=min(FULL,charge+dt);
  const throttle=input.dir,boost=input.boost;
  lean=damp(lean,input.turn*min(1,speed/5),9,dt);
  stride=air||grind||throttle<=0?0:(stride+dt*(1.35+speed*.11))%1;
  const view=p.yaw+p.orbit;
  if(!air&&!grind){
   const top=(boost?16:11.5)+level()*1.6;
   if(throttle>0&&speed<top)speed+=(boost?9:6)*dt;
   else if(throttle<0)speed=max(0,speed-11*dt);
   speed=max(0,speed-(.35+max(0,speed-top))*dt);
   p.yaw=wrap(p.yaw+carve*(2.7-speed*.07)*dt);
  }else if(air){
   // Spin eases in and out, keeps a little momentum, and squares itself up when let go.
   const held=abs(input.turn)>.12;
   spinRate=damp(spinRate,held?input.turn*7.6:0,held?11:16,dt);
   spin+=spinRate*dt;
   const target=round((spin+spinRate*.1)/PI)*PI,soon=vy<0&&p.y-floorAt(p.x,p.z,p.y)<1.1;
   if(!held)spin=damp(spin,target,13,dt);
   // Just above the ground a near-square board is helped the rest of the way.
   else if(soon&&abs(target-spin)<1)spin=damp(spin,target,7,dt);
   // Steer the line a little in the air to aim at a rail or a clear patch.
   p.yaw=wrap(p.yaw+carve*.75*dt);
   airTime+=dt;
   grabbing=!!boost;if(boost)grab+=dt;
  }
  p.orbit=damp(p.orbit,0,speed>2?2.5:0,dt);
  const dx=sin(p.yaw),dz=-cos(p.yaw);
  const x=p.x+dx*speed*dt,z=p.z+dz*speed*dt;
  const on=rampAt(p.x,p.z);
  const post=city.streetHit?.(p.x,p.z,x,z,p.y);
  if(!post&&city.onLand(x,z)&&city.obstacle(x,z,.3)<=p.y+.35){p.x=x;p.z=z}
  else{
   if(speed>11)return bail('Slammed into '+(post||'a wall'));
   if(speed>4)wobble=1;
   speed*=.2;
  }
  if(grind){
   const u=(p.x-grind.rail.x)*grind.rail.dx+(p.z-grind.rail.z)*grind.rail.dz;
   p.y=grind.rail.y;points+=dt*260;
   if(abs(u)>3.5){grind=null;pop(2.4)}
  }else if(air){
   vy-=14*dt;p.y+=vy*dt;
   const ground=floorAt(p.x,p.z,p.y);
   const remaining=(vy+Math.sqrt(vy*vy+28*max(0,p.y-ground)))/14;
   if(pending&&!trick){
    const next=tricks[pending];pending=null;
    if(remaining>=.21){trick={...next,time:min(next.time,remaining-.045),t:0};flick[next.code]()}
   }
   if(trick){
    trick.t+=dt;
    if(trick.t>=trick.time){addTrick(trick.name,trick.points);airFlips.push(trick.name);trick=null;knock(1700,.42,.05)}
   }
   if(vy<0&&speed>1.4)for(const r of rails){
    const u=(p.x-r.x)*r.dx+(p.z-r.z)*r.dz,v=-(p.x-r.x)*r.dz+(p.z-r.z)*r.dx,along=dx*r.dx+dz*r.dz;
    if(abs(u)<3.6&&abs(v)<.75&&abs(p.y-r.y)<.3&&abs(along)>.8&&!trick){
     air=false;grind={rail:r};p.y=r.y;p.x=r.x+r.dx*u;p.z=r.z+r.dz*u;p.yaw=atan2(r.dx*(along>0?1:-1),-r.dz*(along>0?1:-1));
     addTrick('50-50 grind',250);knock(3100,.55,.16,0,0,9);knock(420,.45,.09);break;
    }
   }
   if(air&&p.y<=ground){land(ground);if(!p.skate)return}
  }else{
   const ground=floorAt(p.x,p.z,p.y);
   // Rolling off the lip of a kicker launches the board.
   if(on&&!rampAt(p.x,p.z)&&on.slope>.55&&dx*on.ramp.dx+dz*on.ramp.dz>.6){
    p.y=on.ramp.y+on.h;pop(2+speed*.42);addTrick('Launch',150);
   }else if(ground<p.y-.3){air=true;airTime=0;spin=spinRate=0;grab=0;vy=0}
   else p.y=ground;
  }
  for(const car of life.nearby||[]){
   if(!car.car||abs(p.y-car.y)>1.3)continue;
   const rx=p.x-car.x,rz=p.z-car.z,c=cos(car.yaw),s=sin(car.yaw);
   if(abs(rx*c+rz*s)<1.15&&abs(rz*c-rx*s)<2.45&&(speed>3||hypot(car.vx||0,car.vz||0)>3)){
    hurt(min(30,6+speed+hypot(car.vx||0,car.vz||0)));return bail('Hit by a car');
   }
  }
  p.vx=dx*speed;p.vz=dz*speed;p.vy=air?vy:0;p.speed=speed;p.grounded=!air;p.clearance=max(0,p.y-city.ground(p.x,p.z,p.y));
  if(input.mouse)p.orbit=wrap(view-p.yaw);
 }

 const hud=document.createElement('div');hud.id='skateHud';
 hud.style.cssText='position:fixed;left:50%;top:'+ (matchMedia('(pointer:coarse)').matches?104:136) +'px;transform:translateX(-50%);display:none;text-align:center;z-index:6;width:max-content;max-width:92vw;pointer-events:none;font:800 15px/1.35 system-ui,sans-serif;color:#fff;text-shadow:0 2px 6px #000';
 const scoreLine=document.createElement('div'),comboLine=document.createElement('div'),note=document.createElement('div');
 comboLine.style.cssText='font-size:26px;color:#ffd35a';note.style.cssText='font-size:14px';
 const meter=document.createElement('div'),fill=document.createElement('div');meter.id='skateCharge';
 meter.style.cssText='width:160px;height:10px;margin:6px auto 0;border-radius:6px;background:#122738cc;border:1px solid #fff8;overflow:hidden;display:none';
 fill.style.cssText='height:100%;width:0;background:#ffd35a';meter.append(fill);
 const lesson=document.createElement('div');lesson.id='skateLesson';lesson.style.cssText='font-size:14px;color:#53ff9a;white-space:normal';
 hud.append(scoreLine,lesson,comboLine,note,meter);
 const button=document.createElement('button');button.id='skateBtn';button.type='button';
 button.style.cssText='position:fixed;right:18px;bottom:190px;z-index:6;pointer-events:auto;background:#ff6a1f;color:#fff;border:0;border-radius:10px;padding:10px 14px;font:700 14px system-ui,sans-serif;cursor:pointer;display:none';
 button.onclick=()=>{button.blur();p.skate?dismount():mount()};
 // Phones have no J, K, X or Space, so tricks get their own buttons.
 const coarse=matchMedia('(pointer:coarse)').matches,pad=document.createElement('div');pad.id='skatePad';
 pad.style.cssText='position:fixed;left:50%;top:36dvh;transform:translateX(-50%);display:none;gap:6px;z-index:8;white-space:nowrap';
 for(const [label,code] of [['Ollie','Space'],['Kickflip','KeyJ'],['Shove-it','KeyK'],['Heelflip','KeyX']]){
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.style.cssText='pointer-events:auto;touch-action:none;background:#122738e6;color:#fff;border:1px solid #fff6;border-radius:12px;min-width:70px;min-height:46px;padding:0 8px;font:700 14px system-ui,sans-serif';
  b.onpointerdown=e=>{e.preventDefault();if(p.skate&&!p.paused){if(code==='Space')b.setPointerCapture(e.pointerId);key(code)}};
  if(code==='Space'){b.onpointerup=()=>release(code);b.onpointercancel=b.onlostpointercapture=cancel;b.oncontextmenu=e=>e.preventDefault()}
  pad.append(b);
 }
 document.getElementById('hud').append(hud,button,pad);
 const show=(el,on,display='block')=>{const v=on?display:'none';if(el.style.display!==v)el.style.display=v};
 const text=(el,value)=>{if(el.textContent!==value)el.textContent=value};

 function key(code){
  if(!p.skate)return code==='KeyB'&&mount();
  if(stepOff)return !['Escape','KeyP','KeyM','Tab','KeyL','Slash','Missions'].includes(code);
  if(code==='KeyB'||code==='KeyE'){dismount();return true}
  if(mounting!==null)return !['Escape','KeyP','KeyM','Tab','KeyL','Slash','Missions'].includes(code);
  if(code==='Space'){if(!air&&charge===null)charge=0;return true}
  // A trick key while winding up pops with whatever charge there is.
  if(tricks[code]){if(!air)pop(power());if(!trick)pending=code;return true}
  return !['Escape','KeyP','KeyM','Tab','KeyL','Slash','Missions'].includes(code);
 }
 function update(t,dt){
  clock=t;
  if(p.skate&&(!p.health||p.crashed||p.mode!==0||p.restrained||p.knockdown||p.boat||p.ride))leave();
  const can=p.mode===0&&!p.boat&&p.health>0&&!p.crashed&&!p.ride&&p.grounded&&!p.paused&&!locked();
  show(button,p.skate&&!p.paused||can);text(button,stepOff?'Stowing…':p.skate?'B · Step off':'B · Skateboard');
  if(p.paused){charge=null;show(hud,false);show(pad,false);syncAudio(false);return}
  if(p.skate&&!stepOff){
   collect(dt);
   if(enrolled()&&level()===0){
    progress=!air&&speed>=10.5?progress+dt:max(0,progress-dt);
    if(progress>=4)graduate();
   }
   // Coming to rest after a clean landing banks the combo.
   if(!air&&!grind&&!trick&&combo.length){airTime+=dt;if(airTime>2.2||speed<.5)bank()}
   if((air||grind)&&clock>=restUntil)messageUntil=0;
   mix(dt);
  }
  show(hud,p.skate||clock<messageUntil);
  show(meter,charge>.08);if(charge>.08){const full=charge>=FULL;fill.style.width=round(min(1,charge/FULL)*100)+'%';fill.style.background=full?'#53ff9a':'#ffd35a'}
  show(pad,p.skate&&!stepOff&&coarse,'flex');
  text(scoreLine,!p.skate?'':run?'Skate run · '+run.got.size+'/5 · '+Math.ceil(run.left)+' s':'Score '+score.toLocaleString('en-US')+' · Best combo '+best().toLocaleString('en-US'));
  text(lesson,p.skate&&enrolled()?'Skate school '+(level()+1)+'/3 · '+lessons[level()].goal+' · '+tally():'');
  text(comboLine,combo.length?combo.slice(-3).join(' + ')+'  '+round(points).toLocaleString('en-US')+' × '+chain:'');
  text(note,clock<messageUntil?message:'');
 }
 const deckA=new T.Vector3(),deckB=new T.Vector3(),pack=new T.Vector3(),grip=new T.Vector3();
 const flat=new T.Quaternion(),packed=new T.Quaternion(),q=new T.Quaternion(),angles=new T.Euler();
 function pose(model,walk){
  if(!walk||!model.userData.skatePose){board.visible=false;return}
  // Once stowed the board is inside the backpack, so it only shows while it is out.
  board.visible=!!p.skate;
  if(!board.visible)return;
  if(stepOff?.run){
   // The board rolls on beside him while he runs off the speed.
   const s=sin(p.yaw),c=cos(p.yaw);
   board.scale.setScalar(1);board.position.set(p.x+c*.55+s*.35,city.ground(p.x,p.z,p.y),p.z+s*.55-c*.35);
   board.rotation.set(0,-p.yaw,0,'YXZ');flip.rotation.set(0,0,0);
   return;
  }
  if(mounting!==null&&mounting<HOP){
   const chest=model.sockets.chest,u=mounting;
   chest.getWorldQuaternion(packed);packed.multiply(q.setFromEuler(angles.set(-PI/2,0,.22)));
   model.userData.skatePose(null,null,.2*sin(PI*smooth(u,.22,HOP)),0,0,0);
   const out=smooth(u,0,.16),take=smooth(u,.14,.32),drop=smooth(u,.32,HOP);
   chest.localToWorld(pack.set(0,.02,.3));chest.localToWorld(grip.set(0,.3,.48));pack.lerp(grip,out);
   model.localToWorld(grip.set(.39,.81,.04));
   board.position.copy(pack).lerp(grip,take).lerp(deckA.set(p.x,p.y,p.z),drop);
   flat.setFromEuler(angles.set(-PI/2*(1-drop),-p.yaw,0,'YXZ'));
   board.quaternion.copy(packed).slerp(flat,take);
   board.scale.setScalar(.25+.75*smooth(u,0,.3));
   board.localToWorld(grip.set(0,.095,-.23));
   model.userData.reachFor(grip,1,smooth(u,.05,.18)*(1-smooth(u,.4,HOP)));
   flip.rotation.set(0,0,0);
   return;
  }
  if(stepOff){
   const a=stepOff,t=a.t;
   {
    const step=smooth(t,.06,.43),bend=Math.sin(PI*smooth(t,.18,.87));
    model.rotation.y=-a.yaw+1.25*(1-step);
    model.userData.skatePose(null,null,.18*bend,0,0,step*(1-smooth(t,.38,.66)));
   }
   const chest=model.sockets.chest;
   chest.getWorldQuaternion(packed);
   packed.multiply(q.setFromEuler(angles.set(-PI/2,0,.22)));
   chest.localToWorld(pack.set(0,.24,.46));
   const tuck=smooth(t,.74,1.17);
   if(a){
    const lift=smooth(t,.32,.79);
    model.localToWorld(grip.set(.39,.81,.04));
    board.position.set(a.x,a.y,a.z).lerp(grip,lift).lerp(pack,tuck);
    board.position.x+=cos(model.rotation.y)*.32*sin(PI*tuck);
    board.position.z-=sin(model.rotation.y)*.32*sin(PI*tuck);
    flat.setFromEuler(angles.set(-PI/2*lift,-a.yaw*(1-lift)+model.rotation.y*lift,0,'YXZ'));
    board.quaternion.copy(flat).slerp(packed,tuck);
    // Last, it slides down into the bag.
    const sink=smooth(t,1.17,1.47);
    board.position.lerp(chest.localToWorld(deckA.set(0,.02,.3)),sink);
    board.scale.setScalar((1-.2*tuck)*(1-.75*sink));
    board.localToWorld(grip.set(0,.095,-.23));
    model.userData.reachFor(grip,1,smooth(t,.41,.64)*(1-smooth(t,1.25,1.45)));
    board.visible=t<1.47;
   }
   flip.rotation.set(0,0,0);
   return;
  }
  const step=stride?sin(stride*PI)**2:0;
  const phase=trick?smooth(trick.t,0,trick.time):0,twist=phase*(trick?.axis==='y'?PI:2*PI);
  flip.rotation.set(0,trick?.axis==='y'?twist:0,trick?.axis==='z'?twist*(trick.back?-1:1):0);
  const slope=!air&&!grind&&rampAt(p.x,p.z);
  const facing=slope?sin(p.yaw)*slope.ramp.dx-cos(p.yaw)*slope.ramp.dz:0;
  const pitch=slope?atan2(slope.slope,1)*facing:air?max(-.34,min(.34,-vy*.065)):0;
  const yaw=p.yaw+(air?spin:settle),sway=lean+wobble*.75*sin(clock*21);
  board.scale.setScalar(1);board.position.set(p.x,p.y,p.z);
  board.rotation.set(pitch,-yaw,-sway*.14*(air?.25:1),'YXZ');
  // Hopping on: rise onto the deck and turn side-on.
  const on=mounting===null?1:smooth(mounting,HOP,MOUNT);
  model.position.set(p.x,p.y+.16*on+.12*sin(PI*on),p.z);
  // Tip the rider and board the same way, about the direction of travel.
  model.quaternion.setFromEuler(angles.set(0,-yaw,-sway*.24*(air?.25:1),'YXZ')).multiply(q.setFromEuler(angles.set(0,1.25*on,0,'YXZ')));
  const kick=trick?sin(phase*PI):0;
  board.localToWorld(deckA.set(0,.16+.14*kick,-.25));
  board.localToWorld(deckB.set(-step*.29,.16-.155*step+.22*kick,.23+step*.35));
  model.worldToLocal(deckA);model.worldToLocal(deckB);
  const crouch=.17*min(1,(charge||0)/FULL)+.095+.095*landing+.08*abs(lean)+(air?.11+.07*kick:0)+.035*step+.12*wobble;
  model.userData.skatePose(deckA,deckB,crouch,sway,kick,0);
  if(air&&grab>.06&&grabbing)model.userData.reachFor(board.localToWorld(grip.set(.13,.155,0)),1,.8);
 }
 function frame(camera){
  const a=p.yaw+p.orbit,d=5.6*(p.close?.65:1)*(p.zoom||1),base=city.ground(p.x,p.z,p.y)+(p.y-city.ground(p.x,p.z,p.y))*.6;
  camera.position.set(p.x-sin(a)*d,base+2.5+p.pitch*4,p.z+cos(a)*d);
  camera.lookAt(p.x+sin(a)*2,base+1,p.z-cos(a)*2);
 }
 window.nycSkate=plazas;
 return {update,drive,key,release,cancel,pose,frame,leave,mount,syncAudio,plazas,letters,get run(){return run},get runout(){return !!stepOff?.run},get audio(){return {audio,master,levels,under}},get state(){return {air,grind:!!grind,speed,combo,chain,score,spin}}};
}
