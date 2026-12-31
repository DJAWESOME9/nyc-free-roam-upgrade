'use strict';
// Keep a separate stationary shell after the moving traffic instance retires.
function wreckYard(scene,traffic){
 const active=[],templates=new Map();
 const scorch=new T.Color(0x28231f),scrape=new T.Color(0x72655b);
 const wreckFinish=new T.MeshStandardMaterial({roughness:.86,metalness:.21,vertexColors:true});
 const hoodGeometry=new T.BoxGeometry(1.48,.055,1.03);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(32,32,1,32,32,32);
 fade.addColorStop(0,'#ffffffff');fade.addColorStop(.5,'#ffffff66');fade.addColorStop(1,'#ffffff00');
 ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
 const map=new T.CanvasTexture(canvas);
 function shell(kind,paint,owned){
  let template=templates.get(kind);
  if(!template){
   template=new T.Group();
   for(let k=0;k<traffic[kind].length;k++){
    const geo=traffic[kind][k].geometry.clone(),pos=geo.attributes.position;
    const colors=geo.attributes.color;
    const color=new T.Color();
    for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
     const nose=Math.max(0,-z-1.04),bend=nose*(.11+.12*Math.sin(x*5));
     const crush=Math.min(1,nose*.64+.17*Math.max(0,y-.7));
     color.fromBufferAttribute(colors,i).lerp(scorch,crush*.89)
      .lerp(scrape,nose*.24*Math.max(0,Math.sin(x*9+z*6)));
     colors.setXYZ(i,color.r,color.g,color.b);
     pos.setXYZ(i,x+.12*nose,y*.95-.18*Math.max(0,y-.8)+bend,z+.39*nose);
    }
    geo.computeVertexNormals();geo.computeBoundingSphere();
    template.add(new T.Mesh(geo,wreckFinish));
   }
   templates.set(kind,template);
  }
  const model=template.clone(),color=new T.Color(paint??(kind===3?0xf3f4f5:0x9ca7af));
  const panel=wreckFinish.clone();panel.color.copy(color);owned.push(panel);
  model.children[0].material=panel;
  const hood=new T.Mesh(hoodGeometry,panel);
  hood.position.set(.09,1.03,-1.36);hood.rotation.set(.48,-.13,-.18);model.add(hood);
  return model;
 }
 function preserveSource(source,owned){
  const model=new T.Group(),rootInverse=new T.Matrix4(),local=new T.Matrix4(),center=new T.Vector3();
  source.updateWorldMatrix(true,true);rootInverse.copy(source.matrixWorld).invert();
  const visit=node=>{
   if(node!==source&&!node.visible)return;
   if(node.isMesh&&node.material.depthWrite){
    local.multiplyMatrices(rootInverse,node.matrixWorld);
    const geometry=node.geometry.clone();owned.push(geometry);
    geometry.computeBoundingBox();geometry.boundingBox.getCenter(center).applyMatrix4(local);
    const material=node.material.clone();owned.push(material);
    if(material.color){
     const front=T.MathUtils.smoothstep(-center.z,.18,2.53);
     material.color.lerp(scorch,.14+.67*front);
     if('roughness' in material)material.roughness=Math.max(.69,material.roughness);
    }
    const mesh=new T.Mesh(geometry,material);
    local.decompose(mesh.position,mesh.quaternion,mesh.scale);
    model.add(mesh);
   }
   for(const child of node.children)visit(child);
  };
  visit(source);
  model.scale.copy(source.scale);model.scale.y*=.93;
  return model;
 }
 function destroy(x,y,z,yaw,kind,t,source=null,paint){
  const owned=[],model=source?preserveSource(source,owned):shell(kind,paint,owned);
  model.name='Burned vehicle';model.position.set(x,y+.015,z);
  model.rotation.y=-yaw;scene.add(model);
  const smoke=[];
  for(let i=0;i<6;i++){
   const puff=new T.Sprite(new T.SpriteMaterial({map,color:0x292727,transparent:true,depthWrite:false,opacity:0}));
   model.add(puff);smoke.push(puff);
  }
  active.push({x,y,z,yaw,model,smoke,owned,large:!!source&&kind!=='player',since:t,vx:0,vz:0,wreck:true,kick(){}});
 }
 function update(t,px,pz,nearby){
  for(let i=active.length-1;i>=0;i--){
   const w=active[i],d=Math.hypot(w.x-px,w.z-pz),age=t-w.since;
   if(d>180&&(age>120||active.length>36)){
    w.model.removeFromParent();for(const s of w.smoke)s.material.dispose();
    for(const resource of w.owned)resource.dispose();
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
