// SVG helpers for the pieces of the boards: glossy candy fills made from shared gradients (no filters).
import { PAL } from './palette.js';

const NS = 'http://www.w3.org/2000/svg';
let installed = false;

const RAMPS = {
  pink: PAL.pink, mint: PAL.mint, cherry: PAL.cherry, cocoa: PAL.cocoa, gold: PAL.gold, berry: PAL.berry, snow: PAL.snow,
  bread: PAL.bread, cream: PAL.cream, flour: PAL.flour, ink: PAL.ink, skin: PAL.skin,
};

/** Install shared gradient definitions once per document. */
export function installDefs() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
  let html = '<defs>';
  Object.entries(RAMPS).forEach(([k, r]) => {
    html += `<radialGradient id="rg-${k}" cx=".34" cy=".26" r=".92"><stop offset="0" stop-color="${r[0]}"/><stop offset=".48" stop-color="${r[1]}"/><stop offset="1" stop-color="${r[2]}"/></radialGradient>`;
    html += `<linearGradient id="lg-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${r[0]}"/><stop offset=".5" stop-color="${r[1]}"/><stop offset="1" stop-color="${r[2]}"/></linearGradient>`;
    html += `<linearGradient id="hg-${k}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${r[2]}"/><stop offset=".3" stop-color="${r[0]}"/><stop offset=".55" stop-color="${r[1]}"/><stop offset="1" stop-color="${r[2]}"/></linearGradient>`;
  });
  html += '<radialGradient id="shadow-g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#070D22" stop-opacity=".55"/><stop offset=".6" stop-color="#070D22" stop-opacity=".18"/><stop offset="1" stop-color="#070D22" stop-opacity="0"/></radialGradient>';
  html += '<radialGradient id="gloss-g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>';
  html += '<radialGradient id="glow-g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE3A8" stop-opacity=".95"/><stop offset=".5" stop-color="#FFC46B" stop-opacity=".35"/><stop offset="1" stop-color="#FFC46B" stop-opacity="0"/></radialGradient>';
  html += '</defs>';
  svg.innerHTML = html;
  document.body.prepend(svg);
}

export const fill = (k) => `url(#rg-${k})`;
export const lin = (k) => `url(#lg-${k})`;
export const horiz = (k) => `url(#hg-${k})`;

/** A soft contact shadow ellipse. */
export const shadow = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#shadow-g)"/>`;
/** A crisp highlight ellipse. */
export const hi = (cx, cy, rx, ry, rot = -25) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" fill-opacity=".92" transform="rotate(${rot} ${cx} ${cy})"/>`;
export const softHi = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#gloss-g)"/>`;

export function svg(w, h, inner, extra = '') {
  return `<svg xmlns="${NS}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" ${extra} aria-hidden="true" focusable="false" style="overflow:visible">${inner}</svg>`;
}

export const text = (x, y, s, size = 30, color = '#fff', shadowColor = '#3E2014', anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Andika, sans-serif" font-weight="700" font-size="${size}" fill="${color}" stroke="${shadowColor}" stroke-width="${size * 0.07}" paint-order="stroke" stroke-linejoin="round">${s}</text>`;
export const label = (x, y, s, size = 26, color = '#E8F3FF') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Andika, sans-serif" font-weight="700" font-size="${size}" fill="${color}">${s}</text>`;

let slabN = 0;
/**
 * A glazed rose-marble slab: the lit counter a board stands on. The room stays visible around it; the slab has
 * a bright top, veins, a warm patch of window light, a lip with a rim light, and a soft cast shadow.
 * `light` is the x (0..1) where the warm window light falls.
 */
export function slab(x, y, w, h, { r = 30, seed = 1, light = 0.3, tint = 0 } = {}) {
  const id = `sl${++slabN}`;
  const lip = 14;
  let s = `<defs><linearGradient id="${id}t" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="#FFF1EA"/><stop offset=".45" stop-color="#F3D6DC"/><stop offset="1" stop-color="#DDB3C4"/></linearGradient>`;
  s += `<linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C98FAA"/><stop offset="1" stop-color="#8A4568"/></linearGradient>`;
  s += `<radialGradient id="${id}w" cx="${light}" cy="0" r=".85"><stop offset="0" stop-color="#FFE1A0" stop-opacity=".62"/><stop offset=".55" stop-color="#FFC48A" stop-opacity=".16"/><stop offset="1" stop-color="#FFC48A" stop-opacity="0"/></radialGradient>`;
  s += `<clipPath id="${id}c"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath></defs>`;
  s += `<ellipse cx="${x + w / 2}" cy="${y + h + lip + 6}" rx="${w * 0.52}" ry="14" fill="#1A0A24" fill-opacity=".38"/>`;
  s += `<rect x="${x}" y="${y + lip}" width="${w}" height="${h}" rx="${r}" fill="url(#${id}f)"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${id}t)"/>`;
  s += `<g clip-path="url(#${id}c)">`;
  let q = seed * 9301 + 49297;
  const rnd = () => { q = (q * 9301 + 49297) % 233280; return q / 233280; };
  for (let i = 0; i < 7; i++) {
    const x0 = x + rnd() * w; const y0 = y + rnd() * h * 0.3;
    s += `<path d="M${x0.toFixed(0)} ${y0.toFixed(0)} C${(x0 + 60 + rnd() * 120).toFixed(0)} ${(y0 + h * 0.2).toFixed(0)} ${(x0 - 80 + rnd() * 120).toFixed(0)} ${(y0 + h * 0.5).toFixed(0)} ${(x0 + rnd() * 160).toFixed(0)} ${(y + h).toFixed(0)}" stroke="${i % 3 === 0 ? '#C77B9B' : '#fff'}" stroke-opacity="${i % 3 === 0 ? 0.22 : 0.55}" stroke-width="${(1 + rnd() * 2).toFixed(1)}" fill="none"/>`;
  }
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}w)"/>`;
  s += `<rect x="${x + 14}" y="${y + 4}" width="${w - 28}" height="7" rx="3.5" fill="#fff" fill-opacity=".7"/>`;
  s += '</g>';
  s += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${w - 3}" height="${h - 3}" rx="${r}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3"/>`;
  s += `<rect x="${x + 10}" y="${y + 10}" width="${w - 20}" height="${h - 20}" rx="${Math.max(6, r - 10)}" fill="none" stroke="#C98FAA" stroke-opacity=".25" stroke-width="2"/>`;
  return s;
}
