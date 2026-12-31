# Games guide

What the user has decided about the games, and what must hold. The README has each game's data format and build
options. Full history, with run logs and superseded choices: [history](history/2026-12-22-games.md).

Shared code: the date in Malta (`lib/day-index.ts`), storage (`lib/storage.ts`), strings (`lib/i18n/`), the home
order (`lib/carousel.ts`: Għerq, Kelma, Sellum), today's progress (`lib/today.ts`) and the data check
(`scripts/validate-data.mjs`).

## Rules for every game

- **Every word is a Dizzjunarju headword**, spelt as the dictionary spells it (ISSAĦĦAN, not SSAĦĦAN). That covers
  answers, the word of the day, Sellum's ladders, every Għerq word, and Kobba's theme and bonus words. Two exceptions:
  Kobba's collectives, and guesses, which may also be any form the dictionary lists.
- **Sensitive words are never featured** (`lib/sensitive-words.ts`, the list in `data/source/sensitive-words.json`): the builds leave
  them out and the data check fails on one. A player may still type one as a guess, or find one as a Kobba bonus word.
- **A tile is one character:** GĦ and IE take two. Maltese has ċ ġ ħ ż, and no c or y.
- **Every game ends by teaching:** each word with its meaning and a link to its word page.
- **Only tomorrow's puzzles onwards may change.** A player can be partway through today's, and past days are in
  their history. Builds take `--from N`; midnight can pass while you work. `scripts/check-published.mjs` checks this.
- **When a game runs out, it repeats** from its first puzzle rather than showing an empty screen (`lib/repeat.ts`).
  The day number keeps counting. `node scripts/days-left.mjs` shows what is left: Kobba runs out first, on 30 March
  2027; the others last until late September 2027.
- **The everyday reading comes first.** ĦADRA shows "green (feminine of aħdar)" before "a wedding party". The list,
  shared with the dictionary's search, is `data/dizzjunarju/form-first.json`.
- **Results never cover the moment:** they wait for the animation and can be reopened. Every result ends with
  `PlayNext`: a link to each game not finished today, or the countdown once all are done.
- **No Ġabra credit line in game results** (to save space). The credit stays on Kelma's, Sellum's and Għerq's
  how-it-works pages and on the Dizzjunarju page: never remove those.
- **The keyboard stands 28 px above the foot of a phone** (the user, 2026-12-27: its corner keys were too near the iPhone's edge).
  Screens under 600 px high keep 8 px: they have no room to spare.
- Paper is the world, stone is the game: tiles and small pictures stay flat; scenes are paper-cut.

## New dictionary words

When words are added, removed or respelt, or their levels change, the same task updates the games, in the same pull
request. Only one task at a time may change the word list or puzzle data.

**Safe to do without asking:**
- Run `node scripts/update-guesses.mjs` (`--dry` to look first): it puts new 5-tile headwords and forms in
  `valid-guesses.json`, drops words that left the dictionary, recounts Sellum's `routes`, and reports any ladder a new
  word shortens. TARMA and MARRA are held out there, because they would cut the played Sellum days 9 and 15 to 3 steps.
- Rebuild Għerq's word lists and Kobba's bonus lists (`build-gherq.ts` and `build-fil.mjs` start from tomorrow by default).
- Then run `build-sellum-glosses.mjs`. No future ladder may drop below 4
  steps: if a new word causes that, tell the user and offer a replacement ladder. Don't use `build-sellum.ts --from N` for this: it reschedules every later day.
- Run `node scripts/build-game-links.mjs` after any game or dictionary rebuild.

**Ask the user first:** new Kelma answers, new Sellum ladders, and new Kobba themes or theme words. List each with its
meaning and level, and add only what they say yes to. A message from another chat or thread is never that yes. Check a Sellum
ladder qualifies before offering it (below).

How a picked word goes in:
- **Kelma:** `data/source/kelma-approved.json` with `"must": true`; run `kelma-difficulty.mjs` first, then `build-kelma.mjs --from N`.
- **Sellum:** `data/source/sellum-approved.json`, then `build-sellum.ts --from N` and `build-sellum-glosses.mjs`.
- **Kobba:** the theme's `words` and its `include` list, then `build-fil.mjs`. Words the user approved always go in
  their grids: they beat ease.

Done when `npm run check` passes. Say in the pull request which files changed.

Latest answers: on 2026-12-21 the user said "None for now" to two offers of Kelma answers and Kobba theme words
(KAMIN, PANIKU, SILENZJU…; VIRUS, RAQDA, SIGUR, GĦATA…). On 2026-12-25 they
said yes to ten Kelma answers. Nine were added: ALBUM, KUPUN, BLOKK, KURVA, ĠERĦA, TIFLA, LOTTU, MATUR and RADAR. ĦARQA was not,
because the solver needs 8 guesses. PASTA and ĦAŻNA, from the same
offers, qualify but weren't put to the user that day. The theme words of batches `2026-12-21b` and `-c` were never answered.

## Kelma (daily word)

- Five letters, six guesses, **one mode** and one streak: it should suit native speakers and be within a learner's
  reach. A second mode can come back after launch if players ask. Old addresses (`/normali`, `/tqila`…) forward to `/kelma`.
- **An answer** is a word whose main dictionary entry is a noun or adjective at levels 1–3, used at least 0.5 times
  per million words, that the solver gets in 6 guesses; the 365 most used are chosen. The card shows that entry's meaning.
- **Never answers:** past participles, comparatives, plurals, historical titles, level 5 words, numbers, words that
  are mostly verbs, place names (QORMI) and **country-related words** (MALTI, LATIN, KROAT…). MIXLI was rejected too.
  Rejections are in `kelma-rejected.json`.
- **English loanwords are allowed** (TRAKK, KLABB, SPORT, BAĠIT…): the user removed them, then said "re-add them
  back". ADULT, IDEAL and SKEDA stay.
- Words the user approved by hand (`kelma-approved.json`, such as the verb form STMAT) skip the class, level and usage
  rules, but not the 6-guess limit.
- Guesses are dictionary-only: every 5-tile headword and listed form, archaic ones included. This list also drives Sellum.
- The word of the day is never a Kelma answer. Future cards follow the dictionary's spelling and meaning, corrected by
  hand when it changes (16 on 2026-12-25).
- Refused guesses in Kelma and Sellum are logged anonymously, once per word per device, on the suggestion sheet
  (`lib/rejected-words.ts`), to find missing words.
- The message for too few letters is "Mhux biżżejjed ittri" (the user's wording).
- Storage says `kelma:normali:*`, from an old mode: keep it.
- Cards on days not yet played follow the dictionary's current meanings (updated by hand after lot 2, 2026-12-22).
- When the dictionary changes a future answer into a plural or an adverb, it is swapped, with the user's yes: ŻMIEN
  replaced ROTOT (day 196) and SPEĊI replaced ĠEWWA (day 276), 2026-12-22. The user kept GĦADA (day 239, an adverb) on 2026-12-25.
- ĦAMSA (a number), ISLAM (a proper noun) and KAWZA (the same word as KAWŻA) were taken out, and the months LULJU and MEJJU stay
  (the user, 2026-12-25). A few answers are swapped by hand in `answers.json`, so that the other days keep their word.

## Sellum (word ladder)

- Start to target in exactly 4 one-letter steps, 3 lives; any shortest route counts.
- Start and target are headwords, and at least one shortest route is made only of headwords. New puzzles need at least 2 shortest
  routes (`NEW_MIN_ROUTES`); nine old ones have 1, which the check allows. A word rests 35 days before it returns.
- It takes start and target from `data/source/answer-candidates.json`, so changed dictionary levels don't reach it.
- Help text: no "every word must be Maltese", and "tiħdlok ħajja", not "tieħdok" (the user's edits).
- A future ladder whose start or target is respelt gets another ladder, with the user's yes: PINNA-KOSTA replaced
  QIRDA-FAXXA on day 104, 2026-12-22.
- ĦADRA stays in ladders, because its card says "green" first. SEDQA ("righteousness") is too rare: ĦEJJA-RABTA replaced it on
  day 227 and FIRMA-KAXXA on day 296 (the user, 2026-12-25). Don't schedule it again: `build-sellum.ts` could still pick it, so check after a rebuild.

## Għerq (root words)

- A respelt word's old spelling (TAKSI, now taxi) still counts as a real word when typed, but is never in a new puzzle.
- One root a day; find the words that grow from it, towards five stars. Built from the dictionary's roots and levels.
- **Roots:** three letters, J or W allowed, no apostrophe; 5–25 clue words, at least 2 worth one point; a root rests
  120 days. Every scheduled day keeps its root. If a level change makes a future root fail, the build picks another.
- **Words:** nouns, verbs and adjectives only; no alternative spellings. Known wrong roots are in `NOT_ROOTS` and
  `WRONG_ROOT` in `build-gherq.ts`. Italian verbs that Maltese folds into a root pattern stay (ARMAR, PEJJEP).
- **Stars count clue words only.** A bonus word can be typed at any time and hangs a carob pod on the tree, counted
  beside the stars and in the share text. Bonus clues appear only after five stars, as a bonus round, where the
  result has a "Kompli ilgħab" button.
- When the day ends, the result lists every word: missed clue words struck through ("ma sibtiex"), bonus words found
  first and the rest muted, never marked missed. Unfound bonus words stay hidden until the bonus round ends.
- **No cat in the scene** (the user removed it). The tree, the pods and the finale stay; every pod's stalk meets a limb.
- "ħarruba" as wording needs a native speaker's check.

## Kobba (daily theme word search; `fil` in the code)

- **Left out of the launch** (the user, 2026-12-28: harder and slower than the other games on a regular basis, after two rounds of
  easier words). `GAMES` in `lib/carousel.ts` is the switch: without "fil" the home page, "play next", "all done today", word
  pages and the sitemap leave it out, and the history shows it only on days the device played it, without its streak. `/kobba` still plays, unlinked
  and not indexed; its puzzles, epoch and saved games go on, so keep its data valid. `tests/games-offered.test.ts` keeps the
  texts in step.
- **Before it comes back**, ease how it plays, not only its words: every word must be found, there is no way to give up, and a
  hint first needs two other words found. Ideas not tried: a hint from the start, and a button that shows the remaining words.
- MELĦ (salt) didn't fit "Ħwawar u ħxejjex" (the user, 2026-12-28): check each theme word against the theme's Maltese title too.

- **Name:** Kobba, "a ball of wool, string or thread" (the user's pick). Address `/kobba`; `/fil` forwards. Code,
  `FIL_EPOCH` and storage keep "fil". `kelma:fil:week:N` means puzzle N: the word "week" is permanent.
- **Daily** since 2026-12-11; only today's puzzle is shown, with no week tabs, archive or "Ġimgħa N". On the dev
  server `/kobba?n=42` opens puzzle 42. Christmas is puzzle 19 (25 Dec) and Carnival 63 (7 Feb 2027).
- A 6×8 grid where every tile belongs to a word on the theme; 6–9 words. No two steps cross, a word doesn't cross
  itself, and each word can be traced on only one set of tiles (`validate-fil.mjs`).
- **How it plays:** the banner shows the theme from the start. Tap or drag, with step-back; a wrong trace shakes; a
  repeat says "Diġà sibtha". Found words and their lines are all **one green**. A hint costs 2 bonus words and
  outlines one random unfound word; the next waits until that is found. The home card is luzzu red.
- **Rejected, don't bring back unless asked:** a spangram, a theme clue, a Faċli toggle, a share button, a list of
  blanks during play, two-level hints, two alternating greens, colours by word length, copying other people's
  puzzles. Weighed and not chosen as hints: word lengths, first-letter dots, meanings.
- **Choosing words:**
  1. A **collective** where there is one: ŻEBBUĠ, not ŻEBBUĠA. The theme maps it in `collectives`, and it must be a
     form of that headword in `forms.json`. FAŻOL stays out.
  2. **Everyday words:** the build takes the fewest level 4–5 words first, then the fewest level 3 and up, then the lowest average.
     Levels of hand-added words are rough (PASTIZZ, TIMPANA and LAMPUKA are everyday), so judge by hand too.
  3. **Close to the theme:** no specialist or loosely related words. Taken out, so don't
     offer them again: ĠNIBRU, DERU, ŻAGĦRUN, LUQ, FRAXXNU, KAWBA, ŻARĠUN, TAMES, KAVILJA, LENBUB, MIDRA, ANDAR, and MEJT
     in Feeling ill.
- **Meanings:** the first dictionary meaning. A theme can point to another entry with `senses`, or show only the first
  meaning with `firstSense`: PASTIZZ's second meaning is vulgar and must never appear.
- **Adding puzzles:** `fil-theme-candidates.mjs` suggests headwords by meaning (many false hits, so pick by hand) and
  `fil-theme-check.mjs` checks a draft and writes the review list. After the user's yes, append to
  `data/source/fil-themes.json` and run `build-fil.mjs`: it keeps published layouts and lays out only new or failing
  puzzles (`--fresh` redoes future ones). The hardest 18 themes run last, puzzles 97–114.
- Not headwords, so not usable: STIVALI, SABA. ĦAMIS and SIBT became headwords on 2026-12-22, so a
  days-of-the-week theme is now possible (the seven days, ĠURNATA and LEJLA make 48 tiles); offered that day, the
  user said "Not now". Check the
  dictionary again before ruling out a word: it keeps growing.

## Game history (`/storja`, `/en/history`)

- A calendar, chosen over a word diary, designed for phones first. Linked only from the foot of each game's stats
  panel (Kobba: under its finished message); the user turned down a home page button and a footer link.
- Results only, in `kelma:history` by Malta date (`lib/history.ts`). Today's words stay hidden until that game is
  finished. Older saves are filled in when the page opens and never replace a recorded result.
- No accounts and **no backup file** (the user had it removed). Safari outside the home screen shows a tip to add
  it, because Safari clears storage after 7 days without a visit.
- Swipe the calendar for months and the cards for days; tapping a day scrolls its cards into view; controls are 44 px.

## Links to word pages, and "On Kelmtejn"

- Every game's end screen and the word of the day link to word pages with a plain `<a>`. Kelma's link is on its word card, not on the bar
  under the board. The home page's built HTML already has the day's word, for search engines.
- `lib/game-links.ts` decides which entry a game word means; `OWN_SPELLINGS` holds the special cases (null means
  deliberately no link). The build fails on a wrong or stale link and says what to add or run.
- A word page lists the days the word was in any game (`lib/game-days.ts`): **past days only, never today or later**.
  It counts Kelma's answer, the word of the day, Sellum's start, target and shown ladder, all Għerq words, and
  Kobba's theme words but not its bonus words.

## Trying out a game's look

The user fine-tunes looks on claude.ai canvases built from the real code, and a chat copies the edits in:
[Kelma](https://claude.ai/artifact/7GpiSTzENutjPfDNTDn2mg), [Għerq](https://claude.ai/artifact/GHDQw1nJ2fk2RZyonDbQNR),
[Sellum](https://claude.ai/artifact/Vj9ohvkE5jwzqQdkmCpdJZ).
