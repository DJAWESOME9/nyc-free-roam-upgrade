module.exports=async(page,assert)=>{
 const results=await page.evaluate(()=>{
  const {p,city,life,pursuit,models,render,jack,restart}=test;
  const press=(code,repeat=false)=>dispatchEvent(new KeyboardEvent('keydown',{code,repeat}));
  const step=n=>{for(let i=0;i<n;i++)render(1/30)};
  const headlights=p.headlights;
  press('KeyF');
  if(p.headlights===headlights)throw Error('F did not toggle civilian headlights');
  const road=city.nearest(p.x,p.z,p.yaw);
  const ground=city.ground(road.x,road.z);
  const seeding=()=>{
   pursuit.enable(true);
   Object.assign(p,{mode:0,x:road.x,y:ground,z:road.z,paused:false,health:100});
   restart();
   Object.assign(p,{grounded:true});
   const car=pursuit.units[0];
   Object.assign(car,{x:p.x+2.5,y:p.y,z:p.z,yaw:0,hp:100,parked:false,speed:0});
   car.model.position.set(car.x,car.y,car.z);
   car.model.visible=true;
   life.nearby.splice(0,life.nearby.length,car);
   life.patrols.length=0;
   return car;
  };
  seeding();
  jack();
  if(test.transfer)throw Error('Occupied cruiser was enterable');
  const waitForEscape=()=>{
   let now=test.t;
   for(let i=0;i<270&&p.wanted;i++){
    for(const unit of pursuit.units)unit.model.visible=false;
    life.patrols.length=0;
    life.nearby.length=0;
    pursuit.update(1/30,now+=1/30);
   }
   return p.wanted;
  };
  const steal=witnessed=>{
   const car=seeding();
   pursuit.dispatch({points:10,spot:{x:p.x,z:p.z,y:p.y,yaw:0}});
   for(const unit of pursuit.units)unit.model.visible=false;
   Object.assign(car,{x:p.x+2.5,y:p.y,z:p.z,yaw:0,parked:true,speed:0});
   car.model.position.set(car.x,car.y,car.z);car.model.visible=true;
   if(witnessed)life.patrols.push({x:p.x,y:p.y+.88,z:p.z+4,yaw:0,car:{speed:0}});
   press('KeyE');
   if(!test.transfer||car.model.visible)throw Error('Vacant cruiser was not taken');
   step(32);
   if(p.mode!==1||p.stolen?.witnessed!==witnessed)throw Error('Wrong entry or witness state');
   if(!models[1].userData.sirenLights)throw Error('Police lights missing');
   press('KeyF');
   if(!p.stolen.siren)throw Error('F did not turn on the siren');
   press('KeyF',true);
   if(!p.stolen.siren)throw Error('Holding F toggled the siren again');
   if(!models[1].userData.sirenLights.some(lamp=>lamp.visible))throw Error('Siren lights did not flash');
  };
  steal(false);
  const unseen=waitForEscape();
  steal(true);
  const seen=waitForEscape();
  press('KeyF');
  return {unseen,seen,siren:p.stolen.siren};
 });
 assert.deepEqual(results,{unseen:0,seen:1,siren:false});
 await page.evaluate(()=>{
  const {p,sound,pursuit}=test;
  pursuit.reset();
  p.sirenDistance=Infinity;
  p.stolen.siren=true;
  sound.update(p);
 });
 await page.keyboard.press('Shift');
 await page.evaluate(()=>test.sound.wake());
 await page.waitForFunction(()=>clips.some(a=>a.src.endsWith('siren.wav')&&!a.paused&&a.level.gain.value>.4));
 await page.keyboard.press('f');
 await page.evaluate(()=>test.sound.update(test.p));
 await page.waitForFunction(()=>clips.some(a=>a.src.endsWith('siren.wav')&&a.level.gain.value<.05));
 console.log('Vacant cruiser entry, occupied cruiser blocking, F toggle, and witnessed and unwitnessed pursuit passed.');
};
