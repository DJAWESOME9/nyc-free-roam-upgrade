module.exports=async(page,assert)=>{
 const result=await page.evaluate(()=>{
  const {p,pursuit:r,life}=test;
  r.enable(true);
  Object.assign(p,{mode:1,wanted:1});
  const u=r.units[0];
  let t=0;
  function prepare(){
   vehicleDamage.reset(u,u.model);
   Object.assign(u,{x:p.x,y:p.y,z:p.z+30,yaw:0,speed:14,hp:100,delay:0,stuck:0});
   u.model.position.set(u.x,u.y,u.z);u.model.rotation.y=0;u.model.visible=true;
  }
  function shot(x,y,z,apply=true){
   const v=u.model.localToWorld(new THREE.Vector3(x,y,z));
   if(!r.missileHit(v,t,apply,true,false,20))throw Error('miss '+[x,y,z]);
  }
  function run(n){
   for(let j=0;j<n;j++){life.nearby.length=0;r.update(.025,t+=.025)}
  }
  prepare();
  shot(.9,1.2,0,false);
  if(u.damageParts)throw Error('Aim probe applied damage');
  shot(.9,1.2,0);
  const crack=Array.from(u.damageParts.panes.values())[0];
  const initialCrack=crack.level;
  shot(.9,1.2,0);const expandedCrack=crack.level;
  shot(.9,1.2,0);const brokenPane=crack.level===1;
  shot(.94,.34,-1.42);shot(.94,.34,-1.42);
  const intact=[u.hp,u.damageParts.glass.size,u.damageParts.tires.size];
  run(10);const rolling=u.speed;
  run(100);const stopped=[u.speed,u.model.visible,u.x-p.x];
  prepare();
  shot(0,.78,.5);const body=u.hp;
  for(let i=0;i<5;i++)shot(0,.71,-2.22);
  run(105);
  const engine=[u.engineOut,u.speed,u.model.visible,u.hp],smokeStarted=u.smokeAt>0;
  const hissing=u.heat?.fireAt>t&&!u.burnUntil;
  shot(0,.78,.5);run(84);
  const burning=u.burnUntil>t&&u.model.visible;
  run(216);
  const exploded=!u.model.visible,armorHidden=document.querySelector('#targetArmor').hidden;
  prepare();
  const officer=r.exitCruiser(u,-1,t)||r.exitCruiser(u,1,t);
  officer.phase='run';officer.sees=true;
  p.mode=1;p.speed=4;
  r.footPatrol(.1,t+=.1);
  const slowPhase=officer.phase;
  p.speed=12;
  for(let i=0;i<8;i++)r.footPatrol(.1,t+=.1);
  const fastPhase=officer.phase;
  officer.phase='run';
  r.missileHit(officer.model.position.clone().add(new THREE.Vector3(0,1.2,0)),t,true,true,false,20);
  r.footPatrol(.1,t+=.1);
  const stagger=officer.hp===24&&Math.abs(officer.model.rotation.z)>.02;
  r.enable(false);r.enable(true);
  Object.assign(p,{mode:0,speed:0,wanted:4});
  const [advance,cover,reserve]=r.units;
  for(const [i,car] of [advance,cover,reserve].entries()){
   vehicleDamage.reset(car,car.model);
   Object.assign(car,{x:p.x,z:p.z+12+i*5,y:p.y,yaw:0,speed:0,sees:true,disabledUntil:0});
   car.model.position.set(car.x,car.y,car.z);car.model.rotation.y=0;car.model.visible=true;
  }
  for(const car of [advance,cover,reserve])r.drive(car,.03,t);
  r.footPatrol(.03,t+=1);
  r.footPatrol(.1,t+=.1);
  const roles=[!advance.driver?.cover&&advance.driver?.phase==='run',
   cover.driver?.cover&&cover.driver.door.visible&&Math.abs(cover.driver.door.rotation.y)>.5&&cover.driver.gun.visible,
   !reserve.parked&&!reserve.driver?.phase];
  return {initialCrack,expandedCrack,brokenPane,intact,rolling,stopped,body,engine,hissing,burning,exploded,smokeStarted,slowPhase,fastPhase,stagger,armorHidden,roles};
 });
 console.log(result);
 assert(result.initialCrack>0&&result.expandedCrack>result.initialCrack&&result.brokenPane);
 assert.deepEqual(result.intact,[100,1,1]);assert(result.rolling>0&&result.rolling<14);
 assert(result.stopped[0]===0&&result.stopped[1]&&result.stopped[2]>.05);
 assert.equal(result.body,90);assert.deepEqual(result.engine,[true,0,true,40]);assert(result.armorHidden);assert(result.smokeStarted);assert(result.hissing);assert(result.burning);assert(result.exploded);
 assert.equal(result.slowPhase,'run');assert(['back','enter'].includes(result.fastPhase));assert(result.stagger);assert.deepEqual(result.roles,[true,true,true]);
 const player=await page.evaluate(()=>{
  const {p,mode,render,life,renderer,models}=test;
  renderer.render=()=>{};
  mode(1,true);
  const events=[],fx=life.vehicleFX;
  fx.hiss=()=>events.push('hiss');
  fx.smoke=(x,y,z,vx,vz,stage)=>events.push(stage);
  const tick=seconds=>{for(let i=0;i<Math.round(seconds*20);i++)render(.05)};
  Object.assign(p,{police:false,health:100,damage:.9,crashDamage:{engine:.91,fl:0,fr:0,rl:0,rr:0}});
  const baseline=life.wrecks.active.length;
  tick(1);
  const warning=events.includes('hiss')&&events.includes('steam')&&!events.includes('fire')&&p.disabled;
  mode(0);tick(1.3);
  const exited=p.mode===0&&test.parked?.heat?.fireAt!=null&&models[1].visible;
  tick(3.5);
  const fire=events.includes('fire')&&life.wrecks.active.length===baseline&&models[1].visible;
  tick(5);
  const wreck=life.wrecks.active.at(-1);
  return {warning,exited,fire,explosion:life.wrecks.active.length===baseline+1&&!test.parked&&!models[1].visible,
   wreckParts:wreck?.model.children.length||0};
 });
 console.log('Player vehicle warning, exit, and blast',player);
 assert(player.warning&&player.exited&&player.fire&&player.explosion&&player.wreckParts>10);

};
