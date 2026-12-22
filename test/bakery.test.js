import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CAST, SKIN } from '../src/cast.js';
import { personSvg } from '../src/games/bakery/art.js';
import { IPAD_VIEWS, MIN_TAP, controlBox } from '../src/games/bakery/layout.js';
import {
  GOLDEN,
  OVEN_DEEP,
  UPGRADES,
  addIngredient,
  applyHelper,
  arrivalGap,
  arrive,
  bagGood,
  bagReady,
  buyUpgrade,
  canLose,
  closeShop,
  collectCoin,
  fillMix,
  freshHelpers,
  freshProgress,
  freshShop,
  freshUpgrades,
  gestureAction,
  helperAction,
  hire,
  itemCount,
  neighborMarks,
  openDay,
  orderAt,
  ovenCount,
  payFor,
  putIn,
  restTick,
  setPrice,
  shape,
  stepOf,
  takeOut,
  warm,
} from '../src/games/bakery/logic.js';
import { mountGame } from '../src/games/bakery/play.js';
import { games } from '../src/games/registry.js';
import { freshSession, loadSession, parseSave, saveSession } from '../src/games/bakery/save.js';
import { markup } from '../src/games/bakery/view.js';

const rootDir = new URL('../src/games/bakery/', import.meta.url);
const gameSource = readFileSync(new URL('./game.js', rootDir), 'utf8');
const playSource = readFileSync(new URL('./play.js', rootDir), 'utf8');
const metaSource = readFileSync(new URL('./meta.js', rootDir), 'utf8');
const cssSource = readFileSync(new URL('./game.css', rootDir), 'utf8');

function memory() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

function withCoins(amount, extra = {}) {
  return {
    ...freshProgress(),
    ...extra,
    coins: amount,
    upgrades: extra.upgrades || freshUpgrades(),
    helpers: extra.helpers || freshHelpers(),
    sold: extra.sold || freshProgress().sold,
  };
}

/** Mix, shape, bake, and bag one whole order. Helpers may do their step. */
function finishOrder(progress, shop) {
  let guard = 0;
  while (shop.order && guard < 80) {
    const step = stepOf(shop, progress);
    const help = helperAction(progress, shop);
    if (help) {
      const out = applyHelper(progress, shop);
      assert.notEqual(out.result, 'waiting', help);
      shop = out.shop;
    } else if (step === 'mix') {
      const good = shop.active?.good || shop.queue[0];
      for (const key of ['flour', 'milk', 'cinnamon']) {
        const recipeCount = { loaf: { flour: 2, milk: 1, cinnamon: 0 }, muffin: { flour: 1, milk: 1, cinnamon: 0 }, roll: { flour: 1, milk: 1, cinnamon: 1 } }[good][key];
        for (let i = 0; i < recipeCount; i += 1) {
          const out = addIngredient(shop, progress, key);
          assert.equal(out.result, 'ok', `${good} ${key}`);
          shop = out.shop;
        }
      }
    } else if (step === 'shape') {
      const out = shape(shop);
      assert.equal(out.result, 'ok');
      shop = out.shop;
    } else if (step === 'oven' && shop.active?.shaped) {
      const out = putIn(shop, progress);
      assert.equal(out.result, 'ok');
      shop = out.shop;
    } else if (step === 'oven') {
      shop = warm(warm(warm(shop)));
      for (let i = 0; i < ovenCount(progress); i += 1) {
        if (shop.ovens[i].good) {
          const out = takeOut(shop, i);
          assert.equal(out.result, 'out');
          assert.equal(out.tone, 'golden');
          shop = out.shop;
        }
      }
    } else if (step === 'bag') {
      const out = bagGood(shop);
      assert.equal(out.result, 'ok');
      shop = out.shop;
    } else if (step === 'pay') {
      const due = shop.due;
      const before = progress.coins;
      let paid = false;
      for (let i = 0; i < due; i += 1) {
        const out = collectCoin(progress, shop);
        progress = out.progress;
        shop = out.shop;
        if (out.result === 'paid') {
          paid = true;
          assert.equal(progress.coins, before + due);
          break;
        }
        assert.equal(out.result, 'ok');
        assert.equal(progress.coins, before, 'coins wait until the last one');
      }
      assert.equal(paid, true);
    } else {
      break;
    }
    guard += 1;
  }
  assert.equal(shop.order, null);
  assert.ok(guard < 80);
  return { progress, shop };
}

test('the hub lists Bakery once, just before Marble Run', () => {
  const hits = games.filter((game) => game.id === 'bakery');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].name, 'Bakery');
  assert.equal(hits[0].tone, 'sage');
  assert.match(String(hits[0].load), /bakery\/game\.js/);
  assert.match(metaSource, /viewBox="0 0 160 150"/);
  assert.match(metaSource, /#5E4632/);
  assert.match(metaSource, /#D4A857/);
  assert.match(metaSource, /#C98A6A/);
  assert.match(metaSource, /#E6D5B8/);
  assert.doesNotMatch(metaSource, /sparkle|glitter|confetti|princess|pink/i);
  assert.match(gameSource, /import\.meta\.env\.DEV/);
  assert.match(gameSource, /bakery/);
  assert.match(gameSource, /bake/);
  assert.match(playSource, /unlockFromGesture/);
  assert.match(playSource, /bindPress/);
  assert.match(playSource, /pointerId/);
  assert.match(playSource, /pointercancel/);
  assert.doesNotMatch(playSource, /streak|perfect|combo|game over|confetti|hurry/i);
  assert.match(cssSource, /min-width:\s*84px/);
  assert.match(cssSource, /min-height:\s*84px/);
  assert.match(cssSource, /safe-area-inset/);
  assert.match(cssSource, /touch-action:\s*none/);
  assert.doesNotMatch(cssSource, /pink|#ffd4ec|sparkle|confetti/i);
});

test('a lower price brings neighbors sooner, and the window only helps', () => {
  const fair = freshProgress();
  const low = setPrice(fair, 1);
  const high = setPrice(fair, 3);
  assert.equal(low.price, 1);
  assert.equal(high.price, 3);
  assert.equal(setPrice(fair, 'free').price, 2);
  assert.ok(arrivalGap(low) < arrivalGap(fair));
  assert.ok(arrivalGap(fair) < arrivalGap(high));
  assert.equal(neighborMarks(1), 4);
  assert.equal(neighborMarks(2), 3);
  assert.equal(neighborMarks(3), 2);
  const shown = { ...high, upgrades: { ...freshUpgrades(), window: true } };
  assert.ok(arrivalGap(shown) < arrivalGap(high));
  assert.ok(arrivalGap(shown) >= 1);
  assert.equal(arrivalGap({ ...low, upgrades: { ...freshUpgrades(), window: true } }), 1);
  for (const price of [1, 2, 3]) {
    const gap = arrivalGap({ ...fair, price });
    assert.ok(gap >= 1 && gap <= 5, String(gap));
  }
});

test('an order pays a few picture coins, and a new price waits for the next neighbor', () => {
  assert.equal(canLose(), false);
  for (let seed = 0; seed < 12; seed += 1) {
    const order = orderAt(freshProgress(), seed);
    const count = itemCount(order);
    assert.ok(count >= 1 && count <= 3, `count ${count}`);
    assert.equal(order.counts.roll, 0);
    assert.notEqual(order.id, 'audrey');
    for (const price of [1, 2, 3]) {
      const due = payFor(price, order);
      assert.equal(due, price * count);
      assert.ok(due >= 1 && due <= 9);
    }
  }
  const rolls = { ...freshProgress(), upgrades: { ...freshUpgrades(), rolls: true } };
  const saw = [0, 1, 2, 3, 4, 5].some((seed) => orderAt(rolls, seed).counts.roll > 0);
  assert.equal(saw, true);

  const hired = hire(withCoins(20), 'mia').progress;
  for (let seed = 0; seed < 8; seed += 1) {
    assert.notEqual(orderAt(hired, seed).id, 'mia');
    assert.notEqual(orderAt(hired, seed).id, 'audrey');
  }

  const shop = openDay(freshProgress(), 0);
  assert.equal(shop.due, payFor(2, shop.order));
  assert.equal(itemCount(shop.order), 1);
  const later = arrive(setPrice(freshProgress(), 3), { ...freshShop(), open: true, seed: 4, today: shop.today });
  assert.equal(shop.due, 2);
  assert.equal(later.due, payFor(3, later.order));
  assert.ok(later.due > shop.due || itemCount(later.order) !== 1);
});

test('coins grow only when every coin is counted, and upgrades spend them once', () => {
  let progress = freshProgress();
  let shop = openDay(progress, 0);
  const due = shop.due;
  const early = collectCoin(progress, shop);
  assert.equal(early.result, 'waiting');
  assert.equal(early.progress.coins, 0);

  const done = finishOrder(progress, shop);
  progress = done.progress;
  shop = done.shop;
  assert.equal(progress.coins, due);
  assert.equal(progress.sold.loaf + progress.sold.muffin + progress.sold.roll, 1);
  assert.equal(shop.today.earned, due);
  const again = collectCoin(progress, shop);
  assert.equal(again.result, 'waiting');
  assert.equal(again.progress.coins, due);

  const poor = buyUpgrade(progress, 'window');
  assert.equal(poor.result, progress.coins >= 6 ? 'bought' : 'waiting');
  const rich = withCoins(40);
  let wallet = rich;
  for (const item of UPGRADES) {
    const out = buyUpgrade(wallet, item.id);
    assert.equal(out.result, 'bought', item.id);
    assert.equal(out.progress.coins, wallet.coins - item.cost);
    assert.equal(out.progress.upgrades[item.id], true);
    const twice = buyUpgrade(out.progress, item.id);
    assert.equal(twice.result, 'owned');
    assert.equal(twice.progress.coins, out.progress.coins);
    wallet = out.progress;
  }
  assert.equal(wallet.upgrades.oven, true);
  assert.equal(ovenCount(wallet), 2);
  assert.ok(wallet.coins >= 0);
  assert.equal(wallet.spent, 6 + 8 + 10 + 14);

  const broke = buyUpgrade(freshProgress(), 'bench');
  assert.equal(broke.result, 'waiting');
  assert.equal(broke.progress.coins, 0);
  assert.equal(broke.progress.upgrades.bench, false);
  const nobody = hire(freshProgress(), 'luke');
  assert.equal(nobody.result, 'waiting');
  assert.equal(nobody.progress.helpers.bag, null);
  let crew = withCoins(50);
  for (const id of ['mia', 'daddy', 'mommy', 'luke']) {
    const out = hire(crew, id);
    assert.equal(out.result, 'hired', id);
    crew = out.progress;
  }
  assert.equal(hire(crew, 'mia').result, 'owned');
  assert.equal(hire(crew, 'mia').progress.coins, crew.coins);
  assert.equal(hire(crew, 'nope').result, 'waiting');
  assert.equal(crew.helpers.mix, 'mia');
  assert.equal(crew.helpers.shape, 'daddy');
  assert.equal(crew.helpers.oven, 'mommy');
  assert.equal(crew.helpers.bag, 'luke');
  for (const name of [poor.result, broke.result, nobody.result, 'bought', 'hired', 'owned', 'paid', 'out']) {
    assert.doesNotMatch(name, /fail|burn|lost|miss|gameover|streak/);
  }
});

test('the oven never burns, a second oven holds two, and helpers leave the coins to her', () => {
  let shop = openDay(freshProgress(), 0);
  shop = fillMix(shop, freshProgress()).shop;
  shop = shape(shop).shop;
  const early = takeOut(shop, 0);
  assert.equal(early.result, 'waiting');
  shop = putIn(shop, freshProgress()).shop;
  assert.equal(shop.ovens[0].stage, 1);
  const pale = takeOut(shop, 0);
  assert.equal(pale.result, 'out');
  assert.equal(pale.tone, 'pale');
  shop = openDay(freshProgress(), 0);
  shop = fillMix(shop, freshProgress()).shop;
  shop = shape(shop).shop;
  shop = putIn(shop, freshProgress()).shop;
  shop = warm(warm(warm(warm(warm(shop)))));
  assert.equal(shop.ovens[0].stage, OVEN_DEEP);
  assert.ok(shop.ovens[0].stage >= GOLDEN);
  const deep = takeOut(shop, 0);
  assert.equal(deep.tone, 'golden');
  assert.equal(takeOut(deep.shop, 0).result, 'waiting');
  assert.equal(putIn(deep.shop, freshProgress(), 1).result, 'waiting');

  const two = { ...freshProgress(), upgrades: { ...freshUpgrades(), oven: true } };
  let twin = openDay(two, 2);
  assert.ok(twin.queue.length >= 2);
  twin = shape(fillMix(twin, two).shop).shop;
  twin = putIn(twin, two, 0).shop;
  assert.equal(twin.ovens[0].good == null, false);
  twin = shape(fillMix(twin, two).shop).shop;
  twin = putIn(twin, two, 1).shop;
  assert.ok(twin.ovens[0].good);
  assert.ok(twin.ovens[1].good);
  const one = freshProgress();
  let single = openDay(one, 2);
  single = shape(fillMix(single, one).shop).shop;
  single = putIn(single, one).shop;
  assert.equal(putIn({ ...single, active: { good: 'loaf', mix: { flour: 2, milk: 1, cinnamon: 0 }, shaped: true } }, one, 1).result, 'waiting');

  let crew = withCoins(0);
  for (const id of ['mia', 'daddy', 'mommy', 'luke']) {
    crew = { ...crew, helpers: { ...crew.helpers, [id === 'mia' ? 'mix' : id === 'daddy' ? 'shape' : id === 'mommy' ? 'oven' : 'bag']: id } };
  }
  let helped = openDay(crew, 0);
  const before = crew.coins;
  let steps = 0;
  while (helped.order && steps < 40) {
    if (helperAction(crew, helped)) {
      const out = applyHelper(crew, helped);
      helped = out.shop;
    } else if (stepOf(helped, crew) === 'oven') {
      helped = warm(helped);
    } else if (stepOf(helped, crew) === 'pay') {
      break;
    } else {
      break;
    }
    steps += 1;
  }
  assert.equal(stepOf(helped, crew), 'pay');
  assert.equal(bagReady(helped, crew), true);
  assert.equal(crew.coins, before);
  let paid = collectCoin(crew, helped);
  while (paid.result === 'ok') paid = collectCoin(paid.progress, paid.shop);
  assert.equal(paid.result, 'paid');
  assert.ok(paid.progress.coins > before);
});

test('closing writes a quiet ledger, and the next neighbor uses the gap', () => {
  let progress = freshProgress();
  let shop = openDay(progress, 0);
  const unfinished = closeShop(progress, shop);
  assert.equal(unfinished.ledger.earned, 0);
  assert.equal(unfinished.ledger.sold.loaf + unfinished.ledger.sold.muffin, 0);
  assert.equal(unfinished.progress.coins, 0);
  assert.equal(unfinished.progress.days, 1);
  assert.equal(unfinished.shop.open, false);

  const baked = finishOrder(freshProgress(), openDay(freshProgress(), 0));
  progress = { ...baked.progress, coins: 8, spent: 0 };
  shop = baked.shop;
  const bought = buyUpgrade(progress, 'window');
  assert.equal(bought.result, 'bought');
  progress = bought.progress;
  const dayShop = { ...shop, today: { ...shop.today, spentStart: 0 } };
  const closed = closeShop(progress, dayShop);
  assert.equal(closed.ledger.earned, shop.today.earned);
  assert.equal(closed.ledger.spent, 6);
  assert.equal(closed.ledger.box, progress.coins);
  assert.equal(closed.ledger.sold.loaf + closed.ledger.sold.muffin, 1);
  assert.equal(closed.progress.days, 1);

  const quiet = { ...openDay(freshProgress(), 1), order: null, queue: [], due: 0, wait: 0 };
  const gap = arrivalGap(freshProgress());
  let walked = quiet;
  for (let i = 0; i < gap - 1; i += 1) {
    walked = restTick(freshProgress(), walked);
    assert.equal(walked.order, null);
  }
  walked = restTick(freshProgress(), walked);
  assert.ok(walked.order);
  assert.equal(walked.due, payFor(2, walked.order));
});

test('save and load keep the cash box, the ovens, and the price, and junk cannot invent a day', () => {
  assert.equal(parseSave('nope').progress.coins, 0);
  assert.equal(parseSave('nope').shop, null);
  assert.equal(parseSave(null).ledger, null);
  assert.deepEqual(parseSave('[]'), freshSession());
  const junk = parseSave(JSON.stringify({
    coins: -4,
    price: 'free',
    upgrades: { window: true, nope: true, oven: 'yes' },
    helpers: { mix: 'daddy', shape: 'daddy', bag: 'luke' },
    days: 2.9,
    sold: { loaf: 3, roll: 'no' },
    shop: { open: true, order: { id: 'audrey', counts: { loaf: 9 } }, ovens: [{ good: 'loaf', stage: 9 }] },
  }));
  assert.equal(junk.progress.coins, 0);
  assert.equal(junk.progress.price, 2);
  assert.equal(junk.progress.upgrades.window, true);
  assert.equal(junk.progress.upgrades.oven, false);
  assert.equal(junk.progress.upgrades.nope, undefined);
  assert.equal(junk.progress.helpers.mix, null);
  assert.equal(junk.progress.helpers.shape, 'daddy');
  assert.equal(junk.progress.helpers.bag, 'luke');
  assert.equal(junk.progress.days, 2);
  assert.equal(junk.progress.sold.loaf, 3);
  assert.equal(junk.progress.sold.roll, 0);
  assert.equal(junk.shop.order, null);
  assert.equal(junk.shop.ovens[0].good, null);

  const progress = {
    ...freshProgress(),
    coins: 11,
    price: 1,
    upgrades: { ...freshUpgrades(), window: true },
    helpers: { ...freshHelpers(), mix: 'mia' },
    sold: { loaf: 2, muffin: 0, roll: 0 },
    spent: 6,
  };
  const shop = {
    ...openDay(progress, 4),
    queue: ['muffin'],
    ovens: [{ good: 'loaf', stage: 2 }, { good: null, stage: 0 }],
  };
  const store = memory();
  saveSession({ progress, shop, ledger: null }, store);
  const loaded = loadSession(store);
  assert.equal(loaded.progress.coins, 11);
  assert.equal(loaded.progress.price, 1);
  assert.equal(loaded.progress.upgrades.window, true);
  assert.equal(loaded.progress.helpers.mix, 'mia');
  assert.equal(loaded.progress.sold.loaf, 2);
  assert.equal(loaded.shop.ovens[0].good, 'loaf');
  assert.equal(loaded.shop.ovens[0].stage, 2);
  assert.equal(loaded.shop.queue[0], 'muffin');
  assert.equal(loaded.ledger, null);

  const book = { sold: { loaf: 2, muffin: 1, roll: 0 }, earned: 8, spent: 6, box: 9 };
  saveSession({ progress, shop: null, ledger: book }, store);
  const evening = loadSession(store);
  assert.equal(evening.shop, null);
  assert.equal(evening.ledger.earned, 8);
  assert.equal(evening.ledger.box, 9);
  assert.equal(evening.ledger.sold.muffin, 1);
});

test('the chalkboard, the shop, and the ledger are pictures', () => {
  const price = markup({
    view: 'price',
    progress: freshProgress(),
    shop: freshShop(),
    line: '',
    ledger: null,
  });
  const one = price.split('data-price="1"')[1].split('data-price="2"')[0];
  const three = price.split('data-price="3"')[1];
  assert.equal(one.match(/class="bk-neighbor"/g).length, 4);
  assert.equal(three.match(/class="bk-neighbor"/g).length, 2);
  assert.match(price, /bk-choice is-on" type="button" data-price="2"/);

  const shop = openDay(withCoins(7), 0);
  const room = markup({ view: 'shop', progress: shop && withCoins(7), shop, line: '', ledger: null });
  assert.match(room, /Flour/);
  assert.match(room, /Milk/);
  assert.match(room, /Close shop/);
  assert.match(room, /data-view="shop"/);

  const growing = markup({
    view: 'grow',
    progress: withCoins(7),
    shop,
    line: '',
    ledger: null,
  });
  for (const name of ['Window', 'Bench', 'Rolls', 'Oven']) {
    assert.match(growing, new RegExp(`class="bk-buy-name">${name}<`), name);
  }
  assert.match(growing, /bk-buy is-can" type="button" data-upgrade="window"/);
  assert.match(growing, /bk-buy is-wait" type="button" data-upgrade="bench"/);

  const crew = markup({
    view: 'hire',
    progress: withCoins(12, { helpers: { ...freshHelpers(), mix: 'mia' } }),
    shop,
    line: '',
    ledger: null,
  });
  for (const name of ['Mia', 'Daddy', 'Mommy', 'Luke']) assert.ok(crew.includes(name), name);
  assert.match(crew, /data-hire="mia"[\s\S]*?<b>Yours<\/b>/);

  const grown = {
    ...withCoins(12),
    upgrades: { window: true, bench: true, rolls: true, oven: true },
  };
  const scene = markup({
    view: 'shop',
    progress: grown,
    shop: { ...openDay(grown, 1), ovens: [{ good: 'loaf', stage: 3 }, { good: null, stage: 0 }], queue: [] },
    line: '',
    ledger: null,
  });
  assert.match(scene, /data-ovens="2"/);
  assert.match(scene, /bk-bench/);
  assert.match(scene, /bk-window is-full/);
  assert.match(scene, /data-stage="3"/);

  const book = markup({
    view: 'ledger',
    progress: withCoins(9),
    shop: freshShop(),
    line: '',
    ledger: { sold: { loaf: 2, muffin: 1, roll: 0 }, earned: 8, spent: 6, box: 9 },
  });
  assert.match(book, /Open the shop/);
  assert.match(book, /Supertonic 3/);
  assert.match(book, /bk-box-count">9</);
});

test('a drag onto the counter counts, a cancelled finger does not, and taps stay large', () => {
  assert.equal(gestureAction({ cancelled: true, over: true, moved: 0 }), 'none');
  assert.equal(gestureAction({ moved: 8 }), 'use');
  assert.equal(gestureAction({ moved: 80, over: true }), 'use');
  assert.equal(gestureAction({ moved: 80, over: false }), 'none');
  for (const [width, height, insets] of IPAD_VIEWS) {
    const box = controlBox(width, height, insets);
    assert.ok(box.coin >= MIN_TAP, `coin ${width}x${height} ${box.coin}`);
    assert.ok(box.price >= MIN_TAP, `price ${width}x${height} ${box.price}`);
    assert.ok(box.step >= MIN_TAP, `step ${width}x${height} ${box.step}`);
    assert.ok(box.play >= 160, `play ${width}x${height}`);
    assert.ok(box.bar >= MIN_TAP);
  }
});

test('everyone keeps their own hair, and grown-ups stand taller', () => {
  for (const id of Object.keys(CAST)) {
    const svg = personSvg(id);
    assert.match(svg, new RegExp(CAST[id].hair), id);
    assert.match(svg, new RegExp(SKIN), id);
    assert.doesNotMatch(svg, /#8D5524|#C68642|#FFDBAC|#E0AC69|#F1C27D/i, id);
  }
  const height = (id) => Number(personSvg(id).match(/viewBox="0 0 80 (\d+)"/)[1]);
  assert.ok(height('mommy') > height('audrey'));
  assert.ok(height('daddy') > height('mia'));
});

function createEl(tag = 'div') {
  const el = {
    tagName: String(tag).toUpperCase(),
    children: [],
    parent: null,
    className: '',
    attrs: {},
    dataset: {},
    style: {},
    text: '',
    hidden: false,
    isConnected: true,
    listeners: {},
  };
  const names = () => el.className.split(/\s+/).filter(Boolean);
  el.classList = {
    contains: (name) => names().includes(name),
    add(...list) {
      const set = new Set(names());
      for (const name of list) set.add(name);
      el.className = [...set].join(' ');
    },
    remove(...list) {
      const drop = new Set(list);
      el.className = names().filter((name) => !drop.has(name)).join(' ');
    },
  };
  el.addEventListener = (type, fn) => {
    (el.listeners[type] ||= []).push(fn);
  };
  el.removeEventListener = (type, fn) => {
    el.listeners[type] = (el.listeners[type] || []).filter((item) => item !== fn);
  };
  el.setPointerCapture = () => {};
  el.releasePointerCapture = () => {};
  el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 120, height: 120, right: 120, bottom: 120 });
  el.focus = () => {};
  el.appendChild = (child) => {
    child.parent = el;
    child.isConnected = true;
    el.children.push(child);
    return child;
  };
  el.remove = () => {
    if (el.parent) el.parent.children = el.parent.children.filter((child) => child !== el);
    el.parent = null;
    el.isConnected = false;
  };
  el.replaceChildren = (...nodes) => {
    el.children = [];
    el.text = '';
    for (const node of nodes) el.appendChild(node);
  };
  Object.defineProperty(el, 'textContent', {
    get() {
      return `${el.text}${el.children.map((child) => child.textContent).join('')}`.trim();
    },
    set(value) {
      el.text = String(value);
      el.children = [];
    },
  });
  Object.defineProperty(el, 'innerHTML', {
    set(html) {
      el.children = parseChildren(String(html));
      for (const child of el.children) child.parent = el;
      el.text = '';
    },
  });
  el.querySelector = (selector) => queryAll(el, selector)[0] || null;
  el.querySelectorAll = (selector) => queryAll(el, selector);
  return el;
}

function applyAttrs(el, raw) {
  const re = /([A-Za-z_:][-A-Za-z0-9_:.]*)(?:\s*=\s*"([^"]*)")?/g;
  let match;
  while ((match = re.exec(raw))) {
    const key = match[1];
    if (key === '/') continue;
    const value = match[2] ?? '';
    el.attrs[key] = value;
    if (key === 'class') el.className = value;
    else if (key === 'hidden') el.hidden = true;
    else if (key.startsWith('data-')) {
      const name = key.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      el.dataset[name] = value;
    }
  }
}

function parseChildren(html) {
  const holder = createEl('div');
  const stack = [holder];
  const re = /<\/([a-zA-Z0-9]+)>|<([a-zA-Z0-9]+)([^>]*?)>|([^<]+)/g;
  let match;
  while ((match = re.exec(html))) {
    if (match[1]) {
      for (let i = stack.length - 1; i > 0; i -= 1) {
        if (stack[i].tagName === match[1].toUpperCase()) {
          stack.length = i;
          break;
        }
      }
    } else if (match[2]) {
      const el = createEl(match[2]);
      applyAttrs(el, match[3] || '');
      stack[stack.length - 1].children.push(el);
      el.parent = stack[stack.length - 1];
      if (!/\/\s*$/.test(match[3] || '')) stack.push(el);
    } else if (match[4] && match[4].trim()) {
      stack[stack.length - 1].text += match[4].trim();
    }
  }
  return holder.children;
}

function selectorMatches(el, selector) {
  let rest = selector;
  const tag = /^[a-zA-Z0-9]+/.exec(rest);
  if (tag) {
    if (el.tagName !== tag[0].toUpperCase()) return false;
    rest = rest.slice(tag[0].length);
  }
  const classes = [...rest.matchAll(/\.([A-Za-z0-9_-]+)/g)].map((item) => item[1]);
  for (const name of classes) {
    if (!el.classList.contains(name)) return false;
  }
  const attrs = [...rest.matchAll(/\[([A-Za-z0-9_-]+)="([^"]*)"\]/g)];
  for (const [, key, value] of attrs) {
    const have = key.startsWith('data-')
      ? el.dataset[key.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())]
      : el.attrs[key];
    if (String(have ?? '') !== value) return false;
  }
  return Boolean(tag || classes.length || attrs.length);
}

function queryAll(el, selector) {
  const parts = selector.trim().split(/\s+/);
  let layer = [el];
  for (const part of parts) {
    const next = [];
    const visit = (node) => {
      for (const child of node.children || []) {
        if (selectorMatches(child, part)) next.push(child);
        visit(child);
      }
    };
    for (const node of layer) visit(node);
    layer = next;
  }
  return layer;
}

function hostCount(type) {
  return (globalThis.listeners?.get(type) || []).length;
}

function installHost() {
  const listeners = new Map();
  globalThis.listeners = listeners;
  const add = (type, fn) => {
    const list = listeners.get(type) || [];
    list.push(fn);
    listeners.set(type, list);
  };
  const remove = (type, fn) => {
    listeners.set(type, (listeners.get(type) || []).filter((item) => item !== fn));
  };
  globalThis.addEventListener = add;
  globalThis.removeEventListener = remove;
  globalThis.window = globalThis;
  globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 16);
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
  globalThis.document = { createElement: (tag) => createEl(tag) };
  globalThis.localStorage = memory();
}

function fire(el, type, extra = {}) {
  const event = {
    type,
    cancelable: true,
    pointerId: 1,
    clientX: 10,
    clientY: 10,
    target: el,
    currentTarget: el,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {},
    ...extra,
  };
  for (const fn of [...(el.listeners[type] || [])]) fn(event);
}

function fireHost(type, extra = {}) {
  const event = {
    type,
    cancelable: true,
    pointerId: 1,
    clientX: 10,
    clientY: 10,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {},
    ...extra,
  };
  for (const fn of [...(globalThis.listeners?.get(type) || [])]) fn(event);
}

function audioStub() {
  return {
    calls: [],
    unlockFromGesture() { this.calls.push('unlock'); },
    tone() {},
    chime() { this.calls.push('chime'); },
    golden() {},
    ready() { this.calls.push('ready'); },
    celebrate() {},
    pop() {},
  };
}

function speechStub() {
  return {
    said: [],
    dead: false,
    speak(text, who = 'narrator') {
      this.said.push({ text, who });
      return Promise.resolve({ how: 'none', done: true });
    },
    prepare() {},
    cancel() {},
    destroy() { this.dead = true; },
  };
}

test('mount opens the bakery from one tap and destroy drops its listeners', () => {
  installHost();
  const audio = audioStub();
  const speech = speechStub();
  let homes = 0;
  const moveBefore = hostCount('pointermove');
  const cancelBefore = hostCount('pointercancel');
  const root = createEl('div');
  const game = mountGame(root, {
    audio,
    onHome() { homes += 1; },
    speech,
  });
  assert.equal(root.querySelector('.bk').dataset.view, 'gate');
  assert.ok(root.querySelector('.bk-play'));
  assert.equal(hostCount('pointermove'), moveBefore + 1);
  assert.ok(hostCount('pointercancel') > cancelBefore);

  fire(root.querySelector('.bk-play'), 'pointerdown');
  assert.ok(audio.calls.includes('unlock'));
  assert.ok(audio.calls.includes('ready'));
  assert.equal(root.querySelector('.bk').dataset.view, 'shop');
  assert.ok(root.querySelector('.bk-customer'));
  assert.match(speech.said.at(-1).text, /picture|open|shop/i);
  assert.equal(root.querySelector('.bk-box-count').textContent, '0');

  const flour = root.querySelector('[data-act="flour"]');
  fire(flour, 'pointerdown', { pointerId: 4, clientX: 8, clientY: 8 });
  fireHost('pointercancel', { pointerId: 4, clientX: 8, clientY: 8 });
  assert.equal(root.querySelector('[data-act="flour"]').dataset.have, '0');

  const flourAgain = root.querySelector('[data-act="flour"]');
  fire(flourAgain, 'pointerdown', { pointerId: 5, clientX: 8, clientY: 8 });
  fireHost('pointerup', { pointerId: 5, clientX: 12, clientY: 10 });
  assert.equal(root.querySelector('[data-act="flour"]').dataset.have, '1');

  fire(root.querySelector('.home-btn'), 'pointerdown');
  assert.equal(homes, 1);

  game.destroy();
  assert.equal(speech.dead, true);
  assert.equal(root.querySelector('.bk'), null);
  assert.equal(hostCount('pointermove'), moveBefore);
  assert.doesNotThrow(() => game.destroy());
});

test('bagging takes the good the picture still needs', () => {
  const shop = {
    ...openDay(freshProgress(), 1),
    queue: [],
    active: null,
    ovens: [{ good: null, stage: 0 }, { good: null, stage: 0 }],
    cooling: [
      { good: 'muffin', tone: 'pale' },
      { good: 'loaf', tone: 'golden' },
    ],
    bag: { loaf: 0, muffin: 1, roll: 0 },
    order: { id: 'mommy', counts: { loaf: 1, muffin: 1, roll: 0 } },
  };
  const out = bagGood(shop);
  assert.equal(out.result, 'ok');
  assert.equal(out.good, 'loaf');
  assert.equal(out.shop.bag.loaf, 1);
  assert.equal(out.shop.bag.muffin, 1);
  assert.equal(out.shop.cooling.length, 1);
  assert.equal(out.shop.cooling[0].good, 'muffin');
});

test('a loaf shows two flour pips, and the shop uses the shared portraits', () => {
  const day = openDay(freshProgress(), 0);
  const html = markup({
    view: 'shop',
    progress: freshProgress(),
    shop: day,
    line: '',
    ledger: null,
  });
  const flour = html.split('data-act="flour"')[1].split('data-act="milk"')[0];
  assert.equal(flour.match(/<i class="bk-pip/g).length, 2);
  assert.match(html, new RegExp(CAST.audrey.hair));
  assert.match(html, new RegExp(CAST[day.order.id].hair));
  assert.match(html, new RegExp(SKIN));
  assert.match(html, /bk-dough/);
  assert.match(html, /bk-rack/);
});

test('dev shortcuts open the oven, the coins, and the ledger without a lose screen', () => {
  installHost();
  const audio = audioStub();
  const speech = speechStub();
  const oven = createEl('div');
  const ovenGame = mountGame(oven, { audio, onHome() {}, dev: 'oven', speech });
  assert.equal(oven.querySelector('.bk').dataset.view, 'shop');
  assert.equal(oven.querySelector('.bk-oven').dataset.stage, '2');
  ovenGame.destroy();

  const paying = createEl('div');
  const payGame = mountGame(paying, { audio, onHome() {}, dev: 'pay', speech });
  assert.ok(paying.querySelectorAll('.bk-coin').length >= 1);
  assert.equal(paying.querySelector('.bk-box-count').textContent, '0');
  const first = paying.querySelector('.bk-coin');
  fire(first, 'pointerdown', { pointerId: 3, clientX: 4, clientY: 4 });
  fireHost('pointerup', { pointerId: 3, clientX: 6, clientY: 5 });
  assert.equal(paying.querySelector('.bk-play'), null);
  payGame.destroy();

  const evening = createEl('div');
  const ledgerGame = mountGame(evening, { audio, onHome() {}, dev: 'ledger', speech });
  assert.equal(evening.querySelector('.bk').dataset.view, 'ledger');
  assert.ok(evening.querySelector('.bk-open'));
  assert.equal(evening.querySelector('.bk-play'), null);
  ledgerGame.destroy();

  const board = createEl('div');
  const priceGame = mountGame(board, { audio, onHome() {}, dev: 'price', speech });
  assert.equal(board.querySelector('.bk').dataset.view, 'price');
  assert.equal(board.querySelectorAll('.bk-choice').length, 3);
  priceGame.destroy();
});
