// Biscuit the cat: cocoa-brown, a milk-chocolate patch over one eye, a mint collar with a gold bell.
import { PAL } from './palette.js';
import { candy, spec, contact, ellipsePath, polyPath } from './candy.js';

const COCOA = ['#B0714A', '#6B3C25', '#3E2014'];
const CHOC = ['#8A5636', '#4C2A19', '#2A140B'];

function glossy(g, path, ramp, cx, cy, r, gloss = 1, rim = 'rgba(255,200,150,.32)') {
  candy(g, path, { light: ramp[0], base: ramp[1], dark: ramp[2], rim, bx: cx, by: cy, br: r, gloss });
}

function ear(s, x, tilt = 0) {
  const k = x < 0 ? -1 : 1;
  const p = new Path2D();
  p.moveTo(x - 0.1 * s, -0.84 * s);
  p.quadraticCurveTo(x - 0.1 * s + k * 0.0 * s, -1.0 * s, x + k * 0.05 * s + tilt, -1.07 * s);
  p.quadraticCurveTo(x + 0.1 * s + k * 0.03 * s, -1.0 * s, x + 0.1 * s, -0.84 * s);
  p.closePath();
  return p;
}

/** s = height of the sitting cat in px, (0,0) = middle of its bottom. st: { mode, t, blink, tail, paw, twitch, eyes } */
export function drawBiscuit(g, s, st = {}) {
  const t = st.t || 0;
  const mode = st.mode || 'idle';
  g.save();
  contact(g, 0, 0, 0.52 * s, 0.07 * s, 'rgba(8,16,40,.5)');
  if (mode === 'asleep') return drawSleeping(g, s, st, t);
  const tail = (st.tail ?? 1) * Math.sin(t * 1.9);
  // tail behind the body
  g.lineCap = 'round';
  const tx = 0.34 * s;
  const tp = () => {
    g.beginPath();
    g.moveTo(tx, -0.08 * s);
    g.bezierCurveTo(tx + 0.28 * s, -0.04 * s, tx + 0.3 * s + tail * 0.05 * s, -0.4 * s, tx + 0.18 * s + tail * 0.12 * s, -0.55 * s + Math.abs(tail) * 0.04 * s);
  };
  g.strokeStyle = COCOA[2]; g.lineWidth = 0.13 * s; tp(); g.stroke();
  g.strokeStyle = COCOA[1]; g.lineWidth = 0.1 * s; tp(); g.stroke();
  g.strokeStyle = 'rgba(255,200,150,.35)'; g.lineWidth = 0.025 * s; g.save(); g.translate(-0.02 * s, -0.025 * s); tp(); g.stroke(); g.restore();
  // body and haunches
  const body = ellipsePath(0, -0.3 * s, 0.33 * s, 0.3 * s);
  glossy(g, body, COCOA, -0.08 * s, -0.4 * s, 0.5 * s, 1);
  [-1, 1].forEach((k) => {
    const h = ellipsePath(k * 0.24 * s, -0.15 * s, 0.13 * s, 0.14 * s);
    glossy(g, h, COCOA, k * 0.22 * s, -0.2 * s, 0.2 * s, 0.7);
  });
  // belly lighter patch
  const belly = ellipsePath(0, -0.28 * s, 0.17 * s, 0.22 * s);
  glossy(g, belly, ['#D79A6C', '#A86A45', '#6B3C25'], -0.02 * s, -0.34 * s, 0.25 * s, 0.7, 'rgba(0,0,0,0)');
  // front paws
  const lift = st.paw || 0;
  [-1, 1].forEach((k) => {
    const raised = k === 1 && lift > 0;
    const px = k * 0.11 * s + (raised ? 0.2 * s * lift : 0);
    const py = raised ? -0.07 * s - 0.36 * s * lift : -0.05 * s;
    const leg = new Path2D();
    leg.ellipse(px * 0.7 + k * 0.02 * s, (py - 0.14 * s) * 0.9, 0.055 * s, 0.17 * s * (raised ? 0.9 : 1), raised ? 0.5 * lift : 0, 0, 7);
    glossy(g, leg, COCOA, px, py - 0.1 * s, 0.2 * s, 0.7);
    const paw = ellipsePath(px, py, 0.065 * s, 0.045 * s);
    glossy(g, paw, ['#C98E64', '#8F5A38', '#4C2A19'], px, py, 0.07 * s, 0.9);
  });
  // collar and bell
  const collar = new Path2D();
  collar.moveTo(-0.2 * s, -0.43 * s);
  collar.quadraticCurveTo(0, -0.35 * s, 0.2 * s, -0.43 * s);
  collar.lineTo(0.19 * s, -0.48 * s);
  collar.quadraticCurveTo(0, -0.4 * s, -0.19 * s, -0.48 * s);
  collar.closePath();
  glossy(g, collar, PAL.mint, 0, -0.5 * s, 0.25 * s, 1, 'rgba(255,255,255,.3)');
  const bellSway = Math.sin(t * 3) * 0.01 * s;
  const bell = ellipsePath(bellSway, -0.365 * s, 0.045 * s, 0.045 * s);
  glossy(g, bell, PAL.gold, bellSway, -0.37 * s, 0.06 * s, 1.2, 'rgba(255,255,255,.3)');
  g.strokeStyle = PAL.gold[3]; g.lineWidth = 0.008 * s;
  g.beginPath(); g.moveTo(bellSway - 0.04 * s, -0.365 * s); g.lineTo(bellSway + 0.04 * s, -0.365 * s); g.stroke();

  // head
  g.save();
  g.translate(0, -0.62 * s);
  g.rotate(st.tilt || 0);
  g.translate(0, 0.62 * s);
  g.translate(0, -0.06 * s);
  const twitch = st.twitch ? Math.sin(t * 40) * 0.015 * s : 0;
  [-1, 1].forEach((k) => {
    const e = ear(s, k * 0.17 * s, k === -1 ? twitch : 0);
    glossy(g, e, COCOA, k * 0.17 * s, -0.95 * s, 0.2 * s, 0.7);
    const inner = new Path2D();
    const ix = k * 0.17 * s;
    inner.moveTo(ix - 0.06 * s, -0.86 * s);
    inner.quadraticCurveTo(ix - 0.06 * s, -0.97 * s, ix + k * 0.04 * s, -1.01 * s);
    inner.quadraticCurveTo(ix + 0.07 * s + k * 0.02 * s, -0.96 * s, ix + 0.06 * s, -0.86 * s);
    inner.closePath();
    glossy(g, inner, PAL.pink, ix, -0.93 * s, 0.1 * s, 0.4, 'rgba(0,0,0,0)');
  });
  const head = ellipsePath(0, -0.62 * s, 0.3 * s, 0.26 * s);
  glossy(g, head, COCOA, -0.08 * s, -0.72 * s, 0.4 * s, 1.1);
  // muzzle
  const muz = ellipsePath(0, -0.55 * s, 0.14 * s, 0.1 * s);
  glossy(g, muz, ['#E2B08A', '#B67C55', '#7A4A2C'], -0.02 * s, -0.58 * s, 0.17 * s, 0.7, 'rgba(0,0,0,0)');
  // the milk-chocolate patch over one eye
  g.save();
  g.clip(head);
  const patch = ellipsePath(-0.115 * s, -0.66 * s, 0.13 * s, 0.14 * s, -0.3);
  glossy(g, patch, CHOC, -0.12 * s, -0.7 * s, 0.16 * s, 0.6, 'rgba(0,0,0,0)');
  g.restore();
  // eyes
  const eyes = st.eyes || 'open';
  const blink = st.blink || 0;
  [-1, 1].forEach((k) => {
    const ex = k * 0.115 * s;
    const ey = -0.65 * s;
    if (eyes === 'closed' || eyes === 'happy' || blink > 0.6) {
      g.strokeStyle = '#1B0D07'; g.lineWidth = 0.02 * s; g.lineCap = 'round';
      g.beginPath();
      if (eyes === 'happy') g.arc(ex, ey + 0.02 * s, 0.04 * s, Math.PI * 1.1, Math.PI * 1.9);
      else g.arc(ex, ey - 0.02 * s, 0.04 * s, Math.PI * 0.15, Math.PI * 0.85);
      g.stroke();
    } else {
      const e = ellipsePath(ex, ey, 0.04 * s, 0.05 * s);
      g.fillStyle = '#C9E8A8';
      g.fill(e);
      g.fillStyle = '#1B0D07';
      g.beginPath(); g.ellipse(ex, ey, 0.016 * s, 0.04 * s, 0, 0, 7); g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(ex - 0.013 * s, ey - 0.02 * s, 0.011 * s, 0, 7); g.fill();
    }
  });
  // nose and mouth
  const nose = polyPath([[-0.03 * s, -0.575 * s], [0.03 * s, -0.575 * s], [0, -0.54 * s]]);
  glossy(g, nose, PAL.pink, 0, -0.56 * s, 0.05 * s, 1, 'rgba(0,0,0,0)');
  g.strokeStyle = '#2A140B'; g.lineWidth = 0.01 * s; g.lineCap = 'round';
  g.beginPath();
  if (eyes === 'happy') { g.moveTo(-0.045 * s, -0.51 * s); g.quadraticCurveTo(0, -0.46 * s, 0.045 * s, -0.51 * s); }
  else { g.moveTo(0, -0.54 * s); g.lineTo(0, -0.52 * s); g.moveTo(-0.04 * s, -0.505 * s); g.quadraticCurveTo(-0.02 * s, -0.49 * s, 0, -0.52 * s); g.quadraticCurveTo(0.02 * s, -0.49 * s, 0.04 * s, -0.505 * s); }
  g.stroke();
  // whiskers
  g.strokeStyle = 'rgba(255,240,220,.6)'; g.lineWidth = 0.006 * s;
  [-1, 1].forEach((k) => [-0.02, 0.02].forEach((dy) => { g.beginPath(); g.moveTo(k * 0.1 * s, -0.54 * s + dy * s); g.lineTo(k * 0.27 * s, -0.55 * s + dy * 3 * s); g.stroke(); }));
  spec(g, -0.1 * s, -0.8 * s, 0.07 * s, 0.025 * s, -0.4);
  g.restore();
  g.restore();
}

function drawSleeping(g, s, st, t) {
  const breathe = 1 + Math.sin(t * 1.4) * 0.018;
  g.save();
  g.scale(1, breathe);
  const body = ellipsePath(0, -0.24 * s, 0.5 * s, 0.26 * s);
  glossy(g, body, COCOA, -0.1 * s, -0.36 * s, 0.6 * s, 1);
  // tail wrapped around the front
  g.lineCap = 'round';
  g.strokeStyle = COCOA[2]; g.lineWidth = 0.12 * s;
  g.beginPath(); g.moveTo(0.4 * s, -0.12 * s); g.bezierCurveTo(0.3 * s, 0.0, -0.1 * s, 0.02 * s, -0.36 * s, -0.08 * s); g.stroke();
  g.strokeStyle = COCOA[1]; g.lineWidth = 0.09 * s;
  g.beginPath(); g.moveTo(0.4 * s, -0.12 * s); g.bezierCurveTo(0.3 * s, 0.0, -0.1 * s, 0.02 * s, -0.36 * s, -0.08 * s); g.stroke();
  // head resting on paws
  const head = ellipsePath(-0.22 * s, -0.3 * s, 0.23 * s, 0.2 * s);
  glossy(g, head, COCOA, -0.28 * s, -0.38 * s, 0.3 * s, 1.1);
  [-1, 1].forEach((k) => {
    const e = new Path2D();
    const ex = -0.22 * s + k * 0.15 * s;
    e.moveTo(ex - 0.07 * s, -0.42 * s); e.lineTo(ex + k * 0.0, -0.58 * s); e.lineTo(ex + 0.07 * s, -0.42 * s); e.closePath();
    glossy(g, e, COCOA, ex, -0.5 * s, 0.12 * s, 0.6);
  });
  const patch = ellipsePath(-0.3 * s, -0.33 * s, 0.09 * s, 0.1 * s);
  g.save(); g.clip(head); glossy(g, patch, CHOC, -0.3 * s, -0.35 * s, 0.12 * s, 0.5, 'rgba(0,0,0,0)'); g.restore();
  g.strokeStyle = '#1B0D07'; g.lineWidth = 0.016 * s; g.lineCap = 'round';
  [-0.3, -0.14].forEach((ex) => { g.beginPath(); g.arc(ex * s, -0.31 * s, 0.032 * s, Math.PI * 0.1, Math.PI * 0.9); g.stroke(); });
  const nose = polyPath([[-0.245 * s, -0.27 * s], [-0.195 * s, -0.27 * s], [-0.22 * s, -0.245 * s]]);
  glossy(g, nose, PAL.pink, -0.22 * s, -0.26 * s, 0.04 * s, 1, 'rgba(0,0,0,0)');
  const paw = ellipsePath(-0.08 * s, -0.12 * s, 0.1 * s, 0.05 * s);
  glossy(g, paw, ['#C98E64', '#8F5A38', '#4C2A19'], -0.08 * s, -0.12 * s, 0.1 * s, 0.9);
  const collar = new Path2D(); collar.ellipse(-0.05 * s, -0.2 * s, 0.03 * s, 0.1 * s, 0.3, 0, 7);
  glossy(g, collar, PAL.mint, -0.05 * s, -0.2 * s, 0.1 * s, 1, 'rgba(0,0,0,0)');
  g.restore();
  // z curls drift up
  g.strokeStyle = 'rgba(232,243,255,.85)'; g.lineWidth = 0.02 * s; g.lineJoin = 'round';
  [0, 1, 2].forEach((i) => {
    const ph = ((t * 0.35 + i / 3) % 1);
    const zx = 0.12 * s + ph * 0.16 * s + i * 0.04 * s;
    const zy = -0.55 * s - ph * 0.38 * s;
    const zs = (0.04 + i * 0.012) * s;
    g.globalAlpha = Math.sin(ph * Math.PI) * 0.9;
    g.beginPath(); g.moveTo(zx - zs, zy - zs); g.lineTo(zx + zs, zy - zs); g.lineTo(zx - zs, zy + zs); g.lineTo(zx + zs, zy + zs); g.stroke();
  });
  g.globalAlpha = 1;
  g.restore();
}
