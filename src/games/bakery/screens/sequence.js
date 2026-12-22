// A short run of spoken lines that the child can watch or tap through. Each line waits for the
// voice to finish (or for a reading time when the voice is off or blocked), and Next skips ahead.
import { gumdrop } from '../ui.js';

export const readMs = (t) => Math.max(2200, 900 + t.length * 62);

export function runSequence(app, host, ui, L, lines, then, { onLine } = {}) {
  let i = -1;
  let dead = false;
  let wake = null;
  const alive = () => !dead && app.alive && app.screenEl === host;
  const next = gumdrop({ role: 'pink', shape: 'pill', size: 'main', label: 'Next', icon: 'next', test: 'next', at: L.next, onPress: () => { app.score.press(); wake?.(); } });
  ui.append(next);
  const pause = (ms) => new Promise((res) => { const t = setTimeout(res, ms); wake = () => { clearTimeout(t); res(); }; });
  (async () => {
    for (i = 0; i < lines.length; i += 1) {
      if (!alive()) return;
      const [who, text] = lines[i];
      onLine?.(who, text, i);
      const t0 = performance.now();
      const spoken = app.say(text, who);
      await Promise.race([Promise.resolve(spoken).catch(() => {}), pause(readMs(text) + 6000)]);
      const took = performance.now() - t0;
      // a voice that ended at once was silent: give the eyes the reading time instead
      await pause(took < 700 ? Math.max(0, readMs(text) - took) : 700);
    }
    if (!alive()) return;
    next.remove();
    then();
  })();
  return { stop() { dead = true; wake?.(); next.remove(); } };
}
