import { MathUtils, Quaternion, Vector3 } from 'three';

const STAND_IDLE_STATE = 'rr-ground-idle:ID05_PS00_male_STAND_IDLE';
const SAMPLE_STEPS = 64;
const KEYFRAME_STRIDE = 2;
const HOVERBOARD_REF_DROP_Y = -0.90;

const VEHICLE_TRANSITION_CLIPS = {
  capra: {
    entering: 'rr-capra-native-enter:bike-mount-normalized-f',
    exiting: 'rr-capra-native-exit:bike-dismount-normalized-f',
    minSideX: 0.88,
  },
  dirtbike: {
    entering: 'rr-capra-native-enter:bike-mount-normalized-f',
    exiting: 'rr-capra-native-exit:bike-dismount-normalized-f',
    minSideX: 0.88,
  },
  snowmobile: {
    entering: 'rr-snowmobile-entering:RR_SNOWMOBILE_SHARED_ENTERING',
    exiting: 'rr-snowmobile-exiting:RR_SNOWMOBILE_SHARED_EXITING',
    minSideX: 1.20,
  },
  hoverboard: {
    entering: 'rr-hoverboard-entering:RR_HOVERBOARD_ENTERING',
    exiting: 'rr-hoverboard-exiting:RR_HOVERBOARD_EXITING',
    locomotionReconstruct: true,
    enterRunX: 0.14,
    minSideXExit: 0.54,
  },
  snowskate: {
    entering: 'rr-snowskate-enter:worldkit.snowskate.enter',
    exiting: 'rr-snowskate-exit:worldkit.snowskate.exit',
    locomotionReconstruct: true,
    enterStandX: 0.22,
    enterStandZ: -1.04,
    minSideXExit: 0.58,
  },
  rocketwing: {
    entering: 'rr-rocketwing-entering:RR_ROCKETWING_ENTERING',
    exiting: 'rr-rocketwing-exiting:RR_ROCKETWING_EXITING',
    minFrontZ: 1.58,
  },
};

function samplePathPoint(path, progress, target) {
  const u = MathUtils.clamp(progress, 0, 1);
  let index = 1;
  while (index < path.length - 1 && path[index].atNormalized < u) index++;
  const a = path[index - 1];
  const b = path[index];
  const span = b.atNormalized - a.atNormalized;
  const mix = span > 1e-8 ? (u - a.atNormalized) / span : 0;
  const pa = a.positionMetersXYZ ?? a.position;
  const pb = b.positionMetersXYZ ?? b.position;
  return target.set(
    MathUtils.lerp(pa[0], pb[0], mix),
    MathUtils.lerp(pa[1], pb[1], mix),
    MathUtils.lerp(pa[2], pb[2], mix),
  );
}

function sampleSeries(samples, progress, target) {
  const scaled = MathUtils.clamp(progress, 0, 1) * (samples.length - 1);
  const low = Math.floor(scaled);
  const high = Math.min(samples.length - 1, low + 1);
  return target.copy(samples[low]).lerp(samples[high], scaled - low);
}

function saveHierarchy(root) {
  const saved = [];
  root.traverse(node => {
    saved.push({
      node,
      position: node.position.clone(),
      rotation: node.rotation.clone(),
      quaternion: node.quaternion.clone(),
      scale: node.scale.clone(),
    });
  });
  return saved;
}

function restoreHierarchy(saved) {
  for (const entry of saved) {
    entry.node.position.copy(entry.position);
    entry.node.quaternion.copy(entry.quaternion);
    entry.node.rotation.copy(entry.rotation);
    entry.node.scale.copy(entry.scale);
  }
  if (saved[0]) saved[0].node.updateWorldMatrix(true, true);
}

// Smooth snow-glide profile when rider kick-pushes the snowskate at u=0.41 and jumps onto it at u=0.90..0.94.
function boardMountGlideFrac(vehicleId, u) {
  if (vehicleId !== 'snowskate') return 0;
  const start = 0.41;
  const end = 0.94;
  if (u <= start) return 0;
  if (u >= end) return 1;
  const s = (u - start) / (end - start);
  const launchRamp = MathUtils.smoothstep(s, 0, 0.14);
  const snowDecel = 1 - Math.pow(1 - s, 1.85);
  return launchRamp * snowDecel;
}

function hoverboardRiseFrac(u, entering) {
  return entering
    ? MathUtils.smoothstep(u, 0.56, 0.86)
    : 1 - MathUtils.smoothstep(u, 0.02, 0.28);
}

// Per-frame skeletal propulsion step Δ(pelvis - stanceFoot) in XZ, invariant to arbitrary clip root offsets.
function computeStanceStepXZ(prev, cur) {
  const prevLy = Math.min(prev.fl.y, prev.bl.y);
  const curLy = Math.min(cur.fl.y, cur.bl.y);
  const prevRy = Math.min(prev.fr.y, prev.br.y);
  const curRy = Math.min(cur.fr.y, cur.br.y);
  const lyMid = 0.5 * (prevLy + curLy);
  const ryMid = 0.5 * (prevRy + curRy);
  const wL = MathUtils.clamp(0.5 + (ryMid - lyMid) / 0.05, 0, 1);
  const wR = 1 - wL;

  const prevLx = MathUtils.lerp(prev.fl.x, prev.bl.x, 0.35);
  const curLx = MathUtils.lerp(cur.fl.x, cur.bl.x, 0.35);
  const prevLz = MathUtils.lerp(prev.fl.z, prev.bl.z, 0.35);
  const curLz = MathUtils.lerp(cur.fl.z, cur.bl.z, 0.35);

  const prevRx = MathUtils.lerp(prev.fr.x, prev.br.x, 0.35);
  const curRx = MathUtils.lerp(cur.fr.x, cur.br.x, 0.35);
  const prevRz = MathUtils.lerp(prev.fr.z, prev.br.z, 0.35);
  const curRz = MathUtils.lerp(cur.fr.z, cur.br.z, 0.35);

  const dFootX = wL * (curLx - prevLx) + wR * (curRx - prevRx);
  const dFootZ = wL * (curLz - prevLz) + wR * (curRz - prevRz);
  return {
    dx: (cur.p.x - prev.p.x) - dFootX,
    dz: (cur.p.z - prev.p.z) - dFootZ,
    stanceFootY: Math.min(curLy, curRy),
  };
}

function reconstructHoverboardTransition(frames, origMountPos, standPelvis, entering, cfg) {
  const n = frames.length - 1;
  const targetPelvis = new Array(frames.length);
  const baseRootY = new Array(frames.length);

  if (entering) {
    // Anchor u >= 0.82 on the hoverboard deck, bridge the jump [0.66, 0.82], and integrate 3 sprinting strides backward to u = 0.
    const jumpStartIdx = Math.round(0.66 * n);
    const boardLandIdx = Math.round(0.82 * n);
    for (let i = boardLandIdx; i <= n; i++) {
      const f = frames[i];
      targetPelvis[i] = new Vector3(
        origMountPos[0] + f.p.x,
        origMountPos[1] + f.p.y,
        origMountPos[2] + f.p.z,
      );
    }
    const landPelvis = targetPelvis[boardLandIdx];
    const jumpStartPelvisX = landPelvis.x + (cfg.enterRunX ?? 0.14);
    const jumpStartPelvisZ = landPelvis.z - 0.24;
    for (let i = jumpStartIdx; i < boardLandIdx; i++) {
      const t = (i - jumpStartIdx) / Math.max(1, boardLandIdx - jumpStartIdx);
      const ease = t * t * (3 - 2 * t);
      targetPelvis[i] = new Vector3(
        MathUtils.lerp(jumpStartPelvisX, landPelvis.x, ease),
        0,
        MathUtils.lerp(jumpStartPelvisZ, landPelvis.z, t),
      );
    }
    // Integrate raw sprint strides backward, clamping total sprint length to natural ~1.35m directly behind the hoverboard.
    const rawSprintZ = new Array(jumpStartIdx + 1).fill(0);
    for (let i = jumpStartIdx; i > 0; i--) {
      const step = computeStanceStepXZ(frames[i - 1], frames[i]);
      rawSprintZ[i - 1] = rawSprintZ[i] - Math.max(0, step.dz);
      targetPelvis[i - 1] = new Vector3(
        targetPelvis[i].x - step.dx,
        0,
        0,
      );
    }
    const rawTotalZ = -rawSprintZ[0];
    const sprintScale = rawTotalZ > 1.38 ? 1.38 / rawTotalZ : 1;
    for (let i = 0; i <= jumpStartIdx; i++) {
      targetPelvis[i].z = jumpStartPelvisZ + rawSprintZ[i] * sprintScale;
    }

    const rawStandX = targetPelvis[0].x - standPelvis.x;
    const safeStandX = MathUtils.clamp(rawStandX, -0.25, 0.28);
    const clearDx = safeStandX - rawStandX;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const wSide = 1 - MathUtils.smoothstep(u, 0.58, 0.82);
      targetPelvis[i].x += clearDx * wSide;

      const f = frames[i];
      const stanceY = Math.min(f.fl.y, f.bl.y, f.fr.y, f.br.y);
      const crouchLift = Math.max(0, 0.04 - stanceY) * (1 - MathUtils.smoothstep(u, 0.62, 0.80));
      const rise = hoverboardRiseFrac(u, true);
      baseRootY[i] = MathUtils.lerp(HOVERBOARD_REF_DROP_Y, origMountPos[1], rise) + crouchLift;
      targetPelvis[i].y = baseRootY[i] + f.p.y;
    }
    const standZ = targetPelvis[0].z - standPelvis.z;
    return {
      targetPelvis,
      baseRootY,
      standPosXYZ: [+safeStandX.toFixed(4), -0.55, +standZ.toFixed(4)],
      boardGlideDistance: 0,
    };
  }

  // Exiting: hop off hoverboard onto snow [0.00, 0.24], then jog 4 real strides forward [0.24, 1.00].
  const hopEndIdx = Math.round(0.24 * n);
  const startPelvisX = origMountPos[0] + frames[0].p.x;
  const startPelvisZ = origMountPos[2] + frames[0].p.z;
  const landPelvisX = startPelvisX + 0.46;
  const landPelvisZ = startPelvisZ + 0.22;
  for (let i = 0; i <= hopEndIdx; i++) {
    const t = i / Math.max(1, hopEndIdx);
    const ease = t * t * (3 - 2 * t);
    targetPelvis[i] = new Vector3(
      MathUtils.lerp(startPelvisX, landPelvisX, ease),
      0,
      MathUtils.lerp(startPelvisZ, landPelvisZ, t),
    );
  }
  for (let i = hopEndIdx + 1; i <= n; i++) {
    const step = computeStanceStepXZ(frames[i - 1], frames[i]);
    targetPelvis[i] = new Vector3(
      targetPelvis[i - 1].x + step.dx,
      0,
      targetPelvis[i - 1].z + Math.max(0, step.dz),
    );
  }
  const rawStandX = targetPelvis[n].x - standPelvis.x;
  const safeStandX = Math.abs(rawStandX) < cfg.minSideXExit
    ? (rawStandX >= 0 ? 1 : -1) * cfg.minSideXExit
    : rawStandX;
  const clearDx = safeStandX - rawStandX;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const wSide = MathUtils.smoothstep(u, 0.12, 0.60);
    targetPelvis[i].x += clearDx * wSide;
    const rise = hoverboardRiseFrac(u, false);
    baseRootY[i] = MathUtils.lerp(HOVERBOARD_REF_DROP_Y, origMountPos[1], rise);
    targetPelvis[i].y = baseRootY[i] + frames[i].p.y;
  }
  const standZ = targetPelvis[n].z - standPelvis.z;
  return {
    targetPelvis,
    baseRootY,
    standPosXYZ: [+safeStandX.toFixed(4), -0.55, +standZ.toFixed(4)],
    boardGlideDistance: 0,
  };
}

function reconstructSnowskateTransition(frames, origMountPos, origStandY, standPelvis, entering, cfg) {
  const n = frames.length - 1;
  const worldPelvis = new Array(frames.length);
  const baseRootY = new Array(frames.length);

  if (entering) {
    // Walk up [-1.04 -> 0], stand beside board & kick-push at u=0.41, then stride + sprint onto gliding snowskate.
    const jumpStartIdx = Math.round(0.88 * n);
    const boardLandIdx = Math.round(0.94 * n);
    worldPelvis[0] = new Vector3(
      cfg.enterStandX + standPelvis.x,
      0,
      cfg.enterStandZ + standPelvis.z,
    );
    for (let i = 1; i <= jumpStartIdx; i++) {
      const step = computeStanceStepXZ(frames[i - 1], frames[i]);
      const u = i / n;
      const dz = (u < 0.16 || u > 0.43) ? Math.max(0, step.dz) : step.dz;
      worldPelvis[i] = new Vector3(
        worldPelvis[i - 1].x + step.dx,
        0,
        worldPelvis[i - 1].z + dz,
      );
    }
    const jumpAdvanceZ = 0.20;
    const boardGlideZ = Math.max(0, (worldPelvis[jumpStartIdx].z + jumpAdvanceZ) - (origMountPos[2] + frames[boardLandIdx].p.z));
    const landTargetX = origMountPos[0] + frames[boardLandIdx].p.x;
    const landTargetZ = boardGlideZ + origMountPos[2] + frames[boardLandIdx].p.z;
    for (let i = jumpStartIdx + 1; i < boardLandIdx; i++) {
      const t = (i - jumpStartIdx) / Math.max(1, boardLandIdx - jumpStartIdx);
      const ease = t * t * (3 - 2 * t);
      worldPelvis[i] = new Vector3(
        MathUtils.lerp(worldPelvis[jumpStartIdx].x, landTargetX, ease),
        0,
        MathUtils.lerp(worldPelvis[jumpStartIdx].z, landTargetZ, t),
      );
    }
    for (let i = boardLandIdx; i <= n; i++) {
      worldPelvis[i] = new Vector3(
        origMountPos[0] + frames[i].p.x,
        0,
        boardGlideZ + origMountPos[2] + frames[i].p.z,
      );
    }
    // Smoothly center lateral alignment onto the deck during final sprint + jump [0.76, 0.94].
    const preJumpIdx = Math.round(0.76 * n);
    const driftX = (origMountPos[0] + frames[boardLandIdx].p.x) - worldPelvis[boardLandIdx - 1]?.x;
    if (Number.isFinite(driftX) && Math.abs(driftX) > 1e-4) {
      for (let i = preJumpIdx; i < boardLandIdx; i++) {
        const w = MathUtils.smoothstep(i / n, 0.76, 0.94);
        worldPelvis[i].x = MathUtils.lerp(worldPelvis[i].x, origMountPos[0] + frames[i].p.x, w * 0.35);
      }
    }

    const targetPelvis = new Array(frames.length);
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const f = frames[i];
      const glideZ = boardGlideZ * boardMountGlideFrac('snowskate', u);
      const stanceY = Math.min(f.fl.y, f.bl.y, f.fr.y, f.br.y);
      const sprintLift = u > 0.60 && u < 0.94
        ? Math.max(0, 0.03 - stanceY) * (1 - MathUtils.smoothstep(u, 0.86, 0.94))
        : 0;
      baseRootY[i] = MathUtils.lerp(origStandY, origMountPos[1], MathUtils.smoothstep(u, 0.86, 0.95)) + sprintLift;
      targetPelvis[i] = new Vector3(
        worldPelvis[i].x,
        baseRootY[i] + f.p.y,
        worldPelvis[i].z - glideZ,
      );
    }
    return {
      targetPelvis,
      baseRootY,
      standPosXYZ: [+cfg.enterStandX.toFixed(4), origStandY, +cfg.enterStandZ.toFixed(4)],
      boardGlideDistance: boardGlideZ,
    };
  }

  // Snowskate exiting: pop off [0..0.06], run forward +1.45m [0.06..0.28], pause, walk back -0.88m [0.50..0.66],
  // check board [0.66..0.86], and step back clear of collider [0.86..1.00].
  const hopEndIdx = Math.round(0.06 * n);
  const startX = origMountPos[0] + frames[0].p.x;
  const startZ = origMountPos[2] + frames[0].p.z;
  const hopLandX = startX + 0.16;
  const hopLandZ = startZ + 0.06;
  for (let i = 0; i <= hopEndIdx; i++) {
    const t = i / Math.max(1, hopEndIdx);
    const ease = t * t * (3 - 2 * t);
    worldPelvis[i] = new Vector3(
      MathUtils.lerp(startX, hopLandX, ease),
      0,
      MathUtils.lerp(startZ, hopLandZ, ease),
    );
  }
  for (let i = hopEndIdx + 1; i <= n; i++) {
    const step = computeStanceStepXZ(frames[i - 1], frames[i]);
    worldPelvis[i] = new Vector3(
      worldPelvis[i - 1].x + step.dx,
      0,
      worldPelvis[i - 1].z + step.dz,
    );
  }
  const rawStandX = worldPelvis[n].x - standPelvis.x;
  const safeStandX = Math.abs(rawStandX) < cfg.minSideXExit
    ? (rawStandX >= 0 ? 1 : -1) * cfg.minSideXExit
    : rawStandX;
  const clearDx = safeStandX - rawStandX;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const f = frames[i];
    const wSide = MathUtils.smoothstep(u, 0.80, 1.0);
    worldPelvis[i].x += clearDx * wSide;
    const stanceY = Math.min(f.fl.y, f.bl.y, f.fr.y, f.br.y);
    const runLift = u > 0.06 && u < 0.34 ? Math.max(0, 0.03 - stanceY) : 0;
    baseRootY[i] = MathUtils.lerp(origMountPos[1], origStandY, MathUtils.smoothstep(u, 0.02, 0.10)) + runLift;
    worldPelvis[i].y = baseRootY[i] + f.p.y;
  }
  const standZ = worldPelvis[n].z - standPelvis.z;
  return {
    targetPelvis: worldPelvis,
    baseRootY,
    standPosXYZ: [+safeStandX.toFixed(4), origStandY, +standZ.toFixed(4)],
    boardGlideDistance: 0,
  };
}

export function installMountMotion(world, vehicleInstances, riderAppearance) {
  const riderId = 'rider';
  const humanoid = world.humanoid;
  const riderObj = humanoid.objects.get(riderId);
  const actorBinding = humanoid.actors.get(riderId);
  const controller = actorBinding?.gameCharacterController;
  const factory = actorBinding?.gameCharacterControllerFactory;
  const modelObject = riderObj?.children.find(child => child.getObjectByName?.('rider-relative-offset')) ?? riderObj?.children[0];
  if (!riderObj || !modelObject || !controller?.setAnimationOverride || !factory?.animationDurationSeconds) {
    return { dispose() {} };
  }

  let pelvisBone = null;
  let footLBone = null;
  let ballLBone = null;
  let footRBone = null;
  let ballRBone = null;
  modelObject.traverse(node => {
    if (!node.isBone) return;
    if (/__rrnode_297$/.test(node.name)) pelvisBone = node;
    else if (/__rrnode_3$/.test(node.name)) footLBone = node;
    else if (/__rrnode_2$/.test(node.name)) ballLBone = node;
    else if (/__rrnode_7$/.test(node.name)) footRBone = node;
    else if (/__rrnode_6$/.test(node.name)) ballRBone = node;
  });
  if (!pelvisBone) return { dispose() {} };
  const hasFootBones = !!(footLBone && ballLBone && footRBone && ballRBone);

  const dummyFrame = {
    nativeIntervalStartTick: 0,
    simulationTick: 0,
    deltaSeconds: 0,
    input: {
      forward: 0, lateral: 0, sprint: false, walk: false, jump: false,
      actions: {}, movementDirectionWorldXZ: [0, 0], vertical: 0,
    },
    actor: {
      positionWorldMetersXYZ: [0, 0, 0],
      velocityWorldMetersPerSecondXYZ: [0, 0, 0],
      facingYawRadians: 0,
      grounded: true,
      swimming: false,
      stance: 'stand',
      collisionCount: 0,
      instanceScaleMultiplier: 1,
    },
  };

  // Sample exact pelvis & foot poses in riderObj local space at startup before world.start() seals baseline.
  const savedTransforms = saveHierarchy(riderObj);
  const standPelvis = new Vector3();
  const clipFrameSamples = new Map();

  try {
    riderObj.position.set(0, 0, 0);
    riderObj.quaternion.identity();
    riderObj.scale.set(1, 1, 1);
    modelObject.position.set(0, 0, 0);
    riderObj.updateWorldMatrix(true, true);

    const sampleFrameAt = (stateId, timeSeconds) => {
      controller.setAnimationOverride({ stateId, loop: false, timeSeconds, transition: 'immediate' });
      controller.step(dummyFrame);
      riderObj.updateWorldMatrix(true, true);
      const p = pelvisBone.getWorldPosition(new Vector3());
      if (!hasFootBones) return { p, fl: p, bl: p, fr: p, br: p };
      return {
        p,
        fl: footLBone.getWorldPosition(new Vector3()),
        bl: ballLBone.getWorldPosition(new Vector3()),
        fr: footRBone.getWorldPosition(new Vector3()),
        br: ballRBone.getWorldPosition(new Vector3()),
      };
    };

    standPelvis.copy(sampleFrameAt(STAND_IDLE_STATE, 0).p);

    const uniqueClipIds = new Set();
    for (const cfg of Object.values(VEHICLE_TRANSITION_CLIPS)) {
      uniqueClipIds.add(cfg.entering);
      uniqueClipIds.add(cfg.exiting);
    }

    for (const stateId of uniqueClipIds) {
      const duration = factory.animationDurationSeconds(stateId);
      if (!duration || !Number.isFinite(duration)) continue;
      const samples = [];
      for (let i = 0; i <= SAMPLE_STEPS; i++) {
        const u = i / SAMPLE_STEPS;
        samples.push(sampleFrameAt(stateId, u * duration));
      }
      clipFrameSamples.set(stateId, samples);
    }
  } finally {
    controller.reset?.();
    restoreHierarchy(savedTransforms);
    riderAppearance?.drawFilmPose?.(0);
  }

  // Build upgraded transitions and root-motion compensation curves per vehicle.
  const upgradedRidingByVehicle = new Map();
  const compensationByVehicle = new Map();
  const enterGlideDistanceByVehicle = new Map();
  const oldPoint = new Vector3();
  const interpPoint = new Vector3();

  for (const instance of vehicleInstances) {
    const id = instance.instanceId;
    const cfg = VEHICLE_TRANSITION_CLIPS[id];
    const baseRiding = instance.spec.riding;
    if (!cfg || !baseRiding?.transitions) continue;

    const nextTransitions = { ...baseRiding.transitions };
    const vehicleComp = new Map();

    for (const phase of ['entering', 'exiting']) {
      const orig = baseRiding.transitions[phase];
      const stateId = cfg[phase];
      const frames = clipFrameSamples.get(stateId);
      if (!orig?.path?.length || !frames) continue;

      const entering = phase === 'entering';
      const standIdx = entering ? 0 : SAMPLE_STEPS;
      const mountIdx = entering ? SAMPLE_STEPS : 0;
      const clipAtMount = frames[mountIdx].p;
      const origMountPos = orig.path[entering ? orig.path.length - 1 : 0].positionMetersXYZ;
      const origStandY = orig.standingPositionMetersXYZ[1];

      let targetPelvis;
      let baseRootY;
      let standPosXYZ;

      if (cfg.locomotionReconstruct && hasFootBones && id === 'hoverboard') {
        const built = reconstructHoverboardTransition(frames, origMountPos, standPelvis, entering, cfg);
        targetPelvis = built.targetPelvis;
        baseRootY = built.baseRootY;
        standPosXYZ = built.standPosXYZ;
        if (entering && built.boardGlideDistance > 0) enterGlideDistanceByVehicle.set(id, built.boardGlideDistance);
      } else if (cfg.locomotionReconstruct && hasFootBones && id === 'snowskate') {
        const built = reconstructSnowskateTransition(frames, origMountPos, origStandY, standPelvis, entering, cfg);
        targetPelvis = built.targetPelvis;
        baseRootY = built.baseRootY;
        standPosXYZ = built.standPosXYZ;
        if (entering && built.boardGlideDistance > 0) enterGlideDistanceByVehicle.set(id, built.boardGlideDistance);
      } else {
        // Non-treadmill vehicles (capra, dirtbike, snowmobile, rocketwing): preserve authored trajectory + collider safety.
        const origPelvis = frames.map((f, i) => {
          const u = i / SAMPLE_STEPS;
          samplePathPoint(orig.path, u, oldPoint);
          return oldPoint.clone().add(f.p);
        });
        const standPelvisEnd = origPelvis[standIdx];
        const rawStandX = standPelvisEnd.x - standPelvis.x;
        const rawStandZ = standPelvisEnd.z - standPelvis.z;
        let safeStandX = rawStandX;
        let safeStandZ = rawStandZ;
        if (cfg.minSideX !== undefined) {
          const sign = rawStandX >= 0 ? 1 : -1;
          if (Math.abs(rawStandX) < cfg.minSideX) safeStandX = sign * cfg.minSideX;
        }
        if (cfg.maxRearZ !== undefined && safeStandZ > cfg.maxRearZ) safeStandZ = cfg.maxRearZ;
        if (cfg.minFrontZ !== undefined && safeStandZ < cfg.minFrontZ) safeStandZ = cfg.minFrontZ;

        const clearDx = safeStandX - rawStandX;
        const clearDz = safeStandZ - rawStandZ;
        targetPelvis = origPelvis.map((p, i) => {
          const u = i / SAMPLE_STEPS;
          const groundStepWeight = entering
            ? 1 - MathUtils.smoothstep(u, 0, 0.42)
            : MathUtils.smoothstep(u, 0.58, 1);
          return new Vector3(
            p.x + clearDx * groundStepWeight,
            p.y,
            p.z + clearDz * groundStepWeight,
          );
        });
        baseRootY = frames.map((_, i) => {
          samplePathPoint(orig.path, i / SAMPLE_STEPS, oldPoint);
          return oldPoint.y;
        });
        standPosXYZ = [
          +safeStandX.toFixed(4),
          origStandY,
          +safeStandZ.toFixed(4),
        ];
      }

      // Full entity path samples P_full(u) so entity XZ tracks actual animated pelvis movement,
      // with a steep-ended capsule clearance arc so swept shape-casts clear 20°+ snow slopes.
      const CLEARANCE_ARC_Y = 0.30;
      const mountBlendRange = id === 'snowskate'
        ? (entering ? [0.84, 0.96] : [0.02, 0.14])
        : id === 'hoverboard'
          ? (entering ? [0.64, 0.84] : [0.04, 0.28])
          : (entering ? [0.62, 1.0] : [0.0, 0.38]);
      const fullPath = targetPelvis.map((sTarget, i) => {
        const u = i / SAMPLE_STEPS;
        const mountWeight = entering
          ? MathUtils.smoothstep(u, mountBlendRange[0], mountBlendRange[1])
          : 1 - MathUtils.smoothstep(u, mountBlendRange[0], mountBlendRange[1]);
        const refX = MathUtils.lerp(standPelvis.x, clipAtMount.x, mountWeight);
        const refZ = MathUtils.lerp(standPelvis.z, clipAtMount.z, mountWeight);
        const s = Math.sin(Math.PI * u);
        const arcY = s > 0 ? CLEARANCE_ARC_Y * Math.pow(s, 0.42) : 0;
        return new Vector3(sTarget.x - refX, baseRootY[i] + arcY, sTarget.z - refZ);
      });

      // Exact endpoint pinning: u_stand -> safe standing position, u_mount -> exact seat endpoint.
      const pathStandY = baseRootY[standIdx];
      fullPath[standIdx].set(standPosXYZ[0], pathStandY, standPosXYZ[2]);
      fullPath[mountIdx].set(origMountPos[0], origMountPos[1], origMountPos[2]);

      const keyframes = [];
      for (let i = 0; i <= SAMPLE_STEPS; i += KEYFRAME_STRIDE) {
        const p = fullPath[i];
        keyframes.push({
          atNormalized: +(i / SAMPLE_STEPS).toFixed(5),
          positionMetersXYZ: [+p.x.toFixed(4), +p.y.toFixed(4), +p.z.toFixed(4)],
        });
      }
      if (keyframes.at(-1).atNormalized < 1) {
        const p = fullPath[SAMPLE_STEPS];
        keyframes.push({
          atNormalized: 1,
          positionMetersXYZ: [+p.x.toFixed(4), +p.y.toFixed(4), +p.z.toFixed(4)],
        });
      }

      // Precompute exact local compensation delta(u) = S_target(u) - P_interp(u) - r_clip(u).
      const deltaSamples = frames.map((f, i) => {
        const u = i / SAMPLE_STEPS;
        samplePathPoint(keyframes, u, interpPoint);
        const sTarget = targetPelvis[i];
        return new Vector3(
          sTarget.x - interpPoint.x - f.p.x,
          baseRootY[i] - interpPoint.y,
          sTarget.z - interpPoint.z - f.p.z,
        );
      });
      deltaSamples[standIdx].y = 0;
      deltaSamples[mountIdx].set(0, 0, 0);

      nextTransitions[phase] = {
        ...orig,
        standingPositionMetersXYZ: standPosXYZ,
        path: keyframes,
      };
      vehicleComp.set(stateId, deltaSamples);
    }

    upgradedRidingByVehicle.set(id, {
      ...baseRiding,
      ...(cfg.locomotionReconstruct && baseRiding.approachDistanceMeters !== undefined
        ? { approachDistanceMeters: Math.max(baseRiding.approachDistanceMeters, 4.8) }
        : {}),
      transitions: nextTransitions,
    });
    compensationByVehicle.set(id, vehicleComp);
  }

  function applyUpgradedSpecs() {
    for (const instance of vehicleInstances) {
      const riding = upgradedRidingByVehicle.get(instance.instanceId);
      if (riding) instance.spec.riding = structuredClone(riding);
    }
    if (Array.isArray(humanoid.vehicleInstances)) {
      humanoid.vehicleInstances.forEach((inst, idx) => {
        const riding = upgradedRidingByVehicle.get(inst.instanceId);
        if (!riding) return;
        inst.spec.riding = structuredClone(riding);
        if (humanoid.specs?.[idx]) humanoid.specs[idx].riding = structuredClone(riding);
      });
    }
    for (const vehicle of humanoid.simulation.vehicles) {
      const riding = upgradedRidingByVehicle.get(vehicle.spec.id);
      if (riding) vehicle.spec.riding = structuredClone(riding);
    }
  }

  // Snap PresentationState for rider without bumping teleportRevision (avoids camera relocate cut).
  function syncRiderPresentation(actor) {
    const entry = humanoid.presentation?.actors?.get(actor.id);
    if (!entry) return;
    entry.current.position.copy(actor.player.position);
    entry.current.velocity.copy(actor.player.velocity);
    entry.current.yaw = actor.player.yaw;
    entry.current.rotation.set(0, Math.sin(actor.player.yaw / 2), 0, Math.cos(actor.player.yaw / 2));
    entry.previous.position.copy(entry.current.position);
    entry.previous.velocity.copy(entry.current.velocity);
    entry.previous.yaw = entry.current.yaw;
    entry.previous.rotation.copy(entry.current.rotation);
  }

  // Advance snowskate smoothly across the snow when the rider kick-pushes and sprints onto it.
  const glideProbeOrigin = new Vector3();
  const glideCurProbe = new Vector3();
  const glideNextPos = new Vector3();
  const glideStepDelta = new Vector3();
  const glideCheckQuat = new Quaternion();
  let lastBoardGlideState = null;

  function advanceBoardMountGlide(sim, actor, nt, v2, dGlide, dt) {
    const maxSlope = actor.controller.controller.maxSlopeClimbAngle();
    glideCurProbe.set(v2.position.x, v2.position.y + 0.45, v2.position.z);
    const curSupport = sim.environment.standingSupport(glideCurProbe, 2.2, maxSlope);
    const baseClearance = curSupport
      ? MathUtils.clamp(v2.position.y - curSupport.height, 0, 1.6)
      : (v2.spec.id === 'hoverboard' ? 0.90 : 0.02);

    const dx = Math.sin(v2.yaw) * dGlide;
    const dz = Math.cos(v2.yaw) * dGlide;
    glideProbeOrigin.set(v2.position.x + dx, v2.position.y + 0.65, v2.position.z + dz);
    const nextSupport = sim.environment.standingSupport(glideProbeOrigin, 2.5, maxSlope);
    if (!nextSupport) return false;
    const water = sim.environment.waterAt(glideProbeOrigin);
    if (water && water.surface > nextSupport.height + 0.05) return false;

    glideNextPos.set(v2.position.x + dx, nextSupport.height + baseClearance, v2.position.z + dz);
    glideStepDelta.copy(glideNextPos).sub(v2.position);

    // Ensure the prospective landing space for the rider remains clear of obstacles.
    const nextTo = nt.toPosition.clone().add(glideStepDelta);
    const filter = {
      excludedActorIds: new Set([v2.spec.id]),
      excludedColliderHandles: new Set([actor.controller.capsule.handle]),
    };
    if (sim.environment.bodyOverlap(
      { position: nextTo, rotation: glideCheckQuat, body: actor.controller.standingQueryBody },
      filter,
      actor.controller.controller.offset(),
    )) {
      return false;
    }

    v2.position.copy(glideNextPos);
    if (v2.spec.id !== 'hoverboard') v2.grounded = true;
    nt.fromPosition.add(glideStepDelta);
    nt.toPosition.add(glideStepDelta);
    nt.vehiclePosition.copy(v2.position);
    if (dt > 1e-5) {
      lastBoardGlideState = { id: v2.spec.id, vel: glideStepDelta.clone().divideScalar(dt) };
    }
    return true;
  }

  let transitionHook = null;
  let mountYawBridge = null;
  let lastInstantStamp = '';
  const patchedActors = new WeakSet();

  function shortestAngleDelta(fromRad, toRad) {
    return Math.atan2(Math.sin(toRad - fromRad), Math.cos(toRad - fromRad));
  }

  function recordInstantTransition(sim, entering, vehicleId, beforePos) {
    const stamp = `${sim.time.toFixed(4)}:${entering ? 1 : 0}:${vehicleId ?? ''}`;
    if (stamp === lastInstantStamp) return;
    lastInstantStamp = stamp;
    // Only bridge the follow camera; never offset modelObject off instant-mount skis/snowboard or ski poles.
    modelObject.position.set(0, 0, 0);
    transitionHook?.({
      entering,
      vehicleId,
      fromPosition: beforePos.clone(),
    });
  }

  function bindSimulationActors() {
    applyUpgradedSpecs();
    const sim = humanoid.simulation;
    const actor = sim.actors.get(riderId);
    if (!actor || patchedActors.has(actor)) return;
    patchedActors.add(actor);

    const originalBeginStep = actor.beginStep;
    actor.beginStep = function (dt) {
      lastBoardGlideState = null;
      const nt = this.nativeMountTransition;
      const glideDistance = nt ? enterGlideDistanceByVehicle.get(nt.vehicleId) : 0;
      if (
        nt &&
        !nt.approach &&
        nt.entering &&
        glideDistance > 1e-3 &&
        nt.durationSeconds > 1e-5 &&
        this.mountedEndpointId === 'driver'
      ) {
        const v2 = sim.vehicles.find(v => v.spec.id === nt.vehicleId);
        if (v2) {
          const prevU = MathUtils.clamp(nt.elapsedSeconds / nt.durationSeconds, 0, 1);
          const nextU = MathUtils.clamp(Math.min(nt.durationSeconds, nt.elapsedSeconds + dt) / nt.durationSeconds, 0, 1);
          const dGlide = (boardMountGlideFrac(nt.vehicleId, nextU) - boardMountGlideFrac(nt.vehicleId, prevU)) * glideDistance;
          if (dGlide > 1e-5) {
            advanceBoardMountGlide(sim, this, nt, v2, dGlide, dt);
          }
        }
      }
      return originalBeginStep.call(this, dt);
    };

    const originalFinishStep = actor.finishStep;
    actor.finishStep = function () {
      const res = originalFinishStep.call(this);
      if (lastBoardGlideState && this.nativeMountTransition?.vehicleId === lastBoardGlideState.id) {
        const v2 = sim.vehicles.find(v => v.spec.id === lastBoardGlideState.id);
        if (v2) {
          v2.velocity.copy(lastBoardGlideState.vel);
          v2.speed = Math.hypot(lastBoardGlideState.vel.x, lastBoardGlideState.vel.z);
        }
      }
      return res;
    };

    const originalCommitInteraction = actor.commitInteraction;
    actor.commitInteraction = function (decision, entering) {
      if (!entering && decision?.ok && decision.position && !this.controller.swimming) {
        // Ensure perpendicular capsule clearance > controller.offset (0.025m) on sloped snow
        // so Rapier swept castShape does not graze the slope at fraction ~0.9999.
        const probeOrigin = decision.position.clone();
        probeOrigin.y += 0.12;
        const support = this.environment.standingSupport(
          probeOrigin,
          0.24,
          this.controller.controller.maxSlopeClimbAngle(),
        );
        if (support && support.normal.y < 0.998) {
          const radius = this.controller.standingQueryBody?.radius ?? 0.34;
          const cosSlope = Math.max(0.72, support.normal.y);
          const perpSafeY = support.height + (radius + 0.032) / cosSlope - radius;
          const maxReservedY = support.height + 0.025 + 0.072;
          const liftedY = Math.min(perpSafeY, maxReservedY);
          if (liftedY > decision.position.y) {
            const pos = decision.position.clone();
            pos.y = liftedY;
            decision = { ...decision, position: pos };
          }
        }
      }
      const prevTransition = this.nativeMountTransition;
      const beforePos = this.vehicle
        ? this.vehicle.position.clone().add(new Vector3(...this.vehicle.spec.seat).applyQuaternion(this.vehicle.rotation))
        : this.player.position.clone();
      const beforeYaw = this.vehicle
        ? this.vehicle.yaw
        : Math.atan2(this.controller.facing.x, this.controller.facing.z);
      const accepted = originalCommitInteraction.call(this, decision, entering);
      const nextTransition = this.nativeMountTransition;
      if (accepted && nextTransition && nextTransition !== prevTransition && !nextTransition.approach) {
        // Ease initial yaw gap briefly during opening standing frames before hands/stride engage vehicle.
        const yawGap = shortestAngleDelta(beforeYaw, nextTransition.fromYaw);
        if (entering && Math.abs(yawGap) > 0.04) {
          mountYawBridge = {
            startTime: sim.time,
            durationSeconds: MathUtils.clamp(0.08 + Math.abs(yawGap) * 0.04, 0.10, 0.18),
            fromYaw: beforeYaw,
            toYaw: nextTransition.fromYaw,
            vehicleId: nextTransition.vehicleId,
          };
        } else {
          mountYawBridge = null;
        }
        // Fix 1m underground plunge at exit-0 on wheeled/sled vehicles where finishStep omits seat offset.
        this.player.position.copy(nextTransition.fromPosition);
        this.player.yaw = nextTransition.fromYaw;
        syncRiderPresentation(this);
      } else if (accepted && !nextTransition && !this.dragonTransition) {
        if (!entering && !this.vehicle && !this.controller.swimming) {
          const support = this.environment.standingSupport(
            this.controller.position,
            0.3,
            this.controller.controller.maxSlopeClimbAngle(),
          );
          if (support) {
            this.controller.grounded = true;
            this.player.grounded = true;
          }
        }
        syncRiderPresentation(this);
        recordInstantTransition(sim, entering, decision?.instanceId ?? null, beforePos);
      }
      return accepted;
    };

    const originalExit = actor.exit;
    actor.exit = function () {
      const prevVehicle = this.vehicle;
      const beforePos = prevVehicle
        ? prevVehicle.position.clone().add(new Vector3(...prevVehicle.spec.seat).applyQuaternion(prevVehicle.rotation))
        : this.player.position.clone();
      const accepted = originalExit.call(this);
      if (accepted && !this.vehicle && !this.nativeMountTransition && !this.dragonTransition) {
        // Fix skis/snowboard instant dismount setting grounded=false and triggering 2.5s landing squat.
        if (!this.controller.swimming) {
          const support = this.environment.standingSupport(
            this.controller.position,
            0.3,
            this.controller.controller.maxSlopeClimbAngle(),
          );
          if (support) {
            this.controller.grounded = true;
            this.player.grounded = true;
          }
        }
        syncRiderPresentation(this);
        recordInstantTransition(sim, false, prevVehicle?.spec.id ?? null, beforePos);
      }
      return accepted;
    };

    const originalEnterAtBoardingPoint = actor.enterAtBoardingPoint;
    actor.enterAtBoardingPoint = function (targetId, decision) {
      const beforePos = this.player.position.clone();
      const accepted = originalEnterAtBoardingPoint.call(this, targetId, decision);
      if (accepted && this.vehicle && !this.nativeMountTransition && !this.dragonTransition) {
        syncRiderPresentation(this);
        recordInstantTransition(sim, true, targetId, beforePos);
      }
      return accepted;
    };
  }

  bindSimulationActors();
  const stopSimReplaced = humanoid.onSimulationReplaced(() => {
    lastVehicleId = null;
    mountYawBridge = null;
    lastInstantStamp = '';
    lastBoardGlideState = null;
    modelObject.position.set(0, 0, 0);
    bindSimulationActors();
  });

  const upAxis = new Vector3(0, 1, 0);
  const uprightQuat = new Quaternion();
  const mountedQuat = new Quaternion();
  const sampledDelta = new Vector3();
  const totalDelta = new Vector3();
  let lastVehicleId = null;

  function updateVisualRootMotion() {
    const sim = humanoid.simulation;
    const actor = sim.actors.get(riderId);
    const liveController = humanoid.actors.get(riderId)?.gameCharacterController;
    const nt = actor?.nativeMountTransition && !actor.nativeMountTransition.approach
      ? actor.nativeMountTransition
      : null;
    const activeVehicleId = nt?.vehicleId ?? actor?.vehicle?.spec.id ?? lastVehicleId;
    if (nt?.vehicleId) lastVehicleId = nt.vehicleId;
    else if (actor?.vehicle?.spec.id) lastVehicleId = actor.vehicle.spec.id;

    let liveHoverDropAdjustY = 0;

    // Smoothly align rider pitch/roll between upright ground posture and sloped vehicle seat.
    if (nt) {
      const vehObj = humanoid.objects.get(nt.vehicleId);
      const vehNative = sim.vehicles.find(v => v.spec.id === nt.vehicleId);
      const u = MathUtils.clamp(nt.elapsedSeconds / Math.max(1e-5, nt.durationSeconds), 0, 1);
      if (vehObj && vehNative) {
        const slopeWindow = nt.vehicleId === 'snowskate'
          ? (nt.entering ? [0.88, 0.96] : [0.02, 0.10])
          : nt.vehicleId === 'hoverboard'
            ? (nt.entering ? [0.68, 0.86] : [0.04, 0.25])
            : nt.vehicleId === 'rocketwing'
              ? (nt.entering ? [0.55, 0.92] : [0.06, 0.45])
              : (nt.entering ? [0.35, 0.88] : [0.12, 0.65]);
        const slopeWeight = nt.entering
          ? MathUtils.smoothstep(u, slopeWindow[0], slopeWindow[1])
          : 1 - MathUtils.smoothstep(u, slopeWindow[0], slopeWindow[1]);
        let visualYaw = actor.player.yaw;
        if (mountYawBridge && nt.entering && mountYawBridge.vehicleId === nt.vehicleId) {
          const yawElapsed = sim.time - mountYawBridge.startTime;
          if (yawElapsed >= 0 && yawElapsed < mountYawBridge.durationSeconds) {
            const yt = MathUtils.smoothstep(yawElapsed / mountYawBridge.durationSeconds, 0, 1);
            visualYaw = mountYawBridge.fromYaw + shortestAngleDelta(mountYawBridge.fromYaw, visualYaw) * yt;
          } else {
            mountYawBridge = null;
          }
        }
        uprightQuat.setFromAxisAngle(upAxis, visualYaw);
        mountedQuat.copy(vehObj.quaternion);
        if (vehNative.ridingSeatRotationLocal) mountedQuat.multiply(vehNative.ridingSeatRotationLocal);
        riderObj.quaternion.copy(uprightQuat).slerp(mountedQuat, slopeWeight);
      }

      // Adapt hoverboard snow-run / snow-jog height to live sloped terrain height difference.
      if (nt.vehicleId === 'hoverboard') {
        const actualDropY = nt.entering
          ? (nt.fromPosition.y - nt.toPosition.y)
          : (nt.toPosition.y - nt.fromPosition.y);
        const rise = hoverboardRiseFrac(u, nt.entering);
        const linearBoardFrac = nt.entering ? u : (1 - u);
        liveHoverDropAdjustY = (actualDropY - HOVERBOARD_REF_DROP_Y) * (linearBoardFrac - rise);
      }
    } else {
      mountYawBridge = null;
    }

    totalDelta.set(0, 0, 0);
    const vehicleComp = activeVehicleId ? compensationByVehicle.get(activeVehicleId) : null;
    const activeClips = vehicleComp ? liveController?.inspectAnimation?.() : null;
    if (activeClips?.length) {
      for (const layer of activeClips) {
        if (!layer.weight || layer.weight <= 1e-4) continue;
        const deltaSeries = vehicleComp.get(layer.stateId);
        if (!deltaSeries) continue;
        const u = layer.durationSeconds > 0
          ? MathUtils.clamp(layer.timeSeconds / layer.durationSeconds, 0, 1)
          : 0;
        sampleSeries(deltaSeries, u, sampledDelta);
        totalDelta.addScaledVector(sampledDelta, layer.weight);
      }
    }
    totalDelta.y += liveHoverDropAdjustY;
    modelObject.position.copy(totalDelta);
  }

  riderAppearance?.setBeforePose?.(updateVisualRootMotion);
  const stopReset = world.onReset(() => {
    lastVehicleId = null;
    mountYawBridge = null;
    lastInstantStamp = '';
    lastBoardGlideState = null;
    modelObject.position.set(0, 0, 0);
  });

  return {
    onInstantTransition(listener) {
      transitionHook = listener;
    },
    dispose() {
      stopSimReplaced();
      stopReset();
      riderAppearance?.setBeforePose?.(null);
      modelObject.position.set(0, 0, 0);
    },
  };
}
