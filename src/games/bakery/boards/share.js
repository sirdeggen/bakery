// Knife and plates (3.1, 3.3, 3.4, 3.5): cut loaves, pies, rolls and a layered cake, and share the pieces
// onto plates that sit on little balances.
import { installDefs, fill, lin, shadow, hi, svg, slab } from '../art/svgkit.js';
import { PAL } from '../art/palette.js';
import { createDnd, within, center, asPiece } from './dnd.js';
import { gumdrop } from '../ui.js';
import { ROUND, cellsOf, target, sums, strokesLeft } from '../rules/share.js';
import { CAST } from '../../../cast.js';
import { drawFigure, poseState } from '../art/people.js';

const DEG = Math.PI / 180;
const pt = (R, a, r = R) => [R + Math.sin(a * DEG) * r, R - Math.cos(a * DEG) * r];

function wedgePath(R, mask) {
  let d = '';
  cellsOf(mask).forEach((k) => {
    const [x0, y0] = pt(R, k * 45);
    const [x1, y1] = pt(R, (k + 1) * 45);
    d += `M${R} ${R} L${x0.toFixed(1)} ${y0.toFixed(1)} A${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z `;
  });
  return d;
}
const centroidAngle = (mask) => {
  const cs = cellsOf(mask);
  // average on the circle
  let sx = 0; let sy = 0;
  cs.forEach((k) => { sx += Math.sin((k + 0.5) * 45 * DEG); sy += Math.cos((k + 0.5) * 45 * DEG); });
  return Math.atan2(sx, sy) / DEG;
};

function itemArt(kind, R, layer) {
  const S = 2 * R;
  let s = '';
  if (kind === 'loaf') {
    s += `<circle cx="${R}" cy="${R}" r="${R}" fill="${fill('bread')}"/>`;
    for (let i = 0; i < 70; i++) { const a = (i * 137.5) % 360; const r = ((i * 53) % 100) / 100 * R * 0.9; const [x, y] = pt(R, a, r); s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${1 + (i % 3) * 0.5}" fill="#8A4417" fill-opacity=".3"/>`; }
    [-0.4, 0, 0.4].forEach((o) => { s += `<path d="M${R + o * R - R * 0.12} ${R - R * 0.5} Q${R + o * R + R * 0.12} ${R} ${R + o * R - R * 0.1} ${R + R * 0.5}" stroke="#F4D9A3" stroke-width="${R * 0.07}" stroke-linecap="round" fill="none" stroke-opacity=".8"/>`; });
    s += hi(R * 0.6, R * 0.5, R * 0.22, R * 0.07, -35);
  } else if (kind === 'pie') {
    s += `<circle cx="${R}" cy="${R}" r="${R}" fill="${fill('bread')}"/><circle cx="${R}" cy="${R}" r="${R * 0.82}" fill="${fill('cherry')}"/>`;
    for (let i = 0; i < 24; i++) { const [x, y] = pt(R, i * 15, R * 0.92); s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${R * 0.06}" fill="${fill('bread')}"/>`; }
    [-0.4, 0, 0.4].forEach((o) => { s += `<rect x="${R + o * R * 0.8 - R * 0.06}" y="${R * 0.22}" width="${R * 0.12}" height="${R * 1.56}" rx="${R * 0.05}" fill="${fill('cream')}"/><rect x="${R * 0.22}" y="${R + o * R * 0.8 - R * 0.06}" width="${R * 1.56}" height="${R * 0.12}" rx="${R * 0.05}" fill="${fill('cream')}" fill-opacity=".92"/>`; });
    s += hi(R * 0.55, R * 0.45, R * 0.16, R * 0.05, -35);
  } else if (kind === 'cake') {
    if (layer === 'b') {
      s += `<circle cx="${R}" cy="${R}" r="${R}" fill="#E9C57F"/><circle cx="${R}" cy="${R}" r="${R * 0.94}" fill="${fill('cream')}"/><circle cx="${R}" cy="${R}" r="${R * 0.84}" fill="#E9C57F"/>`;
      for (let i = 0; i < 40; i++) { const a = (i * 137.5) % 360; const r = ((i * 53) % 100) / 100 * R * 0.8; const [x, y] = pt(R, a, r); s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.2" fill="#B88A44" fill-opacity=".4"/>`; }
    } else {
      s += `<circle cx="${R}" cy="${R}" r="${R}" fill="#E9C57F"/><circle cx="${R}" cy="${R}" r="${R * 0.96}" fill="${fill('pink')}"/>`;
      for (let i = 0; i < 18; i++) { const [x, y] = pt(R, i * 20, R * 0.94); s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${R * 0.07}" fill="${fill('pink')}"/>`; }
      s += `<circle cx="${R}" cy="${R}" r="${R * 0.62}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="${R * 0.04}"/>`;
      s += `<circle cx="${R}" cy="${R}" r="${R * 0.13}" fill="${fill('cherry')}"/>${hi(R - R * 0.04, R - R * 0.05, R * 0.04, R * 0.02, -30)}`;
      s += hi(R * 0.55, R * 0.5, R * 0.18, R * 0.05, -35);
    }
  }
  return { s, S };
}

function rollArt(r, units) {
  const sc = Math.sqrt(units / 16);
  const w = 2 * r;
  const rx = r * sc;
  const ry = r * 0.78 * sc;
  let s = shadow(r, r + ry * 0.9, rx * 1.1, 6);
  s += `<ellipse cx="${r}" cy="${r}" rx="${rx}" ry="${ry}" fill="${fill('bread')}"/>`;
  s += `<path d="M${r - rx * 0.6} ${r - ry * 0.1} Q${r} ${r + ry * 0.25} ${r + rx * 0.6} ${r - ry * 0.1}" stroke="#F4D9A3" stroke-width="${r * 0.08}" fill="none" stroke-linecap="round"/>`;
  if (units < 16) s += `<ellipse cx="${r + rx * 0.5}" cy="${r}" rx="${rx * 0.18}" ry="${ry * 0.72}" fill="#F4D9A3"/>`;
  s += hi(r - rx * 0.35, r - ry * 0.5, rx * 0.22, ry * 0.1, -20);
  return svg(w, w, s);
}

export function mount(host, ctx) {
  installDefs();
  const d = ctx.data;
  const { w: W, h: H } = ctx.area;
  const land = W >= H * 1.2;
  const tiny = W < 500;
  host.innerHTML = '';
  const back = document.createElement('div');
  back.className = 'layer';
  const mid = document.createElement('div');
  mid.className = 'layer';
  const front = document.createElement('div');
  front.className = 'layer';
  host.append(back, mid, front);
  const nItems = d.items.length;
  const nPlates = d.plates.length;
  // regions
  // stacked in portrait: the cake or pies large on top, the plates below (one row of up to four needs less room than two rows)
  const oneRow = nPlates <= 4;
  const split = tiny ? 0.4 : oneRow ? 0.6 : 0.5;
  const board = land ? { x: 6, y: 6, w: W * 0.5, h: H - 12 } : { x: 6, y: 6, w: W - 12, h: H * split - 6 };
  const plateReg = land ? { x: W * 0.52, y: 6, w: W * 0.47, h: H - 12 } : { x: 6, y: H * split, w: W - 12, h: H * (1 - split) - 6 };
  const geo = { items: [], plates: [] };
  const round = d.items.map((k) => ROUND.has(k));
  // item layout
  if (nItems === 1) {
    const R = Math.min(board.w * 0.4, board.h * (land ? 0.4 : 0.37));
    geo.items.push({ cx: board.x + board.w / 2, cy: board.y + board.h * 0.5, R });
  } else if (nItems === 3) {
    const R = Math.min(board.w / (land ? 5.2 : 6.2), board.h * (land ? 0.27 : 0.3));
    const pos = land ? [[0.27, 0.27], [0.73, 0.27], [0.5, 0.7]] : [[0.2, 0.5], [0.5, 0.5], [0.8, 0.5]];
    pos.forEach(([fx, fy]) => geo.items.push({ cx: board.x + board.w * fx, cy: board.y + board.h * fy, R }));
  } else {
    const cols = 3;
    const rr = Math.min(board.w / (cols * 2.5), board.h / 5.6);
    d.items.forEach((_, i) => geo.items.push({ cx: board.x + board.w * (0.22 + (i % cols) * 0.28), cy: board.y + board.h * (0.28 + Math.floor(i / cols) * 0.36), R: rr, roll: true }));
  }
  // plate layout
  const cols = land ? (nPlates <= 2 ? nPlates : nPlates <= 4 ? 2 : 4) : Math.min(nPlates, 4);
  const rowsN = Math.ceil(nPlates / cols);
  const cw = plateReg.w / cols;
  const ch = plateReg.h / rowsN;
  // each plate is one unit: the friend's face on top, the plate on its balance, the name under it (the pan itself tips)
  const faceS = Math.min(46, cw * 0.4, ch * 0.22);
  const pr = Math.max(24, Math.min(cw * 0.42, (ch - faceS - 76) / 1.6, 76));
  d.plates.forEach((_, k) => {
    const c = k % cols; const r = Math.floor(k / cols);
    const top = plateReg.y + ch * r + 8;
    geo.plates.push({ cx: plateReg.x + cw * (c + 0.5), cy: top + faceS + 12 + pr * 0.95, R: pr, face: { x: plateReg.x + cw * (c + 0.5) - faceS / 2, y: top, s: faceS }, cell: { x: plateReg.x + cw * c, y: plateReg.y + ch * r, w: cw, h: ch } });
  });
  const knife = { x: land ? board.x + 10 : board.x + 10, y: board.y + board.h - 62, w: 170, h: 62 };
  let sideways = false;
  const tgt = target(d);
  // a piece on a plate is drawn small enough to sit inside it: a half is as wide as the item, an eighth a narrow sliver
  const pieceScale = (p) => {
    if (p.kind === 'roll') return 1;
    const n = cellsOf(p.mask).length;
    const reach = n >= 4 ? 0.95 : n >= 2 ? 1.3 : 1.7;
    return Math.min(0.5, (pr * reach) / geo.items[p.item].R);
  };
  const faces = {};

  const itemOf = (p) => geo.items[p.item];
  function geomOf(p, s) {
    const it = itemOf(p);
    if (p.plate >= 0) {
      const pl = geo.plates[p.plate];
      const mates = s.pcs.filter((q) => q.plate === p.plate);
      const idx = mates.indexOf(p);
      const n = mates.length;
      const f = pieceScale(p);
      let ox = 0; let oy = 0;
      if (n > 1) { const a = (idx / n) * 2 * Math.PI + 0.6; ox = Math.cos(a) * pl.R * 0.38; oy = Math.sin(a) * pl.R * 0.28; }
      if (p.kind === 'roll') {
        const r = it.R;
        return { x: pl.cx + ox - r, y: pl.cy + oy - r - pl.R * 0.05, s: Math.min(0.78, (pl.R * 0.95) / r), cx: pl.cx + ox, cy: pl.cy + oy };
      }
      // wedge: centroid of the wedge to the plate centre
      const ang = centroidAngle(p.mask);
      const cr = p.mask === 255 ? 0 : it.R * (cellsOf(p.mask).length >= 4 ? 0.25 : 0.55);
      const [cxl, cyl] = pt(it.R, ang, cr);
      // the element scales about its own centre, so the centroid lands at centre + (local - centre) * f
      return { x: pl.cx + ox - it.R - (cxl - it.R) * f, y: pl.cy + oy - it.R - (cyl - it.R) * f - pl.R * 0.05, s: f, cx: pl.cx + ox, cy: pl.cy + oy };
    }
    if (p.kind === 'roll') {
      const mates = s.pcs.filter((q) => q.item === p.item && q.plate === -1);
      const idx = mates.indexOf(p);
      const off = (idx - (mates.length - 1) / 2) * it.R * 1.3;
      return { x: it.cx - it.R + off, y: it.cy - it.R, s: 1, cx: it.cx + off, cy: it.cy };
    }
    const mates = s.pcs.filter((q) => q.item === p.item && q.plate === -1);
    const sep = mates.length > 1 ? 9 : 0;
    const ang = centroidAngle(p.mask);
    const dx = Math.sin(ang * DEG) * sep;
    const dy = -Math.cos(ang * DEG) * sep;
    const [cxl, cyl] = pt(it.R, ang, p.mask === 255 ? 0 : it.R * (cellsOf(p.mask).length >= 4 ? 0.3 : 0.6));
    return { x: it.cx - it.R + dx, y: it.cy - it.R + dy, s: 1, cx: it.cx - it.R + cxl + dx, cy: it.cy - it.R + cyl + dy };
  }

  function drawBack(s) {
    back.innerHTML = '';
    const sums_ = sums(d, s);
    // the chopping board: honey maple with a rim light, and the friends' plates on a marble slab
    let b = `<defs><linearGradient id="shb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E2AE72"/><stop offset=".55" stop-color="#C58A52"/><stop offset="1" stop-color="#9A6234"/></linearGradient></defs>`;
    b += shadow(board.x + board.w / 2, board.y + board.h + 4, board.w * 0.5, 16);
    b += `<rect x="${board.x}" y="${board.y + 8}" width="${board.w}" height="${board.h - 8}" rx="30" fill="#6B3C1C"/>`;
    b += `<rect x="${board.x}" y="${board.y}" width="${board.w}" height="${board.h - 8}" rx="30" fill="url(#shb)"/>`;
    for (let i = 1; i < 14; i++) b += `<path d="M${board.x + 16} ${board.y + i * (board.h / 14)} q${board.w * 0.25} 5 ${board.w * 0.5} 0 t${board.w * 0.46} 0" stroke="#7A4A22" stroke-opacity=".22" fill="none" stroke-width="2"/>`;
    b += `<rect x="${board.x + 20}" y="${board.y + 5}" width="${board.w - 40}" height="7" rx="3.5" fill="#fff" fill-opacity=".45"/><rect x="${board.x + 2}" y="${board.y + 2}" width="${board.w - 4}" height="${board.h - 12}" rx="28" fill="none" stroke="#FFE9C8" stroke-opacity=".6" stroke-width="2.5"/>`;
    b += slab(plateReg.x, plateReg.y, plateReg.w, plateReg.h - 10, { r: 30, seed: 11, light: 0.4 });
    // creases and rim dots on round items that are still whole enough to cut
    geo.items.forEach((it, i) => {
      if (!round[i]) return;
      b += shadow(it.cx, it.cy + it.R * 0.95, it.R * 1.1, it.R * 0.12).replace('<ellipse', '<ellipse');
    });
    const sv = svg(W, H, b);
    back.innerHTML = sv;
    // plates with their balances
    geo.plates.forEach((pl, k) => {
      const diff = sums_[k] - tgt;
      const dy = Math.max(-30, Math.min(30, diff * 10));
      const level = diff === 0 && tgt > 0 && s.pcs.every((p) => p.plate !== -1);
      const R = pl.R;
      const ang = Math.max(-60, Math.min(60, diff * 12));
      let g = '';
      const dcy = pl.cy + R * 0.62 + 8;
      // pan on its stalk
      g += `<rect x="${pl.cx - 5}" y="${pl.cy + R * 0.62 + dy}" width="10" height="${22 + 8 - dy}" fill="${PAL.gold[2]}"/>`;
      g += `<ellipse cx="${pl.cx}" cy="${pl.cy + R * 0.62 + dy}" rx="${R * 1.1}" ry="${R * 0.3}" fill="${fill('gold')}"/>`;
      // the plate
      g += `<ellipse cx="${pl.cx}" cy="${pl.cy + dy}" rx="${R}" ry="${R * 0.78}" fill="${PAL.mint[1]}"/><ellipse cx="${pl.cx}" cy="${pl.cy + dy - 2}" rx="${R * 0.88}" ry="${R * 0.66}" fill="#E8F3FF"/><ellipse cx="${pl.cx}" cy="${pl.cy + dy}" rx="${R * 0.62}" ry="${R * 0.44}" fill="#fff" fill-opacity=".6"/>`;
      if (level) g += `<ellipse cx="${pl.cx}" cy="${pl.cy + dy}" rx="${R * 1.12}" ry="${R * 0.88}" fill="none" stroke="${PAL.gold[1]}" stroke-width="5"/>`;
      g += `<text x="${pl.cx}" y="${pl.cy + R * 0.62 + 52}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="${tiny ? 15 : 18}" fill="#5A1F3F" stroke="#fff" stroke-opacity=".8" stroke-width="3" paint-order="stroke">${CAST[d.plates[k]].name}</text>`;
      const el = document.createElement('div');
      el.className = 'tgt plate';
      el.dataset.test = `plate-${k}`;
      el.dataset.target = `plate-${k}`;
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', `${CAST[d.plates[k]].name}'s plate, ${sums_[k]} of ${tgt} sixteenths`);
      Object.assign(el.style, { left: '0px', top: '0px', width: `${W}px`, height: `${H}px`, pointerEvents: 'none' });
      el.innerHTML = svg(W, H, g);
      back.append(el);
      // a face on a little flag
      const fc = document.createElement('canvas');
      const fs = pl.face.s;
      fc.width = fc.height = Math.round(fs * 2);
      fc.style.cssText = `position:absolute;left:${pl.face.x}px;top:${pl.face.y}px;width:${fs}px;height:${fs}px;border-radius:50%;background:radial-gradient(circle at 40% 30%,#FFE3A8,#FF9E3F);pointer-events:none`;
      const gg = fc.getContext('2d');
      gg.scale(2, 2);
      const HH = fs * 2.2;
      gg.translate(fs / 2, fs * 0.5 + HH * 0.736);
      drawFigure(gg, d.plates[k], poseState('idle', 0), HH, { shadow: false });
      back.append(fc);
    });
    // creases
    geo.items.forEach((it, i) => {
      if (!round[i]) return;
      const whole = s.pcs.filter((p) => p.item === i && p.plate === -1);
      if (!whole.length) return;
      let cr = '';
      for (let c = 0; c < 4; c++) {
        const [x0, y0] = pt(it.R, c * 45, it.R * 0.96);
        const [x1, y1] = pt(it.R, c * 45 + 180, it.R * 0.96);
        cr += `<line x1="${it.cx - it.R + x0}" y1="${it.cy - it.R + y0}" x2="${it.cx - it.R + x1}" y2="${it.cy - it.R + y1}" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-dasharray="3 6"/>`;
      }
      const el = document.createElement('div');
      el.className = 'creases';
      el.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none';
      el.innerHTML = svg(W, H, cr);
      back.append(el);
    });
  }

  function drawPieces(s) {
    mid.innerHTML = '';
    front.innerHTML = '';
    // rim dots
    geo.items.forEach((it, i) => {
      if (!round[i]) return;
      for (let dd = 0; dd < 8; dd++) {
        const [x, y] = pt(0, dd * 45, 0);
        const rr = it.R + 34;
        const px = it.cx + Math.sin(dd * 45 * DEG) * rr;
        const py = it.cy - Math.cos(dd * 45 * DEG) * rr;
        const dot = document.createElement('div');
        dot.className = 'rimdot tgt';
        dot.dataset.target = `dot-${i}-${dd}`;
        dot.dataset.test = `dot-${i}-${dd}`;
        dot.tabIndex = 0;
        dot.setAttribute('role', 'button');
        dot.setAttribute('aria-label', `Cut here`);
        Object.assign(dot.style, { left: `${px - 32}px`, top: `${py - 32}px`, width: '64px', height: '64px' });
        mid.append(dot);
      }
    });
    s.pcs.forEach((p) => {
      const it = itemOf(p);
      const g = geomOf(p, s);
      const el = document.createElement('div');
      asPiece(el, { kind: p.kind === 'roll' ? 'roll' : 'wedge', id: p.id }, `${p.kind === 'roll' ? 'Roll' : d.items[p.item]} piece, ${p.units} sixteenths${p.plate >= 0 ? `, on ${CAST[d.plates[p.plate]].name}'s plate` : ''}`);
      el.dataset.test = `piece-${p.id}`;
      el.style.minWidth = '0'; el.style.minHeight = '0';
      if (p.kind === 'roll') {
        Object.assign(el.style, { left: `${g.x}px`, top: `${g.y}px`, width: `${it.R * 2}px`, height: `${it.R * 2}px`, transform: `scale(${g.s})`, transformOrigin: 'center', pointerEvents: 'auto', zIndex: p.plate >= 0 ? '12' : '8' });
        el.innerHTML = rollArt(it.R, p.units);
      } else {
        const S = it.R * 2;
        const cid = `cp-${p.id.replace(/[^a-z0-9]/gi, '_')}`;
        const art = itemArt(d.items[p.item], it.R, p.layer);
        const wp = wedgePath(it.R, p.mask);
        el.classList.add('wedge');
        Object.assign(el.style, { left: `${g.x}px`, top: `${g.y}px`, width: `${S}px`, height: `${S}px`, transform: `scale(${g.s})`, transformOrigin: 'center', pointerEvents: 'none', zIndex: p.plate >= 0 ? '12' : '8' });
        el.innerHTML = svg(S, S, `<defs><clipPath id="${cid}"><path d="${wp}"/></clipPath></defs><g clip-path="url(#${cid})">${art.s}</g><path d="${wp}" fill="none" stroke="${d.items[p.item] === 'pie' ? '#FFD0E2' : '#E8F3FF'}" stroke-opacity=".7" stroke-width="3" stroke-linejoin="round"/><path d="${wp}" fill="#000" fill-opacity="0" style="pointer-events:all"/>`);
        el.firstChild.style.pointerEvents = 'none';
        el.querySelector('path[style]').style.pointerEvents = 'all';
        el.firstChild.style.overflow = 'visible';
      }
      front.append(el);
    });
    // the knife
    const kn = document.createElement('div');
    asPiece(kn, { kind: 'knife' }, 'Knife');
    kn.dataset.test = 'knife';
    Object.assign(kn.style, { left: `${knife.x}px`, top: `${knife.y}px`, width: `${knife.w}px`, height: `${knife.h}px`, pointerEvents: 'auto', zIndex: '25' });
    kn.innerHTML = svg(170, 62, `${shadow(85, 54, 80, 5)}<path d="M8 28 L118 12 Q150 14 160 30 Q150 44 118 44 L8 40 Z" fill="${lin('snow')}" stroke="#9CB8E0" stroke-width="2"/><path d="M16 29 L116 18" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-opacity=".8"/><rect x="126" y="20" width="40" height="22" rx="10" fill="${fill('cherry')}"/>${hi(140, 26, 9, 2.4, -5)}`);
    front.append(kn);
  }

  function rectOfPiece(p, s) {
    const g = geomOf(p, s);
    const it = itemOf(p);
    return { x: g.cx - 28, y: g.cy - 28, w: 56, h: 56, g };
  }

  const dnd = createDnd(host, {
    bump: ctx.bump,
    pick: () => ctx.score.pick(),
    onHold() { host.classList.toggle('knife-held', dnd.held?.kind === 'knife'); },
    onRelease() { host.classList.remove('knife-held'); },
    resolve(piece, p, info) {
      const s = ctx.state();
      if (piece.kind === 'knife') {
        if (info.tap || !info.moved) {
          let bestDot = null; let bestD = 38;
          for (let i = 0; i < geo.items.length; i++) {
            if (!round[i]) continue;
            const it = geo.items[i];
            for (let dd = 0; dd < 8; dd++) {
              const px = it.cx + Math.sin(dd * 45 * DEG) * (it.R + 34);
              const py = it.cy - Math.cos(dd * 45 * DEG) * (it.R + 34);
              const dist = Math.hypot(p.x - px, p.y - py);
              if (dist <= bestD) { bestD = dist; bestDot = { kind: 'cut', item: i, c: dd % 4 }; }
            }
            if (sideways && d.items[i] === 'cake' && Math.hypot(p.x - it.cx, p.y - it.cy) <= it.R + 20) return { kind: 'side' };
          }
          if (bestDot) return bestDot;
          for (const q of s.pcs) if (q.kind === 'roll' && q.plate === -1) { const g = geomOf(q, s); if (Math.hypot(p.x - g.cx, p.y - g.cy) <= itemOf(q).R * 0.9) return { kind: 'halve', id: q.id }; }
          return null;
        }
        // a stroke across an item
        const a = info.from; const b = info.to;
        const segD = (cx, cy) => { const dx = b.x - a.x; const dy = b.y - a.y; const L2 = dx * dx + dy * dy || 1; let t = ((cx - a.x) * dx + (cy - a.y) * dy) / L2; t = Math.max(0, Math.min(1, t)); return Math.hypot(cx - (a.x + t * dx), cy - (a.y + t * dy)); };
        let best = null; let bd = 1e9;
        geo.items.forEach((it, i) => { if (!round[i]) return; const dd = segD(it.cx, it.cy); if (dd < it.R * 0.85 && dd < bd) { bd = dd; best = i; } });
        if (best != null) {
          if (sideways && d.items[best] === 'cake') return { kind: 'side' };
          const ang = Math.atan2(b.x - a.x, -(b.y - a.y)) / DEG; // clockwise from 12 o'clock
          const c = (((Math.round(ang / 45) % 4) + 4) % 4);
          return { kind: 'cut', item: best, c };
        }
        for (const q of s.pcs) if (q.kind === 'roll' && q.plate === -1) { const g = geomOf(q, s); if (segD(g.cx, g.cy) < itemOf(q).R * 0.8) return { kind: 'halve', id: q.id }; }
        return null;
      }
      // a piece: onto a plate or back to the board
      for (let k = 0; k < nPlates; k++) if (within(p, { x: geo.plates[k].cell.x, y: geo.plates[k].cell.y, w: geo.plates[k].cell.w, h: geo.plates[k].cell.h * 0.9 }, 0)) return { kind: 'plate', k };
      if (within(p, board, 0)) return { kind: 'plate', k: -1 };
      return null;
    },
    keyTarget(piece, el) {
      const m = /^plate-(\d+)$/.exec(el.dataset.target || '');
      if (m && piece.kind !== 'knife') return { kind: 'plate', k: +m[1] };
      const dm = /^dot-(\d+)-(\d+)$/.exec(el.dataset.target || '');
      if (dm && piece.kind === 'knife') return { kind: 'cut', item: +dm[1], c: +dm[2] % 4 };
      return null;
    },
    drop(piece, target2) {
      if (piece.kind === 'knife') {
        let r;
        if (target2.kind === 'cut') r = ctx.dispatch({ t: 'cut', item: target2.item, c: target2.c });
        else if (target2.kind === 'side') r = ctx.dispatch({ t: 'side' });
        else r = ctx.dispatch({ t: 'halve', id: target2.id });
        if (r.ok) { ctx.score.cut(); knifeHome(); }
        return r.ok;
      }
      const r = ctx.dispatch({ t: 'give', id: piece.id, plate: target2.k });
      if (r.ok && target2.k >= 0) ctx.score.plate();
      return r.ok;
    },
    tapEmpty(piece) {
      if (piece.kind === 'knife') ctx.tip('share', 'dots');
    },
    dropEmpty(piece) {
      if (piece.kind === 'knife') ctx.tip('share', 'knife');
      return false;
    },
  });
  function knifeHome() { /* the knife returns to its rest on every render */ }

  // the Sideways tool for the layered cake
  let sideBtn = null;
  if (ctx.dock && d.items.includes('cake')) {
    sideBtn = gumdrop({ role: 'berry', shape: 'pill', label: 'Sideways', icon: 'sideways', test: 'sideways', at: { x: 0, y: 4, w: tiny || ctx.side ? 156 : 210, h: ctx.side ? 60 : 72 }, onPress: () => { sideways = !sideways; sideBtn.classList.toggle('on', sideways); sideBtn.setAttribute('aria-pressed', String(sideways)); ctx.bump(); } });
    sideBtn.setAttribute('aria-pressed', 'false');
    ctx.dock.append(sideBtn);
    // three little knives show how many cuts are left
    const kl = document.createElement('div');
    kl.className = 'knives-left';
    kl.dataset.test = 'cuts-left';
    kl.style.cssText = `position:absolute;left:${tiny || ctx.side ? 164 : 230}px;top:${ctx.side ? 10 : 14}px;display:flex;gap:${tiny ? 3 : 8}px;align-items:center`;
    ctx.dock.append(kl);
    var knivesEl = kl;
  }
  function drawKnives(s) {
    if (!knivesEl) return;
    const left = strokesLeft(d, s);
    knivesEl.setAttribute('aria-label', `${left} cuts left`);
    knivesEl.innerHTML = '<span class="kl-lab">Cuts</span>' + Array.from({ length: d.strokes }, (_, i) => `<svg viewBox="0 0 60 30" width="${tiny ? 34 : 52}" height="${tiny ? 17 : 26}" aria-hidden="true"><path d="M3 15 L40 6 Q54 8 58 15 Q54 22 40 24 L3 18 Z" fill="${i < left ? '#E8F3FF' : 'none'}" stroke="#E8F3FF" stroke-width="2.5" stroke-opacity="${i < left ? 1 : 0.4}" /></svg>`).join('');
  }

  const api = {
    render(s, fx) {
      dnd.clear();
      sideways = sideways && !(fx && fx.side);
      sideBtn?.classList.toggle('on', sideways);
      drawBack(s);
      drawPieces(s);
      drawKnives(s);
      const sm = sums(d, s);
      if (s.pcs.some((p) => p.plate === -1) && sm.every((v) => v === sm[0]) && sm[0] > 0) ctx.tip('share', 'left');
      if (fx?.cut != null || fx?.side || fx?.halve) {
        // a few crumbs
        const it = geo.items[fx.cut ?? 0];
        const c = document.createElement('div');
        c.className = 'crumbs';
        c.style.cssText = `left:${it.cx}px;top:${it.cy}px`;
        host.append(c);
        c.animate([{ opacity: 1, transform: 'scale(.4)' }, { opacity: 0, transform: 'scale(1.6)' }], { duration: 500 }).onfinish = () => c.remove();
      }
    },
    refuse(r) { if (r.tip === 'nothing') ctx.tip('share', 'dots'); },
    solvedMoment() {
      geo.plates.forEach((pl, k) => {
        const e = host.querySelector(`[data-test="plate-${k}"]`);
        e?.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-14px)' }, { transform: 'translateY(0)' }], { duration: 700, delay: k * 80 });
      });
      ctx.score.level_all();
    },
    rects(a) {
      const s = ctx.state();
      if (a.t === 'cut') { const it = geo.items[a.item]; return { from: { x: it.cx - it.R, y: it.cy - it.R, w: it.R * 2, h: it.R * 2 }, to: null }; }
      if (a.t === 'side') { const it = geo.items[0]; return { from: { x: it.cx - it.R, y: it.cy - it.R, w: it.R * 2, h: it.R * 2 }, to: null }; }
      if (a.t === 'halve') { const p = s.pcs.find((q) => q.id === a.id); const g = geomOf(p, s); return { from: { x: g.cx - 40, y: g.cy - 40, w: 80, h: 80 }, to: null }; }
      const p = s.pcs.find((q) => q.id === a.id);
      const g = geomOf(p, s);
      const pl = geo.plates[a.plate];
      return { from: { x: g.cx - 40, y: g.cy - 40, w: 80, h: 80 }, to: { x: pl.cx - pl.R, y: pl.cy - pl.R, w: pl.R * 2, h: pl.R * 1.6 } };
    },
    gestures(a, s) {
      const st = s || ctx.state();
      const kn = center(knife);
      const out = [];
      const held = dnd.held?.kind === 'knife';
      if (a.t === 'give') {
        const p = st.pcs.find((q) => q.id === a.id);
        const g = geomOf(p, st);
        const pl = geo.plates[a.plate];
        return [{ kind: 'drag', x: g.cx, y: g.cy, x2: pl.cx, y2: pl.cy, label: 'to plate' }];
      }
      if (a.t === 'side') {
        if (!sideways) out.push({ kind: 'tap', ...ctx.dockPoint('sideways'), label: 'sideways' });
        const it = geo.items[0];
        out.push({ kind: 'drag', x: kn.x, y: kn.y, x2: it.cx, y2: it.cy, label: 'slice sideways' });
        return out;
      }
      if (!held) out.push({ kind: 'tap', x: kn.x, y: kn.y, label: 'hold the knife' });
      if (a.t === 'cut') {
        const it = geo.items[a.item];
        out.push({ kind: 'tap', x: it.cx + Math.sin(a.c * 45 * DEG) * (it.R + 34), y: it.cy - Math.cos(a.c * 45 * DEG) * (it.R + 34), label: 'cut at the dot' });
      } else if (a.t === 'halve') {
        const p = st.pcs.find((q) => q.id === a.id);
        const g = geomOf(p, st);
        out.push({ kind: 'tap', x: g.cx, y: g.cy, label: 'halve the roll' });
      }
      return out;
    },
    destroy() { dnd.destroy(); },
  };
  api.render(ctx.state(), null);
  return api;
}
