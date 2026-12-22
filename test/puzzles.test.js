import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { PUZZLES } from '../src/games/bakery/data/puzzles.js';
import * as S from '../src/games/bakery/solvers/solvers.js';
import { initState, applyAction, isSolved, replaySolution, planFor, BY_ID } from '../src/games/bakery/rules/index.js';

const fixtures = JSON.parse(fs.readFileSync(new URL('./fixtures/puzzles.json', import.meta.url), 'utf8'));
const fx = (id) => fixtures.find((x) => x.id === id);

test('there are 21 puzzles in five chapters, at least four in each of the first four', () => {
  assert.equal(PUZZLES.length, 21);
  assert.deepEqual([...new Set(PUZZLES.map((p) => p.ch))], [1, 2, 3, 4, 5]);
  for (let ch = 1; ch <= 4; ch += 1) assert.ok(PUZZLES.filter((p) => p.ch === ch).length >= 4);
  assert.ok(PUZZLES.length >= 12);
});

test('every puzzle has stored data identical to the game data and a stored solution that replays through the rules', () => {
  for (const p of PUZZLES) {
    const f = fx(p.id);
    assert.ok(f, `${p.id} has a stored solution`);
    assert.deepEqual(f.data, p.data, `${p.id} data matches`);
    assert.ok(replaySolution(p.id, f.solution), `${p.id} stored solution replays and solves`);
  }
});

test('every puzzle is solvable by the reference solver', () => {
  for (const p of PUZZLES) {
    const d = p.data;
    if (p.type === 'jugs') assert.ok(S.jugsSolve(d).ok, p.id);
    if (p.type === 'steps') assert.ok(S.stepsSolutions(d).count > 0, p.id);
    if (p.type === 'shelves') assert.ok(S.shelvesSolutions(d).count > 0, p.id);
    if (p.type === 'rods') assert.ok(S.rodsSolve(d, 0).count > 0, p.id);
    if (p.type === 'share') assert.ok(S.shareSolve({ items: d.items.map((k) => (k === 'loaf' ? 'pie' : k)), plates: d.plates.length, strokes: d.strokes ?? 99 }).ok, p.id);
    if (p.type === 'tray') assert.ok(S.traySolve({ W: d.W, H: d.H, kids: d.kids.length, cherries: d.cherries }, 1).ok, p.id);
    if (p.type === 'cutters') assert.ok(S.cuttersSolve(d, 1).ok, p.id);
  }
});

test('computed statistics equal the recorded ones', () => {
  for (const p of PUZZLES) {
    const d = p.data;
    const st = fx(p.id).stats;
    if (p.type === 'jugs') {
      const r = S.jugsSolve(d);
      assert.equal(r.len, st.minMoves, `${p.id} shortest`);
      assert.equal(r.shortestCount, st.shortest, `${p.id} ways`);
      const dead = S.jugsDeadEnds(d);
      assert.equal(dead.dead, 0, `${p.id} has no dead end`);
      if (d.barrel === false) assert.equal(dead.reachable, st.dead.reachable);
    }
    if (p.type === 'steps') assert.equal(S.stepsSolutions(d).count, st.orders);
    if (p.type === 'shelves') assert.equal(S.shelvesSolutions(d).count, st.assignments);
    if (p.type === 'rods') assert.equal(S.rodsSolve(d, 0).count, st.schedules, p.id);
    if (p.type === 'share') {
      const r = S.shareSolve({ items: d.items.map((k) => (k === 'loaf' ? 'pie' : k)), plates: d.plates.length, strokes: d.strokes ?? 99 });
      assert.equal(r.minCuts, st.minCuts, `${p.id} fewest cuts`);
      assert.equal(r.count, st.cutPlans, `${p.id} cut plans`);
    }
    if (p.type === 'tray') assert.equal(S.traySolve({ W: d.W, H: d.H, kids: d.kids.length, cherries: d.cherries }, 1e6).count, st.partitions, p.id);
    if (p.type === 'cutters') assert.equal(S.cuttersSolve(d, 1e6).count, st.tilings, p.id);
    if (p.type === 'coins') {
      const pool = d.mode === 'exact' ? d.purse : d.till;
      const sum = d.mode === 'exact' ? d.price : d.paid - d.price;
      assert.deepEqual(S.coinSets(pool, sum).distinct.sort(), [...st.distinctSets].sort(), p.id);
    }
  }
});

test('the reference checkers accept every stored solution', () => {
  for (const p of PUZZLES) {
    const d = p.data;
    const sol = fx(p.id).solution;
    if (p.type === 'rods') assert.ok(S.rodsCheck(d, sol));
    if (p.type === 'share') assert.ok(S.shareCheck(d, sol));
    if (p.type === 'tray') assert.ok(S.trayCheck(d, sol));
    if (p.type === 'cutters') assert.ok(S.cuttersCheck(d, sol));
    if (p.type === 'coins') assert.ok(S.coinsCheck(d, sol));
  }
});

test('barrel puzzles have no dead end: from the start the plan always leads to the goal', () => {
  for (const id of ['1.1', '1.2', '1.3', '1.4', '5.1']) {
    let s = initState(id);
    for (let i = 0; i < 40 && !isSolved(id, s); i += 1) {
      const plan = planFor(id, s);
      assert.ok(plan && plan.length, `${id} has a plan`);
      const r = applyAction(id, s, plan[0]);
      assert.ok(r.ok, `${id} plan step applies`);
      s = r.s;
    }
    assert.ok(isSolved(id, s), `${id} solved by following its plan`);
  }
});

test('puzzle ids are unique and in the table', () => {
  assert.equal(new Set(PUZZLES.map((p) => p.id)).size, 21);
  PUZZLES.forEach((p) => assert.equal(BY_ID[p.id].id, p.id));
});
