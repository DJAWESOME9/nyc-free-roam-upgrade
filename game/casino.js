'use strict';
// The Golden Apple casino: slots, blackjack and roulette with in-game cash only.
function casinoSystem({p,city,scene,world,locked,clear}){
 const T=THREE,{sin,cos,hypot,atan2,PI,floor,random,max,min}=Math;
 const money=n=>'$'+Math.round(n).toLocaleString('en-US');

 // A free stretch of building wall beside a road, as close to Times Square as possible.
 function findSite(){
  const corner=city.intersections.find(a=>a.keys?.includes('BROADWAY')&&a.keys.includes('W45ST'))
   ||city.intersections.find(a=>a.keys?.includes('7AVE')&&a.keys.includes('W45ST'))||city.start;
  for(const reach of [30,50,75,100,140])for(let i=0;i<8;i++){
   const road=city.closest(corner.x+sin(i*PI/4)*reach,corner.z-cos(i*PI/4)*reach);
   if(!road?.r)continue;
   const len=hypot(road.r.dx,road.r.dz)||1,tx=road.r.dx/len,tz=road.r.dz/len;
   for(const side of [1,-1])for(const base of [0,9,-9,18,-18]){
    const nx=-tz*side,nz=tx*side;
    const wallAt=shift=>{
     for(let d=road.r.width/2+2;d<road.r.width/2+22;d+=.5){
      const x=road.x+tx*(base+shift)+nx*d,z=road.z+tz*(base+shift)+nz*d;
      if(!city.onLand(x,z))return null;
      if(city.obstacle(x,z,.1)>5)return d;
     }
     return null;
    };
    const depth=[-5,-2.5,0,2.5,5].map(wallAt);
    if(depth.some(d=>d===null)||max(...depth)-min(...depth)>1.5)continue;
    const d=min(...depth)-.35;
    const x=road.x+tx*base+nx*d,z=road.z+tz*base+nz*d;
    // Street trees must not stand in front of the marquee.
    if(city.trees?.some(t=>{const u=(t[0]-x)*tx+(t[1]-z)*tz,v=-((t[0]-x)*nx+(t[1]-z)*nz);return Math.abs(u)<8&&v>-1&&v<14}))continue;
    return {x,z,nx:-nx,nz:-nz,name:'Golden Apple Casino'};
   }
  }
  const s=city.start;return {x:s.x+8,z:s.z+8,nx:0,nz:-1,name:'Golden Apple Casino'};
 }
 const site=findSite();
 window.nycCasino=site;

 // Entrance: carpet, gold pillars, marquee and chasing bulbs. Local +z faces the street.
 const front=new T.Group();front.position.set(site.x,0,site.z);front.rotation.y=atan2(site.nx,site.nz);scene.add(front);
 const mat=(color,extra)=>new T.MeshStandardMaterial({color,roughness:.35,metalness:.6,...extra});
 const gold=mat(0xf1b93b,{emissive:0x5a3b00}),red=mat(0xa4111f,{metalness:0,roughness:.9}),dark=mat(0x140b10,{roughness:.15});
 const box=(m,w,h,d,x,y,z)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);front.add(b);return b};
 box(red,3,.06,3.6,0,.05,1.8);
 box(dark,3.4,3.6,.12,0,1.8,.02);
 box(gold,.08,3.5,.16,0,1.75,.06);
 for(const x of [-.35,.35])box(gold,.08,.7,.18,x,1.5,.1);
 for(const x of [-2,2]){box(gold,.45,4,.45,x,2,.25);box(gold,.7,.3,.7,x,4.1,.25)}
 box(gold,9.4,.3,1.3,0,4.3,.5);
 function sign(w,h,cw,ch,draw){
  const canvas=document.createElement('canvas');canvas.width=cw;canvas.height=ch;
  draw(canvas.getContext('2d'));
  const texture=new T.CanvasTexture(canvas);
  return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));
 }
 const marquee=sign(9,2.3,1024,262,g=>{
  g.fillStyle='#2a0712';g.fillRect(0,0,1024,262);
  g.textAlign='center';g.textBaseline='middle';g.shadowColor='#ffd35a';g.shadowBlur=24;
  g.fillStyle='#ffd35a';g.font='900 112px Georgia, serif';g.fillText('GOLDEN APPLE',512,96);
  g.shadowColor='#ff3d7f';g.fillStyle='#ffffff';g.font='800 62px Arial, sans-serif';g.fillText('★ CASINO ★',512,196);
 });
 marquee.position.set(0,5.65,.55);front.add(marquee);
 const blade=sign(1.5,8,192,1024,g=>{
  g.fillStyle='#14040c';g.fillRect(0,0,192,1024);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ff4f8b';g.shadowColor='#ff4f8b';g.shadowBlur=30;
  g.font='900 130px Arial, sans-serif';[...'CASINO'].forEach((c,i)=>g.fillText(c,96,90+i*168));
 });
 blade.position.set(5.6,8.5,1);blade.rotation.y=PI/2;front.add(blade);
 const bulbs=[],bulbOn=new T.MeshBasicMaterial({color:0xfff2b0}),bulbOff=new T.MeshBasicMaterial({color:0x7a5a18}),ball=new T.SphereGeometry(.09,8,6);
 const bulb=(x,y)=>{const b=new T.Mesh(ball,bulbOn);b.position.set(x,y,.62);front.add(b);bulbs.push(b)};
 for(let x=-4.6;x<=4.61;x+=.46)bulb(x,6.9);
 for(let y=6.45;y>=4.7;y-=.44)bulb(4.6,y);
 for(let x=4.6;x>=-4.61;x-=.46)bulb(x,4.55);
 for(let y=4.99;y<=6.46;y+=.44)bulb(-4.6,y);

 // Cash is the same balance the shops use. Nothing here is real money.
 const cash=()=>{const d=world.data;return p.lifeMode?d.cash:max(0,10000+(d.lootTotal||0)-(d.spent||0))};
 function move(amount){
  const d=world.data;
  if(p.lifeMode)d.cash+=amount;else d.spent=(d.spent||0)-amount;
  world.save();
 }

 // Sound effects are synthesized here and follow the game's sound button.
 let audio=null,master=null,hiss=null,played=0;
 function syncAudio(audible){if(master)master.gain.value=audible&&!shade.hidden?.5:0}
 function voice(){
  if(p.paused||document.hidden||shade.hidden||document.getElementById('audioBtn')?.getAttribute('aria-label')==='Turn sound on')return null;
  try{
   if(!audio){
    const Audio=window.AudioContext||window.webkitAudioContext;
    audio=new Audio();master=audio.createGain();master.gain.value=.5;master.connect(audio.destination);
    hiss=audio.createBuffer(1,audio.sampleRate/4,audio.sampleRate);
    const data=hiss.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=random()*2-1;
   }
   syncAudio(true);
   if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{audio=null}
  return audio;
 }
 function envelope(at,length,level){
  const g=audio.createGain();g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(level,at+.006);
  g.gain.exponentialRampToValueAtTime(.0001,at+length);g.connect(master);return g;
 }
 function tone(freq,length,type='sine',level=.3,delay=0,to=0){
  if(!voice())return;
  const at=audio.currentTime+delay,o=audio.createOscillator();o.type=type;o.frequency.setValueAtTime(freq,at);
  if(to)o.frequency.exponentialRampToValueAtTime(to,at+length);
  o.connect(envelope(at,length,level));o.start(at);o.stop(at+length+.02);played++;
 }
 function swish(freq,length,level=.3,delay=0){
  if(!voice())return;
  const at=audio.currentTime+delay,n=audio.createBufferSource(),f=audio.createBiquadFilter();
  n.buffer=hiss;f.type='bandpass';f.frequency.value=freq;f.Q.value=.9;n.connect(f);f.connect(envelope(at,length,level));
  n.start(at);n.stop(at+length+.02);played++;
 }
 const sfx={
  enter(){[523,659,784,1047].forEach((f,i)=>tone(f,.5,'sine',.18,i*.09))},
  click(){tone(1400,.04,'square',.08)},
  chips(){[2600,3300,2900].forEach((f,i)=>tone(f,.07,'triangle',.22,i*.045))},
  card(delay=0){swish(3200,.09,.5,delay)},
  reel(){tone(760,.035,'square',.07)},
  stop(){tone(190,.12,'triangle',.45,0,80);swish(900,.05,.25)},
  ball(slow){tone(2100-slow*700,.03,'triangle',.2);swish(5000,.02,.15)},
  drop(){[0,.07,.12,.15].forEach((d,i)=>tone(1700-i*180,.05,'triangle',.3-i*.05,d))},
  win(delay=0){[659,784,988,1319].forEach((f,i)=>tone(f,.28,'triangle',.3,delay+i*.09))},
  jackpot(){
   for(let i=0;i<14;i++)tone([784,988,1175,1568][i%4]*(i>7?1.25:1),.22,'square',.12,i*.085);
   for(let i=0;i<26;i++)tone(2400+random()*1600,.08,'triangle',.16,.2+i*.055);
  },
  push(delay=0){tone(523,.18,'sine',.25,delay);tone(523,.18,'sine',.25,delay+.16)},
  lose(delay=0){tone(311,.22,'sawtooth',.14,delay);tone(233,.4,'sawtooth',.14,delay+.2,180)}
 };

 const style=document.createElement('style');
 style.textContent=`#casinoShade{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(6,2,8,.72);font:600 15px/1.35 system-ui,sans-serif;color:#fff}
#casinoShade[hidden],#casinoDoor[hidden]{display:none}
#casino{width:min(640px,94vw);max-height:94vh;overflow:auto;background:radial-gradient(ellipse at top,#12694a,#08321f 70%);border:4px solid #f1b93b;border-radius:22px;padding:18px 20px;box-shadow:0 18px 60px #000a;text-align:center}
#casino header{display:flex;justify-content:space-between;align-items:center;font:900 22px Georgia,serif;color:#ffd35a}
#casino button{background:#f6efe0;color:#1b1420;border:0;border-radius:10px;padding:9px 14px;font:700 14px system-ui,sans-serif;cursor:pointer;margin:3px}
#casino button[aria-pressed=true]{background:#ffc44d}#casino button:disabled{opacity:.4;cursor:default}
#casino .go{background:#e23b4e;color:#fff;font-size:17px;padding:12px 30px}
#casino .reels{display:flex;justify-content:center;gap:12px;margin:14px 0}
#casino .reel{width:110px;height:120px;background:#fff;color:#222;border-radius:14px;border:3px solid #f1b93b;font-size:66px;line-height:114px}
#casino .cards{display:flex;justify-content:center;gap:8px;min-height:92px;margin:6px 0}
#casino .card{width:62px;height:90px;background:#fff;color:#16121c;border-radius:9px;font:800 24px/90px Georgia,serif;box-shadow:0 3px 8px #0006}
#casino .card.red{color:#c5162e}#casino .card.back{background:repeating-linear-gradient(45deg,#8e1330,#8e1330 6px,#c22a4a 6px,#c22a4a 12px)}
#casino .wheel{width:110px;height:110px;border-radius:55px;margin:12px auto;font:900 44px/110px Georgia,serif;border:6px solid #f1b93b;background:#117a3d}
#casino output{display:block;min-height:24px;margin:8px 0;font-size:17px;color:#ffe9a8}
#casino input{width:64px;border:0;border-radius:8px;padding:9px;font:700 14px system-ui}
#casinoDoor{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:6;pointer-events:auto;background:#ffc44d;color:#14202e;border:0;border-radius:10px;padding:11px 16px;font:700 15px system-ui,sans-serif;cursor:pointer}`;
 document.head.append(style);
 const el=(parent,tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;parent.append(e);return e};
 const shade=el(document.body,'div');shade.id='casinoShade';shade.hidden=true;
 const panel=el(shade,'div');panel.id='casino';
 for(const type of ['pointerdown','mousedown','click','touchstart','wheel'])shade.addEventListener(type,e=>e.stopPropagation());
 const door=el(document.getElementById('hud'),'button','E · Enter casino');door.id='casinoDoor';door.hidden=true;

 let game='Slots',bet=50,busy=false,message='',timer=0,reels=['🍎','🗽','🚕'],hand=null,number=0,pick='red';
 const button=(parent,text,action,pressed)=>{
  const b=el(parent,'button',text);b.type='button';if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));
  b.onclick=()=>{b.blur();sfx.click();action()};return b;
 };
 const stake=amount=>{
  if(cash()<amount){message='Not enough cash for that bet';render();return false}
  move(-amount);sfx.chips();return true;
 };
 function render(){
  panel.textContent='';
  const head=el(panel,'header');el(head,'span','Golden Apple Casino');button(head,'Leave',close).disabled=busy||!!hand&&!hand.done;
  el(panel,'div','Cash '+money(cash())+' · Game money only');
  const tabs=el(panel,'div');
  for(const name of ['Slots','Blackjack','Roulette'])button(tabs,name,()=>{game=name;message='';render()},game===name).disabled=busy||!!hand&&!hand.done;
  const bets=el(panel,'div');el(bets,'span','Bet ');
  for(const amount of [50,250,1000])button(bets,money(amount),()=>{bet=amount;render()},bet===amount).disabled=busy||!!hand&&!hand.done;
  ({Slots:slots,Blackjack:blackjack,Roulette:roulette})[game]();
 }

 // Slots. Returns about 92% over time.
 const symbols=[['🍒',6,4],['🍎',5,5],['🚕',4,8],['🗽',3,12],['💎',2,20],['7️⃣',1,40]];
 function roll(){let n=random()*21;for(const s of symbols){n-=s[1];if(n<0)return s[0]}return '🍒'}
 function slotPays(r){
  if(r[0]===r[1]&&r[1]===r[2])return symbols.find(s=>s[0]===r[0])[2];
  if(r.filter(s=>s==='🍒').length===2)return 2;
  return r[0]===r[1]||r[1]===r[2]||r[0]===r[2]?1:0;
 }
 function spin(){
  if(busy||!stake(bet))return;
  const result=[roll(),roll(),roll()],placed=bet;busy=true;message='';let tick=0;
  render();
  timer=setInterval(()=>{
   tick++;reels=result.map((s,i)=>tick>8+i*5?s:roll());
   if(tick<19)sfx.reel();
   if(tick===9||tick===14||tick===19)sfx.stop();
   panel.querySelectorAll('.reel').forEach((r,i)=>r.textContent=reels[i]);
   if(tick>19){
    clearInterval(timer);busy=false;
    const pays=slotPays(result)*placed;if(pays)move(pays);
    message=pays>placed?'You win '+money(pays)+'!':pays?'Pair · bet returned':'No luck this time';render();
    if(pays>=placed*12)sfx.jackpot();else if(pays>placed)sfx.win(.1);else if(pays)sfx.push(.1);else sfx.lose(.1);
   }
  },80);
 }
 function slots(){
  const row=el(panel,'div',undefined,'reels');for(const s of reels)el(row,'div',s,'reel');
  el(panel,'output',message);
  button(panel,'Spin · '+money(bet),spin).className='go';panel.lastChild.disabled=busy;
  el(panel,'div','Three 7️⃣ 40x · 💎 20x · 🗽 12x · 🚕 8x · 🍎 5x · 🍒 4x · two 🍒 2x · other pair returns the bet');
 }

 // Blackjack. Dealer stands on 17, a natural pays 3 to 2.
 const draw=()=>({rank:['A','2','3','4','5','6','7','8','9','10','J','Q','K'][floor(random()*13)],suit:'♠♥♦♣'[floor(random()*4)]});
 function total(cards){
  let sum=0,aces=0;
  for(const c of cards){if(c.rank==='A'){aces++;sum+=11}else sum+=Number(c.rank)||10}
  while(sum>21&&aces--)sum-=10;
  return sum;
 }
 const natural=cards=>cards.length===2&&total(cards)===21;
 function deal(){
  if(hand&&!hand.done||!stake(bet))return;
  hand={you:[draw(),draw()],dealer:[draw(),draw()],bet,done:false};message='';
  for(let i=0;i<4;i++)sfx.card(i*.13);
  if(natural(hand.you)||natural(hand.dealer))settle();else render();
 }
 function settle(){
  const h=hand,you=total(h.you);h.done=true;
  if(you<=21&&!natural(h.you)&&!natural(h.dealer))while(total(h.dealer)<17)h.dealer.push(draw());
  const dealer=total(h.dealer);let back=0;
  if(you>21)message='Bust · you lose '+money(h.bet);
  else if(natural(h.you)&&!natural(h.dealer)){back=h.bet*2.5;message='Blackjack! You win '+money(h.bet*1.5)}
  else if(natural(h.dealer)&&!natural(h.you))message='Dealer has blackjack';
  else if(dealer>21||you>dealer){back=h.bet*2;message='You win '+money(h.bet)+'!'}
  else if(you===dealer){back=h.bet;message='Push · bet returned'}
  else message='Dealer wins with '+dealer;
  // Let the last cards land before the result plays.
  const wait=.55;for(let i=2;i<h.dealer.length;i++)sfx.card((i-2)*.13);
  if(back>h.bet)sfx.win(wait);else if(back)sfx.push(wait);else sfx.lose(wait);
  if(back)move(back);
  render();
 }
 function hit(){if(!hand||hand.done)return;hand.you.push(draw());sfx.card();if(total(hand.you)>=21)settle();else render()}
 function stand(){if(hand&&!hand.done)settle()}
 function double(){
  if(!hand||hand.done||hand.you.length!==2||!stake(hand.bet))return;
  hand.bet*=2;hand.you.push(draw());sfx.card();settle();
 }
 function blackjack(){
  const show=(cards,hide)=>{
   const row=el(panel,'div',undefined,'cards');
   cards.forEach((c,i)=>el(row,'div',hide&&i===1?'':c.rank+c.suit,'card'+(hide&&i===1?' back':c.suit==='♥'||c.suit==='♦'?' red':'')));
  };
  const live=hand&&!hand.done;
  el(panel,'div',hand?'Dealer'+(live?'':' · '+total(hand.dealer)):'Dealer stands on 17 · Blackjack pays 3:2');
  show(hand?hand.dealer:[],live);
  show(hand?hand.you:[]);
  el(panel,'div',hand?'You · '+total(hand.you):'');
  el(panel,'output',message);
  if(live){
   button(panel,'Hit (H)',hit).className='go';button(panel,'Stand (S)',stand).className='go';
   const d=button(panel,'Double (D)',double);d.disabled=hand.you.length!==2||cash()<hand.bet;
  }else button(panel,'Deal · '+money(bet),deal).className='go';
 }

 // European roulette, single zero.
 const reds=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
 const colour=n=>n===0?'#117a3d':reds.has(n)?'#b3162c':'#17131c';
 const wagers={red:['Red',2,n=>reds.has(n)],black:['Black',2,n=>n>0&&!reds.has(n)],even:['Even',2,n=>n>0&&n%2===0],odd:['Odd',2,n=>n%2===1],
  low:['1-18',2,n=>n>=1&&n<=18],high:['19-36',2,n=>n>=19],first:['1-12',3,n=>n>=1&&n<=12],second:['13-24',3,n=>n>=13&&n<=24],third:['25-36',3,n=>n>=25]};
 let lucky=7;
 function turn(){
  if(busy||!stake(bet))return;
  const result=floor(random()*37),choice=pick,target=lucky,placed=bet;busy=true;message='';let tick=0;
  render();
  timer=setInterval(()=>{
   tick++;number=tick>24?result:floor(random()*37);
   if(tick<=24)sfx.ball(tick/24);else sfx.drop();
   const w=panel.querySelector('.wheel');if(w){w.textContent=number;w.style.background=colour(number)}
   if(tick>24){
    clearInterval(timer);busy=false;
    const pays=choice==='number'?(result===target?36:0):wagers[choice][2](result)?wagers[choice][1]:0;
    if(pays)move(pays*placed);
    message=pays?result+' · You win '+money(pays*placed-placed)+'!':result+' · No win';render();
    if(pays>=36)sfx.jackpot();else if(pays)sfx.win(.3);else sfx.lose(.3);
   }
  },85);
 }
 function roulette(){
  el(panel,'div',String(number),'wheel').style.background=colour(number);
  const row=el(panel,'div');
  for(const [id,[label,pays]] of Object.entries(wagers))button(row,label+' '+pays+'x',()=>{pick=id;render()},pick===id).disabled=busy;
  const single=el(panel,'div');
  button(single,'Number 36x',()=>{pick='number';render()},pick==='number').disabled=busy;
  const input=el(single,'input');input.type='number';input.min=0;input.max=36;input.value=lucky;input.disabled=busy;
  input.onchange=()=>{lucky=max(0,min(36,floor(Number(input.value)||0)));pick='number';render()};
  input.addEventListener('keydown',e=>e.stopPropagation());
  el(panel,'output',message);
  button(panel,'Spin · '+money(bet),turn).className='go';panel.lastChild.disabled=busy;
 }

 const near=()=>p.mode===0&&!p.boat&&p.health>0&&!p.crashed&&p.grounded&&!p.ride&&!p.restrained&&p.y<1.5&&hypot(p.x-(site.x+site.nx*1.5),p.z-(site.z+site.nz*1.5))<4.5&&!locked();
 function open(){
  if(!near())return false;
  if(p.wanted)return false;
  clear();message='';shade.hidden=false;door.hidden=true;sfx.enter();
  if(document.pointerLockElement)document.exitPointerLock();
  render();return true;
 }
 function close(){
  if(busy||hand&&!hand.done)return;
  shade.hidden=true;syncAudio(false);hand=null;message='';clear();
 }
 door.onclick=()=>{door.blur();open()};
 // Returns true when the casino has used the key.
 function key(code){
  if(shade.hidden){return code==='KeyE'&&open()}
  if(code==='Escape')close();
  else if(game==='Blackjack'){
   if(code==='KeyH')hit();else if(code==='KeyS')stand();else if(code==='KeyD')double();else if(code==='Space'||code==='Enter')deal();
  }else if(code==='Space'||code==='Enter')game==='Slots'?spin():turn();
  return true;
 }
 function update(t){
  // A hand or spin cannot outlive the player.
  if(!shade.hidden&&(!p.health||p.crashed||p.restrained)){clearInterval(timer);busy=false;hand=null;shade.hidden=true;syncAudio(false)}
  door.hidden=!shade.hidden||p.paused||!near();
  if(!door.hidden){const text=p.wanted?'Lose the police to get in':'E · Enter casino';if(door.textContent!==text)door.textContent=text}
  const step=floor(t*5);
  bulbs.forEach((b,i)=>b.material=(i+step)%3?bulbOn:bulbOff);
 }
 return {update,key,open,close,syncAudio,site,get active(){return !shade.hidden},get sound(){return {audio,master,played}}};
}
