import assert from 'node:assert/strict';
import test from 'node:test';
import { STORY, OPENING, SYS, P, TIPS, CAPTIONS, CHAPTERS } from '../src/games/bakery/data/story.js';
import { PUZZLES } from '../src/games/bakery/data/puzzles.js';
import { SPEAKERS } from '../src/voice/speakers.js';
import { CAST } from '../src/cast.js';
import { CHOICE_PAIRS } from '../src/games/bakery/save.js';

const words = (t) => t.trim().split(/\s+/).length;
const lines = [];
const collect = (o, where) => {
  if (Array.isArray(o) && o.length === 2 && typeof o[0] === 'string' && typeof o[1] === 'string') { lines.push({ who: o[0], text: o[1], where }); return; }
  if (Array.isArray(o)) o.forEach((x, i) => collect(x, `${where}[${i}]`));
  else if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => collect(v, `${where}.${k}`));
};
collect(OPENING, 'opening');
collect(STORY, 'story');
Object.entries(SYS).forEach(([k, v]) => lines.push({ who: v[0], text: v[1], where: `sys.${k}` }));

test('every spoken line is at most 12 words and has a known speaker', () => {
  assert.ok(lines.length > 60);
  lines.forEach((l) => {
    assert.ok(words(l.text) <= 12, `${l.where}: ${words(l.text)} words`);
    assert.ok(SPEAKERS.includes(l.who), `${l.where}: ${l.who} is not a speaker`);
  });
});

test('puzzle lines, tips and captions are short', () => {
  Object.entries(P).forEach(([id, p]) => Object.entries(p).forEach(([k, t]) => assert.ok(words(t) <= 12, `${id}.${k}`)));
  Object.entries(TIPS).forEach(([g, o]) => Object.entries(o).forEach(([k, t]) => assert.ok(words(t) <= 12, `${g}.${k}`)));
  Object.entries(CAPTIONS).forEach(([k, t]) => assert.ok(words(t) <= 12, `caption ${k}`));
});

test('every puzzle has a say, a hint and a done line', () => {
  PUZZLES.forEach((p) => { assert.ok(P[p.id]?.say && P[p.id].h1 && P[p.id].done, p.id); });
  assert.equal(Object.keys(P).length, PUZZLES.length);
});

test('chapters 1 to 4 each have an intro, a bake, a prompt, two options in the cast and the lines for each outcome', () => {
  for (let ch = 1; ch <= 4; ch += 1) {
    const S = STORY[ch];
    assert.ok(S.intro.length >= 3 && S.bake.length === 2 && S.prompt && S.rest, `chapter ${ch}`);
    const [a, b] = [S.opts.a.who, S.opts.b.who];
    assert.deepEqual([a, b], CHOICE_PAIRS[ch]);
    [a, b].forEach((w) => { assert.ok(CAST[w], w); assert.equal(S.got[w].length, 2); assert.equal(S.mend[w].length, 2); assert.ok(S.opts.a.gift && S.opts.b.gift); });
    assert.ok(CHAPTERS[ch].name);
  }
});

test('chapter 5 has both roads, the late line, both resting lines and the carry button', () => {
  const S = STORY[5];
  assert.ok(S.ready.length === 2 && S.tableFirst.length && S.go.length === 6 && S.goLate.length && S.restA && S.restB && S.end.length && S.carryLabel);
});

test('the virtue is never lectured: no line says "sharing" or "kind" as a moral', () => {
  lines.forEach((l) => assert.ok(!/\b(you should|it is important to|remember to be)\b/i.test(l.text), l.where));
});
