'use strict';
// Only keep the detailed nearby blocks in GPU memory. The base buildings and
// collision grid remain in the city, independent of these decorative meshes.
function blockDetails(scene,city,material){
 const cells=new Map(),active=new Map(),size=112;
 const key=(i,j)=>i*4096+j;
 for(const b of city.colliders){
  if(!b.detailRoof)continue;
  const id=key(Math.floor(b.x/size),Math.floor(b.z/size));
  if(!cells.has(id))cells.set(id,[]);
  cells.get(id).push(b);
 }
 const iron=0x323537,edge=0x656463;
 // Match the atlas bays exactly. The existing wall becomes the back plane
 // of the window reveals. Only streamed visual batches contain the trim.
 function surround(M,b,profile){
  const {x,z,w,frontage}=b,{unit,facade}=profile;
  const glass=facade<5||facade===12;
  const columns=[12,16,12,16,10,12,14,10,10,12,12,16,12,10,9,12][facade];
  const pitch=unit/columns,story=29.6/([7,13,14,15].includes(facade)?7:8);
  const top=Math.min(b.setback||b.detailRoof,4.9+6*story);
  const stone=glass?0x566672:[0xa39380,0xb9ac94,0x8c8174][b.style%3];
  const shops=Math.max(1,Math.round(w*2/14)),bay=2*w/shops;
  for(const axis of [0,1])for(const s of [-1,1]){
   // Atlas U follows the face winding, including the two reversed sides.
   function trim(u,y,width,height,depth,color){
    // Keep a walk-in venue's doorway clear of mullions.
    if(b.venue&&b.venue.x===(axis?s:0)&&b.venue.z===(axis?0:s)&&y<3&&width<1&&Math.abs(u)<1.6)return;
    const a=s*(w+depth*.5-.012),t=(axis?-s:s)*u;
    M.box(x+(axis?a:t),y,z+(axis?t:a),axis?depth:width,height,axis?width:depth,color);
   }
   trim(0,4.77,2*w+.38,.2,.33,stone);
   trim(0,4.58,2*w+.18,.14,.18,iron);
   for(let j=0;j<=shops;j++){
    const start=j*bay-w;
    trim(start,-.08,.34,4.84,.29,stone);
    trim(start,-.08,.44,.59,.38,edge);
    if(j===shops||frontage>=32)continue;
    trim(start+bay*.5,3.36,bay,.106,.31,iron);
    for(let t=0;t<=6;t++)trim(start+bay*(19+79*t)/512,.11,.094,3.25,.16,iron);
    // Display sill stops either side of the entrance.
    for(const [offset,len] of [[19,237],[335,158]])
     trim(start+bay*(offset+len/2)/512,.08,bay*len/512,.19,.26,edge);
   }
   for(let j=0;j*pitch<2*w;j++){
    const u=j*pitch-w;
    trim(u,4.94,glass?.084:.205,top-4.94,glass?.19:.16,stone);
   }
   for(let y=4.9;y+story<=top+.01;y+=story){
    trim(0,y+.014,w*2+.14,.118,glass?.18:.25,stone);
    if(glass)continue;
    for(let j=0;(j+1)*pitch<2*w+.01;j++){
     const u=(j+.5)*pitch-w;
     trim(u,y+story*.265-.134,pitch*.72,.132,.31,0xc3b498);
     trim(u,y+story*.875,pitch*.69,.104,.195,stone);
    }
   }
  }
 }
 function* build(id){
  const M=new MeshBatch();
  // Spread dense blocks across updates. Publish only complete geometry.
  let limit=0;
  for(const b of cells.get(id)){
   if(M.v.length-limit>72000){limit=M.v.length;yield}
   const {x,z,w,detailRoof:h}=b;
   const seed=Math.abs(Math.round(x*73+z*113));
   if(h<9||w<4)continue;
   const profile=city.elevations?.get(b);
   if(profile)surround(M,b,profile);
   const unit=w>12?2.4:1.25;
   const top=b.topHalf||w;
   for(const s of [-1,1]){
    M.box(x+s*(top-.14),h,z,.28,.55,2*top,edge);
    M.box(x,h,z+s*(top-.14),2*top,.55,.28,edge);
   }
   const deck=h+(w>12?3:0);
   if(b.tank){
    for(const i of [-1,1])for(const j of [-1,1])M.box(x+i*1.22,deck,z+j*1.22,.16,2.6,.16,iron);
    M.tube(x,deck+2.45,z,2.22,4.3,2.22,0x855438,16);
    for(const dy of [2.47,3.24,4.5,5.8,6.65])M.tube(x,deck+dy,z,2.27,.105,2.27,iron,16);
    M.tube(x,deck+6.76,z,2.48,1.25,.08,0x494544,16);
   }else{
    for(const s of [-1,1]){
     const X=x+s*unit;
     M.box(X,deck,z,unit*1.5,.94,unit*1.3,0x959e9f);
     M.tube(X,deck+.94,z,unit*.48,.11,unit*.48,iron,10);
     M.tube(X,deck+1.05,z,.14,.09,.14,edge,6);
    }
   }
   const r=city.closest(x,z,true);
   if(!r||r.d>w+30)continue;
   const alongX=Math.abs(x-r.x)>Math.abs(z-r.z);
   const side=Math.sign(alongX?r.x-x:r.z-z)||1;
   const box=(u,y,d,width,height,depth,c)=>M.box(x+(alongX?side*(w+d):u),y,z+(alongX?u:side*(w+d)),alongX?depth:width,height,alongX?width:depth,c);
   box(0,4.78,.14,w*2,.24,.38,iron);
   const shoulder=b.setback||h;
   if(b.setback){
    for(const sign of [-1,1]){
     M.box(x+sign*top,shoulder,z,.28,h-shoulder,.36,0x586775);
     M.box(x,shoulder,z+sign*top,.36,h-shoulder,.28,0x586775);
    }
   }
   if(w>=6&&b.style===6){
    // Paired projecting bays with glazed returns, masonry sills and dark lintels.
    for(const s of [-1,1]){
     const center=s*w*.55,span=w*.41;
     box(center,5,.4,span,shoulder-5.45,.88,0x574036);
     for(let y=5;y+3.2<shoulder&&y<41;y+=3.7){
      box(center,y+.32,.87,span-.34,2.73,.12,0x344a54);
      box(center,y+.21,.88,span+.16,.19,.43,0xc29e7b);
      box(center,y+2.23,.96,span-.25,.095,.1,iron);
      for(const q of [-1,1])box(center+q*span*.19,y+.31,.96,.12,2.76,.12,0x927862);
     }
    }
   }else if(w>=6&&b.style===3){
    // Stacked terraces on apartment frontages.
    for(let y=5.15;y+3<shoulder&&y<44;y+=3.7){
     box(0,y,.69,w*1.34,.23,1.48,0xc5b9a2);
     box(0,y+.23,1.36,w*1.31,.86,.09,0x496069);
     box(0,y+1.09,1.36,w*1.34,.07,.13,iron);
     for(const s of [-1,0,1])box(s*w*.65,y+.22,1.38,.09,.92,.12,iron);
    }
   }
   if(w>=6&&b.frontage>=32){
    // Double-sided blade on the street corner, with stand-offs and a bronze rim.
    if(h>16&&b.style!==1){
     const u=(seed%2?1:-1)*w*.82;
     const point=(v,y,t)=>[x+(alongX?side*(w+v):u+t),y,z+(alongX?u+t:side*(w+v))];
     for(const y of [5.4,11])box(u,y,.46,.14,.14,.94,iron);
     box(u,4.89,1.53,.28,6.68,1.78,0x493628);
     for(const s of [-1,1]){
      const left=side*s*(alongX?1:-1)>0 ? .68 : 2.38,right=3.06-left;
      M.quad(point(left,4.98,s*.15),point(right,4.98,s*.15),point(right,11.48,s*.15),point(left,11.48,s*.15),0xffffff,-70-(b.frontage-32));
     }
    }
    const brass=b.style===4?0xc3a064:0x865539;
    box(0,3.22,1.09,w*.94,.27,2.26,0x22292c);
    box(0,3.3,2.23,w*.94,.067,.09,brass);
    for(const s of [-1,1]){
     box(s*w*.37,3.51,1.68,.06,.95,.06,iron);
     box(s*w*.44,3.15,1.78,.32,.075,.32,0xffe4af);
    }
   }
   if(!b.entry&&w>=6&&b.frontage<32){
    const color=[0x1f524c,0x92362a,0x263953,0x926534][b.frontage%4];
    for(const s of [-1,1]){
     const span=w*.78;
     box(s*w*.5,3.02,.68,span,.16,1.45,color);
     if(seed%3!==0)for(let n=-3;n<=3;n++){
      box(s*w*.5+n*span/7,2.69,1.43,span/14,.36,.056,0xfce3b7);
     }
     box(s*w*.5,2.69,1.37,span,.37,.09,color);
     box(s*w*.5,2.72,1.43,span,.041,.025,0xffedc9);
    }
   }
   if(h>58||h<14||seed%3===0||b.style===6||b.style===3)continue;
   // Alternating landings and ladder runs face the nearest street.
   const u=(seed%2?1:-1)*w*.34;
   for(let y=6.3,n=0;y<shoulder-1&&n<8;y+=3.7,n++){
    box(u,y,.68,4.45,.12,1.36,iron);
    for(const dy of [.46,1.09])box(u,y+dy,1.31,4.46,.058,.065,iron);
    for(let k=-3;k<=3;k++)box(u+k*.72,y,1.31,.055,1.1,.055,iron);
    for(const s of [-1,1])box(u+s*2.17,y+1.09,.65,.07,.06,1.31,iron);
    if(y+3.7>=shoulder-1)break;
    const a=u+(n%2?1:-1)*1.37;
    for(const s of [-1,1])box(a+s*.36,y,.79,.065,3.7,.07,iron);
    for(let k=1;k<=10;k++)box(a,y+k*.34,.79,.76,.047,.08,iron);
   }
  }
  const mesh=M.finish(scene,material);
  if(mesh)mesh.name='Nearby block details';
  active.set(id,mesh);
 }
 let last=null,pending=[],job=null;
 return function update(t,p){
  const i=Math.floor(p.x/size),j=Math.floor(p.z/size),center=p.y>345?null:key(i,j);
  if(center!==last){
   last=center;const wanted=new Set();
   if(center!==null)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    const id=key(i+a,j+b);if(cells.has(id))wanted.add(id);
   }
   for(const [id,m] of active)if(!wanted.has(id)){
    if(m){m.removeFromParent();m.geometry.dispose()}
    active.delete(id);
   }
   if(job&&!wanted.has(job.id))job=null;
   pending=[...wanted].filter(id=>!active.has(id)&&job?.id!==id).sort((a,b)=>Number(b===center)-Number(a===center));
  }
  if(!job&&pending.length){
   const id=pending.shift();job={id,work:build(id)};
  }
  if(job&&job.work.next().done)job=null;
 };
}
