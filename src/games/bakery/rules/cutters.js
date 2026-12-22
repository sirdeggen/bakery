// Cookie cutters (puzzles 4.2, 4.5): polyomino shapes that must tile the sheet exactly.
import { clone, REFUSED } from './util.js';
import { SHAPES, cuttersSolve, orients } from '../solvers/solvers.js';

export const SHAPE_NAMES = { I3: 'stick', L3: 'corner', P5: 'P', F5: 'F', U5: 'U', Y5: 'Y' };
export const init = (d) => ({ pl: d.pieces.map(() => null), or: d.pieces.map(() => ({ rot: 0, flip: false })) });

const norm = (cells) => {
  const mx = Math.min(...cells.map((c) => c[0])), my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};
/** The cells of a shape after flipping (mirror in x) and rotating `rot` quarter turns clockwise. */
export function oriented(id, rot, flip) {
  let cells = SHAPES[id].map((c) => c.slice());
  if (flip) cells = cells.map(([x, y]) => [-x, y]);
  for (let r = 0; r < ((rot % 4) + 4) % 4; r++) cells = cells.map(([x, y]) => [-y, x]);
  return norm(cells);
}
export const sizeOf = (cells) => [Math.max(...cells.map((c) => c[0])) + 1, Math.max(...cells.map((c) => c[1])) + 1];
const sig = (cells) => norm(cells).map((c) => c.join(',')).join(';');

export function cellsOf(d, s, i) {
  const p = s.pl[i];
  if (!p) return null;
  return oriented(d.pieces[i], p.rot, p.flip).map(([x, y]) => [x + p.x, y + p.y]);
}
export function occupied(d, s, skip = -1) {
  const m = new Map();
  s.pl.forEach((p, i) => { if (p && i !== skip) cellsOf(d, s, i).forEach(([x, y]) => m.set(y * d.W + x, i)); });
  return m;
}
export function fits(d, s, i, rot, flip, x, y) {
  const cells = oriented(d.pieces[i], rot, flip).map(([cx, cy]) => [cx + x, cy + y]);
  if (cells.some(([cx, cy]) => cx < 0 || cy < 0 || cx >= d.W || cy >= d.H)) return false;
  const occ = occupied(d, s, i);
  return cells.every(([cx, cy]) => !occ.has(cy * d.W + cx));
}
export const solved = (d, s) => s.pl.every(Boolean) && occupied(d, s).size === d.W * d.H;

export function apply(d, s, a) {
  const t = clone(s);
  if (a.t === 'orient') {
    if (t.pl[a.i]) return REFUSED();
    t.or[a.i] = { rot: ((a.rot % 4) + 4) % 4, flip: !!a.flip };
    return { ok: true, s: t, fx: { orient: a.i } };
  }
  if (a.t === 'place') {
    const o = a.rot != null ? { rot: a.rot, flip: !!a.flip } : t.or[a.i];
    if (!fits(d, s, a.i, o.rot, o.flip, a.x, a.y)) return REFUSED('room', { i: a.i });
    t.pl[a.i] = { rot: o.rot, flip: o.flip, x: a.x, y: a.y };
    t.or[a.i] = { rot: o.rot, flip: o.flip };
    return { ok: true, s: t, fx: { placed: a.i } };
  }
  if (a.t === 'lift') {
    if (!t.pl[a.i]) return REFUSED();
    t.or[a.i] = { rot: t.pl[a.i].rot, flip: t.pl[a.i].flip };
    t.pl[a.i] = null;
    return { ok: true, s: t, fx: { lifted: a.i } };
  }
  return REFUSED();
}

const cache = new Map();
export function tilings(d, id) {
  if (id && cache.has(id)) return cache.get(id);
  const r = cuttersSolve(d, 1e6, 1e5).sols;
  if (id) cache.set(id, r);
  return r;
}
/** The orientation and anchor that put shape `id` onto exactly these cells. */
export function orientTo(id, cells) {
  const want = sig(cells);
  const mx = Math.min(...cells.map((c) => c[0])), my = Math.min(...cells.map((c) => c[1]));
  for (let flip = 0; flip < 2; flip++) for (let rot = 0; rot < 4; rot++) if (sig(oriented(id, rot, !!flip)) === want) return { rot, flip: !!flip, x: mx, y: my };
  return null;
}
export function plan(d, s, id) {
  const sols = tilings(d, id);
  let best = null;
  let bestScore = -1;
  sols.forEach((sol) => {
    let score = 0;
    let bad = false;
    s.pl.forEach((p, i) => {
      if (!p) return;
      const c = cellsOf(d, s, i);
      const m = sol.find((q) => q.id === d.pieces[i] && sig(q.cells) === sig(c) && Math.min(...q.cells.map((u) => u[0])) === Math.min(...c.map((u) => u[0])) && Math.min(...q.cells.map((u) => u[1])) === Math.min(...c.map((u) => u[1])));
      if (m) score++; else bad = true;
    });
    if (!bad && score > bestScore) { bestScore = score; best = sol; }
  });
  if (!best) return null;
  const used = new Set();
  s.pl.forEach((p, i) => {
    if (!p) return;
    const c = cellsOf(d, s, i);
    const k = best.findIndex((q, qi) => !used.has(qi) && q.id === d.pieces[i] && Math.min(...q.cells.map((u) => u[0])) === Math.min(...c.map((u) => u[0])) && Math.min(...q.cells.map((u) => u[1])) === Math.min(...c.map((u) => u[1])) && sig(q.cells) === sig(c));
    if (k >= 0) used.add(k);
  });
  const free = d.pieces.map((_, i) => i).filter((i) => !s.pl[i]);
  const out = [];
  best.forEach((q, qi) => {
    if (used.has(qi)) return;
    const idx = free.findIndex((i) => d.pieces[i] === q.id);
    const i = free.splice(idx, 1)[0];
    const o = orientTo(q.id, q.cells);
    out.push({ t: 'place', i, rot: o.rot, flip: o.flip, x: o.x, y: o.y });
  });
  return out;
}
export function encode(d, s) {
  return s.pl.map((p, i) => ({ id: d.pieces[i], cells: cellsOf(d, s, i) }));
}
export function replay(d, sol) {
  if (!Array.isArray(sol) || sol.length !== d.pieces.length) return null;
  let s = init(d);
  const free = d.pieces.map((_, i) => i);
  for (const q of sol) {
    if (!q || !SHAPES[q.id] || !Array.isArray(q.cells)) return null;
    const j = free.findIndex((i) => d.pieces[i] === q.id);
    if (j < 0) return null;
    const i = free.splice(j, 1)[0];
    const o = orientTo(q.id, q.cells);
    if (!o) return null;
    const r = apply(d, s, { t: 'place', i, rot: o.rot, flip: o.flip, x: o.x, y: o.y });
    if (!r.ok) return null;
    s = r.s;
  }
  return solved(d, s) ? s : null;
}
export function sanitize(d, raw) {
  if (!raw || !Array.isArray(raw.pl) || raw.pl.length !== d.pieces.length) return null;
  let s = init(d);
  for (let i = 0; i < raw.pl.length; i++) {
    const p = raw.pl[i];
    if (p == null) { const o = raw.or?.[i]; if (o && Number.isInteger(o.rot)) s.or[i] = { rot: ((o.rot % 4) + 4) % 4, flip: !!o.flip }; continue; }
    if (![p.rot, p.x, p.y].every(Number.isInteger)) return null;
    const r = apply(d, s, { t: 'place', i, rot: p.rot, flip: p.flip, x: p.x, y: p.y });
    if (!r.ok) return null;
    s = r.s;
  }
  return s;
}
export { orients };
