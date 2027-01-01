'use strict';
function facadeAtlas(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
 const g=canvas.getContext('2d'),r=seeded(12343),pick=a=>a[Math.floor(r()*a.length)];
 const roomLight=seeded(98831),finish=seeded(31509);
 const schemes=[
 ['#4e7789','#2f5367','#8ab6c7',12,8],['#617887','#3b4b58','#a8c0cf',16,8],
 ['#4a5b62','#2c3d4a','#7e8f93',12,8],['#7397a9','#527482','#c3d9dd',16,8],
 ['#637d92','#3f5363','#94a8ae',10,8],['#b5a897','#3d484b','#91a3a5',12,8],
 ['#c9bfae','#384349','#97a2a5',14,8],['#8f5e4a','#303e45','#788489',10,7],
 ['#c4b6a2','#3e454d','#9eacb6',10,8],['#664b43','#343d41','#859398',12,8],
 ['#a5846b','#3b4247','#97a4a4',12,8],['#dad0bd','#4d5c64','#84979d',16,8],
 ['#687378','#2b3b44','#768d95',12,8],['#9b8c7e','#313c45','#9babb3',10,7],
 ['#83695d','#39464c','#96a6aa',9,7],['#c2b5a1','#34434a','#889ca5',12,7]];
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 for(let k=0;k<16;k++){
  g.save();g.translate(k%4*512,Math.floor(k/4)*512);g.beginPath();g.rect(0,0,512,512);g.clip();
  let [stone,low,high,nx,ny]=schemes[k],w=512/nx,h=512/ny;
  rect(0,0,512,512,stone);
  if(k==7||k==9||k==10||k==14){
   for(let j=0;j<128;j++)for(let i=-1;i<44;i++)rect(i*12+(j%2)*6,j*4,11,3,'rgba(17,12,10,'+(r()*.18)+')');
  }
  for(let i=0;i<nx;i++){
   let d=r();
   for(let j=0;j<ny;j++){
    let x=i*w,y=j*h,glass=k<5||k==12;
    let xo=glass?1:k==11?6:k==6?8:w*.202,yo=glass?2:h*.125,ww=w-xo*2,hh=glass?h-5:h*.61;
    if(k==6||k==11||k==5){rect(x+2,y,3.1,h,'#ffffff38');rect(x+w-5,y,4.1,h,'#17130d36')}
    if([4,5,8,12,13,15].includes(k)){rect(x,y,w,h*.12,'#20272b42');rect(x,y+h*.12,w,2,'#ffefda45')}
    if(!glass){rect(x+xo-2,y+yo-2,ww+4,hh+6,'#201710a8');rect(x+xo-3,y+yo+hh+3,ww+6,3,'#f9e5c697')}
    rect(x+xo,y+yo,ww,hh,low);
    g.globalAlpha=clamp((glass?.32:.13)+r()*.26+(d-.5)*.26,0,1);
    rect(x+xo,y+yo,ww,hh,high);g.globalAlpha=1;
    if(glass){rect(x,y,1.7,h,'#e0e9ed95');rect(x,y+hh-2,w,3,'#152b3970');rect(x,y+h-1,w,1.5,'#fffffa99');
     if(k==4||k==1)rect(x,y+h*.82,w,h*.18,'#18202a85');
    } else {rect(x+xo,y+yo,ww,4,'#00000063');rect(x+xo,y+yo+hh*.48,ww,2.7,'#0e111489');rect(x+xo+1,y+yo,1.2,hh,'#e4e4dd70')}
    if(r()<.17)rect(x+xo+1,y+yo+2,ww-2,r()*hh*.78,'#e1dbbf44');
    if(r()<(glass?.038:.062)){rect(x+xo+2,y+yo+2,ww-4,hh-5,pick(['#edd6a1','#fdd795','#e3c999','#f9eacb']));rect(x+xo,y+yo+4,ww,hh*.24,'#1d17113a')}
    if(r()<.3)rect(x+xo+1,y+yo+hh*.71,ww-2,hh*.29,'#1b232938');
    // Recessed sash, blinds, lintels and occasional through-window coolers.
    const left=x+xo,top=y+yo;
    if(!glass){
     const brick=[7,9,10,14].includes(k);
     rect(left-2,top-3,ww+4,3,brick?'#bda788':'#f7edda91');
     rect(left-2,top+hh+5,ww+5,3,'#1d161660');
     if(k%3!==0)rect(left+ww*.5-1,top,2,hh,'#172531c9');
     if(brick&&finish()<.17){
      rect(left+1,top+hh-10,ww*.68,14,'#11182099');
      rect(left+1,top+hh-11,ww*.68,11,'#b8aea1');
      for(let n=0;n<4;n++)rect(left+3,top+hh-9+2*n,ww*.42,1,'#2b343d');
     }
    }
    if(finish()<.24){
     const drop=2+Math.floor(finish()*6);
     for(let n=0;n<drop;n++)rect(left+2,top+3+n*3,ww-4,2,'#ddd6bc77');
    }else if(glass&&finish()<.47){
     rect(left+ww*.24,top+hh*.18,ww*.57,1.7,'#d6f7ff94');
     rect(left,top+hh*.78,ww,hh*.22,'#10192152');
    }
    // Store window emission in inverse alpha so distant, filtered windows
    // retain their share of light instead of going dark in the mipmaps.
    if(roomLight()<(glass?.36:.28)){
     const light=.27+.58*roomLight();
     g.globalCompositeOperation='destination-out';g.globalAlpha=light;
     rect(x+xo+1,y+yo+1,ww-2,hh*.58,'#fff');
     g.globalAlpha=light*.6;rect(x+xo+1,y+yo+hh*.61,ww-2,hh*.34,'#fff');
     g.globalAlpha=1;g.globalCompositeOperation='source-over';
    }
   }
  }
  g.restore();
 }
 const tex=new T.CanvasTexture(canvas);tex.anisotropy=4;return phoneRelease(tex);
}
const lobbyNames=['ASTOR','MERCER','ATRIUM','HOLLIS','MADISON','MONROE','PARK','WAVERLY','STUDIO','WALDEN','WEST','GALLERY','CARLTON','UNION','ALBA','BOWERY'];
function bladeAtlas(){
 const c=document.createElement('canvas');c.width=512;c.height=2048;
 const g=c.getContext('2d');
 lobbyNames.forEach((name,i)=>{
  g.save();g.translate((i%4)*128,Math.floor(i/4)*512);
  g.fillStyle=['#a22e20','#20564a','#112331','#2d2828'][i%4];g.fillRect(0,0,128,512);
  g.lineWidth=5;g.strokeStyle='#efbd66';g.strokeRect(8,9,112,494);
  g.fillStyle='#ffeabb';g.font='bold 62px Georgia';g.textAlign='center';g.textBaseline='middle';
  for(let j=0;j<name.length;j++)g.fillText(name[j],64,256+(j-(name.length-1)*.5)*63);
  g.restore();
 });
 const map=new T.CanvasTexture(c);map.anisotropy=4;return phoneRelease(map);
}
function retailAtlas(){
 const c=document.createElement('canvas');c.width=2048;c.height=2048;const g=c.getContext('2d');
 let rng=seeded(1701);
 const shops=[['BROADWAY DELI','#286054'],['ORCHARD','#383631'],['M A R K E T','#9c4631'],['HUDSON  COFFEE','#234356'],['FRESH  •  MART','#1e5644'],['PIZZA','#a5372b'],['F U L T O N','#45413a'],['NEWS   &   BOOKS','#3e5064'],['BROOKLYN  BAKERY','#762d31'],['EASTSIDE','#25495c'],['STUDIO  21','#22242a'],['DOWNTOWN','#3e3a35'],['PARK  PHARMACY','#345e50'],['SOHO  RECORDS','#6a4235'],['LENOX','#3b3934'],['NOODLE  HOUSE','#7f342f']];
 for(let i=0;i<16;i++){
  g.save();g.translate(i%4*512,Math.floor(i/4)*256);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  rect(0,0,512,256,'#968571');rect(14,22,484,230,'#212830');
  for(let j=0;j<6;j++){
   let x=22+j*79,w=73;let grad=g.createLinearGradient(0,78,0,241);grad.addColorStop(0,'#293744');grad.addColorStop(.65,'#63777e');grad.addColorStop(1,'#2c3941');rect(x,80,w,161,grad);
   if(j!==3){
    if([3,5,8,15].includes(i)){
     // Cafe pendants, warm back wall, counters and individual stools.
     rect(x,80,w,161,'#94583048');
     rect(x+35,80,2,31,'#261d1c');
     rect(x+22,109,28,7,'#ca8138');rect(x+25,116,22,4,'#fff2b5');
     rect(x,168,w,5,'#d59e63');rect(x,173,w,21,'#382725');
     for(const u of [15,50]){
      rect(x+u,182,16,5,'#a55b3c');rect(x+u+6,187,4,31,'#24242a');
      rect(x+u+1,216,14,3,'#24242a');
     }
    }else if([1,6,10,11].includes(i)){
     // Fashion and design windows with alternating plinths and posters.
     const base=j%2?185:199;
     rect(x+9,base,55,234-base,'#b6ad9e');
     rect(x+22,base-52,29,52,j%2?'#946044':'#223748');
     rect(x+17,base-48,39,16,'#b99a73');
     rect(x+30,base-66,13,14,'#ded1b9');
     rect(x+12,95,48,3,'#fff3cf');
    }else{
     for(let z=0;z<4;z++){
      let y=138+z*24;rect(x,y,w,3,'#201e19');
      for(let b=0;b<6;b++){
       const h=6+rng()*15;
       rect(x+b*12+2,y-h,7,h,['#d3c7ab','#8b4d35','#4c6d58','#b99d71'][Math.floor(rng()*4)]+'cc');
      }
     }
     rect(x,80,w,30,'#fae4ab38');rect(x+5,88,w-12,4,'#ffeeca');
    }
    g.fillStyle='#caf1ff1c';g.beginPath();g.moveTo(x,87);g.lineTo(x+24,87);g.lineTo(x+w,189);g.lineTo(x+w,226);g.fill();
   }
   else{rect(x,126,w,3,'#454c53');rect(x+55,155,5,36,'#d7d3c7');rect(x+12,145,30,16,'#d3cba9')}
   rect(x,78,3,162,'#e6dfcc61');rect(x,92,w,6,'#101b2170');
  }
  rect(8,10,496,65,shops[i][1]);rect(8,67,496,5,'#e4c391aa');rect(8,75,496,10,'#14121266');
  const cafe=[3,5,8,15].includes(i),boutique=[1,6,10,11].includes(i);
  if(cafe){
   for(let n=0;n<32;n++)rect(10+n*15.4,68,15.4,14,n%2?shops[i][1]:'#ead3ab');
   rect(24,18,464,2,'#eac289');
  }
  if(boutique){rect(8,10,496,60,'#dfd7c6');rect(8,67,496,3,'#4c3728')}
  g.fillStyle=boutique?'#2a3034':'#fff0cb';g.textBaseline='middle';g.textAlign='center';
  g.font=cafe?'italic bold 37px Georgia':boutique?'34px Georgia':'bold 33px Arial';
  g.fillText(shops[i][0],256,41,460);g.restore()
 }
 // Second half of the atlas is reserved for non-retail ground floors.
 // Bake the reflected street, mullions and interior lighting once per style.
 const shades=['#d2b99b','#aa775c','#cbc6b9','#9b978e'];
 for(let id=0;id<16;id++){
  const kind=id>>2,variant=id%4;
  g.save();g.translate(variant*512,1024+kind*256);g.beginPath();g.rect(0,0,512,256);g.clip();
  const fill=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const brass=['#e5b563','#bcb9a9','#c89666','#e6d4b6'][variant];
  const frame=['#20322e','#511e19','#1c2e43','#302828'][variant];
  const pane=g.createLinearGradient(0,24,0,248);
  pane.addColorStop(0,'#10171e');pane.addColorStop(.45,'#526776');pane.addColorStop(.64,'#253744');pane.addColorStop(1,'#151c21');
  const arch=(x,y,w,h,color)=>{
   g.beginPath();g.arc(x+w/2,y+w/2,w/2,Math.PI,2*Math.PI);
   g.lineTo(x+w,y+h);g.lineTo(x,y+h);g.closePath();g.fillStyle=color;g.fill();
  };
  fill(0,0,512,256,kind===1?frame:shades[variant]);
  for(let row=0;row<10;row++){
   fill(0,row*26,512,2,'#1716115e');fill(0,row*26+2,512,1,'#fffbe765');
   for(let x=row%2*48;x<512;x+=96)fill(x,row*26,1,26,'#180c0645');
  }
  fill(0,0,512,12,'#17131598');fill(0,235,512,21,'#302f31');
  if(kind===0||kind===3){
   // Paired arched lights over deeply recessed limestone or brick bays.
   for(let bay=0;bay<3;bay++){
    const x=14+bay*166;
    arch(x,18,152,223,'#33281f');arch(x+3,20,146,219,kind===0?'#e4d2b9':brass);
    arch(x+10,29,132,209,frame);arch(x+15,35,122,198,pane);
    for(let a=-2;a<=2;a++){
     g.save();g.translate(x+76,97);g.rotate(a*.52);fill(-1.5,-60,3,61,frame);g.restore();
    }
    fill(x+10,96,132,7,frame);
    for(let n=1;n<4;n++)fill(x+12+n*32,99,3,136,frame);
    for(const dx of [27,101]){
     fill(x+dx,103,2,25,'#151415');fill(x+dx-6,128,15,8,'#ffd993');
    }
    if(bay!==1){
     fill(x+14,181,124,7,brass);fill(x+14,188,124,46,frame);
     for(let j=0;j<4;j++)fill(x+19+j*30,194,23,31,'#ffffff15');
    }
   }
  }else{
   fill(12,12,488,229,frame);fill(18,23,476,213,pane);
   for(let j=0;j<8;j++){
    const x=20+j*59;
    fill(x+2,32,50,127,j%3?'#ffc47627':'#170f161f');
    fill(x,20,5,218,kind===1?brass:'#101918');
    fill(x+6,23,3,210,'#090e1799');
    fill(x+12,55,35,4,'#ffdea0');fill(x+10,176,49,55,'#11191a77');
   }
   fill(18,79,476,7,frame);
   if(kind===1){
    for(const x of [32,438])for(let n=0;n<5;n++)fill(x+n*8,14,4,222,brass);
   }else for(let n=0;n<4;n++)fill(18,30+n*47,476,3,'#151b20');
  }
  fill(190,102,132,140,frame);
  for(let j=0;j<2;j++){
   const x=196+j*61;
   fill(x,108,58,126,brass);fill(x+3,111,52,120,pane);
   fill(x+6,114,4,110,'#dfedff44');fill(x+(j?7:47),159,4,38,'#efd594');
  }
  fill(184,78,144,29,frame);fill(184,105,144,2,brass);
  g.textAlign='center';g.font='bold 18px Georgia';g.fillStyle='#ffdfac';
  g.fillText(lobbyNames[id],256,99,132);
  g.restore();
 }
 const tex=new T.CanvasTexture(c);tex.anisotropy=4;return phoneRelease(tex);
}
function cityMaterial(atmos,shadowSize=phone?2048:4096){
 const depth=new T.DepthTexture(shadowSize,shadowSize,T.UnsignedIntType);
 const shadowRT=new T.WebGLRenderTarget(shadowSize,shadowSize,{depthTexture:depth,depthBuffer:true,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
 const matrix=new T.Matrix4(),L=new T.Vector3(-.88,.74,.55).normalize();
 atmos.uniforms.headlamp={value:new T.Vector4()};atmos.uniforms.beamDir={value:new T.Vector3()};
 const uniforms={...atmos.uniforms,facades:{value:facadeAtlas()},stores:{value:retailAtlas()},blades:{value:bladeAtlas()},sunLight:{value:atmos.uniforms.sunDir.value},shadowMapCity:{value:depth},shadowMat:{value:matrix},shadowsOn:{value:0},groundMap:{value:null},hasGroundMap:{value:0}};
 const shopMask=new T.DataTexture(new Uint8Array(256*256*4),256,256);
 shopMask.needsUpdate=true;uniforms.shopMask={value:shopMask};
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
 vertexShader:`attribute vec3 tint;attribute float surface;
 varying float furnished;varying vec3 W;varying vec2 UV;varying vec3 COL;varying vec3 N;varying float S;varying vec3 SH;
 uniform mat4 shadowMat;uniform sampler2D shopMask;
 void main(){
  W=position;N=normal;UV=uv;S=surface;COL=tint;SH=(shadowMat*vec4(W,1.)).xyz*.5+.5;
  furnished=0.;
  if(surface>=64.){
   float slot=floor(surface/64.)-1.;
   S=mod(surface,64.);
   float address=floor(slot*.25);
   vec2 texel=vec2(mod(address,256.),floor(address/256.));
   vec4 activeWalls=texture2D(shopMask,(texel+.5)/256.);
   furnished=activeWalls[int(mod(slot,4.))];
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
  // Ground layers sit centimetres apart, which the depth buffer cannot
  // separate from the air. Keep them in order by surface kind.
  if(N.y>.9&&S<0.){
   float rank=S==-5.?1.:S==-61.?2.:S==-1.||S==-9.?3.:0.;
   gl_Position.z-=rank*6e-7*gl_Position.w;
  }
 }`,
 fragmentShader:`
 varying float furnished;varying vec3 W;varying vec2 UV;varying vec3 COL;varying vec3 N;varying float S;varying vec3 SH;
 uniform sampler2D facades,stores,blades,shadowMapCity,noiseTex;
 uniform vec3 sunLight,sunDir;
 uniform mat4 shadowMat;
 uniform vec2 weather;uniform vec4 headlamp;uniform vec3 beamDir;
 uniform sampler2D groundMap;
 uniform float shadowsOn,nightT,clockT,hasGroundMap;
 vec4 atlas(sampler2D t,float id,vec2 uv){
   vec2 cell=vec2(mod(id,4.),3.-floor(id*.25));
   vec2 a=fract(uv);
   vec2 dx=dFdx(uv)*.25,dy=dFdy(uv)*.25;
   vec2 coord=(cell+mix(vec2(.003),vec2(.997),a))*.25;
   return textureGrad(t,coord,dx,dy);
 }
 float shadow(){
  if(shadowsOn<.5||min(SH.x,SH.y)<.001||max(SH.x,SH.y)>.999||SH.z<=0.||SH.z>=1.)return 1.;
  vec2 px=SH.xy*${shadowSize}.-.5;
  vec2 a=(floor(px)+.5)/${shadowSize}.,b=fract(px),d=vec2(1./${shadowSize}.,0.);
  // Compare each tap at the depth of the wall under that texel.
  // A single depth for all four taps lets slanted walls shadow themselves.
  vec3 x=vec3(shadowMat[0].x,shadowMat[1].x,shadowMat[2].x);
  vec3 y=vec3(shadowMat[0].y,shadowMat[1].y,shadowMat[2].y);
  vec3 z=vec3(shadowMat[0].z,shadowMat[1].z,shadowMat[2].z);
  float facing=dot(N,normalize(z));
  if(abs(facing)<.02)return 1.;
  vec2 slope=-vec2(dot(N,x)/dot(x,x),dot(N,y)/dot(y,y))*length(z)/facing;
  float depth=SH.z+dot(slope,a-SH.xy)-.00024;
  vec2 stepDepth=slope/${shadowSize}.;
  float s=mix(mix(step(depth,texture2D(shadowMapCity,a).x),
                  step(depth+stepDepth.x,texture2D(shadowMapCity,a+d).x),b.x),
              mix(step(depth+stepDepth.y,texture2D(shadowMapCity,a+d.yx).x),
                  step(depth+stepDepth.x+stepDepth.y,texture2D(shadowMapCity,a+d.xx).x),b.x),b.y);
  return mix(1.,s,smoothstep(.02,.08,abs(facing)));
 }
 void main(){
   vec3 base=COL;vec3 V=normalize(cameraPosition-W);float dist=length(cameraPosition-W);
   float k=floor(S+.5);float lit=max(dot(N,sunLight),0.);float shade=shadow();
   float portalEnd=W.z<0.?-924.:-770.;
   bool tunnelStrip=abs(W.z+612.)<9.98||abs(W.z-408.)<9.98;
   if(tunnelStrip&&W.x> -1848.&&W.x<portalEnd&&W.y<1.5&&W.y> -7.&&k!= -8.&&k!= -6.&&k> -100.)discard;
   float glass=0.;float glow=0.;float room=0.;
   if(k>=0.&&k<16.){
    vec4 facade=atlas(facades,k,UV);
    room=1.-facade.a;
    vec3 fa=facade.rgb;
    base*=fa;
    if(k<4.5||k==12.)glass=1.;
    // Trace the view ray to an interior wall, floor or ceiling behind
    // each pane. This also gives distant blocks depth beyond the mesh LOD.
    if(dist<200.&&abs(N.y)<.1){
     float cols=(k==1.||k==3.||k==11.)?16.:k==6.?14.:k==14.?9.:
       (k==4.||k==7.||k==8.||k==13.)?10.:12.;
     float rows=(k==7.||k>=13.)?7.:8.;
     vec2 cell=fract(UV*vec2(cols,rows));
     vec2 inset=glass>.5?vec2(.046,.097):vec2(.211,.266);
     vec2 span=glass>.5?vec2(.91,.83):vec2(.578,.606);
     vec2 pane=(cell-inset)/span;
     vec2 margin=min(pane,1.-pane);
     float mask=smoothstep(.0,.038,min(margin.x,margin.y))*(1.-smoothstep(82.,200.,dist));
     vec2 slope=-vec2(dot(V,vec3(N.z,0.,-N.x)),V.y)/max(.035,dot(N,V));
     slope*=vec2(1.47,1.04);
     vec2 travel=mix(pane,1.-pane,step(vec2(0.),slope))/max(abs(slope),vec2(.001));
     float back=min(1.,min(travel.x,travel.y));
     vec2 hit=pane+slope*back;
     float wall=travel.x<travel.y?.64:(slope.y>0.?1.17:.45);
     float inside=mix(wall,.91,smoothstep(.96,1.,back));
     inside+=.13*smoothstep(.76,.84,hit.y);
     inside*=.72+.28*smoothstep(.0,.18,min(margin.x,margin.y));
     base*=mix(1.,inside,mask*.78);
     room*=mix(1.,inside,mask*.67);
    }
    if(dist<330.){
     // Anchor runoff and chipped masonry to the wall even across UV repeats.
     vec2 wall=vec2(dot(W.xz,vec2(N.z,-N.x)),W.y)/256.;
     vec2 grain=texture2D(noiseTex,wall*vec2(1.8,.26)).rg;
     float ridge=abs(grain.x-.5)*2.;
     float chipped=smoothstep(.61,.94,ridge+.29*texture2D(noiseTex,wall*8.).g);
     float wear=(1.-smoothstep(95.,330.,dist))*(1.-.82*glass);
     base*=1.+wear*(.12*(grain.y-.5)-.135*chipped-.08*weather.x);
    }
    glow=smoothstep(.69,.94,fa.r)*smoothstep(.065,.25,fa.r-fa.b);
   }else if(k>=16.&&k<48.){
    float id=mod(k-16.+floor(UV.x)*5.,16.)+(k>=32.?16.:0.);
    if(furnished>.5){
     // Retain the fascia, masonry and arched transoms. Glass draws in
     // the transparent pass after all shelving and street geometry.
     float u=fract(UV.x);
     // The doorway runs all the way down to the pavement.
     if(k<32.?abs(u-.577)<.062&&UV.y<.06:abs(u-.5)<.064&&UV.y<.55)discard;
     if(k<32.){
      if(UV.y>.052&&UV.y<.669&&u>.036&&u<.964)discard;
     }else{
      float arch=mod(u*512.-14.,166.);
      bool opening=id<20.||id>=28.?arch>15.&&arch<137.:u>.04&&u<.96;
      if(UV.y>.09&&UV.y<.597&&opening)discard;
     }
    }
    vec2 cell=vec2(mod(id,4.),7.-floor(id*.25)),grid=vec2(.25,.125);
    vec2 uv=(cell+mix(vec2(.004),vec2(.996),fract(UV)))*grid;
    base*=textureGrad(stores,uv,dFdx(UV)*grid,dFdy(UV)*grid).rgb;
    glow=smoothstep(.62,.95,base.r)*(k<32. ? .4 : .035);
   }else if(k==-2.){
    vec2 p=W.xz;
    float grain=texture2D(noiseTex,p*.069).x;
    base*=(.85+.20*grain+.11*texture2D(noiseTex,p*.0013).y);
    vec2 ah=abs(p-vec2(154.,102.)*floor(p/vec2(154.,102.)+.5));
    float across=min(ah.x,ah.y),along=max(ah.x,ah.y),stripe=ah.x<ah.y?p.y:p.x;
    float aa=max(.027,min(.26,fwidth(across)*.58));
    // Long resurfaced lanes, paired tire wear and occasional utility covers.
    float distanceFade=1.-smoothstep(90.,380.,dist);
    if(across<10.&&distanceFade>0.){
     float lane=abs(mod(across,4.65)-2.325);
     float tread=1.-smoothstep(.13,.58,abs(lane-.82));
     float dust=texture2D(noiseTex,vec2(stripe*.001,across*.14)).g;
     float asphaltTile=texture2D(noiseTex,floor(p/vec2(7.,11.))/256.).r;
     base*=1.+distanceFade*(.064*(dust-.5)+.093*(asphaltTile-.5)-.13*tread-.19*smoothstep(8.9,9.9,across));
     vec2 lid=vec2(across-3.63,mod(stripe+11.,47.)-23.5);
     float r=length(lid);
     if(r<.49){
      float rib=step(.048,mod(lid.x+lid.y,.075));
      base=mix(base,vec3(.18+.1*rib+.23*step(.422,r)),distanceFade);
     }
     if(across>8.9&&across<9.57&&along>18.&&along<19.24){
      base*=mix(1.,.37+.41*step(.082,mod(stripe,.117)),distanceFade);
     }
    }
    if(along>10.&&across<9.8){
      float fade=1.-smoothstep(160.,670.,dist);
      float st=1.-smoothstep(.072-aa,.072+aa,abs(across-.175));
      base=mix(base,vec3(.98,.70,.26),st*fade);
      float dashed=1.-smoothstep(.086-aa,.086+aa,abs(across-4.9));
      float outer=1.-smoothstep(.09-aa,.09+aa,abs(across-9.13));
      if(mod(stripe+1.,8.)>4.5)dashed=0.;
      base=mix(base,vec3(.93,.923,.86),max(outer,dashed)*fade);
      if(along<14.9&&along>10.7&&mod(across+.38,1.55)<.8)base=mix(base,vec3(.91,.89,.82),.86*fade);
      if(abs(along-16.)<.18)base=mix(base,vec3(.91,.89,.82),.86*fade);
    }
   } else if(k==-3.){
    vec2 p=W.xz;
    vec2 d=abs(fract(p/2.54)-.5);
    float panel=texture2D(noiseTex,floor(p/2.54)/256.).r;
    vec2 aa=clamp(fwidth(p/2.54),.002,.12);
    vec2 joint=smoothstep(.485-aa,.485+aa,d)*min(vec2(1.),.03/aa);
    base*=.77+.12*panel+.10*texture2D(noiseTex,p*.021).r-.24*max(joint.x,joint.y)*(1.-smoothstep(40.,130.,dist));
   } else if(k==-4.){
    vec2 tile=abs(fract(W.xz/vec2(3.,6.))-.5);
    base*=.72+.29*texture2D(noiseTex,W.xz*.008).r+.14*texture2D(noiseTex,W.xz*.079).r;
    base*=1.-.17*smoothstep(.477,.497,max(tile.x,tile.y))*(1.-smoothstep(42.,160.,dist));
   } else if(k==-5.){
    float grain=texture2D(noiseTex,W.xz*.065).r;
    float clumps=texture2D(noiseTex,W.xz*.00031).r;
    float green=texture2D(noiseTex,W.xz*.003).g;
    base*=vec3(.73,.83,.79)*(.64+.31*clumps+.21*grain+.22*green);
   } else if(k==-9.){
    // Pond water: drifting ripples, sky on the far side and a few glints.
    float a=texture2D(noiseTex,W.xz*.021+vec2(clockT*.006,clockT*.004)).r;
    float b=texture2D(noiseTex,W.zx*.057-vec2(clockT*.011,clockT*.007)).r;
    base*=.74+.3*a+.24*b;
    float sheen=pow(1.-clamp(V.y,0.,1.),3.);
    base=mix(base,vec3(.42,.62,.8),sheen*(.42+.26*b)*(1.-.75*nightT));
    base+=vec3(.24,.28,.3)*smoothstep(.72,.86,a*b*2.)*(1.-smoothstep(30.,140.,dist))*(1.-nightT);
   } else if(k==-51.){
    base*=.79+.23*texture2D(noiseTex,W.xz*.057).r+.11*texture2D(noiseTex,W.xz*.003).r;
    base*=1.-.27*smoothstep(.22,2.95,-W.y);
   } else if(k==-52.){
    float v=texture2D(noiseTex,W.xz*.009+vec2(.0,clockT*.009)).r;
    if(v<.51+.15*sin(clockT+W.x*.076))discard;
    base*=.78+.24*v;
   }
   // World-space aggregate, with independent slope and roughness channels.
   // The second sample breaks up the repeat of the fine grain at street level.
   bool paving=k==-61.||k==-2.||k==-3.||k==-4.;
   vec3 micro=N;
   float rough=mix(.81,.30,glass)-weather.x*.12;
   if((paving||(k>=0.&&k<48.))&&dist<135.){
    vec3 tangent=paving?vec3(1,0,0):vec3(N.z,0.,-N.x);
    vec3 bitangent=paving?vec3(0,0,1):vec3(0,1,0);
    vec2 plane=vec2(dot(W,tangent),dot(W,bitangent));
    vec3 grit=texture2D(noiseTex,plane*.153).rgb-.5;
    vec3 pits=texture2D(noiseTex,mat2(.017,.012,-.012,.017)*plane).rgb-.5;
    float strength=(1.-smoothstep(28.,135.,dist))*(1.-.91*glass);
    vec2 slope=(grit.rg+.37*pits.gb)*strength*(paving?.42:.21);
    micro=normalize(N+tangent*slope.x+bitangent*slope.y);
    lit=max(dot(micro,sunLight),0.);
    rough=clamp(rough+strength*(grit.b*.23+pits.r*.15)-(paving?.23*weather.x:0.),.18,.98);
    base*=1.+strength*(.23*grit.b+.105*pits.r);
   }
   if(k==-61.&&dist<95.){
    // Ragged tar seams around irregularly spaced road repairs.
    vec2 repairUV=W.xz/vec2(5.7,8.3);
    float seed=texture2D(noiseTex,(floor(repairUV)+.5)/256.).r;
    vec2 edge=abs(fract(repairUV)-.5)-vec2(.12+.19*seed,.14+.19*fract(seed*11.));
    // Recessed utility covers with worn rims and a diamond tread.
    vec2 cell=floor(W.xz/17.);
    vec2 offset=texture2D(noiseTex,(cell+.5)/256.).gb;
    vec2 lid=mod(W.xz,17.)-4.-offset*9.;
    float radius=length(lid);
    if(radius<.45){
     float tread=max(cos((lid.x+lid.y)*119.),cos((lid.x-lid.y)*119.));
     float rim=smoothstep(.351,.364,radius)*(1.-smoothstep(.386,.404,radius));
     vec3 iron=vec3(.155,.158,.16)+.065*smoothstep(.48,.96,tread)+.155*rim;
     iron*=1.-.55*smoothstep(.398,.414,radius);
     base=mix(base,iron,(1.-smoothstep(.421,.45,radius))*(1.-smoothstep(14.,46.,dist)));
     rough=mix(rough,.45,rim);
    }
    float seam=max(edge.x,edge.y)+.016*(texture2D(noiseTex,W.xz*.042).r-.5);
    float fade=smoothstep(.68,.84,seed)*(1.-smoothstep(30.,95.,dist));
    base*=1.-fade*(.105*(1.-smoothstep(-.01,.01,seam))+.16*(1.-smoothstep(.001,.006,abs(seam))));
   }
   if(k==-62.){
    // Cast iron tree surrounds, dark soil and a raised outer lip.
    vec2 q=abs(UV-.5);
    float rim=max(q.x,q.y);
    float slot=smoothstep(.13,.18,rim)*(1.-smoothstep(.44,.46,rim));
    float bars=smoothstep(.32,.48,abs(fract(min(q.x,q.y)*19.)-.5));
    base*=.64+.56*smoothstep(.46,.49,rim)+slot*(bars-.25);
   }
   if(k==-63.){
    vec2 leaf=vec2(W.x+W.z*.53,W.y-W.z*.71);
    float cluster=texture2D(noiseTex,leaf*.018).g;
    base*=.71+.44*cluster+.32*texture2D(noiseTex,leaf*.074).b;
    base+=vec3(.06,.047,.005)*smoothstep(.54,.86,cluster);
   }
   vec3 sunlit=vec3(1.19,1.025,.84)*lit*shade;
   vec3 amb=mix(vec3(.67,.748,.862)+N.y*.085,vec3(.153,.186,.274)+N.y*.043,nightT);
   vec3 c=base*(amb+.61*sunlit);
   if(N.y>.8&&k<0.&&k!=-6.&&k!=-8.&&k!=-52.&&k>-100.){
     float floorY=hasGroundMap==1.&&W.x< -1829.?92.*clamp((-2244.-W.z)/816.,0.,1.):0.;
     if(W.y-floorY<.55){
      bool grid=hasGroundMap>1.5;
      vec2 groundUV=grid?(W.xz+vec2(2240.,11000.))/vec2(6144.,24576.):(W.xz+vec2(7200.,12000.))/19200.;
      vec2 groundData=hasGroundMap>.5?texture2D(groundMap,groundUV).rg:vec2(1.,0.);
      float ao=groundData.r;
      float hard=shadowsOn*smoothstep(.0,.08,min(min(SH.x,SH.y),1.-max(SH.x,SH.y)));
      c*=grid ? .42+.58*ao : mix(.58+.42*ao,.92+.08*ao,hard);
      if(k==-3.||k==-5.||k==-51.)c*=.895;
      c+=vec3(.35,.249,.136)*groundData.g*nightT*(.64+.72*base);
     }
   }
   if(k== -2.&&hasGroundMap<.5){
    vec2 curb=abs(mod(W.xz+vec2(77.,51.),vec2(154.,102.))-vec2(77.,51.));
    float pool=1.-smoothstep(1.,18.,length(curb-vec2(7.,10.)));
    c+=vec3(.38,.29,.15)*pool*nightT;
   }
   // GGX microfacet highlights. Rain smooths the outer layer.
   if((paving||(k>=0.&&k<48.))&&lit>.001&&shade>.001&&dist<650.){
    float a2=pow(rough,4.);
    vec3 halfDir=normalize(V+sunDir);
    float nh=clamp(dot(micro,halfDir),0.,1.),nv=clamp(dot(micro,V),.001,1.);
    float den=nh*nh*(a2-1.)+1.;
    float distribution=a2/(3.14159*den*den);
    float masking=(rough+1.)*(rough+1.)*.125;
    float fresnel=.04+.96*pow(1.-clamp(dot(halfDir,V),0.,1.),5.);
    float visibility=.25/(mix(nv,1.,masking)*mix(lit,1.,masking));
    c+=sunlit*min(.62,distribution*visibility*fresnel)*(1.-nightT)*(1.-smoothstep(390.,650.,dist));
   }
   if(glass>.5){
    vec3 R=reflect(-V,micro);
    float a=smoothstep(-.36,.35,R.y);
    float change=texture2D(noiseTex,vec2(W.x+W.z,W.y*.11)*.00049).b;
    // Distant buildings reflected in vertical glass, with independent pane tints.
    float ray=R.x*N.z-R.z*N.x;
    float block=floor(ray*16.+dot(W.xz,vec2(.012))+.3);
    float roofLine=-.28+.47*texture2D(noiseTex,vec2(block*.109,.52)).r;
    float reflectance=smoothstep(roofLine-.026,roofLine+.02,R.y);
    float pane=texture2D(noiseTex,floor(vec2((W.x+W.z)/2.25,W.y/3.55))/256.).g;
    vec3 daylight=mix(vec3(.09,.147,.182),vec3(.43,.62,.74),reflectance);
    c+=daylight*(.14+.15*pane)*(1.-nightT);
    c*=.94+.08*pane;
    float glint=pow(clamp(dot(R,sunDir),0.,1.),18.);
    c*=.72+.27*a+.14*change;
    c+=vec3(.145,.203,.229)*a*(1.-nightT*.88)+vec3(.55,.319,.135)*glint;
    // Vary cladding and the opaque strips between floors on curtain walls.
    vec3 tint=k==0.?vec3(.68,1.,.91):k==1.?vec3(.8,.84,.9):k==2.?vec3(1.13,.88,.69):k==3.?vec3(.94,1.,1.06):vec3(.82,.91,1.);
    float story=fract(UV.y*8.);
    float band=smoothstep(.67,.7,story)*(1.-smoothstep(.94,.98,story));
    c*=tint*(1.-(k==2.||k==4. ? .35 : .13)*band*(1.-smoothstep(120.,370.,dist)));
    c+=vec3(.16,.17,.175)*pow(1.-abs(dot(N,V)),4.);
   }
   if(k<=-70.&&k>=-85.){
    vec3 signColor=atlas(blades,-70.-k,UV).rgb;
    c=signColor*(.87+.34*nightT)+nightT*pow(signColor,vec3(3.))*.72;
   }
   if(k==-104.){
     // Overpass decks: the tunnel asphalt, in daylight.
     float fine=texture2D(noiseTex,W.xz*.17).r,broad=texture2D(noiseTex,W.xz*.013).g;
     float aa=max(.02,fwidth(UV.y));
     float tread=1.-smoothstep(.1,.55,abs(abs(UV.y-3.4)-.85));
     vec3 m=COL*(.78+.3*fine+.25*(broad-.5)-.14*tread);
     m=mix(m,vec3(.9,.9,.84),1.-smoothstep(.09-aa,.09+aa,abs(UV.y-.9)));
     m=mix(m,vec3(.55,.55,.52),1.-smoothstep(.38,.5,UV.y));
     c=m*(amb+.61*sunlit);
   }else if(k==-105.){
     // Panelled, weather-stained concrete for parapets, fascias and piers.
     float fine=texture2D(noiseTex,vec2(W.x+W.z,W.y)*.09).r,broad=texture2D(noiseTex,vec2((W.x+W.z)*.035,W.y*.006)).g;
     float along=abs(N.x)>abs(N.z)?W.z:W.x;
     float joint=max(step(.985,fract(along/3.)),step(.975,fract(W.y/1.5))*step(.5,1.-N.y));
     c=COL*(.86+.16*fine+.2*(broad-.5))*(1.-.3*joint*(1.-smoothstep(120.,320.,dist)))*(amb+.61*sunlit);
   }else if(k<-100.){
     // Tunnels: grained asphalt, glazed tile and panelled concrete under their own lamps.
     float across=W.z-(W.z<0.?-612.:408.);
     float fine=texture2D(noiseTex,W.xz*.17+W.y*.11).r,broad=texture2D(noiseTex,W.xz*.013+W.y*.02).g;
     vec3 m=COL;
     if(k==-101.){
       float tread=1.-smoothstep(.1,.5,abs(abs(abs(across)-3.)-.82));
       float aa=max(.02,fwidth(across));
       m*=.78+.3*fine+.25*(broad-.5)-.14*tread;
       m=mix(m,vec3(.95,.70,.22),1.-smoothstep(.07-aa,.07+aa,abs(abs(across)-.18)));
       m=mix(m,vec3(.9,.9,.84),1.-smoothstep(.08-aa,.08+aa,abs(abs(across)-6.)));
       m=mix(m,vec3(.55,.55,.52),smoothstep(8.6,8.7,abs(across)));
       m*=1.-.2*step(.93,fract(W.x/12.))*step(8.7,abs(across));
     }else if(k==-102.){
       vec2 uv=vec2(W.x/.62+.5*floor(UV.y/.31),UV.y/.31);
       vec2 g=abs(fract(uv)-.5),aa=max(vec2(.02),fwidth(uv));
       float grout=max(smoothstep(.47-aa.x,.47+aa.x,g.x),smoothstep(.44-aa.y,.44+aa.y,g.y))*(1.-smoothstep(35.,110.,dist));
       m*=(.86+.2*texture2D(noiseTex,(floor(uv)+.5)/256.).r)*(1.-.3*grout);
       m=mix(m,vec3(.13,.34,.30),step(2.5,UV.y)*(1.-step(3.1,UV.y)));
       m=mix(m,vec3(.33,.34,.34)*(.8+.4*fine),1.-step(.93,UV.y));
       m*=1.-.28*(1.-smoothstep(.9,2.6,UV.y))*(.5+broad);
     }else{
       float joint=max(step(.985,fract(W.x/4.5)),step(.985,fract(UV.y/3.4)));
       m*=(.76+.3*fine+.4*(broad-.5))*(1.-.35*joint);
     }
     float lamp=1.-abs(fract(UV.x)-.5)*2.;
     vec3 lamps=m*(vec3(.62,.63,.66)+vec3(.62,.50,.30)*lamp*lamp);
     // Daylight at the open ramps gives way to the lamps underground.
     vec3 sky=m*(amb+.61*sunlit);
     c=mix(sky,lamps,max(nightT*.6,smoothstep(1.,7.5,-W.y)));
   }
   if(k==-6.)c=COL;
   // Landmark floodlights, luminous crown windows and brushed steel.
   if(k==-41.)c+=nightT*vec3(1.3,1.05,.73)*(.7+.3*abs(N.z));
   if(k==-42.)c=mix(c,vec3(1.65,1.78,1.95),nightT);
   if(k==-43.)c+=nightT*vec3(.23,.31,.43)*(.65+.35*abs(N.x));
   float lightVariation=texture2D(noiseTex,floor(vec2((W.x+W.z)*.087,W.y*.28))/256.).b;
   vec3 lamps=mix(vec3(1.,.76,.48),vec3(.74,.88,1.),smoothstep(.41,.62,lightVariation));
   c=mix(c,base*1.16+lamps*nightT*(.7+1.85*lightVariation),glow*.83);
   if(k>=16.&&k<48.){
    float glazing=smoothstep(.0,.088,base.b-base.r);
    float indirect=k<32.?1.:.26+.74*glazing;
    c+=base*vec3(.18,.16,.13)+nightT*base*vec3(1.27,1.02,.77)*indirect;
    c+=nightT*glazing*vec3(.36,.18,.044)*smoothstep(.17,.57,UV.y);
   }
   if(k>=0.) c*=.65+.35*smoothstep(-.08,.86,W.y);
   if(k>=0.) c*=.79+.21*smoothstep(0.,34.,W.y);
   if(k>=16.&&k<48.){
    // Storefront reveal beneath the lintel and a darker kick plate.
    c*=.68+.32*smoothstep(.0,.15,UV.y);
    c*=1.-.23*smoothstep(.89,1.,UV.y);
   }
   // The city uses its own lighting, separate from the moving meshes.
   // Aim in road coordinates so the lights climb and descend with the car.
   if(headlamp.w>0.){
    vec3 delta=W-headlamp.xyz;
    float ahead=dot(delta.xz,beamDir.xz);
    if(ahead>0.&&ahead<150.){
     float side=abs(delta.x*beamDir.z-delta.z*beamDir.x);
     float height=delta.y-ahead*beamDir.y;
     float width=.58+ahead*.24;
     float axis=abs(side-(.72+ahead*.029));
     float focus=1.-smoothstep(.04,1.,axis/width);
     float spread=1.-smoothstep(.5,3.4+ahead*.57,side);
     float edge=1.-smoothstep(.38,1.,ahead/150.);
     float reach=focus*edge;
     float spill=spread*(1.-smoothstep(5.,55.,ahead));
     // Keep the upper cutoff soft and the immediate shoulders visible.
     float vertical=1.-smoothstep(.28+.012*ahead,1.8+.052*ahead,height);
     vertical*=smoothstep(-3.2-.14*ahead,-1.1-.045*ahead,height);
     float power=(.75*reach+.49*spill)*vertical*smoothstep(0.,1.65,ahead)*headlamp.w;
     vec3 tint=mix(vec3(1.,.92,.79),vec3(.91,.96,1.),focus);
     vec3 light=(vec3(.115)+base*1.35)*tint*power;
     c+=light*max(vec3(0.),1.-c*.86);
    }
   }
   // Rain darkens asphalt and highlights reflected sky, street lamps and headlights.
   bool asphalt=k==-61.||k==-2.;
   if(asphalt&&dist<185.){
    // Erode the edges of resurfaced patches with finer ridges and aggregate.
    vec2 q=W.xz/256.;
    vec2 warp=texture2D(noiseTex,q*.32).gb-.5;
    float ridge=abs(texture2D(noiseTex,q*.79+warp*.004).r-.5);
    float grit=texture2D(noiseTex,q*7.).b;
    float wear=smoothstep(.10,.32,ridge+grit*.11);
    c*=1.+(wear*.105-.055+(grit-.5)*.09)*(1.-smoothstep(60.,185.,dist));
   }
   if(weather.x>.0&&asphalt){
    float patchiness=texture2D(noiseTex,W.xz*.048).g;
    float wet=pow(1.-clamp(V.y,0.,1.),3.)*(.32+.55*patchiness);
    float stripe=pow(max(.0,cos(W.x*.48+W.z*.29+patchiness*.55)),12.);
    vec3 sky=mix(vec3(.40,.52,.62),vec3(.035,.065,.12),nightT);
    c=mix(c,mix(c*.63,sky,wet)+wet*stripe*nightT*vec3(.52,.31,.13),weather.x);
   }
   float sunward=pow(max(0.,dot(-V,sunDir)),5.);
   vec3 fog=mix(vec3(.64,.742,.838),vec3(1.,.794,.597),sunward*.84);
   fog=mix(fog,vec3(.53,.59,.66),weather.x);
   fog=mix(fog,vec3(.70,.75,.79),weather.y);
   fog=mix(fog,vec3(.012,.019,.042),nightT);
   float fd=dist*max(.00015,.000258-W.y*.00000012);
   fd*=1.+weather.x*2.1+weather.y*5.7;
   float f=1.-exp(-fd*(fd+.28));
   f=max(f,nightT*.72*smoothstep(650.,2100.,dist));
   c=mix(c,fog,f);
   if(room>0.){
    float occupancy=texture2D(noiseTex,(floor(vec2((W.x+W.z)/7.,W.y/3.7))+.5)/256.).r;
    vec3 warmth=mix(vec3(1.,.69,.37),vec3(.72,.85,1.),smoothstep(.51,.73,lightVariation));
    c+=warmth*room*nightT*(.59+occupancy*1.62)*(1.-smoothstep(300.,5950.,dist));
   }
   gl_FragColor=vec4(c,1.);
 }`});
 const shadowScene=new T.Scene(),shadowCam=new T.OrthographicCamera(-3270,3270,3680,-3680,20,12000);
 const shadowMaterial=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
 const shadowCasters=new WeakMap();
 function bake(renderer,objects,focus){
   const center=new T.Vector3(0,0,-700);
   if(focus){
    center.set(focus.x,0,focus.z);
    shadowCam.left=shadowCam.bottom=-550;shadowCam.right=shadowCam.top=550;
    shadowCam.updateProjectionMatrix();L.copy(atmos.uniforms.sunDir.value);L.y=Math.max(.23,L.y);L.normalize();
   }
   shadowCam.position.copy(center).addScaledVector(L,5400);shadowCam.lookAt(center);shadowCam.updateMatrixWorld();
   matrix.multiplyMatrices(shadowCam.projectionMatrix,shadowCam.matrixWorldInverse);
   shadowScene.clear();
   for(const obj of objects){
    let caster=shadowCasters.get(obj);
    if(!caster){
     caster=new T.Mesh(obj.geometry,shadowMaterial);
     caster.matrixAutoUpdate=false;
     shadowCasters.set(obj,caster);
    }
    shadowScene.add(caster);
   }
   const target=renderer.getRenderTarget();
   try{
    renderer.setRenderTarget(shadowRT);renderer.render(shadowScene,shadowCam);
    uniforms.shadowsOn.value=1;
   }finally{renderer.setRenderTarget(target)}
 }
 return {mat,bake};
}
const colorTable=new Map();
function channels(c){if(Array.isArray(c))return c;if(!colorTable.has(c)){let v=typeof c==='string'?parseInt(c.replace('#',''),16):c;colorTable.set(c,[(v>>16)/255,(v>>8&255)/255,(v&255)/255])}return colorTable.get(c)}
// Phones reload the tab when the city takes too much memory.
const phone=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
function uploaded(){this.array=null}
// Static painted textures: phones free the source canvas once the graphics chip has its copy.
// Never use this on a canvas that gets redrawn or read again.
function phoneRelease(tex){if(phone)tex.onUpdate=()=>{tex.image.width=tex.image.height=1;tex.onUpdate=null};return tex}
// Positions stay readable for building damage. The rest is packed smaller, and
// phones drop their copy once the graphics chip has it.
function cityGeometry(v,indices,keepAttributes=false){
 const n=v.length/12,pos=new Float32Array(n*3),rest=new Float32Array(n*3),normal=new Int8Array(n*4);
 let plain=true;
 for(let i=0;i<n;i++)for(let k=8;k<11;k++){const c=v[i*12+k];if(!(c>=0&&c<=1))plain=false}
 const tint=plain?new Uint8Array(n*4):new Float32Array(n*4);
 for(let i=0,o=0;i<n;i++,o+=12){
  for(let k=0;k<3;k++){
   pos[i*3+k]=v[o+k];normal[i*4+k]=Math.round(v[o+3+k]*127);
   tint[i*4+k]=plain?Math.round(v[o+8+k]*255):v[o+8+k];
  }
  rest[i*3]=v[o+6];rest[i*3+1]=v[o+7];rest[i*3+2]=v[o+11];
 }
 const g=new T.BufferGeometry(),P=new T.InterleavedBuffer(pos,3),R=new T.InterleavedBuffer(rest,3),
  N=new T.InterleavedBuffer(normal,4),C=new T.InterleavedBuffer(tint,4);
 g.setAttribute('position',new T.InterleavedBufferAttribute(P,3,0));
 g.setAttribute('normal',new T.InterleavedBufferAttribute(N,3,0,true));
 g.setAttribute('uv',new T.InterleavedBufferAttribute(R,2,0));
 g.setAttribute('tint',new T.InterleavedBufferAttribute(C,3,0,plain));
 g.setAttribute('surface',new T.InterleavedBufferAttribute(R,1,2));
 g.setIndex(indices);g.computeBoundingSphere();g.userData.cityBatch=true;
 if(phone&&!keepAttributes)for(const b of [R,N,C])b.onUpload(uploaded);
 return g;
}
class MeshBatch{
 constructor(){this.v=[];this.i=[]}
 triangle(a,b,c,col){
  // The low-poly canopy has only one face per triangle.
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
  const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u,length=Math.hypot(nx,ny,nz)||1;
  const i=this.v.length/12,normal=[nx/length,ny/length,nz/length];
  this.v.push(...a,...normal,0,0,...col,-1,...b,...normal,1,0,...col,-1,...c,...normal,1,1,...col,-1);
  this.i.push(i,i+1,i+2);
 }
 quad(a,b,c,d,col,k=-1,u=1,v=1,n=null){
  if(!n){let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],X=c[0]-a[0],Y=c[1]-a[1],Z=c[2]-a[2],p=y*Z-z*Y,q=z*X-x*Z,s=x*Y-y*X,l=Math.hypot(p,q,s)||1;n=[p/l,q/l,s/l]}
  let f=channels(col),i=this.v.length/12;
  this.v.push(...a,...n,0,0,...f,k,...b,...n,u,0,...f,k,...c,...n,u,v,...f,k,...d,...n,0,v,...f,k);this.i.push(i,i+1,i+2,i,i+2,i+3);
 }
 flat(x,y,z,w,d,c,k=-1){let X=x+w/2,Z=z+d/2;x-=w/2;z-=d/2;this.quad([x,y,Z],[X,y,Z],[X,y,z],[x,y,z],c,k,1,1,[0,1,0])}
 box(x,b,z,w,h,d,col,k=-1,roof=null,unit=29){
  let X=x+w/2,Z=z+d/2,y=b+h;x-=w/2;z-=d/2;
  const u=k>=16?Math.max(1,Math.round(w/14)):w/unit,v=k>=16?1:h/29.6,r=k>=16?Math.max(1,Math.round(d/14)):d/unit;
  this.quad([x,b,Z],[X,b,Z],[X,y,Z],[x,y,Z],col,k,u,v,[0,0,1]);
  this.quad([X,b,z],[x,b,z],[x,y,z],[X,y,z],col,k,u,v,[0,0,-1]);
  const side=k>=16&&k<32?16+(k-16+7)%16:k;
  this.quad([X,b,Z],[X,b,z],[X,y,z],[X,y,Z],col,side,r,v,[1,0,0]);
  this.quad([x,b,z],[x,b,Z],[x,y,Z],[x,y,z],col,side,r,v,[-1,0,0]);
  this.quad([x,y,Z],[X,y,Z],[X,y,z],[x,y,z],roof||col,roof?-4:-1,1,1,[0,1,0]);
 }
 tube(x,b,z,r,h,rt,c,n=8,k=-1,az=0){
  for(let i=0;i<n;i++){let a=az+i*TAU/n,A=az+(i+1)*TAU/n,co=Math.cos(a),si=Math.sin(a),C=Math.cos(A),S=Math.sin(A);
   let v1=[x+rt*co,b+h,z+rt*si],v2=[x+rt*C,b+h,z+rt*S];
   this.quad([x+r*C,b,z+r*S],[x+r*co,b,z+r*si],v1,v2,c,k,2*r*PI/n/30,h/30);
   if(rt>0)this.quad(v2,v1,[x,b+h,z],[x,b+h,z],c,-1,1,1,[0,1,0]);
  }
 }
 finish(scene,mat,keepAttributes=false){
  if(!this.v.length)return;
  const g=cityGeometry(this.v,this.i,keepAttributes);let m=new T.Mesh(g,mat);scene.add(m);
  if(this.signFrames){m.userData.signFrames=this.signFrames;this.signFrames=null}
  this.v=[];this.i=[];return m;
 }
}
