import * as jugs from './jugs.js';

export const BOARDS = { jugs };
/** Types whose board paints its own panel over the whole board rectangle. */
export const FULL = new Set(['shelves', 'rods', 'share']);
/** Which puzzles have tool buttons in the dock. */
export const hasDock = (p) => p.type === 'cutters' || (p.type === 'share' && p.data.items.includes('cake'));
