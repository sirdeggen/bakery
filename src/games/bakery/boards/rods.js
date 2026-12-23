// Time rods (2.3, 2.4, 5.2): jelly bars as long as their durations, dropped onto beats in lanes.
import { installDefs, fill, lin, shadow, hi, svg } from '../art/svgkit.js';
import { PAL } from '../art/palette.js';
import { createDnd, within, center, asPiece } from './dnd.js';
import { whyNot, legalStarts } from '../rules/rods.js';

const LANE = { shelf: ['Warm shelf', 'pink'], oven: ['Oven', 'gold'], bench: ['Hands', 'mint'] };
const KIND = { shelf: 'rise', oven: 'bake', bench: 'glaze' };
const COLOR = { shelf: 'pink', oven: 'gold', bench: 'mint' };

// Doughs: a pillowy pale dough rises on the warm shelf, a golden loaf bakes in the oven, a pink glaze is brushed on by hand.
const DOUGH = {
  shelf: { id: 'rise', stops: ['#FFF3E0', '#F6D9B4', '#DDAE7C'], edge: '#B97E4C', ink: '#6A3A1E' },
  oven: { id: 'bake', stops: ['#F7C474', '#DE9440', '#A5571E'], edge: '#7A3C12', ink: '#4A2008' },
  bench: { id: 'glaze', stops: ['#FFD6E6', '#FF86B3', '#D44A82'], edge: '#9E2A5C', ink: '#5E1236' },
};
function rodSvg(w, h, lane, label, icon) {
  const k = DOUGH[lane];
  const top = 5;
  const mid = h * 0.5;
  const bot = h - 7;
  const r = Math.min(16, h * 0.2);
  const body = `M2 ${bot - r} L2 ${mid} C2 ${top + 4} ${w * 0.16} ${top} ${w * 0.5} ${top} C${w * 0.84} ${top} ${w - 2} ${top + 4} ${w - 2} ${mid} L${w - 2} ${bot - r} Q${w - 2} ${bot} ${w - 2 - r} ${bot} L${2 + r} ${bot} Q2 ${bot} 2 ${bot - r} Z`;
  let s = `<defs><linearGradient id="d-${k.id}-${Math.round(w)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.stops[0]}"/><stop offset=".5" stop-color="${k.stops[1]}"/><stop offset="1" stop-color="${k.stops[2]}"/></linearGradient><clipPath id="c-${k.id}-${Math.round(w)}"><path d="${body}"/></clipPath></defs>`;
  s += `<ellipse cx="${w / 2}" cy="${h - 3}" rx="${w / 2 - 4}" ry="4" fill="#000" fill-opacity=".35"/>`;
  s += `<path d="${body}" fill="url(#d-${k.id}-${Math.round(w)})" stroke="${k.edge}" stroke-width="2"/>`;
  s += `<g clip-path="url(#c-${k.id}-${Math.round(w)})">`;
  if (lane === 'shelf') {
    // flour dust and a cloth line
    for (let i = 0; i < Math.max(4, w / 14); i++) s += `<circle cx="${6 + ((i * 37) % Math.max(10, w - 12))}" cy="${top + 8 + ((i * 53) % Math.max(6, h * 0.3))}" r="${1 + (i % 3) * 0.6}" fill="#fff" fill-opacity=".7"/>`;
  } else if (lane === 'oven') {
    for (let x = 16; x < w - 12; x += 26) s += `<path d="M${x} ${top + 8} q9 4 14 16" stroke="${k.edge}" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  } else {
    // a pale drip edge over the glaze
    let dr = `M2 ${top + 10}`;
    for (let x = 2; x < w; x += 22) dr += ` q6 -5 11 0 q5 14 11 4`;
    s += `<path d="${dr} V${top - 2} H2 Z" fill="#fff" fill-opacity=".55"/>`;
  }
  s += `<ellipse cx="${w * 0.5}" cy="${top + (h - 12) * 0.2}" rx="${Math.max(8, w * 0.4)}" ry="${(h - 12) * 0.11}" fill="#fff" fill-opacity=".5"/>`;
  s += `<rect x="2" y="${bot - 7}" width="${w - 4}" height="9" fill="#000" fill-opacity=".1"/>`;
  s += '</g>';
  s += icon;
  // the words sit in the room right of the icon, and are shortened or dropped before they touch it
  const fs = Math.min(20, h * 0.3);
  const avail = w - 52;
  const fit = (t) => t.length * fs * 0.58 <= avail;
  const words = String(label).split(' ');
  const shown = fit(label) ? label : fit(words[words.length - 1]) ? words[words.length - 1] : fit(words[0]) ? words[0] : '';
  if (shown) s += `<text x="${46 + avail / 2}" y="${h * 0.62}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="${fs}" fill="#fff" stroke="${k.ink}" stroke-width="3.2" paint-order="stroke" stroke-linejoin="round">${shown}</text>`;
  return svg(w, h, s);
}
const iconFor = (lane, h) => {
  const c = h * 0.5;
  const ink = DOUGH[lane].ink;
  if (lane === 'shelf') return `<path d="M13 ${c + 12} q10 -26 22 0 z" fill="#fff" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>`;
  if (lane === 'oven') return `<path d="M24 ${c + 14} c-14 -4 -4 -14 0 -26 c4 8 14 14 0 26 z" fill="#fff" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>`;
  return `<path d="M13 ${c - 8} h24 v6 c0 12 -6 14 -6 22 c0 -8 -12 -10 -12 -22 z" fill="#fff" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>`;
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
  const labelW = ctx.side ? 52 : land ? 84 : 66;
  const bw = Math.floor((W - 16 - labelW) / d.T);
  const headH = ctx.side ? 30 : 38;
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
  // a phone on its side cannot hold 64 px rows for three or four lanes and the rack: the rows shrink to fit, so that every rod is in the window
  const rowH = Math.max(ctx.side ? 34 : 68, Math.min(land ? 118 : 140, Math.floor(avail / (rows + rackRows.length))));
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

  // The room: a wooden proofing shelf, a brick oven with a glowing floor, a marble bench, and a ribbon of beats.
  function drawGrid() {
    const gw = d.T * bw;
    const rackTop = geo.gy + gridH + 8;
    let g = `<defs>
      <linearGradient id="rw-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6A3050"/><stop offset="1" stop-color="#3C1A30"/></linearGradient>
      <radialGradient id="rw-lamp" cx=".3" cy=".1" r=".9"><stop offset="0" stop-color="#FFE0A0" stop-opacity=".55"/><stop offset=".6" stop-color="#FFB05A" stop-opacity=".12"/><stop offset="1" stop-color="#FFB05A" stop-opacity="0"/></radialGradient>
      <linearGradient id="rw-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B9753F"/><stop offset=".5" stop-color="#8A5028"/><stop offset="1" stop-color="#5E3419"/></linearGradient>
      <linearGradient id="rw-wood-in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7A4A26"/><stop offset="1" stop-color="#A06A3A"/></linearGradient>
      <linearGradient id="rw-brick" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C96A45"/><stop offset="1" stop-color="#8E3F2A"/></linearGradient>
      <linearGradient id="rw-mouth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A0E06"/><stop offset=".5" stop-color="#7A2A0C"/><stop offset="1" stop-color="#FFA23A"/></linearGradient>
      <radialGradient id="rw-fire" cx=".5" cy="1" r=".75"><stop offset="0" stop-color="#FFE3A8" stop-opacity=".95"/><stop offset=".45" stop-color="#FF9E3F" stop-opacity=".5"/><stop offset="1" stop-color="#FF9E3F" stop-opacity="0"/></radialGradient>
      <linearGradient id="rw-marble" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6EA"/><stop offset="1" stop-color="#D9BFA8"/></linearGradient>
      <linearGradient id="rw-slate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C79AB0"/><stop offset="1" stop-color="#E4C2D0"/></linearGradient>
      <linearGradient id="rw-brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#B9791E"/><stop offset=".35" stop-color="#FFE3A8"/><stop offset=".6" stop-color="#FFC46B"/><stop offset="1" stop-color="#B9791E"/></linearGradient>
    </defs>`;
    g += `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="26" fill="url(#rw-wall)" stroke="rgba(232,243,255,.45)" stroke-width="3"/>`;
    g += `<rect x="9" y="9" width="${W - 18}" height="${H - 18}" rx="20" fill="none" stroke="rgba(255,196,107,.25)" stroke-width="1.5"/>`;
    // the ribbon of beats
    const rbY = geo.gy + 6;
    g += `<rect x="${geo.gx - 4}" y="${rbY}" width="${gw + 8}" height="${headH - 12}" rx="${(headH - 12) / 2}" fill="#E8F3FF" stroke="#7FA6DE" stroke-width="2"/>`;
    for (let b = 0; b < d.T; b++) g += `<text x="${geo.gx + b * bw + bw / 2}" y="${rbY + (headH - 12) / 2 + 7}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="20" fill="#25407E">${b}</text>`;
    g += `<text x="${8 + labelW / 2}" y="${rbY + (headH - 12) / 2 + 6}" text-anchor="middle" font-family="Lobster Two, Andika" font-weight="700" font-size="${land ? 20 : 17}" fill="#FFE3A8">Beats</text>`;
    lanes.forEach((l) => {
      const r = geo.laneRows[l];
      const y = r.y + 2;
      const h = r.n * rowH - 4;
      if (l === 'shelf') {
        g += `<rect x="8" y="${y}" width="${labelW + gw + 4}" height="${h}" rx="16" fill="url(#rw-wood)"/>`;
        g += `<rect x="${geo.gx}" y="${y + 6}" width="${gw}" height="${h - 14}" rx="10" fill="url(#rw-wood-in)"/>`;
        for (let i = 1; i < r.n; i++) g += `<rect x="${geo.gx - 4}" y="${r.y + i * rowH - 4}" width="${gw + 8}" height="8" rx="4" fill="url(#rw-wood)"/>`;
        for (let i = 0; i < 6; i++) g += `<path d="M${14 + i * 30} ${y + 9} q${labelW / 2} 4 ${labelW - 4} 0" stroke="#5E3419" stroke-opacity=".5" fill="none" stroke-width="1.4"/>`;
        g += `<rect x="${geo.gx - 4}" y="${y + h - 8}" width="${gw + 8}" height="8" rx="4" fill="#C98A52"/>`;
        g += `<rect x="${geo.gx}" y="${y + 6}" width="${gw}" height="${h - 14}" rx="10" fill="url(#rw-lamp)"/><rect x="${geo.gx + 8}" y="${y + 9}" width="${gw - 16}" height="5" rx="2.5" fill="#fff" fill-opacity=".22"/>`;
      } else if (l === 'oven') {
        g += `<rect x="8" y="${y}" width="${labelW + gw + 4}" height="${h}" rx="16" fill="url(#rw-brick)"/>`;
        g += `<g stroke="#F0CDB0" stroke-opacity=".5" stroke-width="2">`;
        for (let ry = y + 14; ry < y + h; ry += 16) g += `<line x1="10" x2="${labelW + gw + 10}" y1="${ry}" y2="${ry}"/>`;
        for (let ry = 0, k2 = 0; y + ry < y + h; ry += 16, k2++) for (let bx = 10 + (k2 % 2) * 20; bx < labelW + gw + 10; bx += 40) g += `<line x1="${bx}" x2="${bx}" y1="${y + ry}" y2="${y + ry + 16}"/>`;
        g += '</g>';
        g += `<path d="M${geo.gx - 2} ${y + h - 6} V${y + 28} Q${geo.gx - 2} ${y + 4} ${geo.gx + 24} ${y + 4} H${geo.gx + gw - 24} Q${geo.gx + gw + 2} ${y + 4} ${geo.gx + gw + 2} ${y + 28} V${y + h - 6} Z" fill="url(#rw-mouth)" stroke="#5A2412" stroke-width="3"/>`;
        g += `<rect x="${geo.gx - 2}" y="${y + h * 0.2}" width="${gw + 4}" height="${h * 0.77}" fill="url(#rw-fire)"/>`;
        for (let fi = 0; fi < 9; fi++) { const fx = geo.gx + gw * (0.06 + fi * 0.11); const fh = h * (0.28 + ((fi * 37) % 20) / 100); g += `<path d="M${fx - 14} ${y + h - 8} C${fx - 10} ${y + h - 8 - fh * 0.5} ${fx + 2} ${y + h - 8 - fh * 0.6} ${fx} ${y + h - 8 - fh} C${fx + 6} ${y + h - 8 - fh * 0.55} ${fx + 16} ${y + h - 8 - fh * 0.4} ${fx + 14} ${y + h - 8} Z" fill="#FFB347" fill-opacity=".75"/><path d="M${fx - 6} ${y + h - 8} C${fx - 4} ${y + h - 8 - fh * 0.3} ${fx} ${y + h - 8 - fh * 0.4} ${fx} ${y + h - 8 - fh * 0.6} C${fx + 4} ${y + h - 8 - fh * 0.3} ${fx + 7} ${y + h - 8 - fh * 0.2} ${fx + 6} ${y + h - 8} Z" fill="#FFE9A8" fill-opacity=".85"/>`; }
      } else {
        g += `<rect x="8" y="${y}" width="${labelW + gw + 4}" height="${h}" rx="16" fill="url(#rw-marble)"/>`;
        g += `<rect x="${geo.gx}" y="${y + 6}" width="${gw}" height="${h - 12}" rx="10" fill="url(#rw-slate)"/>`;
        g += `<path d="M30 ${y + h - 10} q40 -20 80 -4 M${geo.gx + gw * 0.5} ${y + 12} q50 14 90 4" stroke="#C9A58F" stroke-opacity=".6" fill="none" stroke-width="1.6"/>`;
      }
      // pearls on the beat lines, and the faint lines to aim at
      for (let b = 0; b <= d.T; b++) {
        const x = geo.gx + b * bw;
        g += `<line x1="${x}" x2="${x}" y1="${y + 8}" y2="${y + h - 8}" stroke="#E8F3FF" stroke-opacity="${b === 0 || b === d.T ? 0 : 0.16}" stroke-width="2" stroke-dasharray="3 7"/>`;
        g += `<circle cx="${x}" cy="${y + h - 5}" r="3" fill="#E8F3FF" fill-opacity=".9"/>`;
      }
      // a brass plaque names the place
      const names = l === 'shelf' ? ['Warm', 'shelf'] : l === 'oven' ? ['Oven'] : ['Hands'];
      const ph = Math.min(names.length > 1 ? 50 : 36, h - 6);
      const py = y + h / 2 - ph / 2;
      g += `<rect x="14" y="${py}" width="${labelW - 12}" height="${ph}" rx="12" fill="url(#rw-brass)" stroke="#8A5A12" stroke-width="2"/>`;
      names.forEach((n, i) => { g += `<text x="${14 + (labelW - 12) / 2}" y="${py + ph / 2 + (names.length > 1 ? -4 : 6) + i * 20}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="${ctx.side ? 13 : land ? 16 : 14}" fill="#4A2008">${n}</text>`; });
    });
    // the brass bell on its bracket at the end of the last beat
    const bx = geo.gx + gw + 2;
    g += `<g transform="translate(${bx - 17} ${geo.gy - 1})"><path d="M17 -2 V6" stroke="#8A5A12" stroke-width="3"/><path d="M17 4 C5 6 3 20 0 30 H34 C31 20 29 6 17 4 Z" fill="url(#rw-brass)" stroke="#8A5A12" stroke-width="1.6"/><circle cx="17" cy="33" r="5" fill="#B9791E"/>${hi(10, 14, 3, 7, -10)}</g>`;
    // the rack below: a floury board
    const rackH = Math.min(H - rackTop - 10, rackRows.length * (rowH + 4) + 22);
    if (rackH > 30) {
      g += `<rect x="10" y="${rackTop}" width="${W - 20}" height="${rackH}" rx="18" fill="url(#rw-wood)" opacity=".95"/>`;
      g += `<rect x="10" y="${rackTop}" width="${W - 20}" height="6" rx="3" fill="#E1A56B"/>`;
      for (let i = 0; i < 26; i++) g += `<circle cx="${20 + ((i * 97) % (W - 40))}" cy="${rackTop + 12 + ((i * 41) % Math.max(10, rackH - 20))}" r="${1.1 + (i % 3) * 0.5}" fill="#fff" fill-opacity=".45"/>`;
    }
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
      el.innerHTML = rodSvg(r.w, r.h, st.lane, t.label, iconFor(st.lane, r.h));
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
