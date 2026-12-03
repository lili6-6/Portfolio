import { Euler, MathUtils, Vector3 } from 'three';

const supported = new Set(['motorcycle', 'ski', 'sled', 'hover']);
const { clamp, damp, lerp, smoothstep } = MathUtils;
const maxPitch = .73, maxRoll = .36;
const stoppedRotation = { x: 0, y: 0, z: 0 };

// Collision impulses move the chassis. Steering and the terrain own its attitude.
export function installLandingAssist(world, groundHeight) {
  const runtime = world.humanoid;
  const pose = new Euler(0, 0, 0, 'YXZ'), up = new Vector3(0, 1, 0);
  const impactYawRate = new WeakMap();
  let releaseSubstep;

  function bind() {
    releaseSubstep?.();
    const { simulation } = runtime, environment = simulation.environment;
    let lastBody, lastVehicle, lastRevision, hoverHeading, groundContactSeconds = 0;

    releaseSubstep = environment.beforePhysicsSubstep((_fraction, dt) => {
      const rider = simulation.actors.get('rider'), mounted = rider?.vehicle;
      const vehicle = mounted && supported.has(mounted.spec.mode) && !mounted.submerged ? mounted : undefined;
      const body = vehicle ? environment.vehicleRigs.get(vehicle.spec.id)?.body : undefined;
      if (lastBody !== body) {
        if (lastBody?.isValid()) lastBody.setEnabledRotations(true, true, true, true);
        body?.setEnabledRotations(false, false, false, true);
        lastBody = body;
      }
      if (lastVehicle !== vehicle || lastRevision !== rider?.teleportRevision) {
        if (lastVehicle) impactYawRate.delete(lastVehicle);
        groundContactSeconds = 0;
        hoverHeading = undefined;
        lastVehicle = vehicle;
        lastRevision = rider?.teleportRevision;
      }
      if (!vehicle) return;

      const { x, y, z } = vehicle.position;
      const { x: vx, y: vy, z: vz } = vehicle.velocity;
      const ground = groundHeight(x, z, y);
      const clearance = ground === null ? Infinity : y - ground;
      if (vehicle.motion.hover) {
        const supported = !vehicle.motion.hover.airborne && clearance <= 1.85;
        groundContactSeconds = supported ? Math.min(.25, groundContactSeconds + dt) : 0;
        if (hoverHeading === undefined || groundContactSeconds >= .12) {
          hoverHeading = vehicle.yaw;
        } else if (vehicle.yaw !== hoverHeading) {
          vehicle.velocity.applyAxisAngle(up, hoverHeading - vehicle.yaw);
          vehicle.yaw = hoverHeading;
          vehicle.rotation.setFromEuler(pose.set(-vehicle.pitch, hoverHeading, vehicle.roll));
        }
        return;
      }
      if (!body?.isEnabled()) return;

      const speed = Math.hypot(vx, vz);
      const sine = Math.sin(vehicle.yaw), cosine = Math.cos(vehicle.yaw);
      const hasSupport = clearance >= -.65 || vehicle.grounded;
      const lead = vehicle.grounded || speed < .5 ? 0 : Math.min(.12, 2.4 / speed);
      const px = x + vx * lead, pz = z + vz * lead;
      const wheelbase = vehicle.spec.wheelPhysics?.halfWheelbase ?? 1.0;
      const front = groundHeight(px + sine * wheelbase, pz + cosine * wheelbase, y);
      const rear = groundHeight(px - sine * wheelbase, pz - cosine * wheelbase, y);
      const right = groundHeight(px + cosine, pz - sine, y);
      const left = groundHeight(px - cosine, pz + sine, y);
      const grade = hasSupport && front !== null && rear !== null ? (front - rear) / (2 * wheelbase) : 0;
      const bank = hasSupport && right !== null && left !== null ? Math.atan2(right - left, 2) : 0;
      const longitudinal = vx * sine + vz * cosine;
      const slopeVelocity = clamp(grade, -1, 1) * longitudinal;
      const closing = Math.max(0, slopeVelocity - vy);
      const approach = vehicle.grounded ? 1 : hasSupport ? 1 - smoothstep(clearance, .7, 1.9 + Math.min(3, closing * .19)) : 0;
      const flightPitch = clamp(Math.atan2(vy, Math.max(6, speed)) * .20, -.24, .16);
      const pitchTarget = clamp(lerp(flightPitch, Math.atan(grade), approach), -maxPitch, maxPitch);
      const lean = vehicle.motion.wheelPhysics && vehicle.grounded ? vehicle.steering * smoothstep(speed, 1, 8) * .16 : 0;
      const rollTarget = clamp(bank * approach + lean, -maxRoll, maxRoll);
      const response = 6 + 11 * approach;
      vehicle.pitch = damp(clamp(vehicle.pitch, -maxPitch, maxPitch), pitchTarget, response, dt);
      vehicle.roll = damp(clamp(vehicle.roll, -maxRoll, maxRoll), rollTarget, response, dt);

      // Delay yaw control across first contact and release it gradually on steady snow.
      const stableContact = vehicle.grounded && vy - slopeVelocity < 1.9;
      groundContactSeconds = stableContact ? Math.min(.25, groundContactSeconds + dt) : 0;
      const settled = smoothstep(groundContactSeconds, .065, .24);
      const turnSpeed = smoothstep(speed, .15, 3.5) * lerp(1.6, .52, smoothstep(speed, 5, 27));
      const sensitivity = clamp(vehicle.spec.steer, .7, 1.3);
      const driveDirection = vehicle.spec.reverseSpeed > 0 && longitudinal < -.12 ? -1 : 1;
      vehicle.yaw -= vehicle.steering * turnSpeed * sensitivity * settled * driveDirection * dt;
      const impact = impactYawRate.get(vehicle) ?? 0;
      if (Math.abs(impact) > .015) {
        vehicle.yaw += impact * dt;
        impactYawRate.set(vehicle, impact * Math.exp(-dt / .14));
      } else {
        impactYawRate.delete(vehicle);
      }
      vehicle.rotation.setFromEuler(pose.set(-vehicle.pitch, vehicle.yaw, vehicle.roll));
      body.setRotation(vehicle.rotation, true);
      const motion = vehicle.motion.wheelPhysics ?? vehicle.motion.body;
      body.setAngvel(stoppedRotation, true);
      motion?.angularVelocity.set(0, 0, 0);
    });
  }

  bind();
  const stopRebind = runtime.onSimulationReplaced(bind);
  world.onDispose(() => { stopRebind(); releaseSubstep?.(); });
  return function turnOnImpact(vehicle, yawRate) {
    if (!supported.has(vehicle.spec.mode) || vehicle.motion.hover || vehicle.submerged) return false;
    impactYawRate.set(vehicle, yawRate);
    return true;
  };
}
