'use strict';

function fifthAvenueMaterial(material, center){
 const loader=new T.TextureLoader(),files=['asphalt.jpg','asphalt-normal.jpg','asphalt-roughness.jpg','brick.jpg'];
 const textures=files.map(file=>loader.load('fifth-assets/'+file,()=>{
  if(textures.every(texture=>texture.image))uniforms.fifthReady.value=1;
 },undefined,()=>{}));
 textures.forEach(texture=>{
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.anisotropy=4;
 });
 textures[0].colorSpace=textures[3].colorSpace=T.SRGBColorSpace;
 const {uniforms}=material;
 uniforms.fifthCenter={value:new T.Vector2(center.x,center.z)};
 uniforms.fifthReady={value:0};
 uniforms.fifthColor={value:textures[0]};
 uniforms.fifthNormal={value:textures[1]};
 uniforms.fifthRough={value:textures[2]};
 uniforms.fifthBrick={value:textures[3]};
 material.fragmentShader=material.fragmentShader
  .replace('uniform sampler2D groundMap;',`uniform sampler2D groundMap;
 uniform vec2 fifthCenter;
 uniform float fifthReady;
 uniform sampler2D fifthColor,fifthNormal,fifthRough,fifthBrick;`)
  .replace('if(dist<330.){',`
    if(fifthReady>0.&&glass<.5&&abs(N.y)<.1&&W.y<16.&&length(W.xz-fifthCenter)<86.){
     vec2 masonry=vec2(dot(W.xz,vec2(N.z,-N.x)),W.y)*.44;
     vec3 stone=texture2D(fifthBrick,masonry).rgb;
     float weight=(1.-smoothstep(55.,86.,length(W.xz-fifthCenter)))*(1.-smoothstep(7.,16.,W.y));
     base*=mix(vec3(1.),clamp(stone*4.0,.56,1.4),weight*.67);
    }
    if(dist<330.){`)
  .replace('if(k==-61.&&dist<95.){',`
   if(k==-61.&&fifthReady>0.&&dist<125.){
    vec2 local=W.xz-fifthCenter;
    float block=(1.-smoothstep(55.,86.,length(local)))*(1.-smoothstep(75.,125.,dist));
    if(block>0.){
     vec2 mapUV=W.xz*.18;
     vec3 mapped=texture2D(fifthColor,mapUV).rgb;
     base=mix(base,base*clamp(mapped*5.1,.45,1.85),block*.82);
     vec2 grain=texture2D(fifthNormal,mapUV).xy*2.-1.;
     micro=normalize(micro+vec3(grain.x,0.,grain.y)*block*.28);
     lit=max(dot(micro,sunLight),0.);
     float scanRough=texture2D(fifthRough,mapUV).r;
     rough=mix(rough,mix(scanRough,.19,weather.x*.82),block);
    }
   }
   if(k==-61.&&dist<95.){`)
  .replace('float wet=pow', 'float wet=mix(1.,1.35-.4*rough,fifthReady*(1.-smoothstep(55.,86.,length(W.xz-fifthCenter))))*pow');
}

function fifthAvenueCrowd(scene, center){
 const actors=new Map();
 const variants=['man-in-hoodie','woman-in-denim-jacket','older-man-in-cardigan','woman-in-puffer-jacket']
  .map(name=>({name,pool:[],count:0}));
 let clone,loading=false;
 function load(){
  loading=true;
  Promise.all([import('./fifth-assets/GLTFLoader.js'),import('./fifth-assets/SkeletonUtils.js')])
   .then(([{GLTFLoader},skeletons])=>{
    clone=skeletons.clone;
    const loader=new GLTFLoader();
    for(const variant of variants){
     loader.loadAsync('fifth-assets/'+variant.name+'.glb').then(asset=>{
      const clips=new Map(asset.animations.map(clip=>[clip.name,clip]));
      if(!['Idle','Walk','Run'].every(name=>clips.has(name)))return;
      variant.template=asset.scene;
      variant.clips=clips;
     }).catch(error=>console.warn('Fifth Avenue character asset unavailable',error));
    }
   }).catch(error=>console.warn('Fifth Avenue character loader unavailable',error));
 }
 function createActor(variant){
  const root=new T.Group(),model=clone(variant.template),mixer=new T.AnimationMixer(model);
  model.traverse(node=>{
   if(node.isSkinnedMesh)node.frustumCulled=false;
  });
  variant.count++;
  const {clips}=variant;
  const actions=Object.fromEntries([...clips].map(([name,clip])=>[name,mixer.clipAction(clip)]));
  root.name='Fifth Avenue rigged pedestrian';
  root.add(model);
  scene.add(root);
  return {root,mixer,actions,variant};
 }
 return {
  begin(x,z,dt,quality){
   this.x=x;
   this.z=z;
   this.dt=dt;
   this.maxActors=quality==='low'?2:quality==='medium'?4:8;
   if(!loading&&Math.hypot(x-center.x,z-center.z)<120)load();
   this.visibleActors=0;
   for(const actor of actors.values())actor.root.visible=false;
  },
  pose(person,x,y,z,fx,fz,speed){
   if(Math.hypot(x-center.x,z-center.z)>78||Math.hypot(x-this.x,z-this.z)>36)return false;
   if(this.visibleActors>=this.maxActors)return false;
   let actor=actors.get(person);
   if(!actor){
    const variant=variants[person.kind%variants.length];
    if(!variant.template||(!variant.pool.length&&variant.count>=3))return false;
    actor=variant.pool.pop()||createActor(variant);
    actors.set(person,actor);
   }
   const {root,mixer,actions}=actor;
   root.visible=true;
   this.visibleActors++;
   root.position.set(x,y,z);
   root.scale.setScalar(person.sz);
   root.rotation.y=Math.atan2(fx,fz);
   const current=speed<.12?actions.Idle:speed>2.65?actions.Run:actions.Walk;
   if(current!==actor.current){
    actor.current?.fadeOut(.18);
    current.reset().fadeIn(.18).play();
    actor.current=current;
   }
   current.setEffectiveTimeScale(speed<.12?1:T.MathUtils.clamp(speed/(speed>2.65?3.5:1.5),.55,1.45));
   mixer.update(this.dt);
   return true;
  },
  end(){
   for(const [person,actor] of actors){
    if(actor.root.visible)continue;
    actor.mixer.stopAllAction();
    actor.current=null;
    actors.delete(person);
    actor.variant.pool.push(actor);
   }
  }
 };
}

function fifthAvenueProps(scene,city){
 const {x,z}=city.start;
 const road=city.closest(x,z,true).r;
 const dx=road.dx/road.len,dz=road.dz/road.len;
 const direction=Math.hypot(road.x1-x,road.z1-z)<2?1:-1;
 const spots=[];
 for(const side of [-1,1]){
  for(const distance of [19,39]){
   const offset=side*(road.width*.5+.9);
   const sx=x+dx*direction*distance-dz*offset;
   const sz=z+dz*direction*distance+dx*offset;
   if(city.hydrantClear(sx,sz))spots.push({x:sx,z:sz});
  }
 }
 if(!spots.length)return;
 import('./fifth-assets/GLTFLoader.js').then(async ({GLTFLoader})=>{
  const {scene:model}=await new GLTFLoader().loadAsync('fifth-assets/trashbag/trashbag_1k.gltf');
  const bounds=new T.Box3().setFromObject(model);
  const scale=.52/(bounds.max.y-bounds.min.y);
  if(!Number.isFinite(scale)||scale<=0)return;
  for(const [index,spot] of spots.entries()){
   const group=new T.Group();
   group.name='Fifth Avenue curbside refuse';
   group.position.set(spot.x,city.soleHeight(spot.x,spot.z),spot.z);
   group.rotation.y=index*1.7;
   const bag=model.clone();
   bag.scale.multiplyScalar(scale);
   bag.position.y-=bounds.min.y*scale;
   group.add(bag);
   scene.add(group);
  }
 }).catch(error=>console.warn('Fifth Avenue curbside asset unavailable',error));
}

// One clipped planar pass feeds all wet asphalt in the showcase.
function fifthAvenueReflection(scene,material){
 const u=material.uniforms;
 const target=new T.WebGLRenderTarget(512,288,{depthBuffer:true});
 const mirror=new T.PerspectiveCamera(),matrix=new T.Matrix4();
 const forward=new T.Vector3(),up=new T.Vector3();
 const plane=new T.Plane(),clip=new T.Vector4(),corner=new T.Vector4();
 const normal=new T.Vector3(0,1,0),ground=new T.Vector3(0,.05,0);
 let last=-Infinity,scale;
 u.fifthMirror={value:target.texture};
 u.fifthMatrix={value:matrix};
 u.fifthMirrorOn={value:0};
 material.fragmentShader=material.fragmentShader
  .replace('uniform float fifthReady;',`uniform float fifthReady, fifthMirrorOn;
 uniform sampler2D fifthMirror;
 uniform mat4 fifthMatrix;`)
  .replace('float sunward=pow',`
   if(k==-61.&&fifthMirrorOn>0.){
    float reach=(1.-smoothstep(63.,94.,length(W.xz-fifthCenter)))*(1.-smoothstep(85.,140.,dist));
    if(reach>0.){
     vec2 grain=texture2D(noiseTex,W.xz*.091).rg;
     float water=weather.x*smoothstep(.34,.67,texture2D(noiseTex,W.xz*.026).g+.14*grain.x);
     vec4 projection=fifthMatrix*vec4(W.x,0.,W.z,1.);
     vec2 uv=projection.xy/max(.001,projection.w)*.5+.5;
     float edge=smoothstep(.0,.065,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
     if(projection.w>0.&&edge>0.){
      uv+=(grain-.5)*vec2(.010,.036)*(.38+rough);
      vec3 street=texture2D(fifthMirror,uv).rgb*.52;
      street+=texture2D(fifthMirror,uv+vec2(0.,.007)).rgb*.24;
      street+=texture2D(fifthMirror,uv-vec2(0.,.007)).rgb*.24;
      float grazing=pow(1.-clamp(V.y,0.,1.),2.5);
      c=mix(c,street*1.18,reach*edge*weather.x*(.10+.66*water)*(.32+.68*grazing));
     }
    }
   }
   float sunward=pow`)
  .replace('fd*=1.+weather.x*2.1+weather.y*5.7;',
    'fd*=1.+weather.x*2.1+weather.y*5.7+fifthMirrorOn*weather.x*3.2;');
 return function update(renderer,camera,t,quality,water,rain,force){
  const center=u.fifthCenter.value,wet=u.weather.value.x;
  if(wet<.12||camera.position.y<.26||camera.position.y>18||
     Math.hypot(camera.position.x-center.x,camera.position.z-center.y)>122){
   u.fifthMirrorOn.value=0;
   return false;
  }
  const detail=quality==='low'?.55:quality==='medium'?.8:1;
  if(detail!==scale){
   target.setSize(Math.round(640*detail),Math.round(360*detail));
   scale=detail;
   force=true;
  }
  if(u.fifthMirrorOn.value&&!force&&t-last<1/(quality==='low'?6:quality==='medium'?8:12))return true;
  camera.updateMatrixWorld();
  mirror.fov=camera.fov;
  mirror.aspect=camera.aspect;
  mirror.near=camera.near;
  mirror.far=260;
  mirror.updateProjectionMatrix();
  mirror.position.copy(camera.position);
  mirror.position.y*=-1;
  camera.getWorldDirection(forward);
  forward.y*=-1;
  up.set(0,1,0).applyQuaternion(camera.quaternion);
  up.y*=-1;
  mirror.up.copy(up);
  mirror.lookAt(forward.add(mirror.position));
  mirror.updateMatrixWorld();
  matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
  plane.setFromNormalAndCoplanarPoint(normal,ground).applyMatrix4(mirror.matrixWorldInverse);
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  const e=mirror.projectionMatrix.elements;
  corner.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
  clip.multiplyScalar(2/clip.dot(corner));
  e[2]=clip.x;
  e[6]=clip.y;
  e[10]=clip.z+1;
  e[14]=clip.w;
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
  const previous=renderer.getRenderTarget(),waterVisible=water.visible,rainVisible=rain.visible;
  try{
   u.fifthMirrorOn.value=0;
   u.fifthMirror.value=null;
   water.visible=rain.visible=false;
   renderer.setRenderTarget(target);
   renderer.render(scene,mirror);
  }finally{
   renderer.setRenderTarget(previous);
   u.fifthMirror.value=target.texture;
   water.visible=waterVisible;
   rain.visible=rainVisible;
  }
  last=t;
  u.fifthMirrorOn.value=1;
  return true;
 };
}

function fifthAvenueTraffic(scene,center){
 const beams=new T.Group();
 beams.name='Fifth Avenue headlights';
 scene.add(beams);
 const cone=new T.ConeGeometry(1,1,20,1,true);
 cone.rotateX(-Math.PI/2);
 cone.translate(0,0,-.5);
 const scatter={value:0};
 const beamMaterial=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  uniforms:{scatter},
  vertexShader:`varying vec3 local,world,axis;
  void main(){
   local=position;
   world=(modelMatrix*vec4(position,1.)).xyz;
   axis=normalize(mat3(modelMatrix)*vec3(0.,0.,-1.));
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`,
  fragmentShader:`uniform float scatter;varying vec3 local,world,axis;
  void main(){
   vec3 view=normalize(cameraPosition-world);
   float lengthFade=smoothstep(.0,.07,-local.z)*(1.-smoothstep(.05,1.,-local.z));
   float forward=pow(.5+.5*dot(view,axis),2.);
   float ground=smoothstep(.026,.26,world.y);
   float alpha=lengthFade*ground*scatter*(.025+forward*.14);
   gl_FragColor=vec4(.83,.90,1.,alpha);
  }`
 });
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=64;
 const g=canvas.getContext('2d'),radial=g.createRadialGradient(32,32,0,32,32,32);
 radial.addColorStop(0,'rgba(255,255,255,1)');
 radial.addColorStop(.14,'rgba(245,249,255,.84)');
 radial.addColorStop(.38,'rgba(219,234,255,.25)');
 radial.addColorStop(1,'rgba(194,216,255,0)');
 g.fillStyle=radial;
 g.fillRect(0,0,64,64);
 const halo=new T.CanvasTexture(canvas);
 halo.colorSpace=T.SRGBColorSpace;
 const haloMaterial=new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const lens=new T.MeshBasicMaterial({color:0xf2f7ff});
 const lensGeo=new T.SphereGeometry(1,10,6);
 const tail=new T.MeshBasicMaterial({color:0xe33526});
 let template,loading=false,used=0,enabled=false;
 const pool=[];
 function lights(){
  const group=new T.Group(),volumes=new T.Group();
  group.add(volumes);
  for(const side of [-1,1]){
   const lamp=new T.Mesh(lensGeo,lens);
   lamp.scale.set(.19,.073,.052);
   lamp.position.set(side*.72,.68,-2.28);
   group.add(lamp);
   const glow=new T.Sprite(haloMaterial);
   glow.position.copy(lamp.position);
   glow.position.z-=.06;
   glow.scale.set(1.52,1.14,1);
   group.add(glow);
   const beam=new T.Mesh(cone,beamMaterial);
   beam.position.copy(glow.position);
   beam.rotation.x=-.034;
   beam.scale.set(3.15,.99,19);
   volumes.add(beam);
  }
  return {group,volumes};
 }
 const player=lights();
 beams.add(player.group);
 function create(){
  const {group}=lights();
  const rear=new T.Group();
  for(const side of [-1,1]){
   const lamp=new T.Mesh(lensGeo,tail);
   lamp.position.set(side*.76,.66,2.28);
   lamp.scale.set(.19,.059,.042);
   rear.add(lamp);
  }
  beams.add(group);
  scene.add(rear);
  return {group,rear};
 }
 function load(){
  loading=true;
  import('./fifth-assets/GLTFLoader.js').then(async ({GLTFLoader})=>{
   const asset=await new GLTFLoader().loadAsync('fifth-assets/sedan.glb');
   const model=asset.scene,bounds=new T.Box3().setFromObject(model);
   const size=bounds.getSize(new T.Vector3()),mid=bounds.getCenter(new T.Vector3());
   if(!(size.z>1&&size.z>size.x))return;
   const scale=4.62/size.z;
   model.scale.multiplyScalar(scale);
   model.position.set(-mid.x*scale,-bounds.min.y*scale,-mid.z*scale);
   template=new T.Group();
   template.name='Fifth Avenue imported sedan';
   template.add(model);
  }).catch(error=>console.warn('Fifth Avenue sedan unavailable',error));
 }
 return {
  begin(x,z,weather,night){
   const local=Math.hypot(x-center.x,z-center.z)<126;
   if(local&&!loading)load();
   enabled=local&&night>.24;
   scatter.value=weather==='Rain'?.88:weather==='Fog'?1:.22;
   haloMaterial.opacity=weather==='Rain'||weather==='Fog'?.76:.40;
   used=0;
   for(const car of pool){
    car.group.visible=car.rear.visible=false;
    if(car.model)car.model.visible=false;
   }
   player.group.visible=false;
  },
  place(car,x,z,yaw,d2){
   if(d2>79**2||Math.hypot(x-center.x,z-center.z)>96||used>=8||(!enabled&&(!template||car.kind!==0)))return false;
   const slot=pool[used]??(pool[used]=create());
   used++;
   const model=template&&car.kind===0&&!car.damageParts&&d2<62**2;
   if(model&&!slot.model){
    slot.model=template.clone();
    scene.add(slot.model);
   }
   for(const object of [slot.group,slot.rear,slot.model]){
    if(!object)continue;
    object.position.set(x,.04,z);
    object.rotation.y=-yaw;
   }
   if(slot.model)slot.model.visible=!!model;
   slot.group.visible=enabled;
   slot.rear.visible=enabled&&!!model;
   return !!model;
  },
  player(p){
   player.group.visible=enabled&&p.headlights&&Math.hypot(p.x-center.x,p.z-center.z)<90&&!p.workRig;
   if(!player.group.visible)return;
   player.group.position.set(p.x,p.y,p.z);
   player.group.rotation.y=-p.yaw;
  }
 };
}
