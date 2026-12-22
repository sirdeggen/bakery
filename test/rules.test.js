import assert from 'node:assert/strict';
import test from 'node:test';
import { initState, applyAction, isSolved, BY_ID } from '../src/games/bakery/rules/index.js';
import * as jugs from '../src/games/bakery/rules/jugs.js';
import * as steps from '../src/games/bakery/rules/steps.js';
import * as shelves from '../src/games/bakery/rules/shelves.js';
import * as rods from '../src/games/bakery/rules/rods.js';
import * as share from '../src/games/bakery/rules/share.js';
import * as tray from '../src/games/bakery/rules/tray.js';
import * as cutters from '../src/games/bakery/rules/cutters.js';
import * as coins from '../src/games/bakery/rules/coins.js';

const D = (id) => BY_ID[id].data;
const ap = (id, s, a) => applyAction(id, s, a);

test('jugs: flour is conserved, scoops respect their size, pouring moves min(source, free space)', () => {
  const d = D('1.4');
  let s = jugs.init(d, '1.4');
  s = ap('1.4', s, { t: 'fill', i: 0 }).s;
  s = ap('1.4', s, { t: 'pour', i: 0, j: 1 }).s;
  assert.deepEqual(s.x, [0, 3]);
  s = ap('1.4', s, { t: 'fill', i: 0 }).s;
  s = ap('1.4', s, { t: 'pour', i: 0, j: 1 }).s;
  assert.deepEqual(s.x, [1, 5], 'the five scoop only takes two more');
  assert.equal(ap('1.4', s, { t: 'fill', i: 1 }).ok, false, 'a full scoop cannot be filled again');
  const sealed = D('5.1');
  let t = jugs.init(sealed, '5.1');
  t = ap('5.1', t, { t: 'pour', i: 0, j: 1 }).s;
  assert.equal(t.x.reduce((a, b) => a + b, 0), 8, 'sacks keep every cup');
  assert.equal(ap('5.1', t, { t: 'fill', i: 0 }).ok, false, 'no barrel in 5.1');
});

test('jugs: puzzle 1.1 needs a levelling swipe and overshoot can be tipped out', () => {
  let s = jugs.init(D('1.1'), '1.1');
  s = ap('1.1', s, { t: 'fill', i: 0 }).s;
  const r = ap('1.1', s, { t: 'bowl', i: 0 });
  assert.equal(r.ok, false);
  assert.equal(r.tip, 'level');
  s = ap('1.1', s, { t: 'level', i: 0 }).s;
  s = ap('1.1', s, { t: 'bowl', i: 0 }).s;
  assert.equal(s.b, 1);
  let o = jugs.init(D('1.2'), '1.2');
  for (let i = 0; i < 3; i += 1) { o = ap('1.2', o, { t: 'fill', i: 1 }).s; o = ap('1.2', o, { t: 'bowl', i: 1 }).s; }
  assert.equal(o.b, 9);
  assert.equal(isSolved('1.2', o), false);
  o = ap('1.2', o, { t: 'tip' }).s;
  assert.equal(o.b, 0);
});

test('steps: only legal cards are accepted and the last card can be taken back', () => {
  const d = D('2.1');
  let s = steps.init();
  const bad = ap('2.1', s, { t: 'place', id: 'bake' });
  assert.equal(bad.ok, false);
  assert.ok(['oven', 'shape'].includes(bad.tip));
  assert.equal(ap('2.1', s, { t: 'place', id: 'flour' }).tip, 'yeast');
  for (const id of ['yeast', 'flour', 'knead']) s = ap('2.1', s, { t: 'place', id }).s;
  s = ap('2.1', s, { t: 'take' }).s;
  assert.deepEqual(s.order, ['yeast', 'flour']);
  assert.equal(steps.doughStage(['yeast']), 'foam');
});

test('shelves: dough state is defined at every temperature and boundaries are inclusive', () => {
  const d = D('2.2');
  const bread = d.bowls.find((b) => b.id === 'bread');
  const slow = d.bowls.find((b) => b.id === 'slow');
  const pastry = d.bowls.find((b) => b.id === 'pastry');
  assert.equal(shelves.bowlState(bread, 36), 'awake');
  assert.equal(shelves.bowlState(bread, 25), 'awake');
  assert.equal(shelves.bowlState(bread, 22), 'sluggish');
  assert.equal(shelves.bowlState(bread, 11), 'asleep');
  assert.equal(shelves.bowlState(bread, 52), 'stopped');
  assert.equal(shelves.bowlState(slow, 29), 'fast');
  assert.equal(shelves.bowlState(slow, 22), 'awake');
  assert.equal(shelves.bowlState(pastry, 11), 'firm');
  assert.equal(shelves.bowlState(pastry, 22), 'soft');
  assert.equal(shelves.bowlState(pastry, 36), 'melt');
  for (let T = -5; T <= 80; T += 1) d.bowls.forEach((b) => assert.ok(shelves.bowlState(b, T)));
  let s = shelves.init();
  s = ap('2.2', s, { t: 'put', bowl: 'bread', slot: 'stovetop' }).s;
  const moved = ap('2.2', s, { t: 'put', bowl: 'bread', slot: 'bystove' });
  assert.equal(moved.fx.mend, 'bread', 'moving a stopped dough away mends it');
});

test('rods: lane capacity, stage order and the bell are enforced', () => {
  const d = D('2.3');
  let s = rods.init(d);
  s = ap('2.3', s, { t: 'place', tray: 'loaf', k: 0, start: 0 }).s;
  s = ap('2.3', s, { t: 'place', tray: 'rolls', k: 0, start: 0 }).s;
  const third = ap('2.3', s, { t: 'place', tray: 'buns', k: 0, start: 0 });
  assert.ok(third.ok && third.fx.slid && third.fx.start >= 2, 'the warm shelf holds two trays, so the third slides to the first free beat');
  assert.equal(rods.whyNot(d, s, 'buns', 0, 0), 'shelfFull');

  const early = ap('2.3', s, { t: 'place', tray: 'loaf', k: 1, start: 1 });
  assert.ok(!early.ok || early.fx.start >= 3, 'the bake cannot start before the rise ends');
  const late = ap('2.3', rods.init(d), { t: 'place', tray: 'loaf', k: 1, start: 12 });
  assert.equal(late.ok, false);
  assert.equal(late.tip, 'late');
  assert.ok(rods.legalStarts(d, rods.init(d), 'loaf', 0).length > 0);
});

test('share: piece accounting, crease cuts, sideways cuts, rolls and the stroke limit', () => {
  const d = D('3.5');
  let s = share.init(d);
  assert.equal(s.pcs.reduce((n, p) => n + p.units, 0), 16);
  s = ap('3.5', s, { t: 'cut', item: 0, c: 0 }).s;
  assert.equal(s.pcs.length, 2);
  assert.ok(s.pcs.every((p) => p.units === 8));
  s = ap('3.5', s, { t: 'cut', item: 0, c: 2 }).s;
  assert.equal(s.pcs.length, 4);
  assert.ok(s.pcs.every((p) => p.units === 4));
  s = ap('3.5', s, { t: 'side' }).s;
  assert.equal(s.pcs.length, 8);
  assert.ok(s.pcs.every((p) => p.units === 2));
  assert.equal(s.pcs.reduce((n, p) => n + p.units, 0), 16);
  const over = ap('3.5', s, { t: 'cut', item: 0, c: 1 });
  assert.equal(over.ok, false);
  assert.equal(over.tip, 'limit');
  const r = D('3.3');
  let t = share.init(r);
  t = ap('3.3', t, { t: 'halve', id: '0:r' }).s;
  assert.deepEqual(t.pcs.filter((p) => p.item === 0).map((p) => p.units), [8, 8]);
  t = ap('3.3', t, { t: 'halve', id: '0:r1' }).s;
  assert.deepEqual(t.pcs.filter((p) => p.item === 0).map((p) => p.units).sort(), [4, 4, 8]);
  assert.equal(share.target(r), 24);
});

test('share: a cut leaves pieces already on a plate alone, and equal plates solve it', () => {
  const d = D('3.1');
  let s = share.init(d);
  s = ap('3.1', s, { t: 'cut', item: 0, c: 0 }).s;
  s = ap('3.1', s, { t: 'give', id: s.pcs[0].id, plate: 0 }).s;
  const before = s.pcs.length;
  s = ap('3.1', s, { t: 'cut', item: 0, c: 2 }).s;
  assert.equal(s.pcs.filter((p) => p.plate === 0).length, 1, 'the piece on the plate is not cut');
  assert.ok(s.pcs.length > before);
});

test('tray: groups by flood fill, area and cherries, segment toggling', () => {
  const d = D('4.4');
  let s = tray.init();
  assert.equal(tray.groups(d, s).length, 1);
  s = ap('4.4', s, { t: 'toggle', a: 0, b: 1 }).s;
  assert.deepEqual(s.cuts, ['0-1']);
  s = ap('4.4', s, { t: 'toggle', a: 1, b: 0 }).s;
  assert.deepEqual(s.cuts, [], 'toggling again lifts the groove');
  assert.equal(ap('4.4', s, { t: 'toggle', a: 0, b: 5 }).ok, false, 'only neighbours can be cut');
  const solved = [[0, 1, 4, 5], [2, 3, 6, 7], [8, 12, 13, 14], [9, 10, 11, 15]];
  assert.ok(tray.solved(d, { cuts: tray.fromGroups(d, solved).map(([a, b]) => tray.edgeKey(a, b)) }));
  const wrongCherries = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15]];
  assert.equal(tray.solved(d, { cuts: tray.fromGroups(d, wrongCherries).map(([a, b]) => tray.edgeKey(a, b)) }), false, 'equal areas are not enough with cherries');
});

test('cutters: orientations, overlap and sheet edges', () => {
  const d = D('4.2');
  assert.deepEqual(cutters.oriented('L3', 0, false), [[0, 0], [0, 1], [1, 1]]);
  assert.equal(cutters.oriented('I3', 1, false).length, 3);
  assert.deepEqual(cutters.sizeOf(cutters.oriented('I3', 1, false)), [1, 3]);
  let s = cutters.init(d);
  s = ap('4.2', s, { t: 'place', i: 0, x: 0, y: 0, rot: 0, flip: false }).s;
  assert.equal(ap('4.2', s, { t: 'place', i: 1, x: 0, y: 0, rot: 0, flip: false }).ok, false, 'no overlap');
  assert.equal(ap('4.2', s, { t: 'place', i: 1, x: 3, y: 2, rot: 0, flip: false }).ok, false, 'not off the sheet');
  assert.equal(cutters.orientTo('L3', [[1, 0], [0, 1], [1, 1]]).rot >= 0, true);
});

test('coins: totals, refusing too much and counting up', () => {
  const d = D('4.1');
  let s = coins.init();
  s = ap('4.1', s, { t: 'put', i: 0 }).s;
  assert.equal(coins.sumOf(d, s), 5);
  const over = ap('4.1', s, { t: 'put', i: 1 });
  assert.equal(over.ok, false);
  assert.equal(over.tip, 'over');
  s = ap('4.1', s, { t: 'put', i: 2 }).s;
  s = ap('4.1', s, { t: 'put', i: 3 }).s;
  assert.ok(isSolved('4.1', s));
  const c = D('4.3');
  assert.equal(coins.goal(c), 9);
  assert.equal(coins.encode(c, { placed: [1, 0, 2] }), '5+2+2');
});
