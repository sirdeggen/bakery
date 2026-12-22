// Saving: one storage key, a versioned payload, and a sanitiser that never throws (DESIGN 8).
import { BY_ID, replaySolution, sanitizeState, initState } from './rules/index.js';
import { CAST } from '../../cast.js';

const SAVE_KEY = 'sparkle-bakery';
export const VERSION = 2;
const AT = ['opening', 'intro', 'puzzle', 'bake', 'choice', 'mend', 'rest', 'done'];
const ENDINGS = [null, 'table', 'whole'];
const MAX_SIZE = 400000;

export const CHOICE_PAIRS = {
  1: ['mommy', 'hugh'], 2: ['daddy', 'olivia'], 3: ['bella', 'luke'], 4: ['mia', 'olivia'],
};

export function freshSave() {
  return {
    v: VERSION,
    story: { started: false, ch: 1, at: 'opening', puzzle: null, ending: null },
    solved: {},
    served: {},
    choices: {},
    run: null,
    free: { cakes: [], draft: null, nextId: 1 },
    prefs: { voice: true, sound: true },
    legacy: { loaves: 0 },
  };
}

const whole = (v, fallback, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : fallback);
const plain = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

export function cleanOp(o) {
  if (!o || typeof o !== 'object') return null;
  const types = ['glaze', 'pipe', 'rosette', 'dot', 'sprinkle', 'topper'];
  if (!types.includes(o.t)) return null;
  const op = { t: o.t, c: whole(o.c, 0, 5), s: whole(o.s, 0, 1) === 1 ? 1 : 0, a: whole(o.a, 0, 359), r: whole(o.r, 0, 100) };
  if (o.w != null) op.w = whole(o.w, 1, 2);
  if (o.k != null) op.k = whole(o.k, 0, 7);
  if (Array.isArray(o.p)) op.p = o.p.slice(0, 80).map((q) => (Array.isArray(q) ? [whole(Math.round(q[0]), 0, 359), whole(Math.round(q[1]), 0, 100)] : [0, 0]));
  return op;
}
export function cleanCake(c, fallbackId) {
  if (!c || typeof c !== 'object') return null;
  const bases = ['round', 'tall', 'square', 'cupcake'];
  const sponges = ['vanilla', 'cocoa', 'strawberry'];
  return {
    id: whole(c.id, fallbackId, 1e6),
    base: bases.includes(c.base) ? c.base : 'round',
    sponge: sponges.includes(c.sponge) ? c.sponge : 'vanilla',
    ops: (Array.isArray(c.ops) ? c.ops : []).slice(0, 160).map(cleanOp).filter(Boolean),
  };
}

function migrateV1(data) {
  const out = freshSave();
  const progress = data && typeof data.progress === 'object' && data.progress ? data.progress : data;
  const sold = plain(progress?.sold);
  const n = ['loaf', 'muffin', 'roll'].reduce((t, k) => t + (Number.isFinite(+sold[k]) ? Math.max(0, +sold[k]) : 0), 0);
  out.legacy.loaves = Math.min(4, Math.floor(n / 3));
  return out;
}

/** Turn anything into a complete, valid save. Never throws. */
export function parseSave(raw) {
  try {
    let data = raw;
    if (typeof raw === 'string') {
      try { data = JSON.parse(raw); } catch { return freshSave(); }
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return freshSave();
    const v = Number(data.v);
    if (!(v >= 2)) return migrateV1(data);
    const out = freshSave();
    const st = plain(data.story);
    out.story = {
      started: st.started === true,
      ch: whole(st.ch, 1, 5) || 1,
      at: AT.includes(st.at) ? st.at : 'opening',
      puzzle: typeof st.puzzle === 'string' && BY_ID[st.puzzle] ? st.puzzle : null,
      ending: ENDINGS.includes(st.ending) ? st.ending : null,
    };
    // solutions are replayed through the puzzle's own rules; one that fails is dropped
    const solved = plain(data.solved);
    Object.keys(solved).forEach((id) => {
      if (!BY_ID[id]) return;
      if (replaySolution(id, solved[id])) out.solved[id] = solved[id];
    });
    const served = plain(data.served);
    Object.keys(served).forEach((ch) => {
      const pair = CHOICE_PAIRS[ch] || (ch === '5' ? ['tristan'] : null);
      if (!pair || !Array.isArray(served[ch])) return;
      const ids = [...new Set(served[ch].filter((id) => pair.includes(id)))];
      if (ids.length) out.served[ch] = ids;
    });
    const choices = plain(data.choices);
    Object.keys(choices).forEach((ch) => {
      const pair = CHOICE_PAIRS[ch];
      if (pair && pair.includes(choices[ch])) out.choices[ch] = choices[ch];
      if (ch === '5' && ['table', 'lane'].includes(choices[ch])) out.choices[ch] = choices[ch];
    });
    const run = plain(data.run);
    if (typeof run.id === 'string' && BY_ID[run.id]) {
      const state = sanitizeState(run.id, run.state);
      if (state) out.run = { id: run.id, state, acts: Array.isArray(run.acts) ? run.acts.slice(0, 400).filter((a) => a && typeof a === 'object') : [], ...(run.done === true ? { done: true } : {}) };
    }
    const free = plain(data.free);
    let id = 1;
    out.free.cakes = (Array.isArray(free.cakes) ? free.cakes : []).slice(-24).map((c) => cleanCake(c, id++)).filter(Boolean);
    out.free.draft = free.draft ? cleanCake(free.draft, 0) : null;
    out.free.nextId = Math.max(whole(free.nextId, 1, 1e6), ...out.free.cakes.map((c) => c.id + 1), 1);
    const prefs = plain(data.prefs);
    out.prefs = { voice: prefs.voice !== false, sound: prefs.sound !== false };
    out.legacy = { loaves: whole(plain(data.legacy).loaves, 0, 4) };
    return out;
  } catch {
    return freshSave();
  }
}

export function loadSession(storage) {
  try {
    return parseSave((storage ?? globalThis.localStorage)?.getItem(SAVE_KEY) ?? null);
  } catch {
    return freshSave();
  }
}

export function serialise(save) {
  let text = JSON.stringify(save);
  if (text.length > MAX_SIZE) {
    const s = { ...save, free: { ...save.free, draft: null } };
    while (JSON.stringify(s).length > MAX_SIZE && s.free.cakes.length) s.free = { ...s.free, cakes: s.free.cakes.slice(1) };
    text = JSON.stringify(s);
  }
  return text;
}

export function saveSession(save, storage) {
  try {
    (storage ?? globalThis.localStorage)?.setItem(SAVE_KEY, serialise(save));
    return true;
  } catch {
    return false;
  }
}

/** A throttled writer: one write per 250 ms with a trailing write, and a flush when the page hides. */
export function createSaver(getSave, { storage = null, delay = 250 } = {}) {
  let timer = null;
  let dirty = false;
  let writes = 0;
  const st = () => storage ?? (() => { try { return globalThis.localStorage; } catch { return null; } })();
  const write = () => {
    timer = null;
    if (!dirty) return;
    dirty = false;
    writes += 1;
    saveSession(getSave(), st());
  };
  const flush = () => { if (timer) clearTimeout(timer); write(); };
  const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
  const hasDoc = typeof document !== 'undefined';
  if (hasDoc) {
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
  }
  return {
    touch() {
      dirty = true;
      if (!timer) timer = setTimeout(write, delay);
    },
    flush,
    get pending() { return dirty; },
    get writes() { return writes; },
    destroy() {
      flush();
      if (hasDoc) {
        document.removeEventListener('visibilitychange', onHide);
        window.removeEventListener('pagehide', flush);
      }
    },
  };
}

export { SAVE_KEY as _KEY };
