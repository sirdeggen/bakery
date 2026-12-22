/**
 * Audrey's Bakery. A neighbor brings a picture card of loaves, muffins, and
 * maybe cinnamon rolls. Each good is mixed, shaped, baked until she likes the
 * color, and bagged. Then she counts the coins into the box.
 * Nothing burns, nothing is late, and the shop closes only when she says so.
 */

export const GOODS = ['loaf', 'muffin', 'roll'];
export const INGREDIENTS = ['flour', 'milk', 'cinnamon'];
export const PRICES = [1, 2, 3];
export const STEPS = ['mix', 'shape', 'oven', 'bag', 'pay'];

/** Pale, warm, golden, then a deeper gold that simply stays. It never burns. */
export const GOLDEN = 3;
export const OVEN_DEEP = 4;

export const VISITORS = ['mommy', 'daddy', 'olivia', 'bella', 'hugh', 'luke', 'tristan', 'mia'];

export const HELPERS = [
  { id: 'mia', step: 'mix', cost: 6 },
  { id: 'daddy', step: 'shape', cost: 8 },
  { id: 'mommy', step: 'oven', cost: 10 },
  { id: 'luke', step: 'bag', cost: 12 },
];

export const UPGRADES = [
  { id: 'window', cost: 6 },
  { id: 'bench', cost: 8 },
  { id: 'rolls', cost: 10 },
  { id: 'oven', cost: 14 },
];

export const TAP_SLOP = 24;

const RECIPE = {
  loaf: { flour: 2, milk: 1, cinnamon: 0 },
  muffin: { flour: 1, milk: 1, cinnamon: 0 },
  roll: { flour: 1, milk: 1, cinnamon: 1 },
};

export function canLose() {
  return false;
}

export function patience() {
  return 'waiting';
}

export function freshUpgrades() {
  return { window: false, bench: false, rolls: false, oven: false };
}

export function freshHelpers() {
  return { mix: null, shape: null, oven: null, bag: null };
}

export function emptyBag() {
  return { loaf: 0, muffin: 0, roll: 0 };
}

export function emptyMix() {
  return { flour: 0, milk: 0, cinnamon: 0 };
}

export function freshProgress() {
  return {
    coins: 0,
    price: 2,
    upgrades: freshUpgrades(),
    helpers: freshHelpers(),
    days: 0,
    sold: emptyBag(),
    spent: 0,
  };
}

export function freshShop() {
  return {
    open: false,
    seed: 1,
    wait: 0,
    order: null,
    queue: [],
    active: null,
    ovens: [{ good: null, stage: 0 }, { good: null, stage: 0 }],
    cooling: [],
    bag: emptyBag(),
    due: 0,
    taken: 0,
    today: { loaf: 0, muffin: 0, roll: 0, earned: 0, spentStart: 0 },
  };
}

export function goodsOpen(progress) {
  const list = ['loaf', 'muffin'];
  if (progress?.upgrades?.rolls) list.push('roll');
  return list;
}

export function ovenCount(progress) {
  return progress?.upgrades?.oven ? 2 : 1;
}

export function ovenSlots(shop, progress) {
  return (shop?.ovens || []).slice(0, ovenCount(progress));
}

/** Quiet pause between neighbors. A lower price brings the next one sooner. */
export function arrivalGap(progress) {
  const price = progress?.price;
  let gap = price === 1 ? 2 : price === 3 ? 5 : 3;
  if (progress?.upgrades?.window) gap -= 1;
  return Math.max(1, gap);
}

/** Picture of the street. More neighbors at a friendly price, fewer at a high one. */
export function neighborMarks(price) {
  if (price === 1) return 4;
  if (price === 3) return 2;
  return 3;
}

export function recipeFor(good) {
  return { ...emptyMix(), ...(RECIPE[good] || RECIPE.loaf) };
}

export function itemCount(order) {
  if (!order?.counts) return 0;
  return GOODS.reduce((sum, good) => sum + (order.counts[good] || 0), 0);
}

export function payFor(price, order) {
  const each = PRICES.includes(price) ? price : 2;
  return each * itemCount(order);
}

export function visitorPool(progress) {
  const hired = new Set(Object.values(progress?.helpers || {}).filter(Boolean));
  return VISITORS.filter((id) => !hired.has(id));
}

export function orderAt(progress, seed) {
  const n = ((Number(seed) % 3) + 3) % 3;
  const count = n + 1;
  const goods = goodsOpen(progress);
  const counts = emptyBag();
  for (let i = 0; i < count; i += 1) {
    const good = goods[(Number(seed) + i) % goods.length];
    counts[good] += 1;
  }
  const pool = visitorPool(progress);
  const id = pool[((Number(seed) % pool.length) + pool.length) % pool.length];
  return { id, counts };
}

export function expandOrder(order) {
  const list = [];
  for (const good of GOODS) {
    for (let i = 0; i < (order?.counts?.[good] || 0); i += 1) list.push(good);
  }
  return list;
}

export function cardSlots(order, bag) {
  const slots = [];
  const seen = emptyBag();
  for (const good of GOODS) {
    for (let i = 0; i < (order?.counts?.[good] || 0); i += 1) {
      const on = seen[good] < (bag?.[good] || 0);
      if (on) seen[good] += 1;
      slots.push({ good, on });
    }
  }
  return slots;
}

export function mixReady(mix, good) {
  const recipe = recipeFor(good);
  return INGREDIENTS.every((key) => (mix?.[key] || 0) === (recipe[key] || 0));
}

export function stillNeeded(mix, good) {
  const recipe = recipeFor(good);
  const out = {};
  for (const key of INGREDIENTS) out[key] = Math.max(0, (recipe[key] || 0) - (mix?.[key] || 0));
  return out;
}

export function workingGood(shop) {
  if (shop?.active?.good) return shop.active.good;
  if (shop?.queue?.length) return shop.queue[0];
  const baking = shop?.ovens?.find((oven) => oven.good);
  if (baking) return baking.good;
  if (shop?.cooling?.length) return shop.cooling[0].good;
  return 'loaf';
}

export function freeOven(shop, progress) {
  const slots = ovenSlots(shop, progress);
  for (let i = 0; i < slots.length; i += 1) {
    if (!slots[i].good) return i;
  }
  return -1;
}

export function canStart(shop, progress) {
  return Boolean(shop?.order) && !shop.active && shop.queue.length > 0 && freeOven(shop, progress) >= 0;
}

export function settled(shop, progress) {
  const slots = ovenSlots(shop, progress);
  return !shop?.active && !shop?.queue?.length && !shop?.cooling?.length && slots.every((oven) => !oven.good);
}

export function bagReady(shop, progress) {
  if (!shop?.order || !settled(shop, progress)) return false;
  return GOODS.every((good) => (shop.bag?.[good] || 0) >= (shop.order.counts[good] || 0));
}

/**
 * What her hands should do now. Bagging clears the counter before the next
 * dough, and a full oven means she watches the color.
 */
export function stepOf(shop, progress) {
  if (!shop?.open) return 'closed';
  if (!shop.order) return 'quiet';
  if (shop.cooling.length) return 'bag';
  if (shop.active && !mixReady(shop.active.mix, shop.active.good)) return 'mix';
  if (shop.active && !shop.active.shaped) return 'shape';
  if (shop.active?.shaped) return 'oven';
  const slots = ovenSlots(shop, progress);
  if (shop.queue.length && slots.some((oven) => !oven.good)) return 'mix';
  if (slots.some((oven) => oven.good)) return 'oven';
  if (bagReady(shop, progress)) return 'pay';
  return 'quiet';
}

/** A drag onto the right spot counts, a small tap counts, a cancelled finger does not. */
export function gestureAction({ moved = 0, over = false, cancelled = false } = {}) {
  if (cancelled) return 'none';
  if (over || moved < TAP_SLOP) return 'use';
  return 'none';
}

export function setPrice(progress, price) {
  const next = Number(price);
  if (!PRICES.includes(next)) return progress;
  return { ...progress, price: next };
}

export function arrive(progress, shop) {
  const seed = Number.isInteger(shop?.seed) ? shop.seed : 1;
  const order = orderAt(progress, seed);
  return {
    ...freshShop(),
    ...shop,
    open: true,
    order,
    queue: expandOrder(order),
    active: null,
    ovens: [{ good: null, stage: 0 }, { good: null, stage: 0 }],
    cooling: [],
    bag: emptyBag(),
    due: payFor(progress.price, order),
    taken: 0,
    wait: 0,
    seed: seed + 1,
    today: shop?.today || freshShop().today,
  };
}

export function openDay(progress, seed) {
  const shop = freshShop();
  shop.open = true;
  shop.seed = Number.isInteger(seed) ? seed : ((progress.days || 0) * 5 + 3) % 97;
  shop.today = { loaf: 0, muffin: 0, roll: 0, earned: 0, spentStart: progress.spent || 0 };
  return arrive(progress, shop);
}

/** One quiet beat. When the pause is over, a neighbor walks up. */
export function restTick(progress, shop) {
  if (!shop?.open || shop.order) return shop;
  const wait = (shop.wait || 0) + 1;
  if (wait < arrivalGap(progress)) return { ...shop, wait };
  return arrive(progress, { ...shop, wait });
}

export function startNext(shop, progress) {
  if (!canStart(shop, progress)) return { shop, result: 'waiting' };
  const [good, ...queue] = shop.queue;
  return {
    shop: {
      ...shop,
      queue,
      active: { good, mix: emptyMix(), shaped: false },
    },
    result: 'ok',
  };
}

export function addIngredient(shop, progress, ingredient) {
  if (!INGREDIENTS.includes(ingredient) || !shop?.order) return { shop, result: 'waiting' };
  let next = shop;
  if (!next.active) {
    const good = next.queue[0];
    if (!good || (recipeFor(good)[ingredient] || 0) <= 0) return { shop, result: 'waiting' };
    const started = startNext(next, progress);
    if (started.result !== 'ok') return { shop, result: 'waiting' };
    next = started.shop;
  }
  if (next.active.shaped) return { shop, result: 'waiting' };
  const recipe = recipeFor(next.active.good);
  const have = next.active.mix[ingredient] || 0;
  if (have >= (recipe[ingredient] || 0)) return { shop, result: 'waiting' };
  const mix = { ...next.active.mix, [ingredient]: have + 1 };
  return { shop: { ...next, active: { ...next.active, mix } }, result: 'ok' };
}

export function fillMix(shop, progress) {
  let next = shop;
  if (!next.active) {
    const started = startNext(next, progress);
    if (started.result !== 'ok') return { shop, result: 'waiting' };
    next = started.shop;
  }
  if (next.active.shaped) return { shop, result: 'waiting' };
  const recipe = recipeFor(next.active.good);
  const mix = emptyMix();
  for (const key of INGREDIENTS) mix[key] = recipe[key] || 0;
  return { shop: { ...next, active: { ...next.active, mix, shaped: false } }, result: 'ok' };
}

export function shape(shop) {
  if (!shop?.active || shop.active.shaped) return { shop, result: 'waiting' };
  if (!mixReady(shop.active.mix, shop.active.good)) return { shop, result: 'waiting' };
  return { shop: { ...shop, active: { ...shop.active, shaped: true } }, result: 'ok' };
}

export function putIn(shop, progress, ovenIndex = null) {
  if (!shop?.active?.shaped) return { shop, result: 'waiting' };
  const index = ovenIndex == null ? freeOven(shop, progress) : ovenIndex;
  if (!Number.isInteger(index) || index < 0 || index >= ovenCount(progress)) {
    return { shop, result: 'waiting' };
  }
  if (shop.ovens[index]?.good) return { shop, result: 'waiting' };
  const ovens = shop.ovens.map((oven, i) => (
    i === index ? { good: shop.active.good, stage: 1 } : { ...oven }
  ));
  return { shop: { ...shop, ovens, active: null }, result: 'ok' };
}

export function warm(shop) {
  const ovens = shop.ovens.map((oven) => {
    if (!oven.good || oven.stage >= OVEN_DEEP) return oven;
    return { good: oven.good, stage: oven.stage + 1 };
  });
  return { ...shop, ovens };
}

/** Any color she chooses is a good bake. Golden is only a look, not a test. */
export function takeOut(shop, index) {
  const oven = shop?.ovens?.[index];
  if (!oven?.good || oven.stage < 1) return { shop, result: 'waiting', tone: null };
  const ovens = shop.ovens.map((item, i) => (i === index ? { good: null, stage: 0 } : { ...item }));
  const tone = oven.stage >= GOLDEN ? 'golden' : 'pale';
  return {
    shop: { ...shop, ovens, cooling: [...shop.cooling, { good: oven.good, tone }] },
    result: 'out',
    tone,
  };
}

export function bagGood(shop) {
  if (!shop?.cooling?.length || !shop.order) return { shop, result: 'waiting' };
  let index = shop.cooling.findIndex((item) => (shop.bag[item.good] || 0) < (shop.order.counts[item.good] || 0));
  if (index < 0) index = 0;
  const first = shop.cooling[index];
  const cooling = shop.cooling.filter((_, i) => i !== index);
  const have = shop.bag[first.good] || 0;
  const need = shop.order.counts[first.good] || 0;
  if (have >= need) return { shop: { ...shop, cooling }, result: 'ok', good: first.good };
  const bag = { ...emptyBag(), ...shop.bag, [first.good]: have + 1 };
  return { shop: { ...shop, cooling, bag }, result: 'ok', good: first.good };
}

export function collectCoin(progress, shop) {
  const held = { progress, shop, result: 'waiting', done: false };
  if (!bagReady(shop, progress)) return held;
  if (shop.taken >= shop.due || shop.due <= 0) return held;
  const taken = shop.taken + 1;
  if (taken < shop.due) {
    return { progress, shop: { ...shop, taken }, result: 'ok', done: false };
  }
  const counts = shop.order.counts;
  const sold = emptyBag();
  for (const good of GOODS) sold[good] = (progress.sold?.[good] || 0) + (counts[good] || 0);
  const today = {
    loaf: (shop.today?.loaf || 0) + (counts.loaf || 0),
    muffin: (shop.today?.muffin || 0) + (counts.muffin || 0),
    roll: (shop.today?.roll || 0) + (counts.roll || 0),
    earned: (shop.today?.earned || 0) + shop.due,
    spentStart: shop.today?.spentStart || 0,
  };
  return {
    progress: { ...progress, coins: (progress.coins || 0) + shop.due, sold },
    shop: {
      ...shop,
      order: null,
      queue: [],
      active: null,
      ovens: [{ good: null, stage: 0 }, { good: null, stage: 0 }],
      cooling: [],
      bag: emptyBag(),
      due: 0,
      taken: 0,
      today,
      wait: 0,
    },
    result: 'paid',
    done: true,
  };
}

export function buyUpgrade(progress, id) {
  const item = UPGRADES.find((upgrade) => upgrade.id === id);
  if (!item || !progress?.upgrades) return { progress, result: 'waiting' };
  if (progress.upgrades[id]) return { progress, result: 'owned' };
  if (progress.coins < item.cost) return { progress, result: 'waiting' };
  return {
    progress: {
      ...progress,
      coins: progress.coins - item.cost,
      spent: (progress.spent || 0) + item.cost,
      upgrades: { ...progress.upgrades, [id]: true },
    },
    result: 'bought',
  };
}

export function hire(progress, id) {
  const item = HELPERS.find((helper) => helper.id === id);
  if (!item || !progress?.helpers) return { progress, result: 'waiting' };
  if (progress.helpers[item.step]) return { progress, result: 'owned' };
  if (progress.coins < item.cost) return { progress, result: 'waiting' };
  return {
    progress: {
      ...progress,
      coins: progress.coins - item.cost,
      spent: (progress.spent || 0) + item.cost,
      helpers: { ...progress.helpers, [item.step]: item.id },
    },
    result: 'hired',
  };
}

export function helperFor(progress, step) {
  return progress?.helpers?.[step] || null;
}

export function helperAction(progress, shop) {
  if (!shop?.order) return null;
  if (progress?.helpers?.oven) {
    const hot = ovenSlots(shop, progress).some((oven) => oven.good && oven.stage >= GOLDEN);
    if (hot) return 'take';
  }
  const step = stepOf(shop, progress);
  if (step === 'oven' && shop.active?.shaped && progress?.helpers?.oven) return 'put';
  if (step === 'mix' && progress?.helpers?.mix) return 'mix';
  if (step === 'shape' && progress?.helpers?.shape) return 'shape';
  if (step === 'bag' && progress?.helpers?.bag) return 'bag';
  return null;
}

export function applyHelper(progress, shop) {
  const action = helperAction(progress, shop);
  if (action === 'mix') return fillMix(shop, progress);
  if (action === 'shape') return shape(shop);
  if (action === 'bag') return bagGood(shop);
  if (action === 'put') return putIn(shop, progress);
  if (action === 'take') {
    const index = ovenSlots(shop, progress).findIndex((oven) => oven.good && oven.stage >= GOLDEN);
    if (index < 0) return { shop, result: 'waiting' };
    return takeOut(shop, index);
  }
  return { shop, result: 'waiting' };
}

/**
 * The day ends when she says so. Unfinished dough is set aside.
 * The ledger is only what she already sold and spent.
 */
export function closeShop(progress, shop) {
  const today = shop?.today;
  const ledger = {
    sold: {
      loaf: today?.loaf || 0,
      muffin: today?.muffin || 0,
      roll: today?.roll || 0,
    },
    earned: today?.earned || 0,
    spent: Math.max(0, (progress?.spent || 0) - (today?.spentStart || 0)),
    box: progress?.coins || 0,
  };
  return {
    progress: { ...progress, days: (progress?.days || 0) + 1 },
    shop: freshShop(),
    ledger,
  };
}
