// The story screens: the opening, the chapter beats, the bake, the choice of who gets the first loaf, the mend.
import { mountScene } from '../scene.js';
import { gumdrop, createRibbon, place } from '../ui.js';
import { Actor } from '../art/actors.js';
import { drawFigure, poseState, sizeOf } from '../art/people.js';
import { OPENING, STORY, CHAPTERS, SYS } from '../data/story.js';
import { CAST } from '../../../cast.js';
import { firstUnsolved, setStory } from '../flow.js';
import { CHOICE_PAIRS } from '../save.js';
import { runSequence } from './sequence.js';

const PRODUCT = { 1: 'loaf', 2: 'tray', 3: 'tray', 4: 'loaf', 5: 'loaf' };

/** Where everyone stands in a chapter scene (used by beats, the bake, the choice and the mend). */
export function storyCast(ch, a, L) {
  const { W, H } = L;
  const land = W >= H;
  const lip = H - 92 - L.ins.bottom;
  const out = { audrey: { x: W * (land ? 0.27 : 0.22), y: lip + H * 0.075, h: H * (land ? 0.5 : 0.4), cutAt: lip } };
  const ct = a.counterTop;
  // each chapter frames her differently: close at the oven, small at the queue, behind the stall's counter, in front of the supper
  if (ch === 2) out.audrey = { x: W * (land ? 0.16 : 0.18), y: lip + H * 0.1, h: H * (land ? 0.58 : 0.46), cutAt: lip };
  if (ch === 3) out.audrey = { x: W * (land ? 0.82 : 0.76), y: lip + H * 0.05, h: H * (land ? 0.34 : 0.3), cutAt: lip };
  if (ch === 4) out.audrey = { x: W * (land ? 0.14 : 0.16), y: ct + H * 0.3, h: H * (land ? 0.4 : 0.32), cutAt: ct + H * 0.27 };
  if (ch === 5) out.audrey = { x: W * (land ? 0.4 : 0.3), y: lip + H * 0.04, h: H * (land ? 0.34 : 0.28), cutAt: lip };
  out.card = { 1: 0.62, 2: 0.64, 3: 0.3, 4: 0.6, 5: 0.7 }[ch];
  if (ch === 1) {
    out.mommy = { x: a.mommy.x, y: a.mommy.y, h: a.mommy.h * 0.78, cutAt: a.hatch.y };
    out.hugh = { x: a.hugh.x, y: a.hugh.y, h: a.hugh.h * 0.8, cutAt: a.hatch.y };
    out.biscuit = { x: a.sack.x, y: a.sack.y, s: a.sack.s };
  } else if (ch === 2) {
    out.daddy = { x: W * (land ? 0.6 : 0.62), y: ct + 4, h: H * (land ? 0.28 : 0.22), cutAt: ct + 4 };
    out.olivia = { x: W * (land ? 0.77 : 0.84), y: ct + 4, h: H * (land ? 0.25 : 0.2), cutAt: ct + 4 };
    out.biscuit = { x: a.sack.x, y: a.sack.y, s: a.sack.s };
  } else if (ch === 3) {
    const q = a.queue;
    out.bella = { x: q[4].x, y: q[4].y, h: q[4].h * 0.95 };
    out.luke = { x: q[0].x, y: q[0].y, h: q[0].h * 0.95 };
    out.mia = { x: q[2].x, y: q[2].y, h: q[2].h * 0.95 };
    out.olivia = { x: q[3].x, y: q[3].y, h: q[3].h * 0.95 };
    out.hugh = { x: q[1].x, y: q[1].y, h: q[1].h * 0.95 };
    out.biscuit = { x: W * (land ? 0.74 : 0.7), y: ct + 60, s: 80 };
  } else if (ch === 4) {
    out.mia = { x: a.mia.x, y: a.mia.y, h: a.mia.h, cutAt: ct + 4 };
    out.olivia = { x: a.olivia.x, y: a.olivia.y, h: a.olivia.h, cutAt: ct + 4 };
    out.hugh = { x: a.hugh.x, y: a.hugh.y, h: a.hugh.h, cutAt: ct + 4 };
    out.luke = { x: a.luke.x, y: a.luke.y, h: a.luke.h, cutAt: ct + 4 };
    out.biscuit = { x: W * 0.86, y: ct + 70, s: 80 };
  } else {
    const ids = ['mommy', 'daddy', 'mia', 'olivia', 'bella', 'hugh', 'luke'];
    // seven neighbours who do not look alike: some stand, some sit, one has a lantern, two a mug
    const look = [
      { pose: 'carry', prop: 'cup', k: 1.0, sit: 0 }, { pose: 'point', k: 1.06, sit: 0.22 }, { pose: 'carry', prop: 'lantern', k: 0.98, sit: 0 },
      { pose: 'glad', k: 0.92, sit: 0.2 }, { pose: 'wave', k: 1.0, sit: 0 }, { pose: 'thinking', k: 0.9, sit: 0.2 }, { pose: 'carry', prop: 'cup', k: 1.03, sit: 0.05 },
    ];
    ids.forEach((id, i) => { const s = a.seat[i]; const l = look[i]; out[id] = { x: s.x, y: s.y + s.h * (0.2 + l.sit), h: s.h * l.k, cutAt: a.table.y + 14, pose: l.pose, prop: l.prop }; });
    out.biscuit = { x: W * 0.62, y: ct + 70, s: 80 };
  }
  return out;
}

export async function storyBase(app, host, ch, sceneName, { who = [], extra = [], dim = false } = {}) {
  const L = app.layout();
  const { W, H } = L;
  const scene = await mountScene(host, sceneName, W, H, { bakeOpts: { key: 'story', story: true } });
  const cast = storyCast(ch, scene.anchors, L);
  const add = (key, id, pose, spec, opts = {}) => {
    if (!spec) return null;
    const act = new Actor({ kind: 'person', id, h: spec.h, pose: spec.pose || pose, prop: opts.prop || spec.prop || null, flip: !!opts.flip });
    scene.cast.add(key, act, spec.x, spec.y);
    if (spec.cutAt != null) act.el.style.clipPath = `inset(0 0 ${Math.max(0, Math.round(spec.y + act.hh * 0.08 - spec.cutAt))}px 0)`;
    return act;
  };
  return { L, W, H, scene, cast, add };
}

function wrap(app, host, base) {
  const ui = document.createElement('div');
  ui.className = 'ui';
  host.append(ui);
  const chrome = app.chrome(ui, base.L);
  const ribbon = createRibbon(base.L.ribbon, () => app.speech.speak(app.lastLine, 'narrator'));
  ui.append(ribbon.el);
  app.ribbon = ribbon;
  return { ui, chrome, ribbon };
}

/** Run a list of [who, text] lines with a Next button; calls done() after the last. */
function lineRunner(app, ui, L, lines, { onLine, done, skip = false, nextLabel = 'Next' }) {
  let i = -1;
  let timer = null;
  const next = gumdrop({ role: 'pink', shape: 'pill', size: 'main', label: nextLabel, icon: 'next', test: 'next', at: L.next, onPress: () => advance() });
  ui.append(next);
  let skipBtn = null;
  if (skip) {
    skipBtn = gumdrop({ role: 'cocoa', shape: 'pill', size: 'small', label: 'Skip', icon: 'skip', test: 'skip', at: L.mode === 'phone' ? { x: L.undo.x, y: L.undo.y, w: 140, h: 64 } : L.another, onPress: () => { clearTimeout(timer); done(); } });
    ui.append(skipBtn);
  }
  function advance() {
    clearTimeout(timer);
    app.score.press();
    i += 1;
    if (i >= lines.length) { done(); return; }
    const [who, text] = lines[i];
    onLine?.(who, text, i);
    app.say(text, who);
  }
  return { advance, stop() { clearTimeout(timer); }, get index() { return i; }, next, skipBtn };
}

/** The chapter name is lettered in icing on the counter top, where no one stands, never over a face. */
function chapterCard(host, ch, L, anchors, card) {
  const c = document.createElement('div');
  c.className = 'chapter-card';
  const top = anchors.counterTop ?? L.H * 0.6;
  const lip = L.H - 92 - L.ins.bottom;
  const mid = top + (lip - top) * 0.6;
  const land = L.W >= L.H;
  const cx = L.W * (card ?? (land ? 0.62 : 0.6));
  const w = Math.min(L.W * (land ? 0.6 : 0.78), 640);
  Object.assign(c.style, { left: `${cx - w / 2}px`, width: `${w}px`, right: 'auto', top: `${mid - 84}px`, fontSize: `${16 * Math.max(0.6, Math.min(1, w / 600))}px` });
  c.innerHTML = `<div class="cc-num">Chapter ${ch}</div><div class="cc-name">${CHAPTERS[ch].name}</div>`;
  host.append(c);
  c.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 3600, easing: 'linear' }).onfinish = () => c.remove();
  c.querySelectorAll('div').forEach((d, k) => d.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 1400, delay: k * 500, fill: 'both', easing: 'ease-out' }));
  return c;
}

// ---------------- the opening ----------------
export async function openOpening(app, host) {
  const L = app.layout();
  const panels = ['op1', 'op2', 'c2', 'c1'];
  let idx = 0;
  let scene = null;
  let cur = null;
  const root = host;
  const ui = document.createElement('div');
  ui.className = 'ui';
  host.append(ui);
  async function show(i) {
    const old = scene;
    const layer = document.createElement('div');
    layer.className = 'panel-layer';
    layer.style.cssText = 'position:absolute;inset:0;opacity:0';
    root.insertBefore(layer, ui);
    const sc = await mountScene(layer, panels[i], L.W, L.H, { bakeOpts: { key: 'open', story: true } });
    // panel actors
    if (i === 2) {
      const a = sc.anchors;
      const aud = new Actor({ kind: 'person', id: 'audrey', h: L.H * 0.46, pose: 'work' });
      sc.cast.add('audrey', aud, a.oven.x + L.W * 0.2, a.counterTop + L.H * 0.34);
      aud.el.style.clipPath = `inset(0 0 ${Math.round(L.H * 0.46 * 0.08 + L.H * 0.1)}px 0)`;
    }
    if (i === 3) {
      const a = sc.anchors;
      const sack = new Actor({ kind: 'cat', id: 'biscuit', h: a.sack.s * 1.1, pose: 'asleep' });
      sc.cast.add('biscuit', sack, a.sack.x, a.sack.y);
      const aud = new Actor({ kind: 'person', id: 'audrey', h: L.H * 0.5, pose: 'point' });
      sc.cast.add('audrey', aud, L.W * 0.56, L.H - 92 - L.ins.bottom + L.H * 0.075);
      aud.el.style.clipPath = `inset(0 0 ${Math.round(L.H * 0.5 * 0.08 + L.H * 0.075)}px 0)`;
    }
    layer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, fill: 'forwards' });
    if (old) setTimeout(() => { old.destroy(); old.layer?.remove(); }, 700);
    sc.layer = layer;
    scene = sc;
    cur = layer;
  }
  await show(0);
  const chrome = app.chrome(ui, L);
  const ribbon = createRibbon(L.ribbon, () => app.speech.speak(app.lastLine, 'narrator'));
  ui.append(ribbon.el);
  app.ribbon = ribbon;
  app.bed.play('title');
  let step = -1;
  const finish = () => {
    setStory(app, { started: true, ch: 1, at: 'intro', puzzle: null });
    app.go('beat', { ch: 1 }, { from: null });
  };
  const next = gumdrop({ role: 'pink', shape: 'pill', size: 'main', label: 'Next', icon: 'next', test: 'next', at: L.next, onPress: () => advance() });
  const skip = gumdrop({ role: 'cocoa', shape: 'pill', size: 'small', label: 'Skip', icon: 'skip', test: 'skip', at: L.mode === 'phone' ? { x: L.undo.x, y: L.undo.y, w: 140, h: 64 } : L.another, onPress: () => finish() });
  ui.append(next, skip);
  let busy = false;
  async function advance() {
    if (busy) return;
    app.score.press();
    step += 1;
    if (step >= OPENING.length) return finish();
    busy = true;
    if (step !== idx) { idx = step; await show(idx); }
    busy = false;
    app.say(OPENING[step][1], OPENING[step][0]);
  }
  setStory(app, { started: true, at: 'opening' });
  app.speech.prepare(OPENING.map((o) => o[1]));
  await advance();
  return { view: 'opening', L, destroy() { scene?.destroy(); app.ribbon = null; }, label: () => `panel ${step + 1}` };
}

// ---------------- the chapter beats ----------------
export async function openBeats(app, host, params) {
  const ch = params.ch || app.save.story.ch;
  const S = STORY[ch];
  const base = await storyBase(app, host, ch, `c${ch}`);
  const { ui, ribbon } = wrap(app, host, base);
  const { L, add, cast } = base;
  const actors = {};
  const mk = (key, id, pose, spec, o) => { actors[key] = add(key, id, pose, spec, o); if (actors[key]) actors[key].basePose = spec?.pose || pose; };
  mk('audrey', 'audrey', 'idle', cast.audrey);
  Object.keys(cast).forEach((k) => { if (k !== 'audrey' && k !== 'biscuit' && k !== 'card' && CAST[k]) mk(k, k, 'idle', cast[k]); });
  if (cast.biscuit) { const c = new Actor({ kind: 'cat', id: 'biscuit', h: cast.biscuit.s, pose: 'asleep' }); base.scene.cast.add('biscuit', c, cast.biscuit.x, cast.biscuit.y); actors.biscuit = c; }
  app.bed.play(`c${ch}`);
  const lines = S.intro;
  app.speech.prepare(lines.map((l) => l[1]));
  setStory(app, { ch, at: 'intro', puzzle: null });
  chapterCard(host, ch, L, base.scene.anchors, cast.card);
  app.score.chapter();
  const runner = lineRunner(app, ui, L, lines, {
    skip: true,
    onLine(who) {
      Object.entries(actors).forEach(([k, a]) => { if (k !== 'biscuit' && a) a.setPose(a.basePose || 'idle'); });
      if (who !== 'narrator' && actors[who]) actors[who].setPose('glad');
      else if (who === 'narrator') actors.audrey?.setPose(ch === 1 && lines.indexOf(lines.find((l) => l[1].includes('barrel'))) >= 0 ? 'point' : 'idle');
      if (actors.biscuit && ch <= 2) actors.biscuit.setPose('asleep');
    },
    done() {
      const nxt = firstUnsolved(app.save, ch);
      if (!nxt) return app.go('bake', { ch }, { from: null });
      setStory(app, { at: 'puzzle', puzzle: nxt.id });
      app.go('puzzle', { id: nxt.id }, { from: null });
    },
  });
  app.say(`Chapter ${ch}: ${CHAPTERS[ch].name}`, 'narrator', { silent: true });
  const first = setTimeout(() => { if (runner.index < 0) runner.advance(); }, 1800);
  return { view: 'beat', L, destroy() { clearTimeout(first); runner.stop(); base.scene.destroy(); app.ribbon = null; } };
}

// ---------------- the bake ----------------
export async function openBake(app, host, params) {
  const ch = params.ch || app.save.story.ch;
  const S = STORY[ch];
  const base = await storyBase(app, host, ch, `c${ch}`);
  const { ui, ribbon } = wrap(app, host, base);
  const { L, add, cast } = base;
  const keys = ch === 5 ? [] : [S.opts.a.who, S.opts.b.who];
  const acts = {};
  keys.forEach((k) => { acts[k] = add(k, k, 'waiting', cast[k]); });
  const prop = PRODUCT[ch];
  acts.audrey = add('audrey', 'audrey', 'carry', cast.audrey, { prop });
  if (ch === 5) ['mommy', 'daddy', 'mia', 'olivia', 'bella', 'hugh', 'luke'].forEach((k) => add(k, k, 'idle', cast[k]));
  app.bed.play(`c${ch}`);
  setStory(app, { ch, at: 'bake' });
  const lines = ch === 5 ? S.ready : S.bake;
  const runner = lineRunner(app, ui, L, lines, {
    onLine(who, t, i) { if (i === 0) { base.scene.fx.sparkle(L.W * 0.5, L.H * 0.5, 10); app.score.oven(); } },
    done() { setStory(app, { at: 'choice' }); app.go('choice', { ch }, { from: null }); },
  });
  app.say(lines[0][1], lines[0][0], { silent: true });
  const first = setTimeout(() => { if (runner.index < 0) runner.advance(); }, 600);
  return { view: 'bake', L, destroy() { clearTimeout(first); runner.stop(); base.scene.destroy(); app.ribbon = null; } };
}

function portrait(id, size = 112) {
  const c = document.createElement('canvas');
  const dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
  c.width = size * dpr;
  c.height = size * dpr;
  c.style.width = c.style.height = `${size}px`;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  const H = size * 1.85 * (id === 'hugh' ? 0.94 : 1);
  // frame the head: its centre is about 0.736 H above the feet
  g.translate(size / 2, size * 0.5 + H * 0.736);
  const st = poseState('waiting', 0);
  drawFigure(g, id, st, H, { shadow: false });
  return c;
}

// ---------------- the choice and the mend ----------------
export async function openChoice(app, host, params) {
  const ch = params.ch || app.save.story.ch;
  const S = STORY[ch];
  const base = await storyBase(app, host, ch, `c${ch}`);
  const { ui, ribbon } = wrap(app, host, base);
  const { L, add, cast } = base;
  const W = L.W;
  const H = L.H;
  const land = W >= H;
  const acts = {};
  const ids = ch === 5 ? [] : [S.opts.a.who, S.opts.b.who];
  ids.forEach((k) => { acts[k] = add(k, k, 'waiting', cast[k]); });
  acts.audrey = add('audrey', 'audrey', 'carry', cast.audrey, { prop: PRODUCT[ch] });
  if (ch === 5) ['mommy', 'daddy', 'mia', 'olivia', 'bella', 'hugh', 'luke'].forEach((k) => { acts[k] = add(k, k, 'idle', cast[k]); });
  app.bed.play(`c${ch}`);
  let timers = [];
  const later = (fn, ms) => { const t = setTimeout(() => { if (app.alive && app.screenEl === host) fn(); }, ms); timers.push(t); };
  const clearAll = () => { timers.forEach(clearTimeout); timers = []; };
  const group = document.createElement('div');
  group.className = 'choice-group';
  ui.append(group);
  const clear = () => { group.innerHTML = ''; };

  const centerY = base.scene.anchors.counterTop + (land ? 24 : 30);
  // the buttons stand where she does not: right of Audrey, or left of her when the chapter frames her at the right
  const side = ch === 3 ? 'left' : 'right';
  const cx0 = ch === 3 ? W * (land ? 0.32 : 0.34) : land ? W * 0.6 : W * 0.62;
  let seq = null;
  function sequence(lines, then) {
    seq?.stop();
    seq = runSequence(app, host, ui, L, lines, () => { seq = null; then(); });
  }
  function showChoice() {
    clear();
    setStory(app, { at: 'choice' });
    app.say(S.prompt, 'narrator');
    app.speech.prepare([S.prompt]);
    if (ch === 5) {
      const bw = Math.min(380, W - 40);
      const a = gumdrop({ role: 'pink', shape: 'pill', size: 'main', label: S.opts.a.label, icon: 'loaf', test: 'choose-a', at: { x: W / 2 - bw - 8, y: centerY + 60, w: bw, h: 96 }, onPress: () => pick5('table') });
      const b = gumdrop({ role: 'pink', shape: 'pill', size: 'main', label: S.opts.b.label, icon: 'moon', test: 'choose-b', at: { x: W / 2 + 8, y: centerY + 60, w: bw, h: 96 }, onPress: () => pick5('lane') });
      if (W < 2 * bw + 40 || land) { const w2 = Math.min(bw, W * (land ? 0.42 : 0.64)); [a, b].forEach((e) => { e.style.width = `${w2}px`; e.style.left = `${W - w2 - 24}px`; e.classList.add('gd-wrap'); }); a.style.top = `${centerY - 6}px`; b.style.top = `${centerY + 100}px`; }
      group.append(a, b);
      return;
    }
    const mk = (key, who, test) => {
      const bt = document.createElement('button');
      bt.type = 'button';
      bt.className = 'portrait-btn';
      bt.dataset.test = test;
      bt.setAttribute('aria-label', CAST[who].name);
      bt.append(portrait(who), Object.assign(document.createElement('span'), { textContent: CAST[who].name }));
      import('../../../press.js').then(({ bindPress }) => bindPress(bt, () => pickPerson(who)));
      return bt;
    };
    const a = mk('a', S.opts.a.who, 'choose-a');
    const b = mk('b', S.opts.b.who, 'choose-b');
    const gap = 40;
    const bw = 150;
    place(a, { x: cx0 - gap / 2 - bw, y: centerY, w: bw, h: 176 });
    place(b, { x: cx0 + gap / 2, y: centerY, w: bw, h: 176 });
    group.append(a, b);
  }
  function pickPerson(who) {
    app.score.press();
    const other = ids.find((k) => k !== who);
    clear();
    app.save.choices[ch] = who;
    app.save.served[ch] = [who];
    setStory(app, { at: 'mend' });
    acts[who].setPose('glad');
    acts[other].setPose('waiting');
    base.scene.fx.sparkle(cast[who].x, cast[who].y - cast[who].h * 0.6, 12);
    app.score.window();
    sequence(S.got[who], () => showMend(other));
  }
  function showMend(other) {
    clear();
    setStory(app, { at: 'mend' });
    const name = CAST[other].name;
    app.say(`${name} is still waiting.`, 'narrator');
    const bw = Math.min(400, W * (land ? 0.46 : 0.7));
    // the two buttons are stacked at the side Audrey is not on, so neither covers her or the loaf she holds
    const bx = side === 'left' ? 24 + L.ins.left : W - bw - 24 - L.ins.right;
    const yes = gumdrop({ role: 'pink', shape: 'pill', size: 'main', label: `Bake one more for ${name}`, icon: 'loaf', test: 'mend-yes', at: { x: bx, y: centerY - 6, w: bw, h: 96 }, onPress: () => mendIt(other) });
    const no = gumdrop({ role: 'cocoa', shape: 'pill', size: 'main', label: 'Not now', icon: 'moon', test: 'mend-no', at: { x: bx + (bw - 240) / 2, y: centerY + 100, w: 240, h: 84 }, onPress: () => rest() });
    group.append(yes, no);
  }
  function mendIt(other) {
    app.score.press();
    clear();
    acts[other].setPose('glad');
    acts.audrey?.setPose('glad');
    app.score.purr();
    app.save.served[ch] = [...new Set([...(app.save.served[ch] || []), other])];
    app.touch();
    sequence(S.mend[other], () => rest());
  }
  function rest() {
    app.score.press();
    clearAll();
    setStory(app, { at: 'rest' });
    app.go('rest', { ch, fresh: true }, { from: null });
  }
  function pick5(which) {
    app.score.press();
    clear();
    app.save.choices[5] = which;
    if (which === 'table') {
      setStory(app, { at: 'rest', ending: 'table' });
      sequence(S.tableFirst, () => app.go('rest', { ch: 5, fresh: true }, { from: null }));
    } else {
      app.save.served[5] = ['tristan'];
      setStory(app, { at: 'rest', ending: 'whole' });
      sequence(S.go, () => app.go('rest', { ch: 5, fresh: true }, { from: null }));
    }
  }
  // resume: a mend question already pending after a reload
  const done = app.save.choices[ch];
  if (ch !== 5 && done && app.save.story.at === 'mend') {
    const other = ids.find((k) => k !== done);
    acts[done].setPose('glad');
    if (!(app.save.served[ch] || []).includes(other)) showMend(other); else later(rest, 300);
  } else if (ch === 5 && app.save.choices[5]) later(rest, 300);
  else later(showChoice, 400);
  return { view: 'choice', L, destroy() { clearAll(); seq?.stop(); base.scene.destroy(); app.ribbon = null; } };
}
