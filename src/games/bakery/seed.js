// Seeded saves for art QA and tests: solve puzzles with the rules' own plans.
import { PUZZLE_LIST, initState, applyAction, planFor, isSolved, encodeSolution } from './rules/index.js';
import { freshSave, CHOICE_PAIRS } from './save.js';

export function solvedSolution(id) {
  let s = initState(id);
  for (let guard = 0; guard < 80 && !isSolved(id, s); guard++) {
    const plan = planFor(id, s);
    if (!plan || !plan.length) return null;
    const r = applyAction(id, s, plan[0]);
    if (!r.ok) return null;
    s = r.s;
  }
  return isSolved(id, s) ? encodeSolution(id, s) : null;
}

/** A save that stands at `where`: 'title', a puzzle id, 'restN' (resting scene of chapter N), 'window', 'book', 'studio'. */
export function seedSave(where) {
  const save = freshSave();
  const ids = PUZZLE_LIST.map((p) => p.id);
  const solveUpTo = (idx) => ids.slice(0, idx).forEach((id) => { save.solved[id] = solvedSolution(id); });
  const m = /^rest(\d)$/.exec(where);
  if (m) {
    const ch = +m[1];
    solveUpTo(ids.findIndex((id) => id.startsWith(`${ch + 1}.`)) < 0 ? ids.length : ids.findIndex((id) => id.startsWith(`${ch + 1}.`)));
    save.story = { started: true, ch, at: ch === 5 ? 'done' : 'rest', puzzle: null, ending: ch === 5 ? 'table' : null };
    for (let c = 1; c <= Math.min(ch, 4); c++) { save.choices[c] = CHOICE_PAIRS[c][0]; save.served[c] = [CHOICE_PAIRS[c][0]]; }
    if (ch === 5) save.choices[5] = 'table';
    return save;
  }
  const sc = /^(beat|bake|choice)(\d)$/.exec(where);
  if (sc) {
    const ch = +sc[2];
    const upTo = ids.findIndex((id) => id.startsWith(`${sc[1] === 'beat' ? ch : ch + 1}.`));
    solveUpTo(upTo < 0 ? ids.length : upTo);
    save.story = { started: true, ch, at: sc[1] === 'beat' ? 'intro' : sc[1], puzzle: null, ending: null };
    for (let c = 1; c < ch; c++) { save.choices[c] = CHOICE_PAIRS[c][0]; save.served[c] = [CHOICE_PAIRS[c][0]]; }
    return save;
  }
  if (where === 'window' || where === 'book' || where === 'studio' || where === 'cakes') {
    solveUpTo(ids.length);
    save.story = { started: true, ch: 5, at: 'done', puzzle: null, ending: 'whole' };
    for (let c = 1; c <= 4; c++) { save.choices[c] = CHOICE_PAIRS[c][0]; save.served[c] = [CHOICE_PAIRS[c][0]]; }
    save.served[2] = ['daddy', 'olivia'];
    save.choices[5] = 'lane';
    save.served[5] = ['tristan'];
    save.legacy.loaves = 2;
    return save;
  }
  const idx = ids.indexOf(where);
  if (idx >= 0) {
    solveUpTo(idx);
    const ch = PUZZLE_LIST[idx].ch;
    save.story = { started: true, ch, at: 'puzzle', puzzle: where, ending: null };
    for (let c = 1; c < ch; c++) { save.choices[c] = CHOICE_PAIRS[c][0]; save.served[c] = [CHOICE_PAIRS[c][0]]; }
  }
  return save;
}
