/* Ground vehicles, pedestrians, and local street simulation. +Y up, -Z forward. */
(function (root) {
  "use strict";
  const T=THREE, PI=Math.PI, TAU=2*PI, abs=Math.abs, sin=Math.sin, cos=Math.cos;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const group=()=>new T.Group();
  const mat=(c,s=12,shine=0x252525)=>new T.MeshPhongMaterial({color:c,shininess:s,specular:shine});
  const unlit=c=>new T.MeshBasicMaterial({color:c});
  const cache=new Map();
  function plain(c) { if(typeof c!=='number')return c; if(!cache.has(c))cache.set(c,mat(c));return cache.get(c); }
  const boxG=new T.BoxGeometry(1,1,1),ballG=new T.SphereGeometry(1,14,9),lowG=new T.SphereGeometry(1,8,5);
  const axis=new T.Vector3(0,1,0), temp=new T.Vector3();
  function add(parent,g,m,x=0,y=0,z=0) {
    let o=new T.Mesh(g,plain(m));o.position.set(x,y,z);parent.add(o);return o;
  }
  function box(p,m,x,y,z,a,b,c,rot=0){let o=add(p,boxG,m,x,y,z);o.scale.set(a,b,c);o.rotation.x=rot;return o;}
  function oval(p,m,x,y,z,a,b,c,low=false){let o=add(p,low?lowG:ballG,m,x,y,z);o.scale.set(a,b,c);return o;}
  let glassFinishes;
  const crackPlane=new T.PlaneGeometry(1,1);
  function crackFinishes(){
    if(glassFinishes)return glassFinishes;
    let seed=30981;
    const sample=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const rays=Array.from({length:13},(_,i)=>{
      const angle=(i+sample()*.65)*TAU/13,length=23+sample()*90;
      return Array.from({length:7},(_,j)=>{
        const r=j*length/6,a=angle+(sample()-.5)*.22;
        return [128+r*cos(a),128+r*sin(a)];
      });
    });
    const texture=broken=>{
      const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
      const ctx=canvas.getContext('2d');
      const draw=(points,width,color)=>{
        ctx.beginPath();ctx.moveTo(...points[0]);
        for(const point of points.slice(1))ctx.lineTo(...point);
        ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
      };
      if(broken){
        const edge=rays.map((ray,i)=>ray[3+i%3]);
        ctx.beginPath();ctx.moveTo(...edge[0]);for(const point of edge.slice(1))ctx.lineTo(...point);
        ctx.closePath();ctx.fillStyle='#0a141b';ctx.fill();ctx.strokeStyle='#8ea8af';ctx.lineWidth=2;ctx.stroke();
      }
      for(let i=0;i<rays.length;i++){
        const ray=rays[i],next=rays[(i+1)%rays.length];
        for(let j=1;j<ray.length;j++){
          draw([ray[j-1],ray[j]],2.65-j*.32,'#dcebf1dc');
          if(j<5&&(i+j)%3!==0){
            const [x,y]=ray[j],[nx,ny]=next[j];
            draw([ray[j],[(x+nx)*.5+(i%3-1)*5,(y+ny)*.5-3],next[j]],.87,'#b3ccd18f');
          }
        }
      }
      return new T.CanvasTexture(canvas);
    };
    glassFinishes=[false,true].map(broken=>new T.MeshBasicMaterial({
      map:texture(broken),transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2
    }));
    return glassFinishes;
  }
  const cylCache=new Map();
  function tube(p,m,a,b,r,s=r,n=10){
    const k=[s,r,n].join('/');
    if(!cylCache.has(k))cylCache.set(k,new T.CylinderGeometry(s,r,1,n,1));
    const o=add(p,cylCache.get(k),m,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5);
    temp.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);o.scale.y=temp.length();o.quaternion.setFromUnitVectors(axis,temp.normalize());return o;
  }
  // Loft a sequence of transverse sections. The section walks up the left side and over the roof.
  function loft(p,m,rows,caps=false,panel){
    const pos=[],idx=[],sections=new Map(),n=rows[0].length;
    for(let i=0;i<rows.length;i++){
      for(let j=0;j<n;j++){
        pos.push(...rows[i][j]);
        if(i>0&&j>0){
          const k=i*n+j;
          let faces=idx;
          if(panel){
            const target=panel(i,j)||p;
            if(!sections.has(target))sections.set(target,[]);
            faces=sections.get(target);
          }
          faces.push(k-n-1,k-1,k-n,k-1,k,k-n);
        }
      }
    }
    if(caps){
      for(const end of [0,rows.length-1]){
        const row=rows[end],start=pos.length/3;
        const mid=[0,0,0];for(let j=0;j<n-1;j++)for(let k=0;k<3;k++)mid[k]+=row[j][k]/(n-1);
        pos.push(...mid);
        for(let j=0;j<n;j++){pos.push(...row[j]);if(j)idx.push(start,start+j+(end?1:0),start+j+(end?0:1));}
      }
    }
    if(panel){
      if(!sections.has(p))sections.set(p,[]);
      sections.get(p).push(...idx);
    }
    const geom=new T.BufferGeometry();
    geom.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    geom.setIndex(panel?[...sections.values()].flat():idx);
    geom.computeVertexNormals();
    if(!panel)return add(p,geom,m);
    // Keep the continuous surface normals across the cuts while assigning each face once.
    const normals=geom.attributes.normal.array;
    for(const [target,faces] of sections){
      const remap=new Map(),positions=[],smooth=[],indices=[];
      for(const vertex of faces){
        if(!remap.has(vertex)){
          remap.set(vertex,positions.length/3);
          const offset=vertex*3;
          positions.push(pos[offset],pos[offset+1],pos[offset+2]);
          smooth.push(normals[offset],normals[offset+1],normals[offset+2]);
        }
        indices.push(remap.get(vertex));
      }
      const part=new T.BufferGeometry();
      part.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      part.setAttribute('normal',new T.Float32BufferAttribute(smooth,3));
      part.setIndex(indices);
      add(target,part,m);
    }
  }
  function band(p,m,rows){return loft(p,m,rows.map(([z,w,b,h])=>[[-w*.94,b,z],[-w,b+(h-b)*.4,z],[-w*.98,h-.025,z],[-w*.84,h,z],[w*.84,h,z],[w*.98,h-.025,z],[w,b+.4*(h-b),z],[w*.94,b,z],[-w*.94,b,z]]),true);}
  // Batch fixed pieces, retaining smooth normals, material colors and per-mesh transforms.
  function bake(src,one=false){
    const byMat=new Map(),out=group(),v=new T.Vector3(),nm=new T.Matrix3();
    src.updateMatrixWorld(true);
    src.traverse(o=>{
      if(!o.isMesh)return;
      const m=o.material,key=one?0:m;
      if(!byMat.has(key))byMat.set(key,{p:[],n:[],c:[],i:[]});
      const a=byMat.get(key),g=o.geometry,ps=g.attributes.position,ns=g.attributes.normal,k=a.p.length/3;
      nm.getNormalMatrix(o.matrixWorld);
      for(let j=0;j<ps.count;j++){
        v.fromBufferAttribute(ps,j).applyMatrix4(o.matrixWorld);a.p.push(v.x,v.y,v.z);
        v.fromBufferAttribute(ns,j).applyNormalMatrix(nm);a.n.push(v.x,v.y,v.z);
        if(one)a.c.push(m.color.r,m.color.g,m.color.b);
      }
      if(g.index)for(let j=0;j<g.index.count;j++)a.i.push(k+g.index.getX(j));
      else for(let j=0;j<ps.count;j++)a.i.push(k+j);
    });
    for(const [key,a] of byMat){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(a.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(a.n,3));g.setIndex(a.i);
      if(one)g.setAttribute('color',new T.Float32BufferAttribute(a.c,3));
      const o=add(out,g,one?new T.MeshLambertMaterial({vertexColors:true}):key);o.castShadow=true;o.receiveShadow=true;
    }
    return out;
  }
  function label(parent,textLines,w,h,x,y,z,front=false){
    const canvas=document.createElement("canvas");canvas.width=512;canvas.height=256;
    const ctx=canvas.getContext("2d");ctx.textAlign="center";ctx.textBaseline="middle";
    for(const [text,col,size,base] of textLines){
      if(text===null){ctx.fillStyle=col;ctx.fillRect(0,base,512,size);continue;}
      ctx.fillStyle=col;ctx.font='900 '+size+'px Arial, sans-serif';ctx.fillText(text,256,base,470);
    }
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const o=add(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),x,y,z);
    if(front)o.rotation.y=PI;return o;
  }
  let shadowTexture;
  function shadow(p,w,d,y=.027){
    if(!shadowTexture){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const c=canvas.getContext('2d');
      const grad=c.createRadialGradient(64,64,5,64,64,63);grad.addColorStop(0,"rgba(7,10,16,.77)");grad.addColorStop(.58,"rgba(7,10,16,.56)");grad.addColorStop(1,"rgba(7,10,16,0)");c.fillStyle=grad;c.fillRect(0,0,128,128);shadowTexture=new T.CanvasTexture(canvas);shadowTexture.colorSpace=T.SRGBColorSpace;
    }
    const o=add(p,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false}),0,y,0);o.rotation.x=-PI/2;return o;
  }
  // A sport bike with a rider. It keeps the car model's interface so parking,
  // paint, saves and the garage treat it like any other vehicle.
  function createBike(style,display){
    const paintColor=garageCars[style].color;
    const car=group(),lean=group(),pitch=group(),frame=group(),wheels=[];
    car.add(lean);lean.add(pitch);pitch.add(frame);pitch.position.z=.74;frame.position.z=-.74;
    const paint=new T.MeshPhysicalMaterial({color:paintColor,metalness:.32,roughness:.29,clearcoat:.85,clearcoatRoughness:.14,envMapIntensity:.68});
    const black=mat(0x12171b,56,0x777777),tire=mat(0x151719,5,0x111111),silver=mat(0xaab4b8,90,0xffffff);
    const head=unlit(0x8a979e),tail=unlit(0xff2834);
    for(const z of [-.76,.74]){
      const hub=group(),rim=group();frame.add(hub);hub.position.set(0,.34,z);hub.add(rim);
      add(rim,new T.TorusGeometry(.27,.075,10,28),tire).rotation.y=PI/2;
      add(rim,new T.TorusGeometry(.19,.018,6,28),silver).rotation.y=PI/2;
      for(let j=0;j<5;j++){const a=j*TAU/5;tube(rim,silver,[0,0,0],[0,.2*cos(a),.2*sin(a)],.022,.014,6);}
      tube(rim,black,[-.08,0,0],[.08,0,0],.07,.07,12);
      wheels.push(rim);
    }
    car.wheelMounts=wheels.flatMap(wheel=>[-1,1].map(side=>({wheel,side,radius:.2,face:.085})));
    car.userData.finish=f=>Object.assign(paint,{metalness:f.metalness,roughness:f.roughness,clearcoat:f.clearcoat});
    for(const s of [-1,1]){
      tube(frame,silver,[s*.11,.34,-.76],[s*.09,.99,-.46],.032,.032,8);
      tube(frame,black,[s*.1,.34,.74],[s*.09,.55,.1],.04,.04,8);
      tube(frame,black,[s*.05,1.01,-.46],[s*.32,.99,-.38],.022,.022,8);
      tube(frame,silver,[s*.12,.41,.18],[s*.24,.41,.18],.022,.022,8);
      box(frame,paint,s*.15,.6,-.22,.05,.26,.56,-.18);
    }
    box(frame,black,0,.48,.02,.24,.28,.5);
    oval(frame,paint,0,.83,-.19,.19,.17,.34);
    box(frame,black,0,.8,.3,.22,.1,.52);
    box(frame,paint,0,.86,.68,.2,.13,.4,.28);
    box(frame,tail,0,.87,.89,.14,.05,.03);
    oval(frame,paint,0,.93,-.62,.19,.2,.18);
    box(frame,black,0,1.11,-.56,.24,.14,.03,-.55);
    oval(frame,head,0,.91,-.79,.09,.065,.03);
    box(frame,paint,0,.68,-.76,.13,.05,.44);
    tube(frame,silver,[.17,.38,.1],[.19,.6,.92],.055,.075,12);
    shadow(car,1.25,2.75);
    let rider=null,look='';
    car.setRider=(outfit=0,hair=0)=>{
      if(display||look===outfit+':'+hair)return rider;
      look=outfit+':'+hair;if(rider)frame.remove(rider);
      rider=createWalker(outfit,hair);
      rider.userData.update(0,0);rider.userData.seatPose(1,0,.5);
      const {hands,chest}=rider.sockets;
      chest.rotation.x-=.2;
      for(const grip of hands){const arm=grip.parent.parent;arm.rotation.x+=1.05;}
      rider.traverse(o=>{if(o.isMesh&&shadowTexture&&o.material.map===shadowTexture)o.visible=false;});
      rider.position.set(0,.37,.22);rider.visible=false;frame.add(rider);
      car.rider=rider;return rider;
    };
    car.userData.dentsLog=[];
    car.userData.paint=tint=>{paint.color.setHex(tint||paintColor);car.userData.paintColor=paint.color.getHex()};
    car.userData.door=()=>{};
    car.userData.damageHit=()=>{};
    car.userData.repair=()=>{};
    car.userData.update=(time,dt,speed=0,steer=0,p)=>{
      const sec=clamp(dt,0,.077),v=abs(speed),ease=1-Math.exp(-sec*8);
      for(const w of wheels)w.rotation.x-=dt*speed/.34;
      // Lean into the corner, and lift the front while boosting from low speed.
      const tilt=clamp(-(p?.lateral||0)*.024-steer*Math.min(v,20)*.008,-.6,.6);
      lean.rotation.z+=(tilt-lean.rotation.z)*ease;
      const up=p?.wheelie&&v>2&&v<48?.52:0;
      pitch.rotation.x+=(up-pitch.rotation.x)*(1-Math.exp(-sec*(up?5:9)));
      head.color.setHex(p?.headlights?0xfffcea:0x8a979e);
      tail.color.setHex(p?.braking?0xff9a66:0xff2834);
    };
    return car;
  }
  // Monster truck: a lifted pickup shell over an open chassis on four giant tyres.
  // Has a car been stuck in one spot far longer than a red light? Off screen it is
  // recycled sooner, on screen only after a long wait.
  function jammed(car,x,z,time,seen){
    let a=car.anchor;
    if(!a||time-a.last>1||(x-a.x)**2+(z-a.z)**2>9)a=car.anchor={x,z,since:time,last:time};
    a.last=time;
    if(car.disabled||car.driverLeft||car.pullOver||car.jacking||car.damageParts?.flat||car.chaseHold&&seen)return false;
    const held=time-a.since;
    return held>35||held>18&&!seen;
  }
  root.trafficJammed=jammed;
  function createMonster(style){
    const paintColor=garageCars[style].color;
    const car=group(),body=group(),wheels=[],pivots=[];car.add(body);
    const paint=new T.MeshPhysicalMaterial({color:paintColor,metalness:.45,roughness:.24,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:.95});
    const black=mat(0x14181d,40,0x555555),tire=mat(0x1a1c1f,8,0x222222),sidewall=mat(0x4a4f55,20,0x333333),white=mat(0xf2f4f5,60,0x999999);
    const chrome=new T.MeshStandardMaterial({color:0xd5dce0,metalness:.85,roughness:.22,envMapIntensity:1});
    const glass=new T.MeshPhysicalMaterial({color:0x12283a,metalness:.3,roughness:.08,clearcoat:1,envMapIntensity:1.2});
    const spring=mat(0xffb300,70,0xffe08a),red=mat(0xd92b2b,60,0xff9999);
    const head=unlit(0x8a979e),tail=unlit(0xff2834),orange=unlit(0xff6a00),yellow=unlit(0xffd21f);
    const still=group();body.add(still);
    // A side profile drawn as [z,y] points, extruded across the truck.
    function slab(parent,m,points,width,x=0,bevel=.05,holes){
      const s=points instanceof T.Shape?points:new T.Shape(points.map(([z,y])=>new T.Vector2(z,y)));
      const g=new T.ExtrudeGeometry(s,{depth:width-bevel*2,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:2,curveSegments:16});
      g.translate(0,0,-(width-bevel*2)/2);g.rotateY(-PI/2);
      return add(parent,g,m,x,0,0);
    }
    const rod=(p,m,a,b,r,n=10)=>tube(p,m,a,b,r,r,n);
    const cone=(p,m,x,y,z,r,h,rx=0,n=8)=>{const o=add(p,new T.ConeGeometry(r,h,n),m,x,y,z);o.rotation.x=rx;return o};

    // Lower shell with real wheel arches cut out of it.
    const hull=new T.Shape(),a=Math.asin(.85/1.2);
    hull.moveTo(-2.75,1.95);hull.lineTo(-2.6,1.95);
    hull.absarc(-1.75,1.1,1.2,PI-a,a,true);
    hull.lineTo(.9,1.95);
    hull.absarc(1.75,1.1,1.2,PI-a,a,true);
    hull.lineTo(2.75,1.95);hull.lineTo(2.75,2.68);hull.lineTo(.6,2.72);hull.lineTo(-1.2,2.78);hull.lineTo(-2.55,2.6);hull.lineTo(-2.75,2.38);
    slab(still,paint,hull,2.3,0,.09);
    // Cab, windows and roof.
    slab(still,paint,[[-1.3,2.7],[-.78,3.56],[-.6,3.66],[.36,3.66],[.52,3.56],[.62,2.68]],2.06,0,.1);
    slab(still,glass,[[-1.245,2.84],[-.82,3.53],[-.74,3.53],[-1.165,2.84]],1.76,0,0);
    slab(still,glass,[[-1.02,2.86],[-.69,3.42],[-.2,3.46],[-.2,2.86]],2.085,0,0);
    slab(still,glass,[[-.07,2.86],[-.07,3.46],[.36,3.46],[.46,2.86]],2.085,0,0);
    slab(still,glass,[[.55,2.9],[.47,3.48],[.55,3.49],[.635,2.9]],1.7,0,0);
    // Bed: liner, rails and tailgate lip.
    box(still,black,0,2.725,1.66,1.94,.05,1.9);
    for(const s of [-1,1]){
      box(still,paint,s*1.06,2.82,1.66,.17,.22,2.04);
      rod(still,chrome,[s*1.06,3,.75],[s*1.06,3,2.55],.05);
      for(const z of [.75,1.65,2.55])rod(still,chrome,[s*1.06,2.9,z],[s*1.06,3,z],.04);
    }
    box(still,paint,0,2.82,2.64,2.2,.22,.14);
    // Fender flares, side steps and mirrors.
    for(const s of [-1,1]){
      for(const z of [-1.75,1.75]){
        const g=new T.TorusGeometry(1.24,.11,8,28,PI-2*.76);g.rotateZ(.76);g.rotateY(PI/2);
        add(still,g,black,s*1.19,1.1,z);
        for(let i=0;i<7;i++){const t=.86+i*(PI-1.72)/6;oval(still,chrome,s*1.3,1.1+1.24*Math.sin(t),z+1.24*cos(t),.035,.035,.035,true);}
      }
      rod(still,chrome,[s*1.27,1.78,-.8],[s*1.27,1.78,.8],.085);
      for(const z of [-.55,.55])rod(still,black,[s*.9,1.95,z],[s*1.27,1.78,z],.05);
      rod(still,black,[s*1.05,2.98,-1.05],[s*1.42,3.06,-1.1],.045);
      box(still,paint,s*1.46,3.13,-1.1,.12,.34,.24);box(still,chrome,s*1.46,3.13,-.975,.09,.28,.02);
      box(still,chrome,s*1.165,2.55,-.02,.03,.06,.24);
    }
    // Flames streaming back from the nose: orange, with a yellow heart.
    const flames=(scale,m,x)=>{
      const f=new T.Shape(),q=(z,y)=>[-2.7+(z+2.7)*scale,2.36+(y-2.36)*(.45+scale*.55)];
      const to=(c,p)=>f.quadraticCurveTo(...q(...c),...q(...p));
      f.moveTo(...q(-2.7,2.55));
      to([-1.6,2.74],[-.5,2.66]);to([.1,2.62],[.75,2.66]);to([-.2,2.52],[-1,2.5]);
      to([0,2.46],[1.35,2.34]);to([.1,2.32],[-1.05,2.3]);
      to([-.5,2.18],[.35,2.04]);to([-.7,2.08],[-1.2,2.24]);
      to([-1.6,2.42],[-2.2,2.3]);to([-2.55,2.24],[-2.7,2.2]);
      slab(still,m,f,.012,x,0);
    };
    for(const s of [-1,1]){flames(1,orange,s*1.157);flames(.7,yellow,s*1.168);}
    // Grille, teeth, lamps and bumpers.
    box(still,black,0,2.22,-2.755,1.34,.46,.04);
    for(let i=-4;i<=4;i++)box(still,chrome,i*.145,2.22,-2.79,.05,.44,.04);
    for(let i=-4;i<=4;i++){
      cone(still,white,i*.145+0,2.385,-2.82,.065,.2,PI,4);
      if(i<4)cone(still,white,i*.145+.072,2.06,-2.82,.065,.2,0,4);
    }
    for(const s of [-1,1]){
      for(const x of [.8,1.0]){
        rod(still,chrome,[s*x,2.3,-2.7],[s*x,2.3,-2.79],.105,14);
        rod(still,head,[s*x,2.3,-2.79],[s*x,2.3,-2.81],.075,14);
      }
      box(still,tail,s*.97,2.36,2.76,.16,.52,.04);
      box(still,black,s*.9,1.45,2.62,.5,.55,.05);
    }
    for(const [z,dir] of [[-2.86,-1],[2.86,1]]){
      rod(still,chrome,[-1.18,1.9,z],[1.18,1.9,z],.11,14);
      for(const s of [-1,1]){
        rod(still,chrome,[s*.7,1.9,z],[s*.7,2.3,z-dir*.02],.06);
        rod(still,black,[s*.7,1.9,z],[s*.7,1.8,z-dir*.5],.07);
        const hook=add(still,new T.TorusGeometry(.11,.035,8,14),red,s*.42,1.78,z+dir*.06);hook.rotation.y=PI/2;
      }
      rod(still,chrome,[-.7,2.3,z-dir*.02],[.7,2.3,z-dir*.02],.06);
    }
    // Blower through the hood.
    box(still,black,0,2.8,-1.8,.82,.12,.82);
    box(still,chrome,0,2.95,-1.8,.62,.24,.66);
    for(let i=0;i<5;i++)box(still,black,0,2.95,-2.05+i*.125,.66,.16,.03);
    for(const s of [-1,1])rod(still,chrome,[s*.17,3.05,-1.8],[s*.17,3.2,-1.8],.13,14);
    box(still,red,0,3.3,-1.82,.72,.22,.56);
    box(still,black,0,3.3,-2.11,.62,.14,.03);
    rod(still,chrome,[-.36,2.88,-2.16],[.36,2.88,-2.16],.09,14);
    // Roll bar, roof lights, exhaust stacks and a whip flag.
    for(const s of [-1,1]){
      rod(still,black,[s*.92,2.72,.95],[s*.86,3.72,.78],.075);
      rod(still,black,[s*.86,3.72,.78],[s*.92,2.72,1.7],.065);
      rod(still,chrome,[s*.62,2.6,.76],[s*.62,4.05,.76],.11,14);
      rod(still,chrome,[s*.62,4.05,.76],[s*.62,4.32,.9],.13,14);
      rod(still,black,[s*.62,4.3,.89],[s*.62,4.335,.908],.1,14);
    }
    rod(still,black,[-.86,3.72,.78],[.86,3.72,.78],.075);
    box(still,black,0,3.76,-.42,1.8,.08,.16);
    for(const x of [-.66,-.22,.22,.66]){
      rod(still,black,[x,3.9,-.36],[x,3.9,-.52],.16,14);
      rod(still,head,[x,3.9,-.52],[x,3.9,-.545],.125,14);
    }
    rod(still,black,[-1.02,2.9,2.55],[-1.02,4.55,2.62],.018,6);
    slab(still,red,[[2.62,4.55],[3.3,4.39],[2.62,4.2]],.02,-1.02,0);
    // Chassis: rails, skid plates and engine sump.
    for(const s of [-1,1]){
      rod(still,black,[s*.55,1.78,-2.45],[s*.55,1.78,2.45],.1);
      for(const z of [-1.75,1.75]){
        // Coil-over shocks and four-link bars down to each axle.
        const pts=[],from=new T.Vector3(s*.82,1.16,z),to=new T.Vector3(s*.62,1.96,z*.93);
        const dir=to.clone().sub(from),u=new T.Vector3(0,0,1),v=new T.Vector3().crossVectors(dir,u).normalize(),w=new T.Vector3().crossVectors(v,dir).normalize();
        for(let i=0;i<=90;i++){const k=i/90,t=k*TAU*7;pts.push(from.clone().addScaledVector(dir,k).addScaledVector(v,cos(t)*.15).addScaledVector(w,sin(t)*.15));}
        add(still,new T.TubeGeometry(new T.CatmullRomCurve3(pts),120,.035,6),spring);
        rod(still,chrome,[from.x,from.y,from.z],[to.x,to.y,to.z],.065);
        rod(still,chrome,[s*.5,1.02,z],[s*.4,1.68,z*.25],.06);
      }
    }
    for(const z of [-1.75,-.6,.6,1.75])rod(still,black,[-.55,1.78,z],[.55,1.78,z],.07);
    box(still,black,0,1.78,-.2,.9,.34,1.2);
    box(still,chrome,0,1.6,-2.2,1.05,.05,.7,.42);
    box(still,chrome,0,1.6,2.2,1.05,.05,.7,-.42);
    rod(still,chrome,[0,1.6,-.2],[0,1.12,-1.75],.07);rod(still,chrome,[0,1.6,-.2],[0,1.12,1.75],.07);
    const shell=bake(still);body.remove(still);body.add(shell);
    // Name on both bed sides and the tailgate, after baking so the lettering keeps its texture.
    const name=[['CRUSHER','#06210d',118,134],['CRUSHER','#ffffff',118,128]];
    for(const s of [-1,1])label(body,name,1.55,.62,s*1.172,2.5,1.72).rotation.y=s*PI/2;
    label(body,name,1.6,.66,0,2.38,2.762);

    // Axles stay with the wheels while the body bounces.
    const axles=group();
    for(const z of [-1.75,1.75]){
      rod(axles,black,[-1.25,1.1,z],[1.25,1.1,z],.13,12);
      oval(axles,black,0,1.1,z,.34,.3,.3);
      rod(axles,chrome,[0,1.1,z+(z<0?-.27:.27)],[0,1.1,z+(z<0?-.33:.33)],.2,12);
    }
    car.add(bake(axles));
    // One tyre and rim, built per side so the dished face points outward.
    function wheel(s){
      const w=group();
      const profile=[[.6,-.4],[.74,-.47],[.92,-.48],[1.02,-.42],[1.06,-.26],[1.06,.26],[1.02,.42],[.92,.48],[.74,.47],[.6,.4]].map(([r,x])=>new T.Vector2(r,x));
      add(w,new T.LatheGeometry(profile,32),tire).rotation.z=PI/2;
      for(let j=0;j<16;j++)for(const side of [-1,1]){
        const step=group();w.add(step);step.rotation.x=(j+(side>0?.5:0))*TAU/16;
        box(step,tire,side*.22,1.09,0,.5,.13,.17).rotation.y=side*.55;
        box(step,tire,side*.45,1.0,0,.09,.14,.2);
      }
      add(w,new T.TorusGeometry(.82,.022,6,36),sidewall,s*.485,0,0).rotation.y=PI/2;
      for(let j=0;j<12;j++){const t=j*TAU/12;box(w,sidewall,s*.483,cos(t)*.73,sin(t)*.73,.02,.07,.2,t);}
      rod(w,black,[-.42,0,0],[s*.4,0,0],.6,28);
      add(w,new T.TorusGeometry(.575,.055,10,36),chrome,s*.46,0,0).rotation.y=PI/2;
      for(let j=0;j<18;j++){const t=j*TAU/18;oval(w,black,s*.515,cos(t)*.575,sin(t)*.575,.022,.028,.028,true);}
      for(let j=0;j<8;j++){
        const t=j*TAU/8;
        for(const d of [-.075,.075])rod(w,chrome,[s*.5,cos(t+d*1.2)*.13,sin(t+d*1.2)*.13],[s*.43,cos(t+d*.55)*.54,sin(t+d*.55)*.54],.036,6);
      }
      rod(w,paint,[s*.42,0,0],[s*.56,0,0],.19,16);
      rod(w,chrome,[s*.56,0,0],[s*.68,0,0],.085,12);
      for(let j=0;j<8;j++){const t=(j+.5)*TAU/8;rod(w,chrome,[s*.56,cos(t)*.14,sin(t)*.14],[s*.6,cos(t)*.14,sin(t)*.14],.022,6);}
      return bake(w);
    }
    for(const z of [-1.75,1.75])for(const s of [-1,1]){
      const pivot=group(),spin=group();car.add(pivot);pivot.add(spin);pivot.position.set(s*1.57,1.1,z);
      spin.add(wheel(s));wheels.push(spin);if(z<0)pivots.push(pivot);
    }
    // Flames from the stacks under power.
    const fire=[-1,1].map(s=>{
      const f=group();body.add(f);f.position.set(s*.62,4.36,.92);f.rotation.x=.5;f.visible=false;
      cone(f,orange,0,.22,0,.12,.46);cone(f,yellow,0,.14,0,.075,.3);return f;
    });
    shadow(car,4.6,7);
    car.wheelMounts=[];car.lift=0;
    car.userData.dentsLog=[];
    car.userData.paint=tint=>{paint.color.setHex(tint||paintColor);car.userData.paintColor=paint.color.getHex()};
    car.userData.door=()=>{};car.userData.damageHit=()=>{};car.userData.repair=()=>{};
    let bounce=0,last=0;
    car.userData.update=(time,dt,speed=0,steer=0,p)=>{
      const sec=clamp(dt,0,.077);
      for(const w of wheels)w.rotation.x-=sec*speed/1.12;
      for(const v of pivots)v.rotation.y=-steer*.4;
      // The body rides up and rocks while something is under the tyres.
      bounce+=(car.lift-bounce)*(1-Math.exp(-sec*11));car.lift=Math.max(0,car.lift-sec*2.4);
      body.position.y=bounce*.55+Math.sin(time*9)*Math.min(abs(speed),20)*.0012;
      body.rotation.x=bounce*.09*Math.sin(time*13);
      body.rotation.z=bounce*.07*Math.sin(time*10)-steer*Math.min(abs(speed),25)*.0016;
      const gain=sec?(abs(speed)-last)/sec:0;last=abs(speed);
      for(const f of fire){f.visible=gain>3&&abs(speed)>2;f.scale.y=.75+.5*abs(sin(time*31+f.position.x));}
      head.color.setHex(p?.headlights?0xfffcea:0xaab6bd);
      tail.color.setHex(p?.braking?0xff9a66:0xff2834);
    };
    return car;
  }
  function createCar(style=0,display=false,police=false){
    if(garageCars[style].bike)return createBike(style,display);
    if(garageCars[style].monster)return createMonster(style);
    const paintColor=garageCars[style].color;
    const car=group(),fixed=group(),body=group(),wheels=[];
    const finish=(color,metalness,roughness,clearcoat=0)=>new T.MeshPhysicalMaterial({
     color,metalness,roughness,clearcoat,clearcoatRoughness:.14,envMapIntensity:.68
    });
    const orange=finish(paintColor,.32,.29,.85),burnt=mat(style<4?0xbd3409:0x252937,65,0xe6b798),black=mat(0x12171b,56,0x777777);
    const glass=finish(0x182f40,.16,.15,.9),silver=finish(0x9aa6aa,.68,.34),chrome=finish(0xe2e7ea,.92,.19);
    const red=unlit(0xff2834),redHot=unlit(0xff8373),white=unlit(0xe5fbff),tire=mat(0x151719,5,0x111111),grille=mat(0x080c12,5,0x111111);
    const stations=[
      [-2.32,.76,.493,.535],[-2.26,.885,.544,.571],[-2.09,.937,.625,.626],[-1.87,.979,.722,.683],[-1.51,.994,.817,.728],[-1.33,.997,.816,.752],[-1.04,.963,.797,.781],[-.82,.949,.796,.805],[-.34,.945,.813,.823],[.45,.949,.849,.866],[.93,.993,.906,.885],[1.35,1.014,.977,.906],[1.63,1.01,.980,.894],[1.93,.982,.929,.896],[2.15,.944,.892,.876],[2.27,.894,.852,.851],[2.30,.843,.799,.805]
    ];
    function sample(z){
      let i=1;while(i<stations.length-1&&stations[i][0]<z)i++;
      const a=stations[i-1],b=stations[i],t=clamp((z-a[0])/(b[0]-a[0]),0,1);
      return a.map((v,j)=>v+(b[j]-v)*t);
    }
    const doorFront=-.82;
    const doorRear=style===6?.39:style===4||style===5||style===8?.36:.53;
    const doors=[-1,1].map(side=>({side,parts:display?fixed:group()}));
    const doorParts=side=>doors[side<0?0:1].parts;
    let zs=stations.map(v=>v[0]).concat([-.698,-.522,-.188,.011,.215,.348,.567,.749,.84,1.784,2.028,-1.98]);
    for(const center of [-1.415,1.408]){
      zs.push(center-.413,center+.413);
      for(let i=0;i<=20;i++)zs.push(center-.396*cos(i*PI/20));
    }
    zs=[...new Set([...zs,doorFront,doorRear])].sort((a,b)=>a-b);
    const rows=zs.map(z=>{
      const [,w,h,mid]=sample(z),dist=Math.min(abs(z+1.415),abs(z-1.408));
      let low=dist<=.3961?.348+Math.sqrt(Math.max(0,.396*.396-dist*dist)):.168;
      if(z<-1.82||z>1.81)low+=Math.max(0,abs(z)-1.82)*.128;
      const side=[[w*.938,low,z],[w*.969,low+.01,z],[w*.981,low+.046*(h-low),z],[w*.979,low+.41*(h-low),z],[w*.998,low+.65*(h-low),z],[w,low+.79*(h-low),z],[w*.986,low+.885*(h-low),z],[w*.95,low+.965*(h-low),z],[w*.893,h,z],[w*.79,h-.007,z],[w*.7,mid+(h-mid)*.49,z],[w*.54,mid,z]];
      return [...side.map(([x,y,z])=>[-x,y,z]),[0,mid+.014,z],...side.slice().reverse(),side[0].map((a,i)=>i===0?-a:a)];
    });
    loft(fixed,orange,rows,true,display?null:(i,j)=>{
      if(zs[i-1]<doorFront||zs[i]>doorRear)return;
      if(j>=3&&j<=10)return doorParts(-1);
      if(j>=15&&j<=22)return doorParts(1);
    });
    for(const {side,parts} of doors){
      const panel=rows.filter((row,i)=>zs[i]>=doorFront&&zs[i]<=doorRear)
        .map(row=>side<0?row.slice(2,11):row.slice(14,23).reverse());
      const liner=panel.map(row=>row.map(([x,y,z])=>[x-side*.045,y,z]));
      if(side<0)liner.forEach(row=>row.reverse());
      loft(parts,black,liner);
      const outline=[...panel[0],...panel.slice(1).map(row=>row.at(-1)),
        ...panel.at(-1).slice(0,-1).reverse(),...panel.slice(0,-1).reverse().map(row=>row[0])];
      for(let i=1;i<outline.length;i++)tube(parts,black,outline[i-1],outline[i],.008,.008,5);
    }
    function sideGlass(profile){
      const rows=profile.slice();
      for(const z of [doorFront,doorRear]){
        const i=rows.findIndex(row=>row[0]>=z);
        if(i<=0||rows[i][0]===z)continue;
        const a=rows[i-1],b=rows[i],f=(z-a[0])/(b[0]-a[0]);
        rows.splice(i,0,[z,...a.slice(1).map((v,j)=>mixNum(v,b[j+1],f))]);
      }
      loft(fixed,glass,rows.map(glassRow),false,display?null:(i,j)=>{
        if(rows[i-1][0]<doorFront||rows[i][0]>doorRear)return;
        if(j<=3)return doorParts(-1);
        if(j>=8)return doorParts(1);
      });
      return rows;
    }
    const glassRow=([z,w,y,h,tw])=>[[-w,y,z],[-w*.994,y+(h-y)*.12,z],[-tw-.042,y+.883*(h-y),z],[-tw,h-.018,z],[-tw*.85,h,z],[0,h+.016,z],[tw*.85,h,z],[tw,h-.018,z],[tw+.042,y+.883*(h-y),z],[w*.994,y+(h-y)*.12,z],[w,y,z]];
    glass.side=T.DoubleSide;
    let canopy;
    if(style<4){
      // The glasshouse narrows in plan as it rises. Body-colored pillars continue into the rear haunches.
      canopy=style===2?[[-1.06,.8,.8,.84,.75],[-.63,.853,.81,1.56,.76],
        [.2,.853,.84,1.62,.78],[1.14,.853,.89,1.62,.78],[1.95,.84,.93,1.56,.76],[2.08,.78,.91,.94,.72]]:
        style===3?[[-1.06,.784,.8,.82,.73],[-.54,.803,.82,1.37,.73],[.2,.8,.85,1.43,.74],
        [.78,.80,.89,1.43,.74],[1.6,.775,.9,1.42,.73],[1.93,.74,.9,.96,.68]]:
        [[-1.06,.784,.777,.807,.748],[-.96,.825,.798,.866,.745],[-.64,.829,.819,1.072,.687],[-.30,.815,.841,1.262,.646],[-.14,.807,.846,1.314,.643],[.12,.809,.855,1.343,.643],[.5,.815,.874,1.332,.647],[.76,.81,.89,1.276,.661],[1.04,.766,.897,1.161,.659],[1.37,.719,.905,1.013,.65],[1.66,.65,.898,.913,.613]];
      const windowRows=sideGlass(canopy);
      loft(fixed,style===3?black:orange,(style===2||style===3?canopy.slice(1,-1):canopy.slice(3,8)).map(([z,w,y,h,tw])=>[[-tw-.04,h-.033,z],[-tw,h-.01,z],[-tw*.87,h+.009,z],[0,h+.024,z],[tw*.87,h+.009,z],[tw,h-.01,z],[tw+.04,h-.033,z]]));
      for(const s of [-1,1]){
        const row=([z,w,y,h,t],i)=>[s*(t+.021),h-.024,z];
        for(let i=1;i<windowRows.length-1;i++){
          const a=windowRows[i-1],b=windowRows[i];
          const trim=a[0]>=doorFront&&b[0]<=doorRear?doorParts(s):fixed;
          tube(trim,orange,row(a),row(b),.033,.035,8);
          tube(trim,black,[s*a[1],a[2]+.003,a[0]],[s*b[1],b[2]+.003,b[0]],.014,.014,6);
        }
        if(style===2||style===3){
          for(const [z,w,y,h,tw] of canopy.slice(2,-1)){
            tube(z<doorRear?doorParts(s):fixed,orange,[s*w,y,z],[s*(tw+.03),h,z],.043,.038,8);
          }
          continue;
        }
        tube(doorParts(s),black,[s*.817,.868,.38],[s*.668,1.302,.4],.035,.026,6);
        tube(fixed,orange,[s*.811,.877,.71],[s*.672,1.29,.63],.059,.035,8);
        const fin=canopy.slice(6).map(([z,w,y,h,tw],i)=>[[s*(tw-.045),h-.006,z],[s*(tw+.032),h+.006,z],[s*(tw+.079),h-.038,z],[s*(w+.044),y+.035,z],[s*(w+.104),y-.025,z]]);
        if(s<0)fin.forEach(a=>a.reverse());loft(fixed,orange,fin);
      }
    }else{
      // Keep the chassis, wheels, lamps and impact zones common to the fleet.
      // Each cabin is a series of cross sections from windshield to rear deck.
      const muscle=style===4,sedan=style===5,pickup=style===6,openTop=style===7,ev=style===8,hyper=style===9;
      const trim=sedan?chrome:black;
      const profile=muscle?[[-.89,.79],[-.23,1.38],[.09,1.42],[.71,1.41],[1.49,.91]]:
        sedan?[[-1.12,.78],[-.39,1.46],[.08,1.53],[.95,1.5],[1.76,.89]]:
        pickup?[[-1.09,.81],[-.57,1.65],[-.35,1.68],[.38,1.67],[.45,.88]]:
        openTop?[[-1.02,.81],[-.43,1.27]]:
        ev?[[-1.38,.75],[-.68,1.26],[-.13,1.45],[.38,1.49],[.91,1.41],[1.54,1.15],[2.11,.87]]:
        [[-1.28,.8],[-.54,1.15],[-.24,1.23],[.32,1.21],[.99,.91]];
      const width=pickup?.81:hyper?.62:.7;
      const cross=profile.map(([z,h])=>[z,pickup?.88:.819,sample(z)[3]-.025,h,width]);
      const roof=cross.slice(1,-1);
      const windowRows=openTop?cross:sideGlass(cross);
      if(!openTop){
        loft(fixed,ev?black:orange,roof.map(([z,w,y,h,r])=>
          [[-r-.06,h-.054,z],[-r,h+.015,z],[0,h+.04,z],[r,h+.015,z],[r+.06,h-.054,z]]));
      }else{
        loft(fixed,glass,[[[-.81,.8,-1.02],[0,.79,-1.09],[.81,.8,-1.02]],
          [[-.7,1.27,-.43],[0,1.29,-.48],[.7,1.27,-.43]]]);
        tube(fixed,trim,[-.73,1.27,-.43],[.73,1.27,-.43],.034);
        box(fixed,black,0,.885,.155,1.61,.145,1.26);
        box(fixed,black,0,.967,-.423,1.51,.09,.23);
        // Seated driver and exposed cockpit.
        oval(fixed,0x253447,-.38,1.067,.19,.21,.22,.16);
        oval(fixed,0xa66342,-.38,1.324,.15,.112,.146,.114);
        oval(fixed,black,-.38,1.403,.16,.128,.092,.128);
        const wheel=add(fixed,new T.TorusGeometry(.14,.019,6,18),black,-.38,1.05,-.205);
        wheel.rotation.x=-.42;
        for(const s of [-1,1]){
          tube(fixed,0x253447,[-.38+s*.17,1.13,.14],[-.38+s*.127,1.05,-.205],.054);
          oval(fixed,0xa66342,-.38+s*.127,1.05,-.205,.047,.053,.054);
        }
      }
      for(const s of [-1,1]){
        for(let i=1;i<windowRows.length;i++){
          const edge=([z,w,y,h])=>[s*(width+.025),h-.018,z];
          const a=windowRows[i-1],b=windowRows[i];
          tube(!openTop&&a[0]>=doorFront&&b[0]<=doorRear?doorParts(s):fixed,trim,edge(a),edge(b),.037);
        }
        const base=cross[0],last=cross.at(-1);
        const pillar=(a,b,r)=>tube(fixed,orange,[s*a[1],a[2],a[0]],[s*(width+.03),b[3],b[0]],r);
        pillar(base,cross[1],.042);
        if(!openTop)pillar(last,roof.at(-1),hyper?.105:.075);
        if(sedan||ev||muscle)tube(fixed,black,[s*.823,.83,.36],[s*(width+.023),muscle?1.4:1.49,.36],.045);
        if(sedan||ev){
          box(fixed,chrome,s*.955,.794,.843,.031,.024,.14);
          const belt=z=>[s*.828,mixNum(.824,.914,(z+.94)/2.3),z];
          tube(fixed,trim,belt(-.94),belt(doorFront),.018);
          tube(doorParts(s),trim,belt(doorFront),belt(doorRear),.018);
          tube(fixed,trim,belt(doorRear),belt(1.36),.018);
        }
        if(muscle){
          box(fixed,black,s*.191,.822,-1.43,.235,.034,.96,-.091);
          box(fixed,black,s*.191,1.454,.238,.235,.02,.92);
          box(fixed,black,s*.19,.93,1.816,.235,.034,.599,.06);
          for(const [a,b] of [[-.965,doorFront],[doorFront,doorRear],[doorRear,.965]]){
            box(a===doorFront?doorParts(s):fixed,black,s*.986,.503,(a+b)/2,.023,.081,b-a);
          }
          for(let j=0;j<2;j++)tube(fixed,white,[s*(.58+j*.19),.584,-2.31],[s*(.58+j*.19),.584,-2.35],.078);
        }
        if(pickup){
          box(fixed,orange,s*.905,1.014,1.344,.155,.27,1.85);
          box(fixed,black,s*.9,1.16,1.344,.18,.043,1.88);
          box(fixed,red,s*.876,.956,2.293,.111,.329,.06);
          box(fixed,chrome,s*1.004,.209,-.11,.134,.087,1.76);
          box(fixed,black,s*.823,.632,-2.329,.053,.572,.083);
          box(fixed,white,s*.663,.682,-2.297,.281,.135,.059);
          box(fixed,black,s*.855,.848,-1.756,.111,.07,.91);
        }
        if(openTop){
          box(fixed,0xb46838,s*.38,1.047,.394,.48,.32,.14,.15);
          oval(fixed,0xb46838,s*.38,1.246,.443,.159,.128,.087);
          const hoop=add(fixed,new T.TorusGeometry(.209,.032,7,24),chrome,s*.38,1.158,.57);
          hoop.rotation.x=.16;
          oval(fixed,orange,s*.38,.93,.921,.329,.17,.439);
        }
        if(hyper){
          oval(fixed,grille,s*.96,.62,.615,.079,.222,.373).rotation.x=-.53;
          tube(fixed,orange,[s*.68,1.183,.32],[s*.868,.938,1.84],.079,.105);
          box(fixed,black,s*.965,.179,.04,.178,.078,2.19);
          box(fixed,black,s*.653,1.079,1.952,.066,.44,.168,.24);
          box(fixed,black,s*1.04,1.305,2.012,.036,.204,.512);
        }
      }
      if(pickup){
        band(fixed,orange,[[-2.28,.891,.37,.822],[-1.91,.948,.529,.898],[-1.08,.94,.685,.917]]);
        box(fixed,grille,0,.637,-2.304,1.024,.356,.047);
        for(let j=-2;j<=2;j++)box(fixed,silver,0,.645+j*.064,-2.336,.955,.018,.012);
        box(fixed,black,0,.321,-2.342,1.9,.124,.122);
        box(fixed,black,0,.389,-2.348,1.67,.056,.108);
        box(fixed,black,0,.92,.013,1.43,.15,.875);
        box(fixed,glass,0,1.385,.439,1.489,.437,.053);
        box(fixed,black,0,.968,1.32,1.658,.038,1.72);
        for(let i=-5;i<=5;i++)box(fixed,0x394048,i*.141,.993,1.32,.039,.031,1.72);
        box(fixed,orange,0,1.013,2.219,1.66,.303,.1);
        box(fixed,black,0,1.062,2.289,.312,.072,.021);
        box(fixed,chrome,0,.356,2.29,1.84,.113,.19);
        car.scale.set(1.07,1.13,1.08);
      }
      if(sedan){
        box(fixed,chrome,0,.507,-2.322,.82,.328,.042);
        for(let i=-8;i<=8;i++)box(fixed,black,i*.045,.507,-2.348,.025,.28,.021);
        box(fixed,chrome,0,.782,2.323,1.49,.028,.037);
        car.scale.z=1.075;
      }
      if(muscle)box(fixed,black,0,.563,-2.308,1.72,.211,.069);
      if(ev){
        box(fixed,white,0,.558,-2.34,1.53,.029,.042);
        box(fixed,red,0,.804,2.337,1.583,.032,.024);
      }
      if(openTop)car.scale.set(.94,.99,.908);
      if(hyper){
        box(fixed,black,0,1.282,2.012,2.1,.081,.408,.094);
        for(let k=0;k<6;k++)box(fixed,black,0,.958,1.087+.126*k,1.12,.052,.083);
        car.scale.set(1.057,.94,1);
      }
    }
    for(const s of [-1,1]){
      // Splitters, rocker rails and side intakes
      tube(fixed,black,[s*.939,.163,-.999],[s*.951,.163,.998],.045,.046,7);
      tube(fixed,burnt,[s*.934,.236,-.967],[s*.974,.306,.914],.026,.053,6);
      if(style<4||style===7){
        oval(fixed,black,s*.950,.551,.78,.031,.133,.227).rotation.x=-.42;
        tube(fixed,orange,[s*.960,.39,.59],[s*.984,.722,.902],.021,.037,7);
      }
      const parts=doorParts(s),handleZ=doorRear-.135,handleX=sample(handleZ)[1];
      const handle=doors[s<0?0:1].handle=new T.Vector3(s*(handleX+.021),.774,handleZ);
      box(parts,black,s*handleX,.774,handleZ,.025,.025,.179);
      box(parts,silver,handle.x,.78,handleZ,.016,.01,.11);
      tube(parts,black,[s*.81,.844,-.618],[s*.976,.925,-.593],.03,.027);
      oval(parts,orange,s*.991,.945,-.584,.137,.061,.084);
      oval(parts,black,s*.995,.938,-.536,.116,.05,.047);
      // Laminated clear LED strips at the leading corners
      const lamp=oval(fixed,black,s*.702,.607,-2.093,.19,.038,.224);lamp.rotation.x=-.33;lamp.rotation.y=-s*.20;
      for(const x of [.608,.748]){
        tube(fixed,white,[s*x,.584,-2.246],[s*(x+.112),.677,-2.014],.015,.018,8);
      }
      box(fixed,grille,s*.673,.38,-2.255,.32,.168,.079).rotation.y=-s*.185;
      for(let i=0;i<3;i++)box(fixed,black,s*.687,.322+i*.048,-2.303,.264,.01,.012);
      tube(fixed,black,[s*.79,.775,-1.66],[s*.59,.829,-.993],.008,.009,6);
      // Rear fascia, reflectors, and quad exhausts
      if(style!==8)for(const x of [.62,.761]){
        tube(fixed,chrome,[s*x,.281,2.182],[s*x,.281,2.331],.066,.069,16);
        tube(fixed,grille,[s*x,.281,2.327],[s*x,.281,2.339],.055,.055,16);
      }
      box(fixed,red,s*.843,.421,2.275,.112,.022,.024);
      for(let i=0;i<3;i++){
        const x=.37+.179*i;
        box(fixed,red,s*x,.717,2.329,.167,.052,.021);
        box(fixed,redHot,s*x,.731,2.342,.156,.009,.004);
      }
      tube(fixed,red,[s*.794,.717,2.321],[s*.908,.76,2.212],.027,.023,8);
      tube(fixed,red,[s*.794,.717,2.321],[s*.77,.653,2.331],.023,.023,8);
      tube(fixed,red,[s*.77,.653,2.331],[s*.51,.653,2.331],.016,.01,8);
      if(style<4||style===7||style===9)for(let k=0;k<4;k++)box(fixed,black,s*(.45+k*.084),.918,1.866,.041,.027,.24,.058);
      // Dark inner wheel wells trace the outer arches.
      for(const z of [-1.415,1.408]){
        const ring=[];for(let i=0;i<=18;i++){
          const a=i*PI/18,zp=z+.393*cos(a),y=.347+.393*sin(a),w=sample(zp)[1]*.967;
          ring.push([[s*w,y,zp],[s*(w-.231),y+.006,zp]]);
        }
        const f=plain(0x131319);f.side=T.DoubleSide;
        loft(fixed,f,ring);
      }
    }
    box(fixed,grille,0,.367,-2.314,.907,.163,.031);box(fixed,black,0,.216,-2.231,1.8,.058,.21);
    for(let k=-3;k<=3;k++)box(fixed,black,k*.111,.366,-2.335,.013,.143,.022);
    band(fixed,black,[[2.21,.954,.591,.806],[2.299,.884,.581,.804],[2.321,.814,.59,.78]]);
    box(fixed,red,0,.716,2.328,.581,.025,.012);
    box(fixed,black,0,.272,2.231,1.77,.147,.168);
    for(let i=-2;i<=2;i++)box(fixed,grille,i*.186,.211,2.228,.031,.102,.24,.07);
    box(fixed,black,0,.463,2.305,.566,.234,.03);
    const wingParts=group();
    band(wingParts,black,[[2.104,.898,.871,.888],[2.2,.915,.88,.906],[2.277,.882,.908,.935]]);
    box(wingParts,red,0,.91,2.277,.487,.015,.011);
    // Fine conductive traces on the back glass follow the curve of the roof.
    const glassLine=mat(0x344759,30);
    if(canopy&&canopy.length>10)for(let i=7;i<=9;i++){
      for(const f of [.23,.63]){
        const a=canopy[i],b=canopy[i+1],z=a[0]+f*(b[0]-a[0]),y=a[3]+f*(b[3]-a[3]),w=(a[4]+f*(b[4]-a[4]))*.81;
        for(const s of [-1,1])tube(fixed,glassLine,[0,y+.018,z],[s*w,y+.004,z],.0025,.0025,4);
      }
    }
    // Sculpted luggage lid & twin dark fins.
    for(const s of [-1,1])tube(fixed,black,[s*.621,.925,1.626],[s*.671,.905,2.093],.008,.009,6);
    // Keep a rest pose for the shell. Only impact events and repairs touch the vertex buffers.
    if(style===1){
      for(const s of [-1,1])box(fixed,black,s*.6,1.11,1.87,.09,.48,.16);
      box(fixed,black,0,1.35,1.87,2.14,.1,.46);
      for(const s of [-1,1])box(fixed,black,s*.99,.21,0,.14,.17,2.25);
    }else if(style===2){
      for(const s of [-1,1])box(fixed,black,s*.66,1.66,.65,.08,.09,2.27);
      car.scale.set(1.03,1.09,1);
    }else if(style===3){
      car.scale.set(.92,1,.8);
    }
    // Display copies share a lightweight static mesh, without damage or weapon state.
    if(display){
      fixed.add(wingParts);
      for(const z of [-1.415,1.408])for(const s of [-1,1]){
        tube(fixed,tire,[s*.75,.35,z],[s*.989,.35,z],.35,.35,20);
        tube(fixed,silver,[s*.989,.35,z],[s*1.004,.35,z],.24,.24,16);
        tube(fixed,black,[s*1.004,.35,z],[s*1.01,.35,z],.17,.17,16);
      }
      car.add(bake(fixed,true));shadow(car,3.15,6.35);
      return car;
    }
    const plate=label(body,[[null,"#f5ae1f",256,0],[null,"#10243b",52,0],[null,"#10243b",18,238],["NEW YORK","#fffcee",42,28],["NYC 7180","#16273e",110,145]],.514,.201,0,.467,2.325);
    car.userData.setPlate=(number,replacement=false)=>{
      const texture=plate.material.map,canvas=texture.image,ctx=canvas.getContext('2d');
      ctx.fillStyle=replacement?'#e9edf2':'#f5ae1f';ctx.fillRect(0,52,512,186);
      ctx.fillStyle='#16273e';ctx.font='900 110px Arial, sans-serif';
      ctx.fillText(number||'NYC · 718',256,145,470);
      texture.needsUpdate=true;
    };
    const lettering=label(body,[[style<4?"A  T  L  A  S":garageCars[style].name.toUpperCase(),"#d6dee4",74,110]],.426,.147,0,.62,2.333);
    if(police)for(const side of [-1,1]){
      const badge=label(doorParts(side),[[null,'#102d56',256,0],['CITY POLICE','#ffffff',112,132]],.95,.18,side*1.012,.655,-.23);
      badge.rotation.y=side*PI/2;
    }
    const section=bake(fixed),tail=bake(wingParts),hinge=group();
    body.add(section);hinge.position.set(0,.886,2.11);body.add(hinge);
    tail.position.copy(hinge.position).negate();hinge.add(tail);car.add(body);
    for(const door of doors){
      const pivot=door.pivot=group();
      pivot.name=door.side<0?'Left front door':'Right front door';
      pivot.position.set(door.side*sample(doorFront)[1],0,doorFront);
      const skin=door.skin=bake(door.parts);
      skin.position.copy(pivot.position).negate();
      pivot.add(skin);body.add(pivot);
    }
    for(const decal of [plate,lettering]){
      decal.geometry.translate(decal.position.x,decal.position.y,decal.position.z);
      decal.position.set(0,0,0);
    }
    const components=[],glows=[],headGlows=[];
    let total=0,front=0,rear=0,twist=0,recoil=0,wobble=0,spring=0,springRate=0,plateSkew=0;
    let randomSeed=3127;
    function rand(){randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0;return randomSeed/4294967296;}
    // Red holds bare metal scuffs and green holds exposed primer.
    function damageAtlas(){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=768;
      const g=canvas.getContext('2d');
      g.fillStyle='#000';g.fillRect(0,0,768,768);g.globalCompositeOperation='lighter';
      const line=(ax,ay,bx,by,w,c)=>{
        g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);g.stroke();
      };
      for(let k=0;k<126;k++){
        const x=rand()*768,y=rand()*768,l=14+rand()*98,theta=(rand()-.5)*.76+(k%4==0?1.45:0);
        const a=cos(theta),b=sin(theta);
        for(let j=0;j<11;j++){
          const off=(rand()-.5)*29,off2=(rand()-.5)*l*.64;
          const ax=x-b*off+a*off2,ay=y+a*off+b*off2,dx=l*(.2+rand()*.91);
          const w=rand()**3*6+.54;
          line(ax,ay,ax+a*dx,ay+b*dx+rand()*3,w*1.82,'#003400');
          line(ax,ay,ax+a*dx,ay+b*dx+rand()*3,w,'#850000');
        }
      }
      for(let k=0;k<5800;k++){
        g.fillStyle=k%2?'#640000':'#007000';g.fillRect(rand()*768,rand()*768,rand()*4+1,rand()*2+1);
      }
      const tex=new T.CanvasTexture(canvas);tex.flipY=false;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
      return tex;
    }
    const maskTex=damageAtlas(),glassMap=crackFinishes()[0].map;
    const glassHits=Array.from({length:8},()=>new T.Vector4());let nextGlassHit=0;
    function panelFinish(material,isGlass){
      material.customProgramCacheKey=()=>isGlass?'impact-glass':'enamel-2';
      material.onBeforeCompile=shader=>{
        shader.uniforms.wreckMap={value:maskTex};
        if(isGlass){
          shader.uniforms.glassMap={value:glassMap};
          shader.uniforms.glassHits={value:glassHits};
        }
        shader.vertexShader='attribute vec3 restPoint; attribute float crush; varying vec3 vRestPoint; varying float vCrush;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRestPoint=restPoint;vCrush=crush;');
        shader.fragmentShader=(isGlass?'uniform sampler2D glassMap; uniform vec4 glassHits[8];\n':'')+'uniform sampler2D wreckMap; varying vec3 vRestPoint; varying float vCrush;\n'+shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n'+(isGlass?
          `float fractures=0., haze=0.;
            for(int i=0;i<8;i++){
              vec4 hit=glassHits[i];
              if(hit.z<=0.)continue;
              bool side=abs(hit.w)>1.5;
              float face=side?vRestPoint.x:vRestPoint.z;
              if(face*hit.w<0.||side&&abs(vRestPoint.x)<.65||!side&&abs(vRestPoint.x)>.77)continue;
              float across=side?vRestPoint.z-hit.y:vRestPoint.x-hit.x;
              float vertical=(vRestPoint.y-1.15)*1.45;
              vec2 delta=vec2(across,vertical);
              float size=.34+min(1.,hit.z)*.82;
              vec2 uv=vec2(.5)+delta/size;
              float d=length(delta);
              if(d>size*.49)continue;
              float edge=1.-smoothstep(.29,.48,d/size);
              fractures=max(fractures,texture2D(glassMap,uv).a*edge*min(1.,hit.z*3.8));
              haze=max(haze,edge*smoothstep(.24,1.1,hit.z));
              // Tempered side and back panes break out, leaving an irregular rim.
              float angle=atan(delta.y,delta.x+.0001);
              float ragged=1.+.16*sin(angle*7.)+.12*cos(angle*11.);
              if((side||hit.w>0.)&&hit.z>.88&&d<min(.40,(hit.z-.77)*.47)*ragged)discard;
            }
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.36,.39),haze*.24);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.61,.73,.78),fractures*.87);
            `:
          'vec2 abrasionUV=vec2(vRestPoint.x*.61+vRestPoint.z*.179+vRestPoint.y*.27,vRestPoint.z*.49-vRestPoint.y*.81);vec2 abrasion=texture2D(wreckMap,abrasionUV).rg;float loss=smoothstep(.025,.35,vCrush);float scrape=smoothstep(.03,.53,abrasion.r+abrasion.g*.71);diffuseColor.rgb*=1.-loss*(.13+.44*abrasion.g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.054,.061,.066),loss*scrape);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.362,.378,.388),loss*smoothstep(.52,.94,abrasion.r));'
        ));
      };
    }
    panelFinish(orange,false);panelFinish(glass,true);
    function capture(mesh){
      if(!mesh.isMesh)return;
      const g=mesh.geometry,m=mesh.material,P=g.attributes.position,N=g.attributes.normal;
      const orig=P.array.slice(),normals=N.array.slice(),load=new Float32Array(P.count),dents=new Float32Array(orig.length);
      const enamel=m===orange||m===glass;
      if(enamel){
        g.setAttribute('restPoint',new T.BufferAttribute(orig,3));
        g.setAttribute('crush',new T.BufferAttribute(load,1));
      }
      const lamp=m===red||m===redHot||m===white;
      if(lamp){m.vertexColors=true;g.setAttribute('color',new T.BufferAttribute(new Float32Array(orig.length).fill(1),3));}
      components.push({mesh,g,m,P,N,orig,normals,load,dents,lamp,enamel});
    }
    section.traverse(capture);tail.traverse(capture);
    for(const {skin} of doors)skin.traverse(capture);
    capture(plate);capture(lettering);
    // A bent bonnet lifts from its latch on strong nose impacts, revealing the dark underside.
    const bonnet=group();body.add(bonnet);bonnet.position.set(0,.804,-1.015);bonnet.visible=false;
    const bentRows=[[-1.139,.367,-.206],[-1.043,.491,-.133],[-.906,.584,-.097],[-.734,.598,-.043],[-.57,.6,-.091],[-.403,.595,.005],[-.281,.584,-.037],[-.018,.568,.004]].map(([z,w,h])=>
      [[-w,h-.024,z],[-w*.91,h+.009,z],[-w*.44,h+.018+sin(21*z)*.035,z],[.015,h+.047,z],[w*.61,h-.017+sin(z*26)*.071,z],[w,h-.02,z]]);
    const bentPaint=finish(paintColor,.24,.51,.18);
    loft(bonnet,bentPaint,bentRows);loft(bonnet,grille,bentRows.map(row=>row.map(([x,y,z])=>[x,y-.012,z]).reverse()));
    for(const side of [-1,1]){
      const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),rad=ctx.createRadialGradient(32,32,0,32,32,32);
      rad.addColorStop(0,'rgba(255,88,44,.98)');rad.addColorStop(.21,'rgba(255,29,13,.69)');rad.addColorStop(.5,'rgba(255,8,0,.19)');rad.addColorStop(1,'rgba(255,0,0,0)');
      ctx.fillStyle=rad;ctx.fillRect(0,0,64,64);
      const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
      const glow=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0}));
      glow.scale.set(.948,.361,1);glow.position.set(side*.57,.71,2.389);glow.visible=false;body.add(glow);
      glows.push({glow,side,health:1});
      const lens=document.createElement('canvas');lens.width=lens.height=64;
      const pen=lens.getContext('2d'),halo=pen.createRadialGradient(32,32,0,32,32,32);
      halo.addColorStop(0,'#ffffff');halo.addColorStop(.23,'#fffce3bf');halo.addColorStop(1,'#cdeaff00');
      pen.fillStyle=halo;pen.fillRect(0,0,64,64);
      const beam=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(lens),depthWrite:false,blending:T.AdditiveBlending}));
      beam.scale.set(1.45,.78,1);beam.position.set(side*.71,.62,-2.28);
      beam.visible=false;body.add(beam);headGlows.push({beam,side,health:1});
    }
    const dentsLog=car.userData.dentsLog=[];
    const bulletMarks=[];
    const panels=components.filter(part=>part.m===orange||part.m===glass).map(part=>part.mesh);
    const bulletRay=new T.Raycaster(),markNormal=new T.Matrix3();
    const bulletRim=new T.CircleGeometry(.046,9),bulletHole=new T.CircleGeometry(.027,8);
    const rimFinish=mat(0x8b8880,14),holeFinish=mat(0x15191c,5);
    function markBullet(x,z,bullet){
      const [y,dx,dy,dz]=bullet;
      body.updateWorldMatrix(true,true);
      const dir=new T.Vector3(dx,dy,dz).transformDirection(body.matrixWorld);
      const start=body.localToWorld(new T.Vector3(x,y,z)).addScaledVector(dir,-.72);
      bulletRay.set(start,dir);bulletRay.far=1.6;
      const hit=bulletRay.intersectObjects(panels,false)[0];
      if(!hit||hit.object.material===glass)return;
      const normal=hit.face.normal.clone().applyNormalMatrix(markNormal.getNormalMatrix(hit.object.matrixWorld));
      const mark=group();
      mark.position.copy(hit.object.worldToLocal(hit.point.addScaledVector(normal,.008)));
      normal.applyQuaternion(hit.object.getWorldQuaternion(new T.Quaternion()).invert());
      mark.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);
      add(mark,bulletRim,rimFinish);add(mark,bulletHole,holeFinish,0,0,.001);
      if(bulletMarks.length>=32)bulletMarks.shift().removeFromParent();
      bulletMarks.push(mark);hit.object.add(mark);
    }
    function applyHit(x,z,strength,glassShock=strength*.68,bullet=null,profile=null){
      const scrape=profile?.scrape||0,landing=!!profile?.landing;
      if(!Number.isFinite(x+z+strength)||strength<0||strength===0&&!scrape&&!(glassShock>0))return;
      x=clamp(x,-1.04,1.04);z=clamp(z,-2.34,2.34);strength=clamp(strength,0,1);
      glassShock=Number.isFinite(glassShock)?clamp(glassShock,0,1):0;
      const record=[x,z,strength,glassShock,bullet];
      if(profile)record.push(profile);
      if(dentsLog.length<48)dentsLog.push(record);
      const weight=profile?.endWeight??clamp((abs(z)/2.31-abs(x))*2.45+.74,0,1);
      const sx=x<0?-1:1,sz=z<0?-1:1,dx=landing?0:sx*(1-weight),dz=landing?0:sz*weight;
      if(glassShock>.06){
        const face=weight>.59?sz:2*sx;
        const gx=clamp(x,-.65,.65),gz=clamp(z,-1.12,1.22);
        const previous=glassHits.find(h=>h.w===face&&abs(abs(face)>1.5?h.y-gz:h.x-gx)<.34);
        const hit=previous??glassHits[nextGlassHit++%glassHits.length];
        hit.set(gx,gz,Math.min(1.65,(previous?.z||0)+glassShock),face);
      }
      if(!strength&&!scrape)return;
      const cx=landing?x:mixNum(x,sx,.79*(1-weight)),cz=landing?z:mixNum(z,sz*2.23,.67*weight);
      const spreadX=.65+weight*.49+strength*.39,spreadZ=.91+(1-weight)*.23+strength*.29;
      const compress=(X,Z)=>Math.exp(-(((X-cx)/spreadX)**2+((Z-cz)/spreadZ)**2));
      const height=profile?.height??.65;
      total=clamp(total+strength,0,1);
      front=clamp(front+strength*Math.max(0,-dz),0,1);
      rear=clamp(rear+strength*Math.max(0,dz),0,1);
      twist=clamp(twist+strength*(.57*dx+.72*cx),-1,1);
      recoil=clamp(recoil+dz*strength*.31,-.12,.12);
      wobble=clamp(wobble+(dx+.43*x)*strength*.28,-.14,.14);
      springRate=clamp(springRate-strength*1.42,-1.45,1.45);
      for(const {mesh,g,m,P,N,orig,load,dents,lamp,enamel} of components){
        const out=P.array;
        for(let i=0,q=0;i<P.count;i++,q+=3){
          const a=orig[q],b=orig[q+1],c=orig[q+2];
          const local=compress(a,c),upper=clamp((b-.75)*1.83,0,1);
          const vertical=landing?clamp(1-b/.73,0,1):clamp(1-abs(b-height)*.85,.17,1);
          const bend=local**1.26*strength*(1.38-upper*.59)*vertical,edge=clamp((abs(c)-1.37)*1.15,0,1);
          const wrinkle=sin(16*a+13*c+1.8*b)*.69+cos(26*c-9*a+4*b)*.31;
          const btm=clamp((.55-b)*3.7,0,1),lift=clamp((b-.47)*3,0,1);
          dents[q]+=bend*(-dx*.54-dz*.099*a+.047*wrinkle);
          dents[q+1]+=bend*(landing?.42:.175*lift-.102*btm+wrinkle*(.064+.137*edge)+.067*sin(8*c+2*a));
          dents[q+2]+=bend*(-dz*(.65+.205*edge)-dx*.059*c+.069*wrinkle);
          if(m!==glass){
            const scuff=m===orange&&scrape?scrape*Math.exp(-(((a-sx*.98)/.36)**2+
              ((b-height)/.24)**2+((c-z)/2.05)**2)):0;
            load[i]=Math.min(1,load[i]+strength*local*2.55*vertical+scuff);
          }
          out[q]=a+clamp(dents[q],-.464,.464);
          out[q+1]=b+clamp(dents[q+1],-.179,.373);
          out[q+2]=c+clamp(dents[q+2],-.77,.77);
          if(lamp){
            const r=clamp(1-(load[i]-.183)*2.92,.035,1);
            g.attributes.color.setXYZ(i,r,r,r);
          }
        }
        P.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
        if(enamel)g.attributes.crush.needsUpdate=true;
        if(lamp)g.attributes.color.needsUpdate=true;
      }
      for(const a of glows){
        const f=compress(a.side*.57,2.314)*strength;
        const shotRear=bullet&&z>1.85&&abs(x-a.side*.57)<.48?.65:0;
        a.health=clamp(a.health-f*2.49-shotRear,0,1);a.glow.position.z-=Math.max(0,f*dz*.668);
        a.glow.position.x-=f*dx*.42;a.glow.position.y+=f*.086;
      }
      for(const a of headGlows){
        const f=compress(a.side*.71,-2.28)*strength;
        const shotFront=bullet&&z< -1.85&&abs(x-a.side*.71)<.48?.65:0;
        a.health=clamp(a.health-f*2.35-shotFront,0,1);
      }
      for(const w of wheels){
        const f=compress(w.x,w.z)*strength;w.strain=clamp(w.strain+f*1.41,0,1);
        w.hub.position.x=w.x-Math.sign(w.x)*w.strain*.126;
        w.hub.position.z=w.z-Math.sign(w.z)*w.strain*.122;
      }
      if(dz>0)plateSkew=clamp(plateSkew+strength*(x+.21)*.32,-.24,.24);
      plate.rotation.z=plateSkew;
      bonnet.visible=front>.184;
      bonnet.rotation.z=twist*.127;
      if(bullet)markBullet(x,z,bullet);
    }
    function mixNum(a,b,f){return a+(b-a)*f;}
    for(const z of [-1.415,1.408])for(const s of [-1,1]){
      const hub=group(),rim=group();car.add(hub);hub.position.set(s*(z<0?.864:.876),.35,z);
      tube(rim,tire,[-.119,0,0],[.119,0,0],.345,.345,32);
      for(const x of [-.104,.104]){
        const ring=add(rim,new T.TorusGeometry(.316,.035,8,32),tire,x,0,0);ring.rotation.y=PI/2;
      }
      tube(rim,black,[s*.113,0,0],[s*.14,0,0],.278,.287,32);
      tube(rim,silver,[s*.14,0,0],[s*.145,0,0],.202,.202,24);
      tube(rim,black,[s*.145,0,0],[s*.152,0,0],.138,.137,24);
      add(rim,new T.TorusGeometry(.267,.013,6,32),silver,s*.146).rotation.y=PI/2;
      const spokes=style===5?10:style===6?6:style===9?7:5;
      if(style===8)tube(rim,black,[s*.149,0,0],[s*.153,0,0],.248,.248,24);
      for(let j=0;j<spokes;j++){
        const a=j*TAU/spokes;
        for(const spread of [-.174,.174]){
          tube(rim,chrome,[s*.157,.048*cos(a),.048*sin(a)],[s*.15,.264*cos(a+spread),.264*sin(a+spread)],.021,.011,5);
        }
      }
      tube(rim,silver,[s*.145,0,0],[s*.17,0,0],.061,.055,12);
      tube(rim,black,[s*.17,0,0],[s*.173,0,0],.036,.036,10);
      const wheel=bake(rim,true);hub.add(wheel);wheels.push({hub,wheel,front:z<0,x:hub.position.x,z,strain:0});
    }
    shadow(car,3.15,6.35);shadow(car,2.65,5.42,.029);
    car.userData.paint=tint=>{orange.color.setHex(tint||paintColor);bentPaint.color.copy(orange.color);car.userData.paintColor=orange.color.getHex()};
    car.wheelMounts=wheels.map(w=>({wheel:w.wheel,side:Math.sign(w.x),radius:.265,face:.178}));
    car.modBody=body;car.modPaint=orange;
    car.userData.finish=f=>Object.assign(orange,{metalness:f.metalness,roughness:f.roughness,clearcoat:f.clearcoat});
    let activeDoor=doors[0];
    car.userData.door=(side,angle)=>{
      if(side)activeDoor=doors[side<0?0:1];
      for(const door of doors)door.pivot.rotation.y=side&&door===activeDoor&&angle>.001?side*angle:0;
    };
    car.userData.doorGrip=out=>activeDoor.skin.localToWorld(out.copy(activeDoor.handle));
    if(police){
      car.name='City patrol sedan';
      box(body,black,0,1.35,-.06,1.02,.085,.30);
      car.userData.sirenLights=[-1,1].map(side=>{
        const lamp=box(body,unlit(side<0?0xff193c:0x268aff),side*.255,1.43,-.06,.48,.095,.28);
        lamp.visible=false;
        return lamp;
      });
    }
    // Anchor the rider to the sprung cabin so the seat follows turns, bumps and body roll.
    const rearSeat=group();
    const [seatY,seatZ,seatScale]=[
      [.25,.91,.70],[.25,.91,.70],[.23,.98,.80],[.18,.85,.76],
      [.18,.77,.78],[.20,.85,.81],[.23,.14,.84],[.28,.71,.77],
      [.18,.71,.80],[.14,.48,.72]
    ][style];
    rearSeat.position.set(.24,seatY,seatZ);
    rearSeat.scale.setScalar(seatScale);
    body.add(rearSeat);car.fareSeat=rearSeat;
    car.userData.fareGlass=occupied=>{
      if(glass.transparent===occupied)return;
      glass.transparent=occupied;
      glass.opacity=occupied?.32:1;
      glass.depthWrite=!occupied;
      glass.needsUpdate=true;
    };
    car.userData.damageHit=applyHit;
    car.userData.repair=()=>{
      dentsLog.length=0;
      for(const mark of bulletMarks)mark.removeFromParent();
      bulletMarks.length=0;
      nextGlassHit=0;for(const hit of glassHits)hit.set(0,0,0,0);
      for(const {g,P,N,orig,normals,load,dents,lamp,enamel} of components){
        P.array.set(orig);N.array.set(normals);load.fill(0);dents.fill(0);P.needsUpdate=N.needsUpdate=true;
        if(lamp){g.attributes.color.array.fill(1);g.attributes.color.needsUpdate=true;}
        if(enamel)g.attributes.crush.needsUpdate=true;
        g.computeBoundingSphere();
      }
      total=front=rear=twist=recoil=wobble=spring=springRate=plateSkew=0;
      body.position.y=0;body.rotation.set(0,0,0);bonnet.visible=false;bonnet.rotation.set(0,0,0);
      hinge.rotation.set(0,0,0);plate.rotation.z=0;
      for(const w of wheels){
        w.strain=0;w.hub.position.set(w.x,.35,w.z);w.hub.rotation.set(0,0,0);
      }
      for(const a of glows){a.health=1;a.glow.visible=false;a.glow.position.set(a.side*.57,.71,2.389);}
      for(const a of headGlows){a.health=1;a.beam.visible=false;a.beam.material.opacity=1;}
      red.color.setHex(0xff2834);redHot.color.setHex(0xff8373);
    };
    car.userData.update=(time,dt,speed=0,steer=0,p)=>{
      const liveHeadlights=headGlows.reduce((sum,a)=>sum+a.health,0)/headGlows.length;
      white.color.setHex(p?.headlights&&liveHeadlights>.15?0xfffcea:0x54626b);
      for(const a of headGlows){
        a.beam.visible=!!p?.headlights&&a.health>.08;
        if(a.beam.visible)a.beam.material.opacity=a.health;
      }
      const sec=clamp(dt,0,.077),v=abs(speed),accel=p?.accel||0,brake=!!p?.braking;
      const lateral=Number.isFinite(p?.lateral)?p.lateral:steer*speed*.61,slip=clamp(p?.slip||0,0,1);
      const severity=clamp(p?.damage??total,0,1),shake=clamp(v*.089,0,1);
      for(const w of wheels){
        w.wheel.rotation.x-=dt*speed/.35*(w.front?1:1+.38*slip);
        w.hub.rotation.y=(w.front?-steer*.46:0)+Math.sign(w.x)*w.strain*.134;
        w.hub.rotation.z=-Math.sign(w.x)*w.strain*(.272+.045*shake*sin(time*16.6));
        const bit=(w.x<0?1:2)<<(w.front?0:2);
        w.hub.scale.y=p?.flatTires&&((p.tireMask||15)&bit)?.68:1;
        w.hub.position.y=.35*w.hub.scale.y-.031*w.strain;
      }
      // Damped weight transfer. The tires remain on the road while the sprung body heaves.
      const target=clamp(p?.suspension||0,-.065,.079)-.025*severity;
      springRate+=(target-spring)*141*sec;springRate*=Math.exp(-11.21*sec);spring+=springRate*sec;
      const travel=garageCars[style].type==='SUV'||garageCars[style].type==='Pickup'?1.33:1/garageCars[style].grip;
      const pitch=clamp(accel*.00251*travel,-.041,.034),roll=clamp(lateral*.00467*travel,-.061,.061);
      body.rotation.x+=((pitch+recoil)-body.rotation.x)*(1-Math.exp(-sec*11.1));
      body.rotation.z+=((roll+wobble+.026*twist)-body.rotation.z)*(1-Math.exp(-sec*10.3));
      body.position.y=clamp(spring,-.058,.096)+shake*(.0038+.008*severity)*sin(time*(17+slip*3));
      recoil*=Math.exp(-sec*7.78);wobble*=Math.exp(-sec*8.69);
      const engineWear=clamp(p?.crashDamage?.engine||0,0,1);
      const hoodPop=Math.max(front,engineWear>=.65?(engineWear-.5)*.9:0);
      if(bonnet.visible||engineWear>=.65){
        bonnet.visible=true;
        bonnet.rotation.x=.107+hoodPop*.86+shake*(.014+.063*hoodPop)*sin(time*13.9);
      }
      const bent=clamp(rear*1.44,0,1);
      hinge.rotation.x=bent*(.81+.233*shake*sin(time*18.2));hinge.rotation.z=bent*(.069+.24*twist+.064*shake*cos(time*10.5));
      red.color.setHex(brake?0xff5533:0xff2834);redHot.color.setHex(brake?0xffe6bc:0xff8373);
      for(const a of glows){
        const flash=!!p?.disabled&&sin(time*7.2)>.19;
        a.glow.visible=(brake||flash)&&a.health>.025;
        if(a.glow.visible)a.glow.material.opacity=(flash?.82:.68)*a.health;
      }
    };
    return car;
  }
  // Each carried item is baked once. Hand, first-person and slung copies
  // share its geometry, even when the player changes outfits.
  const equipmentModels=new Map();
  function carriedModel(id){
    if(equipmentModels.has(id))return equipmentModels.get(id).clone();
    const g=group(),moving=group(),dark=0x182331,steel=0x47596c,edge=0x8594a0,wood=0xa45b31;
    const accent=[0,wood,0xf4ad32,0xdbdfe4,0x43c8ba,0xd5a267,wood,0x8caa77,0x697958,0xf1ba4d,0xe06947,0xb3a064][id];
    const length=[0,.74,.212,.32,.35,.54,.64,.77,.08,.226,.47,.61][id];
    if(id===1){
      tube(g,wood,[0,0,.14],[0,0,-length],.02,.052);
      tube(g,dark,[0,0,.135],[0,0,-.094],.023);
    }else if(id===8){
      oval(g,accent,0,0,0,.058,.083,.058);
      box(g,steel,.012,.082,0,.07,.028,.044);
    }else{
      const small=[2,3,9].includes(id),rear=small?.046:.123;
      const end=small?(id===3?.105:length-.02):length*.65;
      box(g,dark,0,-.013,0,.047,.145,.063,.21);
      box(g,steel,0,.06,-(end-rear)/2,.066,.073,end+rear);
      box(g,dark,0,.098,-(end-rear)/2,.059,.013,end+rear);
      tube(g,dark,[0,.069,-end],[0,.069,-length],small?.016:.021);
      box(g,accent,0,.111,-end+.018,.014,.019,.016);
      for(const s of [-1,1]){
        box(g,dark,s*.021,.111,rear-.022,.012,.021,.024);
        box(g,accent,s*.021,.12,rear-.022,.008,.004,.02);
        for(let k=0;k<4;k++)box(g,dark,s*.033,.067,rear-.027-k*.013,.004,.045,.006);
      }
      if(small){
        box(g,accent,0,.043,-.055,.07,.012,.141);
        if(id===3)tube(moving,edge,[0,.057,.006],[0,.057,-.077],.049);
        else box(moving,dark,0,-.065,.009,.038,.084,.054,.21);
      }else{
        const stock=id===4?.22:.354;
        box(g,dark,0,.048,(stock+rear)*.5,.057,.064,stock-rear);
        box(g,id===6?wood:steel,0,.029,stock-.022,.07,.12,.052);
        box(g,accent,0,.027,-end+.08,.076,.055,.166);
        if(id===11)box(moving,accent,0,-.042,-.111,.145,.137,.13);
        else if(id!==6)box(moving,dark,0,-.049,-.098,.052,id===4?.205:.175,.073,-.22);
        if(id===6)tube(moving,steel,[0,.026,-.22],[0,.026,-.53],.018);
        if(id===7||id===10){
          box(g,dark,0,.116,-.069,.04,.039,.092);
          tube(g,steel,[0,.157,.04],[0,.157,id===7?-.24:-.097],.044,.036);
          tube(g,0x287384,[0,.157,.04],[0,.157,.044],.035);
        }
        if(id===11)for(let j=0;j<5;j++)box(g,0xe7b64f,.046,.058,-.05-j*.013,.041,.016,.01);
      }
    }
    const model=bake(g,true);
    if(moving.children.length){
      const part=bake(moving,true);part.name='Feed';model.add(part);
    }
    model.userData.muzzle=length;equipmentModels.set(id,model);
    return model.clone();
  }
  // One draw per articulated part. Keep a surface roughness channel when
  // flattening the skin, hair, clothing and accessories into the same mesh.
  function characterPart(source,skin,hair){
    const part=bake(source,true),mesh=part.children[0];
    const colors=mesh.geometry.attributes.color,rough=new Float32Array(colors.count);

    // Resolve finish once at bake time, before the crowd is instanced.
    const finishes=new Map([[0xcabeb0,.19],[0x452b20,.14],[0x160f0c,.14],[0xfff2df,.1],
      [0xe2a259,.32],[0xb6aca0,.32],[0xffbb22,.32],[0xe3b645,.32],[0xbfc7cf,.32],
      [0x53382a,.44],[0x302e2e,.44],[0x493b31,.44],[0x303942,.74],[0x344250,.74],
      [0x27343f,.74],[0x796854,.84],[0x16212c,.74],[0x303338,.36],[0x242735,.36]]);
    const sample=new T.Color();
    for(let i=0;i<rough.length;i++){
      sample.fromBufferAttribute(colors,i);
      const hex=sample.getHex();
      rough[i]=hex===skin ? .56 : hex===hair ? .66 : finishes.get(hex)??.89;
    }
    mesh.geometry.setAttribute('surfaceRoughness',new T.BufferAttribute(rough,1));
    mesh.material.dispose();
    mesh.material=new T.MeshStandardMaterial({vertexColors:true,roughness:1,envMapIntensity:.28});
    mesh.material.onBeforeCompile=characterSurface;
    return part;
  }
  function characterSurface(shader){
    const varyings='varying float textile; varying vec3 patternPos;\n';
    shader.vertexShader='attribute float surfaceRoughness; '+varyings+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntextile=surfaceRoughness; patternPos=position;');
    shader.fragmentShader=varyings+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor*=textile;
      // Local coordinates keep the weave attached through gait and instancing.
      vec2 thread=vec2(patternPos.x+patternPos.z,patternPos.y);
      vec2 weave=thread*vec2(490.,620.);
      vec2 filterWidth=fwidth(weave);
      float nearDetail=1.-smoothstep(1.5,7.,length(vViewPosition));
      vec3 cell=fract(floor(patternPos*970.)*vec3(.1031,.103,.0973));
      cell+=dot(cell,cell.yzx+33.33);
      float grain=(fract((cell.x+cell.y)*cell.z)-.5)*nearDetail;
      if(textile>.7){
        vec2 yarn=sin(weave)*(1.-smoothstep(vec2(1.),vec2(4.),filterWidth));
        float fold=sin(thread.y*93.+sin(thread.x*24.)*1.9);
        diffuseColor.rgb*=1.+nearDetail*(.033*fold+.055*yarn.x*yarn.y)+.06*grain;
        roughnessFactor+=nearDetail*(.043*fold+.024*yarn.x);
      }else if(abs(textile-.56)<.01){
        // Local origin for the portrait is different on the single-mesh crowd.
        float fy=patternPos.y-(patternPos.y>1.?1.605:.082);
        vec2 cheek=vec2(abs(patternPos.x)-.052,fy+.026);
        float blush=exp(-dot(cheek,cheek)*960.)*smoothstep(.045,.085,-patternPos.z);
        float warm=blush+smoothstep(.111,.135,-patternPos.z)+smoothstep(.085,.103,abs(patternPos.x));
        diffuseColor.rgb*=vec3(1.+.13*warm,1.-.074*warm,1.-.056*warm)*(1.+grain*.077);
        vec2 socket=vec2(abs(patternPos.x)-.034,fy-.005);
        float cavity=exp(-dot(socket*vec2(39.,63.),socket*vec2(39.,63.)));
        diffuseColor.rgb*=1.-.38*cavity-.18*smoothstep(.026,.067,fy)*smoothstep(.03,.09,-patternPos.z);
        roughnessFactor+=grain*.17;
      }else if(abs(textile-.66)<.01){
        float streak=sin(1080.*thread.x+36.*thread.y+sin(thread.y*33.));
        diffuseColor.rgb*=1.+nearDetail*streak*.17+grain*.19;
        roughnessFactor+=.1*streak*nearDetail;
      }else if(textile>.25){
        diffuseColor.rgb*=1.+grain*.22;
        roughnessFactor+=grain*.21;
      }
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      if(textile>.25&&textile<.6)normal=normalize(normal+vec3(grain,-grain,0.)*.079);
    `).replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      if(textile>.3&&textile<.4)metalnessFactor=.78;
    `).replace('#include <opaque_fragment>',`
      float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      if(abs(textile-.56)<.01)outgoingLight+=diffuseColor.rgb*vec3(.15,.085,.063)*(.35+grazing);
      vec3 viewDir=normalize(vViewPosition);
      float edgeLight=grazing*(.35+.65*max(0.,normal.y));
      outgoingLight+=vec3(.035,.046,.062)*edgeLight+diffuseColor.rgb*.038;
      if(textile<.12)outgoingLight+=vec3(.69);
      if(abs(textile-.66)<.01||abs(textile-.74)<.01){
        vec3 tangent=vec3(.14,1.,.06);
        tangent=normalize(tangent-normal*dot(normal,tangent));
        vec3 halfLight=normalize(viewDir+vec3(-.45,.7,.56));
        float band=pow(max(0.,1.-pow(abs(dot(tangent,halfLight)),2.)),28.);
        outgoingLight+=vec3(.044,.049,.055)*band*max(0.,dot(normal,halfLight));
      }
      #include <opaque_fragment>
    `);
  }
  // Cross sections run from chin to crown or cuff to shoulder. The mesh
  // stays in the original joint's rest space, including rolled cloth edges.
  function contours(parent,color,rows,count=14){
    const p=[],idx=[];
    rows.forEach(([y,w,d,z=0,x=0,tilt=0],j)=>{
      for(let i=0;i<count;i++){
        const a=i*TAU/count,k=j*count+i,next=j*count+(i+1)%count;
        p.push(x+w*sin(a),y+tilt*sin(a),z-d*cos(a));
        if(j)idx.push(k-count,k,next-count,next-count,k,next);
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(idx);geo.computeVertexNormals();
    return add(parent,geo,color);
  }
  function hand(parent,skin,s,x,y,z,small=false){
    const palm=oval(parent,skin,x,y,z,.026,.047,.039,small);
    palm.rotation.x=.17;
    for(let i=0;i<4;i++){
      const u=z+(i-1.5)*.017,l=[.064,.074,.069,.054][i];
      const tip=y-.023-l;
      // Continuous knuckle loops avoid the bright end caps of stacked cylinders.
      contours(parent,skin,[
        [tip-.005,.001,.001,u-.012,x-s*.024],
        [tip,.0067,.0067,u-.012,x-s*.022],
        [tip+l*.2,.0076,.0075,u-.011,x-s*.012],
        [tip+l*.45,.009,.0086,u-.009,x-s*.005],
        [tip+l*.76,.009,.008,u-.006,x],
        [y-.018,.011,.0096,u-.003,x]
      ],small?6:10);
    }
    contours(parent,skin,[[y-.042,.001,.001,z-.055,x-s*.027],
      [y-.037,.009,.009,z-.054,x-s*.026],[y-.018,.013,.013,z-.049,x-s*.018],
      [y+.008,.016,.019,z-.032,x-s*.01],[y+.022,.012,.012,z-.019,x]],9);
  }
  function portrait(parent,skin,hair,y,variant,beard=false,compact=false){
    const face=group();parent.add(face);face.position.y=y;
    const tint=(r,g,b)=>plain(skin).color.clone().multiply(new T.Color(r,g,b)).getHex();
    const lip=tint(.76,.46,.52),crease=tint(.31,.18,.19),lid=tint(.78,.69,.65);
    contours(face,skin,[
      [-.119,.002,.002,-.072],[-.114,.031,.043,-.062],[-.094,.056,.071,-.038],
      [-.066,.073,.088,-.021],[-.042,.083,.099,-.011],[-.019,.088,.104,-.008],
      [.001,.088,.101,-.006],[.021,.09,.108,-.006],[.057,.091,.106,-.004],
      [.091,.08,.093,0],[.12,.051,.067,0],[.132,.001,.001,0]
    ],compact?16:28);
    // Tapered nasal bridge, alar wings and a shadowed lip line.
    contours(face,skin,[[-.046,.004,.004,-.112],[-.039,.015,.016,-.115],
      [-.031,.013,.019,-.118],[-.012,.01,.014,-.112],[.02,.014,.008,-.107]],10);
    oval(face,lip,0,-.071,-.108,.023,.005,.006,true);
    oval(face,crease,0,-.067,-.112,.026,.0016,.002,true);
    for(const s of [-1,1]){
      oval(face,lip,s*.01,-.064,-.108,.015,.004,.005,true).rotation.z=-s*.15;
      oval(face,skin,s*.011,-.036,-.117,.009,.007,.01,true);
      oval(face,crease,s*.01,-.041,-.124,.004,.0018,.003,true);
      oval(face,skin,s*.087,-.012,-.007,.016,.032,.018,true).rotation.z=-s*.16;
      oval(face,lip,s*.098,-.011,-.014,.005,.019,.009,true);
      const eye=group();face.add(eye);eye.position.set(s*.034,0,-.099);eye.rotation.y=-s*.29;
      oval(eye,0xcabeb0,0,0,0,.016,.0067,.0058,true);
      oval(eye,0x452b20,0,0,-.004,.0061,.006,.0029,true);
      oval(eye,0x160f0c,0,.0004,-.006,.0034,.004,.0017,true);
      oval(eye,0xfff2df,-.002,.002,-.0076,.0013,.0011,.0007,true);
      for(const u of [-1,1]){
        tube(eye,lid,[0,.006,-.005],[u*.016,0,0],.0029,.0017,5);
        tube(eye,crease,[0,.0045,-.0066],[u*.015,0,-.001],.0013,.0007,4);
        tube(eye,skin,[0,-.006,-.003],[u*.016,0,0],.0026,.0016,5);
      }
      tube(face,hair,[s*.017,.017,-.112],[s*.044,.020,-.101],.0024,.0034,6);
      tube(face,hair,[s*.044,.020,-.101],[s*.066,.014,-.08],.0034,.0012,5);
      if(beard)for(let j=0;j<9;j++){
        const t=j/9;
        tube(face,hair,[s*(.015+.066*t),-.079+.058*t,-.099+.05*t],
          [s*(.005+.065*t),-.153+.057*t,-.091+.055*t],.017,.003,5);
      }
    }
    // Staggered locks follow the skull. Narrow tips break up the silhouette.
    oval(face,hair,0,.079,.009,.098,.074,.116);
    for(const s of [-1,1])oval(face,hair,s*.078,.043,.008,.018,.061,.074);
    oval(face,hair,0,.029,.054,.09,.092,.066);
    const n=compact?23:39;
    for(let i=0;i<n;i++){
      const a=TAU*i/n,c=cos(a),l=sin(a),jitter=.008*sin(i*13.7+variant);
      const end=.063-.121*(1-c)*.5+jitter;
      tube(face,hair,[.059*sin(a-.31),.112+jitter,-.061*cos(a-.31)],
        [.094*l,end,-.108*c+.005],compact?.019:.015,.0015,5);
      if(!compact||i%2===0){
        tube(face,hair,[.089*sin(a-.14),.089+jitter,-.097*cos(a-.14)],
          [.096*l,end-.009,-.108*c+.005],.005,.0006,4);
      }
    }
  }
  function createWalker(outfit=0,style=0,watch=false,duty=null){
    const root=group(),hips=group(),chest=group(),torso=group(),face=group(),head=group(),pairs=[];
    const skin=0xa66342,hair=[0x241c1d,0x885732,0xdcb679][style],pants=duty?.[4]??0x283441,cloth=0x344250,orange=duty?.[3]??[0xdc501b,0x156396,0x237253,0x202434,0xeeeadd][outfit],hood=duty?.[5]??[0xfb7026,0x3184c0,0x3a9663,0x393f58,0xfffcfc][outfit];
    const navy=duty?.[4]??[0x18232d,0x902224,0x31594a][style],light=0xddd9ce,sole=0xf9f7eb,web=0x303942;
    const strideFrame=group();root.add(strideFrame);strideFrame.add(hips);hips.add(chest);chest.add(head);head.position.y=.57;
    const contactShadow=shadow(root,1.04,.89,.018);
    contactShadow.name='Foot shadow';
    oval(torso,pants,0,.012,0,.186,.123,.133);
    contours(torso,orange,[[.028,.174,.129],[.062,.19,.144,0,0,.009],[.079,.179,.13,0,0,-.008],
      [.094,.187,.138,0,0,-.012],[.128,.17,.13],[.19,.168,.128],[.27,.186,.143,-.006],
      [.35,.21,.155,-.006],[.415,.218,.148],[.46,.19,.133]],20);
    tube(torso,navy,[0,-.003,0],[0,.047,0],.19,.196,20).scale.z=.75;
    oval(torso,orange,0,.418,0,.222,.099,.147);
    tube(torso,skin,[0,.493,0],[0,.618,.005],.071,.059);
    if(!duty){
    oval(torso,hood,0,.485,.086,.204,.103,.135);
    oval(torso,orange,0,.512,.071,.156,.072,.119);
    tube(torso,navy,[0,.039,-.15],[0,.431,-.165],.008,.007,8);
    box(torso,0xb6aca0,0,.421,-.174,.012,.035,.007);
    // Canvas daypack, piping, straps, waist pouch, tab and zipper pulls.
    oval(torso,navy,0,.254,.178,.18,.241,.101);
    box(torso,navy,0,.239,.178,.311,.324,.144);
    oval(torso,cloth,0,.303,.249,.142,.155,.045);
    box(torso,web,0,.168,.267,.263,.127,.055);
    box(torso,navy,0,.229,.294,.23,.013,.005);
    box(torso,0xb6aca0,-.08,.21,.3,.009,.037,.008);
    for(let j=-9;j<=9;j++)box(torso,0xb6aca0,j*.012,.229,.298,.007,.005,.004);
    for(const s of [-1,1])tube(torso,0x796854,[s*.122,.113,.295],[s*.122,.22,.295],.002);
    box(torso,0x53382a,0,.363,.293,.073,.069,.011).rotation.z=PI/4;
    box(torso,0xe2a259,0,.363,.3,.042,.039,.006).rotation.z=PI/4;
    }
    for(let s of [-1,1]){
      if(!duty){
      tube(torso,navy,[s*.125,.32,.191],[s*.158,.49,.04],.035,.035,7);
      tube(torso,navy,[s*.158,.49,.04],[s*.126,.445,-.132],.035,.033,12);
      oval(torso,navy,s*.126,.445,-.132,.033,.033,.033);
      box(torso,0xb6aca0,s*.135,.346,-.164,.059,.017,.008);
      tube(torso,web,[s*.126,.445,-.132],[s*.147,.163,-.094],.03,.018,7);
      tube(torso,web,[s*.126,.445,-.132],[s*.135,.338,-.135],.031,.03,10);
      tube(torso,light,[s*.06,.48,-.111],[s*.061,.421,-.152],.004,.004,7);
      tube(torso,light,[s*.061,.421,-.152],[s*.054,.339,-.169],.004,.004,7);
      tube(torso,0xb6aca0,[s*.054,.339,-.169],[s*.054,.325,-.17],.0045);
      }
      const thigh=group(),shin=group(),foot=group(),shoe=group(),arm=group(),elbow=group();
      const a=group(),b=group(),c=group(),d=group();
      hips.add(thigh);thigh.position.set(s*.096,0,0);thigh.add(shin);shin.position.set(0,-.412,-.017);shin.add(foot);foot.position.set(0,-.39,.029);
      contours(a,pants,[[-.423,.075,.077,-.017],[-.388,.08,.082,-.017,0,s*.009],
        [-.363,.075,.079,-.016],[-.342,.082,.086,-.014,0,-s*.011],[-.21,.087,.102,-.009],[-.105,.098,.112],[0,.097,.107]]);
      oval(a,pants,0,-.409,-.017,.076,.079,.078);
      box(a,cloth,s*.081,-.263,.008,.031,.14,.124);
      box(a,pants,s*.088,-.212,.008,.03,.043,.135);
      contours(b,pants,[[-.391,.052,.055,.029],[-.326,.058,.062,.024],[-.214,.064,.072,.023],
        [-.137,.071,.081,.017],[-.085,.068,.073,.005,0,.009],[-.064,.077,.077,.005,0,-.009],
        [-.044,.071,.068],[0,.074,.077]]);
      tube(b,cloth,[0,-.337,.025],[0,-.386,.028],.056,.059,10);
      contours(shoe,0xbdb5a6,[[-.048,.069,.126,-.049],[-.012,.067,.13,-.05],[.013,.064,.107,-.03],
        [.041,.058,.073,.003],[.059,.052,.057,.003]],16);
      contours(shoe,0x988e7b,[[-.074,.001,.001,-.051],[-.074,.068,.129,-.051],
        [-.065,.072,.136,-.051],[-.04,.072,.136,-.051],[-.033,.068,.132,-.051]],16);
      box(shoe,navy,0,-.011,.069,.093,.039,.013);
      tube(shoe,navy,[s*.064,-.005,-.006],[s*.064,-.016,-.096],.009,.009,6);
      chest.add(arm);arm.position.set(s*.216,.425,0);arm.add(elbow);elbow.position.set(s*.036,-.278,.015);
      contours(c,orange,[[-.319,.037,.04,.015,s*.036],[-.292,.062,.066,.015,s*.036],[-.278,.07,.074,.015,s*.036],[-.239,.069,.072,.014,s*.032, .008],
        [-.222,.076,.078,.012,s*.03,-.008],[-.195,.068,.071,.01,s*.026],
        [-.125,.077,.081,.008,s*.016],[-.056,.085,.092,.004,s*.008],[0,.088,.098],
        [.038,.08,.09,0,-s*.008],[.067,.058,.071,0,-s*.017],[.081,.027,.032,0,-s*.026],[.084,.001,.001,0,-s*.03]],18);
      tube(c,hood,[s*.009,-.077,.004],[s*.012,-.096,.005],.092,.091,16);
      contours(d,orange,[[-.242,.052,.053,-.01],[-.138,.061,.064,-.005],[-.075,.069,.073],
        [-.055,.075,.081,0,0,s*.013],[-.036,.067,.071],[-.02,.075,.079,0,0,-s*.008],[0,.074,.078],[.028,.06,.065],[.054,.025,.03],[.057,.001,.001]],18);
      tube(d,navy,[s*.003,-.221,-.009],[s*.003,-.26,-.013],.061,.049,18);
      if(duty){
        const trim=duty[5],kind=duty[6];
        if(['helmet','work','construction','flight','responder','racer'].includes(kind)){
          tube(b,trim,[0,-.269,.019],[0,-.31,.022],.07,.07);
          tube(d,trim,[0,-.156,0],[0,-.193,0],.066,.063);
        }
        if(kind==='captain'||kind==='rail')for(let k=0;k<3;k++)
          tube(d,trim,[0,-.15-k*.023,0],[0,-.16-k*.023,0],.067);
      }
      if(watch&&s<0)box(d,0xffbb22,0,-.234,-.01,.134,.05,.135);
      hand(d,skin,s,s*.003,-.287,-.022);
      tube(d,skin,[0,-.24,-.01],[s*.003,-.287,-.022],.032,.022,16);
      tube(d,0x796854,[s*.003,-.256,-.013],[s*.003,-.26,-.013],.051,.05,18);
      for(let j=0;j<4;j++){
        const z=-.056-j*.017,y=.05-j*.008;
        for(const side of [-1,1])tube(shoe,0x796854,[side*.038,y-.009,z],[0,y+.002,z-.009],.0035);
      }
      tube(shoe,0x796854,[-.05,-.049,.052],[.05,-.049,.052],.005);
      // Gathered sleeve and trouser cuffs, angled into the fabric.
      for(const sign of [-1,1]){
        oval(d,orange,0,-.196+sign*.017,-.009,.061,.022,.061).rotation.z=sign*s*.16;
        oval(b,pants,0,-.302+sign*.021,.022,.065,.025,.066).rotation.x=sign*.19;
      }
      const upperSleeve=characterPart(c,skin,hair),lowerSleeve=characterPart(d,skin,hair);
      thigh.add(characterPart(a,skin,hair));shin.add(characterPart(b,skin,hair));arm.add(upperSleeve);elbow.add(lowerSleeve);
      foot.add(characterPart(shoe,skin,hair));pairs.push({thigh,shin,foot,arm,elbow,upperSleeve,lowerSleeve,s,shade:shadow(strideFrame,.27,.42,.01)});
    }
    portrait(face,skin,hair,.082,style);
    if(duty){
      const [, ,patch,,,trim,kind]=duty;
      const dark=0x16212c;
      const formal=['driver','officer','suit','captain','rail'].includes(kind);
      const construction=kind==='construction';
      const hiVis=['work','construction','responder','helmet','flight'].includes(kind);
      const helmet=['flight','racer','helmet'].includes(kind);
      const cap=kind==='helmet'?0xc52219:helmet?orange:formal?pants:kind==='apron'?0xc8342b:navy;
      if(construction){
        const shell=style===0?0xffce38:0xf0eee2;
        oval(face,shell,0,.173,.004,.139,.112,.148);
        oval(face,shell,0,.151,-.026,.154,.021,.185);
        tube(face,shell,[0,.155,.004],[0,.192,.004],.137,.137,18);
        oval(face,shell,0,.207,.006,.035,.085,.137);
      }else if(!['camera','suit'].includes(kind)){
        oval(face,cap,0,.175,0,.132,helmet?.128:.082,.14);
        tube(face,cap,[0,.138,0],[0,.18,0],.134,.138,18);
        oval(face,dark,0,.145,-.12,.137,.013,.099);
        if(formal)tube(face,0xe3b645,[0,.16,0],[0,.17,0],.139,.139,18);
        box(face,trim,0,.194,-.14,.062,.047,.012);
      }
      if(kind==='helmet'){
        oval(face,cap,0,.149,.012,.189,.021,.205);
        box(face,trim,0,.204,.003,.036,.227,.25);
        for(const side of [-1,1])tube(torso,0xf7c23f,[.074*side,.045,.205],[.074*side,.474,.205],.071,.071);
        box(torso,dark,0,.17,.217,.312,.047,.132);
      }
      if(['headset','flight','racer'].includes(kind)){
        for(const s of [-1,1])oval(face,dark,.134*s,.10,0,.038,.078,.067);
        if(helmet)oval(face,0x21384a,0,.10,-.086,.135,.068,.083);
        else tube(face,dark,[.14,.09,0],[.07,.043,-.166],.008);
      }
      if(hiVis||kind==='racer'){
        for(const s of [-1,1])for(const f of [-1,1])
          box(torso,trim,s*.099,.273,f*.143,.039,.392,.019);
        for(const h of [.107,.165])tube(torso,trim,[0,h,0],[0,h+.028,0],.196,.199,16).scale.z=.77;
      }
      if(formal){
        box(torso,0xf9f7ed,0,.404,-.148,.089,.151,.023);
        box(torso,dark,0,.347,-.168,.027,.22,.02);
        for(const s of [-1,1])box(torso,pants,s*.167,.479,0,.122,.034,.141);
      }
      if(kind==='officer'){
        box(torso,dark,0,.242,-.14,.327,.29,.058);
        for(let i=0;i<3;i++)box(torso,0x354555,-.088+i*.09,.196,-.183,.072,.097,.045);
        box(torso,dark,-.157,.374,.13,.058,.156,.081);
      }
      if(kind==='responder'){
        box(torso,0xffffff,0,.295,-.164,.12,.12,.02);
        for(const a of [0,PI/2])box(torso,0xe83939,0,.295,-.18,.027,.096,.009).rotation.z=a;
      }
      if(kind==='apron')box(torso,pants,0,.148,-.159,.337,.51,.032);
      if(kind==='pack'||kind==='camera'){
        box(torso,pants,0,.219,.21,.35,.442,.196);
        box(torso,trim,0,.149,.314,.32,.031,.014);
        for(const s of [-1,1])tube(torso,dark,[s*.14,.47,.1],[s*.096,.145,-.155],.024);
        if(kind==='camera'){
          box(torso,dark,0,.248,-.191,.22,.143,.095);
          tube(torso,0x303e4c,[0,.248,-.21],[0,.248,-.344],.056,.069);
        }
      }
      if(kind==='coveralls'||kind==='work'||construction){
        box(torso,0x704323,0,.042,.139,.341,.12,.096);
        for(let i=-1;i<2;i++)box(torso,0xbfc7cf,.094*i,.118,.174,.026,.117,.021);
      }
      box(torso,trim,.104,.378,-.15,.069,.052,.023);
      const back=kind==='helmet'?.286:kind==='pack'||kind==='camera'?.314:.165;
      cityLabel(chest,patch,0,.336,back,'#122433',.327).userData.patch=true;
    }else{
    oval(face,navy,0,.17,-.004,.108,.076,.122);
    tube(face,navy,[0,.142,-.005],[0,.174,-.005],.108,.107,24);
    oval(face,navy,0,.147,-.123,.103,.008,.084);
    box(face,0xffc371,0,.181,.117,.056,.02,.011);
    }
    const portraitMesh=characterPart(face,skin,hair),jacket=characterPart(torso,skin,hair);
    head.add(portraitMesh);chest.add(jacket);
    const hands=pairs.map(({elbow,s})=>{
      const grip=group();grip.position.set(s*.003,-.299,-.026);grip.rotation.x=-1.61;elbow.add(grip);return grip;
    });
    // Keep attachment references outside serializable userData.
    root.sockets={hands,chest,hips};
    root.userData.makePickpocketArm=()=>{
      const {arm,elbow,upperSleeve,lowerSleeve}=pairs[1];
      const sleeve=arm.clone(false),forearm=elbow.clone(false);
      sleeve.add(forearm,upperSleeve.clone());
      forearm.add(lowerSleeve.clone());
      return {sleeve,forearm};
    };
    if(duty?.[6]==='construction')root.userData.repairPose=(side,swing)=>{
      const {arm,elbow}=pairs[side>0?1:0];
      arm.rotation.set(.88+.43*swing,0,side*.13);
      elbow.rotation.x=.63-.21*swing;
      chest.rotation.x=.13;
    };
    root.userData.seatPose=(bend,side,reach)=>{
      hips.position.y-=.37*bend;
      chest.rotation.x-=.28*bend;
      for(const joint of pairs){
        const lead=joint.s===side;
        joint.thigh.rotation.x+=bend*(lead?1.1:1.42);
        joint.shin.rotation.x-=bend*(lead?1.33:1.61);
        joint.arm.rotation.z+=joint.s*reach*(lead?.95:.26);
        joint.elbow.rotation.x+=.36*reach;
      }
    };
    const reachTarget=new T.Vector3(),reachDirection=new T.Vector3(),reachBend=new T.Vector3();
    const upperRest=new T.Vector3(),lowerRest=new T.Vector3(),upperAim=new T.Vector3(),lowerAim=new T.Vector3();
    const shoulderAim=new T.Quaternion(),elbowAim=new T.Quaternion();
    root.userData.reachFor=(target,side,weight)=>{
      if(weight<=0)return;
      const index=side<0?0:1,{arm,elbow}=pairs[index];
      reachDirection.copy(chest.worldToLocal(reachTarget.copy(target))).sub(arm.position);
      upperRest.copy(elbow.position);lowerRest.copy(hands[index].position);
      const upper=upperRest.length(),lower=lowerRest.length();
      const distance=clamp(reachDirection.length(),.08,upper+lower-.004);
      reachDirection.normalize();
      // Keep the elbow below the shoulder-to-hand line.
      reachBend.set(0,-1,.15).addScaledVector(reachDirection,reachDirection.y-.15*reachDirection.z).normalize();
      const along=(upper*upper+distance*distance-lower*lower)/(2*distance);
      upperAim.copy(reachDirection).multiplyScalar(along).addScaledVector(reachBend,Math.sqrt(upper*upper-along*along));
      lowerAim.copy(reachDirection).multiplyScalar(distance).sub(upperAim).normalize();
      shoulderAim.setFromUnitVectors(upperRest.normalize(),upperAim.normalize());
      lowerAim.applyQuaternion(elbowAim.copy(shoulderAim).invert());
      elbowAim.setFromUnitVectors(lowerRest.normalize(),lowerAim);
      arm.quaternion.slerp(shoulderAim,weight);
      elbow.quaternion.slerp(elbowAim,weight);
    };
    root.userData.lootPose=(bend,reach)=>{
      hips.position.y-=.46*bend;
      chest.rotation.x-=.84*bend;
      head.rotation.x=.42*bend;
      for(const joint of pairs){
        joint.thigh.rotation.x+=.84*bend;
        joint.shin.rotation.x-=1.36*bend;
        joint.arm.rotation.x+=.72*bend+.28*reach*joint.s;
        joint.elbow.rotation.x+=.62*bend;
      }
    };
    root.userData.pickpocketPose=(reach,angle)=>{
      const hand=pairs[angle<-.25?0:1];
      chest.rotation.x=mix(chest.rotation.x,.22,reach);
      chest.rotation.y-=clamp(angle,-1.4,1.4)*reach*.65;
      hand.arm.rotation.x=mix(hand.arm.rotation.x,1.1,reach);
      hand.arm.rotation.z=mix(hand.arm.rotation.z,hand.s*.28,reach);
      hand.elbow.rotation.x=mix(hand.elbow.rotation.x,.32,reach);
    };
    let phase=0,amount=0,pace=0,lean=0,lateral=0,bracing=0;
    const targets=[{},{}];
    const ankleRotation=new T.Quaternion(),toe=new T.Quaternion(),toeAxis=new T.Vector3(1,0,0);
    root.userData.update=(t,dt,speed=0,steer=0,player)=>{
      const punchPhase=(t-(root.userData.punchAt??-Infinity))/.38;
      const punch=root.userData.melee||Math.sin(PI*clamp(punchPhase,0,1));
      const height=player?.grounded===false?Math.max(0,player.clearance||0):0;
      contactShadow.position.y=.018-height/root.scale.y;
      contactShadow.visible=height<3;
      contactShadow.material.opacity=.62/(1+2.8*height);
      contactShadow.scale.setScalar(1+Math.min(height,2)*.27);
      const tuck=T.MathUtils.smoothstep(height,0,.58);
      const landing=Math.sin(PI*clamp((player?.landing||0)/.2,0,1));
      const blend=1-Math.exp(-dt*9),mag=abs(speed);
      pace+=(mag-pace)*blend;
      const run=T.MathUtils.smoothstep(pace,2.9,6.3);
      lean+=((player?.turnInput||0)*Math.min(1,pace/5)-lean)*blend;
      chest.rotation.z=-.14*lean;
      amount+=(clamp(mag/.88,0,1)-amount)*(1-Math.exp(-dt*14));
      // Distance drives stride, with longer steps during a sprint.
      // Idle offsets affect the render meshes only. Grip and aim sockets stay fixed.
      const idle=(1-amount)*(1-tuck)*(root.userData.armed?0:1);
      const shift=.009*idle*sin(t*1.41),breath=.004*idle*sin(t*2.45);
      portraitMesh.position.set(shift,breath,0);
      jacket.position.x=shift*.63;jacket.scale.y=1+breath*1.9;
      const length=1.28+.48*Math.min(1,pace/2.75)+1.75*run+.16*Math.max(0,pace-7.5);
      phase=(phase+dt*speed*TAU/length*(height>0?.08:1))%TAU;
      // Turn the feet into the travel direction. Keep the shoulders free to aim.
      const heading=mag>.08?Math.asin(clamp((player?.sideSpeed||0)/speed,-1,1)):0;
      const pivot=strideFrame.rotation.y+=(-heading-strideFrame.rotation.y)*(1-Math.exp(-dt*16));
      lateral=Math.sin(heading+pivot);
      bracing+=(clamp((mag-pace)*.044,-.09,.13)-bracing)*blend;
      hips.rotation.y=.09*sin(phase)*amount;
      const stride=sin(phase)*amount;
      hips.position.y=.858+amount*(-.073-.064*run-.021*Math.abs(lateral)+(.036+.057*run)*cos(phase)**2)+.003*sin(t*2.7);
      hips.position.x=.032*cos(phase)*amount+.04*lean;
      chest.rotation.x=-.025-amount*(.04+.3*run)-bracing;
      chest.rotation.order='YXZ';
      chest.rotation.y=.42*punch-.145*stride-(root.userData.aimYaw||0)-pivot*(root.userData.armed?1:.46);
      // Standing still, glance over a shoulder now and then.
      head.rotation.y=.086*stride+.125*sin(t*.91)*(1-amount)+.75*sin(t*.63)**11*idle-pivot*(root.userData.armed?0:.35);
      chest.rotation.y+=.2*sin(t*.63)**11*idle;
      const crouch=player?.crouch||0;
      const stagger=player?.restrained==='Grabbed'?0:player?.stagger||0;
      hips.position.y-=.34*crouch+.48*stagger+.12*landing+.045*tuck;
      chest.rotation.x-=.53*crouch+.86*stagger+.19*landing+.11*tuck;
      head.rotation.x=.36*crouch+.2*run*amount;
      const surface=player?.footHeight;
      const yaw=root.rotation.y+pivot,scale=root.scale.y;
      const upper=.41235,lower=.39108;
      let pelvis=hips.position.y;
      for(let i=0;i<pairs.length;i++){
        const {s,foot}=pairs[i];
        // During stance the sole moves backwards at the avatar's forward speed.
        // Solve the two leg links to the ankle and counter-rotate the shoe.
        const stance=.416-.202*run,cycle=(phase/TAU+(s<0?.5:0)+2.5+stance*.5)%1;
        const swing=clamp((cycle-stance)/(1-stance),0,1);
        const step=amount*(cycle<stance?1-2*cycle/stance:2*swing*swing*(3-2*swing)-1);
        // Transform the ankle target into the moving hip frame. Cancelling
        // pelvic sway keeps a planted shoe on the same patch of pavement.
        const advance=step*length*stance*.5/1.052;
        const X=s*(.096+.022*Math.abs(lateral))+advance*lateral-hips.position.x;
        const Z=-advance*Math.sqrt(Math.max(0,1-lateral*lateral));
        const cy=cos(hips.rotation.y),sy=sin(hips.rotation.y);
        const across=X*cy-Z*sy-s*.096,reach=-X*sy-Z*cy;
        const lift=amount*Math.sin(PI*swing)**2*(.102+.25*run+(surface?.stairs ? .095 : 0))*(1+.26*run*Math.cos(PI*swing));
        let rise=0;
        if(surface){
          // Sample under the sole in world space, independent of the camera.
          const sx=(X+hips.position.x)*scale,sz=(Z-.051)*scale;
          const wx=root.position.x+sx*cos(yaw)+sz*sin(yaw),wz=root.position.z+sz*cos(yaw)-sx*sin(yaw);
          let h=surface(wx,wz);
          if(swing>0&&surface.stairs){
            // Blend between the last and next planted footprints. Sampling
            // every passing riser in midair would jerk the knee and hips.
            const dirX=-sin(yaw),dirZ=-cos(yaw);
            const behind=advance*scale+length*(stance*.5+swing*(1-stance));
            const a=surface(wx-dirX*behind,wz-dirZ*behind);
            const b=surface(wx+dirX*(length-behind),wz+dirZ*(length-behind));
            if(a!=null&&b!=null&&abs(a-b)<length*.71)h=a+(b-a)*swing;
          }
          if(h!=null&&(surface.stairs||abs(h-root.position.y)<.36)){
            rise=clamp(h-root.position.y,-.36,.36)/scale;
            // Lower the pelvis only enough for the downhill leg to reach.
            const extension=Math.sqrt(Math.max(.25,(upper+lower)**2-reach**2-across**2));
            pelvis=Math.min(pelvis,extension+.074+rise+lift);
          }
        }
        const shade=pairs[i].shade;
        shade.position.set(X+hips.position.x,rise+.009-height/scale,Z-.051);
        shade.material.opacity=.9*(1-clamp((lift+height+tuck*.2)/.14,0,1));
        shade.visible=shade.material.opacity>.01;
        const target=targets[i];
        target.across=across;target.reach=reach*(1-tuck)+s*.16*tuck;target.lift=lift*(1-tuck)+tuck*(s>0?.25:.115);target.rise=rise;target.step=step;
      }
      hips.position.y=pelvis;
      for(let i=0;i<pairs.length;i++){
        const {thigh,shin,foot,arm,elbow,s}=pairs[i];
        const {across,reach,lift,rise,step}=targets[i];
        const vertical=hips.position.y-.074-lift-rise;
        const down=Math.hypot(vertical,across);
        thigh.rotation.order='ZXY';
        thigh.rotation.z=Math.atan2(across,vertical);
        const distance=clamp(Math.hypot(reach,down),.08,upper+lower-.00001);
        const knee=Math.acos(clamp((distance*distance-upper*upper-lower*lower)/(2*upper*lower),-1,1));
        const hip=Math.atan2(reach,down)+Math.atan2(lower*sin(knee),upper+lower*cos(knee));
        thigh.rotation.x=hip-.04124;
        shin.rotation.x=-knee+.11546;
        ankleRotation.copy(hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert();
        foot.quaternion.copy(ankleRotation).multiply(toe.setFromAxisAngle(toeAxis,-lift*1.28));
        const {armed,dual,longGun,aimPitch=0}=root.userData;
        if(root.userData.surrender){
          arm.rotation.set(.38,0,s*1.94);elbow.rotation.x=1.15;continue;
        }
        const raised=armed&&(s>0||dual||longGun);
        // Tuck the firing elbow in and bring the supporting hand forward.
        const liftArm=longGun?(s>0?.52:1.15):1.24;
        const pump=-s*amount*sin(phase-.16);
        arm.rotation.x=raised?liftArm+amount*(.045+.16*run)-aimPitch:pump*(.4+.75*run)-.1-.12*run+.035*idle*sin(t*1.41+s);
        arm.rotation.y=longGun&&s<0?-.59:0;
        arm.rotation.z=longGun?(s>0?-.22:0):s*(.071+.009*sin(t*2.7));
        if(!raised){
          arm.rotation.x+=(.31-s*.37-arm.rotation.x)*tuck;
          arm.rotation.z+=s*(.35*tuck+.13*landing);
        }
        if(s>0&&root.userData.throwPose)arm.rotation.x+=1.65*root.userData.throwPose;
        elbow.rotation.x=raised?1.66-liftArm:.201+amount*(.173+1.25*run)-(.125+.2*run)*step;
        if(punch>.001&&!armed){
          arm.rotation.x=mix(arm.rotation.x,s>0?1.48:.72,punch);
          elbow.rotation.x=mix(elbow.rotation.x,s>0?.12:1.12,punch);
        }
        if(s>0&&root.userData.ticketPose){
          arm.rotation.set(1.1,-.12,.1);elbow.rotation.x=.38;
        }
        if(root.userData.grabbing){
          if(root.userData.cuffing){
            arm.rotation.set(.76,-s*.22,-s*.22);elbow.rotation.x=.23+.1*sin(t*12);
          }else{
            arm.rotation.set(.87,-s*.22,s*.11);elbow.rotation.x=.5;
          }
        }
        if(player?.cuffing){
          arm.rotation.set(-.88,s*.35,-s*.44);elbow.rotation.x=1.15;continue;
        }
        if(player?.restrained==='Grabbed'){
          arm.rotation.x=-.52;elbow.rotation.x=.8;
        }
        if(armed&&player?.restrained!=='Grabbed'){
          const {lower=0,loadPose=0,reach=0}=root.userData;
          if(raised){
            arm.rotation.x=mix(arm.rotation.x,.11,lower)-.48*loadPose;
            elbow.rotation.x=mix(elbow.rotation.x,.23,lower)+.63*loadPose;
            arm.rotation.z+=s*(.21*lower-.18*loadPose);
          }
          if(s<0&&!dual){
            arm.rotation.x=mix(arm.rotation.x,.61,reach);
            arm.rotation.y=mix(arm.rotation.y,-.78,reach);
            elbow.rotation.x=mix(elbow.rotation.x,1.02,reach);
          }
        }
      }
    };
    // Skate stance uses the actual deck positions as sole targets.
    // Seated astride: hip height, foot spread, footwell height and how far ahead the feet sit.
    root.userData.ridePose=(seat,footX,footY,footZ,pace)=>{
      strideFrame.rotation.y=0;contactShadow.visible=false;
      hips.position.set(0,seat,0);hips.rotation.set(0,0,0);
      const tuck=Math.min(1,Math.abs(pace));
      chest.rotation.set(-.3-.2*tuck,0,0,'YXZ');head.rotation.set(.25+.16*tuck,0,0);
      const upper=.41235,lower=.39108;
      for(const {s,thigh,shin,foot,shade} of pairs){
        const x=s*footX-s*.096,y=hips.position.y-.074-footY,z=footZ+.045;
        const down=Math.hypot(y,x),len=clamp(Math.hypot(z,down),.1,upper+lower-.00001);
        const knee=Math.acos(clamp((len*len-upper*upper-lower*lower)/(2*upper*lower),-1,1));
        thigh.rotation.set(Math.atan2(-z,down)+Math.atan2(lower*sin(knee),upper+lower*cos(knee))-.04124,0,Math.atan2(x,y),'ZXY');
        shin.rotation.x=-knee+.11546;
        foot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert();
        shade.visible=false;
      }
    };
    root.userData.skatePose=(front,back,crouch,lean,kick,step,aimOffset=null)=>{
      strideFrame.rotation.y=0;
      // The face is on -z, so bending forward over the board is a negative pitch.
      // Leaning into turns is done by the caller, which rolls the whole rider.
      const {armed,dual,longGun,aimPitch=0,lower=0,loadPose=0,reach=0,throwPose=0}=root.userData;
      const aiming=aimOffset!==null&&armed;
      hips.position.set(0,.855-crouch,0);
      hips.rotation.set(0,0,0);
      chest.rotation.set(-.2-crouch*.63,aiming?-1.25-aimOffset:-.28+lean*.16,0,'YXZ');
      head.rotation.set(aiming?-chest.rotation.x-aimPitch*.5:.22,aiming?0:-.58-.18*lean,0);
      const upper=.41235,lowerLen=.39108;
      for(const {s,thigh,shin,foot,arm,elbow,shade} of pairs){
        const target=s>0?front:back;
        const x=(target?.x??s*.108)-hips.position.x-s*.096;
        const y=hips.position.y-.074-(target?.y??(s>0?.17*step:0));
        const z=(target?.z??(s>0?-.13*step:.07))+.045;
        const down=Math.hypot(y,x),len=clamp(Math.hypot(z,down),.1,upper+lowerLen-.00001);
        const knee=Math.acos(clamp((len*len-upper*upper-lowerLen*lowerLen)/(2*upper*lowerLen),-1,1));
        thigh.rotation.set(Math.atan2(-z,down)+Math.atan2(lowerLen*sin(knee),upper+lowerLen*cos(knee))-.04124,0,Math.atan2(x,y),'ZXY');
        shin.rotation.x=-knee+.11546;
        foot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert();
        const raised=aiming&&(s>0||dual||longGun);
        if(raised){
          const liftArm=longGun?(s>0?.52:1.15):1.24;
          arm.rotation.set(liftArm-aimPitch-chest.rotation.x,longGun&&s<0?-.59:0,longGun?(s>0?-.22:0):s*.071);
          if(s>0&&throwPose)arm.rotation.x+=1.65*throwPose;
          elbow.rotation.x=1.66-liftArm;
          arm.rotation.x=mix(arm.rotation.x,.11,lower)-.48*loadPose;
          elbow.rotation.x=mix(elbow.rotation.x,.23,lower)+.63*loadPose;
          arm.rotation.z+=s*(.21*lower-.18*loadPose);
        }else{
          arm.rotation.set(-.13+s*(lean*.37+kick*.47),0,s*(.52+.23*kick)+lean*.24);
          elbow.rotation.x=.57+.17*kick;
        }
        if(aiming&&s<0&&!dual){
          arm.rotation.x=mix(arm.rotation.x,.61,reach);
          arm.rotation.y=mix(arm.rotation.y,-.78,reach);
          elbow.rotation.x=mix(elbow.rotation.x,1.02,reach);
        }
        shade.visible=false;
      }
    };
    // Pulled-out and mid-air flailing posture for non-fighting carjack victims.
    root.userData.jackThrowPose=(phase,side,flail=0)=>{
      const k=clamp(phase,0,1),wave=sin(flail*15),counter=cos(flail*11);
      hips.position.y-=.10*k;
      chest.rotation.x+=k*(.34+.14*wave);
      chest.rotation.y+=-side*k*(.38+.22*counter);
      chest.rotation.z+=-side*k*(.26+.18*wave);
      head.rotation.x-=.24*k;
      head.rotation.y+=side*k*(.34+.16*wave);
      for(const {arm,elbow,thigh,shin,foot,s} of pairs){
        const lead=s===side;
        thigh.rotation.x+=k*(lead?.68:.34)+.28*wave*s;
        thigh.rotation.z+=k*s*(.18+.10*counter);
        shin.rotation.x-=k*(lead?.92:.58)+.18*abs(wave);
        foot.quaternion.copy(hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert();
        arm.rotation.x=mix(arm.rotation.x,lead?1.85:.95+.48*wave,k);
        arm.rotation.z=mix(arm.rotation.z,s*(.82+.32*counter),k);
        elbow.rotation.x=mix(elbow.rotation.x,lead?.48:.78-.22*wave,k);
      }
    };
    // Fighting drivers plant their feet, twist free of the grab, and shove back.
    root.userData.bracePose=(weight,side,shove=0)=>{
      const w=clamp(weight,0,1),push=clamp(shove,0,1);
      hips.position.y-=w*.07;
      chest.rotation.x+=w*(-.14+.36*push);
      chest.rotation.y+=w*side*(.34-.22*push);
      chest.rotation.z+=-w*side*.12;
      head.rotation.y-=w*side*.24;
      for(const {arm,elbow,thigh,shin,foot,s} of pairs){
        const lead=s===-side;
        thigh.rotation.x+=w*(lead?.32:.10);
        thigh.rotation.z+=w*s*.14;
        shin.rotation.x-=w*(lead?.36:.16);
        foot.quaternion.copy(hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert();
        arm.rotation.x=mix(arm.rotation.x,(lead?1.18:.92)+.55*push,w);
        arm.rotation.y=mix(arm.rotation.y,-s*.24,w);
        arm.rotation.z=mix(arm.rotation.z,s*(.28-.14*push),w);
        elbow.rotation.x=mix(elbow.rotation.x,mix(.88,.18,push),w);
      }
    };
    // Both actors use the same beat, mirrored across the space between them.
    root.userData.grapplePose=(age,side,tapAge,holding)=>{
      const blend=T.MathUtils.smoothstep(age,0,.24);
      const pulse=clamp(tapAge/.32,0,1);
      const heave=sin(age*10)*.65+sin(age*17)*.35;
      const shove=sin(PI*pulse)*Math.exp(-2*pulse);
      const twist=side*(holding?-1:1);
      hips.position.y-=blend*(.075+.035*heave+.045*shove);
      chest.rotation.x+=blend*(-.20+.14*heave+.4*shove*(holding?1:-1));
      chest.rotation.y+=blend*twist*(.17+.19*heave-.3*shove);
      chest.rotation.z+=blend*twist*(.09+.19*heave);
      head.rotation.y-=blend*twist*(.15+.13*heave);
      for(const {arm,elbow,thigh,shin,foot,s} of pairs){
        const lead=s===twist;
        thigh.rotation.x+=blend*(lead?.25:.02);
        thigh.rotation.z+=blend*s*.11;
        shin.rotation.x-=blend*(lead?.28:.14);
        foot.quaternion.copy(hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert();
        arm.rotation.x=mix(arm.rotation.x,(lead?1.14:.76)+.18*heave+shove*(holding?-.38:.5),blend);
        arm.rotation.y=mix(arm.rotation.y,-s*(lead?.36:.22),blend);
        arm.rotation.z=mix(arm.rotation.z,s*(lead?.16:.34),blend);
        elbow.rotation.x=mix(elbow.rotation.x,(lead?.37:.69)-.19*heave-.27*shove,blend);
      }
    };
    root.userData.cuffPose=(phase,side,officer)=>{
      const lock=T.MathUtils.smoothstep(phase,.52,1);
      const resistance=sin(phase*TAU*1.6)*sin(PI*phase)*(1-lock);
      const brace=(1-lock)*sin(PI*phase*.8);
      hips.position.y-=brace*(officer?.035:.08);
      chest.rotation.x-=officer?.14*brace:.15*lock+.20*brace;
      chest.rotation.y+=side*resistance*(officer?-.17:.45);
      chest.rotation.z+=side*resistance*(officer?-.10:.22);
      head.rotation.y+=side*resistance*(officer?.12:.31);
      head.rotation.x+=officer?.18*brace:.16*lock;
      for(const {arm,elbow,thigh,shin,foot,s} of pairs){
        const first=s===side;
        const reach=T.MathUtils.smoothstep(phase,first?0:.22,first?.46:.84);
        if(officer){
          arm.rotation.set(.55+.22*reach,-s*(.13+.14*reach),-s*.19);
          elbow.rotation.x=.32+.14*brace+resistance*s*.11;
        }else{
          arm.rotation.set(mix(-.30,-.90,reach)+s*resistance*.34,s*(.16+.19*reach),-s*(.18+.26*reach));
          elbow.rotation.x=mix(.75,1.15,reach)-s*resistance*.19;
        }
        thigh.rotation.x+=brace*(first?.15:.06);
        shin.rotation.x-=brace*.18;
        foot.quaternion.copy(hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert();
      }
    };
    const bodyBounds=new T.Box3(),fallAxis=new T.Vector3(),fallRotation=new T.Quaternion();
    root.userData.collapse=(age,floor,yaw,travel,heading,clear,body,weight=1)=>{
      const {lerp,smoothstep}=T.MathUtils;
      const dx=sin(heading),dz=-cos(heading),relative=heading-yaw;
      const forward=cos(relative),lateral=sin(relative),side=lateral<-.08?-1:1;
      const buckle=smoothstep(age,0,(body?.strength||0)>.4?.13:.20)*weight;
      const tip=body?smoothstep(age,0,.40-.11*body.strength):clamp((age-.06)/.53,0,1);
      const impact=body?tip:tip*tip;
      const settle=body?smoothstep(age,Math.max(.36,body.landing),Math.max(.36,body.landing)+.29):smoothstep(age,.59,.91);
      const recoil=body?.landing?Math.exp(-11*(age-body.landing))*sin(19*(age-body.landing)):0;
      const rebound=(.024*sin(PI*settle)*(1-settle)+.06*recoil)*weight;
      const swing=body?body.strength*sin(age*12)*Math.exp(-3*age):0;
      const slide=.78*impact+.22*settle;
      const x=root.position.x,z=root.position.z;
      // Keep the slide continuous when a nearby wall stops the body.
      let distance=0;
      for(let step=.08;step<travel;step+=.08){
        if(!clear(x+dx*step,z+dz*step))break;
        distance=step;
      }
      const drift=Math.min(travel*slide,distance);
      root.position.x+=dx*drift;
      root.position.z+=dz*drift;
      const base=body?root.position.y:floor;
      root.position.y=lerp(root.position.y,base+.235,impact*weight)-.09*buckle*(1-impact)+rebound;
      fallAxis.set(dz,0,-dx);
      fallRotation.setFromAxisAngle(fallAxis,(1.57*impact+(swing*.36+recoil*.18)*tip)*weight+.14*buckle*(1-impact));
      root.rotation.set(root.rotation.x*(1-buckle),-yaw,root.rotation.z*(1-buckle),'YXZ');
      root.quaternion.premultiply(fallRotation);
      if(body){
        root.rotateY((swing*.5+side*body.strength*.32*impact)*weight);
        root.rotateZ((swing*.34+side*recoil*.32)*weight);
      }
      hips.position.y-=.14*buckle*(1-impact);
      chest.rotation.x=lerp(chest.rotation.x,-.18*forward,buckle*(1-impact));
      chest.rotation.y=lerp(chest.rotation.y,.16*side,buckle);
      head.rotation.x=lerp(head.rotation.x,.17+.10*Math.max(0,-forward),buckle);
      head.rotation.y=lerp(head.rotation.y,.24*side,buckle);
      strideFrame.rotation.y*=1-buckle;
      contactShadow.visible=buckle<.4;
      for(const {thigh,shin,foot,arm,elbow,s,shade} of pairs){
        const lead=s===side;
        thigh.rotation.x=lerp(thigh.rotation.x,lerp(lead?.67:.43,lead?.12:.04,impact)+s*swing*.75,buckle);
        thigh.rotation.z=lerp(thigh.rotation.z,s*.13,buckle);
        shin.rotation.x=lerp(shin.rotation.x,lerp(lead?-1.2:-.87,lead?-.18:-.09,impact),buckle);
        foot.rotation.set(lerp(foot.rotation.x,.19,buckle),0,0);
        const reach=(lead?.48:.31)*forward;
        const sideFall=Math.abs(lateral);
        const spread=lerp(.31,lead?.12:.25,sideFall);
        const restSpread=lerp(lead?.66:.38,lead?-.08:.16,sideFall);
        arm.rotation.set(lerp(arm.rotation.x,lerp(reach,lead?-.20:-.08,settle)-s*swing*.81,buckle),
          lerp(arm.rotation.y,0,buckle),lerp(arm.rotation.z,s*lerp(spread,restSpread,settle),buckle));
        elbow.rotation.x=lerp(elbow.rotation.x,lerp(lead?.72:.46,lead?.28:.14,settle),buckle);
        if(buckle>.4)shade.visible=false;
      }
      // The lowest limb changes as the knees buckle and the forearms hit.
      // Keep the silhouette above the floor and settle it onto the point of contact.
      hips.updateWorldMatrix(true,false);
      bodyBounds.setFromObject(hips,true);
      const clearance=bodyBounds.min.y-floor-.012;
      const contact=smoothstep(tip,.73,1)*weight*(body&&!body.landing&&base-floor>.10?0:1);
      root.position.y-=clearance<0?clearance:Math.max(0,clearance-rebound)*contact;
    };
    root.scale.setScalar(1.052);root.userData.update(0,0);return root;
  }
  const PATROL=3;
  function trafficModel(kind){
    // Each variant is two instanced meshes. This keeps paint independent of glass, tires, plates and lights.
    const paint=group(),trim=group(),taxi=kind===1,suv=kind===2;
    const black=0x171c22,glass=0x233744,metal=0x9aa7ac,white=0xffffff;
    const w=suv?.99:.932,top=suv?1.73:1.431;
    band(paint,white,[[-2.34,w*.87,.235,.68],[-2.16,w,.202,.821],[-1.31,w,.193,.901],[1.71,w,.202,.946],[2.24,w*.93,.243,.879]]);
    band(trim,glass,[[-1.41,w*.91,.853,.902],[-.64,w*.826,.87,top-.05],[-.37,w*.82,.874,top],[suv?1.67:.66,w*.82,.88,top],[suv?2.07:1.53,w*.945,.903,suv?top-.153:.948]]);
    box(paint,white,0,top,.5*(suv?1.037:.078),1.445,.067,suv?2.35:1.27);
    for(let s of [-1,1]){
      box(trim,black,s*(w*.85),1.12,.1,.11,top-.933,.091);
      for(const z of [-1.417,1.424]){
        tube(trim,0x14171c,[s*(w-.216),.337,z],[s*(w+.035),.337,z],.337,.337,10);
        tube(trim,metal,[s*(w+.034),.337,z],[s*(w+.042),.337,z],.196,.196,8);
      }
      box(trim,0xff3032,s*.624,.706,2.242,.414,.161,.034);
      box(trim,0xfff4c5,s*.621,.589,-2.341,.348,.144,.025);
      box(trim,black,s*.931,.958,-.892,.175,.101,.212);
      if(taxi){
        tube(trim,0x171719,[s*.927,.662,-.38],[s*.956,.662,-.38],.18,.18,12);
        box(trim,0xffbd1c,s*.96,.712,-.38,.01,.041,.21);
        box(trim,0xffbd1c,s*.96,.632,-.38,.01,.151,.046);
      }
    }
    box(trim,0x16171c,0,.455,-2.345,.847,.207,.036);
    box(trim,0xe7ae45,0,.531,2.246,.392,.163,.039);
    if(taxi){
      box(trim,black,0,top+.105,.202,.788,.182,.37);
      box(trim,0xffecaf,0,top+.119,.202,.731,.128,.386);
    }
    if(kind===PATROL){
      const blue=0x1851a1,navy=0x0b2142,chrome=0xb9c5ce;
      // Twin pinstripes, front push bumper, deck spoiler and split LED bar.
      box(trim,black,0,top+.081,-.06,1.47,.072,.35);
      box(trim,chrome,0,top+.129,-.06,1.51,.032,.36);
      box(trim,blue,0,.744,2.255,1.04,.14,.04);
      box(trim,black,0,.345,2.236,1.67,.098,.064);
      box(trim,navy,0,.298,-2.337,1.56,.071,.092);
      box(trim,black,0,.49,-2.435,1.17,.09,.075);
      box(trim,black,0,.714,-2.434,1.17,.052,.065);
      box(trim,navy,0,.928,2.095,1.59,.045,.16);
      box(trim,black,0,.552,-2.362,1.06,.243,.04);
      for(let j=0;j<4;j++)box(trim,chrome,0,.46+.058*j,-2.387,.95,.012,.014);
      for(const s of [-1,1]){
        box(trim,blue,s*w,.758,-.035,.032,.143,3.91);
        box(trim,blue,s*w,.643,-.035,.032,.034,3.91);
        box(trim,navy,s*.943,.346,.02,.032,.079,2.03);
        box(trim,black,s*.945,.6,.07,.014,.474,.015);
        for(const z of [-.04,.82])box(trim,chrome,s*.96,.829,z,.025,.04,.161);
        tube(trim,0xf0b843,[s*w,.708,-.51],[s*(w+.034),.708,-.51],.133,.113,6);
        tube(trim,navy,[s*.966,.708,-.51],[s*.977,.708,-.51],.074,.066,6);
        tube(trim,white,[s*.86,.877,-1.31],[s*.74,1.417,-.56],.048,.043,7);
        tube(trim,white,[s*.854,.907,1.453],[s*.719,1.44,.614],.074,.047,7);
        for(const z of [-1.417,1.424]){
          tube(trim,black,[s*.972,.337,z],[s*.984,.337,z],.219,.214,14);
          tube(trim,chrome,[s*.985,.337,z],[s*.996,.337,z],.099,.093,10);
          tube(trim,navy,[s*.996,.337,z],[s*1.001,.337,z],.051,.046,10);
          for(let j=0;j<8;j++){
            const y=.337+.151*cos(j*PI/4),Z=z+.151*sin(j*PI/4);
            box(trim,0x52616e,s*.986,y,Z,.011,.055,.034,j*PI/4);
          }
        }
        box(trim,black,s*.413,.546,-2.418,.086,.651,.13);
        box(trim,chrome,s*.413,.546,-2.49,.029,.589,.012);
        box(trim,black,s*.383,top+.182,-.06,.717,.073,.301);
        for(let j=0;j<3;j++)box(trim,s>0?0x1e67b3:0xbc2331,s*(.157+.222*j),top+.186,-.06,.205,.094,.309);
        box(trim,0xffb754,s*.812,.586,-2.342,.062,.137,.034);
        tube(trim,metal,[s*.617,.285,2.18],[s*.617,.285,2.304],.074,.074,10);
        tube(trim,black,[s*.617,.285,2.303],[s*.617,.285,2.31],.055,.055,10);
        box(trim,black,s*.634,.591,-2.345,.427,.195,.022);
        box(trim,0xfff5cc,s*.634,.596,-2.364,.346,.108,.024);
        box(trim,0xfdf0db,s*.587,.701,2.264,.121,.046,.018);
        tube(trim,black,[s*.36,.925,1.78],[s*.36,1.39,1.93],.017,.009,6);
      }
    }
    if(suv)for(let s of [-1,1])box(trim,black,s*.629,top+.068,.58,.054,.082,2.11);
    return [bake(paint,true).children[0],bake(trim,true).children[0]];
  }
  let cruiserBody;
  // Signed wheel IDs: negative is left, positive is right, 1 front, 2 rear.
  // Traffic draws instanced marks. Emergency vehicles attach them to the model.
  const vehicleDamage=(()=>{
    const finishes=new Map();
    const paneAxis=new T.Vector3(0,0,1),paneNormal=new T.Vector3();
    let clock=0;
    function syncTime(t){if(Number.isFinite(t))clock=t}
    function reset(car,model){
      model.getObjectByName('Impact marks')?.removeFromParent();
      model.rotation.z=0;
      car.damageParts=null;car.engineOut=false;car.swerve=car.drift=0;car.heat=null;car.burnUntil=car.smokeAt=0;car.fuelLeak=false;car.lastLeak=null;car.radiatorLeak=false;car.wreckKind=null;
    }
    function ignite(car,t,delay=4.5){
      if(car.burned)return;
      car.heat??={started:t,ventAt:t,hissAt:t,fireAt:null};
      car.heat.fireAt=Math.min(car.heat.fireAt??Infinity,t+delay);
      car.wreckKind='fire';
      car.engineOut=car.disabled=true;
    }
    function hit(car,model,x,y,z,power,ems=false){
      const part=car.damageParts??={marks:[],body:car.hp??150,engine:ems?100:85,tires:new Set(),glass:new Set()};
      const side=Math.sign(x)||1,front=z<0,width=ems?1.16:car.kind===2?.99:.932;
      const hub=ems?(front?-2:1.83):(front?-1.42:1.42);
      function mark(x,y,z,w,h,d,color,roll=0){
        if(!model){
          if(part.marks.length>=22)part.marks.shift();
          part.marks.push({x,y,z,w,h,d,color,roll});return;
        }
        let group=model.getObjectByName('Impact marks');
        if(!group){group=new T.Group();group.name='Impact marks';model.add(group)}
        if(!finishes.has(color))finishes.set(color,unlit(color));
        const mesh=new T.Mesh(boxG,finishes.get(color));
        mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.z=roll;
        if(group.children.length>=28){
          const oldest=group.children.find(o=>o.geometry===boxG);if(oldest)group.remove(oldest);
        }
        group.add(mesh);
      }
      if(abs(x)>(ems?.79:.56)&&Math.hypot(z-hub,y-(ems?.41:.34))<(ems?.5:.44)){
        const id=side*(front?1:2);
        if(!part.tires.has(id)){
          part.tires.add(id);part.flat=true;
          const has=i=>Number(part.tires.has(i));
          part.front=has(1)-has(-1);part.rear=has(2)-has(-2);
          part.side=clamp(part.front+part.rear,-1,1);
          part.age=0;part.inflation??=1;car.swerve??=0;car.drift??=0;
          mark(side*(width-.04),.09,hub,.35,.16,ems?.92:.78,0x101317);
        }
        return 'Tire punctured';
      }
      const rearGlass=ems&&z>2.83&&abs(x)>.14&&abs(x)<.92&&y>1.62&&y<2.36;
      const glass=ems?rearGlass||z< -1.34&&z> -2.71&&y>1.39&&y<2.19:
        y>.89&&y<(car.kind===2?1.72:1.43)&&abs(z)<(car.kind===2?2.06:1.58);
      if(glass){
        const pane=rearGlass?'rear'+side:abs(x)>(ems?.92:.68)?'side'+side+front:front?'front':'rear';
        const panes=part.panes??=new Map();
        let crack=panes.get(pane);
        if(crack?.level>=1)return pane==='front'?'Glass cracked':'Shattered pane';
        if(!crack){
          const lateral=pane.startsWith('side');
          const px=lateral?side*(ems?1.044:.853):x;
          const pz=ems?(rearGlass?3.006:lateral?z:z-.016):clamp(z,-1.42,1.7)+(lateral?0:front?-.02:.02);
          const normal=paneNormal.set(lateral?side:0,lateral?.18:rearGlass?.06:.73,lateral?0:front?-.68:.68).normalize();
          const pose=new T.Object3D();
          pose.position.set(px,y,pz);pose.quaternion.setFromUnitVectors(paneAxis,normal);
          if(model){
            const decal=new T.Mesh(crackPlane,crackFinishes()[0]);decal.position.copy(pose.position);
            decal.quaternion.copy(pose.quaternion);decal.name='Cracked glass';
            let group=model.getObjectByName('Impact marks');
            if(!group){group=new T.Group();group.name='Impact marks';model.add(group)}
            group.add(decal);
            crack={pose,decal,level:0,laminated:pane==='front'};
          }else crack={pose,level:0,laminated:pane==='front'};
          panes.set(pane,crack);part.glass.add(pane);
        }
        crack.level=Math.min(1,crack.level+Math.max(.18,power*.019));
        const size=.34+.63*crack.level;
        crack.pose.scale.set(size,size*.53,1);crack.pose.updateMatrix();
        if(crack.decal){
          crack.decal.scale.copy(crack.pose.scale);
          crack.decal.material=crackFinishes()[Number(crack.level>=1&&!crack.laminated)];
        }
        return crack.level>=1&&!crack.laminated?'Glass shattered':'Glass cracked';
      }
      const motor=z<(ems?-2.04:-1.22)&&y>.28&&y<(ems?1.41:.94);
      const radiator=motor&&z<(ems?-2.3:-1.55);
      const fuel=!ems&&!motor&&abs(x)>.7&&z>1.05&&z<1.9&&y>.42&&y<.88;
      if(motor){
        part.engine-=power;
        if(radiator)car.radiatorLeak=true;
      }else if(fuel)part.engine-=power*1.25;
      part.body=Math.max(0,part.body-power*(fuel?1.6:ems?(motor?.55:1):model?.5:motor?.85:.5));
      const sidePanel=abs(x)>.81&&abs(z)<2.15;
      const topPanel=!sidePanel&&abs(z)<2.15&&y>.62;
      if(topPanel){
        mark(x,y,z,.078,.024,.078,0x3d4242,0);
        mark(x,y,z,.042,.029,.042,0x20272a,0);
      }else{
        mark(x,y,z,sidePanel?.025:.076,.058,sidePanel?.082:.032,0x3d4242,.32);
        mark(x,y,z,sidePanel?.031:.041,.031,sidePanel?.044:.039,0x20272a,.32);
      }
      if(part.engine<=0){
        car.engineOut=true;if(!model)car.disabled=true;
        car.wreckKind??=car.radiatorLeak?'steam':'seized';
        if(motor&&(car.fuelLeak||part.engine<=-60)){
          ignite(car,clock,car.fuelLeak?1.8:4);
        }
      }else if(!motor&&!fuel&&part.body<=0){
        if(!model)car.disabled=true;
        car.wreckKind??='structural';
      }
      if(model)car.hp=part.body;
      if(fuel){
        if(car.fuelLeak)ignite(car,clock,.85);
        else car.fuelLeak=true;
        return 'Fuel tank hit';
      }
      return motor?(car.engineOut?'Engine disabled':'Engine hit'):'Body hit';
    }
    function heat(car,t,fx,x,y,z,yaw,bodyWear,engineWear,engineOffset=1.65){
      if(Number.isFinite(t))clock=t;
      if(car.burned)return false;
      const wear=Math.max(bodyWear,engineWear);
      const fire=car.heat?.fireAt!=null;
      const steam=!!car.radiatorLeak&&engineWear>=.32;
      const smoking=engineWear>=.55;
      // Classify wrecked cars once based on what actually failed instead of always burning.
      if(!fire&&!car.wreckKind&&(wear>=.84||car.disabled||car.engineOut)){
        if(car.fuelLeak&&engineWear>=.65){
          ignite(car,t,4.5);
        }else if(engineWear>=.65||car.engineOut){
          car.wreckKind=car.radiatorLeak?'steam':'seized';
          car.engineOut=car.disabled=true;
        }else{
          car.wreckKind='structural';
          car.disabled=true;
        }
      }
      const kind=car.heat?.fireAt!=null?'fire':car.wreckKind;
      const activeFire=kind==='fire';
      if(!activeFire&&!steam&&!smoking&&kind!=='steam'&&kind!=='seized')return false;
      const state=car.heat??={started:t,ventAt:t,hissAt:t,fireAt:null};
      if(!activeFire&&(kind==='steam'||kind==='seized')&&state.wreckAt==null)state.wreckAt=t;
      const burning=activeFire&&state.fireAt!==null&&t>=state.fireAt;
      if(burning)car.burnUntil=state.fireAt+5.5;
      if(car.burnUntil&&t>=car.burnUntil)return true;
      const age=t-state.started,coolAge=t-(state.wreckAt??t);
      const hoodX=x+sin(yaw)*engineOffset,hoodZ=z-cos(yaw)*engineOffset;
      const speed=car.speed||0;
      if(activeFire){
        const level=burning?clamp((t-state.fireAt)/5.5,0,1):clamp(Math.max(engineWear,.45),0,1);
        if(t>=state.ventAt){
          state.ventAt=t+(burning?.13-.073*level:.34-.18*level);
          car.smokeAt=state.ventAt;
          fx?.smoke?.(hoodX,y+.89,hoodZ,speed*sin(yaw),-speed*cos(yaw),burning?'fire':car.radiatorLeak?'steam':'smoke',
            level*(burning?1:clamp(age/.65,.35,1)));
        }
        if(t>=state.hissAt){
          const blastAt=state.fireAt+5.5;
          const remaining=blastAt-t;
          const buildup=clamp(1-remaining/5.5,0,1)**2;
          const damage=clamp((wear-.32)/.52,0,1);
          state.hissAt=t+.48;
          fx?.hiss?.(hoodX,y+.89,hoodZ,.18+.3*damage+1.25*buildup,Math.min(1.2,remaining));
        }
        return false;
      }
      if(steam||kind==='steam'){
        // Radiator failure: white steam and a softer hiss that tapers off as the engine cools.
        const cooling=kind==='steam'?clamp(1-(coolAge-8)/14,0,1):1;
        if(cooling<=0)return false;
        const level=clamp((Math.max(engineWear,.5)-.32)/.52,0,1)*cooling;
        if(t>=state.ventAt){
          state.ventAt=t+(.52-.24*level+(1-cooling)*.9);
          car.smokeAt=state.ventAt;
          fx?.smoke?.(hoodX,y+.89,hoodZ,speed*sin(yaw),-speed*cos(yaw),'steam',
            level*clamp(age/.65,.28,1));
        }
        if(t>=state.hissAt&&cooling>.2){
          state.hissAt=t+(Math.random()<.2?1.9:.95)+(1-cooling)*1.4;
          fx?.hiss?.(hoodX,y+.89,hoodZ,(.1+.22*level)*cooling,.7);
        }
        return false;
      }
      // Seized or heavily worn engine without a radiator leak: dark oil smoke, no hiss or blast.
      const cooling=kind==='seized'?clamp(1-(coolAge-6)/18,0,1):1;
      if(cooling<=0)return false;
      const level=clamp((Math.max(engineWear,.58)-.45)/.55,0,1)*cooling;
      if(t>=state.ventAt){
        state.ventAt=t+(.7-.3*level+(1-cooling)*1.1);
        car.smokeAt=state.ventAt;
        fx?.smoke?.(hoodX,y+.89,hoodZ,speed*sin(yaw),-speed*cos(yaw),'smoke',
          .32+.45*level);
      }
      return false;
    }
    function heatParts(car,t,fx,x,y,z,yaw,ems=false){
      const parts=car.damageParts,max=car.maxHP??(ems?120:150);
      const engine=ems?100:85;
      return heat(car,t,fx,x,y,z,yaw,1-(parts?.body??car.hp??max)/max,1-(parts?.engine??engine)/engine,ems?2.45:1.65);
    }
    // Deflation builds drag over time. A rear blowout swings the tail, then
    // the driver countersteers. Opposite punctures cancel the sideways bias.
    function step(car,dt,speed,wet=false){
      const d=car.damageParts;
      if(!d?.flat)return;
      d.age+=dt;d.inflation*=Math.exp(-dt*6);
      const loss=1-d.inflation,rate=Math.min(1.65,abs(speed)/14);
      const front=d.front*(.07+.47*Math.exp(-d.age*2.2));
      const rear=d.rear*Math.sin(d.age*6)*.67*Math.exp(-d.age*1.65);
      const slip=clamp((front+rear)*loss*rate*(wet?1.32:1),-.44,.44);
      car.swerve+=(slip-car.swerve)*(1-Math.exp(-dt*10));
      car.drift=clamp((car.drift||0)+sin(car.swerve)*speed*dt,-2.1,2.1);
      d.roll=-.068*d.side*loss;
      d.drag=(1.2+1.1*d.tires.size)*loss+(d.age>.32?(wet?3.7:5.1):0);
    }
    return {hit,step,reset,heat,heatParts,ignite,syncTime};
  })();
  function createCruiser(unit=0){
    if(!cruiserBody){
      cruiserBody=group();
      cruiserBody.add(...trafficModel(PATROL));
      const white='#ffffff',blue='#1851a1';
      for(const s of [-1,1]){
        const door=label(cruiserBody,[[null,'#102d56',256,0],['CITY POLICE',white,112,83],['PATROL DIVISION','#aaceff',56,194]],1.28,.25,s*.962,.72,.38);
        door.rotation.y=s*PI/2;
        const shield=label(cruiserBody,[['◆','#edc665',243,132],['CP','#102d56',82,128]],.19,.19,s*.978,.716,-.51);
        shield.rotation.y=s*PI/2;
        box(cruiserBody,0x20272f,s*.48,.424,-2.485,.125,.245,.16);
      }
      box(cruiserBody,0x242b35,0,.353,-2.498,1.26,.083,.16);
      label(cruiserBody,[['POLICE',white,173,125]],.87,.14,0,.744,2.281);
      const hood=label(cruiserBody,[['POLICE',blue,153,132]],1.19,.36,0,.873,-1.77,true);
      hood.rotation.set(-PI/2,0,PI);
      label(cruiserBody,[[null,'#e8b247',256,0],['NYC  87','#15243c',102,134]],.39,.163,0,.53,2.27);
      shadow(cruiserBody,2.74,5.54);
    }
    const model=cruiserBody.clone(),lights=[];
    model.name='City patrol sedan';
    const roof=label(model,[[String(81+unit).padStart(2,'0'),'#102d56',192,134]],.74,.47,0,1.468,.31);
    roof.rotation.x=-PI/2;
    for(const s of [-1,1]){
      const bank=group(),led=unlit(s<0?0xff193c:0x268aff);
      for(let j=0;j<3;j++){
        box(bank,led,s*(.157+.222*j),1.62,-.06,.204,.111,.318);
        box(bank,unlit(0xfff5ed),s*(.157+.222*j),1.625,.102,.132,.039,.01);
      }
      box(bank,led,s*.246,.589,-2.417,.195,.065,.044);
      box(bank,led,s*.49,.415,-2.572,.104,.055,.018);
      box(bank,led,s*.684,.78,2.268,.176,.041,.02);
      box(bank,led,s*.513,1.036,1.415,.255,.065,.056);
      bank.visible=false;model.add(bank);lights.push(bank);
    }
    return {model,lights};
  }
  const crowdClock={value:0};
  function pedestrianModel(style,holstered=false,distant=false){
    const n=style%6;
    const fixed=group(),limb=group();
    let skin=[0xe1a776,0x74482e,0xbb7e55,0xf4c9a7,0x9a5a39,0xc68c5d][n];
    let shirt=[0xd09a3f,0x487889,0xbd5243,0xeae3d6,0x24334b,0x668158][n];
    let pants=[0x323439,0x2a374a,0x353035,0x517193,0x827364,0x242d3e][n];
    const hair=[0x452c20,0x291d18,0x37241f,0x8a613b,0x1e1c1f,0x272423][n];
    if(style>=6){
      shirt=[0x191c24,0x323946,0xf5f2ea,0x365371,0x743b49,0x364537][style-6];
      pants=0x24252c;
    }
    if(distant){
      contours(fixed,shirt,[[.81,.18,.123],[1.32,.207,.142],[1.45,.115,.09]],6);
      tube(fixed,skin,[0,1.43,0],[0,1.55,0],.066,.061,6);
      contours(fixed,skin,[[1.49,.053,.055],[1.56,.083,.075],[1.68,.087,.081]],6);
      contours(fixed,hair,[[1.65,.09,.085],[1.73,.074,.07],[1.752,.02,.02]],6);
    }else{
      oval(fixed,pants,0,.876,0,.184,.103,.122);
      contours(fixed,shirt,[[n%3===1?.698:.844,.204,.158],[.891,.204,.157],[.916,.192,.142,0,0,.009],
        [.94,.173,.129],[.963,.182,.134,0,0,-.012],[1.052,.158,.124],[1.24,.189,.147],[1.38,.207,.142],
        [1.417,.204,.134],[1.446,.146,.109],[1.466,.083,.078],[1.462,.058,.055]],16);
      tube(fixed,shirt,[0,1.448,0],[0,1.479,0],.09,.082,16).scale.z=.93;
      tube(fixed,skin,[0,1.42,0],[0,1.554,0],.072,.061);
      portrait(fixed,skin,hair,1.605,n,style===6||style===7,true);
      if(n===0||n===3){
        oval(fixed,hair,0,1.552,.079,.103,.141,.063);
        for(let i=-5;i<=5;i++)tube(fixed,hair,[i*.016,1.65,.089],[i*.018,1.412+.016*cos(i*12.7),.103],.024,.004,6);
      }
      if(style===4)oval(fixed,0xb45335,0,1.713,-.04,.113,.041,.148);
      if(n===2||n===5)oval(fixed,0x27343f,0,1.185,.145,.163,.212,.081,true);
      if(style===6||style===7){
        tube(fixed,0x17191f,[0,1.74,0],[0,1.765,0],.235,.235,16);
        tube(fixed,0x202126,[0,1.76,0],[0,1.91,0],.147,.128,12);

        box(fixed,0xf9f7ed,0,1.32,-.15,.087,.24,.022);
        tube(fixed,shirt,[0,.63,0],[0,1,0],.219,.183,9).scale.z=.76;
      }else if(style===8||style===9){
        oval(fixed,style===8?0x152344:0x424045,0,1.752,.034,.109,.044,.112,true);
      }else if(style>=10){
        tube(fixed,0x323949,[0,.35,0],[0,.95,0],.257,.178,10).scale.z=.78;
        oval(fixed,style===10?0x976476:0xc1ae8d,0,1.688,.028,.14,.112,.152,true);
        oval(fixed,shirt,0,1.61,.146,.09,.08,.074,true);
      }
      if(holstered===2){
        // Non-interactive slung costume prop.
        box(fixed,0x242735,0,1.13,.202,.095,1.08,.1).rotation.z=-.57;
        box(fixed,0x534339,-.18,.86,.205,.146,.34,.12).rotation.z=-.57;
        box(fixed,0x292931,.03,1.09,.208,.21,.13,.1).rotation.z=-.57;
      }else if(holstered){
        box(fixed,0x493b31,.188,.894,.099,.098,.215,.148);
        box(fixed,0x303338,.19,1.014,.096,.074,.082,.147);
        box(fixed,0x191a20,.19,1.036,.196,.068,.076,.142).rotation.x=-.32;
      }
    }
    let still=0;
    fixed.traverse(o=>{if(o.isMesh)still+=o.geometry.attributes.position.count;});
    for(const s of [-1,1]){
      const x=s*.095;
      if(distant){
        contours(limb,pants,[[.06,.052,.052,0,x],[.48,.068,.068,0,x],[.87,.082,.084,0,x]],6);
        box(limb,0x302e2e,x,.039,-.044,.111,.078,.22);
        contours(limb,shirt,[[.95,.046,.048,0,s*.246],[1.36,.079,.079,0,s*.195],[1.43,.04,.04,0,s*.19]],6);
        tube(limb,skin,[s*.246,.955,0],[s*.248,.877,-.024],.039,.03,6);
        continue;
      }
      contours(limb,pants,[[.066,.056,.057,0,x],[.145,.064,.064,0,x,.01],[.173,.058,.057,0,x],
        [.31,.071,.077,.012,x],[.447,.066,.068,0,x],[.49,.078,.081,-.01,x,.01],
        [.52,.071,.077,-.009,x],[.665,.09,.093,0,x],[.816,.087,.092,0,x],[.891,.069,.077,0,s*.086]],10);
      contours(limb,0x302e2e,[[0,.001,.001,-.044,x],[0,.066,.132,-.044,x],[.032,.068,.134,-.044,x],
        [.063,.066,.126,-.044,x],[.106,.058,.073,0,x],[.124,.044,.054,0,x]],12);
      contours(limb,shirt,[[.922,.046,.048,-.012,s*.248],[.97,.058,.057,-.009,s*.246],
        [1.076,.067,.069,.012,s*.237],[1.11,.062,.064,.021,s*.234, .009],
        [1.14,.071,.073,.019,s*.231,-.009],[1.27,.078,.084,.009,s*.216],[1.375,.082,.082,0,s*.193],
        [1.426,.055,.065,0,s*.19],[1.445,.006,.006,0,s*.19]],10);
      tube(limb,skin,[s*.248,.936,-.012],[s*.248,.886,-.024],.033,.028,8);
      hand(limb,skin,s,s*.248,.89,-.024,true);
    }
    fixed.add(limb);
    const mesh=characterPart(fixed,skin,hair).children[0],geo=mesh.geometry,v=geo.attributes.position;
    const joints=new Float32Array(v.count*2);
    const sideN=(v.count-still)/2,legN=limb.children[0].geometry.attributes.position.count+limb.children[1].geometry.attributes.position.count;
    for(let i=still;i<v.count;i++){
      const arm=((i-still)%sideN)>=legN;
      joints[2*i]=arm?1.38:.881;
      joints[2*i+1]=Math.sign(v.getX(i))*(arm?-.72:1);
    }
    geo.setAttribute('strideRate',new T.InstancedBufferAttribute(new Float32Array(96),1).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('gait',new T.BufferAttribute(joints,2));
    geo.setAttribute('swing',new T.InstancedBufferAttribute(new Float32Array(96),1).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('flinch',new T.InstancedBufferAttribute(new Float32Array(96),1).setUsage(T.DynamicDrawUsage));
    mesh.material.onBeforeCompile=shader=>{
      characterSurface(shader);shader.uniforms.crowdClock=crowdClock;
      shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`
       #include <beginnormal_vertex>
       float strideAngle=gait.y*swing+flinch*(gait.x>1.1?1.55:-.42);
       if(gait.x>.1&&gait.x<1.&&position.y<.49)strideAngle+=flinch*1.1;
       if(gait.x>.1&&gait.x<1.&&flinch==0.)strideAngle*=smoothstep(.125,.42,position.y);
       objectNormal.yz=mat2(cos(strideAngle),sin(strideAngle),-sin(strideAngle),cos(strideAngle))*objectNormal.yz;
      `);
      shader.vertexShader=`
        uniform float crowdClock;
        attribute vec2 gait;
        attribute float strideRate,swing,flinch;
      `+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float bend=flinch*(gait.x>1.1?1.55:-.42);
        float aWalk=gait.y*swing+bend;
        float saWalk=sin(aWalk),caWalk=cos(aWalk);
        transformed.yz=mat2(caWalk,saWalk,-saWalk,caWalk)*(transformed.yz-vec2(gait.x,0.))+vec2(gait.x,0.);
        if(gait.x>.1&&gait.x<1.){
          if(flinch>0.&&position.y<.49){
            float knee=flinch*1.1;
            transformed.yz=mat2(cos(knee),sin(knee),-sin(knee),cos(knee))*(transformed.yz-vec2(.49,0.))+vec2(.49,0.);
          }else if(flinch==0.){
            // Keep the stance sole level, easing back to the original knee.
            float clearance=.068*max(0.,gait.y*strideRate);
            vec2 ankle=position.yz+vec2(clearance,-.80*saWalk);
            transformed.yz=mix(ankle,transformed.yz,smoothstep(.125,.61,position.y));
          }
        }
        if(flinch==0.&&swing!=0.){
          // Walking bodies dip on each stride, twist the shoulders against the legs and lean into a run.
          float upper=smoothstep(.62,1.05,position.y);
          float reach=min(1.6,swing*swing/.19);
          transformed.y-=.045*reach*upper;
          transformed.z+=position.x*swing*.42*upper-max(0.,position.y-.9)*.09*reach;
          transformed.x+=.022*swing*upper;
        }
        if(flinch==0.&&strideRate==0.&&swing==0.){
          float pulse=crowdClock+float(gl_InstanceID)*1.73;
          transformed.xy+=vec2(.011*sin(pulse*1.32),.004*sin(pulse*2.7))*smoothstep(.52,1.48,position.y);
        }
      `);
    };
    mesh.material.customProgramCacheKey=()=>'streetwalker-4';
    return mesh;
  }
  function createLife(scene,roads,bridges=[],rampPaths=[],city){
    let seed=12849;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const batches=[],traffic=[],walkers=[],streets=[],palette=[0xf7fafb,0xbdc8cd,0x384855,0x7d919c,0x22272c,0x6c7c86,0x2e465f,0xd3d7ce,0x26282e,0x92433a,0xeddcc9,0x35678b,0x3b5b52,0xc8c6bf,0x49627b,0xf1f1ed].map(c=>new T.Color(c));
    const taxiYellow=new T.Color(0xffb30b);
    function instances(source,max){
      const o=new T.InstancedMesh(source.geometry,source.material,max);
      o.count=0;o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.receiveShadow=true;
      o.name='City traffic';scene.add(o);batches.push(o);return o;
    }
    function vehicleBatch(source,max){
      const mesh=instances(source,max),material=mesh.material.clone();
      mesh.material=material;
      mesh.geometry.setAttribute('impactDent',new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage));
      material.customProgramCacheKey=()=>'traffic-dent';
      material.onBeforeCompile=shader=>{
        shader.vertexShader='attribute vec4 impactDent; varying float dentScuff;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          vec2 delta=position.xz-impactDent.xy;
          float spread=exp(-dot(delta,delta*vec2(2.4,1.4)));
          float metal=1.-smoothstep(.81,1.01,position.y);
          float buckle=spread*impactDent.w*metal;
          vec2 inward=normalize(impactDent.xy*vec2(1.65,.63)+vec2(.001));
          transformed.xz-=inward*buckle*.46;
          transformed.y+=buckle*(.15+.22*sin(position.x*13.+position.z*17.));
          dentScuff=buckle;
        `);
        shader.fragmentShader='varying float dentScuff;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.17,.16),dentScuff*.64);
        `);
      };
      mesh.setDent=(i,dent)=>mesh.geometry.attributes.impactDent.setXYZW(i,dent?.x||0,dent?.z||0,0,dent?.strength||0);
      return mesh;
    }
    function placeTraffic(paint,trim,car,pose){
      const i=paint.count, dent=car.damageParts?.dent;
      paint.setDent(i,dent);trim.setDent(i,dent);
      trim.setMatrixAt(i,pose);trim.count=i+1;
      paint.setMatrixAt(i,pose);paint.setColorAt(i,car.col);paint.count=i+1;
    }
    // Cars near the camera use the same models as the one you drive. Each is
    // flattened to one instanced mesh per material, so a street costs a few draws.
    const NEAR=85**2,NEAR_CAP=16;
    function detailed(model,roofSign){
      model.userData.paint?.(0x010203);
      const byMaterial=new Map(),v=new T.Vector3(),n=new T.Matrix3();
      model.updateMatrixWorld(true);
      model.traverseVisible(o=>{
        if(!o.isMesh||o.material.map&&o.material.map===shadowTexture)return;
        let a=byMaterial.get(o.material);
        if(!a)byMaterial.set(o.material,a={p:[],n:[],uv:[],i:[]});
        const g=o.geometry,{position,normal,uv}=g.attributes,k=a.p.length/3;
        n.getNormalMatrix(o.matrixWorld);
        for(let j=0;j<position.count;j++){
          v.fromBufferAttribute(position,j).applyMatrix4(o.matrixWorld);a.p.push(v.x,v.y,v.z);
          v.fromBufferAttribute(normal,j).applyNormalMatrix(n);a.n.push(v.x,v.y,v.z);
          a.uv.push(uv?uv.getX(j):0,uv?uv.getY(j):0);
        }
        if(g.index)for(let j=0;j<g.index.count;j++)a.i.push(k+g.index.getX(j));
        else for(let j=0;j<position.count;j++)a.i.push(k+j);
      });
      let paint=null;const rest=[];
      for(const [material,a] of byMaterial){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(a.p,3));
        g.setAttribute('normal',new T.Float32BufferAttribute(a.n,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));
        if(material.vertexColors){const c=new Float32Array(a.p.length).fill(1);g.setAttribute('color',new T.BufferAttribute(c,3))}
        g.setIndex(a.i);
        const painted=material.color?.getHex()===0x010203,use=painted?material.clone():material;
        if(painted)use.color.setHex(0xffffff);
        const o=vehicleBatch({geometry:g,material:use},NEAR_CAP);
        if(painted)paint=o;else rest.push(o);
      }
      if(roofSign)rest.push(vehicleBatch({geometry:new T.BoxGeometry(.72,.17,.34).translate(0,1.43,.2),
        material:new T.MeshBasicMaterial({color:0xffe39a})},NEAR_CAP));
      paint??=rest.shift();
      // Stands in for the trim half of a traffic pair.
      const trim={get count(){return paint.count},set count(c){},
        setDent(i,dent){for(const o of rest)o.setDent(i,dent)},
        setMatrixAt(i,m){for(const o of rest){o.setMatrixAt(i,m);o.count=i+1}}};
      return [paint,trim];
    }
    const nearSets=[detailed(createCar(5)),detailed(createCar(5),true),detailed(createCar(2))];
    function pairFor(car,d2){
      const near=d2<NEAR&&nearSets[car.kind];
      if(near&&near[0].count<NEAR_CAP)return near;
      return car.kind!==PATROL&&d2>148**2?farPair:traffic[car.kind];
    }
    for(let i=0;i<=PATROL;i++){
      const [p,t]=trafficModel(i);
      traffic.push([vehicleBatch(p,288),vehicleBatch(t,288)]);
    }
    // Damage lives on the traffic record. Reuse one pool for visible marks.
    const scars=instances(new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()),512);
    scars.name='Vehicle damage';
    const crackedPanes=crackFinishes().map(material=>instances({geometry:crackPlane,material},96));
    const paneMatrix=new T.Matrix4();

    const scarPose=new T.Object3D(),scarColor=new T.Color();
    function marks(car,pose){
      if(!car.damageParts)return;
      const parts=car.damageParts;
      if(parts.flat)pose.multiply(flatPose.makeRotationZ(parts.roll||0));
      for(const crack of parts.panes?.values()||[]){
        const panes=crackedPanes[Number(crack.level>=1&&!crack.laminated)];
        if(panes.count<panes.instanceMatrix.count)panes.setMatrixAt(panes.count++,paneMatrix.multiplyMatrices(pose,crack.pose.matrix));
      }
      for(const a of parts.marks){
        if(scars.count>=512)break;
        scarPose.position.set(a.x,a.y,a.z);
        scarPose.scale.set(a.w,a.h,a.d);scarPose.rotation.z=a.roll;scarPose.updateMatrix();
        scarPose.matrix.premultiply(pose);
        scars.setMatrixAt(scars.count,scarPose.matrix);scars.setColorAt(scars.count++,scarColor.setHex(a.color));
      }
    }
    const flatPose=new T.Matrix4();
    function damagePart(car,x,y,z,power){
      update.lastHit=vehicleDamage.hit(car,null,x,y,z,power);
      if(car.kind===PATROL)car.hp=car.damageParts.body;
      return car.damageParts.body<=0;
    }
    const pullingOver=new Set(),drivers=[];
    const driverModels=[];
    function incidentBlocked(a,b,heightA=1.2,heightB=1.25){
      const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
      for(let k=.65;k<d-.45;k+=1.4){
        const f=k/d,x=a.x+dx*f,z=a.z+dz*f,y=mix(a.y+heightA,b.y+heightB,f);
        if(city.obstacle(x,z,.08)>y||city.ground(x,z,y)>y+.08)return true;
      }
      return false;
    }
    update.incidentSignal=(source,target,range)=>{
      const dy=abs(source.y-target.y),distance=Math.hypot(source.x-target.x,source.z-target.z,dy*1.8);
      if(distance>=range||dy>18)return 0;
      const reach=incidentBlocked(source,target)?range*.46:range;
      return Math.max(0,1-distance/reach);
    };
    function alertDriver(car,at,source,time,strength,gunfire){
      if(car.kind===PATROL||car.jacking||car.driverLeft||car.alert?.until>time+.3&&car.alert.strength>=strength)return;
      const c=cos(at.yaw),s=sin(at.yaw),dx=source.x-at.x,dz=source.z-at.z;
      const ahead=dx*s-dz*c,across=dx*c+dz*s;
      if(!gunfire&&(ahead< -5||abs(across)>14))return;
      const stop=car.pullOver||strength>.61&&ahead> -1&&!gunfire;
      const away=stop?1:across<0?1:-1;
      const offset=away*(stop?2.1:.65+1.13*strength);
      const x=at.x+c*offset+s*2,z=at.z+s*offset-c*2;
      const clear=abs(city.ground(x,z,at.y)-at.y)<.65&&city.obstacle(x,z,1.08)<at.y+.32&&
        !nearby.some(other=>other.car!==car&&Math.hypot(other.x-x,other.z-z)<2.4&&abs(other.y-at.y)<1.5);
      car.alert={until:time+(stop?4.6:1.55+strength*.8),offset:clear?offset:0,
        speed:stop?0:Math.max(3,abs(car.speed)*(gunfire?.67:.46)),strength};
    }
    update.reactIncident=(source,time,kind,strength)=>{
      const gunfire=kind==='gunfire',range=gunfire?52:kind==='blast'?73:14+strength*35;
      for(const a of update.footTargets){
        const ped=a.ped;
        if(!ped||ped.impact||ped.gang||ped.driver)continue;
        const heard=update.incidentSignal(source,a,range);
        if(heard<.16)continue;
        const active=ped.panic;
        if(active&&active.until>time&&active.threat){
          active.until=Math.max(time+3.5,active.until);
          const moved=Math.hypot(source.x-active.fromX,source.z-active.fromZ)>6;
          const closer=Math.hypot(source.x-a.x,source.z-a.z)<Math.hypot(active.fromX-a.x,active.fromZ-a.z);
          if(!moved||!closer&&(!active.sheltered||incidentBlocked(source,a,1.15,.82)))continue;
        }
        const near=heard>.46||Math.hypot(source.x-a.x,source.z-a.z)<11;
        ped.panic={x:a.x,z:a.z,fromX:source.x,fromZ:source.z,threat:{x:source.x,y:source.y,z:source.z},
          start:time,until:time+4+3*heard,run:gunfire||near,flinch:true,coverAfter:time+.22};
      }
      for(const a of nearby){
        if(!a.car)continue;
        const heard=update.incidentSignal(source,a,gunfire?38:range);
        if(heard>.23)alertDriver(a.car,a,source,time,heard*strength,gunfire);
      }
    };
    function upsetDriver(car,damage){
      if(!update.driverReport||car.kind===PATROL||car.returnAt>update.towTime||car.driverLeft||car.pullOver)return;
      car.grievance=Math.min(1,(car.grievance||0)+damage);
      car.driverThreshold??=Math.random();
      // Use one threshold per driver so repeated scrapes build toward a reaction.
      if(car.driverThreshold>=.92*car.grievance**.8||pullingOver.size+drivers.length>=3)return;
      car.pullOver=update.towTime+8;
      pullingOver.add(car);
    }
    update.collisionDamage=hit=>{
      const target=hit.other,car=target?.car,strength=hit.strength;
      if(!car||strength<.018)return;
      const c=cos(target.yaw),s=sin(target.yaw),point=hit.targetPoint||hit;
      const dx=point.x-target.x,dz=point.z-target.z;
      const x=clamp(c*dx+s*dz,-.93,.93),z=clamp(c*dz-s*dx,-2.32,2.25);
      const ruined=damagePart(car,x,.64,z,Math.round(strength*115));
      if(ruined)car.disabled=true;
      if(z<-1.1&&strength>=.16)car.radiatorLeak=true;
      const now=Number.isFinite(update.towTime)?update.towTime:0;
      vehicleDamage.syncTime(now);
      if(abs(x)>.55&&z>1.0&&strength>=.32){
        if(car.fuelLeak)vehicleDamage.ignite(car,now,1.6);
        else car.fuelLeak=true;
      }
      const previous=car.damageParts.dent;
      if(previous&&Math.hypot(previous.x-x,previous.z-z)<.84)previous.strength=clamp(previous.strength+strength,0,1);
      else if(!previous||strength>previous.strength*.48)car.damageParts.dent={x,z,strength};
      const dents=car.damageParts.dents??=[];
      if(dents.length<48)dents.push([x,z,strength,hit.glassShock>0?hit.glassShock:0]);
      if(hit.glassShock>.4){
        const glass=vehicleDamage.hit(car,null,x,1.13,clamp(z,-1.29,1.29),hit.glassShock*42);
        if(glass==='Glass shattered')update.vehicleFX?.glass?.(hit.x,hit.y+.45,hit.z,0,0,.42);
      }
      upsetDriver(car,strength);
      if(car.pullOver)alertDriver(car,target,hit,update.towTime,1,false);
    };
    function driverStep(dt,time,player){
      if(!player)return;
      for(const car of pullingOver){
        const target=car.target;
        if(!target||target.frame!==frame||car.returnAt>time||car.pullOver<=time||
           Math.hypot(target.x-player.x,target.z-player.z)>38||!player.health||player.crashed){
          car.pullOver=false;pullingOver.delete(car);continue;
        }
        if(abs(car.speed)>.65||Math.hypot(car.body?.lateral||0,car.body?.spin||0)>1)continue;
        const {x,z,yaw}=target,y=target.y-.88,c=cos(yaw),s=sin(yaw);
        for(const side of [-1,1]){
          const ox=x+side*c*1.92,oz=z+side*s*1.92;
          const floor=update.driverFooting(ox,oz,y);
          if(floor===null||
             Math.hypot(ox-player.x,oz-player.z)<(player.mode===1?2.65:1)||
             nearby.some(a=>a.car!==car&&Math.hypot(a.x-ox,a.z-oz)<1.55))continue;
          const model=driverModels.pop()||createWalker(Math.floor(Math.random()*5),Math.floor(Math.random()*3));
          model.name='Confronting driver';scene.add(model);
          const line=Math.floor(Math.random()*2);
          drivers.push({car,model,x:ox,y:floor,z:oz,seatX:x+side*c*.54,seatZ:z+side*s*.54,
            yaw,side,line,start:time,warn:time+4.35,call:time+8.7,report:update.driverReport(target,true),
            ped:{driver:true,sz:1}});
          car.driverLeft=true;car.pullOver=false;car.speed=0;pullingOver.delete(car);
          break;
        }
      }
      for(let i=drivers.length-1;i>=0;i--){
        const d=drivers[i],{model,ped,x,y,z}=d,age=time-d.start;
        const distance=Math.hypot(player.x-x,player.y-y,player.z-z);
        if((!d.report&&distance>145)||age>42||ped.impact?.collected){
          model.removeFromParent();driverModels.push(model);drivers.splice(i,1);
          continue;
        }
        const step=T.MathUtils.smoothstep(age,.1,.72),hit=ped.impact;
        const bump=ped.bump;
        const stagger=bump?(bump.strong?.48:.23)*sin(PI*clamp((time-bump.start)/.4,0,1)):0;
        model.userData.update(time,dt,0,0,{stagger});
        if(hit){
          d.report=null;
          if(hit.vehicle){
            const pose=vehicleReaction(hit,time-hit.time);
            model.position.set(pose.x,pose.y,pose.z);
            model.rotation.set(pose.tilt,pose.yaw,0,'YXZ');
            if(pose.recovered){
              ped.impact=null;d.x=pose.x;d.y=pose.floor;d.z=pose.z;
            }
            continue;
          }
          const elapsed=time-hit.time,fall=hit.duration||.48;
          const flight=Math.min(elapsed,hit.up/6),slide=flight+(1-Math.exp(-4*(elapsed-flight)))/4;
          model.position.set(hit.x+hit.vx*slide,y+Math.max(0,hit.up*flight-6*flight*flight),hit.z+hit.vz*slide);
          model.rotation.set(-1.48*T.MathUtils.smoothstep(elapsed,0,fall),Math.atan2(hit.vx,hit.vz),0);
          if(!hit.down&&elapsed>1.5)ped.impact=null;
          continue;
        }
        model.position.set(d.seatX+(x-d.seatX)*step,y,d.seatZ+(z-d.seatZ)*step);
        model.rotation.set(0,step<1?-d.yaw:Math.atan2(x-player.x,z-player.z),0);
        if(step<1){model.userData.seatPose(1-step,d.side,sin(PI*step));continue}
        if(ped.woundedUntil>time)d.report=null;
        strikeWalker(ped,x,y,z,time);
        if(ped.impact){d.report=null;continue}
        update.footTargets.push(d);
        const withinEarshot=distance<28&&abs(y-player.y)<4;
        if(withinEarshot&&age<2&&!d.greeted){
          if(!d.greeting){
            d.greeting=true;
            update.driverNotice(d.line?'Driver: You just wrecked my car!':'Driver: Hey! Look what you did to my car!');
          }
          d.greeted=update.driverLine('driver',d.line,distance,d);
        }
        if(!d.report)continue;
        if(withinEarshot&&time>=d.warn&&time<=d.call-3.5){
          if(!d.warning){
            d.warning=true;
            update.driverNotice(d.line?"Driver: That's it. I'm calling the police!":"Driver: I'm calling the cops!");
          }
          if(!d.warned)d.warned=update.driverLine('driver',2+d.line,distance,d);
        }
        if(time>=d.call){d.report();d.report=null}
      }
    }
    const wrecks=wreckYard(scene,traffic);
    const medical=medicalResponse(scene,city,wrecks);update.medical=medical;
    const farP=group(),farT=group();
    box(farP,0xffffff,0,.55,0,1.84,.666,4.5);
    box(farP,0xffffff,0,1.416,.136,1.44,.077,1.96);
    loft(farT,0x233748,[[-1.39,.856,.873],[-.82,.735,1.421],[1.13,.735,1.421],[1.66,.856,.873]].map(([z,w,h])=>[[-.865,.837,z],[-w,h,z],[w,h,z],[.865,.837,z],[-.865,.837,z]]),true);
    box(farT,0x1b2024,0,.167,0,1.794,.285,3.57);
    const farPair=[vehicleBatch(bake(farP,true).children[0],1200),vehicleBatch(bake(farT,true).children[0],1200)];
    for(let i=0;i<24;i++){
      const o=instances(pedestrianModel(i>=12?i%6:i,i>=18?2:i>=12),96);o.name='Pedestrians';walkers.push(o);
    }
    const distantWalkers=Array.from({length:12},(_,i)=>{
      const o=instances(pedestrianModel(i,false,true),96);
      o.name='Distant pedestrians';
      return o;
    });
    const shadows=instances(shadow(group(),1,1),996);shadows.receiveShadow=false;
    const m=new T.Matrix4(),shadowMat=new T.Matrix4();
    const soles=instances(shadow(group(),1,1),walkers.length*96*2);
    soles.receiveShadow=false;soles.name='Pedestrian contact shadows';
    function plant(o,y,rate,contactShadows=true){
      const i=o.count,e=m.elements,attributes=o.geometry.attributes;
      attributes.strideRate.array[i]=rate;
      // The rendered Manhattan sidewalk lies 26 mm below the road plane.
      // Sample at each person, including crossings, without changing targets.
      if(realNY&&y===0&&city?.soleHeight)y=city.soleHeight(e[12],e[14]);
      e[13]=y;
      if(!contactShadows||attributes.flinch.array[i])return;
      for(const s of [-1,1]){
        const lift=Math.max(0,s*rate);
        if(lift>.72)continue;
        const z=-.044-.8*sin(s*attributes.swing.array[i]);
        const x=e[12]+e[0]*s*.095+e[8]*z,d=e[14]+e[2]*s*.095+e[10]*z;
        shadowMat.set(e[0]*.32,-e[8]*.48,0,x, 0,0,1,y+.012, e[2]*.32,-e[10]*.48,0,d, 0,0,0,1);
        soles.setMatrixAt(soles.count++,shadowMat);
      }
    }
    // Street traffic stops short of a tunnel mouth or open ramp, so it never
    // drives through the cars and walls down there.
    function clearOfTunnels(r){
      const horiz=abs(r.x2-r.x1)>abs(r.z2-r.z1),a=horiz?r.x1:r.z1,b=horiz?r.x2:r.z2,at=horiz?r.z1:r.x1;
      let spans=[[Math.min(a,b),Math.max(a,b)]];
      if(!realNY&&!r.bridge&&!r.isBridge)for(const t of hudsonTunnels){
        if(horiz?abs(at-t.z)>=16:at<=t.west-12||at>=t.east+12)continue;
        const lo=horiz?t.west-8:t.z-16,hi=horiz?t.east+8:t.z+16;
        spans=spans.flatMap(([s,e])=>e<=lo||s>=hi?[[s,e]]:[[s,Math.min(e,lo)],[Math.max(s,hi),e]].filter(([p,q])=>q>p));
      }
      // Nor through an overpass ramp where its deck is too low to drive under.
      if(!realNY&&!r.bridge&&!r.isBridge&&city.highway)spans=spans.flatMap(([s,e])=>{
        const open=[];let from=s;
        for(let u=s;u<=e;u+=4){
          const x=horiz?u:at,z=horiz?at:u,deck=city.highway(x,z);
          const rise=deck?deck.h-upland(x,z):0;
          if(rise>.35&&rise<2.8){if(u-6>from)open.push([from,u-6]);from=u+6}
        }
        if(e>from)open.push([from,e]);
        return open;
      });
      return spans.map(([start,end])=>({bridge:r.bridge,isBridge:r.isBridge,width:r.width,horiz,start,end,at}));
    }
    for(const r of roads.flatMap(clearOfTunnels)){
      if(r.bridge||r.isBridge)continue;
      const {horiz,start,end,at}=r,len=end-start;
      if(!Number.isFinite(len)||len<36)continue;
      const road={horiz,start,end,len,at,cross:[],lanes:[],people:[]};
      streets.push(road);
      for(const sign of [-1,1]){
        const count=realNY?0:Math.max(1,Math.floor(len/(68+random()*32)));
        const cars=[],phase=random();
        for(let j=0;j<count;j++){
          const f=random(),kind=f<.255?1:f<.535?2:0;
          const u=(j+phase+.34*(random()-.5)+count)%count*len/count;
          const speed=8.6+random()*4.5;
          cars.push({u,speed,max:speed,kind,col:kind===1?taxiYellow:palette[Math.floor(random()*palette.length)]});
        }
        if(!realNY)road.lanes.push({sign,line:at+sign*(horiz?3.8:-3.8),cars,stops:[]});
        const num=Math.max(1,Math.floor(len/(19+random()*12)));
        for(let j=0;j<num;j++){
          const dir=random()<.5?1:-1;
          road.people.push({u:(j+random())*len/num,line:at+sign*(realNY?r.width/2+1.5:12.3+random()*1.76),dir,
            speed:.88+random()*.79,sz:.90+random()*.18,phase:random()*TAU,kind:Math.floor(random()*6)});
        }
      }
    }
    for(const r of streets){
      if(!realNY)for(const other of streets)if(r.horiz!==other.horiz&&other.at>=r.start&&other.at<=r.end&&r.at>=other.start&&r.at<=other.end)r.cross.push(other.at);
      r.cross.sort((a,b)=>a-b);
      for(const lane of r.lanes)lane.stops=r.cross.map(v=>(lane.sign===1?v-r.start:r.end-v)-14).filter(v=>v>=0).sort((a,b)=>a-b);
    }
    // Use the same span subdivisions as the deck mesh, including its curved approaches.
    for(const {x1,x2,z,heightAt,kind} of bridges){
      if(kind==="gwb")continue;
      const len=x2-x1;if(!(len>40)||typeof heightAt!=='function')continue;
      const steps=Math.ceil(len/10),span=len/steps,deck=new Float32Array(steps+1);
      for(let i=0;i<=steps;i++)deck[i]=heightAt(x1+i*span);
      const surface=x=>{
        const t=clamp((x-x1)/span,0,steps),i=Math.min(steps-1,Math.floor(t));
        return deck[i]+(t-i)*(deck[i+1]-deck[i]);
      };
      const approach=rampPaths.find(path=>path.name==='Manhattan bridge approach'&&
        Math.abs(path.points.at(-1).x-x1)<.01&&Math.abs(path.points.at(-1).z-z)<.01)?.points;
      const start=approach?.[0].x??x1,routeLength=x2-start;
      const approachX=approach?.map(point=>point.x);
      const routeSurface=x=>{
        if(!approach||x>=x1)return surface(x);
        const i=clamp(lower(approachX,x),1,approach.length-1);
        const a=approach[i-1],b=approach[i];
        return mix(a.y,b.y,clamp((x-a.x)/(b.x-a.x),0,1));
      };
      const lanes=[];
      for(const sign of [-1,1])for(const offset of [2.45,7.35]){
        const cars=[],count=Math.max(1,Math.round(routeLength/(offset<5?218:171))),phase=random();
        for(let i=0;i<count;i++){
          const u=(i+phase+.3*(random()-.5)+count)%count*routeLength/count;
          const f=random(),kind=f<.24?1:f<.5?2:0,speed=(offset<5?18.5:14.2)+random()*2.1;
          cars.push({u,speed,max:speed,kind,col:kind===1?taxiYellow:palette[Math.floor(random()*palette.length)]});
        }
        lanes.push({sign,line:z+sign*offset,cars,stops:[]});
      }
      streets.push({horiz:true,start,end:x2,len:routeLength,at:z,cross:[],lanes,people:[],surface:routeSurface});
    }
    const fifth=city?.wetReflection?fifthAvenueCrowd(scene,city.start):null;
    function lower(a,n){let l=0,h=a.length;while(l<h){const i=(l+h)>>1;if(a[i]<n)l=i+1;else h=i;}return l;}
    function matrix(x,y,z,horiz,dir,sz){
      const c=horiz?0:-dir*sz,s=horiz?-dir*sz:0;
      m.set(c,0,s,x, 0,sz,0,y, -s,0,c,z, 0,0,0,1);
    }
    // Keep the exposed contacts stable between frames. Only nearby traffic needs
    // a rigid body. Distant vehicles stay on their inexpensive lane simulation.
    const contacts=[],nearby=[],bodyRange=78;
    const laneYaw=(r,sign)=>r.horiz?sign*PI/2:sign>0?PI:0;
    function velocity(b){
      const a=b.car.speed*b.lane.sign;
      b.hit.vx=b.road.horiz?a:b.lateral;
      b.hit.vz=b.road.horiz?b.lateral:a;
    }
    function push(b,dx,dz,exchange=false){
      if(!Number.isFinite(dx)||!Number.isFinite(dz))return;
      const energy=Math.hypot(dx,dz);
      if(energy<.00001)return;
      const across=b.road.horiz?dz:dx,forward=(b.road.horiz?dx:dz)*b.lane.sign;
      b.car.speed=clamp(b.car.speed+forward,-22,37);
      b.lateral=clamp(b.lateral+across,-21,21);
      // Deflect the nose on a side hit. A small off-centre component keeps a
      // straight bumper impact from looking like a car simply sliding on rails.
      if(energy>.22){
        const side=across*(b.road.horiz?1:-1)*b.lane.sign;
        const torque=side*.31+forward*(b.car.kind===1?-.087:.087);
        b.spin=clamp(b.spin+torque*(exchange?.43:1),-7.3,7.3);
        b.brake=Math.max(b.brake,clamp(.15+energy*.059,.16,1.32));
      }
      velocity(b);
    }
    function makeBody(car,road,lane){
      const b={car,road,lane,yaw:laneYaw(road,lane.sign),offset:0,lateral:0,angle:0,spin:0,brake:0,
        half:2.38,width:1.048,hit:{car,x:0,y:0,z:0,yaw:0,vx:0,vz:0,kick(dx,dz){push(b,dx,dz)}}};
      car.body=b;return b;
    }
    function align(b){
      const {road:r,lane,car,hit}=b;
      const along=lane.sign===1?r.start+car.u:r.end-car.u;
      hit.x=r.horiz?along:lane.line+b.offset;hit.z=r.horiz?lane.line+b.offset:along;
      hit.y=r.surface?r.surface(hit.x):upland(hit.x,hit.z);
      hit.yaw=b.yaw+b.angle;b.s=sin(hit.yaw);b.c=cos(hit.yaw);
      velocity(b);
    }
    function edges(b){
      // Project both rotated corners onto the cross-street axis.
      const margin=abs(cos(b.angle))*b.width+abs(sin(b.angle))*b.half;
      const border=9.96-margin,local=b.lane.line-b.road.at;
      const inside=clamp(b.offset,-border-local,border-local);
      if(abs(inside-b.offset)>.0001){
        b.offset=inside;b.lateral*=-.22;b.spin*=.68;
      }
    }
    function laneOffset(b){
      const {car,road,lane,yaw}=b,side=(road.horiz?1:-1)*lane.sign;
      const dodge=(car.alert?.offset||0)*(road.horiz?sin(yaw):cos(yaw));
      return car.towYield?.offset??car.bypass?.offset??(dodge+(car.drift||0)*side);
    }
    function settle(b,dt,travel){
      if(b.brake>0){
        b.car.speed*=Math.exp(-1.59*dt);b.lateral*=Math.exp(-1.92*dt);
        b.spin*=Math.exp(-2.72*dt);
      }else{
        const shift=trafficSteer(b.offset,laneOffset(b),dt,travel);
        b.lateral=dt>0?shift/dt:0;
        const side=(b.road.horiz?1:-1)*b.lane.sign;
        const steer=shift===0?0:Math.atan2(shift*side*Math.sign(travel),abs(travel));
        b.spin+=((steer+(b.car.swerve||0)-b.angle)*14.6-b.spin*6.7)*dt;
      }
      b.offset+=b.lateral*dt;
      b.angle+=b.spin*dt;
      if(abs(b.angle)>1.56){b.angle=clamp(b.angle,-1.56,1.56);b.spin*=-.15;}
      if(abs(b.angle)+abs(b.spin)+abs(b.offset)+abs(b.lateral)<.001)b.angle=b.spin=b.offset=b.lateral=0;
      edges(b);
    }
    function moveBody(b,dx,dz){
      const u=b.car.u+b.lane.sign*(b.road.horiz?dx:dz);
      b.car.u=clamp(u,0,b.road.len-.0001);
      b.offset+=b.road.horiz?dz:dx;edges(b);align(b);
    }
    function extent(b,x,z){return abs(x*b.s-z*b.c)*b.half+abs(x*b.c+z*b.s)*b.width;}
    // Oriented rectangle contact. The main vehicle solver handles moving-player
    // impacts. Here the stationary player only supplies an immovable boundary.
    function separate(a,b,fixed){
      const A=a.hit,B=b.hit,dx=A.x-B.x,dz=A.z-B.z;
      if(dx*dx+dz*dz>37||abs(A.y-B.y)>2.1)return;
      let depth=Infinity,nx=0,nz=0;
      for(let i=0;i<4;i++){
        const v=i<2?a:b,x=i%2?v.c:v.s,z=i%2?v.s:-v.c;
        const distance=dx*x+dz*z,overlap=extent(a,x,z)+extent(b,x,z)-abs(distance);
        if(overlap<=0)return;
        if(overlap<depth){
          const side=distance<0?-1:1;nx=x*side;nz=z*side;depth=overlap;
        }
      }
      if(!fixed&&a.road.horiz!==b.road.horiz){
        // Give one approach priority until the cars clear the intersection.
        const yielding=a.road.horiz?b:a;
        yielding.car.contactYield=Math.max(yielding.car.contactYield||0,.45);
      }
      const amount=(depth+.025)*(fixed?1:.5);
      moveBody(a,nx*amount,nz*amount);
      if(!fixed)moveBody(b,-nx*amount,-nz*amount);
      const closing=(B.vx-A.vx)*nx+(B.vz-A.vz)*nz;
      if(closing>0){
        const impulse=closing*(fixed?1:.55);
        if(fixed){
          // Do not give ambient traffic a spin when it queues behind a parked car.
          a.car.speed+=impulse*(a.road.horiz?nx:nz)*a.lane.sign;
          a.lateral+=impulse*(a.road.horiz?nz:nx);velocity(a);
        }else{
          push(a,nx*impulse,nz*impulse,true);push(b,-nx*impulse,-nz*impulse,true);
        }
      }
    }
    // Index only rendered cars, including traffic beyond the player's contact radius.
    const targets=new Map();
    const tile=(x,z)=>Math.floor(x/32)*2048+Math.floor(z/32);
    // Open routes wrap from their last point to their first. Keep a recycled
    // car out of rendering, collision and targeting until it is clear of us.
    let frame=0,forwardRange=0,hasCamera=false;
    const streetView=new T.Frustum(),viewProjection=new T.Matrix4(),actorBounds=new T.Sphere();
    function inCamera(x,y,z,radius){
      if(!hasCamera)return false;
      actorBounds.center.set(x,y,z);actorBounds.radius=radius;
      return streetView.intersectsSphere(actorBounds);
    }
    function visibleEndpoint(x,y,z,px,pz,reach){
      return (x-px)**2+(z-pz)**2<reach**2&&inCamera(x,y+.9,z,4);
    }
    function safeToShow(car,dx,dz,d2){
      if(d2>=forwardRange*forwardRange)return true;
      const last=car.target;
      if(last?.frame===frame-1&&(last.x-parked.hit.x-dx)**2+(last.z-parked.hit.z-dz)**2<12**2)return true;
      if(d2<60**2)return false;
      const ahead=dx*parked.s-dz*parked.c;
      return ahead<=0||abs(dx*parked.c+dz*parked.s)>10+ahead*.22;
    }
    update.takePatrol=target=>{
      const car=target.car;
      if(!car||car.kind!==PATROL||car.onPursuit||car.jacking||car.driverLeft||car.disabled||car.engineOut||
         car.damageParts?.flat||car.hp<=0||car.returnAt>update.towTime)return null;
      car.onPursuit=true;
      const index=nearby.findIndex(contact=>contact.car===car);
      if(index!==-1)nearby.splice(index,1);
      return car;
    };
    update.releasePatrol=(car,time)=>{
      car.onPursuit=false;
      if(!realNY)car.returnAt=Math.max(car.returnAt||0,time+18);
    };
    const burningTraffic=[];
    function track(car,x,y,z,yaw){
      if(vehicleDamage.heatParts(car,update.towTime,update.vehicleFX,x,y,z,yaw)){
        burningTraffic.push({car,x,y,z,yaw});
        return false;
      }
      const key=tile(x,z);
      if(!targets.has(key))targets.set(key,[]);
      const point=car.target??={car};
      point.frame=frame;point.x=x;point.y=y+.88;point.z=z;point.yaw=yaw;
      targets.get(key).push(point);
      if(car.kind===PATROL&&(x-parked.hit.x)**2+(z-parked.hit.z)**2<300**2)update.patrols.push(point);
      return true;
    }
    function drawCar(r,lane,car,x,z,d2,angle=0){
      const [paint,trim]=pairFor(car,d2);if(paint.count>=paint.instanceMatrix.count)return;
      const yaw=laneYaw(r,lane.sign)+angle,co=cos(yaw),si=sin(yaw);
      // Tilt both the forward and lateral axes to match the hillside.
      const y=r.surface?r.surface(x):upland(x,z);
      if(!track(car,x,y,z,yaw))return;
      const gx=r.surface?(r.surface(x+1.42)-r.surface(x-1.42))/2.84:0;
      const gz=r.surface?0:(upland(x,z+1.42)-upland(x,z-1.42))/2.84;
      const cross=gx*co+gz*si,along=-gx*si+gz*co;
      const normal=1/Math.hypot(1,gx,gz);
      m.set(co,-gx*normal,-si,x, cross,normal,along,y+.018, si,-gz*normal,co,z, 0,0,0,1);
      if(d2<(r.surface?420:300)**2&&shadows.count<996){
        shadowMat.set(co*2.94,si*6.1,-gx*normal,x,cross*2.94,-along*6.1,normal,y+.042,
          si*2.94,-co*6.1,-gz*normal,z,0,0,0,1);
        shadows.setMatrixAt(shadows.count++,shadowMat);
      }
      marks(car,m);placeTraffic(paint,trim,car,m);
    }
    const rampTraffic=(realNY?rampPaths:highwayTrafficRoutes(rampPaths,bridges)).map((path,index)=>{
      const length=path.getLength(),entry=path.getPointAt(0),end=path.getPointAt(1),count=Math.max(2,Math.round(length/(path.tunnel?43:92)));
      const cars=Array.from({length:count},(_,i)=>({
        u:(i+(.25+index*.45)%1)*length/count,speed:13,kind:i%3,
        col:i%3===1?taxiYellow:palette[(i*7+index)%palette.length]
      }));
      const bounds=path.corridor?new T.Box3().setFromPoints(path.points).expandByScalar(1105):null;
      return {path,length,cars,bounds,entry,end,open:entry.distanceToSquared(end)>16};
    });
    // Assign once, independently of player position or wanted level. Patrols
    // keep their lane, speed, spacing and visibility rules for the whole route.
    const patrolWhite=new T.Color(0xf2f3f4);
    let fleetIndex=0;
    function markPatrols(cars){
      for(const car of cars)if(++fleetIndex%25===0){
        car.kind=PATROL;car.col=patrolWhite;car.hp=car.maxHP=100;
      }
    }
    for(const street of streets)for(const lane of street.lanes)markPatrols(lane.cars);
    for(const route of rampTraffic)markPatrols(route.cars);
    const rampPose=new T.Object3D(),direction=new T.Vector3();
    const localTraffic=realNY?manhattanTraffic(city.streets,seeded(4242),preferredKind=>{
      const kind=preferredKind??Math.floor(random()*3),car={kind,col:kind===1?taxiYellow:palette[Math.floor(random()*palette.length)]};
      markPatrols([car]);return car;
    }):null;
    const fifthTraffic=city?.real&&city.start?fifthAvenueTraffic(scene,city.start):null;
    function drawLocal(car,d2){
      const {x,z}=car,yaw=car.yaw+(car.swerve||0);
      const [paint,trim]=pairFor(car,d2);
      if(paint.count>=paint.instanceMatrix.count)return;
      if(!track(car,x,.02,z,yaw))return;
      rampPose.position.set(x,.04,z);rampPose.rotation.set(0,-yaw,0);rampPose.updateMatrix();
      if(!fifthTraffic?.place(car,x,z,yaw,d2)){
        marks(car,rampPose.matrix);placeTraffic(paint,trim,car,rampPose.matrix);
      }
      if(d2<2500)nearby.push({car,police:car.kind===PATROL,x,y:.02,z,yaw,vx:car.vx,vz:car.vz,
       kick(dx,dz){car.speed=clamp(car.speed+dx*sin(yaw)-dz*cos(yaw),0,20)}});
    }
    function driveRamps(dt,px,py,pz,time,wet,chaseZones=[]){
      for(const {path,length,cars,bounds,entry,end,open} of rampTraffic){
        // Distant traffic keeps its spacing and speed without sampling the 3D track.
        const far=bounds&&(px<bounds.min.x||px>bounds.max.x||pz<bounds.min.z||pz>bounds.max.z);
        for(const car of cars)if(car.routeFinished)
          restartTrafficRoute(car,cars,time,!visibleEndpoint(entry.x,entry.y,entry.z,px,pz,1100),13);
        for(const {car,ahead:gap} of trafficHeadways(cars,time,length,!open)){
          if(car.jacking)continue;
          const t=car.u/length,point=far?null:path.getPointAt(t),forward=far?null:path.getTangentAt(t);

          const dx=far?Infinity:px-point.x,dz=far?0:pz-point.z,d2=dx*dx+dz*dz;
          const ahead=far?0:dx*forward.x+dz*forward.z;
          let clear=Math.max(0,gap-6),chaseInside=false;
          car.chaseHold=false;
          if(point){
            if(ahead>=0&&ahead<22&&abs(py-point.y)<3&&abs(dx*forward.z-dz*forward.x)<2.3)
              clear=Math.min(clear,Math.max(0,ahead-6));
            for(const hazard of hazards){
              const hx=hazard.x-point.x,hz=hazard.z-point.z,distance=hx*forward.x+hz*forward.z;
              const bounds=policeBoxClearance(hazard,forward.x,forward.z,hazard.clearance,hazard.lat??2.65);
              if(distance>=0&&distance<22&&abs(hazard.y-point.y)<3&&abs(hx*forward.z-hz*forward.x)<bounds.lat)
                clear=Math.min(clear,Math.max(0,distance-bounds.along));
            }
            if(chaseZones.length){
              const chase=approachingPoliceChase(point.x,point.z,point.y,forward.x,forward.z,chaseZones,18);
              chaseInside=chase.inside;
              car.chaseHold=chase.hold>=-2&&chase.hold<=2;
              if(chase.hold>=-2&&chase.hold<18)clear=Math.min(clear,Math.max(0,chase.hold));
            }
          }
          const flat=car.damageParts?.flat;
          if(flat){
            vehicleDamage.step(car,dt,car.speed,wet);
            if(point){
              point.x-=forward.z*car.drift;point.z+=forward.x*car.drift;
              forward.applyAxisAngle(axis,-car.swerve);
            }
          }
          if(car.alert?.until<=time)car.alert=null;
          const target=car.disabled||car.driverLeft||car.pullOver||flat?0:Math.min(chaseInside?6:Infinity,car.alert?.speed??Infinity,path.corridor?22:13,Math.sqrt(10*clear));
          car.speed+=clamp(target-car.speed,-(flat?car.damageParts.drag:10)*dt,3*dt);
          const nextU=car.u+Math.min(car.speed*dt,clear);
          if(open)finishTrafficRoute(car,nextU,length,time,
            (nextU>=length||car.endWait!==undefined)&&visibleEndpoint(end.x,end.y,end.z,px,pz,1100));
          else car.u=nextU%length;
          if(car.routeFinished){
            restartTrafficRoute(car,cars,time,!visibleEndpoint(entry.x,entry.y,entry.z,px,pz,1100),13);
            continue;
          }
          if(d2>1100**2||!hasCamera&&!safeToShow(car,-dx,-dz,d2))continue;
          const [paint,trim]=pairFor(car,d2);
          if(paint.count>=paint.instanceMatrix.count)continue;
          if(!track(car,point.x,point.y,point.z,Math.atan2(forward.x,-forward.z)))continue;
          rampPose.position.copy(point);
          rampPose.position.y+=.04;
          rampPose.lookAt(direction.copy(point).sub(forward));
          rampPose.updateMatrix();
          marks(car,rampPose.matrix);placeTraffic(paint,trim,car,rampPose.matrix);
          if(d2<2500)nearby.push({car,police:car.kind===PATROL,x:point.x,y:point.y,z:point.z,
            yaw:Math.atan2(forward.x,-forward.z),vx:forward.x*car.speed,vz:forward.z*car.speed,
            kick(dx,dz){car.speed=clamp(car.speed+dx*forward.x+dz*forward.z,0,20)}
          });
        }
      }
    }
    // Stagger brief visits at active storefronts. A visitor walks the final
    // stretch from the sidewalk to the threshold, spends time inside and returns.
    // Manhattan pedestrians follow time-based paths, so distant roads need no ticks.
    const walkCells=new Map();
    if(realNY)for(const r of streets){
      const across=Math.floor(r.at/160);
      for(let n=Math.floor(r.start/160);n<=Math.floor(r.end/160);n++){
        const id=r.horiz?n*1024+across:across*1024+n;
        if(!walkCells.has(id))walkCells.set(id,[]);
        walkCells.get(id).push(r);
      }
    }
    let cell,walkSet=new Set();
    function visibleWalks(x,z){
      const id=Math.floor(x/160)*1024+Math.floor(z/160);
      if(cell!==id){
        cell=id;walkSet.clear();
        for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
          const batch=walkCells.get(id+j*1024+k);
          if(batch)for(const r of batch)walkSet.add(r);
        }
      }
      return walkSet;
    }
    function reactionPose(hit,age){
      const u=clamp(age/hit.duration,0,1);
      return (hit.low?1:.73)*sin(PI*u)**2+.06*u;
    }
    function walkClear(x,z,height){
      const y=city.ground(x,z,height);
      return y>=0&&abs(y-height)<.6&&city.obstacle(x,z,.35)<=y+.25;
    }
    const walkerCars=new Map();
    function addWalkerCar(car,y=car?.y,half=2.4,width=1.05,yaw=car?.yaw??0){
      if(!car)return;
      const {x,z}=car,key=tile(x,z);
      if(!walkerCars.has(key))walkerCars.set(key,[]);
      walkerCars.get(key).push({x,y:y??0,z,c:cos(yaw),s:sin(yaw),half,width});
    }
    function walkerCarAt(x,y,z){
      for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
        const batch=walkerCars.get(tile(x,z)+dx*2048+dz);
        if(!batch)continue;
        for(const car of batch){
          if(abs(y-car.y)>1.45)continue;
          const rx=x-car.x,rz=z-car.z;
          if(abs(rx*car.c+rz*car.s)<car.width+.34&&abs(rx*car.s-rz*car.c)<car.half+.34)return car;
        }
      }
      return null;
    }
    function previousFooting(p){
      const last=p.vehicleFooting,elapsed=update.towTime-last?.time;
      return last?.frame===frame-1&&elapsed>=0&&elapsed<=.11?last:null;
    }
    let previousDriver,driverContact;
    const carriedWalkers=new Set();
    function strikeWalker(ped,x,y,z,time){
      if(!driverContact||ped.impact)return;
      const {player,start,end,vx,vz}=driverContact;
      const last=previousFooting(ped);
      x=last?.x??x;z=last?.z??z;
      if(abs(y-end.y)>1.25)return;
      const {c,s,width,half}=parked;
      const dx=x-start.x,dz=z-start.z,travelX=end.x-start.x,travelZ=end.z-start.z;
      if(abs(dx)>half+abs(travelX)+.7||abs(dz)>half+abs(travelZ)+.7)return;
      const side=dx*c+dz*s,front=dx*s-dz*c;
      const sideTravel=travelX*c+travelZ*s,frontTravel=travelX*s-travelZ*c;
      const bounds=(offset,travel,extent)=>{
        if(abs(travel)<1e-6)return abs(offset)<=extent?[-Infinity,Infinity]:[Infinity,-Infinity];
        const a=(offset-extent)/travel,b=(offset+extent)/travel;
        return [Math.min(a,b),Math.max(a,b)];
      };
      const [sideIn,sideOut]=bounds(side,sideTravel,width+.28);
      const [frontIn,frontOut]=bounds(front,frontTravel,half+.28);
      const entry=Math.max(sideIn,frontIn);
      if(entry>Math.min(1,sideOut,frontOut)||Math.min(sideOut,frontOut)<0)return;
      const sideHit=entry>=0?sideIn>frontIn:width+.28-abs(side)<half+.28-abs(front);
      const sign=Math.sign(sideHit?side:front);
      const nx=sign*(sideHit?c:s),nz=sign*(sideHit?s:-c);
      const strength=vx*nx+vz*nz;
      if(strength<1.3)return;
      const fall=strength>=5;
      const shove=fall?Math.min(10,1+strength*.3):.6+strength*.18;
      const contactSide=side-sideTravel*clamp(entry,0,1);
      ped.panic=null;
      const hit=ped.impact={vehicle:true,time,x,y,z,vx:nx*shove,vz:nz*shove,
        up:fall?Math.min(5.1,(strength-5)*.27):0,fall,down:strength>=12,fatal:strength>=21};
      // A square hit at the front can scoop the walker onto the bonnet. Corner
      // and side hits leave them free to tumble in the direction of contact.
      if(end.bonnet&&!sideHit&&sign>0&&strength>=12&&abs(contactSide)<width*.78){
        hit.carry={start:time,duration:clamp(1.05+(strength-12)*.034,1.05,1.7),
          side:contactSide,edge:Math.sign(contactSide)||1,floor:y,lift:0,tilt:0};
        carriedWalkers.add(ped);
        carryWalker(ped,end,time);
      }else{
        if(!sideHit&&strength>=8){
          const sideShove=(Math.sign(contactSide)||1)*Math.min(6,strength*.36);
          hit.vx+=c*sideShove;hit.vz+=s*sideShove;
        }
        if(hit.down)medical.report(ped);
      }
      update.onPedestrianHit?.(hit.fatal,{x,y,z,strength});
      const drag=Math.min(.1,.035+strength*.003);
      player.vx*=1-drag;player.vz*=1-drag;
    }
    function carryWalker(ped,driver,time){
      const hit=ped.impact,carry=hit.carry;
      if(!driver||time-carry.start>=carry.duration||driver.vx*parked.s-driver.vz*parked.c<4){
        const {edge,lift,tilt,yaw}=carry;
        const forward=driver?clamp(driver.vx*parked.s-driver.vz*parked.c,0,18)*.55:0;
        hit.vx=-sin(yaw)*forward+cos(yaw)*edge*4.6;
        hit.vz=-cos(yaw)*forward-sin(yaw)*edge*4.6;
        hit.time=time;hit.startLift=lift;hit.startTilt=tilt;hit.yaw=yaw;
        hit.up=driver?1.15:0;
        hit.flight=(hit.up+Math.sqrt(hit.up**2+24*lift))/12;
        hit.carry=null;carriedWalkers.delete(ped);
        medical.report(ped);
        return;
      }
      const age=time-carry.start;
      const roll=T.MathUtils.smoothstep(age,.2,carry.duration-.04);
      const side=mix(carry.side,carry.edge*(parked.width+.85),roll);
      const front=parked.half+.24;
      hit.x=driver.x+side*parked.c+front*parked.s;
      hit.z=driver.z+side*parked.s-front*parked.c;
      hit.y=city.ground(hit.x,hit.z,driver.y+.5);
      const scoop=T.MathUtils.smoothstep(age,0,.22);
      carry.lift=Math.max(0,mix(carry.floor,driver.y+.6,scoop)-hit.y);
      carry.tilt=1.34*scoop;
      carry.yaw=Math.atan2(-parked.s,parked.c);
    }
    function vehicleReaction(hit,age){
      if(hit.carry){
        const {lift,tilt,yaw}=hit.carry;
        return {x:hit.x,z:hit.z,floor:hit.y,y:hit.y+lift+.18*sin(tilt),tilt,yaw};
      }
      const flight=Math.min(age,hit.flight??hit.up/6);
      const drift=flight+(1-Math.exp(-5*(age-flight)))/5;
      const recover=hit.down?0:T.MathUtils.smoothstep(age,hit.fall?.9:.2,hit.fall?2.05:.78);
      const tilt=mix(hit.startTilt??0,hit.fall?1.5:.42,T.MathUtils.smoothstep(age,0,hit.fall?.33:.15))*(1-recover);
      const x=hit.x+hit.vx*drift,z=hit.z+hit.vz*drift,floor=city.ground(x,z,hit.y+.5);
      const lift=Math.max(0,(hit.startLift??0)+hit.up*flight-6*flight*flight);
      return {x,z,floor,y:floor+lift+.18*sin(tilt),tilt,
        yaw:hit.yaw??Math.atan2(hit.vx,hit.vz),recovered:recover===1};
    }
    function placeWalker(p,x,y,z,dt){
      const previous=previousFooting(p);
      let X=previous?.x??x,Z=previous?.z??z;
      const car=walkerCarAt(X,y,Z);
      if(car){
        // A moving car can occupy the last safe point. Step out through the nearest clear edge.
        const dx=X-car.x,dz=Z-car.z,side=dx*car.c+dz*car.s,front=dx*car.s-dz*car.c;
        const w=car.width+.36,h=car.half+.36;
        const edges=[[w-side,car.c,car.s],[w+side,-car.c,-car.s],
          [h-front,car.s,-car.c],[h+front,-car.s,car.c]];
        edges.sort((a,b)=>a[0]-b[0]);
        for(const [distance,nx,nz] of edges){
          const nxPos=X+distance*nx,nzPos=Z+distance*nz;
          if(walkerCarAt(nxPos,y,nzPos)||!walkClear(nxPos,nzPos,y))continue;
          X=nxPos;Z=nzPos;break;
        }
      }
      const dx=x-X,dz=z-Z,distance=Math.hypot(dx,dz);
      const travel=Math.min(distance,6*dt),steps=Math.ceil(travel/.16);
      for(let i=0;i<steps;i++){
        const nextX=X+dx/distance*travel/steps,nextZ=Z+dz/distance*travel/steps;
        if(walkerCarAt(nextX,y,nextZ))break;
        X=nextX;Z=nextZ;
      }
      return p.vehicleFooting={x:X,z:Z,frame,time:update.towTime,held:Math.hypot(x-X,z-Z)>.06};
    }
    let approach,trafficShout;
    function dodgeTraffic(ped,x,y,z,fx,fz,time){
      if(!approach||ped.impact||ped.panic?.until>=time)return;
      const {car,dx,dz,speed}=approach;
      if(abs(y-car.y)>1.5)return;
      const toX=x-car.x,toZ=z-car.z;
      const ahead=toX*dx+toZ*dz,side=toX*dz-toZ*dx;
      if(ahead<.5||ahead>Math.min(48,2.4+speed*1.35)||abs(side)>approach.width+.7)return;
      // Give walkers peripheral vision, with a close-range reaction to engine noise.
      if(ahead>12&&fx*toX+fz*toZ>ahead*.55)return;
      const point={x,y,z};
      if(incidentBlocked(point,car,1.55,.85))return;
      const height=city.ground(x,z,y),preferred=side<0?-1:1;
      function room(sign){
        for(let d=.5;d<=3.5;d+=.5)if(!walkClear(x+dz*sign*d,z-dx*sign*d,height))return d-.5;
        return 3.5;
      }
      const space=room(preferred);
      const sign=space>=2.5||space>=room(-preferred)?preferred:-preferred;
      ped.panic={x,z,start:time,until:time+1.55,run:true,
        fx:dz*sign,fz:-dx*sign,traffic:true};
      if(!trafficShout||ahead<trafficShout.ahead)trafficShout={...point,ahead,ped};
    }
    function nearbyCover(a,dx,dz,height){
      let best=null,score=Infinity;
      for(const angle of [0,.55,-.55,1,-1,1.47,-1.47]){
        const fx=dx*cos(angle)-dz*sin(angle),fz=dz*cos(angle)+dx*sin(angle);
        for(let d=1.4;d<15;d+=1.4){
          const x=a.x+d*fx,z=a.z+d*fz;
          if(!walkClear(x,z,height))break;
          if(d<4||d>=score)continue;
          const y=city.ground(x,z,height);
          if(incidentBlocked(a.threat,{x,y,z},1.15,.82)){best={x,z};score=d}
        }
      }
      return best;
    }
    update.bumpWalker=(a,player,pace)=>{
      const {ped,x,y,z}=a,time=update.towTime;
      if(ped.impact||ped.panic?.until>=time||ped.bump?.until>=time)return;
      const strong=pace>=4.4;
      ped.bump={start:time,until:time+1.3,strong};
      if(ped.driver||ped.guard||ped.gang)return;
      update.onWalkerBump?.(strong,ped,a);
      const away=Math.atan2(z-player.z,x-player.x);
      let fx=0,fz=0;
      for(const angle of [0,.85,-.85,1.5,-1.5]){
        const dx=cos(away+angle),dz=sin(away+angle);
        if(!walkClear(x+.65*dx,z+.65*dz,y))continue;
        fx=dx;fz=dz;break;
      }
      ped.panic={x,z,start:time,until:time+1.15,flinch:true,bump:true,strong,fx,fz};
    };
    function reaction(p,time,dt){
      const a=p.panic;
      if(!a||p.impact)return null;
      const age=time-a.start;
      if(time>a.until){p.panic=null;return null}
      if(a.bump){
        const height=city.ground(a.x,a.z);
        const step=(a.strong?2.75:1.65)*Math.min(dt,Math.max(0,.37-age+dt));
        const x=a.x+a.fx*step,z=a.z+a.fz*step;
        a.walkAway=step>0&&!!(a.fx||a.fz)&&walkClear(x,z,height)&&!walkerCarAt(x,height,z);
        if(a.walkAway){a.x=x;a.z=z}
        return a;
      }
      if(a.traffic){
        const height=city.ground(a.x,a.z);
        const step=5.6*Math.min(dt,Math.max(0,.74-age+dt));
        const x=a.x+a.fx*step,z=a.z+a.fz*step;
        a.run=step>0&&walkClear(x,z,height)&&!walkerCarAt(x,height,z);
        if(a.run){a.x=x;a.z=z}
        return a;
      }
      if((a.run||a.walkAway)&&age>.19){
        const height=city.ground(a.x,a.z);
        let dx=a.x-a.fromX,dz=a.z-a.fromZ,d=Math.hypot(dx,dz);
        if(d<.01){dx=1;d=1}
        dx/=d;dz/=d;
        if(a.threat&&!a.cover&&time>=a.coverAfter){
          a.cover=nearbyCover(a,dx,dz,height);
          a.coverAfter=time+.78;
        }
        const stride=a.walkAway&&!a.run?1.55:a.limp?2.4+.7*sin(age*9):4.95;
        const step=Math.min(1,(age-.19)*4)*dt*stride;
        if(a.cover){
          const x=a.cover.x-a.x,z=a.cover.z-a.z,len=Math.hypot(x,z);
          if(len<Math.max(.28,step)){
            a.run=false;a.sheltered=true;a.until=Math.max(a.until,time+2);
            a.fx=-dx;a.fz=-dz;
            return a;
          }
          dx=x/len;dz=z/len;
        }
        for(const angle of [0,.85,-.85,1.4,-1.4]){
          const fx=dx*cos(angle)-dz*sin(angle),fz=dz*cos(angle)+dx*sin(angle);
          const x=a.x+step*fx,z=a.z+step*fz;
          if(!walkClear(x,z,height)||walkerCarAt(x,height,z))continue;
          if(a.cover&&angle!==0)a.cover=null;
          a.x=x;a.z=z;a.fx=fx;a.fz=fz;return a;
        }
        a.cover=null;
      }
      return a;
    }
    function panicSwing(panic,time){
      if(panic.strike)return .95*sin(PI*clamp((time-panic.start)/.36,0,1));
      return panic.run?.76*sin(time*13):panic.walkAway?.34*sin(time*8):0;
    }
    function panicPose(panic,time){
      return panic.sheltered?.52:panic.flinch?(panic.bump&&!panic.strong?.38:.76)*sin(PI*clamp((time-panic.start)/.42,0,1)):0;
    }
    const bodyCenter=new T.Vector3();
    function lootTarget(hit,time,floor){
      if(!hit?.fatal||hit.carry||hit.looted||hit.collected||time-hit.time<Math.max(.75,hit.flight??hit.up/6))return;
      bodyCenter.set(0,.95,0).applyMatrix4(m);
      update.lootTargets.push({hit,x:bodyCenter.x,z:bodyCenter.z,y:floor});
    }
    const visitors=new Map();
    function shopVisitors(time,px,pz,dt){
      if(!city?.venues)return;
      for(const site of city.venues){
        if((site.x-px)**2+(site.z-pz)**2>98**2)continue;
        let visit=visitors.get(site);
        if(!visit){
          visit=Array.from({length:['Restaurant','Café','Hotel','Grocery'].includes(site.kind)?5:2},
           (_,i)=>({kind:i%6,phase:i*7+abs(site.x)%23,sz:.93+.04*(i%4)}));
          visitors.set(site,visit);
        }
        for(const guest of visit){
          const age=(time+guest.phase)%36;
          const last=previousFooting(guest);
          if(last)strikeWalker(guest,last.x,site.y,last.z,time);
          const hit=guest.impact;
          if(hit?.collected)continue;
          if(hit){
            const elapsed=time-hit.time,o=walkers[guest.kind];
            if(hit.vehicle){
              const pose=vehicleReaction(hit,elapsed);
              if(pose.recovered){
                guest.impact=null;
                guest.vehicleFooting={x:pose.x,z:pose.z,time,frame,held:true};
              }
              if(o.count>=96)continue;
              m.makeRotationY(pose.yaw).scale(walkSize.setScalar(guest.sz))
                .setPosition(pose.x,pose.y+.02,pose.z);
              m.multiply(fallRotation.makeRotationX(pose.tilt));
              lootTarget(hit,time,pose.floor);
              o.geometry.attributes.swing.array[o.count]=0;o.setMatrixAt(o.count++,m);
              continue;
            }
            if(!hit.down&&elapsed>2.05){guest.impact=null;continue}
            if(o.count>=96)continue;
            const tilt=(hit.shot?T.MathUtils.smoothstep(elapsed,.06,hit.duration):Math.min(1,elapsed*5))*1.52*(hit.down?1:1-T.MathUtils.smoothstep(elapsed,.9,2.05));
            matrix(hit.x,site.y+.02+.18*Math.sin(tilt),hit.z,!!site.u,site.u||site.v,guest.sz);
            if(hit.shot){
              const f=Math.min(elapsed,hit.up/6),drift=f+(1-Math.exp(-4*(elapsed-f)))/4;
              m.makeRotationY(Math.atan2(hit.vx,hit.vz)).scale(walkSize.setScalar(guest.sz)).setPosition(hit.x+hit.vx*drift,site.y+.02+.18*sin(tilt),hit.z+hit.vz*drift);
              o.geometry.attributes.flinch.array[o.count]=reactionPose(hit,elapsed);
            }
            m.multiply(fallRotation.makeRotationX(tilt));
            lootTarget(hit,time,site.y);
            o.geometry.attributes.swing.array[o.count]=0;o.setMatrixAt(o.count++,m);
            continue;
          }
          const along=clamp(Math.min((age-8)/6,(36-age)/6),0,1);
          // Visitors linger beside the entrance, leaving the doorway clear.
          const spread=sin(guest.phase*13);
          const lateral=(spread<0?-1:1)*(1.85+abs(spread)*1.55*along);
          const x=site.x+site.u*(along*2.75-1.6)+site.v*lateral;
          const z=site.z+site.v*(along*2.75-1.6)-site.u*lateral;
          const dir=age>30?-1:1;
          if(age>=8)dodgeTraffic(guest,x,site.y,z,dir*site.u,dir*site.v,time);
          const panic=reaction(guest,time,dt);
          if(panic){
            const o=walkers[guest.kind];if(o.count>=96)continue;
            const fx=panic.fx??site.u,fz=panic.fz??site.v;
            const returnToPath=panic.bump?T.MathUtils.smoothstep(time-panic.start,.66,1.15):0;
            const {x:gx,z:gz,held}=placeWalker(guest,mix(panic.x,x,returnToPath),site.y,mix(panic.z,z,returnToPath),dt);
            if(held&&returnToPath===0){panic.x=gx;panic.z=gz}
            m.makeRotationY(Math.atan2(-fx,-fz)).scale(walkSize.setScalar(guest.sz)).setPosition(gx,site.y+.02,gz);
            o.geometry.attributes.flinch.array[o.count]=panicPose(panic,time);
            o.geometry.attributes.swing.array[o.count]=held?0:panicSwing(panic,time);
            plant(o,site.y,held?0:panic.run?cos(time*13):panic.walkAway?cos(time*8):0);o.setMatrixAt(o.count++,m);
            update.footTargets.push({x:gx,z:gz,y:site.y,fx,fz,ped:guest,speed:held?0:panic.run?3.6:panic.walkAway?1.55:0});continue;
          }
          if(age<8)continue;
          const o=walkers[guest.kind];if(o.count>=96)continue;
          const {x:gx,z:gz,held}=placeWalker(guest,x,site.y,z,dt);
          const step=held||along===1?0:sin(age*6);
          matrix(gx,site.y+.02,gz,!!site.u,dir*(site.u||site.v),guest.sz);
          o.geometry.attributes.swing.array[o.count]=step*.38;
          plant(o,site.y,held||along===1?0:cos(age*6));
          o.setMatrixAt(o.count++,m);
          update.footTargets.push({x:gx,y:site.y,z:gz,ped:guest,fx:dir*site.u,fz:dir*site.v,speed:held||along===1?0:.6});
        }
      }
    }
    const hazards=[],laneBlocks=[];
    function roadHazard(h,clearance,lat=2.7,yaw){
      if(h)hazards.push({x:h.x,z:h.z,y:h.y??0,clearance,lat,yaw});
    }
    const fallRotation=new T.Matrix4(),walkSize=new T.Vector3();
    const parked={hit:{x:0,y:0,z:0,vx:0,vz:0},s:0,c:1,half:2.4,width:1.05};
    function update(dt,time,px,pz,player,camera){
      hasCamera=!!camera;
      if(camera){
        camera.updateMatrixWorld();
        streetView.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      }
      crowdClock.value=time;
      dt=clamp(dt,0,.1);
      for(const batch of batches){
        batch.count=0;
        batch.geometry.attributes.flinch?.array.fill(0);
        batch.geometry.attributes.strideRate?.array.fill(0);
      }
      update.towTime=time;
      update.lootTargets.length=update.patrols.length=update.footTargets.length=update.footAudio.length=nearby.length=contacts.length=0;
      fifth?.begin(px,pz,dt,update.quality);
      fifthTraffic?.begin(px,pz,player?.weather,player?.cityNight??0);
      if(player)fifthTraffic?.player(player);
      const py=player?.y??0,hasPlayer=!!player;
      parked.s=sin(player?.yaw||0);parked.c=cos(player?.yaw||0);
      parked.half=player?.mode===0?.43:player?.mode===2?3.15:2.4;
      parked.width=player?.mode===0?.43:player?.mode===2?1.65:1.05;
      const speed=player?.mode===1&&player.grounded&&!player.crashed&&!player.ride?Math.hypot(player.vx,player.vz):0;
      approach=speed>=8?{car:player,dx:player.vx/speed,dz:player.vz/speed,speed,width:parked.width}:null;
      trafficShout=null;
      let driver=null;
      if(player?.mode===1&&!player.towing&&!player.crashed&&!player.ride){
        const car=garageCars[player.carStyle||0];
        driver={x:px,y:py,z:pz,time,vx:player.vx,vz:player.vz,
          bonnet:player.grounded&&!player.workRig&&!car?.bike&&!car?.monster};
      }
      const driverSpeed=driver?Math.hypot(driver.vx,driver.vz):0;
      const recent=previousDriver&&time>=previousDriver.time&&time-previousDriver.time<=.11;
      const continuous=driver&&recent&&Math.hypot(px-previousDriver.x,py-previousDriver.y,pz-previousDriver.z)
        <=Math.max(driverSpeed,Math.hypot(previousDriver.vx,previousDriver.vz))*.11+.5;
      driverContact=null;
      if(driverSpeed>1.3){
        const start=continuous?previousDriver:{x:px-player.vx*dt,z:pz-player.vz*dt};
        driverContact={player,start,end:driver,vx:player.vx,vz:player.vz};
      }
      for(const ped of carriedWalkers)carryWalker(ped,continuous&&driver.bonnet?driver:null,time);
      previousDriver=driver;
      parked.hit.x=px;parked.hit.y=py;parked.hit.z=pz;
      const atRest=hasPlayer&&(player.mode===0||player.crashed||abs(player.speed||0)<.28);
      frame++;
      forwardRange=player?.mode===1?Math.max(160,abs(player.speed||0)*3):75;
      wrecks.update(time,px,pz,nearby);
      if(player)player.wrecks=wrecks.active;
      if(player)medical.update(dt,time,player,update.vehicleFX);
      targets.clear();if(localTraffic)localTraffic(dt,px,py,pz,time,player,drawLocal,inCamera);
      const policeList=policeUnits(player),chaseZones=policeChaseZones(player,policeList);
      hazards.length=0;
      if(!realNY){
        roadHazard(player?.towTruck,8,2.8);
        roadHazard(player?.ambulance,7.5,2.8);
        for(const unit of policeList)roadHazard(unit,6,2.7,unit.yaw);
        roadHazard(player?.parkedVehicle,6,2.7);
        for(const wreck of wrecks.active)roadHazard(wreck,6,2.7);
        driveRamps(dt,px,py,pz,time,player?.weather==='Rain',chaseZones);
      }
      // Pedestrians step round the player's car while it stands still.
      const own=player?.mode===1?{x:px,y:py,z:pz,yaw:player.yaw,still:Math.hypot(player.vx,player.vz)<2}:
        player?.parkedVehicle&&{...player.parkedVehicle,still:true};
      const oc=cos(own?.yaw||0),os=sin(own?.yaw||0);
      function goRound(p,x,z,eastWest){
        let ox=0,oz=0;
        if(own?.still&&abs(x-own.x)<7&&abs(z-own.z)<7&&abs(own.y-upland(x,z))<2){
          let side=(x-own.x)*oc+(z-own.z)*os,front=(x-own.x)*os-(z-own.z)*oc;
          // Pass beside the doors when walking the car's length, else round an end.
          const lengthwise=abs(eastWest?os:oc)>=abs(eastWest?oc:os);
          const along=lengthwise?front:side,across=lengthwise?side:front;
          const out=abs(along)-((lengthwise?2.4:1.05)+.45);
          const ramp=out<=0?1:1-T.MathUtils.smoothstep(out,0,1.7);
          const need=Math.max(0,((lengthwise?1.05:2.4)+.5)*ramp-abs(across))*(across<0?-1:1);
          const ds=lengthwise?need:0,df=lengthwise?0:need;
          ox=ds*oc+df*os;oz=ds*os-df*oc;
        }
        const ease=Math.min(1,dt*10);
        p.ox=(p.ox||0)+(ox-(p.ox||0))*ease;p.oz=(p.oz||0)+(oz-(p.oz||0))*ease;
      }
      const localStreets=realNY?visibleWalks(px,pz):streets;
      for(const r of localStreets){
        const playerAlong=r.horiz?px:pz,playerAcross=r.horiz?pz:px;
        const across=abs(r.at-playerAcross);
        const reach=r.surface?1475:620;
        if(across>reach+10||playerAlong<r.start-reach||playerAlong>r.end+reach)continue;
        const red=!r.surface&&(r.horiz?time%20<10:time%20>=10);
        const onRoad=hasPlayer&&abs(py-(r.surface?r.surface(px):upland(px,pz)))<2.1;
        const stopDistance=(r.horiz?extent(parked,1,0):extent(parked,0,1))+3.52;
        const clearWidth=(r.horiz?extent(parked,0,1):extent(parked,1,0))+1.22;
        const laneTraffic=r.surface?r.lanes.flatMap(lane=>lane.cars.filter(car=>trafficActive(car,time)&&!car.routeFinished)
          .map(car=>({lane,car,along:lane.sign===1?r.start+car.u:r.end-car.u,side:lane.line+(car.body?.offset||0)}))):[];
        for(const lane of r.lanes){
          const {sign,line,cars,stops}=lane,playerU=sign===1?playerAlong-r.start:r.end-playerAlong;
          laneBlocks.length=0;
          const ldx=r.horiz?sign:0,ldz=r.horiz?0:sign;
          for(const h of hazards){
            const along=r.horiz?h.x:h.z,side=(r.horiz?h.z:h.x)-line;
            if(abs(side)>6||along<r.start||along>r.end)continue;
            if(abs(h.y-(r.surface?r.surface(h.x):upland(h.x,h.z)))>=2.1)continue;
            const bounds=policeBoxClearance(h,ldx,ldz,h.clearance,h.lat);
            laneBlocks.push(sign===1?along-r.start:r.end-along,side,bounds.along,bounds.lat);
          }
          const entryAlong=sign===1?r.start:r.end,exitAlong=sign===1?r.end:r.start;
          const endpointVisible=along=>{
            const x=r.horiz?along:line,z=r.horiz?line:along;
            return visibleEndpoint(x,r.surface?r.surface(x):upland(x,z),z,px,pz,reach);
          };
          for(const car of cars)if(car.routeFinished)
            restartTrafficRoute(car,cars,time,!endpointVisible(entryAlong),car.max);
          for(const {car,next,ahead,back} of trafficHeadways(cars,time,r.len,!hasCamera)){
            let b=car.body;
            if(car.jacking)continue;
            if(car.alert?.until<=time)car.alert=null;
            const flat=car.damageParts?.flat;
            if(flat)vehicleDamage.step(car,dt,car.speed,player?.weather==='Rain');
            if(car.towYield&&(!b||!player?.towTruck||Math.hypot(b.hit.x-player.towTruck.x,b.hit.z-player.towTruck.z)>18))car.towYield=null;
            if(b)b.brake=Math.max(0,b.brake-dt);
            const inertial=b&&b.brake>0;
            if(inertial)settle(b,dt,0);
            const offset=b?b.offset:0;
            let gap=next&&r.surface&&abs((next.body?.offset||0)-offset)>=2.55?Infinity:Math.max(0,ahead-6.42);
            let obstacle=null;
            const along=sign===1?r.start+car.u:r.end-car.u;
            for(const other of laneTraffic){
              if(other.car===car||other.lane===lane&&!car.bypass&&other.car===next&&
                !(other.car.disabled||other.car.driverLeft||other.car.damageParts?.flat))continue;
              const distance=(other.along-along)*sign;
              if(distance<0||distance>20||abs(other.side-line-offset)>=2.55)continue;
              gap=Math.min(gap,Math.max(0,distance-6.42));
              if(other.car.disabled||other.car.driverLeft||other.car.damageParts?.flat)obstacle=other;
            }
            const playerGap=playerU-car.u;
            for(let k=0;k<laneBlocks.length;k+=4){
              const distance=laneBlocks[k]-car.u;
              if(distance>=0&&distance<55&&abs(laneBlocks[k+1]-offset)<laneBlocks[k+3]){
                gap=Math.min(gap,Math.max(0,distance-laneBlocks[k+2]));
                if(distance<12)obstacle={along:along+sign*distance};
              }
            }
            const carAcross=line+offset,carX=r.horiz?along:carAcross,carZ=r.horiz?carAcross:along;
            const carY=r.surface?r.surface(carX):upland(carX,carZ);
            const chase=chaseZones.length?approachingPoliceChase(carX,carZ,carY,ldx,ldz,chaseZones,18):{hold:Infinity,inside:false};
            car.chaseHold=chase.hold>=-2&&chase.hold<=2;
            if(chase.hold>=-2&&chase.hold<18)gap=Math.min(gap,Math.max(0,chase.hold));
            const playerStop=onRoad&&abs(line+offset-playerAcross)<clearWidth&&playerGap>=0&&playerGap<58
              ?Math.max(0,playerGap-stopDistance):Infinity;
            if(player?.mode!==0)gap=Math.min(gap,playerStop);
            if(red){
              const i=lower(stops,car.u-.02);if(i<stops.length)gap=Math.min(gap,Math.max(0,stops[i]-car.u));
            }
            if(r.surface){
              const laneClear=targetLine=>!laneTraffic.some(unit=>unit.car!==car&&
                (abs(unit.side-targetLine)<2.8||unit.car.bypass&&abs(unit.lane.line+unit.car.bypass.offset-targetLine)<2.8)&&
                abs(unit.along-along)<24)&&
                !hazards.some(h=>abs(h.z-targetLine)<policeBoxClearance(h,ldx,ldz,h.clearance,h.lat??2.8).lat&&abs(h.x-along)<24&&abs(h.y-r.surface(h.x))<2.1)&&
                !(onRoad&&abs(playerAcross-targetLine)<clearWidth&&abs(playerAlong-along)<24);
              const passed=car.bypass?.leader
                ?!trafficActive(car.bypass.leader,time)||car.bypass.leader.routeFinished||car.u-car.bypass.leader.u>14
                :car.bypass&&(along-car.bypass.until)*sign>=0;
              if(passed&&laneClear(line))car.bypass=null;
              const slower=next&&ahead>0&&ahead<24&&next.speed<car.max-2;
              const stopped=obstacle&&gap<1&&car.speed<1;
              if(!car.bypass&&(slower||stopped)&&r.len-car.u>36&&!car.disabled&&!car.driverLeft&&!flat){
                const clear=r.lanes.find(other=>other!==lane&&other.sign===sign&&laneClear(other.line));
                if(clear){
                  car.bypass={offset:clear.line-line,until:obstacle?obstacle.along+sign*14:along,
                    leader:stopped?null:next};
                  b??=makeBody(car,r,lane);
                }
              }
            }
            if(car.contactYield>0){
              car.contactYield-=dt;
              gap=0;
            }
            const yielding=car.towYield||car.alert?.speed===0;
            const canDrive=!flat&&!car.disabled&&!car.driverLeft&&!car.pullOver;
            if(!inertial){
              const limit=yielding?(b&&abs(laneOffset(b)-b.offset)>.12?2:0):car.alert?.speed??Infinity;
              const target=canDrive?Math.min(chase.inside?6:Infinity,limit,car.max,Math.sqrt(10*Math.min(gap,playerStop))):0;
              car.speed+=clamp(target-car.speed,-dt*(flat?car.damageParts.drag:8),dt*3.75);
            }
            if(car.speed<=pedestrianYieldSpeed)gap=Math.min(gap,playerStop);
            let travel=car.speed*dt;
            if(travel>=0){
              const max=inertial?Math.max(0,ahead-4.81):gap;
              if(travel>max){travel=max;if(dt>0)car.speed=travel/dt;}
            }else{
              const limit=Math.min(Math.max(0,back-4.81),car.u);
              if(travel < -limit){travel=-limit;car.speed=0;}
            }
            if(car.bypass&&!inertial&&canDrive&&!yielding&&
               !(car.contactYield>0)&&obstacle&&abs(car.bypass.offset-b.offset)>.12&&
               (car.backingOut?gap<3:gap<.02)){
              const rearClear=!laneTraffic.some(other=>other.car!==car&&abs(other.side-line-offset)<3&&
                (along-other.along)*sign>=0&&(along-other.along)*sign<10)&&
                !hazards.some(h=>abs(h.z-line-offset)<3&&(along-h.x)*sign>=0&&
                  (along-h.x)*sign<10&&abs(h.y-r.surface(h.x))<2.1)&&
                !(onRoad&&abs(line+offset-playerAcross)<clearWidth&&playerGap<=0&&playerGap> -10);
              car.backingOut=rearClear&&car.u>0;
              if(car.backingOut){travel=-Math.min(dt*1.8,car.u);car.speed=0}
            }else car.backingOut=false;
            if(b&&!inertial)settle(b,dt,travel);
            const nextU=car.u+travel;
            if(hasCamera)finishTrafficRoute(car,nextU,r.len,time,
              (nextU>=r.len||car.endWait!==undefined)&&endpointVisible(exitAlong));
            else car.u=(nextU+r.len)%r.len;
            if(car.routeFinished){
              restartTrafficRoute(car,cars,time,!endpointVisible(entryAlong),car.max);
              continue;
            }
            const position=sign===1?r.start+car.u:r.end-car.u;
            const across=line+(b?.offset||0);
            const x=r.horiz?position:across,z=r.horiz?across:position;
            const d2=(px-x)**2+(pz-z)**2;
            if(d2>reach*reach||car.onPursuit||time<car.returnAt||!hasCamera&&!safeToShow(car,x-px,z-pz,d2))continue;
            if(dt>0&&jammed(car,x,z,time,!hasCamera||inCamera(x,.9,z,3))){
              car.returnAt=time+20;car.towYield=null;car.body=null;car.anchor=null;car.speed=0;continue;
            }
            if(d2<bodyRange*bodyRange){
              const local=b||makeBody(car,r,lane);align(local);contacts.push(local);
            }else drawCar(r,lane,car,x,z,d2,b?.angle||0);
          }
        }
      }
      const policeBodies=[];
      if(contacts.length&&policeList.length){
        const range=(bodyRange+10)**2;
        for(const unit of policeList){
          if((unit.x-px)**2+(unit.z-pz)**2>range)continue;
          const yaw=unit.yaw??0;
          policeBodies.push({hit:{x:unit.x,y:unit.y??0,z:unit.z,vx:unit.vx||0,vz:unit.vz||0},
            s:sin(yaw),c:cos(yaw),half:unit.half??2.4,width:unit.width??1.05});
        }
      }
      for(let pass=0;pass<3;pass++){
        for(let i=0;i<contacts.length;i++){
          const a=contacts[i];
          for(let j=i+1;j<contacts.length;j++)separate(a,contacts[j],false);
          for(const unit of policeBodies)separate(a,unit,true);
          if(atRest&&(player.mode!==0||Math.hypot(a.hit.vx,a.hit.vz)<=pedestrianYieldSpeed))separate(a,parked,true);
        }
      }
      for(const b of contacts){
        const {x,z}=b.hit,d2=(px-x)**2+(pz-z)**2;
        if(d2<=2500){
          b.hit.police=b.car.kind===PATROL;
          nearby.push(b.hit);
        }
        drawCar(b.road,b.lane,b.car,x,z,d2,b.angle);
      }
      walkerCars.clear();
      for(const cars of targets.values())for(const car of cars)addWalkerCar(car,car.y-.88);
      addWalkerCar(own);
      addWalkerCar(player?.towTruck,player?.towTruck?.y,3.16,1.24,player?.towHeading);
      addWalkerCar(player?.ambulance,player?.ambulance?.y,3.2,1.25);
      for(const unit of policeList)addWalkerCar(unit,unit.y,unit.half??2.4,unit.width??1.05,unit.yaw);
      for(const wreck of wrecks.active)addWalkerCar(wreck);
      shopVisitors(time,px,pz,dt);
      for(const r of localStreets){
        const playerAlong=r.horiz?px:pz,across=abs(r.at-(r.horiz?pz:px));
        const walkRange=hasCamera?220:125;
        const walkReach=walkRange+20;
        if(across>walkReach||playerAlong<r.start-walkReach||playerAlong>r.end+walkReach)continue;
        for(const p of r.people){
          // Reverse at the end of a sidewalk so a walker never jumps to its far end.
          const period=2*r.len;
          const progress=((p.u+p.dir*time*p.speed)%period+period)%period;
          const walkDir=progress<r.len?p.dir:-p.dir;
          const route=r.start+Math.min(progress,period-progress);
          let x=r.horiz?route:p.line,z=r.horiz?p.line:route;
          // Some walkers cross at a corner during the matching signal phase.
          let crossing=0;
          if(realNY&&!p.impact&&!p.panic&&!p.diverted&&p.phase<1.22&&r.len>56){
            const cycle=(time+20*Math.floor(p.sz*10))%40;
            const leg=(cycle+(r.horiz?10:0))%40;
            const f=T.MathUtils.smoothstep(leg,0,9)-T.MathUtils.smoothstep(leg,20,29);
            const across=mix(p.line,2*r.at-p.line,f);
            crossing=(leg%20<9)?Math.sign(r.at-p.line)*(leg<20?1:-1):0;
            x=r.horiz?r.start+10:across;z=r.horiz?across:r.start+10;
          }
          const horizontal=crossing?!r.horiz:r.horiz,facing=crossing||walkDir;
          const last=previousFooting(p);
          const footX=last?.held?last.x:x,footZ=last?.held?last.z:z;
          strikeWalker(p,footX,upland(footX,footZ),footZ,time);
          dodgeTraffic(p,footX,upland(footX,footZ),footZ,horizontal?facing:0,horizontal?0:facing,time);
          if(chaseZones.length&&!p.impact&&(!p.panic||p.panic.chaseAvoid)){
            const footY=upland(footX,footZ);
            const fx=horizontal?facing:0,fz=horizontal?0:facing;
            let closest=null,bestDist=Infinity;
            for(const zone of chaseZones){
              if(abs(footY-zone.y)>5)continue;
              const toX=zone.x-footX,toZ=zone.z-footZ,dist=Math.hypot(toX,toZ);
              const headingIn=dist>.01&&(toX*fx+toZ*fz)/dist>.15;
              if((dist<zone.radius||headingIn&&dist<zone.radius+14)&&dist<bestDist){
                bestDist=dist;closest=zone;
              }
            }
            if(closest){
              const urgent=bestDist<closest.radius*.55;
              if(p.panic?.chaseAvoid){
                p.panic.fromX=closest.x;p.panic.fromZ=closest.z;
                p.panic.run=p.panic.run||urgent;
                p.panic.until=Math.max(p.panic.until,time+2.2);
              }else{
                p.panic={x:footX,z:footZ,fromX:closest.x,fromZ:closest.z,start:time,
                  until:time+3.2,run:urgent,walkAway:true,chaseAvoid:true};
              }
            }
          }
          const panic=reaction(p,time,dt);
          if(panic){
            x=panic.x;z=panic.z;p.diverted=true;
            p.line=r.horiz?z:x;p.dir=walkDir;p.u=clamp((r.horiz?x:z)-r.start,0,r.len)-p.dir*time*p.speed;
          }
          const hit=p.impact;
          if(hit?.collected)continue;
          if(!hit&&!panic?.bump){goRound(p,x,z,crossing?!r.horiz:r.horiz);x+=p.ox;z+=p.oz}
          if(panic?.bump)p.ox=p.oz=0;
          let lift=0,tilt=0,vehiclePose;
          if(hit?.vehicle){
            vehiclePose=vehicleReaction(hit,time-hit.time);
            ({x,z,tilt}=vehiclePose);
            if(vehiclePose.recovered){
              p.dir=walkDir;p.u=clamp((r.horiz?x:z)-r.start,0,r.len)-p.dir*time*p.speed;
              p.line=r.horiz?z:x;p.impact=null;p.diverted=true;
              p.vehicleFooting={x,z,time,frame:frame-1,held:false};
            }
          }else if(hit){
            const age=time-hit.time,flight=Math.min(age,2*hit.up/12);
            const drift=flight+(1-Math.exp(-4*Math.max(0,age-flight)))/4;
            x=hit.x+hit.vx*drift;z=hit.z+hit.vz*drift;
            lift=Math.max(0,hit.up*flight-6*flight*flight);
            tilt=hit.shot?1.52*T.MathUtils.smoothstep(age,.06,hit.duration):Math.min(1,age*5)*(hit.up?1.52:.48);
            if(!hit.fatal&&!hit.down&&age>flight+.65){
              const recovery=clamp((age-flight-.65)/1.15,0,1);
              tilt*=1-recovery;
              if(recovery===1){
                p.dir=walkDir;p.u=clamp((r.horiz?x:z)-r.start,0,r.len)-p.dir*time*p.speed;
                p.line=r.horiz?z:x;p.impact=null;
              }
            }
          }
          if((px-x)**2+(pz-z)**2>(walkRange+4)**2)continue;
          let held=false;
          if(!p.impact){
            const position=placeWalker(p,x,upland(x,z),z,dt);
            x=position.x;z=position.z;held=position.held;
            if(panic&&held){
              panic.x=x;panic.z=z;p.line=r.horiz?z:x;
              p.u=clamp((r.horiz?x:z)-r.start,0,r.len)-p.dir*time*p.speed;
            }
          }
          const along=r.horiz?x:z,d2=(px-x)**2+(pz-z)**2;
          if(d2>walkRange**2)continue;
          if(p.outfit===undefined){
            const local=x>3234&&x<4312&&z>1224&&z<2244;
            p.outfit=local&&p.phase<3.6?p.kind+6:p.kind;
          }
          const bushwick=x>=3234&&x<4312&&z>=306&&z<1224;
          const uptown=x>=-770&&x<=616&&z< -3672&&z>-4400;
          // Use a stable accessory choice independent of the base character.
          const holstered=(bushwick||uptown)&&p.phase<.75&&p.outfit<6;
          const distant=d2>125**2;
          const o=distant?distantWalkers[p.outfit]:walkers[!realNY&&x>1386&&z< -4470&&z> -4794&&p.phase<1.25?p.kind+18:holstered?p.kind+12:p.outfit];if(o.count>=96)continue;
          const i=lower(r.cross,along-10.65),y=realNY?0:i<r.cross.length&&r.cross[i]<along+10.65?.016:.202;
          const idle=hit||realNY&&p.phase<1.22&&r.len>56&&!crossing;
          const fx=panic?.fx??(horizontal?facing:0),fz=panic?.fz??(horizontal?0:facing);
          const speed=held?0:panic?(panic.run?3.6:panic.walkAway?1.55:0):idle?0:p.speed;
          const groundY=upland(x,z)+y;
          if(!p.impact)update.footTargets.push({x,z,y:groundY,ped:p,fx,fz,speed});
          if(fifth&&!hit&&!vehiclePose&&!crossing&&fifth.pose(p,x,groundY,z,fx,fz,speed))continue;
          const step=held?0:panic?(panic.run?1.7*sin(time*13):panic.walkAway?.77*sin(time*8):0):idle?0:sin(p.phase+time*p.speed*5.65);
          matrix(x,groundY+lift+.18*Math.sin(tilt)+.028*step*step,z,crossing?!r.horiz:r.horiz,crossing||walkDir,p.sz);
          if(panic?.fx!=null)m.makeRotationY(Math.atan2(-panic.fx,-panic.fz)).scale(walkSize.setScalar(p.sz)).setPosition(x,groundY+.03*step*step,z);
          if(hit?.shot||vehiclePose)m.makeRotationY(vehiclePose?.yaw??Math.atan2(hit.vx,hit.vz)).scale(walkSize.setScalar(p.sz))
            .setPosition(x,vehiclePose?.y??(upland(x,z)+y+lift+.18*sin(tilt)),z);
          if(panic)o.geometry.attributes.flinch.array[o.count]=panicPose(panic,time);
          if(hit?.shot)o.geometry.attributes.flinch.array[o.count]=reactionPose(hit,time-hit.time);
          if(tilt)m.multiply(fallRotation.makeRotationX(tilt));
          lootTarget(hit,time,vehiclePose?.floor??(upland(x,z)+y));
          o.geometry.attributes.swing.array[o.count]=panic&&!held?panicSwing(panic,time):step*.44;
          if(!hit&&!tilt){
            const rate=held?0:panic?(panic.run?cos(time*13):panic.walkAway?cos(time*8):0):step===0?0:cos(p.phase+time*p.speed*5.65);
            plant(o,upland(x,z)+y,rate,!distant);
          }
          o.setMatrixAt(o.count++,m);
        }
      }
      fifth?.end();
      for(const {car,x,y,z,yaw} of burningTraffic){
        update.vehicleFX?.explode(x,y,z);
        wrecks.destroy(x,y,z,yaw,car.kind,time,null,car.col);
        car.returnAt=time+24;car.damageParts=null;car.heat=null;car.burnUntil=car.smokeAt=0;
        car.fuelLeak=car.radiatorLeak=false;car.wreckKind=null;car.lastLeak=null;
        car.pullOver=car.alert=null;car.grievance=0;delete car.driverThreshold;pullingOver.delete(car);
        car.disabled=car.engineOut=car.driverLeft=false;car.drift=car.swerve=0;
        if(car.maxHP)car.hp=car.maxHP;
        const index=nearby.findIndex(body=>body.car===car);
        if(index>=0)nearby.splice(index,1);
      }
      burningTraffic.length=0;
      driverStep(dt,time,player);
      if(trafficShout)update.onTrafficDodge?.(trafficShout,time);
      for(const b of batches){
        b.visible=!!b.count;if(!b.count)continue;
        for(const attribute of [b.instanceMatrix,b.instanceColor,b.geometry.attributes.swing,b.geometry.attributes.strideRate,b.geometry.attributes.flinch,b.geometry.attributes.impactDent]){
          if(!attribute)continue;
          attribute.clearUpdateRanges();
          attribute.addUpdateRange(0,b.count*attribute.itemSize);
          attribute.needsUpdate=true;
        }
      }
      if(player?.mode===0&&!player.ride&&player.health>0){
        for(const a of update.footTargets){
          if(!a.speed||abs(a.y-player.y)>1.25)continue;
          const dx=player.x-a.x,dz=player.z-a.z,radius=.32+.31*(a.ped.sz||1);
          if(dx*dx+dz*dz<radius*radius&&dx*a.fx+dz*a.fz>0){
            update.bumpWalker(a,player,Math.max(a.speed,Math.hypot(player.vx,player.vz)));
          }
        }
      }
    }
    update.lootTargets=[];update.patrols=[];update.footTargets=[];update.footAudio=[];update.nearby=nearby;
    update.targets=targets;update.wrecks=wrecks;update.inCamera=inCamera;
    update.missileHit=(v,t,apply,bullet=false,power=20)=>{
      const responder=medical.hit(v,t,apply,bullet,power);
      if(responder){if(apply)update.lastHit=medical.lastHit;return responder}
      if(wrecks.blocks(v))return 'damaged';
      const i=tile(v.x,v.z);
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
        const row=targets.get(i+a*2048+b);
        if(!row)continue;
        for(const o of row){
          const dx=v.x-o.x,dz=v.z-o.z;
          if(o.car.onPursuit||t<o.car.returnAt||abs(v.y-o.y)>1.26||abs(dx)>3||abs(dz)>3)continue;
          const c=cos(o.yaw),s=sin(o.yaw);
          const lx=c*dx+s*dz,lz=c*dz-s*dx,h=v.y-o.y+.88;
          if(abs(lx)>1.42||abs(lz)>2.7)continue;
          if(bullet&&(abs(lx)>1.05||lz< -2.39||lz>2.31||h<.04||h>(o.car.kind===2?1.8:1.56)||h>.94&&(lz< -1.43||lz>(o.car.kind===2?2.08:1.55))))continue;
          if(apply){
            if(bullet){
              update.onTrafficHit();
              const prior=o.car.damageParts;
              const body=prior?.body??o.car.hp??150,engine=prior?.engine??85;
              const tires=prior?.tires.size??0,glass=prior?.glass.size??0;
              if(damagePart(o.car,lx,h,lz,power))o.car.disabled=true;
              if(update.lastHit==='Glass shattered')update.vehicleFX?.glass?.(v.x,v.y,v.z,0,0,.39);
              else if(update.lastHit==='Fuel tank hit'){
                update.vehicleFX?.spark?.(v.x,v.y,v.z,0,1.2,0,.85);
                update.vehicleFX?.smoke?.(v.x,v.y+.1,v.z,0,0,o.car.heat?.fireAt!=null?'fire':'smoke',.75);
              }else if(update.lastHit==='Engine hit'||update.lastHit==='Engine disabled'){
                const stage=o.car.heat?.fireAt!=null?'fire':o.car.radiatorLeak?'steam':'smoke';
                update.vehicleFX?.smoke?.(v.x,v.y+.12,v.z,0,0,stage,update.lastHit==='Engine disabled'?.75:.45);
              }
              const parts=o.car.damageParts;
              const damage=(body-parts.body)/150+(engine-parts.engine)/170+
                .2*(parts.tires.size-tires)+.11*(parts.glass.size-glass);
              if(damage>0)alertDriver(o.car,{x:o.x,y:o.y-.88,z:o.z,yaw:o.yaw},v,t,.9,true);
              return 'damaged';
            }else if(o.car.kind===PATROL){
              if(update.onPatrolHit(o.car,t,bullet)){
                const damage=o.car.damageParts??={engine:85,marks:[],tires:new Set(),glass:new Set()};
                damage.body=o.car.hp;
                return 'damaged';
              }
              o.car.hp=o.car.maxHP;
            }else update.onTrafficHit();
            wrecks.destroy(o.x,o.y-.88,o.z,o.yaw,o.car.kind,t,null,o.car.col);
            o.car.damageParts=o.car.heat=null;o.car.burnUntil=o.car.smokeAt=0;
            o.car.fuelLeak=o.car.radiatorLeak=false;o.car.wreckKind=null;o.car.lastLeak=null;
            o.car.disabled=o.car.engineOut=false;o.car.drift=o.car.swerve=0;
            o.car.returnAt=t+24;o.car.pullOver=o.car.driverLeft=false;
            o.car.grievance=0;delete o.car.driverThreshold;
            const index=nearby.findIndex(body=>body.car===o.car);
            if(index>=0)nearby.splice(index,1);
          }
          return true;
        }
      }
      return false;
    };
    return update;
  }
  const gloves=new Map();
  function gloveModel(side){
    if(gloves.has(side))return gloves.get(side).clone();
    const palm=group(),leather=0x302e2e;
    oval(palm,leather,0,0,0,.041,.056,.078);
    for(let i=0;i<4;i++){
      const y=.029-i*.021,z=-.042+i*.003;
      tube(palm,leather,[side*.021,y,-.014],[side*.005,y,z-.031],.014,.012);
      tube(palm,leather,[side*.005,y,z-.031],[-side*.04,y,z-.025],.012,.009);
      oval(palm,0x344250,side*.026,y,-.031,.013,.012,.02,true);
    }
    tube(palm,leather,[-side*.026,0,.05],[-side*.044,.042,-.016],.019,.014);
    gloves.set(side,characterPart(palm,0xa66342,0x241c1d));
    return gloves.get(side).clone();
  }
  Object.assign(root,{gloveModel,vehicleDamage,createCruiser,createCar,createWalker,createLife,carriedModel,pedestrianModel});
})(window);
