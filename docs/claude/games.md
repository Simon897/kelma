# Games guide

Read `CLAUDE.md` first. The README has each game's full data contract and build options; this guide is
where to look, what to run, and what the user has decided. Add new decisions here.

All games share: the date in Malta (`lib/day-index.ts`), safe storage (`lib/storage.ts`), the strings in
`lib/i18n/`, the home carousel (`components/GameCarousel.tsx`, `lib/carousel.ts`: Għerq · Kelma · Sellum ·
Fil, each with a rail colour), today's progress (`lib/today.ts`) and the build's data check
(`scripts/validate-data.mjs`). Every game ends by teaching: each word is shown with its Ġabra meaning.

## Kelma (Normali and Diffiċli)

- Five letters, six guesses; Diffiċli is still `tqila` in code and URLs. `components/Game.tsx`, `lib/game.ts`.
- Data: `data/kelma/normali.json`, `tqila.json`, `valid-guesses.json`.
- Build: `node scripts/kelma-difficulty.mjs` (about 5 minutes), then `node scripts/build-kelma.mjs --from N`
  with N = tomorrow's day index (days before N never change). Hand overrides:
  `data/source/kelma-approved.json`, `data/source/kelma-rejected.json`.
- Word of the day on the home page: `data/kelma/word-of-day.json`, `scripts/import-word-of-day.mjs`. It never
  shows a word that's a Kelma answer.
- Epoch `EPOCH` (provisional). Storage `kelma:{normali,tqila}:{state,stats}`.

## Sellum (word ladder)

- Start to target in exactly 4 one-letter steps, 3 lives; any shortest route counts.
  `components/sellum/`, `lib/sellum/`.
- Data: `data/sellum/puzzles.json`, `glosses.json`. Build: `node scripts/build-sellum.ts --from N`, then
  `node scripts/build-sellum-glosses.mjs <xlsx>`.
- Epoch `SELLUM_EPOCH` (provisional). Storage `kelma:sellum:{state,stats}`.

## Għerq (root words)

- One root a day; find the words that grow from it, towards five stars. `components/gherq/`, `lib/gherq/`.
- Data: `data/gherq/` (puzzles, lexicon, forms); inputs `data/source/lexemes.json`, `wordforms.json`,
  `word-sheet.json`, `root-review.json`. Build: `node scripts/import-gabra.mjs <dump folder>`, then
  `node scripts/build-gherq.ts` (played days keep their root). Root review:
  `make-root-review.mjs` / `apply-root-review.mjs`.
- The cat Daisy lives in this scene (`components/gherq/Cat.tsx`); `?catdebug` on `/gherq` in dev.
- Epoch `GHERQ_EPOCH` (provisional). Storage `kelma:gherq:*`.

## Fil (weekly theme word search)

- A 6×8 grid; every tile belongs to a word on the week's theme, shown in the banner. Live since
  2026-11-18: a new puzzle every Sunday at midnight, Malta time. `components/fil/`, `lib/fil/`,
  routes `/fil` and `/en/fil`; the home card is luzzu red (`--color-luzzu`).
- Data: `data/source/fil-themes.json` (theme and candidate words per week, in order) and the built
  `data/fil/puzzles.json`. Grid code: `scripts/lib/fil-grid.mjs`.
- **Weekly job:** the five puzzles last until Sunday 13 December 2026. To add weeks, append themes to
  `fil-themes.json` (every word must be a Dizzjunarju headword, with enough letters to fill 48 tiles with
  6–9 words), then `node scripts/build-fil.mjs` and `node scripts/validate-fil.mjs`. The build keeps every
  published layout that passes the check and lays out only new or failing weeks.
- The check: every tile used once, no two steps crossing diagonally (a word crossing itself too), each word
  spelt along neighbouring tiles, and each word traceable on only one set of tiles.
- `FIL_EPOCH` = Sunday 2026-11-15 (week 1), frozen. Storage `kelma:fil:week:N`, `kelma:fil:seen-help`.

### Fil decisions (2026-11-18 to 11-23)

- Kept from his spec: no crossings plus the checker; tap and drag input with step-back, shake on a wrong
  trace and "Diġà sibtha" on a repeat; the Fil card on the home page; progress saved per week with ticks.
- Reverted to the original prototype after he played them: no spangram, no theme clue and no Faċli toggle
  (the banner shows the theme from the start), no share button, no dictionary links from the end list,
  no blanks list during play. Hints: every 3 other words of 4+ letters from the word sheet fill the
  button; a hint outlines one random unfound word, and the next waits until it's found (no "order" hint).
- Found words are all **one green** (`--color-tile-correct`), lines too. He tried two alternating greens
  and colours by word length (common to legendary) and rejected both.
- Don't bring back any of the reverted features unless he asks.

## Design notes for games

- Paper is the world, stone is the game: tiles and mini pictures stay flat; scenes are paper-cut.
- Play buttons stay above the fold at 375×667 on the home page; nothing auto-rotates or covers the board.
- Results never cover the moment: they wait for the animation and can be reopened.
