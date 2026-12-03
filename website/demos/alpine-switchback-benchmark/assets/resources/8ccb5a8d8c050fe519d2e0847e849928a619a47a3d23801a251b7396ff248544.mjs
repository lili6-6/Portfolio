// Package decisions use the SDK's existing fixed clock, motor and animation mixer.
export function createGameCharacterController(instanceId, context) {
  const c=context.configuration, clips=new Set(context.animationClipIds);
  context.object.rotation.y=c.modelYawRadians;
  for(const value of Object.values(c.states))if(!clips.has(value.clip))throw Error('RR_CLIP_MISSING:'+value.clip);
  let state='ground_idle',elapsed=0,grounded=true,jumpHeld=false,crouchHeld=false,disposed=false;
  const change=next=>{if(state!==next){state=next;elapsed=0;}};
  return {ownsAnimation:true,step(frame){
    if(disposed)throw Error('RR_CONTROLLER_DISPOSED:'+instanceId);
    const {actor,input,deltaSeconds:dt}=frame,move=input.movementDirectionWorldXZ??[-input.lateral,input.forward];
    const moving=Math.min(1,Math.hypot(...move))>c.inputDeadzone;
    const newJump=input.jump&&!jumpHeld,newCrouch=!!(input.actions.crouch||input.actions.toggleCrouch)&&!crouchHeld;
    jumpHeld=input.jump;crouchHeld=!!(input.actions.crouch||input.actions.toggleCrouch);
    let requestJump=false,toggleCrouch=false,speed=0,lockInput=false;
    if(!frame.riding){
      if(!grounded&&actor.grounded)change('landing');
      // Keep the contact pose briefly; the rest of this long source take is
      // presentation recovery and must not prevent the next movement or jump.
      lockInput=state==='landing'&&elapsed<c.recovery.landingControlLockSeconds;
      const settling=state==='landing'&&elapsed<c.recovery.landingIdleSeconds&&!moving&&!newJump&&!newCrouch;
      const crouching=actor.stance==='crouch';
      toggleCrouch=newCrouch&&actor.grounded&&!lockInput;
      if(!actor.grounded){
        if(state!=='jump_start'||elapsed>=c.states.jump_start.duration)change('falling');
      }else if(lockInput||settling){speed=0;}
      else if(newJump&&!crouching&&!toggleCrouch){requestJump=true;change('jump_start');}
      else if(crouching){change(moving?'crouch_walk':'crouch_idle');speed=moving?c.speeds.crouch:0;}
      else if(moving){
        // The two-second walking starts/stops do not match a responsive jog or
        // sprint. Let the existing mixer blend directly between locomotion loops.
        change(input.walk?'walking':input.sprint?'running':'jogging');
        speed=c.speeds[input.walk?'walk':input.sprint?'sprint':'jog'];
      }else{
        const coasting=['walking','jogging','running'].includes(state)
          &&Math.hypot(actor.velocityWorldMetersPerSecondXYZ[0],actor.velocityWorldMetersPerSecondXYZ[2])>c.locomotion.stopSpeedThresholdMetersPerSecond;
        if(!coasting)change('ground_idle');
      }
      if(!actor.grounded)speed=moving?c.speeds.air:0;
    }else change('ground_idle');
    grounded=actor.grounded;
    const selected=c.states[state];
    const intent={
      input:{forward:lockInput?0:input.forward,lateral:lockInput?0:input.lateral,sprint:frame.riding?input.sprint:false,walk:input.walk,jump:!!frame.riding&&input.jump,
        actions:{requestJump,jumpIntentOwned:true,clearJumpBuffer:!requestJump,traversalIntentOwned:true,requestTraversal:false,toggleCrouch,roll:false,slide:false,prone:false,climb:false,releaseClimb:false}},
      velocityWorldMetersPerSecondXZ:[move[0]*speed,move[1]*speed],
      // Omit the instantaneous facing override: the SDK motor already turns
      // along resolved input at a bounded rate, using this same actor and clock.
      animation:{stateId:selected.clip,loop:selected.loop}
    };
    elapsed+=dt;return intent;
  },reset(){state='ground_idle';elapsed=0;grounded=true;jumpHeld=crouchHeld=false;},dispose(){disposed=true;}};
}
