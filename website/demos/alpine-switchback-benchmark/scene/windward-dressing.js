import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { slopeIceLine, hardWindIce } from './windward-ice.js';

export function dressWindwardSlope({ root, renderedHeight, base, boulder, plant, cube, part, cylinder, palette }) {
  const district = new Group();
  district.name = 'Windward ice slope';
  root.add(district);
  const ground = (x, z, yaw = 0) => {
    const group = base(x, z, yaw);
    group.position.y = renderedHeight(x, z);
    group.updateMatrixWorld(true);
    return group;
  };
  let rockCount = 0, treeCount = 0;
  for (const [start, span, count, shoulder] of [[63, 47, 8, 26], [127, 35, 6, 32], [172, 29, 6, 31]]) {
    for (let i = 0; i < count; i++) {
      const z = start + i * span / (count - 1);
      const x = slopeIceLine(z) + shoulder + Math.cos(i * 1.3 + start) * 4;
      const size = 6.3 + i % 3 * 1.6 + .8 * Math.sin(z);
      const rock = ground(x, z, -.45 + Math.sin(i * 5.12) * .2);
      rock.position.y -= size * .08;
      rock.scale.set(1.40 + i % 2 * .35, .91, 1.44);
      rock.updateMatrixWorld(true);
      boulder(rock, size, rockCount++);
    }
  }

  const groves = [[157, 47, 17, 22, 11], [215, 205, 16, 25, 12], [279, 160, 10, 22, 8]];
  for (const [cx, cz, width, length, count] of groves) {
    for (let i = 0; i < count; i++) {
      const angle = i * 2.39996 + cx;
      const radius = Math.sqrt((i + .2) / count);
      const x = cx + Math.cos(angle) * width * radius, z = cz + Math.sin(angle) * length * radius;
      if (hardWindIce(x, z)) continue;
      const tree = ground(x, z);
      tree.position.y -= .16;
      tree.updateMatrixWorld(true);
      plant(tree, 4.4 + 4.3 * (.5 + .5 * Math.sin(i * 7.13 + cx)), treeCount++);
    }
  }
  const slab = new IcosahedronGeometry(.58, 0);
  const oldIce = new MeshStandardMaterial({ color: '#92b4c5', roughness: .42 });
  oldIce.userData.surface = 'glass';
  const layeredIce = new MeshStandardMaterial({ color: '#a3c4d6', roughness: .36, vertexColors: true });
  layeredIce.userData.surface = 'glass';
  const fragments = [2, 8, 17].map(iceFragment);
  for (let i = 0; i < 37; i++) {
    const z = 58 + i * 3.82;
    const side = i % 5 > 0 ? 1 : -1;
    const x = slopeIceLine(z) + side * (12.3 + Math.sin(i * 8.73) * 3.8);
    const scale = .58 + (i % 7) * .17;
    const shard = ground(x, z, i * 2.4);
    const position = [0, .09, 0], dimensions = [1.38 * scale, .42 * scale, 1.93 * scale];
    const rotation = [.12, 0, Math.sin(i * 1.2) * .29];
    part(shard, slab, oldIce, position, dimensions, rotation, [1, 1]);
    part(shard, fragments[i % fragments.length], layeredIce, position, dimensions, rotation, [3, 4]);
  }

  const markers = [[131, 11], [144, 24], [157, 36], [172, 44]];
  for (const [i, [x, z]] of markers.entries()) {
    const marker = ground(x, z, -.53);
    part(marker, cylinder, palette.beam, [0, 1.03, 0], [.11, 2.35, .11], undefined, [1, 4]);
    part(marker, cylinder, palette.red, [0, 2.01, 0], [.14, .41, .14], undefined, [1, 4]);
    if (i === 3) for (let tick = 0; tick < 8; tick++) {
      cube(marker, tick % 2 ? palette.snow : palette.red, [0, .24 + tick * .192, .076], [.15, .052, .037], undefined, [2, 4]);
    }
  }
  for (let i = 0; i < 13; i++) {
    const fence = ground(145 + i * 1.55, 13 + i * .73, -.44);
    cube(fence, palette.board, [0, .67, 0], [.16, 1.54, .16], [0, 0, -.13], [1, 4]);
    for (const rail of [.60, 1.12]) {
      cube(fence, palette.timber, [0, rail, 0], [1.74, .14, .095], undefined, [1, 4]);
    }
  }

  const trackTexture = addOldTracks(district, renderedHeight);
  const wind = addSpindrift(district, renderedHeight);
  district.userData = { rockCount, treeCount, markerCount: markers.length };
  return { ...district.userData, updateWind: wind.update, dispose: () => { trackTexture.dispose(); wind.map.dispose(); } };
}

function iceFragment(seed) {
  const data = [], colors = [], faces = [], count = 12;
  const bands = [[.83, -.32, .52], [1, -.03, .69], [.98, .112, .91], [.89, .26, .96], [.62, .32, .85]];
  for (const [scale, y, shade] of bands) for (let i = 0; i < count; i++) {
    const angle = i * Math.PI * 2 / count + Math.sin(i * 3.48 + seed) * .157;
    const radius = scale * (.46 + .084 * Math.sin(i * 4.72 + seed));
    const value = shade * (.9 + .10 * Math.sin(i * 1.8 + seed) ** 2);
    data.push(Math.cos(angle) * radius + .09 * y, y + .054 * Math.sin(i * 2.8 + seed * .1), Math.sin(angle) * radius);
    colors.push(value * .9, value * .977, value);
  }
  for (let ring = 0; ring < bands.length - 1; ring++) for (let i = 0; i < count; i++) {
    const a = ring * count + i, b = ring * count + (i + 1) % count;
    faces.push(a, a + count, b, b, a + count, b + count);
  }
  const top = count * bands.length;
  data.push(.058, .308, -.063); colors.push(.78, .89, .98);
  for (let i = 0; i < count; i++) faces.push(top - count + i, top, top - count + (i + 1) % count);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(data, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

function paintTexture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function addOldTracks(district, height) {
  const texture = paintTexture(256, 64, ctx => {
    for (let tile = 0; tile < 4; tile++) {
      ctx.save(); ctx.translate(32 + tile * 64, 0); ctx.globalAlpha = (tile + 1) * .12;
      ctx.fillStyle = '#53677c';
      for (const [x, y, rx, ry] of [[0, 21, 19, 12], [-3, 45, 13, 10]]) {
        ctx.beginPath(); ctx.ellipse(x, y, rx, ry, -.14, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  });
  const points = [], uv = [];
  for (let i = 0; i < 75; i++) {
    const t = i / 74, z = 6.5 + t * 40;
    const x = 119 + t * 65.7 + Math.sin(t * Math.PI) * 3 + (i % 2 ? .17 : -.17);
    const opacity = (.62 + .38 * Math.sin(i * 6.23 + 1) ** 2) * (1 - Math.max(0, (t - .71) / .32));
    const tile = Math.min(3, Math.floor(opacity * 4));
    const corners = [-1, 1].flatMap(across => [-1, 1].map(along => {
      const sx = x - across * .109 * .54 + along * .225 * .84;
      const sz = z + across * .109 * .84 + along * .225 * .54;
      return [sx, height(sx, sz) + .028, sz, (tile + (across === 1 ? .985 : .015)) / 4, (along + 1) / 2];
    }));
    for (const index of [0, 1, 2, 2, 1, 3]) {
      points.push(...corners[index].slice(0, 3));
      uv.push(...corners[index].slice(3));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: DoubleSide }));
  mesh.name = 'Faded approach bootprints';
  mesh.userData.modelDetail = [2, 4];
  mesh.userData.receivePresentationShadow = false;
  district.add(mesh);
  return texture;
}

function addSpindrift(district, height) {
  const card = new PlaneGeometry(1, 1);
  const map = paintTexture(128, 48, ctx => {
    ctx.translate(64, 24); ctx.scale(1, .35);
    const blur = ctx.createRadialGradient(0, 0, 0, 0, 0, 62);
    blur.addColorStop(0, 'rgba(240,248,255,.84)');
    blur.addColorStop(.37, 'rgba(240,248,255,.35)');
    blur.addColorStop(1, 'rgba(240,248,255,0)');
    ctx.fillStyle = blur; ctx.fillRect(-64, -67, 128, 134);
  });
  const wind = new Group();
  wind.name = 'Windward drifting powder';
  district.add(wind);
  const sheets = Array.from({ length: 18 }, (_, i) => {
    const material = new MeshBasicMaterial({ map, transparent: true, opacity: .18, depthWrite: false, side: DoubleSide });
    const mesh = new Mesh(card, material);
    mesh.rotation.set(-Math.PI / 2, 0, .25);
    mesh.userData.modelDetail = [3, 4];
    mesh.userData.receivePresentationShadow = false;
    wind.add(mesh);
    return { mesh, z: 66 + i * 7.42, phase: (i * .618) % 1 };
  });
  return {
    map,
    update(time) {
      if (!sheets[0].mesh.visible) return;
      for (const { mesh, z, phase } of sheets) {
        const t = (time * .153 + phase) % 1;
        const x = slopeIceLine(z) - 16 + t * 31.68;
        const depth = z + t * 9.24;
        mesh.position.set(x, height(x, depth) + .33 + t * .51, depth);
        mesh.scale.set(9 + t * 14, 1.35 + t * 1.20, 1);
        mesh.material.opacity = Math.sin(t * Math.PI) ** 2 * .24;
      }
    },
  };
}
