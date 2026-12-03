import { onFixedEffects } from './fixed-effects.js';
import { DynamicDrawUsage, Euler, IcosahedronGeometry, InstancedMesh, MathUtils, Object3D } from 'three';

const capacity = 144;

export function installBranchSnow(world, root, material, height) {
  const geometry = new IcosahedronGeometry(1, 2);
  const vertices = geometry.getAttribute('position');
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
    const bulge = 1 + .11 * Math.sin(x * 7 + z * 4) + .09 * Math.cos(y * 8 - z * 5);
    vertices.setXYZ(i, x * bulge, Math.max(-.69, y * bulge), z * bulge);
  }
  geometry.computeVertexNormals();
  const mesh = new InstancedMesh(geometry, material, capacity);
  mesh.name = 'Falling and settled branch snow';
  mesh.userData.castPresentationShadow = true;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.count = 0;
  root.add(mesh);

  const pieces = [];
  const transform = new Object3D(), source = new Euler(0, 0, 0, 'YXZ');
  let dropped = 0, last = null, changed = false;
  function release(canopy, outward, strength) {
    const { matrix, loads, spread, height: treeHeight, anchor } = canopy;
    source.setFromRotationMatrix(transform.matrix.extractRotation(matrix));
    for (const [i, load] of loads.entries()) {
      const position = load.centre.clone().applyMatrix4(matrix);
      const heading = Math.atan2(position.z - anchor.z, position.x - anchor.x);
      const variance = .5 + .5 * Math.sin(i * 4.75 + anchor.x * .71);
      const burst = (.18 + variance * .73) * (.7 + .5 * strength);
      const long = MathUtils.clamp(load.long * spread, .17, 1.23);
      const wide = MathUtils.clamp(load.wide * spread, .13, .74);
      const tall = MathUtils.clamp(load.tall * treeHeight * .69, .14, .79);
      pieces.push({ position, long, wide, tall, yaw: -load.angle + source.y,
        vx: Math.cos(heading) * burst + outward.x * .22, vz: Math.sin(heading) * burst + outward.z * .22,
        vy: -.48 - variance * .75, roll: 0, spin: (variance - .45) * 3.2,
        delay: .025 + .14 * variance + .19 * load.centre.y, ground: null, settled: false,
        floor: height(position.x, position.z) ?? anchor.y });
    }
    if (pieces.length > capacity) pieces.splice(0, pieces.length - capacity);
    dropped += loads.length;
    last = { x: anchor.x, z: anchor.z, pieces: loads.length };
    changed = true;
  }
  function update(dt) {
    for (const piece of pieces) {
      if (piece.settled) continue;
      changed = true;
      piece.delay -= dt;
      if (piece.delay > 0) continue;
      const { position } = piece;
      piece.vy -= 9.81 * dt;
      position.x += piece.vx * dt;
      position.z += piece.vz * dt;
      position.y += piece.vy * dt;
      piece.roll += piece.spin * dt;
      if (position.y - piece.floor > 2.1) continue;
      piece.floor = height(position.x, position.z) ?? piece.floor;
      if (position.y - piece.floor > piece.tall * .45) continue;
      if (piece.ground === null) {
        piece.ground = piece.floor;
        piece.vx *= .38;
        piece.vz *= .38;
        piece.vy = Math.min(1.85, -piece.vy * .18);
      } else {
        piece.vy = 0;
        piece.settled = true;
      }
      position.y = piece.floor + piece.tall * (piece.settled ? .17 : .45);
    }
  }
  function render() {
    if (!changed) return;
    for (const [i, piece] of pieces.entries()) {
      transform.position.copy(piece.position);
      transform.rotation.set(0, piece.yaw, piece.settled ? 0 : piece.roll, 'YXZ');
      const spread = piece.settled ? 1.21 : 1;
      transform.scale.set(piece.long * spread, piece.tall * (piece.settled ? .52 : 1), piece.wide * spread);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
    }
    mesh.count = pieces.length;
    mesh.instanceMatrix.needsUpdate = true;
    changed = false;
  }
  const stop = onFixedEffects(world, ({ deltaSeconds }) => update(deltaSeconds));
  const reset = world.onReset(() => {
    pieces.length = dropped = 0;
    last = null;
    changed = true;
  });
  world.onDispose(() => { stop(); reset(); geometry.dispose(); });
  return {
    release, render,
    inspect: () => ({ dropped, last, falling: pieces.filter(piece => !piece.settled).length,
      settled: pieces.filter(piece => piece.settled).length }),
  };
}
