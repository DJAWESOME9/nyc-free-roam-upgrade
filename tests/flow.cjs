module.exports=async(page,assert)=>{
 const result=await page.evaluate(()=>{
  const {life,p}=test;
  const driver={...p,mode:2,y:100,speed:0};
  const advance=(n,t)=>{for(let i=0;i<n;i++)life(.05,t+i*.05,p.x,p.z,driver)};
  advance(2,0);
  const anchor=[...life.targets.values()].flat().find(a=>a.car.max<14&&a.car.speed>6&&a.car.u>0);
  if(anchor){p.x=anchor.x;p.z=anchor.z;advance(1,.1)}
  const cars=[...life.targets.values()].flat().map(a=>a.car).filter(c=>c.body&&c.body.road.len-c.u>40);
  const c=cars.sort((a,b)=>b.speed-a.speed)[0];
  if(!c)throw Error('No local vehicles at '+[p.x,p.z,life.targets.size]);
  const {road:r,hit}=c.body,initial=c.u;
  const place=(distance,height=0)=>({x:hit.x+Math.sin(hit.yaw)*distance,y:hit.y+height,z:hit.z-Math.cos(hit.yaw)*distance});
  driver.parkedVehicle=place(18);
  driver.responder=place(28);
  driver.towTruck=place(10,30);
  const t=r.horiz?10:0;
  advance(76,t);
  const stopped=[c.u-initial,c.speed];
  driver.parkedVehicle=null;
  advance(70,t+3.8);
  const police=[c.u-initial,c.speed];
  driver.responder=null;advance(46,t+7.3);
  return {stopped,police,travel:c.u-initial};
 });
 console.log(result);
 assert(Math.abs(result.stopped[0]-12)<.15&&result.stopped[1]<.2);
 assert(Math.abs(result.police[0]-22)<.15&&result.police[1]<.2);
 assert(result.travel>28);
};
