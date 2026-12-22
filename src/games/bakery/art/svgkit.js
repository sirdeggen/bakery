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
