import assert from 'node:assert/strict';
import test from 'node:test';
import { PUZZLE_LIST, initState, applyAction, isSolved, planFor } from '../src/games/bakery/rules/index.js';
import { hintLine } from '../src/games/bakery/hint.js';
import { BY_ID } from '../src/games/bakery/rules/index.js';

function random(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }

/** Every action the rules could accept from a state, found by trying plan-shaped probes plus the plan itself. */
test('following the plan from any reachable state always solves the puzzle', () => {
  for (const p of PUZZLE_LIST) {
    const rnd = random(p.id.charCodeAt(0) * 31 + p.id.charCodeAt(2));
    for (let trial = 0; trial < 6; trial += 1) {
      let s = initState(p.id);
      // wander: take some plan steps and some wrong-ish steps (a different legal first plan item) then recover
      for (let k = 0; k < trial; k += 1) {
        const plan = planFor(p.id, s);
        if (!plan || !plan.length) break;
        const pick = plan[Math.floor(rnd() * plan.length)];
        const r = applyAction(p.id, s, pick);
        if (r.ok) s = r.s;
      }
      let guard = 0;
      while (!isSolved(p.id, s) && guard++ < 80) {
        const plan = planFor(p.id, s);
        assert.ok(plan && plan.length, `${p.id} has a plan from a wandered state`);
        const r = applyAction(p.id, s, plan[0]);
        assert.ok(r.ok, `${p.id} plan step applies`);
        s = r.s;
      }
      assert.ok(isSolved(p.id, s), `${p.id} solved after ${guard} steps`);
    }
  }
});

test('a plan from a half-way state is never longer than the plan from the start plus the wasted steps', () => {
  for (const p of PUZZLE_LIST) {
    const start = planFor(p.id, initState(p.id));
    assert.ok(start && start.length > 0);
    let s = initState(p.id);
    const r = applyAction(p.id, s, start[0]);
    s = r.s;
    const rest = planFor(p.id, s);
    assert.ok(rest.length <= start.length, `${p.id} plan shrinks after a good step`);
  }
});

test('hint lines are short, plain and mention the right thing', () => {
  for (const p of PUZZLE_LIST) {
    const s = initState(p.id);
    const plan = planFor(p.id, s);
    const line = hintLine(p.type, plan[0], p.data, s, { mia: 'Mia' });
    assert.ok(line && line.split(/\s+/).length <= 12, `${p.id}: "${line}"`);
  }
  assert.equal(hintLine('jugs', { t: 'fill', i: 0 }, BY_ID['1.1'].data, {}), 'Fill the one-cup scoop.');
  assert.equal(hintLine('coins', { t: 'put', i: 2 }, BY_ID['4.1'].data, {}), 'Try the 2-coin.');
});

test('when nothing can be completed the hint says to undo', () => {
  assert.equal(hintLine('rods', { t: 'take' }, BY_ID['2.3'].data, {}), 'Try undoing one step.');
});

test('hint words read as whole sentences for shelves, rods and scoops', () => {
  const shelves = BY_ID['2.2'].data;
  assert.equal(hintLine('shelves', { t: 'put', bowl: 'slow', slot: 'table' }, shelves, {}), 'Try the slow-rise dough on the table.');
  assert.equal(hintLine('shelves', { t: 'put', bowl: 'buns', slot: 'middle' }, shelves, {}), 'Try the bun dough on the middle shelf.');
  const rods = BY_ID['2.3'].data;
  assert.equal(hintLine('rods', { t: 'place', tray: 'loaf', k: 0, start: 0 }, rods, {}), 'Start the loaf rising at beat 0.');
  const jugs = BY_ID['1.3'].data;
  assert.equal(hintLine('jugs', { t: 'pour', i: 1, j: 0 }, jugs, {}), 'Pour the three-cup scoop into the two-cup one.');
});
