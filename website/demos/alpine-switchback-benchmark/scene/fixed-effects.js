const observers = new WeakMap();

// The scene's effects share one committed frame and one Worldkit write guard.
export function onFixedEffects(world, update) {
  let effects = observers.get(world);
  if (!effects) {
    effects = new Set();
    observers.set(world, effects);
    const stop = world.onAfterFixedUpdate(frame => {
      for (const effect of effects) {
        try { effect(frame); }
        catch (error) { effects.delete(effect); globalThis.reportError(error); }
      }
    });
    world.onDispose(() => { stop(); effects.clear(); observers.delete(world); });
  }
  effects.add(update);
  return () => effects.delete(update);
}
