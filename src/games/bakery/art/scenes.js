// Baked scene backgrounds. Each function draws a whole scene on a scaled context and returns anchors
// (where people and props stand) and fx hints (lights that flicker, smoke, fire).
import { PAL, KITS, rgba, mix } from './palette.js';
import { candy, glow, contact, rectPath, polyPath, ellipsePath, bead, spec } from './candy.js';
import { rng } from './rng.js';
import { vgrad, skyFill, stars, moon, hills, snowGround, laneHouse, pine, lampPost, footprints, grain, dripCap, windowSpill, litWindow, ridge, fillRidge, bake } from './draw.js';
import { bakeryFront } from './bakeryfront.js';
import * as rooms from './rooms.js';

const HILL_LAYERS = (top, bot) => [
  { top: '#3E67AE', bot: '#25407E', amp: 14, wl: 190, lift: 28, mist: '#7FA6DE' },
  { top: '#2E4F96', bot: '#1B3170', amp: 16, wl: 150, lift: 18, mist: '#5E86C8' },
  { top: '#223A7A', bot: '#14244F', amp: 12, wl: 120, lift: 8, mist: '#3E67AE' },
];

/** A lane that climbs away from the viewer: a lighter ribbon of snow. */
function laneRibbon(g, pts, w0, w1) {
  // pts: array of [x,y] near to far; widths shrink
  const left = [];
  const right = [];
  pts.forEach(([x, y], i) => {
    const t = i / (pts.length - 1);
    const w = w0 + (w1 - w0) * t;
    left.push([x - w / 2, y]);
    right.push([x + w / 2, y]);
  });
  g.beginPath();
  left.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  right.reverse().forEach(([x, y]) => g.lineTo(x, y));
  g.closePath();
  const gr = g.createLinearGradient(0, pts[0][1], 0, pts[pts.length - 1][1]);
  gr.addColorStop(0, 'rgba(232,243,255,.55)');
  gr.addColorStop(1, 'rgba(191,217,245,.2)');
  g.fillStyle = gr;
  g.fill();
}

/**
 * A lane that recedes to a point, with houses standing on both sides. Houses are given by depth t (0 near, 1 far).
 * Returns the rectangles of the houses so a scene can light them or make them tappable.
 */
export function laneWithHouses(g, rnd, { W, H, horizon, y0, x0, x1, laneW, u, houses, sway = 0.03 }) {
  const depth = (t) => Math.pow(1 - t, 1.55);
  const at0 = (t) => {
    const y = horizon + (y0 - horizon) * depth(t);
    const s = (y - horizon) / (y0 - horizon);
    const e = Math.pow(t, 0.85);
    const x = x0 + (x1 - x0) * e + Math.sin(t * 6) * W * sway * (1 - t);
    return { x, y, s };
  };
  const at = (t) => {
    if (t >= 0) return at0(t);
    // in front of the nearest house the lane runs straight toward the viewer
    const a = at0(0);
    const b = at0(0.04);
    const k = -t / 0.04;
    return { x: a.x + (a.x - b.x) * k, y: a.y + (a.y - b.y) * k, s: a.s + (a.s - b.s) * k };
  };
  // the lane ribbon, with sled tracks
  const N = 30;
  const L = [];
  const R = [];
  for (let i = 0; i <= N; i++) {
    const p = at(-0.8 + (1.8 * i) / N);
    L.push([p.x - (laneW * p.s) / 2, p.y]);
    R.push([p.x + (laneW * p.s) / 2, p.y]);
  }
  const lanePath = new Path2D();
  L.forEach(([x, y], i) => (i ? lanePath.lineTo(x, y) : lanePath.moveTo(x, y)));
  R.slice().reverse().forEach(([x, y]) => lanePath.lineTo(x, y));
  lanePath.closePath();
  const gr = g.createLinearGradient(0, horizon, 0, y0);
  gr.addColorStop(0, 'rgba(232,243,255,.28)');
  gr.addColorStop(1, 'rgba(232,243,255,.62)');
  g.fillStyle = gr;
  g.fill(lanePath);
  g.strokeStyle = 'rgba(40,70,150,.26)';
  g.lineWidth = 1.5;
  [-0.22, 0.22].forEach((k) => {
    g.beginPath();
    for (let i = 0; i <= N; i++) {
      const p = at(-0.8 + (1.8 * i) / N);
      const x = p.x + k * laneW * p.s;
      i ? g.lineTo(x, p.y) : g.moveTo(x, p.y);
    }
    g.stroke();
  });
  const out = [];
  const sorted = houses.slice().sort((a, b) => b.t - a.t);
  sorted.forEach((h) => {
    const p = at(h.t);
    const hw = (h.w ?? 150) * u * p.s;
    const hh = (h.h ?? 116) * u * p.s;
    const gap = (h.gap ?? 22) * u * p.s;
    const hx = h.side < 0 ? p.x - (laneW * p.s) / 2 - gap - hw : p.x + (laneW * p.s) / 2 + gap;
    const base = p.y + 6 * p.s;
    laneHouse(g, rnd, hx, base, hw, hh, { lit: h.lit, windows: hw > 44 ? 2 : 1, spill: 0.4, chimneyAt: h.side < 0 ? 0.2 : 0.7, body: h.body, door: h.door });
    out.push({ name: h.name, x: hx, y: base - hh, w: hw, h: hh, base, lit: h.lit, side: h.side, t: h.t });
  });
  return { houses: out, at };
}

export function drawTitle(g, W, H, o = {}) {
  const land = W >= H;
  const dark = !!o.dark;
  const rnd = rng(7);
  const kit = KITS.title;
  const u = Math.min(W / 1024, H / 768);
  const horizon = land ? H * 0.5 : H * 0.3;
  skyFill(g, W, horizon + 40, kit.sky);
  [[0.12, 0.22, 0.55, 0.05], [0.62, 0.3, 0.5, 0.045]].forEach(([cx, cy, cw, a]) => {
    const gr = g.createRadialGradient(W * cx, H * cy, 0, W * cx, H * cy, W * cw);
    gr.addColorStop(0, `rgba(150,170,255,${a * 2})`);
    gr.addColorStop(1, 'rgba(150,170,255,0)');
    g.save();
    g.translate(W * cx, H * cy);
    g.scale(1, 0.28);
    g.translate(-W * cx, -H * cy);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(W * cx, H * cy, W * cw, 0, 7);
    g.fill();
    g.restore();
  });
  const starPts = stars(g, W, H, rnd, land ? 150 : 120, horizon * 0.9);
  const moonPos = land ? { x: W * 0.17, y: H * 0.2, r: 64 * u } : { x: W * 0.22, y: H * 0.115, r: 56 * u };
  moon(g, moonPos.x, moonPos.y, moonPos.r);
  hills(g, W, rnd, horizon + 10, HILL_LAYERS(), H);

  // Tristan's hill, far left and dark
  const hillX = land ? W * 0.17 : W * 0.8;
  const hillY = land ? horizon - 26 * u : horizon - 14 * u;
  const hillW = W * (land ? 0.3 : 0.5);
  const hp = new Path2D();
  hp.moveTo(hillX - hillW / 2, horizon + 40);
  hp.bezierCurveTo(hillX - hillW * 0.3, hillY - 4, hillX - hillW * 0.1, hillY - 34 * u, hillX + hillW * 0.05, hillY - 34 * u);
  hp.bezierCurveTo(hillX + hillW * 0.25, hillY - 32 * u, hillX + hillW * 0.3, hillY, hillX + hillW / 2, horizon + 40);
  hp.closePath();
  candy(g, hp, { light: '#D6E6FA', base: '#9DB8E8', dark: '#4A74B8', rim: 'rgba(255,255,255,.2)', bx: hillX - hillW * 0.1, by: hillY - 20 * u, br: hillW * 0.5, gloss: 0.5 });
  const tris = { x: hillX + hillW * 0.05, base: hillY - 30 * u, w: 40 * u, h: 30 * u };
  laneHouse(g, rnd, tris.x - tris.w / 2, tris.base, tris.w, tris.h, { lit: false, windows: 1, spill: 0, chimneyAt: 0.7 });

  const ground = land ? H * 0.545 : H * 0.335;
  snowGround(g, W, H, rnd, ground, { amp: 6, wl: 200, shadow: '#1E3C8C', glints: 320, colors: ['#9DB8E8', '#5E86C8', '#2E4F96'] });

  // the lane and its houses
  const hs = [];
  const names = ['x', 'x', 'x'];
  const spec2 = land
    ? [
        { t: 0.07, side: -1, lit: true, w: 150, h: 118 }, { t: 0.36, side: -1, lit: [true, false], w: 140, h: 108 }, { t: 0.62, side: -1, lit: true, w: 130, h: 100 }, { t: 0.84, side: -1, lit: false, w: 120, h: 94 },
        { t: 0.24, side: 1, lit: true, w: 140, h: 108 }, { t: 0.5, side: 1, lit: true, w: 130, h: 100 }, { t: 0.74, side: 1, lit: true, w: 120, h: 94 },
      ]
    : [
        { t: 0.1, side: -1, lit: true, w: 170, h: 130 }, { t: 0.38, side: -1, lit: true, w: 150, h: 116 }, { t: 0.64, side: -1, lit: false, w: 130, h: 104 },
        { t: 0.24, side: 1, lit: true, w: 160, h: 124 }, { t: 0.5, side: 1, lit: [true, false], w: 140, h: 108 }, { t: 0.76, side: 1, lit: true, w: 120, h: 96 },
      ];
  // the lane lights one more window for every neighbour she has served (two glow to begin with)
  const litN = 2 + (o.served || 0);
  const ranked = (list) => list.slice().sort((p, q) => (p.t ?? 0) - (q.t ?? 0)).forEach((h, i) => { h.lit = i < litN; });
  ranked(spec2);
  let laneInfo;
  if (land) {
    laneInfo = laneWithHouses(g, rnd, {
      W, H, horizon: ground + 2, y0: H * 0.725, x0: W * 0.335, x1: hillX + hillW * 0.05, laneW: 230 * u, u,
      houses: spec2.map((h) => ({ ...h, lit: dark ? false : h.lit })), sway: 0.015,
    });
  } else {
    // a row of houses along the far lane, above the bakery's sign
    const row = [[0.08, 120, 92, true], [0.22, 100, 80, true], [0.36, 126, 98, true], [0.5, 96, 76, true], [0.62, 118, 92, true], [0.93, 104, 84, true]].map((r, i) => { r[3] = i < litN; return r; });
    laneInfo = { houses: [] };
    const baseY = ground + 6 * u;
    row.forEach(([fx, w, h, lit], i) => {
      const bw2 = w * u * (i % 2 ? 0.92 : 1);
      laneHouse(g, rnd, W * fx - bw2 / 2, baseY + (i % 2) * 8 * u, bw2, h * u * (i % 2 ? 0.92 : 1), { lit: dark ? false : lit, windows: 2, spill: 0.36, chimneyAt: i % 2 ? 0.2 : 0.72 });
    });
  }
  // pines at the lane's edge
  if (land) {
    pine(g, rnd, W * 0.03, H * 0.72, 200 * u, { lights: true });
    pine(g, rnd, W * 0.44, H * 0.585, 100 * u);
  } else {
    pine(g, rnd, W * 0.035, H * 0.37, 120 * u, { lights: true });
    pine(g, rnd, W * 0.7, H * 0.355, 90 * u);
  }

  // the bakery
  // the bakery is sized by the window's height as well as its width, so that its sign is whole on a wide window and on
  // a phone on its side; a phone on its side also puts it at the right edge, clear of the buttons
  const side = land && H < 480;
  const base = land ? H * (side ? 0.88 : 0.725) : W < 600 ? H * 0.57 : H * 0.7;
  const bw = land ? Math.min(W * 0.45, (base - (side ? 80 : 96)) / 0.9555) : W * 0.88;
  const bx = land ? (side ? W - 0.97 * bw - 14 - (o.ins?.right || 0) : W * 0.468) : W * 0.06;
  const ub = land ? bw / (0.45 * 1024) : u;
  const anchors = bakeryFront(g, rnd, bx, base, bw, {
    wallH: land ? bw * 0.64 : bw * 0.36,
    roofH: land ? bw * 0.16 : bw * 0.08,
    signH: land ? bw * 0.21 : bw * 0.15,
    marqueeW: bw * 0.97,
    signShift: 0.0,
  });

  // lamp post with a cold lantern on its hook, left of the bakery
  const lampX = land ? bx - 30 * u : W * 0.035;
  const lampH = land ? 250 * u : 190 * u;
  lampPost(g, lampX, base + 14, lampH, { hook: true, glowR: 0.7 });
  // Tristan's unlit lantern waits on the hook
  const lx = lampX + lampH * 0.15;
  const ly = base + 14 - lampH * 0.72;
  const lant = rectPath(lx - 9, ly, 18, 26, 4);
  candy(g, lant, { light: '#6B7FC4', base: '#25407E', dark: '#0C1633', rim: 'rgba(160,190,255,.4)', bx: lx, by: ly + 10, br: 20, gloss: 0.6 });
  g.strokeStyle = '#25407E';
  g.lineWidth = 2;
  g.beginPath(); g.arc(lx, ly - 2, 6, Math.PI, 0); g.stroke();

  // lower snow, in front of the building, with a calm area for buttons
  const fy = base - 2;
  const edge = (x) => fy + 14 + Math.sin(x / 130 + 1) * 8 + Math.sin(x / 47) * 3;
  const fg = new Path2D();
  fg.moveTo(-10, H + 10);
  for (let x = -10; x <= W + 10; x += 20) fg.lineTo(x, edge(x));
  fg.lineTo(W + 10, H + 10);
  fg.closePath();
  g.save();
  g.clip(fg);
  g.fillStyle = vgrad(g, fy, H, [[0, '#9DB8E8'], [0.35, '#6F95D6'], [1, '#2E4F96']]);
  g.fillRect(0, fy - 10, W, H);
  glow(g, anchors.door.x, fy + 40, bw * 0.55, '255,170,80', 0.55);
  glow(g, anchors.win.x + anchors.win.w / 2, fy + 34, bw * 0.5, '255,160,70', 0.45);
  // big soft drifts with a lit upper rim
  for (let i = 0; i < 6; i++) {
    const y = fy + 60 + rnd() * (H - fy - 40);
    const x = rnd() * W;
    const rw = rnd.range(120, 320);
    const rh = rw * 0.16;
    g.save();
    g.translate(x, y); g.scale(1, rh / rw);
    const gr = g.createRadialGradient(-rw * 0.2, -rw * 0.5, 0, 0, 0, rw);
    gr.addColorStop(0, 'rgba(210,228,255,.5)');
    gr.addColorStop(0.6, 'rgba(160,190,240,.14)');
    gr.addColorStop(1, 'rgba(160,190,240,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rw, 0, 7); g.fill(); g.restore();
    g.save();
    g.translate(x, y + rh * 0.6); g.scale(1, 0.2);
    const sg = g.createRadialGradient(0, 0, 0, 0, 0, rw * 0.9);
    sg.addColorStop(0, 'rgba(20,50,130,.32)');
    sg.addColorStop(1, 'rgba(20,50,130,0)');
    g.fillStyle = sg; g.beginPath(); g.arc(0, 0, rw * 0.9, 0, 7); g.fill(); g.restore();
  }
  for (let i = 0; i < 300; i++) {
    g.fillStyle = rgba('#FFFFFF', rnd.range(0.2, 0.9));
    g.fillRect(rnd() * W, fy + rnd() * (H - fy), rnd.range(1, 2.4), rnd.range(1, 1.6));
  }
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.6)';
  g.lineWidth = 1.8;
  g.beginPath();
  for (let x = -10; x <= W + 10; x += 20) (x === -10 ? g.moveTo(x, edge(x)) : g.lineTo(x, edge(x)));
  g.stroke();

  // footprints from the lane to the door
  const fp = [];
  const sx = land ? W * 0.3 : W * 0.4;
  const sy = H * 0.99;
  const ex = anchors.door.x - 16 * u;
  const ey = base + 22;
  for (let i = 0; i < 17; i++) {
    const t = i / 16;
    fp.push([sx + (ex - sx) * t + Math.sin(t * 4) * 12, sy + (ey - sy) * Math.pow(t, 0.8), -0.5]);
  }
  footprints(g, fp, 8 * u);

  grain(g, W, H, 0.055);
  return {
    anchors: {
      audrey: { x: anchors.door.x - 6 * ub, y: base + 20, h: land ? 232 * ub : Math.min(250 * u, H * 0.2) },
      biscuit: { x: anchors.door.x - bw * 0.16, y: base + 26, s: land ? 110 * ub : 100 * u },
      moon: moonPos,
      door: anchors.door,
      sign: anchors.sign,
      houses: laneInfo.houses,
    },
    fx: {
      flakes: dark ? 170 : kit.flakes,
      glows: anchors.glowPts,
      smoke: [{ x: anchors.chimney.x, y: anchors.chimney.y }],
      twinkle: starPts.filter((s) => s.r > 1.2),
    },
  };
}

export const SCENES = {
  title: drawTitle,
  c1: rooms.drawC1,
  c2: rooms.drawC2,
  c3: rooms.drawC3,
  c4: rooms.drawC4,
  c5: rooms.drawC5,
  op1: (g, W, H) => drawTitle(g, W, H, { dark: true }),
  op2: rooms.drawOp2,
  window: rooms.drawWindow,
  studio: rooms.drawStudio,
  book: rooms.drawBook,
};

export function bakeScene(name, W, H, dpr = 1, opts = {}) {
  const fn = SCENES[name];
  if (!fn) throw new Error(`no scene ${name}`);
  return bake(W, H, dpr, (g) => fn(g, W, H, opts));
}
