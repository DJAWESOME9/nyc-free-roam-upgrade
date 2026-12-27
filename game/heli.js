// Civilian turbine helicopter. The origin is the middle of the landing skids.
function createHelicopter(police=false) {
  const T=THREE, V=T.Vector3, pi=Math.PI, tau=2*pi, lerp=(a,b,t)=>a+(b-a)*t;
  const root=new T.Group(), rotor=new T.Group(), tailRotor=new T.Group();
  root.name='N82NY · Hudson Aviation';
  root.add(rotor,tailRotor);
  rotor.position.set(0,3.58,0);
  tailRotor.position.set(.284,2.38,7.18);
  const yellow=police?0xf2f6ff:0xffb30b, honey=police?0x1456aa:0xe78a04, navy=0x19242c, black=0x10181f,
        white=0xfff4d9, silver=0x98a3ac, grey=0x495461;
  const standard=(roughness,metalness,envMapIntensity)=>new T.MeshStandardMaterial({
    vertexColors:true,roughness,metalness,envMapIntensity,side:T.DoubleSide});
  const paint=standard(.3,.17,.78), primary=standard(.3,.17,.78), metal=standard(.29,.73,1), rubber=standard(.72,.08,.45),
        glass=standard(.11,.48,1.5);
  primary.color.setHex(yellow);
  glass.emissive.setHex(0x04101b);
  const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  const batches=new Map();
  // Batch rigid parts by finish so vents, rivets, struts and other trim stay cheap.
  function add(parent,g,c,m=paint,pos,quat,scale) {
    if(m===paint&&c===yellow){m=primary;c=0xffffff}
    if (pos) g.applyMatrix4(new T.Matrix4().compose(pos,quat||new T.Quaternion(),scale||new V(1,1,1)));
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!batches.has(parent)) batches.set(parent,new Map());
    let buckets=batches.get(parent);
    if (!buckets.has(m)) buckets.set(m,{p:[],n:[],i:[],c:[],u:[]});
    const b=buckets.get(m), start=b.p.length/3, rgb=new T.Color(c);
    const {position:p,normal:n,uv:u}=g.attributes;
    b.p.push(...p.array); b.n.push(...n.array);
    for(let i=0;i<p.count;i++) {
      b.c.push(rgb.r,rgb.g,rgb.b);
      if(u) b.u.push(u.getX(i),u.getY(i)); else b.u.push(0,0);
    }
    if(g.index) for(const i of g.index.array)b.i.push(i+start);
    else for(let i=0;i<p.count;i++) b.i.push(i+start);
    g.dispose();
  }
  function finish() {
    for(const [parent,buckets] of batches) for(const [m,b] of buckets) {
      const geo=new T.BufferGeometry();
      for(const [key,data,size] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.u,2]])
        geo.setAttribute(key,new T.Float32BufferAttribute(data,size));
      geo.setIndex(b.i);
      geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,m);
      mesh.castShadow=parent===root&&m!==lit&&!m.transparent;
      mesh.receiveShadow=parent===root;
      if(m.transparent)mesh.renderOrder=6;
      parent.add(mesh);
    }
  }
  const vec=a=>new V(...a);
  function ball(p,s,c,m=paint,parent=root,segments=16) {
    add(parent,new T.SphereGeometry(1,segments,Math.max(6,segments/2)),c,m,vec(p),null,vec(s));
  }
  function box(p,s,c,m=paint,r=[0,0,0],parent=root) {
    add(parent,new T.BoxGeometry(...s),c,m,vec(p),new T.Quaternion().setFromEuler(new T.Euler(...r)));
  }
  function tube(a,b,r,c,m=metal,rb=r,parent=root,segs=10,open=false) {
    const p=vec(a),q=vec(b),v=q.clone().sub(p);
    if(v.lengthSq()<1e-8)return;
    const g=new T.CylinderGeometry(rb,r,v.length(),segs,1,open);
    add(parent,g,c,m,p.lerp(q,.5),new T.Quaternion().setFromUnitVectors(new V(0,1,0),v.normalize()));
  }
  function curve(points,r,c,m=metal,parent=root,n=14) {
    add(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(vec)),n,r,7,false),c,m);
  }
  function patch(map,nu,nv,c,m=paint,flip=false,parent=root) {
    let p=[],uv=[],index=[];
    for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++) {
      const u=i/nu,v=j/nv;
      p.push(...map(u,v)); uv.push(u,v);
      if(i===nu||j===nv)continue;
      const a=j*(nu+1)+i,b=a+1,d=a+nu+1,e=d+1;
      if(!flip)index.push(a,b,d,b,e,d);else index.push(a,d,b,b,d,e);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
    add(parent,g,c,m);
  }
  // The transverse profiles describe half-width, keel, crown and section roundness.
  function section(stations,z){
    let i=0;
    while(i<stations.length-2&&stations[i+1][0]<z)i++;
    const a=stations[Math.max(0,i-1)],b=stations[i],c=stations[i+1],d=stations[Math.min(stations.length-1,i+2)];
    const span=c[0]-b[0], t=Math.max(0,Math.min(1,(z-b[0])/span)),s=1-t;
    return b.slice(1).map((v,k)=>{
      k++;
      const m0=span*(c[k]-a[k])/(c[0]-a[0]),m1=span*(d[k]-b[k])/(d[0]-b[0]);
      return s*s*((1+2*t)*v+t*m0)+t*t*((1+2*s)*c[k]-s*m1);
    });
  }
  const body=[
    [-3.39,.015,1.28,1.34,1],[-3.31,.39,1.09,1.57,1],[-3.05,.729,.91,1.938,.94],
    [-2.7,.926,.772,2.282,.90],[-2.23,1.076,.682,2.562,.85],
    [-1.48,1.17,.629,2.728,.766],[-.52,1.222,.605,2.795,.743],
    [.45,1.22,.615,2.773,.742],[1.09,1.169,.671,2.708,.79],
    [1.62,1.041,.763,2.641,.82],[2.05,.88,.929,2.536,.936],
    [2.54,.621,1.222,2.391,.97],[2.925,.426,1.532,2.244,.99],
    [3.4,.27,1.76,2.176,1],[3.61,.03,1.973,2.02,1]
  ];
  const nacelle=[
    [-1.37,.05,2.59,2.65,1],[-1.12,.454,2.545,2.8,.9],[-.66,.675,2.542,2.958,.857],
    [-.13,.72,2.56,3.021,.79],[.44,.802,2.508,3.119,.78],
    [1.2,.841,2.417,3.117,.78],[1.88,.735,2.281,2.973,.848],
    [2.36,.539,2.211,2.746,.925],[2.75,.323,2.064,2.469,1],
    [3,.026,2.084,2.164,1]
  ];
  const boom=[
    [2.01,.505,1.41,2.36,1],[2.6,.472,1.497,2.37,1],[3.4,.364,1.663,2.386,1],
    [4.35,.308,1.795,2.402,1],[5.9,.223,1.976,2.428,1],
    [7.15,.162,2.106,2.439,1],[7.48,.088,2.184,2.382,1],[7.54,.012,2.281,2.304,1]
  ];
  function point(st,z,a,side=1,offset=0) {
    const [w,bt,tp,e]=section(st,z),pow=x=>Math.sign(x)*Math.pow(Math.abs(x),e);
    return [side*(w+offset)*pow(Math.cos(a)),(bt+tp)*.5+((tp-bt)*.5+offset)*pow(Math.sin(a)),z];
  }
  for(const [st,sz,sa] of [[body,64,48],[nacelle,30,28],[boom,26,28]])
    patch((u,v)=>point(st,lerp(st[0][0],st[st.length-1][0],v),tau*u-pi*.5),sa,sz,yellow);
  function band(st,start,end,bottom,top,offset,c,m=paint,slices=36,rows=3) {
    for(const side of [-1,1]) patch((u,v)=>{
      const z=lerp(start,end,u); return point(st,z,lerp(bottom(z),top(z),v),side,offset);
    },slices,rows,c,m,side>0);
  }
  const sweep=z=>-.44+.36*Math.pow(Math.max(0,z+.7)/3.9,2)+.035*Math.sin(z);
  band(body,-3.36,3.17,()=>-pi*.5,z=>sweep(z)-.24,.011,navy,paint,50,12);
  band(body,-3.354,3.168,z=>sweep(z)-.195,z=>sweep(z)-.167,.018,white);
  band(body,-3.33,3.17,z=>sweep(z)-.118,z=>sweep(z)+.021,.018,navy);
  band(boom,2.48,7.361,()=>-pi*.5,()=>-.72,.009,navy,paint,28,7);
  band(boom,2.67,7.358,()=>-.628,()=>-.532,.012,white);
  // Rounded corners on panels are calculated in surface coordinates to sit flush on the hull.
  function panel(map,radiusU,radiusV,edge,depth,color,finish,side,nu=20,nv=12) {
    patch((u,v)=>{
      const x=Math.max(0,Math.abs(u-.5)-(.5-radiusU))/radiusU;
      const y=Math.max(0,Math.abs(v-.5)-(.5-radiusV))/radiusV;
      const l=Math.sqrt(x*x+y*y);
      if(l>1){u-=Math.sign(u-.5)*x*(1-1/l)*radiusU;v-=Math.sign(v-.5)*y*(1-1/l)*radiusV}
      return map(lerp(edge,1-edge,u),lerp(edge,1-edge,v),depth);
    },nu,nv,color,finish,side>0);
  }
  function windowPane(map,side,ru=.095,rv=.134,nu=18,nv=12) {
    panel(map,ru,rv,0,.023,black,rubber,side,nu,nv);
    panel(map,ru,rv,.029,.034,0x1e3547,glass,side,nu,nv);
  }
  for(const s of [-1,1]) {
    windowPane((u,v,d)=>point(body,lerp(-3.318,-1.704,v)+(.471-.534*v)*u*u,
      lerp(pi*.5-.022,-.141+.805*v,u),s,d),s,.065,.08,28,20);
    windowPane((u,v,d)=>point(body,lerp(-2.747+1.074*v,-.504-.051*v,u),
      lerp(-.224+.093*u,.679+.063*u,v),s,d),s,.077,.126);
    windowPane((u,v,d)=>point(body,lerp(-.402-.05*v,.804+.235*v,u),
      lerp(-.13+.036*u,.741-.031*u,v),s,d),s);
    windowPane((u,v,d)=>point(body,lerp(.914+.229*v,1.583-.016*v,u),
      lerp(-.076+.097*u,.694-.079*u,v),s,d),s,.157,.12,12,10);
    // Cabin doors, rain rails and recessed latches.
    for(const z of [-.451,.865]) {
      const points=[];
      for(let i=0;i<=12;i++) {
        const a=lerp(-.686,.805,i/12);
        points.push(point(body,z+(z<0?-.07:.278)*Math.max(0,a),a,s,.018));
      }
      curve(points,.0095,grey,rubber);
    }
    for(const [a,z1,z2] of [[.805,-1.694,1.153],[-.704,-1.948,.864]])
      curve(Array.from({length:10},(_,j)=>point(body,lerp(z1,z2,j/9),a,s,.028)),.011,grey,rubber);
    curve([point(body,-2.633,-.258,s,.016),point(body,-2.378,-.582,s,.016),point(body,-1.948,-.704,s,.016)],.01,grey,rubber);
    for(const z of [-.725,.627]) {
      const p=point(body,z,-.231,s,.028);
      ball(p,[.025,.049,.14],black,rubber);
      tube([p[0]+s*.022,p[1]+.006,z-.09],[p[0]+s*.022,p[1]+.006,z+.081],.017,silver);
    }
    // Ram air intakes and louvres on both sides of the engine fairing.
    const intake=(u,v,d)=>point(nacelle,lerp(.305,1.509,u)+.137*v,lerp(-.141,.672,v),s,d);
    panel(intake,.082,.16,0,.021,black,rubber,s);
    for(let j=0;j<10;j++) {
      const u=.068+.095*j;
      curve([intake(u,.042,.034),intake(u,.51,.034),intake(u,.962,.034)],.012,grey,metal,root,5);
    }
    for(let j=0;j<6;j++){
      const z=1.763+j*.074;
      curve([point(body,z,.018,s,.019),point(body,z+.049,.203,s,.019),point(body,z+.083,.451,s,.019)],.018,navy,rubber,root,5);
    }
    // Exhausts with flared metal lips, dark inner liners and smaller recessed cores.
    const a=[s*.47,2.733,1.793],b=[s*.512,2.803,2.484];
    tube(a,b,.242,grey,metal,.192,root,24,true);
    tube([s*.497,2.78,2.298],b,.199,silver,metal,.195,root,24,true);
    tube([s*.502,2.78,2.289],[s*.512,2.803,2.486],.142,0x10141a,rubber,.166,root,24,true);
    tube([s*.486,2.77,2.24],[s*.499,2.783,2.301],.151,0x080d0f,rubber,.151,root,20);
    const ring=new T.TorusGeometry(.179,.016,6,24);
    add(root,ring,0x7d8a96,metal,vec(b),new T.Quaternion().setFromUnitVectors(new V(0,0,1),vec(b).sub(vec(a)).normalize()));
  }
  // Composite skids and curved struts.
  for(const s of [-1,1]) {
    curve([[1.246*s,.376,-2.709],[1.267*s,.151,-2.372],[1.267*s,.076,-1.845],
      [1.267*s,.072,-.02],[1.267*s,.075,1.602],[1.26*s,.091,2.106]],.072,navy,metal,root,32);
    for(const z of [-1.536,1.173]){
      curve([[s*.51,.793,z],[s*.865,.672,z],[s*1.14,.448,z+.044],[s*1.268,.124,z+.115]],.063,grey,metal,root,12);
      tube([1.267*s,.098,z-.039],[1.267*s,.098,z+.237],.083,black,rubber);
    }
    tube([1.29*s,.383,-1.64],[1.29*s,.383,1.305],.03,grey);
    for(const z of [-1.47,1.257])tube([1.13*s,.39,z],[1.3*s,.39,z],.029,grey);
    tube([s*1.265,.079,1.79],[s*1.263,.083,1.935],.074,yellow,paint);
    ball([s*1.245,.369,-2.701],[.072,.075,.078],black,rubber);
  }
  ball([0,.856,-2.364],[.321,.224,.411],black,rubber);
  ball([0,.847,-2.657],[.191,.127,.151],0xffefc7,lit);
  tube([.09,.623,.94],[.096,.227,1.15],.032,black,rubber,.011);
  tube([.01,2.475,2.736],[.01,2.876,3.127],.027,black,rubber,.01);
  // Tapered tail, upper vertical fin and ventral strake.
  function fin(poly,half,c,m=paint) {
    const shape=new T.Shape(poly.map(([z,y])=>new T.Vector2(-z,y)));
    const g=new T.ExtrudeGeometry(shape,{depth:half*2,bevelEnabled:false,curveSegments:1});
    g.translate(0,0,-half);g.rotateY(pi*.5);add(root,g,c,m);
  }
  fin([[6.455,2.272],[6.926,2.803],[7.411,3.79],[7.905,3.851],[7.518,2.272],
       [7.433,2.098],[7.313,1.209],[7.024,1.215],[6.879,1.908],[6.44,2.189]],.064,yellow);
  fin([[7.139,3.213],[7.35,3.663],[7.868,3.728],[7.762,3.281]],.067,navy);
  fin([[7.098,3.142],[7.124,3.183],[7.751,3.249],[7.742,3.205]],.07,white);
  fin([[6.984,1.437],[7.347,1.442],[7.313,1.209],[7.024,1.215]],.069,navy);
  tube([0,1.235,7.187],[0,.852,7.431],.025,grey);
  tube([0,.852,7.431],[0,.874,7.609],.025,grey);
  tube([0,3.8,7.623],[0,3.874,7.623],.076,black);
  ball([0,3.903,7.623],[.068,.062,.067],0xff271d,lit);
  for(const s of [-1,1]){
    // Horizontal stabilizer, with a swept leading edge and contrasting tips.
    const wing=(u,v,top)=>{
      const x=.028+1.457*u,t=.058*(1-.45*u);
      return [x*s,2.104+.083*u+(top?1:-1)*t*Math.sqrt(Math.max(0,1-(v*2-1)**2)),
        5.172+.375*u+(.749-.247*u)*v];
    };
    for(const top of [true,false]) {
      patch((u,v)=>wing(u,v,top),4,12,yellow,paint,top===(s>0));
      patch((u,v)=>wing(.85+.15*u,v,top),3,12,navy,paint,top===(s>0));
    }
    ball([s*1.479,2.185,5.8],[.054,.047,.238],navy);
    ball([s*1.503,2.2,5.776],[.044,.036,.068],s>0?0x29ff97:0xff3f23,lit);
    tube([s*.106,2.349,3.177],[s*.078,2.454,6.739],.018,grey);
  }
  // Airframe registration and aviation livery printed directly on the boom.
  function decal(draw,w=1024,h=192) {
    const canvas=document.createElement('canvas'); canvas.width=w;canvas.height=h;
    draw(canvas.getContext('2d'),w,h);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const m=new T.MeshStandardMaterial({map,transparent:true,alphaTest:.08,depthWrite:false,
      side:T.DoubleSide,vertexColors:true,roughness:.44,metalness:.1});
    m.forceSinglePass=true;
    return m;
  }
  const registration=decal((ctx,w,h)=>{
    ctx.fillStyle='#14212b';ctx.textBaseline='middle';ctx.textAlign='center';
    ctx.font='italic 1000 176px Arial, Helvetica, sans-serif';
    ctx.translate(w*.5,h*.535);ctx.scale(1.52,1);ctx.fillText(police?'POLICE':'N82NY',0,0,656);
  });
  const stripes=decal((ctx,w,h)=>{
    ctx.fillStyle='#1b2530';
    for(let i=0;i<3;i++){
      ctx.beginPath();ctx.moveTo(25+85*i,0);ctx.lineTo(79+85*i,0);
      ctx.lineTo(56+85*i,h);ctx.lineTo(2+85*i,h);ctx.closePath();ctx.fill();
    }
  },260,140);
  for(const s of [-1,1]) {
    patch((u,v)=>point(boom,lerp(3.22,5.176,s>0?1-u:u),lerp(-.367,.839,v),s,.022),20,8,0xffffff,registration);
    patch((u,v)=>point(boom,lerp(5.94,6.517,s>0?1-u:u),lerp(-.47,.979,v),s,.022),12,10,0xffffff,stripes);
  }
  // Transmission, swashplate, blade grips and pitch links.
  tube([0,2.897,0],[0,3.151,0],.427,navy,metal,.243,root,24);
  tube([0,3.15,0],[0,3.556,0],.091,silver,metal,.091,root,18);
  tube([0,3.287,0],[0,3.366,0],.284,grey,metal,.262,root,20);
  tube([0,3.367,0],[0,3.397,0],.261,silver,metal,.237,root,20);
  tube([0,3.465,0],[0,3.587,0],.182,grey,metal,.203,root,18);
  ball([0,3.615,0],[.179,.089,.179],silver,metal);
  for(let i=0;i<4;i++){
    const a=pi*.5*i,dx=Math.cos(a),dz=Math.sin(a),at=(d,y,off=0)=>[d*dx-dz*off,y,d*dz+dx*off];
    tube(at(.106,-.012),at(.736,0),.078,grey,metal,.048,rotor);
    tube(at(.134,-.231,.119),at(.458,0,.134),.016,silver,metal,.016,rotor);
    tube(at(.326,-.004),at(.433,-.004),.094,silver,metal,.094,rotor);
    box(at(.629,0),[.42,.051,.19],black,metal,[0,-a,0],rotor);
  }
  tube([-.167,2.38,7.18],[.31,2.38,7.18],.084,grey,metal,.08);
  ball([.301,2.38,7.18],[.052,.092,.092],silver,metal);
  // Arc-shaped shutter streaks keep the moving blades legible at variable frame rates.
  function disc(parent,r,count,opacity,isTail=false){
    const canvas=document.createElement('canvas'),size=isTail?256:1024;
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d'),radius=size/2-2;
    ctx.translate(size/2,size/2);
    const arc=(rad,width,a0,a1,color,alpha)=>{
      ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=width*radius;
      ctx.beginPath();ctx.arc(0,0,rad*radius,a0,a1);ctx.stroke();
    };
    arc(.561,.86,0,tau,'#17202a',.044);
    for(let i=0;i<count;i++){
      const angle=tau*i/count;
      for(let j=0;j<75;j++) {
        const q=j/75, a=angle+q*.565;
        arc(.536,.818,a,a+.009,'#17202a',.21*(1-q)**2);
        arc(.966,.042,a,a+.009,'#ffb117',.29*(1-q)**2);
        arc(.989,.015,a,a+.009,'#e7e7da',.27*(1-q)**2);
      }
      ctx.save();ctx.rotate(angle);ctx.scale(radius,radius);
      ctx.globalAlpha=opacity;ctx.fillStyle='#10181d';
      ctx.beginPath();ctx.moveTo(.101,-.013);ctx.lineTo(.903,-.014);
      ctx.lineTo(.998,-.001);ctx.lineTo(.998,.024);ctx.lineTo(.102,.016);ctx.closePath();ctx.fill();
      ctx.globalAlpha=opacity+.087;ctx.fillStyle='#ffc332';ctx.fillRect(.938,-.007,.044,.028);
      ctx.restore();
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const material=new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,
      depthWrite:false,toneMapped:false});
    material.forceSinglePass=true;
    const plane=new T.Mesh(new T.PlaneGeometry(r*2,r*2),material);
    if(isTail)plane.rotation.y=pi/2;else plane.rotation.x=-pi/2;
    plane.renderOrder=8;parent.add(plane);
  }
  disc(rotor,6,4,.54);disc(tailRotor,.895,3,.61,true);
  finish();
  root.userData.setPaint=color=>primary.color.setHex(color);
  root.userData.update=function(timeSeconds) {
    rotor.rotation.y=timeSeconds*34.8;
    tailRotor.rotation.x=-timeSeconds*92.4;
  };
  return root;
}
