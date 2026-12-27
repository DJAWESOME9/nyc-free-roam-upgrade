'use strict';
function buildingRepairs(scene,city,player,notify,life,fx,impact){
 const jobs=[],cube=new T.BoxGeometry(),cone=new T.CylinderGeometry(.045,.18,.55,10);
 const colors=new Map(),orange=0xff5915,gold=0xffbd17,navy=0x233342;
 const img=document.createElement('canvas');img.width=img.height=512;
 const g=img.getContext('2d');
 // Jagged masonry edges, exposed bricks and branching fractures.
 const edge=Array.from({length:38},()=>80+Math.random()*63);
 function outline(scale,color){
  g.beginPath();
  edge.forEach((r,i)=>{const a=i*2*Math.PI/edge.length;g.lineTo(256+Math.cos(a)*r*scale,256+Math.sin(a)*r*scale)});
  g.closePath();g.fillStyle=color;g.fill();
 }
 outline(1.14,'#ae9985');outline(1,'#493836');
 g.save();g.clip();
 for(let j=0;j<14;j++)for(let i=0;i<8;i++){
  g.fillStyle=['#895446','#6a443c','#a06850'][(i+j*j)%3];g.fillRect(90+i*46+j%2*23,106+j*23,42,19);
 }
 g.restore();outline(.72,'#262126');outline(.58,'#120f12');
 g.strokeStyle='#211e20';
 for(let i=0;i<15;i++){
  let a=i*2*Math.PI/15,x=256,y=256;
  for(let j=0;j<10;j++){
   const b=a+Math.random()*1.25-.625;
   g.lineWidth=10-j;g.beginPath();g.moveTo(x,y);x+=24*Math.cos(b);y+=24*Math.sin(b);g.lineTo(x,y);g.stroke();
   if(j===6){g.lineWidth=3;g.lineTo(x+47*Math.cos(b+1),y+47*Math.sin(b+1));g.stroke()}
  }
 }
 const tex=new T.CanvasTexture(img);tex.colorSpace=T.SRGBColorSpace;
 const scar=new T.MeshBasicMaterial({map:tex,alphaTest:.35,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
 function group(parent){const a=new T.Group();parent.add(a);return a}
 function part(parent,x,y,z,w,h,d,color,shape=cube){
  if(!colors.has(color))colors.set(color,new T.MeshStandardMaterial({color,roughness:.8}));
  const m=new T.Mesh(shape,colors.get(color));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
 }
 function create(){
  const root=group(scene),stage=group(root),equipment=group(root),lift=group(stage);
  const hole=new T.Mesh(new T.PlaneGeometry(),scar);root.add(hole);
  part(lift,0,0,.91,3.6,.14,1.5,gold);
  part(lift,0,1,1.6,3.6,.07,.07,gold);
  for(const s of [-1,1])part(lift,s*1.74,.5,1.6,.07,1,.07,gold);
  const mast=part(equipment,0,0,1.5,.21,1,.22,navy);
  const crew=[-1,1].map(s=>{
   const body=group(stage),arm=group(body);
   part(body,0,1.08,0,.47,.62,.31,orange);
   part(body,0,.98,0,.49,.085,.33,0xebff7d);
   part(body,0,1.56,0,.32,.34,.32,s<0?0xa36c50:0xd59a70);
   part(body,0,1.76,0,.39,.18,.39,gold);part(body,0,1.7,-.05,.45,.05,.52,gold);
   part(body,s*.3,1.09,0,.14,.52,.17,navy);
   arm.position.set(-s*.27,1.32,0);
   part(arm,0,0,-.31,.16,.16,.62,navy);part(arm,0,.1,-.62,.06,.43,.06,0xb87b44);
   part(arm,0,.31,-.62,.14,.11,.27,0x65707b);
   const legs=[-1,1].map(k=>{const leg=group(body);leg.position.set(.13*k,.8,0);part(leg,0,-.39,0,.19,.78,.23,navy);return leg});
   part(equipment,s*1.95,.06,1.84,.46,.085,.46,navy);
   part(equipment,s*1.95,.37,1.84,1,1,1,orange,cone);
   part(equipment,s*1.95,.39,1.84,.23,.09,.23,0xffffff);
   return {body,arm,legs,s};
  });
  const debris=Array.from({length:48},(_,i)=>part(root,0,0,0,1,1,1,i%2?0x875645:0x958d83));
  const job={root,hole,crew,stage,lift,mast,equipment,debris};jobs.push(job);return job;
 }
 // Resolve the first surface crossed in the final one-metre missile step.
 const panels=squareResources.get(scene)?.panels||[];
 function signDamage(panel,amount){
  const {broken,start,count}=panel;
  broken.array.fill(amount,start,start+count);broken.needsUpdate=true;
 }
 function panelHit(v,t,bullet=false){
  if(Math.abs(v.x+154)>150||Math.abs(v.z+1480)>165)return false;
  for(const panel of panels){
   const {host,points,low,high}=panel;
   if(v.y<low||v.y>high||sites.has(host))continue;
   for(let i=6;i<points.length;i+=6){
    const x=points[i-6],z=points[i-4],dx=points[i]-x,dz=points[i+2]-z;
    const f=clamp(((v.x-x)*dx+(v.z-z)*dz)/(dx*dx+dz*dz),0,1);
    if(Math.hypot(x+dx*f-v.x,z+dz*f-v.z)>.62)continue;
    panel.until=t+(bullet?15:40);
    signDamage(panel,Math.min(1,panel.broken.getX(panel.start)+(bullet?.12:.68)));
    if(!bullet)hit(host,v.x,v.y,v.z,Infinity,t,true);
    return true;
   }
  }
  return false;
 }
 function missile(v,dir,time){return projectile(v,dir,time,false)}
 function bullet(v,dir,time){
  if(v.y>city.obstacle(v.x,v.z,.15))return false;
  projectile(v,dir,time,true);
  return true;
 }
 function projectile(v,dir,time,light){
  let best=null,depth=Infinity;
  for(const ob of city.nearbyBuildings(v.x,v.z)){
   if(ob.rail||ob.w<2.3||ob.d<2.3||v.y>ob.h)continue;
   const dx=v.x-ob.x,dz=v.z-ob.z;
   if(Math.abs(dx)>ob.w+.151||Math.abs(dz)>ob.d+.151)continue;
   const backX=dir.x?(ob.w+.15+Math.sign(dir.x)*dx)/Math.abs(dir.x):Infinity;
   const backZ=dir.z?(ob.d+.15+Math.sign(dir.z)*dz)/Math.abs(dir.z):Infinity;
   const backY=dir.y<0?(ob.h-v.y)/-dir.y:Infinity;
   const d=Math.min(backX,backZ,backY);
   if(d<depth){best={ob,roof:d===backY};depth=d}
  }
  if(best)hit(best.ob,v.x-dir.x*depth,v.y-dir.y*depth,v.z-dir.z*depth,Infinity,time,!light,best.roof,false,light);
 }
 // City meshes batch unrelated structures. Keep just the affected quads'
 // original elevations so adjacent lots stay intact and restoration is exact.
 const sites=new Map(),damage=new WeakMap(),freeCrews=[];
 function sections(b,floor){
  const result=[];
  scene.traverse(m=>{
   const g=m.geometry,buf=g?.attributes.position?.data;
   if(!g?.attributes.surface||buf?.stride!==12||!g.boundingSphere)return;
   const {center,radius}=g.boundingSphere;
   if(Math.abs(center.x-b.x)>radius+b.w+3||Math.abs(center.z-b.z)>radius+b.d+3)return;
   const a=buf.array,rows=[];
   const frames=m.userData.signFrames;
   for(let i=0;i<a.length;i+=48){
    const frame=frames?.get(i);
    if(frame){
     if(frame.host===b)rows.push([i,a[i+1],a[i+13],a[i+25],a[i+37]]);
     continue;
    }
    if(Math.abs(a[i]-b.x)>b.w+2||Math.abs(a[i+2]-b.z)>b.d+2)continue;
    let top=-Infinity,cx=0,cz=0,inside=true;
    for(let k=i;k<i+48;k+=12){
     const x=a[k]-b.x,z=a[k+2]-b.z;
     if(Math.abs(x)>b.w+2||Math.abs(z)>b.d+2){inside=false;break}
     top=Math.max(top,a[k+1]);cx+=x;cz+=z;
    }
    if(!inside||top<=floor+.29||Math.abs(cx)>4*(b.w+.85)||Math.abs(cz)>4*(b.d+.85))continue;
    rows.push([i,a[i+1],a[i+13],a[i+25],a[i+37]]);
   }
   if(rows.length)result.push({buf,rows});
  });
  return result;
 }
 function reshape(site,h,fall,done){
  const {floor,b,original}=site;
  b.h=done?original:h<=floor+.2?floor-.1:h;
  if(b.crown)b.crown.h=done?124.6:Math.min(b.h,124.6);
  for(const panel of b.panels||[]){
   const {position,start,count,points}=panel;
   for(let i=0;i<count;i++){
    const y=points[i*3+1];
    position.setY(start+i,done?y:Math.min(h-.14,fall?y-(original-h):y));
   }
   position.needsUpdate=true;
   signDamage(panel,done?0:1);
  }
  for(const {buf,rows} of site.parts){
   let first=rows[0][0],last=first;
   for(const row of rows){
    const i=row[0];
    if(i-last>192){buf.addUpdateRange(first,last+48-first);first=i}
    last=i;
    for(let n=0;n<4;n++){
     const y=row[n+1];
     buf.array[i+12*n+1]=done?y:Math.min(y,h-.12,fall?y-(original-h):y);
    }
   }
   buf.addUpdateRange(first,last+48-first);buf.needsUpdate=true;
  }
 }
 const dustShape=new T.IcosahedronGeometry(1,1);
 function crew(){
  const j=create();jobs.pop();
  j.hole.visible=false;
  const dust=group(j.root),fog=new T.MeshBasicMaterial({color:0xbaa999,transparent:true,depthWrite:false});
  for(let i=0;i<16;i++)dust.add(new T.Mesh(dustShape,fog));
  const crane=group(j.root);
  part(crane,0,.5,0,.65,1,.65,gold);
  const boom=group(j.root);
  part(boom,0,0,0,1,.55,.55,gold);
  part(boom,-.46,-.75,0,.095,1.3,1.2,navy);
  part(boom,.34,-1.5,0,.006,3,.08,navy);
  part(boom,.34,-3,0,.23,.48,.45,0xa9b0b5);
  return Object.assign(j,{dust,fog,crane,boom});
 }
 function response(){
  const root=group(scene),flames=group(root),water=group(root),smoke=group(root);
  const trucks=[0,1].map(medic=>{
   const truck=group(root),paint=medic?0xf4f4ec:0xc42316,length=medic?5.4:8;
   const box=(x,y,z,w,h,d,c)=>part(truck,x,y,z,w,h,d,c);
   box(0,.72,0,2.38,.48,length,navy);
   box(0,1.75,.95,2.34,2.05,length-2,paint);
   box(0,1.32,1-length/2,2.32,1.56,2,paint);
   box(0,2.05,1-length/2,2.35,.73,1.98,0x233845);
   box(0,2.49,1-length/2,2.43,.16,2,paint);
   box(0,1,-length/2,1.26,.52,.08,navy);
   const lights=[];
   for(const side of [-1,1]){
    box(.93*side,1.2,-length/2,.42,.28,.09,0xffedb0);
    const light=box(.61*side,2.69,1-length/2,1.13,.26,.32,orange);
    light.material=new T.MeshBasicMaterial({color:side>0?0xff1224:0x329aff});lights.push(light);
    for(const end of [-1,1])box(1.12*side,.53,end*length*.31,.4,.95,.96,0x191b20);
    box(1.19*side,1.14,.97,.06,.23,length-2,medic?0xe82421:0xf5ec9a);
    if(medic){
     box(side*1.19,2,1,.05,1,.3,0xdf2214);box(side*1.2,2,1,.05,.3,1,0xdf2214);
    }else{
     for(let n=0;n<4;n++)box(side*1.18,1.92,n*1.36-1,.06,1.15,1.2,0xa8afb1);
     box(side*.44,2.98,0,.12,.19,7.6,0xbfc7c9);
    }
   }
   if(!medic)for(let i=-8;i<=8;i++)box(0,2.98,i*.42,.9,.08,.1,0xdadedd);
   return {truck,lights};
  });
  const fireGeo=new T.ConeGeometry(1,1,7);
  for(let i=0;i<24;i++){
   const f=new T.Mesh(fireGeo,new T.MeshBasicMaterial({color:i%2?0xff5313:0xffcc37}));
   flames.add(f);
   part(water,0,0,0,.29,.27,.29,0x96dafa,dustShape);
   if(i<10)part(smoke,0,0,0,1,1,1,0x4e4944,dustShape);
  }
  return {root,flames,water,smoke,trucks};
 }
 function dispatch(site){
  const {b,j,original,floor}=site;
  const r=site.response=j.response??=response();
  r.root.visible=true;
  const road=city.nearest(b.x,b.z,0)||{x:b.x,z:b.z+b.d+9,yaw:Math.PI/2};
  site.road=road;
  site.radius=Math.min(40,19+(original-floor)*.11);
  site.fireX=b.x+clamp(road.x-b.x,-b.w,b.w)*.85;
  site.fireZ=b.z+clamp(road.z-b.z,-b.d,b.d)*.85;
 }
 function fallout(site,t){
  const {b,radius,floor}=site;
  const dist=(x,z,w=0,d=0)=>Math.hypot(Math.max(0,Math.abs(x-b.x)-b.w-w),Math.max(0,Math.abs(z-b.z)-b.d-d));
  const close=city.colliders.filter(o=>o!==b&&!sites.has(o)&&!o.rail&&o.w>=2.3&&o.d>=2.3&&o.h>floor+4&&dist(o.x,o.z,o.w,o.d)<radius);
  close.sort((a,c)=>dist(a.x,a.z,a.w,a.d)-dist(c.x,c.z,c.w,c.d));
  for(const o of close.slice(0,5)){
   const old=damage.get(o);
   damage.set(o,{strikes:Math.max(1,old?.until>t?old.strikes:0),until:t+28});
   hit(o,b.x,floor+3,b.z,55,t,false,false,true);
  }
  for(const row of life.targets.values())for(const o of row){
   if(o.car.returnAt>t||Math.abs(o.y-floor)>5||dist(o.x,o.z)>radius)continue;
   o.car.returnAt=t+24;fx.blast(o.x,o.y,o.z);
  }
  if(player.mode===1&&!player.crashed&&Math.abs(player.y-floor)<5&&dist(player.x,player.z)<radius){
   const strength=Math.min(1-player.damage,.65-.45*dist(player.x,player.z)/radius);
   player.damage+=strength;player.disabled=player.damage>=.999;
   impact({x:player.x,y:player.y+1,z:player.z,vx:0,vy:3,vz:0,localX:1,localZ:0,strength});
  }
 }
 function emergency(site,age,t){
  const {response:r,road,floor,fireX:x,fireZ:z}=site;
  if(!site.hit&&age>=2){site.hit=true;fallout(site,t)}
  r.root.visible=age<28&&Math.hypot(player.x-x,player.z-z)<1200;
  if(!r.root.visible)return;
  const burn=clamp((age-.7)*.8,0,1)*clamp((18-age)/9,0,1);
  r.flames.visible=r.smoke.visible=burn>0;
  r.flames.children.forEach((m,i)=>{
   const h=burn*(3+2*Math.sin(t*9+i*3)+i%4);
   m.scale.set(1.23*burn,h,1.23*burn);
   m.position.set(x+Math.sin(i*17)*3,floor+h/2,z+Math.cos(i*3)*3);
   m.rotation.z=.18*Math.sin(t*5+i);
  });
  r.smoke.children.forEach((m,i)=>{
   const f=(age*.31+i*.1)%1;
   m.scale.setScalar(burn*(1.4+f*3)*(1-f**6));
   m.position.set(x+f*5+Math.sin(i),floor+2+f*19,z+Math.cos(i));
  });
  r.trucks.forEach(({truck,lights},i)=>{
   const delay=age-1-i*1.8;
   const d=delay<6?-2*(6-delay)**2:Math.max(0,delay-18)**2*2;
   const u=d-i*10;
   const X=road.x+Math.sin(road.yaw)*u,Z=road.z-Math.cos(road.yaw)*u;
   const y=city.ground(X,Z);
   truck.visible=delay>=0&&delay<24&&y>=0&&city.obstacle(X,Z,1.2)<=y;
   truck.position.set(X,y+.03,Z);truck.rotation.y=-road.yaw;
   lights.forEach((l,k)=>l.visible=Math.floor(t*7)%2===k);
  });
  r.water.visible=age>7&&age<18&&r.trucks[0].truck.visible;
  const v=r.trucks[0].truck.position;
  if(r.water.visible)r.water.children.forEach((m,i)=>{
   const f=(i+t*29)%24/24;
   m.position.set(v.x+(x-v.x)*f,v.y+3+(floor-v.y-2)*f+22*f*(1-f),v.z+(z-v.z)*f);
  });
 }
 function collapse(b,floor,time){
  const parts=sections(b,floor);
  if(!parts.length)return false;
  for(const j of jobs)if(j.ob===b)j.root.visible=j.active=false;
  const j=freeCrews.pop()||crew();
  j.root.position.set(b.x,floor,b.z+b.d+.2);j.root.rotation.y=0;
  sites.set(b,{b,floor,original:b.h,start:time,j,parts,last:-1});
  dispatch(sites.get(b));
  notify('Building collapsing · Rebuild crew dispatched');
  return true;
 }
 function rebuild(t){
  for(const [b,site] of sites){
   const {j,floor,original}=site,H=original-floor;
   let age=t-site.start;
   emergency(site,age,t);
   // Keep the foundation clear until the player has left the lot.
   if(age>=9&&site.last<=9&&Math.abs(player.x-b.x)<b.w+2&&Math.abs(player.z-b.z)<b.d+2&&player.y<floor+4){
    site.start=t-9;age=9;
   }
   const fall=age<3,duration=32+Math.min(65,H*.29),progress=clamp((age-9)/duration,0,1);
   const height=fall?H*(1-(age/3)**2):Math.min(H,Math.floor(progress*H/1.8)*1.8);
   if(site.height!==height||progress===1){
    reshape(site,floor+height,fall,progress===1);site.height=height;
   }
   site.last=age;
   if(progress===1){j.root.visible=false;sites.delete(b);damage.delete(b);freeCrews.push(j);continue}
   j.root.visible=Math.hypot(player.x-b.x,player.z-b.z)<1500;
   if(!j.root.visible)continue;
   j.dust.visible=age<8;j.fog.opacity=.62*clamp((8-age)/4,0,1);
   j.dust.children.forEach((m,i)=>{
    const a=i*2.4;m.position.set(Math.sin(a)*b.w,age*.7,-b.d+Math.cos(a)*b.d);
    m.scale.setScalar(Math.min(13,Math.min(b.w,b.d)*.65)*Math.min(1,age*.44)*(1+i%3*.16));
   });
   j.debris.forEach((m,i)=>{
    m.visible=age>i*.05&&age<9+i*.06;
    m.position.set(Math.sin(i*42)*(b.w*.9+site.radius*Math.min(1,age/2)),.3+Math.abs(Math.sin(i))*(1.2+Math.max(0,age*(2-age))*6),-b.d+Math.cos(i*13)*(b.d+site.radius*Math.min(1,age/2)));
    m.scale.set(1+i%4,.65+i%2,1+i%3);m.rotation.set(i,.5*i,.23*i);
   });
   j.stage.visible=age>=4;j.equipment.visible=age>=7;
   j.crane.visible=j.boom.visible=age>=7;
   j.crane.position.x=j.boom.position.x=-b.w*.8;
   j.crane.scale.y=height+7;j.boom.position.y=height+7;
   j.boom.scale.x=Math.max(7,b.w*1.7);j.boom.rotation.y=.65+.55*Math.sin(age*.6);
   j.stage.position.y=Math.max(0,height-1.4);j.lift.visible=j.mast.visible=height>1;
   j.mast.scale.y=Math.max(.01,height-1.4);j.mast.position.y=j.mast.scale.y/2;
   for(const {body,s,legs,arm} of j.crew){
    body.position.set(s*(.7+Math.max(0,7-age)*1.5),.06,.86);
    body.rotation.y=s*(age<7?1.4:.22);
    legs[0].rotation.x=age<7?.55*Math.sin(age*10):0;legs[1].rotation.x=-legs[0].rotation.x;
    arm.rotation.x=age<7?-1:.2+.67*Math.sin(age*9+s);
   }
  }
 }
 function hit(ob,x,y,z,speed,time,blast=false,roof=false,collateral=false,light=false){
  ob=ob.tower||ob;
  if(speed<5||ob.rail||ob.w<2.3||ob.d<2.3)return;
  const floor=city.real?0:upland(ob.x,ob.z);
  if(sites.has(ob)||ob.h-floor<4)return;
  const heavy=!light&&!collateral&&!blast&&player.mode===2&&player.plane&&!planeTypes[player.jetSize].fighter&&player.jetSize;
  if(blast||heavy){
   const prior=damage.get(ob),limit=ob.h-floor>100?6:ob.h-floor>35?5:4;
   const strikes=(prior&&time<prior.until?prior.strikes:0)+(heavy?heavy+1:1);
   damage.set(ob,{strikes,until:time+48});
   if(strikes>=limit&&collapse(ob,floor,time)){player.reportCrime?.(135);update(time);return}
   notify('Building damage · '+Math.min(99,Math.round(100*strikes/limit))+'%');
   blast=true;
  }
  const dx=x-ob.x,dz=z-ob.z,side=Math.abs(dx)-ob.w>Math.abs(dz)-ob.d;
  const nx=side?Math.sign(dx):0,nz=side?0:Math.sign(dz);
  const span=roof?Math.min(ob.w,ob.d):side?ob.d:ob.w;
  let size=light?.58:blast?Math.min(18+3*(damage.get(ob).strikes-1),span*1.94,roof?32:ob.h-floor):Math.min(span*1.8,2.2+speed*.084,6);
  const along=clamp(side?dz:dx,-span+size/2,span-size/2);
  let X=ob.x+(side?nx*(ob.w+.09):along),Z=ob.z+(side?along:nz*(ob.d+.09));
  const height=roof?1.25:light?clamp(y-floor,.32,ob.h-floor-.32):blast?clamp(y-floor,size/2,ob.h-floor-size/2):clamp(y-floor+1.1,1.25,ob.h-floor-1.2);
  if(roof){
   X=ob.x+clamp(dx,size/2-ob.w,ob.w-size/2);
   Z=ob.z+clamp(dz,size/2-ob.d,ob.d-size/2);
  }
  let j=jobs.find(a=>a.active&&a.ob===ob&&a.roof===roof&&Math.hypot(X-a.root.position.x,Z-a.root.position.z,height-a.height)<3);
  // A tight burst chips the same patch. Never displace major repairs or
  // advance structural collapse from machine-gun fire, even in a jumbo.
  if(light){
   if(j){
    if(!j.light)return;
    j.size=Math.min(j.size+.14,1.7);
    j.start=time;
    return;
   }
   if(jobs.length>=8&&jobs.every(a=>a.active)){
    j=jobs.filter(a=>a.light).sort((a,b)=>a.start-b.start)[0];
    if(!j)return;
   }
  }else if(j&&!j.light&&!blast&&(j.blast||time-j.start<1))return;
  if(!j)j=jobs.find(a=>!a.active)||(jobs.length<8?create():jobs.reduce((a,b)=>a.start<b.start?a:b));
  Object.assign(j,{start:time,active:true,ob,blast,roof,light,size,height,rise:Math.max(0,height-1.25)});
  if(blast)damage.get(ob).until=time+21+size*1.35+Math.min(6,j.rise/5);
  j.root.position.set(X,roof?ob.h:floor,Z);j.root.rotation.y=roof?0:Math.atan2(nx,nz);
  j.hole.rotation.x=roof?-Math.PI/2:0;
  j.hole.position.y=roof?.09:height;
  update(time);
 }
 function update(t){
  rebuild(t);
  for(const panel of panels)if(panel.until&&t>=panel.until&&!sites.has(panel.host)){
   signDamage(panel,0);panel.until=0;
  }
  for(const j of jobs){
   if(!j.active)continue;
   const a=t-j.start,travel=Math.min(6,j.rise/5),begin=6+travel,end=begin+5+j.size*1.35+(j.blast?10:0);
   j.active=a<end+travel+3;
   j.root.visible=j.active&&Math.hypot(player.x-j.root.position.x,player.z-j.root.position.z)<(j.blast?1250:420);
   if(!j.root.visible)continue;
   const progress=clamp((a-begin)/(end-begin),0,1),working=a>=begin&&a<end;
   j.hole.visible=progress<1;j.hole.scale.setScalar(j.size*(1-progress));
   const away=clamp(Math.max(6-a,a-end-travel)/3,0,1);
   j.stage.visible=away<1;j.equipment.visible=away===0;
   const up=j.rise*clamp(Math.min(a-6,end+travel-a)/(travel||1),0,1);
   j.stage.position.y=up;j.lift.visible=j.mast.visible=up>.05;
   j.mast.scale.y=Math.max(.01,up);j.mast.position.y=up/2;
   for(const {body,s,legs,arm} of j.crew){
    body.position.set(s*(.69+away*5),.06,.86+away);
    body.rotation.y=away?s*(a<6?1.38:-1.38):s*.24;
    legs[0].rotation.x=away?.55*Math.sin(a*10):0;legs[1].rotation.x=-legs[0].rotation.x;
    arm.rotation.x=working?.18+.66*Math.sin(a*9+s):-1;
   }
   j.debris.forEach((m,i)=>{
    const count=j.light?3:j.blast?48:18;
    m.visible=i<count&&progress<(i+1)/count;if(!m.visible)return;
    const flight=Math.min(a,(2+Math.sqrt(4+19.6*(j.height-.09)))/9.8);
    m.position.set(Math.sin(i*17)*Math.min(j.size*.44,flight*(j.blast?12:3)),Math.max(.09,j.height+2*flight-4.9*flight*flight),.18+Math.min(j.blast?4:1.42,flight*(.5+i%5)));
    m.rotation.set(flight*5+i,i,flight*4);m.scale.set(.16+i%4*.056,.12,.17).multiplyScalar(j.light?.28:j.blast?1.7:1);
   });
  }
 }
 return {hit,update,missile,bullet,panelHit};
}
