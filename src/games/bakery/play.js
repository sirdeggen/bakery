import { loop } from '../../kit/motion.js';
import { hits, SLOP } from '../../kit/touch.js';
import { bindPress, hushPointers } from '../../press.js';
import { coinSvg, crust, goodSvg, ingredientSvg } from './art.js';
import { COUNT, HIRE_SAY, LINES, countedLine } from './lines.js';
import {
  OVEN_DEEP,
  addIngredient,
  applyHelper,
  bagGood,
  bagReady,
  buyUpgrade,
  closeShop,
  collectCoin,
  freshHelpers,
  freshProgress,
  freshShop,
  freshUpgrades,
  gestureAction,
  helperAction,
  hire,
  openDay,
  payFor,
  putIn,
  restTick,
  setPrice,
  shape,
  stepOf,
  takeOut,
  warm,
} from './logic.js';
import { loadSession, saveSession } from './save.js';
import { createScore } from './soundscape.js';
import { createSpeech } from './speech.js';
import { createStage } from './stage.js';
import { markup } from './view.js';

const REST_BEAT = 900;
const WARM_BEAT = 1100;
const HELP_BEAT = 800;
const SPOKEN = new Set([LINES.shape, LINES.oven, LINES.golden, LINES.bag, LINES.pay]);

/**
 * The bakery. `dev` is a shortcut from the dev server
 * (`play`, `price`, `hire`, `grow`, `oven`, `pay`, `ledger`, `rich`, `scene`).
 * Production always passes null.
 */
export function mountGame(root, { audio, onHome, dev = null, speech = null } = {}) {
  const voice = speech || createSpeech(audio);
  const score = createScore(audio);
  const stage = createStage({ onKnock: () => score.knock() });
  const host = globalThis.window || globalThis;
  const reduced = host.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const session = loadSession();
  let progress = session.progress;
  let shop = session.shop;
  let ledger = session.ledger;
  let view = 'gate';
  let line = LINES.gate;
  let alive = true;
  let lastPointerAt = -Infinity;
  const ghosts = new Map();
  let ovenTimer = 0;
  let restTimer = 0;
  let helpTimer = 0;
  const timers = new Set();
  const pointers = new Map();

  voice.prepare([
    LINES.gate,
    LINES.open,
    LINES.order,
    LINES.mix,
    LINES.shape,
    LINES.oven,
    LINES.golden,
    LINES.bag,
    LINES.pay,
    LINES.paid,
    LINES.quiet,
    LINES.low,
    LINES.mid,
    LINES.high,
    LINES.close,
    LINES.grew,
    ...COUNT.filter(Boolean),
    { text: HIRE_SAY.mia, who: 'mia' },
    { text: HIRE_SAY.daddy, who: 'daddy' },
    { text: HIRE_SAY.mommy, who: 'mommy' },
    { text: HIRE_SAY.luke, who: 'luke' },
  ]);

  const stopLoop = loop((dt) => {
    if (!alive) return;
    stage.frame(dt);
  });

  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!alive) return;
      fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function clearLater(id) {
    if (!id) return;
    clearTimeout(id);
    timers.delete(id);
  }

  function persist() {
    saveSession({ progress, shop: shop?.open ? shop : null, ledger: shop?.open ? null : ledger });
  }

  function say(next) {
    if (!next || next === line) return false;
    line = next;
    voice.speak(line);
    return true;
  }

  function hideGhost(id) {
    const ghost = id == null ? null : ghosts.get(id);
    if (id == null) {
      for (const item of ghosts.values()) item.remove();
      ghosts.clear();
      return;
    }
    ghost?.remove();
    ghosts.delete(id);
  }

  function showGhost(id, event, act) {
    hideGhost(id);
    if (act === 'shape' || act === 'put') return;
    if (!globalThis.document?.createElement) return;
    const ghost = document.createElement('div');
    ghost.className = 'bk-ghost';
    if (act === 'coin') ghost.innerHTML = coinSvg();
    else if (act === 'flour' || act === 'milk' || act === 'cinnamon') ghost.innerHTML = ingredientSvg(act);
    else if (act === 'bag') ghost.innerHTML = goodSvg('loaf', '#D4A857');
    else ghost.innerHTML = goodSvg('loaf', crust(3));
    ghost.style.left = `${event.clientX || 0}px`;
    ghost.style.top = `${event.clientY || 0}px`;
    root.appendChild(ghost);
    ghosts.set(id, ghost);
  }

  function zoneFor(act) {
    if (act === 'coin') return '.bk-box';
    if (act === 'bag') return '.bk-bag';
    if (act === 'put' || act === 'oven') return '.bk-oven';
    if (act === 'shape') return '.bk-bowl, .bk-oven';
    return '.bk-bowl';
  }

  function overZone(x, y, act) {
    const list = root.querySelectorAll?.(zoneFor(act)) || [];
    for (const el of list) {
      const box = el?.getBoundingClientRect?.();
      if (box && hits(box, x, y, Math.max(SLOP, 24))) return true;
    }
    return false;
  }

  function draw() {
    if (!alive) return;
    hideGhost();
    root.innerHTML = markup({ view, progress, shop: shop || freshShop(), line, ledger });
    bind();
    stage.bind(root, { shop: shop || freshShop(), progress, reduced });
    schedule();
  }

  function clearBeat(id) {
    clearLater(id);
    return 0;
  }

  function schedule() {
    if (!alive) return;
    const count = progress.upgrades?.oven ? 2 : 1;
    const heating = Boolean(shop?.open && shop.ovens.slice(0, count).some((oven) => oven.good && oven.stage < OVEN_DEEP));
    if (!heating) ovenTimer = clearBeat(ovenTimer);
    else if (!ovenTimer) {
      ovenTimer = later(() => {
        ovenTimer = 0;
        if (!alive || !shop?.open) return;
        shop = warm(shop);
        const stageNow = Math.max(shop.ovens[0]?.stage || 1, shop.ovens[1]?.stage || 0);
        score.warm(stageNow);
        persist();
        if (view === 'shop') draw();
        else schedule();
      }, reduced ? 360 : WARM_BEAT);
    }

    const resting = Boolean(shop?.open && !shop.order);
    if (!resting) restTimer = clearBeat(restTimer);
    else if (!restTimer) {
      restTimer = later(() => {
        restTimer = 0;
        if (!alive || !shop?.open) return;
        const before = shop.order;
        shop = restTick(progress, shop);
        if (shop.order && !before) {
          line = LINES.order;
          if (view === 'shop') voice.speak(line);
        }
        persist();
        if (view === 'shop') draw();
        else schedule();
      }, reduced ? 360 : REST_BEAT);
    }

    helpTimer = clearBeat(helpTimer);
    if (view === 'shop' && shop?.open && helperAction(progress, shop)) {
      helpTimer = later(() => {
        helpTimer = 0;
        runHelper();
      }, reduced ? 160 : HELP_BEAT);
    }
  }

  function runHelper() {
    if (!alive || view !== 'shop') return;
    const action = helperAction(progress, shop);
    if (!action) return;
    const out = applyHelper(progress, shop);
    if (out.result === 'waiting') return;
    shop = out.shop;
    if (action === 'mix') {
      score.pour('flour');
      line = LINES.shape;
    } else if (action === 'shape') {
      score.roll();
      line = LINES.oven;
    } else if (action === 'put') {
      score.oven();
      line = LINES.oven;
    } else if (action === 'take') {
      score.out(out.tone === 'golden');
      line = out.tone === 'golden' ? LINES.golden : LINES.bag;
    } else if (action === 'bag') {
      score.bag();
      line = bagReady(shop, progress) ? LINES.pay : LINES.bag;
    }
    persist();
    draw();
    if (SPOKEN.has(line)) voice.speak(line);
  }

  function nudge(act) {
    const button = root.querySelector(`[data-act="${act}"]`);
    button?.classList.add('is-soft');
    later(() => button?.isConnected && button.classList.remove('is-soft'), 280);
  }

  function commit(next) {
    if (next && next !== line) line = next;
    persist();
    draw();
  }

  function doAct(act, index) {
    if (!alive || view !== 'shop' || !shop?.open || !act) return;
    if (act === 'flour' || act === 'milk' || act === 'cinnamon') {
      const out = addIngredient(shop, progress, act);
      if (out.result !== 'ok') {
        nudge(act);
        return;
      }
      shop = out.shop;
      score.pour(act);
      const next = stepOf(shop, progress) === 'shape' ? LINES.shape : LINES.mix;
      const speakIt = next !== line && SPOKEN.has(next);
      commit(next);
      if (speakIt) voice.speak(line);
      return;
    }
    if (act === 'shape') {
      const out = shape(shop);
      if (out.result !== 'ok') {
        nudge(act);
        return;
      }
      shop = out.shop;
      score.roll();
      commit(LINES.oven);
      voice.speak(line);
      return;
    }
    if (act === 'put') {
      const out = putIn(shop, progress);
      if (out.result !== 'ok') {
        nudge('put');
        return;
      }
      shop = out.shop;
      score.oven();
      commit(LINES.oven);
      return;
    }
    if (act === 'oven') {
      const slot = shop.ovens[index];
      if (slot?.good) {
        const out = takeOut(shop, index);
        if (out.result !== 'out') return;
        shop = out.shop;
        score.out(out.tone === 'golden');
        const next = out.tone === 'golden' ? LINES.golden : LINES.bag;
        commit(next);
        voice.speak(line);
        return;
      }
      if (shop.active?.shaped) {
        const out = putIn(shop, progress, index);
        if (out.result !== 'ok') return;
        shop = out.shop;
        score.oven();
        commit(LINES.oven);
        return;
      }
      return;
    }
    if (act === 'bag') {
      const out = bagGood(shop);
      if (out.result !== 'ok') return;
      shop = out.shop;
      score.bag();
      const next = bagReady(shop, progress) ? LINES.pay : LINES.mix;
      const speakIt = next !== line && (next === LINES.pay || next === LINES.bag);
      commit(next);
      if (speakIt) voice.speak(line);
      return;
    }
    if (act === 'coin') {
      const out = collectCoin(progress, shop);
      if (out.result === 'waiting') return;
      const due = shop.due;
      progress = out.progress;
      shop = out.shop;
      if (out.result === 'paid') {
        score.coin(due);
        score.paid();
        line = countedLine(due, true);
        commit(line);
        voice.speak(line);
        return;
      }
      score.coin(shop.taken);
      line = countedLine(shop.taken, false);
      commit(line);
      voice.speak(line);
    }
  }

  function openFromGate() {
    if (ledger) {
      view = 'ledger';
      line = LINES.close;
      voice.speak(line);
      draw();
      return;
    }
    if (!shop?.open) shop = openDay(progress);
    view = 'shop';
    line = shop.order ? LINES.order : LINES.open;
    voice.speak(line);
    score.open();
    persist();
    draw();
  }

  function openAgain() {
    ledger = null;
    shop = openDay(progress);
    view = 'shop';
    line = LINES.order;
    voice.speak(line);
    score.open();
    persist();
    draw();
  }

  function doClose() {
    const closed = closeShop(progress, shop || freshShop());
    progress = closed.progress;
    shop = closed.shop;
    ledger = closed.ledger;
    view = 'ledger';
    line = LINES.close;
    voice.speak(line);
    score.close();
    persist();
    draw();
  }

  function openPanel(next) {
    if (view === 'gate' || view === 'ledger') return;
    view = view === next ? 'shop' : next;
    hushPointers(500);
    draw();
  }

  function onPrice(price) {
    const before = progress.price;
    progress = setPrice(progress, price);
    if (progress.price === before) return;
    line = progress.price === 1 ? LINES.low : progress.price === 3 ? LINES.high : LINES.mid;
    voice.speak(line);
    score.coin(progress.price);
    persist();
    draw();
  }

  function onBuy(id) {
    const out = buyUpgrade(progress, id);
    progress = out.progress;
    if (out.result === 'bought') {
      score.grew();
      const said = { window: LINES.window, bench: LINES.bench, rolls: LINES.rolls, oven: LINES.oven2 };
      line = said[id] || LINES.grew;
      voice.speak(line);
    } else if (out.result === 'waiting') {
      line = LINES.later;
    }
    persist();
    draw();
  }

  function onHire(id) {
    const out = hire(progress, id);
    progress = out.progress;
    if (out.result === 'hired') {
      score.grew();
      line = HIRE_SAY[id] || LINES.grew;
      voice.speak(line, id);
    } else if (out.result === 'waiting') {
      line = LINES.later;
    }
    persist();
    draw();
  }

  function doughFrom(event, start) {
    const canvas = root.querySelector?.('.bk-dough');
    if (!canvas) return null;
    if (start?.onDough) return stage.local(event, canvas);
    const box = canvas.getBoundingClientRect?.();
    if (!box) return null;
    return {
      x: box.width / 2 + ((event.clientX || 0) - start.x),
      y: box.height * 0.62 + ((event.clientY || 0) - start.y),
    };
  }

  function onDown(event) {
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    lastPointerAt = performance.now();
    audio.unlockFromGesture();
    const act = event.currentTarget?.dataset?.act;
    if (!act || event.pointerId == null) return;
    const onDough = event.currentTarget.classList?.contains('bk-dough');
    pointers.set(event.pointerId, {
      act,
      index: Number(event.currentTarget.dataset.index ?? -1),
      x: event.clientX || 0,
      y: event.clientY || 0,
      onDough,
    });
    event.currentTarget.setPointerCapture?.(event.pointerId);
    showGhost(event.pointerId, event, act);
    if (act === 'shape' || act === 'put') {
      const point = doughFrom(event, { x: event.clientX || 0, y: event.clientY || 0, onDough: true });
      if (point) stage.pointer('down', point.x, point.y);
      score.squish();
    }
  }

  function onClick(event) {
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    if (performance.now() - lastPointerAt < 700) return;
    const index = Number(event.currentTarget?.dataset?.index ?? -1);
    doAct(event.currentTarget?.dataset?.act, index);
  }

  function onMove(event) {
    const start = pointers.get(event.pointerId);
    if (!start) return;
    const ghost = ghosts.get(event.pointerId);
    if (ghost) {
      ghost.style.left = `${event.clientX || 0}px`;
      ghost.style.top = `${event.clientY || 0}px`;
    }
    if (start.act === 'shape' || start.act === 'put') {
      const point = doughFrom(event, start);
      if (point) stage.pointer('move', point.x, point.y);
    }
  }

  function finishPointer(event, cancelled) {
    const start = pointers.get(event.pointerId);
    if (!start) return;
    pointers.delete(event.pointerId);
    hideGhost(event.pointerId);
    if (start.act === 'shape' || start.act === 'put') stage.pointer('up');
    const moved = Math.hypot((event.clientX || 0) - start.x, (event.clientY || 0) - start.y);
    const action = gestureAction({
      moved,
      over: overZone(event.clientX || 0, event.clientY || 0, start.act),
      cancelled,
    });
    if (action === 'use') doAct(start.act, start.index);
  }

  function onUp(event) {
    finishPointer(event, false);
  }

  function onCancel(event) {
    finishPointer(event, true);
  }

  function onResize() {
    if (!alive || view !== 'shop') return;
    stage.bind(root, { shop: shop || freshShop(), progress, reduced });
  }

  function bind() {
    const press = (selector, fn) => {
      const button = root.querySelector(selector);
      if (!button) return;
      bindPress(button, (event) => {
        audio.unlockFromGesture();
        fn(event);
      });
    };
    press('.home-btn', () => {
      voice.cancel();
      onHome?.();
    });
    press('.bk-play', () => openFromGate());
    press('.bk-open', () => openAgain());
    press('.bk-close', () => doClose());
    press('.bk-speak', () => {
      voice.cancel();
      voice.speak(line);
    });
    for (const button of root.querySelectorAll('.bk-tool')) {
      bindPress(button, () => {
        audio.unlockFromGesture();
        openPanel(button.dataset.panel);
      });
    }
    for (const button of root.querySelectorAll('.bk-choice')) {
      bindPress(button, () => {
        audio.unlockFromGesture();
        onPrice(button.dataset.price);
      });
    }
    for (const button of root.querySelectorAll('.bk-buy')) {
      bindPress(button, () => {
        audio.unlockFromGesture();
        if (button.dataset.upgrade) onBuy(button.dataset.upgrade);
        else if (button.dataset.hire) onHire(button.dataset.hire);
      });
    }
    const hands = [
      ...root.querySelectorAll('.bk-bit'),
      ...root.querySelectorAll('.bk-oven'),
      ...root.querySelectorAll('.bk-dough.is-live'),
    ];
    for (const button of hands) {
      button.addEventListener('pointerdown', onDown);
      button.addEventListener('click', onClick);
    }
  }

  function ensureOpen() {
    if (!shop?.open) shop = openDay(progress);
  }

  function applyDev(name) {
    if (!name) return;
    if (name === 'rich') {
      ensureOpen();
      progress = { ...progress, coins: Math.max(progress.coins, 40) };
      view = 'grow';
      line = LINES.grew;
      return;
    }
    if (name === 'scene') {
      progress = {
        ...freshProgress(),
        coins: 12,
        price: 2,
        upgrades: { ...freshUpgrades(), window: true, bench: true, rolls: true, oven: true },
        helpers: freshHelpers(),
      };
      shop = openDay(progress, 2);
      const first = shop.queue[0];
      shop = {
        ...shop,
        queue: shop.queue.slice(1),
        ovens: [{ good: first, stage: 3 }, { good: null, stage: 0 }],
      };
      ledger = null;
      view = 'shop';
      line = LINES.golden;
      return;
    }
    if (name === 'ledger') {
      progress = {
        ...freshProgress(),
        coins: 9,
        spent: 6,
        days: 1,
        upgrades: { ...freshUpgrades(), window: true },
        sold: { loaf: 2, muffin: 1, roll: 0 },
      };
      shop = freshShop();
      ledger = { sold: { loaf: 2, muffin: 1, roll: 0 }, earned: 8, spent: 6, box: 9 };
      view = 'ledger';
      line = LINES.close;
      return;
    }
    if (name === 'oven') {
      ensureOpen();
      const first = shop.queue[0] || 'loaf';
      shop = {
        ...shop,
        queue: shop.queue.slice(1),
        active: null,
        ovens: [{ good: first, stage: 2 }, { good: null, stage: 0 }],
      };
      view = 'shop';
      line = LINES.oven;
      return;
    }
    if (name === 'pay') {
      ensureOpen();
      shop = {
        ...shop,
        queue: [],
        active: null,
        ovens: [{ good: null, stage: 0 }, { good: null, stage: 0 }],
        cooling: [],
        bag: { ...shop.order.counts },
        due: payFor(progress.price, shop.order),
        taken: 0,
      };
      view = 'shop';
      line = LINES.pay;
      return;
    }
    if (name === 'price' || name === 'hire' || name === 'grow') {
      ensureOpen();
      view = name;
      return;
    }
    if (name === 'play') {
      if (!shop?.open || !shop.order) shop = openDay(progress);
      ledger = null;
      view = 'shop';
      line = LINES.order;
    }
  }

  host.addEventListener?.('pointermove', onMove);
  host.addEventListener?.('pointerup', onUp);
  host.addEventListener?.('pointercancel', onCancel);
  host.addEventListener?.('resize', onResize);
  applyDev(dev);
  if (dev) persist();
  draw();

  return {
    destroy() {
      if (!alive) return;
      alive = false;
      stopLoop();
      stage.destroy();
      voice.destroy();
      for (const id of timers) clearTimeout(id);
      timers.clear();
      pointers.clear();
      hideGhost();
      host.removeEventListener?.('pointermove', onMove);
      host.removeEventListener?.('pointerup', onUp);
      host.removeEventListener?.('pointercancel', onCancel);
      host.removeEventListener?.('resize', onResize);
      if (typeof root.replaceChildren === 'function') root.replaceChildren();
      else root.innerHTML = '';
    },
  };
}
