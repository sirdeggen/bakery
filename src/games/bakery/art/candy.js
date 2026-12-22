// The candy primitive (DESIGN 6.3): every glossy solid in the game is made with this.
// Works on any CanvasRenderingContext2D. Paths are Path2D objects.

// Inner shadow: darkens the inside of `path` along the side away from the light.
export function innerShadow(g, path, color, blur, ox, oy) {
  g.save();
  g.clip(path);
  g.shadowColor = color;
  g.shadowBlur = blur;
  g.shadowOffsetX = ox;
  g.shadowOffsetY = oy;
  const big = new Path2D();
  big.rect(-4000, -4000, 9000, 9000);
  big.addPath(path);
  g.fillStyle = '#000';
  g.fill(big, 'evenodd');
  g.restore();
}

// A glossy solid. bx,by = centre of the lit gradient, br = radius of the object.
export function candy(g, path, { light, base, dark, rim = 'rgba(255,200,140,.45)', bx, by, br, gloss = 1 }) {
  g.save();
  const rg = g.createRadialGradient(bx - br * 0.3, by - br * 0.4, br * 0.1, bx, by, br * 1.2);
  rg.addColorStop(0, light);
  rg.addColorStop(0.45, base);
  rg.addColorStop(1, dark);
  g.fillStyle = rg;
  g.fill(path);
  innerShadow(g, path, dark, br * 0.35, br * 0.08, br * 0.14);
  g.save();
  g.clip(path);
  g.strokeStyle = rim;
  g.lineWidth = br * 0.12;
  g.translate(0, -br * 0.05);
  g.stroke(path);
  g.restore();
  g.save();
  g.clip(path);
  const sg = g.createRadialGradient(bx - br * 0.35, by - br * 0.45, 0, bx - br * 0.35, by - br * 0.45, br * 0.55);
  sg.addColorStop(0, `rgba(255,255,255,${0.75 * gloss})`);
  sg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sg;
  g.fillRect(bx - br * 2, by - br * 2, br * 4, br * 4);
  g.restore();
  g.restore();
}

// The crisp highlight: call once or twice per object, after candy().
export function spec(g, x, y, w, h, rot) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.fillStyle = 'rgba(255,255,255,.92)';
  g.beginPath();
  g.ellipse(0, 0, w, h, 0, 0, 7);
  g.fill();
  g.restore();
}

// ---- helpers on top of the primitive ----

/** candy() from a palette ramp [light, base, deep, shadow]. */
export function candyRamp(g, path, ramp, box, opts = {}) {
  const [x0, y0, x1, y1] = box;
  candy(g, path, {
    light: ramp[0], base: ramp[1], dark: ramp[2],
    bx: (x0 + x1) / 2, by: (y0 + y1) / 2, br: Math.max(x1 - x0, y1 - y0) / 2, ...opts,
  });
}

export function ellipsePath(cx, cy, rx, ry, rot = 0) {
  const p = new Path2D();
  p.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
  return p;
}
export function rectPath(x, y, w, h, r = 0) {
  const p = new Path2D();
  if (r > 0 && p.roundRect) p.roundRect(x, y, w, h, r);
  else if (r > 0) roundRectManual(p, x, y, w, h, r);
  else p.rect(x, y, w, h);
  return p;
}
function roundRectManual(p, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  p.moveTo(x + r, y);
  p.arcTo(x + w, y, x + w, y + h, r);
  p.arcTo(x + w, y + h, x, y + h, r);
  p.arcTo(x, y + h, x, y, r);
  p.arcTo(x, y, x + w, y, r);
  p.closePath();
}
export function polyPath(pts, close = true) {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  if (close) p.closePath();
  return p;
}

/** A soft contact shadow: a flattened ellipse with a radial falloff. */
export function contact(g, cx, cy, rx, ry, color = 'rgba(8,16,40,.5)') {
  g.save();
  g.translate(cx, cy);
  g.scale(1, ry / rx);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  gr.addColorStop(0, color);
  gr.addColorStop(0.6, color.replace(/[\d.]+\)$/, '0.18)'));
  gr.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
  g.fillStyle = gr;
  g.beginPath();
  g.arc(0, 0, rx, 0, 7);
  g.fill();
  g.restore();
}

/** A radial glow drawn with source-over (never 'lighter' on snow). */
export function glow(g, x, y, r, rgb = '255,160,70', a = 0.5) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(0.4, `rgba(${rgb},${a * 0.4})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

/** A piped bead of icing (cream by default). */
export function bead(g, x, y, r, ramp = ['#FFFFFF', '#FFF3DC', '#E2C48C']) {
  const p = new Path2D();
  p.arc(x, y, r, 0, Math.PI * 2);
  candy(g, p, { light: ramp[0], base: ramp[1], dark: ramp[2], rim: 'rgba(255,255,255,0)', bx: x, by: y, br: r, gloss: 0.9 });
  spec(g, x - r * 0.32, y - r * 0.38, r * 0.3, r * 0.17, -0.5);
}

/** Beads along a polyline. */
export function beadsAlong(g, pts, r, step, ramp) {
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const len = Math.hypot(x1 - x0, y1 - y0);
    for (let d = carry; d < len; d += step) {
      const t = d / len;
      bead(g, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, ramp);
    }
    carry = ((carry - len) % step + step) % step;
    if (carry === 0 && len % step === 0) carry = 0;
  }
}
