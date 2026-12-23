// A puzzle screen: the chapter's scene, a board for the material, the ribbon, Biscuit and the controls.
import { mountScene } from '../scene.js';
import { gumdrop, createRibbon, hintButton, place } from '../ui.js';
import { BY_ID, PUZZLE_LIST, initState, applyAction, isSolved, planFor, encodeSolution, sanitizeState } from '../rules/index.js';
import { BOARDS, FULL, hasDock } from '../boards/index.js';
import { hintLine } from '../hint.js';
import { P, TIPS, SYS, CHAPTERS, SUPPER_LOOK } from '../data/story.js';
import { CAST } from '../../../cast.js';
import { afterPuzzle, chapterPuzzles, setStory } from '../flow.js';
import { Actor } from '../art/actors.js';
import { reducedMotion } from '../art/fx.js';
import { sizeOf } from '../art/people.js';

const UNIQUE = new Set(['1.1', '1.3', '2.4', '4.1', '5.1', '5.2', '5.3']);
const NAMES = Object.fromEntries(Object.values(CAST).map((c) => [c.id, c.name]));

function peopleFor(ch, a, L) {
  const land = L.W >= L.H;
  switch (ch) {
    case 1: return [
      { key: 'mommy', id: 'mommy', pose: 'idle', at: [a.mommy.x, a.mommy.y], h: a.mommy.h * 0.78, cutAt: a.hatch.y },
      { key: 'hugh', id: 'hugh', pose: 'waiting', at: [a.hugh.x, a.hugh.y], h: a.hugh.h * 0.8, cutAt: a.hatch.y },
    ];
    case 2: return [{ key: 'daddy', id: 'daddy', pose: 'waiting', at: [L.W * (land ? 0.5 : 0.78), a.counterTop + 2], h: L.H * (land ? 0.26 : 0.2), cutAt: a.counterTop + 2 }];
    case 3: return a.queue.map((q, i) => ({ key: ['bella', 'luke', 'mia', 'olivia', 'hugh'][i], id: ['bella', 'luke', 'mia', 'olivia', 'hugh'][i], pose: i === 1 ? 'waiting' : 'idle', at: [q.x, q.y], h: q.h * 0.95 }));
    case 4: return [
      { key: 'mia', id: 'mia', pose: 'idle', at: [a.mia.x, a.mia.y], h: a.mia.h, cutAt: a.counterTop + 4 },
      { key: 'luke', id: 'luke', pose: 'waiting', at: [a.luke.x, a.luke.y], h: a.luke.h, cutAt: a.counterTop + 4 },
      { key: 'hugh', id: 'hugh', pose: 'idle', at: [a.hugh.x, a.hugh.y], h: a.hugh.h, cutAt: a.counterTop + 4 },
      { key: 'olivia', id: 'olivia', pose: 'idle', at: [a.olivia.x, a.olivia.y], h: a.olivia.h, cutAt: a.counterTop + 4 },
    ];
    default: {
      const ids = ['mommy', 'daddy', 'mia', 'olivia', 'bella', 'hugh', 'luke'];
      return a.seat.map((s, i) => ({ key: ids[i], id: ids[i], pose: SUPPER_LOOK[i].pose, prop: SUPPER_LOOK[i].prop, at: [s.x, s.y + s.h * (0.2 + SUPPER_LOOK[i].sit)], h: s.h * SUPPER_LOOK[i].k, cutAt: a.table.y + 14 }));
    }
  }
}

/** Audrey as a round portrait in the ribbon row: head and shoulders in a glass ring, and she reacts. */
function bustOf(scene, ui, r) {
  const H = r.h * 1.5;
  const act = new Actor({ kind: 'person', id: 'audrey', h: H, pose: 'idle', label: 'Audrey' });
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const headY = H * 0.725;
  scene.cast.add('audrey', act, cx, cy + headY);
  const rad = r.w / 2 - 3;
  const ax = act.w / 2;
  const ay = act.hh * 0.92 - headY;
  act.el.style.clipPath = `circle(${rad}px at ${ax}px ${ay}px)`;
  act.el.style.background = `radial-gradient(circle at ${ax}px ${ay - rad * 0.3}px, #6E8FD8 0%, #3E67AE ${rad * 0.8}px, #25407E ${rad * 1.3}px)`;
  const ring = document.createElement('div');
  ring.className = 'bust-ring';
  ring.setAttribute('aria-hidden', 'true');
  place(ring, r);
  ui.append(ring);
}

export async function open(app, host, params) {
  const id = params.id;
  const P0 = BY_ID[id];
  const dockNeeded = hasDock(P0);
  const L = app.layout({ dock: dockNeeded, bust: true });
  const { W, H } = L;
  const scene = await mountScene(host, `c${P0.ch}`, W, H, {
    bakeOpts: { key: 'puzzle' },
    people: [],
  });
  const a = scene.anchors;
  // a board that covers the room leaves no one to see, so the neighbours stay out (Audrey's portrait is in the ribbon row)
  (FULL.has(P0.type) ? [] : peopleFor(P0.ch, a, L)).forEach((p) => {
    // never taller than the room under the ribbon row: a head must not poke up behind it
    const room = p.at[1] - (L.ribbon.y + L.ribbon.h + 8);
    const hFit = Math.min(p.h, room / (0.97 * sizeOf(p.id)));
    const act = new Actor({ kind: 'person', id: p.id, h: hFit, pose: p.pose, prop: p.prop || null });
    scene.cast.add(p.key, act, p.at[0], p.at[1]);
    if (p.cutAt != null) act.el.style.clipPath = `inset(0 0 ${Math.max(0, Math.round(p.at[1] + act.hh * 0.08 - p.cutAt))}px 0)`;
  });
  const ui = document.createElement('div');
  ui.className = 'ui';
  host.append(ui);
  const chrome = app.chrome(ui, L);
  const ribbon = createRibbon(L.ribbon, () => { app.speech.speak(app.lastLine, 'narrator'); });
  ui.append(ribbon.el);
  app.ribbon = ribbon;

  // Biscuit sits at the right end of the ribbon row, with Audrey's portrait beside him
  if (L.biscuit) {
    const bh = L.biscuit.h * 0.84;
    const cat = new Actor({ kind: 'cat', id: 'biscuit', h: bh, pose: 'idle', label: 'Biscuit the cat' });
    scene.cast.add('biscuit', cat, L.biscuit.x + L.biscuit.w * 0.42, L.biscuit.y + L.biscuit.h - 4);
  }
  if (L.bust) bustOf(scene, ui, L.bust);
  const biscuit = scene.cast.get('biscuit');
  const audrey = scene.cast.get('audrey');

  // the board
  // the sacks of 5.1 stand tall, so their board starts above the counter's edge: they stand on the counter in front of the supper
  // a phone on its side has no room to spare: the board starts where its rectangle starts
  const top0 = L.side ? L.board.y : P0.type === 'jugs' && P0.data.barrel === false ? Math.max(L.board.y + 4, a.counterTop - Math.round(H * 0.17)) : Math.max(L.board.y, a.counterTop + 6);
  const area = FULL.has(P0.type) ? { ...L.board } : { x: L.board.x, y: top0, w: L.board.w, h: L.board.y + L.board.h - top0 };
  if (dockNeeded) area.h = Math.min(area.h, L.area.y + L.area.h - area.y);
  const bhost = document.createElement('div');
  bhost.className = 'board';
  place(bhost, area);
  ui.append(bhost);
  let dock = null;
  if (dockNeeded) {
    dock = document.createElement('div');
    dock.style.cssText = 'position:absolute';
    place(dock, L.dock);
    ui.append(dock);
  }
  const hostRect = () => bhost.getBoundingClientRect();

  // ---- state ----
  let s = initState(id);
  let hist = [];
  let acts = [];
  let solved = false;
  const replay = !!(params.fresh || params.fromBook);
  // a replay (Again from the recipe book, or a solved puzzle from the strip) lives in memory only: the real run is never touched
  const run = replay ? (params.relayout && app.replayRun?.id === id ? app.replayRun : null) : app.save.run;
  if (replay && !params.relayout) app.replayRun = null;
  let restored = false;
  if (run && run.id === id) {
    const st = sanitizeState(id, run.state);
    if (st) {
      s = st;
      // rebuild the undo history by replaying the stored actions, if they lead to the same state
      let t = initState(id);
      const h = [];
      let okAll = true;
      for (const act of run.acts || []) { const r = applyAction(id, t, act); if (!r.ok) { okAll = false; break; } h.push(t); t = r.s; }
      if (okAll && JSON.stringify(t) === JSON.stringify(s)) { hist = h; acts = (run.acts || []).slice(); }
      restored = true;
    }
  }
  if (!replay) setStory(app, { puzzle: id, ...(app.save.story.at === 'puzzle' || app.save.story.at === 'intro' ? { at: 'puzzle' } : {}) });

  let rung = 0;
  let rungAt = 0;
  let lastInput = performance.now();
  let wigglesLeft = 2;
  const solvedBefore = !!app.save.solved[id];

  const persist = () => {
    // a solved board is kept (marked done) so a reload or a turn of the iPad still shows it with Next
    const rec = { id, state: s, acts: acts.slice(-400), ...(isSolved(id, s) ? { done: true } : {}) };
    if (replay) { app.replayRun = rec; return; }
    app.save.run = rec;
    app.touch();
  };

  function tipLine(group, key) {
    const text = TIPS[group]?.[key];
    if (text) app.sayOnce(`${group}.${key}`, text);
  }

  const ctx = {
    id, data: P0.data, area, dock, side: !!L.side,
    state: () => s,
    bump: () => app.bump(),
    score: app.score,
    app,
    tip: (g, k) => tipLine(g, k),
    sayTip: (key, text) => app.sayOnce(key, text),
    dockPoint(name) {
      const el = ui.querySelector(`[data-test="${name}"]`);
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, abs: true };
    },
    dispatch(action) {
      lastInput = performance.now();
      const r = applyAction(id, s, action);
      if (!r.ok) {
        board.refuse?.(r, action);
        if (r.tip) {
          const group = P0.type === 'jugs' ? 'jugs' : P0.type === 'steps' ? 'steps' : P0.type === 'shelves' ? 'shelves' : P0.type === 'rods' ? 'rods' : P0.type === 'share' ? 'share' : P0.type === 'tray' ? 'tray' : P0.type === 'cutters' ? 'cutters' : 'coins';
          if (TIPS[group]?.[r.tip]) tipLine(group, r.tip);
          else if (P0.type === 'share' && r.tip === 'limit' && P[id].limit) app.sayOnce('limit', P[id].limit);
        }
        app.score.hm();
        biscuit?.setPose('thinking');
        audrey?.setPose('thinking');
        setTimeout(() => { biscuit?.setPose('idle'); audrey?.setPose('idle'); }, 1200);
        app.bump();
        return r;
      }
      hist.push(s);
      s = r.s;
      if (!r.noLog) acts.push(action);
      else acts.push(action);
      rung = 0;
      board.render(s, r.fx, action);
      shelfSay(r);
      persist();
      app.bump();
      biscuit?.setPose('glad');
      setTimeout(() => { if (!solved) biscuit?.setPose('idle'); }, 500);
      if (isSolved(id, s)) onSolved();
      else syncButtons();
      return r;
    },
  };
  const shelfSay = (r) => {
    if (P0.type === 'shelves' && r.fx?.state) {
      const key = r.fx.state;
      const tipKey = { melt: 'melt', soft: 'soft', firm: 'firm' }[key] || key;
      if (r.fx.mend) tipLine('shelves', 'mend'); else tipLine('shelves', tipKey);
    }
    if (P0.type === 'jugs' && r.fx?.over) tipLine('jugs', 'over');
  };

  const board = BOARDS[P0.type].mount(bhost, ctx);

  // ---- controls ----
  const undo = gumdrop({ role: 'mint', shape: 'round', label: 'Undo', icon: 'undo', test: 'undo', at: L.undo, onPress: () => doUndo(), repeat: true });
  const again = gumdrop({ role: 'mint', shape: 'round', label: 'Again', icon: 'again', test: 'again', at: L.again, onPress: () => doAgain() });
  const hint = hintButton(L.hint, () => climb());
  const next = gumdrop({ role: 'pink', shape: 'pill', size: 'main', label: 'Next', icon: 'next', test: 'next', at: L.next, onPress: () => goNext() });
  const another = gumdrop({ role: 'berry', shape: 'pill', label: 'Another way?', test: 'another', at: L.another, size: 'small', onPress: () => doAnother() });
  next.style.display = 'none';
  another.style.display = 'none';
  ui.append(undo, again, hint, next, another);

  // the puzzle strip: one gumdrop per puzzle reached
  const strip = [];
  if (L.strip) {
    const list = chapterPuzzles(P0.ch);
    const firstOpen = list.find((q) => !app.save.solved[q.id]);
    list.forEach((q, i) => {
      const reached = app.save.solved[q.id] || q === firstOpen || q.id === id;
      if (!reached) return;
      const b = gumdrop({ role: app.save.solved[q.id] ? 'mint' : 'pink', shape: 'round', label: '', icon: '', test: `strip-${q.id}`, at: { x: L.strip.x + i * 72, y: L.strip.y, w: 64, h: 64 }, onPress: () => {
        if (q.id === id) return;
        // inside a replay the strip stays a replay: the story's own place is never rewritten
        if (params.fromBook) return app.go('puzzle', { id: q.id, fromBook: true }, { from: app.cameFrom });
        setStory(app, { puzzle: q.id, at: 'puzzle' });
        app.go('puzzle', { id: q.id, fresh: !!app.save.solved[q.id] }, { from: null });
      } });
      b.setAttribute('aria-label', `Puzzle ${q.id}${app.save.solved[q.id] ? ', solved' : ''}`);
      b.innerHTML = `<span class="strip-n">${i + 1}</span>`;
      if (q.id === id) b.classList.add('current');
      ui.append(b);
      strip.push(b);
    });
  }

  /** After Undo or Again the board may no longer be solved: Next and Another way go with it. */
  function resolve() {
    solved = isSolved(id, s);
    host.classList.toggle('is-solved', solved);
    if (!solved) { next.style.display = 'none'; another.style.display = 'none'; }
  }
  function syncButtons() {
    undo.style.visibility = hist.length ? 'visible' : 'hidden';
    undo.style.pointerEvents = hist.length ? 'auto' : 'none';
  }
  function doUndo() {
    if (!hist.length) return;
    lastInput = performance.now();
    s = hist.pop();
    acts.pop();
    board.render(s, null);
    resolve();
    persist();
    syncButtons();
    app.score.press();
    app.bump();
  }
  function doAgain() {
    lastInput = performance.now();
    hist.push(s);
    acts.push({ t: '__again' });
    s = initState(id);
    // an Again is one undoable step: the history keeps the state before it
    acts.pop();
    board.render(s, null);
    resolve();
    persist();
    syncButtons();
    app.score.press();
    app.bump();
  }
  function doAnother() {
    doAgain();
    next.style.display = 'none';
    another.style.display = 'none';
    solved = false;
    host.classList.remove('is-solved');
    app.say(P[id].say);
  }
  function goNext() {
    app.score.press();
    if (!replay) app.save.run = null;
    app.replayRun = null;
    if (params.fromBook) return app.go('book', {}, { from: null });
    return afterPuzzle(app, id);
  }

  // ---- hints ----
  function climb() {
    const now = performance.now();
    if (now - rungAt > 20000) rung = 0;
    rungAt = now;
    lastInput = now;
    rung = Math.min(3, rung + 1);
    app.bump();
    if (solved) { app.say(P[id].done); return; }
    const plan = planFor(id, s);
    if (rung === 1) {
      app.say(acts.length === 0 ? P[id].h1 : SYS.look[1]);
      const r = plan?.[0] ? board.rects(plan[0]) : null;
      if (r?.from) ring(r.from);
      biscuit?.setPose('thinking');
      return;
    }
    if (!plan || !plan.length) { app.say('Try undoing one step.'); ring(null, undo); return; }
    const act = plan[0];
    const line = hintLine(P0.type, act, P0.data, s, NAMES);
    const r = board.rects(act);
    if (rung === 2) {
      app.say(line);
      if (r.from) ring(r.from);
      if (r.to) ring(r.to, null, true);
      biscuit?.setPose('point');
      return;
    }
    app.say(SYS.hint3[1]);
    if (r.from) ring(r.from);
    pawDo(act, r);
  }
  function ring(r, el, dim) {
    const e = document.createElement('div');
    e.className = 'ring';
    if (el) { const q = el.getBoundingClientRect(); const hr = bhost.getBoundingClientRect(); Object.assign(e.style, { left: `${q.left - hr.left - 6}px`, top: `${q.top - hr.top - 6}px`, width: `${q.width + 12}px`, height: `${q.height + 12}px` }); }
    else Object.assign(e.style, { left: `${r.x - 8}px`, top: `${r.y - 8}px`, width: `${r.w + 16}px`, height: `${r.h + 16}px`, borderRadius: r.w > 180 || r.h > 180 ? '28px' : '50%' });
    bhost.append(e);
    e.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'scale(1)' }, { opacity: 0.35 }, { opacity: 1 }, { opacity: 0 }], { duration: 1600 }).onfinish = () => e.remove();
  }
  let pawAnim = null;
  function pawDo(act, r, play = true) {
    const paw = document.createElement('div');
    paw.className = 'paw';
    paw.innerHTML = '<svg viewBox="0 0 48 48" width="70" height="70"><g fill="currentColor"><ellipse cx="13" cy="21" rx="4.6" ry="5.6"/><ellipse cx="21" cy="12" rx="4.6" ry="5.8"/><ellipse cx="31" cy="12" rx="4.6" ry="5.8"/><ellipse cx="39" cy="21" rx="4.6" ry="5.6"/><path d="M26 23 C17 23 11 32 16 37 C20 41 23 38 26 38 C29 38 32 41 36 37 C41 32 35 23 26 23Z"/></g></svg>';
    const f = { x: r.from.x + r.from.w / 2 - 35, y: r.from.y + r.from.h / 2 - 35 };
    const t = r.to ? { x: r.to.x + r.to.w / 2 - 35, y: r.to.y + r.to.h / 2 - 35 } : { x: f.x + 50, y: f.y };
    paw.style.left = `${f.x}px`;
    paw.style.top = `${f.y}px`;
    bhost.append(paw);
    biscuit?.setPose('point');
    const at = s;
    pawAnim?.cancel();
    pawAnim = paw.animate([{ transform: 'translate3d(0,0,0)' }, { transform: `translate3d(${t.x - f.x}px,${t.y - f.y}px,0)` }], { duration: 1200, easing: 'ease-in-out', fill: 'forwards' });
    pawAnim.onfinish = () => {
      paw.remove();
      pawAnim = null;
      // only if she has not moved and the screen is still this one
      if (play && app.alive && app.screenEl === host && s === at && !solved) ctx.dispatch(act);
    };
  }

  // ---- solving ----
  function onSolved(quiet = false) {
    if (solved) return;
    solved = true;
    host.classList.add('is-solved');
    app.save.solved[id] = encodeSolution(id, s);
    app.touch();
    board.solvedMoment?.(s);
    scene.cast.setAll('glad', 'biscuit');
    biscuit?.setPose('glad');
    if (!quiet) {
      app.score.solve();
      scene.topFx.sparkle(area.x + area.w / 2, area.y + area.h * 0.4, 10);
      scene.topFx.celebrate({ 1: 'flour', 2: 'steam', 3: 'sugar', 4: 'coin', 5: 'lantern' }[P0.ch], area.x + area.w / 2, area.y + area.h * 0.45);
    }
    app.say(P[id].done, 'narrator', { silent: quiet });
    app.bump();
    const fact = P[id].fact || P[id].second;
    if (fact && !quiet) setTimeout(() => { if (app.alive && app.screenEl === host) app.say(fact); }, 2600);
    setTimeout(() => {
      next.style.display = '';
      if (!UNIQUE.has(id)) another.style.display = '';
      app.bump();
      if (!UNIQUE.has(id) && !app.sitting.said.has('anotherWay')) { app.sitting.said.add('anotherWay'); setTimeout(() => app.say(SYS.anotherWay[1]), 3000); }
    }, quiet || reducedMotion() ? 0 : 1800);
    syncButtons();
  }

  // ---- quiet help ----
  const idle = setInterval(() => {
    if (solved || document.hidden) return;
    const quiet = performance.now() - lastInput;
    if (wigglesLeft === 2 && quiet > 25000) { wigglesLeft = 1; wiggle(); }
    else if (wigglesLeft === 1 && quiet > 90000) { wigglesLeft = 0; wiggle(); }
  }, 2000);
  function wiggle() {
    biscuit?.setPose('wiggle');
    app.score.mrrp();
    hint.classList.add('glow');
    setTimeout(() => { hint.classList.remove('glow'); biscuit?.setPose('idle'); }, 1300);
    lastInput = performance.now();
  }
  const onInput = () => {
    lastInput = performance.now();
    if (pawAnim) { pawAnim.cancel(); pawAnim = null; bhost.querySelectorAll('.paw').forEach((e) => e.remove()); }
  };
  host.addEventListener('pointerdown', onInput, { capture: true });

  // ---- opening line ----
  app.bed.play(`c${P0.ch}`);
  app.speech.prepare([P[id].say, P[id].h1, P[id].done, P[id].fact].filter(Boolean));
  if (restored) app.say(P[id].say, 'narrator', { silent: true }); else app.say(P[id].say);
  if (isSolved(id, s)) { solved = false; onSolved(restored); }
  // a second quiet line a few seconds after a first look, for puzzles that have one
  const entryTip = { '3.3': () => TIPS.share.halve, '4.3': () => TIPS.coins.change, '4.2': () => P['4.2'].tip, '4.4': () => P['4.4'].tip }[id];
  const tipTimer = entryTip && !restored ? setTimeout(() => { if (app.alive && app.screenEl === host && acts.length === 0 && !solved) app.sayOnce(`entry.${id}`, entryTip()); }, 6000) : null;
  // the very first puzzle shows itself once, without words: ring the scoop and the barrel and let the paw carry the scoop across
  const demoTimer = id === '1.1' && !solvedBefore && !restored ? setTimeout(() => {
    if (!app.alive || app.screenEl !== host || acts.length || solved || app.sitting.said.has('demo11')) return;
    app.sitting.said.add('demo11');
    const plan = planFor(id, s);
    const r = plan?.length ? board.rects(plan[0]) : null;
    if (!r?.from || !r?.to) return;
    ring(r.from);
    ring(r.to, null, true);
    pawDo(plan[0], r, false);
  }, 4500) : null;
  syncButtons();
  app.chapterId = P0.ch;

  return {
    view: 'puzzle',
    L,
    destroy() {
      clearInterval(idle);
      pawAnim?.cancel();
      clearTimeout(tipTimer);
      clearTimeout(demoTimer);
      board.destroy?.();
      scene.destroy();
      app.ribbon = null;
    },
    puzzleInfo: () => ({ id, type: P0.type, solved, rung, moves: acts.length }),
    next() {
      if (solved) return [];
      const plan = planFor(id, s);
      if (!plan) return [];
      const r = hostRect();
      const steps = [];
      // describe the whole plan, but positions are for the board as it is now
      let sim = s;
      for (const act of plan) {
        board.gestures(act, sim).forEach((g) => steps.push(g.abs ? g : { ...g, x: g.x + r.left, y: g.y + r.top, x2: g.x2 != null ? g.x2 + r.left : undefined, y2: g.y2 != null ? g.y2 + r.top : undefined, tapTo: g.tapTo ? { x: g.tapTo.x + r.left, y: g.tapTo.y + r.top } : undefined }));
        const res = applyAction(id, sim, act);
        if (res.ok) sim = res.s;
      }
      return steps;
    },
    label: () => `${id}`,
  };
}
