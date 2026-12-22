// Time rods (2.3, 2.4, 5.2): jelly bars as long as their durations, dropped onto beats in lanes.
import { installDefs, fill, lin, shadow, hi, svg } from '../art/svgkit.js';
import { PAL } from '../art/palette.js';
import { createDnd, within, center, asPiece } from './dnd.js';
import { whyNot, legalStarts } from '../rules/rods.js';

const LANE = { shelf: ['Warm shelf', 'pink'], oven: ['Oven', 'gold'], bench: ['Hands', 'mint'] };
const KIND = { shelf: 'rise', oven: 'bake', bench: 'glaze' };
const COLOR = { shelf: 'pink', oven: 'gold', bench: 'mint' };

function rodSvg(w, h, lane, label, icon) {
  const k = COLOR[lane];
  let s = `<rect x="2" y="3" width="${w - 4}" height="${h - 8}" rx="${Math.min(22, h / 2.4)}" fill="${lin(k)}"/>`;
  s += `<rect x="8" y="7" width="${w - 16}" height="${(h - 8) * 0.32}" rx="${h * 0.12}" fill="#fff" fill-opacity=".45"/>`;
  // beat notches along the top
  const beats = Math.round(w / (w / Math.max(1, Math.round(w / 60))));
  s += icon;
  s += `<text x="${w / 2 + 8}" y="${h * 0.64}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="${Math.min(20, h * 0.3)}" fill="#fff" stroke="${PAL[k][3]}" stroke-width="2.4" paint-order="stroke">${label}</text>`;
  return svg(w, h, s);
}
const iconFor = (lane, h) => {
  const c = h * 0.5;
  if (lane === 'shelf') return `<path d="M12 ${c + 12} q10 -26 22 0 z" fill="#fff"/>`;
  if (lane === 'oven') return `<path d="M22 ${c + 14} c-14 -4 -4 -14 0 -26 c4 8 14 14 0 26 z" fill="#fff"/>`;
  return `<path d="M12 ${c - 8} h24 v6 c0 12 -6 14 -6 22 c0 -8 -12 -10 -12 -22 z" fill="#fff"/>`;
};

export function mount(host, ctx) {
  installDefs();
  const d = ctx.data;
  const { w: W, h: H } = ctx.area;
  const land = W >= H * 1.2;
  host.innerHTML = '';
  const back = document.createElement('div');
  back.className = 'layer';
  const front = document.createElement('div');
  front.className = 'layer';
  const over = document.createElement('div');
  over.className = 'layer';
  over.style.zIndex = '30';
  host.append(back, front, over);
  const lanes = Object.keys(d.lanes);
  const rows = lanes.reduce((n, l) => n + d.lanes[l], 0);
  const trays = d.trays;
  const stagesN = trays.reduce((n, t) => n + t.stages.length, 0);
  // geometry: label column, beat columns, sub-rows, then the rack below
  const labelW = land ? 84 : 66;
  const bw = Math.floor((W - 16 - labelW) / d.T);
  const headH = 38;
  const rackRows = (() => {
    // first-fit decreasing: the widest trays first, each into the first row that still has room
    const rowsOut = [];
    const wOf = (t) => t.stages.reduce((n, x) => n + x.dur, 0) * bw + (t.stages.length - 1) * 8 + 18;
    trays.slice().sort((a, b) => wOf(b) - wOf(a)).forEach((t) => {
      const row = rowsOut.find((r) => r.w + wOf(t) <= W - 20);
      if (row) { row.list.push(t); row.w += wOf(t); } else rowsOut.push({ list: [t], w: wOf(t) });
    });
    return rowsOut.map((r) => r.list);
  })();
  const avail = H - headH - 18 - rackRows.length * 12;
  const rowH = Math.max(64, Math.min(land ? 76 : 104, Math.floor(avail / (rows + rackRows.length))));
  const gridH = headH + rows * rowH;
  const geo = { gx: 8 + labelW, gy: 4, laneRows: {}, rack: {} };
  let rcount = 0;
  lanes.forEach((l) => { geo.laneRows[l] = { y: geo.gy + headH + rcount * rowH, n: d.lanes[l] }; rcount += d.lanes[l]; });
  const rackY0 = geo.gy + gridH + 14;
  rackRows.forEach((row, ri) => {
    let x = 12;
    row.forEach((t) => {
      let cx = x;
      t.stages.forEach((st, k) => { geo.rack[`${t.id}:${k}`] = { x: cx, y: rackY0 + ri * (rowH + 4), w: st.dur * bw, h: rowH - 8 }; cx += st.dur * bw + 8; });
      x = cx + 10;
    });
  });
  const rodRect = (tid, k, start, slotRow) => {
    const st = d.trays.find((t) => t.id === tid).stages[k];
    return { x: geo.gx + start * bw + 2, y: geo.laneRows[st.lane].y + slotRow * rowH + 3, w: st.dur * bw - 4, h: rowH - 8 };
  };
  const gridRect = { x: geo.gx, y: geo.gy, w: d.T * bw, h: gridH };
  const gridHit = { x: 0, y: geo.gy, w: W, h: gridH + 20 };

  function drawGrid(s) {
    let g = `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="26" fill="rgba(20,10,6,.9)" stroke="rgba(232,243,255,.3)" stroke-width="3"/>`;
    let svgS = '';
    lanes.forEach((l) => {
      const r = geo.laneRows[l];
      svgS += `<rect x="8" y="${r.y + 2}" width="${labelW + d.T * bw}" height="${r.n * rowH - 4}" rx="16" fill="#22100A" fill-opacity=".6"/>`;
      svgS += `<rect x="${geo.gx}" y="${r.y + 4}" width="${d.T * bw}" height="${r.n * rowH - 8}" rx="12" fill="#6B3C25" fill-opacity=".5"/>`;
      for (let i = 1; i < r.n; i++) svgS += `<line x1="${geo.gx}" x2="${geo.gx + d.T * bw}" y1="${r.y + i * rowH}" y2="${r.y + i * rowH}" stroke="#E8F3FF" stroke-opacity=".18" stroke-dasharray="4 6"/>`;
      svgS += `<text x="${8 + labelW / 2}" y="${r.y + (r.n * rowH) / 2 + 6}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="${land ? 17 : 14}" fill="#E8F3FF">${l === 'bench' ? 'Hands' : LANE[l][0].split(' ').map((w2, i) => `<tspan x="${8 + labelW / 2}" dy="${i ? 18 : (LANE[l][0].includes(' ') ? -8 : 0)}">${w2}</tspan>`).join('')}</text>`;
    });
    for (let b = 0; b <= d.T; b++) {
      const x = geo.gx + b * bw;
      svgS += `<line x1="${x}" x2="${x}" y1="${geo.gy + headH - 6}" y2="${geo.gy + gridH}" stroke="#E8F3FF" stroke-opacity="${b === d.T ? 0.0 : 0.22}" stroke-width="2"/>`;
      if (b < d.T) svgS += `<text x="${x + bw / 2}" y="${geo.gy + headH - 12}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="20" fill="#E8F3FF">${b}</text>`;
    }
    // the brass bell at the end
    const bx = geo.gx + d.T * bw;
    svgS += `<g transform="translate(${bx - 14} ${geo.gy + 2})"><path d="M14 2 C4 4 2 16 0 24 H28 C26 16 24 4 14 2 Z" fill="${fill('gold')}"/><circle cx="14" cy="27" r="4.4" fill="${PAL.gold[2]}"/>${hi(8, 10, 3, 6, -10)}</g>`;
    g += svgS;
    return svg(W, H, g);
  }
  back.innerHTML = drawGrid();

  function render(s) {
    front.innerHTML = '';
    // placed stages: assign sub-rows greedily by start
    const placed = [];
    trays.forEach((t) => t.stages.forEach((st, k) => { const v = s.starts[t.id][k]; if (v != null) placed.push({ t, k, st, start: v }); }));
    const used = {};
    lanes.forEach((l) => (used[l] = Array.from({ length: d.lanes[l] }, () => [])));
    placed.sort((a, b) => a.start - b.start).forEach((p) => {
      const rowsU = used[p.st.lane];
      let r = rowsU.findIndex((list) => list.every(([a, b]) => p.start >= b || p.start + p.st.dur <= a));
      if (r < 0) r = 0;
      rowsU[r].push([p.start, p.start + p.st.dur]);
      p.row = r;
    });
    const placedKey = new Set(placed.map((p) => `${p.t.id}:${p.k}`));
    trays.forEach((t) => t.stages.forEach((st, k) => {
      const key = `${t.id}:${k}`;
      const p = placed.find((q) => q.t.id === t.id && q.k === k);
      const r = p ? rodRect(t.id, k, p.start, p.row) : geo.rack[key];
      const el = document.createElement('div');
      asPiece(el, { kind: 'rod', tray: t.id, k, placed: !!p, lane: st.lane }, `${t.label} ${KIND[st.lane]}, ${st.dur} ${st.dur === 1 ? 'beat' : 'beats'}${p ? `, from beat ${p.start}` : ''}`);
      el.dataset.test = `rod-${t.id}-${k}`;
      Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, pointerEvents: 'auto', minWidth: '0', minHeight: '0' });
      el.innerHTML = rodSvg(r.w, r.h, st.lane, r.w >= 120 ? t.label : r.w >= 72 ? t.label.split(' ')[0] : '', iconFor(st.lane, r.h));
      front.append(el);
    }));
    // a ribbon joining the rods of a tray that are still in the rack
    trays.forEach((t) => {
      const keys = t.stages.map((_, k) => `${t.id}:${k}`);
      if (keys.every((k) => !placedKey.has(k))) {
        const a = geo.rack[keys[0]]; const b = geo.rack[keys[keys.length - 1]];
        const rb = document.createElement('div');
        rb.style.cssText = `position:absolute;left:${a.x}px;top:${a.y + a.h / 2 - 3}px;width:${b.x + b.w - a.x}px;height:6px;border-radius:3px;background:rgba(232,243,255,.5);z-index:-1;pointer-events:none`;
        front.prepend(rb);
      }
    });
  }

  let grab = null;
  const dnd = createDnd(host, {
    pick: () => ctx.score.pick(),
    onHold() {},
    resolve(piece, pt, info) {
      if (!within(pt, gridHit, 0)) return piece.placed ? { kind: 'rack' } : null;
      const el = [...front.querySelectorAll('.pc')].find((x) => x.__piece === piece);
      const left = parseFloat(el.style.left);
      const dur = d.trays.find((t) => t.id === piece.tray).stages[piece.k].dur;
      const grabOff = info.from ? info.from.x - left : 0;
      let start;
      if (info.tap) start = Math.round((pt.x - geo.gx) / bw - dur / 2);
      else start = Math.round((pt.x - grabOff - geo.gx) / bw);
      start = Math.max(0, Math.min(d.T - dur, start));
      return { kind: 'beat', start };
    },
    keyTarget(piece, el) { return null; },
    drop(piece, target) {
      if (target.kind === 'rack') return ctx.dispatch({ t: 'take', tray: piece.tray, k: piece.k }).ok;
      const s = ctx.state();
      if (piece.placed) { /* lift then place again: take first, then place, as one undo each */ }
      const r = ctx.dispatch({ t: 'place', tray: piece.tray, k: piece.k, start: target.start });
      return r.ok;
    },
  });

  function flash(tray, k) {
    const el = front.querySelector(`[data-test="rod-${tray}-${k}"]`);
    el?.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(0)' }], { duration: 300 });
  }
  function outline(lane) {
    const r = geo.laneRows[lane];
    const e = document.createElement('div');
    Object.assign(e.style, { position: 'absolute', left: `${geo.gx}px`, top: `${r.y + 3}px`, width: `${d.T * bw}px`, height: `${r.n * rowH - 6}px`, border: '3px solid #FFC46B', borderRadius: '12px', boxShadow: '0 0 14px rgba(255,196,107,.8)', pointerEvents: 'none' });
    over.append(e);
    e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1100 }).onfinish = () => e.remove();
  }

  const board = {
    render(s, fx) {
      dnd.clear();
      render(s);
      if (fx?.placed) { ctx.score.rod(); if (fx.slid) outline(d.trays.find((t) => t.id === fx.placed[0]).stages[fx.placed[1]].lane); }
    },
    refuse(r) {
      if (r.tray) { flash(r.tray, r.k); const lane = d.trays.find((t) => t.id === r.tray).stages[r.k].lane; outline(lane); }
    },
    solvedMoment() {
      // a candle-lit marker sweeps the beats, then the bell rings
      const m = document.createElement('div');
      Object.assign(m.style, { position: 'absolute', left: `${geo.gx}px`, top: `${geo.gy + headH - 8}px`, width: '8px', height: `${gridH - headH + 8}px`, borderRadius: '4px', background: 'linear-gradient(#FFE3A8,#FFC46B)', boxShadow: '0 0 16px 6px rgba(255,196,107,.8)', pointerEvents: 'none' });
      over.append(m);
      m.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${d.T * bw}px)` }], { duration: 3000, easing: 'linear' }).onfinish = () => { m.remove(); ctx.score.bell(); };
    },
    rects(a) {
      if (a.t === 'place') {
        const s = ctx.state();
        const key = `${a.tray}:${a.k}`;
        const from = s.starts[a.tray][a.k] != null ? rodRect(a.tray, a.k, s.starts[a.tray][a.k], 0) : geo.rack[key];
        return { from, to: rodRect(a.tray, a.k, a.start, 0) };
      }
      return { from: gridRect, to: null };
    },
    gestures(a, s) {
      const key = `${a.tray}:${a.k}`;
      const st = s || ctx.state();
      const from = st.starts[a.tray][a.k] != null ? rodRect(a.tray, a.k, st.starts[a.tray][a.k], 0) : geo.rack[key];
      // grab at the rod's left quarter so that the start beat is exact
      const gx = from.x + Math.min(from.w * 0.5, 30);
      const gy = from.y + from.h / 2;
      const to = rodRect(a.tray, a.k, a.start, 0);
      const row = geo.laneRows[d.trays.find((t) => t.id === a.tray).stages[a.k].lane];
      return [{ kind: 'drag', x: gx, y: gy, x2: to.x + Math.min(from.w * 0.5, 30), y2: row.y + rowH / 2, tapTo: { x: to.x + to.w / 2, y: row.y + rowH / 2 }, label: `place ${key}` }];
    },
    destroy() { dnd.destroy(); },
  };
  board.render(ctx.state(), null);
  return board;
}
