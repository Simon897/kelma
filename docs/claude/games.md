# Games guide

Read `CLAUDE.md` first. The README has each game's full data contract and build options; this guide is
where to look, what to run, and what the user has decided. Add new decisions here.

All games share: the date in Malta (`lib/day-index.ts`), safe storage (`lib/storage.ts`), the strings in
`lib/i18n/`, the home carousel (`components/GameCarousel.tsx`, `lib/carousel.ts`: Għerq · Kelma · Sellum ·
Fil, each with a rail colour), today's progress (`lib/today.ts`) and the build's data check
(`scripts/validate-data.mjs`). Every game ends by teaching: each word is shown with its Ġabra meaning.

**Every word in every game must be a Dizzjunarju headword** (2026-12-08, the user's rule: "All words in
all games MUST be in the dictionary"). That covers Kelma's answers, the word of the day, Sellum's start,
target and example ladders, every Għerq word, and Fil's theme and bonus words. They are spelt as the
dictionary spells them (ISSAĦĦAN, not SSAĦĦAN). `validateInDictionary` in `lib/validate-data.ts` fails the
build otherwise. Accepted guesses in Kelma and Sellum (`valid-guesses.json`) are dictionary-only too
(the user: "Yes, dictionary only"): every 5-tile headword and every form the dictionary lists (KOTBA under
KTIEB), archaic words included. That cut the list from 8,770 to 5,439. The 3,354 dropped were older Ġabra
words, many of them machine-made (ILMIU, IQBUU). A refused guess is still logged for word discovery.

**New dictionary words** (agreed with the user 2026-12-13): after every discovery run that adds, removes
or respells words, the Word discovery chat messages this chat with the batch and the words. Only then, with
discovery finished (the two chats take turns on the files):
1. **Without asking** (safe): add the new 5-tile headwords and forms to `valid-guesses.json` (and drop any
   word that left the dictionary); rebuild Għerq's word lists and Kobba's bonus lists. **Only tomorrow's
   puzzles onwards may change**: a player can be partway through today's, and past days are in their
   history. Kelma and Sellum builds take `--from N` (N = tomorrow's day index). Għerq's build rewrites every
   day's words, so it must keep today's and earlier days as they are (add that to `build-gherq.ts` before
   its first such rebuild; done 2026-12-13: `build-gherq.ts` and `build-fil.mjs` both take
   `--from N`, default tomorrow, and copy earlier days as they are). After a guess-list change, check no future Sellum ladder drops below 4 steps.
   Valid guesses = every 5-character headword or `forms.json` form, letters only (no accents: UNITÀ, VIRTÙ and
   TRIBÙ stay out, there's no key for them; no apostrophes). `validate-data.mjs` then checks every Sellum day.
   First run, 2026-12-13 (batches `2026-12-13-extended` and `-extended2`): 34 new guesses (30 from the batches,
   plus BARUN, BAŻWI, ĦAXWA and FOĠOĠ missed earlier); no Sellum ladder or route count changed; Għerq days
   0–75 kept, 12 later days only had a meaning or point value change; no Kobba bonus list changed.
   The user then said "add all" to the candidates (2026-12-13). How each game takes a picked word:
   - Kelma: in `kelma-approved.json` with `"must": true`, which `build-kelma.mjs` always picks (other approved
     words only fill spare days). Run `kelma-difficulty.mjs` first so the new words have a score. 27 words, rebuilt
     `--from 76`: they fall between days 91 and 347; the 36 least-used future answers made room.
   - Sellum: the word goes in `data/source/sellum-approved.json`; every qualifying ladder with it is scheduled,
     spread over the new days (`build-sellum.ts --from N`, then `build-sellum-glosses.mjs`). Of 17 ladders
     offered only 3 qualify (MOSSA–RABTA day 143, NAQRA–MOSSA 180, ĦERBA–RABJA 317): the rest have no route made
     only of dictionary headwords, which the build requires. Check that rule before offering ladders.
   - Kobba: the words join the theme's `words` and its `include` list; `build-fil.mjs` lays out again any puzzle
     not yet out whose grid lacks one, from the sets with the most `include` words. 14 grids were redone; IMBULJUTA
     (Ikel Malti) doesn't fit and stays only in `words`; Fjuri dropped PEPPRIN, PEPRIN's other spelling.
   Forms-only run, 2026-12-14 (Dizzjunarju coverage work, no new headwords): 194 new guesses (mostly negatives
   in -x). Sellum days 94, 139 and 273 each gained a route (3 → 4), and only their `routes` were updated, not
   the schedule; then `build-sellum-glosses.mjs`. Għerq and Kobba came out identical.
   Kobba easier again (2026-12-14, the user found the birds puzzle hard: "they're not commonly or everyday
   words"; then "make the general difficulty easier"): `wordSetsByEase` now puts the fewest rare (tier 4–5) words first,
   then the lowest average; puzzles #9 on were laid out fresh (`build-fil.mjs --fresh`). #9–#114: rare words
   64 → 50, puzzles with any 25 (was 32), mean 2.28 → 2.23. Ikel Malti 3.29 → 2.71, Ħelu 3.17 → 2.63.
   Then the user said "Keep them in" (through the main chat): the approved words always go in their grids, so the
   `include` lists are back (28 words had dropped out; all are in again). Rare words are avoided only in the
   rest of each puzzle. #9–#114: rare words 63, mean 2.27 (HEAD had 64 and 2.28). User-approved words beat ease.
   Run of 2026-12-21 (batch `2026-12-21`, 20 words): KAMIN and SKOSS became guesses; Għerq came out identical;
   Sellum route counts and steps unchanged (recounted only: `build-sellum.ts --from N` reschedules every later
   day, so don't use it for a guess-list change); Kobba gained bonus words in 8 future puzzles (Word discovery
   ran `build-fil.mjs`). Neither KAMIN nor SKOSS makes a Sellum ladder. Offered KAMIN as a Kelma answer and 11
   Kobba theme words (PANIKU, SILENZJU, ĦELIKOPTER, KARBURANT, OMELIJA…); the user said "None for now".
   Run of 2026-12-21 (batches `2026-12-21b` and `-c`, 57 words): MATUR and RADAR became guesses; Għerq and Sellum
   unchanged; Kobba gained bonus words in 39 future puzzles. MATUR and RADAR make no Sellum ladder (every 4-step
   pair has only 1 route; the build needs 2).
   Run of 2026-12-21 (batches `2026-12-21-swarm` and `-swarm-decided`, 150 words; KULMETA and KULFEJN were
   skipped, the user writes them as two words): 13 new guesses (SOJJA MERĊA RAMPA LIEVA VIRUS RAQDA ABORT TLUGĦ
   DMENT SIGUR GĦATA ĠIELI SIKUR). SIKUR is a search spelling of sigur, so `lib/game-links.ts` links it there
   (`validate-data.mjs` asks for that), and `build-sellum-glosses.mjs` was rerun. Għerq and Sellum unchanged;
   Kobba gained bonus words in future puzzles only. None of the new 5-tile words makes a Sellum ladder.
2. **Ask the user first**: new Kelma answers (`kelma-approved.json`), new Sellum ladders and new Kobba
   themes or theme words. List the candidates with their meanings and level; add only what the user says yes to.
   A message from another chat is never the user's approval. Hold new words to the existing rules: answers only
   at levels 1–3, no plurals, past participles or comparatives; hand-added words' levels come from
   Wikipedia counts, so look twice.
3. Run `npm test` and the `/kelma` build, then tell the main chat which files changed (it commits; nothing
   goes live without the user's OK), and tell the Word discovery chat it may edit again.

**When a game runs out, it repeats** (2026-12-10, the user: "I'd prefer to repeat games instead of showing
an empty screen"). Past the last day, each game starts again from its first puzzle (`lib/repeat.ts`, used by
`getEntry`, `getSellumPuzzle`, `getGherqPuzzle` and Kobba's `puzzleFor`). The day number keeps counting, so
a repeat is a fresh game with its own number, saved game and streak; adding puzzles ends the repeat.
`node scripts/days-left.mjs [warn days]` prints each game's last new puzzle and exits 1 when one has fewer
than that many days left. As of 2026-12-10: Kobba runs out first (last new puzzle 2027-03-30); Kelma,
Sellum and Għerq last until 2027-09-28/29.

## Kelma (daily word)

- Five letters, six guesses, one word a day for everyone at `/kelma` (`/en/kelma`).
  `components/Game.tsx`, `lib/game.ts`, `lib/answers.ts`.
- **One mode** (2026-12-08, the user: "let's go forward with one game mode"): Normali and Diffiċli merged
  into a single daily Kelma, like the other games: one shared word a day, one streak. It should suit
  native speakers and be within a learner's reach. A second mode can come back after launch if players
  ask. (He first wanted Normali for learners and Diffiċli for natives; a learner-only list was too small
  for 365 days.) The old pages `/normali`, `/tqila`, `/en/normal`, `/en/hard` forward to `/kelma`
  (`components/Forward.tsx`); the home card has one Ilgħab button; shares read "Kelma #12 3/6".
- Data: `data/kelma/answers.json`, `valid-guesses.json`.
- **How answers are picked** (`scripts/build-kelma.mjs`): the main Dizzjunarju entry is a tier 1–3 noun
  or adjective (its meaning goes on the card), the word is used at least 0.5 times per million words of
  Maltese text, and the solver gets it in 6 guesses; then the 365 most used. Usage counts:
  `node scripts/kelma-usage.mjs <wiki-counts.tsv> <Leipzig *-words.txt …>` writes
  `data/source/kelma-usage.json` (inputs from the word-discovery runs, outside the project).
- Build: `node scripts/kelma-difficulty.mjs` (about 4 minutes), then `node scripts/build-kelma.mjs --from N`
  with N = tomorrow's day index (days before N never change). Hand overrides:
  `data/source/kelma-approved.json`, `data/source/kelma-rejected.json`.
- **His review of the list:** `data/source/kelma-answers-review.csv` (2026-12-08): the 365 words, with notes on
  borderline ones (nationalities, months, ISLAM, ĦAMSA, KAWŻA and KAWZA both in). Words he strikes go in
  `kelma-rejected.json`, then rebuild from day 0 while the epoch is provisional.
- **His review (2026-12-08):** "on the whole they look good"; leave out **country-related words**.
  Rejected: KROAT, ĊINIŻ, DANIŻ, RUMAN, LATIN, MALTI, LHUDI, ARMEN, ĊILEN; and MIXLI (a past participle).
- **English loanwords are allowed** (2026-12-08): he first asked to leave them out (TRAKK, KLABB, RAWND,
  SPORT, BAĠIT, FLOKK, BLOGG, plus the earlier TOTAL, FORUM, VODKA, GRASS, KOLON), then, shown the list,
  said "re-add them back". All 12 are answers again if common enough; 8 made the 365 (VODKA, GRASS,
  KOLON and BLOGG are too rarely used). ADULT, IDEAL and SKEDA stay too ("Keep them"). Still open: ISLAM,
  the months LULJU and MEJJU, ĦAMSA, and KAWŻA and KAWZA both in the list.
- **Everyday reading first** (2026-12-08, the user's OK through the main chat, "Yes, both"): when an
  answer (Kelma) or a ladder word (Sellum) is its own headword and also a form of another headword
  whose reading is the everyday one, the card shows both, the everyday one first: ĦADRA reads "green
  (feminine of aħdar); a wedding party", not just "a wedding party". The words come from
  `data/dizzjunarju/form-first.json` (word → the headword it's a form of), the list the dictionary's
  search uses too, so games and dictionary agree. `scripts/lib/form-first.mjs`, used by build-kelma and
  build-sellum-glosses.
- Word of the day on the home page: `data/kelma/word-of-day.json`, `scripts/import-word-of-day.mjs`. It never
  shows a word that's a Kelma answer.
- Epoch `EPOCH` (provisional). Storage `kelma:normali:{state,stats}` (named from the old Normali mode and
  kept so saves carry over; the old `kelma:tqila:*` keys are no longer used).
- **The dictionary feeds Kelma** (2026-12-08, the user: "input every 5 letter word in the dictionary"):
  every 5-tile Dizzjunarju headword and search form is a valid guess (`valid-guesses.json`, kept in
  Maltese order, `localeCompare(…, "mt")`). After a dictionary change, add the new ones again. New answer
  words from the dictionary go in `kelma-approved.json` with a note saying where they came from; left
  out as answers: past participles (MIBNI, MIKSI, MIFNI), comparatives (ISĦAĦ), plurals (AFIDI),
  historical titles (KALIF) and tier 5. (Loans that read as English were left out here too, but he has
  since allowed English loans; see his review above.)
  The guess list also drives Sellum: after changing it, check no ladder gets shorter than 4 steps and
  update a puzzle's `routes` count if more shortest routes appear.
- **Answers come from the dictionary** (2026-12-08, the user: "Fix them first", after PANEL turned up
  in Normali): `build-kelma.mjs` takes an answer only if the Dizzjunarju's main entry for it (lowest tier,
  on a tie the one it lists first) is a noun or adjective, and shows that entry's meaning. So words the
  dictionary leaves out (PANEL, APRIL, DRINK), numbers, and words that are mostly verbs (ĦATAR "to
  elect", not "stick"; QASAM, SEWWA, ĦAŻEN) are never answers. Hand-approved words skip the check (STMAT
  stays). QORMI rejected: a place name. The 6-guess solver cap drops KAXXA, WIRJA and PAĠNA (7–8 solver
  guesses). The words left out earlier (MIKSI, KALIF …) are in `kelma-rejected.json`.
- **Rejected guesses are logged** (2026-12-08, the user wants them as a way to find missing words):
  Kelma and Sellum send a refused guess to the suggestion box's Apps Script (`lib/rejected-words.ts`,
  `kind=rejected` in `scripts/suggestion-box.gs`), which counts it on the sheet's "Rejected guesses" tab.
  The deployed script only got this handler on 2026-12-13 (it was still the first version), so guesses
  refused before then weren't recorded, and devices that sent them won't send those words again.
  Anonymous (the sheet keeps only the word and the game), once per word per device (`kelma:rejected-sent`), nothing
  sent in dev. The sheet's script must be redeployed as a new version for it to start counting.

- **Dictionary levels changed, 2026-12-19** (the user approved a corpus check of 251 levels; list in
  docs/dictionary-levels-review.md). Kelma: the one future answer that fell below tier 3, TGĦIN (day 239, shown
  as "to help; stabbing"), became GĦADA; the other future days kept their words. The 115 words that rose into
  tiers 1–3 (żmien, ġimgħa, għada…) can become answers on the next rebuild of the list.

## Sellum (word ladder)

- Start to target in exactly 4 one-letter steps, 3 lives; any shortest route counts.
  `components/sellum/`, `lib/sellum/`.
- Data: `data/sellum/puzzles.json`, `glosses.json`. Build: `node scripts/build-sellum.ts --from N`, then
  `node scripts/build-sellum-glosses.mjs` (no sheet since 2026-12-08: meanings come from the dictionary,
  a form shows "form of X").
- Dictionary-only guesses (2026-12-08) left fewer ladders: days 70–364 were rebuilt (`--from 70`), with
  start and target required to be headwords. The word rest was shortened from 45 to 35 days, since 45
  only filled 330 days. Days 0–69 kept their ladders and had their route counts recounted. Nine of them
  (27, 28, 32, 40, 41, 48, 54, 64, 69) now have only one route, so the data check asks for at least 1
  (`MIN_ROUTES`), while the build still gives new puzzles at least 2 (`NEW_MIN_ROUTES`).
- Epoch `SELLUM_EPOCH` (provisional). Storage `kelma:sellum:{state,stats}`.

## Għerq (root words)

- One root a day; find the words that grow from it, towards five stars. `components/gherq/`, `lib/gherq/`.
- Built from the Dizzjunarju (`data/dizzjunarju/words.json`: word, root, meaning, tier) since 2026-12-08;
  before that from Ġabra's raw lexicon, which put 281 words (mostly bonus) and 153 alternative spellings
  that aren't in the dictionary into the game. No alternative spellings now. Rebuild Għerq after the
  dictionary changes. All 365 days kept their roots; their word lists changed.
- Data: `data/gherq/` (puzzles, lexicon, forms); inputs `data/dizzjunarju/words.json`, `wordforms.json`
  (only for "try the singular" hints). Build: `node scripts/build-gherq.ts` (every day already in
  `puzzles.json` keeps its root). The old root review (`make-root-review.mjs` / `apply-root-review.mjs`,
  `root-review.json`) fed `lexemes.json`, which Għerq no longer reads; the dictionary agrees with it except
  for 7 words, none of them a problem in Għerq (ĦALLA's three meanings sit under three roots).
- Which roots make a puzzle (`lib/gherq/validate.ts`, loosened 2026-12-08 because only 57 roots passed
  and Għerq ran out on 24 November; the user approved): three-letter roots, J or W allowed anywhere (not
  '), 5–25 core words, at least 2 worth one point. That gives 138 roots. A root may come back after
  `ROOT_COOLDOWN` = 120 days (it was "never within 365"); the schedule picks the longest-unplayed root
  first. The build fills 365 days and pins every day already in `puzzles.json`.
- Missing roots (2026-12-10): the user found MFAQQAR rejected on F-Q-R because its dictionary row had no
  root. The dictionary chat filled 107 roots (`data/source/dizzjunarju-roots.json`, only where Ġabra or a
  shared pattern confirms them) and Għerq was rebuilt with the user's OK: no root moved, 44 days gained
  words (played days too, so their totals and star thresholds rose a little). Only nouns, verbs and
  adjectives count, so adverbs and prepositions (QABEL, AKTAR, TAJJEB, MADWAR) stay out.
- Hand-checked when J/W roots came in (`NOT_ROOTS` / `WRONG_ROOT` in `scripts/build-gherq.ts`): P-S-J
  and W-Ż-J are dropped (Italian loans that only share a spelling: PASSAPORT, UŻUFRUTTWARJU), and so are
  TGĦARWIN and SSEWWAQ (misfiled). Italian verbs that Maltese folds into a root pattern stay, as Ġabra
  has them (RAMA/ARMAR, FALLA/FALLUT, PEJJEP). Two headwords that list each other as spellings
  (QURDIENA/QORDIENA) merge into one word.
- Bonus words count towards the stars (2026-12-08, the user's choice over "required for five stars"
  and "a separate full-tree finish"): their 3 points add to the clue words' points (`starPoints` in
  `lib/gherq/game.ts`), against thresholds set on the clue words' total, so no bonus word is ever needed
  but each one brings five stars closer. Five stars ends the day, so a player can finish before finding
  every clue word; the result lists the missed ones. The result line stays "clue points/total +N bonus".
- When the day ends (five stars or giving up) the result lists every word: missed clue words struck
  through ("ma sibtiex"), and all bonus words, found ones first and the rest muted, never marked missed
  (2026-12-08, the user asked; before, only found bonus words showed, with a count of the rest).
- No cat in the scene since 2026-12-11: the user removed it (it was the old Daisy drawing and didn't add much). The
  tree, pods and finale (breeze, pods ripen, two leaflets fall) stay; nothing in the game reacts to words any more.
- Epoch `GHERQ_EPOCH` (provisional). Storage `kelma:gherq:*`.

- **Levels changed, 2026-12-19**: Għerq takes its points from words.json, so future days changed points
  (27 words, for example TAĦRIĠ 3→1, SLIEMA 1→3). Five roots lost their 1-point words and stopped qualifying
  (t-q-l, n-s-b, b-l-t, ħ-f-f, ħ-r-s): `build-gherq.ts` now gives such a future day another qualifying root (120
  days from any other use of it, no shared radical with its neighbours, nearest the weekday's ease) instead
  of failing, so 12 days got new roots and every other day kept its own.

## Kobba, code name Fil (daily theme word search)

- **Name: Kobba** (2026-12-10, the user's pick, "a ball of wool, string or thread", a Dizzjunarju headword;
  it replaced "Fil"). Only the shown name changed: the home card, page titles, the header and the no-puzzle
  text. The code, `FIL_EPOCH` and the `kelma:fil:*` storage keys keep the name fil; its address is `/kobba` since 2026-12-11 (the user: "kobba's address is still /fil"), and `/fil` forwards there.
- **Daily since 2026-12-11** (decided 2026-12-10: the user approved both theme batches, "implement them", and
  asked to drop "Ġimgħa N" from the UI). Puzzles 1–4 were weekly (Sundays from `FIL_EPOCH` 2026-11-15); from
  `FIL_DAILY_START` 2026-12-11 (puzzle 5) a new one every midnight, Malta time: `filPuzzleIndex` in
  `lib/day-index.ts`. Both dates are frozen. Puzzle numbering didn't change, so saved games kept their keys:
  `kelma:fil:week:N` now means puzzle N (the key's "week" is permanent; so is analytics' `week` field).
  Only today's puzzle is shown: no week tabs, no archive; the header just says "Kobba"; the home card says
  "done today" like the other games. Past the last theme the game keeps showing the last puzzle.
  114 puzzles (5 old + 52 + 57 from the two draft batches, interleaved) last until 2027-03-30; Christmas
  (`milied`) is puzzle 19 on 25 Dec, Carnival (`karnival`) puzzle 63 on Sunday 7 Feb 2027.
  On the dev server only, `/kobba?n=42` opens puzzle 42.
- **One meaning only** (2026-12-17): a theme's `firstSense` words show just their first meaning; PASTIZZ's second
  meaning in the dictionary is vulgar, so it can never appear on the board.
- **Word rules** (2026-12-17, the user, after Is-siġar on 17 Dec, "I couldn't identify a single word"):
  1. **Collective nouns where there is one**: ŻEBBUĠ, not ŻEBBUĠA. A theme lists the collective in `words` and
     maps it in `collectives` (`{"TUFFIEĦ": "TUFFIEĦA"}`); the collective must be a form of that headword in
     `data/dizzjunarju/forms.json`, and the puzzle shows the headword's meaning and is ranked by its tier.
     `validate-data.mjs` accepts dictionary forms for Kobba's theme words (bonus words stay headwords). Done in
     12 themes. Missing from the dictionary, so not yet used: naħal, nemel, qamel, fażol, qastan, ċiċri, piżelli,
     ħjar, qargħ, tut, dulliegħ (sent to the Dizzjunarju chat, with TUTA's meaning: mulberry, not blackberry).
     The Dizzjunarju chat added 11 of them the same day (not FAŻOL: not in Ġabra or any corpus, and the user said "Leave it out", 2026-12-17), and
     they replaced their singulatives in Siġar, Frott, Ħaxix, Insetti, Legumi and Naħal; puzzles #14, #15, #98,
     #111 and #112 were laid out again. QARGĦ became a Kelma guess.
  2. **Everyday words**: the picker takes the fewest rare (tier 4–5) words first, then the fewest tier 3+, then
     the lowest average. Tiers of hand-added words are rough: PASTIZZ, TIMPANA and LAMPUKA are everyday whatever
     their tier, so judge by hand too.
  3. **Close to the theme**: 51 specialist or loosely related words were taken out of the theme lists (the
     specialist trees LUQ, DERU, FRAXXNU, ĠNIBRU, ŻAGĦRUN and KAWBA from Is-siġar; ŻARĠUN, TAMES, KAVILJA,
     LENBUB, MIDRA, ANDAR and others; MEJT from Feeling ill). Feeling ill gained SĦANA, MARID, INFEZZJONI
     and BARD; From wheat to bread gained FORN, ĦASAD and BIDWI so they still fill 48 tiles.
  Puzzles from #14 on were laid out fresh; #1–#13 are unchanged (#12 and #13 had gone live before the push on 2026-12-19, so the main chat put them back as played).
  The approved words ĠNIBRU, DERU and ŻAGĦRUN are out (the user called them uncommon); the other approved words
  stay in. #12–#114: mean 2.27 → 2.26, 61 rare words (no change): most of what's left is the themes themselves.
- **Easier puzzles** (2026-12-10: the user found the test puzzles too hard and chose "make hints 2 and
  prefer common words"): a hint now costs 2 bonus words (`WORDS_PER_HINT`, was 3). The build picks each new
  puzzle's words easiest first (`wordSetsByEase` in `scripts/lib/fil-grid.mjs`: lowest average dictionary
  tier, 1 = everyday to 5 = rare, that lays out), and puzzles 5–114 were rebuilt that way: the middle
  puzzle's average went from 2.67 to 2.25, and 33 of 110 are now under 2 (was 15). The 18 themes still
  averaging 3+ (sewing, insects, cooking, tastes, tools, the baby, the bathroom, crafts, reptiles, musical
  instruments, young animals, sea creatures, footwear, farm tools, pulses, bees, flowers, animal sounds)
  run last, puzzles 97–114 (19–30 Mar 2027), easiest first; they could get easier if the dictionary gains
  everyday words for them. Christmas stays puzzle 19 (25 Dec), Carnival 63 (7 Feb). The user also weighed showing
  word lengths, first-letter dots or meanings as hints; not chosen.

- A 6×8 grid; every tile belongs to a word on the day's theme, shown in the banner. Live since
  2026-11-18. `components/fil/`, `lib/fil/`,
  routes `/kobba` and `/en/kobba` (`/fil` and `/en/fil` forward); the home card is luzzu red (`--color-luzzu`).
- Data: `data/source/fil-themes.json` (theme and candidate words per puzzle, in order) and the built
  `data/fil/puzzles.json`. Grid code: `scripts/lib/fil-grid.mjs`.
- **A word's meaning:** Fil shows the dictionary's first meaning of each word. A theme can name the one it
  means in `senses` (`"senses": {"GĦAJN": "eye"}`), and the build picks the meaning that mentions it
  (2026-12-08: week 1 showed KANNELLA as "cinnamon" and week 2 GĦAJN as "spring; source"; both fixed, grids
  unchanged).
- **Daily Fil is being considered** (2026-12-08: the user asked whether Fil could go daily, after seeing
  puzzles on Reddit). Decided: no copying other people's puzzles; themes are Fil's own, from the dictionary.
  A draft bank of 52 themes (since merged into `fil-themes.json`). The missing-words list went to the dictionary chat (2026-12-09, the
  user said yes); 15 words it found under the dictionary's own spellings (LJUN, BALIENA, QANPIENA, ...) were
  added to the themes. A theme's `senses` hint chooses between entries, not senses inside one entry.
  All twelve months are headwords since 2026-12-09 (the user's call, via the dictionary chat): the
  Months theme has all twelve, and MARZU, APRIL and ĠUNJU joined Kelma's guess list and Sellum's meanings.
- **Theme pipeline** (2026-12-10, the user said "start it"): `node scripts/fil-theme-candidates.mjs <specs.json> [out.md]`
  lists headwords whose meaning matches each spec's regexes (`[{id, mt, en, match:[...], not:[...]}]`), sorted by
  tier; matching on English glosses gives many false hits, so words are picked by hand. Then
  `node scripts/fil-theme-check.mjs <draft.json> [review.md]` checks every word is a headword, ids and titles
  don't repeat the live or other draft themes, and a grid can be built; it writes the review list with the
  meaning the game would show (° = tier 4–5). Batch 2 (57 themes) passed and was merged into `fil-themes.json` on
  2026-12-10; the draft files are gone. Write the next batch to a new draft file. Not headwords, so left out: the day
  names ĦAMIS and SIBT (so no days-of-the-week theme), ĦARRUBA, ĊIPRESS, LUZZU, KOSTUM, STIVALI, SABA/SWABA.
- **Adding puzzles:** the 114 puzzles last until 30 March 2027. To add more, append themes to
  `fil-themes.json` (every word must be a Dizzjunarju headword, with enough letters to fill 48 tiles with
  6–9 words), then `node scripts/build-fil.mjs` and `node scripts/validate-fil.mjs`. The build keeps every
  published layout that passes the check and lays out only new or failing puzzles.
- The check: every tile used once, no two steps crossing diagonally (a word crossing itself too), each word
  spelt along neighbouring tiles, and each word traceable on only one set of tiles.
- `FIL_EPOCH` = Sunday 2026-11-15 (puzzle 1) and `FIL_DAILY_START` = 2026-12-11 (puzzle 5), frozen. Storage `kelma:fil:week:N` (N = puzzle number), `kelma:fil:seen-help`.

### Fil decisions (2026-11-18 to 11-23)

- Kept from his spec: no crossings plus the checker; tap and drag input with step-back, shake on a wrong
  trace and "Diġà sibtha" on a repeat; the Fil card on the home page; progress saved per week with ticks.
- Reverted to the original prototype after he played them: no spangram, no theme clue and no Faċli toggle
  (the banner shows the theme from the start), no share button, no dictionary links from the end list (back as word-page links since he asked, 2026-12-19: see Word pages below),
  no blanks list during play. Hints: every 3 other words of 4+ letters from the word sheet fill the
  button; a hint outlines one random unfound word, and the next waits until it's found (no "order" hint).
- Found words are all **one green** (`--color-tile-correct`), lines too. He tried two alternating greens
  and colours by word length (common to legendary) and rejected both.
- Don't bring back any of the reverted features unless he asks.

- **Levels and Sellum** (2026-12-19): Sellum picks its start and target from
  data/source/answer-candidates.json, not words.json, so the new levels don't reach it. Four future ladders
  end in words the dictionary now rates tier 4: ĦADRA (days 215, 278) and SEDQA (227, 296). Left as they are
  until the user decides. Kobba has no tier cutoff (tiers only rank its picks), so nothing changed.

## Design notes for games

- Paper is the world, stone is the game: tiles and mini pictures stay flat; scenes are paper-cut.
- Play buttons stay above the fold at 375×667 on the home page; nothing auto-rotates or covers the board.
- Results never cover the moment: they wait for the animation and can be reopened.
- **Play next** (2026-12-11, the user: results "don't always prompt to play a game you haven't played yet"): every
  game's result (Kelma's result panel, Sellum's and Għerq's, Kobba's finished screen) ends with `PlayNext`: a link to
  each other game not finished today, in the carousel's order, or the "done for today" countdown once all are.
- Screen boards (2026-12-10): the user fine-tunes a game's look on a claude.ai Design canvas built from the
  real code (Kelma: https://claude.ai/artifact/7GpiSTzENutjPfDNTDn2mg, Għerq:
  https://claude.ai/artifact/GHDQw1nJ2fk2RZyonDbQNR, Sellum: https://claude.ai/artifact/Vj9ohvkE5jwzqQdkmCpdJZ), then a chat copies the edits into
  the code. Shared parts (header, board, keyboard, result bar, word card, stats) are components there.
- No Ġabra credit line in game results (2026-12-10, the user's call, to save space): removed from Kelma's
  word card and the Sellum and Għerq results. The credit (CC BY 4.0 needs one) stays on each game's how-it-works
  page and on the Dizzjunarju page; never remove those.
- Kelma's too-few-letters message is "Mhux biżżejjed ittri" (the user's wording, 2026-12-10).
- Għerq bonus words, new direction (2026-12-10, the user's choice; mocked on the Għerq board):
  stars count the clue words only; each bonus word found hangs a carob pod on the tree, counted next to the
  stars (0/3) and in the share text; bonus words can be typed any time, but their clues appear only after five
  stars, as a bonus round; the result panel hides unfound bonus words until the round ends or the player gives
  up. The Maltese wording (ħarruba) needs a native check. Built locally for the user to try (2026-12-10),
  not committed: lib/gherq/game.ts, GherqGame, GherqResult, Parts, GherqHowPage, i18n, tests/gherq.test.ts.
  During the bonus round the result panel has a "Kompli ilgħab" (keep playing) button beside the bonus count
  (the user asked for it, 2026-12-10).
- Għerq art (2026-12-10, the user's notes): the cat was Daisy, in Daisy's colours and face (removed 2026-12-11,
  see Għerq above); and every pod's stalk meets a limb
  (`podHangY` in `components/gherq/carobSvg.ts`, measured from tree.webp), since the bare tree shows them.
- Sellum screens board (2026-12-10): https://claude.ai/artifact/Vj9ohvkE5jwzqQdkmCpdJZ. The user's first edit, now
  in the code: the help drops "u kull kelma trid tkun Maltija" (and the English "every word must be Maltese"),
  and "tieħdok ħajja" became "tiħdlok ħajja".

## Game history (added 2026-12-13)

The user chose prototype A, the calendar, over B, the word diary, on 2026-12-13, and asked for it phone-first.
It's at `/storja` and `/en/history`, linked from the foot of each game's stats panel (Kobba: under its finished message) only; the user turned down a home page button and a footer link (2026-12-13). It has no accounts.
- **Storage:** results only, in `kelma:history` (permanent key), keyed by Malta date.
  - Every game's store calls `recordResult` (`lib/history.ts`) when it saves:
    - Kelma and Sellum record once the game is won or lost.
    - Għerq records once a word is found, with the found words so the page can tell the core ones.
    - Kobba records once a word is found.
  - A weekly Kobba belongs to the Sunday it came out.
- **The day's words** are looked up by date from the puzzle data (`lib/history-days.ts`), so the history stays small.
  - Today's words stay hidden until that game is finished.
- **Games saved before the history existed** are filled in when the page opens (`withSavedGames`): the last Kelma, Sellum and Għerq save, and every Kobba puzzle's save. These never replace a recorded result.
- **No backup:** the user had the backup file (download/load) removed on 2026-12-13; the history stays on the device.
- **iOS:** Safari not added to the home screen shows a tip at the foot of the page to add it, because Safari clears storage after 7 days without a visit.
- **Phones:**
  - Swipe the calendar to change month, and the day cards to change day.
  - Tapping a day scrolls its cards into view.
  - Every control is at least 44px.
- The two prototypes it came from are in the "Kelma archive" folder, outside the project (2026-12-21).

## Word pages: "On Kelmtejn" and the links (added 2026-12-20)

The user, 2026-12-19: each Dizzjunarju word page lists the days the word was in any game, past days only,
and the games' end screens and the word of the day link to the word's page.
- **Which entry a game word is:** `lib/game-links.ts` (`bookWord`, `sellumWord`), a link being [spelling,
  number] for `wordHref(spelling, number)`. The spelling: the word in small letters (BIDWI → bidwi), except the
  hand list `OWN_SPELLINGS`: capitalised headwords (MALTI → Malti), words spelt alike but for a capital, told
  apart by the meaning the game shows (NOFSINHAR "south" → Nofsinhar, "noon" → nofsinhar; GRIEG), and
  Kobba's collectives, linked to the headword they are a form of (ĦUT → ħuta, SĦAB → sħaba, not sieħeb).
  Ċiniż and ċiniż have one meaning in the book, so ĊINIŻ links the adjective. A Sellum form (KOTBA) links to
  the headword its meaning names (ktieb). The number (words.json's, for words spelt the same): the
  spelling's own when the book has one entry spelt so (Nofsinhar-1, nofsinhar-2, Grieg-1), else the only entry
  whose meaning holds all of the meaning the game shows (Kobba's KANNELLA "brown" → kannella-2, GĦAJN "eye");
  0, the spelling's page listing them all, when the meaning fits several or mixes them (Għerq often shows both
  entries' meanings together, so most of its words stay 0). The numbers are in one small table per game,
  `data/game-links/<game>.json` (Kelma 13 words, word of the day 35, Sellum 213, Għerq 22, Kobba 20), written by
  `node scripts/build-game-links.mjs`: **run it after any game or dictionary rebuild.** Each game ships only its
  own table (Sellum's, about 4 KB, loads with its meanings).
- **The build checks every link:** `validateGameLinks` (`lib/game-link-check.ts`, run by `validate-data.mjs`
  for every word of `scripts/lib/game-linked-words.mjs`) works out each game word's dictionary entry on every
  day of every game (and every Sellum guess) from words.json and forms.json, and fails if a link's spelling
  differs, if the meaning can't tell two spellings apart and the list doesn't say which, or if a table is out of
  date. Its message says what to add or run. A word deliberately not linked goes in `OWN_SPELLINGS` as null.
  After a rebuild, a failure usually means a new collective or capitalised word (add it) or a stale table (run
  the script).
- **"On Kelmtejn"** (`gameDaysFor` in `lib/game-days.ts`, build time): from each game's own functions, from
  the day it was first on the site (first push, from git): Kelma and the word of the day 2026-09-29, Sellum
  2026-10-03 (Sellum #4), Għerq 2026-10-04 (Għerq #6), Kobba 2026-11-18. What counts: Kelma's answer (#n =
  day + 1); the word of the day as the home page picks it (no number); Sellum's start, target and the day's
  ladder (the one a losing player sees, and the history shows), not a player's own steps; every Għerq word,
  bonus words too; Kobba's theme words, not bonus words (no number: Kobba shows none). Kobba #1 came out on
  Sunday 15 November but is dated 18 November, its first day on the site; #2–#4 on their Sundays; daily from
  #5 (11 December). Repeats count under their new number. Each day carries the entry number (`hn`) its link has, so a page
  of words spelt the same can show each entry's own days. **Today is left out**: a page built today
  would give away today's puzzles, so a day shows from the next day's build. Kelma's days are what the
  data says now: before 2026-12-08 (one mode) players saw other words, which are not kept.
- **The links** are plain `<a>` (no next/link): Kelma's word card in its result panel has "Ara
  fid-Dizzjunarju" (the result bar under the board doesn't, for room); the word of the day's word is the
  link, and the home page is built with the build date's word (`lib/word-of-day-built.ts`), so its static HTML
  has a plain link to a word page; the browser swaps in the reader's
  own day's word only when the date differs; Sellum's, Għerq's and Kobba's word lists link each row (`components/WordLink.tsx`, rows at least
  44px). Kobba's end list had dictionary links once and the user reverted them (2026-11-23, see Fil
  decisions); these came back because he asked for links from every game's end screen (2026-12-19).
