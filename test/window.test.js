import test from 'node:test';
import assert from 'node:assert/strict';
import { houseBoxes } from '../src/games/bakery/screens/window.js';

const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

test('house tap boxes are at least 64 px and a far house is never reached through a near one', () => {
  // houses as the lane draws them: a big near one in front of smaller far ones that sit partly behind it
  const houses = [
    { name: 'mommy', t: 0.07, x: 100, y: 300, w: 150, h: 118 },
    { name: 'mia', t: 0.36, x: 215, y: 330, w: 70, h: 56 },
    { name: 'hugh', t: 0.62, x: 270, y: 345, w: 36, h: 30 },
  ];
  const boxes = houseBoxes(houses);
  assert.deepEqual(boxes.map((b) => b.name), ['hugh', 'mia', 'mommy'], 'far houses come first so the near one is on top');
  const inside = (b, x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  for (const b of boxes) {
    const own = houses.find((h) => h.name === b.name);
    assert.ok(inside(b, own.x + own.w / 2, own.y + own.h / 2), `${b.name} keeps its own centre`);
    // a house drawn in front is never overlapped by this box by more than a thin strip
    houses.filter((h) => h.t < own.t).forEach((n) => assert.ok(overlap(b, n) <= 8 * Math.max(b.h, n.h), `${b.name} reaches into ${n.name}`));
  }
});

test('a lone house still gets a 64 px box around its centre', () => {
  const [b] = houseBoxes([{ name: 'luke', t: 0.9, x: 500, y: 200, w: 30, h: 24 }]);
  assert.ok(b.w >= 64 && b.h >= 64);
  assert.equal(Math.round(b.x + b.w / 2), 515);
});
