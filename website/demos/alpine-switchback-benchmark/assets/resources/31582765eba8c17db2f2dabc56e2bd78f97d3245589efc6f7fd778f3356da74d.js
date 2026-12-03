// Consolidated local candidate: preserve tuned profile evaluators and one SDK animation owner.

const implementation_baseline013=(()=>{
function resolveAnimationStateId(mode,c,phase='mounted',side='left',profileId){
 const p=c.profiles[profileId];if(!c.supportedModes.includes(mode)||!p||p.mode!==mode)return;
 return phase==='mounted'?p.idle:p[phase]?.[side];
}
function getRidingInputProfile(mode,c,profileId){
 const p=c.profiles[profileId];if(p?.poweredWing&&p.mode===mode)return {actions:[['accelerate','KeyW','增加推进需求'],['left','KeyA','左转'],['right','KeyD','右转'],['boost','ShiftLeft','喷气加力'],['boostRight','ShiftRight','喷气加力'],['ascend','Space','上升'],['descend','ControlLeft','下降'],['descendRight','ControlRight','下降'],...p.aerialTricks.map(t=>[t.id,t.code,t.label])].map(([key,code,label])=>({id:'rocketwing.'+key,label,kind:'button',defaultBindings:[code]}))};
 if(p?.sourceControls&&p.mode===mode)return {actions:[['left','KeyA','左转'],['right','KeyD','右转'],['brake','Space','双侧刹车'],['accelerate','KeyW','调整空速']].map(([key,code,label])=>({id:'paraglider.'+key,label,kind:'button',defaultBindings:[code]}))};
 if(p?.skiControls&&p.mode===mode)return {actions:[...(p.tricks??[]).map(t=>({id:t.actionId,label:t.label,kind:'button',defaultBindings:t.keys})),...Object.entries({forward:['KeyW','推滑'],left:['KeyA','左转姿态'],right:['KeyD','右转姿态'],brake:['KeyS','制动']}).map(([id,[code,label]])=>({id:'ski.'+id,label,kind:'button',defaultBindings:[code]}))]};
 if(!p||p.mode!==mode||!p.tricks)return;
 return {actions:p.tricks.map(t=>({id:t.actionId,label:t.label,kind:'button',defaultBindings:t.keys}))};
}
function createGameCharacterRidingModule(instanceId,c){
 let disposed=false,active,seconds=0,previous=new Set(),targetId,hadFlight=false,landingSeconds=0,skiStarting=false,skiElapsed=0,skiWasMoving=false,skiAirborne=false,skiFlightSeconds=0,skiLandingSeconds=0,skiLanding=false,skiLaunched=false,skiRequested=false;
 let wingTarget,wingPhase='ground',wingSeconds=0,wingTrick,wingTrickSeconds=0,wingPrevious=new Set();
 const resetWing=()=>{wingTarget=undefined;wingPhase='ground';wingSeconds=0;wingTrick=undefined;wingTrickSeconds=0;wingPrevious.clear();};
 const clear=()=>{active=undefined;seconds=0;};
 return {step(frame){
  if(disposed)throw Error('RR_RIDING_DISPOSED:'+instanceId);
  const r=frame.riding,p=c.profiles[r.animationProfileId];
  const idle=resolveAnimationStateId(r.mode,c,r.phase,r.approachSide,r.animationProfileId);
  if(!p||!idle){skiAirborne=false;skiFlightSeconds=0;skiLandingSeconds=0;skiLanding=false;skiLaunched=false;skiRequested=false;clear();previous.clear();skiStarting=false;skiElapsed=0;skiWasMoving=false;return {};}
  if(p.snowJump){
   if(targetId!==r.targetId||r.phase!=='mounted'){hadFlight=false;landingSeconds=0;seconds=0;targetId=r.targetId;}
   if(r.target?.grounded===false){hadFlight=true;seconds+=frame.deltaSeconds;landingSeconds=0;return {animation:{stateId:p.snowJump.takeoff,loop:false,timeSeconds:Math.min(seconds,p.snowJump.takeoffSeconds-.001)}};}
   if(hadFlight){landingSeconds+=frame.deltaSeconds;if(landingSeconds<p.snowJump.landingSeconds)return {animation:{stateId:p.snowJump.landing,loop:false,timeSeconds:landingSeconds}};hadFlight=false;seconds=0;}
  }
  if(p.poweredWing){
   if(wingTarget!==r.targetId){resetWing();wingTarget=r.targetId;}
   if(r.phase!=='mounted'){wingPhase='ground';wingSeconds=0;return {animation:{stateId:idle,loop:false,timeSeconds:r.progress*p.transitionSeconds}};}
   const k=frame.input.actions,grounded=r.target?.grounded===true;
   // Start the native body action with propulsion input, before ground contact ends.
   // A moving or airborne wing keeps its flight pose even after W is released.
   const moving=!grounded||(r.target?.speedMetersPerSecond??0)>p.readySpeedMetersPerSecond||k['rocketwing.accelerate']||k['rocketwing.ascend']||frame.input.forward>0;
   if(moving&&(wingPhase==='ground'||wingPhase==='settling'))wingPhase=grounded?'launching':'flight';
   if(!moving&&(wingPhase==='flight'||wingPhase==='launching')){wingPhase='settling';wingSeconds=Math.min(p.launchSeconds,wingSeconds);}
   if(wingPhase==='launching'){
    wingSeconds=Math.min(p.launchSeconds,wingSeconds+frame.deltaSeconds);
    if(wingSeconds<p.launchSeconds)return {animation:{stateId:p.poweredWing.launch,loop:false,timeSeconds:wingSeconds}};
    wingPhase='flight';
   }
   if(wingPhase==='settling'){
    wingSeconds=Math.max(0,wingSeconds-frame.deltaSeconds);
    if(wingSeconds>0)return {animation:{stateId:p.poweredWing.launch,loop:false,timeSeconds:wingSeconds}};
    wingPhase='ground';
   }
   if(wingPhase==='ground')return {animation:{stateId:p.poweredWing.ground,loop:true}};
   wingSeconds=p.launchSeconds;
   const held=new Set(p.aerialTricks.filter(t=>k['rocketwing.'+t.id]).map(t=>t.id));
   const requested=p.aerialTricks.find(t=>held.has(t.id)&&!wingPrevious.has(t.id));wingPrevious=held;
   if(!grounded&&requested&&!wingTrick){wingTrick=requested;wingTrickSeconds=0;}
   if(grounded){wingTrick=undefined;wingTrickSeconds=0;}
   if(wingTrick){wingTrickSeconds+=frame.deltaSeconds;if(wingTrickSeconds<wingTrick.seconds)return {animation:{stateId:wingTrick.stateId,loop:false,timeSeconds:wingTrickSeconds}};wingTrick=undefined;}
   const key=k['rocketwing.descend']||k['rocketwing.descendRight']?'pitchDown':k['rocketwing.ascend']?'pitchUp':k['rocketwing.boost']||k['rocketwing.boostRight']?'boost':k['rocketwing.left']&&!k['rocketwing.right']?'left':k['rocketwing.right']&&!k['rocketwing.left']?'right':'idle';
   return {animation:{stateId:p.poweredWing[key],loop:true}};
  }
  if(p.sourceControls){
   if(targetId!==r.targetId){hadFlight=false;landingSeconds=0;targetId=r.targetId;}
   const grounded=r.target?.grounded===true;if(!grounded){hadFlight=true;landingSeconds=0;}
   if(grounded&&hadFlight){landingSeconds+=frame.deltaSeconds;return {animation:{stateId:p.sourceControls.landing,loop:false,timeSeconds:Math.min(2,landingSeconds)}};}
   const keys=frame.input.actions,key=keys['paraglider.brake']?'brake':keys['paraglider.left']&&!keys['paraglider.right']?'left':keys['paraglider.right']&&!keys['paraglider.left']?'right':keys['paraglider.accelerate']?'accelerate':'idle';
   return {animation:{stateId:p.sourceControls[key],loop:true}};
  }
  const held=new Set((p.tricks??[]).filter(t=>frame.input.actions[t.actionId]).map(t=>t.actionId));
  if(targetId!==r.targetId){skiAirborne=false;skiFlightSeconds=0;skiLandingSeconds=0;skiLanding=false;skiLaunched=false;skiRequested=false;clear();previous.clear();skiStarting=false;skiElapsed=0;skiWasMoving=false;targetId=r.targetId;}
  if(p.skiJump&&r.phase==='mounted'){
   if(r.target?.grounded===false){
    if(!skiAirborne){skiAirborne=true;skiFlightSeconds=0;skiLaunched=skiRequested||frame.input.jump;skiRequested=false;skiLanding=false;}
    skiFlightSeconds+=frame.deltaSeconds;
   }else{
    if(skiAirborne){skiAirborne=false;skiLanding=true;skiLandingSeconds=0;}
    skiRequested=frame.input.jump;
    if(skiLanding)skiLandingSeconds+=frame.deltaSeconds;
   }
  }
  if(r.phase!=='mounted'||r.target?.grounded!==false){clear();previous=held;}
  else{
   const requested=(p.tricks??[]).filter(t=>held.has(t.actionId)&&!previous.has(t.actionId)).at(-1);
   if(requested){active=requested;seconds=0;}
   if(active){
    if(!held.has(active.actionId))clear();
    else seconds=Math.min(active.holdSeconds,seconds+frame.deltaSeconds);
   }
   previous=held;
  }
  if(active){skiStarting=false;skiElapsed=0;return {animation:{stateId:active.stateId,loop:false,timeSeconds:seconds}};}
  if(p.skiJump&&r.phase==='mounted'){
   const j=p.skiJump;
   if(skiAirborne){skiStarting=false;skiElapsed=0;return skiLaunched&&skiFlightSeconds<j.takeoffSeconds
    ?{animation:{stateId:j.takeoff,loop:false,timeSeconds:skiFlightSeconds}}
    :{animation:{stateId:j.air,loop:true,timeSeconds:Math.max(0,skiFlightSeconds-(skiLaunched?j.takeoffSeconds:0))}};}
   if(skiLanding&&skiLandingSeconds<j.landingSeconds)return {animation:{stateId:j.landing,loop:false,timeSeconds:skiLandingSeconds}};
   skiLanding=false;
  }
  if(p.skiControls){
   const k=p.skiControls,moving=(r.target?.speedMetersPerSecond??0)>k.movementThreshold,grounded=r.target?.grounded!==false;
   const forward=frame.input.actions['ski.forward']||frame.input.forward>k.movementThreshold,left=frame.input.actions['ski.left']||frame.input.lateral<-k.turnThreshold,right=frame.input.actions['ski.right']||frame.input.lateral>k.turnThreshold,braking=frame.input.actions['ski.brake']||frame.input.forward<-k.movementThreshold;
   if(r.phase!=='mounted'||!grounded||braking||left||right){skiStarting=false;skiElapsed=0;}
   else if(forward&&!skiWasMoving&&!skiStarting){skiStarting=true;skiElapsed=0;}
   skiWasMoving=moving||forward;
   if(skiStarting){skiElapsed+=frame.deltaSeconds;if(skiElapsed<k.startSeconds)return {animation:{stateId:k.start,loop:false,timeSeconds:skiElapsed}};skiStarting=false;}
   const state=moving&&grounded&&left!==right?(left?k.left:k.right):moving?p.move:idle;
   return {animation:{stateId:state,loop:true}};
  }
  return {animation:{stateId:r.phase==='mounted'&&p.move&&(r.target?.speedMetersPerSecond??Math.abs(frame.input.forward))>.05?p.move:idle,loop:r.phase==='mounted'}};
 },reset(){resetWing();skiAirborne=false;skiFlightSeconds=0;skiLandingSeconds=0;skiLanding=false;skiLaunched=false;skiRequested=false;clear();previous.clear();skiStarting=false;skiElapsed=0;skiWasMoving=false;targetId=undefined;hadFlight=false;landingSeconds=0;},dispose(){disposed=true;resetWing();clear();previous.clear();}};
}


return {resolveAnimationStateId,getRidingInputProfile,createGameCharacterRidingModule};
})();

const implementation_capra=(()=>{
function resolveAnimationStateId(mode,c,phase='mounted',side='left',profileId){
 const p=c.profiles[profileId];if(!c.supportedModes.includes(mode)||!p||p.mode!==mode)return;
 return phase==='mounted'?p.idle:p[phase]?.[side];
}
function getRidingInputProfile(mode,c,profileId){
 const p=c.profiles[profileId];if(p?.poweredWing&&p.mode===mode)return {actions:[['accelerate','KeyW','增加推进需求'],['left','KeyA','左转'],['right','KeyD','右转'],['boost','ShiftLeft','喷气加力'],['boostRight','ShiftRight','喷气加力'],['ascend','Space','上升'],['descend','ControlLeft','下降'],['descendRight','ControlRight','下降'],...p.aerialTricks.map(t=>[t.id,t.code,t.label])].map(([key,code,label])=>({id:'rocketwing.'+key,label,kind:'button',defaultBindings:[code]}))};
 if(p?.sourceControls&&p.mode===mode)return {actions:[['left','KeyA','左转'],['right','KeyD','右转'],['brake','Space','双侧刹车'],['accelerate','KeyW','调整空速']].map(([key,code,label])=>({id:'paraglider.'+key,label,kind:'button',defaultBindings:[code]}))};
 if(p?.skiControls&&p.mode===mode)return {actions:[...(p.tricks??[]).map(t=>({id:t.actionId,label:t.label,kind:'button',defaultBindings:t.keys})),...Object.entries({forward:['KeyW','推滑'],left:['KeyA','左转姿态'],right:['KeyD','右转姿态'],brake:['KeyS','制动']}).map(([id,[code,label]])=>({id:'ski.'+id,label,kind:'button',defaultBindings:[code]}))]};
 if(!p||p.mode!==mode||!p.tricks)return;
 return {actions:p.tricks.map(t=>({id:t.actionId,label:t.label,kind:'button',defaultBindings:t.keys}))};
}
function createGameCharacterRidingModule(instanceId,c){
 let cycleTarget,cycleAir=false,cycleSeconds=0,cycleLanding=0,cycleLanded=false,cycleRequested=false,cycleJumped=false;
 let disposed=false,active,seconds=0,previous=new Set(),targetId,hadFlight=false,landingSeconds=0,skiStarting=false,skiElapsed=0,skiWasMoving=false,skiAirborne=false,skiFlightSeconds=0,skiLandingSeconds=0,skiLanding=false,skiLaunched=false,skiRequested=false;
 let wingTarget,wingPhase='ground',wingSeconds=0,wingTrick,wingTrickSeconds=0,wingPrevious=new Set();
 const resetWing=()=>{wingTarget=undefined;wingPhase='ground';wingSeconds=0;wingTrick=undefined;wingTrickSeconds=0;wingPrevious.clear();};
 const clear=()=>{active=undefined;seconds=0;};
 const instance={step(frame){
  if(disposed)throw Error('RR_RIDING_DISPOSED:'+instanceId);
  const r=frame.riding,p=c.profiles[r.animationProfileId];
  const idle=resolveAnimationStateId(r.mode,c,r.phase,r.approachSide,r.animationProfileId);
  if(!p||!idle){skiAirborne=false;skiFlightSeconds=0;skiLandingSeconds=0;skiLanding=false;skiLaunched=false;skiRequested=false;clear();previous.clear();skiStarting=false;skiElapsed=0;skiWasMoving=false;return {};}
  if(p.snowJump){
   if(targetId!==r.targetId||r.phase!=='mounted'){hadFlight=false;landingSeconds=0;seconds=0;targetId=r.targetId;}
   if(r.target?.grounded===false){hadFlight=true;seconds+=frame.deltaSeconds;landingSeconds=0;return {animation:{stateId:p.snowJump.takeoff,loop:false,timeSeconds:Math.min(seconds,p.snowJump.takeoffSeconds-.001)}};}
   if(hadFlight){landingSeconds+=frame.deltaSeconds;if(landingSeconds<p.snowJump.landingSeconds)return {animation:{stateId:p.snowJump.landing,loop:false,timeSeconds:landingSeconds}};hadFlight=false;seconds=0;}
  }
  if(p.poweredWing){
   if(wingTarget!==r.targetId){resetWing();wingTarget=r.targetId;}
   if(r.phase!=='mounted'){wingPhase='ground';wingSeconds=0;return {animation:{stateId:idle,loop:false,timeSeconds:r.progress*p.transitionSeconds}};}
   const k=frame.input.actions,grounded=r.target?.grounded===true;
   // Start the native body action with propulsion input, before ground contact ends.
   // A moving or airborne wing keeps its flight pose even after W is released.
   const moving=!grounded||(r.target?.speedMetersPerSecond??0)>p.readySpeedMetersPerSecond||k['rocketwing.accelerate']||k['rocketwing.ascend']||frame.input.forward>0;
   if(moving&&(wingPhase==='ground'||wingPhase==='settling'))wingPhase=grounded?'launching':'flight';
   if(!moving&&(wingPhase==='flight'||wingPhase==='launching')){wingPhase='settling';wingSeconds=Math.min(p.launchSeconds,wingSeconds);}
   if(wingPhase==='launching'){
    wingSeconds=Math.min(p.launchSeconds,wingSeconds+frame.deltaSeconds);
    if(wingSeconds<p.launchSeconds)return {animation:{stateId:p.poweredWing.launch,loop:false,timeSeconds:wingSeconds}};
    wingPhase='flight';
   }
   if(wingPhase==='settling'){
    wingSeconds=Math.max(0,wingSeconds-frame.deltaSeconds);
    if(wingSeconds>0)return {animation:{stateId:p.poweredWing.launch,loop:false,timeSeconds:wingSeconds}};
    wingPhase='ground';
   }
   if(wingPhase==='ground')return {animation:{stateId:p.poweredWing.ground,loop:true}};
   wingSeconds=p.launchSeconds;
   const held=new Set(p.aerialTricks.filter(t=>k['rocketwing.'+t.id]).map(t=>t.id));
   const requested=p.aerialTricks.find(t=>held.has(t.id)&&!wingPrevious.has(t.id));wingPrevious=held;
   if(!grounded&&requested&&!wingTrick){wingTrick=requested;wingTrickSeconds=0;}
   if(grounded){wingTrick=undefined;wingTrickSeconds=0;}
   if(wingTrick){wingTrickSeconds+=frame.deltaSeconds;if(wingTrickSeconds<wingTrick.seconds)return {animation:{stateId:wingTrick.stateId,loop:false,timeSeconds:wingTrickSeconds}};wingTrick=undefined;}
   const key=k['rocketwing.descend']||k['rocketwing.descendRight']?'pitchDown':k['rocketwing.ascend']?'pitchUp':k['rocketwing.boost']||k['rocketwing.boostRight']?'boost':k['rocketwing.left']&&!k['rocketwing.right']?'left':k['rocketwing.right']&&!k['rocketwing.left']?'right':'idle';
   return {animation:{stateId:p.poweredWing[key],loop:true}};
  }
  if(p.sourceControls){
   if(targetId!==r.targetId){hadFlight=false;landingSeconds=0;targetId=r.targetId;}
   const grounded=r.target?.grounded===true;if(!grounded){hadFlight=true;landingSeconds=0;}
   if(grounded&&hadFlight){landingSeconds+=frame.deltaSeconds;return {animation:{stateId:p.sourceControls.landing,loop:false,timeSeconds:Math.min(2,landingSeconds)}};}
   const keys=frame.input.actions,key=keys['paraglider.brake']?'brake':keys['paraglider.left']&&!keys['paraglider.right']?'left':keys['paraglider.right']&&!keys['paraglider.left']?'right':keys['paraglider.accelerate']?'accelerate':'idle';
   return {animation:{stateId:p.sourceControls[key],loop:true}};
  }
  if(p.jumpCycle){
   if(cycleTarget!==r.targetId||r.phase!=='mounted'){cycleTarget=r.targetId;cycleAir=false;cycleSeconds=cycleLanding=0;cycleLanded=cycleRequested=cycleJumped=false;}
   else if(r.target?.grounded===false){if(!cycleAir){cycleAir=true;cycleSeconds=0;cycleJumped=cycleRequested||frame.input.jump;cycleRequested=false;cycleLanded=false;}cycleSeconds+=frame.deltaSeconds;}
   else{if(cycleAir){cycleAir=false;cycleLanded=true;cycleLanding=0;}cycleRequested=frame.input.jump;if(cycleLanded)cycleLanding+=frame.deltaSeconds;}
  }
  const held=new Set((p.tricks??[]).filter(t=>frame.input.actions[t.actionId]).map(t=>t.actionId));
  if(targetId!==r.targetId){skiAirborne=false;skiFlightSeconds=0;skiLandingSeconds=0;skiLanding=false;skiLaunched=false;skiRequested=false;clear();previous.clear();skiStarting=false;skiElapsed=0;skiWasMoving=false;targetId=r.targetId;}
  if(p.skiJump&&r.phase==='mounted'){
   if(r.target?.grounded===false){
    if(!skiAirborne){skiAirborne=true;skiFlightSeconds=0;skiLaunched=skiRequested||frame.input.jump;skiRequested=false;skiLanding=false;}
    skiFlightSeconds+=frame.deltaSeconds;
   }else{
    if(skiAirborne){skiAirborne=false;skiLanding=true;skiLandingSeconds=0;}
    skiRequested=frame.input.jump;
    if(skiLanding)skiLandingSeconds+=frame.deltaSeconds;
   }
  }
  if(r.phase!=='mounted'||r.target?.grounded!==false){clear();previous=held;}
  else{
   const requested=(p.tricks??[]).filter(t=>held.has(t.actionId)&&!previous.has(t.actionId)).at(-1);
   if(requested){active=requested;seconds=0;}
   if(active){
    if(!held.has(active.actionId))clear();
    else seconds=Math.min(active.holdSeconds,seconds+frame.deltaSeconds);
   }
   previous=held;
  }
  if(active){skiStarting=false;skiElapsed=0;return {animation:{stateId:active.stateId,loop:false,timeSeconds:seconds}};}
  if(p.jumpCycle&&r.phase==='mounted'){const j=p.jumpCycle;if(cycleAir)return cycleJumped&&cycleSeconds<j.takeoffSeconds?{animation:{stateId:j.takeoff,loop:false,timeSeconds:cycleSeconds}}:{animation:{stateId:j.air,loop:true,timeSeconds:Math.max(0,cycleSeconds-(cycleJumped?j.takeoffSeconds:0))}};if(cycleLanded&&cycleLanding<j.landingSeconds)return {animation:{stateId:j.landing,loop:false,timeSeconds:cycleLanding}};cycleLanded=false;}

  if(p.skiJump&&r.phase==='mounted'){
   const j=p.skiJump;
   if(skiAirborne){skiStarting=false;skiElapsed=0;return skiLaunched&&skiFlightSeconds<j.takeoffSeconds
    ?{animation:{stateId:j.takeoff,loop:false,timeSeconds:skiFlightSeconds}}
    :{animation:{stateId:j.air,loop:true,timeSeconds:Math.max(0,skiFlightSeconds-(skiLaunched?j.takeoffSeconds:0))}};}
   if(skiLanding&&skiLandingSeconds<j.landingSeconds)return {animation:{stateId:j.landing,loop:false,timeSeconds:skiLandingSeconds}};
   skiLanding=false;
  }
  if(p.skiControls){
   const k=p.skiControls,moving=(r.target?.speedMetersPerSecond??0)>k.movementThreshold,grounded=r.target?.grounded!==false;
   const forward=frame.input.actions['ski.forward']||frame.input.forward>k.movementThreshold,left=frame.input.actions['ski.left']||frame.input.lateral<-k.turnThreshold,right=frame.input.actions['ski.right']||frame.input.lateral>k.turnThreshold,braking=frame.input.actions['ski.brake']||frame.input.forward<-k.movementThreshold;
   if(r.phase!=='mounted'||!grounded||braking||left||right){skiStarting=false;skiElapsed=0;}
   else if(forward&&!skiWasMoving&&!skiStarting){skiStarting=true;skiElapsed=0;}
   skiWasMoving=moving||forward;
   if(skiStarting){skiElapsed+=frame.deltaSeconds;if(skiElapsed<k.startSeconds)return {animation:{stateId:k.start,loop:false,timeSeconds:skiElapsed}};skiStarting=false;}
   const state=moving&&grounded&&left!==right?(left?k.left:k.right):moving?p.move:idle;
   return {animation:{stateId:state,loop:true}};
  }
  return {animation:{stateId:r.phase==='mounted'&&p.move&&(r.target?.speedMetersPerSecond??Math.abs(frame.input.forward))>.05?p.move:idle,loop:r.phase==='mounted'}};
 },reset(){cycleTarget=undefined;cycleAir=false;cycleSeconds=cycleLanding=0;cycleLanded=cycleRequested=cycleJumped=false;resetWing();skiAirborne=false;skiFlightSeconds=0;skiLandingSeconds=0;skiLanding=false;skiLaunched=false;skiRequested=false;clear();previous.clear();skiStarting=false;skiElapsed=0;skiWasMoving=false;targetId=undefined;hadFlight=false;landingSeconds=0;},dispose(){disposed=true;resetWing();clear();previous.clear();}};
 return {...instance,step(frame){const out=instance.step(frame),p=c.profiles[frame.riding.animationProfileId];return out.animation&&frame.riding.phase==='mounted'&&p?.animationTransition==='immediate'?{...out,animation:{...out.animation,transition:'immediate'}}:out;}};
}


return {resolveAnimationStateId,getRidingInputProfile,createGameCharacterRidingModule};
})();

const implementation_skateboard=(()=>{
function resolveAnimationStateId(mode,c,phase='mounted',side='left',profileId){
 const p=c.profiles[profileId];if(!c.supportedModes.includes(mode)||!p||p.mode!==mode)return;
 return phase==='mounted'?p.idle:p[phase]?.[side];
}
function getRidingInputProfile(mode,c,profileId){
 const p=c.profiles[profileId];if(!p||p.mode!==mode||!p.tricks)return;
 return {actions:p.tricks.map(t=>({id:t.actionId,label:t.label,kind:'button',defaultBindings:t.keys}))};
}
function createGameCharacterRidingModule(instanceId,c){
 let disposed=false,active,seconds=0,previous=new Set(),targetId;
 let motionKey,motionSeconds=0,previousSpeed,previousPosition;
 let previousGrounded,flightPhase,flightSeconds=0;
 const resetFlight=()=>{previousGrounded=undefined;flightPhase=undefined;flightSeconds=0;};
 // Ground facts select presentation; clips never launch or move the physical board.
 function flight(frame,profile){
  const f=profile.flight,r=frame.riding,grounded=r.target?.grounded!==false;
  if(!f||r.phase!=='mounted'){resetFlight();return;}
  if(!grounded&&previousGrounded!==false){flightPhase=frame.input.jump?'takeoff':'air';flightSeconds=0;}
  else if(grounded&&previousGrounded===false){flightPhase='landing';flightSeconds=0;}
  else flightSeconds+=frame.deltaSeconds;
  previousGrounded=grounded;
  if(flightPhase==='takeoff'&&flightSeconds>=f.takeoffDurationSeconds){flightPhase='air';flightSeconds=0;}
  if(flightPhase==='landing'&&flightSeconds>=f.landingDurationSeconds)flightPhase=undefined;
  if(!grounded&&!flightPhase){flightPhase='air';flightSeconds=0;}
  if(flightPhase)return {stateId:f[flightPhase],loop:flightPhase==='air',timeSeconds:flightPhase==='air'?flightSeconds%f.airDurationSeconds:flightSeconds};
 }
 const clear=()=>{active=undefined;seconds=0;};
 const resetMotion=()=>{motionKey=undefined;motionSeconds=0;previousSpeed=undefined;previousPosition=undefined;};
 function locomotion(frame,profile){
  const c=profile.locomotion,r=frame.riding,dt=frame.deltaSeconds;
  const speed=r.target?.speedMetersPerSecond??0,position=frame.actor.positionWorldMetersXYZ;
  const yaw=frame.actor.facingYawRadians,velocity=frame.actor.velocityWorldMetersPerSecondXYZ;
  let along=velocity[0]*Math.sin(yaw)+velocity[2]*Math.cos(yaw);
  // Some mount adapters attach position without publishing rider velocity. Read
  // committed displacement through the existing ABI rather than guessing from S:
  // S can still be braking a board that physically travels forward.
  if(Math.abs(along)<c.speedDeadzoneMetersPerSecond&&previousPosition&&dt>0)
   along=((position[0]-previousPosition[0])*Math.sin(yaw)+(position[2]-previousPosition[2])*Math.cos(yaw))/dt;
  const deceleration=previousSpeed===undefined||dt<=0?0:(previousSpeed-speed)/dt;
  previousSpeed=speed;previousPosition=[...position];
  const input=frame.input.forward,grounded=r.target?.grounded!==false;
  const braking=grounded&&speed>c.speedDeadzoneMetersPerSecond&&(
   frame.input.walk||frame.input.actions.brake||input*along< -c.inputDeadzone*c.speedDeadzoneMetersPerSecond
   ||deceleration>c.brakeDecelerationMetersPerSecondSquared);
  const direction=along< -c.speedDeadzoneMetersPerSecond?-1:along>c.speedDeadzoneMetersPerSecond?1:Math.sign(input)||1;
  const pushing=grounded&&!braking&&Math.abs(input)>c.inputDeadzone;
  const fast=frame.input.sprint;
  const key=braking?'brake':pushing?'push:'+direction+':'+fast:speed>c.speedDeadzoneMetersPerSecond||!grounded?'coast':'idle';
  if(key!==motionKey){motionKey=key;motionSeconds=0;}else motionSeconds+=dt;
  if(braking)return {stateId:c.brake,loop:false,timeSeconds:c.brakePoseSeconds};
  if(pushing){
   const duration=fast?c.pushFastDurationSeconds:c.pushDurationSeconds,t=motionSeconds%duration;
   // Reverse propulsion reuses the exact paired source with a signed sample rate.
   // The SDK animation owner applies this same time to rider and board.
   return {stateId:fast?c.pushFast:c.push,loop:false,timeSeconds:direction<0?duration-t:t};
  }
  return {stateId:key==='idle'?c.idle:c.coast,loop:true};
 }
 return {step(frame){
  if(disposed)throw Error('RR_RIDING_DISPOSED:'+instanceId);
  const r=frame.riding,p=c.profiles[r.animationProfileId];
  const idle=resolveAnimationStateId(r.mode,c,r.phase,r.approachSide,r.animationProfileId);
  if(!p||!idle){clear();resetMotion();resetFlight();previous.clear();return {};}
  const held=new Set((p.tricks??[]).filter(t=>frame.input.actions[t.actionId]).map(t=>t.actionId));
  if(targetId!==r.targetId){clear();resetMotion();resetFlight();previous.clear();targetId=r.targetId;}
  const flightAnimation=flight(frame,p);
  if(r.phase!=='mounted'||r.target?.grounded!==false){clear();previous=held;}
  else{
   const requested=(p.tricks??[]).filter(t=>held.has(t.actionId)&&!previous.has(t.actionId)).at(-1);
   if(requested){active=requested;seconds=0;}
   if(active){
    if(!held.has(active.actionId))clear();
    else seconds=Math.min(active.holdSeconds,seconds+frame.deltaSeconds);
   }
   previous=held;
  }
  if(active){if(flightPhase==='takeoff')flightPhase='air';resetMotion();return {animation:{stateId:active.stateId,loop:false,timeSeconds:seconds}};}
  if(flightAnimation){resetMotion();return {animation:flightAnimation};}
  if(p.locomotion){
   if(r.phase!=='mounted'){resetMotion();return {animation:{stateId:idle,loop:false}};}
   return {animation:locomotion(frame,p)};
  }
  return {animation:{stateId:r.phase==='mounted'&&p.move&&(r.target?.speedMetersPerSecond??Math.abs(frame.input.forward))>.05?p.move:idle,loop:r.phase==='mounted'}};
 },reset(){clear();resetMotion();resetFlight();previous.clear();targetId=undefined;},dispose(){disposed=true;clear();resetMotion();resetFlight();previous.clear();}};
}

return {resolveAnimationStateId,getRidingInputProfile,createGameCharacterRidingModule};
})();

const implementation_snowskate=(()=>{
function resolveAnimationStateId(mode,c,phase='mounted',side='left',profileId){
 const p=c.profiles[profileId];if(!c.supportedModes.includes(mode)||!p||p.mode!==mode)return;
 return phase==='mounted'?p.idle:p[phase]?.[side];
}
function getRidingInputProfile(mode,c,profileId){
 const p=c.profiles[profileId];if(p?.poweredWing&&p.mode===mode)return {actions:[['left','KeyA','左转'],['right','KeyD','右转'],['boost','ShiftLeft','喷气加力'],['boostRight','ShiftRight','喷气加力'],['brake','ControlLeft','增阻减速'],['brakeRight','ControlRight','增阻减速'],['pitchDown','KeyQ','低头'],['pitchUp','KeyE','抬头']].map(([key,code,label])=>({id:'rocketwing.'+key,label,kind:'button',defaultBindings:[code]}))};
 if(p?.sourceControls&&p.mode===mode)return {actions:[['left','KeyA','左转'],['right','KeyD','右转'],['brake','Space','双侧刹车'],['accelerate','KeyW','调整空速']].map(([key,code,label])=>({id:'paraglider.'+key,label,kind:'button',defaultBindings:[code]}))};
 if(!p||p.mode!==mode||!p.tricks)return;
 return {actions:p.tricks.map(t=>({id:t.actionId,label:t.label,kind:'button',defaultBindings:t.keys}))};
}
function createGameCharacterRidingModule(instanceId,c){
 let disposed=false,active,seconds=0,previous=new Set(),targetId,hadFlight=false,landingSeconds=0;
 const clear=()=>{active=undefined;seconds=0;};
 return {step(frame){
  if(disposed)throw Error('RR_RIDING_DISPOSED:'+instanceId);
  const r=frame.riding,p=c.profiles[r.animationProfileId];
  const idle=resolveAnimationStateId(r.mode,c,r.phase,r.approachSide,r.animationProfileId);
  if(!p||!idle){clear();previous.clear();return {};}
  if(p.snowJump&&r.phase!=='mounted')return {animation:{stateId:idle,loop:false,timeSeconds:(r.progress??0)*(p[r.phase+'Seconds']??1)}};
  if(p.snowJump){
   if(targetId!==r.targetId||r.phase!=='mounted'){hadFlight=false;landingSeconds=0;seconds=0;targetId=r.targetId;}
   if(r.target?.grounded===false){hadFlight=true;seconds+=frame.deltaSeconds;landingSeconds=0;return {animation:{stateId:p.snowJump.takeoff,loop:false,timeSeconds:Math.min(seconds,p.snowJump.takeoffSeconds-.001)}};}
   if(hadFlight){landingSeconds+=frame.deltaSeconds;if(landingSeconds<p.snowJump.landingSeconds)return {animation:{stateId:p.snowJump.landing,loop:false,timeSeconds:landingSeconds}};hadFlight=false;seconds=0;}
  }
  if(p.poweredWing){
   const k=frame.input.actions,key=r.target?.grounded===true?'ground':k['rocketwing.brake']||k['rocketwing.brakeRight']?'brake':k['rocketwing.boost']||k['rocketwing.boostRight']?'boost':k['rocketwing.pitchDown']?'pitchDown':k['rocketwing.pitchUp']?'pitchUp':k['rocketwing.left']&&!k['rocketwing.right']?'left':k['rocketwing.right']&&!k['rocketwing.left']?'right':'idle';
   return {animation:{stateId:p.poweredWing[key],loop:true}};
  }
  if(p.sourceControls){
   if(targetId!==r.targetId){hadFlight=false;landingSeconds=0;targetId=r.targetId;}
   const grounded=r.target?.grounded===true;if(!grounded){hadFlight=true;landingSeconds=0;}
   if(grounded&&hadFlight){landingSeconds+=frame.deltaSeconds;return {animation:{stateId:p.sourceControls.landing,loop:false,timeSeconds:Math.min(2,landingSeconds)}};}
   const keys=frame.input.actions,key=keys['paraglider.brake']?'brake':keys['paraglider.left']&&!keys['paraglider.right']?'left':keys['paraglider.right']&&!keys['paraglider.left']?'right':keys['paraglider.accelerate']?'accelerate':'idle';
   return {animation:{stateId:p.sourceControls[key],loop:true}};
  }
  const held=new Set((p.tricks??[]).filter(t=>frame.input.actions[t.actionId]).map(t=>t.actionId));
  if(targetId!==r.targetId){clear();previous.clear();targetId=r.targetId;}
  if(r.phase!=='mounted'||r.target?.grounded!==false){clear();previous=held;}
  else{
   const requested=(p.tricks??[]).filter(t=>held.has(t.actionId)&&!previous.has(t.actionId)).at(-1);
   if(requested){active=requested;seconds=0;}
   if(active){
    if(!held.has(active.actionId))clear();
    else seconds=Math.min(active.holdSeconds,seconds+frame.deltaSeconds);
   }
   previous=held;
  }
  if(active)return {animation:{stateId:active.stateId,loop:false,timeSeconds:seconds}};
  return {animation:{stateId:r.phase==='mounted'&&p.move&&(r.target?.speedMetersPerSecond??Math.abs(frame.input.forward))>.05?p.move:idle,loop:r.phase==='mounted'}};
 },reset(){clear();previous.clear();targetId=undefined;hadFlight=false;landingSeconds=0;},dispose(){disposed=true;clear();previous.clear();}};
}

return {resolveAnimationStateId,getRidingInputProfile,createGameCharacterRidingModule};
})();

const implementation_paraglider=(()=>{
function resolveAnimationStateId(mode,c,phase='mounted',side='left',profileId){
 const p=c.profiles[profileId];if(!c.supportedModes.includes(mode)||!p||p.mode!==mode)return;
 return phase==='mounted'?p.idle:p[phase]?.[side];
}
function getRidingInputProfile(mode,c,profileId){
 const p=c.profiles[profileId];if(p?.sourceControls&&p.mode===mode)return {actions:[['left','KeyA','左转'],['right','KeyD','右转'],['brake','Space','双侧刹车'],['accelerate','KeyW','调整空速']].map(([key,code,label])=>({id:'paraglider.'+key,label,kind:'button',defaultBindings:[code]}))};
 if(!p||p.mode!==mode||!p.tricks)return;
 return {actions:p.tricks.map(t=>({id:t.actionId,label:t.label,kind:'button',defaultBindings:t.keys}))};
}
function createGameCharacterRidingModule(instanceId,c){
 let disposed=false,active,seconds=0,previous=new Set(),targetId,hadFlight=false,landingSeconds=0,takeoffSeconds=0,lastRidingTick;
 const clear=()=>{active=undefined;seconds=0;};
 return {step(frame){
  if(disposed)throw Error('RR_RIDING_DISPOSED:'+instanceId);
  const r=frame.riding,p=c.profiles[r.animationProfileId];
  const idle=resolveAnimationStateId(r.mode,c,r.phase,r.approachSide,r.animationProfileId);
  if(!p||!idle){clear();previous.clear();targetId=undefined;hadFlight=false;landingSeconds=0;takeoffSeconds=0;lastRidingTick=undefined;return {};}
  if(p.sourceControls){
   // This module is not stepped while on foot. A gap in the existing native
   // fixed-step labels starts a fresh mount, even when a cached rider reuses a target.
   if(targetId!==r.targetId||lastRidingTick!==undefined&&frame.simulationTick>lastRidingTick+1){hadFlight=false;landingSeconds=0;takeoffSeconds=0;targetId=r.targetId;}
   lastRidingTick=frame.simulationTick;
   const grounded=r.target?.grounded===true;
   const airborne=r.target?.grounded===false;
   if(grounded&&hadFlight){
    landingSeconds+=frame.deltaSeconds;
    return {animation:{stateId:p.sourceControls.landing,loop:false,timeSeconds:Math.min(2,landingSeconds)}};
   }
   // The fixed-step rider owner observes physical departure; this clip never moves
   // the vehicle or invents an airborne state while still standing on the ground.
   if(!hadFlight&&grounded){
    takeoffSeconds=frame.input.actions['paraglider.accelerate']
      ?Math.min(p.takeoff.groundRunupPoseSeconds,takeoffSeconds+frame.deltaSeconds):0;
    return {animation:{stateId:p.sourceControls.takeoff,loop:false,timeSeconds:takeoffSeconds}};
   }
   if(airborne){hadFlight=true;landingSeconds=0;}
   if(hadFlight&&takeoffSeconds<p.takeoff.durationSeconds-1e-9){
    takeoffSeconds=Math.min(p.takeoff.durationSeconds,takeoffSeconds+frame.deltaSeconds);
    return {animation:{stateId:p.sourceControls.takeoff,loop:false,timeSeconds:takeoffSeconds}};
   }
   const keys=frame.input.actions,key=keys['paraglider.brake']?'brake':keys['paraglider.left']&&!keys['paraglider.right']?'left':keys['paraglider.right']&&!keys['paraglider.left']?'right':keys['paraglider.accelerate']?'accelerate':'idle';
   return {animation:{stateId:p.sourceControls[key],loop:true}};
  }
  const held=new Set((p.tricks??[]).filter(t=>frame.input.actions[t.actionId]).map(t=>t.actionId));
  if(targetId!==r.targetId){clear();previous.clear();targetId=r.targetId;}
  if(r.phase!=='mounted'||r.target?.grounded!==false){clear();previous=held;}
  else{
   const requested=(p.tricks??[]).filter(t=>held.has(t.actionId)&&!previous.has(t.actionId)).at(-1);
   if(requested){active=requested;seconds=0;}
   if(active){
    if(!held.has(active.actionId))clear();
    else seconds=Math.min(active.holdSeconds,seconds+frame.deltaSeconds);
   }
   previous=held;
  }
  if(active)return {animation:{stateId:active.stateId,loop:false,timeSeconds:seconds}};
  return {animation:{stateId:r.phase==='mounted'&&p.move&&(r.target?.speedMetersPerSecond??Math.abs(frame.input.forward))>.05?p.move:idle,loop:r.phase==='mounted'}};
 },reset(){clear();previous.clear();targetId=undefined;hadFlight=false;landingSeconds=0;takeoffSeconds=0;lastRidingTick=undefined;},dispose(){disposed=true;clear();previous.clear();}};
}

return {resolveAnimationStateId,getRidingInputProfile,createGameCharacterRidingModule};
})();

const implementation_dirtbike=(()=>{
function resolveAnimationStateId(mode,c,phase='mounted',side='left',profileId){
 const p=c.profiles[profileId];if(!c.supportedModes.includes(mode)||!p||p.mode!==mode)return;
 return phase==='mounted'?p.idle:p[phase]?.[side];
}
function getRidingInputProfile(mode,c,profileId){
 const p=c.profiles[profileId];if(p?.poweredWing&&p.mode===mode)return {actions:[['accelerate','KeyW','增加推进需求'],['left','KeyA','左转'],['right','KeyD','右转'],['boost','ShiftLeft','喷气加力'],['boostRight','ShiftRight','喷气加力'],['ascend','Space','上升'],['descend','ControlLeft','下降'],['descendRight','ControlRight','下降'],...p.aerialTricks.map(t=>[t.id,t.code,t.label])].map(([key,code,label])=>({id:'rocketwing.'+key,label,kind:'button',defaultBindings:[code]}))};
 if(p?.sourceControls&&p.mode===mode)return {actions:[['left','KeyA','左转'],['right','KeyD','右转'],['brake','Space','双侧刹车'],['accelerate','KeyW','调整空速']].map(([key,code,label])=>({id:'paraglider.'+key,label,kind:'button',defaultBindings:[code]}))};
 if(p?.skiControls&&p.mode===mode)return {actions:[...(p.tricks??[]).map(t=>({id:t.actionId,label:t.label,kind:'button',defaultBindings:t.keys})),...Object.entries({forward:['KeyW','推滑'],left:['KeyA','左转姿态'],right:['KeyD','右转姿态'],brake:['KeyS','制动']}).map(([id,[code,label]])=>({id:'ski.'+id,label,kind:'button',defaultBindings:[code]}))]};
 if(p?.groundControls&&p.mode===mode)return {actions:[...(p.tricks??[]).map(t=>({id:t.actionId,label:t.label,kind:'button',defaultBindings:t.keys})),...Object.entries({left:['KeyA','左转姿态'],right:['KeyD','右转姿态'],slow:['ControlLeft','制动姿态'],reverse:['KeyS','减速/倒退姿态']}).map(([id,[code,label]])=>({id:'dirtbike.pose.'+id,label,kind:'button',defaultBindings:[code]}))]};
 if(!p||p.mode!==mode||!p.tricks)return;
 return {actions:p.tricks.map(t=>({id:t.actionId,label:t.label,kind:'button',defaultBindings:t.keys}))};
}
function createGameCharacterRidingModule(instanceId,c){
 let groundSteering=0,groundThrottle=0;
 let cycleTarget,cycleAir=false,cycleSeconds=0,cycleLanding=0,cycleLanded=false,cycleRequested=false,cycleJumped=false;
 let disposed=false,active,seconds=0,previous=new Set(),targetId,hadFlight=false,landingSeconds=0,skiStarting=false,skiElapsed=0,skiWasMoving=false,skiAirborne=false,skiFlightSeconds=0,skiLandingSeconds=0,skiLanding=false,skiLaunched=false,skiRequested=false;
 let wingTarget,wingPhase='ground',wingSeconds=0,wingTrick,wingTrickSeconds=0,wingPrevious=new Set();
 const resetWing=()=>{wingTarget=undefined;wingPhase='ground';wingSeconds=0;wingTrick=undefined;wingTrickSeconds=0;wingPrevious.clear();};
 const clear=()=>{active=undefined;seconds=0;};
 const instance={step(frame){
  if(disposed)throw Error('RR_RIDING_DISPOSED:'+instanceId);
  const r=frame.riding,p=c.profiles[r.animationProfileId];
  const idle=resolveAnimationStateId(r.mode,c,r.phase,r.approachSide,r.animationProfileId);
  if(!p||!idle){skiAirborne=false;skiFlightSeconds=0;skiLandingSeconds=0;skiLanding=false;skiLaunched=false;skiRequested=false;clear();previous.clear();skiStarting=false;skiElapsed=0;skiWasMoving=false;return {};}
  if(p.vehicleControls&&r.phase!=='mounted')return {animation:{stateId:idle,loop:false,timeSeconds:r.progress*p.phaseSeconds[r.phase]}};
  if(p.snowJump){
   if(targetId!==r.targetId||r.phase!=='mounted'){hadFlight=false;landingSeconds=0;seconds=0;targetId=r.targetId;}
   if(r.target?.grounded===false){hadFlight=true;seconds+=frame.deltaSeconds;landingSeconds=0;return {animation:{stateId:p.snowJump.takeoff,loop:false,timeSeconds:Math.min(seconds,p.snowJump.takeoffSeconds-.001)}};}
   if(hadFlight){landingSeconds+=frame.deltaSeconds;if(landingSeconds<p.snowJump.landingSeconds)return {animation:{stateId:p.snowJump.landing,loop:false,timeSeconds:landingSeconds}};hadFlight=false;seconds=0;}
  }
  if(p.poweredWing){
   if(wingTarget!==r.targetId){resetWing();wingTarget=r.targetId;}
   if(r.phase!=='mounted'){wingPhase='ground';wingSeconds=0;return {animation:{stateId:idle,loop:false,timeSeconds:r.progress*p.transitionSeconds}};}
   const k=frame.input.actions,grounded=r.target?.grounded===true;
   // Start the native body action with propulsion input, before ground contact ends.
   // A moving or airborne wing keeps its flight pose even after W is released.
   const moving=!grounded||(r.target?.speedMetersPerSecond??0)>p.readySpeedMetersPerSecond||k['rocketwing.accelerate']||k['rocketwing.ascend']||frame.input.forward>0;
   if(moving&&(wingPhase==='ground'||wingPhase==='settling'))wingPhase=grounded?'launching':'flight';
   if(!moving&&(wingPhase==='flight'||wingPhase==='launching')){wingPhase='settling';wingSeconds=Math.min(p.launchSeconds,wingSeconds);}
   if(wingPhase==='launching'){
    wingSeconds=Math.min(p.launchSeconds,wingSeconds+frame.deltaSeconds);
    if(wingSeconds<p.launchSeconds)return {animation:{stateId:p.poweredWing.launch,loop:false,timeSeconds:wingSeconds}};
    wingPhase='flight';
   }
   if(wingPhase==='settling'){
    wingSeconds=Math.max(0,wingSeconds-frame.deltaSeconds);
    if(wingSeconds>0)return {animation:{stateId:p.poweredWing.launch,loop:false,timeSeconds:wingSeconds}};
    wingPhase='ground';
   }
   if(wingPhase==='ground')return {animation:{stateId:p.poweredWing.ground,loop:true}};
   wingSeconds=p.launchSeconds;
   const held=new Set(p.aerialTricks.filter(t=>k['rocketwing.'+t.id]).map(t=>t.id));
   const requested=p.aerialTricks.find(t=>held.has(t.id)&&!wingPrevious.has(t.id));wingPrevious=held;
   if(!grounded&&requested&&!wingTrick){wingTrick=requested;wingTrickSeconds=0;}
   if(grounded){wingTrick=undefined;wingTrickSeconds=0;}
   if(wingTrick){wingTrickSeconds+=frame.deltaSeconds;if(wingTrickSeconds<wingTrick.seconds)return {animation:{stateId:wingTrick.stateId,loop:false,timeSeconds:wingTrickSeconds}};wingTrick=undefined;}
   const key=k['rocketwing.descend']||k['rocketwing.descendRight']?'pitchDown':k['rocketwing.ascend']?'pitchUp':k['rocketwing.boost']||k['rocketwing.boostRight']?'boost':k['rocketwing.left']&&!k['rocketwing.right']?'left':k['rocketwing.right']&&!k['rocketwing.left']?'right':'idle';
   return {animation:{stateId:p.poweredWing[key],loop:true}};
  }
  if(p.sourceControls){
   if(targetId!==r.targetId){hadFlight=false;landingSeconds=0;targetId=r.targetId;}
   const grounded=r.target?.grounded===true;if(!grounded){hadFlight=true;landingSeconds=0;}
   if(grounded&&hadFlight){landingSeconds+=frame.deltaSeconds;return {animation:{stateId:p.sourceControls.landing,loop:false,timeSeconds:Math.min(2,landingSeconds)}};}
   const keys=frame.input.actions,key=keys['paraglider.brake']?'brake':keys['paraglider.left']&&!keys['paraglider.right']?'left':keys['paraglider.right']&&!keys['paraglider.left']?'right':keys['paraglider.accelerate']?'accelerate':'idle';
   return {animation:{stateId:p.sourceControls[key],loop:true}};
  }
  if(p.jumpCycle){
   if(cycleTarget!==r.targetId||r.phase!=='mounted'){cycleTarget=r.targetId;cycleAir=false;cycleSeconds=cycleLanding=0;cycleLanded=cycleRequested=cycleJumped=false;}
   else if(r.target?.grounded===false){if(!cycleAir){cycleAir=true;cycleSeconds=0;cycleJumped=cycleRequested||frame.input.jump;cycleRequested=false;cycleLanded=false;}cycleSeconds+=frame.deltaSeconds;}
   else{if(cycleAir){cycleAir=false;cycleLanded=cycleJumped||cycleSeconds>=(p.jumpCycle.minimumAirSeconds??0);cycleLanding=0;}cycleRequested=frame.input.jump;if(cycleLanded)cycleLanding+=frame.deltaSeconds;}
  }
  const held=new Set((p.tricks??[]).filter(t=>frame.input.actions[t.actionId]).map(t=>t.actionId));
  if(targetId!==r.targetId){skiAirborne=false;skiFlightSeconds=0;skiLandingSeconds=0;skiLanding=false;skiLaunched=false;skiRequested=false;clear();previous.clear();skiStarting=false;skiElapsed=0;skiWasMoving=false;targetId=r.targetId;}
  if(p.skiJump&&r.phase==='mounted'){
   if(r.target?.grounded===false){
    if(!skiAirborne){skiAirborne=true;skiFlightSeconds=0;skiLaunched=skiRequested||frame.input.jump;skiRequested=false;skiLanding=false;}
    skiFlightSeconds+=frame.deltaSeconds;
   }else{
    if(skiAirborne){skiAirborne=false;skiLanding=true;skiLandingSeconds=0;}
    skiRequested=frame.input.jump;
    if(skiLanding)skiLandingSeconds+=frame.deltaSeconds;
   }
  }
  if(r.phase!=='mounted'||r.target?.grounded!==false){clear();previous=held;}
  else{
   const requested=(p.tricks??[]).filter(t=>held.has(t.actionId)&&!previous.has(t.actionId)).at(-1);
   if(requested){active=requested;seconds=0;}
   if(active){
    if(!held.has(active.actionId))clear();
    else seconds=Math.min(active.holdSeconds,seconds+frame.deltaSeconds);
   }
   previous=held;
  }
  if(active){skiStarting=false;skiElapsed=0;return {animation:{stateId:active.stateId,loop:false,timeSeconds:seconds}};}
  if(p.jumpCycle&&r.phase==='mounted'){const j=p.jumpCycle;if(cycleAir&&(cycleJumped||cycleSeconds>=(j.minimumAirSeconds??0)))return cycleJumped&&cycleSeconds<j.takeoffSeconds?{animation:{stateId:j.takeoff,loop:false,timeSeconds:cycleSeconds}}:{animation:{stateId:j.air,loop:true,timeSeconds:Math.max(0,cycleSeconds-(cycleJumped?j.takeoffSeconds:0))}};if(cycleLanded&&cycleLanding<j.landingSeconds)return {animation:{stateId:j.landing,loop:false,timeSeconds:cycleLanding}};cycleLanded=false;}

  if(p.skiJump&&r.phase==='mounted'){
   const j=p.skiJump;
   if(skiAirborne){skiStarting=false;skiElapsed=0;return skiLaunched&&skiFlightSeconds<j.takeoffSeconds
    ?{animation:{stateId:j.takeoff,loop:false,timeSeconds:skiFlightSeconds}}
    :{animation:{stateId:j.air,loop:true,timeSeconds:Math.max(0,skiFlightSeconds-(skiLaunched?j.takeoffSeconds:0))}};}
   if(skiLanding&&skiLandingSeconds<j.landingSeconds)return {animation:{stateId:j.landing,loop:false,timeSeconds:skiLandingSeconds}};
   skiLanding=false;
  }
  if(p.skiControls){
   const k=p.skiControls,moving=(r.target?.speedMetersPerSecond??0)>k.movementThreshold,grounded=r.target?.grounded!==false;
   const forward=frame.input.actions['ski.forward']||frame.input.forward>k.movementThreshold,left=frame.input.actions['ski.left']||frame.input.lateral<-k.turnThreshold,right=frame.input.actions['ski.right']||frame.input.lateral>k.turnThreshold,braking=frame.input.actions['ski.brake']||frame.input.forward<-k.movementThreshold;
   if(r.phase!=='mounted'||!grounded||braking||left||right){skiStarting=false;skiElapsed=0;}
   else if(forward&&!skiWasMoving&&!skiStarting){skiStarting=true;skiElapsed=0;}
   skiWasMoving=moving||forward;
   if(skiStarting){skiElapsed+=frame.deltaSeconds;if(skiElapsed<k.startSeconds)return {animation:{stateId:k.start,loop:false,timeSeconds:skiElapsed}};skiStarting=false;}
   const state=moving&&grounded&&left!==right?(left?k.left:k.right):moving?p.move:idle;
   return {animation:{stateId:state,loop:true}};
  }
  if(p.vehicleControls&&r.phase==='mounted'){
   const k=p.vehicleControls,moving=(r.target?.speedMetersPerSecond??0)>k.movementThreshold,left=frame.input.lateral>k.turnThreshold,right=frame.input.lateral<-k.turnThreshold;
   const signed=r.target?.longitudinalSpeedMetersPerSecond??0;
   const reversing=signed < -k.reverseSpeedThreshold,braking=frame.input.walk||frame.input.forward<-.1&&!reversing;
   const state=!moving?idle:reversing?(left?k.reverseLeft:right?k.reverseRight:k.reverse):braking?k.braking:left?k.left:right?k.right:frame.input.sprint?k.boost:p.move;
   return {animation:{stateId:state??p.move,loop:true}};
  }
  if(p.groundControls&&r.phase==='mounted'){
   const k=p.groundControls,actions=frame.input.actions;
   const target=actions['dirtbike.pose.left']?-1:actions['dirtbike.pose.right']?1:frame.input.lateral;
   groundSteering+=(target-groundSteering)*(1-Math.exp(-frame.deltaSeconds/k.smoothingSeconds));
   const curve=k.steeringPoseBySpeed,speed=Math.abs(r.target?.speedMetersPerSecond??0);let ratio=curve.at(-1)[1];
   for(let i=1;i<curve.length;i++)if(speed<=curve[i][0]){const a=curve[i-1],b=curve[i];ratio=a[1]+(b[1]-a[1])*Math.max(0,(speed-a[0])/(b[0]-a[0]));break;}
   if(Math.abs(groundSteering)>.025)return {animation:{stateId:k.steeringState,loop:false,timeSeconds:k.steeringSeconds*(.5+ratio*groundSteering)}};
   if(actions['dirtbike.pose.brake']||actions['dirtbike.pose.slow']||actions['dirtbike.pose.reverse'])return {animation:{stateId:k.brakeState,loop:false,timeSeconds:k.brakeSeconds*.5}};
   groundThrottle+=(Math.max(0,frame.input.forward)-groundThrottle)*(1-Math.exp(-frame.deltaSeconds/k.smoothingSeconds));
   if(groundThrottle>.025)return {animation:{stateId:p.move,loop:false,timeSeconds:k.throttleSeconds*Math.min(.999,groundThrottle)}};
   return {animation:{stateId:idle,loop:true}};
  }
  return {animation:{stateId:r.phase==='mounted'&&p.move&&(r.target?.speedMetersPerSecond??Math.abs(frame.input.forward))>.05?p.move:idle,loop:r.phase==='mounted'}};
 },reset(){groundSteering=0;groundThrottle=0;cycleTarget=undefined;cycleAir=false;cycleSeconds=cycleLanding=0;cycleLanded=cycleRequested=cycleJumped=false;resetWing();skiAirborne=false;skiFlightSeconds=0;skiLandingSeconds=0;skiLanding=false;skiLaunched=false;skiRequested=false;clear();previous.clear();skiStarting=false;skiElapsed=0;skiWasMoving=false;targetId=undefined;hadFlight=false;landingSeconds=0;},dispose(){disposed=true;resetWing();clear();previous.clear();}};
 return {...instance,step(frame){const out=instance.step(frame),p=c.profiles[frame.riding.animationProfileId];return out.animation&&frame.riding.phase==='mounted'&&p?.animationTransition==='immediate'?{...out,animation:{...out.animation,transition:'immediate'}}:out;}};
}


return {resolveAnimationStateId,getRidingInputProfile,createGameCharacterRidingModule};
})();

const implementation_snowmobile=(()=>{
function resolveAnimationStateId(mode,c,phase='mounted',side='left',profileId){
 const p=c.profiles[profileId];if(!c.supportedModes.includes(mode)||!p||p.mode!==mode)return;
 return phase==='mounted'?p.idle:p[phase]?.[side];
}
function getRidingInputProfile(mode,c,profileId){
 const p=c.profiles[profileId];if(p?.poweredWing&&p.mode===mode)return {actions:[['accelerate','KeyW','增加推进需求'],['left','KeyA','左转'],['right','KeyD','右转'],['boost','ShiftLeft','喷气加力'],['boostRight','ShiftRight','喷气加力'],['ascend','Space','上升'],['descend','ControlLeft','下降'],['descendRight','ControlRight','下降'],...p.aerialTricks.map(t=>[t.id,t.code,t.label])].map(([key,code,label])=>({id:'rocketwing.'+key,label,kind:'button',defaultBindings:[code]}))};
 if(p?.sourceControls&&p.mode===mode)return {actions:[['left','KeyA','左转'],['right','KeyD','右转'],['brake','Space','双侧刹车'],['accelerate','KeyW','调整空速']].map(([key,code,label])=>({id:'paraglider.'+key,label,kind:'button',defaultBindings:[code]}))};
 if(p?.skiControls&&p.mode===mode)return {actions:[...(p.tricks??[]).map(t=>({id:t.actionId,label:t.label,kind:'button',defaultBindings:t.keys})),...Object.entries({forward:['KeyW','推滑'],left:['KeyA','左转姿态'],right:['KeyD','右转姿态'],brake:['KeyS','制动']}).map(([id,[code,label]])=>({id:'ski.'+id,label,kind:'button',defaultBindings:[code]}))]};
 if(p?.groundControls&&p.mode===mode)return {actions:[...(p.tricks??[]).map(t=>({id:t.actionId,label:t.label,kind:'button',defaultBindings:t.keys})),...Object.entries({left:['KeyA','左转姿态'],right:['KeyD','右转姿态'],brake:['Space','制动姿态'],slow:['ControlLeft','制动姿态'],reverse:['KeyS','减速/倒退姿态']}).map(([id,[code,label]])=>({id:'dirtbike.pose.'+id,label,kind:'button',defaultBindings:[code]}))]};
 if(!p||p.mode!==mode||!p.tricks)return;
 return {actions:p.tricks.map(t=>({id:t.actionId,label:t.label,kind:'button',defaultBindings:t.keys}))};
}
function createGameCharacterRidingModule(instanceId,c){
 let groundSteering=0,groundThrottle=0;
 let cycleTarget,cycleAir=false,cycleSeconds=0,cycleLanding=0,cycleLanded=false,cycleRequested=false,cycleJumped=false;
 let disposed=false,active,seconds=0,previous=new Set(),targetId,hadFlight=false,landingSeconds=0,skiStarting=false,skiElapsed=0,skiWasMoving=false,skiAirborne=false,skiFlightSeconds=0,skiLandingSeconds=0,skiLanding=false,skiLaunched=false,skiRequested=false;
 let wingTarget,wingPhase='ground',wingSeconds=0,wingTrick,wingTrickSeconds=0,wingPrevious=new Set();
 const resetWing=()=>{wingTarget=undefined;wingPhase='ground';wingSeconds=0;wingTrick=undefined;wingTrickSeconds=0;wingPrevious.clear();};
 const clear=()=>{active=undefined;seconds=0;};
 const instance={step(frame){
  if(disposed)throw Error('RR_RIDING_DISPOSED:'+instanceId);
  const r=frame.riding,p=c.profiles[r.animationProfileId];
  const idle=resolveAnimationStateId(r.mode,c,r.phase,r.approachSide,r.animationProfileId);
  if(!p||!idle){skiAirborne=false;skiFlightSeconds=0;skiLandingSeconds=0;skiLanding=false;skiLaunched=false;skiRequested=false;clear();previous.clear();skiStarting=false;skiElapsed=0;skiWasMoving=false;return {};}
  if(p.vehicleControls&&r.phase!=='mounted')return {animation:{stateId:idle,loop:false,timeSeconds:r.progress*p.phaseSeconds[r.phase]}};
  if(p.snowJump){
   if(targetId!==r.targetId||r.phase!=='mounted'){hadFlight=false;landingSeconds=0;seconds=0;targetId=r.targetId;}
   if(r.target?.grounded===false){hadFlight=true;seconds+=frame.deltaSeconds;landingSeconds=0;return {animation:{stateId:p.snowJump.takeoff,loop:false,timeSeconds:Math.min(seconds,p.snowJump.takeoffSeconds-.001)}};}
   if(hadFlight){landingSeconds+=frame.deltaSeconds;if(landingSeconds<p.snowJump.landingSeconds)return {animation:{stateId:p.snowJump.landing,loop:false,timeSeconds:landingSeconds}};hadFlight=false;seconds=0;}
  }
  if(p.poweredWing){
   if(wingTarget!==r.targetId){resetWing();wingTarget=r.targetId;}
   if(r.phase!=='mounted'){wingPhase='ground';wingSeconds=0;return {animation:{stateId:idle,loop:false,timeSeconds:r.progress*p.transitionSeconds}};}
   const k=frame.input.actions,grounded=r.target?.grounded===true;
   // Start the native body action with propulsion input, before ground contact ends.
   // A moving or airborne wing keeps its flight pose even after W is released.
   const moving=!grounded||(r.target?.speedMetersPerSecond??0)>p.readySpeedMetersPerSecond||k['rocketwing.accelerate']||k['rocketwing.ascend']||frame.input.forward>0;
   if(moving&&(wingPhase==='ground'||wingPhase==='settling'))wingPhase=grounded?'launching':'flight';
   if(!moving&&(wingPhase==='flight'||wingPhase==='launching')){wingPhase='settling';wingSeconds=Math.min(p.launchSeconds,wingSeconds);}
   if(wingPhase==='launching'){
    wingSeconds=Math.min(p.launchSeconds,wingSeconds+frame.deltaSeconds);
    if(wingSeconds<p.launchSeconds)return {animation:{stateId:p.poweredWing.launch,loop:false,timeSeconds:wingSeconds}};
    wingPhase='flight';
   }
   if(wingPhase==='settling'){
    wingSeconds=Math.max(0,wingSeconds-frame.deltaSeconds);
    if(wingSeconds>0)return {animation:{stateId:p.poweredWing.launch,loop:false,timeSeconds:wingSeconds}};
    wingPhase='ground';
   }
   if(wingPhase==='ground')return {animation:{stateId:p.poweredWing.ground,loop:true}};
   wingSeconds=p.launchSeconds;
   const held=new Set(p.aerialTricks.filter(t=>k['rocketwing.'+t.id]).map(t=>t.id));
   const requested=p.aerialTricks.find(t=>held.has(t.id)&&!wingPrevious.has(t.id));wingPrevious=held;
   if(!grounded&&requested&&!wingTrick){wingTrick=requested;wingTrickSeconds=0;}
   if(grounded){wingTrick=undefined;wingTrickSeconds=0;}
   if(wingTrick){wingTrickSeconds+=frame.deltaSeconds;if(wingTrickSeconds<wingTrick.seconds)return {animation:{stateId:wingTrick.stateId,loop:false,timeSeconds:wingTrickSeconds}};wingTrick=undefined;}
   const key=k['rocketwing.descend']||k['rocketwing.descendRight']?'pitchDown':k['rocketwing.ascend']?'pitchUp':k['rocketwing.boost']||k['rocketwing.boostRight']?'boost':k['rocketwing.left']&&!k['rocketwing.right']?'left':k['rocketwing.right']&&!k['rocketwing.left']?'right':'idle';
   return {animation:{stateId:p.poweredWing[key],loop:true}};
  }
  if(p.sourceControls){
   if(targetId!==r.targetId){hadFlight=false;landingSeconds=0;targetId=r.targetId;}
   const grounded=r.target?.grounded===true;if(!grounded){hadFlight=true;landingSeconds=0;}
   if(grounded&&hadFlight){landingSeconds+=frame.deltaSeconds;return {animation:{stateId:p.sourceControls.landing,loop:false,timeSeconds:Math.min(2,landingSeconds)}};}
   const keys=frame.input.actions,key=keys['paraglider.brake']?'brake':keys['paraglider.left']&&!keys['paraglider.right']?'left':keys['paraglider.right']&&!keys['paraglider.left']?'right':keys['paraglider.accelerate']?'accelerate':'idle';
   return {animation:{stateId:p.sourceControls[key],loop:true}};
  }
  if(p.jumpCycle){
   if(cycleTarget!==r.targetId||r.phase!=='mounted'){cycleTarget=r.targetId;cycleAir=false;cycleSeconds=cycleLanding=0;cycleLanded=cycleRequested=cycleJumped=false;}
   else if(r.target?.grounded===false){if(!cycleAir){cycleAir=true;cycleSeconds=0;cycleJumped=cycleRequested||frame.input.jump;cycleRequested=false;cycleLanded=false;}cycleSeconds+=frame.deltaSeconds;}
   else{if(cycleAir){cycleAir=false;cycleLanded=cycleJumped||cycleSeconds>=(p.jumpCycle.minimumAirSeconds??0);cycleLanding=0;}cycleRequested=frame.input.jump;if(cycleLanded)cycleLanding+=frame.deltaSeconds;}
  }
  const held=new Set((p.tricks??[]).filter(t=>frame.input.actions[t.actionId]).map(t=>t.actionId));
  if(targetId!==r.targetId){skiAirborne=false;skiFlightSeconds=0;skiLandingSeconds=0;skiLanding=false;skiLaunched=false;skiRequested=false;clear();previous.clear();skiStarting=false;skiElapsed=0;skiWasMoving=false;targetId=r.targetId;}
  if(p.skiJump&&r.phase==='mounted'){
   if(r.target?.grounded===false){
    if(!skiAirborne){skiAirborne=true;skiFlightSeconds=0;skiLaunched=skiRequested||frame.input.jump;skiRequested=false;skiLanding=false;}
    skiFlightSeconds+=frame.deltaSeconds;
   }else{
    if(skiAirborne){skiAirborne=false;skiLanding=true;skiLandingSeconds=0;}
    skiRequested=frame.input.jump;
    if(skiLanding)skiLandingSeconds+=frame.deltaSeconds;
   }
  }
  if(r.phase!=='mounted'||r.target?.grounded!==false){clear();previous=held;}
  else{
   const requested=(p.tricks??[]).filter(t=>held.has(t.actionId)&&!previous.has(t.actionId)).at(-1);
   if(requested){active=requested;seconds=0;}
   if(active){
    if(!held.has(active.actionId))clear();
    else seconds=Math.min(active.holdSeconds,seconds+frame.deltaSeconds);
   }
   previous=held;
  }
  if(active){skiStarting=false;skiElapsed=0;return {animation:{stateId:active.stateId,loop:false,timeSeconds:seconds}};}
  if(p.jumpCycle&&r.phase==='mounted'){const j=p.jumpCycle;if(cycleAir&&(cycleJumped||cycleSeconds>=(j.minimumAirSeconds??0)))return cycleJumped&&cycleSeconds<j.takeoffSeconds?{animation:{stateId:j.takeoff,loop:false,timeSeconds:cycleSeconds}}:{animation:{stateId:j.air,loop:true,timeSeconds:Math.max(0,cycleSeconds-(cycleJumped?j.takeoffSeconds:0))}};if(cycleLanded&&cycleLanding<j.landingSeconds)return {animation:{stateId:j.landing,loop:false,timeSeconds:cycleLanding}};cycleLanded=false;}

  if(p.skiJump&&r.phase==='mounted'){
   const j=p.skiJump;
   if(skiAirborne){skiStarting=false;skiElapsed=0;return skiLaunched&&skiFlightSeconds<j.takeoffSeconds
    ?{animation:{stateId:j.takeoff,loop:false,timeSeconds:skiFlightSeconds}}
    :{animation:{stateId:j.air,loop:true,timeSeconds:Math.max(0,skiFlightSeconds-(skiLaunched?j.takeoffSeconds:0))}};}
   if(skiLanding&&skiLandingSeconds<j.landingSeconds)return {animation:{stateId:j.landing,loop:false,timeSeconds:skiLandingSeconds}};
   skiLanding=false;
  }
  if(p.skiControls){
   const k=p.skiControls,moving=(r.target?.speedMetersPerSecond??0)>k.movementThreshold,grounded=r.target?.grounded!==false;
   const forward=frame.input.actions['ski.forward']||frame.input.forward>k.movementThreshold,left=frame.input.actions['ski.left']||frame.input.lateral<-k.turnThreshold,right=frame.input.actions['ski.right']||frame.input.lateral>k.turnThreshold,braking=frame.input.actions['ski.brake']||frame.input.forward<-k.movementThreshold;
   if(r.phase!=='mounted'||!grounded||braking||left||right){skiStarting=false;skiElapsed=0;}
   else if(forward&&!skiWasMoving&&!skiStarting){skiStarting=true;skiElapsed=0;}
   skiWasMoving=moving||forward;
   if(skiStarting){skiElapsed+=frame.deltaSeconds;if(skiElapsed<k.startSeconds)return {animation:{stateId:k.start,loop:false,timeSeconds:skiElapsed}};skiStarting=false;}
   const state=moving&&grounded&&left!==right?(left?k.left:k.right):moving?p.move:idle;
   return {animation:{stateId:state,loop:true}};
  }
  if(p.vehicleControls&&r.phase==='mounted'){
   const k=p.vehicleControls,moving=(r.target?.speedMetersPerSecond??0)>k.movementThreshold,left=frame.input.lateral<-k.turnThreshold,right=frame.input.lateral>k.turnThreshold;
   const signed=r.target?.longitudinalSpeedMetersPerSecond??0;
   const reversing=signed < -k.reverseSpeedThreshold,braking=frame.input.walk||frame.input.forward<-.1&&!reversing;
   const state=!moving?idle:reversing?(left?k.reverseLeft:right?k.reverseRight:k.reverse):braking?k.braking:left?k.left:right?k.right:frame.input.sprint?k.boost:p.move;
   return {animation:{stateId:state??p.move,loop:true}};
  }
  if(p.groundControls&&r.phase==='mounted'){
   const k=p.groundControls,actions=frame.input.actions;
   const target=actions['dirtbike.pose.left']?-1:actions['dirtbike.pose.right']?1:frame.input.lateral;
   groundSteering+=(target-groundSteering)*(1-Math.exp(-frame.deltaSeconds/k.smoothingSeconds));
   const curve=k.steeringPoseBySpeed,speed=Math.abs(r.target?.speedMetersPerSecond??0);let ratio=curve.at(-1)[1];
   for(let i=1;i<curve.length;i++)if(speed<=curve[i][0]){const a=curve[i-1],b=curve[i];ratio=a[1]+(b[1]-a[1])*Math.max(0,(speed-a[0])/(b[0]-a[0]));break;}
   if(Math.abs(groundSteering)>.025)return {animation:{stateId:k.steeringState,loop:false,timeSeconds:k.steeringSeconds*(.5+ratio*groundSteering)}};
   if(actions['dirtbike.pose.brake']||actions['dirtbike.pose.slow']||actions['dirtbike.pose.reverse'])return {animation:{stateId:k.brakeState,loop:false,timeSeconds:k.brakeSeconds*.5}};
   groundThrottle+=(Math.max(0,frame.input.forward)-groundThrottle)*(1-Math.exp(-frame.deltaSeconds/k.smoothingSeconds));
   if(groundThrottle>.025)return {animation:{stateId:p.move,loop:false,timeSeconds:k.throttleSeconds*Math.min(.999,groundThrottle)}};
   return {animation:{stateId:idle,loop:true}};
  }
  return {animation:{stateId:r.phase==='mounted'&&p.move&&(r.target?.speedMetersPerSecond??Math.abs(frame.input.forward))>.05?p.move:idle,loop:r.phase==='mounted'}};
 },reset(){groundSteering=0;groundThrottle=0;cycleTarget=undefined;cycleAir=false;cycleSeconds=cycleLanding=0;cycleLanded=cycleRequested=cycleJumped=false;resetWing();skiAirborne=false;skiFlightSeconds=0;skiLandingSeconds=0;skiLanding=false;skiLaunched=false;skiRequested=false;clear();previous.clear();skiStarting=false;skiElapsed=0;skiWasMoving=false;targetId=undefined;hadFlight=false;landingSeconds=0;},dispose(){disposed=true;resetWing();clear();previous.clear();}};
 return {...instance,step(frame){const out=instance.step(frame),p=c.profiles[frame.riding.animationProfileId];return out.animation&&frame.riding.phase==='mounted'&&p?.animationTransition==='immediate'?{...out,animation:{...out.animation,transition:'immediate'}}:out;}};
}


return {resolveAnimationStateId,getRidingInputProfile,createGameCharacterRidingModule};
})();

const implementations={"bike":implementation_capra,"skateboard":implementation_skateboard,"snowboard":implementation_baseline013,"ski":implementation_baseline013,"snowskate":implementation_snowskate,"hoverboard":implementation_baseline013,"rocket-wing":implementation_baseline013,"paraglider":implementation_paraglider,"dirtbike":implementation_dirtbike,"snowmobile":implementation_snowmobile};


export function resolveAnimationStateId(mode,configuration,phase='mounted',side='left',profileId){
 return implementations[profileId]?.resolveAnimationStateId(mode,configuration,phase,side,profileId);
}
export function getRidingInputProfile(mode,configuration,profileId){
 return implementations[profileId]?.getRidingInputProfile(mode,configuration,profileId);
}
export function createGameCharacterRidingModule(instanceId,configuration){
 let activeProfile,active,disposed=false;
 return {
  step(frame){
   if(disposed)throw Error('RR_RIDING_DISPOSED:'+instanceId);
   const profile=frame.riding.animationProfileId;
   if(profile!==activeProfile){
    active?.dispose();activeProfile=profile;
    active=implementations[profile]?.createGameCharacterRidingModule(instanceId,configuration);
   }
   return active?.step(frame)??{};
  },
  reset(){active?.reset();},
  dispose(){if(!disposed){disposed=true;active?.dispose();active=undefined;}}
 };
}
