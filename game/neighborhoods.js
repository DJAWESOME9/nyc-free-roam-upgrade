function neighborhoodBlocks(blocks){
 for(const i of [23,24,25])blocks.set(i+',17',communityRow);
 for(let i=21;i<28;i++){
  for(let j=3;j<12;j++)blocks.set(i+','+j,brooklynRows);
  for(let j=22;j<35;j++)blocks.set(i+','+j,brooklynRows);
 }
 for(let i=15;i<=19;i++)for(let j=28;j<35;j++)blocks.set(i+','+j,brooklynRows);
 for(let i=13;i<20;i++)for(let j=-35;j<=-29;j++)blocks.set(i+','+j,astoriaBlock);
 for(const i of [23,24,25])blocks.set(i+',16',crownShops);
 for(const area of shoppingStreets){
  const build=buildShoppingStreet(area);
  for(let i=area.i-1;i<=area.i+1;i++)for(let j=area.j-1;j<=area.j;j++)blocks.set(i+','+j,build);
 }
}
function shopSign(scene,text,x,y,z,width,color,yaw=PI){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=96;
 const g=canvas.getContext('2d');
 g.fillStyle=color;g.fillRect(0,0,768,96);
 g.strokeStyle='#efd8a2';g.lineWidth=3;g.strokeRect(7,7,754,82);
 g.textAlign='center';g.fillStyle='#fff3d4';g.font='bold 50px Georgia';
 g.fillText(text,384,65,725);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const sign=new T.Mesh(new T.PlaneGeometry(width,width/8),new T.MeshBasicMaterial({map}));
 sign.rotation.y=yaw;sign.position.set(x,y,z);scene.add(sign);
}
function crownShops({scene,M,collider,trees},b){
 const x=b.x+77,z=b.z+51;
 const names=[['BEIT SHALOM','KINGSTON KOSHER DELI','CHALLAH HOUSE'],['OHEL OR','CEDAR FALAFEL','SHALOM GRILL'],['OR HADASH','BAGEL & LOX','KOSHER PIZZA']][b.i-23];
 M.box(x-36,.2,z,43,16,51,0x985445,8);
 collider(x-36,z,43,51,16.2);
 const front=z-26;
 for(const side of [-1,1]){
  const u=x-36+side*17;
  M.box(u,.2,front,6,19,5,0xb87455);
  M.box(u,19,front,6.6,.55,5.6,0xe7cfa4);
  for(let n=0;n<3;n++)M.box(u,3+n*5,front-2.6,2,3.4,.3,0x33516a);
 }
 for(let n=0;n<5;n++)M.box(x-36,.2,front-4+n*.68,17,.25*(n+1),.73,0xd9c2a6);
 M.box(x-36,1.4,front,6,5,.7,0x56392c);
 shopSign(scene,names[0],x-36,8,front-.55,21,'#233a53');
 for(const s of [-1,1])for(let i=0;i<3;i++){
  const point=(j,r)=>[x-36+r*Math.sin(j*TAU/3),12.8+s*r*Math.cos(j*TAU/3),front-.6];
  M.quad(point(i,3.2),point(i+1,3.2),point(i+1,2.7),point(i,2.7),0xeac475,-6);
 }
 for(let i=0;i<2;i++){
  const u=x+7+i*34;
  M.box(u,.2,z,33,5,52,0xffffff,i?19:21);
  M.box(u,5.2,z,33,10+i*4,52,0xbc886f,8);
  collider(u,z,33,52,15.2+i*4);
  M.box(u,4.3,front-1.3,33,1.15,3,0x384d44);
  shopSign(scene,names[i+1],u,4.94,front-2.88,24,i?'#723930':'#275545');
  for(const s of [-1,1])trees.push([u+s*12,front-9,7]);
 }
}
function brooklynRows({M,trees,collider},b){
 const slope=b.i<21,count=slope?11:16,lot=122/count;
 const colors=slope?[0x945b45,0x784835,0xa56d54,0x714138]:[0xd4c6ab,0x99afa9,0xb46d59,0xb6b9b9];
 for(const side of [-1,1])for(let n=0;n<count;n++){
  const id=b.i*13+b.j*7+n+(side+1)*3;
  const x=b.x+16+lot*(n+.5),z=b.z+51+side*19;
  const h=slope?12+(id%3)*.65:6.8+id%3*.55;
  const face=z+side*11,w=lot-(slope?.12:.58);
  M.box(x,.2,z,w,h,22,colors[id%4],slope?8:6);
  collider(x,z,w,22,h+.2);
  M.box(x,h,face,w+.1,.45,.62,slope?0x463933:0xf1e4ce);
  const door=x-w*.25;
  M.box(door,1.1,face+side*.14,1.52,2.55,.32,0x303f40);
  for(let k=0;k<(slope?6:3);k++)M.box(door,.2,face+side*(1+k*.55),2.3,(slope?6-k:3-k)*.27,.59,0xba9980);
  if(slope){
   for(const s of [-1,1])M.box(door+s*1.2,.2,face+side*2.3,.13,2,3.7,0x393533);
   M.box(x+2,.25,face+side*.72,3.8,9.6,1.6,0x9e6951,8);
   for(let k=0;k<3;k++)M.box(x+2,3.3+k*3.1,face+side*1.58,4,.21,.4,0xe4c9a2);
  }else{
   const peak=[x,h+2.5,face],left=[x-w/2,h+.2,face],right=[x+w/2,h+.2,face];
   M.quad(left,right,peak,peak,colors[id%4]);
   for(const edge of [left,right])M.quad(edge,peak,[x,h+2.5,z-side*11],[edge[0],edge[1],z-side*11],0x49464a);
   M.box(x,3.15,face+side*1.3,w,.24,2.7,0xe7d7bb);
   for(const s of [-1,1])M.box(x+s*w*.43,.2,face+side*2.4,.16,3,.16,0xf4e8cd);
  }
  if(n%3===1)trees.push([x+2,face+side*6.5,slope?11:7]);
 }
}
function astoriaBlock(ctx,b){
 const {M,scene,trees,collider}=ctx;
 const x=b.x+77,z=b.z+51;
 for(let i=-2;i<=2;i++){
  const u=x+i*24,h=11+((b.i+i-b.j)%4)*3;
  M.box(u,.2,z,23,4.5,56,0xffffff,16+(i+2)%4);
  M.box(u,4.7,z,23,h,56,i%2?0xb77759:0xd0af88,8);
  collider(u,z,23,56,h+4.7);
  for(let y=7;y<h+4;y+=3.6){
   M.box(u,y,z-29,9,.21,2.3,0xc9bda8);
   M.box(u,y+.95,z-30,9,.11,.11,0x374249);
   for(const side of [-1,1])M.box(u+side*4.4,y,z-30,.12,1,.12,0x374249);
  }
  if(b.j===-32||b.i===15&&b.j===-31){
   M.box(u,3.45,z-29.6,22,1.5,3.5,0x215886);
   shopSign(scene,['OLIVE TAVERNA','AEGEAN BAKERY','ASTORIA COFFEE','SOUVLAKI','QUEENS MARKET'][i+2],u,4.13,z-31.4,20,'#204c75');
   for(const dx of [-6,5]){
    M.tube(u+dx,.21,z-34,.1,.82,.1,0x353c40);
    M.tube(u+dx,1,z-34,.82,.13,.82,0xe4d2ad,10);
    for(const s of [-1,1])M.box(u+dx+s*1.3,.21,z-34,.65,.58,.65,0x34669c);
   }
  }
  trees.push([u+10,z-36,8],[u-6,z+35,10]);
 }
}

function communityRow({M,scene,trees,collider},b){
 const x=b.x+77,z=b.z+51;
 const names=[
  ['TORAH LEARNING CENTER','SEFARIM • ספרים','JUDAICA & GIFTS'],
  ['JEWISH COMMUNITY CENTER','KOSHER MARKET','RUGELACH BAKERY'],
  ['BEIT MIDRASH • בית מדרש','SHABBAT FLOWERS','KOSHER DAIRY CAFÉ']
 ][b.i-23];
 const front=z-27;
 M.flat(x,.225,z,130,76,0xc8bba4);
 for(let i=0;i<3;i++){
  const u=x+(i-1)*40,h=i===0?18:12+i*2;
  M.box(u,.23,z,38,h,53,i===0?0xc89f78:0xa76046,8);
  collider(u,z,38,53,h+.23);
  M.box(u,h,front,39,.75,1.2,0xedd5ab);
  M.box(u,.26,front,36,5,.65,0x324756);
  for(let k=-4;k<=4;k++)M.box(u+k*4,.25,front-.4,.17,4.7,.15,0xc9ae81);
  const colors=[0x263956,0x25564a,0x844537];
  M.box(u,4.5,front-1.4,37,.35,3,colors[i]);
  shopSign(scene,names[i],u,6.1,front-1,27,['#253750','#245345','#773f32'][i]);
  if(i===0){
   shopSign(scene,['תלמוד תורה','שלום','בית מדרש'][b.i-23],u,13,front-.3,18,'#273954');
   for(const s of [-1,1])M.box(u+s*14,.23,front-1.2,1.6,17,2.1,0xe4c9a4);
  }else{
   for(const s of [-1,1]){
    M.box(u+s*11,.25,front-3.7,5,.64,1.4,0x825c42);
    for(let k=-2;k<=2;k++)M.tube(u+s*11+k,.89,front-3.7,.37,.63,.55,b.i===25?0xc4647d:0x648046,7);
   }
  }
  trees.push([u+17,front-8,8]);
 }
}

const shoppingStreets=[
 {name:'Flatbush',i:24,j:28,min:1,range:3,colors:['#216859','#ae4a2d','#b27a29','#344961'],
  shops:['Mango Coffee','Island Kitchen','Flatbush Fruit','Coconut Bakery','Corner Pharmacy','Kingston Grill','The Flower Stand','Sunrise Bagels','Spice Market','Palm Café','Roti House','Avenue Books']},
 {name:'Bushwick',i:24,j:8,min:1,range:3,colors:['#27292f','#a03854','#296e77','#bd562c'],
  shops:['Stoop Coffee','Oven Pizza','Vinyl Room','Canvas Studio','Bushwick Tacos','The Print Shop','Night Owl Noodles','Vintage Market','Bicycle Works','Brick Oven','Darkroom Café','Corner Bodega']},
 {name:'Park Slope',i:17,j:32,min:3,range:4,colors:['#29483c','#682f35','#3b4858','#73513c'],
  shops:['Prospect Coffee','The Slope Bistro','Seventh Books','Linden Florist','Pasta & Co.','Parkside Market','Little Crumb','Olive Kitchen','Brownstone Café','Corner Cheese','Maple Toys','Terrace Pizza']},
 {name:'Englewood',i:-19,j:-36,min:1,range:3,colors:['#374f56','#506444','#813f34','#445484'],
  shops:['Palisade Coffee','Chestnut Bistro','The Garden Shop','Englewood Books','Bergen Bakery','Plaza Kitchen','The Art House','Elm Street Deli','Magnolia Café','Palisade Pasta','Village Market','The Tea Room']}
];
function buildShoppingStreet(area){
 const fronts=new Map();
 function storefront(scene,x,y,z,side,id,width){
  if(!fronts.has(id)){
   const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;
   const g=canvas.getContext('2d');
   const rect=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
   rect(area.colors[id%4],0,0,768,256);
   g.fillStyle='#fff3d4';g.textAlign='center';g.font=area.name==='Bushwick'?'bold 44px Arial':'bold 46px Georgia';
   g.fillText(area.shops[id],384,53,730);
   rect('#e5c58a',10,64,748,3);
   for(let n=0;n<7;n++){
    const u=13+n*107;
    rect('#273842',u,80,99,165);
    rect('#ffe0a0',u+5,86,89,9);
    rect('#6e5640',u+3,178,93,52);
    for(let k=0;k<6;k++)rect(['#b68755','#d9c18f','#925945'][(n+k)%3],u+6+k*15,158+k%3*4,11,19);
    rect('#a8ced42b',u,80,99,154);
    if(n===3){rect('#253338',u,104,99,148);rect('#d3b885',u+77,158,6,36)}
   }
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   fronts.set(id,new T.MeshBasicMaterial({map}));
  }
  const sign=new T.Mesh(new T.PlaneGeometry(width,4.5),fronts.get(id));
  sign.rotation.y=side<0?PI:0;sign.position.set(x,y+2.48,z);scene.add(sign);
 }
 return ({M,scene,trees,collider},b)=>{
  const side=b.j===area.j?-1:1,jersey=area.name==='Englewood';
  const plaza=jersey&&b.i===area.i&&side===1;
  const z=b.z+51+side*(plaza?-6:jersey?1:4),depth=plaza?42:54;
  const front=z+side*depth/2;
  M.flat(b.x+77,.216,b.z+51,133,81,jersey?0xd1bfaa:0xada7a0);
  for(let n=0;n<6;n++){
   const x=b.x+27+n*20,id=(n+(b.i-area.i+1)*3+(side===1?6:0))%12;
   const floors=area.min+(n+b.i+40+b.j+42)%area.range;
   const h=4.8+(floors-1)*3.5;
   const brick=(jersey?[0xe2d0ae,0xad755a,0xdbceb8]:[0x924f3c,0xcf946c,0xa96a52])[id%3];
   M.box(x,.22,z,19.85,h,depth,brick,8,0x696564);
   collider(x,z,19.85,depth,h+.8);
   storefront(scene,x,upland(x,front),front+side*.09,side,id,19.5);
   const color=parseInt(area.colors[id%4].slice(1),16);
   M.box(x,3.38,front+side*1.06,19.6,.17,2.1,color);
   M.box(x,3.11,front+side*2.05,19.6,.32,.13,color);
   M.box(x,h+.16,front,20,.52,.91,jersey?0xeedcbd:0x473c37);
   for(let f=1;f<floors;f++){
    for(const offset of [-6,0,6]){
     M.box(x+offset,5.33+(f-1)*3.5,front+side*.11,2.3,2.45,.26,0x37495a);
     M.box(x+offset,5.19+(f-1)*3.5,front+side*.18,2.8,.2,.53,0xe7ccb0);
    }
    if(area.name==='Park Slope'){
     const y=5+(f-1)*3.5;
     M.box(x,y,front+side*.9,7,.16,1.9,0x292a2b);
     M.box(x,y+1,front+side*1.8,7,.1,.1,0x292a2b);
     for(let k=-3;k<=3;k++)M.box(x+k,y,front+side*1.8,.07,1,.07,0x292a2b);
    }
   }
   if(n%2===0){
    for(const dx of [-5,5]){
     const tz=front+side*4.7;
     M.tube(x+dx,.23,tz,.11,.79,.11,0x383638);
     M.tube(x+dx,1,tz,.8,.1,.8,0xb38454,10);
     for(const s of [-1,1])M.box(x+dx+s*1.24,.23,tz,.6,.5,.6,color);
    }
   }
   trees.push([x+8,b.z+51+side*36,jersey?10:7]);
  }
  if(plaza){
   const x=b.x+77,pz=b.z+79;
   M.tube(x,.25,pz,5,.57,5,0xb09c81,24);
   M.tube(x,.83,pz,4.6,.06,4.6,0x489eac,24);
   M.tube(x,.9,pz,.7,2,.42,0xe0d2b6,12);
   collider(x,pz,10,10,3);
   for(const s of [-1,1])for(let k=1;k<=3;k++){
    M.box(x+s*k*16,.23,pz,10,.6,4,0x62834c);
    trees.push([x+s*k*16,pz,9]);
    M.box(x+s*k*16,.25,pz-3,4,.5,.75,0x855338);
   }
  }
 };
}
