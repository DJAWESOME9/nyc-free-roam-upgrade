module.exports=async(page,assert)=>{
 const result=await page.evaluate(()=>{
  const {p,world,doors,keys,restart,render}=test;
  const check=(value,message)=>{if(!value)throw Error(message)};
  const shops=doors.filter(door=>door.kind==='Arms');
  check(shops.length>=2,'Expected multiple gun shops');
  world.setPlayMode(true);
  const shop=shops[0];
  Object.assign(p,{mode:0,paused:false,health:100,x:shop.x,y:shop.y,z:shop.z,yaw:shop.yaw,view:shop.yaw,orbit:0});
  restart();
  const step=n=>{for(let i=0;i<n;i++)render(1/30)};
  step(2);
  const entrance=world.nearby();
  check(entrance?.[0].includes(shop.name),'Gun shop entrance unavailable');
  entrance[1]();
  step(16);
  check(!world.inside,'Opening the door should leave the player outside');
  keys.add('KeyW');step(48);keys.delete('KeyW');
  check(world.inside===shop,'Walking through the gun shop door failed');
  const counter=world.room.directory.find(point=>point.action==='Arms');
  check(counter,'Gun counter missing');
  world.room.go(world.room.directory[0]);
  world.key('KeyE');
  check(!document.querySelector('[data-shop-weapon]'),'Counter available from the entrance');
  world.close();world.room.go(counter);world.key('KeyE');
  const wallet=()=>world.data.cash+world.data.bank;
  const cash=wallet();
  const pistol=document.querySelector('[data-shop-weapon="2"]');
  check(pistol,'Pistol missing at the counter');
  pistol.click();
  check(wallet()===cash-480&&world.data.assets.includes('Pistol'),'Pistol purchase failed');
  const reserve=world.data.reserve[2];
  document.querySelector('[data-shop-ammo="2"]').click();
  check(wallet()===cash-555&&world.data.reserve[2]===reserve+36,'Ammo purchase failed');
  const paid=wallet();
  world.key('Escape');
  check(world.inside===shop&&wallet()===paid,'Closing the menu left the shop or changed the wallet');
  const room=world.room,store=room.store,clerk=store.clerk.position;
  store.cashierFights=false;
  check(store.points.some(a=>a.gear&&a.glass),'Gun shop cases cannot be robbed');
  const aim={level:0,x:clerk.x-.66,z:clerk.z+3,yaw:0,pitch:0};
  check(room.go(aim),'Cashier approach is blocked');
  world.key('KeyZ');step(35);
  check(world.heists.run?.phase==='collect','Aiming at the cashier did not start a robbery');
  const heist=world.heists.run;
  step(35);
  check(!heist.cashierCalled,'Cashier escaped while held at gunpoint');
  const smg=store.points.find(a=>a.gear?.some(([id,,weapon])=>id===4&&weapon));
  const box=store.points.find(a=>a.kind==='ammo');
  function loot(item){
   heist.selected=item;
   check(room.go({level:0,x:item.x+(item.x>0?-1.5:1.5),z:item.z,yaw:Math.PI/2,pitch:0}),'Case is blocked');
   world.key('KeyJ');keys.delete('KeyJ');
   check(!item.cover.visible,'First grab did not break the case');
   world.key('KeyJ');keys.delete('KeyJ');step(85);
   check(item.taken,'Second grab did not pack the case');
  }
  step(106); // Let the register task finish before switching to the display cases.
  loot(smg);loot(box);
  step(90);
  check(heist.cashierCalled&&(p.wanted||test.pursuit.dispatchPending),'Escaped cashier did not call police '+JSON.stringify({
   cashier:clerk.toArray(),exit:store.exit,nerve:heist.cashierNerve,route:!!heist.cashierRoute,
   called:heist.cashierCalled,stars:p.wanted,pending:test.pursuit.dispatchPending
  }));
  check(!world.data.assets.includes('SMG'),'Gear granted before completing the getaway');
  check(room.go({level:0,x:0,z:store.exit.z,yaw:Math.PI,pitch:0}),'Getaway exit blocked');
  world.key('KeyE');
  check(!world.inside&&heist.phase==='escape','Could not leave with the cases');
  test.pursuit.reset();p.x=shop.x+100;p.z=shop.z;world.heists.street();
  check(world.data.assets.includes('SMG')&&world.data.reserve[4]===180,'Stolen gun or both ammo bundles missing from inventory');

  world.enter(shops[1]);
  const second=world.room,armedStore=second.store,defender=armedStore.clerk.position;
  armedStore.cashierFights=true;
  const standoff={level:0,x:defender.x-.66,z:defender.z+3,yaw:0,pitch:0};
  check(second.go(standoff),'Second cashier approach is blocked');
  if(!world.data.gear)world.key('KeyZ');
  step(135);
  const armedHeist=world.heists.run;
  check(armedHeist?.phase==='collect'&&!armedStore.cashierGun.visible,'Cashier drew while held at gunpoint');
  second.go({...standoff,yaw:Math.PI});
  const startingHealth=p.health;
  step(120);
  check(armedStore.cashierGun.visible&&!armedHeist.cashierCalled,'Defensive cashier did not draw');
  check(p.health>0&&p.health<startingHealth,'Defensive cashier did not fire at the player');
  second.go(standoff);step(2);
  const rounds=world.data.mag[world.data.gear];
  world.key('KeyG');step(10);world.key('KeyG');step(1);
  check(armedHeist.cashierDown&&!armedStore.cashierGun.visible,'Player could not stop the armed cashier');
  check(world.data.mag[world.data.gear]===rounds-2,'Return fire did not consume ammo');
  const health=p.health;
  step(55);
  check(p.health===health,'Downed cashier kept firing');
  world.heists.finish(false);world.key('Escape');

  test.ui.show('places');
  const category=document.querySelector('.placeCategory');
  check(category&&[...category.options].some(option=>option.value==='arms'),'Map is missing the Gun shops category');
  category.value='arms';category.dispatchEvent(new Event('change'));
  check([...document.querySelectorAll('.destination')].some(row=>row.textContent.includes(shop.name)),'Gun shop missing from map results');
  test.ui.show('');
  return shops.map(a=>a.name);
 });
 assert.ok(result.length>=2);
 console.log('Walk-in gun shop, purchases, case theft, fleeing and armed cashiers, and stolen inventory passed',result);
};
