import { Color, CubeTexture, SRGBColorSpace } from 'three';
import { scanUVs, snowScanTint } from './material-library.js';
import { layout } from './layout.js';

const distantSnowAlbedo = .488;

// Blend at metre scale in the same space on every terrain chunk.
export function addTerrainSurface(material, kind, cinematic = false, snowfieldHalfWidth = 0, groundWeather, sky) {
  const snow = kind !== 'ridge';
  const road = kind === 'snow-road';
  const packed = road ? 'vAlpinePacked' : '0.0';
  const drift = road && groundWeather;
  material.customProgramCacheKey = () => `alpine-terrain-${kind}-${cinematic ? 'lod0' : 'lod1'}-${snowfieldHalfWidth}-${!!drift}-${!!sky}`;
  if (drift) material.userData.groundDrift = true;
  material.onBeforeCompile = shader => {
    if (drift) Object.assign(shader.uniforms, groundWeather);
    if (sky) shader.uniforms.alpineHorizon = { value: sky };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vAlpinePosition;
        ${road ? 'attribute float alpinePacked; varying float vAlpinePacked;' : ''}
      `)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vAlpinePosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
        ${road ? 'vAlpinePacked = alpinePacked;' : ''}
        ${snow ? 'vec2 alpineScanUv = vAlpinePosition.xz * vec2(.43, -.43);' + scanUVs : ''}
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vAlpinePosition;
        ${road ? 'varying float vAlpinePacked;' : ''}
        ${drift ? 'uniform float driftTime, driftAmount, driftWind, driftGust; uniform vec3 driftSun;' : ''}
        ${sky ? 'uniform samplerCube alpineHorizon;' : ''}
        float alpineHash(vec2 p) {
          p = fract(p * vec2(.1031, .11369));
          p += dot(p, p.yx + 19.19);
          return fract((p.x + p.y) * p.x);
        }
        float alpineNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(alpineHash(i), alpineHash(i + vec2(1,0)), f.x),
                     mix(alpineHash(i + vec2(0,1)), alpineHash(i + vec2(1,1)), f.x), f.y);
        }
      `)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 ground = vAlpinePosition.xz;
        float largeDrift = alpineNoise(ground * .031);
        float grain = alpineNoise(ground * .52);
        ${kind === 'ridge' ? `
          // Lower vertex luminance denotes exposed rock. Break up transitions with tilted strata.
          float luminance = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));
          float seam = alpineNoise(vec2(ground.y * .019, vAlpinePosition.y * .047 + ground.x * .012));
          float stone = 1.0 - smoothstep(.16, .48, luminance + .19 * (seam - .48));
          float strata = alpineNoise(vec2(ground.y * .006 + ground.x * .009, vAlpinePosition.y * .092 + ground.x * .021));
          float ridgeTone = mix(.91 + largeDrift * .15, .68 + strata * .47 + grain * .1, stone);
          ${cinematic ? `
            vec2 folded = vec2((ground.y + ground.x*.49) * .034, (vAlpinePosition.y - ground.x * .31) * .063);
            float slab = alpineNoise(folded + vec2(grain*.45, largeDrift*.20));
            float fissure = 1.0-smoothstep(.015,.14,abs(slab-.46));
            ridgeTone *= mix(1.0, .91 + .18*slab-${snowfieldHalfWidth ? '.094' : '.23'}*fissure, stone);
          ` : ''}
          ${snowfieldHalfWidth ? `
            // The foot of the massif meets the same powder as the valley floor.
            float toe = 1.0 - smoothstep(${snowfieldHalfWidth.toFixed(1)}, ${(snowfieldHalfWidth + 175).toFixed(1)}, abs(ground.x));
            float valleyTone = (.97 + largeDrift * .042 + (grain - .5) * .024) * ${(distantSnowAlbedo * snowScanTint).toFixed(3)};
            ridgeTone = mix(ridgeTone, valleyTone, toe);
          ` : ''}
          diffuseColor.rgb *= ridgeTone;
        ` : `
          diffuseColor.rgb *= .97 + largeDrift * .042 + (grain - .5) * .024;
          diffuseColor.rgb *= mix(vec3(1.0), vec3(.935,.969,.993), ${packed});
          ${road ? `
            float stoneValue = dot(diffuseColor.rgb, vec3(.2126,.7152,.0722));
            float exposed = 1.0-smoothstep(.14,.44,stoneValue);
            vec2 windDrift = mat2(.894,.447,-.447,.894) * ground;
            float sheets = alpineNoise(windDrift * vec2(.088,.036) + largeDrift*.88);
            float scraped = smoothstep(.26,.68, .72*sheets + .28*alpineNoise(windDrift*vec2(.24,.093)));
            float cover = (1.0 - exposed) * smoothstep(1650.0,1880.0,ground.y);
            diffuseColor.rgb *= mix(vec3(1.0),mix(vec3(.85,.90,.94),vec3(1.035,1.037,1.04),scraped),cover);
            if (exposed > .008) {
              vec2 face = vec2((ground.y+ground.x*.42)*.066,(vAlpinePosition.y-ground.x*.19)*.094);
              float ledges = alpineNoise(face);
              float cracks = alpineNoise(face*vec2(2.8,1.36) + largeDrift*.7);
              float bedding = alpineNoise(vec2(face.x*.49,face.y*3.65 + cracks*.52));
              float shale = .65 + ledges*.26 + cracks*.18 + bedding*.19 + grain*.13;
              vec3 stoneColor = diffuseColor.rgb * shale * mix(vec3(.9,.99,1.04),vec3(1.09,1.03,.92),ledges);
              diffuseColor.rgb = mix(diffuseColor.rgb,stoneColor,exposed);
            }
          ` : ''}
        `}
      `);
    if (snow) {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <map_fragment>', `
          float alpineDistance = length(vViewPosition);
          vec2 powderUV = mat2(.87,.49,-.49,.87) * vAlpinePosition.xz;
          vec2 warp = vec2(alpineNoise(powderUV * .089), alpineNoise(powderUV * .079 + 27.7)) - .5;
          vec2 windCrust = powderUV + warp * 1.8;
          float driftTone = alpineNoise(windCrust * vec2(.125,.049));
          float fineScan = 0.0;
          if (alpineDistance < 11.0) {
            vec3 scannedCrystal = texture2D(map, vMapUv + warp*.39).rgb;
            fineScan = (dot(scannedCrystal, vec3(.2126,.7152,.0722)) - .5) *
              (1.0 - smoothstep(3.0, 11.0, alpineDistance)) * ${cinematic ? '.035' : '.025'};
          }
          diffuseColor.rgb *= ${distantSnowAlbedo.toFixed(3)} + .037*(driftTone - .5) + fineScan;
        `)
        .replace('#include <aomap_fragment>', '')
        .replace('#include <roughnessmap_fragment>', `
          float crust = smoothstep(.47,.73,driftTone);
          float roughnessFactor = mix(.88, .53, max(${packed}*.87,crust*.58));
        `)
        .replace('#include <normal_fragment_maps>', `
          vec3 snowBaseNormal = normal;
          // Filter centimetre ripples and submillimetre grains by their screen-space footprint.
          float snowFootprint = max(length(dFdx(powderUV)), length(dFdy(powderUV)));
          float ripple = alpineNoise(windCrust * vec2(.83,.42) + 1.4*driftTone);
          float crystals = alpineNoise(powderUV * 19.0);
          float depth = ripple * ${cinematic ? '.013' : '.009'} * (1.0 - smoothstep(.055,.24,snowFootprint)) * mix(.76, .22,${packed})
            + crystals * .00078 * (1.0 - smoothstep(.014,.037,snowFootprint));
          ${road ? `
            vec2 faceBump = vec2((ground.y+ground.x*.42)*.64, (vAlpinePosition.y-ground.x*.19)*.81);
            float stoneBump = alpineNoise(faceBump) * (1.0 - smoothstep(.08,.49,max(length(dFdx(faceBump)),length(dFdy(faceBump)))));
            depth = mix(depth, stoneBump * ${cinematic ? '.105' : '.07'}, exposed);
          ` : ''}
          vec3 viewDx = dFdx(-vViewPosition), viewDy = dFdy(-vViewPosition);
          vec3 acrossX = cross(viewDy, snowBaseNormal), acrossY = cross(snowBaseNormal, viewDx);
          float signedArea = dot(viewDx, acrossX);
          vec3 gradient = sign(signedArea) * (dFdx(depth) * acrossX + dFdy(depth) * acrossY);
          normal = normalize(normal - gradient / max(abs(signedArea), .000001));
        `);
    }
    if (drift) shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      // Approximate a shallow layer above the local tangent plane with two samples along the sight ray.
      float showPowder = driftAmount * (1.0 - exposed) * (1.0 - ${packed}*.8) *
        (1.0 - smoothstep(83.0,255.0,alpineDistance));
      if (showPowder > .002) {
        vec3 eyeRay = normalize(cameraPosition - vAlpinePosition);
        float angle = clamp(dot(snowBaseNormal, normalize(vViewPosition)), .055, 1.0);
        vec2 sampling = eyeRay.xz * (.34 / angle);
        mat2 alongWind = mat2(.93,.37,-.37,.93);
        vec2 sliding = alongWind * (vAlpinePosition.xz + sampling);
        sliding.y -= driftTime * (3.05 + 2.2*driftWind);
        float broad = alpineNoise(sliding * vec2(.145,.025));
        float threads = alpineNoise(sliding*vec2(.41,.073) + vec2(broad*.72,0.0));
        float gust = smoothstep(.26,.69,alpineNoise(sliding*vec2(.041,.011)));
        float nearby = alpineNoise((sliding + alongWind*sampling)*vec2(.195,.033));
        float veil = smoothstep(.37,.78,broad*.44 + threads*.33 + nearby*.23) * mix(.40,1.08,gust);
        float thickness = showPowder * veil * min(3.25, .40 + .24 / angle) * (1.0 + .13*driftGust);
        float backlight = pow(clamp(.5 + .5*dot(-eyeRay,driftSun),0.0,1.0),6.0);
        float litGround = clamp(dot(outgoingLight,vec3(.2126,.7152,.0722))*1.5,.14,1.0);
        vec3 coldHaze = vec3(.57,.68,.81) * (.47+.52*litGround);
        vec3 warmHaze = vec3(1.40,1.05,.68) * (.55+.50*litGround);
        outgoingLight = mix(outgoingLight,mix(coldHaze,warmHaze,backlight),min(.66,1.0-exp(-thickness)));
        ${cinematic ? `
          float speckSize = max(length(dFdx(ground)),length(dFdy(ground)));
          vec2 speck = ground*35.0;
          float sparkle = 1.0-smoothstep(.085,.37,length(fract(speck)-.5));
          float flash = smoothstep(.984,.998,alpineHash(floor(speck))) * sparkle * (1.0-smoothstep(.022,.056,speckSize));
          outgoingLight += vec3(1.10,.91,.68) * flash * showPowder * litGround * (.26 + 1.4*backlight);
        ` : ''}
      }
      #include <opaque_fragment>
    `);
    if (sky) shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `
      #include <fog_fragment>
      vec3 sight = vAlpinePosition - cameraPosition;
      float distanceFade = smoothstep(3100.0,6800.0,length(sight));
      if (distanceFade > .001) {
        vec3 skyRay = normalize(sight) * vec3(-1.,1.,1.);
        vec3 distantSky = textureCube(alpineHorizon,skyRay).rgb;
        gl_FragColor.rgb = mix(gl_FragColor.rgb,linearToOutputTexel(vec4(distantSky,1.0)).rgb,distanceFade);
      }
    `);
  };
}

export function addSnowCoating(material) {
  material.customProgramCacheKey = () => 'alpine-snow-coating';
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      float coating = dot(texture2D(map, vMapUv).rgb, vec3(.2126,.7152,.0722));
      diffuseColor.rgb *= .51 + .25 * (clamp(coating, .31, .68) - .5);
    `);
  };
}

// A local sky cubemap keeps the horizon consistent when scouting from any direction.
export function createAlpineSky(neutral = false) {
  const size = 192;
  const faces = [
    (u, v) => [1, -v, -u], (u, v) => [-1, -v, u],
    (u, v) => [u, 1, v], (u, v) => [u, -1, -v],
    (u, v) => [u, -v, 1], (u, v) => [-u, -v, -1],
  ];
  const horizon = new Color(neutral ? '#a9aeb3' : '#93abc8'), zenith = new Color(neutral ? '#dfe4e9' : '#172e53');
  const cloud = new Color(neutral ? '#ffffff' : '#e2e7f0'), tint = new Color();
  const halo = new Color('#edb67e'), sunDisc = new Color('#fff9e6');
  const lightLength = Math.hypot(...layout.sunOffset);
  const canvases = faces.map(direction => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d'), image = context.createImageData(size, size);
    for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) {
      const u = col * 2 / (size - 1) - 1, v = row * 2 / (size - 1) - 1;
      const vector = direction(u, v), length = Math.hypot(...vector);
      // Three mirrors the X lookup for image-backed cube textures.
      const x = -vector[0] / length, y = vector[1] / length, z = vector[2] / length;
      const elevation = Math.max(0, y);
      const bands = Math.sin(x * 16 + y * 31 + Math.sin(z * 9) * 1.9) * .42
        + Math.sin(x * 28 - z * 13 + y * 49) * .24 + Math.sin(z * 39 + y * 83) * .12;
      const wisps = (0.35 + 0.60 * Math.max(0, bands + .27)) * Math.min(1, elevation * 5.5) * (1 - elevation * .25);
      const modifier = neutral ? Math.max(0, x * .51 + y * .79 + z * .27) ** 9 * .66 : Math.min(.28, wisps * .38);
      tint.copy(horizon).lerp(zenith, Math.pow(elevation, .49)).lerp(cloud, modifier);
      if (!neutral) {
        const sunAlignment = Math.max(0, (layout.sunOffset[0]*x + layout.sunOffset[1]*y + layout.sunOffset[2]*z) / lightLength);
        tint.lerp(halo, sunAlignment ** 13 * .62 + sunAlignment ** 132 * .20)
          .lerp(sunDisc, sunAlignment ** 900 * .41 + sunAlignment ** 5600 * .52);
      }
      tint.convertLinearToSRGB();
      const i = (row * size + col) * 4;
      image.data[i] = tint.r * 255; image.data[i + 1] = tint.g * 255; image.data[i + 2] = tint.b * 255; image.data[i + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    return canvas;
  });
  const sky = new CubeTexture(canvases);
  sky.colorSpace = SRGBColorSpace;
  sky.needsUpdate = true;
  return sky;
}
