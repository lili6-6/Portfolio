import { onFixedEffects } from './fixed-effects.js';
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, Points, ShaderMaterial, Vector3 } from 'three';
import { layout } from './layout.js';
import { icePassCenter, icePassFloorLift, icePassOverburden, lowerIcePass } from './lower-landscape.js';
import { presentationProfiles } from './render-profiles.js';

const layers = [
  { name: 'Near flakes', dimensions: [46, 44, 46], range: [.75, 22], size: [.026, .105], opacity: .96 },
  { name: 'Airborne flakes', dimensions: [142, 136, 142], range: [10, 68], size: [.066, .202], opacity: .91 },
  { name: 'Distant flurries', dimensions: [370, 360, 370], range: [40, 175], size: [.145, .34], opacity: .69 },
];

const driftSites = [...layout.fires.map(({ x, z }) => [x, z]), [176, 78], [110, 252], [147, 332], [171, 366], [91, 356], [153, 434],
  [173, 680], [218, 862], [-270, 884], [-343, 1140], [224, 1240], [-166, 1702], [84, 1795], [69, 2190], [20, 2510], [144, 2067], [171, 2225]];

const vertexShader = `
  attribute vec3 randomFlake;
  uniform float clock;
  uniform vec3 volume;
  uniform vec2 viewingRange;
  uniform vec2 diameter;
  uniform float viewportHeight;
  uniform float windStrength;
  uniform float gustStrength;
  uniform int detail;
  uniform vec3 lightDirection;
  uniform vec2 caveSill;
  varying vec2 driftAxis;
  varying vec3 flakeSeed;
  varying float opacity;
  varying float shimmer;
  varying float windStretch;
  varying float pixelSize;

  void main() {
    flakeSeed = randomFlake;
    float fallSpeed = mix(.68, 1.62, randomFlake.x);
    vec2 breeze = vec2(.89,.38) * windStrength * (.73 + randomFlake.y * .54);
    float wave = clock * (.57 + randomFlake.z * .21) + randomFlake.x * 4.5;
    float gustPhase = clock * .52 + position.z * 2.8;
    float gust = (.68 + .32 * sin(gustPhase)) * gustStrength;
    vec2 flutter = vec2(sin(wave),cos(wave * .71)) * windStrength * (.18 + randomFlake.z * .31);
    vec2 drift = breeze * clock + flutter + vec2(.91,.31) * (clock * .64 + sin(gustPhase) * 1.7) * gustStrength;
    float descent = -clock * fallSpeed + sin(wave * .81) * .06 * windStrength;
    vec3 positionInWorld = cameraPosition + mod(position * volume + vec3(drift.x,descent,drift.y)
      - cameraPosition + volume * .5, volume) - volume * .5;
    vec3 sightLine = positionInWorld - cameraPosition;
    float distanceToEye = length(sightLine);
    float rangeFade = smoothstep(viewingRange.x,viewingRange.x + min(5.0,viewingRange.x * .45),distanceToEye)
      * (1.0 - smoothstep(viewingRange.y * .82,viewingRange.y,distanceToEye));
    vec4 view = viewMatrix * vec4(positionInWorld,1.0);
    gl_Position = projectionMatrix * view;
    opacity = rangeFade * mix(.53,.99,randomFlake.z);
    float caveT = (positionInWorld.z - ${lowerIcePass.startZ.toFixed(1)}) / ${lowerIcePass.length.toFixed(1)};
    if (caveT > 0.0 && caveT < 1.0) {
      float caveX = ${lowerIcePass.x.toFixed(1)} + 22.0*caveT + 18.0*sin(6.283185*caveT) + 8.0*sin(9.424778*caveT);
      float shelter = (1.0 - smoothstep(9.5,16.0,abs(positionInWorld.x - caveX))) *
        smoothstep(0.0,.095,caveT) * (1.0 - smoothstep(.905,1.0,caveT));
      if (positionInWorld.y < mix(caveSill.x,caveSill.y,caveT) + 7.0) opacity *= 1.0 - shelter;
    }
    if (view.z >= -.1 || opacity < .003) {
      gl_Position = vec4(2.0,2.0,2.0,1.0);
      opacity = 0.0;
    }
    vec3 motion = mat3(viewMatrix) * vec3(breeze.x + gust * 1.65,-fallSpeed,breeze.y + gust * .48);
    driftAxis = normalize(motion.xy + vec2(.00001,-.00001));
    windStretch = .24 * windStrength + .48 * gust;
    float sizeMeters = mix(diameter.x,diameter.y,pow(randomFlake.y,1.43)) * (detail == 0 ? .78 : 1.0);
    pixelSize = clamp(sizeMeters * (.65 + randomFlake.z * .59) * projectionMatrix[1][1]
      * viewportHeight * .5 / max(-view.z,.3),1.65,32.0);
    gl_PointSize = pixelSize * (1.0 + windStretch * .45);
    shimmer = pow(max(0.0,dot(normalize(sightLine + vec3(0.0,.001,0.0)),lightDirection)),6.0)
      * (.32 + .68 * pow(.5 + .5 * sin(wave * 2.1),4.0));
  }
`;

const fragmentShader = `
  uniform int detail;
  uniform float layerOpacity;
  uniform vec3 snowTint;
  varying vec2 driftAxis;
  varying vec3 flakeSeed;
  varying float opacity;
  varying float shimmer;
  varying float windStretch;
  varying float pixelSize;
  void main() {
    if (opacity < .006) discard;
    vec2 uv = (gl_PointCoord - .5) * 2.0;
    uv.y *= -1.0;
    vec2 flake = vec2(dot(uv,vec2(driftAxis.y,-driftAxis.x)) * (1.0 + windStretch),dot(uv,driftAxis));
    float radius = length(flake);
    float core = 1.0 - smoothstep(.28,.85,radius);
    vec3 tint = snowTint;
    if (detail >= 2) {
      float angle = atan(flake.y,flake.x) + flakeSeed.x * 6.283;
      float branch = pow(.5 + .5 * cos(angle * 6.0),7.0);
      float ragged = sin(angle * 3.0 + flakeSeed.z * 12.0) * .10 + sin(angle * 8.0) * .054;
      float crystal = (1.0 - smoothstep(.29 + .57 * branch,.49 + .47 * branch,radius))
        * (1.0 - smoothstep(.62,1.0,radius));
      float cluster = 1.0 - smoothstep(.28,.87,radius + ragged);
      float shape = mix(cluster,crystal,smoothstep(.31,.68,flakeSeed.x));
      core = mix(core,shape,smoothstep(3.2,9.7,pixelSize));
      tint *= 1.0 + .13 * (1.0 - radius) - .15 * flake.y;
    }
    if (detail == 3) {
      tint = mix(tint,vec3(1.0,.96,.89),shimmer * .46);
      core = min(1.0,core * (1.0 + shimmer * .49));
    }
    float lensSoftness = smoothstep(11.0,32.0,pixelSize);
    core = mix(core,1.0 - smoothstep(.10,1.0,radius),lensSoftness * .68);
    float alpha = opacity * layerOpacity * core * (1.0 - lensSoftness * .31);
    if (alpha < .008) discard;
    gl_FragColor = vec4(tint,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function installSpindrift(world, height, clock, viewportHeight, driftSun) {
  const positions = [], vectors = [], phases = [];
  for (const [cx, cz] of driftSites) for (let i = 0; i < 35; i++) {
    const x = cx + Math.sin(i * 38.13 + cx) * 32, z = cz + Math.cos(i * 43.07 + cz) * 29;
    const dx = 4.5 + 3.8 * Math.sin(i * 47.1) ** 2, dz = dx * 2.3;
    const start = height(x, z), end = height(x + dx, z + dz);
    const middle = height(x + dx * .5, z + dz * .5);
    if (start == null || end == null || middle == null || Math.abs(end - start) > 17 || Math.abs(middle - (start + end) / 2) > .48) continue;
    positions.push(x, start + .17, z);
    vectors.push(dx, end - start, dz);
    phases.push(.5 + .5 * Math.cos(i * 83.7 + cx));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('drift', new Float32BufferAttribute(vectors, 3));
  geometry.setAttribute('phase', new Float32BufferAttribute(phases, 1));
  const material = new ShaderMaterial({
    uniforms: { clock, viewportHeight, driftSun }, transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec3 drift;
      attribute float phase;
      uniform float clock;
      uniform float viewportHeight;
      uniform vec3 driftSun;
      varying vec2 axis;
      varying float opacity;
      varying float phaseLight;
      varying float featherSeed;
      void main() {
        float age = fract(phase + clock * (.22 + .12 * phase));
        vec3 p = position + drift * age + vec3(0.0,sin(age*3.14159)*(.19+phase*.20),0.0);
        vec4 v = viewMatrix * vec4(p,1.0);
        gl_Position = projectionMatrix * v;
        axis = normalize((mat3(viewMatrix)*drift).xy + vec2(.001,.001));
        opacity = sin(age*3.14159)*(.48+.52*pow(.5+.5*sin(clock*.82+phase*9.0),3.0))
          * smoothstep(2.0,9.0,-v.z)*(1.0-smoothstep(43.0,115.0,-v.z));
        phaseLight = pow(max(0.0,.5+.5*dot(normalize(p-cameraPosition),driftSun)),7.0);
        featherSeed = phase * 9.0;
        gl_PointSize = clamp(viewportHeight * (2.2+1.8*phase) / max(1.0,-v.z), 1.0, 124.0);
      }
    `,
    fragmentShader: `
      varying vec2 axis;
      varying float opacity;
      varying float phaseLight;
      varying float featherSeed;
      void main() {
        if (opacity < .01) discard;
        vec2 p = (gl_PointCoord-.5)*2.0;
        p.y = -p.y;
        vec2 wind = vec2(dot(p,axis),dot(p,vec2(-axis.y,axis.x))*5.3);
        wind.y += sin(wind.x*5.2+featherSeed)*.19;
        float feather = 1.0-smoothstep(.04,1.0,length(wind));
        float alpha = opacity * feather * feather * (.115+.135*phaseLight);
        gl_FragColor = vec4(mix(vec3(.66,.78,.92),vec3(1.3,1.03,.71),phaseLight),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const streaks = new Points(geometry, material);
  streaks.name = 'Spindrift across the snow';
  streaks.renderOrder = 2;
  streaks.frustumCulled = false;
  world.addEntity({ id: 'film-ground-spindrift', role: 'decoration', object: streaks });
  world.onDispose(() => { geometry.dispose(); material.dispose(); });
  return streaks;
}

function installSnowVeil(world, height, groundWeather) {
  const positions = [], coordinates = [], phases = [], indices = [];
  const windX = .39, windZ = .92;
  for (const [cx, cz] of driftSites) for (let i = 0; i < 14; i++) {
    const startX = cx + 40 * Math.sin(i * 41.6 + cx), startZ = cz + 40 * Math.cos(i * 31.9 + cz);
    const size = 0.5 + .5 * Math.sin(i * 4.8 + cx);
    const length = 19 + 27 * size, width = 2.5 + 6.5 * (1 - size);
    const rows = Math.ceil(length / 3.6), points = [];
    for (let j = 0; j <= rows; j++) for (const side of [-1, 0, 1]) {
      const t = j / rows, along = length * (t - .5);
      const across = side * width * (.62 + .38 * Math.sin(t * Math.PI)) + .84 * Math.sin(t * 5 + i);
      const x = startX + windX * along + windZ * across, z = startZ + windZ * along - windX * across;
      points.push({ x, y: height(x, z), z, t, side });
    }
    if (points.some(point => point.y == null)) continue;
    for (const level of [.23, .57]) {
      const base = positions.length / 3;
      for (const { x, y, z, t, side } of points) {
        positions.push(x, y + level, z);
        coordinates.push(side, t);
        phases.push(size * 11 + i + .52 * level);
      }
      for (let row = 0; row < rows; row++) for (let col = 0; col < 2; col++) {
        const a = base + row * 3 + col;
        indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('ribbon', new Float32BufferAttribute(coordinates, 2));
  geometry.setAttribute('phase', new Float32BufferAttribute(phases, 1));
  geometry.setIndex(indices);
  const material = new ShaderMaterial({
    uniforms: groundWeather, transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true,
    vertexShader: `
      attribute vec2 ribbon;
      attribute float phase;
      uniform float driftTime;
      varying vec2 sheet;
      varying float seed;
      varying vec3 worldPoint;
      void main() {
        sheet = ribbon;
        seed = phase;
        worldPoint = position;
        worldPoint.y += .08 * sin(position.z * .1 + phase - driftTime * 1.3);
        gl_Position = projectionMatrix * viewMatrix * vec4(worldPoint,1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 driftSun;
      uniform float driftTime;
      uniform float driftAmount;
      varying vec2 sheet;
      varying float seed;
      varying vec3 worldPoint;
      void main() {
        vec3 toVolume = worldPoint - cameraPosition;
        float distance = length(toVolume);
        float taper = smoothstep(.0,.28,sheet.y) * (1.0-smoothstep(.65,1.0,sheet.y));
        float diagonal = sheet.x + .19 * sin(sheet.y*13.0 + seed - driftTime*1.8);
        float across = 1.0 - smoothstep(.06,.83,abs(diagonal));
        float rolls = .53 + .25*sin(sheet.y*17.5 + seed - driftTime*2.5) + .19*sin(sheet.y*42.7 + diagonal*6.1 - driftTime*6.1);
        float gust = .52 + .48 * sin(driftTime*.48 + seed);
        float backlight = pow(clamp(.5 + .5*dot(normalize(toVolume),driftSun),0.0,1.0),6.0);
        float alpha = driftAmount * .76 * taper * across * rolls * gust * mix(.41,1.0,backlight) *
          smoothstep(2.0,6.0,distance) * (1.0-smoothstep(62.0,148.0,distance));
        if (alpha < .007) discard;
        gl_FragColor = vec4(mix(vec3(.67,.80,.96),vec3(1.32,1.10,.82),backlight), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const veil = new Mesh(geometry, material);
  veil.name = 'Ground snow veil';
  veil.visible = false;
  veil.renderOrder = 2;
  world.addEntity({ id: 'film-ground-snow-veil', role: 'decoration', object: veil });
  world.onDispose(() => { geometry.dispose(); material.dispose(); });
  return veil;
}

export function installSnowfall(world, sun, groundHeight) {
  const root = new Group();
  root.name = 'Snowfall weather';
  const lightDirection = new Vector3(...layout.sunOffset).normalize();
  let seed = 873120, time = 0;
  const clock = { value: 0 };
  const viewportHeight = { value: 1 };
  const groundWeather = {
    driftTime: clock, driftSun: { value: lightDirection }, driftAmount: { value: 0 },
    driftWind: { value: 0 }, driftGust: { value: 0 },
  };
  const spindrift = installSpindrift(world, groundHeight, clock, viewportHeight, groundWeather.driftSun);
  const snowVeil = installSnowVeil(world, groundHeight, groundWeather);
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const caveSill = [0, 1].map(t => {
    const point = icePassCenter(t);
    return groundHeight(...point) - icePassOverburden(...point) + icePassFloorLift(point[1]);
  });
  const fields = layers.map((layer, index) => {
    const capacity = Math.max(...presentationProfiles.map(profile => profile.weather.flakes[index]));
    const position = new Float32Array(capacity * 3), seeds = new Float32Array(capacity * 3);
    for (let i = 0; i < position.length; i++) {
      position[i] = random();
      seeds[i] = random();
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
    geometry.setAttribute('randomFlake', new Float32BufferAttribute(seeds, 3));
    const uniforms = {
      clock, viewportHeight, lightDirection: { value: lightDirection }, caveSill: { value: caveSill },
      volume: { value: new Vector3(...layer.dimensions) },
      viewingRange: { value: layer.range }, diameter: { value: layer.size },
      detail: { value: 0 }, layerOpacity: { value: layer.opacity },
      windStrength: { value: 0 }, gustStrength: { value: 0 }, snowTint: { value: new Color() },
    };
    const material = new ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false });
    const field = new Points(geometry, material);
    field.name = layer.name;
    field.frustumCulled = false;
    field.renderOrder = 3;
    field.visible = false;
    field.onBeforeRender = () => {
      viewportHeight.value = world.renderOutputCanvas.height;
      lightDirection.subVectors(sun.position, sun.target.position).normalize();
    };
    root.add(field);
    return field;
  });
  world.addEntity({ id: 'film-snowfall', role: 'decoration', object: root });
  const stopTick = onFixedEffects(world, ({ deltaSeconds }) => { time += deltaSeconds; clock.value = time; });
  const stopReset = world.onReset(() => { time = 0; clock.value = 0; });
  world.onDispose(() => {
    stopTick();
    stopReset();
    for (const field of fields) {
      field.geometry.dispose();
      field.material.dispose();
    }
  });
  return {
    root, groundWeather,
    select(profile) {
      spindrift.visible = profile.lod.effects === 0;
      snowVeil.visible = profile.lod.effects === 0;
      const { flakes, tint, opacity, wind, gust, groundDrift = 0 } = profile.weather;
      groundWeather.driftAmount.value = groundDrift;
      groundWeather.driftWind.value = wind;
      groundWeather.driftGust.value = gust;
      root.userData.groundDrift = groundDrift;
      for (const [i, field] of fields.entries()) {
        field.visible = flakes[i] > 0;
        field.geometry.setDrawRange(0, flakes[i]);
        const uniforms = field.material.uniforms;
        uniforms.detail.value = profile.detail;
        uniforms.snowTint.value.set(tint);
        uniforms.windStrength.value = wind;
        uniforms.gustStrength.value = gust;
        uniforms.layerOpacity.value = opacity * layers[i].opacity;
      }
      root.userData.profile = profile.id;
    },
  };
}
