module.exports=async(page,assert)=>{
 const result=await page.evaluate(()=>{
  const {p,pursuit:r,life}=test;
  let t=0;
  r.enable(true);
  const car=r.units[0];
  const step=(n,d=20)=>{
   for(let i=0;i<n;i++){
    life.nearby.length=0;
    Object.assign(car,{x:p.x,z:p.z+d,y:p.y,yaw:0,speed:0});
    car.model.position.set(car.x,car.y,car.z);car.model.rotation.y=0;car.model.visible=true;
    r.update(1/30,t+=1/30);
   }
  };
  r.dispatch({points:10,spot:{x:p.x,z:p.z,y:p.y,yaw:0,vx:0,vz:0}});
  step(18);if(!r.searching||!document.querySelector('#pursuitStatus').textContent.includes('Spotting'))throw Error('instant recognition or no warning');
  step(1,-20);step(18);if(!r.searching||r.lost<1.2)throw Error('broken sight carried over');
  step(11);if(r.searching||r.lost)throw Error('no chase');
  step(1,-20);if(!r.searching)throw Error('cannot escape');
  life.patrols.length=0;
  const look={outfit:0,hair:0,watch:false};
  const recognition=(stars,change,d=25)=>{
   r.reset();Object.assign(p,{mode:0,appearance:{...look,...change}});
   r.dispatch({points:stars===5?500:stars===4?250:10,spot:{x:p.x,z:p.z,y:p.y,yaw:0,vx:0,vz:0,mode:0,look}});
   for(const c of r.units)c.model.visible=false;
   car.model.position.set(p.x,p.y,p.z+d);car.model.rotation.y=0;car.model.visible=true;
   let frames=0;
   while(frames<100&&!r.scan(false,1/30))frames++;
   return frames;
  };
  const plain=recognition(1,{}),changed=recognition(1,{outfit:2}),minor=recognition(1,{hair:1});
  const high=recognition(4,{hair:1}),elite=recognition(5,{outfit:2}),near=recognition(1,{outfit:2},-6);
  if(!(near<plain&&plain<minor&&minor<changed&&high===plain&&elite<changed))throw Error('Recognition frames '+[plain,changed,minor,high,elite,near]);
  const ob=test.city.obstacle;test.city.obstacle=()=>100;
  if(recognition(1,{},-6)<100)throw Error('Saw through wall');
  test.city.obstacle=ob;
  r.reset();p.appearance={...look};life.footTargets.length=0;
  life.footTargets.push({x:p.x+1,z:p.z,y:p.y,ped:{},fx:-1,fz:0});
  const origin={x:p.x,z:p.z};
  if(!p.reportCrime(10))throw Error('Missing report');
  p.x+=320;p.appearance={...look,outfit:2};
  let closest=Infinity;
  for(let i=0;i<240;i++){
   r.update(1/30,t+=1/30);
   if(car.model.visible)closest=Math.min(closest,Math.hypot(car.x-origin.x,car.z-origin.z));
  }
  if(closest>10||r.lastSeen.look.outfit!==0||r.lastSeen.x!==origin.x||!r.searching)throw Error('Wrong report '+JSON.stringify([r.lastSeen,closest]));
  const times=[];
  for(const lifeMode of [true,false]){
   const row=[];
   for(const stars of [1,2,3,4,5]){
    r.reset();Object.assign(p,{lifeMode,wanted:stars,mode:1,y:600});
    let f=0;
    while(p.wanted&&f<1500){
     for(const a of r.aircraft)a.model.visible=false;
     life.nearby.length=0;r.update(1/30,t+=1/30);f++;
    }
    row.push(Math.round(f/30));
   }
   times.push(row);
  }
  return {times,plain,changed,minor,high,elite,near,closest};
 });
 console.log('Uninterrupted recognition, broken sight, search seconds',result);
 assert.deepEqual(result.times,[[10,14,18,36,46],[14,18,22,36,46]]);
};
