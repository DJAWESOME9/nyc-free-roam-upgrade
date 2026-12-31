// Two historic buildings in the Manhattan grid. All local dimensions are in metres.
function buildClassic({scene,M,collider,trees,breakable},b) {
  const T=THREE, pi=Math.PI, tau=pi*2, sin=Math.sin, cos=Math.cos;
  const X=b.x+77,Z=b.z+51,stone=0xd9caba,cream=0xe9decc,buff=0xc1ac96,
    shadow=0x8d7e70,patina=0x517b73,metal=0x28433f,glass=0x344852,black=0x242c2f;
  const box=(x,y,z,w,h,d,c,k=-1,roof=null)=>M.box(X+x,y,Z+z,w,h,d,c,k,roof);
  const flat=(x,y,z,w,d,c,k=-1)=>M.flat(X+x,y,Z+z,w,d,c,k);
  const post=(x,y,z,r,h,rt,col,n=10)=>M.tube(X+x,y,Z+z,r,h,rt,col,n);
  const pos=(x,y,z)=>[X+x,y,Z+z],q=(a,b,c,d,col,n=null)=>M.quad(a,b,c,d,col,-1,1,1,n);
  const solid=(x,z,w,d,h)=>collider(X+x,Z+z,w,d,h);
  // One draw call per illustration, independent of the number of repeated bays.
  function art(name,w,h,paint,cut=false) {
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const g=cv.getContext('2d');
    paint(g,w,h);
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    map.wrapS=T.RepeatWrapping;map.wrapT=T.ClampToEdgeWrapping;
    const p=[],uv=[],idx=[];
    function plane(a,b,c,d,u=0,v=1) {
      const n=p.length/3;
      p.push(...a,...b,...c,...d);idx.push(n,n+1,n+2,n,n+2,n+3);
      uv.push(u,0,v,0,v,1,u,1);
    }
    function front(x,y,z,w,h,tiles=1) {
      plane(pos(x-w/2,y,z),pos(x+w/2,y,z),pos(x+w/2,y+h,z),pos(x-w/2,y+h,z),0,tiles);
    }
    function finish() {
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map,alphaTest:cut?.42:0}));
      mesh.name=name;scene.add(mesh);
    }
    return {plane,front,finish};
  }
  function bench(x,z) {
    const ob=breakable(X+x,.19,Z+z,2.68,.73,1.075,8,M=>{
      for(const side of [-1,1])M.box(side*.93,0,0,.12,.51,.69,metal);
      for(let i=0;i<4;i++)M.box(0,.46,-.25+.165*i,2.68,.115,.129,0x8a5634);
      M.box(0,.79,.3,2.68,.285,.13,0x996344);
    });
    ob.bench={face:[0,-1],half:1.34,top:.575};
  }
  if(b.i===0) {
    // A circular prow tangent to two straight flank walls, with projecting belt courses.
    const r=3.55,cz=-28.17,tail=31.6,alpha=.292,arcSteps=12;
    const width=(r+sin(alpha)*(tail-cz))/cos(alpha);
    function profile(o=0) {
      const endX=width+o*(1+sin(alpha))/cos(alpha);
      const ring=[[-endX,tail+o],[endX,tail+o]];
      for(let i=0;i<=arcSteps;i++){
        const a=alpha+(pi-2*alpha)*i/arcSteps;
        ring.push([(r+o)*cos(a),cz-(r+o)*sin(a)]);
      }
      return ring;
    }
    const pt=([x,z],y)=>pos(x,y,z);
    function course(y,h,lower,upper,col,cap=col) {
      const lo=profile(lower),hi=profile(upper);
      for(let i=0;i<lo.length;i++){
        const j=(i+1)%lo.length;
        q(pt(lo[i],y),pt(lo[j],y),pt(hi[j],y+h),pt(hi[i],y+h),col);
        q(pt(hi[i],y+h),pt(hi[j],y+h),pos(0,y+h,5),pos(0,y+h,5),cap,[0,1,0]);
        if(lower>.02)q(pt(lo[j],y),pt(lo[i],y),pos(0,y,5),pos(0,y,5),shadow,[0,-1,0]);
      }
    }
    course(.19,84.81,-.075,-.075,0xbba78d,0x726d65);
    // Bay-by-bay terra-cotta ornament, stone joints, recessed sash windows and shopfronts.
    let state=1902;
    const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
    const facade=art('Flatiron · limestone, terra cotta and sash windows',768,2048,(g,w,h)=>{
      function rect(x,y,a,b,c){g.fillStyle=c;g.fillRect(x,y,a,b);}
      function disc(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill();}
      function grad(x,y,w,h,a,b){
        const fill=g.createLinearGradient(x,y,x+w*.22,y+h);fill.addColorStop(0,a);fill.addColorStop(1,b);return fill;
      }
      const wall='#cbb69d',high='#efdfc3',dim='#806952',recess='#5f5244';
      rect(0,0,w,h,wall);
      for(let j=0;j<132;j++)for(let i=-1;i<12;i++){
        const x=70*i+j%2*35,y=j*15.55;
        rect(x,y,69,14.8,'rgba(255,251,232,'+(.04+rnd()*.22)+')');
        rect(x,y+14.8,70,.8,'rgba(44,27,21,.16)');
      }
      for(let f=0;f<22;f++)for(let i=0;i<8;i++){
        const x=i*96,top=f*92,formal=f<=3||f>=18;
        const tx=x+(formal?15:18),ww=formal?66:60,y=top+13;
        if(f===21){
          rect(x,top,96,116,'#ac9b89');rect(x+5,top+4,86,112,'#645848');
          rect(x+9,top+11,78,102,grad(x,top,78,102,'#172229','#536566'));
          rect(x+8,top+9,80,12,'#e8c68e');rect(x+8,top+30,80,5,'#262b29');
          for(let j=0;j<3;j++)rect(x+9+j*38,top+18,3,97,'#292e2c');
          for(let j=0;j<6;j++){
            const a=x+13+j*11.5,b=top+65+rnd()*22;
            rect(a,b,8,top+104-b,['#cf9e65','#71533c','#e2d9b7','#573932'][j%4]);
          }
          rect(x+7,top+101,82,13,'#342f2a');continue;
        }
        if(formal){
          rect(x+3,top,7,92,dim);rect(x,top,5,92,high);rect(x+8,top,4,92,wall);
          rect(x+87,top,6,92,high);rect(x+94,top,2,92,dim);
          for(const dx of [3,87]){rect(x+dx-4,top+3,14,6,high);rect(x+dx-3,top+9,13,2,dim);}
        }
        rect(tx-4,y-5,ww+8,72,'#a48c70');rect(tx-2,y-3,ww+4,68,high);
        rect(tx,y,ww,63,recess);rect(tx+3,y+3,ww-6,57,'#262b2b');
        const lit=rnd()<.07;
        const colors=lit?['#d69c53','#fff2b0']:rnd()>.5?['#24313b','#6a7b7e']:['#202a2c','#4b5c65'];
        for(let j=0;j<2;j++){
          const a=tx+5+j*(ww/2-3),b=ww/2-6;
          rect(a,y+4,b,54,grad(a,y,b,54,...colors));
          if(rnd()<.5)rect(a,y+4,b,4+Math.floor(rnd()*29),rnd()<.5?'#b8ae99':'#857c6d');
          rect(a,y+28,b,3,'#283030');rect(a+1,y+31,b-2,1,'#9c9588');
          rect(a+1,y+5,2,51,'rgba(232,246,250,.34)');
        }
        rect(tx-4,y+62,ww+8,7,dim);rect(tx-6,y+62,ww+12,4,high);
        rect(tx-5,y-7,ww+10,5,dim);rect(tx-7,y-9,ww+14,4,high);
        if(f===1||f===18||f===19){
          g.beginPath();g.arc(x+48,y+24,32,pi,tau);g.strokeStyle='#d8b889';g.lineWidth=6;g.stroke();
          g.strokeStyle=high;g.lineWidth=2;g.stroke();
          rect(x+43,y-10,10,13,'#e4cca6');
        }
        if(f<=3||f>=17||f===8||f===12){
          for(let n=0;n<5;n++){
            disc(x+18+n*15,top+87,5.4,dim);disc(x+18+n*15,top+86,4.2,high);disc(x+18+n*15,top+86,1.8,'#c1a688');
          }
        }else{
          rect(tx+3,top+83,ww-6,5,'#b1987c');
          rect(tx+5,top+84,ww-10,3,'#e0c8a8');
        }
      }
    });
    const outline=profile(0);
    for(let i=0;i<outline.length;i++){
      const j=(i+1)%outline.length,a=outline[i],d=outline[j];
      const arc=i>=2&&i<outline.length-1;
      const u0=arc?(i-2)*3/(arcSteps*8):0,u1=arc?(i-1)*3/(arcSteps*8):i===0?12/8:18/8;
      facade.plane(pt(a,.22),pt(d,.22),pt(d,85),pt(a,85),u0,u1);
      if(!arc){
        const count=i===0?12:18;
        for(let h=0;h<=count;h++){
          const t=h/count,x=a[0]+(d[0]-a[0])*t,z=a[1]+(d[1]-a[1])*t;
          const h0=h%3?70.3:13.07;
          post(x,h0,z,h%3?.17:.21,81.6-h0,.17,0xe2caa6,5);
          post(x,.2,z,.39,5.35,.32,0xdbc7aa,6);
          post(x,5.55,z,.44,.48,.49,cream,6);
        }
      }
    }
    facade.finish();
    for(const [y,h,lo,hi,c] of [[.2,.38,.13,.15,shadow],[5.12,.34,.2,.53,buff],[5.46,.22,.58,.66,cream],
      [12.52,.32,.22,.47,buff],[12.84,.32,.52,.65,cream],[13.16,.17,.66,.67,shadow],[17.05,.28,.2,.31,cream],
      [32.44,.19,.09,.26,buff],[47.63,.21,.14,.32,cream],[63.03,.32,.23,.64,buff],[63.35,.27,.64,.71,cream],
      [67.22,.19,.18,.25,buff],[70.36,.42,.28,.54,stone],[78.02,.24,.21,.34,cream],[81.71,.48,.28,.64,buff],
      [82.19,.45,.64,1,cream],[82.64,.38,1.11,1.17,0x78857b],[84.44,.28,.32,.75,buff],[84.72,.66,.75,1.35,patina],
      [85.38,.47,1.35,1.52,0x789088],[85.85,.29,1.55,1.55,0x546964]])course(y,h,lo,hi,c);
    course(86.14,.11,-.08,-.08,0x77756d,0x88867c);
    box(0,86.26,12,11,2.2,12,0x8e8b82,-1,0xa19d92);
    for(const s of [-1,1]){
      box(7.3*s,86.28,21,4.6,1.1,6,0x6c706f);
      for(let h=0;h<2;h++)post(7.3*s,87.39,19.6+h*2.8,1.02,.13,1.03,0x272f31,10);
    }
    // Rounded tip entrance, bronze transom and a band of gold lettering.
    const title=art('Flatiron · bronze marquee',1024,160,(g,w,h)=>{
      g.fillStyle='#283633';g.fillRect(0,0,w,h);g.strokeStyle='#cfb375';g.lineWidth=5;g.strokeRect(8,8,w-16,h-16);
      g.textAlign='center';g.font='bold 87px Georgia,serif';g.fillStyle='#f9e0a3';g.fillText('F L A T I R O N',w/2,111,930);
    });
    for(let i=3;i<9;i++){
      const a=profile(.39)[i+2],d=profile(.39)[i+3];
      title.plane(pt(a,4.24),pt(d,4.24),pt(d,5.08),pt(a,5.08),(i-3)/6,(i-2)/6);
    }
    title.finish();
    for(let i=0;i<28;i++){
      const dz=tail-cz+r,z0=cz-r+i*dz/28,z1=z0+dz/28;
      const hw=z1<cz-r*sin(alpha)?Math.sqrt(Math.max(.01,r*r-(z1-cz)**2)):(r+(z1-cz)*sin(alpha))/cos(alpha);
      solid(0,(z0+z1)/2,hw*2,dz/28,86.14);
    }
    // Paved pedestrian wedges, tree pits, benches and café parasols.
    for(const s of [-1,1]){
      const A=pos(s*11,.218,-33.5),B=pos(s*59,.218,-33.5),C=pos(s*59,.218,33.5),D=pos(s*30,.218,33.5);
      q(A,B,C,D,0xb6a999,[0,1,0]);
      for(let j=0;j<5;j++){
        const x=s*(23.4+3.9*j),z=-26+j*13.4;
        flat(x,.232,z,3.85,3.85,0x696558);flat(x,.247,z,3.32,3.32,0x535d39);
        trees.push([X+x,Z+z,6.8+(j%3)*1.19]);bench(x+s*4.1,z);
      }
      for(let j=0;j<3;j++){
        const x=s*49,z=-21+21*j;
        post(x,.21,z,.078,3.06,.075,metal,6);
        post(x,2.66,z,3.35,.88,.21,s>0?0x315c54:0x99654c,8);
        post(x,.19,z,.2,.97,.18,metal,6);post(x,1.16,z,1.16,.12,1.16,buff,10);
      }
    }
    return;
  }
  // Grand Central: a vaulted concourse set behind the south elevation on 42nd Street.
  const front=26.5;
  solid(0,-1.6,116,60.6,29.3);solid(0,28.75,67,5,32.12);solid(0,-2.4,63,44,37.3);solid(0,29,22,6,43);
  box(0,.19,-2.6,116,25.18,57.8,0xcabca9,11,0x877e70);
  box(0,25.37,-2.7,117.5,1.47,58.9,cream,-1,0x827d71);
  box(0,26.84,-2.7,114.7,1.74,56,stone,-1,0x8a8174);
  box(0,.19,front-.76,114.8,26.81,1.46,stone);
  box(0,1,26.3,116,1.08,2,shadow);
  box(0,.2,25.47,68,29.71,4.82,0xd6c7b1);
  // The copper-clad barrel roof follows the vault of the main waiting room.
  const roofPoint=(a,z,lift=0)=>pos((31.7+lift)*sin(a),28.37+(8.84+lift)*cos(a),z);
  for(let j=0;j<28;j++){
    const a=-pi/2+j*pi/28,d=a+pi/28;
    q(roofPoint(a,23.5),roofPoint(d,23.5),roofPoint(d,-25),roofPoint(a,-25),j%2?0x728d85:0x84988d);
    for(const z of [-25,23.5])q(pos(0,28.37,z),roofPoint(a,z),roofPoint(d,z),pos(0,28.37,z),buff,[0,0,z>0?1:-1]);
    for(let r=-24;r<24;r+=6)q(roofPoint(a,r,.08),roofPoint(d,r,.08),roofPoint(d,r-.22,.08),roofPoint(a,r-.22,.08),patina,[0,1,0]);
  }
  box(0,37.17,-1,9.6,.9,43.7,metal,-1,patina);
  for(let i=-8;i<=8;i++)box(0,38.07,-1+2.47*i,9.68,.08,.18,cream);
  for(const s of [-1,1]){
    box(s*44.5,28.58,-3,17.15,.85,40,shadow,-1,0x7b756c);
    for(let j=0;j<4;j++){
      box(s*44.5,29.43,-16+j*8.4,12.3,.68,5.7,patina,-1,glass);
      for(let k=-2;k<=2;k++)box(s*44.5+k*2.33,30.12,-16+j*8.4,.16,.16,5.74,0x84a094);
    }
  }
  // A multipane arched window with brass muntins, a radial fanlight and reflected sky.
  const windowArt=art('Grand Central · three arched windows',640,800,(g,w,h)=>{
    g.fillStyle='#cfbeaa';g.fillRect(0,0,w,h);
    const R=304,C=320,Y=325;
    g.beginPath();g.moveTo(C-R,h);g.lineTo(C-R,Y);g.arc(C,Y,R,pi,tau);g.lineTo(C+R,h);g.closePath();g.clip();
    const tone=g.createLinearGradient(0,0,w*.37,h);tone.addColorStop(0,'#7899a0');tone.addColorStop(.62,'#364e55');tone.addColorStop(1,'#17282d');
    g.fillStyle=tone;g.fillRect(0,0,w,h);
    for(let i=0;i<9;i++){
      g.fillStyle=i%2?'rgba(245,244,222,.105)':'rgba(0,31,38,.098)';
      g.fillRect(C-R+i*2*R/9,0,2*R/9,h);
    }
    function line(a,b,x,y,r,col){
      g.strokeStyle=col;g.lineWidth=r;g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke();
    }
    for(let j=0;j<=18;j++){
      const x=C-R+2*R*j/18;
      line(x,Y,x,h,4,'#1c2c2b');line(x+2,Y,x+2,h,1,'#b0a693');
    }
    for(let j=0;j<13;j++)line(0,Y+j*41,w,Y+j*41,4,'#162727');
    for(let i=0;i<21;i++){
      const a=pi*i/20;line(C,Y,C+R*cos(a),Y-R*sin(a),5,'#1b2d2c');
    }
    for(const r of [48,99,147,205,252,299]){
      g.beginPath();g.arc(C,Y,r,pi,tau);g.lineWidth=r===99||r===299?11:4;g.strokeStyle='#162928';g.stroke();
    }
    for(const j of [0,3,6,9,12,15,18]){
      const x=C-R+R*j/9;
      line(x,Y,x,h,13,'#132626');line(x+5,Y,x+5,h,2,'#bdb79c');
    }
    for(const y of [Y,Y+162,Y+324]){
      line(0,y,w,y,18,'#162727');line(0,y+8,w,y+8,2,'#a5a792');
    }
  });
  function arch(x,z,base,r1,r2,c) {
    for(let j=0;j<24;j++){
      const u=j*pi/24,v=(j+1)*pi/24;
      const arc=(a,r)=>pos(x+r*cos(a),base+r*sin(a),z);
      q(arc(u,r1),arc(u,r2),arc(v,r2),arc(v,r1),j%2?c:stone,[0,0,1]);
    }
  }
  for(const x of [-20,0,20]){
    const y=8.59,depth=28.02;
    windowArt.front(x,y,depth,15.53,18.15);
    arch(x,28.15,19.36,7.46,8.38,cream);arch(x,28.22,19.36,7.18,7.43,shadow);
    box(x,26.12,28.37,1.4,1.94,1.15,cream);
    for(const side of [-1,1]) {
      box(x+side*7.83,8.28,28.16,.94,11.23,.92,cream);
      box(x+side*7.83,18.76,28.5,1.43,.67,1.02,buff);
      box(x+side*5.11,8.55,28.2,.22,10.97,.22,metal);
      box(x+side*2.55,8.55,28.2,.22,10.97,.22,metal);
    }
    box(x,18.99,28.24,15.47,.36,.48,metal);
  }
  windowArt.finish();
  for(const x of [-30,-10,10,30]){
    for(const side of [-1,1]){
      const a=x+side*1.23;
      box(a,.19,28.21,2.6,7.68,3.89,buff);
      box(a,7.87,28.84,2.63,.77,3.43,cream);
      post(a,8.64,29.36,1.245,.59,1.17,cream,14);
      post(a,9.23,29.36,1.086,16.94,.91,0xe9dcc9,16);
      for(let j=-3;j<=3;j++){
        const an=j*.43;
        post(a+sin(an)*.98,9.27,29.36+cos(an)*.98,.066,16.52,.04,0xdfd0bc,4);
      }
      post(a,26.17,29.36,1,1.21,1.48,stone,12);
      box(a,27.38,29.36,2.98,.71,2.9,cream);
      for(const d of [-1,1])post(a+d*.98,26.42,30.25,.29,.88,.4,buff,8);
    }
  }
  box(0,7.47,28.21,68,.45,3.19,cream);box(0,7.92,28.61,68.7,.5,3.41,buff);
  box(0,28.09,27.82,68.75,.63,7.2,cream);box(0,28.72,28.65,69.57,1.94,6.03,stone);
  box(0,30.66,28.61,70.14,.4,6.95,shadow);box(0,31.06,28.61,70.84,.55,7.74,cream);
  box(0,31.61,28.5,69.17,.51,6.9,stone);
  const carved=art('Grand Central · stone inscription',2048,96,(g,w,h)=>{
    g.textAlign='center';g.textBaseline='middle';g.font='bold 71px Georgia,serif';
    const str='G R A N D   C E N T R A L   T E R M I N A L';
    g.fillStyle='#fef4d7';g.fillText(str,w/2+2,h/2+3,w-42);g.fillStyle='#665647';g.fillText(str,w/2,h/2,w-42);
  },true);
  carved.front(0,28.81,31.73,43.1,1.72);carved.finish();
  for(const s of [-1,1]){
    const x=s*45.48;
    box(x,25.17,26.49,24,1.38,2.66,buff);box(x,26.55,26.54,24.32,.74,3.22,cream);
    for(let j=0;j<4;j++){
      const a=s*(36.62+j*5.86);
      for(let m=0;m<3;m++){
        const y=8.06+m*5.72;
        box(a,y,26.53,3.87,4.6,.33,shadow);box(a,y+.19,26.72,3.29,4.24,.2,glass);
        box(a,y+.14,26.9,.15,4.29,.17,metal);box(a,y+2.22,26.9,3.31,.15,.17,metal);
        box(a,y-.04,26.73,4.11,.24,.65,cream);
      }
      box(a+2.36,7.9,26.39,.8,17.62,1.01,cream);
    }
    box(x,.22,26.57,23.76,7.4,1.51,buff);
    for(let j=0;j<4;j++){
      const u=s*(36.5+j*5.77);
      box(u,.38,27.41,4.28,6.51,.31,metal);
      box(u,.57,27.6,3.97,5.96,.2,glass);box(u,.57,27.72,.19,6.26,.11,metal);
      box(u,4.52,27.73,4.22,.21,.14,metal);
    }
    bench(s*43,32.2);bench(s*51,32.2);
    trees.push([X+s*56.37,Z+31.57,6.52]);
    post(s*32,31.69,27.71,.29,5.07,.168,patina,8);
  }
  const entry=art('Grand Central · doors and brass entrance signs',1024,384,(g,w,h)=>{
    g.fillStyle='#1c3531';g.fillRect(0,0,w,h);
    for(let i=0;i<8;i++){
      const x=i*128;g.fillStyle='#ae9060';g.fillRect(x+5,89,118,290);g.fillStyle='#273732';g.fillRect(x+9,93,110,282);
      const grd=g.createLinearGradient(x,98,x+72,335);grd.addColorStop(0,'#854923');grd.addColorStop(.21,'#edbf6e');grd.addColorStop(.45,'#3d4941');grd.addColorStop(1,'#1e2e2e');
      g.fillStyle=grd;g.fillRect(x+14,102,100,217);g.fillStyle='#c2a877';g.fillRect(x+16,198,96,5);g.fillRect(x+62,102,5,95);
      g.fillRect(x+(i%2?24:97),239,6,55);g.fillRect(x+14,327,100,39);
    }
    g.strokeStyle='#bba06b';g.lineWidth=3;g.strokeRect(6,6,w-12,74);g.fillStyle='#f8de9f';
    g.font='bold 47px Georgia,serif';g.textAlign='center';g.fillText('G R A N D   C E N T R A L',512,59);
  });
  for(const x of [-20,0,20]){
    box(x,.2,28.13,14.87,6.99,.74,stone);
    entry.front(x,.24,28.54,14.53,5.83);
    box(x,6.12,30.45,15.76,.52,5.91,metal);box(x,6.64,30.41,15.9,.14,6.04,patina);
    box(x,6.28,33.47,15.81,.07,.12,0xc1a16c);
    for(let i=-3;i<=3;i++)box(x+i*2.28,5.92,30.32,.13,.23,5.93,0x263b37);
  }
  entry.finish();
  // The central Tiffany-style clock, set in a sculptural group above the entablature.
  const clock=art('Grand Central · clock',512,512,(g,w,h)=>{
    const cx=w/2,cy=h/2;
    function circle(r,c){g.fillStyle=c;g.beginPath();g.arc(cx,cy,r,0,tau);g.fill();}
    circle(255,'#33534a');circle(240,'#ae995f');circle(232,'#263c37');circle(216,'#f5ecd2');
    g.translate(cx,cy);g.fillStyle='#283532';g.textAlign='center';g.textBaseline='middle';g.font='bold 45px Georgia,serif';
    for(let j=0;j<60;j++){
      g.save();g.rotate(j*pi/30);g.fillRect(-2,-210,4,j%5?9:17);g.restore();
    }
    const signs=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    for(let j=0;j<12;j++){const a=j*pi/6;g.fillText(signs[j],sin(a)*163,-cos(a)*163,77);}
    function hand(a,l,w){g.save();g.rotate(a);g.beginPath();g.moveTo(-w,19);g.lineTo(0,-l);g.lineTo(w,19);g.closePath();g.fill();g.restore();}
    hand(-.97,122,15);hand(.94,179,10);g.beginPath();g.arc(0,0,13,0,tau);g.fill();
  },true);
  const cy=34.33,cz=32.45;
  clock.front(0,cy-2.92,cz+.26,5.84,5.84);clock.finish();
  for(let i=0;i<32;i++){
    const a=tau*i/32,d=tau*(i+1)/32;
    const P=(a,r,z)=>pos(cos(a)*r,cy+r*sin(a),z);
    q(P(a,3.2,cz+.08),P(d,3.2,cz+.08),P(d,3.2,cz-2.3),P(a,3.2,cz-2.3),shadow);
    q(P(a,2.78,cz+.14),P(a,3.19,cz+.14),P(d,3.19,cz+.14),P(d,2.78,cz+.14),cream,[0,0,1]);
  }
  // The three allegorical figures are merged into the surrounding stonework.
  function sculpture(geo,c) {
    const ps=geo.attributes.position,idx=geo.index.array;
    const P=i=>pos(ps.getX(i),ps.getY(i),ps.getZ(i));
    for(let i=0;i<idx.length;i+=3){
      const a=P(idx[i]),d=P(idx[i+1]),e=P(idx[i+2]);q(a,d,e,e,c);
    }geo.dispose();
  }
  function ell(x,y,z,w,h,d,c,angle=0){
    sculpture(new T.SphereGeometry(1,8,5).scale(w,h,d).rotateZ(angle).translate(x,y,z),c);
  }
  function limb(a,d,r,rt,c) {
    const p0=new T.Vector3(...a),p1=new T.Vector3(...d),v=p1.clone().sub(p0),center=p0.lerp(p1,.5);
    const m=new T.CylinderGeometry(rt,r,v.length(),6);
    m.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
    sculpture(m.translate(center.x,center.y,center.z),c);
  }
  ell(0,36.85,30.63,2.53,.61,1.17,buff);
  for(const s of [-1,1]){
    ell(s*6.48,32.48,30.67,4.89,.64,1.16,buff);
    ell(s*5.07,34.37,30.91,.94,1.72,.73,stone,-s*.43);
    ell(s*5.86,36.02,30.86,.56,.67,.63,cream);
    limb([s*5.2,35.23,30.73],[s*3.01,35.57,31.22],.39,.22,cream);
    limb([s*5.67,34.93,30.84],[s*7.63,33.31,30.76],.4,.26,stone);
    limb([s*4.77,33.24,30.95],[s*7.55,33.81,31.06],.74,.58,cream);
    limb([s*7.54,33.77,31.06],[s*9.56,32.45,31.22],.55,.31,stone);
    limb([s*.67,39.91,30.06],[s*1.46,37.15,30.51],.62,.34,stone);
    limb([s*.74,41.07,30.19],[s*2.18,40.14-s*.48,30.41],.41,.34,cream);
    limb([s*2.18,40.14-s*.48,30.41],[s*3.04,40.16-s*1.03,30.53],.34,.17,stone);
    limb([s*.36,42.66,30.2],[s*1.3,43.39,30.26],.29,.03,cream);
  }
  ell(0,40.41,30.19,1.06,1.33,.68,cream,-.11);ell(0,42.11,30.26,.57,.76,.58,stone);
  ell(0,42.54,30.24,.73,.36,.63,cream);
}
