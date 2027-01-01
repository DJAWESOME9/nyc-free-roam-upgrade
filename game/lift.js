'use strict';
// A passenger lift you walk into and ride. It stands at the back of the room, in
// the same spot on every floor, so floors can be swapped while the doors are shut.
// Shared elevator audio (door slide, ride hum, arrival ding).
// Silenced immediately via window.liftSyncAudio(audible) from game.js syncActivityAudio().
const liftAudio=(()=>{
 let ctx=null,master=null,hum=null,humGain=null,noiseBuf=null,allowed=true,lastHum=0;
 function ensure(){
  if(!allowed)return null;
  if(ctx)return ctx;
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return null;
  try{
   ctx=new AC();master=ctx.createGain();master.gain.value=.28;master.connect(ctx.destination);
   noiseBuf=ctx.createBuffer(1,ctx.sampleRate*.6,ctx.sampleRate);
   const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*.6;
   hum=ctx.createOscillator();hum.type='triangle';hum.frequency.value=62;
   const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=160;
   humGain=ctx.createGain();humGain.gain.value=0;
   hum.connect(lp);lp.connect(humGain);humGain.connect(master);hum.start();
  }catch(_){ctx=null}
  return ctx;
 }
 function sync(audible){
  allowed=!!audible;
  if(!ctx)return;
  if(master)master.gain.setTargetAtTime(allowed?.28:0,ctx.currentTime,.03);
  if(!allowed&&humGain)humGain.gain.setTargetAtTime(0,ctx.currentTime,.02);
 }
 window.liftSyncAudio=sync;
 return {
  sync,
  door(opening){
   const c=ensure();if(!c)return;
   if(c.state==='suspended')c.resume().catch(()=>{});
   const src=c.createBufferSource();src.buffer=noiseBuf;
   const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(opening?420:320,c.currentTime);bp.Q.value=1.4;
   const g=c.createGain();g.gain.setValueAtTime(0,c.currentTime);
   g.gain.linearRampToValueAtTime(.18,c.currentTime+.06);
   g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.42);
   src.connect(bp);bp.connect(g);g.connect(master);src.start();src.stop(c.currentTime+.45);
  },
  hum(on){
   if(!on&&!ctx)return;
   const c=ensure();if(!c||!humGain)return;
   if(c.state==='suspended'&&on)c.resume().catch(()=>{});
   const target=on?.14:0;
   if(Math.abs(target-lastHum)<.001)return;
   lastHum=target;
   humGain.gain.setTargetAtTime(target,c.currentTime,.08);
  },
  ding(){
   const c=ensure();if(!c)return;
   if(c.state==='suspended')c.resume().catch(()=>{});
   const t=c.currentTime;
   for(const [freq,delay,dur] of [[880,0,.55],[1174.66,.12,.7]]){
    const o=c.createOscillator(),g=c.createGain();
    o.type='sine';o.frequency.value=freq;
    g.gain.setValueAtTime(0,t+delay);
    g.gain.linearRampToValueAtTime(.22,t+delay+.015);
    g.gain.exponentialRampToValueAtTime(.0008,t+delay+dur);
    o.connect(g);g.connect(master);o.start(t+delay);o.stop(t+delay+dur+.05);
   }
  }
 };
})();
function roomLift(k,D,floor,top){
 const {scene,box,walls,wall,sign,brass,ink}=k;
 const back=-D+.32,front=back+2.5,half=1.3,base=0;
 const steel=0xb8c0c6,dark=0x3a4450,wood=0x6e4128;
 // Shell: side and back walls are solid, the front is two sliding leaves.
 for(const s of [-1,1]){
  box(s*(half+.09),base,(back+front)/2,.18,3.25,front-back+.1,dark,true);
  box(s*half*.995,1.05,(back+front)/2,.03,.07,front-back-.3,brass);
  box(s*(half+.02),base,front+.02,.34,3.25,.22,brass);
 }
 box(0,base,back-.06,half*2+.3,3.25,.14,wood,true);
 box(0,1.05,back+.03,half*2-.2,.07,.04,brass);
 box(0,.01,(back+front)/2,half*2,.03,front-back,0x2c2f3a);
 box(0,.045,(back+front)/2,half*1.5,.005,front-back-.7,0x8e2f35);
 box(0,3.02,(back+front)/2,half*2+.3,.14,front-back+.2,dark);
 box(0,2.98,(back+front)/2,1.5,.04,1.1,0xfff3d2,false,1);
 box(0,2.62,front+.02,half*2+.3,.66,.2,dark);
 // Button panel beside the door.
 box(half-.04,1.1,front-.55,.06,.9,.34,steel);
 for(let i=0;i<6;i++)box(half-.08,1.2+i*.12,front-.55,.03,.07,.07,i%2?0xffd166:0xfff1cd,false,1);
 const leaves=[];
 for(const s of [-1,1]){
  const leaf=new T.Group();
  const add=(x,y,z,w,h,d,c)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.35,metalness:.55}));m.position.set(x,y,z);leaf.add(m)};
  add(0,1.3,0,half-.02,2.6,.09,steel);add(-s*(half/2-.08),1.3,.055,.04,2.4,.03,0x6d7880);add(0,1.3,.055,.05,2.4,.02,0xd5dbde);
  leaf.position.set(s*half/2,0,front);scene.add(leaf);leaves.push({leaf,s});
 }
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=96;
 const g=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const screen=new T.MeshBasicMaterial({map});
 for(const [z,yaw] of [[front+.14,0],[front-.1,Math.PI]]){
  const m=new T.Mesh(new T.PlaneGeometry(1.2,.45),screen);m.position.set(0,2.94,z);m.rotation.y=yaw;scene.add(m);
 }
 sign('ELEVATOR',0,2.66,front+.13,1.7,.22,'#20262f','#ffd98a');
 let shown='';
 function show(n,arrow){
  const text=(arrow?arrow+' ':'')+(n?n:'G');
  if(text===shown)return;shown=text;
  g.fillStyle='#10141c';g.fillRect(0,0,256,96);g.fillStyle='#ffb648';g.font='bold 68px monospace';
  g.textAlign='center';g.textBaseline='middle';g.fillText(text,128,52);map.needsUpdate=true;
 }
 show(floor);
 let open=0,ride=null,sent=false;
 const gate=[0,front,half+.29,.33,0,2.6];
 walls.push(gate);
 const within=(x,z)=>Math.abs(x)<half&&z<front-.4&&z>back;
 const lift={floor,top,front,back,
  inside:within,
  near:(x,z)=>Math.abs(x)<2&&z>=front-.2&&z<front+2.6,
  get busy(){return !!ride},get open(){return open},
  // Ask for another floor. The doors shut first, then the room swaps floors.
  call(to){
   to=Math.max(0,Math.min(top,to));
   if(ride||to===floor)return false;
   ride={to,from:floor,time:0,wait:true};sent=false;return true;
  },
  // Continue a ride in the room for the destination floor.
  arrive(from){
   const span=Math.abs(floor-from);
   open=0;ride={to:floor,from,time:0,wait:false,length:Math.min(4.2,1.2+span*.45)};show(from,floor>from?'▲':'▼');place();
  },
  update(x,z,dt){
   const want=!ride&&Math.abs(x)<2&&z>back&&z<front+2.6;
   const prevOpen=open;
   open=Math.max(0,Math.min(1,open+(want?1:-1)*dt*1.9));
   if((prevOpen<=.02&&open>.02)||(prevOpen>=.98&&open<.98))liftAudio.door(open>prevOpen);
   let result=0,shake=0;
   if(ride&&ride.wait){
    if(!open&&!sent){sent=true;result=ride.to;liftAudio.hum(true);return {swap:result}}
   }else if(ride){
    liftAudio.hum(true);
    ride.time+=dt;
    const f=Math.min(1,ride.time/ride.length),n=Math.round(ride.from+(ride.to-ride.from)*f*f*(3-2*f));
    show(n,f<1?(ride.to>ride.from?'▲':'▼'):'');
    shake=Math.sin(ride.time*31)*.008*Math.sin(Math.PI*f);
    if(f>=1){ride=null;liftAudio.hum(false);liftAudio.ding();}
   }else{
    liftAudio.hum(false);
   }
   place();
   return {shake};
  },
  // Looking from the back corner of the car toward the doors.
  view(camera,x,y,shake){
   camera.position.set(x>0?-.95:.95,y+2.78+shake,back+.14);
   camera.lookAt(x*.4,y+.9+shake,front-.5);
   camera.fov=92;camera.updateProjectionMatrix();
  }
 };
 function place(){
  const slide=T.MathUtils.smoothstep(open,0,1)*(half-.1);
  for(const {leaf,s} of leaves)leaf.position.x=s*(half/2+slide);
  // The gate only lets people through once the leaves are nearly clear.
  gate[1]=open>.8?1e6:front;
 }
 place();
 return lift;
}
