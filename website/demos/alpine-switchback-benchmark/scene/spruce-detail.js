import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';

function surface() {
  const positions = [], colors = [];
  return {
    triangle(a, b, c, shade = 1) {
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      for (let i = 0; i < 3; i++) colors.push(shade, shade, shade);
    },
    geometry() {
      const result = new BufferGeometry();
      result.setAttribute('position', new Float32BufferAttribute(positions, 3));
      result.setAttribute('color', new Float32BufferAttribute(colors, 3));
      result.computeVertexNormals();
      return result;
    },
  };
}

export function branchLoadMayFall(level, angle) {
  return level < .69 && Math.cos(angle - .65) > -.39;
}

export function buildSpruce(seed, rime, fine = true) {
  let rand = seed * 1023;
  const random = () => {
    rand = (Math.imul(rand, 1664525) + 1013904223) >>> 0;
    return rand / 4294967296;
  };
  const wood = surface(), needles = surface(), snow = surface(), looseSnow = surface();
  const loads = [];
  const up = new Vector3(0, 1, 0), axis = new Vector3(1, 0, 0);
  const snowSegments = fine ? 11 : 6;
  const trunk = y => new Vector3((.013 * Math.sin(y * 6.8 + seed) + y * .012) * y, y, .016 * y * Math.sin(y * 4.1));

  function tube(a, b, radius, tipRadius, segments, phase) {
    const heading = b.clone().sub(a).normalize();
    const side = heading.clone().cross(Math.abs(heading.y) > .86 ? axis : up).normalize();
    const other = side.clone().cross(heading).normalize();
    const ring = (point, width) => Array.from({ length: segments }, (_, i) => {
      const angle = i * Math.PI * 2 / segments + phase;
      const variation = 1 + .13 * Math.sin(i * 7.1 + phase);
      return point.clone().addScaledVector(side, Math.cos(angle) * width * variation).addScaledVector(other, Math.sin(angle) * width * variation);
    });
    const root = ring(a, radius), tip = ring(b, tipRadius);
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments, shade = .82 + .18 * Math.sin(i * 4.9 + phase) ** 2;
      wood.triangle(root[i], tip[i], root[j], shade);
      wood.triangle(root[j], tip[i], tip[j], shade);
    }
  }
  for (let i = 0; i < 9; i++) {
    const a = i / 9, b = (i + 1) / 9;
    tube(trunk(a), trunk(b), .014 * (1 - a) ** .85, .014 * (1 - b) ** .85 + .00027, 9, seed);
  }
  for (let i = 0; i < 5; i++) {
    const angle = i * 2.4 + seed;
    tube(trunk(.047), new Vector3(.060 * Math.cos(angle), -.005, .060 * Math.sin(angle)), .011, .0029, 5, angle);
  }

  function bunch(from, to, scale, phase, count) {
    const along = to.clone().sub(from).normalize();
    const side = along.clone().cross(up).normalize();
    const top = side.clone().cross(along).negate().normalize();
    for (let i = 0; i < count; i++) {
      const progress = (i + .5) / count;
      const angle = i * 2.399963 + phase;
      const length = scale * (.66 + random() * .50) * (1 - .40 * progress);
      const centre = from.clone().lerp(to, progress);
      const tip = centre.clone().addScaledVector(along, length * (.38 + random() * .32))
        .addScaledVector(side, Math.cos(angle) * length).addScaledVector(top, Math.sin(angle) * length);
      const blade = tip.clone().sub(centre).cross(along).normalize().multiplyScalar(length * (.12 + random() * .079));
      const shade = .53 + progress * .18 + random() * .27;
      needles.triangle(centre.clone().add(blade), tip, centre.clone().sub(blade), shade);
    }
  }

  function snowLobe(centre, dir, side, long, wide, tall, phase, loose) {
    const cover = loose ? looseSnow : snow;
    if (loose) loads.push({ centre, long, wide, tall, angle: Math.atan2(dir.z, dir.x) });
    const rings = [];
    const sections = fine ? [[.74, -.29], [1, .11], [.92, .48], [.64, .83], [.23, 1]] : [[.85, -.17], [1, .26], [.54, .82]];
    for (const [radius, height] of sections) {
      rings.push(Array.from({ length: snowSegments }, (_, j) => {
        const angle = j * Math.PI * 2 / snowSegments;
        const roughness = 1 + .11 * Math.sin(j * 8.2 + phase);
        const point = centre.clone().addScaledVector(dir, Math.cos(angle) * long * radius * roughness)
          .addScaledVector(side, Math.sin(angle) * wide * radius * roughness);
        point.y += tall * (height + .11 * Math.cos(j * 5.3 + phase)) - Math.cos(angle) * tall * .27;
        return point;
      }));
    }
    for (let row = 0; row < rings.length - 1; row++) for (let i = 0; i < snowSegments; i++) {
      const j = (i + 1) % snowSegments;
      cover.triangle(rings[row][i], rings[row + 1][i], rings[row][j], .91 + row * .031);
      cover.triangle(rings[row][j], rings[row + 1][i], rings[row + 1][j], .91 + row * .031);
    }
    const crown = centre.clone().addScaledVector(up, tall * 1.04);
    const tip = rings.at(-1);
    for (let i = 0; i < snowSegments; i++) cover.triangle(tip[i], crown, tip[(i + 1) % snowSegments]);
  }

  const tiers = fine ? 12 : 10;
  for (let tier = 0; tier < tiers; tier++) {
    const crownBase = rime ? .17 : .235;
    const level = crownBase + tier * (.918 - crownBase) / (tiers - 1);
    const arms = tier < 5 ? (fine ? 7 : 5) : (fine ? 5 : 4);
    for (let arm = 0; arm < arms; arm++) {
      const angle = arm * Math.PI * 2 / arms + tier * 1.14 + seed + (random() - .5) * .38;
      const dir = new Vector3(Math.cos(angle), 0, Math.sin(angle));
      const side = new Vector3(-dir.z, 0, dir.x);
      const reach = .27 * (1 - tier / (tiers + 1)) ** 1.05 * (.68 + random() * .29);
      const centre = trunk(level + (random() - .5) * .069);
      const sag = reach * (.20 + random() * .21);
      const point = t => centre.clone().addScaledVector(dir, reach * t).addScaledVector(side, reach * t * t * Math.sin(angle * 5) * .14)
        .addScaledVector(up, -sag * t * (.85 + .38 * Math.sin(t * Math.PI)) + reach * .09 * t ** 5);
      const middle = point(.54), tip = point(1);
      tube(centre, middle, reach * .038, reach * .019, fine ? 5 : 3, angle);
      tube(middle, tip, reach * .019, reach * .004, fine ? 5 : 3, angle);
      bunch(middle, tip, Math.min(.025, reach * (fine ? .16 : .22)), angle, fine ? 17 : 11);
      const shoots = fine ? 6 : 5;
      for (let i = 0; i < shoots; i++) {
        const t = .26 + i * .567 / (shoots - 1) + random() * .052, sign = i % 2 ? 1 : -1;
        const root = point(t), tail = root.clone().addScaledVector(side, sign * reach * (.33 - t * .21))
          .addScaledVector(dir, reach * (.32 - .12 * t)).addScaledVector(up, reach * (random() * .11 - .14));
        if (fine) tube(root, tail, reach * .014, reach * .004, 4, angle);
        bunch(root, tail, Math.min(.026, reach * (fine ? .19 : .24)), angle + i, fine ? 19 : 11);
      }
      if (random() > (rime ? .08 : fine ? .19 : .35)) {
        const load = fine ? .9 + .21 * Math.sin(angle * 1.24 + seed) + tier * .014 : .91;
        const loose = branchLoadMayFall(level, angle);
        snowLobe(point(.45), dir, side, reach * (.37 + (fine ? .035 : 0)), reach * (.16 + random() * .125) * load,
          reach * (.13 + random() * .125) * load, angle, loose);
        if (rime || random() > (fine ? .29 : .48)) {
          snowLobe(point(.73).addScaledVector(side, reach * .08 * Math.sin(angle + tier)), dir, side,
            reach * .22, reach * .15 * load, reach * .105 * load, -angle, loose);
        }
      }
    }
  }
  return { parts: [wood.geometry(), needles.geometry(), snow.geometry(), looseSnow.geometry()], loads };
}
