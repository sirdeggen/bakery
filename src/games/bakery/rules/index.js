import * as jugs from './jugs.js';
import * as steps from './steps.js';
import * as shelves from './shelves.js';
import * as rods from './rods.js';
import * as share from './share.js';
import * as tray from './tray.js';
import * as cutters from './cutters.js';
import * as coins from './coins.js';
import { PUZZLES } from '../data/puzzles.js';

export const RULES = { jugs, steps, shelves, rods, share, tray, cutters, coins };
export const PUZZLE_LIST = PUZZLES;
export const BY_ID = Object.fromEntries(PUZZLES.map((p) => [p.id, p]));
export const rulesFor = (id) => RULES[BY_ID[id].type];

/** Build the initial state of a puzzle. */
export function initState(id) {
  const p = BY_ID[id];
  return RULES[p.type].init(p.data, id);
}
export function applyAction(id, s, a) {
  const p = BY_ID[id];
  return RULES[p.type].apply(p.data, s, a, id);
}
export const isSolved = (id, s) => RULES[BY_ID[id].type].solved(BY_ID[id].data, s);
export const planFor = (id, s) => RULES[BY_ID[id].type].plan(BY_ID[id].data, s, id);
export const encodeSolution = (id, s) => RULES[BY_ID[id].type].encode(BY_ID[id].data, s);
export const replaySolution = (id, sol) => { try { return RULES[BY_ID[id].type].replay(BY_ID[id].data, sol, id); } catch { return null; } };
export const sanitizeState = (id, raw) => { try { return RULES[BY_ID[id].type].sanitize(BY_ID[id].data, raw, id); } catch { return null; } };
