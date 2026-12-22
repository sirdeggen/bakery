// The palette of Audrey's Bakery (DESIGN 6.1). Every colour in the game comes from here.
// Ramps are [light, base, deep, shadow]. Cream is for icing and nothing else.

export const PAL = {
  ink: ['#25407E', '#14244F', '#0C1633', '#070D22'],
  snow: ['#E8F3FF', '#BFD9F5', '#7FA6DE', '#3E67AE'],
  gold: ['#FFE3A8', '#FFC46B', '#FF9E3F', '#F27A2A'],
  pink: ['#FFD0E2', '#FF86B3', '#E5508A', '#9E2A5C'],
  mint: ['#BFF5E0', '#7BE0BC', '#2FB38F', '#17705D'],
  cherry: ['#FF7A92', '#D81E4B', '#8E1033', '#4A0A1C'],
  cocoa: ['#A86A45', '#6B3C25', '#3E2014', '#22100A'],
  cream: ['#FFFFFF', '#FFF3DC', '#F2D9A8', '#D9B677'],
  bread: ['#F4B866', '#D98F3B', '#A5571E', '#8A4417'],
  berry: ['#9CB8F0', '#5E8FE0', '#3A5FB0', '#223A7A'],
  flour: ['#FFFFFF', '#F3F8FF', '#C8D8EE', '#9CB8E0'],
  skin: ['#FFE6CF', '#F2D0B1', '#C9946F', '#9A6A4A'],
};
export const CRUMB = '#F4D9A3';
export const SPONGE = { vanilla: '#E9C57F', cocoa: '#6B3C25', strawberry: '#FF9EBC' };
export const ICING = ['#FF86B3', '#7BE0BC', '#D81E4B', '#6B3C25', '#FFF3DC', '#5E8FE0'];
export const ICING_NAMES = ['pink', 'mint', 'cherry', 'cocoa', 'cream', 'blueberry'];

/** Sky and light kits per scene (DESIGN 6.1). */
export const KITS = {
  title: { sky: ['#0C1633', '#1E3470', '#4A74B8'], key: '#FFC46B', shadow: '#0A1230', snow: '#7FA6DE', flakes: 110 },
  window: { sky: ['#0C1633', '#1E3470', '#4A74B8'], key: '#FFC46B', shadow: '#0A1230', snow: '#7FA6DE', flakes: 110 },
  studio: { sky: ['#0C1633', '#1E3470', '#4A74B8'], key: '#FFC46B', shadow: '#0A1230', snow: '#7FA6DE', flakes: 90 },
  c1: { sky: ['#2B3F86', '#6C7DC4', '#F2A27C'], key: '#FFB35C', shadow: '#2A2F6B', snow: '#8FB0E6', flakes: 60 },
  c2: { sky: ['#0C1633', '#14244F', '#25407E'], key: '#FF7A2A', shadow: '#070D22', snow: '#5E86C8', flakes: 160 },
  c3: { sky: ['#3E67AE', '#9DB6E8', '#FFB3A8'], key: '#FFC9A0', shadow: '#3B5CA8', snow: '#BFD9F5', flakes: 0 },
  c4: { sky: ['#6E8FD8', '#C9A6E6', '#FFC2A0'], key: '#FFB070', shadow: '#5B49A3', snow: '#C9D4F5', flakes: 30 },
  c5: { sky: ['#070D22', '#14244F', '#1F2F6B'], key: '#FFC46B', shadow: '#0C1633', snow: '#7FA6DE', flakes: 70 },
};

export const hex = (c) => {
  const h = c.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const rgba = (c, a = 1) => {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
};
export const mix = (a, b, t) => {
  const A = hex(a);
  const B = hex(b);
  const m = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `#${m.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
export const lighten = (c, t) => mix(c, '#FFFFFF', t);
export const darken = (c, t) => mix(c, '#000000', t);
/** A [light, base, deep] ramp from one base colour. */
export const rampOf = (base) => [lighten(base, 0.3), base, darken(base, 0.35), darken(base, 0.6)];
