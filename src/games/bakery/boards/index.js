import * as jugs from './jugs.js';
import * as steps from './steps.js';
import * as shelves from './shelves.js';
import * as rods from './rods.js';
import * as share from './share.js';
import * as tray from './tray.js';
import * as cutters from './cutters.js';
import * as coins from './coins.js';

export const BOARDS = { jugs, steps, shelves, rods, share, tray, cutters, coins };
/** Types whose board paints its own panel over the whole board rectangle. */
export const FULL = new Set(['shelves', 'rods', 'share', 'cutters', 'tray']);
/** Which puzzles have tool buttons in the dock. */
export const hasDock = (p) => p.type === 'cutters' || (p.type === 'share' && p.data.items.includes('cake'));
