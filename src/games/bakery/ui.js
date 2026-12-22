// Buttons, icons and the line ribbon. Buttons are DOM <button> elements with a glossy gumdrop look
// made from gradients (no CSS filters), real text for the label, and an inline SVG pictogram.
import { bindPress } from '../../press.js';

const P = {
  home: '<path d="M8 25 L24 9 L40 25"/><path d="M12 22 V39 H21 V29 H27 V39 H36 V22"/>',
  back: '<path d="M30 9 L14 24 L30 39"/>',
  sound: '<path d="M7 19 H14 L23 11 V37 L14 29 H7 Z" fill="currentColor"/><path d="M30 18 Q36 24 30 30"/><path d="M34 12 Q45 24 34 36"/>',
  soundoff: '<path d="M7 19 H14 L23 11 V37 L14 29 H7 Z" fill="currentColor"/><path d="M31 19 L43 31 M43 19 L31 31"/>',
  voice: '<path d="M8 11 H40 V31 H27 L19 39 V31 H8 Z" fill="currentColor" fill-opacity=".25"/><path d="M15 20 H33 M15 25 H27"/>',
  voiceoff: '<path d="M8 11 H40 V31 H27 L19 39 V31 H8 Z" fill="currentColor" fill-opacity=".25"/><path d="M6 6 L42 42"/>',
  speaker: '<path d="M7 19 H14 L23 11 V37 L14 29 H7 Z" fill="currentColor"/><path d="M30 18 Q36 24 30 30"/><path d="M34 12 Q45 24 34 36"/>',
  hint: '<g fill="currentColor" stroke="none"><ellipse cx="13" cy="21" rx="4.6" ry="5.6" transform="rotate(-25 13 21)"/><ellipse cx="21" cy="12" rx="4.6" ry="5.8"/><ellipse cx="31" cy="12" rx="4.6" ry="5.8"/><ellipse cx="39" cy="21" rx="4.6" ry="5.6" transform="rotate(25 39 21)"/><path d="M26 23 C17 23 11 32 16 37 C20 41 23 38 26 38 C29 38 32 41 36 37 C41 32 35 23 26 23Z"/></g>',
  undo: '<path d="M15 17 H30 A10 10 0 0 1 30 37 H17"/><path d="M22 9 L14 17 L22 25"/>',
  again: '<path d="M39 25 A15 15 0 1 1 34 13"/><path d="M35 5 V14 H44"/>',
  next: '<path d="M9 24 H36"/><path d="M25 12 L37 24 L25 36"/>',
  skip: '<path d="M10 11 L23 24 L10 37"/><path d="M26 11 L39 24 L26 37"/>',
  turn: '<path d="M37 23 A13 13 0 1 0 32 34"/><path d="M38 11 V23 H26"/>',
  flip: '<path d="M24 6 V42" stroke-dasharray="3 4"/><path d="M19 13 L7 35 H19 Z" fill="currentColor" fill-opacity=".3"/><path d="M29 13 L41 35 H29 Z" fill="currentColor" fill-opacity=".3"/>',
  sideways: '<path d="M8 15 H40 V34 H8 Z" fill="currentColor" fill-opacity=".2"/><path d="M8 24 H40"/><path d="M3 24 H13 M35 24 H45"/>',
  tipout: '<path d="M9 25 H39 C39 35 32 41 24 41 C16 41 9 35 9 25 Z" fill="currentColor" fill-opacity=".25"/><path d="M24 18 V6"/><path d="M17 12 L24 5 L31 12"/>',
  keep: '<path d="M24 41 C8 29 7 15 17 12 C21 11 24 14 24 17 C24 14 27 11 31 12 C41 15 40 29 24 41 Z" fill="currentColor" fill-opacity=".3"/>',
  book: '<path d="M7 11 Q17 7 24 13 Q31 7 41 11 V38 Q31 34 24 40 Q17 34 7 38 Z" fill="currentColor" fill-opacity=".2"/><path d="M24 13 V40"/>',
  window: '<path d="M10 8 H38 V40 H10 Z" fill="currentColor" fill-opacity=".2"/><path d="M24 8 V40 M10 24 H38"/>',
  brush: '<path d="M31 6 L42 17 L22 37 L10 40 L13 28 Z" fill="currentColor" fill-opacity=".25"/><path d="M26 11 L37 22"/>',
  moon: '<path d="M31 7 A17 17 0 1 0 41 30 A14 14 0 0 1 31 7Z" fill="currentColor" fill-opacity=".3"/>',
  loaf: '<path d="M7 30 C6 17 42 17 41 30 C41 37 7 37 7 30 Z" fill="currentColor" fill-opacity=".25"/><path d="M16 23 L19 30 M24 21 L27 29 M32 23 L34 30"/>',
  play: '<path d="M16 9 L39 24 L16 39 Z" fill="currentColor" fill-opacity=".35"/>',
  question: '<path d="M16 17 C16 6 33 6 33 17 C33 25 24 25 24 32"/><circle cx="24" cy="39" r="1.5" fill="currentColor"/>',
  close: '<path d="M12 12 L36 36 M36 12 L12 36"/>',
  left: '<path d="M30 10 L14 24 L30 38"/>',
  right: '<path d="M18 10 L34 24 L18 38"/>',
  plus: '<path d="M24 10 V38 M10 24 H38"/>',
  check: '<path d="M10 25 L20 35 L39 13"/>',
  trash: '<path d="M10 14 H38 M18 14 V9 H30 V14 M13 14 L15 40 H33 L35 14"/>',
  oven: '<path d="M8 16 H40 V40 H8 Z" fill="currentColor" fill-opacity=".2"/><path d="M14 24 H34 V34 H14 Z"/><circle cx="14" cy="11" r="1.5" fill="currentColor"/><circle cx="22" cy="11" r="1.5" fill="currentColor"/>',
  star: '<path d="M24 6 L29 19 L42 19 L32 27 L36 40 L24 32 L12 40 L16 27 L6 19 L19 19 Z" fill="currentColor" fill-opacity=".3"/>',
};

export function icon(name, size = 40) {
  return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[name] || ''}</svg>`;
}

/**
 * A gumdrop button. role: pink, mint, berry, cherry, cocoa, gold. shape: pill (icon left, label right) or round.
 * `test` becomes data-test; `at` is a layout rectangle {x,y,w,h}.
 */
export function gumdrop({ role = 'pink', shape = 'pill', label = '', icon: ic = '', test = '', at = null, onPress = null, size = 'normal', sub = '', repeat = false }) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `gd gd-${role} gd-${shape} gd-${size}`;
  if (test) b.dataset.test = test;
  b.setAttribute('aria-label', label + (sub ? `, ${sub}` : ''));
  b.innerHTML = `${ic ? `<span class="gd-ico">${icon(ic, shape === 'round' ? 34 : size === 'main' ? 40 : 34)}</span>` : ''}<span class="gd-lab">${label}${sub ? `<small>${sub}</small>` : ''}</span>`;
  if (at) place(b, at);
  if (onPress) bindPress(b, onPress, { repeat });
  return b;
}

export function place(el, r) {
  el.style.left = `${r.x}px`;
  el.style.top = `${r.y}px`;
  el.style.width = `${r.w}px`;
  el.style.height = `${r.h}px`;
  return el;
}

/** The hint button: a round gold gumdrop with Biscuit's paw. */
export function hintButton(at, onPress) {
  return gumdrop({ role: 'gold', shape: 'round', label: 'Hint', icon: 'hint', test: 'hint', at, onPress, size: 'main' });
}

/** A frosted-glass line ribbon with a speaker at its left. Returns { el, set, onRepeat }. */
export function createRibbon(at, onRepeat) {
  const el = document.createElement('div');
  el.className = 'ribbon';
  el.dataset.test = 'ribbon';
  place(el, at);
  el.innerHTML = '<button type="button" class="rib-speak" aria-label="Say it again" data-test="repeat"></button><div class="rib-text" role="status" aria-live="polite"></div>';
  const speak = el.querySelector('.rib-speak');
  speak.innerHTML = icon('speaker', 30);
  const text = el.querySelector('.rib-text');
  bindPress(speak, () => onRepeat?.());
  bindPress(text, () => onRepeat?.());
  let last = '';
  const api = {
    el,
    set(t) {
      if (t === last) return;
      last = t;
      text.classList.add('swap');
      text.textContent = t;
      requestAnimationFrame(() => text.classList.remove('swap'));
      const len = t.length;
      text.dataset.len = len > 70 ? 'long' : len > 44 ? 'mid' : 'short';
    },
    get text() { return last; },
  };
  return api;
}

let noiseUrl = null;
/** A small noise tile as a data URL, used by frosted glass. */
export function noiseDataUrl() {
  if (noiseUrl) return noiseUrl;
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const d = g.createImageData(64, 64);
    let s = 7;
    for (let i = 0; i < d.data.length; i += 4) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const v = (s >>> 24) & 255;
      d.data[i] = d.data[i + 1] = 255;
      d.data[i + 2] = 255;
      d.data[i + 3] = v < 128 ? 0 : 14;
    }
    g.putImageData(d, 0, 0);
    noiseUrl = c.toDataURL();
  } catch {
    noiseUrl = '';
  }
  return noiseUrl;
}
