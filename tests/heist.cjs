module.exports=async(page,assert)=>{
 await page.keyboard.press('1');
 const result=await page.evaluate(()=>{
  const {world:w,p,doors,render,pursuit,keys}=test;
  const step=n=>{for(let i=0;i<n;i++)render(1/30)};
  step(50);pursuit.enable(true);
  w.open('Gear');document.querySelector('[data-gear="2"]').click();w.close();step(35);
  function start(kind){
   const door=doors.find(d=>d.kind===kind);
   Object.assign(p,{x:door.x,z:door.z,y:door.y||0});w.enter(door);
   const room=w.room,c=room.store.clerk.position;
   if(!room.go({level:0,x:c.x-.66,z:c.z+3,yaw:Math.PI,pitch:0}))throw Error('unwalkable');
   if(!p.weaponDrawn)w.key('KeyZ');
   step(30);
   if(w.heists.run)throw Error('Drawing away from the cashier started a holdup');
   room.go({level:0,x:c.x-.66,z:c.z+3,yaw:0,pitch:0});
   step(12);
   if(w.heists.run)throw Error('A brief aim started a holdup');
   step(160);
   const h=w.heists.run;
   if(!h||!room.store.points[0].taken)throw Error(kind+' holdup failed '+document.querySelector('#heist').textContent);
   return {room,h};
  }
  w.data.crew=['driver'];
  const bank=start('Bank'),vault=bank.room.store.points[3];
  if(bank.room.echo!=='hall')throw Error('Bank hall is missing its echo profile');
  const partition=bank.room.store.exit.z-2.25;
  const side=x=>bank.room.blocksSound({x,y:0,z:partition+1},{x,y:0,z:partition-1});
  if(!side(8)||side(0))throw Error('Room audio must muffle through the partition and stay clear down the aisle');
  const scared=bank.room.store.hostages.every(o=>o.userData.held);
  // A hero nobody aims at trips the alarm and shortens the clock.
  bank.h.heroAt=bank.h.clock;step(2);const before=bank.h.time;step(120);
  const tripped=bank.h.trips,lost=before-bank.h.time,reported=pursuit.dispatchPending;
  bank.h.heroAt=1e9;bank.h.time=60;
  if(!bank.room.go({level:0,x:vault.x,z:vault.z+2.4,yaw:0,pitch:0}))throw Error('Vault inaccessible');
  // Holding the drill forever overheats it.
  keys.add('KeyJ');let jammed=false;for(let i=0;i<150;i++){step(1);jammed||=bank.h.jam>0}
  for(let i=0;i<900&&!vault.open;i++){if(bank.h.heat>.75)keys.delete('KeyJ');if(bank.h.heat<.2)keys.add('KeyJ');step(1)}
  keys.delete('KeyJ');
  const opened=!!vault.open;
  w.key('KeyJ');keys.delete('KeyJ');step(30);
  const partial=bank.h.value>0&&!vault.taken;
  step(200);if(!vault.taken)throw Error('Vault reward lost');
  const loot=bank.h.value;
  bank.room.go({level:0,x:0,z:bank.h.store.exit.z,yaw:Math.PI,pitch:0});w.key('KeyE');
  // The driver leaves the car at the curb and it can be boarded mid-getaway.
  const car={...bank.h.car},curb=Math.hypot(car.x-p.x,car.z-p.z);
  Object.assign(p,{x:car.x+2*Math.cos(car.yaw),z:car.z+2*Math.sin(car.yaw),y:car.y});test.mode(1);step(45);
  const boarded=p.mode===1&&w.onHeist;test.mode(0,true);
  p.x=car.x+70;w.heists.street();const chaseAt70=w.onHeist&&(pursuit.dispatchPending||p.wanted>=3);
  step(140);const wanted=p.wanted;
  pursuit.reset();w.heists.street();w.heists.street();
  const paid=w.data.heists,take=w.data.bestHaul,title=document.querySelector('#heistResult h2').textContent;
  const shop=start('Jewelry'),item=shop.room.store.points[3];shop.h.heroAt=1e9;
  if(!shop.room.go({level:0,x:item.x,z:item.z+2,yaw:0,pitch:0}))throw Error('Display inaccessible');
  step(100);w.key('KeyJ');keys.delete('KeyJ');step(2);
  const smashed=!item.cover.visible&&!item.taken;
  w.key('KeyJ');keys.delete('KeyJ');step(110);
  if(!item.taken)throw Error('Could not pack diamonds');
  w.heists.finish(false);pursuit.reset();const failed=document.querySelector('#heistResult h2').textContent;w.key('Escape');
  const pawn=start('Pawn');pawn.h.heroAt=1e9;for(let i=0;i<1600&&w.onHeist;i++)step(1);
  return {curb,boarded,scared,tripped,lost,reported,jammed,opened,partial,loot,chaseAt70,wanted,paid,take,title,smashed,failed,caught:!w.onHeist};
 });
 console.log(result);
 assert(result.scared&&result.tripped===1&&result.lost>5&&result.reported);
 assert(result.jammed&&result.opened&&result.partial&&result.smashed);
 assert(result.chaseAt70&&result.wanted>=3);
 assert(result.boarded&&result.curb<40);
 assert.equal(result.paid,1);assert.equal(result.title,'HEIST PASSED');assert.equal(result.failed,'BUSTED');
 assert(result.take<result.loot);assert(result.caught);
};
