// Time rods (puzzles 2.3, 2.4, 5.2): stages placed on beats in lanes with limited room.
import { clone, REFUSED } from './util.js';
import { rodsSolve } from '../solvers/solvers.js';

export const init = (d) => ({ starts: Object.fromEntries(d.trays.map((t) => [t.id, t.stages.map(() => null)])) });
const tray = (d, id) => d.trays.find((t) => t.id === id);

export function placedCount(s) {
  return Object.values(s.starts).reduce((n, a) => n + a.filter((v) => v != null).length, 0);
}
export const total = (d) => d.trays.reduce((n, t) => n + t.stages.length, 0);
export const solved = (d, s) => placedCount(s) === total(d);

/** Use of each lane at each beat, leaving out one stage. */
function usage(d, s, skip) {
  const use = {};
  Object.keys(d.lanes).forEach((l) => (use[l] = Array(d.T).fill(0)));
  d.trays.forEach((t) => t.stages.forEach((st, k) => {
    const v = s.starts[t.id][k];
    if (v == null || (skip && skip.tray === t.id && skip.k === k)) return;
    for (let b = v; b < v + st.dur; b++) use[st.lane][b]++;
  }));
  return use;
}

/** Why a start beat cannot be used, or null if it can. */
export function whyNot(d, s, trayId, k, start) {
  const t = tray(d, trayId);
  const st = t.stages[k];
  const before = t.stages.slice(0, k).reduce((n, x) => n + x.dur, 0);
  const after = t.stages.slice(k + 1).reduce((n, x) => n + x.dur, 0);
  let earliest = before;
  let latest = d.T - st.dur - after;
  const arr = s.starts[trayId];
  for (let j = 0; j < k; j++) if (arr[j] != null) earliest = Math.max(earliest, arr[j] + t.stages[j].dur + t.stages.slice(j + 1, k).reduce((n, x) => n + x.dur, 0));
  for (let j = k + 1; j < t.stages.length; j++) if (arr[j] != null) latest = Math.min(latest, arr[j] - st.dur - t.stages.slice(k + 1, j).reduce((n, x) => n + x.dur, 0));
  if (start < earliest) return 'rising';
  if (start > latest || start + st.dur > d.T) return 'late';
  const use = usage(d, s, { tray: trayId, k });
  for (let b = start; b < start + st.dur; b++) {
    if (use[st.lane][b] + 1 > d.lanes[st.lane]) return st.lane === 'oven' ? 'ovenBusy' : st.lane === 'shelf' ? 'shelfFull' : 'hands';
  }
  return null;
}

export function legalStarts(d, s, trayId, k) {
  const st = tray(d, trayId).stages[k];
  const out = [];
  for (let b = 0; b + st.dur <= d.T; b++) if (!whyNot(d, s, trayId, k, b)) out.push(b);
  return out;
}

export function apply(d, s, a) {
  const t = clone(s);
  if (a.t === 'place') {
    const tr = tray(d, a.tray);
    if (!tr || a.k < 0 || a.k >= tr.stages.length) return REFUSED();
    const why = whyNot(d, s, a.tray, a.k, a.start);
    if (!why) { t.starts[a.tray][a.k] = a.start; return { ok: true, s: t, fx: { placed: [a.tray, a.k], start: a.start, slid: false } }; }
    const legal = legalStarts(d, s, a.tray, a.k);
    if (!legal.length) return REFUSED(why, { tray: a.tray, k: a.k });
    const near = legal.reduce((best, v) => (Math.abs(v - a.start) < Math.abs(best - a.start) ? v : best), legal[0]);
    if (Math.abs(near - a.start) > 2) return REFUSED(why, { tray: a.tray, k: a.k, near });
    t.starts[a.tray][a.k] = near;
    return { ok: true, s: t, fx: { placed: [a.tray, a.k], start: near, slid: true, why } };
  }
  if (a.t === 'take') {
    if (t.starts[a.tray]?.[a.k] == null) return REFUSED();
    t.starts[a.tray][a.k] = null;
    return { ok: true, s: t, fx: { taken: [a.tray, a.k] } };
  }
  return REFUSED();
}

const cache = new Map();
export function allSchedules(d, key) {
  if (key && cache.has(key)) return cache.get(key);
  const r = rodsSolve(d, 5000).sols.map((byTray) => Object.fromEntries(d.trays.map((t, i) => [t.id, byTray[i]])));
  if (key) cache.set(key, r);
  return r;
}

export function plan(d, s, id) {
  const sols = allSchedules(d, id);
  const cons = sols.filter((sol) => d.trays.every((t) => t.stages.every((_, k) => s.starts[t.id][k] == null || s.starts[t.id][k] === sol[t.id][k])));
  if (!cons.length) return null;
  // prefer the schedule that needs the fewest placements and sort stages by start for a natural order
  const sol = cons[0];
  const out = [];
  d.trays.forEach((t) => t.stages.forEach((_, k) => { if (s.starts[t.id][k] == null) out.push({ t: 'place', tray: t.id, k, start: sol[t.id][k] }); }));
  out.sort((a, b) => a.start - b.start || a.k - b.k);
  return out;
}
export const encode = (d, s) => clone(s.starts);
export function replay(d, sol) {
  if (!sol || typeof sol !== 'object') return null;
  let s = init(d);
  const order = [];
  d.trays.forEach((t) => { if (!Array.isArray(sol[t.id])) return; t.stages.forEach((_, k) => order.push({ tray: t.id, k, start: sol[t.id][k] })); });
  order.sort((a, b) => a.start - b.start);
  for (const o of order) {
    if (!Number.isInteger(o.start)) return null;
    const r = apply(d, s, { t: 'place', ...o });
    if (!r.ok || r.fx.slid) return null;
    s = r.s;
  }
  return solved(d, s) ? s : null;
}
export function sanitize(d, raw) {
  if (!raw || typeof raw.starts !== 'object' || !raw.starts) return null;
  let s = init(d);
  const order = [];
  for (const t of d.trays) {
    const arr = raw.starts[t.id];
    if (arr == null) continue;
    if (!Array.isArray(arr) || arr.length !== t.stages.length) return null;
    arr.forEach((v, k) => { if (v != null) order.push({ tray: t.id, k, start: v }); });
  }
  order.sort((a, b) => a.start - b.start);
  for (const o of order) {
    if (!Number.isInteger(o.start)) return null;
    const r = apply(d, s, { t: 'place', ...o });
    if (!r.ok || r.fx.slid) return null;
    s = r.s;
  }
  return s;
}
