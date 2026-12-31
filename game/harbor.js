// The two rivers and the harbor have separate shipping lanes. All ship positions and
// wake centerlines are sampled from the same arc-length paths, including while turning.
function createHarbor(scene,ferry) {
  const T=THREE, V=T.Vector3, pi=Math.PI, sea=-3, group=new T.Group();
  group.name='Harbor traffic';scene.add(group);
  const white=0xfff9ec, blue=0x173349, teal=0x3ca9c8, orange=0xf78222,
        glass=0x173547, metal=0x9faeae, dark=0x222c33, deck=0xc4b498;
  let pos=[],rgb=[],idx=[];
  function put(g,color) {
    const base=pos.length/3, c=new T.Color(color), p=g.attributes.position;
    pos.push(...p.array);
    for(let i=0;i<p.count;i++)rgb.push(c.r,c.g,c.b);
    if(g.index) for(const i of g.index.array)idx.push(i+base);
    else for(let i=0;i<p.count;i++)idx.push(i+base);
    g.dispose();
  }
  function panel(a,b,c,d,col) {
    const i=pos.length/3,h=new T.Color(col);
    pos.push(...a,...b,...c,...d);idx.push(i,i+1,i+2,i,i+2,i+3);
    for(let j=0;j<4;j++)rgb.push(h.r,h.g,h.b);
  }
  function box(x,y,z,w,h,l,c,angle=0) {
    put(new T.BoxGeometry(w,h,l).rotateX(angle).translate(x,y,z),c);
  }
  function pole(a,b,r,c,r2=r,n=6){
    const aa=new V(...a),ab=new V(...b),v=ab.clone().sub(aa);
    const geom=new T.CylinderGeometry(r2,r,v.length(),n);
    geom.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),v.normalize()));
    const o=aa.lerp(ab,.5);put(geom.translate(o.x,o.y,o.z),c);
  }
  // Waterline sections, flared topsides, deck and contrasting rub rail.
  function hull(l,w,h,c,x=0,both=false) {
    const stations=[[-.5,.015],[-.45,.435],[-.34,.806],[-.19,.968],[.025,1],[.23,.984],
      [.385,both?.793:.929],[.465,both?.375:.881],[.5,both?.015:.83]];
    function at(i,s,v){
      const [u,q]=stations[i];
      return [x+s*q*(.81+.19*v)*w*.5,-.45+(h+.45)*v,u*l*(.944+v*.056)];
    }
    for(let i=0;i<stations.length-1;i++){
      for(const s of [-1,1]) {
        for(const [a,b,color] of [[0,.236,dark],[.236,.845,c],[.845,.929,blue],[.929,1,white]])
          panel(at(i,s,a),at(i+1,s,a),at(i+1,s,b),at(i,s,b),color);
      }
      panel(at(i,-1,1),at(i+1,-1,1),at(i+1,1,1),at(i,1,1),deck);
    }
    for(const j of [0,stations.length-1])
      panel(at(j,-1,0),at(j,1,0),at(j,1,1),at(j,-1,1),c);
  }
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.155,side:T.DoubleSide});
  function fleet(name,l,b){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(idx);g.computeVertexNormals();pos=[];rgb=[];idx=[];
    return {name,g,l,b,boats:[]};
  }
  // White and blue twin-hull passenger ferries.
  for(const s of [-1,1])hull(36,3.08,2.09,blue,3.67*s);
  box(0,1.72,.73,10.33,.91,31.7,white);
  box(0,2.105,.82,10.56,.31,31.92,blue);
  box(0,2.38,.61,9.97,.48,30.81,teal);
  box(0,3.76,1.05,9.412,2.74,25.95,white);
  box(0,4.045,.973,9.47,1.53,26.19,glass);
  box(0,5.246,1.04,10.193,.323,27.921,white);
  box(0,5.43,1.657,9.59,.102,26.37,0xb3c0ba);
  for(const s of [-1,1]) {
    for(let i=-5;i<6;i++)box(4.759*s,4.035,1.089+i*2.18,.116,1.593,.117,white,-.198);
    box(4.882*s,6.251,4.165,.087,.094,20.77,white);
    box(4.882*s,5.801,4.165,.071,.067,20.77,metal);
    for(let j=0;j<9;j++)box(s*4.882,5.81,-6.11+j*2.57,.063,.913,.069,white);
    for(let j=0;j<7;j++) {
      box(2.76*s,5.764,.27+j*1.681,2.599,.429,.729,blue);
      box(2.76*s,6.089,.632+j*1.681,2.59,.74,.094,0x508da9);
    }
    box(s*3.845,6.373,12.402,1.142,2.114,2.789,white,-.142);
    box(s*3.845,7.082,12.242,1.165,.61,2.827,blue,-.142);
    box(s*3.845,7.589,12.203,1.093,.302,2.36,dark);
    for(let j=0;j<3;j++)pole([s*4.299,5.974,-5.24+1.88*j],[s*4.299,5.974,-4.05+1.88*j],.394,white);
  }
  box(0,6.751,-7.78,7.554,2.735,7.112,white);
  box(0,7.145,-7.898,7.768,1.249,7.378,glass);
  box(0,8.181,-7.95,8.325,.322,7.968,white);
  for(let j=-2;j<3;j++)box(j*1.458,7.076,-11.646,.099,1.356,.129,white);
  for(const s of [-1,1])pole([s*2.51,8.21,-6.42],[s*2.51,8.813,-6.42],.64,white,.519,10);
  pole([0,8.212,-8.14],[0,11.753,-8.14],.153,white,.069);
  box(0,10.17,-8.14,4.192,.219,.18,white);
  box(.01,11.46,-8.11,1.852,.243,.629,white);
  const cat=fleet('East River ferries',36,10.5);
  // The larger orange, double-ended boats stay in the lower harbor.
  hull(68,16.72,3.1,0x1d3240,0,true);
  for(let j=0;j<3;j++) {
    const y=3.121+j*3.34,l=54-j*4.03,w=15.48-j*.81;
    box(0,y+1.483,0,w,3.052,l,orange);
    box(0,y+1.893,0,w+.036,1.49,l+.051,glass);
    box(0,y+3.109,0,w+.778,.41,l+1.262,orange);
    for(const s of [-1,1])for(let k=-9;k<=9;k++)
      box((.5*w+.021)*s,y+1.849,k*l/20,.201,1.68,.259,orange);
  }
  box(0,13.258,0,13.549,.31,46.083,white);
  for(const s of [-1,1]) {
    box(0,14.52,s*18.621,8.362,3.031,6.167,orange);
    box(0,15.135,s*18.621,8.458,1.38,6.294,glass);
    box(0,16.229,s*18.621,9.316,.314,7.084,white);
    pole([0,16.21,s*18.63],[0,20.742,s*18.63],.16,metal);
    box(0,19.991,s*18.63,3.1,.28,.23,white);
    for(const d of [-1,1]){
      pole([s*4.641,13.374,6.493*d],[s*4.641,17.821,6.493*d],1.326,orange,1.219,10);
      pole([s*4.641,17.821,6.493*d],[s*4.641,18.841,6.493*d],1.219,dark,1.175,10);
    }
  }
  // Open observation decks at either end of the double-ended ferry.
  for(const s of [-1,1]){
    box(0,13.28,24.6*s,13.4,.27,4.6,deck);
    for(const side of [-1,1]){
      box(side*6.45,11.63,25.5*s,.23,3.22,.24,orange);
      for(let j=0;j<=4;j++)box(side*6.53,13.97,(22.4+j*1.1)*s,.08,1.15,.08,white);
      for(const y of [13.87,14.48])box(side*6.53,y,s*24.6,.1,.1,4.65,white);
      for(let j=0;j<3;j++){
       const x=side*(3.2+j*1.14),z=(23.6+j*.75)*s;
       for(const k of [-1,1])box(x+.115*k,13.85,z,.155,.87,.19,blue);
       box(x,14.54,z,.49,.65,.34,[0x185779,0xbd4834,0xeeae41][j]);
       box(x,15.03,z,.3,.34,.3,j===1?0x855b40:0xdca273);
       box(x,15.21,z,.33,.12,.34,dark);
      }
    }
    for(let j=-6;j<=6;j++)box(j*1.08,13.97,26.8*s,.075,1.15,.075,white);
    for(const y of [13.85,14.49])box(0,y,26.8*s,13.35,.095,.095,white);
  }
  for(const end of [-1,1]){
    box(0,3.12,30.5*end,6.6,.18,7,deck);
    for(const side of [-1,1]){
      box(3.25*side,3.72,30.5*end,.1,1,7,white);
      box(3.25*side,4.25,30.5*end,.14,.12,7,blue);
    }
    box(0,4.31,27.09*end,4,2.35,.16,dark);
  }
  const staten=fleet('Staten Island Ferry',68,16.7);
  const hudson={...staten,name:'Hudson commuter ferries',boats:[],g:staten.g.clone()};
  const colors=hudson.g.attributes.color,paint=new T.Color(0x137aa2),base=new T.Color(orange);
  for(let i=0;i<colors.count;i++)if(Math.abs(colors.getX(i)-base.r)<.001&&Math.abs(colors.getY(i)-base.g)<.001)
    colors.setXYZ(i,paint.r,paint.g,paint.b);
  const commuters=ferryPassengers(group);
  const uniform=['Ferry terminal','','SECURITY',0x355471,0x202e3d,0xe9c477,'officer'];
  const guards=ferryStops.map(stop=>{
    const guard=createWalker(0,0,false,uniform);
    guard.name='Ferry security';
    group.add(guard);
    return guard;
  });
  // Small sloops. The sails curve out from the line of the mast and boom.
  hull(14.8,4.07,1.291,white,0,true);
  box(0,1.558,.671,3.083,.618,6.179,white);
  box(0,1.702,.641,3.119,.276,6.263,blue);
  box(0,1.951,.721,3.111,.221,6.382,white);
  pole([0,1.21,-1.287],[0,20.713,-1.287],.111,metal,.054);
  pole([0,3.3,-1.287],[2.051,3.03,5.667],.081,metal);
  pole([0,18.333,-1.287],[0,1.298,-7.18],.025,metal);
  pole([0,20.57,-1.287],[.061,1.221,7.169],.022,metal);
  for(const main of [true,false]) {
    const sail=(u,v)=>{
      const w=1-v;
      if(main)return [w*(2.054*u+1.26*Math.sin(pi*u)),3.339+16.966*v-.291*u*w,-1.301+w*6.916*u];
      return [w*(.27+1.383*Math.sin(pi*u)+.614*u),1.856+16.343*v+.974*u*w,-1.312+w*(-5.746+8.23*u)];
    };
    for(let i=0;i<9;i++)for(let j=0;j<12;j++)
      panel(sail(i/9,j/12),sail((i+1)/9,j/12),sail((i+1)/9,(j+1)/12),sail(i/9,(j+1)/12),
        main&&j===9?teal:main&&j===8?blue:j%3===0?0xf4f1e3:0xfffff9);
  }
  const sail=fleet('Sailing club',14.8,4.07);
  hull(16,4.863,1.435,blue);
  box(0,1.781,.581,3.901,1.067,8.422,white);
  box(0,2.624,.15,3.718,1.123,6.221,glass);
  box(0,3.255,.193,4.042,.268,6.887,white);
  box(0,3.487,.32,2.653,.265,3.66,0x96afb8);
  for(const s of [-1,1]){
    box(s*1.778,2.687,-2.795,.149,1.187,.314,white,.27);
    pole([s*1.409,3.348,2.458],[s*1.416,5.409,2.658],.063,white);
    box(s*1.076,1.68,5.812,1.113,.395,1.857,deck);
  }
  const yacht=fleet('Cabin cruisers',16,4.86);
  const ships=[cat,staten,hudson,sail,yacht],moving=[];
  function lane(pts) {
    const path=new T.CatmullRomCurve3(pts.map(p=>new V(p[0],0,p[1])),true);
    path.arcLengthDivisions=850;
    const length=path.getLength(), n=Math.ceil(length/7),samples=path.getSpacedPoints(n);
    return function(distance,out) {
      const t=distance/length, a=(t-Math.floor(t))*n, i=Math.floor(a);
      const p=samples[i],q=samples[i+1],r=samples[(i+n-1)%n],s=samples[(i+2)%n];
      const u=a-i;out.x=p.x+(q.x-p.x)*u;out.z=p.z+(q.z-p.z)*u;
      const x=(q.x-r.x)*(1-u)+(s.x-p.x)*u,z=(q.z-r.z)*(1-u)+(s.z-p.z)*u;
      const m=1/Math.hypot(x,z);out.dx=x*m;out.dz=z*m;
    };
  }
  function cruise(f,path,offset,speed,scale=1) {
    const b={path,offset,speed,scale,length:f.l*scale,beam:f.b*scale,phase:moving.length*3.189};
    f.boats.push(b);moving.push(b);
  }
  function moor(f,x,z,heading,scale=1){f.boats.push({x,z,heading,scale,phase:x*.23+z*.27})}
  const east=lane([[732,1799],[950,1580],[1054,1387],[1066,757],[1086,-725],
    [1089,-2890],[1174,-3178],[1250,-2791],[1237,-351],[1221,998],[1222,1690],[1193,2531],[896,2753],[633,2348],[607,2004]]);
  const west=lane([[-1371,1472],[-1302,48],[-1306,-2587],[-1460,-2980],[-1537,-2542],[-1510,2084],[-1416,2976],[-1226,3019],[-1251,2305]]);

  const eastClub=lane([[1008,1641],[1139,1264],[1149,348],[1166,-545],[1313,-848],[1373,-459],[1383,237],[1437,899],[1423,1281],[1417,1978],[1376,2636],[957,2868],[719,2440],[742,2002]]);
  const westClub=lane([[-1185,1304],[-1205,-1031],[-1301,-2171],[-1570,-2241],[-1572,-1371],[-1573,2204],[-1406,2660],[-1193,2201]]);
  cruise(cat,east,0,9.95,1.09);cruise(cat,east,2980,10.15,.93);cruise(cat,east,6774,10.05);
  cruise(cat,east,9810,9.98,.91);cruise(yacht,east,1240,10.02,1.023);
  cruise(cat,west,59,10.1);cruise(cat,west,5875,10.12,.947);cruise(yacht,west,9181,10.13);
  for(const stop of ferryStops){
    const b={scale:1,length:68,beam:16.7,speed:24,phase:stop.i*PI,stop};
    (stop.hudson?hudson:staten).boats.push(b);moving.push(b);
  }
  for(const [start,scale] of [[0,1.2],[751,.91],[2478,1.06],[4126,1.01],[5550,.84],[6662,1.13]])
    cruise(sail,eastClub,start,2.724,scale);
  for(const [start,scale] of [[313,.86],[2122,1.199],[6788,.957],[7981,1.051],[9109,.983]])
    cruise(sail,westClub,start,2.813,scale);
  moor(yacht,863,1888,-2.33,1.07);moor(yacht,938,1923,-2.08,.72);
  moor(yacht,986,857,.417,.83);moor(yacht,984,808,.322,.713);
  moor(sail,-1211,1822,.4,1.06);moor(yacht,-1325,1698,.613,1.166);
  moor(yacht,-1238,-92,.21,.84);moor(yacht,-1218,-127,.33,1.01);
  for(const f of ships) {
    const mesh=new T.InstancedMesh(f.g,material,f.boats.length);mesh.name=f.name;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;group.add(mesh);f.mesh=mesh;
  }
  // Ripple fans are a single dynamic mesh, with the prop wash drawn into the same pass.
  const steps=20,wCount=(steps+1)*2*moving.length,wPos=new T.BufferAttribute(new Float32Array(wCount*3),3);
  const wake=new T.BufferGeometry(),wParam=[],indices=[];
  for(let k=0;k<moving.length;k++){
    const b=moving[k],start=k*(steps+1)*2;
    b.reach=b.length*(b.speed<4?3.67:5.945);
    for(let j=0;j<=steps;j++){
      const a=start+j*2,t=j/steps,spread=b.beam*.86+t*b.reach*.318;
      for(const s of [-1,1])wParam.push(s*spread,t,b.beam,b.speed<4?.42:1);
      if(j<steps)indices.push(a,a+1,a+2,a+1,a+3,a+2);
    }
  }
  wake.setIndex(indices);wake.setAttribute('position',wPos.setUsage(T.DynamicDrawUsage));
  wake.setAttribute('shape',new T.Float32BufferAttribute(wParam,4));
  const bits=new Uint8Array(128*128);let seed=89;
  for(let i=0;i<bits.length;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;bits[i]=seed>>>24}
  const tex=new T.DataTexture(bits,128,128,T.RedFormat);tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true;
  const mat=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    uniforms:{elapsed:{value:0},grain:{value:tex}},
    vertexShader:`attribute vec4 shape;varying vec4 info;varying vec3 waterPos;
      void main(){info=shape;waterPos=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec4 info; varying vec3 waterPos;uniform sampler2D grain;uniform float elapsed;
      float g(vec2 p){return texture2D(grain,p/128.).r;}
      void main(){
        if(cameraPosition.y < -3.)discard;
        float x=abs(info.x),t=info.y,b=info.z;
        vec2 p=waterPos.xz;
        float n=g(p*.74+elapsed*.33)*.6+g(p*1.76-elapsed*.45)*.4;
        float chop=.52+n*.67+.48*g(p*3.52);
        float d=x/b+(n-.5)*(.18+t*.54);
        float ridge=.115+min(t*5.9,.407)+t*3.56;
        float e=(d-ridge)/(.058+.168*t);
        float crest=exp(-e*e)*.791+exp(-pow(abs(e+2.439),2.))*.347;
        float ripple=(.61+.3*sin(46.*d-224.*t+.9*n))*exp(-abs(e)*.362)*.39;
        float wash=exp(-d*d/(.235+t*.32))*smoothstep(.078,.168,t)*(.22+.64*n);
        float foam=(crest+ripple+wash)*chop*(1.-t)*(1.-t)*smoothstep(.0,.04,t);
        foam*=1.-smoothstep(900.,3280.,distance(cameraPosition,waterPos));
        gl_FragColor=vec4(.846,.965,.964,clamp(foam*info.w,0.,.831));
      }`
  });
  mat.forceSinglePass=true;
  const ripples=new T.Mesh(wake,mat);ripples.frustumCulled=false;ripples.renderOrder=7;group.add(ripples);
  const dummy=new T.Object3D(),p={},q={};
  function update(time,viewer,dt=0) {
    commuters.begin();
    for(const stop of ferryStops){
      const state=ferry.guardAt(stop),guard=guards[stop.i];
      guard.position.set(state.x,.21,state.z);
      guard.rotation.y=state.yaw;
      if(viewer&&Math.hypot(viewer.x-state.x,viewer.z-state.z)<180)guard.userData.update(time,dt,state.speed);
    }
    mat.uniforms.elapsed.value=time;
    for(const f of ships) {
      let i=0;
      for(const b of f.boats) {
        let heading=b.heading,x=b.x,z=b.z;
        if(b.stop){
          const pose=ferry.pose(b.stop.i,time);
          b.pose=pose;x=pose.x;z=pose.z;heading=pose.heading;
        }else if(b.path) {
          b.distance=b.offset+time*b.speed;b.path(b.distance,p);
          x=p.x;z=p.z;heading=Math.atan2(-p.dx,-p.dz);
        } else heading+=.058*Math.sin(time*.243+b.phase);
        if(b.stop||f===cat){
          b.centerX=x;b.centerZ=z;b.angle=heading;
          if(time<(b.stop||b).returnAt)continue;
        }
        dummy.position.set(x,sea+.079*Math.sin(time*1.319+b.phase),z);
        dummy.rotation.set(.006*Math.sin(.933*time+b.phase),heading,.013*Math.sin(1.121*time+b.phase),'YXZ');
        dummy.scale.setScalar(b.scale);dummy.updateMatrix();f.mesh.setMatrixAt(i++,dummy.matrix);
        if(b.stop&&viewer&&Math.hypot(viewer.x-x,viewer.z-z)<450)commuters.draw(b.pose,dummy.matrix,time);
      }
      f.mesh.count=i;f.mesh.instanceMatrix.needsUpdate=true;
    }
    commuters.end();
    let i=0;
    for(const b of moving)for(let j=0;j<=steps;j++){
      if(time<(b.stop||b).returnAt){wPos.setXYZ(i++,0,-50,0);wPos.setXYZ(i++,0,-50,0);continue}
      const t=j/steps,w=b.beam*.86+t*b.reach*.318;
      if(b.stop){
        const {x,z,heading,speed}=b.pose;
        q.dx=b.stop.dir*Math.sin(heading);q.dz=b.stop.dir*Math.cos(heading);
        const behind=28+t*b.reach*Math.min(1,speed/38);
        q.x=x-q.dx*behind;q.z=z-q.dz*behind;
        if(speed<2){wPos.setXYZ(i++,x,-6,z);wPos.setXYZ(i++,x,-6,z);continue}
      }else b.path(b.distance+b.length*.486-t*b.reach,q);
      wPos.setXYZ(i++,q.x+q.dz*w,sea+.06,q.z-q.dx*w);
      wPos.setXYZ(i++,q.x-q.dz*w,sea+.06,q.z+q.dx*w);
    }
    wPos.needsUpdate=true;
  }
  const ferries=[...cat.boats,...staten.boats,...hudson.boats];
  update.missileHit=(v,t,apply)=>{
    if(v.y<sea||v.y>15)return false;
    for(const b of ferries){
      const target=b.stop||b,x=v.x-b.centerX,z=v.z-b.centerZ;
      if(t<target.returnAt||Math.abs(x)>36||Math.abs(z)>36)continue;
      const c=Math.cos(b.angle),s=Math.sin(b.angle);
      const across=Math.abs(x*c-z*s),along=Math.abs(x*s+z*c);
      if(across>b.beam*.5||along>b.length*.5)continue;
      if(v.y>(b.stop?(along>27?.6:along>23?11:14):6))continue;
      if(apply)target.returnAt=t+30;
      return true;
    }
    return false;
  };
  update(0);return update;
}
