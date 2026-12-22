import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { PAL, ICING, SPONGE, KITS, hex, mix } from '../src/games/bakery/art/palette.js';

const root = new URL('..', import.meta.url).pathname;
const walk = (d) => fs.readdirSync(d).flatMap((n) => { const q = path.join(d, n); return fs.statSync(q).isDirectory() ? walk(q) : [q]; });

test('palette values are valid hexes', () => {
  const ok = (h) => /^#[0-9A-Fa-f]{6}$/.test(h);
  Object.values(PAL).forEach((r) => r.forEach((c) => assert.ok(ok(c), c)));
  ICING.forEach((c) => assert.ok(ok(c), c));
  Object.values(SPONGE).forEach((c) => assert.ok(ok(c), c));
  Object.values(KITS).forEach((k) => { k.sky.forEach((c) => assert.ok(ok(c))); [k.key, k.shadow, k.snow].forEach((c) => assert.ok(ok(c))); });
  assert.deepEqual(hex('#FF8000'), [255, 128, 0]);
  assert.equal(mix('#000000', '#FFFFFF', 0.5), '#808080');
});

test('the old wooden-toy look is gone from the files that make the game', () => {
  const files = [
    ...walk(path.join(root, 'src/games/bakery')).filter((f) => /\.(js|css)$/.test(f)),
    path.join(root, 'src/style.css'), path.join(root, 'src/main.js'), path.join(root, 'index.html'), path.join(root, 'public/favicon.svg'),
    path.join(root, 'public/manifest.webmanifest'), path.join(root, 'public/sw.js'), path.join(root, 'scripts/make-icons.mjs'),
  ];
  const old = ['#F5EFE4', '#E6D5B8', '#C9A77C', '#5E4632', 'Fredoka'];
  files.forEach((f) => { const t = fs.readFileSync(f, 'utf8'); old.forEach((o) => assert.ok(!t.toLowerCase().includes(o.toLowerCase()), `${path.relative(root, f)} still has ${o}`)); });
});

test('cream is only used for icing, in the whitelisted modules', () => {
  const allowed = new Set(['art/palette.js', 'art/candy.js', 'art/draw.js', 'art/rooms.js', 'game.css']);
  walk(path.join(root, 'src/games/bakery')).filter((f) => /\.(js|css)$/.test(f)).forEach((f) => {
    const rel = path.relative(path.join(root, 'src/games/bakery'), f);
    if (fs.readFileSync(f, 'utf8').toUpperCase().includes('#FFF3DC')) assert.ok(allowed.has(rel), `${rel} uses cream`);
  });
});

test('no emoji and no external addresses in the game', () => {
  walk(path.join(root, 'src/games/bakery')).filter((f) => /\.(js|css)$/.test(f)).forEach((f) => {
    const t = fs.readFileSync(f, 'utf8');
    assert.ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(t), `${path.relative(root, f)} has an emoji`);
    assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(t.replace(/\/\/.*$/gm, '')), `${path.relative(root, f)} has an external address`);
  });
});

/** A recording fake of the parts of the canvas context that candy() uses. */
function fakeContext() {
  const calls = [];
  const grad = () => ({ addColorStop: (...a) => calls.push(['stop', ...a]) });
  const ctx = new Proxy({}, {
    get(_, k) {
      if (k === 'calls') return calls;
      if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => grad();
      return (...a) => { calls.push([String(k), ...a]); };
    },
    set(_, k, v) { calls.push(['set', String(k), v]); return true; },
  });
  return ctx;
}

test('candy() draws a glossy solid without throwing', async () => {
  globalThis.Path2D = class { rect() {} addPath() {} arc() {} ellipse() {} moveTo() {} lineTo() {} closePath() {} bezierCurveTo() {} quadraticCurveTo() {} arcTo() {} roundRect() {} };
  const { candy, spec } = await import('../src/games/bakery/art/candy.js');
  const g = fakeContext();
  candy(g, new Path2D(), { light: '#fff', base: '#f88', dark: '#822', bx: 10, by: 10, br: 20 });
  spec(g, 5, 5, 3, 2, 0);
  const names = g.calls.map((c) => c[0]);
  assert.ok(names.includes('fill'));
  assert.ok(names.includes('clip'));
  assert.ok(names.filter((n) => n === 'save').length === names.filter((n) => n === 'restore').length, 'save and restore are balanced');
  delete globalThis.Path2D;
});

test('the same scene is drawn the same way every time', async () => {
  const { rng } = await import('../src/games/bakery/art/rng.js');
  const a = rng(5); const b = rng(5);
  for (let i = 0; i < 10; i += 1) assert.equal(a(), b());
});
