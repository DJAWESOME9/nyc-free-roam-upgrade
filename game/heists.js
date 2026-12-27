'use strict';
// Each item has a base value, bag space, interaction and collection time.
const heistTypes={
 Bank:{category:'banks',pin:'#69efb3',label:'Bank',color:'#164456',stars:3,response:32,brief:'Take teller cash or try the vault. Stop the moving line in the gold zone three times.',goods:[
  ['Teller cash',1200,1,'cash',2],['Cash tray',1850,2,'cash',2.6],['Bearer bonds',2600,2,'bonds',3],['Vault reserve',8700,3,'vault',3.6]]},
 Jewelry:{category:'jewelers',pin:'#f597d5',label:'Jewelry store',color:'#432642',stars:2,response:26,brief:'Break cases, then collect the pieces. Each broken case cuts the response time.',goods:[
  ['Register',550,1,'cash',1.2],['Gold watches',1250,2,'watches',1.6],['Emeralds',1800,2,'gems',1.8],['Pink diamonds',3600,3,'diamonds',2.5]]},
 Pawn:{category:'pawn',pin:'#fbc072',label:'Pawn shop',color:'#8d391f',stars:1,response:22,brief:'Appraise secondhand goods before packing them. A rare find can be worth more than a full bag.',goods:[
  ['Register',380,1,'cash',1],['Studio camera',680,2,'camera',1.3],['Turntable',840,3,'vinyl',1.5],['Vintage guitar',1150,3,'guitar',2]]}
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
 const summary='$'+values[0].toLocaleString('en-US')+' cash · $'+max.toLocaleString('en-US')+' max';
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
 const spec=heistTypes[place.kind],bank=place.kind==='Bank',gems=place.kind==='Jewelry';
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
 const accent=bank?0x1d4f5b:gems?0x4c3049:0x853419;
 // Brass-inlaid aisle, with a clear path back from each counter to the door.
 for(const s of [-1,1]){
  box(s*.91,.017,D-9,.04,.014,15,brass);
  for(let j=0;j<5;j++){
   const z=D-4-3*j;
   box(s*2.88,4.1,z,.035,.9,.035,brass);
   box(s*2.88,4.03,z,1.5,.09,.22,0xffe6c1,false,1);
  }
  people.push(guest(s*.74,0,D-9,4));
 }
 const clerk=guest(-2.25,0,D-6.38,0,PI,['','','STAFF',bank?0x235367:gems?0x402d46:0x657382,0x1b2534,0xffdc85,bank||gems?'suit':'apron']);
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
 for(const [i,[name,base,slots,kind,seconds]] of spec.goods.entries()){
  const [x,depth]=coords[i],z=D-depth,vault=kind==='vault',wide=vault?3.33:2.52;
  const root=group(scene,x,0,z),stock=group(root,0,1.04,0);
  const a={x,z,name,base,slots,kind,seconds,stock,root,glass:gems&&i>0,appraise:!bank&&!gems&&i>0};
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
   for(let j=-2;j<=2;j++){
    const pos=j*.44;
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
 return {exit,points,response,clerk,
  inSight:camera=>cashierInSight(camera,clerk,people,k.walls),
  focus(a){
  marker.visible=!!a;
  if(a){
   marker.position.set(a.x,a===exit?2.22:a.kind==='vault'?3.35:a.kind==='guitar'?3.6:a.glass&&!a.broken?2.08:1.84,a.z);
   light.color.setHex(a===exit?0x43ffc3:0xffbc40);
  }
  exitLight.intensity=a===exit?5:0;
  if(a===clerk.position)marker.position.set(a.x,2.2,a.z);
 },panic(){
  clerk.userData.surrender=true;
  for(const person of people)person.userData.flee=D-.36;
 }};
}

function heistSystem(api){
 const {p,doors,pursuit,money,row,note,save,mark,close,earn,notify,models}=api;
 const panel=document.createElement('section');
 panel.id='heist';panel.hidden=true;
 panel.innerHTML='<header><span></span><b></b></header><div class="haul"><strong></strong><div class="space"></div></div><div class="instruction"></div><div class="dial" hidden><i></i><b></b></div><div class="pick"><button></button><button></button></div>';
 document.body.append(panel);
 const [head,haul,tip,dial,choices]=panel.children;
 const [primary,exit]=choices.children;
 const cycle=document.createElement('button');choices.insertBefore(cycle,exit);
 cycle.textContent=controls.name('KeyT')+' · Next';
 cycle.onclick=nextLoot;
 const marks=Array.from({length:6},()=>haul.lastChild.appendChild(document.createElement('i')));
 const put=(el,value)=>{if(el.textContent!==value)el.textContent=value};
 const kindOf=a=>heistTypes[a.kind];
 const distance=a=>Math.hypot(p.x-a.x,p.z-a.z);
 const remaining=a=>Math.max(0,Math.ceil(((api.data.restock?.[key(a)]||0)-Date.now())/1000));
 const key=a=>a.kind+'@'+Math.round(a.b.x)+','+Math.round(a.b.z);
 const stars=h=>Math.min(5,h.spec.stars+Number(!!h.prize)+Number(h.time<=0));
 const moneyText=h=>money(h.value)+'  ·  '+h.used+'/6';
 const aim=document.createElement('div');aim.id='cashierAim';aim.hidden=true;
 document.body.append(aim);
 let run=null,bag=null;
 function directory(){
  const d=api.data;
  note('Successful escapes '+(d.heists||0)+' · Best haul '+money(d.bestHaul||0)+' · Total '+money(d.lootTotal||0));
  if(run)return note('Get away with the bag to secure '+money(run.value)+'.');
  if(api.job)return note('End your work shift first.');
  note('Enter on foot. Press '+controls.name('KeyZ')+' or tap Draw gun, then keep the crosshair on the cashier. Choose Services for other approaches. Lose the police to keep the take.');
  const venues=doors.filter(kindOf).sort((a,b)=>distance(a)-distance(b));
  for(const type of ['Pawn','Jewelry','Bank']){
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
 function plan(){
  const a=api.inside,spec=a&&kindOf(a);
  if(!spec||!api.room?.store)return;
  note(a.name+' · '+'★'.repeat(spec.stars)+' and up · Six bag slots');
  note((a.stock||storeStock(a)).summary+' · '+spec.brief);
  note('Draw a firearm and keep the crosshair on the cashier until the ring fills. Buy one in Gear if needed.');
  note('Follow the gold marker. Press '+controls.name('KeyT')+' to select loot and '+controls.name('KeyJ')+' to interact. At the green exit press '+controls.name('KeyE')+'. Getting caught costs the whole bag.');
  note((p.police?'Lose your wanted stars and get 75 m away.':'Get 75 m away.')+(p.lifeMode?' The take goes into your wallet.':' In Free Mode the take counts toward your best haul.'));
  const store=api.room.store,stock=a.stock||storeStock(a);
  note('Choose your first target after the register. You can change it during the job.');
  const options=[];
  for(const [i,item] of store.points.entries()){
   if(!i)continue;
   const action=item.glass?'Break case · −2s':item.appraise?'Appraise first':item.kind==='vault'?'3 dial matches':'Pack';
   const desc=(item.appraise?'Unknown value':money(stock.values[i]))+' · '+item.slots+' slots · '+action+' · '+item.seconds+'s';
   const button=row(item.name,desc,'Target',()=>{
    store.priority=store.priority===item?null:item;
    for(const [o,b] of options){
     const selected=store.priority===o;
     b.setAttribute('aria-pressed',String(selected));
     b.lastChild.textContent=selected?'Selected':'Target';
    }
   });
   button.dataset.loot=i;options.push([item,button]);
   if(store.priority===item){button.setAttribute('aria-pressed','true');button.lastChild.textContent='Selected'}
  }
  row('Play it cool',spec.response+'s to respond · Clerk packs for 3.5s.','Draw gun',()=>begin(false));
  row('Grab and run',(spec.response-10)+'s to respond · Take cash immediately.','Draw gun',()=>begin(true));
  row('Walk away','Keep browsing the store','Cancel',close);
 }
 function begin(rush){
  const site=api.inside,room=api.room;
  if(!site||!room?.store||run||p.mode!==0||!p.health)return;
  if(api.job||p.wanted||remaining(site)){
   if(!api.bar.hidden&&!p.paused)api.open('Inside');
   return api.say(api.job?'End your shift first':p.wanted?'Lose the police first':'Restocking · '+remaining(site)+'s');
  }
  const weapon=api.draw();if(!weapon)return;
  api.clearGPS();
  const spec=kindOf(site),store=room.store;
  run={site,spec,store,rush,weapon,selected:store.priority,aimTime:0,phase:'approach',used:0,value:0,time:spec.response-(rush?10:0),hint:'',until:0,elapsed:0};
  const stock=site.stock||storeStock(site);
  store.points.forEach((a,i)=>{a.value=stock.values[i];a.hits=0});
  put(cycle,controls.name('KeyT')+' · Next');
  aim.hidden=false;
  api.bar.hidden=true;panel.hidden=false;
  updateRoom(0);
 }
 function flash(h,text){h.hint=text;h.until=h.elapsed+1.35}
 function start(h){
  h.witness=h.store.clerk;
  h.phase='collect';h.store.panic();aim.hidden=true;h.weapon=null;
  (api.data.restock??={})[key(h.site)]=Date.now()+180000;
  save();
  const till=h.store.points[0];
  if(h.rush)take(h,till);
  else h.task={a:till,seconds:3.5,elapsed:0,clerk:true};
 }
 function take(h,a){
  if(a.taken||a.slots+h.used>6)return;
  a.taken=true;h.value+=a.value;h.used+=a.slots;
  if(a===h.store.points[3])h.prize=true;
  flash(h,'+'+money(a.value)+' · '+a.name);
  if(h.used===6)h.returning=true;
 }
 function target(h){
  const {x,z,yaw}=api.room.location;
  const dist=a=>Math.hypot(a.x-x,a.z-z);
  const list=h.store.points.filter(a=>!a.taken&&a.slots+h.used<=6);
  // Keep an explicit selection while passing other counters.
  const near=h.task?.a||(list.includes(h.selected)?h.selected:list.sort((a,b)=>dist(a)-dist(b))[0]);
  const done=h.phase==='collect'&&!list.length;
  const back=h.returning||done;
  const a=back?h.store.exit:near;
  const angle=Math.atan2(a.x-x,z-a.z)-yaw;
  const arrow='↑↗→↘↓↙←↖'[(Math.round(angle*4/PI)%8+8)%8];
  return {a,d:dist(a),arrow,back,done,atExit:dist(h.store.exit)<3};
 }
 function nextLoot(){
  const h=run;
  if(!h||h.phase!=='collect'||h.task||p.paused)return;
  const list=h.store.points.filter(a=>!a.taken&&a.slots+h.used<=6);
  if(!list.length)return;
  const i=list.indexOf(target(h).a);
  h.selected=list[(i+1)%list.length];h.returning=false;h.until=0;
 }
 const needle=h=>.5+.49*Math.sin(h.elapsed*3.5);
 function act(){
  const h=run;if(h?.phase!=='collect'||p.paused||h.task)return;
  const {a,d,back,atExit}=target(h);
  if(back){if(atExit)depart();return}
  if(d>3.05){flash(h,'Move within 3 m of '+a.name);return}
  if(a.taken||h.used+a.slots>6)return;
  if(a.kind==='vault'&&!a.open){
   if(Math.abs(needle(h)-(.32+a.hits*.18))<.133){
    if(++a.hits===3){a.open=true;flash(h,'Vault open · Take the reserve')}
   }else{h.time-=1.5;flash(h,'Miss · Lost 1.5 seconds')}
   return;
  }
  if(a.glass&&a.cover.visible){
   a.cover.visible=false;a.broken=0;h.time-=2;
   flash(h,'Glass broken · Lost 2 seconds');return;
  }
  h.task={a,elapsed:0,seconds:a.appraise?1.05:a.seconds,appraise:a.appraise};
 }
 function depart(){
  const h=run;
  if(!h||h.phase==='escape')return;
  if(h.phase==='approach'){
   h.store.focus(null);aim.hidden=true;run=null;panel.hidden=true;api.restoreBar();return;
  }
  if(h.task?.clerk){flash(h,'Wait for the clerk to hand over the cash');return}
  if(!target(h).atExit){
   h.returning=!h.returning;h.task=null;h.until=0;return;
  }
  h.phase='escape';h.store=h.task=null;
  if(p.police)pursuit.alarm(stars(h),h.witness);
  api.leave();
  if(!h.value){finish(false);return}
  // A separate mesh follows the avatar even when the player's outfit changes.
  bag=new T.Group();
  const geo=new T.BoxGeometry();
  for(const [x,y,z,w,height,d,c] of [[0,.19,.41,.55,.35,.32,0x152432],[-.16,.19,.41,.047,.37,.34,0xd0a15f],[.16,.19,.41,.047,.37,.34,0xd0a15f],[0,.23,.58,.16,.07,.012,0xffc069]]){
   const m=new T.Mesh(geo,new T.MeshLambertMaterial({color:c}));m.scale.set(w,height,d);m.position.set(x,y,z);bag.add(m);
  }
  street();
 }
 function finish(success){
  if(!run)return;
  const h=run;run=null;panel.hidden=aim.hidden=true;
  if(bag){
   bag.removeFromParent();bag.children[0].geometry.dispose();
   bag.children.forEach(o=>o.material.dispose());bag=null;
  }
  if(!success){notify('Robbery failed · Bag lost');return}
  const d=api.data;
  d.heists=(d.heists||0)+1;d.bestHaul=Math.max(d.bestHaul||0,h.value);d.lootTotal=(d.lootTotal||0)+h.value;
  earn(h.value,'Escaped · '+h.site.name);
  api.message('Heists',h.site.name+' · '+money(h.value)+' secured','Heists');
  if(d.sandbox)notify('Escaped · '+money(h.value)+' scored');
 }
 function street(){
  const h=run;if(!h||h.phase!=='escape')return;
  if(!p.health)return finish(false);
  const dist=distance(h.site);
  const reported=p.police&&pursuit.dispatchPending;
  if(!p.wanted&&!reported&&dist>=75)return finish(true);
  if(bag.parent!==models[0].sockets.chest)models[0].sockets.chest.add(bag);
  panel.className='getaway';panel.hidden=false;
  haul.hidden=choices.hidden=dial.hidden=true;
  put(head.firstChild,'GETAWAY');put(head.lastChild,money(h.value));
  const area=dist>=75?'Area clear':Math.ceil(75-dist)+' m to clear area';
  put(tip,reported?'Clerk called police · '+area:p.wanted?'Lose the police · '+area:area);
 }
 function updateRoom(dt){
  const h=run;
  if(!h||h.phase==='escape')return;
  h.elapsed+=dt;
  if(h.phase==='approach'){
   const cashier=h.store.clerk.position,{x,z,yaw}=api.room.location;
   const angle=Math.atan2(cashier.x-x,z-cashier.z)-yaw;
   const direction='↑↗→↘↓↙←↖'[(Math.round(angle*4/PI)%8+8)%8];
   const dist=Math.hypot(cashier.x-x,cashier.z-z);
   h.weapon.draw=Math.min(1,h.elapsed/.32);
   const sight=h.weapon.draw===1&&h.store.inSight(api.camera);
   const linedUp=sight===true;
   h.aimTime=linedUp?h.aimTime+Math.min(.1,dt):0;
   aim.classList.toggle('locked',linedUp);
   aim.style.setProperty('--lock',Math.min(1,h.aimTime/.7)*360+'deg');
   h.store.focus(cashier);
   panel.className='aiming';panel.hidden=choices.hidden=haul.hidden=false;
   primary.hidden=cycle.hidden=dial.hidden=true;exit.disabled=false;
   put(head.firstChild,h.weapon.name.toUpperCase());put(head.lastChild,h.rush?'QUICK GRAB':'HOLDUP');
   put(haul.firstChild,h.site.name);marks.forEach(m=>m.classList.remove('filled','planned'));
   put(exit,controls.name('KeyZ')+' · Holster');
   put(tip,sight==='blocked'?'View blocked · Wait for a clear view':linedUp?'Hold steady on the cashier…':direction+'  '+(dist>5?'Move closer':'Aim at the cashier')+' · Drag to look');
   if(h.aimTime>=.7){start(h);updateRoom(0)}
   return;
  }
  h.time-=dt;
  if(h.time<=0){
   h.response=h.store.response.update(Math.min(dt,-h.time),api.room,stars(h),p.police);
   if(h.response.caught){
    if(p.police)api.caught(stars(h));
    else{finish(false);api.leave()}
    return;
   }
  }
  let {a,d,arrow,back,done,atExit}=target(h);
  const task=h.task;
  if(task){
   if(!task.clerk&&d>3.05){h.task=null;flash(h,'Moved away · Collection stopped')}
   else if((task.elapsed+=dt)>=task.seconds){
    h.task=null;
    if(task.appraise){a.appraise=false;flash(h,a.name+' · '+money(a.value))}
    else take(h,a);
    return updateRoom(0);
   }
  }
  h.store.focus(a);
  const lock=a.kind==='vault'&&!a.open&&!back&&d<=3.05;
  panel.className=h.time<7?'closing':'';
  panel.hidden=choices.hidden=haul.hidden=false;
  const alert=h.response;
  const label=alert?p.police?'POLICE INSIDE':'SECURITY INSIDE':p.police?'POLICE ETA':'SECURITY';
  put(head.firstChild,(p.police?'★'.repeat(stars(h))+' · ':'')+label);
  put(head.lastChild,alert?(alert.contact?'GRABBED':isFinite(alert.near)?Math.ceil(alert.near)+' m':'ENTRY'):Math.ceil(h.time)+'s');
  put(haul.firstChild,moneyText(h));
  marks.forEach((m,i)=>{
   m.classList.toggle('filled',i<h.used);
   m.classList.toggle('planned',!back&&i>=h.used&&i<h.used+a.slots);
  });
  dial.hidden=!lock&&!h.task;
  if(!dial.hidden){
   dial.className=lock?'dial':'dial loading';
   dial.firstChild.style.left=(lock?(.32+a.hits*.18-.133)*100:0)+'%';
   dial.lastChild.style.left=(lock?needle(h)*100:h.task.elapsed/h.task.seconds*100)+'%';
  }
  const visible=d<=3.05&&!h.task;
  const prompt=back?'Leave':lock?'Match '+(a.hits+1)+'/3':a.glass&&a.cover.visible?'Break glass':a.appraise?'Appraise':'Pack '+money(a.value);
  cycle.hidden=!!task||done||h.store.points.filter(o=>!o.taken&&o.slots+h.used<=6).length<2;
  primary.hidden=!visible||back;
  put(primary,controls.name('KeyJ')+' · '+prompt);
  put(exit,controls.name('KeyE')+' · '+(atExit?'Leave':back&&!done?'Keep looking':'Find exit'));
  exit.disabled=back&&done&&!atExit;
  let detail=back?'Green exit':a.name+' · '+(a.appraise?'Unknown':money(a.value))+' · '+a.slots+(a.slots===1?' slot':' slots');
  if(d>3.05||back)detail=arrow+'  '+detail+' · '+Math.ceil(d)+' m';
  if(back&&atExit)detail='At the exit · Leave with '+money(h.value);
  if(lock)detail='Stop the line inside the gold band';
  else if(!back&&d<=3.05){
   const cost=a.glass&&a.cover.visible?2:a.appraise?1.05:a.seconds;
   detail+=' · '+(a.glass&&a.cover.visible?'−':'')+cost+'s';
   if(!alert&&h.time<cost)detail='Response before completion · '+a.name;
  }
  if(h.task)detail=h.task.clerk?'Clerk filling the bag…':h.task.appraise?'Appraising…':'Packing '+a.name+'…';
  if(alert?.contact)detail='Move away · '+(p.police?'Arrest':'Caught')+' in '+(1.8-alert.contact).toFixed(1)+'s';
  put(tip,!alert?.contact&&h.elapsed<h.until?h.hint:detail);
 }
 primary.onclick=act;exit.onclick=depart;
 function keyPress(code){
  if(!run||run.phase==='escape')return false;
  if(code==='KeyZ'&&run.phase==='approach')depart();
  else if(code==='KeyJ')act();
  else if(code==='KeyT')nextLoot();
  else if(code==='KeyE'||code==='Escape')depart();
  else if(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(code))api.keys.add(code);
  return true;
 }
 return {directory,offer,plan,draw:()=>begin(false),get weapon(){return run?.weapon},updateRoom,street,keyPress,finish,get active(){return !!run},get indoors(){return !!run&&run.phase!=='escape'}};
}
