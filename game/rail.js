'use strict';
const railLines=[
 ['1 · Broadway',0xe53935,3,[['South Ferry',0,20],['Chambers St',-2,10],['14 St',-2,0],['Penn Station',-2,-10],['Times Square',-1,-14],['Columbus Circle',-2,-21],['72 St',-3,-24],['96 St',-4,-30],['125 St',-3,-39],['Uptown',-2,-42]]],
 ['6 · Lexington',0x279456,3,[['Brooklyn Bridge',1,10],['Canal St',1,6],['Union Square',1,0],['23 St',2,-5],['Grand Central',2,-14],['59 St',3,-21],['86 St',3,-28],['Harlem',3,-39]]],
 ['A · Eighth Ave',0x2861da,3,[['Far Rockaway',63,45],['Beach 67 St',53,46],['Broad Channel',44,38],['Howard Beach',47,14],['Aqueduct',47,10],['Ozone Park',45,7],['Euclid Av',40,14],['Broadway Junction',35,12],['Utica Av',29,14],['Nostrand Av',26,14],['Jay St–MetroTech',14,14],['High St',12,12],['Fulton St',0,12],['West 4 St',-3,4],['Penn Station',-2,-10],['Port Authority',-2,-14],['Columbus Circle',-2,-21],['Cathedral Pkwy',-3,-34],['Washington Heights',-2,-42]]],
 ['Metro-North · Hudson',0x53aafa,12,[['Grand Central',2,-14],['Harlem',3,-39],['Yankees',0,-47],['Riverdale',0,-60],['Yonkers',0,-72],['Tarrytown',0,-100]]],
 ['Metro-North · Harlem',0x2869c9,12,[['Grand Central',2,-14],['Harlem',3,-39],['Fordham',6,-53],['Woodlawn',6,-63],['Mount Vernon',6,-70],['Scarsdale',6,-84],['White Plains',6,-94]]],
 ['Metro-North · New Haven',0xd64b55,16,[['Grand Central',2,-14],['Harlem',3,-39],['Pelham Bay',15,-57],['New Rochelle',15,-74],['Harrison',15,-88],['Rye',20,-87],['Greenwich',29,-99]]],
 ['NJ Transit · Main',0xf28c36,11,[['Hoboken Terminal',-13,2],['Secaucus',-21,-3],['Hackensack',-27,-34],['Paramus',-31,-47],['Ridgewood',-31,-57],['Allendale',-31,-72],['Mahwah',-31,-87]]],
 ['NJ Transit · Northeast Corridor',0xb05ace,9,[['Penn Station',-2,-10],['Secaucus',-21,-3],['Newark Penn',-28,2],['Newark Airport',-29,20]]],
 ['7 · Flushing',0x9d43bc,3,[['Hudson Yards',-4,-11],['Times Square',-1,-14],['Grand Central',2,-14],['Vernon Blvd',11,-14],['Court Sq',15,-15],['Queensboro Plaza',17,-17],['Sunnyside',23,-12],['Woodside',27,-14],['Jackson Heights',31,-12],['Junction Blvd',32,-17],['Mets–Willets Point',29,-26],['Flushing–Main St',35,-26]]],
 ['E · Queens Blvd',0x2861da,3,[['World Trade Center',-2,14],['Canal–Hudson',-2,6],['West 4 St',-3,4],['Penn Station',-2,-10],['Port Authority',-2,-14],['Lexington Av–53 St',3,-18],['Court Sq',15,-15],['Queens Plaza',18,-16],['Jackson Heights',31,-12],['Forest Hills',42,-9],['Kew Gardens',46,-5],['Briarwood',50,-6],['Jamaica Station',55,-2],['Jamaica Center',56,-2]]],
 ['F · Queens & Brooklyn',0xf47c21,3,[['Jamaica–179 St',58,-5],['Briarwood',50,-6],['Kew Gardens',46,-5],['Forest Hills',42,-9],['Jackson Heights',31,-12],['Queens Plaza',18,-16],['Roosevelt Island',7,-20],['Lexington–63 St',3,-22],['Rockefeller Center',0,-17],['Herald Square',-1,-10],['West 4 St',-3,4],['Delancey St',3,6],['Jay St–MetroTech',14,14],['Carroll St',13,20],['Smith–9 St',12,23],['7 Av',17,26],['Church Av',20,30],['Kings Hwy',25,36],['Coney Island',16,44]]],
 ['L · Canarsie',0x97999c,3,[['8 Av–14 St',-2,0],['Union Square',1,0],['Bedford Av',13,2],['Lorimer St',16,2],['Graham Av',19,2],['Grand St',23,3],['Morgan Av',25,5],['Myrtle–Wyckoff',29,6],['Broadway Junction',35,12],['Livonia Av',35,19],['Canarsie',38,25]]],
 ['Q · Brighton',0xf3be22,3,[['96 St–2 Av',5,-30],['86 St–2 Av',5,-28],['Lexington–63 St',3,-22],['Times Square',-1,-14],['Herald Square',-1,-10],['Union Square',1,0],['Canal St',1,6],['DeKalb Av',16,14],['Atlantic Av–Barclays',16,18],['Prospect Park',28,18],['Beverley Rd',26,25],['Kings Hwy–Brighton',28,34],['Sheepshead Bay',31,40],['Brighton Beach',28,43],['Coney Island',16,44]]],
 ['2 · Eastern Parkway',0xe53935,3,[['Times Square',-1,-14],['Penn Station',-2,-10],['14 St',-2,0],['Chambers St',-2,10],['Fulton St',0,12],['Clark St',12,14],['Borough Hall',14,15],['Atlantic Av–Barclays',16,18],['Grand Army Plaza',29,15],['Brooklyn Museum',31,16],['Franklin Av',26,17],['Flatbush Av–Brooklyn College',29,28]]],
 ['G · Crosstown',0x74aa31,3,[['Court Sq',15,-15],['Greenpoint Av',20,-6],['Nassau Av',19,-3],['Lorimer St',16,2],['Myrtle–Willoughby',20,9],['Bedford–Nostrand',23,12],['Hoyt–Schermerhorn',15,15],['Carroll St',13,20],['Smith–9 St',12,23],['7 Av',17,26],['Church Av',20,30]]],
 ['AirTrain JFK',0x00bfc7,9,[['Jamaica Station',55,-2],['Federal Circle',55,19],['JFK Terminal 4',55,24]]]
].map(([name,color,fare,stops],id)=>({name,color,fare,id,stops:stops.map(([name,i,j])=>({name,x:i*154,z:j*102}))}));
const stations=[];
for(const l of railLines)for(const [index,s] of l.stops.entries()){
 let stop=stations.find(a=>a.x===s.x&&a.z===s.z);
 if(!stop){
  stop={...s,lines:[],category:'rail',fresh:true,area:'',views:[[s.x+10,s.z+5,Math.PI,-.08],[s.x,s.z+4,Math.PI/2],[s.x,s.z+112,0,.5,134]]};
  stations.push(stop);
 }
 stop.lines.push({l,index});stop.area=stop.lines.map(a=>a.l.name).join(' / ');
}
if(!realNY)destinations.push(...stations);
function cityLabel(parent,text,x,y,z,color='#143443',width=7){
 // Half size on phones: well over a hundred of these labels exist.
 const small=matchMedia('(pointer:coarse)').matches?.5:1,canvas=document.createElement('canvas');canvas.width=512*small;canvas.height=96*small;
 const c=canvas.getContext('2d');c.scale(small,small);c.fillStyle=color;c.fillRect(0,0,512,96);
 c.fillStyle='#fff';c.font='bold 47px Arial';c.textAlign='center';c.fillText(text,256,65,480);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const mesh=new T.Mesh(new T.PlaneGeometry(width,width*96/512),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));
 mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
function metroRail(scene,city){
 const box=new T.BoxGeometry(),materials=new Map();
 function part(parent,x,y,z,w,h,d,c){
  if(!materials.has(c))materials.set(c,new T.MeshBasicMaterial({color:c}));
  const m=new T.Mesh(box,materials.get(c));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
 }
 const dark=0x182637,metal=0x8795a4;
 for(const s of stations){
  const x=s.x+12,z=s.z+13,y=city.ground(x,z,upland(x,z));
  const group=new T.Group();scene.add(group);s.group=group;
  // The stairs are offset from the line's center point under the intersection.
  s.staff={x,z:z-4,y,name:s.name,lines:s.lines};
  for(const k of [-1,1]){
   part(group,x+k*2,y+1.75,z,.14,3.5,.14,dark);
   part(group,x+k*2,y+1,z+2,.15,.18,4,0x307469);
   part(group,x+k*2,y+3.9,z,.5,.5,.5,0x8ef4bb);
  }
  part(group,x,y+.09,z+2,4,.17,4,dark);
  for(let k=0;k<6;k++)part(group,x,y+.19,z+.4+k*.65,3.8,.035,.1,metal);
  const label=cityLabel(group,'↘  '+s.name,x,y+3,z,'#133d43',5.8);label.rotation.y=Math.PI;
 }
 const tunnel=new T.Scene();tunnel.background=new T.Color(0x090f18);tunnel.fog=new T.Fog(0x090f18,12,110);
 const lining=new T.Group();tunnel.add(lining);
 for(const k of [-1,1]){
  part(lining,k*4,2,0,.4,8,280,0x283543);
  part(lining,k*.88,0,0,.14,.16,280,metal);
 }
 part(lining,0,-.18,0,8,.28,280,0x18222b);part(lining,0,5.7,0,8,.25,280,dark);
 for(let i=-12;i<12;i++){
  for(const k of [-1,1])part(lining,k*3.7,2,i*10,.14,6,.28,0x435161);
  part(lining,0,5.4,i*10,1,.18,3,0xffe9ae);
  for(let a=0;a<5;a++)part(lining,0,-.02,i*10+a*2,3,.08,.3,0x483936);
 }
 const trains=railLines.map(l=>{
  const group=new T.Group(),cars=[];
  for(let i=0;i<4;i++){
   const z=i*16;
   part(group,0,1.86,z,3.33,3.12,15.6,0xbac5cf);
   part(group,0,3.46,z,3.1,.22,15.4,metal);
   for(const side of [-1,1]){
    part(group,side*1.68,1.23,z,.06,.44,15.5,l.color);
    for(let j=-3;j<=3;j++)part(group,side*1.69,2.44,z+j*2,.08,1.05,1.42,j%3?0x263a51:0xffdc91);
    for(const k of [-1,1])part(group,side*1.32,.35,z+k*5,.36,.7,2.5,dark);
    part(group,side*1.19,1.14,z-7.86,.42,.31,.12,0xffeda4);
   }
   part(group,0,2.5,z-7.84,2.92,1.4,.14,dark);
   part(group,0,2.3,z+7.84,2.92,1.26,.14,dark);
  }
  scene.add(group);group.visible=false;
  const legs=[];
  for(let i=1;i<l.stops.length;i++){
   const a=l.stops[i-1],b=l.stops[i],length=Math.hypot(a.x-b.x,a.z-b.z);
   const shuttle=l.name==='AirTrain JFK';
   const open=a.x===b.x&&(shuttle||l.id===6||l.id>=3&&a.z<=-4650);
   const y=upland(a.x,a.z)+(shuttle?29:18);
   const leg={a,b,length,open,y,duration:Math.max(7,length/52)};legs.push(leg);
   if(!open)continue;
   const span=new T.Group();scene.add(span);leg.span=span;
   const mid=(a.z+b.z)/2;
   part(span,a.x,y-.7,mid,4.5,1.2,length,0x677685);
   for(const k of [-1,1])part(span,a.x+k*.92,y,mid,.2,.15,length,0xc1cfda);
   for(let z=Math.min(a.z,b.z)+51;z<Math.max(a.z,b.z);z+=102){
    for(const k of [-1,1])part(span,a.x+10.7*k,y-(shuttle?14.5:9),z,.8,shuttle?29:18,.9,metal);
    part(span,a.x,y-1.5,z,22,1.3,.95,metal);
   }
   if(!shuttle)part(span,a.x+4.4,y+.3,a.z,5,.6,65,0xaaa594);
   if(!shuttle)part(span,a.x+2.36,y+.62,a.z,.38,.06,65,0xffc93e);
  }
  if(l.name==='AirTrain JFK'){
   for(const a of l.stops){
    const g=new T.Group();scene.add(g);
    part(g,a.x+4.4,29.3,a.z,5,.6,57,0xabb9bd);
    part(g,a.x+2.36,29.62,a.z,.38,.06,57,0xffc93e);
    for(const z of [-20,-10,0,10,20])part(g,a.x+6.6,31.2,a.z+z,.32,4.6,.32,metal);
    part(g,a.x+4.4,33.7,a.z,6,.47,50,0x24a7aa);
    part(g,a.x+12,14.6,a.z+18,4,29.2,4,0x668692);
    part(g,a.x+10,29.3,a.z+18,8,.55,4.2,0xaabcc9);
    const name=cityLabel(g,'AirTrain  •  '+a.name,a.x+12,4.5,a.z+15.9,'#006f70',7);name.rotation.y=PI;
   }
  }
  return {group,legs,shuttle:l.name==='AirTrain JFK'};
 });
 const cabin=new T.Group(),platform=new T.Group();
 const riders=[];
 cabin.add(new T.HemisphereLight(0xfff7e9,0xbedafa,1.65));
 const steel=0xbac6cd;
 part(cabin,0,.75,0,3.32,.18,16,0x485362);
 part(cabin,0,3.31,0,3.32,.18,16,0xb9c0c4);
 for(const side of [-1,1]){
  part(cabin,0,2,side*7.92,3.32,2.55,.1,steel);
  part(cabin,0,1.9,side*7.85,1.1,2.18,.1,0x778790);
  part(cabin,0,2.27,side*7.78,.8,.93,.05,0x1c3443);
  part(cabin,side*1.59,1.31,0,.13,1,16,steel);
  part(cabin,side*1.59,2.99,0,.13,.54,16,steel);
  part(cabin,side*.81,3.18,0,.25,.075,15.8,0xfffbe4);
  part(cabin,side*.94,2.9,0,.035,.035,15.8,0x73828a);
  for(let i=-3;i<=3;i++){
   const z=i*2;
   part(cabin,side*1.59,2.25,z-1,.14,1,.49,steel);
   if(i%3!==0){
    part(cabin,side*1.31,1.21,z,.52,.16,1.95,0x27649d);
    part(cabin,side*1.48,1.51,z,.14,.56,1.95,0x4485b6);
    for(let j=-1;j<2;j++)part(cabin,side*1.31,1.3,z+j*.64,.51,.025,.03,0x1e4e7c);
   }else{
    part(cabin,side*1.52,1.98,z,.1,2.23,.076,0x3f535e);
    part(cabin,side*.94,1.88,z+.85,.048,2.16,.048,steel);
   }
  }
 }
 for(const [i,x,z] of [[2,-.85,1.5],[4,.81,-2.6],[3,-.75,-5.1]]){
  const guest=createWalker(i,i%3);guest.position.set(x,.85,z);guest.rotation.y=x>0?-1.3:.7;
  riders.push(guest);cabin.add(guest);
 }
 part(platform,2.75,.35,0,2.02,.79,80,0x898f90);
 part(platform,1.91,.76,0,.23,.04,80,0xffc72f);
 part(platform,3.54,2.63,0,.2,3.8,80,0xb9c6bc);
 part(platform,3.41,2.65,0,.08,.28,80,0x275040);
 for(let i=-3;i<=3;i++){
  part(platform,2.46,2.41,i*10,.19,3.5,.22,0x20513d);
  part(platform,2.66,4.13,i*10,1.9,.16,10,0x4b525b);
  part(platform,2.66,4,i*10,.22,.1,7,0xfffee6);
 }
 const screens=[cityLabel(cabin,'',0,2.98,-7.71,'#101b29',2.36),cityLabel(platform,'',3.32,2.51,-3,'#101b29',4.2)];
 screens[1].rotation.y=-PI/2;
 let trip=null,displayName='';
 function passenger(r,a,b,k,leg,camera){
  const open=leg.open,space=open?scene:tunnel;
  if(cabin.parent!==space)space.add(cabin,platform);
  cabin.visible=r.view===1;
  cabin.position.copy(r.train.group.position);cabin.rotation.y=r.train.group.rotation.y;
  const offset=leg.length*(k<.5?k:k-1);
  platform.visible=!open&&Math.abs(offset)<48;
  platform.position.set(0,0,offset);
  const current=k>.5?b:a,name=r.l.name+'   •   '+b.name;
  if(displayName!==name+current.name){
   displayName=name+current.name;
   screens.forEach((o,i)=>{
    const tex=o.material.map,c=tex.image.getContext('2d');
    c.fillStyle='#101b29';c.fillRect(0,0,512,96);c.fillStyle=i?'white':'#ffcc57';c.fillText(i?current.name:name,256,64,482);tex.needsUpdate=true;
   });
  }
  if(!cabin.visible)return;
  riders.forEach((o,i)=>o.userData.update(r.clock+i,0,0));
  const step=open?Math.sign(a.z-b.z):1;
  camera.position.set(cabin.position.x,cabin.position.y+2.36+.012*Math.sin(k*240),cabin.position.z+step*5.5);
  camera.lookAt(cabin.position.x,cabin.position.y+1.99,cabin.position.z-step*2);
 }

 function ambient(t,p){
  for(const s of stations)s.group.visible=Math.hypot(s.x-p.x,s.z-p.z)<360;
  for(const train of trains){
   const {group,legs}=train;
   for(const l of legs)if(l.span)l.span.visible=Math.abs(l.a.x-p.x)<1600&&Math.min(l.a.z,l.b.z)<p.z+1900&&Math.max(l.a.z,l.b.z)>p.z-1900;
   if(trip?.train===train)continue;
   const cycle=legs.reduce((v,l)=>v+l.duration+6,0);
   const reverse=train.shuttle&&Math.floor(t/cycle)%2===1;
   let u=reverse?cycle-t%cycle-1e-5:t%cycle;
   const leg=legs.find(l=>{if(u<l.duration+6)return true;u-=l.duration+6});
   group.visible=!!leg?.span?.visible;
   if(group.visible){const f=clamp((u-3)/leg.duration,0,1);group.position.set(leg.a.x,leg.y,mix(leg.a.z,leg.b.z,f));group.rotation.y=(leg.b.z>leg.a.z)!==reverse?PI:0}
  }
 }
 function board(l,start,end){
  const train=trains[l.id];trip={l,train,index:start,end,dir:Math.sign(end-start),clock:0,view:0};return trip;
 }
 function ride(dt,camera,renderer){
  const r=trip,{train,l,index,dir}=r;
  const leg=train.legs[Math.min(index,index+dir)],a=l.stops[index],b=l.stops[index+dir];
  r.clock+=dt;
  const f=clamp((r.clock-1.5)/leg.duration,0,1),k=r.cab?clamp(r.cab.distance/leg.length,0,1):f*f*(3-2*f);
  const x=mix(a.x,b.x,k),z=mix(a.z,b.z,k),m=train.group;
  camera.fov=62;camera.updateProjectionMatrix();
  if(leg.open){
   const heading=Math.sign(a.z-b.z);
   if(m.parent!==scene)scene.add(m);
   m.visible=r.view!==1;m.rotation.y=heading<0?Math.PI:0;m.position.set(x,leg.y,z);
   if(r.view){camera.position.set(x,leg.y+3.95,z-heading*8);camera.lookAt(x,leg.y+3,z-heading*55)}
   else{camera.position.set(x+10,leg.y+9,z+heading*25);camera.lookAt(x,leg.y+2,z)}
   passenger(r,a,b,k,leg,camera);renderer.render(scene,camera);
  }else{
   if(m.parent!==tunnel)tunnel.add(m);
   m.visible=!r.view;m.rotation.y=0;m.position.set(0,0,0);
   lining.position.z=(k*leg.length)%10;
   camera.position.set(r.view?0:2.8,r.view?2.6:4.5,r.view?-8:6);camera.lookAt(0,2,-18);
   passenger(r,a,b,k,leg,camera);renderer.render(tunnel,camera);
  }
  if(!r.cab&&r.clock>=leg.duration+2.5){r.index+=dir;r.clock=0}
  return {x,z,next:b.name,progress:f,done:r.index===r.end};
 }
 function exit(){cabin.removeFromParent();platform.removeFromParent();const m=trip.train.group;m.visible=false;scene.add(m);trip=null}
 return {ambient,board,ride,exit};
}
