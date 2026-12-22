import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = new URL('..', import.meta.url).pathname;
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('every path the service worker must precache exists in public/', () => {
  const sw = read('public/sw.js');
  const block = /const REQUIRED = \[([\s\S]*?)\];/.exec(sw)[1];
  const paths = [...block.matchAll(/'(\/[^']*)'/g)].map((m) => m[1]).filter((p) => p !== '/' && p !== '/index.html');
  assert.ok(paths.length >= 3);
  paths.forEach((p) => assert.ok(fs.existsSync(path.join(root, 'public', p)), `${p} exists`));
  ['lobster-two-latin-700-normal.woff2', 'andika-latin-400-normal.woff2', 'andika-latin-700-normal.woff2'].forEach((f) => assert.ok(paths.includes(`/fonts/${f}`), f));
});

test('both fonts come with their licences, and the old font is gone', () => {
  ['OFL-Lobster-Two.txt', 'OFL-Andika.txt'].forEach((f) => assert.ok(fs.existsSync(path.join(root, 'public/fonts', f)), f));
  assert.ok(!fs.existsSync(path.join(root, 'public/fonts/fredoka-700.woff2')));
  const css = read('src/style.css');
  assert.equal((css.match(/@font-face/g) || []).length, 3);
});

test('the manifest, the page and the favicon agree with the design', () => {
  const m = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(m.name, "Audrey's Bakery");
  assert.equal(m.short_name, 'Bakery');
  assert.equal(m.background_color, '#0C1633');
  assert.equal(m.theme_color, '#14244F');
  assert.equal(m.description, 'Measure, bake and share in a snowed-in lane: a calm game for one child.');
  const html = read('index.html');
  assert.ok(html.includes('<meta name="theme-color" content="#14244F" />'));
  assert.ok(html.includes('background: #0C1633'));
  assert.ok(html.includes("<title>Audrey's Bakery</title>"));
  assert.ok(read('public/favicon.svg').includes('viewBox="0 -5 160 160"'));
  assert.ok(read('src/games/bakery/meta.js').includes('viewBox="0 0 160 150"'));
});

test('the icon files exist at their sizes and matter-js is gone', () => {
  ['public/icons/icon-192.png', 'public/icons/icon-512.png', 'public/icons/icon-maskable-512.png', 'public/apple-touch-icon.png'].forEach((f) => assert.ok(fs.statSync(path.join(root, f)).size > 5000, f));
  assert.ok(!('matter-js' in (JSON.parse(read('package.json')).dependencies || {})));
});
