import { onFixedEffects } from './fixed-effects.js';
import { BoxGeometry, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshStandardMaterial, Object3D } from 'three';
import { creekSections, lake, shorePoint } from './winter-terrain.js';
import { addWinterFormations } from './winter-formations.js';
import { addLowerIcePass } from './lower-ice-pass.js';

function buildWinterMesh(group, name, material, { points, indices, colors }) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  if (colors) geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  if (indices) geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, material);
  mesh.name = name;
  group.add(mesh);
  return mesh;
}

function winterMaterial(color, kind, options = {}) {
  const material = new MeshStandardMaterial({ color, roughness: .56, side: DoubleSide, ...options });
  material.userData.winterSurface = kind;
  return material;
}

function lakeIceCollision(level, material) {
  // The entire exposed ice is flat. The solid's outer edges end under the snow bank.
  const vertices = [], indices = [], segments = 56;
  for (const y of [level, level - .25]) for (let i = 0; i < segments; i++) {
    const [x, z] = shorePoint(i / segments * Math.PI * 2, 1.027);
    vertices.push(x, y, z);
  }
  for (let i = 0; i < segments; i++) {
    const next = (i + 1) % segments;
    indices.push(i, next, i + segments, next, next + segments, i + segments);
    if (i > 0 && i < segments - 1) indices.push(0, next, i, segments, i + segments, next + segments);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  const collision = new Mesh(geometry, material);
  collision.name = 'Lake ice collision surface';
  collision.layers.set(1);
  return collision;
}

export function installWinterFeatures(world, levels, height, floorHeight) {
  const district = new Group();
  district.name = 'Winter landscape';
  const time = { value: 0 };
  const lakeIce = winterMaterial('#ffffff', 'lake', { vertexColors: true, roughness: .31 });
  const ice = winterMaterial('#aecddf', 'glacier', { vertexColors: true, roughness: .39 });
  const shelf = winterMaterial('#e2edf1', 'shelf', { vertexColors: true, roughness: .64 });
  const stream = winterMaterial('#315968', 'water', { roughness: .22 });
  stream.userData.winterTime = time;
  const stone = new MeshStandardMaterial({ vertexColors: true, roughness: .89, side: DoubleSide });
  stone.userData.terrain = 'ridge';
  stone.userData.rockScan = true;
  stone.userData.scanTint = '#def0ff';
  const snow = new MeshStandardMaterial({ color: '#edf4fc', roughness: .96, side: DoubleSide });
  snow.userData.terrain = 'snow';

  const frozenLake = new Group();
  frozenLake.name = 'Frozen lake';
  district.add(frozenLake);
  const points = [], indices = [], colors = [];
  const deep = new Color('#6f98ac'), milky = new Color('#e7f2f7'), shade = new Color();
  const segments = 144, rings = 14;
  points.push(lake.x, levels.lakeLevel, lake.z);
  colors.push(deep.r, deep.g, deep.b);
  for (let ring = 1; ring <= rings; ring++) {
    const radius = ring / rings * 1.125;
    for (let i = 0; i < segments; i++) {
      const angle = i / segments * Math.PI * 2;
      const [x, z] = shorePoint(angle, radius);
      points.push(x, levels.lakeLevel, z);
      const shore = Math.min(1, Math.max(0, (radius - .74) / .29));
      const patch = .12 * Math.sin(x * .153 + z * .08) + .09 * Math.cos(z * .23 - x * .079);
      shade.copy(deep).lerp(milky, Math.max(.06, Math.min(1, shore * .85 + patch + .13)));
      colors.push(shade.r, shade.g, shade.b);
      const row = 1 + (ring - 1) * segments, next = (i + 1) % segments;
      if (ring === 1) indices.push(0, row + next, row + i);
      else indices.push(row + i - segments, row + next, row + i, row + i - segments, row + next - segments, row + next);
    }
  }
  const lakeSurface = buildWinterMesh(frozenLake, 'Lake ice surface', lakeIce, { points, indices, colors });
  lakeSurface.userData.castPresentationShadow = false;
  const iceCollision = lakeIceCollision(levels.lakeLevel, lakeIce);
  world.addEntity({ id: 'lake-ice-collision', role: 'terrain', object: iceCollision, physics: {
    kind: 'fixed', shape: 'convex-hull', frictionRatio: .17, restitutionRatio: 0,
  } });

  const streamGroup = new Group();
  streamGroup.name = 'Partly frozen creek';
  district.add(streamGroup);
  const streamCuts = creekSections.map(({ t }, i) => {
    const ripple = .061 * Math.sin(i * .38) + .041 * Math.sin(i * 1.15 + 1.3);
    const highFlow = Math.sin(t * 23) * .09;
    return [-1.12, -.36 + ripple + highFlow + .10 * Math.sin(t * 51),
      .38 + ripple * .78 - highFlow + .09 * Math.cos(t * 57), 1.12];
  });
  function ribbon(name, material, band, tint) {
    const positions = [], triangles = [], rgb = [];
    const pale = new Color('#e1f2fa'), blue = new Color('#77a6bb'), shade = new Color();
    for (const [i, { x, y, z, nx, nz, width }] of creekSections.entries()) {
      const level = levels.creekLevel + y + .02;
      const a = width * streamCuts[i][band], b = width * streamCuts[i][band + 1];
      positions.push(x + nx * a, level, z + nz * a, x + nx * b, level, z + nz * b);
      if (tint) {
        for (const offset of [a, b]) rgb.push(...shade.copy(blue).lerp(pale, Math.min(.88, Math.abs(offset) * .16)).toArray());
      }
      if (i === creekSections.length - 1) continue;
      const start = i * 2;
      triangles.push(start, start + 1, start + 2, start + 2, start + 1, start + 3);
    }
    const surface = buildWinterMesh(streamGroup, name, material, { points: positions, indices: triangles, colors: tint ? rgb : undefined });
    surface.userData.castPresentationShadow = false;
  }
  ribbon('Open stream water', stream, 1, false);
  ribbon('Left bank ice', shelf, 0, true);
  ribbon('Right bank ice', shelf, 2, true);

  const fragments = new Group();
  fragments.name = 'Broken shore ice';
  frozenLake.add(fragments);
  const chips = { points: [], colors: [] };
  const coldEdge = new Color('#528398'), crust = new Color('#cfe7ef');
  const chipClusters = [-.67, -.31, -.18, .18, .70, 1.06, 1.61, 2.28];
  function triangle(a, b, c, col) {
    chips.points.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) chips.colors.push(col.r, col.g, col.b);
  }
  for (let i = 0; i < 94; i++) {
    const angle = chipClusters[Math.floor(i / 12)] + .125 * Math.sin(i * 13.7);
    const radial = .91 + .068 * Math.sin(i * 113.7);
    const [x, z] = shorePoint(angle, radial);
    const base = Math.max(levels.lakeLevel - .13, height(x, z) - .45);
    const span = .65 + 1.36 * (.5 + .5 * Math.sin(i * 77.1));
    const rise = .27 + .72 * (.5 + .5 * Math.cos(i * 8.37)) ** 2;
    const yaw = angle + .65 * Math.sin(i * 3.1);
    const dx = Math.cos(yaw), dz = Math.sin(yaw);
    const corners = [[-.52, -.39], [-.35, .53], [.45, .58], [.61, -.18], [.15, -.55]].map(([u, v]) => [
      x + (u * dx - v * dz) * span, base + (u + .57) * rise + .065, z + (u * dz + v * dx) * span,
    ]);
    const bottom = corners.map(([px, py, pz]) => [px, py - .12 - span * .075, pz]);
    for (let j = 1; j < corners.length - 1; j++) triangle(corners[0], corners[j], corners[j + 1], crust);
    for (let j = 0; j < corners.length; j++) {
      const next = (j + 1) % corners.length;
      triangle(corners[j], bottom[j], corners[next], coldEdge);
      triangle(corners[next], bottom[j], bottom[next], coldEdge);
    }
  }
  buildWinterMesh(fragments, 'Tilted shoreline ice plates', ice, chips);
  addLakeJetty(frozenLake, levels.lakeLevel, height);
  addWinterFormations(district, streamGroup, { height, level: levels.creekLevel, lakeLevel: levels.lakeLevel, ice, snow, stone, mesh: buildWinterMesh });
  addLowerIcePass(world, district, { height, floorHeight, ice, snow, stone, mesh: buildWinterMesh });

  world.addEntity({ id: 'winter-landscape', role: 'decoration', object: district });
  onFixedEffects(world, ({ deltaSeconds }) => { time.value += deltaSeconds; });
  world.onReset(() => { time.value = 0; });
  world.onDispose(() => {
    const geometry = new Set(), materials = new Set();
    geometry.add(iceCollision.geometry);
    district.traverse(object => {
      if (object.geometry) geometry.add(object.geometry);
      if (object.material) materials.add(object.material);
    });
    for (const shape of geometry) shape.dispose();
    for (const material of materials) material.dispose();
  });
  return { root: district, lakeSurface, reflectionOrigin: [lake.x, levels.lakeLevel + .65, lake.z] };
}

function addLakeJetty(group, level, height) {
  const wood = new MeshStandardMaterial({ color: '#75604e', roughness: .9 });
  wood.userData.surface = 'wood';
  const shape = new BoxGeometry(1, 1, 1);
  const [x, z] = shorePoint(-.37, 1.075);
  const along = Math.atan2(lake.z - z, lake.x - x), u = Math.cos(along), v = Math.sin(along);
  const deck = new InstancedMesh(shape, wood, 38);
  deck.name = 'Old lakeside jetty';
  const transform = new Object3D();
  let cursor = 0;
  const set = (travel, across, y, length, thickness, width) => {
    transform.position.set(x + travel * u - across * v, y, z + travel * v + across * u);
    transform.scale.set(length, thickness, width);
    transform.rotation.y = -along;
    transform.updateMatrix();
    deck.setMatrixAt(cursor++, transform.matrix);
  };
  for (let i = 0; i < 30; i++) set(i * .58, 0, level + .82 + Math.max(0, 5 - i) * .235, .55, .16, 3.15 + .07 * Math.sin(i));
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    const t = 3 + i * 4.5, across = side * 1.39;
    const foot = Math.min(level - .25, height(x + t * u - across * v, z + t * v + across * u));
    const top = level + 1.92 - i * .08;
    set(t, across, (foot + top) / 2, .24, top - foot, .26);
  }
  deck.computeBoundingSphere();
  deck.castShadow = true;
  group.add(deck);
}
