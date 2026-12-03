import { DataTexture, LinearFilter, MathUtils, RGBAFormat, ShaderChunk, Vector4 } from 'three';

// Keep the PCF sample pattern fixed as a surface moves across screen pixels.
const stableShadowFilter = ShaderChunk.shadowmap_pars_fragment.replace(
  'float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;',
  'float phi = 1.9634954;',
);

// Directional occlusion beyond the real-time shadow map, baked from this scene's terrain.
export function bakeMountainSunlight(heightAt, sunOffset) {
  const spacing = 16, columns = 250, rows = 328, minX = -2000, minZ = -608;
  const heights = new Float32Array(columns * rows);
  const pixels = new Uint8Array(heights.length * 4);
  for (let z = 0; z < rows; z++) for (let x = 0; x < columns; x++) {
    heights[z * columns + x] = heightAt(minX + (x + .5) * spacing, minZ + (z + .5) * spacing);
  }
  const [sunX, sunY, sunZ] = sunOffset;
  const horizontal = Math.hypot(sunX, sunZ);
  const inclination = sunY / horizontal;
  const offsets = [];
  for (let distance = 42; distance <= 3000; distance *= 1.135) {
    offsets.push([distance * sunX / (horizontal * spacing), distance * sunZ / (horizontal * spacing), distance]);
  }
  let screened = 0, sunlit = 0;
  for (let z = 0; z < rows; z++) for (let x = 0; x < columns; x++) {
    const index = z * columns + x;
    let horizon = -Infinity;
    for (const [dx, dz, distance] of offsets) {
      const u = x + dx, v = z + dz;
      if (u < 0 || u >= columns - 1 || v < 0 || v >= rows - 1) break;
      const i = Math.floor(u), j = Math.floor(v), a = u - i, row = j * columns + i;
      const low = MathUtils.lerp(heights[row], heights[row + 1], a);
      const high = MathUtils.lerp(heights[row + columns], heights[row + columns + 1], a);
      const rise = MathUtils.lerp(low, high, v - j) - heights[index] - 2.8;
      horizon = Math.max(horizon, rise / distance);
    }
    const light = 1 - MathUtils.smoothstep(horizon, inclination - .023, inclination + .032);
    if (light <= .1) screened++;
    if (light >= .9) sunlit++;
    pixels[index * 4] = Math.round(light * 255);
    pixels[index * 4 + 3] = 255;
  }
  const texture = new DataTexture(pixels, columns, rows, RGBAFormat);
  texture.name = 'terrain-sun-horizon';
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  const bounds = new Vector4(minX, minZ, columns * spacing, rows * spacing);
  return { texture, bounds, stats: { samples: heights.length, screened, sunlit } };
}

export function applyMountainSunlight(material, { texture, bounds }, directLight = 1) {
  const previous = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + ':mountain-sunlight' + (directLight === 1 ? '' : ':' + directLight);
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    shader.uniforms.mountainSunlight = { value: texture };
    shader.uniforms.mountainSunlightBounds = { value: bounds };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <shadowmap_pars_fragment>', stableShadowFilter)
      .replace('#include <common>', `#include <common>
        uniform sampler2D mountainSunlight;
        uniform vec4 mountainSunlightBounds;
      `)
      .replace('#include <lights_fragment_begin>', ShaderChunk.lights_fragment_begin.replace(
        'getDirectionalLightInfo( directionalLight, directLight );', `
          getDirectionalLightInfo( directionalLight, directLight );
          vec3 mountainWorld = cameraPosition - vViewPosition * mat3(viewMatrix);
          vec2 lightUv = (mountainWorld.xz - mountainSunlightBounds.xy) / mountainSunlightBounds.zw;
          vec2 edge = smoothstep(vec2(0.0), vec2(.046), min(lightUv, 1.0 - lightUv));
          float sunlight = texture2D(mountainSunlight, lightUv).r;
          directLight.color *= ${directLight.toFixed(3)} * mix(1.0, .14 + .86 * sunlight, edge.x * edge.y);
        `));
  };
}
