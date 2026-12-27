module.exports=async(page,assert)=>{
 const key=k=>page.keyboard.press(k);
 await key('1');
 await page.evaluate(()=>{
  const {render,life,world,scene,p}=test;
  for(let i=0;i<44;i++)render(.033);
  const v=life.footTargets.filter(o=>o.ped.speed).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z-24)-Math.hypot(b.x-p.x,b.z-p.z-24))[0];
  v.ped.impact={time:test.t,x:v.x,z:v.z,vx:0,vz:0,down:true,up:1};life.medical.report(v.ped);
  let prev,alignment=1;
  for(let i=0;i<1100&&life.medical.phase!=='Treating';i++){
   render(.09);
   const m=scene.getObjectByName('City ambulance');
   if(!m)continue;
   if(prev){
    const d=m.position.clone().sub(prev);
    if(d.length()>.01)alignment=Math.min(alignment,d.normalize().dot(new THREE.Vector3(0,0,-1).applyQuaternion(m.quaternion)));
   }
   prev=m.position.clone();
  }
  if(alignment<.85)throw Error('Ambulance moving sideways '+alignment);
  if(life.medical.phase!=='Treating')throw Error('No medic');
  test.arrival=test.t-v.ped.impact.time;test.alignment=alignment;world.open('Gear');
 });
 await page.locator('[data-gear="2"]').click();await key('Escape');
 const shots=[];
 for(let j=0;j<6;j++){
  await page.mouse.move(400,250);
  const setup=await page.evaluate(j=>{
   const {p,scene,camera,render,city}=test;
   const van=scene.getObjectByName('City ambulance'),med=scene.getObjectByName('City paramedic');
   const obj=j?van:med;
   const target=obj.position.clone();target.y+=j?1.7:.94;
   const other=j?med:van;
   const angle=Math.atan2(other.position.x-target.x,target.z-other.position.z);
   for(const turn of [0,1,-1,1.57,-1.57,2,-2,3.14]){
    const view=angle+turn,dx=Math.sin(view),dz=-Math.cos(view);
    const x=target.x-8*dx,z=target.z-8*dz;
    if(city.obstacle(x,z,.45)>.1)continue;
    Object.assign(p,{x,z,y:0,yaw:view,view,pitch:Math.atan2(1.65-target.y,8),orbit:0,grounded:true,close:true,vx:0,vz:0,vy:0});
    break;
   }
   for(let i=0;i<(j?15:26);i++)render(1/30);
   if(j===0||j===2){
    p.close=false;
    for(let n=0;n<6;n++){
     render(1/60);
     const want=target.clone().sub(camera.position).normalize(),actual=camera.getWorldDirection(new THREE.Vector3());
     const correction=Math.atan2(want.x,-want.z)-Math.atan2(actual.x,-actual.z);
     p.yaw=p.view+=Math.atan2(Math.sin(correction),Math.cos(correction));
     p.pitch+=Math.asin(actual.y)-Math.asin(want.y);
    }
    render(1/60);
   }
   const ray=new THREE.Ray(camera.position.clone(),camera.getWorldDirection(new THREE.Vector3()));
   return {error:ray.distanceToPoint(target),alignment:test.alignment,arrival:test.arrival};
  },j);
  await page.mouse.down();await page.mouse.up();
  const status=await page.evaluate(()=>{
   const {scene,render,life,world}=test;render(.02);render(.02);
   const van=scene.getObjectByName('City ambulance');
   return {hp:van.userData.hp,visible:van.visible,medic:scene.getObjectByName('City paramedic').visible,ammo:world.data.mag[2],phase:life.medical.phase};
  });
  shots.push(status);console.log(j,setup,status);
 }
 assert(!shots[0].medic);
 assert.deepEqual(shots.slice(1).map(o=>o.hp),[96,72,48,24,0]);
 assert(!shots.at(-1).visible);
};
