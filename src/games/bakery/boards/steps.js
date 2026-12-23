// The recipe in order (2.1): enamel cards on a strip, with a bowl that shows the dough.
import { installDefs, fill, lin, shadow, hi, svg, text } from '../art/svgkit.js';
import { PAL } from '../art/palette.js';
import { createDnd, within, center, asPiece } from './dnd.js';
import { doughStage } from '../rules/steps.js';

export const PICS = {
  oven: '<path d="M10 26 H50 V52 H10 Z" fill="#9CB8E0"/><path d="M16 32 H44 V46 H16 Z" fill="#FF9E3F"/><path d="M30 6 C22 14 36 18 30 26 C42 22 44 12 34 4 Z" fill="#FF7A2A"/>',
  bake: '<path d="M8 28 H52 V52 H8 Z" fill="#9CB8E0"/><ellipse cx="30" cy="42" rx="14" ry="8" fill="#D98F3B"/><path d="M22 40 L26 44 M30 38 L34 44 M38 40 L40 44" stroke="#F4D9A3" stroke-width="2.4"/><path d="M14 14 Q20 6 26 14 M34 14 Q40 6 46 14" stroke="#FF9E3F" stroke-width="3" fill="none"/>',
  knead: '<ellipse cx="30" cy="40" rx="20" ry="10" fill="#F4D9A3"/><path d="M8 22 Q18 14 28 28 M52 22 Q42 14 32 28" stroke="#FFD0B0" stroke-width="9" fill="none" stroke-linecap="round"/>',
  yeast: '<ellipse cx="30" cy="38" rx="14" ry="11" fill="#D98F3B"/><circle cx="44" cy="16" r="6" fill="none" stroke="#7FA6DE" stroke-width="3"/><circle cx="32" cy="10" r="4" fill="none" stroke="#7FA6DE" stroke-width="3"/><circle cx="18" cy="18" r="3" fill="none" stroke="#7FA6DE" stroke-width="3"/>',
  rise: '<path d="M8 52 H52 V44 Q30 6 8 44 Z" fill="#F4D9A3"/><path d="M30 8 V2 M20 12 L16 6 M40 12 L44 6" stroke="#FF86B3" stroke-width="3" stroke-linecap="round"/>',
  flour: '<path d="M16 12 H44 L50 52 H10 Z" fill="#F3F8FF" stroke="#9CB8E0" stroke-width="3"/><path d="M20 12 L26 4 H34 L40 12" fill="#9CB8E0"/>',
  shape: '<ellipse cx="30" cy="44" rx="22" ry="9" fill="#F4D9A3"/><path d="M6 20 Q16 10 24 30 M54 20 Q44 10 36 30" stroke="#FFD0B0" stroke-width="8" fill="none" stroke-linecap="round"/>',
};

function cardSvg(card, w, h) {
  let s = `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="16" fill="#E8F3FF" stroke="${PAL.pink[1]}" stroke-width="5"/>`;
  s += `<rect x="9" y="9" width="${w - 18}" height="${h * (h < 104 ? 0.38 : 0.45)}" rx="10" fill="${PAL.snow[0]}"/>`;
  const compact = h < 104;
  s += `<g transform="translate(${compact ? (w - 60 * 0.62) / 2 : (w - 60) / 2} ${compact ? 8 : h * 0.1}) scale(${compact ? 0.62 : 1})">${PICS[card.id] || ''}</g>`;
  // the label wraps onto two lines; the type shrinks (never below 15 px) until the longest line fits with room to spare
  const words = card.label.split(' ');
  const lines = words.length > 2 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : words.length === 2 && card.label.length > 9 ? words : [card.label];
  const longest = Math.max(...lines.map((l) => l.length));
  const fs = Math.max(15, Math.min(20, (w - 16) / (longest * 0.6)));
  lines.forEach((l, i) => { s += `<text x="${w / 2}" y="${(compact ? h * 0.66 : h * 0.7) + i * (fs + 3)}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="${fs.toFixed(1)}" fill="#3E2014">${l}</text>`; });
  s += hi(w * 0.2, 16, 12, 3, 0);
  return svg(w, h, s);
}

function bowlSvg(stage, w, h) {
  const cx = w / 2;
  let s = shadow(cx, h - 4, w * 0.5, 8);
  s += `<path d="M6 ${h * 0.42} Q10 ${h * 0.95} ${cx} ${h * 0.95} Q${w - 10} ${h * 0.95} ${w - 6} ${h * 0.42} Z" fill="${fill('mint')}"/>`;
  s += `<ellipse cx="${cx}" cy="${h * 0.42}" rx="${cx - 4}" ry="${h * 0.12}" fill="${PAL.mint[3]}"/>`;
  const sy = h * 0.42;
  const dome = (k, color) => `<path d="M${14} ${sy + 2} Q${cx} ${sy - h * k} ${w - 14} ${sy + 2} Z" fill="${color}"/>`;
  switch (stage) {
    case 'foam': s += `<ellipse cx="${cx}" cy="${sy + 3}" rx="${cx - 14}" ry="${h * 0.08}" fill="#E8C98E"/>${[0.3, 0.45, 0.6, 0.7].map((f, i) => `<circle cx="${w * f}" cy="${sy - 2 + (i % 2) * 4}" r="${4 + (i % 2) * 2}" fill="#fff" fill-opacity=".85"/>`).join('')}`; break;
    case 'dough': s += dome(0.2, '#F4D9A3'); break;
    case 'kneaded': s += dome(0.26, '#FFE6B8') + `<path d="M${w * 0.3} ${sy - h * 0.1} Q${w * 0.45} ${sy - h * 0.22} ${w * 0.6} ${sy - h * 0.12}" stroke="#fff" stroke-opacity=".8" stroke-width="4" fill="none" stroke-linecap="round"/>`; break;
    case 'risen': s += dome(0.42, '#FFE6B8') + [0.3, 0.45, 0.58, 0.4].map((f, i) => `<circle cx="${w * f}" cy="${sy - h * (0.1 + (i % 3) * 0.06)}" r="2.4" fill="#fff" fill-opacity=".8"/>`).join(''); break;
    case 'shaped': s += `<ellipse cx="${cx}" cy="${sy - h * 0.1}" rx="${cx - 18}" ry="${h * 0.16}" fill="#F4D9A3"/><path d="M${w * 0.25} ${sy - h * 0.1} Q${cx} ${sy - h * 0.05} ${w * 0.75} ${sy - h * 0.1}" stroke="#D98F3B" stroke-width="3" fill="none"/>`; break;
    case 'baked': s += `<ellipse cx="${cx}" cy="${sy - h * 0.12}" rx="${cx - 16}" ry="${h * 0.19}" fill="${fill('bread')}"/><path d="M${w * 0.3} ${sy - h * 0.2} l8 12 M${w * 0.45} ${sy - h * 0.24} l8 12 M${w * 0.6} ${sy - h * 0.2} l8 12" stroke="#F4D9A3" stroke-width="4" stroke-linecap="round"/>${hi(w * 0.34, sy - h * 0.26, 10, 3, -20)}`; break;
    default: break;
  }
  s += `<path d="M6 ${h * 0.42} Q10 ${h * 0.95} ${cx} ${h * 0.95} Q${w - 10} ${h * 0.95} ${w - 6} ${h * 0.42}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>`;
  s += `<ellipse cx="${cx}" cy="${h * 0.42}" rx="${cx - 4}" ry="${h * 0.12}" fill="none" stroke="${PAL.mint[0]}" stroke-width="4"/>`;
  s += hi(w * 0.2, h * 0.62, 8, 4);
  return svg(w, h, s);
}

export function mount(host, ctx) {
  installDefs();
  const d = ctx.data;
  const { w: W, h: H } = ctx.area;
  host.innerHTML = '';
  const back = document.createElement('div');
  back.className = 'layer';
  const front = document.createElement('div');
  front.className = 'layer';
  host.append(back, front);
  const gap = 6;
  const bowlW = 150;
  // three arrangements: bowl beside the strip (wide), bowl above one row of seven (tall), or two rows of 4 and 3 (phone)
  const cwWide = Math.min(100, (W - bowlW - 24 - 6 * gap - 16) / 7);
  const cwOne = Math.min(100, (W - 6 * gap - 16) / 7);
  // a phone on its side may use 56 px cards, so that the seven fit in one row
  const minCw = ctx.side ? 56 : 84;
  const mode = cwWide >= minCw && W >= H * 1.3 ? 'wide' : cwOne >= minCw ? 'one' : 'two';
  const cols = mode === 'two' ? 4 : 7;
  const rows = mode === 'two' ? 2 : 1;
  const cw = mode === 'wide' ? cwWide : mode === 'one' ? cwOne : Math.min(100, (W - 3 * gap - 16) / 4);
  const bowlHs = ctx.side ? 84 : 120;
  const ch = ctx.side && mode !== 'two' ? Math.min(76, (H - 24 - (mode === 'wide' ? 0 : bowlHs + 14)) / 2 - 10) : Math.min(mode === 'two' ? 100 : 120, mode === 'two' ? (H - 110 - 4 * gap - 52) / 4 : H * 0.36);
  const stripW = cols * (cw + gap) - gap;
  const bowlH = mode === 'wide' ? Math.min(130, ch + 6) : mode === 'one' ? bowlHs : 96;
  const bw2 = mode === 'two' ? 120 : bowlW;
  const geo = {};
  const blockH = rows * (ch + gap) - gap;
  if (mode === 'wide') {
    geo.bowl = { x: 4, y: 6, w: bw2, h: bowlH };
    geo.stripX = bw2 + 24 + Math.max(0, (W - bw2 - 24 - stripW) / 2);
    geo.stripY = 10;
  } else {
    geo.bowl = { x: W / 2 - bw2 / 2, y: 2, w: bw2, h: bowlH };
    geo.stripX = (W - stripW) / 2;
    geo.stripY = bowlH + 14;
  }
  geo.trayY = H - blockH - 6;
  geo.strip = { x: geo.stripX - 8, y: geo.stripY - 8, w: stripW + 16, h: blockH + 16 };
  geo.trayX = (W - stripW) / 2;
  geo.tray = { x: 0, y: geo.trayY - 10, w: W, h: blockH + 20 };
  const slot = (i) => ({ x: geo.stripX + (i % cols) * (cw + gap), y: geo.stripY + Math.floor(i / cols) * (ch + gap), w: cw, h: ch });
  const trayHome = (k) => ({ x: geo.trayX + (k % cols) * (cw + gap), y: geo.trayY + Math.floor(k / cols) * (ch + gap), w: cw, h: ch });
  let tipBubble = null;

  function render(s) {
    back.innerHTML = '';
    front.innerHTML = '';
    // the strip of sockets
    const stripEl = document.createElement('div');
    stripEl.dataset.target = 'strip';
    stripEl.dataset.test = 'strip';
    stripEl.className = 'tgt';
    stripEl.setAttribute('role', 'button');
    stripEl.tabIndex = 0;
    stripEl.setAttribute('aria-label', 'Recipe strip');
    Object.assign(stripEl.style, { left: `${geo.strip.x}px`, top: `${geo.strip.y}px`, width: `${geo.strip.w}px`, height: `${geo.strip.h}px`, borderRadius: '22px', background: 'linear-gradient(160deg, #FFF3EC 0%, #F6DDE2 55%, #E4BFCD 100%)', border: '4px solid #fff', boxShadow: '0 10px 14px rgba(70,20,50,.4), 0 14px 0 -4px #A8587C, inset 0 0 0 2px rgba(201,143,170,.45), inset 0 8px 0 rgba(255,255,255,.55)', pointerEvents: 'auto' });
    let inner = '';
    for (let i = 0; i < 7; i++) {
      const r = slot(i);
      inner += `<div style="position:absolute;left:${r.x - geo.strip.x}px;top:${r.y - geo.strip.y}px;width:${r.w}px;height:${r.h}px;border-radius:14px;border:3px dashed rgba(158,42,92,.5);background:rgba(255,255,255,.35);display:grid;place-items:center;font:700 30px Andika;color:rgba(158,42,92,.65)">${i + 1}</div>`;
    }
    stripEl.innerHTML = inner;
    const trayEl = document.createElement('div');
    trayEl.dataset.target = 'tray';
    trayEl.className = 'tgt';
    Object.assign(trayEl.style, { left: `${geo.tray.x}px`, top: `${geo.tray.y}px`, width: `${geo.tray.w}px`, height: `${geo.tray.h}px`, pointerEvents: 'none', borderRadius: '20px', background: 'linear-gradient(rgba(122,70,50,.0), rgba(60,30,20,.55))' });
    const bowlEl = document.createElement('div');
    bowlEl.className = 'tgt';
    bowlEl.dataset.test = 'bowl';
    Object.assign(bowlEl.style, { left: `${geo.bowl.x}px`, top: `${geo.bowl.y}px`, width: `${geo.bowl.w}px`, height: `${geo.bowl.h}px` });
    bowlEl.innerHTML = bowlSvg(doughStage(s.order), geo.bowl.w, geo.bowl.h);
    bowlEl.setAttribute('aria-label', `Mixing bowl: ${doughStage(s.order)}`);
    back.append(stripEl, trayEl, bowlEl);
    // cards on the strip: only the rightmost can be lifted again
    s.order.forEach((id, i) => {
      const card = d.cards.find((c) => c.id === id);
      const r = slot(i);
      const el = document.createElement('div');
      const last = i === s.order.length - 1;
      asPiece(el, { kind: 'card', id, placed: true, fixed: !last }, `${card.label}, step ${i + 1}${last ? ', tap to take back' : ''}`);
      if (!last) { el.classList.remove('pc'); el.tabIndex = -1; el.setAttribute('role', 'img'); }
      el.dataset.test = `placed-${id}`;
      Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, pointerEvents: last ? 'auto' : 'none', position: 'absolute' });
      el.innerHTML = cardSvg(card, r.w, r.h);
      front.append(el);
    });
    d.trayOrder.forEach((id, k) => {
      if (s.order.includes(id)) return;
      const card = d.cards.find((c) => c.id === id);
      const r = trayHome(k);
      const el = document.createElement('div');
      asPiece(el, { kind: 'card', id, placed: false }, card.label);
      el.dataset.test = `card-${id}`;
      Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, pointerEvents: 'auto' });
      el.innerHTML = cardSvg(card, r.w, r.h);
      front.append(el);
    });
  }

  const dnd = createDnd(host, {
    pick: () => ctx.score.pick(),
    resolve(piece, pt) {
      if (piece.placed) { if (within(pt, geo.tray, 0)) return { kind: 'tray' }; if (within(pt, geo.strip, 20)) return { kind: 'stay' }; return null; }
      if (within(pt, geo.strip, 28)) return { kind: 'strip' };
      return null;
    },
    keyTarget(piece, el) { return el.dataset.target === 'strip' ? { kind: 'strip' } : el.dataset.target === 'tray' ? { kind: 'tray' } : null; },
    drop(piece, target) {
      if (target.kind === 'strip') return ctx.dispatch({ t: 'place', id: piece.id }).ok;
      if (target.kind === 'tray') return ctx.dispatch({ t: 'take' }).ok;
      return true;
    },
  });

  const board = {
    render(s, fx) {
      dnd.clear();
      render(s);
      if (fx?.placed) ctx.score.accept();
      if (fx?.placed || fx?.taken) {
        const bowl = back.querySelector('[data-test="bowl"]');
        bowl?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1,.92)' }, { transform: 'scale(1)' }], { duration: 350 });
      }
    },
    refuse(r, a) {
      const el = front.querySelector(`[data-test="card-${a.id}"]`);
      el?.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 320 });
      // a one second picture over the bowl: what is missing
      tipBubble?.remove();
      const b = document.createElement('div');
      b.className = 'tipbubble';
      b.textContent = { yeast: 'Wake the yeast first', flour: 'No flour yet', knead: 'Needs kneading', rise: 'Not risen yet', shape: 'No shape yet', oven: 'Oven is cold' }[r.tip] || '';
      Object.assign(b.style, { left: `${geo.bowl.x}px`, top: `${geo.bowl.y + geo.bowl.h + 4}px` });
      host.append(b);
      tipBubble = b;
      setTimeout(() => b.remove(), 1400);
    },
    solvedMoment() {
      const bowl = back.querySelector('[data-test="bowl"]');
      bowl?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 900 });
    },
    rects(a) {
      if (a.t === 'place') { const k = d.trayOrder.indexOf(a.id); return { from: trayHome(k), to: slot(ctx.state().order.length) }; }
      return { from: slot(Math.max(0, ctx.state().order.length - 1)), to: geo.tray };
    },
    gestures(a, s) {
      if (a.t === 'place') {
        const k = d.trayOrder.indexOf(a.id);
        const from = center(trayHome(k));
        const to = center(slot((s || ctx.state()).order.length));
        return [{ kind: 'drag', x: from.x, y: from.y, x2: to.x, y2: to.y, label: `place ${a.id}` }];
      }
      const n = (s || ctx.state()).order.length;
      const from = center(slot(n - 1));
      const to = center(geo.tray);
      return [{ kind: 'drag', x: from.x, y: from.y, x2: to.x, y2: to.y, label: 'take back' }];
    },
    destroy() { dnd.destroy(); },
  };
  board.render(ctx.state(), null);
  return board;
}
