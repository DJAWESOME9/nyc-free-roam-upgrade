'use strict';
// Work in display space after the city and reflections, before the HTML HUD.
function cameraEffects(renderer,camera,display){
 const screen=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const size=new T.Vector2(),zero=new T.Vector2(),previous=new T.Quaternion();
 const last=new T.Vector3(),velocity=new T.Vector3(),forward=new T.Vector3(),inv=new T.Quaternion();
 const u={frameImage:{value:null},motion:{value:new T.Vector3()},grade:{value:0},resolution:{value:size}};
 const pass=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:u,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   varying vec2 coord;
   uniform sampler2D frameImage;
   uniform vec2 resolution;
   uniform vec3 motion;
   uniform float grade;
   void main(){
    vec2 offset=coord-.5;
    vec2 trail=(motion.xy+motion.z*offset)*smoothstep(.13,.53,length(offset*vec2(1.,.78)));
    trail*=min(1.,12./max(.01,length(trail*resolution)));
    vec3 c=texture2D(frameImage,coord).rgb;
    if(length(trail*resolution)>.55){
     for(int i=1;i<=5;i++)c+=texture2D(frameImage,coord+trail*(float(i)/5.)).rgb;
     c/=6.;
    }
    if(grade>.5){
     float y=dot(c,vec3(.2126,.7152,.0722));
     c+=.17*c*(1.-c)*(2.*c-1.);
     c+=mix(vec3(-.014,.004,.026),vec3(.028,.009,-.016),y)*4.*y*(1.-y);
    }
    gl_FragColor=vec4(c,1.);
   }`
 }));
 pass.frustumCulled=false;screen.add(pass);
 let ready=false;
 return function draw(dt){
  const motion=u.motion.value.set(0,0,0);
  if(ready&&display.blur&&dt>0&&dt<.12&&last.distanceTo(camera.position)<12&&previous.angleTo(camera.quaternion)<.22){
   inv.copy(camera.quaternion).invert();
   forward.set(0,0,-1).applyQuaternion(previous).applyQuaternion(inv);
   velocity.subVectors(camera.position,last).applyQuaternion(inv);
   const exposure=display.blur*.003/dt;
   motion.set((forward.x+velocity.x/28)/camera.aspect,forward.y+velocity.y/28,velocity.z/13).multiplyScalar(exposure);
  }
  last.copy(camera.position);previous.copy(camera.quaternion);ready=true;
  if(!display.grade&&motion.lengthSq()<1e-8)return;
  renderer.getDrawingBufferSize(size);
  const old=u.frameImage.value;
  if(!old||old.image.width!==size.x||old.image.height!==size.y){
   old?.dispose();
   const tex=new T.FramebufferTexture(size.x,size.y);
   tex.magFilter=tex.minFilter=T.LinearFilter;
   u.frameImage.value=tex;
  }
  u.grade.value=display.grade;
  renderer.copyFramebufferToTexture(zero,u.frameImage.value);
  renderer.render(screen,lens);
 };
}
