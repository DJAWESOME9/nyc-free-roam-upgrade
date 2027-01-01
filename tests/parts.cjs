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
  const radiatorWreck=u.wreckKind==='steam'&&u.radiatorLeak&&!u.heat?.fireAt&&!u.burnUntil;
  run(400);
  const radiatorNoBlast=u.model.visible&&!u.burnUntil&&u.wreckKind==='steam';
  // Double fuel tank hit ignites the car and triggers fire -> explosion.
  shot(.82,.8,1.45);
  const firstFuelLeak=!!u.fuelLeak&&u.heat?.fireAt==null;
  shot(.82,.8,1.45);
  const hissing=u.heat?.fireAt>t&&!u.burnUntil&&u.wreckKind==='fire';
  run(84);
  const burning=u.burnUntil>t&&u.model.visible;
  run(216);
  const exploded=!u.model.visible,armorHidden=document.querySelector('#targetArmor').hidden;
  // Pure body/side damage totals the car structurally with no hiss or explosion.
  prepare();
  for(let i=0;i<10;i++)shot(.95,.6,.2);
  run(200);
  const structuralWreck=u.wreckKind==='structural'&&u.disabled&&u.model.visible&&!u.heat&&!u.burnUntil;
  // Rear engine block damage (behind the radiator) seizes the engine with no radiator hiss or explosion.
  prepare();
  for(let i=0;i<5;i++)shot(0,.71,-1.35);
  run(200);
  const seizedWreck=u.wreckKind==='seized'&&u.engineOut&&!u.radiatorLeak&&!u.heat?.fireAt&&!u.burnUntil&&u.model.visible;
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
  const savedPos={x:p.x,y:p.y,z:p.z},savedObs=test.city.obstacle,savedGround=test.city.ground;
  let backupClose=false,backupFlanked=false,backupAfterPrimaryDied=false,squadClose=false;
  test.city.obstacle=()=>-4;test.city.ground=()=>p.y;
  try{
   const start=()=>Object.assign(p,savedPos,{mode:0,speed:0,wanted:4,crimeScore:375,weaponDrawn:true,restrained:null});
   const resetPair=()=>{
    life.nearby.length=0;
    r.enable(false);r.enable(true);start();
    for(const [i,car] of [advance,cover,reserve].entries()){
     vehicleDamage.reset(car,car.model);
     Object.assign(car,{x:p.x,z:p.z+12+i*5,y:p.y,yaw:0,speed:0,sees:true,disabledUntil:0,parked:false,reconsider:0,stopping:false});
     car.model.position.set(car.x,car.y,car.z);car.model.rotation.y=0;car.model.visible=true;
    }
    r.update(.01,t+=.01);
    for(const car of [advance,cover,reserve])r.drive(car,.03,t);
    r.footPatrol(.03,t+=1);r.footPatrol(.1,t+=.1);
   };
   // 1) Primary alive, player steps right next to the door-cover backup.
   resetPair();
   const bd=cover.driver;
   p.x=bd.model.position.x;p.z=bd.model.position.z-4;
   bd.sees=true;bd.fireAt=t-1;
   const gapBeforeClose=Math.hypot(p.x-bd.model.position.x,p.z-bd.model.position.z);
   for(let i=0;i<6;i++)r.footPatrol(.05,t+=.05);
   backupClose=!bd.cover&&!bd.door.visible&&!bd.gun.visible&&
    Math.hypot(p.x-bd.model.position.x,p.z-bd.model.position.z)<gapBeforeClose-.5;
   // 2) Primary alive, player flanks to the officer's side of the cruiser within 11 m.
   resetPair();
   const bf=cover.driver;
   p.x=cover.x+bf.side*4;p.z=cover.z-8;bf.sees=true;
   r.footPatrol(.05,t+=.05);
   backupFlanked=!bf.cover&&!bf.door.visible;
   // 3) Primary dies while gunThreat is active; backup leaves door cover and advances.
   resetPair();
   const bp=cover.driver;
   r.streetIncident({x:p.x,y:p.y,z:p.z},'gunfire',1,true);
   advance.driver.hp=0;advance.driver.phase='down';advance.driver.since=t;
   const gapBeforeDeath=Math.hypot(p.x-bp.model.position.x,p.z-bp.model.position.z);
   bp.sees=true;
   for(let i=0;i<15;i++)r.footPatrol(.05,t+=.05);
   backupAfterPrimaryDied=!bp.cover&&!bp.door.visible&&!bp.combat&&
    Math.hypot(p.x-bp.model.position.x,p.z-bp.model.position.z)<gapBeforeDeath-1;
   // 4) Two non-cover officers in active gunfight; player steps right next to one.
   resetPair();
   cover.driver.cover=false;cover.driver.door.visible=false;
   r.streetIncident({x:p.x,y:p.y,z:p.z},'gunfire',1,true);
   advance.driver.sees=true;cover.driver.sees=true;
   r.footPatrol(.05,t+=.05);
   p.x=advance.driver.model.position.x;p.z=advance.driver.model.position.z-3.5;
   const sqGap=Math.hypot(p.x-advance.driver.model.position.x,p.z-advance.driver.model.position.z);
   for(let i=0;i<6;i++)r.footPatrol(.05,t+=.05);
   squadClose=!advance.driver.combat&&!advance.driver.gun.visible&&
    Math.hypot(p.x-advance.driver.model.position.x,p.z-advance.driver.model.position.z)<sqGap-.5;
  }finally{
   Object.assign(p,savedPos);test.city.obstacle=savedObs;test.city.ground=savedGround;
   r.reset();
  }
  return {initialCrack,expandedCrack,brokenPane,intact,rolling,stopped,body,engine,radiatorWreck,radiatorNoBlast,firstFuelLeak,hissing,burning,exploded,structuralWreck,seizedWreck,smokeStarted,slowPhase,fastPhase,stagger,armorHidden,roles,backupClose,backupFlanked,backupAfterPrimaryDied,squadClose};
 });
 console.log(result);
 assert(result.initialCrack>0&&result.expandedCrack>result.initialCrack&&result.brokenPane);
 assert.deepEqual(result.intact,[100,1,1]);assert(result.rolling>0&&result.rolling<14);
 assert(result.stopped[0]===0&&result.stopped[1]&&result.stopped[2]>.05);
 assert.equal(result.body,90);assert.deepEqual(result.engine,[true,0,true,40]);assert(result.armorHidden);assert(result.smokeStarted);
 assert(result.radiatorWreck&&result.radiatorNoBlast,'Radiator wreck should steam without exploding');
 assert(result.firstFuelLeak,'First fuel hit should leak without immediately igniting');
 assert(result.hissing&&result.burning&&result.exploded,'Ignited fuel tank should burn and explode');
 assert(result.structuralWreck,'Structural wreck should disable without hissing or exploding');
 assert(result.seizedWreck,'Seized engine should disable without radiator hiss or explosion');
 assert.equal(result.slowPhase,'run');assert(['back','enter'].includes(result.fastPhase));assert(result.stagger);assert.deepEqual(result.roles,[true,true,true]);
 assert(result.backupClose&&result.backupFlanked&&result.backupAfterPrimaryDied&&result.squadClose,'Backup close/flank/primary-dead/squad-close checks failed: '+JSON.stringify({backupClose:result.backupClose,backupFlanked:result.backupFlanked,backupAfterPrimaryDied:result.backupAfterPrimaryDied,squadClose:result.squadClose}));
 const player=await page.evaluate(()=>{
  const {p,mode,render,life,renderer,models}=test;
  renderer.render=()=>{};
  mode(1,true);
  const events=[],fx=life.vehicleFX;
  const origHiss=fx.hiss,origSmoke=fx.smoke;
  fx.hiss=()=>events.push('hiss');
  fx.smoke=(x,y,z,vx,vz,stage)=>events.push(stage);
  const tick=seconds=>{for(let i=0;i<Math.round(seconds*20);i++)render(.05)};
  const resetPlayerCar=props=>{
   events.length=0;
   Object.assign(p,{police:false,health:100,heat:null,burnUntil:0,burned:false,disabled:false,fuelLeak:false,radiatorLeak:false,wreckKind:null,lastLeak:null,crashDamage:null},props);
  };
  const baseline=life.wrecks.active.length;
  // 1) Structural wreck: disabled, no hiss, no smoke, no fire, no blast.
  resetPlayerCar({damage:.9,crashDamage:{engine:.1,fl:.8,fr:.8,rl:0,rr:0}});
  tick(11);
  const structural=p.disabled&&p.wreckKind==='structural'&&!events.length&&life.wrecks.active.length===baseline&&models[1].visible;
  // 2) Seized engine wreck: dark smoke only, no hiss, no fire, no blast.
  resetPlayerCar({damage:.9,crashDamage:{engine:.91,fl:0,fr:0,rl:0,rr:0}});
  tick(11);
  const seized=p.disabled&&p.wreckKind==='seized'&&events.includes('smoke')&&!events.includes('hiss')&&!events.includes('fire')&&life.wrecks.active.length===baseline&&models[1].visible;
  // 3) Radiator wreck: steam + hiss, no fire, no blast.
  resetPlayerCar({damage:.9,radiatorLeak:true,crashDamage:{engine:.91,fl:0,fr:0,rl:0,rr:0}});
  tick(11);
  const radiator=p.disabled&&p.wreckKind==='steam'&&events.includes('steam')&&events.includes('hiss')&&!events.includes('fire')&&life.wrecks.active.length===baseline&&models[1].visible;
  // 4) Fuel leak + critical engine: ignites, burns after exit, and explodes.
  resetPlayerCar({damage:.9,fuelLeak:true,crashDamage:{engine:.91,fl:0,fr:0,rl:0,rr:0}});
  tick(1);
  const warning=events.includes('hiss')&&events.includes('smoke')&&!events.includes('fire')&&p.disabled&&p.wreckKind==='fire';
  mode(0);tick(1.3);
  const exited=p.mode===0&&test.parked?.heat?.fireAt!=null&&models[1].visible;
  tick(3.5);
  const fire=events.includes('fire')&&life.wrecks.active.length===baseline&&models[1].visible;
  tick(5);
  const wreck=life.wrecks.active.at(-1);
  fx.hiss=origHiss;fx.smoke=origSmoke;
  return {structural,seized,radiator,warning,exited,fire,explosion:life.wrecks.active.length===baseline+1&&!test.parked&&!models[1].visible,
   wreckParts:wreck?.model.children.length||0};
 });
 console.log('Player vehicle damage types, warning, exit, and blast',player);
 assert(player.structural,'Player structural wreck failed: '+JSON.stringify(player));
 assert(player.seized,'Player seized wreck failed: '+JSON.stringify(player));
 assert(player.radiator,'Player radiator wreck failed: '+JSON.stringify(player));
 assert(player.warning&&player.exited&&player.fire&&player.explosion&&player.wreckParts>10,'Player fuel-fire sequence failed: '+JSON.stringify(player));

};
