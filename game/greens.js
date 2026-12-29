'use strict';
// Fill nearby tree crowns with overlapping leaves. The silhouettes are baked once.
function createLeaves(scene,trees){
 const c=document.createElement('canvas');c.width=c.height=256;let g=c.getContext('2d'),rand=seeded(212);
 for(let i=0;i<82;i++){
  let a=rand()*TAU,d=Math.sqrt(rand())*.83,x=128+Math.cos(a)*d*118,y=123+Math.sin(a)*d*113;
  for(let j=0;j<68;j++){
   let p=rand()*TAU,r=Math.sqrt(rand())*24,u=x+r*Math.sin(p),v=y+r*Math.cos(p);
   let l=clamp(.6+rand()*.28+(128-v)*.0015,.48,1);
   g.fillStyle='rgb('+Math.floor(l*225)+','+Math.floor(l*255)+','+Math.floor(l*178)+')';
   g.beginPath();g.ellipse(u,v,1.5+rand()*3.8,1.5+rand()*4.5,a+rand(),0,TAU);g.fill()
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const leaves=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshStandardMaterial({map,alphaTest:.38,side:T.DoubleSide,roughness:.84,envMapIntensity:.33}),4800);
 const wind={value:new T.Vector2()};
 leaves.material.onBeforeCompile=shader=>{
  shader.uniforms.wind=wind;
  shader.vertexShader='uniform vec2 wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float phase=dot(instanceMatrix[3].xz,vec2(.16,.09));
   float gust=sin(wind.x*1.7+phase)+.33*sin(wind.x*3.9+phase*2.4+position.x*3.);
   transformed.x+=gust*(.63+position.y)*wind.y;
   transformed.y+=.004*sin(phase+wind.x*2.7+position.x*5.);
  `);
 };
 leaves.frustumCulled=false;leaves.count=0;scene.add(leaves);
 const temp=new T.Object3D(),color=new T.Color();
 const byTile=new Map();
 for(let i=0;i<trees.length;i++){
  const [x,z]=trees[i],id=Math.floor(x/192)*1024+Math.floor(z/192);
  if(!byTile.has(id))byTile.set(id,[]);
  byTile.get(id).push(i);
 }
 let lastX=1e7,lastZ=1e7,lastAir=false;
 return function(x,z,y,t=0,rain=false){
  wind.value.set(t,rain?.036:.016);
  y-=upland(x,z);
  if(Math.hypot(lastX-x,lastZ-z)<17&&lastAir==(y>115))return;
  lastX=x;lastZ=z;lastAir=y>115;leaves.count=0;leaves.visible=!lastAir;if(lastAir)return;
  const ids=[],cx=Math.floor(x/192),cz=Math.floor(z/192);
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)ids.push(...(byTile.get((cx+u)*1024+cz+v)||[]));
  for(const i of ids){
   const [X,Z,h,bare]=trees[i],dist=Math.hypot(x-X,z-Z);
   // Pines and blossom trees keep their own shape.
   if(bare||dist>185)continue;
   let n=dist<80?10:5;
   if(leaves.count+n>=4800)break;
   for(let j=0;j<n;j++){
    let ang=2.39996*j+i,sz=.64+.088*Math.sin(ang);
    temp.position.set(X+Math.sin(ang)*h*.147,upland(X,Z)+h*(.62+.085*(j%4)),Z+Math.cos(ang)*h*.147);
    temp.rotation.set(.21*Math.cos(ang*4),ang,.23*Math.sin(ang),'YXZ');temp.scale.set(h*sz,h*sz,1);temp.updateMatrix();
    color.setHSL(.235+.04*Math.sin(i),.32+.075*Math.cos(i*.57),.315+.043*(j%4)+Math.cos(i+j)*.05);
    leaves.setMatrixAt(leaves.count,temp.matrix);leaves.setColorAt(leaves.count++,color)
   }
  }
  leaves.instanceMatrix.needsUpdate=true;if(leaves.instanceColor)leaves.instanceColor.needsUpdate=true
 }
}
