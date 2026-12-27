module.exports=async(page,assert,tick)=>{
 for(const [size,pitch,label] of [[-1,0,'heliAim'],[-1,.86,'heliDown'],[3,0,'fighterAim'],[2,.75,'jumboAim']]){
  await page.evaluate(([size,pitch])=>{
   const {p}=test;
   test.aircraft(size===-1?null:{jetSize:size});
   Object.assign(p,{mode:2,y:630,yaw:0,orbit:0,view:0,pitch,zoom:1});test.restart();
  },[size,pitch]);
  await tick(.02,label);
 }
 const result=await page.evaluate(()=>{
  const {p,pursuit,camera,missiles,city}=test;
  test.aircraft(null);test.restart();pursuit.enable(true);
  camera.position.set(p.x,p.y+1.5,p.z+20);camera.rotation.set(0,0,0);
  pursuit.addAircraft();pursuit.addAircraft();
  const [a,b]=pursuit.aircraft;
  for(const u of [a,b])u.model.position.set(p.x,p.y-.1,p.z-250);
  let t=0;
  const step=n=>{for(let i=0;i<n;i++)missiles.update(t+=1/60,1/60,false)};
  const ui=document.getElementById('missileAim'),locked=()=>ui.classList.contains('locked');
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  a.model.visible=true;step(65);check(!locked()&&ui.classList.contains('tracking'),'early lock');
  a.model.visible=false;b.model.visible=true;step(10);check(!locked(),'swapped target');
  b.model.position.x+=12;step(1);check(!ui.classList.contains('tracking'),'wide angle');
  b.model.position.x-=12;step(68);
  const obstacle=city.obstacle;city.obstacle=()=>900;step(1);city.obstacle=obstacle;
  step(5);check(!locked(),'lock through wall');step(67);
  check(locked()&&getComputedStyle(ui).animationName==='missilePulse','missing pulse');
  missiles.queue();step(1);check(b.evadeUntil>t,'no dodge reaction');
  step(66);check(!b.model.visible,'stationary target missed');
  a.model.visible=true;step(74);check(locked(),'second lock');
  missiles.queue();step(33);
  for(let i=0;i<70;i++){a.model.position.x+=1.5;step(1)}
  check(a.model.visible,'crossing target could not escape');
  missiles.clear();check(!locked(),'stale lock');
  return 'Acquisition, switching, obstruction, flash, stationary hit and crossing miss passed';
 });
 console.log(result);
};
