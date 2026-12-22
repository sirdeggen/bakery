import { CAST, SKIN } from '../../cast.js';

const INK = '#5E4632';
const PAPER = '#F5EFE4';
const BIRCH = '#E6D5B8';
const OAK = '#C9A77C';
const SAGE = '#9DB08F';
const CLAY = '#C98A6A';
const SKY = '#93AAB7';
const OCHRE = '#D4A857';

let seq = 0;

function nextId() {
  seq += 1;
  return `b${seq}`;
}

function woodOpen(id, w, h) {
  return `<defs>
    <filter id="${id}s" x="-40%" y="-40%" width="180%" height="190%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="1.7" result="blur"/>
      <feOffset dy="2.2" in="blur" result="off"/>
      <feFlood flood-color="${INK}" flood-opacity="0.28"/>
      <feComposite in2="off" operator="in" result="shade"/>
      <feMerge>
        <feMergeNode in="shade"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <pattern id="${id}g" width="9" height="7" patternUnits="userSpaceOnUse">
      <path d="M0 2 Q4.5 0.6 9 2" fill="none" stroke="${INK}" stroke-opacity="0.18" stroke-width="0.7"/>
      <path d="M0 5 Q4.5 3.7 9 5" fill="none" stroke="${OAK}" stroke-opacity="0.4" stroke-width="0.6"/>
    </pattern>
    <linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.45"/>
      <stop offset="0.45" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
  </defs>`;
}

function svg(body, box = '0 0 64 64', { shadow = true, label = '' } = {}) {
  const id = nextId();
  const title = label ? `<title>${label}</title>` : '';
  const wrap = shadow ? `<g filter="url(#${id}s)">${body}</g>` : body;
  return `<svg viewBox="${box}" aria-hidden="true">${title}${woodOpen(id, 64, 64)}${wrap}</svg>`;
}

function grain(id, x, y, w, h, rx) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#${id}g)"/>`;
}

const SHIRT = {
  audrey: SAGE,
  mommy: SKY,
  daddy: OAK,
  mia: CLAY,
  olivia: OCHRE,
  bella: SAGE,
  hugh: OAK,
  luke: BIRCH,
  tristan: SKY,
};

/** A small peg for the hair check. The shop draws the shared portraits. */
export function personSvg(id) {
  const cast = CAST[id] || CAST.audrey;
  const grown = Boolean(cast.grownUp);
  const height = grown ? 168 : 142;
  const cx = 40;
  const headY = grown ? 48 : 42;
  const headR = grown ? 17 : 15.5;
  const bodyW = grown ? 36 : 32;
  const bodyH = grown ? 46 : 38;
  const bodyY = headY + headR - 4;
  const cloth = SHIRT[cast.id] || SAGE;
  const hair = cast.hair;
  const cap = `M${cx - headR} ${headY - 1} C${cx - headR - 1} ${headY - headR - 10} ${cx + headR + 1} ${headY - headR - 10} ${cx + headR} ${headY - 1} C${cx + headR - 6} ${headY - 8} ${cx - headR + 6} ${headY - 8} ${cx - headR} ${headY - 1}Z`;
  let locks = `<path d="${cap}" fill="${hair}"/>`;
  if (cast.style === 'ponytail') {
    locks = `<ellipse cx="${cx + headR + 2}" cy="${headY + 16}" rx="7" ry="14" fill="${hair}" transform="rotate(16 ${cx + headR + 2} ${headY + 16})"/>${locks}<circle cx="${cx + headR * 0.55}" cy="${headY - 2}" r="3.2" fill="${OCHRE}"/>`;
  } else if (cast.style === 'long') {
    locks = `<path d="M${cx - headR} ${headY + 2} C${cx - headR - 6} ${headY + 28} ${cx - 8} ${headY + 40} ${cx - 4} ${headY + 46} L${cx + 4} ${headY + 46} C${cx + 8} ${headY + 40} ${cx + headR + 6} ${headY + 28} ${cx + headR} ${headY + 2}Z" fill="${hair}"/>${locks}`;
  } else if (cast.style === 'bun') {
    locks = `<circle cx="${cx}" cy="${headY - headR + 1}" r="8" fill="${hair}"/>${locks}`;
  } else if (cast.style === 'swept') {
    locks = `<path d="M${cx - headR + 2} ${headY - 2} C${cx - 6} ${headY - headR - 12} ${cx + headR + 10} ${headY - headR - 2} ${cx + headR} ${headY} C${cx + 4} ${headY - headR + 2} ${cx - headR + 8} ${headY - 10} ${cx - headR + 2} ${headY - 2}Z" fill="${hair}"/>${locks}`;
  }
  return `<svg viewBox="0 0 80 ${height}" aria-hidden="true">
    <ellipse cx="40" cy="${height - 8}" rx="22" ry="5" fill="${INK}" opacity="0.16"/>
    ${locks}
    <rect x="${cx - bodyW / 2}" y="${bodyY}" width="${bodyW}" height="${bodyH}" rx="${bodyW / 2}" fill="${cloth}"/>
    <rect x="${cx - bodyW / 2 + 4}" y="${bodyY + 6}" width="${bodyW * 0.28}" height="5" rx="2.5" fill="#ffffff" opacity="0.28"/>
    <circle cx="${cx}" cy="${headY}" r="${headR}" fill="${SKIN}"/>
    <ellipse cx="${cx - 5}" cy="${headY - 5}" rx="4" ry="2.4" fill="#ffffff" opacity="0.4"/>
    <ellipse cx="${cx - 5.5}" cy="${headY + 0.5}" rx="1.7" ry="2" fill="${INK}"/>
    <ellipse cx="${cx + 5.5}" cy="${headY + 0.5}" rx="1.7" ry="2" fill="${INK}"/>
    <path d="M${cx - 5} ${headY + 7} Q${cx} ${headY + 11} ${cx + 5} ${headY + 7}" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
    <ellipse cx="${cx - 10}" cy="${headY + 5}" rx="3" ry="1.8" fill="${CLAY}" opacity="0.35"/>
    <ellipse cx="${cx + 10}" cy="${headY + 5}" rx="3" ry="1.8" fill="${CLAY}" opacity="0.35"/>
  </svg>`;
}

export function crust(stage) {
  if (stage >= 4) return CLAY;
  if (stage >= 3) return OCHRE;
  if (stage >= 2) return OAK;
  return BIRCH;
}

function loafBody(fill, id) {
  return `
    <ellipse cx="32" cy="46" rx="18" ry="4.2" fill="${INK}" opacity="0.14"/>
    <path d="M12 36 Q12 20 32 18 Q52 20 52 36 Q52 46 32 48 Q12 46 12 36Z" fill="${fill}"/>
    <path d="M12 36 Q12 20 32 18 Q52 20 52 36 Q52 46 32 48 Q12 46 12 36Z" fill="url(#${id}g)" opacity="0.55"/>
    <path d="M20 34 Q32 24 44 34" fill="none" stroke="${INK}" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M18 30 Q24 26 30 29" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="24" cy="28" rx="6" ry="3" fill="#ffffff" opacity="0.28"/>`;
}

function muffinBody(fill, id) {
  return `
    <ellipse cx="32" cy="54" rx="14" ry="3.5" fill="${INK}" opacity="0.14"/>
    <path d="M18 36 H46 L42 54 H22 Z" fill="${OAK}"/>
    <path d="M18 36 H46 L42 54 H22 Z" fill="url(#${id}g)" opacity="0.7"/>
    <path d="M20 40 H44 M21 45 H43 M22 50 H42" stroke="${INK}" stroke-opacity="0.25" stroke-width="1"/>
    <ellipse cx="32" cy="32" rx="16" ry="13" fill="${fill}"/>
    <ellipse cx="32" cy="32" rx="16" ry="13" fill="url(#${id}g)" opacity="0.35"/>
    <path d="M24 30 Q32 36 40 29" fill="none" stroke="${INK}" stroke-opacity="0.35" stroke-width="1.4" stroke-linecap="round"/>
    <ellipse cx="26" cy="27" rx="5" ry="2.6" fill="#ffffff" opacity="0.4"/>`;
}

function rollBody(fill, id) {
  return `
    <ellipse cx="32" cy="50" rx="14" ry="3.6" fill="${INK}" opacity="0.14"/>
    <circle cx="32" cy="33" r="16" fill="${fill}"/>
    <circle cx="32" cy="33" r="16" fill="url(#${id}g)" opacity="0.4"/>
    <path d="M32 33 m-10 0 a10 10 0 1 1 14 6" fill="none" stroke="${INK}" stroke-opacity="0.4" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M32 33 m-5 0 a5 5 0 1 1 7 3" fill="none" stroke="${CLAY}" stroke-opacity="0.7" stroke-width="1.5" stroke-linecap="round"/>
    <ellipse cx="26" cy="27" rx="5" ry="2.8" fill="#ffffff" opacity="0.4"/>`;
}

export function goodSvg(kind, fill = BIRCH) {
  const id = nextId();
  const body = kind === 'muffin' ? muffinBody(fill, id) : kind === 'roll' ? rollBody(fill, id) : loafBody(fill, id);
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${woodOpen(id)}${body}</svg>`;
}

export function ingredientSvg(kind) {
  if (kind === 'milk') {
    return svg(`
      <path d="M24 16 H40 L45 28 V52 H19 V28 Z" fill="${PAPER}"/>
      <path d="M21 34 H43 V50 H21 Z" fill="${SKY}" opacity="0.85"/>
      <path d="M26 20 H34 L36 28 H28 Z" fill="#ffffff" opacity="0.55"/>
      <rect x="27" y="8" width="10" height="9" rx="2" fill="${BIRCH}"/>
      <rect x="29" y="6" width="6" height="4" rx="1.5" fill="${OAK}"/>
      <path d="M24 16 H40 L45 28 H19 Z" fill="url(#${'milk'}g)" opacity="0"/>
    `.replace('url(#milkg)', 'none'), '0 0 64 64');
  }
  if (kind === 'cinnamon') {
    return svg(`
      <rect x="14" y="30" width="36" height="12" rx="6" fill="${CLAY}"/>
      <rect x="14" y="30" width="36" height="12" rx="6" fill="url(#x)" opacity="0"/>
      <path d="M18 30 V42 M28 30 V42 M38 30 V42 M46 30 V42" stroke="${INK}" stroke-opacity="0.35" stroke-width="1.4"/>
      <ellipse cx="22" cy="34" rx="6" ry="2" fill="#ffffff" opacity="0.28"/>
      <path d="M30 18 C34 22 34 40 30 44" fill="none" stroke="${CLAY}" stroke-width="3" stroke-linecap="round"/>
      <path d="M36 16 C40 22 39 40 35 46" fill="none" stroke="${OAK}" stroke-width="2.4" stroke-linecap="round"/>
    `);
  }
  return svg(`
    <ellipse cx="32" cy="54" rx="16" ry="3.5" fill="${INK}" opacity="0.12"/>
    <path d="M20 28 H44 L48 50 H16 Z" fill="${PAPER}"/>
    <path d="M20 28 H44 L48 50 H16 Z" fill="url(#f)" opacity="0"/>
    <path d="M24 28 C24 16 40 16 40 28" fill="${BIRCH}"/>
    <path d="M28 22 H36" stroke="${INK}" stroke-opacity="0.35" stroke-width="1.4" stroke-linecap="round"/>
    <circle cx="26" cy="40" r="1.7" fill="${INK}" opacity="0.35"/>
    <circle cx="34" cy="43" r="1.5" fill="${INK}" opacity="0.3"/>
    <circle cx="30" cy="37" r="1.2" fill="${INK}" opacity="0.25"/>
    <ellipse cx="28" cy="32" rx="6" ry="2.2" fill="#ffffff" opacity="0.45"/>
  `);
}

export function coinSvg() {
  return svg(`
    <ellipse cx="32" cy="40" rx="14" ry="3.4" fill="${INK}" opacity="0.15"/>
    <circle cx="32" cy="30" r="14" fill="${OCHRE}"/>
    <circle cx="32" cy="30" r="14" fill="url(#c)" opacity="0"/>
    <circle cx="32" cy="30" r="9" fill="none" stroke="${INK}" stroke-opacity="0.35" stroke-width="1.6"/>
    <ellipse cx="27" cy="25" rx="5" ry="2.6" fill="#ffffff" opacity="0.4"/>
    <circle cx="32" cy="30" r="2.2" fill="${PAPER}"/>
  `, '0 0 64 64', { shadow: false });
}

export function doughSvg() {
  return svg(`
    <ellipse cx="32" cy="44" rx="18" ry="4" fill="${INK}" opacity="0.12"/>
    <ellipse cx="30" cy="34" rx="16" ry="12" fill="#E4C89A"/>
    <ellipse cx="38" cy="36" rx="10" ry="8" fill="#EED7B0"/>
    <ellipse cx="24" cy="30" rx="6" ry="3" fill="#ffffff" opacity="0.4"/>
    <circle cx="34" cy="32" r="1.3" fill="${INK}" opacity="0.2"/>
  `, '0 0 64 64', { shadow: false });
}

export function neighborSvg() {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <ellipse cx="16" cy="29" rx="8" ry="2" fill="${INK}" opacity="0.15"/>
    <rect x="10" y="16" width="12" height="12" rx="6" fill="${SAGE}"/>
    <circle cx="16" cy="12" r="6" fill="${SKIN}"/>
    <path d="M10 12 C10 6 22 6 22 12" fill="${OAK}"/>
    <circle cx="14" cy="12" r="0.8" fill="${INK}"/>
    <circle cx="18" cy="12" r="0.8" fill="${INK}"/>
  </svg>`;
}

const BOWL_BOX = '0 0 220 180';

/** The wooden cup and the well the dough sits in. The lip is a second layer. */
export function bowlBack() {
  const id = nextId();
  return `<svg class="bk-bowl-back" viewBox="${BOWL_BOX}" aria-hidden="true">${woodOpen(id)}
    <ellipse cx="110" cy="166" rx="84" ry="10" fill="${INK}" opacity="0.16"/>
    <path d="M26 92 C26 150 58 172 110 172 C162 172 194 150 194 92 Z" fill="${OAK}" filter="url(#${id}s)"/>
    <path d="M26 92 C26 150 58 172 110 172 C162 172 194 150 194 92 Z" fill="url(#${id}g)" opacity="0.8"/>
    <ellipse cx="110" cy="96" rx="86" ry="30" fill="${BIRCH}"/>
    <ellipse cx="110" cy="102" rx="70" ry="24" fill="#F4E7D2"/>
    <ellipse cx="110" cy="112" rx="52" ry="16" fill="#E4CDB0"/>
    <path d="M48 108 H72 L68 148 H52 Z" fill="#ffffff" opacity="0.16"/>
    <ellipse cx="78" cy="108" rx="10" ry="4" fill="#ffffff" opacity="0.2"/>
  </svg>`;
}

/** The near rim, drawn over the dough so a loaf tucks into the bowl. */
export function bowlLip() {
  const id = nextId();
  return `<svg class="bk-bowl-lip" viewBox="${BOWL_BOX}" aria-hidden="true">${woodOpen(id)}
    <path d="M22 96 C22 132 60 156 110 156 C160 156 198 132 198 96 C198 118 162 132 110 132 C58 132 22 118 22 96 Z" fill="${OAK}" filter="url(#${id}s)"/>
    <path d="M22 96 C22 132 60 156 110 156 C160 156 198 132 198 96 C198 118 162 132 110 132 C58 132 22 118 22 96 Z" fill="url(#${id}g)" opacity="0.72"/>
    <path d="M40 108 C72 124 148 124 180 108" fill="none" stroke="#ffffff" stroke-opacity="0.38" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M34 92 C70 78 150 78 186 92" fill="none" stroke="${INK}" stroke-opacity="0.2" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}

export function bowlSvg() {
  const id = nextId();
  return `<svg viewBox="${BOWL_BOX}" aria-hidden="true">${woodOpen(id)}
    <ellipse cx="110" cy="166" rx="84" ry="10" fill="${INK}" opacity="0.16"/>
    <path d="M26 92 C26 150 58 172 110 172 C162 172 194 150 194 92 Z" fill="${OAK}" filter="url(#${id}s)"/>
    <path d="M26 92 C26 150 58 172 110 172 C162 172 194 150 194 92 Z" fill="url(#${id}g)" opacity="0.8"/>
    <ellipse cx="110" cy="96" rx="86" ry="30" fill="${BIRCH}"/>
    <ellipse cx="110" cy="104" rx="68" ry="22" fill="#F4E7D2"/>
    <path d="M22 96 C22 132 60 156 110 156 C160 156 198 132 198 96 C198 118 162 132 110 132 C58 132 22 118 22 96 Z" fill="${OAK}"/>
    <path d="M40 108 C72 124 148 124 180 108" fill="none" stroke="#ffffff" stroke-opacity="0.4" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

export function bagSvg(goods = []) {
  const pips = goods.slice(0, 3).map((good, index) => {
    const x = 22 + index * 12;
    const fill = good === 'roll' ? OCHRE : BIRCH;
    return `<circle cx="${x}" cy="36" r="5" fill="${fill}" stroke="${INK}" stroke-opacity="0.3" stroke-width="1"/>`;
  }).join('');
  return svg(`
    <path d="M18 28 H46 L52 56 H12 Z" fill="${OAK}"/>
    <path d="M18 28 H46 L52 56 H12 Z" fill="url(#b)" opacity="0"/>
    <path d="M24 28 C24 16 40 16 40 28" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M22 34 H42" stroke="${INK}" stroke-opacity="0.25" stroke-width="1.4"/>
    ${pips}
    <ellipse cx="28" cy="30" rx="6" ry="2" fill="#ffffff" opacity="0.3"/>
  `);
}

export function ovenSvg(good, stage) {
  const inside = good
    ? `<g transform="translate(16 16) scale(0.5)">${goodSvg(good, crust(stage)).replace(/<svg[^>]*>|<\/svg>/g, '')}</g>`
    : `<rect x="18" y="20" width="28" height="18" rx="3" fill="${INK}"/>`;
  return svg(`
    <rect x="8" y="14" width="48" height="40" rx="8" fill="${CLAY}"/>
    <rect x="14" y="20" width="36" height="24" rx="4" fill="${INK}"/>
    ${inside}
    <rect x="22" y="46" width="20" height="6" rx="2" fill="${BIRCH}"/>
    <circle cx="44" cy="48" r="2" fill="${OCHRE}"/>
  `);
}

export const HOME = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M10 30 L32 12 L54 30" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M18 28 V52 H46 V28" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>
</svg>`;

export const SPEAKER = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M14 24 H26 L40 14 V50 L26 40 H14 Z" fill="${BIRCH}" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
  <path d="M46 24 Q54 32 46 40" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
</svg>`;

export const PRICE = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <rect x="10" y="12" width="44" height="40" rx="6" fill="${SAGE}" stroke="${INK}" stroke-width="3"/>
  <rect x="16" y="18" width="32" height="28" rx="3" fill="${PAPER}"/>
  <path d="M20 28 H44 M20 36 H36" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
</svg>`;

export const HIRE = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="24" cy="24" r="8" fill="${SKIN}" stroke="${INK}" stroke-width="2.4"/>
  <circle cx="42" cy="26" r="7" fill="${SKIN}" stroke="${INK}" stroke-width="2.4"/>
  <path d="M14 22 C14 14 34 14 34 22" fill="${OCHRE}"/>
  <path d="M12 50 Q24 34 36 50" fill="${OAK}" stroke="${INK}" stroke-width="2.4"/>
  <path d="M32 50 Q42 36 54 50" fill="${SKY}" stroke="${INK}" stroke-width="2.4"/>
</svg>`;

export const GROW = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M10 42 H54 V52 H10 Z" fill="${OAK}" stroke="${INK}" stroke-width="3"/>
  <path d="M16 42 V26 H34 V42" fill="${SKY}" stroke="${INK}" stroke-width="3"/>
  <path d="M36 42 V20 H50 V42" fill="${BIRCH}" stroke="${INK}" stroke-width="3"/>
  <path d="M25 32 H25.1" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
</svg>`;

export const CLOSE = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <rect x="16" y="10" width="32" height="44" rx="4" fill="${BIRCH}" stroke="${INK}" stroke-width="3"/>
  <path d="M16 22 H48" stroke="${INK}" stroke-width="3"/>
  <path d="M22 32 H40 M22 40 H34" stroke="${INK}" stroke-opacity="0.45" stroke-width="2" stroke-linecap="round"/>
  <circle cx="42" cy="40" r="2.2" fill="${INK}"/>
</svg>`;

export const OPEN = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M12 52 V18 H32 L52 30 V52 Z" fill="${BIRCH}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M32 18 V30 H52" fill="none" stroke="${INK}" stroke-width="3"/>
  <circle cx="24" cy="40" r="2.3" fill="${INK}"/>
  <rect x="34" y="36" width="10" height="8" rx="1" fill="${SKY}"/>
</svg>`;

export function upgradeSvg(kind) {
  if (kind === 'window') {
    return svg(`
      <rect x="10" y="12" width="44" height="38" rx="4" fill="${SKY}"/>
      <path d="M32 12 V50 M10 30 H54" stroke="${INK}" stroke-width="2.4"/>
      <path d="M16 18 H28 V28 H16 Z" fill="${OCHRE}" opacity="0.9"/>
      <path d="M18 22 Q22 19 26 23" fill="none" stroke="${INK}" stroke-width="1.4"/>
    `);
  }
  if (kind === 'bench') {
    return svg(`
      <rect x="8" y="28" width="48" height="10" rx="3" fill="${OAK}"/>
      <rect x="14" y="36" width="8" height="14" rx="2" fill="${SAGE}"/>
      <rect x="42" y="36" width="8" height="14" rx="2" fill="${SAGE}"/>
      <path d="M14 32 H46" stroke="#ffffff" stroke-opacity="0.35" stroke-width="2"/>
    `);
  }
  if (kind === 'rolls') return goodSvg('roll', OCHRE);
  return svg(`
    <rect x="8" y="16" width="30" height="36" rx="5" fill="${CLAY}"/>
    <rect x="34" y="22" width="22" height="30" rx="5" fill="${CLAY}"/>
    <rect x="14" y="22" width="18" height="14" rx="2" fill="${INK}"/>
    <rect x="39" y="28" width="12" height="10" rx="2" fill="${INK}"/>
    <circle cx="18" cy="44" r="1.6" fill="${OCHRE}"/>
  `);
}

export function stepSvg(step) {
  if (step === 'mix') return bowlSvg();
  if (step === 'shape') return doughSvg();
  if (step === 'oven') return ovenSvg('loaf', 3);
  return bagSvg(['loaf']);
}

export function pinSvg() {
  return `<svg viewBox="0 0 92 28" aria-hidden="true">
    <ellipse cx="46" cy="24" rx="30" ry="3" fill="${INK}" opacity="0.12"/>
    <rect x="16" y="8" width="52" height="12" rx="6" fill="${OAK}"/>
    <rect x="16" y="8" width="52" height="12" rx="6" fill="none" stroke="${INK}" stroke-opacity="0.25"/>
    <circle cx="16" cy="14" r="7" fill="${BIRCH}" stroke="${INK}" stroke-opacity="0.3"/>
    <circle cx="70" cy="14" r="7" fill="${BIRCH}" stroke="${INK}" stroke-opacity="0.3"/>
    <path d="M24 11 H58" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.5" stroke-linecap="round"/>
  </svg>`;
}

export function plantSvg() {
  return `<svg viewBox="0 0 48 56" aria-hidden="true">
    <ellipse cx="24" cy="50" rx="12" ry="3" fill="${INK}" opacity="0.12"/>
    <path d="M16 32 H32 L30 50 H18 Z" fill="${CLAY}"/>
    <path d="M24 32 C24 20 14 18 12 10 C20 14 22 22 24 32Z" fill="${SAGE}"/>
    <path d="M24 32 C24 18 34 16 38 8 C30 14 28 22 24 32Z" fill="#8EA384"/>
    <ellipse cx="20" cy="36" rx="4" ry="2" fill="#ffffff" opacity="0.25"/>
  </svg>`;
}

export function gateArt() {
  const id = nextId();
  return `<svg viewBox="0 0 640 460" aria-hidden="true">${woodOpen(id)}
    <rect width="640" height="460" fill="${SAGE}"/>
    <rect width="640" height="250" fill="${SKY}"/>
    <ellipse cx="120" cy="64" rx="54" ry="16" fill="#ffffff" opacity="0.55"/>
    <ellipse cx="500" cy="48" rx="72" ry="18" fill="#ffffff" opacity="0.5"/>
    <ellipse cx="300" cy="96" rx="40" ry="12" fill="#ffffff" opacity="0.32"/>
    <path d="M0 236 Q80 214 160 232 T320 228 T480 240 T640 220 V280 H0 Z" fill="#A9B99C"/>
    <ellipse cx="210" cy="430" rx="150" ry="26" fill="#8EA384"/>
    <ellipse cx="460" cy="438" rx="170" ry="22" fill="#8EA384"/>
    <g filter="url(#${id}s)">
      <path d="M118 168 H522 V198 H118 Z" fill="${CLAY}"/>
      <path d="M96 196 H544 L520 220 H120 Z" fill="${OAK}"/>
      <path d="M96 196 H544 L520 220 H120 Z" fill="url(#${id}g)"/>
      <path d="M138 220 H502 V368 H138 Z" fill="${BIRCH}"/>
      <path d="M138 220 H502 V368 H138 Z" fill="url(#${id}g)" opacity="0.9"/>
      <path d="M168 248 H292 V332 H168 Z" fill="${SKY}"/>
      <path d="M230 248 V332 M168 290 H292" stroke="${PAPER}" stroke-width="6"/>
      <ellipse cx="214" cy="286" rx="22" ry="10" fill="${OCHRE}"/>
      <ellipse cx="248" cy="300" rx="16" ry="12" fill="${BIRCH}"/>
      <rect x="360" y="252" width="86" height="116" rx="6" fill="${OAK}"/>
      <rect x="360" y="252" width="86" height="116" rx="6" fill="url(#${id}g)" opacity="0.45"/>
      <circle cx="428" cy="312" r="5" fill="${OCHRE}"/>
      <rect x="154" y="368" width="332" height="18" rx="4" fill="${OAK}"/>
      <rect x="168" y="246" width="28" height="18" rx="4" fill="${CLAY}"/>
      <circle cx="176" cy="240" r="7" fill="${SAGE}"/>
      <circle cx="190" cy="246" r="6" fill="#8EA384"/>
    </g>
    <path d="M286 386 H354 L378 460 H262 Z" fill="${BIRCH}" opacity="0.85"/>
    <ellipse cx="96" cy="400" rx="16" ry="8" fill="${SAGE}"/>
    <circle cx="90" cy="386" r="8" fill="${CLAY}" opacity="0.85"/>
    <circle cx="106" cy="390" r="6" fill="${OCHRE}"/>
    <rect x="92" y="394" width="4" height="16" rx="2" fill="${OAK}"/>
  </svg>`;
}

export function checkSvg() {
  return `<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M8 18 L16 26 L32 10" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

export function pipDot(on) {
  return `<i class="bk-pip${on ? ' is-in' : ''}"></i>`;
}
