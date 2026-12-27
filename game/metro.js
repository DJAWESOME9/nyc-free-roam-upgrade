'use strict';
// Additional parcels share the regional grid. Leave water between the
// Rockaways and the mainland, with two narrow causeways into the peninsula.
const eastDistricts=[
 [37,-36,56,-16],[56,-33,66,-16],[21,-16,66,3],[28,3,66,16],
 [28,16,47,34],[47,16,66,31],[28,34,42,36],[27,36,40,44],
 [7,22,10,36],[10,36,14,40],[61,31,66,43],[44,34,45,43],
 [40,43,66,49],[35,46,40,49]
];
counties.push(...eastDistricts,[-43,-93,-36,-27],[-43,-27,-21,-9]);
function easternLot(i,j){return eastDistricts.some(([l,n,r,s])=>i>=l&&i<r&&j>=n&&j<s)}
const bergenCore=['Fort Lee','Englewood','Edgewater'];
const bergenAdd=[
 ['Allendale',-32,-72],['Bogota',-24,-33],['Carlstadt',-30,-19],['Cliffside Park',-22,-23],
 ['Dumont',-23,-53],['East Rutherford',-32,-15],['Elmwood Park',-39,-39],['Emerson',-27,-57],
 ['Fairview',-22,-19],['Franklin Lakes',-41,-70],['Garfield',-39,-33],['Glen Rock',-35,-54],
 ['Harrington Park',-20,-68],['Hasbrouck Heights',-30,-27],['Haworth',-22,-59],['Hillsdale',-28,-68],
 ['Ho-Ho-Kus',-32,-61],['Little Ferry',-25,-26],['Lodi',-35,-32],['Lyndhurst',-37,-14],
 ['Maywood',-30,-37],['Midland Park',-36,-60],['Montvale',-26,-82],['Moonachie',-26,-22],
 ['New Milford',-26,-49],['North Arlington',-39,-11],['Northvale',-17,-76],['Norwood',-17,-71],
 ['Oakland',-41,-77],['Old Tappan',-21,-75],['Oradell',-27,-53],['Park Ridge',-27,-77],
 ['Ramsey',-35,-77],['Ridgefield',-22,-27],['Ridgefield Park',-25,-30],['River Edge',-27,-44],
 ['River Vale',-24,-70],['Rochelle Park',-34,-38],['Rockleigh',-14,-79],['Rutherford',-35,-18],
 ['Saddle Brook',-36,-43],['South Hackensack',-28,-30],['Teterboro',-28,-24],['Upper Saddle River',-30,-79],
 ['Waldwick',-33,-67],['Wallington',-37,-25],['Washington Township',-29,-61],['Westwood',-25,-63],
 ['Woodcliff Lake',-28,-73],['Wood-Ridge',-31,-23],['Wyckoff',-38,-65]
];
const urbanCenters={
 queens:[
 ['Sunnyside',23,-12],['Woodside',27,-14],['Jackson Heights',31,-12],['Elmhurst',34,-9],
 ['Rego Park',38,-8],['Forest Hills',42,-9],['Kew Gardens',46,-5],['Richmond Hill',48,0],
 ['Ozone Park',45,7],['Howard Beach',47,14],['South Ozone Park',50,10],['Jamaica',55,-2,'hub'],
 ['Briarwood',50,-6],['Hollis',59,-4],['Queens Village',64,-4],['Cambria Heights',64,4],
 ['St. Albans',59,3],['Springfield Gardens',58,14],['Rosedale',64,17],['Laurelton',63,10],
 ['Fresh Meadows',51,-16],['Oakland Gardens',59,-19],['Bayside',54,-26],['Little Neck',63,-26],
 ['Douglaston',60,-28],['Whitestone',43,-32],['College Point',38,-31],['Auburndale',47,-25],
 ['Murray Hill',41,-24],['Kew Gardens Hills',46,-15],['Maspeth',28,-6],['Middle Village',33,-2],
 ['Glendale',38,2],['Ridgewood, Queens',29,1],['Woodhaven',42,4],['Far Rockaway',63,45],
 ['Arverne',53,46],['Rockaway Park',44,46],['Breezy Point',36,47]
 ],
 brooklyn:[
 ['Greenpoint',22,-6],['East Williamsburg',24,0],['Bedford-Stuyvesant',29,12],['Ocean Hill',33,13],
 ['Cypress Hills',38,7],['East New York',40,14],['Brownsville',35,18],['East Flatbush',30,21],
 ['Canarsie',38,25],['Starrett City',44,20],['Flatlands',32,26],['Mill Basin',37,30],
 ['Marine Park',32,34],['Gerritsen Beach',37,38],['Sheepshead Bay',31,40],['Manhattan Beach',35,42],
 ['Brighton Beach',28,43],['Midwood',28,31],['Red Hook',8,23],['Sunset Park',8,30],
 ['Bay Ridge',11,38],['Dyker Heights',12,36]
 ]
};
function registerTown(name,i,j,kind,region){
 const a={name,i,j,x:i*154,z:j*102,kind,region};
 northernTowns.push(a);return a;
}
for(const a of northernTowns){
 if(a.i<0&&a.i<=-12&&['home','shops','city','estate'].includes(a.kind))a.region='bergen';
 if(a.name==='White Plains'||a.name==='New Rochelle')a.kind='skyline';
}
for(const [name,i,j] of bergenAdd)registerTown(name,i,j,'shops','bergen');
for(const [region,rows] of Object.entries(urbanCenters))for(const [name,i,j,k] of rows)registerTown(name,i,j,k||'shops',region);
const districtVenues=[
 ['Terminal Motors','Jamaica',52,0,-1,'cars'],['Atlantic Motors','East New York',41,13,-1,'cars'],
 ['County Motors','White Plains',7,-91,-1,'cars'],['Meadowlands Motors','East Rutherford',-34,-15,-1,'cars'],
 ['Skyline Terrace','New Rochelle rooftop',17,-74,72,'bars'],['The Junction','Queens rooftop',51,-3,53,'bars'],
 ['Atlantic Social','East Brooklyn rooftop',33,15,46,'bars'],['Bergen Social','Rutherford',-34,-19,0,'bars'],
 ['Springfield Rotor Works','Springfield Gardens',56,21,0,'helicopters',['factory','blue','green']],
 ['Sound Aviation','Westchester',12,-78,0,'helicopters',['factory','white','red']],
 ['Bay Aviation','Brooklyn',39,38,0,'helicopters',['factory','green','red']]
].map(([name,area,i,j,h,category,paints])=>({name,area,i,j,h,category,paints,x:i*154+77,z:j*102+51}));
cityVenues.push(...districtVenues);
const districtAlleys=[['Jamaica',54,0],['East New York',39,15],['New Rochelle',13,-75],['Rutherford',-36,-17]]
 .map(([area,i,j])=>({area,i,j,x:i*154+77,z:j*102+51}));
hideouts.push(...districtAlleys);
const metroSights=[
 ['Queens','Forest Park',40,-3,'woods'],['Queens','Alley Pond Park',61,-22,'woods'],
 ['Queens','Cunningham Park',55,-14,'fieldPark'],['Queens','Kissena Park',43,-19,'garden'],
 ['Queens','Fort Totten',52,-35,'fort'],['Queens','Queens Botanical Garden',38,-20,'garden'],
 ['Queens','Queens County Farm Museum',64,-14,'farm'],['Queens','Forest Hills Stadium',40,-11,'arena'],
 ['Queens','Jamaica Performing Arts Center',56,-4,'theater'],['Queens','King Manor',53,-2,'manor'],
 ['Queens','St. John’s University',51,-10,'campusHall'],['Queens','Jamaica Bay Wildlife Refuge',44,38,'marsh'],
 ['Queens','Rockaway Beach',48,48,'beach'],['Queens','Jacob Riis Park',38,48,'beach'],
 ['Queens','Little Bay Park',55,-35,'garden'],['Queens','Queens Center',34,-7,'mallHall'],
 ['Brooklyn','Prospect Park',29,17,'meadow'],['Brooklyn','Grand Army Plaza',29,15,'arch'],
 ['Brooklyn','Brooklyn Museum',31,16,'museum'],['Brooklyn','Brooklyn Botanic Garden',31,18,'garden'],
 ['Brooklyn','Brooklyn College',29,28,'campusHall'],['Brooklyn','Kings Theatre',28,24,'theater'],
 ['Brooklyn','Shirley Chisholm State Park',44,30,'marsh'],['Brooklyn','Canarsie Pier',41,33,'pier'],
 ['Brooklyn','Marine Park salt marsh',34,36,'marsh'],['Brooklyn','Floyd Bennett Field',38,40,'hangar'],
 ['Brooklyn','Manhattan Beach Park',36,43,'beach'],['Brooklyn','Sunset Park lookout',8,31,'garden'],
 ['Brooklyn','Bush Terminal Piers Park',7,28,'pier'],['Brooklyn','Dyker Beach Golf Course',12,38,'meadow'],
 ['Brooklyn','Betsy Head Park',36,17,'fieldPark'],['Brooklyn','Highland Park',36,6,'woods'],
 ['Westchester','Kensico Dam Plaza',9,-100,'dam'],['Westchester','Lyndhurst Mansion',1,-98,'castle'],
 ['Westchester','Sleepy Hollow Lighthouse',-3,-103,'lighthouse'],['Westchester','Kykuit',2,-104,'manor'],
 ['Westchester','The Westchester',10,-92,'mallHall'],['Westchester','Westchester County Center',5,-95,'arena'],
 ['Westchester','Glen Island Park',17,-71,'castle'],['Westchester','New Roc City',16,-76,'theater'],
 ['Westchester','Sarah Lawrence College',4,-74,'campusHall'],['Westchester','Untermyer Gardens',-2,-80,'garden'],
 ['Westchester','Hudson River Museum',-3,-74,'museum'],['Westchester','The Armour–Stiner House',0,-91,'octagon'],
 ['Bergen County','Bergen County Courthouse',-27,-36,'museum'],['Bergen County','Van Saun County Park',-29,-46,'fieldPark'],
 ['Bergen County','The Hermitage',-31,-64,'castle'],['Bergen County','Bergen County Zoo',-28,-45,'zoo'],
 ['Bergen County','Historic New Bridge Landing',-26,-42,'farm'],['Bergen County','Ramapo College',-36,-86,'campusHall'],
 ['Bergen County','The Shops at Riverside',-27,-39,'mallHall'],['Bergen County','Bergen County Players',-26,-55,'theater'],
 ['Bergen County','State Line Lookout',-13,-69,'lighthouse'],['Bergen County','Saddle River County Park',-34,-46,'meadow'],
 ['Bergen County','Campgaw Mountain',-39,-81,'woods'],['Bergen County','Bergen Performing Arts Center',-20,-40,'theater']
].map(([area,name,i,j,kind])=>Object.assign(registerTown(name,i,j,kind,'sights'),{area}));
const metroLots=new Map();
for(const a of northernTowns)metroLots.set(a.i+','+a.j,a);
const parkLots=new Map();
for(const a of metroSights)if(['woods','meadow','fieldPark','marsh','garden','beach'].includes(a.kind)){
 const r=['woods','meadow','fieldPark'].includes(a.kind)?1:0;
 for(let i=a.i-r;i<=a.i+r;i++)for(let j=a.j-r;j<=a.j+r;j++){
  const k=i+','+j;
  if(!metroLots.has(k)||metroLots.get(k)===a)parkLots.set(k,a);
 }
}
function metroParkLane(i,j,h){
 const a=parkLots.get(i+','+j);
 return a&&a===parkLots.get((h?i:i-1)+','+(h?j-1:j));
}
// Each pair of successive exits forms a span. All intersecting routes
// return to the same street surface at their shared junctions.
const metroRoads=[
 ['Long Island Expressway','x',-13,[21,36,48,54,65]],
 ['Grand Central Parkway','x',-28,[37,48,54,65]],
 ['Clearview Expressway','z',60,[-32,-13,2,15]],
 ['Van Wyck Expressway','z',54,[-34,-28,-13,1,12,23]],
 ['Jackie Robinson Parkway','x',1,[25,36,48,54]],
 ['Queens Midtown Expressway','x',-6,[21,32,42]],
 ['Interborough Parkway','z',36,[-13,1,12,22]],
 ['Belt Parkway','x',32,[27,36,44]],
 ['Cross Bay Boulevard','z',44,[12,22,32,42]],
 ['Nassau Expressway','x',22,[44,54,65]],
 ['Rockaway Freeway','x',45,[40,52,64]],
 ['Rockaway Turnpike','z',64,[23,34,45]],
 ['Atlantic Avenue Express','x',12,[28,36,44,54,65]],
 ['Gowanus Expressway','z',9,[22,35]],
 ['Prospect Expressway','z',28,[6,12,19,26,36,43]],
 ['Route 17','z',-32,[-91,-73,-56,-41,-30,-18,-10]],
 ['Garden State Parkway','z',-28,[-82,-64,-49,-41,-30,-18,-10]],
 ['Palisades Interstate Parkway','z',-15,[-91,-72,-56,-41]],
 ['Route 4 · Paramus','x',-41,[-42,-32,-28,-21,-15]],
 ['I-80 · Bergen','x',-30,[-42,-32,-28,-22]],
 ['Route 3 · Meadowlands','x',-18,[-42,-32,-28,-22]],
 ['I-287 · Bergen','x',-73,[-42,-32,-24]],
 ['Bronx River Parkway','z',5,[-99,-92,-82,-68,-58]],
 ['Saw Mill River Parkway','z',-2,[-110,-92,-82,-68,-55]],
 ['New England Thruway','z',14,[-99,-92,-82,-68,-60]],
 ['Cross Westchester Expressway','x',-92,[-3,5,14,22,32]],
 ['Hutchinson River Parkway','z',19,[-98,-82,-68]],
 ['Sprain Brook Parkway connection','x',-82,[-3,5,14,19]]
].map(([name,axis,line,exits])=>({name,h:axis==='x',line,exits}));
const expressTiles=new Set();
for(const {h,line,exits} of metroRoads){
 for(let i=exits[0];i<exits.at(-1);i++)expressTiles.add((h?'x':'z')+line+','+i);
}
function metroRoute(M,scene,route){
 for(const {name,h,line,exits} of metroRoads){
  const scale=h?154:102,offset=line*(h?102:154);
  const point=(u,lateral=0)=>h?[u,offset+lateral]:[offset+lateral,u];
  for(let section=1;section<exits.length;section++){
   const start=scale*exits[section-1]+18,end=scale*exits[section]-18,len=end-start,n=Math.ceil(len/10);
   const above=h?10:20;
   const path=[];
   for(let k=0;k<=n;k++){
    const t=len*k/n,[x,z]=point(start+t);
    const f=clamp(Math.min(t,len-t)/(above*10),0,1);
    const y=upland(x,z)+.065+above*f*f*(3-2*f);
    path.push(new T.Vector3(x,y,z));
    if(k%9===5&&y>upland(x,z)+4){
     const u=start+t,period=h?154:102;
     if(Math.abs(u-Math.round(u/period)*period)<15)continue;
     const height=y-upland(x,z)-1;
     for(const side of [-1,1]){
      const [X,Z]=point(u,side*10.8);
      M.box(X,0,Z,1.2,height,1.2,0x909696);
     }
     M.box(x,height-.75,z,h?1.6:23,.85,h?23:1.6,0xbabab2);
    }
   }
   route(name,[],8.7,path);
   for(const dir of [-1,1]){
    const u=dir>0?start+66:end-66,idx=Math.round((u-start)*n/len);
    const [x,z]=point(u),height=path[idx].y,yaw=h?-dir*PI/2:dir>0?PI:0;
    for(const side of [-1,1]){
     const [X,Z]=point(u,side*8);
     M.box(X,height-upland(X,Z),Z,.28,7.2,.28,0x737a7e);
    }
    M.box(x,height-upland(x,z)+5.6,z,h?.24:16.3,2.48,h?16.3:.24,0x176148);
    shopSign(scene,name+'  ↑',x+.16*Math.sin(yaw),height+6.8,z+.16*Math.cos(yaw),14.8,'#12553e',yaw);
   }
  }
 }
}
function expressPlace({name,h,line,exits}){
 const x=h?exits[0]*154:line*154,z=h?line*102:exits[0]*102,yaw=h?PI/2:PI;
 const side=h?[0,3.5]:[-3.5,0];
 return {name,category:'express',area:'Highway entrance · '+(x< -1700?'Bergen County':z< -5000?'Westchester':z>200?'Brooklyn & Queens':'Queens'),x,z,
 views:[[x+(h?0:12),z+(h?12:0),yaw],[x+side[0],z+side[1],yaw],[x-(h?120:0),z-(h?0:120),yaw,.4,x< -1700?210:110]]};
}
