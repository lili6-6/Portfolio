import { MathUtils } from 'three';

// The three inhabited areas each have a short access lane. The snow face between them is open.
export const routeKnots = [
  [0, 65, 21], [24, 140, 20], [-20, 245, 16],
  [-197, 338, 16], [-234, 399, 15], [-239, 431, 15], [-236, 471, 15],
  [-115, 1580, 17], [-45, 1770, 25],
];
export const roadProps = [
  { kind: 'sled', z: 119, offset: 5 }, { kind: 'crates', z: 208, offset: -5 },
  { kind: 'barrels', z: 347, offset: 4 },
  { kind: 'barrels', z: 1615, offset: 4 }, { kind: 'sled', z: 1712, offset: -6 },
];
export function accessRoadWeight(z) {
  const { smoothstep } = MathUtils;
  const village = smoothstep(z, 65, 86) * (1 - smoothstep(z, 205, 245));
  const bridge = smoothstep(z, 337, 375) * (1 - smoothstep(z, 424, 471));
  const hamlet = smoothstep(z, 1605, 1650) * (1 - smoothstep(z, 1742, 1775));
  return Math.max(village, bridge, hamlet);
}
export function sampleRoute(z) {
  let a = routeKnots[0], b = routeKnots[1];
  for (let i = 1; i < routeKnots.length; i++) {
    a = routeKnots[i - 1]; b = routeKnots[i];
    if (z <= b[1]) break;
  }
  const t = Math.max(0, Math.min(1, (z - a[1]) / (b[1] - a[1]))), smooth = t * t * (3 - 2 * t);
  return { x: a[0] + (b[0] - a[0]) * smooth, width: a[2] + (b[2] - a[2]) * t };
}
export function routeYaw(z) { return Math.atan2(sampleRoute(z + 1).x - sampleRoute(z - 1).x, 2); }
