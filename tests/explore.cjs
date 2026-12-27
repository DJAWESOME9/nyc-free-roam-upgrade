module.exports=async(page,assert)=>{
 const check=await page.evaluate(()=>{
  const {p,render,doors,world,models,keys,camera,sight}=test;
  test.mode(0,true);const step=(n)=>{for(let i=0;i<n;i++)render(1/60)};
  step(80);
  const results=[];
  for(const d of doors){
   Object.assign(p,{x:d.x,y:d.y,z:d.z,grounded:true,yaw:d.yaw,view:d.yaw,orbit:0,close:false,vx:0,vz:0});
   const action=world.nearby();
   if(!action?.[0].includes(d.name)){results.push([d.name,action?.[0]]);continue}
   action[1]();
   try{test.walkIn(d)}catch(err){results.push(err.message);continue}
   if(!world.room||!models[0].parent||p.paused)throw Error('Bad entrance '+d.name);
   step(2);world.key('Escape');step(1);
  }
  if(results.length)return {results};
  const shots=[];
  for(const [id,close] of [[2,false],[4,false],[6,true],[7,true]]){
   world.open('Gear');document.querySelector('[data-gear="'+id+'"]').click();world.close();p.close=close;step(90);
   const before=world.data.mag[id],pitch=p.pitch,start=sight.ray(camera);
   world.key('KeyG');step(1);keys.delete('KeyG');
   let peak=0,error=0,settle;
   for(let n=0;n<60;n++){
    step(1);const dir=sight.ray(camera),screen=camera.position.clone().addScaledVector(dir,10).project(camera);
    const r=$('crosshair').getBoundingClientRect();
    error=Math.max(error,Math.hypot(screen.x,screen.y),Math.abs(r.x+r.width/2-innerWidth/2),Math.abs(r.y+r.height/2-innerHeight/2));
    settle=start.angleTo(dir);peak=Math.max(peak,settle);
   }
   if(p.pitch!==pitch||before-world.data.mag[id]!==1||error>.1||peak<.001||settle>.0001)throw Error('Recoil '+[id,peak,error,settle,before-world.data.mag[id]]);
   shots.push({id,peak:peak*180/Math.PI,error,settle});
  }
  return {count:doors.length,shots,results};
 });
 console.log(check);assert.deepEqual(check.results,[]);
};
