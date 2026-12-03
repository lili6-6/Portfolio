import { onFixedEffects } from './fixed-effects.js';
import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry,
  DoubleSide, DynamicDrawUsage, ExtrudeGeometry, Float32BufferAttribute, Fog, Frustum, Group, IcosahedronGeometry, InstancedMesh, MathUtils, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, PointLight, SphereGeometry,
  PlaneGeometry, Quaternion, Shape, Sphere, TorusGeometry, Vector3, SRGBColorSpace,
} from 'three';
import { layout } from './layout.js';
import { dressDownhillRoute } from './route-dressing.js';
import { makeConiferPlanter } from './conifers.js';
import { makeBoulderPlacer } from './boulders.js';
import { makeCabinFinisher } from './cabin-finish.js';
import { dressWindwardSlope } from './windward-dressing.js';
import { backwallRelief, mountainExposure, northBackwallProfile } from './mountain-detail.js';
import { installCampEffects } from './camp-effects.js';
import { accessPaths, cabins } from './site-layout.js';
import { arrangeWoodland } from './woodland.js';
import { createFilmObstacles } from './obstacles.js';
import { installBranchSnow } from './branch-snow.js';
import { makeGondolaFleet } from './lift-models.js';

export function installFilmEnvironment(world, height, renderedHeight, bridgeApproachHeight) {
  const root = new Group();
  root.name = 'Midmountain film set';
  const material = (color, extra = {}) => new MeshStandardMaterial({ color, roughness: 0.88, ...extra });
  const palette = {
    timber: material('#72513d'), siding: material('#72513d'), beam: material('#382c26'), board: material('#9b7655'),
    snow: material('#edf3f5'), stone: material('#606b70'), metal: material('#3b4851', { metalness: 0.55 }),
    red: material('#a74736'), pine: material('#314b43', { side: DoubleSide }), bark: material('#594737'),
    branchSnow: material('#e5edf2', { side: DoubleSide }),
    glass: material('#bdd3da', { roughness: 0.25, metalness: 0.25 }),
    window: material('#f9c783', { emissive: '#e7a75a', emissiveIntensity: 0.6 }),
  };
  for (const name of ['timber', 'beam', 'board']) palette[name].userData.surface = 'wood';
  palette.bark.userData.surface = 'bark';
  palette.siding.userData.surface = 'siding';
  palette.snow.userData.surface = 'snow'; palette.stone.userData.surface = 'stone'; palette.metal.userData.surface = 'metal';
  palette.stone.userData.scanTint = '#dae9f9';
  palette.snow.userData.scanNormal = .44;
  const shutter = material('#456665');
  shutter.userData.surface = 'wood';
  const masonry = material('#7b7877');
  masonry.userData.surface = 'stone';
  const box = new BoxGeometry(1, 1, 1);
  const outline = new Shape();
  outline.moveTo(-.47, -.47); outline.lineTo(.47, -.47); outline.lineTo(.47, .47); outline.lineTo(-.47, .47); outline.closePath();
  const beveled = new ExtrudeGeometry(outline, { depth: .94, steps: 1, bevelSize: .03, bevelThickness: .03, bevelSegments: 1 });
  beveled.translate(0, 0, -.47);
  const cylinder = new CylinderGeometry(0.5, 0.5, 1, 8);
  const bolt = new CylinderGeometry(.5, .5, 1, 6);
  const sphere = new SphereGeometry(0.5, 7, 5);
  const oldTimber = material('#958169');
  oldTimber.userData.surface = 'siding';
  oldTimber.userData.scanTint = '#dbcfbf';
  const strap = material('#454b4d', { metalness: .56, roughness: .59 });
  strap.userData.surface = 'metal';
  const batches = new Map();
  const scratch = new Object3D();
  const obstacles = createFilmObstacles(world);
  const branchSnow = installBranchSnow(world, root, palette.snow, renderedHeight);
  const forest = [], forestAnchor = new Vector3(Infinity, 0, 0), forestEye = new Vector3();
  const forestFacing = new Quaternion(), eyeFacing = new Quaternion();
  const forestFrustum = new Frustum(), forestClip = new Matrix4(), crownBounds = new Sphere();
  const treeHeights = new WeakMap();
  const shadowRun = new Vector3(-layout.sunOffset[0] / layout.sunOffset[1], 0, -layout.sunOffset[2] / layout.sunOffset[1]);
  const shadowReach = shadowRun.length() * .5 + .23;
  let lensX, lensY;
  let treeSightline, shotFrusta, sightlineChanged = false;
  function forestIntersects(bounds) {
    return treeSightline
      ? !shotFrusta || shotFrusta.some(frustum => frustum.intersectsSphere(bounds))
      : forestFrustum.intersectsSphere(bounds);
  }
  const canopies = new Map(), shedAnchors = new Set();
  let snowCapsDirty = false;
  function batch(geometry, mat, matrix, detail, distance, anchor, loose = false) {
    const zone = Math.floor(matrix.elements[14] / 310);
    const column = geometry.getAttribute('position').count > 1600 ? Math.floor(matrix.elements[12] / 180) : 0;
    const space = distance ? 'trees-' + distance.join('-') : zone + ':' + column;
    const key = geometry.uuid + ':' + mat.uuid + ':' + (detail?.join('-') ?? 'all') + ':' + space;
    if (!batches.has(key)) batches.set(key, { geometry, mat, detail, distance, loose, matrices: [], anchors: [] });
    const entry = batches.get(key);
    entry.matrices.push(matrix);
    if (distance) entry.anchors.push(anchor);
  }
  function part(group, geometry, mat, position, scale, rotation = [0, 0, 0], detail, distance, loose) {
    scratch.position.set(...position);
    scratch.scale.set(...scale);
    scratch.rotation.set(...rotation);
    scratch.updateMatrix();
    const matrix = group.matrixWorld.clone().multiply(scratch.matrix);
    batch(geometry, mat, matrix, detail, distance, group.position, loose);
    return matrix;
  }
  function cube(group, mat, p, s, rotation, detail) { part(group, box, mat, p, s, rotation, detail); }
  const finishCabin = makeCabinFinisher(part, beveled, cylinder, palette);
  function collidableTrees(planter) {
    return (group, height, variant) => {
      const scaledHeight = height * 2;
      const canopy = planter(group, scaledHeight, variant);
      treeHeights.set(group.position, scaledHeight);
      const tree = obstacles.tree(group, scaledHeight);
      if (tree) canopies.set(tree, canopy);
    };
  }
  const plant = collidableTrees(makeConiferPlanter(part, cylinder, palette));
  const boulder = makeBoulderPlacer(part, palette, obstacles.rock);
  function base(x, z, yaw = 0) {
    const group = new Group();
    group.position.set(x, height(x, z), z);
    group.rotation.y = yaw;
    group.updateMatrixWorld(true);
    return group;
  }
  function obstacle(group, position, scale, geometry = box) {
    obstacles.solid('props', group, geometry, position, scale);
  }
  function poleBetween(group, a, b, width, mat = palette.metal, detail, geometry = cylinder) {
    const start = new Vector3(...a), end = new Vector3(...b);
    const node = new Object3D();
    node.position.copy(start).add(end).multiplyScalar(0.5);
    node.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), end.clone().sub(start).normalize());
    node.scale.set(width, start.distanceTo(end), width);
    node.updateMatrix();
    batch(geometry, mat, group.matrixWorld.clone().multiply(node.matrix), detail);
  }
  function roofGable(width, depth, rise) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute([
      -width / 2, 0, depth / 2, width / 2, 0, depth / 2, 0, rise, depth / 2,
      width / 2, 0, -depth / 2, -width / 2, 0, -depth / 2, 0, rise, -depth / 2,
    ], 3));
    geometry.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, .5, 1, 0, 0, 1, 0, .5, 1], 2));
    geometry.computeVertexNormals();
    return geometry;
  }
  function cabin(data) {
    const g = base(data.x, data.z, data.yaw);
    const { width: w, depth: d, height: h } = data;
    const front = d / 2;
    const porch = front + 1.55;
    const shell = [0, 1], colorOnly = [1, 1], structures = [1, 4];
    g.position.y = renderedHeight(data.x, data.z) ?? g.position.y;
    g.updateMatrixWorld(true);
    const sin = Math.sin(data.yaw), cos = Math.cos(data.yaw);
    function ground(x, z) {
      const px = data.x + x * cos + z * sin, pz = data.z - x * sin + z * cos;
      return (renderedHeight(px, pz) ?? height(px, pz)) - g.position.y;
    }
    function foundation(halfWidth, back, nose, top, mat, floor = top) {
      const side = Math.ceil(halfWidth * 2 / 1.4), end = Math.ceil((nose - back) / 1.4);
      const rim = [
        ...Array.from({ length: side }, (_, i) => [-halfWidth + i * 2 * halfWidth / side, back]),
        ...Array.from({ length: end }, (_, i) => [halfWidth, back + i * (nose - back) / end]),
        ...Array.from({ length: side }, (_, i) => [halfWidth - i * 2 * halfWidth / side, nose]),
        ...Array.from({ length: end }, (_, i) => [-halfWidth, nose - i * (nose - back) / end]),
      ];
      const positions = [], uvs = [];
      let bottom = Infinity, minimumBurial = Infinity;
      for (const [index, [x, z]] of rim.entries()) {
        const [nextX, nextZ] = rim[(index + 1) % rim.length];
        const terrain = ground(x, z);
        const a = Math.min(top - .34, terrain - .55);
        const b = Math.min(top - .34, ground(nextX, nextZ) - .55);
        minimumBurial = Math.min(minimumBurial, terrain - a);
        bottom = Math.min(bottom, a, b);
        positions.push(x, a, z, x, top, z, nextX, b, nextZ,
          nextX, b, nextZ, x, top, z, nextX, top, nextZ);
        const u = Math.abs(nextZ - z) > .001 ? z : x, v = Math.abs(nextZ - z) > .001 ? nextZ : nextX;
        uvs.push(u, a, u, top, v, b, v, b, u, top, v, top);
      }
      positions.push(-halfWidth, top, back, -halfWidth, top, nose, halfWidth, top, back,
        halfWidth, top, back, -halfWidth, top, nose, halfWidth, top, nose);
      uvs.push(-halfWidth, back, -halfWidth, nose, halfWidth, back, halfWidth, back, -halfWidth, nose, halfWidth, nose);
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
      geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
      geometry.computeVertexNormals();
      part(g, geometry, mat, [0, 0, 0], [1, 1, 1]);
      obstacle(g, [0, (bottom + floor) / 2, (back + nose) / 2], [halfWidth * 2, floor - bottom, nose - back]);
      return { bottom, top, minimumBurial };
    }
    const footing = foundation(w / 2 + .25, -front - .25, front + .03, .065, palette.stone);
    const terrace = foundation((w + 1.5) / 2 - .08, front + .03, front + 3.19, -.025, palette.stone, .38);
    root.userData.cabinFootings ??= {};
    root.userData.cabinFootings[data.id] = [{ ...footing, name: 'house' }, { ...terrace, name: 'porch' }];
    cube(g, palette.siding, [0, h / 2, -d / 2], [w, h, 0.3], undefined, shell);
    for (const side of [-1, 1]) {
      cube(g, palette.siding, [side * w / 2, h / 2, 0], [0.3, h, d], undefined, shell);
      const wing = (w - 2) / 2;
      cube(g, palette.siding, [side * (1 + wing / 2), h / 2, d / 2], [wing, h, 0.3], undefined, shell);
      obstacle(g, [side * w / 2, h / 2, 0], [0.32, h, d]);
      obstacle(g, [side * (1 + wing / 2), h / 2, d / 2], [wing, h, 0.32]);
      for (const z of [-d / 2, d / 2]) cube(g, palette.beam, [side * w / 2, h / 2, z], [0.35, h + 0.3, 0.35], undefined, colorOnly);
      for (const x of [side * w * 0.27]) {
        cube(g, palette.beam, [x, h * 0.56, d / 2 + 0.15], [2.45, 2.15, 0.18], undefined, colorOnly);
        cube(g, palette.window, [x, h * 0.56, d / 2 + 0.25], [2.05, 1.75, 0.08], undefined, colorOnly);
        cube(g, palette.beam, [x, h * 0.56, d / 2 + 0.32], [0.09, 1.8, 0.08], undefined, colorOnly);
        cube(g, palette.beam, [x, h * 0.56, d / 2 + 0.32], [2.1, 0.09, 0.08], undefined, colorOnly);
        cube(g, palette.snow, [x, h * 0.56 - 1, d / 2 + 0.4], [2.65, 0.2, 0.55], undefined, colorOnly);
        for (const s of [-1, 1]) {
          cube(g, shutter, [x + s * 1.52, h * .56, front + .25], [.49, 1.87, .14], [0, s * -.2, 0], colorOnly);
          for (const y of [-.57, .57]) cube(g, palette.beam, [x + s * 1.52, h * .56 + y, front + .34], [.52, .08, .07], undefined, colorOnly);
        }
      }
    }
    obstacle(g, [0, h / 2, -d / 2], [w, h, 0.32]);
    cube(g, palette.siding, [0, h - 0.45, d / 2], [2, 0.9, 0.3]);
    cube(g, palette.beam, [0, 1.5, d / 2 + 0.08], [1.8, 3, 0.12], undefined, shell);
    cube(g, palette.board, [0, -0.03, 0], [w - 0.5, 0.22, d - 0.5]);
    for (const x of [-1, 1]) cube(g, palette.beam, [x, 1.52, front + .17], [.21, 3.08, .25], undefined, colorOnly);
    cube(g, palette.beam, [0, 3.08, front + .17], [2.25, .25, .26], undefined, colorOnly);
    cube(g, palette.metal, [.61, 1.38, front + .2], [.16, .11, .17], undefined, colorOnly);
    const rise = w * (data.roofRise ?? .34), angle = Math.atan2(rise, w / 2);
    const roofRun = w / 2 + .6, roofDrop = roofRun * Math.tan(angle);
    const roofLength = Math.hypot(roofRun, roofDrop);
    part(g, roofGable(w, d, rise), palette.siding, [0, h, 0], [1, 1, 1]);
    for (const side of [-1, 1]) {
      const centerX = side * roofRun / 2, centerY = h + rise - roofDrop / 2;
      cube(g, palette.beam, [centerX, centerY, 0], [roofLength + .09, .27, d + 2], [0, 0, -side * angle]);
      cube(g, palette.snow, [centerX, centerY + .24, 0], [roofLength + .12, .32, d + 2.18], [0, 0, -side * angle], shell);
    }
    cube(g, palette.stone, [-w * 0.3, h + rise * 0.72, -d * 0.22], [1.1, 3, 1.1]);
    cube(g, palette.snow, [-w * 0.3, h + rise * 0.72 + 1.55, -d * 0.22], [1.4, 0.24, 1.4]);
    for (let i = 0; i < 7; i++) {
      const y = h + rise * .72 - 1.16 + i * .37;
      for (const side of [-1, 1]) cube(g, masonry, [-w * .3 + side * .285, y, -d * .22 + .555], [.51, .33, .065], undefined, [2, 4]);
    }
    cube(g, palette.board, [0, 0.16, d / 2 + 1.6], [w + 1.5, 0.35, 3.2]);
    for (let i = 0; i < Math.floor(w / .48); i++) {
      const x = -w / 2 + .24 + i * .48;
      cube(g, i % 4 === 0 ? palette.timber : palette.board, [x, .356, porch], [.46, .045, 2.99], undefined, colorOnly);
    }
    for (const side of [-1, 1]) {
      const offset = side * Math.min(2.9, w * .22);
      cube(g, palette.beam, [offset, 1.55, front + 2.35], [.19, 2.85, .19], undefined, [1, 2]);
      cube(g, palette.beam, [offset, 2.76, front + 1.74], [.15, 1.16, .16], [-.7, 0, 0], [1, 2]);
    }
    cube(g, palette.beam, [0, 3.02, front + 2.31], [Math.min(6.5, w * .58), .22, .22], undefined, [1, 2]);
    cube(g, palette.snow, [0, 3.16, front + 2.31], [Math.min(6.7, w * .6), .13, .42], undefined, colorOnly);
    for (const y of [3.45, 3.8]) cube(g, palette.metal, [1.45, y, front + .39], [.3, .08, .3], undefined, structures);
    cube(g, palette.window, [1.45, 3.62, front + .39], [.22, .29, .22], undefined, structures);
    const approachFloor = ground(0, front + 4.2);
    const riseToPorch = .38 - approachFloor;
    if (riseToPorch > .11) {
      const steps = MathUtils.clamp(Math.ceil(riseToPorch / .18) - 1, 1, 6);
      for (let i = 0; i < steps; i++) {
        const z = front + 3.2 + (i + .5) * .34;
        const top = .38 - (i + 1) * riseToPorch / (steps + 1);
        const bottom = Math.min(top - .18, ground(-1.5, z), ground(0, z), ground(1.5, z)) - .16;
        const position = [0, (top + bottom) * .5, z];
        const scale = [3.04, top - bottom, .36];
        cube(g, palette.stone, position, scale);
        obstacle(g, position, scale);
      }
    }
    for (const side of [-1, 1]) {
      cube(g, palette.beam, [side * (w / 2 + 0.3), 1.2, d / 2 + 1.5], [0.16, 2.4, 0.16], undefined, colorOnly);
      cube(g, palette.beam, [side * (w / 2 + 0.3), 1.65, d / 2 + 1.5], [0.16, 0.16, 2.7], undefined, colorOnly);
    }
    finishCabin(g, data);
    if (['main-lodge', 'lift-station', 'valley-lodge'].includes(data.id)) {
      const porchLight = new PointLight('#ffb478', 10.5, 11, 2);
      porchLight.name = `${data.id} porch practical`;
      porchLight.position.copy(g.localToWorld(new Vector3(0, 2.42, front + .91)));
      porchLight.userData.maximumLightingLod = 0;
      root.add(porchLight);
    }
    root.userData[data.id] = [data.x, g.position.y, data.z];
  }
  cabins.forEach(cabin);

  const flames = [], smoke = [], fireOrigins = [], fireLights = [];
  const hearthRocks = Array.from({ length: 4 }, (_, seed) => {
    const shape = new IcosahedronGeometry(.62, 2), vertices = shape.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
      const breakLine = y + x * (.3 - seed * .13) + z * .18;
      const edge = Math.min(0, .28 + .04 * seed - breakLine);
      const jagged = 1 + .10 * Math.sin(x * 14 + z * 11 + seed * 5) + .07 * Math.sin(y * 21 - z * 12);
      vertices.setXYZ(i, x * jagged, Math.max(-.43, (y + edge * .89) * jagged), z * jagged);
    }
    shape.computeVertexNormals();
    return shape;
  });
  const soot = material('#3d3734');
  soot.userData.surface = 'bark';
  const char = material('#5a4136');
  char.userData.surface = 'end-grain';
  const smokeCard = new PlaneGeometry(1, 1);
  const flameGeometries = [0.32, 0.4, 0.5].map((radius, index) => {
    const mesh = new SphereGeometry(1, 9, 6), vertices = mesh.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) {
      const y = vertices.getY(i), taper = .68 - y * .32;
      vertices.setXYZ(i, vertices.getX(i) * radius * taper + Math.max(0, y) ** 2 * .17, y * (.63 + index * .12), vertices.getZ(i) * radius * taper);
    }
    mesh.computeVertexNormals();
    return mesh;
  });
  const smokeTexture = (() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const context = canvas.getContext('2d');
    const gradient = context.createRadialGradient(48, 48, 5, 48, 48, 47);
    gradient.addColorStop(0, '#fff'); gradient.addColorStop(.46, '#ffffffa0'); gradient.addColorStop(1, '#ffffff00');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 96, 96);
    return new CanvasTexture(canvas);
  })();
  function campfire(data) {
    const g = base(data.x, data.z);
    fireOrigins.push(g.position.toArray());
    obstacle(g, [0, .19, 0], [3.32, .48, 3.32], cylinder);
    part(g, cylinder, palette.stone, [0, .06, 0], [3.4, .15, 3.4], undefined, [0, 3]);
    part(g, sphere, soot, [0, .025, 0], [3.04, .14, 2.87], [.032, .57, -.024], [4, 4]);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      part(g, sphere, palette.stone, [Math.cos(a) * 1.45, .3, Math.sin(a) * 1.45], [.75, .6, .65], undefined, [0, 3]);
      const jitter = Math.sin(i * 8.53 + data.x), radius = 1.32 + jitter * .17;
      const rock = hearthRocks[i % hearthRocks.length];
      part(g, rock, i % 4 === 0 ? masonry : palette.stone, [Math.cos(a) * radius, .21 + jitter * .10, Math.sin(a) * radius],
        [.60 + jitter * .16, .55 + jitter * .19, .74], [.53 * jitter, a, .22 * jitter], [4, 4]);
      part(g, rock, soot, [Math.cos(a + .2) * .77, .125, Math.sin(a) * .84], [.27, .28, .29], [a, 0, 0], [4, 4]);
      if (i % 3 === 1) part(g, rock, masonry, [Math.cos(a + .12) * 1.66, .08, Math.sin(a + .12) * 1.66],
        [.34, .21, .37], [.34, a + 1.1, .08], [4, 4]);
    }
    for (let i = 0; i < 5; i++) {
      part(g, cylinder, palette.beam, [0, .35 + i * .05, 0], [.35, 2.2, .35], [Math.PI / 2, i * 1.1, 0], [0, 3]);
      const angle = i * 1.23, length = 1.65 + .20 * Math.sin(i * 2.13);
      const x = Math.cos(angle) * .18, z = Math.sin(angle) * .18;
      const log = [Math.PI / 2 + Math.sin(i * 1.65) * .11, 0, angle];
      part(g, cylinder, soot, [x, .34 + i * .049, z], [.27 + .025 * i, length, .28 + .021 * i], log, [4, 4]);
      for (const side of [-1, 1]) part(g, cylinder, char, [x + side * Math.sin(angle) * length / 2, .34 + i * .049,
        z - side * Math.cos(angle) * length / 2], [.24 + .021 * i, .052, .25 + .021 * i], log, [4, 4]);
    }
    for (let i = 0; i < 7; i++) {
      const flame = new Mesh(flameGeometries[i % 3], new MeshBasicMaterial({ color: i % 2 ? '#ffd785' : '#ef7d29', transparent: true, opacity: 0.9, depthWrite: false }));
      flame.name = data.id + '-flame-' + i;
      flame.userData.modelDetail = [0, 1];
      flame.position.set(data.x + Math.cos(i * 2) * 0.35, g.position.y + 1, data.z + Math.sin(i * 2) * 0.35);
      root.add(flame); flames.push({ mesh: flame, base: flame.position.clone(), phase: i * 1.7 });
    }
    const light = new PointLight('#ffb162', 26, 18, 2);
    light.position.set(data.x, g.position.y + 1.5, data.z); root.add(light);
    fireLights.push(light);
    for (let i = 0; i < 6; i++) {
      const puff = new Mesh(smokeCard, new MeshBasicMaterial({ color: '#8998a3', map: smokeTexture, transparent: true, opacity: 0, depthWrite: false }));
      puff.userData.presentationVisibility = 'textured';
      root.add(puff); smoke.push({ mesh: puff, x: data.x, y: g.position.y + 2, z: data.z, phase: i / 6 });
    }
    for (let i = 0; i < 3; i++) {
      const a = Math.PI * 2 * i / 3;
      const bench = base(data.x + Math.cos(a) * 4.1, data.z + Math.sin(a) * 4.1, -a);
      obstacle(bench, [0, .59, 0], [.62, .24, 3.52]);
      obstacle(bench, [.33, 1.05, 0], [.13, .36, 3.30]);
      cube(bench, palette.board, [0, .6, 0], [.65, .22, 3.6], undefined, [0, 3]);
      for (const x of [-.23, 0, .23]) {
        part(bench, beveled, x === 0 ? palette.timber : oldTimber, [x, .604, .022 * x], [.217, .157, 3.54 + .28 * x],
          [0, x * .008, 0], [4, 4]);
        for (const z of [-1.23, 1.23]) part(bench, cylinder, palette.metal, [x, .69, z], [.051, .018, .058], undefined, [4, 4]);
      }
      for (const z of [-1.2, 1.2]) {
        cube(bench, palette.beam, [0, .25, z], [.45, .6, .35], undefined, [0, 3]);
        for (const x of [-.16, .16]) part(bench, beveled, palette.timber, [x, .27, z], [.15, .59, .22], [0, 0, x * .86], [4, 4]);
        part(bench, sphere, palette.snow, [-.09, .041, z - .05], [.47, .18, .43], [0, .18 * z, 0], [4, 4]);
        part(bench, sphere, palette.snow, [.17, .035, z + .05], [.39, .15, .34], [0, .4 * z, 0], [4, 4]);
        part(bench, beveled, palette.beam, [0, .42, z], [.53, .14, .21], undefined, [4, 4]);
        part(bench, beveled, palette.beam, [.333, .95, z], [.114, .91, .14], [0, 0, -.145], [4, 4]);
        part(bench, beveled, strap, [.28, .36, z * .84], [.051, .47, .078], [z * .31, 0, -.37], [4, 4]);
        for (const y of [.944, 1.17]) part(bench, bolt, strap, [.313 + (y - .94) * .13, y, z],
          [.056, .024, .056], [0, 0, Math.PI / 2], [4, 4]);
      }
      for (const [y, length] of [[.943, 3.31], [1.17, 3.42]]) part(bench, beveled, oldTimber, [.35 + (y - .94) * .13, y, .015],
        [.089, .166, length], [0, .013 * i, -.145], [4, 4]);
      for (const z of [-1.42, 1.32]) part(bench, sphere, palette.snow, [.395, 1.257, z],
        [.098, .058, .48 + .11 * i], [0, -.03 * i, 0], [4, 4]);
    }
  }
  layout.fires.forEach(campfire);
  const campEffects = installCampEffects(world, fireOrigins);

  function sign(data) {
    const g = base(data.x, data.z);
    obstacle(g, [0, 1.65, -.05], [.21, 3.3, .22]);
    cube(g, palette.beam, [0, 1.65, 0], [0.2, 3.3, 0.2], undefined, [0, 3]);
    part(g, beveled, oldTimber, [0, 1.695, -.114], [.245, 3.39, .23], [0, -.025, .013], [4, 4]);
    part(g, beveled, strap, [0, .43, -.118], [.26, .67, .246], [0, -.025, .013], [4, 4]);
    part(g, sphere, palette.snow, [-.028, 3.39, -.117], [.33, .106, .29], [0, .17, 0], [4, 4]);
    data.labels.forEach((label, i) => {
      const y = 3 - i * 0.55;
      obstacle(g, [0, y, 0], [3.06 - i * .12, .43, .15]);
      cube(g, palette.board, [0, y, 0], [3.1, 0.45, 0.15], undefined, [0, 3]);
      cube(g, palette.snow, [0, y + 0.25, 0], [3.2, 0.1, 0.3], undefined, [0, 3]);
      const tilt = (i - 1) * .02, width = 3.06 - .12 * i;
      part(g, beveled, oldTimber, [0, y, 0], [width, .415, .142], [0, 0, tilt], [4, 4]);
      part(g, beveled, strap, [.024, y, -.239], [.30, .127, .041], [0, 0, tilt], [4, 4]);
      for (const x of [-.34, .34]) for (const front of [-1, 1]) {
        part(g, bolt, strap, [x, y + .047 + x * tilt, front * .078], [.047, .035, .047],
          [Math.PI / 2, 0, 0], [4, 4]);
      }
      for (const [x, size] of [[-.92, 1.07], [.21, .89], [1.02, .52]]) {
        part(g, sphere, palette.snow, [x, y + .202 + x * tilt, -.008],
          [size, .089 + .014 * Math.cos(i + x), .209], [.12, 0, tilt], [4, 4]);
      }
      const canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 96;
      const ctx = canvas.getContext('2d');
      ctx.font = '500 46px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff6e4'; ctx.fillText(label, 320, 48);
      const texture = new CanvasTexture(canvas); texture.colorSpace = SRGBColorSpace;
      const low = new Mesh(new PlaneGeometry(3, .4), new MeshBasicMaterial({ map: texture, transparent: true, alphaTest: .09, depthWrite: false }));
      low.position.set(data.x, g.position.y + y, data.z + .08);
      low.userData.modelDetail = [3, 3]; low.userData.castPresentationShadow = false; root.add(low);
      const high = new Mesh(new PlaneGeometry(width * .9, .372), new MeshStandardMaterial({ map: texture, transparent: true, alphaTest: .09, depthWrite: false }));
      high.position.set(data.x, g.position.y + y, data.z + .074); high.rotation.z = tilt;
      high.userData.modelDetail = [4, 4]; high.userData.castPresentationShadow = false; root.add(high);
      world.onDispose(() => texture.dispose());
    });
  }
  layout.signs.forEach(sign);

  const woodland = arrangeWoodland({ height, renderedHeight, base, plant, boulder });
  root.userData.woodland = woodland;
  root.userData.accessPaths = accessPaths;
  // Railings mark lookout edges without filling the entire snowfield with props.
  function fence(x, z, length, yaw) {
    const g = base(x, z, yaw);
    for (let p = -length / 2; p <= length / 2; p += 3) cube(g, palette.beam, [p, 0.7, 0], [0.18, 1.4, 0.18]);
    for (const y of [0.5, 1.15]) cube(g, palette.board, [0, y, 0], [length, 0.12, 0.12]);
    obstacle(g, [0, .81, 0], [length, .77, .14]);
  }
  fence(-50, 50, 29, 0); fence(122, 213, 27, -0.55); fence(-73, -74, 20, 0.35);
  fence(-30, -11, 11, -.16); fence(-51, 8.5, 10, .9); fence(407, 1358, 11, 0.45);
  const equipmentRack = base(-19, -3.5, .35);
  obstacle(equipmentRack, [0, 1.9, 0], [6.4, .16, .25]);
  for (const x of [-3, 3]) obstacle(equipmentRack, [x, 1.3, 0], [.17, 2.60, .17]);
  for (const x of [-3, 3]) cube(equipmentRack, palette.beam, [x, 1.3, 0], [0.17, 2.6, 0.17]);
  cube(equipmentRack, palette.board, [0, 1.9, 0], [6.4, 0.16, 0.25]);
  for (let i = 0; i < 6; i++) cube(equipmentRack, i % 2 ? palette.red : palette.metal, [-2.4 + i * 0.9, 1.2, 0.2], [0.16, 2.5, 0.09], [0.13, 0, 0.06]);
  const routeDressing = dressDownhillRoute({ root, renderedHeight, bridgeApproachHeight, palette, base, cube, part, poleBetween, obstacle, cylinder, sphere, beveled, boulder });
  const rimePine = material('#566c65', { side: DoubleSide });
  const rimeSnow = material('#edf5fa', { side: DoubleSide });
  rimeSnow.userData.surface = 'snow';
  const plantRime = collidableTrees(makeConiferPlanter(part, cylinder, { ...palette, pine: rimePine, branchSnow: rimeSnow }, true));
  const windward = dressWindwardSlope({ root, renderedHeight, base, boulder, plant: plantRime, cube, part, cylinder, palette });

  const lift = layout.lift;
  const start = new Vector3(lift.start[0], height(...lift.start) + 13, lift.start[1]);
  const end = new Vector3(lift.end[0], height(...lift.end) + 16, lift.end[1]);
  const direction = end.clone().sub(start), right = new Vector3(direction.z, 0, -direction.x).normalize();
  const towerStations = [0, ...lift.towerZ.map(z => (z - start.z) / direction.z), 1];
  const supports = towerStations.map((station, i) => {
    const p = start.clone().lerp(end, station);
    p.y = height(p.x, p.z) + (i === 0 || i === towerStations.length - 1 ? lift.terminalClearance : 25);
    return p;
  });
  for (let span = 0; span < supports.length - 1; span++) {
    let clearance = Infinity;
    for (let i = 0; i <= 96; i++) {
      const t = i / 96, p = supports[span].clone().lerp(supports[span + 1], t);
      const cableHeight = p.y - 4 * Math.sin(Math.PI * t);
      for (const across of [-4.6, -3.2, -1.8, 1.8, 3.2, 4.6]) {
        const x = p.x + right.x * across, z = p.z + right.z * across;
        clearance = Math.min(clearance, cableHeight - (renderedHeight(x, z) ?? height(x, z)));
      }
    }
    if (clearance < 12) { supports[span].y += 12 - clearance; supports[span + 1].y += 12 - clearance; }
  }
  function cablePoint(t, side) {
    let span = 0;
    while (span < towerStations.length - 2 && t > towerStations[span + 1]) span++;
    const local = (t - towerStations[span]) / (towerStations[span + 1] - towerStations[span]);
    return supports[span].clone().lerp(supports[span + 1], local).addScaledVector(right, side * 3.2).add(new Vector3(0, -4 * Math.sin(Math.PI * local), 0));
  }
  const forward = new Vector3(direction.x, 0, direction.z).normalize();
  const travelLength = Math.hypot(direction.x, direction.z), turnLength = Math.PI * 3.2;
  function loopPoint(phase) {
    const distance = phase * (2 * travelLength + 2 * turnLength);
    if (distance < travelLength) return cablePoint(distance / travelLength, -1);
    if (distance < travelLength + turnLength) {
      const a = (distance - travelLength) / 3.2;
      return supports.at(-1).clone().addScaledVector(right, -3.2 * Math.cos(a)).addScaledVector(forward, 3.2 * Math.sin(a));
    }
    if (distance < 2 * travelLength + turnLength) return cablePoint(1 - (distance - travelLength - turnLength) / travelLength, 1);
    const a = (distance - 2 * travelLength - turnLength) / 3.2;
    return supports[0].clone().addScaledVector(right, 3.2 * Math.cos(a)).addScaledVector(forward, -3.2 * Math.sin(a));
  }
  root.userData.liftMinimumClearanceMeters = Math.min(...Array.from({ length: 500 }, (_, i) => {
    const p = loopPoint(i / 500);
    return p.y - 3.5 - (renderedHeight(p.x, p.z) ?? height(p.x, p.z));
  }));
  const identity = new Group(); identity.updateMatrixWorld();
  const terminals = [];
  const canopyClearance = 4.85;
  const liftYaw = Math.atan2(forward.x, forward.z);
  const guideRim = new TorusGeometry(3.07, .12, 7, 40);
  const liftWheel = new CylinderGeometry(.5, .5, 1, 16);
  const cable = new CylinderGeometry(.5, .5, 1, 6, 1, true);
  function terminalDeck(top, access, lower) {
    const deck = base(top.x, top.z, Math.atan2(forward.x, forward.z));
    deck.position.y = top.y - 3.64;
    deck.updateMatrixWorld(true);
    const z = lower ? 2 : -2;
    cube(deck, palette.board, [0, -.20, z], [12, .40, 13]);
    obstacle(deck, [0, -.20, z], [12, .40, 13]);
    for (let plank = 0; plank < 30; plank++) {
      cube(deck, plank % 4 ? palette.board : palette.timber, [0, .016, z - 6.29 + plank * .434], [11.88, .035, .419], undefined, [4, 4]);
    }
    // The terminal sheave sits on the turnaround radius above the boarding deck.
    part(deck, guideRim, palette.metal, [0, 3.64, 0], [1, 1, 1], [Math.PI / 2, 0, 0], [3, 4]);
    part(deck, liftWheel, strap, [0, 3.64, 0], [1.24, .36, 1.24], undefined, [3, 4]);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      cube(deck, palette.metal, [Math.sin(a) * 1.78, 3.67, Math.cos(a) * 1.78], [.22, .13, 2.65], [0, a, 0], [3, 4]);
      part(deck, bolt, strap, [Math.sin(a) * .48, 3.865, Math.cos(a) * .48], [.15, .055, .15], undefined, [4, 4]);
    }
    cube(deck, palette.metal, [0, 4.05, 0], [.95, .50, .84], undefined, [4, 4]);
    for (const side of [-1, 1]) {
      cube(deck, palette.red, [side * 4.66, .065, z], [.12, .115, 9.8], undefined, [3, 4]);
      cube(deck, strap, [side * 5.12, .76, z - 2.95], [.47, 1.38, .63], undefined, [4, 4]);
      cube(deck, palette.metal, [side * 5.04, 1.53, z - 2.95], [.58, .17, .68], [0, 0, side * .13], [4, 4]);
    }
    const pierGround = [];
    for (const x of [-5.05, 5.05]) for (const along of [z - 5, z, z + 5]) {
      const pier = deck.localToWorld(new Vector3(x, -.18, along));
      const ground = renderedHeight(pier.x, pier.z) ?? height(pier.x, pier.z);
      pierGround.push(ground);
      poleBetween(identity, [pier.x, ground - .16, pier.z], pier.toArray(), .56, palette.beam);
      poleBetween(identity, [pier.x + .72, ground - .16, pier.z], [pier.x, pier.y - .8, pier.z], .26, palette.timber, [3, 4]);
      cube(deck, palette.stone, [x, (ground - deck.position.y) + .18, along], [1.0, .52, 1.0]);
    }
    for (let row = 0; row < 3; row++) {
      const along = z - 5 + row * 5;
      const footing = Math.max(...[pierGround[row], pierGround[3 + row]]) - deck.position.y + .72;
      if (footing > -2) continue;
      for (const side of [-1, 1]) {
        poleBetween(deck, [side * 5.05, -.68, along], [-side * 5.05, footing, along], .29, palette.beam);
        part(deck, beveled, palette.metal, [side * 5.05, -.66, along], [.57, .28, .63], undefined, [3, 4]);
      }
    }
    const entrySide = lower ? 1 : -1;
    for (const x of [-5.87, 5.87]) {
      for (const along of [z - 6.1, z - 2.1, z + 2.1, z + 6.1]) cube(deck, palette.beam, [x, .52, along], [.15, 1.05, .15]);
      for (const y of [.36, .95]) {
        if (Math.sign(x) === entrySide) {
          for (const along of [z - 4.2, z + 4.2]) cube(deck, palette.board, [x, y, along], [.10, .13, 4.2]);
        } else cube(deck, palette.board, [x, y, z], [.10, .13, 12.6]);
      }
    }
    const roofRun = 6.64, roofRise = 1.34, roofPitch = Math.atan2(roofRise, roofRun);
    for (const side of [-1, 1]) {
      const x = side * 5.64;
      for (const along of [z - 4.36, z + 4.36]) {
        cube(deck, palette.stone, [x, .16, along], [.70, .32, .70]);
        cube(deck, palette.beam, [x, canopyClearance / 2 + .15, along], [.34, canopyClearance, .34]);
        obstacle(deck, [x, canopyClearance / 2, along], [.34, canopyClearance, .34]);
        poleBetween(deck, [x, 3.65, along], [x, canopyClearance - .09, along + (along < z ? 1.15 : -1.15)], .19, palette.beam, [2, 4]);
      }
      cube(deck, palette.beam, [x, canopyClearance, z], [.40, .34, 10.72]);
      const rafter = Math.hypot(roofRun, roofRise);
      const roofCenter = [side * roofRun / 2, canopyClearance + roofRise * .5 + .31, z];
      const pitch = [0, 0, -side * roofPitch];
      cube(deck, palette.metal, roofCenter, [rafter + .17, .23, 12.03], pitch);
      cube(deck, palette.snow, [roofCenter[0] - side * .28, roofCenter[1] + .20, z], [rafter - .53, .23, 11.51], pitch);
      for (const along of [z - 5.56, z - 2.9, z, z + 2.9, z + 5.56]) {
        poleBetween(deck, [x, canopyClearance + .17, along], [0, canopyClearance + roofRise + .18, along], .22, palette.beam, [2, 4]);
      }
      for (let row = 0; row < 15; row++) {
        const along = z - 5.6 + row * .8;
        part(deck, beveled, palette.metal, [side * 6.51, canopyClearance + .31, along], [.17, .18, .078], undefined, [3, 4]);
        const depth = .20 + .11 * Math.sin(row * 1.73 + side * 2);
        part(deck, sphere, palette.snow, [side * 6.33, canopyClearance + .44, along], [depth * 2.2, .19, .87], undefined, [3, 4]);
      }
    }
    for (const along of [z - 4.36, z + 4.36]) {
      cube(deck, palette.metal, [0, canopyClearance, along], [11.78, .21, .34]);
      part(deck, beveled, palette.beam, [0, canopyClearance + roofRise + .26, along], [.28, .44, .4], undefined, [3, 4]);
    }
    const high = deck.localToWorld(new Vector3(entrySide * 5.83, 0, z));
    const low = new Vector3(access[0], (renderedHeight(...access) ?? height(...access)) + .08, access[1]);
    const axis = high.clone().sub(low);
    const stairs = base(low.x, low.z, Math.atan2(axis.x, axis.z));
    stairs.position.y = low.y;
    stairs.updateMatrixWorld(true);
    const length = Math.hypot(axis.x, axis.z);
    const steps = Math.ceil(axis.y / .16), rise = axis.y / steps;
    const flights = Math.ceil(steps / 20), landingLength = 1.8;
    const tread = (length - (flights - 1) * landingLength) / steps;
    let along = 0, elevation = 0, groundGap = Infinity;
    function platform(start, width, y, landing) {
      const center = start + width / 2;
      cube(stairs, landing ? palette.timber : palette.board, [0, y - .14, center], [3.25, .28, width]);
      obstacle(stairs, [0, y - .14, center], [3.25, .28, width]);
      cube(stairs, palette.beam, [0, y - .017, start + .045], [3.08, .026, .068], undefined, [3, 4]);
      const point = stairs.localToWorld(new Vector3(0, y, center));
      groundGap = Math.min(groundGap, point.y - (renderedHeight(point.x, point.z) ?? height(point.x, point.z)));
    }
    function rails(start, end, bottom, top, count = 0) {
      const y = 1.03;
      for (const side of [-1, 1]) {
        const x = side * 1.54;
        poleBetween(stairs, [x, bottom + y, start], [x, top + y, end], .11, palette.beam);
        const posts = Math.ceil((end - start) / 2.65);
        for (let i = 0; i < posts; i++) {
          const t = i / posts, z = MathUtils.lerp(start, end, t);
          const stepY = count ? bottom + (Math.floor(t * count) + 1) * rise : top;
          cube(stairs, palette.beam, [x, stepY + .49, z], [.14, 1.03, .14]);
          if (i % 2 !== 0) continue;
          const leg = stairs.localToWorld(new Vector3(x, stepY - .24, z));
          const ground = renderedHeight(leg.x, leg.z) ?? height(leg.x, leg.z);
          if (leg.y > ground + .32) poleBetween(identity, [leg.x, ground - .16, leg.z], leg.toArray(), .34, palette.beam);
        }
      }
    }
    for (let flight = 0; flight < flights; flight++) {
      const count = Math.round(steps * (flight + 1) / flights) - Math.round(steps * flight / flights);
      const bottom = elevation, start = along;
      for (let step = 0; step < count; step++) {
        elevation += rise;
        platform(along, tread, elevation, false);
        along += tread;
      }
      rails(start, along, bottom, elevation, count);
      if (flight < flights - 1) {
        platform(along, landingLength, elevation, true);
        rails(along, along + landingLength, elevation, elevation);
        along += landingLength;
      }
    }
    for (const x of [-1.54, 1.54]) cube(stairs, palette.beam, [x, elevation + .49, length], [.14, 1.03, .14]);
    terminals.push({
      id: lower ? 'lower' : 'upper', deck: deck.position.toArray(), access, entry: high.toArray(),
      steps, rise, tread, landings: flights - 1, groundGap, canopyClearance,
    });
  }
  terminalDeck(supports[0], lift.upperAccess, false);
  terminalDeck(supports.at(-1), lift.lowerAccess, true);
  root.userData.terminals = terminals;
  for (let i = 0; i < supports.length; i++) {
    const top = supports[i];
    const ground = renderedHeight(top.x, top.z) ?? height(top.x, top.z);
    const tower = base(top.x, top.z, liftYaw);
    tower.position.y = top.y;
    tower.updateMatrixWorld(true);
    poleBetween(identity, [top.x, ground, top.z], top.toArray(), 0.8);
    obstacle(identity, [top.x, (ground + top.y) / 2, top.z], [.8, top.y - ground, .8], cylinder);
    obstacle(identity, [top.x, ground + .3, top.z], [2.6, .7, 2.6]);
    const left = top.clone().addScaledVector(right, -5), r = top.clone().addScaledVector(right, 5);
    poleBetween(identity, left.toArray(), r.toArray(), 0.45);
    for (const side of [-1, 1]) {
      part(tower, cylinder, palette.metal, [side * 3.2, -.405, 0], [.82, .19, .82], [0, 0, Math.PI / 2], [0, 1]);
      if (i === 0 || i === supports.length - 1) continue;
      const x = side * 3.2;
      cube(tower, palette.metal, [x, -.72, 0], [.36, .22, 2.45], undefined, [3, 4]);
      poleBetween(tower, [side * .38, -2.45, 0], [side * 2.97, -.28, 0], .22, palette.metal, [3, 4]);
      for (const z of [-.86, -.29, .29, .86]) {
        part(tower, liftWheel, strap, [x, -.283, z], [.57, .20, .57], [0, 0, Math.PI / 2], [3, 4]);
        for (const face of [-1, 1]) {
          part(tower, liftWheel, palette.metal, [x + face * .115, -.283, z], [.486, .042, .486], [0, 0, Math.PI / 2], [4, 4]);
          part(tower, bolt, strap, [x + face * .148, -.283, z], [.143, .048, .143], [0, 0, Math.PI / 2], [4, 4]);
        }
      }
    }
    if (i > 0 && i < supports.length - 1) {
      const length = top.y - ground;
      for (const x of [-.22, .22]) cube(tower, strap, [x, -length / 2 - .12, -.43], [.045, length - 1.1, .068], undefined, [4, 4]);
      for (let y = -.92; y > -length + .6; y -= .37) cube(tower, palette.metal, [0, y, -.477], [.47, .043, .043], undefined, [4, 4]);
    }
    cube(identity, palette.stone, [top.x, ground + 0.3, top.z], [2.6, 0.7, 2.6]);
  }
  for (const side of [-1, 1]) for (let i = 0; i < 180; i++) {
    poleBetween(identity, cablePoint(i / 180, side).toArray(), cablePoint((i + 1) / 180, side).toArray(), .045, palette.metal, undefined, cable);
  }
  for (const startDistance of [travelLength, 2 * travelLength + turnLength]) for (let i = 0; i < 20; i++) {
    const fullLength = 2 * travelLength + 2 * turnLength;
    poleBetween(identity, loopPoint((startDistance + i / 20 * turnLength) / fullLength).toArray(),
      loopPoint((startDistance + (i + 1) / 20 * turnLength) / fullLength % 1).toArray(), .045, palette.metal, undefined, cable);
  }
  const gondolaFleet = makeGondolaFleet(root, lift.cabins, palette, liftYaw);
  const gondolas = gondolaFleet.cars;
  gondolas.forEach((car, i) => car.position.copy(loopPoint(i / lift.cabins)));

  // The backdrop rises behind the plateau: the starting point now sits below a summit.
  const backdropSurface = new MeshStandardMaterial({ vertexColors: true, roughness: .96, side: DoubleSide });
  backdropSurface.userData.terrain = 'ridge';
  for (const [lod, columns, rows, range] of [[2, 100, 38, [0, 1]], [1, 146, 63, [3, 3]], [0, 231, 134, [4, 4]]]) {
    const geometry = new BufferGeometry(), positions = [], colors = [], indices = [];
    const snow = new Color('#ebf1f7'), rock = new Color('#514f57'), shade = new Color();
    function altitude(x, rise) {
      const base = layout.baseAltitude + rise * northBackwallProfile(x) + 44 * Math.sin(x / 275 + rise * 6.4) * rise;
      return base + (lod < 2 ? backwallRelief(x, rise, base - layout.baseAltitude, base) : 0);
    }
    for (let row = 0; row <= rows; row++) for (let col = 0; col <= columns; col++) {
      const rise = row / rows, x = -2400 + col * 4800 / columns, z = -190 - rise * 2014, y = altitude(x, rise);
      positions.push(x, y, z);
      const cross = (altitude(x + 6, rise) - altitude(x - 6, rise)) / 12;
      const down = (altitude(x, rise + .003) - altitude(x, rise - .003)) / 12.084;
      const exposure = lod < 2 ? mountainExposure(x, y, z, Math.hypot(cross, down) * 1.38) * MathUtils.smoothstep(rise, .12, .55)
        : MathUtils.smoothstep(Math.abs(Math.sin(x / 155 + rise * 14.82)), .62, .92) * rise * .54;
      shade.copy(snow).lerp(rock, exposure * .86);
      colors.push(shade.r, shade.g, shade.b);
      if (row < rows && col < columns) {
        const n = row * (columns + 1) + col;
        indices.push(n, n + 1, n + columns + 1, n + 1, n + columns + 2, n + columns + 1);
      }
    }
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const backdrop = new Mesh(geometry, backdropSurface);
    backdrop.name = `North backwall LOD${lod}`;
    backdrop.userData.modelDetail = range;
    backdrop.userData.castPresentationShadow = false;
    root.add(backdrop);
  }

  for (const { geometry, mat, detail, distance, loose, matrices, anchors } of batches.values()) {
    const mesh = new InstancedMesh(geometry, mat, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    if (detail) mesh.userData.modelDetail = detail;
    if (distance) {
      const [near, far] = distance;
      forest.push({ mesh, matrices, anchors, loose, near: near * near, far: far * far });
      if (loose) mesh.name = 'Loose branch snow caps';
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.userData.castPresentationShadow = far <= 86;
    } else mesh.computeBoundingSphere();
    mesh.receiveShadow = true; mesh.castShadow = false; root.add(mesh);
  }
  const beforeForestRender = world.scene.onBeforeRender;
  world.scene.onBeforeRender = function (renderer, scene, camera, ...args) {
    beforeForestRender.call(this, renderer, scene, camera, ...args);
    gondolaFleet.updateLod(camera);
    branchSnow.render();
    camera.getWorldPosition(forestEye);
    camera.getWorldQuaternion(eyeFacing);
    const [nextX, , , , , nextY] = camera.projectionMatrix.elements;
    const lensChanged = Math.abs(nextX - lensX) > .025 || Math.abs(nextY - lensY) > .025;
    const moved = sightlineChanged || !treeSightline && (forestAnchor.distanceToSquared(forestEye) >= 7 ** 2 ||
      !Number.isFinite(forestAnchor.x) || Math.abs(forestFacing.dot(eyeFacing)) < .998 || lensChanged);
    if (!moved && !snowCapsDirty) return;
    if (moved) {
      forestAnchor.copy(forestEye);
      forestFacing.copy(eyeFacing);
      lensX = nextX;
      lensY = nextY;
      // Leave room for the camera to move and pan between forest updates.
      forestClip.copy(camera.projectionMatrix);
      forestClip.elements[0] *= .87;
      forestClip.elements[5] *= .87;
      forestFrustum.setFromProjectionMatrix(forestClip.multiply(camera.matrixWorldInverse));
    }
    const viewpoints = treeSightline ?? [forestAnchor], distances = new Map();
    for (const { mesh, matrices, anchors, loose, near, far } of forest) {
      if (!mesh.visible || (!moved && !loose)) continue;
      let count = 0;
      for (let i = 0; i < anchors.length; i++) {
        const anchor = anchors[i];
        let tree = distances.get(anchor);
        if (!tree) {
          let distance = Infinity;
          for (const view of viewpoints) distance = Math.min(distance, anchor.distanceToSquared(view));
          const height = treeHeights.get(anchor);
          crownBounds.center.copy(anchor).y += height * .48;
          crownBounds.radius = height * .61 + 8;
          const visible = forestIntersects(crownBounds);
          let shadow = false;
          if (!visible && distance < 86 ** 2) {
            crownBounds.center.copy(anchor).addScaledVector(shadowRun, height * .5);
            crownBounds.radius = height * shadowReach + 8;
            shadow = forestIntersects(crownBounds);
          }
          tree = { distance, visible, shadow };
          distances.set(anchor, tree);
        }
        if (tree.distance >= near && tree.distance < far && (tree.visible || (tree.shadow && mesh.castShadow)) &&
          !(loose && shedAnchors.has(anchor))) mesh.setMatrixAt(count++, matrices[i]);
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
    snowCapsDirty = false;
    sightlineChanged = false;
  };
  world.addEntity({ id: 'midmountain-film-set', role: 'decoration', object: root });
  obstacles.commit();
  world.scene.fog = new Fog('#c1d1dc', 800, 6200);
  onFixedEffects(world, () => {
    const t = world.humanoid.simulation.time;
    windward.updateWind(t);
    for (const flame of flames) {
      if (!flame.mesh.visible) continue;
      flame.mesh.scale.set(0.9 + 0.12 * Math.sin(t * 11 + flame.phase), 0.9 + 0.26 * Math.sin(t * 8 + flame.phase), 0.9);
      flame.mesh.position.y = flame.base.y + 0.15 * Math.sin(t * 9 + flame.phase);
    }
    for (const puff of smoke) {
      const age = (t / 7 + puff.phase) % 1;
      puff.mesh.position.set(puff.x + age * 2.8, puff.y + age * 7, puff.z + age * 0.7);
      puff.mesh.quaternion.copy(world.camera.quaternion);
      puff.mesh.scale.setScalar(0.9 + age * 3.4); puff.mesh.material.opacity = 0.22 * (1 - age);
    }
    for (const [index, light] of fireLights.entries()) if (light.visible && light.userData.lightingLod === 0) {
      light.intensity = light.userData.profileIntensity * (1 + .075 * Math.sin(t * 9.9 + index) + .044 * Math.cos(t * 18.7 - index));
    }
    gondolas.forEach((car, i) => {
      const phase = (t / lift.periodSeconds + i / lift.cabins) % 1;
      car.position.copy(loopPoint(phase));
    });
  });
  root.userData.layoutVersion = layout.version;
  const stopSnowReset = world.onReset(() => { shedAnchors.clear(); snowCapsDirty = true; });
  world.onDispose(() => {
    stopSnowReset();
    gondolaFleet.dispose();
    for (const geometry of [guideRim, liftWheel, cable]) geometry.dispose();
    smokeTexture?.dispose(); windward.dispose();
  });
  root.userData.counts = { cabins: cabins.length, campfires: layout.fires.length, signs: layout.signs.length, trees: woodland.plants.length + windward.treeCount, gondolas: gondolas.length, liftTowers: supports.length, staticBatches: batches.size, routePropClusters: routeDressing.propClusters, onRoadProps: routeDressing.onRoadProps };
  return { layout, root, campEffects, obstacles,
    setLiftModelLod: gondolaFleet.setProfile,
    refreshForest() { sightlineChanged = true; },
    setTreeSightline(points, frusta) {
      if (treeSightline === points && shotFrusta === frusta) return;
      treeSightline = points;
      shotFrusta = frusta;
      sightlineChanged = true;
    },
    branchSnow: {
      shed(tree, outward, strength) {
        const canopy = canopies.get(tree);
        if (!canopy || shedAnchors.has(canopy.anchor)) return false;
        shedAnchors.add(canopy.anchor);
        snowCapsDirty = true;
        branchSnow.release(canopy, outward, strength);
        return true;
      },
      inspect: () => ({ ...branchSnow.inspect(), bareTrees: shedAnchors.size }),
    },
  };
}
