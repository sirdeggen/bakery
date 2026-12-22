// The hint ladder (DESIGN 3.3): look here, a partial step, show me. Lines are built from the next move.
import { SHAPE_NAMES } from './rules/cutters.js';

const WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const SIZE_WORD = (d, i) => { const order = d.caps.map((c, k) => [c, k]).sort((a, b) => b[0] - a[0]).map((x) => x[1]); const r = order.indexOf(i); return ['big', 'middle', 'small'][r] || 'little'; };

/** The spoken and shown line for rungs 2 and 3. `names` maps a cast id to a name. */
export function hintLine(type, a, d, s, names = {}) {
  switch (type) {
    case 'jugs': {
      const closed = d.barrel === false;
      if (a.t === 'fill') return `Fill the ${WORD[d.caps[a.i]] ?? d.caps[a.i]} scoop.`;
      if (a.t === 'bowl') return `Tip the ${WORD[d.caps[a.i]] ?? d.caps[a.i]} into the bowl.`;
      if (a.t === 'empty') return `Tip the ${WORD[d.caps[a.i]] ?? d.caps[a.i]} back in the barrel.`;
      if (a.t === 'level') return 'Swipe across the scoop to level it.';
      if (a.t === 'tip') return 'Tip the bowl out.';
      if (a.t === 'pour') return closed ? `Pour the ${SIZE_WORD(d, a.i)} sack into the ${SIZE_WORD(d, a.j)} one.` : `Pour the ${WORD[d.caps[a.i]]} into the ${WORD[d.caps[a.j]]}.`;
      return 'Try undoing one step.';
    }
    case 'steps': return a.t === 'place' ? `Next, try: ${d.cards.find((c) => c.id === a.id).label}.` : 'Try undoing one step.';
    case 'shelves': {
      if (a.t !== 'put') return 'Try undoing one step.';
      const b = d.bowls.find((x) => x.id === a.bowl).label;
      const sl = d.slots.find((x) => x.id === a.slot).label.toLowerCase();
      return `Try the ${b.toLowerCase()} ${sl}.`;
    }
    case 'rods': {
      if (a.t !== 'place') return 'Try undoing one step.';
      const tr = d.trays.find((t) => t.id === a.tray);
      const lane = tr.stages[a.k].lane;
      const word = lane === 'shelf' ? 'rise' : lane === 'oven' ? 'bake' : 'glaze';
      return `Put the ${tr.label.toLowerCase()} ${word} on beat ${a.start}.`;
    }
    case 'share': {
      if (a.t === 'cut') return `Cut the ${d.items[a.item] === 'loaf' ? 'loaf' : d.items[a.item]} along the glowing line.`;
      if (a.t === 'side') return 'Now slice it sideways.';
      if (a.t === 'halve') return 'Tap the glowing roll to halve it.';
      if (a.t === 'give') return `Put the glowing piece on ${names[d.plates[a.plate]] || 'the'} plate.`.replace('on the plate', 'on the plate').replace(/ on (\w+) plate\./, (m, n) => (names[d.plates[a.plate]] ? ` on ${n}'s plate.` : ' on the plate.'));
      return 'Try undoing one step.';
    }
    case 'tray': return a.t === 'cuts' || a.t === 'cut' ? 'Cut along the glowing line.' : 'Lift the glowing groove.';
    case 'cutters': {
      if (a.t !== 'place') return 'Try undoing one step.';
      const id = d.pieces[a.i];
      const nm = SHAPE_NAMES[id];
      return `The ${nm.length === 1 ? `${nm} shape` : nm} fits in the glowing spot.`;
    }
    case 'coins': {
      if (a.t === 'back') return 'Give back a coin.';
      const v = (d.mode === 'exact' ? d.purse : d.till)[a.i];
      return d.mode === 'change' ? `Give back a ${v}-coin.` : `Try the ${v}-coin.`;
    }
    default: return 'Try undoing one step.';
  }
}
