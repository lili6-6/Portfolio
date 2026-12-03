import { MathUtils } from 'three';

const { smoothstep } = MathUtils;

export const lowerIcePass = Object.freeze({ startZ: 2104, length: 188, x: 163, approach: 27, exitLip: 1.6 });

export function icePassCenter(t) {
  const x = lowerIcePass.x + 22 * t + 18 * Math.sin(t * 2 * Math.PI) + 8 * Math.sin(t * 3 * Math.PI);
  return [x, lowerIcePass.startZ + lowerIcePass.length * t];
}

export function nearIcePass(x, z, margin = 0) {
  const t = MathUtils.clamp((z - lowerIcePass.startZ) / lowerIcePass.length, 0, 1);
  const [cx, cz] = icePassCenter(t);
  return Math.abs(x - cx) < 23 + margin && Math.abs(z - cz) < 26 + margin;
}

export function icePassAxisAt(z) {
  return icePassCenter(MathUtils.clamp((z - lowerIcePass.startZ) / lowerIcePass.length, 0, 1))[0];
}

export function icePassFloorLift(z) {
  const { startZ, length, exitLip } = lowerIcePass, end = startZ + length;
  if (z > end + exitLip + .2) return 0;
  return 14 * smoothstep(z, startZ + length * .53, end);
}

// This is part of the valley heightfield. The tunnel below it has its own bed and vault.
export function icePassOverburden(x, z) {
  const { startZ, length, approach } = lowerIcePass, end = startZ + length;
  if (z <= startZ - approach || z >= end + approach || x < 127 || x > 249) return 0;
  const offset = x - icePassAxisAt(z);
  const width = offset < 0 ? 34 : 62;
  const across = 1 - smoothstep(Math.abs(offset), 11, width);
  const along = smoothstep(z, startZ - approach, startZ + 11) * (1 - smoothstep(z, end, end + approach));
  const portal = 1 - smoothstep(z, end + .35, end + 2.6) * (1 - smoothstep(Math.abs(offset), 13.4, 26));
  const t = (z - startZ) / length;
  const lift = 14 * smoothstep(t, .53, 1);
  const chamber = 6 * (1 - smoothstep(Math.abs(t - .67), .06, .16));
  const hill = 24 + 3.7 * Math.sin((z - startZ) * .043 + offset * .033) + lift + chamber;
  return across * along * portal * hill;
}

export function cutIcePassPortal(x, z) {
  const { startZ, length, approach } = lowerIcePass, end = startZ + length;
  if (z < startZ - approach || z > end + 3.2 || z > startZ + 1.6 && z < end - 1.6) return false;
  return Math.abs(x - icePassAxisAt(z)) < 13.8;
}

export function runnelCenter(z) {
  return -197 + 15 * Math.sin((z - 2250) * .015);
}

export function runnelIceSpan(z) {
  return (3.5 + 2.1 * Math.sin((z - 2284) * .057) ** 2) *
    smoothstep(z, 2304, 2338) * (1 - smoothstep(z, 2495, 2537));
}

// Oblique moraine tongues and a shallow meltwater cut branch off the open fall line.
export function lowerTerrainDetails(x, z, rockOnly = false) {
  if (z < 1880 || z > 2670 || x > -144 && x < 139) return 0;
  const westBank = 1 - smoothstep(x, -235, -146);
  const eastBank = smoothstep(x, 193, 271);
  const westFold = z - .46 * (x + 190);
  const eastFold = z + .65 * (x - 230);
  const highMoraine = ridge(x + 226, westFold - 2020, 79, 113) * westBank;
  const brokenBench = ridge(x + 212, westFold - 2260, 99, 105) * westBank;
  const eastLedge = ridge(x - 253, eastFold - 2164, 83, 132) * eastBank;
  const glacierToe = ridge(x - 216, z - 2141, 56, 68) * smoothstep(x, 184, 217);
  const southRib = ridge(x - 241, eastFold - 2440, 65, 116) * eastBank;
  const upperPocket = ridge(x - 172, z - 2090, 35, 41);
  const lowerPocket = ridge(x - 169, z - 2192, 28, 43);
  const cut = ridge(x - runnelCenter(z), z - 2424, 21, 142) * westBank;
  return rockOnly ? Math.max(highMoraine * .86, brokenBench * .66, eastLedge * .86, glacierToe * .60, southRib * .6, cut * .48)
    : 21 * highMoraine + 16 * brokenBench + 19 * eastLedge + 10 * glacierToe + 13 * southRib - 2.4 * upperPocket - 2.1 * lowerPocket - 6.8 * cut;
}

function ridge(across, along, width, length) {
  return 1 - smoothstep((across / width) ** 2 + (along / length) ** 2, .13, 1);
}
