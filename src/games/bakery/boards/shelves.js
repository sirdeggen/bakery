// The warm corner (2.2): a kitchen wall with six spots of different warmth and four bowls of dough.
import { installDefs, fill, lin, shadow, hi, svg } from '../art/svgkit.js';
import { PAL } from '../art/palette.js';
import { createDnd, within, center, asPiece } from './dnd.js';
import { bowlState } from '../rules/shelves.js';

const SPOTS_L = { stovetop: [0.12, 0.2], bystove: [0.26, 0.5], middle: [0.46, 0.3], table: [0.62, 0.66], window: [0.8, 0.3], larder: [0.91, 0.66] };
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

function thermo(T, h = 70) {
  const f = Math.max(0.06, Math.min(1, T / 60));
  return svg(46, h + 22, `<rect x="16" y="4" width="14" height="${h}" rx="7" fill="#E8F3FF" fill-opacity=".35" stroke="#E8F3FF" stroke-width="2.4"/><rect x="20" y="${4 + h * (1 - f)}" width="6" height="${h * f}" rx="3" fill="#D81E4B"/><circle cx="23" cy="${h + 4}" r="9" fill="#D81E4B" stroke="#E8F3FF" stroke-width="2.4"/><text x="23" y="${h + 22}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="16" fill="#E8F3FF">${T}</text>`);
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
    let s = `<rect x="0" y="0" width="${W}" height="${H}" rx="26" fill="#2A1710"/>`;
    for (let i = 0; i < Math.floor(W / 70); i++) s += `<rect x="${i * 70 + 2}" y="2" width="66" height="${H - 4}" rx="4" fill="${i % 2 ? '#3E2014' : '#4A281A'}"/>`;
    // the stove
    const sx = W * (land ? 0.02 : 0.02);
    const sy = H * (land ? 0.3 : 0.18);
    const sw = land ? W * 0.18 : W * 0.3;
    const sh = H * (land ? 0.5 : 0.3);
    s += `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="12" fill="${fill('cocoa')}"/><rect x="${sx + sw * 0.15}" y="${sy + sh * 0.35}" width="${sw * 0.7}" height="${sh * 0.5}" rx="10" fill="#22100A"/><path d="M${sx + sw * 0.5} ${sy + sh * 0.82} C${sx + sw * 0.3} ${sy + sh * 0.7} ${sx + sw * 0.45} ${sy + sh * 0.55} ${sx + sw * 0.5} ${sy + sh * 0.42} C${sx + sw * 0.6} ${sy + sh * 0.55} ${sx + sw * 0.7} ${sy + sh * 0.7} ${sx + sw * 0.5} ${sy + sh * 0.82} Z" fill="#FF9E3F"/><path d="M${sx + sw * 0.5} ${sy + sh * 0.82} C${sx + sw * 0.44} ${sy + sh * 0.74} ${sx + sw * 0.5} ${sy + sh * 0.66} ${sx + sw * 0.5} ${sy + sh * 0.6} C${sx + sw * 0.56} ${sy + sh * 0.68} ${sx + sw * 0.58} ${sy + sh * 0.76} ${sx + sw * 0.5} ${sy + sh * 0.82} Z" fill="#FFE3A8"/>`;
    // a frosty window above the window spot
    const wp = spot.window;
    s += `<rect x="${wp.x - 70}" y="${wp.y - 150}" width="140" height="120" rx="12" fill="#14244F" stroke="${PAL.mint[1]}" stroke-width="8"/><path d="M${wp.x - 70} ${wp.y - 100} H${wp.x + 70} M${wp.x} ${wp.y - 150} V${wp.y - 30}" stroke="${PAL.mint[1]}" stroke-width="5"/><path d="M${wp.x - 66} ${wp.y - 34} l24 -26 M${wp.x + 66} ${wp.y - 34} l-24 -26" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>`;
    // the larder door
    const lp = spot.larder;
    s += `<rect x="${lp.x - 56}" y="${lp.y - 166}" width="112" height="148" rx="10" fill="${lin('cocoa')}"/><circle cx="${lp.x + 36}" cy="${lp.y - 92}" r="6" fill="${PAL.gold[1]}"/>`;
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
    Object.assign(sp.style, { left: `${p.x - wd / 2}px`, top: `${p.y - 4}px`, width: `${wd}px`, height: '80px', pointerEvents: 'auto' });
    sp.innerHTML = svg(wd, 80, `<rect x="4" y="2" width="${wd - 8}" height="16" rx="6" fill="${lin('cocoa')}"/><rect x="4" y="2" width="${wd - 8}" height="5" rx="3" fill="#fff" fill-opacity=".3"/><text x="${wd / 2}" y="48" text-anchor="middle" font-family="Andika" font-weight="700" font-size="18" fill="#E8F3FF">${sl.label}</text>`);
    back.append(sp);
    const th = document.createElement('div');
    th.style.cssText = `position:absolute;left:${p.x + wd / 2 - 8}px;top:${p.y - 78}px;pointer-events:none`;
    th.innerHTML = thermo(sl.temp, 56);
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
