import { MathUtils } from 'three';

export const iceSlope = {
  minX: 135, maxX: 295, startZ: 32, endZ: 233,
  startX: 178, drift: .285, bend: 13.7, wave: .033,
};
const { minX, maxX, startZ, endZ, startX, drift, bend, wave } = iceSlope;
const { smoothstep } = MathUtils;

export function slopeIceLine(z) {
  const run = z - startZ;
  return startX + run * drift + bend * Math.sin(run * wave);
}

function halfSpan(z) {
  const run = z - startZ;
  return 12.7 + 3.5 * Math.sin(run * .047 + 1.45) + 1.4 * Math.sin(run * .129);
}

function taper(z) {
  return smoothstep(z, startZ, startZ + 20) * (1 - smoothstep(z, endZ - 32, endZ));
}

export function hardWindIce(x, z) {
  return x > minX && x < maxX && z > startZ + 13 && z < endZ - 17 &&
    Math.abs(x - slopeIceLine(z)) < halfSpan(z) * Math.sqrt(taper(z)) * .78;
}

export function gradeWindwardIce(x, z, existing) {
  if (x > 143 && x < 166 && z > 15 && z < 36) {
    const along = Math.abs(x - 154) / 11, across = Math.abs(z - (28 + (x - 154) * .47));
    return existing + .71 * (1 - smoothstep(along, .13, 1)) * (1 - smoothstep(across, 1.3, 6.6));
  }
  if (x < minX || x > maxX || z < startZ || z > endZ) return existing;
  const cross = (x - slopeIceLine(z)) / halfSpan(z);
  if (Math.abs(cross) > 3.3) return existing;
  const cut = (1 - smoothstep(Math.abs(cross), .51, 1.72)) * 1.75;
  const leeBank = (1 - smoothstep(Math.abs(cross - 1.49), .14, 1.03)) * (2.4 + .82 * Math.sin(z * .091));
  const nearBank = (1 - smoothstep(Math.abs(cross + 1.31), .06, .74)) * (.71 + .35 * Math.cos(z * .12));
  return existing + taper(z) * (leeBank + nearBank - cut);
}

// Color and shading follow the same channel as the collision terrain.
export function shadeWindwardIce(material, textured) {
  const previous = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + ':windward-ice';
  material.onBeforeCompile = shader => {
    previous(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWindwardIce;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWindwardIce = (modelMatrix * vec4(transformed, 1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vWindwardIce;
        ${textured ? `
        float alpineHash(vec2 p);
        float windCrack(vec2 point) {
          vec2 cell = floor(point), offset = fract(point);
          float closeCell = 8.0, nextCell = 8.0;
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec2 grid = vec2(float(i),float(j));
            vec2 seed = cell + grid;
            vec2 mark = grid + vec2(alpineHash(seed),alpineHash(seed + 8.61)) * .77 + .12 - offset;
            float distanceToMark = dot(mark,mark);
            nextCell = min(nextCell,max(closeCell,distanceToMark));
            closeCell = min(closeCell,distanceToMark);
          }
          return sqrt(nextCell) - sqrt(closeCell);
        }` : ''}
      `)
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
        vec2 windPoint = vWindwardIce;
        float windIce = 0.0, windFrost = 0.0;
        ${textured ? 'float windFootprint = length(fwidth(windPoint));' : ''}
        if (windPoint.x > ${minX.toFixed(1)} && windPoint.x < ${maxX.toFixed(1)} &&
            windPoint.y > ${startZ.toFixed(1)} && windPoint.y < ${endZ.toFixed(1)}) {
          float run = windPoint.y - ${startZ.toFixed(1)};
          float centre = ${startX.toFixed(1)} + run * ${drift} + ${bend} * sin(run * ${wave});
          float width = 12.7 + 3.5 * sin(run * .047 + 1.45) + 1.4 * sin(run * .129);
          float endFade = smoothstep(0.0,20.0,run) * (1.0 - smoothstep(${(endZ - startZ - 32).toFixed(1)},${(endZ - startZ).toFixed(1)},run));
          float crossSlope = windPoint.x - centre;
          float edge = abs(crossSlope + sin(run * .41) * .57 + cos(run * .83) * .28);
          float coverage = edge / max(.58,width * sqrt(endFade));
          windIce = (1.0 - smoothstep(.79,1.11,coverage)) * smoothstep(.02,.20,endFade);
          windFrost = smoothstep(.55,1.04,coverage);
          vec3 blueIce;
          ${textured ? `
            vec2 localIce = vec2(crossSlope,run);
            float bands = alpineNoise(localIce * vec2(.46,.066)) * .70 + alpineNoise(localIce * vec2(.86,.39)) * .30;
            float islands = alpineNoise(localIce * .24 + vec2(7.3,1.1));
            windFrost = max(windFrost,smoothstep(.53,.77,islands) * .88);
            blueIce = mix(vec3(.121,.243,.340),vec3(.38,.56,.66),bands);
            if (windIce > .001) {
              vec2 cells = vec2(localIce.x + sin(run * .31) * 1.6,run) * vec2(.43,.23)
                + .24 * vec2(alpineNoise(localIce * .9),alpineNoise(localIce * 1.21));
              float split = windCrack(cells);
              float cracks = (1.0 - smoothstep(.007,.022 + min(.10,windFootprint * .19),split)) *
                (1.0 - smoothstep(.30,1.7,windFootprint)) * smoothstep(.35,.63,alpineNoise(localIce * .48 + 3.9));
              float snowGlaze = alpineNoise(localIce * vec2(2.9,.55)) * (1.0 - smoothstep(.2,1.0,windFootprint));
              blueIce = mix(blueIce,vec3(.69,.81,.87),cracks * .47 + windFrost * (.40 + snowGlaze * .35));
            }
          ` : 'blueIce = mix(vec3(.24,.46,.57),vec3(.65,.77,.84),windFrost);'}
          diffuseColor.rgb = mix(diffuseColor.rgb,blueIce,windIce * .98);
        }
      `);
    if (textured) {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
          roughnessFactor = mix(roughnessFactor,mix(.25,.72,windFrost),windIce);
        `)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          normal = normalize(mix(normal,snowBaseNormal,windIce * (1.0 - .49 * windFrost)));
        `);
    }
  };
}
