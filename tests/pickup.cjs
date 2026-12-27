module.exports=async(page,assert)=>{
 const records=await page.evaluate(()=>{
  const {city,doors,scene}=test;
  const shops=doors.filter(a=>a.kind==='Garage'&&/Motors|Motor Works|Auto|Towing/.test(a.name))
    .map(a=>{const bay=shiftBay(a,city);return bay&&{...bay,name:a.name}}).filter(Boolean);
  const records=[];
  for(const workRig of ['tow','bus']){
   const a=city.real?city.nearest(test.p.x,test.p.z,test.p.yaw):city.nearest(2680,1760,0);
   let q,p;
   for(const d of [4,-4,6,-6,0]){
    const x=a.x+Math.cos(a.yaw)*d,z=a.z+Math.sin(a.yaw)*d;
    p={x,z,y:city.ground(x,z),yaw:a.yaw,orbit:0,workRig};
    q=towQuote(city,p,shops);
    if(q&&(q.winch||!d))break;
   }
   if(!q)throw Error('No accessible shop for '+workRig);
   let tow=towService(scene,city,p,q),restored=false,done=false;
   for(let i=0;i<12000&&!done;i++){
    done=tow.update(.05,true);
    if(!restored&&tow.phase===(q.winch?'Winching':'Hooking up')){
     const save=tow.snapshot();tow.dispose();tow=towService(scene,city,p,q,save);restored=true;
    }
   }
   records.push({workRig,winch:q.winch,shop:q.shop.name,done,restored,error:Math.hypot(p.x-q.shop.x,p.z-q.shop.z)});
   tow.dispose();
  }
  return records;
 });
 console.log(records);
 assert(records.every(a=>a.done&&a.restored&&a.error<.1));
};
