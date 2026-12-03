import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, Mesh,
  MeshStandardMaterial, Object3D, Vector3,
} from 'three';

function cabinSkin(rows, corners, closed = false, snow = false) {
  const positions = [], uv = [], indices = [];
  const outline = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  const stride = 4 * (corners + 1);
  for (const [row, [y, width, depth, radius]] of rows.entries()) {
    for (const [quarter, [x, z]] of outline.entries()) for (let i = 0; i <= corners; i++) {
      const a = (quarter + i / corners) * Math.PI / 2;
      const variation = snow ? .047 * Math.sin(a * 4 + .6) + .024 * Math.cos(a * 7 - .9) : 0;
      positions.push(x * (width / 2 - radius) + radius * Math.cos(a), y + variation, z * (depth / 2 - radius) + radius * Math.sin(a));
      uv.push((quarter * (corners + 1) + i) / stride, y - rows[0][0]);
    }
    if (row === 0) continue;
    for (let i = 0; i < stride; i++) {
      const a = (row - 1) * stride + i, b = (row - 1) * stride + (i + 1) % stride;
      indices.push(a, a + stride, b, b, a + stride, b + stride);
    }
  }
  if (closed) for (const row of [0, rows.length - 1]) {
    const center = positions.length / 3;
    positions.push(0, rows[row][0] + (snow && row > 0 ? .055 : 0), 0);
    uv.push(.5, .5);
    for (let i = 0; i < stride; i++) {
      const a = row * stride + i, b = row * stride + (i + 1) % stride;
      indices.push(center, row ? b : a, row ? a : b);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function mergeCabinParts(parts) {
  const position = [], normal = [], uv = [];
  for (const [geometry, matrix] of parts) {
    const transformed = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    transformed.applyMatrix4(matrix);
    for (const [target, name] of [[position, 'position'], [normal, 'normal'], [uv, 'uv']]) {
      for (const value of transformed.getAttribute(name).array) target.push(value);
    }
    transformed.dispose();
  }
  const merged = new BufferGeometry();
  merged.setAttribute('position', new Float32BufferAttribute(position, 3));
  merged.setAttribute('normal', new Float32BufferAttribute(normal, 3));
  merged.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  merged.computeBoundingSphere();
  return merged;
}

export function makeGondolaFleet(parent, count, palette, yaw) {
  const box = new BoxGeometry(1, 1, 1), tube = new CylinderGeometry(.5, .5, 1, 10);
  const scratch = new Object3D(), up = new Vector3(0, 1, 0), near = new Vector3();
  const painted = new MeshStandardMaterial({ color: '#b44836', roughness: .34, metalness: .24 });
  const rubber = new MeshStandardMaterial({ color: '#232932', roughness: .82 });
  const darkGlass = new MeshStandardMaterial({ color: '#436370', roughness: .21, metalness: .26 });
  const glazing = new MeshStandardMaterial({ color: '#6d99a7', roughness: .14, metalness: .13, transparent: true, opacity: .46, depthWrite: false });
  const seats = new MeshStandardMaterial({ color: '#445154', roughness: .85 });
  darkGlass.userData.surface = glazing.userData.surface = 'glass';
  seats.userData.surface = 'fabric';
  const generated = new Set();
  const sourceSkins = new Set();
  function level(lod) {
    const parts = new Map(), fine = lod === 0, detailed = lod < 2;
    const corners = [5, 2, 1][lod];
    function add(geometry, material) {
      if (!parts.has(material)) parts.set(material, []);
      scratch.updateMatrix();
      parts.get(material).push([geometry, scratch.matrix.clone()]);
    }
    function skin(material, rows, closed, snow) {
      const geometry = cabinSkin(rows, corners, closed, snow);
      sourceSkins.add(geometry);
      scratch.position.set(0, 0, 0);
      scratch.quaternion.identity();
      scratch.scale.set(1, 1, 1);
      add(geometry, material);
    }
    function block(material, position, scale, geometry = box, angles = [0, 0, 0]) {
      scratch.position.set(...position);
      scratch.rotation.set(...angles);
      scratch.scale.set(...scale);
      add(geometry, material);
    }
    function rod(material, a, b, width, geometry = tube) {
      const start = new Vector3(...a), end = new Vector3(...b), axis = end.clone().sub(start);
      scratch.position.copy(start).lerp(end, .5);
      scratch.quaternion.setFromUnitVectors(up, axis.clone().normalize());
      scratch.scale.set(width, axis.length(), width);
      add(geometry, material);
    }
    skin(painted, [[-3.48, 2.24, 1.72, .26], [-3.30, 2.53, 2.02, .36], [-2.74, 2.72, 2.14, .37], [-2.52, 2.72, 2.14, .37]], true);
    const panes = [[-2.52, 2.695, 2.115, .365], [-2.33, 2.675, 2.095, .36], [-1.265, 2.44, 1.95, .30]];
    skin(fine ? glazing : darkGlass, panes, false);
    skin(painted, [[-1.265, 2.44, 1.95, .30], [-1.18, 2.65, 2.13, .38], [-1.03, 2.63, 2.14, .39]], true);
    skin(palette.snow, [[-1.085, 2.65, 2.17, .4], [-.97, 2.63, 2.15, .43], [-.87, 2.28, 1.82, .46]], true, fine);
    rod(palette.metal, [0, -1.05, 0], [0, -.67, .21], .19, detailed ? tube : box);
    rod(palette.metal, [0, -.67, .21], [0, -.11, .20], .14, detailed ? tube : box);
    block(palette.metal, [0, -.046, 0], [.25, .14, .64]);
    if (detailed) {
      skin(rubber, [[-2.57, 2.728, 2.148, .38], [-2.49, 2.725, 2.14, .375]], false);
      skin(rubber, [[-1.31, 2.48, 1.985, .32], [-1.245, 2.5, 2.01, .33]], false);
      for (const side of [-1, 1]) {
        for (const z of fine ? [-.68, 0, .68] : [0]) {
          rod(rubber, [side * 1.348, -2.49, z], [side * 1.23, -1.26, z * .91], fine ? .057 : .10, box);
        }
        for (const x of fine ? [-.76, .76] : [0]) {
          rod(rubber, [x, -2.51, side * 1.061], [x * .92, -1.27, side * .982], fine ? .065 : .10, box);
        }
      }
    }
    if (fine) {
      block(rubber, [0, -3.27, 0], [2.25, .08, 1.65]);
      for (const side of [-1, 1]) {
        block(seats, [side * .89, -2.84, 0], [.36, .10, 1.25]);
        block(seats, [side * 1.039, -2.62, 0], [.125, .36, 1.25], box, [0, 0, side * -.12]);
        block(rubber, [side * 1.225, -2.97, 0], [.043, .47, .028]);
        block(palette.metal, [side * 1.376, -2.68, .127], [.044, .084, .275]);
        block(palette.metal, [side * .29, -.054, 0], [.18, .24, .18], tube, [0, 0, Math.PI / 2]);
        for (const z of [-.38, .38]) block(palette.metal, [side * 1.33, -3.01, z], [.041, .098, .098], tube, [0, 0, Math.PI / 2]);
      }
      block(palette.metal, [0, -1.09, .22], [.69, .18, .49]);
    }
    const detail = [[4, 4], [3, 4], [0, 4]][lod];
    return [...parts].map(([material, pieces]) => {
      const geometry = mergeCabinParts(pieces);
      generated.add(geometry);
      return { material, geometry, detail };
    });
  }
  const levels = [0, 1, 2].map(level);
  for (const geometry of [box, tube, ...sourceSkins]) geometry.dispose();

  const cars = Array.from({ length: count }, (_, i) => {
    const cabin = new Group();
    cabin.name = 'film-gondola-' + i;
    cabin.rotation.y = yaw;
    for (const [lod, pieces] of levels.entries()) {
      const model = new Group();
      model.name = `Gondola LOD${lod}`;
      model.visible = lod === 2;
      for (const { geometry, material, detail } of pieces) {
        const mesh = new Mesh(geometry, material);
        mesh.userData.modelDetail = detail;
        model.add(mesh);
      }
      cabin.add(model);
    }
    cabin.userData.lod = 2;
    parent.add(cabin);
    return cabin;
  });
  let qualityLod = 2;
  return {
    cars,
    setProfile(lod) { qualityLod = lod; },
    updateLod(camera) {
      camera.getWorldPosition(near);
      for (const cabin of cars) {
        const distance = near.distanceToSquared(cabin.position);
        const previous = cabin.userData.lod;
        const first = previous === 0 ? 76 : 67, second = previous < 2 ? 214 : 194;
        const lod = Math.max(qualityLod, distance < first ** 2 ? 0 : distance < second ** 2 ? 1 : 2);
        if (lod === previous) continue;
        cabin.children[previous].visible = false;
        cabin.children[lod].visible = true;
        cabin.userData.lod = lod;
      }
    },
    dispose() {
      for (const geometry of generated) geometry.dispose();
      for (const material of [painted, rubber, darkGlass, glazing, seats]) material.dispose();
    },
  };
}
