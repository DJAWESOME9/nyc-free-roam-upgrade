'use strict';
// Show-off parts from the auto shop: spoilers, underglow and nitro with flames.
const shopSpoilers=[
 {name:'No spoiler',price:0,note:'Clean tail'},
 {name:'Lip spoiler',price:600,note:'Low lip on the tail'},
 {name:'Street wing',price:1800,note:'Raised wing'},
 {name:'GT wing',price:4000,note:'Tall carbon racing wing'}
];
const shopNeons=[
 {name:'No underglow',price:0,note:'Dark underneath'},
 {name:'Cyan underglow',price:1500,color:0x22e8ff,note:'Neon under the car'},
 {name:'Purple underglow',price:1500,color:0xa84bff,note:'Neon under the car'},
 {name:'Green underglow',price:1500,color:0x39ff7a,note:'Neon under the car'},
 {name:'Red underglow',price:1500,color:0xff2d3d,note:'Neon under the car'},
 {name:'Rainbow underglow',price:3000,color:0xff2d9b,cycle:true,note:'Cycles through every color'}
];
const shopNitros=[
 {name:'No nitro',price:0,note:'Plain boost'},
 {name:'Blue flame nitro',price:3000,color:0x2f8bff,note:'Hold boost: harder shove, blue flames'},
 {name:'Purple flame nitro',price:3500,color:0xb050ff,note:'Hold boost: harder shove, purple flames'},
 {name:'Orange flame nitro',price:3500,color:0xff7a18,note:'Hold boost: harder shove, orange flames'}
];
let neonTexture=null;
function neonGlow(){
 if(neonTexture)return neonTexture;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const c=canvas.getContext('2d');
 const g=c.createRadialGradient(64,64,18,64,64,63);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.55,'rgba(255,255,255,.7)');g.addColorStop(1,'rgba(255,255,255,0)');
 c.fillStyle=g;c.fillRect(0,0,128,128);
 return neonTexture=new T.CanvasTexture(canvas);
}
// Height of the bodywork at a spot along the car, so a wing sits on any shape.
function deckHeight(car,z){
 const spot=car.position.clone(),turn=car.rotation.clone(),parent=car.parent;
 if(parent)parent.remove(car);
 car.position.set(0,0,0);car.rotation.set(0,0,0);car.updateMatrixWorld(true);
 const ray=new T.Raycaster(new T.Vector3(.3,4,z),new T.Vector3(0,-1,0));
 const solid=[];car.modBody.traverseVisible(o=>{if(o.isMesh)solid.push(o)});
 const hit=ray.intersectObjects(solid,false)[0];
 car.position.copy(spot);car.rotation.copy(turn);
 if(parent)parent.add(car);
 car.updateMatrixWorld(true);
 return hit?hit.point.y:.86;
}
function fitMods(car,{spoiler=0,neon=0,nitro=0}){
 for(const parent of [car,car.modBody]){const old=parent?.getObjectByName('shopMods'+(parent===car?'':'Body'));if(old)old.parent.remove(old)}
 car.userData.mods=null;
 const bike=!car.modBody,root=new T.Group();root.name='shopMods';car.add(root);
 const add=(parent,geometry,material,x,y,z)=>{const m=new T.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m};
 const wing=shopSpoilers[spoiler];
 if(spoiler&&wing&&!bike){
  const y=deckHeight(car,2.05),tail=new T.Group();tail.name='shopModsBody';
  const black=new T.MeshStandardMaterial({color:0x14171b,metalness:.5,roughness:.35}),paint=car.modPaint||black;
  if(spoiler===1)add(tail,new T.BoxGeometry(1.5,.07,.2),paint,0,y+.045,2.17).rotation.x=-.28;
  else{
   const tall=spoiler===3?.44:.23,width=spoiler===3?1.94:1.62,blade=spoiler===3?black:paint;
   for(const s of [-1,1]){
    add(tail,new T.BoxGeometry(.07,tall+.12,.16),black,s*.56,y+tall/2-.04,2.04);
    if(spoiler===3)add(tail,new T.BoxGeometry(.04,.2,.46),paint,s*width/2,y+tall,2.08);
   }
   add(tail,new T.BoxGeometry(width,.05,spoiler===3?.4:.3),blade,0,y+tall,2.08).rotation.x=-.12;
  }
  car.modBody.add(tail);
 }
 let glow=null,under=null;
 const neonSpec=shopNeons[neon];
 if(neon&&neonSpec){
  glow=new T.MeshBasicMaterial({color:neonSpec.color});
  under=new T.MeshBasicMaterial({color:neonSpec.color,map:neonGlow(),transparent:true,opacity:.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  const w=bike?1.5:3.7,d=bike?3:6.6;
  add(root,new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),under,0,.04,0).renderOrder=2;
  if(!bike){
   for(const s of [-1,1])add(root,new T.BoxGeometry(.045,.05,1.95),glow,s*1.0,.19,0);
   for(const z of [-2.3,2.3])add(root,new T.BoxGeometry(1.35,.045,.045),glow,0,.2,z);
  }
 }
 const flames=[],nitroSpec=shopNitros[nitro];
 if(nitro&&nitroSpec){
  const outer=new T.MeshBasicMaterial({color:nitroSpec.color,transparent:true,opacity:.75,depthWrite:false,blending:T.AdditiveBlending});
  const inner=new T.MeshBasicMaterial({color:0xfff6d8,transparent:true,opacity:.9,depthWrite:false});
  // Cones start at the pipe and point backward.
  const cone=(r,l)=>new T.ConeGeometry(r,l,10,1,true).rotateX(Math.PI/2).translate(0,0,l/2);
  const long=cone(.13,1.15),short=cone(.06,.55);
  for(const [x,y,z] of bike?[[.14,.36,.95]]:[[-.69,.28,2.34],[.69,.28,2.34]]){
   const flame=new T.Group();flame.position.set(x,y,z);flame.visible=false;root.add(flame);
   add(flame,long,outer,0,0,0);add(flame,short,inner,0,0,0);flames.push(flame);
  }
 }
 car.userData.mods={glow,under,cycle:!!neonSpec?.cycle,flames};
 if(car.userData.modUpdate)return;
 const base=car.userData.update;
 car.userData.modUpdate=true;
 car.userData.update=(time,dt,speed=0,steer=0,p)=>{
  base(time,dt,speed,steer,p);
  const mods=car.userData.mods;if(!mods)return;
  if(mods.cycle){mods.glow.color.setHSL(time*.18%1,1,.55);mods.under.color.copy(mods.glow.color)}
  const burning=!!p?.nitroOn&&p.mode===1&&Math.abs(speed)>1;
  mods.flames.forEach((f,i)=>{
   f.visible=burning;
   if(burning){const k=.8+.35*Math.abs(Math.sin(time*41+i*2.1))+Math.random()*.2;f.scale.set(1,1,k)}
  });
 };
}
