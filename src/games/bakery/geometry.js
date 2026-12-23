// Where the controls and the words of each screen go, as pure functions of the window (and its insets).
// Controls and words belong to the WINDOW: they are anchored to its edges or its centre and clamped to it.
// Only scenery belongs to the picture. test/geometry.test.js checks every rectangle at every window shape.

const R = (x, y, w, h) => ({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** The shapes the game is checked at (the owner's list). */
export const SHAPES = [[1024, 768], [768, 1024], [1180, 820], [1440, 900], [1920, 1080], [2560, 1080], [600, 1400], [390, 844], [844, 390], [667, 375]];
/** The same shapes with the insets of a notched iPhone or iPad. */
export const INSETS = { land: { top: 0, right: 44, bottom: 21, left: 44 }, port: { top: 47, right: 0, bottom: 34, left: 0 } };

/** The title's buttons. `narrow` portrait windows (a phone, or 600 px) use three round buttons. */
export function titleRects(L, hasSave) {
  const { W, H, ins, mode } = L;
  const left = ins.left;
  const right = W - ins.right;
  const bottom = H - ins.bottom;
  const r = {};
  if (L.side) {
    // a phone on its side: three rows of pills on the left, the bakery and its sign stand at the right
    const zw = Math.min(W * 0.52, 420);
    const x = left + 8;
    const h = 64;
    const row3 = bottom - 8 - h;
    const row2 = row3 - h - 8;
    const row1 = row2 - h - 8;
    const half = (zw - 8) / 2;
    r.main = R(x, row1, zw, h);
    r.decorate = R(x, row2, half, h);
    r.window = R(x + half + 8, row2, half, h);
    r.book = R(x, row3, half, h);
    r.newgame = R(x + half + 8, row3, half, h);
    // Grown-ups is a pill here, because its word does not fit in a 60 px disc
    r.grown = R(L.home.x + L.home.w + 8, L.home.y, 150, 60);
    r.shape = 'pill';
    r.grownPill = true;
  } else if (mode === 'land') {
    const a = bottom - 196;
    r.main = R(left + 34, a, 350, 84);
    r.newgame = R(left + 34 + 350 + 12, a + 14, 176, 64);
    const b = a + 96;
    r.decorate = R(left + 34, b, 196, 72);
    r.window = R(left + 34 + 208, b, 206, 72);
    r.book = R(left + 34 + 426, b, 224, 72);
    r.grown = R(right - 12 - 172, bottom - 12 - 64, 172, 64);
    r.shape = 'pill';
    r.grownPill = true;
  } else if (mode === 'port' && W >= 700) {
    const cx = W / 2;
    r.main = R(cx - 150, H * 0.735, 300, 84);
    const y = H * 0.735 + 84 + 18;
    const wd = [210, 220, 230];
    const total = wd.reduce((n, v) => n + v, 0) + 24;
    let x = cx - total / 2;
    r.decorate = R(x, y, wd[0], 72); x += wd[0] + 12;
    r.window = R(x, y, wd[1], 72); x += wd[1] + 12;
    r.book = R(x, y, wd[2], 72);
    r.newgame = R(left + 24, bottom - 12 - 64, 176, 64);
    r.grown = R(right - 24 - 172, L.sound.y + 72 + 12, 172, 64);
    r.shape = 'pill';
    r.grownPill = true;
  } else {
    // narrow and upright: the main button, then three round ones in a row, so the shop front stays in view above them
    const cx = W / 2;
    const bw = Math.min(300, W - 40);
    const y3 = bottom - 72;
    r.newgame = R(left + 8, y3, 150, 64);
    r.grown = R(right - 8 - 172, y3, 172, 64);
    r.grownPill = true;
    const y2 = y3 - 8 - 84;
    const gapX = (right - left - 3 * 84) / 4;
    r.decorate = R(left + gapX, y2, 84, 84);
    r.window = R(left + gapX * 2 + 84, y2, 84, 84);
    r.book = R(left + gapX * 3 + 168, y2, 84, 84);
    r.main = R(cx - bw / 2, y2 - 8 - 84, bw, 84);
    r.shape = 'round';
  }
  return r;
}

/** The grown-ups note: a sheet in the middle of the window and its Close button, whole at every shape. */
export function noteRect(L) {
  const { W, H, ins } = L;
  if (L.side) {
    const x = ins.left + 74;
    const w = W - ins.left - ins.right - 148;
    const y = ins.top + 8;
    const h = H - ins.top - ins.bottom - 16;
    // Close takes the corner of the right rail, over the dimmed Voice button
    return { panel: R(x, y, w, h), close: R(W - ins.right - 66, ins.top + 6, 60, 60) };
  }
  const w = Math.min(640, W - 24);
  const h = Math.min(560, H - 190);
  const y = (H - h) / 2 + 20;
  const x = (W - w) / 2;
  return { panel: R(x, y, w, h), close: R(Math.min(x + w - 40, W - ins.right - 76), Math.max(ins.top + 4, y - 30), 72, 72) };
}

/** The new-game question: the sheet, and its two answers side by side (stacked in a narrow window). */
export function confirmRects(L) {
  const { W, H, ins } = L;
  if (L.side) {
    const x = ins.left + 74;
    const w = W - ins.left - ins.right - 148;
    const y = ins.top + 8;
    const h = H - ins.top - ins.bottom - 16;
    const bw = (w - 48 - 8) / 2;
    return { panel: R(x, y, w, h), yes: R(x + 24, y + h - 76, bw, 64), no: R(x + 24 + bw + 8, y + h - 76, bw, 64), picture: { w: 200, h: 100 }, stacked: false };
  }
  const w = Math.min(600, W - 24);
  const narrow = w < 460;
  const h = Math.min(narrow ? 540 : 430, H - 120);
  const x = (W - w) / 2;
  const y = (H - h) / 2;
  if (narrow) {
    // the two answers stack: each has the width of the sheet, so its words stay inside it
    const bw = w - 48;
    return { panel: R(x, y, w, h), yes: R(x + 24, y + h - 208, bw, 84), no: R(x + 24, y + h - 108, bw, 84), picture: { w: 300, h: 150 }, stacked: true };
  }
  const bw = 264;
  const total = 2 * bw + 12;
  return { panel: R(x, y, w, h), yes: R(x + (w - total) / 2, y + h - 110, bw, 84), no: R(x + (w - total) / 2 + bw + 12, y + h - 110, bw, 84), picture: { w: 300, h: 150 }, stacked: false };
}

/** Keep a rectangle whole in the window, between `top` and `bottom` (a control never leaves the window). */
export function inside(r, L, { top = 0, bottom = L.H - L.ins.bottom, left = L.ins.left, right = L.W - L.ins.right } = {}) {
  const w = Math.min(r.w, right - left);
  const h = Math.min(r.h, bottom - top);
  return R(clamp(r.x, left, right - w), clamp(r.y, top, bottom - h), w, h);
}

/** Where the chapter's name is lettered: on the counter top, clear of the ribbon and of every button. */
export function chapterCardRect(L, counterTop, card) {
  const { W, H, ins } = L;
  const land = W >= H;
  const lip = H - 92 - ins.bottom;
  const top = counterTop ?? H * 0.6;
  const mid = top + (lip - top) * 0.6;
  const col = L.side ? L.ribbon : R(ins.left + 8, 0, W - ins.left - ins.right - 16, 0);
  const w = Math.min(W * (land ? 0.6 : 0.78), 640, col.w);
  const scale = Math.max(0.6, Math.min(1, w / 600));
  const h = Math.round(7.2 * 16 * scale);
  const cx = W * (card ?? (land ? 0.62 : 0.6));
  let y = mid - 84;
  const floor = (L.side ? H - ins.bottom - 8 : Math.min(L.next.y, L.another?.y ?? L.next.y, L.undo.y) - 6);
  y = Math.min(y, floor - h);
  y = Math.max(y, L.ribbon.y + L.ribbon.h + (L.side ? 8 : 14));
  const x = clamp(cx - w / 2, col.x, col.x + col.w - w);
  return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h, fontSize: 16 * scale };
}

/** The choice of who gets the first loaf: two portrait buttons (chapters 1 to 4) or two wide ones (chapter 5). */
export function choiceRects(L, ch, counterTop) {
  const { W, H, ins } = L;
  const land = W >= H;
  const maxBottom = H - ins.bottom - 10;
  const minTop = L.ribbon.y + L.ribbon.h + 12;
  const centerY = counterTop + (land ? 24 : 30);
  if (ch === 5) {
    if (L.side) {
      const w = Math.min(430, L.ribbon.w);
      const x = L.ribbon.x + L.ribbon.w - w;
      const b = R(x, maxBottom - 64, w, 64);
      return { a: R(x, b.y - 8 - 64, w, 64), b, wrap: true };
    }
    const bw = Math.min(380, W - 40);
    if (W < 2 * bw + 40 || land) {
      const w2 = Math.min(bw, W * (land ? 0.42 : 0.64));
      const x = W - w2 - 24 - ins.right;
      const y = clamp(centerY - 6, minTop, maxBottom - 202);
      return { a: R(x, y, w2, 96), b: R(x, y + 106, w2, 96), wrap: true };
    }
    const y = clamp(centerY + 60, minTop, maxBottom - 96);
    return { a: R(W / 2 - bw - 8, y, bw, 96), b: R(W / 2 + 8, y, bw, 96), wrap: false };
  }
  const ph = L.side ? { w: 112, h: 128, gap: 28, canvas: 72 } : { w: 150, h: 176, gap: 40, canvas: 112 };
  const cx0 = ch === 3 ? W * (land ? 0.32 : 0.34) : land ? W * 0.6 : W * 0.62;
  const cx = L.side ? clamp(cx0, L.ribbon.x + ph.w + ph.gap / 2, L.ribbon.x + L.ribbon.w - ph.w - ph.gap / 2) : cx0;
  const y = clamp(centerY, minTop, maxBottom - ph.h);
  const x1 = clamp(cx - ph.gap / 2 - ph.w, ins.left + 8, W - ins.right - 8 - 2 * ph.w - ph.gap);
  return { a: R(x1, y, ph.w, ph.h), b: R(x1 + ph.w + ph.gap, y, ph.w, ph.h), canvas: ph.canvas };
}

/** The two answers of the mend question, stacked on the side where Audrey is not. */
export function mendRects(L, ch, counterTop, nameLen = 6) {
  const { W, H, ins } = L;
  const land = W >= H;
  const maxBottom = H - ins.bottom - 10;
  const minTop = L.ribbon.y + L.ribbon.h + 12;
  const side = ch === 3 ? 'left' : 'right';
  const centerY = counterTop + (land ? 24 : 30);
  if (L.side) {
    const bw = Math.min(430, L.ribbon.w);
    const bx = side === 'left' ? L.ribbon.x : L.ribbon.x + L.ribbon.w - bw;
    const no = R(bx + (bw - 200) / 2, maxBottom - 60, 200, 60);
    return { yes: R(bx, no.y - 8 - 64, bw, 64), no };
  }
  const bw = Math.min(400, W * (land ? 0.46 : 0.7));
  const bx = side === 'left' ? 24 + ins.left : W - bw - 24 - ins.right;
  const y = clamp(centerY - 6, minTop, maxBottom - 194);
  return { yes: R(bx, y, bw, 96), no: R(bx + (bw - 240) / 2, y + 106, 240, 84) };
}

/** The buttons at the foot of a resting scene (Stay and look, Next chapter or Recipe book, Decorate) and the "More" handle. */
export function restBarRects(L, n = 3) {
  const { W, H, ins } = L;
  if (L.side) {
    // the pills stand one over another in the right rail
    const rx = W - ins.right - 6 - 126;
    const by = H - ins.bottom - 6;
    const items = Array.from({ length: n }, (_, i) => R(rx, by - n * 60 - (n - 1) * 6 + i * 66, 126, 60));
    return { items, handle: R(rx + 33, by - 60, 60, 60), narrow: true };
  }
  const bw = 220;
  const rowY = H - ins.bottom - 100;
  const total = n * bw + (n - 1) * 12;
  const avail = W - ins.left - ins.right;
  const narrow = total > avail - 16;
  const x0 = ins.left + (avail - total) / 2;
  const items = Array.from({ length: n }, (_, i) => (narrow ? R(ins.left + 8 + i * ((avail - 16) / n), rowY, (avail - 16) / n - 8, 84) : R(x0 + i * (bw + 12), rowY, bw, 84)));
  return { items, handle: R(W / 2 - 36, H - ins.bottom - 84, 72, 72), narrow };
}

const overlapsR = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const area = (r) => Math.max(0, r.w) * Math.max(0, r.h);
/** Take from rectangle `r` the cheapest side that frees it from `o`: the part that keeps most of its area. */
function carve(r, o) {
  const opts = [
    { x: r.x, y: r.y, w: o.x - r.x, h: r.h },
    { x: o.x + o.w, y: r.y, w: r.x + r.w - (o.x + o.w), h: r.h },
    { x: r.x, y: r.y, w: r.w, h: o.y - r.y },
    { x: r.x, y: o.y + o.h, w: r.w, h: r.y + r.h - (o.y + o.h) },
  ];
  return opts.reduce((best, c) => (area(c) > area(best) ? c : best));
}
/**
 * Things in a picture that can be tapped (houses, the display, neighbours who wait) are scenery that listens. Each gets a
 * box that is whole in the window, clear of every control and of the hotspots that outrank it, and at least `min` px
 * each way. When no such box exists the thing stays in the picture and does not listen (`inert`).
 * `list` is [{ id, rect, prio }]; the highest prio is placed first.
 */
export function placeHotspots(list, blockers, bounds, min = 60) {
  const placed = [];
  const out = {};
  [...list].sort((p, q) => q.prio - p.prio).forEach((h) => {
    // a box may grow a little, where nothing is in the way, so that a thing that is only just too small can be tapped
    const grow = h.grow ?? 0;
    let r = { x: h.rect.x - grow, y: h.rect.y - grow, w: h.rect.w + 2 * grow, h: h.rect.h + 2 * grow };
    // stay inside the window
    const w = Math.min(r.w, bounds.w);
    const hh = Math.min(r.h, bounds.h);
    r = { x: clamp(r.x, bounds.x, bounds.x + bounds.w - w), y: clamp(r.y, bounds.y, bounds.y + bounds.h - hh), w, h: hh };
    for (let guard = 0; guard < 12; guard += 1) {
      const hit = [...blockers, ...placed].find((o) => overlapsR(r, o));
      if (!hit) break;
      r = carve(r, hit);
      if (r.w < min || r.h < min) break;
    }
    const ok = r.w >= min && r.h >= min && ![...blockers, ...placed].some((o) => overlapsR(r, o));
    if (ok) { const f = R(r.x, r.y, r.w, r.h); placed.push(f); out[h.id] = { rect: f, inert: false }; } else out[h.id] = { rect: R(h.rect.x, h.rect.y, h.rect.w, h.rect.h), inert: true };
  });
  return out;
}

/** The decorating studio: the cake, six tools, six colours, the options bar and the buttons, for every window shape. */
export function studioRects(L) {
  const { W, H, ins, mode } = L;
  const left = ins.left; const right = W - ins.right; const bottom = H - ins.bottom;
  const out = { ribbon: L.ribbon };
  const T = 84;
  if (L.side) {
    // under the ribbon: the cake with the colours below it, and the tools with their options beside it
    const rx = right - 6 - 126;
    const cx = left + 74;
    const top = L.board.y;
    const floor = bottom - 6;
    const colW = rx - 8 - cx;
    const sz = colW >= 560 ? 64 : 56;
    const tw = 4 * sz + 12;
    const cakeW = colW - tw - 8;
    const cols = clamp(Math.floor((cakeW + 4) / (sz + 4)), 3, 6);
    const rows = Math.ceil(6 / cols);
    const swH = rows * (sz + 4) - 4;
    out.cake = R(cx, top, cakeW, floor - top - swH - 6);
    const sx0 = cx + (cakeW - (cols * (sz + 4) - 4)) / 2;
    out.swatches = Array.from({ length: 6 }, (_, i) => R(sx0 + (i % cols) * (sz + 4), floor - swH + Math.floor(i / cols) * (sz + 4), sz, sz));
    const tx = cx + cakeW + 8;
    out.tools = Array.from({ length: 6 }, (_, i) => R(tx + (i % 4) * (sz + 4), top + Math.floor(i / 4) * (sz + 4), sz, sz));
    out.ctx = R(tx, top + 2 * (sz + 4), tw, 2 * sz + 4);
    out.sz = sz;
    out.undo = R(left + 6, floor - 126, 60, 60);
    out.clear = R(left + 6, floor - 60, 60, 60);
    out.newcake = R(rx, L.voice.y + L.voice.h + 8, 126, 60);
    out.cakes = R(rx, floor - 60, 126, 60);
    out.keep = R(rx, floor - 126, 126, 60);
    out.pick = R(cx, top, colW, floor - top);
    return out;
  }
  if (mode === 'land') {
    out.cake = R(left + 24, 96 + ins.top, 650, bottom - 96 - ins.top - 104);
    const tx = left + 704;
    // six tools in a 3 x 2 grid with room between them, then the extras, then the colours
    out.tools = Array.from({ length: 6 }, (_, i) => R(tx + (i % 3) * (T + 14), 98 + ins.top + Math.floor(i / 3) * (T + 12), T, T));
    out.ctx = R(tx, 98 + ins.top + 2 * (T + 12) + 4, 3 * T + 28, 72);
    out.swatches = Array.from({ length: 6 }, (_, i) => R(tx + 6 + (i % 3) * (T + 14), 98 + ins.top + 2 * (T + 12) + 88 + Math.floor(i / 3) * 80, 72, 72));
    out.undo = R(left + 24, bottom - 96, 72, 84);
    out.clear = R(left + 108, bottom - 96, 72, 84);
    out.keep = R(left + 196, bottom - 96, 196, 84);
    out.cakes = R(left + 404, bottom - 96, 190, 84);
    out.newcake = R(out.cake.x + 6, out.cake.y + 4, 72, 84);
    out.pick = R(out.tools[0].x - 6, 96 + ins.top, Math.min(600, W - (out.tools[0].x - 6) - 12 - ins.right), out.keep.y - 12 - 96 - ins.top);
  } else if (mode === 'port') {
    // the cake starts under the ribbon (the ribbon is lower on a narrow window), the tools keep their place
    const cakeTop = Math.max(100 + ins.top, L.ribbon.y + L.ribbon.h + 8);
    out.cake = R(left + 12, cakeTop, W - 24, 100 + ins.top + H * 0.5 - cakeTop);
    const ty = 100 + ins.top + H * 0.5 + 6;
    const tw = Math.min(T, (W - 24 - 5 * 10) / 6);
    const x0 = left + (W - (6 * tw + 5 * 10)) / 2;
    out.tools = Array.from({ length: 6 }, (_, i) => R(x0 + i * (tw + 10), ty, tw, tw));
    out.swatches = Array.from({ length: 6 }, (_, i) => R(x0 + i * (tw + 10) + (tw - 72) / 2, ty + tw + 10, 72, 72));
    out.ctx = R(left + 12, ty + tw + 92, W - 24, 72);
    out.undo = R(left + 24, bottom - 96, 72, 84);
    out.clear = R(left + 108, bottom - 96, 72, 84);
    if (W < 700) {
      // 600 px wide: Keep and My cakes stand in a row above Undo and Clear
      const bw = (W - ins.left - ins.right - 48 - 12) / 2;
      out.keep = R(left + 24, bottom - 192, bw, 84);
      out.cakes = R(left + 24 + bw + 12, bottom - 192, bw, 84);
    } else {
      out.keep = R(right - 24 - 190 - 12 - 196, bottom - 96, 196, 84);
      out.cakes = R(right - 24 - 190, bottom - 96, 190, 84);
    }
    out.newcake = R(out.cake.x + out.cake.w - 80, out.cake.y + out.cake.h - 92, 72, 84);
    out.pick = R(12 + ins.left, out.tools[0].y - 8, W - 24 - ins.left - ins.right, out.keep.y - 12 - (out.tools[0].y - 8));
  } else {
    // phone: small cake, tools and colours in two tight rows, controls along the bottom
    const top = L.ribbon.y + L.ribbon.h + 8;
    out.cake = R(left + 6, top, W - 12, H * 0.36);
    const ty = top + H * 0.36 + 4;
    const gp = 3;
    const tw = Math.floor((W - ins.left - ins.right - 12 - 5 * gp) / 6);
    out.tools = Array.from({ length: 6 }, (_, i) => R(left + 6 + i * (tw + gp), ty, tw, tw));
    const sw = tw;
    out.swatches = Array.from({ length: 6 }, (_, i) => R(left + 6 + i * (sw + gp), ty + tw + 8, sw, sw));
    out.ctx = R(left + 6, ty + tw + sw + 16, W - 12, 64);
    out.undo = R(left + 8, bottom - 76, 64, 72);
    out.clear = R(left + 80, bottom - 76, 64, 72);
    out.keep = R(left + 152, bottom - 80, 112, 76);
    out.cakes = R(left + 272, bottom - 80, W - 280 - ins.right, 76);
    out.newcake = R(out.cake.x + out.cake.w - 80, out.cake.y + out.cake.h - 92, 72, 84);
    out.pick = R(12 + ins.left, out.tools[0].y - 8, W - 24 - ins.left - ins.right, out.keep.y - 12 - (out.tools[0].y - 8));
  }
  return out;
}

/** The case of kept cakes: the shelves, and the New cake and Tidy buttons under them (or in the rail on a phone on its side). */
export function cakesRects(L, hasCakes) {
  const { W, H, ins } = L;
  const land = W >= H;
  if (L.side) {
    const rx = W - ins.right - 6 - 126;
    const cx = ins.left + 74;
    const floor = H - ins.bottom - 6;
    return { case: R(cx, L.board.y, rx - 8 - cx, floor - L.board.y), cols: 6, rows: 4, newcake: R(rx, floor - 60, 126, 60), tidy: R(rx, floor - 126, 126, 60) };
  }
  const cols = land ? 8 : 4;
  const rows = 3 * (land ? 1 : 2);
  const top = Math.max(land ? 100 : 190, L.ribbon.y + L.ribbon.h + 8);
  const caseR = land ? R(ins.left + 24, top, W - 48 - ins.left - ins.right, H - top - 130 - ins.bottom) : R(ins.left + 12, top, W - 24, H - top - 120 - ins.bottom);
  const y = H - ins.bottom - 100;
  const room = W - ins.left - ins.right - 24;
  if (room >= 640) return { case: caseR, cols, rows, newcake: R(W / 2 - 120 - (hasCakes ? 80 : 0), y, 220, 84), tidy: R(W / 2 + 130, y, 180, 84) };
  // a narrow window: the two buttons share the row
  const bw = hasCakes ? (room - 12) / 2 : Math.min(260, room);
  const x0 = ins.left + (W - ins.left - ins.right - (hasCakes ? room : bw)) / 2;
  return { case: caseR, cols, rows, newcake: R(x0, y, bw, 84), tidy: R(x0 + bw + 12, y, bw, 84) };
}

/** The two questions of the case (replace a cake, throw a cake away): the sheet and its answers, local to the sheet. */
export function askRects(L, caseR, kind) {
  const { W, H, ins } = L;
  const replace = kind === 'replace';
  if (L.side) {
    const cx = ins.left + 74;
    const w = W - ins.left - ins.right - 148;
    const h = replace ? 236 : 150;
    const y = clamp(caseR.y + caseR.h / 2 - h / 2, ins.top + 6, H - ins.bottom - 6 - h);
    const bw = (w - 40) / 2;
    const by = h - 72;
    return { panel: R(cx, y, w, h), yes: R(16, by, bw, 60), no: R(24 + bw, by, bw, 60), pic: 90 };
  }
  const w = Math.min(560, W - 24);
  const narrow = w < 460;
  const hBase = replace ? 260 : 180;
  const h = narrow ? hBase + 96 : hBase;
  const x = (W - w) / 2;
  const y = clamp(caseR.y + caseR.h / 2 - h / 2, ins.top + 6, H - ins.bottom - 6 - h);
  const by = replace ? 168 : 84;
  if (narrow) return { panel: R(x, y, w, h), yes: R(16, by, w - 32, 84), no: R(16, by + 96, w - 32, 84), pic: 100 };
  return { panel: R(x, y, w, h), yes: R(16, by, w / 2 - 24, 84), no: R(w / 2 + 8, by, w / 2 - 24, 84), pic: 100 };
}

/** The recipe book: the book itself and its two page-turners. A phone on its side shows one page, the turners in the rail. */
export function bookRects(L) {
  const { W, H, ins } = L;
  const land = W >= H;
  if (L.side) {
    const rx = W - ins.right - 6 - 126;
    const cx = ins.left + 74;
    const floor = H - ins.bottom - 6;
    const book = R(cx, L.board.y, rx - 8 - cx, floor - L.board.y);
    return { book, prev: R(rx, floor - 60, 60, 60), next: R(rx + 66, floor - 60, 60, 60), spread: false };
  }
  const book = land ? R(ins.left + 40, L.board.y + 4, W - 80 - ins.left - ins.right, H - L.board.y - 80 - ins.bottom) : R(ins.left + 20, L.board.y + 4, W - 40 - ins.left - ins.right, H - L.board.y - 80 - ins.bottom);
  return { book, prev: R(book.x + 18, book.y + book.h - 92, 72, 72), next: R(book.x + book.w - 90, book.y + book.h - 92, 72, 72), spread: land };
}
