// Draws the app icons with no dependencies: a snowy night, two lit houses and a glossy pink-glazed bun.
// Every shape is a signed-distance function rasterised with a one pixel smooth edge (DESIGN 6.9).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const grad = (stops, t) => {
  t = Math.max(0, Math.min(1, t));
  for (let i = 1; i < stops.length; i += 1) if (t <= stops[i][0]) { const [t0, c0] = stops[i - 1]; const [t1, c1] = stops[i]; return mixc(hex(c0), hex(c1), (t - t0) / (t1 - t0 || 1)); }
  return hex(stops[stops.length - 1][1]);
};

// signed distances (negative inside) in the 160 x 160 design space
const sdCircle = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) - r;
const sdEllipse = (cx, cy, rx, ry, rot = 0) => (x, y) => {
  const c = Math.cos(-rot); const s = Math.sin(-rot);
  const dx = x - cx; const dy = y - cy;
  const px = (dx * c - dy * s) / rx; const py = (dx * s + dy * c) / ry;
  return (Math.hypot(px, py) - 1) * Math.min(rx, ry);
};
const sdRRect = (x0, y0, w, h, r) => (x, y) => {
  const cx = x0 + w / 2; const cy = y0 + h / 2;
  const qx = Math.abs(x - cx) - (w / 2 - r); const qy = Math.abs(y - cy) - (h / 2 - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};
const sdTri = (a, b, c) => (x, y) => {
  const e = [[a, b], [b, c], [c, a]];
  let inside = true; let best = 1e9;
  e.forEach(([p, q]) => {
    const cr = (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
    if (cr < 0) inside = false;
    const t = Math.max(0, Math.min(1, ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2)));
    best = Math.min(best, Math.hypot(x - (p[0] + t * (q[0] - p[0])), y - (p[1] + t * (q[1] - p[1]))));
  });
  return inside ? -best : best;
};
const sdCapsule = (x0, y0, x1, y1, r) => (x, y) => {
  const t = Math.max(0, Math.min(1, ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2 || 1)));
  return Math.hypot(x - (x0 + t * (x1 - x0)), y - (y0 + t * (y1 - y0))) - r;
};
const union = (...f) => (x, y) => Math.min(...f.map((g) => g(x, y)));
const inter = (a, b) => (x, y) => Math.max(a(x, y), b(x, y));

function render(size, maskable) {
  const img = { w: size, h: size, data: new Uint8ClampedArray(size * size * 4) };
  const S = 160 / size;
  const layers = [];
  const add = (sd, color, alpha = 1) => layers.push({ sd, color, alpha });
  // maskable keeps everything in the central 80 percent
  const k = maskable ? 0.8 : 1;
  const tx = (v) => 80 + (v - 80) / k;
  const ty = (v) => 80 + (v - 80) / k;
  const mapPt = (x, y) => [tx(x), ty(y)];
  const wrap = (sd) => (x, y) => sd(80 + (x - 80) * k, 80 + (y - 80) * k);
  const L = (sd, color, alpha) => add(maskable ? wrap(sd) : sd, color, alpha);
  // the night sky as the whole icon
  const sky = [[0, '#0C1633'], [0.6, '#25407E'], [1, '#4A74B8']];
  add(maskable ? () => -1 : sdRRect(4, 4, 152, 152, 30), (x, y) => grad(sky, (y - 4) / 152));
  L(sdCircle(122, 36, 9), hex('#E8F3FF'));
  L(sdCircle(126, 33, 8), hex('#1F3A78'));
  [[24, 30, 1.6], [52, 22, 1.2], [92, 26, 1.4], [140, 62, 1.4], [16, 64, 1.2]].forEach(([x, y, r]) => L(sdCircle(x, y, r), hex('#E8F3FF')));
  // warm glow behind the shop
  L(sdCircle(80, 97, 66), (x, y) => { const t = Math.hypot(x - 80, y - 97) / 66; const c = grad([[0, '#FFC46B'], [0.45, '#FF9E3F'], [1, '#FF9E3F']], t); return c; }, (x, y) => Math.max(0, (1 - Math.hypot(x - 80, y - 97) / 66)) ** 1.3 * 0.9);
  // snow bank
  const bank = (x, y) => (101 + Math.sin((x - 4) / 24) * 5 - (x > 80 ? 4 : 0)) - y;
  add(maskable ? (x, y) => bank(x, y) : inter(bank, sdRRect(4, 4, 152, 152, 30)), (x, y) => grad([[0, '#BFD9F5'], [1, '#5E86C8']], (y - 98) / 60));
  // two houses with lit windows and snowy roofs
  L(sdRRect(16, 83, 34, 26, 1.5), hex('#18295A'));
  L(sdTri([12, 85], [33, 67], [54, 85]), hex('#BFD9F5'));
  L(sdRRect(22, 91, 9, 9, 1.5), hex('#FFC46B'));
  L(sdRRect(36, 91, 9, 9, 1.5), hex('#FFAE4B'));
  L(sdRRect(112, 81, 34, 28, 1.5), hex('#18295A'));
  L(sdTri([108, 83], [129, 64], [150, 83]), hex('#BFD9F5'));
  L(sdRRect(118, 90, 9, 9, 1.5), hex('#FFC46B'));
  L(sdRRect(132, 90, 9, 9, 1.5), hex('#FFAE4B'));
  // the bun and its shadow
  L(sdEllipse(84, 136, 44, 7), hex('#1B2D66'), 0.45);
  const bun = sdEllipse(80, 113, 44, 31);
  L(bun, (x, y) => grad([[0, '#F4B866'], [0.5, '#D98F3B'], [1, '#8A4417']], Math.hypot((x - 80 + 14) / 56, (y - 113 + 14) / 56)));
  // the pink glaze: a cap with drips
  const cap = inter(sdEllipse(80, 105, 43, 20), (x, y) => y - 108);
  const drips = union(...[[41, 111], [57, 113], [66, 111], [82, 117], [93, 113], [109, 109]].map(([x, b]) => sdCapsule(x, 105, x, b, 3.6)));
  const glaze = union(cap, inter(drips, bun));
  L(glaze, (x, y) => grad([[0, '#FFD0E2'], [0.5, '#FF86B3'], [1, '#C23A78']], Math.hypot((x - 80 + 14) / 56, (y - 100 + 14) / 40)));
  L(sdEllipse(62, 97, 14, 6, -0.31), hex('#FFFFFF'), 0.65);
  L(sdEllipse(55, 101, 6, 2.6, -0.42), hex('#FFFFFF'), 0.95);
  [[79, 99, 30, '#7BE0BC'], [97, 104, -20, '#7BE0BC'], [69, 106, -40, '#FFD58A'], [107, 99, 50, '#FFD58A']].forEach(([x, y, a, c]) => {
    const r = (a * Math.PI) / 180;
    L(sdCapsule(x - Math.cos(r) * 3, y - Math.sin(r) * 3, x + Math.cos(r) * 3, y + Math.sin(r) * 3, 1.4), hex(c));
  });
  // the cherry on top
  L(sdCapsule(82, 70, 90, 62, 1.3), hex('#3E7A4A'));
  L(sdCapsule(90, 62, 98, 60, 1.3), hex('#3E7A4A'));
  L(sdCircle(82, 81, 12), (x, y) => grad([[0, '#FF7A92'], [0.5, '#D81E4B'], [1, '#6E0B26']], Math.hypot(x - 78, y - 76) / 18));
  L(sdEllipse(78, 76, 4, 2.2, -0.5), hex('#FFFFFF'), 0.9);

  const SS = 2;
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let r = 0; let g = 0; let b = 0; let a = 0;
      for (let sy = 0; sy < SS; sy += 1) {
        for (let sx = 0; sx < SS; sx += 1) {
          const x = (px + (sx + 0.5) / SS) * S;
          const y = (py + (sy + 0.5) / SS) * S;
          let cr = 0; let cg = 0; let cb = 0; let ca = 0;
          layers.forEach((l) => {
            const d = l.sd(x, y);
            const cov = Math.max(0, Math.min(1, 0.5 - d / S));
            if (cov <= 0) return;
            const col = typeof l.color === 'function' ? l.color(x, y) : l.color;
            const al = (typeof l.alpha === 'function' ? l.alpha(x, y) : l.alpha) * cov;
            const oa = al + ca * (1 - al);
            cr = (col[0] * al + cr * ca * (1 - al)) / (oa || 1);
            cg = (col[1] * al + cg * ca * (1 - al)) / (oa || 1);
            cb = (col[2] * al + cb * ca * (1 - al)) / (oa || 1);
            ca = oa;
          });
          r += cr * ca; g += cg * ca; b += cb * ca; a += ca;
        }
      }
      const n = SS * SS;
      const i = (py * size + px) * 4;
      img.data[i] = a ? r / a : 0;
      img.data[i + 1] = a ? g / a : 0;
      img.data[i + 2] = a ? b / a : 0;
      img.data[i + 3] = (a / n) * 255;
    }
  }
  return img;
}

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const name = Buffer.from(type);
  const body = Buffer.concat([name, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, name, data, crc]);
}
function encodePNG(img) {
  const stride = img.w * 4 + 1;
  const raw = Buffer.alloc(stride * img.h);
  for (let y = 0; y < img.h; y += 1) {
    raw[y * stride] = 0;
    Buffer.from(img.data.buffer, img.data.byteOffset + y * img.w * 4, img.w * 4).copy(raw, y * stride + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(img.w, 0);
  ihdr.writeUInt32BE(img.h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const outputs = [
  ['public/apple-touch-icon.png', 180, false],
  ['public/icons/icon-192.png', 192, false],
  ['public/icons/icon-512.png', 512, false],
  ['public/icons/icon-maskable-512.png', 512, true],
];
for (const [file, size, maskable] of outputs) {
  const png = encodePNG(render(size, maskable));
  const dest = path.join(root, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, png);
  console.log(file, png.length);
}
