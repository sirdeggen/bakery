// Knife and plates (puzzles 3.1, 3.3, 3.4, 3.5). Pieces are measured in sixteenths of one item.
// A round item is eight 45-degree cells (a bit mask); a cut along a crease splits every piece lying on the board.
import { clone, REFUSED } from './util.js';
import { sharePieces } from '../solvers/solvers.js';

export const ROUND = new Set(['loaf', 'pie', 'cake']);
const FULL = 255;
const pop = (m) => { let n = 0; for (let i = 0; i < 8; i++) if (m & (1 << i)) n++; return n; };
export const cellsOf = (m) => [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => m & (1 << i));
const maskOfRange = (a, len) => { let m = 0; for (let i = 0; i < len; i++) m |= 1 << ((a + i) % 8); return m; };
export const idOf = (item, mask, layer) => `${item}:${mask}:${layer}`;

export function target(d) { return (d.items.length * 16) / d.plates.length; }

export function init(d) {
  const pcs = d.items.map((kind, i) => (ROUND.has(kind)
    ? { id: idOf(i, FULL, 'x'), item: i, kind, mask: FULL, layer: 'x', units: 16, plate: -1 }
    : { id: `${i}:r`, item: i, kind, mask: 0, layer: 'x', units: 16, plate: -1 }));
  return { pcs, used: 0, log: [] };
}

/** Split a mask into maximal runs of neighbouring cells (circular). */
function runs(m) {
  if (m === FULL) return [FULL];
  const out = [];
  const seen = new Set();
  for (let i = 0; i < 8; i++) {
    if (!(m & (1 << i)) || seen.has(i)) continue;
    // go back to the start of the run
    let a = i;
    while (m & (1 << ((a + 7) % 8)) && ((a + 7) % 8) !== i) a = (a + 7) % 8;
    let r = 0;
    let c = a;
    while (m & (1 << c) && !seen.has(c)) { r |= 1 << c; seen.add(c); c = (c + 1) % 8; }
    out.push(r);
  }
  return out;
}

const unitsOf = (mask, layer) => pop(mask) * (layer === 'x' ? 2 : 1);

export function limit(d) { return d.strokes ?? null; }
export const strokesLeft = (d, s) => (d.strokes == null ? null : Math.max(0, d.strokes - s.used));

export function apply(d, s, a) {
  const t = clone(s);
  const stroke = (action) => {
    if (d.strokes != null && t.used + 1 > d.strokes) return false;
    t.used += 1;
    t.log.push(action);
    return true;
  };
  if (a.t === 'cut') {
    const kind = d.items[a.item];
    if (!ROUND.has(kind) || a.c < 0 || a.c > 3) return REFUSED();
    const halfA = maskOfRange(a.c, 4);
    const halfB = FULL & ~halfA;
    const next = [];
    let split = false;
    t.pcs.forEach((p) => {
      if (p.item !== a.item || p.plate !== -1 || p.mask === 0) { next.push(p); return; }
      const parts = [...runs(p.mask & halfA), ...runs(p.mask & halfB)];
      if (parts.length < 2) { next.push(p); return; }
      split = true;
      parts.forEach((m) => next.push({ ...p, id: idOf(p.item, m, p.layer), mask: m, units: unitsOf(m, p.layer) }));
    });
    if (!split) return REFUSED('nothing');
    if (!stroke(['c', a.item, a.c])) return REFUSED('limit');
    t.pcs = next;
    return { ok: true, s: t, fx: { cut: a.item, c: a.c } };
  }
  if (a.t === 'side') {
    const next = [];
    let split = false;
    t.pcs.forEach((p) => {
      if (d.items[p.item] !== 'cake' || p.plate !== -1 || p.layer !== 'x') { next.push(p); return; }
      split = true;
      ['t', 'b'].forEach((l) => next.push({ ...p, id: idOf(p.item, p.mask, l), layer: l, units: unitsOf(p.mask, l) }));
    });
    if (!split) return REFUSED('nothing');
    if (!stroke(['s'])) return REFUSED('limit');
    t.pcs = next;
    return { ok: true, s: t, fx: { side: true } };
  }
  if (a.t === 'halve') {
    const i = t.pcs.findIndex((p) => p.id === a.id);
    const p = t.pcs[i];
    if (!p || p.kind !== 'roll' && ROUND.has(p.kind)) return REFUSED();
    if (p.plate !== -1 || p.units < 4) return REFUSED();
    if (!stroke(['h', a.id])) return REFUSED('limit');
    const half = p.units / 2;
    t.pcs.splice(i, 1, { ...p, id: `${p.id}0`, units: half }, { ...p, id: `${p.id}1`, units: half });
    return { ok: true, s: t, fx: { halve: a.id } };
  }
  if (a.t === 'give') {
    const p = t.pcs.find((q) => q.id === a.id);
    if (!p || a.plate < -1 || a.plate >= d.plates.length || p.plate === a.plate) return REFUSED();
    p.plate = a.plate;
    t.log = t.log.filter((e) => !(e[0] === 'g' && e[1] === a.id));
    t.log.push(['g', a.id, a.plate]);
    return { ok: true, s: t, fx: { give: a.id, plate: a.plate } };
  }
  return REFUSED();
}

export function sums(d, s) {
  const out = d.plates.map(() => 0);
  s.pcs.forEach((p) => { if (p.plate >= 0) out[p.plate] += p.units; });
  return out;
}
export const onBoard = (s) => s.pcs.filter((p) => p.plate === -1);
export function solved(d, s) {
  if (onBoard(s).length) return false;
  const tg = target(d);
  return sums(d, s).every((v) => v === tg);
}

// ---- planning ----
function partition(pieces, plates, tgt, fixed) {
  const bins = fixed.slice();
  const ps = pieces.slice().sort((a, b) => b.units - a.units);
  const asg = [];
  const rec = (i) => {
    if (i === ps.length) return bins.every((b) => b === tgt);
    const seen = new Set();
    for (let k = 0; k < plates; k++) {
      if (bins[k] + ps[i].units > tgt || seen.has(bins[k])) continue;
      seen.add(bins[k]);
      bins[k] += ps[i].units; asg.push([ps[i].id, k]);
      if (rec(i + 1)) return true;
      asg.pop(); bins[k] -= ps[i].units;
    }
    return false;
  };
  return rec(0) ? asg.slice() : null;
}

function cutMoves(d, s) {
  const out = [];
  d.items.forEach((kind, i) => {
    if (ROUND.has(kind)) for (let c = 0; c < 4; c++) out.push({ t: 'cut', item: i, c });
  });
  if (d.items.includes('cake')) out.push({ t: 'side' });
  s.pcs.forEach((p) => { if (p.kind === 'roll' && p.plate === -1 && p.units >= 4) out.push({ t: 'halve', id: p.id }); });
  return out;
}

const planCache = new Map();
export function plan(d, s) {
  const tg = target(d);
  const key = (u) => u.pcs.map((p) => `${p.id}@${p.plate}`).sort().join(',');
  const fixedOf = (u) => { const f = d.plates.map(() => 0); u.pcs.forEach((p) => { if (p.plate >= 0) f[p.plate] += p.units; }); return f; };
  const tryAssign = (u) => {
    const f = fixedOf(u);
    if (f.some((v) => v > tg)) return null;
    return partition(onBoard(u), d.plates.length, tg, f);
  };
  let frontier = [{ u: s, path: [] }];
  const seen = new Set([key(s)]);
  let nodes = 0;
  for (let depth = 0; depth <= 6; depth++) {
    for (const { u, path } of frontier) {
      const asg = tryAssign(u);
      if (asg) {
        const give = asg.map(([id, plate]) => ({ t: 'give', id, plate }));
        return [...path, ...give];
      }
    }
    const next = [];
    for (const { u, path } of frontier) {
      for (const m of cutMoves(d, u)) {
        const r = apply(d, u, m);
        if (!r.ok) continue;
        const k = key(r.s);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push({ u: r.s, path: [...path, m] });
        if (++nodes > 40000) return null;
      }
    }
    frontier = next;
    if (!frontier.length) break;
  }
  return null;
}

export const encode = (d, s) => s.log.map((e) => e.slice());
export function applyLog(d, log) {
  let s = init(d);
  for (const e of log) {
    let a = null;
    if (e[0] === 'c') a = { t: 'cut', item: e[1], c: e[2] };
    else if (e[0] === 's') a = { t: 'side' };
    else if (e[0] === 'h') a = { t: 'halve', id: e[1] };
    else if (e[0] === 'g') a = { t: 'give', id: e[1], plate: e[2] };
    if (!a) return null;
    const r = apply(d, s, a);
    if (!r.ok) return null;
    s = r.s;
  }
  return s;
}
/** Translate the reference format ({cutSpec, assign}) into my action list. */
export function fromReference(d, sol) {
  const acts = [];
  const ids = {};
  sol.cutSpec.forEach((c) => {
    const ii = c.item;
    if (d.items[ii] === 'roll') {
      const names = c.halve === 0 ? [''] : c.halve === 1 ? ['0', '1'] : c.halve === 2 ? ['0', '10', '11'] : ['00', '01', '10', '11'];
      if (c.halve >= 1) acts.push({ t: 'halve', id: `${ii}:r` });
      if (c.halve === 2) acts.push({ t: 'halve', id: `${ii}:r1` });
      if (c.halve === 3) { acts.push({ t: 'halve', id: `${ii}:r0` }, { t: 'halve', id: `${ii}:r1` }); }
      names.forEach((n, k) => (ids[`${ii}.${k}`] = `${ii}:r${n}`));
      return;
    }
    (c.creases || []).forEach((cr) => acts.push({ t: 'cut', item: ii, c: cr }));
    if (c.side) acts.push({ t: 'side' });
    const angles = new Set();
    (c.creases || []).forEach((a) => { angles.add(a); angles.add(a + 4); });
    const A = [...angles].sort((x, y) => x - y);
    const secs = A.length ? A.map((a, k) => ({ a, len: (k + 1 < A.length ? A[k + 1] : A[0] + 8) - a })) : [{ a: 0, len: 8 }];
    secs.forEach((sc, k) => {
      const m = maskOfRange(sc.a, sc.len);
      if (c.side) { ids[`${ii}.${k}.t`] = idOf(ii, m, 't'); ids[`${ii}.${k}.b`] = idOf(ii, m, 'b'); } else ids[`${ii}.${k}`] = idOf(ii, m, 'x');
    });
  });
  sol.assign.forEach((plate, pi) => plate.forEach((rid) => acts.push({ t: 'give', id: ids[rid], plate: pi })));
  return acts;
}
export function replay(d, sol) {
  if (!sol) return null;
  let s;
  if (Array.isArray(sol)) s = applyLog(d, sol);
  else if (sol.cutSpec) {
    s = init(d);
    for (const a of fromReference(d, sol)) { const r = apply(d, s, a); if (!r.ok) return null; s = r.s; }
  } else return null;
  return s && solved(d, s) ? s : null;
}
export function sanitize(d, raw) {
  if (!raw || !Array.isArray(raw.log) || raw.log.length > 160) return null;
  return applyLog(d, raw.log.filter((e) => Array.isArray(e)));
}
export { sharePieces };
