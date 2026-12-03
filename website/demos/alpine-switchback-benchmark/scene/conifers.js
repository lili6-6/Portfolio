import { BufferGeometry, Color, ConeGeometry, Float32BufferAttribute } from 'three';
import { branchLoadMayFall, buildSpruce } from './spruce-detail.js';

// Three reusable silhouettes built from drooping, overlapping branch fans.
function crown(seed, distant = false) {
  const foliage = [], snow = [], looseSnow = [];
  function fan(target, angle, y, reach, spread, drop, snowCap) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const point = (distance, side, height) => [distance * cos - side * sin, height, distance * sin + side * cos];
    const outline = [
      point(reach * .10, 0, y + spread * .45),
      point(reach * .51, -spread, y + spread * .17),
      point(reach * .86, -spread * .51, y - drop * .58),
      point(reach, spread * .09, y - drop),
      point(reach * .76, spread * .59, y - drop * .44),
      point(reach * .38, spread * .87, y + spread * .12),
    ];
    const ridge = point(reach * .57, 0, y + spread * .65 + (snowCap ? .006 : 0));
    if (distant) {
      target.push(...outline[0], ...outline[3], ...outline[1], ...outline[0], ...outline[5], ...outline[3]);
    } else {
      for (let i = 0; i < outline.length; i++) target.push(...ridge, ...outline[(i + 1) % outline.length], ...outline[i]);
    }
  }
  const tiers = distant ? 6 : 10;
  for (let tier = 0; tier < tiers; tier++) {
    const y = .23 + tier / (tiers - 1) * .66;
    const count = distant ? (tier < 3 ? 6 : 5) : (tier < 4 ? 8 : 6);
    const reach = .247 * Math.pow(1 - tier / tiers, .95);
    for (let i = 0; i < count; i++) {
      const wobble = Math.sin(i * 7.23 + tier * 2.4 + seed);
      const angle = i / count * Math.PI * 2 + tier * .62 + seed + wobble * .22;
      const length = reach * (.84 + wobble * .21);
      const level = y + wobble * .037;
      fan(foliage, angle, level, length, length * .47, length * .36, false);
      if (Math.sin(i * 12.6 + tier * 8.4 + seed) > -.32 || tier >= tiers - 2) {
        fan(branchLoadMayFall(y, angle) ? looseSnow : snow, angle, level + .012, length * .87, length * .32, length * .24, true);
      }
    }
  }
  function geometry(points) {
    const mesh = new BufferGeometry();
    mesh.setAttribute('position', new Float32BufferAttribute(points, 3));
    mesh.computeVertexNormals();
    return mesh;
  }
  return [geometry(foliage), geometry(snow), geometry(looseSnow)];
}

export function makeConiferPlanter(part, cylinder, palette, rime = false) {
  const seeds = [1, 12, 43];
  const variants = seeds.map(seed => crown(seed));
  const outlines = seeds.map(seed => crown(seed, true));
  const middle = seeds.map(seed => buildSpruce(seed, rime, false));
  const closeup = seeds.map(seed => buildSpruce(seed, rime));
  const closeBark = palette.bark.clone(), closePine = palette.pine.clone(), closeSnow = palette.branchSnow.clone();
  closePine.color.lerp(new Color(rime ? '#8fa69b' : '#788d6a'), .55);
  for (const mat of [closeBark, closePine, closeSnow]) mat.vertexColors = true;
  const volume = new ConeGeometry(.5, 1, 7);
  const closeDistance = 29, middleDistance = 86, crownDistance = 228;
  const visible = [0, Infinity], closeRange = [0, closeDistance], middleRange = [closeDistance, middleDistance];
  const crownRange = [middleDistance, crownDistance], horizonRange = [crownDistance, Infinity];
  return function plant(group, height, variation) {
    const type = variation % variants.length;
    const [needles, snow, looseSnow] = variants[type];
    const spread = height * (.56 + (variation % 7) * .034);
    const rotation = [0, variation * 2.4, Math.sin(variation) * .04];
    const paint = (geometry, mat, position, scale, tiers, distance, loose = false) =>
      part(group, geometry, mat, position, scale, rotation, tiers, distance, loose);
    paint(cylinder, palette.bark, [0, height * .45, 0], [height * .03, height * .92, height * .03], [0, 1], [0, crownDistance]);
    paint(volume, palette.pine, [0, height * .574, 0], [.51 * spread, .79 * height, .51 * spread], [0, 0], visible);
    paint(needles, palette.pine, [0, 0, 0], [spread, height, spread], [1, 1], [0, crownDistance]);
    paint(snow, palette.branchSnow, [0, 0, 0], [spread, height, spread], [1, 1], [0, crownDistance]);
    paint(looseSnow, palette.branchSnow, [0, 0, 0], [spread, height, spread], [1, 1], [0, crownDistance], true);
    paint(cylinder, palette.bark, [0, height * .45, 0], [height * .03, height * .92, height * .03], [3, 4], crownRange);
    paint(needles, palette.pine, [0, 0, 0], [spread, height, spread], [3, 4], crownRange);
    paint(snow, palette.branchSnow, [0, 0, 0], [spread, height, spread], [3, 4], crownRange);
    paint(looseSnow, palette.branchSnow, [0, 0, 0], [spread, height, spread], [3, 4], crownRange, true);
    paint(cylinder, palette.bark, [0, height * .44, 0], [height * .027, height * .90, height * .027], [1, 4], horizonRange);
    paint(outlines[type][0], palette.pine, [0, 0, 0], [spread, height, spread], [1, 4], horizonRange);
    paint(outlines[type][1], palette.branchSnow, [0, 0, 0], [spread, height, spread], [1, 4], horizonRange);
    paint(outlines[type][2], palette.branchSnow, [0, 0, 0], [spread, height, spread], [1, 4], horizonRange, true);
    const materials = [closeBark, closePine, closeSnow, closeSnow];
    middle[type].parts.forEach((geometry, i) => {
      paint(geometry, materials[i], [0, 0, 0], [spread, height, spread], [3, 3], [0, middleDistance], i === 3);
      paint(geometry, materials[i], [0, 0, 0], [spread, height, spread], [4, 4], middleRange, i === 3);
    });
    let loadMatrix;
    closeup[type].parts.forEach((geometry, i) => {
      const matrix = paint(geometry, materials[i], [0, 0, 0], [spread, height, spread], [4, 4], closeRange, i === 3);
      if (i === 3) loadMatrix = matrix;
    });
    return { matrix: loadMatrix, loads: closeup[type].loads, anchor: group.position, spread, height };
  };
}
