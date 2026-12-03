import { MathUtils } from 'three';
import { terrainNoise } from './mountain-detail.js';
import { icePassOverburden, lowerTerrainDetails } from './lower-landscape.js';

const { clamp, smoothstep } = MathUtils;

export const freeSkiStart = { x: 4, z: 266, yaw: 0 };
export const lakeSkiStart = { x: 103, z: 1743, yaw: 0 };
export const terrainStartZ = -180;
export const terrainEndZ = 2860;

// Integrating the grade gives a rounded lip, a sustained face, and a natural runout.
function ramp(z, start, end) {
  const width = end - start;
  const t = clamp((z - start) / width, 0, 1);
  return width * t ** 3 * (1 - .5 * t) + Math.max(0, z - end);
}

export function descentDrop(z) {
  return .49 * (ramp(z, 258, 402) - ramp(z, 998, 1258)) +
    .195 * (ramp(z, 520, 643) - ramp(z, 1040, 1220)) +
    .107 * (ramp(z, 956, 1078) - ramp(z, 1360, 1580));
}

function bulge(distance, width) {
  return Math.exp(-((distance / width) ** 2));
}

function westFaceCenter(z) {
  return -65 - 295 * smoothstep(z, 285, 1200) + 52 * smoothstep(z, 1310, 1610);
}

function eastFaceCenter(z) {
  return 67 + 185 * smoothstep(z, 345, 1200) - 39 * smoothstep(z, 1410, 1640);
}

export function openFaceWeight(x, z) {
  if (z >= 1750) {
    const across = Math.abs(x - lowerValleyCenter(z));
    const width = MathUtils.lerp(245, 126, smoothstep(z, 2510, 2740));
    return smoothstep(z, 1750, 1840) * (1 - smoothstep(across, width, width + 76));
  }
  if (z <= 187 || Math.abs(x) > 620) return 0;
  const opening = 1 - smoothstep(Math.abs(x), 136, 202);
  const west = 1 - smoothstep(Math.abs(x - westFaceCenter(z)), 91, 181);
  const east = 1 - smoothstep(Math.abs(x - eastFaceCenter(z)), 80, 147);
  return Math.max(opening * (1 - smoothstep(z, 417, 635)), west, east) *
    smoothstep(z, 187, 257) * (1 - smoothstep(z, 1550, 1750));
}

export function lowerValleyCenter(z) {
  return 65 - 115 * smoothstep(z, 2015, 2570);
}

export function lowerSnowBounds(z) {
  const centre = 30 - 55 * smoothstep(z, 2010, 2450);
  const width = MathUtils.lerp(411, 221, smoothstep(z, 1800, 1990)) + 12 * smoothstep(z, 2570, 2780);
  return [centre - width, centre + width];
}

export function snowCollisionBounds(z, sceneHalfWidth) {
  if (z >= 1800) return lowerSnowBounds(z);
  const outerRidge = 124 * smoothstep(z, 165, 435) * (1 - smoothstep(z, 1510, 1750));
  const rockWall = 29 * smoothstep(z, 474, 648) * (1 - smoothstep(z, 1370, 1590));
  const width = sceneHalfWidth - outerRidge - rockWall;
  return [-width, width];
}

function lowerShoulder(x, z) {
  const [left, right] = lowerSnowBounds(z);
  const edge = Math.max(left + 34 - x, x - right + 34);
  return smoothstep(edge, 0, 72) * smoothstep(z, 1830, 1970) * (1 - smoothstep(z, 2560, 2780));
}

export function lowerValleyRelief(x, z) {
  if (z <= 1748) return 0;
  // Each face has its own oblique crest. The intervening bench stays shallow enough to traverse and stop.
  const firstLip = z + .116 * x + 31 * Math.sin(x * .0065);
  const forestLip = z - .088 * x + 28 * Math.sin(x * .0051 - .6);
  const lakeDrop = .54 * (ramp(firstLip, 1790, 1870) - ramp(firstLip, 2005, 2105));
  const forestDrop = .46 * (ramp(forestLip, 2200, 2315) - ramp(forestLip, 2470, 2580));
  const secondBench = 4 * bulge(firstLip - 2127, 82) * bulge(x - 30, 235);
  const forestFloor = .074 * (ramp(z, 2550, 2710) - ramp(z, 2850, 3030));
  const centre = lowerValleyCenter(z);
  const apron = 5 * Math.tanh((x - centre) / 165) * bulge(z - 2530, 390);
  const eastButtress = 37 * bulge(x - 428 + 54 * Math.sin(z * .005), 88) * bulge(z - 1970, 165);
  const westBluff = 52 * bulge(x + 434 - 39 * Math.sin(z * .003), 111) * bulge(z - 2350, 214);
  const shelves = lowerShoulder(x, z) * (16 + 25 * bulge(firstLip - 2000, 92) + 37 * bulge(forestLip - 2325, 113));
  return smoothstep(z, 1748, 1812) *
    (-lakeDrop - forestDrop + secondBench + forestFloor + apron + eastButtress + westBluff + shelves) +
    lowerTerrainDetails(x, z) + icePassOverburden(x, z);
}

export function lowerValleyRock(x, z) {
  if (z < 1820 || z > 2545) return 0;
  const east = bulge(x - 428 + 54 * Math.sin(z * .005), 107) * bulge(z - 1970, 200);
  const west = bulge(x + 434 - 39 * Math.sin(z * .003), 130) * bulge(z - 2350, 249);
  const shelf = lowerShoulder(x, z) * Math.max(bulge(z - 2010, 105), bulge(z - 2345, 138));
  return Math.max(east, west, shelf * .8, lowerTerrainDetails(x, z, true));
}

function rockFlank(x, z) {
  const shoulder = smoothstep(z, 316, 669);
  const tip = smoothstep(z, 790, 1270);
  const centre = 11 - 51 * shoulder + 86 * tip + 13 * Math.sin(z * .006);
  const center = centre + smoothstep(z, 426, 560) * (1 - smoothstep(z, 1060, 1210)) *
    (9 * Math.sin(z * .021) + 5 * Math.sin(z * .044 + 1.7));
  const offset = x - center;
  const width = (offset < 0 ? 207 : 132) - (offset < 0 ? 39 : 50) * tip;
  return offset / width;
}

export function headlandRock(x, z) {
  if (z <= 330 || z >= 1450 || Math.abs(x) > 290) return 0;
  const face = Math.abs(rockFlank(x, z));
  const windScour = terrainNoise(z * .027, x * .034 + z * .007);
  const snowLip = .014 + .065 * smoothstep(windScour, .26, .77);
  const openSlab = smoothstep(face, snowLip, snowLip + .084) * (1 - smoothstep(face, .40, .70));
  const upperRock = smoothstep(z, 476, 548) * (1 - smoothstep(z, 990, 1120)) * openSlab;
  const wall = smoothstep(z, 348, 598) * (1 - smoothstep(z, 1210, 1450)) *
    smoothstep(face, .16, .48) * (1 - smoothstep(face, .92, 1.43));
  return Math.max(upperRock * .84, wall);
}

export function separateFacesRelief(x, z) {
  if (z <= 250 || z >= 1740 || Math.abs(x) >= 625) return 0;
  const crest = rockFlank(x, z);
  const height = .59 * (ramp(z, 270, 440) - ramp(z, 730, 900)) *
    (1 - smoothstep(z, 925, 1510));
  const roundNose = bulge(crest, crest < 0 ? 1 : .94);
  const massifBand = smoothstep(z, 460, 626) * (1 - smoothstep(z, 965, 1120));
  const ledge = 1 - smoothstep(Math.abs(crest) * (crest < 0 ? .89 : 1.12), .29, 1.28);
  const nose = MathUtils.lerp(roundNose, ledge, massifBand * .72);
  const rockWeight = headlandRock(x, z);
  const rock = rockWeight > 0 ? rockWeight * (
    8 * (terrainNoise(z * .019 + crest * 2.7, x * .033 + z * .009) - .45) +
    3 * (terrainNoise(x * .052 - z * .016, z * .046 + crest * 10) - .5)) : 0;
  // A broad, wind-rounded summit falls through a saddle into a lower, blunt rock shoulder.
  const summit = 72 * smoothstep(z, 411, 604) * (1 - smoothstep(z, 720, 926));
  const shoulder = 47 * smoothstep(z, 772, 913) * (1 - smoothstep(z, 1012, 1249));
  const saddle = 31 * smoothstep(z, 546, 698) * (1 - smoothstep(z, 1025, 1182));
  const cross = Math.abs(crest + .075) * (crest > 0 ? 1.18 : .83);
  const crown = summit * (1 - smoothstep(cross, .46, 1.05));
  const bed = z + 54 * crest + 19 * Math.sin(crest * 2.7 - .7);
  const westShelf = 39 * smoothstep(bed, 458, 563) * (1 - smoothstep(bed, 735, 958)) *
    (1 - smoothstep(Math.abs(crest + .44), .22, .53));
  const ledgeFace = 27 * smoothstep(bed, 650, 686) * (1 - smoothstep(bed, 756, 864)) *
    (1 - smoothstep(Math.abs(crest + .16), .39, .79));
  const runoff = 20 * bulge(bed - 895 - 33 * Math.sin(crest * 4), 69) * bulge(crest - .34, .37);
  const shoulderFace = (shoulder + saddle) * (1 - smoothstep(Math.abs(crest + .19), .24, 1.04));
  const slabs = rockWeight * (terrainNoise(x * .017, (z + x * .56) * .023) - .45) * 12;
  const massif = height * nose + rock + crown + westShelf + ledgeFace + shoulderFace + slabs - runoff;

  // Rotate the fall lines in opposing directions. The two faces empty into different parts of the valley.
  const west = x - westFaceCenter(z);
  const east = x - eastFaceCenter(z);
  const westWeight = smoothstep(z, 286, 545) * (1 - smoothstep(z, 1250, 1600));
  const stationClearance = 1 - smoothstep(z, 1130, 1270) * smoothstep(x, 310, 374);
  const eastWeight = smoothstep(z, 340, 590) * (1 - smoothstep(z, 1300, 1690)) * stationClearance;
  const westSlope = 79 * Math.tanh(west / 102) * bulge(west, 175) * westWeight;
  const eastSlope = -69 * Math.tanh(east / 92) * bulge(east, 147) * eastWeight;
  const westBowl = -54 * bulge(west + 24, 139) * smoothstep(z, 311, 739) * (1 - smoothstep(z, 1030, 1480));
  const eastShoulder = 34 * bulge(east + 9, 116) * smoothstep(z, 470, 694) * (1 - smoothstep(z, 809, 1150));
  const eastBowl = -23 * bulge(east - 23, 119) * smoothstep(z, 867, 1100) * (1 - smoothstep(z, 1335, 1680)) * stationClearance;
  const wind = 2.8 * Math.sin(x * .070 + z * .015 + 1.2 * Math.sin(z * .008)) * Math.max(westWeight, eastWeight);
  return (massif + westSlope + eastSlope + westBowl + eastShoulder + eastBowl + wind) *
    (1 - smoothstep(Math.abs(x), 530, 625));
}

export function gradeValleyOutlets(height, x, z, summit) {
  if (z <= 1090 || z >= 1780 || Math.abs(x) >= 565) return height;
  const west = x - westFaceCenter(z);
  const east = x - eastFaceCenter(z);
  const entry = smoothstep(z, 1090, 1265);
  const valley = entry * (1 - smoothstep(z, 1690, 1780));
  if (x < 0) {
    const westApron = valley * (1 - smoothstep(Math.abs(west), 79, 144));
    const altitude = summit - 682 - .202 * (z - 1090) + 6 * Math.tanh(west / 83);
    return MathUtils.lerp(height, altitude, westApron);
  }
  const eastApron = valley * (1 - smoothstep(Math.abs(east), 69, 116)) * (1 - smoothstep(x, 319, 368));
  const altitude = summit - 673 - .20 * (z - 1090) - 4.6 * Math.tanh(east / 66);
  return MathUtils.lerp(height, altitude, eastApron);
}

export function distantValleyRelief(x, z) {
  if (z <= terrainEndZ) return 0;
  const lowerBluff = 78 * bulge(x - 330 + 68 * Math.sin(z * .0017), 91) * bulge(z - 3360, 265);
  const upperBluff = 122 * bulge(x + 295 + 36 * Math.cos(z * .0019), 161) * bulge(z - 4190, 460);
  const valleyFloor = 15 * Math.sin((x + z * .28) * .006) + 9 * Math.cos(x * .008 - z * .005);
  return smoothstep(z, terrainEndZ, terrainEndZ + 265) * (lowerBluff + upperBluff + valleyFloor);
}
