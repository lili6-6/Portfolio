import { Color, Group, MathUtils, MeshStandardMaterial, PointLight, Vector3 } from 'three';
import { cave, cornice, creekSections, falls, sampleCreek, shorePoint } from './winter-terrain.js';

function grid(rows, columns, vertex) {
  const points = [], colors = [], indices = [];
  for (let row = 0; row <= rows; row++) for (let col = 0; col <= columns; col++) {
    const [x, y, z, color] = vertex(row / rows, col / columns);
    points.push(x, y, z);
    if (color) colors.push(color.r, color.g, color.b);
    if (row < rows && col < columns) {
      const i = row * (columns + 1) + col, next = i + columns + 1;
      indices.push(i, next, i + 1, i + 1, next, next + 1);
    }
  }
  return { points, indices, colors: colors.length ? colors : undefined };
}

function feature(root, name) {
  const group = new Group();
  group.name = name;
  root.add(group);
  return group;
}

export function addWinterFormations(root, streamGroup, { height, level, lakeLevel, ice, snow, stone, mesh }) {
  const slate = new Color('#4d575e'), ledge = new Color('#a7b2b8');
  const darkIce = new Color('#6096aa'), whiteIce = new Color('#dfeef2');
  const snowDust = new Color('#eef3f6');
  const tint = new Color();
  function scree(group, name, placements) {
    const terrain = { points: [], colors: [], indices: [] };
    for (const [index, [x, z, wide, deep, rise]] of placements.entries()) {
      const phase = index * 2.39;
      const rock = grid(9, 24, (r, u) => {
        const angle = Math.PI * 2 * u;
        const rim = r * (1 + .17 * Math.sin(angle * 3 + phase) + .085 * Math.cos(angle * 7 + phase));
        const px = x + Math.cos(angle) * wide * rim, pz = z + Math.sin(angle) * deep * rim;
        const stratum = Math.sin((pz + px * .41) * 1.42 + r * 7);
        const weight = MathUtils.smoothstep(1 - r + .20 * stratum, .25, .88);
        const uplift = rise * (1 - r ** 2) ** 1.4 * (1 + .12 * r * stratum);
        tint.copy(slate).lerp(ledge, .36 + stratum * .16).lerp(snowDust, weight * weight * .91);
        return [px, height(px, pz) - .21 + uplift, pz, tint];
      });
      const offset = terrain.points.length / 3;
      terrain.points.push(...rock.points);
      terrain.colors.push(...rock.colors);
      terrain.indices.push(...rock.indices.map(i => i + offset));
    }
    const rock = mesh(group, name, stone, terrain);
    rock.castShadow = true;
    rock.userData.receivePresentationShadow = false;
  }
  const fallGroup = feature(root, 'Frozen waterfall');
  const foot = level + (sampleCreek(falls.x, falls.z)?.elevation ?? 0) - .32;
  const cliffX = (t, u) => falls.x - 6.4 * t ** 1.65 + .62 * Math.sin(u * 28 + t * 6) + .43 * Math.sin(t * 37);
  const cliffTall = u => 17.4 + 6.2 * Math.sin(Math.PI * u) + 1.7 * Math.sin(21 * u);
  mesh(fallGroup, 'Layered waterfall cliff', stone, grid(22, 42, (t, u) => {
    const z = falls.z + (u - .5) * 39;
    const heightAtBank = Math.min(foot - .55, height(falls.x, z) - 1.0);
    tint.copy(slate).lerp(ledge, .44 + .16 * Math.sin(t * 35 + u * 5) + .19 * Math.sin(u * 37 + t * 9));
    return [cliffX(t, u) - 5 * Math.abs(2 * u - 1) ** 5, heightAtBank + t * cliffTall(u), z, tint];
  }));
  mesh(fallGroup, 'Snow along cliff crown', snow, grid(10, 42, (t, u) => {
    const z = falls.z + (u - .5) * 39;
    const base = Math.min(foot - .55, height(falls.x, z) - 1) + cliffTall(u);
    return [cliffX(1, u) - 5 * Math.abs(2 * u - 1) ** 5 - t * 19 + .48 * (1 - t),
      base + Math.sin(Math.PI * t) * (2.7 + Math.sin(u * 22)) - t ** 2 * 14, z];
  }));
  for (const [center, width, high] of [[.39, .17, .97], [.57, .23, .93], [.73, .095, .72]]) {
    mesh(fallGroup, 'Frozen curtain', ice, grid(34, 31, (t, u) => {
      const edge = Math.sin(Math.PI * u);
      const column = center + (u - .5) * width * (1 + .29 * Math.sin(t * 8));
      const ribs = .23 * Math.sin(u * 74 + t * 2) + .12 * Math.sin(129 * u + t * 3.7);
      const x = cliffX(t * high, column) + .66 + edge * .94 + ribs + 1.5 * (1 - t) ** 5;
      tint.copy(darkIce).lerp(whiteIce, .58 + .18 * Math.sin(u * 67 + t * 3) + .19 * (1 - t));
      return [x, foot + 1.1 + t * (cliffTall(column) * high - 2) + .55 * Math.sin(u * 18), falls.z + (column - .5) * 39, tint];
    }));
  }
  const icicles = { points: [], colors: [] };
  for (let i = 0; i < 68; i++) {
    const u = .30 + i / 68 * .49;
    const layer = i % 4;
    const top = .34 + layer * .16 + .026 * Math.sin(i * 11);
    const z = falls.z + (u - .5) * 39;
    const x = cliffX(top, u) + 1.5 + .25 * Math.sin(i * 2);
    const y = foot + top * cliffTall(u);
    tint.copy(darkIce).lerp(whiteIce, .55 + .39 * Math.sin(i * 4.1) ** 2);
    branch(icicles, [x, y, z], [x + .18, y - 1.25 - 3.5 * Math.sin(i * 7.9) ** 4, z + .075], .27 + .16 * Math.cos(i), .016, tint);
  }
  mesh(fallGroup, 'Waterfall icicles', ice, icicles);
  const footRocks = [[-2, -12, 3.3, 4.0, 2.8], [2, 12, 4.4, 3.6, 3.2],
    [-6, 19, 6.9, 5.6, 4.4], [5, -6, 1.5, 1.9, 1.3], [5, 9, 1.6, 1.0, 1.15]];
  scree(fallGroup, 'Rocks at the foot of the falls',
    footRocks.map(([x, z, ...scale]) => [falls.x + x, falls.z + z, ...scale]));
  const bankStone = Array.from({ length: 21 }, (_, i) => {
    const { x, z, nx, nz, width } = creekSections[13 + i * 5];
    const across = (i % 2 ? -1 : 1) * width * (1.15 + .20 * Math.sin(i * 9.8));
    return [x + nx * across, z + nz * across, .65 + .42 * (1 + Math.cos(i * 7)),
      .86 + .36 * Math.sin(i * 3), .46 + .23 * Math.sin(i * 1.63)];
  });
  scree(streamGroup, 'Snow covered creek stones', bankStone);
  scree(streamGroup, 'Rapids and plunge pool rocks', [
    [68, -1.8, 1.45, 1.90, 2.31], [79, 1.85, 1.26, 1.40, 2.49],
    [95, -.6, 1.15, 2.01, 2.43], [107, 1.47, 1.21, 1.30, 2.08],
  ].map(([at, across, wide, deep, rise]) => {
    const { x, z, nx, nz } = creekSections[at];
    return [x + nx * across, z + nz * across, wide, deep, rise];
  }));
  const mouth = creekSections[123];
  scree(streamGroup, 'Boulders at the buried outlet', [
    [mouth.x + mouth.nx * 4.1, mouth.z + mouth.nz * 4.1, 4.2, 5.0, 3.6],
    [mouth.x - mouth.nx * 4.4, mouth.z - mouth.nz * 4.4, 4.0, 5.2, 3.9],
    [mouth.x - 3.7, mouth.z + 8.4, 5.5, 7.6, 2.9],
  ]);

  const caveGroup = feature(root, 'Ice cave');
  const caveLength = 20;
  function cavernSurface(name, material, geometry, castShadow = false) {
    const surface = mesh(caveGroup, name, material, geometry);
    surface.userData.castPresentationShadow = castShadow;
    return surface;
  }
  function arch(t, u, shell) {
    const x = cave.x + t * caveLength;
    const angle = u * Math.PI;
    const width = (5.5 - 3.2 * t) * (1 + .11 * Math.sin(t * 15 + angle * 5));
    const z = cave.z + t * 2 + Math.cos(angle) * (width + shell * 3.1);
    const floor = height(x, cave.z + t * 2);
    const y = floor - .53 + Math.sin(angle) * (7.25 - 4.3 * t + shell * 4.8) + Math.sin(t * 22 + angle * 10) * .32;
    return [x, y, z];
  }
  cavernSurface('Blue ice tunnel', ice, grid(24, 42, (t, u) => {
    tint.copy(darkIce).lerp(whiteIce, .48 + .25 * Math.cos(t * 28 - u * 15) + .16 * Math.sin(u * 17));
    return [...arch(t, u, 0), tint];
  }));
  cavernSurface('Ice tunnel end wall', ice, grid(5, 42, (t, u) => {
    const [x, y, z] = arch(1, u, 0);
    const base = height(x, cave.z + 2);
    tint.copy(darkIce).lerp(whiteIce, .22 + .23 * Math.sin(u * 52) ** 2);
    return [x + .55 * (1 - t), base + (y - base) * t, cave.z + 2 + (z - cave.z - 2) * t, tint];
  }));
  const rockCover = cavernSurface('Rock above the cave', stone, grid(28, 42, (t, u) => {
    const [x, y, z] = arch(Math.min(t * 1.19, 1), u, 1);
    const tail = Math.max(0, t - .8) * 33;
    const feature = Math.sin(Math.PI * u);
    tint.copy(slate).lerp(ledge, .44 + .19 * Math.sin(u * 36 + t * 19) + .10 * Math.cos(66 * t));
    tint.lerp(snowDust, MathUtils.smoothstep(feature + .13 * Math.sin(t * 15 + u * 25), .54, .91));
    return [x + tail, y + feature * Math.sin(t * 8 + u * 31) * .9 * MathUtils.smoothstep(t, 0, .22) - tail * .56, z, tint];
  }), true);
  rockCover.userData.receivePresentationShadow = false;
  cavernSurface('Ice cave rim', ice, grid(7, 42, (t, u) => {
    tint.copy(whiteIce).lerp(darkIce, t * .64 + .24 * Math.sin(u * 47) ** 2);
    const [x, y, z] = arch(0, u, t * .39);
    return [x - Math.sin(Math.PI * t) * .48, y, z, tint];
  }));
  cavernSurface('Rock face around cave mouth', stone, grid(12, 42, (t, u) => {
    tint.copy(slate).lerp(ledge, .48 + .19 * Math.sin(u * 34 + t * 3) + .10 * Math.sin(t * 29));
    const [x, y, z] = arch(0, u, .39 + t * .61);
    const wave = Math.sin(t * Math.PI);
    tint.lerp(snowDust, MathUtils.smoothstep(Math.sin(u * Math.PI) + .11 * Math.sin(u * 25), .59, .98) * t ** 3);
    return [x - wave * (.57 + .34 * Math.sin(u * 45)), y + wave * Math.sin(u * 52) * .27, z, tint];
  }));
  const caveBounce = new PointLight('#a5d6ef', 30, 19, 2);
  caveBounce.position.set(cave.x + 7, height(cave.x + 7, cave.z) + 3, cave.z + .7);
  caveGroup.add(caveBounce);
  scree(caveGroup, 'Snow covered rock outcrops', [
    [cave.x + 8.5, cave.z - 10.2, 9.8, 6.5, 7.9], [cave.x + 12.8, cave.z + 11.9, 13, 8.2, 9.2],
    [cave.x + 5.2, cave.z + 8.0, 5.5, 3.7, 4.2], [cave.x + 9.2, cave.z - 18.8, 9.0, 6.3, 5.7],
    [cave.x - 1.8, cave.z - 7.8, 1.7, 1.8, 1.7], [cave.x - 4, cave.z + 7.6, 2.8, 1.9, 1.1],
  ]);

  const wind = feature(root, 'Wind sculpted cornice');
  const snowProfile = [[-3.3, .01], [-3.15, .72], [-4.12, 1.53], [-4.3, 2.02], [-3.77, 2.49], [-2.72, 2.73],
    [-1.1, 2.56], [1.2, 1.97], [3.4, 1.22], [5.9, .49], [8.3, -.05]];
  const snowLip = mesh(wind, 'Overhanging wind-packed snow', snow, grid(54, snowProfile.length - 1, (t, u) => {
    const [lateral, rise] = snowProfile[Math.round(u * (snowProfile.length - 1))];
    const z = cornice.z + (t - .5) * 38;
    const taper = Math.sin(t * Math.PI) ** .62;
    const x = cornice.x + 3.6 * Math.sin(t * 4.2 + .1) + lateral * (.72 + taper * .49);
    const base = height(x, z);
    return [x, base - .14 + rise * taper * (1.02 + .12 * Math.sin(t * 27)), z];
  }));
  snowLip.castShadow = true;
  snowLip.userData.receivePresentationShadow = false;

  const frosted = feature(root, 'Lakeside rime grove');
  addRimeTrees(frosted, height, lakeLevel, mesh);
}

function branch(target, start, end, width, tip, color) {
  const a = new Vector3(...start), b = new Vector3(...end);
  const axis = b.clone().sub(a).normalize();
  const normal = axis.clone().cross(Math.abs(axis.y) > .9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)).normalize();
  const across = axis.clone().cross(normal);
  const section = (point, radius, angle) => point.clone().addScaledVector(normal, Math.cos(angle) * radius)
    .addScaledVector(across, Math.sin(angle) * radius).toArray();
  for (let i = 0; i < 5; i++) {
    const u = i * Math.PI * .4, v = (i + 1) * Math.PI * .4;
    const low = section(a, width, u), high = section(a, width, v), top = section(b, tip, u), next = section(b, tip, v);
    target.points.push(...low, ...high, ...top, ...top, ...high, ...next);
    for (let vertex = 0; vertex < 6; vertex++) target.colors.push(color.r, color.g, color.b);
  }
}

function addRimeTrees(group, height, lakeLevel, mesh) {
  const trees = { points: [], colors: [] };
  const trunk = new Color('#aabcc5'), rimed = new Color('#edf5f8'), tint = new Color();
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: .93 });
  for (let i = 0; i < 45; i++) {
    const angle = -.85 + i * .056 + Math.sin(i * 2.35) * .10;
    const [x, z] = shorePoint(angle, 1.15 + .15 * Math.sin(i * 41.4) ** 2);
    const y = height(x, z) - .12;
    if (y < lakeLevel + .5) continue;
    const h = 3.2 + 5.4 * Math.sin(i * 3.87 + .5) ** 2;
    const lean = .52 * Math.sin(i * 22);
    tint.copy(trunk).lerp(rimed, .20 + .28 * Math.sin(i * 5.3) ** 2);
    branch(trees, [x, y, z], [x + lean, y + h, z + h * .045], h * .025, .025, tint);
    for (let j = 0; j < 9; j++) {
      const t = .25 + j * .076;
      const bearing = j * 2.41 + i * 1.74;
      const length = h * (.30 * (1 - t) + .06) * (1 + .19 * Math.sin(j * 13 + i));
      const start = [x + lean * t, y + h * t, z + h * .045 * t];
      const node = [start[0] + Math.cos(bearing) * length, start[1] + length * .7, start[2] + Math.sin(bearing) * length];
      tint.copy(trunk).lerp(rimed, .68 + .27 * Math.sin(j * 3 + i) ** 2);
      branch(trees, start, node, h * .009, h * .003, tint);
      for (const side of [-1, 1]) {
        const off = bearing + side * .54;
        const middle = node.map((value, k) => .61 * value + .39 * start[k]);
        const end = [node[0] + Math.cos(off) * length * .7, node[1] + length * .52, node[2] + Math.sin(off) * length * .7];
        branch(trees, middle, end, h * .005, .012, rimed);
        const twig = [end[0] + Math.cos(off + side) * length * .27, end[1] + length * .39, end[2] + Math.sin(off + side) * length * .27];
        branch(trees, node, twig, h * .003, .006, rimed);
      }
    }
  }
  mesh(group, 'Rime coated branches', material, trees);
}
