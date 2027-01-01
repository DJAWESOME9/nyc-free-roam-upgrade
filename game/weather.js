'use strict';
function weatherSystem(scene,camera,atmosphere){
 const presets=[
  {name:'Clear',duration:120,rain:0,fog:0},
  {name:'Rain',duration:90,rain:1,fog:0},
  {name:'Fog',duration:60,rain:0,fog:1}
 ];
 const transition=10,conditions=atmosphere.uniforms.weather.value;
 let index=0,elapsed=0,fromRain=0,fromFog=0;
 function select(p,next,immediate){
  index=next;elapsed=0;
  const {name,rain,fog}=presets[index];
  p.weather=name;
  fromRain=immediate?rain:conditions.x;
  fromFog=immediate?fog:conditions.y;
  conditions.set(fromRain,fromFog);
 }
 function advance(dt,p){
  if(p.weather!==presets[index].name){
   const requested=presets.findIndex(preset=>preset.name===p.weather);
   select(p,Math.max(0,requested),true);
  }
  elapsed+=dt;
  while(elapsed>=presets[index].duration){
   const {duration,rain,fog}=presets[index];
   const remaining=elapsed-duration;
   conditions.set(rain,fog);
   select(p,(index+1)%presets.length,false);
   elapsed=remaining;
  }
  const {rain,fog}=presets[index];
  const blend=T.MathUtils.smoothstep(elapsed,0,transition);
  conditions.set(mix(fromRain,rain,blend),mix(fromFog,fog,blend));
 }
 function next(p){select(p,(index+1)%presets.length,true)}

 const count=1650,drops=new Float32Array(count*6),random=seeded(714);
 for(let i=0;i<drops.length;i+=6){
  const x=(random()-.5)*42,y=random()*24,z=(random()-.5)*42;
  drops.set([x,y,z,x-.045,y+.42,z],i);
 }
 const geometry=new T.BufferGeometry(),buffer=new T.BufferAttribute(drops,3);
 geometry.setAttribute('position',buffer);
 const streaks=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xcde7ff,transparent:true,opacity:.37,depthWrite:false}));
 streaks.frustumCulled=false;streaks.visible=false;scene.add(streaks);
 function drawRain(dt,quality){
  streaks.visible=conditions.x>.001;
  if(!streaks.visible)return;
  streaks.material.opacity=.37*conditions.x;
  streaks.position.copy(camera.position);streaks.position.y-=12;
  const n=quality==='low'?520:quality==='medium'?1050:count;
  geometry.setDrawRange(0,n*2);
  for(let i=0;i<n*6;i+=6){
   const y=(drops[i+1]+24-dt*(16+i%7))%24;
   drops[i+1]=y;drops[i+4]=y+.42;
   drops[i]=(drops[i]+21+dt*1.9)%42-21;drops[i+3]=drops[i]-.045;
  }
  buffer.needsUpdate=true;
 }
 return {advance,next,drawRain,streaks};
}
