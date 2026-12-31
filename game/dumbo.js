'use strict';
// Brooklyn waterfront. Offsets within each block are measured from its northwest corner.
function buildDumbo({scene,M,collider,trees,updates,breakable},b){
  const {i,j,x:X,z:Z}=b,local=seeded(i*403+j*5053),tau=Math.PI*2;
  const {cos,sin,abs}=Math,iron=0x343739,coal=0x232829,cream=0xf0dfbd,limestone=0xbda68b,red=0xb32e26,gold=0xe6aa47;
  const block=new T.Group();block.name='DUMBO · '+i+' / '+j;block.position.set(X,0,Z);scene.add(block);
  const box=(x,y,z,w,h,d,col,k=-1,roof=null)=>M.box(X+x,y,Z+z,w,h,d,col,k,roof);
  const tile=(x,y,z,w,d,col,k=-1)=>M.flat(X+x,y,Z+z,w,d,col,k);
  const tube=(x,y,z,r,h,R,col,n=10,k=-1)=>M.tube(X+x,y,Z+z,r,h,R,col,n,k);
  const pt=([x,y,z])=>[X+x,y,Z+z];
  const quad=(a,b,c,d,col,k=-1)=>M.quad(pt(a),pt(b),pt(c),pt(d),col,k);
  const solid=(x,z,w,d,h)=>collider(X+x,Z+z,w,d,h);
  const tree=(x,z,h)=>{trees.push([X+x,Z+z,h]);solid(x,z,.38,.38,h*.68);};
  function stroke(a,b,width,col,k=-1){
    const half=width/2,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz)||1;
    const side=(p,t)=>[p[0]+t*half*dy/len,p[1]-t*half*dx/len,p[2]],depth=(p,t)=>[p[0],p[1]+t*half*dz/len,p[2]-t*half*dy/len];
    quad(side(a,-1),side(a,1),side(b,1),side(b,-1),col,k);
    quad(depth(a,-1),depth(b,-1),depth(b,1),depth(a,1),col,k);
  }
  // Use a single, varying group of 16 arched window bays across the historic lofts.
  function loftTexture(){
    if(buildDumbo.loft)return buildDumbo.loft;
    const rand=seeded(3918),c=document.createElement('canvas');c.width=c.height=1024;
    const g=c.getContext('2d');
    g.fillStyle='#86503c';g.fillRect(0,0,1024,1024);
    for(let y=0;y<128;y++)for(let x=-1;x<48;x++){
      const f=rand()*35;g.fillStyle='rgb('+(143+f)+','+(70+f*.78)+','+(43+f*.65)+')';
      g.fillRect(x*22+(y%2)*11,y*8,21,7);
      g.fillStyle='rgba(255,234,191,.21)';g.fillRect(x*22+(y%2)*11,y*8,21,.85);
    }
    for(let q=0;q<16;q++){
      g.save();g.translate(q%4*256,Math.floor(q/4)*256);
      const arch=()=>{g.beginPath();g.moveTo(36,219);g.lineTo(36,49);g.quadraticCurveTo(128,-3,220,49);g.lineTo(220,219);g.closePath();};
      arch();g.strokeStyle='#683627';g.lineWidth=13;g.stroke();
      for(let p=0;p<18;p++){
        const u=p/17;
        g.save();g.translate(35+185*u,42-101*u*(1-u));g.rotate((u-.5)*.77);
        g.fillStyle=p%2?'#cb8559':'#b87149';g.fillRect(-4,-8,9,15);g.restore();
      }
      g.save();arch();g.clip();g.fillStyle='#15202a';g.fillRect(26,16,210,215);
      const light=rand()<.1;
      for(let a=0;a<5;a++)for(let v=0;v<5;v++){
        const f=rand()*17+26-v*5;
        g.fillStyle=light?'#e4b073':'rgb('+(36+f)+','+(55+f)+','+(63+f)+')';
        g.fillRect(41+a*35.4,23+v*38,32.5,35.5);
        g.fillStyle='rgba(203,223,229,.34)';g.fillRect(41+a*35.4,23+v*38,32.5,1.5);
      }
      if(rand()<.35){g.fillStyle='rgba(202,178,153,.53)';g.fillRect(40,28,174,28+rand()*65);}
      g.fillStyle='#222426';g.fillRect(35,94,186,6);g.fillRect(35,171,186,5);
      const shade=g.createLinearGradient(0,19,0,88);shade.addColorStop(0,'rgba(0,0,0,.72)');shade.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=shade;g.fillRect(28,18,200,80);
      g.restore();g.fillStyle='rgba(37,18,10,.49)';g.fillRect(27,228,201,9);
      g.fillStyle='#a8886d';g.fillRect(26,219,204,9);g.fillStyle='#d2b69a';g.fillRect(26,218,204,3);
      g.restore();
    }
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
    return buildDumbo.loft=tex;
  }
  function plaque(x,y,z,w,h,heading,caption,bg,fg,rot=0,clock=false){
    const cv=document.createElement('canvas');cv.width=clock?512:1024;cv.height=clock?512:256;
    const g=cv.getContext('2d');g.textAlign='center';g.textBaseline='middle';
    if(clock){
      g.translate(256,256);g.fillStyle='#f5e7c9';g.fillRect(-256,-256,512,512);
      const dial=(r,col,s)=>{g.strokeStyle=col;g.lineWidth=s;g.beginPath();g.arc(0,0,r,0,tau);g.stroke();};
      dial(236,'#312d29',27);dial(213,'#98846d',6);dial(144,'#8d826d',4);
      for(let k=0;k<60;k++){
        g.fillStyle='#252a29';g.fillRect(k%5?-2:-7,-209,k%5?4:14,k%5?9:53);g.rotate(tau/60);
      }
      g.save();g.rotate(-1.05);g.fillRect(-9,-122,18,142);g.restore();
      g.rotate(.8);g.fillRect(-6,-183,12,211);dial(12,'#262421',16);
    }else{
      g.fillStyle=bg;g.fillRect(0,0,1024,256);g.fillStyle=fg;
      g.strokeStyle=fg;g.lineWidth=3;g.strokeRect(10,10,1004,236);
      g.font='900 '+(caption?146:177)+'px Georgia, serif';g.fillText(heading,512,caption?100:135,956);
      if(caption){g.font='700 37px Arial, sans-serif';g.fillText(caption,512,205,950);}
      for(let n=0;n<2800;n++){g.fillStyle=n%2?'#34150826':'#fffbe320';g.fillRect(local()*1024,local()*256,local()*5,local()*3);}
    }
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map}));p.rotation.y=rot;p.position.set(x,y,z);block.add(p);return p;
  }
  function bench(x,z,side){
    const ob=breakable(X+x,.2,Z+z,.65,2.27,1.03,8,M=>{
      for(const d of [-.87,.87]){
        M.box(side*.12,.005,d,.11,.975,.085,iron);
        M.box(-side*.2,0,d,.11,.49,.085,iron);
        M.box(0,.585,d,.595,.075,.09,iron);
      }
      for(let n=0;n<5;n++)M.box(-.23+n*.115,.42,0,.095,.076,2.27,0x995935);
      for(let n=0;n<3;n++)M.box(side*.206,.608+n*.141,0,.077,.12,2.27,0xaa653d);
    });
    ob.bench={face:[-side,0],half:1.13,top:.47};
  }
  function lamp(x,z){
    tube(x,.19,z,.22,.52,.154,iron,7);tube(x,.71,z,.099,3.1,.066,iron,7);
    tube(x,3.8,z,.268,.14,.184,iron,8);
    tube(x,3.94,z,.183,.45,.291,0xffe1a2,8,-6);tube(x,4.39,z,.339,.28,.03,iron,8);
    solid(x,z,.24,.24,4.67);
  }
  function umbrella(x,z,col){
    tube(x,.19,z,.072,2.62,.067,iron,8);tube(x,.87,z,.759,.1,.756,0xaf7351,12);
    for(let n=0;n<12;n++){
      const pt=(a,r,h)=>[x+r*cos(a*tau/12),h,z+r*sin(a*tau/12)];
      quad(pt(n+1,1.88,2.47),pt(n,1.88,2.47),[x,3.12,z],[x,3.12,z],n%2?cream:col);
      quad(pt(n+1,1.88,2.34),pt(n,1.88,2.34),pt(n,1.88,2.47),pt(n+1,1.88,2.47),n%2?cream:col);
    }
    for(let d of [-1,1]){
      box(x,.62,z+d*1.05,.7,.1,.58,0xb77842);box(x,.2,z+d*1.05,.15,.42,.15,coal);
      box(x,.713,z+d*1.29,.73,.516,.084,0x925e3b);
    }
    solid(x,z,1.57,2.64,1.29);
  }
  function tank(x,y,z){
    for(let s of [-1,1])for(let q of [-1,1]){
      box(x+s*1.83,y,z+q*1.83,.197,3.23,.197,iron);
      stroke([x+s*1.83,y,z+q*1.83],[x-s*1.83,y+3.17,z+q*1.83],.132,iron);
      stroke([x+s*1.83,y,z+q*1.83],[x+s*1.83,y+3.17,z-q*1.83],.132,iron);
    }
    box(x,y+3.13,z,5.21,.3,5.21,coal);
    for(let n=0;n<22;n++){
      const p=(k,v)=>[x+2.68*cos(k*tau/22),y+v,z+2.68*sin(k*tau/22)];
      quad(p(n+1,3.43),p(n,3.43),p(n,8.24),p(n+1,8.24),[0x84644c,0x74533b,0x876a55,0x8a654b][n%4]);
    }
    for(let m=0;m<5;m++)tube(x,y+3.56+m*1.12,z,2.71,.076,2.71,iron,16);
    tube(x,y+8.21,z,2.99,1.57,.088,0x4d5151,16);
    for(let q of [-1,1])box(x+q*.25,y+.18,z+2.718,.052,8.17,.06,iron);
    for(let k=0;k<26;k++)box(x,y+.33+k*.307,z+2.735,.56,.059,.052,iron);
    solid(x,z,5.5,5.5,y+9.8);
  }
  function escape(x,z,n){
    for(let k=0;k<n;k++){
      const y=5.21+4.23*k,dir=k%2?1:-1;
      box(x,y,z+.8,5.2,.122,1.51,iron);
      for(let l of [.58,1.17])box(x,y+l,z+1.52,5.22,.072,.078,iron);
      for(let j=0;j<=12;j++)box(x-2.55+j*.423,y,z+1.52,.044,1.15,.05,iron);
      if(k+1<n){
        for(let q of [.38,1.12]){
          stroke([x-2*dir,y+.11,z+q],[x+2*dir,y+4.3,z+q],.158,coal);
          stroke([x-2*dir,y+1.16,z+q],[x+2*dir,y+5.36,z+q],.089,iron);
        }
        for(let l=1;l<14;l++)box(x+dir*(-2+4*l/14),y+.08+l*4.23/14,z+.75,.316,.068,.76,iron);
      }
    }
    for(let d of [-.29,.29])box(x+1.87+d,2.71,z+1.56,.074,3.69,.064,iron);
    for(let j=0;j<11;j++)box(x+1.87,2.81+j*.319,z+1.559,.63,.068,.078,iron);
  }
  const wallPos=[],wallUV=[],wallCol=[],wallIx=[];
  function factory(x,z,w,d,floors,id,wet,facadeColor){
    const h=4.84+4.23*floors,depth=z+d*.5,width=x-w*.5,brick=[0x96553e,0x83513e,0x6f4335,0xbd8765][id%4];
    solid(x,z,w,d,h+.82);
    box(x,.19,z,w,4.66,d,0xffffff,16+[8,6,10,3,12,5][id%6]);
    box(x,4.84,z,w,h-4.84,d,0xffffff,id%2?9:7,0x736b65);
    const tint=new T.Color(facadeColor);
    const side=(px,pz,s,rot)=>{
      const bays=Math.max(2,Math.round(s/4.5)),idx=wallPos.length/3;
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
        wallPos.push(px+(u-.5)*s*cos(rot),v?h:4.84,pz-(u-.5)*s*sin(rot));
        wallUV.push(u*bays/4,v*floors/4);wallCol.push(tint.r,tint.g,tint.b);
      }
      wallIx.push(idx,idx+1,idx+2,idx,idx+2,idx+3);
      for(let n=0;n<=bays;n+=2){
        const u=s*(n/bays-.5)*.99;
        box(px+u*cos(rot),4.55,pz-u*sin(rot),.46,h-4.47,.46,brick);
      }
    };
    side(x,depth+.045,w,0);side(x,z-d*.5-.045,w,Math.PI);
    side(width-.045,z,d,-Math.PI/2);side(x+w*.5+.045,z,d,Math.PI/2);
    for(const [level,thick,lip,col] of [[4.5,.36,.52,limestone],[h-.32,.27,.51,limestone],[h,.66,.82,brick],[h+.66,.21,1.12,limestone]]){
      box(x,level,z,w+lip,thick,d+lip,col,-1,0x746f68);
    }
    box(x,h+.88,z,w-1.1,.062,d-1.1,0x7f7871,-1,0x827d72);
    for(let n=0;n<4;n++){
      const a=x+w*(-.39+n*.23),b=z+d*(n%2?.205:-.241);
      box(a,h+.94,b,4.23,1.5,4.4,0xaea79c);box(a,h+2.45,b,4.36,.151,4.56,0x93908b);
      tube(a,h+2.6,b,1.22,.081,1.22,0x46484a,8);
    }
    if(wet)tank(x+w*.277,h+.941,z-d*.223);
    // A row of iron fire escapes, one per adjoining factory.
    escape(x+w*.17,depth+.07,Math.min(floors,7));
    const awning=[0x214e48,0x722936,0x354a55,0xae5230][id%4];
    for(let u=-1;u<=1;u++){
      const mid=x+u*w*.301,span=w*.267;
      quad([mid-span*.5,3.05,depth+1.67],[mid+span*.5,3.05,depth+1.67],[mid+span*.5,3.63,depth],[mid-span*.5,3.63,depth],awning);
      box(mid,2.79,depth+1.66,span,.29,.082,awning);
      box(mid,2.77,depth+1.66,span,.044,.117,cream);
    }
    return h;
  }
  // Each carved horse is a single instanced mesh. Two ranks turn around the drum,
  // rising and falling independently on the brass spindles.
  function paintedHorses(x,z){
    function horse(coat,saddle,mane){
      const positions=[],colors=[],indices=[],normals=[];
      const q=new T.Quaternion(),up=new T.Vector3(0,1,0),unit=new T.Vector3(1,1,1);
      function shape(g,o,r,s,c){
        const m=new T.Matrix4().compose(o,r,s),n=new T.Matrix3().getNormalMatrix(m),v=new T.Vector3(),color=new T.Color(c);
        const start=positions.length/3;
        for(let k=0;k<g.attributes.position.count;k++){
          v.fromBufferAttribute(g.attributes.position,k).applyMatrix4(m);positions.push(v.x,v.y,v.z);
          v.fromBufferAttribute(g.attributes.normal,k).applyNormalMatrix(n);normals.push(v.x,v.y,v.z);
          colors.push(color.r,color.g,color.b);
        }
        for(let ix of g.index.array)indices.push(start+ix);
        g.dispose();
      }
      function ball(x,y,z,w,h,d,c,angle=0){
        shape(new T.SphereGeometry(1,10,6),new T.Vector3(x,y,z),q.setFromAxisAngle(new T.Vector3(0,0,1),angle),new T.Vector3(w,h,d),c);
      }
      function link(a,b,r,R,c,n=7){
        const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start);
        shape(new T.CylinderGeometry(R,r,dir.length(),n),start.add(end).multiplyScalar(.5),q.setFromUnitVectors(up,dir.normalize()),unit,c);
      }
      ball(0,1.12,0,.81,.329,.286,coat,.052);
      ball(-.51,1.15,0,.39,.366,.316,coat);ball(.46,1.21,0,.34,.4,.284,coat);
      link([.47,1.25,0],[.697,1.894,0],.305,.169,coat,10);
      ball(.851,1.866,0,.329,.176,.166,coat,-.43);ball(1.053,1.745,0,.158,.118,.127,coat);
      ball(.435,1.65,0,.127,.429,.195,mane,-.428);
      ball(.696,2.009,0,.144,.097,.122,mane,-.41);
      link([-.74,1.28,0],[-1.079,1.085,0],.123,.147,mane);
      link([-1.079,1.085,0],[-1.281,.597,0],.147,.085,mane);link([-1.28,.6,0],[-1.48,.499,0],.087,.008,mane);
      for(const s of [-1,1]){
        link([.668,1.982,s*.096],[.614,2.198,s*.147],.073,.007,coat);
        ball(.877,1.917,s*.148,.04,.037,.018,0x161616);
        link([.759,2.006,s*.154],[1.074,1.684,s*.126],.019,.019,0x63271c,5);
        link([1.014,1.743,s*.13],[.218,1.431,s*.245],.013,.013,gold,5);
        const front=[.773+s*.184,.896+s*.17,s*.203],hoof=[.806+s*.341,.369+s*.09,s*.203];
        link([.429,1.226,s*.155],front,.132,.084,coat);link(front,hoof,.088,.065,coat);
        ball(hoof[0]+.04,hoof[1]-.051,hoof[2],.111,.079,.085,0x382523,.31*s);
        const knee=[-.687-s*.184,.694,s*.181],back=[-.832+s*.22,.213+s*.103,s*.182];
        link([-.565,1.166,s*.139],knee,.169,.082,coat);link(knee,back,.088,.059,coat);
        ball(back[0]+.04,back[1]-.024,back[2],.118,.076,.088,0x402519);
        ball(-.08,1.187,s*.257,.325,.277,.074,0xe8ad46);
        ball(-.08,1.192,s*.275,.296,.234,.073,saddle);
        ball(-.08,1.127,s*.353,.075,.075,.018,gold);
      }
      ball(-.066,1.436,0,.363,.083,.277,0x552a1f);
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);
      const horses=new T.InstancedMesh(geo,new T.MeshPhongMaterial({vertexColors:true,shininess:29}),10);
      horses.frustumCulled=false;horses.instanceMatrix.setUsage(T.DynamicDrawUsage);block.add(horses);return horses;
    }
    const herd=[horse(0xfff4dc,0xb32223,0xd39a53),horse(0x9b4d2c,0x135c62,0x321e1a),horse(0xf3e9cb,0x136466,0x4b312a)];
    const poles=new T.InstancedMesh(new T.CylinderGeometry(.044,.044,4.084,8),new T.MeshPhongMaterial({color:0xffcf69,shininess:75}),30);
    block.add(poles);poles.frustumCulled=false;poles.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const temp=new T.Object3D();
    updates.push((t,player)=>{
      const near=Math.hypot(player.x-X-x,player.z-Z-z)<270;
      poles.visible=near;for(const h of herd)h.visible=near;
      if(!near)return;
      for(let k=0;k<30;k++){
        const outer=k<18,r=outer?8.1:5.47,a=t*.318+(outer?k*tau/18:(k-18+.5)*tau/12);
        const px=x+r*cos(a),pz=z+r*sin(a);
        temp.position.set(px,2.782,pz);temp.rotation.set(0,0,0);temp.scale.setScalar(1);temp.updateMatrix();poles.setMatrixAt(k,temp.matrix);
        temp.position.y=.956+.247*(1+sin(2.04*t+3*k));temp.rotation.set(0,-a-Math.PI*.5,.032*sin(2.04*t+3*k),'YXZ');
        temp.scale.setScalar(outer?1.19:1.074);temp.updateMatrix();herd[k%3].setMatrixAt(Math.floor(k/3),temp.matrix);
      }
      poles.instanceMatrix.needsUpdate=true;for(const h of herd)h.instanceMatrix.needsUpdate=true;
    });
  }
  function carousel(x,z){
    const n=28,p=(u,r,h)=>[x+r*cos(tau*u/n),h,z+r*sin(tau*u/n)];
    function ring(r,y,h,R,c,k=-1){
      for(let a=0;a<n;a++)quad(p(a+1,r,y),p(a,r,y),p(a,R,y+h),p(a+1,R,y+h),c,k);
    }
    function bulb(a,r,y,size){
      const [cx,,cz]=p(a,r,y);
      tube(cx,y-size*.45,cz,size,size*1.12,size*.9,0xffedac,5,-6);
    }
    // Pavement medallion and three low steps onto the rotating maple deck.
    tube(x,.202,z,14.9,.02,14.9,0xb59268,56);
    tube(x,.225,z,14.41,.013,14.41,0xe0c6a3,56);
    for(let a=0;a<n;a++){
      quad(p(a,13.94,.241),p(a+.5,11.3,.241),p(a+1,13.94,.241),p(a+.5,13.37,.241),a%2?0xb97f55:0xc39163);
    }
    for(const [r,y,h,col] of [[10.82,.25,.14,0x784632],[10.51,.39,.17,0xd99b45],[10.22,.56,.225,0x973328],[10.23,.785,.071,0xe2b36c]]){
      tube(x,y,z,r,h,r,col,56);
    }
    for(let a=0;a<n;a++)quad(p(a+1,9.98,.864),p(a,9.98,.864),p(a,2.8,.864),p(a+1,2.8,.864),a%2?0xb9763e:0xc0884c);
    tube(x,.87,z,3.04,3.96,3.04,0x8d211a,14);
    for(let a=0;a<n;a+=2){
      const A=a+.174,B=a+1.826;
      quad(p(B,3.095,1.41),p(A,3.095,1.41),p(A,3.095,4.35),p(B,3.095,4.35),gold);
      quad(p(B-.106,3.132,1.54),p(A+.106,3.132,1.54),p(A+.106,3.132,4.23),p(B-.106,3.132,4.23),a%4?0x3d6867:0xf6d89a);
      const [px,,pz]=p(a,3.09,0);tube(px,1.07,pz,.128,3.78,.111,0xf6da91,7);
      bulb(a+1,3.151,2.91,.139);
    }
    for(let a=0;a<n;a+=4){
      const [px,,pz]=p(a,9.687,0);
      tube(px,.848,pz,.159,4.12,.136,0xa82b23,9);
      for(let y of [.87,1.4,3.99,4.498])tube(px,y,pz,.203,.147,.217,gold,9);
      tube(px,1.552,pz,.17,2.46,.17,cream,9);
    }
    ring(10.51,4.743,.204,10.84,gold);
    // A visible ceiling with radiating gilt rafters and rows of warm globe lamps.
    for(let a=0;a<n;a++){
      quad(p(a,10.65,4.81),p(a+1,10.65,4.81),p(a+1,2.99,4.81),p(a,2.99,4.81),a%2?0xb68453:0xc7955f);
      stroke(p(a,3.01,4.772),p(a,10.57,4.772),.11,gold);
      for(let r of [4.1,6.59,8.97])bulb(a,r,4.688,.081);
      for(let k=0;k<4;k++){
        const a0=a+k/4,a1=a+(k+1)/4,h0=5.21-.496*sin(k*Math.PI/4),h1=5.21-.496*sin((k+1)*Math.PI/4);
        quad(p(a1,10.83,h1),p(a0,10.83,h0),p(a0,10.83,5.67),p(a1,10.83,5.67),a%2?0xaf2922:0x075854);
        quad(p(a1,10.856,h1-.065),p(a0,10.856,h0-.065),p(a0,10.856,h0+.072),p(a1,10.856,h1+.072),gold);
      }
      const m=a+.5;
      quad(p(m,10.85,4.977),p(a+.241,10.914,5.269),p(m,10.885,5.512),p(a+.759,10.914,5.269),cream);
      bulb(m,10.942,5.265,.107);bulb(a,10.942,5.322,.072);
      for(const [r,h,r2,h2] of [[11.078,5.767,6.66,7.393],[6.66,7.393,2.104,9.832],[2.104,9.832,.558,10.669]]){
        quad(p(a+1,r,h),p(a,r,h),p(a,r2,h2),p(a+1,r2,h2),a%2?0xbe2820:0xffe7b4);
      }
    }
    ring(10.86,5.578,.176,11.09,gold);ring(11.09,5.754,.104,11.066,0xfce4a0);
    ring(2.148,9.817,.171,1.979,gold);
    tube(x,10.56,z,.778,.332,.745,0xc0781e,18);tube(x,10.892,z,.489,.702,.167,0xf4bd56,14);
    tube(x,11.44,z,.064,2.802,.06,gold,8);tube(x,14.208,z,.157,.278,.04,0xffdf80,8);
    quad([x,12.65,z],[x+2.92,13.292,z+.106],[x,14.03,z],[x,14.03,z],red);
    paintedHorses(x,z);
    // Approximate the round footprint with three narrow rectangles.
    solid(x,z,20.23,8.87,10.9);solid(x,z,16.05,15.05,10.9);solid(x,z,8.87,20.23,10.9);solid(x,z,2,2,14.44);
  }
  if(i===11&&j===11){
    // Leave the southwest view between the carousel and the Brooklyn Bridge unobstructed.
    tile(77,.197,51,122,70,0xb7a28d,-3);
    for(const [x,z,w,d] of [[77,26,121,19],[116,69,42,32],[40,76,47,16],[28,50,23,21]]){
      tile(x,.204,z,w,d,0x788f4b,-5);
      tile(x-w*.5+.14,.209,z,.24,d,0xc8b696);tile(x+w*.5-.14,.209,z,.24,d,0xc8b696);
      tile(x,.209,z-d*.5+.14,w,.24,0xc8b696);tile(x,.209,z+d*.5-.14,w,.24,0xc8b696);
    }
    tile(77,.213,48,122,6.5,0xd6bf9c,-3);tile(61,.216,51,7.9,70,0xe3caa5,-3);
    tile(100,.215,51,5.25,70,0xd6c0a3,-3);tile(77,.219,68,122,3.82,0xdac5a0,-3);
    for(let a=0;a<10;a++)tree(21+12.1*a,21.4+(a%2)*4.5,7+local()*4);
    for(const [x,z,h] of [[23,55,8.7],[36,43,7.3],[29,78,8],[48,78,7.9],[115,78,9.8],[129,75,10.5],[130,61,8.4],[127,37,9],[108,36,7]])tree(x,z,h);
    for(let k=0;k<5;k++)bench(39.9,37+k*5.5,1);
    for(const z of [39,45,51,57])bench(80.5,z,-1);
    for(const [x,z] of [[22,37],[31,64],[47,37],[77,37],[79,64],[99,39],[101,74],[128,43],[132,69]])lamp(x,z);
    for(const z of [43,52,61])umbrella(110,z,z===52?0x356d73:red);
    // A small timber concession pavilion and the park's enamel sign.
    box(124, .19,51,9.3,3.3,11,0x764128);solid(124,51,9.3,11,4.05);
    for(let a=0;a<18;a++)box(119.311,.24,46+a*.59,.109,3.31,.071,0xbd8a5e);
    box(119.23,1.26,51,.12,1.41,7.21,0x26383a);box(118.93,1.21,51,.81,.12,7.63,0xefe2cb);
    box(123.67,3.49,51,11.05,.279,12.24,0x214b48);box(123.67,3.769,51,10.48,.17,11.74,0x82684d);
    plaque(119.1,3.04,51,6.73,.73,'ICE CREAM','', '#14524b','#ffe7bf',-Math.PI/2);
    for(let a of [-1,1])box(78.1,.2,53.3+a*1.708,.11,2.12,.11,iron);
    box(78.1,1.15,53.3,.147,1.22,3.881,iron);solid(78.1,53.3,.17,3.88,2.37);
    plaque(78.187,1.757,53.3,3.817,1.16,'CAROUSEL','B R O O K L Y N    •    N Y','#7c201c','#ffe1a6',Math.PI/2);
    carousel(61,48);
  }else{
    const k=(i-11)*4+j-8;
    const h1=[6,5,8,7,5,8,6,6][k],h2=[5,7,4,6,8,5,9,4][k];
    const w1=[56,64,57,56,48,57,61,52][k],d1=[57,55,56,58,61,58,55,60][k];
    const tones=[0xffefd9,0xd7cccc,0xffefdf,0xffdbc3,0xe6dfd6,0xd5cfce,0xffe3b9,0xe4c4b7];
    const x1=20+w1*.5,x2=80+w1*.5,w2=109-w1;
    const h=factory(x1,50,w1,d1,h1,k,k%3===0,tones[k]);
    const east=factory(x2,49,w2,59,h2,k+2,k%2===0||k===5,tones[(k+3)%8]);
    if(k===2){
      // The four open dials of the converted clock loft above Main Street.
      const tx=x1-7,tz=55;
      box(tx,h+.96,tz,20.12,4.3,20.12,0xbf9f7f);box(tx,h+5.26,tz,18.71,.76,18.71,limestone);
      box(tx,h+6,tz,16.11,15.6,16.11,0xe5d0ac);
      const dial=plaque(tx,h+13.7,tz+8.069,13.91,13.91,'','','','',0,true);
      for(let a=1;a<4;a++){
        const d=dial.clone();d.position.set(tx+Math.sin(a*Math.PI/2)*8.069,h+13.7,tz+Math.cos(a*Math.PI/2)*8.069);
        d.rotation.y=a*Math.PI/2;block.add(d);
      }
      for(let s of [-1,1])for(let q of [-1,1]){
        box(tx+s*7.819,h+5.86,tz+q*7.819,1.51,16.12,1.51,0xcfb695);
        box(tx+s*7.819,h+21.81,tz+q*7.819,1.831,1.75,1.831,cream);
      }
      box(tx,h+21.51,tz,17.7,.932,17.7,limestone);box(tx,h+22.442,tz,15.24,.87,15.24,cream);
      box(tx,h+23.312,tz,10.45,2.01,10.45,0x76766e);box(tx,h+25.322,tz,8.42,1.186,8.42,0x555b55);
      tube(tx,h+26.5,tz,.121,6.43,.079,iron,7);solid(tx,tz,18.7,18.7,h+26.6);
    }
    if(i===11){
      const signs=[['DUMBO','W A T E R   S T R E E T    •    B R O O K L Y N'],['BROOKLYN','S T O R A G E     &     T R A N S F E R'],['CLOCK TOWER','M A I N   S T R E E T    •    B R O O K L Y N']];
      const word=signs[j-8];
      box(19.68,h-6.14,50,.241,5.62,29.11,0x7c3a29);
      plaque(19.544,h-3.34,50,28.9,5.48,word[0],word[1],j===9?'#633627':'#873d2f','#f6d6a2',-Math.PI/2);
    }
    if(k===5||k===7||k===1){
      const y=east-3.03,z=78.901;
      box(x2,y-2.213,z,24.342,4.72,.42,iron);
      plaque(x2,y,z+.233,24.04,4.264,k===5?'EMPIRE STORES':k===7?'BROOKLYN':'DUMBO',k===7?'B R I D G E   •   P A R K':'F U L T O N    •    N Y','#353633','#e4c395');
    }
    for(const q of [29,52,98,125])tree(q,82.74,6+local()*2.3);
    lamp(70,82.84);lamp(117,83.04);
    const gap=20+w1+2.58;
    for(let a=0;a<2;a++)umbrella(gap,30+a*9,k%2?0x39535b:0xad3528);
    plaque(gap-2.061,3.872,43.32,9.64,1.05,k%2?'ARTS GALLERY':'BRIDGE COFFEE','',k%2?'#282826':'#324f48','#fff2d3',Math.PI/2);
    for(const s of [-1,1])box(gap-2.249,3.17,43.32+s*4.12,.65,.141,.134,iron);
  }
  if(wallPos.length){
    const walls=new T.BufferGeometry();
    walls.setAttribute('position',new T.Float32BufferAttribute(wallPos,3));
    walls.setAttribute('color',new T.Float32BufferAttribute(wallCol,3));
    walls.setAttribute('uv',new T.Float32BufferAttribute(wallUV,2));walls.setIndex(wallIx);walls.computeVertexNormals();
    block.add(new T.Mesh(walls,new T.MeshLambertMaterial({map:loftTexture(),vertexColors:true,polygonOffset:true,polygonOffsetFactor:-.25,polygonOffsetUnits:-2})));
  }
  // The city batch supplies the distant silhouette. Cull close-up surfaces and lettering as a group.
  updates.push((t,p)=>{block.visible=abs(p.x-X-77)<730&&abs(p.z-Z-51)<730;});
}
