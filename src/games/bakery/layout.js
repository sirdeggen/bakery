// Screen rows (DESIGN 3.4): every control and the board get a rectangle that fits each iPad shape.
// Rectangles are { x, y, w, h } in CSS px; insets are subtracted from every edge.

export const MIN_TAP = 64;
export const MAIN_TAP = 84;
export const IPAD_VIEWS = [
  [1024, 768, { top: 0, right: 0, bottom: 0, left: 0 }],
  [768, 1024, { top: 0, right: 0, bottom: 0, left: 0 }],
  [1024, 768, { top: 24, right: 0, bottom: 21, left: 0 }],
  [768, 1024, { top: 47, right: 0, bottom: 34, left: 0 }],
  [744, 1133, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1133, 744, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1366, 1024, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1024, 1366, { top: 24, right: 0, bottom: 20, left: 0 }],
];

const R = (x, y, w, h) => ({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });

/**
 * Compute every rectangle for one screen size. `dock` is true when the puzzle has tool buttons;
 * the bottom 80 px of the board then belongs to the dock.
 */
export function computeLayout(W, H, ins = {}, { dock = false, strip = true, bust = false } = {}) {
  const i = { top: ins.top || 0, right: ins.right || 0, bottom: ins.bottom || 0, left: ins.left || 0 };
  // a phone on its side is wide and short: it gets its own compact rows, not the iPad's rows cut short
  const side = W > H && H < SIDE_MAX_H;
  const mode = W < 600 || side ? 'phone' : W > H ? 'land' : 'port';
  const L = { W, H, mode, side, ins: i, scale: Math.max(0.5, Math.min(1.35, Math.min(W / (mode === 'land' ? 1024 : 768), H / (mode === 'land' ? 768 : 1024)))) };
  const left = i.left;
  const right = W - i.right;
  const top = i.top;
  const bottom = H - i.bottom;
  if (side) {
    sideRows(L, { left, right, top, bottom });
  } else if (mode === 'land') {
    const y0 = top + 10;
    L.home = R(left + 14, y0 + 2, 72, 72);
    L.back = R(left + 94, y0 + 2, 72, 72);
    L.voice = R(right - 12 - 72, y0 + 2, 72, 72);
    L.sound = R(L.voice.x - 10 - 72, y0 + 2, 72, 72);
    L.biscuit = R(L.sound.x - 10 - 80, y0, 80, 80);
    if (bust) L.bust = R(L.biscuit.x - 6 - 80, y0, 80, 80);
    L.ribbon = R(left + 176, y0, (L.bust || L.biscuit).x - 8 - (left + 176), 86);
    const rowY = bottom - 96;
    L.bottom = R(left + 24, rowY, right - left - 48, 84);
    L.undo = R(left + 24, rowY + 6, 72, 72);
    L.again = R(left + 108, rowY + 6, 72, 72);
    L.hint = R(right - 24 - 84, rowY, 84, 84);
    L.next = R(L.hint.x - 34 - 160, rowY, 160, 84);
    L.another = R(L.next.x - 12 - 150, rowY + 6, 150, 72);
    L.strip = R(left + 196, rowY + 10, 5 * 64 + 4 * 8, 64);
    L.board = R(left + 24, y0 + 100, right - left - 48, rowY - 12 - (y0 + 100));
  } else if (mode === 'port') {
    const y0 = top + 10;
    // below 744 px the strip no longer fits between Back and Sound: it gets a row of its own
    const narrow = W < 744;
    L.home = R(left + 24, y0 + 2, 72, 72);
    L.back = R(left + 104, y0 + 2, 72, 72);
    L.voice = R(right - 24 - 72, y0 + 2, 72, 72);
    L.sound = R(L.voice.x - 10 - 72, y0 + 2, 72, 72);
    const sw = 5 * 64 + 4 * 8;
    L.strip = narrow ? R(left + (right - left - sw) / 2, y0 + 100, sw, 64) : R(L.back.x + 72 + 14 + Math.max(0, (L.sound.x - 14 - (L.back.x + 86) - 352) / 2), y0 + 6, sw, 64);
    const y1 = y0 + 84 + (narrow ? 90 : 0);
    if (narrow) {
      // the portraits stand in the top row between Back and Sound, so that the ribbon has the whole width for its words
      L.biscuit = R(L.sound.x - 10 - 100, y0, 100, 96);
      if (bust) L.bust = R(L.biscuit.x - 8 - 92, y0 + 2, 92, 92);
      L.ribbon = R(left + 24, y1, right - left - 48, 98);
    } else {
      L.biscuit = R(right - 24 - 100, y1, 100, 96);
      if (bust) L.bust = R(L.biscuit.x - 8 - 92, y1 + 2, 92, 92);
      L.ribbon = R(left + 24, y1, (L.bust || L.biscuit).x - 12 - (left + 24), 98);
    }
    let rowY = bottom - 96;
    L.undo = R(left + 24, rowY + 6, 72, 72);
    L.again = R(left + 108, rowY + 6, 72, 72);
    L.hint = R(right - 24 - 84, rowY, 84, 84);
    L.next = R(L.hint.x - 34 - 160, rowY, 160, 84);
    L.another = R(L.next.x - 12 - 150, rowY + 6, 150, 72);
    // Next and "Another way?" would run into Again: they move to a row above
    if (L.another.x < L.again.x + L.again.w + 12) {
      L.next = R(right - 24 - 160, rowY - 96, 160, 84);
      L.another = R(L.next.x - 12 - 150, rowY - 90, 150, 72);
      if (L.another.x < left + 24) L.another = R(left + 24, rowY - 90, 150, 72);
    }
    L.bottom = R(left + 24, rowY, right - left - 48, 84);
    const floor = Math.min(L.next.y, L.another.y, rowY);
    L.board = R(left + 24, y1 + 108, right - left - 48, floor - 12 - (y1 + 108));
  } else {
    // phone: four 64 px buttons on top, the ribbon, the board, a bottom row of four
    const y0 = top + 8;
    const gap = 8;
    L.home = R(left + 8, y0, 64, 64);
    L.back = R(left + 8 + 72, y0, 64, 64);
    L.voice = R(right - 8 - 64, y0, 64, 64);
    L.sound = R(L.voice.x - gap - 64, y0, 64, 64);
    L.strip = null;
    L.biscuit = null;
    L.ribbon = R(left + 8, y0 + 72, right - left - 16, 78);
    const rowY = bottom - 76;
    L.bottom = R(left + 8, rowY, right - left - 16, 72);
    L.undo = R(left + 8, rowY + 4, 64, 64);
    L.again = R(left + 80, rowY + 4, 64, 64);
    L.hint = R(right - 8 - 72, rowY, 72, 72);
    L.next = R(L.hint.x - 8 - 120, rowY + 4, 120, 64);
    L.another = R(left + 8, rowY - 72, 150, 64);
    L.board = R(left + 8, y0 + 158, right - left - 16, rowY - 8 - (y0 + 158));
  }
  const dh = side ? SIDE_DOCK : 80;
  L.dock = dock ? R(L.board.x, L.board.y + L.board.h - dh, L.board.w, dh) : null;
  L.area = dock ? R(L.board.x, L.board.y, L.board.w, L.board.h - dh - 4) : L.board;
  return L;
}

/** The middle column of a phone on its side: between the left rail and the right rail. */
export function sideColumn(W, ins = {}) {
  const cx = (ins.left || 0) + 6 + 60 + 8;
  const rx = W - (ins.right || 0) - 6 - 126;
  return { cx, rx, w: rx - 8 - cx };
}
/** A window this short (and wider than tall) is a phone on its side. */
export const SIDE_MAX_H = 480;
export const SIDE_DOCK = 68;
/** The smallest tap a screen may use: 60 px, and 56 px on a phone on its side. */
export const minTap = (L) => (L.side ? 56 : 60);

/**
 * The rows of a phone on its side. Two rails of round buttons stand at the edges, the ribbon and the board take the
 * middle. The right rail is wide enough for the two pill buttons (Next, Another way?).
 */
function sideRows(L, { left, right, top, bottom }) {
  const B = 60;
  const g = 6;
  const pad = 6;
  const RW = 126;
  const y0 = top + pad;
  const by = bottom - pad;
  const rx = right - pad - RW;
  L.home = R(left + pad, y0, B, B);
  L.back = R(left + pad, y0 + B + g, B, B);
  L.again = R(left + pad, by - B, B, B);
  L.undo = R(left + pad, by - 2 * B - g, B, B);
  L.voice = R(right - pad - B, y0, B, B);
  L.sound = R(L.voice.x - g - B, y0, B, B);
  L.hint = R(rx + (RW - 64) / 2, by - 64, 64, 64);
  L.next = R(rx, L.hint.y - g - B, RW, B);
  L.another = R(rx, L.next.y - g - B, RW, B);
  L.strip = null;
  L.biscuit = null;
  L.bust = null;
  const cx = left + pad + B + 8;
  L.ribbon = R(cx, y0, rx - 8 - cx, 64);
  L.bottom = null;
  L.board = R(cx, y0 + 64 + 8, rx - 8 - cx, by - (y0 + 72));
  L.rail = { left: R(left + pad, y0, B, by - y0), right: R(rx, y0, RW, by - y0) };
}

/** Every control rectangle that must exist on a puzzle screen (for the layout test). */
export function puzzleControls(L) {
  const list = { home: L.home, back: L.back, sound: L.sound, voice: L.voice, undo: L.undo, again: L.again, next: L.next, hint: L.hint };
  if (L.mode !== 'phone' || L.side) list.another = L.another;
  if (L.strip) list.strip = L.strip;
  return list;
}

export function overlaps(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
