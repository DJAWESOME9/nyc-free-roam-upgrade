'use strict';
// Site, vehicle and clothing belong to the employer, never the player's save.
const employers={
 'Taxi':['Hudson Cab Company','Yellow cab','TAXI',0xe7af27,0x253344,0x171d26,'cap'],
 'Pizza delivery':['Corner Slice Pizzeria','Pizza hatchback','PIZZA',0xc8342b,0x214739,0xfff2d7,'apron'],
 'Paramedic':['Hospital','EMS ambulance','EMS',0x174e74,0x112739,0xbef7db,'responder'],
 'Tow truck':['Harbor Towing','Wheel-lift truck','TOW',0xe86c18,0x273139,0xffec72,'work'],
 'Fire service':['Firehouse','Ladder engine','FIRE',0x292c35,0x232731,0xffeb46,'helmet'],
 'Police patrol':['Police','Patrol cruiser','POLICE',0x233c63,0x151e33,0xecd58d,'officer'],
 'Executive driver':['Park Avenue Car Service','Executive sedan','VIP',0x20212c,0x171822,0xeeeef7,'suit'],
 'Bus driver':['Crosstown Bus Depot','City bus','TRANSIT',0x82b8e9,0x172b4c,0x235ba9,'driver'],
 'Road race':['East River Racing Club','Track coupe','27',0xcf212c,0x242638,0xffffff,'racer'],
 'Mechanic':['Flatbush Motors','Service van','SERVICE',0x306597,0x244260,0xdce4e8,'coveralls'],
 'Courier':['City Parcel Depot','Parcel van','PARCEL',0x734128,0x412721,0xf7cd61,'pack'],
 'Photographer':['Metro Photo Studio','Press wagon','PRESS',0x907852,0x3a3a38,0xf2dca5,'camera'],
 'Rescue pilot':['Airport','Rescue helicopter','RESCUE',0xec5423,0xd84621,0xfaf7e0,'flight'],
 'Skyline tour':['Airport','Tour helicopter','TOURS',0x008880,0x17273c,0xaffff3,'headset'],
 'Airline pilot':['Airport','Passenger aircraft','PILOT',0xf6f6ec,0x151f38,0xffbf30,'captain'],
 'Train operator':['Rail','Passenger train','RAIL',0x243a5d,0x172639,0xf9a933,'rail']
};
function addWorkplaces(add,real){
 const sites=[
  ['Hudson Cab Company','Garage',-435,300,-300,5230],
  ['Corner Slice Pizzeria','Restaurant',2080,1450,710,4720],
  ['Harbor Towing','Garage',-2140,1210,120,7820],
  ['Park Avenue Car Service','Office',340,-1610,1150,3450],
  ['Crosstown Bus Depot','Garage',2320,-2210,255,3730],
  ['East River Racing Club','Garage',1990,910,1750,5320],
  ['City Parcel Depot','Office',385,920,-720,6300],
  ['Metro Photo Studio','Office',-234,200,660,6130]
 ];
 if(real)sites.push(['Engine 18','Firehouse',0,0,-240,5590],['Police Plaza','Police',0,0,1450,9060],['West Side Motors','Garage',0,0,-390,4830],['East River Heliport','Airport',0,0,1710,4230]);
 for(const [name,kind,x,z,X,Z] of sites)add(name,kind,real?X:x,real?Z:z);
}
// A staff entrance remains part of its host building and is culled with the door.
function staffEntrance(a,label){
 const g=a.sign,fire=a.kind==='Firehouse',garage=fire||a.kind==='Garage';
 const shade=fire?'#9c2127':a.kind==='Police'?'#1d4380':a.kind==='Hospital'?'#075573':'#65451d';
 const trim=fire?0xffeacf:0xffb533;
 function panel(x,y,z,w,h,d,color){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}));
  o.position.set(x,y,z);g.add(o);
 }
 cityLabel(g,'STAFF   /   '+label,0,4.78,.18,shade,5.1);
 for(const s of [-1,1])panel(s*1.32,1.5,.12,.14,2.97,.11,trim);
 panel(0,3.02,.47,3.04,.14,1.12,trim);
 const span=a.u?a.b.d:a.b.w;
 panel(0,2.13,-.08,Math.min(span*2,garage?14:6),4.26,.12,fire?0x6e3028:0x263e4b);
 if(garage&&span>=7){
  for(const s of [-1,1]){
   const x=s*4.37;
   panel(x,2.05,.09,4.89,4.1,.22,0x292d36);
   panel(x,2.01,.24,4.59,3.98,.14,fire?0xb52920:0x516575);
   for(let k=1;k<10;k++)panel(x,k*.4,.324,4.56,.028,.02,fire?0x82201c:0x283947);
   for(let k=-2;k<=2;k++)panel(x+k*.86,2.61,.334,.74,.32,.025,0x192634);
   if(fire)cityLabel(g,'ENGINE  18',x,3.44,.34,'#9c2127',3.85);
   panel(x,4.18,.26,4.89,.17,.46,trim);
  }
 }
}
function shiftLocations(doors,city){
 const map=new Map();
 for(const [name,[place]] of Object.entries(employers)){
  const key=city.real&&name==='Mechanic'?'West Side Motors':place;
  let list=key==='Rail'?city.real?[]:stations.map(a=>a.staff):doors.filter(a=>a.kind===key||a.name===key);
  if(key==='Rail'&&!city.real){
   for(const door of doors.filter(a=>a.kind==='Station')){
    const rail=stations.find(s=>s.name===door.name.replace(' Terminal',''));
    if(rail){door.lines=rail.lines;list.push(door)}
   }
  }
  if(key==='Airport'&&!city.real)list=list.filter(a=>airfield(a.x,a.z));
  for(const a of list){
   (a.shifts??=[]).push(name);
   if(a.sign&&a.shifts.length===1)staffEntrance(a,key==='Airport'?'FLIGHT CREW':name.toUpperCase());
  }
  map.set(name,list);
 }
 return map;
}
// Find a nearby curb with clearance for the full vehicle, including the rear overhang.
function shiftBay(site,city){
 const candidates=[];
 const points=[[0,0],[12,0],[-12,0],[0,12],[0,-12],[28,0],[-28,0],[0,28],[0,-28]];
 for(const [dx,dz] of points){
  const q=city.nearest(site.x+dx,site.z+dz,site.yaw||0);
  if(!q)continue;
  for(const offset of [0,7,-7,15,-15]){
   const yaw=q.yaw,s=Math.sin(yaw),c=Math.cos(yaw);
   const x=q.x+offset*s,z=q.z-offset*c,y=city.ground(x,z,upland(x,z));
   if(y<0||city.crossing(x,z,8)||city.highway(x,z)||Math.abs(y-upland(x,z))>1)continue;
   if([-2,0,2,4].some(k=>{
    const X=x-k*s,Z=z+k*c;
    return !city.onLand(X,Z)||city.obstacle(X,Z,1.65)>y+.3||Math.abs(city.ground(X,Z)-y)>1.7;
   }))continue;
   const d=Math.hypot(x-site.x,z-site.z);
   candidates.push({x,z,y,yaw,d:Math.abs(d-10)});
  }
 }
 return candidates.sort((a,b)=>a.d-b.d)[0];
}
