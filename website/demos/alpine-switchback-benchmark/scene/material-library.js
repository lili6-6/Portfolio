import { RepeatWrapping, SRGBColorSpace, TextureLoader, Vector2 } from 'three';

export const snowScanTint = 2.04;

const surfaces = {
  siding: { asset: 'weathered_plank_siding', tint: 2.21, normal: .89, occlusion: .64 },
  stone: { asset: 'rock_01', tint: 1.36, normal: .83, occlusion: .46 },
  snow: { asset: 'snow_02', tint: snowScanTint, normal: .38, occlusion: .10 },
};

export async function loadMaterialLibrary(renderer) {
  const loader = new TextureLoader();
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const textures = [];
  const entries = await Promise.allSettled(Object.entries(surfaces).map(async ([key, surface]) => {
    const maps = await Promise.allSettled(['diff', 'nor_gl', 'arm'].map(async name => {
      const url = new URL(`../case-assets/materials/${surface.asset}_${name}_1k.jpg`, import.meta.url);
      const texture = await loader.loadAsync(url.href);
      texture.name = surface.asset + ':' + name;
      texture.wrapS = texture.wrapT = RepeatWrapping;
      texture.anisotropy = anisotropy;
      textures.push(texture);
      return texture;
    }));
    const failed = maps.find(map => map.status === 'rejected');
    if (failed) throw failed.reason;
    const [albedo, normal, arm] = maps.map(map => map.value);
    albedo.colorSpace = SRGBColorSpace;
    return [key, { albedo, normal, arm, surface }];
  }));
  const failed = entries.find(entry => entry.status === 'rejected');
  if (failed) {
    for (const texture of textures) texture.dispose();
    throw failed.reason;
  }
  const materials = new Map(entries.map(entry => entry.value));
  return {
    apply(material, kind, tint = '#ffffff') {
      const set = materials.get(kind);
      if (!set) return false;
      const { albedo, normal, arm, surface } = set;
      material.color.set(tint).multiplyScalar(surface.tint);
      material.map = albedo;
      material.normalMap = normal;
      material.normalScale = new Vector2(surface.normal, surface.normal);
      material.roughnessMap = arm;
      material.roughness = 1;
      material.aoMap = arm;
      material.aoMapIntensity = surface.occlusion;
      return true;
    },
    size: materials.size,
    dispose() { for (const texture of textures) texture.dispose(); },
  };
}

// Assign all scanned channels to one physical projection.
export const scanUVs = `
  #ifdef USE_MAP
    vMapUv = alpineScanUv;
  #endif
  #ifdef USE_NORMALMAP
    vNormalMapUv = alpineScanUv;
  #endif
  #ifdef USE_ROUGHNESSMAP
    vRoughnessMapUv = alpineScanUv;
  #endif
  #ifdef USE_AOMAP
    vAoMapUv = alpineScanUv;
  #endif
`;

export function setSidingProjection(material) {
  material.customProgramCacheKey = () => 'alpine-meter-siding';
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec3 sidingMetric = position;
      float sideFace = step(.6, abs(normal.x));
      #ifdef USE_INSTANCING
        vec3 axisX = instanceMatrix[0].xyz;
        vec3 axisY = instanceMatrix[1].xyz;
        vec3 axisZ = instanceMatrix[2].xyz;
        vec3 centre = instanceMatrix[3].xyz;
        sidingMetric *= vec3(length(axisX), length(axisY), length(axisZ));
        sidingMetric.x += dot(centre, normalize(axisX));
        sidingMetric.z += dot(centre, normalize(axisZ));
        sidingMetric.y += centre.y;
      #endif
        vec2 alpineScanUv = abs(normal.y) > .65
          ? vec2(sidingMetric.x / 2.4, sidingMetric.z / .97)
          : vec2(mix(sidingMetric.x, sidingMetric.z, sideFace) / 2.4, sidingMetric.y / 2.35);
      ${scanUVs}
    `);
  };
}

export function setTrimProjection(material, surface) {
  material.customProgramCacheKey = () => 'alpine-trim-projection-' + surface;
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec3 trimPoint = position, partSize = vec3(1.0);
      #ifdef USE_INSTANCING
        vec3 axisX = instanceMatrix[0].xyz, axisY = instanceMatrix[1].xyz, axisZ = instanceMatrix[2].xyz;
        partSize = vec3(length(axisX),length(axisY),length(axisZ));
        vec3 anchor = instanceMatrix[3].xyz;
        trimPoint = position * partSize + vec3(dot(anchor,normalize(axisX)), anchor.y, dot(anchor,normalize(axisZ))) * .159;
      #endif
      vec3 face = abs(normal);
      vec2 board = face.x > max(face.y,face.z) ? trimPoint.zy : face.y > face.z ? trimPoint.xz : trimPoint.xy;
      vec2 dimensions = face.x > max(face.y,face.z) ? partSize.zy : face.y > face.z ? partSize.xz : partSize.xy;
      vec2 grain = dimensions.y > dimensions.x ? board.yx : board;
      vec2 alpineScanUv = ${surface === 'end-grain' ? 'board * 1.35' : surface === 'fabric' ? 'board * 1.5' : 'grain * vec2(.52,1.92)'};
      ${scanUVs}
      #ifdef USE_BUMPMAP
        vBumpMapUv = alpineScanUv;
      #endif
    `);
  };
}

export function setStoneProjection(material, range = false) {
  const previous = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + (range ? ':range-rock' : ':mountain-rock');
  material.onBeforeCompile = shader => {
    previous(shader);
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec2 alpineScanUv = ${range ? 'vec2(position.z*.166 + position.x*.094, position.y*.233 + position.x*.048)'
    : 'vec2(position.x*.28 + position.z*.31, position.y*.49 + position.x*.07)'};
      ${scanUVs}
    `);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_fragment>', `
        float frostCover = smoothstep(${range ? '.28,.66' : '.53,.82'},dot(vColor.rgb,vec3(.2126,.7152,.0722)));
        vec3 rockSample = texture2D(map, vMapUv).rgb;
        ${range ? `
          vec2 footprint = fwidth(vMapUv);
          float rockDetail = 1.0 - smoothstep(.10,.38,max(footprint.x,footprint.y));
          float rockGrain = smoothstep(.06,.36,dot(rockSample,vec3(.2126,.7152,.0722)));
          diffuseColor.rgb *= mix(vec3(1.),vec3(.77 + .36*rockGrain),rockDetail*(1.0-frostCover));
        ` : 'diffuseColor.rgb *= mix(rockSample*1.49,vec3(.64,.73,.80),frostCover);'}
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(max(.72,roughnessFactor),.95,frostCover);
      `)
      .replace('#include <normal_fragment_maps>', `
        vec3 rockNormal = normal;
        #include <normal_fragment_maps>
        normal = normalize(mix(normal,rockNormal,${range ? 'mix(1.0, .72, rockDetail * (1.0-frostCover))' : 'frostCover * .84'}));
      `);
  };
}
