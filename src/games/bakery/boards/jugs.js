// Scoops, bowl and barrel (1.1 to 1.4) and the three sacks (5.1).
import { installDefs, fill, lin, horiz, shadow, hi, softHi, svg, text, label } from '../art/svgkit.js';
import { PAL } from '../art/palette.js';
import { createDnd, within, center, asPiece } from './dnd.js';
import { gumdrop } from '../ui.js';
import { needsLevel, pourAmount } from '../rules/jugs.js';
import { P, TIPS } from '../data/story.js';

const CAP_RAMP = { 1: 'pink', 2: 'mint', 3: 'cherry', 5: 'cocoa', 8: 'cocoa' };
const FLOUR = ['#FFFFFF', '#F3F8FF', '#C8D8EE'];

function flourDots(x, y, w, h, n, seed, sugar) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  let out = '';
  for (let i = 0; i < n; i++) out += `<circle cx="${(x + rnd() * w).toFixed(1)}" cy="${(y + rnd() * h).toFixed(1)}" r="${(0.8 + rnd() * 1.1).toFixed(1)}" fill="${sugar && rnd() < 0.3 ? '#FFD0E2' : '#9CB8E0'}" fill-opacity="${sugar ? 0.6 : 0.35}"/>`;
  return out;
}

export function scoopSvg(cap, x, heaped, sugar = false) {
  const d = 56 + 18 * cap;
  const ramp = CAP_RAMP[cap] || 'cocoa';
  const rimY = 26;
  const bodyH = d * 0.5;
  const W = d + 52;
  const Hh = rimY + bodyH + 34;
  const frac = cap ? x / cap : 0;
  const rx = d / 2;
  const ry = d * 0.15;
  const flourFill = sugar ? '#FFFFFF' : FLOUR[1];
  let s = shadow(d / 2, rimY + bodyH + 4, d * 0.56, 8);
  // handle
  s += `<path d="M${d - 4} ${rimY + 6} C${d + 38} ${rimY - 8} ${d + 42} ${rimY + bodyH * 0.85} ${d - 10} ${rimY + bodyH * 0.7}" fill="none" stroke="${PAL[ramp][2]}" stroke-width="11" stroke-linecap="round"/>`;
  s += `<path d="M${d - 4} ${rimY + 6} C${d + 38} ${rimY - 8} ${d + 42} ${rimY + bodyH * 0.85} ${d - 10} ${rimY + bodyH * 0.7}" fill="none" stroke="${PAL[ramp][0]}" stroke-width="5" stroke-linecap="round" stroke-opacity=".8"/>`;
  s += `<circle cx="${d + 25}" cy="${rimY + bodyH * 0.38}" r="14" fill="${fill('gold')}"/>${text(d + 25, rimY + bodyH * 0.38 + 7, cap, 19, '#fff', PAL.gold[3])}`;
  // body
  s += `<path d="M0 ${rimY} Q0 ${rimY + bodyH * 1.12} ${rx} ${rimY + bodyH * 1.12} Q${d} ${rimY + bodyH * 1.12} ${d} ${rimY} Z" fill="${fill(ramp)}"/>`;
  s += `<path d="M${d * 0.1} ${rimY + bodyH * 0.45} Q${d * 0.12} ${rimY + bodyH * 0.85} ${rx * 0.7} ${rimY + bodyH * 1.0}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/>`;
  // one rim notch per cup
  for (let i = 0; i < cap; i++) {
    const nx = d * ((i + 0.5) / cap);
    s += `<rect x="${nx - 2}" y="${rimY + 10}" width="4" height="${12}" rx="2" fill="${PAL[ramp][3]}" fill-opacity=".55"/>`;
  }
  // opening and the flour inside
  s += `<ellipse cx="${rx}" cy="${rimY}" rx="${rx}" ry="${ry}" fill="${PAL[ramp][2]}"/>`;
  s += `<ellipse cx="${rx}" cy="${rimY + 1}" rx="${rx - 5}" ry="${ry - 3}" fill="#22100A" fill-opacity=".55"/>`;
  if (frac > 0) {
    const lvl = frac >= 1 ? 0 : (1 - frac) * ry * 1.4;
    const frx = (rx - 7) * (frac >= 1 ? 1 : 0.8 + 0.2 * frac);
    s += `<ellipse cx="${rx}" cy="${rimY + lvl}" rx="${frx}" ry="${(ry - 4) * (frac >= 1 ? 1 : 0.9)}" fill="${flourFill}"/>`;
    s += flourDots(rx - frx * 0.8, rimY + lvl - 4, frx * 1.6, 8, 10, cap * 7 + 3, sugar);
    if (heaped) {
      s += `<path d="M${rx - frx} ${rimY} Q${rx - frx * 0.5} ${rimY - d * 0.3} ${rx} ${rimY - d * 0.32} Q${rx + frx * 0.5} ${rimY - d * 0.3} ${rx + frx} ${rimY} Z" fill="${flourFill}"/>`;
      s += `<path d="M${rx - frx * 0.55} ${rimY - d * 0.1} Q${rx - frx * 0.2} ${rimY - d * 0.28} ${rx + frx * 0.1} ${rimY - d * 0.28}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-opacity=".9"/>`;
      s += flourDots(rx - frx * 0.7, rimY - d * 0.25, frx * 1.4, d * 0.22, 8, cap * 3 + 1, sugar);
    }
  }
  s += `<ellipse cx="${rx}" cy="${rimY}" rx="${rx}" ry="${ry}" fill="none" stroke="${PAL[ramp][0]}" stroke-width="4" stroke-opacity=".85"/>`;
  s += hi(d * 0.2, rimY + bodyH * 0.3, 8, 4);
  // cup dots under the scoop: how many cups it holds right now
  const dotsW = cap * 16;
  for (let i = 0; i < cap; i++) s += `<circle cx="${rx - dotsW / 2 + 8 + i * 16}" cy="${rimY + bodyH * 1.12 + 18}" r="5.4" fill="${i < x ? '#F3F8FF' : 'none'}" stroke="#E8F3FF" stroke-width="2" stroke-opacity=".8"/>`;
  return { html: svg(W, Hh, s), w: W, h: Hh, d, rimY, bodyH };
}

function barrelSvg(w, h, sugar, level) {
  const rx = w / 2;
  const ry = h * 0.1;
  const top = ry + 12;
  let s = shadow(rx, h - 6, w * 0.6, 12);
  // the lid leaning on the back
  s += `<g transform="rotate(12 ${w * 0.9} ${h * 0.4})"><ellipse cx="${w * 0.92}" cy="${h * 0.42}" rx="${w * 0.16}" ry="${h * 0.46}" fill="${lin('cocoa')}"/><ellipse cx="${w * 0.9}" cy="${h * 0.4}" rx="${w * 0.1}" ry="${h * 0.38}" fill="${fill('cocoa')}"/></g>`;
  s += `<path d="M0 ${top} Q${-w * 0.04} ${h * 0.55} 0 ${h - 12} Q${rx} ${h + 8} ${w} ${h - 12} Q${w * 1.04} ${h * 0.55} ${w} ${top} Z" fill="${horiz('cocoa')}"/>`;
  for (let i = 1; i < 7; i++) s += `<path d="M${(w * i) / 7} ${top + 6} Q${(w * i) / 7 + (i - 3.5) * 2} ${h * 0.55} ${(w * i) / 7} ${h - 8}" fill="none" stroke="#22100A" stroke-opacity=".35" stroke-width="2"/>`;
  [0.24, 0.8].forEach((f) => {
    const y = top + (h - top) * f;
    s += `<path d="M${-w * 0.015} ${y} Q${rx} ${y + 16} ${w * 1.015} ${y} L${w * 1.015} ${y + 18} Q${rx} ${y + 34} ${-w * 0.015} ${y + 18} Z" fill="${lin('pink')}"/>`;
    s += `<path d="M${w * 0.06} ${y + 3} Q${rx} ${y + 17} ${w * 0.5} ${y + 17}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>`;
  });
  // rim and flour
  s += `<ellipse cx="${rx}" cy="${top}" rx="${rx + 4}" ry="${ry + 3}" fill="${fill('cocoa')}"/>`;
  s += `<ellipse cx="${rx}" cy="${top + 1}" rx="${rx - 9}" ry="${ry - 3}" fill="${sugar ? '#FFFFFF' : FLOUR[1]}"/>`;
  s += `<path d="M${rx - rx * 0.7} ${top} Q${rx} ${top - ry * 1.6} ${rx + rx * 0.7} ${top} Q${rx} ${top + ry * 0.4} ${rx - rx * 0.7} ${top}" fill="${sugar ? '#FFFFFF' : FLOUR[0]}"/>`;
  s += flourDots(rx - rx * 0.7, top - ry * 0.7, rx * 1.4, ry * 1.3, 24, 77, sugar);
  // the leveller bar across the top
  s += `<rect x="${rx - rx * 0.95}" y="${top - ry - 8}" width="${rx * 1.9}" height="10" rx="5" fill="${lin('mint')}"/>${hi(rx - rx * 0.5, top - ry - 5, 14, 2.4, 0)}`;
  s += `<path d="M${w * 0.1} ${top + (h - top) * 0.45} Q${w * 0.12} ${h * 0.7} ${w * 0.1} ${h * 0.82}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="6" stroke-linecap="round"/>`;
  return svg(w, h + 20, s);
}

function bowlSvg(w, h, b, target, sugar) {
  const rx = w / 2;
  const ry = h * 0.2;
  const rimY = ry + 14;
  const depth = h * 0.5;
  let s = shadow(rx, h + 4, w * 0.6, 12);
  s += `<path d="M2 ${rimY} Q${w * 0.06} ${h * 0.95} ${rx} ${h * 0.97} Q${w * 0.94} ${h * 0.95} ${w - 2} ${rimY} Z" fill="${fill('mint')}"/>`;
  s += `<ellipse cx="${rx}" cy="${h * 0.98}" rx="${w * 0.2}" ry="9" fill="${PAL.mint[2]}"/>`;
  s += `<path d="M${w * 0.1} ${rimY + h * 0.18} Q${w * 0.16} ${h * 0.78} ${rx * 0.6} ${h * 0.88}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="8" stroke-linecap="round"/>`;
  // interior
  s += `<ellipse cx="${rx}" cy="${rimY}" rx="${rx - 2}" ry="${ry}" fill="${PAL.mint[2]}"/>`;
  s += `<ellipse cx="${rx}" cy="${rimY + 3}" rx="${rx - 14}" ry="${ry - 8}" fill="${PAL.mint[3]}" fill-opacity=".72"/>`;
  const f = target ? Math.min(1.35, (0.7 * b) / target) : 0;
  const ySurf = (ff) => rimY + depth * 0.5 * (1 - Math.min(ff, 1));
  if (b > 0) {
    const ff = Math.min(f, 1);
    const sy = ySurf(f);
    const srx = (rx - 14) * (0.62 + 0.38 * ff);
    s += `<ellipse cx="${rx}" cy="${sy + 3}" rx="${srx}" ry="${(ry - 8) * (0.6 + 0.4 * ff)}" fill="${sugar ? '#FFFFFF' : FLOUR[1]}"/>`;
    if (f > 0.5) s += `<path d="M${rx - srx} ${sy + 3} Q${rx} ${sy - 4 - (f - 0.5) * h * 0.4} ${rx + srx} ${sy + 3}" fill="${sugar ? '#FFFFFF' : FLOUR[0]}"/>`;
    s += flourDots(rx - srx * 0.7, sy - 2, srx * 1.4, 8, 14, 31, sugar);
  }
  // the gold recipe ring at 70 percent
  const ringY = rimY + depth * 0.5 * 0.3 + 3;
  s += `<ellipse cx="${rx}" cy="${ringY}" rx="${(rx - 14) * 0.86}" ry="${(ry - 8) * 0.82}" fill="none" stroke="${PAL.gold[1]}" stroke-width="3.5" stroke-dasharray="${b > target ? '0' : '9 6'}" stroke-opacity=".95"/>`;
  s += `<ellipse cx="${rx}" cy="${rimY}" rx="${rx}" ry="${ry}" fill="none" stroke="${PAL.mint[0]}" stroke-width="4"/>`;
  // a piped bead along the front of the rim
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI * (i / 20);
    const bx = rx + Math.cos(a) * rx;
    const by = rimY + Math.sin(a) * ry;
    s += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="5.6" fill="${fill('cream')}"/>`;
  }
  // the tab: target numeral
  s += `<rect x="${rx - 42}" y="${rimY + ry + 10}" width="84" height="40" rx="14" fill="${lin('snow')}"/>`;
  s += text(rx + 10, rimY + ry + 40, target, 30, '#3E2014', '#FFFFFF');
  s += `<g transform="translate(${rx - 33} ${rimY + ry + 14})"><path d="M2 20 L12 8 L22 20 Z" fill="${PAL.cocoa[1]}"/><ellipse cx="12" cy="21" rx="11" ry="4" fill="${PAL.cocoa[2]}"/></g>`;
  if (b > target) {
    s += `<g transform="translate(${w * 0.82} ${-4})"><circle cx="0" cy="22" r="20" fill="${fill('cherry')}"/><path d="M0 34 V10 M-9 19 L0 9 L9 19" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  }
  return svg(w, h + 20, s);
}

function sackSvg(cap, x, goal, w) {
  const k = cap === 8 ? 'cocoa' : cap === 5 ? 'mint' : 'cherry';
  const h = w * 1.42;
  const mark = (c) => h * 0.2 + (h * 0.66) * (1 - c / cap);
  let s = shadow(w / 2, h + 4, w * 0.62, 10);
  s += `<path d="M${w * 0.14} ${h * 0.12} Q${-w * 0.06} ${h * 0.5} ${w * 0.04} ${h} Q${w / 2} ${h * 1.04} ${w * 0.96} ${h} Q${w * 1.06} ${h * 0.5} ${w * 0.86} ${h * 0.12} Z" fill="${fill(k)}"/>`;
  s += `<path d="M${w * 0.14} ${h * 0.12} Q${w / 2} ${h * 0.02} ${w * 0.86} ${h * 0.12} L${w * 0.8} ${h * 0.2} Q${w / 2} ${h * 0.14} ${w * 0.2} ${h * 0.2} Z" fill="${PAL[k][0]}" fill-opacity=".55"/>`;
  s += `<rect x="${w * 0.2}" y="${h * 0.06}" width="${w * 0.6}" height="10" rx="5" fill="${lin('gold')}"/>`;
  // a glass cutaway window with the level and a mark for every cup
  const wx = w * 0.26;
  const ww = w * 0.48;
  const wy = h * 0.2;
  const wh = h * 0.66;
  s += `<rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" rx="12" fill="#14244F" fill-opacity=".8" stroke="#E8F3FF" stroke-width="3"/>`;
  if (x > 0) s += `<rect x="${wx + 3}" y="${mark(x)}" width="${ww - 6}" height="${wy + wh - mark(x) - 3}" rx="8" fill="${FLOUR[1]}"/><rect x="${wx + 3}" y="${mark(x)}" width="${ww - 6}" height="6" rx="3" fill="#fff"/>`;
  for (let c = 1; c < cap; c++) s += `<line x1="${wx}" x2="${wx + ww * 0.28}" y1="${mark(c)}" y2="${mark(c)}" stroke="#E8F3FF" stroke-width="2" stroke-opacity=".8"/>`;
  if (goal != null) s += `<rect x="${wx - 6}" y="${mark(goal) - 7}" width="${ww + 12}" height="14" rx="7" fill="none" stroke="${PAL.gold[1]}" stroke-width="4"/>`;
  s += hi(wx + 8, wy + 12, 5, 12, 0);
  s += text(w / 2, h * 0.98 - 2, x, 30, '#fff', PAL[k][3]);
  s += `<text x="${w / 2}" y="${h + 30}" text-anchor="middle" font-family="Andika" font-weight="700" font-size="17" fill="#E8F3FF">holds ${cap}</text>`;
  return { html: svg(w, h + 40, s), w, h: h + 40 };
}

/** Things on the baker's counter: a recipe card, a rolling pin and a dusting of flour. Decoration only. */
function propsLayer(W, H, land) {
  const el = document.createElement('div');
  el.className = 'layer';
  el.style.pointerEvents = 'none';
  const cx = land ? W * 0.5 : Math.max(250, W * 0.74);
  const top = H * (land ? 0.02 : 0.03);
  let s = '';
  // a recipe card propped against the wall, with pencil lines and a scoop drawn on it
  s += `<g transform="translate(${cx - 190} ${top + 2}) rotate(-3) scale(.82)"><rect x="4" y="6" width="150" height="98" rx="8" fill="#000" fill-opacity=".25"/><rect width="150" height="98" rx="8" fill="#F4F9FF" stroke="${PAL.pink[1]}" stroke-width="5"/><rect x="0" y="0" width="150" height="22" rx="8" fill="${PAL.pink[1]}"/><text x="75" y="17" text-anchor="middle" font-family="Lobster Two, Andika" font-weight="700" font-size="17" fill="#fff">Snow Loaf</text><path d="M16 42 H100 M16 58 H120 M16 74 H88" stroke="#9CB8E0" stroke-width="3" stroke-linecap="round"/><path d="M112 40 h22 q0 18 -11 18 q-11 0 -11 -18 z" fill="${PAL.mint[1]}"/><text x="123" y="52" text-anchor="middle" font-family="Andika" font-weight="700" font-size="11" fill="#fff">3</text></g>`;
  // a rolling pin
  s += `<g transform="translate(${cx - 10} ${top + 52}) rotate(3) scale(.9)"><rect x="-2" y="10" width="190" height="8" rx="4" fill="#000" fill-opacity=".25"/><rect x="22" y="-4" width="146" height="26" rx="13" fill="${lin('bread')}"/><rect x="0" y="4" width="26" height="10" rx="5" fill="${lin('cocoa')}"/><rect x="164" y="4" width="26" height="10" rx="5" fill="${lin('cocoa')}"/><rect x="32" y="1" width="120" height="7" rx="3.5" fill="#fff" fill-opacity=".4"/></g>`;
  for (let i = 0; i < 40; i++) s += `<circle cx="${(cx - 190 + ((i * 97) % 380)).toFixed(0)}" cy="${(top + 14 + ((i * 53) % 80)).toFixed(0)}" r="${1 + (i % 3) * 0.6}" fill="#fff" fill-opacity=".35"/>`;
  el.innerHTML = svg(W, H, s);
  return el;
}

export function mount(host, ctx) {
  installDefs();
  const { data: d, id } = ctx;
  const closed = d.barrel === false;
  const sugar = d.stuff === 'sugar';
  const land = ctx.area.w >= ctx.area.h * 1.2;
  const W = ctx.area.w;
  const H = ctx.area.h;
  host.innerHTML = '';
  const back = document.createElement('div');
  back.className = 'layer';
  const front = document.createElement('div');
  front.className = 'layer';
  front.style.pointerEvents = 'none';
  const fxl = document.createElement('div');
  fxl.className = 'layer';
  fxl.style.zIndex = '35';
  host.append(back, front, fxl);
  const geo = {};
  // ---- geometry (host-local) ----
  const n = d.caps.length;
  if (closed) {
    // three sacks side by side, narrowing; they scale down until the three and their gaps fit the board
    const sw = Math.min(150, (W - 24 - 2 * 18) / 2.28);
    const widths = [sw, sw * 0.74, sw * 0.54];
    const sum = widths.reduce((a, b) => a + b, 0);
    const gapS = Math.max(18, Math.min(56, (W - 24 - sum) / 2));
    let x = (W - sum - 2 * gapS) / 2;
    geo.sacks = widths.map((w, i) => { const r = { x, y: Math.max(8, H - w * 1.42 - 52), w, h: w * 1.42 + 40 }; x += w + gapS; return r; });
  } else {
    if (land && ctx.side) {
      // a phone on its side: a slimmer barrel and bowl, and the scoops get the wider rack
      geo.barrel = { x: W * 0.02, y: H * 0.04, w: Math.min(W * 0.2, H * 0.85 * 0.78), h: H * 0.92 };
      geo.bowl = { x: W * 0.25, y: H * 0.3, w: Math.min(W * 0.3, 330), h: H * 0.62 };
      geo.rack = { x: W * 0.58, y: H * 0.08, w: W * 0.41, h: H * 0.86 };
    } else if (land) {
      geo.barrel = { x: W * 0.075, y: H * 0.1, w: Math.min(W * 0.21, H * 0.85 * 0.78), h: H * 0.86 };
      geo.bowl = { x: W * 0.35, y: H * 0.3, w: Math.min(W * 0.29, 330), h: H * 0.6 };
      geo.rack = { x: W * 0.74, y: H * 0.1, w: W * 0.24, h: H * 0.82 };
    } else {
      geo.barrel = { x: W * 0.03, y: 4, w: W * 0.4, h: H * 0.5 };
      geo.rack = { x: W * 0.46, y: 4, w: W * 0.52, h: H * 0.48 };
      geo.bowl = { x: W * 0.2, y: H * 0.56, w: W * 0.6, h: H * 0.42 };
    }
    // scoops in the rack, left to right, scaled to fit
    const arts = d.caps.map((c) => scoopSvg(c, 0, false, sugar));
    const gap = 14;
    const sum = arts.reduce((a, b) => a + b.w, 0) + gap * (n - 1);
    const k = Math.min(closed ? 1 : 1.45, geo.rack.w / sum, geo.rack.h / Math.max(...arts.map((a) => a.h)) * 1.0);
    let x = geo.rack.x + (geo.rack.w - sum * k) / 2;
    geo.scoops = arts.map((a) => { const r = { x, y: geo.rack.y + geo.rack.h - a.h * k - 6 - (land ? 0 : 0), w: a.w * k, h: a.h * k, k }; x += (a.w + gap) * k; return r; });
  }

  const els = { scoops: [], sacks: [] };
  const hostEl = host;

  function renderStatic(s) {
    back.innerHTML = '';
    if (!closed) {
      const bar = document.createElement('div');
      bar.className = 'tgt';
      bar.dataset.target = 'barrel';
      bar.dataset.test = 'barrel';
      bar.tabIndex = 0;
      bar.setAttribute('role', 'button');
      bar.setAttribute('aria-label', 'Flour barrel');
      Object.assign(bar.style, { left: `${geo.barrel.x}px`, top: `${geo.barrel.y}px`, width: `${geo.barrel.w}px`, height: `${geo.barrel.h}px`, pointerEvents: 'auto' });
      bar.innerHTML = barrelSvg(geo.barrel.w, geo.barrel.h - 20, sugar);
      const bowl = document.createElement('div');
      bowl.className = 'tgt';
      bowl.dataset.target = 'bowl';
      bowl.dataset.test = 'bowl';
      bowl.tabIndex = 0;
      bowl.setAttribute('role', 'button');
      bowl.setAttribute('aria-label', `Mixing bowl, ${s.b} of ${d.target} cups`);
      Object.assign(bowl.style, { left: `${geo.bowl.x}px`, top: `${geo.bowl.y}px`, width: `${geo.bowl.w}px`, height: `${geo.bowl.h}px`, pointerEvents: 'auto' });
      bowl.innerHTML = bowlSvg(geo.bowl.w, geo.bowl.h - 20, s.b, d.target, sugar);
      back.append(propsLayer(W, H, land), bar, bowl);
    }
  }

  function renderPieces(s) {
    front.innerHTML = '';
    els.scoops = [];
    els.sacks = [];
    if (closed) {
      d.caps.forEach((cap, i) => {
        const r = geo.sacks[i];
        const art = sackSvg(cap, s.x[i], d.goal[i], r.w);
        const el = document.createElement('div');
        asPiece(el, { kind: 'sack', i }, `Sack, holds ${cap} cups, has ${s.x[i]}`);
        el.dataset.test = `sack${i}`;
        Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, pointerEvents: 'auto' });
        el.innerHTML = art.html;
        front.append(el);
        els.sacks[i] = el;
      });
      return;
    }
    d.caps.forEach((cap, i) => {
      const r = geo.scoops[i];
      const heaped = s.lv ? s.lv[i] === false : false;
      const art = scoopSvg(cap, s.x[i], heaped, sugar);
      const el = document.createElement('div');
      asPiece(el, { kind: 'scoop', i }, `Scoop, holds ${cap} ${cap === 1 ? 'cup' : 'cups'}, has ${s.x[i]}${heaped ? ', heaped' : s.x[i] === cap ? ', level' : ''}`);
      el.dataset.test = `scoop${i}`;
      Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, pointerEvents: 'auto' });
      const inner = document.createElement('div');
      inner.style.cssText = `width:${art.w}px;height:${art.h}px;transform:scale(${r.k});transform-origin:center`;
      inner.innerHTML = art.html;
      el.append(inner);
      if (heaped) {
        // a heaped scoop shows where to swipe: across its rim
        const sw = document.createElement('div');
        sw.className = 'swipe-hint';
        sw.innerHTML = '<svg viewBox="0 0 120 44" width="120" height="44" aria-hidden="true"><path d="M8 22 H96" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M82 8 L104 22 L82 36" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
        Object.assign(sw.style, { left: `${r.w / 2 - 60}px`, top: `${r.h * 0.12}px` });
        el.append(sw);
      }
      front.append(el);
      els.scoops[i] = el;
    });
  }

  // ---- rects for targets and gestures ----
  const rectOf = (r) => ({ x: r.x, y: r.y, w: r.w, h: r.h });
  const barrelTop = () => ({ x: geo.barrel.x + geo.barrel.w * 0.2, y: geo.barrel.y + geo.barrel.h * 0.0, w: geo.barrel.w * 0.6, h: geo.barrel.h * 0.3 });
  const scoopRect = (i) => (closed ? geo.sacks[i] : geo.scoops[i]);

  // ---- tools ----
  let tipBtn = null;
  if (!closed) {
    const bx = geo.bowl.x + geo.bowl.w + 4;
    tipBtn = gumdrop({ role: 'berry', shape: 'round', label: 'Tip out', icon: 'tipout', test: 'tipout', at: { x: Math.min(bx, W - 76), y: geo.bowl.y + geo.bowl.h * 0.4, w: ctx.side ? 64 : 72, h: ctx.side ? 64 : 72 }, onPress: () => ctx.dispatch({ t: 'tip' }) });
    tipBtn.style.display = 'none';
    tipBtn.classList.add('tool');
    host.append(tipBtn);
  }

  const dnd = createDnd(host, {
    pick: () => ctx.score.pick(),
    resolve(piece, pt) {
      const me = piece.i;
      if (!closed) {
        if (within(pt, geo.bowl, 14)) return { kind: 'bowl' };
        if (within(pt, geo.barrel, 14)) return { kind: 'barrel' };
      }
      for (let j = 0; j < n; j++) if (j !== me && within(pt, scoopRect(j), 20)) return { kind: 'scoop', j };
      return null;
    },
    keyTarget(piece, el) {
      if (el.dataset.target === 'bowl') return { kind: 'bowl' };
      if (el.dataset.target === 'barrel') return { kind: 'barrel' };
      return null;
    },
    drop(piece, target) {
      const s = ctx.state();
      const i = piece.i;
      if (target.kind === 'barrel') {
        if (s.x[i] === 0) return ctx.dispatch({ t: 'fill', i }).ok;
        if (s.x[i] < d.caps[i]) return ctx.dispatch({ t: 'empty', i }).ok;
        if (s.lv && s.lv[i] === false) ctx.sayTip('1.1.tip', P['1.1'].tip); else ctx.tip('jugs', 'full');
        return false;
      }
      if (target.kind === 'bowl') {
        const r = ctx.dispatch({ t: 'bowl', i });
        if (!r.ok && r.tip === 'level') ctx.sayTip('1.1.tip', P['1.1'].tip);
        return r.ok;
      }
      if (target.kind === 'scoop') {
        const r = ctx.dispatch({ t: 'pour', i, j: target.j });
        if (!r.ok && r.tip === 'level') ctx.sayTip('1.1.tip', P['1.1'].tip);
        return r.ok;
      }
      return false;
    },
    dropEmpty(piece, info) {
      // a horizontal stroke across a heaped scoop levels it
      const s = ctx.state();
      if (s.lv && s.lv[piece.i] === false && Math.abs(info.dx) >= 36 && Math.abs(info.dy) < Math.abs(info.dx) * 0.7) {
        const r = scoopRect(piece.i);
        if (within(info.to, r, 70)) return ctx.dispatch({ t: 'level', i: piece.i }).ok;
      }
      return false;
    },
  });

  // ---- cosmetic motion: a ghost of the scoop flies to the target and tips ----
  function ghost(i, to, tilt = true, amount = 0) {
    const r = scoopRect(i);
    const el = els.scoops[i] || els.sacks[i];
    if (!el || !el.animate) return;
    const g = el.cloneNode(true);
    g.classList.remove('held', 'lifted');
    g.style.pointerEvents = 'none';
    g.style.zIndex = '34';
    fxl.append(g);
    const dx = to.x - (r.x + r.w / 2);
    const dy = to.y - (r.y + r.h / 2);
    const anim = g.animate([
      { transform: 'translate3d(0,0,0)' },
      { transform: `translate3d(${dx}px,${dy}px,0)`, offset: 0.4 },
      { transform: `translate3d(${dx}px,${dy}px,0) rotate(${tilt ? -62 : 0}deg)`, offset: 0.7 },
      { transform: `translate3d(${dx}px,${dy}px,0) rotate(${tilt ? -62 : 0}deg)`, offset: 0.88, opacity: 1 },
      { transform: `translate3d(0,0,0)`, opacity: 0 },
    ], { duration: 900, easing: 'ease-in-out' });
    anim.onfinish = () => g.remove();
    if (tilt && amount) setTimeout(() => stream(to.x, to.y), 380);
  }
  function stream(x, y) {
    const st = document.createElement('div');
    st.style.cssText = `position:absolute;left:${x - 6}px;top:${y - 4}px;width:12px;height:70px;border-radius:6px;background:linear-gradient(#fff,rgba(243,248,255,.4));opacity:.85`;
    fxl.append(st);
    st.animate([{ transform: 'scaleY(0)', transformOrigin: 'top', opacity: 0.9 }, { transform: 'scaleY(1)', transformOrigin: 'top', opacity: 0.9, offset: 0.5 }, { transform: 'scaleY(1)', opacity: 0 }], { duration: 480 }).onfinish = () => st.remove();
    ctx.score.pour();
  }

  const board = {
    render(s, fx, action) {
      dnd.clear();
      renderStatic(s);
      renderPieces(s);
      if (tipBtn) tipBtn.style.display = s.b > 0 ? '' : 'none';
      if (!fx) return;
      if (fx.bowl != null) { ghost(fx.bowl, center(rectOf(geo.bowl)), true, fx.amount); }
      else if (fx.pour) { const r = scoopRect(fx.pour[1]); ghost(fx.pour[0], { x: r.x + r.w / 2, y: r.y }, true, fx.amount); }
      else if (fx.heap != null) { ghost(fx.heap, { x: geo.barrel.x + geo.barrel.w / 2, y: geo.barrel.y + geo.barrel.h * 0.15 }, false); ctx.score.dip(); }
      else if (fx.empty != null) { ghost(fx.empty, { x: geo.barrel.x + geo.barrel.w / 2, y: geo.barrel.y + geo.barrel.h * 0.15 }, true, 1); }
      else if (fx.level != null) ctx.score.level();
      else if (fx.tip) { ctx.score.tipout(); }
    },
    refuse(result, action) {
      if (action.t === 'pour' || action.t === 'bowl') return;
    },
    solvedMoment() {
      host.classList.add('solved');
    },
    /** Rectangles (host-local) of the things an action involves. */
    rects(a) {
      if (a.t === 'fill') return { from: scoopRect(a.i), to: barrelTop() };
      if (a.t === 'empty') return { from: scoopRect(a.i), to: barrelTop() };
      if (a.t === 'bowl') return { from: scoopRect(a.i), to: geo.bowl };
      if (a.t === 'pour') return { from: scoopRect(a.i), to: scoopRect(a.j) };
      if (a.t === 'level') return { from: scoopRect(a.i), to: null };
      if (a.t === 'tip') return { from: geo.bowl, to: geo.barrel };
      return { from: geo.bowl, to: null };
    },
    /** Pointer steps (host-local) that perform an action. */
    gestures(a) {
      const c = (r) => center(r);
      if (a.t === 'tip') return [{ kind: 'tap', ...ctx.dockPoint('tipout'), label: 'Tip out' }];
      if (a.t === 'level') { const p = c(scoopRect(a.i)); return [{ kind: 'drag', x: p.x - 28, y: p.y, x2: p.x + 36, y2: p.y + 2, label: 'level the scoop' }]; }
      const from = c(scoopRect(a.i));
      let to;
      if (a.t === 'fill' || a.t === 'empty') to = c(barrelTop());
      else if (a.t === 'bowl') to = c(geo.bowl);
      else to = c(scoopRect(a.j));
      return [{ kind: 'drag', x: from.x, y: from.y, x2: to.x, y2: to.y, label: a.t }];
    },
    destroy() { dnd.destroy(); },
  };
  board.render(ctx.state(), null);
  return board;
}
