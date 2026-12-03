import { MathUtils } from 'three';
import { terrainNoise } from './mountain-detail.js';

const { lerp, smoothstep } = MathUtils;

// Knots are [x, z, half width, relief] in metres. Tributaries descend toward increasing z.
const gullies = [
  [[-342, 489, 25, 0], [-296, 623, 32, 14], [-302, 772, 35, 20], [-357, 915, 43, 16], [-411, 1095, 54, 2], [-437, 1205, 60, 0]],
  [[-198, 621, 24, 0], [-226, 762, 26, 9], [-298, 851, 27, 12], [-357, 915, 34, 0]],
  [[83, 656, 20, 0], [105, 733, 23, 11], [131, 827, 25, 14], [146, 920, 29, 8], [156, 1010, 34, 0]],
  [[358, 567, 22, 0], [316, 700, 25, 13], [335, 862, 34, 24], [363, 1010, 42, 13], [407, 1130, 52, 0]],
  [[-583, 716, 34, 0], [-546, 829, 42, 22], [-504, 954, 36, 32], [-479, 1085, 42, 14], [-501, 1225, 58, 0]],
  [[570, 760, 43, 0], [534, 861, 37, 22], [502, 979, 41, 28], [478, 1095, 43, 15], [462, 1190, 52, 0]],
  [[-170, 1818, 28, 0], [-173, 1920, 24, 13], [-160, 2028, 24, 10], [-192, 2180, 28, 12], [-218, 2300, 37, 17], [-175, 2432, 31, 12], [-151, 2575, 40, 7], [-109, 2675, 49, 0]],
  [[-433, 1902, 47, 0], [-375, 2006, 36, 22], [-292, 2117, 29, 14], [-192, 2180, 35, 0]],
  [[367, 1800, 22, 0], [289, 1890, 27, 20], [239, 2010, 30, 17], [252, 2133, 32, 12], [282, 2230, 40, 1], [300, 2290, 48, 0]],
  [[388, 2155, 27, 0], [326, 2260, 25, 19], [267, 2327, 30, 19], [224, 2429, 23, 13], [191, 2550, 21, 9], [135, 2670, 42, 0]],
  [[36, 1895, 30, 0], [11, 1980, 22, 4], [27, 2075, 29, 2.8], [7, 2200, 39, 0]],
];

// Exposed ribs get narrower as they descend from the cirque walls into the snow.
const ridges = [
  [[-463, 488, 86, 0], [-437, 621, 72, 63], [-416, 745, 58, 87], [-443, 825, 49, 54], [-439, 905, 49, 72], [-468, 1080, 69, 0]],
  [[145, 450, 55, 0], [172, 582, 58, 24], [157, 709, 54, 29], [145, 847, 54, 0]],
  [[62, 582, 41, 0], [55, 668, 36, 21], [71, 752, 45, 36], [104, 839, 49, 25], [112, 939, 52, 0]],
  [[-98, 667, 47, 0], [-115, 774, 47, 29], [-129, 878, 51, 40], [-155, 982, 49, 18], [-161, 1070, 46, 0]],
  [[482, 562, 84, 0], [457, 653, 61, 87], [438, 745, 52, 60], [422, 825, 46, 71], [418, 982, 44, 0]],
  [[-587, 634, 87, 0], [-555, 745, 65, 35], [-521, 822, 52, 55], [-514, 934, 45, 32], [-456, 1055, 51, 0]],
  [[604, 872, 82, 0], [562, 972, 72, 54], [534, 1065, 62, 47], [508, 1153, 54, 22], [500, 1270, 66, 0]],
  [[-316, 1790, 85, 0], [-331, 1881, 72, 33], [-297, 1944, 59, 56], [-268, 2020, 48, 24], [-249, 2103, 46, 0]],
  [[-422, 2048, 109, 0], [-391, 2165, 85, 46], [-345, 2280, 74, 63], [-277, 2391, 54, 34], [-245, 2475, 54, 0]],
  [[-258, 2220, 56, 0], [-251, 2302, 49, 27], [-209, 2384, 35, 29], [-201, 2470, 36, 0]],
  [[375, 1763, 84, 0], [369, 1885, 74, 53], [315, 1990, 60, 67], [301, 2085, 38, 28], [317, 2175, 46, 0]],
  [[354, 2160, 93, 0], [355, 2288, 64, 40], [314, 2396, 53, 46], [261, 2499, 46, 29], [237, 2595, 49, 0]],
  [[115, 2215, 54, 0], [134, 2300, 53, 7], [112, 2384, 41, 13], [96, 2479, 48, 5], [88, 2570, 39, 0]],
  [[124, 1830, 43, 0], [108, 1905, 30, 6], [142, 2020, 47, 8], [152, 2160, 42, 0]],
  [[-128, 2110, 51, 0], [-105, 2208, 34, 7], [-106, 2300, 52, 8], [-73, 2470, 44, 0]],
  [[-310, 2490, 90, 0], [-285, 2590, 75, 19], [-239, 2681, 55, 15], [-200, 2790, 43, 0]],
];

// Cubic interpolation keeps each shoulder and gully tangent continuous through bends.
function interpolate(a, b, before, after, axis, t, length) {
  const start = a[axis], end = b[axis];
  const entry = before === a ? 0 : (end - before[axis]) * length / (b[1] - before[1]);
  const exit = after === b ? 0 : (after[axis] - start) * length / (after[1] - a[1]);
  return lerp(start, end, t * t * (3 - 2 * t)) + t * (1 - t) * (entry * (1 - t) - exit * t);
}

function compile(tracks) {
  // Index by depth so setbacks and collision rays can sample without scanning the whole range.
  const bands = new Map();
  for (const knots of tracks) for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[i], b = knots[i + 1];
    const span = Math.max(a[2], b[2]) * 1.7 + 35;
    const segment = { a, b, before: knots[Math.max(0, i - 1)], after: knots[Math.min(i + 2, knots.length - 1)],
      minX: Math.min(a[0], b[0]) - span, maxX: Math.max(a[0], b[0]) + span };
    for (let band = Math.floor(a[1] / 120); band <= Math.floor(b[1] / 120); band++) {
      if (!bands.has(band)) bands.set(band, []);
      bands.get(band).push(segment);
    }
  }
  return bands;
}

const channels = compile(gullies);
const spurs = compile(ridges);

function section(x, z, bands) {
  let height = 0;
  for (const { a, b, before, after, minX, maxX } of bands.get(Math.floor(z / 120)) ?? []) {
    if (z < a[1] || z >= b[1] || x < minX || x > maxX) continue;
    const length = b[1] - a[1], t = (z - a[1]) / length;
    const centre = interpolate(a, b, before, after, 0, t, length);
    const width = interpolate(a, b, before, after, 2, t, length);
    const offset = (x - centre) / width;
    const across = Math.abs(offset) * (offset < 0 ? .96 : 1.12);
    if (across >= 1.55) continue;
    const taper = (1 - smoothstep(across, .04, 1.55)) ** 1.9;
    height += interpolate(a, b, before, after, 3, t, length) * taper;
  }
  return height;
}

export function erosionHeight(x, z) {
  if (z < 450 || z >= 2850 || Math.abs(x) >= 675) return 0;
  const spur = section(x, z, spurs);
  const scour = section(x, z, channels);
  const stone = smoothstep(spur, 6, 38);
  const folded = (z - x * .54) * .064;
  const fracture = stone && stone * ((terrainNoise(x * .028, folded) - .44) * 10 +
    (terrainNoise(x * .064 + z * .017, folded * 1.8) - .5) * 4);
  const arc = smoothstep(z, 1800, 1870) * (1 - smoothstep(z, 2680, 2850));
  const drift = arc && arc * (1 - smoothstep(Math.abs(x), 590, 675)) *
    ((terrainNoise(x * .016 + z * .004, z * .015) - .5) * 4.6 +
      (terrainNoise(x * .032, (z + x * .48) * .027) - .5) * 1.3);
  return spur - scour + fracture + drift;
}

export function erosionSurface(x, y, z, slope) {
  const spur = section(x, z, spurs), scour = section(x, z, channels);
  const fracture = spur > 2 ? terrainNoise(x * .027 + z * .009, (y + x * .22) * .083) : 0;
  const ledge = smoothstep(spur, 8, 27) * smoothstep(slope + .47 * fracture, .41, .85);
  const scree = smoothstep(spur, 2, 13) * (1 - smoothstep(spur, 21, 35)) *
    smoothstep(slope, .33, .76) * smoothstep(fracture, .39, .77);
  return { stone: Math.max(ledge, .67 * scree), basinSnow: smoothstep(scour, 1, 13) };
}

export function scourDepth(x, z) {
  return section(x, z, channels);
}
