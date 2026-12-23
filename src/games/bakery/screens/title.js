// The title: a living illustration with large picture buttons, a grown-ups note and the new-game question.
import { mountScene } from '../scene.js';
import { gumdrop, place, icon, noiseDataUrl } from '../ui.js';
import { freshSave } from '../save.js';
import { resume, stepLabel } from '../flow.js';
import { SYS } from '../data/story.js';
import { VOICE_CREDIT } from '../../../sound.js';
import { bindPress } from '../../../press.js';
import { drawBiscuit } from '../art/biscuit.js';
import { rng } from '../art/rng.js';

const R = (x, y, w, h) => ({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });

function titleRects(L, hasSave) {
  const { W, H, ins, mode } = L;
  const left = ins.left;
  const right = W - ins.right;
  const bottom = H - ins.bottom;
  const r = {};
  if (mode === 'land') {
    const a = bottom - 196;
    r.main = R(left + 34, a, 350, 84);
    r.newgame = R(left + 34 + 350 + 12, a + 14, 176, 64);
    const b = a + 96;
    r.decorate = R(left + 34, b, 196, 72);
    r.window = R(left + 34 + 208, b, 206, 72);
    r.book = R(left + 34 + 426, b, 224, 72);
    r.grown = R(right - 12 - 72, bottom - 12 - 72, 72, 72);
  } else if (mode === 'port') {
    const cx = W / 2;
    r.main = R(cx - 150, H * 0.735, 300, 84);
    const y = H * 0.735 + 84 + 18;
    const wd = [210, 220, 230];
    const total = wd.reduce((n, v) => n + v, 0) + 24;
    let x = cx - total / 2;
    r.decorate = R(x, y, wd[0], 72); x += wd[0] + 12;
    r.window = R(x, y, wd[1], 72); x += wd[1] + 12;
    r.book = R(x, y, wd[2], 72);
    r.newgame = R(left + 24, bottom - 12 - 64, 176, 64);
    r.grown = R(right - 24 - 64, L.sound.y + 72 + 12, 64, 64);
  } else {
    // phone: the main button, then three round ones in a row, so the shop front stays in view above them
    const cx = W / 2;
    const bw = Math.min(300, W - 40);
    const y3 = bottom - 72;
    r.newgame = R(left + 8, y3, 150, 64);
    r.grown = R(right - 8 - 64, y3, 64, 64);
    const y2 = y3 - 8 - 84;
    const gapX = (right - left - 3 * 84) / 4;
    r.decorate = R(left + gapX, y2, 84, 84);
    r.window = R(left + gapX * 2 + 84, y2, 84, 84);
    r.book = R(left + gapX * 3 + 168, y2, 84, 84);
    r.main = R(cx - bw / 2, y2 - 8 - 84, bw, 84);
  }
  return r;
}

export async function open(app, host, params = {}) {
  const L = app.layout();
  const { W, H } = L;
  const land = W >= H;
  const servedN = new Set(Object.values(app.save.served || {}).flat()).size;
  const scene = await mountScene(host, 'title', W, H, {
    bakeOpts: { key: `title|${servedN}`, served: servedN },
    people: [
      { key: 'audrey', id: 'audrey', pose: 'wave', h: 0, at: 'audrey', label: 'Audrey waves' },
      { key: 'biscuit', kind: 'cat', id: 'biscuit', pose: 'idle', h: 0, at: 'biscuit', label: 'Biscuit the cat' },
    ].map((p) => p),
  });
  return build(app, host, scene, L, params);
}

function build(app, host, scene, L, params) {
  const ui = document.createElement('div');
  ui.className = 'ui';
  host.append(ui);
  app.ribbon = null;
  const save = app.save;
  const rects = titleRects(L, save.story.started);
  const chrome = app.chrome(ui, L, { back: false });
  const ph = L.mode === 'phone';
  const started = save.story.started;
  const main = gumdrop({
    role: 'pink', shape: 'pill', size: 'main', label: started ? 'Continue' : 'Begin', icon: started ? 'next' : 'play',
    sub: started ? stepLabel(save) : '', test: started ? 'continue' : 'begin', at: rects.main,
    onPress: () => { app.score.press(); app.bed.play('title'); resume(app); },
  });
  if (started) { const th = chapterThumb(save.story.ch); th.className = 'cont-thumb'; main.prepend(th); main.querySelector('.gd-ico')?.remove(); }
  ui.append(main);
  if (started) {
    const ng = gumdrop({ role: 'cocoa', shape: 'pill', label: 'New game', icon: 'again', test: 'newgame', at: rects.newgame, size: 'small', onPress: () => openConfirm() });
    ui.append(ng);
  }
  ui.append(
    gumdrop({ role: 'mint', shape: ph ? 'round' : 'pill', size: ph ? 'main' : 'normal', label: 'Decorate', icon: 'brush', test: 'decorate', at: rects.decorate, onPress: () => { app.bed.play('studio'); app.go('studio', {}, { from: { view: 'title', params: {} } }); } }),
    gumdrop({ role: 'berry', shape: ph ? 'round' : 'pill', size: ph ? 'main' : 'normal', label: ph ? 'Window' : 'The window', icon: 'window', test: 'thewindow', at: rects.window, onPress: () => { app.bed.play('window'); app.go('window', { plain: true }, { from: { view: 'title', params: {} } }); } }),
    gumdrop({ role: 'berry', shape: ph ? 'round' : 'pill', size: ph ? 'main' : 'normal', label: ph ? 'Recipes' : 'Recipe book', icon: 'book', test: 'book', at: rects.book, onPress: () => { app.bed.play('book'); app.go('book', {}, { from: { view: 'title', params: {} } }); } }),
  );
  const grown = gumdrop({ role: 'cocoa', shape: 'round', label: 'Grown-ups', icon: 'question', test: 'grownups', at: rects.grown, size: 'small', onPress: () => openGrown() });
  grown.classList.add('gd-tiny');
  ui.append(grown);

  // a one-second long-press on the sign opens the note too
  const sign = document.createElement('div');
  sign.className = 'sign-hit';
  sign.setAttribute('aria-hidden', 'true');
  const sa = scene.baked.anchors?.sign;
  if (sa) { place(sign, { x: sa.x, y: sa.y, w: sa.w, h: sa.h }); sign.style.pointerEvents = 'auto'; ui.append(sign); }
  let lp = null;
  sign.addEventListener('pointerdown', () => { lp = setTimeout(() => openGrown(), 1000); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => sign.addEventListener(t, () => clearTimeout(lp)));

  let overlay = null;
  function closeOverlay() {
    overlay?.remove();
    overlay = null;
    app.speech.cancel();
    app.setView('title');
    chrome.back?.remove();
    chrome.back = null;
  }
  function addBack() {
    if (chrome.back) return;
    chrome.back = gumdrop({ role: 'cocoa', shape: 'round', label: 'Back', icon: 'back', test: 'back', at: L.back, onPress: () => closeOverlay() });
    ui.append(chrome.back);
  }
  function panel(cls) {
    overlay?.remove();
    const o = document.createElement('div');
    o.className = `veil ${cls}`;
    ui.append(o);
    overlay = o;
    return o;
  }
  function openGrown() {
    if (overlay) return;
    const o = panel('grown');
    const w = Math.min(640, L.W - 24);
    const h = Math.min(560, L.H - 190);
    const p = document.createElement('div');
    p.className = 'glass note';
    place(p, { x: (L.W - w) / 2, y: (L.H - h) / 2 + 20, w, h });
    p.innerHTML = `<h2>For grown-ups</h2>
      <p><b>What this teaches.</b> Measuring with unmarked containers (a scoop holds a fixed amount; what is left in one is also a measure). Putting steps in order and fitting jobs into time. Fractions as equal sharing: halves, quarters and eighths, and that equal parts need not look alike. Shapes that fit with no gaps. Counting coins, and counting up to give change. Yeast is a living thing that wakes in warmth, sleeps in the cold and stops if it is too hot.</p>
      <p><b>One question to talk about.</b> "Three pies for four friends: could you do it with fewer cuts? Which way would you choose, and why?"</p>
      <p><b>One thing to do away from the screen.</b> Bake a plain loaf together. Let her level every scoop with a knife, watch the dough rise in a warm spot, and share the loaf in equal pieces.</p>
      <p><b>How it works.</b> There are no timers, scores or lives. Hints are free and are never counted. Her window, her recipe book and her cakes are kept on this device only.</p>
      <p><b>Credits.</b> Game design, art and code made for Audrey. Fonts: Lobster Two and Andika, SIL Open Font License. ${VOICE_CREDIT}</p>`;
    o.append(p);
    const x = gumdrop({ role: 'cocoa', shape: 'round', label: 'Close', icon: 'close', test: 'grown-close', at: { x: p.offsetLeft + w - 40, y: p.offsetTop - 30, w: 72, h: 72 }, onPress: () => closeOverlay() });
    o.append(x);
    app.setView('grownups');
    addBack();
  }
  function openConfirm() {
    if (overlay) return;
    const o = panel('confirm');
    const w = Math.min(600, L.W - 24);
    const h = Math.min(430, L.H - 120);
    const p = document.createElement('div');
    p.className = 'glass ask';
    place(p, { x: (L.W - w) / 2, y: (L.H - h) / 2, w, h });
    const pic = document.createElement('canvas');
    pic.width = 300; pic.height = 150;
    pic.className = 'ask-pic';
    drawAskPicture(pic);
    const q = document.createElement('div');
    q.className = 'ask-line';
    q.textContent = SYS.newGameAsk[1];
    p.append(pic, q);
    o.append(p);
    const yes = gumdrop({ role: 'cherry', shape: 'pill', size: 'main', label: 'Start over', icon: 'again', test: 'confirm-yes', at: { x: p.offsetLeft + w / 2 - (L.mode === 'phone' ? 160 : 276), y: p.offsetTop + h - 110, w: L.mode === 'phone' ? 150 : 264, h: 84 }, onPress: () => startOver() });
    const no = gumdrop({ role: 'mint', shape: 'pill', size: 'main', label: 'Keep my story', icon: 'moon', test: 'confirm-no', at: { x: p.offsetLeft + w / 2 + (L.mode === 'phone' ? 10 : 12), y: p.offsetTop + h - 110, w: L.mode === 'phone' ? 150 : 264, h: 84 }, onPress: () => closeOverlay() });
    o.append(yes, no);
    app.setView('confirm');
    addBack();
    app.say(SYS.newGameAsk[1], 'narrator', { ribbon: null });
  }
  function startOver() {
    const old = app.save;
    const fresh = freshSave();
    fresh.free = old.free;
    fresh.legacy = old.legacy;
    fresh.prefs = old.prefs;
    app.save = fresh;
    app.touch();
    app.saver.flush();
    app.speech.cancel();
    app.go('title', {}, { from: null });
  }
  return {
    view: 'title', L,
    destroy() { scene.destroy(); clearTimeout(lp); },
    label: () => (started ? 'continue' : 'begin'),
  };
}

function drawAskPicture(c) {
  const g = c.getContext('2d');
  g.scale(1.25, 1.25);
  const gr = g.createLinearGradient(0, 0, 0, 120);
  gr.addColorStop(0, '#25407E'); gr.addColorStop(1, '#3E67AE');
  g.fillStyle = gr; g.beginPath(); g.roundRect ? g.roundRect(0, 0, 240, 120, 16) : g.rect(0, 0, 240, 120); g.fill();
  // a closing book beside sleeping Biscuit
  g.save(); g.translate(62, 92);
  g.fillStyle = '#9E2A5C'; g.beginPath(); g.moveTo(-44, 0); g.lineTo(44, 0); g.lineTo(40, -42); g.lineTo(-40, -42); g.closePath(); g.fill();
  g.fillStyle = '#FF86B3'; g.beginPath(); g.moveTo(-40, -42); g.lineTo(0, -52); g.lineTo(0, -6); g.lineTo(-40, -2); g.closePath(); g.fill();
  g.fillStyle = '#E8F3FF'; g.beginPath(); g.moveTo(0, -52); g.lineTo(40, -42); g.lineTo(38, -4); g.lineTo(0, -8); g.closePath(); g.fill();
  g.restore();
  g.save(); g.translate(168, 108); drawBiscuit(g, 70, { mode: 'asleep', t: 1, eyes: 'closed' }); g.restore();
}

/** A small round glass picture of the chapter's place, for the Continue button. */
function chapterThumb(ch) {
  const c = document.createElement('canvas');
  c.width = c.height = 112;
  const g = c.getContext('2d');
  const sky = { 1: ['#2B3F86', '#8A7FC8', '#F2A27C'], 2: ['#0C1633', '#14244F', '#25407E'], 3: ['#3E67AE', '#9DB6E8', '#FFB3A8'], 4: ['#6E8FD8', '#C9A6E6', '#FFC2A0'], 5: ['#070D22', '#14244F', '#1F2F6B'] }[ch] || ['#0C1633', '#1E3470', '#4A74B8'];
  g.save();
  g.beginPath(); g.arc(56, 56, 54, 0, 7); g.clip();
  const gr = g.createLinearGradient(0, 0, 0, 112);
  gr.addColorStop(0, sky[0]); gr.addColorStop(0.6, sky[1]); gr.addColorStop(1, sky[2]);
  g.fillStyle = gr; g.fillRect(0, 0, 112, 112);
  g.fillStyle = '#E8F3FF'; g.beginPath(); g.ellipse(56, 100, 80, 26, 0, 0, 7); g.fill();
  g.fillStyle = '#25407E'; g.fillRect(30, 56, 52, 40);
  g.fillStyle = '#E8F3FF'; g.beginPath(); g.moveTo(24, 58); g.lineTo(56, 34); g.lineTo(88, 58); g.fill();
  g.fillStyle = '#FFC46B'; g.fillRect(40, 66, 14, 14); g.fillRect(60, 66, 14, 14);
  g.restore();
  g.strokeStyle = 'rgba(232,243,255,.85)'; g.lineWidth = 5; g.beginPath(); g.arc(56, 56, 52, 0, 7); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(40, 28, 22, 8, -0.5, 0, 7); g.fill();
  return c;
}
