// The scouting page can open without an authored take.
export function createPlayback(world, currentProfile) {
  let animation = null, status = 'awaiting-animation', pending = null;
  const api = {
    get profile() { return currentProfile().id; },
    get status() { return status; },
    inspect() { return animation?.inspect?.() ?? null; },
    async play() {
      if (!animation) { status = 'awaiting-animation'; return false; }
      if (pending) return pending;
      status = 'playing';
      pending = (async () => {
        try {
          await animation.play({ world, profile: currentProfile() });
          if (status !== 'disposed') status = 'ended';
          return true;
        } catch (error) {
          if (status !== 'disposed') status = 'error';
          throw error;
        }
      })();
      try { return await pending; }
      finally { pending = null; }
    },
    async register(authoredAnimation) {
      if (!authoredAnimation || typeof authoredAnimation.play !== 'function') throw new Error('ANIMATION_PLAY_REQUIRED');
      if (animation) throw new Error('ANIMATION_ALREADY_REGISTERED');
      animation = authoredAnimation;
      return api.play();
    },
  };
  world.onDispose(() => { animation?.stop?.(); status = 'disposed'; });
  return api;
}
