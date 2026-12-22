// Solvers for the bakery puzzle types. Pure functions, no DOM.
export function jugsSolve(p, from = null) {
  const n = p.caps.length;
  const closed = p.barrel === false;
  const start = from || (closed ? { x: p.start.slice(), b: 0 } : { x: Array(n).fill(0), b: 0 });
  const key = (s) => s.x.join(',') + '|' + s.b;
  const isGoal = (s) => (closed ? p.goal.every((g, i) => g == null || s.x[i] === g) : s.b === p.target);
  const moves = (s) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      if (!closed) {
        if (s.x[i] < p.caps[i]) out.push([['fill', i], { x: s.x.map((v, k) => (k === i ? p.caps[i] : v)), b: s.b }]);
        if (s.x[i] > 0) out.push([['bowl', i], { x: s.x.map((v, k) => (k === i ? 0 : v)), b: s.b + s.x[i] }]);
        if (s.x[i] > 0) out.push([['empty', i], { x: s.x.map((v, k) => (k === i ? 0 : v)), b: s.b }]);
      }
      for (let j = 0; j < n; j++) if (i !== j && s.x[i] > 0 && s.x[j] < p.caps[j]) {
        const t = Math.min(s.x[i], p.caps[j] - s.x[j]);
        out.push([['pour', i, j], { x: s.x.map((v, k) => (k === i ? v - t : k === j ? v + t : v)), b: s.b }]);
      }
    }
    return out.filter(([, t]) => t.b <= (p.target ?? 1e9));
  };
  // BFS with path counting
  const dist = new Map([[key(start), 0]]); const cnt = new Map([[key(start), 1]]); const par = new Map();
  let q = [start]; let best = null;
  while (q.length) {
    const nq = [];
    for (const s of q) {
      const d = dist.get(key(s));
      if (best != null && d >= best) continue;
      for (const [m, t] of moves(s)) {
        const k = key(t);
        if (!dist.has(k)) { dist.set(k, d + 1); cnt.set(k, cnt.get(key(s))); par.set(k, [key(s), m]); nq.push(t); if (isGoal(t) && best == null) best = d + 1; }
        else if (dist.get(k) === d + 1) cnt.set(k, cnt.get(k) + cnt.get(key(s)));
      }
    }
    q = nq;
  }
  const goals = [...dist.keys()].filter((k) => { const [xs, b] = k.split('|'); return isGoal({ x: xs.split(',').map(Number), b: Number(b) }) && dist.get(k) === best; });
  if (best == null) return { ok: false };
  const path = []; let k = goals[0]; while (par.has(k)) { const [pk, m] = par.get(k); path.unshift(m); k = pk; }
  const shortestCount = goals.reduce((a, g) => a + cnt.get(g), 0);
  return { ok: true, len: best, path, shortestCount, states: dist.size };
}
export function jugsReplay(p, path) {
  const closed = p.barrel === false; const n = p.caps.length;
  let x = closed ? p.start.slice() : Array(n).fill(0), b = 0;
  for (const m of path) {
    if (m[0] === 'fill') x[m[1]] = p.caps[m[1]];
    else if (m[0] === 'bowl') { b += x[m[1]]; x[m[1]] = 0; }
    else if (m[0] === 'empty') x[m[1]] = 0;
    else if (m[0] === 'pour') { const t = Math.min(x[m[1]], p.caps[m[2]] - x[m[2]]); x[m[1]] -= t; x[m[2]] += t; }
  }
  return closed ? p.goal.every((g, i) => g == null || x[i] === g) : b === p.target;
}
// dead ends: reachable states from which goal is unreachable (ignoring tip-out / undo)
export function jugsDeadEnds(p) {
  const n = p.caps.length; const closed = p.barrel === false;
  const start = closed ? { x: p.start.slice(), b: 0 } : { x: Array(n).fill(0), b: 0 };
  const key = (s) => s.x.join(',') + '|' + s.b;
  const seen = new Map([[key(start), start]]); const q = [start];
  const solvable = jugsSolve; let dead = 0; const bad = [];
  while (q.length) { const s = q.pop(); const goalNow = closed ? p.goal.every((g, i) => g == null || s.x[i] === g) : s.b === p.target; const r = goalNow ? { ok: true } : solvable(p, s); if (!r.ok) { dead++; bad.push(key(s)); }
    // expand using same move gen via solve's internals: replicate
    for (let i = 0; i < n; i++) {
      const nxt = [];
      if (!closed) { nxt.push({ x: s.x.map((v, k) => (k === i ? p.caps[i] : v)), b: s.b }); nxt.push({ x: s.x.map((v, k) => (k === i ? 0 : v)), b: s.b + s.x[i] }); nxt.push({ x: s.x.map((v, k) => (k === i ? 0 : v)), b: s.b }); }
      for (let j = 0; j < n; j++) if (i !== j && s.x[i] > 0 && s.x[j] < p.caps[j]) { const t = Math.min(s.x[i], p.caps[j] - s.x[j]); nxt.push({ x: s.x.map((v, k) => (k === i ? v - t : k === j ? v + t : v)), b: s.b }); }
      for (const t of nxt) if (t.b <= (p.target ?? 1e9) && !seen.has(key(t))) { seen.set(key(t), t); q.push(t); }
    }
  }
  return { reachable: seen.size, dead, sample: bad.slice(0, 3) };
}

export function stepsSolutions(p) {
  const ids = p.cards.map((c) => c.id); const need = Object.fromEntries(p.cards.map((c) => [c.id, c.needs]));
  let count = 0; const first = [];
  const rec = (placed, order) => { if (order.length === ids.length) { count++; if (first.length < 4) first.push(order.slice()); return; }
    for (const id of ids) if (!placed.has(id) && need[id].every((n) => placed.has(n))) { placed.add(id); order.push(id); rec(placed, order); order.pop(); placed.delete(id); } };
  rec(new Set(), []);
  return { count, first };
}

export function shelvesSolutions(p) {
  let count = 0; const sols = [];
  const rec = (i, used, cur) => { if (i === p.bowls.length) { count++; if (sols.length < 6) sols.push({ ...cur }); return; }
    for (const s of p.slots) if (!used.has(s.id) && s.temp >= p.bowls[i].min && s.temp <= p.bowls[i].max) { used.add(s.id); cur[p.bowls[i].id] = s.id; rec(i + 1, used, cur); used.delete(s.id); } };
  rec(0, new Set(), {});
  return { count, sols };
}

export function rodsSolve(p, cap = 5000, limit = 1e9) {
  const T = p.T; const lanes = p.lanes; const trays = p.trays;
  const use = {}; for (const l of Object.keys(lanes)) use[l] = Array(T).fill(0);
  let count = 0; const sols = [];
  const place = (ti, si, earliest, starts) => {
    if (count >= limit) return;
    if (ti === trays.length) { count++; if (sols.length < cap) sols.push(starts.map((s) => s.slice())); return; }
    const tray = trays[ti];
    if (si === tray.stages.length) { return place(ti + 1, 0, 0, starts); }
    const st = tray.stages[si];
    for (let s = earliest; s + st.dur <= T; s++) {
      let ok = true; for (let b = s; b < s + st.dur; b++) if (use[st.lane][b] + 1 > lanes[st.lane]) { ok = false; break; }
      if (!ok) continue;
      for (let b = s; b < s + st.dur; b++) use[st.lane][b]++;
      starts[ti][si] = s; place(ti, si + 1, s + st.dur, starts);
      for (let b = s; b < s + st.dur; b++) use[st.lane][b]--;
    }
  };
  place(0, 0, 0, trays.map((t) => Array(t.stages.length).fill(0)));
  return { count, sols };
}

// ---- Share (sectors in 1/16 of an item) ----
export function itemPlans(kind) {
  const plans = [];
  if (kind === 'roll') {
    plans.push({ pieces: [16], cuts: 0, label: 'whole' }); plans.push({ pieces: [8, 8], cuts: 1, label: 'halved' });
    plans.push({ pieces: [8, 4, 4], cuts: 2, label: 'half, then a half halved' }); plans.push({ pieces: [4, 4, 4, 4], cuts: 3, label: 'all quartered' });
    return plans;
  }
  const layered = kind === 'cake';
  for (let mask = 0; mask < 16; mask++) {
    const S = [0, 1, 2, 3].filter((i) => mask & (1 << i));
    const angles = new Set(); for (const a of S) { angles.add(a); angles.add(a + 4); }
    let pieces;
    if (!angles.size) pieces = [8, 8].length && [16]; // uncut
    else { const A = [...angles].sort((x, y) => x - y); pieces = A.map((a, i) => ((i + 1 < A.length ? A[i + 1] : A[0] + 8) - a) * 2); }
    for (const side of layered ? [false, true] : [false]) {
      const pcs = side ? pieces.flatMap((s) => [s / 2, s / 2]) : pieces;
      plans.push({ pieces: pcs, cuts: S.length + (side ? 1 : 0), creases: S, side, label: `creases ${S.join('')}${side ? '+side' : ''}` });
    }
  }
  return plans;
}
export function partitionable(pieces, plates, target) {
  const bins = Array(plates).fill(0); const ps = pieces.slice().sort((a, b) => b - a);
  const rec = (i) => { if (i === ps.length) return bins.every((b) => b === target); const seen = new Set();
    for (let k = 0; k < plates; k++) { if (bins[k] + ps[i] > target || seen.has(bins[k])) continue; seen.add(bins[k]); bins[k] += ps[i]; if (rec(i + 1)) { bins[k] -= ps[i]; return true; } bins[k] -= ps[i]; } return false; };
  return rec(0);
}
export function shareSolve(p) {
  const total = p.items.length * 16; if (total % p.plates) return { ok: false, why: 'not divisible' };
  const target = total / p.plates; const sols = [];
  const plans = p.items.map((k) => itemPlans(k));
  const rec = (i, chosen, cuts) => {
    if (cuts > (p.strokes ?? 99)) return;
    if (i === p.items.length) { const pcs = chosen.flatMap((c) => c.pieces); if (pcs.length >= p.plates && partitionable(pcs, p.plates, target)) sols.push({ cuts, plan: chosen.map((c) => c.label) }); return; }
    for (const pl of plans[i]) { chosen.push(pl); rec(i + 1, chosen, cuts + pl.cuts); chosen.pop(); }
  };
  rec(0, [], 0);
  const min = sols.length ? Math.min(...sols.map((s) => s.cuts)) : null;
  return { ok: sols.length > 0, target, count: sols.length, minCuts: min, best: sols.filter((s) => s.cuts === min).slice(0, 4) };
}

// ---- Tray: grid partition ----
export function traySolve(p, limit = 100000, keep = 3) {
  const { W, H, kids } = p; const area = (W * H) / kids; if (!Number.isInteger(area)) return { ok: false };
  const cher = new Set((p.cherries || []).map(([x, y]) => y * W + x));
  const used = Array(W * H).fill(false); let count = 0; const sols = []; const cur = [];
  const nb = (c) => { const x = c % W, y = (c / W) | 0; const o = []; if (x > 0) o.push(c - 1); if (x < W - 1) o.push(c + 1); if (y > 0) o.push(c - W); if (y < H - 1) o.push(c + W); return o; };
  const grow = (cells, set, cherCount, frontier, done) => {
    if (count >= limit) return;
    if (cells.length === area) { done(); return; }
    // enumerate by adding cells from frontier in canonical way (avoid dup via visited set of regions)
  };
  // enumerate connected regions containing 'start' of size area among unused cells, with cherry constraint; dedupe using sorted key
  const regionsFrom = (start) => {
    const out = new Set(); const rec = (set, ch) => {
      if (set.size === area) { if (!p.cherries || ch === 1) out.add([...set].sort((a, b) => a - b).join(',')); return; }
      const cand = new Set(); for (const c of set) for (const n of nb(c)) if (!used[n] && !set.has(n) && n > start - 0) cand.add(n);
      for (const n of cand) { const nc = ch + (cher.has(n) ? 1 : 0); if (p.cherries && nc > 1) continue; const key = null; set.add(n); rec(set, nc); set.delete(n); }
    };
    rec(new Set([start]), cher.has(start) ? 1 : 0); return [...out].map((s) => s.split(',').map(Number));
  };
  const memo = new Map();
  const rec = () => {
    if (count >= limit) return; let s = used.indexOf(false);
    if (s < 0) { count++; if (sols.length < keep) sols.push(cur.map((r) => r.slice())); return; }
    // cells smaller than s are used, so region must only use cells >= s (n > s-0 above ensures > start-0 = >= start+1 ... plus start)
    for (const r of regionsFrom(s)) { r.forEach((c) => (used[c] = true)); cur.push(r); rec(); cur.pop(); r.forEach((c) => (used[c] = false)); }
  };
  rec();
  return { ok: count > 0, count, sols, area };
}

// ---- Cutters: exact cover ----
export const SHAPES = {
  I2: [[0, 0], [1, 0]], I3: [[0, 0], [1, 0], [2, 0]], L3: [[0, 0], [0, 1], [1, 1]],
  I4: [[0, 0], [1, 0], [2, 0], [3, 0]], O4: [[0, 0], [1, 0], [0, 1], [1, 1]], T4: [[0, 0], [1, 0], [2, 0], [1, 1]], L4: [[0, 0], [0, 1], [0, 2], [1, 2]], S4: [[1, 0], [2, 0], [0, 1], [1, 1]],
  P5: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], W5: [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2]], F5: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]], U5: [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]], Z5: [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2]], Y5: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 1]], N5: [[0, 1], [1, 1], [1, 0], [2, 0], [3, 0]], V5: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], X5: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], T5: [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]], L5: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]], I5: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]],
};
export function orients(shape) {
  const seen = new Map(); let cur = shape;
  for (let f = 0; f < 2; f++) { for (let r = 0; r < 4; r++) {
    const mx = Math.min(...cur.map((c) => c[0])), my = Math.min(...cur.map((c) => c[1]));
    const norm = cur.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    seen.set(JSON.stringify(norm), norm); cur = cur.map(([x, y]) => [-y, x]);
  } cur = cur.map(([x, y]) => [-x, y]); }
  return [...seen.values()];
}
export function cuttersSolve(p, limit = 1e6, keep = 4) {
  const { W, H } = p; const cells = Array(W * H).fill(false); let count = 0; const sols = []; const placed = [];
  const piecesLeft = p.pieces.slice(); const ors = {}; for (const id of new Set(p.pieces)) ors[id] = orients(SHAPES[id]);
  const rec = () => {
    if (count >= limit) return; const s = cells.indexOf(false);
    if (s < 0) { count++; if (sols.length < keep) sols.push(placed.map((x) => ({ ...x }))); return; }
    const sx = s % W, sy = (s / W) | 0; const tried = new Set();
    for (let i = 0; i < piecesLeft.length; i++) { const id = piecesLeft[i]; if (id === null || tried.has(id)) continue; tried.add(id);
      for (const o of ors[id]) { // anchor: first cell in row-major order of the oriented shape maps onto s
        const [ax, ay] = o[0]; const cs = o.map(([x, y]) => [x - ax + sx, y - ay + sy]);
        if (cs.every(([x, y]) => x >= 0 && y >= 0 && x < W && y < H && !cells[y * W + x])) {
          cs.forEach(([x, y]) => (cells[y * W + x] = true)); piecesLeft[i] = null; placed.push({ id, cells: cs });
          rec(); placed.pop(); piecesLeft[i] = id; cs.forEach(([x, y]) => (cells[y * W + x] = false));
        } } }
  };
  rec(); return { ok: count > 0, count, sols };
}

// ---- Coins ----
export function coinSets(coins, sum) {
  const out = []; const rec = (i, left, cur) => { if (left === 0) { out.push(cur.slice()); return; } if (i >= coins.length || left < 0) return; cur.push(i); rec(i + 1, left - coins[i], cur); cur.pop(); rec(i + 1, left, cur); };
  rec(0, sum, []); const uniq = new Set(out.map((s) => s.map((i) => coins[i]).sort((a, b) => b - a).join('+')));
  return { count: out.length, distinct: [...uniq] };
}

// ---- Checkers for stored solutions (the same rules the UI must apply) ----
export function rodsCheck(d, starts) {
  const use = {}; for (const l of Object.keys(d.lanes)) use[l] = Array(d.T).fill(0);
  for (const t of d.trays) { const st = starts[t.id]; if (!st || st.length !== t.stages.length) return false; let prevEnd = 0;
    for (let k = 0; k < t.stages.length; k++) { const s = st[k], dur = t.stages[k].dur; if (!Number.isInteger(s) || s < prevEnd || s + dur > d.T) return false; for (let b = s; b < s + dur; b++) use[t.stages[k].lane][b]++; prevEnd = s + dur; } }
  return Object.entries(use).every(([l, arr]) => arr.every((n) => n <= d.lanes[l]));
}
export function sharePieces(items, cutSpec) {
  const pcs = [];
  cutSpec.forEach((c) => {
    const ii = c.item;
    if (items[ii] === 'roll') { const sizes = c.halve === 0 ? [16] : c.halve === 1 ? [8, 8] : c.halve === 2 ? [8, 4, 4] : [4, 4, 4, 4]; sizes.forEach((s, k) => pcs.push({ id: `${ii}.${k}`, s })); return; }
    const angles = new Set(); (c.creases || []).forEach((a) => { angles.add(a); angles.add(a + 4); });
    const A = [...angles].sort((x, y) => x - y); const sectors = A.length ? A.map((a, k) => ((k + 1 < A.length ? A[k + 1] : A[0] + 8) - a) * 2) : [16];
    sectors.forEach((s, k) => { if (c.side) { pcs.push({ id: `${ii}.${k}.t`, s: s / 2 }); pcs.push({ id: `${ii}.${k}.b`, s: s / 2 }); } else pcs.push({ id: `${ii}.${k}`, s }); });
  });
  return pcs;
}
export function shareCheck(d, sol) {
  const pcs = sharePieces(d.items, sol.cutSpec); const byId = Object.fromEntries(pcs.map((p) => [p.id, p.s]));
  const target = (d.items.length * 16) / d.plates.length; const seen = new Set();
  const cuts = sol.cutSpec.reduce((n, c) => n + (c.halve != null ? c.halve : (c.creases || []).length + (c.side ? 1 : 0)), 0);
  if (d.strokes != null && cuts > d.strokes) return false;
  if (sol.assign.length !== d.plates.length) return false;
  for (const plate of sol.assign) { let sum = 0; for (const id of plate) { if (!(id in byId) || seen.has(id)) return false; seen.add(id); sum += byId[id]; } if (sum !== target) return false; }
  return seen.size === pcs.length;
}
export function trayCheck(d, groups) {
  const area = (d.W * d.H) / d.kids.length; const seen = new Set(); const cher = new Set((d.cherries || []).map(([x, y]) => y * d.W + x));
  if (groups.length !== d.kids.length) return false;
  for (const g of groups) { if (g.length !== area) return false; let ch = 0; for (const c of g) { if (seen.has(c)) return false; seen.add(c); if (cher.has(c)) ch++; }
    if (d.cherries && ch !== 1) return false;
    // connected
    const set = new Set(g); const q = [g[0]]; const vis = new Set(q); while (q.length) { const c = q.pop(); const x = c % d.W, y = (c / d.W) | 0; for (const n of [x > 0 && c - 1, x < d.W - 1 && c + 1, y > 0 && c - d.W, y < d.H - 1 && c + d.W]) if (n !== false && set.has(n) && !vis.has(n)) { vis.add(n); q.push(n); } }
    if (vis.size !== g.length) return false; }
  return seen.size === d.W * d.H;
}
export function cuttersCheck(d, placed) {
  const cov = new Set(); const need = d.pieces.slice().sort().join(',');
  if (placed.map((p) => p.id).sort().join(',') !== need) return false;
  for (const p of placed) { const orients = []; // the placed cells must be one of the shape's orientations
    const base = SHAPES[p.id]; const norm = (cells) => { const mx = Math.min(...cells.map((c) => c[0])), my = Math.min(...cells.map((c) => c[1])); return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]).map((c) => c.join(',')).join(';'); };
    let cur = base; const ok = new Set(); for (let f = 0; f < 2; f++) { for (let r = 0; r < 4; r++) { ok.add(norm(cur)); cur = cur.map(([x, y]) => [-y, x]); } cur = cur.map(([x, y]) => [-x, y]); }
    if (!ok.has(norm(p.cells))) return false;
    for (const [x, y] of p.cells) { if (x < 0 || y < 0 || x >= d.W || y >= d.H) return false; const k = y * d.W + x; if (cov.has(k)) return false; cov.add(k); } }
  return cov.size === d.W * d.H;
}
export function coinsCheck(d, setStr) {
  const parts = String(setStr).split('+').map(Number); const pool = (d.mode === 'exact' ? d.purse : d.till).slice();
  for (const v of parts) { const i = pool.indexOf(v); if (i < 0) return false; pool.splice(i, 1); }
  const sum = parts.reduce((a, b) => a + b, 0); return d.mode === 'exact' ? sum === d.price : d.price + sum === d.paid;
}
