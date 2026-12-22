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
  audrey: { coat: PAL.mint, apron: PAL.pink, hat: 'paper', hatRamp: PAL.snow, boots: PAL.cherry, mitt: PAL.mint },
  mommy: { coat: PAL.mint, scarf: PAL.cherry, hat: 'bobble', hatRamp: PAL.pink, boots: PAL.cocoa, mitt: PAL.cherry },
  daddy: { coat: PAL.cocoa, scarf: PAL.mint, scarf2: PAL.pink, hat: 'beanie', hatRamp: PAL.berry, boots: PAL.cocoa, mitt: PAL.cocoa },
  hugh: { coat: PAL.berry, hat: 'tassel', hatRamp: PAL.pink, stripe: PAL.snow, boots: PAL.cocoa, mitt: PAL.mint, bigMitt: true },
  olivia: { coat: PAL.pink, cape: PAL.berry, hat: 'muffs', hatRamp: PAL.mint, boots: PAL.cherry, mitt: PAL.snow },
  bella: { coat: PAL.cocoa, scarf: PAL.cherry, longScarf: true, hat: 'flatcap', hatRamp: PAL.pink, boots: PAL.cocoa, mitt: PAL.cocoa },
  luke: { coat: PAL.cocoa, hat: 'none', hood: true, boots: PAL.cocoa, bare: true },
  mia: { coat: PAL.mint, hat: 'pompom', hatRamp: PAL.pink, boots: PAL.cherry, mitt: PAL.pink, ink: true },
  tristan: { coat: PAL.berry, hat: 'none', boots: PAL.cocoa, mitt: PAL.snow },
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
    const w = (look.bigMitt ? 0.07 : 0.075) * H;
    const up = capsule(sx * H, sy * H, ex * H, ey * H, w);
    glossy(g, up, look.coat, sx * H, sy * H, 0.18 * H, 0.9);
    const fo = capsule(ex * H, ey * H, hx * H, hy * H, w * 0.96);
    glossy(g, fo, look.coat, ex * H, ey * H, 0.18 * H, 0.9);
    // cuff
    const mx = ex + (hx - ex) * 0.86;
    const my = ey + (hy - ey) * 0.86;
    g.save();
    g.fillStyle = rgba(darken(look.coat[1], 0.3), 0.4);
    g.beginPath(); g.arc(mx * H, my * H, w * 0.5, 0, 7); g.fill();
    g.restore();
    // hand
    const hr = (look.bigMitt ? 0.1 : 0.085) * H;
    const hand = ellipsePath(hx * H, hy * H, hr * 0.62, hr * 0.56);
    if (look.bare) {
      glossy(g, hand, PAL.skin.slice(0, 3).map((c, i) => (i === 2 ? '#E4806F' : i === 1 ? '#F08C7C' : '#FFC1B3')), hx * H, hy * H, hr, 1, 'rgba(255,255,255,.2)');
    } else {
      glossy(g, hand, look.mitt || PAL.snow, hx * H, hy * H, hr, 1);
      const thumb = ellipsePath((hx + s * 0.028) * H, (hy - 0.016) * H, hr * 0.2, hr * 0.28, s * 0.5);
      glossy(g, thumb, look.mitt || PAL.snow, hx * H, hy * H, hr * 0.8, 0.8, 'rgba(0,0,0,0)');
    }
    spec(g, (hx - 0.012) * H, (hy - 0.016) * H, hr * 0.14, hr * 0.08, -0.5);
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
  g.scale(1.1, 1.1);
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
  const eyes = st.eyes || 'open';
  const blink = st.blink || 0;
  const lx = (st.look?.[0] || 0) * 0.003 * H;
  const ly = (st.look?.[1] || 0) * 0.003 * H;
  [-1, 1].forEach((s) => {
    const ex = s * 0.07 * H;
    const ey = hy + 0.012 * H;
    if (eyes === 'happy' || (blink > 0.6 && eyes !== 'happy')) {
      g.strokeStyle = '#3B1D14';
      g.lineWidth = 0.014 * H;
      g.lineCap = 'round';
      g.beginPath();
      if (eyes === 'happy') g.arc(ex, ey + 0.012 * H, 0.025 * H, Math.PI * 1.1, Math.PI * 1.9);
      else { g.moveTo(ex - 0.024 * H, ey + 0.004 * H); g.lineTo(ex + 0.024 * H, ey + 0.004 * H); }
      g.stroke();
    } else {
      const up = eyes === 'up' ? -0.012 * H : 0;
      const e = ellipsePath(ex + lx * 0.5 + (eyes === 'up' ? -0.006 * H : 0), ey + ly * 0.5 + up, 0.022 * H, 0.031 * H);
      g.fillStyle = '#3B1D14';
      g.fill(e);
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(ex + lx + (eyes === 'up' ? -0.006 * H : 0) - 0.007 * H, ey + ly + up - 0.011 * H, 0.0095 * H, 0, 7); g.fill();
      g.beginPath(); g.arc(ex + lx + (eyes === 'up' ? -0.006 * H : 0) + 0.008 * H, ey + ly + up + 0.011 * H, 0.0048 * H, 0, 7); g.fill();
    }
    // brows
    g.strokeStyle = hairRamp[2];
    g.lineWidth = 0.011 * H;
    g.lineCap = 'round';
    g.beginPath();
    const by = ey - 0.052 * H - (eyes === 'happy' ? 0.006 * H : 0) - (st.mouth === 'o' ? 0.008 * H : 0);
    g.arc(ex, by + 0.025 * H, 0.03 * H, Math.PI * 1.2, Math.PI * 1.8);
    g.stroke();
    // blush
    g.fillStyle = 'rgba(255,110,140,.42)';
    g.beginPath(); g.ellipse(s * 0.118 * H, hy + 0.06 * H, 0.03 * H, 0.019 * H, 0, 0, 7); g.fill();
  });
  // mouth
  const my = hy + 0.085 * H;
  g.lineCap = 'round';
  const m = st.mouth || 'smile';
  if (m === 'smile') {
    g.strokeStyle = '#8E1033';
    g.lineWidth = 0.013 * H;
    g.beginPath(); g.arc(0, my - 0.02 * H, 0.032 * H, Math.PI * 0.18, Math.PI * 0.82); g.stroke();
  } else if (m === 'open') {
    const mo = new Path2D();
    mo.moveTo(-0.042 * H, my - 0.014 * H);
    mo.quadraticCurveTo(0, my + 0.05 * H, 0.042 * H, my - 0.014 * H);
    mo.quadraticCurveTo(0, my - 0.004 * H, -0.042 * H, my - 0.014 * H);
    g.fillStyle = '#8E1033'; g.fill(mo);
    g.save(); g.clip(mo); g.fillStyle = '#FF7A92';
    g.beginPath(); g.ellipse(0, my + 0.028 * H, 0.022 * H, 0.016 * H, 0, 0, 7); g.fill(); g.restore();
  } else if (m === 'o') {
    g.fillStyle = '#8E1033';
    g.beginPath(); g.ellipse(0, my + 0.004 * H, 0.016 * H, 0.02 * H, 0, 0, 7); g.fill();
  } else {
    g.strokeStyle = '#8E1033';
    g.lineWidth = 0.013 * H;
    g.beginPath(); g.moveTo(-0.022 * H, my); g.lineTo(0.022 * H, my); g.stroke();
  }
  // nose dot
  g.fillStyle = 'rgba(190,120,90,.5)';
  g.beginPath(); g.arc(0, hy + 0.05 * H, 0.008 * H, 0, 7); g.fill();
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
