module.exports=async(page,assert)=>{
 const session=await page.context().newCDPSession(page);
 for(const [width,height] of [[390,844],[844,390]]){
  await page.setViewportSize({width,height});
  const box=await page.locator('#stick').boundingBox();
  const move=async(type,dx=0,dy=0)=>{
   const x=box.x+box.width*(.5+dx*.32),y=box.y+box.height*(.5+dy*.32);
   await session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
   return page.evaluate(()=>test.axes.map(v=>Math.round(v*100)/100||0));
  };
  assert.deepEqual(await move('touchStart',.04,.04),[0,0]);
  assert.deepEqual(await move('touchMove',.04,-1.1),[0,1]);
  assert.deepEqual(await move('touchMove',1.1,.04),[1,0]);
  assert.deepEqual(await move('touchMove',-.54,0),[-.5,0]);
  assert.deepEqual(await move('touchMove',0,1.1),[0,-1]);
  assert.deepEqual(await move('touchEnd'),[0,0]);
  console.log('Touch dead zone, straight throttle, turn and reverse',width,height);
 }
};
