import {
  GOODS,
  HELPERS,
  INGREDIENTS,
  OVEN_DEEP,
  PRICES,
  UPGRADES,
  VISITORS,
  emptyBag,
  emptyMix,
  freshHelpers,
  freshProgress,
  freshShop,
  freshUpgrades,
  itemCount,
  payFor,
} from './logic.js';

export const SAVE_KEY = 'sparkle-bakery';

const MAX_COUNT = 9999;
const VISITOR_IDS = new Set(VISITORS);

function whole(value, fallback = 0, max = MAX_COUNT) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(0, Math.floor(value)));
}

function plain(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function cleanCounts(raw, max = MAX_COUNT) {
  const counts = emptyBag();
  const data = plain(raw) || {};
  for (const good of GOODS) counts[good] = whole(data[good], 0, max);
  return counts;
}

function cleanHelpers(raw) {
  const helpers = freshHelpers();
  const data = plain(raw) || {};
  for (const item of HELPERS) {
    if (data[item.step] === item.id) helpers[item.step] = item.id;
  }
  return helpers;
}

function cleanProgress(raw) {
  const base = freshProgress();
  const data = plain(raw) || {};
  const upgrades = freshUpgrades();
  const stored = plain(data.upgrades) || {};
  for (const item of UPGRADES) upgrades[item.id] = stored[item.id] === true;
  const price = Number(data.price);
  return {
    coins: whole(data.coins),
    price: PRICES.includes(price) ? price : base.price,
    upgrades,
    helpers: cleanHelpers(data.helpers),
    days: whole(data.days),
    sold: cleanCounts(data.sold),
    spent: whole(data.spent),
  };
}

function cleanOrder(raw) {
  const data = plain(raw);
  if (!data || !VISITOR_IDS.has(data.id)) return null;
  const counts = cleanCounts(data.counts, 3);
  if (itemCount({ counts }) < 1) return null;
  return { id: data.id, counts };
}

function cleanActive(raw) {
  const data = plain(raw);
  if (!data || !GOODS.includes(data.good)) return null;
  const mix = emptyMix();
  const stored = plain(data.mix) || {};
  for (const key of INGREDIENTS) mix[key] = whole(stored[key], 0, 4);
  return { good: data.good, mix, shaped: data.shaped === true };
}

function cleanOven(raw) {
  const data = plain(raw);
  if (!data || !GOODS.includes(data.good)) return { good: null, stage: 0 };
  const stage = whole(data.stage, 0, OVEN_DEEP);
  if (stage < 1) return { good: null, stage: 0 };
  return { good: data.good, stage };
}

function cleanShop(raw, progress) {
  const data = plain(raw);
  if (!data || data.open !== true) return null;
  const order = cleanOrder(data.order);
  const queue = [];
  if (order && Array.isArray(data.queue)) {
    for (const good of data.queue) {
      if (GOODS.includes(good) && queue.length < 6) queue.push(good);
    }
  }
  const ovensRaw = Array.isArray(data.ovens) ? data.ovens : [];
  const cooling = [];
  if (order && Array.isArray(data.cooling)) {
    for (const item of data.cooling) {
      const piece = plain(item);
      if (piece && GOODS.includes(piece.good) && cooling.length < 6) {
        cooling.push({ good: piece.good, tone: piece.tone === 'golden' ? 'golden' : 'pale' });
      }
    }
  }
  const todayRaw = plain(data.today) || {};
  const today = {
    loaf: whole(todayRaw.loaf),
    muffin: whole(todayRaw.muffin),
    roll: whole(todayRaw.roll),
    earned: whole(todayRaw.earned),
    spentStart: whole(todayRaw.spentStart),
  };
  const due = order ? whole(data.due, payFor(progress.price, order), 20) : 0;
  const taken = order ? Math.min(due, whole(data.taken, 0, 20)) : 0;
  return {
    open: true,
    seed: whole(data.seed, 1, 9999),
    wait: order ? 0 : whole(data.wait, 0, 20),
    order,
    queue,
    active: order ? cleanActive(data.active) : null,
    ovens: order
      ? [cleanOven(ovensRaw[0]), cleanOven(ovensRaw[1])]
      : freshShop().ovens,
    cooling,
    bag: order ? cleanCounts(data.bag, 6) : emptyBag(),
    due: order ? Math.max(1, due) : 0,
    taken,
    today,
  };
}

function cleanLedger(raw) {
  const data = plain(raw);
  if (!data) return null;
  return {
    sold: cleanCounts(data.sold),
    earned: whole(data.earned),
    spent: whole(data.spent),
    box: whole(data.box),
  };
}

export function freshSession() {
  return { progress: freshProgress(), shop: null, ledger: null };
}

/** Junk, partial, and hostile saves become a calm shop. Known coins and upgrades stay. */
export function parseSave(raw) {
  const fresh = freshSession();
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return fresh;
    }
  }
  if (!plain(data)) return fresh;
  const progress = cleanProgress(data.progress && plain(data.progress) ? data.progress : data);
  const shop = cleanShop(data.shop, progress);
  return {
    progress,
    shop,
    ledger: shop ? null : cleanLedger(data.ledger),
  };
}

export function loadSession(store = globalThis.localStorage) {
  try {
    if (!store) return freshSession();
    return parseSave(store.getItem(SAVE_KEY));
  } catch {
    return freshSession();
  }
}

export function saveSession(session, store = globalThis.localStorage) {
  try {
    if (!store) return;
    const clean = parseSave(session);
    store.setItem(SAVE_KEY, JSON.stringify({ v: 1, ...clean }));
  } catch {
    // Private mode and a full disk still leave the shop playable.
  }
}
