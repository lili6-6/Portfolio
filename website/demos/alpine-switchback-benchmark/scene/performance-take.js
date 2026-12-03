import { CatmullRomCurve3, Euler, Frustum, MathUtils, Matrix4, Quaternion, Vector3 } from 'three';
import { layout } from './layout.js';
import { campDepartureSeconds, campPolePush } from './camp-take.js';
import { descentShots } from './performance-shots.js';
import { createFilmPoseSampler } from './film-pose.js';
import { createFilmRenderBudget } from './film-render-budget.js';

const secondsPerShot = 10;
// Ski motion is authored. Sample it at 30 Hz and interpolate presentation at
// the display cadence. Each sample advances effects with one native world step.
const samplesPerSecond = 30;
const sampleInterval = 1 / samplesPerSecond;
const samplesPerShot = secondsPerShot * samplesPerSecond;
const { clamp, damp, lerp, smoothstep, smootherstep } = MathUtils;
const shots = descentShots.map(shot => ({
  ...shot,
  path: new CatmullRomCurve3(shot.route.map(([x, z]) => new Vector3(x, 0, z))),
}));
const durationSeconds = (1 + shots.length) * secondsPerShot;
const departureSeconds = 1.15, startRate = 1.34;
const campActionTime = time => departureSeconds + (time - campDepartureSeconds) / startRate;

function polePlant(contact, pushSeconds) {
  const pushFrom = contact + .045;
  const release = pushFrom + pushSeconds;
  return { contact, pushFrom, release, lift: release + .15 };
}
const campPlant = polePlant(campActionTime(campPolePush.contact), .205);
const filmPush = {
  ...campPlant, from: campPlant.pushFrom, to: campPlant.release, speedGain: 7.4,
};
const poleFrame = campPolePush.contact - campDepartureSeconds;
const pushClipEnd = 3.1333334;
function poleStroke(from, rate, clipStart, pushSeconds) {
  const contact = from + (poleFrame - clipStart) / rate;
  return { ...polePlant(contact, pushSeconds), from, rate, clipStart, to: from + (pushClipEnd - clipStart) / rate };
}
const lakeStroke = poleStroke(6.55, 1.04, .94, .195);
const skiClips = {
  glide: 'rr-ski-move:ID01_PS10_male_STREET_NAV_MED_FWD',
  start: 'rr-ski-start:ID01_PS05_male_DH_STAND_TO_START',
  left: 'rr-ski-left:ID01_PS10_male_STREET_NAV_MED_LEFT_01',
  right: 'rr-ski-right:ID01_PS10_male_STREET_NAV_MED_RIGHT_01',
  idle: 'rr-ski-idle:ID01_PS05_male_DH_STAND_IDLE',
  air: 'rr-ski-air:ID01_PS10_male_STREET_AIR_v00',
  grab: 'rr-ski-safety:ID01_PS00_male_GRAB_SAFETY',
  landing: 'rr-ski-landing:ID01_PS10_male_STREET_LANDING_TO_FWD_MED_P01_01_v00',
};

function easedDistance(seconds, from, to) {
  const length = to - from, t = clamp((seconds - from) / length, 0, 1);
  return length * t ** 4 * (2.5 - 3 * t + t * t) + Math.max(0, seconds - to);
}

function lakesideDistance(seconds) {
  return 4 * seconds - 2.85 * easedDistance(seconds, .75, 3.65)
    + 3.55 * easedDistance(seconds, lakeStroke.pushFrom, lakeStroke.release);
}
const lakesideLength = lakesideDistance(secondsPerShot);

function accent(time, from, peak, hold, end) {
  return smootherstep(time, from, peak) * (1 - smootherstep(time, hold, end));
}

function downhillPushDistance(time, { pushFrom, release }) {
  const coastFrom = release + .045, coastTo = release + .43;
  const extra = (coastFrom + coastTo - pushFrom - release) * .5;
  // The acceleration finishes before the poles lift. Coast the gain away
  // and absorb the extra distance gradually so the shot still ends on its mark.
  return 3.05 * (easedDistance(time, pushFrom, release) - easedDistance(time, coastFrom, coastTo)
    - extra * smootherstep(time, coastTo, release + 1.42));
}

function progress(shot, seconds, drop) {
  const fraction = clamp(seconds / secondsPerShot, 0, 1);
  if (shot.edgeZ) {
    const downhill = fraction + .73 * fraction * (1 - fraction) * (1 - .28 * fraction);
    const thrust = drop?.strokes.reduce((sum, stroke) => sum + downhillPushDistance(seconds, stroke), 0) ?? 0;
    return downhill + thrust / shot.path.getLength();
  }
  if (shot.id === 'ice-lake') return lakesideDistance(seconds) / lakesideLength;
  if (shot.id === 'forest') return fraction + .36 * fraction * fraction * (1 - fraction);
  if (shot.id === 'guard-hut') return 1 - (1 - clamp(seconds / 6.4, 0, 1)) ** 1.85;
  return fraction;
}

function skiAction(shot, seconds, drop) {
  if (drop) {
    if (seconds >= drop.to && seconds < drop.to + .94) return ['landing', seconds - drop.to, false];
    const grabStart = drop.from + .17, grabEnd = drop.to - .17;
    if (seconds >= grabStart && seconds < grabEnd) return ['grab', 2.2 * (seconds - grabStart) / (grabEnd - grabStart), false];
    if (seconds >= drop.from && seconds < drop.to) return ['air', seconds - drop.from, true];
    const stroke = drop.strokes.find(stroke => seconds >= stroke.from && seconds < stroke.to);
    if (stroke) return ['start', stroke.clipStart + (seconds - stroke.from) * stroke.rate, false];
  }
  if (shot.id === 'ice-lake') {
    if (seconds < .95) return ['glide', 1.42 + seconds * .55, true];
    if (seconds < 3.45) return ['right', lerp(.04, 1.29, smootherstep(seconds, .95, 3.45)), false];
    if (seconds < lakeStroke.from) return ['idle', .72 + .08 * Math.sin((seconds - 3.45) * 1.4), true];
    if (seconds < lakeStroke.to) return ['start', lakeStroke.clipStart + (seconds - lakeStroke.from) * lakeStroke.rate, false];
    return ['glide', 1.52 + (seconds - lakeStroke.to) * .66, true];
  }
  if (shot.id === 'forest' && seconds >= 1.1 && seconds < 6.8) return ['left', (seconds - 1.1) * .68, true];
  if (shot.id === 'guard-hut') {
    if (seconds >= 6.4) return ['idle', (seconds - 6.4) * .55, true];
    if (seconds >= 3.9) return ['left', (seconds - 3.9) * .38, true];
  }
  return ['glide', seconds * .72, true];
}

function yieldSkiDrive(simulation, skis) {
  const drive = simulation.vehicleDriveHost.binding(skis)?.instance;
  if (!drive) throw new Error('Performance ski drive is unavailable');
  const step = drive.step;
  // The timeline owns this one vehicle's trajectory. Keep the usual rider
  // attachment, animation sampling, contact effects, and the rest of the world.
  simulation.environment.releaseVehicleRig('skis');
  drive.step = () => ({ state: {}, events: [] });
  return () => { drive.step = step; };
}

export function createPerformanceTake(campTake, { groundHeight, glacierFloor, setTreeSightline, riderAppearance, vehicleGrounding, snowContacts }) {
  const point = new Vector3(), forward = new Vector3(), across = new Vector3();
  const next = new Vector3(), previous = new Vector3(), turn = new Euler(0, 0, 0, 'YXZ');
  const focus = new Vector3(), desiredEye = new Vector3(), trackingEye = new Vector3(), eye = new Vector3(), target = new Vector3();
  const holdEye = new Vector3(), holdRotation = new Quaternion();
  const finalMark = shots.at(-1).path.getPointAt(1);
  const [campX, campZ] = layout.campTake.skiStart;
  const campSightline = [0, 14, 28, 42, 56, 67].map(offset => new Vector3(campX + 7, layout.baseAltitude + 2.5, campZ + offset));
  const shadowCenter = new Vector3(), sunOffset = new Vector3(...layout.sunOffset);
  const input = {
    forward: 0, steer: 0, lift: 0, roll: 0, pitch: 0, strafe: 0,
    boost: false, brake: false, jump: false, slow: false,
  };
  let elapsed = 0, shotNumber = 1, phase = 'staging', lastYaw = 0, pitch = 0, bank = 0;
  let speed = 0, clearance = 0, action = null, renderScale = 1;
  let activeRun, cancelDescent, activeShot;

  function renderedFloor(x, z) {
    // A sole can land on the rounded boundary between two snow mesh rows.
    return groundHeight(x, z) ?? groundHeight(x, z - .012) ?? groundHeight(x, z + .012);
  }

  function ground(x, z) {
    const y = renderedFloor(x, z);
    if (!Number.isFinite(y)) throw new Error(`No snow surface for shot ${shotNumber} at ${x.toFixed(2)}, ${z.toFixed(2)}`);
    return y;
  }

  function supportFor(shot, x, z) {
    if (shot?.edgeZ && z <= shot.edgeZ) return glacierFloor(x, z) + .065;
    return ground(x, z);
  }
  const skiSurface = (x, z) => activeShot?.edgeZ && z <= activeShot.edgeZ ? glacierFloor(x, z) + .065 : renderedFloor(x, z);

  function trackHeight(shot, point, tangent) {
    const center = supportFor(shot, point.x, point.z);
    const offset = .64;
    const z0 = point.z - offset * tangent.z, z1 = point.z + offset * tangent.z;
    if (shot.edgeZ && Math.min(z0, z1) < shot.edgeZ && Math.max(z0, z1) > shot.edgeZ) return center;
    const lower = supportFor(shot, point.x - offset * tangent.x, z0);
    const upper = supportFor(shot, point.x + offset * tangent.x, z1);
    return center + clamp((lower + upper - 2 * center) * .22, -.044, .044);
  }

  function gradeAt(shot, point, tangent) {
    const span = 1.55;
    const deltaX = tangent.x * span, deltaZ = tangent.z * span;
    if (shot.edgeZ && point.z <= shot.edgeZ && point.z + deltaZ > shot.edgeZ) {
      return Math.atan2(supportFor(shot, point.x, point.z) - supportFor(shot, point.x - deltaX, point.z - deltaZ), span);
    }
    return Math.atan2(supportFor(shot, point.x + deltaX, point.z + deltaZ) -
      supportFor(shot, point.x - deltaX, point.z - deltaZ), span * 2);
  }

  function markDrop(shot) {
    if (!shot.edgeZ) return null;
    const at = seconds => shot.path.getPointAt(progress(shot, seconds));
    let low = 0, high = secondsPerShot;
    for (let i = 0; i < 25; i++) {
      const mid = (high + low) * .5;
      if (at(mid).z <= shot.edgeZ) low = mid;
      else high = mid;
    }
    const from = low, edge = at(from);
    const edgeTangent = shot.path.getTangentAt(progress(shot, from));
    const edgePitch = gradeAt(shot, edge, edgeTangent);
    const edgeSpeed = at(from + .025).distanceTo(at(from - .025)) / .05;
    const vertical = Math.min(0, Math.tan(edgePitch) * edgeSpeed);
    edge.y = supportFor(shot, edge.x, edge.z);
    const gravity = 9.81;
    const heightAt = time => edge.y + (vertical - .5 * gravity * time) * time;
    function landed(seconds) {
      const mark = at(seconds);
      return mark.z > shot.edgeZ + 5 && heightAt(seconds - from) <= ground(mark.x, mark.z);
    }
    let fromAir = from;
    for (let time = from + sampleInterval; time < secondsPerShot; time += sampleInterval) {
      if (!landed(time)) { fromAir = time; continue; }
      let contact = time;
      for (let i = 0; i < 14; i++) {
        const mid = (fromAir + contact) * .5;
        if (landed(mid)) contact = mid;
        else fromAir = mid;
      }
      const landingPitch = gradeAt(shot, at(contact), shot.path.getTangentAt(progress(shot, contact)));
      const strokes = [poleStroke(contact + 1.08, 1.28, .98, .125), poleStroke(contact + 3.65, 1.27, .98, .125)];
      return { from, to: contact, heightAt, vertical, gravity, edge, edgePitch, landingPitch, strokes };
    }
    throw new Error('Glacier drop needs a landing before the end of the shot');
  }

  function placeSubject(shot, drop, seconds, u) {
    shot.path.getPointAt(u, point);
    shot.path.getTangentAt(clamp(u, .001, .999), forward).normalize();
    across.set(forward.z, 0, -forward.x);
    const surface = trackHeight(shot, point, forward);
    const airborne = drop && seconds >= drop.from && seconds < drop.to;
    point.y = airborne ? drop.heightAt(seconds - drop.from) : surface;
    return airborne ? Math.max(0, point.y - surface) : 0;
  }

  function moveSkis(shot, drop, seconds, cut, simulation, skis) {
    clearance = placeSubject(shot, drop, seconds, progress(shot, seconds, drop));
    const before = Math.max(0, seconds - .006), after = Math.min(secondsPerShot, seconds + .006);
    shot.path.getPointAt(progress(shot, before, drop), previous);
    shot.path.getPointAt(progress(shot, after, drop), next);
    speed = next.distanceTo(previous) / (after - before);
    const airborne = drop && seconds >= drop.from && seconds < drop.to;
    const airSeconds = airborne ? seconds - drop.from : 0;
    const heading = Math.atan2(forward.x, forward.z);
    const change = cut ? 0 : Math.atan2(Math.sin(heading - lastYaw), Math.cos(heading - lastYaw));
    lastYaw = heading;
    const brake = shot.id === 'guard-hut' ? smoothstep(seconds, 3.8, 6.15) : 0;
    const grade = airborne ? drop.landingPitch : gradeAt(shot, point, forward);
    const flightProgress = airborne ? airSeconds / (drop.to - drop.from) : 0;
    const airTuck = Math.sin(Math.PI * flightProgress) ** 2;
    const wantedPitch = airborne
      ? lerp(drop.edgePitch, drop.landingPitch, smoothstep(flightProgress, 0, 1)) + .12 * airTuck
      : grade;
    const lakeCarve = shot.id === 'ice-lake' ? .075 * accent(seconds, .85, 1.85, 2.55, 3.65) : 0;
    const wantedBank = .12 * airTuck + clamp(change * -12, -.14, .14) - brake * .145 + lakeCarve;
    pitch = cut ? wantedPitch : damp(pitch, wantedPitch, 16, sampleInterval);
    bank = cut ? wantedBank : damp(bank, wantedBank, 14, sampleInterval);
    skis.position.copy(point);
    skis.position.y += .025;
    skis.velocity.copy(forward).multiplyScalar(speed);
    skis.velocity.y = airborne ? drop.vertical - drop.gravity * airSeconds : Math.tan(grade) * speed;
    skis.yaw = heading - 1.24 * brake;
    skis.pitch = pitch;
    skis.roll = bank;
    skis.rotation.setFromEuler(turn.set(-pitch, skis.yaw, bank));
    skis.speed = speed;
    skis.grounded = !airborne;
    if (cut) simulation.noteVehicleRelocation('skis');
  }

  function campMotion(seconds) {
    const { from, to, speedGain } = filmPush;
    const drive = Math.max(0, seconds - from);
    const build = Math.expm1(-.83 * drive);
    const time = Math.max(0, seconds - to), release = Math.exp(-time / 1.72);
    const push = clamp((seconds - from) / (to - from), 0, 1);
    const thrustDistance = speedGain * ((to - from) * push ** 3 * (1 - .5 * push) + 1.72 * (1 - release));
    return {
      z: campZ + 6.25 * (drive + build / .83) + thrustDistance,
      speed: -6.25 * build + speedGain * smoothstep(seconds, from, to) * release,
    };
  }

  function moveCampSkis(seconds, cut, simulation, skis) {
    const motion = campMotion(seconds), { z } = motion;
    const active = Math.max(0, seconds - departureSeconds);
    speed = motion.speed;
    clearance = 0;
    skis.position.set(campX, ground(campX, z) + .025, z);
    const grade = Math.atan2(ground(campX, z + 1.3) - ground(campX, z - 1.3), 2.6);
    pitch = cut ? grade : damp(pitch, grade, 14, sampleInterval);
    skis.velocity.set(0, Math.tan(pitch) * speed, speed);
    skis.rotation.setFromEuler(turn.set(-pitch, 0, 0));
    skis.yaw = skis.roll = 0;
    skis.pitch = pitch;
    skis.speed = speed;
    skis.grounded = true;
    if (cut) simulation.noteVehicleRelocation('skis');
    if (active === 0) return ['idle', .62 + .13 * seconds, true];
    const clipTime = active * startRate;
    if (clipTime < 3.133) return ['start', clipTime, false];
    return ['glide', (clipTime - 3.133) * .83, true];
  }

  function followDrop(lens, subject, direction, position) {
    const { side, trail, eye } = lens.follow;
    const x = subject.x + direction.z * side - direction.x * trail;
    // Keep the camera on the runout side of the lip as it takes up the follow.
    const z = Math.max(lens.panFrom[1], subject.z - direction.x * side - direction.z * trail);
    return position.set(x, ground(x, z) + eye, z);
  }

  function moveCamera(shot, drop, seconds, cut, camera, sun) {
    const { lens, id } = shot;
    const open = drop ? smootherstep(seconds, drop.from + .10, drop.to + .68) : smoothstep(seconds, 2.8, 7.8);
    focus.copy(point).addScaledVector(forward, lens.lead ? lerp(...lens.lead, open) : 0);
    focus.y += lens.focus;
    if (lens.panFrom) {
      const [x, z] = lens.panFrom;
      desiredEye.set(x, ground(x, z) + lens.eye, z);
      if (open > 0) desiredEye.lerp(followDrop(lens, point, forward, trackingEye), open);
      const reveal = smoothstep(seconds, drop.from - .80, drop.from + .27);
      next.copy(drop.edge);
      next.y += 1;
      focus.lerp(next, 1 - reveal);
    } else if (lens.position) {
      const truck = smoothstep(seconds, 1, 7.6);
      const x = lerp(lens.position[0], lens.endPosition[0], truck);
      const z = lerp(lens.position[1], lens.endPosition[1], truck);
      desiredEye.set(x, ground(x, z) + lens.eye, z);
      const reveal = smoothstep(seconds, 3, 7.5);
      focus.x = lerp(focus.x, finalMark.x - 2.65, reveal);
      focus.z = lerp(focus.z, finalMark.z - .25, reveal);
    } else {
      const reveal = id === 'forest' ? smoothstep(seconds, 6.5, 9.8) : open;
      desiredEye.copy(point)
        .addScaledVector(across, lerp(...lens.side, open))
        .addScaledVector(forward, lerp(...lens.along, reveal));
      desiredEye.y = Math.max(point.y + lens.eye, ground(desiredEye.x, desiredEye.z) + .95);
      if (id === 'forest') focus.addScaledVector(across, -1.25 * reveal);
    }
    const follow = cut ? 1 : damp(0, 1, 10, sampleInterval);
    camera.position.copy(eye.lerp(desiredEye, follow));
    camera.fov = lerp(...lens.fov, open);
    camera.lookAt(target.lerp(focus, cut ? 1 : damp(0, 1, 13, sampleInterval)));
    if (lens.hold) {
      const { position: [x, height, z], pitch, yaw, fov, blend } = lens.hold;
      const settle = smootherstep(seconds, ...blend);
      holdRotation.setFromEuler(turn.set(MathUtils.degToRad(pitch), MathUtils.degToRad(yaw), 0));
      camera.position.lerp(holdEye.set(x, ground(x, z) + height, z), settle);
      camera.quaternion.slerp(holdRotation, settle);
      camera.fov = lerp(camera.fov, fov, settle);
    }
    camera.updateProjectionMatrix();
    if (sun?.castShadow && cut) {
      shot.path.getPointAt(.5, shadowCenter);
      shadowCenter.y = ground(shadowCenter.x, shadowCenter.z);
      sun.target.position.copy(shadowCenter);
      sun.position.copy(shadowCenter).add(sunOffset);
      sun.shadow.needsUpdate = true;
    }
  }

  function treeViews(shot) {
    const { lens } = shot;
    if (lens.position) {
      const views = [lens.position, lens.endPosition].map(([x, z]) => new Vector3(x, ground(x, z) + lens.eye, z));
      if (lens.hold) {
        const [x, height, z] = lens.hold.position;
        views.push(new Vector3(x, ground(x, z) + height, z));
      }
      return views;
    }
    const steps = Math.ceil(shot.path.getLength() / 14);
    const views = Array.from({ length: steps + 1 }, (_, index) => {
      const u = index / steps, point = shot.path.getPointAt(u), direction = shot.path.getTangentAt(u);
      if (lens.panFrom) return followDrop(lens, point, direction, new Vector3());
      point.addScaledVector(new Vector3(direction.z, 0, -direction.x), lerp(...lens.side, u));
      point.addScaledVector(direction, lerp(...lens.along, u));
      point.y = ground(point.x, point.z) + lens.eye;
      return point;
    });
    if (lens.panFrom) {
      const [x, z] = lens.panFrom;
      views.unshift(new Vector3(x, ground(x, z) + lens.eye, z));
    }
    return views;
  }

  function rehearseFrusta(camera, drops) {
    const rehearsal = camera.clone();
    const clip = new Matrix4();
    rehearsal.aspect = Math.max(camera.aspect, 1.95);
    return [null, ...shots].map((shot, index) => {
      const frusta = [];
      const drop = drops[index - 1];
      for (let sample = 0; sample <= samplesPerShot; sample++) {
        const seconds = sample * sampleInterval;
        if (shot) {
          placeSubject(shot, drop, seconds, progress(shot, seconds, drop));
          moveCamera(shot, drop, seconds, sample === 0, rehearsal);
        } else {
          const { z } = campMotion(seconds);
          point.set(campX, ground(campX, z) + .025, z);
          campTake.frame(rehearsal, seconds, point, sampleInterval, filmPush);
        }
        if (sample % 8 !== 0 && sample !== samplesPerShot) continue;
        rehearsal.updateMatrixWorld(true);
        clip.copy(rehearsal.projectionMatrix);
        // Include crowns between the camera samples and just beyond the frame.
        clip.elements[0] *= .8;
        clip.elements[5] *= .8;
        frusta.push(new Frustum().setFromProjectionMatrix(clip.multiply(rehearsal.matrixWorldInverse)));
      }
      return frusta;
    });
  }

  function playTimeline(world, { camera, simulation, skis }, adaptiveResolution) {
    if (!skis) throw new Error('Performance skis are unavailable');
    const controller = world.humanoid.actors.get('rider')?.gameCharacterController;
    if (!controller?.setAnimationOverride) throw new Error('Performance ski animation is unavailable');
    const drops = shots.map(markDrop);
    const sightlines = shots.map(treeViews);
    const [campFrusta, ...frusta] = rehearseFrusta(camera, drops);
    const poleBeats = [[campPlant], ...shots.map((shot, index) => drops[index]?.strokes
      ?? (shot.id === 'ice-lake' ? [lakeStroke] : []))];
    const forestSightline = [...sightlines[2], ...sightlines[3]];
    sightlines[2] = forestSightline;
    sightlines[3] = forestSightline;
    const forestFrusta = [...frusta[2], ...frusta[3]];
    frusta[2] = forestFrusta;
    frusta[3] = forestFrusta;
    const lakeGuide = world.scene.getObjectByName('film-npc-performance-lake-talk');
    const lakeListener = world.scene.getObjectByName('film-npc-performance-lake-listen');
    const resumeSkiDrive = yieldSkiDrive(simulation, skis);
    const pose = createFilmPoseSampler(world, riderAppearance, renderedFloor);
    const budget = createFilmRenderBudget(world.renderer, adaptiveResolution);
    let writeCamera;
    const stopCamera = world.onFixedUpdate(() => writeCamera?.());
    const sun = world.scene.children.find(object => object.isDirectionalLight);
    let renderFrame, lastFrame, lastDraw = -Infinity, carry = 0, tick = 0, lastShot = -1;
    let shown = false;
    let paintedTime = 0;

    return new Promise((resolve, reject) => {
      function finish(error) {
        cancelAnimationFrame(renderFrame);
        cancelDescent = null;
        stopCamera();
        pose.dispose();
        resumeSkiDrive();
        budget.restore();
        renderScale = budget.scale;
        if (error) reject(error);
        else resolve();
      }
      function update(now) {
        try {
          // A hitch can delay the next sample, but it cannot queue several costly world steps.
          carry = lastFrame === undefined ? 1 : Math.min(carry + (now - lastFrame) / (1000 * sampleInterval), 1.99);
          lastFrame = now;
          let hasCut = false;
          if (carry >= 1 && tick <= (1 + shots.length) * samplesPerShot) {
            const index = Math.min(Math.floor(tick / samplesPerShot), shots.length);
            const shot = shots[index - 1];
            const drop = drops[index - 1];
            const cut = index !== lastShot;
            const seconds = (tick - index * samplesPerShot) * sampleInterval;
            shotNumber = index + 1;
            elapsed = tick * sampleInterval;
            if (cut) {
              activeShot = shot;
              setTreeSightline(shot ? sightlines[index - 1] : campSightline, shot ? frusta[index - 1] : campFrusta);
              riderAppearance.stabilizeFilmPose(true);
              vehicleGrounding.setFilmSkiSurface(skiSurface);
              snowContacts.setFilmSkiWake(shot?.wake);
              if (lakeGuide) lakeGuide.userData.performanceCue = undefined;
              if (lakeListener) lakeListener.userData.performanceCue = undefined;
            }
            let selection;
            if (shot) {
              moveSkis(shot, drop, seconds, cut, simulation, skis);
              selection = skiAction(shot, seconds, drop);
              phase = !skis.grounded ? 'airborne' : selection[0] === 'landing' ? 'landing'
                : shot.id === 'guard-hut' && selection[0] === 'idle' ? 'hold' : 'glide';
              writeCamera = () => moveCamera(shot, drop, seconds, cut, camera, sun);
              if (shot.id === 'ice-lake') {
                if (lakeGuide) lakeGuide.userData.performanceCue = {
                  gesture: accent(seconds, 2.55, 3.8, 5.4, 6.6), look: -.26 * accent(seconds, 1.25, 2.75, 5.4, 7.4),
                };
                if (lakeListener) lakeListener.userData.performanceCue = {
                  gesture: accent(seconds, 4.15, 4.55, 4.65, 5.05), look: -.42 * accent(seconds, 2.45, 3.8, 6.1, 7.5),
                };
              }
            } else {
              selection = moveCampSkis(seconds, cut, simulation, skis);
              phase = selection[0] === 'idle' ? 'establish'
                : seconds < filmPush.contact ? 'wind-up' : selection[0] === 'start' ? 'push-off' : 'glide';
              writeCamera = () => campTake.frame(camera, seconds, skis.position, sampleInterval, filmPush);
            }
            const [clip, timeSeconds, loop] = selection;
            action = clip;
            controller.setAnimationOverride({ stateId: skiClips[clip], timeSeconds, loop });
            world.step({ humanoid: input }, 1);
            writeCamera = undefined;
            pose.capture(cut);
            if (cut) world.resetCameraInterpolation();
            lastShot = index;
            carry--;
            tick++;
            hasCut = cut;
          }
          const ending = tick > (1 + shots.length) * samplesPerShot;
          if (hasCut || ending || now - lastDraw >= 8) {
            const alpha = hasCut || ending ? 1 : clamp(carry, 0, 1);
            const at = Math.max(lastShot * secondsPerShot, (tick - 2 + alpha) * sampleInterval);
            const local = at - lastShot * secondsPerShot;
            const looks = lastShot === 2 ? .61 * accent(local, 2.65, 3.9, 5.35, 6.42) : 0;
            const nod = lastShot === 2 ? .14 * accent(local, 4.4, 4.68, 4.82, 5.16) : 0;
            const beat = poleBeats[lastShot].find(({ contact, lift }) => local >= contact - .16 && local < lift);
            const pole = beat && { ...beat, id: lastShot * secondsPerShot + beat.contact, seconds: local };
            budget.beforeDraw(now, hasCut, ending);
            renderScale = budget.scale;
            const plants = pose.render(alpha, hasCut ? 0 : Math.max(0, at - paintedTime), looks, nod, pole);
            if (plants.length) snowContacts.plantSkiPoles(plants, skis.yaw);
            paintedTime = at;
            lastDraw = now;
          }
          if (!shown) { shown = true; campTake.show(); }
          if (ending) finish();
          else renderFrame = requestAnimationFrame(update);
        } catch (error) { finish(error); }
      }
      cancelDescent = () => finish();
      renderFrame = requestAnimationFrame(update);
    });
  }

  return {
    inspect() {
      if (shotNumber === 1) return {
        durationSeconds, departureSeconds, polePush: { ...filmPush },
        elapsed, phase, shotNumber, shotLabel: '营地起步', speed, action, renderScale,
      };
      return { durationSeconds, elapsed, phase, shotNumber, shotLabel: shots[shotNumber - 2].label, speed, clearance, action, renderScale };
    },
    async play(context) {
      const run = {};
      activeRun = run;
      shotNumber = 1;
      elapsed = 0;
      phase = 'staging';
      action = null;
      activeShot = undefined;
      setTreeSightline(campSightline);
      riderAppearance.stabilizeFilmPose(true);
      vehicleGrounding.setFilmSkiSurface(skiSurface);
      snowContacts.setFilmSkiWake();
      try {
        const stage = await campTake.stage(context.world);
        if (activeRun !== run) return;
        await context.world.stop();
        if (activeRun === run) await playTimeline(context.world, stage, context.profile.lighting);
        if (activeRun === run) phase = 'ended';
      } catch (error) {
        phase = 'error';
        throw error;
      } finally {
        if (activeRun === run) activeRun = null;
      }
    },
    stop() {
      activeRun = null;
      campTake.stop();
      cancelDescent?.();
      setTreeSightline(undefined);
      riderAppearance.stabilizeFilmPose(false);
      vehicleGrounding.setFilmSkiSurface(undefined);
      snowContacts.setFilmSkiWake();
    },
  };
}
