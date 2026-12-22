// Cookie cutters (4.2, 4.5): turn the shapes and fit them on the dough with no scraps.
import { installDefs, fill, lin, shadow, hi, svg } from '../art/svgkit.js';
import { PAL } from '../art/palette.js';
import { createDnd, within, center, asPiece } from './dnd.js';
import { gumdrop } from '../ui.js';
import { oriented, sizeOf, fits, cellsOf, SHAPE_NAMES } from '../rules/cutters.js';

const GLAZE = [['#FFD0E2', '#FF86B3'], ['#BFF5E0', '#7BE0BC'], ['#FFE3A8', '#FFC46B'], ['#BFD9F5', '#7FA6DE']];

function cutterSvg(cells, cs, glaze, baked) {
  const [w, h] = sizeOf(cells);
  const W = w * cs;
  const H = h * cs;
  let s = '';
  const key = new Set(cells.map((c) => c.join(',')));
  const rects = (grow, color, extra = '') => cells.map(([x, y]) => `<rect x="${x * cs - grow}" y="${y * cs - grow}" width="${cs + grow * 2}" height="${cs + grow * 2}" rx="${cs * 0.16}" fill="${color}" ${extra}/>`).join('');
  s += rects(-1, baked ? '#A5571E' : '#3E67AE');
  s += rects(-4, baked ? '#D98F3B' : '#9CB8E0');
  // bridges between neighbouring cells to hide the inner seams
  cells.forEach(([x, y]) => { if (key.has(`${x + 1},${y}`)) s += `<rect x="${(x + 1) * cs - 6}" y="${y * cs + 3}" width="12" height="${cs - 6}" fill="${baked ? '#D98F3B' : '#9CB8E0'}"/>`; if (key.has(`${x},${y + 1}`)) s += `<rect x="${x * cs + 3}" y="${(y + 1) * cs - 6}" width="${cs - 6}" height="12" fill="${baked ? '#D98F3B' : '#9CB8E0'}"/>`; });
  s += rects(-8, glaze[0], 'fill-opacity="0.9"');
  cells.forEach(([x, y]) => { if (key.has(`${x + 1},${y}`)) s += `<rect x="${(x + 1) * cs - 8}" y="${y * cs + 8}" width="16" height="${cs - 16}" fill="${glaze[0]}" fill-opacity=".9"/>`; if (key.has(`${x},${y + 1}`)) s += `<rect x="${x * cs + 8}" y="${(y + 1) * cs - 8}" width="${cs - 16}" height="16" fill="${glaze[0]}" fill-opacity=".9"/>`; });
  const [fx, fy] = cells[0];
  s += `<rect x="${fx * cs + 10}" y="${fy * cs + 8}" width="${cs * 0.5}" height="7" rx="3.5" fill="#fff" fill-opacity=".7"/>`;
  // a mint handle loop on the first cell
  s += `<circle cx="${fx * cs + cs * 0.5}" cy="${fy * cs + cs * 0.5}" r="${cs * 0.13}" fill="${PAL.mint[1]}" stroke="${PAL.mint[3]}" stroke-width="2"/>`;
  return { html: svg(W, H, s), w: W, h: H };
}

export function mount(host, ctx) {
  installDefs();
  const d = ctx.data;
  const { w: AW, h: AH } = ctx.area;
  const land = AW >= AH * 1.2;
  host.innerHTML = '';
  const back = document.createElement('div');
  back.className = 'layer';
  const front = document.createElement('div');
  front.className = 'layer';
  host.append(back, front);
  const ts = Math.floor(Math.min(84, land ? (AW * 0.5) / d.W : (AW * 0.92) / d.W, land ? (AH * 0.92) / d.H : (AH * 0.52) / d.H));
  let cs = Math.min(72, ts);
  const sheet = land ? { x: 24, y: Math.round((AH - ts * d.H) / 2), w: ts * d.W, h: ts * d.H } : { x: Math.round((AW - ts * d.W) / 2), y: 10, w: ts * d.W, h: ts * d.H };
  const trayArea = land ? { x: sheet.x + sheet.w + 40, y: 10, w: AW - (sheet.x + sheet.w + 40) - 10, h: AH - 20 } : { x: 10, y: sheet.y + sheet.h + 26, w: AW - 20, h: AH - (sheet.y + sheet.h + 36) };
  // cutters in the tray shrink until every one fits in the room under the sheet (a phone has little)
  for (let c = Math.min(72, ts); c >= 34; c -= 2) {
    let x = 0; let y = 0; let rowH = 0;
    d.pieces.forEach((id) => { const [w, h] = sizeOf(oriented(id, 0, false)); const m = Math.max(w, h) * c; if (x + m > trayArea.w - 12) { x = 0; y += rowH + 16; rowH = 0; } x += m + 18; rowH = Math.max(rowH, m); });
    cs = c;
    if (y + rowH + 16 <= trayArea.h) break;
  }
  // the tray lays unplaced cutters out in wrapping rows
  function trayHomes(s) {
    const homes = {};
    let x = trayArea.x + 6; let y = trayArea.y + 8; let rowH = 0;
    d.pieces.forEach((id, i) => {
      if (s.pl[i]) return;
      const o = s.or[i];
      const cells = oriented(id, o.rot, o.flip);
      const [w, h] = sizeOf(cells);
      const bw = w * cs; const bh = h * cs;
      if (x + bw > trayArea.x + trayArea.w) { x = trayArea.x + 6; y += rowH + 16; rowH = 0; }
      homes[i] = { x, y, w: bw, h: bh };
      x += bw + 18; rowH = Math.max(rowH, bh);
    });
    return homes;
  }
  const sheetCell = (c, r) => ({ x: sheet.x + c * ts, y: sheet.y + r * ts, w: ts, h: ts });
  let turnBtn = null; let flipBtn = null;
  if (ctx.dock) {
    turnBtn = gumdrop({ role: 'berry', shape: 'pill', label: 'Turn', icon: 'turn', test: 'turn', at: { x: 0, y: 4, w: 170, h: 72 }, onPress: () => orient('turn'), repeat: true });
    flipBtn = gumdrop({ role: 'berry', shape: 'pill', label: 'Flip', icon: 'flip', test: 'flip', at: { x: 182, y: 4, w: 170, h: 72 }, onPress: () => orient('flip'), repeat: true });
    ctx.dock.append(turnBtn, flipBtn);
  }
  function orient(kind) {
    const held = dnd.held;
    if (!held) { ctx.sayTip('4.2.tip', 'Pick up a cutter, then press Turn.'); return; }
    const s = ctx.state();
    const i = held.i;
    if (s.pl[i]) return;
    const o = s.or[i];
    ctx.dispatch({ t: 'orient', i, rot: kind === 'turn' ? o.rot + 1 : o.rot, flip: kind === 'flip' ? !o.flip : o.flip });
    const hi2 = i;
    setTimeout(() => dnd.holdWhere((p) => p.i === hi2), 0);
  }

  function render(s) {
    back.innerHTML = '';
    front.innerHTML = '';
    // the dough sheet
    let g = `<rect x="${sheet.x - 16}" y="${sheet.y - 16}" width="${sheet.w + 32}" height="${sheet.h + 32}" rx="22" fill="${lin('cocoa')}"/><rect x="${sheet.x - 8}" y="${sheet.y - 8}" width="${sheet.w + 16}" height="${sheet.h + 16}" rx="16" fill="#22100A" fill-opacity=".5"/>`;
    const occ = new Set();
    s.pl.forEach((p, i) => { if (p) cellsOf(d, s, i).forEach(([x, y]) => occ.add(y * d.W + x)); });
    for (let r = 0; r < d.H; r++) for (let c = 0; c < d.W; c++) {
      const x = sheet.x + c * ts; const y = sheet.y + r * ts;
      g += `<rect x="${x + 3}" y="${y + 3}" width="${ts - 6}" height="${ts - 6}" rx="${ts * 0.14}" fill="#F4D9A3"/><rect x="${x + 6}" y="${y + 5}" width="${ts - 12}" height="${ts * 0.2}" rx="8" fill="#fff" fill-opacity=".45"/>`;
    }
    back.innerHTML = svg(AW, AH, g);
    const sh = document.createElement('div');
    sh.className = 'tgt';
    sh.dataset.target = 'sheet';
    sh.dataset.test = 'sheet';
    sh.tabIndex = 0;
    sh.setAttribute('role', 'button');
    sh.setAttribute('aria-label', 'Dough sheet');
    Object.assign(sh.style, { left: `${sheet.x}px`, top: `${sheet.y}px`, width: `${sheet.w}px`, height: `${sheet.h}px` });
    back.append(sh);
    const homes = trayHomes(s);
    d.pieces.forEach((id, i) => {
      const p = s.pl[i];
      const glaze = GLAZE[i % GLAZE.length];
      const o = p || s.or[i];
      const cells = oriented(id, o.rot, o.flip);
      let r;
      let size;
      if (p) { size = ts; r = { x: sheet.x + p.x * ts, y: sheet.y + p.y * ts }; }
      else { size = cs; r = homes[i]; }
      const art = cutterSvg(cells, size, glaze, false);
      const el = document.createElement('div');
      asPiece(el, { kind: 'cutter', i, id }, `${SHAPE_NAMES[id]} cutter${p ? ', placed' : ''}`);
      el.dataset.test = `cutter-${i}`;
      Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${art.w}px`, height: `${art.h}px`, minWidth: '0', minHeight: '0', pointerEvents: 'auto' });
      el.innerHTML = art.html;
      front.append(el);
    });
  }

  function anchorFor(piece, ptCenter) {
    const s = ctx.state();
    const o = s.pl[piece.i] || s.or[piece.i];
    const cells = oriented(piece.id, o.rot, o.flip);
    const [w, h] = sizeOf(cells);
    const gx = (ptCenter.x - sheet.x) / ts - w / 2;
    const gy = (ptCenter.y - sheet.y) / ts - h / 2;
    let best = null; let bd = 1e9;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const x = Math.round(gx) + dx; const y = Math.round(gy) + dy;
      const dist = Math.hypot(x - gx, y - gy);
      if (dist < bd && fits(d, s, piece.i, o.rot, o.flip, x, y)) { bd = dist; best = [x, y]; }
    }
    return best || [Math.round(gx), Math.round(gy)];
  }
  const dnd = createDnd(host, {
    bump: ctx.bump,
    pick: () => ctx.score.pick(),
    resolve(piece, p, info) {
      if (within(p, sheet, 30)) return { kind: 'sheet' };
      if (piece.placed !== false && ctx.state().pl[piece.i]) return { kind: 'tray' };
      return null;
    },
    keyTarget(piece, el) { return el.dataset.target === 'sheet' ? { kind: 'sheet' } : null; },
    drop(piece, target, info) {
      const s = ctx.state();
      if (target.kind === 'tray') return ctx.dispatch({ t: 'lift', i: piece.i }).ok;
      // centre of the dragged cutter
      const el = [...front.querySelectorAll('.pc')].find((x) => x.__piece === piece);
      let c;
      if (info.tap || info.key) c = info.to || center(sheet);
      else c = { x: parseFloat(el.style.left) + parseFloat(el.style.width) / 2 + info.dx, y: parseFloat(el.style.top) + parseFloat(el.style.height) / 2 + info.dy };
      const [x, y] = anchorFor(piece, c);
      if (s.pl[piece.i]) {
        // moving a placed cutter: lift it and put it down again
        const r1 = ctx.dispatch({ t: 'lift', i: piece.i });
        if (!r1.ok) return false;
        const r2 = ctx.dispatch({ t: 'place', i: piece.i, x, y });
        return r2.ok;
      }
      const r = ctx.dispatch({ t: 'place', i: piece.i, x, y });
      if (r.ok) ctx.score.press_cutter();
      return r.ok;
    },
  });

  const board = {
    render(s, fx) {
      dnd.clear();
      render(s);
    },
    refuse() {},
    solvedMoment() {
      // the cutters press, lift away, and the shapes bake into glazed cookies
      front.querySelectorAll('.pc').forEach((el, k) => {
        el.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.94)' }, { transform: 'scale(1)' }], { duration: 700, delay: k * 120 });
        const bake = document.createElement('div');
        bake.style.cssText = 'position:absolute;inset:0;border-radius:10px;background:rgba(217,143,59,.0)';
      });
      ctx.score.level_all();
    },
    rects(a) {
      const s = ctx.state();
      const homes = trayHomes(s);
      const from = homes[a.i] || { x: sheet.x, y: sheet.y, w: 72, h: 72 };
      const cells = oriented(d.pieces[a.i], a.rot, a.flip);
      const [w, h] = sizeOf(cells);
      return { from, to: { x: sheet.x + a.x * ts, y: sheet.y + a.y * ts, w: w * ts, h: h * ts } };
    },
    gestures(a, st) {
      const s = st || ctx.state();
      const homes = trayHomes(s);
      const home = homes[a.i];
      const out = [];
      const o = s.or[a.i];
      const held = dnd.held?.i === a.i;
      const cx = home.x + home.w / 2; const cy = home.y + home.h / 2;
      if (!held) out.push({ kind: 'tap', x: cx, y: cy, label: 'pick up the cutter' });
      // press Turn and Flip until it is the right way round
      let rot = o.rot; let flip = o.flip;
      if (flip !== a.flip) { out.push({ kind: 'tap', ...ctx.dockPoint('flip'), label: 'flip' }); flip = a.flip; }
      let turns = ((a.rot - rot) % 4 + 4) % 4;
      while (turns-- > 0) out.push({ kind: 'tap', ...ctx.dockPoint('turn'), label: 'turn' });
      const cells = oriented(d.pieces[a.i], a.rot, a.flip);
      const [w, h] = sizeOf(cells);
      const tx = sheet.x + (a.x + w / 2) * ts; const ty = sheet.y + (a.y + h / 2) * ts;
      out.push({ kind: 'tap', x: tx, y: ty, label: 'place on the sheet' });
      return out;
    },
    destroy() { dnd.destroy(); },
  };
  board.render(ctx.state(), null);
  return board;
}
