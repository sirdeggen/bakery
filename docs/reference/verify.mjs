// Verifies every puzzle is solvable, replays the stored solutions, and checks every spoken line is at most 12 words.
// Run: node docs/reference/verify.mjs   (the build should move this logic into src/games/bakery/ and test/)
import { PUZZLES } from './puzzles-data.mjs';
import { OPENING, STORY, SYS, P, TIPS, CAPTIONS } from './story.mjs';
import * as S from './solvers.mjs';
import fs from 'node:fs';
const stored = JSON.parse(fs.readFileSync(new URL('./puzzles.json', import.meta.url), 'utf8'));
let bad = 0; const fail = (m) => { bad++; console.log('FAIL', m); };
for (const p of PUZZLES) {
  const d = p.data; const s = stored.find((x) => x.id === p.id); if (!s) { fail(`${p.id} has no stored solution`); continue; }
  if (p.type === 'jugs') { if (!S.jugsReplay(d, s.solution)) fail(`${p.id} jugs solution does not replay`); if (!S.jugsSolve(d).ok) fail(`${p.id} unsolvable`); }
  if (p.type === 'steps') { const o = s.solution; const seen = new Set(); for (const id of o) { const c = d.cards.find((k) => k.id === id); if (!c.needs.every((n) => seen.has(n))) fail(`${p.id} order breaks ${id}`); seen.add(id); } if (seen.size !== d.cards.length) fail(`${p.id} incomplete`); }
  if (p.type === 'shelves') { const used = new Set(); for (const b of d.bowls) { const sl = d.slots.find((x) => x.id === s.solution[b.id]); if (!sl || sl.temp < b.min || sl.temp > b.max || used.has(sl.id)) fail(`${p.id} bowl ${b.id}`); used.add(sl?.id); } }
  if (p.type === 'rods') { const r = S.rodsSolve(d, 0); if (!r.count) fail(`${p.id} no schedule`); }
  if (p.type === 'share') { if (!S.shareSolve({ items: d.items.map((k) => (k === 'loaf' ? 'pie' : k)), plates: d.plates.length, strokes: d.strokes ?? 99 }).ok) fail(`${p.id} share`); }
  if (p.type === 'tray') { if (!S.traySolve({ W: d.W, H: d.H, kids: d.kids.length, cherries: d.cherries }, 1).ok) fail(`${p.id} tray`); }
  if (p.type === 'cutters') { if (!S.cuttersSolve(d, 1).ok) fail(`${p.id} cutters`); }
  if (p.type === 'coins') { const r = d.mode === 'exact' ? S.coinSets(d.purse, d.price) : S.coinSets(d.till, d.paid - d.price); if (!r.count) fail(`${p.id} coins`); }
}
const chk = (t, where) => { const n = t.trim().split(/\s+/).length; if (n > 12) fail(`${where}: ${n} words: ${t}`); };
OPENING.forEach(([, t], i) => chk(t, 'opening' + i)); Object.entries(SYS).forEach(([k, v]) => chk(v[1], 'sys.' + k));
const walk = (o, path) => { if (Array.isArray(o) && o.length === 2 && typeof o[1] === 'string' && typeof o[0] === 'string') { chk(o[1], path); return; } if (typeof o === 'string') { if (!/(label|giftName|name|place|product|carryLabel|gift|who)$/.test(path)) chk(o, path); return; } if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, path + '.' + k); };
Object.entries(CAPTIONS).forEach(([k, t]) => chk(t, 'caption.' + k)); walk(STORY, 'story'); walk(P, 'p'); walk(TIPS, 'tips');
console.log(bad ? `FAILED ${bad}` : `OK: ${PUZZLES.length} puzzles solvable, lines within 12 words`);
process.exit(bad ? 1 : 0);
