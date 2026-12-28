'use strict';
const upperIndoorPlans={
 Office:['Workstations','Meeting room','Archives','Break room'],
 Bank:['Offices','Client seating','Archives','Boardroom'],
 Hospital:['Ward A','Ward B','Diagnostics','Staff lounge'],
 Campus:['Library','Computer lab','Study','Lecture hall'],
 Museum:['Modern art','Sculpture','Print room','Reading room']
};
const indoorActivities={
 'Coffee bar':'Coffee',Pastries:'Coffee','Sky café':'Coffee','Museum café':'Coffee',
 'Dining room':'Dinner','Private dining':'Dinner',Booths:'Dinner',Cafeteria:'Dinner','Food court':'Dinner',Deli:'Dinner',
 Kitchen:'Dinner','Window seating':'Rest','Reading nook':'Rest','Living room':'Rest',
 Bedroom:'Sleep','Guest room':'Sleep',
 Pharmacy:'Supplies','Exam rooms':'Treatment',Diagnostics:'Treatment','Ward A':'Treatment','Ward B':'Treatment',Produce:'Supplies',
 Treadmills:'Training','Free weights':'Training',Training:'Training',
 'Box office':'Screening','Theater 1':'Screening','Theater 2':'Screening',
 'Cocktail bar':'Cocktail','Lobby bar':'Cocktail',
 ATMs:'Banking',Tellers:'Banking','Fitting rooms':'Wardrobe',Styling:'Wardrobe',Watches:'Wardrobe',
 'Service bay':'Garage',Parts:'Garage',Showroom:'Garage',
 'Ticket hall':'Rail','Track 1':'Rail','Track 2':'Rail',Departures:'Aircraft','Gate A':'Aircraft','Gate B':'Aircraft',
 'Painting gallery':'Museum guide',Sculpture:'Museum guide','Modern art':'Museum guide',
 Panorama:'Skyline',Lookout:'Skyline','Skyline windows':'Skyline'
};
const indoorActivityLabels={
 Coffee:'Order coffee',Dinner:'Get a meal',Rest:'Rest for 30 game minutes',Sleep:'Sleep and recover',
 Supplies:'Buy medical supplies',Treatment:'Get medical treatment',Training:'Improve sprint speed',
 Screening:'Watch a screening',Cocktail:'Order a cocktail',Banking:'Use your bank account',
 Wardrobe:'Change your outfit',Garage:'Browse vehicles',Rail:'Check train departures',Aircraft:'Choose an aircraft',
 'Museum guide':'Read the exhibit guide',Skyline:'View the skyline'
};
// Each address picks its own look: wall, floor, accent, lamp and ceiling trim.
const roomLooks={
 'Café':[[0xf3d9ae,0x8e593f,0x214e52,0xfff1cd,'beams'],[0xa9553c,0x5b4334,0xd8a23f,0xffdf9e,'pendants'],[0xdcefe6,0xcfd6cf,0xd9677a,0xfff8e6,'pendants']],
 Restaurant:[[0x5a2430,0x3a251f,0xb8893b,0xffd79a,'chandeliers'],[0xe9efe8,0x7a8b7c,0x1f5c4a,0xfff3d6,'pendants'],[0x23303f,0x8c6a4a,0xc8552f,0xffc98a,'beams']],
 Hotel:[[0x1c2230,0xd9d2c3,0xb08b3e,0xffe3a8,'chandeliers'],[0xf1e6d0,0x6d2f38,0x23485a,0xfff0cc,'chandeliers'],[0x2f4a43,0xc9b79a,0xc97b4a,0xffe8bd,'chandeliers']],
 Home:[[0xece3d1,0xb68a65,0x285752,0xfff1cd,'pendants'],[0xb4604a,0x6b4a35,0xe2c17c,0xffdfae,'beams'],[0x39424e,0xcabfae,0xd9a25b,0xdff0ff,'pendants'],[0xf6f4ef,0xd8c3a0,0x4863a0,0xffffff,'beams']]
};
function roomLook(place){
 const list=roomLooks[place.kind];if(!list)return null;
 let n=0;for(const c of place.name)n=(n*31+c.charCodeAt(0))>>>0;
 return list[n%list.length];
}
const indoorPlans={
 Home:['Living room','Kitchen','Bedroom','Bath','Study','Dining room'],
 Hotel:['Check-in','Lobby bar','Guest lounge','Dining room','Conference room','Gym'],
 'Observation deck':['Panorama','Sky café','History gallery','Lookout','Gift shop','Sky lounge'],
 Airport:['Check-in','Baggage claim','Departures','Duty free','Gate A','Gate B','Food court','Club lounge'],
 Station:['Ticket hall','Coffee bar','Waiting room','Newsstand','Track 1','Track 2'],
 Hospital:['Reception','Waiting room','Exam rooms','Pharmacy','Ward A','Ward B','Diagnostics','Staff lounge'],
 Police:['Front desk','Waiting room','Dispatch','Interviews','Briefing room','Records'],
 Firehouse:['Dispatch','Lockers','Engine bay','Workshop','Bunks','Kitchen'],
 Bank:['Tellers','ATMs','Offices','Client seating','Vault','Boardroom'],
 Campus:['Student lounge','Bookstore','Lecture hall','Library','Computer lab','Cafeteria'],
 Museum:['Painting gallery','Sculpture','Print room','Artifacts','Modern art','Reading room','Gift shop','Museum café'],
 Cinema:['Box office','Concessions','Theater 1','Theater 2','Screening room','Movie lounge'],
 Gym:['Reception','Lockers','Treadmills','Free weights','Studio','Training'],
 Nightclub:['Cocktail bar','VIP lounge','Dance floor','DJ booth','Lounge','Back bar'],
 Garage:['Showroom','Parts','Service bay','Workshop','Detailing','Service desk'],
 'Café':['Coffee bar','Pastries','Window seating','Reading nook'],
 Restaurant:['Dining room','Bar','Kitchen','Private dining','Booths','Desserts'],
 Grocery:['Produce','Checkout','Pantry','Bakery','Deli','Drinks'],
 Clothing:['New arrivals','Shoes','Menswear','Womenswear','Fitting rooms','Checkout'],
 Pawn:['Trade desk','Records','Instruments','Books'],
 Jewelry:['Watches','Showcases','Consultation','Collection'],
 Barber:['Styling','Waiting area','Shampoo','Products'],
 Arms:['Service desk','Display cases','Supplies','Equipment'],
 Office:['Reception','Client seating','Workstations','Meeting room','Archives','Break room']
};
function buildingRooms(k,place,floor,style){
 const {scene,box,wall,orb,drum,sign,beam,plant,guest,table,chair,shelf,stop,random,white,wood,brass,ink,motion}=k;
 const kind=place.kind,suite=kind==='Hotel'&&floor>0,home=kind==='Home'||suite;
 const lounges={'Café':['Reading nook','Window seating','Coffee bar','Reading nook'],Restaurant:['Private dining','Cocktail bar','Booths','Dining room'],Home:['Bedroom','Study','Living room','Bath']};
 const plan=(suite?['Living room','Bedroom','Dining room','Bath']:(floor&&(upperIndoorPlans[kind]||lounges[kind]))||indoorPlans[kind]||indoorPlans.Office).slice();
 if(home&&!suite&&/Studio|Apartment|Loft/.test(place.name))plan.length=4;
 if(home&&/Estate|Penthouse|House|Townhouse|Retreat/.test(place.name))plan.push('Guest room','Gym');
 const club=kind==='Nightclub',airport=kind==='Airport',transit=airport||kind==='Station',museum=kind==='Museum',view=kind==='Observation deck';
 const accent=roomLook(place)?.[2]??(home?[0x285752,0xa44839,0x36466b][style%3]:club?0x583e89:kind==='Hospital'?0x26777d:transit?0x1c4674:museum?0x803e36:[0x214e52,0x3a4967,0x965435,0x374747][Math.floor(random()*4)]);
 const café=kind==='Café',retail=['Grocery','Clothing','Barber'].includes(kind);
 const workshop=kind==='Garage'||kind==='Firehouse',cinema=kind==='Cinema',medical=kind==='Hospital';
 const openPlan=café||retail||workshop||kind==='Gym'||kind==='Restaurant'||club||view;
 const look=roomLook(place),trim=look?.[4];
 const wallColor=look?look[0]:club?0x242137:cinema?0x35252d:café?0xf3d9ae:workshop?0xbcc4c7:medical?0xe5f0ec:home?0xece3d1:0xf5f2ea;
 const tile=look?look[1]:club?0x383347:cinema?0x532830:café?0x8e593f:workshop?0x626e73:medical?0xbbd1ca:home?0xb68a65:0xdedbd4;
 const light=look?look[3]:club?0xb485ff:workshop||medical?0xd3f5ff:0xfff1cd;
 let H=café?3.85:home?3.65:transit?7.5:workshop?6.7:museum?6.5:view?5.8:5;
 // A walk-in venue is built to the size of its own building, so the room seen
 // through its windows is the room you stand in.
 const fit=!!place.embed&&!floor;
 if(fit&&!heistTypes[kind])H=Math.max(H,5.2);
 let W=café?10.5:home?12:transit?21:view?19:workshop?15:17.5;
 if(fit)W=Math.min(W,place.b.w-.35);
 const A=home?2.4:café?2.8:transit||view?5.9:4.25;
 const robbery=!floor&&heistTypes[kind];
 const N=plan.length/2;let U=home||café?8:workshop||museum?12:10,D=U*N/2+4;
 if(fit&&D>place.b.d-.35){D=place.b.d-.35;U=2*(D-4)/N}
 const half=(W-A)/2;
 const airy=openPlan||fit&&!robbery;
 const partition=airy?.36:2*half;
 const windows=!fit&&!club&&kind!=='Cinema';
 stop(home?'Foyer':transit?'Main concourse':'Entrance',0,D-2.4);
 box(0,-.2,0,W*2,.2,D*2,tile);
 box(0,H,0,W*2,.15,D*2,club?0x241734:white);
 for(let i=-D;i<=D;i+=home?.46:2)box(0,.003,i,W*2,.007,.014,home?0x966f50:0xaaa099);
 if(!home)for(let i=-W;i<W;i+=2)box(i,.003,0,.013,.007,D*2,0xaba6a1);
 for(const s of [-1,1]){
  const x=s*(W+1.62)/2,w=W-1.62;
  if(!fit){box(x,0,D,w,H,.16,wallColor);continue}
  // Shop windows onto the street.
  box(x,0,D,w,.42,.18,wood);box(x,3.25,D,w,H-3.25,.16,wallColor);box(x,.42,D,w,2.83,.02,0xa8dcff,false,2);
  for(let i=0;i<=3;i++)box(s*(1.66+(w-.08)*i/3),.42,D,.08,2.83,.12,ink);
 }
 box(0,2.74,D,3.26,H-2.74,.16,wallColor);
 if(!floor)sign('EXIT',0,3,D-.36,2.4,.46,'#16604c','#fffdf2',PI);
 for(const s of [-1,1]){
  box(s*W,0,0,.23,H,D*2,wallColor);
  box(s*A,.014,0,.09,.02,D*2,brass);
  box(s*(A-.4),H-.25,0,.17,.14,D*2,light,false,1);
  for(let n=0;n<=N;n++){
   const z=D-4-n*U;
   if(!airy||n===0||n>=N)box(s*(A+half),0,z,2*half,H,.18,wallColor,true);
   else box(s*(W-partition),0,z,partition,H,.5,accent,true);
   box(s*A,0,z,.38,H,.49,home?wood:accent);
   box(s*A,0,z,.51,.23,.56,brass);
   if(!home)box(s*A,H-.8,z,.6,.4,.66,brass);
  }
  if(!home&&!airy&&!fit)for(let i=-1;i<=1;i++){
   const x=s*(A+half)+i*2.85;
   box(x,1.05,D-4+.13,2.3,1.66,.12,wood);
   box(x,1.14,D-4+.21,2.12,1.48,.09,accent);
   orb(x+.28,2,D-4+.3,.34,.34,.04,brass);
  }
  for(const t of [-1,1])plant(s*(A+.8),0,t*(D-2.2),home?1:1.45);
 }
 if(windows){
  box(0,0,-D-24,104,25,.3,0x9ecfec,false,1);
  box(0,-.3,-D-12,100,.25,25,0x727d82);
  for(let i=-21;i<=21;i++){
   const h=2+random()*(view?16:7),x=i*2.5,z=-D-13-random()*9;
   box(x,-.1,z,2.35,h,2.5,random()>.5?0x637e92:0x80929b);
   for(let j=1;j<h-1;j+=1.22)box(x,j,z+1.27,1.8,.67,.04,random()>.65?0xf9d698:0x365565);
  }
  if(airport){
   orb(0,1.89,-D-8,7,.97,1.28,white);box(0,1.72,-D-8,2,.24,10,white);
   box(5.45,2.27,-D-8,1.5,2.65,.2,0x1774ab);
   for(let i=-9;i<=8;i++)orb(i*.47,2.11,-D-6.77,.12,.13,.05,ink);
  }
  box(0,0,-D,W*2,H,.14,0x7fbfea,false,2);
  for(let x=-W;x<=W;x+=2.55)box(x,0,-D,.1,H,.22,ink);
  box(0,.84,-D,W*2,.085,.24,ink);
  box(0,0,-D,W*2,.43,.28,accent);
 }else box(0,0,-D,W*2,H,.3,fit?wallColor:ink);
 for(let z=-D+2;z<D;z+=4)box(0,H-.14,z,A,.14,.26,light,false,1);
 // Ceiling character for the address: chandeliers, pendant lamps or timber beams.
 if(trim==='beams')for(let z=-D+1.5;z<D;z+=2.6)box(0,H-.34,z,W*2,.24,.3,wood);
 else if(trim)for(let z=-D+5;z<D-2;z+=trim==='chandeliers'?6:4){
  const big=trim==='chandeliers',y=Math.max(2.75,H-(big?1.25:1.05));
  for(const x of [-A*.55,A*.55]){
   drum(x,y+.3,z,.018,H-y-.3,ink);
   if(big){drum(x,y+.3,z,.46,.05,brass);for(let i=0;i<8;i++){const q=i*PI/4;orb(x+.46*Math.cos(q),y+.22,z+.46*Math.sin(q),.08,.13,.08,light,1)}orb(x,y+.12,z,.2,.26,.2,light,1)}
   else{drum(x,y+.12,z,.3,.22,accent);orb(x,y+.1,z,.17,.12,.17,light,1)}
  }
 }
 if(!home){
  const h=Math.min(4.65,H-.77);
  sign(place.name,0,h,D-8,A*1.64,.92,club?'#673cac':'#153643');
  for(const s of [-1,1])box(s*A*.8,h+.46,D-8,.06,H-h-.44,.06,ink);
  if(!robbery)for(let i=0;i<(transit?7:4);i++)guest((i%2?1:-1)*(.95+random()*(A-1.65)),0,0,D-3.2);
 }
 if(view)stop('Skyline windows',0,-D+2,0,0,'Skyline');
 if(transit){
  for(let i=0;i<3;i++)sign(airport?['GATE A    10:40    BOARDING','GATE B    11:10    ON TIME','DEPARTURES'][i]:['TRACK 1   EXPRESS','TRACK 2   LOCAL','DEPARTURES'][i],0,3.45+i*1.01,-D+.7,9,1,'#12213f',i===2?'#ffffff':'#ffcc68');
 }
 function wing(name,s,z,i){
  const origin=s*(A+half),yaw=-s*PI/2;
  function B(u,y,v,w,h,d,c,solid=false,finish=0){box(origin+s*u,y,z+v,w,h,d,c,solid,finish)}
  function O(u,y,v,w,h,d,c){orb(origin+s*u,y,z+v,w,h,d,c)}
  function label(text,u,h,v,w,bg='#182e3f'){sign(text,origin+s*u,h,z+v,w,.86,bg,'#fffbef',yaw)}
  const entrance=Math.min(H-.74,3.42),width=home?1.26:transit?3.75:2.26;
  const open=transit||museum||openPlan;
  const hue=i%2?accent:home?wood:0x374858;
  for(const t of [-1,1]){
   const size=U/2-width;
   if(open){B(-half,0,t*(U/2-.45),.36,H,.69,hue,true)}
   else B(-half,0,t*(U/2-size*.5),.21,H,size,hue,true);
   B(-half-.1,0,t*width,.2,entrance,.1,brass);
  }
  B(-half,entrance-.41,0,.36,H-entrance+.41,U-.15,transit?0xe4e5df:hue);
  if(transit)for(let n=-3;n<=3;n++)B(-half-.21,entrance+.69,n*1.34,.14,H-entrance-.69,.095,0x8f979f);
  label(name,-half-.21,entrance,0,home?2.62:4.31);
  B(half-.14,0,0,.19,H,U-.22,home?0xe3ceac:hue);
  B(0,H-.2,0,half*1.24,.16,.62,light,false,1);
  B(0,.02,0,2*half-1,.015,U-.86,club?0x2b2348:home?0xd6b88f:i%2?0xc6c7c2:0xcebcaa);
  // Fine trim, daylight and a framed print help each room read at eye level.
  for(const side of [-1,1]){
   B(0,.08,side*(U/2-.16),half*2,.16,.10,hue);
   B(0,H-.24,side*(U/2-.18),half*2,.18,.12,home?white:accent);
  }
  if(home){
   const v=U/2-.22;
   B(.5,.93,v,4.62,2.27,.11,wood);
   B(.5,1.02,v-.08,4.4,2.09,.1,0x9fd5ed,false,1);
   for(let n=-4;n<=4;n++){
    const h=.25+random()*.71;
    B(.5+n*.46,1.03,v-.145,.44,h,.04,0x778f9a);
    B(.5+n*.46,1.04,v-.17,.39,.48*random(),.03,0x516f4e);
   }
   B(.5,1.02,v-.21,.08,2.08,.11,white);
   B(.5,1.98,v-.21,4.39,.08,.11,white);
   B(.5,.94,v-.24,4.8,.1,.5,white);
   for(const t of [-1,1])for(let n=0;n<4;n++)B(.5+t*(2.05+n*.13),.58,v-.34,.15,2.68,.15,n%2?0xa58b72:0xcbb598);
   if(!/Bath|Kitchen|Bedroom/.test(name)){
    const zArt=-U/2+.21;
    B(.1,1.1,zArt,3.28,1.72,.11,brass);
    B(.1,1.18,zArt+.07,3.11,1.55,.07,0xabc6c7);
    O(-.6,2.29,zArt+.12,.27,.27,.04,0xffda88);
    for(let j=0;j<6;j++)O(-1+j*.42,1.51,zArt+.15+.018*j,.4,.26+.46*random(),.025,j%2?accent:0x44616c);
   }
   for(const t of [-1,1]){B(-half-.23,2.11,t*1.89,.21,.53,.17,light,false,1);B(-half-.2,2.04,t*1.89,.27,.075,.25,brass)}
  }
  const point=origin-s*(half-1.38);
  const activity=name==='Gym'&&kind==='Hotel'?'Training':indoorActivities[name];
  stop(name,point,z,s*PI/2,0,activity);
  if(!home&&!transit&&i%3===1)guest(origin+s*1.1,0,z-3,0,s*PI/2);
  if(/Bedroom|Bunks|Guest room|Ward|Exam|Diagnostics/.test(name)){
   const med=kind==='Hospital';
   for(const v of med||name==='Bunks'?[-2.15,2.15]:[0]){
    B(1,0,v,4,.61,2.51,med?ink:wood,true);B(1,.6,v,4,.32,2.48,white);
    B(2.96,0,v,.22,1.54,2.71,hue);B(2.25,.94,v,.86,.19,2.07,white);
    B(.32,.92,v,2.48,.11,2.55,accent);
    if(med){
     B(3.6,1.55,v,.16,1.02,1.41,ink);
     for(let j=-3;j<=3;j++)B(3.49,2+.21*Math.sin(j*3.7),v+j*.16,.08,.18,.16,0x50dfba,false,1);
     B(-1.4,0,v+1,.069,2.5,.069,ink);B(-1.4,2,v+1,.22,.4,.24,white);
    }else for(const q of [-1,1]){
     B(2.37,0,v+q*1.86,1,.8,.92,wood,true);B(2.37,.8,v+q*1.86,.08,.4,.08,brass);B(2.37,1.2,v+q*1.86,.51,.38,.51,light,false,1);
    }
   }
  }else if(name==='Bath'||name==='Shampoo'){
   B(1.4,0,1,1.9,.69,3.9,white,true);B(1.4,.69,1,1.63,.05,3.62,0x92d4df);
   B(0,0,-2.7,3.91,.86,1.01,wood,true);B(0,.86,-2.7,4,.12,1.1,white);
   B(0,1.24,-3.48,3.45,1.6,.1,0x8ab5c2);O(.1,.96,-2.7,.68,.21,.51,white);
   B(-1,.2,2.45,.82,2.72,1.9,0x7cc1ca,true,2);
  }else if(name==='Kitchen'){
   B(half-.92,0,0,1.31,1.05,U-.5,wood,true);B(half-.92,1.05,0,1.48,.13,U-.44,white);
   for(let j=-2;j<=2;j++){B(half-.69,1.91,j*1.34,.81,1.09,1.27,wood);B(half-1.12,2.09,j*1.34,.08,.06,.65,brass)}
   B(0,0,0,1.47,1,3.5,hue,true);B(0,1,0,1.62,.11,3.59,white);
   B(-1.1,0,-2.83,1.6,2.49,1.38,0xa2b0b7,true);
   for(let n=-1;n<=1;n++)O(0,1.26,.3*n,.15,.15,.15,n?0xe48d21:0xe14c44);
  }else if(café&&/Window seating|Reading nook/.test(name)){
   for(const v of [-2,2]){
    drum(origin+s*.9,0,z+v,.66,.83,wood,true);
    chair(origin+s*.9,0,z+v-1.05,accent,1);
    chair(origin+s*.9,0,z+v+1.05,accent,-1);
   }
   if(name==='Reading nook')shelf(origin,0,z+3.2,3,.62,6,5);
  }else if(view&&/Panorama|Lookout/.test(name)){
   for(const v of [-2,2]){
    B(1.6,0,v,.23,1.28,.23,ink,true);
    B(1.9,1.28,v,1.18,.25,.35,brass);
    O(2.45,1.42,v,.24,.21,.34,ink);
   }
  }else if(/Living|lounge|Break room|Client seating|Waiting area|Reading nook|Booths/.test(name)){
   B(0,.044,0,6,.03,4.55,accent);
   for(const t of [-1,1])chair(origin,.04,z+t*1.96,home?0xeae0ca:hue,t,4);
   if(home){
    for(const s1 of [-1,1]){
     for(let n=-1;n<=1;n++)B(n*1.07,.56,s1*2.12,.97,.48,.28,n===0?0xbd7850:accent);
     B(half-1.46,.13,s1*2.88,.56,.095,.56,ink);
     B(half-1.46,.18,s1*2.88,.07,1.43,.07,brass);
     B(half-1.46,1.61,s1*2.88,.71,.54,.71,0xf7cf8c,false,1);
    }
    B(half-.77,0,0,.86,.54,4.19,wood,true);
    for(let n=-2;n<=2;n++)B(half-1.21,.06,n*.8,.06,.45,.74,0x683c25);
   }
   table(origin,.02,z,wood,2.6);B(half-.31,1.1,0,.19,1.88,3.5,ink);
   label('CITY NEWS   /   LIVE',half-.43,2,0,3.35,'#1f5a96');plant(origin+s*2.8,0,z+2.8,1.39);
  }else if(/Dining|dining|seating|Cafeteria|café|Food court|VIP/.test(name)){
   for(const u of [-1.46,2.22])for(const v of [-1.88,1.88]){
    table(origin+u,0,z+v,wood,1.83);
    for(const t of [-1,1])chair(origin+u,0,z+v+t*1.04,accent,t);
   }
  }else if(/Theater|Screening|Lecture|Briefing/.test(name)){
   B(half-.36,.4,0,.32,H-1,8.56,ink);B(half-.58,.73,0,.12,H-1.61,7.92,0x334971);
   for(let j=-7;j<=7;j++)B(half-.7,.8,j*.52,.14,.5+random()*1.7,.45,0x8aacc3);
   label(/Theater|Screening/.test(name)?'HARBOR LIGHTS':'CITY   /   01',half-.83,H-.91,0,6);
   for(let j=-1;j<=1;j++)for(const t of [-1,1])for(let n=0;n<3;n++){
    const v=t*(1.25+n*1.04);
    B(j*2,0,v,.81,.53,.93,0x8d2531,true);B(j*2-.39,.46,v,.14,.92,.93,0x662735);
   }
  }else if(/Painting|Print room|art|History|Panorama|Lookout/.test(name)){
   for(let j=-1;j<=1;j++){
    const v=j*2.96;
    B(half-.31,1,v,.21,2.68,2.61,brass);B(half-.46,1.14,v,.12,2.4,2.34,0x8ccee6);
    for(let d=-3;d<=3;d++)B(half-.54,1.15,v+d*.31,.12,.47+random()*1.21,.32,[ink,accent,0xaa5843][j+1]);
    O(half-.7,2.96,v+.51,.07,.34,.34,0xf2ca58);
   }
   for(const q of [-1,1])chair(origin,0,z+q*2.65,accent,q,3);
  }else if(name==='Sculpture'||name==='Artifacts'){
   for(const v of [-2.5,0,2.5]){
    B(1,0,v,1.6,.98,1.66,white,true);
    for(let n=0;n<16;n++)box(origin+s,1+n*.133,z+v,1.5,.13,.45,v===0?brass:0x896149,false,0,0,0,n*.26+v);
   }
  }else if(/Gym|Training|Treadmills|Free weights|Studio/.test(name)){
   for(let j=-1;j<=1;j++){
    const v=j*2.36;
    B(.35,.17,v,3,.22,1.56,ink,true);B(1.74,.3,v,.12,1.23,1.4,accent);
    B(1.6,1.47,v,.4,.34,1.24,0x303c48);
    if(name!=='Treadmills'){B(-.46,1.19,v,.1,.1,2,ink);for(const t of [-1,1])O(-.46,1.19,v+t*.75,.35,.35,.1,hue)}
   }
  }else if(/Engine bay|Showroom|Service bay|Detailing|Workshop/.test(name)){
   const fire=kind==='Firehouse',c=fire?0xd63022:[0xbc2727,0x375d9d,0xf4bd32][i%3];
   B(.5,.38,0,5.5,fire?1.85:.71,2.52,c,true);B(.29,1,0,3.44,fire?1.3:.86,2.28,0x344b5c);B(.29,fire?2.28:1.86,0,3.59,.13,2.37,c);
   for(const q of [-1,1])for(const t of [-1,1]){O(.45+q*1.82,.5,t*1.22,.54,.54,.23,ink);O(.45+q*1.82,.5,t*1.42,.26,.26,.075,0xb2bcc5)}
   for(const t of [-1,1])B(-2.26,.72,t*.76,.08,.21,.55,light,false,1);
   if(!fire&&name==='Service bay')for(const v of [-1.75,1.75]){
    B(.5,0,v,.27,3.65,.27,0x18558a,true);B(.5,3.52,v,.68,.19,.3,0xe9bb44);
   }
   if(fire)for(let j=-6;j<=6;j++)B(.55+j*.36,2.59,0,.1,.1,1.28,white);
   shelf(origin,0,z+3.92,8,.77);
  }else if(/Gate|Track|Waiting room|Baggage/.test(name)){
   if(name==='Baggage claim'){
    B(0,0,0,8,.52,4,ink,true);B(0,.52,0,6,.23,2,0xc7c7c9);
    for(let j=0;j<6;j++)B(-3+j,.54,j%2?1.55:-1.55,.78,.57,.64,j%2?0xb05532:accent);
   }else{
    for(let j=-2;j<=2;j++)for(const q of [-1,1])chair(origin+j*1.1,0,z+q*2.1,accent,q);
    label(name.toUpperCase(),half-.31,3.43,0,6);
    if(name.startsWith('Track')){
     B(half-1.87,0,0,3,3.2,U-.29,0xbcbec1,true);
     for(let j=-2;j<=2;j++)B(half-3.39,1.43,j*1.74,.08,1.23,1.35,ink);
     B(half-3.4,.97,0,.1,.26,U-.35,0x3579b6);
    }
   }
  }else if(/Dance floor|DJ booth/.test(name)){
   for(let j=-3;j<=3;j++)for(let n=-3;n<=3;n++)B(j,.04,n,.91,.03,.91,[0x8e489b,0x253dc4,0xc34883][(j+n+6)%3],false,1);
   for(const t of [-1,1]){B(4,0,2.9*t,1.5,2.6,1.3,ink,true);for(const h of [.67,1.92])O(3.2,h,t*2.9,.1,.51,.51,0x495161)}
   B(4,0,0,1.5,1.05,4,ink,true);label('LIVE',half-.32,3.3,0,4,'#9d2165');
  }else if(name==='Vault'||name==='ATMs'||name==='Lockers'||name==='Fitting rooms'){
   for(let j=-2;j<=2;j++){
    B(half-1.01,0,j*1.73,1.43,2.86,1.65,0x657486,true);
    B(half-1.78,1.22,j*1.73,.11,.8,.81,name==='ATMs'?0x5dbec1:ink);
   }
   if(name==='Vault'){O(1.5,1.86,0,.55,1.82,1.82,0x9daab6);O(.94,1.86,0,.15,.88,.88,ink);wall(origin+s*1.45,0,z,1.21,3.8,3.74)}
  }else if(/Study|office|Office|Workstations|lab|Dispatch|Conference|Interviews|Boardroom|Meeting|Consultation|Styling/.test(name)){
   for(const q of [-1,1]){
    B(0,.8,q*2.14,5.56,.19,1.21,wood,true);
    for(let j=-1;j<=1;j++){
     const u=j*1.86;
     B(u,0,q*2.14,.16,.84,.36,ink);chair(origin+s*u,0,z+q*3.36,accent,q);
     B(u,1,q*2.14,.11,.47,.1,ink);B(u,1.4,q*2.14,1.24,.75,.09,ink);B(u,1.44,q*2.14-.055,1.16,.65,.03,0x4398bd);
    }
   }
  }else if(/bar|Bar|Pastries|Tellers|desk|Reception|Ticket|Check|Checkout|Deli|Concessions|Desserts|Box office/.test(name)){
   B(1.1,0,0,1.49,1.04,U-2,wood,true);B(1.1,1.04,0,1.62,.14,U-1.81,white);
   for(let n=-2;n<=2;n++){B(1.04,1.19,n*1.09,.39,.42,.57,n%2?ink:accent);if(/bar|Bar/.test(name))drum(origin-s*.5,0,z+n*1.12,.32,.78,accent,true)}
   label(name.toUpperCase(),half-.33,2.74,0,5.5);
   if(!home)guest(origin+s*2.33,0,z,0,s*PI/2);
  }else{
   for(const t of [-1,1])shelf(origin,0,z+t*(U*.31),half*1.48,1.14,9,/Library|Books|Records/.test(name)?5:3);
   if(/Showcases|Collection|Watches|Display/.test(name))B(0,0,0,1.3,1.55,2.91,0x72cced,true,2);
   label(name.toUpperCase(),half-.33,2.89,0,5.55);
  }
 }
 for(let j=0;j<N;j++)for(const s of [-1,1]){
  const n=j*2+(s===1?1:0);wing(plan[n],s,D-4-U*(j+.5),n);
 }
 return {depth:D,store:robbery?heistFloor(k,place,D):null,height:(x,z)=>Math.abs(x)<W-.54&&Math.abs(z)<D-.57?0:null};
}
