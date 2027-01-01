// Loose sections share one animation and a bounded debris budget.
function knockdownDebris(scene,ground){
 const fallen=[];
 let time=0;
 function discard({object,dispose}){
  scene.remove(object);
  dispose?.();
 }
 function topple(object,nx,nz,speed,dispose){
  const {x,y,z}=object.position;
  const velocity=Math.min(9,1.2+speed*.13);
  fallen.push({object,x,y,z,nx,nz,velocity,start:time,dispose});
  if(fallen.length>48)discard(fallen.shift());
 }
 function update(t){
  time=t;
  for(let i=fallen.length-1;i>=0;i--){
   const piece=fallen[i],{object,x,y,z,nx,nz,velocity,start}=piece;
   const age=t-start;
   if(age>24){discard(piece);fallen.splice(i,1);continue}
   const travel=velocity*(1-Math.exp(-4*age))/4;
   const X=x-nx*travel,Z=z-nz*travel;
   const drop=ground(X,Z,y)<0?Math.max(0,age-.22)**2*4.9:0;
   const bounce=Math.max(0,age*(1.8-4.9*age));
   object.position.set(X,y+bounce-drop,Z);
   const tilt=Math.min(1,age*4)*Math.PI*.48;
   object.rotation.set(-nz*tilt,0,nx*tilt);
  }
 }
 return {topple,update};
}
function breakableMeshes(scene,mat,ground){
 // City batches store world coordinates. Loose pieces move in local space.
 const material=new T.ShaderMaterial({
  uniforms:mat.uniforms,side:mat.side,fragmentShader:mat.fragmentShader,
  vertexShader:mat.vertexShader.replace('W=position;N=normal;',
   'W=(modelMatrix*vec4(position,1.)).xyz;N=mat3(modelMatrix)*normal;')
 });
 const {topple,update}=knockdownDebris(scene,ground),props=[],tiles=new Map();
 function add(x,base,z,w,d,h,breakSpeed,draw,u=1,v=0){
  base+=upland(x,z);
  const key=Math.floor(x/160)+','+Math.floor(z/160);
  let tile=tiles.get(key);
  if(!tile){tile={batch:new MeshBatch(),mesh:null};tiles.set(key,tile)}
  const batch=tile.batch,vertexStart=batch.v.length,indexStart=batch.i.length;
  draw(batch);
  const vertexEnd=batch.v.length,indexEnd=batch.i.length;
  for(let i=vertexStart;i<vertexEnd;i+=12){
   batch.v[i]+=x;batch.v[i+1]+=base;batch.v[i+2]+=z;
  }
  const ob={x,z,w:w/2,d:d/2,u,v,base,h:base+h,breakSpeed};
  ob.breakApart=(nx,nz,speed)=>{
   const geometry=tile.mesh.geometry;
   const {position,normal,uv,tint,surface}=geometry.attributes;
   const indices=geometry.index,vertexOffset=vertexStart/12;
   const piece=new MeshBatch();
   for(let i=vertexOffset;i<vertexEnd/12;i++){
    piece.v.push(position.getX(i)-x,position.getY(i)-base,position.getZ(i)-z,
     normal.getX(i),normal.getY(i),normal.getZ(i),uv.getX(i),uv.getY(i),
     tint.getX(i),tint.getY(i),tint.getZ(i),surface.getX(i));
   }
   piece.i=Array.from(indices.array.subarray(indexStart,indexEnd),i=>i-vertexOffset);
   // Collapse the old faces without shifting the index ranges of neighboring props.
   indices.array.fill(vertexOffset,indexStart,indexEnd);
   indices.addUpdateRange(indexStart,indexEnd-indexStart);
   indices.needsUpdate=true;
   const mesh=piece.finish(scene,material);
   mesh.position.set(x,base,z);
   ob.broken=true;
   ob.breakApart=null;
   topple(mesh,nx,nz,speed,()=>mesh.geometry.dispose());
  };
  props.push(ob);
  return ob;
 }
 function finish(){
  for(const tile of tiles.values()){
   tile.mesh=tile.batch.finish(scene,mat,true);
   tile.batch=null;
   tile.mesh.geometry.index.setUsage(T.DynamicDrawUsage);
  }
  tiles.clear();
 }
 return {add,props,update,finish};
}

// New York street furniture. Each cluster is assembled once and reused at nearby crossings.
function createStreet(scene, city, nightT, garbageSound) {
  const {intersections,highway,curbClear,hydrantClear,groundMap}=city;
  const T=THREE, halfPi=Math.PI*.5;
  const group=new T.Group(); group.name='Street furniture';scene.add(group);
  const pole=0x697373,shine=0xa2a9a5,base=0x374246,amber=0xf5a524,night=0x1a2124;
  const cube=new T.BoxGeometry(),circle=new T.CircleGeometry(1,12),tubes=new Map();
  const tmp=new T.Object3D(),v=new T.Vector3(),nm=new T.Matrix3(),col=new T.Color(),up=new T.Vector3(0,1,0);
  function batch() {
    const p=[],n=[],c=[],idx=[];
    function push(geom,color) {
      tmp.updateMatrix();nm.getNormalMatrix(tmp.matrix);col.setHex(color);
      const pos=geom.attributes.position,ns=geom.attributes.normal,offset=p.length/3;
      for(let i=0;i<pos.count;i++) {
        v.fromBufferAttribute(pos,i).applyMatrix4(tmp.matrix);p.push(v.x,v.y,v.z);
        v.fromBufferAttribute(ns,i).applyNormalMatrix(nm);n.push(v.x,v.y,v.z);
        c.push(col.r,col.g,col.b);
      }
      for(const j of geom.index.array) idx.push(j+offset);
    }
    function box(x,y,z,w,h,d,color,rot=0){
      tmp.position.set(x,y,z);tmp.rotation.set(0,0,rot);tmp.scale.set(w,h,d);push(cube,color);
    }
    function tube(a,b,r,color,endRadius=r,sides=7,open=true) {
      const key=[sides,endRadius/r,open].join('/');
      if(!tubes.has(key))tubes.set(key,new T.CylinderGeometry(endRadius/r,1,1,sides,1,open));
      v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const l=v.length();
      tmp.position.set((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5);
      tmp.quaternion.setFromUnitVectors(up,v.normalize());tmp.scale.set(r,l,r);
      push(tubes.get(key),color);
    }
    function disc(x,y,z,r,color) {
      tmp.position.set(x,y,z);tmp.rotation.set(0,0,0);tmp.scale.set(r,r,1);push(circle,color);
    }
    function pool(name,max,lit=true) {
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(p,3));geom.setAttribute('normal',new T.Float32BufferAttribute(n,3));
      geom.setAttribute('color',new T.Float32BufferAttribute(c,3));geom.setIndex(idx);
      const mat=lit?new T.MeshLambertMaterial({vertexColors:true}):new T.MeshBasicMaterial({vertexColors:true});
      const m=new T.InstancedMesh(geom,mat,max);
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.name=name;m.count=0;m.frustumCulled=false;m.receiveShadow=lit;group.add(m);
      return m;
    }
    return {box,tube,disc,pool};
  }
  const pavement=realNY?-.08:.19;
  function luminaire(model,x,z,signal) {
    const {box,tube}=model;
    tube([x,pavement,z],[x,.55,z],.23,base,.19,8,false);
    tube([x,.55,z],[x,8.85,z],.138,pole,.088);
    tube([x,8.74,z],[x-.82,9.59,z],.101,pole,.087);
    tube([x-.82,9.59,z],[x-3.4,9.71,z],.087,pole,.065);
    tube([x,8.27,z],[x-1.39,9.59,z],.048,shine,.04);
    box(x-3.71,9.7,z,1.33,.2,.53,base);
    box(x-3.8,9.565,z,1.35,.14,.56,0xffffec);
    if(!signal) return;
    tube([x,6.99,z],[3.43,6.99,z],.104,pole,.069);
    tube([x,7.94,z],[5.04,7,z],.045,shine);
    tube([x,5.99,z],[8.95,6.99,z],.06,pole);
    box(4.33,6.84,z,.13,.38,.15,base);
    box(4.33,5.99,z,.65,1.59,.41,amber);
    box(4.33,5.99,z+.215,.515,1.49,.05,night);
    for(let i=0;i<3;i++) {
      const y=5.51+i*.48;
      box(4.33,y+.216,z+.343,.454,.045,.254,night);
      model.disc(4.33,y,z+.248,.184,[0x0e3634,0x4a3019,0x4d1918][i]);
    }
    // Pedestrian signal and controls.
    box(x,3.07,z,.8,.77,.42,amber);
    box(x,3.07,z+.223,.72,.69,.06,night);
    box(x,3.445,z+.31,.83,.064,.32,base);
    box(x,1.6,z,.38,.65,.32,base);
    box(x,1.6,z+.17,.326,.568,.055,pole);
  }
  const post=batch(),mid=batch(),walk=batch(),stop=batch(),objects=batch(),capParts=batch();
  const X=10.83,Z=-10.83;
  luminaire(post,X,Z,true);luminaire(mid,10.75,0,false);
  walk.disc(4.33,5.51,Z+.255,.175,0x0fffa2);
  stop.disc(4.33,6.47,Z+.255,.175,0xff3025);
  const face=Z+.26;
  const on=0xfffaf2,off=0xff5634;
  walk.disc(X-.057,3.296,face,.064,on);
  walk.box(X-.005,3.129,face,.095,.241,.018,on,.32);
  walk.box(X-.105,3.139,face,.19,.058,.018,on,.58);
  walk.box(X+.101,3.123,face,.166,.06,.018,on,-.84);
  walk.box(X-.066,2.932,face,.064,.24,.018,on,-.71);
  walk.box(X+.093,2.928,face,.064,.243,.018,on,.57);
  stop.box(X,3.017,face,.272,.237,.019,off);
  stop.box(X-.177,3.041,face,.068,.183,.019,off,.6);
  for(let i=0;i<4;i++)stop.box(X-.107+i*.07,3.17,face,.053,[.19,.261,.244,.151][i],.02,off);
  // Paired curbside fixtures, placed outside the pedestrian flow.
  function hydrant(x,z) {
    const red=0xb52c22,hi=0xda4331,steel=0xaab1ae;
    objects.tube([x,pavement,z],[x,.31,z],.25,base,.232,9,false);
    objects.tube([x,.3,z],[x,1.01,z],.186,red,.179,10,false);
    objects.tube([x,.89,z],[x,.96,z],.235,hi,.235,10,false);
    capParts.tube([0,-.07,0],[0,.08,0],.21,steel,.126,10,false);
    capParts.tube([0,.06,0],[0,.18,0],.084,base,.081,6,false);
    objects.tube([x-.27,.648,z],[x+.27,.648,z],.111,hi,.111,8,false);
    objects.tube([x-.328,.648,z],[x-.248,.648,z],.139,steel,.139,8,false);
    objects.tube([x,.648,z-.23],[x,.648,z+.23],.078,base,.078,7,false);
  }
  const bins=batch(),lids=batch(),signPosts=batch();
  function litterBin(x,z) {
    const green=0x254e43;
    bins.tube([x,0,z],[x,1.06,z],.296,0x1c2f2e,.379,12);
    for(let j=0;j<10;j++) {
      const a=Math.PI*j*.2,c=Math.cos(a),s=Math.sin(a);
      bins.tube([x+.297*c,.23,z+.297*s],[x+.388*c,1.086,z+.388*s],.032,green,.032,4);
    }
    bins.tube([x,1.02,z],[x,1.16,z],.415,green,.404,12,false);
    bins.tube([x,1.04,z],[x,1.16,z],.391,0x1c2f2e,.392,12);
    bins.tube([x,.77,z],[x,.817,z],.391,0x5a9686,.391,12);
  }
  hydrant(10.77,-17.1);litterBin(0,0);
  lids.tube([0,-.025,0],[0,.035,0],.41,0x253930,.385,16,false);
  lids.tube([0,.035,0],[0,.065,0],.385,0x3f5849,.27,16,false);
  for(const side of [-1,1])lids.box(side*.09,.08,0,.035,.06,.038,0x172b22);
  lids.box(0,.112,0,.22,.032,.045,0x172b22);
  signPosts.tube([0,0,0],[0,3.12,0],.085,pole,.067,8,false);
  signPosts.box(0,2.94,0,.11,.27,.11,base);
  const poles=post.pool('Signal supports',112),red=stop.pool('Stop signals',56,false),
    green=walk.pool('Walk signals',56,false),details=objects.pool('Hydrants',36),cans=bins.pool('Garbage cans',112),
    canLids=lids.pool('Garbage can lids',112),signs=signPosts.pool('Street signposts',112),lamps=mid.pool('Midblock lights',64);
  const spill=garbageSpills(T,group,city,canLids,garbageSound);

  // A small billboard at each real lamp head fades in with the sky.
  const glowMat=new T.ShaderMaterial({
   uniforms:{nightT},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying vec2 pos;
   void main(){
    vec4 camera=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    pos=uv*2.-1.;
    camera.xy+=position.xy*(5.8+.014*abs(camera.z));
    gl_Position=projectionMatrix*camera;
   }`,
   fragmentShader:`uniform float nightT;varying vec2 pos;
   void main(){
    float r=length(pos);
    float h=1.-smoothstep(.01,.18,length(pos*vec2(.72,1.95)));
    float light=.3*pow(max(0.,1.-r),3.)+h;
    gl_FragColor=vec4(1.,.83,.58,light*nightT);
   }`
  });
  const halos=new T.InstancedMesh(new T.PlaneGeometry(1,1),glowMat,176);
  halos.name='Lamp glow';halos.count=0;halos.frustumCulled=false;group.add(halos);
  const caps=capParts.pool('Hydrant caps',36),fixtures=[],bursts=new Map();
  const drops=160,waterMaterial=new T.MeshPhongMaterial({color:0x9fe4ff,emissive:0x203746,transparent:true,opacity:.78,depthWrite:false,shininess:95});
  const dropGeometry=new T.SphereGeometry(1,5,4),dropPose=new T.Object3D(),capPose=new T.Object3D();
  function burst(f,time,player){
    const water=new T.InstancedMesh(dropGeometry,waterMaterial,drops);
    water.position.set(f.x,upland(f.x,f.z)+.98,f.z);water.frustumCulled=false;group.add(water);
    const seeds=Array.from({length:drops},()=>[Math.random(),Math.random()*Math.PI*2,Math.random(),Math.random()]);
    bursts.set(f.key,{water,seeds,time,vx:player.vx*.33,vz:player.vz*.33});
  }
  function updateHydrants(time,player){
    for(const [key,b] of bursts){
      const age=time-b.time;
      if(age>24){group.remove(b.water);b.water.dispose();bursts.delete(key);continue}
      b.water.visible=Math.hypot(player.x-b.water.position.x,player.z-b.water.position.z)<160;
      if(!b.water.visible)continue;
      const pressure=Math.min(1,age*5,(24-age)/3);
      for(let i=0;i<drops;i++){
        const [phase,angle,spread,size]=b.seeds[i],speed=(7+spread*5)*pressure;
        const flight=(time*.72+phase)%1,seconds=flight*2*speed/9.81;
        const radius=seconds*(.25+spread*1.4);
        dropPose.position.set(Math.cos(angle)*radius,speed*seconds-4.905*seconds*seconds,Math.sin(angle)*radius);
        dropPose.scale.set(.045+.07*size,.08+.13*Math.abs(1-2*flight),.05+.07*size);
        dropPose.updateMatrix();b.water.setMatrixAt(i,dropPose.matrix);
      }
      b.water.instanceMatrix.needsUpdate=true;
    }
    caps.count=0;
    for(const f of fixtures){
      let b=bursts.get(f.key);
      if(!b&&player.mode===1&&Math.abs(player.y-upland(f.x,f.z))<1.3&&Math.abs(player.speed)>2){
        const dx=f.x-player.x,dz=f.z-player.z,c=Math.cos(player.yaw),s=Math.sin(player.yaw);
        if(Math.abs(dx*c+dz*s)<1.24&&Math.abs(dz*c-dx*s)<2.55){burst(f,time,player);b=bursts.get(f.key)}
      }
      const age=b?time-b.time:0,flight=Math.min(age,1.46);
      capPose.position.set(f.x+(b?b.vx*flight:0),upland(f.x,f.z)+Math.max(.32,1.04+6.6*flight-4.905*flight*flight),f.z+(b?b.vz*flight:0));
      capPose.rotation.set(flight*8,flight*3,flight*5);capPose.updateMatrix();caps.setMatrixAt(caps.count++,capPose.matrix);
    }
    caps.instanceMatrix.needsUpdate=true;
  }
  let hereX=Infinity,hereZ=Infinity,phase=null;
  const outsideGarden=(x,z)=>realNY||!(x>-462&&x<-154&&z>-1122&&z<-918);
  const crossings=intersections.filter(p=>outsideGarden(p.x,p.z)).map(p=>({...p})),midpoints=[];
  // Place midblock lamps along connected rows without spanning large parks or water.
  for(const axis of ['x','z']) {
    const other=axis==='x'?'z':'x',rows=new Map();
    for(const p of crossings){if(!rows.has(p[axis]))rows.set(p[axis],[]);rows.get(p[axis]).push(p[other]);}
    for(const [fixed,a] of rows) {
      a.sort((a,b)=>a-b);
      for(let j=1;j<a.length;j++) {
        const len=a[j]-a[j-1];if(len<58||len>225)continue;
        const count=Math.floor(len/53);
        for(let k=1;k<=count;k++) {
          const t=a[j-1]+len*k/(count+1);
          if(outsideGarden(axis==="x"?fixed:t,axis==="x"?t:fixed))midpoints.push({[axis]:fixed,[other]:t,angle:(axis==='x'?0:1)+(k%2?2:0)});
        }
      }
    }
  }
  const clear=(x,z)=>curbClear?curbClear(x,z):!highway(x,z,Infinity,8);
  for(let i=midpoints.length-1;i>=0;i--){
    const p=midpoints[i];
    const safe=q=>clear(p.x+10.75*Math.cos(q*halfPi),p.z-10.75*Math.sin(q*halfPi));
    if(safe(p.angle))continue;
    if(safe(p.angle+2))p.angle=(p.angle+2)%4;
    else midpoints.splice(i,1);
  }
  // The green channel of the shadow map stores the pools of light.
  const lightMap=groundMap?.image.getContext('2d');
  const stamp=document.createElement('canvas');stamp.width=stamp.height=48;
  if(lightMap){
   lightMap.save();
   // Manhattan already stores shop spill in green. Preserve it under the lamps.
   if(!realNY){
    lightMap.globalCompositeOperation='multiply';
    lightMap.fillStyle='#ff00ff';lightMap.fillRect(-7200,-12000,19200,19200);
   }else lightMap.globalAlpha=.48;
   lightMap.globalCompositeOperation='lighter';
   const c=stamp.getContext('2d'),shade=c.createRadialGradient(24,24,0,24,24,24);
   shade.addColorStop(0,'#00ff00');shade.addColorStop(.56,'#004100');shade.addColorStop(1,'#000000');
   c.fillStyle=shade;c.fillRect(0,0,48,48);
   for(const p of midpoints){
    const a=p.angle*halfPi;
    lightMap.drawImage(stamp,p.x+6.95*Math.cos(a)-24,p.z-6.95*Math.sin(a)-24,48,48);
   }
  }
  const lampPosts=midpoints.map(p=>[p.x+10.75*Math.cos(p.angle*Math.PI/2),p.z-10.75*Math.sin(p.angle*Math.PI/2),9]);
  for(const p of crossings){
    p.corners=[];
    for(let q=0;q<4;q++){
      const c=Math.cos(q*halfPi),s=Math.sin(q*halfPi);
      const x=p.x+c*X+s*Z,z=p.z-s*X+c*Z;
      let shift=0;
      if(curbClear){
        shift=[0,-2,-4,-6,2,4,6,8,10].find(offset=>clear(x+(c-s)*offset,z-(s+c)*offset));
        if(shift===undefined)continue;
      }else if(!clear(x,z))continue;
      (p.offsets??=[])[q]=shift;
      p.corners.push(q);
      lampPosts.push([x+(c-s)*shift,z-(s+c)*shift,9]);
      lightMap?.drawImage(stamp,x+(c-s)*shift-3.8*c-24,z-(s+c)*shift+3.8*s-24,48,48);
    }
  }
  if(lightMap){lightMap.restore();groundMap.needsUpdate=true}
  // Names follow the same compressed geography as the landmark and neighborhood layout.
  const avenues=['12 Av','11 Av','10 Av','9 Av','8 Av','6 Av','5 Av','Madison Av','Park Av','Lexington Av','3 Av','2 Av','1 Av'];
  const lower=['West St','Washington St','Hudson St','West St','Greenwich St','Church St','Broadway','Nassau St','William St','Pearl St','Bowery','Essex St','East St'];
  const downtown=['14 St','10 St','8 St','4 St','Bleecker St','Houston St','Prince St','Spring St','Broome St','Grand St','Canal St','Worth St','Chambers St','Barclay St','Vesey St','Fulton St','Liberty St','Cedar St','Wall St','Stone St','State St','South St'];
  const bk=['Furman St','Columbia St','Hicks St','Henry St','Clinton St','Court St','Boerum Pl','Jay St','Adams St','Flatbush Av','Navy St','Ashland Pl'];
  const east=['Kent Av','Wythe Av','Berry St','Bedford Av','Driggs Av','Roebling St','Havemeyer St','Union Av','Lorimer St','Leonard St','Graham Av','Humboldt St'];
  const jersey=['Jersey Av','Coles St','Monmouth St','Erie St','Grove St','Marin Blvd','Warren St','Washington St','Greene St','Hudson St'];
  const brooklyn=['York St','Front St','Water St','Main St','Plymouth St','Prospect St','Sands St','High St','Nassau St','Orange St','Pineapple St','Clark St','Pierrepont St','Montague St','Remsen St','Joralemon St','State St','Atlantic Av','Pacific St','Dean St','Bergen St','Wyckoff St','Warren St','Baltic St','Butler St','Douglas St','Union St','President St','Carroll St','1 St','2 St','3 St','4 St'];
  function names(p) {
    const i=Math.round(p.x/154),j=Math.round(p.z/102);
    if(northLand(p.x,p.z)){
      const hw=metroRoads.filter(a=>a.line===(a.h?j:i)&&(a.h?i:j)>=a.exits[0]&&(a.h?i:j)<=a.exits.at(-1));
      const cross=hw.find(a=>a.h)?.name,main=hw.find(a=>!a.h)?.name;
      if(i>=7&&j>=-36){
       const bk=i<44&&j>2||i<=25&&j>-9;
       const streets=bk?['Rogers Av','Nostrand Av','Flatbush Av','Ocean Av','Utica Av','Ralph Av','Rockaway Pkwy']:['Queens Blvd','Parsons Blvd','Main St','Union Tpke','Woodhaven Blvd','Sutphin Blvd','Jamaica Av'];
       return [main||streets[Math.abs(i)%7],cross||(j>42?'Beach '+(155-i*2)+' St':bk?['Atlantic Av','Eastern Pkwy','Church Av','Kings Hwy','Avenue U'][Math.abs(j)%5]:(110+j*2)+' Av')];
      }
      return [main||['Maple St','Broadway','Park Ave','Elm St','Main St'][Math.abs(i)%5],cross||northName(p.x,p.z)];
    }
    if(j<=-44&&i>=-1&&i<=12)return [['River Ave','Jerome Ave','Grand Concourse','Walton Ave','Third Ave','Arthur Ave','Southern Blvd','Boston Rd','Bronx Park','Morris Park Ave','Westchester Ave','Bruckner Blvd','Hunts Point Ave','Oak Point Ave'][i+1],j===-53?'Fordham Rd':'E '+(137+(-44-j)*6)+' St'];
    if(i===-5&&j===-27)return ['Riverside Dr','W 81 St'];
    if(i<=6&&(j>=52||i>=-10&&j>=40)){
      const avenues=['Richmond Terr','Stuyvesant Pl','Bay St','Central Av','Broad St','Tompkins Av','Hylan Blvd'];
      return [avenues[i]||['Richmond Av','Forest Av','Jewett Av','Clove Rd','Bard Av','Jersey St'][(i+24)%6],
       ['Fort Wadsworth Rd','New York Av','School Rd','Lily Pond Av','McClean Av','Quintard St','Vanderbilt Av','Hylan Blvd','Victory Blvd','Richmond Terr','Wall St','St Marks Pl','Hannah St','Van Duzer St','Castleton Av','Bard Av','Forest Av','Westcott Blvd','Watchogue Rd','Manor Rd','Todt Hill Rd','Brielle Av','Rockland Av'][j-40]||'Bay St'];
    }
    if(i>=-20&&i<=-12&&j>=36)return [
      ['Kennedy Blvd','Ave A','Ave B','Ave C','Broadway','Ave E','Prospect Av','Ave F','Port Jersey Blvd'][i+20],
      (i< -16?'W ':'E ')+[63,55,47,34,25,22,16,12,8,5,1][j-36]+' St'];
    if(i<=-12&&j<=-34){
      return [['Grand Av','Dean St','Engle St','Tenafly Rd','Johnson Av','Booth Av','Hillcrest Rd'][i+20]||'Engle St',
        j===-38&&i>=-17?'Oakwood Rd':['Hamilton Av','Linden Av','Hudson Av','Palisade Av','Palisade Av','Bergen St'][j+39]||'Engle St'];
    }
    if(i<=-12&&j<=-26)return [i<=-16?'Palisade Av':'Lemoine Av',j===-29||j===-30?'Main St':'Central Rd'];
    if(i<=-12&&j<=-12)return [i>=-14?'River Rd':'Undercliff Av',j===-18?'Alexander Way':'Edgewater Pl'];
    if(i<=-12)return [jersey[i+21]||'Hudson St',j>8?['Pearl St','Grand St','Essex St','Morris St','York St','Mercer St','Montgomery St','Newark Av','Bay St','Morgan St','Steuben St','First St','Second St','Third St','Fourth St','Fifth St','Sixth St','Seventh St','Eighth St','Ninth St','Tenth St','Eleventh St','Twelfth St','Thirteenth St','Fourteenth St','Fifteenth St','Sixteenth St','Seventeenth St'][j-9]||'Grand St':(9-j)+' St'];
    if(i>=10)return [(j>4?bk:east)[i-10]||'Kent Av',j>=4?brooklyn[j-4]||'4 St':j<-11?(51+j+11)+' Av':(j<0?'N ':'S ')+(j<0?-j:j+1)+' St'];
    const radius=-j;
    const number=radius<=14?14+2*radius:radius<=21?Math.round(42+(radius-14)*17/7):radius<=34?Math.round(59+(radius-21)*51/13):110+(radius-34)*3;
    const ave=i===-2&&j>=-5&&j<=-3?'7 Av':j>=4?(lower[i+6]||'Broadway'):(avenues[i+6]||'5 Av');
    return [ave,j>=0?downtown[j]||'South St':number+' St'];
  }
  const cv=document.createElement('canvas');const size=realNY?4096:2048,shrink=matchMedia('(pointer:coarse)').matches?size/2048:1;cv.width=cv.height=size/shrink;const g=cv.getContext('2d');g.scale(1/shrink,1/shrink);
  const tiles=new Map();
  function label(name) {
    if(tiles.has(name))return tiles.get(name);
    const i=tiles.size,x=i%(size/256)*256,y=Math.floor(i/(size/256))*64;
    g.fillStyle='#063d34';g.fillRect(x,y,256,64);
    g.fillStyle='#0b674e';g.fillRect(x+3,y+3,250,58);
    g.strokeStyle='#e6f1e5';g.lineWidth=1.5;g.strokeRect(x+6.5,y+6.5,243,51);
    g.textAlign='center';g.textBaseline='middle';g.font='bold 39px Arial, sans-serif';g.fillStyle='#ffffff';
    g.fillText(name,x+128,y+33,224);
    const uv=[(x+3)/size,1-(y+61)/size,(x+253)/size,1-(y+3)/size];
    tiles.set(name,uv);return uv;
  }
  for(const p of crossings) {
    const [ns,ew]=realNY?[p.avenue,p.street]:names(p);
    p.mapStreet=[p.avenue||p.ns||ns,p.street||p.ew||ew];
    p.ns=label(p.mapStreet[0]);
    p.ew=label(p.mapStreet[1]);
  }
  const atlas=phoneRelease(new T.CanvasTexture(cv));atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  const sg=new T.BufferGeometry(),limit=112*4,positions=new T.BufferAttribute(new Float32Array(limit*12),3),
    uv=new T.BufferAttribute(new Float32Array(limit*8),2),indices=[];
  positions.setUsage(T.DynamicDrawUsage);uv.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<limit;i++){const k=i*4;indices.push(k,k+1,k+2,k,k+2,k+3);}
  sg.setAttribute('position',positions);sg.setAttribute('uv',uv);sg.setIndex(indices);
  const blades=new T.Mesh(sg,new T.MeshBasicMaterial({map:atlas}));blades.name='Street names';blades.frustumCulled=false;group.add(blades);
  const {topple,update:updateDebris}=knockdownDebris(scene,city.ground);
  const props=[];
  function fixture(x,z,radius,height,breakSpeed,model,plates){
    const base=upland(x,z)+(realNY?0:.2);
    const ob={x,z,w:radius,d:radius,base,h:base+height,breakSpeed};
    if(model===cans)ob.impactKind='garbage';
    ob.breakApart=(nx,nz,speed)=>{
      ob.broken=true;
      ob.breakApart=null;
      hereX=Infinity;
      const piece=new T.Group(),geometry=[];
      piece.position.set(x,base,z);
      piece.add(new T.Mesh(model.geometry,model.material));
      for(const plate of plates||[]){
        const [q,y,tile]=plate,[lo,b,hi,t]=tile;
        for(const side of [-1,1]){
          const geom=new T.PlaneGeometry(1.55,.34),tex=geom.attributes.uv;
          for(let i=0;i<tex.count;i++)tex.setXY(i,tex.getX(i)?hi:lo,tex.getY(i)?t:b);
          geometry.push(geom);
          const panel=new T.Mesh(geom,blades.material),angle=q*halfPi;
          panel.rotation.y=angle+(side<0?Math.PI:0);
          panel.position.set(side*Math.sin(angle)*.043,y,side*Math.cos(angle)*.043);
          piece.add(panel);
        }
      }
      scene.add(piece);
      if(model===cans){
        garbageSound?.('crunch',{x,y:base+.64,z},speed);
        spill.scatter(ob,nx,nz,speed);
      }
      topple(piece,nx,nz,speed,()=>geometry.forEach(geom=>geom.dispose()));
    };
    props.push(ob);
    return ob;
  }
  for(const p of crossings){
    p.furniture=[];
    for(const q of p.corners){
      const c=[1,0,-1,0][q],s=[0,1,0,-1][q];
      const x=p.x+(c-s)*p.offsets[q],z=p.z-(s+c)*p.offsets[q];
      const canX=x+c*15.21-s*10.8,canZ=z-s*15.21-c*10.8;
      const signX=x+c*13.8-s*14.1,signZ=z-s*13.8-c*14.1;
      const plates=[[q,2.95,q%2?p.ns:p.ew],[(q+1)%4,2.55,q%2?p.ew:p.ns]];
      p.furniture[q]={
        can:clear(canX,canZ)?fixture(canX,canZ,.415,1.2,4,cans):null,
        sign:clear(signX,signZ)?fixture(signX,signZ,.085,3.12,6,signs,plates):null,
        plates
      };
    }
  }
  let next=0;
  function blade(x,z,q,y,tile) {
    const c=[1,0,-1,0][q],s=[0,1,0,-1][q];
    const [lo,b,hi,t]=tile;
    for(const side of [-1,1]) {
      const ctrX=x+side*s*.043,ctrZ=z+side*c*.043;
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
        positions.setXYZ(next,ctrX+u*.775*c*side,y+v*.17,ctrZ-u*.775*s*side);
        uv.setXY(next,u<0?lo:hi,v<0?b:t);next++;
      }
    }
  }
  // Project small occlusion decals onto the sidewalk under each fixture.
  const contacts=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 delta;
    void main(){
      delta=uv*2.-1.;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 delta;
    void main(){gl_FragColor=vec4(.01,.014,.018,.63*(1.-smoothstep(.17,1.,length(delta))));}`
  }),112+64+36+2*112);
  contacts.frustumCulled=false;contacts.count=0;group.add(contacts);
  const contactMatrix=new T.Matrix4();
  function contact(x,z,size){
    contactMatrix.set(size,0,0,x,0,0,1,upland(x,z)+(realNY?-.018:.197),0,-size,0,z,0,0,0,1);
    contacts.setMatrixAt(contacts.count++,contactMatrix);
  }
  const m=new T.Matrix4();
  function place(mesh,x,z,q) {
    m.makeRotationY(q*halfPi);m.setPosition(x,upland(x,z-10.75*Math.sin(q*halfPi)-(mesh===lamps?0:10.83*Math.cos(q*halfPi))),z);mesh.setMatrixAt(mesh.count++,m);
    if(mesh===poles||mesh===lamps){
     const c=Math.cos(q*halfPi),s=Math.sin(q*halfPi),u=mesh===poles?X-3.8:6.95,v=mesh===poles?Z:0;
     contact(x+c*(u+3.8)+s*v,z-s*(u+3.8)+c*v,1.35);
     m.makeTranslation(x+c*u+s*v,m.elements[13]+9.46,z-s*u+c*v);
     halos.setMatrixAt(halos.count++,m);
    }
  }
  const approach=[[],[]];
  function refreshLights(greenNS) {
    green.count=red.count=0;
    for(const i of [0,1])for(const a of approach[i])place(greenNS===(i===0)?green:red,a.x,a.z,a.q);
    green.instanceMatrix.needsUpdate=red.instanceMatrix.needsUpdate=true;
    phase=greenNS;
  }
  // Index static street furniture once instead of scanning the whole map.
  const tile=x=>Math.floor(x/220);
  function index(points){
    const cells=new Map();
    for(const p of points){
      const id=tile(p.x)*65536+tile(p.z);
      if(!cells.has(id))cells.set(id,[]);
      cells.get(id).push(p);
    }
    return cells;
  }
  const junctions=index(crossings),lightsByBlock=index(midpoints);
  function nearest(cells,px,pz,cutoff) {
    const arr=[];
    for(let i=tile(px-cutoff);i<=tile(px+cutoff);i++)
     for(let j=tile(pz-cutoff);j<=tile(pz+cutoff);j++)
      for(const p of cells.get(i*65536+j)||[]){const d=(p.x-px)**2+(p.z-pz)**2;if(d<cutoff*cutoff){p.d=d;arr.push(p);}}
    return arr.sort((a,b)=>a.d-b.d);
  }
  update.streetLabels=crossings;update.lampPosts=lampPosts;update.props=props;
  update.hydrants=[];
  for(const p of crossings){
    p.hydrants=[];
    for(const q of p.corners){
      const c=[1,0,-1,0][q],s=[0,1,0,-1][q],shift=p.offsets[q];
      const x=p.x+(c-s)*shift+c*10.77-s*17.1,z=p.z-(s+c)*shift-s*10.77-c*17.1;
      if(!(hydrantClear||clear)(x,z))continue;
      p.hydrants[q]={x,z,key:x+','+z+','+q};
      update.hydrants.push([x,z,upland(x,z)+(realNY?0:.2)]);
    }
  }
  return update;
  function update(timeSeconds,px,pz,player) {
    updateDebris(timeSeconds);
    spill.update(timeSeconds);
    halos.visible=nightT.value>.01;
    const greenNS=timeSeconds%20<10;
    if((px-hereX)**2+(pz-hereZ)**2>18*18){
      fixtures.length=0;hereX=px;hereZ=pz;
      contacts.count=halos.count=poles.count=lamps.count=details.count=cans.count=canLids.count=signs.count=next=0;approach[0].length=approach[1].length=0;
      for(const p of nearest(junctions,px,pz,338).slice(0,28)) {
        for(const q of p.corners) {
          const c=[1,0,-1,0][q],s=[0,1,0,-1][q];
          const x=p.x+(c-s)*p.offsets[q],z=p.z-(s+c)*p.offsets[q];
          place(poles,x,z,q);approach[q%2].push({x,z,q});
          const hydrant=p.hydrants[q];
          if(hydrant&&p.d<148**2&&details.count<36){
            place(details,x,z,q);
            contact(hydrant.x,hydrant.z,1.28);
            fixtures.push(hydrant);
          }
          const {can,sign,plates}=p.furniture[q];
          if(p.d<148**2&&can&&!can.broken){
            cans.setMatrixAt(cans.count++,m.makeTranslation(can.x,can.base,can.z));
            canLids.setMatrixAt(canLids.count++,m.makeTranslation(can.x,can.base+1.16,can.z));
            contact(can.x,can.z,1.65);
          }
          if(p.d<=225**2&&sign&&!sign.broken){
            signs.setMatrixAt(signs.count++,m.makeTranslation(sign.x,sign.base,sign.z));
            contact(sign.x,sign.z,.72);
            for(const [angle,y,tile] of plates)blade(sign.x,sign.z,angle,sign.base+y,tile);
          }
        }
      }
      for(const p of nearest(lightsByBlock,px,pz,245).slice(0,64))place(lamps,p.x,p.z,p.angle);
      positions.needsUpdate=uv.needsUpdate=true;sg.setDrawRange(0,next*1.5);
      for(const pool of [poles,lamps,details,cans,canLids,signs,halos,contacts])pool.instanceMatrix.needsUpdate=true;
      refreshLights(greenNS);
    } else if(phase!==greenNS)refreshLights(greenNS);
    updateHydrants(timeSeconds,player);
  };
}

// Only loose litter is simulated. Intact lids use the street furniture pool.
function garbageSpills(T,group,city,lids,garbageSound){
  const color=value=>new T.MeshLambertMaterial({color:value});
  const foil=color(0xb1b7b8),soda=color(0xb64a3a),kraft=color(0xaf8356),
    print=color(0x963f31),paper=color(0xe9e1ce),ink=color(0x788081),plastic=color(0x272b2a);
  const bag=new T.IcosahedronGeometry(1,1),box=new T.BoxGeometry(),tin=new T.CylinderGeometry(1,1,1,10);
  const falling=[];let time=0;
  function part(spec,x,y,z,w,h,d,material){
    const mesh=new T.Mesh(spec,material);
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
    return mesh;
  }
  const patterns=[
    {name:'Trash bag',radius:.17,drag:3.2,parts:[
      [bag,0,.015,0,.17,.18,.135,plastic],[bag,.035,.17,0,.06,.06,.045,plastic]]},
    {name:'Paper carton',radius:.065,drag:2.1,parts:[
      [box,0,0,0,.21,.13,.151,kraft],[box,0,.066,0,.183,.009,.12,print]]},
    {name:'Soda can',radius:.036,drag:1.15,parts:[
      [tin,0,0,0,.037,.12,.037,soda],[tin,0,.06,0,.039,.012,.039,foil],
      [tin,0,-.06,0,.037,.009,.037,foil]]},
    {name:'Scrap paper',radius:.023,drag:3.8,parts:[
      [box,-.064,.016,0,.128,.014,.19,paper],[box,.063,.006,0,.128,.014,.19,paper],
      [box,-.06,.025,0,.065,.005,.12,ink]]}
  ];
  function scatter(can,nx,nz,speed){
    const launch=Math.min(13,2.8+speed*.31);
    function add(pattern,side){
      const object=new T.Group();
      object.name=pattern?.name||'Loose garbage can lid';
      if(pattern)for(const args of pattern.parts)object.add(part(...args));
      else object.add(new T.Mesh(lids.geometry,lids.material));
      const forward=launch*(pattern ? .65+Math.random()*.42 : .95);
      const spread=launch*side;
      object.position.set(can.x-nx*.17+nz*side*.18,can.base+(pattern ? .91 : 1.16),can.z-nz*.17-nx*side*.18);
      group.add(object);
      falling.push({object,start:time,lid:!pattern,lastClang:-Infinity,radius:pattern?.radius??.08,drag:pattern?.drag??1.9,
        vx:-nx*forward+nz*spread,vy:2.25+Math.random()*2.65,vz:-nz*forward-nx*spread,
        spinX:(Math.random()-.5)*19,spinY:(Math.random()-.5)*14,spinZ:(Math.random()-.5)*19});
    }
    add(null,(Math.random()-.5)*.5);
    for(let i=0;i<8;i++)add(patterns[[0,3,2,1,3,3,2,1][i]],(i-3.5)*.17+(Math.random()-.5)*.17);
    while(falling.length>144)group.remove(falling.shift().object);
  }
  function update(t){
    const dt=Math.min(.1,Math.max(0,t-time));
    time=t;
    for(let i=falling.length-1;i>=0;i--){
      const p=falling[i],{object,radius}=p;
      if(t-p.start>22){group.remove(object);falling.splice(i,1);continue}
      if(p.resting)continue;
      const pos=object.position;
      for(let left=dt;left>0;){
        const step=Math.min(left,1/60);
        left-=step;
        p.vy-=9.81*step;
        const x=pos.x+p.vx*step,z=pos.z+p.vz*step;
        if(city.obstacle(x,pos.z,radius)<pos.y)pos.x=x;else p.vx*=-.33;
        if(city.obstacle(pos.x,z,radius)<pos.y)pos.z=z;else p.vz*=-.33;
        pos.y+=p.vy*step;
        const floor=city.ground(pos.x,pos.z,pos.y)+radius;
        if(pos.y<=floor&&p.vy<=0){
          pos.y=floor;
          const landingSpeed=-p.vy;
          const contactTime=t-left;
          if(p.lid&&landingSpeed>.65&&contactTime-p.lastClang>=.065&&city.onLand(pos.x,pos.z)){
            p.lastClang=contactTime;
            garbageSound?.('lid',{x:pos.x,y:floor-radius,z:pos.z},landingSpeed);
          }
          p.vy=p.lid?(landingSpeed>.85?landingSpeed*.39:0):(landingSpeed>1.2?landingSpeed*.27:0);
          p.vx*=Math.exp(-p.drag*step);
          p.vz*=Math.exp(-p.drag*step);
          p.spinX*=Math.exp(-6*step);
          p.spinZ*=Math.exp(-6*step);
          p.spinY*=Math.exp(-5*step);
          if(!p.vy&&Math.hypot(p.vx,p.vz)<.22){
            object.rotation.x=object.rotation.z=0;
            p.resting=true;
            break;
          }
        }
        object.rotation.x+=p.spinX*step;
        object.rotation.y+=p.spinY*step;
        object.rotation.z+=p.spinZ*step;
      }
    }
  }
  return {scatter,update};
}
