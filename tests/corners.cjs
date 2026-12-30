module.exports=async(page,assert)=>{
 const result=await page.evaluate(()=>{
  const {city,p,render,camera,renderer}=test;
  const draw=renderer.render,gl=renderer.getContext();
  const nearby=city.colliders.filter(b=>Math.hypot(b.x-p.x,b.z-p.z)<450&&b.w>4&&b.d>4);
  const corners=[];
  for(const b of nearby){
   for(const [sx,sz] of [[1,1],[-1,1],[1,-1],[-1,-1]]){
    const x=b.x+sx*(b.w+1.8),z=b.z+sz*(b.d+1.8),y=city.ground(x,z);
    if(y<0||city.obstacle(x,z,1.2)>y||city.obstacle(x-sx*2.6,z-sz*2.6,.42)<y+4)continue;
    corners.push({x,y,z,angle:Math.atan2(sx,-sz)});
    break;
   }
   if(corners.length===3)break;
  }
  const sweeps=[];
  try{
   for(const {x,y,z,angle} of corners)for(const mode of [0,1]){
    Object.assign(p,{x,y,z,mode,yaw:0,pitch:0,close:false,zoom:1,grounded:true,
     speed:0,vx:0,vy:0,vz:0});
    let shortest=Infinity,longest=0,clipped=0;
    for(let i=0;i<=36;i++){
     p.orbit=p.view=angle+Math.PI+i*Math.PI/18;
     renderer.render=i===0||i===18?draw:()=>{};
     render(1/60);
     const {x:X,y:Y,z:Z}=camera.position;
     if(city.obstacle(X,Z,.42)>Y-.5)clipped++;
     const reach=Math.hypot(X-p.x,Z-p.z);
     shortest=Math.min(shortest,reach);
     longest=Math.max(longest,reach);
    }
    sweeps.push({mode,shortest,longest,clipped});
   }
  }finally{renderer.render=draw}
  return {map:city.real?'Manhattan':'regional NYC',sweeps,error:gl.getError()};
 });
 console.log(JSON.stringify(result));
 assert.equal(result.error,0);
 assert.equal(result.sweeps.length,6);
 for(const sweep of result.sweeps){
  assert.equal(sweep.clipped,0,'Camera stays outside the wall throughout the sweep');
  assert(sweep.longest-sweep.shortest>1,'Sweep encounters and clears a wall');
 }
};
