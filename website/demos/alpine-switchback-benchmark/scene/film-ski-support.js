import { MathUtils, Quaternion, Vector3 } from 'three';

function planeNormal(samples, field, normal) {
  let x = 0, z = 0, y = 0;
  for (const sample of samples) {
    x += sample.x;
    z += sample.z;
    y += sample[field];
  }
  x /= samples.length;
  z /= samples.length;
  y /= samples.length;
  let xx = 0, zz = 0, xz = 0, xy = 0, zy = 0;
  for (const sample of samples) {
    const dx = sample.x - x, dz = sample.z - z, dy = sample[field] - y;
    xx += dx * dx;
    zz += dz * dz;
    xz += dx * dz;
    xy += dx * dy;
    zy += dz * dy;
  }
  const determinant = xx * zz - xz * xz;
  if (determinant < 1e-5) return false;
  normal.set((xz * zy - zz * xy) / determinant, 1, (xz * xy - xx * zy) / determinant).normalize();
  return true;
}

export function createFilmSkiSupport() {
  const point = new Vector3(), soleNormal = new Vector3(), snowNormal = new Vector3();
  const identity = new Quaternion(), parent = new Quaternion(), local = new Quaternion(), target = new Quaternion();

  function sample(model, height) {
    const { mesh, vertices } = model.skis;
    const samples = [];
    // Attached skinning refreshes its bind inverse in updateMatrixWorld.
    mesh.updateMatrixWorld(true);
    for (const [index, vertex] of vertices.entries()) {
      mesh.getVertexPosition(vertex, point).applyMatrix4(mesh.matrixWorld);
      const { x, y, z } = point, ground = height(x, z);
      if (Number.isFinite(ground) && Math.abs(ground - y) < 1.2) {
        samples.push({ x, y, z, ground, binding: index % 3 === 1 });
      }
    }
    return samples;
  }

  function rotate(object, rotation) {
    object.parent.getWorldQuaternion(parent);
    local.copy(parent).invert().multiply(rotation).multiply(parent);
    object.quaternion.premultiply(local);
    object.updateMatrixWorld(true);
  }

  return {
    align(model, height, correction, beginPose, shiftUp) {
      const samples = sample(model, height);
      if (samples.length < 4 || !planeNormal(samples, 'y', soleNormal) || !planeNormal(samples, 'ground', snowNormal)) return;
      const { object } = model;
      target.setFromUnitVectors(soleNormal, snowNormal);
      target.rotateTowards(identity, Math.max(0, target.angleTo(identity) - .67));
      if (!correction.filmTilt) correction.filmTilt = target.clone();
      else {
        correction.filmTilt.slerp(target, -Math.expm1(-46 * correction.elapsed));
        correction.filmTilt.rotateTowards(target, Math.max(0, correction.filmTilt.angleTo(target) - .026));
      }
      correction.departure = null;
      beginPose(object);
      rotate(object, correction.filmTilt);
      const tilted = sample(model, height);
      const soles = tilted.length ? tilted : samples;
      const bindings = soles.filter(sample => sample.binding);
      const gaps = (bindings.length === 2 ? bindings : soles).map(sample => sample.ground - sample.y);
      const average = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
      const targetShift = Math.max(average + .008, Math.max(...gaps));
      const smooth = MathUtils.damp(correction.shift ?? targetShift, targetShift, 34, correction.elapsed);
      correction.shift = MathUtils.clamp(smooth, targetShift - .011, targetShift + .009);
      shiftUp(object, correction.shift);
      return { mode: 'snow', contacts: soles.length, shiftMeters: correction.shift,
        gapsMeters: soles.map(sample => correction.shift + sample.y - sample.ground) };
    },
    release(object, correction, rotation, weight) {
      rotate(object, correction.filmTilt.slerpQuaternions(identity, rotation, weight));
    },
  };
}
