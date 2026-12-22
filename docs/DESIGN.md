# Audrey's Bakery: design document

Repo id `bakery` (hub tile "Bakery"). In-game title: **Audrey's Bakery**. This document is complete enough for one engineer to rebuild the game with no further questions. It is binding together with `sparkle-studio/docs/BIBLE.md` and the "bakery" brief. Where this document says "choose", the choice is made; do not reopen it.

Executable references live in `docs/reference/` (plain Node, no dependencies): `puzzles-data.mjs` (all puzzle data), `solvers.mjs` (BFS and search solvers for every puzzle type), `story.mjs` (every spoken line in final wording), `puzzles.json` (data plus one stored solution plus statistics) and `verify.mjs` (`node docs/reference/verify.mjs` proves all 21 puzzles solvable, replays stored solutions, and checks every line is at most 12 words). The build moves these into `src/games/bakery/data/` and `test/`; the tables in this file are generated from them, so if the two ever disagree the `.mjs` files win.

## 0. The game in one paragraph

Snow has closed Lantern Lane for three days. Audrey's small bakery has flour and the only oven still warm. Over five chapters (dusk, night, dawn, afternoon, night again) she measures, waits, shares, counts and plans so that the whole lane is fed, and in each chapter the first warm loaf goes to someone she chooses. The puzzles are real small problems with real mathematics in them (measuring with unmarked scoops, recipe order and oven timing, equal sharing and fractions, shapes that fit, change from coins), each presented as a physical material that shows what is wrong by itself. What she makes stays: a lit shop window with a lane of windows behind it which glow one by one, and a recipe book which keeps every solution exactly as she found it. A cake-decorating studio is open from the first minute.

**Pillars.** (1) A puzzle is a table of real objects, never a form. (2) The material is the teacher: scoops spill, doughs sulk, scales tilt, grooves show equal squares; there is no buzzer, X, score or lost life. (3) Warm light against blue snow: every screen is an illustration someone would frame. (4) One virtue, diligence and sharing, shown by what she does with her hands and by who gets the first loaf. (5) Calm: nothing is timed, nothing nags, nothing is locked in view.

---

## 1. Audit: what stays, what goes, and why

The current build (`v1`, 8 files in `src/games/bakery/`, about 3 300 lines) is a shop loop: neighbours arrive on a beat timer, she stirs, shapes, bakes and bags, then counts coins into a box, and spends coins on upgrades and hired helpers. It has no chapters, no story, no puzzles, no hints and no building that persists beyond a counter of coins. I played it at 1024x768 and 768x1024: beige paper, peg dolls, a 580 px card with a 400 px empty panel beside it, and a shop menu whose four cards float in a blank page.

| Thing in v1 | Verdict | Reason (rule it breaks, or why it earns its place) |
|---|---|---|
| Shop loop on beat timers (`REST_BEAT`, `WARM_BEAT`, neighbours arrive when a timer fires) | **Goes** | Calm rule: nothing happens on the world's clock; the game now moves only when she acts. Oven colour that deepens "by itself" was the only timer she could not stop. |
| Coins, price dial (1/2/3), upgrades (window, bench, rolls, oven, 6 to 14 coins), hired helpers (Mia, Daddy, Mommy, Luke, 6 to 12 coins) | **Goes** | A currency to grind, a progression to buy, and automation that plays the game for her. Coins return only as an exact-change lesson in chapter 4, never stored. Cast members are neighbours, not hired labour. |
| "Ledger" close-of-day summary and the `days`, `sold`, `spent` counters | **Goes** | Scores in disguise. |
| Ovens that reach "deep gold" and "never burn" (`OVEN_DEEP`) | **Goes** | Colour was decoration with no consequence. Heat becomes a real idea: yeast and the oven, chapter 2. |
| Order cards (a neighbour wants 1 to 3 goods) | **Goes**, the idea is rebuilt | Shopping lists are replaced by sharing, counting and recipes where the answer is discovered. |
| Matter.js dough physics (`stage.js`, `kit/physics.js`, dependency `matter-js`) | **Goes** | Squashy balls in a bowl decorate; nothing teaches. The bundle loses about 80 kB. Soft motion is now hand-written tweening. |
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

Voice ids in the tables are the `who` values for `speak(text, who)`. Every line is at most 12 words (checked by `docs/reference/verify.mjs`). Lines containing "Tristan" and "Luke" are spoken as written. Each spoken line is also shown on the line ribbon; tapping the ribbon or its speaker icon repeats the most recent line.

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
| 1.1 Three Scoops | Three cups of flour. Scoop, level, and tip it in. | Look at the scoop, then the barrel. | Three cups, and every one level. | tip: A heaped scoop is too much. Swipe across to level it. |
| 1.2 Two Sizes | Seven cups. You have a small scoop and a big one. | Which scoop makes fewer trips? | Seven cups, in only three scoops. |  |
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
| 2.1 The Recipe in Order | Put the steps in order. The dough will show you. | Which step can happen first? | Every step was ready for the next. | fact: Yeast eats sugar. Warm water wakes it. |
| 2.2 The Warm Corner | Find each bowl a spot that suits its dough. | Fire warms. Windows chill. Try a few spots. | Each dough has a place it likes. | fact: A cool rise is slow, and slow bread tastes richer. |
| 2.3 Out by the Bell | Everything out before the bell. The oven holds one tray. | Which tray rises fastest? Start it first. | Every tray came out before the bell. |  |
| 2.4 Just in Time | A shorter night, the same oven. Make it fit. | The oven should never sit idle. | Not one beat was wasted. |  |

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
| 3.5 Eight Slices, Three Cuts | Eight friends, one cake. The knife is dull: three cuts only. | A cake is tall as well as wide. | Eight slices from only three cuts. | limit: The knife is dull. Three cuts only. |

#### Chapter 4: The Lane Stall

*Scene:* Stall in the lane, late afternoon. *Chapter product on the shelf:* Star Cookies.

| id | voice | line |
|---|---|---|
| `c4.intro.1` | Narrator | By afternoon, Audrey had a stall in the middle of the lane. |
| `c4.intro.2` | Mia | We are making lanterns for a supper in the snow! |
| `c4.intro.3` | Narrator | Everyone would bring something. Audrey would bring bread and star cookies. |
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
| 4.1 Counting Out | A bun costs six coins. Count six from the purse. | Big coins count for more. | Exactly six. The bun is paid for. |  |
| 4.2 Star Cutters | Fill the whole dough sheet. Every cutter must fit. | Start in a corner. Which cutter fits there? | Not a scrap left over. | fact: Shapes can fit together with no gaps.<br>tip: Tap a cutter to turn it. |
| 4.3 Counting Up | Luke pays ten for a seven-coin bun. Give him change. | Count up from seven to ten. | Seven and three make ten. | fact: Count up from the price to what they gave. |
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
| `sys.newGameAsk` | Narrator | Start the story over? Your window and recipe book will be cleared. |
| `sys.pause` | Narrator | Biscuit has curled up. Perhaps this is a good moment to rest. |
| `sys.newPage` | Narrator | A new page was added to the recipe book. |
| `sys.kept` | Narrator | Kept for the window shelf. |
| `sys.hint1` | Narrator | Look here. |
| `sys.hint3` | Narrator | Watch. |
| `sys.freeIntro` | Narrator | Choose a cake, then glaze, pipe and sprinkle. |
| `sys.windowIntro` | Narrator | The window shows everything you have made. |
| `sys.bookIntro` | Narrator | The recipe book keeps every way you solved it. |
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
| `tip.shelves.awake` | Bubbling nicely. |
| `tip.shelves.tired` | Too hot. This yeast has stopped. |
| `tip.shelves.mend` | A fresh pinch of yeast mends it. |
| `tip.shelves.melt` | Too warm. The butter is melting. |
| `tip.shelves.firm` | Cool and firm. |
| `tip.shelves.slow` | Slow and steady. |
| `tip.rods.rising` | That tray is still rising. It cannot bake yet. |
| `tip.rods.ovenBusy` | The oven holds one tray at a time. |
| `tip.rods.shelfFull` | The warm shelf holds two trays. |
| `tip.rods.late` | That would finish after the bell. |
| `tip.rods.hands` | Only one pair of hands. One glaze at a time. |
| `tip.share.knife` | The knife slides to the middle by itself. |
| `tip.share.left` | A piece is left on the board. |
| `tip.tray.drag` | Drag along the lines to cut. |
| `tip.tray.sizes` | Pieces need the same number of squares. |
| `tip.cutters.room` | No room there. Try another spot. |
| `tip.coins.drop` | Drop coins on the counter. |
| `tip.coins.over` | That is more than the price. |
| `tip.coins.change` | Now count up to what Luke gave. |

#### Button and label words (icon plus one or two words; each is also the accessible name)

| Control | Label | Where |
|---|---|---|
| Home | Home | top-left on every screen |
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
