// The decorating studio (free play) and the case of kept cakes.
import { mountScene } from '../scene.js';
import { gumdrop, createRibbon, place, icon } from '../ui.js';
import { Actor } from '../art/actors.js';
import { drawCake, drawTopper, geometry, unproject, project, TOPPERS, TOPPER_NAMES, K } from '../art/cake.js';
import { ICING, ICING_NAMES, SPONGE } from '../art/palette.js';
import { cleanCake } from '../save.js';
import { SYS } from '../data/story.js';
import { bindPress } from '../../../press.js';
import { studioRects, cakesRects, askRects } from '../geometry.js';

const R = (x, y, w, h) => ({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });
const TOOLS = [['glaze', 'Glaze', 'brush'], ['pipe', 'Pipe', 'brush'], ['rosette', 'Rosette', 'star'], ['dot', 'Dots', 'plus'], ['sprinkle', 'Sprinkles', 'star'], ['topper', 'Toppers', 'keep']];

export async function open(app, host, params = {}) {
  const L = app.layout();
  const { W, H } = L;
  const scene = await mountScene(host, 'studio', W, H, { bakeOpts: { key: 'studio' } });
  const ui = document.createElement('div');
  ui.className = 'ui';
  host.append(ui);
  app.chrome(ui, L);
  const r = studioRects(L);
  const ribbon = createRibbon(r.ribbon, () => app.speech.speak(app.lastLine, 'narrator'));
  ui.append(ribbon.el);
  app.ribbon = ribbon;
  app.bed.play('studio');
  const cat = new Actor({ kind: 'cat', id: 'biscuit', h: 92, pose: 'idle', label: 'Biscuit watches from a stool' });
  scene.cast.add('biscuit', cat, scene.anchors.stool.x, scene.anchors.stool.y + 4);
  const save = app.save;
  let cake = null;
  let editing = 0;
  if (params.edit) { const c = save.free.cakes.find((x) => x.id === params.edit); if (c) { cake = JSON.parse(JSON.stringify(c)); editing = c.id; } }
  if (!cake && save.free.draft) { cake = JSON.parse(JSON.stringify(save.free.draft)); editing = cake.id || 0; }
  const DEFAULT_GLAZE = { vanilla: 0, cocoa: 4, strawberry: 4 };
  // the studio opens on a cake she can decorate at once; 'New cake' opens the chooser as a sheet beside it
  let step = 2;
  if (!cake) cake = { id: 0, base: 'round', sponge: 'vanilla', ops: [{ t: 'glaze', c: DEFAULT_GLAZE.vanilla, s: 0, a: 0, r: 0 }] };
  let tool = 'glaze';
  let color = 0;
  let width = 1;
  let topperK = 0;
  let rot = 0;
  let spin = 0;
  const hist = [];

  const canvas = document.createElement('canvas');
  canvas.className = 'cake-canvas';
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  place(canvas, r.cake);
  canvas.width = Math.round(r.cake.w * dpr);
  canvas.height = Math.round(r.cake.h * dpr);
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Your cake on the turntable');
  canvas.dataset.test = 'cake';
  canvas.style.touchAction = 'none';
  canvas.style.pointerEvents = 'auto';
  const g = canvas.getContext('2d');
  ui.append(canvas);
  let geo = geometry(cake, r.cake.w, r.cake.h);
  let live = null;
  let raf = 0;
  const redraw = () => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, r.cake.w, r.cake.h);
    const c2 = live ? { ...cake, ops: [...cake.ops, live] } : cake;
    geo = drawCake(g, r.cake.w, r.cake.h, c2, rot, performance.now() / 1000);
  };
  const loop = () => { raf = requestAnimationFrame(loop); if (Math.abs(spin) > 0.02) { rot = (rot + spin + 360) % 360; spin *= 0.95; } if (cake.ops.some((o) => o.t === 'topper' && TOPPERS[o.k] === 'candle') || Math.abs(spin) > 0.02 || live) redraw(); };
  redraw();
  raf = requestAnimationFrame(loop);

  const persist = () => { save.free.draft = cleanCake({ ...cake, id: editing }, editing); save.free.draft.id = editing; app.touch(); app.bump(); };
  const commit = (op) => {
    hist.push(JSON.stringify(cake.ops));
    cake.ops.push(op);
    if (cake.ops.length > 160) cake.ops.shift();
    redraw();
    persist();
  };

  // --- the studio's pointer work ---
  const local = (e) => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  let st = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (step !== 2 || st) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* mouse */ }
    const p = local(e);
    const hit = unproject(cake, geo, rot, p.x, p.y);
    const onPlate = !hit && Math.abs(p.x - geo.cx) <= geo.plateR && Math.abs(p.y - geo.plateY) <= geo.plateR * K * 1.3;
    st = { id: e.pointerId, p0: p, last: p, hit, rotating: !hit && onPlate, pts: [], travel: 0, angle: Math.atan2(p.x - geo.cx, p.y - geo.plateY), topper: null };
    if (hit && tool === 'topper') {
      // grab an existing topper
      let best = null; let bd = 34;
      cake.ops.forEach((op, i) => { if (op.t !== 'topper') return; const q = project(cake, op, geo, rot); const dd = Math.hypot(q.x - p.x, q.y - p.y + 18); if (q.front && dd < bd) { bd = dd; best = i; } });
      if (best != null) st.topper = best;
    }
    if (hit && ['pipe', 'sprinkle'].includes(tool)) { st.pts = [[hit.a, hit.r]]; live = { t: tool, c: color, s: hit.s, a: hit.a, r: hit.r, w: width, p: st.pts }; }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!st || e.pointerId !== st.id) return;
    const p = local(e);
    if (st.rotating) {
      const a = Math.atan2(p.x - geo.cx, p.y - geo.plateY);
      let da = ((a - st.angle) * 180) / Math.PI;
      da = ((da + 540) % 360) - 180;
      rot = (rot - da + 360) % 360;
      spin = -da;
      st.angle = a;
      redraw();
      return;
    }
    st.travel += Math.hypot(p.x - st.last.x, p.y - st.last.y);
    st.last = p;
    if (st.topper != null) {
      const h = unproject(cake, geo, rot, p.x, p.y + 18);
      if (h) { const op = cake.ops[st.topper]; op.s = h.s; op.a = h.a; op.r = h.r; redraw(); }
      st.moved = true;
      return;
    }
    if (live && st.hit) {
      const h = unproject(cake, geo, rot, p.x, p.y);
      if (h && h.s === live.s) {
        const prev = st.pts[st.pts.length - 1];
        const q = project(cake, { ...live, a: prev[0], r: prev[1] }, geo, rot);
        if (Math.hypot(q.x - p.x, q.y - p.y) > (tool === 'pipe' ? 9 : 40) && st.pts.length < 80) {
          if (tool === 'sprinkle') { const n = 4 + Math.floor(Math.random() * 3); for (let k = 0; k < n && st.pts.length < 80; k++) st.pts.push([(h.a + Math.floor(Math.random() * 14 - 7) + 360) % 360, Math.max(0, Math.min(100, h.r + Math.floor(Math.random() * 14 - 7)))]); app.score.sprinkle(); } else { st.pts.push([h.a, h.r]); app.score.bead(); }
          redraw();
        }
      }
    }
  });
  const end = (e, cancel) => {
    if (!st || e.pointerId !== st.id) return;
    const s2 = st;
    st = null;
    const p = local(e);
    if (cancel) { live = null; redraw(); return; }
    if (s2.rotating) return;
    if (s2.topper != null) {
      const op = cake.ops[s2.topper];
      const h = unproject(cake, geo, rot, p.x, p.y + 18);
      if (s2.moved && !h) { hist.push(JSON.stringify(cake.ops)); cake.ops.splice(s2.topper, 1); }
      redraw(); persist();
      return;
    }
    if (live) {
      const op = live;
      live = null;
      if (op.p.length > 1 || tool === 'sprinkle') { op.a = op.p[0][0]; op.r = op.p[0][1]; commit({ ...op, p: op.p.slice(0, 80) }); }
      else if (tool === 'pipe') commit({ ...op, t: 'dot' });
      redraw();
      return;
    }
    const h = s2.hit;
    if (!h) return;
    if (tool === 'glaze') { commit({ t: 'glaze', c: color, s: 0, a: h.a, r: h.r }); app.score.glaze(); }
    else if (tool === 'rosette') { if (h.s === 0) { commit({ t: 'rosette', c: color, s: 0, a: h.a, r: h.r }); app.score.bead(); } }
    else if (tool === 'dot') { commit({ t: 'dot', c: color, s: h.s, a: h.a, r: h.r }); app.score.bead(); }
    else if (tool === 'topper') { commit({ t: 'topper', c: color, s: h.s, a: h.a, r: h.r, k: topperK }); app.score.accept(); }
  };
  canvas.addEventListener('pointerup', (e) => end(e, false));
  canvas.addEventListener('pointercancel', (e) => end(e, true));

  // --- controls ---
  const toolEls = [];
  const swEls = [];
  const ctxEls = [];
  const controls = document.createElement('div');
  controls.className = 'studio-controls';
  ui.append(controls);
  TOOLS.forEach(([k, label, ic], i) => {
    const b = gumdrop({ role: 'mint', shape: 'round', label, icon: ic, test: `tool-${k}`, at: r.tools[i], size: 'normal', onPress: () => { tool = k; paint(); app.bump(); } });
    controls.append(b);
    toolEls.push([k, b]);
  });
  ICING.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'swatch';
    b.dataset.test = `swatch-${i}`;
    b.setAttribute('aria-label', `${ICING_NAMES[i]} icing`);
    place(b, r.swatches[i]);
    b.style.setProperty('--sw', c);
    bindPress(b, () => { color = i; paint(); app.score.press(); app.bump(); });
    controls.append(b);
    swEls.push(b);
  });
  const ctxBar = document.createElement('div');
  ctxBar.className = 'ctxbar';
  place(ctxBar, r.ctx);
  controls.append(ctxBar);
  function paintCtx() {
    ctxBar.innerHTML = '';
    if (tool === 'pipe') {
      [['S', 0], ['M', 1], ['L', 2]].forEach(([lab, w]) => { const b = document.createElement('button'); b.type = 'button'; b.className = `wbtn${width === w ? ' on' : ''}`; b.dataset.test = `width-${w}`; b.setAttribute('aria-label', `${['Small', 'Medium', 'Large'][w]} pipe`); b.style.width = b.style.height = `${r.sz || 64}px`; b.innerHTML = `<i style="width:${10 + w * 8}px;height:${10 + w * 8}px"></i>`; bindPress(b, () => { width = w; paintCtx(); app.score.press(); }); ctxBar.append(b); });
    } else if (tool === 'topper') {
      TOPPERS.forEach((k, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = `wbtn tp${topperK === i ? ' on' : ''}`; b.dataset.test = `topper-${i}`; b.setAttribute('aria-label', TOPPER_NAMES[i]); b.style.width = b.style.height = `${r.sz || 64}px`; const c = document.createElement('canvas'); c.width = c.height = 56; c.style.cssText = 'width:44px;height:44px;pointer-events:none'; const gg = c.getContext('2d'); drawTopper(gg, i, 28, 48, 0.9, 0); b.append(c); bindPress(b, () => { topperK = i; paintCtx(); app.score.press(); }); ctxBar.append(b); });
    }
  }
  function paint() {
    toolEls.forEach(([k, b]) => b.classList.toggle('on', k === tool));
    swEls.forEach((b, i) => b.classList.toggle('on', i === color));
    // the topper grid takes two rows: the colours move down to make room instead of hiding under it
    const roomy = tool === 'topper' && L.mode === 'land' && !L.side;
    ctxBar.style.height = roomy ? '144px' : '';
    swEls.forEach((b) => { b.style.transform = roomy ? 'translateY(72px)' : ''; });
    paintCtx();
  }
  const undo = gumdrop({ role: 'mint', shape: 'round', label: 'Undo', icon: 'undo', test: 'undo', at: r.undo, repeat: true, onPress: () => { if (!hist.length) return; cake.ops = JSON.parse(hist.pop()); redraw(); persist(); app.score.press(); } });
  const clear = gumdrop({ role: 'cocoa', shape: 'round', label: 'Clear', icon: 'trash', test: 'clear', at: r.clear, onPress: () => { if (!cake.ops.length) return; hist.push(JSON.stringify(cake.ops)); cake.ops = []; redraw(); persist(); app.score.press(); } });
  const keep = gumdrop({ role: 'pink', shape: 'pill', size: 'main', label: 'Keep', icon: 'keep', test: 'keep', at: r.keep, onPress: () => keepIt() });
  const cakes = gumdrop({ role: 'berry', shape: 'pill', size: 'main', label: 'My cakes', icon: 'window', test: 'mycakes', at: r.cakes, onPress: () => app.go('cakes', {}, { from: { view: 'studio', params: {} } }) });
  controls.append(undo, clear, keep, cakes);
  function keepIt() {
    if (step !== 2 || !cake.ops.length) { app.say('Add a little decoration first.', 'narrator'); app.score.press(); return; }
    app.score.window();
    const out = cleanCake({ ...cake, id: editing || save.free.nextId }, save.free.nextId);
    if (editing && save.free.cakes.some((c) => c.id === editing)) {
      save.free.cakes = save.free.cakes.map((c) => (c.id === editing ? { ...out, id: editing } : c));
    } else if (save.free.cakes.length >= 24) {
      save.free.draft = { ...out, id: 0 };
      app.touch();
      return app.go('cakes', { replace: true }, { from: { view: 'studio', params: {} } });
    } else {
      out.id = save.free.nextId;
      save.free.nextId += 1;
      save.free.cakes.push(out);
    }
    save.free.draft = null;
    app.touch();
    app.say(SYS.kept[1], 'narrator');
    cake = { id: 0, base: cake.base, sponge: cake.sponge, ops: [] };
    editing = 0;
    hist.length = 0;
    redraw();
  }

  // --- step 1: pick a cake ---
  let pickEl = null;
  function showPick() {
    pickEl?.remove();
    const p = document.createElement('div');
    p.className = 'glass pick';
    const land2 = L.mode === 'land';
    // a sheet over the tools, never over the cake: right column on a landscape iPad, bottom sheet otherwise
    const { x: sx, y: sy, w, h } = r.pick;
    place(p, { x: sx, y: sy, w, h });
    pickEl = p;
    const bases = [['round', 'Round'], ['tall', 'Tall'], ['square', 'Square'], ['cupcake', 'Cupcake']];
    const sponges = [['vanilla', 'Vanilla'], ['cocoa', 'Cocoa'], ['strawberry', 'Strawberry']];
    p.classList.add('compact');
    p.setAttribute('role', 'group');
    p.setAttribute('aria-label', 'Choose a cake');
    p.innerHTML = '<div class="pick-row bases"></div><div class="pick-row sponges"></div>';
    const bRow = p.querySelector('.bases');
    const sRow = p.querySelector('.sponges');
    const iw = w - 58;
    const bw = land2 ? Math.floor((iw - 12 - 14) / 2) : Math.min(150, Math.floor((iw - 3 * 12 - 16) / 4));
    bases.forEach(([k, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `pickbtn${cake.base === k ? ' on' : ''}`;
      b.dataset.test = `base-${k}`;
      b.setAttribute('aria-label', label);
      b.style.width = `${bw}px`;
      const cw = bw - 14;
      const c = document.createElement('canvas'); c.width = 240; c.height = 200; c.style.cssText = `width:${cw}px;height:${cw * 0.83}px`;
      const gg = c.getContext('2d');
      drawCake(gg, 240, 200, { base: k, sponge: cake.sponge, ops: [] }, 20, 0, { noPlate: true });
      b.append(c, Object.assign(document.createElement('span'), { textContent: label }));
      bindPress(b, () => { cake.base = k; geo = geometry(cake, r.cake.w, r.cake.h); redraw(); persist(); showPick(); });
      bRow.append(b);
    });
    const spw = land2 ? Math.floor((iw - 2 * 10) / 3) : Math.min(150, Math.floor((iw - 2 * 10 - (w >= 600 ? 260 : 0)) / 3));
    sponges.forEach(([k, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `pickbtn sp${land2 ? ' stack' : ''}${cake.sponge === k ? ' on' : ''}`;
      b.dataset.test = `sponge-${k}`;
      b.setAttribute('aria-label', `${label} sponge`);
      b.style.cssText = `width:${spw}px;min-height:64px`;
      b.innerHTML = `<i style="background:${SPONGE[k]}"></i><span>${label}</span>`;
      bindPress(b, () => { cake.sponge = k; redraw(); persist(); showPick(); });
      sRow.append(b);
    });
    const go = gumdrop({ role: 'pink', shape: 'pill', size: 'main', label: 'Decorate', icon: 'brush', test: 'startdeco', onPress: () => { step = 2; p.remove(); pickEl = null; if (!cake.ops.length) cake.ops.push({ t: 'glaze', c: DEFAULT_GLAZE[cake.sponge] ?? 0, s: 0, a: 0, r: 0 }); else if (cake.ops.length === 1 && cake.ops[0].t === 'glaze' && cake.ops[0].s === 0) cake.ops[0].c = DEFAULT_GLAZE[cake.sponge] ?? 0; app.say(SYS.freeIntro[1], 'narrator'); redraw(); persist(); } });
    go.style.cssText = `position:relative;width:${L.side ? w - 40 : w >= 600 || land2 ? 240 : 220}px;height:${L.side ? 60 : 84}px;flex:none`;
    // wide sheets keep Decorate on the colours' row; narrow ones put it under them
    (w >= 600 && !land2 ? sRow : p).append(go);
    ui.append(p);
    app.bump();
  }
  // the 'New cake' tile sits on the corner of the cake itself
  const fresh = gumdrop({ role: 'berry', shape: L.side ? 'pill' : 'round', label: 'New cake', icon: 'plus', test: 'newcake', at: r.newcake, onPress: () => {
    if (pickEl) return;
    if (cake.ops.length > 1) hist.push(JSON.stringify(cake.ops));
    cake = { id: 0, base: cake.base, sponge: cake.sponge, ops: [{ t: 'glaze', c: DEFAULT_GLAZE[cake.sponge] ?? 0, s: 0, a: 0, r: 0 }] };
    editing = 0;
    redraw(); persist();
    step = 1;
    showPick();
    app.say('Choose a cake', 'narrator');
  } });
  controls.append(fresh);
  { const first = !app.sitting.said.has('freeIntro'); app.sitting.said.add('freeIntro'); app.say(SYS.freeIntro[1], 'narrator', { silent: !first }); }
  paint();
  return {
    view: 'studio', L,
    destroy() { cancelAnimationFrame(raf); scene.destroy(); app.ribbon = null; },
    label: () => 'studio',
  };
}

export async function openCakes(app, host, params = {}) {
  const L = app.layout();
  const { W, H } = L;
  const scene = await mountScene(host, 'studio', W, H, { bakeOpts: { key: 'cases' } });
  const ui = document.createElement('div');
  ui.className = 'ui';
  host.append(ui);
  app.chrome(ui, L);
  const ribbon = createRibbon(L.ribbon, () => app.speech.speak(app.lastLine, 'narrator'));
  ui.append(ribbon.el);
  app.ribbon = ribbon;
  const save = app.save;
  const cr = cakesRects(L, save.free.cakes.length > 0);
  const { cols, rows } = cr;
  const caseR = cr.case;
  const panel = document.createElement('div');
  panel.className = 'case';
  place(panel, caseR);
  ui.append(panel);
  const cw = caseR.w / cols;
  const ch = caseR.h / rows;
  const sz = Math.min(cw - 8, ch - 8, 118);
  // a shelf board under each row, like the shop window
  const placesShown = Math.min(24, Math.max(cols, save.free.cakes.length + 1));
  const rowsShown = Math.ceil(placesShown / cols);
  for (let r = 0; r < rowsShown; r++) {
    const shelf = document.createElement('div');
    shelf.className = 'case-shelf';
    Object.assign(shelf.style, { left: '0px', width: '100%', top: `${(r + 1) * ch - 14}px` });
    panel.append(shelf);
  }
  for (let i = 0; i < placesShown; i++) {
    const c = save.free.cakes[i];
    const x = (i % cols) * cw + (cw - sz) / 2;
    const y = Math.floor(i / cols) * ch + ch - sz - 18;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `slot${c ? '' : ' empty'}`;
    b.dataset.test = `slot-${i}`;
    b.setAttribute('aria-label', c ? `Cake ${i + 1}${params.replace ? ', replace this one' : ''}` : 'Empty place');
    Object.assign(b.style, { left: `${x}px`, top: `${y}px`, width: `${Math.max(64, sz)}px`, height: `${Math.max(64, sz)}px` });
    if (c) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = Math.round(sz * 3);
      cv.style.cssText = `position:absolute;left:50%;margin-left:${-sz * 0.75}px;bottom:${-sz * 0.34}px;width:${sz * 1.5}px;height:${sz * 1.5}px;max-width:none;pointer-events:none`;
      drawCake(cv.getContext('2d'), sz * 3, sz * 3, c, 15, 0, { noPlate: true });
      b.append(cv);
      bindPress(b, () => {
        app.score.press();
        if (tidy) { askAway(i, c); return; }
        if (params.replace) {
          const draft = save.free.draft ? { ...save.free.draft, id: c.id } : null;
          if (draft) { askReplace(i, c, draft); return; }
        }
        app.go('studio', { edit: c.id }, { from: { view: 'cakes', params: {} } });
      });
    } else b.disabled = true;
    panel.append(b);
  }
  if (params.replace) app.say(SYS.freeFull[1], 'narrator'); else app.say(save.free.cakes.length ? 'Tap a cake to decorate it more.' : 'Cakes you keep will wait here.', 'narrator', { silent: true });
  // tidy: choose a cake to throw away, with one question first
  let tidy = false;
  let ask = null;
  const closeAsk = () => { ask?.remove(); ask = null; panel.querySelectorAll('.slot.chosen').forEach((e) => e.classList.remove('chosen')); };
  // one question before a kept cake is replaced: the old cake and the new one side by side
  function askReplace(i, c, draft) {
    closeAsk();
    panel.querySelector(`[data-test="slot-${i}"]`)?.classList.add('chosen');
    ask = document.createElement('div');
    ask.className = 'glass ask-away';
    const ar = askRects(L, caseR, 'replace');
    place(ask, ar.panel);
    const pic = (cake) => { const cv = document.createElement('canvas'); cv.width = cv.height = 200; cv.style.cssText = `width:${ar.pic}px;height:${ar.pic}px`; drawCake(cv.getContext('2d'), 200, 200, cake, 15, 0, { noPlate: true }); return cv; };
    const row = document.createElement('div');
    row.className = 'ask-pair';
    row.style.cssText = `display:flex;align-items:center;justify-content:center;gap:18px;height:${ar.pic + 4}px`;
    const arrow = document.createElement('span');
    arrow.textContent = '\u2192';
    arrow.style.cssText = 'font:700 40px Andika,sans-serif;color:#fff';
    row.append(pic(c), arrow, pic(draft));
    ask.innerHTML = '<div class="ask-line">Put the new cake in this place?</div>';
    ask.append(row);
    const yes = gumdrop({ role: 'pink', shape: 'pill', size: 'main', label: 'Replace', icon: 'keep', test: 'replace-yes', at: ar.yes, onPress: () => { save.free.cakes[i] = draft; save.free.draft = null; app.touch(); app.go('studio', {}, { from: null }); } });
    const no = gumdrop({ role: 'mint', shape: 'pill', size: 'main', label: 'Keep the old one', icon: 'back', test: 'replace-no', at: ar.no, onPress: () => closeAsk() });
    no.querySelector('.gd-lab').style.fontSize = '22px';
    ask.append(yes, no);
    ui.append(ask);
    app.say('Put the new cake in this place?', 'narrator');
  }
  function askAway(i, c) {
    closeAsk();
    panel.querySelector(`[data-test="slot-${i}"]`)?.classList.add('chosen');
    ask = document.createElement('div');
    ask.className = 'glass ask-away';
    const ar = askRects(L, caseR, 'away');
    place(ask, ar.panel);
    ask.innerHTML = '<div class="ask-line">Throw this cake away?</div>';
    const yes = gumdrop({ role: 'cherry', shape: 'pill', size: 'main', label: 'Throw away', icon: 'trash', test: 'away-yes', at: ar.yes, onPress: () => { save.free.cakes = save.free.cakes.filter((x) => x.id !== c.id); if (save.free.draft && save.free.draft.id === c.id) save.free.draft = null; app.touch(); app.go('cakes', params.replace ? { replace: true } : {}, { from: app.cameFrom, fade: false }); } });
    const no = gumdrop({ role: 'mint', shape: 'pill', size: 'main', label: 'Keep it', icon: 'keep', test: 'away-no', at: ar.no, onPress: () => closeAsk() });
    ask.append(yes, no);
    ui.append(ask);
    app.say('Throw this cake away?', 'narrator');
  }
  const tidyBtn = gumdrop({ role: 'cocoa', shape: 'pill', size: 'main', label: 'Tidy', icon: 'trash', test: 'tidy', at: cr.tidy, onPress: () => {
    tidy = !tidy;
    closeAsk();
    tidyBtn.classList.toggle('on', tidy);
    panel.classList.toggle('tidy', tidy);
    app.say(tidy ? 'Tap a cake to throw it away.' : 'Tap a cake to decorate it more.', 'narrator');
  } });
  if (save.free.cakes.length) ui.append(tidyBtn);
  const newBtn = gumdrop({ role: 'pink', shape: 'pill', size: 'main', label: 'New cake', icon: 'plus', test: 'newcake', at: cr.newcake, onPress: () => { save.free.draft = null; app.touch(); app.go('studio', {}, { from: null }); } });
  ui.append(newBtn);
  return { view: 'cakes', L, destroy() { scene.destroy(); app.ribbon = null; } };
}
