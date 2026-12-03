import {
  BufferAttribute, BufferGeometry, DataTexture, DodecahedronGeometry, DynamicDrawUsage, Group, InstancedMesh,
  MathUtils, Mesh, MeshLambertMaterial, Object3D, RedFormat, Vector2,
} from 'three';
import { terrainEndZ, terrainStartZ } from './high-relief.js';
import { layout } from './layout.js';

const tileSize = 4;
const subdivisions = 60;
const spacing = tileSize / subdivisions;
const stride = subdivisions + 1;
const vertexCount = stride ** 2;
const atlasSlots = 12;
const tileLimit = atlasSlots ** 2;
const atlasSize = atlasSlots * subdivisions;
const fragmentsPerTile = 72;
const bounds = {
  x: -layout.halfWidth, z: terrainStartZ,
  columns: Math.ceil(2 * layout.halfWidth / tileSize),
  rows: Math.ceil((terrainEndZ - terrainStartZ) / tileSize),
};

const indices = new Uint16Array(subdivisions ** 2 * 6);
for (let row = 0; row < subdivisions; row++) for (let col = 0; col < subdivisions; col++) {
  const i = row * stride + col;
  indices.set([i, i + stride, i + 1, i + 1, i + stride, i + stride + 1], (row * subdivisions + col) * 6);
}

// Keep the original snow everywhere except cells covered by a displaced mesh.
export function cutSnowContactTiles(material, mask) {
  const previousCompile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + ':snow-tile-mask';
  material.onBeforeCompile = shader => {
    previousCompile(shader);
    shader.uniforms.snowTileLookup = { value: mask.lookup };
    shader.uniforms.snowCellMask = { value: mask.cells };
    shader.uniforms.snowTileOrigin = { value: new Vector2(bounds.x, bounds.z) };
    shader.uniforms.snowTileExtent = { value: new Vector2(bounds.columns, bounds.rows) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSnowTileXZ;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvSnowTileXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vSnowTileXZ;
        uniform sampler2D snowTileLookup;
        uniform sampler2D snowCellMask;
        uniform vec2 snowTileOrigin;
        uniform vec2 snowTileExtent;
      `)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        vec2 snowGrid = (vSnowTileXZ - snowTileOrigin) / ${tileSize.toFixed(1)};
        vec2 snowTile = floor(snowGrid);
        if (all(greaterThanEqual(snowTile, vec2(0.0))) && all(lessThan(snowTile, snowTileExtent))) {
          float storedSlot = floor(texture2D(snowTileLookup, (snowTile + .5) / snowTileExtent).r * 255.0 + .5);
          if (storedSlot > .0) {
            float slot = storedSlot - 1.0;
            vec2 slotOrigin = vec2(mod(slot, ${atlasSlots.toFixed(1)}), floor(slot / ${atlasSlots.toFixed(1)}));
            vec2 cell = floor(fract(snowGrid) * ${subdivisions.toFixed(1)});
            vec2 maskUv = (slotOrigin * ${subdivisions.toFixed(1)} + cell + .5) / ${atlasSize.toFixed(1)};
            if (texture2D(snowCellMask, maskUv).r > .5) discard;
          }
        }
      `);
  };
}

export function shadeSnowCompression(material) {
  const previousCompile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + ':snow-compression';
  material.onBeforeCompile = shader => {
    previousCompile(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float snowCompression; varying float vSnowCompression;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSnowCompression = snowCompression;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vSnowCompression;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float compacted = clamp(vSnowCompression * 6.0, 0.0, 1.0);
        float liftedSnow = clamp(-vSnowCompression * 8.0, 0.0, 1.0);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(.59,.74,.84), compacted * .48) * (1.0 + .11 * liftedSnow);
      `);
  };
}

export function createSnowContactField(world, sample, groundMaterials) {
  const lookupData = new Uint8Array(bounds.columns * bounds.rows);
  const cellData = new Uint8Array(atlasSize ** 2);
  const mask = {
    lookup: new DataTexture(lookupData, bounds.columns, bounds.rows, RedFormat),
    cells: new DataTexture(cellData, atlasSize, atlasSize, RedFormat),
  };
  mask.lookup.needsUpdate = mask.cells.needsUpdate = true;
  for (const ground of groundMaterials) ground.userData.snowContactMask = mask;

  const patches = new Group();
  patches.name = 'Deformable snow patches';
  const source = new MeshLambertMaterial({ vertexColors: true });
  source.userData.terrain = 'snow-road';
  source.userData.snowCompression = true;
  const holder = new BufferGeometry();
  holder.setAttribute('position', new BufferAttribute(new Float32Array(0), 3));
  const template = new Mesh(holder, source);
  template.visible = false;
  template.userData.castPresentationShadow = false;
  patches.add(template);
  const fragmentGeometry = new DodecahedronGeometry(1);
  fragmentGeometry.setAttribute('normal', fragmentGeometry.getAttribute('position').clone());
  const fragmentSource = new MeshLambertMaterial({ color: '#f7fafc', emissive: '#edf0f3', emissiveIntensity: .16 });
  fragmentSource.userData.surface = 'snow';
  const fragmentTemplate = new Mesh(fragmentGeometry, fragmentSource);
  fragmentTemplate.visible = false;
  fragmentTemplate.userData.castPresentationShadow = false;
  patches.add(fragmentTemplate);
  world.addEntity({ id: 'film-deformable-snow', role: 'decoration', object: patches });

  const tiles = new Map(), dirty = new Set();
  const available = Array.from({ length: tileLimit }, (_, i) => tileLimit - i - 1);
  const sampled = [0, 0, 0, 0, 0, 1, 0];
  const fragmentPose = new Object3D();
  let lookupDirty = false, cellsDirty = false, sequence = 0, maximumDepth = 0;
  function retire(tile) {
    tiles.delete(tile.key);
    dirty.delete(tile);
    lookupData[tile.key] = 0;
    lookupDirty = true;
    available.push(tile.slot);
    tile.mesh.removeFromParent();
    tile.mesh.geometry.dispose();
    tile.fragments?.removeFromParent();
    tile.fragments?.dispose();
  }
  function tileAt(ix, iz) {
    const key = iz * bounds.columns + ix;
    const existing = tiles.get(key);
    if (existing) return existing;
    if (tiles.size === tileLimit) {
      let oldest;
      for (const tile of tiles.values()) if (!oldest || tile.last < oldest.last) oldest = tile;
      retire(oldest);
    }
    const ox = bounds.x + ix * tileSize, oz = bounds.z + iz * tileSize;
    const positions = new Float32Array(vertexCount * 3), color = new Float32Array(vertexCount * 3);
    const base = new Float32Array(vertexCount), packed = new Float32Array(vertexCount);
    const terrainNormals = new Float32Array(vertexCount * 3);
    for (let row = 0; row < stride; row++) for (let col = 0; col < stride; col++) {
      const i = row * stride + col, x = ox + col * spacing, z = oz + row * spacing;
      const y = sample(MathUtils.clamp(x, -layout.halfWidth, layout.halfWidth), Math.min(z, terrainEndZ), sampled);
      positions.set([x, y ?? 0, z], i * 3);
      base[i] = y ?? 0;
      color.set([sampled[0], sampled[1], sampled[2]], i * 3);
      packed[i] = sampled[3];
      terrainNormals.set([sampled[4], sampled[5], sampled[6]], i * 3);
    }
    const compaction = new Float32Array(vertexCount), berm = new Float32Array(vertexCount);
    const geometry = new BufferGeometry();
    geometry.setIndex(new BufferAttribute(new Uint16Array(indices.length), 1).setUsage(DynamicDrawUsage));
    geometry.setDrawRange(0, 0);
    geometry.setAttribute('position', new BufferAttribute(positions, 3).setUsage(DynamicDrawUsage));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(terrainNormals), 3).setUsage(DynamicDrawUsage));
    geometry.setAttribute('color', new BufferAttribute(color, 3));
    geometry.setAttribute('alpinePacked', new BufferAttribute(packed, 1));
    geometry.setAttribute('snowCompression', new BufferAttribute(new Float32Array(vertexCount), 1).setUsage(DynamicDrawUsage));
    geometry.computeBoundingSphere();
    geometry.boundingSphere.radius += .5;
    const mesh = new Mesh(geometry, template.material);
    mesh.receiveShadow = template.receiveShadow;
    mesh.userData.snowPatch = true;
    patches.add(mesh);
    const slot = available.pop();
    const cellOrigin = Math.floor(slot / atlasSlots) * subdivisions * atlasSize + (slot % atlasSlots) * subdivisions;
    for (let row = 0; row < subdivisions; row++) {
      const start = cellOrigin + row * atlasSize;
      cellData.fill(0, start, start + subdivisions);
    }
    const tile = { key, slot, cellOrigin, last: sequence, mesh, base, terrainNormals, compaction, berm };
    tiles.set(key, tile);
    lookupData[key] = slot + 1;
    lookupDirty = cellsDirty = true;
    return tile;
  }

  function stamp(x, z, yaw, width, length, depth, rim, kind) {
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const tire = kind === 'tire';
    const halfAcross = width * (tire ? 2.05 : 1.34), halfAlong = length * (tire ? 1 : 1.34);
    const xExtent = Math.abs(cos) * halfAcross + Math.abs(sin) * halfAlong;
    const zExtent = Math.abs(sin) * halfAcross + Math.abs(cos) * halfAlong;
    const minX = Math.max(0, Math.floor((x - xExtent - bounds.x) / tileSize));
    const maxX = Math.min(bounds.columns - 1, Math.floor((x + xExtent - bounds.x) / tileSize));
    const minZ = Math.max(0, Math.floor((z - zExtent - bounds.z) / tileSize));
    const maxZ = Math.min(bounds.rows - 1, Math.floor((z + zExtent - bounds.z) / tileSize));
    sequence++;
    let covered = false;
    for (let iz = minZ; iz <= maxZ; iz++) for (let ix = minX; ix <= maxX; ix++) {
      const ox = bounds.x + ix * tileSize - x, oz = bounds.z + iz * tileSize - z;
      const fromX = Math.max(0, Math.ceil((-xExtent - ox) / spacing)), toX = Math.min(subdivisions, Math.floor((xExtent - ox) / spacing));
      const fromZ = Math.max(0, Math.ceil((-zExtent - oz) / spacing)), toZ = Math.min(subdivisions, Math.floor((zExtent - oz) / spacing));
      let tile;
      for (let row = fromZ; row <= toZ; row++) for (let col = fromX; col <= toX; col++) {
        const dx = ox + col * spacing, dz = oz + row * spacing;
        const along = sin * dx + cos * dz, across = cos * dx - sin * dz;
        const worldX = x + dx, worldZ = z + dz;
        let lowered, pushed, loose = 0;
        if (tire) {
          // Sample breakup in world space so overlapping wheel stamps preserve the irregular edges.
          const crust = .5 + .5 * Math.sin(worldX * 8.71 + worldZ * 7.33) * Math.cos(worldZ * 13.79 - worldX * 13.11);
          const cross = Math.abs(across) / (width * (.88 + .24 * crust));
          const run = Math.abs(along) / length;
          const imprint = 1 - MathUtils.smoothstep(run, .40, 1);
          lowered = depth * imprint * (1 - MathUtils.smoothstep(cross, .17, 1.13)) * (.77 + .23 * crust);
          const piled = (1 - MathUtils.smoothstep(Math.abs(cross - 1.36), .07, .46)) * MathUtils.smoothstep(crust, .17, .76);
          pushed = rim * imprint * piled;
          if (cross >= 1.02) loose = pushed;
        } else {
          const footWidth = kind === 'boot' ? width * (along < -.02 ? .86 : 1.04) : width;
          const distance = Math.hypot(across / footWidth, along / length);
          if (distance >= 1.34) continue;
          const grain = .89 + .11 * Math.sin(worldX * 21 + worldZ * 17) ** 2;
          const tread = kind === 'boot' ? .88 + .12 * Math.cos(along * 47) ** 2 : 1;
          lowered = depth * (1 - MathUtils.smoothstep(distance, .36, .98)) * tread;
          pushed = rim * (1 - MathUtils.smoothstep(Math.abs(distance - 1.02), .025, .32)) * grain;
        }
        if (Math.max(lowered, pushed) <= .0002) continue;
        tile ??= tileAt(ix, iz);
        covered = true;
        const i = row * stride + col;
        if (loose > .004 && loose > (tile.looseSnow?.[i] ?? 0)) {
          tile.looseSnow ??= new Float32Array(vertexCount);
          tile.looseSnow[i] = loose;
          dirty.add(tile);
        }
        if (lowered > tile.compaction[i] || pushed > tile.berm[i]) {
          tile.compaction[i] = Math.max(tile.compaction[i], lowered);
          tile.berm[i] = Math.max(tile.berm[i], pushed);
          tile.last = sequence;
          dirty.add(tile);
        }
      }
    }
    return covered;
  }

  function updateFragments(tile, position) {
    if (!tile.looseSnow) return;
    if (!tile.fragments) {
      const mesh = new InstancedMesh(fragmentGeometry, fragmentTemplate.material, fragmentsPerTile);
      mesh.name = 'Displaced tire snow';
      mesh.receiveShadow = fragmentTemplate.receiveShadow;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.boundingSphere = tile.mesh.geometry.boundingSphere;
      tile.fragments = mesh;
      patches.add(mesh);
    }
    const fragments = tile.fragments;
    const baseRow = Math.floor(tile.key / bounds.columns) * subdivisions;
    const baseCol = (tile.key % bounds.columns) * subdivisions;
    let count = 0;
    for (let row = 0; row < subdivisions && count < fragmentsPerTile; row++) {
      for (let col = 0; col < subdivisions && count < fragmentsPerTile; col++) {
        const i = row * stride + col;
        const loose = tile.looseSnow[i];
        if (loose < .006 || tile.compaction[i] > .009) continue;
        const key = Math.imul(baseCol + col, 374761393) ^ Math.imul(baseRow + row, 668265263);
        const noise = ((Math.imul(key ^ key >>> 13, 1274126177) >>> 0) / 4294967296);
        if (noise >= .33) continue;
        const variety = noise / .33;
        const radius = .015 + variety ** 1.9 * .033;
        const vertical = radius * (.36 + (.11 - .04 * variety) * Math.min(4, loose * 200));
        const yaw = variety * Math.PI * 2;
        fragmentPose.position.set(position.getX(i) + Math.sin(yaw) * .019, position.getY(i) + vertical * .27,
          position.getZ(i) + Math.cos(yaw) * .019);
        fragmentPose.rotation.set(.22 * Math.sin(yaw), yaw, .31 * Math.cos(yaw));
        fragmentPose.scale.set(radius * (.77 + .26 * variety), vertical, radius * (1.04 + .28 * variety));
        fragmentPose.updateMatrix();
        fragments.setMatrixAt(count++, fragmentPose.matrix);
      }
    }
    fragments.count = count;
    fragments.instanceMatrix.needsUpdate = true;
  }

  function flush() {
    for (const tile of dirty) {
      const geometry = tile.mesh.geometry;
      const position = geometry.getAttribute('position'), relief = geometry.getAttribute('snowCompression');
      const normal = geometry.getAttribute('normal');
      const at = i => tile.compaction[i] - Math.max(0, tile.berm[i] - tile.compaction[i] * 1.4);
      for (let row = 0; row < stride; row++) for (let col = 0; col < stride; col++) {
        const i = row * stride + col;
        let height = at(i);
        if (row > 0 && row < subdivisions && col > 0 && col < subdivisions) {
          height = height * .68 + (at(i - stride) + at(i + stride) + at(i - 1) + at(i + 1)) * .08;
        }
        position.setY(i, tile.base[i] - height);
        relief.setX(i, height);
        maximumDepth = Math.max(maximumDepth, height);
      }
      updateFragments(tile, position);
      for (let row = 0; row < stride; row++) for (let col = 0; col < stride; col++) {
        const i = row * stride + col, offset = 3 * i;
        const left = col > 0 ? i - 1 : i, right = col < subdivisions ? i + 1 : i;
        const previous = row > 0 ? i - stride : i, next = row < subdivisions ? i + stride : i;
        const dx = (relief.getX(right) - relief.getX(left)) / ((right - left) * spacing);
        const dz = (relief.getX(next) - relief.getX(previous)) / ((next - previous) * spacing / stride);
        // The base normals come from the visible terrain's smooth shading across its ridge triangles.
        const y = tile.terrainNormals[offset + 1];
        const x = tile.terrainNormals[offset] + y * dx;
        const z = tile.terrainNormals[offset + 2] + y * dz;
        const scale = 1 / Math.hypot(x, y, z);
        normal.setXYZ(i, x * scale, y * scale, z * scale);
      }
      const triangleIndices = geometry.index.array;
      let cursor = 0;
      for (let row = 0; row < subdivisions; row++) for (let col = 0; col < subdivisions; col++) {
        const i = row * stride + col;
        const covered = Math.max(Math.abs(relief.getX(i)), Math.abs(relief.getX(i + 1)),
          Math.abs(relief.getX(i + stride)), Math.abs(relief.getX(i + stride + 1))) > .0001;
        const maskIndex = tile.cellOrigin + row * atlasSize + col;
        const value = covered ? 255 : 0;
        if (cellData[maskIndex] !== value) {
          cellData[maskIndex] = value;
          cellsDirty = true;
        }
        if (covered) {
          const start = (row * subdivisions + col) * 6;
          for (let j = 0; j < 6; j++) triangleIndices[cursor++] = indices[start + j];
        }
      }
      geometry.setDrawRange(0, cursor);
      position.needsUpdate = relief.needsUpdate = normal.needsUpdate = geometry.index.needsUpdate = true;
    }
    dirty.clear();
    if (lookupDirty) mask.lookup.needsUpdate = true;
    if (cellsDirty) mask.cells.needsUpdate = true;
    lookupDirty = cellsDirty = false;
  }

  function reset() {
    for (const tile of tiles.values()) retire(tile);
    flush();
    maximumDepth = 0;
  }
  function surfaceHeight(x, z, ground) {
    const gridX = (x - bounds.x) / tileSize, gridZ = (z - bounds.z) / tileSize;
    const ix = Math.floor(gridX), iz = Math.floor(gridZ);
    if (ix < 0 || iz < 0 || ix >= bounds.columns || iz >= bounds.rows) return ground;
    const tile = tiles.get(iz * bounds.columns + ix);
    if (!tile) return ground;
    const tx = (gridX - ix) * subdivisions, tz = (gridZ - iz) * subdivisions;
    const col = Math.min(subdivisions - 1, Math.floor(tx)), row = Math.min(subdivisions - 1, Math.floor(tz));
    if (!cellData[tile.cellOrigin + row * atlasSize + col]) return ground;
    const position = tile.mesh.geometry.getAttribute('position');
    const i = row * stride + col, u = tx - col, v = tz - row;
    if (u + v <= 1) return position.getY(i) * (1 - u - v) + position.getY(i + 1) * u + position.getY(i + stride) * v;
    return position.getY(i + stride + 1) * (u + v - 1) + position.getY(i + 1) * (1 - v) + position.getY(i + stride) * (1 - u);
  }
  world.onDispose(() => {
    reset();
    holder.dispose();
    source.dispose();
    fragmentGeometry.dispose();
    fragmentSource.dispose();
    mask.lookup.dispose();
    mask.cells.dispose();
  });
  return {
    stamp, flush, reset, surfaceHeight,
    syncMaterials() {
      for (const { mesh, fragments } of tiles.values()) {
        mesh.material = template.material;
        mesh.receiveShadow = template.receiveShadow;
        if (!fragments) continue;
        fragments.material = fragmentTemplate.material;
        fragments.receiveShadow = fragmentTemplate.receiveShadow;
      }
    },
    get tileCount() { return tiles.size; },
    get maximumDepth() { return maximumDepth; },
  };
}
