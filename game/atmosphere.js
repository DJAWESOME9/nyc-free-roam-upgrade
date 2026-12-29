'use strict';
const T=THREE, PI=Math.PI, TAU=PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t;
function seeded(n){return ()=>{n|=0;n=n+0x6D2B79F5|0;let a=Math.imul(n^n>>>15,1|n);a=a+Math.imul(a^a>>>7,61|a)^a;return ((a^a>>>14)>>>0)/4294967296}}
function noiseMap(){
 const r=seeded(162),a=new Uint8Array(256*256*4);for(let i=0;i<a.length;i++)a[i]=Math.floor(r()*256);
 const t=new T.DataTexture(a,256,256,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
const atmosphereGLSL=`
uniform sampler2D noiseTex;
uniform vec3 sunDir;
uniform float clockT;
uniform float nightT,cloudSteps;
uniform vec2 weather;
float n2(vec2 p){return texture2D(noiseTex,(p+.5)/256.).r;}
float fbm(vec2 p){return n2(p)*.48+n2(p*2.06+.4)*.26+n2(p*4.12)*.145+n2(p*8.24)*.075+n2(p*16.7)*.04;}
vec3 haze(vec3 d){
 float s=pow(max(0.,dot(d,sunDir)),3.);
 vec3 day=mix(vec3(.78,.828,.875),vec3(1.,.795,.565),s*.97);
 return mix(day,vec3(.075,.10,.18),nightT*.92);
}
// Interpolate neighbouring horizontal slices of a wind-advected volume.
float volume(vec3 p){
 float h=floor(p.y),f=fract(p.y);
 vec2 uv=p.xz+h*vec2(37.,17.);
 return mix(n2(uv),n2(uv+vec2(37.,17.)),f*f*(3.-2.*f));
}
float density(vec3 q){
 float height=smoothstep(0.,.2,q.y)*(1.-smoothstep(.48,1.,q.y));
 float shape=volume(q)*.72+volume(q*2.17)*.28;
 float erosion=abs(volume(q*5.1)-.5)+.45*abs(volume(q*11.)-.5);
 return max(0.,(shape-.44+weather.x*.14-.17*erosion)*height)*7.;
}
vec3 cloudLayer(vec3 sky,vec3 rd,float sd){
 float tr=1.;
 vec3 scatter=vec3(0.);
 float stride=1./cloudSteps;
 for(int i=0;i<10;i++){
  if(float(i)>=cloudSteps||tr<.025)break;
  float h=(float(i)+.5)*stride;
  float travel=(1050.+h*400.-cameraPosition.y)/rd.y;
  vec2 pos=(cameraPosition.xz+rd.xz*travel+vec2(clockT*6.,clockT*1.2))*.00165;
  vec3 q=vec3(pos.x,h,pos.y);
  float rho=density(q);
  if(rho<=0.)continue;
  float light=exp(-1.6*density(q+sunDir*vec3(.19,.29,.19)));
  vec3 color=mix(vec3(.54,.62,.73),vec3(1.,.97,.92),.32*h+.68*light);
  color+=vec3(.17,.12,.08)*pow(sd,7.)*light;
  float a=1.-exp(-rho*stride*3.8/max(.38,rd.y));
  scatter+=tr*a*color*(1.-.32*weather.x);
  tr*=1.-a;
 }
 return mix(sky,sky*tr+scatter,smoothstep(.035,.29,rd.y));
}
vec3 skyColor(vec3 rd){
 float e=max(rd.y,0.);
 float cv=pow(1.-clamp(e,0.,1.),4.3);
 float sd=max(dot(rd,sunDir),0.);
 float light=pow(sd,3.);
 vec3 high=mix(vec3(.116,.36,.64),vec3(.34,.62,.847),pow(1.-e,1.8));
 vec3 base=mix(high,haze(rd),cv);
 base=mix(base,vec3(1.,.687,.39),light*exp(-e*4.)*.45);
 // Single scattering approximation with wavelength-dependent extinction.
 float air=1./max(.085,e+.065);
 vec3 ray=vec3(.055,.126,.265);
 vec3 sunPath=exp(-ray*1.65/(.13+max(0.,sunDir.y)));
 float mu=clamp(dot(rd,sunDir),-1.,1.);
 float mie=.36/pow(1.64-1.6*mu,1.5);
 vec3 radiance=(1.-exp(-ray*air))*(.85+.32*mu*mu)+sunPath*min(1.,mie*.095*air);
 base=mix(base,radiance,.22);
 if(rd.y>.006&&cloudSteps<1.){
  vec2 p=rd.xz/(rd.y+.044);p=vec2(p.x*.92+p.y*.37,p.y*1.6)*2.3;
  p.x+=clockT*.012;
  float f=fbm(p+fbm(p*.5)*1.35);
  float cloud=smoothstep(.48,.711,f)*smoothstep(.012,.155,e);
  float edge=smoothstep(.3,.72,fbm(p+vec2(.04,.105)));
  vec3 lit=mix(vec3(.87,.843,.824),vec3(1.,.948,.885),edge)+light*vec3(.14,.048,-.041);
  base=mix(base,lit,cloud*.77);
  float thin=fbm(vec2(p.x*.45,p.y*2.1)+14.);
  base+=.10*smoothstep(.5,.75,thin)*smoothstep(.01,.25,e);
 }
 base+=vec3(1.,.76,.46)*(.23*pow(sd,12.)+.31*pow(sd,80.)+.43*pow(sd,590.));
 base=mix(base,vec3(1.,1.,.945),smoothstep(.99975,.99984,sd));
 if(rd.y>.035&&cloudSteps>0.)base=cloudLayer(base,rd,sd);
 vec3 moonDir=-sunDir;
 float moon=max(dot(rd,moonDir),0.);
 base+=vec3(.34,.49,.78)*(.13*pow(moon,18.)+.52*pow(moon,190.));
 vec2 cell=floor(normalize(rd).xz*540.);
 float star=n2(cell+vec2(17.,43.));
 float starOn=step(.9972,star)*smoothstep(.06,.40,rd.y);
 base+=vec3(.63,.76,1.)*starOn*nightT*(.46+.34*sin(clockT*1.8+star*90.));
 base=mix(base,vec3(.009,.018,.044),nightT*.88);
 return base;
}`;
function makeAtmosphere(scene,renderer,camera){
 const noiseTex=noiseMap(),sunDir=new T.Vector3(-.934,.175,-.31).normalize();
 const uniforms={cloudSteps:{value:6},weather:{value:new T.Vector2()},noiseTex:{value:noiseTex},sunDir:{value:sunDir},clockT:{value:0},nightT:{value:0}};
 let sky=new T.Mesh(new T.SphereGeometry(14500,32,18),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms,
  vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w*.999999;}`,
  fragmentShader:atmosphereGLSL+`varying vec3 dir;void main(){gl_FragColor=vec4(skyColor(normalize(dir)),1.);}`
 }));sky.renderOrder=900;sky.frustumCulled=false;scene.add(sky);
 scene.fog=new T.FogExp2(0xb6c8d8,.000239);
 const hemi=new T.HemisphereLight(0xfffaff,0xb9a799,1.69),sun=new T.DirectionalLight(0xffdcac,2.3);
 sun.position.set(-.82,.60,.56);scene.add(hemi,sun);
 const daySky=new T.Color(0xb6c8d8),nightSky=new T.Color(0x131d34),fogTint=new T.Color();
 const dayHemi=new T.Color(0xfffaff),nightHemi=new T.Color(0xa5b5df);
 const dayGround=new T.Color(0xb9a799),nightGround=new T.Color(0x627295);
 const daySun=new T.Color(0xffdcac),duskSun=new T.Color(0xffa45e),nightSun=new T.Color(0x91a9e8);
 let cycleNight=0;
 function cycle(hour){
  const angle=(hour-6)*TAU/24,elevation=Math.sin(angle),azimuth=Math.cos(angle);
  const horizontal=Math.sqrt(Math.max(0,1-elevation*elevation));
  sunDir.set(azimuth*horizontal,elevation,Math.sin(angle)*horizontal).normalize();
  uniforms.sunDir.value.copy(sunDir);sun.position.copy(sunDir).multiplyScalar(1200);
  const edge=T.MathUtils.smoothstep(elevation,-.20,.16),dusk=1-T.MathUtils.smoothstep(Math.abs(elevation),.018,.48);
  cycleNight=1-edge;uniforms.nightT.value=cycleNight;
  hemi.intensity=.86+.68*edge;hemi.color.copy(nightHemi).lerp(dayHemi,edge);hemi.groundColor.copy(nightGround).lerp(dayGround,edge);
  sun.color.copy(nightSun).lerp(daySun,edge).lerp(duskSun,dusk*(1-edge));
  sun.intensity=.21+2.215*edge+.31*dusk*(1-edge);
  fogTint.copy(nightSky).lerp(daySky,edge).lerp(duskSun,dusk*(1-edge)*.15);
  scene.fog.color.copy(fogTint);scene.fog.density=.000285-cycleNight*.000035;
  return {hour,night:cycleNight};
 }
 const env=document.createElement('canvas');env.width=512;env.height=256;
 const g=env.getContext('2d'),grad=g.createLinearGradient(0,0,0,256);
 [[0,'#689fd5'],[.40,'#bee5fa'],[.495,'#fff2d5'],[.51,'#94857b'],[.59,'#617384'],[1,'#394554']].forEach(s=>grad.addColorStop(...s));
 g.fillStyle=grad;g.fillRect(0,0,512,256);let rand=seeded(175);
 for(let i=0;i<100;i++){let h=rand()*25;g.fillStyle=['#798998','#566477','#b3bcc1','#5d7282'][i%4];g.fillRect(rand()*512,131-h,rand()*12+2,h+3);}
 g.fillStyle='#fffcec';g.fillRect(18,58,60,46);g.fillRect(316,41,28,74);
 const envMap=new T.CanvasTexture(env);envMap.mapping=T.EquirectangularReflectionMapping;envMap.colorSpace=T.SRGBColorSpace;scene.environment=envMap;
 const reflectionWidth=512,reflectionHeight=288;
 const refl=new T.WebGLRenderTarget(reflectionWidth,reflectionHeight,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
 const rcam=new T.PerspectiveCamera(),mat=new T.Matrix4();
 // Dense near the viewer, sparse at the horizon. Phase stays in world coordinates.
 const grid=new T.PlaneGeometry(2,2,144,144),verts=grid.attributes.position;
 const stretch=u=>u*82+u**3*520+u**15*18000;
 for(let i=0;i<verts.count;i++)verts.setXY(i,stretch(verts.getX(i)),stretch(verts.getY(i)));
 const swell=`
 vec3 swell(vec2 xz){
  vec3 phase=vec3(dot(xz,vec2(.22,.12)),dot(xz,vec2(-.16,.39)),dot(xz,vec2(.53,.31)))-
             clockT*vec3(1.56,2.03,2.45);
  vec3 a=vec3(.16,.09,.05)*(1.+weather.x*.85);
  vec3 slope=a*cos(phase);
  return vec3(dot(a,sin(phase)),dot(slope,vec3(.22,-.16,.53)),dot(slope,vec3(.12,.39,.31)))*
         (1.-smoothstep(120.,460.,length(cameraPosition.xz-xz)));
 }`;
 const water=new T.Mesh(grid,new T.ShaderMaterial({
  uniforms:{...uniforms,reflection:{value:refl.texture},mirrorMat:{value:mat}},
  vertexShader:`uniform float clockT;uniform vec2 weather;`+swell+`varying vec3 W;varying vec4 mirrorCoord;uniform mat4 mirrorMat;void main(){vec4 p=modelMatrix*vec4(position,1.);p.y+=swell(p.xz).x;W=p.xyz;mirrorCoord=mirrorMat*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:atmosphereGLSL+swell+`
  varying vec3 W;varying vec4 mirrorCoord;uniform sampler2D reflection;
  vec2 wave(vec2 uv){
    float t=clockT;vec2 q=uv*vec2(.48,1.);
    vec2 a=texture2D(noiseTex,(q+vec2(t*.64,t*.7))/256.).rg-.5;
    a+=.67*(texture2D(noiseTex,(q*2.56+vec2(-t*.9,t*.46))/256.).gb-.5);
    a+=.36*(texture2D(noiseTex,(q*6.1+vec2(t*1.6,t*-1.28))/256.).rg-.5);
    a+=.25*(texture2D(noiseTex,(q*14.9+vec2(t*2.,t*.41))/256.).rg-.5);
    return a;
  }
  void main(){
    if((abs(W.z+612.)<10.||abs(W.z-408.)<10.)&&(abs(W.x+1848.)<65.||abs(W.x+(W.z<0.?924.:770.))<65.))discard;
    vec3 v=normalize(cameraPosition-W);float d=length(cameraPosition-W);
    vec2 w=wave(W.xz)+.16*wave(W.xz*.13);
    vec2 slope=swell(W.xz).yz;
    vec3 N=normalize(vec3(w.x*.142-slope.x,1.,w.y*.183-slope.y));
    vec3 r=reflect(-v,N);
    float fres=.19+.72*pow(1.-max(dot(v,N),0.),3.8);
    vec2 uv=mirrorCoord.xy/mirrorCoord.w*.5+.5;
    uv+=vec2(.024,.091)*w*min(1.,d*.046);
    vec3 mir=texture2D(reflection,clamp(uv,.003,.997)).rgb;
    float sparkle=pow(max(dot(r,sunDir),0.),720.);
    vec3 sea=mix(vec3(.088,.254,.318),vec3(.23,.427,.473),.54+.43*w.x);
    vec3 c=mix(sea,mir,clamp(fres,0.,.87));
    c+=vec3(1.,.65,.30)*(sparkle*1.5+.32*pow(max(dot(r,sunDir),0.),36.));
    c=mix(c,haze(-v),1.-exp(-d*d*.000000042));
    gl_FragColor=vec4(c,1.);
  }`
 }));water.rotation.x=-PI/2;water.position.y=-3;water.renderOrder=5;scene.add(water);
 const fwd=new T.Vector3(),up=new T.Vector3();let prev=0,oldCam=new T.Vector3(1e6,0,0),oldRot=new T.Quaternion();
 function update(t,player,force=false){
  water.position.set(camera.position.x,-3,camera.position.z);
  uniforms.clockT.value=t;
  if(camera.position.y<40 && Math.abs(camera.position.x)<370 && camera.position.z<1690 && !force) return;
  if(!force&&oldCam.distanceToSquared(camera.position)<.0001&&oldRot.angleTo(camera.quaternion)<.001&&t-prev<.6)return;
  prev=t;oldCam.copy(camera.position);oldRot.copy(camera.quaternion);
  rcam.fov=camera.fov;rcam.aspect=camera.aspect;rcam.near=.5;
  // A low water view needs less distant geometry than an aerial reflection.
  rcam.far=Math.min(camera.far,2400+Math.max(0,camera.position.y-30)*12);
  rcam.updateProjectionMatrix();
  rcam.position.copy(camera.position);rcam.position.y=-6-camera.position.y;
  camera.getWorldDirection(fwd);fwd.y*=-1;
  up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1;rcam.up.copy(up);rcam.lookAt(fwd.add(rcam.position));rcam.updateMatrixWorld();
  mat.multiplyMatrices(rcam.projectionMatrix,rcam.matrixWorldInverse);
  const previousTarget=renderer.getRenderTarget(),wasVisible=player.visible,waterVisible=water.visible;
  try{
   water.visible=false;player.visible=false;
   renderer.setRenderTarget(refl);renderer.render(scene,rcam);
  }finally{
   renderer.setRenderTarget(previousTarget);water.visible=waterVisible;player.visible=wasVisible;
  }
 }
 return {uniforms,update,sky,water,cycle,setReflectionScale(scale){refl.setSize(Math.round(reflectionWidth*scale),Math.round(reflectionHeight*scale))}};
}
