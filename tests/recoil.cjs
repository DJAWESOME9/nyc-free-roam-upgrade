const T=require('../game/three.min.js'),vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/../game/controls.js','utf8');
function run(id,fps,auto=false,reduced=false){
 const sight=vm.runInNewContext(src.slice(src.indexOf('const sight='))+';sight',{T,matchMedia:()=>({matches:reduced})});
 const cam=new T.PerspectiveCamera(60,1,.05,500),values=[];
 sight.update(0,0,cam);
 for(let n=0;n<fps*2;n++){
  if(!n||auto&&n<fps&&n%Math.round(fps*.1)===0)sight.kick(id);
  cam.rotation.set(0,0,0);sight.update(1/fps,0,cam);
  const v=sight.ray(cam);values.push(Math.asin(v.y)*180/Math.PI);
  const hit=cam.position.clone().addScaledVector(v,10).project(cam);
  assert(Math.hypot(hit.x,hit.y)<1e-7);
 }
 const peak=Math.max(...values),index=values.indexOf(peak);
 if(!auto)assert(values.slice(index+1).every((v,i)=>v<=values[index+i]+1e-8));
 assert(Math.min(...values)>=0&&values.at(-1)<.001);
 return peak;
}
for(const id of [2,3,4,5,6,7,9,10,11,13]){
 const max=run(id,120);assert(max>0&&Math.abs(run(id,30)-max)<.07&&run(id,60,true)<3);
 assert(run(id,120,false,true)<=max*.26);
}
console.log('Centered aim, no overshoot, recovery, automatic fire and reduced motion passed at 30, 60 and 120 Hz.');
