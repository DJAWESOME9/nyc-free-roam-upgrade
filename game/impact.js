'use strict';
// A short-lived volume, a pool of advected smoke and vapor, and ballistic particles.
// The volume and the smaller, shaded wisps sample the same repeating 3D density field.
function createImpactFX(scene,city,onBlast) {
  const T=THREE, group=new T.Group(), twice=Math.PI*2, random=Math.random;
  const sat=n=>Math.min(1,Math.max(0,n)),range=(lo,hi)=>lo+(hi-lo)*random();
  const floorAt=(x,z)=>Math.max(city.ground(x,z),city.obstacle(x,z));
  group.name='Vehicle effects';scene.add(group);
  const table=(()=>{
    // Periodic multiscale value noise. Store the lighting gradient alongside density.
    const n=64, count=n*n*n, sum=new Float32Array(count),data=new Uint8Array(count*2);
    let r=29835807;
    for(const [size,gain] of [[4,.51],[8,.278],[16,.145],[32,.067]]){
      const values=new Float32Array(size**3),mask=size-1;
      for(let j=0;j<values.length;j++){
        r=(Math.imul(1664525,r)+1013904223)>>>0;
        values[j]=r/4294967296;
      }
      const offsets=new Uint8Array(n),fractions=new Float32Array(n);
      for(let j=0;j<n;j++){
        const x=j*size/n,f=x-Math.floor(x);offsets[j]=Math.floor(x);
        fractions[j]=f*f*(3-2*f);
      }
      let k=0;
      for(let z=0;z<n;z++)for(let y=0;y<n;y++){
        const p=offsets[z],q=offsets[y],f=fractions[z],g=fractions[y];
        const a=p*size*size+q*size,b=p*size*size+((q+1)&mask)*size;
        const c=((p+1)&mask)*size*size+q*size,d=((p+1)&mask)*size*size+((q+1)&mask)*size;
        for(let x=0;x<n;x++){
          const i=offsets[x],j=(i+1)&mask,u=fractions[x],v=1-u;
          sum[k++]+=gain*((1-f)*((values[a+i]*v+values[a+j]*u)*(1-g)+(values[b+i]*v+values[b+j]*u)*g)
            +f*((values[c+i]*v+values[c+j]*u)*(1-g)+(values[d+i]*v+values[d+j]*u)*g));
        }
      }
    }
    for(let i=0;i<count;i++){
      const neighbor=((i-2)&63)|((i+128)&4032)|((i+4096)&258048);
      data[i*2]=255*sat(.5+(sum[i]-.5)*1.27);
      data[i*2+1]=255*sat(.5+(sum[i]-sum[neighbor])*2.42);
    }
    const texture=new T.Data3DTexture(data,n,n,n);
    texture.format=T.RGFormat;texture.type=T.UnsignedByteType;
    texture.wrapS=texture.wrapT=texture.wrapR=T.RepeatWrapping;
    texture.magFilter=texture.minFilter=T.LinearFilter;texture.unpackAlignment=1;texture.needsUpdate=true;
    return texture;
  })();
  const shared={field:{value:table},clockFX:{value:0}};
  function fxMesh(geo,vs,fs,order,additive=false,uniforms=shared) {
    const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,depthTest:true,
      vertexShader:vs,fragmentShader:fs,blending:additive?T.AdditiveBlending:T.NormalBlending});
    const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=order;
    mesh.visible=false;group.add(mesh);return mesh;
  }
  const volumeUniforms={...shared,age:{value:0},center:{value:new T.Vector3()},axes:{value:new T.Vector3()},wet:{value:0}};
  // Intersect the eye ray with the expanding ellipsoid and integrate the glowing gas
  // front-to-back. So the fire curls away, heat decays before the smoke density does.
  const volume=fxMesh(new T.SphereGeometry(1.015,22,14),
  `varying vec3 vLocal;
    void main(){vLocal=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  `uniform highp sampler3D field;
    uniform float age,wet;
    uniform vec3 center,axes;
    varying vec3 vLocal;
    void main(){
      vec3 eye=(cameraPosition-center)/axes;
      vec3 dir=normalize(vLocal-eye);
      float along=-dot(eye,dir);
      vec3 nearest=eye+dir*along;
      float r2=1.-dot(nearest,nearest);
      if(r2<=0.)discard;
      float halfSpan=sqrt(r2);
      float stepSize=2.*halfSpan/14.;
      float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      vec3 p=nearest+dir*(-halfSpan+stepSize*(.14+.71*jitter));
      vec4 sum=vec4(0.);
      float t=age;
      float theta=.39*age;
      mat2 spin=mat2(cos(theta),-sin(theta),sin(theta),cos(theta));
      for(int k=0;k<14;k++){
        vec3 q=p;
        q.xz=spin*q.xz;
        q.y-=t*.405;
        vec2 a=texture(field,q*.623+vec3(.68,.276,.059)).rg;
        vec2 b=texture(field,q*1.51+vec3(.19*t,-.35*t,.097*t)+a.x*.136).rg;
        float n=(a.x-.5)*.91+(b.x-.5)*.456;
        float r=length(p);
        float density=smoothstep(-.102,.211,.665-r+n*.864)*(1.-smoothstep(.81,1.,r));
        float heat=1.69-.91*r-.87*t+n*1.38-.23*p.y;
        float charred=smoothstep(.13,.42,heat);
        vec3 ash=vec3(.058,.048,.048)+vec3(.209,.193,.178)*(.53*a.y+.47*b.y+.18*p.y);
        vec3 flame=mix(vec3(.68,.071,.008),vec3(1.23,.385,.018),smoothstep(.11,.68,heat));
        flame=mix(flame,vec3(1.41,.857,.178),smoothstep(.602,.993,heat));
        flame=mix(flame,vec3(1.53,1.249,.856),smoothstep(.929,1.37,heat));
        vec3 col=mix(ash,flame,charred);
        float contribution=(1.-sum.a)*(1.-exp(-density*stepSize*9.6));
        sum+=vec4(col,1.)*contribution;
        if(sum.a>.986)break;
        p+=dir*stepSize;
      }
      float fade=1.-smoothstep(1.05- .34*wet,2.19-.46*wet,t);
      gl_FragColor=vec4(sum.rgb/max(sum.a,.001),sum.a*fade);
    }`,21,false,volumeUniforms);
  volume.name='Rolling fire and smoke';
  // Air glow, ground illumination and foam rings use different blend profiles.
  const softVS=`varying vec2 p;
    void main(){p=position.xy*2.;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
      v.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
      gl_Position=projectionMatrix*v;}`;
  const haloU={strength:{value:0}};
  const glow=fxMesh(new T.PlaneGeometry(1,1),softVS,
    `varying vec2 p;uniform float strength;
      void main(){float r=dot(p,p);float h=max(0.,exp(-4.82*r)-.008)+.62*exp(-27.*r);
        gl_FragColor=vec4(1.,.39+.315*exp(-10.*r),.059,strength*h);}`,24,true,haloU);
  const groundU={age:{value:0},wet:{value:0},strength:{value:0},...shared};
  const ground=fxMesh(new T.PlaneGeometry(2,2),
    `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    `uniform highp sampler3D field;uniform float strength,age,wet;varying vec2 p;
    void main(){
      float r=length(p);if(r>1.)discard;
      float n=texture(field,vec3(p*2.,age*.257)).r;
      float flash=exp(-6.73*r*r)*strength;
      float ring=abs(r-.69+.073*(n-.5));
      float ripple=exp(-ring*43.)+.485*exp(-abs(r-.812+(n-.5)*.055)*57.);
      float v=flash+(.511+.61*n)*ripple*max(0.,1.-age/(wet>.5?2.64:.49));
      vec3 c=mix(vec3(1.,.512,.099),vec3(.65,.884,1.),wet);
      gl_FragColor=vec4(c,v*(wet>.5?.78:.612));
    }`,19,true,groundU);
  ground.rotation.x=-Math.PI/2;
  ground.material.polygonOffset=true;ground.material.polygonOffsetFactor=-1;ground.material.polygonOffsetUnits=-2;
  function instanced(limit,names) {
    const geom=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(1,1);
    geom.setIndex(plane.getIndex());geom.setAttribute('position',plane.attributes.position);
    geom.setAttribute('uv',plane.attributes.uv);geom.instanceCount=0;
    for(const name of names)geom.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(limit*4),4).setUsage(T.DynamicDrawUsage));
    return geom;
  }
  function commit(mesh,count) {
    mesh.visible=count>0;mesh.geometry.instanceCount=count;
    if(!count)return;
    for(const a of Object.values(mesh.geometry.attributes))if(a.isInstancedBufferAttribute)a.needsUpdate=true;
  }
  const vaporCap=150,streakCap=250,metalCap=64,gas=[],streaks=[],fragments=[];
  const cloudGeom=instanced(vaporCap,['puff','swirl','tint']);
  const clouds=fxMesh(cloudGeom,
    `attribute vec4 puff,swirl,tint;
    varying vec2 p;varying vec4 flow;varying vec4 paint;
    void main(){
      flow=swirl;paint=tint;p=position.xy*2.;
      vec4 v=viewMatrix*vec4(puff.xyz,1.);
      v.xy+=position.xy*puff.w*vec2(1.,swirl.w);
      gl_Position=projectionMatrix*v;
    }`,
    `uniform highp sampler3D field;
    varying vec2 p;varying vec4 flow;varying vec4 paint;
    void main(){
      float rr=dot(p,p);if(rr>=1.)discard;
      float z=sqrt(max(0.,1.-rr));
      float a=flow.x;float ca=cos(a),sa=sin(a);
      vec2 q=mat2(ca,-sa,sa,ca)*p;
      vec3 loc=vec3(q*.337,flow.y+.18*z);
      vec2 nc=texture(field,loc).rg;
      vec2 detail=texture(field,loc*2.91+vec3(.29,.19,nc.r*.22)).rg;
      float f=(nc.r-.5)*.86+(detail.r-.5)*.354;
      float shape=smoothstep(.0,.621,.765-rr+.99*f);
      float shade=.67+nc.g*.437+.26*(.49*detail.g+.41*p.y-.19*p.x+.53*z);
      float opacity=paint.a*shape*(1.-smoothstep(.59,1.,rr))*(.68+.475*nc.r);
      vec3 base=paint.rgb*shade;
      float hot=flow.z;
      float edge=smoothstep(.013,.78,hot+f-.23*rr-.11*p.y);
      if(hot>0.){
        vec3 flame=mix(vec3(1.02,.19,.017),vec3(1.27,.946,.347),smoothstep(.34,1.,hot+.67*f-.456*rr));
        base=mix(base,flame,edge*min(hot*3.,1.));
      }
      gl_FragColor=vec4(base,min(opacity,.94));
    }`,23);
  clouds.name='Turbulent smoke and spray';
  const streakGeom=instanced(streakCap,['head','trail','lightColor']);
  const embers=fxMesh(streakGeom,
    `attribute vec4 head,trail,lightColor;
    varying vec2 xy;varying vec4 hot;
    void main(){
      vec4 a=viewMatrix*vec4(head.xyz,1.);
      vec4 b=viewMatrix*vec4(trail.xyz,1.);
      vec2 d=a.xy-b.xy;d/=max(.00001,length(d));
      vec2 normal=vec2(-d.y,d.x);
      vec4 v=mix(b,a,uv.x);
      v.xy+=normal*position.y*head.w*(.37+.63*uv.x);
      gl_Position=projectionMatrix*v;
      xy=uv;hot=lightColor;
    }`,
    `varying vec2 xy;varying vec4 hot;
    void main(){
      float center=1.-abs(xy.y*2.-1.);
      float brightness=pow(max(0.,center),1.72)*(.18+.82*xy.x);
      gl_FragColor=vec4(hot.rgb+vec3(.13,.26,.25)*pow(xy.x,4.),brightness*hot.a);
    }`,26,true);
  embers.name='Ballistic sparks';
  // A folded piece of torn sheet metal. Its creased faces pick up the city reflection.
  const plateGeo=new T.BufferGeometry();
  plateGeo.setAttribute('position',new T.Float32BufferAttribute([
    -.61,.03,-.39, .387,-.07,-.521, .54,.029,.024, -.61,.03,-.39,.54,.029,.024,-.489,.211,.085,
    -.489,.211,.085,.54,.029,.024,.321,-.058,.404, -.489,.211,.085,.321,-.058,.404,-.314,-.109,.545,
    -.61,.03,-.39,-.489,.211,.085,-.606,-.331,.059, .387,-.07,-.521,.555,-.16,-.096,.54,.029,.024
  ],3));
  plateGeo.computeVertexNormals();
  const pieces=new T.InstancedMesh(plateGeo,new T.MeshStandardMaterial({
    side:T.DoubleSide,roughness:.331,metalness:.54,envMapIntensity:.96
  }),metalCap);
  pieces.name='Tumbling metal';pieces.count=0;pieces.visible=false;pieces.frustumCulled=false;
  pieces.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(pieces);
  const dummy=new T.Object3D(),metalColor=new T.Color(),warm=[.213,.196,.181],mist=[.813,.866,.892],
      grit=[.641,.582,.503],rubber=[.68,.698,.726],soot=[.129,.13,.141];
  let elapsed=0,burst=null,carPuffs=0,tirePuffs=0,downwash=0,flash=null;
  function add(pool,limit,obj){
    if(pool.length===limit)pool.shift();
    pool.push(obj);return obj;
  }
  function puff(x,y,z,vx,vy,vz,start,end,life,color,alpha,heat=0,delay=0){
    return add(gas,vaporCap,{x,y,z,vx,vy,vz,start,end,life,color,alpha,heat,age:-delay,
      phase:random()*6.284,spin:range(-1,1),aspect:range(.778,1.165),drag:1.362,up:.775});
  }
  function tracer(x,y,z,vx,vy,vz,width,life,wet=false,delay=0) {
    add(streaks,streakCap,{x,y,z,vx,vy,vz,width,life,wet,age:-delay,
      trail:wet?range(.025,.067):range(.018,.063),bounce:0,drag:wet?.575:range(.694,1.372)});
  }
  function fragment(x,y,z,vx,vy,vz,size,color,life){
    add(fragments,metalCap,{x,y,z,vx,vy,vz,size,color,life,age:0,
      pitch:random()*6,yaw:random()*6,roll:random()*6,ax:range(-14,14),ay:range(-12,12),az:range(-10,10),
      ratio:range(.25,1.092),bounce:0,drag:range(.339,.948),settled:false});
  }
  const heliMetal=[0xe49b1b,0x26333d,0x252729,0xffb216,0x939a9b,0x222c39,0x3e4248];
  const carMetal=[0xff590e,0x718590,0x263238,0x111518,0x252e39];
  function blast(x,y,z,vx=0,vy=0,vz=0,water=false) {
    if(!water)onBlast?.(x,y,z);
    const surface=floorAt(x,z),close=water||Math.abs(surface-y)<3.51;
    const base=water?-2.92:y+.753;
    const ratio=Math.min(1,49/Math.max(1,Math.hypot(vx,vz)));
    vx*=ratio;vz*=ratio;
    burst={x,y:base,z,vx,vz,water,age:0,groundY:water?-2.973:surface+.057,close};
    group.visible=true;
    // Bright ignition followed by a rising, cooler column. Different start times
    // let small fire pockets break through the surface of the main volume.
    for(let i=0;i<28;i++){
      const a=twice*i/28+range(-.17,.17),d=range(.4,2.369),v=range(3.64,11.66);
      const p=puff(x+Math.cos(a)*d,base+range(.09,1.199),z+Math.sin(a)*d,
        Math.cos(a)*v+vx*.13,range(1.37,8.72),Math.sin(a)*v+vz*.13,
        range(1.44,3.712),range(4.149,8.04),range(.915,1.95),warm,range(.593,.994),
        range(.845,1.453),range(0,.288));
      p.drag=1.99;p.up=1.047;
    }
    for(let i=0;i<39;i++){
      const a=random()*twice,v=range(.21,4.61),late=range(.171,1.559);
      const p=puff(x+Math.cos(a)*1.58,base+range(.095,3.25),z+Math.sin(a)*1.58,
        Math.cos(a)*v+vx*.132+1.133,range(3.562,7.168),Math.sin(a)*v+vz*.132,
        range(1.721,4.208),range(6.167,11.306),range(1.692,3.081),water&&i%4===0?mist:soot,
        range(.548,.96),i%5===0?.454:0,late);
      p.drag=.714;p.up=1.454;
    }
    if(close)for(let i=0;i<29;i++){
      const a=twice*i/29,v=range(7.515,15.826),r=range(.772,2.218);
      const p=puff(x+r*Math.cos(a),burst.groundY+.31,z+r*Math.sin(a),
        Math.cos(a)*v,water?range(3.624,13.591):range(.425,1.663),Math.sin(a)*v,1.239,
        water?range(3.713,6.374):range(3.495,7.225),range(1.058,2.146),
        water?mist:grit,water?.757:.462,0,range(0,.152));
      p.aspect=water?1.38:.438;p.drag=1.024;p.up=water?-3.771:.31;
    }
    for(let i=0;i<(water?194:147);i++){
      const a=twice*random(),v=range(3.111,23.711),wet=water&&i%3!==0;
      tracer(x+range(-.968,.968),base+range(0,1.73),z+range(-.964,.964),
        Math.cos(a)*v+.13*vx,range(.537,wet?17.682:20.749),Math.sin(a)*v+.13*vz,
        wet?range(.07,.193):range(.047,.137),range(.48,wet?2.148:2.632),wet,range(0,.166));
    }
    for(let i=0;i<39;i++){
      const a=random()*twice,v=range(3.12,16.43);
      fragment(x+range(-1.14,1.14),base+range(.173,2.021),z+range(-1.14,1.14),
        Math.cos(a)*v+.197*vx,range(3.416,13.04)+Math.min(3,Math.abs(vy)*.065),Math.sin(a)*v+.197*vz,
        i<6?range(.783,1.814):range(.12,.674),heliMetal[i%heliMetal.length],range(2.332,4.8));
    }
  }
  function engineSmoke(x,y,z,vx,vz,stage,level){
    group.visible=true;
    const fire=stage==='fire',smoke=stage==='smoke';
    const spread=.09+.36*(fire?level:0);
    x+=range(-spread,spread);z+=range(-spread,spread);
    const jet=puff(x,y,z,vx*.23+range(-.24,.24),fire?range(1.5,2.9):smoke?range(.95,1.8):range(.65,1.45),
      vz*.23+range(-.24,.24),.16+.26*level,(fire?1.15:smoke?.95:.72)+level*.95,
      fire?range(1.15,1.95):smoke?range(.9,1.65):range(.53,1.18),fire?soot:smoke?warm:mist,.29+.44*level);
    if(!fire){jet.drag=smoke?1.65:1.9;return}
    puff(x,y-.08,z,vx*.12,range(.82,1.6)+level,vz*.12,
      .19+.24*level,.34+.76*level,.27+.32*level,warm,.8,.72+level*.43);
    if(level>.45&&random()<level)tracer(x,y+.36,z,range(-1.6,1.6)+vx*.12,range(2,4.5),
      range(-1.6,1.6)+vz*.12,.035,range(.26,.52));
  }
  function spark(x,y,z,vx=0,vy=0,vz=0,intensity=.5){
    const q=sat(intensity),mag=Math.hypot(vx,vz),ratio=Math.min(1,31/Math.max(1,mag));
    vx*=ratio;vz*=ratio;group.visible=true;
    const count=5+Math.round(31*q);
    for(let i=0;i<count;i++){
      const a=twice*random(),v=range(1.52,4.32+9.625*q);
      tracer(x+range(-.144,.144),y+range(.058,.228),z+range(-.144,.144),
        Math.cos(a)*v-vx*.104,range(.626,2.837+3.18*q)+Math.min(.873,Math.abs(vy)*.17),Math.sin(a)*v-vz*.104,
        range(.023,.068)*(.61+q*.73),range(.172,.477)+q*.34,false,random()*.059);
    }
    if(q>.26)for(let i=0;i<Math.ceil(9*q);i++) {
      const a=twice*random(),v=range(.41,4.17+4.14*q);
      fragment(x,y+.127,z,Math.cos(a)*v-vx*.08,range(1.521,2.76+q*2.26),Math.sin(a)*v-vz*.08,
        range(.064,.178+q*.168),carMetal[i%carMetal.length],range(.993,2.171));
    }
    for(let i=0;i<1+Math.ceil(q*4);i++)
      puff(x,y+.11,z,range(-1.82,1.82)-vx*.103,range(.44,1.43),range(-1.82,1.82)-vz*.103,
        .226,range(1.04,1.45+q),.551+q*.5,grit,.22+.265*q);
    flash={x,y:y+.17,z,q,age:0};
  }
  function glass(x,y,z,vx,vz,intensity){
    group.visible=true;
    const speed=Math.min(1,28/Math.max(1,Math.hypot(vx,vz)));
    const colors=[0xbddce8,0x749cad,0xd8f1ff];
    for(let i=0;i<Math.round(8+intensity*18);i++){
      const a=random()*twice,v=range(1,4.4);
      fragment(x+range(-.23,.23),y+range(0,.43),z+range(-.24,.24),
        Math.cos(a)*v+.19*vx*speed,range(.9,4.6),Math.sin(a)*v+.19*vz*speed,
        range(.024,.099),colors[i%colors.length],range(.54,1.65));
    }
  }
  const bulletMarks=new T.Group();
  bulletMarks.name='Street bullet impacts';scene.add(bulletMarks);
  const markGeo=new T.PlaneGeometry(1,1);
  const markMaterial=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
    vertexShader:`varying vec2 at;void main(){at=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 at;void main(){
      float r=length(at)+.055*sin(17.*atan(at.y,at.x));
      float crater=1.-smoothstep(.18,.38,r);
      float rim=smoothstep(.26,.44,r)*(1.-smoothstep(.48,.83,r));
      gl_FragColor=vec4(mix(vec3(.48,.44,.39),vec3(.079,.069,.058),crater),max(crater*.88,rim*.64));
    }`
  });
  const normalAxis=new T.Vector3(0,0,1);
  let nextMark=0;
  function bulletImpact(point,dir,surface,normal){
    const {x,y,z}=point;
    group.visible=true;
    if(surface==='glass'){
      glass(x,y,z,dir.x*9,dir.z*9,.75);
      return;
    }
    const metal=surface==='metal';
    const rubber=surface==='rubber';
    if(metal)for(let i=0;i<8;i++){
      tracer(x,y,z,-dir.x*3+range(-2.5,2.5),range(.3,4),-dir.z*3+range(-2.5,2.5),range(.013,.03),range(.08,.24));
    }
    for(let i=0;i<(rubber?2:4);i++){
      puff(x,y,z,-dir.x*1.2+range(-.65,.65),range(.15,.85),-dir.z*1.2+range(-.65,.65),
        .045,range(.21,.39),range(.18,.45),rubber?soot:metal?warm:grit,.66);
    }
    if(!normal)return;
    let mark=bulletMarks.children[nextMark];
    if(!mark){mark=new T.Mesh(markGeo,markMaterial);bulletMarks.add(mark)}
    mark.position.copy(point).addScaledVector(normal,.012);
    mark.quaternion.setFromUnitVectors(normalAxis,normal);
    mark.rotateZ(random()*twice);mark.scale.setScalar(range(.105,.17));
    nextMark=(nextMark+1)%112;
  }
  const tracks=[],lastWheel=[null,null],trackCap=468;
  const tireGeom=instanced(trackCap,['aMark','bMark']);
  const tireMarks=fxMesh(tireGeom,
    `attribute vec4 aMark,bMark;varying vec2 coord;varying float alpha;
    void main(){
      vec3 span=bMark.xyz-aMark.xyz;
      vec2 forward=span.xz/max(.001,length(span.xz));
      vec3 at=mix(aMark.xyz,bMark.xyz,uv.x);
      at.xz+=vec2(-forward.y,forward.x)*position.y*.257+forward*position.x*.092;
      gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      coord=vec2(uv.y,at.x+at.z);alpha=aMark.w;
    }`,
    `varying vec2 coord;varying float alpha;
    void main(){
      float x=abs(coord.x-.5);
      float grooves=.852-.24*smoothstep(.77,1.,cos(coord.x*24.));
      float fade=1.-smoothstep(.285,.50,x);
      gl_FragColor=vec4(.036,.033,.028,alpha*fade*grooves*(.973+.027*sin(coord.y*14.2)));
    }`,15);
  tireMarks.name='Skid marks';tireMarks.material.side=T.DoubleSide;tireMarks.material.forceSinglePass=true;
  tireMarks.material.polygonOffset=true;tireMarks.material.polygonOffsetFactor=-1;tireMarks.material.polygonOffsetUnits=-2;
  function vehicle(dt,p) {
    if(!p||p.mode!==1||p.crashed){
      lastWheel[0]=lastWheel[1]=null;tirePuffs=carPuffs=0;
    }
    if(!p||p.crashed)return;
    if(p.mode===1) {
      const fx=Math.sin(p.yaw),fz=-Math.cos(p.yaw),d=sat(p.damage||0),speed=Math.abs(p.speed||0);
      const vx=Number.isFinite(p.vx)?p.vx:fx*p.speed,vz=Number.isFinite(p.vz)?p.vz:fz*p.speed;
      const skid=p.grounded===false?0:sat(Math.max(p.slip||0,p.braking?sat((speed-7.5)/17)*.976:0))*sat((speed-2.35)/4);
      if(d>.188){
        const intensity=sat((d-.188)/.812);
        carPuffs+=dt*(1.68+intensity*16.38);
        while(carPuffs>=1){
          carPuffs--;
          const side=range(-.414,.414),u=dt*random();
          const cloud=puff(p.x+fx*1.636-fz*side-vx*u,p.y+.839,p.z+fz*1.636+fx*side-vz*u,
            vx*.227+range(-.205,.205),range(.876,1.922),vz*.227+range(-.255,.255),.171,
            range(.994,1.581+1.45*intensity),range(.862,1.405)+.66*intensity,
            d>.684?soot:d>.451?warm:rubber,.192+.469*intensity);
          cloud.drag=1.74;cloud.up=1.16;
        }
      }
      if(skid>.158){
        tirePuffs+=dt*(5.12+skid*15.816);
        const emit=Math.floor(tirePuffs);tirePuffs-=emit;
        for(let i=0;i<2;i++){
          const s=i?1:-1,x=p.x-1.408*fx-fz*s*.874,z=p.z-1.408*fz+fx*s*.874;
          const y=city.ground(x,z)+.026,prev=lastWheel[i];
          if(Math.abs(y-p.y)>1.07){lastWheel[i]=null;continue}
          const dist2=prev?(prev.x-x)**2+(prev.z-z)**2:Infinity;
          if(dist2>.039){
            if(dist2<68.3&&Math.abs(prev.y-y)<1.25)
              add(tracks,trackCap,{ax:prev.x,ay:prev.y,az:prev.z,bx:x,by:y,bz:z,alpha:.196+skid*.572,born:elapsed});
            lastWheel[i]={x,y,z};
          }
          for(let j=0;j<emit;j++){
            const dt0=dt*(j+random())/emit;
            const haze=puff(x-vx*dt0,y+.126,z-vz*dt0,
              vx*.091-fz*s*range(.191,.885),range(.313,.936),vz*.091+fx*s*range(.191,.885),
              .294,range(1.153,1.663)+.76*skid,range(.622,1.094),rubber,.147+skid*.39);
            haze.up=.49;haze.aspect=.698;haze.drag=1.812;
          }
        }
      }else{lastWheel[0]=lastWheel[1]=null;tirePuffs=0}
    }
    if(p.mode===2&&p.clearance<13.48&&p.clearance>=-.25){
      const intensity=sat(1-p.clearance/13.48),level=floorAt(p.x,p.z);
      downwash+=dt*(10+intensity*43);
      while(downwash>=1){
        downwash--;
        const angle=random()*twice,dx=Math.cos(angle),dz=Math.sin(angle),radius=range(2.39,5.03);
        const x=p.x+dx*radius,z=p.z+dz*radius,surface=floorAt(x,z);
        if(Math.abs(surface-level)>1.62||p.y<surface-.204)continue;
        const wet=surface< -1,speed=range(4.624,10.927)+intensity*4.19;
        const cloud=puff(x,surface+.208,z,dx*speed-dz*2.131,range(.286,1.243),dz*speed+dx*2.131,
          .782,range(2.74,5.476),range(.438,.877),wet?mist:grit,(wet?.451:.304)*intensity);
        cloud.aspect=wet?.468:.349;cloud.up=.237;cloud.drag=1.032;
        if(wet&&random()<.737*intensity)
          tracer(x,surface+.023,z,dx*speed*.88,range(.939,2.062),dz*speed*.88,range(.042,.095),range(.156,.379),true);
      }
    }else downwash=0;
  }
  function fire(dt) {
    volume.visible=ground.visible=glow.visible=false;
    if(burst) {
      const b=burst,t=b.age+=dt,wet=b.water?1:0;
      const spread=1-Math.exp(-7.716*t);
      const drift=.038*(1-Math.exp(-2.36*t));
      const x=b.x+drift*b.vx+.628*t*t,y=b.y+.317+2.142*t+1.114*t*t,z=b.z+drift*b.vz;
      const radius=(1.215+spread*5.491+.863*t)*(wet?.823:1);
      volume.position.set(x,y,z);volume.scale.set(radius,radius*(.775+Math.min(.776,t*.496)),radius*.962);
      volumeUniforms.center.value.copy(volume.position);volumeUniforms.axes.value.copy(volume.scale);
      volumeUniforms.age.value=t;volumeUniforms.wet.value=wet;
      volume.visible=t<2.19-.46*wet;
      const light=.89*Math.exp(-t*5.371)+.326*sat(1-t/1.196)*(.903+.087*Math.sin(t*27.2));
      if(light>.003){
        glow.position.set(x,y+.15,z);glow.scale.setScalar(24.813+spread*6.236);
        haloU.strength.value=light;glow.visible=true;
      }
      if(b.close&&t<(wet?2.64:1.2)){
        const ringR=wet?3.413+t*9.348:5.27+Math.min(.657,t)*20.26;
        ground.position.set(b.x,b.groundY,b.z);ground.scale.setScalar(ringR);
        groundU.wet.value=wet;groundU.age.value=t;groundU.strength.value=light*1.49;ground.visible=true;
      }
      if(t>2.646)burst=null;
    } else if(flash){
      const t=flash.age+=dt;
      if(t<.166){
        glow.position.set(flash.x,flash.y,flash.z);glow.scale.setScalar(.92+flash.q*3.117);
        haloU.strength.value=(.214+flash.q*.661)*Math.pow(1-t/.166,2);
        glow.visible=true;
      }else flash=null;
    }
  }
  function updateClouds(dt) {
    const {puff:particle,swirl,tint}=cloudGeom.attributes;
    let kept=0,count=0;
    for(let i=0;i<gas.length;i++){
      const p=gas[i],a=p.age+=dt;
      if(a>=p.life)continue;
      gas[kept++]=p;if(a<0)continue;
      const step=Math.min(dt,a),u=a/p.life,drag=Math.exp(-p.drag*step),fade=1-u;
      p.x+=p.vx*step;p.y+=p.vy*step;p.z+=p.vz*step;
      p.vx=p.vx*drag+step*(.468+.275*Math.sin(p.phase+a*1.894));
      p.vy=p.vy*Math.exp(-p.drag*.514*step)+p.up*step;
      p.vz=p.vz*drag+step*.351*Math.cos(p.phase+a*2.124);
      const radius=p.start+(p.end-p.start)*(1-fade*fade);
      const alpha=p.alpha*Math.min(1,.147+u*7.65)*fade*(1.02+.62*u);
      const heat=p.heat*Math.max(0,1-u*1.58);
      particle.setXYZW(count,p.x,p.y,p.z,radius);
      swirl.setXYZW(count,p.phase+p.spin*a*.61,p.phase+a*.256,heat,p.aspect);
      tint.setXYZW(count,p.color[0],p.color[1],p.color[2],alpha);count++;
    }
    gas.length=kept;commit(clouds,count);
  }
  // Impact particles retain some incoming momentum, then fall, tumble, collide
  // with the deck/road/roof, and shed energy on each bounce. Water absorbs them.
  function advance(item,dt,shard) {
    if(item.settled)return true;
    const x=item.x,y=item.y,z=item.z;
    const drag=Math.exp(-item.drag*dt);
    item.vx*=drag;item.vz*=drag;
    item.vy=item.vy*drag-9.81*dt;
    let xx=x+item.vx*dt,yy=y+item.vy*dt,zz=z+item.vz*dt;
    const clearance=shard?.046:.019;
    let at=floorAt(xx,zz);
    if(at>y+.49&&at>yy){
      const blockedX=floorAt(xx,z)>y+.49,blockedZ=floorAt(x,zz)>y+.49;
      if(blockedX||!blockedZ){item.vx*=-.487;xx=x}
      if(blockedZ||!blockedX){item.vz*=-.487;zz=z}
      at=floorAt(xx,zz);if(at>y+.49)at=-4;
    }
    if(yy<=at+clearance&&item.vy<0){
      if(at< -1||item.wet)return false;
      item.bounce++;yy=at+clearance;
      item.vy*=-range(.23,.426);item.vx*=.687;item.vz*=.687;
      if(!shard&&(item.bounce>1||item.vy<.817))return false;
      if(shard){
        item.ax*=.671;item.ay*=.673;item.az*=.54;
        if(item.bounce>=3||item.vy<.73){item.settled=true;item.pitch=0;item.roll=0}
      }
    }
    item.x=xx;item.y=yy;item.z=zz;return true;
  }
  function updateDebris(dt){
    const {head,trail,lightColor}=streakGeom.attributes;
    let kept=0,count=0;
    for(let i=0;i<streaks.length;i++){
      const a=streaks[i],age=a.age+=dt;
      if(age>=a.life)continue;
      if(age<0){streaks[kept++]=a;continue}
      if(!advance(a,Math.min(dt,age),false))continue;
      streaks[kept++]=a;
      const u=age/a.life,q=Math.min(1,(1-u)*2.32),length=a.trail*(1-u*.49);
      head.setXYZW(count,a.x,a.y,a.z,a.width*(1-u*.34));
      trail.setXYZW(count,a.x-a.vx*length,a.y-a.vy*length,a.z-a.vz*length,1);
      if(a.wet)lightColor.setXYZW(count,.692,.891,.991,q*.725);
      else lightColor.setXYZW(count,1.488,.817-.493*u,.165-.124*u,q*1.133);
      count++;
    }
    streaks.length=kept;commit(embers,count);kept=0;
    for(let i=0;i<fragments.length;i++){
      const a=fragments[i],age=a.age+=dt;
      if(age>=a.life||!advance(a,dt,true))continue;
      if(!a.settled){
        a.pitch+=dt*a.ax;a.yaw+=dt*a.ay;a.roll+=dt*a.az;
        a.vx+=dt*Math.sin(a.pitch)*.811;a.vz+=dt*Math.cos(a.roll)*.771;
      }
      const s=a.size*Math.min(1,(a.life-age)*3.44);
      dummy.position.set(a.x,a.y,a.z);dummy.rotation.set(a.pitch,a.yaw,a.roll,'YXZ');
      dummy.scale.set(s,.735*s,s*a.ratio);dummy.updateMatrix();
      pieces.setMatrixAt(kept,dummy.matrix);
      metalColor.setHex(a.color);
      if(burst&&age<.86){metalColor.r+=.664*(1-age/.86);metalColor.g+=.137*(1-age/.86)}
      pieces.setColorAt(kept,metalColor);fragments[kept++]=a;
    }
    fragments.length=kept;pieces.count=kept;pieces.visible=kept>0;
    if(kept){pieces.instanceMatrix.needsUpdate=true;pieces.instanceColor.needsUpdate=true}
  }
  function drawTracks() {
    let n=0;
    const {aMark,bMark}=tireGeom.attributes;
    for(let i=0;i<tracks.length;i++){
      const seg=tracks[i],t=elapsed-seg.born;
      if(t>11.712)continue;
      aMark.setXYZW(n,seg.ax,seg.ay,seg.az,seg.alpha*sat((11.712-t)/3.831));
      bMark.setXYZW(n,seg.bx,seg.by,seg.bz,0);tracks[n++]=seg;
    }
    tracks.length=n;commit(tireMarks,n);
  }
  function update(dt,p) {
    dt=Math.min(.105,Math.max(0,dt));elapsed+=dt;shared.clockFX.value=elapsed;
    vehicle(dt,p);fire(dt);updateClouds(dt);updateDebris(dt);drawTracks();
    group.visible=!!(gas.length||fragments.length||streaks.length||tracks.length||burst||flash);
  }
  function clear(keepBulletMarks=false) {
    if(!keepBulletMarks){bulletMarks.clear();nextMark=0}
    gas.length=fragments.length=streaks.length=tracks.length=0;
    lastWheel[0]=lastWheel[1]=null;burst=flash=null;carPuffs=tirePuffs=downwash=0;
    for(const mesh of group.children)mesh.visible=false;
    group.visible=false;pieces.count=cloudGeom.instanceCount=streakGeom.instanceCount=tireGeom.instanceCount=0;
  }
  clear();
  function fuelStreak(ax,ay,az,bx,by,bz){
    group.visible=true;
    add(tracks,trackCap,{ax,ay:ay+.025,az,bx,by:by+.025,bz,alpha:.64,born:elapsed});
  }
  return {blast,engineSmoke,spark,glass,bulletImpact,fuelStreak,update,clear};
}
