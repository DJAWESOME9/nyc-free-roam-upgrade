'use strict';
function weatherSystem(scene,camera,atmosphere){
 const count=1650,drops=new Float32Array(count*6),random=seeded(714);
 for(let i=0;i<drops.length;i+=6){
  const x=(random()-.5)*42,y=random()*24,z=(random()-.5)*42;
  drops.set([x,y,z,x-.045,y+.42,z],i);
 }
 const geometry=new T.BufferGeometry(),buffer=new T.BufferAttribute(drops,3);
 geometry.setAttribute('position',buffer);
 const streaks=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xcde7ff,transparent:true,opacity:.37,depthWrite:false}));
 streaks.frustumCulled=false;streaks.visible=false;scene.add(streaks);
 return (dt,p,quality)=>{
  const wet=p.weather==='Rain',fog=p.weather==='Fog';
  atmosphere.uniforms.weather.value.set(wet?1:0,fog?1:0);
  if(fog||wet)scene.fog.density=fog?.0028:.001;
  streaks.visible=wet;
  if(!wet)return;
  streaks.position.copy(camera.position);streaks.position.y-=12;
  const n=quality==='low'?520:quality==='medium'?1050:count;
  geometry.setDrawRange(0,n*2);
  for(let i=0;i<n*6;i+=6){
   const y=(drops[i+1]+24-dt*(16+i%7))%24;
   drops[i+1]=y;drops[i+4]=y+.42;
   drops[i]=(drops[i]+21+dt*1.9)%42-21;drops[i+3]=drops[i]-.045;
  }
  buffer.needsUpdate=true;
 };
}
