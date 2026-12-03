import { layout } from './layout.js';
import { accessRoadWeight, sampleRoute } from './downhill-route.js';
import { accessClearance, cabinsClear } from './site-layout.js';
import { lowerValleyCenter, openFaceWeight } from './high-relief.js';
import { nearIcePass, runnelCenter, runnelIceSpan } from './lower-landscape.js';
import { terrainNoise } from './mountain-detail.js';
import { scourDepth } from './terrain-erosion.js';
import { winterOpenGround } from './winter-terrain.js';

// Groups occupy benches and side slopes. The moving lift and both sorts of trail have open corridors.
const groves = [
  ['camp windbreak', -68, 13, 47, 48, 48, 8.2], ['east shoulder', 53, 45, 30, 43, 32, 6.8],
  ['upper west slope', -136, 176, 78, 84, 68, 10.5], ['lookout lee', 102, 241, 65, 69, 39, 8.8],
  ['upper valley', -336, 281, 126, 147, 93, 10.2], ['creek bank', -268, 354, 56, 64, 50, 9.3],
  ['east shoulder shelf', 253, 390, 75, 62, 48, 6.4], ['creek lower bank', -232, 522, 81, 94, 83, 11.4],
  ['shelter slope', -362, 574, 83, 91, 71, 10.5], ['western outlet lee', -530, 1400, 78, 98, 88, 11.4],
  ['windbreak camp', 385, 828, 65, 69, 46, 8.3], ['east foothills', 492, 1190, 88, 105, 99, 10.1],
  ['lower mid-slope', -516, 1203, 81, 123, 75, 10.6], ['east return trail', 459, 1381, 85, 104, 74, 10.7],
  ['valley west edge', -468, 1590, 79, 104, 99, 12.6], ['lakeside shelter', -125, 1749, 67, 54, 55, 9.2],
  ['east valley wall', 433, 1605, 131, 102, 118, 11.5],
  ['lake shelf larches', -394, 1845, 140, 133, 163, 9.4],
  ['second shelf windbreak', 366, 2143, 122, 176, 234, 9.1],
  ['forest west slope', -287, 2536, 125, 205, 360, 13.9],
  ['forest east slope', 207, 2640, 127, 215, 470, 13.1],
  ['forest hut windbreak', -233, 2732, 127, 114, 225, 10.7],
  ['east toe', 134, 2782, 85, 98, 220, 12.6],
  ['western moraine', -268, 2870, 182, 92, 253, 13.7],
  ['rear lodge spruce', -96, -34, 83, 61, 132, 10.6], ['camp east windbreak', 91, 5, 79, 68, 124, 8.9],
  ['lake outlet moraine', -218, 1914, 96, 105, 178, 11.2], ['glacier approach', 186, 2033, 69, 74, 125, 8.9],
  ['glacier east bank', 246, 2155, 54, 80, 149, 10.0], ['glacier south grove', 139, 2219, 51, 62, 151, 9.2],
  ['moraine flats', -165, 2253, 66, 115, 174, 11.7], ['frozen runnel bank', -176, 2414, 60, 121, 206, 12.4],
];
const talus = [[247, 419, 42, 32, 18], [284, 450, 58, 35, 17], [570, 650, 35, 58, 20],
  [-207, 437, 33, 38, 9], [315, 873, 45, 35, 11], [-334, 1690, 36, 79, 16],
  [-274, 2035, 56, 69, 32], [336, 2080, 78, 79, 39], [-298, 2394, 86, 70, 42],
  [268, 2484, 58, 85, 40], [-478, 1050, 59, 87, 35], [513, 1160, 68, 69, 35],
  [-221, 2020, 38, 56, 45], [248, 2156, 28, 64, 43], [-184, 2293, 38, 62, 39], [-215, 2458, 36, 73, 32]];

export function snowCorridorClear(x, z) {
  if (nearIcePass(x, z, 6)) return false;
  const ice = runnelIceSpan(z);
  if (ice && Math.abs(x - runnelCenter(z)) < ice + 3.8) return false;
  if (z < 1830) return openFaceWeight(x, z) <= .47;
  // The lower slopes have a broad, winding runout and denser woodland on its flanks.
  const width = z < 1940 ? 145 : z < 2350 ? 115 : 92;
  return Math.abs(x - lowerValleyCenter(z)) >= width;
}

function liftClearance(x, z) {
  const [ax, az] = layout.lift.start, [bx, bz] = layout.lift.end;
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
}

export function arrangeWoodland({ height, renderedHeight, base, plant, boulder }) {
  let seed = 8137;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const plants = [], stands = [];
  function placeable(x, z, margin, slopeLimit) {
    if (winterOpenGround(x, z) || !snowCorridorClear(x, z) || !cabinsClear(x, z, margin) || accessClearance(x, z) < margin) return false;
    if (liftClearance(x, z) < margin + 4 || layout.fires.some(fire => Math.hypot(x - fire.x, z - fire.z) < margin + 8)) return false;
    const lane = sampleRoute(z);
    if (accessRoadWeight(z) > .25 && Math.abs(x - lane.x) < lane.width * .5 + margin + 2) return false;
    if (z < 65 && Math.abs(x) < 22) return false;
    if (Math.hypot(x - layout.lift.end[0], z - layout.lift.end[1]) < 22 + margin) return false;
    const cross = (height(x + 2, z) - height(x - 2, z)) / 4;
    const along = (height(x, z + 2) - height(x, z - 2)) / 4;
    return Math.hypot(cross, along) <= slopeLimit;
  }
  for (const [id, cx, cz, rx, rz, candidates, size] of groves) {
    const before = plants.length;
    const forestBelt = cz >= 1800;
    const count = Math.round(candidates * (forestBelt ? 1.23 : 1.35));
    const groups = Array.from({ length: count > 65 ? 5 : 3 }, (_, i) => {
      const a = i * 2.39996 + random();
      const r = .29 + random() * .43;
      return { u: Math.cos(a) * r, v: Math.sin(a) * r, spread: .22 + random() * .16 };
    });
    for (let i = 0; i < count; i++) {
      const group = forestBelt || i % 5 === 4 ? { u: 0, v: 0, spread: 1.08 } : groups[(i + Math.floor(i / 5)) % groups.length];
      const angle = random() * Math.PI * 2, r = Math.sqrt(random()) * group.spread;
      const u = group.u + Math.cos(angle) * r, v = group.v + Math.sin(angle) * r;
      const z = cz + rz * v;
      const x = cx + rx * u - (forestBelt ? Math.sign(cx) * 36 * v : 0);
      const shelter = forestBelt ? terrainNoise(x * .022 + z * .014, z * .027) : .68;
      const age = random();
      const maturity = terrainNoise(x * .031 - z * .008, z * .046);
      const matureScale = forestBelt ? 1.56 + .53 * maturity : (z < 220 ? 1.39 : 1.27) + .45 * maturity;
      const crown = size * (.43 + age * .80) * (1 - .22 * Math.hypot(u, v)) * (.77 + .34 * shelter) * matureScale;
      if (forestBelt && (shelter < .30 || scourDepth(x, z) > 4)) continue;
      if (!placeable(x, z, 5.2, .61) || plants.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 3.6)) continue;
      const placement = base(x, z, random() * Math.PI * 2);
      placement.position.y = renderedHeight(x, z) - .12;
      placement.updateMatrixWorld(true);
      plant(placement, crown, plants.length + 1);
      plants.push([x, z]);
    }
    stands.push({ id, count: plants.length - before, center: [cx, cz] });
  }
  let rocks = 0;
  for (const [cx, cz, rx, rz, count] of talus) for (let i = 0; i < count; i++) {
    const x = cx + (random() * 2 - 1) * rx, z = cz + (random() * 2 - 1) * rz;
    if (!placeable(x, z, 3.0, 1.16) || plants.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 2.5)) continue;
    const placement = base(x, z, random() * Math.PI * 2);
    const rock = .62 + (random() ** 2) * 3.65;
    placement.position.y = renderedHeight(x, z) - rock * .14;
    placement.updateMatrixWorld(true);
    boulder(placement, rock, rocks++);
  }
  return { stands, plants, rocks };
}
