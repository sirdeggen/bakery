// The app: the screen state machine, saving, voice, sound and the test hook.
import { computeLayout } from './layout.js';
import { createSpeech } from './speech.js';
import { createScore } from './sound/score.js';
import { createBed } from './sound/bed.js';
import { loadSession, createSaver, freshSave } from './save.js';
import { hushPointers, bindPress } from '../../press.js';
import { gumdrop, icon } from './ui.js';
import { reducedMotion } from './art/fx.js';
import { seedSave } from './seed.js';
import { installHook } from './testhook.js';

const SCREENS = {
  title: () => import('./screens/title.js'),
  opening: () => import('./screens/story.js').then((m) => ({ open: m.openOpening })),
  beat: () => import('./screens/story.js').then((m) => ({ open: m.openBeats })),
  bake: () => import('./screens/story.js').then((m) => ({ open: m.openBake })),
  choice: () => import('./screens/story.js').then((m) => ({ open: m.openChoice })),
  puzzle: () => import('./screens/puzzle.js'),
  rest: () => import('./screens/window.js'),
  window: () => import('./screens/window.js'),
  book: () => import('./screens/book.js'),
  studio: () => import('./screens/studio.js'),
  cakes: () => import('./screens/studio.js').then((m) => ({ open: m.openCakes })),
};

export function createApp(root, api = {}) {
  const host = document.createElement('div');
  host.className = 'bk';
  root.append(host);
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  host.append(probe);

  const app = {
    host,
    api,
    save: loadSession(),
    view: 'title',
    params: {},
    handle: null,
    screenEl: null,
    cameFrom: null,
    beat: 0,
    readyAt: Infinity,
    navToken: 0,
    sitting: { chapters: 0, paused: false, said: new Set() },
    lastLine: '',
    alive: true,
  };
  app.saver = createSaver(() => app.save);
  app.touch = () => { app.saver.touch(); };
  app.speech = createSpeech(api.audio);
  app.speech.setMuted(!app.save.prefs.voice);
  app.score = createScore(api.audio, () => app.save.prefs.sound);
  app.bed = createBed(api.audio, () => app.save.prefs.sound);
  app.bump = () => { app.beat += 1; };

  const insets = () => {
    const c = getComputedStyle(probe);
    return { top: parseFloat(c.paddingTop) || 0, right: parseFloat(c.paddingRight) || 0, bottom: parseFloat(c.paddingBottom) || 0, left: parseFloat(c.paddingLeft) || 0 };
  };
  app.size = () => ({ W: host.clientWidth || window.innerWidth, H: host.clientHeight || window.innerHeight });
  app.layout = (opts) => {
    const { W, H } = app.size();
    return computeLayout(W, H, insets(), opts);
  };

  /** Say a line: show it on the ribbon (if any), speak it unless voice is off. Never awaited. */
  app.say = (text, who = 'narrator', { silent = false, ribbon = app.ribbon } = {}) => {
    app.lastLine = text;
    ribbon?.set(text);
    app.bump();
    if (silent) return Promise.resolve(null);
    try { return Promise.resolve(app.speech.speak(text, who)).catch(() => null); } catch { return Promise.resolve(null); /* voice is a nicety */ }
  };
  /** Speak a line only the first time it comes up in this sitting (tips and refusals). */
  app.sayOnce = (key, text, who = 'narrator') => {
    const first = !app.sitting.said.has(key);
    app.sitting.said.add(key);
    app.say(text, who, { silent: !first });
  };

  app.markReady = () => {
    hushPointers(350);
    requestAnimationFrame(() => { app.readyAt = performance.now() + 350 + 60; });
  };
  app.isReady = () => performance.now() >= app.readyAt;

  /** Home, Back, Sound and Voice for a screen's ui layer. Returns the elements. */
  app.chrome = (ui, L, { back = true } = {}) => {
    const out = {};
    out.home = gumdrop({ role: 'cherry', shape: 'round', label: 'Home', icon: 'home', test: 'home', at: L.home, onPress: () => { app.speech.cancel(); (api.onHome || (() => {}))(); } });
    ui.append(out.home);
    if (back) {
      out.back = gumdrop({ role: 'cocoa', shape: 'round', label: 'Back', icon: 'back', test: 'back', at: L.back, onPress: () => app.back() });
      ui.append(out.back);
    }
    ['sound', 'voice'].forEach((kind) => {
      const b = gumdrop({ role: 'cocoa', shape: 'round', label: kind === 'sound' ? 'Sound' : 'Voice', icon: kind, test: kind, at: L[kind] });
      const paint = () => {
        const on = app.save.prefs[kind];
        b.querySelector('.gd-ico').innerHTML = icon(on ? kind : `${kind}off`, 34);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      };
      bindPress(b, () => {
        app.save.prefs[kind] = !app.save.prefs[kind];
        if (kind === 'voice') app.speech.setMuted(!app.save.prefs.voice);
        if (kind === 'sound') app.bed.refresh();
        paint();
        app.touch();
        app.bump();
      });
      paint();
      out[kind] = b;
      ui.append(b);
    });
    return out;
  };

  const frost = document.createElement('div');
  frost.className = 'frost';
  host.append(frost);

  function setView(view) {
    app.view = view;
    host.dataset.view = view;
  }
  app.setView = (v) => { setView(v); app.bump(); };

  async function open(view, params = {}, { fade = true } = {}) {
    const token = ++app.navToken;
    const mod = await SCREENS[view]();
    const el = document.createElement('div');
    el.className = `screen screen-${view}`;
    el.style.opacity = '0';
    host.insertBefore(el, frost);
    let handle;
    let mine = null;
    app.ribbon = null;
    try {
      handle = await mod.open(app, el, params);
      mine = app.ribbon;
    } catch (e) {
      el.remove();
      throw e;
    }
    if (token !== app.navToken) { handle?.destroy?.(); app.ribbon = null; el.remove(); return; }
    const old = { el: app.screenEl, handle: app.handle };
    if (old.el) { old.el.inert = true; old.el.style.pointerEvents = 'none'; old.el.querySelectorAll('.ui, .chapter-card').forEach((u) => { u.style.transition = 'opacity 140ms linear'; u.style.opacity = '0'; }); old.el.querySelectorAll('canvas,button,[data-test]').forEach((e) => { e.style.pointerEvents = 'none'; }); }
    old.handle?.destroy?.();
    app.ribbon = mine; // every destroy() clears app.ribbon; the new screen's ribbon is the live one
    app.speech.cancel();
    app.handle = handle;
    app.screenEl = el;
    app.view = handle?.view || view;
    app.params = params;
    host.dataset.view = app.view;
    { const HL = handle?.L || app.layout(); host.dataset.mode = HL.mode; host.dataset.side = HL.side ? '1' : ''; }
    app.readyAt = Infinity;
    app.markReady();
    app.bump();
    const reduce = reducedMotion();
    if (!fade || !old.el) {
      el.style.opacity = '1';
      old.el?.remove();
    } else {
      const dur = reduce ? 150 : 700;
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur, easing: 'cubic-bezier(.33,0,.2,1)', fill: 'forwards' }).finished.then(() => { el.style.opacity = '1'; old.el.remove(); }).catch(() => { el.style.opacity = '1'; old.el.remove(); });
      if (!reduce) {
        frost.animate([{ opacity: 0.85 }, { opacity: 0.6, offset: 0.35 }, { opacity: 0 }], { duration: dur, easing: 'ease-out' });
        app.score.wipe();
      }
    }
  }

  app.go = (view, params = {}, { from = null, fade = true } = {}) => {
    if (from !== undefined) app.cameFrom = from;
    return open(view, params, { fade });
  };
  /** Back: story screens go to the title; screens she opened herself go back to where she came from. */
  app.back = () => {
    const f = app.cameFrom;
    if (f && f.view) { app.cameFrom = null; return open(f.view, f.params || {}); }
    return open('title', {});
  };
  /** Re-open the current screen (after a resize) without a transition. */
  app.relayout = () => open(app.view === 'grownups' || app.view === 'confirm' ? 'title' : app.viewBase || app.view, { ...app.params, relayout: true }, { fade: false });

  app.chapterDone = () => { app.sitting.chapters += 1; };

  let resizeTimer = null;
  let lastSize = '';
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const { W, H } = app.size();
      const k = `${W}x${H}`;
      if (k === lastSize || !app.alive) return;
      lastSize = k;
      if (app.handle?.resize) app.handle.resize(); else app.relayout?.();
    }, 150);
  };
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  lastSize = `${app.size().W}x${app.size().H}`;

  installHook(app);

  // dev shortcut: ?bake=<puzzle id | restN | window | book | studio | title>
  const jump = api.dev;
  const start = () => {
    if (jump && jump !== 'title') {
      app.save = seedSave(jump);
      app.speech.setMuted(true);
      const m = /^rest\d$/.test(jump);
      if (m) return open('rest', { ch: app.save.story.ch });
      const sc = /^(beat|bake|choice)(\d)$/.exec(jump);
      if (sc) return open(sc[1], { ch: +sc[2] });
      if (jump === 'window') return open('window', { plain: true });
      if (jump === 'book') return open('book', {});
      if (jump === 'studio') return open('studio', {});
      if (jump === 'cakes') return open('cakes', {});
      return open('puzzle', { id: jump });
    }
    return open('title', {}, { fade: false });
  };
  start().catch((e) => { console.error(e); });

  app.destroy = () => {
    app.alive = false;
    window.removeEventListener('resize', onResize);
    window.removeEventListener('orientationchange', onResize);
    clearTimeout(resizeTimer);
    app.handle?.destroy?.();
    app.saver.destroy();
    app.bed.stop();
    app.speech.destroy();
    delete window.__sparkleTest;
    host.remove();
  };
  return app;
}
