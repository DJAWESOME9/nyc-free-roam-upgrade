'use strict';
// Each item has a base value, bag space, interaction and collection time.
const heistTypes={
 Bank:{category:'banks',pin:'#69efb3',label:'Bank',color:'#164456',stars:3,response:32,brief:'Grab teller cash or drill the vault. Watch the drill heat.',goods:[
  ['Teller cash',1200,1,'cash',2],['Cash tray',1850,2,'cash',2.6],['Bearer bonds',2600,2,'bonds',3],['Vault reserve',8700,3,'vault',3.6]]},
 Jewelry:{category:'jewelers',pin:'#f597d5',label:'Jewelry store',color:'#432642',stars:2,response:26,brief:'Smash the cases and scoop up the pieces.',goods:[
  ['Register',550,1,'cash',1.2],['Gold watches',1250,2,'watches',1.6],['Emeralds',1800,2,'gems',1.8],['Pink diamonds',3600,3,'diamonds',2.5]]},
 Pawn:{category:'pawn',pin:'#fbc072',label:'Pawn shop',color:'#8d391f',stars:1,response:22,brief:'Appraise secondhand goods before packing them. A rare find can be worth more than a full bag.',goods:[
  ['Register',380,1,'cash',1],['Studio camera',680,2,'camera',1.3],['Turntable',840,3,'vinyl',1.5],['Vintage guitar',1150,3,'guitar',2]]},
 Arms:{category:'arms',pin:'#8eb69a',label:'Gun shop',color:'#304839',stars:2,response:29,brief:'Break the cases for weapons and ammo. Keep the cashier from reaching the exit.',goods:[
  ['Register',420,1,'cash',1.2],['Pistol case',0,1,'weapon',1.5,[[2,36,true]]],['SMG case',0,2,'weapon',2,[[4,90,true]]],
  ['Ammo case',0,2,'ammo',1.8,[[2,36],[4,90],[6,18],[5,90]]]]}
};
// Each branch has a stable stock list. The maximum must fit in the six-slot bag.
function storeStock(a){
 const spec=heistTypes[a.kind];
 const rand=seeded(Math.round(a.b.x*137+a.b.z*991));
 const scale=a.kind==='Bank' ? 1.25+rand()*.65 : a.kind==='Jewelry' ? .8+rand()*.38 : .48+rand()*.28;
 const values=spec.goods.map(([name,base],i)=>{
  const variety=a.kind==='Pawn'&&i ? .72+rand()*.55 : .94+rand()*.12;
  return Math.round(base*scale*variety/5)*5;
 });
 let max=0;
 for(let mask=1;mask<1<<values.length;mask++){
  let slots=0,value=0;
  values.forEach((amount,i)=>{
   if(mask&(1<<i)){slots+=spec.goods[i][2];value+=amount}
  });
  if(slots<=6)max=Math.max(max,value);
 }
 const summary=a.kind==='Arms'?'Weapons & ammunition cases':'$'+values[0].toLocaleString('en-US')+' cash · $'+max.toLocaleString('en-US')+' max';
 return {values,max,summary};
}
function addHeistStores(add,real){
 const spots=real?[
  ['Union Jewelers','Jewelry',250,6410],['Broadway Pawn','Pawn',-410,4600],['Lexington Exchange','Pawn',1100,3390],['Hudson Trust','Bank',-130,4680]
 ]:[
  ['Hudson Trust','Bank',0,-1390],['Uptown Federal','Bank',115,-3350],['Garden State Trust','Bank',-4470,270],
  ['Hudson Gems','Jewelry',-209,-1860],['Kings Gold','Jewelry',2730,2430],['Flushing Diamonds','Jewelry',5240,-2830],
  ['Riverfront Jewelers','Jewelry',-2060,340],['Bronx Watch Co.','Jewelry',675,-5350],
  ['Delancey Pawn','Pawn',454,640],['Crown Exchange','Pawn',2950,1750],['Astoria Trade','Pawn',2800,-2570],
  ['Metro Pawn','Pawn',-4320,405],['Fordham Exchange','Pawn',1040,-5840],['St. George Pawn','Pawn',-1900,5460]
 ];
 for(const s of spots)add(...s);
}
function markHeistStore(a){
 const spec=heistTypes[a.kind];
 if(!spec)return;
 a.category=spec.category;a.stock=storeStock(a);
 cityLabel(a.sign,spec.label.toUpperCase(),0,4.63,.08,spec.color,4.65);
 const trim=new T.Mesh(new T.BoxGeometry(4.85,.1,.88),new T.MeshBasicMaterial({color:0xffca75}));
 trim.position.set(0,3.05,.39);a.sign.add(trim);
}
function heistFloor(k,place,D){
 const {scene,box,sign,guest,ink,brass,white,motion,random}=k;
 const spec=heistTypes[place.kind],bank=place.kind==='Bank',gems=place.kind==='Jewelry',arms=place.kind==='Arms';
 const exit={x:0,z:D-1.75},people=[],points=[],assets=new Map();
 function group(parent,x=0,y=0,z=0){
  const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;
 }
 function mesh(parent,shape,c,x,y,z,w,h,d){
  if(!assets.has(shape))assets.set(shape,shape==='gem'?new T.OctahedronGeometry(1):shape==='disk'?new T.CylinderGeometry(1,1,1,32):shape==='ring'?new T.TorusGeometry(1,.08,6,24):new T.BoxGeometry());
  if(!assets.has(c))assets.set(c,new T.MeshStandardMaterial({color:c,roughness:.33,metalness:.23}));
  const m=new T.Mesh(assets.get(shape),assets.get(c));m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m;
 }
 const cube=(g,...args)=>mesh(g,'cube',...args);
 const accent=bank?0x1d4f5b:gems?0x4c3049:arms?0x465a4b:0x853419;
 // Brass-inlaid aisle, with a clear path back from each counter to the door.
 for(const s of [-1,1]){
  box(s*.91,.017,D-9,.04,.014,15,brass);
  for(let j=0;j<5;j++){
   const z=D-4-3*j;
   box(s*2.88,4.1,z,.035,.9,.035,brass);
   box(s*2.88,4.03,z,1.5,.09,.22,0xffe6c1,false,1);
  }
  
 }
 // Hostages: they drop when the gun comes out, and now and then one gets brave.
 const hostages=[[-.95,D-4.6,.5],[1.05,D-6.9,-.7],[-1,D-10.6,.9],[1.1,D-13.2,-.4]].map(([x,z,turn])=>{
  const o=guest(x,0,z,0,PI+turn);people.push(o);return o;
 });
 const clerk=guest(-2.25,0,D-6.38,0,PI,['','','STAFF',bank?0x235367:gems?0x402d46:0x657382,0x1b2534,0xffdc85,bank||gems?'suit':'apron']);
 const cashierFights=arms&&random()<.42;
 let cashierGun=null,cashierFlash=null;
 if(arms){
  cashierGun=carriedModel(2);
  cashierGun.traverse(o=>{
   if(o.geometry)o.geometry=o.geometry.clone();
   if(o.material)o.material=o.material.clone();
  });
  cashierFlash=new T.Mesh(new T.OctahedronGeometry(.105),new T.MeshBasicMaterial({color:0xffcc70}));
  cashierFlash.position.set(0,.07,-cashierGun.userData.muzzle-.075);
  cashierFlash.visible=cashierGun.visible=false;
  cashierGun.add(cashierFlash);clerk.sockets.hands[1].add(cashierGun);
  motion.push((t,dt)=>{
   if(clerk.userData.counterCrouch)clerk.userData.update(t,dt,0,0,{crouch:clerk.userData.counterCrouch});
  });
 }
 // The live marker follows the current interaction rather than a fixed camera angle.
 const marker=group(scene);marker.visible=false;
 const light=new T.MeshBasicMaterial({color:0xffbc40});
 const point=new T.Mesh(new T.ConeGeometry(.135,.22,4),light);
 point.rotation.z=PI;marker.add(point);
 const response=storeResponse(k,D);
 const exitLight=new T.PointLight(0x3cff95,0,7);
 exitLight.position.set(0,1.9,D-.72);scene.add(exitLight);
 motion.push((t,dt)=>{
  point.position.y=.085*Math.sin(t*4);point.rotation.y=t;
 });
 const beacon=new T.PointLight(0xff3221,0,10);beacon.position.set(0,3.2,D-7);scene.add(beacon);
 const coords=[[-2.22,5.15],[2.35,8.25],[-2.35,11.85],[0,15.85]];
 for(const [i,[name,base,slots,kind,seconds,gear]] of spec.goods.entries()){
  const [x,depth]=coords[i],z=D-depth,vault=kind==='vault',wide=vault?3.33:2.52;
  const root=group(scene,x,0,z),stock=group(root,0,1.04,0);
  const a={x,z,name,base,slots,kind,seconds,stock,root,gear,glass:(gems||arms)&&i>0,appraise:!bank&&!gems&&!arms&&i>0};
  points.push(a);
  box(x,0,z,wide,.97,1.19,accent,true);
  box(x,.95,z,wide+.07,.08,1.25,bank?0xc4cfd0:ink);
  for(const y of [.1,.85])box(x,y,z+.606,wide,.032,.02,brass);
  sign(name.toUpperCase(),x,.49,z+.621,wide*.89,.41,spec.color,'#fff0c2');
  if(i===0){
   cube(root,ink,-.78,1.11,0,.49,.13,.36);
   cube(root,ink,-.78,1.33,0,.49,.36,.075);
   cube(root,0x6edab4,-.78,1.34,.044,.41,.24,.01);
   sign(bank?'TELLER  01':'CHECKOUT',x,2.74,z,2.4,.47,spec.color);
   for(const dx of [-1.08,1.08])box(x+dx,2.95,z,.02,2.05,.02,brass);
  }
  if(vault){
   for(const s of [-1,1])cube(root,0x4e6173,s*1.52,1.92,0,.27,2.1,1.28);
   cube(root,0x4e6173,0,2.94,0,3.3,.18,1.27);
   cube(root,ink,0,1.91,-.57,3.15,2,.12);
   a.door=group(root,-1.39,1.94,.6);
   cube(a.door,0x788798,1.39,0,0,2.78,1.84,.16);
   for(const [r,c,d] of [[.87,ink,.1],[.78,0xb6c7cf,.16],[.62,0x526474,.22],[.19,brass,.28]])
    mesh(a.door,'disk',c,1.39,0,d,r,.09,r).rotation.x=PI/2;
   for(let n=0;n<3;n++)cube(a.door,brass,1.39,0,.32,.065,1.11,.075).rotation.z=n*PI/3;
   mesh(a.door,'ring',brass,1.39,0,.32,.53,.53,.52);
  }
  if(kind==='cash'||vault||kind==='bonds'){
   const count=vault?15:kind==='bonds'?3:6;
   for(let j=0;j<count;j++){
    const x=(j%3-1)*.42+(i===0?.32:0),y=.061+Math.floor(j/3)*.122;
    cube(stock,kind==='bonds'?0xeedcb5:vault?0xf8b533:0x6bb685,x,y,0,.39,.119,.29);
    cube(stock,white,x,y,0,.077,.127,.307);
   }
  }else if(a.glass){
   a.cover=group(root,0,1.04,0);
   const pane=cube(a.cover,0xa8deef,0,.36,0,2.45,.74,1.17);
   pane.material.transparent=true;pane.material.opacity=.24;pane.material.depthWrite=false;
   for(const s of [-1,1]){
    cube(a.cover,brass,s*1.2,.37,.55,.04,.74,.04);
    cube(a.cover,brass,0,.74,s*.56,2.44,.036,.04);
   }
   if(kind==='weapon'){
    const item=carriedModel(gear[0][0]);
    item.traverse(o=>{
     if(o.geometry)o.geometry=o.geometry.clone();
     if(o.material)o.material=o.material.clone();
    });
    item.rotation.y=PI/2;item.scale.setScalar(2.4);item.position.set(.15,.26,0);stock.add(item);
   }else for(let j=-2;j<=2;j++){
    const pos=j*.44;
    if(kind==='ammo'){
     cube(stock,j%2?0x657758:0xb89356,pos,.16,0,.37,.3,.48);
     cube(stock,white,pos,.22,.246,.21,.12,.014);
     continue;
    }
    cube(stock,0xece0d5,pos,.08,0,.36,.16,.41);
    if(kind==='watches'){
     mesh(stock,'ring',brass,pos,.31,0,.132,.15,.13).rotation.y=PI/2;
     mesh(stock,'disk',0xf5c261,pos,.34,.13,.114,.07,.114).rotation.x=PI/2;
    }else{
     const gem=mesh(stock,'gem',kind==='gems'?0x09ce94:0xff78b7,pos,.36,0,.179,.21,.179);
     motion.push(t=>gem.rotation.y=t+j);
    }
   }
   a.fragments=Array.from({length:20},()=>mesh(root,'gem',0xd2f8ff,random()*2.2-1.1,1.35,.57,.036,.112,.051));
   for(const bit of a.fragments)bit.visible=false;
  }else if(kind==='camera'){
   cube(stock,ink,0,.27,0,.85,.53,.38);cube(stock,ink,0,.61,0,.36,.19,.29);
   mesh(stock,'disk',0x456d89,0,.27,.32,.22,.38,.22).rotation.x=PI/2;
  }else if(kind==='vinyl'){
   cube(stock,0xd7c4a1,0,.16,0,1.46,.31,.99);
   mesh(stock,'disk',ink,0,.34,0,.46,.065,.46);
   mesh(stock,'disk',0xee592d,0,.38,0,.16,.019,.16);
   cube(stock,ink,.48,.42,0,.06,.08,.78).rotation.y=.3;
  }else{
   for(const [y,r] of [[.39,.42],[.85,.31]])mesh(stock,'disk',0xec9430,0,y,0,r,.19,r).rotation.x=PI/2;
   mesh(stock,'disk',ink,0,.68,.1,.15,.02,.15).rotation.x=PI/2;
   cube(stock,0x5d2a15,0,1.54,0,.148,1.34,.12);
   for(const dx of [-.04,0,.04])cube(stock,white,dx,1.23,.13,.008,1.85,.008);
  }
  motion.push((t,dt)=>{
   if(a.door&&a.open)a.door.rotation.y=Math.max(-1.77,a.door.rotation.y-dt*2.5);
   if(a.broken!=null&&a.broken<.8){
    a.broken+=dt;const u=a.broken;
    a.fragments.forEach((bit,j)=>{
     bit.visible=u<.75;bit.position.y=Math.max(.06,1.35+u*(j%4)-6*u*u);bit.position.z=.57+Math.min(.75,u)*(.4+j%3*.35);bit.rotation.x=u*j;
    });
   }
   if(a.taken){stock.scale.multiplyScalar(Math.exp(-dt*8));stock.position.y+=dt*.73}
  });
 }
 motion.push(t=>beacon.intensity=clerk.userData.surrender?4+3.5*Math.sin(t*9):0);
 // Thermal drill that clamps onto the vault door while it is being cut.
 const vaultPoint=points.find(a=>a.kind==='vault');
 let drill=null;
 if(vaultPoint){
  const rig=group(vaultPoint.door,1.39,-.02,.46),bit=group(rig);
  cube(rig,0xd8661f,0,0,.2,.34,.26,.34);cube(rig,0x20242c,0,0,.4,.2,.18,.12);
  cube(rig,0x20242c,0,-.2,.2,.09,.22,.09);
  mesh(bit,'disk',0xc9d2da,0,0,-.04,.04,.22,.04).rotation.x=PI/2;
  const glow=new T.PointLight(0xff9a2e,0,4);glow.position.set(0,0,-.05);rig.add(glow);
  const sparkMat=new T.MeshBasicMaterial({color:0xffd36b}),sparkGeo=new T.BoxGeometry(.02,.02,.06);
  const sparks=Array.from({length:26},()=>{const m=new T.Mesh(sparkGeo,sparkMat);rig.add(m);m.visible=false;return m});
  rig.visible=false;
  drill={rig,on:false};
  motion.push(t=>{
   if(!rig.visible)return;
   bit.rotation.z=drill.on?t*40:bit.rotation.z;
   glow.intensity=drill.on?5+3*Math.sin(t*37):0;
   sparks.forEach((m,i)=>{
    m.visible=drill.on;
    const u=(t*2.6+i*.137)%1,a=i*2.399;
    m.position.set(Math.cos(a)*u*.55,Math.sin(a)*u*.45-u*u*.6,.04+u*.35);m.lookAt(0,0,0);
   });
  });
 }
 function stand(o,down){
  o.userData.surrender=true;o.userData.held=true;
  o.rotation.order='YXZ';o.rotation.x=down?-PI/2+.04:0;o.position.y=down?.2:0;
 }
 return {exit,points,response,clerk,hostages,drill,cashierFights,cashierGun,cashierFlash,
  inSight:camera=>cashierInSight(camera,clerk,people,k.walls),
  aimedAt:(camera,o)=>aimingAt(camera,o.position,k.walls),
  down:o=>stand(o,true),
  rise:o=>{stand(o,false);o.userData.surrender=false},
  focus(a,alarm=false){
  marker.visible=!!a;
  if(a){
   marker.position.set(a.x,a===exit?2.22:a.kind==='vault'?3.35:a.kind==='guitar'?3.6:a.glass&&!a.broken?2.08:1.84,a.z);
   light.color.setHex(a===exit?0x43ffc3:alarm?0xff2d2d:0xffbc40);
   if(alarm)marker.position.y=2.25;
  }
  exitLight.intensity=a===exit?5:0;
  if(a===clerk.position)marker.position.set(a.x,2.2,a.z);
 },panic(){
  clerk.userData.surrender=true;
  for(const o of hostages)stand(o,true);
 }};
}

// Is the middle of the screen on this person, standing or flat on the floor?
function aimingAt(camera,at,walls){
 const origin=camera.position,dir=camera.getWorldDirection(new T.Vector3());
 const ray=new T.Ray(origin,dir),hit=new T.Vector3();
 const box=new T.Box3(new T.Vector3(at.x-.55,0,at.z-.55),new T.Vector3(at.x+.55,1.95,at.z+.55));
 if(!ray.intersectBox(box,hit))return false;
 const far=hit.distanceTo(origin),wall=new T.Box3(),point=new T.Vector3();
 if(far>16)return false;
 return !walls.some(([x,z,w,d,low,high])=>{
  wall.min.set(x-w+.3,low,z-d+.3);wall.max.set(x+w-.3,high,z+d-.3);
  return ray.intersectBox(wall,point)&&point.distanceTo(origin)<far-.4;
 });
}

// Optional crew. Each one changes the job and takes a share of the take.
const heistCrew=[
 {id:'hacker',name:'Nyx',role:'Hacker',cut:.12,perk:'Loops the cameras · 12 more seconds before response'},
 {id:'muscle',name:'Big Tony',role:'Crowd control',cut:.14,perk:'Hostages stay scared longer · more time to stop a hero'},
 {id:'driver',name:'Rosa',role:'Driver',cut:.1,perk:'Waits outside with your car running · shake them within 60 m, not 75'}
];

function heistSystem(api){
 const {p,doors,pursuit,money,row,note,save,mark,close,earn,notify,models}=api;
 const make=(tag,id,html)=>{const el=document.createElement(tag);el.id=id;el.hidden=true;el.innerHTML=html;document.body.append(el);return el};
 const panel=make('section','heist','<header><span></span><b></b></header><div class="crowd"><em>CROWD</em><u><i></i></u></div><div class="haul"><strong></strong><div class="space"></div></div><div class="instruction"></div><div class="dial" hidden><i></i><b></b></div><div class="pick"><button></button><button></button></div>');
 const [head,crowdBar,haul,tip,dial,choices]=panel.children;
 const [primary,exit]=choices.children;
 const cycle=document.createElement('button');choices.insertBefore(cycle,exit);
 cycle.textContent=controls.name('KeyT')+' · Next';
 cycle.onclick=nextLoot;
 const marks=Array.from({length:6},()=>haul.lastChild.appendChild(document.createElement('i')));
 const radioBox=make('div','heistRadio','<b></b><span></span>');
 const card=make('div','heistResult','<div><h2></h2><p></p><ul></ul><strong></strong><button>Continue</button></div>');
 card.querySelector('button').onclick=()=>card.hidden=true;
 const put=(el,value)=>{if(el.textContent!==value)el.textContent=value};
 const kindOf=a=>heistTypes[a.kind];
 const distance=a=>Math.hypot(p.x-a.x,p.z-a.z);
 const remaining=a=>Math.max(0,Math.ceil(((api.data.restock?.[key(a)]||0)-Date.now())/1000));
 const key=a=>a.kind+'@'+Math.round(a.b.x)+','+Math.round(a.b.z);
 const stars=h=>Math.min(5,h.spec.stars+Number(!!h.prize)+Number(!!h.big)+Number(h.time<=0));
 const crew=()=>heistCrew.filter(c=>(api.data.crew||[]).includes(c.id));
 const escapeRange=h=>h.has.driver?60:75;
 const returnFire=document.createElement('button');
 returnFire.textContent='Fire';returnFire.hidden=true;returnFire.onclick=fireAtCashier;
 choices.insertBefore(returnFire,exit);
 const aim=make('div','cashierAim','');
 // The Big Score: case a bank, collect the gear, then take the vault for four times the money.
 const goal=make('div','heistGoal','<em></em><span></span><button>GPS</button>');
 // Cash and wanted stars, top right. Free Mode has no wallet, so it shows what you have stolen.
 const wallet=make('div','gtaHud','<strong></strong><em></em><div>★★★★★</div><small></small>');
 document.getElementById('hud').append(wallet);wallet.hidden=false;
 const [cash,delta,starRow,chase]=wallet.children;
 starRow.replaceChildren(...Array.from({length:5},()=>Object.assign(document.createElement('i'),{textContent:'★'})));
 let shown=null,shownLife=null,shownStars=-1,deltaTimer=0,painted=0,rolling=0,liveTimer=0;
 // Count the total from what is on screen to the new balance.
 function roll(){
  cancelAnimationFrame(rolling);
  const from=painted,to=shown,start=performance.now();
  const step=now=>{
   const f=Math.max(0,Math.min(1,(now-start)/900));painted=from+(to-from)*(1-(1-f)**3);
   put(cash,money(painted));if(f<1)rolling=requestAnimationFrame(step);
  };
  rolling=requestAnimationFrame(step);
 }
 // Gains pop up mid-screen and fly into the total. Losses peel off it and drop away.
 function fly(change){
  const up=change>0,chip=document.createElement('b');
  chip.className='moneyFly '+(up?'up':'down');chip.textContent=(up?'+':'−')+money(Math.abs(change));
  document.body.append(chip);
  wallet.classList.add('live');clearTimeout(liveTimer);liveTimer=setTimeout(()=>{wallet.classList.remove('live');deltaTimer=0;put(delta,'');delta.className=''},3200);
  cash.hidden=false;
  const box=cash.getBoundingClientRect(),x=box.width?box.left+box.width/2:innerWidth-90,y=box.width?box.top+box.height/2:130;
  const at=(px,py,size)=>'translate('+px+'px,'+py+'px) translate(-50%,-50%) scale('+size+')';
  const mx=innerWidth/2,my=innerHeight*.36,time=up?1150:1000,land=up?time-60:0;
  chip.animate(up?[
   {transform:at(mx,my+26,.4),opacity:0},{transform:at(mx,my,1.35),opacity:1,offset:.2},
   {transform:at(mx,my-8,1.15),opacity:1,offset:.55,easing:'cubic-bezier(.55,0,.85,.4)'},{transform:at(x,y,.55),opacity:.9}
  ]:[
   {transform:at(x,y,.6),opacity:0},{transform:at(x-24,y+44,1.2),opacity:1,offset:.25},{transform:at(x-44,y+150,.9),opacity:0}
  ],{duration:time,fill:'forwards'}).onfinish=()=>chip.remove();
  setTimeout(()=>{
   roll();
   cash.animate([{transform:'scale(1)',filter:'brightness(1)'},{transform:'scale(1.4)',filter:'brightness(1.8)',color:up?'#d8ffd6':'#ff7a6e',offset:.4},{transform:'scale(1)',filter:'brightness(1)'}],{duration:520});
  },land);
 }
 function walletTick(dt){
  // Free Mode cash is a starting stake plus what jobs paid, less auto shop parts.
  const life=!!p.lifeMode,value=life?api.data.cash+api.data.bank:Math.max(0,10000+(api.data.lootTotal||0)-(api.data.spent||0));
  if(value!==shown||life!==shownLife){
   const change=life===shownLife?value-shown:0;shown=value;shownLife=life;
   wallet.classList.toggle('free',!life);
   if(change){put(delta,(change>0?'+':'−')+money(Math.abs(change)));delta.className=change>0?'up':'down';deltaTimer=3.2;fly(change)}
   else{cancelAnimationFrame(rolling);painted=value;put(cash,money(value));cash.hidden=!life&&!value}
  }
  if(deltaTimer&&(deltaTimer=Math.max(0,deltaTimer-dt))===0){put(delta,'');delta.className=''}
  put(chase,p.police&&p.chaseNote||'');
  const level=p.wanted||0;
  if(level!==shownStars){shownStars=level;[...starRow.children].forEach((el,i)=>el.className=i>=5-level?'on':'');starRow.className=level?'hot':''}
 }
 const scoreDoor=id=>doors.find(a=>kindOf(a)&&key(a)===id);
 const score=()=>api.data.score;
 const steps={
  1:s=>({a:scoreDoor(s.bank),text:'Case '+scoreDoor(s.bank)?.name+'. Walk in calmly and get a look at the vault.'}),
  2:s=>({a:scoreDoor(s.pawn),text:'Pick up the thermal lance at '+scoreDoor(s.pawn)?.name+'. Ask at the counter.'}),
  3:s=>({a:scoreDoor(s.bank),text:'Hit '+scoreDoor(s.bank)?.name+'. Draw on the cashier when you are ready.'})
 };
 // Car orders: jack the body style Vince asks for and drive it to his garage before the clock runs out.
 let boost=null,race=null;
 const turf=turfSystem({clearSave:()=>api.clearActivitySave('side'),p,city:api.city,scene:api.scene,life:api.life,road:api.road,say:api.say,hurt:api.hurt,gunshot:api.gunshot,ammo:api.ammo,
  mark:a=>api.mark(a),clearGPS:()=>api.clearGPS(),radio:(who,line)=>radio(who,line),result:(...a)=>result(...a),
  win(pay,bodies){
   const d=api.data;d.turf=(d.turf||0)+1;
   if(!p.lifeMode)d.lootTotal=(d.lootTotal||0)+pay;
   save();earn(pay,'Turf war');goal.hidden=true;
   result(true,'CORNER TAKEN','The Harbor Kings are done here',[['Kings down',String(bodies)],['Corners taken',String(d.turf)]],'Your take '+money(pay));
  }});
 const truck=armoredSystem({clearSave:()=>api.clearActivitySave('side'),p,city:api.city,scene:api.scene,life:api.life,doors,road:api.road,say:api.say,hurt:api.hurt,gunshot:api.gunshot,ammo:api.ammo,money,
  radio:(who,line)=>radio(who,line),result:(...a)=>result(...a),blast:api.crash,
  chase:()=>pursuit.enable(true),calm:()=>pursuit.enable(false),alarm:n=>pursuit.alarm(n,{}),pending:()=>p.police&&pursuit.dispatchPending,
  win(value,bags,guards){
   const d=api.data;d.trucks=(d.trucks||0)+1;
   if(!p.lifeMode)d.lootTotal=(d.lootTotal||0)+value;
   save();earn(value,'Armored truck');goal.hidden=true;
   result(true,'TRUCK ROBBED','Sentinel will not forget you',[['Bags',bags+' of 3'],['Guards down',String(guards)],['Trucks robbed',String(d.trucks)]],'Your take '+money(value));
  }});
 const fares=faresSystem({p,models:api.models,city:api.city,scene:api.scene,doors,road:api.road,say:api.say,money,mark:a=>api.mark(a),clearGPS:()=>api.clearGPS(),radio:fareRadio,
  paid(total,label){const d=api.data;d.fares=(d.fares||0)+1;if(!p.lifeMode)d.lootTotal=(d.lootTotal||0)+total;save();earn(total,label)}});
 let tale=null;
 const story=storySystem({data:()=>api.data,save,money,radio:(who,line)=>radio(who,line),result:(...a)=>result(...a),
  pay(amount){if(!p.lifeMode)api.data.lootTotal=(api.data.lootTotal||0)+amount;earn(amount,'Story bonus')},
  // Each chapter starts the same job the phone would.
  start:{
   car(){if(api.job)return busy();endRace();startBoost()},
   race(){if(api.job)return busy();startRace()},
   turf(){if(api.job)return busy();if(!api.arm())return false;endRace();boost=null;truck.cancel();turf.start()},
   truck(){if(api.job)return busy();if(!api.arm())return false;endRace();boost=null;turf.cancel();truck.start()},
   score(){if(api.job)return busy();if(score())return api.mark(steps[score().step](score()).a);startScore()}
  }});
 function busy(){api.say('End your work shift first');return false}
 goal.lastChild.onclick=()=>{const s=score();if(tale)story.begin();else if(turf.active)api.mark(turf.spot);else if(fares.active){if(fares.spot)api.mark(fares.spot)}else if(race)api.mark(race.points[race.next]);else if(boost)api.mark(boost.to);else if(s)api.mark(steps[s.step](s).a)};
 // Street races: beams mark the checkpoints and the clock starts when you first roll.
 let beams=null;
 function showBeams(){
  beams??=[0,1].map(i=>{
   const m=new T.Mesh(new T.CylinderGeometry(i?3:7,i?3:7,i?28:60,24,1,true),new T.MeshBasicMaterial({color:i?0x63ebbf:0xffc02e,transparent:true,opacity:i?.22:.38,side:T.DoubleSide,depthWrite:false,fog:false}));
   api.scene.add(m);return m;
  });
  beams.forEach((m,i)=>{
   const at=race?.points[race.next+i];m.visible=!!at;
   if(at)m.position.set(at.x,at.y+m.geometry.parameters.height/2,at.z);
  });
 }
 function startRace(){
  const points=[];
  let from={x:p.x,z:p.z},length=0;
  // A lap of the surrounding blocks, snapped to real roads.
  for(const [dx,dz] of [[0,-230],[210,-250],[230,-30],[210,190],[0,200],[0,0]]){
   const at=api.road(p.x+dx,p.z+dz,p.yaw);
   if(Math.hypot(at.x-from.x,at.z-from.z)<60)continue;
   length+=Math.hypot(at.x-from.x,at.z-from.z);from=at;
   points.push({...at,name:'Checkpoint '+(points.length+1)});
  }
  if(points.length<3)return api.say('No room for a race here · Move closer to the middle of town');
  const limit=Math.round(18+length/13);
  boost=null;race={points,next:0,limit,left:limit,started:false};
  radio('DEZ','Loop the blocks. Beat '+limit+' seconds and the money is yours. Clock starts when you roll.');
  // On foot, your car is brought round to the curb.
  if(p.mode===0){if(api.inside)api.mark(points[0]);api.getaway();radio('DEZ','Your car is at the curb. Beat '+limit+' seconds round the blocks. Clock starts when you roll.')}
  api.mark(points[0]);showBeams();
 }
 function endRace(){if(race)api.clearActivitySave('side');race=null;api.clearGPS();showBeams();goal.hidden=true}
 function raceTick(dt){
  const r=race;
  r.started||=p.mode===1&&Math.abs(p.speed)>2;
  if(r.started)r.left-=dt;
  if(!p.health||r.left<=0){
   const got=r.next;endRace();result(false,'RACE LOST','Dez keeps the money',[['Checkpoints',got+' of '+r.points.length]],'$0');return;
  }
  const at=r.points[r.next];
  put(goal.firstChild,'STREET RACE · '+Math.ceil(r.left)+'s · '+(r.next+1)+'/'+r.points.length);
  put(goal.children[1],p.mode!==1?'Get in a car. Any car, even a borrowed one.':!r.started?'Drive to the gold beam. The clock starts when you move.':Math.round(distance(at))+' m to the gold beam.');
  if(!r.started||p.mode!==1||distance(at)>16)return;
  if(++r.next<r.points.length){api.mark(r.points[r.next]);showBeams();return}
  const time=r.limit-r.left,gold=r.left>r.limit*.25,pay=gold?5000:3000,d=api.data,best=d.raceBest;
  if(!p.lifeMode)d.lootTotal=(d.lootTotal||0)+pay;
  endRace();
  d.raceBest=Math.min(best||Infinity,time);d.races=(d.races||0)+1;save();
  earn(pay,'Street race');
  result(true,gold?'GOLD':'RACE WON','Street race · '+(best&&time>=best?'Best '+best.toFixed(1)+'s':'New best time'),[['Your time',time.toFixed(1)+'s'],['Target',r.limit+'s']],'Your take '+money(pay));
 }
 function startBoost(){
  const garages=doors.filter(a=>a.kind==='Garage'&&distance(a)>500).sort((a,b)=>distance(a)-distance(b));
  if(!garages.length)return api.say('No buyer on this map');
  const to=garages[Math.floor(Math.random()*Math.min(3,garages.length))],far=distance(to),suv=Math.random()<.5;
  boost={to,suv,pay:Math.round((2500+far*3)/50)*50,left:Math.round(90+far/9)};
  radio('VINCE','I need '+(suv?'an SUV':'a sedan')+' at '+to.name+'. Scratches come out of your pay.');
  api.mark(to);
 }
 function boostTick(dt){
  const b=boost,right=p.stolen!=null&&(b.suv?p.stolen===2:p.stolen===0||p.stolen===1);
  b.left-=dt;
  if(b.left<=0||!p.health){
   api.clearActivitySave('side');boost=null;api.clearGPS();result(false,'ORDER LOST','Vince found another driver',[['Order',b.suv?'SUV':'Sedan']],'$0');return;
  }
  const near=distance(b.to),time=Math.floor(b.left/60)+':'+String(Math.floor(b.left%60)).padStart(2,'0');
  put(goal.firstChild,'CAR ORDER · '+time+' · '+money(b.pay));
  put(goal.children[1],!right||p.mode!==1?'Jack '+(b.suv?'an SUV':'a sedan or taxi')+' and take it to '+b.to.name+'.':near>30?'Deliver to '+b.to.name+' · '+gpsDistance(near)+(p.wanted?' · Lose the police first':''):p.wanted?'Lose the police first':'Stop the car to hand it over.');
  if(!right||p.mode!==1||near>30||p.wanted||Math.abs(p.speed)>2)return;
  const cut=Math.round(b.pay*Math.min(1,p.damage||0)),net=b.pay-cut;
  api.clearActivitySave('side');boost=null;p.stolen=-1;api.clearGPS();earn(net,'Car order · '+b.to.name);
  const d=api.data;d.orders=(d.orders||0)+1;if(!p.lifeMode)d.lootTotal=(d.lootTotal||0)+net;save();
  result(true,'ORDER PASSED',b.to.name+' · '+(cut?'A few scratches':'Not a mark on it'),[['Price',money(b.pay)],['Damage',(cut?'−':'')+money(cut)]],'Your take '+money(net));
 }
 const nearest=(type,from)=>doors.filter(a=>a.kind===type).sort((a,b)=>Math.hypot(from.x-a.x,from.z-a.z)-Math.hypot(from.x-b.x,from.z-b.z))[0];
 function startScore(){
  const bank=nearest('Bank',p),pawn=bank&&nearest('Pawn',bank);
  if(!pawn)return api.say('No score to plan on this map');
  api.data.score={step:1,bank:key(bank),pawn:key(pawn)};save();
  radio('VINCE','Got a big one for you. Go look at the vault at '+bank.name+'.');
  api.mark(bank);
 }
 function scoreTick(dt=0){
  walletTick(dt);
  const s=score(),valid=s&&scoreDoor(s.bank)&&scoreDoor(s.pawn);
  if(turf.active&&(run||race||boost||truck.active))turf.cancel();
  if(truck.active&&(run||race||boost))truck.cancel();
  const heist=dt?truck.tick(dt):null;
  if(heist){put(goal.firstChild,heist[0]);put(goal.children[1],heist[1])}
  const war=dt?turf.tick(dt):null;
  if(war){put(goal.firstChild,war[0]);put(goal.children[1],war[1])}
  if(dt)story.tick(dt);
  if(fares.active&&(run||race||boost||truck.active||turf.active||api.job))fares.cancel(true);
  const ride=dt?fares.tick(dt):null;
  if(ride){put(goal.firstChild,ride[0]);put(goal.children[1],ride[1])}
  const other=race||boost||turf.active||truck.active||fares.active;
  let seen=false;try{seen=localStorage.getItem('nyc.tutorial.2')==='done'}catch{}
  tale=other||valid||run?null:story.hud(seen);
  goal.hidden=!(valid||other||tale)||!!run||!p.health;
  goal.lastChild.hidden=truck.active;
  put(goal.lastChild,tale?tale[2]:'GPS');
  if(tale){put(goal.firstChild,tale[0]);put(goal.children[1],tale[1])}
  if(race){if(!run&&dt)raceTick(dt)}
  else if(boost){if(!run&&dt)boostTick(dt)}
  if(!valid)return;
  const now=steps[s.step](s);
  if(!other){put(goal.firstChild,'THE BIG SCORE · '+s.step+'/3');put(goal.children[1],now.text)}
  const room=api.room;
  if(run||!room?.store||!api.inside||key(api.inside)!==key(now.a)||s.step>2)return;
  const spot=room.store.points[s.step===1?3:0],{x,z}=room.location;
  if(Math.hypot(spot.x-x,spot.z-z)>(s.step===1?5:3.6))return;
  s.step++;save();
  radio('VINCE',s.step===2?'Thick door. You need a thermal lance. My guy at the pawn shop has one.':'That is the lance. Go take that vault.');
 }
 let run=null,bag=null,radioTimer=0,cardTimer=0,replyTimer=0;
 // The box stays up as long as the recorded line runs. A reply, if any, follows it.
 function fareRadio(who,line,id){radio(who,line,null,id)}
 function pickpocketRadio(who,line,id){radio(who,line,null,null,id)}
 function radio(who,line,reply,fareClip,pocketClip){
  radioBox.firstChild.textContent=who;radioBox.lastChild.textContent=line;radioBox.hidden=false;
  if(fareClip)api.fareVoice?.(fareClip);
  if(pocketClip)api.pickpocketVoice(pocketClip);
  const seconds=pocketClip==='intro'?9.75:pocketClip?5.5:fareClip?4.3:api.voice?.(who,line)||0;
  clearTimeout(replyTimer);if(reply)replyTimer=setTimeout(()=>radio('YOU',reply),Math.max(3800,seconds*1000+300));
  clearTimeout(radioTimer);radioTimer=setTimeout(()=>radioBox.hidden=true,Math.max(3800,seconds*1000+600));
 }
 // A crew member says the line if they were hired; otherwise it comes from your own head.
 const callout=(h,id,line,alone)=>{const c=heistCrew.find(c=>c.id===id);if(h.has[id])radio(c.name.toUpperCase(),line);else if(alone)radio('YOU',alone)};
 function result(passed,title,sub,lines,total){
  const [h2,para,list,sum]=card.firstChild.children;
  card.className=passed?'passed':'failed';
  h2.textContent=title;para.textContent=sub;sum.textContent=total;
  list.replaceChildren(...lines.map(([a,b])=>{const li=document.createElement('li');li.append(Object.assign(document.createElement('span'),{textContent:a}),Object.assign(document.createElement('b'),{textContent:b}));return li}));
  card.hidden=false;
  api.react?.(passed?'passed':'failed');
  clearTimeout(cardTimer);cardTimer=setTimeout(()=>card.hidden=true,passed?12000:5000);
 }
 function specialHeists(d){
  const s=score();
  note('THE BIG SCORE · Three steps, one very fat vault'+(d.scores?' · Pulled off '+d.scores:''));
  if(s)row('Call it off','Step '+s.step+' of 3 in progress','Cancel',()=>{delete api.data.score;save();goal.hidden=true;close()});
  else row('Call Vince','Case a bank, get the gear, take four times the vault money','Start',()=>{close();startScore()});
  if(truck.active)row('Let the truck go','Call off the armored truck job','Cancel',()=>{truck.cancel();goal.hidden=true;close()});
  else row('Armored truck','Run down a cash truck and crack it open · Up to '+money(20000),'Start',()=>{if(!api.arm())return;close();endRace();boost=null;turf.cancel();truck.start()});
 }
 function missionDirectory(){
  const d=api.data;
  if(run)return note('Finish your current heist first.');
  if(api.job)return note('End your work shift first.');
  story.directory(row,note,close);
  const trained=d.lightFingers===2;
  row('Light Fingers · Vince',trained?'Pickpocketing unlocked':'Meet Vince in person and practice on him',
   trained?'Done':d.lightFingers==null?'Start':'Set GPS',()=>{close();if(!trained)api.trainPickpocket()});
  if(turf.active)row('Back off the corner','Leave the Harbor Kings for later','Cancel',()=>{turf.cancel();goal.hidden=true;close()});
  else row('Turf war','Take a corner back from the Harbor Kings · Pays '+money(7500),'Start',()=>{if(!api.arm())return;close();endRace();boost=null;turf.start()});
  if(fares.active)row('Go off duty','Stop taking fares','Stop',()=>{fares.cancel();goal.hidden=true;close()});
  else row('Fares','Pick people up and race them across town · Tips and streak bonuses'+(d.fares?' · '+d.fares+' driven':''),'Start',()=>{close();endRace();boost=null;turf.cancel();truck.cancel();fares.start()});
  if(boost)row('Cancel the car order','Vince is waiting on '+(boost.suv?'an SUV':'a sedan'),'Cancel',()=>{boost=null;api.clearGPS();goal.hidden=true;close()});
  else row('Car order','Jack the car Vince wants and deliver it against the clock','Start',()=>{close();endRace();startBoost()});
  if(race)row('Quit the race','Checkpoint '+(race.next+1)+' of '+race.points.length,'Quit',()=>{endRace();close()});
  else row('Street race','Dez sets a lap of the blocks · Gold pays '+money(5000)+(d.raceBest?' · Best '+d.raceBest.toFixed(1)+'s':''),'Start',()=>{close();startRace()});
  specialHeists(d);
 }
 function directory(){
  const d=api.data;
  if(!run&&!api.job)specialHeists(d);
  note('Successful escapes '+(d.heists||0)+' · Best haul '+money(d.bestHaul||0)+' · Total '+money(d.lootTotal||0));
  if(run)return note('Get away with the bag to secure '+money(run.value)+'.');
  if(api.job)return note('End your work shift first.');
  note('Walk in, press '+controls.name('KeyZ')+' or tap Draw gun, and keep the crosshair on the cashier. Plan a crew from Services › Robbery first. Lose the police to keep the take.');
  const venues=doors.filter(kindOf).sort((a,b)=>distance(a)-distance(b));
  for(const type of ['Pawn','Jewelry','Bank','Arms']){
   const spec=heistTypes[type];
   note(spec.label.toUpperCase()+'   '+'★'.repeat(spec.stars)+'   ·   '+spec.brief);
   for(const a of venues.filter(o=>o.kind===type)){
    const delay=remaining(a);
    row(a.name,a.area+' · '+gpsDistance(distance(a))+' · '+a.stock.summary+(delay?' · Restocking '+delay+'s':''),'Set GPS',()=>mark(a));
   }
  }
 }
 function offer(a){
  const spec=kindOf(a);
  if(!spec||!api.room?.store||run)return;
  const delay=remaining(a);
  const blocked=api.job?'End your shift first':p.wanted?'Lose the police first':delay?'Restocking · '+delay+'s':'';
  row('Robbery',blocked||spec.brief,blocked?'Unavailable':'Plan',()=>{
   if(blocked)return api.say(blocked);
   api.open('Robbery');
  });
 }
 // Rows that switch on and off in place.
 function toggle(button,on,yes,no){button.setAttribute('aria-pressed',String(on));button.lastChild.textContent=on?yes:no}
 function plan(){
  const a=api.inside,spec=a&&kindOf(a);
  if(!spec||!api.room?.store)return;
  const store=api.room.store,stock=a.stock||storeStock(a);
  note('THE SCORE · '+a.name+' · '+'★'.repeat(spec.stars)+' and up');
  note(stock.summary+' · '+spec.brief);
  note('1. THE CREW · optional, paid out of the take');
  for(const c of heistCrew){
   const button=row(c.name+' · '+c.role,c.perk+' · '+Math.round(c.cut*100)+'% cut','Hire',()=>{
    const list=new Set(api.data.crew||[]);
    list.has(c.id)?list.delete(c.id):list.add(c.id);
    api.data.crew=[...list];save();toggle(button,list.has(c.id),'Hired','Hire');
   });
   button.dataset.crew=c.id;toggle(button,(api.data.crew||[]).includes(c.id),'Hired','Hire');
  }
  note('2. THE TARGET · six bag slots');
  const options=[];
  for(const [i,item] of store.points.entries()){
   if(!i)continue;
   const action=item.glass?'Smash the case':item.appraise?'Appraise first':item.kind==='vault'?'Drill the door':'Grab';
   const desc=(item.gear?'Equipment':item.appraise?'Unknown value':money(stock.values[i]))+' · '+item.slots+' slots · '+action;
   const button=row(item.name,desc,'Target',()=>{
    store.priority=store.priority===item?null:item;
    for(const [o,b] of options)toggle(b,store.priority===o,'Selected','Target');
   });
   button.dataset.loot=i;options.push([item,button]);
   toggle(button,store.priority===item,'Selected','Target');
  }
  note('3. THE ENTRY');
  row('Masks on',spec.response+'s before response · The clerk bags the register for you','Draw gun',()=>begin(false));
  row('Smash and grab',(spec.response-10)+'s before response · Register is yours at once','Draw gun',()=>begin(true));
  note('Watch the crowd: if someone gets up, put your crosshair on them before they reach the alarm. Press '+controls.name('KeyT')+' to switch loot, '+controls.name('KeyJ')+' to grab or drill, '+controls.name('KeyE')+' at the green exit. A clean job pays 15% more.');
  row('Walk away','Keep browsing the store','Cancel',close);
 }
 let reserving=false,aimRoom=null,aimHeld=0;
 function aimAtCashier(dt,armed){
  const room=api.room,site=api.inside;
  if(aimRoom!==room){aimRoom=room;aimHeld=0}
  const ready=armed&&room?.store&&site&&!run&&!api.job&&!p.wanted&&p.mode===0&&p.health&&!remaining(site);
  aim.hidden=!ready;
  const linedUp=ready&&room.store.inSight(api.camera)===true;
  const previous=aimHeld;
  aimHeld=linedUp?Math.min(.7,aimHeld+Math.min(.1,dt)):0;
  aim.classList.toggle('locked',!!linedUp);
  aim.style.setProperty('--lock',aimHeld/.7*360+'deg');
  if(!reserving&&previous<.7&&aimHeld>=.7)void begin(false,true);
 }
 async function begin(rush,direct=false){
  const site=api.inside,room=api.room;
  if(!site||!room?.store||run||reserving||p.mode!==0||!p.health)return;
  if(api.job||p.wanted||remaining(site)){
   if(!api.bar.hidden&&!p.paused)api.open('Inside');
   return api.say(api.job?'End your shift first':p.wanted?'Lose the police first':'Restocking · '+remaining(site)+'s');
  }
  const weapon=api.draw();if(!weapon)return;
  let coop=false,online=false;
  if(typeof multiplayer!=='undefined'&&multiplayer.connected){
   reserving=true;
   try{coop=await multiplayer.reserve(key(site),site.name);online=true}
   catch(error){
    if(api.inside===site&&api.room===room)api.restoreBar();
    return api.say(error.message);
   }
   finally{reserving=false}
   if(api.inside!==site||api.room!==room||p.mode!==0||!p.health){
    multiplayer.phase('end');return;
   }
  }
  api.clearGPS();card.hidden=true;
  const spec=kindOf(site),store=room.store,hired=crew();
  const has=Object.fromEntries(hired.map(c=>[c.id,true]));
  run={site,spec,store,rush,weapon,coop,online,hired,has,selected:store.priority,aimTime:0,phase:'approach',used:0,value:0,gear:[],
   time:spec.response-(rush?10:0)+(has.hacker?12:0),hint:'',until:0,elapsed:0,clock:0,nerve:0,hero:null,heroAt:5.5,trips:0,
   heat:0,drilled:0,jam:0};
  run.big=score()?.step===3&&score().bank===key(site);
  goal.hidden=true;
  const stock=site.stock||storeStock(site);
  store.points.forEach((a,i)=>{a.value=stock.values[i]*(run.big&&i===3?4:1);a.got=0});
  put(cycle,controls.name('KeyT')+' · Next');
  aim.hidden=false;
  api.bar.hidden=true;panel.hidden=false;
  if(direct)start(run);
  updateRoom(0);
 }
 function flash(h,text){h.hint=text;h.until=h.elapsed+1.6}
 function start(h){
  api.playerLine('cashier');
  h.witness=h.store.clerk;
  h.phase='collect';h.store.panic();aim.hidden=true;
  if(typeof multiplayer!=='undefined')multiplayer.phase('collect');
  // A robbery always brings the police, even with the chase switched off in Free Mode.
  if(!p.police){h.forced=true;pursuit.enable(true)}
  (api.data.restock??={})[key(h.site)]=Date.now()+180000;
  save();
  radio(h.big?'VINCE':'YOU',h.big?'This is the one. Everybody down, then the vault.':'Everybody down! Nobody touches a phone!');
  const till=h.store.points[0];
  h.task={a:till,seconds:h.rush?.01:3.5,clerk:!h.rush};
 }
 const room4=(h,a)=>a.got>0||a.slots+h.used<=6;
 // Cash lands in the bag as you grab it, so leaving early keeps what you already have.
 function grab(h,a,amount){
  if(!a.got){h.used+=a.slots;if(a===h.store.points[3])h.prize=true}
  const part=Math.min(amount,1-a.got);
  h.value+=Math.round(a.value*(a.got+part))-Math.round(a.value*a.got);
  a.got+=part;
  if(h.online)multiplayer.loot(h.value);
  if(a.got>.999){
   a.got=1;a.taken=true;
   if(a.gear)h.gear.push(...a.gear);
   flash(h,a.gear?a.name+' packed':'+'+money(a.value)+' · '+a.name);
   if(a===h.store.points[0])api.playerLine('cash');
   if(h.used===6){h.returning=true;callout(h,'driver','Bag is full. Get out of there.','Bag is full. Time to go.')}
  }
 }
 function target(h){
  const {x,z,yaw}=api.room.location;
  const dist=a=>Math.hypot(a.x-x,a.z-z);
  const list=h.store.points.filter(a=>!a.taken&&room4(h,a));
  // Keep an explicit selection while passing other counters.
  const near=h.task?.a||(list.includes(h.selected)?h.selected:list.sort((a,b)=>dist(a)-dist(b))[0]);
  const done=h.phase==='collect'&&!list.length;
  const back=h.returning||done;
  const a=back?h.store.exit:near;
  return {a,d:dist(a),arrow:pointer(a),back,done,atExit:dist(h.store.exit)<3};
 }
 function pointer(a){
  const {x,z,yaw}=api.room.location;
  const angle=Math.atan2(a.x-x,z-a.z)-yaw;
  return '↑↗→↘↓↙←↖'[(Math.round(angle*4/PI)%8+8)%8];
 }
 function nextLoot(){
  const h=run;
  if(!h||h.phase!=='collect'||h.task||p.paused)return;
  const list=h.store.points.filter(a=>!a.taken&&room4(h,a));
  if(!list.length)return;
  const i=list.indexOf(target(h).a);
  h.selected=list[(i+1)%list.length];h.returning=false;h.until=0;
 }
 function act(){
  const h=run;if(h?.phase!=='collect'||p.paused||h.task)return;
  const {a,d,back,atExit}=target(h);
  if(back){if(atExit)depart();return}
  if(d>3.05){flash(h,'Move within 3 m of '+a.name);return}
  if(a.taken||!room4(h,a))return;
  if(a.kind==='vault'&&!a.open)return; // drilling is a hold, handled each frame
  if(a.glass&&a.cover.visible){
   a.cover.visible=false;a.broken=0;h.time-=1;
   flash(h,'Glass smashed');return;
  }
  if(a.appraise)h.task={a,elapsed:0,seconds:1.05,appraise:true};
  else h.task={a,seconds:a.kind==='vault'?4.5:a.seconds*1.15,keep:true};
 }
 let holding=false;
 const drillHeld=()=>holding||api.keys.has('KeyJ');
 function drill(h,a,dt,near){
  const rig=h.store.drill;if(!rig)return;
  const on=near&&!h.jam&&drillHeld();
  rig.on=on;rig.rig.visible=h.drilled>0||on;
  if(h.jam){h.jam=Math.max(0,h.jam-dt);h.heat=Math.max(0,h.heat-dt*.3);return}
  if(!on){h.heat=Math.max(0,h.heat-dt*.55);return}
  if(!h.drilled){callout(h,'hacker','Drill is in. Watch the heat.','Drill is in. Ease off before it cooks.')}
  h.heat+=dt*.34;h.drilled+=dt/(h.big?5:6.5);
  if(h.heat>=1){h.heat=1;h.jam=2.6;rig.on=false;flash(h,'Drill overheated · Let it cool');h.drilled=Math.max(.02,h.drilled-.08)}
  if(h.drilled>=1){
   a.open=true;rig.on=false;rig.rig.visible=false;h.heat=0;
   flash(h,'Vault open · Grab the reserve');callout(h,'muscle','She is open! Fill the bag!','We are in.');
  }
 }
 function cashierFight(h,dt){
  if(h.task?.clerk||h.cashierDown)return;
  const {store}=h,{clerk,cashierGun,cashierFlash}=store,v=clerk.position;
  const at=api.room.location,dx=at.x-v.x,dz=at.z-v.z;
  cashierFlash.visible=h.elapsed<(h.cashierFlashUntil||0);
  if(!h.cashierDraw){
   h.cashierNerve=store.aimedAt(api.camera,clerk)?0:(h.cashierNerve||0)+dt;
   if(h.cashierNerve<1.2)return;
   h.cashierDraw=h.elapsed+.8;clerk.userData.held=true;
   clerk.userData.surrender=false;
   flash(h,'Cashier reaching under the counter');
  }
  clerk.rotation.y=-Math.atan2(dx,-dz);
  if(h.elapsed<h.cashierDraw){
   clerk.userData.counterCrouch=Math.sin(Math.PI*(h.cashierDraw-h.elapsed)/.8)*.83;
   return;
  }
  clerk.userData.counterCrouch=0;
  if(!cashierGun.visible){
   cashierGun.visible=clerk.userData.armed=true;
   flash(h,'Cashier armed · Take cover');
  }
  const clear=Math.hypot(dx,dz)<15&&!api.room.blocksSound(v,{...at,y:at.y-(p.crouch||0)*.48});
  if(!clear){h.cashierFireAt=0;return}
  h.cashierFireAt||=h.elapsed+.65;
  if(h.elapsed<h.cashierFireAt)return;
  h.cashierFireAt=h.elapsed+1.45;h.cashierFlashUntil=h.elapsed+.09;
  cashierFlash.visible=true;api.gunshot(p);api.hurt(13,v);
 }
 function fireAtCashier(){
  const h=run;
  if(!h||h.phase!=='collect'||!h.store.cashierGun?.visible||h.cashierDown||h.response?.grabbed||p.paused||h.elapsed<(h.nextCounterShot||0))return;
  h.nextCounterShot=h.elapsed+.3;
  if(!api.fireIndoor())return;
  const {store}=h;
  if(!store.aimedAt(api.camera,store.clerk))return;
  h.cashierHits=(h.cashierHits||0)+1;
  h.cashierFireAt=h.elapsed+.95;
  if(h.cashierHits<2){flash(h,'Cashier staggered');return}
  h.cashierDown=true;
  store.cashierFlash.visible=store.cashierGun.visible=store.clerk.userData.armed=false;
  store.down(store.clerk);
  flash(h,'Cashier down');
 }
 function cashierEscape(h,dt){
  const {store}=h,clerk=store.clerk,v=clerk.position;
  const exit={x:store.exit.x,z:store.exit.z+.9};
  if(h.cashierCalled||h.task?.clerk)return;
  const aimed=store.aimedAt(api.camera,clerk);
  if(aimed){
   h.cashierNerve=0;clerk.userData.surrender=true;
   return;
  }
  h.cashierNerve=(h.cashierNerve||0)+dt;
  if(h.cashierNerve<1.15)return;
  if(!h.cashierRoute){
   h.cashierRoute=storeRoutes(api.room.walkable,store.exit.z+1.75);
   h.cashierRoute.track(exit.x,exit.z);
   flash(h,'Cashier heading for the exit');
  }
  clerk.userData.held=true;clerk.userData.surrender=false;
  const goal=h.cashierRoute.aim(v,exit),dx=goal.x-v.x,dz=goal.z-v.z;
  const gap=Math.hypot(dx,dz),stride=Math.min(gap,3.5*dt);
  const yaw=Math.atan2(dx,-dz),towardAisle=v.x<0?1:-1;
  let speed=0;
  // The route grid is coarser than the case corners. Step toward the
  // center aisle when the straight segment clips a case.
  for(const turn of [0,.65*towardAisle,-.65*towardAisle,1.45*towardAisle,-1.45*towardAisle]){
   const angle=yaw+turn,x=v.x+stride*Math.sin(angle),z=v.z-stride*Math.cos(angle);
   if(!api.room.walkable(x,z))continue;
   v.set(x,0,z);clerk.rotation.y=-angle;speed=dt?stride/dt:0;
   break;
  }
  clerk.userData.update(h.elapsed,dt,speed);
  if(Math.hypot(v.x-exit.x,v.z-exit.z)>.45)return;
  h.cashierCalled=true;clerk.visible=false;h.trips++;
  h.time=Math.min(h.time,9);
  pursuit.alarm(stars(h),clerk,true);
  radio('ALARM','The cashier got outside and called the police.');
 }
 // Someone on the floor works up the nerve to hit the alarm.
 function crowd(h,dt){
  if(h.task?.clerk)return;
  h.clock+=dt;
  const limit=h.has.muscle?5.2:3.6;
  if(!h.hero){
   if(h.clock<h.heroAt)return;
   const list=h.store.hostages;
   h.hero={o:list[Math.floor(Math.random()*list.length)],left:limit,held:0};
   h.store.rise(h.hero.o);
   callout(h,'muscle','Hero on the floor! Point at them!','Someone is getting up. Aim at them!');
   return;
  }
  const hero=h.hero;
  hero.held=h.store.aimedAt(api.camera,hero.o)?hero.held+dt:0;
  if(hero.held>=.35){
   h.store.down(hero.o);h.hero=null;h.heroAt=h.clock+(h.has.muscle?10:6)+Math.random()*3;
   flash(h,'Stay down! · Hostage back on the floor');return;
  }
  hero.left-=dt;
  if(hero.left<=0){
   h.store.down(hero.o);h.hero=null;h.heroAt=h.clock+8;h.trips++;
   h.time=h.trips===1?h.time*.55:h.time-5;
   if(h.trips===1)pursuit.alarm(stars(h),hero.o,true);
   radio('ALARM','A bystander called the police. They are coming sooner.');
  }
 }
 function depart(){
  const h=run;
  if(!h||h.phase==='escape'||h.response?.grabbed)return;
  if(h.phase==='approach'){
   if(typeof multiplayer!=='undefined')multiplayer.phase('end');
   h.store.focus(null);aim.hidden=true;if(!h.online)api.clearActivitySave('heist');run=null;panel.hidden=true;api.restoreBar();return;
  }
  if(h.task?.clerk){flash(h,'Wait for the clerk to hand over the cash');return}
  if(!target(h).atExit){
   h.returning=!h.returning;h.task=null;h.until=0;return;
  }
  h.store3=h.store.points[3].got>0;
  h.phase='escape';h.inside=!h.response;h.store=h.task=h.hero=null;holding=false;
  if(p.police&&!h.trips)pursuit.alarm(stars(h),h.witness);
  api.leave();
  if(!h.value&&!h.gear.length){finish(false);return}
  api.playerLine('escape');
  if(h.has.driver||h.coop)h.car=api.getaway();
  if(typeof multiplayer!=='undefined')multiplayer.phase('escape',h.coop?{car:{x:h.car.x,z:h.car.z}}:undefined);
  callout(h,'driver','Car is at the curb. Get in and drive!','Outside. Now lose them.');
  makeBag();street();
 }
 function makeBag(){
  // A separate mesh follows the avatar even when the player's outfit changes.
  bag=new T.Group();
  const geo=new T.BoxGeometry();
  for(const [x,y,z,w,height,d,c] of [[0,.19,.41,.55,.35,.32,0x152432],[-.16,.19,.41,.047,.37,.34,0xd0a15f],[.16,.19,.41,.047,.37,.34,0xd0a15f],[0,.23,.58,.16,.07,.012,0xffc069]]){
   const m=new T.Mesh(geo,new T.MeshLambertMaterial({color:c}));m.scale.set(w,height,d);m.position.set(x,y,z);bag.add(m);
  }
 }
 function sideSnapshot(){
  if(truck.active)return {truck:truck.snapshot()};
  if(turf.active)return {turf:turf.snapshot()};
  if(race)return {race};
  if(boost)return {boost:{...boost,to:key(boost.to)}};
  return null;
 }
 function restoreSide(saved){
  if(!saved)return;
  if(saved.truck){
   truck.restore(saved.truck);
  }else if(saved.turf)turf.restore(saved.turf);
  else if(saved.race?.points[saved.race.next]){
   race=saved.race;api.mark(race.points[race.next]);showBeams();
  }else if(saved.boost){
   const to=doors.find(a=>a.b&&key(a)===saved.boost.to);
   if(to){boost={...saved.boost,to};api.mark(to)}
  }
 }
 function snapshot(){
  if(!run||run.online)return null;
  const h=run,store=h.store;
  const state=Object.fromEntries(Object.entries(h).filter(([,v])=>
   typeof v==='boolean'||typeof v==='string'||Number.isFinite(v)));
  return {site:key(h.site),state,crew:h.hired.map(c=>c.id),gear:h.gear,
   car:h.car?{x:h.car.x,y:h.car.y,z:h.car.z,yaw:h.car.yaw}:null,
   draw:h.weapon?.draw,
   points:store?.points.map(a=>({value:a.value,got:a.got,taken:!!a.taken,open:!!a.open,appraise:a.appraise,broken:a.broken})),
   selected:store?.points.indexOf(h.selected),
   task:h.task?{...h.task,a:store.points.indexOf(h.task.a)}:null,
   hero:h.hero?{left:h.hero.left,held:h.hero.held,index:store.hostages.indexOf(h.hero.o)}:null,
   clerk:store?{position:store.clerk.position.toArray(),yaw:store.clerk.rotation.y,armed:!!store.cashierGun?.visible}:null,
   response:h.response?store.response.snapshot():null};
 }
 function restore(saved){
  if(!saved||run||api.job||!['approach','collect','escape'].includes(saved.state?.phase))return;
  const site=doors.find(a=>a.b&&key(a)===saved.site),state=saved.state;
  if(!site)return;
  const indoors=state.phase!=='escape',store=indoors&&api.inside===site?api.room.store:null;
  if(indoors&&(!store||saved.points?.length!==store.points.length))return;
  const weapon=indoors?api.draw():null;
  if(indoors&&!weapon)return;
  const hired=heistCrew.filter(c=>saved.crew?.includes(c.id)),has=Object.fromEntries(hired.map(c=>[c.id,true]));
  const h=run={...state,site,spec:kindOf(site),store,weapon,hired,has,gear:saved.gear||[],
   car:saved.car,coop:false,online:false};
  if(h.forced&&!p.police)pursuit.enable(true);
  if(!indoors){
   if(h.car&&!h.drove&&p.parkedVehicle)api.findGetaway(p.parkedVehicle);
   makeBag();street(0);return;
  }
  weapon.draw=saved.draw||0;
  put(cycle,controls.name('KeyT')+' · Next');
  api.bar.hidden=true;panel.hidden=false;goal.hidden=true;
  aim.hidden=h.phase!=='approach';
  if(h.phase==='collect'){
   h.witness=store.clerk;store.panic();
   saved.points.forEach((point,i)=>{
    const a=store.points[i];
    Object.assign(a,point);
    if(a.door&&a.open)a.door.rotation.y=-1.77;
    if(a.cover&&a.broken!=null)a.cover.visible=false;
    if(a.taken)a.stock.visible=false;
   });
   const a=store.points[saved.task?.a];
   if(a)h.task={...saved.task,a};
   const o=store.hostages[saved.hero?.index];
   if(o){h.hero={o,left:saved.hero.left,held:saved.hero.held};store.rise(o)}
   if(saved.clerk){
    store.clerk.position.fromArray(saved.clerk.position);store.clerk.rotation.y=saved.clerk.yaw;
    if(h.cashierDown)store.down(store.clerk);
    if(h.cashierCalled)store.clerk.visible=false;
    if(store.cashierGun)store.cashierGun.visible=store.clerk.userData.armed=saved.clerk.armed;
   }
   if(saved.response)h.response=store.response.restore(saved.response,api.room,stars(h),p.police,p);
  }else saved.points.forEach((point,i)=>Object.assign(store.points[i],point));
  h.selected=store.points[saved.selected]||store.priority;
 }
 function finish(success,settled=false){
  // Arrest and hospital both end here, so a truck job in progress is lost too.
  if(!success&&truck.active)truck.fail(p.health?'BUSTED':'WASTED','The Sentinel job went bad');
  if(!run)return;
  const h=run;if(!h.online)api.clearActivitySave('heist');run=null;panel.hidden=aim.hidden=true;holding=false;
  if(!settled&&typeof multiplayer!=='undefined')multiplayer.phase('end');
  if(h.car)api.clearGPS();
  if(h.forced)setTimeout(()=>{if(!run&&!p.wanted)pursuit.enable(false)},0);
  if(bag){
   bag.removeFromParent();bag.children[0].geometry.dispose();
   bag.children.forEach(o=>o.material.dispose());bag=null;
  }
  if(h.phase==='approach')return;
  if(!success){
   result(false,p.health?'BUSTED':'WASTED','Heist failed · '+h.site.name,[['Bag lost',money(h.value)]],'$0');
   notify('Robbery failed · Bag lost');return;
  }
  const equipment=api.secureGear(h.gear);
  if(settled&&h.coop){
   if(equipment.length)notify('Gear secured · '+equipment.map(([name])=>name).join(', '));
   // The crew payout arrives on its own; the leader still gets credit for The Big Score.
   if(h.big&&h.store3){const d=api.data;delete d.score;d.scores=(d.scores||0)+1;save()}
   return;
  }
  const clean=!h.trips&&h.inside;
  const bonus=clean?Math.round(h.value*.15):0,gross=h.value+bonus;
  const lines=[['Loot',money(h.value)],...equipment];
  if(bonus)lines.push(['Clean job bonus',money(bonus)]);
  let net=gross;
  for(const c of h.hired){const share=Math.round(gross*c.cut);net-=share;lines.push([c.name+' · '+c.role,'−'+money(share)])}
  lines.push(['Time',Math.floor(h.elapsed/60)+':'+String(Math.floor(h.elapsed%60)).padStart(2,'0')]);
  const d=api.data;
  const big=h.big&&h.store3;
  if(big){delete d.score;d.scores=(d.scores||0)+1}
  d.heists=(d.heists||0)+1;d.bestHaul=Math.max(d.bestHaul||0,net);d.lootTotal=(d.lootTotal||0)+net;
  earn(net,'Escaped · '+h.site.name);
  api.message('Heists',h.site.name+' · '+money(net)+' secured','Heists');
  if(d.sandbox)notify('Escaped · '+money(net)+' scored');
  result(true,big?'THE BIG SCORE':'HEIST PASSED',h.site.name+' · '+(clean?'Not a single alarm':'Loud, but you made it'),lines,'Your take '+money(net));
 }
 function street(dt){
  scoreTick(dt);
  const h=run;if(!h||h.phase!=='escape')return;
  if(!p.health||h.online&&multiplayer.jobLost&&!h.settling)return finish(false);
  const dist=distance(h.site),range=escapeRange(h);
  const reported=p.police&&pursuit.dispatchPending;
  if(!p.wanted&&!reported&&dist>=range){
   if(!h.coop){
    if(!h.online)return finish(true);
    if(!h.settling){
     h.settling=true;
     multiplayer.claimSolo().then(success=>{
      if(run===h)finish(success,success);
     });
    }
    return;
   }
   if(h.drove&&p.mode===1&&multiplayer.canSettle&&!h.settling&&h.elapsed>=(h.retryAt||0)){
    h.settling=true;
    multiplayer.settle().then(success=>{
     h.settling=false;h.retryAt=h.elapsed+1;
     if(success&&run===h)finish(true,true);
    });
   }
  }
  if(h.coop)h.elapsed+=dt||0;
  if(bag.parent!==models[0].sockets.chest)models[0].sockets.chest.add(bag);
  panel.className='getaway';panel.hidden=false;
  crowdBar.hidden=haul.hidden=choices.hidden=dial.hidden=true;
  put(head.firstChild,'GETAWAY');put(head.lastChild,money(h.value));
  const area=dist>=range?'Area clear':Math.ceil(range-dist)+' m to clear area';
  if(h.car&&p.mode===1&&!h.drove){h.drove=true;api.clearGPS();radio('ROSA','Go go go!')}
  const next=h.coop&&h.drove&&!multiplayer.canSettle?'Pick up your crew partner':h.car&&!h.drove?'Get in the car · '+Math.ceil(Math.hypot(p.x-h.car.x,p.z-h.car.z))+' m · '+controls.name('KeyE'):reported?'Police called':p.wanted?'Lose the police':'';
  put(tip,next?next+' · '+area:area);
 }
 function updateRoom(dt){
  const h=run;
  if(!h||h.phase==='escape')return;
  if(h.coop&&multiplayer.jobLost)return h.phase==='approach'?depart():finish(false);
  h.elapsed+=dt;
  returnFire.hidden=!h.store.cashierGun?.visible||!!h.response?.grabbed;
  if(h.phase==='approach'){
   const cashier=h.store.clerk.position,{x,z}=api.room.location;
   const dist=Math.hypot(cashier.x-x,cashier.z-z);
   h.weapon.draw=Math.min(1,h.elapsed/.32);
   const sight=h.weapon.draw===1&&h.store.inSight(api.camera);
   const linedUp=sight===true;
   h.aimTime=linedUp?h.aimTime+Math.min(.1,dt):0;
   aim.classList.toggle('locked',linedUp);
   aim.style.setProperty('--lock',Math.min(1,h.aimTime/.7)*360+'deg');
   h.store.focus(cashier);
   panel.className='aiming';panel.hidden=choices.hidden=haul.hidden=false;
   primary.hidden=cycle.hidden=dial.hidden=crowdBar.hidden=true;exit.disabled=false;
   put(head.firstChild,h.weapon.name.toUpperCase());put(head.lastChild,h.rush?'SMASH AND GRAB':'HOLDUP');
   put(haul.firstChild,h.site.name+(h.hired.length?' · Crew of '+(h.hired.length+1):' · Solo'));marks.forEach(m=>m.classList.remove('filled','planned'));
   put(exit,controls.name('KeyZ')+' · Holster');
   put(tip,sight==='blocked'?'View blocked · Wait for a clear view':linedUp?'Hold steady on the cashier…':pointer(cashier)+'  '+(dist>5?'Move closer':'Aim at the cashier')+' · Drag to look');
   if(h.aimTime>=.7){start(h);updateRoom(0)}
   return;
  }
  const before=h.time;
  h.time-=dt;
  if(before>8&&h.time<=8)callout(h,'driver','Sirens two blocks out. Wrap it up!','Sirens. Wrap it up.');
  if(h.time<=0){
   h.response=h.store.response.update(Math.min(dt,-h.time),api.room,stars(h),p.police,p,api.hurt);
   if(!p.health)return;
   if(h.response.caught){
    if(p.police){finish(false);api.caught(stars(h))}
    else{finish(false);api.leave()}
    return;
   }
  }
  if(h.site.kind==='Arms'){
   if(h.store.cashierFights)cashierFight(h,dt);
   else cashierEscape(h,dt);
   if(!p.health)return;
  }
  else crowd(h,dt);
  let {a,d,arrow,back,done,atExit}=target(h);
  const task=h.task;
  if(task){
   if(!task.clerk&&d>3.05){h.task=null;flash(h,'Moved away · You keep what you grabbed')}
   else if(task.appraise){
    if((task.elapsed+=dt)>=task.seconds){h.task=null;a.appraise=false;flash(h,a.name+' · '+money(a.value))}
   }else if(task.clerk){
    if((task.elapsed=(task.elapsed||0)+dt)>=task.seconds){h.task=null;grab(h,task.a,1);return updateRoom(0)}
   }else{
    grab(h,task.a,dt/task.seconds);
    if(task.a.taken){h.task=null;return updateRoom(0)}
   }
  }
  const drilling=a.kind==='vault'&&!a.open&&!back;
  if(drilling)drill(h,a,dt,d<=3.05);else if(h.store.drill)h.store.drill.on=false;
  if(h.hero)h.store.focus(h.hero.o.position,true);else h.store.focus(a);
  panel.className=h.hero?'closing hero':h.time<7?'closing':'';
  panel.hidden=choices.hidden=haul.hidden=crowdBar.hidden=false;
  const limit=h.has.muscle?5.2:3.6;
  crowdBar.lastChild.firstChild.style.width=(h.hero?100*(1-h.hero.left/limit):0)+'%';
  put(crowdBar.firstChild,h.hero?'HERO! '+pointer(h.hero.o.position):h.trips?'ALARM TRIPPED':'CROWD DOWN');
  const alert=h.response;
  const label=alert?p.police?'POLICE INSIDE':'SECURITY INSIDE':p.police?'RESPONSE IN':'SECURITY IN';
  put(head.firstChild,(p.police?'★'.repeat(stars(h))+' · ':'')+label);
  put(head.lastChild,alert?(alert.grabbed?'GRABBED':isFinite(alert.near)?Math.ceil(alert.near)+' m':'ENTRY'):Math.ceil(h.time)+'s');
  put(haul.firstChild,money(h.value)+'  ·  '+h.used+'/6');
  marks.forEach((m,i)=>{
   m.classList.toggle('filled',i<h.used);
   m.classList.toggle('planned',!back&&!a.got&&i>=h.used&&i<h.used+a.slots);
  });
  const lock=drilling&&d<=3.05;
  dial.hidden=!lock&&!(h.task&&!h.task.keep);
  if(lock){
   dial.className='dial drilling'+(h.jam?' jammed':h.heat>.72?' hot':'');
   dial.firstChild.style.width=h.drilled*100+'%';dial.firstChild.style.left='0';
   dial.lastChild.style.left=h.heat*98+'%';
  }else if(!dial.hidden){
   dial.className='dial loading';
   dial.lastChild.style.left=h.task.elapsed/h.task.seconds*100+'%';
  }
  const visible=d<=3.05&&!h.task;
  const prompt=back?'Leave':lock?(h.jam?'Cooling…':'Hold to drill'):a.glass&&a.cover.visible?'Smash glass':a.appraise?'Appraise':a.got?'Keep grabbing':a.gear?'Grab '+a.name:'Grab '+money(a.value);
  cycle.hidden=!!h.task||done||h.store.points.filter(o=>!o.taken&&room4(h,o)).length<2;
  primary.hidden=!visible||back;
  put(primary,controls.name('KeyJ')+' · '+prompt);
  put(exit,controls.name('KeyE')+' · '+(atExit?'Leave':back&&!done?'Keep looting':'Find exit'));
  exit.disabled=back&&done&&!atExit;
  let detail=back?'Green exit':a.name+' · '+(a.gear?'Gear':a.appraise?'Unknown':money(a.value))+' · '+a.slots+(a.slots===1?' slot':' slots');
  if(d>3.05||back)detail=arrow+'  '+detail+' · '+Math.ceil(d)+' m';
  if(back&&atExit)detail='At the exit · Leave with '+money(h.value);
  if(lock)detail='Drill '+Math.floor(h.drilled*100)+'% · Heat '+Math.round(h.heat*100)+'%';
  if(h.task)detail=h.task.clerk?'Clerk filling the bag…':h.task.appraise?'Appraising…':a.name+' · '+(a.gear?Math.floor(a.got*100)+'% packed':money(Math.round(a.value*a.got))+' of '+money(a.value));
  if(alert?.grabbed){primary.hidden=false;put(primary,'Break free');exit.disabled=true;detail='Grabbed · Tap '+controls.name('KeyG')+' to break free '+alert.taps+'/7'}
  else if(alert?.contact)detail='Move away · '+(p.police?'Arrest':'Caught')+' in '+(1.8-alert.contact).toFixed(1)+'s';
  put(tip,!alert?.contact&&h.elapsed<h.until?h.hint:detail);
 }
 primary.onclick=()=>run?.response?.grabbed?run.store.response.resist():act();
 exit.onclick=depart;
 primary.onpointerdown=()=>{if(!run?.response?.grabbed)holding=true};
 for(const type of ['pointerup','pointercancel','blur'])addEventListener(type,()=>holding=false);
 function keyPress(code){
  if(!run||run.phase==='escape')return false;
  if(run.response?.grabbed){if(code==='KeyG')run.store.response.resist();return true}
  if(code==='KeyG'&&run.site.kind==='Arms')fireAtCashier();
  else if(code==='KeyR'&&run.site.kind==='Arms')api.reloadIndoor();
  else if(code==='KeyZ'&&run.phase==='approach')depart();
  else if(code==='KeyJ'){api.keys.add(code);act()}
  else if(code==='KeyT')nextLoot();
  else if(code==='KeyE'||code==='Escape')depart();
  else if(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(code))api.keys.add(code);
  return true;
 }
 return {fareRadio,pickpocketRadio,snapshot,restore,sideSnapshot,restoreSide,truck,turf,tick:scoreTick,directory,missionDirectory,offer,plan,aimAtCashier,get weapon(){return run?.weapon},updateRoom,street,keyPress,finish,get run(){return run},get active(){return !!run},get grabbed(){return !!run?.response?.grabbed},get indoors(){return !!run&&run.phase!=='escape'}};
}
