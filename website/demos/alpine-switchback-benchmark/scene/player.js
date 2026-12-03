import { selectedProfile } from './render-profiles.js';
import { installSceneTools } from './camera-panel.js';
import { createPlayback } from './playback.js';
import { layout } from './layout.js';
import { performanceSequence } from './performance-shots.js';

const pageOptions = new URLSearchParams(location.search);
const takeId = pageOptions.get('take');
const fullPerformance = pageOptions.get('sequence') === performanceSequence;
const loadingScreen = document.querySelector('#loading');
const loadingLabel = loadingScreen.querySelector('#loading-label');
loadingLabel.textContent = selectedProfile.label;
document.title = 'Z 字雪脊 · ' + selectedProfile.label;
function ready() {
  loadingScreen.remove();
  window.__ALPINE_PRESENTATION_READY__ = true;
}
function reportError(error) {
  window.__ALPINE_BOOT_ERROR__ = { ...error, name: error?.name, message: error?.message, stack: error?.stack };
  console.error('FILM_BOOT_FAILED', window.__ALPINE_BOOT_ERROR__);
  const loading = document.querySelector('#loading');
  if (loading) {
    const retry = new URL(location.href);
    retry.searchParams.set('quality', 'color');
    loading.innerHTML = '<span>场景加载失败</span><a>用彩模档重试</a>';
    loading.querySelector('a').href = retry.href;
  }
}
try {
  await import('../runtime/bridge.js');
  await import('../compiled/cinematic-entry.js');
  const { world } = window.__WORLDKIT_STREAM_WORLD__;
  const film = window.__ALPINE_FILM__;
  const { camera, presentation, snowContacts } = film;
  const playback = createPlayback(world, () => presentation.profile);
  window.__ALPINE_PLAYBACK__ = playback;
  function switchMode({ take, sequence, shot, view }) {
    const url = new URL(location.href);
    url.searchParams.set('quality', presentation.id);
    for (const [key, value] of Object.entries({ take, sequence, shot, view })) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    location.assign(url);
  }
  const playFullPerformance = () => switchMode({ take: layout.campTake.id, sequence: performanceSequence });
  if (takeId === layout.campTake.id) {
    const { createCampTake } = await import('./camp-take.js');
    const campTake = createCampTake(camera, snowContacts, ready);
    const take = fullPerformance
      ? (await import('./performance-take.js')).createPerformanceTake(campTake, film)
      : campTake;
    const toolbar = document.querySelector('#scene-toolbar');
    const replay = async () => {
      if (playback.status === 'playing') return;
      toolbar.hidden = true;
      loadingLabel.textContent = presentation.profile.label;
      document.body.append(loadingScreen);
      try { await playback.play(); }
      catch (error) { reportError(error); }
      finally { toolbar.hidden = false; }
    };
    world.onDispose(installSceneTools(camera, presentation, world.renderOutputCanvas, {
      replay, playPerformance: fullPerformance ? replay : playFullPerformance,
      leavePerformance: (shot, view) => switchMode({ shot, view }),
    }));
    const onProfile = () => { if (playback.status === 'ended') world.render(); };
    presentation.changes.addEventListener('change', onProfile);
    world.onDispose(() => presentation.changes.removeEventListener('change', onProfile));
    toolbar.hidden = true;
    try { await playback.register(take); }
    finally { toolbar.hidden = false; }
  } else {
    world.onDispose(installSceneTools(camera, presentation, world.renderOutputCanvas, {
      playPerformance: playFullPerformance,
    }));
    ready();
  }
} catch (error) {
  reportError(error);
}
