import { MathUtils } from 'three';

const { lerp, smoothstep } = MathUtils;

// Connected ridge crest sections. Each describes a saddle, shoulder or summit on the same spine.
// [valley Z, crest cross-position, rise in metres, inner slope width, crown flatness]
const rangeSpines = {
  '-1': [[-1040, .74, 488, .58, .11], [-566, .71, 700, .58, .16], [-188, .67, 806, .61, .20],
    [273, .61, 1050, .57, .13], [496, .63, 939, .56, .19], [807, .67, 775, .57, .23],
    [1115, .71, 900, .63, .18], [1346, .76, 1030, .62, .11], [1644, .71, 887, .60, .15],
    [1955, .59, 779, .49, .20], [2290, .62, 824, .55, .14], [2750, .70, 657, .54, .11]],
  '1': [[-1040, .82, 522, .57, .15], [-569, .71, 735, .57, .12], [-141, .75, 807, .63, .15],
    [220, .66, 642, .55, .24], [558, .62, 786, .49, .18], [800, .67, 890, .55, .12],
    [1079, .73, 1085, .62, .07], [1358, .75, 935, .65, .15], [1581, .72, 765, .61, .22],
    [1924, .62, 720, .53, .15], [2196, .66, 924, .63, .09], [2750, .71, 776, .57, .17]],
};

export function valleyMassifHeight(side, cross, z) {
  if (z < -1040 || z > 2750 || cross < .05) return 0;
  const sections = rangeSpines[side];
  let i = 1;
  while (i < sections.length - 1 && z > sections[i][0]) i++;
  const a = sections[i - 1], b = sections[i], along = smoothstep(z, a[0], b[0]);
  const meander = terrainNoise(z * .0028, 2 + side);
  const ridge = lerp(a[1], b[1], along) + .064 * (meander - .5);
  const width = cross < ridge ? lerp(a[3], b[3], along) : .42;
  const distance = Math.abs(cross - ridge) / width;
  const face = 1 - smoothstep(distance, lerp(a[4], b[4], along), 1.12);
  const crest = lerp(a[2], b[2], along) + 50 * (terrainNoise(z * .0088, 5 + side) - .5);
  return crest * face * smoothstep(cross, .05, .25) * (1 - .34 * smoothstep(cross, .87, 1)) *
    smoothstep(z, -1040, -790) * (1 - smoothstep(z, 2360, 2750));
}

// These spurs extend into the main terrain. They shape both the rendered surface and its collision.
// [x, z, transverse/longitudinal radii, rise, transverse drift per metre downhill]
const shoulders = [
  [-268, 640, 101, 230, 65, -.24], [264, 586, 90, 212, 66, .23],
  [-390, 632, 187, 248, 133, .13], [367, 665, 147, 215, 101, .21],
  [329, 897, 145, 227, 86, -.13], [-293, 1045, 164, 224, 96, -.23],
  [-433, 1495, 204, 370, 132, -.15], [264, 1661, 143, 180, 60, .30],
  [416, 1630, 189, 292, 95, .13],
];

export function valleyShoulderHeight(x, z) {
  if (z < 468 || z > 1850) return 0;
  const outer = smoothstep(Math.abs(x), 430, 638);
  const apron = outer * (27 + 23 * terrainNoise(z * .0051, x < 0 ? 4.3 : 7.5));
  let crest = 0;
  for (const [centerX, centerZ, width, length, rise, drift] of shoulders) {
    const along = (z - centerZ) / length;
    if (Math.abs(along) >= 1) continue;
    const spine = centerX + (z - centerZ) * drift + 13 * Math.sin(along * 3.6);
    const inside = Math.sign(centerX) * (x - spine) < 0;
    const across = (x - spine) / (width * (inside ? .81 : 1.16));
    const distance = Math.hypot(across, along);
    if (distance >= 1) continue;
    const ridge = 1 - smoothstep(distance, 0, 1);
    const tilted = x * .027 + z * .019;
    const rock = terrainNoise(tilted, z * .039);
    const cleft = 1 - Math.abs(2 * terrainNoise(tilted * .83 + along * .49, z * .012) - 1);
    const fracture = (rock - .48) * 34 - cleft ** 4 * 24;
    crest = Math.max(crest, rise * ridge + fracture * ridge * smoothstep(distance, .09, .44));
  }
  return (crest + apron) * smoothstep(z, 468, 530) * (1 - smoothstep(z, 1740, 1850));
}

// The shoulders and saddles break up the skyline behind the first two camera positions.
const northRidges = {
  '-1': [[-1230, .76, 300, 322], [-870, .73, 295, 490], [-507, .73, 242, 573],
    [-235, .67, 181, 412], [52, .76, 296, 515], [434, .65, 290, 398]],
  '1': [[-1190, .79, 300, 329], [-813, .72, 318, 494], [-364, .76, 275, 463],
    [-98, .79, 202, 537], [262, .66, 302, 423]],
};

export function northRidgeHeight(side, cross, z) {
  if (z < -1690 || z > 990) return 0;
  let summit = 0;
  for (const [center, crest, width, height] of northRidges[side]) {
    const along = (z - center) / width;
    const across = (cross - crest + .064 * along) / (cross < crest ? .48 : .29);
    const rise = Math.hypot(.755 * along, across);
    const flank = 1 - smoothstep(rise, .145, 1.09);
    summit = Math.max(summit, height * flank ** 1.15);
  }
  return summit;
}

export function campRelief(x, z) {
  const behindLodge = 1 - smoothstep(Math.hypot((x + 73) / 60, (z - 31) / 61), .21, 1);
  const northGrove = 1 - smoothstep(Math.hypot((x + 129) / 71, (z + 2) / 82), .17, 1);
  const shoulder = 1 - smoothstep(Math.hypot((x + 31) / 28, (z - 62) / 21), .10, 1);
  return smoothstep(z, 14, 30) * (behindLodge * 4.2 + northGrove * 6 + shoulder * 2.1);
}

export function terrainNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const tx = smoothstep(x - ix, 0, 1), tz = smoothstep(z - iz, 0, 1);
  function sample(i, j) {
    let value = Math.imul(i + 37, 1597334677) ^ Math.imul(j - 59, 3812015801);
    value = Math.imul(value ^ (value >>> 15), 2246822519);
    return ((value ^ (value >>> 13)) >>> 0) / 4294967295;
  }
  return lerp(lerp(sample(ix, iz), sample(ix + 1, iz), tx),
    lerp(sample(ix, iz + 1), sample(ix + 1, iz + 1), tx), tz);
}

export function mountainRelief(side, cross, z) {
  const width = cross * 1350;
  // Start at the same valley seam and fade out before the coarse distant range.
  const amount = smoothstep(cross, .06, .28) * (1 - smoothstep(cross, .87, 1)) *
    smoothstep(z, -1620, -1300) * (1 - smoothstep(z, 2640, 3000));
  if (!amount) return 0;
  const warp = terrainNoise(width * .008 + side * 9, z * .006) * 54;
  const buttress = terrainNoise(width * .0065 + side * 23, (z + width * .33 + warp) * .014);
  const channel = 1 - Math.abs(2 * terrainNoise(width * .009 + z * .004, (z + width * .37 + warp) * .017 + side * 8) - 1);
  const splinter = terrainNoise(width * .039 + z * .008, z * .057 + side * 28);
  const strata = terrainNoise(width * .009 + side * 12, (z + width * .19 + warp * .8) * .054);
  const roughness = .40 + .60 * smoothstep(buttress, .21, .72);
  return amount * ((buttress - .5) * 48 - 18 * channel ** 3 + ((splinter - .5) * 8 + (strata - .5) * 15) * roughness);
}

// From the valley rim uphill. Spurs start low and fan into the headwalls of adjacent cirques.
// Each cirque is [centre Z, across-valley centre, half-length, width, depth, downhill bend].
const cirques = {
  '-1': [[350, .38, 201, .25, 178, -.18], [930, .35, 257, .24, 194, .25],
    [1510, .40, 244, .23, 232, -.16], [2090, .37, 310, .26, 121, .16]],
  '1': [[530, .41, 165, .24, 132, .20], [1040, .44, 315, .27, 249, -.23],
    [1860, .39, 288, .22, 173, .23]],
};

// Each spur is [toe Z, upper Z, width at its foot, width at the crest, height, bend].
const buttresses = {
  '-1': [[268, 130, 120, 78, 165, 74], [625, 535, 155, 70, 218, -101],
    [785, 726, 92, 64, 120, 42], [1190, 1160, 174, 116, 229, -120],
    [1570, 1760, 103, 70, 146, 94], [2040, 2280, 172, 91, 154, -88]],
  '1': [[460, 340, 125, 92, 126, -90], [681, 695, 120, 70, 171, 64],
    [1210, 1330, 202, 103, 232, -116], [1445, 1533, 119, 77, 138, 97],
    [2000, 2215, 143, 111, 155, -72]],
};

// Shelves run across the slope at different angles. Each occupies only one wall of a cirque.
const escarpments = {
  '-1': [[520, 255, .34, .125, 119, .19], [1240, 310, .50, .171, 156, -.21], [1710, 248, .28, .146, 87, .30]],
  '1': [[389, 183, .45, .181, 137, -.29], [1065, 300, .38, .136, 117, .23], [1630, 302, .52, .177, 153, -.27]],
};

export function sculptAlpineRange(side, cross, z) {
  const mask = smoothstep(cross, .025, .22) * (1 - smoothstep(cross, .66, .96));
  if (!mask || z < -150 || z > 2850) return 0;
  let hollow = 0, spine = 0, shelf = 0;
  for (const [centreZ, centre, length, width, depth, bend] of cirques[side]) {
    const along = (z - centreZ) / length;
    if (Math.abs(along) > 1.65) continue;
    const across = (cross - centre - bend * .23 * along) / width;
    const openness = across < 0 ? .78 : 1.20;
    const distance = across * across * openness + along * along;
    hollow += depth * (1 - smoothstep(distance, .12, 1.62));
  }
  const uphill = smoothstep(cross, .035, .66);
  for (const [toe, head, wide, tight, height, bend] of buttresses[side]) {
    const crest = lerp(toe, head, uphill) + bend * Math.sin(Math.PI * uphill);
    const width = lerp(wide, tight * 1.45, uphill);
    const offset = (z - crest) / width;
    if (Math.abs(offset) > 1.3) continue;
    const face = 1 - smoothstep(Math.abs(offset) * (offset < 0 ? .91 : 1.11), .18, 1.14);
    const fracture = terrainNoise(cross * 25 + side * 7, z * .025) - .5;
    spine += face ** 1.10 * (height * .54 + fracture * 12);
  }
  for (const [centreZ, span, centre, width, height, dip] of escarpments[side]) {
    const along = (z - centreZ) / span;
    if (Math.abs(along) >= 1.36) continue;
    const across = (cross - centre) / width + dip * along + .21 * (terrainNoise(z * .009, cross * 18) - .5);
    const front = smoothstep(across, -1.04, -.58);
    const top = 1 - smoothstep(across, .34, 1.26);
    const joint = smoothstep(across, -.57, -.46) * (1 - smoothstep(across, -.33, -.15));
    const ends = 1 - smoothstep(along * along, .08, 1.80);
    shelf += height * (front * top - .17 * joint) * ends;
  }
  const cirqueCut = hollow * (1 - .71 * smoothstep(cross, .48, .76));
  return mask * (spine + shelf - cirqueCut);
}

function beddingSignal(x, y, z) {
  const fold = terrainNoise(x * .0027, z * .0032);
  const westBed = (y - .15 * x + .19 * z + 68 * fold) * .047;
  const westStrata = .73 * Math.sin(westBed + .59 * Math.sin(westBed * .46)) + .27 * Math.sin(westBed * .36 + .7);
  const eastBed = y + .32 * x - .17 * z + 92 * fold;
  const eastSlabs = 2 * terrainNoise(eastBed * .012, (z + x * .35) * .006) - 1;
  const slate = 2 * terrainNoise((y + .07 * z - .04 * x) * .025, z * .004 + x * .009) - 1;
  const west = 1 - smoothstep(x, -412, -130);
  const east = smoothstep(x, 210, 536);
  return westStrata * west + eastSlabs * east + slate * (1 - west - east);
}

export function alpineRockSteps(x, y, z, relief) {
  // Erode the weaker layer below each ledge. Broken sections keep the seam from ringing the peak.
  const shelf = smoothstep(beddingSignal(x, y, z), .14, .69) - .5;
  const intact = smoothstep(terrainNoise(x * .006 - z * .004, z * .010), .24, .70);
  const fractures = terrainNoise(z * .019 + x * .016, (y + z * .09) * .043) - .5;
  const profile = 1 - .57 * smoothstep(x, 150, 730);
  return relief * (shelf * (12 + 20 * intact) * profile + fractures * 7);
}

export function mountainExposure(x, y, z, slope) {
  const seam = terrainNoise(x * .015 + z * .004, (y + z * .12) * .061);
  const drift = terrainNoise(x * .012 + y * .004, z * .016);
  const rock = beddingSignal(x, y, z);
  const band = smoothstep(rock + .33 * (seam - .5), -.034, .67);
  const packedSnow = smoothstep(drift, .51, .79) * (1 - band * .7);
  const exposed = smoothstep(slope + .14 * (seam - .5), .40, 1.14);
  const bareFace = smoothstep(slope, 1.15, 2.38) * (.50 + .28 * seam);
  return Math.max(bareFace, exposed * (.24 + .76 * band)) * (1 - .76 * packedSnow);
}

export function ridgeScarp(side, cross, z) {
  const x = cross * 1350;
  const mask = smoothstep(cross, .07, .27) * (1 - smoothstep(cross, .84, 1)) *
    smoothstep(z, -1640, -1420) * (1 - smoothstep(z, 2600, 3000));
  if (!mask) return 0;
  const folded = z + x * .68 + 88 * terrainNoise(x * .003, z * .004 + side * 8);
  const gully = 1 - Math.abs(2 * terrainNoise(folded * .012, x * .005 + side * 6) - 1);
  const buttress = terrainNoise(folded * .023, x * .013 + 16 * side);
  const shelf = terrainNoise(folded * .038 + x * .005, x * .039);
  return mask * (-11 * gully ** 3 + 13 * smoothstep(buttress, .4, .78) + 7 * (shelf - .5));
}

const northProfile = [[-2400, 478], [-1890, 672], [-1500, 988], [-1160, 875],
  [-786, 746], [-408, 795], [-170, 750], [170, 948], [650, 781], [920, 840],
  [1380, 1036], [1600, 927], [1915, 775], [2400, 489]];

export function northBackwallProfile(x) {
  let i = 1;
  while (i < northProfile.length - 1 && x > northProfile[i][0]) i++;
  const [left, low] = northProfile[i - 1], [right, high] = northProfile[i];
  return 260 + lerp(low, high, smoothstep(x, left, right)) + 61 * (terrainNoise(x * .011, 7.8) - .5);
}

export function backwallRelief(x, distance, height, altitude) {
  const slope = smoothstep(distance, 0, .29);
  const fault = terrainNoise(x * .0017 + distance * 1.5, 4.3 + distance * 3.1);
  const spread = x + height * .31 + fault * 125;
  const cirque = terrainNoise(spread * .0038, distance * 4.2);
  const couloir = 1 - Math.abs(2 * terrainNoise(spread * .007, distance * 4.5) - 1);
  const ridge = terrainNoise(spread * .012, distance * 10.5);
  const shelf = alpineRockSteps(x, altitude, -190 - distance * 2014, 1.10);
  return slope * ((fault - .5) * 195 - 128 * smoothstep(cirque, .38, .78)
    - 42 * couloir ** 4 + (ridge - .5) * 56 + shelf);
}
