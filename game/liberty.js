// Liberty Island is built in a statue-local coordinate system. The crown faces southeast.
function createLiberty(scene) {
  const T=THREE,V=T.Vector3,pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos;
  const root=new T.Group();root.name='Liberty Island';root.position.set(-880,0,2870);root.rotation.y=pi/4;scene.add(root);
  const copper=0x65ad98,light=0x88c2a7,patina=0x4d9181,deep=0x2e6d63,verdigris=0x73b6a1,
    stone=0xbdac97,cream=0xd9c9b0,shade=0x978673,bronze=0x594f43,gold=0xf9ae27;
  let p=[],c=[],k=[];
  const tint=new T.Color();
  function point(a,col,f=1) {
    tint.setHex(col);
    p.push(...a);c.push(tint.r*f,tint.g*f,tint.b*f);return p.length/3-1;
  }
  function quad(a,b,d,e,col) {
    const i=point(a,col);point(b,col);point(d,col);point(e,col);
    k.push(i,i+1,i+2,i,i+2,i+3);
  }
  function triangle(a,b,d,col) {
    const i=point(a,col);point(b,col);point(d,col);k.push(i,i+1,i+2);
  }
  function add(g,col) {
    const n=p.length/3,at=g.attributes.position;
    for(let i=0;i<at.count;i++)point([at.getX(i),at.getY(i),at.getZ(i)],col);
    if(g.index)for(const idx of g.index.array)k.push(n+idx);
    else for(let i=0;i<at.count;i++)k.push(n+i);
    g.dispose();
  }
  function finish(name,glow=false) {
    const b=new T.BufferGeometry();
    b.setAttribute('position',new T.Float32BufferAttribute(p,3));b.setAttribute('color',new T.Float32BufferAttribute(c,3));
    b.setIndex(k);b.computeVertexNormals();b.computeBoundingSphere();
    const mesh=new T.Mesh(b,glow ? new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):
      new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    mesh.name=name;mesh.receiveShadow=true;root.add(mesh);
    p=[];c=[];k=[];
  }
  function cub(x,y,z,w,h,d,col,yaw=0,roll=0,pitch=0) {
    add(new T.BoxGeometry(w,h,d).rotateX(pitch).rotateZ(roll).rotateY(yaw).translate(x,y,z),col);
  }
  function oval(x,y,z,rx,ry,rz,col,roll=0,n=12) {
    add(new T.SphereGeometry(1,n,Math.max(5,n>>1)).scale(rx,ry,rz).rotateZ(roll).translate(x,y,z),col);
  }
  function rod(a,b,r,s,col,n=8) {
    const from=new V(...a),to=new V(...b),v=to.clone().sub(from),mid=from.lerp(to,.5);
    const g=new T.CylinderGeometry(s,r,v.length(),n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),v.normalize()));
    add(g.translate(mid.x,mid.y,mid.z),col);
  }
  function band(points,r,col,steps=10,sides=5) {
    const path=new T.CatmullRomCurve3(points.map(a=>new V(...a)));
    add(new T.TubeGeometry(path,steps,r,sides,false),col);
  }
  function skin(rows,n,col,shape) {
    const start=p.length/3;
    for(let j=0;j<rows.length;j++)for(let i=0;i<n;i++){
      const a=shape(rows[j],i*tau/n,j);point(a.slice(0,3),col,a[3]??1);
      if(j){
        const f=start+(j-1)*n+i,t=start+(j-1)*n+(i+1)%n;
        k.push(f,t,t+n,f,t+n,f+n);
      }
    }
  }
  const ellipse=(r,a)=>[r[3]+sin(a)*r[1],r[0],r[4]+cos(a)*r[2]];
  function perimeter(n,r,y,delta=0,offset=0) {
    const pts=[]; for(let i=0;i<n;i++){
      const a=i*tau/n+offset,f=r+(i%2?0:delta);
      pts.push([sin(a)*f,y,cos(a)*f]);
    }return pts;
  }
  function wall(a,b,col) {
    for(let i=0;i<a.length;i++){const j=(i+1)%a.length;quad(a[i],a[j],b[j],b[i],col);}
  }
  function lid(poly,col) {
    for(let i=0;i<poly.length;i++)triangle([0,poly[i][1],0],poly[i],poly[(i+1)%poly.length],col);
  }
  let seed=3561;function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  // Seawall, esplanade, shaded walk and the eleven projecting bastions of Fort Wood.
  const coast=(y,r)=>Array.from({length:32},(_,i)=>{
    const a=i*tau/32,d=r*(1+.027*cos(3*a)+.052*sin(2*a));
    return [d*.955*sin(a),y,d*cos(a)];
  });
  wall(coast(-5,86),coast(.33,85),0x746e66);wall(coast(.33,85),coast(.65,85),cream);
  wall(coast(.65,85),coast(.65,78),0xc5baab);lid(coast(.65,78),0x729149);
  for(let j=0;j<4;j++){
    const a=j*pi/2;
    cub(60*sin(a),.695,60*cos(a),7.7,.08,37.8,0xccc0a9,a);
  }
  for(let n=0;n<60;n++) {
    const a=n*tau/60+.017;if(Math.abs(sin(2*a))<.2)continue;
    const q=62+random()*10,x=q*sin(a),z=q*cos(a),h=2.1+random()*3;
    rod([x,.62,z],[x,2.9,z],.24,.19,0x594837,5);
    add(new T.IcosahedronGeometry(1,0).scale(h*.8,h,h*.89).translate(x,h+1.7,z),[0x4d732f,0x62823b,0x3e622e,0x718838][n%4]);
  }
  for(const side of [-1,1]) {
    cub(side*33,2.64,-52,13.5,4,14.3,0xa89881,-side*.33);
    cub(side*33,4.88,-52,14.2,.5,15,0x625e56,-side*.33);
  }
  const fort=(r,d,y)=>perimeter(22,r,y,d);
  wall(fort(38.8,10.7,.65),fort(37.4,10.6,6.63),shade);
  wall(fort(37.4,10.6,6.63),fort(37.45,10.65,7.25),cream);
  lid(fort(37.45,10.65,7.25),0xc8b79e);
  wall(fort(36.6,10,7.25),fort(36.6,10,7.91),stone);
  wall(fort(36.6,10,7.91),fort(35.5,9.3,7.91),cream);
  wall(fort(35.5,9.3,7.91),fort(35.5,9.3,7.25),shade);
  lid(fort(32,8.5,7.33),0x879255);
  for(let i=0;i<11;i++){
    const a=i*tau/11;
    for(const s of [-1,1]) {
      const a2=a+s*pi/11,x=48.55*sin(a),z=48.55*cos(a),x2=38.05*sin(a2),z2=38.05*cos(a2);
      const theta=Math.atan2(-(z2-z),x2-x);
      for(const u of [.39,.63])cub(x+(x2-x)*u,4.44,z+(z2-z)*u,1.62,1.14,.37,0x4c463b,theta);
    }
  }
  for(let i=0;i<18;i++)cub(0,.7+i*.376,60-i*.82,10.5,.65,1.1,cream);
  // Granite pedestal with flared base, corner piers, recessed galleries and two balconies.
  function square(y,r){return [[-r,y,r],[r,y,r],[r,y,-r],[-r,y,-r]];}
  function layer(y0,w0,y1,w1,col){const b=square(y1,w1);wall(square(y0,w0),b,col);lid(b,col);}
  layer(7.3,24,8.25,23.7,shade);layer(8.25,23.7,9.1,22.3,cream);
  for(let i=0;i<5;i++)layer(9.1+i*.53,21.8-i,9.63+i*.53,21.8-i,stone);
  layer(11.75,16.6,14,16.1,shade);layer(14,16.5,14.75,16.5,cream);
  layer(14.75,15.7,20.4,14.7,stone);
  layer(20.4,15.25,21.4,15.75,cream);
  layer(21.4,14.5,33.9,11.15,stone);layer(33.9,11.18,34.8,12.6,cream);
  layer(34.8,12.8,35.46,12.8,shade);layer(35.46,13.3,36.14,13.3,cream);
  layer(36.14,10.71,40.2,10.34,shade);layer(40.2,11.45,41.1,12.1,cream);
  layer(41.1,12.1,41.6,12.1,stone);layer(41.6,9.98,44,9.47,stone);
  layer(44,9.86,44.7,9.92,cream);layer(44.7,8.63,45.58,8.65,shade);
  layer(45.58,8.42,46,8.35,deep);
  for(let i=0;i<4;i++) {
    const a=i*pi/2;
    const side=(x,y,z,w,h,d,col)=>cub(x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a),w,h,d,col,a);
    for(let j=-3;j<=3;j++){
      side(j*2.66,38.04,10.66,1.84,3.23,.42,0x554e42);
      side(j*2.66,38.04,10.97,1.35,2.66,.31,0x282c2a);
      for(const d of [-1,1])side(j*2.66+d*1.12,38.15,10.83,.43,4.1,1,cream);
    }
    for(let j=-2;j<=2;j++){
      side(j*5.08,17.72,15.25,2.17,3.43,.86,shade);
      side(j*5.08,17.65,15.65,1.32,2.61,.46,bronze);
      side(j*5.08,19.21,15.55,2.84,.58,1.27,cream);
    }
    for(const d of [-1,1]) {
      const x0=cos(a)*d*13.4+sin(a)*14.1,z0=cos(a)*14.1-sin(a)*d*13.4;
      const x1=cos(a)*d*10.1+sin(a)*10.96,z1=cos(a)*10.96-sin(a)*d*10.1;
      rod([x0,21.1,z0],[x1,34.2,z1],1.45,1.18,0xcdbda5,4);
    }
    for(let j=-8;j<=8;j++)side(j*1.62,36.58,13.08,.09,.98,.09,bronze);
    side(0,37.07,13.08,26.12,.09,.095,bronze);
  }
  finish('Fort Wood and granite pedestal');
  // Cloth contours are offset at each station to give the figure a weighted, asymmetric stance.
  const robe=[
    [46,6.62,5.78,.04,-.54,.57],[46.42,6.38,5.79,-.11,-.54,.63],
    [48,5.96,5.41,-.23,-.52,.6],[51.4,5.62,4.9,-.34,-.49,.65],
    [55.28,5.36,4.23,-.37,-.21,.6],[58.8,5.04,3.91,-.36,-.12,.46],
    [61.6,4.81,3.68,-.36,-.12,.32],[63.9,4.14,3.28,-.13,-.06,.34],
    [66.3,4.14,3.34,.11,0,.24],[68.8,4.7,3.71,.03,0,.28],
    [70.3,5.08,3.23,0,-.17,.22],[71.63,4.99,2.81,-.14,-.09,.24],
    [72.6,4.18,2.21,-.08,-.06,.15],[73.2,2.06,1.92,0,.03,.08]];
  function folds(row,a) {
    const [y,rx,rz,x,z,r]=row;
    const t=a+.008*(y-46)+.04*sin(.3*y+2*a),f=.64*cos(t*12)+.29*sin(t*18+.75)+.17*cos(t*29);
    return [x+sin(a)*(rx+f*r),y,z+cos(a)*(rz+f*r),.925+.21*f+.046*cos(a*7+y*.2)];
  }
  skin(robe,84,copper,folds);
  for(const side of [-1,1]) {
    oval(2.57*side,46.61,4.46,1.48,.61,2.01,patina);
    for(let i=0;i<4;i++)oval(2.49*side+(i-1.5)*.46,46.73,5.94-.11*i,.3,.32,.48,verdigris);
  }
  // Underfolds run up from the hem. A second, diagonal drape crosses the chest and back.
  for(let i=0;i<15;i++){
    const a=i*tau/15,pts=[];
    for(const row of robe.slice(0,7)){
      const r=folds(row,a-.012*(row[0]-46));pts.push([r[0],r[1]+.16,r[2]]);
    }
    band(pts,.155,i%2?patina:verdigris,9);
  }
  for(const side of [-1,1]) {
    const first=p.length/3,columns=25;
    for(let j=0;j<=32;j++)for(let i=0;i<columns;i++) {
      const u=i/(columns-1),v=j/32,t=2*u-1;
      const x=4.86*t-.22*(1-u),bottom=61.5+8.95*u**2.5-1.18*sin(pi*u);
      const y=bottom+(6.34-3.17*u**2-1.27*u**9)*v-.44*sin(pi*v)*sin(pi*u);
      const wave=cos(tau*(4.27*v+.21*u+.16*sin(pi*(u+.2*v))));
      const ridge=.52*wave+.14*cos(2*tau*(4.27*v+.21*u));
      const tucked=.86*(Math.abs(t)**9+Math.abs(2*v-1)**10);
      const z=4.06*Math.sqrt(1-.88*t*t)+.44*ridge+.15-.18*v-tucked;
      point([x,y,side*z],verdigris,.89+.21*wave);
      if(i&&j){
        const f=first+j*columns+i;
        k.push(f-columns-1,f-columns,f,f-columns-1,f,f-1);
      }
    }
    for(let i=0;i<3;i++){
      const a=i*.49;
      band([[-4.28,71.51-a,side*1.39],[-2.77,70.7-a,side*2.72],[-.34,70.08-a,side*3.46],
        [1.7,70.49-a,side*3.06],[3.82,72.1-a,side*1.73]],.135,i===1?patina:verdigris,12);
    }
  }
  // Raised right arm, gathered sleeve, thumb and four curled fingers.
  skin([[64.6,1.53,1.61,-5.36,-.34],[66.2,2.36,2.64,-5.47,-.17],[69.63,2.81,3.13,-5.16,-.19],
    [72.28,2.96,2.87,-5.34,-.02],[74.34,2.68,2.17,-5.82,.1],[75.6,2.34,2.08,-6.14,.2],
    [76.22,1.61,1.65,-6.23,.27]],28,verdigris,ellipse);
  for(let i=0;i<7;i++){
    const a=i*tau/7;
    band([[-5.29+sin(a)*1.5,64.7,-.34+cos(a)*1.7],[-5.1+sin(a)*2.98,70.75,cos(a)*3.11],
      [-5.5+sin(a)*2.78,73.15,cos(a)*2.68],[-6.1+sin(a)*2.21,75.64,.21+cos(a)*2.07]],.24,i%2?patina:light,8);
  }
  skin([[74.7,1.49,1.57,-6.04,.23],[77.72,1.51,1.58,-6.91,.47],[78.71,1.37,1.4,-7.01,.51],
    [80.04,1.33,1.31,-7.29,.77],[83.74,.88,.91,-7.8,1.09],[85.32,1.05,1.11,-7.91,1.25]],18,verdigris,ellipse);
  oval(-7.87,85.28,1.12,1.24,1.56,1.11,patina,.18);
  for(let j=0;j<4;j++)oval(-8.06,84.6+j*.48,2.05,1.08,.329,.45,verdigris,-.09);
  oval(-7.05,85.7,1.82,.45,.94,.48,light,.36);
  // Tablet-bearing arm. The tablet and inscription share the same local orientation.
  oval(4.4,67.61,.25,2.3,5.35,2.67,patina,.13);
  band([[4.35,71.63,-.42],[6.03,67.09,-.23],[6.56,63.6,.77],[5.68,62.7,2.37],[4.47,63.67,3.63]],1.26,verdigris,13,8);
  for(let i=0;i<4;i++)band([[4.16,70.61-i*.83,2.1],[5.25,68.22-i*1.1,2.56],[6.4,66.8-i*.97,1.79],
    [6.69,66.26-i*.91,.27],[6.2,66.8-i*.9,-1.42]],.32,i%2?copper:light,8);
  const book=new T.Object3D();book.position.set(4.58,66.73,3.79);book.rotation.set(-.12,-.19,-.29,'YXZ');book.updateMatrix();
  function bookBlock(a,b,d,w,h,r,col) {
    add(new T.BoxGeometry(w,h,r).translate(a,b,d).applyMatrix4(book.matrix),col);
  }
  bookBlock(0,0,0,4.29,7.28,.89,deep);
  bookBlock(0,0,.465,4.04,7.03,.12,verdigris);
  bookBlock(0,0,.54,3.71,6.66,.06,patina);
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
  const ctx=canvas.getContext('2d');ctx.font='bold 44px Georgia,serif';ctx.textAlign='center';
  for(const [j,str] of ['JULY','IV','MDCC','LXXVI'].entries()){
    ctx.fillStyle='#367161';ctx.fillText(str,130,51+j*53);
    ctx.fillStyle='#bddbc0';ctx.fillText(str,128,49+j*53);
  }
  const letters=new T.CanvasTexture(canvas);letters.colorSpace=T.SRGBColorSpace;
  const plaque=new T.Mesh(new T.PlaneGeometry(3.27,3.57).translate(0,.42,.59).applyMatrix4(book.matrix),
    new T.MeshLambertMaterial({map:letters,alphaTest:.38}));root.add(plaque);
  for(let j=0;j<4;j++)bookBlock(1.94,-2.65+j*.36,.66,.96,.285,.39,light);
  // Neck and facial planes, including a projecting brow, nose bridge, cheeks and chin.
  rod([0,71.6,.18],[0,75.43,.21],1.83,1.38,patina,14);
  skin([[73.55,.56,.96,0,.85],[73.79,1.03,1.51,0,.83],[74.37,1.57,1.82,0,.62],
    [75.66,2.04,2.14,0,.48],[76.58,2.2,2.19,0,.49],[77.73,2.3,2.24,0,.38],
    [78.79,1.86,1.9,0,.15],[79.43,.65,1,0,.17]],24,verdigris,ellipse);
  oval(0,76.94,-.82,2.52,2.74,2.4,patina);
  oval(0,75.72,-2.8,1.65,1.73,1.27,deep);
  for(const s of [-1,1]){
    oval(s*.89,76.55,2.52,.54,.12,.134,deep,-s*.08);
    oval(s*.95,76.84,2.53,.83,.148,.192,verdigris,s*.056);
    oval(s*2.1,75.76,.68,.35,.68,.42,copper);
    for(let i=0;i<4;i++){
      const d=i*.33;
      band([[s*.1,78.55+d*.48,2.16-d],[s*1.49,78.28+d*.41,1.93-d],[s*(2.24+d*.38),77.18+d*.15,.72-d],
        [s*(2.14+d*.31),75.75,-.74-d],[s*1.26,74.71,-2.02-d]],.29,i%2?patina:copper,10,6);
    }
  }
  oval(0,76.01,2.68,.31,.86,.47,copper);
  oval(0,75.53,2.83,.44,.27,.42,light);
  oval(0,74.94,2.55,.628,.081,.134,deep);
  oval(0,74.77,2.53,.55,.125,.148,light);
  // Diadem with a run of small windows and seven sharply tapered rays.
  rod([0,78.22,.1],[0,79.47,.1],2.89,2.54,patina,28);
  for(const y of [78.34,79.39])rod([0,y-.09,.1],[0,y+.09,.1],y<79?2.99:2.73,y<79?2.99:2.73,light,28);
  for(let i=0;i<25;i++){
    const a=tau*i/25;
    cub(2.736*sin(a),78.86,.1+2.736*cos(a),.355,.668,.155,deep,a);
  }
  for(let i=-3;i<=3;i++){
    const a=i*.49,dx=sin(a),dy=cos(a),x=dx*2.43,y=77.5+dy*2.08,z=.16+dy*.27;
    const tip=[dx*6.92,77.5+dy*6.46,z+.4*dy], a0=[x-.45*dy,y+.45*dx,z],a1=[x+.45*dy,y-.45*dx,z];
    const fore=[x,y,z+.57],back=[x,y,z-.45];
    triangle(a0,tip,fore,light);triangle(a1,fore,tip,copper);
    triangle(a0,back,tip,patina);triangle(a1,tip,back,deep);
  }
  // Torch shaft, flared bowl and the tiny observation gallery around it.
  const tx=-8.15,tz=1.35;
  function torch(y,y2,r,r2,col){rod([tx,y,tz],[tx,y2,tz],r,r2,col,16);}
  torch(83.15,86.89,.54,.61,deep);torch(83.02,83.43,.65,.67,light);
  torch(86.57,87.79,.72,1.45,patina);torch(87.58,88.24,1.39,1.89,copper);
  torch(88.06,88.3,2.08,2.08,light);torch(88.3,89.02,1.28,1.05,patina);
  for(let i=0;i<16;i++){
    const a=tau*i/16,b=tau*(i+1)/16;
    const pt=(a,y)=>[tx+1.94*sin(a),y,tz+1.94*cos(a)];
    rod(pt(a,88.27),pt(a,89.01),.046,.046,patina,4);
    rod(pt(a,89),pt(b,89),.065,.065,light,4);
  }
  finish('Liberty in patinated copper');
  skin([[88.93,.86,.87,tx,tz],[89.28,1.2,1.24,tx-.15,tz],[90.24,1.41,1.36,tx-.21,tz],
    [91.01,.96,.99,tx-.05,tz+.06],[91.83,.69,.62,tx+.25,tz+.16],[92.5,.38,.32,tx+.42,tz+.15],
    [93,.028,.038,tx+.25,tz+.04]],16,gold,(row,a,j)=>{
      const [x,y,z]=ellipse(row,a);return [x+.115*sin(3*a+j*.74),y,z,.86+.24*cos(a*3+j*.66)];
    });
  rod([tx-.61,89.87,tz+.61],[tx-1.21,92.15,tz+.13],.57,.019,0xffcc4e,7);
  rod([tx+.53,89.3,tz+.72],[tx+1.4,91.47,tz+.68],.58,.016,0xffda63,7);
  finish('Gilded torch flame',true);
}
