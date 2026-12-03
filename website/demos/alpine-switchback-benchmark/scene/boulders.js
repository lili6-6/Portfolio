import { BufferGeometry, Color, Float32BufferAttribute, IcosahedronGeometry, MathUtils, Vector3 } from 'three';
import { layout } from './layout.js';

function rockShape(seed, detail, stratified = false) {
  const shell = new IcosahedronGeometry(.61, detail);
  const vertices = shell.getAttribute('position');
  const rock = { positions: [], uv: [], normals: [], color: [] }, snow = { positions: [], uv: [], normals: [], color: [] };
  const joints = new Map(), faces = [];
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  function sculpt(index) {
    const x = vertices.getX(index), y = vertices.getY(index), z = vertices.getZ(index);
    const split = Math.sin(x * 8 + z * 4 + seed) * .085 + Math.sin(y * 13 - z * 7) * .048;
    const layering = detail > 2 ? Math.sin(y * 22 + x * 7 + seed) * .024 + Math.sin(y * 34 - z * 30) * .011 : 0;
    const bedding = y + x * .22 - z * .16 + Math.sin(x * 7 + z * 2 + seed) * .043;
    const seam = stratified ? (.68 + .32 * Math.sin(x * 7 + seed)) *
      (Math.exp(-(((bedding - .06) / .026) ** 2)) * .081 + Math.exp(-(((bedding + .139) / .021) ** 2)) * .063) : 0;
    const chipped = stratified ? Math.sin(x * 24 + z * 13 + y * 12 + seed) * Math.sin(z * 21 - y * 16) * .016 : 0;
    const radial = split + layering + chipped - seam;
    const position = [x * (1 + radial) + y * Math.sin(seed) * .3, Math.min(stratified ? .48 : .46, y * .84 + split + layering + chipped),
      z * (1 - split * .55 + layering + chipped - seam)];
    const [px, py, pz] = position;
    const snowline = .15 + px * .22 + Math.sin(px * 6 + pz * 5 + seed) * .065 + Math.sin(pz * 13 + seed) * .022 +
      (stratified ? Math.sin(px * 17 - pz * 15) * .026 + Math.cos(px * 32 + pz * 23 + seed) * .015 : 0);
    const source = [x, y, z].map(value => Math.round(value * 1e5)).join('/');
    if (stratified && !joints.has(source)) joints.set(source, new Vector3());
    return { position, normal: [x, Math.max(.1, y) * 1.5, z], coverage: py - snowline, source,
      pale: .83 + Math.sin(bedding * 33) * .101 + Math.sin(px * 15 + pz * 17) * .073 - seam * 2.4 };
  }
  function intersection(a, b) {
    const t = a.coverage / (a.coverage - b.coverage);
    const interpolate = (from, to) => from.map((value, i) => value + (to[i] - value) * t);
    const normal = interpolate(a.normal, b.normal);
    const rockNormal = stratified ? interpolate(a.rockNormal, b.rockNormal) : null;
    return { position: interpolate(a.position, b.position), normal, rockNormal, coverage: 0, pale: a.pale + (b.pale - a.pale) * t };
  }
  function clip(triangle, covered) {
    const polygon = [];
    for (let i = 0; i < 3; i++) {
      const a = triangle[i], b = triangle[(i + 1) % 3];
      const aInside = (a.coverage >= 0) === covered, bInside = (b.coverage >= 0) === covered;
      if (aInside) polygon.push(a);
      if (aInside !== bInside) polygon.push(intersection(a, b));
    }
    return polygon;
  }
  function write(surface, polygon, covered, normal) {
    for (let i = 1; i < polygon.length - 1; i++) {
      for (const vertex of [polygon[0], polygon[i], polygon[i + 1]]) {
        const [x, y, z] = vertex.position;
        const thickness = covered && stratified ? .056 * MathUtils.smoothstep(vertex.coverage, 0, .19) : 0;
        surface.positions.push(x, y + thickness, z);
        if (covered) {
          surface.uv.push(x * 1.35, -z * 1.35);
          const length = Math.hypot(...vertex.normal);
          surface.normals.push(...vertex.normal.map(value => value / length));
        } else {
          surface.uv.push(x * .72 + z * .68, y * .82 + z * .32);
          if (stratified) {
            const smoothed = c.fromArray(vertex.rockNormal).lerp(normal, .34).normalize();
            surface.normals.push(smoothed.x, smoothed.y, smoothed.z);
          }
        }
        if (stratified) {
          const shade = covered ? .89 + .11 * Math.sin(x * 15.1 - z * 18.2 + seed) ** 2 : vertex.pale;
          surface.color.push(shade, shade, shade);
        }
      }
    }
  }
  for (let i = 0; i < vertices.count; i += 3) {
    const triangle = [sculpt(i), sculpt(i + 1), sculpt(i + 2)];
    if (stratified) {
      a.fromArray(triangle[0].position);
      b.fromArray(triangle[1].position).sub(a);
      c.fromArray(triangle[2].position).sub(a);
      const face = b.clone().cross(c);
      for (const vertex of triangle) joints.get(vertex.source).add(face);
      faces.push({ triangle, normal: face.normalize() });
      continue;
    }
    // Split across the snowline itself. Classifying whole triangles makes zig-zag edges.
    write(rock, clip(triangle, false), false);
    write(snow, clip(triangle, true), true);
  }
  for (const joint of joints.values()) joint.normalize();
  for (const { triangle, normal } of faces) {
    for (const vertex of triangle) vertex.rockNormal = joints.get(vertex.source).toArray();
    write(rock, clip(triangle, false), false, normal);
    write(snow, clip(triangle, true), true, normal);
  }
  shell.dispose();
  return [rock, snow].map(surface => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(surface.positions, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(surface.uv, 2));
    if (stratified) geometry.setAttribute('color', new Float32BufferAttribute(surface.color, 3));
    if (surface.normals.length) geometry.setAttribute('normal', new Float32BufferAttribute(surface.normals, 3));
    else geometry.computeVertexNormals();
    return geometry;
  });
}

export function makeBoulderPlacer(part, palette, registerRock) {
  const seeds = [.1, 2.6, 4.8];
  const shapes = seeds.map(seed => rockShape(seed, 2));
  const outlines = seeds.map(seed => {
    const ground = new IcosahedronGeometry(.61, 0);
    const points = ground.getAttribute('position');
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
      const split = Math.sin(x * 8 + z * 4 + seed) * .085 + Math.sin(y * 13 - z * 7) * .048;
      points.setXYZ(i, x * (1 + split) + y * Math.sin(seed) * .3, Math.min(.46, y * .84 + split), z * (1 - split * .55));
    }
    return ground;
  });
  const exposed = seeds.map(seed => rockShape(seed, 8, true));
  const mass = new IcosahedronGeometry(.55, 0);
  const fragment = new IcosahedronGeometry(.54, 1);
  const cliff = palette.stone.clone(), crust = palette.snow.clone(), scree = palette.stone.clone();
  cliff.vertexColors = crust.vertexColors = true;
  cliff.userData.scanTint = '#c6d6e4';
  scree.userData.scanTint = '#9db6c3';
  scree.color.lerp(new Color('#535e6a'), .36);
  const subjects = layout.shots.map(shot => shot.target);
  return function place(group, size, variant) {
    const type = variant % shapes.length;
    const [rock, snow] = shapes[type];
    const sizeXYZ = [size * (1.1 + (variant % 7) * .1), size, size * (.87 + (variant % 3) * .17)];
    const position = [0, size * .16, 0], rotation = [-.15, variant * 2.59, .14 * Math.sin(variant)];
    registerRock(group, outlines[type], position, sizeXYZ, rotation);
    const near = subjects.some(([x, , z]) => Math.hypot(group.position.x - x, group.position.z - z) < 75);
    part(group, mass, palette.stone, position, sizeXYZ, rotation, [0, 0]);
    part(group, rock, palette.stone, position, sizeXYZ, rotation, near ? [1, 1] : [1, 4]);
    part(group, snow, palette.snow, position, sizeXYZ, rotation, near ? [1, 1] : [1, 4]);
    if (near) {
      const [strata, crustGeometry] = exposed[type];
      part(group, strata, cliff, position, sizeXYZ, rotation, [3, 4]);
      part(group, crustGeometry, crust, position, sizeXYZ, rotation, [3, 4]);
      for (let i = 0; i < 4; i++) {
        const phase = rotation[1] + i * 2.4, distance = size * (.53 + .23 * Math.sin(phase * 2.8) ** 2);
        const piece = size * (.092 + .12 * Math.sin(i * 8.3 + type) ** 2);
        part(group, fragment, scree, [Math.cos(phase) * distance, .045, Math.sin(phase) * distance],
          [piece * 1.43, piece * .75, piece], [.10 + .29 * Math.sin(phase), phase, -.48 * Math.cos(phase)], [3, 4]);
      }
    }
  };
}
