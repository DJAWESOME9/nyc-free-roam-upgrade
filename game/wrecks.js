'use strict';
// Keep a separate stationary shell after the moving traffic instance retires.
function wreckYard(scene,traffic){
 const active=[],templates=new Map();
 const soot=new T.MeshStandardMaterial({color:0x393330,roughness:.94,metalness:.32,vertexColors:true});
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(32,32,1,32,32,32);
 fade.addColorStop(0,'#ffffffff');fade.addColorStop(.5,'#ffffff66');fade.addColorStop(1,'#ffffff00');
 ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
 const map=new T.CanvasTexture(canvas);
 function shell(kind){
  if(templates.has(kind))return templates.get(kind).clone();
  const model=new T.Group();
  for(const mesh of traffic[kind]){
   const geo=mesh.geometry.clone(),pos=geo.attributes.position;
   for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),nose=Math.max(0,-z-1.25);
    pos.setXYZ(i,x+.08*nose,y*.92-.22*Math.max(0,y-.8)+nose*(.08+.13*Math.sin(x*5)),z+.33*nose);
   }
   geo.computeVertexNormals();model.add(new T.Mesh(geo,soot));
  }
  const hood=new T.Mesh(new T.BoxGeometry(1.56,.07,.96),new T.MeshStandardMaterial({color:0x302825}));
  hood.position.set(.04,.95,-1.49);hood.rotation.set(.59,.07,-.12);model.add(hood);
  templates.set(kind,model);return model.clone();
 }
 const charred=new T.MeshStandardMaterial({color:0x413d38,roughness:.92});
 function destroy(x,y,z,yaw,kind,t,source=null){
  const model=source?source.clone():shell(kind);
  if(source){
   model.traverse(o=>{if(o.isMesh)o.material=charred});
   model.scale.y=.89;
  }
  model.name='Burned vehicle';model.position.set(x,y+.015,z);
  model.rotation.y=-yaw;scene.add(model);
  const smoke=[];
  for(let i=0;i<6;i++){
   const puff=new T.Sprite(new T.SpriteMaterial({map,color:0x292727,transparent:true,depthWrite:false,opacity:0}));
   model.add(puff);smoke.push(puff);
  }
  active.push({x,y,z,yaw,model,smoke,large:!!source,since:t,vx:0,vz:0,wreck:true,kick(){}});
 }
 function update(t,px,pz,nearby){
  for(let i=active.length-1;i>=0;i--){
   const w=active[i],d=Math.hypot(w.x-px,w.z-pz),age=t-w.since;
   if(d>180&&(age>120||active.length>36)){
    w.model.removeFromParent();for(const s of w.smoke)s.material.dispose();
    active.splice(i,1);continue;
   }
   w.model.visible=d<500;
   if(d<65)nearby.push(w);
   if(age>20&&w.smoke.length){
    for(const s of w.smoke){s.removeFromParent();s.material.dispose()}
    w.smoke.length=0;
   }
   for(let j=0;j<w.smoke.length;j++){
    const puff=w.smoke[j],f=(age*.36+j/6)%1;
    puff.position.set(f*(.75+.32*Math.sin(j+age)),.98+3.9*f,-1.4+.4*f);
    puff.scale.setScalar(.65+2.6*f);puff.material.opacity=.72*(1-f)*Math.min(1,age*2,(20-age)/8);
   }
  }
 }
 function blocks(v){
  return active.some(w=>{
   const x=v.x-w.x,z=v.z-w.z;
   if(Math.abs(x)>3.6||Math.abs(z)>3.6||v.y<w.y||v.y>w.y+(w.large?2.46:1.22))return false;
   const c=Math.cos(w.yaw),s=Math.sin(w.yaw);
   return Math.abs(x*c+z*s)<(w.large?1.17:1)&&Math.abs(z*c-x*s)<(w.large?3.03:2.18);
  });
 }
 return {active,destroy,update,blocks};
}
