'use strict';
// Parts sold at auto shops. Each car keeps what you bought for it.
const shopEngines=[
 {name:'Stock engine',price:0,power:1,top:1,note:'Factory power'},
 {name:'Street tune',price:4000,power:1.14,top:1.08,note:'+14% acceleration · +8% top speed'},
 {name:'Sport turbo',price:9000,power:1.3,top:1.17,note:'+30% acceleration · +17% top speed'},
 {name:'Race V8',price:18000,power:1.5,top:1.28,note:'+50% acceleration · +28% top speed'}
];
const shopWheels=[
 {name:'Factory wheels',price:0,grip:1,note:'Stock alloys'},
 {name:'Blackout five-spoke',price:1500,grip:1.05,color:0x0b0d10,spokes:5,width:.05,note:'+5% grip'},
 {name:'Chrome ten-spoke',price:2500,grip:1.06,color:0xeef4f8,spokes:10,width:.022,note:'+6% grip'},
 {name:'Gold deep dish',price:3500,grip:1.07,color:0xffc12e,spokes:6,width:.038,dish:true,note:'+7% grip'},
 {name:'Racing red',price:4500,grip:1.14,color:0xe5182f,spokes:7,width:.034,note:'+14% grip'},
 {name:'Neon glow',price:6000,grip:1.1,color:0x35f0ff,spokes:3,width:.06,glow:true,note:'Lit rims · +10% grip'}
];
const shopPaints=[['Factory',0],['Harbor blue',0x1259ca],['Burgundy',0x881939],['Pearl white',0xe4e7ef],['Carbon',0x232830],['Sunflower',0xffbe0d],['British racing green',0x084335],['Copper',0xb4582c],['Hot pink',0xff2f92],['Lime',0x8ee000]];
const shopFinishes=[
 {id:'gloss',name:'Gloss',price:0,metalness:.32,roughness:.29,clearcoat:.85},
 {id:'matte',name:'Matte',price:900,metalness:.12,roughness:.82,clearcoat:0},
 {id:'metallic',name:'Metallic',price:1200,metalness:.72,roughness:.3,clearcoat:1},
 {id:'chrome',name:'Chrome',price:5000,metalness:1,roughness:.07,clearcoat:1}
];
// Rim covers that sit on the outer face of each wheel and spin with it.
const shopWheelParts=new Map();
function fitWheels(mounts,index){
 const spec=shopWheels[index]||shopWheels[0];
 for(const {wheel,side,radius,face} of mounts){
  const old=wheel.getObjectByName('shopRim');if(old)wheel.remove(old);
  if(!spec.color)continue;
  const key=index+':'+side+':'+radius;
  let set=shopWheelParts.get(key);
  if(!set){
   const paint=spec.glow?new T.MeshBasicMaterial({color:spec.color}):new T.MeshStandardMaterial({color:spec.color,metalness:.85,roughness:.22,emissive:spec.color,emissiveIntensity:.12});
   const dark=new T.MeshStandardMaterial({color:0x14181d,metalness:.5,roughness:.5});
   set=new T.Group();set.name='shopRim';
   const add=(geometry,material)=>{const m=new T.Mesh(geometry,material);set.add(m);return m};
   add(new T.CircleGeometry(radius,28),dark).rotation.y=side*Math.PI/2;
   add(new T.TorusGeometry(radius,spec.dish?.045:.022,8,32),paint).rotation.y=Math.PI/2;
   const spoke=new T.BoxGeometry(.018,radius*.98,spec.width);
   for(let i=0;i<spec.spokes;i++){
    const a=i*Math.PI*2/spec.spokes,m=add(spoke,paint);
    m.position.set(side*.012,Math.cos(a)*radius*.49,Math.sin(a)*radius*.49);m.rotation.x=a;
   }
   const hub=add(new T.CylinderGeometry(radius*.22,radius*.22,.04,14),paint);hub.rotation.z=Math.PI/2;hub.position.x=side*.025;
   shopWheelParts.set(key,set);
  }
  const rim=set.clone();rim.position.x=side*face;wheel.add(rim);
 }
}
