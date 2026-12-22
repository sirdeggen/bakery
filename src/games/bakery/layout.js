/** Tap sizes for an iPad, portrait and landscape, including the home-indicator inset. */

export const MIN_TAP = 84;
export const BAR = 84;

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

/**
 * Coins, the chalkboard, and the step buttons are the small controls.
 * Five coins fit across the narrow portrait iPad with room to spare, and
 * nine coins wrap to a second row. The open-shop tap is the large one.
 */
export function controlBox(width, height, insets = {}) {
  const landscape = width > height;
  const padX = 28;
  const padY = 20;
  const gap = 8;
  const innerW = width - (insets.left || 0) - (insets.right || 0) - padX;
  const innerH = height - (insets.top || 0) - (insets.bottom || 0) - padY - BAR;
  const coin = (innerW - gap * 4) / 5;
  const price = (innerW - gap * 2) / 3;
  const step = landscape ? Math.min(innerH * 0.34, innerW * 0.28) : (innerW - gap * 2) / 3;
  const play = Math.min(innerW, innerH) * 0.46;
  return { coin, price, step, play, bar: BAR, landscape };
}
