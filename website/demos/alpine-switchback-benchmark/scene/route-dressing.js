import { BufferGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, LatheGeometry, MeshStandardMaterial, TorusGeometry, Vector2, Vector3 } from 'three';
import { accessRoadWeight, roadProps, routeYaw, sampleRoute } from './downhill-route.js';
import { winterOpenGround } from './winter-terrain.js';
import { openFaceWeight } from './high-relief.js';
import { accessClearance, cabinsClear } from './site-layout.js';

// These sets share the environment's instance batches and terrain sampler.
export function dressDownhillRoute(c) {
  const { root, renderedHeight, bridgeApproachHeight, palette: p, base, cube, part, poleBetween, obstacle, cylinder, sphere, beveled, boulder } = c;
  const cloth = new MeshStandardMaterial({ color: '#b65f44', roughness: 0.96, side: DoubleSide });
  const teal = new MeshStandardMaterial({ color: '#426f72', roughness: 0.94, side: DoubleSide });
  const lamp = new MeshStandardMaterial({ color: '#f0cb8b', emissive: '#f3b867', emissiveIntensity: 0.8, roughness: 0.5 });
  cloth.userData.surface = teal.userData.surface = 'fabric';
  const low = [0, 3], close = [4, 4];
  const sawn = p.board.clone();
  sawn.userData.surface = 'siding';
  sawn.userData.scanTint = '#e7bd86';
  const iron = p.metal.clone();
  iron.color.set('#414a4a');
  const amber = lamp.clone();
  amber.color.set('#e5c398');
  amber.emissiveIntensity = .24;
  amber.userData.surface = 'glass';
  const turned = new CylinderGeometry(.5, .5, 1, 24);
  const hood = new CylinderGeometry(.26, .5, 1, 4, 1);
  const handle = new TorusGeometry(.145, .027, 6, 14);
  const barrelShell = new LatheGeometry([
    new Vector2(0, .04), new Vector2(.416, .04), new Vector2(.437, .14), new Vector2(.483, .40),
    new Vector2(.507, .68), new Vector2(.480, 1.01), new Vector2(.430, 1.29), new Vector2(.429, 1.34),
    new Vector2(.389, 1.34), new Vector2(.385, 1.28), new Vector2(0, 1.28),
  ], 32);
  let clusters = 0;
  const placements = [];
  function roadside(z, offset, yawOffset = 0) {
    const yaw = routeYaw(z), lane = sampleRoute(z);
    return base(lane.x + Math.cos(yaw) * offset, z - Math.sin(yaw) * offset, yaw + yawOffset);
  }
  function crate(g, x = 0, z = 0, size = 1.2, y = 0) {
    obstacle(g, [x, y + size / 2, z], [size, size, size]);
    cube(g, p.board, [x, y + size / 2, z], [size, size, size]);
    for (const side of [-1, 1]) {
      cube(g, p.beam, [x + side * size * 0.42, y + size / 2, z + size / 2 + 0.02], [0.09, size, 0.05]);
      cube(g, p.beam, [x, y + size * (side * 0.42 + 0.5), z + size / 2 + 0.03], [size, 0.09, 0.05]);
    }
    cube(g, p.timber, [x, y + size / 2, z + size / 2 + 0.05], [size * 1.2, 0.085, 0.06], [0, 0, 0.74]);
    cube(g, p.snow, [x, y + size + 0.035, z], [size + 0.08, 0.07, size + 0.08]);
  }
  function barrel(g, x, z) {
    obstacle(g, [x, .69, z], [.99, 1.38, .99], cylinder);
    part(g, cylinder, p.timber, [x, 0.68, z], [0.98, 1.36, 0.98], undefined, low);
    for (const y of [0.2, 0.68, 1.18]) part(g, cylinder, p.metal, [x, y, z], [1.03, 0.07, 1.03], undefined, low);
    part(g, cylinder, p.snow, [x, 1.38, z], [0.99, 0.09, 0.99], undefined, low);
    part(g, barrelShell, sawn, [x, 0, z], [1, 1, 1], undefined, close);
    for (const [y, diameter] of [[.17, .906], [.38, .977], [.98, .984], [1.21, .908]]) {
      part(g, turned, iron, [x, y, z], [diameter, .062, diameter], undefined, close);
      for (const angle of [0, 2.08, 4.19]) part(g, sphere, p.metal,
        [x + .5 * diameter * Math.cos(angle), y, z + .5 * diameter * Math.sin(angle)], [.043, .039, .043], undefined, close);
    }
    for (let i = -2; i <= 2; i++) {
      const cross = i * .143, length = 2 * Math.sqrt(.38 ** 2 - (Math.abs(cross) + .027) ** 2);
      part(g, beveled, sawn, [x, 1.284, z + cross], [length, .042, .138], undefined, close);
    }
    part(g, sphere, p.snow, [x + .15, 1.324, z - .13], [.51, .12, .53], [.08, 0, -.12], close);
  }
  function sled(g, loaded = true) {
    obstacle(g, [0, .38, 0], [1.28, .77, 2.55]);
    for (const side of [-1, 1]) {
      cube(g, p.metal, [side * 0.58, 0.14, 0], [0.12, 0.13, 2.65]);
      cube(g, p.metal, [side * 0.58, 0.27, 1.27], [0.12, 0.15, 0.6], [-0.55, 0, 0]);
      for (const z of [-0.8, 0.8]) cube(g, p.beam, [side * 0.58, 0.4, z], [0.1, 0.52, 0.1]);
    }
    for (let i = 0; i < 7; i++) cube(g, p.board, [0, 0.67, -1 + i * 0.32], [1.52, 0.13, 0.26]);
    if (loaded) { crate(g, -0.25, -0.4, 0.8, 0.72); barrel(g, 0.2, 0.6); }
  }
  function logPile(g, x = 0, z = 0) {
    obstacle(g, [x, .55, z], [1.64, 1.10, 2.31]);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) {
      part(g, cylinder, p.bark, [x + (i - (3 - row) / 2) * 0.47, 0.26 + row * 0.4, z], [0.43, 2.4, 0.43], [Math.PI / 2, 0, 0]);
    }
    cube(g, p.snow, [x, 1.24, z], [1.3, 0.15, 2.25]);
  }
  function lantern(g, x = 0, z = 0, tall = 3.6) {
    obstacle(g, [x, tall / 2, z], [.16, tall, .16]);
    cube(g, p.beam, [x, tall / 2, z], [.16, tall, .16], undefined, low);
    cube(g, p.beam, [x + .48, tall - .16, z], [1.1, .15, .16], undefined, low);
    cube(g, p.metal, [x + .82, tall - .53, z], [.52, .63, .50], undefined, low);
    cube(g, lamp, [x + .82, tall - .53, z + .26], [.35, .40, .035], undefined, low);
    cube(g, p.snow, [x + .82, tall - .15, z], [.7, .15, .7], undefined, low);
    const center = x + .82, glassY = tall - .56;
    part(g, beveled, sawn, [x, tall / 2, z], [.17, tall, .17], undefined, close);
    part(g, beveled, sawn, [x + .47, tall - .14, z], [1.13, .18, .18], undefined, close);
    part(g, beveled, sawn, [x + .24, tall - .39, z], [.65, .095, .127], [0, 0, .75], close);
    part(g, hood, iron, [center, glassY + .29, z], [.74, .17, .74], [0, Math.PI / 4, 0], close);
    part(g, beveled, amber, [center, glassY, z], [.35, .42, .35], undefined, close);
    part(g, beveled, iron, [center, glassY - .245, z], [.50, .095, .50], undefined, close);
    for (const a of [-1, 1]) for (const b of [-1, 1])
      part(g, beveled, iron, [center + a * .185, glassY, z + b * .185], [.042, .46, .042], undefined, close);
    part(g, sphere, p.snow, [center - .06, glassY + .38, z + .04], [.64, .14, .54], [0, 0, -.11], close);
  }
  function picnic(g) {
    obstacle(g, [0, .98, 0], [3.2, .27, 1.35]);
    cube(g, p.board, [0, 1.03, 0], [3.2, .17, 1.35], undefined, low);
    for (let i = 0; i < 6; i++) {
      const cross = (i - 2.5) * .221;
      part(g, beveled, sawn, [.018 * Math.sin(i * 3), 1.045, cross], [3.18 + .04 * Math.cos(i * 2), .14, .212], undefined, close);
      for (const x of [-1.24, 1.24]) part(g, sphere, iron, [x, 1.113, cross], [.042, .016, .042], undefined, close);
    }
    for (const side of [-1, 1]) {
      obstacle(g, [0, .55, side * 1.1], [3.4, .15, .4]);
      cube(g, p.board, [0, .55, side * 1.1], [3.4, .15, .4], undefined, low);
      for (const z of [1.001, 1.199]) part(g, beveled, sawn, [0, .553, z * side], [3.39, .133, .192], undefined, close);
      for (const x of [-1, 1]) {
        cube(g, p.beam, [x, .45, side * .55], [.14, 1, .14], [side * .28, 0, 0], low);
        part(g, beveled, sawn, [x, .45, side * .55], [.173, 1.02, .153], [side * .32, 0, 0], close);
        part(g, beveled, p.beam, [x, .437, 0], [.17, .151, 2.49], undefined, close);
      }
    }
    part(g, cylinder, p.red, [-.4, 1.24, 0], [.16, .24, .16], undefined, low);
    part(g, cylinder, p.metal, [.4, 1.31, 0], [.2, .4, .2], undefined, low);
    part(g, turned, p.red, [-.43, 1.184, .1], [.158, .136, .158], undefined, close);
    part(g, turned, iron, [-.43, 1.254, .1], [.153, .018, .153], undefined, close);
    part(g, handle, p.red, [-.52, 1.188, .1], [.26, .32, .34], undefined, close);
    part(g, turned, iron, [.40, 1.271, -.10], [.153, .31, .153], undefined, close);
    part(g, turned, p.metal, [.40, 1.446, -.10], [.166, .065, .166], undefined, close);
  }
  function stall(g, mat = cloth) {
    obstacle(g, [0, .75, .6], [4.6, 1.50, 1]);
    for (const x of [-2.2, 2.2]) for (const z of [-1.2, 1.2]) {
      obstacle(g, [x, 1.6, z], [.14, 3.2, .14]);
      cube(g, p.beam, [x, 1.6, z], [.14, 3.2, .14]);
    }
    cube(g, p.timber, [0, 0.75, 0.6], [4.6, 1.5, 1]);
    cube(g, p.board, [0, 1.58, 0.6], [4.9, 0.16, 1.35]);
    for (const side of [-1, 1]) {
      cube(g, mat, [0, 3.1, side * .7], [5.3, .09, 1.6], [side * .23, 0, 0], [0, 1]);
      for (let panel = 0; panel < 8; panel++) {
        const x = (panel - 3.5) * .656;
        part(g, beveled, mat, [x, 3.105 + .017 * Math.sin(panel * 2), side * .7], [.66, .073, 1.62], [side * .23, 0, 0], [3, 4]);
        if (panel % 2 === 0) part(g, beveled, p.snow, [x, 3.246, side * .53], [.62, .105, .73], [side * .23, 0, 0], [4, 4]);
        part(g, beveled, p.beam, [x - .33, 3.15, side * .7], [.032, .037, 1.64], [side * .23, 0, 0], [4, 4]);
      }
      for (const x of [-2.23, 2.23]) {
        poleBetween(g, [x, 2.34, side * 1.20], [x * .75, 2.995, side * 1.20], .091, p.timber, [3, 4]);
        part(g, beveled, p.metal, [x, 1.23, side * 1.26], [.23, .19, .12], undefined, [4, 4]);
      }
    }
    for (let i = 0; i < 5; i++) part(g, cylinder, i % 2 ? p.red : p.metal, [-1.6 + i * 0.8, 1.81, 0.55], [0.25, 0.3, 0.25]);
    crate(g, -3, -0.5, 1.05); crate(g, -2.9, -0.55, 0.75, 1.1); barrel(g, 3, 0.6); lantern(g, 2, -1.5, 3.8);
  }
  function tent(g, mat) {
    cube(g, p.board, [0, 0.12, 0], [4.6, 0.22, 5.2]);
    for (const side of [-1, 1]) {
      cube(g, mat, [side * 1.05, 1.42, 0], [3.5, .08, 4.8], [0, 0, -side * .92]);
      for (const z of [-2.38, -.82, .82, 2.38]) {
        part(g, beveled, p.timber, [side * 1.05, 1.47, z], [3.42, .035, .055], [0, 0, -side * .92], [3, 4]);
      }
      for (const z of [-1.66, 1.66]) {
        part(g, beveled, p.snow, [side * 1.93, .39, z], [.7, .12, 1.13], [0, 0, -side * .32], [4, 4]);
        poleBetween(g, [side * 2.95, .04, z], [side * 1.17, 1.41, z - .21], .029, p.bark, [4, 4]);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute([-2.1, 0, 0, 2.1, 0, 0, 0, 2.8, 0], 3)); geometry.computeVertexNormals();
    part(g, geometry, mat, [0, 0.14, -2.35], [1, 1, 1]);
    poleBetween(g, [-2.8, 0, 3.2], [0, 2.8, 2.3], 0.035, p.beam);
    poleBetween(g, [2.8, 0, 3.2], [0, 2.8, 2.3], 0.035, p.beam);
    barrel(g, 3, 0.7); crate(g, -3, 0, 0.9);
  }
  for (let z = 82, i = 0; z < 1760; z += 29, i++) {
    if (accessRoadWeight(z) < .7) continue;
    const road = sampleRoute(z), side = i % 2 ? -1 : 1;
    const g = roadside(z, side * (road.width / 2 + 1.3));
    part(g, sphere, p.snow, [0, 0.22, 0], [1.8, 0.7, 5.8]);
    cube(g, p.beam, [0, 0.8, 0], [0.12, 1.6, 0.12]);
    cube(g, i % 3 ? p.red : teal, [0, 1.5, 0], [0.4, 0.28, 0.09]);
    if (i % 3 === 0) lantern(roadside(z + 5, -side * (road.width / 2 + 2.4)));
    if (i % 2 === 0 && !(z > 377 && z < 423)) {
      const rail = roadside(z, side * (road.width / 2 + 2.8));
      obstacle(rail, [0, .9, 0], [.13, .72, 6.8]);
      for (const dz of [-3, 3]) cube(rail, p.beam, [0, 0.7, dz], [0.16, 1.4, 0.16]);
      for (const y of [0.6, 1.2]) cube(rail, p.board, [0, y, 0], [0.13, 0.12, 6.8]);
    }
  }
  for (const [z, offset, kind] of [[145, -16, 0], [187, 17, 1], [350, -17, 0], [1680, 18, 1]]) {
    stall(roadside(z, offset, Math.PI), kind ? teal : cloth); clusters++;
  }
  for (const [z, offset] of [[102, -16], [1694, -20]]) {
    picnic(roadside(z, offset, 0.3)); clusters++;
  }
  tent(roadside(1717, 27, .2), teal); clusters++;
  for (const [x, z, material] of [[-242, 516, teal], [354, 790, cloth], [359, 809, teal], [-495, 1285, cloth]]) {
    tent(base(x, z, .2), material); clusters++;
  }
  for (const z of [155, 335, 1660]) {
    logPile(roadside(z, -23)); sled(roadside(z + 9, 18, 0.25)); clusters += 2;
  }
  // Furniture on the shoulders belongs to the adjacent shelter or station.
  stall(base(337, 793, Math.PI), teal); stall(base(377, 1049, -1.55));
  for (const [x, z] of [[132, 193], [-232, 500], [338, 808], [373, 1071], [366, 1350]]) picnic(base(x, z, .3));
  for (const [x, z] of [[-321, 551], [375, 1055], [369, 1352]]) {
    logPile(base(x, z, -.45)); sled(base(x - 4, z + 3, .25));
  }
  clusters += 13;
  // Near the original camp, add working clutter rather than a clean equipment showroom.
  logPile(base(-23, 12, 0.4)); crate(base(-18, 13), 0, 0, 1.2); barrel(base(28, 32), 0, 0);
  sled(base(12, 48, 0.7)); picnic(base(32, 16, 0.3)); lantern(base(27, 22)); lantern(base(-17, 33));
  clusters += 7;
  // Working materials sit beside the buildings, outside the ski departure and the terminal apron.
  logPile(base(-25, -8, .25)); crate(base(-21, -2), 0, 0, .95); lantern(base(-23, 7, .42));
  sled(base(404, 1354, -.43)); crate(base(400, 1353), 0, 0, .88); lantern(base(413, 1339, .6));
  clusters += 6;

  for (const data of roadProps) {
    const g = roadside(data.z, data.offset, .2);
    if (data.kind === 'sled') sled(g);
    if (data.kind === 'crates') { crate(g); crate(g, 1.35, .1, .9); }
    if (data.kind === 'barrels') { barrel(g, 0, 0); barrel(g, 1.1, .25); }
    placements.push({ kind: data.kind, position: g.position.toArray(), offset: data.offset, routeWidth: sampleRoute(data.z).width }); clusters++;
  }
  // Keep the deck on the approach grade as the creek bed drops below it.
  const railPoints = new Map();
  for (let z = 384; z <= 416; z += 0.8) {
    const g = roadside(z, 0);
    const yaw = routeYaw(z);
    let deck = g.position.y;
    for (const across of [-6.1, -3, 0, 3, 6.1]) {
      const x = g.position.x + Math.cos(yaw) * across;
      const sampleZ = z - Math.sin(yaw) * across;
      deck = Math.max(deck, renderedHeight(x, sampleZ) ?? deck, bridgeApproachHeight(x, sampleZ));
    }
    g.position.y = deck + 0.12;
    g.updateMatrixWorld(true);
    const plank = Math.round((z - 384) / .8);
    cube(g, p.board, [0, 0.19, 0], [12.2, 0.28, 0.69], undefined, [0, 1]);
    const seam = Math.sin(plank * 7.13) * 1.22;
    for (const [left, right] of [[-6.1, seam], [seam, 6.1]]) {
      const width = right - left;
      const bend = .004 * Math.sin(z);
      part(g, beveled, plank % 6 === 0 ? p.timber : p.board, [(left + right) / 2, .192, bend],
        [width - .022, .28, .715 - .025 * Math.sin(plank * 2.7) ** 2], [0, .004 * Math.cos(plank * 3.1), 0], [2, 4]);
    }
    obstacle(g, [0, 0.11, 0], [12.2, 0.44, 0.72]);
    for (const side of [-1, 1]) cube(g, p.beam, [side * 4.8, -.18, 0], [.29, .48, 1.02]);
    for (const side of [-1, 1]) {
      cube(g, p.beam, [side * 5.9, 0.05, 0], [0.3, 0.45, 1.1]);
      if (plank % 5 === 0) {
        cube(g, p.beam, [side * 6, 1, 0], [0.2, 2, 0.2]);
        const foot = renderedHeight(g.position.x + Math.cos(yaw) * side * 4.9, z - Math.sin(yaw) * side * 4.9);
        const length = Math.max(.5, g.position.y - foot + .3);
        cube(g, p.beam, [side * 4.9, -length / 2, 0], [.37, length, .39]);
        part(g, beveled, p.metal, [side * 5.91, .48, 0], [.45, .27, .44], undefined, [2, 4]);
        part(g, beveled, p.board, [side * 5.94, .64, -.42], [.18, 1.26, .16], [side * .71, 0, 0], [2, 4]);
        part(g, beveled, p.snow, [side * 6, 2.045, 0], [.29, .092, .29], undefined, [2, 4]);
        for (const y of [.61, 1.55]) part(g, cylinder, p.metal, [side * 5.86, y, .098], [.105, .16, .106], [Math.PI / 2, 0, 0], [3, 4]);
        part(g, beveled, p.metal, [side * 5.99, .63, .129], [.25, .37, .066], undefined, [4, 4]);
        for (const z of [-.31, .31]) part(g, beveled, p.stone, [side * 4.9, -length + .12, z], [.68, .24, .45], undefined, [4, 4]);
      }
      const drift = .48 + .2 * Math.sin(z * .37 + side * 2);
      if (Math.sin(z * .37 + side) > -.65) part(g, beveled, p.snow, [side * 5.64, .35, -.025], [drift, .09, .58], undefined, [1, 4]);
      part(g, cylinder, p.metal, [side * 4.79, .338, .09 * Math.cos(plank)], [.095, .026, .095], undefined, [3, 4]);
      const rail = new Vector3(side * 6, 1.65, 0), previous = railPoints.get(side);
      if (previous) poleBetween(g, g.worldToLocal(previous.clone()).toArray(), rail.toArray(), .075, p.beam);
      railPoints.set(side, g.localToWorld(rail));
    }
  }
  clusters++;
  for (const z of [113, 151, 190, 355, 388, 415, 1665, 1707]) {
    const edge = sampleRoute(z).width / 2;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const g = roadside(z + i * 2.4, side * (edge + 1.5 + (i * 3 % 8)));
        const scale = .55 + (i * 7 % 11) * .21;
        const { x, z: rockZ } = g.position;
        if (winterOpenGround(x, rockZ) || (rockZ >= 470 && openFaceWeight(x, rockZ) > .47) ||
          accessClearance(x, rockZ) < scale * 1.2 ||
          !cabinsClear(x, rockZ, scale * 1.5)) continue;
        boulder(g, scale, z + i);
        if (i % 3 === 0) {
          for (let branch = -1; branch <= 1; branch++) poleBetween(g, [0, 0, 0], [branch * .25, .85 + branch * .14, .15], .028, p.bark);
        }
      }
    }
  }
  root.userData.roadPropAnchors = placements;
  root.userData.routeDressing = { propClusters: clusters, onRoadProps: placements.length, districts: ['雪脊街', '木栈桥', '林间补给点', '风口营地', '中段补给点', '谷底木屋'] };
  return root.userData.routeDressing;
}
