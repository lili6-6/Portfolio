import { BufferGeometry, CylinderGeometry, Euler, Float32BufferAttribute, IcosahedronGeometry, MathUtils, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three';

const detailed = [3, 4], fine = [3, 4], lod1 = [3, 3], lod0 = [4, 4];

export function makeCabinFinisher(part, bevel, cylinder, palette) {
  const finish = (color, surface, extra = {}) => {
    const mat = new MeshStandardMaterial({ color, roughness: .78, ...extra });
    mat.userData.surface = surface;
    return mat;
  };
  const stain = ['#dcc8af', '#ead6b9', '#c8b49e', '#dabfa1'].map(color => {
    const mat = finish(color, 'siding');
    mat.userData.scanTint = color;
    return mat;
  });
  const endGrain = finish('#9b7048', 'end-grain');
  const board = finish('#9d7757', 'wood');
  const painted = finish('#526a63', 'painted-wood');
  const iron = finish('#657079', 'metal', { metalness: .55, roughness: .46 });
  const recess = finish('#39322b', 'wood');
  const glazing = finish('#a9bfc9', 'glass', { roughness: .19, metalness: .10, transparent: true, opacity: .36, depthWrite: false });
  const curtain = finish('#ac814e', 'fabric', { roughness: .97, emissive: '#c88b45', emissiveIntensity: .28 });
  const ice = finish('#c1e1ed', 'ice', { roughness: .24 });
  ice.userData.winterSurface = 'shelf';
  const lamp = finish('#e8b177', 'generic', { emissive: '#ff9c48', emissiveIntensity: 1.3, roughness: .24 });
  const fieldstone = ['#929197', '#7c7a79', '#a49c90'].map(color => finish(color, 'stone'));
  const chippedStone = new IcosahedronGeometry(.64, 1);
  const iceSpike = new CylinderGeometry(.49, .036, 1, 7, 3);
  const folded = new PlaneGeometry(1, 1, 16, 4);
  const folds = folded.getAttribute('position');
  for (let i = 0; i < folds.count; i++) {
    const x = folds.getX(i), y = folds.getY(i);
    folds.setXYZ(i, x * (1 + (.5 - y) * .065), y - .033 * Math.sin(x * 12),
      .10 * Math.sin(x * 39.5 + y * .38) + .036 * Math.sin(x * 82));
  }
  folded.computeVertexNormals();
  const heading = new Vector3(0, 1, 0);

  return function finishCabin(g, { width: w, depth: d, height: h, x: phase, roofRise = .34 }) {
    const front = d / 2, rise = w * roofRise;
    const place = (material, position, dimensions, rotation, detail = detailed) => part(g, bevel, material, position, dimensions, rotation, detail);
    const round = (material, position, dimensions, rotation, detail = fine) => part(g, cylinder, material, position, dimensions, rotation, detail);
    const windows = [
      { point: -.27 * w, center: .56 * h, width: 2.21, span: 1.89 },
      { point: .27 * w, center: .56 * h, width: 2.21, span: 1.89 },
    ];
    const sideWindows = [{ point: .05 * d, center: .57 * h, width: 1.56, span: 1.52 }];
    const sides = [
      { length: w, offset: front, yaw: 0, holes: [...windows, { point: 0, center: 1.48, width: 1.96, span: 3.03 }], windows },
      { length: d, offset: w / 2, yaw: Math.PI / 2, holes: sideWindows, windows: sideWindows },
      { length: w, offset: front, yaw: Math.PI, holes: [], windows: [] },
      { length: d, offset: w / 2, yaw: -Math.PI / 2, holes: sideWindows, windows: sideWindows },
    ];
    const levels = Math.ceil((h - .32) / .34), course = (h - .32) / levels;
    for (const wall of sides) {
      const cos = Math.cos(wall.yaw), sin = Math.sin(wall.yaw);
      const orientation = [0, wall.yaw, 0];
      const local = (t, y, n) => [t * cos + (wall.offset + n) * sin, y, -t * sin + (wall.offset + n) * cos];
      const piece = (mat, t, y, n, width, height, depth, detail = detailed) =>
        place(mat, local(t, y, n), [width, height, depth], orientation, detail);
      piece(recess, 0, h / 2, -.34, wall.length - .045, h, .16);
      for (let row = 0; row < levels; row++) {
        const y = .32 + row * course, intervals = [];
        const openings = wall.holes.filter(hole => y + course > hole.center - hole.span / 2 && y < hole.center + hole.span / 2)
          .map(hole => [hole.point - hole.width / 2, hole.point + hole.width / 2]).sort((a, b) => a[0] - b[0]);
        let edge = -wall.length / 2;
        for (const [from, to] of [...openings, [wall.length / 2, wall.length / 2]]) {
          if (from - edge > .04) intervals.push([edge, from]);
          edge = Math.max(edge, to);
        }
        for (const [from, to] of intervals) {
          let start = from, segment = 0;
          while (start < to - .04) {
            const remaining = to - start;
            const planned = 2.85 + 1.65 * (.5 + .5 * Math.sin(row * 1.65 + segment++ * 3.1 + phase));
            const end = remaining < planned + .55 ? to : start + planned;
            const material = stain[(row * 5 + segment * 3 + Math.round(wall.yaw + 8)) % stain.length];
            const offset = .084 + .014 * Math.sin(row * 12.2 + segment * 2.97);
            piece(material, (start + end) / 2, y + course / 2, offset, end - start - .019, course - .016, .192);
            start = end;
          }
        }
      }
      if (Math.abs(cos) > .9) {
        const count = Math.ceil(rise / .32);
        for (let row = 0; row < count; row++) {
          const courseY = row * rise / count;
          const span = w * (1 - (row + .67) / count);
          const seam = Math.sin(row * 3.9 + phase) * span * .14;
          for (const [left, right] of [[-span / 2, seam], [seam, span / 2]]) {
            piece(stain[(row + 1) % stain.length], (left + right) / 2, h + courseY + rise / count / 2, .072,
              right - left - .008, rise / count - .009, .187);
          }
        }
      }
      // A split-stone plinth and stacked projecting end grain make the joinery visible in profile.
      for (let i = 0; i < Math.floor(wall.length / .57); i++) {
        const t = -wall.length / 2 + .31 + i * .59;
        const wobble = Math.sin(i * 8.38 + phase);
        piece(palette.stone, t, .15 + wobble * .027, .214, .54 + wobble * .04, .33, .23, lod1);
        const layer = .14 + wobble * .045;
        part(g, chippedStone, fieldstone[i % fieldstone.length], local(t, layer, .16),
          [.53 + wobble * .08, .32 + wobble * .045, .36], [wobble * .23, wall.yaw + wobble * .26, wobble * .17], lod0);
        if (i % 3 !== 0) part(g, bevel, palette.snow, local(t - .07, layer + .179, .225),
          [.41 + wobble * .1, .074, .34], [0, wall.yaw + wobble * .1, wobble * .14], lod0);
      }
      for (let row = 1; row < levels; row += 2) for (const end of [-1, 1]) {
        piece(endGrain, end * (wall.length / 2 - .22), .32 + row * course, .204, .52, course * .81, .27);
      }
      for (const window of wall.windows) {
        const { point: x, center: y, width, span } = window;
        piece(recess, x, y, -.19, width + .19, span + .45, .13);
        for (const sign of [-1, 1]) {
          part(g, folded, curtain, local(x + sign * width * .315, y + .043, -.052),
            [width * .34, span * .88, .35], orientation, fine);
          piece(glazing, x + sign * width * .25, y, .045, width * .454, span - .12, .032);
          piece(painted, x + sign * width / 2, y, .205, .139, span + .25, .34);
          piece(painted, x, y + sign * span / 2, .205, width + .16, .137, .34);
          piece(iron, x + sign * (width * .67), y -.37, .285, .16, .089, .054, fine);
          const shutterX = x + sign * (width / 2 + .39);
          piece(recess, shutterX, y, .158, .59, span + .13, .086, fine);
          for (let slat = 0; slat < 6; slat++) {
            piece(painted, shutterX + (slat - 2.5) * .086, y, .218, .078, span + .15, .082, fine);
          }
          for (const ym of [-.34, .34]) {
            piece(painted, shutterX, y + span * ym, .285, .62, .095, .064, fine);
            piece(iron, shutterX - sign * .20, y + span * ym, .319, .21, .055, .022, fine);
          }
        }
        piece(painted, x, y, .165, .069, span, .14);
        piece(painted, x, y, .165, width, .074, .14);
        piece(board, x, y - span / 2 - .1, .283, width + .37, .117, .59);
        piece(palette.snow, x, y - span / 2 - .034, .321, width + .31, .087, .37);
        for (const side of [-1, 1]) {
          piece(recess, x + side * width * .485, y, .121, .053, span - .08, .059, lod0);
          piece(board, x + side * width * .28, y - span / 2 - .18, .25, .095, .17, .39, lod0);
          const t = x + side * width * .36;
          part(g, iceSpike, ice, local(t, y - span / 2 - .13, .50),
            [.055, .24 + (side + 1) * .06, .071], [.10, wall.yaw, .06 * side], lod0);
        }
      }
    }
    place(recess, [0, 1.52, front - .12], [1.92, 3.14, .16]);
    for (let i = 0; i < 8; i++) {
      const x = -.843 + i * .24;
      place(i % 3 === 0 ? endGrain : board, [x, 1.52, front + .054], [.225, 2.91, .128]);
    }
    for (const y of [.74, 2.31]) place(iron, [-.28, y, front + .146], [1.27, .069, .059], undefined, fine);
    place(iron, [.61, 1.4, front + .165], [.11, .245, .06]);
    place(iron, [.73, 1.42, front + .225], [.24, .051, .086], undefined, fine);
    for (const x of [-1.025, 1.025]) place(painted, [x, 1.57, front + .21], [.19, 3.18, .36]);
    place(painted, [0, 3.12, front + .21], [2.26, .23, .38]);

    for (let n = 0; n < Math.floor(w / .34); n++) {
      const t = -.5 * w + .17 + n * .34;
      place(n % 5 === 2 ? palette.timber : board, [t, .365, front + 1.55], [.326, .064, 2.98]);
      if (n % 2 === 0) for (const z of [front + .25, front + 2.85]) round(iron, [t, .403, z], [.042, .012, .042]);
    }
    const halfPorch = Math.min(2.81, w * .225), porchFront = front + 2.48;
    const porchWidth = halfPorch * 2, porchRise = porchWidth * .25, porchEave = 3.16;
    function brace(material, a, b, width, depth = width) {
      const start = new Vector3(...a), end = new Vector3(...b);
      const direction = end.clone().sub(start);
      const rotation = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(heading, direction.clone().normalize()));
      place(material, start.lerp(end, .5).toArray(), [width, direction.length(), depth], [rotation.x, rotation.y, rotation.z], fine);
    }
    place(palette.beam, [0, porchEave - .125, porchFront], [porchWidth + .39, .26, .29], undefined, fine);
    place(board, [0, porchEave - .18, front + .15], [porchWidth + .16, .28, .21], undefined, fine);
    for (const side of [-1, 1]) {
      const x = side * halfPorch;
      place(palette.stone, [x, .57, porchFront], [.51, .43, .49], [.018, .05 * side, -.014], fine);
      place(iron, [x, .82, porchFront], [.33, .091, .32], undefined, fine);
      place(palette.beam, [x, 1.96, porchFront], [.28, 2.30, .28], undefined, fine);
      brace(board, [x, 2.16, porchFront], [x - side * .73, 3.04, porchFront], .17);
      brace(board, [x, 2.18, porchFront], [x, 3.05, porchFront - .76], .16);
      for (const z of [front + .22, front + .96, front + 1.72, porchFront + .08]) {
        brace(palette.beam, [side * (halfPorch + .23), porchEave - .12, z], [0, porchEave + porchRise, z], .16, .17);
      }
      const angle = Math.atan2(porchRise, halfPorch), run = halfPorch + .27;
      place(board, [side * run / 2, porchEave + porchRise - run * Math.tan(angle) / 2, front + 1.34],
        [Math.hypot(run, run * Math.tan(angle)), .13, 2.93], [0, 0, -side * angle], fine);
    }
    part(g, snowRoof(porchWidth, 2.56, porchEave, porchRise, phase, 28, .24, .28, .58),
      palette.snow, [0, 0, front + 1.29], [1, 1, 1], undefined, lod1);
    part(g, snowRoof(porchWidth, 2.56, porchEave, porchRise, phase, 38, .36, .37, .75, true),
      palette.snow, [0, 0, front + 1.29], [1, 1, 1], undefined, lod0);
    for (const side of [-1, 1]) {
      const position = [side * 1.31, 2.47, front + .46];
      place(iron, [position[0], 2.69, front + .33], [.14, .12, .63], undefined, lod0);
      place(lamp, position, [.20, .29, .20], undefined, lod0);
      for (const y of [2.31, 2.64]) part(g, cylinder, iron, [position[0], y, position[2]], [.34, .068, .34], undefined, lod0);
      for (const x of [-.11, .11]) place(iron, [position[0] + x, 2.48, position[2] + .103], [.032, .31, .038], undefined, lod0);
    }
    for (const side of [-1, 1]) {
      const guardX = side * (w / 2 - .27);
      place(board, [guardX, 1.26, front + 1.55], [.16, .18, 2.7]);
      for (let i = 0; i < 7; i++) place(painted, [guardX, .79, front + .4 + i * .37], [.086, .88, .087]);
      for (const z of [front + .3, front + 2.81]) place(board, [guardX, .87, z], [.16, 1.12, .17]);
      for (let i = 0; i < Math.floor(d / .75); i++) {
        const z = -front - .42 + i * .79;
        place(endGrain, [side * (w / 2 + .36), h - .33, z], [.49, .225, .16]);
        if (Math.sin(i * 7.43 + phase) > -.23) {
          const t = Math.sin(i * 3.03) ** 2;
          round(ice, [side * (w / 2 + .64), h - .41 - t * .15, z + .13], [.062, .19 + t * .54, .064], undefined, lod1);
          for (let i = 0; i < 3; i++) {
            const length = .18 + t * (.55 - i * .12);
            part(g, iceSpike, ice, [side * (w / 2 + .57 + i * .035), h - .26 - length * .5, z + .07 + i * .10],
              [.088 - i * .012, length, .076], [.052 * i, 0, side * (.05 + t * .13)], lod0);
          }
        }
      }
    }
    part(g, snowRoof(w, d, h, rise, phase, 46, .56, 1.10, 1, true), palette.snow, [0, 0, 0], [1, 1, 1], undefined, lod1);
    part(g, snowRoof(w, d, h, rise, phase, 63, .73, 1.14, 1.16, true), palette.snow, [0, 0, 0], [1, 1, 1], undefined, lod0);
    const run = w / 2 + .6, angle = Math.atan2(rise, w / 2), drop = run * Math.tan(angle);
    const roofSpan = Math.hypot(run, drop);
    for (const side of [-1, 1]) {
      for (let course = 0; course < 3; course++) for (let i = 0; i < Math.floor((d + 1.9) / .34); i++) {
        const x = side * (run - .18 - course * .19 + .022 * Math.sin(i * 7.4 + phase));
        const y = h + rise - Math.abs(x) * Math.tan(angle) + .144 + course * .019;
        const z = -front - .89 + i * .34 + (course % 2) * .16;
        place(i % 4 === 0 ? palette.timber : board, [x, y, z], [.36, .045, .325], [0, 0, -side * angle], fine);
      }
      place(iron, [side * (run + .025), h + rise - drop - .146, 0], [.145, .115, d + 2.01], undefined, fine);
      const drainX = side * (w / 2 + .38);
      round(iron, [drainX, h / 2, -front + .53], [.125, h - .19, .125], undefined, lod0);
      for (const y of [1.04, h - 1.07]) place(iron, [drainX - side * .10, y, -front + .53], [.37, .092, .24], undefined, lod0);
    }
    // The gable trim follows the roof pitch and meets at the ridge.
    for (const face of [-1, 1]) for (const side of [-1, 1]) {
      const x = side * run / 2, y = h + rise - drop / 2;
      place(board, [x, y, face * (front + 1.01)], [roofSpan + .08, .29, .17], [0, 0, -side * angle]);
      place(iron, [x, y + .135, face * (front + 1.095)], [roofSpan, .05, .073], [0, 0, -side * angle], fine);
    }
  };
}

function snowRoof(width, depth, height, rise, phase, segments = 26, eave = .6, ends = 1.08, depthScale = 1, weathered = false) {
  const positions = [], indices = [], uvs = [];
  const across = segments, length = segments;
  for (let row = 0; row <= length; row++) for (let col = 0; col <= across; col++) {
    const u = col / across * 2 - 1, v = row / length * 2 - 1;
    const windScour = weathered ? .35 + .21 * Math.sin(v * 11 + phase) ** 2 + .085 * Math.sin(v * 35) : 0;
    const lip = eave * (.28 * Math.sin(v * 19 + phase) + .12 * Math.cos(v * 32));
    const x = u * (width / 2 + eave + (lip - windScour) * Math.abs(u) ** 3);
    const z = v * (depth / 2 + ends + Math.sin(u * 16 + phase) * Math.min(ends * .32, .12));
    const base = height + rise - Math.abs(x) * (2 * rise / width);
    const crust = weathered ? (.042 * Math.sin(u * 37 + v * 17) + .025 * Math.sin(u * 72 - v * 51)) * (.4 + .6 * Math.abs(u)) : 0;
    const layers = .21 + .11 * Math.cos(v * 9 + u * 6) ** 2 + .19 * MathUtils.smoothstep(Math.abs(u), .51, 1) + crust;
    const y = base + .19 + layers * depthScale - (Math.abs(u) === 1 || Math.abs(v) === 1 ? .21 * depthScale : 0);
    positions.push(x, y, z);
    uvs.push(x * .42, z * .42);
    if (row < length && col < across) {
      const i = row * (across + 1) + col;
      indices.push(i, i + across + 1, i + 1, i + 1, i + across + 1, i + across + 2);
    }
  }
  const stride = across + 1;
  const perimeter = [
    ...Array.from({ length: stride }, (_, i) => i),
    ...Array.from({ length }, (_, i) => (i + 1) * stride + across),
    ...Array.from({ length: across }, (_, i) => length * stride + across - i - 1),
    ...Array.from({ length: length - 1 }, (_, i) => (length - i - 1) * stride),
  ];
  const skirt = positions.length / 3;
  perimeter.forEach((top, i) => {
    const x = positions[top * 3], z = positions[top * 3 + 2];
    const base = height + rise - Math.abs(x) * (2 * rise / width);
    positions.push(x * .998, base + .085, z * .997);
    uvs.push(x * .42, z * .42 + .09);
    const next = (i + 1) % perimeter.length;
    indices.push(top, perimeter[next], skirt + i, skirt + i, perimeter[next], skirt + next);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
