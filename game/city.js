'use strict';
const DX=154,DZ=102;
function upland(x,z){
 if(realNY)return 0;
 if(x> -1829||z> -2244)return 0;
 return clamp((-2244-z)/816,0,1)*92;
}
function tunnelAt(x,z){if(realNY)return null;return hudsonTunnels.find(t=>x>=t.west&&x<=t.east&&Math.abs(z-t.z)<10)}
function tunnelFloor(t,x){return -Math.min(24,(x-t.west)*.19,(t.east-x)*.19)}
// Open ramps with parapets lead to a portal, so nothing covered stands above
// the streets that cross at either mouth. Surface codes pick the materials.
function buildTunnel(M,t){
 const count=Math.ceil((t.east-t.west)/18),road=-101,wallTile=-102,concrete=-103;
 const at=i=>t.west+(t.east-t.west)*i/count;
 const covered=i=>i>=0&&i<count&&Math.max(tunnelFloor(t,at(i)),tunnelFloor(t,at(i+1)))<=-9;
 for(let i=0;i<count;i++){
  const x=at(i),X=at(i+1),f=tunnelFloor(t,x),F=tunnelFloor(t,X),roof=covered(i);
  // Open-ramp walls end in a parapet that grows out of the road at the mouth.
  const top=y=>roof?y+8:Math.max(y,Math.min(1.1,-y));
  M.quad([x,f,t.z-10],[X,F,t.z-10],[X,F,t.z+10],[x,f,t.z+10],0x55585b,road,1,20);
  if(roof){
   M.quad([x,f+8,t.z+10],[X,F+8,t.z+10],[X,F+8,t.z-10],[x,f+8,t.z-10],0x8b8d88,concrete,1,20);
   M.box((x+X)/2,(f+F)/2+7.77,t.z,3.4,.16,.55,0xfff0c4,-6);
   for(const s of [-1,1])M.box((x+X)/2,(f+F)/2+7.6,t.z+s*7.4,4.2,.14,.3,0xfff0c4,-6);
  }
  for(const side of [-1,1]){
   const z=t.z+side*10,h=top(f),H=top(F);
   if(h-f<.05&&H-F<.05)continue;
   M.quad([x,f,z],[X,F,z],[X,H,z],[x,h,z],0xd9ddd2,wallTile,1,Math.max(h-f,H-F));
   if(!roof)M.quad([x,h,z-.35],[X,H,z-.35],[X,H,z+.35],[x,h,z+.35],0x8f918c,concrete,1,.7);
  }
  // A concrete headwall closes the gap where the roof begins and ends.
  for(const [open,px,pf,face] of [[!covered(i-1),x,f,-1],[!covered(i+1),X,F,1]])if(roof&&open){
   const low=pf+8,high=Math.max(low+1.2,1.3);
   M.quad([px,low,t.z-10.6],[px,low,t.z+10.6],[px,high,t.z+10.6],[px,high,t.z-10.6],0xb3ada0,concrete,1,high-low);
   M.box(px+face*.12,low,t.z,.3,.55,20.4,0xe0a526,-6);
   M.box(px,high,t.z,.9,.3,21.6,0x6f716d,concrete);
  }
 }
}
function createCity(scene,renderer,atmos) {
 const r=seeded(21284),choose=(a)=>a[Math.floor(r()*a.length)],rr=(a,b)=>a+(b-a)*r();
 const cells=new Map(),streets=[],intersections=[],segments=new Map(),blocks=[],land=[],colliders=[],trees=[],landmarks=[],bridges=[],cast=[],chunks=[];
 const {mat,bake}=cityMaterial(atmos),shops=streetShops(scene,mat,'regional');
 const regional=buildRegionalBlocks(),midtown=buildMidtownBlocks();
 let M=new MeshBatch(),skipCollider=false;
 const {add:breakable,props,update:updateDebris,finish:finishProps}=breakableMeshes(scene,mat,ground);
 const updates=[],groundPaths=[];
 function flush(batch=M){
  for(let n=0;n<batch.v.length;n+=12)batch.v[n+1]+=upland(batch.v[n],batch.v[n+2]);
  const mesh=batch.finish(scene,mat);
  if(mesh){cast.push(mesh);chunks.push(mesh)}
 }
 // Keep procedural generation in its original order while grouping nearby
 // geometry for view culling. Flush older tiles to bound build-time memory.
 const tiles=new Map();
 function cityTile(x,z){
  const key=Math.floor(x/308)+','+Math.floor(z/306);
  let batch=tiles.get(key);
  if(batch){
   tiles.delete(key);
   if(batch.v.length>420000)flush(batch);
  }else{
   if(tiles.size===48){
    const [oldest,oldBatch]=tiles.entries().next().value;
    flush(oldBatch);tiles.delete(oldest);
   }
   batch=new MeshBatch();
  }
  tiles.set(key,batch);
  return batch;
 }
 function flushTiles(){
  for(const batch of tiles.values())flush(batch);
  tiles.clear();
 }
 function cell(i,j,area,park=false){const c={i,j,x:i*DX,z:j*DZ,area,park};cells.set(i+','+j,c);blocks.push(c)}
 function has(i,j){return cells.has(i+','+j)}
 function isPark(i,j){return cells.get(i+','+j)?.park}
 for(let j=-43;j<21;j++){
  let l=j>=20?-1:j>=18?-2:j>=15?-3:j>=8?-4:j>=-2?-5:j>=-24?-6:-5;
  let e=j>=20?1:j>=18?2:j>=13?3:j>=10?3:j>=6?4:j>=3?5:j>=-24?6:j>=-36?5:4;
  for(let i=l;i<e;i++){
   const park=(i>=-2&&i<=1&&j>=-34&&j<-21)||j>=20||(j==4&&i==-1)||(j==-5&&i==1)||(j==11&&i==1)||(j==-16&&i==-1)||(j>=14&&i==l&&j<17);
   cell(i,j,'manhattan',park)
  }
 }
 for(let j=-39;j<36;j++) {
  const l=j>=21?10:j>=4?11:j>=-11?10:11;
  for(let i=l;i<21;i++)cell(i,j,'east',(i==l&&(j>12&&j<18||j==-4||j==-5))||(i==14&&j==-12)||(i==16&&j==27));
  for(let i=-21;i< -12;i++)cell(i,j,'jersey',i===-13&&(j>=5&&j<=7||j===-19||j===-30)||i===-17&&j===-36);
 }
 for(let j=-33;j<=-17;j++)for(let i=21;i<37;i++)cell(i,j,'queens',j>=-24&&i>=28&&i<=31);
 for(let j=-23;j<=-17;j++)cell(7,j,'island',false);
 for(let j=3;j<36;j++)for(let i=21;i<28;i++)cell(i,j,'east',i===23&&j>=20&&j<=23);
 for(let j=36;j<46;j++)for(let i=14;i<27;i++)cell(i,j,'east',j===45);
 for(let j=-39;j<-33;j++)for(let i=21;i<26;i++)if(!airfield(i*DX+77,j*DZ+51))cell(i,j,'queens');
 for(let j=-9;j<20;j++)for(let i=-37;i<-21;i++)cell(i,j,'jersey',i===-31&&j===-3);
 for(let i=-22;i<-21;i++)for(let j=20;j<26;j++)cell(i,j,'jersey');
 addBayonne(cell,regional);
 addStatenIsland(cell,regional);
 addEasternBlocks(regional);
 const flights=airportFlights(scene);
 for(let i=-37;i<=-24;i++)for(let j=-9;j<=18;j++){
  if(newarkNeighborhood(i,j)&&!isPark(i,j))regional.set(i+','+j,newarkHomes);
 }
 buildNewark(regional);
 neighborhoodBlocks(regional);
 for(let i=-16;i<=-13;i++)for(let j=-4;j<=2;j++)regional.set(i+','+j,buildHoboken);
 for(const a of airports){

  land.push([a.x-1155,a.z-306,a.x+1155,a.z+306]);
 }
 for(let i=16;i<=17;i++)regional.set(i+',44',buildBoardwalk);
 regional.set('-13,2',buildTerminal);
 // Keep the curved interchange clear of buildings and elevated supports.
 for(const i of [-22,-21])regional.set(i+',3',({M,trees},b)=>{
  M.flat(b.x+77,.21,b.z+51,132,80,0x739353,-5);
  for(let n=0;n<6;n++)trees.push([b.x+(i===-22?22:132),b.z+17+n*13,8]);
 });
 const venueLots=new Map();
 for(const venue of venues)for(let di=0;di<2;di++)for(let dj=0;dj<2;dj++)
   venueLots.set([venue[2]+di,venue[3]+dj].join(','),venue);

 addBronx(cell,regional,venueLots);
 function link(i,j,horiz){
  const lot=venueLots.get([i,j].join(','));
  if(lot&&lot===venueLots.get([i-(horiz?0:1),j-(horiz?1:0)].join(',')))return;
  const t=(horiz?'x':'z')+(horiz?j:i);if(!segments.has(t))segments.set(t,new Set());segments.get(t).add(horiz?i:j)
 }
 for(const b of blocks){
  const {i,j}=b;
  if(!b.park||!isPark(i,j-1))link(i,j,true);
  if(!b.park||!isPark(i,j+1))link(i,j+1,true);
  if(!b.park||!isPark(i-1,j)||i===-16&&j===45)link(i,j,false);
  if(!b.park||!isPark(i+1,j))link(i+1,j,false);
 }
 northGrid(link);
 for(const [key,values] of segments){
  let horizontal=key[0]=='x',n=+key.slice(1),v=[...values].sort((a,b)=>a-b),a=v[0];
  for(let i=1;i<=v.length;i++)if(v[i]!==v[i-1]+1){let b=v[i-1]+1;
   streets.push(horizontal?{x1:a*DX,x2:b*DX,z1:n*DZ,z2:n*DZ}:{x1:n*DX,x2:n*DX,z1:a*DZ,z2:b*DZ});a=v[i];
  }
 }
 for(const h of streets.filter(s=>s.z1==s.z2))for(const v of streets.filter(s=>s.x1==s.x2))if(h.x1<=v.x1&&v.x1<=h.x2&&v.z1<=h.z1&&h.z1<=v.z2)intersections.push({x:v.x1,z:h.z1});
 const hitGrid=new Map(),idx=(x,z)=>Math.floor(x/DX)*1000+Math.floor(z/DZ);
 function collider(x,z,w,d,h){
  if(skipCollider)return;
  let ob={publicLot:true,x,z,w:w/2,d:d/2,h:h+upland(x,z)};colliders.push(ob);
  indexCollider(ob);
  return ob;
 }
 function indexCollider(ob){
  const {x,z}=ob;
  for(let i=Math.floor((x-ob.w-9)/DX);i<=Math.floor((x+ob.w+9)/DX);i++)for(let j=Math.floor((z-ob.d-9)/DZ);j<=Math.floor((z+ob.d+9)/DZ);j++){
   let key=i*1000+j;if(!hitGrid.has(key))hitGrid.set(key,[]);hitGrid.get(key).push(ob);
  }
 }
 updates.push(updateDebris);
 function barrier(x,y,z,w,h,d,color,breakSpeed,base=y){
  const alongX=w>d,length=alongX?w:d,sections=Math.ceil(length/5),span=length/sections;
  for(let i=0;i<sections;i++){
   const offset=(i+.5)*span-length/2,X=x+(alongX?offset:0),Z=z+(alongX?0:offset);
   const width=alongX?span:w,depth=alongX?d:span;
   const ob=breakable(X,base,Z,width,depth,y+h-base,breakSpeed,
    M=>M.box(0,y-base,0,width,h,depth,color));
   // Preserve the waterfront obstacle queries used by navigation and flight.
   indexCollider(ob);
  }
 }
 const context={scene,M,collider,barrier,breakable,trees,updates,groundPaths};
 for(const a of airports)buildAirport(context,a);
 function obstacle(x,z,radius=0){
  let h=-4;const list=hitGrid.get(idx(x,z));if(list)for(let o of list)if(!o.broken&&Math.abs(x-o.x)<o.w+radius&&Math.abs(z-o.z)<o.d+radius&&!(o.storefront&&shops.free(o,x,z,radius)))h=Math.max(h,o.h);return h
 }
 function roof(x,z,w,d,h,big){
  const c=choose([0xaba8a0,0x959493,0x7d8689,0xb9b4a7,0x898476]);
  if(big&&w>25&&d>23){
   let a=rr(.24,.53)*w,q=rr(.18,.43)*d;
   M.box(x,h,z,a,rr(2,5.4),q,c);
   if(r()<.58){
    M.box(x-w*.32,h,z+d*.23,5.3,1.52,4.4,0x828889);
    M.flat(x-w*.32,h+1.54,z+d*.23,3.9,3.6,0x4e5256);
   }
   if(r()<.28&&h<104){
    let tx=x+.26*w,tz=z-.22*d;M.box(tx,h,tz,3.3,2.2,3.4,0x34383c);
    M.tube(tx,h+2.2,tz,2.78,4.4,2.78,0x775442,8);
    M.tube(tx,h+6.6,tz,3.1,1.42,.12,0x474446,8)
   }
   if(h>136&&r()<.36)M.box(x+w*.34,h,z,.65,rr(9,28),.65,0x93989a)
  }
 }
 function tower(x,z,w,d,h,k,main=true){
  // Northwest corner of Fifth and 38th. Keep the same procedural roof choices.
  if(Math.round(x)===-37&&Math.round(z)===-1275)h=178.4;
  const a=rr(.84,1.12),tint=[a*rr(.9,1.07),a,a*rr(.91,1.04)],rc=choose([0x858586,0xaaa496,0x787877,0x535b5e,0xa5a19a]),front=main?4.5:0;
  const host=collider(x,z,w,d,h);
  if(main){
   const shop=Math.floor(r()*16),hall=h>85||Math.abs(Math.floor(x*7+z*13))%3===1;
   const store=shops.register(M,x,.19,z,w,4.31,d,(hall?32:16)+shop,rc);
   if(store&&host){store.host=host;host.storefront=true}
  }
  let y=front;
  if(h>99&&r()<.66){
   let b=Math.round(rr(.14,.37)*h/3.7)*3.7;M.box(x,y,z,w,b-y,d,tint,k,rc);y=b;w*=.81;d*=.85;
  }
  if(h>130&&r()<.35){
   let b=h-rr(12,26);M.box(x,y,z,w,b-y,d,tint,k,rc);y=b;w*=.83;d*=.84
  }
  M.box(x,y,z,w,h-y,d,tint,k,rc);roof(x,z,w,d,h,main);
  if(main&&h>72){
   // Cornices, mechanical floors and skyline crowns.
   const id=Math.abs(Math.floor(x*7+z*13)),trim=k>=5?0xc2b7a8:0x8399a5;
   M.box(x,h-.85,z,w+.6,1.12,d+.6,trim,-1,rc);
   if(id%3==0||k===6||k===8){
    for(let a=0;a<2;a++)M.box(x,h-3.75-a*4.2,z,w+.26,.52,d+.26,trim);
   }
   if(h>138&&id%5===0){
    M.box(x,h+.22,z,w*.74,7,d*.75,trim,-1,rc);
    M.box(x,h+7.22,z,w*.59,8,d*.59,tint,k,trim);
    M.box(x,h+15.22,z,w*.43,5,d*.43,trim,-1,rc);
    if(id%2==0)M.tube(x,h+20,z,Math.min(w,d)*.235,17,.8,0x87a198,4,-1,PI/4);
   }
  }
 }
 function landmark(i,j,name,style){
  const x=(i+.5)*DX,z=(j+.5)*DZ;
  landmarks.push({x,z,name});
  const stone=0xe1d1b4,light=0xf4eee0,silver=0xd4d6d4,steel=0x838f98;
  function step(y,w,d,h,k,col=0xffffff){M.box(x,y,z,w,h,d,col,k,0x9e9c97)}
  function piers(base,top,w,d,count,color){
   for(const sign of [-1,1]){
    for(let i=-count;i<=count;i++){
     const width=Math.abs(i)===count?1.55:.73;
     M.box(x+i*(w-2)/count/2,base,z+sign*d/2,width,top-base,1.15,color);
     M.box(x+sign*w/2,base,z+i*(d-2)/count/2,1.15,top-base,width,color);
    }
   }
   M.box(x,top-1.4,z,w+1.6,.52,d+1.6,steel);
   M.box(x,top-.88,z,w+2,.88,d+2,color);
  }
  if(style=='wtc'){
   step(0,79,66,58,3);collider(x,z,79,66,445);
   // Prismatic podium fins with a glazed entrance on each side.
   for(const sign of [-1,1]){
    for(let n=-15;n<=15;n++){
     const y=Math.abs(n)<=4?16:0;
     M.box(x+n*2.54,y,z+sign*33.4,.5,58-y,1.1,0xb7cdd7);
     M.box(x+sign*39.9,y,z+n*2.12,1.1,58-y,.5,0xb7cdd7);
    }
    M.box(x,15,z+sign*34,25,1.2,4,steel);
    M.box(x+sign*40,15,z,4,1.2,22,steel);
   }
   M.box(x,57,z,81,1.2,68,silver);
   const y0=58,yt=426;
   let p=[[-38,33],[38,33],[38,-33],[-38,-33]],t=[[0,33],[33,0],[0,-33],[-33,0]];
   for(let l=0;l<4;l++){
    let [a,b]=p[l],[c,d]=p[(l+1)%4],[u,v]=t[l],[f,g]=t[(l+3)%4];
    let A=[x+a,y0,z+b],B=[x+c,y0,z+d],C=[x+u,yt,z+v],D=[x+f,yt,z+g];
    M.quad(A,B,C,C,0xf6faff,3,2.4,12.6);
    M.quad(D,C,A,A,0xb7d4e8,0,1.85,12.5,[Math.sign(a)*.7,.077,Math.sign(b)*.7]);
    // Follow the eight triangular glass faces at each mechanical floor.
    const along=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
    for(const h of [62,65,189,192,350,353,400,404,408,418,421,424]){
     const edge=(a,b,y)=>{
      const q=along(a,b,(y-y0)/(yt-y0));
      return [x+(q[0]-x)*1.012,y,z+(q[2]-z)*1.012];
     };
     const trim=h>=418?silver:0x536b7c;
     for(const [P,Q,R,S] of [[A,C,B,C],[A,D,A,C]]){
      M.quad(edge(P,Q,h),edge(R,S,h),edge(R,S,h+1.45),edge(P,Q,h+1.45),trim);
     }
    }
    for(const end of [C,D]){
     const rim=(p,scale)=>[x+(p[0]-x)*scale,p[1],z+(p[2]-z)*scale];
     M.quad(rim(A,.98),rim(A,1.035),rim(end,1.035),rim(end,.98),silver);
    }
   }
   M.tube(x,426,z,33,6,33,0xb6c1c6,4);
   M.tube(x,432,z,13,14,9,steel,16);
   for(const h of [432,436,440]){
    M.tube(x,h,z,20,1.15,20,silver,24);
   }
   for(let n=0;n<16;n++){
    const a=n*TAU/16;
    M.tube(x+18*Math.cos(a),432,z+18*Math.sin(a),.42,9,.42,steel,5);
   }
   M.tube(x,444,z,5,19,3.3,silver,12);
   M.tube(x,463,z,3.3,32,1.9,light,10);M.tube(x,495,z,1.9,46,.52,steel,8);
   for(let n=0;n<12;n++){
    const r=4.6-n*.29;
    M.tube(x,462+n*6.3,z,r,1.4,r,n%2?steel:silver,12);
   }
   M.tube(x,540,z,1.1,2,1.1,0xfef9d3,6,-6);
  } else if(style=='empire'){
   collider(x,z,112,63,399);
   step(0,112,63,25,6);step(25,98,59,32,6);step(57,78,52,36,6);
   step(93,57,46,171,6);step(264,50,41,28,6);step(292,43,36,25,6);
   step(317,34,32,10,11);step(327,28,26,7,11);
   for(const tier of [[0,25,112,63,10],[25,57,98,59,9],[57,93,78,52,7],[93,264,57,46,6],[264,292,50,41,5],[292,317,43,36,4]]){
    piers(...tier,stone);
   }
   // Recessed bronze entrance facing Fifth Avenue.
   for(const sign of [-1,1]){
    M.box(x+sign*56.7,0,z,1.5,16,15,stone);
    M.box(x+sign*57.5,0,z,.25,13,12,0x27323c);
    for(let n=-3;n<=3;n++)M.box(x+sign*57.7,0,z+n*1.84,.28,13,.24,0xc99859);
    M.box(x+sign*58,5,z,3.5,.48,14,0xbc9257);
   }
   for(const [base,w,d] of [[317,37,35],[327,31,29],[334,29,27]]){
    M.box(x,base,z,w,1,d,light,-41);
    M.box(x,base+1,z,w-.5,.38,d-.5,steel);
   }
   for(let n=0;n<12;n++){
    const a=n*TAU/12;
    M.tube(x+8*Math.cos(a),338,z+8*Math.sin(a),.85,30,.32,light,6,-41);
   }
   for(const y of [352,365,373,379,385,393,402,412,422,433]){
    const r=y<380?8.5:y<403?3.2:1.8;
    M.tube(x,y,z,r,1,r,steel,16);
   }
   M.tube(x,443,z,.65,1.7,.35,0xff3025,8,-6);
   M.tube(x,334,z,14,18,8,stone,8,-41);M.tube(x,352,z,8,21,5,silver,12,-41);M.tube(x,373,z,6.8,7,5,light,8,-41);M.tube(x,380,z,2.25,54,.78,steel,8,-41);M.tube(x,434,z,1.3,10,.4,light,8,-41);
  } else if(style=='chrysler'){
   collider(x,z,88,59,312);step(0,88,59,36,8);step(36,71,55,75,11);step(111,48,45,94,11);step(205,42,39,28,11);
   piers(0,36,88,59,8,light);piers(36,111,71,55,7,silver);
   piers(111,205,48,45,5,light);piers(205,233,42,39,4,silver);
   // Projecting eagle silhouettes and dark horizontal spandrels.
   for(const y of [103,107,198,202,228])M.box(x,y,z,y<110?72: y<205?49:43,1.45,y<110?56:y<205?46:40,0x425263);
   for(const sx of [-1,1])for(const sz of [-1,1]){
    const point=(u,v,h)=>[x+sx*(23+u+v),202+h,z+sz*(22+u-v)];
    for(const sign of [-1,1]){
     M.quad(point(-2,sign*3,-4),point(7,0,1),point(6,0,3),point(-2,sign*3,1),silver);
     M.quad(point(-2,sign*3,1),point(6,0,3),point(3,0,4),point(-2,0,3),light);
    }
    M.box(x+sx*29,202,z+sz*28,1.5,2,1.5,steel);
   }
   // Seven overlapping arched steel terraces with radial triangular glazing.
   for(let tier=0;tier<7;tier++){
    const r=19.6-tier*2.65,y=232+tier*8;
    M.box(x,y,z,2*r,8,2*r,silver);
    for(let side=0;side<4;side++){
     const a=side*PI/2,c=Math.cos(a),s=Math.sin(a);
     const pt=(u,h,offset=0)=>[x+c*u+s*(r+.1+offset),y+h,z-s*u+c*(r+.1+offset)];
     const arch=u=>7+Math.sqrt(Math.max(0,1-(u/r)**2))*Math.min(10,r);
     const count=Math.max(3,13-tier*2);
     for(let j=0;j<count;j++){
      const l=r*(2*j/count-1),b=l+2*r/count,m=(l+b)/2;
      const L=arch(l),R=arch(b);
      M.quad(pt(l,0),pt(b,0),pt(b,R),pt(l,L),j%2?0xc5ced3:0xeaf0ef,-43);
      M.quad(pt(l,L-1),pt(b,R-1),pt(b,R),pt(l,L),steel,-42);
      M.quad(pt(l,L),pt(b,R),pt(b,R,-2.8),pt(l,L,-2.8),silver);
      const h=(L+R)/2-1.45,T=pt(m,h,.18);
      M.quad(pt(m-(b-l)*.39,h-5,.18),pt(m+(b-l)*.39,h-5,.18),T,T,0x203343,-42);
     }
    }
   }
   M.tube(x,287,z,4.2,12,1.3,silver,16,-43);
   M.tube(x,299,z,1.3,21,.19,light,12,-42);
  } else if(style=='pencil'){
   // Six square bays per side, with five open double-height wind floors.
   const width=28,bay=width/6,concrete=0xeeeae1;
   collider(x,z,width,width,412);
   for(let row=0;row<=87;row++){
    const y=3+row*bay;
    M.box(x,y,z,width,1.28,width,concrete);
   }
   for(let n=0;n<=6;n++){
    const offset=(n-3)*(width-1.28)/6;
    for(const side of [-1,1]){
     M.box(x+offset,0,z+side*13.34,1.28,410,1.28,concrete);
     if(n>0&&n<6)M.box(x+side*13.34,0,z+offset,1.28,410,1.28,concrete);
    }
   }
   for(let n=0;n<6;n++){
    const y=n===0?0:3+(15*n+1)*bay,top=n===5?410:3+(15*n+14)*bay;
    M.box(x,y,z,26.92,top-y,26.92,0x99b9ce,0);
    if(n<5)M.box(x,top,z,12,2*bay,12,0x555f65);
   }
   M.box(x,409,z,width,3,width,concrete);
  } else if(style=='vanderbilt'){
   collider(x,z,68,62,380);
   // Four interlocking glass volumes with terracotta fins and sloping shoulders.
   const porcelain=0xdde1dc;
   for(const [base,top,w,d,shift,material] of [
    [0,193,68,62,0,1],[193,284,59,52,3,0],[284,335,44,39,7,3],[335,364,31,27,11,3]
   ]){
    const X=x+shift;
    M.box(X,base,z,w,top-base,d,0xddeefa,material,steel);
    for(const sign of [-1,1]){
     for(let i=0;i<=8;i++){
      const u=i/8,cap=top+u*12;
      M.box(X+(u-.5)*(w-1),base,z+sign*d/2,.55,cap-base,1,porcelain);
      M.box(X+sign*w/2,base,z+(u-.5)*(d-1),1,top-base,.55,porcelain);
     }
     const face=z+sign*d/2;
     M.quad([X-w/2,top,face],[X+w/2,top,face],[X+w/2,top+12,face],[X-w/2,top,face],0xbdd8e7,material,2,.42);
     M.quad([X-w/2,top-.7,face+sign*.6],[X+w/2,top+11.3,face+sign*.6],[X+w/2,top+12.4,face+sign*.6],[X-w/2,top+.4,face+sign*.6],porcelain);
    }
    M.box(X+w/2-.3,top,z,.6,12,d,0xc1ddec,material);
    M.box(X,top-3,z,w+1.1,1.4,d+1.1,steel);
   }
   for(const sign of [-1,1]){
    M.box(x,12,z+sign*31,65,1,4,porcelain);
    M.box(x+7,311,z+sign*20,36,8,2,0x557888,3);
    M.box(x+7,319,z+sign*20,37,.8,2.5,silver);
   }
   for(const h of [307,321,325])M.box(x+7,h,z,46,1.2,41,porcelain);
   M.box(x+16,364,z,14,17,15,0xb7d3df,3);
   for(let i=0;i<6;i++)M.box(x+10+i*2.35,371,z,1,12+i*1.5,16,silver);
   M.tube(x+20,381,z,2.3,12,1.35,steel,10);
   M.tube(x+20,393,z,1.35,34,.28,light,10);
  } else if(style=='wool'){
   collider(x,z,82,53,240);step(0,82,53,91,8);step(91,43,41,81,6);step(172,36,34,28,11);
   M.tube(x,200,z,24,36,2,0x548979,4,-1,PI/4);M.tube(x,236,z,1,8,.4,light);
  }
 }
 collider(-880,2870,28,28,94);collider(-880,2870,44,44,46);collider(-880,2870,83,83,8);
 const icons=new Map([['-2,14',['One World Trade Center','wtc']],['-1,-10',['Empire State Building','empire']],['2,-14',['Chrysler Building','chrysler']],['1,-15',['One Vanderbilt','vanderbilt']],['2,-21',['432 Park Avenue','pencil']],['0,12',['Woolworth Building','wool']]]);
 function parkLand(b){
  let {i,j,x,z}=b;
  let a=isPark(i-1,j)&&!(i===-16&&j===45)?0:10,t=isPark(i,j-1)?0:10,w=DX-a-(isPark(i+1,j)&&!(i===-17&&j===45)?0:10),d=DZ-t-(isPark(i,j+1)?0:10);
  M.flat(x+a+w/2,.20,z+t+d/2,w,d,0x628445,-5);
  if(!(i>=-2&&i<=1&&j>=-34&&j<-21)){
  M.flat(x+a+w/2,.22,z+DZ*.5,w,3.2,0xc4b397);
  M.flat(x+DX*.5,.23,z+t+d/2,3.2,d,0xbcb09a);
  }
  for(let m=0;m<26;m++){
   let u=rr(a+2,a+w-2),v=rr(t+2,t+d-2);if(Math.abs(u-DX/2)<5||Math.abs(v-DZ/2)<4)continue;
   trees.push([x+u,z+v,rr(6,15)])
  }
 }
 flush();
 const sharedBatch=M;
 for(const b of blocks){
  const {i,j,x,z,area}=b,isMain=area==='manhattan',near=isMain||i<=13&&i>9||i>=-14&&i< -10;
  M=context.M=cityTile(x,z);
  const cx=x+DX/2,cz=z+DZ/2;
  let west=has(i-1,j)?0:19,east=has(i+1,j)?0:19,north=has(i,j-1)?0:19,south=has(i,j+1)?0:19;
  M.box(cx+(east-west)/2,-6,cz+(south-north)/2,DX+east+west,5.94,DZ+north+south,0x797773,-1,0x999999);
  M.flat(cx+(east-west)/2,0,cz+(south-north)/2,DX+east+west,DZ+north+south,0x53545a,-2);
  land.push([x-west,z-north,x+DX+east,z+DZ+south]);
  if(!(i>=-2&&i<=1&&j>=-34&&j<-21)){
   M.box(cx,0,cz,DX-20,.19,DZ-20,0xb3afa2,-1,0xb6b1a7);M.flat(cx,.192,cz,DX-20,DZ-20,0xc2bdb4,-3);
  }
  // The 37th Avenue corridor has multiple Kent signs in the compressed Queens grid.
  // Reserve a plaza setback on every adjoining parcel, including its collision footprint.
  const kentCorner=(area==='east'||area==='queens')&&(j===-25||j===-26);
  const venue=venueLots.get(i+','+j);
  if(i===-21&&j===-31||(i===-4||i===-5)&&j>=-32&&j<=-29||i===-18&&j===-31||i===-6&&j===-7){
   M.flat(cx,.205,cz,DX-21,DZ-21,0x627e4a,-5);
   continue;
  }
  if(j===45&&area==='east'){
   M.flat(cx,.25,cz,DX,100,0xe1c891);
   M.flat(cx,.29,z+19,DX,14,0xa57b57);
   for(let u=0;u<DX;u+=2)M.flat(x+u,.30,z+19,.08,14,0x775741);
   for(let u=20;u<DX;u+=36){
    M.tube(x+u,.25,z+56,.09,2.1,.09,0x756041);
    M.tube(x+u,2.35,z+56,2.9,.85,.16,u%72===20?0xd34d36:0x3a9cbd,10);
   }
   continue;
  }
  if(venue?.park){if(i===7&&j===venue.j)bronxPark(context,venue);continue}
  if(venue){if(i===venue[2]&&j===venue[3])buildVenue(context,b,venue);continue}
  if(icons.has(i+','+j)){landmark(i,j,...icons.get(i+','+j));continue}
  // Keep the seeded skyline outside a redesigned block unchanged.
  const fortLeeHomes=westDistrict(j)==='Fort Lee'&&!(i>=-15&&j>=-31&&j<=-29);
  const suburban=area==='jersey'&&!b.park&&(westDistrict(j)==='Englewood'||fortLeeHomes);
  const special=i===-2&&j===-4?papiBlock:hideouts.some(v=>v.i===i&&v.j===j)?buildHideout:cityVenues.some(v=>v.i===i&&v.j===j)?buildLeisure:sculptBlock(b)||midtown.get(i+','+j)||regional.get(i+','+j)||(suburban?buildEnglewood:null),verts=M.v.length,idx0=M.i.length,tree0=trees.length;
  skipCollider=!!special;
  if(b.park){parkLand(b)}
  else{
  const dt=Math.exp(-((cx/430)**2+((cz-1500)/418)**2)),mt=Math.exp(-((cx/630)**2+((cz+1470)/730)**2));
  const cluster=(X,Z,w,d)=>Math.exp(-(((cx-X)/w)**2+((cz-Z)/d)**2));
  let center=isMain?Math.max(dt,mt):.65*cluster(2130,1630,534,490)
   +.74*cluster(-2160,1130,480,545)+.71*cluster(2110,-1700,495,502)
   +.21*cluster(-2010,-1870,300,490)+.45*cluster(-2155,-2970,390,370);
  const n=near?(center>.33?choose([1,2,2,2,3]):choose([2,2,3,3,4])):choose([1,2,2,3]);
  const rows=near&&r()<.65&&n>=2?2:1;
  let pad=rr(16.3,19.1),width=(DX-2*pad)/n,length=(DZ-2*pad)/rows;
  for(let l=0;l<n;l++)for(let q=0;q<rows;q++){
   let X=x+pad+width*(l+.5),Z=z+pad+length*(q+.5);
   let h=rr(13,42)+rr(.15,1.42)*center*174+(isMain?6:0);
   if(center>.47&&r()<.105)h+=rr(41,110);
   if(isMain&&j<-18&&j>-36&&Math.abs(cx)<525&&r()<.38)h+=rr(27,101);
   if(j>=18&&isMain)h*=.65;
   if(!near)h*=.78;
   let type=h>96?choose([0,1,2,3,4,5,6,8,11,12]):choose([1,5,6,7,7,8,9,9,10,11,12,13,14,15]);
   const w=width-rr(.18,n==1?22:3.8),d=length-rr(.14,rows==1?12:2.3);
   const setback=kentCorner?10:0;
   if(kentCorner)Z+=j===-25?5:-5;
   tower(X,Z,w,Math.max(5,d-setback),Math.round(h/3.7)*3.7+4.5,type,near);
  }
  if(near){
   for(let p=0;p<4;p++)if(r()<.76)trees.push([x+25+p*34,z+12,rr(5.8,10)]);
   if(r()<.69)trees.push([x+12,z+51,rr(6.2,10)]);
  }
  }
  if(special){
   M.v.length=verts;M.i.length=idx0;trees.length=tree0;skipCollider=false;
   if(special===buildTimesSquare)b.park=false;
   if(special===madisonPark||special===buildWashingtonSquare||special===buildDumbo&&i===11&&j===11)b.park=true;
   special(context,b);
  }
 }
 flushTiles();
 M=context.M=sharedBatch;
 buildFerryTerminals(context);
 buildPark(context);flush();
 pierPark(context);
 // Edge piers and promenades.
 for(let b of blocks){
  const {i,j,x,z}=b;
  for(const s of [-1,1])if(!has(i+s,j)){
   const edge=x+(s==1?DX:0);
   M.box(edge+s*14.5,0,z+DZ/2,9,.24,DZ,0xaaa69b,-1,0xc8bcaa);
   if(!ferryStops.some(stop=>stop.hudson&&stop.shore===edge&&stop.z===z+DZ/2))if(!(i===-13&&(j===-19||j===1)&&s===1))if(![408,-612,714,1224,-3060,-2040,4182].some(v=>v>=z&&v<=z+DZ))barrier(edge+s*18.6,.24,z+DZ/2,.62,.83,DZ,0x716c68,14);
   if(j%3==0&&j!=12&&j!=6&&i<15&&i>-15){
    const len=rr(43,106);M.box(edge+s*(len/2+19),-3.2,z+DZ*.5,len,3.6,32,0x898985,-1,0xa19785);
    for(let f=-1;f<=1;f+=2)for(let u=5;u<len;u+=14)M.box(edge+s*(u+19),-3.5,z+DZ*.5+f*16,.88,4.79,.9,0x665344)
   }
   for(let v=0;v<4;v++){const h=rr(6,9.5);if(!ferryPier(edge+s*11.6,z+15+v*24))trees.push([edge+s*11.6,z+15+v*24,h])}
  }
 }
 // The Promenade extends into the Hudson from the Edgewater shore.
 const pierStart=-12*DX+16, pierZ=-19*DZ+DZ/2, pierLength=178;
 M.box(pierStart+pierLength/2,-2.8,pierZ,pierLength,3,38,0x777976,-1,0xb99e87);
 for(const side of [-1,1]){
  const z=pierZ+side*12;
  for(const offset of [46,133]){
   const x=pierStart+offset;
   M.box(x,.2,z,84,2.3,12,0x686562);
   M.box(x,2.5,z,84,13,12,0xdddcd6,3);
   collider(x,z,84,12,16);
   M.box(x,15.5,z,84.5,.5,12.5,0xf1eae0);
   for(let bay=-36;bay<=36;bay+=8){
    for(const face of [-1,1]){
     for(let floor=0;floor<4;floor++){
      M.box(x+bay,3+floor*3,z+face*6.08,5.3,2.1,.22,0x52636c);
      M.box(x+bay,2.8+floor*3,z+face*6.26,5.8,.22,.78,0xf0ece4);
     }
    }
    M.box(x+bay,16,z,1.8,.8,1.4,0xb7b4af);
   }
  }
  for(let u=10;u<175;u+=14){
   M.flat(pierStart+u,.24,pierZ+side*4,7,2.8,0x64784d);
   trees.push([pierStart+u,pierZ+side*4,4.8]);
  }
 }
 // Exposed rock strata along the outer edge of the plateau.
 for(let z=-3978;z< -2448;z+=18){
  for(let layer=0;layer<5;layer++){
   const point=(v,k)=>{const h=upland(-1848,v),f=k/5;return [-1829+18*(1-f)+1.3*Math.sin(v*.1+k),h*f-.1,v]};
   // The cliff mesh already carries its own elevation, east of the lifted land.
   const pts=[point(z,layer),point(z+18,layer),point(z+18,layer+1),point(z,layer+1)];
   for(const a of pts)a[1]-=upland(a[0],a[2]);
   M.quad(...pts,[0x635751,0x786b60,0x675f59,0x87796a,0x676851][layer]);
  }
 }
 const dockZ=-3672;
 // A descending boardwalk links the upper promenade to the landing.
 for(let i=0;i<36;i++){
  const point=(n,side)=>[-1830+19*n/36+side,92*(1-n/36)+.3,-3852+180*n/36];
  const pts=[point(i,-2),point(i,2),point(i+1,2),point(i+1,-2)];
  for(const a of pts)a[1]-=upland(a[0],a[2]);
  M.quad(...pts,0xad906d);
 }
 M.box(-1774,-2.4,dockZ,90,2.65,10,0x846443);
 for(let x=-1814;x< -1728;x+=9)for(const side of [-1,1])M.box(x,-4,dockZ+side*4.7,.65,5,.65,0x665346);
 for(const t of hudsonTunnels)buildTunnel(M,t);
 // Low, distant boroughs beyond the playable waterfront.
 for(let side of [-1,1])for(let k=0;k<520;k++){
  let x=side*rr(3290,5700),z=rr(-5150,4300);
  const w=rr(32,99),h=13+Math.pow(r(),3)*112,d=rr(34,99),style=choose([1,6,7,9,11]);
  // Keep scenic towers on the far side of the eastern map boundary.
  if(side===1)x+=7900;else x-=3800;
  M.box(x,-3.5,z,w,h,d,0x9d9b99,style,0x817f7b)
 }
 buildKennedy(context);
 const forest=buildNorth(context,land,streets,flush);
 flush();

 for(let side of [-1,1])M.box(side>0?12400:-8300,-6,-280,2420,5,8130,0x777873);
 flush();
 const rampPaths=[],rails=[];buildJumps(M);const highway=buildHighways(M,rampPaths,colliders,rails,scene,flush);jerseySigns(M,scene,highway);flush();
 const rng=seeded(744),leafCols=[0x435c32,0x546933,0x6e8437,0x445d34,0x425f32,0x70813b,0x79813e];
 // Keep the entire crown outside the deck and its jump openings.
 for(let i=trees.length-1;i>=0;i--){
  const [x,z,h]=trees[i],margin=h*.33+3;
  if(!highway(x,z,Infinity,margin))continue;
  const offsets=[[18,0],[-18,0],[0,18],[0,-18],[28,0],[-28,0],[0,28],[0,-28]];
  const spot=offsets.find(([dx,dz])=>{
   const a=x+dx,b=z+dz;
   return has(Math.floor(a/DX),Math.floor(b/DZ))&&
    Math.abs(a-Math.round(a/DX)*DX)>14&&Math.abs(b-Math.round(b/DZ)*DZ)>14&&
    obstacle(a,b,3)<0&&!highway(a,b,Infinity,margin);
  });
  if(spot)trees[i]=[x+spot[0],z+spot[1],h];
  else trees.splice(i,1);
 }
 function foliage(){
  const geo=new T.IcosahedronGeometry(1,0);let pos=geo.attributes.position;
  // Group tree geometry geographically, leaving the simulation order intact.
  const ordered=trees.slice().sort((a,b)=>Math.floor(a[0]/820)-Math.floor(b[0]/820)||a[1]-b[1]);
  for(const [x,z,h] of ordered){
   const batch=cityTile(x,z);
   batch.box(x,.15,z,.34,h*.64,.34,0x5e5041);
   let color=channels(leafCols[Math.floor(rng()*leafCols.length)]),a=h*.32,b=h*.4;
   for(let p=0;p<pos.count;p+=3){
    let points=[];
    for(let q=0;q<3;q++){
     let A=pos.getX(p+q),B=pos.getY(p+q),C=pos.getZ(p+q);
     points.push([x+a*A,h*.71+b*B,z+a*C]);
    }
    let tint=color.map(c=>c*(.79+rng()*.38));
    batch.triangle(points[0],points[1],points[2],tint);
   }
  }
  geo.dispose();flushTiles();
 }
 buildIslandRamp(M);flush();
 const shore=buildShore(M,blocks,flush,forest);
 mat.uniforms.groundMap.value=groundShade(colliders,trees,forest);
 mat.uniforms.hasGroundMap.value=1;
 finishProps();
 foliage();
 bake(renderer,cast);
 for(const [x1,x2,z,kind] of [[462,1694,1224,'brooklyn'],[616,1694,714,'manhattan'],[616,1694,-2040,'queensboro'],[-1848,-616,-3060,'gwb']]){
  let heightAt=createBridge(scene,x1,x2,z,kind);
  bridges.push({x1,x2,z,kind,heightAt});
 }
 for(const dest of destinations)if(dest.fresh)landmarks.push({x:dest.x,z:dest.z,name:dest.name});
 const roads=streets.filter(s=>s.x1> -6800&&s.x1<10800&&Math.abs(s.z1)<12000);
 function crossing(x,z,margin=12.65){return bridges.find(b=>x>=b.x1&&x<=b.x2&&Math.abs(z-b.z)<margin)}
 function boardwalk(x,z){const f=(z+3852)/180;return f>=0&&f<=1&&Math.abs(x+1830-19*f)<=2?92*(1-f)+.3:null}
 function onLand(x,z){
  if(shore.at(x,z))return true;
  if(northLand(x,z))return true;
  if(ferryPier(x,z))return true;
  if(x>=-1832&&x<=-1600&&Math.abs(z-153)<=37)return true;
  if(airfield(x,z))return true;
  if(boardwalk(x,z)!==null)return true;
  if(tunnelAt(x,z)||x>=-1819&&x<=-1729&&Math.abs(z+3672)<=5)return true;
  if(x>=pierStart&&x<=pierStart+pierLength&&Math.abs(z-pierZ)<=19)return true;
  const i=Math.floor(x/DX),j=Math.floor(z/DZ);if(has(i,j))return true;
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)if(x>a*DX-17&&x<(a+1)*DX+17&&z>b*DZ-17&&z<(b+1)*DZ+17&&has(a,b))return true;
  return false;
 }
 function ground(x,z,fromY=Infinity){
  if(ferryPier(x,z))return .21;
  if(airfield(x,z))return .03;
  const portal=tunnelAt(x,z);
  if(portal&&(fromY<3||x<portal.west+12||x>portal.east-12))return tunnelFloor(portal,x);
  const road=highway(x,z,fromY);if(road)return road.h;
  const deck=boardwalk(x,z);if(deck!==null)return deck;
  const tunnel=tunnelAt(x,z);if(tunnel)return tunnelFloor(tunnel,x);
  const aisle=aisleHeight(x,z);if(aisle!==null)return aisle;
  const ramp=rampHeight(x,z);if(ramp!==null&&fromY>=ramp-1.1)return ramp;
  if(Math.hypot(x+880,z-2870)<81)return .73;
  let lake=lakeGround(x,z);if(lake!==null)return lake;
  let br=crossing(x,z);
  if(br&&(fromY===Infinity||br.heightAt(x)<=fromY+2)&&!(br.kind==="queensboro"&&x>=1078&&x<=1232&&fromY<br.heightAt(x)-2))return br.heightAt(x);
  if(shore.at(x,z))return .065+upland(x,z);
  if(!onLand(x,z))return -3;
  if(northLand(x,z))return upland(x,z)+.04;
  let i=Math.round(x/DX),j=Math.round(z/DZ);
  if(Math.abs(x-i*DX)<10&&segments.get('z'+i)?.has(Math.floor(z/DZ))||Math.abs(z-j*DZ)<10&&segments.get('x'+j)?.has(Math.floor(x/DX)))return upland(x,z);
  return .20+upland(x,z);
 }
 function nearest(x,z,yaw,walk=false){
  let best=Infinity,point;
  for(const s of [...streets,...bridges.map(b=>({x1:b.x1,z1:b.z,x2:b.x2,z2:b.z,bridge:true}))]){
   let hor=s.x1!==s.x2,X=clamp(x,s.x1+(hor?4:0),s.x2-(hor?4:0)),Z=clamp(z,s.z1+(hor?0:4),s.z2-(hor?0:4));
   const dir=hor?(Math.sin(yaw)<0?-PI/2:PI/2):(Math.cos(yaw)<0?PI:0);
   let d=Math.hypot(x-X,z-Z)+(s.bridge?9:0);
   if((X< -6750||X>10750)||Z< -11650||Z>6400)continue;
   if(d<best){best=d;const offset=walk?(s.bridge?10.7:12.8):3.5;
    point={x:X+Math.cos(dir)*offset,z:Z+Math.sin(dir)*offset,yaw:dir}}
  }return point;
 }
 function statenBlock(x,z){
  return x<1200&&(z>=5290||x>=-1600&&z>=4062);
 }
 function district(x,z){
  if(airfield(x,z))return airfield(x,z).name;
  if(shore.at(x,z)?.coast==='beach')return x>5000?'Rockaway Beach':'Coney Island';
  const express=highway(x,z);if(express?.regional)return express.name;
  if(northLand(x,z))return northName(x,z);
  if(z<-4471&&x>=-173&&x<=1867&&onLand(x,z))return bronxName(x,z);
  const stop=ferryPier(x,z);if(stop)return stop.name+' Terminal';
  if(x>=-1832&&x<=-1600&&Math.abs(z-153)<=37)return "Pier A Park";
  const road=highway(x,z);if(road)return road.name;
  if(statenBlock(x,z)&&onLand(x,z))return Math.abs(x-231)<230&&Math.abs(z-5202)<105?'St. George':x< -1800?'Staten Island · North Shore':'Staten Island';
  if(x>154&&x<770&&z< -2140&&z> -3366)return "Upper East Side";
  if(x< -460&&x> -920&&z< -815&&z> -1224)return "Hudson Yards";
  const tunnel=tunnelAt(x,z);if(tunnel)return tunnel.name;
  if(x< -1829&&x> -2360&&z< -3468)return "Englewood Cliffs";
  const airport=airfield(x,z);if(airport)return airport.name;
  if(x>=-2464&&x<=-1831&&z>=-408&&z<306)return "Hoboken";
  if(x< -3234&&onLand(x,z))return newarkNeighborhood(Math.floor(x/DX),Math.floor(z/DZ))||'Newark';
  if(x>=1694&&x<3234&&z< -2754&&onLand(x,z))return 'Astoria';
  if(x>1500&&z>300&&onLand(x,z)){
   if(z>4284)return 'Coney Island';
   if(z>3672)return 'Bensonhurst';
   if(x>3234)return z>2244?'Flatbush':z>1224?'Crown Heights':'Bushwick';
   if(z>2754)return 'Park Slope';
  }
  if(x>=3210&&onLand(x,z))return x>5090?"Downtown Flushing":x>4250?"Flushing Meadows–Corona Park":"Corona";
  if(Math.abs(x)<110&&Math.abs(z-lakeZ)<41)return 'Bow Bridge';
  if(x>-151&&x<0&&z>-16&&z<106)return 'Washington Square';
  if(x>8&&x<146&&z>-718&&z< -610)return 'Madison Square Park';
  if(x>18&&x<142&&z>=-610&&z< -502)return 'Flatiron District';
  if(x>166&&x<292&&z>-1446&&z< -1296)return 'Grand Central';
  if(x>10&&x<144&&z>-1418&&z<-1336)return 'Bryant Park';
  if(x>-308&&x<0&&z>-1642&&z< -1320)return 'Times Square';
  if(x>32&&x<295&&z>780&&z<1130)return 'Chinatown';
  let b=crossing(x,z,34);if(b&&b.kind==='queensboro')return 'Queensboro Bridge';if(b&&b.kind==='gwb')return 'George Washington Bridge';if(x>=1078&&x<=1232&&z>=-2346&&z<=-1632)return 'Roosevelt Island';if(b)return b.kind=='brooklyn'?'Brooklyn Bridge':'Manhattan Bridge';
  if(Math.hypot(x+880,z-2870)<118)return 'Liberty Island';
  if(!onLand(x,z))return z>2142?'New York Harbor':x<0?'Hudson River':'East River';
  if(x<-1400&&z>=3672)return Math.abs(x+2464)<80&&z>=3978&&z<=4284?'Downtown Bayonne':'Bayonne';
  if(x<-1400)return westDistrict(Math.floor(z/DZ));if(x>1200)return z>1340?(x>1910&&z<2070?'Downtown Brooklyn':'Brooklyn Heights'):z>459?'DUMBO':z>-1200?'Williamsburg':'Long Island City';
  if(z>1870)return 'Battery Park';if(z>1180)return 'Financial District';if(z>753)return x<0?'Tribeca':'Chinatown';
  if(z>160)return x<0?'SoHo':'Lower East Side';if(z>-360)return x<0?'Greenwich Village':'East Village';
  if(z>-810)return x<0?'Chelsea':'Flatiron District';
  if(z>-2120)return x< -280?'Hell’s Kitchen':'Midtown';
  if(z>-3468&&Math.abs(x)<308)return 'Central Park';return z<-3520?'Harlem':x<0?'Upper West Side':'Upper East Side'
 }
 updates.push(shops.update,bronxLife(scene),cityBirds(scene,streets,ground,obstacle));
 function groundSurface(x,y,z){
  const i=Math.floor(x/DX),j=Math.floor(z/DZ),bx=x-i*DX,bz=z-j*DZ;
  if(tunnelAt(x,z)||highway(x,z,y)||crossing(x,z)||airfield(x,z)||ferryPier(x,z)||y>upland(x,z)+2)return 'pavement';
  if(shore.at(x,z)?.coast==='beach')return 'gravel';
  if(bx<10||bx>DX-10||bz<10||bz>DZ-10||!isPark(i,j))return 'pavement';
  if(i>=-2&&i<=1&&j>=-34&&j<-21){
   for(const {a,dx,dz,length,width,surface} of groundPaths){
    const f=clamp(((x-a.x)*dx+(z-a.z)*dz)/(length*length),0,1);
    if(Math.hypot(x-a.x-f*dx,z-a.z-f*dz)<width)return surface;
   }
  }else if(Math.abs(bx-DX/2)<1.6||Math.abs(bz-DZ/2)<1.6)return 'gravel';
  return 'grass';
 }
 return {shore,props,chunks,groundMap:mat.uniforms.groundMap.value,flights,forest,rails,rampPaths,highway,trees,roads,streets,updates,intersections,blocks,segments,land,bridges,landmarks,ground,groundSurface,inShop:shops.inside,leaveShop:shops.leave,nearbyRegister:shops.nearbyRegister,storeCombat:shops.combatRoom,nearest,obstacle,onLand,crossing,district,colliders};
}
