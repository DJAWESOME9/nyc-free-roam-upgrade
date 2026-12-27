// Both bridge approaches use the same vertical profile as the driving surface.
function createBridge(scene, x1, x2, z, kind) {
  const gwb=kind==="gwb";
  const brooklyn = kind === 'brooklyn', length = x2-x1, ramp = .29*length, level = 36;
  const towerA = x1+length*.3, towerB = x2-length*.3;
  const group = new THREE.Group();
  group.name = kind==='gwb'?'George Washington Bridge':kind==='queensboro'?'Queensboro Bridge':brooklyn ? 'Brooklyn Bridge' : 'Manhattan Bridge';
  const lift=kind==='gwb'?92:(brooklyn||kind==='manhattan'?16:0);
  group.position.set(0,lift,z);
  scene.add(group);
  const sides = [-1,1], saddles = brooklyn ? 86.6 : 103;
  const metal = brooklyn ? 0x957863 : (kind==="queensboro"?0x92745c:kind==="gwb"?0xa4a9ad:0x466e93), iron = brooklyn ? 0x513f37 : gwb?0x565b60:0x273e58,
    edge = brooklyn ? 0xb99878 : gwb?0xc5c8ca:0x7497b5, rope = brooklyn ? 0x755848 : gwb?0x898e92:0x577998,
    stone = 0xb9a38c, trim = 0xd4c2a9, soot = 0x867363, concrete = 0x9b988e;
  let seed = 3883;
  function rnd() { seed = (Math.imul(1664525,seed)+1013904223) >>> 0; return seed/4294967296; }
  function heightAt(x) {
    const f = Math.min(1, Math.max(0, Math.min(x-x1,x2-x)/ramp)), k=.12;
    if (f < k) return level*f*f/(2*k*(1-k));
    if (f > 1-k) return level*(1-(1-f)*(1-f)/(2*k*(1-k)));
    return level*(f-k*.5)/(1-k);
  }
  // All ironwork, including cable stays, railings and beams, is one instanced mesh.
  const matrices=[], colors=[], vec = new THREE.Vector3(), unit = new THREE.Vector3(1,0,0);
  const part = new THREE.Object3D();
  function box(x,y,q,dx,dy,dq,c) {
    part.position.set(x,y,q);
    part.quaternion.identity();
    part.scale.set(dx,dy,dq);
    part.updateMatrix();
    matrices.push(part.matrix.clone()); colors.push(c);
  }
  function beam(a,b,thickness,c,depth=thickness) {
    vec.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const n=vec.length();
    if(n<.0001) return;
    part.position.set((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5);
    part.quaternion.setFromUnitVectors(unit,vec.multiplyScalar(1/n));
    part.scale.set(n+.015,thickness,depth);
    part.updateMatrix();
    matrices.push(part.matrix.clone()); colors.push(c);
  }
  const lamps=[];
  function light(x,y,q){ lamps.push(x,y,q); }
  function texture(w,h,paint) {
    const cv=document.createElement('canvas');
    cv.width=w; cv.height=h;
    paint(cv.getContext('2d'),w,h);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace=THREE.SRGBColorSpace; tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.anisotropy=4; return tex;
  }
  // Flat surfaces are batched by texture, using world-space UVs on the stone courses.
  function surface(map,unlit=false) {
    const positions=[],uv=[],indices=[],rgb=[],tint=new THREE.Color();
    function quad(a,b,c,d,color,texcoords) {
      const v=positions.length/3;
      tint.setHex(color);
      positions.push(...a,...b,...c,...d);
      indices.push(v,v+1,v+2,v,v+2,v+3);
      for(let i=0;i<4;i++) rgb.push(tint.r,tint.g,tint.b);
      if(texcoords) uv.push(...texcoords);
      else {
        const u=b[0]-a[0], v=b[1]-a[1], w=b[2]-a[2],
          h=d[0]-a[0], j=d[1]-a[1], k=d[2]-a[2];
        const nx=Math.abs(v*k-w*j),ny=Math.abs(w*h-u*k),nz=Math.abs(u*j-v*h);
        for(const p of [a,b,c,d]) uv.push((nx>nz ? p[2] : p[0])/14,
          (ny>Math.max(nx,nz) ? p[2] : p[1])/10);
      }
    }
    function finish() {
      if(!indices.length) return;
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      g.setIndex(indices); g.computeVertexNormals();
      const mat={map,vertexColors:true,side:THREE.DoubleSide};
      const m=new THREE.Mesh(g,unlit ? new THREE.MeshBasicMaterial(mat) : new THREE.MeshLambertMaterial(mat));
      m.receiveShadow=true;
      group.add(m);
    }
    return {quad,finish};
  }
  function grit(ctx,w,h,amp) {
    const im=ctx.getImageData(0,0,w,h), px=im.data;
    for(let i=0;i<px.length;i+=4) {
      const d=(rnd()+rnd()-1)*amp;
      px[i]+=d; px[i+1]+=d; px[i+2]+=d;
    }
    ctx.putImageData(im,0,0);
  }
  const maps = createBridge.maps || (createBridge.maps={});
  if(!maps.stone) maps.stone=texture(512,512,(ctx,w,h)=>{
    ctx.fillStyle='#817d79';ctx.fillRect(0,0,w,h);
    for(let row=0;row<10;row++) {
      let x=-rnd()*76;
      while(x<w) {
        const bw=46+rnd()*68, y=row*h*.1, s=Math.floor(198+rnd()*45);
        ctx.fillStyle='rgb('+s+','+(s-2)+','+(s-5)+')';
        ctx.fillRect(x+1.1,y+1.5,bw-2,h*.1-2);
        ctx.fillStyle='rgba(255,255,255,.55)';
        ctx.fillRect(x+1.5,y+1.5,bw-3,2.1);
        ctx.fillStyle='rgba(44,29,21,.18)';
        ctx.fillRect(x+1.2,y+h*.1-3,bw-2,2.4);
        x+=bw;
      }
    }
    grit(ctx,w,h,28);
  });
  if(!maps.road) maps.road=texture(512,1024,(ctx,w,h)=>{
    ctx.fillStyle='#47484c';ctx.fillRect(0,0,w,h);
    for(let n=0;n<1300;n++) {
      ctx.fillStyle=rnd()<.5?'rgba(0,0,0,.025)':'rgba(255,255,255,.022)';
      ctx.fillRect(rnd()*w,rnd()*h,30+rnd()*210,1+rnd()*4);
    }
    for(const k of sides) {
      for(const lane of [2.45,7.35]) for(const d of [-.86,.86]) {
        const t=h/2+k*(lane+d)*h/20,g=ctx.createLinearGradient(0,t-28,0,t+28);
        g.addColorStop(0,'rgba(15,14,20,0)');g.addColorStop(.5,'rgba(15,14,20,.12)');g.addColorStop(1,'rgba(15,14,20,0)');
        ctx.fillStyle=g;ctx.fillRect(0,t-28,w,56);
      }
      ctx.fillStyle='#e8e7db';
      ctx.fillRect(0,h/2+k*4.9*h/20-5,w*.36,10);
      ctx.fillRect(0,h/2+k*9.48*h/20-5,w,10);
      ctx.fillStyle='#f5b951';
      ctx.fillRect(0,h/2+k*.16*h/20-4,w,8);
    }
    grit(ctx,w,h,27);
  });
  const masonry=surface(maps.stone), road=surface(maps.road);
  // A solid sandstone prism extruded along the road axis from a four-sided profile.
  function course(x,depth,profile,c) {
    const a=profile.map(p=>[x-depth*.5,p[1],p[0]]), b=profile.map(p=>[x+depth*.5,p[1],p[0]]);
    masonry.quad(a[0],a[1],a[2],a[3],c);
    masonry.quad(b[3],b[2],b[1],b[0],c);
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      masonry.quad(a[i],b[i],b[j],a[j],c);
    }
  }
  function block(x,y,q,dx,dy,dq,c) {
    const l=q-dq/2,r=q+dq/2,b=y-dy/2,t=y+dy/2;
    course(x,dx,[[l,b],[r,b],[r,t],[l,t]],c);
  }
  // Keep all paint and parapets aligned to the actual ramp, even at the crest.
  const count=Math.ceil(length/10), truss=brooklyn ? 4.4 : 7.4;
  for(let i=0;i<count;i++) {
    const a=x1+length*i/count,b=x1+length*(i+1)/count,h=heightAt(a),k=heightAt(b);
    const u0=(a-x1)/12,u1=(b-x1)/12;
    road.quad([a,h,-10],[a,h,10],[b,k,10],[b,k,-10],0xffffff,[u0,1,u0,0,u1,0,u1,1]);
    beam([a,h-.78,0],[b,k-.78,0],1.49,iron,26.1);
    for(const s of sides) {
      if((brooklyn||kind==='manhattan')&&a>=x2-11)continue;
      if(kind==="queensboro"&&s===1&&a<islandRamp.x+14&&b>islandRamp.x-14)continue;
      const q=s*12.9;
      beam([a,h-.1,s*11.55],[b,k-.1,s*11.55],.52,concrete,3.1);
      beam([a,h+1.45,q],[b,k+1.45,q],.17,edge,.19);
      beam([a,h+.63,q],[b,k+.63,q],.12,metal,.13);
      beam([a,h-.53,q],[b,k-.53,q],.76,metal,.89);
      beam([a,h-truss,q],[b,k-truss,q],.68,metal,.91);
      beam([a,h-.57,q],[b,k-truss,q],.36,metal,.3);
      if(!brooklyn) beam([a,h-truss,q],[b,k-.57,q],.36,edge,.3);
      box(a,h-(truss-1.43)*.5,q,.33,truss+1.5,.38,metal);
      if(i%4===2) {
        box(a,h+4.1,s*11.6,.17,8.2,.17,iron);
        beam([a,h+7.8,s*11.6],[a,h+8.7,s*8.6],.15,iron);
        box(a,h+8.65,s*8.29,.65,.22,1.32,iron);
        light(a,h+8.48,s*8.25);
      }
    }
    if(gwb){
      beam([a,h-truss,0],[b,k-truss,0],.96,iron,26);
      for(const side of sides)beam([a,h-truss+.62,side*12],[b,k-truss+.62,side*12],.6,metal,.42);
    }
    if(i%2===0) box(a,h-truss,0,.55,.64,26,iron);
  }
  // Shorter approach viaducts and the massive cable anchorages.
  for(const s of sides) {
    const start=s<0?x1:x2;
    for(let j=1;j<=4;j++) {
      const x=start-s*length*(j*.037)+(kind==="queensboro"&&s<0&&j===4?10:0), base=heightAt(x)-truss;
      if(base<1) continue;
      box(x,base-1.2,0,5.2,2.4,27.4,concrete);
      for(const d of sides) box(x,(base-5-lift)*.5,d*8.8,4.6,base+5+lift,4.6,concrete);
    }
    const x=start-s*length*.155,h=heightAt(x);
    if(gwb){
      box(x,(h-8-lift)/2,0,23,h+3+lift,32,iron);
      for(const side of sides){
        box(x,h+2,side*14.2,20,10,5,metal);
        for(let n=-8;n<=8;n+=4)box(x+n,h+1,side*16.8,.42,12,.45,edge);
      }
      continue;
    }
    const inset=kind==='queensboro'&&s<0?9:0;
    block(x+inset/2,(h-8-lift)*.5,0,23-inset,h+3+lift,32,stone);
    for(const d of sides) {
      block(x,h+2.7,d*14.2,20,8.4,5.1,stone);
      block(x,h+7.1,d*14.2,21,.9,5.7,trim);
    }
  }
  // Cables are sampled at the hanger attachments so there are no dangling ends.
  for(const sign of sides) {
    const q=sign*13.5;
    function suspension(start,end,fn) {
      const n=Math.max(8,Math.ceil(Math.abs(end-start)/(brooklyn?7.25:9.5)));
      let prev=[start,fn(0),q];
      for(let j=1;j<=n;j++) {
        const f=j/n,x=start+(end-start)*f,y=fn(f),h=heightAt(x);
        beam(prev,[x,y,q],brooklyn?.83:1.03,rope);
        if(gwb){
          const outer=q+sign*1.65;
          beam([prev[0],prev[1],outer],[x,y,outer],1.03,rope);
          if(j<n)beam([x,y,q],[x,y,outer],.36,metal);
        }
        if(j<n&&y>h+.6) beam([x,h-.3,q],[x,y,q],brooklyn?.17:.21,iron);
        if(j%4===0) light(x,y+.66,q);
        prev=[x,y,q];
      }
    }
    if(kind==='queensboro'){
      const sections=60;
      for(let i=0;i<sections;i++){
        const node=j=>{const f=j/sections,x=x1+f*length;return [x,heightAt(x)+6+45*Math.max(0,1-Math.min(Math.abs(f-.3),Math.abs(f-.7))*4.8),q]};
        const a=node(i),b=node(i+1),foot=[a[0],heightAt(a[0]),q];
        beam(a,b,.95,metal);
        if(sign>0&&a[0]<islandRamp.x+14&&b[0]>islandRamp.x-14)continue;
        beam(foot,a,.55,metal);beam(foot,b,.68,metal);
      }
      continue;
    }
    suspension(towerA,towerB,t=>level+5.4+(saddles-level-5.4)*(2*t-1)**2);
    for(const d of sides) {
      const tower=d<0?towerA:towerB,anchor=tower+d*length*.145;
      const base=heightAt(anchor)+6.8;
      suspension(anchor,tower,t=>base+(saddles-base)*(.43*t+.57*t*t));
      if(brooklyn) {
        for(const side of sides) {
          const inner=d!==side,n=inner?18:14;
          for(let j=1;j<=n;j++) {
            const end=tower+side*length*(.009+j*(inner?.0079:.00875));
            beam([tower+side*5.25,82.7-j*.18,sign*14.45],
              [end,heightAt(end)+.25,sign*12.82],.225,rope);
            if(j%2===0) beam([tower+side*5.25,83.4-j*.12,sign*1.67],
              [end,heightAt(end)+.25,sign*11.4],.158,iron);
          }
        }
      }
    }
  }
  // Raised escutcheons, stepped cornices and a pair of pointed vaults.
  function gothic(x) {
    block(x,-lift/2-2,0,19,lift+6,40,soot);
    block(x,-2.05,0,21,5,44,soot);
    course(x,16.8,[[-20.5,.15],[20.5,.15],[19,32],[-19,32]],stone);
    block(x,.8,0,19,1.4,42.4,trim);
    block(x,3.2,0,17.6,.7,41.3,soot);
    block(x,31.4,0,17.2,1.3,39.8,trim);
    block(x,32.6,0,15.4,1.2,39.2,stone);
    for(const s of sides) {
      block(x,56.9,s*16.3,12.4,48.6,5.8,stone);
      for(const y of [35.3,44.3,60.55,80.6])
        block(x,y,s*16.3,13.2,1.05,6.45,trim);
      for(const d of sides) {
        block(x+d*6.28,52.5,s*17.57,.45,14.9,2,0xc3af95);
        block(x+d*6.3,70.75,s*17.57,.5,18.2,2,0xc3af95);
        block(x+d*6.28,52.7,s*13.83,.47,14.65,.81,trim);
      }
    }
    // The central mullion terminates at a transverse truss above vehicle clearance.
    box(x,44.75,0,11.9,1.65,31,iron);
    for(const d of sides) {
      box(x+d*6.04,44,0,.38,.34,30,edge);
      box(x+d*6.04,46.05,0,.38,.34,30,metal);
      for(let j=-6;j<6;j++) beam([x+d*6.05,j%2?44:46,j*2.35],
        [x+d*6.05,j%2?46:44,(j+1)*2.35],.27,metal);
    }
    block(x,63.45,0,12.4,35.7,4.8,stone);
    block(x,46.2,0,13.3,1.4,6.25,trim);
    block(x,60.55,0,13.3,1.05,5.6,trim);
    for(const s of sides) {
      const center=s*7.9, spring=61, rise=15.3;
      for(const d of sides) {
        const point=(t,r=0)=>[center+d*(5.5*(1-t*t)+r*(1-t*.65)),spring+rise*t+r*t];
        for(let j=0;j<10;j++) {
          const a=point(j/10),b=point((j+1)/10);
          course(x,12.4,[a,b,[b[0],81.32],[a[0],81.32]],stone);
          const p=point(j/10,1.06),q=point((j+1)/10,1.06);
          for(const face of sides) course(x+face*6.26,.46,[a,b,q,p],j%2?trim:0xcab499);
        }
      }
      for(const face of sides) {
        block(x+face*6.3,76.85,center,.54,1.94,1.56,trim);
        block(x+face*6.35,69.25,s*1.64,.5,16.68,.6,trim);
      }
    }
    block(x,81.7,0,13.1,1.1,39.2,trim);
    block(x,82.6,0,13.8,.68,39.9,soot);
    block(x,83.2,0,14.25,.82,40.5,trim);
    block(x,84.75,0,12.8,2.4,38.8,stone);
    block(x,86.1,0,13.6,.66,39.6,trim);
    for(const q of [-15.6,0,15.6]) {
      block(x,86.9,q,12.1,1.32,6.25,stone);
      block(x,87.7,q,12.6,.52,6.85,trim);
      if(q) box(x,88.1,q,6.5,.45,4.1,metal);
      for(const d of sides) light(x+d*6.6,84.3,q);
    }
    box(x,94,0,.2,13,.2,0xe4e2db);
    light(x,100.55,0);
    addFlag(x);
  }
  function addFlag(x) {
    if(!maps.flag) maps.flag=texture(256,128,(ctx,w,h)=>{
      for(let j=0;j<13;j++) {
        ctx.fillStyle=j%2?'#fffef6':'#bd2d40';ctx.fillRect(0,h*j/13,w,h/13+1);
      }
      ctx.fillStyle='#243961';ctx.fillRect(0,0,w*.4,h*7/13);
      ctx.fillStyle='#fff';
      for(let j=0;j<9;j++) for(let i=0;i<6-j%2;i++) {
        ctx.beginPath();ctx.arc(8.5+i*17+(j%2)*8.5,5+j*7.3,1.95,0,Math.PI*2);ctx.fill();
      }
    });
    const f=surface(maps.flag);
    function pos(t,v) {return [x+8.8*t,99.9-v*4.63-t*.63+.2*Math.sin(t*9),t*3.5+.61*Math.sin(9*t+v*.58)];}
    for(let j=0;j<12;j++) {
      const a=j/12,b=(j+1)/12;
      f.quad(pos(a,0),pos(a,1),pos(b,1),pos(b,0),0xffffff,[a,1,a,0,b,0,b,1]);
    }
    f.finish();
  }
  function steelTower(x) {
    block(x,1.5-lift/2,0,19,11.2+lift,42,soot);
    block(x,7.25,0,19.6,1,42.4,trim);
    block(x,8.65,0,16.6,1.8,39.2,stone);
    for(const s of sides) {
      const q=s*15.4;
      box(x,11,q,10,3.35,8.5,iron);
      for(const d of sides) for(const p of sides)
        box(x+d*3.55,58,q+p*2.17,1.37,93,1.17,metal);
      for(let i=0;i<12;i++) {
        const a=12+i*7.55,b=a+7.55;
        for(const d of sides) {
          beam([x+d*3.54,a,q-2.25],[x+d*3.54,b,q+2.25],.51,edge);
          beam([x+d*3.54,a,q+2.25],[x+d*3.54,b,q-2.25],.51,metal);
          beam([x-3.55,a,q+d*2.2],[x+3.55,b,q+d*2.2],.65,metal);
          beam([x-3.55,b,q+d*2.2],[x+3.55,a,q+d*2.2],.65,iron);
        }
        box(x,a,q,8.94,.8,5.89,metal);
      }
      for(const y of [28,54,75.8,97.5,102.6]) {
        box(x,y,q,9.44,1.35,6.5,metal);
        box(x,y+.78,q,9.92,.31,6.87,edge);
      }
      // Crown, saddle roof, ornamental spires and navigation marker.
      box(x,104.4,q,8.66,3.1,5.77,metal);
      for(let j=0;j<4;j++) box(x,106+j*.48,q,8.48-j*1.28,.55,5.8-j*.89,edge);
      for(const d of sides) {
        box(x+d*3.88,106.3,q,1,4.5,1.33,iron);
        box(x+d*3.88,109,q,.51,2.2,.52,metal);
      }
      light(x,108.45,q);
    }
    for(const d of sides) {
      const u=x+d*3.38;
      for(const y of [15,25,54,76,98]) {
        box(u,y,0,1.75,1.65,31,metal);
        box(u,y+.83,0,1.96,.39,31,edge);
      }
      for(const h of [54,76]) for(const s of sides) {
        beam([u,h,s*14],[u,h+10.8,0],1.28,metal);
        beam([u,h+10.8,0],[u,h+22,s*14],1.28,metal);
        beam([u,h,s*14],[u,h+22,0],.51,edge);
        beam([u,h,0],[u,h+22,s*14],.51,iron);
      }
      for(const s of sides) {
        beam([u,39,s*14.55],[u,48,s*11.4],1.2,metal);
        beam([u,48,s*11.4],[u,54,s*4.2],1.35,metal);
        beam([u,12,s*14.5],[u,25,0],1.4,metal);
        beam([u,12,0],[u,25,s*14.5],1.4,metal);
      }
      box(u,76,0,2,6,5.8,edge);
      box(u,76,0,2.3,4.3,4.1,metal);
    }
  }
  function washingtonTower(x){
    const bottom=-lift+3;
    for(const side of sides){
      const q=side*16;
      box(x,-lift-1,q,20,8,13,0x676a6c);
      for(const face of sides){
        for(const edgeSide of sides){
          box(x+face*6,(bottom+104)/2,q+edgeSide*3,1.48,104-bottom,1.3,metal);
        }
      }
      for(let i=0;i<24;i++){
        const y=bottom+(104-bottom)*i/24,top=bottom+(104-bottom)*(i+1)/24;
        box(x,y,q,13.5,.66,7.35,edge);
        for(const face of sides){
          for(const diagonal of sides){
            beam([x+face*6,y,q+diagonal*3],[x+face*6,top,q-diagonal*3],.52,metal);
            beam([x+diagonal*6,y,q+face*3],[x-diagonal*6,top,q+face*3],.56,metal);
          }
        }
      }
      box(x,103,q,14,2.5,8,metal);
      light(x,104.5,q);
    }
    // Curved truss portals leave open views through the towers.
    for(const face of sides){
      const u=x+face*6;
      for(const y of [-65,-24,22,70,102]){
        const arch=(i,offset)=>{
          const q=i*2-14;
          return [u,y-8*(q/14)**2+offset,q];
        };
        for(let i=0;i<14;i++){
          beam(arch(i,0),arch(i+1,0),.96,metal);
          beam(arch(i,-3),arch(i+1,-3),.74,edge);
          beam(arch(i,0),arch(i+1,-3),.38,metal);
          beam(arch(i,-3),arch(i+1,0),.38,metal);
        }
      }
    }
  }
  for(const tower of [towerA,towerB]) (gwb?washingtonTower:brooklyn?gothic:steelTower)(tower);
  // Direction signs face approaching traffic on each side of the river.
  for(const s of sides) {
    const x=s>0 ? x1+.102*length : x2-.102*length, h=heightAt(x), q=s*5.1;
    const key=kind+s;
    if(!maps[key]) maps[key]=texture(512,144,(ctx,w,h)=>{
      ctx.fillStyle='#165e51';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#ededdd';ctx.lineWidth=4;
      ctx.strokeRect(5,5,w-10,h-10);ctx.fillStyle='#fffdf5';ctx.textAlign='center';
      ctx.font='bold 30px Arial';ctx.fillText(group.name.toUpperCase(),w/2,48);
      ctx.font='bold 61px Arial';ctx.fillText(kind==='gwb'?(s>0?'Manhattan':'Fort Lee'):s>0?(kind==='queensboro'?'Queens':'Brooklyn'):'Manhattan',w/2,113);
    });
    box(x,h+4.25,s*10.6,.31,8.5,.31,metal);
    box(x,h+8.35,q,.32,.35,11,metal);
    box(x,h+7.27,q,.17,2.55,9.08,iron);
    const sign=surface(maps[key]),xf=x-s*.097;
    sign.quad([xf,h+8.52,q-s*4.5],[xf,h+6.02,q-s*4.5],
      [xf,h+6.02,q+s*4.5],[xf,h+8.52,q+s*4.5],0xffffff,[0,1,0,0,1,0,1,1]);
    sign.finish();
  }
  const steel=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial(),matrices.length);
  const col=new THREE.Color();
  for(let i=0;i<matrices.length;i++) {
    steel.setMatrixAt(i,matrices[i]); steel.setColorAt(i,col.setHex(colors[i]));
  }
  steel.receiveShadow=true;group.add(steel);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(lamps,3));
  group.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffdf9f,size:1.35,sizeAttenuation:true})));
  masonry.finish();road.finish();
  return x=>heightAt(x)+lift;
}
