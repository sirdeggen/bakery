// window.__sparkleTest: a small read-only window onto the game for play scripts (DESIGN 9.2).
// It never changes what the player sees or does.
import { BY_ID } from './rules/index.js';

export function installHook(app) {
  const visible = (el) => {
    if (!el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) return false;
    const s = getComputedStyle(el);
    return s.visibility !== 'hidden' && s.display !== 'none';
  };
  window.__sparkleTest = {
    state() {
      const { W, H } = app.size();
      const L = app.handle?.L || null;
      const names = [...(app.screenEl || app.host).querySelectorAll('[data-test]')].filter(visible).map((e) => e.dataset.test);
      const p = app.handle?.puzzleInfo?.() || null;
      return {
        view: app.view,
        ready: !!app.handle && app.isReady(),
        beat: app.beat,
        chapter: app.save.story.ch,
        puzzle: p,
        solved: Object.keys(app.save.solved),
        buttons: [...new Set(names)],
        save: { started: app.save.story.started, ch: app.save.story.ch, at: app.save.story.at, run: !!app.save.run, flushed: !app.saver.pending },
        layout: { w: W, h: H, orientation: W >= H ? 'landscape' : 'portrait', scale: L?.scale ?? 1 },
        label: app.handle?.label?.() || '',
      };
    },
    target(name) {
      const el = (app.screenEl || app.host).querySelector(`[data-test="${name}"]`);
      if (!el || !visible(el)) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
    },
    next() { return app.handle?.next?.() || []; },
    speak: () => app.lastLine,
    flush() { app.saver.flush(); return true; },
  };
}
