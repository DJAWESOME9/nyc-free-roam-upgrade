module.exports=async(page,assert,tick)=>{
 const key=k=>page.keyboard.press(k),hold=k=>page.keyboard.down(k),up=k=>page.keyboard.up(k);
 const info=()=>page.evaluate(()=>{const {p,world,camera,models}=test;return {pos:world.room?.location,x:p.x,z:p.z,bar:$('roomBar').innerText,dist:camera.position.distanceTo(models[0].position),option:$('interactButton').textContent}});
 const shot=async(s,label)=>tick(s,process.env.SYSTEMS?null:label);
 await key('1');await tick(1.25);
 await page.evaluate(()=>{
  const {doors,p}=test,d=doors.find(a=>a.name==='West End Coffee')||doors[0];
  Object.assign(p,{x:d.x,y:d.y,z:d.z,yaw:d.yaw,view:d.yaw,orbit:0,pitch:0,grounded:true,vx:0,vz:0,vy:0,close:false});
 });
 await shot(.2,'front');console.log(await info());
 await hold('w');await tick(.95);await up('w');assert(!(await info()).pos);
 await page.evaluate(()=>{const {doors,p}=test,d=doors.find(a=>a.name==='West End Coffee')||doors[0];Object.assign(p,{x:d.x,z:d.z,vx:0,vz:0})});
 await tick(.1);await key('c');await key('e');await shot(.46,'opening');assert(!(await info()).pos);
 await hold('w');await shot(.48,'threshold');
 await shot(.92,'inside');await up('w');const room=await info();console.log(room);
 assert(room.pos&&room.dist>1.6);
 await hold('d');await shot(.4,'sideways');await up('d');assert((await info()).pos.x>room.pos.x+.32);
 await hold('a');await tick(.4);await up('a');await tick(.34);
 await page.evaluate(()=>test.world.look(Math.PI,0));await hold('w');await shot(.91,'lobbyexit');await up('w');
 console.log(await info());await key('e');await hold('w');await tick(.99);await up('w');console.log(await info());
 assert(!(await info()).pos);assert(!await page.evaluate(()=>test.p.paused));
 await hold('Shift');await hold('w');await shot(.48,'sprint2');await up('w');await up('Shift');
 console.log('Closed door, open without teleport, walk through, strafe and exit passed');
};
