import test from 'node:test';
import assert from 'node:assert/strict';
import { initState, applyAction, planFor, isSolved } from '../src/games/bakery/rules/index.js';
import { freshSave, parseSave, serialise } from '../src/games/bakery/save.js';
import { resume } from '../src/games/bakery/flow.js';
import { solvedSolution } from '../src/games/bakery/seed.js';

function solvedState(id) {
  let s = initState(id);
  for (let i = 0; i < 80 && !isSolved(id, s); i += 1) s = applyAction(id, s, planFor(id, s)[0]).s;
  assert.ok(isSolved(id, s));
  return s;
}
const fakeApp = (save) => { const calls = []; return { save, calls, go: (view, params) => calls.push([view, params]) }; };

test('a solved board that she has not left yet is kept in the save, marked done', () => {
  const save = freshSave();
  save.run = { id: '1.1', state: solvedState('1.1'), acts: [], done: true };
  const back = parseSave(serialise(save));
  assert.equal(back.run?.id, '1.1');
  assert.equal(back.run.done, true);
  assert.ok(isSolved('1.1', back.run.state));
});

test('Continue after solving but before Next opens the solved puzzle, not a fresh board', () => {
  const save = freshSave();
  save.story = { started: true, ch: 1, at: 'puzzle', puzzle: '1.1', ending: null };
  save.solved['1.1'] = solvedSolution('1.1');
  save.run = { id: '1.1', state: solvedState('1.1'), acts: [], done: true };
  const app = fakeApp(save);
  resume(app);
  assert.deepEqual(app.calls[0], ['puzzle', { id: '1.1' }]);
});

test('Continue skips a solved puzzle that has no kept board, and goes to the bake when the chapter is done', () => {
  const save = freshSave();
  save.story = { started: true, ch: 1, at: 'puzzle', puzzle: '1.1', ending: null };
  save.solved['1.1'] = solvedSolution('1.1');
  const a = fakeApp(save);
  resume(a);
  assert.equal(a.calls[0][1].id, '1.2');
  ['1.2', '1.3', '1.4'].forEach((id) => { save.solved[id] = solvedSolution(id); });
  const b = fakeApp(save);
  resume(b);
  assert.equal(b.calls[0][0], 'bake');
});
