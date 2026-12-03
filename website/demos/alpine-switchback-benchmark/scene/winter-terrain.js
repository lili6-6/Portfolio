import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';
import { gradeWindwardIce, hardWindIce } from './windward-ice.js';

export const lake = { x: -230, z: 1702, radiusX: 91, radiusZ: 62 };
export const falls = { x: -291, z: 397 };
export const cave = { x: 286, z: 873 };
export const cornice = { x: 250, z: 770 };

// Heights are measured relative to the water under the bridge. The downstream end runs under the snow.
const creekCurve = new CatmullRomCurve3([
  [-305, 393, 3.38], [-287, 399, 2.55], [-262, 403, 1.35], [-234, 399, 0],
  [-213, 399, -1.1], [-196, 402, -2.8], [-188, 414, -12.9], [-193, 429, -24.2],
  [-204, 449, -41.6], [-200, 469, -56.1], [-209, 487, -69.8], [-207, 504, -80.9],
  [-214, 521, -94.1], [-213, 541, -104.5],
].map(([x, z, elevation]) => new Vector3(x, elevation, z)));
export const creekSections = Array.from({ length: 145 }, (_, i) => {
  const t = i / 144;
  const { x, y, z } = creekCurve.getPointAt(t);
  const tangent = creekCurve.getTangentAt(t);
  const plan = Math.hypot(tangent.x, tangent.z);
  const plungePool = Math.exp(-(((x + 284) / 11) ** 2));
  const width = (5.8 + 3.3 * plungePool - 2.45 * MathUtils.smoothstep(t, .40, .66)) *
    (1 - .42 * MathUtils.smoothstep(t, .87, .98)) * (1 + .10 * Math.sin(t * 39) + .06 * Math.cos(t * 61));
  return { x, z, y, nx: -tangent.z / plan, nz: tangent.x / plan, width, t };
});
const creekSegments = creekSections.slice(1).map((b, i) => {
  const a = creekSections[i], dx = b.x - a.x, dz = b.z - a.z;
  return { a, b, dx, dz, lengthSquared: dx * dx + dz * dz };
});

export function sampleCreek(x, z) {
  if (x < -327 || x > -166 || z < 372 || z > 552) return null;
  let nearest = 22 ** 2, section;
  for (const { a, b, dx, dz, lengthSquared } of creekSegments) {
    const sx = x - a.x, sz = z - a.z;
    const u = MathUtils.clamp((sx * dx + sz * dz) / lengthSquared, 0, 1);
    const distance = (sx - u * dx) ** 2 + (sz - u * dz) ** 2;
    if (distance >= nearest) continue;
    nearest = distance;
    section = { radius: Math.sqrt(distance) / MathUtils.lerp(a.width, b.width, u),
      elevation: MathUtils.lerp(a.y, b.y, u), t: MathUtils.lerp(a.t, b.t, u) };
  }
  return section;
}

function shoreRadius(angle) {
  return 1 + .073 * Math.sin(angle * 3 + .28) + .065 * Math.cos(angle * 5 - 1.3) + .024 * Math.sin(angle * 9);
}
export function shorePoint(angle, offset = 1) {
  const r = shoreRadius(angle) * offset;
  return [lake.x + Math.cos(angle) * r * lake.radiusX, lake.z + Math.sin(angle) * r * lake.radiusZ];
}
export function shoreDistance(x, z) {
  const u = (x - lake.x) / lake.radiusX, v = (z - lake.z) / lake.radiusZ;
  return Math.hypot(u, v) / shoreRadius(Math.atan2(v, u));
}
export function winterOpenGround(x, z) {
  const creek = sampleCreek(x, z);
  return hardWindIce(x, z) || shoreDistance(x, z) < 1.10 || (creek?.radius < 1.3 && creek.t < .92) ||
    Math.hypot(x - cave.x, z - cave.z) < 19 || Math.hypot(x - falls.x, z - falls.z) < 17;
}

export function createWinterGrade(originalHeight) {
  const lakeLevel = originalHeight(lake.x, lake.z) - 7.4;
  const creekLevel = originalHeight(-234, 399) - 2.35;
  function grade(x, z, original) {
    let y = original;
    if (x > -362 && x < -101 && z > 1609 && z < 1794) {
      const radius = shoreDistance(x, z);
      if (radius < 1.27) {
        const shelf = lakeLevel + MathUtils.lerp(-2.2, 3.5, MathUtils.smoothstep(radius, .87, 1.14));
        y = MathUtils.lerp(shelf, y, MathUtils.smoothstep(radius, 1.07, 1.27));
      }
    }
    const creek = sampleCreek(x, z);
    if (creek?.radius < 1.87) {
      const { t, radius, elevation } = creek;
      const cut = MathUtils.smoothstep(t, 0, .045) * (1 - MathUtils.smoothstep(t, .79, .94));
      const bank = MathUtils.lerp(-1.38, 2.6, MathUtils.smoothstep(radius, .63, 1.47));
      y = MathUtils.lerp(y, creekLevel + elevation + bank, cut * (1 - MathUtils.smoothstep(radius, 1.09, 1.87)));
    }
    return gradeWindwardIce(x, z, y);
  }
  return { lakeLevel, creekLevel, grade };
}
