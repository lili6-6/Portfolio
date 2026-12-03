import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Points, ShaderMaterial } from 'three';

const rollingCapacity = 192, wakeStart = rollingCapacity + 172, branchStart = wakeStart + 336, capacity = branchStart + 184;

export function createSnowPowder(world, snowHeight) {
  const positions = new Float32Array(capacity * 3), life = new Float32Array(capacity);
  const velocity = new Float32Array(capacity * 3);
  const sizes = new Float32Array(capacity), kinds = new Float32Array(capacity), duration = new Float32Array(capacity);
  const branchGround = new Float32Array(capacity - branchStart);
  const geometry = new BufferGeometry();
  const position = new BufferAttribute(positions, 3).setUsage(DynamicDrawUsage);
  const remaining = new BufferAttribute(life, 1).setUsage(DynamicDrawUsage);
  geometry.setAttribute('position', position);
  geometry.setAttribute('remaining', remaining);
  const radius = new BufferAttribute(sizes, 1).setUsage(DynamicDrawUsage);
  const kind = new BufferAttribute(kinds, 1).setUsage(DynamicDrawUsage);
  geometry.setAttribute('radiusMeters', radius);
  geometry.setAttribute('particleKind', kind);
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { viewportHeight: { value: 1 }, snowColor: { value: new Color('#e1edf5') } },
    vertexShader: `
      attribute float remaining;
      attribute float radiusMeters;
      attribute float particleKind;
      varying float opacity;
      varying float effect;
      varying vec2 seed;
      uniform float viewportHeight;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        float age = 1.0 - remaining;
        effect = particleKind;
        bool cloud = effect == 1.0 || effect == 3.0 || effect == 5.0;
        bool fragment = effect == 2.0 || effect == 4.0;
        float expansion = effect < .5 ? (.55 + age * 1.8)
          : cloud ? (.85 + 2.05 * age) : (1.12 - .28 * age);
        float lifetime = effect < .5 ? remaining * remaining : pow(remaining,.98);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = clamp(radiusMeters * expansion * projectionMatrix[1][1] * viewportHeight / max(-eye.z, .1),
          1.0, fragment ? 24.0 : 126.0);
        opacity = smoothstep(.0, effect < .5 ? .12 : .09, age) * lifetime;
        seed = position.xz * .8;
      }
    `,
    fragmentShader: `
      varying float opacity;
      varying float effect;
      varying vec2 seed;
      uniform vec3 snowColor;
      void main() {
        if (opacity < .008) discard;
        vec2 p = 2.0 * gl_PointCoord - 1.0;
        bool cloud = effect == 1.0 || effect == 3.0 || effect == 5.0;
        bool fragment = effect == 2.0 || effect == 4.0 || effect == 6.0;
        if (cloud) p.y *= effect == 3.0 ? 1.28 : 1.38;
        float lobes = sin(7.0 * p.x + seed.x) * cos(8.0 * p.y + seed.y);
        float falloff = 1.0 - smoothstep(.12, .96, length(p) + lobes * .095);
        vec3 tint = snowColor;
        float density = .53 * falloff * falloff;
        if (cloud) {
          falloff *= .85 + .15 * lobes;
          density = (effect == 3.0 ? .91 : .59) * falloff * falloff;
          tint *= 1.0 - (effect == 3.0 ? .43 : .15) * smoothstep(-.29,.75,p.y + .22 * lobes);
        }
        if (fragment) {
          float angle = atan(p.y,p.x) + dot(seed,vec2(3.19,1.47));
          float contour = .74 + sin(angle * 3.0) * .10 + sin(angle * 5.0 + seed.x) * .07;
          float edge = 1.0 - smoothstep(contour - .14,contour,length(p));
          density = edge * .92;
          tint = mix(snowColor * .72,vec3(1.0),1.0 - smoothstep(-.36,.79,p.y + .19 * lobes));
        }
          gl_FragColor = vec4(tint, opacity * density);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const powder = new Points(geometry, material);
  powder.name = 'Contact snow powder';
  powder.frustumCulled = false;
  powder.renderOrder = 2;
  powder.userData.activePuffs = 0;
  powder.userData.activeImpactPuffs = 0;
  powder.userData.activeWakePuffs = 0;
  powder.userData.activeBranchPuffs = 0;
  world.addEntity({ id: 'film-contact-powder', role: 'decoration', object: powder });

  let cursor = 0, impactCursor = rollingCapacity, wakeCursor = wakeStart, branchCursor = branchStart, sequence = 0;
  let richSnow = true;
  function clear() {
    life.fill(0);
    remaining.needsUpdate = true;
    powder.userData.activePuffs = 0;
    powder.userData.activeImpactPuffs = 0;
    powder.userData.activeWakePuffs = 0;
    powder.userData.activeBranchPuffs = 0;
    cursor = sequence = 0;
    impactCursor = rollingCapacity;
    wakeCursor = wakeStart;
    branchCursor = branchStart;
  }
  function setVisible(visible) {
    richSnow = visible;
    if (visible) return;
    life.fill(0, 0, branchStart);
    remaining.needsUpdate = true;
    powder.userData.activeImpactPuffs = powder.userData.activeWakePuffs = 0;
  }
  function emit(x, y, z, vx, vz, count, size, force) {
    if (!richSnow) return;
    for (let i = 0; i < count; i++) {
      sequence++;
      const angle = sequence * 2.399963;
      const pull = .65 + .35 * Math.sin(sequence * 12.21) ** 2;
      const dx = Math.cos(angle), dz = Math.sin(angle);
      const offset = cursor * 3;
      positions.set([x + dx * size * .63, y + .065 + i * .005, z + dz * size * .63], offset);
      velocity.set([vx * .18 + dx * force * pull, force * (.37 + pull * .41), vz * .18 + dz * force * pull], offset);
      sizes[cursor] = size * pull;
      duration[cursor] = sizes[cursor] > .34 ? 1.05 : .62;
      life[cursor] = .84 + pull * .15;
      cursor = (cursor + 1) % rollingCapacity;
    }
    radius.needsUpdate = true;
  }
  function emitLanding(points, yaw, vx, vz, strength) {
    if (!richSnow) return;
    const clouds = Math.round(14 + strength * 18), fragments = Math.round(10 + strength * 21);
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    for (let i = 0; i < clouds + fragments; i++) {
      const cloud = i < clouds;
      const [x, y, z] = points[i % points.length];
      const angle = ++sequence * 2.399963;
      const spread = .46 + .54 * Math.sin(sequence * 5.15) ** 2;
      const lateral = Math.cos(angle), fore = Math.sin(angle) * (cloud ? .53 : .79);
      const dx = lateral * cos + fore * sin, dz = -lateral * sin + fore * cos;
      const speed = (cloud ? 1.55 + strength * 2.55 : 1.80 + strength * 3.9) * spread;
      const i3 = impactCursor * 3;
      positions[i3] = x + dx * .12;
      positions[i3 + 1] = y + (cloud ? .11 : .07);
      positions[i3 + 2] = z + dz * .12;
      velocity[i3] = dx * speed - vx * (cloud ? .09 : .07);
      velocity[i3 + 1] = cloud ? .26 + spread * strength * .68 : .78 + spread * (1.2 + strength * 2.6);
      velocity[i3 + 2] = dz * speed - vz * (cloud ? .09 : .07);
      sizes[impactCursor] = cloud ? (.24 + strength * .22) * (.64 + spread * .36) : .022 + spread * (.032 + strength * .037);
      duration[impactCursor] = cloud ? .80 + .54 * strength + spread * .21 : .52 + .38 * strength;
      kinds[impactCursor] = cloud ? 1 : 2;
      life[impactCursor] = 1;
      impactCursor = impactCursor + 1 === wakeStart ? rollingCapacity : impactCursor + 1;
    }
    radius.needsUpdate = kind.needsUpdate = true;
  }
  function emitWake(x, y, z, dx, dz, speed, slip, width, upslopeBehind) {
    if (!richSnow) return;
    const force = Math.min(1, .21 + speed * .055 + slip * .098);
    const cloudCount = 2 + Math.round(force * 3), chunks = 2 + Math.round(force * 2);
    for (let i = 0; i < cloudCount + chunks; i++) {
      const cloud = i < cloudCount;
      const jitter = Math.sin(++sequence * 2.399963);
      const power = .45 + .55 * Math.sin(sequence * 4.713 + .7) ** 2;
      const side = jitter * width * .91;
      const back = (.72 + speed * .173 + slip * .19) * power;
      const scatter = jitter * (.40 + force * 1.32) * power;
      const offset = wakeCursor * 3;
      positions[offset] = x + dz * side - dx * .13 * power;
      positions[offset + 1] = y + (cloud ? .095 : .052);
      positions[offset + 2] = z - dx * side - dz * .13 * power;
      velocity[offset] = -dx * back + dz * scatter;
      const lift = cloud ? .24 + force * .55 + power * .32 : .57 + power * (.91 + force * 1.43);
      velocity[offset + 1] = lift + back * upslopeBehind;
      velocity[offset + 2] = -dz * back - dx * scatter;
      sizes[wakeCursor] = cloud ? (.17 + force * .34 + width * .17) * (.74 + .26 * power) : .016 + power * (.019 + force * .027);
      duration[wakeCursor] = cloud ? .65 + .36 * force + power * .18 : .38 + .32 * power;
      kinds[wakeCursor] = cloud ? 3 : 4;
      life[wakeCursor] = 1;
      wakeCursor = wakeCursor + 1 === branchStart ? wakeStart : wakeCursor + 1;
    }
    radius.needsUpdate = kind.needsUpdate = true;
  }
  function emitBranches(tree, outward, strength) {
    const cloudCount = richSnow ? 8 + Math.round(strength * 8) : 5;
    const direction = Math.atan2(outward.z, outward.x);
    for (let i = 0; i < cloudCount; i++) {
      const angle = direction + Math.sin(++sequence * 2.399963) * 1.95;
      const variation = .5 + .5 * Math.sin(sequence * 7.17);
      const reach = tree.height * (.085 + .070 * variation);
      const dx = Math.cos(angle), dz = Math.sin(angle);
      const offset = branchCursor * 3;
      positions[offset] = tree.x + dx * reach;
      positions[offset + 1] = tree.y + tree.height * (.215 + .135 * (.5 + .5 * Math.cos(sequence * 3.19)));
      positions[offset + 2] = tree.z + dz * reach;
      velocity[offset] = dx * (.13 + .48 * variation);
      velocity[offset + 1] = -.65 - variation * .95;
      velocity[offset + 2] = dz * (.13 + .48 * variation);
      const floor = snowHeight(positions[offset], positions[offset + 2]) ?? tree.y;
      branchGround[branchCursor - branchStart] = floor;
      sizes[branchCursor] = .17 + .19 * variation;
      duration[branchCursor] = .52 + variation * .45;
      kinds[branchCursor] = 5;
      life[branchCursor] = 1;
      branchCursor = branchCursor + 1 === capacity ? branchStart : branchCursor + 1;
    }
    radius.needsUpdate = kind.needsUpdate = true;
  }
  function update(dt) {
    let activePuffs = 0, activeImpactPuffs = 0, activeWakePuffs = 0, activeBranchPuffs = 0;
    const cloudDrag = Math.exp(-dt * 2.5);
    for (let i = 0; i < capacity; i++) {
      if (life[i] === 0) continue;
      life[i] = Math.max(0, life[i] - dt / duration[i]);
      const offset = i * 3;
      const effect = kinds[i];
      const cloud = effect === 1 || effect === 3 || effect === 5;
      velocity[offset + 1] -= dt * (effect === 5 ? 4.4 : cloud ? .65 : effect ? 8.4 : 1.6);
      if (cloud) {
        velocity[offset] *= cloudDrag;
        velocity[offset + 2] *= cloudDrag;
      }
      for (let axis = 0; axis < 3; axis++) positions[offset + axis] += velocity[offset + axis] * dt;
      if (effect >= 5 && positions[offset + 1] <= branchGround[i - branchStart] + .04) {
        positions[offset + 1] = branchGround[i - branchStart] + .04;
        velocity.fill(0, offset, offset + 3);
        life[i] = Math.min(life[i], .23);
      }
      activePuffs += Number(life[i] > 0);
      activeImpactPuffs += Number(life[i] > 0 && (effect === 1 || effect === 2));
      activeWakePuffs += Number(life[i] > 0 && (effect === 3 || effect === 4));
      activeBranchPuffs += Number(life[i] > 0 && effect >= 5);
    }

    if (activePuffs || powder.userData.activePuffs) {
      material.uniforms.viewportHeight.value = world.renderOutputCanvas.height;
      position.needsUpdate = remaining.needsUpdate = true;
    }
    powder.userData.activePuffs = activePuffs;
    powder.userData.activeImpactPuffs = activeImpactPuffs;
    powder.userData.activeWakePuffs = activeWakePuffs;
    powder.userData.activeBranchPuffs = activeBranchPuffs;
  }
  world.onDispose(() => {
    geometry.dispose();
    material.dispose();
  });
  return { setVisible, clear, emit, emitLanding, emitWake, emitBranches, update, get activePuffs() { return powder.userData.activePuffs; },
    get activeBranchPuffs() { return powder.userData.activeBranchPuffs; },
    get activeWakePuffs() { return powder.userData.activeWakePuffs; },
    get activeImpactPuffs() { return powder.userData.activeImpactPuffs; } };
}
