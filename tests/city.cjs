module.exports=async(page,assert)=>{
 const indoorGuests=await page.evaluate(()=>{
  const {camera,renderer,models}=test;
  return ['Café','Hotel','Hospital','Museum','Garage','Mall'].map(kind=>{
   const name=kind==='Mall'?Object.keys(shoppingCenters)[0]:'Guest animation test';
   const room=roomScene({name,kind,x:0,z:0},0,0);
   try{
    const guests=room.scene.children.filter(o=>o.sockets?.hips);
    const step=(t,dir=0)=>room.render(camera,renderer,t,.05,dir,0,0,0,0,false,null,models[0]);
    const poses=guests.map(o=>[o.position.z,o.sockets.hips.position.y]);
    step(600,1);
    const animated=guests.length>0&&guests.every((o,i)=>o.sockets.hips.position.y!==poses[i][1]);
    const walker=guests.find((o,i)=>o.position.z!==poses[i][0]&&o.position.y===0&&
      room.walkable(o.position.x,o.position.z+(o.rotation.y>1?1:-1)));
    if(!walker)return {kind,animated,yielded:false};
    const {x,z}=walker.position,direction=walker.rotation.y>1?1:-1;
    room.restorePose({x,y:0,z:z+direction*.67,yaw:0,pitch:0});
    if(room.location.x!==x||room.location.z!==z+direction*.67)return {kind,animated,yielded:false};
    step(600.05);
    return {kind,animated,yielded:(walker.position.z-z)*direction<0};
   }finally{room.dispose()}
  });
 });
 for(const {kind,animated,yielded} of indoorGuests){
  assert(animated,kind+' guests animate on foot');
  assert(yielded,kind+' guests turn away when the player blocks their route');
 }
 const result=await page.evaluate(()=>{
  const {world,scene,city,doors,p,render}=test;
  const blocks=()=>scene.children.filter(a=>a.name==='Nearby block details');
  const detail=city.updates.find(fn=>fn.toString().includes('pending.shift'));
  const load=(x,y,z)=>{for(let i=0;i<160;i++)detail(i,{x,y,z})};
  load(p.x,p.y,p.z);const original=blocks();
  let disposed=0;for(const m of original)m.geometry.addEventListener('dispose',()=>disposed++);
  load(1000,2,7630);const moved=blocks().length;
  load(1000,400,7630);const high=blocks().length;load(p.x,p.y,p.z);
  const nav=navigatorFor(city,p);
  const routes=doors.filter(d=>!nav(d).direct).length;
  world.setPlayMode(true);world.open('Property');
  return {original:original.length,moved,disposed,high,routes,venues:doors.length};
 });
 console.log(result);
 assert(result.original>0&&result.original<=9&&result.moved<=9&&result.disposed===result.original&&!result.high);
 assert.equal(result.venues,41);assert.equal(result.routes,result.venues);
 const click=s=>page.locator(s).click(),key=k=>page.keyboard.press(k);
 const text=t=>page.getByText(t,{exact:false}).first().click();
 await click('[data-property="West End Coffee"]');
 await click('[data-business="West End Coffee"]');
 await key('Escape');
 const earnings=await page.evaluate(()=>{
  const {p,world,render}=test,d=world.data;d.age=59.99;render(.04);world.open('Property');
  return [d.businessLevels['West End Coffee'],d.cash+d.bank,d.rent];
 });
 console.log('Coffee',earnings);assert.deepEqual(earnings,[1,2006,149]);
 await text('Collect business income');await key('Escape');
 const rooms=await page.evaluate(()=>{
  const {p,world,doors,render}=test;
  const results=[];
  world.setPlayMode(false);world.open('Property');
  document.querySelector('[data-property="Riverside Studio"]').click();world.close();
  test.mode(0,true);for(let i=0;i<36;i++)render(1/30);
  for(const d of doors.slice(-10)){
   Object.assign(p,{x:d.x,y:d.y,z:d.z,grounded:true});
   const act=world.nearby();if(!act?.[0].includes(d.name))throw Error('Wrong entrance '+d.name+' '+act?.[0]);
   act[1]();test.walkIn(d);world.key('KeyE');
   const button=Array.from(document.querySelectorAll('#phoneBody button')).find(b=>b.textContent.includes('Change décor'));
   if(button&&d.name==='Riverside Studio')button.click();
   if(!$('phoneShell').hidden)world.close();world.key('Escape');render(.03);results.push(d.name);
  }
  const d=doors.find(a=>a.name==='Empire State Building');Object.assign(p,{x:d.x,y:d.y,z:d.z});world.nearby()[1]();test.walkIn(d);world.key('KeyE');
  return {results,decor:world.data.decor};
 });
 console.log(rooms);assert.deepEqual(rooms.decor,{'Riverside Studio':1});
 await page.locator('.liftPanel select').selectOption('16');await click('.liftPanel button');
 assert.match(await page.locator('#roomBar').innerText(),/Floor 16/);
 await key('Escape');
 await page.evaluate(()=>test.world.setPlayMode(true));
 await page.reload();await page.waitForFunction(()=>window.test);
 const restored=await page.evaluate(()=>{const d=test.world.data;return [d.businessLevels['West End Coffee'],d.cash+d.bank,d.rent]});
 assert.deepEqual(restored,[1,2155,0]);console.log('City, property, interiors and elevator passed');
};
