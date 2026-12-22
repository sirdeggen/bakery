/** Short lines. The speaker can read whichever one the bakery is on. */

export const LINES = {
  gate: "Audrey's Bakery. She is the boss.",
  open: 'The shop is open.',
  order: 'A neighbor brought a picture.',
  mix: 'Stir the bowl.',
  shape: 'Shape the dough.',
  oven: 'Into the oven.',
  golden: 'It looks golden.',
  bag: 'Into the bag.',
  pay: 'Count the coins.',
  paid: 'In the box.',
  wait: 'They can wait.',
  quiet: 'A quiet moment.',
  low: 'One coin. More neighbors.',
  mid: 'Two coins.',
  high: 'Three coins. A quieter shop.',
  grew: 'The shop grew.',
  later: 'Not yet.',
  close: 'The ledger is ready.',
  window: 'The window shows the baking.',
  bench: 'A bench outside.',
  rolls: 'Cinnamon rolls.',
  oven2: 'A second oven.',
};

/** Spoken while she counts coins into her hand, then into the box. */
export const COUNT = ['', 'One.', 'Two.', 'Three.', 'Four.', 'Five.', 'Six.', 'Seven.', 'Eight.', 'Nine.', 'Ten.'];

export function countedLine(n, done = false) {
  const word = COUNT[n] || '';
  if (!word) return done ? 'In the box.' : 'Count the coins.';
  if (!done) return word;
  return `${word.replace(/\.$/, '')} in the box.`;
}

export const HIRE_SAY = {
  mia: 'I will stir.',
  daddy: 'I will shape.',
  mommy: 'I will watch the oven.',
  luke: 'I will bag.',
};
