import { onFixedEffects } from './fixed-effects.js';
import { MathUtils, Vector3 } from 'three';
import { accessRoadWeight, sampleRoute } from './downhill-route.js';
import { snowCollisionBounds, terrainEndZ, terrainStartZ } from './high-relief.js';
import { layout } from './layout.js';
import { sampleCreek, shoreDistance } from './winter-terrain.js';
import { createSnowPowder } from './snow-powder.js';
import { hardWindIce } from './windward-ice.js';

// Local X / Z, half-width, half-length and nominal compression in metres.
export const runningGear = {
  snowboard: [[0, 0, .205, .66, .092]],
  skis: [[-.21, 0, .116, .71, .077], [.21, 0, .116, .71, .077]],
  snowskate: [[0, 0, .174, .39, .079]],
  snowmobile: [[0, -.48, .37, .76, .161], [-.52, .91, .126, .43, .093], [.52, .91, .126, .43, .093]],
  hoverboard: [[0, 0, .32, .56, .066]],
  rocketwing: [[0, 0, .29, .64, .117]],
};

function state() {
  return { position: null, ground: false, fall: 0, airTime: 0, feet: [null, null], path: new Map(), distance: 0, spray: 0 };
}

function landingStrength(impact) {
  return .23 + .77 * MathUtils.smoothstep(impact, .65, 6.2);
}

export function installSnowContacts(world, field, height, winterGrade, setLandingCompression) {
  const powder = createSnowPowder(world, height);
  let filmSkiWake = 1;
  const rider = world.scene.getObjectByName('UEFN Mannequin');
  const vehicleStates = new Map(), stats = new Map();
  const avatarState = state();
  const forward = new Vector3(), pad = new Vector3();
  const foot = new Vector3(), toe = new Vector3();
  const avatarFeet = ['l', 'r'].map(side => ({
    boot: rider.getObjectByName('foot_' + side), toe: rider.getObjectByName('ball_' + side),
  }));
  let detachPresentation;
  let braceAge = Infinity, braceDepth = 0, braceMeters = 0;

  function activity(id) {
    if (!stats.has(id)) stats.set(id, { prints: 0, bursts: 0, impacts: 0, groundSamples: 0 });
    return stats.get(id);
  }
  function snowBase(x, z, includeIce = false) {
    if (z < terrainStartZ + 2 || z > terrainEndZ - 2) return null;
    const [left, right] = snowCollisionBounds(z, layout.halfWidth);
    if (x < left + 1 || x > right - 1) return null;
    const y = height(x, z);
    if (y === null) return null;
    if (!includeIce && hardWindIce(x, z)) return null;
    if (z > 383 && z < 417 && Math.abs(x - sampleRoute(z).x) < 6.9) return null;
    const creek = sampleCreek(x, z);
    if (creek?.radius < 1.15 && y < winterGrade.creekLevel + creek.elevation + .10) return null;
    if (z > 1610 && x < -100 && shoreDistance(x, z) < 1.13 && y < winterGrade.lakeLevel + .08) return null;
    return y;
  }
  function looseDepth(x, z) {
    if (z < 65) return .86 + .38 * MathUtils.smoothstep(Math.abs(x), 4, 22);
    const access = accessRoadWeight(z);
    if (!access) return 1.24;
    const road = sampleRoute(z);
    const packed = 1 - MathUtils.smoothstep(Math.abs(x - road.x), road.width * .31, road.width * .63 + 3);
    return 1.24 - .38 * packed * access;
  }
  function print(id, x, z, yaw, width, length, depth, rim, kind) {
    const amount = looseDepth(x, z);
    if (field.stamp(x, z, yaw, width, length, depth * amount, rim * amount, kind)) activity(id).prints++;
  }
  function spray(id, x, y, z, vx, vz, count, size, force) {
    powder.emit(x, y, z, vx, vz, count, size, force);
    activity(id).bursts++;
  }
  function trailWake(id, x, z, dx, dz, speed, slip, width) {
    const y = snowBase(x, z);
    if (y === null) return;
    const behind = snowBase(x - dx * .9, z - dz * .9);
    const upslope = MathUtils.clamp(((behind ?? y) - y) / .9, -.6, .6);
    powder.emitWake(x, y, z, dx, dz, speed, slip, width, upslope);
    activity(id).bursts++;
  }
  function land(id, points, yaw, vx, vz, impact, activeRider) {
    const strength = landingStrength(impact);
    powder.emitLanding(points, yaw, vx, vz, strength);
    const record = activity(id);
    record.bursts++;
    record.impacts++;
    record.lastImpact = { speedMetersPerSecond: impact, strength, contactCount: points.length };
    if (activeRider) {
      braceAge = 0;
      braceDepth = id === 'rider' ? .052 + strength * .104 : .025 + strength * .064;
    }
  }
  function updateLandingPose(dt) {
    braceAge += dt;
    // Fast compression at impact followed by a longer recovery. The rig solves hands and feet afterward.
    braceMeters = braceDepth * MathUtils.smoothstep(braceAge, 0, .052) * (1 - MathUtils.smoothstep(braceAge, .084, .36));
    setLandingCompression(braceMeters);
  }
  function motionStep(current, position, grounded, vertical, speed, dt) {
    const [x, y, z] = position;
    const [px, py, pz] = current.position ?? position;
    const distance = Math.hypot(x - px, z - pz);
    const relocated = Math.hypot(distance, y - py) > Math.max(1.25, Math.hypot(speed, vertical) * dt * 2.8 + .50);
    const impact = grounded && !current.ground && !relocated && current.airTime >= .065 ? current.fall : 0;
    current.position = position;
    current.ground = grounded;
    current.fall = grounded || relocated ? 0 : Math.max(current.fall, -vertical);
    current.airTime = grounded || relocated ? 0 : current.airTime + dt;
    if (relocated || !grounded) {
      current.feet.fill(null);
      current.path.clear();
      current.distance = 0;
    }
    return { distance: relocated ? 0 : distance, impact };
  }
  function updateRider(entity, dt) {
    if (!entity?.motion) return;
    const position = entity.positionWorldMetersXYZ;
    const [x, y, z] = position;
    const [vx, vy, vz] = entity.motion.velocityWorldMetersPerSecondXYZ;
    const speed = Math.hypot(vx, vz), ground = snowBase(x, z);
    const grounded = entity.motion.isGrounded && ground !== null && Math.abs(y - ground) < .59;
    const hadContact = avatarState.ground;
    const { distance, impact } = motionStep(avatarState, position, grounded, vy, speed, dt);
    if (!grounded) return;
    const record = activity(entity.id);
    record.groundSamples++;
    avatarState.distance += distance;
    const landing = impact > .65;
    if (hadContact && !landing && avatarState.distance < .28) return;
    const torsoYaw = entity.rotationLocalRadiansXYZ[1];
    const impactPoints = landing ? [] : null;
    const strength = landing ? landingStrength(impact) : 0;
    avatarState.distance = 0;
    for (const [i, bones] of avatarFeet.entries()) {
      bones.boot.getWorldPosition(foot);
      bones.toe.getWorldPosition(toe);
      const fx = foot.x * .37 + toe.x * .63, fz = foot.z * .37 + toe.z * .63;
      const floor = snowBase(fx, fz);
      if (floor === null || Math.hypot(fx - x, fz - z) > .92 || toe.y - floor > (landing ? .42 : .235)) continue;
      const last = avatarState.feet[i];
      if (!landing && last && Math.hypot(fx - last[0], fz - last[1]) < .24) continue;
      const yaw = Math.hypot(toe.x - foot.x, toe.z - foot.z) > .045 ? Math.atan2(toe.x - foot.x, toe.z - foot.z) : torsoYaw;
      print(entity.id, fx, fz, yaw, .126 * (1 + strength * .32), .204 * (1 + strength * .19),
        .113 + strength * .102, .048 + strength * .041, 'boot');
      avatarState.feet[i] = [fx, fz];
      if (landing) impactPoints.push([fx, floor, fz]);
      else if (speed > .38) spray(entity.id, fx, floor, fz, vx, vz, 4, .17, .55);
    }
    if (landing) land(entity.id, impactPoints.length ? impactPoints : [[x, ground, z]], torsoYaw, vx, vz, impact, true);
  }
  function updateTransitionBoots(actor) {
    avatarState.position = null;
    avatarState.ground = true;
    avatarState.fall = 0;
    avatarState.airTime = 0;
    avatarState.distance = 0;
    rider.updateWorldMatrix(true, true);
    for (const [i, bones] of avatarFeet.entries()) {
      bones.boot.getWorldPosition(foot);
      bones.toe.getWorldPosition(toe);
      const fx = foot.x * .37 + toe.x * .63, fz = foot.z * .37 + toe.z * .63;
      const floor = snowBase(fx, fz);
      if (floor === null || toe.y - floor > .24) {
        avatarState.feet[i] = null;
        continue;
      }
      if (toe.y - floor > .105 || foot.y - floor > .235) continue;
      const last = avatarState.feet[i];
      if (last && Math.hypot(fx - last[0], fz - last[1]) < .22) continue;
      const yaw = Math.hypot(toe.x - foot.x, toe.z - foot.z) > .045
        ? Math.atan2(toe.x - foot.x, toe.z - foot.z)
        : actor.player.yaw;
      activity('rider').groundSamples++;
      print('rider', fx, fz, yaw, .126, .204, .108, .045, 'boot');
      spray('rider', fx, floor, fz, 0, 0, 3, .14, .42);
      avatarState.feet[i] = [fx, fz];
    }
  }
  function updateVehicle(native, dt, activeRider) {
    const id = native.spec.id;
    if (!vehicleStates.has(id)) vehicleStates.set(id, state());
    const current = vehicleStates.get(id);
    const { x, y, z } = native.position;
    const { x: vx, y: vy, z: vz } = native.velocity;
    const speed = Math.hypot(vx, vz);
    const ground = snowBase(x, z);
    const clearance = ground === null ? Infinity : y - ground;
    const roadConfig = native.spec.wheelPhysics;
    const wheels = native.motion.wheelPhysics?.wheels;
    const airWheels = native.motion.aircraft?.wheels;
    const bodyGrounded = native.grounded || wheels?.some(wheel => wheel.contact) || airWheels?.some(wheel => wheel.contact);
    const hovering = id === 'hoverboard' && clearance > .24;
    const grounded = !!bodyGrounded && !hovering && clearance < 1.35 && clearance > -.9;
    const { impact } = motionStep(current, [x, y, z], grounded, vy, speed, dt);
    if (id === 'hoverboard' && !grounded) {
      if (clearance > .04 && clearance < 1.58 && speed > .5) {
        activity(id).groundSamples++;
        current.spray += dt * Math.min(31, 8.5 + speed * 1.65);
        if (current.spray >= 1) {
          current.spray %= 1;
          trailWake(id, x - vx / speed * .55, z - vz / speed * .55, vx / speed, vz / speed, speed, .15, .29);
        }
      } else current.spray = 0;
      return;
    }
    if (!grounded) { current.spray = 0; return; }
    const record = activity(id);
    record.groundSamples++;
    forward.set(0, 0, 1).applyQuaternion(native.rotation);
    const yaw = Math.atan2(forward.x, forward.z);
    const airGear = native.motion.aircraft?.wearable ? null : native.spec.aircraftGeometry?.wheels;
    const contacts = roadConfig ? roadConfig.wheels.map((wheel, i) => {
      const sample = wheels?.[i];
      if (!sample?.contact) return null;
      const width = Math.max(.102, roadConfig.wheelWidth * .64);
      return [wheel.x, wheel.z, width, .205, MathUtils.clamp(.025 + sample.load * .000007, .029, .048)];
    }) : airGear ? airGear.map((wheel, i) => airWheels?.[i]?.contact
      ? [wheel.x, wheel.z, Math.max(.105, wheel.radius * .57), .215, .115]
      : null) : runningGear[id];
    if (!contacts) return;
    const landing = impact > .78;
    const impactPoints = landing ? [] : null;
    const strength = landing ? landingStrength(impact) : 0;
    const slip = Math.max(0, ...(wheels?.map(wheel => wheel.contact ? Math.abs(wheel.slip ?? 0) : 0) ?? []));
    const drift = speed > .60 ? Math.abs(vx * Math.cos(yaw) - vz * Math.sin(yaw)) * .56 : 0;
    const wakeRate = id === 'skis' ? filmSkiWake : 1;
    if (speed > .60) current.spray += wakeRate * dt * Math.min(33, 9 + speed * 1.75 + Math.min(6, slip + drift));
    else current.spray = 0;
    const kick = current.spray >= 1;
    if (kick) current.spray %= 1;
    const motionX = speed > .60 ? vx / speed : Math.sin(yaw);
    const motionZ = speed > .60 ? vz / speed : Math.cos(yaw);
    const wakeSources = kick && !landing ? [] : null;
    // Keep tire contact continuous over the snow grid so the wheel never runs over stamp ends.
    const stampSpacing = roadConfig ? .026 : .10;
    for (const [i, contact] of contacts.entries()) {
      if (!contact) { current.path.delete(i); continue; }
      const [offsetX, offsetZ, width, length, depth] = contact;
      pad.set(offsetX, 0, offsetZ).applyQuaternion(native.rotation);
      const cx = x + pad.x, cz = z + pad.z;
      const surface = snowBase(cx, cz);
      if (surface === null || y - surface > 1.45) { current.path.delete(i); continue; }
      const previous = current.path.get(i);
      const lengthSinceStamp = previous ? Math.hypot(cx - previous[0], cz - previous[1]) : 0;
      if (landing || !previous || lengthSinceStamp >= stampSpacing) {
        const maxGap = roadConfig ? .044 : Math.min(.21, length * .65);
        const steps = previous && lengthSinceStamp < 2.6 ? Math.max(1, Math.ceil(lengthSinceStamp / maxGap)) : 1;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const sx = steps === 1 ? cx : MathUtils.lerp(previous[0], cx, t);
          const sz = steps === 1 ? cz : MathUtils.lerp(previous[1], cz, t);
          if (snowBase(sx, sz) === null) continue;
          const press = roadConfig ? Math.min(.073, depth + strength * .034) : Math.min(.268, depth + strength * .133);
          print(id, sx, sz, yaw, width * (1 + strength * .42), length * (1 + strength * .19),
            press, press * (roadConfig ? .43 : landing ? .44 : .38), roadConfig ? 'tire' : 'runner');
        }
        current.path.set(i, [cx, cz]);
      }
      if (landing) impactPoints.push([cx, surface, cz]);
      else if (wakeSources) wakeSources.push({ cx, cz, width, length, following: pad.x * motionX + pad.z * motionZ });
    }
    if (landing && impactPoints.length) land(id, impactPoints, yaw, vx, vz, impact, activeRider);
    if (wakeSources?.length) {
      const rear = Math.min(...wakeSources.map(source => source.following));
      for (const source of wakeSources) {
        if (source.following > rear + .24) continue;
        const clearanceBehind = .15 + source.length * .72;
        trailWake(id, source.cx - motionX * clearanceBehind, source.cz - motionZ * clearanceBehind,
          motionX, motionZ, speed, Math.min(7, slip + drift), Math.min(.6, source.width + .08));
      }
    }
  }

  function clear() {
    Object.assign(avatarState, state());
    vehicleStates.clear();
    stats.clear();
    field.reset();
    powder.clear();
    braceAge = Infinity;
    braceDepth = braceMeters = 0;
    setLandingCompression(0);
  }
  world.onReset(clear);
  onFixedEffects(world, ({ deltaSeconds }) => {
    const simulation = world.humanoid.simulation;
    const actor = simulation.actors.get('rider');
    const nt = actor?.nativeMountTransition;
    const mounted = actor?.vehicle;
    if (nt && !nt.approach) {
      updateTransitionBoots(actor);
    } else if (mounted) {
      if (avatarState.position) Object.assign(avatarState, state());
    } else updateRider(world.getEntityState('rider'), deltaSeconds);
    for (const native of simulation.vehicles) {
      if (simulation.isActive(native.spec.id)) updateVehicle(native, deltaSeconds, native === mounted);
    }
    field.flush();
    powder.update(deltaSeconds);
    updateLandingPose(deltaSeconds);
  });
  world.onDispose(() => detachPresentation?.());
  return {
    setFilmSkiWake(scale = 1) { filmSkiWake = scale; },
    shedTreeSnow: powder.emitBranches,
    plantSkiPoles(points, yaw) {
      for (const [x, z] of points) {
        const y = snowBase(x, z);
        if (y === null) continue;
        print('skis', x, z, yaw, .055, .085, .044, .014, 'boot');
        spray('skis', x, y, z, -Math.sin(yaw) * 4, -Math.cos(yaw) * 4, 13, .085, 1.7);
        activity('skis').polePlants = (activity('skis').polePlants ?? 0) + 1;
      }
    },
    surfaceHeight(x, z) {
      const base = snowBase(x, z, true);
      return base === null ? null : field.surfaceHeight(x, z, base);
    },
    supportHeight(x, z) {
      return snowBase(x, z, true);
    },
    bindPresentation(presentation) {
      const sync = () => {
        powder.setVisible(presentation.profile.textures);
        field.syncMaterials();
      };
      presentation.changes.addEventListener('change', sync);
      detachPresentation = () => presentation.changes.removeEventListener('change', sync);
      sync();
    },
    inspect: () => ({ tiles: field.tileCount, maximumDepthMeters: field.maximumDepth, activePuffs: powder.activePuffs,
      activeImpactPuffs: powder.activeImpactPuffs, activeWakePuffs: powder.activeWakePuffs, activeBranchPuffs: powder.activeBranchPuffs, landingCompressionMeters: braceMeters,
      contacts: Object.fromEntries([...stats].map(([id, counters]) => [id, { ...counters }])), }),
  };
}
