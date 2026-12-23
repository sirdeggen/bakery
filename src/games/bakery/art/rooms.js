// Rooms and streets for the chapters: kitchen, oven room, shop front, lane stall, supper in the snow,
// plus the window, the book and the studio. Each returns anchors for people and hints for the overlay.
import { PAL, KITS, rgba, mix, lighten, darken } from './palette.js';
import { candy, spec, glow, contact, rectPath, polyPath, ellipsePath, bead } from './candy.js';
import { rng } from './rng.js';
import { vgrad, skyFill, stars, moon, hills, snowGround, laneHouse, pine, lampPost, grain, dripCap, windowSpill, litWindow, ridge, fillRidge, footprints } from './draw.js';
import { laneWithHouses } from './scenes.js';
import { sideColumn, SIDE_MAX_H } from '../layout.js';

/** A glossy cocoa counter from `top` down to the lip. */
export function counter(g, W, H, top, o = {}) {
  const lip = o.lip ?? H - 92;
  o.afterSurface = true;
  const surf = new Path2D();
  surf.rect(0, top, W, lip - top);
  g.fillStyle = vgrad(g, top, lip, [[0, '#7A4529'], [0.35, '#6B3C25'], [1, '#3E2014']]);
  g.fill(surf);
  const rnd = rng(o.seed ?? 5);
  g.save();
  g.clip(surf);
  // grain lines running across
  for (let i = 0; i < 70; i++) {
    const y = top + rnd() * (lip - top);
    g.strokeStyle = rgba(rnd() < 0.5 ? '#22100A' : '#A86A45', rnd.range(0.05, 0.16));
    g.lineWidth = rnd.range(0.6, 1.6);
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= W; x += 60) g.lineTo(x, y + Math.sin(x / 140 + i) * 2.2);
    g.stroke();
  }
  // the lamp pool
  const lx = o.lampX ?? W * 0.5;
  const gr = g.createRadialGradient(lx, top + (lip - top) * 0.35, 0, lx, top + (lip - top) * 0.35, W * 0.55);
  gr.addColorStop(0, rgba(o.lamp || '#FFB35C', 0.42));
  gr.addColorStop(0.6, rgba(o.lamp || '#FFB35C', 0.12));
  gr.addColorStop(1, rgba(o.lamp || '#FFB35C', 0));
  g.save();
  g.translate(lx, top + (lip - top) * 0.4);
  g.scale(1, 0.62);
  g.translate(-lx, -(top + (lip - top) * 0.4));
  g.fillStyle = gr;
  g.fillRect(0, top - 400, W, 1200);
  g.restore();
  // a sheen
  const sh = g.createLinearGradient(0, top, W, lip);
  sh.addColorStop(0.2, 'rgba(255,255,255,0)');
  sh.addColorStop(0.35, 'rgba(255,230,200,.10)');
  sh.addColorStop(0.5, 'rgba(255,255,255,0)');
  g.fillStyle = sh;
  g.fillRect(0, top, W, lip - top);
  g.restore();
  if (o.props !== false) counterProps(g, W, top, o.seed ?? 3, o.skip || []);
  // the far edge: a thin bright bevel
  g.fillStyle = 'rgba(255,214,160,.55)';
  g.fillRect(0, top, W, 2);
  g.fillStyle = 'rgba(20,10,6,.55)';
  g.fillRect(0, top + 2, W, 5);
  // the front of the counter: a cream marble lip over a berry-cocoa cabinet with raised panels and gold studs
  const fh = H - lip + 4;
  const front = rectPath(0, lip, W, fh, 0);
  g.fillStyle = vgrad(g, lip, H, [[0, '#6A2D45'], [0.3, '#4B1E34'], [1, '#2A0F20']]);
  g.fill(front);
  // marble lip with a soft shadow it throws up the cabinet
  const drop = g.createLinearGradient(0, lip + 12, 0, lip + 34);
  drop.addColorStop(0, 'rgba(10,4,12,.55)');
  drop.addColorStop(1, 'rgba(10,4,12,0)');
  g.fillStyle = drop;
  g.fillRect(0, lip + 12, W, 22);
  g.fillStyle = vgrad(g, lip - 1, lip + 13, [[0, '#FFF6EA'], [0.55, '#F2DCCB'], [1, '#C9A58F']]);
  g.fillRect(0, lip - 1, W, 14);
  g.fillStyle = 'rgba(255,255,255,.7)';
  g.fillRect(0, lip - 1, W, 2);
  const mr = rng(41);
  g.strokeStyle = 'rgba(160,110,90,.3)';
  g.lineWidth = 1;
  for (let i = 0; i < 9; i++) { const mx = mr() * W; g.beginPath(); g.moveTo(mx, lip + 1); g.bezierCurveTo(mx + 30, lip + 4, mx + 60, lip + 8, mx + 90 + mr() * 40, lip + 11); g.stroke(); }
  // one continuous cabinet front: a lit gold inlay, a row of sugar beads, and warm light pooling from the counter above
  const glowL = g.createLinearGradient(0, lip + 10, 0, H);
  glowL.addColorStop(0, 'rgba(255,170,110,.20)');
  glowL.addColorStop(0.5, 'rgba(255,170,110,.05)');
  glowL.addColorStop(1, 'rgba(255,170,110,0)');
  g.fillStyle = glowL;
  g.fillRect(0, lip + 10, W, H - lip);
  g.fillStyle = vgrad(g, lip + 22, lip + 28, [[0, '#F7D08A'], [1, '#B98332']]);
  g.fillRect(0, lip + 22, W, 3);
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.fillRect(0, lip + 22, W, 1);
  for (let bx = 14; bx < W; bx += 28) { g.fillStyle = 'rgba(255,214,230,.22)'; g.beginPath(); g.arc(bx, lip + 36, 2.2, 0, Math.PI * 2); g.fill(); }
}

/** A window onto the weather with a frame and frosty corners. Returns its rectangle. */
export function windowView(g, rnd, x, y, w, h, o = {}) {
  const fr = o.frame ?? 12;
  const p = rectPath(x, y, w, h, o.r ?? 10);
  const frame = rectPath(x - fr, y - fr, w + fr * 2, h + fr * 2, (o.r ?? 10) + 6);
  candy(g, frame, { light: PAL.mint[0], base: PAL.mint[1], dark: PAL.mint[2], rim: 'rgba(255,255,255,.3)', bx: x + w * 0.3, by: y, br: w * 0.7, gloss: 0.8 });
  g.save();
  g.clip(p);
  g.fillStyle = vgrad(g, y, y + h, (o.sky || ['#2B3F86', '#6C7DC4', '#F2A27C']).map((c, i, a) => [i / (a.length - 1), c]));
  g.fillRect(x, y, w, h);
  if (o.sun) glow(g, x + w * o.sun[0], y + h * o.sun[1], w * 0.5, o.sun[2] || '255,200,150', 0.6);
  if (o.stars) stars(g, w, h, rng(3), 30, h * 0.6).length;
  // distant snowy roofs
  const gy = y + h * 0.74;
  const roofs = ridge(rnd, w + 40, gy, h * 0.03, 70, 1.2, 10);
  fillRidge(g, roofs.map(([rx, ry]) => [rx + x - 20, ry]), y + h + 2, vgrad(g, gy - 10, y + h, [[0, '#8FB0E6'], [1, '#3E67AE']]));
  for (let i = 0; i < 4; i++) {
    const hx = x + w * (0.1 + i * 0.24 + (rnd() - 0.5) * 0.05);
    const hw = w * 0.14;
    const hh = h * 0.14;
    g.fillStyle = '#25407E';
    g.fillRect(hx, gy - hh * 0.7, hw, hh);
    const rp = polyPath([[hx - 4, gy - hh * 0.7], [hx + hw / 2, gy - hh * 1.35], [hx + hw + 4, gy - hh * 0.7]]);
    g.fillStyle = '#E8F3FF';
    g.fill(rp);
    if (o.lit !== false) { g.fillStyle = '#FFC46B'; g.fillRect(hx + hw * 0.3, gy - hh * 0.5, hw * 0.18, hw * 0.18); }
  }
  if (o.lamp !== false) lampPost(g, x + w * 0.82, y + h * 0.95, h * 0.55, { glowR: 0.5 });
  // snow sill
  g.fillStyle = vgrad(g, y + h * 0.88, y + h, [[0, '#E8F3FF'], [1, '#9DB8E8']]);
  g.fillRect(x, y + h * 0.9, w, h * 0.12);
  g.restore();
  // frost in the corners
  g.strokeStyle = 'rgba(255,255,255,.5)';
  g.lineWidth = 1.2;
  [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(([cx, cy, sx, sy]) => {
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * Math.PI / 2;
      const len = (o.frost ?? 40) * (0.5 + rnd() * 0.7);
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + sx * Math.cos(a) * len, cy + sy * Math.sin(a) * len);
      g.stroke();
      g.beginPath();
      g.moveTo(cx + sx * Math.cos(a) * len * 0.5, cy + sy * Math.sin(a) * len * 0.5);
      g.lineTo(cx + sx * Math.cos(a + 0.5) * len * 0.75, cy + sy * Math.sin(a + 0.5) * len * 0.75);
      g.stroke();
    }
  });
  // mullions
  g.strokeStyle = PAL.mint[2];
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h);
  g.moveTo(x, y + h * 0.5); g.lineTo(x + w, y + h * 0.5);
  g.stroke();
  // sill
  const sill = rectPath(x - fr - 8, y + h + fr - 2, w + fr * 2 + 16, 14, 6);
  candy(g, sill, { light: PAL.snow[0], base: PAL.snow[1], dark: PAL.snow[2], rim: 'rgba(255,255,255,0)', bx: x + w / 2, by: y + h, br: w * 0.6, gloss: 0.7 });
  return { x, y, w, h };
}


/** Bakery things standing along the back edge of a counter, so the work surface is a busy, lived-in place. */
export function counterProps(g, W, top, seed = 3, skip = []) {
  const rnd = rng(seed);
  const kinds = ['canister', 'basket', 'dome', 'bowls', 'pin', 'canister', 'sack', 'basket'];
  const n = W > 900 ? 8 : 6;
  for (let i = 0; i < n; i++) {
    const x = W * (0.05 + (i / (n - 1)) * 0.9) + rnd.range(-14, 14);
    if (skip.some(([a, b]) => x > a && x < b)) continue;
    const y = top + 10 + rnd.range(2, 18);
    const k = kinds[(i + seed) % kinds.length];
    const sc = rnd.range(0.85, 1.1);
    contact(g, x, y + 2, 34 * sc, 6, 'rgba(20,8,4,.5)');
    if (k === 'canister') {
      const h = 66 * sc;
      const body = rectPath(x - 20 * sc, y - h, 40 * sc, h, 10);
      const ramp = [PAL.pink, PAL.mint, PAL.berry][i % 3];
      candy(g, body, { light: ramp[0], base: ramp[1], dark: ramp[2], rim: 'rgba(255,255,255,.3)', bx: x - 8, by: y - h * 0.6, br: 40, gloss: 0.9 });
      const lid = rectPath(x - 23 * sc, y - h - 10 * sc, 46 * sc, 12 * sc, 6);
      candy(g, lid, { light: PAL.gold[0], base: PAL.gold[1], dark: PAL.gold[2], rim: 'rgba(0,0,0,0)', bx: x, by: y - h, br: 30, gloss: 0.9 });
      g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(x, y - h * 0.5, 11 * sc, 8 * sc, 0, 0, 7); g.fill();
    } else if (k === 'basket') {
      const bw = 60 * sc; const bh = 34 * sc;
      [[-16, -8], [4, -12], [18, -6]].forEach(([dx, dy]) => { const l = ellipsePath(x + dx * sc, y - bh + dy * sc, 15 * sc, 10 * sc); candy(g, l, { light: PAL.bread[0], base: PAL.bread[1], dark: PAL.bread[2], rim: 'rgba(255,230,160,.3)', bx: x + dx, by: y - bh + dy, br: 18, gloss: 0.8 }); });
      const bk = new Path2D(); bk.moveTo(x - bw / 2, y - bh); bk.lineTo(x - bw * 0.4, y); bk.lineTo(x + bw * 0.4, y); bk.lineTo(x + bw / 2, y - bh); bk.closePath();
      candy(g, bk, { light: PAL.gold[0], base: '#C98B4A', dark: '#8A5326', rim: 'rgba(255,230,170,.3)', bx: x, by: y - bh / 2, br: bw * 0.7, gloss: 0.4 });
      g.strokeStyle = 'rgba(80,40,10,.35)'; g.lineWidth = 2; for (let q = 1; q < 4; q++) { g.beginPath(); g.moveTo(x - bw / 2 + (bw * q) / 4 * 0.95, y - bh); g.lineTo(x - bw * 0.4 + (bw * 0.8 * q) / 4, y); g.stroke(); }
    } else if (k === 'dome') {
      const r = 34 * sc;
      const st = rectPath(x - r * 0.35, y - 16 * sc, r * 0.7, 16 * sc, 3);
      candy(g, st, { light: PAL.snow[0], base: PAL.snow[1], dark: PAL.snow[2], rim: 'rgba(0,0,0,0)', bx: x, by: y - 8, br: 30, gloss: 0.7 });
      const pl = ellipsePath(x, y - 16 * sc, r * 1.05, 7 * sc);
      candy(g, pl, { light: '#fff', base: PAL.snow[0], dark: PAL.snow[2], rim: 'rgba(0,0,0,0)', bx: x, by: y - 16, br: r, gloss: 0.9 });
      const ck = rectPath(x - r * 0.7, y - 16 * sc - 28 * sc, r * 1.4, 28 * sc, 8);
      candy(g, ck, { light: PAL.pink[0], base: PAL.pink[1], dark: PAL.pink[2], rim: 'rgba(255,255,255,.3)', bx: x - 8, by: y - 40, br: r, gloss: 0.9 });
      g.fillStyle = PAL.cherry[1]; g.beginPath(); g.arc(x, y - 16 * sc - 31 * sc, 5 * sc, 0, 7); g.fill();
      const dm = new Path2D(); dm.moveTo(x - r * 0.9, y - 16 * sc); dm.bezierCurveTo(x - r * 0.9, y - 80 * sc, x + r * 0.9, y - 80 * sc, x + r * 0.9, y - 16 * sc); dm.closePath();
      g.fillStyle = 'rgba(200,225,255,.18)'; g.fill(dm); g.strokeStyle = 'rgba(232,243,255,.7)'; g.lineWidth = 2; g.stroke(dm);
      g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(x - r * 0.4, y - 52 * sc, 4, 14 * sc, 0.4, 0, 7); g.fill();
    } else if (k === 'bowls') {
      [[0, PAL.mint], [-14, PAL.pink], [-26, PAL.berry]].forEach(([dy, ramp], q) => {
        const w = (58 - q * 8) * sc;
        const b = new Path2D(); b.moveTo(x - w / 2, y + dy - 26 * sc); b.quadraticCurveTo(x - w * 0.45, y + dy, x, y + dy); b.quadraticCurveTo(x + w * 0.45, y + dy, x + w / 2, y + dy - 26 * sc); b.closePath();
        candy(g, b, { light: ramp[0], base: ramp[1], dark: ramp[2], rim: 'rgba(255,255,255,.3)', bx: x - 8, by: y + dy - 14, br: w, gloss: 0.9 });
      });
    } else if (k === 'pin') {
      const yy = y - 10 * sc;
      const r1 = rectPath(x - 44 * sc, yy - 10 * sc, 88 * sc, 20 * sc, 10);
      candy(g, r1, { light: '#E8C89A', base: '#C98B4A', dark: '#8A5326', rim: 'rgba(255,240,200,.4)', bx: x - 10, by: yy - 4, br: 50, gloss: 0.9 });
      [-1, 1].forEach((sgn) => { const h = rectPath(x + sgn * 44 * sc - (sgn > 0 ? 0 : 20 * sc), yy - 5 * sc, 20 * sc, 10 * sc, 5); g.fillStyle = '#A5571E'; g.fill(h); });
    } else {
      const h = 58 * sc; const w = 46 * sc;
      const sk = new Path2D(); sk.moveTo(x - w / 2, y); sk.bezierCurveTo(x - w * 0.7, y - h * 0.5, x - w * 0.5, y - h, x - w * 0.2, y - h); sk.lineTo(x + w * 0.2, y - h); sk.bezierCurveTo(x + w * 0.5, y - h, x + w * 0.7, y - h * 0.5, x + w / 2, y); sk.closePath();
      candy(g, sk, { light: '#FFFFFF', base: PAL.snow[0], dark: PAL.snow[2], rim: 'rgba(255,200,140,.3)', bx: x - 8, by: y - h * 0.5, br: 50, gloss: 0.5 });
      g.fillStyle = PAL.cherry[1]; g.fillRect(x - w * 0.3, y - h * 0.62, w * 0.6, 7); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x - w * 0.3, y - h * 0.62, w * 0.6, 2);
    }
  }
}

function wall(g, W, H, top, bottom, o = {}) {
  g.fillStyle = vgrad(g, top, bottom, o.stops || [[0, '#25407E'], [1, '#14244F']]);
  g.fillRect(0, top, W, bottom - top);
  // soft wallpaper dots
  const rnd = rng(11);
  g.fillStyle = 'rgba(160,190,255,.06)';
  for (let yy = top + 22; yy < bottom; yy += 44) for (let xx = (Math.floor(yy / 44) % 2) * 22; xx < W; xx += 44) { g.beginPath(); g.arc(xx, yy, 3.2, 0, 7); g.fill(); }
  // mint tile wainscot
  const tb = o.tile ?? 0.14;
  const ty = bottom - (bottom - top) * tb;
  const tile = rectPath(0, ty, W, bottom - ty + 2, 0);
  candy(g, tile, { light: PAL.mint[0], base: PAL.mint[1], dark: PAL.mint[2], rim: 'rgba(255,255,255,.2)', bx: W * 0.4, by: ty, br: W * 0.7, gloss: 0.5 });
  g.save();
  g.clip(tile);
  g.strokeStyle = 'rgba(23,112,93,.45)';
  g.lineWidth = 1.5;
  for (let xx = 0; xx < W; xx += 38) { g.beginPath(); g.moveTo(xx, ty); g.lineTo(xx, bottom); g.stroke(); }
  for (let yy = ty; yy < bottom; yy += 38) { g.beginPath(); g.moveTo(0, yy); g.lineTo(W, yy); g.stroke(); }
  g.restore();
}

function jar(g, x, y, w, h, fill) {
  const body = rectPath(x, y - h, w, h, w * 0.18);
  g.save();
  g.clip(body);
  g.fillStyle = vgrad(g, y - h, y, [[0, lighten(fill, 0.25)], [1, darken(fill, 0.25)]]);
  g.fillRect(x, y - h * 0.8, w, h * 0.8);
  g.fillStyle = 'rgba(255,255,255,.14)';
  g.fillRect(x, y - h, w, h * 0.2);
  g.fillStyle = 'rgba(255,255,255,.45)';
  g.fillRect(x + w * 0.14, y - h * 0.9, w * 0.14, h * 0.7);
  g.restore();
  g.strokeStyle = 'rgba(200,225,255,.5)';
  g.lineWidth = 1.5;
  g.stroke(body);
  const lid = rectPath(x - 1, y - h - 6, w + 2, 8, 3);
  candy(g, lid, { light: PAL.gold[0], base: PAL.gold[1], dark: PAL.gold[2], rim: 'rgba(0,0,0,0)', bx: x + w / 2, by: y - h, br: w * 0.6, gloss: 0.8 });
}
function shelfPlank(g, x, y, w) {
  const p = rectPath(x, y, w, 12, 3);
  candy(g, p, { light: PAL.cocoa[0], base: PAL.cocoa[1], dark: PAL.cocoa[2], rim: 'rgba(255,200,150,.3)', bx: x + w / 2, by: y, br: w * 0.5, gloss: 0.5 });
  contact(g, x + w / 2, y + 22, w * 0.45, 5, 'rgba(8,16,40,.4)');
}
function jarsOn(g, x, y, w, rnd) {
  shelfPlank(g, x, y, w);
  const cols = ['#FF86B3', '#7BE0BC', '#FFC46B', '#F3F8FF', '#D81E4B', '#9CB8F0'];
  let px = x + 10;
  let k = 0;
  while (px < x + w - 30) {
    const jw = 22 + rnd() * 14;
    jar(g, px, y, jw, 30 + rnd() * 22, cols[k++ % cols.length]);
    px += jw + 12 + rnd() * 8;
  }
}
function hangingTools(g, x, y, n, spacing) {
  g.strokeStyle = '#6B3C25';
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x + n * spacing, y); g.stroke();
  for (let i = 0; i < n; i++) {
    const tx = x + i * spacing + 14;
    g.strokeStyle = '#E8F3FF';
    g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(tx, y); g.lineTo(tx, y + 18); g.stroke();
    if (i % 2) { // a whisk
      g.strokeStyle = '#BFD9F5';
      g.lineWidth = 1.5;
      for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(tx, y + 18); g.quadraticCurveTo(tx + k * 9, y + 42, tx + k * 2, y + 54); g.stroke(); }
    } else { // a ladle
      const l = ellipsePath(tx, y + 38, 8, 10);
      candy(g, l, { light: '#FFE3A8', base: '#FFC46B', dark: '#FF9E3F', rim: 'rgba(0,0,0,0)', bx: tx, by: y + 38, br: 12, gloss: 0.9 });
    }
  }
}

function hatchFrame(g, x, y, w, h, sky, rnd) {
  // an arched serving hatch in the wall with dusk behind and a sill of snow
  const arch = new Path2D();
  arch.moveTo(x, y + h);
  arch.lineTo(x, y + w / 2);
  arch.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  arch.lineTo(x + w, y + h);
  arch.closePath();
  const fr = 12;
  const frame = new Path2D();
  frame.moveTo(x - fr, y + h);
  frame.lineTo(x - fr, y + w / 2);
  frame.arc(x + w / 2, y + w / 2, w / 2 + fr, Math.PI, 0);
  frame.lineTo(x + w + fr, y + h);
  frame.closePath();
  candy(g, frame, { light: PAL.pink[0], base: PAL.pink[1], dark: PAL.pink[2], rim: 'rgba(255,255,255,.3)', bx: x, by: y, br: w, gloss: 0.8 });
  g.save();
  g.clip(arch);
  g.fillStyle = vgrad(g, y, y + h, sky.map((c, i, a) => [i / (a.length - 1), c]));
  g.fillRect(x, y, w, h);
  const gy = y + h * 0.7;
  g.fillStyle = vgrad(g, gy, y + h, [[0, '#BFD9F5'], [1, '#7FA6DE']]);
  g.fillRect(x, gy, w, h);
  lampPost(g, x + w * 0.1, gy + 6, h * 0.8, { glowR: 0.5 });
  g.restore();
  return { cx: x + w / 2, footY: y + h, topY: y };
}

// ---------- chapter 1: the kitchen at dusk ----------
export function drawC1(g, W, H, o = {}) {
  const land = W >= H;
  const rnd = rng(21);
  const story = !!o.story;
  const top = story ? (land ? H * 0.62 : H * 0.55) : (land ? H * 0.43 : H * 0.4);
  wall(g, W, H, 0, top + 4, { stops: [[0, '#2B3F86'], [1, '#1B2D66']], tile: 0.13 });
  // window to the left, hatch to the right
  const win = land ? { x: W * 0.06, y: H * 0.16, w: W * 0.32, h: story ? top - H * 0.16 - 34 : H * 0.22 } : { x: W * 0.07, y: H * 0.2, w: W * 0.4, h: story ? top - H * 0.2 - 34 : H * 0.14 };
  windowView(g, rnd, win.x, win.y, win.w, win.h, { sky: ['#2B3F86', '#8A7FC8', '#F2A27C'], sun: [0.3, 0.75, '255,170,130'], frost: 34 });
  const hat = land ? { x: W * 0.64, y: H * 0.12, w: W * 0.28, h: top - H * 0.12 } : { x: W * 0.56, y: H * 0.17, w: W * 0.38, h: top - H * 0.17 };
  const hf = hatchFrame(g, hat.x, hat.y, hat.w, hat.h, ['#2B3F86', '#8A7FC8', '#F2A27C'], rnd);
  // shelf of jars between window and hatch, hanging tools
  if (land) {
    jarsOn(g, W * 0.415, H * 0.24, W * 0.18, rnd);
    hangingTools(g, W * 0.43, H * 0.1, 4, 36);
  } else {
    jarsOn(g, W * 0.07, H * 0.115, W * 0.42, rnd);
  }
  // a lamp hanging over the counter
  const lampX = land ? W * 0.5 : W * 0.5;
  g.strokeStyle = '#22100A'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(lampX, 0); g.lineTo(lampX, top * 0.52); g.stroke();
  const shade = polyPath([[lampX - 34, top * 0.52 + 26], [lampX - 12, top * 0.52], [lampX + 12, top * 0.52], [lampX + 34, top * 0.52 + 26]]);
  candy(g, shade, { light: PAL.gold[0], base: PAL.gold[1], dark: PAL.gold[2], rim: 'rgba(255,255,255,.3)', bx: lampX, by: top * 0.52, br: 40, gloss: 0.9 });
  glow(g, lampX, top * 0.52 + 26, W * 0.3, '255,179,92', 0.4);
  counter(g, W, H, top, { lampX, lamp: '#FFB35C' });
  // sack of flour at the left with Biscuit asleep (the story scenes put him there)
  grain(g, W, H, 0.05);
  const people = {
    mommy: { x: hf.cx - hat.w * 0.17, y: hf.footY + 14, h: hat.h * 0.78 },
    hugh: { x: hf.cx + hat.w * 0.2, y: hf.footY + 14, h: hat.h * 0.78 },
  };
  return {
    anchors: { counterTop: top, ...people, sack: { x: W * 0.12, y: top + 40, s: land ? 90 : 80 }, hatch: { x: hf.cx, y: hf.footY, w: hat.w }, win },
    fx: { flakes: 60, glows: [{ x: lampX, y: top * 0.6, r: W * 0.22 }], twinkle: [] },
  };
}

// ---------- chapter 2: the oven room ----------
export function drawC2(g, W, H, o = {}) {
  const land = W >= H;
  const rnd = rng(22);
  const story = !!o.story;
  const top = story ? (land ? H * 0.62 : H * 0.55) : (land ? H * 0.42 : H * 0.38);
  wall(g, W, H, 0, top + 4, { stops: [[0, '#14244F'], [1, '#0C1633']], tile: 0.1 });
  // the brick oven, left
  const ox = land ? W * 0.04 : W * 0.04;
  const ow = land ? W * 0.34 : W * 0.48;
  const oy = land ? H * 0.12 : H * 0.1;
  const oh = top - oy + 6;
  const body = rectPath(ox, oy, ow, oh, 16);
  candy(g, body, { light: '#F4B866', base: '#A5571E', dark: '#5A2B10', rim: 'rgba(255,190,120,.4)', bx: ox + ow * 0.4, by: oy + oh * 0.3, br: ow * 0.9, gloss: 0.45 });
  g.save(); g.clip(body);
  g.strokeStyle = 'rgba(60,24,8,.55)'; g.lineWidth = 2;
  for (let yy = oy + 14; yy < oy + oh; yy += 18) {
    g.beginPath(); g.moveTo(ox, yy); g.lineTo(ox + ow, yy); g.stroke();
    for (let xx = ox + ((yy / 18) % 2 ? 12 : 0); xx < ox + ow; xx += 34) { g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, yy + 18); g.stroke(); }
  }
  g.restore();
  // mouth of the oven with fire glow
  const mw = ow * 0.52;
  const mh = oh * 0.46;
  const mx = ox + ow / 2 - mw / 2;
  const my = oy + oh - mh - 10;
  const mouth = new Path2D();
  mouth.moveTo(mx, my + mh); mouth.lineTo(mx, my + mw * 0.4); mouth.arc(mx + mw / 2, my + mw * 0.4, mw / 2, Math.PI, 0); mouth.lineTo(mx + mw, my + mh); mouth.closePath();
  g.fillStyle = vgrad(g, my, my + mh, [[0, '#FFE3A8'], [0.5, '#FF9E3F'], [1, '#C23A10']]);
  g.fill(mouth);
  g.save(); g.clip(mouth);
  glow(g, mx + mw / 2, my + mh * 0.8, mw * 0.8, '255,240,190', 0.9);
  // logs
  [[0.25, 0.9, 0.2], [0.55, 0.92, -0.15]].forEach(([fx, fy, a]) => {
    g.save(); g.translate(mx + mw * fx, my + mh * fy); g.rotate(a);
    const log = rectPath(-mw * 0.2, -7, mw * 0.4, 14, 7);
    candy(g, log, { light: '#8A5636', base: '#4C2A19', dark: '#22100A', rim: 'rgba(255,160,60,.5)', bx: 0, by: -3, br: 24, gloss: 0.4 });
    g.restore();
  });
  g.restore();
  g.strokeStyle = '#3E2014'; g.lineWidth = 8; g.stroke(mouth);
  // a chimney of snow-capped brick
  dripCap(g, ox - 4, oy - 2, ox + ow + 4, oy - 2, 12, rnd, PAL.snow, { up: 6, dripW: 28 });
  // the window, right, heavy snow outside
  const win = land ? { x: W * 0.55, y: H * 0.15, w: W * 0.28, h: story ? top - H * 0.15 - 34 : H * 0.22 } : { x: W * 0.58, y: H * 0.14, w: W * 0.34, h: story ? top - H * 0.14 - 34 : H * 0.17 };
  windowView(g, rnd, win.x, win.y, win.w, win.h, { sky: ['#0C1633', '#14244F', '#25407E'], stars: false, frost: 56, lamp: false, lit: true });
  // hanging copper pans
  [0.42, 0.47, 0.51].forEach((fx, i) => {
    const px = W * fx * (land ? 1 : 0.8) + (land ? 0 : W * 0.1);
    const py = H * (0.08 + (i % 2) * 0.05);
    if (!land && i === 2) return;
    g.strokeStyle = '#3E2014'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(px, 0); g.lineTo(px, py - 12); g.stroke();
    const pan = ellipsePath(px, py + 14, 22, 22);
    candy(g, pan, { light: '#FFC46B', base: '#D98F3B', dark: '#8A4417', rim: 'rgba(255,220,170,.4)', bx: px, by: py + 10, br: 26, gloss: 1 });
  });
  // flour sacks at the right wall base
  [[0.88, 0.0], [0.94, 0.0]].forEach(([fx], i) => {
    const sx = W * fx;
    const sy = top + 4;
    const sack = new Path2D();
    sack.moveTo(sx - 30, sy); sack.bezierCurveTo(sx - 38, sy - 34, sx - 26, sy - 60, sx - 12, sy - 64); sack.lineTo(sx + 12, sy - 64); sack.bezierCurveTo(sx + 26, sy - 60, sx + 38, sy - 34, sx + 30, sy); sack.closePath();
    if (land || i === 0) candy(g, sack, { light: '#FFFFFF', base: '#E8F3FF', dark: '#9CB8E0', rim: 'rgba(255,200,140,.3)', bx: sx - 8, by: sy - 40, br: 50, gloss: 0.5 });
  });
  glow(g, mx + mw / 2, my + mh, W * 0.5, '255,122,42', 0.35);
  counter(g, W, H, top, { lampX: ox + ow * 0.5, lamp: '#FF7A2A', seed: 9 });
  grain(g, W, H, 0.05);
  return {
    anchors: { counterTop: top, door: { x: W * 0.78, y: top + 30, h: H * 0.34 }, daddy: { x: W * 0.62, y: top + 6, h: H * 0.34 }, olivia: { x: W * 0.72, y: top + 6, h: H * 0.28 }, oven: { x: mx + mw / 2, y: my + mh * 0.8, w: mw }, sack: { x: W * 0.91, y: top + 20, s: 80 } },
    fx: { flakes: 160, glows: [], fires: [{ x: mx + mw / 2, y: my + mh * 0.7, r: ow * 1.2 }], twinkle: [] },
  };
}

// ---------- chapter 3: the shop front at dawn ----------
export function drawC3(g, W, H, o = {}) {
  const land = W >= H;
  const rnd = rng(23);
  const story = !!o.story;
  const top = story ? (land ? H * 0.64 : H * 0.56) : (land ? H * 0.5 : H * 0.44);
  // dawn through a big shop window
  const win = land ? { x: W * 0.04, y: H * 0.13, w: W * 0.6, h: top - H * 0.13 - 18 } : { x: W * 0.04, y: H * 0.11, w: W * 0.92, h: top - H * 0.11 - 18 };
  wall(g, W, H, 0, top + 4, { stops: [[0, '#4A5FA8'], [1, '#2B3F86']], tile: 0.08 });
  const sky = ['#3E67AE', '#9DB6E8', '#FFB3A8'];
  const f = 14;
  const frame = rectPath(win.x - f, win.y - f, win.w + 2 * f, win.h + 2 * f + 4, 20);
  candy(g, frame, { light: PAL.pink[0], base: PAL.pink[1], dark: PAL.pink[2], rim: 'rgba(255,255,255,.3)', bx: win.x, by: win.y, br: win.w * 0.7, gloss: 0.8 });
  const gp = rectPath(win.x, win.y, win.w, win.h, 12);
  g.save();
  g.clip(gp);
  g.fillStyle = vgrad(g, win.y, win.y + win.h, [[0, sky[0]], [0.55, sky[1]], [1, sky[2]]]);
  g.fillRect(win.x, win.y, win.w, win.h);
  glow(g, win.x + win.w * 0.86, win.y + win.h * 0.78, win.w * 0.5, '255,200,160', 0.7);
  // sun disc low at the horizon
  const sunp = ellipsePath(win.x + win.w * 0.86, win.y + win.h * 0.78, 30, 30);
  candy(g, sunp, { light: '#FFFFFF', base: '#FFE3A8', dark: '#FFB3A8', rim: 'rgba(0,0,0,0)', bx: win.x + win.w * 0.86, by: win.y + win.h * 0.78, br: 30, gloss: 0.3 });
  // street with far houses and long blue shadows
  const gy = win.y + win.h * 0.72;
  g.fillStyle = vgrad(g, gy, win.y + win.h, [[0, '#E8F3FF'], [1, '#9DB8E8']]);
  g.fillRect(win.x, gy, win.w, win.h);
  for (let i = 0; i < 6; i++) {
    const hx = win.x + win.w * (0.05 + i * 0.16);
    laneHouse(g, rnd, hx, gy + 4, win.w * 0.11, win.h * 0.2, { lit: i % 2 === 0, windows: 1, spill: 0.2, body: ['#6B7FC4', '#3A5FB0', '#25407E'] });
  }
  // long violet shadows pointing left
  g.fillStyle = 'rgba(59,92,168,.35)';
  for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(win.x + win.w * (0.1 + i * 0.15), gy + win.h * 0.2, win.w * 0.1, 5, 0, 0, 7); g.fill(); }
  g.restore();
  g.strokeStyle = PAL.pink[2]; g.lineWidth = 7;
  g.beginPath(); g.moveTo(win.x + win.w / 3, win.y); g.lineTo(win.x + win.w / 3, win.y + win.h); g.moveTo(win.x + 2 * win.w / 3, win.y); g.lineTo(win.x + 2 * win.w / 3, win.y + win.h); g.stroke();
  // "a queue outside": positions for little figures beyond the glass
  const queue = [];
  for (let i = 0; i < 5; i++) queue.push({ x: win.x + win.w * (0.12 + i * 0.13), y: gy + win.h * 0.2, h: win.h * 0.34 });
  // right wall: shelves of bread baskets
  if (land) {
    jarsOn(g, W * 0.68, H * 0.2, W * 0.28, rnd);
    jarsOn(g, W * 0.68, H * 0.34, W * 0.28, rnd);
  }
  // bakery sign hanging inside? a garland of bunting
  for (let i = 0; i < 14; i++) {
    const bx = win.x - 10 + (i / 13) * (win.w + 20);
    const by = win.y - 24 + Math.sin((i / 13) * Math.PI) * 12;
    const fl = polyPath([[bx - 14, by], [bx + 14, by], [bx, by + 28]]);
    const cs = [PAL.pink, PAL.mint, PAL.gold][i % 3];
    candy(g, fl, { light: cs[0], base: cs[1], dark: cs[2], rim: 'rgba(255,255,255,.3)', bx, by: by + 8, br: 20, gloss: 0.7 });
  }
  counter(g, W, H, top, { lampX: W * 0.5, lamp: '#FFC9A0', seed: 4 });
  grain(g, W, H, 0.05);
  return { anchors: { counterTop: top, queue, win }, fx: { flakes: 0, glows: [], twinkle: [] } };
}

// ---------- chapter 4: the lane stall in the late afternoon ----------
export function drawC4(g, W, H, o = {}) {
  const land = W >= H;
  const rnd = rng(24);
  const kit = KITS.c4;
  const horizon = land ? H * 0.42 : H * 0.34;
  skyFill(g, W, horizon + 30, kit.sky);
  // the low sun at the left
  const sx = land ? W * 0.14 : W * 0.2;
  const sy = horizon - H * 0.05;
  glow(g, sx, sy, W * 0.55, '255,176,112', 0.55);
  const sun = ellipsePath(sx, sy, 44, 44);
  candy(g, sun, { light: '#FFFFFF', base: '#FFE3A8', dark: '#FFB070', rim: 'rgba(0,0,0,0)', bx: sx, by: sy, br: 44, gloss: 0.3 });
  // clouds
  [[0.4, 0.14, 160], [0.62, 0.2, 120], [0.82, 0.12, 180]].forEach(([fx, fy, w]) => {
    g.fillStyle = 'rgba(255,214,220,.35)';
    g.beginPath(); g.ellipse(W * fx, H * fy, w, 14, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.25)';
    g.beginPath(); g.ellipse(W * fx - 20, H * fy - 5, w * 0.6, 9, 0, 0, 7); g.fill();
  });
  hills(g, W, rnd, horizon + 8, [
    { top: '#9DB6E8', bot: '#7FA6DE', amp: 12, wl: 200, lift: 22, mist: '#FFC2A0' },
    { top: '#7B8FD0', bot: '#5B6FB8', amp: 14, wl: 150, lift: 10, mist: '#C9A6E6' },
  ], H);
  snowGround(g, W, H, rnd, horizon + 24, { amp: 4, colors: ['#E8D4F0', '#C9D4F5', '#8FA6E0'], shadow: '#5B49A3', hi: '#FFFFFF', glints: 220 });
  // the lane with houses
  const lane = laneWithHouses(g, rnd, {
    W, H, horizon: horizon + 26, y0: land ? H * 0.62 : H * 0.5, x0: land ? W * 0.52 : W * 0.5, x1: W * 0.5, laneW: (land ? 220 : 180), u: Math.min(W / 1024, H / 768),
    houses: land
      ? [{ t: 0.1, side: -1, lit: true, w: 130, h: 100 }, { t: 0.4, side: -1, lit: true, w: 110, h: 90 }, { t: 0.7, side: -1, lit: false, w: 90, h: 76 }, { t: 0.2, side: 1, lit: true, w: 120, h: 96 }, { t: 0.55, side: 1, lit: true, w: 100, h: 84 }]
      : [{ t: 0.2, side: -1, lit: true, w: 130, h: 100 }, { t: 0.55, side: -1, lit: true, w: 100, h: 84 }, { t: 0.3, side: 1, lit: true, w: 120, h: 96 }, { t: 0.65, side: 1, lit: false, w: 96, h: 80 }],
    sway: 0.01,
  });
  // long violet shadows across the snow
  g.save();
  for (let i = 0; i < 10; i++) {
    const y = horizon + 40 + rnd() * (H - horizon - 120);
    g.fillStyle = 'rgba(91,73,163,.22)';
    g.beginPath(); g.ellipse(W * (0.2 + rnd() * 0.7), y, W * rnd.range(0.12, 0.3), 5 + (y - horizon) * 0.03, 0, 0, 7); g.fill();
  }
  g.restore();
  // Mia's lantern table, far right
  const tx = W * (land ? 0.9 : 0.86);
  const ty = horizon + (land ? H * 0.13 : H * 0.09);
  g.fillStyle = '#6B3C25';
  g.fillRect(tx - 36, ty, 72, 6);
  g.fillRect(tx - 30, ty + 6, 5, 22); g.fillRect(tx + 25, ty + 6, 5, 22);
  ['#FF86B3', '#7BE0BC', '#FFC46B', '#FF86B3'].forEach((c, i) => {
    const lx = tx - 28 + i * 19;
    glow(g, lx, ty - 10, 22, '255,190,130', 0.5);
    const lan = ellipsePath(lx, ty - 10, 8, 10);
    candy(g, lan, { light: lighten(c, 0.5), base: c, dark: darken(c, 0.3), rim: 'rgba(0,0,0,0)', bx: lx, by: ty - 12, br: 12, gloss: 0.9 });
  });
  // lamp post with the hanging jar
  const lpx = land ? W * 0.28 : W * 0.1;
  lampPost(g, lpx, horizon + (land ? H * 0.2 : H * 0.15), land ? H * 0.34 : H * 0.26, { hook: true, glowR: 0.5 });
  const jx = lpx + (land ? H * 0.34 : H * 0.26) * 0.15;
  const jy = horizon + (land ? H * 0.2 : H * 0.15) - (land ? H * 0.34 : H * 0.26) * 0.72;
  jar(g, jx - 12, jy + 40, 24, 34, '#FFE3A8');
  g.fillStyle = '#FFC46B'; [0, 1, 2].forEach((i) => { g.beginPath(); g.arc(jx - 6 + i * 6, jy + 36, 3.4, 0, 7); g.fill(); });
  // the striped canopy over the stall
  const top = o.story ? (land ? H * 0.63 : H * 0.56) : (land ? H * 0.5 : H * 0.46);
  const cw = land ? W * 0.9 : W * 0.96;
  const cx0 = (W - cw) / 2;
  const cy0 = land ? H * 0.13 : H * 0.1;
  const ch = land ? H * 0.13 : H * 0.1;
  // posts
  [cx0 + 20, cx0 + cw - 20].forEach((px) => { const p = rectPath(px - 6, cy0 + ch, 12, top - cy0 - ch + 8, 3); candy(g, p, { light: PAL.cocoa[0], base: PAL.cocoa[1], dark: PAL.cocoa[2], rim: 'rgba(0,0,0,0)', bx: px, by: top, br: 40, gloss: 0.5 }); });
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    const ramp = i % 2 ? PAL.mint : PAL.pink;
    const x0 = cx0 + (i * cw) / stripes;
    const sw = cw / stripes;
    const p = new Path2D();
    p.moveTo(x0 + 6, cy0); p.lineTo(x0 + sw + 6, cy0); p.lineTo(x0 + sw, cy0 + ch); p.arc(x0 + sw / 2, cy0 + ch, sw / 2, 0, Math.PI); p.lineTo(x0, cy0 + ch); p.closePath();
    candy(g, p, { light: ramp[0], base: ramp[1], dark: ramp[2], rim: 'rgba(255,220,180,.3)', bx: x0 + sw * 0.4, by: cy0 + ch * 0.3, br: ch * 1.2, gloss: 0.85 });
  }
  dripCap(g, cx0 - 4, cy0 - 3, cx0 + cw + 4, cy0 - 3, 7, rnd, PAL.snow, { up: 5, dripW: 22 });
  counter(g, W, H, top, { lampX: W * 0.3, lamp: '#FFB070', seed: 8 });
  grain(g, W, H, 0.05);
  const stand = top + 4;
  return {
    anchors: { counterTop: top, stall: { y: stand }, hugh: { x: W * 0.62, y: stand, h: H * 0.22 }, luke: { x: W * 0.72, y: stand, h: H * 0.24 }, mia: { x: W * 0.52, y: stand, h: H * 0.24 }, olivia: { x: W * 0.82, y: stand, h: H * 0.22 }, houses: lane.houses },
    fx: { flakes: 30, glows: [], twinkle: [] },
  };
}

// ---------- chapter 5: the lane at night, supper in the snow ----------
export function drawC5(g, W, H, o = {}) {
  const land = W >= H;
  const rnd = rng(25);
  const kit = KITS.c5;
  const horizon = land ? H * 0.38 : H * 0.28;
  skyFill(g, W, horizon + 30, kit.sky);
  stars(g, W, H, rnd, 170, horizon);
  const mp = land ? { x: W * 0.8, y: H * 0.2, r: 54 } : { x: W * 0.84, y: H * 0.235, r: 46 };
  moon(g, mp.x, mp.y, mp.r);
  hills(g, W, rnd, horizon + 8, [
    { top: '#3E67AE', bot: '#25407E', amp: 12, wl: 180, lift: 20, mist: '#5E86C8' },
    { top: '#2B4A92', bot: '#1B3170', amp: 14, wl: 140, lift: 8, mist: '#3E67AE' },
  ], H);
  // Tristan's hill, far top-left, window dark
  const hx = land ? W * 0.14 : W * 0.2;
  const hp = new Path2D();
  hp.moveTo(hx - W * 0.16, horizon + 30);
  hp.bezierCurveTo(hx - W * 0.1, horizon - 40, hx - W * 0.03, horizon - 60, hx + W * 0.02, horizon - 60);
  hp.bezierCurveTo(hx + W * 0.09, horizon - 58, hx + W * 0.13, horizon - 20, hx + W * 0.17, horizon + 30);
  hp.closePath();
  candy(g, hp, { light: '#C9DDF7', base: '#8FB0E6', dark: '#3E67AE', rim: 'rgba(255,255,255,.2)', bx: hx, by: horizon - 40, br: W * 0.2, gloss: 0.4 });
  const tw = 44;
  laneHouse(g, rnd, hx + W * 0.02 - tw / 2, horizon - 56, tw, 34, { lit: false, windows: 1, spill: 0, chimneyAt: 0.7 });
  snowGround(g, W, H, rnd, horizon + 26, { amp: 5, colors: ['#9DB8E8', '#5E86C8', '#2E4F96'], shadow: '#1E3C8C', glints: 280 });
  // lane houses at the far side, lit
  const lane = laneWithHouses(g, rnd, {
    W, H, horizon: horizon + 28, y0: land ? H * 0.52 : H * 0.42, x0: W * 0.4, x1: hx + W * 0.03, laneW: 150, u: Math.min(W / 1024, H / 768),
    houses: [{ t: 0.12, side: -1, lit: true, w: 110, h: 86 }, { t: 0.4, side: -1, lit: true, w: 90, h: 72 }, { t: 0.2, side: 1, lit: true, w: 100, h: 80 }, { t: 0.5, side: 1, lit: true, w: 84, h: 68 }, { t: 0.7, side: -1, lit: true, w: 70, h: 56 }],
    sway: 0.01,
  });
  // strings of lanterns across the lane
  const colors = [[PAL.pink, '255,134,179'], [PAL.mint, '123,224,188'], [PAL.gold, '255,196,107']];
  const strings = land ? [[0.0, 0.2, 1.0, 0.18, 9], [0.1, 0.11, 0.9, 0.14, 10], [0.2, 0.29, 1.0, 0.25, 8]] : [[0.0, 0.2, 1.0, 0.17, 7], [0.0, 0.31, 1.0, 0.28, 8]];
  const lanterns = [];
  strings.forEach(([x0, y0, x1, y1, n], si) => {
    const ax = W * x0; const ay = H * y0; const bx = W * x1; const by = H * y1;
    g.strokeStyle = 'rgba(232,243,255,.55)'; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + H * 0.05, bx, by); g.stroke();
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * ((ax + bx) / 2) + t * t * bx;
      const y = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * (Math.max(ay, by) + H * 0.05) + t * t * by;
      const [ramp, rgb] = colors[(i + si) % 3];
      glow(g, x, y + 12, 36, rgb, 0.5);
      const lan = ellipsePath(x, y + 13, 9, 12);
      candy(g, lan, { light: lighten(ramp[1], 0.55), base: ramp[1], dark: ramp[2], rim: 'rgba(255,255,255,.3)', bx: x, by: y + 10, br: 13, gloss: 0.9 });
      lanterns.push({ x, y: y + 13, r: 40 });
    }
  });
  // the long supper table in the snow, far side, with a white cloth and candles
  const tableY = land ? H * 0.5 : H * 0.4;
  const tx0 = W * (land ? 0.14 : 0.06);
  const tx1 = W * (land ? 0.88 : 0.94);
  contact(g, (tx0 + tx1) / 2, tableY + 26, (tx1 - tx0) / 2, 9, 'rgba(8,16,40,.45)');
  const cloth = rectPath(tx0, tableY - 6, tx1 - tx0, 22, 6);
  candy(g, cloth, { light: '#FFFFFF', base: '#E8F3FF', dark: '#9CB8E0', rim: 'rgba(255,200,140,.4)', bx: (tx0 + tx1) / 2, by: tableY, br: (tx1 - tx0) / 2, gloss: 0.5 });
  g.fillStyle = vgrad(g, tableY + 16, tableY + 44, [[0, '#E8F3FF'], [1, '#7FA6DE']]);
  g.beginPath(); g.moveTo(tx0 + 6, tableY + 16);
  for (let x = tx0 + 6; x <= tx1 - 6; x += 18) g.quadraticCurveTo(x + 9, tableY + 34, x + 18, tableY + 16);
  g.fill();
  const candles = [];
  for (let i = 1; i < 7; i++) {
    const cx = tx0 + ((tx1 - tx0) * i) / 7;
    glow(g, cx, tableY - 20, 30, '255,196,107', 0.6);
    g.fillStyle = '#FFF3DC'; g.fillRect(cx - 3, tableY - 18, 6, 14);
    g.fillStyle = '#FFC46B'; g.beginPath(); g.ellipse(cx, tableY - 24, 3, 6, 0, 0, 7); g.fill();
    candles.push({ x: cx, y: tableY - 22, r: 26 });
  }
  // the baking table in the foreground (the board)
  const top = o.story ? (land ? H * 0.7 : H * 0.6) : (land ? H * 0.64 : H * 0.54);
  // the bakery oven door glowing at the right
  const ox = W * (land ? 0.86 : 0.78);
  const oy = top - (land ? 130 : 110);
  const oven = rectPath(ox - 70, oy, 150, 130, 18);
  candy(g, oven, { light: '#F4B866', base: '#A5571E', dark: '#5A2B10', rim: 'rgba(255,190,120,.4)', bx: ox, by: oy, br: 110, gloss: 0.4 });
  const door = new Path2D(); door.moveTo(ox - 44, top - 6); door.lineTo(ox - 44, oy + 60); door.arc(ox, oy + 60, 44, Math.PI, 0); door.lineTo(ox + 44, top - 6); door.closePath();
  g.fillStyle = vgrad(g, oy + 20, top, [[0, '#FFE3A8'], [1, '#FF7A2A']]); g.fill(door);
  glow(g, ox, top - 30, 150, '255,150,60', 0.45);
  counter(g, W, H, top, { lampX: W * 0.35, lamp: '#FFC46B', seed: 3 });
  grain(g, W, H, 0.05);
  return {
    anchors: {
      counterTop: top,
      table: { y: tableY, x0: tx0, x1: tx1 },
      tristanDoor: { x: hx + W * 0.03, y: horizon - 56 },
      moon: mp, houses: lane.houses,
      seat: [0, 1, 2, 3, 4, 5, 6].map((i) => ({ x: tx0 + ((tx1 - tx0) * (i + 0.5)) / 7, y: tableY + 4, h: H * (land ? 0.2 : 0.14) })),
    },
    fx: { flakes: 70, glows: [...lanterns, ...candles].map((l) => ({ x: l.x, y: l.y, r: l.r })), twinkle: [] },
  };
}

// ---------- opening panel 2: a drift pressed against a door, a tiny plough far away ----------
export function drawOp2(g, W, H) {
  const land = W >= H;
  const rnd = rng(31);
  skyFill(g, W, H * 0.6, ['#0C1633', '#1E3470', '#4A74B8']);
  stars(g, W, H, rnd, 120, H * 0.4);
  moon(g, W * 0.82, H * 0.14, 46);
  hills(g, W, rnd, H * 0.52, [
    { top: '#3E67AE', bot: '#25407E', amp: 12, wl: 190, lift: 22, mist: '#7FA6DE' },
    { top: '#2B4A92', bot: '#1B3170', amp: 14, wl: 150, lift: 8, mist: '#3E67AE' },
  ], H);
  snowGround(g, W, H, rnd, H * 0.55, { amp: 6, colors: ['#9DB8E8', '#5E86C8', '#2E4F96'], shadow: '#1E3C8C', glints: 200 });
  // a far road with a tiny plough and its headlight beam
  const px = W * (land ? 0.28 : 0.22);
  const py = H * 0.545;
  g.fillStyle = 'rgba(232,243,255,.35)';
  g.beginPath(); g.moveTo(W * 0.1, py + 8); g.lineTo(W * 0.5, py + 2); g.lineTo(W * 0.5, py + 8); g.lineTo(W * 0.1, py + 14); g.fill();
  glow(g, px + 14, py, 60, '255,230,170', 0.7);
  g.fillStyle = 'rgba(255,230,170,.28)';
  g.beginPath(); g.moveTo(px + 12, py - 2); g.lineTo(px + 110, py - 18); g.lineTo(px + 110, py + 14); g.closePath(); g.fill();
  const plough = rectPath(px - 14, py - 10, 26, 12, 3);
  candy(g, plough, { light: '#FFC46B', base: '#F27A2A', dark: '#9E2A5C', rim: 'rgba(0,0,0,0)', bx: px, by: py - 6, br: 16, gloss: 0.8 });
  g.fillStyle = '#FFF6D6'; g.beginPath(); g.arc(px + 11, py - 5, 2.6, 0, 7); g.fill();
  // the door, big, with a snow drift piled against it
  const dw = land ? W * 0.3 : W * 0.5;
  const dh = H * (land ? 0.58 : 0.46);
  const dx = (W - dw) / 2 + (land ? W * 0.08 : 0);
  const dy = H * 0.12;
  const wall = rectPath(dx - dw * 0.55, dy - 30, dw * 2.1, H, 8);
  candy(g, wall, { light: PAL.pink[0], base: PAL.pink[1], dark: PAL.pink[2], rim: 'rgba(255,255,255,.25)', bx: dx, by: dy, br: dw * 2, gloss: 0.4 });
  const door = new Path2D();
  door.moveTo(dx, dy + dh); door.lineTo(dx, dy + dw / 2); door.arc(dx + dw / 2, dy + dw / 2, dw / 2, Math.PI, 0); door.lineTo(dx + dw, dy + dh); door.closePath();
  const frame = new Path2D();
  frame.moveTo(dx - 12, dy + dh); frame.lineTo(dx - 12, dy + dw / 2); frame.arc(dx + dw / 2, dy + dw / 2, dw / 2 + 12, Math.PI, 0); frame.lineTo(dx + dw + 12, dy + dh); frame.closePath();
  candy(g, frame, { light: PAL.mint[0], base: PAL.mint[1], dark: PAL.mint[2], rim: 'rgba(255,255,255,.3)', bx: dx, by: dy, br: dw, gloss: 0.8 });
  candy(g, door, { light: PAL.cocoa[0], base: PAL.cocoa[1], dark: PAL.cocoa[2], rim: 'rgba(255,200,150,.35)', bx: dx + dw * 0.3, by: dy + dw * 0.3, br: dw, gloss: 0.5 });
  g.save(); g.clip(door);
  g.strokeStyle = 'rgba(34,16,10,.5)'; g.lineWidth = 3;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(dx + (dw * i) / 4, dy); g.lineTo(dx + (dw * i) / 4, dy + dh); g.stroke(); }
  g.restore();
  const knob = ellipsePath(dx + dw * 0.82, dy + dh * 0.56, 9, 9);
  candy(g, knob, { light: PAL.gold[0], base: PAL.gold[1], dark: PAL.gold[2], rim: 'rgba(0,0,0,0)', bx: dx + dw * 0.82, by: dy + dh * 0.56, br: 12, gloss: 1 });
  // wreath
  g.lineWidth = 12; g.strokeStyle = '#17705D'; g.beginPath(); g.arc(dx + dw / 2, dy + dw * 0.4, 26, 0, 7); g.stroke();
  g.lineWidth = 7; g.strokeStyle = '#2FB38F'; g.beginPath(); g.arc(dx + dw / 2, dy + dw * 0.4, 26, 0.3, 5.3); g.stroke();
  [0.4, 1.8, 3.3, 4.8].forEach((a) => bead(g, dx + dw / 2 + Math.cos(a) * 26, dy + dw * 0.4 + Math.sin(a) * 26, 5, ['#FF7A92', '#D81E4B', '#8E1033']));
  // the drift, a great glossy mound
  const dr = new Path2D();
  dr.moveTo(-20, H + 10); dr.lineTo(-20, H * 0.78);
  dr.bezierCurveTo(W * 0.2, H * 0.7, dx - dw * 0.3, H * 0.6, dx + dw * 0.2, H * 0.62);
  dr.bezierCurveTo(dx + dw * 0.6, H * 0.64, dx + dw * 1.1, H * 0.7, W * 0.9, H * 0.76);
  dr.lineTo(W + 20, H * 0.8); dr.lineTo(W + 20, H + 10); dr.closePath();
  candy(g, dr, { light: '#FFFFFF', base: '#BFD9F5', dark: '#7FA6DE', rim: 'rgba(255,255,255,0)', bx: W * 0.45, by: H * 0.62, br: W * 0.6, gloss: 0.8 });
  g.save(); g.clip(dr);
  for (let i = 0; i < 260; i++) { g.fillStyle = rgba('#FFFFFF', rnd.range(0.2, 0.9)); g.fillRect(rnd() * W, H * 0.6 + rnd() * H * 0.4, rnd.range(1, 2.4), rnd.range(1, 1.6)); }
  g.restore();
  grain(g, W, H, 0.05);
  return { anchors: {}, fx: { flakes: 160, glows: [], twinkle: [] } };
}

// ---------- the window: the bakery's display window from the lane at night (also the resting scene) ----------
export const HOUSE_NAMES = { mommy: 'L', hugh: 'L', daddy: 'R', olivia: 'R', bella: 'L', luke: 'L', mia: 'R' };
export function windowGeometry(W, H, ins = {}) {
  const land = W >= H;
  const top = ins.top || 0;
  const bottom = ins.bottom || 0;
  // a phone on its side: the display fills the middle column between the rails, with a strip for the lamp at its right;
  // the neighbours stand in a row on the snow under it
  if (land && H < SIDE_MAX_H) {
    const col = sideColumn(W, ins);
    const wallTop = H * 0.27;
    const y = wallTop + 30;
    const h = H - bottom - 8 - 70 - 44 - y;
    return { x: col.cx + 12, y, w: col.w - 12 - 50, h, wallTop, gap: H * 0.17, side: true };
  }
  // the window leaves a strip each side: the waiting neighbours on the left, Audrey and the lamp on the right
  if (land) {
    const w = W * 0.56;
    const x = W * 0.2;
    const y = H * 0.4;
    const h = H - bottom - 118 - y;
    return { x, y, w, h, wallTop: H * 0.34 };
  }
  if (W < 600) {
    const x = W * 0.05;
    const w = W * 0.9;
    const y = H * 0.36;
    const h = H * 0.34;
    return { x, y, w, h, wallTop: H * 0.31 };
  }
  const x = W * 0.22;
  const w = W * 0.56;
  const y = H * 0.38;
  const h = H * 0.4;
  return { x, y, w, h, wallTop: H * 0.32 };
}
/**
 * Where the waiting neighbours stand: up to two in a front row and up to two behind them in the gaps, each with a slot
 * of its own inside the safe area. Faces stay clear because the back row stands between the front figures.
 */
export function waitingSlots(W, H, ins, land, n = 4) {
  const BOX = 60;
  if (land && H < SIDE_MAX_H) {
    // a phone on its side: one row on the snow under the window, each figure with a 64 px slot of its own
    const col = sideColumn(W, ins);
    const hF = Math.min(H * 0.2, 80);
    const out = [];
    for (let i = 0; i < n; i++) out.push({ x: col.cx + 8 + 32 + i * 66, y: H - (ins.bottom || 0) - 10, h: hF, back: false, bw: 64 });
    return out;
  }
  const phone = W < 600;
  const feet = H - (ins.bottom || 0) - 112;
  const hF = H * (phone ? 0.15 : land ? 0.25 : 0.16) * (n <= 2 ? 1 : 0.9);
  const wf = hF * 0.56;
  const out = [];
  // every neighbour has a box of its own, at least 62 px apart, so that each can be tapped
  if (phone) {
    const x1 = W - (ins.right || 0) - 8;
    const x0 = W * 0.31;
    const step = n > 1 ? Math.max(BOX + 2, Math.min(wf * 1.08, (x1 - x0 - BOX) / (n - 1))) : 0;
    for (let i = 0; i < n; i++) out.push({ x: x1 - Math.max(BOX, wf) / 2 - i * step, y: feet, h: hF, back: false, bw: BOX });
    return out;
  }
  const x0 = (ins.left || 0) + 6;
  const x1 = windowGeometry(W, H, ins).x - 12;
  const step = n > 1 ? Math.max(BOX + 2, Math.min(wf * 1.08, (x1 - x0 - BOX) / (n - 1))) : 0;
  for (let i = 0; i < n; i++) out.push({ x: x0 + Math.max(BOX, wf) / 2 + i * step, y: feet, h: hF, back: false, bw: BOX });
  return out;
}
export function audreySlot(W, H, ins, land) {
  if (land && H < SIDE_MAX_H) { const col = sideColumn(W, ins); return { x: col.cx + col.w - 34, y: H - (ins.bottom || 0) - 8, h: Math.min(H * 0.24, 92) }; }
  const phone = W < 600;
  const feet = H - (ins.bottom || 0) - 110;
  if (phone) return { x: W * 0.2, y: feet + 6, h: H * 0.17 };
  return { x: W * (land ? 0.915 : 0.895), y: feet, h: H * (land ? 0.27 : 0.2) };
}
export function drawWindow(g, W, H, o = {}) {
  const land = W >= H;
  const rnd = rng(41);
  const ch = o.ch >= 1 && o.ch <= 5 ? o.ch : 0;
  const kit = ch ? KITS[`c${ch}`] : KITS.window;
  const lit = new Set(o.lit || []);
  const win = windowGeometry(W, H, o.ins || {});
  const horizon = win.wallTop - (win.gap ?? H * 0.07);
  skyFill(g, W, horizon + 40, kit.sky);
  // the sky follows the hour of the chapter: dusk, deep night, dawn, a low violet afternoon, night again
  if (ch !== 3 && ch !== 4) stars(g, W, H, rnd, ch === 1 ? 50 : 150, horizon);
  const mp = land ? { x: W * 0.74, y: H * 0.17, r: 46 } : { x: W * 0.82, y: H * 0.235, r: 44 };
  if (ch === 3 || ch === 4) {
    // a low sun: pink-gold at dawn, violet-rose in the afternoon
    const sx = ch === 3 ? W * (land ? 0.2 : 0.22) : W * (land ? 0.8 : 0.78);
    const sy = horizon - 4;
    glow(g, sx, sy, W * 0.5, ch === 3 ? '255,190,160' : '255,170,190', 0.7);
    const disc = ellipsePath(sx, sy - 6, 40, 40);
    candy(g, disc, { light: '#FFF1D0', base: ch === 3 ? '#FFC9A0' : '#FFB89E', dark: ch === 3 ? '#FF9E7A' : '#F28AA6', rim: 'rgba(255,255,255,.3)', bx: sx, by: sy - 10, br: 46, gloss: 0.5 });
  } else moon(g, mp.x, mp.y, mp.r);
  hills(g, W, rnd, horizon + 8, [
    { top: '#3E67AE', bot: '#25407E', amp: 12, wl: 190, lift: 22, mist: ch === 3 ? '#FFC9A0' : ch === 4 ? '#E3A8D8' : '#7FA6DE' },
    { top: '#2B4A92', bot: '#1B3170', amp: 14, wl: 150, lift: 8, mist: '#3E67AE' },
  ], H);
  // Tristan's hill, far left
  const hx = land ? W * 0.12 : W * 0.15;
  const hp = new Path2D();
  hp.moveTo(hx - W * 0.16, horizon + 30);
  hp.bezierCurveTo(hx - W * 0.1, horizon - 30, hx - W * 0.03, horizon - 48, hx + W * 0.02, horizon - 48);
  hp.bezierCurveTo(hx + W * 0.09, horizon - 46, hx + W * 0.13, horizon - 14, hx + W * 0.17, horizon + 30);
  hp.closePath();
  candy(g, hp, { light: '#C9DDF7', base: '#8FB0E6', dark: '#3E67AE', rim: 'rgba(255,255,255,.2)', bx: hx, by: horizon - 30, br: W * 0.2, gloss: 0.4 });
  const trLit = lit.has('tristan');
  const tw = 46;
  windowSpill(g, hx + W * 0.02 - tw * 0.2, horizon - 40, tw * 0.3, tw * 0.3, trLit ? 16 : 0, '255,160,70', trLit ? 0.5 : 0);
  laneHouse(g, rnd, hx + W * 0.02 - tw / 2, horizon - 44, tw, 34, { lit: trLit, windows: 1, spill: trLit ? 0.5 : 0, chimneyAt: 0.7 });
  snowGround(g, W, H, rnd, horizon + 26, { amp: 5, colors: ['#9DB8E8', '#5E86C8', '#2E4F96'], shadow: '#1E3C8C', glints: 260 });
  // the lane climbs from the shop to Tristan's hill; houses stand on both sides, near ones large, far ones small
  const u = Math.min(W / 1024, H / 768);
  const hz = horizon + 28;
  const laneBand = win.wallTop - hz;
  const laneX = (t) => (land ? W * (0.52 - 0.34 * t) : W * (0.5 - 0.32 * t));
  const laneY = (t) => win.wallTop + 8 - laneBand * t;
  // the lane ribbon
  g.beginPath();
  for (let i = 0; i <= 20; i++) { const t = i / 20; const lw = (land ? 190 : 170) * (1 - t * 0.9) * u; const x = laneX(t) - lw / 2; i ? g.lineTo(x, laneY(t)) : g.moveTo(x, laneY(t)); }
  for (let i = 20; i >= 0; i--) { const t = i / 20; const lw = (land ? 190 : 170) * (1 - t * 0.9) * u; g.lineTo(laneX(t) + lw / 2, laneY(t)); }
  g.closePath();
  g.fillStyle = vgrad(g, hz, win.wallTop, [[0, 'rgba(232,243,255,.25)'], [1, 'rgba(232,243,255,.6)']]);
  g.fill();
  const spots = [
    ['mommy', 0.02, -1, 150, 112], ['daddy', 0.04, 1, 140, 106],
    ['hugh', 0.3, -1, 112, 88], ['olivia', 0.34, 1, 106, 84],
    ['bella', 0.56, -1, 86, 68], ['mia', 0.6, 1, 80, 64], ['luke', 0.8, -1, 62, 50],
  ];
  const houses = [];
  spots.slice().sort((p, q) => q[1] - p[1]).forEach(([name, t, side, w, h]) => {
    const lw = (land ? 190 : 170) * (1 - t * 0.9) * u;
    const s2 = 1 - t * 0.55;
    const hw = w * u * s2 * 1.22;
    const hh = h * u * s2 * 1.22;
    const hx = side < 0 ? laneX(t) - lw / 2 - hw - 14 * u : laneX(t) + lw / 2 + 14 * u;
    const base = laneY(t) + 4;
    const isLit = lit.has(name);
    // a lit house pools warm light on the snow in front of it
    if (isLit) { glow(g, hx + hw / 2, base + 6, hw * 1.25, '255,176,86', 0.62); glow(g, hx + hw / 2, base - hh * 0.4, hw * 0.8, '255,200,120', 0.35); }
    laneHouse(g, rnd, hx, base, hw, hh, { lit: isLit, windows: hw > 60 ? 2 : 1, spill: isLit ? 0.9 : 0.25, chimneyAt: side < 0 ? 0.2 : 0.7 });
    houses.push({ name, x: hx, y: base - hh, w: hw, h: hh, base, lit: isLit });
  });
  const lane = { houses };
  // the bakery's front: pink wall under a thick snow roof, with the big window in it
  const wallTop = win.wallTop;
  const wall = rectPath(-10, wallTop, W + 20, H - wallTop + 10, 0);
  candy(g, wall, { light: PAL.pink[0], base: PAL.pink[1], dark: PAL.pink[2], rim: 'rgba(255,255,255,.2)', bx: W * 0.5, by: wallTop, br: W * 0.8, gloss: 0.4 });
  g.save(); g.clip(wall);
  for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(158,42,92,.05)'; g.fillRect((i * W) / 40, wallTop, W / 40, H); }
  glow(g, W / 2, win.y + win.h / 2, W * 0.7, '255,180,90', 0.35);
  g.restore();
  dripCap(g, -10, wallTop + 2, W + 10, wallTop + 2, 26, rnd, PAL.snow, { up: 14, dripW: 40 });
  for (let bx2 = 10; bx2 < W; bx2 += 18) bead(g, bx2, wallTop + 44, 5.4);
  // the window: a big arched glass, mint frame, glowing
  const fr = 16;
  const rr = Math.min(70, win.w * 0.1);
  const frame = rectPath(win.x - fr, win.y - fr, win.w + fr * 2, win.h + fr * 2 + 8, rr + fr);
  windowSpill(g, win.x, win.y, win.w, win.h, 90, '255,160,70', 0.45);
  candy(g, frame, { light: PAL.mint[0], base: PAL.mint[1], dark: PAL.mint[2], rim: 'rgba(255,255,255,.3)', bx: win.x + win.w * 0.3, by: win.y, br: win.w * 0.6, gloss: 0.8 });
  const glass = rectPath(win.x, win.y, win.w, win.h, rr);
  g.save(); g.clip(glass);
  g.fillStyle = vgrad(g, win.y, win.y + win.h, [[0, '#FFD58A'], [0.5, '#FFB257'], [1, '#E8782A']]);
  g.fillRect(win.x, win.y, win.w, win.h);
  glow(g, win.x + win.w / 2, win.y + win.h * 0.75, win.w * 0.7, '255,244,210', 0.85);
  // back wall: faint candy stripes and dots, and a hanging lamp
  for (let sx2 = win.x; sx2 < win.x + win.w; sx2 += 44) { g.fillStyle = 'rgba(229,80,138,.10)'; g.fillRect(sx2, win.y, 22, win.h); }
  g.fillStyle = 'rgba(255,255,255,.07)';
  for (let yy = win.y + 14; yy < win.y + win.h; yy += 34) for (let xx = win.x + ((yy / 34) % 2) * 17; xx < win.x + win.w; xx += 34) { g.beginPath(); g.arc(xx, yy, 3, 0, 7); g.fill(); }
  [0.25, 0.75].forEach((t) => { const lx = win.x + win.w * t; g.strokeStyle = 'rgba(62,32,20,.6)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(lx, win.y); g.lineTo(lx, win.y + win.h * 0.1); g.stroke(); glow(g, lx, win.y + win.h * 0.13, 50, '255,250,225', 0.9); g.fillStyle = '#FFF6D6'; g.beginPath(); g.arc(lx, win.y + win.h * 0.13, 7, 0, 7); g.fill(); });
  // three shelves
  // two shelves on a phone on its side, where three would be too low to hold anything
  const shelves = (win.side ? [0.46, 0.92, 0.92] : [0.34, 0.62, 0.9]).map((f) => win.y + win.h * f);
  shelves.forEach((sy) => {
    const sh = rectPath(win.x - 2, sy, win.w + 4, 12, 3);
    candy(g, sh, { light: PAL.cocoa[0], base: PAL.cocoa[1], dark: PAL.cocoa[2], rim: 'rgba(255,200,150,.3)', bx: win.x + win.w / 2, by: sy, br: win.w * 0.5, gloss: 0.5 });
    g.fillStyle = 'rgba(40,16,6,.3)'; g.fillRect(win.x, sy + 12, win.w, 8);
    // a pink lace edge hanging from the shelf
    g.fillStyle = '#FFD0E2';
    for (let lx2 = win.x + 6; lx2 < win.x + win.w - 6; lx2 += 18) { g.beginPath(); g.arc(lx2 + 9, sy + 12, 8, 0, Math.PI); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.55)';
    for (let lx2 = win.x + 6; lx2 < win.x + win.w - 6; lx2 += 18) { g.beginPath(); g.arc(lx2 + 9, sy + 15, 2, 0, 7); g.fill(); }
  });
  const cush = rectPath(win.x + win.w * 0.8, shelves[2] - 22, win.w * 0.14, 26, 13);
  candy(g, cush, { light: PAL.pink[0], base: PAL.pink[1], dark: PAL.pink[2], rim: 'rgba(255,255,255,.3)', bx: win.x + win.w * 0.86, by: shelves[2] - 16, br: win.w * 0.1, gloss: 0.9 });
  bead(g, win.x + win.w * 0.8, shelves[2] - 9, 5, ['#FFE3A8', '#FFC46B', '#FF9E3F']);
  bead(g, win.x + win.w * 0.94, shelves[2] - 9, 5, ['#FFE3A8', '#FFC46B', '#FF9E3F']);
  g.fillStyle = 'rgba(255,255,255,.1)';
  g.beginPath(); g.moveTo(win.x + win.w * 0.08, win.y + win.h); g.lineTo(win.x + win.w * 0.3, win.y); g.lineTo(win.x + win.w * 0.38, win.y); g.lineTo(win.x + win.w * 0.16, win.y + win.h); g.fill();
  g.restore();
  // piped icing along the frame
  const per = [];
  const bx0 = win.x - fr * 0.4; const by0 = win.y - fr * 0.4; const bx1 = win.x + win.w + fr * 0.4; const by1 = win.y + win.h + fr * 0.4;
  for (let x = bx0 + rr; x < bx1 - rr; x += 22) { per.push([x, by0]); per.push([x, by1]); }
  for (let y = by0 + rr; y < by1 - rr; y += 22) { per.push([bx0, y]); per.push([bx1, y]); }
  per.forEach(([x, y]) => bead(g, x, y, 6));
  // mullion bars
  g.strokeStyle = PAL.mint[2]; g.lineWidth = 6;
  g.beginPath(); g.moveTo(win.x + win.w / 2, win.y); g.lineTo(win.x + win.w / 2, win.y + win.h); g.stroke();
  // the sill, with snow
  const sill = rectPath(win.x - fr - 14, win.y + win.h + fr, win.w + (fr + 14) * 2, 18, 8);
  candy(g, sill, { light: PAL.snow[0], base: PAL.snow[1], dark: PAL.snow[2], rim: 'rgba(255,255,255,0)', bx: win.x + win.w / 2, by: win.y + win.h, br: win.w * 0.6, gloss: 0.7 });
  // lamp post with the hook, right edge
  const lpx = win.side ? win.x + win.w + 30 : land ? W * 0.835 : W < 600 ? W * 0.975 : W * 0.815;
  lampPost(g, lpx, H - (o.ins?.bottom || 0) - 130, H * 0.5, { hook: true, glowR: 0.4 });
  // foreground snow
  const fy = H - (o.ins?.bottom || 0) - 128;
  const fg = new Path2D();
  fg.moveTo(-10, H + 10);
  for (let x = -10; x <= W + 10; x += 20) fg.lineTo(x, fy + 20 + Math.sin(x / 120 + 2) * 7);
  fg.lineTo(W + 10, H + 10); fg.closePath();
  g.save(); g.clip(fg);
  g.fillStyle = vgrad(g, fy, H, [[0, '#8FB0E6'], [0.4, '#5E86C8'], [1, '#2E4F96']]);
  g.fillRect(0, fy - 10, W, H);
  glow(g, W / 2, fy + 20, W * 0.5, '255,170,80', 0.4);
  for (let i = 0; i < 260; i++) { g.fillStyle = rgba('#FFFFFF', rnd.range(0.2, 0.85)); g.fillRect(rnd() * W, fy + rnd() * (H - fy), rnd.range(1, 2.4), rnd.range(1, 1.6)); }
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.8; g.beginPath();
  for (let x = -10; x <= W + 10; x += 20) { const y = fy + 20 + Math.sin(x / 120 + 2) * 7; x === -10 ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.stroke();
  grain(g, W, H, 0.05);
  return {
    anchors: { win, shelves, houses: lane.houses, lamp: { x: lpx, y: H - (o.ins?.bottom || 0) - 130 - H * 0.5 * 0.72 }, moon: mp, tristan: { x: hx + W * 0.02, y: horizon - 44, w: tw, h: 34 }, audrey: audreySlot(W, H, o.ins || {}, land), cushion: { x: win.x + win.w * 0.86, y: shelves[2] - 4 } },
    fx: { flakes: 110, glows: [{ x: win.x + win.w / 2, y: win.y + win.h / 2, r: win.w * 0.55 }], twinkle: [] },
  };
}

// ---------- the studio and the book: the pastry counter at night ----------
export function drawStudio(g, W, H, o = {}) {
  const land = W >= H;
  const rnd = rng(51);
  const top = land ? H * 0.5 : H * 0.42;
  wall(g, W, H, 0, top + 4, { stops: [[0, '#1B2D66'], [1, '#0C1633']], tile: 0.1 });
  const win = land ? { x: W * 0.64, y: H * 0.1, w: W * 0.28, h: H * 0.26 } : { x: W * 0.52, y: H * 0.15, w: W * 0.4, h: H * 0.17 };
  windowView(g, rnd, win.x, win.y, win.w, win.h, { sky: ['#0C1633', '#1E3470', '#4A74B8'], frost: 44, lit: true, lamp: false });
  // a shelf with jars and a hanging lamp
  jarsOn(g, land ? W * 0.06 : W * 0.04, land ? H * 0.2 : H * 0.28, land ? W * 0.3 : W * 0.4, rnd);
  const lx = land ? W * 0.34 : W * 0.5;
  g.strokeStyle = '#22100A'; g.lineWidth = 3; g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, top * 0.36); g.stroke();
  const shade = polyPath([[lx - 40, top * 0.36 + 30], [lx - 14, top * 0.36], [lx + 14, top * 0.36], [lx + 40, top * 0.36 + 30]]);
  candy(g, shade, { light: PAL.gold[0], base: PAL.gold[1], dark: PAL.gold[2], rim: 'rgba(255,255,255,.3)', bx: lx, by: top * 0.36, br: 44, gloss: 0.9 });
  glow(g, lx, top * 0.36 + 30, W * 0.34, '255,196,107', 0.5);
  counter(g, W, H, top, { lampX: land ? W * 0.34 : W * 0.5, lamp: '#FFC46B', seed: 14, props: false });
  grain(g, W, H, 0.05);
  return { anchors: { counterTop: top, stool: { x: land ? W * 0.08 : W * 0.1, y: top + 4 } }, fx: { flakes: 90, glows: [], twinkle: [] } };
}
export function drawBook(g, W, H, o = {}) {
  const land = W >= H;
  const rnd = rng(61);
  const top = land ? H * 0.22 : H * 0.18;
  wall(g, W, H, 0, top + 4, { stops: [[0, '#1B2D66'], [1, '#0C1633']], tile: 0.0 });
  stars(g, W, H, rnd, 40, top * 0.9);
  jarsOn(g, W * 0.06, top - 26, W * 0.4, rnd);
  jarsOn(g, W * 0.56, top - 26, W * 0.34, rnd);
  glow(g, W * 0.5, top, W * 0.5, '255,196,107', 0.25);
  counter(g, W, H, top, { lampX: W * 0.5, lamp: '#FFC46B', seed: 22, props: false });
  // a candle on the counter
  const cx = W * (land ? 0.93 : 0.9); const cy = top + (land ? 90 : 70);
  glow(g, cx, cy - 36, 90, '255,196,107', 0.5);
  const cd = rectPath(cx - 12, cy - 30, 24, 44, 4);
  candy(g, cd, { light: PAL.cream[0], base: PAL.cream[1], dark: PAL.cream[2], rim: 'rgba(0,0,0,0)', bx: cx, by: cy - 10, br: 30, gloss: 0.8 });
  g.fillStyle = '#FFC46B'; g.beginPath(); g.ellipse(cx, cy - 40, 5, 11, 0, 0, 7); g.fill(); g.fillStyle = '#FFF6D6'; g.beginPath(); g.ellipse(cx, cy - 37, 2.4, 6, 0, 0, 7); g.fill();
  grain(g, W, H, 0.05);
  return { anchors: { counterTop: top }, fx: { flakes: 60, glows: [{ x: cx, y: cy - 38, r: 90 }], twinkle: [] } };
}
