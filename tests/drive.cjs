// Replay the same road positions at 30 Hz. FRAMES samples a full render every ten simulated seconds.
module.exports=async(page,assert)=>{
 const stats=await page.evaluate(full=>{
  const {city,scene,p,render,doors}=test;
  const plan=navigationNetwork(city);
  const routes=doors.map(d=>plan(d,false)(p)).filter(Boolean).map(path=>{
   const curve=new THREE.CurvePath();
   for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];
    if(Math.hypot(a.x-b.x,a.z-b.z)>.01)curve.add(new THREE.LineCurve(new THREE.Vector2(a.x,a.z),new THREE.Vector2(b.x,b.z)));
   }
   return curve;
  });
  const route=routes.sort((a,b)=>b.getLength()-a.getLength())[0],length=Math.min(4000,route.getLength());
  const samples=[],builds=[],normal=[];let peak=0;
  const blocks=()=>scene.children.filter(o=>o.name==='Nearby block details');
  let built=false;
  let prev;
  const {renderer,life}=test,draw=renderer.render,gl=renderer.getContext();
  const times=[],pixel=new Uint8Array(4);
  let traffic=0;
  if(full){p.weather='Rain';test.setTime(1280,false)}

  for(let i=0;i<Math.ceil(length*1.5);i++){
   const pt=route.getPoint(i/1.5/route.getLength());
   if(prev&&prev.distanceTo(pt)>.01)p.view=p.yaw=Math.atan2(pt.x-prev.x,prev.y-pt.y);
   Object.assign(p,{x:pt.x,z:pt.y,y:0,vx:0,vz:0,vy:0,speed:0,grounded:true,health:100,crashed:false});
   prev=pt;const last=scene.children.at(-1);
   const sample=full&&i%300===0;
   if(full)renderer.render=sample?draw:()=>{};
   const start=performance.now();render(1/30);
   if(sample){
    gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    if(!p.headlights||!renderer.info.render.calls||gl.isContextLost())throw Error('Missing illuminated frame');
    if(i)times.push(performance.now()-start);
    traffic=Math.max(traffic,[...life.targets.values()].reduce((count,row)=>count+row.length,0));
   }
   const ms=performance.now()-start;
   built=last!==scene.children.at(-1)&&scene.children.at(-1)?.name==='Nearby block details';
   if(i>120&&!sample){samples.push(ms);(built?builds:normal).push(ms)}
   if(i%30===0)peak=Math.max(peak,blocks().length);
  }
  function stats(a){a.sort((a,b)=>a-b);return [a.length,...[.5,.95,.99,1].map(f=>a[Math.floor(f*(a.length-1))]?.toFixed(2))]}
  renderer.render=draw;
  return {length,peak,traffic,frames:stats(times),total:stats(samples),normal:stats(normal),builds:stats(builds),mode:p.mode};
 },!!process.env.FRAMES);
 if(process.env.FRAMES)assert(stats.frames[0]>=10&&stats.traffic>0);
 console.log('Update and sampled full-frame ms [count, median, p95, p99, max]',stats);
 assert(stats.length>2000&&stats.peak>0&&stats.peak<=9&&stats.mode===1);
};
