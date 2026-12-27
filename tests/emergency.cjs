module.exports=async(page,assert,tick)=>{
 const result=await page.evaluate(()=>{
  const {p,scene,city,life,pursuit,renderer,render}=test;
  const draw=renderer.render;renderer.render=()=>{};
  const med=life.medical;
  const victim=life.footTargets.filter(o=>o.ped.speed).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z-24)-Math.hypot(b.x-p.x,b.z-p.z-24))[0];
  const {ped,x,z}=victim;ped.impact={time:0,x,z,vx:0,vz:0,down:true,up:1};med.report(ped);
  for(let i=0;i<1100&&med.phase!=='Treating';i++)render(.09);
  if(med.phase!=='Treating')throw Error('Treatment missing '+med.phase);
  const arrival=test.t;
  const van=scene.getObjectByName('City ambulance'),medic=scene.getObjectByName('City paramedic');
  const spot=medic.position.clone();spot.y+=1;
  pursuit.enable(true);
  const probe=life.missileHit(spot,test.t,false,true);
  const clean=medic.visible&&!p.wanted;
  const hit=life.missileHit(spot,test.t,true,true);
  const down=!medic.visible;
  const target=van.position.clone();target.y+=1.75;
  life.missileHit(target,test.t,true,true,24);
  const hp=van.userData.hp;
  for(let i=0;i<35;i++)render(.09);
  const start=van.position.clone();
  let furthest=0;
  for(let i=0;i<190;i++){
   render(.09);
   if(!van.visible)break;
   furthest=Math.max(furthest,start.distanceTo(van.position));
   if(furthest>155)break;
  }
  renderer.render=draw;
  return {arrival,probe,clean,hit,down,hp,phase:med.phase,furthest,visible:van.visible,wanted:p.wanted};
 });
 console.log('Incident',result);
 assert(result.arrival>24&&result.probe&&result.clean&&result.hit&&result.down&&result.hp===96);
 assert(result.visible&&result.furthest>135&&result.wanted);
 const chase=await page.evaluate(()=>{
  const {p,pursuit,camera,renderer,scene}=test;
  const car=p.responder;
  if(!car)throw Error('No responding police car');
  const m=car.model;
  camera.position.copy(m.localToWorld(new THREE.Vector3(6,2.45,-5.2)));
  camera.lookAt(car.x,car.y+1.26,car.z);camera.fov=37;camera.updateProjectionMatrix();
  renderer.render(scene,camera);
  return [m.name,m.visible,car.lights.length];
 });
 assert.deepEqual(chase,['City patrol sedan',true,2]);
 await page.screenshot({path:'/private/tmp/nyc-patrol.jpg'});
 console.log('Cruiser and responder checks passed');
};
