// Scene building blocks. Everything draws in CSS pixels on a context that is already scaled.
import { PAL, mix, rgba, lighten, darken } from './palette.js';
import { candy, spec, glow, contact, ellipsePath, rectPath, polyPath, bead } from './candy.js';

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/** Scale used for baked scenes: dpr capped at 2 and at most 2.4 megapixels. */
export function bakeScale(W, H, dpr = 1) {
  return Math.max(0.5, Math.min(2, dpr || 1, Math.sqrt(2.4e6 / (W * H))));
}

export function bake(W, H, dpr, fn) {
  const s = bakeScale(W, H, dpr);
  const c = makeCanvas(W * s, H * s);
  const g = c.getContext('2d');
  g.scale(c.width / W, c.height / H);
  const out = fn(g, W, H);
  return { canvas: c, ...(out || {}) };
}

export function vgrad(g, y0, y1, stops, x = 0) {
  const gr = g.createLinearGradient(x, y0, x, y1);
  stops.forEach(([o, c]) => gr.addColorStop(o, c));
  return gr;
}

let noiseCanvas = null;
export function noiseTile() {
  if (noiseCanvas) return noiseCanvas;
  const c = makeCanvas(64, 64);
  const g = c.getContext('2d');
  const d = g.createImageData(64, 64);
  let s = 12345;
  for (let i = 0; i < d.data.length; i += 4) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const v = (s >>> 24) & 255;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  noiseCanvas = c;
  return c;
}

/** Fine grain over a baked scene so big gradients never band. */
export function grain(g, W, H, alpha = 0.05) {
  g.save();
  g.globalAlpha = alpha;
  g.globalCompositeOperation = 'overlay';
  g.fillStyle = g.createPattern(noiseTile(), 'repeat');
  g.fillRect(0, 0, W, H);
  g.restore();
}

export function skyFill(g, W, y1, stops) {
  g.fillStyle = vgrad(g, 0, y1, [[0, stops[0]], [0.55, stops[1]], [1, stops[2]]]);
  g.fillRect(0, 0, W, y1);
}

export function stars(g, W, H, rnd, n, maxY, opts = {}) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const x = rnd() * W;
    const y = Math.pow(rnd(), 1.4) * maxY;
    const r = rnd() < 0.12 ? rnd.range(1.4, 2.2) : rnd.range(0.5, 1.2);
    const a = (1 - y / maxY * 0.6) * rnd.range(0.4, 1);
    g.fillStyle = rgba(opts.color || '#E8F3FF', a);
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    if (r > 1.3) {
      g.strokeStyle = rgba('#E8F3FF', a * 0.5);
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(x - r * 3, y); g.lineTo(x + r * 3, y);
      g.moveTo(x, y - r * 3); g.lineTo(x, y + r * 3);
      g.stroke();
    }
    pts.push({ x, y, r });
  }
  return pts;
}

export function moon(g, x, y, r) {
  glow(g, x, y, r * 3.6, '160,190,255', 0.28);
  glow(g, x, y, r * 2.0, '210,225,255', 0.35);
  const p = ellipsePath(x, y, r, r);
  candy(g, p, { light: '#FFFFFF', base: '#E8F3FF', dark: '#A9C2EC', rim: 'rgba(255,255,255,0)', bx: x, by: y, br: r, gloss: 0.5 });
  g.save();
  g.clip(p);
  g.fillStyle = 'rgba(110,140,200,.22)';
  [[-0.3, -0.2, 0.2], [0.25, 0.1, 0.26], [-0.1, 0.4, 0.14], [0.35, -0.4, 0.12], [-0.45, 0.2, 0.1]].forEach(([dx, dy, rr]) => {
    g.beginPath();
    g.ellipse(x + dx * r, y + dy * r, rr * r, rr * r * 0.9, 0, 0, 7);
    g.fill();
  });
  g.restore();
}

/** A wavy ridge path: sum of two sines plus jitter. Returns points. */
export function ridge(rnd, W, y, amp, wl, phase = 0, step = 14) {
  const pts = [];
  const p2 = rnd() * 6;
  for (let x = -step; x <= W + step; x += step) {
    pts.push([x, y + Math.sin(x / wl + phase) * amp + Math.sin(x / (wl * 0.43) + p2) * amp * 0.45 + rnd.range(-1, 1) * amp * 0.05]);
  }
  return pts;
}
export function fillRidge(g, pts, bottom, fill) {
  g.beginPath();
  g.moveTo(pts[0][0], bottom);
  pts.forEach(([x, y]) => g.lineTo(x, y));
  g.lineTo(pts[pts.length - 1][0], bottom);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}

/** Far hills in layered blue, with mist between them. */
export function hills(g, W, rnd, baseY, layers, bottom) {
  layers.forEach((L, i) => {
    const pts = ridge(rnd, W, baseY - (layers.length - i) * L.lift, L.amp, L.wl, L.phase ?? i * 1.7);
    fillRidge(g, pts, bottom, vgrad(g, baseY - L.amp * 3 - (layers.length - i) * L.lift, bottom, [[0, L.top], [1, L.bot]]));
    // snow glints along each crest
    g.strokeStyle = rgba(L.crest || '#BFD9F5', 0.4);
    g.lineWidth = 1.5;
    g.beginPath();
    pts.forEach(([x, y], k) => (k ? g.lineTo(x, y + 1) : g.moveTo(x, y + 1)));
    g.stroke();
    // mist band
    const mist = g.createLinearGradient(0, pts[0][1] - 4, 0, pts[0][1] + 60);
    mist.addColorStop(0, rgba(L.mist || '#7FA6DE', 0));
    mist.addColorStop(0.5, rgba(L.mist || '#7FA6DE', 0.22));
    mist.addColorStop(1, rgba(L.mist || '#7FA6DE', 0));
    g.fillStyle = mist;
    g.fillRect(0, pts[0][1] - 4, W, 64);
  });
}

/** Snow ground: bands, drifts, long blue shadows and glints. */
export function snowGround(g, W, H, rnd, topY, opts = {}) {
  const c = opts.colors || ['#BFD9F5', '#7FA6DE', '#3E67AE'];
  const pts = ridge(rnd, W, topY, opts.amp ?? 8, opts.wl ?? 170, opts.phase ?? 0.5);
  g.save();
  g.beginPath();
  g.moveTo(-20, H + 20);
  pts.forEach(([x, y]) => g.lineTo(x, y));
  g.lineTo(W + 20, H + 20);
  g.closePath();
  g.clip();
  g.fillStyle = vgrad(g, topY - 10, H, [[0, c[0]], [0.35, mix(c[0], c[1], 0.6)], [0.7, c[1]], [1, c[2]]]);
  g.fillRect(0, topY - 30, W, H);
  // long shadows
  const n = opts.shadows ?? 12;
  for (let i = 0; i < n; i++) {
    const y = topY + 12 + Math.pow(rnd(), 1.3) * (H - topY);
    const w = rnd.range(0.2, 0.55) * W;
    const x = rnd.range(-0.1, 1) * W;
    const h = 6 + (y - topY) * 0.07;
    const gr = g.createRadialGradient(x, y, 0, x, y, w / 2);
    gr.addColorStop(0, rgba(opts.shadow || '#1E3C8C', 0.32));
    gr.addColorStop(1, rgba(opts.shadow || '#1E3C8C', 0));
    g.save();
    g.translate(0, y);
    g.scale(1, h / (w / 2));
    g.translate(0, -y);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, w / 2, 0, 7);
    g.fill();
    g.restore();
  }
  // soft light mounds
  for (let i = 0; i < (opts.mounds ?? 7); i++) {
    const y = topY + 30 + rnd() * (H - topY - 30);
    const x = rnd() * W;
    const rw = rnd.range(60, 190) * (0.6 + (y - topY) / (H - topY));
    const rh = rw * 0.13;
    const gr = g.createRadialGradient(x - rw * 0.2, y - rh * 0.6, 0, x, y, rw);
    gr.addColorStop(0, rgba(opts.hi || '#FFFFFF', 0.28));
    gr.addColorStop(1, rgba(opts.hi || '#FFFFFF', 0));
    g.save();
    g.translate(x, y);
    g.scale(1, rh / rw);
    g.translate(-x, -y);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, rw, 0, 7);
    g.fill();
    g.restore();
  }
  // glints
  const glints = opts.glints ?? 260;
  for (let i = 0; i < glints; i++) {
    const y = topY + rnd() * (H - topY);
    const x = rnd() * W;
    g.fillStyle = rgba('#FFFFFF', rnd.range(0.15, 0.85));
    const s = 0.8 + rnd() * 1.1;
    g.fillRect(x, y, s * 1.6, s);
  }
  g.restore();
  // crest light line
  g.strokeStyle = rgba('#FFFFFF', 0.5);
  g.lineWidth = 1.6;
  g.beginPath();
  pts.forEach(([x, y], k) => (k ? g.lineTo(x, y + 0.5) : g.moveTo(x, y + 0.5)));
  g.stroke();
  return pts;
}

/** Thick icing-like snow: a cap along a line with rounded drips below it. */
export function dripCap(g, x0, y0, x1, y1, thick, rnd, ramp = PAL.snow, o = {}) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len; // normal pointing down-ish
  const sgn = ny >= 0 ? 1 : -1;
  const p = new Path2D();
  const up = o.up ?? thick * 0.25;
  p.moveTo(x0 - nx * sgn * up, y0 - ny * sgn * up);
  p.lineTo(x1 - nx * sgn * up, y1 - ny * sgn * up);
  // the lower edge from x1 back to x0 with drips
  const count = Math.max(3, Math.round(len / (o.dripW ?? 26)));
  const w = len / count;
  for (let i = count - 1; i >= 0; i--) {
    const ax = x0 + (dx * (i + 1)) / count;
    const ay = y0 + (dy * (i + 1)) / count;
    const bx = x0 + (dx * i) / count;
    const by = y0 + (dy * i) / count;
    const L = thick * (rnd() < 0.35 ? rnd.range(1.3, 2.4) : rnd.range(0.7, 1.15));
    const sx = nx * sgn;
    const sy = ny * sgn;
    // from (ax,ay)+thick down to a drip and back up
    p.lineTo(ax + sx * thick, ay + sy * thick);
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    p.bezierCurveTo(ax + sx * (thick + L * 0.1) - dx / len * w * 0.05, ay + sy * (thick + L * 0.45), mx + sx * (thick + L) + dx / len * w * 0.22, my + sy * (thick + L), mx + sx * (thick + L), my + sy * (thick + L));
    p.bezierCurveTo(mx + sx * (thick + L) - dx / len * w * 0.22, my + sy * (thick + L), bx + sx * (thick + L * 0.1), by + sy * (thick + L * 0.45), bx + sx * thick, by + sy * thick);
  }
  p.closePath();
  const minx = Math.min(x0, x1) - thick;
  const maxx = Math.max(x0, x1) + thick;
  const miny = Math.min(y0, y1) - thick;
  const maxy = Math.max(y0, y1) + thick * 2.6;
  candy(g, p, { light: ramp[0], base: ramp[1], dark: ramp[2], rim: o.rim || 'rgba(255,255,255,0)', bx: (minx + maxx) / 2, by: (miny + maxy) / 2, br: Math.max(maxx - minx, 40) / 2.4, gloss: 0.7 });
  return p;
}

/** Light pouring out of a window onto the snow: a warm spill, source-over. */
export function windowSpill(g, x, y, w, h, spillH, rgb = '255,160,70', a = 0.5) {
  glow(g, x + w / 2, y + h / 2, w * 2.6, rgb, a * 0.55);
  g.save();
  const gr = g.createLinearGradient(0, y + h, 0, y + h + spillH);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(x, y + h);
  g.lineTo(x + w, y + h);
  g.lineTo(x + w * 1.7, y + h + spillH);
  g.lineTo(x - w * 0.7, y + h + spillH);
  g.closePath();
  g.fill();
  g.restore();
}

/** A lit window: glass gradient, mullions, a warm core. Returns nothing. */
export function litWindow(g, x, y, w, h, o = {}) {
  const lit = o.lit !== false;
  const r = o.r ?? Math.min(w, h) * 0.12;
  const path = rectPath(x, y, w, h, r);
  if (lit) {
    g.fillStyle = vgrad(g, y, y + h, [[0, '#FFE3A8'], [0.55, '#FFC46B'], [1, '#FF9E3F']]);
    g.fill(path);
    // soft core
    g.save();
    g.clip(path);
    glow(g, x + w / 2, y + h * 0.7, Math.max(w, h) * 0.8, '255,240,200', 0.7);
    g.restore();
  } else {
    g.fillStyle = vgrad(g, y, y + h, [[0, '#25407E'], [1, '#0C1633']]);
    g.fill(path);
    g.save();
    g.clip(path);
    g.fillStyle = 'rgba(160,190,255,.18)';
    g.beginPath();
    g.moveTo(x, y + h * 0.5);
    g.lineTo(x + w * 0.6, y);
    g.lineTo(x + w, y);
    g.lineTo(x, y + h * 0.9);
    g.fill();
    g.restore();
  }
  // frame
  g.lineWidth = Math.max(2, w * 0.07);
  g.strokeStyle = o.frame || (lit ? '#3E2014' : '#14244F');
  g.stroke(path);
  if (o.bars !== false) {
    g.beginPath();
    g.moveTo(x + w / 2, y);
    g.lineTo(x + w / 2, y + h);
    g.moveTo(x, y + h * 0.5);
    g.lineTo(x + w, y + h * 0.5);
    g.stroke();
  }
  // sill with snow
  g.fillStyle = PAL.snow[0];
  g.beginPath();
  g.roundRect ? g.roundRect(x - w * 0.08, y + h - 1, w * 1.16, Math.max(4, h * 0.1), 3) : g.rect(x - w * 0.08, y + h - 1, w * 1.16, 4);
  g.fill();
}

/** A small lane house in deep blue with a glossy icing roof. */
export function laneHouse(g, rnd, x, base, w, h, o = {}) {
  const body = o.body || ['#3A5FB0', '#25407E', '#14244F'];
  const roofH = h * 0.55;
  contact(g, x + w * 0.5, base, w * 0.7, w * 0.08, 'rgba(10,18,48,.5)');
  const b = rectPath(x, base - h, w, h, 3);
  candy(g, b, { light: body[0], base: body[1], dark: body[2], rim: 'rgba(255,190,120,.22)', bx: x + w * 0.4, by: base - h * 0.6, br: Math.max(w, h) * 0.7, gloss: 0.4 });
  // roof
  const rp = polyPath([[x - w * 0.1, base - h + 2], [x + w / 2, base - h - roofH], [x + w * 1.1, base - h + 2]]);
  candy(g, rp, { light: PAL.snow[0], base: PAL.snow[1], dark: PAL.snow[2], rim: 'rgba(255,255,255,0)', bx: x + w * 0.4, by: base - h - roofH * 0.3, br: w * 0.8, gloss: 0.7 });
  dripCap(g, x - w * 0.1, base - h + 1, x + w * 1.1, base - h + 1, Math.max(3, w * 0.06), rnd, PAL.snow, { up: 0, dripW: Math.max(9, w * 0.2) });
  if (o.chimney !== false) {
    const cx = x + w * (o.chimneyAt ?? 0.72);
    const ch = rectPath(cx, base - h - roofH * 0.7, w * 0.14, roofH * 0.55, 1.5);
    candy(g, ch, { light: '#6B7FC4', base: '#3A5FB0', dark: '#223A7A', rim: 'rgba(0,0,0,0)', bx: cx, by: base - h - roofH * 0.5, br: w * 0.2, gloss: 0.3 });
    g.fillStyle = PAL.snow[0];
    g.beginPath();
    g.ellipse(cx + w * 0.07, base - h - roofH * 0.7, w * 0.1, w * 0.035, 0, 0, 7);
    g.fill();
  }
  const ww = w * 0.2;
  const wh = ww * 1.15;
  const wins = o.windows ?? 2;
  const lit = o.lit ?? true;
  for (let i = 0; i < wins; i++) {
    const wx = x + w * ((i + 1) / (wins + 1)) - ww / 2;
    const wy = base - h * 0.78;
    if (lit) windowSpill(g, wx, wy, ww, wh, h * 0.5, '255,160,70', o.spill ?? 0.4);
    litWindow(g, wx, wy, ww, wh, { lit: Array.isArray(lit) ? lit[i] : lit });
  }
  // door
  const dw = w * 0.18;
  const door = rectPath(x + w * 0.5 - dw / 2, base - h * 0.45, dw, h * 0.45, 3);
  const dc = o.door || ['#A86A45', '#3E2014'];
  g.fillStyle = vgrad(g, base - h * 0.45, base, [[0, dc[0]], [1, dc[1]]]);
  g.fill(door);
  g.fillStyle = '#FFE3A8';
  g.beginPath(); g.arc(x + w * 0.5 + dw * 0.28, base - h * 0.2, Math.max(1, w * 0.012), 0, 7); g.fill();
}

/** A pine tree dusted with snow. */
export function pine(g, rnd, x, base, h, o = {}) {
  const w = h * 0.5;
  contact(g, x, base, w * 0.5, w * 0.07, 'rgba(10,18,48,.4)');
  const trunk = rectPath(x - w * 0.05, base - h * 0.14, w * 0.1, h * 0.16, 1);
  g.fillStyle = '#3E2014';
  g.fill(trunk);
  const tiers = o.tiers ?? 4;
  const green = o.green || ['#2FB38F', '#17705D', '#0E4A42'];
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const yb = base - h * 0.1 - t * h * 0.62;
    const tw = w * (1 - t * 0.62) * 0.5;
    const th = h * 0.36;
    const p = polyPath([[x - tw, yb], [x, yb - th], [x + tw, yb]]);
    candy(g, p, { light: lighten(green[0], 0.1), base: green[1], dark: green[2], rim: 'rgba(120,200,255,.25)', bx: x - tw * 0.3, by: yb - th * 0.5, br: tw * 1.2, gloss: 0.35 });
    // snow on the tier
    const sp = polyPath([[x - tw * 0.92, yb - 1], [x - tw * 0.2, yb - th * 0.82], [x, yb - th], [x + tw * 0.2, yb - th * 0.82], [x + tw * 0.92, yb - 1], [x + tw * 0.62, yb + 3], [x + tw * 0.3, yb - 2], [x, yb + 3], [x - tw * 0.3, yb - 2], [x - tw * 0.62, yb + 3]]);
    candy(g, sp, { light: '#FFFFFF', base: PAL.snow[0], dark: PAL.snow[1], rim: 'rgba(255,255,255,0)', bx: x - tw * 0.3, by: yb - th * 0.5, br: tw * 1.1, gloss: 0.8 });
  }
  if (o.lights) {
    const cols = ['#FFC46B', '#FF86B3', '#7BE0BC'];
    for (let i = 0; i < 9; i++) {
      const t = rnd();
      const yy = base - h * (0.18 + t * 0.6);
      const xx = x + (rnd() - 0.5) * w * (1 - t) * 0.8;
      glow(g, xx, yy, 9, '255,200,120', 0.6);
      g.fillStyle = cols[i % 3];
      g.beginPath();
      g.arc(xx, yy, 2, 0, 7);
      g.fill();
    }
  }
}

/** A lamp post with a warm glow. */
export function lampPost(g, x, base, h, o = {}) {
  contact(g, x, base, h * 0.12, h * 0.02, 'rgba(10,18,48,.5)');
  const post = rectPath(x - h * 0.012, base - h, h * 0.024, h, 2);
  candy(g, post, { light: '#6B7FC4', base: '#25407E', dark: '#0C1633', rim: 'rgba(0,0,0,0)', bx: x, by: base - h / 2, br: h * 0.05, gloss: 0.4 });
  const lamp = rectPath(x - h * 0.04, base - h - h * 0.09, h * 0.08, h * 0.1, h * 0.02);
  glow(g, x, base - h - h * 0.04, h * (o.glowR ?? 0.55), '255,174,75', 0.55);
  g.fillStyle = vgrad(g, base - h - h * 0.09, base - h, [[0, '#FFE3A8'], [1, '#FF9E3F']]);
  g.fill(lamp);
  g.strokeStyle = '#14244F';
  g.lineWidth = 2;
  g.stroke(lamp);
  const cap = polyPath([[x - h * 0.055, base - h - h * 0.09], [x, base - h - h * 0.14], [x + h * 0.055, base - h - h * 0.09]]);
  g.fillStyle = PAL.snow[0];
  g.fill(cap);
  if (o.hook) {
    g.strokeStyle = '#25407E';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(x, base - h * 0.78);
    g.quadraticCurveTo(x + h * 0.14, base - h * 0.84, x + h * 0.15, base - h * 0.72);
    g.stroke();
  }
}

/** Footprints leading somewhere: pairs of little ellipses. */
export function footprints(g, pts, size = 7) {
  pts.forEach(([x, y, a], i) => {
    const side = i % 2 ? 1 : -1;
    const px = x + Math.cos(a + 1.57) * size * 0.9 * side;
    const py = y + Math.sin(a + 1.57) * size * 0.9 * side * 0.4;
    g.save();
    g.translate(px, py);
    g.rotate(a * 0.25);
    g.fillStyle = 'rgba(40,70,150,.34)';
    g.beginPath();
    g.ellipse(0, 0, size * 0.9, size * 0.42, 0, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)';
    g.beginPath();
    g.ellipse(-size * 0.1, -size * 0.18, size * 0.7, size * 0.18, 0, 0, 7);
    g.fill();
    g.restore();
  });
}

/** Cursive text with a dark edge and a cream highlight (title sign lettering). */
export function signText(g, text, x, y, size, o = {}) {
  g.save();
  g.font = `700 ${size}px "Lobster Two", "Pacifico", cursive`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = size * 0.1;
  g.strokeStyle = o.edge || PAL.cherry[2];
  g.strokeText(text, x, y + size * 0.03);
  const gr = g.createLinearGradient(0, y - size * 0.5, 0, y + size * 0.5);
  gr.addColorStop(0, o.top || '#FFD0E2');
  gr.addColorStop(0.55, o.mid || '#FFB3CF');
  gr.addColorStop(1, o.bot || '#FF86B3');
  g.fillStyle = gr;
  g.fillText(text, x, y);
  g.globalAlpha = 0.55;
  g.fillStyle = '#FFF3DC';
  g.save();
  g.beginPath();
  g.rect(x - 800, y - size * 0.55, 1600, size * 0.34);
  g.clip();
  g.fillText(text, x, y - size * 0.03);
  g.restore();
  g.restore();
}

export { PAL, rgba, mix, lighten, darken, candy, spec, glow, contact, ellipsePath, rectPath, polyPath, bead };
