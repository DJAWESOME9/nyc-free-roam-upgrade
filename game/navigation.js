'use strict';
// Build once, on the first ground trip. Keep each deck separate from streets
// below it. Only the ends of ramps can merge into a different road.
const cityNetworks=new WeakMap();
function navigationNetwork(city){
 if(cityNetworks.has(city))return cityNetworks.get(city);
 const nodes=[],edges=[],junctions=new Map(),tiles=new Map();
 const key=(i,j)=>i*4096+j;
 function node(x,z,y=0){
  const n={x,z,y,id:nodes.length,links:[]};nodes.push(n);return n;
 }
 function street(x,z){
  const k=x+','+z;
  if(!junctions.has(k))junctions.set(k,node(x,z,upland(x,z)));
  return junctions.get(k);
 }
 function connect(a,b,rate=1,walk=false,dir=0,name="",lane=0){
  if(a===b)return;
  const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
  const edge={a,b,dx,dz,len,rate,walk,dir,name,lane};
  a.links.push(edge);b.links.push(edge);
  if(len<.01)return;
  edges.push(edge);
  for(let i=Math.floor(Math.min(a.x,b.x)/200);i<=Math.floor(Math.max(a.x,b.x)/200);i++)
   for(let j=Math.floor(Math.min(a.z,b.z)/200);j<=Math.floor(Math.max(a.z,b.z)/200);j++){
    const k=key(i,j);if(!tiles.has(k))tiles.set(k,[]);tiles.get(k).push(edge);
   }
 }
 if(city.real){
  for(const r of city.streets)connect(street(r.x1,r.z1),street(r.x2,r.z2),1,r.path,r.dir,manhattanData.names[r.name],
   r.width<4.8?0:r.dir?(r.width>=8?1.65:0):Math.min(2.1,r.width*.23));
 }else{
  for(const [id,blocks] of city.segments){
   const horizontal=id[0]==='x',line=+id.slice(1);
   const corner=v=>street((horizontal?v:line)*154,(horizontal?line:v)*102);
   for(const v of blocks)connect(corner(v),corner(v+1),1,false,0,"",3.8);
  }
  const ends=[],decks=[];
  function deck(points,regional=false){
   let prev,first;
   for(const pt of points){
    if(prev&&pt!==points.at(-1)&&Math.hypot(pt.x-prev.x,pt.z-prev.z)<9)continue;
    const n=node(pt.x,pt.z,pt.y);first??=n;
    if(prev)connect(prev,n,.77);
    if(!regional)decks.push(n);
    prev=n;
   }
   for(const n of [first,prev]){
    const x=Math.round(n.x/154)*154,z=Math.round(n.z/102)*102;
    if(Math.hypot(n.x-x,n.z-z)<=20&&Math.abs(n.y-upland(x,z))<1.6)connect(n,street(x,z));
    if(!regional)ends.push([n,first.id,prev.id]);
   }
  }
  for(const r of city.rampPaths)deck(r.points,r.regional);
  for(const b of city.bridges){
   const steps=(b.x2-b.x1)/11;
   deck(Array.from({length:steps+1},(_,i)=>{
    const x=b.x1+i*11;return {x,z:b.z,y:b.heightAt(x)};
   }));
  }
  for(const t of hudsonTunnels){
   deck(Array.from({length:61},(_,i)=>{
    const x=mix(t.west,t.east,i/60);return {x,z:t.z,y:tunnelFloor(t,x)};
   }));
  }
  const {x,start,end}=islandRamp;
  deck(Array.from({length:21},(_,i)=>{
   const z=mix(start-7,end,i/20);return {x,z,y:rampHeight(x,z)};
  }));
  const rampEnd=decks.at(-1);
  for(const x of [1078,1232])connect(rampEnd,street(x,end));
  for(const [n,lo,hi] of ends){
   let best=13,join;
   for(const m of decks){
    if(m.id>=lo&&m.id<=hi||Math.abs(n.y-m.y)>2.1)continue;
    const d=Math.hypot(n.x-m.x,n.z-m.z);
    if(d<best){best=d;join=m}
   }
   if(join)connect(n,join);
  }
 }
 function snap(pos,foot,heading){
  let best=Infinity,hit;
  function test(e){
   if(e.walk&&!foot)return;
   const {a,b,dx,dz,len}=e;
   const t=clamp(((pos.x-a.x)*dx+(pos.z-a.z)*dz)/(len*len),0,1);
   const x=a.x+t*dx,z=a.z+t*dz,dy=pos.y==null?0:pos.y-mix(a.y,b.y,t);
   const alignment=heading?(dx*heading.x+dz*heading.z)/len:0;
   const score=(x-pos.x)**2+(z-pos.z)**2+9*dy*dy+
    (heading?36*(1-Math.abs(alignment)):0);
   if(score<best){best=score;hit={x,z,y:mix(a.y,b.y,t),e,t}}
  }
  const u=Math.floor(pos.x/200),v=Math.floor(pos.z/200);
  for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++)
   for(const e of tiles.get(key(i,j))||[])test(e);
  if(best>40000)for(const e of edges)test(e);
  return hit;
 }
 // Reverse Dijkstra. After a turn or a missed exit, the player can take a
 // new shortest path from either end of their current segment immediately.
 function plan(dest,foot){
  // Liberty Island has no road link. Don't direct motorists through the harbor.
  if(!city.real&&Math.hypot(dest.x+880,dest.z-2870)<90)return ()=>null;
  const goal=snap(dest,foot);
  if(!goal)return ()=>null;
  const cost=new Float64Array(nodes.length).fill(Infinity),next=new Int32Array(nodes.length).fill(-1);
  const heap=[],weight=e=>foot?1:e.rate;
  function offer(n,d,to=-1){
   if(d>=cost[n.id])return;
   cost[n.id]=d;next[n.id]=to;
   let i=heap.length;
   while(i&&heap[(i-1)>>1].d>d){heap[i]=heap[(i-1)>>1];i=(i-1)>>1}
   heap[i]={n,d};
  }
  const end=goal.e,span=end.len*weight(end);
  // Reverse search: only predecessors that can legally approach the goal.
  if(foot||end.dir>=0||goal.t===0)offer(end.a,goal.t*span);
  if(foot||end.dir<=0||goal.t===1)offer(end.b,(1-goal.t)*span);
  while(heap.length){
   const {n,d}=heap[0],tail=heap.pop();
   if(heap.length){
    let i=0;
    while(2*i+1<heap.length){
     let j=2*i+1;if(j+1<heap.length&&heap[j+1].d<heap[j].d)j++;
     if(heap[j].d>=tail.d)break;
     heap[i]=heap[j];i=j;
    }
    heap[i]=tail;
   }
   if(d!==cost[n.id])continue;
   for(const e of n.links)if(foot||!e.walk&&(n===e.a?e.dir<=0:e.dir>=0))offer(n===e.a?e.b:e.a,d+e.len*weight(e),n.id);
  }
  return (pos,heading,guided=false)=>{
   const start=snap(pos,foot,heading);
   if(!start||Math.hypot(start.x-pos.x,start.z-pos.z)>220)return null;
   const path=[start],e=start.e;
   if(e!==end||!foot&&e.dir*(goal.t-start.t)<0){
    const size=e.len*weight(e);
    const viaA=foot||e.dir<=0||start.t===0?cost[e.a.id]+size*start.t:Infinity;
    const viaB=foot||e.dir>=0||start.t===1?cost[e.b.id]+size*(1-start.t):Infinity;
    if(!isFinite(Math.min(viaA,viaB)))return null;
    const forward=heading?(e.dx*heading.x+e.dz*heading.z)/e.len:0;
    // Prefer continuing to a legal turn over a quick U-turn.
    const changeDirection=90;
    const towardA=viaA+Math.max(0,forward)*changeDirection;
    const towardB=viaB+Math.max(0,-forward)*changeDirection;
    let i=towardA<towardB?e.a.id:e.b.id;
    for(;i>=0;i=next[i])path.push(nodes[i]);
   }
   // Keep the final road segment for GPS arrival cues.
   if(!guided&&Math.hypot(pos.x-dest.x,pos.z-dest.z)<=Math.hypot(goal.x-dest.x,goal.z-dest.z)+3)return null;
   path.push(goal);return path;
  };
 }
 cityNetworks.set(city,plan);return plan;
}

function navigatorFor(city,p){
 let network,plan,lastDest,lastMode,lastX,lastZ,lastY,lastYaw,route;
 return dest=>{
  const yaw=p.mode===1?p.yaw:null;
  const sameHeading=yaw===lastYaw||Math.cos(yaw-lastYaw)>.995;
  if(lastDest===dest&&lastMode===p.mode&&sameHeading&&Math.hypot(p.x-lastX,p.z-lastZ,p.y-lastY)<.6)return route;
  if(lastDest!==dest||lastMode!==p.mode){
   lastDest=dest;lastMode=p.mode;
   plan=p.mode===2?null:(network??=navigationNetwork(city))(dest,p.mode===0);
  }
  lastX=p.x;lastZ=p.z;lastY=p.y;lastYaw=yaw;
  const heading=Number.isFinite(yaw)?{x:Math.sin(yaw),z:-Math.cos(yaw)}:null;
  const here={x:p.x,z:p.z},path=plan?.(p,heading,true);
  const points=[here,...(path||[]),dest];
  const arrival=path?.at(-1);
  let remaining=0,roadDistance=0,turn='',turnAt=0,streetName='',currentStreet='',course,previousAngle,previousStreet;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
   remaining+=len;
   if(i===1||i===points.length-1||len<.01)continue;
   const link=a.links?.find(e=>e.a===b||e.b===b)||a.e||b.e;
   const name=link?.name||'',angle=Math.atan2(dx,-dz);
   if(course==null){course=angle;currentStreet=name}
   else if(!turn){
    const delta=Math.atan2(Math.sin(angle-previousAngle),Math.cos(angle-previousAngle));
    const changingStreet=name&&previousStreet&&name!==previousStreet;
    if(Math.abs(delta)>(changingStreet ? .48 : .82)){
     turn=Math.abs(delta)>2.6?'U-turn':delta>0?'Right':'Left';
     turnAt=roadDistance;streetName=name;
    }
   }
   previousAngle=angle;previousStreet=name;
   roadDistance+=len;
  }
  const finalApproach=!!arrival&&!turn&&roadDistance<(p.mode===0?4:10)&&
   Math.hypot(here.x-arrival.x,here.z-arrival.z)<(p.mode===0?8:16);
  const access=path?.[0];
  const rejoin=!!access&&!finalApproach&&Math.hypot(here.x-access.x,here.z-access.z)>(p.mode===0?9:14);
  let aim=dest;
  if(rejoin)aim=access;
  else if(course!=null&&!finalApproach)aim={x:p.x+Math.sin(course)*10,z:p.z-Math.cos(course)*10};
  route={points,remaining,turn,turnAt,streetName,currentStreet,aim,direct:!path,arrival,finalApproach,rejoin};
  return route;
 };
}
function gpsDistance(m){return m>=1000?(m/1000).toFixed(1)+' km':Math.round(m)+' m'}
function drawGPS(g,route,ox,oz,k,mini=false){
 const {points,direct}=route,scale=mini?11:6;
 g.save();g.lineCap='round';g.lineJoin='round';
 function line(start,end,dashed){
  g.setLineDash(dashed?[scale*.5,scale*1.45]:[]);
  g.beginPath();
  for(let i=start;i<=end;i++)g.lineTo(ox+points[i].x*k,oz+points[i].z*k);
  g.strokeStyle='#082839';g.lineWidth=scale+5;g.stroke();
  g.strokeStyle='#53ffce';g.lineWidth=scale;g.stroke();
 }
 const last=points.length-1;
 if(direct)line(0,last,true);
 else{line(0,last-1,false);line(last-1,last,true)}
 g.setLineDash([]);
 const x=ox+points[last].x*k,y=oz+points[last].z*k;
 g.beginPath();g.arc(x,y,scale*1.5,0,TAU);g.fillStyle='#092432';g.fill();
 g.strokeStyle='#53ffce';g.lineWidth=scale*.64;g.stroke();
 g.beginPath();g.arc(x,y,scale*.56,0,TAU);g.fillStyle='#fff';g.fill();
 if(mini){
  for(let i=1;i<=last;i++){
   const a=points[i-1],b=points[i],bx=ox+b.x*k-210,by=oz+b.z*k-210;
   if(Math.hypot(bx,by)<178)continue;
   const dx=(b.x-a.x)*k,dy=(b.z-a.z)*k,h=Math.hypot(dx,dy);
   if(h<.01)continue;
   const along=(bx*dx+by*dy)/h,back=along-Math.sqrt(Math.max(0,178**2-bx*bx-by*by+along**2));
   g.translate(210+bx-back*dx/h,210+by-back*dy/h);g.rotate(Math.atan2(dy,dx));
   g.beginPath();g.moveTo(13,0);g.lineTo(-9,-13);g.lineTo(-9,13);g.closePath();
   g.fillStyle='#53ffce';g.fill();g.strokeStyle='#092432';g.lineWidth=4;g.stroke();break;
  }
 }
 g.restore();
}
function gpsControls(content,p,actions,close){
 const bar=content.querySelector('.travelmode'),label=document.createElement('span');
 bar.replaceChildren(label);bar.classList.add('gpsControls');
 label.textContent=p.jobGPS?'Shift route':p.destination?'GPS active':'Select a destination';
 if(p.destination&&!p.jobGPS){
  const clear=document.createElement('button');clear.textContent='Clear route';
  clear.onclick=()=>{actions.clearGPS();close()};bar.append(clear);
 }
}
