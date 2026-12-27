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
  shot(.9,1.2,0);shot(.94,.34,-1.42);shot(.94,.34,-1.42);
  const intact=[u.hp,u.damageParts.glass.size,u.damageParts.tires.size];
  run(10);const rolling=u.speed;
  run(100);const stopped=[u.speed,u.model.visible,u.x-p.x];
  prepare();
  shot(0,.78,.5);const body=u.hp;
  for(let i=0;i<5;i++)shot(0,.71,-2.22);
  run(105);
  return {intact,rolling,stopped,body,engine:[u.engineOut,u.speed,u.model.visible,u.hp],text:document.querySelector('#targetArmor').textContent};
 });
 console.log(result);
 assert.deepEqual(result.intact,[100,1,1]);assert(result.rolling>0&&result.rolling<14);
 assert(result.stopped[0]===0&&result.stopped[1]&&result.stopped[2]>.05);
 assert.equal(result.body,90);assert.deepEqual(result.engine,[true,0,true,40]);assert.equal(result.text,'');
};
