// The grid tray (3.2, 4.4, 5.3): cut along the lines with a finger so every piece is the same size.
import { installDefs, fill, lin, shadow, hi, svg, slab } from '../art/svgkit.js';
import { PAL } from '../art/palette.js';
import { groups, edgeKey, solved as traySolved } from '../rules/tray.js';
import { drawFigure, poseState } from '../art/people.js';
import { CAST } from '../../../cast.js';

const TINTS = ['#FFD0E2', '#BFF5E0', '#FFE3A8', '#BFD9F5', '#E9D2FF', '#FFC9A8'];

export function mount(host, ctx) {
  installDefs();
  const d = ctx.data;
  const { w: AW, h: AH } = ctx.area;
  host.innerHTML = '';
  const layer = document.createElement('div');
  layer.className = 'layer';
  layer.style.pointerEvents = 'none';
  host.append(layer);
  const ts = Math.floor(Math.min((AW * 0.92) / d.W, (AH - 78) / d.H, d.W <= 4 ? 108 : 84));
  const gw = ts * d.W;
  const gh = ts * d.H;
  const ox = Math.round((AW - gw) / 2);
  const oy = Math.round((AH - 22 - gh) / 2) + 4;
  // the friends who will share it wait beside the tray, each in a glass ring with a name
  const kids = d.kids || [];
  const sideW = ox - 30;
  const fs = ctx.side ? 60 : 76;
  const friends = (() => {
    if (!kids.length || sideW < fs + 16) return null;
    const half = Math.ceil(kids.length / 2);
    const pos = [];
    kids.forEach((id, i) => {
      const left = i < half;
      const idx = left ? i : i - half;
      const n = left ? half : kids.length - half;
      const step = Math.min(fs + 58, Math.max(ctx.side ? 90 : 108, (gh + 30) / Math.max(n, 1)));
      // a ring, its name and the gap under it are 108 px: the last friend stays inside the board
      const y = Math.max(4, Math.min(AH - (ctx.side ? 88 : 108), oy + gh / 2 - (n * step) / 2 + idx * step + 4));
      pos.push({ id, x: left ? (ox - 22 - fs) / 2 : ox + gw + 22 + (AW - (ox + gw + 22) - fs) / 2, y });
    });
    return pos;
  })();
  const fl = document.createElement('div');
  fl.className = 'layer';
  host.append(fl);
  if (friends) friends.forEach((f) => {
    const cell = document.createElement('div');
    cell.style.cssText = `position:absolute;left:${f.x - 14}px;top:${f.y}px;width:${fs + 28}px;text-align:center;pointer-events:none`;
    const c = document.createElement('canvas');
    c.width = c.height = fs * 2;
    c.style.cssText = `width:${fs}px;height:${fs}px;border-radius:50%;background:radial-gradient(circle at 40% 30%,#FFE3A8,#FF9E3F);box-shadow:0 0 0 4px rgba(232,243,255,.9),0 0 0 7px rgba(158,42,92,.5),0 5px 8px rgba(8,16,40,.45)`;
    const gg = c.getContext('2d');
    gg.scale(2, 2);
    const HH = fs * 2.2;
    gg.translate(fs / 2, fs * 0.5 + HH * 0.736);
    drawFigure(gg, f.id, poseState('idle', 0), HH, { shadow: false });
    const name = document.createElement('div');
    name.textContent = CAST[f.id]?.name || '';
    name.style.cssText = `font:700 ${ctx.side ? 15 : 18}px Andika,sans-serif;color:#6A1F46;margin-top:${ctx.side ? 2 : 6}px;text-shadow:0 1px 0 rgba(255,255,255,.8)`;
    cell.append(c, name);
    fl.append(cell);
  });
  const cherries = new Set((d.cherries || []).map(([x, y]) => y * d.W + x));
  host.style.touchAction = 'none';

  function render(s) {
    const gs = groups(d, s);
    const isSolved = traySolved(d, s);
    const slabW = friends ? AW - 8 : Math.min(AW - 8, gw + 150);
    let g = slab(friends ? 4 : (AW - slabW) / 2, 4, slabW, AH - 26, { r: 34, seed: d.W * 3 + d.H, light: 0.78 });
    g += shadow(ox + gw / 2, oy + gh + 30, gw * 0.62, 16);
    g += `<rect x="${ox - 22}" y="${oy - 22}" width="${gw + 44}" height="${gh + 44}" rx="26" fill="${lin('cocoa')}"/><rect x="${ox - 12}" y="${oy - 12}" width="${gw + 24}" height="${gh + 24}" rx="18" fill="#22100A" fill-opacity=".7"/>`;
    g += `<rect x="${ox - 22}" y="${oy - 22}" width="${gw + 44}" height="9" rx="4" fill="#fff" fill-opacity=".25"/>`;
    const groupOf = {};
    gs.forEach((gr, i) => gr.cells.forEach((c) => (groupOf[c] = i)));
    const gap = isSolved ? 7 : 0;
    for (let c = 0; c < d.W * d.H; c++) {
      const x = ox + (c % d.W) * ts;
      const y = oy + Math.floor(c / d.W) * ts;
      const tile = d.cherries ? 'pink' : 'bread';
      const gi = groupOf[c];
      const sx = isSolved ? ((gi % 3) - 1) * gap : 0;
      const sy = isSolved ? ((gi % 2) - 0.5) * gap : 0;
      g += `<g transform="translate(${sx} ${sy})"><rect x="${x + 3}" y="${y + 6}" width="${ts - 6}" height="${ts - 6}" rx="${ts * 0.12}" fill="#7A3E12" fill-opacity=".55"/><rect x="${x + 3}" y="${y + 3}" width="${ts - 6}" height="${ts - 6}" rx="${ts * 0.12}" fill="${isSolved ? TINTS[gi % TINTS.length] : fill(tile)}"/><rect x="${x + 6}" y="${y + 5}" width="${ts - 12}" height="${ts * 0.2}" rx="${ts * 0.08}" fill="#fff" fill-opacity="${isSolved ? 0.5 : 0.28}"/>`;
      if (!d.cherries) for (let k = 0; k < 6; k++) g += `<circle cx="${x + ts * (0.2 + ((k * 37) % 60) / 100)}" cy="${y + ts * (0.3 + ((k * 53) % 50) / 100)}" r="1.6" fill="#fff" fill-opacity=".7"/>`;
      g += '</g>';
    }
    // grooves along the cut edges
    s.cuts.forEach((k) => {
      const [a, b] = k.split('-').map(Number);
      let x1; let y1; let x2; let y2;
      if (b - a === 1) { x1 = x2 = ox + (b % d.W) * ts; y1 = oy + Math.floor(a / d.W) * ts; y2 = y1 + ts; }
      else { y1 = y2 = oy + Math.floor(b / d.W) * ts; x1 = ox + (a % d.W) * ts; x2 = x1 + ts; }
      g += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#22100A" stroke-width="12" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#8A4417" stroke-width="7" stroke-linecap="round"/>`;
    });
    // cherries
    cherries.forEach((c) => {
      const x = ox + (c % d.W) * ts + ts / 2;
      const y = oy + Math.floor(c / d.W) * ts + ts * 0.62;
      const r = ts * 0.2;
      g += `<path d="M${x} ${y - r} q${r * 0.4} ${-r * 1.1} ${r * 0.9} ${-r * 1.2}" stroke="#3E7A4A" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fill('cherry')}"/>${hi(x - r * 0.35, y - r * 0.4, r * 0.3, r * 0.17, -30)}`;
    });
    // each piece shows its own number of squares, and how many cherries it holds
    gs.forEach((gr, i) => {
      let cx = gr.cells.reduce((n, c) => n + (c % d.W), 0) / gr.cells.length;
      let cy = gr.cells.reduce((n, c) => n + Math.floor(c / d.W), 0) / gr.cells.length;
      // the number sits on a square without a cherry: the one nearest the middle of the piece
      if (d.cherries) {
        const free = gr.cells.filter((c) => !cherries.has(c));
        if (free.length) { free.sort((a, b) => Math.hypot((a % d.W) - cx, Math.floor(a / d.W) - cy) - Math.hypot((b % d.W) - cx, Math.floor(b / d.W) - cy)); cx = free[0] % d.W; cy = Math.floor(free[0] / d.W) - 0.12; }
      }
      const mismatch = !isSolved && gs.length > 1 && gs.some((o) => o.area !== gr.area);
      const x = ox + (cx + 0.5) * ts + (isSolved ? ((i % 3) - 1) * gap : 0);
      const y = oy + (cy + 0.5) * ts - (d.cherries ? ts * 0.06 : 0);
      g += `<g ${mismatch ? 'class="breathe"' : ''}><text x="${x}" y="${y + ts * 0.14}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="${ts * 0.4}" fill="#fff" stroke="#6B3C25" stroke-width="${ts * 0.03}" paint-order="stroke">${gr.area}</text></g>`;
    });
    layer.innerHTML = svg(AW, AH, g);
    layer.setAttribute('aria-label', `Tray, ${gs.length} pieces`);
  }

  // finger strokes snap to the grid lines
  const nearestEdge = (p) => {
    let best = null; let bd = 24;
    // vertical lines
    for (let i = 1; i < d.W; i++) {
      const lx = ox + i * ts;
      const row = Math.floor((p.y - oy) / ts);
      if (row < 0 || row >= d.H) continue;
      const t = ((p.y - oy) - row * ts) / ts;
      if (t < 0.12 || t > 0.88) continue;
      const dist = Math.abs(p.x - lx);
      if (dist < bd) { bd = dist; best = [row * d.W + i - 1, row * d.W + i]; }
    }
    for (let j = 1; j < d.H; j++) {
      const ly = oy + j * ts;
      const col = Math.floor((p.x - ox) / ts);
      if (col < 0 || col >= d.W) continue;
      const t = ((p.x - ox) - col * ts) / ts;
      if (t < 0.12 || t > 0.88) continue;
      const dist = Math.abs(p.y - ly);
      if (dist < bd) { bd = dist; best = [(j - 1) * d.W + col, j * d.W + col]; }
    }
    return best;
  };
  const local = (e) => { const r = host.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  let stroke = null;
  host.addEventListener('pointerdown', (e) => {
    if (stroke) return;
    if (e.cancelable) e.preventDefault();
    try { host.setPointerCapture(e.pointerId); } catch { /* mouse */ }
    const p = local(e);
    stroke = { id: e.pointerId, last: p, start: p, moved: false, edges: new Map() };
  });
  host.addEventListener('pointermove', (e) => {
    if (!stroke || e.pointerId !== stroke.id) return;
    const p = local(e);
    if (Math.hypot(p.x - stroke.start.x, p.y - stroke.start.y) > 10) stroke.moved = true;
    if (!stroke.moved) return;
    const dist = Math.hypot(p.x - stroke.last.x, p.y - stroke.last.y);
    const n = Math.max(1, Math.ceil(dist / 6));
    for (let i = 1; i <= n; i++) {
      const q = { x: stroke.last.x + ((p.x - stroke.last.x) * i) / n, y: stroke.last.y + ((p.y - stroke.last.y) * i) / n };
      const ed = nearestEdge(q);
      if (ed) stroke.edges.set(edgeKey(ed[0], ed[1]), ed);
    }
    stroke.last = p;
  });
  const end = (e, cancel) => {
    if (!stroke || e.pointerId !== stroke.id) return;
    const st = stroke;
    stroke = null;
    if (cancel) return;
    if (!st.moved) {
      const ed = nearestEdge(st.start);
      if (!ed) { ctx.tip('tray', 'drag'); return; }
      const r = ctx.dispatch({ t: 'toggle', a: ed[0], b: ed[1] });
      if (r.ok) ctx.score.groove();
      return;
    }
    const cut = [...st.edges.values()].filter(([a, b]) => !ctx.state().cuts.includes(edgeKey(a, b)));
    if (!cut.length) { ctx.tip('tray', 'drag'); return; }
    const r = ctx.dispatch({ t: 'cuts', edges: cut });
    if (r.ok) {
      ctx.score.cut();
      const gs = groups(d, ctx.state());
      if (gs.length > 1 && gs.some((g) => g.area !== gs[0].area)) ctx.tip('tray', 'sizes');
    }
  };
  host.addEventListener('pointerup', (e) => end(e, false));
  host.addEventListener('pointercancel', (e) => end(e, true));

  const edgeMid = (a, b) => (b - a === 1
    ? { x: ox + (b % d.W) * ts, y: oy + Math.floor(a / d.W) * ts + ts / 2 }
    : { x: ox + (a % d.W) * ts + ts / 2, y: oy + Math.floor(b / d.W) * ts });
  const board = {
    render(s, fx) {
      render(s);
      if (fx?.edges || fx?.edge) ctx.score.groove();
    },
    refuse() {},
    solvedMoment() { ctx.score.level_all(); },
    rects(a) {
      if (a.t === 'cuts') { const m1 = edgeMid(...a.edges[0]); const m2 = edgeMid(...a.edges[a.edges.length - 1]); return { from: { x: Math.min(m1.x, m2.x) - 30, y: Math.min(m1.y, m2.y) - 30, w: Math.abs(m1.x - m2.x) + 60, h: Math.abs(m1.y - m2.y) + 60 }, to: null }; }
      const m = edgeMid(a.a, a.b);
      return { from: { x: m.x - 30, y: m.y - 30, w: 60, h: 60 }, to: null };
    },
    gestures(a) {
      if (a.t === 'cuts') {
        const m1 = edgeMid(...a.edges[0]);
        const m2 = edgeMid(...a.edges[a.edges.length - 1]);
        if (a.edges.length === 1) return [{ kind: 'tap', x: m1.x, y: m1.y, label: 'cut a groove' }];
        return [{ kind: 'drag', x: m1.x, y: m1.y, x2: m2.x, y2: m2.y, label: 'cut along the line' }];
      }
      const m = edgeMid(a.a, a.b);
      return [{ kind: 'tap', x: m.x, y: m.y, label: 'lift a groove' }];
    },
    destroy() {},
  };
  board.render(ctx.state(), null);
  return board;
}
