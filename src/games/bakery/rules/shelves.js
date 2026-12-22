// The warm corner (puzzle 2.2): every temperature defines the dough's state, so moving a bowl always updates it.
import { clone, REFUSED } from './util.js';

export const init = () => ({ map: {} });

export function bowlState(bowl, T) {
  if (bowl.id === 'pastry') {
    if (T > 24) return 'melt';
    if (T > bowl.max) return 'soft';
    return 'firm';
  }
  if (T > 48) return 'stopped';
  if (T < bowl.min - 10) return 'asleep';
  if (T < bowl.min) return 'sluggish';
  if (T <= bowl.max) return 'awake';
  return 'fast';
}
const ok = (bowl, T) => T >= bowl.min && T <= bowl.max;
const slotOf = (d, id) => d.slots.find((s) => s.id === id);
const bowlOf = (d, id) => d.bowls.find((b) => b.id === id);

export function stateOf(d, s, bowlId) {
  const slot = slotOf(d, s.map[bowlId]);
  return slot ? bowlState(bowlOf(d, bowlId), slot.temp) : null;
}
export const solved = (d, s) => d.bowls.every((b) => { const sl = slotOf(d, s.map[b.id]); return sl && ok(b, sl.temp); });

export function apply(d, s, a) {
  const t = clone(s);
  if (a.t === 'put') {
    const b = bowlOf(d, a.bowl);
    const slot = slotOf(d, a.slot);
    if (!b || !slot) return REFUSED();
    const old = t.map[a.bowl] ?? null;
    if (old === a.slot) return REFUSED();
    const occupant = Object.keys(t.map).find((k) => t.map[k] === a.slot);
    const wasStopped = old && b.id !== 'pastry' && slotOf(d, old).temp > 48;
    if (occupant) { if (old) t.map[occupant] = old; else delete t.map[occupant]; }
    t.map[a.bowl] = a.slot;
    const fx = { put: a.bowl, state: bowlState(b, slot.temp), swapped: occupant || null };
    if (wasStopped && slot.temp <= 48) fx.mend = a.bowl;
    return { ok: true, s: t, fx };
  }
  if (a.t === 'take') {
    if (!(a.bowl in t.map)) return REFUSED();
    delete t.map[a.bowl];
    return { ok: true, s: t, fx: { taken: a.bowl } };
  }
  return REFUSED();
}

export function allSolutions(d) {
  const out = [];
  const rec = (i, used, cur) => {
    if (i === d.bowls.length) { out.push({ ...cur }); return; }
    for (const sl of d.slots) if (!used.has(sl.id) && ok(d.bowls[i], sl.temp)) { used.add(sl.id); cur[d.bowls[i].id] = sl.id; rec(i + 1, used, cur); used.delete(sl.id); }
  };
  rec(0, new Set(), {});
  return out;
}

export function plan(d, s) {
  const sols = allSolutions(d);
  let best = null;
  let bestCost = 1e9;
  sols.forEach((sol) => {
    const wrong = d.bowls.filter((b) => s.map[b.id] !== sol[b.id]);
    if (wrong.length < bestCost) { bestCost = wrong.length; best = sol; }
  });
  if (!best) return null;
  return d.bowls.filter((b) => s.map[b.id] !== best[b.id]).map((b) => ({ t: 'put', bowl: b.id, slot: best[b.id] }));
}
export const encode = (d, s) => ({ ...s.map });
export function replay(d, sol) {
  if (!sol || typeof sol !== 'object') return null;
  let s = init();
  for (const b of d.bowls) {
    if (typeof sol[b.id] !== 'string') return null;
    const r = apply(d, s, { t: 'put', bowl: b.id, slot: sol[b.id] });
    if (!r.ok) return null;
    s = r.s;
  }
  return solved(d, s) ? s : null;
}
export function sanitize(d, raw) {
  if (!raw || typeof raw.map !== 'object' || !raw.map) return null;
  const s = init();
  const used = new Set();
  for (const b of d.bowls) {
    const v = raw.map[b.id];
    if (v == null) continue;
    if (!slotOf(d, v) || used.has(v)) return null;
    used.add(v);
    s.map[b.id] = v;
  }
  return s;
}
