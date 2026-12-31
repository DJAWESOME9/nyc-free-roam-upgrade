// Each cross-section drives both the pavement mesh and tyre contact.
function buildHighways(M,rampPaths,colliders,rails,scene,flush){
 // Use the actual curved deck edges for both the visible and physical wall.
 function wall(a,b,marked){
  const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
  if(length<.001)return;
  const y=a[1]+upland(a[0],a[2]),Y=b[1]+upland(b[0],b[2]);
  rails.push({x:(a[0]+b[0])/2,z:(a[2]+b[2])/2,w:.16,d:length/2+.025,
   base:Math.min(y,Y)-.12,h:Math.max(y,Y)+1.13,rail:true,u:dz/length,v:-dx/length});
  const edge=(pt,h)=>[pt[0],pt[1]+h,pt[2]];
  M.quad(a,b,edge(b,.94),edge(a,.94),0xaaa89f,-105);
  M.quad(edge(a,.94),edge(b,.94),edge(b,1.13),edge(a,1.13),marked?0xffba28:0xe4e7e4,marked?-6:-1);
 }
 const segments=[];
 const junctionX=-3234,splitZ=318,radius=90;
 const connector='Route 4 / I-95 ramps';
 // Intersection of the outside bend and the north edge of Route 4.
 const throat=radius-Math.sqrt((radius+8)**2-(radius-8)**2);
 function route(name,points,width=8,regionalPath=null){
  let samples=regionalPath;
  if(!samples){
   const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)),false,'centripetal');
   samples=path.getSpacedPoints(Math.ceil(path.getLength()/3));
  }
  const regional=!!regionalPath;
  rampPaths.push({name,points:samples,regional});
   const centers={
    'GWB interchange':[.22,.79],'I-95':[.19,.46,.73],'West Side Highway':[.32,.64],
    'Brooklyn–Queens Expressway':[.39,.76],'Route 4':[.24,.62],
    'Route 4 · Bayonne':[.23,.51,.83],'New Jersey tunnel approach':[.48]
   }[name]||[];
  let prev;
  for(let i=0;i<samples.length;i++){
   const p=samples[i],d=samples[Math.min(i+1,samples.length-1)].clone().sub(samples[Math.max(0,i-1)]),l=Math.hypot(d.x,d.z);
   const point=(k,h)=>{const x=p.x-d.z/l*k,z=p.z+d.x/l*k;return [x,p.y+h-upland(x,z),z]};
   const section=[-width,-.12,.12,width].map(k=>point(k,0));
   const progress=i/(samples.length-1);
   const distance=centers.reduce((d,k)=>Math.min(d,Math.abs(progress-k)*(samples.length-1)*3),Infinity);
   const gap=distance<16;
   if(prev){
    const lower=a=>[a[0],a[1]-1.15,a[2]];
    for(const n of [0,3])M.quad(prev[n],section[n],lower(section[n]),lower(prev[n]),0x97958c,-105);
    M.quad(lower(prev[0]),lower(prev[3]),lower(section[3]),lower(section[0]),0x77766f,-105);
    // Lane quads run from the outer edge inwards, so the shader can place edge lines.
    const lane=width-.12;
    M.quad(prev[0],section[0],section[1],prev[1],0x55585b,-104,3,lane);
    M.quad(prev[1],section[1],section[2],prev[2],0xf2c969);
    M.quad(section[3],prev[3],prev[2],section[2],0x55585b,-104,3,lane);
    for(const n of [0,3]){
     const a=prev[n],b=section[n];
     const midpointZ=(a[2]+b[2])/2;
     const bqeTurn=name==='Brooklyn–Queens Expressway'&&n===0&&[714,1224].some(z=>Math.abs(midpointZ-z)<19);
     const bridgeMouth=name==='Manhattan bridge approach'&&p.x<samples[0].x+20;
     const bridgeSeam=name==='Manhattan bridge approach'&&p.x>samples.at(-1).x-18;
     const merge=name==='West Side Highway'&&n===0&&[-3271,-2849,-722].some(z=>Math.abs(p.z-z)<24);
     const fork=name==='GWB interchange'&&((progress<.14&&Math.abs(p.z+3060)<16&&
      n===(points[2][2]<-3060?3:0))||progress>.95);
     const offset=Math.abs((a[0]+b[0])/2-junctionX);
     const outer=name===connector&&n===(points.at(-1)[0]>junctionX?3:0);
     // Suppress only the edges inside the shared fork and merge pavement.
     const overlap=outer&&(((a[0]+b[0])/2-junctionX)*(points.at(-1)[0]-junctionX)<0||(a[2]+b[2])/2>=400);
     const junction=overlap||name==='Route 4'&&((n===0&&offset>=throat-1&&offset<radius+1)||(n===3&&Math.abs(p.x+2618)<10))
      ||name==='Route 4 · Bayonne'&&n===0&&Math.abs(p.z-1020)<10;
     if(gap){
      const inset=q=>[q[0]+(n===0?-1:1)*d.z/l*.55,q[1]+.06,q[2]+(n===0?1:-1)*d.x/l*.55];
      M.quad(a,b,inset(b),inset(a),i%2?0xffb51b:0x252528,-6);
     }else if(!bqeTurn&&!bridgeMouth&&!bridgeSeam&&!merge&&!fork&&!junction)wall(a,b,distance<24);
    }
    segments.push({a:samples[i-1],b:p,width,name,gap,regional});
   }
   if(!regional&&i%24===12&&p.y-upland(p.x,p.z)>4){
    for(const sign of [-1,1]){
     const [x,h,z]=point(sign*(width-1),-.25);
     const inRoad=Math.abs(x-Math.round(x/DX)*DX)<11||Math.abs(z-Math.round(z/DZ)*DZ)<11;
     if(!inRoad||x> -1829&&x< -950){
      M.box(x,-6,z,1.3,h+6,1.6,0xa3a199,-105);
     }
    }
   }
   prev=section;
  }
  if(regional&&M.v.length>390000)flush();
 }
 // Game extension along the gridded rights of way. The T junctions
 // share one elevation, with the through road carrying the far barrier.
 route('Route 4',[[-4466,.03,408],[-4260,14,408],[-4160,14,408],[-3234,14,408],[-2618,14,408],[-2156,14,408]]);
 route('Route 4 · Bayonne',[[-2618,14,416],[-2618,14,1020],[-2618,14,3264],[-2618,14,3672],[-2618,14,3774],[-2618,.03,3978]]);
 route('Jersey City exit',[[-2610,14,1020],[-2430,14,1020],[-2156,.03,1020]]);
 // Tangent quarter circles link both directions without a square turn.
 for(const side of [-1,1]){
  const bend=Array.from({length:33},(_,i)=>{
   const angle=i*PI/64;
   return [junctionX+side*radius*(1-Math.cos(angle)),14+.18*Math.sin(2*angle),splitZ+radius*Math.sin(angle)];
  });
  route(connector,bend);
 }
 route('I-95',[[-3234,14,318],[-3234,14,255],[-3234,14,0],
  [-3234,14,-918],[-3234,14,-2142],[-3234,14,-2244],
  [-3234,60,-2652],[-3234,106,-3060],[-3224,106,-3130],
  [-3190,105,-3157],[-3160,104,-3162],[-3020,98,-3162],[-2810,101,-3162],[-2630,99,-3060],[-2310,104,-3060],[-2010,100,-3060],[-1848,92,-3060]]);
 route('West Side Highway',[[-770,.03,-3366],[-801,10,-3272],[-801,11,-3200],[-801,10,-2856],[-826,10,-2600],[-958,10,-2448],[-958,10,-760],[-958,10,-700],[-958,7,-630],[-924,.03,-510]]);
 for(const side of [-1,1]){
 route('GWB interchange',[[-616,92,-3060],[-570,84,-3060],[-527,76,-3060+side*30],[-530,66,-3060+side*80],[-575,56,-3060+side*105],[-618,47,-3060+side*75],[-620,38,-3060+side*36],[-590,30,-3060+side*16],[-550,24,-3060+side*25],[-531,22,-3060+side*69],[-566,20,-3060+side*128],[-655,16,-3060+side*138],[-710,13,-3060+side*129],[-778,10,-3060+side*155],[-801,10,-3060+side*211]],9);
 }
 route('Brooklyn–Queens Expressway',[[1694,.03,1530],[1694,14,1428],[1694,16,1224],[1694,16,714],[1694,14,306],[1694,.03,102]]);
 for(const [z,x] of [[714,616],[1224,462]]){
 route('Manhattan bridge approach',[[x-154,.03,z],[x-100,5,z],[x,16,z]],10);
 }
 for(const t of hudsonTunnels){
 const holland=t.name==='Holland Tunnel';
 route('New Jersey tunnel approach',[[t.west-308,holland?14:.03,t.z],[t.west-220,holland?14:7,t.z],[t.west-130,11,t.z],[t.west-55,5,t.z],[t.west,.03,t.z]]);
 }
 route('Lincoln Tunnel exit',[[-924,.03,-612],[-907,3,-612],[-903,6,-645],[-924,9,-685],[-958,10,-722]],6);
 route('Mario Cuomo Bridge',[[-1848,92.04,-9180],[-1620,94,-9180],[-990,57,-9180],[-780,21,-9180],[-616,.04,-9180]],10);
 for(const x of [-1520,-1150])for(const s of [-1,1]){
  const z=-9180+s*11;
  M.box(x,-5,z,5,155,4,0xbecbce);
  for(let i=-4;i<=4;i++){
   const X=x+36*i,y=94-(1620+X)*.059;
   M.quad([x,149,z],[x+1,149,z],[X+1,y,z],[X,y,z],0xf1f5fc);
  }
 }
 buildIslandSpans(M,route,colliders);
 for(const [x,name] of [[0,'Macombs Dam Bridge'],[462,'Third Avenue Bridge']]){
  route(name,Array.from({length:21},(_,i)=>[x,.04+4*Math.sin(PI*i/20)**2,-4488+i*5.1]),10);
  for(const s of [-1,1])for(const z of [-4457,-4417]){
   M.box(x+s*9,-4,z,1.7,11,2,0x556972);
   M.box(x+s*9,7,z,2,.4,2.3,0xfbe4ac,-6);
  }
 }
 flush();
 metroRoute(M,scene,route);
 // Index nearby deck samples. Traffic, lamps and physics query this on every update.
 const bins=new Map(),bucket=(i,j)=>i*1024+j;
 for(const s of segments){
  const id=bucket(Math.floor(s.a.x/96),Math.floor(s.a.z/96));
  if(!bins.has(id))bins.set(id,[]);
  bins.get(id).push(s);
 }
 return (x,z,y=Infinity,margin=0)=>{
  let result=null,best=Infinity;
  const range=23+margin;
  for(let i=Math.floor((x-range)/96);i<=Math.floor((x+range)/96);i++)
  for(let j=Math.floor((z-range)/96);j<=Math.floor((z+range)/96);j++)
  for(const s of bins.get(bucket(i,j))||[]){
   if(!margin&&s.name==='New Jersey tunnel approach'&&x> -1848)continue;
   if(!margin&&s.name==='Lincoln Tunnel exit'&&x< -924&&Math.abs(z+612)<10)continue;
   if(Math.abs(x-s.a.x)>23+margin||Math.abs(z-s.a.z)>23+margin)continue;
   const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,f=clamp(((x-s.a.x)*dx+(z-s.a.z)*dz)/(dx*dx+dz*dz),0,1);
   if(s.regional&&!margin&&((f===0&&(x-s.a.x)*dx+(z-s.a.z)*dz<0)||(f===1&&(x-s.b.x)*dx+(z-s.b.z)*dz>0)))continue;
   const d=Math.hypot(x-s.a.x-dx*f,z-s.a.z-dz*f),h=mix(s.a.y,s.b.y,f);
   // A piece that only reaches this spot past its own end must not hold on
   // against the piece actually underneath, or every slope turns into steps.
   const over=Math.abs((x-s.a.x-dx*f)*dx+(z-s.a.z-dz*f)*dz)/Math.hypot(dx,dz);
   const score=y===Infinity?d:d+Math.abs(y-h)*3+(over>.05?6:0);
   if(d<=s.width+margin&&score<best&&(y===Infinity||Math.abs(y-h)<3)){
    best=score;
    result={h,name:s.name,gap:s.gap,regional:s.regional};
   }
  }
  return result;
 };
}


// Lane center at the ramp foot, travel direction on X, and rise per metre.
const extraJumps=[
 [8371,404,1,.32],[5896,-1934,1,.34],[9118,-2240,1,.31],[7029,1628,-1,.3],
 [4866,2248,1,.33],[5328,3064,1,.3],[4866,4186,1,.34],[717, -8164,-1,.28],
 [-4040,-5299,1,.31],[-5491,-6524,1,.33],[2094,-7544,1,.29],[8525,4696,1,.35],
 [-253,-1526,1,.34],[561,-2656,-1,.26],[-561,-2750,1,.3],[253,-922,-1,.27],
 [-517,812,-1,.32],[55,1534,1,.28],[363,-3566,1,.34],
 [-2211,-4,-1,.28],[-2101,-2546,1,.3],[-2519,-3778,-1,.34],
 [-4829,98,-1,.29],[-3795,1024,1,.34],[-4675,2036,-1,.27],
 [2211,-3158,1,.33],[3025,-2860,-1,.27],[4983,-1628,1,.34],
 [3025,-1024,-1,.26],[2211,-302,1,.31],[3795,710,-1,.34],
 [4059,1942,1,.28],[3487,2852,-1,.32],[2519,3166,1,.27],
 [3179,3872,-1,.31],[2827,4390,1,.34],
 [-407,-1730,1,.27],[517,-3056,-1,.3],[511,-3872,-1,.32],
 [693,-4892,1,.31],[1001,-5606,-1,.32],[1617,-5096,1,.29],
 [2387,-2240,1,.29],[3311,-2546,-1,.31],[4543,-2852,1,.32],
 [2387,1432,-1,.28],[3157,2248,1,.3],[4081,3064,-1,.34],
 [-2661,1024,1,.32],[-3927,514,-1,.29],[-5005,-404,1,.3],
 [-2387,4186,-1,.31],[-385,5716,1,.3],[385,5410,-1,.33]
];
for(const [index,area] of [[12,'Times Square'],[19,'Hoboken'],[23,'Newark'],[25,'Astoria'],[30,'Bushwick'],[35,'Coney Island'],[0,'Jamaica'],[2,'Eastern Queens'],[4,'East Brooklyn'],[6,'Sheepshead Bay'],[8,'Bergen'],[10,'New Rochelle'],[11,'Rockaway Beach']]){
 const [x,z,d]=extraJumps[index],yaw=d*PI/2;
 destinations.push({name:area+' Stunt Jump',area:'Stunt ramp · '+(d>0?'Eastbound':'Westbound'),x,z,
  views:[[x-d*20,z-8*d,yaw,-.08],[x-d*96,z,yaw],[x-d*68,z,yaw,.24,34]]});
}
const jumps=[
 [-1870,-1534],[-1870,1016],[-710,-820],[-397,200],
 [1850,918+4],[2210,-1024],[3440,-1832],[4750,-2044],
 [-2700,-3574],[960-154, -1636],[2740,1730],[-2400,710],...extraJumps
];
function buildJumps(M){
 for(const [x,z,d=1,slope=.31] of jumps){
  const pt=(u,v,h=.04)=>[x+d*u,upland(x+d*u,z+v)+h+slope*u,z+v];
  const foot=v=>pt(12,v,-12*slope);
  M.quad(pt(0,-3),pt(0,3),pt(12,3),pt(12,-3),0x393e43);
  for(const side of [-1,1]){
   const v=side*3;
   M.quad(pt(0,v),pt(12,v),foot(v),foot(v),0xf39528);
   M.quad(pt(0,v,.09),pt(12,v,.09),pt(12,v*.92,.09),pt(0,v*.92,.09),0xffe18c,-6);
   for(const u of [2,5,8]){
    M.quad(pt(u,v,.08),pt(u+1,v,.08),pt(u+2.7,0,.08),pt(u+1.7,0,.08),0xffbe36,-6);
   }
  }
  M.quad(pt(12,-3),pt(12,3),foot(3),foot(-3),0x55595a);
 }
}


function highwayTrafficRoutes(paths,bridges){
 const routes=[];
 const named=name=>paths.filter(r=>r.name===name).map(r=>r.points);
 const [west]=named('West Side Highway');
 const [interstate]=named('I-95');
 const [crossroad]=named('Route 4');
 const gwb=bridges.find(b=>b.kind==='gwb');
 const span=[];
 for(let x=gwb.x1;x<=gwb.x2;x+=4)span.push(new T.Vector3(x,gwb.heightAt(x),gwb.z));
 // Keep the same car and lane as it goes from Route 4 through the
 // connector, up I-95 and over the bridge (or back in reverse).
 const feeds=named('Route 4 / I-95 ramps').map((bend,i)=>{
  const end=bend.at(-1);
  const feeder=i===0?crossroad.filter(p=>p.x<end.x-1):crossroad.filter(p=>p.x>end.x+1).reverse();
  return [...feeder,...bend.slice().reverse(),...interstate.slice(1,-1),...span];
 });
 function lane(points,offset){
  return points.map((p,i)=>{
   const d=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]);
   const scale=offset/Math.hypot(d.x,d.z);
   return new T.Vector3(p.x-d.z*scale,p.y,p.z+d.x*scale);
  });
 }
 function add(points,tunnel=false){
  const path=new T.CatmullRomCurve3(points,false,'centripetal');
  path.arcLengthDivisions=points.length*12;
  path.tunnel=tunnel;routes.push(path);
 }
 function both(points,tunnel=false){
  add(lane(points,3),tunnel);
  add(lane(points.slice().reverse(),3),tunnel);
 }
 for(const [i,loop] of named('GWB interchange').entries()){
  const end=loop[loop.length-1];
  const continuation=i===0?west.filter(p=>p.z<end.z-5).reverse():west.filter(p=>p.z>end.z+5);
  const approach=lane(feeds[i],i===0?2:5.7);
  const turn=lane(loop,3);
  // Blend the two eastbound bridge lanes into their separate loops.
  for(let j=0;j<15;j++)turn[j].z+=(i===0?-1:2.7)*(1-j/15);
  add([...approach.slice(0,-1),...turn,...lane(continuation,3)]);
 }
 for(const [i,feed] of feeds.entries())add(lane(feed.slice().reverse(),i===0?5.7:2));
 // Through traffic uses the spare lane on each side of the fork.
 for(const dir of [1,-1]){
  const through=dir===1?crossroad:crossroad.slice().reverse();
  const inner=lane(through,2),outer=lane(through,5.7);
  add(inner.map((pt,i)=>pt.lerp(outer[i],clamp(.5-dir*(pt.x+3234)/60,0,1))));
 }
 for(const name of ['Route 4 · Bayonne','Jersey City exit','Macombs Dam Bridge','Third Avenue Bridge',...islandSpans.map(span=>span.name),'West Side Highway','Brooklyn–Queens Expressway']){
  for(const points of named(name))both(points);
 }
 // Join each approach across its street-level exit so NPCs travel the entire corridor.
 for(const road of metroRoads){
  const line=[];
  for(const section of named(road.name)){
   if(line.length){
    const a=line.at(-1),b=section[0],mid=a.clone().lerp(b,.5);
    mid.y=upland(mid.x,mid.z)+.04;line.push(mid);
   }
   line.push(...section);
  }
  both(line);
  for(const path of routes.slice(-2))path.corridor=road.name;
 }
 for(const path of named('Mario Cuomo Bridge'))both(path);
 const approaches=named('New Jersey tunnel approach');
 for(const [i,t] of hudsonTunnels.entries()){
  const points=approaches[i].slice(0,-1);
  for(let x=t.west;x<t.east;x+=4)points.push(new T.Vector3(x,tunnelFloor(t,x),t.z));
  if(t.name==='Lincoln Tunnel')points.push(...named('Lincoln Tunnel exit')[0]);
  else points.push(new T.Vector3(t.east,0,t.z),new T.Vector3(t.east+90,0,t.z));
  both(points,true);
 }
 return routes;
}

function jerseySigns(M,scene,highway){
 for(const [x,z,yaw,label] of [
  [-3390,408,-PI/2,'←  I-95 North   •   Holland Tunnel  ↑'],
  [-3078,408,PI/2,'↑  Newark   •   I-95 North  →'],
  [-3234,258,PI,'←  Holland Tunnel   •   Newark  →'],
  [-2704,408,-PI/2,'↑  Holland Tunnel   •   Bayonne  →'],
  [-2532,408,PI/2,'←  Bayonne   •   Newark  ↑'],
  [-2618,510,0,'←  Newark   •   Holland Tunnel  →'],
  [-2618,928,PI,'←  Jersey City   •   Bayonne  ↑'],
  [-2618,1112,0,'↑  Route 4   •   Jersey City  →']
 ]){
  const h=highway(x,z).h,a=Math.sin(yaw),b=Math.cos(yaw);
  for(const side of [-1,1])M.box(x+7.8*b*side,h,z-7.8*a*side,.24,6.7,.24,0x757d7e);
  M.box(x,h+5.6,z,Math.abs(b)*16+.2,2.1,Math.abs(a)*16+.2,0x5c6568);
  shopSign(scene,label,x+.15*a,h+6.65,z+.15*b,16,'#09583e',yaw);
 }
}
