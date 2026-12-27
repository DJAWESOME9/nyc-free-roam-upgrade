'use strict';
const venues=[
 ['MetLife Stadium','East Rutherford',-20,-13,'football',0x69787c],
 ['Madison Square Garden','Penn Plaza',-3,-11,'garden',0xc4bcb1],
 ['Citi Field','Flushing, Queens',29,-27,'baseball',0xa55d43],
 ['Yankee Stadium','Concourse · The Bronx',0,-49,'baseball',0xcac4b6],
 ['Barclays Center','Atlantic Avenue, Brooklyn',15,19,'barclays',0x844c38]
];
function buildVenue({M,collider,scene,updates},block,[name,area,i,j,kind,color]){
 const x=block.x+154,z=block.z+102, garden=kind==='garden',nets=kind==='barclays',mets=name==='Citi Field',baseball=kind==='baseball',football=kind==='football';
 const width=garden?80:nets?114:132,depth=garden?80:79,height=garden?38:nets?33:football?45:34;
 const point=(angle,r,h)=>{
   const c=Math.cos(angle),s=Math.sin(angle),exp=football||nets?.76:1;
   return [x+width*r*Math.sign(c)*Math.abs(c)**exp,h,z+depth*r*Math.sign(s)*Math.abs(s)**exp];
 };
 const sections=80,people=[];
 stadiumGame(scene,updates,M,x,z,kind);
 buildAisle(M,x,z+depth*.52,depth*.62,.35);
 M.flat(x,.23,z,284,181,0xa8a39c);
 for(let k=0;k<sections;k++){
   const a=k*TAU/sections,b=(k+1)*TAU/sections;
   const gate=k>=18&&k<=21;
   const h=height-(baseball?10*(1-Math.sin(a))*.5:0);
   const strip=(r,y,r2,y2,tint)=>M.quad(point(a,r,y),point(b,r,y),point(b,r2,y2),point(a,r2,y2),tint);
   if(!gate){strip(1,.25,1,h,football?0x444e50:garden?0x706d66:nets?0x423a38:color);
   const [px,,pz]=point(a,1,0);
   collider(px,pz,width*.085,depth*.091,h);
   if(football||nets){
     for(let band=0;band<(football?16:9);band++){
       const y=5+band*(h-5)/(football?16:9),radius=nets?1+.065*Math.sin(y/h*Math.PI+a):1.008;
       strip(radius,y,radius+.009,y+(football?.82:2.5),nets?(k%3===0?0x975637:0x794631):0xbac0bf);
     }
   }else{
     const tint=garden?0xcec3ae:mets?0x893d2c:0xe3d9c3;
     strip(1.006,3,1.006,h*.7,0x37434a);
     M.box(px,1,pz,garden?2.3:3.2,h-1,2.5,tint);
     strip(1.012,h*.69,1.012,h*.77,tint);
     if(!garden){strip(1.015,h-2,1.015,h,color);if(!mets)M.box(px,h,pz,1.1,3,1.1,0xf4efe1)}
   }
   }
   if(garden||nets){
     const apex=garden?h+8:h+7*Math.sin(a)*.4+5;
     strip(1,h,.13,apex,garden?(k%2?0xc4c1b9:0xa6a399):0x55604c);
     strip(.13,apex,0,h+6,garden?0x545457:0x505e48);
   }
   if(!gate){
     const inner=football?.66:.63;
     for(let row=0;row<18;row++){
       const r=1-(1-inner)*row/18,next=r-(1-inner)/18,y=(roofedHeight())*(1-row/18);
       function roofedHeight(){return garden||nets?h*.67:h}
       if(row%2===1&&k%10!==0){
         for(const offset of [.019,.053]){
           const [worldX,seatY,worldZ]=point(a+offset,(r+next)/2,y);
           people.push([worldX-x,seatY,worldZ-z]);
         }
       }
       const seat=football?(row%6===0?0xd5d8d5:0x68777d):mets?0x385947:0x283f5c;
       strip(r,y,next,y,k%10===0?0xb3afb0:seat);strip(next,y,next,y-h/18,0x474b4b);
     }
   }
 }
 crowd(scene,x,z,people);
 if(garden||nets){
   if(nets){ // Open oculus above the entrance plaza.
     for(let k=0;k<48;k++){const ring=(n,r)=>[x+Math.cos(n*TAU/48)*35*r,16,z+61+Math.sin(n*TAU/48)*23*r];
       M.quad(ring(k,1),ring(k+1,1),ring(k+1,.57),ring(k,.57),0x954d32)}
   }
 }else if(football){
   for(let n=0;n<12;n++)M.flat(x+(n-5.5)*13,.35,z,13,67,n%2?0x518249:0x497b43);
   for(let n=-5;n<=5;n++)M.flat(x+n*13,.38,z,.45,67,0xf3efe2);
   for(const side of [-1,1]){M.flat(x,.39,z+side*33.5,156,.5,0xffffff);
     M.box(x+side*78,.3,z,.45,5,.45,0xffca36);M.box(x+side*78,5,z,.45,.45,8,0xffca36);
     for(const d of [-4,4])M.box(x+side*78,5,z+d,.35,5,.35,0xffca36)}
 }else{
   for(let k=0;k<64;k++)M.quad(point(k*TAU/64,.65,.34),point((k+1)*TAU/64,.65,.34),[x,.34,z],[x,.34,z],k%4<2?0x54864b:0x4a7b43);
   const diamond=(r,y)=>[[0,1],[-1,0],[0,-1],[1,0]].map(([a,b])=>[x+a*r,y,z+12+b*r]);
   M.quad(...diamond(23,.37),0xbc8c61);M.quad(...diamond(17,.39),0x518048);
   for(const [bx,,bz] of diamond(21,.4))M.flat(bx,.41,bz,1.35,1.35,0xfffcdf);
   M.box(x,19,z-61,43,13,2,0x26353d);
   if(mets){M.tube(x-29,.3,z+66,20,16,20,0x914b38,28);for(let k=-3;k<=3;k++)M.box(x-29+k*4,2,z+84-Math.abs(k),2.4,10,1.4,0x34404a)}
 }
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=96;
 const g=canvas.getContext('2d');g.fillStyle=nets?'#302825':'#253238';g.fillRect(0,0,1024,96);
 g.fillStyle='#fff3d9';g.font='bold 64px Arial';g.textAlign='center';g.fillText(name.toUpperCase(),512,71,978);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const sign=new T.Mesh(new T.PlaneGeometry(47,4.4),new T.MeshBasicMaterial({map}));sign.position.set(x,mets?16:height*.77,z+(mets?85:depth*1.02));scene.add(sign);
}
