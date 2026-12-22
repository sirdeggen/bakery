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
