import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, MathUtils, Mesh, MeshBasicMaterial, Object3D, Quaternion, Vector3 } from 'three';
import { snowCollisionBounds, terrainEndZ, terrainStartZ } from './high-relief.js';
import { layout } from './layout.js';

const chunkSize = 128;
const { clamp } = MathUtils;

export function createFilmObstacles(world) {
  const chunks = new Map(), hulls = new Map(), trees = [], rocks = [];
  const marker = new Object3D(), point = new Vector3();
  const trunk = new CylinderGeometry(.43, .5, 1, 7, 1, true);
  const material = new MeshBasicMaterial();

  function region(kind, x, y, z) {
    const column = Math.floor(x / chunkSize), row = Math.floor(z / chunkSize);
    const id = 'film-collisions-' + kind + '-' + column + '-' + row;
    if (!chunks.has(id)) {
      const root = new Group();
      root.layers.set(1);
      root.position.set(column * chunkSize, y, row * chunkSize);
      chunks.set(id, { kind, root, trees: [], positions: [], indices: [] });
    }
    return chunks.get(id);
  }

  function hullPoints(source) {
    if (hulls.has(source)) return hulls.get(source);
    const vertices = source.getAttribute('position'), unique = new Map();
    for (let i = 0; i < vertices.count; i++) {
      const point = [vertices.getX(i), vertices.getY(i), vertices.getZ(i)];
      unique.set(point.map(value => Math.round(value * 1e6)).join(','), point);
    }
    // The hull solver uses vertices. Store each distinct point once in the collision-only mesh.
    const points = [...unique.values()];
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points.flat(), 3));
    geometry.setIndex(Array.from({ length: Math.ceil(points.length / 3) * 3 }, (_, index) => index % points.length));
    hulls.set(source, geometry);
    return geometry;
  }

  function solid(kind, group, geometry, position, scale, rotation = [0, 0, 0]) {
    marker.position.set(...position);
    marker.scale.set(...scale);
    marker.rotation.set(...rotation);
    marker.updateMatrix();
    const matrix = group.matrixWorld.clone().multiply(marker.matrix);
    const [x, y, z] = matrix.elements.slice(12, 15);
    const chunk = region(kind, x, y, z);
    matrix.setPosition(x - chunk.root.position.x, y - chunk.root.position.y, z - chunk.root.position.z);
    if (kind !== 'props') {
      const vertices = geometry.getAttribute('position'), index = geometry.index;
      const offset = chunk.positions.length / 3;
      for (let i = 0; i < vertices.count; i++) {
        point.fromBufferAttribute(vertices, i).applyMatrix4(matrix);
        chunk.positions.push(point.x, point.y, point.z);
      }
      for (let i = 0; i < (index?.count ?? vertices.count); i++) chunk.indices.push(offset + (index ? index.getX(i) : i));
      return chunk;
    }
    const object = new Mesh(hullPoints(geometry), material);
    object.layers.set(1);
    object.matrixAutoUpdate = false;
    object.matrix.copy(matrix);
    chunk.root.add(object);
    return chunk;
  }

  function onSnowfield(x, z) {
    if (z < terrainStartZ || z > terrainEndZ) return false;
    const [left, right] = snowCollisionBounds(z, layout.halfWidth);
    return x >= left && x <= right;
  }

  function tree(group, height) {
    const { x, y, z } = group.position;
    if (!onSnowfield(x, z)) return;
    const diameter = Math.max(.10, height * .027);
    const top = Math.min(3.45, height * .87), bottom = -.26;
    const chunk = solid('trunks', group, trunk, [0, (top + bottom) / 2, 0], [diameter, top - bottom, diameter]);
    const record = { x, y, z, height, radius: diameter / 2 };
    trees.push(record);
    chunk.trees.push(record);
    return record;
  }

  function rock(group, outline, position, scale, rotation) {
    const { x, y, z } = group.position;
    if (!onSnowfield(x, z)) return;
    solid('rocks', group, outline, position, scale, rotation);
    rocks.push({ x, y, z, size: scale[1] });
  }

  function commit() {
    for (const [id, chunk] of chunks) {
      if (chunk.kind !== 'props') {
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new Float32BufferAttribute(chunk.positions, 3));
        geometry.setIndex(chunk.indices);
        const mesh = new Mesh(geometry, material);
        mesh.layers.set(1);
        chunk.root.add(mesh);
        chunk.surface = geometry;
      }
      chunk.indices = chunk.positions = null;
      world.addEntity({ id, role: 'terrain', object: chunk.root, physics: { kind: 'fixed',
        shape: chunk.kind === 'props' ? 'convex-hull' : 'trimesh',
        frictionRatio: chunk.kind === 'trunks' ? .18 : .62, restitutionRatio: 0 } });
    }
  }

  world.onDispose(() => {
    for (const geometry of hulls.values()) geometry.dispose();
    for (const chunk of chunks.values()) chunk.surface?.dispose();
    trunk.dispose();
    material.dispose();
  });
  return { tree, rock, solid, commit, trees, rocks, chunks };
}

export function installObstacleContacts(world, obstacles, turnOnImpact, shedSnow) {
  const runtime = world.humanoid;
  const stats = { bumps: 0, last: null };
  const approach = new Vector3(), origin = new Vector3();
  const up = new Vector3(0, 1, 0), yawRotation = new Quaternion(), collisionRotation = new Quaternion();
  let release;

  function bind() {
    release?.();
    const { simulation } = runtime, environment = simulation.environment;
    const physics = environment.borrowPhysics().world;
    let last, lastHitTime = -Infinity, lastCharacterStep = -Infinity, walkBump, rideBump;
    let activeOwner, activeRevision;

    function syncOwner(rider) {
      const owner = rider.vehicle ?? rider.controller;
      if (owner === activeOwner && rider.teleportRevision === activeRevision) return;
      activeOwner = owner;
      activeRevision = rider.teleportRevision;
      last = walkBump = rideBump = undefined;
      lastHitTime = lastCharacterStep = -Infinity;
    }

    function sideContact(collider, normal, point, position, vx, vz) {
      if (!collider || Math.abs(normal.y) > .55) return;
      const id = environment.colliderId(collider.handle);
      const chunk = obstacles.chunks.get(id);
      let tree, nx = normal.x, nz = normal.z;
      if (chunk?.kind === 'trunks') {
        let closest = Infinity;
        for (const item of chunk.trees) {
          const gap = Math.hypot(point.x - item.x, point.z - item.z);
          if (gap >= closest) continue;
          tree = item;
          closest = gap;
        }
        if (tree) { nx = position.x - tree.x; nz = position.z - tree.z; }
      }
      const length = Math.hypot(nx, nz);
      if (length < 1e-5) return;
      nx /= length;
      nz /= length;
      const incoming = -(nx * vx + nz * vz);
      if (incoming < Math.max(.18, Math.hypot(vx, vz) * .14)) return;
      return { id, kind: chunk?.kind ?? 'solid', tree, nx, nz, incoming, x: tree?.x ?? point.x, z: tree?.z ?? point.z };
    }

    function strongest(a, b) {
      return b && (!a || b.incoming > a.incoming) ? b : a;
    }

    function bump(hit, id, position, vx, vz) {
      if (!hit) return;
      const now = simulation.time;
      const sameFace = last && (hit.tree ? hit.tree === last.tree : hit.id === last.id &&
        Math.hypot(hit.x - last.x, hit.z - last.z) < 1.8 && hit.nx * last.nx + hit.nz * last.nz > .65);
      if (sameFace && now - last.seen < (hit.tree ? .8 : .55)) { last.seen = now; return; }
      if (now - lastHitTime < .18) return;
      const { nx, nz, incoming } = hit, speed = Math.hypot(vx, vz);
      const normalSide = (nx * vz - nz * vx) / speed;
      const offCenter = ((position.x - hit.x) * vz - (position.z - hit.z) * vx) / speed;
      const side = Math.abs(normalSide) > .035 ? Math.sign(normalSide) : offCenter < -.035 ? -1 : 1;
      const kick = new Vector3(vz / speed * side + .32 * nx, 0, -vx / speed * side + .32 * nz).normalize();
      const change = clamp(.19 + incoming * .023, .22, .40);
      const rate = side * clamp(.57 + incoming * .07, .62, .98);
      last = { ...hit, seen: now };
      lastHitTime = now;
      stats.bumps++;
      stats.last = { id, colliderId: hit.id, kind: hit.kind, x: hit.x, z: hit.z,
        sidewaysMetersPerSecond: change, yawRateRadiansPerSecond: rate };
      if (hit.tree) shedSnow(hit.tree, { x: nx, z: nz }, clamp(speed / 8, .45, 1));
      return { kick: kick.multiplyScalar(change), rate };
    }

    function controllerContact(controller, position, vx, vz) {
      let contact;
      for (let i = 0; i < controller.numComputedCollisions(); i++) {
        const hit = controller.computedCollision(i);
        if (hit?.collider) contact = strongest(contact, sideContact(hit.collider, hit.normal1, hit.witness1, position, vx, vz));
      }
      return contact;
    }

    function walk(rider) {
      if (lastCharacterStep === simulation.time) return;
      const dt = Math.min(simulation.time - lastCharacterStep, 1 / 60);
      lastCharacterStep = simulation.time;
      const character = rider.controller, { x: vx, z: vz } = character.velocity;
      if (character.traversal || character.swimming) { walkBump = undefined; return; }
      if (Math.hypot(vx, vz) >= .24) {
        const contact = controllerContact(character.controller, character.position, vx, vz);
        const impact = bump(contact, rider.id, character.position, vx, vz);
        if (impact) walkBump = { ...impact, elapsed: 0 };
      }
      if (!walkBump) return;
      const duration = .20;
      walkBump.elapsed = Math.min(duration, walkBump.elapsed + dt);
      const phase = walkBump.elapsed / duration;
      const from = character.body.translation(), target = character.body.nextTranslation();
      const { kick, rate } = walkBump, shift = dt * 1.85 * (1 - phase * .75);
      const safe = character.computeMovement({
        x: target.x - from.x + kick.x * shift, y: target.y - from.y, z: target.z - from.z + kick.z * shift,
      });
      character.body.setNextKinematicTranslation({ x: from.x + safe.x, y: from.y + safe.y, z: from.z + safe.z });
      const turn = rate * dt * 3.8 * (1 - phase);
      const yaw = Math.atan2(character.facing.x, character.facing.z) + turn;
      character.facing.set(Math.sin(yaw), 0, Math.cos(yaw));
      rider.player.yaw = Math.atan2(character.facing.x, character.facing.z);
      if (phase >= 1) walkBump = undefined;
    }

    function blockedAhead(rider, vehicle, rig, from, vx, vz, dt) {
      const speed = Math.hypot(vx, vz);
      approach.set(vx / speed, 0, vz / speed);
      if (speed - vehicle.velocity.dot(approach) < .28) return;
      const shape = rig.supportBody;
      const [width, , length] = shape.halfExtents ?? [shape.radius, 0, shape.radius];
      const sine = Math.sin(vehicle.yaw), cosine = Math.cos(vehicle.yaw);
      const depth = Math.abs(approach.x * sine + approach.z * cosine) * length +
        Math.abs(approach.x * cosine - approach.z * sine) * width;
      let contact;
      for (const shift of [0, -.65, .65]) {
        origin.set(from.x + approach.z * width * shift, from.y + .65, from.z - approach.x * width * shift);
        const hit = rider.controller.ray(origin, approach, depth + speed * dt + .13,
          collider => environment.colliderId(collider.handle) !== vehicle.spec.id);
        if (!hit?.collider) continue;
        origin.addScaledVector(approach, hit.timeOfImpact);
        contact = strongest(contact, sideContact(hit.collider, hit.normal, origin, from, vx, vz));
      }
      return contact;
    }

    function rigidContact(rig, from, vx, vz) {
      let contact;
      for (const collider of rig.colliders) physics.contactPairsWith(collider, other => {
        if (other.isSensor() || rig.colliders.some(part => part.handle === other.handle)) return;
        physics.contactPair(collider, other, (manifold, flipped) => {
          const normal = manifold.normal();
          if (!flipped) { normal.x *= -1; normal.y *= -1; normal.z *= -1; }
          if (Math.abs(normal.y) > .55) return;
          if (manifold.numSolverContacts()) {
            for (let i = 0; i < manifold.numSolverContacts(); i++) {
              contact = strongest(contact, sideContact(other, normal, manifold.solverContactPoint(i), from, vx, vz));
            }
          } else {
            for (let i = 0; i < manifold.numContacts(); i++) {
              if (manifold.contactDist(i) >= .018) continue;
              contact = strongest(contact, sideContact(other, normal, from, from, vx, vz));
              break;
            }
          }
        });
      });
      return contact;
    }

    function travelDirection(vehicle, vx, vz) {
      return vx * Math.sin(vehicle.yaw) + vz * Math.cos(vehicle.yaw) < 0 ? -1 : 1;
    }

    const releaseSubstep = environment.beforePhysicsSubstep((_fraction, dt) => {
      const rider = simulation.actors.get('rider');
      if (!rider || rider.nativeMountTransition) return;
      syncOwner(rider);
      const vehicle = rider.vehicle;
      if (!vehicle) { walk(rider); return; }
      const { x: vx, z: vz } = vehicle.velocity;
      if (Math.hypot(vx, vz) < .24) return;
      const rig = environment.vehicleRigs.get(vehicle.spec.id);
      if (!rig?.body.isEnabled() || !rig.body.isDynamic()) return;
      const from = rig.body.translation();
      return () => {
        const contact = rigidContact(rig, from, vx, vz) ?? blockedAhead(rider, vehicle, rig, from, vx, vz, dt);
        const impact = bump(contact, vehicle.spec.id, from, vx, vz);
        if (!impact) return;
        const body = rig.body, rate = impact.rate * travelDirection(vehicle, vx, vz);
        let torque;
        if (!turnOnImpact(vehicle, rate)) {
          const inverseInertia = body.effectiveWorldInvInertia().m22;
          if (inverseInertia > 1e-6) torque = [0, rate * .68 / inverseInertia, 0];
        }
        const result = environment.applyVehicleImpulse(vehicle.spec.id, impact.kick.multiplyScalar(body.mass()).toArray(), undefined, torque);
        vehicle.velocity.copy(result.linear);
        vehicle.speed = Math.hypot(result.linear.x, result.linear.z);
        (vehicle.motion.wheelPhysics ?? vehicle.motion.body ?? vehicle.motion.aircraft)?.angularVelocity.copy(result.angular);
      };
    });

    // Capture the drive's swept contact before it projects the kinematic ride's
    // speed along the obstacle. Rigid rides get their contacts from Rapier above.
    const driveHost = simulation.vehicleDriveHost;
    const stepDrive = driveHost.step, move = environment.move;
    let sweptRide;
    environment.move = function (position, delta, body, rotation, ...remaining) {
      const outer = sweptRide && !sweptRide.moving;
      if (outer) sweptRide.moving = true;
      let result;
      try { result = move.call(this, position, delta, body, rotation, ...remaining); }
      finally { if (outer) sweptRide.moving = false; }
      if (!outer || !result.blocked) return result;
      const { x, z } = delta, reach = Math.hypot(x, z);
      if (reach < sweptRide.dt * .24 || ((result.position.x - position.x) * x + (result.position.z - position.z) * z) / reach > reach - .001) return result;
      const vx = x / sweptRide.dt, vz = z / sweptRide.dt;
      const hit = controllerContact(environment.controller, position, vx, vz);
      if (hit && strongest(sweptRide.contact, hit) === hit) Object.assign(sweptRide, { contact: hit, body, vx, vz });
      return result;
    };
    driveHost.step = function (vehicle, input, dt, ...rest) {
      const rider = simulation.actors.get('rider');
      if (rider?.vehicle !== vehicle || rider.nativeMountTransition ||
          vehicle.motion.wheelPhysics || vehicle.motion.body || vehicle.motion.aircraft) {
        return stepDrive.call(this, vehicle, input, dt, ...rest);
      }
      syncOwner(rider);
      const sweep = { dt };
      sweptRide = sweep;
      let result;
      try { result = stepDrive.call(this, vehicle, input, dt, ...rest); }
      finally { sweptRide = undefined; }
      const impact = bump(sweep.contact, vehicle.spec.id, vehicle.position, sweep.vx, sweep.vz);
      if (impact) {
        vehicle.velocity.add(impact.kick);
        vehicle.speed = Math.hypot(vehicle.velocity.x, vehicle.velocity.z);
        rideBump = { body: sweep.body, rate: impact.rate * travelDirection(vehicle, sweep.vx, sweep.vz) };
      }
      if (!rideBump) return result;
      const turn = rideBump.rate * dt;
      yawRotation.setFromAxisAngle(up, turn);
      collisionRotation.copy(vehicle.collisionRotation ?? vehicle.rotation).premultiply(yawRotation);
      const body = vehicle.collisionBody ?? rideBump.body;
      if (!environment.withVehicleCollisions(vehicle.spec.id, () => environment.overlaps(vehicle.position, body, collisionRotation))) {
        vehicle.yaw += turn;
        vehicle.rotation.premultiply(yawRotation);
        vehicle.collisionRotation?.copy(collisionRotation);
      }
      rideBump.rate *= Math.exp(-dt / .14);
      if (Math.abs(rideBump.rate) < .015) rideBump = undefined;
      return result;
    };

    release = () => { releaseSubstep(); environment.move = move; driveHost.step = stepDrive; };
  }

  bind();
  const stop = runtime.onSimulationReplaced(() => {
    stats.bumps = 0;
    stats.last = null;
    bind();
  });
  world.onDispose(() => { stop(); release?.(); });
  return { inspect: () => ({ ...stats }), trees: obstacles.trees, rocks: obstacles.rocks };
}
