// Compare fixed camera views at identical quality, resolution and in-game time.
module.exports=async(page,assert,label)=>{
 if(!/^\w+$/.test(label))throw Error('Invalid sample name');
 const result=await page.evaluate(()=>{
  const {renderer,render,scene,camera,p,city,display}=test;
  if(!city.real){
   Object.assign(p,{mode:1,x:0,z:-1224,y:city.ground(0,-1224),yaw:0,view:0,orbit:0,pitch:0,grounded:true,speed:0,vy:0,vx:0,vz:0});
   test.restart();
  }
  const draw=renderer.render;
  renderer.render=()=>{};
  for(let i=0;i<70;i++)render(1/30);
  renderer.render=draw;
  return {x:p.x,z:p.z,dir:p.view,quality:display.quality,blocks:city.colliders.filter(b=>Math.hypot(p.x-b.x,p.z-b.z)<67).slice(0,24).map(b=>[b.x,b.z,b.w,Math.round(b.h)])};
 });
 console.log(JSON.stringify(result));
 if(!process.env.REGIONAL){
  const roofs=await page.evaluate(()=>{
   const {city,p}=test;
   const sample=city.colliders.filter(b=>b.setback&&Math.hypot(p.x-b.x,p.z-b.z)<240);
   let terraces=0,peaks=0;
   for(const b of sample){
    if(city.obstacle(b.x,b.z)>=(b.tank?.h||b.h))peaks++;
    if(city.obstacle(b.x+(b.w+b.topHalf)*.5,b.z)===b.setback)terraces++;
   }
   return {peaks,terraces,total:sample.length};
  });
  console.log('Rooftops',roofs);assert(roofs.total>0&&roofs.peaks===roofs.total&&roofs.terraces===roofs.total);
 }
 for(const [name,angle,tilt] of [['Street',.96,.215],['Avenue',.09,.08],['Skyline',.57,.58],['Evening',1.02,.155]]){
  if(process.env.REGIONAL&&name!=='Street'&&name!=='Evening')continue;
  if(name==='Evening')await page.evaluate(()=>{
   const {renderer,render,setTime}=test,draw=renderer.render;
   renderer.render=()=>{};setTime(19.2*60,false);render(.03);renderer.render=draw;
  });
  const stats=await page.evaluate(([angle,tilt])=>{
   const {renderer,scene,camera,p}=test,gl=renderer.getContext();
   const samples=[];
   camera.position.set(p.x,p.y+2.1,p.z);
   camera.rotation.set(tilt,-p.view-angle,0,'YXZ');
   const pixel=new Uint8Array(4);
   for(let i=0;i<4;i++){
    const now=performance.now();renderer.render(scene,camera);
    gl.readPixels(4,4,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    if(i)samples.push(Math.round(performance.now()-now));
   }
   const {triangles,calls}=renderer.info.render;
   return {calls,triangles,samples,median:samples.sort((a,b)=>a-b)[1],error:gl.getError()};
  },[angle,tilt]);
  console.log(name,JSON.stringify(stats));assert.equal(stats.error,0);
  await page.screenshot({path:'/private/tmp/nyc-'+label+name+'.jpg',quality:94});
 }
};
