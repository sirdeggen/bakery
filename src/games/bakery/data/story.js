// Final wording. who: 'narrator' or a cast id. Every spoken line is at most 12 words.
export const CHAPTERS = {
  1: { name: 'The Flour Barrel', place: 'Back kitchen, dusk, light snow', product: 'Plain Snow Loaf' },
  2: { name: 'Slow and Warm', place: 'Oven room, deep night, heavy snow', product: 'Slow-Rise Rolls' },
  3: { name: 'Fair Shares', place: 'Shop front, dawn, snow stopped', product: 'Dawn Buns and Fair-Share Cake' },
  4: { name: 'The Lane Stall', place: 'Stall in the lane, late afternoon', product: 'Shaped Cookies' },
  5: { name: 'Supper in the Snow', place: 'The lane at night, lanterns', product: 'The Supper Tart' },
};
export const SYS = {
  newGameAsk: ['narrator', 'Start the story over? Your recipe book is cleared; your cakes stay.'],
  pause: ['narrator', 'Biscuit has curled up. Perhaps this is a good moment to rest.'],
  newPage: ['narrator', 'A new page was added to the recipe book.'],
  kept: ['narrator', 'Kept for the window shelf.'],
  hint3: ['narrator', 'Watch.'],
  look: ['narrator', 'Look at the glowing spot.'],
  freeIntro: ['narrator', 'Choose a cake, then glaze, pipe and sprinkle.'],
  windowIntro: ['narrator', 'The window shows everything you have made.'],
  bookIntro: ['narrator', 'The recipe book keeps every way you solved it.'],
  freeFull: ['narrator', 'The case is full. Pick one to replace.'],
  anotherWay: ['narrator', 'Could it be done another way?'],
};
export const OPENING = [
  ['narrator', 'Snow fell for three days on Lantern Lane.'],
  ['narrator', 'The road was gone, so no bread could come in.'],
  ['narrator', "But Audrey's little bakery still had flour and a warm oven."],
  ['narrator', 'Biscuit the cat warmed the flour sack. Audrey tied her apron.'],
];
// Each chapter: intro beats (before puzzles), pre-choice beats, choice, outcomes, rest line.
export const STORY = {
  1: {
    intro: [['narrator', 'At dusk, a knock came at the bakery hatch.'], ['mommy', 'I shovelled every step on the lane. Is there warm bread?'], ['hugh', 'Me too, please. My hands are cold.'], ['narrator', 'Audrey rolled the big flour barrel closer.']],
    bake: [['narrator', 'The first loaf came out golden and steaming.'], ['narrator', 'Mommy and Hugh both waited at the hatch.']],
    prompt: 'Who needs the first warm loaf most?',
    opts: { a: { who: 'mommy', label: 'Mommy', gift: 'bunting', giftName: 'Knitted bunting' }, b: { who: 'hugh', label: 'Hugh', gift: 'drawing', giftName: "Hugh's drawing" } },
    got: { mommy: [['mommy', 'Thank you. It is so warm.'], ['narrator', 'Hugh waited, blowing on his cold hands.']], hugh: [['hugh', 'It is like holding a little sun.'], ['narrator', 'Mommy waited, pink-cheeked from the cold.']] },
    mend: { mommy: [['narrator', 'Audrey baked one more, just for Mommy.'], ['mommy', 'Now every step is shovelled and I am warm.']], hugh: [['narrator', 'Audrey baked one more, just for Hugh.'], ['hugh', 'It is like holding a little sun.']] },
    rest: 'The first window of the lane glowed.',
  },
  2: {
    intro: [['narrator', 'Night came, and the old brick oven glowed.'], ['daddy', 'I brought more wood on the sled. Is the dough ready?'], ['narrator', 'Yeast is alive, and tiny. It makes bubbles that lift dough.'], ['narrator', 'It wakes in the warm, and sleeps in the cold.']],
    bake: [['narrator', 'The rolls came out puffed and golden.'], ['narrator', 'Daddy and Olivia both stood by the oven.']],
    prompt: 'Who needs the first warm roll most?',
    opts: { a: { who: 'daddy', label: 'Daddy', gift: 'wreath', giftName: 'Pine wreath' }, b: { who: 'olivia', label: 'Olivia', gift: 'snowflakes', giftName: 'Paper snowflakes' } },
    got: { daddy: [['daddy', 'That is the best thing all day.'], ['narrator', 'Olivia waited, wrapped in a blanket.']], olivia: [['olivia', 'It smells like a hug.'], ['narrator', 'Daddy waited, leaning on his shovel.']] },
    mend: { daddy: [['narrator', 'Audrey warmed one more roll for Daddy.'], ['daddy', 'That is the best thing all day.']], olivia: [['narrator', 'Audrey warmed one more roll for Olivia.'], ['olivia', 'It smells like a hug.']] },
    rest: 'Warm rolls, and a quiet lane.',
  },
  3: {
    intro: [['narrator', 'Dawn came. The snow stopped, and the whole lane queued up.'], ['bella', 'There are so many of us. Can everyone have a fair share?'], ['narrator', 'Audrey took out her biggest knife and her smallest plates.']],
    bake: [['narrator', 'The dawn buns came out soft and warm.'], ['narrator', 'Bella waited at the back. Luke shivered at the front.']],
    prompt: 'Who needs the first warm bun most?',
    opts: { a: { who: 'bella', label: 'Bella', gift: 'sugar-stars', giftName: 'Jar of sugar stars' }, b: { who: 'luke', label: 'Luke', gift: 'sled', giftName: 'Little red sled' } },
    got: { bella: [['bella', 'Thank you. It was worth the wait.'], ['narrator', 'Luke waited, stamping his cold feet.']], luke: [['luke', 'Oh. That is better. My fingers were numb.'], ['narrator', 'Bella waited, patient as ever.']] },
    mend: { bella: [['narrator', 'Audrey tucked one more bun in a bag for Bella.'], ['bella', 'Thank you. It was worth the wait.']], luke: [['narrator', 'Audrey tucked one more bun in a bag for Luke.'], ['luke', 'Oh. That is better. My fingers were numb.']] },
    rest: 'Dawn light on the window, and everyone fed.',
  },
  4: {
    intro: [['narrator', 'By afternoon, Audrey had a stall in the middle of the lane.'], ['mia', 'We are making lanterns for a supper in the snow!'], ['narrator', 'Everyone would bring something. Audrey would bring bread and cookies.'], ['narrator', 'A jar hung from the lamp post.'], ['narrator', 'A coin in it buys bread for anyone.']],
    bake: [['narrator', 'The first loaf of the afternoon was ready.'], ['narrator', 'Mia had a basket of paper. Olivia was looking up the lane.']],
    prompt: 'Who needs the first warm loaf most?',
    opts: { a: { who: 'mia', label: 'Mia', gift: 'lantern', giftName: 'Paper lantern' }, b: { who: 'olivia', label: 'Olivia', gift: 'jar-candle', giftName: 'Candle in a jar' } },
    got: { mia: [['mia', 'I have not stopped making lanterns all day.'], ['narrator', 'Olivia waited, still looking up the lane.']], olivia: [['olivia', 'Has anyone seen Tristan? His window is dark.'], ['narrator', 'Mia waited, her fingers inky with paper.']] },
    mend: { mia: [['narrator', 'Audrey wrapped one more loaf for Mia.'], ['mia', 'Thank you. Now I can finish the lanterns.']], olivia: [['narrator', 'Audrey wrapped one more loaf for Olivia.'], ['olivia', 'Thank you. Let us keep one for Tristan.']] },
    rest: 'Lanterns bobbed down the lane.',
  },
  5: {
    intro: [['narrator', 'Night fell. The whole lane carried tables out into the snow.'], ['daddy', 'I cleared a long space for the supper table.'], ['narrator', 'Audrey had a great deal of baking left to do.']],
    ready: [['narrator', 'The supper was ready, and Audrey held the first loaf.'], ['narrator', 'One window at the top of the lane was still dark.']],
    prompt: 'Where does the first loaf go?',
    opts: { a: { label: 'To the supper table' }, b: { label: 'Up the lane, to the dark window' } },
    tableFirst: [['narrator', 'The bread was warm, and everyone ate. Biscuit watched the dark window.']],
    go: [['narrator', 'Audrey wrapped the first loaf and climbed the lane.'], ['narrator', "A drift had pushed Tristan's door shut."], ['narrator', 'Daddy and Luke came with their shovels.'], ['tristan', 'I did not want to be a bother.'], ['mommy', 'Nobody is a bother. Come and sit down.'], ['narrator', 'Then the last window lit up.']],
    goLate: [['narrator', 'The loaf was still warm. Warm bread keeps its welcome.']],
    restA: 'Supper was warm. One window stayed dark.',
    restB: 'Every window on Lantern Lane glowed.',
    end: [['narrator', 'On Lantern Lane, every window glowed that night.']],
    carryLabel: 'Carry a loaf to Tristan',
  },
};
// Per-puzzle: say (spoken instruction, also shown), h1 (look here), done (effect praise), plus optional extras.
export const P = {
  '1.1': { say: 'Three cups of flour. Scoop, level, and tip it in.', h1: 'Look at the scoop, then the barrel.', done: 'Three cups, and every one level.', tip: 'A heaped scoop is too much. Swipe across to level it.' },
  '1.2': { say: 'Seven cups. You have a small scoop and a big one.', h1: 'Which scoop makes fewer trips?', done: 'Seven cups, exactly right.', fact: 'A big scoop makes fewer trips.' },
  '1.3': { say: 'Just one cup of sugar. The scoops hold two and three.', h1: 'Pour one scoop into the other.', done: 'What was left over was exactly one.', fact: 'Leftovers can be measures too.' },
  '1.4': { say: 'Four cups exactly. The scoops hold three and five.', h1: 'The leftover trick can help. Try it twice.', done: 'Four cups, exactly. The loaf can begin.' },
  '2.1': { say: 'Put the steps in order. The dough will show you.', h1: 'Which step can happen first?', done: 'Every step was ready for the next.', fact: 'Yeast is alive. Warm water wakes it.' },
  '2.2': { say: 'Find each bowl a spot that suits its dough.', h1: 'Fire warms. Windows chill. Try a few spots.', done: 'Each dough has a place it likes.', fact: 'A cool rise is slow, and slow bread tastes richer.' },
  '2.3': { say: 'Everything out before the bell. The oven holds one tray.', h1: 'Which tray rises fastest? Start it first.', done: 'Every tray came out before the bell.' },
  '2.4': { say: 'A shorter night, the same oven. Make it fit.', h1: 'Keep the oven busy as early as it can be.', done: 'It fits exactly.' },
  '3.1': { say: 'One loaf, two friends. Cut it so both get the same.', h1: 'Drag the knife straight through the middle.', done: 'Two halves. Each friend has the same.', fact: 'Two halves make one whole.' },
  '3.2': { say: 'A square tray, four friends. Cut four equal pieces.', h1: 'Equal pieces cover the same number of squares.', done: 'Four pieces, each the same size.', fact: 'Equal parts are the same size, not always the same shape.' },
  '3.3': { say: 'Six rolls for four friends. Everyone gets the same.', h1: 'Give each friend one whole roll. What is left?', done: 'Each plate holds one and a half.', fact: 'One and a half is a whole and a half.' },
  '3.4': { say: 'Three pies, four friends. Share them equally.', h1: 'Each friend gets less than one pie.', done: 'Everyone has three quarters.', fact: 'A half and a quarter make three quarters.' },
  '3.5': { say: 'Eight friends, one cake. The knife is dull: three cuts only.', h1: 'A cake is tall as well as wide.', done: 'Eight slices from only three cuts.', fact: 'Eight equal slices are called eighths.', limit: 'The knife is dull. Three cuts only.' },
  '4.1': { say: 'A bun costs eight coins. Count eight from the purse.', h1: 'Try the biggest coin. What is left to count?', done: 'Exactly eight. The bun is paid for.' },
  '4.2': { say: 'Fill the whole dough sheet. Every cutter must fit.', h1: 'Start in a corner. Which cutter fits there?', done: 'Not a scrap left over.', fact: 'Shapes can fit together with no gaps.', tip: 'Pick up a cutter, then press Turn.' },
  '4.3': { say: 'Luke pays twelve for a three-coin bun. Give him change.', h1: 'Count up from three to twelve.', done: 'Three and nine make twelve.', fact: 'Count up from the price to what they gave.' },
  '4.4': { say: 'Four friends, four cherries. Cut equal pieces, one cherry each.', h1: 'Look at the cherries. Which are close together?', done: 'Four pieces, four cherries, all equal.', tip: 'Each piece needs exactly one cherry.' },
  '4.5': { say: 'A bigger sheet and four odd cutters. Fill it all.', h1: 'The awkward shapes go in early.', done: 'Every cutter fits, and nothing is wasted.' },
  '5.1': { say: 'Eight cups in one sack. Make four and four, pouring only.', h1: 'The small sack can help. Pour the big into the middle.', done: 'Four and four. Nothing spilled, nothing lost.', fact: 'Pouring only moves flour. It never makes any.' },
  '5.2': { say: 'Rise, bake, glaze. One oven, one pair of hands.', h1: 'Glazing takes eight beats in all. Hands must start early.', done: 'All four trays glazed before the bell.', second: 'Everything done by the bell.', fact: 'Jobs side by side finish sooner than jobs in a line.' },
  '5.3': { say: 'A tart for six friends. Equal pieces, one cherry each.', h1: 'Cherries in a column need long, thin pieces.', done: 'Six equal pieces. Every friend has a cherry.', fact: 'Six equal pieces can be long and thin.' },
};
export const TIPS = {
  jugs: { spill: 'A little spilled. Back into the barrel it goes.', over: 'The bowl has more than the recipe. Tip it out.', needBarrel: 'Pour from one scoop into another.', full: 'The scoop is full. Tip it into the bowl.', empty: 'The scoop is empty. Dip it in the barrel.' },
  steps: { yeast: 'The yeast must wake first. It needs warm water.', flour: 'There is no flour in the bowl yet.', knead: 'Knead first. Kneading makes the dough stretchy.', rise: 'The dough has not risen yet.', shape: 'The loaf has no shape yet.', oven: 'The oven is cold. Warm it first.' },
  shelves: { asleep: 'Too cold. The yeast is sleepy.', sluggish: 'Slow. A little warmer would help.', awake: 'Bubbling nicely.', fast: 'Rising too fast. A cooler spot is better.', stopped: 'Too hot. This yeast has stopped.', mend: 'A fresh pinch of yeast mends it.', firm: 'Cool and firm.', soft: 'Getting soft. A cooler spot is better.', melt: 'Too warm. The butter is melting.', slow: 'Slow and steady.' },
  rods: { rising: 'That tray is still rising. It cannot bake yet.', ovenBusy: 'The oven holds one tray at a time.', shelfFull: 'The warm shelf holds two trays.', late: 'That would finish after the bell.', hands: 'Only one pair of hands. One glaze at a time.' },
  share: { knife: 'The knife slides to the middle by itself.', left: 'A piece is left on the board.', dots: 'With the knife held, tap a dot on the rim to cut.', halve: 'Touch a roll with the knife to halve it.' },
  tray: { drag: 'Drag along the lines to cut.', sizes: 'Pieces need the same number of squares.' },
  cutters: { room: 'No room there. Try another spot.' },
  coins: { drop: 'Drop coins on the counter.', over: 'That is more than the price.', change: 'Now count up to what Luke gave.' },
};
// Window captions (spoken by the narrator when the object is tapped).
export const CAPTIONS = {
  loaf: 'The first loaf of the snow.', rolls: 'Rolls that rose slowly.', buns: 'Buns for the whole lane.', cookies: 'Cookies cut with no scraps.', tart: 'Six equal pieces, one cherry each.',
  oldLoaves: 'Loaves from the shop before.', cake: 'A cake you decorated.',
  bunting: 'Knitted bunting, from Mommy.', drawing: 'A drawing of the bakery, from Hugh.', wreath: 'A pine wreath, from Daddy.', snowflakes: 'Paper snowflakes, from Olivia.',
  'sugar-stars': 'Sugar stars, from Bella.', sled: 'A little red sled, from Luke.', lantern: 'A paper lantern, from Mia.', 'jar-candle': "A candle for Tristan's step, from Olivia.", 'big-lantern': "Tristan's lantern, shining at last.",
};

/** The seven neighbours at the supper table do not look alike: pose, prop, size and whether they sit (lowered behind the table). */
export const SUPPER_LOOK = [
  { pose: 'carry', prop: 'cup', k: 1.0, sit: 0 }, { pose: 'point', k: 1.06, sit: 0.22 }, { pose: 'carry', prop: 'lantern', k: 0.98, sit: 0 },
  { pose: 'glad', k: 0.92, sit: 0.2 }, { pose: 'wave', k: 1.0, sit: 0 }, { pose: 'thinking', k: 0.9, sit: 0.2 }, { pose: 'carry', prop: 'cup', k: 1.03, sit: 0.05 },
];
