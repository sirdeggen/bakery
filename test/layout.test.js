import assert from 'node:assert/strict';
import test from 'node:test';
import { computeLayout, IPAD_VIEWS, puzzleControls, overlaps } from '../src/games/bakery/layout.js';

const NONE = { top: 0, right: 0, bottom: 0, left: 0 };
// the owner's ten window shapes, plain and with the insets of a notched phone or tablet
const TEN = [[1024, 768], [768, 1024], [1180, 820], [1440, 900], [1920, 1080], [2560, 1080], [600, 1400], [390, 844], [844, 390], [667, 375]];
const TEN_VIEWS = TEN.flatMap(([W, H]) => [[W, H, NONE], [W, H, W > H && H < 480 ? (W >= 800 ? { top: 0, right: 44, bottom: 21, left: 44 } : { top: 0, right: 0, bottom: 21, left: 0 }) : W < 600 ? { top: 47, right: 0, bottom: 34, left: 0 } : { top: 24, right: 0, bottom: 20, left: 0 }]]);
const VIEWS = [...IPAD_VIEWS, [1366, 1024, { top: 24, right: 0, bottom: 20, left: 0 }], [744, 1133, { top: 24, right: 0, bottom: 20, left: 0 }], [390, 844, { top: 47, right: 0, bottom: 34, left: 0 }], ...TEN_VIEWS];

test('every control and the board lie inside the safe area, at a usable size, without overlapping', () => {
  for (const [W, H, ins] of VIEWS) {
    for (const dock of [false, true]) {
      const L = computeLayout(W, H, ins, { dock, bust: true });
      const name = `${W}x${H} dock=${dock}`;
      const inside = (r, label) => {
        assert.ok(r.x >= ins.left - 1 && r.y >= ins.top - 1 && r.x + r.w <= W - ins.right + 1 && r.y + r.h <= H - ins.bottom + 1, `${name}: ${label} inside the insets ${JSON.stringify(r)}`);
      };
      const ctl = puzzleControls(L);
      Object.entries(ctl).forEach(([k, r]) => {
        inside(r, k);
        if (k === 'strip') assert.ok(r.h >= 64, `${name}: strip`);
        else assert.ok(r.w >= (L.side ? 56 : 64) && r.h >= (L.side ? 56 : 64), `${name}: ${k} is at least ${L.side ? 56 : 64}`);
      });
      ['hint', 'next'].forEach((k) => assert.ok(ctl[k].h >= (L.side ? 56 : L.mode === 'phone' ? 64 : 84), `${name}: ${k} is a main action`));
      inside(L.board, 'board');
      inside(L.ribbon, 'ribbon');
      if (L.biscuit) inside(L.biscuit, 'biscuit');
      if (L.bust) { inside(L.bust, 'bust'); assert.ok(!overlaps(L.bust, L.ribbon) && !overlaps(L.bust, L.biscuit) && !overlaps(L.bust, L.board), `${name}: bust is clear`); Object.entries(ctl).forEach(([k, r]) => assert.ok(!overlaps(L.bust, r), `${name}: bust overlaps ${k}`)); }
      const names = Object.keys(ctl);
      for (let i = 0; i < names.length; i += 1) for (let j = i + 1; j < names.length; j += 1) {
        assert.ok(!overlaps(ctl[names[i]], ctl[names[j]]), `${name}: ${names[i]} overlaps ${names[j]}`);
      }
      names.forEach((n) => assert.ok(!overlaps(ctl[n], L.board), `${name}: ${n} overlaps the board`));
      names.forEach((n) => assert.ok(!overlaps(ctl[n], L.ribbon) || n === 'biscuit', `${name}: ${n} overlaps the ribbon`));
      assert.ok(!overlaps(L.ribbon, L.board), `${name}: the ribbon and the board overlap`);
      if (L.biscuit) { assert.ok(!overlaps(L.biscuit, L.ribbon), `${name}: biscuit over ribbon`); assert.ok(!overlaps(L.biscuit, L.board), `${name}: biscuit over board`); }
      if (dock) { assert.ok(L.dock.y >= L.board.y && L.dock.y + L.dock.h <= L.board.y + L.board.h + 1, `${name}: the dock is inside the board`); assert.ok(L.area.h > (L.side ? 150 : 200), `${name}: some board left over`); }
    }
  }
});

test('the board gets most of the screen', () => {
  const L = computeLayout(1024, 768, {});
  assert.ok(L.board.w * L.board.h > 1024 * 768 * 0.5);
});

test('a phone on its side has its own mode, and nothing else does', () => {
  assert.equal(computeLayout(844, 390, NONE).side, true);
  assert.equal(computeLayout(667, 375, NONE).side, true);
  for (const [w, h] of [[1024, 768], [768, 1024], [1180, 820], [1440, 900], [1920, 1080], [2560, 1080], [600, 1400], [390, 844]]) assert.ok(!computeLayout(w, h, NONE).side, `${w}x${h} is not a phone on its side`);
});
test('at 600 px wide the strip has a row of its own and the ribbon the whole width', () => {
  const L = computeLayout(600, 1400, NONE, { bust: true });
  assert.ok(L.strip.y >= L.back.y + L.back.h, 'the strip is under the top row');
  assert.ok(L.ribbon.w >= 500, 'the ribbon spans the window');
});
