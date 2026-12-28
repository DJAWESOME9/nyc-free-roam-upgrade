module.exports=async(page,assert)=>{
 const sweeps=await page.evaluate(()=>{
  const {p,mode,render,life,camera,renderer}=test;
  const draw=renderer.render;
  const projection=new THREE.Matrix4(),frustum=new THREE.Frustum(),point=new THREE.Vector3();

  function actors(){
   return [
    [...life.targets.values()].flat().filter(a=>Math.hypot(a.x-p.x,a.z-p.z)<620),
    life.footTargets
   ].map((group,i)=>new Map(group.map(a=>[i===0?a.car:a.ped,point.clone().set(a.x,a.y+(i===0?0:1),a.z)])));
  }

  return [0,1].map(n=>{
   mode(n,true);
   const seen=[new Set(),new Set()],extended=new Set(),missing=[0,0],returned=[0,0];
   // Advance traffic before the sweep, then keep time fixed to isolate camera motion.
   renderer.render=()=>{};
   try{for(let i=0;i<30;i++)render(1/30)}finally{renderer.render=draw}
   const original=actors();
   let steps=0;
   for(const angle of [...Array.from({length:24},(_,i)=>i*Math.PI/12),0]){
    p.orbit=angle;p.view=p.yaw+angle;
    // Render the first and final views through WebGL and sample the batches
    // submitted to the renderer throughout the sweep.
    if(steps>0&&steps<24)renderer.render=()=>{};
    try{render(0)}finally{renderer.render=draw}
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const current=actors();
    for(const [kind,group] of original.entries())for(const [actor,position] of group){
     if(!current[kind].has(actor))missing[kind]++;
     if(!frustum.containsPoint(position))continue;
     seen[kind].add(actor);
     if(steps===24&&current[kind].has(actor))returned[kind]++;
     if(kind===1&&Math.hypot(position.x-p.x,position.z-p.z)>125)extended.add(actor);
    }
    steps++;
   }
   return {mode:n,seen:seen.map(set=>set.size),extended:extended.size,missing,returned};
  });
 });
 console.log('Manhattan 360° camera sweeps',sweeps);
 for(const sweep of sweeps){
  assert.deepEqual(sweep.missing,[0,0],'Pan preserves the same submitted actors');
  assert(sweep.seen.every(count=>count>0),'Sweep crosses cars and pedestrians');
  assert(sweep.extended>0,'Sweep crosses pedestrians beyond the old range');
 }
 assert(sweeps.some(sweep=>sweep.returned.every(count=>count>0)),'Both actor types are visible again after a full turn');
};
