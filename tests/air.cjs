module.exports=async(page,assert)=>{
 const results=await page.evaluate(()=>{
  const {p,world,doors,models,render,pursuit,city}=test;
  const results=[];
  for(const life of [false,true]){
   world.setPlayMode(life);
   for(const type of ['heli','jet','impact']){
    test.aircraft(type==='jet'?{jetSize:0,stolen:1}:null);
    Object.assign(p,{mode:2,y:450,health:100,close:false});test.restart();
    pursuit.enable(true);Object.assign(p,{wanted:5,crimeScore:90,responder:{},sirenDistance:12});
    const cash=world.data.cash;
    test.hurt(2);
    if(type==='impact'){
     p.y=city.ground(p.x,p.z)+.15;p.vy=-32;p.grounded=false;render(1/30);
    }else test.shootDown();
    if(p.health||p.wanted||p.responder||p.crimeScore||!p.crashed)throw Error('Failed destruction '+[life,type,p.health,p.wanted,p.crashed]);
    for(let i=0;i<60;i++)render(1/30);
    if(p.health)throw Error('Skipped death sequence');
    for(let i=0;i<150;i++)render(1/30);
    const hospital=doors.find(d=>d.kind==='Hospital'&&Math.hypot(p.x-d.views[0][0],p.z-d.views[0][1])<5);
    if(!hospital||p.mode!==0||p.plane||p.crashed||p.wanted||p.health!==100||!p.grounded||models[2].visible)throw Error('Bad respawn '+[type,p.x,p.y,p.z,p.mode,p.health,p.wanted,p.grounded]);
    results.push({life,type,hospital:hospital.name,charge:cash-world.data.cash});
   }
  }
  return results;
 });
 console.log(results);
 assert(results.every(a=>a.life?a.charge>0:a.charge===0));
};
