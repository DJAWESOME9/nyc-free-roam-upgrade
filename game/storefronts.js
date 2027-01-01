'use strict';
// One texel per building, one channel per wall. Only open the wall after
// both its glass and its furnished room are in the scene.
function streetShops(scene,material,map){
 const mask=material.uniforms.shopMask.value,flags=mask.image.data;
 const tiles=new Map(),live=new Map(),registers=new Map(),tile=80;
 const saveKey='nyc.streetRegisters.1.'+map,restoredExits=new Map();
 try{
  const saved=JSON.parse(localStorage.getItem(saveKey))||{};
  for(const [id,balance] of Object.entries(saved)){
   if(!Number.isFinite(balance?.cash)||!Number.isFinite(balance.limit))continue;
   registers.set(id,balance);
   if(balance.exit)restoredExits.set(id,balance);
  }
 }catch{}
 function saveRegisters(){
  try{localStorage.setItem(saveKey,JSON.stringify(Object.fromEntries(registers)))}catch{}
 }
 const key=(x,z)=>x*65536+z;
 const nightT=material.uniforms.nightT;
 const signs=shopSigns();
 const cube=new T.BoxGeometry(),pane=new T.PlaneGeometry(1,1);
 const clerks=[],robberies=new Map(),calls=[];
 const glass=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{nightT},
  vertexShader:`varying vec3 world,axis;
  void main(){
   world=(modelMatrix*vec4(position,1.)).xyz;
   axis=normalize(mat3(modelMatrix)*normal);
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`,
  fragmentShader:`uniform float nightT; varying vec3 world,axis;
  void main(){
   vec3 v=normalize(cameraPosition-world),r=reflect(-v,axis);
   float grazing=pow(1.-max(dot(v,axis),0.),3.);
   vec2 street=vec2(dot(world+12.*r,vec3(axis.z,0.,-axis.x)),world.y+12.*r.y);
   float skyline=step(3.+5.*fract(sin(floor(street.x*.11))*43.),street.y);
   vec2 panes=fract(street/vec2(2.7,3.6));
   float windows=smoothstep(.13,.23,panes.x)*smoothstep(.23,.33,panes.y);
   vec3 reflection=mix(vec3(.19,.28,.34)+.16*windows,vec3(.67,.82,.91),skyline);
   reflection=mix(reflection,vec3(.075,.12,.18)+windows*vec3(.26,.17,.08),nightT);
   gl_FragColor=vec4(reflection,.095+grazing*.44);
  }`
 });
 let count=0,featuredCenter=null;
 function register(M,x,y,z,width,height,length,kind,roof=null){
  const first=M.v.length;
  M.box(x,y,z,width,height,length,0xffffff,kind,roof);
  if(width<6||length<6||count>=flags.length/4)return;
  const id=count++;
  // MeshBatch.box emits the four walls first, followed by the roof.
  for(let side=0;side<4;side++)for(let j=0;j<4;j++)
   M.v[first+(side*4+j)*12+11]+=64*(id*4+side+1);
  const cell=key(Math.floor(x/tile),Math.floor(z/tile));
  if(!tiles.has(cell))tiles.set(cell,[]);
  const site={id,x,y:y+upland(x,z),z,width,height,length,kind};
  tiles.get(cell).push(site);
  return site;
 }
 let lastX=Infinity,lastZ=Infinity,lastY=Infinity,queue=[];
 function update(t,p){
  if(Math.hypot(p.x-lastX,p.z-lastZ,p.y-lastY)>4){
   lastX=p.x;lastZ=p.z;lastY=p.y;
   const wanted=new Set();queue=[];
   const i=Math.floor(p.x/tile),j=Math.floor(p.z/tile);
   for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
    for(const b of tiles.get(key(i+dx,j+dz))||[]){
     if(Math.abs(b.y-p.y)>32)continue;
     for(let side=0;side<4;side++){
      const across=side<2,sign=side%2?-1:1;
      const along=across?p.x-b.x:p.z-b.z;
      const width=across?b.width:b.length,length=across?b.length:b.width;
      const out=sign*(across?p.z-b.z:p.x-b.x)-length*.5;
      const range=Math.hypot(out,Math.max(0,Math.abs(along)-width*.5));
      const id=b.id*4+side;
      if(out< -10||range>(live.has(id)?65:53))continue;
      wanted.add(id);
      if(!live.has(id))queue.push({b,side,id,width,length,sign,range});
     }
    }
   }
   queue.sort((a,b)=>b.range-a.range);
   for(const [id,room] of live)if(!wanted.has(id)){
    flags[id]=0;mask.needsUpdate=true;live.delete(id);
    room.removeFromParent();
    if(room.material){room.material.uniforms.contact.value.dispose();room.geometry.dispose();room.material.dispose()}
   }
  }
  // Limit uploads when travelling quickly or teleporting to another district.
  for(let n=0;n<2&&queue.length;n++){
   const spec=queue.pop();
   const featured=featuredCenter&&Math.hypot(spec.b.x-featuredCenter.x,spec.b.z-featuredCenter.z)<86;
   const room=shopFloor(spec,cube,pane,glass,nightT,signs,clerks,registers,!!featured);
   scene.add(room);live.set(spec.id,room);
   room.userData.site=spec.b;
  }
  // A damaged tower can disappear and be rebuilt while the player stands still.
  for(const [id,room] of live){
   const {host,y,height}=room.userData.site;
   const visible=(!host||host.h>=y+height)&&room.userData.open!==false;
   room.visible=visible;
   if(flags[id]!==Number(visible)*255){flags[id]=visible?255:0;mask.needsUpdate=true}
  }
 }
 // Walking. The rooms behind the glass are the rooms you walk into: same meshes,
 // with their furniture as obstacles and a sliding door in each front bay.
 let walking=false,clock=0;
 const local=(room,x,z)=>{
  const {nx,nz}=room.userData.walk,dx=x-room.position.x,dz=z-room.position.z;
  return [dx*nz-dz*nx,-(dx*nx+dz*nz)];
 };
 function fits(room,x,z,r){
  const {doors,solids,depth,width}=room.userData.walk,[s,d]=local(room,x,z);
  if(!doors.length||d<-r-.02||d>depth-r*.8||Math.abs(s)>width/2-Math.max(0,d)-r*.6)return false;
  if(d<r*.8+.1)return doors.some(a=>Math.abs(s-a.s)<a.half-r*.5);
  return !solids.some(([X,D,hx,hl])=>Math.abs(s-X)<hx+r*.6&&Math.abs(d-D)<hl+r*.6);
 }
 // True when this spot, inside the given building, is open shop floor.
 function free(host,x,z,r){
  if(!walking||r>.7)return false;
  for(const room of live.values())if(room.userData.site.host===host&&room.visible&&fits(room,x,z,r))return true;
  return false;
 }
 function insideFootprint({x,y,z,nx,nz,depth,width},p){
  const dx=p.x-x,dz=p.z-z,s=dx*nz-dz*nx,d=-(dx*nx+dz*nz);
  return d>.05&&d<depth+.1&&Math.abs(s)<=width/2-d+.2&&Math.abs(p.y-y)<3;
 }
 function beginRefill(balance,now){
  delete balance.exit;
  balance.nextDeposit=now+45000+Math.random()*45000;
 }
 function occupied(p){
  for(const room of live.values()){
   if(room.visible&&room.userData.walk.doors.length&&insideFootprint(room.userData.walk.footprint,p))return room;
  }
  return null;
 }
 // Step back out to the pavement, for anything that cannot happen indoors.
 function leave(p){
  const room=occupied(p);if(!room)return;
  const {doors,nx,nz}=room.userData.walk,[s]=local(room,p.x,p.z);
  const door=doors.reduce((a,b)=>Math.abs(b.s-s)<Math.abs(a.s-s)?b:a);
  p.x=door.x+nx*1.6;p.z=door.z+nz*1.6;
 }
 function walk(t,p){
  const dt=clamp(t-clock,0,.1);clock=t;
  walking=p.mode===0&&!p.ride&&!p.roofWalk&&p.y<3;
  const now=Date.now();
  let dirty=false;
  for(const [id,balance] of restoredExits){
   if(insideFootprint(balance.exit,p))continue;
   restoredExits.delete(id);
   beginRefill(balance,now);
   dirty=true;
  }
  for(const [room,tills] of robberies){
   if(insideFootprint(room.userData.walk.footprint,p))continue;
   robberies.delete(room);
   for(const till of tills)beginRefill(till.balance,now);
   dirty=true;
  }
  for(let i=calls.length-1;i>=0;i--){
   const {till,started}=calls[i],age=t-started;
   if(age>=4.5||!till.hp){
    till.calling=false;
    till.react(t,dt,0,0);
    calls.splice(i,1);
   }else{
    const duck=T.MathUtils.smoothstep(age,0,.25)*(1-.5*T.MathUtils.smoothstep(age,.45,1.1));
    till.react(t,dt,duck,T.MathUtils.smoothstep(age,.45,1.1));
   }
  }
  for(const room of live.values())for(const door of room.userData.walk.doors){
   const till=door.till;
   if(till&&(till.threatened||till.hitAt!==undefined)&&!till.calling)till.animate(t,dt);
   if(door.till&&refillRegister(door.till,now))dirty=true;
   const want=walking&&Math.hypot(p.x-door.x,p.z-door.z)<2.6?1:0;
   if(door.open===want)continue;
   door.open=clamp(door.open+(want?dt:-dt)*3.5,0,1);
   door.leaves.forEach((leaf,i)=>leaf.position.x=door.s+(i?1:-1)*door.half*(.5+door.open*.92));
  }
  if(dirty)saveRegisters();
 }
 // Firearms use the actual height of furniture inside a furnished storefront.
 function combatRoom(p){
  const room=occupied(p);
  if(!room)return null;
  const {doors,solids,depth,width}=room.userData.walk;
  return {
   cover(point){
    const [x,d]=local(room,point.x,point.z),y=point.y-room.position.y;
    if(d<0||d>depth||Math.abs(x)>width/2-d)return null;
    return solids.some(([X,D,hw,hd,low,high])=>Math.abs(x-X)<hw&&Math.abs(d-D)<hd&&y>=low&&y<=high);
   },
   target(point){
    const [x,d]=local(room,point.x,point.z),y=point.y-room.position.y;
    return doors.find(({till})=>till?.hp&&Math.abs(x-till.person.position.x)<.31&&
     Math.abs(d+till.person.position.z)<.27&&y>=.06&&y<1.85-(till.threatened?.2:0))?.till;
   }
  };
 }
 function nearbyRegister(p){
  if(p.mode!==0||p.roofWalk||p.ride)return null;
  const room=occupied(p);if(!room)return null;
  const [s,d]=local(room,p.x,p.z);
  const {nx,nz}=room.userData.walk;
  const door=room.userData.walk.doors.find(a=>a.till&&Math.abs(s-a.s)<.95&&d<a.till.depth&&a.till.depth-d<1.4);
  if(!door)return null;
  const till=door.till;
  return {
   id:till.id,cash:till.balance.cash,staffed:!!till.hp,
   x:door.x-nx*till.depth,z:door.z-nz*till.depth,
   take(){
    const {balance}=till,amount=balance.cash;
    if(!amount)return 0;
    balance.cash=0;
    balance.nextDeposit=null;
    balance.exit=room.userData.walk.footprint;
    balance.limit=till.base+Math.floor(Math.random()*36);
    registers.set(till.id,balance);
    saveRegisters();
    till.drawer.position.z=-till.depth+.32;
    if(till.hp){till.calling=true;calls.push({till,started:clock});}
    if(!robberies.has(room))robberies.set(room,[]);
    robberies.get(room).push(till);
    return amount;
   }
  };
 }
 return {register,featured(center){featuredCenter=center},update(t,p){update(t,p);walk(t,p)},free,inside:p=>!!occupied(p),leave,nearbyRegister,combatRoom};
}

function refillRegister(till,t){
 const {balance}=till;
 if(balance.nextDeposit==null||t<balance.nextDeposit)return false;
 do{
  balance.cash=Math.min(balance.limit,balance.cash+5+Math.floor(Math.random()*14));
  balance.nextDeposit=balance.cash===balance.limit?null:balance.nextDeposit+8000+Math.random()*8000;
 }while(balance.nextDeposit!=null&&t>=balance.nextDeposit);
 till.drawer.position.z=-till.depth+.12;
 return true;
}

let shopMetal;

// Small printed signs on physical boards, independent of the window glass.
function shopSigns(){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=512;
 const g=canvas.getContext('2d');
 const labels=['HOT SANDWICHES','ORCHARD','FRESH PRODUCE','COFFEE  /  TEA','PANTRY  •  DAIRY  •  FRESH','SLICES  &  PIES','FULTON','BOOKS  /  MAGAZINES','BAKED TODAY','EASTSIDE','STUDIO  21','DOWNTOWN','PRESCRIPTIONS','VINYL  /  NEW RELEASES','LENOX','HANDMADE NOODLES'];
 labels.forEach((text,i)=>{
  g.save();g.translate((i%4)*512,Math.floor(i/4)*128);
  g.fillStyle=['#143a32','#68332b','#283646','#263939'][i%4];g.fillRect(0,0,512,128);
  g.strokeStyle='#c8995e';g.lineWidth=3;g.strokeRect(10,10,492,108);
  g.fillStyle='#ffe7ba';g.font='bold 39px Georgia';g.textAlign='center';g.fillText(text,256,78,455);
  g.restore();
 });
 const tex=new T.CanvasTexture(canvas);tex.flipY=false;tex.anisotropy=4;return phoneRelease(tex);
}
function shopFloor({b,side,id,width,length,sign},cube,pane,glass,nightT,signs,clerks,registers,featured){
 const nx=side<2?0:sign,nz=side<2?sign:0;
 if(b.host?.venue){
  // The venue draws its own room; only its front wall opens.
  const empty=new T.Group();empty.userData.walk={doors:[],solids:[],depth:0,width:0,nx,nz};
  empty.userData.open=b.host.venue.x===nx&&b.host.venue.z===nz;return empty;
 }
 const portalOnly=!b.host||!!b.host.portalOnly,metal=shopMetal||(shopMetal=new T.MeshBasicMaterial({color:0x6f5a3c}));
 const bays=Math.max(1,Math.round(width/14)),bay=width/bays;
 const depth=Math.min(4.8,length*.46,width*.34),ceiling=b.height*.696-.15;
 const random=seeded(1057+id),offset=[],span=[],paint=[],finish=[];
 const walnut=0x845234,oak=0xd4a36d,iron=0x272a2e,ivory=0xede2cb,brass=0xd3a15e;
 const floor=document.createElement('canvas');floor.width=256;floor.height=64;
 const ctx=floor.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,256,64);
 ctx.scale(256/width,64/depth);ctx.translate(width*.5,0);
 const solids=[],checkouts=[];
 function box(x,y,d,w,h,l,color,type=0,angle=0){
  if(y<.5&&h>.3&&type!==1&&!angle&&d>.12)solids.push([x,d,w/2,l/2,y,y+h]);
  offset.push(x,y+h/2,-d);span.push(w,h,l);
  paint.push(...channels(color));finish.push(type,angle);
  if(y<.02&&type!==1&&h>.08){
   ctx.save();ctx.translate(x,d);ctx.rotate(angle);
   for(let i=1;i<=5;i++){
    ctx.fillStyle='rgba(0,0,0,.14)';
    ctx.fillRect(-w/2-.043*i,-l/2-.043*i,w+.086*i,l+.086*i);
   }
   ctx.restore();
  }
 }
 // The two corner partitions meet diagonally, so adjacent window displays
 // can occupy the same building without crossing through each other.
 box(0,-.08,depth/2,width,.08,depth+.02,0xada08b,1);
 box(0,ceiling,depth/2,width,.13,depth,0x62574b);
 box(0,0,depth,width-depth*2+.12,ceiling,.08,0xb29374,2);
 for(const s of [-1,1])
  box(s*(width-depth)/2,0,depth/2,depth*Math.SQRT2,ceiling,.064,0xa58c70,2,-s*Math.PI/4);
 const sideKind=side<2||b.kind>=32?b.kind:16+(b.kind-16+7)%16;
 for(let i=0;i<bays;i++){
  const start=i*bay-width/2,center=start+bay/2;
  const style=(sideKind-16+5*i)%16,lobby=b.kind>=32;
  const cafe=!lobby&&[0,3,5,8,15].includes(style);
  const boutique=!lobby&&[1,6,10,11,14].includes(style);
  const color=[0x286258,0x813d31,0x263f52,0x335149,0x613729][style%5];
  const goods=[0xc0472c,0xe5a331,0x2b7873,0xf8dfaa,0x775481,0x608343,0x355678];
  // Intersect the bay with its diagonal corner walls at each working depth.
  function bounds(d){
   const a=Math.max(start+.16,-width/2+d+.12),z=Math.min(start+bay-.16,width/2-d-.12);
   return [(a+z)/2,z-a];
  }
  if(i)box(start,0,depth/2,.1,ceiling,depth,ivory,2);
  if(featured&&!lobby&&ceiling>2.65){
   // A projecting fascia and a recessed light strip sit above the existing door.
   const trim=cafe?0x2c514b:boutique?0x41302a:0x23343d;
   box(center,ceiling-.36,-.13,bay-.12,.31,.33,trim);
   box(center,ceiling-.35,-.304,Math.min(4.2,bay-.22),.25,.022,ivory,style+10);
   box(center,ceiling-.40,-.30,bay-.20,.023,.053,0xffdfaa,3);
   if(cafe){
    box(center,ceiling-.45,-.52,bay-.16,.068,.92,trim);
    box(center,ceiling-.60,-.96,bay-.16,.17,.07,trim);
    for(let panel=0;panel<9;panel++)
     box(start+bay*(panel+.5)/9,ceiling-.59,-1.003,bay*.055,.14,.018,0xd6c7a9);
   }
   for(const end of [-1,1])box(center+end*(bay*.5-.09),.13,-.04,.12,ceiling-.49,.18,trim);
  }
  if(!lobby){
   for(let j=0;j<=6;j++)box(start+bay*(19+j*79)/512,0,.042,.076,ceiling,.1,iron);
   box(center,ceiling-.11,.06,bay,.12,.12,iron);
   box(center,.01,.06,bay,.095,.12,iron);

  }
  for(const s of [-1,0,1]){
   const x=center+s*bay*.265;
   box(x,ceiling-.035,1.48,.86,.04,.35,iron);
   box(x,ceiling-.049,1.48,.68,.02,.22,0xffebba,3);
   if(cafe||lobby){
    box(x,2.16,1.48,.026,ceiling-2.16,.026,iron);
    box(x,2.09,1.48,.29,.14,.29,brass);
    box(x,2.045,1.48,.45,.07,.45,color);
    box(x,2.019,1.48,.38,.032,.38,0xffd698,3);
   }
  }
  function stock(x,d,w,rows){
   const tall=.24+rows*.41;
   box(x,0,d+.17,w,tall,.095,walnut,2);
   for(const s of [-1,1])box(x+s*(w-.076)/2,0,d,.076,tall,.46,walnut,2);
   for(let row=0;row<rows;row++){
    const y=.14+row*.41;
    box(x,y,d,w,.054,.48,oak,2);
    const record=style===13,book=style===7;
    const n=Math.max(1,Math.floor((w-.18)/(record?.356:book?.116:.202))),step=(w-.18)/n;
    for(let j=0;j<n;j++){
     const h=.18+.145*random(),c=goods[(row+Math.floor(j/3)+style)%goods.length];
     box(x+(j-(n-1)/2)*step,y+.054,d-.064,step*.84,record?.32:h,.19,c,record?6:book?7:4);
    }
   }
   box(x,tall-.046,d,w,.046,.49,oak,2);
   box(x,tall-.078,d-.181,w-.14,.025,.04,0xffdfac,3);
  }
  const [rear,rw]=bounds(depth-.05);
  if(!lobby&&rw>1.8){
   const signWidth=Math.min(rw-.28,3.7);
   box(rear,ceiling-.88,depth-.145,signWidth,.74,.15,walnut,2);
   box(rear,ceiling-.85,depth-.233,signWidth-.07,.68,.034,ivory,10+style);
  }
  if(rw>1){
   if(lobby||boutique){
    box(rear,.12,depth-.08,rw,ceiling-.17,.08,color,2);
    for(let j=-1;j<=1;j++){
     box(rear+j*rw*.27,1.06,depth-.147,rw*.21,1.07,.06,brass);
     box(rear+j*rw*.27,1.11,depth-.19,rw*.21-.095,.97,.04,ivory,5);
    }
   }else{
    const sections=Math.ceil(rw/3.1);
    for(let j=0;j<sections;j++)stock(rear+(j-(sections-1)/2)*rw/sections,depth-.28,rw/sections,ceiling>3?5:4);
   }
  }
  // In walk-in retail bays, line up the checkout with the facade opening.
  const retail=!lobby&&!portalOnly&&depth>=2.8;
  const entry=start+bay*.577;
  const checkoutDepth=retail?Math.min(depth*.55,depth-1.45):depth*.61;
  const [middle,mw]=bounds(checkoutDepth+.38);
  const counter=retail?entry:middle+mw*.14;
  const cw=retail?Math.min(3.1,2*(mw/2-Math.abs(counter-middle))-.2):Math.min(5,mw*.49);
  if(retail)checkouts[i]={depth:checkoutDepth,style};
  if(mw>1.4){
   box(counter,0,checkoutDepth,cw,.92,.67,color,2);
   box(counter,.91,checkoutDepth,cw+.1,.086,.77,oak,2);
   box(counter,.81,checkoutDepth-.346,cw,.024,.024,brass);
   box(counter,.996,checkoutDepth,.12,.23,.13,iron);
   box(counter,1.16,checkoutDepth,.42,.26,.07,iron);
   box(counter,1.18,checkoutDepth-.039,.38,.21,.01,0x94c0c1,3);
   if(cw>2.5){
    // Espresso machine or checkout display and a bank of small items.
    const side=counter-cw*.29;
    box(side,1,checkoutDepth,.89,.075,.46,iron);
    if(cafe){
     box(side,1.075,checkoutDepth+.13,.88,.46,.19,0x889194);
     box(side,1.39,checkoutDepth,.89,.18,.45,color);
     for(const s of [-1,1])box(side+s*.22,1.075,checkoutDepth-.1,.14,.165,.14,ivory);
    }else{
     for(let j=-2;j<=2;j++)box(side+j*.15,1.075,checkoutDepth,.137,.22+random()*.14,.19,goods[j+2],4);
    }
   }
   if(!retail&&!cafe&&!boutique&&!lobby&&mw>3)stock(middle-mw*.32,checkoutDepth,mw*.3,3);
  }
  const [front,fw]=bounds(1.49);
  if(fw<1.15||depth<2.8)continue;
  for(const s of [-1,1]){
   const x=front+s*Math.min(3.25,fw*.27);
   const frontage=cafe&&fw>3.8?.9:Math.max(.45,Math.min(2.5,fw*.36)/2);
   if(retail&&Math.abs(x-entry)<frontage+.95)continue;
   if(cafe||lobby){
    // Tables, upholstered chairs and little brass lamps.
    box(x,0,1.01,.45,.055,.45,iron);
    box(x,.055,1.01,.09,.68,.09,brass);
    box(x,.735,1.01,.81,.075,.73,walnut,2);
    box(x,.81,1.01,.115,.19,.115,ivory);
    box(x,1,1.01,.215,.125,.215,0xffdb95,3);
    if(fw>3.8)for(const k of [-1,1]){
     const seat=x+k*.635;
     for(const a of [-1,1])for(const c of [-1,1])box(seat+a*.15,0,1.01+c*.16,.04,.442,.04,iron);
     box(seat,.44,1.01,.43,.105,.45,color);
     box(seat+k*.2,.51,1.01,.07,.41,.45,color);
    }
   }else if(boutique){
    box(x,0,1,.89,.26,.78,oak,2);
    box(x,.26,1,.054,.85,.054,iron);
    box(x,.94,1,.45,.65,.25,s<0?color:0xb95f3d);
    for(const a of [-1,1])box(x+a*.28,1.31,1,.13,.26,.25,s<0?color:0xb95f3d);
    box(x,1.59,1,.14,.09,.13,ivory);
    box(x,1.68,1,.195,.24,.19,ivory);
   }else{
    const sw=Math.min(2.5,fw*.36);
    stock(x,1,sw,2);
    if(sw>1.5){
     for(let j=-2;j<=2;j++){
      const bx=x+j*.267,h=.26+.08*random();
      box(bx,1.06,1,.19,h,.2,goods[(style+j+7)%7],4);
      box(bx,1.06+h,1,.116,.058,.13,brass);
     }
    }
   }
  }
 }
 // A doorway in the middle of each bay, as wide as the furniture beside it allows.
 const doors=[];
 if(!portalOnly&&depth>=2.8)for(let i=0;i<bays;i++){
  // Where the facade's sill already leaves a gap; lobbies use the middle arch.
  let s,half=0;
  for(const at of checkouts[i]?[.577]:b.kind>=32?[.5]:[.577,.423]){
   s=(i+at)*bay-width/2;half=Math.min(.85,bay*.064);
   const entryDepth=checkouts[i]?checkouts[i].depth-.4:1.7;
   for(const [X,D,hx,hl] of solids)if(D-hl<entryDepth)half=Math.min(half,Math.abs(X-s)-hx);
   if(half>=.45)break;
  }
  if(half<.45)continue;
  for(const k of [-1,1])box(s+k*(half+.045),0,.042,.09,ceiling,.12,brass);
  box(s,2.62,.042,half*2,.09,.12,brass);
  box(s,.012,.4,half*1.9,.018,.7,0x5a2e2a);
  doors.push({s,half,open:0,leaves:[],checkout:checkouts[i],bay:i});
 }
 const geo=new T.InstancedBufferGeometry();
 geo.index=cube.index.clone();geo.setAttribute('position',cube.attributes.position.clone());
 geo.setAttribute('normal',cube.attributes.normal.clone());
 for(const [name,array,n] of [['offset',offset,3],['span',span,3],['paint',paint,3],['finish',finish,2]])
  geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(array),n));
 geo.instanceCount=offset.length/3;
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,ceiling/2,-depth/2),Math.hypot(width,ceiling,depth)/2+(featured?1.25:.4));
 const contact=new T.CanvasTexture(floor);contact.flipY=false;
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{nightT,featured:{value:+featured},signs:{value:signs},contact:{value:contact},roomSize:{value:new T.Vector3(width,depth,bay)}},
  vertexShader:shopVertex,fragmentShader:shopFragment});
 const room=new T.Mesh(geo,mat);room.name='Furnished storefront';
 room.position.set(b.x+nx*b.width/2,b.y+.15,b.z+nz*b.length/2);room.rotation.y=Math.atan2(nx,nz);
 function sheet(x,w,y=ceiling/2,h=ceiling,z=.003){
  const window=new T.Mesh(pane,glass);window.name='Shop glazing';
  window.position.set(x,y,z);window.scale.set(w,h,1);room.add(window);return window;
 }
 let from=-width/2+.02;
 for(const door of doors){
  sheet((from+door.s-door.half)/2,door.s-door.half-from);
  sheet(door.s,door.half*2,(2.62+ceiling)/2,ceiling-2.62);
  for(const k of [-1,1]){
   const leaf=sheet(door.s+k*door.half*.5,door.half,1.31,2.62,.02);
   for(const [x,y,w,h] of [[-k*.47,0,.06,1],[0,.488,1,.024],[0,-.48,1,.04]]){
    const rail=new T.Mesh(cube,metal);rail.position.set(x,y,0);rail.scale.set(w,h,.04);leaf.add(rail);
   }
   door.leaves.push(leaf);
  }
  from=door.s+door.half;
  if(door.checkout){
   const {depth:checkoutDepth,style}=door.checkout;
   const tillId=id+':'+door.bay,base=45+style*7;
   const balance=registers.get(tillId)??{cash:base,limit:base,nextDeposit:null};
   const drawer=new T.Mesh(cube,metal);
   drawer.scale.set(.46,.12,.35);
   drawer.position.set(door.s,1.058,-checkoutDepth+.12+(balance.cash?0:.2));
   room.add(drawer);
   const variant=style%3;
   const makeClerk=()=>createWalker(variant,variant,false,['','','STAFF',0x657382,0x1b2534,0xffdc85,'apron']);
   clerks[variant]??=makeClerk();
   const idle=clerks[variant].clone();
   idle.name='Store clerk';
   idle.rotation.y=Math.PI;
   idle.position.set(door.s,0,-checkoutDepth-.69);
   room.add(idle);
   let clerk,phone,ear;
   function react(t,dt,duck,calling){
    const hitAge=t-(till.hitAt??-Infinity);
    const down=!till.hp;
    const stagger=hitAge>=0&&hitAge<.45?Math.sin(Math.PI*hitAge/.45):0;
    if(!duck&&!calling&&!down&&!stagger&&!till.threatened){
     clerk?.removeFromParent();clerk=phone=ear=null;
     idle.visible=true;return;
    }
    if(!clerk){
     clerk=makeClerk();
     clerk.name=idle.name;clerk.position.copy(idle.position);clerk.rotation.copy(idle.rotation);
     room.add(clerk);idle.visible=false;
     phone=new T.Mesh(cube,metal);
     phone.scale.set(.067,.125,.018);
     phone.position.set(.015,.02,0);
     clerk.sockets.hands[1].add(phone);
     ear=new T.Vector3();
    }
    clerk.userData.surrender=till.threatened&&!down;
    clerk.userData.pose=down?'down':till.threatened?'surrender':calling?'calling':'ducking';
    clerk.rotation.x=down?1.52*T.MathUtils.smoothstep(hitAge,0,.38):0;
    clerk.userData.update(t,dt,0,0,{crouch:down?0:duck,stagger});
    phone.visible=!down&&!till.threatened&&calling>.1;
    if(phone.visible)clerk.userData.reachFor(clerk.localToWorld(ear.set(-.13,1.6-.44*duck,.02)),1,calling);
   }
   const till=door.till={id:tillId,depth:checkoutDepth,drawer,react,base,balance,person:idle,hp:40,
    animate(t,dt){
     react(t,dt,0,0);
     if(till.hp&&t-till.hitAt>=.45)delete till.hitAt;
    },
    hit(power,t){
     till.hp=Math.max(0,till.hp-power);
     till.hitAt=t;
     return !till.hp;
    }
   };
  }
  door.x=room.position.x+nz*door.s;door.z=room.position.z-nx*door.s;
 }
 sheet((from+width/2-.02)/2,width/2-.02-from);
 room.userData.walk={doors,solids,depth,width,nx,nz,footprint:{...room.position,nx,nz,depth,width}};
 return room;
}

const shopVertex=`
 attribute vec3 offset,span,paint;
 attribute vec2 finish;
 varying vec3 P,N,C,local;
 varying float part;
 void main(){
  float a=finish.y;
  mat2 turn=mat2(cos(a),-sin(a),sin(a),cos(a));
  P=position*span;P.xz=turn*P.xz;P+=offset;
  N=normal;N.xz=turn*N.xz;
  local=position;C=paint;part=finish.x;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
 }`;
const shopFragment=`
 uniform float nightT,featured;
 uniform vec3 roomSize;
 uniform sampler2D contact,signs;
 varying vec3 P,N,C,local;
 varying float part;
 void main(){
  float width=roomSize.x,depth=roomSize.y,bay=roomSize.z;
  float x=mod(P.x+width*.5,bay)-bay*.5;
  float d=-P.z;
  float kind=floor(part+.5);
  vec3 base=C;
  if(kind==1.){
   vec2 tile=abs(fract(P.xz*1.18)-.5);
   base*=1.-.18*smoothstep(.476,.495,max(tile.x,tile.y));
   base*=texture2D(contact,vec2(P.x/width+.5,d/depth)).r;
  }else if(kind==2.){
   float grain=sin(P.y*162.+sin(P.x*4.+P.z*3.)*4.);
   base*=.98+.038*grain;
  }else if(kind==4.){
   float label=1.-smoothstep(.13,.16,abs(local.y+.04));
   base=mix(base,vec3(.97,.88,.69),label*.78);
   if(abs(local.y+.024)<.031&&abs(local.x)<.29)base*=.42;
   base*=.85+.15*smoothstep(-.49,-.29,local.y);
  }else if(kind==6.){
   float r=length(local.xy);
   base=mix(base,vec3(.09,.09,.095),step(.105,r)*step(r,.42));
   if(r<.025)base=vec3(.97,.83,.59);
  }else if(kind==7.){
   if(abs(abs(local.y)-.35)<.026)base=vec3(.93,.78,.54);
  }else if(kind==5.){
   vec2 q=local.xy;
   base=mix(base,vec3(.81,.34,.18),1.-smoothstep(.256,.26,length(q-vec2(.05,.13))));
   if(q.y<-.15+q.x*.34)base=vec3(.14,.31,.31);
   if(q.y<-.29-q.x*.25)base=vec3(.16,.19,.21);
  }
  // Each bay has three ceiling fixtures and a warm strip over its rear wall.
  vec3 light=vec3(.36,.33,.31)+vec3(.38,.42,.47)*(1.-nightT*.85)*exp(-d*.48);
  for(int i=-1;i<=1;i++){
   vec3 ray=vec3(float(i)*bay*.265-x,3.05-P.y,d-1.48);
   float square=dot(ray,ray);
   float cone=smoothstep(.18,.82,ray.y*inversesqrt(square+.01));
   light+=vec3(1.,.81,.57)*(.17+max(dot(N,normalize(ray)),0.))*cone*3.5/(2.+square);
  }
  light+=vec3(.55,.39,.19)*smoothstep(depth-1.5,depth,d)*smoothstep(.08,1.65,P.y);
  float ao=.69+.31*smoothstep(0.,.42,P.y);
  if(kind==1.)ao=.55+.45*smoothstep(0.,.62,min(depth-d,bay*.5-abs(x)));
  vec3 rgb=base*light*ao*(.89+.12*N.y+.075*N.z-.065*N.x);
  rgb*=1.+featured*nightT*.34*exp(-max(d,0.)*.27);
  if(kind==3.)rgb=base*(1.+nightT*(.12+.90*featured));
  if(kind>=10.){
   float id=kind-10.;
   vec2 uv=vec2(mod(id,4.),floor(id*.25))+vec2(.5+local.x,.5-local.y)*.988+.006;
   rgb=texture2D(signs,uv*.25).rgb*(.9+.1*nightT);
  }
  gl_FragColor=vec4(rgb,1.);
 }`;
