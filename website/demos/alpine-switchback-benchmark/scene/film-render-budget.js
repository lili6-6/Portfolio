const scales = [1, .9, .81, .72];

export function createFilmRenderBudget(renderer, adaptive) {
  const original = renderer.getPixelRatio();
  let level = 0, lastDraw, lastChange = -Infinity;
  let count = 0, late = 0, duration = 0, steady = 0;

  function setLevel(next, now) {
    if (next === level) return;
    level = next;
    renderer.setPixelRatio(original * scales[level]);
    lastChange = now;
    count = late = duration = steady = 0;
  }

  return {
    get scale() { return scales[level]; },
    beforeDraw(now, canRestore, ending) {
      if (ending) { setLevel(0, now); return; }
      const interval = now - (lastDraw ?? now);
      lastDraw = now;
      if (!adaptive || interval <= 0) return;
      count++;
      duration += interval;
      if (interval > 24) late++;
      if (count >= 24) {
        const overloaded = late >= 4;
        steady = late <= 1 ? steady + duration : 0;
        count = late = duration = 0;
        if (overloaded && now - lastChange >= 900) setLevel(Math.min(level + 1, scales.length - 1), now);
      }
      // Recover sharpness during a settled view or a shot cut.
      if (canRestore && steady >= 2700 && now - lastChange >= 3500) setLevel(Math.max(0, level - 1), now);
    },
    restore() { setLevel(0, -Infinity); },
  };
}
