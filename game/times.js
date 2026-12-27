'use strict';
// A single texture atlas is shared by the six blocks lining Broadway. The screens
// are lit independently of the masonry so they read clearly in the street shadows.
const squareResources=new WeakMap();
function squareScreens(scene,updates) {
  if(squareResources.has(scene))return squareResources.get(scene);
  const T=THREE,cv=document.createElement('canvas'),N=448,W=6,H=5;
  cv.width=N*W;cv.height=N*H;
  const g=cv.getContext('2d'),rnd=seeded(43562),pi=Math.PI;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,2*pi);g.fillStyle=c;g.fill()};
  function path(a,c){g.beginPath();g.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.closePath();g.fillStyle=c;g.fill()}
  function gradient(x1,y1,x2,y2,...colors){const p=g.createLinearGradient(x1,y1,x2,y2);colors.forEach((c,i)=>p.addColorStop(i/(colors.length-1),c));return p}
  function back(...c){rect(0,0,512,512,c.length===1?c[0]:gradient(0,0,385,512,...c))}
  function label(str,x,y,w,h,c='#fff',face='900 100px Arial, Helvetica, sans-serif'){
    g.save();g.translate(x,y);g.font=face;g.textBaseline='alphabetic';g.textAlign='center';g.fillStyle=c;
    const m=g.measureText(str);g.scale(w/Math.max(1,m.width),h/Math.max(1,m.actualBoundingBoxAscent||72));g.fillText(str,0,0);g.restore();
  }
  const italic='italic 1000 100px Arial, Helvetica, sans-serif',serif='bold 100px Georgia, serif';
  function star(x,y,r,c,n=4){const a=[];for(let i=0;i<n*2;i++){const q=pi*i/n,rad=i%2?r*.22:r;a.push(x+Math.cos(q)*rad,y+Math.sin(q)*rad)}path(a,c)}
  function sparkle(n,area=512){for(let i=0;i<n;i++){const x=rnd()*512,y=rnd()*area;dot(x,y,rnd()*2,'#fff9df');if(i%9===0)star(x,y,5+rnd()*9,'#fffced')}}
  function bulbs(hue='#ffed9d'){
    for(let i=0;i<27;i++)for(let j of [12,500]){
      g.shadowColor=hue;g.shadowBlur=11;dot(20+i*18.15,j,5.2,hue);g.shadowBlur=0;
    }
  }
  function sun(x,y,r){dot(x,y,r,gradient(0,y-r,0,y+r,'#ffffab','#ffc131','#ff4267'))}
  function city(y,col,lit){
    for(let i=0;i<512;){
      const w=9+Math.floor(rnd()*36),h=14+rnd()*74;
      rect(i,y-h,w,h+2,col);if(rnd()>.64)rect(i+w*.47,y-h-18,2.6,21,col);
      if(lit)for(let u=i+4;u<i+w-3;u+=7)for(let v=y-h+4;v<y-2;v+=9)if(rnd()>.68)rect(u,v,3,4,'#ffdc76');
      i+=w-1;
    }
    rect(0,y,512,512-y,col)
  }
  for(let id=0;id<30;id++){
    g.save();g.translate(id%W*N,Math.floor(id/W)*N);g.scale(N/512,N/512);g.beginPath();g.rect(0,0,512,512);g.clip();
    switch(id){
    case 0: { // New York heart, folded ribbon
      back('#e61746','#ff2532','#bd0646');g.fillStyle='#ff5262';
      for(let i=-5;i<5;i++)path([i*132,-10,i*132+28,-10,i*132+265,520,i*132+237,520],'#ff56692d');
      g.save();g.translate(256,150);g.rotate(-.126);g.beginPath();g.moveTo(0,119);g.bezierCurveTo(-272,-21,-100,-184,0,-68);g.bezierCurveTo(100,-184,272,-21,0,119);
      g.shadowColor='#970329';g.shadowBlur=24;g.fillStyle=gradient(-153,-91,98,103,'#fff','#fff0cb','#fff');g.fill();g.restore();
      label('NYC',256,467,434,154);break;
    }
    case 1:{ // A cold can with an original citrus soda label
      back('#ff9e01','#ff4003','#fb1230');for(let i=0;i<150;i++)dot(rnd()*512,rnd()*512,rnd()*5,'#ffeeb73b');
      for(const [x,y,r] of [[31,353,106],[467,63,107],[480,504,114]]){
        dot(x,y,r,'#fffad2');dot(x,y,r*.92,'#ffba13');
        for(let i=0;i<10;i++){const a=i*pi/5;path([x,y,x+r*.93*Math.sin(a),y+r*.93*Math.cos(a),x+r*.93*Math.sin(a+.045),y+r*.93*Math.cos(a+.045)],'#fff4c1')}
      }
      g.save();g.translate(262,260);g.rotate(.229);
      rect(-96,-195,192,390,gradient(-96,0,96,0,'#b90a16','#ff2731','#ff7460','#ff2527','#ba0821'));
      for(const y of [-195,195]){g.fillStyle='#e7dbcb';g.beginPath();g.ellipse(0,y,96,13,0,0,2*pi);g.fill();rect(-91,y-4,182,8,'#ffe8cf')}
      label('Fizz!',0,24,179,78,'#fffbe4',italic);label('BLOOD ORANGE',0,90,142,12,'#ffe8af');g.restore();break;
    }
    case 2:{ // Astronomical perfume campaign
      back('#28115c','#130b28','#401784');sparkle(116);const orb=g.createRadialGradient(178,103,6,239,182,176);
      orb.addColorStop(0,'#fff');orb.addColorStop(.23,'#e3c3ff');orb.addColorStop(.69,'#9b64fb');orb.addColorStop(1,'#2a0642');
      dot(253,211,161,orb);g.save();g.translate(256,219);g.rotate(-.46);
      g.beginPath();g.ellipse(0,0,267,44,0,-.25,pi+.25);g.lineWidth=15;g.strokeStyle='#ff78da';g.stroke();g.restore();
      label('L U N A',256,453,428,66,'#fff9f6',serif);label('PARFUM   •   NEW YORK',256,493,225,13);break;
    }
    case 3: { // Audio campaign, suspended headphones
      back('#00e0fc','#0866e7','#1522b6');
      g.save();g.translate(260,217);g.rotate(.267);
      for(const [r,w,c] of [[152,43,'#05162b'],[161,17,'#2f4668'],[166,3,'#bde6ff']]){
        g.beginPath();g.arc(0,0,r,pi-.287,pi*2+.287);g.strokeStyle=c;g.lineWidth=w;g.stroke()
      }
      for(const s of [-1,1]){
        g.save();g.translate(s*138,61);g.rotate(-s*.307);
        for(const [x,rx,ry,c] of [[0,58,97,'#05152a'],[s*11,50,90,'#80c8fe'],[s*12,49,87,gradient(-50,-35,54,83,'#0c1c39','#324a74','#081323')],[s*16,28,52,'#0f2447']]){
          g.fillStyle=c;g.beginPath();g.ellipse(x,0,rx,ry,0,0,2*pi);g.fill()
        }
        g.restore();
      }
      g.restore();label('PULSE',256,456,428,78,'#fff',italic);label('H E A R   T H E   C I T Y',256,491,247,15);break;
    }
    case 4:{
      back('#fd345d','#f6299c','#811dce');sun(272,206,157);
      for(let j=0;j<12;j++)rect(0,173+j*16,512,2+j*.65,'#ff3e80');
      city(366,'#4a1766');city(397,'#1b123e',true);
      label('SUNSET',257,456,470,53,'#ffeba0',italic);label('B O U L E V A R D',256,494,374,19);break;
    }
    case 5:{
      back('#021f30','#045368','#03101b');sparkle(58,356);
      dot(260,193,145,gradient(86,88,390,393,'#fff9ba','#ffd355','#de8a1c'));
      dot(226,160,142,'#06384c');star(286,196,83,'#fff299',8);
      label('MIDNIGHT',256,405,457,61,'#ffe389',serif);label('ON BROADWAY',256,464,336,29,'#fff7ba');bulbs();break;
    }
    case 6:{
      back('#ffe743','#ffb703');for(let j=0;j<32;j++){const a=j*pi/16;path([256,256,256+528*Math.sin(a),256+528*Math.cos(a),256+528*Math.sin(a+.083),256+528*Math.cos(a+.083)],'#f9692155')}
      dot(248,188,165,'#191827');dot(248,188,150,gradient(158,43,356,335,'#ff9e26','#f35013','#c62209'));
      g.strokeStyle='#201332';g.lineWidth=9;g.beginPath();g.arc(247,188,148,0,2*pi);g.clip();
      for(const s of [-1,1]){g.beginPath();g.arc(249+s*208,194,161,0,2*pi);g.stroke()}
      rect(243,21,9,335,'#201332');rect(89,182,319,10,'#201332');break;
    }
    case 7:{
      back('#22242d','#0e0c11');sparkle(41);
      for(const [r,c] of [[180,'#564833'],[174,'#ffdb8c'],[161,'#83552c'],[151,'#131925']])dot(256,199,r,c);
      for(let j=0;j<60;j++){
        g.save();g.translate(256,199);g.rotate(j*pi/30);rect(-1.77,-143,3.54,j%5?8:24,'#ffdea2');g.restore();
      }
      for(const [a,l,w] of [[-.91,93,9],[.93,119,7],[2.81,137,2]]){
        g.save();g.translate(256,199);g.rotate(a);rect(-w*.5,-l,w,l+11,'#fff4df');g.restore();
      }
      dot(256,199,9,'#ffdf8b');label('N É V É',256,452,355,51,'#ffe1a3',serif);label('G E N È V E',256,489,130,13,'#ffe1a3');break;
    }
    case 8: {
      back('#04c61e','#ccff14');for(let i=0;i<12;i++)path([-110,43*i,560,i*43-117,535,i*43-107,-130,i*43+12],'#014c34');
      for(const [t,y] of [['GO',157],['ALL',313],['IN.',469]])label(t,258,y,419,136,'#071f23',italic);break;
    }
    case 9: {
      back('#fe6d90','#ff166a','#da0b56');for(let i=0;i<9;i++){dot(128+i%3*128,112+Math.floor(i/3)*130,48,'#e2124e')}
      for(const x of [169,343]){
        const grad=g.createRadialGradient(x-25,242,3,x,273,110);
        grad.addColorStop(0,'#ffcdb2');grad.addColorStop(.23,'#fd4144');grad.addColorStop(.8,'#b5022b');grad.addColorStop(1,'#61012a');
        dot(x,285,99,grad);g.beginPath();g.moveTo(x,221);g.quadraticCurveTo(x,158,255,39);g.strokeStyle='#26273e';g.lineWidth=13;g.stroke();
      }
      label('Cherry',254,454,455,81,'#fff0d5','italic bold 100px Georgia, serif');break;
    }
    case 10:{
      back('#03baea','#a4ecff','#f2f7f4');
      for(let j=0;j<3;j++){
        const x=172+j*86;path([x-294,471,x,76+j*37,x+277,471],['#135e9c','#277ca6','#0d4169'][j]);
        path([x-105,216+j*37,x,76+j*37,x+89,203+j*37,x+5,172+j*37,x-21,254+j*37,x-45,184+j*37],'#fbfeeb')
      }
      rect(0,376,512,136,'#0e426b');label('N O R T H',256,444,428,56);label('C O L L E C T I O N',256,487,240,17);break;
    }
    case 11:{
      back('#ffd734','#ff8700');label('FRESH',256,148,473,121,'#121921');label('HOT',256,294,463,119,'#121921');
      path([67,346,439,302,301,509],'#e93611');path([85,354,423,320,300,495],'#ffec79');for(const p of [[161,365],[255,366],[350,354],[293,427]])dot(...p,23,'#d0290b');break;
    }
    case 12:case 13:case 14:case 15: {
      const [word,bg,fg]=[['BROADWAY','#d70927','#fff6a6'],['HOTEL','#152873','#78eeff'],['NYC','#f62c2f','#fff9dc'],['STAGE','#381c61','#f879ff']][id-12];
      back(bg);for(const x of [16,481])rect(x,0,15,512,fg);
      g.shadowBlur=14;g.shadowColor=fg;const h=481/word.length;
      for(let i=0;i<word.length;i++)label(word[i],256,15+(i+.86)*h,word[i]==='I'?98:314,h*.736,fg);
      g.shadowBlur=0;break;
    }
    case 16: {
      back('#07225f','#0464db');for(let i=0;i<6;i++)path([i*115-112,512,i*115+136,0,i*115+167,0,i*115-60,512],'#99e7ff30');
      label('TIMES',256,240,459,178);label('SQUARE',256,445,465,160,'#7affff');break;
    }
    case 17: {
      back('#130b29');for(let j=0;j<13;j++)rect(0,j*512/13,512,40,j%2?'#fff8e1':'#ed123c');
      rect(0,0,214,276,'#0936a8');
      for(let j=0;j<9;j++)for(let i=0;i<(j%2?5:6);i++)star(18+i*35+17*(j%2),16+j*30,11,'#fff',5);break;
    }
    case 18:case 19:case 20:case 21:case 22:case 23:{
      const rows=[['BROADWAY','#3e0c20','#ffea99'],['TIMES SQUARE','#c90020','#fff'],['TICKETS','#ee172b','#fff'],['MUSIC HALL','#130d2e','#ffb7f7'],['THE EMPIRE','#051a3b','#f9d474'],['GRAND HOTEL','#06322f','#fbc369']];
      const [str,bg,fg]=rows[id-18];back(bg);g.shadowColor=fg;g.shadowBlur=11;
      label(str,256,388,458,242,fg,id===18||id===22?serif:'900 100px Arial');g.shadowBlur=0;
      for(const y of [33,467])rect(0,y,512,10,fg);bulbs(fg);break;
    }
    case 24:case 25:case 26:{
      const data=[['   NEW YORK CITY    •    TIMES SQUARE    •   ','#031224','#49ffff'],['   LIVE ON BROADWAY    ★    BOX OFFICE    ★   ','#e91525','#fff9ae'],['   MIDTOWN     +2.84     •     NYC     +1.25    •   ','#060c14','#7dffba']][id-24];
      back(data[1]);label(data[0],256,427,512,338,data[2]);break;
    }
    case 27:{
      back('#131313');rect(0,6,512,28,'#fff');label('Times Sq – 42 St',220,229,398,136);
      const routes='123NQR7',cols=['#ee2737','#ee2737','#ee2737','#fdd740','#fdd740','#fdd740','#ad38ab'];
      for(let i=0;i<7;i++){g.save();g.translate(45+65*i,363);g.scale(1,2.82);dot(0,0,29,cols[i]);label(routes[i],0,14,29,31,i>=3&&i<=5?'#17171b':'#fff');g.restore()}break;
    }
    case 28:{
      back('#020619','#090926');for(let i=0;i<200;i++){
        const h=14+rnd()*320;rect(i*2.56,256-h/2,1.9,h,'hsl('+(i*1.65+134)+',90%,58%)')
      }
      label('LIVE',256,336,390,169,'#fff',italic);break;
    }
    case 29:{
      back('#340066','#8a005d');for(let j=0;j<18;j++){
        g.beginPath();g.moveTo(-16,370-j*7);g.bezierCurveTo(155,560-j*39,339,-200+j*29,534,295-j*9);g.lineWidth=6;g.strokeStyle='hsl('+(180+7*j)+',100%,65%)';g.stroke();
      }
      label('WAVE',258,434,462,83,'#f6fbff',italic);break;
    }
    }
    if(id===6) {
      g.restore();g.save();g.translate(id%W*N,Math.floor(id/W)*N);g.scale(N/512,N/512);label('UPTOWN',256,471,471,94,'#17142d',italic);
    }
    g.restore();
  }
  const screenMap=new T.CanvasTexture(cv);screenMap.anisotropy=8;
  const material=new T.ShaderMaterial({
    uniforms:{screenMap:{value:screenMap},showTime:{value:0}},
    vertexShader:`attribute float broken;varying float damage;attribute vec2 display;varying vec2 params;varying vec2 tex;varying vec3 wpos;
    void main(){damage=broken;params=display;tex=uv;wpos=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float damage;uniform sampler2D screenMap;uniform float showTime;
    varying vec2 params;varying vec2 tex;varying vec3 wpos;
    void main(){
      vec2 p=tex;float slot=floor(params.x+.5);
      float d=distance(cameraPosition,wpos);float moving=step(23.5,slot)*(1.-step(26.5,slot));
      vec2 tile=vec2(mod(slot,6.),4.-floor(slot/6.));
      float t=showTime+params.y;
      float shine=smoothstep(.945,1.,sin(t*1.16-p.x*3.1-p.y*1.2));
      if(moving>.5)p.x+=showTime*.091;
      vec2 a=(tile+mix(vec2(.006),vec2(.994),vec2(fract(p.x),clamp(p.y,0.,1.))))/vec2(6.,5.);
      vec3 c=textureGrad(screenMap,a,dFdx(p)/vec2(6.,5.),dFdy(p)/vec2(6.,5.)).rgb;
      c*=1.056+.033*sin(t*1.632)+.03*shine;
      if(slot>27.5)c=mix(c,c.brg,.36+.36*sin(t*.93));
      c+=vec3(.071,.067,.052)*shine*(1.-moving);
      float leds=(1.-smoothstep(8.,47.,d))*max(0.,1.-fwidth(p.y)*267.);
      c*=1.-leds*.165*(.5+.5*sin(p.y*1600.));
      if(damage>0.){
        vec2 cell=floor(tex*vec2(14.,10.));
        float fault=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.545);
        if(fault<damage)c=vec3(.034,.043,.056);
        else c*=.52+.42*sin(showTime*19.+cell.y);
      }
      float f=1.-exp(-d*d*.000000069);gl_FragColor=vec4(mix(c,vec3(.68,.74,.84),f),1.);
    }`
  });
  const state={material,meshes:[],panels:[],clock:material.uniforms.showTime};
  squareResources.set(scene,state);
  if(updates)updates.push((t,p)=>{
    state.clock.value=t;
    if(p&&Number.isFinite(p.x)&&Number.isFinite(p.z)){
      const active=Math.hypot(p.x+154,p.z+1480)<3350;
      for(const m of state.meshes)m.visible=active;
    }
  });
  return state;
}

function buildTimesSquare(context,b) {
  const {scene,M,collider,trees,updates}=context,T=THREE;
  const resources=squareScreens(scene,updates),s=b.i===-1?1:-1,local=b.j+16;
  const X=d=>-154+s*d,Z=t=>b.z+t;
  const pos=[],uv=[],indices=[],display=[];
  const carbon=0x19232d,ink=0x10171f,brass=0xbd9049,silver=0xc9c7be,sky=0x6ac3df;
  const row=local*2+(s===1?1:0);
  const box=(d,y,t,w,h,l,col,k=-1,roof=null)=>M.box(X(d),y,Z(t),w,h,l,col,k,roof);
  const hosts=[],panels=[];
  const hit=(d,t,w,l,h)=>{
    const host=collider(X(d),Z(t),w,l,h);
    hosts.push(host);return host;
  };
  const pole=(d,y,t,r,h,col,k=-1)=>M.tube(X(d),y,Z(t),r,h,r,col,8,k);
  function billboard(points,y,h,id,tile=1){
    const pts=s===1?points:points.slice().reverse();
    let length=[0],total=0;
    for(let i=1;i<pts.length;i++){
      total+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);length.push(total);
    }
    const phase=row*7.36+y*.87+id;
    panels.push({start:pos.length/3,count:pts.length*2,low:y,high:y+h});
    for(let i=0;i<pts.length;i++){
      const n=pos.length/3,[d,t]=pts[i],v=tile*length[i]/total;
      pos.push(X(d),y,Z(t),X(d),y+h,Z(t));uv.push(v,0,v,1);display.push(id,phase,id,phase);
      if(i>0)indices.push(n-2,n,n+1,n-2,n+1,n-1);
    }
  }
  function frame(start,panel=panels[panels.length-1]){
    for(let i=start;i<M.v.length;i+=48)(M.signFrames??=new Map()).set(i,panel);
  }
  function side(d,a,end,y,h,id,tile=1) {
    const start=M.v.length;
    box(d+.237,y-.22,(a+end)/2,.46,h+.44,end-a+.46,carbon);
    billboard([[d-.016,a],[d-.016,end]],y,h,id,tile);frame(start);
  }
  function front(t,a,end,y,h,id,tile=1,dir=1){
    const start=M.v.length;
    box((a+end)/2,y-.22,t-.238*dir,end-a+.46,h+.44,.461,carbon);
    const pts=[[a,t+.018*dir],[end,t+.018*dir]];
    billboard(dir===1?pts:pts.reverse(),y,h,id,tile);frame(start);
  }
  function building(d1,d2,t1,t2,h,facade,store,cap=true) {
    const d=(d1+d2)/2,t=(t1+t2)/2,w=d2-d1,l=t2-t1;
    box(d,.19,t,w,4.851,l,0xffffff,store,carbon);
    box(d,5.041,t,w,h-5.041,l,0xffffff,facade,0x828a90);
    hit(d,t,w,l,h);
    box(d,h-.49,t,w+.29,.54,l+.34,facade<5?0x6a757e:0xa89d89);
    if(cap) {
      box(d,h,t,w*.57,2.22,l*.43,0x646d73,-1,0x989fa1);
      box(d-w*.19,h+2.24,t,w*.12,1.41,l*.22,0x94938a);
      for(let k=0;k<3;k++)box(d+w*.14,h+2.23,t+(k-1)*l*.12,w*.131,.23,l*.091,0x363d44);
    }
  }
  // Low projecting theater canopies have warm footlights and double-sided blade signs.
  function entrance(wall,a,end,headline,blade,light){
    const start=M.v.length,first=panels.length;
    const len=end-a,m=(end+a)*.5;
    box(wall-1.42,4.12,m,3.89,.52,len+.53,carbon);
    box(wall-1.42,4.023,m,3.89,.154,len+.42,0xffcd72,-6);
    side(wall-3.41,a,end,4.59,2.785,headline);
    front(end+.17,wall-3.32,wall+.326,4.59,2.785,headline);
    for(let j=0;j<2;j++)box(wall-3.31,4.185+3.339*j,m,.34,.127,len+.71,light,-6);
    for(let j=0;j<len;j+=.742)box(wall-3.439,4.363,a+j,.176,.144,.245,0xffecb1,-6);
    if(blade!==null){
      const h=blade===12?30.71:23.2;
      box(wall-2.06,7.338,end-1.49,4.37,h+.5,.975,ink);
      front(end-.929,wall-4.241,wall+.02,7.62,h,blade);
      front(end-2.044,wall-4.241,wall+.02,7.62,h,blade,1,-1);
      box(wall-4.264,7.495,end-1.49,.123,h,.996,light,-6);
    }
    for(let v=a+1.3;v<end;v+=3.92){
      box(wall-.085,.202,v,.484,4.021,.25,brass);
      box(wall-.385,.256,v,.074,3.739,.108,light,-6);
    }
    frame(start,panels[first]);
  }
  function wrap(a,y,h,id,tile=1) {
    const start=M.v.length;
    const pts=[[17.34,a]];
    for(let j=0;j<15;j++){
      const angle=Math.PI*.5*j/14;pts.push([30.37-13.03*Math.cos(angle),72.44+13.03*Math.sin(angle)]);
    }
    pts.push([52.36,85.47]);
    billboard(pts,y,h,id,tile);
    for(let j=1;j<pts.length;j++){
      const [d0,t0]=pts[j-1],[d1,t1]=pts[j];
      for(let v of [y-.31,y+h])M.quad([X(d0),v,Z(t0)],[X(d1),v,Z(t1)],
        [X(d1),v+.31,Z(t1)],[X(d0),v+.31,Z(t0)],ink);
      M.quad([X(d0),y+h,Z(t0)],[X(d1),y+h,Z(t1)],
        [X(43),y+h,Z(56)],[X(43),y+h,Z(56)],carbon);
    }
    frame(start);
  }
  // Secondary skyline. Regular mechanical floors and graduated crowns continue onto the
  // cross streets, while the larger media facades turn toward the square itself.
  const h=[204,148,166,229,123,189][row];
  building(87.6,137.3,16.67,85.27,h,[6,8,4,0,10,1][row],16+row);
  box(112.42,h,50.97,41.1,9.1,53.676,0xa3aab0,3,0x737d86);
  box(112.42,h+9.153,50.97,34.4,4.94,42.255,0x8a919b,-1,0xb6b1a2);
  for(let i=1;i<5;i++)box(112.42,h*i*.199,50.97,50.329,1.259,68.895,0x63707a);
  if(row===0||row===3||row===5){
    for(const d of [91.22,133.66])for(const t of [17.12,84.8])
      box(d,27.2,t,.449,h-21.95,.421,0xe7e4d7);
    pole(116,h+13.81,51.443,.727,21.86,0xadb2b4);
    pole(116,h+35.62,51.443,.32,9.936,0xf8eade);
    pole(116,h+45.556,51.443,.483,1.13,0xff3925,-6);
  }
  if(row!==1){
    building(55.594,86.95,16.221,50.18,[83,91,122,96,74,79][row],row%2?7:8,25+row%3);
    building(55.594,86.95,50.566,85.566,[112,99,82,134,106,119][row],row%2?4:12,18+row);
    front(85.93,56.1,86.255,6.75,18, [4,7,17,29,11,6][row]);
    front(85.933,56.1,86.255,25.36,3.4,24+row%3);
  }
  if(row===2) {
    // The ball-drop tower. The south elevation is a stack of screens with a
    // separate lightbox, a split service crown and a faceted illuminated sphere.
    building(17.765,48.07,17.55,85.17,91.65,1,27,false);
    building(48.528,55.032,17.55,85.17,73.2,4,19,false);
    box(32.91,91.641,54.21,25.68,8.41,51.076,0xb2b9be,2,0x6b717c);
    box(32.91,100.051,59.74,23.96,5.16,35.28,0x8e9ca3,1,0x828b92);
    for(const d of [17.798,48.011])box(d,.201,85.32,.494,94.38,.39,silver);
    for(const d of [18.42,47.456])box(d,6.24,85.977,.442,85.869,.45,0x5fdbff,-6);
    for(const [y,ht,id] of [[5.73,5.06,19],[11.28,23.58,0],[35.429,3.572,24],[39.48,22.911,3],
      [62.95,15.1,17],[78.54,13.168,16]])front(86.186,18.75,47.127,y,ht,id);
    front(80.223,20.48,45.404,92.55,6.984,22);
    for(const t of [22.7,50.69,77.83]){
      box(17.582,5.065,t,.619,86.88,.608,carbon);
      box(17.16,5.254,t,.26,86.657,.119,0xffc069,-6);
    }
    for(let i=0;i<3;i++){
      const a=18.15+i*22.228;
      side(17.08,a,a+21.693,10.78,25.03,[7,8,1][i]);
      side(17.08,a,a+21.693,40.173,28.37,[2,6,10][i]);
      side(17.08,a,a+21.693,69.07,18.906,[5,3,4][i]);
    }
    side(16.821,18.087,84.818,36.577,2.963,26,2);
    side(16.831,18.064,84.785,5.668,4.528,19,2);
    front(17.175,18.753,47.1,5.635,32.935,4,1,-1);
    front(17.174,18.753,47.1,39.27,6.38,19,1,-1);
    front(17.173,18.753,47.1,46.36,30.99,29,1,-1);
    box(32.977,105.163,68.322,14.226,2.53,13.01,carbon);
    pole(32.977,107.684,68.322,.55,16.692,silver);
    const r=4.366,cy=119.471;
    const globe=(u,v)=>[X(32.977+r*Math.cos(u)*Math.cos(v)),cy+r*Math.sin(v),Z(68.322+r*Math.sin(u)*Math.cos(v))];
    const colors=[0x6aeaff,0x9ae3ff,0xfafdff,0x5373fc,0xffc0ff,0xffe6ec];
    for(let k=0;k<8;k++)for(let j=0;j<16;j++){
      const a=j*Math.PI/8,ang=(k-4)*Math.PI/8;
      const p=globe(a,ang),q=globe(a+Math.PI/8,ang),r1=globe(a+Math.PI/8,ang+Math.PI/8),r2=globe(a,ang+Math.PI/8);
      M.quad(p,q,r1,r1,colors[(j+k*2)%6],-6);M.quad(p,r1,r2,r2,colors[(j*2+k+1)%6],-6);
    }
    const crown=hit(32.977,68.322,10,10,124.6);
    const tower=hosts.find(o=>o.h===91.65);
    tower.crown=crown;crown.tower=tower;
  } else if(row===1) {
    // Duffy Square: an open paved forecourt, the tiered red glass steps, ticket
    // windows beneath the landing, a subway entrance and café umbrellas.
    building(63.88,86.955,16.42,85.67,108.182,0,20);
    building(17.986,63.018,16.42,37.17,80.25,6,23);
    side(63.272,39.179,84.95,6.681,16.395,28);
    side(63.284,39.176,84.955,23.612,4.02,25);
    side(63.275,39.173,61.654,28.19,24.81,3);
    side(63.274,62.32,84.955,28.19,24.81,9);
    front(37.673,18.551,62.451,6.624,5.357,18);
    front(37.669,18.551,43.01,12.654,27.381,5);
    front(37.67,43.657,62.451,12.65,27.384,7);
    front(37.67,18.548,62.451,40.792,9.974,29);
    side(17.425,16.988,36.73,6.244,24.956,0);
    side(17.426,16.99,36.729,31.888,23.664,4);
    const c=34.746;
    for(let i=0;i<19;i++){
      const z=69.64-i*.889,y=.2+.324*i,w=18.12+i*.236;
      box(c,.2,z,w,y+.126,.903,0xb20022);
      box(c,y+.26,z,w+.024,.082,.901,i%2?0xf41a32:0xff2338,-6);
      box(c,y+.195,z+.463,w,.091,.064,0xff3746,-6);
      for(const sign of [-1,1]) {
        const d=c+sign*w*.5;
        box(d,y+.239,z,.095,1.147,.942,0x6896a0);
        box(d,y+1.381,z,.127,.055,.989,0xe5ecec);
      }
    }
    hit(c,61.671,21.33,16.77,6.6);
    box(c,.2,50.76,22.62,6.416,4.613,0x99101e);
    hit(c,50.76,22.62,4.613,6.72);
    front(48.196,23.952,45.38,3.018,3.154,20,1,-1);
    for(let i=0;i<6;i++)box(c-8.906+3.57*i,.991,48.386,3.19,1.742,.213,0x406074);
    side(23.176,48.763,53.004,1.132,4.847,20);
    for(let i=0;i<10;i++)pole(17.443,.191,40.67+i*4.835,.154,.879,0x858a90);
    for(let i=0;i<4;i++){
      const d=51.658+(i%2)*6.528,t=57.743+Math.floor(i/2)*10.963;
      pole(d,.195,t,.064,2.746,0x706d68);
      M.tube(X(d),2.459,Z(t),2.472,.733,.146,i%2?0xd4192f:0xff4f35,10);
      pole(d,.921,t,1.066,.082,0x8e8b88);
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2;box(d+1.579*Math.sin(a),.207,t+1.579*Math.cos(a),.629,.464,.682,0xbe2f27);
      }
    }
    // Ball-topped posts and a transit route panel on the avenue edge of the plaza.
    box(24.76,.207,79.444,10.323,.112,4.246,ink);
    for(const d of [19.699,29.821]){
      for(const t of [77.472,81.417]){
        pole(d,.21,t,.087,2.865,0x163d36);pole(d,3.066,t,.235,.328,0xe6f7dd,-6);
        M.tube(X(d),3.391,Z(t),.232,.176,.11,0x16a152,8,-6);
      }
    }
    for(const t of [77.369,81.522]){
      for(let i=0;i<24;i++)box(19.767+i*.435,.19,t,.049,1.079,.051,0x12312b);
      box(24.764,1.25,t,10.47,.083,.111,0x14392f);
    }
    front(81.551,19.678,29.84,1.399,1.64,27);
    hit(24.76,79.444,10.32,4.246,2.63);
    for(const [d,t] of [[60.02,44.22],[57.69,78.43]]){
      box(d,.191,t,3.5,.676,3.54,carbon);trees.push([X(d),Z(t),7.23]);
    }
  } else {
    const curved=row===3||row===4;
    const wall=curved?18.37:20.58,high=[78,0,0,98,91,82][row];
    building(wall,55.02,16.548,curved?72.378:85.403,high,[6,0,0,3,1,8][row],18+row);
    if(curved)building(30.38,55.02,72.385,84.833,high-16,2,22,false);
    const port=[18,19,20,21,22,23][row],blade=[13,14,12,15,12,14][row];
    entrance(wall,17.533,44.843,port,blade,[0xffbf5d,sky,sky,0xff55b4,0xffca66,0xff4b41][row]);
    if(curved){
      side(wall-.622,17.12,40.054,8.1,22.53,row===3?2:9);
      side(wall-.622,17.12,40.054,31.21,18.721,row===3?6:17);
      wrap(44.989,4.573,3.225,row===3?24:25,1.87);
      wrap(44.986,8.31,17.816,row===3?29:28);
      wrap(44.985,26.757,3.71,row===3?26:24,1.88);
      wrap(44.987,31.177,23.88,row===3?4:10);
      side(wall-.635,17.18,71.806,55.672,4.207,row===3?18:21);
      front(85.226,30.763,54.2,55.818,15.41,row===3?6:2);
      side(wall-.62,17.3,40.034,50.479,4.49,row===3?21:19);
    }else {
      const a=row===0;
      side(wall-.718,17.218,44.414,8.107,26.876,a?10:1);
      side(wall-.718,17.218,44.414,35.666,22.71,a?3:2);
      side(wall-.729,45.047,84.818,5.442,4.508,a?25:24);
      side(wall-.729,45.047,84.818,10.678,20.696,a?17:4);
      side(wall-.729,45.047,65.247,32.123,26.257,a?1:8);
      side(wall-.729,65.913,84.818,32.123,26.257,a?7:3);
      side(wall-.727,17.184,84.818,59.014,4.619,a?22:18);
      front(85.878,21.163,54.429,5.472,4.208,a?24:19);
      front(85.883,21.163,54.429,10.445,27.142,a?2:3);
      front(85.884,21.163,54.429,38.372,19.911,a?6:10);
      for(const d of [21.592,54.339])box(d,5.451,86.05,.183,53.605,.214,a?0xffcd57:0x83ceff,-6);
    }
    front(16.096,wall+.673,54.462,5.625,5.362,port,1,-1);
    front(16.092,wall+.673,54.462,11.65,24.513,[9,1,7,8,5,29][row],1,-1);
    front(16.092,wall+.673,54.462,36.921,19.651,[28,5,7,17,6,1][row],1,-1);
    for(let k=0;k<8;k++)box(57.359+3.85*k,4.16,85.825,.226,21.73,.289,0xeac783);
    for(let k=0;k<3;k++)box(36.917,high-3.17-k*3.64,16.244,35.179,.345,.314,silver);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('display',new T.Float32BufferAttribute(display,2));geo.setIndex(indices);geo.computeBoundingSphere();
  // Retain each sign's slice of the shared LED mesh, including curved ribbons.
  const broken=new T.Float32BufferAttribute(new Float32Array(pos.length/3),1);
  geo.setAttribute('broken',broken);
  for(const panel of panels){
    const {start,count}=panel;
    const points=pos.slice(start*3,(start+count)*3);
    function score(o){
      let sum=0;
      for(let i=0;i<points.length;i+=6){
        sum+=Math.hypot(Math.max(0,Math.abs(points[i]-o.x)-o.w),Math.max(0,Math.abs(points[i+2]-o.z)-o.d));
      }
      return sum/count+Math.max(0,panel.low-o.h);
    }
    const host=hosts.reduce((a,b)=>score(a)<=score(b)?a:b);
    Object.assign(panel,{host,points,position:geo.attributes.position,broken});
    (host.panels??=[]).push(panel);resources.panels.push(panel);
  }
  const mesh=new T.Mesh(geo,resources.material);mesh.name='Broadway • LED signs '+row;
  scene.add(mesh);resources.meshes.push(mesh);
}
