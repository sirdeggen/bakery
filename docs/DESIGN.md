# Audrey's Bakery: design document

Repo id `bakery` (hub tile "Bakery"). In-game title: **Audrey's Bakery**. This document is complete enough for one engineer to rebuild the game with no further questions. It is binding together with `sparkle-studio/docs/BIBLE.md` and the "bakery" brief. Where this document says "choose", the choice is made; do not reopen it.

Executable references live in `docs/reference/` (plain Node, no dependencies): `puzzles-data.mjs` (all puzzle data), `solvers.mjs` (BFS and search solvers for every puzzle type), `story.mjs` (every spoken line in final wording), `puzzles.json` (data plus one stored solution plus statistics) and `verify.mjs` (`node docs/reference/verify.mjs` proves all 21 puzzles solvable, replays stored solutions, and checks every line is at most 12 words). The build moves these into `src/games/bakery/data/` and `test/`; the tables in this file are generated from them, so if the two ever disagree the `.mjs` files win.

## 0. The game in one paragraph

Snow has closed Lantern Lane for three days. Audrey's small bakery has flour and the only oven still warm. Over five chapters (dusk, night, dawn, afternoon, night again) she measures, waits, shares, counts and plans so that the whole lane is fed, and in each chapter the first warm loaf goes to someone she chooses. The puzzles are real small problems with real mathematics in them (measuring with unmarked scoops, recipe order and oven timing, equal sharing and fractions, shapes that fit, change from coins), each presented as a physical material that shows what is wrong by itself. What she makes stays: a lit shop window with a lane of windows behind it which glow one by one, and a recipe book which keeps every solution exactly as she found it. A cake-decorating studio is open from the first minute.

**Pillars.** (1) A puzzle is a table of real objects, never a form. (2) The material is the teacher: scoops spill, doughs sulk, scales tilt, grooves show equal squares; there is no buzzer, X, score or lost life. (3) Warm light against blue snow: every screen is an illustration someone would frame. (4) One virtue, diligence and sharing, shown by what she does with her hands and by who gets the first loaf. (5) Calm: nothing is timed, nothing nags, nothing is locked in view.

---

## 1. Audit: what stays, what goes, and why

The current build (`v1`, 8 files in `src/games/bakery/`, about 4 400 lines including CSS) is a shop loop: neighbours arrive on a beat timer, she stirs, shapes, bakes and bags, then counts coins into a box, and spends coins on upgrades and hired helpers. It has no chapters, no story, no puzzles, no hints and no building that persists beyond a counter of coins. I played it at 1024x768 and 768x1024: beige paper, peg dolls, a 580 px card with a 400 px empty panel beside it, and a shop menu whose four cards float in a blank page.

| Thing in v1 | Verdict | Reason (rule it breaks, or why it earns its place) |
|---|---|---|
| Shop loop on beat timers (`REST_BEAT`, `WARM_BEAT`, neighbours arrive when a timer fires) | **Goes** | Calm rule: nothing happens on the world's clock; the game now moves only when she acts. Oven colour that deepens "by itself" was the only timer she could not stop. |
| Coins, price dial (1/2/3), upgrades (window, bench, rolls, oven, 6 to 14 coins), hired helpers (Mia, Daddy, Mommy, Luke, 6 to 12 coins) | **Goes** | A currency to grind, a progression to buy, and automation that plays the game for her. Coins return only as an exact-change lesson in chapter 4, never stored. Cast members are neighbours, not hired labour. |
| "Ledger" close-of-day summary and the `days`, `sold`, `spent` counters | **Goes** | Scores in disguise. |
| Ovens that reach "deep gold" and "never burn" (`OVEN_DEEP`) | **Goes** | Colour was decoration with no consequence. Heat becomes a real idea: yeast and the oven, chapter 2. |
| Order cards (a neighbour wants 1 to 3 goods) | **Goes**, the idea is rebuilt | Shopping lists are replaced by sharing, counting and recipes where the answer is discovered. |
| Matter.js dough physics (`stage.js`, `kit/physics.js`, dependency `matter-js`) | **Goes** | Squashy balls in a bowl decorate; nothing teaches. The bundle shrinks (matter-js is the largest part of today's 176 kB main chunk). Soft motion is now hand-written tweening. |
| `kit/wood.js` (wood-toy palette, peg portraits, trays) and its test, `art.js`, `view.js`, `game.css` | **Goes** | The look is what we are leaving. |
| Fredoka 700 (`public/fonts/fredoka-700.woff2`, `public/fonts/OFL.txt`, `@font-face` in `src/style.css`, the REQUIRED entry in `public/sw.js`) | **Goes** | Replaced by Lobster Two and Andika (section 6). |
| Beige colour tokens in `src/style.css` (`--paper`, `--birch`, ...) | **Goes** | Replaced by the world palette. |
| `layout.js` tap-size helper | **Replaced** | Same job (minimum 84 px main actions, safe-area insets, `IPAD_VIEWS` list for tests), rewritten for the new screens. |
| `speech.js` (`createSpeech` around `createVoice`, narrator plus cast `who`) | **Stays**, extended | It already does what is needed: `speak(text, who)`, `prepare`, `cancel`, `destroy`. Add a `muted` flag so the voice switch works. |
| `soundscape.js` (noise bursts and soft tones through `withMix`) | **Stays as a base**, rewritten voice | The method is right (filtered noise plus quiet sine and triangle through the shared mixer, throttled). Sounds are re-voiced (section 7). |
| `save.js` sanitising pattern (`whole()`, `plain()`, `cleanX()`, `parseSave` never throws, `saveSession` swallows storage errors, key `sparkle-bakery`) | **Stays as a pattern**, rewritten schema | The discipline is good; the fields are new (section 8). |
| `src/kit/motion.js`, `src/kit/touch.js` (`trackDrag`, `hits`, `SLOP`), `src/press.js` (`bindPress`, `hushPointers`) and their tests | **Stay** | Shared, tested, still the right tools. Pointer handlers must also accept mouse (the gate drives `page.mouse`). |
| Home button on the left, speaker on the right | **Stays in place**, redrawn | Home is always top-left, 72 px, same corner on every screen. |
| The idea "Audrey is the boss of her shop" | **Stays** as tone | She chooses her work; nobody scolds. |
| `cast.js` colours and names | **Stays** | Names, pronouns, hair colour only; figures are redrawn. |

**Montessori audit of what is left.** Self-chosen work: she picks puzzles from a chapter strip and replays any from the recipe book. One difficulty isolated per puzzle: each puzzle has one new idea (section 4 table). Concrete before abstract: scoops, rods, plates and cutters are objects before any number appears; numerals only confirm what the material already shows. Control of error is in the material: flour overflows, dough sulks, balances tilt, cut squares count themselves, cutters refuse overlapping. Nothing says "wrong".

**Calm audit.** No timer exists anywhere (the oven "bell" in chapters 2 and 5 is a position on a picture of beats, not a clock that runs). No score, stars, streak or counter of attempts; the only counter that exists is "cuts left" in puzzle 3.5, which is a puzzle rule, shown as three dim knives. Hints cost nothing and are never counted. Every chapter ends at a resting scene with three equal buttons. After three chapters in one sitting Biscuit curls up and the story offers one soft pause (section 2).

## 1b. What is new (summary)

Eight hands-on materials (scoops, recipe cards, warm shelves, time rods, knife and plates, grid tray, cookie cutters, coins) carry 21 designed puzzles in 5 chapters. A chapter has its own place, hour and weather. A shop window with eight lit lane windows, a recipe book that stores each of her solutions, and a decorating studio are the three things she builds and keeps. Characters are glossy fondant figurines with hands, poses and expressions. The whole look is glossy confectionery under blue snow with warm window light.

---

## 2. Story bible

### 2.1 Premise and virtue

Lantern Lane has been snowed in for three days. Audrey keeps the corner bakery. She has the cellar flour and the last dry wood, and every neighbour's need arrives at her hatch in turn. The virtue is **diligence and sharing**: diligence is shown by what she does carefully with the material (a scoop levelled, dough left to rise, a cut made through the exact middle, a tray planned so that nothing is wasted), and sharing by what she does with the result (equal shares, and the choice of who gets the first loaf). Nobody ever explains the virtue. The world answers: a window on the lane lights, a gift appears on the shelf, someone passes half of what they got to someone else.

The brief says "the first loaf is for whoever needs it most". Each chapter ends with that choice between two neighbours whose needs are different in kind (cold, hungry, tired, frightened, patient, shivering, busy, worried). Both choices are good. The one not chosen waits (with a small, visible, patient pose), and Audrey can bake one more for them at once or later: **mending is a good act and is always available** (section 2.3).

### 2.2 Cast

Narrator voice is the shared narrator for `bakery` (preset F3, speed 0.78, already registered in `src/voice/speakers.js`). Cast members speak with their own entries in `CAST_VOICES`; do not invent speakers. **Audrey never speaks** (she is the player; her only "words" are the labels on her buttons). **Biscuit never speaks**: he has a synthesized "mrrp" (section 7) and body language. Names, pronouns and hair colours come from `src/cast.js`; the figure designs below are in this game's fondant style (section 6.6).

| Who | Role in the story | Distinguishing silhouette | Need |
|---|---|---|---|
| Audrey | the baker, the player | golden-blonde ponytail, small tilted snow-white paper hat, candy-pink apron with cherry piping, mint mittens outdoors | none; she decides |
| Biscuit | the shop cat, her helper (hints), asleep on the flour sack at first | cocoa-brown cat, milk-chocolate patch over one eye, pink nose, mint collar with a gold bell | warmth |
| Mommy | neighbour, shovelled every step | tallest (1.4 x Audrey), long light-brown hair, mint coat, cherry scarf, pink bobble hat | chapter 1: cold |
| Hugh | smallest neighbour | auburn hair, stripe-tasselled hat, big mittens | chapter 1: hungry, cold hands |
| Daddy | hauls firewood on a sled | tall and broad, short blond hair, cocoa duffel coat, beanie, a shovel | chapter 2: tired |
| Olivia | small neighbour | pale-blonde bun, mint earmuffs, blue blanket worn as a cape | chapter 2: cannot sleep; chapter 4: worried for Tristan |
| Bella | patient neighbour | long chestnut hair, long cherry scarf, hands folded | chapter 3: has waited longest |
| Luke | neighbour with no mittens | dark swept hair, cocoa coat with hood down, bare red hands | chapter 3: shivering |
| Mia | makes paper lanterns | long black hair, pink pom-pom hat, a basket of coloured paper | chapter 4: busy and hungry |
| Tristan | lives at the top of the lane; his window stays dark until the end | sandy hair, deep-blue parka, a plain lantern | chapter 5: shut in by a drift, too polite to call |

### 2.3 The choice, the mend, the gifts, the lit windows

1. After the last puzzle of chapters 1 to 4 a short bake scene plays (loaf comes out of the oven), then the **choice**: two portrait gumdrop buttons, 120 px, equal size and position weight, each showing the person's face in its "waiting" pose with their name beneath. The narrator asks the prompt line (generated table below). Order of the two buttons is fixed by the table (option a left or top).
2. Chosen neighbour: a 6-second vignette (their `got` lines, their `glad` pose, the loaf in their hands, steam). The other neighbour stays in frame in the `waiting` pose.
3. Then two equal buttons: **Bake one more for {Name}** (loaf icon and name) and **Not now** (a moon icon). *Bake one more* plays a 4-second vignette (the `mend` lines, a small second loaf). *Not now* goes to the resting scene.
4. If she chose "Not now", the neighbour who waited stands on the lane side of the shop window in the resting scene in the `waiting` pose, with a tiny loaf outline over their head. Tapping them at any time plays the `mend` vignette. There is no expiry and no nag.
5. Each served neighbour gives the shop a **gift** (table in 5.1) that appears in the window, and their **lane house window lights** (the eight houses of the lane, section 5.1). Gift and light appear when they are served, whichever order.
6. Chapter 5's choice is different in kind: *To the supper table* or *Up the lane, to the dark window*. Choosing the table plays `c5.table` and goes to resting scene A (Tristan's window still dark; a button **Carry a loaf to Tristan** stays in the window scene until she presses it). Choosing the lane plays `c5.go` (the whole climb, with Biscuit). Pressing *Carry a loaf to Tristan* later plays `c5.go` followed by `c5.late`. Both roads end in resting scene B and the same `c5.end` line. This is the story's one real moral choice, and the mend is its answer.

### 2.4 Chapters at a glance

| Ch | Name | Place, hour, weather | New idea | Puzzles (id, difficulty) |
|---|---|---|---|---|
| 1 | The Flour Barrel | back kitchen, dusk, light snow falling past a lamp-lit window | measuring: level scoops, sizes, difference | 1.1 (1) 1.2 (2) 1.3 (4) 1.4 (5) |
| 2 | Slow and Warm | the brick-oven room, deep night, heavy snow, firelight | sequence of a recipe, yeast and heat, oven time | 2.1 (3) 2.2 (4) 2.3 (5) 2.4 (6) |
| 3 | Fair Shares | shop front, dawn, snow stopped, pink horizon, a queue outside | halves, quarters, eighths, equal sharing | 3.1 (2) 3.2 (3) 3.3 (5) 3.4 (6) 3.5 (8) |
| 4 | The Lane Stall | a stall in the lane, late afternoon, low violet-pink sun on snow | shapes that fit, coins, change | 4.1 (3) 4.2 (4) 4.3 (5) 4.4 (6) 4.5 (7) |
| 5 | Supper in the Snow | the lane at night, stars out, lanterns, tables in the snow | everything together, planning, and the dark window | 5.1 (7) 5.2 (9) 5.3 (10) |

### 2.5 The pause

The game counts chapters finished since the page opened (not saved). After the third, the resting scene plays `sys.pause` once, Biscuit curls up asleep in the window, and the three buttons are unchanged. If she goes on, nothing more is said until the page is reopened.

### 2.6 Final wording of all spoken and shown text

Voice ids in the tables are the `who` values for `speak(text, who)`. Every line is at most 12 words (checked by `docs/reference/verify.mjs`). Each spoken line is also shown on the line ribbon; tapping the ribbon or its speaker icon repeats the most recent line.

#### Opening (four full-bleed panels, tap or "Next" to advance, "Skip" in the corner)

| id | voice | line |
|---|---|---|
| `open.1` | Narrator | Snow fell for three days on Lantern Lane. |
| `open.2` | Narrator | The road was gone, so no bread could come in. |
| `open.3` | Narrator | But Audrey's little bakery still had flour and a warm oven. |
| `open.4` | Narrator | Biscuit the cat warmed the flour sack. Audrey tied her apron. |

#### Chapter 1: The Flour Barrel

*Scene:* Back kitchen, dusk, light snow. *Chapter product on the shelf:* Plain Snow Loaf.

| id | voice | line |
|---|---|---|
| `c1.intro.1` | Narrator | At dusk, a knock came at the bakery hatch. |
| `c1.intro.2` | Mommy | I shovelled every step on the lane. Is there warm bread? |
| `c1.intro.3` | Hugh | Me too, please. My hands are cold. |
| `c1.intro.4` | Narrator | Audrey rolled the big flour barrel closer. |
| `c1.bake.1` | Narrator | The first loaf came out golden and steaming. |
| `c1.bake.2` | Narrator | Mommy and Hugh both waited at the hatch. |
| `c1.ask` | Narrator | Who needs the first warm loaf most? |
| `c1.opt.a` | (button) | Mommy |
| `c1.opt.b` | (button) | Hugh |
| `c1.got.mommy.1` | Mommy | Thank you. It is so warm. |
| `c1.got.mommy.2` | Narrator | Hugh waited, blowing on his cold hands. |
| `c1.got.hugh.1` | Hugh | It is like holding a little sun. |
| `c1.got.hugh.2` | Narrator | Mommy waited, pink-cheeked from the cold. |
| `c1.mend.mommy.1` | Narrator | Audrey baked one more, just for Mommy. |
| `c1.mend.mommy.2` | Mommy | Now every step is shovelled and I am warm. |
| `c1.mend.hugh.1` | Narrator | Audrey baked one more, just for Hugh. |
| `c1.mend.hugh.2` | Hugh | It is like holding a little sun. |
| `c1.rest` | Narrator | The first window of the lane glowed. |

Puzzle lines (`say` is spoken on entry and shown on the line ribbon; `h1` is hint rung 1; `done` is spoken when solved; `fact` is shown on the recipe-book page and spoken once after `done`):

| puzzle | say | h1 | done | extra |
|---|---|---|---|---|
| 1.1 Two Scoops | Two cups of flour. Scoop, level, and tip it in. | Look at the scoop, then the barrel. | Two cups, and every one level. | tip: A heaped scoop is too much. Swipe across to level it. |
| 1.2 Two Sizes | Seven cups. You have a small scoop and a big one. | Which scoop makes fewer trips? | Seven cups, exactly right. | fact: A big scoop makes fewer trips. |
| 1.3 The Leftover | Just one cup of sugar. The scoops hold two and three. | Pour one scoop into the other. | What was left over was exactly one. | fact: Leftovers can be measures too. |
| 1.4 Exactly Four | Four cups exactly. The scoops hold three and five. | The leftover trick can help. Try it twice. | Four cups, exactly. The loaf can begin. |  |

#### Chapter 2: Slow and Warm

*Scene:* Oven room, deep night, heavy snow. *Chapter product on the shelf:* Slow-Rise Rolls.

| id | voice | line |
|---|---|---|
| `c2.intro.1` | Narrator | Night came, and the old brick oven glowed. |
| `c2.intro.2` | Daddy | I brought more wood on the sled. Is the dough ready? |
| `c2.intro.3` | Narrator | Yeast is alive, and tiny. It makes bubbles that lift dough. |
| `c2.intro.4` | Narrator | It wakes in the warm, and sleeps in the cold. |
| `c2.bake.1` | Narrator | The rolls came out puffed and golden. |
| `c2.bake.2` | Narrator | Daddy and Olivia both stood by the oven. |
| `c2.ask` | Narrator | Who needs the first warm roll most? |
| `c2.opt.a` | (button) | Daddy |
| `c2.opt.b` | (button) | Olivia |
| `c2.got.daddy.1` | Daddy | That is the best thing all day. |
| `c2.got.daddy.2` | Narrator | Olivia waited, wrapped in a blanket. |
| `c2.got.olivia.1` | Olivia | It smells like a hug. |
| `c2.got.olivia.2` | Narrator | Daddy waited, leaning on his shovel. |
| `c2.mend.daddy.1` | Narrator | Audrey warmed one more roll for Daddy. |
| `c2.mend.daddy.2` | Daddy | That is the best thing all day. |
| `c2.mend.olivia.1` | Narrator | Audrey warmed one more roll for Olivia. |
| `c2.mend.olivia.2` | Olivia | It smells like a hug. |
| `c2.rest` | Narrator | Warm rolls, and a quiet lane. |

Puzzle lines (`say` is spoken on entry and shown on the line ribbon; `h1` is hint rung 1; `done` is spoken when solved; `fact` is shown on the recipe-book page and spoken once after `done`):

| puzzle | say | h1 | done | extra |
|---|---|---|---|---|
| 2.1 The Recipe in Order | Put the steps in order. The dough will show you. | Which step can happen first? | Every step was ready for the next. | fact: Yeast is alive. Warm water wakes it. |
| 2.2 The Warm Corner | Find each bowl a spot that suits its dough. | Fire warms. Windows chill. Try a few spots. | Each dough has a place it likes. | fact: A cool rise is slow, and slow bread tastes richer. |
| 2.3 Out by the Bell | Everything out before the bell. The oven holds one tray. | Which tray rises fastest? Start it first. | Every tray came out before the bell. |  |
| 2.4 Just in Time | A shorter night, the same oven. Make it fit. | Keep the oven busy as early as it can be. | It fits exactly. |  |

#### Chapter 3: Fair Shares

*Scene:* Shop front, dawn, snow stopped. *Chapter product on the shelf:* Dawn Buns and Fair-Share Cake.

| id | voice | line |
|---|---|---|
| `c3.intro.1` | Narrator | Dawn came. The snow stopped, and the whole lane queued up. |
| `c3.intro.2` | Bella | There are so many of us. Can everyone have a fair share? |
| `c3.intro.3` | Narrator | Audrey took out her biggest knife and her smallest plates. |
| `c3.bake.1` | Narrator | The dawn buns came out soft and warm. |
| `c3.bake.2` | Narrator | Bella waited at the back. Luke shivered at the front. |
| `c3.ask` | Narrator | Who needs the first warm bun most? |
| `c3.opt.a` | (button) | Bella |
| `c3.opt.b` | (button) | Luke |
| `c3.got.bella.1` | Bella | Thank you. It was worth the wait. |
| `c3.got.bella.2` | Narrator | Luke waited, stamping his cold feet. |
| `c3.got.luke.1` | Luke | Oh. That is better. My fingers were numb. |
| `c3.got.luke.2` | Narrator | Bella waited, patient as ever. |
| `c3.mend.bella.1` | Narrator | Audrey tucked one more bun in a bag for Bella. |
| `c3.mend.bella.2` | Bella | Thank you. It was worth the wait. |
| `c3.mend.luke.1` | Narrator | Audrey tucked one more bun in a bag for Luke. |
| `c3.mend.luke.2` | Luke | Oh. That is better. My fingers were numb. |
| `c3.rest` | Narrator | Dawn light on the window, and everyone fed. |

Puzzle lines (`say` is spoken on entry and shown on the line ribbon; `h1` is hint rung 1; `done` is spoken when solved; `fact` is shown on the recipe-book page and spoken once after `done`):

| puzzle | say | h1 | done | extra |
|---|---|---|---|---|
| 3.1 Half Each | One loaf, two friends. Cut it so both get the same. | Drag the knife straight through the middle. | Two halves. Each friend has the same. | fact: Two halves make one whole. |
| 3.2 Shortbread for Four | A square tray, four friends. Cut four equal pieces. | Equal pieces cover the same number of squares. | Four pieces, each the same size. | fact: Equal parts are the same size, not always the same shape. |
| 3.3 Six Rolls, Four Friends | Six rolls for four friends. Everyone gets the same. | Give each friend one whole roll. What is left? | Each plate holds one and a half. | fact: One and a half is a whole and a half. |
| 3.4 Three Pies, Four Friends | Three pies, four friends. Share them equally. | Each friend gets less than one pie. | Everyone has three quarters. | fact: A half and a quarter make three quarters. |
| 3.5 Eight Slices, Three Cuts | Eight friends, one cake. The knife is dull: three cuts only. | A cake is tall as well as wide. | Eight slices from only three cuts. | fact: Eight equal slices are called eighths.<br>limit: The knife is dull. Three cuts only. |

#### Chapter 4: The Lane Stall

*Scene:* Stall in the lane, late afternoon. *Chapter product on the shelf:* Shaped Cookies.

| id | voice | line |
|---|---|---|
| `c4.intro.1` | Narrator | By afternoon, Audrey had a stall in the middle of the lane. |
| `c4.intro.2` | Mia | We are making lanterns for a supper in the snow! |
| `c4.intro.3` | Narrator | Everyone would bring something. Audrey would bring bread and cookies. |
| `c4.intro.4` | Narrator | A jar hung from the lamp post. |
| `c4.intro.5` | Narrator | A coin in it buys bread for anyone. |
| `c4.bake.1` | Narrator | The first loaf of the afternoon was ready. |
| `c4.bake.2` | Narrator | Mia had a basket of paper. Olivia was looking up the lane. |
| `c4.ask` | Narrator | Who needs the first warm loaf most? |
| `c4.opt.a` | (button) | Mia |
| `c4.opt.b` | (button) | Olivia |
| `c4.got.mia.1` | Mia | I have not stopped making lanterns all day. |
| `c4.got.mia.2` | Narrator | Olivia waited, still looking up the lane. |
| `c4.got.olivia.1` | Olivia | Has anyone seen Tristan? His window is dark. |
| `c4.got.olivia.2` | Narrator | Mia waited, her fingers inky with paper. |
| `c4.mend.mia.1` | Narrator | Audrey wrapped one more loaf for Mia. |
| `c4.mend.mia.2` | Mia | Thank you. Now I can finish the lanterns. |
| `c4.mend.olivia.1` | Narrator | Audrey wrapped one more loaf for Olivia. |
| `c4.mend.olivia.2` | Olivia | Thank you. Let us keep one for Tristan. |
| `c4.rest` | Narrator | Lanterns bobbed down the lane. |

Puzzle lines (`say` is spoken on entry and shown on the line ribbon; `h1` is hint rung 1; `done` is spoken when solved; `fact` is shown on the recipe-book page and spoken once after `done`):

| puzzle | say | h1 | done | extra |
|---|---|---|---|---|
| 4.1 Counting Out | A bun costs eight coins. Count eight from the purse. | Try the biggest coin. What is left to count? | Exactly eight. The bun is paid for. |  |
| 4.2 Cookie Cutters | Fill the whole dough sheet. Every cutter must fit. | Start in a corner. Which cutter fits there? | Not a scrap left over. | fact: Shapes can fit together with no gaps.<br>tip: Pick up a cutter, then press Turn. |
| 4.3 Counting Up | Luke pays twelve for a three-coin bun. Give him change. | Count up from three to twelve. | Three and nine make twelve. | fact: Count up from the price to what they gave. |
| 4.4 A Cherry Each | Four friends, four cherries. Cut equal pieces, one cherry each. | Look at the cherries. Which are close together? | Four pieces, four cherries, all equal. | tip: Each piece needs exactly one cherry. |
| 4.5 No Scraps | A bigger sheet and four odd cutters. Fill it all. | The awkward shapes go in early. | Every cutter fits, and nothing is wasted. |  |

#### Chapter 5: Supper in the Snow

*Scene:* The lane at night, lanterns. *Chapter product on the shelf:* The Supper Tart.

| id | voice | line |
|---|---|---|
| `c5.intro.1` | Narrator | Night fell. The whole lane carried tables out into the snow. |
| `c5.intro.2` | Daddy | I cleared a long space for the supper table. |
| `c5.intro.3` | Narrator | Audrey had a great deal of baking left to do. |
| `c5.ready.1` | Narrator | The supper was ready, and Audrey held the first loaf. |
| `c5.ready.2` | Narrator | One window at the top of the lane was still dark. |
| `c5.ask` | Narrator | Where does the first loaf go? |
| `c5.opt.a` | (button) | To the supper table |
| `c5.opt.b` | (button) | Up the lane, to the dark window |
| `c5.table.1` | Narrator | The bread was warm, and everyone ate. Biscuit watched the dark window. |
| `c5.go.1` | Narrator | Audrey wrapped the first loaf and climbed the lane. |
| `c5.go.2` | Narrator | A drift had pushed Tristan's door shut. |
| `c5.go.3` | Narrator | Daddy and Luke came with their shovels. |
| `c5.go.4` | Tristan | I did not want to be a bother. |
| `c5.go.5` | Mommy | Nobody is a bother. Come and sit down. |
| `c5.go.6` | Narrator | Then the last window lit up. |
| `c5.late.1` | Narrator | The loaf was still warm. Warm bread keeps its welcome. |
| `c5.restA` | Narrator | Supper was warm. One window stayed dark. |
| `c5.restB` | Narrator | Every window on Lantern Lane glowed. |
| `c5.carry` | (button) | Carry a loaf to Tristan |
| `c5.end.1` | Narrator | On Lantern Lane, every window glowed that night. |

Puzzle lines (`say` is spoken on entry and shown on the line ribbon; `h1` is hint rung 1; `done` is spoken when solved; `fact` is shown on the recipe-book page and spoken once after `done`):

| puzzle | say | h1 | done | extra |
|---|---|---|---|---|
| 5.1 Half and Half | Eight cups in one sack. Make four and four, pouring only. | The small sack can help. Pour the big into the middle. | Four and four. Nothing spilled, nothing lost. |  |
| 5.2 The Long Evening | Rise, bake, glaze. One oven, one pair of hands. | Glazing takes eight beats in all. Hands must start early. | All four trays glazed before the bell. | second line: Everything done by the bell. |
| 5.3 The Supper Tart | A tart for six friends. Equal pieces, one cherry each. | Cherries in a column need long, thin pieces. | Six equal pieces. Every friend has a cherry. |  |

#### System lines

| id | voice | line |
|---|---|---|
| `sys.newGameAsk` | Narrator | Start the story over? Your recipe book is cleared; your cakes stay. |
| `sys.pause` | Narrator | Biscuit has curled up. Perhaps this is a good moment to rest. |
| `sys.newPage` | Narrator | A new page was added to the recipe book. |
| `sys.kept` | Narrator | Kept for the window shelf. |
| `sys.hint3` | Narrator | Watch. |
| `sys.freeIntro` | Narrator | Choose a cake, then glaze, pipe and sprinkle. |
| `sys.windowIntro` | Narrator | The window shows everything you have made. |
| `sys.bookIntro` | Narrator | The recipe book keeps every way you solved it. |
| `sys.freeFull` | Narrator | The case is full. Pick one to replace. |
| `sys.anotherWay` | Narrator | Could it be done another way? |

#### Refusals, states and tips (spoken once the first time each appears in a session, always shown as the ribbon text; never a buzzer)

| id | line |
|---|---|
| `tip.jugs.spill` | A little spilled. Back into the barrel it goes. |
| `tip.jugs.over` | The bowl has more than the recipe. Tip it out. |
| `tip.jugs.needBarrel` | Pour from one scoop into another. |
| `tip.steps.yeast` | The yeast must wake first. It needs warm water. |
| `tip.steps.flour` | There is no flour in the bowl yet. |
| `tip.steps.knead` | Knead first. Kneading makes the dough stretchy. |
| `tip.steps.rise` | The dough has not risen yet. |
| `tip.steps.shape` | The loaf has no shape yet. |
| `tip.steps.oven` | The oven is cold. Warm it first. |
| `tip.shelves.asleep` | Too cold. The yeast is sleepy. |
| `tip.shelves.sluggish` | Slow. A little warmer would help. |
| `tip.shelves.awake` | Bubbling nicely. |
| `tip.shelves.fast` | Rising too fast. A cooler spot is better. |
| `tip.shelves.stopped` | Too hot. This yeast has stopped. |
| `tip.shelves.mend` | A fresh pinch of yeast mends it. |
| `tip.shelves.firm` | Cool and firm. |
| `tip.shelves.soft` | Getting soft. A cooler spot is better. |
| `tip.shelves.melt` | Too warm. The butter is melting. |
| `tip.shelves.slow` | Slow and steady. |
| `tip.rods.rising` | That tray is still rising. It cannot bake yet. |
| `tip.rods.ovenBusy` | The oven holds one tray at a time. |
| `tip.rods.shelfFull` | The warm shelf holds two trays. |
| `tip.rods.late` | That would finish after the bell. |
| `tip.rods.hands` | Only one pair of hands. One glaze at a time. |
| `tip.share.knife` | The knife slides to the middle by itself. |
| `tip.share.left` | A piece is left on the board. |
| `tip.share.dots` | With the knife held, tap a dot on the rim to cut. |
| `tip.share.halve` | Touch a roll with the knife to halve it. |
| `tip.tray.drag` | Drag along the lines to cut. |
| `tip.tray.sizes` | Pieces need the same number of squares. |
| `tip.cutters.room` | No room there. Try another spot. |
| `tip.coins.drop` | Drop coins on the counter. |
| `tip.coins.over` | That is more than the price. |
| `tip.coins.change` | Now count up to what Luke gave. |

#### Button and label words (icon plus one or two words; each is also the accessible name)

| Control | Label | Where |
|---|---|---|
| Home | Home | top-left on every screen (leaves the game for the hub) |
| Back | Back | right of Home on every screen except the title (a round gumdrop with a left arrow; returns inside the game, see 5.4) |
| Sound | Sound | top-right (toggles music bed and effects) |
| Voice | Voice | top-right (toggles speech; the ribbon text stays) |
| Begin / Continue / New game | Begin / Continue / New game | title |
| Yes / No for the new-game question | Start over / Keep my story | new-game confirm (pictures: a closing book, Biscuit asleep) |
| Free play | Decorate | title, resting scene |
| Window | The window | title, resting scene |
| Book | Recipe book | title, resting scene |
| Grown-ups | Grown-ups | small corner button on the title, 64 px, also a 1-second long-press on the title sign |
| Hint | Hint | puzzle screens (Biscuit's paw) |
| Undo / Again | Undo / Again | puzzle screens (Again clears the puzzle, never the progress) |
| Next / Skip | Next / Skip | opening, story beats |
| Tip out | Tip out | jugs bowl |
| Turn / Flip | Turn / Flip | cutters |
| Sideways | Sideways | cake knife mode |
| Keep | Keep | decorate |
| Resting scene | Stay and look / Next chapter / Decorate | three equal buttons |
| Mend | Bake one more for {Name} / Not now | after the choice |
| Carry | Carry a loaf to Tristan | window scene (only while Tristan's window is dark) |

#### The grown-ups note (long-press or the small corner button on the title; a frosted panel over the title art; not spoken)

> **What this teaches.** Measuring with unmarked containers (a scoop holds a fixed amount; what is left in one is also a measure). Putting steps in order and fitting jobs into time. Fractions as equal sharing: halves, quarters and eighths, and that equal parts need not look alike. Shapes that fit with no gaps. Counting coins, and counting up to give change. Yeast is a living thing that wakes in warmth, sleeps in the cold and stops if it is too hot.
> **One question to talk about.** "Three pies for four friends: could you do it with fewer cuts? Which way would you choose, and why?"
> **One thing to do away from the screen.** Bake a plain loaf together. Let her level every scoop with a knife, watch the dough rise in a warm spot, and share the loaf in equal pieces.
> **How it works.** There are no timers, scores or lives. Hints are free and are never counted. Her window, her recipe book and her cakes are kept on this device only.
> **Credits.** Game design, art and code made for Audrey. Fonts: Lobster Two and Andika, SIL Open Font License. `{VOICE_CREDIT}` (import `VOICE_CREDIT` from `src/sound.js`; currently "The voices are made by a computer (Supertonic 3).")

---

## 3. Core interaction, feedback, control of error, hints

### 3.1 The contract every material obeys

- **Pointer events only** (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`) with `setPointerCapture` and `touch-action: none` on boards. Mouse, pen and touch behave the same (the gate plays with `page.mouse`). Buttons use `bindPress` from `src/press.js` and `hushPointers(350)` is called when a screen opens, so the finger that opened a screen cannot press whatever appears under it.
- **Pieces** (scoops, cards, bowls, rods, cutters, coins, slices) are at least 72 px on the short side, with an invisible 12 px extension on the hit area. Main buttons are 84 px, other buttons at least 64 px. Safe-area insets are respected (`env(safe-area-inset-*)` as CSS variables `--sa-t/r/b/l`).
- **Drag and tap-tap both work.** Press on a piece: it lifts (scale 1.06, shadow grows, 90 ms). Dragging follows the finger exactly. Release over a valid target (the target rectangle grown by a **28 px snap radius**) places it. Release over nothing: the piece glides home on a soft spring (200 ms). A press that moves less than 12 px is a tap: the piece stays lifted and glows ("held"); a tap on a valid target places it; a tap on empty space sets it down. Only one piece is held at a time. **One meaning of tap per material.** Wherever there are movable pieces, *a tap holds the piece and a tap on a target puts it down*; a tap never rotates, halves, removes or returns anything by itself. Every other action has its own visible control (Turn, Flip, Sideways, Tip out are buttons) or is the effect of a held tool on its target (the knife). The two materials with nothing to hold are explicit exceptions:

| Material | A tap means | A drag means |
|---|---|---|
| Scoops, sacks | hold the scoop (or sack); a tap on the barrel, the bowl, or another scoop puts it there | the same, by dragging |
| Recipe cards | hold a tray card; a tap on the strip places it; the rightmost placed card can be tapped to hold it again | the same |
| Shelves | hold a bowl; a tap on a spot places it; a placed bowl can be held again | the same |
| Rods | hold a rod; a tap on a beat in its lane places it; a placed rod can be held again | the same |
| Knife, plates | hold a piece, a roll or the knife; with the knife held a tap on a rim dot cuts along that crease, a tap on a roll halves it; with a piece held a tap on a plate puts it there | the same; dragging the knife across a round item cuts along the nearest crease |
| Grid tray | **toggle the nearest grid-line segment** (cut it, or lift the cut again) | cuts every segment the finger crosses (it never lifts a groove) |
| Cutters | hold a cutter; Turn and Flip buttons change the held cutter; a tap on the sheet places it | the same |
| Coins | hold a coin; a tap on the counter (or the customer's hand) places it, a tap on the purse or the till returns it | the same |
| Studio | the active tool's stamp (rosette, dot, topper, glaze) at that point | draws (pipe, sprinkles) or moves a placed topper |
- **Nothing is ever lost.** Every state change pushes an undo frame (unlimited). **Undo** takes back one change; **Again** returns the puzzle to its start (the progress of the story is untouched). Both stay visible bottom-left, 72 px; **Another way?** (150 x 72) sits in the bottom row when offered.
- **Autosave** after every change (section 8): reloading restores the puzzle and its pieces exactly.
- **On entering a puzzle** the `say` line is spoken once and shown on the line ribbon. On restoring a puzzle after reload the line is shown, not spoken. Tapping the ribbon or its speaker icon repeats the last line.
- **Quiet help.** After 25 s with no pointer input Biscuit gives one soft wiggle (ears and tail, plus a single 1.2 s glow of the Hint paw). It repeats at most once more after a further 90 s of silence, then stops for that puzzle. He never speaks unprompted.
- **Solved.** A 2.5 s "done" moment: the board warms (additive window-gold glow ramps 0 to 0.35 to 0 over 1.4 s), at most 20 gold sparkles drift up and fade, the product animates (flour becomes dough; a tray is baked; plates are carried off), the `done` line is spoken, then the `fact` line if there is one. Then a **Next** gumdrop button (84 px high, 200 wide) appears in the bottom bar just left of Hint, and **Another way?** (150 x 72, in the bottom row) appears if the puzzle has more than one solution. The game never advances by itself. The solution she found is saved to the recipe book.
- **Accessibility.** Every control has an accessible name (its label); the ribbon is an `aria-live="polite"` region; every piece is a focusable element with an `aria-label` (for example "Scoop, holds three cups, level"); boards also work with the keyboard (Tab to a piece, Enter to lift, Tab to a target, Enter to place); state is never shown by colour alone (numerals, tilt, shape, wobble, icons). Every element with `role="button"` or `<button>` has a CSS box of at least 64 x 64 px (the art may be smaller inside it), because the gate measures boxes.
- **Praise** is always about the effect ("Seven cups, in only three scoops."), never about her.

### 3.2 Control of error: what the material shows

| Material | What goes "wrong" | What the material does (no red, no buzzer, colour never alone) |
|---|---|---|
| Scoops | heaped scoop; flour poured past a rim; bowl fuller than the recipe | a heap is visible above the rim and cannot be tipped until swiped level (1.1 only; afterwards the barrel's level bar does it); surplus spills onto the board as a small mound and a little brush sweeps it back into the barrel; an overfull bowl shows flour piled above the gold recipe ring with an up-arrow badge, and the **Tip out** button pulses once |
| Recipe cards | a step before what it needs | the card hops back to the tray and the bowl beside the strip shows why in a 1-second picture (no flour in the bowl, cold oven door, flat dough) with the matching tip line |
| Warm shelves | dough in the wrong warmth | the bowl's own state: bubbles and a risen dome (good), a flat sleepy surface with "z" curls (too cold), sluggish dough rises a little and stalls; fast dough boils over the rim in foam; a slack pale dough with no bubbles (stopped: too hot, with a fresh yeast pinch that falls in when it is moved away, which is the mend); butter pastry sweats and slumps when warm |
| Time rods | rod placed before its own rise ends, past the bell, in a full lane | the rod slides to the nearest legal beat and the lane groove briefly outlines the conflicting rod; the matching tip is shown |
| Knife and plates | unequal shares | each plate sits on a balance pan with a needle: lighter pans ride high and the needle leans left, heavier pans sink and it leans right, a fair share is level, the needle is centred and the plate glows gold |
| Grid tray | unequal pieces, a piece with two cherries or none | every connected group of squares shows its own number of squares in big print at its centre and a count of cherries as little cherries; mismatched pieces breathe slowly (scale 1.0 to 1.02); equal groups stand level |
| Cookie cutters | overlapping or off-sheet placement | the cutter hovers, shows its outline with a gentle wobble, and goes home if released; uncovered dough squares are visible raw dough, so what is left to fill is always obvious |
| Coins | too much or too little | a running total numeral on the counter, the bun's price tag beside it, and the coins stacked in view; too much: the last coin floats back to the purse |

### 3.3 The hint ladder (all puzzles, free)

One button, **Hint** (Biscuit's paw, bottom-right, 84 px). Presses within 20 s of each other climb the ladder; 20 s without a press, or any successful move of hers, resets it to rung 1. The ladder never penalises and is never counted or saved.

1. **Look here.** A soft gold ring pulses twice (1.6 s) around the relevant object or region, and the puzzle's `h1` line is spoken and shown.
2. **A partial step.** Rings pulse on the piece to move and on its destination, joined by a dotted gold arc (1.2 s). The spoken line is built from the next move with the templates below. Nothing moves.
3. **Show me.** Biscuit's translucent mint paw performs **one** next move at slow speed (about 1.2 s) on the real state (it can be undone), and the narrator says `sys.hint3` ("Watch."). Pressing again shows the next move.

`nextMove(state)` is computed from the current state, not only from the stored solution: jugs by BFS, steps by the first card whose needs are placed, shelves by the first unplaced bowl with a legal slot, rods by depth-first search from the current partial placement, share by search over cut plans consistent with the cuts already made, tray and cutters by exact search from the current groove or placement set, coins by subset search. If nothing can be completed from the current state (only possible in share, tray, cutters and rods) the hint is "Try undoing one step." with a ring on **Undo**.

| Type | Rung-2 and rung-3 line template |
|---|---|
| jugs | fill: "Fill the {n} scoop." pour: "Pour the {a} into the {b}." bowl: "Tip the {n} into the bowl." empty: "Tip the {n} back in the barrel." (sacks: "Pour the big sack into the middle one." by sack size words big, middle, small) |
| steps | "Next, try: {card label}." |
| shelves | "Try the {bowl label} {slot label, lower-case}." |
| rods | "Put the {tray} {rise or bake or glaze} on beat {n}." |
| share | cut: "Cut the {item} along the glowing line." plate: "Put the glowing piece on {Name}'s plate." roll: "Tap the glowing roll to halve it." sideways: "Now slice it sideways." |
| tray | "Cut along the glowing line." |
| cutters | "The {shape name} fits in the glowing spot." shape names: stick, corner, plus the pentomino names "P", "F", "U", "Y" spoken as "the {letter} shape". |
| coins | "Try the {value}-coin." (change mode: "Give back a {value}-coin.") |

### 3.4 The eight materials in detail

Layout below is for the **board rectangle**, which is the working surface of the scene (a counter, a shelf wall, a lane stall) and not a card on a plain background: the surface is drawn as part of the scene art (section 6) and pieces sit on it with real contact shadows. All sizes are CSS px in the 1024x768 landscape reference; the layout scales uniformly by `s = min(W/refW, H/refH)` clamped to 0.5 to 1.35, and in other aspect ratios the scene art grows around the board. Safe-area insets shrink the board.

**Screen rows and board rectangles (reference px, before insets; insets are subtracted from every edge, and the board takes whatever height remains).** *Landscape 1024x768.* **Top row** y 10 to 86: Home x 14 to 86, Back x 94 to 166, line ribbon x 176 to 760 (76 high, two lines at most), Biscuit x 768 to 848 (80 px tall), Sound x 858 to 930, Voice x 940 to 1012. **Board** x 24 to 1000, y 100 to 660. **Bottom row** y 672 to 756: Undo x 24 to 96, Again x 108 to 180, puzzle strip (five 64 px gumdrops, 8 px apart, x 196 to 548), Another way? (150 x 72, x 560 to 710), Next (160 x 84, x 722 to 882), Hint (84, x 916 to 1000). With the iPad's 21 px bottom inset the bottom row rises 21 px and the board loses 21 px of height. *Portrait 768x1024.* **Row 1** y 10 to 86: Home x 24 to 96, Back x 104 to 176, puzzle strip x 190 to 542, Sound x 590 to 662, Voice x 672 to 744. **Row 2** y 94 to 190: line ribbon x 24 to 628, Biscuit x 640 to 744 (90 px tall). **Board** x 24 to 744, y 204 to 880. **Bottom row** y 892 to 976: Undo x 24 to 96, Again x 108 to 180, Another way? x 300 to 450, Next x 458 to 618, Hint x 660 to 744. *390x844 phone portrait.* Row 1: Home, Back, Sound, Voice (four 64 px buttons, 8 px apart); the ribbon (two lines at 20 px) is row 2 (no Biscuit, no puzzle strip); the board is x 8 to 382 and fills the height between the ribbon and the bottom row; the bottom row holds Undo, Again, Next and Hint at 64 px (Hint 72), and *Another way?* moves to the dock. At 1366x1024 and 1133x744 the same rows are used, centred, and the scene art grows around them (the board never exceeds 1.35 x the reference size). **Tool dock:** when a puzzle has tool buttons (jugs: *Tip out*; cutters: *Turn*, *Flip*; share 3.5: *Sideways*) the bottom 80 px of the board is a dock holding them, 72 px each, 12 px apart, left to right from x 24 of the board; pieces are laid out above the dock. Pieces never fall below 64 px (rods on a 390 px phone pan sideways inside their own frame at 64 px per beat, auto-panning as a held rod nears an edge; nothing else on a phone needs panning).

**A. Scoops, bowl and barrel (jugs, puzzles 1.1 to 1.4).** Landscape: barrel left (x 3 to 30 percent of the board, bottom-anchored, 70 percent high), bowl centre (x 36 to 66 percent, y 38 to 92 percent), scoop rack right (x 72 to 98 percent). Portrait: barrel top-left (x 3 to 42 percent, y 2 to 38 percent), scoop rack top-right, bowl bottom-centre (x 20 to 80 percent, y 56 to 96 percent). The barrel is a glossy cocoa-staved barrel with a visible flour surface, a leveller bar and a lid leaning on it. The bowl is a mint ceramic bowl with a thin gold **recipe ring** inside at 70 percent of its height and a rim tab showing the ingredient icon and the target numeral. Each scoop is a glossy enamel scoop with a numeral plate on its handle and one rim notch per cup it holds, so capacity is countable. Scoop bowl diameter is 56 + 18 x capacity px (1 cup 74 px, 2 cups 92, 3 cups 110, 5 cups 146); enamel by capacity: 1 candy pink, 2 mint, 3 cherry, 5 cocoa. Flour is white-blue `#F3F8FF` with soft grain; sugar in 1.3 is coarser, glittering, `#FFFFFF` with pale-pink shade.
Gestures: drag a scoop onto the barrel to fill it to the brim (a heap rises); in **1.1 only** she must swipe across the rim (a horizontal stroke of at least 36 px over the scoop) to level it, shown by a straight-edge blade icon on the rim; from 1.2 the barrel's leveller does it automatically as she lifts the scoop (250 ms). Drag a level scoop over the bowl: it tips and empties (0.5 s stream). Drag it over another scoop: it pours until the source is empty or the target is full; the exact amount is `min(source, free space)`. Drag a partly filled scoop onto the barrel: it tips back. **Tip out** (84 px, appears when the bowl holds flour) returns the bowl's flour to the barrel with a brush stroke. Overshoot is allowed and visible (heap above the ring) and mendable with Tip out. Sacks (5.1): three canvas sacks of capacity 8, 5, 3 (glossy cocoa, mint, cherry ties) each with a glass cutaway window showing flour level against a mark for every cup; drag one over another to pour; no barrel, no bowl; goal rings (gold) on the 4-cup mark of the big and middle sacks. Sacks are 150, 110 and 80 px wide.

**B. Recipe cards (steps, puzzle 2.1).** A strip of 7 numbered sockets (each 96 x 120 px) runs across the counter (landscape: one row at board y 12 to 28 percent; portrait: one row, 102 px pitch). Below it lies the tray of 7 enamel cards (shuffled once, fixed order stored in the data: oven, bake, knead, yeast, rise, flour, shape), each with a picture (a flame, a loaf in an oven, two hands, a yeast grain with a bubble, a risen dome, a flour sack, a hand shaping) and its label in Andika Bold 20 px. A mixing bowl stands at the left of the strip and shows the dough's state step by step (empty, yeast foam, dough, kneaded smooth, risen dome, shaped, baked loaf). The strip fills left to right. A card dropped on or near the strip goes to the first free socket (order is positional, so the target is "the strip"); it is accepted only when everything it needs is already on the strip, else it hops back with its tip. Only the **rightmost placed card** can be picked up again (tap it to hold it, then drop it back on the tray or on the strip); to change an earlier card she takes back the later ones one at a time, or presses Undo. Seven cards, so no scrolling.

**C. Warm shelves (puzzle 2.2).** A drawn kitchen wall in elevation fills the board: stove at left with a visible fire and a heat shimmer, six spots arranged in a loose arc (stove top, beside the stove, middle shelf, table, window sill with frost, larder door), the four dough bowls in a tray at the bottom. Dragging a bowl to a spot snaps it there; each occupied spot shows a small glass **thermometer** (mercury and the number in degrees, for example "36"). The spot values are in the data. Bowl states and their art in 6.7. A bowl moved away from a too-hot spot gets a fresh pinch of yeast (the mend animation) and its tired state clears.

**D. Time rods (puzzles 2.3, 2.4, 5.2).** The counter shows lanes as grooves with beat columns numbered 0 to T and a small brass **bell** at column T. Lanes: warm shelf (capacity 2, drawn as two sub-rows), oven (capacity 1), bench (capacity 1, puzzle 5.2 only; labelled "Hands"), each row 76 px high, so 5.2 needs 4 rows (304 px) plus a 40 px beat header, and fits every board. Each tray owns coloured rods lying in a rack on the left: rise (pink), bake (gold), glaze (mint), each exactly as long as its duration in beats (beat width = (lane area width - 72 px label column) / T: landscape 113 px in 2.3 and 90 px in 5.2, portrait 81 px and 65 px) and 72 px high; the rods of one tray are joined by a thin ribbon and carry the tray's picture. Drag a rod into its own lane (a rod can only go in the lane named on it) and it snaps to the nearest start beat. Rules: a stage starts at or after the end of the previous stage of the same tray; lane capacity is never exceeded in any beat; every stage ends at or before T. A rod released at an illegal beat slides to the nearest legal beat if one exists in that lane, else returns to the rack with its tip. When the last rod is placed validly the puzzle is solved and the **run** plays (3 s): a candle-lit marker sweeps the beats, the doughs rise and bake and glaze in order, and the bell rings softly at T.

**E. Knife and plates (share, puzzles 3.1, 3.3, 3.4, 3.5).** The items (loaf, rolls, pies, cake) sit on a wooden board at the centre-left of the counter; one plate per friend stands in a row (landscape, right side, two rows if more than four) or along the lower edge (portrait), each with the friend's face on a little flag and their name. Each plate sits on a small **balance pan with a needle** (control of error, 3.2). A big glossy **knife** lies at the board's edge; it is a held tool (tap it to hold it, or drag it). Cutting: **round items** (loaf, pie, cake) show four faint crease lines through their centre at 0, 45, 90 and 135 degrees, with a 72 px dot at each of the eight rim ends. **Drag** the knife across an item: the cut snaps to the nearest crease and always passes through the centre. **Tap-tap:** hold the knife, then tap one of the item's rim dots to cut along that crease. Two cuts at 90 degrees give quarters, at 45 degrees unequal wedges (the pans show it). A cut applies to the one item, to all of its pieces still lying in place. **Rolls** have no creases: touch a roll with the held knife (drop it on the roll, or tap the roll while holding it) and it chops into two equal halves; a half can be halved again, a quarter again once more, down to eighths of a roll. Tapping a roll without the knife just holds the roll if it is a piece on the board (whole rolls are pieces: they can be carried to plates). **Cake** (3.5) has two layers; a **Sideways** toggle button (84 px) turns the knife flat, and dragging across the cake's side slices every piece still in place into a top and a bottom layer. The cut counter (puzzle 3.5 only) is three little knife icons which dim as cuts are used; at zero, a further cut is refused with `limit` and Undo restores one. Pieces are dragged (or tapped then tapped on a plate) to plates; a piece can be moved from plate to plate and back to the board. Pieces left on the board when every plate is level trigger the tip "A piece is left on the board." The puzzle is solved when every piece is on a plate and every pan is level. Then the friends carry off their plates (glad poses, a gold glint), and the `done` line plays.
Piece sizes use 1/16 of an item as the unit: a sector between creases that are k x 45 degrees apart has `2k` units, a sideways cut halves a piece, a roll halved has 8 units. Equal share = total units / number of plates.

**F. Grid tray (puzzles 3.2, 4.4, 5.3).** A glossy shortbread (3.2) or tart (5.3) tray, W x H squares (squares 108 px in 4x4, 84 px in 6x6; on a 390 px phone 6x6 squares are 62 px, which is fine because they are not controls: a cut is a drag that snaps to the nearest grid line within 24 px, and a tap toggles the nearest segment), cherries drawn as glossy red jewels on their squares. She cuts by **dragging a finger along the grid lines**: the stroke snaps to the nearest lattice line and cuts the segments it crosses, each leaving a visible groove (a darker glossy channel); a tap on a grid-line segment toggles it (cuts it, or lifts the groove again). The tray's squares are grouped by flood fill across uncut edges; each connected group shows its **area number** in its middle, and its cherry count as small cherry icons (4.4 and 5.3 only). Solved when the number of groups equals the number of friends, every group has the same area, and (with cherries) every group holds exactly one cherry. Then the groups slide apart a few pixels, tint pastel, and the friends take them.

**G. Cookie cutters (puzzles 4.2, 4.5).** A rolled dough sheet (rounded glossy raw-dough squares on a grid, 84 px squares) with the cutters lying below as chunky metal outlines with a handle. Drag a cutter onto the sheet: it snaps to the grid by its first cell. While a cutter is held (or lying selected on the sheet) two 72 px buttons float beside it: **Turn** rotates it a quarter turn clockwise (150 ms) and **Flip** mirrors it. With tap-tap: tap the cutter (it is held), press Turn or Flip as often as she likes, tap the sheet to place it. A cutter that overlaps another or leaves the sheet cannot be placed. All dough covered = solved: the cutters press, lift away, and the shapes bake into glossy cookies. Shapes are polyominoes named in `solvers.mjs` (`I3`, `L3`, `P5`, `F5`, `U5`, `Y5`). A cutter placed on the sheet can be tapped to hold it again.

**H. Coins (puzzles 4.1, 4.3).** A shop counter with a till drawer. Coins are glossy discs whose size and rim notches show worth: 1 (small, pink-copper), 2 (medium, mint), 5 (large, cherry-gold), each with its numeral. *Exact mode* (4.1): the purse (open leather-look pouch, cocoa) lies bottom-left; the bun on a small plate has a price tag; drag coins onto the counter tray; the running total numeral shows beside the tag and the voice counts the total ("Five. Six."). When total equals price the bun is wrapped and the coins slide into the hanging jar. *Change mode* (4.3): the customer lays one 10-coin on the counter (animation); the bun costs 7; Audrey drags coins from the till into the customer's open hand; the running line reads the new total counting **up from the price** ("Eight. Ten.") and the puzzle is solved when price plus change equals what was paid. Coins can be tapped to return to their place. No coin is ever stored or kept: coins appear only inside these two puzzles.


---

## 4. The puzzles

21 designed puzzles in 5 chapters; every one has exact data, a stored solution, and has been checked by `docs/reference/verify.mjs` (BFS or exhaustive search, not just the stored solution). Difficulty 1 means "a four-year-old can"; 10 means "an adult stops and thinks for a few minutes". Each puzzle isolates one new idea. Within a chapter difficulty rises; across chapters it dips when a new material appears and the ceiling climbs: 5, 6, 8, 7, 10.

### 4.1 Rules of the eight puzzle types (the engine implements exactly these; the solvers in `solvers.mjs` are the reference)

**jugs** `{caps[], barrel, target | start+goal, stuff}`. State: `x[i]` cups in scoop *i* (0 to `caps[i]`), `b` cups in the bowl. Moves: `fill i` (barrel present, scoop becomes full), `bowl i` (scoop i empties into the bowl, `b += x[i]`), `empty i` (back to the barrel), `pour i j` (moves `min(x[i], caps[j]-x[j])`), and `tip` (bowl back to barrel, `b = 0`, never needed by a solution, always available). Solved when `b == target`. Without a barrel (`barrel:false`, 5.1) there are only `pour` moves, the start is `start`, and it is solved when the sacks equal `goal` (null entries are free). The solver forbids `b > target` only to keep the state space finite; the UI allows overshoot and mends it with Tip out, so **no dead end exists for barrel puzzles**; for 5.1 every one of the 16 reachable states can still reach the goal (checked), and Undo exists anyway.

**steps** `{trayOrder[], cards[{id,label,needs[]}]}`. State: ordered list of placed card ids. A card can be appended only if all its `needs` are already placed. Solved when all cards are placed. Any linear extension of the needs graph is a solution (6 in 2.1). Only the last card can be taken back (stack discipline); Undo does the same. `trayOrder` is the fixed, shuffled order in which the cards lie in the tray.

**shelves** `{slots[{id,label,temp}], bowls[{id,label,min,max}]}`. State: a map bowl to slot (one bowl per slot). Solved when every bowl sits in a slot whose `temp` is within `[min,max]` (degrees C). **Bowl state is defined for every temperature `T`** (it is a function of the spot, so moving a bowl always updates it). Yeast doughs (bread, buns, slow-rise): `T > 48` stopped; else `T < min - 10` asleep; `T < min` sluggish; `min <= T <= max` awake; `T > max` fast. Butter pastry: `T < 3` firm; `3 <= T <= max` firm; `max < T <= 24` soft; `T > 24` melting. Lines come from `TIPS.shelves`. Only a bowl in `stopped` can be mended: when it is moved to a spot that is not stopped, a fresh pinch of yeast falls in and its state simply follows the new spot. Examples with the data of 2.2: bread at 36 awake, at 29 awake, at 22 sluggish, at 11 or 5 asleep, at 52 stopped; slow-rise dough at 22 awake, at 29 or 36 fast, at 11 sluggish, at 5 asleep, at 52 stopped; pastry at 11 or 5 firm, at 22 soft, at 29 or 36 melting, at 52 melting.

**rods** `{T, lanes{name:capacity}, trays[{id,label,stages[{lane,dur}]}]}`. State: a start beat for each stage placed. Stage *k+1* of a tray starts at or after the end of stage *k*. For every beat `0..T-1` and every lane, the number of stages occupying it is at most the lane capacity. Every stage ends at or before `T`. Solved when every stage is placed validly. (Stages are solved by exhaustive search; counts below.)

**share** `{items[loaf|roll|pie|cake], plates[friend ids], strokes|null}`. Unit: 1/16 of one item. Piece ids: `item.sector` for a round item (sectors numbered clockwise from the first crease angle going round), `item.sector.t` and `item.sector.b` for top and bottom layers after a sideways cut, `item.k` for roll halves. A cut at crease *c* (c = 0, 1, 2, 3 for lines at 0, 45, 90, 135 degrees measured clockwise from 12 o'clock) splits every piece of that item still in place along that line. Solved when every piece lies on a plate and all plates hold `total units / plates` units. `strokes` limits the number of knife strokes (a sideways stroke counts as one stroke however many pieces it slices).

**tray** `{W,H,kids[],cherries[[x,y]]|null}`. State: the set of cut segments between neighbouring squares (cell index = `y*W + x`). Groups are connected components over uncut edges. Solved when there are exactly `kids.length` groups, all of area `W*H/kids.length`, and (when cherries exist) each group holds exactly one cherry.

**cutters** `{W,H,pieces[shape ids]}`. State: placed cutters with orientation and anchor. Solved when the placed cutters cover every square of the sheet exactly once. Each shape may be rotated in quarter turns and flipped.

**coins** exact `{price, purse[]}`: solved when the sum of the coins placed on the counter equals the price; change `{price, paid, till[]}`: solved when `price + sum(coins given) == paid`.

### 4.2 The list

Statistics below are computed, not guessed. "Ways" counts all shortest solutions for jugs, valid orders, placements or schedules for the others.

| id | type | d | title | the one new idea | solutions (verified) |
|---|---|---|---|---|---|
| 1.1 | jugs | 1 | Two Scoops | Scoop, level, tip: a level scoop is exact. | shortest 4 moves, 1 shortest way; dead ends: 0 |
| 1.2 | jugs | 2 | Two Sizes | Different scoops: the big one makes fewer trips. | shortest 6 moves, 15 shortest ways; dead ends: 0 |
| 1.3 | jugs | 4 | The Leftover | Pour scoop into scoop: what is left is a measure. | shortest 3 moves, 1 shortest way; dead ends: 0 |
| 1.4 | jugs | 5 | Exactly Four | Combine adding and the leftover trick. | shortest 7 moves, 9 shortest ways; dead ends: 0 |
| 2.1 | steps | 3 | The Recipe in Order | A recipe is a chain; some steps can move. | 6 valid orders |
| 2.2 | shelves | 4 | The Warm Corner | Yeast wakes in warmth, sleeps in cold, tires in heat. | 4 valid placements |
| 2.3 | rods | 5 | Out by the Bell | Time is a lane: rods show how long. Rise, then bake. | 9 valid schedules |
| 2.4 | rods | 6 | Just in Time | A tight bell: the oven must never sit idle. | 1 valid schedule |
| 3.1 | share | 2 | Half Each | Two equal halves: cut through the middle. | fewest cuts 1; 15 cut plans work |
| 3.2 | tray | 3 | Shortbread for Four | Equal does not mean alike: any four shapes of four squares. | 117 valid partitions |
| 3.3 | share | 5 | Six Rolls, Four Friends | Share what does not divide: a whole and a half each. | fewest cuts 2; 4077 cut plans work |
| 3.4 | share | 6 | Three Pies, Four Friends | A half and a quarter make three quarters. | fewest cuts 4; 3119 cut plans work |
| 3.5 | share | 8 | Eight Slices, Three Cuts | A cake is tall as well as wide: cut sideways. | fewest cuts 3; 2 cut plans work |
| 4.1 | coins | 3 | Counting Out | Make an exact price from coins of different worth. | coin sets: 5+2+1 |
| 4.2 | cutters | 4 | Cookie Cutters | Shapes fit together with no gaps (turn them). | 16 tilings (counting board reflections) |
| 4.3 | coins | 5 | Counting Up | Change: count up from the price to what they gave. | coin sets: 5+2+2, 5+2+1+1 |
| 4.4 | tray | 6 | A Cherry Each | Equal pieces AND one cherry each: shapes must bend around them. | 3 valid partitions |
| 4.5 | cutters | 7 | No Scraps | Odd shapes: place the awkward ones first. | 4 tilings (counting board reflections) |
| 5.1 | jugs | 7 | Half and Half | No barrel: pour only. Nothing is added or lost. | shortest 7 moves, 1 shortest way; dead ends: 0 of 16 reachable states |
| 5.2 | rods | 9 | The Long Evening | Three lanes, one pair of hands: find the bottleneck. | 1 valid schedule |
| 5.3 | tray | 10 | The Supper Tart | Six equal pieces around six cherries: long thin shapes are forced. | 1 valid partition |

#### Exact data and stored solution of every puzzle

**1.1 Two Scoops** (jugs, difficulty 1)

```json
{"caps":[1],"barrel":true,"target":2,"stuff":"flour"}
```
Stored solution:
```json
[["fill",0],["bowl",0],["fill",0],["bowl",0]]
```

**1.2 Two Sizes** (jugs, difficulty 2)

```json
{"caps":[1,3],"barrel":true,"target":7,"stuff":"flour"}
```
Stored solution:
```json
[["fill",0],["bowl",0],["fill",1],["bowl",1],["fill",1],["bowl",1]]
```

**1.3 The Leftover** (jugs, difficulty 4)

```json
{"caps":[2,3],"barrel":true,"target":1,"stuff":"sugar"}
```
Stored solution:
```json
[["fill",1],["pour",1,0],["bowl",1]]
```

**1.4 Exactly Four** (jugs, difficulty 5)

```json
{"caps":[3,5],"barrel":true,"target":4,"stuff":"flour"}
```
Stored solution:
```json
[["fill",0],["bowl",0],["fill",0],["pour",0,1],["fill",0],["pour",0,1],["bowl",0]]
```

**2.1 The Recipe in Order** (steps, difficulty 3)

```json
{"trayOrder":["oven","bake","knead","yeast","rise","flour","shape"],"cards":[{"id":"oven","label":"Warm the oven","needs":[]},{"id":"yeast","label":"Wake the yeast","needs":[]},{"id":"flour","label":"Stir in the flour","needs":["yeast"]},{"id":"knead","label":"Knead","needs":["flour"]},{"id":"rise","label":"Let it rise","needs":["knead"]},{"id":"shape","label":"Shape the loaf","needs":["rise"]},{"id":"bake","label":"Bake","needs":["shape","oven"]}]}
```
Stored solution:
```json
["oven","yeast","flour","knead","rise","shape","bake"]
```

**2.2 The Warm Corner** (shelves, difficulty 4)

```json
{"slots":[{"id":"stovetop","label":"Above the stove","temp":52},{"id":"bystove","label":"Beside the stove","temp":36},{"id":"middle","label":"Middle shelf","temp":29},{"id":"table","label":"The table","temp":22},{"id":"window","label":"By the window","temp":11},{"id":"larder","label":"The larder","temp":5}],"bowls":[{"id":"bread","label":"Bread dough","min":25,"max":38},{"id":"buns","label":"Bun dough","min":25,"max":38},{"id":"pastry","label":"Butter pastry","min":3,"max":14},{"id":"slow","label":"Slow-rise dough","min":18,"max":26}]}
```
Stored solution:
```json
{"bread":"bystove","buns":"middle","pastry":"window","slow":"table"}
```

**2.3 Out by the Bell** (rods, difficulty 5)

```json
{"T":8,"lanes":{"shelf":2,"oven":1},"trays":[{"id":"loaf","label":"Loaf","stages":[{"lane":"shelf","dur":3},{"lane":"oven","dur":3}]},{"id":"rolls","label":"Rolls","stages":[{"lane":"shelf","dur":2},{"lane":"oven","dur":2}]},{"id":"buns","label":"Buns","stages":[{"lane":"shelf","dur":1},{"lane":"oven","dur":2}]}]}
```
Stored solution:
```json
{"loaf":[0,3],"rolls":[1,6],"buns":[0,1]}
```

**2.4 Just in Time** (rods, difficulty 6)

```json
{"T":7,"lanes":{"shelf":2,"oven":1},"trays":[{"id":"loaf","label":"Loaf","stages":[{"lane":"shelf","dur":3},{"lane":"oven","dur":3}]},{"id":"rolls","label":"Rolls","stages":[{"lane":"shelf","dur":2},{"lane":"oven","dur":2}]},{"id":"buns","label":"Buns","stages":[{"lane":"shelf","dur":1},{"lane":"oven","dur":1}]}]}
```
Stored solution:
```json
{"loaf":[1,4],"rolls":[0,2],"buns":[0,1]}
```

**3.1 Half Each** (share, difficulty 2)

```json
{"items":["loaf"],"plates":["hugh","olivia"],"strokes":null}
```
Stored solution:
```json
{"cuts":1,"cutSpec":[{"item":0,"creases":[0],"side":false}],"assign":[["0.0"],["0.1"]]}
```

**3.2 Shortbread for Four** (tray, difficulty 3)

```json
{"W":4,"H":4,"kids":["mia","olivia","bella","hugh"],"cherries":null}
```
Stored solution:
```json
[[0,1,2,4],[3,6,7,11],[5,8,9,10],[12,13,14,15]]
```

**3.3 Six Rolls, Four Friends** (share, difficulty 5)

```json
{"items":["roll","roll","roll","roll","roll","roll"],"plates":["mia","bella","hugh","luke"],"strokes":null}
```
Stored solution:
```json
{"cuts":2,"cutSpec":[{"item":0,"halve":0},{"item":1,"halve":0},{"item":2,"halve":0},{"item":3,"halve":0},{"item":4,"halve":1},{"item":5,"halve":1}],"assign":[["0.0","4.0"],["1.0","4.1"],["2.0","5.0"],["3.0","5.1"]]}
```

**3.4 Three Pies, Four Friends** (share, difficulty 6)

```json
{"items":["pie","pie","pie"],"plates":["olivia","mia","bella","luke"],"strokes":null}
```
Stored solution:
```json
{"cuts":4,"cutSpec":[{"item":0,"creases":[0],"side":false},{"item":1,"creases":[0],"side":false},{"item":2,"creases":[0,2],"side":false}],"assign":[["0.0","2.0"],["0.1","2.1"],["1.0","2.2"],["1.1","2.3"]]}
```

**3.5 Eight Slices, Three Cuts** (share, difficulty 8)

```json
{"items":["cake"],"plates":["mommy","daddy","mia","olivia","bella","hugh","luke","audrey"],"strokes":3}
```
Stored solution:
```json
{"cuts":3,"cutSpec":[{"item":0,"creases":[0,2],"side":true}],"assign":[["0.0.t"],["0.0.b"],["0.1.t"],["0.1.b"],["0.2.t"],["0.2.b"],["0.3.t"],["0.3.b"]]}
```

**4.1 Counting Out** (coins, difficulty 3)

```json
{"mode":"exact","price":8,"purse":[5,5,2,1]}
```
Stored solution:
```json
"5+2+1"
```

**4.2 Cookie Cutters** (cutters, difficulty 4)

```json
{"W":4,"H":3,"pieces":["L3","L3","I3","I3"]}
```
Stored solution:
```json
[{"id":"L3","cells":[[0,0],[0,1],[1,1]]},{"id":"L3","cells":[[1,0],[2,0],[2,1]]},{"id":"I3","cells":[[3,0],[3,1],[3,2]]},{"id":"I3","cells":[[0,2],[1,2],[2,2]]}]
```

**4.3 Counting Up** (coins, difficulty 5)

```json
{"mode":"change","price":3,"paid":12,"till":[5,2,2,2,1,1]}
```
Stored solution:
```json
"5+2+2"
```

**4.4 A Cherry Each** (tray, difficulty 6)

```json
{"W":4,"H":4,"kids":["mia","olivia","hugh","luke"],"cherries":[[0,1],[2,0],[0,2],[1,2]]}
```
Stored solution:
```json
[[0,1,4,5],[2,3,6,7],[8,12,13,14],[9,10,11,15]]
```

**4.5 No Scraps** (cutters, difficulty 7)

```json
{"W":5,"H":4,"pieces":["P5","F5","U5","Y5"]}
```
Stored solution:
```json
[{"id":"P5","cells":[[0,0],[1,0],[0,1],[1,1],[0,2]]},{"id":"U5","cells":[[2,0],[3,0],[4,0],[2,1],[4,1]]},{"id":"F5","cells":[[3,1],[2,2],[3,2],[4,2],[4,3]]},{"id":"Y5","cells":[[1,2],[0,3],[1,3],[2,3],[3,3]]}]
```

**5.1 Half and Half** (jugs, difficulty 7)

```json
{"caps":[8,5,3],"barrel":false,"start":[8,0,0],"goal":[4,4,0],"stuff":"flour"}
```
Stored solution:
```json
[["pour",0,1],["pour",1,2],["pour",2,0],["pour",1,2],["pour",0,1],["pour",1,2],["pour",2,0]]
```

**5.2 The Long Evening** (rods, difficulty 9)

```json
{"T":10,"lanes":{"shelf":2,"oven":1,"bench":1},"trays":[{"id":"big","label":"Big loaf","stages":[{"lane":"shelf","dur":3},{"lane":"oven","dur":3},{"lane":"bench","dur":2}]},{"id":"sweet","label":"Sweet buns","stages":[{"lane":"shelf","dur":1},{"lane":"oven","dur":2},{"lane":"bench","dur":2}]},{"id":"braid","label":"Braid","stages":[{"lane":"shelf","dur":4},{"lane":"oven","dur":1},{"lane":"bench","dur":2}]},{"id":"tarts","label":"Little tarts","stages":[{"lane":"shelf","dur":1},{"lane":"oven","dur":1},{"lane":"bench","dur":2}]}]}
```
Stored solution:
```json
{"big":[2,5,8],"sweet":[1,2,4],"braid":[0,4,6],"tarts":[0,1,2]}
```

**5.3 The Supper Tart** (tray, difficulty 10)

```json
{"W":6,"H":6,"kids":["mommy","daddy","mia","olivia","bella","hugh"],"cherries":[[3,0],[2,2],[0,0],[0,2],[0,1],[2,3]]}
```
Stored solution:
```json
[[0,1,2,8,9,10],[3,4,5,11,17,23],[6,7,13,19,25,26],[12,18,24,30,31,32],[14,15,16,22,28,29],[20,21,27,33,34,35]]
```

Notation: share pieces (3.1, 3.3, 3.4, 3.5) are listed with the cut plan and, for each plate (in the order of the `plates` array), the piece ids it holds; tray and cutters solutions are lists of groups of cell indices (`y*W+x`) or placed shapes with absolute cells `[x,y]`; rods give start beats per stage in lane order (rise, bake, glaze); shelves give bowl to slot; steps give the order.

### 4.3 Why these puzzles are worth her time (design notes the engineer needs)

- **Chapter 1** teaches that a measure is a physical thing. 1.1 is one idea only (scoop, level, tip). 1.2 gives a choice (three trips instead of seven: 15 different shortest ways, all fine). 1.3 is the first moment of discovery: nothing is the right size, but **what is left in the three after filling the two is one**. 1.4 asks her to combine both ideas; nine different shortest solutions begin in two different ways (bowl a full three first, or build a leftover first).
- **Chapter 2.** 2.1 has six valid orders, so a recipe is a chain with some loose ends (warming the oven can float). 2.2 is a small science table: four placements are right, and the trap spots (above the stove, by the window for bread) teach by showing the dough sulk. 2.3 and 2.4 introduce time as a length: the rods are number rods in disguise. 2.3 has nine schedules and invites experiment; 2.4 has exactly one, and its tip ("keep the oven busy as early as it can be") is a real scheduling principle.
- **Chapter 3.** 3.1 and 3.2 isolate "equal": the first is the circle cut through the middle, the second is any four shapes of four squares (117 of them) and she sees that equal does not mean alike. 3.3 is the first non-divisible share (six rolls, four friends: one whole and a half each; only two rolls need cutting but 4 077 plans work, so a lazy halve-everything works too and she can then try to use fewer cuts). 3.4 makes "a half and a quarter" into "three quarters" with pie slices (fewest cuts 4, 3 119 plans work). 3.5 asks eight friends to share one cake with only three cuts, and gives the word for what she made (eighths); the only way is two cuts at right angles **and one sideways cut**, because a cake is tall as well as wide. Four vertical cuts would also make eight pieces, which is why the knife allows only three.
- **Chapter 4.** Coins are only counted, never kept. 4.2 is the first fitting puzzle (16 tilings, turning is the discovery). 4.3 shows "count up" as an honest shopkeeper's method. 4.4 is the first puzzle where equal is not enough: the cherries decide the shapes (three partitions, two pieces are fixed). 4.5 (difficulty 7) is a four-shape pentomino fill of a 5 x 4 sheet: one tiling up to reflection, found by putting the awkward shapes first.
- **Chapter 5.** 5.1 is the classical 8-5-3 pouring puzzle without a barrel; shortest solution seven pours, unique, and sixteen reachable states, so a persistent child can find it by wandering. **5.2 (difficulty 9)**: four trays, rise on the warm shelf, bake in the one oven, glaze at the bench with one pair of hands, bell at beat 10. The bench lane has 8 beats of glazing and only 10 beats to do it in, so glazing must begin by beat 2, and only the little tarts (rise 1, bake 1) can be ready by then; everything else follows from that. The schedule is unique. **5.3 (difficulty 10)**: a 6 x 6 tart for six friends, equal pieces of six squares, one cherry each. Three cherries stand in a column in the left edge and force three long thin pieces; there is exactly one partition. An adult will need a few minutes.
- **Replay and variation.** Replaying a puzzle from the recipe book uses the same data. When a puzzle has many solutions the game remembers the **last** one she found and offers **Another way?** after a solve.


### 4.4 Facts taught, and how each was checked

| Fact (as the game says or shows it) | Check |
|---|---|
| A level scoop is exact, a heaped one holds more | standard measuring practice (level with a straight edge) |
| Yeast is a living, single-celled fungus; it eats sugar and makes gas bubbles that lift dough | standard food science; the line says "alive, and tiny" and "makes bubbles" |
| Yeast wakes in warmth (the game's bread range is 25 to 38 degrees C), is slow in cold, works too fast above its range, and heat above about 50 to 55 degrees C stops it for good (the game says "stopped" only above 48 degrees) | baker's range for active dry yeast is roughly 25 to 35 degrees C; killed above about 55 degrees C; 52 degrees C over the stove is shown as stopped, and moving the bowl away adds a fresh pinch (mend) |
| Kneading makes dough stretchy | gluten development |
| A cool, slow rise gives richer flavour | slower fermentation develops more flavour compounds (common baking knowledge); stated only as "slow bread tastes richer" |
| Butter pastry is kept cool because butter melts when warm | standard pastry practice (shown at 3 to 14 degrees C) |
| Heat sets the crust and turns it golden | the loaf's colour change on baking; no temperatures are stated |
| Two halves make one whole; four quarters make one whole; a half and a quarter make three quarters | arithmetic: 1/2 + 1/4 = 3/4 |
| Equal parts are the same size, not always the same shape | area: shown by 117 different 4-square partitions of a 4 x 4 tray |
| A circle cut through its centre by two perpendicular lines gives four equal sectors; a sideways cut halves each piece | geometry; 3 cuts give 8 equal pieces in the layered cake |
| Count up from the price to give change | the shopkeeper's counting-on method: 7 to 10 is 3 |

### 4.5 Where the system lines are used

`sys.newGameAsk` on the confirm screen; `sys.pause` once per sitting (2.5); `sys.newPage` the first time a chapter's resting scene opens; `sys.kept` after Keep in the studio; `sys.freeFull` when the case is full; `sys.freeIntro`, `sys.windowIntro` and `sys.bookIntro` the first time that screen opens in a session; `sys.anotherWay` after solving a puzzle that has more than one solution (spoken once per session, then only the button remains); `sys.hint3` at hint rung 3.

---

## 5. What she builds, how it is kept and visited; free play

Three things persist and can be visited at any time from the title and from the resting scene: **the Window** (shop window plus the lit lane), **the Recipe book**, and **the cake shelf** of her free-play creations.

### 5.1 The Window

A night view from the lane: the bakery front with its big glowing display window, the lamp post with the supper-lantern hook, the snowy lane running away behind into the dusk, and **eight houses** along it whose windows light as bread is shared. Biscuit sits on a cushion in the window (idle, glad when something is added). This scene is also the **resting scene** that ends every chapter (with three equal buttons).

**Houses and lights.** From near to far: Mommy, Hugh (left side), Daddy, Olivia (right side), Bella, Luke (left, further), Mia (right, further), Tristan (at the top of the lane, alone on the hill, dark until the end). A house window turns from dark blue glass to warm gold (a 1.2 s fade plus a soft glow on the snow in front of it) as soon as that neighbour has been served by her choice or her mend. Tapping a house plays a small caption: the neighbour's name and, if lit, the first line of their `got` or `mend` vignette's character line (spoken in their voice, at most 12 words).

**What is in the display.** 12 slots on three shelves plus fixed spots; each item appears when its condition is met and never disappears.

| Item | Appears when | Where | Caption (spoken and shown on tap) |
|---|---|---|---|
| Plain Snow Loaf | chapter 1 done | top shelf, left | "The first loaf of the snow." |
| Slow-Rise Rolls | chapter 2 done | top shelf, centre-left | "Rolls that rose slowly." |
| Dawn Buns | chapter 3 done | top shelf, centre-right | "Buns for the whole lane." |
| Shaped Cookies | chapter 4 done | middle shelf, left | "Cookies cut with no scraps." |
| Supper Tart | chapter 5 done | middle shelf, centre | "Six equal pieces, one cherry each." |
| Old shop loaves (0 to 4) | migrated from v1 (section 8) | bottom shelf, right | "Loaves from the shop before." |
| Kept cakes (up to 4, newest first) | she keeps a cake | bottom shelf, left | "A cake you decorated." |
| Knitted bunting | Mommy served | across the window top | "Knitted bunting, from Mommy." |
| Hugh's drawing | Hugh served | taped to the glass, lower left | "A drawing of the bakery, from Hugh." |
| Pine wreath | Daddy served | on the door | "A pine wreath, from Daddy." |
| Paper snowflakes | Olivia served (chapter 2) | on the glass, upper right | "Paper snowflakes, from Olivia." |
| Jar of sugar stars | Bella served | middle shelf, right | "Sugar stars, from Bella." |
| Little red sled | Luke served | leaning by the door | "A little red sled, from Luke." |
| Paper lantern | Mia served | hanging, top right | "A paper lantern, from Mia." |
| Candle in a jar | Olivia served (chapter 4) | on the sill | "A candle for Tristan's step, from Olivia." |
| Tristan's lantern | path B of chapter 5 | on the lamp post, lit | "Tristan's lantern, shining at last." |

All captions are at most 12 words. A tap wobbles the object (scale 1.0 to 1.06 to 1.0, 300 ms), plays its caption as a ribbon line and speaks it with the narrator.

**Waiting neighbour.** If a chapter's choice has an unmended neighbour, that neighbour stands at the left edge of the window in the `waiting` pose with a loaf outline over their head; tap = mend vignette. After Tristan's window is dark and chapter 5 is finished, the **Carry a loaf to Tristan** button appears at the right.

**Resting-scene controls.** Three equal gumdrop buttons along the bottom (landscape: centred row, 220 x 84 each; portrait: a centred row of 3 at 224 x 84 or two rows if narrower than 740): *Stay and look*, *Next chapter* (shows the next chapter's name beneath), *Decorate*. *Stay and look* slides the three buttons off the bottom and leaves a single 72 px **ribbon handle** at bottom centre to bring them back; Home, Sound and Voice stay. After chapter 5 *Next chapter* is replaced by *Recipe book*. The window can also be opened from the title (**The window**), where the three buttons are replaced by Home only.

### 5.2 The Recipe book

An open book on the shop counter under a lamp, full-bleed (the counter, the lamp, the cat's tail, snow at the window behind). **Contents** spread: left page lists the chapters reached (with a tiny picture of each chapter's product), right page shows the current chapter. Each **chapter spread**: left page has the chapter product's name in Lobster Two (for example "Plain Snow Loaf"), its picture, and the chapter's `fact` lines; right page is a 2-column grid of **puzzle cards**.

A puzzle card (220 x 170 reference) holds: the puzzle title, a small **picture of her own solution** drawn by the thumbnail renderer for the puzzle type (below), and a line of measure ("3 cups of flour", "6 coins", "Out before the bell"). Reached but unsolved puzzles show an empty plate with a **Try** button. Solved puzzles show **Bake again** (72 px) which opens the puzzle fresh (the kept solution stays until she solves it again). Unreached puzzles and chapters are not shown at all. Page turning: 72 px arrows on both outer edges, or a horizontal swipe of more than 80 px; turning is a 350 ms slide with a soft shaded fold drawn on canvas. The book is never locked and never lists what is missing.

| Type | Thumbnail of her solution |
|---|---|
| jugs | the moves as a row of scoop icons and arrows (at most 11 moves, wrapping), final bowl with its numeral |
| steps | her strip of 7 card icons in order |
| shelves | the miniature wall with her bowls on their spots and thermometers |
| rods | the lane map with her rods in their lanes and beats, the bell at the end |
| share | the items with her crease lines, and the plates with the pieces on them |
| tray | the tray with her grooves and pastel-tinted groups, numbers shown |
| cutters | the sheet with her cutters in place, tinted |
| coins | the coins she used, in a row, with the sum |

### 5.3 Free play: the decorating studio

Available from the first second (title button **Decorate**, and from the resting scene). Scene: the pastry counter at night, a cake turntable under a hanging lamp, Biscuit watching from a stool, snowy window behind. **Step 1, pick a cake** (a shelf of four bases: round, tall round (two layers), square tray, cupcake; and three sponges: vanilla gold `#E9C57F`, cocoa `#6B3C25`, strawberry `#FF9EBC`). **Step 2, decorate** with the tool belt (each tool is a 84 px gumdrop with icon and word):

| Tool | Word | Behaviour |
|---|---|---|
| Glaze | Glaze | tap on the top: glossy glaze spreads from the tap over the top (1.2 s) and drips down the side in 4 to 7 drips of random length; colour = current icing colour; a second glaze covers the first |
| Pipe | Pipe | drag draws a line of glossy beads (spacing 0.6 x width); three widths (small 6, medium 10, large 16 px at the reference size) |
| Rosette | Rosette | tap stamps a 12-petal piped swirl (diameter 56 px) |
| Dots | Dots | tap stamps one bead (diameter 14 px) |
| Sprinkles | Sprinkles | drag scatters 4 to 6 sprinkles per 40 px of travel in five colours at random angles |
| Toppers | Toppers | choose from a shelf of eight (cherry, star, candle with a flickering flame, mint leaf, sugar snowflake, heart, bell, little pine tree), tap to place, drag a placed topper to move it, drag it off the cake to remove it |

Icing colours (six swatches, 72 px): candy pink, mint, cherry, cocoa, **cream** (cream is the colour of icing and whipped cream wherever they are drawn, never of a panel, page or button), blueberry `#5E8FE0`. Dragging the turntable's rim (the ring around the cake plate) turns the cake in either direction with inertia; decorations live in cake space (angle, radius or height, surface = top or side) so they turn with it. **Undo** is unlimited; **Clear** is one undoable step. **Keep** saves the cake to **My cakes** (the pastry display case, a screen of 24 slots, newest first; tapping a cake reopens it for editing; Keep then updates it). At 24 the new cake asks "Which cake does this replace?" by showing the case with the line `sys.freeFull` ("The case is full. Pick one to replace."); the replaced cake is not deleted until she picks. The newest four kept cakes are shown in the window.

Persistence: each kept cake is a compact list of operations (section 8) and a thumbnail is regenerated from it on load. The draft in progress is saved after every operation, so a reload restores the unfinished cake. No tool has a limit except the sanity clamps in the save sanitiser (at most 160 operations per cake, 80 points per stroke).

### 5.4 The flow (screen map)

```
title --Begin--> opening (4 panels) --> chapter beats --> puzzle strip --> puzzle ... --> bake --> choice --> [mend] --> rest (window)
title --Continue--> wherever she was (a puzzle is restored mid-way)
title --Decorate--> studio <--> My cakes          title --The window--> window (no chapter buttons)
title --Recipe book--> book --Bake again--> puzzle (ends back in the book)
rest --Next chapter--> chapter beats ...          rest --Decorate--> studio
title --Grown-ups (corner or long-press)--> note    title --New game--> confirm (picture + voice, asks once) --> title
Back (every screen but the title) --> the screen it was opened from (see below)
Home (every screen) --> onHome(), which leaves the game for the hub
```

The **puzzle strip** is a row of round gumdrops (72 px, 12 px apart) placed as the screen rows in 3.4 say (landscape: centred in the bottom row; portrait: centred in the top row; at most five fit, about 408 px; not shown on a 390 px phone, where the Recipe book is the way back), one per puzzle of the chapter reached so far (solved: filled with its product icon; current: ringed in gold; not yet reached: not shown). She may open any solved puzzle or the next one. Chapters are entered only through the story, the book, or Continue.

**Back.** Every screen except the title has **Back** (72 px, right of Home). Story screens (opening, beats, puzzles entered from the story, bake, choice, mend, resting scene) go back to the **title**: nothing is lost, because every action is saved and **Continue** returns to exactly that point (a half-done puzzle comes back as it was). Screens she opened herself (Window, Recipe book, Decorate, My cakes, Grown-ups, the New game question, and a puzzle opened with *Bake again*) go back to the screen they were opened from, kept as a one-level "came from" value (title, resting scene or book). Home never goes through Back: it calls `onHome` and leaves.

**Continue** shows where she was (for example "Chapter 2: Slow and Warm", or "Puzzle 2.2" if a puzzle is half-done) next to a small round glass thumbnail of the chapter's scene. A save with no story progress shows **Begin**. **New game** asks once, with a picture (a closing book beside sleeping Biscuit), voice `sys.newGameAsk` and two buttons *Start over* / *Keep my story*; starting over clears story, solutions, window and book but **keeps kept cakes**.

---

## 6. Art spec

**The look in one sentence.** Glossy confectionery under blue snow: every object is a piece of sugar-glazed, jelly-bright candy with a soft volume, a crisp white highlight and a warm bounce light, standing in a deep-blue winter night or dawn that is lit by amber windows, lamps, fire and lanterns.

Five rules that keep it this game and not another: (1) **Gloss**: every solid shape has a gradient body, an inner shadow, a soft specular and one crisp specular; nothing is flat. (2) **Cold ground, warm light**: snow and sky are blue and violet; warmth comes only from windows, fire, lamps and lanterns, and it spills on the snow as an orange glow. (3) **Cream is for cream**: cream (`#FFF3DC`) is the colour of icing, whipped cream and piping and nothing else; panels, pages, buttons and backgrounds are never cream, beige or raw wood (counters, barrels and frames are glossy cocoa); whites are cool snow-white `#E8F3FF`. (4) **No outlines**: shapes are defined by value and light, never by a dark stroke (the single exception: the lettering of the sign has a cherry-dark edge). (5) **Frames are icing**: borders are piped icing scallops and beads, ribbons are frosted glass.

### 6.1 Palette (exact hexes; use these and nothing else)

| Role | Name | Light | Base | Deep | Shadow |
|---|---|---|---|---|---|
| Night and snow | ink / midnight | `#25407E` | `#14244F` | `#0C1633` | `#070D22` |
| Snow | blue snow | `#E8F3FF` (snow-white) | `#BFD9F5` | `#7FA6DE` | `#3E67AE` |
| Warm light | window gold | `#FFE3A8` | `#FFC46B` | `#FF9E3F` | `#F27A2A` |
| Candy pink | pink | `#FFD0E2` | `#FF86B3` | `#E5508A` | `#9E2A5C` |
| Mint | mint | `#BFF5E0` | `#7BE0BC` | `#2FB38F` | `#17705D` |
| Cherry | cherry | `#FF7A92` | `#D81E4B` | `#8E1033` | `#4A0A1C` |
| Cocoa | cocoa | `#A86A45` | `#6B3C25` | `#3E2014` | `#22100A` |
| Cream (icing only) | cream | `#FFFFFF` | `#FFF3DC` | `#F2D9A8` | `#D9B677` |
| Bread | wheat / crust | `#F4B866` (crust light), `#F4D9A3` (crumb) | `#D98F3B` | `#A5571E` | `#8A4417` |
| Blueberry glaze | berry | `#9CB8F0` | `#5E8FE0` | `#3A5FB0` | `#223A7A` |
| Flour | flour | `#FFFFFF` | `#F3F8FF` | `#C8D8EE` | `#9CB8E0` |

Per-scene sky and light kits:

| Scene | Sky (top, mid, horizon) | Key light | Shadow colour | Snow tint | Falling snow |
|---|---|---|---|---|---|
| Title, Window, Studio | `#0C1633`, `#1E3470`, `#4A74B8` | window gold `#FFC46B` from the shop | `#0A1230` | `#7FA6DE` | 110 flakes |
| Ch 1 kitchen, dusk | `#2B3F86`, `#6C7DC4`, `#F2A27C` | lamp `#FFB35C` (interior), low peach sky | `#2A2F6B` | `#8FB0E6` | 60 flakes, slow |
| Ch 2 oven room, night | `#0C1633`, `#14244F`, `#25407E` | fire `#FF7A2A` flickering | `#070D22` | `#5E86C8` | 160 flakes, large |
| Ch 3 shop front, dawn | `#3E67AE`, `#9DB6E8`, `#FFB3A8` | low sun `#FFC9A0` from the right | long blue `#3B5CA8` | `#BFD9F5` | none; steam and frost glints |
| Ch 4 lane stall, afternoon | `#6E8FD8`, `#C9A6E6`, `#FFC2A0` | low sun `#FFB070` from the left | long violet `#5B49A3` | `#C9D4F5` | 30 flakes, sparkle |
| Ch 5 lane, night supper | `#070D22`, `#14244F`, `#1F2F6B` | lanterns pink/mint/gold | `#0C1633` | `#7FA6DE` | 70 flakes, gentle |

**Light model.** Each scene has one key direction. Every solid object gets: a body gradient lit from the key (`light` at 30 percent across, 25 percent down for a key from the upper left), an inner shadow on the far side, a **bounce** crescent along the lower edge in the snow colour for outdoor scenes (`rgba(127,166,222,.35)`) or the key's warm colour for interior scenes, and a contact shadow in the scene's shadow colour (never black) offset away from the key, with blur proportional to the object's height above its surface.

### 6.2 Fonts

Two families, Latin subset only, bundled OFL, same-origin, fetched with `npm pack` in a temporary folder (never added as a dependency):

| Use | Family | Package | Files to copy to `public/fonts/` |
|---|---|---|---|
| Display: title, chapter names, big labels (28 px and up), gumdrop buttons | **Lobster Two** 700 | `@fontsource/lobster-two` 5.3.1 | `lobster-two-latin-700-normal.woff2` (47 592 bytes) |
| Body: ribbon lines, captions, hints, numerals on pieces, the grown-ups note | **Andika** 400 and 700 | `@fontsource/andika` 5.3.1 | `andika-latin-400-normal.woff2` (19 208 bytes), `andika-latin-700-normal.woff2` (19 472 bytes) |

Licence texts: copy each package's `LICENSE` to `public/fonts/OFL-Lobster-Two.txt` and `public/fonts/OFL-Andika.txt`. Delete `public/fonts/fredoka-700.woff2` and `public/fonts/OFL.txt` (the Fredoka licence). In `public/sw.js` replace the single REQUIRED entry `'/fonts/fredoka-700.woff2'` with the three new paths; replace the `@font-face` in `src/style.css` with three (`font-display: swap`, family names `"Lobster Two"` and `Andika`). After `npm run build`, every REQUIRED path must exist in `dist/` (the gate's offline check fails silently otherwise). Canvas text must wait for `document.fonts.load('700 30px "Lobster Two"')` and `document.fonts.load('700 20px Andika')` before drawing labels. Fractions are never typed as unicode (the Latin subset has no eighths): draw `n` over `d` as a stacked pair in Andika 700.

| Style | Font | Size (reference px) | Colour |
|---|---|---|---|
| Title sign | Lobster Two 700 | 96 landscape, 84 portrait | candy pink `#FFB3CF` fill, cherry `#8E1033` 6 px edge, soft cream drop highlight |
| Chapter card | Lobster Two 700 | 72 | piped cream `#FFF3DC` (it is icing) with pink shadow |
| Gumdrop button label | Lobster Two 700 | 34 (84 px button), 28 (72 px) | snow-white `#E8F3FF` with a 2 px shadow in the button's deep colour (never cream) |
| Ribbon line | Andika 700 | 28 landscape, 26 portrait, 20 phone | `#E8F3FF` on frosted glass |
| Captions and tips | Andika 400 | 22 | `#E8F3FF` |
| Numerals on pieces | Andika 700 | 30 to 44 | `#FFFFFF` with a deep-colour shadow |
| Grown-ups note | Andika 400 | 22, line height 1.45 | `#E8F3FF` on a frosted panel |

### 6.3 Rendering technique (concrete recipes)

**Architecture.** Each full-bleed scene is built from **three canvases and the DOM**, stacked in a `div.scene` that fills the viewport:
1. `bg` canvas: the **baked static background** (sky, hills, houses, building, snow, glow). Drawn once on entering the scene, at device pixel ratio capped at 2 and at most 2.4 megapixels (`scale = min(2, dpr, sqrt(2.4e6/(W*H)))`); redrawn on resize and orientation change (debounced 150 ms). Budget: under 250 ms on an iPad Air 2020 (draw layers at most 12 and avoid per-pixel loops over the whole canvas). Keep the last two baked scenes in memory (keyed `scene|W|H|dpr`).
2. `fx` canvas: the **animated overlay** (falling snow, window flicker, fire flicker, steam, drifting gold sparkles), cleared and redrawn each frame with at most 250 particles. 60 fps requestAnimationFrame via `loop()` from `src/kit/motion.js` (already caps a frame at 1/30 s). It pauses when `document.hidden`; with `prefers-reduced-motion: reduce` it draws one static frame of snow dots and no flicker.
3. `fg` canvas (optional per scene): foreground snow bank and any foreground prop that must overlap pieces.
4. The **DOM** layer: pieces and buttons. Pieces are `<canvas>` or inline `<svg>` sprites (canvas sprites baked once per size) moved with `transform: translate3d()` only. **No CSS `filter`, `backdrop-filter`, `box-shadow` blur larger than 12 px, or SVG filters on live elements** (they stall iPad Safari). The only blurs are baked into canvases at draw time.

**The candy primitive (reference implementation, verified in WebKit and Chrome).** Everything glossy in the game is made with this one function and its helpers; copy it into `src/games/bakery/art/candy.js`:

```js
// Inner shadow: darkens the inside of `path` along the side away from the light.
export function innerShadow(g, path, color, blur, ox, oy) {
  g.save(); g.clip(path);
  g.shadowColor = color; g.shadowBlur = blur; g.shadowOffsetX = ox; g.shadowOffsetY = oy;
  const big = new Path2D(); big.rect(-4000, -4000, 9000, 9000); big.addPath(path);
  g.fillStyle = '#000'; g.fill(big, 'evenodd'); g.restore();
}
// A glossy solid. bx,by = centre of the lit gradient, br = radius of the object.
export function candy(g, path, { light, base, dark, rim = 'rgba(255,200,140,.45)', bx, by, br, gloss = 1 }) {
  g.save();
  const rg = g.createRadialGradient(bx - br * 0.3, by - br * 0.4, br * 0.1, bx, by, br * 1.2);
  rg.addColorStop(0, light); rg.addColorStop(0.45, base); rg.addColorStop(1, dark);
  g.fillStyle = rg; g.fill(path);
  innerShadow(g, path, dark, br * 0.35, br * 0.08, br * 0.14);          // far-side depth
  g.save(); g.clip(path); g.strokeStyle = rim; g.lineWidth = br * 0.12;  // bounce crescent
  g.translate(0, -br * 0.05); g.stroke(path); g.restore();
  g.save(); g.clip(path);                                                // soft specular
  const sg = g.createRadialGradient(bx - br * 0.35, by - br * 0.45, 0, bx - br * 0.35, by - br * 0.45, br * 0.55);
  sg.addColorStop(0, `rgba(255,255,255,${0.75 * gloss})`); sg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sg; g.fillRect(bx - br * 2, by - br * 2, br * 4, br * 4); g.restore();
  g.restore();
}
// The crisp highlight: call once or twice per object, after candy().
export function spec(g, x, y, w, h, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = 'rgba(255,255,255,.92)';
  g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, 7); g.fill(); g.restore();
}
```

Recipes built on it (all colours from 6.1):
- **Gumdrop button**: pill (`roundRect(x,y,w,h,h/2)`), contact shadow `rgba(8,16,40,.4)` offset (3, 0.12h), `candy` with the role colours, a gloss bar (`roundRect(x+0.35h, y+0.1h, w-0.7h, 0.2h)` filled `rgba(255,255,255,.5)`), label in Lobster Two 700 at `0.4h` with a 2 px tinted shadow. Roles: primary pink (`#FFD0E2/#FF86B3/#E5508A` deep `#9E2A5C` shadow), secondary mint, tertiary berry, home/utility cherry. Round icon buttons (72 px) are the same recipe with `h = w` and a white pictogram.
- **Glaze with drips** (cake tops, buns, cookies): a cap path from the left edge over the top to the right edge, then a lower border made of 4 to 7 rounded drips of random length 0.1 to 0.5 radius (`bezierCurveTo` pairs) with 2 to 4 px of random jitter; `candy` with the glaze colours; two `spec` highlights and a faint inner reflection stripe following the dome.
- **Bread**: `candy` with `#F4B866/#D98F3B/#8A4417`; add speckle (60 to 120 dots of `rgba(138,68,23,.35)`, 0.6 to 1.4 px, random inside the clip) for crust; scoring cuts are three short curves of `#F4D9A3` at 0.6 alpha with an inner shadow.
- **Warm window glow (never `lighter` on snow, it washes out to white)**: draw a radial gradient with `source-over`: stops `rgba(255,160,70,.55)` at 0, `rgba(255,160,70,0)` at radius 0.35 W for the spill on snow; around each lit window draw a second radial at radius 2.6 x the window width with `rgba(255,174,75,.5)` to 0. Only a tiny core directly behind the glass may use `globalCompositeOperation = 'lighter'`, with `rgba(120,52,10,.6)`.
- **Snow ground**: three vertical bands of linear gradient (`#BFD9F5` near the horizon, `#7FA6DE` mid, `#3E67AE` near the viewer), clipped to a path with a soft wavy top edge (sum of two sines plus random wobble); add 8 to 14 long blue shadow shapes (ellipses 0.25 to 0.6 W wide, 0.03 W tall, `rgba(30,60,140,.35)`, with a 12 px blur drawn by two-pass scaled copies, below) and 200 to 300 one-pixel glints (`rgba(255,255,255,0.2..0.9)`, 1.4 px). Footprints are pairs of small ellipses with an inner shadow.
- **Frosted glass** (line ribbon, panels, the grown-ups note, book margins): copy the background region under the panel to a canvas at 1/10 size, then to a canvas at 1/20, draw it back up with `imageSmoothingQuality = 'high'` (this is a cheap blur that works in Safari, which lacks reliable `ctx.filter`), fill `rgba(20,36,79,.5)`, overlay a 64 x 64 tile of monochrome noise (`alpha 16/255`) as a repeating pattern, and stroke the border `rgba(232,243,255,.7)` 2.5 px. The panel is baked once per size and cached.
- **Piped icing frame**: beads of cream (`candy` with `#FFFFFF/#FFF3DC/#E2C48C`, `rim` transparent, `gloss .9`) of radius 15 spaced 34 px along a path; scallops are arcs of beads. Used for the title sign, the chapter card, the book, and the Window's glass edge.
- **Snow-fall particles**: two layers (far: radius 0.8 to 1.6, alpha 0.35 to 0.6, speed 14 to 26 px/s; near: radius 1.8 to 3.4, alpha 0.6 to 0.95, speed 40 to 75 px/s), horizontal drift `sin(t*0.4 + phase) * 14 px/s` and a wind term that changes every 8 to 14 s; wrap at the edges. Counts per scene in 6.1.
- **Fire flicker**: a radial glow whose radius and alpha follow `0.9 + 0.1 * noise(t * 7)` where `noise` is the sum of three sines at incommensurate frequencies, plus 6 to 12 ember particles rising 30 to 60 px with a slight sideways wobble. Window flicker is the same at 0.35 amplitude of 0.04 and a frequency below 0.7 Hz.
- **Steam and warm breath**: 3 to 5 translucent ribbons (white `rgba(255,255,255,.22)`, width 18 px) that rise 80 to 120 px along a sine path while widening and fading over 2.4 s.
- **Gold sparkles** (solve moment): up to 20 four-point stars (two thin rhombi), `#FFE3A8`, 6 to 14 px, rising 60 to 110 px over 2 s with a 0.4 s fade in and a 1.2 s fade out.
- **Grain**: a single 64 x 64 noise tile, used at alpha 4 to 6 percent over every baked scene (so large gradients do not band on the iPad) and at 16/255 inside frosted glass.

### 6.4 Composition of every scene (landscape 1024 x 768 and portrait 768 x 1024)

Legend: `~` snow, `*` falling snow, `[ ]` the board (the working surface of the scene, drawn as part of it), `(M)` moon, `#` building, `{}` lit window, `@` character, `<>` UI. Layers back to front: sky, far hills, lane and houses, main building or interior, mid-ground props, characters, board and pieces, foreground snow or counter lip, fx canvas, UI. Characters and the moon are never covered by UI.

**Title** (landscape). Moon top-left, the bakery large right of centre, a long lane of small lit houses climbing to the dark hill at the far top-left; Audrey (glad, waving) and Biscuit at the lit door; the buttons stand on the calm snow at the bottom left.
```
(M)  . *  .  *   .   *   .  *   . *
 . house   .  _hill (Tristan, dark)    ___ chimney smoke
   {}{}  {}   ___    . ~~~          |  [ Audrey's Bakery ] sign, lit
  ~~~~~~~~ lane ~~~~~~~~~~~     |#######|
<Begin / Continue>  ~~~~~~~~~~   {big arched window}  #door{@ Audrey, Biscuit}
<Decorate> <Window>  ~~~ footprints lead to door ~~~~~~~~~~
<New game> <Book>   ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ [?] Grown-ups (corner, 64px)
```
Portrait: sky and moon top-left (y 0 to 22 percent), the lane's far houses (22 to 34), the bakery centred and wide (34 to 66 percent, sign at 36 to 44, big window 46 to 58, Audrey and Biscuit on the step), foreground snow (66 to 100 percent) with Begin/Continue as a 240 x 84 button at y 74 percent and a row of three 84 px round-ish gumdrops (Decorate, The window, Recipe book) at y 88 percent; New game is a small 64 px text-and-icon button at the bottom-left, the Grown-ups note a 64 px button at the top-right under Sound.

**Opening panels** (4). Each is a full-bleed illustration with the line on the ribbon at the bottom (landscape) or top (portrait). (1) the whole lane under falling snow, every window dark but the bakery's; (2) close up of a drift pressed against a door, a tiny plough far away with a headlight; (3) inside the bakery, Audrey lighting the brick oven, fire glow on her face (thinking-then-glad), flour barrel behind; (4) Biscuit asleep on the flour sack, Audrey tying her apron, window frosted. Panel transitions are the breath-on-glass wipe (6.8).

**Chapter 1: kitchen at dusk** (board A: scoops).
```
 window: dusk sky peach to violet, snow*falling, lamp post {} outside   Mommy+Hugh at the hatch (right, glad/waiting)
 shelf of jars, hanging whisks (mid), Biscuit on the sack (left)
 [ barrel ]     [ bowl ]            [ scoop rack ]       <- board = long counter top, glossy cocoa, lamp pool on it
 counter lip foreground, blue-dark; <Undo><Again>                 <Hint>
```
Portrait: window and hatch with Mommy and Hugh in the top 30 percent, shelf and Biscuit 30 to 40, board 42 to 90, controls at the bottom.

**Chapter 2: oven room at night** (boards B cards, C shelves, D rods).
```
 big brick oven left (fire glow, orange spill on floor)    window right: heavy snow, frost on the panes
 Daddy at the door with the sled (waiting/tired)    hanging copper pans, flour sacks
 [ strip of sockets / kitchen wall with six spots / lanes and beat columns ]   board over a long floury table lit by fire
 stone floor with warm spill; <Undo><Again>   <Hint>
```
Portrait: oven top-left filling the upper third, window top-right, Daddy/Olivia at the door, board 40 to 88 percent.

**Chapter 3: shop front at dawn** (boards E share, F tray).
```
 big shop window left with the queue outside beyond the glass: Bella, Luke, Mia, Olivia, Hugh small figures in line in pink dawn light, long blue shadows
 [ chopping board with items ]            [ plates in a row on balance pans ]   <- counter, glossy, warm lamp + pink dawn from window
 bread baskets on the counter's front; <Undo><Again> <Sideways (3.5)>   <Hint>
```
Portrait: the window with the queue across the top 28 percent; items on the board at y 34 to 58 percent; plates in a row of 4 (two rows of 4 for eight) at 60 to 88 percent.

**Chapter 4: lane stall, late afternoon** (boards G cutters, F tray, H coins).
```
 violet-pink sky, low sun left, long violet shadows across the snow; lane with houses, Mia's lantern table far right, lamp post with the hanging jar
 striped canopy over the stall (pink and mint stripes, glaze-shiny) ; Hugh/Luke/Mia/Olivia at the counter edge
 [ stall counter = board ]  coin purse bottom-left, till drawer right
 foreground snow bank; <Undo><Again>   <Hint>
```
Portrait: sky and lane top 35 percent, canopy 28 to 40, board 42 to 90.

**Chapter 5: the lane at night, supper** (boards A sacks, D rods, F tray).
```
 star-filled sky, big moon right, strings of lanterns (pink, mint, gold) across the lane, long supper table in the snow far side with the lane's people (Mommy, Daddy, Mia, Olivia, Bella, Hugh, Luke) seated in glad poses
 Tristan's hill, window dark, at the far top-left
 [ the baking table in the foreground, warm lanterns, the bakery oven door open glowing right ]
 <Undo><Again>   <Hint>
```
Portrait: sky and Tristan's hill top 20 percent, the supper table and lanterns 20 to 45, the board 47 to 90.

**The Window (resting scene).**
```
 deep night sky, stars, (M); the lane runs away behind the shop between 8 houses (4 each side, receding), lit/dark windows, gold glow on the snow below each lit one
 foreground: the bakery's big window from the street: arched glass frame piped in icing; display shelves (3) with her products and gifts, Biscuit on a cushion bottom-right
 lamp post with the supper lantern hook at the right edge; bunting across the top; waiting neighbour at the left edge
 <Stay and look><Next chapter><Decorate> along the bottom, 3 equal gumdrops
```
Portrait: sky and lane top 38 percent (houses smaller, a longer lane), window 36 to 78 percent, buttons in a row at 86 percent.

**Recipe book.** An open book on the counter (cocoa-glossy counter, lamp pool, a candle, Biscuit's tail at the edge, a window with falling snow behind at the top). Pages are cool snow-white paper `#E8F3FF` with a faint blue grain, ruled with fine `#BFD9F5` lines, headings in cherry `#8E1033` Lobster Two, text in cocoa-deep Andika `#3E2014` (the only place cocoa text is used), edges of the pages are a visible stack. A piped-icing page-turn arrow on each outer edge. Portrait: the spread becomes a single page at a time (left and right pages stack vertically as page 1 and page 2 with an arrow between).

**Decorating studio.** The pastry counter at night; the turntable (cake plate, 360 px wide in landscape) centred-left; a hanging lamp with a warm pool; the tool belt as a vertical strip of 84 px gumdrops on the right (landscape) or a bottom row (portrait); icing swatches above it; toppers shelf drawn as a small glass shelf; Biscuit on a stool upper-left; snow outside the window upper-right. **My cakes**: a glass pastry display case (3 shelves, 8 slots per shelf), cakes at 100 px.

**Overlays.** New-game confirm: the title scene dims (`rgba(7,13,34,.55)`), a frosted panel with a piped icing border, 560 x 340: the book closing beside sleeping Biscuit (picture), the spoken line, and two 84 px buttons. Grown-ups note: a frosted panel 640 x 560 over the title with a close button (72 px) top-right of the panel. Chapter card: the new scene fades in and the chapter number and name are piped in cream icing (stroke-draw animation 1.4 s) at the vertical third, then fade after 2.4 s; reduced motion: simple fade.

### 6.5 Characters (glossy fondant figurines)

Every person is a **fondant figurine**: a bell-shaped coat, a big glossy head, stubby capsule arms with real hands, small boots, drawn with `candy()` in code (no peg dolls, no outlines). Proportions for a figure of height `H`: head diameter `0.36H` (slightly wider than tall), coat `0.40H` (a bell narrowing to the shoulders), boots and trousers `0.16H`, arms `0.30H` long and `0.075H` thick, hands `0.085H` (mittens as rounded ovals with a thumb; Luke's bare hands as small skin-coloured candy mitts with four fingertip bumps in the `waiting` pose). Heights: Audrey and the children `H = 1.0` (about 190 px in puzzle scenes, 300 px on the title and in vignettes), Hugh 0.86, Olivia 0.92, Luke and Mia 1.05, Bella 1.02, Tristan 1.0, grown-ups (Mommy, Daddy) 1.38. **Skin** is `SKIN` from `src/cast.js` (`#F2D0B1`) with `candy` ramp `#FFE6CF / #F2D0B1 / #C9946F`. **Hair** colours come from `CAST[id].hair`, each drawn with `candy` (light = hair lightened 25 percent, dark = hair darkened 35 percent), `gloss 1.2`, and shaped by `CAST[id].style`: ponytail (Audrey: a swinging tail on her right side with a mint ribbon), long (Mommy, Mia, Bella: past the shoulders, parted, with a lit streak), bun (Olivia: a glossy knot on top), short (Daddy, Hugh, Tristan: a cap of hair with a cowlick), swept (Luke: a quiff).

**Face.** Eyes are tall glossy ovals (`0.06H x 0.08H`, `#3B1D14`) each with a large and a small white highlight; happy eyes are upturned arcs; blink every 3 to 6 s (random) for 110 ms; pupils follow the pointer within 3 px. Brows are thin arcs in the hair colour. Cheeks are `rgba(255,110,140,.45)` blush ellipses. Mouths: small smile, open smile (glad), small "o" (thinking, surprise), flat (waiting), tiny frown never (nobody is ever shown unhappy, only patient, cold or thoughtful).

**Poses (all characters; one skeleton with per-pose angles, interpolated over 280 ms):**

| Pose | Description | Motion while held |
|---|---|---|
| `idle` | arms down, weight on both feet, calm smile | body scale 1 +/- 0.012 at 0.25 Hz (breath), sway 1.5 px |
| `glad` | arms lifted forward-up, open smile, happy-arc eyes | two small hops of 8 px, then settle |
| `thinking` | one hand to the chin, head tilted 8 degrees, eyes up-left, small "o" | slow head tilt oscillation 0.15 Hz |
| `waiting` | hands folded or hugging own arms, small flat smile, feet shuffle | Hugh and Luke (cold) shiver 1 px at 9 Hz; others patient breathing |
| `carry` | both arms forward holding a loaf, tray or lantern | walking bob of 6 px when moving |
| `point` | one arm extended toward a target, other on hip | arm settles with a 6 degree overshoot |
| `work` (Audrey only) | leaning forward, both hands on the board, tongue-tip concentration | none |

Secondary motion by springs (stiffness 40, damping 7): scarf tails, bobble and pom-pom, ponytail, bell on Biscuit's collar, the hem of coats. Reduced motion turns springs off (poses still switch).

**Costumes by person** (palette from 6.1): Audrey candy-pink apron with a cherry-piped hem over a mint sweater, snow-white paper hat (tilted), mint mittens outdoors. Mommy mint coat, cherry scarf, pink bobble hat. Daddy cocoa duffel coat, mint-and-pink striped scarf, a blue-berry beanie, shovel. Hugh pink stripe hat with a tassel, berry-blue coat, big mint mittens. Olivia mint earmuffs, a blueberry blanket as a cape, cherry boots. Bella cocoa coat, a long cherry scarf, a flat pink cap. Luke cocoa hooded coat (hood down), no mittens, bare red hands. Mia pink pom-pom hat, mint coat, inky fingertips (little blue dots) in chapter 4. Tristan berry-blue parka, no hat, a plain gold lantern in his hand in the final vignette.

**Biscuit the cat** (size: 0.42 H in the window, 0.5 H on the flour sack). A cocoa-brown (`#6B3C25 / #A86A45`) round-bodied cat with a milk-chocolate patch over his left eye, pink nose and inner ears, a mint collar with a gold bell. States: `asleep` (curled into a loaf shape, "z" curls), `idle` (sitting, tail sway 0.3 Hz, slow blink), `glad` (stretch, then a small purr ring pulsing around him), `thinking` (head tilt, one ear forward), `point` (a paw lifted toward the target, ears forward), `wiggle` (ear twitch, tail flick, the paw lifts toward the Hint button). On every puzzle screen he sits at a fixed spot at the right end of the ribbon row (see the board rectangles in 3.4; not shown on a 390 px phone, where the Hint paw stands in for him), never covering the board; in the Window he is on the cushion; on the title he is on the step.

**Reactions** (the figures present in a scene react; none of this blocks input):

| Event | Reaction |
|---|---|
| piece placed correctly or a step accepted | Biscuit `glad` nod (200 ms); the neighbours in the scene `idle` look at the board |
| piece refused | Audrey `thinking` for 1.2 s; Biscuit tilts |
| hint rung 1 | Biscuit looks toward the glow; rung 2: Biscuit `point`; rung 3: the mint paw acts |
| puzzle solved | all figures `glad` with two hops; Biscuit purr ring |
| choice made | the chosen figure `glad`, the other `waiting` |
| mend | both `glad` |
| idle 25 s | Biscuit `wiggle` |

### 6.6 Props and materials (art details)

- **Flour barrel**: cocoa-glossy staves (vertical stripes `#6B3C25` and `#5A3320`, rim hoops of `#E5508A` pink enamel), flour surface a soft heap in `#F3F8FF` with grain; lid leaning on it; a level bar of mint enamel across the top.
- **Scoops**: enamel cups with a rolled rim, a looped handle, a numeral plate; colours by capacity (1 pink, 2 mint, 3 cherry, 5 cocoa); flour in a scoop is a flat disc surface (level) or a mound (heaped). Sugar (1.3) is `#FFFFFF` crystals with `#FFD0E2` glints.
- **Bowl**: mint ceramic (`#BFF5E0/#7BE0BC/#2FB38F`), cream-coloured piped bead along the rim (icing), a gold recipe ring inside, a rim tab with an icon and the target numeral in Andika 700.
- **Dough states** (steps and shelves): bare bowl; yeast foam (a pale tan liquid with white bubbles); shaggy dough; smooth dough (a soft dome with a sheen); risen dome (1.6 x the size, tiny pore bubbles); shaped loaf (oval with a seam); baked loaf (crust gradient with scoring). Rising animation: scale y 1 to 1.6 over 2.4 s, bubble sprites pop at random.
- **Warm shelves**: dark cocoa planks with a warm spill; thermometers are glass tubes with `#D81E4B` mercury and a numeral; the stove has a visible fire (fire flicker recipe) and a shimmer (two sine-displaced soft white strips above it); frost on the window spots (white crystalline fans drawn with 5 to 9 line segments each, alpha 0.5).
- **Time rods**: glossy rods like jelly bars: rise `#FF86B3/#E5508A`, bake `#FFC46B/#F27A2A`, glaze `#7BE0BC/#2FB38F`, each with a small picture at the left end (a rising dome, a flame, a glaze drip) and beat notches along the top. The lanes are grooves with a lighter inner floor and numbered beat columns in `#E8F3FF`. The bell is a brass-gold `candy` bell at column T.
- **Recipe cards**: enamel tiles `#E8F3FF` face (white enamel, not cream) with a pink border, a pictogram at 60 px and the label in Andika 700 20 px, cocoa text `#3E2014`.
- **Share items**: loaf (a round boule: glossy crust, three scoring slashes; round so the 45-degree creases give equal wedges), roll (small domed bun with a seam), pie (round, glossy cherry filling, a crimped crust edge made of 24 small `candy` beads, a lattice of three cream strips), cake (two sponge layers with a white-cream filling band and a pink glaze top with drips and a cherry in the middle). Creases show as 2 px lines of `rgba(255,255,255,.35)` through the centre. Cut faces show the inner crumb colour (`#F4D9A3` for bread, sponge colour for cakes, red filling for pie). Plates: white enamel `#E8F3FF` with a mint rim, 120 px, on a brass-gold balance pan with a needle gauge below (a half-moon dial with a gold sweet-spot arc).
- **Shortbread and tart trays**: shortbread tiles are `#F4B866/#D98F3B` squares with sugar crystals (6 white dots) and inner bevels; the tart tray is a cocoa-glossy tin with a pink-glazed surface; grooves are `#8A4417` channels with a lighter lip; cherries are `candy` red with a crisp spec and a tiny green stalk.
- **Cutters**: steel (`#E8F3FF/#9CB8E0/#3E67AE`) outlines 8 px thick with a soft specular along the top edge, a mint handle loop; dough squares are `#F4D9A3/#E9C57F` with soft bevels; baked cookies are glazed `#FFD0E2` or `#7BE0BC` per piece.
- **Coins**: discs with a raised rim, a star in the centre, a numeral at 44 px; 1 pink-copper (`#FFB3CF/#E5508A`), 2 mint (`#BFF5E0/#2FB38F`), 5 cherry-gold (`#FFE3A8/#D81E4B`).
- **Stall, jar and lamp post**: striped canopy (pink and mint, `candy` glossy fabric), a glass jar on a hook with a lid and a handful of coins visible (only a prop; never counted).

### 6.7 Buttons and frames

Defined by the gumdrop and icing recipes in 6.3. Sizes: main actions 84 px high (Begin, Continue, Next, the three resting-scene buttons, Hint), others 72 px (Undo, Again, Home, Sound, Voice, Tip out, Turn, Flip, Sideways, Keep, tools). Targets that are smaller visually (the grown-ups corner button, the ribbon handle) have a 64 px hit area. **Back** is a 72 px round cocoa gumdrop with a left-pointing arrow (34 px) and the word Back under it inside the button (Andika 700 16 px). Home, Sound and Voice follow the same recipe, so every round button is icon plus word inside its 72 px circle and no two labels can touch. Press state: scale 0.96, translateY 3 px, highlight dims, 90 ms; release springs back with a 4 percent overshoot. Focus: a 3 px gold ring `#FFC46B` with a 2 px gap (keyboard and switch control). Roles by colour: **primary** pink (Begin, Continue, Next, Keep, the chosen route), **secondary** mint (Decorate, Undo, Again), **tertiary** berry (The window, Recipe book, Turn, Flip, Sideways), **utility** cherry (Home) and cocoa (Sound, Voice, Grown-ups), **hint** is a round gold button `#FFE3A8/#FFC46B/#F27A2A` with Biscuit's paw print. Buttons are DOM `<button>` elements with a baked `<canvas>` as the background (cached by role, size and dpr), a text span for the label (real text, for accessibility and font loading) and an inline SVG pictogram (white `#E8F3FF` strokes 4 px with round caps). No button is ever disabled-looking: a control that cannot act is not shown.

The **line ribbon** is a frosted-glass ribbon (6.3) with a scalloped lower edge of icing beads, a speaker icon at its left (the repeat target, 64 px hit area) and the line in Andika 700; two lines maximum. Pieces have a baked contact shadow sprite shared per size.

### 6.8 Motion list and transitions

All motion is slow and physical; durations are for the reference; reduced motion halves durations and removes springs, particle flows, flicker and the breath wipe.

| Motion | Duration and easing | Notes |
|---|---|---|
| piece lift | 90 ms, ease-out | scale 1.06, shadow grows |
| piece drop and settle | 160 ms, spring (overshoot 4 percent) | tiny squash `scaleY .96` on contact |
| piece return home | 200 ms spring | |
| scoop dip and rise | 420 ms | flour heap grows 0 to 18 percent over the rim |
| tilt and pour | 500 ms tilt to 70 degrees, 500 ms stream, 300 ms back | flour is 18 to 30 falling particles |
| level swipe | 250 ms | the heap falls back as 8 to 12 particles |
| dough rise | 2.4 s, ease-in-out | on solve and in 2.1 as cards land |
| balance needle | 450 ms spring | pan moves 10 px per 1/16 unit of difference, max 30 px |
| knife cut | 320 ms stroke; the halves part by 10 px over 300 ms | crumbs: 6 particles |
| groove cut | 120 ms per segment | |
| cutter press | 300 ms down, 250 ms up | cookies bake in 800 ms to glazed colour |
| rods run | 3 s total sweep | |
| solve moment | 2.5 s (3.1) | sparkles at most 20 |
| scene transition | 700 ms **breath-on-glass**: the outgoing scene is downsampled to a frosted version and fades while the new scene fades in from frost with a faint condensation vignette (edge frost crystals that melt) | reduced motion: 150 ms cross-fade |
| chapter card | 1.4 s stroke-draw of piped cream letters, hold 1 s, 0.6 s fade | |
| window light-up | 1.2 s fade plus snow glow | |
| button press | 90 ms | |
| Biscuit wiggle | 1.2 s | |
| ribbon line change | 200 ms cross-fade | |

### 6.9 Icon, favicon, tile, manifest

Draw the icon family from one drawing: night-blue rounded square, a window-gold glow behind, two snow-roofed houses with lit windows, a snow bank, and a large glossy pink-glazed bun with sprinkles and a cherry in front. The hub tile (`meta.js` `icon`, viewBox `0 0 160 150`) is exactly this SVG (gradient ids are prefixed `bk-` so they cannot clash in the hub); `public/favicon.svg` is the same markup with `viewBox="0 -5 160 160"`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 150" aria-hidden="true">
  <defs>
    <linearGradient id="bk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0C1633"/><stop offset="0.6" stop-color="#25407E"/><stop offset="1" stop-color="#4A74B8"/></linearGradient>
    <radialGradient id="bk-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#FFC46B" stop-opacity="0.95"/><stop offset="0.45" stop-color="#FF9E3F" stop-opacity="0.4"/><stop offset="1" stop-color="#FF9E3F" stop-opacity="0"/></radialGradient>
    <linearGradient id="bk-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFD9F5"/><stop offset="1" stop-color="#5E86C8"/></linearGradient>
    <radialGradient id="bk-bun" cx="0.34" cy="0.28" r="0.85"><stop offset="0" stop-color="#F4B866"/><stop offset="0.5" stop-color="#D98F3B"/><stop offset="1" stop-color="#8A4417"/></radialGradient>
    <radialGradient id="bk-glaze" cx="0.34" cy="0.25" r="0.9"><stop offset="0" stop-color="#FFD0E2"/><stop offset="0.5" stop-color="#FF86B3"/><stop offset="1" stop-color="#C23A78"/></radialGradient>
    <radialGradient id="bk-cherry" cx="0.33" cy="0.3" r="0.8"><stop offset="0" stop-color="#FF7A92"/><stop offset="0.5" stop-color="#D81E4B"/><stop offset="1" stop-color="#6E0B26"/></radialGradient>
    <radialGradient id="bk-gloss" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff" stop-opacity="0.95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  </defs>
  <rect x="3" y="3" width="154" height="144" rx="26" fill="url(#bk-sky)"/>
  <circle cx="122" cy="30" r="9" fill="#E8F3FF"/><circle cx="126" cy="27" r="8" fill="#1F3A78"/>
  <g fill="#E8F3FF"><circle cx="24" cy="26" r="1.6"/><circle cx="52" cy="18" r="1.2"/><circle cx="92" cy="22" r="1.4"/><circle cx="140" cy="58" r="1.4"/><circle cx="16" cy="60" r="1.2"/></g>
  <circle cx="80" cy="92" r="64" fill="url(#bk-glow)"/>
  <path d="M3 104 Q40 84 80 98 T157 92 V121 a26 26 0 0 1 -26 26 H29 a26 26 0 0 1 -26 -26 Z" fill="url(#bk-snow)"/>
  <g><rect x="16" y="78" width="34" height="26" fill="#18295A"/><path d="M12 80 L33 62 L54 80 Z" fill="#BFD9F5"/><rect x="22" y="86" width="9" height="9" fill="#FFC46B"/><rect x="36" y="86" width="9" height="9" fill="#FFAE4B"/></g>
  <g><rect x="112" y="76" width="34" height="28" fill="#18295A"/><path d="M108 78 L129 59 L150 78 Z" fill="#BFD9F5"/><rect x="118" y="85" width="9" height="9" fill="#FFC46B"/><rect x="132" y="85" width="9" height="9" fill="#FFAE4B"/></g>
  <ellipse cx="84" cy="131" rx="44" ry="7" fill="#1B2D66" opacity="0.45"/>
  <ellipse cx="80" cy="108" rx="44" ry="31" fill="url(#bk-bun)"/>
  <path d="M37 104 C38 80 122 80 123 104 C121 109 117 108 115 113 C113 117 110 116 109 107 C103 112 96 106 93 110 C91 123 84 123 82 111 C75 108 70 112 66 107 C63 117 58 117 56 108 C52 111 44 110 37 104 Z" fill="url(#bk-glaze)"/>
  <ellipse cx="62" cy="92" rx="14" ry="6" fill="url(#bk-gloss)" transform="rotate(-18 62 92)"/>
  <ellipse cx="55" cy="96" rx="6" ry="2.6" fill="#fff" opacity="0.9" transform="rotate(-24 55 96)"/>
  <g fill="#7BE0BC"><rect x="76" y="93" width="7" height="2.6" rx="1.3" transform="rotate(30 79 94)"/><rect x="94" y="98" width="7" height="2.6" rx="1.3" transform="rotate(-20 97 99)"/></g>
  <g fill="#FFD58A"><rect x="66" y="100" width="7" height="2.6" rx="1.3" transform="rotate(-40 69 101)"/><rect x="104" y="94" width="7" height="2.6" rx="1.3" transform="rotate(50 107 95)"/></g>
  <circle cx="82" cy="76" r="12" fill="url(#bk-cherry)"/>
  <ellipse cx="78" cy="71" rx="4" ry="2.2" fill="#fff" opacity="0.9" transform="rotate(-30 78 71)"/>
  <path d="M82 65 Q88 53 98 55" fill="none" stroke="#3E7A4A" stroke-width="2.6" stroke-linecap="round"/>
</svg>
```

(Rendered and checked in Chrome and WebKit at 64, 160 and 480 px.) **PNG icons:** `scripts/make-icons.mjs` keeps its dependency-free PNG writer and `blend()` and replaces every draw call (it draws the old wooden basket in beige and sage today) with the same composition rendered by anti-aliased distance functions: a vertical gradient fill (`#0C1633` to `#4A74B8`), radial gradients for the glow, ellipse and rounded-rect coverage by signed distance with 1 px smoothing, the bun as an ellipse with a radial light at (0.34, 0.28), the glaze as the union of an ellipse cap and 6 drip circles, the cherry as a radial-shaded circle, and the highlights as filled ellipses. Output `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (the maskable has the full-bleed night gradient and the bun and houses inside the central 80 percent safe zone) and `apple-touch-icon.png` (180, opaque). Manifest: `name` "Audrey's Bakery", `short_name` "Bakery", `description` "Measure, bake and share in a snowed-in lane: a calm game for one child.", `background_color` `#0C1633`, `theme_color` `#14244F`. `index.html`: `<meta name="theme-color" content="#14244F">`, `html, body { background: #0C1633 }`, `<title>Audrey's Bakery</title>`, the same description, `apple-mobile-web-app-title` "Bakery". README: new description, features, the three commands, the QA gate command and a link to this document.

### 6.10 Look-and-improve process (required)

Build the art in this order, and after each round screenshot the scenes at 1024x768 and 768x1024 in Chrome and WebKit and look hard before moving on: (1) palette, `candy()` and the title scene; (2) the five chapter scenes and the Window; (3) characters in all poses and the materials; (4) buttons, ribbon, frames, motion and the breath wipe; then fix what the looking showed (banding, muddy gloss, text overlapping art, empty areas, clipped pieces). At least four rounds; each commit message says what changed in the look. Checklist for every screenshot: nothing covers a face or the moon; no two labels touch; nothing is cut by an edge; no large empty area; no cream or beige surface; every solid thing has a highlight and a contact shadow.

---

## 7. Sound spec

**Character.** A warm, quiet kitchen in snow: felt-soft tones, wooden taps, glass tinks, flour hush, a brass shop-bell. Nothing sharp, nothing above gain 0.06, no fanfares. Everything goes through `withMix(audio, (ctx, dest, time) => ...)` and `audio.tone({freq, dur, type, gain, delay, slideTo})` from `src/sound.js`; every method of the score object is safe when `audio` is missing. Cues are throttled (a cue family may not repeat within 70 ms), at most 6 voices play at once, and the whole score pauses when the page is hidden. **Sound** (button) switches off the bed and all effects; **Voice** (button) switches off speech only (the ribbon text stays); both are saved in `prefs` and default to on. The bed ducks to 40 percent while a spoken line is pending (the promise returned by `speak()`), and returns over 600 ms.

**Effects** (all parameters are final; `noise(f, type, dur, gain)` is a filtered noise burst as in the current `soundscape.js` `bed()`):

| Cue | Recipe |
|---|---|
| UI press | tone 784 Hz sine, 0.04 s, gain 0.02 |
| pick up a piece | tone 880 sine 0.05 s gain 0.018 |
| drop, settle | noise(600, lowpass, 0.08, 0.02) + tone 330 sine 0.1 s gain 0.03 |
| scoop dip | noise(1200, bandpass, 0.2, 0.025) + tone 196 triangle 0.12 s gain 0.025 |
| level swipe | noise(2400, highpass, 0.12, 0.018) |
| flour pour | noise(900 sweeping to 500, lowpass, 0.5, 0.03) + tone 415 triangle 0.14 gain 0.02 |
| tip out | noise(500, lowpass, 0.35, 0.03) + brush: noise(3000, highpass, 0.2, 0.012) |
| card accepted | tone 392 triangle 0.08 s gain 0.04 (a wooden tok) |
| card refused ("hm") | tone 330 slide to 294 sine 0.18 s gain 0.03, never a buzzer |
| oven door | tone 90 sine sliding to 60, 0.25 s, gain 0.05, plus noise(400, lowpass, 0.3, 0.02) |
| yeast bubbles | while a dough is awake and visible: tone random 600 to 1400 sine 0.03 s gain 0.012, about 3 per second |
| rod placed | tone 520 triangle 0.05 s gain 0.04 + noise(3000, highpass, 0.03, 0.02) (a clack) |
| bell at the end of the rods run | partials 880, 1318, 2217 sine, decay 1.6 s, gains 0.05, 0.03, 0.015 |
| knife cut | noise(2600, highpass, 0.15, 0.02) + tone 240 triangle 0.06 gain 0.03 |
| groove cut | noise(1800, bandpass, 0.05, 0.015) |
| plate set | tone 1568 sine 0.06 gain 0.025 + tone 2093 sine 0.04 gain 0.015 |
| all plates level | tone 523.25 and 659.25 sine 0.6 s gain 0.03 each |
| cutter press | tone 150 sine 0.1 s gain 0.04 + noise(500, lowpass, 0.1, 0.02) |
| coin placed | tone f sine 0.12 s gain 0.03 + tone 1.5 f 0.1 s gain 0.015, where f = 1760 (1), 1568 (2), 1175 (5) |
| solve | tones 523.25, 659.25, 783.99 (sine plus triangle at 0.4 amplitude), each 0.7 s, delay 0, 0.14, 0.28 s, gain 0.05, plus a sparkle: noise(6000, highpass, 0.25, 0.01) |
| window lights up | tones 261.63 and 329.63 sine swelling over 1.2 s, gain 0.03, plus tone 1046.5 triangle 0.1 s gain 0.015 |
| chapter card | tones 130.81 and 196 sine swelling over 1.5 s, gain 0.035 |
| breath-on-glass wipe | noise(1800, bandpass rising to 3000, 0.7, 0.02) |
| Biscuit "mrrp" | tone 392 sliding to 466 sine 0.09 s gain 0.025, then tone 440 sliding to 523 0.1 s delay 0.1 |
| Biscuit purr (solve, mend) | noise(180, lowpass) amplitude-pulsed at 22 Hz for 0.8 s, gain 0.015 |
| glaze pour (studio) | noise(700, lowpass, 0.9, 0.02) fading |
| pipe bead | tone 1200 sine 0.02 s gain 0.01 per bead, at most 12 per second |
| sprinkle | noise(5000, highpass, 0.04, 0.008) per scatter |

**Ambient bed** (optional, on by default at very low level, off with Sound). Three layers: (a) **snow hush**, noise through a bandpass at 500 Hz, Q 0.5, gain 0.008, with a 0.07 Hz LFO of 40 percent depth; (b) **room tone** by scene: crackling fire in chapter 2 (random clicks every 60 to 400 ms, noise(2000, bandpass, 0.015, 0.012)), a faint high wind in chapters 3 to 5 (noise(1200, bandpass, 2.5, 0.006) with a slow swell); none in the studio; (c) a **felt-piano lullaby**: 56 bpm, a note every one or two beats chosen by a random walk on the chapter's pentatonic scale (35 percent rests), each note two sines detuned by 3 cents plus a triangle one octave down at 30 percent, attack 0.02 s, decay 1.8 s, gain 0.02, plus a sustained pad (root, fifth, octave, attack 1.5 s, release 3 s, gain 0.012) every 8 beats. Scales (Hz from C4 = 261.63): title and window C D E G A; chapter 1 C D E G A; chapter 2 A C D E G; chapter 3 G A B D E; chapter 4 D E F# A B; chapter 5 F G A C D; studio and book C D E G A. The bed starts after the first tap on Begin (iPad audio unlocks on a finger lift; the mixer handles it) and crossfades over 2 s between scenes.

**Voice.** `createSpeech(audio)` (existing wrapper): narrator is `bakery` (F3, 0.78, already registered); characters speak with `who` = cast id. Lines are prepared in the background when a chapter begins (`voice.prepare` with every line of that chapter and its puzzle lines). `cancel()` is called when the screen changes. Tips and refusals are spoken only the first time they occur in a session. The game is fully playable with Voice off.

---

## 8. Save schema and migration

**Key:** `'sparkle-bakery'` (unchanged). **It is the only quoted `sparkle-` string literal allowed anywhere in `src/games/bakery/**.js`**: the acceptance gate scans every `.js` file for `'sparkle-...'` strings and writes broken payloads into each one it finds, so free-play cakes and the unfinished-puzzle state live **inside this one key** (no second key, no other sparkle-prefixed string, not even in a comment string). Use `const SAVE_KEY = 'sparkle-bakery'` once.

**Version 2 payload** (the writer always emits exactly this shape):

```jsonc
{
  "v": 2,
  "story": { "started": true, "ch": 2, "at": "puzzle", "puzzle": "2.2", "ending": null },
  "solved": { "1.1": <solution>, "1.2": <solution> },
  "served": { "1": ["mommy", "hugh"], "2": ["daddy"] },
  "choices": { "1": "mommy", "2": "daddy" },
  "run": { "id": "2.2", "state": <type-specific state>, "acts": [...], "done": true },
  "free": { "cakes": [ { "id": 1, "base": "round", "sponge": "cocoa", "ops": [ ... ] } ], "draft": null, "nextId": 2 },
  "prefs": { "voice": true, "sound": true },
  "legacy": { "loaves": 0 }
}
```

- `story.ch` 1 to 5, `story.at` one of `intro`, `puzzle`, `bake`, `choice`, `mend`, `rest`, `done`; `story.puzzle` an id from the puzzle list or null; `story.ending` null, `"table"` or `"whole"`.
- `solved[id]` holds the **solution she found**, encoded per type: jugs the list of moves `[["fill",0],["pour",0,1],...]`; steps the order `["yeast",...]`; shelves the bowl to slot map; rods a map tray to start beats; share `{cutSpec, assign}` as in the stored solutions; tray the list of cut segments as `[cellA,cellB]` pairs; cutters the list of `{id, cells}` placements; coins the list of coin indices. A stored solution is **validated by replaying it through the puzzle's own rules**; one that fails is dropped (the puzzle simply shows as unsolved) so a bad save can never crash the book.
- `served[chapter]` is a list of cast ids, unique, only the two ids of that chapter's choice; lit windows and gifts are derived from it. `choices[chapter]` is the id she picked first, one of the two ids.
- `run` is the unfinished puzzle for **reload restore**. `run.state` per type: jugs `{x:[...], b, undo:[...]}`, steps `{order:[...]}`, shelves `{map:{bowl:slot}}`, rods `{starts:{tray:[beats]}}`, share `{cuts:[...], pieces:[{id, plate|null}]}`, tray `{cuts:[[a,b],...]}`, cutters `{placed:[{id, x, y, rot, flip}]}`, coins `{placed:[coinIndex...]}`. Invalid state means `run` becomes null and the puzzle restarts fresh (the story position stays). `done: true` marks a solved board she has not left yet: it is kept until she presses Next, so a reload or a turn of the iPad shows the solved puzzle with its Next button instead of a fresh board.
- `free.cakes` at most 24 (oldest dropped when cakes exceed 24 on load), each at most 160 `ops`; an op is `{t:'glaze'|'pipe'|'rosette'|'dot'|'sprinkle'|'topper', c: colourIndex 0-5, s: surface 0|1 (top|side), a: angle 0-359, r: 0-100 (radius or height percent), w?: 0-2, p?: [[a,r],...] (at most 80 points, 0 decimals), k?: topperIndex 0-7}`. `free.draft` has the same shape or null. `nextId` integer.
- `prefs.voice`, `prefs.sound` booleans.
- `legacy.loaves` 0 to 4 (from v1, see below).

**Sanitiser** (`parseSave(raw)` never throws, returns a complete fresh-or-cleaned object): accept a JSON string or an object; non-object means fresh. If the object has `v >= 2` (including numbers above 2, which are treated as 2, never rejected for being new) clean each field independently with `whole(value, fallback, max)`, `plain(value)`, and the enumerations above; **unknown keys are ignored and every field falls back on its own**, so one bad field cannot discard a good one. Integers are clamped, arrays are length-capped, strings must be members of an enumeration or are replaced, ids must exist in the puzzle table, cake colours must be 0 to 5. If `v` is missing or equal to 1 take the migration path. `loadSession` and `saveSession` catch every storage error (`getItem`, `setItem` and `JSON.stringify` can throw; private mode, quota). Saving is throttled to one write per 250 ms with a trailing write, plus an immediate write on `visibilitychange` to hidden and on `pagehide`. If the serialised payload is over 400 000 characters, drop `free.draft`, then the oldest cakes, until it fits.

**Migration from v1.** v1 was `{ "v": 1, "progress": {coins, price, upgrades, helpers, days, sold, spent}, "shop": ..., "ledger": ... }`, and older still a flat unversioned object with the progress fields at top level. Take `progress` as `data.progress` if it is an object else `data` itself; coerce numbers; `legacy.loaves = min(4, floor((sold.loaf + sold.muffin + sold.roll) / 3))`. Everything else of v1 is discarded: coins and upgrades have no counterpart, shops in progress are dropped. The migrated save has `story.started = false`, so **the title shows Begin, not Continue**: her old shop becomes the loaves on the Window's bottom shelf ("Loaves from the shop before.") and the story starts fresh. The next write replaces the payload with v2.

**What the gate does to this.** (1) `{"v":99,"x":[1,` is invalid JSON: fresh save, no error. (2) `{"v":2,"chapter":"zz","done":7,"progress":null}` is v2 with only unknown or invalid keys: every field falls back, the result is a fresh story (`started:false`, Begin on the title), `progress:null` is ignored (it is not a v1 save because `v` is 2). (3) With `Storage.prototype.getItem/setItem/removeItem` throwing, `loadSession` returns fresh, `saveSession` is a no-op, and the game plays in memory. In all cases `#app` must still contain more than 100 characters of markup (the title scene renders), including offline.

---

## 9. Module plan, hooks, tests

### 9.1 Files

```
index.html, public/ (favicon.svg, manifest, sw.js, icons, fonts/ 3 woff2 + 2 OFL files)
scripts/make-icons.mjs (dependency-free, signed-distance shapes)  scripts/stamp-sw.mjs (unchanged)  scripts/play.mjs (for the gate)
src/main.js (unchanged shape)  src/style.css (fonts, variables, reset)  src/kit/motion.js, touch.js, src/press.js (kept)
src/games/registry.js (unchanged)   src/games/bakery/
  meta.js game.js app.js (screen state machine, transitions, hook install)  testhook.js (window.__sparkleTest)
  layout.js (screen rows)  save.js (version 2, sanitiser, migration, throttled saver)  seed.js (seeded saves for QA)  flow.js (where the story goes next)
  scene.js (baked scene + overlay + actors)  ui.js (gumdrops, icons, ribbon)  hint.js (hint lines)  speech.js  game.css
  data/puzzles.js story.js        rules/ one module per material + index.js         solvers/solvers.js (reference search code)
  boards/ dnd.js and one board per material (jugs steps shelves rods share tray cutters coins) + index.js
  screens/ title.js story.js (opening, beats, bake, choice, mend) sequence.js (spoken lines she can watch or skip) puzzle.js window.js (rest and window) book.js studio.js (studio and My cakes)
  art/ palette candy rng draw (helpers) scenes (title, lane) rooms (chapters, window, studio, book, counter props) bakeryfront  people  biscuit  actors  fx  svgkit  items  cake
  sound/ score.js bed.js
test/ puzzles rules hints save solved-resume window story lines-used layout art pwa, fixtures/puzzles.json, plus the kept kit, press, audio and voice tests
```

**Dependencies.** Remove `matter-js` from `package.json` and the lockfile. Delete `src/kit/wood.js`, `src/kit/physics.js`, `src/games/bakery/{stage,view,art,logic,play,lines}.js` (old), `test/kit-wood.test.js`, `test/kit-physics.test.js`, `test/bakery.test.js`, `test/bakery-stage.test.js`. Keep voice and audio tests untouched. Update `README.md`. JS budget: the game itself (excluding the voice engine chunk) should be under 250 kB before gzip; first paint under 1.2 s on an iPad (the title scene bakes first, other scenes bake on entry; fonts swap).

**Performance rules.** Bake a scene before showing it (show the previous frost until ready); never create canvases in a frame loop; sprites cached by `(kind, size, dpr)`; `fx` loop drawn only for the current scene and paused when hidden; transform-only DOM motion; no layout reads in `pointermove` (cache the rectangles when a drag starts).

### 9.2 `window.__sparkleTest`

Always installed by `mount` (production included), never changes the game, removed in `destroy`. `data-test` attributes mark every control and piece for the script.

```js
window.__sparkleTest = {
  state() {          // plain JSON, no live objects
    return {
      view,            // 'title'|'opening'|'beat'|'puzzle'|'bake'|'choice'|'mend'|'rest'|'book'|'studio'|'cakes'|'grownups'|'confirm'
      ready,           // true when the screen has settled: its scene is baked, its first frame is painted, and the hush (hushPointers(350), started at that first painted frame) has elapsed plus 60 ms
      beat,            // integer, +1 on every state change or screen change (a move, a tap that did something, a new screen)
      chapter, puzzle: { id, type, solved, rung, moves } | null,
      solved: ['1.1', ...], buttons: ['begin', ...],            // data-test names present and visible
      save: { started, ch, at, run: boolean },                   // as stored
      layout: { w, h, orientation, scale },
    };
  },
  target(name) { /* centre in viewport px of [data-test=name]: { x, y, w, h } or null */ },
  next() {         // the remaining steps to solve the CURRENT puzzle from its CURRENT state, in the CURRENT layout
    // [{ kind: 'tap', x, y, label } | { kind: 'drag', x, y, x2, y2, label } | { kind: 'swipe', ... }] computed from rules/nextMove and element rectangles
  },
  speak: () => lastSpokenLine,   // the last line shown on the ribbon (for assertions)
};
```

`ready` and first paint **never wait on fonts** (loading is raced against a 1500 ms timeout, text falls back to the system font and swaps) **and never wait on speech**: the UI does not await `speak()` anywhere (in the gate the voice model's `.onnx` and `.wasm` requests are aborted, so a spoken line may end at once or fall back to the system voice, and a game that waited on it would hang). Input is **accepted during animations** (state changes apply at once; animation is cosmetic), so a script can issue the next gesture immediately; only the opening of a new screen is hushed (`hushPointers(350)`), which is why `state().ready` exists.

### 9.3 `scripts/play.mjs` (the gate contract)

`export async function play({ page, shot, reload, assert, tap, drag, viewport, browser })` returns `{ solved, continued, reset }`; the gate needs `solved >= 2`, `continued` and `reset` true, in four parallel cells (Chrome and WebKit, 1024x768 and 768x1024), using `page.mouse` (so every handler accepts mouse). The script, in order (about 20 gestures in all, well under a minute):

0. Helper `settle(prevBeat)`: `await page.waitForFunction((b) => __sparkleTest.state().beat > b, prevBeat, { timeout: 2000 })` after every action that must change the state (skip it only for an action that is expected to be refused), then `waitForFunction(() => __sparkleTest.state().ready)`. `bindPress` ignores a second press on the same button within 350 ms, so wait at least 400 ms between two taps on the same button (the story's *Next*).
1. `await ready()` (poll `__sparkleTest.state().ready` with `page.waitForFunction`). Title shows **Begin** (fresh context). `shot('title')` was already taken by the gate; `tap` on `target('begin')`.
2. Opening: tap `skip`. Chapter 1 beats: tap `next` until `state().view === 'puzzle'` (at most 10 taps; assert it ends at puzzle `1.1`).
3. Solve **1.1** (three scoops, with levelling): loop `next()` actions, execute each with `tap`/`drag`, until `state().puzzle.solved`; `shot('puzzle-1.1')` at start, middle and after; assert the solved set contains `1.1`. Tap `next` (the gumdrop) to enter 1.2.
4. Solve **1.2** the same way (six drags). `solved = 2`. `shot('solved-two')`.
5. Tap `next` to enter 1.3, perform its first action only, record `state().puzzle` internal summary (`moves`), then `await reload()`. The title must now offer **Continue**: assert `state().buttons` contains `continue` and that the Continue label mentions "Chapter 1". Tap it; `await ready()`; assert `state().puzzle.id === '1.3'` and the recorded `moves` is unchanged (reload restored the half-done puzzle). Set `continued = true`.
6. Tap `back` (the script is inside puzzle 1.3 and must return to the title: Back, never Home; **the script must never tap Home**, because `onHome` navigates to the hub, which is an off-origin request that fails the gate). Wait for `view === 'title'`, then tap `newgame`, assert `state().view === 'confirm'` (and the `confirm-yes` and `confirm-no` buttons exist), tap `confirm-yes`; assert `state().solved.length === 0`, the title offers `begin`, and the save has `started: false`. Set `reset = true`.
7. Return `{ solved: 2, continued: true, reset: true }`.

Added in review round 1, all inside the same script: `chromeFree(where)` asserts that Home, Sound, Voice, Back, Next and Hint are the top element at their centre (nothing, such as a full-screen layer, eats their taps), at the first puzzle, after turning the iPad and on the window opened from the title; after solving 1.2 the script turns the viewport and asserts the puzzle is still solved with Next showing; it opens *The window* from the title, asserts its controls work and that Back returns to the title.

**Pitfalls the script must respect.** The first tap after a screen opens can be hushed: always wait for `ready`. In portrait the drag targets differ: use `target()` and `next()` coordinates only, never fixed numbers. A drag is `mouse.move`, `down`, 12 steps, `up`, so every board must accept a pointer path of 12 intermediate moves and a drop within the 28 px snap radius. The New game confirm must be answerable with two plain taps. Close the second `page` the gate opens for broken-storage tests: `mount` must not throw when storage throws or contains junk (section 8).

### 9.4 Test plan (`npm test`, `node --test`)

| File | What it proves |
|---|---|
| `test/puzzles.test.js` | for every puzzle: the data validates; the reference solver solves it; the stored solution replays through the **same** `rules/*.js` functions the UI calls and ends solved; the computed statistics (shortest length, number of solutions, partitions, tilings, schedules) equal the recorded ones; barrel jugs have no dead end (with Tip out) and 5.1 has none among its 16 states |
| `test/rules-*.test.js` (one per type) | invariants: jugs conserve flour and respect capacity; steps accept only legal cards and unwind correctly; shelves classify bowl states at the boundaries; rods respect lane capacity and stage order; share unit accounting (total pieces = total units, sideways halves, crease snapping, stroke limit); tray flood fill, area and cherry counts, segment toggling; cutters rotation and flip dedupe and overlap; coins totals and counting-up lines |
| `test/hints.test.js` | `nextMove` from random reachable states always advances toward a solution (or yields the Undo hint when stuck), within N steps for every puzzle |
| `test/save.test.js` | fresh on junk, on `{"v":99,"x":[1,`, on the second gate payload (assert story not started and no throw); v2 round trip; unknown keys ignored; field-by-field fallback; invalid stored solution dropped; invalid `run` dropped; caps (24 cakes, 160 ops, 80 points); migration from v1 and from flat v1 (`legacy.loaves`, `started:false`); throwing storage; size guard |
| `test/story.test.js` | every line at most 12 words; every `who` is a cast id or `narrator` and is in `SPEAKERS`; every chapter has all the lines the tables in this document list; every puzzle has `say`, `h1` and `done`; captions at most 12 words; chapters 1 to 4 each have two choice options whose ids are in `CAST` |
| `test/layout.test.js` | for every entry of `IPAD_VIEWS` plus 1366x1024, 744x1133 and 390x844: board rectangles lie inside the insets; main actions at least 84, other buttons at least 64; no two controls overlap; the ribbon and the board do not overlap |
| `test/art.test.js` | palette values are valid hexes; none of the old beige tokens (`#F5EFE4`, `#E6D5B8`, `#C9A77C`, `#5E4632`) or the word `Fredoka` appear in `src/games/bakery/**`, `src/style.css`, `src/main.js`, `index.html`, `public/favicon.svg`, `public/manifest.webmanifest`, `public/sw.js` or `scripts/make-icons.mjs` (**`src/voice/**` is untouchable and `src/voice/lab.html` still contains one of these hexes, so the scan is scoped to the files listed, never to all of `src`**); cream `#FFF3DC` appears only in the whitelisted icing and chapter-card modules; `candy()` runs against a recording fake context without throwing |
| `test/pwa.test.js` | every path listed in `public/sw.js` REQUIRED exists in `public/` (the fonts), and the manifest names and colours match section 6.9 |
| kept | `kit-motion`, `kit-touch`, `press`, all `voice-*` and `audio-session` tests untouched |

### 9.5 Acceptance (what "done" means)

`npm test` and `npm run build` pass; `node qa/gate.mjs bakery` passes (all four cells, the broken-storage cells, the offline reload, COEP header); no console errors, no 4xx, no external request; every control at least 64 px (the gate warns below 60); no page scroll at any gate size; screenshots in `shots/bakery/` show every scene and look like framed illustrations. Beyond the gate, a human check at 1366x1024, 744x1133 and 390x844. Dev-only shortcut (`import.meta.env.DEV`): `?bake=<puzzle id | rest1..rest5 | beat1..beat5 | bake1..bake4 | choice1..choice4 | window | book | studio | cakes | title>` jumps straight to a screen with a seeded save, for art QA; production ignores it.

### 9.6 Suggested build order (commit per finished step; each commit builds)

1. Fonts, palette, `style.css`, `candy.js`, button and frame sprites, a scratch page. 2. Title scene and the title screen, Home, toggles, new-game confirm, grown-ups note. 3. Save v2, sanitiser, migration, tests. 4. Story data and the beat player; the opening. 5. Rules and tests for all eight types (with the reference solvers), then hints. 6. Boards one at a time, each with its first scene: jugs (kitchen), steps, shelves, rods (oven room), share, tray (shop front), cutters, coins (lane stall), the sacks variant and the evening scene. 7. Characters and poses, Biscuit, reactions. 8. Choice, mend, window, gifts and lit houses. 9. Recipe book and thumbnails. 10. Studio and My cakes. 11. Sound (effects, then bed). 12. `play.mjs`, `__sparkleTest`, gate runs. 13. Four art rounds (6.10). 14. Icons, manifest, README, dead-code deletion. Commit messages say what changed for the player or the code.

---

## 10. Build notes: where the build corrected or extended this document

The game was built from this document. Where building it showed a flaw or a gap, the build chose the better answer; this section records each choice so the document and the game agree. Where this section and an earlier one differ, this section wins.

1. **Puzzle strip size.** Sections 3.4 and 5.4 disagreed (64 px with 8 px gaps against 72 px with 12 px). The strip is **five 64 px gumdrops, 8 px apart** (352 px), because it must fit between Back and Sound in portrait. A 64 px box also satisfies the gate's size check.
2. **Reference files.** `docs/reference/` was moved into the game: `puzzles-data.mjs` is `src/games/bakery/data/puzzles.js`, `story.mjs` is `data/story.js`, `solvers.mjs` is `solvers/solvers.js` (the tray and cutter solvers now keep every solution, not the first three), `puzzles.json` is `test/fixtures/puzzles.json`, and `verify.mjs` became `test/puzzles.test.js`. The data files are the single source of truth.
3. **Jugs.** The solver lets a scoop be filled from any state; the interface cannot tell "top up" from "tip back" when a half-full scoop is dropped on the barrel, so a partly filled scoop dropped on the barrel **tips back** (as 3.4 A says) and a fill happens only from an empty scoop. The hint planner uses the same restricted moves, so every hint can be performed. *Tip out* is a round 72 px button beside the bowl, shown only when the bowl holds flour, not in a dock. 1.1 keeps the levelling swipe as its own action (`level`), which is part of the plan and of undo.
4. **Warm shelves.** Dropping a bowl on an occupied spot **swaps** the two bowls (the displaced bowl takes the first bowl's old spot, or goes back to the tray) instead of refusing, so a child never has to understand why a spot is "taken".
5. **Time rods.** A stage may only be placed where the whole tray can still finish: it must start no earlier than the sum of the stages before it and end no later than the bell minus the stages after it (this removes dead ends that would only be found at the end). A rod dropped on an illegal beat slides to the nearest legal beat when that is at most two beats away; otherwise it returns to the rack with the matching tip.
6. **Share.** A round item is eight 45-degree cells (a bit mask), a piece is a connected run of cells and a layer (`x` whole, `t` top, `b` bottom), and a cut applies only to pieces still lying on the board (a piece already on a plate is left alone, as 3.4 E says). Piece ids are `item:mask:layer` for round items and `item:r0 1 ...` for rolls. Her saved solution is her **action log** (`['c', item, crease]`, `['s']`, `['h', id]`, `['g', id, plate]`), not the `cutSpec` form, because a log can describe every real order of cuts; the reference `cutSpec` form is still accepted and replayed.
7. **Saves.** `run` also stores `acts`, the actions taken so far, so reloading rebuilds the undo history as well as the pieces; a run whose replay does not match its state keeps the state and drops the history. `story.at` also has the value `opening`. The first screen of a fresh save is the opening, not chapter 1.
8. **Full-board materials.** The warm shelves, the time rods, the knife and plates, the grid tray and the cookie cutters paint their own panel over the whole board rectangle (the scene shows around it); the scoops, cards and coins use the counter area of the scene.
9. **Moon and sun.** The scene art keeps the moon (or sun) clear of every control: the controls use the top 90 px, so the moon sits at least 100 px down in the puzzle screens, and the title moon moves to the right of Home.
10. **Tap holds count as moves** for the test hook, because holding a piece changes what the next tap means: `beat` rises when a piece is held or put down.
11. **Gate timing.** The play script waits up to 12 s for each state change (the four cells run side by side) and reports the number of puzzles it really solved.
12. **Dev shortcut.** `?bake=` also opens `cakes`, and seeds a save by solving the earlier puzzles with the game's own rules.
13. **Turn and Flip** repeat quickly (a 100 ms lock instead of 350 ms) because they are meant to be pressed again and again.
14. **Cut on purpose.** The refusal line `tip.jugs.spill` never occurs: a pour only moves what fits, so nothing ever spills (the test `lines-used` lists it as cut). The recipe-book thumbnail for sharing shows each plate with its amount instead of drawing every piece.
15. **Transitions are inert.** The screen that is fading out stops taking taps the moment the next one starts to fade in, so a quick second tap cannot reach a control that is leaving.
16. **Story screens use a taller room.** The beats, the bake, the choice and the mend share the chapter's room but bake it with the counter lip lower (`story: true`), so the room and the figures fill the frame; the puzzle screens keep the high counter that the boards stand on.
17. **Tap and tap** works for every material that places pieces (the walkers solve all 21 puzzles with drags and again with tap and tap); the only gestures that are always drags are the levelling swipe in 1.1, the stroke of a cut in the tray and the sideways slice.

### Review round 1 (two critics): what changed and why

18. **Controls are never covered.** The window's full-screen layer is `pointer-events: none`; only the things in it (items, houses, waiting neighbours) take taps. The play script now checks that every chrome button is the top element at its centre.
19. **A solved puzzle is remembered until Next.** `save.run` keeps the solved board with `done: true`; `resume()` opens it as it was (with Next) and skips a solved puzzle that has no kept board; a deliberate replay (the strip, the book) passes `fresh`.
20. **Lines wait for the voice.** `screens/sequence.js` runs a list of lines: each waits for `speak()` to finish (or for a reading time when the voice is silent or blocked) and a **Next** button skips ahead. The mend, the *got* vignettes and chapter 5's walk use it; the beats and the bake cancel their first-line timer when she taps Next early. The ribbon always shows text at once (the chapter name, then the first line).
21. **Lane house taps** follow the drawn houses (`houseBoxes`), far ones first so the near one wins; a box is widened to 64 px only where that does not reach into a nearer house.
22. **Puzzle changes.** 4.1 is now price 8 with a purse of 5, 5, 2, 1 (only 5+2+1 works; the second 5 is refused); 4.3 is Luke paying twelve for a three-coin bun, with a till of 5, 2, 2, 2, 1, 1 (change nine: 5+2+2 or 5+2+1+1; counting up from three gives 2, 5, 2). 4.2 is *Cookie Cutters* and chapter 4's product *Shaped Cookies*. 2.1's fact is "Yeast is alive. Warm water wakes it." Facts for 5.1 to 5.3 were added. Hint lines say "the three-cup scoop", "on the middle shelf", "Start the loaf rising at beat 0."
23. **First puzzle shows itself.** After 4.5 s without a touch on 1.1 (once per sitting) the ring and the paw carry the scoop to the barrel without making the move; a heaped scoop shows a swipe arrow across its rim.
24. **Figures.** One smooth tapering sleeve (no joint line), a fluffy cuff, mittens with a thumb, gloves with three fingers and a thumb, bare red hands for Luke; heads are about a third of the height; every person has their own eye spacing and size, brow slant, nose, lashes, freckles or stubble (`FACE` in `art/people.js`). Audrey appears as a round portrait in the ribbon row of every puzzle and reacts (thinking, glad); boards that cover the room no longer show heads peeking out.
25. **Counter and chapter card.** The dark foreground under the story counters is a berry cabinet under a cream marble lip. The chapter name is lettered in icing on the counter top, where nobody stands.
26. **Chapter 2 boards.** Rods: a wooden proofing shelf, a brick oven with a glowing floor, a marble bench, dough-shaped rods (rise, bake, glaze), a ribbon of beats and a brass bell. Warm corner: a kitchen with a brick stove, shelves on brackets with brass name plates and glass thermometers (numerals on a pill, kept inside the board). Recipe cards: three arrangements (wide, one row of seven, two rows on a phone) with labels never smaller than 15 px.
27. **Window.** Things on the shelves are about a fifth of the glass wide and sit on doily plates; pink lace hangs from the shelves; the sky follows the chapter's hour (dusk, night, dawn with a low sun, a violet afternoon sun, night). The title lights one more lane window for every neighbour served.
28. **Studio.** Tools are a 3 by 2 grid of round buttons; the chooser is sugar paper; every new cake starts with a glaze so it looks good at once; a glaze works on any tap of the cake; *Keep* needs a cake with decoration; *My cakes* has **Tidy** (tap a cake, answer one question, it is thrown away).
29. **Phone (390 x 844).** The title has the main button and three round ones, so the shop stays in view; round buttons put a 12.5 px word under a smaller picture; sharing plates drop the dial and the name (the face and the tipping pan say who); cutters in the tray shrink until they all fit; sacks scale to the board; the studio uses two tight rows.
30. **Celebrations differ by chapter** and are drawn on a second overlay above the controls (`scene.topFx`): flour puffs, steam, sugar dust, coins, lantern light.
31. **Recipe book.** The page arrows sit in the bottom corners outside the text; the picture is framed; cards share a height and titles clamp to two lines. The new-game question says what is kept (her cakes stay), and its panel has room for both buttons.

Findings not taken as written: "show the served neighbours outside the glass in their glad pose" was met by the lit lane (every served neighbour's house window is lit and answers when tapped, and the title lights one window each); no extra figures were added to the window screen, because the waiting neighbours already stand there and more would cover the display.


### Review round 2 (two critics): what changed and why

32. **The ribbon follows the screen.** `app.open()` clears `app.ribbon` before a new screen opens and sets it again after the old screen's `destroy()` has run (every destroy clears it), so every hint, refusal, fact, choice and rest line is shown as well as spoken on every route. The play script asserts that the ribbon text equals the spoken line after each solve.
33. **Replays never touch the real run.** A replay (Again or Try from the recipe book, or a solved puzzle opened from the strip) keeps its board in `app.replayRun` only; `save.run` and `save.story` are not written. The strip inside a book replay stays a replay. A turn of the iPad reopens the screen with `relayout: true`, which restores the replay board, counts a resting scene's chapter once and does not replay its lines.
34. **Wedges.** A piece on a plate is placed by its centroid taking the element's own scale origin into account, and is scaled by how much of the item it is (a half is as wide as the plate, an eighth a narrow sliver), so every piece sits inside its plate.
35. **Undo and Again on a solved board** recompute the solved flag, hide Next and Another way, and the hint ladder works again. After a solve a hint repeats the done line; with moves made, rung 1 says "Look at the glowing spot." instead of a fixed pre-solve sentence.
36. **Words for every refusal.** A full scoop on the barrel, an empty scoop on the bowl or on another scoop each have a line; the mend question says "{Name} is still waiting." and a reload on the chapter 5 choice goes to the resting scene. New game keeps the old shop's `legacy.loaves` as well as cakes.
37. **No ghost slots.** The cabinet front under every screen is one lit gold inlay with sugar beads. The boards that paint their own panel (tray, cutters, share) stand on a glazed rose-marble slab (`slab()` in `art/svgkit.js`) with the chapter's room showing around it; the warm corner is a three by two grid of units (shelf, name plate, thermometer, bowl) with the stove, window and larder behind; the rods have a lit warm shelf and a flaming oven. The cutters sit in a grid of fixed slots, as big as the room allows, beside a larger dough sheet. The tray puts its number on a square without a cherry.
38. **Portrait and phone.** The share board stacks the cake or pies large on top, the plates below (one row when there are four or fewer), with no dial; the dock buttons have their own row. The rest buttons on a phone are icon over label; Skip sits at the bottom left on a phone instead of over the ribbon; bowl labels wrap and fit; the ribbon is opaque and a little taller so two lines clear its lace edge.
39. **The window.** The glass is narrower so there are two strips: Audrey (about a quarter of the height) and the lamp at the right, the waiting neighbours at the left in a front row and one behind, each with a slot of their own and the loaf drawn in their hands (the three oldest wait at the window, four stand in a row on a phone). Doily plates are laid on the top two shelves from the start (no counters, no outlines of things to win). Lit lane houses are larger and pool light on the snow. The candle stands on the middle shelf; *Carry a loaf to Tristan* sits in the empty half of the top shelf.
40. **Chapters are framed differently.** Audrey is close at the oven (2), small at the queue's side (3), behind the stall's counter (4) and in front of the supper (5); the chapter card moves to where she is not and is outlined so it keeps its contrast. The seven neighbours at the supper differ in pose, prop (a mug, a lantern), size and whether they sit (`SUPPER_LOOK`), in the opening and in the puzzles. The choice and mend buttons stand on the side Audrey is not on.
41. **Studio.** It opens on a cake she can decorate; *New cake* opens the chooser as a sheet beside the tools (a bottom sheet in portrait) so the cake stays in view; toppers move the colours down instead of hiding them. My cakes shows the cakes she kept and one empty plate, and asks before replacing a kept cake (old and new side by side). The draft left by a full case stays in the studio on purpose: it is the cake she was making.
42. **Book and grown-ups.** Cream pages with gilt corners and a leather spine, Biscuit below the book; the grown-ups sheet is opaque cream with a pink rim.
43. **First puzzle.** 1.1 is now **Two Scoops** (target 2, stored solution of four moves): six gestures instead of nine for the same lesson.

Findings not taken as written: the title already shows Audrey at about a third of the screen height (in the shop door with Biscuit), so it was not changed; the puzzle screens keep Audrey as the reacting portrait beside Biscuit because the boards use the room. Unchanged on purpose: 3.3 may be solved by halving every roll (the fewest-cuts idea stays a thing to find, not a rule).

### Window shapes: controls and words belong to the window

Found by the owner on a wide window (start buttons off the screen) and then checked on every screen at 1024x768, 768x1024, 1180x820, 1440x900, 1920x1080, 2560x1080, 600x1400, 390x844, 844x390 and 667x375.

44. **A phone on its side has its own rows.** A window wider than tall and shorter than 480 px (`SIDE_MAX_H`, `layout.js`) is `L.side`, mode `phone`. Two rails of round 60 px buttons stand at the edges (Home, Back, Undo, Again on the left; Sound, Voice and, on a puzzle, Another way, Next and Hint on the right, the last three at 126 px so that the pills fit), the ribbon runs along the top of the middle and the board takes the rest. The strip and the portraits are not shown. `data-side` on the host selects the compact type (19 px ribbon, 15 px round labels, 56 px pieces). Tap floor: 60 px everywhere, 56 px here.
45. **Where things go is a pure function of the window.** `geometry.js` holds the rectangles of the title, the grown-ups note, the new-game question, the chapter name, the choice and the mend, the rest buttons, the studio, the case of cakes and its questions, and the book; `test/geometry.test.js` and `test/layout.test.js` check all of them at the ten shapes, with and without the insets of a notched phone or tablet: whole in the window, 60 px (56 px on its side), not over each other, not over the chrome or the ribbon.
46. **The title keeps its name in view.** The bakery is sized by the window's height as well as its width (the marquee is at least 96 px below the top, 80 px on a phone on its side), and on a phone on its side it stands at the right edge, clear of the buttons. Grown-ups is a pill with its word at full size. Narrow upright windows (600 px) use the three round buttons of the phone.
47. **Narrow portrait windows (under 744 px)** put the strip on a row of its own and the portraits in the top row, so the ribbon has the whole width; Next and Another way stand above Again when they would run into it; Keep and My cakes stand above Undo in the studio.
48. **Things in the picture that can be tapped** (display items, houses, Tristan's hill, neighbours who wait) are given their boxes by `placeHotspots`: whole in the window, clear of every control and of the things that outrank them, at least 60 px, otherwise they stay scenery. Neighbours who wait outrank everything and have a 60 px box each, 62 px apart. On a phone on its side the houses are scenery (the ribbon stands over them), the display has two shelves of six, and the rest buttons stand in the right rail.
49. **What the shapes could not give.** On a phone on its side the time rods (2.3, 2.4, 5.2) shrink their rows to 34 px so that every rod is in the window, and the cookie cutters (4.2, 4.5) are 40 px or less; both are below the 56 px floor, because the boards need more room than 291 px. The coins stand in rows that fit the purse (54 to 72 px on its side, 48 to 56 px on a 390 px phone). The studio's tool labels are 12 px on its side. The three cutters and rods boards at 768x1024 and 600x1400 keep their old sizes (47 to 58 px).
