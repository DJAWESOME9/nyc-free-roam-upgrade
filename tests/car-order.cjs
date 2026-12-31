module.exports=async(page,assert)=>{
 const press=key=>page.keyboard.press(key);
 const count=()=>page.evaluate(()=>test.world.data.orders||0);
 const vinceTexts=()=>page.evaluate(()=>test.world.data.messages.filter(m=>m.who==='Vince'&&m.app==='Missions').length);
 await page.evaluate(()=>document.querySelector('#heistGoal button').click());
 assert(await page.evaluate(()=>test.world.sidePosition()?.boost?.anyCar));
 await page.evaluate(()=>{
  const {p,world,city,render,doors}=test;
  const order=world.sidePosition().boost;
  const garage=doors.find(a=>a.kind==='Garage'&&'Garage@'+Math.round(a.b.x)+','+Math.round(a.b.z)===order.to);
  const road=city.nearest(garage.x,garage.z,garage.yaw),y=city.ground(road.x,road.z,garage.y);
  Object.assign(p,road,{mode:1,y,vx:0,vz:0,speed:0,grounded:true});
  render(.1);
 });
 assert.equal(await count(),0);
 await press('e');
 await page.evaluate(()=>{
  const {p,render,life,jack,parked}=test;
  render(1);
  if(p.mode!==0||!parked)throw Error('Could not exit at the garage');
  life.nearby.push({...parked,car:{kind:0,speed:0,jackFights:false}});
  jack();
  for(let i=0;i<20;i++)render(.2);
  if(p.mode!==1||!p.stolen)throw Error('Could not jack the delivery car');
  p.damage=.2;
  render(.05);
 });
 assert.equal(await count(),0);
 await press('e');
 await page.evaluate(()=>{
  test.render(1);
  dispatchEvent(new Event('pagehide'));
 });
 assert.equal(await count(),0);
 await page.reload();
 await page.waitForFunction(()=>window.test&&document.querySelector('#startup').hidden);
 await page.evaluate(()=>{
  const {p,world,scene}=test;
  const {x,y,z}=scene.getObjectByName('Vince · Car order').position;
  Object.assign(p,{x,y,z,grounded:true,wanted:1});
  if(!world.orderInteraction())throw Error('Vince interaction missing after reload');
 });
 await press('e');
 assert.equal(await count(),0);
 const payment=await page.evaluate(()=>{
  const {world,p,pursuit}=test;
  pursuit.reset();p.wanted=0;
  const pay=world.sidePosition().boost.pay;
  return pay-Math.round(pay*test.parked.damage);
 });
 assert(await page.evaluate(()=>test.parked.damage>=.2));
 await press('e');
 assert.equal(await count(),1);
 assert.deepEqual(await page.evaluate(()=>[test.p.mode,test.p.stolen,!!test.parked,!!test.world.sidePosition(),test.world.data.lootTotal]),[0,null,false,false,payment]);
 await press('e');
 assert.equal(await count(),1);
 await page.reload();
 await page.waitForFunction(()=>window.test&&document.querySelector('#startup').hidden);
 await page.evaluate(()=>test.world.open('Missions'));
 const order=page.locator('.rowBtn').filter({hasText:'Car order'});
 assert.match(await order.textContent(),/Waiting/);
 await order.click();
 assert.equal(await page.evaluate(()=>test.world.sidePosition()),null);
 await page.evaluate(()=>{
  const readyAt=test.world.data.nextCarOrder;
  Date.now=()=>readyAt-1;
  test.world.open('Messages');
  test.render(.05);
 });
 assert.equal(await vinceTexts(),0);
 await page.evaluate(()=>{
  const readyAt=test.world.data.nextCarOrder;
  Date.now=()=>readyAt;
  test.render(.05);
  test.render(.05);
 });
 assert.equal(await vinceTexts(),1);
 assert.match(await page.locator('#heistRadio').textContent(),/TEXT FROM VINCE/);
 const text=page.locator('.rowBtn').filter({hasText:'I’ve got another car order ready'});
 assert(await text.isVisible());
 await text.click();
 await order.click();
 assert.equal(await page.evaluate(()=>test.world.sidePosition().boost.anyCar),false);
 await page.reload();
 await page.waitForFunction(()=>window.test&&document.querySelector('#startup').hidden);
 assert.equal(await vinceTexts(),1);
 console.log('Car order pays once and sends one persistent, actionable text when the next order opens');
};
