// The recipe in order (puzzle 2.1): cards placed on a strip, each needing what came before.
import { clone, REFUSED } from './util.js';

export const init = () => ({ order: [] });
export const solved = (d, s) => s.order.length === d.cards.length;
const card = (d, id) => d.cards.find((c) => c.id === id);

/** The first missing need of a card names the tip (yeast, flour, knead, rise, shape, oven). */
export function apply(d, s, a) {
  const t = clone(s);
  if (a.t === 'place') {
    const c = card(d, a.id);
    if (!c || t.order.includes(a.id)) return REFUSED();
    const miss = c.needs.find((n) => !t.order.includes(n));
    if (miss) return REFUSED(miss, { card: a.id, miss });
    t.order.push(a.id);
    return { ok: true, s: t, fx: { placed: a.id, at: t.order.length - 1 } };
  }
  if (a.t === 'take') {
    if (!t.order.length) return REFUSED();
    const id = t.order.pop();
    return { ok: true, s: t, fx: { taken: id } };
  }
  return REFUSED();
}

export function plan(d, s) {
  const placed = new Set(s.order);
  const out = [];
  const left = d.cards.filter((c) => !placed.has(c.id));
  while (left.length) {
    const i = left.findIndex((c) => c.needs.every((n) => placed.has(n)));
    if (i < 0) return null;
    const [c] = left.splice(i, 1);
    placed.add(c.id);
    out.push({ t: 'place', id: c.id });
  }
  return out;
}
export const encode = (d, s) => s.order.slice();
export function replay(d, sol) {
  if (!Array.isArray(sol)) return null;
  let s = init();
  for (const id of sol) {
    const r = apply(d, s, { t: 'place', id });
    if (!r.ok) return null;
    s = r.s;
  }
  return solved(d, s) ? s : null;
}
export function sanitize(d, raw) {
  if (!raw || !Array.isArray(raw.order)) return null;
  let s = init();
  for (const id of raw.order) {
    if (typeof id !== 'string') return null;
    const r = apply(d, s, { t: 'place', id });
    if (!r.ok) return null;
    s = r.s;
  }
  return s;
}

/** What the mixing bowl shows after `n` steps: derived from the placed cards. */
export function doughStage(order) {
  const has = (id) => order.includes(id);
  if (has('bake')) return 'baked';
  if (has('shape')) return 'shaped';
  if (has('rise')) return 'risen';
  if (has('knead')) return 'kneaded';
  if (has('flour')) return 'dough';
  if (has('yeast')) return 'foam';
  return 'empty';
}
