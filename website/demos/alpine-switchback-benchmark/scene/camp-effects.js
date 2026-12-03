import { onFixedEffects } from './fixed-effects.js';
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Object3D, PlaneGeometry, Points, ShaderMaterial } from 'three';

const flameVertex = `
  varying vec2 flameUv;
  varying float phase;
  void main() {
    flameUv = uv;
    phase = instanceMatrix[3].x * .73 + instanceMatrix[3].z * .17 + instanceMatrix[0].x * 3.63;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

const flameFragment = `
  uniform float clock;
  uniform int detail;
  varying vec2 flameUv;
  varying float phase;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.13,311.71))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), x = fract(p);
    x = x*x*(3.0-2.0*x);
    return mix(mix(hash(i),hash(i+vec2(1,0)),x.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),x.x),x.y);
  }
  void main() {
    float y = flameUv.y, x = flameUv.x - .5;
    float t = clock + phase;
    float bend = (.065*sin(t*3.1-y*8.0) + .045*cos(t*6.7+y*6.0))*y;
    vec2 flow = vec2(x*7.2 + phase, y*5.0-t*2.3);
    float turbulence = noise(flow);
    if (detail == 0) turbulence = turbulence*.67 + noise(flow*2.27-t*.74)*.22 + noise(flow*4.71)*.11;
    float shape = .28*pow(max(0.0,1.0-y),1.02);
    float tongue = (turbulence-.53)*(.19+.24*y);
    float edge = shape - abs(x-bend) + tongue;
    float alpha = smoothstep(-.018,.038,edge) * smoothstep(0.0,.13,y) * (1.0-smoothstep(.72,1.0,y));
    float core = smoothstep(.06,.19,edge) * (1.0-smoothstep(.19,.65,y)) * (.42+.58*turbulence);
    vec3 heat = mix(vec3(.53,.022,.002),vec3(1.92,.35,.027),smoothstep(-.025,.08,edge));
    heat = mix(heat,vec3(3.25,1.68,.38),core);
    float gaps = .61+.39*smoothstep(.25,.60,turbulence);
    if (alpha < .01) discard;
    gl_FragColor = vec4(heat,alpha*gaps*.77);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function installCampEffects(world, fires) {
  const root = new Group();
  root.name = 'Camp flames and embers';
  const clock = { value: 0 };
  const flame = new InstancedMesh(new PlaneGeometry(2.76, 1.87), new ShaderMaterial({
    uniforms: { clock, detail: { value: 0 } }, vertexShader: flameVertex, fragmentShader: flameFragment,
    side: DoubleSide, transparent: true, depthWrite: false,
  }), fires.length * 3);
  const card = new Object3D();
  fires.forEach(([x, y, z], index) => {
    for (let face = 0; face < 3; face++) {
      card.position.set(x, y + 1.21, z);
      card.rotation.y = index * .63 + face * Math.PI / 3;
      card.scale.set(face === 1 ? .88 : 1, face === 2 ? .86 : 1, 1);
      card.updateMatrix();
      flame.setMatrixAt(index * 3 + face, card.matrix);
    }
  });
  flame.computeBoundingSphere();
  flame.name = 'Layered campfire flames';
  flame.renderOrder = 2;
  root.add(flame);

  const positions = [], seeds = [];
  for (const [x, y, z] of fires) for (let index = 0; index < 46; index++) {
    const seed = index + .71 * x;
    positions.push(x, y + .57, z);
    seeds.push(.5 + .5 * Math.sin(seed * 47.3), .5 + .5 * Math.sin(seed * 19.1), .5 + .5 * Math.sin(seed * 12.9));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('spark', new Float32BufferAttribute(seeds, 3));
  const embers = new Points(geometry, new ShaderMaterial({
    uniforms: { clock }, transparent: true, depthWrite: false,
    vertexShader: `
      uniform float clock;
      attribute vec3 spark;
      varying float intensity;
      void main() {
        float age = fract(spark.x + clock * (.34 + .11 * spark.z));
        float angle = spark.y * 6.283 + age * 4.5;
        vec3 p = position + vec3(cos(angle) * (.30 + age * .66) + age * age * 2.10,
          age * (1.9 + spark.z * 2.8), sin(angle) * (.32 + age * .57) + age * .5);
        vec4 v = modelViewMatrix * vec4(p,1.0);
        gl_Position = projectionMatrix * v;
        gl_PointSize = clamp(34.0 / max(-v.z, .1) * (.6 + spark.y * .7), 1.0, 4.4);
        intensity = smoothstep(0.0,.10,age) * (1.0-age)*(1.0-age) * (1.0-smoothstep(25.0,54.0,-v.z));
      }
    `,
    fragmentShader: `
      varying float intensity;
      void main() {
        float edge = 1.0-smoothstep(.10,.49,length(gl_PointCoord-.5));
        gl_FragColor = vec4(2.4, .70, .085, intensity*edge);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  embers.name = 'Windborne campfire embers';
  embers.renderOrder = 3;
  root.add(embers);
  world.addEntity({ id: 'film-camp-effects', role: 'decoration', object: root });
  const stopTick = onFixedEffects(world, ({ deltaSeconds }) => { clock.value += deltaSeconds; });
  const stopReset = world.onReset(() => { clock.value = 0; });
  world.onDispose(() => {
    stopTick(); stopReset();
    for (const object of [flame, embers]) { object.geometry.dispose(); object.material.dispose(); }
  });
  return {
    select(profile) {
      const lod = profile.lod.effects;
      root.visible = lod < 2;
      flame.material.uniforms.detail.value = lod;
      embers.visible = lod === 0;
      root.userData.lod = lod;
    },
  };
}
