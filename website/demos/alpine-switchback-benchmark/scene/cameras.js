import { BoxGeometry, Euler, MathUtils, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { layout } from './layout.js';

const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight']);

export function installFilmCameras(world, parseCameraDocument, height, lakeLevel, glacierFloor) {
  const followDocument = structuredClone(world.inspectCamera().document);
  let active = 'follow';
  const anchors = new Map();
  const input = new AbortController();
  const { signal } = input;
  const canvas = world.renderOutputCanvas;
  const keys = new Set();
  const angles = new Euler(0, 0, 0, 'YXZ');
  const motion = new Vector3(), right = new Vector3(), forward = new Vector3();
  const shadowAnchor = new Vector3(Infinity, 0, 0);
  const sunOffset = new Vector3(...layout.sunOffset);
  const shadowRay = sunOffset.clone().normalize();
  const shadowRight = new Vector3(0, 1, 0).cross(shadowRay).normalize();
  const shadowUp = new Vector3().crossVectors(shadowRay, shadowRight);
  const sun = world.scene.children.find(node => node.isDirectionalLight);
  let inputHold, pointer, frame, lastTime, speed = 12, followView = 'third-person';
  const changes = new EventTarget();
  function announce(id) {
    active = id;
    changes.dispatchEvent(new Event('change'));
  }
  function focusShadow(target, force = false) {
    if (!sun?.castShadow || !force && shadowAnchor.distanceToSquared(target) < 36 ** 2) return;
    shadowAnchor.copy(target);
    sun.target.position.copy(target);
    const { camera, mapSize } = sun.shadow;
    const texel = (camera.right - camera.left) / mapSize.x;
    const horizontal = target.dot(shadowRight), vertical = target.dot(shadowUp);
    sun.target.position.addScaledVector(shadowRight, Math.round(horizontal / texel) * texel - horizontal);
    sun.target.position.addScaledVector(shadowUp, Math.round(vertical / texel) * texel - vertical);
    // Recenter by whole shadow texels to keep stationary details from shimmering.
    sun.position.copy(sun.target.position).add(sunOffset);
    sun.shadow.needsUpdate = true;
  }
  function stopDrag() {
    if (pointer !== undefined && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
    pointer = undefined;
  }
  function stopFree() {
    cancelAnimationFrame(frame);
    stopDrag();
    keys.clear();
    inputHold?.release();
    inputHold = undefined;
    canvas.classList.remove('free-camera');
  }
  function fly(now) {
    if (active !== 'free') return;
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const camera = world.camera;
    camera.getWorldDirection(forward);
    right.crossVectors(forward, camera.up).normalize();
    const axis = (positive, negative) => Number(keys.has(positive)) - Number(keys.has(negative));
    motion.copy(forward).multiplyScalar(axis('KeyW', 'KeyS')).addScaledVector(right, axis('KeyD', 'KeyA'));
    motion.y += axis('KeyE', 'KeyQ');
    if (motion.lengthSq() > 0) {
      const boost = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 4 : 1;
      camera.position.addScaledVector(motion.normalize(), speed * boost * dt);
      focusShadow(camera.position);
    }
    frame = requestAnimationFrame(fly);
  }
  function enterFree() {
    if (active === 'free') return;
    if (active === 'follow') followView = world.snapshot().camera.viewId ?? 'third-person';
    const camera = world.useAuthoredCamera();
    angles.setFromQuaternion(camera.quaternion);
    inputHold = world.holdPlayerInput();
    canvas.classList.add('free-camera');
    announce('free');
    lastTime = performance.now();
    frame = requestAnimationFrame(fly);
  }
  function point(shot, coordinates) {
    const [x, y, z] = coordinates;
    const base = shot.heightReference === 'terrain' ? height(x, z) : shot.heightReference === 'glacier' ? glacierFloor(x, z)
      : shot.heightReference === 'lake' ? lakeLevel : layout.baseAltitude;
    return new Vector3(x, base + y, z);
  }
  for (const shot of layout.shots) {
    const object = new Mesh(new BoxGeometry(0.01, 0.01, 0.01), new MeshBasicMaterial());
    object.position.copy(point(shot, shot.target));
    object.visible = false;
    const id = 'film-camera-anchor-' + shot.id;
    world.addEntity({ id, role: 'decoration', object });
    anchors.set(shot.id, id);
  }
  function select(id) {
    if (id === 'free') { enterFree(); return; }
    if (id === 'follow') {
      if (active === 'follow') return;
      stopFree();
      world.setCameraFollow({ configuration: parseCameraDocument(followDocument) });
      world.setCameraView(followView);
      announce(id);
      return;
    }
    const shot = layout.shots.find(row => row.id === id);
    if (!shot) throw new Error('UNKNOWN_FILM_SHOT: ' + id);
    if (active === 'follow') followView = world.snapshot().camera.viewId ?? 'third-person';
    stopFree();
    const eye = point(shot, shot.position), target = point(shot, shot.target);
    const arm = eye.clone().sub(target), distance = arm.length();
    const pitch = Math.asin(arm.y / distance), yaw = Math.atan2(arm.x, arm.z);
    const configuration = parseCameraDocument({
      kind: 'world-camera', schemaVersion: 1, defaultViewId: 'third-person',
      activation: 'immediate', binding: { targetEntityId: anchors.get(id) },
      views: { 'third-person': {
        kind: 'third-person',
        overrides: {
          lens: { verticalFovDegrees: shot.fov, nearMeters: 0.1, farMeters: 16000 },
          position: { anchor: { kind: 'origin' }, distanceMeters: distance, subjectTranslationHalfLifeSeconds: 0, armHalfLifeSeconds: 0 },
          orientation: {
            referenceFrame: 'world-up',
            initialPitchRadians: pitch, pitchLimitsRadians: { kind: 'bounded', minimumRadians: -1.5, maximumRadians: 1.5 },
            turnFollow: { mode: 'never' }, recenter: { enabled: false },
          },
          constraints: { collision: { enabled: false } },
          effects: { speedFov: { enabled: false }, speedDistance: { enabled: false } },
          zoom: { range: { kind: 'bounded', minimumDistanceMeters: 1, maximumDistanceMeters: 2000 } },
        },
      } },
      input: { cycleViewIds: [] },
    });
    if (world.cameraMode === 'follow') world.setCameraView('third-person');
    world.setCameraFollow({ configuration });
    world.setCameraOrbit({ yawRadians: yaw, pitchRadians: pitch, distanceMeters: distance });
    focusShadow(target, true);
    announce(id);
  }
  window.addEventListener('keydown', event => {
    if (active === 'take' || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,button,[contenteditable]')) return;
    if (active === 'free' && movementKeys.has(event.code)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      keys.add(event.code);
      return;
    }
    if (event.repeat) return;
    if (event.code === 'Digit0') { event.preventDefault(); select('follow'); }
    if (event.code === 'KeyG') { event.preventDefault(); select(active === 'free' ? 'follow' : 'free'); }
    const index = /^Digit([1-9])$/.exec(event.code);
    if (index && layout.shots[Number(index[1]) - 1]) { event.preventDefault(); select(layout.shots[Number(index[1]) - 1].id); }
  }, { capture: true, signal });
  window.addEventListener('keyup', event => { keys.delete(event.code); }, { signal });
  window.addEventListener('blur', () => { keys.clear(); stopDrag(); }, { signal });
  canvas.addEventListener('pointerdown', event => {
    if (active !== 'free' || event.button !== 0 || pointer !== undefined) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
  }, { capture: true, signal });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== pointer) return;
    angles.y -= event.movementX * 0.003;
    angles.x = MathUtils.clamp(angles.x - event.movementY * 0.003, -1.55, 1.55);
    world.camera.quaternion.setFromEuler(angles);
  }, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, event => { if (event.pointerId === pointer) stopDrag(); }, { signal });
  }
  canvas.addEventListener('wheel', event => {
    if (active !== 'free') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    speed = MathUtils.clamp(speed * (event.deltaY < 0 ? 1.3 : 1 / 1.3), 1.5, 150);
  }, { capture: true, passive: false, signal });
  const stopObserving = world.onRender(() => {
    if (active !== 'follow') return;
    focusShadow(world.camera.position);
    const view = world.inspectCamera().resolved?.viewId;
    if (view && view !== followView) {
      followView = view;
      announce('follow');
    }
  });
  world.onDispose(() => { stopFree(); stopObserving(); input.abort(); });
  return {
    select,
    useTakeCamera() {
      stopFree();
      const camera = world.useAuthoredCamera();
      announce('take');
      return camera;
    },
    changes,
    get activeShot() { return active; },
    shots: layout.shots.map(({ id, label }, index) => ({ id, label, key: index < 9 ? String(index + 1) : '' })),
    refreshLighting() {
      const shot = layout.shots.find(row => row.id === active);
      focusShadow(shot ? point(shot, shot.target) : world.camera.position, true);
    },
    follow: {
      get view() { return active === 'follow' ? world.snapshot().camera.viewId : followView; },
      select(view) {
        select('follow');
        world.setCameraView(view);
        followView = view;
        announce('follow');
      },
    },
  };
}
