module.exports=async(page,assert,tick)=>{
 const stats=await page.evaluate(()=>{
  const {p,city,world,render,renderer}=test,draw=renderer.render;renderer.render=()=>{};
  world.setPlayMode(true);
  const points=[{x:1160,z:1224},city.nearest(1160,1224,0),city.nearest(2680,1760,0)];
  const records=[];
  for(const a of points){
   const h=city.ground(a.x,a.z);
   Object.assign(p,{mode:1,x:a.x,z:a.z,y:h,yaw:a.yaw||0,grounded:true,speed:0,vx:0,vz:0,vy:0,health:100,damage:1,disabled:true,crashed:false});
   world.repair();
   for(let i=0;i<40;i++)render(1/30);
   records.push([a.x,a.z,h,city.obstacle(a.x,a.z,.35),p.y,p.crashed,p.disabled,p.mode,p.callingTow,$('roadside').hidden,$('roadside').innerText.slice(0,180)]);
   world.hangUp();
  }
  world.setPlayMode(false);test.mode(0,true);for(let i=0;i<40;i++)render(1/30);
  renderer.render=draw;return records;
 });
 console.log('Call probes',stats);assert(stats.every(a=>a[2]>=0&&a[8]&&!a[9]));
 const checks=await page.evaluate(()=>{
  const {p,doors,world,renderer,camera,models,render}=test,draw=renderer.render;
  const malls=doors.filter(d=>d.kind==='Mall'&&shoppingCenters[d.name]);
  const results=[];
  let visible=true;
  renderer.render=(scene)=>{if(models[0].parent===scene&&!models[0].visible)visible=false};
  const sides=doors.filter(d=>d.u);
  const visited=[];
  for(const d of [...malls,...sides]){
   Object.assign(p,{x:d.x,z:d.z,y:d.y,yaw:d.yaw,view:d.yaw,pitch:0,orbit:0,grounded:true,vx:0,vz:0,vy:0});
   render(.03);const action=world.nearby();
   if(!action?.[0].includes(d.name)){results.push([d.name,'no entrance',action?.[0]]);continue}
   action[1]();test.walkIn(d);
   const room=world.room;
   if(d.u){
    test.keys.add('KeyW');for(let i=0;i<10;i++)render(1/30);test.keys.delete('KeyW');
    const moving=room.speed;
    for(let i=0;i<22;i++)render(1/30);
    if(moving<1||room.speed>.1)throw Error('Indoor gait '+d.name+' '+moving+' '+room.speed);
    visited.push(d.name);
   }
   for(const stairs of room.directory.filter(a=>a.name.startsWith('Stairs to'))){
    const start=room.go(stairs);
    let min=99;
    visible=true;
    for(let i=0;i<177;i++){
     room.render(camera,renderer,i/30,1/30,1,0,0,0,0,false,null,models[0]);
     const loc=room.location;
     min=Math.min(min,Math.hypot(camera.position.x-loc.x,camera.position.z-loc.z));
    }
    results.push([d.name,stairs.level,start,room.level,visible,min.toFixed(2)]);
    // Reverse down the same stairs while facing the lower landing.
    min=99;visible=true;
    for(let i=0;i<180;i++){
     room.render(camera,renderer,6+i/30,1/30,1,0,0,i?0:Math.PI,i?0:.44,false,null,models[0]);
     const loc=room.location;
     min=Math.min(min,Math.hypot(camera.position.x-loc.x,camera.position.z-loc.z));
    }
    results.push([d.name+' down',stairs.level,start,room.level,visible,min.toFixed(2)]);
   }
   world.key('Escape');
  }
  renderer.render=draw;
  return {results,visited,expected:sides.length};
 });
 console.log('Side entrances',checks.visited,'Stairways',checks.results);
 assert.equal(checks.visited.length,checks.expected);
 assert(checks.results.length>=20&&checks.results.every(a=>a[2]&&a[1]+(a[0].endsWith(' down')?0:1)===a[3]&&a[4]&&a[5]>1.1));
};
