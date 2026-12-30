'use strict';
// Arrival pins are curated per mode: x, z, heading, camera pitch, flight height, orbit, zoom.
function regionalArrival(name,area,x,z,roadZ,airX=x,airZ=roadZ+230,airYaw=0,height=230){
 const yaw=roadZ<z?PI:0;
 return {name,area,x,z,fresh:true,views:[
  [x,roadZ+(roadZ<z?13:-13),yaw,-.22],
  [x,roadZ+(roadZ<z?3.5:-3.5),yaw,-.16],
  [airX,airZ,airYaw,.12,height]
 ]};
}
const hudsonTunnels=[
 {name:'Lincoln Tunnel',z:-612,west:-1848,east:-924},
 {name:'Holland Tunnel',z:408,west:-1848,east:-770}
];
function neighborhoodLabel(kind){
 return ({shops:'Downtown',city:'Downtown',hub:'Town center',fieldPark:'Sports fields',campusHall:'Campus',mallHall:'Shopping center',garden:'Gardens',woods:'Trails',skyline:'Skyline',home:'Neighborhood',meadow:'Park',manor:'Historic home',marsh:'Wetlands'})[kind]||kind[0].toUpperCase()+kind.slice(1);
}
const destinations=[
 ...metroRoads.map(expressPlace),
 ...northernTowns.filter(a=>a.kind!=='field').map(a=>({...a,category:a.region||'north',area:(a.area||(a.region==='brooklyn'?'Brooklyn':a.region==='queens'?'Queens':a.i<-10?'Bergen County':a.j>-66?'Bronx':a.i>24?'Connecticut':'Westchester'))+' · '+neighborhoodLabel(a.kind),fresh:true,views:[[a.x+77,a.z+11,PI,-.2],[a.x+58,a.z+3.5,PI/2],[a.x+77,a.z+(a.kind==='skyline'?410:180),0,a.kind==='skyline'?.19:.48,a.i<-10?282:a.kind==='skyline'?235:190]]})),
 papiPlace(false),
 ...leisurePlaces(),
 ...hideouts.map(({x,z,area})=>({name:area+' Safe Alley',area:'Police hideout · Enter under the green sign',x,z,fresh:true,views:[[x,z+36,0],[x,z+36,0],[x,z+109,0,.43,62]]})),
 ...[['Bronx Zoo',-5100],['New York Botanical Garden',-5406]].map(([name,z])=>({name,area:'The Bronx',x:1232,z,fresh:true,views:[[1232,z+81,0,-.03],[1232,z+105.5,0],[1232,z+199,0,.57,145]]})),
 regionalArrival('South Bronx Waterfront','Mott Haven · River towers',847,-4539,-4488),
 regionalArrival('Grand Concourse','The Bronx · Art Deco',385,-4947,-4896),
 regionalArrival('Arthur Avenue','Belmont · Little Italy',847,-5355,-5406),
 regionalArrival('Fordham Road','The Bronx · Shopping district',385,-5355,-5406),
 regionalArrival('East Freight Yards','The Bronx · Industrial district',1617,-4641,-4590),
 {...riversidePlace(false),category:'houses'},
 ...ferryStops.filter(s=>s.hudson).map(s=>({name:s.name+' Ferry Terminal',area:s.area+' · Ferry to '+ferryStops[s.i^1].name,x:s.x,z:s.z,fresh:true,views:[
  [s.x-10*s.dir,s.z,s.yaw],[s.shore+3.5*s.dir,s.z+32,0],[s.x+130*s.dir,s.z+80,-s.dir*1.02,.34,63]]})),
 ...ferryStops.slice(0,2).map(s=>({name:s.name+' Ferry Terminal',area:s.area+' · Staten Island Ferry',x:s.x,z:s.z,fresh:true,views:[
  [s.x,s.z-10*s.dir,s.yaw],[s.x,s.shore-3*s.dir,PI/2],[s.x+65,s.shore+135*s.dir,s.i? -2.64:-.5,.31,50]]})),
 {name:'St. George',area:'Downtown Staten Island',x:231,z:5202,fresh:true,views:[[231,5189,PI/2,-.06],[231,5205.5,PI/2],[105,5360,.62,.33,91]]},
 {name:'Staten Island Homes',category:'houses',area:'North Shore',x:-1925,z:5712,fresh:true,views:[[-1925,5725,PI,-.1],[-1925,5715.5,PI/2],[-1925,5830,0,.37,71]]},
 {name:'Bayonne Bridge',area:'Bayonne to Staten Island',x:-2464,z:5100,fresh:true,views:[[-2471,4700,PI,-.06],[-2467,4660,PI],[-2640,4920,2.36,.13,116]]},
 {name:'Verrazzano-Narrows Bridge',area:'Staten Island to Brooklyn',x:1540,z:4182,fresh:true,views:[[934,4189,PI/2,-.08],[889,4185,PI/2],[1210,4430,.95,.17,165]]},
 {name:'Downtown Bayonne',area:'Broadway · New Jersey',x:-2464,z:4131,fresh:true,views:[
  [-2477,4131,-PI/2,-.11],[-2467.5,4062,PI],[ -2320,4355,-.58,.39,127]]},
 {name:'Bayonne Homes',category:'houses',area:'Avenue C · New Jersey',x:-2695,z:4386,fresh:true,views:[
  [-2695,4399,PI,-.12],[-2695,4389.5,PI/2],[-2695,4510,0,.42,72]]},
 ...[['Flatbush',3773,2856],['Bushwick',3773,816],['Park Slope',2695,3264],['Englewood',-2849,-3672]].map(([name,x,z])=>({
  name:'Downtown '+name,area:name==='Englewood'?'Palisade Avenue · Garden plaza':'Cafés, restaurants & shops',x,z,fresh:true,
  views:[[x,z-12.5,PI,-.07],[x,z+3.5,PI/2,-.09],[x-115,z+98,.85,.28,name==='Englewood'?150:61]]
 })),
 regionalArrival('Jewish Community Center','Crown Heights · Judaica & kosher shops',3733,1785,1734,3733,1640,PI,63),
 regionalArrival('Forest Hill','North Newark',-4697,-561,-612,-4697,-433,0,75),
 regionalArrival('Vailsburg','West Newark',-5467,561,510,-5467,689,0,75),
 regionalArrival('Weequahic','South Newark',-4697,1581,1530,-4697,1709,0,75),
 {name:'Pier A Park',area:'Hoboken waterfront',x:-1716,z:153,fresh:true,views:[[-1800,153,PI/2],[-1848,153,PI/2],[-1540,275,-.96,.31,98]]},
 regionalArrival('Hoboken Terminal','Clock tower',-1883,232,204,-1770,120,-2.35,85),
 ...[['Ferris Wheel',2541],['Roller Coaster',2695]].map(([name,x])=>({name,area:'Coney Island · Walk to ride',x,z:4539,fresh:true,views:[[x,4571,0,-.22],[x,4586,PI/2],[x,4650,0,.28,67]]})),
 {name:'Hoboken',area:'Washington Street · Pizza & coffee',x:-2094,z:-102,fresh:true,views:[
  [-2094,-114,Math.PI,-.09],[-2094,-105.5,Math.PI/2,-.09],[-1940,35,-.84,.36,91]
 ]},
 regionalArrival('Prudential Tower','655 Broad Street · Newark',-4389,255,306,-4295,367,.70,109),
 regionalArrival('Halo Tower 1','289 Washington Street · Newark',-4697,765,816,-4602,887,.66,171),
 {name:'Route 4 · Newark',area:'East to I-95 and Holland Tunnel',x:-4466,z:408,fresh:true,views:[[-4466,413,PI/2],[-4464,411,PI/2],[-4600,530,.85,.35,119]]},
 {name:'Route 4 · Bayonne',area:'South via Jersey City',x:-2618,z:408,fresh:true,views:[[-2623,437,PI],[-2621,437,PI],[-2700,241,2.68,.4,105]]},
 {name:'Jersey City exit',area:'Route 4 · Hudson waterfront',x:-2618,z:1020,fresh:true,views:[[-2596,1025,PI/2],[-2596,1023,PI/2],[-2760,1080,1.15,.42,125]]},
 {name:'Newark · I-95 North',area:'To Fort Lee and the GWB',x:-3234,z:318,fresh:true,views:[[-3230,306,0],[-3231,306,0],[-3234,535,0,.58,136]]},
 ...airports.flatMap(a=>planeTypes.map(({name:label,fighter},jetSize)=>({name:jetSize?a.code+' · '+label:a.name,area:jetSize?a.name+' · '+(fighter?'Fighter jet':jetSize===2?'Four engines':'Twin jet'):a.code+' · Twin prop',x:a.x,z:a.z,airport:{...a,jetSize},fresh:true}))),
 ...[['Coney Island',2541,4539,'Boardwalk'],['Park Slope',2695,3111,'Brownstone streets'],['Flatbush',3619,3009,'Porches & narrow row houses'],['Crown Heights',3773,1683,'Shuls & kosher restaurants'],['Bushwick',3619,765,'Porches & narrow row houses'],['Bensonhurst',2849,3927,'Brooklyn'],['Astoria',2387,-3213,'Tavernas & cafés'],['Downtown Newark',-4543,459,'New Jersey']].map(([name,x,z,area])=>regionalArrival(name,area,x,z,z-51,x,z+125,0,104)),
 {name:'Hudson Stunt Jump',area:'Edgewater',x:-1904,z:-1534,fresh:true,views:[[-1928,-1534,PI/2],[-2010,-1534,PI/2],[-1980,-1470,.9,.25,38]]},
 regionalArrival('Hudson Yards','West Midtown',-693,-969,-1020),
 regionalArrival('Upper East Side','East of Central Park',385,-2601,-2652),
 {name:'I-95',area:'Fort Lee',x:-3160,z:-3162,fresh:true,views:[[-3158,-3158,PI/2],[-3158,-3159,PI/2],[-3070,-3030,-1,.3,149]]},
 ...hudsonTunnels.map(t=>({name:t.name,area:'New Jersey – Manhattan',x:t.west,z:t.z,fresh:true,views:[[t.west-14,t.z+5,PI/2],[t.west-24,t.z+3,PI/2],[t.west-95,t.z+60,1,.22,42]]})),
 {name:'Palisades Dock',area:'Englewood Cliffs',x:-1774,z:-3672,fresh:true,views:[[-1774,-3672,-PI/2],[-1851,-3675,PI/2],[-1660,-3590,-1,.24,95]]},
 {name:'254 The Promenade',category:'houses',area:'Edgewater, New Jersey',x:-1740,z:-1887,fresh:true,views:[
  [-1827,-1887,-PI/2,-.10],[-1849,-1887,-PI/2,-.12],[-1620,-1795,.88,.28,56]
 ]},
 {name:'Times Square',area:'Theater District',x:-154,z:-1481,fresh:true,views:[
  [-166.7,-1363,.12,-.37],[-150.6,-1365,0,-.35],[-154,-1343,.13,.006,32,-.13,.93]]},
 {name:'DUMBO',area:'Brooklyn waterfront',x:1755,z:1170,fresh:true,views:[
  [1783,1182,-1.54,-.21],[1842.5,1220.4,-PI/2,-.14],[1812,1194,-1.62,.081,28,.065,.88]]},
 {name:'Chinatown',area:'Lanterns and storefronts',x:154,z:976,fresh:true,views:[
  [166.7,1093,-.19,-.17],[157.3,1093,0,-.16],[154,1118,.22,.115,21,-.22,.91]]},
 {name:'Flatiron Building',area:'Madison Square Park',x:77,z:-561,fresh:true,views:[
  [63,-668,PI-.135,-.477],[35,-615.5,PI/2,-.39,0,.73],[38,-688,PI-.25,-.095,49,-.22,.93]]},
 {name:'Grand Central Terminal',area:'Midtown East',x:231,z:-1377,fresh:true,views:[
  [217,-1314.4,.326,-.44],[201,-1322.5,PI/2,-.38,0,-.77],[167,-1322,.85,.075,37,.17,.8]]},
 {name:'Washington Square Arch',area:'Greenwich Village',x:-77,z:21.5,fresh:true,views:[
  [-77,-10.88,PI,-.34],[-108,3.5,PI/2,-.22,0,.51],[-38,77,-.49,.14,25,-.19,.8]]},
 ...[['Great Lawn',0,-3062],['The Ramble',-52,-2874],['Loeb Boathouse',144,-2730],['Conservatory Garden',153,-3320],['Central Park Bike Loop',-248,-3150]].map(([name,x,z])=>({
  name,area:'Central Park',x,z,fresh:true,views:[[x,z,0,-.07],[x,z,0],[x,z+140,0,.51,105]]
 })),
 {name:'Bow Bridge',area:'Central Park',x:0,z:lakeZ,fresh:true,views:[
  [-45,lakeZ,PI/2,-.17],[-304.5,-2598,0,-.13],[-48,lakeZ+99,.12,.32,42,.29,.91]]},
 {name:'Brooklyn Bridge',area:'East River',x:1060,z:1224,views:[
  [1104,1213.2,-PI/2,-.24],[1160,1220.5,-PI/2,0],[1257,1630,-.33,.03,133,-.39]]},
 {name:'Empire State Building',area:'Midtown',x:-77,z:-969,views:[
  [-13.1,-1013,-.97,-.57],[-3.5,-1045,PI,-.46,0,.54],[-10,-561,-.1,-.115,307,-.24]]},
 {name:'One World Trade Center',area:'Financial District',x:-231,z:1479,views:[
  [-170,1542,-.86,-.54],[-157.5,1572,0,-.45,0,-.48],[320,1786,-.45,-.113,300,-.49]]},
 {name:'Statue of Liberty',area:'New York Harbor',x:-880,z:2870,views:[
  [-831,2919,-PI/4,-.7],[-73,2138.5,-PI/2,-.04],[-738,3020,-.48,.031,102,-.07]]},
 {name:'Chrysler Building',area:'Midtown East',x:385,z:-1377,views:[
  [442,-1323,-.84,-.57],[465.5,-1294,0,-.33,0,-.57],[735,-1187,-.56,-.12,212,-.38]]},
 regionalArrival('Jersey City','Exchange Place waterfront',-2079,1173,1224,-1595,1350,-1.23,240),
 regionalArrival('Long Island City','Court Square and Queens Plaza',2079,-1581,-1530,1620,-1375,1.15,225),
 regionalArrival('Downtown Brooklyn','Brooklyn Tower and City Point',2233,1683,1734,1680,1930,1.16,255),
 regionalArrival('Edgewater','Hudson waterfront',-1925,-1785,-1734,-1510,-1680,-1.31,119),
 regionalArrival('Fort Lee','The Modern towers',-2079,-2907,-2856,-1530,-2730,-1.29,185),
 regionalArrival('Englewood','Downtown and Palisade Avenue',-2930,-3723,-3672,-2660,-3440,-.65,104),
 regionalArrival('270 Park Avenue','Midtown East · JPMorgan Chase',245,-1683,-1632,450,-1450,-.72,311),
 regionalArrival('Bank of America Tower','One Bryant Park',57,-1479,-1428,150,-1240,-.37,219),
 regionalArrival('Bryant Park','Midtown · 42nd Street',77,-1377,-1326),
 ...midtownPlaces,
 regionalArrival('432 Park Avenue','Midtown · Park Avenue',385,-2091,-2040,383,-2520,PI,302),
 ...venues.map(([name,area,i,j])=>regionalArrival(name,area,i*154+154,j*102+102,(j+2)*102,i*154+154,(j+2)*102+150,0,150)),
 regionalArrival('Downtown Flushing','Main Street shops',5313,-2805,-2754),
 regionalArrival('World’s Fair Grounds','Unisphere · Flushing Meadows',4543,-2295,-2244),
 regionalArrival('US Open Tennis Grounds','Arthur Ashe Stadium and outer courts',4543,-2397,-2448,4543,-2550,Math.PI,115),
 regionalArrival('Roosevelt Island','East River promenade',1155,-1887,-1836,1155,-1700,0,115),
 ...[['Queensboro Bridge','East River',1155,-2040],['George Washington Bridge','Hudson River',-1232,-3060]].map(([name,area,x,z])=>({name,area,x,z,fresh:true,views:[[x,z+10.7,Math.PI/2],[x,z+3.5,Math.PI/2],[x-160,z+215,.62,.1,132]]})),
 {name:'1066 Palisade Ave',category:'houses',area:'Fort Lee, New Jersey',x:-2541,z:-2907,fresh:true,views:[
  [-2537,-2868,-.12,-.12],[-2541,-2859.5,0,-.10],[-2514,-2948,-2.59,.68,35,0,1]
 ]},
 {name:'288 Oakwood Rd',category:'houses',area:'Englewood, New Jersey',...oakwoodLot,fresh:true,views:[
  [oakwoodLot.x,-3863,PI,-.16],
  [oakwoodLot.x,-3872.5,PI,-.13],
  [oakwoodLot.x+2.3,oakwoodLot.z-18,-3.01,.82,25,0,.91]
 ]}
];
// Keep the original custom arrival views for the existing river towns.
for(const name of bergenCore){
 const d=destinations.find(a=>a.name===name);
 destinations.push({...d,category:'bergen',area:'Bergen County · '+d.area})
}
const placeCategories=[
 ['queens','Queens neighborhoods','pin'],['brooklyn','Brooklyn neighborhoods','pin'],['bergen','Bergen County towns','pin'],['sights','Parks & landmarks','pin'],['express','Regional highways','car'],
 ['landmarks','Landmarks','pin'],['north','Northern region','pin'],['rail','Rail stations','pin'],['malls','Shopping malls','pin'],
 ['banks','Banks','pin'],['jewelers','Jewelry stores','pin'],['pawn','Pawn shops','pin'],['stores','Walk-in stores','pin'],['arms','Gun shops','pin'],['indoors','Interiors','pin'],['houses','Personal Houses','pin'],
 ['cars','Car Stores','car'],['bars','Bars','pin'],['helicopters','Helicopter Shops','helicopter']
];
let placeCategory='landmarks';
function showPlaces(content,atlas,p,actions,close,drawArrow,city){
 content.innerHTML=`<div class="trip placeTrip"><div class="travelmode">${(p.lifeMode?[]:['Walk','Drive','Fly']).map((name,i)=>'<button data-travel="'+i+'"><svg><use href="#'+['walk','car','helicopter'][i]+'"/></svg>'+name+'</button>').join('')}</div>
 <select class="placeCategory" aria-label="Place category">${placeCategories.map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('')}</select>
 <div class="choice"><button data-pane="places" aria-pressed="true">Places</button><button data-pane="map" aria-pressed="false">Map</button></div></div>
 <div class="explore" data-visible="places"><div class="mapHolder"><canvas aria-label="Choose a point on the map" id="fullmap"></canvas><div id="mapHint">Drag to pan · Select to travel</div>
 <div class="mapTools">
  <button aria-label="Zoom in" title="Zoom in" data-map="in">+</button>
  <button aria-label="Zoom out" title="Zoom out" data-map="out">−</button>
  <button aria-label="Show my location" title="Show my location" data-map="locate"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/><circle cx="12" cy="12" r="1.8"/></svg></button>
  <button aria-label="Show entire map" title="Show entire map" data-map="fit"><svg viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg></button>
 </div></div>
 <div class="catalog">${destinations.map(d=>{
  const [, ,icon]=placeCategories.find(([id])=>id===(d.category||'landmarks'));
  return '<button class="destination"><span class="markerIcon"><svg><use href="#'+icon+'"/></svg></span><span class="twoLine"><b>'+d.name+'</b><small>'+(p.lifeMode&&d.airport?d.airport.code+' · Set GPS for aircraft pickup':d.area+(d.stock?' · '+d.stock.summary:''))+'</small></span></button>';
 }).join('')}</div></div>`;
 const catalog=content.querySelector('.catalog'),category=content.querySelector('.placeCategory');
 const switcher=worldSwitch(),query=document.createElement('input');
 query.type='search';query.className='metroSearch';query.placeholder='Search all places, stations and routes';query.setAttribute('aria-label',query.placeholder);
 const empty=document.createElement('small');empty.textContent='No matching places.';empty.hidden=true;
 catalog.prepend(query,switcher,empty);
 query.oninput=()=>setCategory(category.value);
 query.onkeydown=e=>{if(e.key==='Enter'&&visible.length)list[visible[0]].click()};
 let selected=p.mode,focus=-1,visible=[];
 function setCategory(id){
  placeCategory=category.value=id;
  const words=query.value.toLowerCase().trim().split(/\s+/);
  switcher.hidden=!!words[0];
  visible=[];
  list.forEach((button,i)=>{
   const d=destinations[i];
   const duplicateFlight=p.lifeMode&&d.airport?.jetSize;
   button.hidden=duplicateFlight|| (words[0]?!words.every(w=>(d.name+' '+d.area).toLowerCase().includes(w)):(d.category||'landmarks')!==id);
   if(!button.hidden)visible.push(i);
  });
  empty.hidden=visible.length>0;focus=-1;list.forEach(button=>button.classList.remove('here'));
  catalog.scrollTop=0;
  paint();
 }
 const canvas=$('fullmap'),g=canvas.getContext('2d'),modes=content.querySelectorAll('[data-travel]'),tabs=content.querySelectorAll('[data-pane]'),list=content.querySelectorAll('.destination'),container=content.querySelector('.explore');
 function setMode(n){
  selected=n;modes.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===n)));
  const area=list[destinations.findIndex(d=>d.name==='Statue of Liberty')].querySelector('small');area.textContent=n===1?'View from Battery Park':'New York Harbor';
 }
 if(p.lifeMode){
  gpsControls(content,p,actions,close);
  $('mapHint').textContent='Drag to pan · Tap to set GPS';
  canvas.setAttribute('aria-label','Choose a destination for directions');
 }else{modes.forEach((button,i)=>button.onclick=()=>setMode(i));setMode(p.mode)}
 tabs.forEach(button=>button.onclick=()=>{tabs.forEach(b=>b.setAttribute('aria-pressed',String(button===b)));container.dataset.visible=button.dataset.pane;paint()});
 let k=1,ox=0,oz=0,zoom=1,cx=2000,cz=-2650;
 const controls=content.querySelector('.mapTools');
 const primary=['MANHATTAN','BROOKLYN','QUEENS','THE BRONX','STATEN ISLAND','BERGEN','WESTCHESTER','NEWARK'];
 const water=[[-1300,-2900,'Hudson River',-1.51],[965,-1000,'East River',-1.47],[830,3250,'Upper Bay',0],[7100,3950,'Jamaica Bay',0],[7250,-5050,'Long Island Sound',-.11],[5900,5800,'Atlantic Ocean',0]];
 const local=[[-160,-1170,'Midtown'],[-575,-530,'Chelsea'],[-300,230,'SoHo'],[-55,1280,'Financial District'],[-516,-2862,'Upper West Side'],[485,-2620,'Upper East Side'],[0,-2540,'Central Park'],[1010,-2400,'Roosevelt Island']];
 const boroughs=new Set(primary);
 const namedDistricts=northernTowns.filter(t=>!['hospital','mall','field'].includes(t.kind)&&t.region!=='sights');
 const neighborhoodLabels=[...local,...namedDistricts.map(t=>[t.x,t.z,t.name])];
 const labelStreets=city.streetLabels.filter(s=>s.mapStreet);
 // Keep local street and footprint overlays sharp at levels beyond the atlas texture.
 const parcels=new Map();
 for(const b of city.colliders){
  if(b.w<2||b.d<2)continue;
  const key=Math.floor(b.x/384)*1024+Math.floor(b.z/384);
  if(!parcels.has(key))parcels.set(key,[]);
  parcels.get(key).push(b);
 }
 const regionalWays=metroRoads.map(({h,line,exits})=>exits.map(v=>({x:(h?v:line)*DX,z:(h?line:v)*DZ})));
 function localDetail(w,h){
  if(k<.28)return;
  g.save();g.translate(ox,oz);g.scale(k,k);
  const x0=-ox/k-100,x1=(w-ox)/k+100,z0=-oz/k-100,z1=(h-oz)/k+100;
  g.globalAlpha=Math.min(.9,(k-.28)*2);
  g.lineWidth=1.5/k;g.strokeStyle='#526776';
  for(let i=Math.floor(x0/384);i<=Math.floor(x1/384);i++)for(let j=Math.floor(z0/384);j<=Math.floor(z1/384);j++){
   for(const b of parcels.get(i*1024+j)||[]){
    if(b.x<x0||b.x>x1||b.z<z0||b.z>z1)continue;
    const x=b.x-b.w,z=b.z-b.d;
    const t=b.h-upland(b.x,b.z);
    g.fillStyle=t>115?'#192f42':t>62?'#25394a':b.residence?'#35494d':'#344655';
    g.fillRect(x,z,2*b.w,2*b.d);g.strokeRect(x,z,2*b.w,2*b.d);
    if(t>28&&b.w>8&&b.d>7){
     g.fillStyle='#59707d6e';g.fillRect(x+2,z+2,2*b.w-4,1.6);g.fillRect(x+2,z+2,1.6,2*b.d-4);
    }
   }
  }
  g.beginPath();
  for(const s of city.streets){
   if(s.x2<x0||s.x1>x1||s.z2<z0||s.z1>z1)continue;
   g.moveTo(s.x1,s.z1);g.lineTo(s.x2,s.z2);
  }
  g.strokeStyle='#deedf238';g.lineWidth=1.4/k;g.stroke();g.restore();
 }
 const pins=[];
 function center(x,z,factor){
  zoom=clamp(factor,1,40);cx=zoom===1?2000:clamp(x,-7000,11000);cz=zoom===1?-2650:clamp(z,-12000,6700);paint();
 }
 function zoomBy(mult,x=cx,z=cz){
  const factor=clamp(zoom*mult,1,40),ratio=zoom/factor;
  center(x+(cx-x)*ratio,z+(cz-z)*ratio,factor);
 }
 controls.querySelector('[data-map=in]').onclick=()=>zoomBy(1.8);
 controls.querySelector('[data-map=out]').onclick=()=>zoomBy(1/1.8);
 controls.querySelector('[data-map=fit]').onclick=()=>center(2000,-2650,1);
 controls.querySelector('[data-map=locate]').onclick=()=>center(p.x,p.z,Math.max(zoom,8));

 const region=[[7870,-1230,'QUEENS'],[8490,2750,'JFK'],[7460,4730,'ROCKAWAYS'],[5090,2310,'EAST BROOKLYN'],[-3900,-6100,'BERGEN'],[1050,-8400,'WESTCHESTER'],[4350,-9900,'GREENWICH'],[560,-5150,"THE BRONX"],[-750,5712,"STATEN ISLAND"],[-2464,4080,"BAYONNE"],[-2156,-155,"HOBOKEN"],[-4510,120,"NEWARK"],[2700,4280,"CONEY ISLAND"],[2500,-3250,"ASTORIA"],[-100,-3750,'HARLEM'],[2200,-1960,'LONG ISLAND CITY'],[-2760,-4060,'ENGLEWOOD'],[-2550,-3180,'FORT LEE'],[-2540,-2220,'EDGEWATER'],[-2350,-240,'JERSEY CITY'],[2140,1820,'BROOKLYN'],[-85,-105,'MANHATTAN'],[890,2460,'NEW YORK HARBOR']];
 region.sort((a,b)=>Number(boroughs.has(b[2]))-Number(boroughs.has(a[2])));
 function paint(){
  if(!canvas.clientWidth||!canvas.clientHeight)return;
  const w=canvas.clientWidth*2,h=canvas.clientHeight*2;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const mapHeight=Math.max(120,h-32*h/canvas.getBoundingClientRect().height);
  k=zoom*Math.min(w/18000,mapHeight/18700);ox=w/2-cx*k;oz=mapHeight/2-cz*k;
  controls.querySelector('[data-map=in]').disabled=zoom>=40;
  controls.querySelector('[data-map=out]').disabled=zoom<=1;
  g.fillStyle='#103146';g.fillRect(0,0,w,h);g.imageSmoothingQuality=zoom<3?'high':'medium';
  g.drawImage(atlas,ox-7000*k,oz-12000*k,18000*k,18700*k);
  g.fillStyle='#06172424';g.fillRect(0,0,w,h);g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';
  localDetail(w,h);
  if(k<.25){
   g.save();g.translate(ox,oz);g.scale(k,k);g.lineJoin='round';
   g.beginPath();
   for(const a of regionalWays){
    g.moveTo(a[0].x,a[0].z);
    for(const v of a)g.lineTo(v.x,v.z);
   }
   for(const {points} of city.rampPaths){
    g.moveTo(points[0].x,points[0].z);
    for(const v of points)g.lineTo(v.x,v.z);
   }
   for(const b of city.bridges){g.moveTo(b.x1,b.z);g.lineTo(b.x2,b.z)}
   g.strokeStyle='#dfb36fa6';g.lineWidth=1.9/k;g.stroke();g.beginPath();
   for(let i=0;i<ferryStops.length;i+=2){
    const a=ferryStops[i],b=ferryStops[i+1];g.moveTo(a.x,a.z);g.lineTo(b.x,b.z);
   }
   g.setLineDash([5/k,6/k]);g.lineWidth=2.2/k;g.strokeStyle='#69cbda';g.stroke();g.restore();
  }
  // Trace the lines served by a station as the player browses the map.
  const selectedPlace=destinations[focus],railView=category.value==='rail'&&!query.value.trim();
  const matches=new Set();
  if(selectedPlace?.lines){
   for(const {l} of selectedPlace.lines)matches.add(l);
  }else if(railView)for(const l of railLines)matches.add(l);
  else if(query.value.trim())for(const i of visible){
   for(const {l} of destinations[i].lines||[])if(l.name.toLowerCase().includes(query.value.trim().toLowerCase()))matches.add(l);
  }
  function trace(points,color,width){
   g.beginPath();for(const {x,z} of points)g.lineTo(ox+x*k,oz+z*k);
   g.strokeStyle='#0a1d30';g.lineWidth=width+3;g.stroke();
   g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  for(const line of matches)trace(line.stops,'#'+line.color.toString(16).padStart(6,'0'),line.name==='AirTrain JFK'?6:4);
  const highways=category.value==='express'&&!query.value.trim();
  if(highways||selectedPlace?.category==='express'){
   for(const {h,line,exits,name} of metroRoads){
    if(selectedPlace&&name!==selectedPlace.name)continue;
    trace(exits.map(v=>({x:(h?v:line)*154,z:(h?line:v)*102})),'#ffc65a',focus>=0?6:3);
   }
  }
  // Reserve space around symbols before fitting text. Test labels in
  // order of importance and avoid the controls, player and previous labels.
  const blocks=[[w-115,0,w,346],[0,h-152,182,h]];
  const px=ox+p.x*k,pz=oz+p.z*k;
  blocks.push([px-19,pz-21,px+19,pz+21]);
  const used=new Set();
  function label(x,z,name,font,color,angle=0,offsets=[0]){
   if(!name||used.has(name)||x<0||x>w||z<0||z>h)return;
   g.font=font;
   const size=g.measureText(name).width/2+9;
   const u=Math.abs(Math.cos(angle)),v=Math.abs(Math.sin(angle));
   const dx=u*size+v*15,dz=v*size+u*15;
   for(const offset of offsets){
    const y=z+offset;
    if(x-dx<0||x+dx>w||y-dz<4||y+dz>h-64)continue;
    if(blocks.some(([l,t,r,b])=>x+dx>l&&x-dx<r&&y+dz>t&&y-dz<b))continue;
    blocks.push([x-dx,y-dz,x+dx,y+dz]);used.add(name);
    g.save();g.translate(x,y);g.rotate(angle);g.strokeStyle='#0c2331ed';g.lineWidth=5;g.fillStyle=color;
    g.strokeText(name,0,0);g.fillText(name,0,0);g.restore();return;
   }
  }
  pins.length=0;
  const filtered=query.value.trim()||railView||highways||['banks','jewelers','pawn','stores'].includes(category.value);
  const radius=railView?5.6:zoom>=3||filtered?8:6;
  const overview=zoom<1.65&&!filtered&&category.value==='landmarks';
  if(overview){
   for(const [x,z,name] of region){
    if(boroughs.has(name))label(ox+x*k,oz+z*k,name,w<780?'bold 20px DM, Arial':'bold 23px DM, Arial','#f8f7ee',0,[0,-30,30,-48,48]);
   }
  }
  const labels=blocks.slice(3);
  for(const i of visible){
   let d=destinations[i],a=ox+d.x*k,b=oz+d.z*k;
   if(a<-20||b<-20||a>w+20||b>h+20)continue;
   if(!d.stock&&i!==focus&&labels.some(([l,t,r,bottom])=>a+radius>l&&a-radius<r&&b+radius>t&&b-radius<bottom))continue;
   if(i!==focus&&!filtered&&zoom<3&&pins.some(m=>(m.a-a)**2+(m.b-b)**2<19**2))continue;
   pins.push({i,a,b});blocks.push([a-radius,b-radius,a+radius,b+radius]);
  }
  for(let [x,z,name] of region){
   const main=boroughs.has(name);
   if(name==='NEW YORK HARBOR'||!main&&zoom<1.65||main&&zoom>9)continue;
   label(ox+x*k,oz+z*k,name,main?'bold 23px DM, Arial':'bold 20px DM, Arial',main?'#f4f4ea':'#d2e0e5',0,[0,-26,26,-51,51]);
  }
  if(zoom>=2.35){
   for(const [x,z,name] of neighborhoodLabels)label(ox+x*k,oz+z*k,name,'bold 22px DM, Arial','#d9e7e8',0,[0,-27,27]);
  }
  for(const [x,z,name,angle] of water){
   if(zoom<2&&angle)continue;
   label(ox+x*k,oz+z*k,name,'italic 21px DM, Arial','#82b9cc',angle);
  }
  if(zoom>=3)for(const {code,x,z} of airports)label(ox+x*k,oz+z*k,code,'bold 23px DM, Arial','#fff1c7',0,[0,-28,28]);
  if(k>.39){
   for(const {x,z,mapStreet:[ns,ew]} of labelStreets){
    const a=ox+x*k,b=oz+z*k;
    if(a<-120||b<-90||a>w+90||b>h+90)continue;
    const font='600 21px DM, Arial';
    label(a+77*k,b,ew,font,'#e2eae9');
    label(a,b+51*k,ns,font,'#e2eae9',-Math.PI/2);
   }
  }
  for(const {i,a,b} of pins){
   g.beginPath();g.arc(a,b,i===focus?14:radius,0,TAU);g.fillStyle=i===focus?'#fff6da':railView?'#f8fcff':heistTypes[destinations[i].kind]?.pin||'#ffbe45';g.strokeStyle='#10283c';g.lineWidth=railView?2.6:3.5;g.stroke();g.fill()
  }
  if(p.navigation)drawGPS(g,p.navigation,ox,oz,k);
  drawArrow(g,px,pz,p.yaw,1.5);
  if(h>=500){
   const scale=[5000,2000,1000,500,200,100,50,20,10].find(v=>v*k<=148)||10;
   g.save();g.translate(24,h-88);g.fillStyle='#e1edf2';g.strokeStyle='#0a2233';g.lineWidth=4;g.font='bold 19px DM, Arial';g.textAlign='left';
   const unit=scale>=1000?scale/1000+' km':scale+' m';
   g.strokeText(unit,0,-24);g.fillText(unit,0,-24);
   g.beginPath();g.moveTo(0,-7);g.lineTo(0,0);g.lineTo(scale*k,0);g.lineTo(scale*k,-7);
   g.lineWidth=6;g.stroke();g.strokeStyle='#e1edf2';g.lineWidth=2.5;g.stroke();g.restore();
  }
  if(focus>=0){
   let d=destinations[focus],a=ox+d.x*k,b=oz+d.z*k;
   if(a<0||a>w||b<0||b>h)return;
   g.fillStyle='#ffc35344';g.beginPath();g.arc(a,b,31,0,TAU);g.fill();
   g.font='bold 25px DM, Arial';let width=Math.min(w-12,g.measureText(d.name).width+34);
   a=clamp(a,width/2+6,w-width/2-6);b=b>94?b-49:b+49;
   g.fillStyle='#ffb72d';g.beginPath();g.roundRect(a-width/2,b-24,width,48,14);g.fill();g.fillStyle='#16232e';g.fillText(d.name,a,b,width-24);
  }
 }
 function highlight(i,fromList=false){
  if(focus===i)return;
  list[focus]?.classList.remove('here');focus=i;list[focus]?.classList.add('here');
  if(fromList&&i>=0&&zoom>1){
   const d=destinations[i],x=ox+d.x*k,z=oz+d.z*k;
   if(x<40||x>canvas.width-110||z<50||z>canvas.height-110){center(d.x,d.z,zoom);return}
  }
  paint();
 }
 function arrive(i,x,z){
  if(p.lifeMode){close();if(i>=0)actions.visit(destinations[i]);else actions.travel(x,z);return}
  if(p.mode!==selected)actions.mode(selected);
  if(i>=0)actions.visit(destinations[i]);else actions.travel(x,z);
  close();
 }
 list.forEach((b,i)=>{b.onclick=()=>arrive(i);b.onpointerenter=()=>highlight(i,true);b.onfocus=()=>highlight(i,true);b.onpointerleave=()=>highlight(-1)});
 function cursor(e){
  let rect=canvas.getBoundingClientRect(),x=((e.clientX-rect.left)*canvas.width/rect.width-ox)/k,z=((e.clientY-rect.top)*canvas.height/rect.height-oz)/k;
  let best=-1,dist=(e.pointerType==='touch'?32:21)/k;
  for(const {i} of pins){
   let d=destinations[i],r=Math.hypot(x-d.x,z-d.z);if(r<dist){dist=r;best=i}
  }return [best,x,z]
 }
 const touches=new Map();
 let moved=false,down;
 function gesture(){
  const [a,b=a]=touches.values();
  const clientX=(a.clientX+b.clientX)/2,clientY=(a.clientY+b.clientY)/2;
  const span=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  return {clientX,clientY,span};
 }
 canvas.onwheel=e=>{
  e.preventDefault();
  const [,x,z]=cursor(e);
  highlight(-1);zoomBy(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1)*.0026,-.7,.7)),x,z);
 };
 canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  touches.set(e.pointerId,e);
  moved=touches.size>1;down=e;
 };
 canvas.onpointermove=e=>{
  if(!touches.has(e.pointerId)){if(!touches.size&&e.pointerType!=='touch')highlight(cursor(e)[0]);return}
  if(!moved&&Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)<5)return;
  moved=true;canvas.style.cursor='grabbing';
  const prev=gesture(),[,x,z]=cursor(prev);touches.set(e.pointerId,e);
  const next=gesture();
  const factor=prev.span>1?clamp(zoom*next.span/prev.span,1,40):zoom;
  const ratio=zoom/factor;
  const rect=canvas.getBoundingClientRect();
  const dx=canvas.width/rect.width*(prev.clientX-next.clientX)/k,dz=canvas.height/rect.height*(prev.clientY-next.clientY)/k;
  highlight(-1);center(x+(cx-x+dx)*ratio,z+(cz-z+dz)*ratio,factor);
 };
 function release(e){
  if(!touches.delete(e.pointerId))return;
  if(!touches.size){
   canvas.style.cursor='';
   if(e.type==='pointerup'&&!moved){
    const [i,x,z]=cursor(e);
    if(i>=0||x>=-7000&&x<=11000&&z>=-12000&&z<=6700)arrive(i,x,z);
   }
  }
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release;
 canvas.onpointerleave=()=>{if(!touches.size)highlight(-1)};
 category.onchange=()=>{query.value='';setCategory(category.value)};setCategory(placeCategory);
 let resize=new ResizeObserver(paint);resize.observe(canvas);return ()=>resize.disconnect();
}
