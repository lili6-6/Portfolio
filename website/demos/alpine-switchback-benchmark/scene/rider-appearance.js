import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';

const torso = [
  ['pelvis', 297, 0], ['spine_01', 296, .25], ['spine_03', 295, .65],
  ['spine_05', 294, 1], ['neck_01', 230, 1], ['neck_02', 229, 1], ['head', 228, 1],
];
const limbs = [
  [['upperarm_l', 268], ['lowerarm_l', 267], ['hand_l', 266], ['middle_metacarpal_l', 257]],
  [['upperarm_r', 292], ['lowerarm_r', 291], ['hand_r', 290], ['middle_metacarpal_r', 281]],
  [['thigh_l', 5], ['calf_l', 4], ['foot_l', 3], ['ball_l', 2]],
  [['thigh_r', 9], ['calf_r', 8], ['foot_r', 7], ['ball_r', 6]],
];

function skinnedMeshes(root) {
  const meshes = [];
  root.traverse(object => { if (object.isSkinnedMesh) meshes.push(object); });
  return meshes;
}

export async function installRiderAppearance(world, loader) {
  const carrier = world.scene.getObjectByName('rider-relative-offset');
  if (!carrier) throw new Error('UEFN appearance could not locate the rider model');
  const originals = skinnedMeshes(carrier);
  const driver = originals.find(mesh => mesh.skeleton.bones.length === 299);
  if (!driver) throw new Error('UEFN appearance could not locate the source rig');
  const url = new URL('../case-assets/uefn-orange-navy.glb', import.meta.url);
  const { scene: appearance } = await loader.loadAsync(url.href);
  const meshes = skinnedMeshes(appearance);
  if (meshes.length === 0 || meshes.some(mesh => mesh.skeleton.bones.length !== 101)) {
    throw new Error('UEFN appearance requires the 101-joint reference rig');
  }
  appearance.name = 'UEFN Mannequin';
  appearance.userData.assetId = 'uefn-reference/04-orange-navy';
  appearance.rotation.y = Math.PI / 2;
  appearance.updateMatrixWorld(true);

  const driverBones = new Map();
  driver.skeleton.bones.forEach((bone, i) => {
    const index = /__rrnode_(\d+)$/.exec(bone.name)?.[1];
    if (index === undefined) return;
    const bind = driver.skeleton.boneInverses[i].clone().invert();
    driverBones.set(Number(index), {
      bone, position: new Vector3().setFromMatrixPosition(bind),
      rotation: new Quaternion().setFromRotationMatrix(bind.extractRotation(bind)),
    });
  });
  const bound = new Map();
  for (const [name, index] of [...torso, ...limbs.flat()]) {
    const target = appearance.getObjectByName(name), source = driverBones.get(index);
    if (!target?.isBone || !source) throw new Error(`UEFN appearance could not bind ${name}`);
    bound.set(name, { target, source });
  }

  const targetDistance = (a, b) => a.target.getWorldPosition(new Vector3()).distanceTo(b.target.getWorldPosition(new Vector3()));
  const sourceDistance = (a, b) => a.source.position.distanceTo(b.source.position);
  const [thigh, calf, foot] = limbs[2].map(([name]) => bound.get(name));
  appearance.scale.setScalar((sourceDistance(thigh, calf) + sourceDistance(calf, foot)) /
    (targetDistance(thigh, calf) + targetDistance(calf, foot)));
  appearance.updateMatrixWorld(true);

  const x = new Vector3(), y = new Vector3(), z = new Vector3(), basis = new Matrix4();
  const first = new Vector3(), second = new Vector3();
  function frame([left, right, low, high], result) {
    x.copy(left.getWorldPosition(first)).sub(right.getWorldPosition(second)).normalize();
    y.copy(high.getWorldPosition(first)).sub(low.getWorldPosition(second)).normalize();
    z.crossVectors(x, y).normalize();
    y.crossVectors(z, x);
    return result.setFromRotationMatrix(basis.makeBasis(x, y, z));
  }
  const hips = ['thigh_l', 'thigh_r', 'pelvis', 'spine_03'].map(name => bound.get(name));
  const shoulders = ['upperarm_l', 'upperarm_r', 'spine_03', 'neck_01'].map(name => bound.get(name));
  const hipSources = hips.map(binding => binding.source.bone);
  const shoulderSources = shoulders.map(binding => binding.source.bone);
  const restHips = frame(hips.map(binding => binding.target), new Quaternion());
  const restShoulders = frame(shoulders.map(binding => binding.target), new Quaternion());
  const body = torso.map(([name, , blend]) => {
    const { target, source } = bound.get(name);
    const reference = restHips.clone().slerp(restShoulders, blend);
    return { target, source, blend, offset: reference.invert().multiply(target.getWorldQuaternion(new Quaternion())) };
  });
  const chains = limbs.map(names => {
    const [top, middle, end, tip] = names.map(([name]) => bound.get(name));
    const segments = [[top, middle], [middle, end], [end, tip]].map(([from, to]) => {
      const localDirection = from.target.worldToLocal(to.target.getWorldPosition(new Vector3())).normalize();
      const restRotation = from.target.getWorldQuaternion(new Quaternion());
      const sourceDirection = to.source.position.clone().sub(from.source.position).normalize();
      const restDirection = localDirection.clone().applyQuaternion(restRotation);
      const aligned = restRotation.premultiply(new Quaternion().setFromUnitVectors(restDirection, sourceDirection));
      return { ...from, localDirection, offset: from.source.rotation.clone().invert().multiply(aligned) };
    });
    return { segments, tip, leg: names[0][0].startsWith('thigh_'),
      upperLength: targetDistance(top, middle), lowerLength: targetDistance(middle, end) };
  });

  const layers = (originals.find(mesh => mesh.name.includes('UBody')) ?? driver).layers.mask;
  const castShadow = originals.some(mesh => mesh.castShadow);
  for (const mesh of meshes) {
    mesh.layers.mask = layers;
    mesh.frustumCulled = false;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      material.userData.keepCharacterPalette = true;
    }
  }
  const referencePose = appearance.clone(true);
  function cloneReferenceFigure() {
    const figure = referencePose.clone(true);
    const bones = new Map(), skeletons = new Map();
    figure.traverse(node => { if (node.isBone) bones.set(node.name, node); });
    for (const mesh of skinnedMeshes(figure)) {
      const source = mesh.skeleton;
      if (!skeletons.has(source)) {
        const skeleton = source.clone();
        skeleton.bones = source.bones.map(bone => bones.get(bone.name));
        skeletons.set(source, skeleton);
      }
      mesh.bind(skeletons.get(source), mesh.bindMatrix);
    }
    return figure;
  }
  carrier.add(appearance);
  for (const mesh of originals) mesh.visible = false;

  const posedHips = new Quaternion(), posedShoulders = new Quaternion();
  const orientation = new Quaternion(), parentOrientation = new Quaternion(), swing = new Quaternion();
  const start = new Vector3(), mid = new Vector3(), end = new Vector3(), reach = new Vector3(), bend = new Vector3();
  const direction = new Vector3(), currentDirection = new Vector3();
  const sourceHip = new Vector3(), sourceAxis = new Vector3(), kneeForward = new Vector3();
  const filmBend = new Vector3(), inverseBasis = new Quaternion(), filmRotation = new Quaternion();
  const previousBends = new Map(), previousRotations = new Map(), previousPoints = new Map();
  const riderPoint = new Vector3(), pointLag = new Vector3(), toePoint = new Vector3();
  const lastCarrierPos = new Vector3(), curCarrierPos = new Vector3();
  const prevStateIds = new Set(), curStateIds = new Set();
  let lastPrimaryState = null;
  let lastMountState = undefined;
  let lastTransKey = '';
  let blendStartSimTime = -10;
  let blendDuration = 0;
  let blendSoftRate = 11;
  let lastSimTime = null;
  let hasCarrierHistory = false;
  let stabilizeFilm = false, filmSampling = false;
  let beforePose = null, groundSampler = null;
  let priorMount, priorRelocation;
  let landingCompression = 0;

  function clearCaches() {
    previousBends.clear();
    previousRotations.clear();
    previousPoints.clear();
    prevStateIds.clear();
    lastPrimaryState = null;
    lastMountState = undefined;
    lastTransKey = '';
    blendStartSimTime = -10;
    blendDuration = 0;
    lastSimTime = null;
    hasCarrierHistory = false;
  }

  function triggerTransitionWindow(simTime, duration, softRate) {
    const activeRemain = blendStartSimTime + blendDuration - simTime;
    if (activeRemain <= 0) {
      blendStartSimTime = simTime;
      blendDuration = duration;
      blendSoftRate = softRate;
    } else {
      blendDuration = Math.max(blendDuration, (simTime - blendStartSimTime) + duration * 0.75);
      blendSoftRate = Math.min(blendSoftRate, softRate);
    }
  }

  function stabilizeContact(node, point, weight, limit) {
    carrier.worldToLocal(riderPoint.copy(point));
    let previous = previousPoints.get(node);
    if (!previous) {
      previous = riderPoint.clone();
      previousPoints.set(node, previous);
    } else {
      previous.lerp(riderPoint, weight);
      pointLag.copy(previous).sub(riderPoint).clampLength(0, limit);
      previous.copy(riderPoint).add(pointLag);
    }
    carrier.localToWorld(point.copy(previous));
  }
  function rotate(target, worldOrientation) {
    target.quaternion.copy(target.parent.getWorldQuaternion(parentOrientation).invert().multiply(worldOrientation));
    target.updateWorldMatrix(false, false);
  }
  function aim(segment, direction, smoothTwist, weight) {
    segment.source.bone.getWorldQuaternion(orientation).multiply(segment.offset);
    const previous = smoothTwist ? previousRotations.get(segment.target) : undefined;
    if (previous) {
      // Stabilize the bone's twist in the parent frame while keeping its exact aim at the contact.
      segment.target.parent.getWorldQuaternion(filmRotation).multiply(previous).slerp(orientation, weight);
      orientation.copy(filmRotation);
    }
    currentDirection.copy(segment.localDirection).applyQuaternion(orientation);
    orientation.premultiply(swing.setFromUnitVectors(currentDirection, direction));
    rotate(segment.target, orientation);
    if (previous) previous.copy(segment.target.quaternion);
    else if (smoothTwist) previousRotations.set(segment.target, segment.target.quaternion.clone());
  }
  function solve(chain, onFoot, weight, stabilize, mounted, handTarget, gripRotation, transitioning = false, transitionVehicleId = null, inTransitionBlend = false, endWeight = weight) {
    const { segments: [upper, lower, terminal], tip, upperLength, lowerLength, leg } = chain;
    upper.target.getWorldPosition(start);
    if (handTarget) end.copy(handTarget);
    else {
      terminal.source.bone.getWorldPosition(end);
      if (transitioning && leg && groundSampler) {
        tip.source.bone.getWorldPosition(toePoint);
        const floor = groundSampler(toePoint.x, toePoint.z);
        if (floor !== null && end.y - floor < .48) {
          const minToeY = floor + (transitionVehicleId === 'snowmobile' ? .054 : transitionVehicleId === 'snowskate' ? .048 : .024);
          if (toePoint.y < minToeY) end.y += minToeY - toePoint.y;
        }
      }
    }
    // Keep vehicle contacts tightly locked (<= 2.8cm hands, <= 4.5cm feet); allow slightly softer on-foot blends only during clip switches.
    if (mounted) {
      stabilizeContact(terminal.target, end, endWeight, leg ? .045 : .026);
    } else if (!handTarget && inTransitionBlend && !stabilizeFilm) {
      const limit = onFoot ? (leg ? .055 : .09) : (leg ? .038 : .055);
      stabilizeContact(terminal.target, end, endWeight, limit);
    } else if (!handTarget) {
      // Keep previousPoints fresh so entering a transition window has zero snap.
      carrier.worldToLocal(riderPoint.copy(end));
      let previous = previousPoints.get(terminal.target);
      if (previous) previous.copy(riderPoint);
      else previousPoints.set(terminal.target, riderPoint.clone());
    }
    reach.copy(end).sub(start);
    const distance = reach.length();
    if (distance < .0001) return;
    reach.divideScalar(distance);
    const walkingLeg = leg && onFoot;
    if (walkingLeg) {
      upper.source.bone.getWorldPosition(sourceHip);
      sourceAxis.copy(end).sub(sourceHip).normalize();
      lower.source.bone.getWorldPosition(bend).sub(sourceHip);
      bend.addScaledVector(sourceAxis, -bend.dot(sourceAxis));
      bend.addScaledVector(reach, -bend.dot(reach));
      kneeForward.set(0, 0, 1).applyQuaternion(posedHips);
      kneeForward.addScaledVector(reach, -kneeForward.dot(reach)).normalize();
      const strength = MathUtils.smoothstep(bend.length(), .014, .094);
      bend.normalize();
      if (kneeForward.lengthSq() > .5) {
        const alignment = MathUtils.smoothstep(bend.dot(kneeForward), .02, .42);
        bend.lerp(kneeForward, 1 - strength * alignment);
      }
      if (inTransitionBlend) {
        filmBend.copy(bend).applyQuaternion(inverseBasis.copy(posedHips).invert());
        let history = previousBends.get(chain);
        if (!history) {
          history = filmBend.clone();
          previousBends.set(chain, history);
        } else if (filmBend.lengthSq() > .5) {
          history.lerp(filmBend, weight).normalize();
        }
        bend.copy(history).applyQuaternion(posedHips);
        bend.addScaledVector(reach, -bend.dot(reach));
      } else {
        filmBend.copy(bend).applyQuaternion(inverseBasis.copy(posedHips).invert());
        let history = previousBends.get(chain);
        if (history) history.copy(filmBend);
        else previousBends.set(chain, filmBend.clone());
      }
    } else if (stabilize || inTransitionBlend) {
      // Smooth the joint plane (elbow/knee bend) in the torso frame while keeping wrist/ankle locked to exact contact!
      upper.source.bone.getWorldPosition(sourceHip);
      sourceAxis.copy(end).sub(sourceHip).normalize();
      lower.source.bone.getWorldPosition(bend).sub(sourceHip);
      bend.addScaledVector(sourceAxis, -bend.dot(sourceAxis));
      const strength = MathUtils.smoothstep(bend.length(), mounted ? .032 : .015, mounted ? .16 : .12);
      const basis = leg ? posedHips : posedShoulders;
      filmBend.copy(bend).normalize().applyQuaternion(inverseBasis.copy(basis).invert());
      let history = previousBends.get(chain);
      if (!history) {
        history = filmBend.clone();
        previousBends.set(chain, history);
      } else if (filmBend.lengthSq() > .5) {
        history.lerp(filmBend, Math.max(0.25, strength) * weight).normalize();
      }
      bend.copy(history).applyQuaternion(basis);
      bend.addScaledVector(reach, -bend.dot(reach));
    } else if (transitioning) {
      upper.source.bone.getWorldPosition(sourceHip);
      sourceAxis.copy(end).sub(sourceHip).normalize();
      lower.source.bone.getWorldPosition(bend).sub(sourceHip);
      bend.addScaledVector(sourceAxis, -bend.dot(sourceAxis));
      bend.addScaledVector(reach, -bend.dot(reach));
    } else {
      lower.source.bone.getWorldPosition(bend).sub(start);
      bend.addScaledVector(reach, -bend.dot(reach));
    }
    if (bend.lengthSq() < .000001) {
      lower.target.getWorldPosition(bend).sub(start);
      bend.addScaledVector(reach, -bend.dot(reach));
    }
    if (bend.lengthSq() < .000001) {
      bend.set(Number(Math.abs(reach.x) < .9), Number(Math.abs(reach.x) >= .9), 0);
      bend.addScaledVector(reach, -bend.dot(reach));
    }
    bend.normalize();
    const ridingLeg = leg && mounted;
    const maximum = upperLength + lowerLength - (walkingLeg ? .006 : ridingLeg ? .004 : .001);
    let span = MathUtils.clamp(distance, Math.abs(upperLength - lowerLength) + .001, maximum);
    if (walkingLeg || ridingLeg) {
      const zone = walkingLeg ? .045 : .029;
      const transition = Math.max(0, 1 - Math.abs(distance - maximum) / zone);
      span -= zone * transition * transition * .25;
    }
    const along = (upperLength ** 2 - lowerLength ** 2 + span ** 2) / (2 * span);
    mid.copy(start).addScaledVector(reach, along).addScaledVector(bend, Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2)));
    end.copy(start).addScaledVector(reach, span);
    const smoothTwist = mounted || inTransitionBlend;
    aim(upper, direction.copy(mid).sub(start).normalize(), smoothTwist, weight);
    aim(lower, direction.copy(end).sub(mid).normalize(), smoothTwist, weight);
    terminal.source.bone.getWorldQuaternion(orientation).multiply(terminal.offset);
    if (gripRotation) orientation.premultiply(gripRotation);
    rotate(terminal.target, orientation);
    if (smoothTwist && !gripRotation) {
      let prevTerm = previousRotations.get(terminal.target);
      if (!prevTerm) {
        prevTerm = terminal.target.quaternion.clone();
        previousRotations.set(terminal.target, prevTerm);
      } else {
        prevTerm.slerp(filmRotation.copy(terminal.target.quaternion), weight);
        terminal.target.quaternion.copy(prevTerm);
        terminal.target.updateWorldMatrix(false, false);
      }
    }
  }
  const filmHead = bound.get('head').target, filmAxis = new Vector3(), filmHand = new Vector3();
  function applyPose(elapsed = 0, lookYaw = 0, lookPitch = 0) {
    appearance.visible = !world.humanoid.firstPerson;
    if (!filmSampling) beforePose?.(elapsed);
    carrier.updateWorldMatrix(true, true);
    frame(hipSources, posedHips);
    frame(shoulderSources, posedShoulders);
    const pelvis = body[0];
    const sim = world.humanoid.simulation;
    const rider = sim.actors.get('rider');
    const mount = rider?.vehicle?.spec.id;
    const nt = rider?.nativeMountTransition && !rider.nativeMountTransition.approach ? rider.nativeMountTransition : null;
    const transitioning = Boolean(nt);
    const transitionVehicleId = transitioning ? nt.vehicleId : null;
    const onFoot = !mount && !transitioning;
    const mounted = Boolean(mount && mount !== 'skis' && !transitioning);
    const ridingAny = Boolean(mount && !transitioning);

    // Use real simulation elapsed time so headless ticks and render frames stay perfectly in sync.
    const simTime = sim.time;
    const simDt = lastSimTime === null ? elapsed : Math.max(0, simTime - lastSimTime);
    const dt = filmSampling ? MathUtils.clamp(elapsed, 0, .065) : Math.max(simDt, elapsed);
    if (!filmSampling) lastSimTime = simTime;

    carrier.getWorldPosition(curCarrierPos);
    const largeTeleport = hasCarrierHistory && curCarrierPos.distanceTo(lastCarrierPos) > 3.5;
    lastCarrierPos.copy(curCarrierPos);
    hasCarrierHistory = true;

    if (!stabilizeFilm && (largeTeleport || dt > 0.5)) {
      previousBends.clear();
      previousRotations.clear();
      previousPoints.clear();
      priorMount = mount;
      priorRelocation = rider?.teleportRevision;
    } else if (!stabilizeFilm && (mount !== priorMount || rider?.teleportRevision !== priorRelocation)) {
      // Clear local-frame contact caches when switching vehicle/ground frames (prevents stale 1m offsets!),
      // while letting torso & twist smooth briefly through the state handoff.
      previousPoints.clear();
      previousBends.clear();
      priorMount = mount;
      priorRelocation = rider?.teleportRevision;
    }

    // Detect clip/state/mount transitions to smoothly soften torso & limb-plane transitions WITHOUT breaking IK!
    let inTransitionBlend = false;
    let torsoWeight = 1 - Math.exp(-(mounted ? 17 : 24) * MathUtils.clamp(dt, 0, .065));
    let limbWeight = torsoWeight;
    if (!filmSampling && !stabilizeFilm) {
      const liveController = world.humanoid.actors.get('rider')?.gameCharacterController;
      const layers = liveController?.inspectAnimation?.() ?? [];
      let primaryState = null;
      let topWeight = -1;
      let newClipEntered = false;
      curStateIds.clear();
      for (const layer of layers) {
        if (!layer.weight || layer.weight <= 1e-4) continue;
        curStateIds.add(layer.stateId);
        if (!prevStateIds.has(layer.stateId)) newClipEntered = true;
        if (layer.weight > topWeight) {
          topWeight = layer.weight;
          primaryState = layer.stateId;
        }
      }
      const transKey = nt ? `${nt.vehicleId}:${nt.entering ? 'in' : 'out'}` : '';
      const mountChanged = lastMountState !== undefined && mount !== lastMountState;
      const transChanged = lastTransKey !== '' && transKey !== lastTransKey || (lastTransKey === '' && transKey !== '');
      const stateChanged = lastPrimaryState !== null && (newClipEntered || (primaryState && primaryState !== lastPrimaryState));
      if (mountChanged || transChanged) {
        triggerTransitionWindow(simTime, 0.28, 10.5);
      } else if (stateChanged) {
        triggerTransitionWindow(simTime, 0.26, 11.5);
      }
      prevStateIds.clear();
      for (const id of curStateIds) prevStateIds.add(id);
      if (primaryState) lastPrimaryState = primaryState;
      lastMountState = mount;
      lastTransKey = transKey;

      const blendElapsed = simTime - blendStartSimTime;
      if (blendDuration > 0 && blendElapsed >= 0 && blendElapsed < blendDuration) {
        inTransitionBlend = true;
        const p = MathUtils.smoothstep(blendElapsed / blendDuration, 0, 1);
        const torsoRate = MathUtils.lerp(blendSoftRate, ridingAny ? 18 : 28, p);
        const limbRate = MathUtils.lerp(blendSoftRate + 3, ridingAny ? 20 : 32, p);
        const effDt = Math.min(dt, 0.25);
        torsoWeight = 1 - Math.exp(-torsoRate * effDt);
        limbWeight = 1 - Math.exp(-limbRate * effDt);
      }
    }

    const stabilize = stabilizeFilm || mounted || (ridingAny && inTransitionBlend) || (!onFoot && inTransitionBlend);
    const smoothTorso = stabilize || inTransitionBlend;

    // 1. Place pelvis at exact source position (tight contact clamp when mounted; zero world-offset drift!).
    pelvis.source.bone.getWorldPosition(start);
    if (mounted) stabilizeContact(pelvis.target, start, limbWeight, .032);
    start.y -= landingCompression;
    pelvis.target.position.copy(pelvis.target.parent.worldToLocal(start));

    // 2. Smooth torso orientations BEFORE 2-bone IK solve so shoulders/hips flow naturally while hands/feet hit exact grips/pedals!
    for (const { target, blend, offset } of body) {
      orientation.copy(posedHips).slerp(posedShoulders, blend).multiply(offset);
      rotate(target, orientation);
      if (smoothTorso) {
        let previous = previousRotations.get(target);
        if (!previous) {
          previous = target.quaternion.clone();
          previousRotations.set(target, previous);
        } else {
          previous.slerp(filmRotation.copy(target.quaternion), torsoWeight);
        }
        target.quaternion.copy(previous);
        target.updateWorldMatrix(false, false);
      } else {
        let previous = previousRotations.get(target);
        if (previous) previous.copy(target.quaternion);
        else previousRotations.set(target, target.quaternion.clone());
      }
    }
    if (lookYaw || lookPitch) {
      filmHead.getWorldQuaternion(orientation);
      filmAxis.set(0, 1, 0).applyQuaternion(posedHips);
      orientation.premultiply(swing.setFromAxisAngle(filmAxis, lookYaw));
      filmAxis.set(1, 0, 0).applyQuaternion(posedHips);
      orientation.premultiply(swing.setFromAxisAngle(filmAxis, lookPitch));
      rotate(filmHead, orientation);
    }

    // 3. Solve 2-bone IK directly to live vehicle grips / pedals / snow contacts (zero post-IK error!).
    for (const chain of chains) {
      solve(chain, onFoot, limbWeight, stabilize, mounted, undefined, undefined, transitioning, transitionVehicleId, inTransitionBlend, limbWeight);
    }
    appearance.updateMatrixWorld(true);
  }
  applyPose();
  let mountedElapsed = 0;
  const needsFinalSeatPose = () => {
    const rider = world.humanoid.simulation.actors.get('rider');
    const transitioning = Boolean(rider?.nativeMountTransition && !rider.nativeMountTransition.approach);
    return transitioning || Boolean(rider?.vehicle && rider.vehicle.spec.id !== 'skis');
  };
  const stopPose = world.humanoid.onVisualUpdate(elapsed => {
    if (needsFinalSeatPose()) mountedElapsed = Math.min(.25, mountedElapsed + elapsed);
    else if (!filmSampling) applyPose(elapsed);
  });
  const stopReset = world.onReset(() => {
    clearCaches();
    mountedElapsed = 0;
  });
  const before = world.scene.onBeforeRender;
  world.scene.onBeforeRender = function (...args) {
    before.apply(this, args);
    // The native pose fits the rider to the seat, pedals and grips after visual observers.
    if (!filmSampling && needsFinalSeatPose()) applyPose(mountedElapsed);
    mountedElapsed = 0;
  };
  world.onDispose(() => {
    stopPose();
    stopReset();
  });
  return {
    cloneReferenceFigure,
    filmSourceBones: driver.skeleton.bones,
    setFilmSampling(enabled) {
      filmSampling = enabled;
      // Clear any residual root-motion offset on the rider model when entering film playback.
      if (enabled && carrier.parent) carrier.parent.position.set(0, 0, 0);
    },
    drawFilmPose: applyPose,
    placeFilmHand(index, displacement, rotation) {
      const chain = chains[index];
      chain.segments[2].target.getWorldPosition(filmHand).add(displacement);
      frame(shoulderSources, posedShoulders);
      solve(chain, false, 0, true, false, filmHand, rotation);
      // This pass runs after the scene's matrix update. Skinning also needs
      // the new transforms of the fingers and forearm twist bones.
      chain.segments[0].target.updateWorldMatrix(false, true);
    },
    setLandingCompression: meters => { landingCompression = meters; },
    setBeforePose: callback => { beforePose = callback; },
    setGroundSampler: sampler => { groundSampler = sampler; },
    stabilizeFilmPose(enabled) {
      stabilizeFilm = enabled;
      clearCaches();
    },
  };
}
