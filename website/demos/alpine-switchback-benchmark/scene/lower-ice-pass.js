import { BufferGeometry, Color, Float32BufferAttribute, Group, MathUtils, Mesh, MeshStandardMaterial, PointLight } from 'three';
import { icePassAxisAt, icePassCenter, icePassFloorLift, lowerIcePass, runnelCenter, runnelIceSpan } from './lower-landscape.js';

const { lerp, smoothstep } = MathUtils;
const high = [4, 4], material = [3, 3], blockout = [0, 1];

function sheet(rows, columns, vertex) {
  const points = [], colors = [], indices = [];
  for (let row = 0; row <= rows; row++) for (let col = 0; col <= columns; col++) {
    const [x, y, z, color] = vertex(row / rows, col / columns);
    points.push(x, y, z);
    if (color) colors.push(color.r, color.g, color.b);
    if (row === rows || col === columns) continue;
    const i = row * (columns + 1) + col, next = i + columns + 1;
    indices.push(i, next, i + 1, i + 1, next, next + 1);
  }
  return { points, indices, colors: colors.length ? colors : undefined };
}

export function addLowerIcePass(world, district, { height, floorHeight, ice, snow, stone, mesh }) {
  const group = new Group();
  group.name = 'Lower glacier passage';
  district.add(group);
  const blue = new Color('#377991'), frost = new Color('#bedee8'), shadow = new Color('#455262');
  const slate = new Color('#636c70'), ledgeSnow = new Color('#e9f1f4'), tint = new Color();
  const icedFloor = new MeshStandardMaterial({ color: '#e1edf2', roughness: .57, vertexColors: true, side: ice.side });
  icedFloor.userData.winterSurface = 'shelf';
  const interiorIce = ice.clone();
  interiorIce.userData = { ...ice.userData, directLight: .19 };
  const caveFloor = icedFloor.clone();
  caveFloor.userData = { ...icedFloor.userData, directLight: .24 };
  const bankSnow = snow.clone();
  bankSnow.vertexColors = true;
  bankSnow.userData = { ...snow.userData };
  const caveSnow = bankSnow.clone();
  caveSnow.userData = { ...bankSnow.userData, directLight: .22 };
  const portalRock = new MeshStandardMaterial({ color: '#ecf2f5', roughness: .92, vertexColors: true, side: stone.side });
  portalRock.userData.terrain = 'ridge';

  function section(t, u, shell) {
    const [cx, z] = icePassCenter(t);
    const a = u * Math.PI;
    const northHall = 1 - smoothstep(Math.abs(t - .33), .04, .139);
    const southHall = 1 - smoothstep(Math.abs(t - .69), .052, .14);
    const roof = 8.45 + 6.5 * northHall + 8.4 * southHall + 1.35 * Math.sin(t * 15 + .6) + .58 * Math.sin(t * 30 - a * 3);
    const span = 8.0 + 5.4 * northHall + 7.4 * southHall + 1.15 * Math.sin(t * 12 + a * 3) + .35 * Math.sin(a * 13 - t * 15);
    const bank = Math.sin(a);
    const side = Math.cos(a);
    const x = cx + side * (span + shell) + 1.6 * bank * Math.sin(t * 7);
    const base = lerp(floorHeight(x, z) - .48, floorHeight(cx, z), bank ** .85);
    const y = base + bank * (roof + shell);
    return [x, y, z];
  }

  function inner(t, u) {
    const ribs = .5 + .5 * Math.sin(55 * t - 9 * u + 1.9 * Math.sin(t * 17.4 + u * 8));
    const mouth = Math.max(1 - smoothstep(t, 0, .20), smoothstep(t, .74, 1));
    tint.copy(blue).lerp(frost, .28 + .27 * ribs ** 2 + .30 * mouth).lerp(shadow, .29 * Math.sin(Math.PI * t) ** 2);
    return [...section(t, u, 0), tint];
  }

  function portal(end, s, u) {
    const [ox, oy, oz] = section(end, u, 0);
    const [center] = icePassCenter(end), angle = u * Math.PI;
    const x = lerp(ox, center + (end ? 23.6 : 16.2) * Math.cos(angle), s);
    const z = oz + (end ? .62 : -.62) * s * (1 + .55 * Math.sin(46 * u));
    const lip = Math.max(oy + .43, height(x, oz) + (end ? .42 : .08));
    return [x, lerp(oy, lip, s) + .34 * Math.sin(31 * u + 4) * Math.sin(Math.PI * s), z];
  }

  const { approach, startZ, length, exitLip } = lowerIcePass;
  const bedLength = length + approach + 2 + exitLip, bedHalfWidth = 20.0, endZ = startZ + length;
  function exposedBank(z) {
    return 1 - smoothstep(z, startZ - 2, startZ + 3);
  }
  function bed(fraction, u) {
    const z = startZ - approach - 2 + bedLength * fraction;
    const across = 2 * u - 1;
    const width = lerp(bedHalfWidth, 10.4, smoothstep(z, endZ - 19, endZ));
    const x = icePassAxisAt(z) + across * width;
    const base = floorHeight(x, z);
    const bank = exposedBank(z) * smoothstep(Math.abs(across), .43, .69);
    const y = lerp(base, height(x, z) - .067, bank);
    return [x, y, z];
  }

  for (const [rows, columns, range] of [[27, 18, blockout], [59, 34, material], [116, 58, high]]) {
    const walls = mesh(group, 'Ribboned glacial ice', interiorIce, sheet(rows, columns, inner));
    walls.userData.modelDetail = range;
    walls.userData.castPresentationShadow = false;
    for (const end of [0, 1]) for (const [surface, from, to] of [[ice, 0, .29], [portalRock, .29, 1]]) {
      const rim = mesh(group, surface === ice ? 'Frosted lip of glacier' : 'Rock and snow around the opening', surface,
        sheet(range === high ? 7 : 3, columns, (r, u) => {
          const s = lerp(from, to, r);
          const [x, y, z] = portal(end, s, u);
          const band = .5 + .5 * Math.sin(58 * u + 11 * s);
          if (surface === ice) tint.copy(blue).lerp(frost, .40 + .40 * band + .18 * s);
          else tint.copy(shadow).lerp(slate, .39 + band * .23).lerp(ledgeSnow,
            smoothstep(Math.sin(Math.PI * u) + .23 * band, .62, 1.15) * .91);
          return [x, y + s * Math.sin(41 * u + end) * .22, z, tint];
        }));
      rim.userData.modelDetail = range; rim.userData.castPresentationShadow = true;
    }
  }

  const mouthFraction = (approach + 2) / bedLength;
  for (const [from, to, surface] of [[0, mouthFraction, bankSnow], [mouthFraction, 1, caveSnow]]) {
    const bedMesh = mesh(group, 'Excavated bed and entrance cuts', surface, sheet(Math.ceil(122 * (to - from)), 28, (fraction, u) => {
      const t = lerp(from, to, fraction), [x, y, z] = bed(t, u);
      const edge = exposedBank(z) * smoothstep(Math.abs(u - .5), .22, .40);
      const thinRock = edge * (.30 + .43 * smoothstep(Math.sin(18 * t + 10 * u), .03, .96));
      tint.copy(ledgeSnow).lerp(slate, thinRock);
      return [x, y + .032, z, tint];
    }));
    bedMesh.userData.castPresentationShadow = false;
  }

  const floor = mesh(group, 'Refrozen meltwater along cave floor', caveFloor, sheet(112, 16, (t, u) => {
    const [x, z] = icePassCenter(t);
    const spread = (2 * u - 1) * (2.7 + 1.8 * Math.sin(9 * t + .35) ** 2);
    const fx = x + spread + 1.2 * Math.sin(t * 14);
    tint.copy(blue).lerp(frost, .30 + .44 * Math.abs(2 * u - 1) + .13 * Math.sin(t * 83));
    return [fx, floorHeight(fx, z) + .085, z, tint];
  }));
  floor.userData.modelDetail = [3, 4];
  floor.userData.castPresentationShadow = false;

  const runnel = mesh(district, 'Frozen runnel on the moraine', icedFloor, sheet(82, 10, (t, u) => {
    const z = lerp(2304, 2537, t), across = 2 * u - 1;
    const x = runnelCenter(z) + runnelIceSpan(z) * across * (1 + .18 * Math.sin(z * .39 + u));
    tint.copy(blue).lerp(frost, .18 + .74 * Math.abs(across) + .07 * Math.sin(t * 36));
    return [x, height(x, z) + .043, z, tint];
  }));
  runnel.userData.castPresentationShadow = false;

  const [exitX] = icePassCenter(1);
  const drop = mesh(group, 'Rock face beneath the suspended exit', portalRock, sheet(21, 36, (t, u) => {
    const across = 2 * u - 1;
    const x = exitX + across * (24.1 + 4.2 * t);
    const fracture = Math.sin(16 * u + 4 * t) * Math.sin(8 * u + 3 * t);
    const z = endZ + exitLip + (4.8 + .80 * fracture) * t ** 1.55 - 2.15 * Math.abs(across) ** 2;
    const y = lerp(floorHeight(x, endZ) - .14, height(x, endZ + 7) - .76, t);
    const seam = .5 + .5 * Math.sin(t * 15.1 + across * 3.0 + .72 * Math.sin(17 * u));
    tint.copy(shadow).lerp(slate, .33 + seam * .22 + .14 * fracture)
      .lerp(ledgeSnow, .29 * smoothstep(seam + .17 * fracture, .70, 1.04));
    return [x, y, z, tint];
  }));
  drop.userData.castPresentationShadow = true;

  // Close the sides between the arch jambs and the abruptly cut terrain above the drop.
  for (const side of [0, 1]) {
    const cheek = mesh(group, 'Broken rock beside the overhang', portalRock, sheet(14, 13, (along, up) => {
      const [x, edge, edgeZ] = portal(1, along, side);
      const foot = floorHeight(x, endZ) - .64;
      const y = lerp(foot, Math.max(edge + .12, foot + .19), up);
      const z = edgeZ + .22 + Math.sin(Math.PI * up) * (.55 + .23 * Math.sin(along * 23));
      const bedding = .5 + .5 * Math.sin(y * .41 + x * .27 + .8 * Math.sin(along * 10));
      tint.copy(shadow).lerp(slate, .47 + bedding * .26).lerp(ledgeSnow, bedding ** 5 * .19);
      return [x, y, z, tint];
    }));
    cheek.userData.castPresentationShadow = true;
  }

  function landingSlope(t, u) {
    const z = endZ - 2.8 + 28 * t, width = lerp(15.4, 22.2, t);
    const x = exitX + (2 * u - 1) * width;
    const base = floorHeight(x, z) - icePassFloorLift(z);
    return [x, base - .038, z];
  }
  const landing = mesh(group, 'Lower snow slope under the cave lip', bankSnow, sheet(15, 16, (t, u) => {
    tint.copy(ledgeSnow).lerp(frost, .13 * (1 - t));
    return [...landingSlope(t, u), tint];
  }));
  landing.userData.castPresentationShadow = false;
  const landingCollider = new Mesh(landing.geometry, ice);
  landingCollider.name = 'Suspended cave exit landing surface';
  landingCollider.layers.set(1);
  world.addEntity({ id: 'lower-ice-pass-landing', role: 'terrain', object: landingCollider,
    physics: { kind: 'fixed', shape: 'trimesh', frictionRatio: .62, restitutionRatio: 0 } });

  for (const [t, across, radius] of [[.295, -9.2, 1.7], [.372, 9.1, 1.3], [.665, 9.7, 2.0], [.715, -10.5, 1.35]]) {
    const [center, z] = icePassCenter(t), x = center + across;
    const floor = floorHeight(x, z), top = section(t, .5, 0)[1];
    const pillar = mesh(group, 'Drip-ice column in the glacier hall', interiorIce, sheet(19, 18, (r, u) => {
      const angle = u * Math.PI * 2;
      const bulge = radius * (.64 + .71 * (2 * r - 1) ** 2 + .13 * Math.sin(angle * 5 + r * 17));
      tint.copy(blue).lerp(frost, .35 + .24 * Math.sin(r * 13 + angle * 3) ** 2);
      return [x + .58 * Math.sin(r * 5) + Math.cos(angle) * bulge, lerp(floor - .31, top + 1.7, r),
        z + Math.sin(angle) * bulge * .76 + .29 * Math.sin(7 * r), tint];
    }));
    pillar.userData.modelDetail = [3, 4];
    pillar.userData.castPresentationShadow = true;
  }

  // Camera-facing crystals belong to LOD0. These small webs follow individual fissures.
  const fins = { points: [], indices: [], colors: [] };
  for (let i = 0; i < 91; i++) {
    const t = .06 + .88 * (.5 + .5 * Math.sin(i * 14.82));
    const u = .18 + .65 * (.5 + .5 * Math.sin(i * 11.71 + .4));
    const [x, y, z] = section(t, u, 0);
    const length = .32 + 1.24 * Math.sin(i * 4.28) ** 2;
    const offset = fins.points.length / 3;
    fins.points.push(x - .13, y, z - .21, x + .18, y + .08, z + .12, x, y, z + .26, x + .06, y - length, z + .09);
    fins.indices.push(offset, offset + 1, offset + 3, offset + 1, offset + 2, offset + 3, offset + 2, offset, offset + 3);
    for (const color of [frost, blue, frost, ledgeSnow]) fins.colors.push(color.r, color.g, color.b);
  }
  const crystals = mesh(group, 'Broken ice pendant clusters', interiorIce, fins);
  crystals.userData.modelDetail = high;
  crystals.userData.castPresentationShadow = true;

  for (const [t, intensity, tint] of [[.14, 26, '#a8d6ee'], [.31, 39, '#77bded'], [.45, 22, '#9ad5eb'],
    [.66, 42, '#72bceb'], [.81, 26, '#a7ddee'], [.93, 25, '#98cbe3']]) {
    const [x, z] = icePassCenter(t);
    const lamp = new PointLight(tint, intensity, 19, 2);
    lamp.position.set(x, floorHeight(x, z) + 4.3, z);
    lamp.userData.maximumLightingLod = 0;
    group.add(lamp);
  }

  const boundary = sheet(54, 16, (t, u) => section(t, u, .035));
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(boundary.points, 3));
  geometry.setIndex(boundary.indices);
  const vault = new Mesh(geometry, ice);
  vault.name = 'Lower ice passage vault collision';
  vault.layers.set(1);
  world.addEntity({ id: 'lower-ice-pass-vault', role: 'terrain', object: vault,
    physics: { kind: 'fixed', shape: 'trimesh', frictionRatio: .37, restitutionRatio: 0 } });

  // Separate short convex slabs support the floor and side banks. Each follows its own grade.
  const bedCollision = new Group();
  bedCollision.name = 'Lower ice passage bed collision';
  bedCollision.layers.set(1);
  const slabs = 47, divisions = [0, .15, .29, .50, .71, .85, 1];
  // Slight overlap closes floating-point seams where two slab edges meet.
  const alongOverlap = .045 / bedLength, acrossOverlap = .045 / (2 * bedHalfWidth);
  const slabFaces = [0, 1, 2, 1, 3, 2, 4, 6, 5, 5, 6, 7,
    0, 4, 1, 1, 4, 5, 2, 3, 6, 3, 7, 6, 0, 2, 4, 2, 6, 4, 1, 5, 3, 3, 5, 7];
  for (let i = 0; i < slabs; i++) for (let j = 1; j < divisions.length; j++) {
    const from = Math.max(0, i / slabs - alongOverlap), to = Math.min(1, (i + 1) / slabs + alongOverlap);
    const left = Math.max(0, divisions[j - 1] - acrossOverlap), right = Math.min(1, divisions[j] + acrossOverlap);
    const top = [bed(from, left), bed(to, left), bed(from, right), bed(to, right)];
    const solid = new BufferGeometry();
    solid.setAttribute('position', new Float32BufferAttribute([
      ...top.flat(), ...top.flatMap(([x, y, z]) => [x, y - .30, z]),
    ], 3));
    solid.setIndex(slabFaces);
    const piece = new Mesh(solid, ice);
    piece.layers.set(1);
    bedCollision.add(piece);
  }
  world.addEntity({ id: 'lower-ice-pass-bed', role: 'terrain', object: bedCollision,
    physics: { kind: 'fixed', shape: 'convex-hull', frictionRatio: .37, restitutionRatio: 0 } });
  world.onDispose(() => {
    geometry.dispose();
    for (const slab of bedCollision.children) slab.geometry.dispose();
  });
}
