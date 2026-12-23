// Coins (4.1, 4.3): count out an exact price, or count up to give change.
import { installDefs, fill, lin, shadow, hi, svg, text } from '../art/svgkit.js';
import { PAL } from '../art/palette.js';
import { createDnd, within, center, asPiece } from './dnd.js';
import { pool, sumOf, goal } from '../rules/coins.js';

const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const KIND = { 1: ['pink', 72], 2: ['mint', 84], 5: ['gold', 90] };
/** A phone on its side has coins of 60 to 76 px, the smallest that can still be told apart and tapped. */
const SIDE_K = 0.78;

function coinSvg(v, size) {
  const [k] = KIND[v] || KIND[1];
  const r = size / 2;
  let s = shadow(r, size - 3, r * 0.9, 6);
  s += `<circle cx="${r}" cy="${r - 2}" r="${r - 3}" fill="${v === 5 ? fill('cherry') : fill(k)}"/>`;
  s += `<circle cx="${r}" cy="${r - 2}" r="${r - 9}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-dasharray="${v === 1 ? '0' : v === 2 ? '5 4' : '2 3'}"/>`;
  s += `<circle cx="${r}" cy="${r - 2}" r="${r - 14}" fill="${v === 5 ? fill('gold') : fill(k)}" fill-opacity=".85"/>`;
  s += text(r, r + size * 0.1 - 2, v, size * 0.44, '#fff', v === 5 ? PAL.cherry[3] : PAL[k][3]);
  s += hi(r * 0.62, r * 0.5, r * 0.22, r * 0.09, -35);
  return svg(size, size, s);
}

export function mount(host, ctx) {
  installDefs();
  const d = ctx.data;
  const { w: W, h: H } = ctx.area;
  const land = W >= H * 1.3 && !ctx.side;
  const coins = pool(d);
  const kScale = ctx.side ? SIDE_K : 1;
  const sizeOfV = (v) => Math.round(KIND[v][1] * kScale);
  const exact = d.mode === 'exact';
  host.innerHTML = '';
  const back = document.createElement('div');
  back.className = 'layer';
  const front = document.createElement('div');
  front.className = 'layer';
  host.append(back, front);
  const counter = land ? { x: W * 0.3, y: H * 0.12, w: W * 0.4, h: H * 0.66 } : { x: W * 0.06, y: H * 0.06, w: W * 0.88, h: H * 0.42 };
  const purse = land ? { x: W * 0.01, y: H * 0.12, w: W * 0.27, h: H * 0.84 } : { x: W * 0.04, y: H * 0.52, w: W * 0.92, h: H * 0.46 };
  // the purse: coins in rows of as many as fit its width without touching; if the rows are too many for its height, every coin shrinks a little
  // the purse's name is lettered above the coins (a smaller gap on a phone on its side)
  const headOff = ctx.side ? 28 : land ? 70 : 44;
  const baseMax = Math.max(...coins.map(sizeOfV));
  // (the second row may hang a little below the purse's drawn edge, as it always has)
  const plan = (per) => ({ per, k: Math.min(1, purse.w / per / (baseMax - 2), land ? (purse.h * 1.25 - headOff - 10) / (Math.ceil(coins.length / per) * (baseMax + 10)) : (purse.h - headOff - 10) / (Math.ceil(coins.length / per) * (baseMax + 14))) });
  const best = (land ? [plan(3), plan(2)] : [plan(6), plan(3)]).reduce((a, b) => (b.k > a.k + 0.001 ? b : a));
  const perRow = best.per;
  const fitK = best.k;
  const coinSz = (v) => Math.round(sizeOfV(v) * fitK);
  const rowStep = Math.round((baseMax + (land ? 10 : 14)) * fitK);
  const homes = coins.map((v, i) => {
    const sz = coinSz(v);
    const col = i % perRow; const row = Math.floor(i / perRow);
    const cellW = purse.w / perRow;
    return { x: purse.x + cellW * col + (cellW - sz) / 2, y: purse.y + headOff + row * rowStep, w: sz, h: sz };
  });
  const placedPos = (s, k) => {
    const i = s.placed[k];
    const sz = sizeOfV(coins[i]);
    const per = Math.max(3, Math.floor(counter.w / 100));
    const col = k % per; const row = Math.floor(k / per);
    return { x: counter.x + 18 + col * (counter.w - 36) / per + ((counter.w - 36) / per - sz) / 2, y: counter.y + counter.h * 0.34 + row * 92, w: sz, h: sz };
  };
  const jarR = land ? { x: W * 0.76, y: H * 0.1, w: W * 0.2, h: H * 0.8 } : null;

  function drawBack(s) {
    const total = sumOf(d, s);
    const shown = exact ? total : d.price + total;
    const wantTop = exact ? d.price : d.paid;
    let g = '';
    // the shop counter tray
    g += `<rect x="${counter.x}" y="${counter.y}" width="${counter.w}" height="${counter.h}" rx="28" fill="#14244F" fill-opacity=".6" stroke="#E8F3FF" stroke-opacity=".4" stroke-width="3"/>`;
    g += `<rect x="${counter.x + 10}" y="${counter.y + 10}" width="${counter.w - 20}" height="${counter.h - 20}" rx="20" fill="${lin('cocoa')}" fill-opacity=".7"/>`;
    // the running total and the price tag
    const tagX = counter.x + counter.w - 150;
    g += `<g transform="translate(${counter.x + 28} ${counter.y + 26})"><rect width="120" height="74" rx="18" fill="#E8F3FF"/><text x="60" y="52" text-anchor="middle" font-family="Andika" font-weight="700" font-size="46" fill="#3E2014">${shown}</text><text x="60" y="-6" text-anchor="middle" font-family="Andika" font-weight="700" font-size="16" fill="#E8F3FF">${exact ? 'on the counter' : 'counting up'}</text></g>`;
    g += `<g transform="translate(${tagX} ${counter.y + 26})"><path d="M0 14 L16 0 H120 V74 H16 Z" fill="${fill('gold')}"/><circle cx="16" cy="14" r="5" fill="#3E2014"/><text x="70" y="52" text-anchor="middle" font-family="Andika" font-weight="700" font-size="${exact ? 46 : 40}" fill="#fff" stroke="${PAL.gold[3]}" stroke-width="3" paint-order="stroke">${exact ? d.price : d.price}</text><text x="70" y="-6" text-anchor="middle" font-family="Andika" font-weight="700" font-size="16" fill="#E8F3FF">${exact ? 'price' : 'the bun costs'}</text></g>`;
    if (!exact) g += `<g transform="translate(${tagX} ${counter.y + 126})"><circle cx="60" cy="40" r="42" fill="${fill('cherry')}"/><text x="60" y="54" text-anchor="middle" font-family="Andika" font-weight="700" font-size="42" fill="#fff" stroke="${PAL.cherry[3]}" stroke-width="3" paint-order="stroke">${d.paid}</text><text x="60" y="-6" text-anchor="middle" font-family="Andika" font-weight="700" font-size="16" fill="#E8F3FF">Luke gave</text></g>`;
    // the bun on a plate
    const bx = counter.x + counter.w * 0.5; const by = counter.y + counter.h - 38;
    const wrapped = exact ? total === d.price : d.price + total === d.paid;
    g += `<ellipse cx="${bx}" cy="${by + 6}" rx="52" ry="14" fill="#E8F3FF"/><ellipse cx="${bx}" cy="${by - 8}" rx="38" ry="22" fill="${fill('bread')}"/>${hi(bx - 14, by - 18, 10, 4, -20)}`;
    if (wrapped) g += `<path d="M${bx - 40} ${by - 6} Q${bx} ${by + 22} ${bx + 40} ${by - 6} L${bx + 34} ${by - 30} Q${bx} ${by - 44} ${bx - 34} ${by - 30} Z" fill="#E8F3FF" fill-opacity=".9" stroke="${PAL.pink[1]}" stroke-width="3"/>`;
    // the purse
    if (land) {
      g += `<path d="M${purse.x + 30} ${purse.y + 8} Q${purse.x + purse.w / 2} ${purse.y - 12} ${purse.x + purse.w - 30} ${purse.y + 8} L${purse.x + purse.w - 6} ${purse.y + purse.h - 12} Q${purse.x + purse.w / 2} ${purse.y + purse.h + 6} ${purse.x + 6} ${purse.y + purse.h - 12} Z" fill="${lin('cocoa')}" fill-opacity=".9"/>`;
      g += `<text x="${purse.x + purse.w / 2}" y="${purse.y + 44}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="20" fill="#E8F3FF">${exact ? 'The purse' : 'The till'}</text>`;
    } else {
      g += `<rect x="${purse.x}" y="${purse.y}" width="${purse.w}" height="${purse.h}" rx="28" fill="${lin('cocoa')}" fill-opacity=".9"/><text x="${purse.x + 24}" y="${purse.y + 38}" font-family="Andika" font-weight="700" font-size="20" fill="#E8F3FF">${exact ? 'The purse' : 'The till'}</text>`;
    }
    // the jar on its hook, only for show
    if (jarR) {
      const jx = jarR.x + jarR.w / 2;
      g += `<line x1="${jx}" y1="0" x2="${jx}" y2="${jarR.y + 20}" stroke="#E8F3FF" stroke-opacity=".6" stroke-width="3"/><rect x="${jx - 50}" y="${jarR.y + 20}" width="100" height="130" rx="22" fill="#E8F3FF" fill-opacity=".25" stroke="#E8F3FF" stroke-width="3"/><rect x="${jx - 54}" y="${jarR.y + 8}" width="108" height="20" rx="8" fill="${lin('gold')}"/>${[0, 1, 2, 3].map((i) => `<circle cx="${jx - 30 + i * 20}" cy="${jarR.y + 128 - (i % 2) * 8}" r="11" fill="${fill('gold')}"/>`).join('')}<text x="${jx}" y="${jarR.y + 188}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="18" fill="#E8F3FF">Bread for anyone</text>`;
    }
    back.innerHTML = svg(W, H, g);
    const tgt = document.createElement('div');
    tgt.className = 'tgt';
    tgt.dataset.target = 'counter';
    tgt.dataset.test = 'counter';
    tgt.tabIndex = 0;
    tgt.setAttribute('role', 'button');
    tgt.setAttribute('aria-label', exact ? `Counter, ${total} of ${d.price}` : `Luke's hand, ${total} given`);
    Object.assign(tgt.style, { left: `${counter.x}px`, top: `${counter.y}px`, width: `${counter.w}px`, height: `${counter.h}px` });
    back.append(tgt);
  }

  function render(s) {
    drawBack(s);
    front.innerHTML = '';
    coins.forEach((v, i) => {
      const k = s.placed.indexOf(i);
      const r = k >= 0 ? placedPos(s, k) : homes[i];
      const el = document.createElement('div');
      asPiece(el, { kind: 'coin', i, v, placed: k >= 0 }, `${v}-coin${k >= 0 ? ', on the counter' : ''}`);
      el.dataset.test = `coin-${i}`;
      Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, minWidth: '0', minHeight: '0', pointerEvents: 'auto' });
      el.innerHTML = coinSvg(v, r.w);
      front.append(el);
    });
  }

  const say = (n) => { try { ctx.app.speech.speak(NUM[n] || String(n), 'narrator'); } catch { /* quiet */ } };
  const dnd = createDnd(host, {
    bump: ctx.bump,
    pick: () => ctx.score.pick(),
    resolve(piece, p) {
      if (within(p, counter, 18)) return { kind: 'counter' };
      if (within(p, purse, 0)) return { kind: 'purse' };
      return null;
    },
    keyTarget(piece, el) { return el.dataset.target === 'counter' ? { kind: 'counter' } : null; },
    tapEmpty() { ctx.tip('coins', 'drop'); },
    dropEmpty(piece) { if (!piece.placed) ctx.tip('coins', 'drop'); return false; },
    drop(piece, target) {
      if (target.kind === 'counter') {
        if (piece.placed) return true;
        const r = ctx.dispatch({ t: 'put', i: piece.i });
        if (r.ok) { ctx.score.coin(piece.v); say(exact ? r.fx.total : d.price + r.fx.total); }
        return r.ok;
      }
      if (piece.placed) return ctx.dispatch({ t: 'back', i: piece.i }).ok;
      return true;
    },
  });
  const board = {
    render(s, fx) { dnd.clear(); render(s); },
    refuse(r) {
      ctx.tip('coins', 'over');
      const el = front.querySelector(`[data-test="coin-${r.i}"]`);
      el?.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-30px)' }, { transform: 'translateY(0)' }], { duration: 500 });
    },
    solvedMoment() {
      // the coins slide into the jar
      front.querySelectorAll('.pc').forEach((el) => { if (el.__piece.placed && jarR) el.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${jarR.x + jarR.w / 2 - parseFloat(el.style.left)}px, ${jarR.y + 80 - parseFloat(el.style.top)}px) scale(.5)`, opacity: 0.2 }], { duration: 1100, delay: 700, fill: 'forwards' }); });
    },
    rects(a) {
      const s = ctx.state();
      if (a.t === 'put') return { from: homes[a.i], to: counter };
      const k = s.placed.indexOf(a.i);
      return { from: placedPos(s, Math.max(0, k)), to: purse };
    },
    gestures(a, s) {
      const st = s || ctx.state();
      if (a.t === 'put') { const f = center(homes[a.i]); const t = center(counter); return [{ kind: 'drag', x: f.x, y: f.y, x2: t.x, y2: t.y, label: 'put a coin' }]; }
      const k = st.placed.indexOf(a.i);
      const f = center(placedPos(st, Math.max(0, k))); const t = center(purse);
      return [{ kind: 'drag', x: f.x, y: f.y, x2: t.x, y2: t.y, label: 'take a coin back' }];
    },
    destroy() { dnd.destroy(); },
  };
  board.render(ctx.state(), null);
  return board;
}
