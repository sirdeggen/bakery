// Grid tray (puzzles 3.2, 4.4, 5.3): cut along the lines so equal pieces remain.
import { clone, REFUSED } from './util.js';
import { traySolve } from '../solvers/solvers.js';

export const init = () => ({ cuts: [] });
const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
export const edgeKey = key;
export function neighbours(d, a, b) {
  const ax = a % d.W, ay = (a / d.W) | 0, bx = b % d.W, by = (b / d.W) | 0;
  return Math.abs(ax - bx) + Math.abs(ay - by) === 1;
}
export function groups(d, s) {
  const cut = new Set(s.cuts);
  const seen = Array(d.W * d.H).fill(false);
  const out = [];
  const cher = new Set((d.cherries || []).map(([x, y]) => y * d.W + x));
  for (let c = 0; c < d.W * d.H; c++) {
    if (seen[c]) continue;
    const cells = [];
    const q = [c];
    seen[c] = true;
    while (q.length) {
      const u = q.pop();
      cells.push(u);
      const x = u % d.W, y = (u / d.W) | 0;
      [x > 0 && u - 1, x < d.W - 1 && u + 1, y > 0 && u - d.W, y < d.H - 1 && u + d.W].forEach((v) => {
        if (v !== false && !seen[v] && !cut.has(key(u, v))) { seen[v] = true; q.push(v); }
      });
    }
    cells.sort((p, q2) => p - q2);
    out.push({ cells, area: cells.length, cherries: cells.filter((u) => cher.has(u)).length });
  }
  return out;
}
export function solved(d, s) {
  const gs = groups(d, s);
  const area = (d.W * d.H) / d.kids.length;
  if (gs.length !== d.kids.length) return false;
  return gs.every((g) => g.area === area && (!d.cherries || g.cherries === 1));
}
export function apply(d, s, a) {
  const t = clone(s);
  if (a.t === 'toggle' || a.t === 'cut' || a.t === 'lift') {
    if (!neighbours(d, a.a, a.b)) return REFUSED();
    const k = key(a.a, a.b);
    const has = t.cuts.includes(k);
    if (a.t === 'cut' && has) return REFUSED();
    if (a.t === 'lift' && !has) return REFUSED();
    if (has) t.cuts = t.cuts.filter((c) => c !== k); else t.cuts.push(k);
    return { ok: true, s: t, fx: { edge: k, cut: !has } };
  }
  if (a.t === 'cuts') {
    let changed = false;
    a.edges.forEach(([p, q]) => { if (neighbours(d, p, q)) { const k = key(p, q); if (!t.cuts.includes(k)) { t.cuts.push(k); changed = true; } } });
    return changed ? { ok: true, s: t, fx: { edges: a.edges } } : REFUSED();
  }
  return REFUSED();
}
const cache = new Map();
export function partitions(d, id) {
  if (id && cache.has(id)) return cache.get(id);
  const r = traySolve({ W: d.W, H: d.H, kids: d.kids.length, cherries: d.cherries }, 200000, 100000).sols;
  if (id) cache.set(id, r);
  return r;
}
export function boundary(d, groupsList) {
  const of = {};
  groupsList.forEach((g, i) => g.forEach((c) => (of[c] = i)));
  const out = [];
  for (let c = 0; c < d.W * d.H; c++) {
    const x = c % d.W, y = (c / d.W) | 0;
    if (x < d.W - 1 && of[c] !== of[c + 1]) out.push(key(c, c + 1));
    if (y < d.H - 1 && of[c] !== of[c + d.W]) out.push(key(c, c + d.W));
  }
  return out;
}
/** Join edges lying on one straight grid line into strokes. */
export function strokesOf(d, edges) {
  const vert = [];
  const horiz = [];
  edges.forEach((k) => {
    const [a, b] = k.split('-').map(Number);
    if (b - a === 1) vert.push([a, b]); else horiz.push([a, b]);
  });
  const out = [];
  // vertical lines: edges (a, a+1) lie on the line between column x and x+1, running down rows
  const byLine = (list, lineOf, posOf) => {
    const m = new Map();
    list.forEach((e) => { const l = lineOf(e); if (!m.has(l)) m.set(l, []); m.get(l).push(e); });
    m.forEach((es) => {
      es.sort((p, q) => posOf(p) - posOf(q));
      let run = [es[0]];
      for (let i = 1; i < es.length; i++) {
        if (posOf(es[i]) === posOf(run[run.length - 1]) + 1) run.push(es[i]); else { out.push(run); run = [es[i]]; }
      }
      out.push(run);
    });
  };
  byLine(vert, ([a]) => `v${a % d.W}`, ([a]) => (a / d.W) | 0);
  byLine(horiz, ([a]) => `h${(a / d.W) | 0}`, ([a]) => a % d.W);
  return out;
}
export function plan(d, s, id) {
  const parts = partitions(d, id);
  const have = new Set(s.cuts);
  let best = null;
  let bestScore = 1e9;
  parts.forEach((p) => {
    const bd = new Set(boundary(d, p));
    const wrong = s.cuts.filter((c) => !bd.has(c)).length;
    const missing = [...bd].filter((c) => !have.has(c)).length;
    const score = wrong * 100 + missing;
    if (score < bestScore) { bestScore = score; best = bd; }
  });
  if (!best) return null;
  const out = [];
  s.cuts.filter((c) => !best.has(c)).forEach((c) => { const [a, b] = c.split('-').map(Number); out.push({ t: 'lift', a, b }); });
  const missing = [...best].filter((c) => !have.has(c));
  strokesOf(d, missing).forEach((run) => out.push({ t: 'cuts', edges: run }));
  return out;
}
export const encode = (d, s) => s.cuts.map((k) => k.split('-').map(Number));
export function fromGroups(d, groupsList) {
  return boundary(d, groupsList).map((k) => k.split('-').map(Number));
}
export function replay(d, sol) {
  if (!Array.isArray(sol)) return null;
  let s = init();
  if (sol.length && Array.isArray(sol[0]) && sol[0].length > 2) sol = fromGroups(d, sol);
  for (const e of sol) {
    if (!Array.isArray(e) || e.length !== 2) return null;
    const r = apply(d, s, { t: 'cut', a: e[0], b: e[1] });
    if (!r.ok && !s.cuts.includes(key(e[0], e[1]))) return null;
    if (r.ok) s = r.s;
  }
  return solved(d, s) ? s : null;
}
export function sanitize(d, raw) {
  if (!raw || !Array.isArray(raw.cuts) || raw.cuts.length > 200) return null;
  const s = init();
  for (const k of raw.cuts) {
    const m = /^(\d+)-(\d+)$/.exec(k);
    if (!m) return null;
    const a = +m[1], b = +m[2];
    if (a >= d.W * d.H || b >= d.W * d.H || !neighbours(d, a, b)) return null;
    if (!s.cuts.includes(key(a, b))) s.cuts.push(key(a, b));
  }
  return s;
}
