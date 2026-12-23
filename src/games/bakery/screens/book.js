// The recipe book: every puzzle she has met, with a picture of the way she solved it.
import { mountScene } from '../scene.js';
import { gumdrop, createRibbon, place, icon } from '../ui.js';
import { Actor } from '../art/actors.js';
import { itemSvg } from '../art/items.js';
import { installDefs } from '../art/svgkit.js';
import { PUZZLE_LIST, BY_ID, replaySolution, rulesFor } from '../rules/index.js';
import * as share from '../rules/share.js';
import * as tray from '../rules/tray.js';
import * as cutters from '../rules/cutters.js';
import * as coins from '../rules/coins.js';
import { PICS } from '../boards/steps.js';
import { CHAPTERS, P, SYS, CAPTIONS } from '../data/story.js';
import { CAST } from '../../../cast.js';
import { PAL } from '../art/palette.js';
import { bindPress } from '../../../press.js';

const PRODUCT = { 1: ['Plain Snow Loaf', 'loaf'], 2: ['Slow-Rise Rolls', 'rolls'], 3: ['Dawn Buns', 'buns'], 4: ['Shaped Cookies', 'cookies'], 5: ['The Supper Tart', 'tart'] };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function humanFraction(units) {
  const whole = Math.floor(units / 16);
  const rem = units % 16;
  const frac = { 0: '', 2: 'an eighth', 4: 'a quarter', 6: 'three eighths', 8: 'a half', 10: 'five eighths', 12: 'three quarters', 14: 'seven eighths' }[rem] ?? `${rem} sixteenths`;
  if (whole && rem) return `${whole} and ${frac.replace(/^an? /, 'a ')}`.replace('and a three', 'and three').replace('and a five', 'and five').replace('and a seven', 'and seven');
  if (whole) return String(whole);
  return frac || 'none';
}

/** A small picture of her own solution, as SVG markup (240 x 110). */
export function thumbnail(id, sol) {
  const p = BY_ID[id];
  const d = p.data;
  const W = 240; const H = 104;
  const state = replaySolution(id, sol);
  if (!state) return { svg: '', measure: '' };
  let inner = '';
  let measure = '';
  switch (p.type) {
    case 'jugs': {
      const moves = sol.slice(0, 11);
      measure = d.barrel === false ? 'Four and four' : `${d.target} ${d.target === 1 ? 'cup' : 'cups'} of ${d.stuff}`;
      moves.forEach((m, i) => {
        const x = 12 + i * 19;
        const cap = d.caps[m[1]] ?? 0;
        const col = { 1: '#FF86B3', 2: '#7BE0BC', 3: '#D81E4B', 5: '#6B3C25', 8: '#6B3C25' }[cap] || '#7BE0BC';
        inner += m[0] === 'tip' ? `<path d="M${x} 36 l8 14 l8 -14" stroke="#7FA6DE" stroke-width="3" fill="none"/>` : `<path d="M${x} 30 h14 q0 16 -7 16 q-7 0 -7 -16 z" fill="${col}"/>${m[0] === 'pour' ? `<path d="M${x + 3} 54 l8 0" stroke="#3E67AE" stroke-width="3"/>` : ''}`;
      });
      inner += `<g transform="translate(88 64)"><path d="M0 0 h64 q0 30 -32 30 q-32 0 -32 -30z" fill="${PAL.mint[1]}"/><text x="32" y="22" text-anchor="middle" font-family="Andika" font-weight="700" font-size="22" fill="#fff">${d.target ?? ''}</text></g>`;
      break;
    }
    case 'steps': {
      measure = 'Seven steps in order';
      sol.forEach((cid, i) => { inner += `<g transform="translate(${6 + i * 33} 14) scale(.5)"><rect width="60" height="70" rx="10" fill="#fff" stroke="${PAL.pink[1]}" stroke-width="4"/><g transform="translate(0 6)">${PICS[cid] || ''}</g></g><text x="${22 + i * 33}" y="74" text-anchor="middle" font-family="Andika" font-weight="700" font-size="14" fill="#3E2014">${i + 1}</text>`; });
      break;
    }
    case 'shelves': {
      measure = 'Every dough in its place';
      d.bowls.forEach((b, i) => { const sl = d.slots.find((x) => x.id === sol[b.id]); inner += `<g transform="translate(${8 + i * 58} 20)"><ellipse cx="25" cy="34" rx="24" ry="14" fill="${PAL.cream[1]}"/><path d="M6 32 q19 -26 38 0 z" fill="${b.id === 'pastry' ? '#F7E3B5' : '#F4D9A3'}"/><text x="25" y="62" text-anchor="middle" font-family="Andika" font-weight="700" font-size="12" fill="#3E2014">${esc(b.label.split(' ')[0])}</text><text x="25" y="76" text-anchor="middle" font-family="Andika" font-weight="700" font-size="14" fill="#9E2A5C">${sl.temp}°</text></g>`; });
      break;
    }
    case 'rods': {
      measure = 'Out before the bell';
      const lanes = Object.keys(d.lanes);
      const bw = (W - 40) / d.T;
      let y = 10;
      lanes.forEach((l) => { inner += `<rect x="10" y="${y}" width="${W - 30}" height="${d.lanes[l] * 20}" rx="6" fill="#22100A" fill-opacity=".14"/>`; y += d.lanes[l] * 20 + 4; });
      const rowY = {}; let yy = 10; lanes.forEach((l) => { rowY[l] = yy; yy += d.lanes[l] * 20 + 4; });
      d.trays.forEach((t, ti) => t.stages.forEach((st, k) => { const s0 = sol[t.id][k]; const col = { shelf: '#FF86B3', oven: '#FFC46B', bench: '#7BE0BC' }[st.lane]; const sub = st.lane === 'shelf' ? (ti % d.lanes.shelf) * 20 : 0; inner += `<rect x="${10 + s0 * bw}" y="${rowY[st.lane] + sub + 2}" width="${st.dur * bw - 2}" height="16" rx="6" fill="${col}"/>`; }));
      inner += `<text x="${W - 14}" y="${y + 14}" text-anchor="end" font-family="Andika" font-weight="700" font-size="13" fill="#9E2A5C">bell</text>`;
      break;
    }
    case 'share': {
      const fin = replaySolution(id, sol);
      const sums = share.sums(d, fin);
      measure = `${humanFraction(sums[0])} each`;
      const n = d.plates.length;
      const cw = (W - 12) / n;
      d.plates.forEach((pn, k) => { const cx = 6 + cw * (k + 0.5); inner += `<ellipse cx="${cx}" cy="40" rx="${Math.min(26, cw * 0.4)}" ry="16" fill="#E8F3FF" stroke="${PAL.mint[1]}" stroke-width="3"/><text x="${cx}" y="46" text-anchor="middle" font-family="Andika" font-weight="700" font-size="13" fill="#9E2A5C">${sums[k] / 16 % 1 === 0 ? sums[k] / 16 : humanFraction(sums[k]).replace('a half', '1/2').replace('a quarter', '1/4').replace('three quarters', '3/4')}</text><text x="${cx}" y="76" text-anchor="middle" font-family="Andika" font-weight="700" font-size="12" fill="#3E2014">${CAST[pn].name}</text>`; });
      break;
    }
    case 'tray': {
      const ts = Math.min(22, 80 / d.H);
      const gs = tray.groups(d, state);
      const TINT = ['#FFD0E2', '#BFF5E0', '#FFE3A8', '#BFD9F5', '#E9D2FF', '#FFC9A8'];
      const gi = {}; gs.forEach((g, i) => g.cells.forEach((c) => (gi[c] = i)));
      const ox = (W - ts * d.W) / 2;
      for (let c = 0; c < d.W * d.H; c++) inner += `<rect x="${ox + (c % d.W) * ts + 1}" y="${12 + Math.floor(c / d.W) * ts + 1}" width="${ts - 2}" height="${ts - 2}" rx="3" fill="${TINT[gi[c] % 6]}"/>`;
      state.cuts.forEach((k) => { const [a, b] = k.split('-').map(Number); if (b - a === 1) { const x = ox + (b % d.W) * ts; const y = 12 + Math.floor(a / d.W) * ts; inner += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + ts}" stroke="#8A4417" stroke-width="2.5"/>`; } else { const y = 12 + Math.floor(b / d.W) * ts; const x = ox + (a % d.W) * ts; inner += `<line x1="${x}" y1="${y}" x2="${x + ts}" y2="${y}" stroke="#8A4417" stroke-width="2.5"/>`; } });
      (d.cherries || []).forEach(([cx, cy]) => { inner += `<circle cx="${ox + (cx + 0.5) * ts}" cy="${12 + (cy + 0.5) * ts}" r="${ts * 0.22}" fill="#D81E4B"/>`; });
      measure = `${d.kids.length} pieces of ${(d.W * d.H) / d.kids.length}${d.cherries ? ', one cherry each' : ''}`;
      break;
    }
    case 'cutters': {
      const ts = Math.min(20, 80 / d.H);
      const ox = (W - ts * d.W) / 2;
      const TINT = ['#FFD0E2', '#BFF5E0', '#FFE3A8', '#BFD9F5'];
      d.pieces.forEach((pid, i) => cutters.cellsOf(d, state, i).forEach(([x, y]) => { inner += `<rect x="${ox + x * ts + 1}" y="${12 + y * ts + 1}" width="${ts - 2}" height="${ts - 2}" rx="3" fill="${TINT[i % 4]}" stroke="#7FA6DE" stroke-width="1.5"/>`; }));
      measure = 'No scraps';
      break;
    }
    case 'coins': {
      const vals = String(sol).split('+').map(Number);
      vals.forEach((v, i) => { const col = { 1: '#E5508A', 2: '#2FB38F', 5: '#D81E4B' }[v]; inner += `<g transform="translate(${14 + i * 40} 18)"><circle cx="17" cy="17" r="16" fill="${col}"/><text x="17" y="24" text-anchor="middle" font-family="Andika" font-weight="700" font-size="20" fill="#fff">${v}</text></g>`; });
      measure = d.mode === 'exact' ? `${d.price} coins` : `${vals.reduce((a, b) => a + b, 0)} change`;
      inner += `<text x="14" y="84" font-family="Andika" font-weight="700" font-size="16" fill="#3E2014">${d.mode === 'exact' ? `${vals.join(' + ')} = ${d.price}` : `${d.price} + ${vals.join(' + ')} = ${d.paid}`}</text>`;
      break;
    }
    default: break;
  }
  return { svg: `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" aria-hidden="true">${inner}</svg>`, measure };
}

export async function open(app, host, params = {}) {
  installDefs();
  const L = app.layout();
  const { W, H } = L;
  const land = W >= H;
  const scene = await mountScene(host, 'book', W, H, { bakeOpts: { key: 'book' } });
  const ui = document.createElement('div');
  ui.className = 'ui';
  host.append(ui);
  app.chrome(ui, L);
  const ribbon = createRibbon(L.ribbon, () => app.speech.speak(app.lastLine, 'narrator'));
  ui.append(ribbon.el);
  app.ribbon = ribbon;
  app.bed.play('book');
  const cat = new Actor({ kind: 'cat', id: 'biscuit', h: 74, pose: 'idle' });
  // Biscuit sits on the margin below the book's lower edge, wholly in view
  scene.cast.add('biscuit', cat, W - L.ins.right - 70, H - L.ins.bottom - 4);
  const save = app.save;
  const reached = [1, 2, 3, 4, 5].filter((c) => c <= save.story.ch && save.story.started || PUZZLE_LIST.some((p) => p.ch === c && save.solved[p.id]));
  const spreads = [{ kind: 'contents' }, ...reached.map((ch) => ({ kind: 'chapter', ch }))];
  let idx = params.ch ? Math.max(0, spreads.findIndex((s) => s.ch === params.ch)) : Math.min(spreads.length - 1, save.story.started ? Math.max(1, reached.length) : 0);
  let page = 0; // portrait shows one page at a time: 0 left, 1 right
  const book = document.createElement('div');
  book.className = 'book';
  const bookR = land ? { x: L.ins.left + 40, y: L.board.y + 4, w: W - 80 - L.ins.left - L.ins.right, h: H - L.board.y - 80 - L.ins.bottom } : { x: L.ins.left + 20, y: L.board.y + 4, w: W - 40 - L.ins.left - L.ins.right, h: H - L.board.y - 80 - L.ins.bottom };
  place(book, bookR);
  ui.append(book);
  const prev = gumdrop({ role: 'berry', shape: 'round', label: 'Back page', icon: 'left', test: 'prev', at: { x: bookR.x + 18, y: bookR.y + bookR.h - 92, w: 72, h: 72 }, onPress: () => turn(-1), repeat: true });
  const nextB = gumdrop({ role: 'berry', shape: 'round', label: 'Next page', icon: 'right', test: 'nextpage', at: { x: bookR.x + bookR.w - 90, y: bookR.y + bookR.h - 92, w: 72, h: 72 }, onPress: () => turn(1), repeat: true });
  ui.append(prev, nextB);
  function turn(dir) {
    app.score.page();
    if (!land) {
      const n = page + dir;
      if (n < 0) { if (idx > 0) { idx -= 1; page = 1; } } else if (n > 1) { if (idx < spreads.length - 1) { idx += 1; page = 0; } } else page = n;
    } else idx = Math.max(0, Math.min(spreads.length - 1, idx + dir));
    paint(dir);
    app.bump();
  }
  const leftHtml = (sp) => {
    if (sp.kind === 'contents') {
      const rows = reached.map((ch) => `<button type="button" class="toc-row" data-test="toc-${ch}"><span class="toc-pic">${itemSvg(PRODUCT[ch][1])}</span><span><b>Chapter ${ch}</b><br>${CHAPTERS[ch].name}</span></button>`).join('');
      return `<h2>Contents</h2>${rows || '<p class="soft">The story begins when you press Begin.</p>'}`;
    }
    const facts = PUZZLE_LIST.filter((p) => p.ch === sp.ch && save.solved[p.id] && P[p.id].fact).map((p) => `<li>${esc(P[p.id].fact)}</li>`).join('');
    return `<h2>${PRODUCT[sp.ch][0]}</h2><div class="prod">${itemSvg(PRODUCT[sp.ch][1])}</div><div class="place">${esc(CHAPTERS[sp.ch].place)}</div><ul class="facts">${facts || '<li class="soft">Facts appear when a puzzle is solved.</li>'}</ul>`;
  };
  const rightHtml = (sp) => {
    if (sp.kind === 'contents') {
      const cur = save.story.started ? `Now: chapter ${save.story.ch}, ${CHAPTERS[save.story.ch].name}.` : 'Nothing baked yet.';
      return `<h2>Audrey's recipe book</h2><p class="lead">${esc(cur)}</p><div class="biscuit-note">Biscuit keeps every way you solved it.</div>`;
    }
    const cards = PUZZLE_LIST.filter((p) => p.ch === sp.ch).map((p, i) => {
      const sol = save.solved[p.id];
      const first = PUZZLE_LIST.find((q) => q.ch === sp.ch && !save.solved[q.id]);
      const open = sol || p === first || (save.story.ch === sp.ch && save.story.puzzle === p.id);
      if (!open && !(save.story.ch > sp.ch)) return '';
      let body = '<div class="empty-plate"></div>';
      let measure = 'Not solved yet';
      if (sol) { const t = thumbnail(p.id, sol); body = t.svg; measure = t.measure; }
      return `<div class="pcard"><div class="pc-head"><div class="pc-title">${esc(p.title)}</div><button type="button" class="pc-btn ${sol ? 'again' : 'try'}" data-test="${sol ? 'again' : 'try'}-${p.id}" data-id="${p.id}" aria-label="${sol ? 'Bake again' : 'Try'}: ${esc(p.title)}">${sol ? 'Again' : 'Try'}</button></div><div class="pc-pic">${body}</div><div class="pc-measure">${esc(measure)}</div></div>`;
    }).join('');
    return `<div class="cards">${cards}</div>`;
  };
  function paint(dir = 0) {
    const sp = spreads[idx];
    const first = !app.sitting.said.has('bookIntro');
    book.innerHTML = land
      ? `<div class="bpage l">${leftHtml(sp)}</div><div class="spine"></div><div class="bpage r">${rightHtml(sp)}</div>`
      : `<div class="bpage single">${page === 0 ? leftHtml(sp) : rightHtml(sp)}</div>`;
    book.dataset.page = `${idx}:${page}`;
    if (dir && book.animate) book.animate([{ transform: `translateX(${dir * 40}px)`, opacity: 0.4 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 350, easing: 'ease-out' });
    prev.style.visibility = idx === 0 && page === 0 ? 'hidden' : 'visible';
    nextB.style.visibility = idx === spreads.length - 1 && (land || page === 1) ? 'hidden' : 'visible';
    book.querySelectorAll('.pc-btn').forEach((b) => bindPress(b, () => {
      app.score.press();
      app.go('puzzle', { id: b.dataset.id, fromBook: true }, { from: { view: 'book', params: { ch: sp.ch } } });
    }));
    book.querySelectorAll('.toc-row').forEach((b) => bindPress(b, () => { const ch = +b.dataset.test.split('-')[1]; idx = spreads.findIndex((s) => s.ch === ch); page = 0; paint(1); app.bump(); }));
  }
  paint();
  // a horizontal swipe turns the page too
  let sx = null;
  book.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  book.addEventListener('pointerup', (e) => { if (sx != null && Math.abs(e.clientX - sx) > 80 && !e.target.closest('button')) turn(e.clientX < sx ? 1 : -1); sx = null; });
  const first = !app.sitting.said.has('bookIntro');
  app.sitting.said.add('bookIntro');
  app.say(SYS.bookIntro[1], 'narrator', { silent: !first });
  return { view: 'book', L, destroy() { scene.destroy(); app.ribbon = null; }, label: () => 'book' };
}
