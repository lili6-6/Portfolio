import { Box3, Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three';
import { runningGear } from './snow-contacts.js';
import { createFilmSkiSupport } from './film-ski-support.js';

const wheelArc = [-.93, -.62, -.31, 0, .31, .62, .93].map(angle => [Math.cos(angle), Math.sin(angle)]);
const maxCorrection = .86;

function skiSoles(root) {
  let mesh;
  root.traverse(node => { if (node.isSkinnedMesh && node.name.includes('MAD_CHR_Skis_001')) mesh = node; });
  if (!mesh) return null;
  const positions = mesh.geometry.getAttribute('position');
  const vertices = [-.205, .205].flatMap(x => [-.52, 0, .52].map(z => {
    let nearest = -1, distance = Infinity;
    for (let i = 0; i < positions.count; i++) {
      if (positions.getY(i) > .004) continue;
      const gap = (x - positions.getX(i)) ** 2 + (z - positions.getZ(i)) ** 2;
      if (gap < distance) { nearest = i; distance = gap; }
    }
    return nearest;
  }));
  return vertices.every(index => index >= 0) ? { mesh, vertices } : null;
}

export function installSnowVehicleGrounding(world, instances, snowContacts) {
  const { surfaceHeight: height, supportHeight } = snowContacts;
  const scene = world.scene;
  const rider = world.humanoid.objects.get('rider');
  const wingBoots = ['ball_l', 'ball_r'].map(name => scene.getObjectByName('UEFN Mannequin').getObjectByName(name));
  const vehicleModels = new Map(instances.map(instance => {
    const { instanceId, object } = instance;
    const wheelRigs = instance.assetVisual?.wheels?.length ? instance.assetVisual.wheels : instance.roadVisual?.rolling?.wheelRigs;
    const wheels = instance.spec.wheelPhysics && wheelRigs?.length ? wheelRigs.map(({ spin, radius }, i) => ({
      hub: spin, radius: radius ?? instance.spec.wheelPhysics.radius, z: instance.spec.wheelPhysics.wheels[i].z,
    })) : null;
    const pads = (runningGear[instanceId] ?? []).flatMap(([x, z, , length]) => [-.53, 0, .53].map(t => ({ x, y: .005, z: z + t * length })));
    if (instanceId === 'rocketwing') {
      const bottom = new Box3().setFromObject(object, true).min.y - object.getWorldPosition(new Vector3()).y;
      pads.splice(0, pads.length, { x: 0, y: bottom, z: 0 });
    }
    const skis = instanceId === 'skis' ? skiSoles(object) : null;
    return [instanceId, { object, wheels, pads, skis, correction: null }];
  }));
  const worldUp = new Vector3(0, 1, 0);
  const worldOrientation = new Quaternion(), turn = new Quaternion(), inverseParent = new Quaternion();
  const chassisAngles = new Euler(0, 0, 0, 'YXZ');
  const position = new Vector3(), hub = new Vector3(), axle = new Vector3(), down = new Vector3(), along = new Vector3();
  const oldInverse = new Matrix4(), delta = new Matrix4(), riderPose = new Matrix4(), skiFrame = new Matrix4();
  const riderTargetPos = new Vector3(), riderTargetQuat = new Quaternion(), riderTargetScale = new Vector3();
  const skiLocal = new Vector3();
  const restored = [];
  const reports = new Map();
  const filmSupport = createFilmSkiSupport();
  let filmSkiSurface;
  let visualSample;
  const stopVisual = world.humanoid.onVisualUpdate((_elapsed, sample) => { visualSample = sample; });

  function remember(object) {
    restored.push({ object, position: object.position.clone(), rotation: object.quaternion.clone(), scale: object.scale.clone() });
  }
  function restore() {
    for (let index = restored.length - 1; index >= 0; index--) {
      const saved = restored[index];
      saved.object.position.copy(saved.position);
      saved.object.quaternion.copy(saved.rotation);
      saved.object.scale.copy(saved.scale);
      saved.object.updateWorldMatrix(true, true);
    }
    restored.length = 0;
  }
  function gapAt(point, limit = maxCorrection, sample = height) {
    const surface = sample(point.x, point.z);
    const gap = surface === null ? null : surface - point.y;
    return gap !== null && Math.abs(gap) <= limit ? gap : null;
  }
  function wheelGap(wheel, pose, wheelState, surface) {
    wheel.hub.getWorldPosition(hub);
    axle.set(1, 0, 0).applyQuaternion(pose).applyAxisAngle(worldUp, wheelState.steer ?? 0).normalize();
    down.copy(worldUp).negate().addScaledVector(axle, axle.y).normalize();
    along.crossVectors(axle, down).normalize();
    let closest = null;
    for (const [cos, sin] of wheelArc) {
      position.copy(hub).addScaledVector(down, wheel.radius * cos).addScaledVector(along, wheel.radius * sin);
      const gap = gapAt(position, maxCorrection, surface);
      if (gap !== null) closest = closest === null ? gap : Math.max(closest, gap);
    }
    return closest;
  }
  function sampleSupports(model, pose, worn, surface) {
    const result = [];
    function add(z, gap, contact = true, hub) { if (gap !== null) result.push({ z, gap, contact, hub }); }
    if (model.wheels) {
      const states = pose.wheels;
      model.object.getWorldQuaternion(worldOrientation);
      for (const [i, wheel] of model.wheels.entries()) {
        if (states?.[i]) add(wheel.z, wheelGap(wheel, worldOrientation, states[i], surface), states[i].contact, wheel.hub);
      }
    } else if (worn) {
      for (const toe of wingBoots) {
        toe.getWorldPosition(position);
        position.y -= .055;
        add(0, gapAt(position, .22, surface));
      }
    } else if (model.skis) {
      const { mesh, vertices } = model.skis;
      // The skinned sole can sit below the vehicle origin during the stock push-off clip.
      mesh.updateMatrixWorld(true);
      skiFrame.copy(model.object.matrixWorld).invert();
      for (const vertex of vertices) {
        mesh.getVertexPosition(vertex, position).applyMatrix4(mesh.matrixWorld);
        add(skiLocal.copy(position).applyMatrix4(skiFrame).z, gapAt(position, maxCorrection, filmSkiSurface));
      }
    } else {
      for (const point of model.pads) {
        position.set(point.x, point.y, point.z).applyMatrix4(model.object.matrixWorld);
        add(point.z, gapAt(position, maxCorrection, surface));
      }
    }
    return result;
  }
  function supportPitch(samples) {
    let rear = samples[0], front = rear;
    for (const sample of samples) {
      if (sample.z < rear.z) rear = sample;
      if (sample.z > front.z) front = sample;
    }
    const length = front.z - rear.z;
    return length < .24 ? 0 : MathUtils.clamp(Math.atan2(rear.gap - front.gap, length), -.26, .26);
  }
  function tiltAroundAxle(object, pitch) {
    if (pitch === 0) return;
    object.getWorldQuaternion(worldOrientation);
    axle.set(1, 0, 0).applyQuaternion(worldOrientation);
    // Convert the world-space tilt to the model parent's frame.
    object.parent.getWorldQuaternion(inverseParent).invert();
    object.quaternion.premultiply(turn.setFromAxisAngle(axle.applyQuaternion(inverseParent), pitch));
    object.updateWorldMatrix(true, true);
  }
  function stepCorrection(model, native, simulation) {
    const time = visualSample?.timeSeconds ?? simulation.time;
    const epoch = visualSample?.epoch;
    const relocation = simulation.vehicleRelocationOccurrence(native.spec.id);
    let correction = model.correction;
    if (!correction || correction.epoch !== epoch || correction.relocation !== relocation || time < correction.time) {
      correction = { time, epoch, relocation, elapsed: 0, pitch: null, shift: null, departure: null, grade: null,
        airSeconds: 0, touchdown: null, supportBlend: null };
      model.correction = correction;
      return correction;
    }
    correction.elapsed = MathUtils.clamp(time - correction.time, 0, .05);
    correction.time = time;
    return correction;
  }
  function shiftUp(object, dy) {
    object.getWorldPosition(position);
    position.y += dy;
    object.position.copy(object.parent.worldToLocal(position));
    object.updateMatrixWorld(true);
  }
  function beginPose(object) {
    oldInverse.copy(object.matrixWorld).invert();
    remember(object);
  }
  function moveRider(object, riderWeight) {
    if (!riderWeight || riderWeight <= .001 || !rider?.parent) return;
    // Apply the same rigid correction (or smooth transition weight) to the rider and attachments for this render.
    remember(rider);
    delta.copy(object.matrixWorld).multiply(oldInverse);
    riderPose.copy(rider.parent.matrixWorld).invert().multiply(delta).multiply(rider.matrixWorld);
    if (riderWeight >= .999) {
      riderPose.decompose(rider.position, rider.quaternion, rider.scale);
    } else {
      riderPose.decompose(riderTargetPos, riderTargetQuat, riderTargetScale);
      rider.position.lerp(riderTargetPos, riderWeight);
      rider.quaternion.slerp(riderTargetQuat, riderWeight);
    }
    rider.updateMatrixWorld(true);
  }
  function releaseSupport(id, model, mounted, riderWeight, correction, mode) {
    const { object } = model;
    correction.grade = null;
    correction.touchdown = null;
    if (model.wheels && mounted && mode === 'air') correction.airSeconds += correction.elapsed;
    if (correction.shift || correction.pitch || correction.filmTilt) {
      // Keep the last offset continuous through a crest or short contact dropout.
      correction.departure ??= { shift: correction.shift ?? 0, pitch: correction.pitch ?? 0,
        filmTilt: correction.filmTilt?.clone(), elapsed: 0 };
      const departure = correction.departure;
      departure.elapsed += correction.elapsed;
      const duration = .155 + Math.min(.11, Math.abs(departure.shift) * .27);
      const retain = 1 - MathUtils.smoothstep(departure.elapsed, .033, duration);
      correction.shift = departure.shift * retain;
      correction.pitch = departure.pitch * retain;
      if (retain > 0) {
        beginPose(object);
        if (departure.filmTilt) filmSupport.release(object, correction, departure.filmTilt, retain);
        else tiltAroundAxle(object, correction.pitch);
        shiftUp(object, correction.shift);
        moveRider(object, riderWeight);
        reports.set(id, { mode: 'release', contacts: 0, shiftMeters: correction.shift });
        return;
      }
    }
    correction.departure = null;
    correction.filmTilt = null;
    reports.set(id, { mode, contacts: 0, shiftMeters: 0 });
  }
  function dampChassisPitch(track, target, elapsed) {
    if (elapsed > 0) {
      track.slope = MathUtils.damp(track.slope, (target - track.target) / elapsed, 4.5, elapsed);
      const response = -Math.expm1(-12 * elapsed);
      // Predict the sustained pitch change while filtering short changes in the contact grade.
      track.value += (target - track.value) * response + track.slope * elapsed * (1 - response);
      track.target = target;
    }
    track.value = MathUtils.clamp(track.value, target - .028, target + .028);
  }
  function align(native, model, mounted, riderWeight, targetSupportBlend, transitioning, simulation, pose) {
    const id = native.spec.id;
    if (id === 'hoverboard') {
      reports.set(id, { mode: 'hover', contacts: 0, shiftMeters: 0 });
      return;
    }
    const correction = stepCorrection(model, native, simulation);
    const filmSkis = model.skis && filmSkiSurface;
    const grounded = model.wheels ? pose.wheels?.some(wheel => wheel.contact) : pose.grounded;
    if (!grounded) {
      releaseSupport(id, model, mounted, riderWeight, correction, 'air');
      return;
    }
    if (filmSkis) {
      const report = filmSupport.align(model, filmSkiSurface, correction, beginPose, shiftUp);
      if (report) {
        moveRider(model.object, riderWeight);
        reports.set(id, report);
        return;
      }
    }
    const worn = id === 'rocketwing' && mounted;
    if (correction.supportBlend === null || mounted && native.speed > .8) {
      correction.supportBlend = targetSupportBlend;
    } else if (transitioning) {
      correction.supportBlend = MathUtils.damp(correction.supportBlend, targetSupportBlend, 14, correction.elapsed);
    } else {
      correction.supportBlend = MathUtils.damp(correction.supportBlend, targetSupportBlend, 10, correction.elapsed);
      if (Math.abs(correction.supportBlend - targetSupportBlend) < .002) correction.supportBlend = targetSupportBlend;
    }
    const supportBlend = correction.supportBlend;
    // The current tire rut or board imprint is decorative. The chassis follows
    // the snow triangles that physically support it as those tracks are stamped,
    // while blending smoothly into/out of the resting snow pocket during mount/dismount.
    const surface = model.skis || supportBlend <= .001
      ? height
      : supportBlend >= .999
        ? supportHeight
        : (x, z) => {
            const h = height(x, z), s = supportHeight(x, z);
            return h === null || s === null ? h ?? s : MathUtils.lerp(h, s, supportBlend);
          };
    const samples = sampleSupports(model, pose, worn, surface);
    const supports = samples.filter(sample => sample.contact);
    if (supports.length === 0) {
      releaseSupport(id, model, mounted, riderWeight, correction, worn ? 'worn' : 'other-surface');
      return;
    }
    const object = model.object;
    correction.departure = null;
    beginPose(object);
    const gaps = supports.map(sample => sample.gap);
    const gapSpread = Math.max(...gaps) - Math.min(...gaps);
    const unstableFootprint = model.wheels || worn ? 0 : MathUtils.smoothstep(gapSpread, .09, .34);
    const initialPitch = samples.length > 1 && !worn ? supportPitch(samples) : 0;
    let targetPitch = initialPitch * (1 - unstableFootprint * .82);
    if (model.wheels && supports.length === 1) {
      // Keep the second tread in the grade estimate through short contact gaps.
      const separation = samples.length === 2 ? Math.abs(samples[0].gap - samples[1].gap) : Infinity;
      const weight = 1 - MathUtils.smoothstep(separation, .075, .30);
      targetPitch = MathUtils.lerp(correction.pitch ?? targetPitch, targetPitch, weight);
    }
    const pitchBand = filmSkis ? .10 : .028 + .026 * unstableFootprint;
    if (model.wheels || mounted && !model.skis && !worn) {
      const basePitch = chassisAngles.setFromQuaternion(object.getWorldQuaternion(worldOrientation)).x;
      const target = basePitch + targetPitch;
      correction.grade ??= { target, slope: 0, value: basePitch + (correction.pitch ?? targetPitch) };
      dampChassisPitch(correction.grade, target, correction.elapsed);
      correction.pitch = correction.grade.value - basePitch;
    } else {
      const blended = MathUtils.damp(correction.pitch ?? targetPitch, targetPitch, 10, correction.elapsed);
      correction.pitch = MathUtils.clamp(blended, targetPitch - pitchBand, targetPitch + pitchBand);
    }
    tiltAroundAxle(object, correction.pitch);
    const tilted = correction.pitch ? sampleSupports(model, pose, worn, surface) : samples;
    const groundedSamples = tilted.filter(sample => sample.contact);
    const contacts = groundedSamples.length ? groundedSamples : supports;
    const rolling = model.wheels && mounted;
    // A wheel can unload while its tread is still next to the snow. Keep using
    // its measured height so a change in the solver's contact bit can't move the chassis.
    const footprint = rolling && tilted.length ? tilted : contacts;
    const targetShift = Math.max(...footprint.map(sample => sample.gap));
    if (correction.airSeconds > .033) {
      correction.touchdown = { from: correction.shift ?? 0, elapsed: 0 };
    }
    correction.airSeconds = 0;
    const touchdown = correction.touchdown;
    let shift;
    if (touchdown) {
      // Introduce a downward tread correction over a short suspension stroke.
      // Keep the near-side bound so tires already in the snow can come up immediately.
      const weight = MathUtils.smoothstep(touchdown.elapsed, 0, .105);
      shift = MathUtils.lerp(Math.max(touchdown.from, targetShift), targetShift, weight);
      touchdown.elapsed += correction.elapsed;
      if (weight === 1) correction.touchdown = null;
    } else {
      const smoothed = MathUtils.damp(correction.shift ?? targetShift, targetShift, filmSkis ? 9 : rolling ? 8 : 12, correction.elapsed);
      const lower = filmSkis ? .027 : rolling ? .050 : .011;
      const upper = filmSkis ? .067 : rolling ? .059 : .018;
      shift = MathUtils.clamp(smoothed, targetShift - lower, targetShift + upper + .20 * unstableFootprint);
    }
    correction.shift = shift;
    shiftUp(object, shift);
    moveRider(object, riderWeight);
    const renderedGaps = contacts.map(sample => {
      const gap = shift - sample.gap;
      if (!rolling || touchdown || Math.abs(gap) < .008) return gap;
      // Finish the suspension travel at the wheel, instead of passing every
      // tread correction up to the whole chassis and its rider.
      const travel = MathUtils.clamp(-gap, -.053, .053);
      remember(sample.hub);
      shiftUp(sample.hub, travel);
      return gap + travel;
    });
    reports.set(id, { mode: 'snow', contacts: contacts.length, shiftMeters: shift,
      gapsMeters: renderedGaps, originalGapsMeters: gaps.map(gap => -gap) });
  }

  const before = scene.onBeforeRender, after = scene.onAfterRender;
  scene.onBeforeRender = function (...args) {
    before.apply(this, args);
    try {
      const simulation = world.humanoid.simulation;
      const actor = simulation.actors.get('rider');
      const nt = actor?.nativeMountTransition && !actor.nativeMountTransition.approach
        ? actor.nativeMountTransition
        : null;
      const mounted = !nt && actor?.vehicle?.spec.id;
      for (const [index, vehicle] of simulation.vehicles.entries()) {
        const id = vehicle.spec.id;
        const model = vehicleModels.get(id);
        const pose = visualSample?.vehicles[index] ?? { wheels: vehicle.motion.wheelPhysics?.wheels, grounded: vehicle.grounded };
        if (!model?.object.parent) continue;
        const isMounted = id === mounted;
        const transitioning = nt?.vehicleId === id;
        let riderWeight = isMounted ? 1 : 0;
        let targetSupportBlend = isMounted ? 1 : 0;
        if (transitioning) {
          const u = MathUtils.clamp(nt.elapsedSeconds / Math.max(1e-5, nt.durationSeconds), 0, 1);
          const supportWindow = id === 'snowskate'
            ? (nt.entering ? [.88, .98] : [.02, .12])
            : (nt.entering ? [.35, .95] : [.05, .65]);
          targetSupportBlend = nt.entering
            ? MathUtils.smoothstep(u, supportWindow[0], supportWindow[1])
            : 1 - MathUtils.smoothstep(u, supportWindow[0], supportWindow[1]);
          if (id !== 'rocketwing') {
            const riderWindow = id === 'snowskate'
              ? (nt.entering ? [.88, .96] : [.02, .10])
              : (nt.entering ? [.28, .68] : [.32, .72]);
            riderWeight = nt.entering
              ? MathUtils.smoothstep(u, riderWindow[0], riderWindow[1])
              : 1 - MathUtils.smoothstep(u, riderWindow[0], riderWindow[1]);
          }
        }
        align(vehicle, model, isMounted, riderWeight, targetSupportBlend, transitioning, simulation, pose);
      }
    } catch (error) {
      restore();
      throw error;
    }
  };
  scene.onAfterRender = function (...args) {
    try { after.apply(this, args); }
    finally { restore(); }
  };
  const stopReset = world.onReset(() => {
    for (const model of vehicleModels.values()) model.correction = null;
  });
  world.onDispose(() => {
    stopVisual();
    stopReset();
    restore();
    scene.onBeforeRender = before;
    scene.onAfterRender = after;
  });
  return {
    inspect: () => Object.fromEntries(reports),
    setFilmSkiSurface(sample) {
      filmSkiSurface = sample;
      const skis = vehicleModels.get('skis');
      if (skis) skis.correction = null;
    },
  };
}
