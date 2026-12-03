import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';
import { layout } from './layout.js';

const riderId = 'rider', skiId = 'skis';
const start = layout.campTake.skiStart;
const fire = layout.fires.find(item => item.id === 'campfire');
const fireFocus = new Vector3(fire.x, layout.baseAltitude + 1.05, fire.z);
export const campDepartureSeconds = 3.6;
export const campPolePush = { from: 5.94, contact: 6.05, to: 6.25, speedGain: 3.1 };
const lensPath = new CatmullRomCurve3([
  new Vector3(14.9, 2.32, 8.15),
  new Vector3(10.5, 2.12, 7.2),
  new Vector3(5.7, 1.85, 4.8),
  new Vector3(5.95, 1.91, .95),
  new Vector3(7.05, 2.43, -6),
], false, 'catmullrom', .4);
const fastLensPath = new CatmullRomCurve3([
  new Vector3(10.7, 1.68, 6.3),
  new Vector3(4.85, 1.33, 3.6),
  new Vector3(3.45, 1.22, -2.7),
  new Vector3(5.6, 1.67, -6.9),
  new Vector3(6.25, 2.25, -8.2),
], false, 'catmullrom', .4);

function waitOnWorld(world, ready, label) {
  return new Promise((resolve, reject) => {
    const stop = world.onAfterFixedUpdate(() => {
      if (!ready()) return;
      stop();
      clearTimeout(timeout);
      resolve();
    });
    const timeout = setTimeout(() => {
      stop();
      reject(new Error(`Camp take timed out waiting for ${label}`));
    }, 10000);
  });
}

function samplePoleTips(world) {
  let mesh;
  world.humanoid.objects.get(skiId).traverse(node => {
    if (node.isSkinnedMesh && node.name.includes('SkiPoles_001')) mesh = node;
  });
  if (!mesh) return () => [];
  const vertices = mesh.geometry.getAttribute('position');
  const tips = [-1, 1].map(side => {
    let bottom = Infinity, tip = -1;
    for (let index = 0; index < vertices.count; index++) {
      if (vertices.getX(index) * side > 0 && vertices.getY(index) < bottom) {
        bottom = vertices.getY(index);
        tip = index;
      }
    }
    return tip;
  });
  const point = new Vector3();
  return () => world.withPresentation(() => {
    mesh.updateWorldMatrix(true, false);
    mesh.updateMatrixWorld(true);
    return tips.filter(index => index >= 0).map(index => {
      mesh.getVertexPosition(index, point).applyMatrix4(mesh.matrixWorld);
      return [point.x, point.z];
    });
  });
}

function addSkiPush(simulation, skis, direction, deltaSpeed) {
  if (!skis.grounded || skis.submerged || deltaSpeed <= 0) return;
  direction.set(Math.sin(skis.yaw), 0, Math.cos(skis.yaw));
  if (simulation.environment.hasVehicleRig(skiId)) {
    const mass = skis.spec.bodyPhysics?.mass ?? 100;
    const impulse = direction.multiplyScalar(mass * deltaSpeed).toArray();
    skis.velocity.copy(simulation.environment.applyVehicleImpulse(skiId, impulse).linear);
  } else skis.velocity.addScaledVector(direction, deltaSpeed);
}

export function createCampTake(cameras, snowContacts, onStart) {
  const durationSeconds = 10, departureSeconds = campDepartureSeconds, polePush = campPolePush;
  const subject = new Vector3(), focus = new Vector3(), eye = new Vector3(), direction = new Vector3();
  let stopTake, staged = false, elapsed = 0, phase = 'staging', trackingX, trackingY, trackingZ;

  function frame(camera, time, position, interval = 1 / 60, filmPush) {
    subject.copy(position);
    trackingX = time === 0 ? subject.x : MathUtils.damp(trackingX, subject.x, 10, interval);
    trackingY = time === 0 ? subject.y : MathUtils.damp(trackingY, subject.y, 12, interval);
    trackingZ = time === 0 ? subject.z : MathUtils.damp(trackingZ, subject.z, 11, interval);
    subject.x = trackingX;
    subject.y = trackingY;
    const push = filmPush ?? polePush;
    const followDelay = (filmPush ? .95 : 1.6) * (subject.z - trackingZ) * MathUtils.smoothstep(time, push.from, push.contact + .14)
      * (1 - MathUtils.smoothstep(time, push.to, push.to + .9));
    (filmPush ? fastLensPath : lensPath).getPoint(time / durationSeconds, eye);
    camera.position.copy(subject).add(eye);
    camera.position.z -= followDelay;
    subject.y += .82;
    subject.z += .6 * MathUtils.smoothstep(time, 6.5, 9.7) - followDelay * .48;
    focus.copy(fireFocus).lerp(subject, filmPush ? .72 + .28 * MathUtils.smoothstep(time, .08, 1.75)
      : .46 + .54 * MathUtils.smoothstep(time, .15, 3.65));
    camera.fov = filmPush ? 41 + 5 * MathUtils.smoothstep(time, 4.25, 9.6) : 43 + 3 * MathUtils.smoothstep(time, 7.2, durationSeconds);
    camera.updateProjectionMatrix();
    camera.lookAt(focus);
  }

  async function stage(world) {
    if (staged) await world.reset();
    staged = true;
    await world.start();
    cameras.select('npc-campfire');
    const camera = cameras.useTakeCamera();
    const board = { actorId: riderId, instanceId: skiId };
    let result = await world.execute({ type: 'vehicle.enter', ...board });
    if (result.status === 'rejected') {
      await world.execute({ type: 'vehicle.approach', ...board });
      result = await world.execute({ type: 'vehicle.enter', ...board });
    }
    if (result.status === 'rejected') throw new Error(`Camp take could not mount skis: ${result.error.code}`);
    await waitOnWorld(world, () => {
      const { humanoid } = world.snapshot();
      return humanoid?.mountedInstanceId === skiId && !humanoid.transition.kind;
    }, 'ski mount');
    await waitOnWorld(world, () => {
      const { positionWorldMetersXYZ: [x, , z], motion } = world.getEntityState(skiId);
      return Math.hypot(x - start[0], z - start[1]) < .12 && motion?.isGrounded;
    }, 'staged position');
    const simulation = world.humanoid.simulation;
    const skis = simulation.vehicles.find(vehicle => vehicle.spec.id === skiId);
    return { camera, simulation, skis, poleTips: samplePoleTips(world) };
  }

  return {
    stage,
    frame,
    show: onStart,
    inspect: () => ({ durationSeconds, departureSeconds, elapsed, phase, polePush: { ...polePush } }),
    async play({ world }) {
      elapsed = 0;
      phase = 'staging';
      const { camera, simulation, skis, poleTips } = await stage(world);
      const input = world.acquireRemoteInput();
      function followSkis(time) {
        direction.fromArray(world.getEntityState(skiId).positionWorldMetersXYZ);
        frame(camera, time, direction);
      }
      followSkis(0);
      world.resetCameraInterpolation();
      world.render();
      phase = 'establish';
      onStart();

      return new Promise((resolve, reject) => {
        const initialTick = world.snapshot().simulationTick;
        const stopTick = world.onFixedUpdate(({ step }) => {
          const previous = elapsed;
          elapsed = Math.min((step.tick - initialTick) / 60, durationSeconds);
          if (phase === 'establish' && elapsed >= departureSeconds) {
            phase = 'push-off';
            queueMicrotask(() => {
              if (!stopTake) return;
              try { input.submit({ sequence: 0, heldKeys: ['KeyW'], keyEdges: [{ code: 'KeyW', kind: 'down' }] }); }
              catch (error) { finish(error); }
            });
          }
          if (elapsed >= polePush.from && previous < polePush.to) {
            const contact = previous < polePush.contact && elapsed >= polePush.contact;
            const impulse = polePush.speedGain * (MathUtils.smoothstep(elapsed, polePush.from, polePush.to)
              - MathUtils.smoothstep(previous, polePush.from, polePush.to));
            queueMicrotask(() => {
              if (!stopTake) return;
              try {
                addSkiPush(simulation, skis, direction, impulse);
                if (contact && skis.grounded) snowContacts.plantSkiPoles(poleTips(), skis.yaw);
              } catch (error) { finish(error); }
            });
          }
          if (elapsed >= departureSeconds + 3.13 && phase === 'push-off') phase = 'glide';
          try { followSkis(elapsed); }
          catch (error) {
            stopTick();
            queueMicrotask(() => finish(error));
            return;
          }
          if (elapsed === durationSeconds) {
            stopTick();
            queueMicrotask(() => {
              if (!stopTake) return;
              try {
                world.stop();
                world.resetCameraInterpolation();
                world.render();
                phase = 'ended';
                finish();
              } catch (error) { finish(error); }
            });
          }
        });
        function finish(error) {
          stopTake = null;
          stopTick();
          input.dispose();
          if (error) {
            phase = 'error';
            reject(error);
          }
          else resolve();
        }
        stopTake = () => finish();
      });
    },
    stop() { stopTake?.(); },
  };
}
