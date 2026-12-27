const T=require('../game/three.min.js'),vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const ctx=vm.createContext({THREE:T,window:{},document:{createElement(){return {getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})}}}});
vm.runInContext(fs.readFileSync(__dirname+'/../game/ground.js','utf8').replace('root.sockets={hands,chest,hips}','root.sockets={hands,chest,hips,pairs}').replace('const swing=clamp((cycle','foot.planted=cycle<stance; const swing=clamp((cycle'),ctx);
function measure(speed,side=0){
 const avatar=ctx.window.createWalker(),last=new Map();
 let slip=0,height=0,n=0,hop=0;
 for(let i=0;i<480;i++){
  avatar.position.z-=speed*Math.sqrt(1-side*side)/120;avatar.position.x+=speed*side/120;
  avatar.userData.update(i/120,1/120,speed,0,{sideSpeed:speed*side,turnInput:side});
  for(const {foot} of avatar.sockets.pairs){
   const pos=foot.localToWorld(new T.Vector3(0,-.074,-.051));
   if(i>120&&foot.planted){
    height=Math.max(height,Math.abs(pos.y));
    if(last.has(foot)){n++;slip+=pos.distanceTo(last.get(foot))*120;}
   }
   if(foot.planted)last.set(foot,pos);else last.delete(foot);
  }
 }
 for(let i=0;i<120;i++)avatar.userData.update(4+i/120,1/120,0,0,{sideSpeed:0});
 for(const {foot} of avatar.sockets.pairs)hop=Math.max(hop,Math.abs(foot.localToWorld(new T.Vector3(0,-.074,-.051)).y));
 console.log({speed,side,height,slip:slip/n,hop});
 if(!process.env.COMPARE)assert(n&&height<.01&&slip/n<.15&&hop<.005);
}
measure(2.75);measure(7.5);measure(-2.75);measure(2.75,1);measure(7.5,.707);measure(8.25);measure(8.25,1);measure(8.25,-1);measure(8.25,.707);
// Probe the sole while climbing, descending and crossing a side slope.
for(const grade of [.18,-.18,.5,-.5]){
 const avatar=ctx.window.createWalker(),stairs=Math.abs(grade)===.5;
 const floor=(x,z)=>stairs?Math.floor(-z*grade*6)/6+.05:-z*grade+x*.12;
 floor.stairs=stairs;
 let worst=0,planted=0,drop=0,prev;
 for(let i=0;i<480;i++){
  const z=-i*2.75/120;
  avatar.position.set(0,-z*grade+.015,z);
  avatar.userData.update(i/120,1/120,2.75,0,{footHeight:floor});
  if(i<90)continue;
  const y=avatar.sockets.hips.position.y;
  drop=Math.max(drop,Math.abs(y-(prev??y)));prev=y;
  for(const {foot} of avatar.sockets.pairs)if(foot.planted){
   const v=foot.localToWorld(new T.Vector3(0,-.074,-.051));
   worst=Math.max(worst,Math.abs(v.y-floor(v.x,v.z)));planted++;
  }
 }
 console.log({grade,worst,planted,drop});
 assert(planted>260&&worst<.012&&drop<.035);
}
