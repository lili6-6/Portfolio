import { presentationProfiles, rememberPresentation } from './render-profiles.js';

export function installSceneTools(camera, presentation, canvas, { playPerformance, replay, leavePerformance } = {}) {
  const panel = document.querySelector('#camera-panel');
  const quality = document.querySelector('#quality-panel');
  const toolbar = document.querySelector('#scene-toolbar');
  const status = panel.querySelector('[data-camera-status]');
  const modes = panel.querySelector('[data-camera-modes]');
  const shots = panel.querySelector('[data-camera-shots]');
  const follow = panel.querySelector('[data-camera-follow]');
  const help = panel.querySelector('[data-camera-help]');
  const buttons = new Map();
  const followButtons = new Map(), qualityButtons = new Map();
  const events = new AbortController();
  const { signal } = events;
  const labels = new Map(camera.shots.map(shot => [shot.id, shot.label]));
  labels.set('follow', '人物跟随');
  labels.set('free', '自由相机');
  labels.set('take', '演出模式');

  let openPanel = null, request = 0;
  const toolbarButtons = [...toolbar.querySelectorAll('[data-open-tools]')];
  function setOpen(next, focus = false) {
    openPanel = next;
    panel.hidden = next !== 'camera';
    quality.hidden = next !== 'quality';
    for (const control of toolbarButtons) control.setAttribute('aria-expanded', String(control.dataset.openTools === next));
    if (!next) canvas.focus({ preventScroll: true });
    else if (focus) (next === 'camera' ? panel : quality).querySelector('header button').focus();
  }
  function togglePanel(id, focus = false) {
    toolbar.hidden = false;
    setOpen(openPanel === id ? null : id, focus);
  }
  function toggleToolbar() {
    toolbar.hidden = !toolbar.hidden;
    setOpen(null);
  }
  function button(parent, label, key, action) {
    const control = document.createElement('button');
    control.type = 'button';
    control.textContent = label;
    if (key) {
      const shortcut = document.createElement('kbd');
      shortcut.textContent = key;
      control.append(shortcut);
    }
    control.addEventListener('click', event => {
      action();
      if (event.detail) canvas.focus({ preventScroll: true });
    }, { signal });
    parent.append(control);
    return control;
  }
  if (replay) button(toolbar, '重播', 'R', replay);
  const qualityOptions = quality.querySelector('[data-quality-options]');
  const qualityStatus = quality.querySelector('[data-quality-status]');
  const activeQuality = toolbar.querySelector('[data-active-quality]');
  function syncQuality() {
    for (const [id, control] of qualityButtons) control.setAttribute('aria-pressed', String(id === presentation.id));
    if (activeQuality && presentation.profile) activeQuality.textContent =
      presentation.id === 'lit' ? '光影 · LOD0' : presentation.profile.label;
  }
  async function selectQuality(profile) {
    const current = ++request;
    qualityOptions.setAttribute('aria-busy', 'true');
    qualityStatus.textContent = profile.id === presentation.id ? '' : ('正在切换到' + profile.label + '…');
    try {
      if (await presentation.select(profile)) {
        rememberPresentation(profile.id);
        const url = new URL(location.href);
        url.searchParams.set('quality', profile.id);
        history.replaceState(history.state, '', url);
        document.title = 'Z 字雪脊 · ' + profile.label;
      }
      if (current === request) qualityStatus.textContent = '';
    } catch (error) {
      if (current === request) qualityStatus.textContent = '画质切换失败，可以重试。';
      console.error('PRESENTATION_SWITCH_FAILED', error);
    } finally {
      if (current === request) qualityOptions.setAttribute('aria-busy', 'false');
    }
  }
  for (const profile of presentationProfiles) {
    const control = button(qualityOptions, profile.label, '', () => void selectQuality(profile));
    control.title = profile.description;
    control.setAttribute('aria-description', profile.description);
    const level = document.createElement('span');
    level.className = 'quality-level';
    level.setAttribute('aria-hidden', 'true');
    level.textContent = profile.modelLabel + ' · ' + profile.weather.label;
    const mark = document.createElement('span');
    mark.className = 'quality-mark';
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = '✓';
    level.append(mark);
    control.append(level);
    qualityButtons.set(profile.id, control);
  }
  syncQuality();
  presentation.changes.addEventListener('change', syncQuality, { signal });
  const selectCamera = leavePerformance ?? camera.select;
  for (const [id, key] of [['follow', '0'], ['free', 'G']]) {
    buttons.set(id, button(modes, labels.get(id), leavePerformance ? '' : key, () => selectCamera(id)));
  }
  if (playPerformance) {
    const control = button(modes, labels.get('take'), '', () => { setOpen(null); playPerformance(); });
    control.classList.add('performance-mode');
    buttons.set('take', control);
  }
  for (const [view, label] of [['third-person', '追尾'], ['shoulder', '肩越'], ['first-person', '第一人称']]) {
    followButtons.set(view, button(follow, label, '', () => {
      if (leavePerformance) leavePerformance('follow', view);
      else camera.follow.select(view);
    }));
  }
  camera.shots.forEach(({ id, label, key }) => {
    buttons.set(id, button(shots, label, leavePerformance ? '' : key, () => selectCamera(id)));
  });
  function update() {
    status.textContent = labels.get(camera.activeShot);
    for (const [id, control] of buttons) control.setAttribute('aria-pressed', String(id === camera.activeShot));
    for (const [id, control] of followButtons) control.setAttribute('aria-pressed', String(camera.activeShot === 'follow' && camera.follow.view === id));
    help.textContent = camera.activeShot === 'take'
      ? '按 R 重播。选择其他镜头返回勘景。'
      : camera.activeShot === 'free'
        ? '按住左键拖动视角，WASD 移动，Q / E 下降 / 上升，Shift 加速，滚轮调速。'
        : '跟随模式下用 WASD 控制人物，V 切换视角。';
  }
  update();
  camera.changes.addEventListener('change', update, { signal });
  for (const control of toolbarButtons) control.addEventListener('click', event => togglePanel(control.dataset.openTools, event.detail === 0), { signal });
  toolbar.querySelector('[data-hide-tools]').addEventListener('click', toggleToolbar, { signal });
  panel.querySelector('[data-close-camera]').addEventListener('click', () => setOpen(null), { signal });
  quality.querySelector('[data-close-quality]').addEventListener('click', () => setOpen(null), { signal });
  window.addEventListener('keydown', event => {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    const action = {
      KeyC: () => togglePanel('camera', true),
      KeyP: () => togglePanel('quality', true), KeyH: toggleToolbar, KeyR: replay,
    }[event.code];
    if (!action && !(event.code === 'Escape' && openPanel)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (action) action();
    else setOpen(null);
  }, { capture: true, signal });
  toolbar.hidden = false;
  return () => events.abort();
}
