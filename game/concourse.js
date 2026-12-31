'use strict';
function shoppingHall(k,p,place){
 const {box,orb,beam,wall,sign,plant,drum,table,chair,guest,checkout,shelf,stop,white,ink,brass,wood,random}=k;
 const {levels,bays,id,accent,trim}=p,plaza=id==='plaza',dream=id==='dream',queens=id==='queens',west=id==='west',river=id==='river',bergen=id==='bergen';
 const H=levels*6,L=bays*5.5,D=L+8,W=29,glass=0x7ac5db;
 const tile=west?0xe4d6c2:bergen?0xd8c6aa:0xe9e7e2,light=0xffefc3;
 const lane=west?0x38544e:river?0x54403b:bergen?0x90704f:0x8c9da2;
 const fascia=['#122933','#9b3826','#ece4d3','#0e3d37','#333044','#dfad59','#141c20'];
 const retail=[
  ['Uniqlo','Clothing'],['Foot Locker','Sneakers'],['ZARA','Clothing'],['Sephora','Beauty'],['H&M','Clothing'],['Apple','Tech'],['Pandora','Jewelry'],['Aritzia','Clothing'],
  ['Lens Studio','Jewelry'],['Sound Lab','Tech'],['Book House','Books'],['Kicks','Sneakers'],['Cotton Club','Clothing'],['Little City','Toys'],['Studio 5','Beauty'],['Timepieces','Jewelry'],
  ['Metro Denim','Clothing'],['Paper Lane','Books'],['Arcade','Toys'],['The Running Co.','Sneakers'],['Home Supply','Home'],['Camera Club','Tech'],['Garden Room','Home'],['Toy Station','Toys'],
  ['Onyx','Jewelry'],['The Edit','Clothing'],['Metro Market','Market'],['Fable','Books'],['Game Point','Tech'],['Cloud Nine','Beauty'],['North Peak','Clothing'],['Corner Store','Market'],
  ['The Workshop','Home'],['Print Room','Books'],['Carry On','Clothing'],['Daylight','Beauty'],['Pace','Sneakers'],['Tiny Planet','Toys'],['Stationery','Books'],['West Wing','Home']
 ];
 const food=['Hudson Coffee','Slice Shop','Noodle Bar','Ice Cream Co.','Burger House','Fresh Press','Taco Kitchen','Bakery'];
 const theme=Object.keys(shoppingCenters).indexOf(place.name);
 const inner=9;
 stop(p.court,0,D-3.5,0,0,'',-.10);
 if(dream){
  stop('Big SNOW overlook',-17,-D+5,-.12,0,'View',-.21);
  stop('Waterpark overlook',0,-D+5,0,0,'View',-.11);
  stop('Coaster overlook',17,-D+5,.1,0,'View',-.2);
 }
 for(let f=1;f<levels;f++)stop(f===levels-1?'Food hall':'Upper gallery',0,D-4,0,f,'',-.03);
 // Central corridors, open galleries, cross bridges and balustrades.
 box(0,-.4,0,W*2,.4,D*2,tile);
 for(let i=-14;i<=14;i++)box(2*i,.004,0,.012,.005,D*2,0xafaca6);
 for(let i=-Math.floor(D/2);i<=Math.floor(D/2);i++)box(0,.005,i*2,W*2,.005,.014,0xaaa8a1);
 for(const s of [-1,1]){
  box(s*W,0,0,.25,H,D*2,white);
  for(const u of [6,6.27,13.7])box(s*u,.011,0,u===6.27?.08:.17,.008,D*2,lane);
  for(let i=0;i<levels;i++){
   box(s*23,6*i+5.6,0,12,.4,D*2,white);
   for(let j=-L+3;j<L;j+=5.5)box(s*20,6*i+5.53,j,5,.07,.32,light,false,1);
  }
 }
 for(const s of [-1,1])box(s*(W+1.62)/2,0,D,W-1.62,H,.28,white);
 box(0,2.74,D,3.26,H-2.74,.28,white);
 sign('MAIN EXIT',0,4.7,D-.4,5,.84,'#185044','#ffffff',PI);
 if(!dream){
  box(0,0,-D,2*W,H,.28,white);
  for(const s of [-1,1]){
   box(s*12,0,-D+.28,20,H-.4,.54,accent);
   for(let n=-4;n<=4;n++)box(s*12+n*2,0,-D+.65,.15,H-1,.24,trim);
   sign(p.anchors[s<0?0:1],12*s,4,-D+.85,15,1.65,'#242e33');
  }
  sign(place.name,0,H*.69,-D+1,24,3.6,'#253d41');
 }
 function rail(x,y,z,w,d){
  box(x,y,z,w,1.11,d,glass,false,2);
  box(x,y+1.08,z,w+.02,.075,d+.02,river?brass:ink);
  box(x,y,z,w+.03,.11,d+.03,white);
  const n=Math.ceil(Math.max(w,d)/2.7);
  for(let i=0;i<=n;i++)box(x+(i/n-.5)*w,y,z+(i/n-.5)*d,.052,1.1,.052,0x8a939a);
 }
 for(let f=1;f<levels;f++){
  const y=f*6;
  for(const s of [-1,1]){
   const u=s*inner;
   box(s*19,y-.52,0,20,.52,D*2,white);
   box(u,y-.56,0,.24,.16,2*L,trim);
   box(u,y-.25,0,.23,.08,2*L,light,false,1);
   box(0,y-.52,s*(D-4),18,.52,8,white);
   box(0,y-.52,s*8,18,.52,4,white);
   for(const t of [-1,1])rail(u,y,t*(L+10)/2,.11,L-10);
   rail(u,y,0,.11,12);rail(0,y,s*L,18,.12);rail(0,y,s*10,18,.12);
   // Leave the staircase mouths open on either side of the central landing.
   const openings=[];
   if(s===1&&f<levels-1)openings.push(f%2?2:-2);
   if(s===-1)openings.push(f%2?-2:2);
   if(!openings.length)rail(0,y,s*6,18,.11);
   else for(const t of [-1,1]){
    const edge=openings[0]+1.47*t;
    rail((edge+t*9)/2,y,s*6,Math.abs(t*9-edge),.11);
   }
  }
 }
 for(let f=0;f<levels-1;f++){
  const x=f%2?2:-2,y=f*6;
  for(let j=0;j<36;j++){
   const z=6-(j+.5)/3;
   box(x,y+j/6-.13,z,2.86,.18,.35,0x566169);
   box(x,y+j/6+.05,z+.15,2.82,.02,.04,0xf2bd48);
  }
  for(const s of [-1,1]){
   const u=x+s*1.47;
   beam([u,y+1,6],[u,y+7,-6],.078,ink);
   box(u,y+2.42,0,.16,1.06,13.42,glass,false,2,0,Math.atan(.5));
   beam([u,y-.18,6],[u,y+5.82,-6],.16,white);
  }
  box(x,y+2.60,0,2.89,.31,13.4,0x95a3ae,false,0,0,Math.atan(.5));
  stop('Stairs to level '+(f+2),x,8.25,0,f,'',-.12);
 }
 // Barrel skylight, exposed ribs, and decorative coves.
 for(let j=0;j<22;j++){
  const u=-11+j,h=u=>H+(river?.45:bergen?4*(1-Math.abs(u)/11):4.5*Math.sqrt(Math.max(0,1-u*u/121)));
  const a=h(u),b=h(u+1);
  box(u+.5,(a+b)*.5-.06,0,Math.hypot(1,b-a)+.02,.12,D*2,queens?0x87c6ed:j%3?0xc3e3f4:0xd6f0ff,false,1,Math.atan(b-a));
  beam([u,a-.08,-D],[u,a-.08,D],.055,white);
  for(let z=-L;z<=L;z+=11)beam([u,a-.13,z],[u+1,b-.13,z],.104,white);
 }
 for(const s of [-1,1]){
  box(20*s,H,0,18,.2,2*D,white);
  for(let z=-L;z<=L;z+=11){
   box(15.95*s,0,z,.62,H,.64,0xe6dfd5,true);
   if(river||id==='plaza'){
    beam([s*11,H,z],[s*6,H-1.65,z+5.5],.12,brass);
    beam([s*6,H-1.65,z+5.5],[s*11,H,z+11],.12,brass);
   }
   if(west||river||dream){
    const drop=H-3.4-(Math.sin(z)*1.4+2);
    beam([6*s,H+3,z],[6*s,H+3-drop,z],.018,brass);
    orb(6*s,H+3-drop,z,.45,.68,.45,light,1);
   }
  }
 }
 // Each skylight follows the profile of the mall's main court.
 if(river){
  for(let j=-L;j<L;j+=11)for(let i=-2;i<=2;i++){
   const x=i*4.2,drop=1.38+Math.cos(j*.21+i);
   for(const a of [-1,1])for(const b of [-1,1]){
    beam([x,H-drop,j+5.5],[x+a*2.1,H,j+5.5+b*5.5],.084,white);
    beam([x,H-drop,j+5.5],[x+a*2.1,H,j+5.5],.058,brass);
   }
   orb(x,H-drop,j+5.5,.13,.18,.13,light,1);
  }
  for(const s of [-1,1])for(let j=-4;j<=4;j++){
   box(s*5.4,.02,j*6,.1,.016,5.9,brass,false,0,0,0,.24*s);
   box(s*4.68,.02,j*6,.1,.016,5.9,brass,false,0,0,0,-.24*s);
  }
 }
 if(west){
  // A carpeted runner inlaid into the marble floor, with a bronze border.
  box(0,.024,0,7.1,.014,D*2,0x87534a);
  for(const s of [-1,1]){
   for(const x of [3.13,3.32])box(s*x,.039,0,.08,.01,D*2,0xe5bd78);
   for(let j=-L;j<=L;j+=5.5)box(s*2.58,.04,j,.61,.014,.61,0xc99a67,false,0,0,0,PI/4);
  }
  for(let i=0;i<22;i++){
   const a=i*TAU/22;
   beam([0,H+4,0],[8*Math.cos(a),H-2,8*Math.sin(a)],.086,brass);
   orb(8*Math.cos(a),H-2,8*Math.sin(a),.31,.43,.31,light,1);
  }
 }
 if(bergen)for(let j=-L;j<=L;j+=5.5){
  box(0,H-.85,j,23,.35,.29,wood);
  for(const s of [-1,1])beam([s*11,H-.55,j],[0,H+3.45,j],.23,wood);
 }
 if(plaza||queens){
  const radius=queens?7:5;
  for(let i=0;i<28;i++){
   const a=i*TAU/28,b=(i+1)*TAU/28;
   const v=t=>[radius*Math.cos(t),H-3.1,L*.6+radius*Math.sin(t)];
   beam(v(a),v(b),.13,queens?0xa1cdea:light,1);
   if(i%4===0)beam(v(a),[0,H+4,L*.6],.032,ink);
  }
 }
 function shop(f,s,j,index){
  const z=-L+j*11+5.5,y=f*6,foodShop=f===levels-1&&(j<2||j>=bays-2);
  let [name,kind]=foodShop?[food[(j<2?j:j-bays+4)+(s<0?0:4)],'Food']:retail[(index+theme*4)%retail.length];
  if(!f&&!j&&!dream){
   name=p.anchors[s<0?0:1];
   kind=name.includes('FOODS')?'Market':name.includes('DINING')?'Food':'Clothing';
  }
  const i=(index+theme+j)%fascia.length;
  const panel=[ink,0x8d4637,0xf1e5c9,0x2e4e47,0x464056,0xd99c45,0x283437][i];
  const face=s<0?PI/2:-PI/2;
  box(s*22.45,y,z,12.9,.04,10.92,i%2?0xc6a685:0xf4ead8);
  for(const t of [-1,1]){
   box(22.5*s,y,z+t*5.43,13,5.9,.18,white,true);
   box(16*s,y,z+t*3.75,.12,4.13,3.4,glass,true,2);
   box(16*s,y,z+t*2.12,.19,4.15,.14,brass);
   box(16*s,y,z+t*3.75,.32,.2,3.4,panel);
   if(!foodShop){
    box(s*17,y,z+t*3.8,1.25,.41,2.5,white,true);
    if(['Clothing','Sneakers'].includes(kind)){
     drum(s*17,y+.42,z+t*3.8,.09,.97,ink);
     orb(s*17,y+1.72,z+t*3.8,.31,.56,.44,panel);
     orb(s*17,y+2.45,z+t*3.8,.18,.23,.19,0xc89c74);
    }else for(let n=-1;n<=1;n++)box(s*17,y+.42,z+t*3.8+n*.72,.64,.5+random(),.53,n===0?brass:panel);
   }
  }
  box(s*16,y+4,z,.53,1.63,10.9,panel);
  sign(name,s*15.71,y+4.78,z,9.26,1.47,fascia[i],i===2||i===5?'#1b252a':'#fffcf6',face);
  box(s*28.7,y,z,.38,5.7,10.8,panel);
  sign(name,s*28.48,y+3.58,z,7.5,1.28,fascia[i],i===2||i===5?'#283038':'#ffffff',face);
  if(foodShop){
   box(s*22,y,z,1.36,1.07,8,wood,true);
   box(s*22,y+1.07,z,1.46,.14,8.2,white);
   for(let n=-2;n<=2;n++){drum(s*22,y+1.21,z+n*1.37,.34,.14,ink);orb(s*22,y+1.39,z+n*1.37,.3,.18,.29,n%2?0xdb773c:0x9dc54f)}
   for(const u of [-1,1]){table(19*s,y,z+u*3.27);for(const side of [-1,1])chair(19*s,y,z+u*3.27+side*1.16,panel,side)}
  }else{
   for(const u of [-1,1]){
    if(kind==='Clothing'){
     for(const v of [-1,1])box(21.7*s+v*2,y,z+u*3.8,.08,1.98,.12,ink);
     box(s*21.7,y+1.92,z+u*3.8,4.18,.09,.12,ink);wall(s*21.7,y,z+u*3.8,4,2,.78);
     for(let n=-4;n<=4;n++)box(s*21.7+n*.42,y+.69,z+u*3.8,.3,1.19,.75,[panel,white,0x59849a,0xbb5752][(n+4)%4]);
    }else if(['Tech','Jewelry','Sneakers'].includes(kind)){
     box(22*s,y,z+u*3.55,5,.97,1.4,white,true);box(22*s,y+.97,z+u*3.55,5,.08,1.4,brass);
     for(let i=-2;i<=2;i++){
      const X=22*s+i,Z=z+u*3.55;
      if(kind==='Tech'){box(X,y+1.05,Z,.75,.055,.52,ink);box(X,y+1.11,Z-.22,.75,.51,.045,0x468fbd,false,1)}
      else orb(X,y+1.19,Z,.32,.14,.17,i%2?panel:0x466481);
     }
     if(kind==='Jewelry')box(22*s,y+1,z+u*3.55,5,.56,1.4,glass,false,2);
    }else shelf(22*s,y,z+u*3.8,6,.86,8,4);
   }
   box(26.4*s,y,z,1,1,5,wood,true);box(26.4*s,y+1,z,1.1,.11,5.1,white);
  }
  stop(name,18.6*s,z,s*PI/2,f,kind);
  checkout((foodShop?22:26.4)*s,y+(foodShop?1.21:1.11),z+.55,s,(foodShop?23.2:27.52)*s,y,panel);
  return foodShop?0:1;
 }
 let index=0;
 for(let f=0;f<levels;f++){
  for(const s of [-1,1]){
   for(let j=0;j<bays;j++)index+=shop(f,s,j,index);
   for(let n=-1;n<=1;n++)guest((11.1+random()*2.1)*s,f*6,n*L*.58,L*.33);
   for(let n=-L+11;n<L;n+=22)plant(10.1*s,6*f,n,1.14);
   sign('LEVEL  '+(f+1),10*s,f*6+3.64,D-.21,7,1.12,'#284043','#ffedc0',PI);
   for(let j=0;j<2;j++){
    const X=(14+j*7)*s,Z=D-4,y=6*f;
    if(f===levels-1){
     table(X,y,Z);for(const t of [-1,1])chair(X,y,Z+t*1.32,accent,t);
    }else chair(X,y,Z,accent,1,3.8);
   }
  }
 }
 if(dream)dreamPavilion(k,D,H);
 centralCourt(k,p,L,H);
 // Collision is resolved against the gallery footprint and the stair treads.
 function height(x,z,y){
  if(Math.abs(z)>D-.65||Math.abs(x)>W-.65)return null;
  if(Math.abs(z)<6&&Math.abs(x)<inner){
   for(let f=0;f<levels-1;f++){
    const u=f%2?2:-2,h=f*6+(6-z)*.5;
    if(Math.abs(x-u)<1.22&&Math.abs(y-h)<.3)return h;
    if(Math.abs(x-u)<1.79&&y>=f*6-.1&&y<h+.5)return null;
   }
   return y<.3?0:null;
  }
  const f=Math.round(y/6);
  if(f>0&&Math.abs(x)<inner+.32&&Math.abs(z)<L+.32&&(Math.abs(z)>9.7||Math.abs(z)<6))return null;
  return f*6;
 }
 // A camera can look out over the atrium. Unlike a footstep it need not
 // stay within a single tread of the player's height.
 function cameraBlocked(x,z,y){
  if(Math.abs(x)>W-.4||Math.abs(z)>D-.41||y<.3||y>H-.32)return true;
  if(Math.abs(z)<6&&Math.abs(x)<inner){
   for(let f=0;f<levels-1;f++){
    if(Math.abs(x-(f%2?2:-2))>1.61)continue;
    const h=f*6+(6-z)*.5;
    if(y>h-.62&&y<h+.32)return true;
   }
   return false;
  }
  if(Math.abs(x)<inner&&Math.abs(z)>10&&Math.abs(z)<L)return false;
  const slab=Math.round(y/6)*6;
  return slab>0&&y>slab-.78&&y<slab+.26;
 }
 // The body follows the ramp. Shoes land on the 36 individual treads.
 function footHeight(x,z,y){
  if(Math.abs(z)<6)for(let f=0;f<levels-1;f++){
   const step=(6-z)*3;
   if(Math.abs(x-(f%2?2:-2))<1.43&&Math.abs(f*6+step/6-y)<2)
    return f*6+Math.floor(step)/6+.05;
  }
  return height(x,z,y);
 }
 return {height,depth:D,cameraBlocked,footHeight};
}
function centralCourt(k,p,L,H){
 const {box,drum,orb,beam,motion,scene,chair,plant,white,brass,sign}=k;
 const z=L*.6,{id,accent}=p;
 if(id==='dream'||id==='plaza'){
  drum(0,0,z,4.15,.4,white,true);drum(0,.4,z,4.2,.08,brass);drum(0,.48,z,3.92,.07,0x52cbd9);
  for(let i=0;i<16;i++){
   const a=i*PI/8;
   const pt=t=>[(3.5-t*2)*Math.sin(a),.55+7*t*(1-t),z+(3.5-t*2)*Math.cos(a)];
   for(let j=0;j<9;j++)beam(pt(j/9),pt((j+1)/9),.046,0xbfeefa,1);
  }
  const spray=new T.Mesh(new T.CylinderGeometry(.09,.3,1,10),new T.MeshBasicMaterial({color:0xd3fcff}));scene.add(spray);
  motion.push(t=>{const h=3.4+.66*Math.sin(t*1.69);spray.scale.y=h;spray.position.set(0,.56+h/2,z)});
  for(const s of [-1,1])for(const t of [-1,1]){
   const x=s*6,v=z+t*5.6;
   plant(x,0,v,2.9,id==='dream'?0xef92ad:0x39835e);
   for(let j=0;j<11;j++)orb(x+Math.cos(j*2.4)*1.3,4.65+Math.sin(j*1.72)*.61,v+Math.sin(j*2.4)*1.22,.82,.83,.87,id==='dream'?[0xe6859e,0xf5b8c9,0xec9aab][j%3]:0x518652);
  }
 }else if(id==='west'||id==='river'){
  drum(0,0,z,2.85,.78,0x292f35,true);drum(0,.76,z,2.88,.1,brass);
  for(let n=0;n<39;n++)box(0,.86+n*.18,z,3.9,.16,.77,n%4?brass:accent,false,0,0,0,n*.178);
 }else if(id==='queens'){
  // Curved cream balconies overlook the central court.
  for(let f=1;f<p.levels;f++)for(const s of [-1,1])for(let i=-8;i<=8;i++){
   const a=i*.131;
   box(s*(12-6*Math.cos(a)),f*6-.9,z+6*Math.sin(a),.65,1.8,.93,0xf6e7ca,false,0,0,0,s*a);
   box(s*(12-6*Math.cos(a)),f*6+.9,z+6*Math.sin(a),.66,.1,.94,brass,false,0,0,0,s*a);
  }
  drum(0,.02,z,4,.05,0xb99068);drum(0,.06,z,3.62,.05,white);
  plant(0,0,z,2.72);
 }else{
  box(0,0,z,6,1.16,3,0xb98851,true);box(0,1.16,z,6.3,.17,3.36,white);
  for(const s of [-1,1])box(s*2.8,1,z,.11,2.66,.14,0x413a36);
  for(let i=-5;i<=5;i++)box(i*.6,3.5,z,.6,.22,4,i%2?accent:white);
  sign('MARKET',0,3.21,z+2.04,4,.74);
 }
 for(const s of [-1,1]){
  chair(5.6*s,0,-L*.59,accent,1,3.5);
  plant(s*7.3,0,-L*.59-2.5,1.8);
 }
 // Hanging navigation visible when entering the concourse.
 const at=L-3.5;
 sign(id==='dream'?'ATTRACTIONS   /   FOOD HALL':id==='river'?'LUXE COURT':id==='west'?'THE WESTCHESTER':id==='queens'?'QUEENS CENTER':id==='bergen'?'MARKET SQUARE':'GARDEN STATE PLAZA',0,4.15,at,8.1,.95,'#153740');
 for(const s of [-1,1])beam([s*4,4.57,at],[s*4,6,at],.037,brass);
}
function dreamPavilion(k,D,H){
 const {box,orb,drum,beam,scene,white,ink,motion,sign,wall}=k;
 const Z=-D;
 wall(0,0,Z,58,H,1);
 box(0,0,Z,58,H,.12,0xa9deec,false,2);
 box(0,-.12,Z-20,59,.12,40,0xaabfc9);
 box(0,0,Z-40,59,24,.2,0xa4d4ef,false,1);
 box(0,22,Z-20,59,.3,41,0xd5ecfd,false,1);
 for(const x of [-29,-9,9,29])box(x,0,Z-20,.24,22,40,0xcbdde7);
 for(let z=2;z<40;z+=4)box(0,21.3,Z-z,58,.6,.35,white);
 for(let x=-24.75;x<=25;x+=4.5)box(x,0,Z,.11,H,.19,ink);
 for(let f=0;f<3;f++){
  box(0,f*6,Z,58,1.07,.38,ink);box(0,f*6+1.07,Z,58,.08,.42,0xeab982);
  for(const [u,n,c] of [[-18,'BIG SNOW','#12527e'],[0,'WATER PARK','#08777a'],[18,'INDOOR COASTERS','#a53331']])
   sign(n,u,.58+f*6,Z+.24,7.9,.91,c);
 }
 // The three sets stay entirely behind the observation wall.
 const slope=t=>[Z-2-t*35,.1+t*16];
 box(-19,7.55,Z-19.5,19.9,.97,38.5,0xf2fbff,false,1,0,Math.atan(16/35));
 for(let i=0;i<12;i++){
  const [z,y]=slope(i/12);
  for(const x of [-27.6,-11]){
   drum(x,y,z,.1,1.8,0xf7662a);
   if(i%2)for(let n=0;n<3;n++){
    const tree=new T.Mesh(new T.ConeGeometry(1.17-n*.2,1.93,8),new T.MeshLambertMaterial({color:n===2?0xf2fbff:0x1f5846}));
    tree.position.set(x,y+1+n*.81,z);scene.add(tree);
   }
  }
  if(i%3===1){drum(-23,y,z,.145,4.8,ink);box(-23,y+4.65,z,4,.25,.31,ink)}
  if(i%2===0){const x=-17+Math.sin(i)*2;beam([x-.9,y+.89,z],[x+.9,y+.89,z],.16,i%4?0xf15546:0x286ac9);for(const s of [-1,1])drum(x+s*.9,y,z,.06,1.05,ink)}
 }
 for(const x of [-24.7,-21.3]){
  beam([x,4.9,Z-2],[x,20.9,Z-37],.045,ink);
  for(let i=0;i<6;i++){
   const lift=new T.Group();scene.add(lift);
   for(const [y,w,h,d] of [[-1.6,1.77,.18,.74],[-.8,.07,1.65,.09]]){
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color:0x123c60}));m.position.y=y;lift.add(m);
   }
   motion.push(t=>{const u=(t*.045+i/6)%1,[z,y]=slope(x<-23?u:1-u);lift.position.set(x,y+4.8,z)});
  }
 }
 const pool=new T.Mesh(new T.BoxGeometry(17.7,.48,38),new T.MeshPhongMaterial({color:0x14ccd9,shininess:110}));
 scene.add(pool);motion.push(t=>pool.position.set(0,.12+.08*Math.sin(t*1.6),Z-20));
 for(let n=0;n<8;n++){
  const r=new T.Mesh(new T.TorusGeometry(.6,.17,8,28),new T.MeshLambertMaterial({color:n%2?0xfedf41:0xf05f54}));
  r.rotation.x=PI/2;scene.add(r);
  motion.push(t=>r.position.set(6.6*Math.sin(n*4+t*.15),.52+.11*Math.sin(t*2+n),Z-3-n*1.33));
 }
 for(let n=0;n<3;n++){
  const points=[];
  for(let i=0;i<=100;i++){
   const t=i/100,a=TAU*t*1.36+n*2.094;
   points.push(new T.Vector3(6*Math.cos(a),1.3+t*13.1,Z-8-17*t-4.5*Math.sin(a)));
  }
  const path=new T.CatmullRomCurve3(points);
  scene.add(new T.Mesh(new T.TubeGeometry(path,120,.76,14,false),new T.MeshPhongMaterial({color:[0xfba925,0xf34b73,0x3553d3][n]})));
  for(let j=1;j<7;j++){const b=path.getPoint(j/7);drum(b.x,0,b.z,.13,b.y-.53,0xd2dcdf)}
 }
 for(const s of [-1,1]){
  const x=6.18*s,z=Z-5;
  drum(x,.24,z,1.46,.48,0xe6cc97);drum(x,.68,z,.15,4,0x825138);
  for(let i=0;i<9;i++)for(let j=0;j<7;j++){
   const r=.24+j*.32,a=i*TAU/9;
   orb(x+r*Math.sin(a),4.75+.74*r-.55*r*r,z+r*Math.cos(a),.24,.13,.31,i%2?0x338344:0x28704a);
  }
 }
 const points=[[11,2,6],[16,2,6],[21,2.5,7],[26,8,13],[22,16,27],[12,9,28],[15,3,15]];
 for(let i=0;i<=32;i++){const a=i*PI/16;points.push([18.5+6.4*Math.sin(a),8.8-6.4*Math.cos(a),13-i*.14])}
 points.push([25,4,9],[27,9,21],[24,6,35],[12,4,33],[11,3,16]);
 const track=new T.CatmullRomCurve3(points.map(([x,y,v])=>new T.Vector3(x,y,Z-v)),true);
 const tube=(path,r,c)=>scene.add(new T.Mesh(new T.TubeGeometry(path,250,r,8,true),new T.MeshLambertMaterial({color:c})));
 tube(track,.26,0xf44422);
 for(let i=0;i<160;i++){
  const v=track.getPointAt(i/160);box(v.x,v.y,v.z,.53,.14,1.1,0xf8b638);
  if(i%7===0&&(v.z<Z-14.5||v.y<5))drum(v.x,0,v.z,.18,v.y,0x355c89);
 }
 for(let i=0;i<5;i++){
  const train=new T.Mesh(new T.BoxGeometry(1.03,.92,1.35),new T.MeshPhongMaterial({color:i%2?0xffcd27:0x146cb6}));
  scene.add(train);motion.push(t=>{const u=(t*.062+i*.008)%1;train.position.copy(track.getPointAt(u));train.position.y+=.36;train.lookAt(track.getPointAt((u+.002)%1).add(new T.Vector3(0,.36,0)))});
 }
 // A second elevated family coaster weaves behind the vertical loop.
 const blue=new T.CatmullRomCurve3([[11,7,10],[10.6,10,21],[13,12,29],[18,7,36],[26,12,33],[27.5,15,22],[27,12,9],[23,9,6],[17,6.4,5.4]].map(([x,y,v])=>new T.Vector3(x,y,Z-v)),true);
 tube(blue,.18,0x355bb7);
 for(let j=0;j<90;j++){
  const b=blue.getPointAt(j/90);
  box(b.x,b.y-.21,b.z,.35,.14,.9,0x488edd);
  if(j%9===0)drum(b.x,0,b.z,.11,b.y-.16,0x5378b8);
 }
 for(let j=0;j<4;j++){
  const car=new T.Mesh(new T.BoxGeometry(.86,.72,1.1),new T.MeshPhongMaterial({color:j%2?0x14bbdf:0x623bc3}));
  scene.add(car);motion.push(t=>{
   const u=(t*.077+j*.013)%1;
   car.position.copy(blue.getPointAt(u));car.position.y+=.49;
   car.lookAt(blue.getPointAt((u+.009)%1).add(new T.Vector3(0,.49,0)));
  });
 }
}
