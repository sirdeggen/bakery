# Audrey's Bakery

A calm iPad game (a PWA) for one very bright five-year-old. Lantern Lane is snowed in. Audrey's small bakery has flour and the last warm oven, and in five chapters she measures, waits, shares, counts and plans so the whole lane is fed. In every chapter the first warm loaf goes to someone she chooses, and the other neighbour can always be mended with a second loaf.

The look is glossy confectionery under blue snow, warm window light against a deep blue night. The game teaches measuring with unmarked scoops, the order of a recipe, what heat does to yeast, halves, quarters and eighths, equal sharing, shapes that fit, and counting up to give change. There are no timers, scores or lives. Hints are free.

## What is in it

- **Story:** an opening, five chapters, 21 designed puzzles on eight hands-on materials (scoops, recipe cards, warm shelves, time rods, knife and plates, a grid tray, cookie cutters, coins), a choice and a mend at the end of every chapter, and a resting scene.
- **Things she builds and keeps:** the shop window (eight lane windows that light one by one, gifts that appear), the recipe book (her own solution to every puzzle), and a decorating studio with a case of 24 kept cakes.
- **Voice:** every instruction is spoken and shown; the voice can be switched off.
- **Grown-ups note** on the title (corner button or a long press on the sign).

Read the design in [docs/DESIGN.md](docs/DESIGN.md).

## Develop

```bash
npm install
npm run dev
```

In development, `?bake=<puzzle id | rest1..rest5 | window | book | studio | cakes>` jumps straight to a screen with a seeded save.

## Test and build

```bash
npm test
npm run build
```

## Acceptance gate

The studio's gate plays the game through real pointer input (`scripts/play.mjs`, which uses `window.__sparkleTest`) in Chrome and WebKit, portrait and landscape:

```bash
npm run build && node ../sparkle-studio/qa/gate.mjs bakery
```

## Icons

`npm run icons` redraws the app icons (`scripts/make-icons.mjs`, no dependencies).
