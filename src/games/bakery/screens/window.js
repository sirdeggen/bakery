// The window (the shop's display and the resting scene at the end of every chapter) and the lit lane.
import { mountScene } from '../scene.js';
import { gumdrop, createRibbon, place } from '../ui.js';
import { Actor } from '../art/actors.js';
import { itemSvg } from '../art/items.js';
import { waitingSlots } from '../art/rooms.js';
import { installDefs } from '../art/svgkit.js';
import { chapterComplete, nextChapter, setStory } from '../flow.js';
import { CAPTIONS, CHAPTERS, STORY, SYS } from '../data/story.js';
import { CAST } from '../../../cast.js';
import { CHOICE_PAIRS } from '../save.js';
import { bindPress } from '../../../press.js';
import { storyCast } from './story.js';
import { runSequence } from './sequence.js';
import { restBarRects, placeHotspots } from '../geometry.js';
import { minTap } from '../layout.js';

const chapterDone = (save, n) => save.story.ch > n || (save.story.ch === n && ['rest', 'done'].includes(save.story.at)) || chapterComplete(save, n) && save.story.ch >= n && save.story.at !== 'puzzle' && save.story.at !== 'intro';

export function litNames(save) {
  const out = new Set();
  Object.values(save.served).forEach((list) => list.forEach((n) => out.add(n)));
  return [...out].sort();
}

/** Everything in the display, with where it goes. Pure, so tests can check the table. */
export function windowItems(save, side = false) {
  const items = [];
  const done = (n) => chapterDone(save, n);
  // slots: five to a shelf, each about a fifth of the glass wide, so the things she made fill it.
  // On a phone on its side the glass is short: two shelves, six slots each.
  const prod = (cap, order) => (side ? { shelf: 0, fx: 0.02 + order * 0.165 } : null);
  if (done(1)) items.push({ k: 'loaf', ...(side ? prod('loaf', 0) : { shelf: 0, fx: 0.03 }), cap: 'loaf' });
  if (done(2)) items.push({ k: 'rolls', ...(side ? prod('rolls', 1) : { shelf: 0, fx: 0.23 }), cap: 'rolls' });
  if (done(3)) items.push({ k: 'buns', ...(side ? prod('buns', 2) : { shelf: 0, fx: 0.43 }), cap: 'buns' });
  if (done(4)) items.push({ k: 'cookies', ...(side ? prod('cookies', 3) : { shelf: 1, fx: 0.03 }), cap: 'cookies' });
  if (done(5)) items.push({ k: 'tart', ...(side ? prod('tart', 4) : { shelf: 1, fx: 0.23 }), cap: 'tart' });
  const cakes = save.free.cakes.slice(-3).reverse();
  cakes.forEach((c, i) => items.push({ k: 'cake', ...(side ? { shelf: 1, fx: 0.02 + i * 0.165 } : { shelf: 2, fx: 0.03 + i * 0.2 }), cap: 'cake', cake: c }));
  if (save.legacy.loaves > 0) items.push({ k: 'oldLoaves', ...(side ? { shelf: 1, fx: 0.02 + 3 * 0.165 } : { shelf: 2, fx: 0.63 }), cap: 'oldLoaves' });
  const s = (n, who) => (save.served[n] || []).includes(who);
  if (s(1, 'mommy')) items.push({ k: 'bunting', fixed: 'bunting', cap: 'bunting' });
  if (s(1, 'hugh')) items.push({ k: 'drawing', fixed: 'drawing', cap: 'drawing' });
  if (s(2, 'daddy')) items.push({ k: 'wreath', fixed: 'wreath', cap: 'wreath' });
  if (s(2, 'olivia')) items.push({ k: 'snowflakes', fixed: 'snowflakes', cap: 'snowflakes' });
  if (s(3, 'bella')) items.push({ k: 'sugar-stars', ...(side ? prod('sugar-stars', 5) : { shelf: 1, fx: 0.43 }), cap: 'sugar-stars' });
  if (s(3, 'luke')) items.push({ k: 'sled', fixed: 'sled', cap: 'sled' });
  if (s(4, 'mia')) items.push({ k: 'lantern', fixed: 'lantern', cap: 'lantern' });
  if (s(4, 'olivia')) items.push({ k: 'jar-candle', fixed: 'candle', cap: 'jar-candle' });
  if (s(5, 'tristan')) items.push({ k: 'big-lantern', fixed: 'big', cap: 'big-lantern' });
  return items;
}

/**
 * Tap boxes for the lane's houses: the drawn rectangle, widened to 64 px where it is smaller, and then
 * trimmed so it never reaches into a nearer house. Returns them far first, so the near house is on top.
 */
export function houseBoxes(houses) {
  const MIN = 64;
  const far = houses.slice().sort((p, q) => (q.t ?? 0) - (p.t ?? 0));
  return far.map((h, i) => {
    let x0 = Math.min(h.x, h.x + h.w / 2 - MIN / 2);
    let x1 = Math.max(h.x + h.w, h.x + h.w / 2 + MIN / 2);
    let y0 = Math.min(h.y, h.y + h.h / 2 - MIN / 2);
    let y1 = Math.max(h.y + h.h, h.y + h.h / 2 + MIN / 2);
    for (const n of far.slice(i + 1)) {
      if (x0 >= n.x + n.w || x1 <= n.x || y0 >= n.y + n.h || y1 <= n.y) continue;
      const cx = h.x + h.w / 2;
      // cut on the side of the nearer house, keeping the centre of this one
      if (n.x + n.w / 2 > cx) x1 = Math.max(Math.min(x1, n.x), cx + 8); else x0 = Math.min(Math.max(x0, n.x + n.w), cx - 8);
    }
    return { name: h.name, t: h.t, x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  });
}

export function waitingNeighbours(save) {
  const out = [];
  for (let ch = 1; ch <= 4; ch++) {
    const pick = save.choices[ch];
    if (!pick) continue;
    const other = CHOICE_PAIRS[ch].find((n) => n !== pick);
    if (!(save.served[ch] || []).includes(other)) out.push({ ch, who: other });
  }
  return out;
}

export async function open(app, host, params = {}) {
  installDefs();
  const L = app.layout();
  const { W, H } = L;
  const land = W >= H;
  const side = !!L.side;
  const save = app.save;
  const plain = !!params.plain;
  const lit = litNames(save);
  const scene = await mountScene(host, 'window', W, H, { bakeOpts: { key: `w|${lit.join(',')}|${L.ins.bottom}|${L.ins.left}|${L.ins.right}|${save.story.ch}`, lit, ins: L.ins, ch: save.story.ch } });
  const a = scene.anchors;
  const win = a.win;
  const ui = document.createElement('div');
  ui.className = 'ui';
  host.append(ui);
  app.chrome(ui, L);
  const ribbon = createRibbon(L.ribbon, () => app.speech.speak(app.lastLine, 'narrator'));
  ui.append(ribbon.el);
  app.ribbon = ribbon;
  app.bed.play('window');

  // Biscuit on his cushion in the window
  const bs = Math.min(win.h * 0.3, 110);
  const cat = new Actor({ kind: 'cat', id: 'biscuit', h: bs, pose: params.fresh && app.sitting.chapters >= 3 && !app.sitting.paused ? 'asleep' : 'idle', label: 'Biscuit the cat on his cushion' });
  scene.cast.add('biscuit', cat, a.cushion.x, a.cushion.y + bs * 0.1);

  // the display
  const layer = document.createElement('div');
  layer.className = 'layer win-layer';
  layer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  ui.append(layer);
  const sc = Math.max(0.7, Math.min(1.25, win.w / 680));
  const items = windowItems(save, side);
  const speakItem = (it) => {
    const text = CAPTIONS[it.cap] || '';
    app.say(text, 'narrator');
  };
  const wobble = (el) => el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 300 });
  // everything in the picture that can be tapped is collected, then given a box that is whole, big enough and clear of the controls
  const spots = [];
  const MIN = minTap(L);
  const addItem = (it, x, y, w, h, html, prio = 60, hit = null) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'win-item';
    b.dataset.test = `item-${it.k}`;
    b.setAttribute('aria-label', CAPTIONS[it.cap] || it.k);
    const box = hit || { x, y, w: Math.max(w, MIN + 4), h: Math.max(h, MIN + 4) };
    Object.assign(b.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
    b.innerHTML = `<span class="wi-art" style="width:${w}px;height:${h}px">${html}</span>`;
    bindPress(b, () => { wobble(b); app.score.accept(); speakItem(it); app.bump(); });
    layer.append(b);
    spots.push({ id: `${b.dataset.test}#${spots.length}`, el: b, rect: box, prio });
    return b;
  };
  const shelfGap = (a.shelves[1] - a.shelves[0]) || 120;
  const pitch = side ? win.w * 0.165 : win.w * 0.2;
  const iw = side ? Math.min(pitch * 0.92, 168) : Math.min(win.w * 0.18, 168);
  const ih = Math.min(iw * 0.78, shelfGap - 14);
  items.forEach((it) => {
    if (it.shelf != null) {
      const sy = a.shelves[it.shelf];
      const b = addItem(it, win.x + win.w * it.fx + 4, sy - ih + 2, iw, ih, itemSvg(it.k).replace(/width="\d+" height="\d+"/, `width="${iw}" height="${ih}" preserveAspectRatio="xMidYMax meet"`), 60);
      b.classList.add('on-shelf');
      return;
    }
    const art = (w, h) => itemSvg(it.k).replace(/width="\d+" height="\d+"/, `width="${w}" height="${h}"`);
    switch (it.fixed) {
      case 'drawing': addItem(it, win.x + win.w * 0.025, win.y + win.h * 0.4, 62 * sc, 66 * sc, art(62 * sc, 66 * sc)); break;
      case 'snowflakes': addItem(it, win.x + win.w * 0.8, win.y + win.h * 0.05, 74 * sc, 66 * sc, art(74 * sc, 66 * sc)); break;
      case 'lantern': addItem(it, win.x + win.w * 0.9, win.y + 4, 46 * sc, 70 * sc, art(46 * sc, 70 * sc)); break;
      case 'wreath': if (side) addItem(it, win.x + win.w * 0.62, win.y - 34, 62 * sc, 62 * sc, art(62 * sc, 62 * sc)); else addItem(it, win.x + win.w + (land ? 20 : -8) - (land ? 0 : 64 * sc), win.y - (land ? 0 : 56 * sc) + (land ? 20 : 0), 62 * sc, 62 * sc, art(62 * sc, 62 * sc)); break;
      // the candle stands on the middle shelf, clear of the buttons under the window
      case 'candle': addItem(it, win.x + win.w * 0.72, a.shelves[1] - 60 * sc + 2, 40 * sc, 60 * sc, art(40 * sc, 60 * sc)); break;
      case 'sled': if (side) addItem(it, win.x + win.w * 0.5, H - L.ins.bottom - 10 - 72 * sc, 112 * sc, 72 * sc, art(112 * sc, 72 * sc)); else addItem(it, land ? win.x + win.w + 24 : win.x + win.w - 130 * sc, win.y + win.h - (land ? 52 : -4), 112 * sc, 72 * sc, art(112 * sc, 72 * sc)); break;
      case 'big': addItem(it, a.lamp.x - 22 * sc, a.lamp.y - 12 * sc, 48 * sc, 70 * sc, art(48 * sc, 70 * sc)); break;
      case 'bunting': {
        const n = Math.max(8, Math.round(win.w / 54));
        let s = '';
        for (let i = 0; i < n; i++) {
          const x = (i / n) * win.w + 4;
          const sag = Math.sin((i / (n - 1)) * Math.PI) * 14;
          const col = ['#FF86B3', '#7BE0BC', '#FFC46B', '#5E8FE0'][i % 4];
          s += `<path d="M${x} ${6 + sag} L${x + 40} ${6 + sag} L${x + 20} ${40 + sag} Z" fill="${col}" stroke="#fff" stroke-opacity=".4" stroke-width="1.5"/>`;
        }
        // its tap box reaches above the flags, where nothing else stands
        addItem(it, win.x, win.y - 52, win.w, 62, `<svg viewBox="0 0 ${win.w} 62" width="${win.w}" height="62" aria-hidden="true"><path d="M0 8 Q${win.w / 2} 30 ${win.w} 8" stroke="#E8F3FF" stroke-width="2" fill="none" opacity=".0"/>${s}</svg>`, 55, { x: win.x, y: win.y - 52 - 16, w: win.w, h: 78 });
        break;
      }
      default: break;
    }
  });
  // the shelves are laid with doily plates from the start, waiting for what she makes (no counters, no outlines of things to win)
  const doilies = side ? [0, 1, 2, 3, 4, 5].map((k) => [0, 0.02 + k * 0.165]) : [[0, 0.03], [0, 0.23], [0, 0.43], [1, 0.03], [1, 0.23], [1, 0.43]];
  doilies.forEach(([sh, fx]) => {
    if (items.some((it) => it.shelf === sh && Math.abs(it.fx - fx) < 0.01)) return;
    const d = document.createElement('div');
    d.className = 'win-item on-shelf win-doily';
    d.setAttribute('aria-hidden', 'true');
    Object.assign(d.style, { left: `${win.x + win.w * fx + 4}px`, top: `${a.shelves[sh] - ih + 2}px`, width: `${iw}px`, height: `${ih}px`, pointerEvents: 'none' });
    d.innerHTML = `<span class="wi-art" style="width:${iw}px;height:${ih}px"></span>`;
    layer.prepend(d);
  });
  // kept cakes get their own little drawing
  layer.querySelectorAll('[data-test="item-cake"]').forEach((b, i) => { const cake = items.filter((x) => x.k === 'cake')[i]?.cake; if (cake) b.setAttribute('aria-label', 'A cake you decorated'); });

  // the lit lane: tap a house. Boxes follow the drawn houses, far ones first so the near one wins where they overlap.
  // On a phone on its side the houses are small and the ribbon stands over them: they stay in the picture.
  const boxes = side ? [] : houseBoxes(a.houses || []);
  boxes.forEach((h) => {
    const who = h.name;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'win-house';
    b.dataset.test = `house-${who}`;
    b.setAttribute('aria-label', `${CAST[who].name}'s house${lit.includes(who) ? ', lit' : ''}`);
    Object.assign(b.style, { left: `${h.x}px`, top: `${h.y}px`, width: `${h.w}px`, height: `${h.h}px` });
    bindPress(b, () => {
      app.score.accept();
      const ch = Object.keys(save.served).find((c) => (save.served[c] || []).includes(who));
      if (ch && lit.includes(who)) {
        const S = STORY[ch];
        const lines = (save.choices[ch] === who ? S.got[who] : S.mend[who]) || [];
        const mine = lines.find((l) => l[0] === who);
        app.say(mine ? mine[1] : CAST[who].name, who);
      } else app.say(`${CAST[who].name}'s window is dark.`, 'narrator', { silent: false });
      app.bump();
    });
    layer.append(b);
    spots.push({ id: `${b.dataset.test}#${spots.length}`, el: b, rect: { x: h.x, y: h.y, w: h.w, h: h.h }, prio: 40 + (1 - (h.t ?? 0)) * 10 });
  });
  if (a.tristan && !side) {
    const t = a.tristan;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'win-house';
    b.dataset.test = 'house-tristan';
    b.setAttribute('aria-label', `Tristan's house${lit.includes('tristan') ? ', lit' : ', dark'}`);
    const tb = { x: t.x - 40, y: t.y - 20, w: 80, h: 80 };
    Object.assign(b.style, { left: `${tb.x}px`, top: `${tb.y}px`, width: `${tb.w}px`, height: `${tb.h}px` });
    bindPress(b, () => { app.score.accept(); app.say(lit.includes('tristan') ? 'Tristan is home, and the last window glows.' : "Tristan's window is dark.", lit.includes('tristan') ? 'tristan' : 'narrator'); app.bump(); });
    layer.append(b);
    spots.push({ id: `house-tristan#${spots.length}`, el: b, rect: tb, prio: 45 });
  }

  // Audrey stands beside her window in the snow, glad of what she made
  const au = a.audrey;
  const audrey = new Actor({ kind: 'person', id: 'audrey', h: au.h, pose: 'glad', label: 'Audrey' });
  scene.cast.add('audrey', audrey, au.x, au.y);
  // waiting neighbours: each has a slot of its own with the loaf they wait for in their hands
  const waiting = waitingNeighbours(save);
  // the oldest wait first: three stand at the window (four on a phone and on a phone on its side, where they stand in a row)
  const shown = waiting.slice(0, W < 600 || side ? 4 : 3);
  const slots = waitingSlots(W, H, L.ins, land, shown.length);
  shown.map((w, k) => [w, k]).sort((p, q) => Number(slots[q[1]].back) - Number(slots[p[1]].back)).forEach(([w, k]) => {
    const sl = slots[k];
    const act = new Actor({ kind: 'person', id: w.who, h: sl.h, pose: 'waiting', label: `${CAST[w.who].name} is waiting` });
    scene.cast.add(`wait-${w.who}`, act, sl.x, sl.y);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'win-wait';
    b.dataset.test = `wait-${w.who}`;
    b.setAttribute('aria-label', `${CAST[w.who].name} is waiting for a loaf. Tap to bake one more.`);
    const hh = sl.h * 1.18;
    const wb = { x: sl.x - sl.bw / 2, y: sl.y - hh, w: sl.bw, h: hh };
    Object.assign(b.style, { left: `${wb.x}px`, top: `${wb.y}px`, width: `${wb.w}px`, height: `${wb.h}px`, zIndex: String(10 + k) });
    b.innerHTML = `<span class="loaf-out">${itemSvg('loaf').replace(/width="\d+" height="\d+"/, 'width="54" height="38"')}</span>`;
    bindPress(b, () => playMend(w));
    layer.append(b);
    spots.push({ id: `${b.dataset.test}#${spots.length}`, el: b, rect: wb, prio: 100 });
  });
  let seq = null;
  function sequence(lines, then) {
    seq?.stop();
    if (bar) bar.style.visibility = 'hidden';
    seq = runSequence(app, host, ui, L, lines, () => { seq = null; then(); });
  }
  function playMend(w) {
    app.score.purr();
    const act = scene.cast.get(`wait-${w.who}`);
    act?.setPose('glad');
    app.save.served[w.ch] = [...new Set([...(app.save.served[w.ch] || []), w.who])];
    app.touch();
    sequence(STORY[w.ch].mend[w.who], () => app.go(params.plain ? 'window' : 'rest', { ...params, fresh: false }, { fade: false, from: app.cameFrom }));
  }

  // buttons
  const bw = 220;
  let bar = null;
  let handle = null;
  const ch = save.story.ch;
  const final = ch >= 5 && (save.story.at === 'done' || chapterDone(save, 5));
  const barRects = restBarRects(L, 3);
  // the carry button: Tristan's window is still dark and the story has reached its end
  const carryOn = !plain && save.story.ending === 'table' && !lit.includes('tristan') && (save.story.at === 'done' || save.story.at === 'rest' && ch >= 5);
  // the carry button sits in the empty half of the top shelf, clear of the lane and its houses (on a phone on its side, in the right rail)
  const carryRect = side ? { x: barRects.items[0].x, y: L.voice.y + L.voice.h + 8, w: 126, h: 92 } : { x: win.x + win.w - Math.min(300, win.w * 0.36) - 12, y: a.shelves[0] - 100, w: Math.min(300, win.w * 0.36), h: 92 };
  const blockers = [L.home, L.back, L.sound, L.voice, L.ribbon, ...(!plain && params.ch ? [...barRects.items, barRects.handle] : []), ...(carryOn ? [carryRect] : [])];
  if (!plain && params.ch) {
    bar = document.createElement('div');
    bar.className = 'rest-bar';
    ui.append(bar);
    const mk = (cfg, i) => {
      const b = gumdrop({ ...cfg, shape: 'pill', size: 'main', at: barRects.items[i] });
      if (side) b.classList.add('gd-wrap');
      bar.append(b);
      return b;
    };
    mk({ role: 'pink', label: 'Stay and look', icon: 'window', test: 'stay', onPress: () => hideBar() }, 0);
    if (final) mk({ role: 'pink', label: 'Recipe book', icon: 'book', test: 'recipe', onPress: () => { app.bed.play('book'); app.go('book', {}, { from: { view: 'rest', params: { ch } } }); } }, 1);
    else {
      const nx = CHAPTERS[ch + 1];
      mk({ role: 'pink', label: 'Next chapter', icon: 'next', test: 'nextchapter', sub: nx ? nx.name : '', onPress: () => nextChapter(app) }, 1);
    }
    mk({ role: 'pink', label: 'Decorate', icon: 'brush', test: 'decorate', onPress: () => { app.bed.play('studio'); app.go('studio', {}, { from: { view: 'rest', params: { ch } } }); } }, 2);
    function hideBar() {
      app.score.press();
      bar.animate([{ transform: 'translate(0,0)' }, { transform: side ? 'translateX(200px)' : 'translateY(140px)' }], { duration: 400, fill: 'forwards', easing: 'ease-in' });
      bar.style.pointerEvents = 'none';
      bar.dataset.hidden = '1';
      if (!handle) {
        handle = gumdrop({ role: 'berry', shape: 'round', label: 'More', icon: 'plus', test: 'handle', at: barRects.handle, onPress: () => showBar() });
        ui.append(handle);
      }
      handle.style.display = '';
    }
    function showBar() {
      app.score.press();
      bar.getAnimations().forEach((an) => an.cancel());
      bar.style.pointerEvents = '';
      bar.dataset.hidden = '';
      handle.style.display = 'none';
    }
  }
  if (carryOn) {
    const carry = gumdrop({ role: 'gold', shape: 'pill', size: 'main', label: STORY[5].carryLabel, icon: '', test: 'carry', at: carryRect, onPress: () => {
      carry.remove();
      const lines = [...STORY[5].go, ...STORY[5].goLate, ...STORY[5].end];
      app.save.served[5] = ['tristan'];
      setStory(app, { ending: 'whole' });
      sequence(lines, () => app.go(params.plain ? 'window' : 'rest', { ...params, fresh: false }, { fade: false, from: app.cameFrom }));
    } });
    carry.classList.add('gd-wrap');
    ui.append(carry);
  }
  // give every tappable thing in the picture its box
  {
    const bounds = { x: L.ins.left, y: L.ins.top, w: W - L.ins.left - L.ins.right, h: H - L.ins.top - L.ins.bottom };
    const placed = placeHotspots(spots.map((p) => ({ id: p.id, rect: p.rect, prio: p.prio, grow: p.grow ?? 8 })), blockers, bounds, MIN);
    spots.forEach((p) => {
      const r = placed[p.id];
      if (!r.inert) Object.assign(p.el.style, { left: `${r.rect.x}px`, top: `${r.rect.y}px`, width: `${r.rect.w}px`, height: `${r.rect.h}px` });
      else { p.el.style.pointerEvents = 'none'; p.el.tabIndex = -1; p.el.setAttribute('aria-hidden', 'true'); p.el.dataset.inert = '1'; }
    });
  }
  // opening lines (a turn of the iPad reopens this screen: the chapter is counted once, and the line only shows)
  if (params.fresh && params.ch && params.relayout) {
    const S = STORY[params.ch];
    app.say(params.ch === 5 ? (save.story.ending === 'whole' ? S.restB : S.restA) : S.rest, 'narrator', { silent: true });
    if (app.sitting.paused) cat.setPose('asleep');
  } else if (params.fresh && params.ch) {
    const S = STORY[params.ch];
    const line = params.ch === 5 ? (save.story.ending === 'whole' ? S.restB : S.restA) : S[`rest`];
    app.say(line, 'narrator');
    if (params.ch === 5 && save.story.ending === 'whole') setTimeout(() => { if (app.alive && app.screenEl === host) app.say(STORY[5].end[0][1], STORY[5].end[0][0]); }, 4200);
    app.score.window();
    app.chapterDone();
    const first = !app.sitting.said.has(`page${params.ch}`);
    app.sitting.said.add(`page${params.ch}`);
    if (first) setTimeout(() => { if (app.alive && app.screenEl === host) app.say(SYS.newPage[1], 'narrator'); }, 4200);
    if (app.sitting.chapters >= 3 && !app.sitting.paused) {
      app.sitting.paused = true;
      setTimeout(() => { if (app.alive && app.screenEl === host) { cat.setPose('asleep'); app.say(SYS.pause[1], 'narrator'); } }, first ? 8800 : 4200);
      cat.setPose('asleep');
    }
  } else if (!params.ch) {
    const k = 'windowIntro';
    const first = !app.sitting.said.has(k);
    app.sitting.said.add(k);
    app.say(SYS.windowIntro[1], 'narrator', { silent: !first });
  } else app.say(CHAPTERS[params.ch] ? `${CHAPTERS[params.ch].name}` : '', 'narrator', { silent: true });
  return {
    view: plain ? 'window' : 'rest', L,
    destroy() { seq?.stop(); scene.destroy(); app.ribbon = null; },
    label: () => (plain ? 'window' : `rest${params.ch}`),
  };
}
export { open as openWindow };
