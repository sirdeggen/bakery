// The warm corner (2.2): a kitchen wall with six spots of different warmth and four bowls of dough.
import { installDefs, fill, lin, shadow, hi, svg } from '../art/svgkit.js';
import { PAL } from '../art/palette.js';
import { createDnd, within, center, asPiece } from './dnd.js';
import { bowlState } from '../rules/shelves.js';

const SPOTS_L = { stovetop: [0.12, 0.2], bystove: [0.26, 0.5], middle: [0.46, 0.3], table: [0.62, 0.58], window: [0.8, 0.3], larder: [0.86, 0.58] };
const SPOTS_P = { stovetop: [0.2, 0.15], bystove: [0.2, 0.36], middle: [0.62, 0.2], table: [0.62, 0.42], window: [0.82, 0.62], larder: [0.2, 0.62] };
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
  const spotsN = land ? SPOTS_L : SPOTS_P;
  const bw = land ? 112 : 104;
  const bh = land ? 96 : 90;
  const spot = {};
  d.slots.forEach((sl) => { const [fx, fy] = spotsN[sl.id]; spot[sl.id] = { x: W * fx, y: H * fy, sl }; });
  const hit = (id) => ({ x: spot[id].x - 88, y: spot[id].y - bh - 14, w: 176, h: bh + 56 });
  const trayRect = { x: 6, y: H - bh - 34, w: W - 12, h: bh + 30 };
  const trayHome = (k) => ({ x: W / 2 - (4 * (bw + 26)) / 2 + k * (bw + 26) + 4, y: H - bh - 16, w: bw, h: bh });
  const dockHome = (id, w = bw, h = bh) => ({ x: spot[id].x - w / 2, y: spot[id].y - h + 4, w, h });
  // the drawn wall: planks, the stove with a fire, a frosty window
  wall.innerHTML = '';
  const bgSvg = (() => {
    const sx = W * 0.02;
    const sy = H * (land ? 0.24 : 0.16);
    const sw = land ? W * 0.17 : W * 0.3;
    const sh = H * (land ? 0.5 : 0.32);
    const wp = spot.window;
    const lp = spot.larder;
    const heat = { x: sx + sw / 2, y: sy + sh * 0.6 };
    let s = `<defs>
      <linearGradient id="sw-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4A2236"/><stop offset="1" stop-color="#2B1224"/></linearGradient>
      <pattern id="sw-pat" width="52" height="52" patternUnits="userSpaceOnUse"><path d="M26 5 L47 26 L26 47 L5 26 Z" fill="none" stroke="#FFC46B" stroke-opacity=".1" stroke-width="2"/><circle cx="26" cy="26" r="3" fill="#FFC46B" fill-opacity=".12"/></pattern>
      <radialGradient id="sw-warm" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FF9E3F" stop-opacity=".55"/><stop offset=".55" stop-color="#FF7A2A" stop-opacity=".16"/><stop offset="1" stop-color="#FF7A2A" stop-opacity="0"/></radialGradient>
      <radialGradient id="sw-cold" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7FA6DE" stop-opacity=".4"/><stop offset="1" stop-color="#7FA6DE" stop-opacity="0"/></radialGradient>
      <linearGradient id="sw-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E3470"/><stop offset="1" stop-color="#6C8FD0"/></linearGradient>
      <linearGradient id="sw-brick" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C96A45"/><stop offset="1" stop-color="#8E3F2A"/></linearGradient>
      <linearGradient id="sw-brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#B9791E"/><stop offset=".4" stop-color="#FFE3A8"/><stop offset="1" stop-color="#B9791E"/></linearGradient>
    </defs>`;
    s += `<rect x="0" y="0" width="${W}" height="${H}" rx="26" fill="url(#sw-wall)"/><rect x="0" y="0" width="${W}" height="${H}" rx="26" fill="url(#sw-pat)"/>`;
    // mint tiles behind the stove, as in the rest of the kitchen
    s += `<g opacity=".85">`;
    for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < Math.ceil((sw + 36) / 34); tx++) s += `<rect x="${sx - 18 + tx * 34}" y="${sy - 12 + ty * 34}" width="32" height="32" rx="4" fill="${(tx + ty) % 2 ? '#2FB38F' : '#7BE0BC'}" fill-opacity=".55"/>`;
    s += '</g>';
    // the stove: a brick body, an iron door with a glowing window, a chimney pipe
    s += `<rect x="${sx + sw * 0.4}" y="${-6}" width="${sw * 0.2}" height="${sy + 6}" fill="#2A1A22"/><rect x="${sx + sw * 0.37}" y="${sy - 14}" width="${sw * 0.26}" height="14" rx="4" fill="#3E2A34"/>`;
    s += `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="14" fill="url(#sw-brick)" stroke="#5A2412" stroke-width="3"/>`;
    s += `<g stroke="#F0CDB0" stroke-opacity=".4" stroke-width="2">`;
    for (let ry = sy + 16; ry < sy + sh - 4; ry += 18) s += `<line x1="${sx + 4}" x2="${sx + sw - 4}" y1="${ry}" y2="${ry}"/>`;
    for (let ry = sy, k2 = 0; ry < sy + sh - 10; ry += 18, k2++) for (let bx = sx + 6 + (k2 % 2) * 22; bx < sx + sw - 4; bx += 44) s += `<line x1="${bx}" x2="${bx}" y1="${ry}" y2="${ry + 18}"/>`;
    s += '</g>';
    const dx = sx + sw * 0.14;
    const dy = sy + sh * 0.36;
    const dw = sw * 0.72;
    const dh = sh * 0.52;
    s += `<rect x="${dx}" y="${dy}" width="${dw}" height="${dh}" rx="14" fill="#22100A" stroke="#3E3038" stroke-width="5"/>`;
    s += `<path d="M${dx + dw * 0.5} ${dy + dh * 0.9} C${dx + dw * 0.18} ${dy + dh * 0.76} ${dx + dw * 0.4} ${dy + dh * 0.5} ${dx + dw * 0.5} ${dy + dh * 0.2} C${dx + dw * 0.62} ${dy + dh * 0.5} ${dx + dw * 0.82} ${dy + dh * 0.76} ${dx + dw * 0.5} ${dy + dh * 0.9} Z" fill="#FF9E3F"/><path d="M${dx + dw * 0.5} ${dy + dh * 0.9} C${dx + dw * 0.4} ${dy + dh * 0.78} ${dx + dw * 0.5} ${dy + dh * 0.66} ${dx + dw * 0.5} ${dy + dh * 0.5} C${dx + dw * 0.6} ${dy + dh * 0.66} ${dx + dw * 0.62} ${dy + dh * 0.78} ${dx + dw * 0.5} ${dy + dh * 0.9} Z" fill="#FFE3A8"/>`;
    s += `<circle cx="${dx + dw - 8}" cy="${dy - 12}" r="6" fill="url(#sw-brass)"/>`;
    // warm and cold air
    s += `<ellipse cx="${heat.x + sw * 0.5}" cy="${heat.y - sh * 0.1}" rx="${W * 0.3}" ry="${H * 0.36}" fill="url(#sw-warm)"/>`;
    s += `<ellipse cx="${wp.x}" cy="${wp.y - 90}" rx="${W * 0.16}" ry="${H * 0.26}" fill="url(#sw-cold)"/>`;
    s += `<ellipse cx="${lp.x}" cy="${lp.y - 90}" rx="${W * 0.12}" ry="${H * 0.22}" fill="url(#sw-cold)" opacity=".7"/>`;
    // a frosty window above the window spot
    s += `<rect x="${wp.x - 70}" y="${wp.y - 160}" width="140" height="124" rx="12" fill="url(#sw-glass)" stroke="${PAL.mint[1]}" stroke-width="8"/><path d="M${wp.x - 70} ${wp.y - 98} H${wp.x + 70} M${wp.x} ${wp.y - 160} V${wp.y - 36}" stroke="${PAL.mint[1]}" stroke-width="5"/><circle cx="${wp.x + 36}" cy="${wp.y - 130}" r="9" fill="#E8F3FF"/><path d="M${wp.x - 66} ${wp.y - 40} l24 -26 M${wp.x + 66} ${wp.y - 40} l-24 -26 M${wp.x - 66} ${wp.y - 156} l20 18" stroke="#fff" stroke-opacity=".7" stroke-width="2.4"/>`;
    // the cool larder door with panels and a brass knob
    s += `<rect x="${lp.x - 58}" y="${lp.y - 176}" width="116" height="158" rx="12" fill="${lin('cocoa')}" stroke="#22100A" stroke-width="3"/><rect x="${lp.x - 42}" y="${lp.y - 160}" width="84" height="54" rx="8" fill="none" stroke="#A86A45" stroke-opacity=".6" stroke-width="3"/><rect x="${lp.x - 42}" y="${lp.y - 96}" width="84" height="64" rx="8" fill="none" stroke="#A86A45" stroke-opacity=".6" stroke-width="3"/><circle cx="${lp.x + 34}" cy="${lp.y - 96}" r="7" fill="url(#sw-brass)"/>`;
    // the floor boards under the tray
    s += `<rect x="0" y="${H - bh - 52}" width="${W}" height="${bh + 52}" rx="26" fill="#1E0C16" fill-opacity=".6"/>`;
    return svg(W, H, s);
  })();
  wall.innerHTML = bgSvg;
  // the spots: shelves with thermometers
  d.slots.forEach((sl) => {
    const p = spot[sl.id];
    const sp = document.createElement('div');
    sp.className = 'tgt spot';
    sp.dataset.target = `spot-${sl.id}`;
    sp.dataset.test = `spot-${sl.id}`;
    sp.tabIndex = 0;
    sp.setAttribute('role', 'button');
    sp.setAttribute('aria-label', `${sl.label}, ${sl.temp} degrees`);
    const wd = 150;
    Object.assign(sp.style, { left: `${p.x - wd / 2}px`, top: `${p.y - 4}px`, width: `${wd}px`, height: '86px', pointerEvents: 'auto' });
    sp.innerHTML = svg(wd, 86, `<path d="M20 20 l0 22 l22 -22 Z M${wd - 20} 20 l0 22 l-22 -22 Z" fill="#5E3419"/><rect x="2" y="4" width="${wd - 4}" height="18" rx="7" fill="${lin('cocoa')}"/><rect x="2" y="4" width="${wd - 4}" height="6" rx="3" fill="#E1A56B" fill-opacity=".75"/><rect x="6" y="20" width="${wd - 12}" height="4" rx="2" fill="#000" fill-opacity=".25"/><rect x="10" y="48" width="${wd - 20}" height="30" rx="10" fill="url(#sw-brass)" stroke="#8A5A12" stroke-width="2"/><text x="${wd / 2}" y="69" text-anchor="middle" font-family="Andika" font-weight="700" font-size="${sl.label.length > 15 ? 15 : 17}" fill="#4A2008">${sl.label}</text>`);
    back.append(sp);
    const th = document.createElement('div');
    th.style.cssText = `position:absolute;left:${Math.min(p.x + wd / 2 - 6, W - 62)}px;top:${p.y - 114}px;pointer-events:none`;
    th.innerHTML = thermo(sl.temp, 46);
    back.append(th);
  });
  const trayEl = document.createElement('div');
  trayEl.className = 'tgt';
  trayEl.dataset.target = 'tray';
  Object.assign(trayEl.style, { left: `${trayRect.x}px`, top: `${trayRect.y}px`, width: `${trayRect.w}px`, height: `${trayRect.h}px`, borderRadius: '20px', background: 'rgba(20,36,79,.5)', border: '3px solid rgba(232,243,255,.4)' });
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
      if (!slotId) { const lab = document.createElement('span'); lab.className = 'bowl-lab'; lab.textContent = b.label; lab.style.top = `${r.h - 4}px`; el.append(lab); }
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
