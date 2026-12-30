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

 let audio,roll,rollGain,hiss;
 const muted=()=>document.getElementById('audioBtn')?.getAttribute('aria-label')==='Turn sound on';
 function sound(){
  try{
   if(!audio){
    audio=new AudioContext();
    hiss=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
    const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    roll=audio.createBufferSource();roll.buffer=hiss;roll.loop=true;
    const f=audio.createBiquadFilter();f.type='bandpass';f.frequency.value=480;f.Q.value=.7;
    rollGain=audio.createGain();rollGain.gain.value=0;roll.connect(f);f.connect(rollGain);rollGain.connect(audio.destination);roll.start();
   }
   if(audio.state==='suspended')audio.resume();
  }catch{audio=null}
  return audio;
 }
 function knock(freq,level=.5,length=.09){
  if(muted()||!sound())return;
  const n=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),at=audio.currentTime;
  n.buffer=hiss;f.type='bandpass';f.frequency.value=freq;f.Q.value=2;g.gain.setValueAtTime(level,at);g.gain.exponentialRampToValueAtTime(.001,at+length);
  n.connect(f);f.connect(g);g.connect(audio.destination);n.start(at);n.stop(at+length+.02);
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

 let speed=0,vy=0,air=false,airTime=0,spin=0,trick=null,grab=0,grind=null,clock=0;
 let combo=[],points=0,chain=0,score=0,messageUntil=0,message='';
 const tricks={KeyJ:{name:'Kickflip',points:300,time:.5,axis:'z'},KeyK:{name:'Shove-it',points:250,time:.45,axis:'y'},KeyX:{name:'Heelflip',points:350,time:.55,axis:'z',back:true}};
 const say=(text,seconds=2.5)=>{message=text;messageUntil=clock+seconds};
 const best=()=>world.data.skateBest||0;

 function mount(){
  if(p.skate||p.mode!==0||p.boat||!p.health||p.crashed||p.ride||p.restrained||p.chute||p.knockdown||p.roofWalk||!p.grounded||locked())return false;
  p.skate=true;p.crouchOn=false;speed=4;vy=0;air=false;grind=null;trick=null;combo=[];points=chain=0;
  board.visible=true;sound();
  say('W push · A/D carve · Space ollie · In the air: J K X flips, A/D spin, Shift grab · Grab S-K-A-T-E at a plaza for $1,000',7);
  return true;
 }
 function leave(){
  if(!p.skate)return;
  p.skate=false;board.visible=false;endRun();for(const l of letters)l.o.visible=false;combo=[];points=chain=0;grind=null;air=false;
  if(rollGain)rollGain.gain.value=0;
 }
 function dismount(){
  bank();leave();
  p.y=city.ground(p.x,p.z,p.y);p.vx=p.vz=p.vy=0;p.speed=0;p.grounded=true;p.clearance=0;
 }
 function addTrick(name,value){combo.push(name);points+=value;chain++}
 function bank(){
  if(!combo.length)return;
  const total=points*chain;score+=total;
  const record=total>best();
  if(record){world.data.skateBest=total;world.save()}
  say(combo.slice(-4).join(' + ')+' · +'+total.toLocaleString('en-US')+(record?' · New best!':''),3);
  combo=[];points=chain=0;
 }
 function bail(why){
  combo=[];points=chain=0;knock(160,.8,.25);
  leave();
  p.y=city.ground(p.x,p.z,p.y);p.vx=p.vz=p.vy=0;p.speed=0;p.grounded=true;p.clearance=0;p.knockdown=1.6;
  say(why,2.5);
 }
 function pop(power){
  air=true;airTime=0;spin=0;grab=0;grind=null;vy=power;knock(1500,.6);
 }
 function land(y){
  const off=abs(wrap(spin));
  if(trick||off>.75&&off<PI-.75)return bail('Bailed · land it flat');
  const half=round(abs(spin)/PI);
  if(half){addTrick(half*180+'',half*200)}
  if(grab>.25)addTrick('Grab',round(grab*300));
  if(airTime>.9)addTrick('Big air',round(airTime*200));
  air=false;vy=0;p.y=y;knock(380,.6,.12);
 }

 function drive(dt,input){
  const throttle=input.dir,boost=input.boost;
  const view=p.yaw+p.orbit;
  if(!air&&!grind){
   const top=boost?16:11.5;
   if(throttle>0&&speed<top)speed+=(boost?9:6)*dt;
   else if(throttle<0)speed=max(0,speed-11*dt);
   speed=max(0,speed-(.35+max(0,speed-top))*dt);
   p.yaw=wrap(p.yaw+input.turn*(2.7-speed*.07)*dt);
  }else if(air){
   spin+=input.turn*7.2*dt;airTime+=dt;
   if(boost)grab+=dt;
  }
  p.orbit=damp(p.orbit,0,speed>2?2.5:0,dt);
  const dx=sin(p.yaw),dz=-cos(p.yaw);
  const x=p.x+dx*speed*dt,z=p.z+dz*speed*dt;
  const on=rampAt(p.x,p.z);
  if(city.onLand(x,z)&&city.obstacle(x,z,.3)<=p.y+.35){p.x=x;p.z=z}
  else{
   if(speed>7.5)return bail('Slammed into a wall');
   speed*=.2;
  }
  if(grind){
   const u=(p.x-grind.rail.x)*grind.rail.dx+(p.z-grind.rail.z)*grind.rail.dz;
   p.y=grind.rail.y;points+=dt*260;
   if(abs(u)>3.5){grind=null;pop(2.4)}
  }else if(air){
   vy-=14*dt;p.y+=vy*dt;
   if(vy<0)for(const r of rails){
    const u=(p.x-r.x)*r.dx+(p.z-r.z)*r.dz,v=-(p.x-r.x)*r.dz+(p.z-r.z)*r.dx,along=dx*r.dx+dz*r.dz;
    if(abs(u)<3.6&&abs(v)<.75&&abs(p.y-r.y)<.3&&abs(along)>.8&&!trick){
     air=false;grind={rail:r};p.y=r.y;p.x=r.x+r.dx*u;p.z=r.z+r.dz*u;p.yaw=atan2(r.dx*(along>0?1:-1),-r.dz*(along>0?1:-1));
     addTrick('50-50 grind',250);knock(2600,.4,.2);break;
    }
   }
   const ground=floorAt(p.x,p.z,p.y);
   if(air&&p.y<=ground){land(ground);if(!p.skate)return}
  }else{
   const ground=floorAt(p.x,p.z,p.y);
   // Rolling off the lip of a kicker launches the board.
   if(on&&!rampAt(p.x,p.z)&&on.slope>.55&&dx*on.ramp.dx+dz*on.ramp.dz>.6){
    p.y=on.ramp.y+on.h;pop(2+speed*.42);addTrick('Launch',150);
   }else if(ground<p.y-.3){air=true;airTime=0;spin=0;grab=0;vy=0}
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
 hud.style.cssText='position:fixed;left:50%;top:104px;transform:translateX(-50%);display:none;text-align:center;z-index:6;white-space:nowrap;font:800 15px/1.35 system-ui,sans-serif;color:#fff;text-shadow:0 2px 6px #000';
 const scoreLine=document.createElement('div'),comboLine=document.createElement('div'),note=document.createElement('div');
 comboLine.style.cssText='font-size:26px;color:#ffd35a';note.style.cssText='font-size:14px';
 hud.append(scoreLine,comboLine,note);
 const button=document.createElement('button');button.id='skateBtn';button.type='button';
 button.style.cssText='position:fixed;right:18px;bottom:190px;z-index:6;pointer-events:auto;background:#ff6a1f;color:#fff;border:0;border-radius:10px;padding:10px 14px;font:700 14px system-ui,sans-serif;cursor:pointer;display:none';
 button.onclick=()=>{button.blur();p.skate?dismount():mount()};
 // Phones have no J, K, X or Space, so tricks get their own buttons.
 const coarse=matchMedia('(pointer:coarse)').matches,pad=document.createElement('div');pad.id='skatePad';
 pad.style.cssText='position:fixed;left:50%;top:184px;transform:translateX(-50%);display:none;gap:6px;z-index:6;white-space:nowrap';
 for(const [label,code] of [['Ollie','Space'],['Kickflip','KeyJ'],['Shove-it','KeyK'],['Heelflip','KeyX']]){
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.style.cssText='pointer-events:auto;touch-action:none;background:#122738e6;color:#fff;border:1px solid #fff6;border-radius:12px;min-width:70px;min-height:46px;padding:0 8px;font:700 14px system-ui,sans-serif';
  b.onpointerdown=e=>{e.preventDefault();if(p.skate&&!p.paused)key(code)};
  pad.append(b);
 }
 document.getElementById('hud').append(hud,button,pad);
 const show=(el,on,display='block')=>{const v=on?display:'none';if(el.style.display!==v)el.style.display=v};
 const text=(el,value)=>{if(el.textContent!==value)el.textContent=value};

 function key(code){
  if(!p.skate)return code==='KeyB'&&mount();
  if(code==='KeyB'||code==='KeyE'){dismount();return true}
  if(code==='Space'){if(!air)pop(grind?3.6:4.6);return true}
  if(tricks[code]){if(air&&!trick)trick={...tricks[code],t:0};return true}
  return !['Escape','KeyP','KeyM','Tab','KeyL','Slash','Missions'].includes(code);
 }
 function update(t,dt){
  clock=t;
  if(p.skate&&(!p.health||p.crashed||p.mode!==0||p.restrained||p.knockdown||p.boat))leave();
  const can=p.mode===0&&!p.boat&&p.health>0&&!p.crashed&&!p.ride&&p.grounded&&!p.paused&&!locked();
  show(button,p.skate&&!p.paused||can);text(button,p.skate?'B · Step off':'B · Skateboard');
  if(p.paused){show(hud,false);if(rollGain)rollGain.gain.value=0;return}
  if(p.skate){
   collect(dt);
   if(!p.skate)return;
   if(trick){
    trick.t+=dt;
    if(trick.t>=trick.time){addTrick(trick.name,trick.points);trick=null}
   }
   const turn=trick?trick.t/trick.time*PI*2:0;
   flip.rotation.set(0,trick?.axis==='y'?turn:0,trick?.axis==='z'?turn*(trick.back?-1:1):0);
   const slope=!air&&!grind&&rampAt(p.x,p.z);
   const facing=slope?sin(p.yaw)*slope.ramp.dx-cos(p.yaw)*slope.ramp.dz:0;
   board.position.set(p.x,p.y+(trick?.axis==='z'?.12*sin(turn/2):0),p.z);
   board.rotation.set(slope?atan2(slope.slope,1)*facing:air?max(-.3,min(.3,vy*.05)):0,-(p.yaw+(air?spin:0)),0);
   // Coming to rest after a clean landing banks the combo.
   if(!air&&!grind&&!trick&&combo.length){airTime+=dt;if(airTime>2.2||speed<.5)bank()}
   if((air||grind)&&clock>=restUntil)messageUntil=0;
   if(rollGain)rollGain.gain.value=muted()||air?0:min(.22,speed*.014)+(grind?.1:0);
  }
  show(hud,p.skate||clock<messageUntil);
  show(pad,p.skate&&coarse,'flex');
  text(scoreLine,!p.skate?'':run?'Skate run · '+run.got.size+'/5 · '+Math.ceil(run.left)+' s':'Score '+score.toLocaleString('en-US')+' · Best combo '+best().toLocaleString('en-US'));
  text(comboLine,combo.length?combo.slice(-3).join(' + ')+'  '+round(points).toLocaleString('en-US')+' × '+chain:'');
  text(note,clock<messageUntil?message:'');
 }
 // Stand sideways on the deck.
 function pose(model){
  if(!p.skate)return;
  model.position.set(p.x,p.y+.165,p.z);
  model.rotation.set(0,-(p.yaw+(air?spin:0)-1.25),0,'YXZ');
 }
 function frame(camera){
  const a=p.yaw+p.orbit,d=5.6*(p.close?.65:1)*(p.zoom||1),base=city.ground(p.x,p.z,p.y)+(p.y-city.ground(p.x,p.z,p.y))*.6;
  camera.position.set(p.x-sin(a)*d,base+2.5+p.pitch*4,p.z+cos(a)*d);
  camera.lookAt(p.x+sin(a)*2,base+1,p.z-cos(a)*2);
 }
 window.nycSkate=plazas;
 return {update,drive,key,pose,frame,leave,mount,plazas,letters,get run(){return run},get state(){return {air,grind:!!grind,speed,combo,chain,score,spin}}};
}
