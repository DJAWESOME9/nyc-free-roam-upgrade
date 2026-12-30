module.exports=async(page,assert)=>{
 const result=await page.evaluate(()=>{
  const {p,city,life,pursuit,render,restart,models}=test;
  const check=(value,message)=>{if(!value)throw Error(message)};
  const escapeCard=document.querySelector('#escapeCard');
  const escapeButton=document.querySelector('#escapeButton');
  const escapeMeter=document.querySelector('#escapeMeter');
  test.world.setPlayMode(true);
  Object.assign(p,{mode:0,paused:false,health:100});
  restart();pursuit.enable(true);
  const step=seconds=>{
   const frames=Math.ceil(seconds*30);
   for(let i=0;i<frames;i++)render(seconds/frames);
  };

  if(city.bridges.length){
   const bridge=city.bridges[0],x=(bridge.x1+bridge.x2)/2,y=bridge.heightAt(x),z=bridge.z+9;
   Object.assign(p,{x,y,z:z+1.94,yaw:Math.PI/2,view:Math.PI/2,grounded:true});
   life.nearby.length=0;
   life.nearby.push({x,y,z,yaw:Math.PI/2,car:{speed:0,kind:0,col:0x773333,jackFights:false}});
   test.jack();
   check(test.transfer&&test.driver,'Could not start bridge carjacking');
   const observed=test.driver;
   for(let i=0;i<105;i++){
    render(.05);
    const {x,y,z}=observed.position;
    check(city.crossing(x,z,12.2)===bridge&&Math.abs(y-bridge.heightAt(x))<.55,'Driver stepped off the bridge deck');
   }
   check(p.mode===1&&Math.abs(observed.position.x-x)>5,'Driver did not flee along the bridge');
   return 'Visible driver fled along the actual regional bridge deck';
  }

  const x=p.x+1.94,z=p.z,y=p.y;
  life.nearby.unshift({x,y,z,yaw:0,car:{speed:0,kind:0,col:0x773333,jackFights:false}});
  test.jack();
  check(test.driver&&test.transfer&&p.mode===0,'Driver must appear while the player stays on foot');
  const driverStart=test.driver.position.clone();
  const playerStart=models[0].position.clone().set(p.x,p.y,p.z);
  step(.55);
  check(models[0].position.distanceTo(playerStart)>.2,'Player did not step toward the handle');
  check(test.driver.position.distanceTo(driverStart)<.05,'Driver moved before the player opened the door');
  const handle=models[1].userData.doorGrip(driverStart.clone());
  const hand=models[0].sockets.hands[test.transfer.side<0?0:1].getWorldPosition(handle.clone());
  check(hand.distanceTo(handle)<.25,'Player hand did not follow the opening door');
  step(.5);
  check(p.mode===0&&!p.wanted,'Player seated before the driver was out');
  step(1.35);
  check(p.mode===1&&test.driver&&pursuit.dispatchPending&&!p.wanted,'Takeover or delayed report failed');

  // A fresh patrol can recognize the same vehicle after clearing the wanted level.
  const reportAt=p.stolen.reportedAt,patrols=life.patrols.splice(0);
  const observer={x:p.x,z:p.z+6,y:p.y,yaw:0};
  life.patrols.push(observer);
  pursuit.reset();
  pursuit.update(0,reportAt-.1);
  check(!pursuit.dispatchPending,'Patrol recognized the vehicle before it was reported');
  life.patrols.length=0;
  pursuit.update(0,reportAt);
  check(!pursuit.dispatchPending,'Vehicle was identified without a patrol in sight');
  life.patrols.push(observer);
  const obstacleBeforeRecognition=city.obstacle;
  try{
   city.obstacle=()=>100;
   pursuit.update(0,reportAt);
   check(!pursuit.dispatchPending,'Patrol recognized the vehicle through a wall');
   city.obstacle=()=>-4;
   pursuit.update(0,reportAt);
   check(pursuit.dispatchPending,'Patrol ignored the reported stolen car');
   pursuit.update(.9,reportAt+.9);
   check(p.wanted===1,'Stolen car sighting did not start a pursuit');
  }finally{city.obstacle=obstacleBeforeRecognition;life.patrols.splice(0,1,...patrols)}

  const world=test.world;
  const bay=test.doors.filter(a=>a.kind==='Garage'&&/Motors|Motor Works|Auto|Towing/.test(a.name))
   .map(a=>shiftBay(a,city)).find(Boolean);
  check(bay,'No auto shop for the plate service test');
  const street={x:p.x,y:p.y,z:p.z,yaw:p.yaw};
  const wallet=()=>world.data.cash+world.data.bank;
  Object.assign(p,bay,{vx:0,vz:0,speed:0,grounded:true});
  function buyPlates(){
   const balance=wallet();
   world.repair();
   const service=[...document.querySelectorAll('.rowBtn')].find(row=>row.textContent.includes('Replace license plates'));
   check(service,'Undamaged stolen car could not access the plate service');
   service.click();
   check(wallet()===balance-600&&p.stolen.replacementPlate,'New plates were not applied and charged');
  }
  const shop=world.atShop();
  const wall=city.obstacle;
  life.patrols.push({x:p.x,z:p.z+6,y:p.y,yaw:0});
  try{
   city.obstacle=()=>-4;
   pursuit.update(0,reportAt+1,shop);
   city.obstacle=()=>100; // They lose sight once the car is inside.
   buyPlates();
   for(let i=0;i<200;i++)pursuit.update(.1,reportAt+1+i*.1,shop);
   check(p.wanted===1,'Police abandoned the shop after witnessing entry');
   check(document.querySelector('#pursuitStatus').textContent.includes('waiting outside'),'Waiting police status missing');
   Object.assign(p,street);
   pursuit.update(.1,reportAt+22);
   check(p.wanted===1&&!pursuit.searching,'Pursuit failed to resume after leaving watched shop');

   p.stolen={reportedAt:reportAt};
   Object.assign(p,bay);
   pursuit.update(.1,reportAt+23,shop);
   city.obstacle=()=>-4; // Seeing the bay later cannot turn an unseen entry into a witnessed one.
   buyPlates();
   check(p.wanted===1&&!pursuit.dispatchPending,'An unseen plate change should leave police searching');
   check(pursuit.lastSeen.vehicle?.plate!==p.stolen.replacementPlate,'Police learned an unseen replacement plate');
   for(let i=0;i<250&&p.wanted;i++)pursuit.update(.1,reportAt+23.1+i*.1,shop);
   check(!p.wanted,'Police did not clear the search after losing sight');
  }finally{city.obstacle=wall;life.patrols.pop()}

  Object.assign(p,street);
  life.patrols.push(observer);
  pursuit.update(0,reportAt+49);
  life.patrols.pop();
  check(!pursuit.dispatchPending,'Replacement plates still triggered the old stolen-car report');

  const originalCrossing=city.crossing,originalGround=city.ground,originalLand=city.onLand;
  try{
   city.crossing=(x,z,margin=12.65)=>Math.abs(z)<margin?{heightAt:()=>30}:null;
   city.ground=(x,z)=>Math.abs(z)<12.65?30:-3;
   city.onLand=()=>false;
   check(test.seatFooting(0,11.5,30)===30,'Safe bridge walkway rejected');
   check(test.seatFooting(0,12.5,30)===null,'Bridge edge accepted as footing');
   check(test.seatFooting(0,15,30)===null,'Open air accepted as footing');
  }finally{city.crossing=originalCrossing;city.ground=originalGround;city.onLand=originalLand}

  pursuit.reset();
  const car=pursuit.units[0];
  const t=test.t,obstacle=city.obstacle;
  city.obstacle=()=>-4;
  try{
   pursuit.dispatch({points:10,spot:{...p}});
   Object.assign(car,{x:p.x,z:p.z+5,y:p.y,yaw:0,speed:0});
   car.model.visible=true;car.model.position.set(car.x,car.y,car.z);
   pursuit.update(.3,t);
   car.sees=true;p.speed=5;
   pursuit.drive(car,1/30,t);
   check(!car.parked&&!car.driver?.phase,'Officer exited while the car was moving');
   p.speed=0;
   car.speed=0;
   pursuit.drive(car,1/30,t+.1);
   check(!car.parked&&!car.driver?.phase,'Officer skipped the pull-over warning');
   car.speed=0;
   pursuit.drive(car,1/30,t+1.1);
   const officer=car.driver;
   check(officer?.phase==='exit','Officer stayed in the cruiser after a one-star stop');
   pursuit.footPatrol(1/30,t+2.05);
   const side=p.driverDoorSide(officer.model.position);
   officer.model.position.set(p.x+side*1.94*Math.cos(p.yaw),p.y,p.z+side*1.94*Math.sin(p.yaw));
   pursuit.footPatrol(1/30,t+2.1);
   check(p.mode===1,'Officer pulled player out without opening the door');
   pursuit.footPatrol(1/30,t+2.8);
   check(pursuit.canTakeTicket()&&p.mode===1&&!p.restrained,'Officer skipped the ticket before arrest');
   pursuit.footPatrol(1/30,t+10.8);
   check(p.mode===0&&p.restrained==='Grabbed'&&test.transfer,'Officer did not initiate a pullout');
   step(1);
   check(!escapeCard.hidden&&escapeMeter.max===7&&escapeMeter.value===0,'Police escape meter did not open');
   escapeButton.click();
   check(escapeMeter.value===1,'Police escape button did not update progress');
   step(.22);
   check(escapeMeter.value>0&&escapeMeter.value<1,'Police escape pressure did not drain between taps');
   escapeButton.click();
   for(let i=2;i<8;i++)check(pursuit.resist(),'Grab did not accept resistance');
   check(!p.restrained&&p.health===100,'Resistance did not release the player');

   officer.model.position.set(p.x,p.y,p.z-1.3);p.view=0;
   check(pursuit.punch(test.t)&&officer.hp>0&&officer.hp<officer.maxHP,'One punch should damage the officer without taking them out');
   officer.stun=test.t+4;
   step(3);
   Object.assign(p,{grounded:true});
   pursuit.restrain(test.t,'Stunned',2.55);
   step(.1);
   check(p.restrained==='Stunned'&&!document.querySelector('#policeShock').hidden,'Taser stun or screen effect missing');
   pursuit.reset();
   check(!p.restrained&&document.querySelector('#policeShock').hidden,'Reset left a stun or screen effect');
   Object.assign(p,{mode:1,stolen:null,weaponDrawn:false,speed:0,grounded:true,changingSeat:false});
   pursuit.dispatch({points:22,spot:{...p},offense:pursuit.citations.collision});
   Object.assign(car,{x:p.x,z:p.z+5,y:p.y,yaw:0,speed:0});
   car.model.visible=true;car.model.position.set(car.x,car.y,car.z);
   pursuit.update(.3,test.t);
   const ticketTime=test.t;
   car.sees=true;
   pursuit.drive(car,1/30,ticketTime);
   car.speed=0;
   pursuit.drive(car,1/30,ticketTime+1.1);
   check(car.driver?.phase==='exit','Officer did not exit to issue a citation');
   pursuit.footPatrol(1/30,ticketTime+2.05);
   check(!pursuit.canTakeTicket(),'Citation was offered before the officer reached the window');
   const beforeTicket=wallet();
   for(let frame=1;frame<=150&&!pursuit.canTakeTicket();frame++){
    pursuit.footPatrol(1/30,ticketTime+2.05+frame/30);
   }
   const citation=document.querySelector('#policeCitation');
   check(car.driver.paper.visible&&!citation.hidden&&citation.textContent.includes('Reckless driving')&&citation.textContent.includes('$250'),'Officer did not present the correct paper citation');
   check(pursuit.takeTicket()&&!citation.hidden&&citation.textContent.includes('Citation paid'),'Could not accept the ticket at the window');
   check(p.mode===1&&!p.wanted&&wallet()===Math.max(0,beforeTicket-250),'Citation did not settle the one-star stop');
   check(car.model.visible&&car.driver.model.visible&&car.driver.phase==='back','Paying the ticket removed the officer or cruiser');
   const departureOrigin={x:car.x,z:car.z};
   for(let frame=1;frame<=180;frame++)pursuit.update(1/30,ticketTime+8+frame/30);
   check(car.model.visible&&!car.driver.phase&&Math.hypot(car.x-departureOrigin.x,car.z-departureOrigin.z)>1,'Officer did not return to the cruiser and drive away');
   pursuit.reset();

   function startStop(){
    pursuit.dispatch({points:10,spot:{...p}});
    Object.assign(car,{x:p.x,z:p.z+5,y:p.y,yaw:0,speed:0});
    car.model.visible=true;car.model.position.set(car.x,car.y,car.z);
    const start=test.t;
    pursuit.update(.3,start);
    car.sees=true;car.speed=0;
    pursuit.drive(car,1/30,start+1.1);
    check(car.driver?.phase==='exit','Could not start a traffic stop for the flight test');
    pursuit.footPatrol(1/30,start+2.05);
    return start+2.05;
   }

   const driverPosition={x:p.x,y:p.y,z:p.z};
   const driveOff=startStop();
   p.z-=22;p.speed=8;
   for(let frame=1;frame<=150&&car.parked;frame++)pursuit.footPatrol(1/30,driveOff+frame/30);
   check(!car.parked&&!car.driver.phase,'Officer did not get back in the cruiser after the driver fled');
   const parkedZ=car.z;
   for(let frame=1;frame<=30;frame++)pursuit.update(1/30,driveOff+5+frame/30);
   check(car.z<parkedZ-1,'Cruiser did not pursue the fleeing driver');
   p.speed=0;
   Object.assign(car,{x:p.x,z:p.z+5,speed:0});
   car.model.position.set(car.x,car.y,car.z);
   pursuit.drive(car,1/30,driveOff+7);
   check(car.driver.phase==='exit','Officer did not exit after catching the fleeing driver');
   pursuit.footPatrol(1/30,driveOff+8);
   const arrestSide=p.driverDoorSide(car.driver.model.position);
   car.driver.model.position.set(p.x+arrestSide*1.94*Math.cos(p.yaw),p.y,p.z+arrestSide*1.94*Math.sin(p.yaw));
   pursuit.footPatrol(1/30,driveOff+8.1);
   pursuit.footPatrol(1/30,driveOff+8.8);
   check(p.restrained==='Grabbed'&&!pursuit.canTakeTicket(),'Officer offered another ticket after the driver fled');
   step(1);
   pursuit.reset();

   Object.assign(p,driverPosition,{mode:1,speed:0,grounded:true});
   const runOff=startStop(),runner=car.driver;
   p.mode=0;p.z-=4;
   const initialGap=Math.hypot(p.x-runner.model.position.x,p.z-runner.model.position.z);
   runner.sees=true;
   pursuit.footPatrol(.1,runOff+.1);
   check(runner.phase==='run'&&Math.hypot(p.x-runner.model.position.x,p.z-runner.model.position.z)<initialGap,'Officer did not chase on foot');
   runner.model.position.set(p.x,p.y,p.z+1.2);
   pursuit.footPatrol(1/30,runOff+.2);
   check(p.restrained==='Grabbed','Officer did not try to arrest the fleeing player on foot');
   const arrestScreen=document.querySelector('#arrestScreen'),detain=p.detain;
   let detained=0;
   p.detain=()=>{detained++;pursuit.reset()};
   try{
    pursuit.footPatrol(1/30,runOff+3);
    check(p.cuffing&&!p.cuffed&&arrestScreen.hidden&&!pursuit.resist(),'Officer did not begin handcuffing after the struggle');
    const avatar=models[0],officer=runner.model;
    const cuffTwist=phase=>{
     avatar.userData.update(test.t,0,0,0,p);
     officer.userData.update(test.t,0,0);
     pursuit.poseGrip(avatar,runOff+3+phase);
     return avatar.sockets.chest.rotation.y;
    };
    check(Math.abs(cuffTwist(.12)-cuffTwist(.39))>.1,'Player did not visibly twist during handcuffing');
    for(let frame=1;frame<=27;frame++)pursuit.footPatrol(1/30,runOff+3+frame/30);
    check(p.cuffed,'Cuffing did not finish');
    render(0);
    const cuffs=models[0].sockets.hands.map(hand=>hand.getObjectByName('Police handcuff'));
    check(p.cuffed&&cuffs.every(cuff=>cuff?.visible),'Handcuffs were not visible on both wrists');
    pursuit.footPatrol(1/30,runOff+4.4);
    render(0);
    check(!arrestScreen.hidden&&arrestScreen.textContent==='ARRESTED'&&!detained,'Arrest screen was not shown before custody');
    pursuit.footPatrol(1/30,runOff+6.1);
    render(0);
    check(detained===1&&arrestScreen.hidden&&cuffs.every(cuff=>!cuff.visible),'Arrest did not transition cleanly to custody');
   }finally{p.detain=detain;pursuit.reset()}
   Object.assign(p,driverPosition,{mode:1,speed:0,grounded:true});

   const feet=life.footTargets.splice(0), patrols=life.patrols.splice(0);
   try{
    life.onPedestrianHit(true);
    check(!p.wanted&&!pursuit.dispatchPending,'An unwitnessed fatal collision was reported');
    life.patrols.push({x:p.x,y:p.y,z:p.z+6,yaw:0});
    city.obstacle=()=>100;
    life.onPedestrianHit(true);
    check(!pursuit.dispatchPending,'Police witnessed a fatal collision through a wall');
    city.obstacle=()=>-4;
    life.onPedestrianHit(true);
    check(!p.wanted&&pursuit.dispatchPending,'Police did not report the fatal collision');
    pursuit.update(.9,test.t+.9);
    check(p.wanted===2,'A reported fatal collision did not raise two stars');
   }finally{life.footTargets.splice(0,Infinity,...feet);life.patrols.splice(0,Infinity,...patrols)}
   pursuit.reset();
  }finally{city.obstacle=obstacle}
  Object.assign(p,{...street,mode:0,health:100,grounded:true});
  restart();
  const contestCar=()=>({x:p.x+1.94,y:p.y,z:p.z,yaw:0,car:{speed:0,kind:0,col:0x773333,jackFights:true}});
  const failed=contestCar();
  life.nearby.splice(0,life.nearby.length,failed);
  test.jack();step(1.55);
  check(p.jackGrapple&&p.mode===0&&failed.car.jacking,'Driver did not grapple');
  check(!escapeCard.hidden&&escapeMeter.max===6&&escapeMeter.value===0,'Driver escape meter did not open');
  escapeButton.click();
  step(.32);
  check(escapeMeter.value>0&&escapeMeter.value<1,'Driver escape pressure did not drain between taps');
  step(4.2);
  check(escapeCard.hidden,'Driver escape meter stayed open after timeout');
  check(!p.jackGrapple&&!test.transfer&&p.mode===0&&!failed.car.jacking&&!failed.car.returnAt,'Driver did not take their car back after winning');
  const contested=contestCar();
  life.nearby.splice(0,life.nearby.length,contested);
  test.jack();step(1.55);
  escapeButton.click();
  check(escapeMeter.value===1,'Driver escape button did not update progress');
  for(let i=0;i<6;i++){
   step(.14);
   p.breakDriverGrip();
  }
  step(1.05);
  check(!p.jackGrapple&&p.mode===1&&contested.car.returnAt===Infinity,'Winning the grapple did not complete the takeover');
  return 'Fleeing and fighting drivers, failed and successful grapples, bridge footing, stolen-car recognition, witnessed and unseen plate changes, pull-over warning, window citation, handcuffs and arrest screen before custody, and witness checks for a fatal collision';
 });
 assert.ok(result);
 console.log(result);
};
