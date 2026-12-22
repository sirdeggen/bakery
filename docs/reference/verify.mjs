// Verifies every puzzle is solvable by search, replays every stored solution through the rules checkers, and checks
// every spoken line is at most 12 words. Run: node docs/reference/verify.mjs
// The build moves this logic into src/games/bakery/rules and test/ (see DESIGN.md section 9.4).
import { PUZZLES } from './puzzles-data.mjs';
import { OPENING, STORY, SYS, P, TIPS, CAPTIONS } from './story.mjs';
import * as S from './solvers.mjs';
import fs from 'node:fs';
const stored = JSON.parse(fs.readFileSync(new URL('./puzzles.json', import.meta.url), 'utf8'));
let bad = 0; const fail = (m) => { bad++; console.log('FAIL', m); };
for (const p of PUZZLES) {
  const d = p.data; const s = stored.find((x) => x.id === p.id); if (!s) { fail(`${p.id} has no stored solution`); continue; }
  const sol = s.solution;
  if (JSON.stringify(s.data) !== JSON.stringify(d)) fail(`${p.id} stored data differs from puzzles-data.mjs (regenerate puzzles.json)`);
  if (p.type === 'jugs') { if (!S.jugsReplay(d, sol)) fail(`${p.id} jugs solution does not replay`); if (!S.jugsSolve(d).ok) fail(`${p.id} unsolvable`); }
  if (p.type === 'steps') { const seen = new Set(); for (const id of sol) { const c = d.cards.find((k) => k.id === id); if (!c.needs.every((n) => seen.has(n))) fail(`${p.id} order breaks ${id}`); seen.add(id); } if (seen.size !== d.cards.length) fail(`${p.id} incomplete`); if ([...d.trayOrder].sort().join() !== d.cards.map((c) => c.id).sort().join()) fail(`${p.id} trayOrder is not the card set`); }
  if (p.type === 'shelves') { const used = new Set(); for (const b of d.bowls) { const sl = d.slots.find((x) => x.id === sol[b.id]); if (!sl || sl.temp < b.min || sl.temp > b.max || used.has(sl.id)) fail(`${p.id} bowl ${b.id}`); used.add(sl?.id); } }
  if (p.type === 'rods') { if (!S.rodsCheck(d, sol)) fail(`${p.id} stored schedule invalid`); if (!S.rodsSolve(d, 0).count) fail(`${p.id} no schedule`); }
  if (p.type === 'share') { if (!S.shareCheck(d, sol)) fail(`${p.id} stored share invalid`); if (!S.shareSolve({ items: d.items.map((k) => (k === 'loaf' ? 'pie' : k)), plates: d.plates.length, strokes: d.strokes ?? 99 }).ok) fail(`${p.id} share`); }
  if (p.type === 'tray') { if (!S.trayCheck(d, sol)) fail(`${p.id} stored tray invalid`); if (!S.traySolve({ W: d.W, H: d.H, kids: d.kids.length, cherries: d.cherries }, 1).ok) fail(`${p.id} tray`); }
  if (p.type === 'cutters') { if (!S.cuttersCheck(d, sol)) fail(`${p.id} stored cutters invalid`); if (!S.cuttersSolve(d, 1).ok) fail(`${p.id} cutters`); }
  if (p.type === 'coins') { if (!S.coinsCheck(d, sol)) fail(`${p.id} stored coins invalid`); }
}
const chk = (t, where) => { const n = t.trim().split(/\s+/).length; if (n > 12) fail(`${where}: ${n} words: ${t}`); };
OPENING.forEach(([, t], i) => chk(t, 'opening' + i)); Object.entries(SYS).forEach(([k, v]) => chk(v[1], 'sys.' + k));
const walk = (o, path) => { if (Array.isArray(o) && o.length === 2 && typeof o[1] === 'string' && typeof o[0] === 'string') { chk(o[1], path); return; } if (typeof o === 'string') { if (!/(label|giftName|name|place|product|carryLabel|gift|who)$/.test(path)) chk(o, path); return; } if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, path + '.' + k); };
Object.entries(CAPTIONS).forEach(([k, t]) => chk(t, 'caption.' + k)); walk(STORY, 'story'); walk(P, 'p'); walk(TIPS, 'tips');
console.log(bad ? `FAILED ${bad}` : `OK: ${PUZZLES.length} puzzles solvable, every stored solution passes its rules checker, lines within 12 words`);
process.exit(bad ? 1 : 0);
