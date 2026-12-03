import { CanvasTexture, Vector2 } from 'three';
import { layout } from './layout.js';
import { sampleRoute } from './downhill-route.js';
import { shorePoint } from './winter-terrain.js';

export const cabins = [...layout.cabins, layout.upperStation];
const entries = new Map(cabins.map(cabin => [cabin.id, cabin]));
const front = id => {
  const cabin = entries.get(id);
  const distance = cabin.depth * .5 + 4.15;
  return [cabin.x + Math.sin(cabin.yaw) * distance, cabin.z + Math.cos(cabin.yaw) * distance];
};
const road = z => [sampleRoute(z).x, z];
const fire = id => {
  const { x, z } = layout.fires.find(item => item.id === id);
  return [x, z];
};
const campFork = [9, 17], lakeside = [-124, 1676];
const yards = [
  { x: -8, z: 13, rx: 17, rz: 10, angle: -.16 },
  { x: 393, z: 1338, rx: 18, rz: 9, angle: -.34 },
];

// Shared by trail paint, woodland setbacks and the layout checks.
export const accessPaths = [
  { id: 'camp-court', width: 5.0, points: [front('main-lodge'), [-13, 26], [0, 22], campFork, [16, 20], [17, 22]] },
  { id: 'windbreak-hut', width: 3.2, points: [front('forest-cabin'), [-33, 11], [-26, 14], [-13, 26]] },
  { id: 'camp-workshop', width: 3.4, points: [front('camp-workshop'), [-11, 8], [-8, 15], [0, 22]] },
  { id: 'upper-station', width: 4.4, points: [campFork, [15, 2], layout.lift.upperAccess, [37, -10], [63, -13], [85, -31], front('lift-station')] },
  { id: 'camp-ski-exit', width: 7.5, points: [[0, 22], [-2, 41], [-2, 55], road(67)] },
  { id: 'village-street', width: 4.6, points: [road(104), [9, 114], front('village-bakery'), [.5, 140], front('village-workshop'), [7, 162], road(173)] },
  { id: 'lookout-traverse', width: 3.0, points: [road(163), [53, 169], [79, 181], [100, 186], front('lookout-cabin')] },
  { id: 'bridge-supplies', width: 4.1, points: [fire('supply-fire'), front('forest-store'), [-221, 365], road(378)] },
  { id: 'lower-creek-refuge', width: 3.6, points: [front('valley-refuge'), [-251, 490], fire('forest-fire'), [-244, 511]] },
  { id: 'timber-shelter', width: 3.5, points: [front('trail-shelter'), [-304, 565], [-303, 587]] },
  { id: 'windbreak-camp', width: 3.6, points: [[338, 785], [343, 794], fire('trail-fire'), [341, 824]] },
  { id: 'mid-run-services', width: 4.7, points: [front('lift-kiosk'), [356, 1062], [350, 1080], fire('station-fire')] },
  { id: 'lower-station', width: 6, points: [layout.lift.lowerAccess, [419, 1326], [402, 1337], [388, 1341], front('trail-hut'), [380, 1349], [359, 1352], [326, 1385], [310, 1411], [280, 1434]] },
  { id: 'lower-services', width: 4, points: [front('lower-services'), [396, 1347], [388, 1341]] },
  { id: 'lake-hamlet', width: 4.6, points: [road(1641), [-101, 1648], front('valley-chalet'), lakeside, fire('valley-fire'), road(1700)] },
  { id: 'lakeside-store', width: 3.2, points: [fire('valley-fire'), [-106, 1696], front('lakeside-equipment-shed'), [-92, 1710]] },
  { id: 'lodge-walk', width: 3.6, points: [front('valley-lodge'), [-124, 1647], front('valley-chalet')] },
  { id: 'jetty', width: 3.4, points: [lakeside, [-136, 1678], shorePoint(-.37, 1.075)] },
  { id: 'forest-guard-hut', width: 3.5, points: [front('forest-guard-hut'), [-201, 2753], fire('forest-guard-fire'), [-174, 2760]] },
];

const corridors = accessPaths.flatMap(({ width, points }) => points.slice(1).map(([bx, bz], i) => {
  const [ax, az] = points[i];
  return { ax, az, dx: bx - ax, dz: bz - az, width };
}));

export function accessClearance(x, z) {
  let nearest = Infinity;
  for (const yard of yards) {
    const dx = x - yard.x, dz = z - yard.z;
    const sin = Math.sin(yard.angle), cos = Math.cos(yard.angle);
    const radius = Math.hypot((dx * cos + dz * sin) / yard.rx, (dz * cos - dx * sin) / yard.rz);
    nearest = Math.min(nearest, (radius - 1) * Math.min(yard.rx, yard.rz));
  }
  for (const { ax, az, dx, dz, width } of corridors) {
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    nearest = Math.min(nearest, Math.hypot(x - ax - t * dx, z - az - t * dz) - width * .5);
  }
  return nearest;
}

export function cabinsClear(x, z, margin) {
  return cabins.every(cabin => {
    const dx = x - cabin.x, dz = z - cabin.z, cos = Math.cos(cabin.yaw), sin = Math.sin(cabin.yaw);
    const along = dx * sin + dz * cos, across = dx * cos - dz * sin;
    return Math.abs(across) > cabin.width * .5 + margin || along < -cabin.depth * .5 - margin || along > cabin.depth * .5 + 4 + margin;
  });
}

export function makeAccessMask() {
  const minimum = new Vector2(-301, -126), span = new Vector2(757, 2940);
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 3072;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / span.x, 0, 0, canvas.height / span.y,
    -minimum.x * canvas.width / span.x, -minimum.y * canvas.height / span.y);
  ctx.lineJoin = ctx.lineCap = 'round';
  // Paint a soft shoulder around the compressed snow rather than adding a second ground mesh.
  for (const [extra, color] of [[2.4, '#303030'], [1.2, '#777777'], [0, '#dddddd']]) {
    ctx.fillStyle = extra === 0 ? '#acacac' : color;
    for (const yard of yards) {
      ctx.beginPath();
      ctx.ellipse(yard.x, yard.z, yard.rx + extra, yard.rz + extra, yard.angle, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.strokeStyle = color;
    for (const { points, width } of accessPaths) {
      ctx.lineWidth = width + extra;
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (const point of points.slice(1)) ctx.lineTo(...point);
      ctx.stroke();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.name = 'Packed access tracks';
  texture.flipY = false;
  return { texture, minimum, span };
}

export function shadeAccessPaths(material, access) {
  const previous = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + ':access-tracks';
  material.onBeforeCompile = shader => {
    previous(shader);
    shader.uniforms.snowAccessMap = { value: access.texture };
    shader.uniforms.snowAccessMinimum = { value: access.minimum };
    shader.uniforms.snowAccessSpan = { value: access.span };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 trackWorld;')
      .replace('#include <project_vertex>', '#include <project_vertex>\ntrackWorld = (modelMatrix*vec4(transformed,1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 trackWorld;
      uniform sampler2D snowAccessMap;
      uniform vec2 snowAccessMinimum;
      uniform vec2 snowAccessSpan;
    `).replace('#include <color_fragment>', `#include <color_fragment>
      vec2 trackUv = (trackWorld - snowAccessMinimum) / snowAccessSpan;
      if (all(greaterThanEqual(trackUv, vec2(0.0))) && all(lessThanEqual(trackUv, vec2(1.0)))) {
        vec4 track = texture2D(snowAccessMap, trackUv);
        float trackMottle = .94 + .06*sin(trackWorld.x*1.3 + sin(trackWorld.y*.79));
        diffuseColor.rgb *= mix(vec3(1.0),vec3(.75,.80,.85),track.r*track.a*trackMottle);
      }
    `);
  };
}
