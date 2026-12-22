// Coins (puzzles 4.1, 4.3): count exactly, or count up to give change.
import { clone, REFUSED } from './util.js';

export const pool = (d) => (d.mode === 'exact' ? d.purse : d.till);
export const init = () => ({ placed: [] });
export const sumOf = (d, s) => s.placed.reduce((n, i) => n + pool(d)[i], 0);
/** What the counter should reach: the price (exact) or the change owed (change). */
export const goal = (d) => (d.mode === 'exact' ? d.price : d.paid - d.price);
export const solved = (d, s) => sumOf(d, s) === goal(d);

export function apply(d, s, a) {
  const t = clone(s);
  if (a.t === 'put') {
    if (t.placed.includes(a.i) || !(a.i >= 0 && a.i < pool(d).length)) return REFUSED();
    if (sumOf(d, s) + pool(d)[a.i] > goal(d)) return REFUSED('over', { i: a.i });
    t.placed.push(a.i);
    return { ok: true, s: t, fx: { put: a.i, total: sumOf(d, t) } };
  }
  if (a.t === 'back') {
    if (!t.placed.includes(a.i)) return REFUSED();
    t.placed = t.placed.filter((i) => i !== a.i);
    return { ok: true, s: t, fx: { back: a.i, total: sumOf(d, t) } };
  }
  return REFUSED();
}
export function plan(d, s) {
  const p = pool(d);
  const need = goal(d) - sumOf(d, s);
  const free = p.map((_, i) => i).filter((i) => !s.placed.includes(i));
  let best = null;
  const rec = (k, left, cur) => {
    if (left === 0) { if (!best || cur.length < best.length) best = cur.slice(); return; }
    if (k >= free.length || left < 0) return;
    cur.push(free[k]); rec(k + 1, left - p[free[k]], cur); cur.pop();
    rec(k + 1, left, cur);
  };
  rec(0, need, []);
  if (!best) return s.placed.length ? [{ t: 'back', i: s.placed[s.placed.length - 1] }] : null;
  best.sort((x, y) => p[y] - p[x]);
  return best.map((i) => ({ t: 'put', i }));
}
export const encode = (d, s) => s.placed.map((i) => pool(d)[i]).sort((a, b) => b - a).join('+');
export function replay(d, sol) {
  if (typeof sol !== 'string' && !Array.isArray(sol)) return null;
  const vals = (typeof sol === 'string' ? sol.split('+') : sol).map(Number);
  let s = init();
  const used = new Set();
  for (const v of vals) {
    const i = pool(d).findIndex((c, k) => c === v && !used.has(k));
    if (i < 0) return null;
    used.add(i);
    const r = apply(d, s, { t: 'put', i });
    if (!r.ok) return null;
    s = r.s;
  }
  return solved(d, s) ? s : null;
}
export function sanitize(d, raw) {
  if (!raw || !Array.isArray(raw.placed)) return null;
  let s = init();
  for (const i of raw.placed) {
    if (!Number.isInteger(i)) return null;
    const r = apply(d, s, { t: 'put', i });
    if (!r.ok) return null;
    s = r.s;
  }
  return s;
}
