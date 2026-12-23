// Fondant figurines (DESIGN 6.5): glossy bell-shaped people with real hands, drawn in code.
// Everything is measured in units of the figure height H; the origin is the middle of the feet.
import { PAL, CRUMB, rgba, mix, lighten, darken, rampOf } from './palette.js';
import { candy, spec, contact, ellipsePath, polyPath } from './candy.js';
import { CAST, SKIN } from '../../../cast.js';

const SIZE = { audrey: 1, mommy: 1.38, daddy: 1.38, hugh: 0.86, olivia: 0.92, luke: 1.05, mia: 1.05, bella: 1.02, tristan: 1 };
export const sizeOf = (id) => SIZE[id] ?? 1;

const HAIR_RAMP = (c) => [lighten(c, 0.28), c, darken(c, 0.38)];

/** Costume per person (DESIGN 6.5). Ramps are from the palette. */
const LOOK = {
  audrey: { coat: PAL.mint, apron: PAL.pink, hat: 'paper', hatRamp: PAL.snow, boots: PAL.cherry, mitt: PAL.mint, hand: 'mitten' },
  mommy: { coat: PAL.mint, scarf: PAL.cherry, hat: 'bobble', hatRamp: PAL.pink, boots: PAL.cocoa, mitt: PAL.cherry, hand: 'glove' },
  daddy: { coat: PAL.cocoa, scarf: PAL.mint, scarf2: PAL.pink, hat: 'beanie', hatRamp: PAL.berry, boots: PAL.cocoa, mitt: PAL.cocoa, hand: 'mitten', bigHands: true },
  hugh: { coat: PAL.berry, hat: 'tassel', hatRamp: PAL.pink, stripe: PAL.snow, boots: PAL.cocoa, mitt: PAL.mint, bigMitt: true, hand: 'mitten' },
  olivia: { coat: PAL.pink, cape: PAL.berry, hat: 'muffs', hatRamp: PAL.mint, boots: PAL.cherry, mitt: PAL.snow, hand: 'glove' },
  bella: { coat: PAL.cocoa, scarf: PAL.cherry, longScarf: true, hat: 'flatcap', hatRamp: PAL.pink, boots: PAL.cocoa, hand: 'bare' },
  luke: { coat: PAL.cocoa, hat: 'none', hood: true, boots: PAL.cocoa, bare: true, hand: 'bare' },
  mia: { coat: PAL.mint, hat: 'pompom', hatRamp: PAL.pink, boots: PAL.cherry, mitt: PAL.pink, ink: true, hand: 'mitten' },
  tristan: { coat: PAL.berry, hat: 'none', boots: PAL.cocoa, mitt: PAL.snow, hand: 'glove' },
};

/** Poses are hand targets (in H units from the feet) plus the face. */
export const POSES = {
  idle: { lh: [-0.185, -0.235], rh: [0.185, -0.235], head: 0, lean: 0, mouth: 'smile', eyes: 'open' },
  glad: { lh: [-0.27, -0.9], rh: [0.27, -0.9], head: 0, lean: 0, mouth: 'open', eyes: 'happy', hops: 2 },
  thinking: { lh: [-0.06, -0.37], rh: [0.06, -0.595], head: 0.14, lean: 0, mouth: 'o', eyes: 'up' },
  waiting: { lh: [-0.09, -0.4], rh: [0.09, -0.4], head: 0.04, lean: 0, mouth: 'flat', eyes: 'open' },
  carry: { lh: [-0.13, -0.37], rh: [0.13, -0.37], head: 0, lean: 0, mouth: 'smile', eyes: 'open' },
  point: { lh: [-0.2, -0.34], rh: [0.4, -0.56], head: -0.05, lean: 0, mouth: 'smile', eyes: 'open' },
  work: { lh: [-0.16, -0.27], rh: [0.16, -0.27], head: -0.07, lean: 0.12, mouth: 'smile', eyes: 'open' },
  wave: { lh: [-0.2, -0.3], rh: [0.29, -0.86], head: 0.06, lean: 0, mouth: 'open', eyes: 'happy' },
};

/** Face geometry per person: eye spacing and size, brow slant and weight, nose, lashes, freckles, head width. */
const FACE = {
  audrey: { es: 0.066, er: 1.08, bw: 0.010, tilt: 0.0, arch: 1.0, nose: 'dot', lash: true, mouth: 1.0, hw: 1.0 },
  mommy: { es: 0.07, er: 0.95, bw: 0.010, tilt: 0.05, arch: 1.35, nose: 'button', lash: true, mouth: 1.1, hw: 0.95 },
  daddy: { es: 0.078, er: 0.88, bw: 0.019, tilt: -0.14, arch: 0.7, nose: 'big', stubble: true, mouth: 1.2, hw: 1.08 },
  hugh: { es: 0.062, er: 1.2, bw: 0.009, tilt: 0.08, arch: 1.1, nose: 'dot', freckles: true, mouth: 0.9, hw: 1.0 },
  olivia: { es: 0.067, er: 1.0, bw: 0.008, tilt: 0.1, arch: 1.0, nose: 'dot', lash: true, mouth: 0.85, hw: 0.98 },
  bella: { es: 0.073, er: 0.9, bw: 0.012, tilt: -0.03, arch: 0.8, nose: 'button', lash: true, mouth: 1.0, hw: 1.02 },
  luke: { es: 0.075, er: 1.0, bw: 0.017, tilt: -0.08, arch: 0.8, nose: 'long', mouth: 1.05, hw: 1.04 },
  mia: { es: 0.07, er: 1.0, bw: 0.010, tilt: 0.0, arch: 1.5, nose: 'dot', lash: true, mouth: 1.25, hw: 0.99 },
  tristan: { es: 0.074, er: 0.95, bw: 0.013, tilt: -0.05, arch: 0.9, nose: 'big', mouth: 0.95, hw: 1.0 },
};

const L1 = 0.155;
const L2 = 0.155;
const SHOULDER_Y = -0.535;
const SHOULDER_X = 0.115;

function capsule(x0, y0, x1, y1, w) {
  const p = new Path2D();
  const a = Math.atan2(y1 - y0, x1 - x0);
  p.arc(x0, y0, w / 2, a + Math.PI / 2, a + Math.PI * 1.5);
  p.arc(x1, y1, w / 2, a - Math.PI / 2, a + Math.PI / 2);
  p.closePath();
  return p;
}

/** A limb that narrows from width w0 at (x0,y0) to w1 at (x1,y1). */
function taper(x0, y0, x1, y1, w0, w1) {
  const p = new Path2D();
  const a = Math.atan2(y1 - y0, x1 - x0);
  const nx = -Math.sin(a);
  const ny = Math.cos(a);
  p.moveTo(x0 + (nx * w0) / 2, y0 + (ny * w0) / 2);
  p.lineTo(x1 + (nx * w1) / 2, y1 + (ny * w1) / 2);
  p.arc(x1, y1, w1 / 2, a + Math.PI / 2, a - Math.PI / 2, true);
  p.lineTo(x0 - (nx * w0) / 2, y0 - (ny * w0) / 2);
  p.arc(x0, y0, w0 / 2, a - Math.PI / 2, a + Math.PI / 2, true);
  p.closePath();
  return p;
}

/** One smooth sleeve from shoulder S through elbow E to wrist T, narrowing from w0 to w1 (no joint line). */
function sleeve(sx, sy, ex, ey, tx, ty, w0, w1) {
  const cx = 2 * ex - (sx + tx) / 2;
  const cy = 2 * ey - (sy + ty) / 2;
  const N = 16;
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const x = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cx + t * t * tx;
    const y = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * cy + t * t * ty;
    const dx = 2 * (1 - t) * (cx - sx) + 2 * t * (tx - cx);
    const dy = 2 * (1 - t) * (cy - sy) + 2 * t * (ty - cy);
    const d = Math.hypot(dx, dy) || 1;
    pts.push({ x, y, nx: -dy / d, ny: dx / d, w: (w0 + (w1 - w0) * t) / 2 });
  }
  const p = new Path2D();
  pts.forEach((q, i) => (i ? p.lineTo(q.x + q.nx * q.w, q.y + q.ny * q.w) : p.moveTo(q.x + q.nx * q.w, q.y + q.ny * q.w)));
  const e = pts[N];
  const a1 = Math.atan2(e.ny, e.nx);
  p.arc(e.x, e.y, e.w, a1, a1 - Math.PI, true);
  for (let i = N; i >= 0; i--) { const q = pts[i]; p.lineTo(q.x - q.nx * q.w, q.y - q.ny * q.w); }
  const b = pts[0];
  const a0 = Math.atan2(-b.ny, -b.nx);
  p.arc(b.x, b.y, b.w, a0, a0 - Math.PI, true);
  p.closePath();
  return p;
}

const BARE = ['#FFD0C0', '#F4A090', '#D9786A'];
/**
 * A hand at the wrist (hx,hy), pointing along `ang`: a mitten (one lobe and a thumb), a glove (palm, three
 * fingers and a thumb) or a bare hand. Sizes are in H units.
 */
function drawHand(g, H, hx, hy, ang, s, look, kind) {
  const big = look.bigMitt ? 1.25 : look.bigHands ? 1.12 : 1;
  const ramp = kind === 'bare' ? BARE : look.mitt || PAL.snow;
  const ts = Math.sin(ang) * s >= 0 ? 1 : -1;
  g.save();
  g.translate(hx * H, hy * H);
  g.rotate(ang);
  const u = H * big;
  const fill = (path, gl = 0.9) => glossy(g, path, ramp, 0.03 * u, 0, 0.1 * u, gl, 'rgba(255,255,255,.18)');
  if (kind === 'mitten') {
    const thumb = capsule(0.035 * u, ts * 0.03 * u, 0.062 * u, ts * 0.07 * u, 0.03 * u);
    fill(thumb, 0.7);
    const lobe = new Path2D();
    lobe.ellipse(0.058 * u, 0, 0.066 * u, 0.047 * u, 0, 0, Math.PI * 2);
    fill(lobe, 1);
    // a stitched cuff line
    g.strokeStyle = rgba(ramp[2], 0.55);
    g.lineWidth = 0.007 * u;
    g.beginPath();
    g.moveTo(0.1 * u, -0.026 * u);
    g.lineTo(0.12 * u, 0.0);
    g.lineTo(0.1 * u, 0.026 * u);
    g.stroke();
    spec(g, 0.05 * u, -0.02 * u, 0.02 * u, 0.01 * u, -0.5);
  } else {
    const fingers = [[-0.3, 0.05], [0, 0.057], [0.3, 0.05]];
    fingers.forEach(([da, len]) => {
      const c = capsule(0.07 * u, da * 0.055 * u, 0.07 * u + Math.cos(da) * len * u, da * 0.055 * u + Math.sin(da) * len * u, 0.026 * u);
      fill(c, 0.7);
    });
    const thumb = capsule(0.03 * u, ts * 0.03 * u, 0.055 * u, ts * 0.075 * u, 0.03 * u);
    fill(thumb, 0.7);
    const palm = new Path2D();
    palm.ellipse(0.04 * u, 0, 0.05 * u, 0.047 * u, 0, 0, Math.PI * 2);
    fill(palm, 1);
    spec(g, 0.03 * u, -0.022 * u, 0.02 * u, 0.01 * u, -0.5);
  }
  g.restore();
}

/** Two-bone arm: shoulder S to hand T, elbow bends downward and outward. */
function elbowOf(sx, sy, tx, ty, side) {
  let dx = tx - sx;
  let dy = ty - sy;
  let d = Math.hypot(dx, dy);
  const max = L1 + L2 - 0.004;
  if (d > max) { tx = sx + (dx / d) * max; ty = sy + (dy / d) * max; dx = tx - sx; dy = ty - sy; d = max; }
  const min = 0.05;
  if (d < min) d = min;
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const mx = sx + (dx / d) * a;
  const my = sy + (dy / d) * a;
  const px = -dy / d;
  const py = dx / d;
  // choose the perpendicular that points down / outward
  const s1 = [mx + px * h, my + py * h];
  const s2 = [mx - px * h, my - py * h];
  const score = (e) => e[1] * 1.0 + (e[0] * side) * 0.6;
  const e = score(s1) > score(s2) ? s1 : s2;
  return { ex: e[0], ey: e[1], hx: tx, hy: ty };
}

function bell(H, flare = 1) {
  // a bell narrowing to the shoulders
  const p = new Path2D();
  const hem = -0.115 * H;
  const top = -0.575 * H;
  const bw = 0.235 * H * flare;
  const sw = 0.125 * H;
  p.moveTo(-sw, top);
  p.bezierCurveTo(-sw * 1.05, top + 0.12 * H, -bw * 0.98, hem - 0.12 * H, -bw, hem);
  p.quadraticCurveTo(0, hem + 0.07 * H, bw, hem);
  p.bezierCurveTo(bw * 0.98, hem - 0.12 * H, sw * 1.05, top + 0.12 * H, sw, top);
  p.quadraticCurveTo(0, top - 0.04 * H, -sw, top);
  p.closePath();
  return p;
}

function glossy(g, path, ramp, cx, cy, r, gloss = 1, rim = 'rgba(255,214,160,.38)') {
  candy(g, path, { light: ramp[0], base: ramp[1], dark: ramp[2], rim, bx: cx, by: cy, br: r, gloss });
}

function hairPaths(id, H, look) {
  const c = CAST[id];
  const hy = -0.745 * H;
  const rx = 0.195 * H;
  const ry = 0.178 * H;
  const out = { back: null, front: null, extra: [] };
  const style = c.style;
  const top = new Path2D();
  top.moveTo(-rx * 1.02, hy + ry * 0.1);
  top.bezierCurveTo(-rx * 1.1, hy - ry * 1.2, rx * 1.1, hy - ry * 1.2, rx * 1.02, hy + ry * 0.1);
  // fringe edge going back across the forehead
  if (style === 'swept') {
    top.bezierCurveTo(rx * 0.7, hy - ry * 0.55, rx * 0.15, hy - ry * 0.42, -rx * 0.55, hy - ry * 0.1);
    top.bezierCurveTo(-rx * 0.85, hy - ry * 0.05, -rx * 0.95, hy + ry * 0.02, -rx * 1.02, hy + ry * 0.1);
  } else {
    top.bezierCurveTo(rx * 0.6, hy - ry * 0.45, -rx * 0.2, hy - ry * 0.52, -rx * 0.62, hy - ry * 0.18);
    top.bezierCurveTo(-rx * 0.8, hy - ry * 0.05, -rx * 0.92, hy + ry * 0.02, -rx * 1.02, hy + ry * 0.1);
  }
  top.closePath();
  out.front = top;
  const back = new Path2D();
  if (style === 'long') {
    back.moveTo(-rx * 1.06, hy - ry * 0.2);
    back.bezierCurveTo(-rx * 1.3, hy + ry * 1.5, -rx * 1.25, hy + ry * 3.2, -rx * 0.9, hy + ry * 3.4);
    back.quadraticCurveTo(0, hy + ry * 3.0, rx * 0.9, hy + ry * 3.4);
    back.bezierCurveTo(rx * 1.25, hy + ry * 3.2, rx * 1.3, hy + ry * 1.5, rx * 1.06, hy - ry * 0.2);
    back.closePath();
    out.back = back;
  } else if (style === 'ponytail') {
    // a swinging tail on her right side (viewer's right)
    const t = new Path2D();
    t.moveTo(rx * 0.7, hy - ry * 0.7);
    t.bezierCurveTo(rx * 1.7, hy - ry * 0.9, rx * 1.9, hy + ry * 1.2, rx * 1.35, hy + ry * 2.4);
    t.bezierCurveTo(rx * 1.2, hy + ry * 1.5, rx * 1.0, hy + ry * 0.4, rx * 0.8, hy);
    t.closePath();
    out.back = t;
  } else if (style === 'bun') {
    out.extra.push({ kind: 'bun', x: 0, y: hy - ry * 1.12, r: rx * 0.42 });
  } else if (style === 'short') {
    out.extra.push({ kind: 'cowlick', x: -rx * 0.1, y: hy - ry * 1.05 });
  }
  return out;
}

/**
 * Draw one figure. `st`: { hands: {l:[x,y], r:[x,y]}, head, lean, mouth, eyes, blink, hop, t, prop, look }.
 * (0,0) is the middle of the feet; the figure is H pixels tall.
 */
export function drawFigure(g, id, st, H, opts = {}) {
  const look = LOOK[id] || LOOK.audrey;
  const cast = CAST[id] || CAST.audrey;
  const hop = (st.hop || 0) * H;
  const breath = 1 + Math.sin((st.t || 0) * 1.6) * 0.012;
  g.save();
  g.translate(0, hop);
  if (opts.shadow !== false) contact(g, 0, 0, 0.26 * H, 0.05 * H, 'rgba(8,16,40,.5)');
  // body leans from the feet
  g.save();
  g.rotate((st.lean || 0) * 0.5);
  g.scale(1, breath);

  const hair = hairPaths(id, H, look);
  const hairRamp = HAIR_RAMP(cast.hair);
  const headY = -0.745 * H;

  // hair behind head and body
  if (hair.back) {
    g.save();
    g.translate(0, 0);
    glossy(g, hair.back, hairRamp, 0, headY, 0.3 * H, 1.2, rgba(hairRamp[0], 0.4));
    g.restore();
  }
  // blanket cape (Olivia) behind the arms
  if (look.cape) {
    const cape = new Path2D();
    cape.moveTo(-0.14 * H, -0.57 * H);
    cape.bezierCurveTo(-0.3 * H, -0.4 * H, -0.3 * H, -0.2 * H, -0.27 * H, -0.08 * H);
    cape.quadraticCurveTo(0, -0.02 * H, 0.27 * H, -0.08 * H);
    cape.bezierCurveTo(0.3 * H, -0.2 * H, 0.3 * H, -0.4 * H, 0.14 * H, -0.57 * H);
    cape.closePath();
    glossy(g, cape, look.cape, -0.05 * H, -0.4 * H, 0.35 * H, 0.9);
  }
  // legs and boots
  [-1, 1].forEach((s) => {
    const leg = capsule(s * 0.075 * H, -0.14 * H, s * 0.075 * H, -0.05 * H, 0.085 * H);
    glossy(g, leg, PAL.ink, s * 0.075 * H, -0.1 * H, 0.1 * H, 0.4, 'rgba(0,0,0,0)');
    const boot = ellipsePath(s * 0.08 * H, -0.03 * H, 0.062 * H, 0.04 * H);
    glossy(g, boot, look.boots || PAL.cocoa, s * 0.08 * H, -0.035 * H, 0.07 * H, 0.9);
    spec(g, s * 0.068 * H, -0.045 * H, 0.014 * H, 0.008 * H, -0.4);
  });
  // coat
  const coat = bell(H, look.bigCoat ? 1.1 : 1);
  glossy(g, coat, look.coat, -0.06 * H, -0.42 * H, 0.38 * H, 1);
  // hem trim
  g.save();
  g.clip(coat);
  const trimRamp = look.apron ? PAL.cherry : look.coat;
  const hemBand = new Path2D();
  hemBand.moveTo(-0.3 * H, -0.2 * H);
  hemBand.quadraticCurveTo(0, -0.16 * H, 0.3 * H, -0.2 * H);
  hemBand.lineTo(0.3 * H, 0.0);
  hemBand.lineTo(-0.3 * H, 0.0);
  hemBand.closePath();
  if (!look.apron) { g.fillStyle = rgba(darken(look.coat[1], 0.35), 0.35); g.fill(hemBand); }
  g.restore();
  // apron (Audrey): pink with cherry piping
  if (look.apron) {
    const ap = new Path2D();
    ap.moveTo(-0.085 * H, -0.5 * H);
    ap.lineTo(0.085 * H, -0.5 * H);
    ap.bezierCurveTo(0.12 * H, -0.36 * H, 0.18 * H, -0.24 * H, 0.2 * H, -0.12 * H);
    ap.quadraticCurveTo(0, -0.07 * H, -0.2 * H, -0.12 * H);
    ap.bezierCurveTo(-0.18 * H, -0.24 * H, -0.12 * H, -0.36 * H, -0.085 * H, -0.5 * H);
    ap.closePath();
    glossy(g, ap, look.apron, -0.03 * H, -0.32 * H, 0.26 * H, 1, 'rgba(255,255,255,.3)');
    g.save();
    g.clip(ap);
    g.strokeStyle = PAL.cherry[1];
    g.lineWidth = 0.014 * H;
    g.beginPath();
    g.moveTo(-0.22 * H, -0.1 * H);
    g.quadraticCurveTo(0, -0.055 * H, 0.22 * H, -0.1 * H);
    g.stroke();
    // a little pocket
    g.fillStyle = rgba(PAL.pink[2], 0.5);
    g.beginPath();
    g.roundRect ? g.roundRect(-0.06 * H, -0.3 * H, 0.12 * H, 0.08 * H, 0.02 * H) : g.rect(-0.06 * H, -0.3 * H, 0.12 * H, 0.08 * H);
    g.fill();
    g.restore();
    // apron straps
    g.strokeStyle = PAL.pink[1];
    g.lineWidth = 0.014 * H;
    g.beginPath();
    g.moveTo(-0.075 * H, -0.5 * H); g.lineTo(-0.06 * H, -0.575 * H);
    g.moveTo(0.075 * H, -0.5 * H); g.lineTo(0.06 * H, -0.575 * H);
    g.stroke();
  }
  // coat buttons
  if (!look.apron) {
    for (let i = 0; i < 3; i++) {
      const by = -0.46 * H + i * 0.095 * H;
      const b = ellipsePath(0.0, by, 0.014 * H, 0.014 * H);
      glossy(g, b, PAL.gold, 0, by, 0.02 * H, 1, 'rgba(0,0,0,0)');
    }
  }
  // hood bunched at the neck (Luke)
  if (look.hood) {
    const hood = new Path2D();
    hood.ellipse(0, -0.58 * H, 0.17 * H, 0.055 * H, 0, 0, Math.PI * 2);
    glossy(g, hood, look.coat, 0, -0.6 * H, 0.18 * H, 0.9);
  }
  // scarf
  if (look.scarf) {
    const sc = new Path2D();
    sc.ellipse(0, -0.585 * H, 0.15 * H, 0.05 * H, 0, 0, Math.PI * 2);
    glossy(g, sc, look.scarf, 0, -0.6 * H, 0.16 * H, 1);
    const tailLen = look.longScarf ? 0.34 : 0.2;
    const tail = new Path2D();
    const sw = Math.sin((st.t || 0) * 2.2) * 0.012 * H;
    tail.moveTo(0.04 * H, -0.57 * H);
    tail.lineTo(0.1 * H, -0.57 * H);
    tail.lineTo(0.12 * H + sw, (-0.57 + tailLen) * H);
    tail.lineTo(0.05 * H + sw, (-0.57 + tailLen) * H);
    tail.closePath();
    glossy(g, tail, look.scarf2 || look.scarf, 0.08 * H, -0.45 * H, 0.14 * H, 0.9);
    if (look.scarf2) {
      g.save(); g.clip(tail); g.fillStyle = rgba(look.scarf[1], 0.9);
      for (let k = 0; k < 4; k++) g.fillRect(0, (-0.55 + k * 0.08) * H, 0.2 * H, 0.03 * H);
      g.restore();
    }
  }

  // arms
  const hands = st.hands;
  const drawArm = (s, tgt) => {
    const sx = s * SHOULDER_X;
    const sy = SHOULDER_Y;
    const { ex, ey, hx, hy } = elbowOf(sx, sy, tgt[0], tgt[1], s);
    const w = (look.bigMitt ? 0.088 : 0.082) * H;
    // one sleeve, narrowing from shoulder to wrist, a touch deeper than the coat so it reads in front of it
    const arm = sleeve(sx * H, sy * H, ex * H, ey * H, hx * H, hy * H, w * 1.1, w * 0.7);
    const sr = [look.coat[0], mix(look.coat[1], look.coat[2], 0.18), look.coat[2]];
    glossy(g, arm, sr, ex * H - s * 0.01 * H, ey * H - 0.02 * H, 0.075 * H, 0.6, rgba(look.coat[0], 0.3));
    // a soft elbow crease
    g.strokeStyle = rgba(darken(look.coat[1], 0.35), 0.3);
    g.lineWidth = 0.007 * H;
    g.beginPath(); g.arc(ex * H, ey * H, w * 0.3, 0.2, 2.6); g.stroke();
    // fluffy cuff at the wrist
    const ang = Math.atan2(hy - ey, hx - ex);
    const cw = w * 0.86;
    const cx = (hx - Math.cos(ang) * 0.012) * H;
    const cy = (hy - Math.sin(ang) * 0.012) * H;
    const cuff = new Path2D();
    cuff.ellipse(cx, cy, cw * 0.36, cw * 0.58, ang, 0, Math.PI * 2);
    glossy(g, cuff, PAL.cream, cx, cy, cw, 1.2, 'rgba(255,255,255,.3)');
    drawHand(g, H, hx, hy, ang, s, look, look.hand || 'mitten');
    return { hx, hy };
  };
  // the arm farther from the viewer first is not needed in a flat figurine
  const ph = [];
  // props held between hands are drawn under the front hand
  const L = drawArm(-1, hands.l);
  const R = drawArm(1, hands.r);
  if (st.prop) drawProp(g, st.prop, H, L, R, st);
  g.restore(); // lean + breath

  // head, a little oversized like a figurine, pivoting at the neck
  g.save();
  g.translate(0, -0.6 * H);
  const fc = FACE[id] || FACE.audrey;
  g.scale(0.94 * fc.hw, 0.94);
  g.rotate((st.head || 0) + (st.lean || 0) * 0.2);
  g.translate(0, 0.6 * H);
  // neck
  const neck = capsule(0, -0.6 * H, 0, -0.66 * H, 0.07 * H);
  glossy(g, neck, PAL.skin, 0, -0.62 * H, 0.06 * H, 0.2, 'rgba(0,0,0,0)');
  const head = ellipsePath(0, headY, 0.195 * H, 0.178 * H);
  glossy(g, head, [PAL.skin[0], SKIN, PAL.skin[2]], -0.03 * H, headY - 0.02 * H, 0.2 * H, 1.1, 'rgba(255,190,150,.25)');
  // ears
  [-1, 1].forEach((s) => {
    const ear = ellipsePath(s * 0.19 * H, headY + 0.015 * H, 0.03 * H, 0.04 * H);
    glossy(g, ear, [PAL.skin[0], SKIN, PAL.skin[2]], s * 0.19 * H, headY, 0.04 * H, 0.5, 'rgba(0,0,0,0)');
  });
  drawFace(g, id, st, H, headY, hairRamp);
  // hair on top of head
  glossy(g, hair.front, hairRamp, -0.06 * H, headY - 0.16 * H, 0.26 * H, 1.2, rgba(hairRamp[0], 0.4));
  hair.extra.forEach((e) => {
    if (e.kind === 'bun') {
      const b = ellipsePath(e.x, e.y, e.r, e.r * 0.92);
      glossy(g, b, hairRamp, e.x - e.r * 0.2, e.y - e.r * 0.3, e.r * 1.2, 1.3, rgba(hairRamp[0], 0.5));
      spec(g, e.x - e.r * 0.3, e.y - e.r * 0.4, e.r * 0.3, e.r * 0.14, -0.6);
    } else if (e.kind === 'cowlick') {
      g.strokeStyle = hairRamp[1];
      g.lineWidth = 0.022 * H;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(e.x, e.y + 0.01 * H);
      g.quadraticCurveTo(e.x + 0.03 * H, e.y - 0.06 * H, e.x + 0.075 * H, e.y - 0.045 * H);
      g.stroke();
    }
  });
  // a lit streak
  g.save();
  g.clip(hair.front);
  g.strokeStyle = 'rgba(255,255,255,.35)';
  g.lineWidth = 0.014 * H;
  g.beginPath();
  g.moveTo(-0.12 * H, headY - 0.1 * H);
  g.quadraticCurveTo(-0.04 * H, headY - 0.185 * H, 0.06 * H, headY - 0.17 * H);
  g.stroke();
  g.restore();
  drawHat(g, id, look, H, headY, st, hairRamp);
  g.restore(); // head
  g.restore(); // hop
}

function drawFace(g, id, st, H, hy, hairRamp) {
  const f = FACE[id] || FACE.audrey;
  const eyes = st.eyes || 'open';
  const blink = st.blink || 0;
  const lx = (st.look?.[0] || 0) * 0.003 * H;
  const ly = (st.look?.[1] || 0) * 0.003 * H;
  [-1, 1].forEach((s) => {
    const ex = s * f.es * H;
    const ey = hy + 0.012 * H;
    if (eyes === 'happy' || (blink > 0.6 && eyes !== 'happy')) {
      g.strokeStyle = '#3B1D14';
      g.lineWidth = 0.014 * H;
      g.lineCap = 'round';
      g.beginPath();
      if (eyes === 'happy') g.arc(ex, ey + 0.012 * H, 0.025 * H * f.er, Math.PI * 1.1, Math.PI * 1.9);
      else { g.moveTo(ex - 0.024 * H, ey + 0.004 * H); g.lineTo(ex + 0.024 * H, ey + 0.004 * H); }
      g.stroke();
    } else {
      const up = eyes === 'up' ? -0.012 * H : 0;
      const e = ellipsePath(ex + lx * 0.5 + (eyes === 'up' ? -0.006 * H : 0), ey + ly * 0.5 + up, 0.022 * H * f.er, 0.031 * H * f.er);
      g.fillStyle = '#3B1D14';
      g.fill(e);
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(ex + lx + (eyes === 'up' ? -0.006 * H : 0) - 0.007 * H, ey + ly + up - 0.011 * H, 0.0095 * H * f.er, 0, 7); g.fill();
      g.beginPath(); g.arc(ex + lx + (eyes === 'up' ? -0.006 * H : 0) + 0.008 * H, ey + ly + up + 0.011 * H, 0.0048 * H, 0, 7); g.fill();
    }
    if (f.lash && eyes !== 'happy') {
      g.strokeStyle = '#3B1D14';
      g.lineWidth = 0.009 * H;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(ex + s * 0.02 * H, ey - 0.02 * H); g.lineTo(ex + s * 0.036 * H, ey - 0.034 * H);
      g.moveTo(ex + s * 0.026 * H, ey - 0.008 * H); g.lineTo(ex + s * 0.044 * H, ey - 0.012 * H);
      g.stroke();
    }
    // brows: weight, slant (inner end lower when tilt is negative) and arch differ per person
    g.strokeStyle = hairRamp[2];
    g.lineWidth = f.bw * H;
    g.lineCap = 'round';
    const by = ey - 0.052 * H - (eyes === 'happy' ? 0.006 * H : 0) - (st.mouth === 'o' ? 0.008 * H : 0);
    g.save();
    g.translate(ex, by + 0.025 * H);
    g.rotate(-s * f.tilt);
    g.beginPath();
    g.arc(0, 0, 0.03 * H, Math.PI * (1.5 - 0.3 * f.arch), Math.PI * (1.5 + 0.3 * f.arch));
    g.stroke();
    g.restore();
    // blush
    g.fillStyle = 'rgba(255,110,140,.42)';
    g.beginPath(); g.ellipse(s * (f.es + 0.05) * H, hy + 0.06 * H, 0.03 * H, 0.019 * H, 0, 0, 7); g.fill();
    if (f.freckles) {
      g.fillStyle = 'rgba(150,80,50,.55)';
      [[0.03, 0.045], [0.052, 0.058], [0.07, 0.044]].forEach(([dx, dy]) => { g.beginPath(); g.arc(s * (f.es + dx - 0.01) * H, hy + dy * H, 0.0058 * H, 0, 7); g.fill(); });
    }
  });
  // mouth
  const my = hy + 0.085 * H;
  g.lineCap = 'round';
  const m = st.mouth || 'smile';
  const mw = f.mouth;
  if (m === 'smile') {
    g.strokeStyle = '#8E1033';
    g.lineWidth = 0.013 * H;
    g.beginPath(); g.arc(0, my - 0.02 * H, 0.032 * H * mw, Math.PI * 0.18, Math.PI * 0.82); g.stroke();
  } else if (m === 'open') {
    const mo = new Path2D();
    mo.moveTo(-0.042 * H * mw, my - 0.014 * H);
    mo.quadraticCurveTo(0, my + 0.05 * H, 0.042 * H * mw, my - 0.014 * H);
    mo.quadraticCurveTo(0, my - 0.004 * H, -0.042 * H * mw, my - 0.014 * H);
    g.fillStyle = '#8E1033'; g.fill(mo);
    g.save(); g.clip(mo); g.fillStyle = '#FF7A92';
    g.beginPath(); g.ellipse(0, my + 0.028 * H, 0.022 * H, 0.016 * H, 0, 0, 7); g.fill(); g.restore();
  } else if (m === 'o') {
    g.fillStyle = '#8E1033';
    g.beginPath(); g.ellipse(0, my + 0.004 * H, 0.016 * H * mw, 0.02 * H, 0, 0, 7); g.fill();
  } else {
    g.strokeStyle = '#8E1033';
    g.lineWidth = 0.013 * H;
    g.beginPath(); g.moveTo(-0.022 * H * mw, my); g.lineTo(0.022 * H * mw, my); g.stroke();
  }
  if (f.stubble) {
    g.fillStyle = 'rgba(90,60,40,.35)';
    for (let i = 0; i < 16; i++) { const a = 0.4 + (i / 15) * 2.3; g.beginPath(); g.arc(Math.cos(a) * 0.1 * H, hy + 0.1 * H + Math.sin(a) * 0.03 * H + 0.03 * H, 0.0042 * H, 0, 7); g.fill(); }
  }
  // nose
  const ny = hy + 0.05 * H;
  if (f.nose === 'dot') {
    g.fillStyle = 'rgba(190,120,90,.5)';
    g.beginPath(); g.arc(0, ny, 0.008 * H, 0, 7); g.fill();
  } else if (f.nose === 'button') {
    g.fillStyle = 'rgba(205,125,100,.55)';
    g.beginPath(); g.ellipse(0, ny + 0.004 * H, 0.014 * H, 0.011 * H, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(-0.004 * H, ny, 0.0035 * H, 0, 7); g.fill();
  } else if (f.nose === 'big') {
    g.fillStyle = 'rgba(200,120,90,.6)';
    g.beginPath(); g.ellipse(0, ny + 0.006 * H, 0.021 * H, 0.016 * H, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(-0.007 * H, ny, 0.0045 * H, 0, 7); g.fill();
  } else if (f.nose === 'long') {
    g.strokeStyle = 'rgba(180,105,80,.6)'; g.lineWidth = 0.011 * H; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0.004 * H, ny - 0.02 * H); g.quadraticCurveTo(0.018 * H, ny + 0.012 * H, -0.004 * H, ny + 0.018 * H); g.stroke();
  }
}

function drawHat(g, id, look, H, hy, st, hairRamp) {
  const rx = 0.2 * H;
  const topY = hy - 0.17 * H;
  const r = look.hatRamp;
  switch (look.hat) {
    case 'paper': {
      // a tilted snow-white paper hat with a mint band
      g.save();
      g.translate(0.02 * H, topY + 0.03 * H);
      g.rotate(-0.22);
      const hat = new Path2D();
      hat.moveTo(-0.12 * H, 0.01 * H);
      hat.bezierCurveTo(-0.13 * H, -0.1 * H, -0.09 * H, -0.17 * H, -0.04 * H, -0.18 * H);
      hat.bezierCurveTo(0.02 * H, -0.2 * H, 0.1 * H, -0.15 * H, 0.12 * H, 0.01 * H);
      hat.closePath();
      glossy(g, hat, [PAL.snow[0], PAL.snow[0], PAL.snow[1]], -0.02 * H, -0.1 * H, 0.2 * H, 1.2, 'rgba(255,255,255,0)');
      g.save(); g.clip(hat);
      g.fillStyle = PAL.mint[1];
      g.fillRect(-0.2 * H, -0.035 * H, 0.4 * H, 0.04 * H);
      g.fillStyle = 'rgba(255,255,255,.5)';
      g.fillRect(-0.2 * H, -0.03 * H, 0.4 * H, 0.012 * H);
      g.restore();
      g.restore();
      break;
    }
    case 'bobble':
    case 'beanie':
    case 'tassel': {
      const cap = new Path2D();
      cap.moveTo(-rx * 1.0, hy - 0.08 * H);
      cap.bezierCurveTo(-rx * 1.08, hy - 0.3 * H, rx * 1.08, hy - 0.3 * H, rx * 1.0, hy - 0.08 * H);
      cap.quadraticCurveTo(0, hy - 0.115 * H, -rx * 1.0, hy - 0.08 * H);
      cap.closePath();
      glossy(g, cap, r, -0.05 * H, hy - 0.2 * H, 0.26 * H, 1.1, 'rgba(255,255,255,.3)');
      if (look.stripe) {
        g.save(); g.clip(cap);
        g.fillStyle = look.stripe[0];
        g.fillRect(-0.25 * H, hy - 0.175 * H, 0.5 * H, 0.028 * H);
        g.fillRect(-0.25 * H, hy - 0.225 * H, 0.5 * H, 0.028 * H);
        g.restore();
      }
      // folded brim
      const brim = new Path2D();
      brim.moveTo(-rx * 1.02, hy - 0.075 * H);
      brim.quadraticCurveTo(0, hy - 0.125 * H, rx * 1.02, hy - 0.075 * H);
      brim.lineTo(rx * 1.0, hy - 0.035 * H);
      brim.quadraticCurveTo(0, hy - 0.085 * H, -rx * 1.0, hy - 0.035 * H);
      brim.closePath();
      glossy(g, brim, r, 0, hy - 0.08 * H, 0.2 * H, 0.9, 'rgba(255,255,255,.25)');
      const sway = Math.sin((st.t || 0) * 2.5) * 0.008 * H;
      if (look.hat === 'bobble' || look.hat === 'tassel') {
        const bx = 0.01 * H + sway;
        const by = hy - 0.262 * H;
        if (look.hat === 'tassel') {
          g.strokeStyle = PAL.gold[1]; g.lineWidth = 0.026 * H; g.lineCap = 'round';
          g.beginPath(); g.moveTo(0.06 * H, hy - 0.25 * H); g.quadraticCurveTo(0.14 * H, hy - 0.26 * H, 0.17 * H + sway, hy - 0.17 * H); g.stroke();
        } else {
          const pom = ellipsePath(bx, by, 0.045 * H, 0.045 * H);
          glossy(g, pom, PAL.snow, bx, by, 0.06 * H, 1.2, 'rgba(255,255,255,.3)');
        }
      }
      break;
    }
    case 'pompom': {
      const cap = new Path2D();
      cap.moveTo(-rx * 1.0, hy - 0.07 * H);
      cap.bezierCurveTo(-rx * 1.06, hy - 0.3 * H, rx * 1.06, hy - 0.3 * H, rx * 1.0, hy - 0.07 * H);
      cap.quadraticCurveTo(0, hy - 0.1 * H, -rx * 1.0, hy - 0.07 * H);
      cap.closePath();
      glossy(g, cap, r, -0.05 * H, hy - 0.2 * H, 0.26 * H, 1.1, 'rgba(255,255,255,.3)');
      const pom = ellipsePath(0.0 + Math.sin((st.t || 0) * 2.5) * 0.006 * H, hy - 0.265 * H, 0.055 * H, 0.055 * H);
      glossy(g, pom, PAL.cream, 0, hy - 0.265 * H, 0.07 * H, 1.2, 'rgba(255,255,255,.2)');
      break;
    }
    case 'muffs': {
      // headband and two fluffy mint earmuffs
      g.strokeStyle = r[2];
      g.lineWidth = 0.022 * H;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(0, hy + 0.02 * H, 0.205 * H, Math.PI * 1.02, Math.PI * 1.98);
      g.stroke();
      [-1, 1].forEach((s) => {
        const m = ellipsePath(s * 0.205 * H, hy + 0.02 * H, 0.055 * H, 0.062 * H);
        glossy(g, m, r, s * 0.2 * H, hy, 0.08 * H, 1.2, 'rgba(255,255,255,.3)');
      });
      break;
    }
    case 'flatcap': {
      const cap = new Path2D();
      cap.moveTo(-rx * 1.0, hy - 0.06 * H);
      cap.bezierCurveTo(-rx * 0.9, hy - 0.24 * H, rx * 0.9, hy - 0.24 * H, rx * 1.0, hy - 0.06 * H);
      cap.quadraticCurveTo(rx * 1.3, hy - 0.03 * H, rx * 1.28, hy - 0.04 * H);
      cap.quadraticCurveTo(0, hy - 0.1 * H, -rx * 1.0, hy - 0.06 * H);
      cap.closePath();
      glossy(g, cap, r, -0.04 * H, hy - 0.18 * H, 0.24 * H, 1.1, 'rgba(255,255,255,.3)');
      break;
    }
    default:
  }
}

function drawProp(g, prop, H, L, R, st) {
  const cx = ((L.hx + R.hx) / 2) * H;
  const cy = ((L.hy + R.hy) / 2) * H;
  if (prop === 'loaf') {
    const lf = ellipsePath(cx, cy - 0.01 * H, 0.15 * H, 0.075 * H);
    glossy(g, lf, PAL.bread, cx, cy, 0.17 * H, 1);
    g.strokeStyle = rgba(CRUMB, 0.7); g.lineWidth = 0.012 * H; g.lineCap = 'round';
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(cx + i * 0.06 * H - 0.02 * H, cy - 0.04 * H); g.lineTo(cx + i * 0.06 * H + 0.02 * H, cy - 0.015 * H); g.stroke(); }
    spec(g, cx - 0.05 * H, cy - 0.045 * H, 0.03 * H, 0.012 * H, -0.2);
  } else if (prop === 'cup') {
    // a steaming mug held in both hands
    const w = 0.07 * H; const h = 0.085 * H;
    g.strokeStyle = PAL.pink[2]; g.lineWidth = 0.014 * H;
    g.beginPath(); g.arc(cx + w * 0.55, cy - h * 0.35, h * 0.28, -Math.PI / 2, Math.PI / 2); g.stroke();
    const body = new Path2D();
    body.roundRect ? body.roundRect(cx - w / 2, cy - h * 0.8, w, h, 0.016 * H) : body.rect(cx - w / 2, cy - h * 0.8, w, h);
    glossy(g, body, PAL.pink, cx - w * 0.15, cy - h * 0.6, w * 1.3, 1);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 0.008 * H; g.lineCap = 'round';
    [-0.18, 0.12].forEach((o) => { g.beginPath(); g.moveTo(cx + o * w, cy - h * 0.9); g.bezierCurveTo(cx + (o + 0.25) * w, cy - h * 1.15, cx + (o - 0.25) * w, cy - h * 1.35, cx + o * w, cy - h * 1.6); g.stroke(); });
  } else if (prop === 'tray') {
    const t = new Path2D();
    t.roundRect ? t.roundRect(cx - 0.17 * H, cy, 0.34 * H, 0.03 * H, 0.014 * H) : t.rect(cx - 0.17 * H, cy, 0.34 * H, 0.03 * H);
    glossy(g, t, PAL.gold, cx, cy, 0.2 * H, 0.9);
    [-0.09, 0.0, 0.09].forEach((dx) => {
      const b = ellipsePath(cx + dx * H, cy - 0.025 * H, 0.04 * H, 0.032 * H);
      glossy(g, b, PAL.bread, cx + dx * H, cy - 0.03 * H, 0.06 * H, 1);
    });
  } else if (prop === 'lantern') {
    const lx = R.hx * H;
    const ly = R.hy * H;
    g.strokeStyle = '#3E2014'; g.lineWidth = 0.008 * H;
    g.beginPath(); g.arc(lx, ly + 0.02 * H, 0.03 * H, Math.PI, 0); g.stroke();
    const body = new Path2D();
    body.roundRect ? body.roundRect(lx - 0.04 * H, ly + 0.02 * H, 0.08 * H, 0.1 * H, 0.014 * H) : body.rect(lx - 0.04 * H, ly + 0.02 * H, 0.08 * H, 0.1 * H);
    g.fillStyle = vgradFlat(g, ly, H);
    g.fill(body);
    g.strokeStyle = '#3E2014'; g.lineWidth = 0.008 * H; g.stroke(body);
  } else if (prop === 'shovel') {
    const sx = R.hx * H + 0.06 * H;
    g.strokeStyle = PAL.cocoa[1]; g.lineWidth = 0.022 * H; g.lineCap = 'round';
    g.beginPath(); g.moveTo(sx, -1.02 * H * 0.8); g.lineTo(sx, 0.02 * H); g.stroke();
    const blade = new Path2D();
    blade.moveTo(sx - 0.06 * H, -0.04 * H); blade.lineTo(sx + 0.06 * H, -0.04 * H);
    blade.quadraticCurveTo(sx + 0.08 * H, 0.06 * H, sx, 0.075 * H);
    blade.quadraticCurveTo(sx - 0.08 * H, 0.06 * H, sx - 0.06 * H, -0.04 * H);
    glossy(g, blade, [PAL.snow[0], '#9CB8E0', '#3E67AE'], sx, 0.0, 0.09 * H, 1);
  } else if (prop === 'bag') {
    const b = new Path2D();
    b.moveTo(cx - 0.07 * H, cy - 0.1 * H); b.lineTo(cx + 0.07 * H, cy - 0.1 * H); b.lineTo(cx + 0.085 * H, cy + 0.04 * H); b.lineTo(cx - 0.085 * H, cy + 0.04 * H); b.closePath();
    glossy(g, b, PAL.cream, cx, cy - 0.03 * H, 0.1 * H, 0.8, 'rgba(255,255,255,.3)');
    g.fillStyle = PAL.pink[1]; g.fillRect(cx - 0.07 * H, cy - 0.1 * H, 0.14 * H, 0.02 * H);
  }
}
function vgradFlat(g, y, H) {
  const gr = g.createLinearGradient(0, y, 0, y + 0.14 * H);
  gr.addColorStop(0, '#FFE3A8'); gr.addColorStop(1, '#FF9E3F');
  return gr;
}

export const POSE_NAMES = Object.keys(POSES);

export function poseState(name, t = 0) {
  const p = POSES[name] || POSES.idle;
  return { hands: { l: p.lh.slice(), r: p.rh.slice() }, head: p.head, lean: p.lean, mouth: p.mouth, eyes: p.eyes, hop: 0, t };
}
