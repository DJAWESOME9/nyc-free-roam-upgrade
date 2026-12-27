module.exports=async(page,assert)=>{
 await page.keyboard.press('1');
 const result=await page.evaluate(()=>{
  const {world:w,p,doors,render,pursuit}=test;
  const step=n=>{for(let i=0;i<n;i++)render(1/30)};
  step(50);pursuit.enable(true);
  w.open('Gear');document.querySelector('[data-gear="2"]').click();w.close();step(35);
  function start(kind){
   const door=doors.find(d=>d.kind===kind);
   Object.assign(p,{x:door.x,z:door.z,y:door.y||0});w.enter(door);
   const room=w.room,c=room.store.clerk.position;
   if(!room.go({level:0,x:c.x-.66,z:c.z+3,yaw:0,pitch:0}))throw Error('unwalkable');
   if(kind!=='Pawn'){
    w.open('Robbery');document.querySelector('[data-loot="3"]').click();w.close();
   }
   w.key('KeyZ');step(160);
   if(!room.store.points[0].taken)throw Error(kind+' '+document.querySelector('#heist').textContent+' '+p.mode+' '+p.wanted);
   return room;
  }
  const bank=start('Bank'),panel=document.querySelector('#heist .instruction');
  step(30);const first=panel.textContent;w.key('KeyT');step(2);const second=panel.textContent;
  w.key('KeyT');w.key('KeyT');
  const vault=bank.store.points[3];
  if(!bank.go({level:0,x:vault.x,z:vault.z+2,yaw:0,pitch:0}))throw Error('Vault inaccessible');
  for(let i=0;i<160&&!vault.open;i++){
   step(1);
   const dial=document.querySelector('#heist .dial');
   const offset=parseFloat(dial.lastChild.style.left)-parseFloat(dial.firstChild.style.left);
   if(offset>4&&offset<22)w.key('KeyJ');
  }
  w.key('KeyJ');step(120);
  if(!vault.taken)throw Error('Vault reward lost '+panel.textContent);
  bank.go({level:0,x:0,z:bank.store.exit.z,yaw:Math.PI,pitch:0});w.key('KeyE');
  p.x+=100;w.heists.street();
  const pending=pursuit.dispatchPending&&w.onHeist;
  step(140);const wanted=p.wanted;
  pursuit.reset();w.heists.street();w.heists.street();
  const paid=w.data.heists;
  const shop=start('Jewelry'),item=shop.store.points[3];
  if(!shop.go({level:0,x:item.x,z:item.z+2,yaw:0,pitch:0}))throw Error('Display inaccessible');
  w.key('KeyJ');step(2);
  if(item.cover.visible||item.taken)throw Error('Case failed');
  w.key('KeyJ');step(85);
  if(!item.taken)throw Error('Could not pack diamonds');
  shop.go({level:0,x:0,z:shop.store.exit.z,yaw:Math.PI,pitch:0});w.key('KeyE');
  w.heists.finish(false);pursuit.reset();
  start('Pawn');for(let i=0;i<1300&&w.onHeist;i++)step(1);
  return {first,second,pending,wanted,paid,after:w.data.heists,caught:!w.onHeist&&!!w.room&&!w.room.store};
 });
 console.log(result);
 assert.match(result.first,/Vault/);assert.notEqual(result.first,result.second);assert(result.pending&&result.wanted>=3);
 assert.equal(result.paid,1);assert.equal(result.after,1);assert(result.caught);
};
