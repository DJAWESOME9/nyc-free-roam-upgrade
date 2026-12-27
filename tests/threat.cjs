module.exports=async(page,assert)=>{
 const result=await page.evaluate(()=>{
  const {p,pursuit:r,missiles}=test;
  Object.assign(p,{mode:2,y:620});test.restart();r.enable(true);
  p.wanted=5;r.addAircraft();
  const a=r.aircraft[0],warning=document.getElementById('airAlert');
  let t=0;
  const step=(n,visible=true)=>{
   for(let i=0;i<n;i++){
    for(const u of [...r.aircraft,...r.jets])u.sees=u===a&&visible;r.airPatrol(1/30,t+=1/30);
   }
  };
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  step(300);check(!r.shots.length&&warning.hidden,'unprovoked launch');
  missiles.queue();missiles.update(t,1/30,false);
  step(44);check(!warning.hidden&&warning.textContent.includes('LOCK')&&!r.shots.length,'no warning');
  step(1,false);check(warning.hidden,'lost line of sight');
  step(43);check(!r.shots.length,'partial lock carried over');
  p.grounded=true;r.update(1/30,t+=1/30);step(1);check(warning.hidden,'landed lock');
  p.grounded=false;r.update(1/30,t+=1/30);
  r.airWeaponFired(t);step(75);
  check(r.shots.some(s=>s.visible),'no return fire');
  r.reset();check(!r.shots.some(s=>s.visible)&&warning.hidden,'reset');
  return 'No unprovoked fire, lock warning, interrupted sight, landing, return fire and reset passed';
 });
 console.log(result);
};
