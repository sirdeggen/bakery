import assert from 'node:assert/strict';
import test from 'node:test';
import { computeLayout, overlaps } from '../src/games/bakery/layout.js';
import { titleRects, noteRect, confirmRects, chapterCardRect, choiceRects, mendRects, restBarRects, studioRects, cakesRects, askRects, bookRects, placeHotspots } from '../src/games/bakery/geometry.js';
import { windowGeometry, waitingSlots, audreySlot } from '../src/games/bakery/art/rooms.js';

const NONE = { top: 0, right: 0, bottom: 0, left: 0 };
const TEN = [[1024, 768], [768, 1024], [1180, 820], [1440, 900], [1920, 1080], [2560, 1080], [600, 1400], [390, 844], [844, 390], [667, 375]];
const insFor = (w, h) => (w > h && h < 480 ? (w >= 800 ? { top: 0, right: 44, bottom: 21, left: 44 } : { top: 0, right: 0, bottom: 21, left: 0 }) : w < 600 ? { top: 47, right: 0, bottom: 34, left: 0 } : { top: 24, right: 0, bottom: 20, left: 0 });
const SHAPES = TEN.flatMap(([w, h]) => [[w, h, NONE], [w, h, insFor(w, h)]]);
const floor = (L) => (L.side ? 56 : 60);

const whole = (L, r, what) => {
  const { W, H, ins } = L;
  assert.ok(r.x >= ins.left - 1 && r.y >= ins.top - 1 && r.x + r.w <= W - ins.right + 1 && r.y + r.h <= H - ins.bottom + 1, `${W}x${H}: ${what} leaves the window ${JSON.stringify(r)}`);
};
const big = (L, r, what) => assert.ok(r.w >= floor(L) - 0.5 && r.h >= floor(L) - 0.5, `${L.W}x${L.H}: ${what} is smaller than ${floor(L)} px: ${r.w}x${r.h}`);
const apart = (L, list, what) => {
  for (let i = 0; i < list.length; i += 1) for (let j = i + 1; j < list.length; j += 1) assert.ok(!overlaps(list[i][1], list[j][1]), `${L.W}x${L.H} ${what}: ${list[i][0]} lies over ${list[j][0]}`);
};
const chrome = (L) => [['home', L.home], ['sound', L.sound], ['voice', L.voice]];

test('the title: every button is whole, big enough and clear of the others, at all ten shapes', () => {
  for (const [W, H, ins] of SHAPES) for (const has of [false, true]) {
    const L = computeLayout(W, H, ins);
    const r = titleRects(L, has);
    const names = ['main', 'decorate', 'window', 'book', 'grown', ...(has ? ['newgame'] : [])];
    const all = [...chrome(L), ...names.map((n) => [n, r[n]])];
    all.forEach(([n, q]) => { whole(L, q, `title ${n}`); big(L, q, `title ${n}`); });
    apart(L, all, `title (save ${has})`);
  }
});

test('the grown-ups note and the new-game question fit the window, and their answers are big and apart', () => {
  for (const [W, H, ins] of SHAPES) {
    const L = computeLayout(W, H, ins);
    const n = noteRect(L);
    whole(L, n.panel, 'note'); whole(L, n.close, 'note close'); big(L, n.close, 'note close');
    const c = confirmRects(L);
    whole(L, c.panel, 'confirm sheet');
    [['yes', c.yes], ['no', c.no]].forEach(([k, q]) => { whole(L, q, `confirm ${k}`); big(L, q, `confirm ${k}`); assert.ok(q.x >= c.panel.x && q.x + q.w <= c.panel.x + c.panel.w && q.y >= c.panel.y && q.y + q.h <= c.panel.y + c.panel.h, `${W}x${H}: ${k} stays on its sheet`); });
    assert.ok(!overlaps(c.yes, c.no), `${W}x${H}: the two answers do not touch`);
    // the Back button stays clear of the sheets on a phone on its side
    if (L.side) { assert.ok(!overlaps(L.back, n.panel) && !overlaps(L.back, c.panel), `${W}x${H}: Back is clear of the sheets`); }
  }
});

test('the choice, the mend and the chapter name stay in the window, clear of the buttons and the ribbon', () => {
  for (const [W, H, ins] of SHAPES) {
    const L = computeLayout(W, H, ins);
    for (const counterTop of [H * 0.55, H * 0.7]) for (const ch of [1, 2, 3, 4, 5]) {
      const c = choiceRects(L, ch, counterTop);
      const m = mendRects(L, ch, counterTop);
      const sets = [['a', c.a], ['b', c.b]];
      sets.forEach(([k, q]) => { whole(L, q, `choose ${k} (chapter ${ch})`); big(L, q, `choose ${k}`); assert.ok(!overlaps(q, L.ribbon), `${W}x${H}: choose ${k} is clear of the ribbon`); chrome(L).forEach(([n, z]) => assert.ok(!overlaps(q, z), `${W}x${H}: choose ${k} lies over ${n}`)); });
      assert.ok(!overlaps(c.a, c.b), `${W}x${H}: the two choices do not touch`);
      [['yes', m.yes], ['no', m.no]].forEach(([k, q]) => { whole(L, q, `mend ${k}`); big(L, q, `mend ${k}`); chrome(L).forEach(([n, z]) => assert.ok(!overlaps(q, z), `${W}x${H}: mend ${k} lies over ${n}`)); assert.ok(!overlaps(q, L.ribbon), `${W}x${H}: mend ${k} is clear of the ribbon`); });
      assert.ok(!overlaps(m.yes, m.no), `${W}x${H}: the mend answers do not touch`);
      const card = chapterCardRect(L, counterTop, 0.6);
      whole(L, card, 'chapter name');
      assert.ok(!overlaps(card, L.next) && !overlaps(card, L.ribbon), `${W}x${H}: the chapter name is clear of Next and the ribbon`);
    }
  }
});

test('the rest buttons are whole, big, apart and clear of the chrome', () => {
  for (const [W, H, ins] of SHAPES) {
    const L = computeLayout(W, H, ins);
    const b = restBarRects(L, 3);
    const all = [...chrome(L), ['back', L.back], ...b.items.map((q, i) => [`rest${i}`, q]), ['handle', b.handle]].filter(([n]) => n !== 'handle');
    all.forEach(([n, q]) => { whole(L, q, n); big(L, q, n); });
    apart(L, all, 'rest buttons');
    whole(L, b.handle, 'More handle'); big(L, b.handle, 'More handle');
  }
});

test('the studio, the case, its questions and the book are whole, big and apart', () => {
  for (const [W, H, ins] of SHAPES) {
    const L = computeLayout(W, H, ins);
    const s = studioRects(L);
    const list = [...chrome(L), ['back', L.back], ['undo', s.undo], ['clear', s.clear], ['keep', s.keep], ['cakes', s.cakes], ['newcake', s.newcake], ...s.tools.map((q, i) => [`tool${i}`, q]), ...s.swatches.map((q, i) => [`swatch${i}`, q])];
    list.forEach(([n, q]) => { whole(L, q, `studio ${n}`); big(L, q, `studio ${n}`); });
    apart(L, list, 'studio');
    whole(L, s.cake, 'studio cake'); whole(L, s.ribbon, 'studio ribbon');
    [['cake', s.cake], ...list].forEach(([n, q]) => { if (n !== 'cake') assert.ok(!overlaps(q, s.cake) || n === 'newcake', `${W}x${H}: ${n} lies over the cake`); });
    list.forEach(([n, q]) => assert.ok(!overlaps(q, s.ribbon), `${W}x${H}: ${n} lies over the studio ribbon`));
    assert.ok(!overlaps(s.cake, s.ribbon), `${W}x${H}: the cake lies over the studio ribbon`);
    if (s.pick) { whole(L, s.pick, 'studio sheet'); assert.ok(L.mode !== 'land' || s.pick.w <= 600, `${W}x${H}: the chooser sheet is not wider than 600 px`); assert.ok(!overlaps(s.pick, s.ribbon), `${W}x${H}: the chooser lies over the ribbon`); }
    const k = cakesRects(L, true);
    const kl = [...chrome(L), ['back', L.back], ['newcake', k.newcake], ['tidy', k.tidy]];
    kl.forEach(([n, q]) => { whole(L, q, `case ${n}`); big(L, q, `case ${n}`); });
    apart(L, kl, 'case');
    whole(L, k.case, 'case');
    assert.ok(!overlaps(k.case, L.ribbon), `${W}x${H}: the case lies over the ribbon`);
    [['newcake', k.newcake], ['tidy', k.tidy]].forEach(([n, q]) => assert.ok(!overlaps(q, k.case), `${W}x${H}: ${n} lies over the case`));
    for (const kind of ['replace', 'away']) {
      const a = askRects(L, k.case, kind);
      whole(L, a.panel, `${kind} sheet`);
      [a.yes, a.no].forEach((q) => { assert.ok(q.w >= floor(L) && q.h >= floor(L), `${W}x${H}: ${kind} answer is big enough`); assert.ok(q.x >= 0 && q.x + q.w <= a.panel.w && q.y + q.h <= a.panel.h, `${W}x${H}: ${kind} answer is on its sheet`); });
      assert.ok(!overlaps(a.yes, a.no), `${W}x${H}: ${kind} answers do not touch`);
    }
    const b = bookRects(L);
    const bl = [...chrome(L), ['back', L.back], ['prev', b.prev], ['next', b.next]];
    bl.forEach(([n, q]) => { whole(L, q, `book ${n}`); big(L, q, `book ${n}`); });
    whole(L, b.book, 'book');
    apart(L, bl, 'book');
    if (L.side) [['prev', b.prev], ['next', b.next]].forEach(([n, q]) => assert.ok(!overlaps(q, b.book), `${W}x${H}: ${n} lies over the book`));
  }
});

test('the window scene: neighbours who wait have a 60 px box of their own, and the display is whole', () => {
  for (const [W, H, ins] of SHAPES) {
    const land = W >= H;
    const L = computeLayout(W, H, ins);
    const win = windowGeometry(W, H, ins);
    assert.ok(win.x >= 0 && win.x + win.w <= W && win.y >= 0 && win.y + win.h <= H, `${W}x${H}: the display is whole`);
    assert.ok(win.h >= 100, `${W}x${H}: the display has room for its shelves (${Math.round(win.h)} px)`);
    for (const n of [1, 2, 3, 4]) {
      const slots = waitingSlots(W, H, ins, land, n);
      const boxes = slots.map((s, i) => [`wait${i}`, { x: s.x - s.bw / 2, y: s.y - s.h * 1.18, w: s.bw, h: s.h * 1.18 }]);
      boxes.forEach(([k, q]) => { whole(L, q, k); big(L, q, k); });
      apart(L, boxes, `waiting neighbours (${n})`);
      boxes.forEach(([k, q]) => [...chrome(L), ['back', L.back], ['ribbon', L.ribbon]].forEach(([c, z]) => assert.ok(!overlaps(q, z), `${W}x${H}: ${k} lies over ${c}`)));
    }
    const a = audreySlot(W, H, ins, land);
    assert.ok(a.x > 0 && a.x < W && a.y <= H, `${W}x${H}: Audrey stands in the window`);
  }
});

test('hotspots are cut away from whatever outranks them, and a thing with no room stays scenery', () => {
  const bounds = { x: 0, y: 0, w: 400, h: 300 };
  const out = placeHotspots([
    { id: 'near', rect: { x: 100, y: 100, w: 120, h: 100 }, prio: 50 },
    { id: 'far', rect: { x: 180, y: 100, w: 120, h: 100 }, prio: 40 },
    { id: 'tiny', rect: { x: 110, y: 110, w: 70, h: 70 }, prio: 10 },
    { id: 'off', rect: { x: 380, y: 280, w: 80, h: 80 }, prio: 30 },
  ], [{ x: 0, y: 0, w: 400, h: 20 }], bounds, 60);
  assert.equal(out.near.inert, false);
  assert.ok(!out.far.inert && out.far.rect.x >= 220, 'the far one keeps what the near one leaves');
  assert.ok(out.tiny.inert, 'a thing wholly under another has no room');
  assert.ok(!out.off.inert && out.off.rect.x + out.off.rect.w <= 400 && out.off.rect.y + out.off.rect.h <= 300, 'a thing at the edge is moved inside');
  const placed = Object.values(out).filter((o) => !o.inert).map((o) => o.rect);
  for (let i = 0; i < placed.length; i += 1) for (let j = i + 1; j < placed.length; j += 1) assert.ok(!overlaps(placed[i], placed[j]), 'placed boxes do not overlap');
});
