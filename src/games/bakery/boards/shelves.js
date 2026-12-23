// The warm corner (2.2): a kitchen wall with six spots of different warmth and four bowls of dough.
import { installDefs, fill, lin, shadow, hi, svg, slab } from '../art/svgkit.js';
import { PAL } from '../art/palette.js';
import { createDnd, within, center, asPiece } from './dnd.js';
import { bowlState } from '../rules/shelves.js';

const KIND = { bread: 'bread', buns: 'buns', slow: 'slow', pastry: 'pastry' };

function bowlArt(id, state, w = 110, h = 96) {
  const cx = w / 2;
  const by = h * 0.55;
  const pastry = id === 'pastry';
  const col = pastry ? '#F7E3B5' : id === 'buns' ? '#F4D9A3' : id === 'slow' ? '#E8C98E' : '#F4D9A3';
  let s = shadow(cx, h - 3, w * 0.48, 7);
  s += `<path d="M5 ${by} Q8 ${h - 6} ${cx} ${h - 6} Q${w - 8} ${h - 6} ${w - 5} ${by} Z" fill="${fill(pastry ? 'berry' : 'cream')}"/>`;
  const dome = (k, c = col) => `<path d="M12 ${by + 2} Q${cx} ${by - h * k} ${w - 12} ${by + 2} Z" fill="${c}"/>`;
  switch (state) {
    case 'awake': s += dome(0.4) + [0.32, 0.5, 0.62, 0.42].map((f, i) => `<circle cx="${w * f}" cy="${by - h * (0.1 + i * 0.05)}" r="${2 + (i % 2)}" fill="#fff" fill-opacity=".85"/>`).join('') + `<path d="M${cx - 10} ${by - h * 0.5} q5 -8 10 0 q5 8 10 0" stroke="#7BE0BC" stroke-width="3" fill="none" stroke-linecap="round"/>`; break;
    case 'fast': s += dome(0.5) + `<ellipse cx="${w * 0.2}" cy="${by - 2}" rx="10" ry="9" fill="#fff"/><ellipse cx="${w * 0.82}" cy="${by - 2}" rx="11" ry="10" fill="#fff"/><ellipse cx="${w * 0.5}" cy="${by - h * 0.46}" rx="16" ry="10" fill="#fff" fill-opacity=".9"/>`; break;
    case 'asleep': s += dome(0.12) + `<path d="M${w * 0.62} ${by - h * 0.3} h12 l-12 12 h12" stroke="#E8F3FF" stroke-width="3" fill="none" stroke-linecap="round"/>`; break;
    case 'sluggish': s += dome(0.22); break;
    case 'stopped': s += dome(0.1, '#E7E3D6') + `<ellipse cx="${cx}" cy="${by - 4}" rx="${w * 0.3}" ry="5" fill="#CFCABB"/>`; break;
    case 'firm': s += `<rect x="${w * 0.22}" y="${by - h * 0.28}" width="${w * 0.56}" height="${h * 0.3}" rx="6" fill="${col}"/><rect x="${w * 0.22}" y="${by - h * 0.28}" width="${w * 0.56}" height="8" rx="4" fill="#fff" fill-opacity=".55"/>`; break;
    case 'soft': s += `<path d="M${w * 0.14} ${by + 2} Q${w * 0.3} ${by - h * 0.28} ${cx} ${by - h * 0.14} Q${w * 0.72} ${by - h * 0.3} ${w * 0.86} ${by + 2} Z" fill="${col}"/>`; break;
    case 'melt': s += `<path d="M${w * 0.1} ${by + 2} Q${w * 0.3} ${by - h * 0.1} ${cx} ${by - h * 0.06} Q${w * 0.7} ${by - h * 0.12} ${w * 0.9} ${by + 2} Z" fill="${col}"/>${[0.3, 0.55, 0.75].map((f) => `<path d="M${w * f} ${by - 4} q-4 8 0 14 q4 -6 0 -14" fill="#FFE3A8"/>`).join('')}`; break;
    default: s += dome(0.16);
  }
  s += `<path d="M5 ${by} Q8 ${h - 6} ${cx} ${h - 6} Q${w - 8} ${h - 6} ${w - 5} ${by}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="3"/>`;
  s += `<ellipse cx="${cx}" cy="${by}" rx="${cx - 4}" ry="5" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>`;
  s += hi(w * 0.22, by + h * 0.18, 7, 3.4);
  return svg(w, h, s);
}

/** A glass thermometer on the wall: the number sits on a pill at the top, clear of the shelf below. */
function thermo(T, h = 70) {
  const f = Math.max(0.06, Math.min(1, T / 60));
  const top = 30;
  const warm = T >= 36 ? '#D81E4B' : T >= 22 ? '#FF9E3F' : '#5E8FE0';
  return svg(58, h + top + 30, `<rect x="2" y="1" width="54" height="26" rx="13" fill="#E8F3FF" stroke="#7FA6DE" stroke-width="2"/><text x="29" y="21" text-anchor="middle" font-family="Andika" font-weight="700" font-size="20" fill="#25407E">${T}</text><rect x="21" y="${top}" width="16" height="${h}" rx="8" fill="#E8F3FF" fill-opacity=".28" stroke="#E8F3FF" stroke-width="2.6"/><rect x="25.5" y="${top + 3 + (h - 6) * (1 - f)}" width="7" height="${(h - 6) * f + 6}" rx="3.5" fill="${warm}"/><circle cx="29" cy="${top + h + 7}" r="11" fill="${warm}" stroke="#E8F3FF" stroke-width="2.6"/><ellipse cx="25.5" cy="${top + h + 3}" rx="3.4" ry="2.2" fill="#fff" fill-opacity=".85"/><ellipse cx="25" cy="${top + 10}" rx="2" ry="6" fill="#fff" fill-opacity=".5"/>`);
}

export function mount(host, ctx) {
  installDefs();
  const d = ctx.data;
  const { w: W, h: H } = ctx.area;
  const land = W >= H * 1.2;
  host.innerHTML = '';
  const wall = document.createElement('div');
  wall.className = 'layer wall';
  const back = document.createElement('div');
  back.className = 'layer';
  const front = document.createElement('div');
  front.className = 'layer';
  host.append(wall, back, front);
  // every shelf is one unit: bowl on the plank, name plate under it, its own thermometer on the wall beside it
  const phone = W < 500;
  const k = phone ? 0.74 : 1;
  const bw = Math.round((land ? 112 : 104) * k);
  const bh = Math.round((land ? 96 : 90) * k);
  const step = Math.min(bw + 26, (W - 16) / 4);
  const wd = Math.round(150 * k);
  const thW = Math.round(58 * k);
  const unitW = wd + thW + 8;
  const U = bh + Math.round(92 * k);
  const cols = land ? 3 : 2;
  const rows = land ? 2 : 3;
  const colX = land ? [0.245, 0.51, 0.775] : phone ? [0.3, 0.74] : [0.3, 0.72];
  const Hu = H - bh - 44;
  const gap = Math.max(8, Math.min(22, (Hu - rows * U) / (rows + 1) / 2));
  const mt = Math.max(6, (Hu - rows * U - (rows - 1) * gap) / 2);
  const spot = {};
  d.slots.forEach((sl, i) => {
    const col = land ? Math.floor(i / 2) : Math.floor(i / 3);
    const row = land ? i % 2 : i % 3;
    // the unit is the thermometer then the shelf: the unit's centre is colX, the shelf sits right of the thermometer
    const cx = W * colX[col];
    spot[sl.id] = { x: cx + (thW + 8) / 2, y: mt + row * (U + gap) + bh + 4, tx: cx - unitW / 2, sl, col, row };
  });
  const hit = (id) => ({ x: spot[id].x - wd / 2 - 8, y: spot[id].y - bh - 14, w: wd + 16, h: bh + 56 * k });
  const trayRect = { x: 6, y: H - bh - 36, w: W - 12, h: bh + 32 };
  const trayHome = (i) => ({ x: W / 2 - (4 * step) / 2 + i * step + (step - bw) / 2, y: H - bh - 22, w: bw, h: bh });
  const dockHome = (id, w = bw, h = bh) => ({ x: spot[id].x - w / 2, y: spot[id].y - h + 4, w, h });
  // the drawn wall: warm rose wallpaper lit by the stove, a picture rail, a frosty window and a cool larder door behind their shelves
  wall.innerHTML = '';
  const bgSvg = (() => {
    const wp = spot.window;
    const lp = spot.larder;
    const rowTop = (r) => mt + r * (U + gap);
    const sw = land ? Math.round(W * 0.105) : Math.min(76, Math.round(W * colX[0] - unitW / 2 - 10));
    const sx = land ? Math.round(W * 0.016) : 6;
    const sy = rowTop(1) + (land ? bh * 0.7 : 0);
    const stove = sw >= 44;
    const stoveH = Hu + 30 - sy;
    const heat = { x: sx + sw / 2, y: sy + stoveH * 0.3 };
    let s = `<defs>
      <linearGradient id="sw-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6A3050"/><stop offset=".6" stop-color="#4E2240"/><stop offset="1" stop-color="#34162C"/></linearGradient>
      <pattern id="sw-pat" width="52" height="52" patternUnits="userSpaceOnUse"><path d="M26 5 L47 26 L26 47 L5 26 Z" fill="none" stroke="#FFC46B" stroke-opacity=".13" stroke-width="2"/><circle cx="26" cy="26" r="3" fill="#FFC46B" fill-opacity=".15"/></pattern>
      <radialGradient id="sw-warm" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFB05A" stop-opacity=".7"/><stop offset=".5" stop-color="#FF7A2A" stop-opacity=".22"/><stop offset="1" stop-color="#FF7A2A" stop-opacity="0"/></radialGradient>
      <radialGradient id="sw-cold" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9CC0F5" stop-opacity=".5"/><stop offset="1" stop-color="#7FA6DE" stop-opacity="0"/></radialGradient>
      <linearGradient id="sw-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E3470"/><stop offset="1" stop-color="#7FA2E0"/></linearGradient>
      <linearGradient id="sw-brick" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D4744D"/><stop offset="1" stop-color="#8E3F2A"/></linearGradient>
      <linearGradient id="sw-brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#B9791E"/><stop offset=".4" stop-color="#FFE3A8"/><stop offset="1" stop-color="#B9791E"/></linearGradient>
    </defs>`;
    s += `<rect x="0" y="0" width="${W}" height="${H}" rx="26" fill="url(#sw-wall)"/><rect x="0" y="0" width="${W}" height="${H}" rx="26" fill="url(#sw-pat)"/>`;
    // a gold picture rail near the top and a cocoa wainscot under the bowls' tray
    s += `<rect x="0" y="${mt - 2}" width="${W}" height="4" fill="#E9B766" fill-opacity=".5"/>`;
    // the frosty window behind the 'by the window' shelf, and the cool larder door behind its shelf
    const gx = wp.x - wd / 2 - thW - 14;
    const gw = wd + thW + 28;
    s += `<rect x="${gx}" y="${wp.y - bh - 18}" width="${gw}" height="${bh + 84 * k}" rx="14" fill="url(#sw-glass)" stroke="${PAL.mint[1]}" stroke-width="8"/><path d="M${gx} ${wp.y - bh / 2} H${gx + gw} M${gx + gw / 2} ${wp.y - bh - 18} V${wp.y + 66 * k - 4}" stroke="${PAL.mint[1]}" stroke-width="5"/><circle cx="${gx + gw * 0.8}" cy="${wp.y - bh + 14}" r="${9 * k}" fill="#E8F3FF"/><path d="M${gx + 8} ${wp.y + 54 * k} l22 -24 M${gx + gw - 8} ${wp.y + 54 * k} l-22 -24" stroke="#fff" stroke-opacity=".7" stroke-width="2.4"/>`;
    s += `<rect x="${gx}" y="${lp.y - bh - 18}" width="${gw}" height="${bh + 84 * k}" rx="12" fill="${lin('cocoa')}" stroke="#22100A" stroke-width="3"/><rect x="${gx + 12}" y="${lp.y - bh - 6}" width="${gw - 24}" height="${(bh + 60 * k) * 0.45}" rx="8" fill="none" stroke="#C98A5E" stroke-opacity=".6" stroke-width="3"/><rect x="${gx + 12}" y="${lp.y - bh - 6 + (bh + 60 * k) * 0.5}" width="${gw - 24}" height="${(bh + 60 * k) * 0.45}" rx="8" fill="none" stroke="#C98A5E" stroke-opacity=".6" stroke-width="3"/><circle cx="${gx + gw - 18}" cy="${lp.y - bh * 0.4}" r="7" fill="url(#sw-brass)"/>`;
    // the stove: a brick body, an iron door with a flame, a chimney pipe
    if (stove) {
      s += `<rect x="${sx + sw * 0.38}" y="${-6}" width="${sw * 0.24}" height="${sy + 6}" fill="#2A1A22"/><rect x="${sx + sw * 0.32}" y="${sy - 12}" width="${sw * 0.36}" height="14" rx="4" fill="#3E2A34"/>`;
      s += `<rect x="${sx}" y="${sy}" width="${sw}" height="${stoveH}" rx="14" fill="url(#sw-brick)" stroke="#5A2412" stroke-width="3"/>`;
      s += `<g stroke="#F0CDB0" stroke-opacity=".4" stroke-width="2">`;
      for (let ry = sy + 16; ry < sy + stoveH - 4; ry += 18) s += `<line x1="${sx + 4}" x2="${sx + sw - 4}" y1="${ry}" y2="${ry}"/>`;
      for (let ry = sy, k2 = 0; ry < sy + stoveH - 10; ry += 18, k2++) for (let bx = sx + 6 + (k2 % 2) * 22; bx < sx + sw - 4; bx += 44) s += `<line x1="${bx}" x2="${bx}" y1="${ry}" y2="${ry + 18}"/>`;
      s += '</g>';
      const dx = sx + sw * 0.14; const dy = sy + stoveH * 0.1; const dw = sw * 0.72; const dh = Math.min(stoveH * 0.45, dw * 1.15);
      s += `<rect x="${dx}" y="${dy}" width="${dw}" height="${dh}" rx="14" fill="#22100A" stroke="#3E3038" stroke-width="5"/>`;
      s += `<path d="M${dx + dw * 0.5} ${dy + dh * 0.9} C${dx + dw * 0.18} ${dy + dh * 0.76} ${dx + dw * 0.4} ${dy + dh * 0.5} ${dx + dw * 0.5} ${dy + dh * 0.2} C${dx + dw * 0.62} ${dy + dh * 0.5} ${dx + dw * 0.82} ${dy + dh * 0.76} ${dx + dw * 0.5} ${dy + dh * 0.9} Z" fill="#FF9E3F"/><path d="M${dx + dw * 0.5} ${dy + dh * 0.9} C${dx + dw * 0.4} ${dy + dh * 0.78} ${dx + dw * 0.5} ${dy + dh * 0.66} ${dx + dw * 0.5} ${dy + dh * 0.5} C${dx + dw * 0.6} ${dy + dh * 0.66} ${dx + dw * 0.62} ${dy + dh * 0.78} ${dx + dw * 0.5} ${dy + dh * 0.9} Z" fill="#FFE3A8"/>`;
    }
    // warm air from the stove, cold air from the window and the larder
    s += `<ellipse cx="${heat.x + sw * 1.4}" cy="${heat.y}" rx="${W * 0.34}" ry="${H * 0.42}" fill="url(#sw-warm)"/>`;
    s += `<ellipse cx="${wp.x}" cy="${wp.y - bh / 2}" rx="${W * 0.16}" ry="${H * 0.26}" fill="url(#sw-cold)"/>`;
    s += `<ellipse cx="${lp.x}" cy="${lp.y - bh / 2}" rx="${W * 0.14}" ry="${H * 0.22}" fill="url(#sw-cold)" opacity=".8"/>`;
    return svg(W, H, s);
  })();
  wall.innerHTML = bgSvg;
  // the spots: shelf, name plate and thermometer of one unit
  d.slots.forEach((sl) => {
    const p = spot[sl.id];
    const sp = document.createElement('div');
    sp.className = 'tgt spot';
    sp.dataset.target = `spot-${sl.id}`;
    sp.dataset.test = `spot-${sl.id}`;
    sp.tabIndex = 0;
    sp.setAttribute('role', 'button');
    sp.setAttribute('aria-label', `${sl.label}, ${sl.temp} degrees`);
    Object.assign(sp.style, { left: `${p.x - wd / 2}px`, top: `${p.y - 4}px`, width: `${wd}px`, height: `${86 * k}px`, pointerEvents: 'auto' });
    sp.innerHTML = svg(150, 86, `<path d="M20 20 l0 22 l22 -22 Z M130 20 l0 22 l-22 -22 Z" fill="#5E3419"/><rect x="2" y="4" width="146" height="18" rx="7" fill="${lin('cocoa')}"/><rect x="2" y="4" width="146" height="6" rx="3" fill="#E1A56B" fill-opacity=".75"/><rect x="6" y="20" width="138" height="4" rx="2" fill="#000" fill-opacity=".25"/><rect x="10" y="48" width="130" height="30" rx="10" fill="url(#sw-brass)" stroke="#8A5A12" stroke-width="2"/><text x="75" y="69" text-anchor="middle" font-family="Andika" font-weight="700" font-size="${sl.label.length > 15 ? 15 : 17}" fill="#4A2008">${sl.label}</text>`, `style="width:${wd}px;height:${86 * k}px"`);
    back.append(sp);
    // the thermometer hangs on the wall beside its shelf, from the bowl's top to the plate, number on top
    const th = document.createElement('div');
    th.style.cssText = `position:absolute;left:${p.tx}px;top:${p.y - bh - 10}px;pointer-events:none;transform:scale(${k});transform-origin:0 0`;
    th.innerHTML = thermo(sl.temp, Math.round((bh + 60 * k) / k - 70));
    th.dataset.test = `thermo-${sl.id}`;
    back.append(th);
  });
  // the bowls wait on a marble slab
  const slabEl = document.createElement('div');
  slabEl.className = 'layer';
  slabEl.style.pointerEvents = 'none';
  slabEl.innerHTML = svg(W, H, slab(trayRect.x + 4, trayRect.y + 2, trayRect.w - 8, trayRect.h - 16, { r: 26, seed: 7, light: 0.5 }));
  back.prepend(slabEl);
  const trayEl = document.createElement('div');
  trayEl.className = 'tgt';
  trayEl.dataset.target = 'tray';
  Object.assign(trayEl.style, { left: `${trayRect.x}px`, top: `${trayRect.y}px`, width: `${trayRect.w}px`, height: `${trayRect.h}px`, borderRadius: '20px' });
  back.append(trayEl);

  function render(s) {
    front.innerHTML = '';
    d.bowls.forEach((b, k) => {
      const slotId = s.map[b.id];
      const r = slotId ? dockHome(slotId) : trayHome(k);
      const T = slotId ? d.slots.find((x) => x.id === slotId).temp : null;
      const state = T == null ? 'neutral' : bowlState(b, T);
      const el = document.createElement('div');
      asPiece(el, { kind: 'bowl', id: b.id }, `${b.label}${slotId ? `, ${state}` : ''}`);
      el.dataset.test = `bowl-${b.id}`;
      Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, pointerEvents: 'auto' });
      el.innerHTML = bowlArt(b.id, state, r.w, r.h);
      if (!slotId) { const lab = document.createElement('span'); lab.className = 'bowl-lab'; lab.textContent = b.label; lab.style.top = `${r.h - 4}px`; lab.style.width = `${step - 4}px`; el.append(lab); }
      else { const lab = document.createElement('span'); lab.className = 'bowl-lab on'; lab.textContent = { asleep: 'z z z', sluggish: 'slow', awake: 'bubbling', fast: 'too fast', stopped: 'stopped', firm: 'firm', soft: 'soft', melt: 'melting' }[state] || ''; lab.style.top = `${-6}px`; el.append(lab); }
      front.append(el);
    });
  }

  const dnd = createDnd(host, {
    pick: () => ctx.score.pick(),
    resolve(piece, pt) {
      let best = null; let bd = 1e9;
      d.slots.forEach((sl) => {
        if (!within(pt, hit(sl.id), 8)) return;
        const c = spot[sl.id];
        const dist = Math.hypot(pt.x - c.x, pt.y - (c.y - bh / 2));
        if (dist < bd) { bd = dist; best = sl.id; }
      });
      if (best) return { kind: 'spot', id: best };
      if (within(pt, trayRect, 0)) return { kind: 'tray' };
      return null;
    },
    keyTarget(piece, el) { const m = /^spot-(.+)$/.exec(el.dataset.target || ''); return m ? { kind: 'spot', id: m[1] } : el.dataset.target === 'tray' ? { kind: 'tray' } : null; },
    drop(piece, target) {
      if (target.kind === 'spot') return ctx.dispatch({ t: 'put', bowl: piece.id, slot: target.id }).ok;
      return ctx.dispatch({ t: 'take', bowl: piece.id }).ok;
    },
  });

  const board = {
    render(s, fx) {
      dnd.clear();
      render(s);
      if (fx?.put) ctx.score.accept();
      if (fx?.mend) {
        const el = front.querySelector(`[data-test="bowl-${fx.mend}"]`);
        const pinch = document.createElement('div');
        pinch.className = 'pinch';
        const r = el.getBoundingClientRect();
        const hr = host.getBoundingClientRect();
        pinch.style.cssText = `left:${r.left - hr.left + r.width / 2 - 5}px;top:${r.top - hr.top - 50}px`;
        host.append(pinch);
        pinch.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(46px)', opacity: 0.9 }], { duration: 800 }).onfinish = () => pinch.remove();
      }
    },
    solvedMoment() {},
    rects(a) {
      if (a.t === 'put') { const b = d.bowls.findIndex((x) => x.id === a.bowl); const s = ctx.state(); const from = s.map[a.bowl] ? dockHome(s.map[a.bowl]) : trayHome(b); return { from, to: hit(a.slot) }; }
      return { from: trayRect, to: null };
    },
    gestures(a, s) {
      const st = s || ctx.state();
      const bi = d.bowls.findIndex((x) => x.id === a.bowl);
      const from = center(st.map[a.bowl] ? dockHome(st.map[a.bowl]) : trayHome(bi));
      const to = center(dockHome(a.slot));
      return [{ kind: 'drag', x: from.x, y: from.y, x2: to.x, y2: to.y, label: `put ${a.bowl}` }];
    },
    destroy() { dnd.destroy(); },
  };
  board.render(ctx.state(), null);
  return board;
}
