// Scoops, sacks, bowl and barrel (puzzles 1.1 to 1.4 and 5.1). Pure rules, no DOM.
import { clone, isInt, REFUSED } from './util.js';

/** 1.1 is the only puzzle where a heaped scoop must be levelled by hand (DESIGN 3.4 A). */
export const needsLevel = (id) => id === '1.1';

export function init(d, id) {
  const closed = d.barrel === false;
  const s = { x: closed ? d.start.slice() : d.caps.map(() => 0), b: 0, log: [] };
  if (!closed && needsLevel(id)) s.lv = d.caps.map(() => true);
  return s;
}

const goalMet = (d, s) => (d.barrel === false ? d.goal.every((g, i) => g == null || s.x[i] === g) : s.b === d.target);
export const solved = (d, s) => goalMet(d, s);

export function pourAmount(d, s, i, j) {
  return Math.min(s.x[i], d.caps[j] - s.x[j]);
}

/** Apply one action. `a`: fill i, bowl i, empty i, pour i j, tip, level i. Returns { ok, s, tip?, fx? }. */
export function apply(d, s, a, id) {
  const n = d.caps.length;
  const t = clone(s);
  const closed = d.barrel === false;
  const log = (m) => t.log.push(m);
  switch (a.t) {
    case 'fill': {
      if (closed) return REFUSED('needBarrel');
      if (!(a.i >= 0 && a.i < n)) return REFUSED();
      if (t.x[a.i] >= d.caps[a.i]) return REFUSED();
      t.x[a.i] = d.caps[a.i];
      if (t.lv) t.lv[a.i] = false;
      log(['fill', a.i]);
      return { ok: true, s: t, fx: { heap: a.i } };
    }
    case 'level': {
      if (!t.lv || t.lv[a.i]) return REFUSED();
      t.lv[a.i] = true;
      return { ok: true, s: t, fx: { level: a.i }, noLog: true };
    }
    case 'bowl': {
      if (closed) return REFUSED('needBarrel');
      if (t.x[a.i] <= 0) return REFUSED('empty');
      if (t.lv && t.lv[a.i] === false) return REFUSED('level');
      t.b += t.x[a.i];
      const amount = t.x[a.i];
      t.x[a.i] = 0;
      log(['bowl', a.i]);
      return { ok: true, s: t, fx: { bowl: a.i, amount, over: t.b > d.target } };
    }
    case 'empty': {
      if (closed) return REFUSED('needBarrel');
      if (t.x[a.i] <= 0) return REFUSED('empty');
      t.x[a.i] = 0;
      log(['empty', a.i]);
      return { ok: true, s: t, fx: { empty: a.i } };
    }
    case 'pour': {
      if (a.i === a.j || t.x[a.i] <= 0 || t.x[a.j] >= d.caps[a.j]) return REFUSED();
      if (t.lv && t.lv[a.i] === false) return REFUSED('level');
      const m = pourAmount(d, t, a.i, a.j);
      t.x[a.i] -= m;
      t.x[a.j] += m;
      if (t.lv) t.lv[a.j] = true;
      log(['pour', a.i, a.j]);
      return { ok: true, s: t, fx: { pour: [a.i, a.j], amount: m } };
    }
    case 'tip': {
      if (closed || t.b <= 0) return REFUSED();
      t.b = 0;
      log(['tip']);
      return { ok: true, s: t, fx: { tip: true } };
    }
    default:
      return REFUSED();
  }
}

/** Moves of the logical game used for planning. Fill only from an empty scoop (DESIGN 3.4 A, flaw note in 4.1). */
function planMoves(d, s) {
  const n = d.caps.length;
  const out = [];
  const closed = d.barrel === false;
  for (let i = 0; i < n; i++) {
    if (!closed) {
      if (s.x[i] === 0) out.push([{ t: 'fill', i }, { x: s.x.map((v, k) => (k === i ? d.caps[i] : v)), b: s.b }]);
      if (s.x[i] > 0) out.push([{ t: 'bowl', i }, { x: s.x.map((v, k) => (k === i ? 0 : v)), b: s.b + s.x[i] }]);
      if (s.x[i] > 0 && s.x[i] < d.caps[i]) out.push([{ t: 'empty', i }, { x: s.x.map((v, k) => (k === i ? 0 : v)), b: s.b }]);
    }
    for (let j = 0; j < n; j++) {
      if (i !== j && s.x[i] > 0 && s.x[j] < d.caps[j]) {
        const m = Math.min(s.x[i], d.caps[j] - s.x[j]);
        out.push([{ t: 'pour', i, j }, { x: s.x.map((v, k) => (k === i ? v - m : k === j ? v + m : v)), b: s.b }]);
      }
    }
  }
  return out.filter(([, u]) => u.b <= (d.target ?? 1e9));
}

/** Shortest list of actions that solves the puzzle from state `s` (barrel puzzles may first tip out). */
export function plan(d, s, id) {
  const lvl = !!s.lv;
  let start = { x: s.x.slice(), b: s.b };
  const pre = [];
  if (d.barrel !== false && start.b > d.target) {
    pre.push({ t: 'tip' });
    start = { x: start.x, b: 0 };
  }
  if (goalMet(d, start)) return pre;
  const key = (u) => `${u.x.join(',')}|${u.b}`;
  const prev = new Map([[key(start), null]]);
  let q = [start];
  let found = null;
  while (q.length && !found) {
    const nq = [];
    for (const u of q) {
      for (const [m, v] of planMoves(d, u)) {
        const k = key(v);
        if (prev.has(k)) continue;
        prev.set(k, [key(u), m]);
        if (goalMet(d, v)) { found = k; break; }
        nq.push(v);
      }
      if (found) break;
    }
    q = nq;
  }
  if (!found) return null;
  const path = [];
  let k = found;
  while (prev.get(k)) { const [pk, m] = prev.get(k); path.unshift(m); k = pk; }
  // a level swipe is needed before a bowl or pour from a heaped scoop (puzzle 1.1)
  const out = pre.slice();
  const heaped = lvl ? s.lv.map((v) => !v) : [];
  path.forEach((m) => {
    if (lvl && (m.t === 'bowl' || m.t === 'pour') && heaped[m.i]) { out.push({ t: 'level', i: m.i }); heaped[m.i] = false; }
    out.push(m);
    if (lvl && m.t === 'fill') heaped[m.i] = true;
  });
  return out;
}

/** The solution she found, for the recipe book: her move list. */
export function encode(d, s) {
  return s.log.slice(0, 80).map((m) => m.slice());
}

/** Replay a stored move list through the rules; returns the final state if it solves the puzzle. */
export function replay(d, sol, id) {
  if (!Array.isArray(sol) || sol.length > 80) return null;
  let s = init(d, id);
  for (const m of sol) {
    if (!Array.isArray(m) || typeof m[0] !== 'string') return null;
    const a = { t: m[0], i: m[1], j: m[2] };
    if (a.t === 'bowl' || a.t === 'pour') {
      // a stored solution knows nothing of the levelling swipe
      if (s.lv && s.lv[a.i] === false) s = apply(d, s, { t: 'level', i: a.i }, id).s;
    }
    const r = apply(d, s, a, id);
    if (!r.ok) return null;
    s = r.s;
  }
  return solved(d, s) ? s : null;
}

export function sanitize(d, raw, id) {
  if (!raw || typeof raw !== 'object') return null;
  const n = d.caps.length;
  if (!Array.isArray(raw.x) || raw.x.length !== n) return null;
  const x = raw.x.map((v, i) => (isInt(v) && v >= 0 && v <= d.caps[i] ? v : NaN));
  if (x.some(Number.isNaN)) return null;
  const closed = d.barrel === false;
  const b = closed ? 0 : isInt(raw.b) && raw.b >= 0 && raw.b <= 99 ? raw.b : NaN;
  if (Number.isNaN(b)) return null;
  if (closed && x.reduce((p, c) => p + c, 0) !== d.start.reduce((p, c) => p + c, 0)) return null;
  const s = { x, b, log: [] };
  if (needsLevel(id) && !closed) s.lv = Array.isArray(raw.lv) && raw.lv.length === n ? raw.lv.map(Boolean) : d.caps.map(() => true);
  if (Array.isArray(raw.log)) s.log = raw.log.filter((m) => Array.isArray(m) && typeof m[0] === 'string').slice(0, 80).map((m) => m.slice(0, 3));
  return s;
}
