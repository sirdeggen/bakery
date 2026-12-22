// Single source of truth for puzzles and lines. gen.mjs verifies and writes the docs.
const S = (r, b, i) => [{ lane: 'shelf', dur: r }, { lane: 'oven', dur: b }, ...(i ? [{ lane: 'bench', dur: i }] : [])];
export const PUZZLES = [
  // ---- Chapter 1 The Flour Barrel (jugs) ----
  { id: '1.1', ch: 1, type: 'jugs', title: 'Three Scoops', d: 1, idea: 'Scoop, level, tip: a level scoop is exact.', data: { caps: [1], barrel: true, target: 3, stuff: 'flour' } },
  { id: '1.2', ch: 1, type: 'jugs', title: 'Two Sizes', d: 2, idea: 'Different scoops: the big one makes fewer trips.', data: { caps: [1, 3], barrel: true, target: 7, stuff: 'flour' } },
  { id: '1.3', ch: 1, type: 'jugs', title: 'The Leftover', d: 4, idea: 'Pour scoop into scoop: what is left is a measure.', data: { caps: [2, 3], barrel: true, target: 1, stuff: 'sugar' } },
  { id: '1.4', ch: 1, type: 'jugs', title: 'Exactly Four', d: 5, idea: 'Combine adding and the leftover trick.', data: { caps: [3, 5], barrel: true, target: 4, stuff: 'flour' } },
  // ---- Chapter 2 Slow and Warm ----
  { id: '2.1', ch: 2, type: 'steps', title: 'The Recipe in Order', d: 3, idea: 'A recipe is a chain; some steps can move.', data: { trayOrder: ['oven', 'bake', 'knead', 'yeast', 'rise', 'flour', 'shape'], cards: [
    { id: 'oven', label: 'Warm the oven', needs: [] },
    { id: 'yeast', label: 'Wake the yeast', needs: [] },
    { id: 'flour', label: 'Stir in the flour', needs: ['yeast'] },
    { id: 'knead', label: 'Knead', needs: ['flour'] },
    { id: 'rise', label: 'Let it rise', needs: ['knead'] },
    { id: 'shape', label: 'Shape the loaf', needs: ['rise'] },
    { id: 'bake', label: 'Bake', needs: ['shape', 'oven'] }] } },
  { id: '2.2', ch: 2, type: 'shelves', title: 'The Warm Corner', d: 4, idea: 'Yeast wakes in warmth, sleeps in cold, tires in heat.', data: {
    slots: [{ id: 'stovetop', label: 'Above the stove', temp: 52 }, { id: 'bystove', label: 'Beside the stove', temp: 36 }, { id: 'middle', label: 'Middle shelf', temp: 29 }, { id: 'table', label: 'The table', temp: 22 }, { id: 'window', label: 'By the window', temp: 11 }, { id: 'larder', label: 'The larder', temp: 5 }],
    bowls: [{ id: 'bread', label: 'Bread dough', min: 25, max: 38 }, { id: 'buns', label: 'Bun dough', min: 25, max: 38 }, { id: 'pastry', label: 'Butter pastry', min: 3, max: 14 }, { id: 'slow', label: 'Slow-rise dough', min: 18, max: 26 }] } },
  { id: '2.3', ch: 2, type: 'rods', title: 'Out by the Bell', d: 5, idea: 'Time is a lane: rods show how long. Rise, then bake.', data: { T: 8, lanes: { shelf: 2, oven: 1 }, trays: [{ id: 'loaf', label: 'Loaf', stages: S(3, 3) }, { id: 'rolls', label: 'Rolls', stages: S(2, 2) }, { id: 'buns', label: 'Buns', stages: S(1, 2) }] } },
  { id: '2.4', ch: 2, type: 'rods', title: 'Just in Time', d: 6, idea: 'A tight bell: the oven must never sit idle.', data: { T: 7, lanes: { shelf: 2, oven: 1 }, trays: [{ id: 'loaf', label: 'Loaf', stages: S(3, 3) }, { id: 'rolls', label: 'Rolls', stages: S(2, 2) }, { id: 'buns', label: 'Buns', stages: S(1, 1) }] } },
  // ---- Chapter 3 Fair Shares ----
  { id: '3.1', ch: 3, type: 'share', title: 'Half Each', d: 2, idea: 'Two equal halves: cut through the middle.', data: { items: ['loaf'], plates: ['hugh', 'olivia'], strokes: null } },
  { id: '3.2', ch: 3, type: 'tray', title: 'Shortbread for Four', d: 3, idea: 'Equal does not mean alike: any four shapes of four squares.', data: { W: 4, H: 4, kids: ['mia', 'olivia', 'bella', 'hugh'], cherries: null } },
  { id: '3.3', ch: 3, type: 'share', title: 'Six Rolls, Four Friends', d: 5, idea: 'Share what does not divide: a whole and a half each.', data: { items: ['roll', 'roll', 'roll', 'roll', 'roll', 'roll'], plates: ['mia', 'bella', 'hugh', 'luke'], strokes: null } },
  { id: '3.4', ch: 3, type: 'share', title: 'Three Pies, Four Friends', d: 6, idea: 'A half and a quarter make three quarters.', data: { items: ['pie', 'pie', 'pie'], plates: ['olivia', 'mia', 'bella', 'luke'], strokes: null } },
  { id: '3.5', ch: 3, type: 'share', title: 'Eight Slices, Three Cuts', d: 8, idea: 'A cake is tall as well as wide: cut sideways.', data: { items: ['cake'], plates: ['mommy', 'daddy', 'mia', 'olivia', 'bella', 'hugh', 'luke', 'audrey'], strokes: 3 } },
  // ---- Chapter 4 The Lane Stall ----
  { id: '4.1', ch: 4, type: 'coins', title: 'Counting Out', d: 3, idea: 'Make an exact price from coins of different worth.', data: { mode: 'exact', price: 6, purse: [5, 2, 2, 1, 1, 1] } },
  { id: '4.2', ch: 4, type: 'cutters', title: 'Star Cutters', d: 4, idea: 'Shapes fit together with no gaps (turn them).', data: { W: 4, H: 3, pieces: ['L3', 'L3', 'I3', 'I3'] } },
  { id: '4.3', ch: 4, type: 'coins', title: 'Counting Up', d: 5, idea: 'Change: count up from the price to what they gave.', data: { mode: 'change', price: 7, paid: 10, till: [5, 2, 2, 1, 1, 1] } },
  { id: '4.4', ch: 4, type: 'tray', title: 'A Cherry Each', d: 6, idea: 'Equal pieces AND one cherry each: shapes must bend around them.', data: { W: 4, H: 4, kids: ['mia', 'olivia', 'hugh', 'luke'], cherries: [[0, 1], [2, 0], [0, 2], [1, 2]] } },
  { id: '4.5', ch: 4, type: 'cutters', title: 'No Scraps', d: 7, idea: 'Odd shapes: place the awkward ones first.', data: { W: 5, H: 4, pieces: ['P5', 'F5', 'U5', 'Y5'] } },
  // ---- Chapter 5 Supper in the Snow ----
  { id: '5.1', ch: 5, type: 'jugs', title: 'Half and Half', d: 7, idea: 'No barrel: pour only. Nothing is added or lost.', data: { caps: [8, 5, 3], barrel: false, start: [8, 0, 0], goal: [4, 4, 0], stuff: 'flour' } },
  { id: '5.2', ch: 5, type: 'rods', title: 'The Long Evening', d: 9, idea: 'Three lanes, one pair of hands: find the bottleneck.', data: { T: 10, lanes: { shelf: 2, oven: 1, bench: 1 }, trays: [{ id: 'big', label: 'Big loaf', stages: S(3, 3, 2) }, { id: 'sweet', label: 'Sweet buns', stages: S(1, 2, 2) }, { id: 'braid', label: 'Braid', stages: S(4, 1, 2) }, { id: 'tarts', label: 'Little tarts', stages: S(1, 1, 2) }] } },
  { id: '5.3', ch: 5, type: 'tray', title: 'The Supper Tart', d: 10, idea: 'Six equal pieces around six cherries: long thin shapes are forced.', data: { W: 6, H: 6, kids: ['mommy', 'daddy', 'mia', 'olivia', 'bella', 'hugh'], cherries: [[3, 0], [2, 2], [0, 0], [0, 2], [0, 1], [2, 3]] } },
];
