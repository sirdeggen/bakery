// The decorating studio's cake: drawn in a three-quarter view on a turntable, from a list of operations.
// Decorations live in cake space (surface, angle, radius or height) so they turn with the cake.
import { PAL, SPONGE, ICING, lighten, darken, rgba, mix } from './palette.js';
import { candy, spec, ellipsePath, contact, bead } from './candy.js';
import { rng } from './rng.js';

export const K = 0.36; // how flat the top ellipse is
export const TOPPERS = ['cherry', 'star', 'candle', 'leaf', 'snowflake', 'heart', 'bell', 'pine'];
export const TOPPER_NAMES = ['Cherry', 'Star', 'Candle', 'Mint leaf', 'Snowflake', 'Heart', 'Bell', 'Little tree'];
const SPRINKLE = ['#FF86B3', '#7BE0BC', '#FFC46B', '#5E8FE0', '#FFFFFF'];

export const baseSize = (base, R) => ({ round: { R, h: R * 0.42 }, tall: { R: R * 0.92, h: R * 0.82 }, square: { R: R * 0.92, h: R * 0.42 }, cupcake: { R: R * 0.62, h: R * 0.46 } }[base]);

/** Cake space to screen. surface 0: top (r in percent of the radius), 1: side (r is height percent from the top). */
export function project(cake, op, geo, rot) {
  const a = ((op.a + rot) * Math.PI) / 180;
  if (op.s === 0) {
    const rr = (op.r / 100) * geo.R * (cake.base === 'cupcake' ? 0.9 : 1);
    return { x: geo.cx + Math.sin(a) * rr, y: geo.top + -Math.cos(a) * rr * K, front: true, depth: -Math.cos(a) };
  }
  // side: visible when its angle faces the viewer
  const front = Math.cos(a) > -0.05;
  return { x: geo.cx + Math.sin(a) * geo.R * 0.99, y: geo.top + (geo.R * K) * Math.cos(a) + (op.r / 100) * geo.h, front, depth: Math.cos(a) };
}

/** Screen to cake space: returns { s, a, r } or null when the point is not on the cake. */
export function unproject(cake, geo, rot, x, y) {
  const dx = (x - geo.cx) / geo.R;
  const dy = (y - geo.top) / (geo.R * K);
  const rr = Math.hypot(dx, dy);
  if (rr <= 0.98) {
    const a = ((Math.atan2(dx, -dy) * 180) / Math.PI - rot + 720) % 360;
    return { s: 0, a: Math.round(a) % 360, r: Math.round(Math.min(100, (rr / (cake.base === 'cupcake' ? 0.9 : 1)) * 100)) };
  }
  if (Math.abs(dx) <= 1 && y >= geo.top && y <= geo.top + geo.R * K + geo.h + 4) {
    const sx = Math.max(-1, Math.min(1, dx));
    const front = Math.asin(sx);
    const a = (((front * 180) / Math.PI - rot + 720) % 360 + 360) % 360;
    const edgeY = geo.top + geo.R * K * Math.cos(front);
    const h = ((y - edgeY) / geo.h) * 100;
    if (h >= -2 && h <= 102) return { s: 1, a: Math.round(a) % 360, r: Math.round(Math.max(0, Math.min(100, h))) };
  }
  return null;
}

function bodyColors(sponge) {
  const c = SPONGE[sponge] || SPONGE.vanilla;
  return [lighten(c, 0.3), c, darken(c, 0.38)];
}

function cylinder(g, geo, ramp, o = {}) {
  const { cx, top, R, h } = geo;
  const side = new Path2D();
  side.moveTo(cx - R, top);
  side.lineTo(cx - R, top + h);
  side.ellipse(cx, top + h, R, R * K, 0, Math.PI, 0, true);
  side.lineTo(cx + R, top);
  side.ellipse(cx, top, R, R * K, 0, 0, Math.PI, false);
  side.closePath();
  const gr = g.createLinearGradient(cx - R, 0, cx + R, 0);
  gr.addColorStop(0, ramp[2]);
  gr.addColorStop(0.28, ramp[0]);
  gr.addColorStop(0.55, ramp[1]);
  gr.addColorStop(1, ramp[2]);
  g.fillStyle = gr;
  g.fill(side);
  g.save();
  g.clip(side);
  // crumb texture
  const rnd = rng(77);
  g.fillStyle = rgba(darken(ramp[1], 0.4), 0.18);
  for (let i = 0; i < 70; i++) { g.beginPath(); g.arc(cx + (rnd() * 2 - 1) * R, top + R * K + rnd() * h, 1.4, 0, 7); g.fill(); }
  g.restore();
  const topP = ellipsePath(cx, top, R, R * K);
  g.fillStyle = o.topFill || ramp[0];
  g.fill(topP);
  return { side, topP };
}

export function geometry(cake, W, H) {
  const R0 = Math.min(W * 0.3, H * 0.34);
  const b = baseSize(cake.base, R0);
  const cx = W / 2;
  const plateY = H * 0.78;
  const top = plateY - b.h - b.R * K * 0.5 - H * 0.02;
  return { cx, top, R: b.R, h: b.h, plateY, plateR: R0 * 1.2, base: cake.base };
}

function drawPlate(g, geo) {
  const { cx, plateY, plateR } = geo;
  contact(g, cx, plateY + plateR * K * 0.7, plateR * 1.1, plateR * K * 0.5, 'rgba(8,16,40,.5)');
  const p = ellipsePath(cx, plateY, plateR, plateR * K);
  candy(g, p, { light: '#FFFFFF', base: PAL.snow[0], dark: PAL.snow[2], rim: 'rgba(255,255,255,.4)', bx: cx - plateR * 0.2, by: plateY - plateR * 0.1, br: plateR, gloss: 0.8 });
  g.strokeStyle = PAL.gold[1];
  g.lineWidth = 5;
  g.stroke(ellipsePath(cx, plateY, plateR * 0.96, plateR * K * 0.96));
}

function drip(g, x, y, len, w, color) {
  const p = new Path2D();
  p.moveTo(x - w / 2, y);
  p.lineTo(x - w / 2, y + len - w / 2);
  p.arc(x, y + len - w / 2, w / 2, Math.PI, 0, true);
  p.lineTo(x + w / 2, y);
  p.closePath();
  g.fillStyle = color;
  g.fill(p);
  g.fillStyle = 'rgba(255,255,255,.5)';
  g.fillRect(x - w / 2 + 2, y, 2.4, len - w / 2);
}

export function drawTopper(g, k, x, y, s, t) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const glossy = (path, ramp, bx, by, br) => candy(g, path, { light: ramp[0], base: ramp[1], dark: ramp[2], rim: 'rgba(255,255,255,.3)', bx, by, br, gloss: 1 });
  switch (TOPPERS[k]) {
    case 'cherry': {
      g.strokeStyle = '#3E7A4A'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(8, -30, 18, -28); g.stroke();
      glossy(ellipsePath(0, -2, 14, 14), PAL.cherry, 0, -2, 16); spec(g, -5, -8, 4.4, 2.4, -30);
      break;
    }
    case 'star': {
      const p = new Path2D();
      for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2; const r = i % 2 ? 8 : 20; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r - 14); }
      p.closePath(); glossy(p, PAL.gold, 0, -14, 22); spec(g, -5, -22, 3, 1.6, -30);
      break;
    }
    case 'candle': {
      glossy(new Path2D('M-6 -6 h12 v-34 h-12 Z'), PAL.cream, 0, -24, 22);
      const fl = Math.sin(t * 9) * 1.4;
      g.fillStyle = 'rgba(255,196,107,.5)'; g.beginPath(); g.ellipse(fl * 0.4, -52, 12, 16, 0, 0, 7); g.fill();
      g.fillStyle = '#FFC46B'; g.beginPath(); g.ellipse(fl * 0.4, -50, 4.6, 9, 0, 0, 7); g.fill();
      g.fillStyle = '#FFF6D6'; g.beginPath(); g.ellipse(fl * 0.4, -48, 2.2, 5, 0, 0, 7); g.fill();
      break;
    }
    case 'leaf': {
      glossy(new Path2D('M0 0 C-18 -10 -14 -34 0 -42 C14 -34 18 -10 0 0 Z'), PAL.mint, 0, -22, 24); g.strokeStyle = PAL.mint[3]; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, -38); g.stroke();
      break;
    }
    case 'snowflake': {
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round';
      for (let i = 0; i < 3; i++) { g.save(); g.translate(0, -16); g.rotate((i * Math.PI) / 3); g.beginPath(); g.moveTo(-17, 0); g.lineTo(17, 0); g.stroke(); g.beginPath(); g.moveTo(-11, 0); g.lineTo(-15, -5); g.moveTo(-11, 0); g.lineTo(-15, 5); g.moveTo(11, 0); g.lineTo(15, -5); g.moveTo(11, 0); g.lineTo(15, 5); g.stroke(); g.restore(); }
      break;
    }
    case 'heart': {
      glossy(new Path2D('M0 -2 C-26 -20 -14 -42 0 -30 C14 -42 26 -20 0 -2 Z'), PAL.pink, 0, -22, 26); spec(g, -7, -30, 4, 2, -30);
      break;
    }
    case 'bell': {
      glossy(new Path2D('M0 -40 C-14 -38 -14 -22 -18 -8 H18 C14 -22 14 -38 0 -40 Z'), PAL.gold, 0, -24, 24); g.fillStyle = PAL.gold[3]; g.beginPath(); g.arc(0, -6, 4, 0, 7); g.fill(); spec(g, -6, -30, 3, 6, 0);
      break;
    }
    case 'pine': {
      [[-18, 0], [-14, -14], [-10, -26]].forEach(([w, y], i) => glossy(new Path2D(`M${w} ${y} L0 ${y - 24} L${-w} ${y} Z`), PAL.mint, 0, y - 10, 24));
      g.fillStyle = PAL.cocoa[1]; g.fillRect(-3, 0, 6, 8);
      break;
    }
    default: break;
  }
  g.restore();
}

/** Draw a whole cake. `rot` turns it in degrees. `scale` is for thumbnails. */
export function drawCake(g, W, H, cake, rot = 0, t = 0, opts = {}) {
  const geo = geometry(cake, W, H);
  const body = bodyColors(cake.sponge);
  if (!opts.noPlate) drawPlate(g, geo);
  const { cx, top, R, h } = geo;
  contact(g, cx, geo.plateY - R * 0.04, R * 1.04, R * K * 0.9, 'rgba(8,16,40,.35)');
  if (cake.base === 'square') {
    // a square prism, turned with the plate
    const half = R * 0.78;
    const corners = [45, 135, 225, 315].map((deg) => { const a = ((deg + rot) * Math.PI) / 180; return { a, x: cx + Math.sin(a) * half * Math.SQRT2, y: top - Math.cos(a) * half * Math.SQRT2 * K }; });
    const faces = [0, 1, 2, 3].map((i) => ({ p: corners[i], q: corners[(i + 1) % 4], d: (corners[i].y + corners[(i + 1) % 4].y) / 2 })).filter((f) => f.d > top - 0.1).sort((a, b) => a.d - b.d);
    faces.forEach((f, i) => {
      const path = new Path2D();
      path.moveTo(f.p.x, f.p.y); path.lineTo(f.q.x, f.q.y); path.lineTo(f.q.x, f.q.y + h); path.lineTo(f.p.x, f.p.y + h); path.closePath();
      const gr = g.createLinearGradient(f.p.x, 0, f.q.x, 0);
      gr.addColorStop(0, body[i % 2 ? 1 : 2]); gr.addColorStop(1, body[i % 2 ? 2 : 1]);
      g.fillStyle = gr; g.fill(path);
      g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.5; g.stroke(path);
    });
    const topP = new Path2D(); corners.forEach((c, i) => topP[i ? 'lineTo' : 'moveTo'](c.x, c.y)); topP.closePath();
    g.fillStyle = body[0]; g.fill(topP);
    geo.topPath = topP;
  } else if (cake.base === 'cupcake') {
    // pleated paper case and a swirl
    const cup = new Path2D();
    cup.moveTo(cx - R * 0.95, top + h * 0.2); cup.lineTo(cx - R * 0.7, top + h * 1.4); cup.ellipse(cx, top + h * 1.4, R * 0.7, R * 0.7 * K, 0, Math.PI, 0, true); cup.lineTo(cx + R * 0.95, top + h * 0.2); cup.ellipse(cx, top + h * 0.2, R * 0.95, R * 0.95 * K, 0, 0, Math.PI, false); cup.closePath();
    candy(g, cup, { light: PAL.pink[0], base: PAL.pink[1], dark: PAL.pink[2], rim: 'rgba(255,255,255,.3)', bx: cx - R * 0.3, by: top + h * 0.6, br: R * 1.3, gloss: 0.8 });
    g.save(); g.clip(cup); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(cx + i * R * 0.15, top); g.lineTo(cx + i * R * 0.11, top + h * 1.5); g.stroke(); } g.restore();
    cylinder(g, { cx, top, R: R * 0.95, h: h * 0.3 }, body);
    geo.h = h * 0.3;
    // a frosting dome
    const dome = new Path2D(); dome.ellipse(cx, top, R * 0.9, R * 0.9 * K, 0, 0, Math.PI * 2);
    g.fillStyle = body[0]; g.fill(dome);
  } else {
    cylinder(g, geo, body);
    if (cake.base === 'tall') {
      // a cream filling band between two layers
      g.save(); g.clip(new Path2D(`M${cx - R} ${top} H${cx + R} V${top + h + R * K} H${cx - R} Z`));
      const mid = top + h * 0.5;
      const band = new Path2D(); band.moveTo(cx - R, mid - 6); band.ellipse(cx, mid - 6, R, R * K, 0, Math.PI, 0, true); band.lineTo(cx + R, mid + 6); band.ellipse(cx, mid + 6, R, R * K, 0, 0, Math.PI, false); band.closePath();
      g.fillStyle = PAL.cream[1]; g.fill(band); g.restore();
    }
  }
  const ops = cake.ops || [];
  const rnd = rng(1234);
  const sort = [];
  // glaze first
  ops.forEach((op, i) => { if (op.t === 'glaze') sort.push([0, op, i]); });
  ops.forEach((op, i) => { if (op.t !== 'glaze' && op.t !== 'topper') sort.push([1, op, i]); });
  ops.forEach((op, i) => { if (op.t === 'topper') sort.push([2, op, i]); });
  const topPath = geo.topPath || ellipsePath(cx, top, R * (cake.base === 'cupcake' ? 0.9 : 1), R * K * (cake.base === 'cupcake' ? 0.9 : 1));
  sort.forEach(([, op, i]) => {
    const color = ICING[op.c] || ICING[0];
    const ramp = [lighten(color, 0.45), color, darken(color, 0.35)];
    const r2 = rng(op.a * 31 + op.r * 7 + i * 13 + 5);
    if (op.t === 'glaze') {
      candy(g, topPath, { light: ramp[0], base: ramp[1], dark: ramp[2], rim: 'rgba(255,255,255,.3)', bx: cx - R * 0.3, by: top - R * K * 0.3, br: R, gloss: 1 });
      const n = 4 + Math.floor(r2() * 4);
      for (let k = 0; k < n; k++) {
        const a = ((k / n) * 360 + op.a + rot) * Math.PI / 180;
        const front = Math.cos(a);
        if (front < -0.1) continue;
        const x = cx + Math.sin(a) * R * 0.97;
        const y = top + R * K * Math.cos(a) * 0.97;
        drip(g, x, y, h * (0.2 + r2() * 0.55), Math.max(8, R * 0.09), ramp[1]);
      }
      spec(g, cx - R * 0.4, top - R * K * 0.45, R * 0.18, R * 0.05, -0.2);
    } else if (op.t === 'rosette') {
      const p = project(cake, op, geo, rot);
      if (!p.front) return;
      const rr = 28 * (R / 220);
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; bead(g, p.x + Math.cos(a) * rr * 0.7, p.y + Math.sin(a) * rr * 0.7 * K * 1.6, rr * 0.34, ramp); }
      bead(g, p.x, p.y, rr * 0.4, ramp);
    } else if (op.t === 'dot') {
      const p = project(cake, op, geo, rot);
      if (p.front) bead(g, p.x, p.y, 7 * (R / 220), ramp);
    } else if (op.t === 'pipe') {
      const w = [3, 5, 8][op.w ?? 1] * (R / 220);
      let prev = null;
      (op.p || []).forEach(([a, r]) => {
        const p = project(cake, { ...op, a, r }, geo, rot);
        if (!p.front) { prev = null; return; }
        if (prev) {
          const dist = Math.hypot(p.x - prev.x, p.y - prev.y);
          const n = Math.max(1, Math.round(dist / (w * 1.2)));
          for (let q = 1; q <= n; q++) bead(g, prev.x + ((p.x - prev.x) * q) / n, prev.y + ((p.y - prev.y) * q) / n, w, ramp);
        } else bead(g, p.x, p.y, w, ramp);
        prev = p;
      });
    } else if (op.t === 'sprinkle') {
      (op.p || []).forEach(([a, r], k) => {
        const p = project(cake, { ...op, a, r }, geo, rot);
        if (!p.front) return;
        g.save(); g.translate(p.x, p.y); g.rotate(((a * 7 + k * 53) % 180) * Math.PI / 180);
        g.fillStyle = SPRINKLE[(a + k) % 5]; g.beginPath(); g.roundRect ? g.roundRect(-5, -1.6, 10, 3.2, 1.6) : g.rect(-5, -1.6, 10, 3.2); g.fill(); g.restore();
      });
    } else if (op.t === 'topper') {
      const p = project(cake, op, geo, rot);
      if (!p.front) return;
      drawTopper(g, op.k ?? 0, p.x, p.y, R / 190, t);
    }
  });
  return geo;
}
