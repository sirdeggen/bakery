import { CAST } from '../../cast.js';
import { block, portrait, tray } from '../../kit/wood.js';
import { PALETTE } from '../../kit/wood.js';
import { VOICE_CREDIT } from '../../sound.js';
import {
  CLOSE,
  GROW,
  HIRE,
  HOME,
  OPEN,
  PRICE,
  SPEAKER,
  bagSvg,
  bowlBack,
  bowlLip,
  checkSvg,
  coinSvg,
  crust,
  doughSvg,
  gateArt,
  goodSvg,
  ingredientSvg,
  neighborSvg,
  pinSvg,
  plantSvg,
  stepSvg,
  upgradeSvg,
} from './art.js';
import { LINES } from './lines.js';
import {
  HELPERS,
  UPGRADES,
  cardSlots,
  mixReady,
  neighborMarks,
  ovenCount,
  recipeFor,
  stepOf,
  stillNeeded,
  workingGood,
} from './logic.js';

const GOOD_NAME = { loaf: 'Loaf', muffin: 'Muffin', roll: 'Roll' };
const ING_NAME = { flour: 'Flour', milk: 'Milk', cinnamon: 'Cinnamon' };
const UPGRADE_NAME = { window: 'Window', bench: 'Bench', rolls: 'Rolls', oven: 'Oven' };
const STEP_NAME = { mix: 'Stir', shape: 'Shape', oven: 'Oven', bag: 'Bag' };

function doll(who, id) {
  const grown = Boolean(CAST[who]?.grownUp);
  return `<span class="bk-doll${grown ? ' is-grown' : ''}">${portrait(who, { id })}</span>`;
}

function coins(count) {
  return Array.from({ length: Math.max(0, count) }, () => coinSvg()).join('');
}

function cashBox(amount) {
  const fill = Math.max(8, Math.min(100, 12 + amount * 4));
  return `
    <div class="bk-box" aria-label="${amount} coins">
      <span class="bk-box-wood"><span class="bk-box-fill" style="height:${fill}%"></span></span>
      <span class="bk-box-count">${amount}</span>
    </div>
  `;
}

function orderCard(shop) {
  if (!shop?.order) {
    return `<div class="bk-card" aria-hidden="true"><span class="bk-card-empty"></span></div>`;
  }
  const slots = cardSlots(shop.order, shop.bag).map((slot) => (
    `<span class="bk-slot${slot.on ? ' is-in' : ''}">${goodSvg(slot.good, slot.on ? '#D4A857' : '#E6D5B8')}</span>`
  ));
  return `<div class="bk-card" aria-label="Order">${slots.join('')}</div>`;
}

function pips(total, filled) {
  const dots = [];
  for (let i = 0; i < total; i += 1) dots.push(`<i class="bk-pip${i < filled ? ' is-in' : ''}"></i>`);
  return `<span class="bk-pips" aria-hidden="true">${dots.join('')}</span>`;
}

function mixTray(shop) {
  const good = workingGood(shop);
  const recipe = recipeFor(good);
  const mix = shop.active?.mix;
  const need = stillNeeded(mix || { flour: 0, milk: 0, cinnamon: 0 }, good);
  const started = Boolean(shop.active);
  return ['flour', 'milk', 'cinnamon'].filter((id) => recipe[id] > 0).map((id) => {
    const left = need[id] || 0;
    const have = mix?.[id] || 0;
    const done = started && left === 0;
    const badge = done
      ? `<span class="bk-need is-done">${checkSvg()}</span>`
      : `<span class="bk-need">${left}</span>`;
    return `
      <button class="bk-bit${done ? ' is-done' : ''}" type="button" data-act="${id}" data-have="${have}" aria-label="${done ? `${ING_NAME[id]}, all in` : `${ING_NAME[id]}, ${left} more`}">
        ${ingredientSvg(id)}
        <span class="bk-bit-name">${ING_NAME[id]}</span>
        ${pips(recipe[id], have)}
        ${badge}
      </button>
    `;
  }).join('');
}

function shapeTray(shop) {
  const good = shop.active?.good || 'loaf';
  return `
    <button class="bk-bit bk-shape" type="button" data-act="shape" aria-label="Shape the ${GOOD_NAME[good]}">
      ${doughSvg()}
      <span class="bk-bit-name">${GOOD_NAME[good]}</span>
    </button>
  `;
}

function ovenTray(shop, progress) {
  if (shop.active?.shaped) {
    const good = shop.active.good;
    return `
      <button class="bk-bit" type="button" data-act="put" aria-label="Put the ${GOOD_NAME[good]} in the oven">
        ${goodSvg(good, crust(1))}
        <span class="bk-bit-name">In</span>
      </button>
    `;
  }
  const slots = shop.ovens.slice(0, ovenCount(progress)).map((oven, index) => {
    if (!oven.good) return '';
    return `
      <button class="bk-bit" type="button" data-act="oven" data-index="${index}" data-stage="${oven.stage}" aria-label="Take out the ${GOOD_NAME[oven.good]}">
        ${goodSvg(oven.good, crust(oven.stage))}
        <span class="bk-bit-name">Out</span>
      </button>
    `;
  }).join('');
  return slots || `<span class="bk-quiet-mark">${goodSvg('loaf', crust(2))}</span>`;
}

function bagTray(shop) {
  return shop.cooling.map((item) => `
    <button class="bk-bit" type="button" data-act="bag" aria-label="Bag the ${GOOD_NAME[item.good]}">
      ${goodSvg(item.good, item.tone === 'golden' ? '#D4A857' : '#E6D5B8')}
      <span class="bk-bit-name">Bag</span>
    </button>
  `).join('');
}

function payTray(shop) {
  const pile = shop.taken > 0
    ? `<div class="bk-counted" data-counted="${shop.taken}" aria-label="${shop.taken} counted">${coins(shop.taken)}</div>`
    : '';
  const buttons = [];
  for (let i = shop.taken; i < shop.due; i += 1) {
    buttons.push(`
      <button class="bk-bit bk-coin" type="button" data-act="coin" data-index="${i}" aria-label="Coin">
        ${coinSvg()}
      </button>
    `);
  }
  return `${pile}${buttons.join('')}`;
}

function trayRow(shop, progress) {
  const step = stepOf(shop, progress);
  if (step === 'mix') return mixTray(shop);
  if (step === 'shape') return shapeTray(shop);
  if (step === 'oven') return ovenTray(shop, progress);
  if (step === 'bag') return bagTray(shop);
  if (step === 'pay') return payTray(shop);
  return `<span class="bk-quiet-mark" aria-hidden="true">${OPEN}</span>`;
}

function ovenButton(oven, index, label) {
  const baking = Boolean(oven.good);
  const said = baking ? `Take out the ${GOOD_NAME[oven.good]}` : label;
  return `
    <button class="bk-oven${baking ? ' is-hot' : ''}" type="button" data-act="oven" data-index="${index}" data-stage="${oven.stage || 0}" aria-label="${said}">
      <span class="bk-oven-crown"></span>
      <span class="bk-oven-body">
        <span class="bk-oven-mouth">${baking ? goodSvg(oven.good, crust(oven.stage)) : '<span class="bk-rack-line"></span><span class="bk-rack-line"></span>'}</span>
      </span>
      <span class="bk-oven-foot"></span>
    </button>
  `;
}

function doughAct(shop) {
  if (!shop?.active) return '';
  if (shop.active.shaped) return 'put';
  if (mixReady(shop.active.mix, shop.active.good)) return 'shape';
  return '';
}

function scene(progress, shop) {
  const count = ovenCount(progress);
  const ovens = shop.ovens.slice(0, count).map((oven, index) => ovenButton(oven, index, index === 0 ? 'Oven' : 'Second oven')).join('');
  const hired = Object.values(progress.helpers).filter(Boolean);
  const crew = hired.map((id) => `<span class="bk-helper">${doll(id, `bk-hand-${id}`)}</span>`).join('');
  const bagGoods = [];
  for (const good of ['loaf', 'muffin', 'roll']) {
    for (let i = 0; i < (shop.bag?.[good] || 0); i += 1) bagGoods.push(good);
  }
  const customer = shop.order
    ? `<div class="bk-customer" data-who="${shop.order.id}">${doll(shop.order.id, `bk-guest-${shop.order.id}`)}</div>`
    : '';
  const windowGoods = progress.upgrades.rolls
    ? `${goodSvg('loaf', '#D4A857')}${goodSvg('roll', '#D4A857')}`
    : `${goodSvg('loaf', '#D4A857')}${goodSvg('muffin', '#E6D5B8')}`;
  const act = doughAct(shop);
  const actAttr = act ? ` data-act="${act}"` : '';
  const live = act ? ' is-live' : '';
  const doughLabel = act === 'put' ? 'Put the dough in the oven' : 'Shape the dough';
  return `
    <div class="bk-scene" data-ovens="${count}">
      <div class="bk-outside">
        <span class="bk-hill" aria-hidden="true"></span>
        ${progress.upgrades.bench ? `<span class="bk-bench" aria-hidden="true">${block({ w: 108, h: 26, fill: PALETTE.oak, id: 'bk-bench-wood', label: 'bench' })}</span>` : ''}
      </div>
      <div class="bk-room">
        <div class="bk-window${progress.upgrades.window ? ' is-full' : ''}" aria-hidden="true">
          <span class="bk-muntin"></span>
          ${progress.upgrades.window ? windowGoods : ''}
        </div>
        <div class="bk-menu" aria-hidden="true">
          ${goodSvg('loaf', '#E6D5B8')}
          ${goodSvg('muffin', '#E6D5B8')}
          ${progress.upgrades.rolls ? goodSvg('roll', '#D4A857') : ''}
        </div>
        <div class="bk-shelf" aria-hidden="true">${plantSvg()}${pinSvg()}</div>
        <div class="bk-ovens">${ovens}</div>
        <div class="bk-crew" aria-hidden="true">
          ${crew}
          <span class="bk-audrey">${doll('audrey', 'bk-shop-audrey')}</span>
        </div>
      </div>
      <div class="bk-counter">
        <div class="bk-bowl" aria-hidden="true">
          ${bowlBack()}
          <canvas class="bk-dough${live}"${actAttr} width="180" height="120" ${act ? `role="button" aria-label="${doughLabel}"` : 'aria-hidden="true"'}></canvas>
          ${bowlLip()}
        </div>
        <div class="bk-rack-wrap">
          ${tray({ w: 168, h: 96, fill: PALETTE.oak, id: 'bk-cool-tray', label: 'cooling tray' })}
          <canvas class="bk-rack" width="150" height="78" aria-hidden="true"></canvas>
        </div>
        <div class="bk-bag" aria-hidden="true">${bagSvg(bagGoods)}</div>
        ${customer}
      </div>
    </div>
  `;
}

function shop(state) {
  const { progress, shop: day } = state;
  return `
    <div class="bk-shop">
      ${scene(progress, day)}
      <div class="bk-work">
        ${orderCard(day)}
        <div class="bk-tray">${trayRow(day, progress)}</div>
      </div>
    </div>
  `;
}

function priceBoard(progress) {
  const choices = [1, 2, 3];
  const buttons = choices.map((price) => {
    const marks = Array.from({ length: neighborMarks(price) }, () => `<i class="bk-neighbor">${neighborSvg()}</i>`).join('');
    const on = progress.price === price;
    return `
      <button class="bk-choice${on ? ' is-on' : ''}" type="button" data-price="${price}" aria-label="${price} coin${price === 1 ? '' : 's'} each" aria-pressed="${on}">
        <span class="bk-choice-coins">${coins(price)}</span>
        <span class="bk-neighbors">${marks}</span>
      </button>
    `;
  }).join('');
  return `
    <div class="bk-panel">
      <p class="bk-panel-name">Price</p>
      <div class="bk-choices">${buttons}</div>
    </div>
  `;
}

function hireBoard(progress) {
  const cards = HELPERS.map((item) => {
    const owned = progress.helpers[item.step] === item.id;
    const blocked = progress.helpers[item.step] && !owned;
    const can = !owned && !blocked && progress.coins >= item.cost;
    const state = owned || blocked ? ' is-owned' : can ? ' is-can' : ' is-wait';
    const name = CAST[item.id].name;
    const said = owned ? `${name}, yours` : `${name}, ${item.cost} coins`;
    return `
      <button class="bk-buy${state}" type="button" data-hire="${item.id}" aria-label="${said}" aria-pressed="${owned}">
        <span class="bk-buy-person">${doll(item.id, `bk-hire-${item.id}`)}</span>
        <span class="bk-buy-art">${stepSvg(item.step)}</span>
        <span class="bk-buy-name">${name}</span>
        <span class="bk-buy-step">${STEP_NAME[item.step]}</span>
        <span class="bk-cost">${owned || blocked ? `${checkSvg()}<b>Yours</b>` : `${coinSvg()}<b>${item.cost}</b>`}</span>
      </button>
    `;
  }).join('');
  return `
    <div class="bk-panel">
      <p class="bk-panel-name">Help</p>
      <div class="bk-market">${cards}</div>
    </div>
  `;
}

function growBoard(progress) {
  const cards = UPGRADES.map((item) => {
    const owned = progress.upgrades[item.id];
    const can = !owned && progress.coins >= item.cost;
    const state = owned ? ' is-owned' : can ? ' is-can' : ' is-wait';
    const name = UPGRADE_NAME[item.id];
    const said = owned ? `${name}, yours` : `${name}, ${item.cost} coins`;
    return `
      <button class="bk-buy${state}" type="button" data-upgrade="${item.id}" aria-label="${said}" aria-pressed="${owned}">
        <span class="bk-buy-art">${upgradeSvg(item.id)}</span>
        <span class="bk-buy-name">${name}</span>
        <span class="bk-cost">${owned ? `${checkSvg()}<b>Yours</b>` : `${coinSvg()}<b>${item.cost}</b>`}</span>
      </button>
    `;
  }).join('');
  return `
    <div class="bk-panel">
      <p class="bk-panel-name">Shop</p>
      <div class="bk-market">${cards}</div>
    </div>
  `;
}

function pictureRow(goods) {
  const icons = [];
  for (const good of ['loaf', 'muffin', 'roll']) {
    for (let i = 0; i < (goods?.[good] || 0) && icons.length < 8; i += 1) icons.push(goodSvg(good, '#D4A857'));
  }
  if (!icons.length) return `<span class="bk-ledger-empty" aria-hidden="true"></span>`;
  return icons.join('');
}

function ledger(state) {
  const book = state.ledger || { sold: { loaf: 0, muffin: 0, roll: 0 }, earned: 0, spent: 0, box: state.progress.coins };
  const earned = Math.min(8, book.earned || 0);
  const spent = Math.min(8, book.spent || 0);
  return `
    <div class="bk-ledger">
      <div class="bk-ledger-card">
        <div class="bk-ledger-row" aria-label="Baked">${pictureRow(book.sold)}</div>
        <div class="bk-ledger-row" aria-label="${book.earned || 0} coins earned">${coins(earned)}</div>
        <div class="bk-ledger-row is-out" aria-label="${book.spent || 0} coins spent">${coins(spent)}</div>
        ${cashBox(book.box || 0)}
        <button class="bk-open" type="button" aria-label="Open the shop">${OPEN}</button>
      </div>
      <p class="bk-credit">${VOICE_CREDIT}</p>
    </div>
  `;
}

function gate() {
  return `
    <div class="bk-gate">
      <button class="bk-play" type="button" aria-label="Tap to play">
        <span class="bk-gate-art">${gateArt()}</span>
        <span class="bk-gate-audrey">${doll('audrey', 'bk-gate-audrey')}</span>
      </button>
    </div>
  `;
}

function body(state) {
  if (state.view === 'price') return priceBoard(state.progress);
  if (state.view === 'hire') return hireBoard(state.progress);
  if (state.view === 'grow') return growBoard(state.progress);
  if (state.view === 'ledger') return ledger(state);
  if (state.view === 'shop') return shop(state);
  return gate();
}

export function markup(state) {
  const playing = state.view === 'shop' || state.view === 'price' || state.view === 'hire' || state.view === 'grow';
  const pressed = (name) => (state.view === name ? 'true' : 'false');
  return `
    <section class="screen bk" data-game="bakery" data-view="${state.view}" aria-label="Audrey's Bakery">
      <header class="bk-bar">
        <button class="home-btn" type="button" aria-label="Home">${HOME}</button>
        ${cashBox(state.progress.coins)}
        ${playing ? `<button class="bk-icon bk-tool" type="button" data-panel="price" aria-label="Price" aria-pressed="${pressed('price')}">${PRICE}</button>` : ''}
        ${playing ? `<button class="bk-icon bk-tool" type="button" data-panel="hire" aria-label="Help" aria-pressed="${pressed('hire')}">${HIRE}</button>` : ''}
        ${playing ? `<button class="bk-icon bk-tool" type="button" data-panel="grow" aria-label="Shop" aria-pressed="${pressed('grow')}">${GROW}</button>` : ''}
        ${playing ? `<button class="bk-icon bk-close" type="button" aria-label="Close shop">${CLOSE}</button>` : ''}
        <button class="bk-icon bk-speak" type="button" aria-label="Read aloud">${SPEAKER}</button>
      </header>
      <div class="bk-body">
        ${body(state)}
      </div>
      <p class="bk-line">${state.line || LINES.gate}</p>
    </section>
  `;
}
