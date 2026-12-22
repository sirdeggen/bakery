import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { STORY, SYS, P, TIPS, CAPTIONS } from '../src/games/bakery/data/story.js';

const root = new URL('../src/games/bakery', import.meta.url).pathname;
const walk = (d) => fs.readdirSync(d).flatMap((n) => { const q = path.join(d, n); return fs.statSync(q).isDirectory() ? walk(q) : q.endsWith('.js') ? [q] : []; });
const code = walk(root).filter((f) => !f.endsWith('data/story.js')).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const uses = (k) => new RegExp(`(\\.${k}\\b|\\[['"]${k}['"]\\]|['"]${k}['"]|\\b${k}:)`).test(code);

// Lines that never occur in this build, and why (also in DESIGN 10).
const CUT = { 'jugs.spill': 'a pour only moves what fits, so nothing ever spills' };

test('every part of every chapter in the story data is used by a screen', () => {
  const keys = new Set(Object.values(STORY).flatMap((c) => Object.keys(c)));
  keys.forEach((k) => assert.ok(uses(k), `story key ${k} is never used`));
});

test('every system line is used', () => {
  Object.keys(SYS).forEach((k) => assert.ok(new RegExp(`SYS\\.${k}\\b`).test(code), `SYS.${k} is never used`));
});

test('every puzzle line kind is used', () => {
  ['say', 'h1', 'done', 'fact', 'second', 'tip', 'limit'].forEach((k) => assert.ok(uses(k), `P.${k}`));
});

test('every refusal tip is used somewhere, or recorded as cut', () => {
  Object.entries(TIPS).forEach(([g, o]) => Object.keys(o).forEach((k) => { if (!CUT[`${g}.${k}`]) assert.ok(uses(k), `tip ${g}.${k} is never used`); }));
});

test('every caption belongs to something in the window', () => {
  Object.keys(CAPTIONS).forEach((k) => assert.ok(code.includes(`'${k}'`) || code.includes(`cap: '${k}'`) || code.includes(`k: '${k}'`), `caption ${k}`));
});
