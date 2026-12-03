import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, MeshStandardMaterial, SRGBColorSpace } from 'three';
import { accessRoadWeight, routeYaw, sampleRoute } from './downhill-route.js';
import { layout } from './layout.js';

function addDrifts(world, height) {
  const positions = [], indices = [];
  const rings = 8, sectors = 32;
  let count = 0;

  function drift(x, z, across, along, rise, yaw) {
    const base = positions.length / 3;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const phase = count * 2.39;
    positions.push(x, height(x, z) + rise, z);
    for (let ring = 1; ring <= rings; ring++) {
      const r = ring / rings;
      for (let i = 0; i < sectors; i++) {
        const angle = i * 2 * Math.PI / sectors;
        const irregularity = 1 + .16 * Math.sin(angle * 3 + phase) + .09 * Math.cos(angle * 5 - phase);
        const dx = across * r * Math.cos(angle) * irregularity;
        const dz = along * r * Math.sin(angle) * irregularity;
        const px = x + cos * dx + sin * dz, pz = z - sin * dx + cos * dz;
        // Taper the drift below the rendered ground, so its edge follows the slope.
        const lip = 1 + r * .35 * Math.cos(angle + phase);
        const lift = rise * lip * (1 - r * r) ** 2 - .06 * r ** 3;
        positions.push(px, height(px, pz) + lift, pz);
        const outer = base + 1 + (ring - 1) * sectors;
        const next = (i + 1) % sectors;
        if (ring === 1) indices.push(base, outer + next, outer + i);
        else indices.push(outer + i - sectors, outer + next, outer + i, outer + i - sectors, outer + next - sectors, outer + next);
      }
    }
    count++;
  }

  for (const [start, length] of [[104, 96], [332, 45], [424, 45], [1625, 117]]) {
    for (let i = 0; i * 11 < length; i++) {
      const z = start + i * 11;
      if (accessRoadWeight(z) < .4) continue;
      const { x, width } = sampleRoute(z), yaw = routeYaw(z);
      const side = i % 2 ? -1 : 1;
      const offset = side * (width / 2 + 2 + 2.4 * (.5 + .5 * Math.sin(z * .62)));
      drift(x + Math.cos(yaw) * offset, z - Math.sin(yaw) * offset, 2.1 + .7 * Math.sin(z), 4.8 + 1.7 * Math.cos(z), .58 + .25 * Math.cos(z * .57), yaw + .25 * Math.sin(z));
    }
  }
  for (const { x, z, width, depth, yaw } of layout.cabins) {
    for (const side of [-1, 1]) {
      const offset = side * (width / 2 + 1);
      drift(x + Math.cos(yaw) * offset, z - Math.sin(yaw) * offset, 2.2, depth * .49, .62, yaw + side * .16);
    }
  }
  for (const { id, x, z } of layout.fires) {
    if (id === 'campfire') continue;
    drift(x + 8, z - 5, 2.1, 3.4, .39, -.55);
    drift(x + 11, z + 2.5, 2.4, 4.6, .47, -.42);
  }
  drift(27, 32, 3.2, 5.2, .51, -.65);
  drift(12, 41, 4.8, 2.3, .42, .72);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new MeshStandardMaterial({ color: '#f1f6f9' });
  material.userData.terrain = 'snow';
  const mesh = new Mesh(geometry, material);
  mesh.name = 'Wind-blown snow banks';
  mesh.userData.driftCount = count;
  mesh.castShadow = true;
  world.addEntity({ id: 'film-snow-drifts', role: 'decoration', object: mesh });
  world.onDispose(() => { geometry.dispose(); material.dispose(); });
}

function makeTrackMask(bootPrint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  if (bootPrint) {
    for (const [x, y, width, depth] of [[30, 21, 23, 19], [35, 49, 15, 12]]) {
      context.save();
      context.translate(x, y);
      context.scale(width, depth);
      const fade = context.createRadialGradient(0, 0, .19, 0, 0, 1);
      fade.addColorStop(0, '#fff');
      fade.addColorStop(.65, '#ffffffd0');
      fade.addColorStop(1, '#ffffff00');
      context.fillStyle = fade;
      context.fillRect(-1, -1, 2, 2);
      context.restore();
    }
  } else {
    const fade = context.createLinearGradient(0, 0, 64, 0);
    for (const [x, color] of [[0, '#ffffff00'], [.18, '#f9fdff70'], [.29, '#f6fcffbb'], [.4, '#8ba6bcaa'], [.55, '#70899db3'], [.73, '#95aabd87'], [.85, '#ffffff70'], [1, '#ffffff00']]) {
      fade.addColorStop(x, color);
    }
    context.fillStyle = fade;
    context.fillRect(0, 0, 64, 64);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function installSnowDetails(world, height) {
  addDrifts(world, height);
  const tracks = [], steps = [];
  const inBridge = z => z > 380 && z < 419;
  function corner(z, offset, lift = .065) {
    const yaw = routeYaw(z);
    const x = sampleRoute(z).x + Math.cos(yaw) * offset;
    const worldZ = z - Math.sin(yaw) * offset;
    const y = height(x, worldZ);
    return [x, y + lift, worldZ];
  }
  function stamp(target, a, b, c, d) {
    target.push(...a, ...c, ...b, ...b, ...c, ...d);
  }
  for (const [start, end, offset] of [[74, 232, 2.1], [332, 375, -3], [425, 468, 1.3], [1609, 1762, 1.8]]) {
    for (let z = start; z < end; z += 1) {
      if (inBridge(z) || accessRoadWeight(z) < .4 || (z - start) % 49 > 45) continue;
      const turn = z => offset + Math.sin(z * .073) * .86;
      for (const side of [-.7, .7]) {
        const a = turn(z) + side, b = turn(z + 1) + side;
        stamp(tracks, corner(z, a - .19), corner(z, a + .19), corner(z + 1, b - .19), corner(z + 1, b + .19));
      }
    }
    for (let i = 0; i < 80; i++) {
      const z = start + 8 + i * .77;
      if (z >= end || inBridge(z)) break;
      if (accessRoadWeight(z) < .4) continue;
      const x = -sampleRoute(z).width * .30 + Math.sin(i * .17) + (i % 2 ? .16 : -.16);
      stamp(steps, corner(z, x - .12), corner(z + .03, x + .12), corner(z + .31, x - .095), corner(z + .33, x + .105));
    }
  }
  for (const [id, points, color, opacity] of [['sled-ruts', tracks, '#ffffff', .64], ['boot-prints', steps, '#577891', .37]]) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    const uv = new Float32Array(points.length / 3 * 2);
    for (let i = 0; i < uv.length; i += 12) uv.set([0, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1], i);
    geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    const map = makeTrackMask(id === 'boot-prints');
    const material = new MeshBasicMaterial({
      color, map, transparent: true, opacity, side: DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
    });
    const mesh = new Mesh(geometry, material);
    mesh.name = id;
    mesh.userData.presentationVisibility = 'textured';
    world.addEntity({ id: 'film-' + id, role: 'decoration', object: mesh });
    world.onDispose(() => { geometry.dispose(); material.dispose(); map?.dispose(); });
  }
}
