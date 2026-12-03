export function addWinterSurface(material, kind, time) {
  material.customProgramCacheKey = () => 'winter-surface-' + kind;
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWinterWorld;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWinterWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWinterWorld;
      float winterHash(vec2 p) {
        p = fract(p * vec2(.1031,.11369));
        p += dot(p, p.yx + 19.19);
        return fract((p.x + p.y) * p.x);
      }
      float winterNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(winterHash(i), winterHash(i + vec2(1,0)), f.x),
          mix(winterHash(i + vec2(0,1)), winterHash(i + vec2(1,1)), f.x), f.y);
      }
    `);
    if (kind === 'lake') {
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        float iceSeam(vec2 p) {
          vec2 base = floor(p), local = fract(p);
          float nearCell = 9.0, nextCell = 9.0;
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec2 cell = vec2(float(i), float(j));
            vec2 site = cell + vec2(winterHash(base + cell), winterHash(base + cell + 12.63));
            vec2 delta = site - local;
            float distanceToCell = dot(delta, delta);
            nextCell = min(nextCell, max(nearCell, distanceToCell));
            nearCell = min(nearCell, distanceToCell);
          }
          return sqrt(nextCell) - sqrt(nearCell);
        }
      `.replace('#include <common>', '#include <common>\nfloat winterHash(vec2 p);'));
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 lakePoint = vWinterWorld.xz;
          float cloud = winterNoise(lakePoint * .047) * .55 + winterNoise(lakePoint * .16) * .29 + winterNoise(lakePoint * .49) * .16;
          float powder = smoothstep(.51,.76,cloud);
          vec2 seamPoint = lakePoint * .099 + vec2(winterNoise(lakePoint * .21),winterNoise(lakePoint * .21 + 15.0)) * .21;
          float seam = iceSeam(seamPoint);
          float pixel = min(.09, fwidth(seam) * .7);
          float lineMask = (1.0 - smoothstep(.004,.012 + pixel,seam)) * smoothstep(.29,.56,winterNoise(lakePoint * .13));
          diffuseColor.rgb *= .82 + cloud * .23;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.77,.86,.92), powder * .58);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.68,.83,.92), lineMask * .50);
        `)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(.24, .81, powder);
        `);
    }
    if (kind === 'glacier' || kind === 'shelf') {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 icePoint = ${kind === 'shelf' ? 'vWinterWorld.xz * vec2(.73,1.16)' : 'vec2(vWinterWorld.x*.63 + vWinterWorld.z*.80, vWinterWorld.y)'};
          float veins = winterNoise(vec2(icePoint.x * 2.6,icePoint.y*.29));
          float bubbles = winterNoise(icePoint * 5.6);
          float frosted = smoothstep(.49,.76,veins * .67 + bubbles * .33);
          diffuseColor.rgb *= .76 + veins*.34;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.69,.84,.91), frosted * .33);
        `)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, .84, frosted * .84);
        `);
    }
    if (kind === 'water') {
      shader.uniforms.winterTime = time;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float winterTime;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 flow = vWinterWorld.xz;
          float ripple = sin(flow.x * 4.2 - winterTime * 3.6 + winterNoise(flow * .56) * 7.5);
          ripple += .56 * sin(flow.y * 6.3 + flow.x * 2.2 - winterTime * 2.9 + winterNoise(flow * 1.23) * 3.1);
          float waterDetail = 1.0 - smoothstep(.14,.52,length(fwidth(flow)));
          diffuseColor.rgb *= .76 + waterDetail * .14 * ripple;
        `)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          vec3 wave = vec3(.10 * ripple, .10 * sin(flow.y * 5.8 - winterTime * 2.6), 0.0);
          normal = normalize(normal + wave * waterDetail);
        `);
    }
  };
}
