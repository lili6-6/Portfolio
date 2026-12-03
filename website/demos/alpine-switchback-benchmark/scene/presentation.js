import { ACESFilmicToneMapping, BufferAttribute, CanvasTexture, Color, CubeCamera, DirectionalLight, FogExp2, HemisphereLight, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, NoToneMapping, Quaternion, RepeatWrapping, SRGBColorSpace, Vector2, Vector3, WebGLCubeRenderTarget } from 'three';
import { layout } from './layout.js';
import { addSnowCoating, addTerrainSurface, createAlpineSky } from './alpine-surfaces.js';
import { loadMaterialLibrary, setSidingProjection, setStoneProjection, setTrimProjection } from './material-library.js';
import { addWinterSurface } from './winter-surfaces.js';
import { cutSnowContactTiles, shadeSnowCompression } from './snow-contact-field.js';
import { shadeWindwardIce } from './windward-ice.js';
import { installSnowfall } from './snowfall.js';
import { makeAccessMask, shadeAccessPaths } from './site-layout.js';
import { applyMountainSunlight, bakeMountainSunlight } from './mountain-light.js';
import { createFilmRenderBudget } from './film-render-budget.js';

const generatedSurfaces = new Set(['wood', 'end-grain', 'painted-wood', 'bark', 'metal', 'fabric']);
const lightingLods = [
  { ambient: .13, sky: '#a6c5f2', bounce: '#9eabb8', fill: .78, sun: '#ffe0b4', key: 3.45, exposure: .96, local: 1.15 },
  { ambient: .24, sky: '#c3d5ed', bounce: '#b8bbc0', fill: .88, sun: '#fff0dc', key: 1.79, exposure: 1, local: .28 },
  { ambient: .59, sky: '#ffffff', bounce: '#ffffff', fill: 0, sun: '#ffffff', key: 1.55, exposure: 1, local: 0 },
];

// Albedo, height and roughness describe different properties of each finish.
function surfaceTextures(kind) {
  const channels = Array.from({ length: 3 }, () => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
    const context = canvas.getContext('2d');
    return { canvas, context, pixels: context.createImageData(256, 256) };
  });
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    let hash = Math.imul(x + 37, 374761393) ^ Math.imul(y + 19, 668265263);
    hash = Math.imul(hash ^ hash >>> 16, 2246822507);
    hash = Math.imul(hash ^ hash >>> 13, 3266489909);
    const noise = ((hash ^ hash >>> 16) >>> 0) / 4294967295;
    const u = x * Math.PI / 128, v = y * Math.PI / 128;
    const knotWarp = Math.sin(v - 1.7) * (1 + .65 * Math.sin(u + .3)) + .28 * Math.sin(2 * u + v);
    const grain = Math.sin(31 * v + 3.1 * knotWarp + Math.sin(7 * v + u)) * .48
      + Math.sin(14 * v + 2 * knotWarp) * .35 + Math.sin(73 * v + u * 2 + knotWarp) * .17;
    const knots = Math.sin(Math.hypot((x - 118) * .68, y - 134) * .64 + .63 * Math.sin(u + v));
    const mottled = .46 * Math.sin(u * 3 + Math.cos(v * 4)) + .31 * Math.sin(v * 8 + Math.cos(u * 5)) + .23 * (noise - .5);
    let color = .88 + grain * .15 + (noise - .5) * .05;
    let relief = .54 + grain * .27 + (noise - .5) * .052;
    let roughness = .72 + grain * .11 + (noise - .5) * .07;
    if (kind === 'end-grain') { color = .87 + knots * .12; relief = .50 + knots * .23; roughness = .76 + knots * .075; }
    if (kind === 'painted-wood') { color = .94 + grain * .065 + mottled * .065; relief = .54 + grain * .13; roughness = .59 + mottled * .19; }
    if (kind === 'bark') { color = .74 + grain * .21 + mottled * .09; relief = .53 + grain * .39; roughness = .94 + grain * .044; }
    if (kind === 'metal') { color = .91 + mottled * .13; relief = .49 + mottled * .25 + (noise - .5) * .08; roughness = .46 + mottled * .23; }
    if (kind === 'fabric') {
      const weave = Math.cos(u * 47) * Math.cos(v * 54);
      color = .91 + weave * .06 + mottled * .05; relief = .52 + weave * .29; roughness = .93 + weave * .055;
    }
    const index = (y * 256 + x) * 4;
    for (const [layer, value] of [color, relief, roughness].entries()) {
      const pixels = channels[layer].pixels.data;
      pixels[index] = pixels[index + 1] = pixels[index + 2] = Math.round(Math.max(0, Math.min(1, value)) * 255);
      pixels[index + 3] = 255;
    }
  }
  const [albedo, height, roughness] = channels.map(({ canvas, context, pixels }, index) => {
    context.putImageData(pixels, 0, 0);
    const texture = new CanvasTexture(canvas);
    texture.name = kind + ['-albedo', '-height', '-roughness'][index];
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
  });
  albedo.colorSpace = SRGBColorSpace;
  return { albedo, height, roughness };
}

export function createPresentation(world, sun, winter, campEffects, groundHeight, terrainLightHeight, interactive) {
  const maps = new Map(), variants = new Map();
  const meshes = [], ambient = [], pointLights = [];
  const changes = new EventTarget();
  const renderer = world.renderer;
  const viewport = new Vector2();
  const lastCameraPosition = new Vector3(Infinity, 0, 0), lastCameraRotation = new Quaternion();
  const fullPixelRatio = renderer.getPixelRatio();
  let renderBudget;
  const fill = new HemisphereLight('#d1e2f1', '#c3cdd5', 1.59);
  const neutralFill = new DirectionalLight('#ffffff', .63);
  neutralFill.position.set(123, 100, 120);
  const snowHaze = new FogExp2('#c3d3e1', 0);
  const snowfall = installSnowfall(world, sun, groundHeight);
  const access = makeAccessMask();
  let sky, mountainSunlight, neutralReflection, lakeReflection, scans, scanPromise, summary, active, disposed = false, generation = 0;
  const stopFrameTiming = interactive ? world.onFrameTiming(frame => {
    if (!active?.lighting || !frame.rendered) return;
    renderer.getSize(viewport);
    // Small windows are mainly constrained by simulation and draw submission.
    // A large canvas can reduce fill cost while retaining every quality feature.
    if (viewport.x * viewport.y * fullPixelRatio ** 2 < 1_400_000) {
      renderBudget?.restore();
      renderBudget = undefined;
      return;
    }
    renderBudget ??= createFilmRenderBudget(renderer, true);
    const camera = world.camera;
    const rider = world.humanoid.simulation.actors.get('rider');
    const velocity = rider?.vehicle?.velocity ?? rider?.player.velocity;
    const still = (!velocity || velocity.lengthSq() < .01) &&
      lastCameraPosition.distanceToSquared(camera.position) < .000004 &&
      Math.abs(lastCameraRotation.dot(camera.quaternion)) > .999999;
    lastCameraPosition.copy(camera.position);
    lastCameraRotation.copy(camera.quaternion);
    renderBudget.beforeDraw(frame.sampledAtMilliseconds, still, false);
  }) : null;
  function textures(kind) { if (!maps.has(kind)) maps.set(kind, surfaceTextures(kind)); return maps.get(kind); }

  world.scene.traverse(object => {
    if (object.isAmbientLight) ambient.push(object);
    if (object.isPointLight) pointLights.push({ object, intensity: object.intensity, maximumLod: object.userData.maximumLightingLod ?? 1 });
    if (!object.isMesh || !(object.layers.mask & 1)) return;
    if (object.material.isShaderMaterial) return;
    const source = object.material;
    meshes.push({
      object, source,
      shadowCaster: object.userData.castPresentationShadow ??
        (object.castShadow || object.isSkinnedMesh || object.isInstancedMesh || object.geometry.getAttribute('position').count < 3000),
      shadowReceiver: object.userData.receivePresentationShadow ?? true,
      visibility: object.userData.presentationVisibility ?? source.userData?.presentationVisibility,
      detail: object.userData.modelDetail,
    });
  });
  sun.target.position.set(-5, layout.baseAltitude, 20);
  sun.position.set(-5 + layout.sunOffset[0], layout.baseAltitude + layout.sunOffset[1], 20 + layout.sunOffset[2]);
  world.scene.add(sun.target);
  world.configureShadowLight(sun);
  sun.shadow.autoUpdate = false;
  let lightLevel = 2;
  const lightAnchor = new Vector3(Infinity, 0, 0), eye = new Vector3();
  const beforeLights = world.scene.onBeforeRender;
  world.scene.onBeforeRender = function (renderer, scene, camera, ...args) {
    beforeLights.call(this, renderer, scene, camera, ...args);
    // The shadow map and color pass must see the same interpolated skeleton and chassis.
    if (camera === world.camera && sun.castShadow && renderer.shadowMap.enabled) sun.shadow.needsUpdate = true;
    camera.getWorldPosition(eye);
    if (lightAnchor.distanceToSquared(eye) < 4 ** 2) return;
    lightAnchor.copy(eye);
    const nearby = [];
    for (const light of pointLights) {
      const { object, maximumLod } = light;
      const range = Math.min(125, Math.max(35, object.distance + 25));
      const distance = object.getWorldPosition(eye).distanceToSquared(lightAnchor);
      object.visible = false;
      if (lightLevel <= maximumLod && distance <= range * range) nearby.push({ object, distance });
    }
    nearby.sort((a, b) => a.distance - b.distance);
    for (const { object } of nearby.slice(0, lightLevel ? 2 : 6)) object.visible = true;
  };

  function prepare(profile) {
    if (variants.has(profile.id)) return variants.get(profile.id);
    const materials = new Map();
    let texturedMeshes = 0, visibleMeshes = 0, modelTriangles = 0;
    function ensureUv(object, source) {
      if (!profile.textures || object.geometry.getAttribute('uv') || source.userData?.terrain) return;
      const position = object.geometry.getAttribute('position'), uv = new Float32Array(position.count * 2);
      for (let i = 0; i < position.count; i++) { uv[i * 2] = position.getX(i) / 12; uv[i * 2 + 1] = position.getZ(i) / 12; }
      object.geometry.setAttribute('uv', new BufferAttribute(uv, 2));
    }
    function convert(source) {
      if (materials.has(source)) return materials.get(source);
      const terrain = source.userData.terrain;
      const surface = source.userData.surface ?? (terrain === 'ridge' ? 'stone' : terrain ? 'snow' : 'generic');
      const useColor = profile.color || source.userData.keepCharacterPalette;
      const common = {
        color: useColor ? source.color?.clone() ?? new Color('white') : new Color('#d7d7d7'),
        vertexColors: Boolean(useColor && source.vertexColors),
        side: source.side, transparent: source.transparent, opacity: source.opacity,
        depthWrite: source.depthWrite, depthTest: source.depthTest, alphaTest: source.alphaTest,
        polygonOffset: source.polygonOffset, polygonOffsetFactor: source.polygonOffsetFactor, polygonOffsetUnits: source.polygonOffsetUnits,
      };
      const figureEffect = source.isMeshBasicMaterial && (source.transparent || source.map);
      const result = profile.textures && figureEffect ? new MeshBasicMaterial(common)
        : profile.textures ? new MeshStandardMaterial({
        ...common, roughness: source.roughness ?? 0.86, metalness: source.metalness ?? 0,
        emissive: profile.lighting ? source.emissive?.clone() ?? new Color('black') : new Color('black'),
        emissiveIntensity: profile.lighting ? source.emissiveIntensity ?? 0 : 0,
      }) : new MeshLambertMaterial(common);
      if (profile.textures) {
        if (source.map) {
          result.map = source.map;
          if (result.isMeshStandardMaterial) {
            result.normalMap = source.normalMap ?? null;
            result.roughnessMap = source.roughnessMap ?? null; result.metalnessMap = source.metalnessMap ?? null;
          }
        } else if ((terrain !== 'ridge' || source.userData.rockScan) && scans.apply(result, surface, source.userData.scanTint)) {
          if (surface === 'siding') setSidingProjection(result);
          if (surface === 'snow' && !terrain) addSnowCoating(result);
          if (source.userData.scanNormal !== undefined) result.normalScale.multiplyScalar(source.userData.scanNormal);
        } else if (generatedSurfaces.has(surface)) {
          const generated = textures(surface);
          result.map = generated.albedo; result.bumpMap = generated.height; result.roughnessMap = generated.roughness;
          result.roughness = 1;
          result.bumpScale = surface === 'bark' ? .024 : surface === 'metal' || surface === 'fabric' ? .006 : .012;
          setTrimProjection(result, surface);
        }
        if (terrain) addTerrainSurface(result, terrain, profile.lod.model === 0, source.userData.snowfieldHalfWidth,
          snowfall.groundWeather, profile.lighting ? sky : undefined);
        if (source.userData.rockScan) {
          const range = Boolean(source.userData.snowfieldHalfWidth);
          if (range) result.color.copy(common.color);
          setStoneProjection(result, range);
        }
        if (surface === 'metal' || surface === 'glass') {
          result.envMap = profile.lighting ? sky : neutralReflection;
          result.envMapIntensity = surface === 'metal' ? 1.03 : .83;
        }
        const winterSurface = source.userData.winterSurface;
        if (winterSurface) {
          addWinterSurface(result, winterSurface, source.userData.winterTime);
          result.envMap = profile.lighting ? sky : neutralReflection;
          result.envMapIntensity = winterSurface === 'water' ? .9 : .57;
        }
      }
      if (profile.color && terrain === 'snow-road') shadeWindwardIce(result, profile.textures);
      if (profile.color && terrain === 'snow-road') shadeAccessPaths(result, access);
      if (source.userData.snowContactMask) cutSnowContactTiles(result, source.userData.snowContactMask);
      if (profile.color && source.userData.snowCompression) shadeSnowCompression(result);
      if (profile.lighting && result.isMeshStandardMaterial) applyMountainSunlight(result, mountainSunlight, source.userData.directLight);
      result.name = profile.id + ':' + (source.name || surface);
      result.userData.presentationProfile = profile.id; result.userData.surface = surface;
      materials.set(source, result); return result;
    }
    const items = meshes.map(record => {
      const { object, source, visibility, detail, shadowCaster, shadowReceiver } = record;
      ensureUv(object, source);
      const material = Array.isArray(source) ? source.map(convert) : convert(source);
      const list = Array.isArray(material) ? material : [material];
      const inDetail = !detail || profile.modelDetail >= detail[0] && profile.modelDetail <= detail[1];
      const inEffects = visibility === 'textured' ? profile.textures : visibility === 'blockout' ? !profile.textures : true;
      const enabled = inDetail && inEffects;
      if (enabled && (detail || visibility || object.visible)) {
        visibleMeshes++;
        const count = object.geometry.index?.count ?? object.geometry.getAttribute('position').count;
        const { start, count: drawCount } = object.geometry.drawRange;
        modelTriangles += Math.min(count - start, drawCount) / 3 * (object.isInstancedMesh ? object.count : 1);
        if (list.some(value => value.map)) texturedMeshes++;
      }
      return {
        object, material, visible: detail || visibility ? enabled : undefined,
        castShadow: profile.lighting && shadowCaster && !list.some(value => value.transparent || value.isMeshBasicMaterial),
        receiveShadow: profile.lighting && shadowReceiver,
      };
    });
    const variant = {
      items,
      materials,
      summary: {
        id: profile.id, detail: profile.detail, lod: { ...profile.lod }, modelDetail: profile.modelDetail,
        meshes: meshes.length, visibleMeshes, modelTriangles, texturedMeshes, generatedTextureSets: profile.textures ? maps.size : 0,
        scannedTextureSets: profile.textures ? scans.size : 0, shadowsEnabled: profile.lighting,
        mountainSunShadows: profile.lighting ? mountainSunlight.stats : undefined,
      },
    };
    variants.set(profile.id, variant);
    return variant;
  }

  function applyLighting(profile) {
    renderBudget?.restore();
    renderBudget = undefined;
    const lit = profile.lighting;
    const level = profile.lod.lighting;
    lightLevel = level;
    lightAnchor.x = Infinity;
    const rig = lightingLods[level];
    for (const object of ambient) { object.color.set('#ffffff'); object.intensity = rig.ambient; }
    for (const { object, intensity, maximumLod } of pointLights) {
      object.visible = level <= maximumLod;
      object.intensity = rig.local * intensity;
      object.userData.lightingLod = level;
      object.userData.profileIntensity = object.intensity;
    }
    sun.color.set(rig.sun);
    sun.intensity = rig.key;
    sun.castShadow = lit;
    sun.shadow.needsUpdate = lit;
    renderer.shadowMap.enabled = lit;
    renderer.shadowMap.needsUpdate = lit;
    renderer.toneMapping = lit ? ACESFilmicToneMapping : NoToneMapping;
    renderer.toneMappingExposure = rig.exposure;
    fill.color.set(rig.sky);
    fill.groundColor.set(rig.bounce);
    fill.intensity = rig.fill;
    if (rig.fill) world.scene.add(fill);
    else fill.removeFromParent();
    if (rig.fill) neutralFill.removeFromParent();
    else world.scene.add(neutralFill);
    snowHaze.density = profile.weather.haze;
    world.scene.fog = snowHaze.density ? snowHaze : null;
    world.scene.background = lit ? sky : new Color(profile.color ? '#b8c3cb' : '#babec2');
  }

  async function select(profile) {
    const request = ++generation;
    if (disposed || active?.id === profile.id) return false;
    if (profile.textures && !scans) {
      scanPromise ??= loadMaterialLibrary(renderer).then(loaded => {
        if (disposed) loaded.dispose();
        else scans = loaded;
      }).catch(error => { scanPromise = undefined; throw error; });
      try { await scanPromise; }
      catch (error) { if (request === generation && !disposed) throw error; else return false; }
    }
    if (disposed || request !== generation) return false;
    if (profile.lighting) {
      sky ??= createAlpineSky();
      mountainSunlight ??= bakeMountainSunlight(terrainLightHeight, layout.sunOffset);
    }
    else if (profile.textures) neutralReflection ??= createAlpineSky(true);
    const variant = prepare(profile);
    for (const { object, material, visible, castShadow, receiveShadow } of variant.items) {
      object.material = material;
      object.receiveShadow = receiveShadow;
      object.castShadow = castShadow;
      if (visible !== undefined) object.visible = visible;
    }
    applyLighting(profile);
    campEffects.select(profile);
    if (profile.lighting) {
      if (!lakeReflection) {
        lakeReflection = new WebGLCubeRenderTarget(192);
        const camera = new CubeCamera(.5, 8000, lakeReflection);
        camera.position.fromArray(winter.reflectionOrigin);
        winter.lakeSurface.visible = false;
        snowfall.root.visible = false;
        renderer.shadowMap.enabled = false;
        try { camera.update(renderer, world.scene); }
        finally {
          winter.lakeSurface.visible = true;
          snowfall.root.visible = true;
          renderer.shadowMap.enabled = true;
        }
      }
      winter.lakeSurface.material.envMap = lakeReflection.texture;
      winter.lakeSurface.material.envMapIntensity = 1.15;
      winter.lakeSurface.material.needsUpdate = true;
    }
    snowfall.select(profile);
    active = profile;
    summary = variant.summary;
    changes.dispatchEvent(new Event('change'));
    return true;
  }

  world.onDispose(() => {
    disposed = true;
    stopFrameTiming?.();
    renderBudget?.restore();
    for (const { materials } of variants.values()) for (const material of materials.values()) material.dispose();
    for (const { albedo, height, roughness } of maps.values()) { albedo.dispose(); height.dispose(); roughness.dispose(); }
    scans?.dispose();
    sky?.dispose();
    mountainSunlight?.texture.dispose();
    neutralReflection?.dispose();
    lakeReflection?.dispose();
    access.texture.dispose();
  });
  return { select, changes, get id() { return active?.id; }, get profile() { return active; }, get summary() { return summary; } };
}
