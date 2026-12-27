module.exports=async(page,assert)=>{
 await page.evaluate(()=>{
  const {data}=test.world;
  data.assets.push('Pistol','SMG');
  Object.assign(data.mag,{2:12,4:30});
  Object.assign(data.reserve,{2:36,4:90});
 });
 const session=await page.context().newCDPSession(page);
 const finger=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y,id:1}]});
 for(const [width,height,slot,id] of [[390,844,0,2],[844,390,1,4]]){
  await page.setViewportSize({width,height});
  const gear=page.locator('#gearKey'),wheel=page.locator('#weaponWheel');
  const box=await gear.boundingBox();console.log('Gear',box);
  const x=box.x+box.width/2,y=box.y+box.height/2;
  await finger('touchStart',x,y);
  await wheel.waitFor({state:'visible',timeout:4000});
  const r=await wheel.locator('.sector span').nth(slot).boundingBox();
  assert(r.x>0&&r.x+r.width<width&&r.y>0&&r.y+r.height<height);
  await finger('touchMove',r.x+r.width/2,r.y+r.height/2);
  await page.waitForFunction(id=>+$('weaponWheel').dataset.selection===id,id,{timeout:4000});
  await finger('touchEnd');
  const state=await page.evaluate(()=>{for(let i=0;i<30;i++)test.render(1/30);return [test.world.data.gear,test.p.paused,test.world.wheel.active]});
  assert.deepEqual(state,[id,false,false]);
  await gear.tap();assert(await page.locator('#phoneShell').isVisible());await page.keyboard.press('Escape');
 }
 console.log('Portrait and landscape touch selection and tap-to-shop passed');
};
