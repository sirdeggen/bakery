import assert from 'node:assert/strict';
import test from 'node:test';
import { parseSave, freshSave, loadSession, saveSession, serialise, createSaver } from '../src/games/bakery/save.js';
import { seedSave, solvedSolution } from '../src/games/bakery/seed.js';
import { initState, applyAction, planFor } from '../src/games/bakery/rules/index.js';

const memory = (init = {}) => { const m = { ...init }; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; }, dump: () => m }; };
const throwing = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };

test('junk, broken JSON and the gate payloads give a fresh save and never throw', () => {
  for (const raw of [null, undefined, '', 'nope', '{"v":99,"x":[1,', '[]', '17', 'true', {}, []]) {
    const s = parseSave(raw);
    assert.equal(s.v, 2);
    assert.equal(s.story.started, false);
  }
  const g = parseSave('{"v":2,"chapter":"zz","done":7,"progress":null}');
  assert.equal(g.story.started, false);
  assert.deepEqual(g.solved, {});
  assert.equal(g.prefs.voice, true);
});

test('a version 2 save round trips', () => {
  const s = seedSave('rest2');
  const back = parseSave(JSON.stringify(s));
  assert.deepEqual(back.story, s.story);
  assert.deepEqual(Object.keys(back.solved), Object.keys(s.solved));
  assert.deepEqual(back.served, s.served);
});

test('unknown keys are ignored and every field falls back on its own', () => {
  const s = parseSave({ v: 2, story: { started: true, ch: 9, at: 'zzz', puzzle: 'nope' }, solved: 5, served: { 1: ['mommy', 'zed'], 9: ['x'] }, choices: { 1: 'hugh', 2: 'mia' }, free: { cakes: 'x' }, prefs: { voice: false }, extra: 1 });
  assert.equal(s.story.started, true);
  assert.equal(s.story.ch, 1);
  assert.equal(s.story.at, 'opening');
  assert.equal(s.story.puzzle, null);
  assert.deepEqual(s.served, { 1: ['mommy'] });
  assert.deepEqual(s.choices, { 1: 'hugh' });
  assert.equal(s.prefs.voice, false);
  assert.equal(s.prefs.sound, true);
  assert.deepEqual(s.free.cakes, []);
});

test('a stored solution is replayed through the rules and a bad one is dropped', () => {
  const good = solvedSolution('1.2');
  const s = parseSave({ v: 2, solved: { '1.2': good, '1.3': [['fill', 0]], '9.9': [] } });
  assert.ok(s.solved['1.2']);
  assert.equal(s.solved['1.3'], undefined);
  assert.equal(s.solved['9.9'], undefined);
});

test('an unfinished puzzle is restored, and an invalid one is dropped', () => {
  let st = initState('1.2');
  const plan = planFor('1.2', st);
  st = applyAction('1.2', st, plan[0]).s;
  const ok = parseSave({ v: 2, run: { id: '1.2', state: st, acts: [plan[0]] } });
  assert.deepEqual(ok.run.state, st);
  const bad = parseSave({ v: 2, run: { id: '1.2', state: { x: [9, 9], b: 4 } } });
  assert.equal(bad.run, null);
});

test('caps: 24 cakes, 160 operations, 80 points', () => {
  const op = { t: 'pipe', c: 1, s: 0, a: 10, r: 20, w: 1, p: Array.from({ length: 200 }, (_, i) => [i % 360, 50]) };
  const cakes = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, base: 'round', sponge: 'cocoa', ops: Array.from({ length: 200 }, () => op) }));
  const s = parseSave({ v: 2, free: { cakes, draft: null, nextId: 31 } });
  assert.equal(s.free.cakes.length, 24);
  assert.equal(s.free.cakes[0].ops.length, 160);
  assert.equal(s.free.cakes[0].ops[0].p.length, 80);
  const bad = parseSave({ v: 2, free: { cakes: [{ id: 1, base: 'pizza', sponge: 'mud', ops: [{ t: 'nope' }, { t: 'dot', c: 99, s: 5, a: 999, r: -3 }] }] } });
  assert.equal(bad.free.cakes[0].base, 'round');
  assert.equal(bad.free.cakes[0].ops.length, 1);
  assert.equal(bad.free.cakes[0].ops[0].c, 0);
});

test('migration from version 1 and from the flat unversioned save keeps the old shop as loaves', () => {
  const v1 = parseSave({ v: 1, progress: { coins: 40, sold: { loaf: 4, muffin: 4, roll: 4 } } });
  assert.equal(v1.story.started, false);
  assert.equal(v1.legacy.loaves, 4);
  const flat = parseSave({ coins: 3, sold: { loaf: 1, muffin: 1, roll: 1 } });
  assert.equal(flat.legacy.loaves, 1);
  assert.equal(flat.story.started, false);
  assert.equal(parseSave(JSON.stringify({ v: 1, progress: { sold: { loaf: 99 } } })).legacy.loaves, 4);
});

test('storage that throws never breaks loading or saving', () => {
  assert.equal(loadSession(throwing).story.started, false);
  assert.equal(saveSession(freshSave(), throwing), false);
  const m = memory();
  assert.equal(saveSession(freshSave(), m), true);
  assert.equal(loadSession(m).v, 2);
});

test('a payload over 400000 characters drops the draft, then the oldest cakes', () => {
  const s = freshSave();
  const ops = Array.from({ length: 160 }, () => ({ t: 'pipe', c: 1, s: 0, a: 10, r: 20, w: 1, p: Array.from({ length: 80 }, (_, i) => [i, 50]) }));
  s.free.cakes = Array.from({ length: 24 }, (_, i) => ({ id: i + 1, base: 'round', sponge: 'cocoa', ops }));
  s.free.draft = { id: 0, base: 'round', sponge: 'cocoa', ops };
  const text = serialise(s);
  assert.ok(text.length <= 400000);
  assert.equal(JSON.parse(text).free.draft, null);
});

test('the throttled saver writes once per burst and flushes on demand', async () => {
  const m = memory();
  let cur = freshSave();
  const saver = createSaver(() => cur, { storage: m, delay: 20 });
  cur.story.started = true;
  saver.touch(); saver.touch(); saver.touch();
  assert.equal(saver.writes, 0);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(saver.writes, 1);
  cur.story.ch = 3;
  saver.touch();
  saver.flush();
  assert.equal(saver.writes, 2);
  assert.equal(saver.pending, false);
  assert.equal(JSON.parse(m.dump()['sparkle-bakery']).story.ch, 3);
});

test('the only sparkle-prefixed string literal in the game is the save key', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const walk = (d) => fs.readdirSync(d).flatMap((n) => { const q = path.join(d, n); return fs.statSync(q).isDirectory() ? walk(q) : q.endsWith('.js') ? [q] : []; });
  const found = new Set();
  walk(new URL('../src/games/bakery', import.meta.url).pathname).forEach((f) => { for (const m of fs.readFileSync(f, 'utf8').matchAll(/['"](sparkle-[a-z0-9:-]+)['"]/g)) found.add(m[1]); });
  assert.deepEqual([...found], ['sparkle-bakery']);
});
