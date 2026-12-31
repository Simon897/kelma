# Kelma

A daily Maltese word game: five letters, six guesses, one word a day for everyone at `/kelma`. (It had two modes, Normali and Diffiċli, until 2026-12-08; their old pages forward to `/kelma`.)

There is no backend, with one exception: the Listen service (`services/listen/README.md`), which reads a sentence aloud and is off while `LISTEN_URL` in `lib/site.ts` is empty. All puzzle data is static JSON in `data/kelma/`, and the browser picks today's entry from the date in `Europe/Malta` (`lib/day-index.ts`). One build serves every day until the data runs out.

## Commands

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # vitest unit tests
npm run check        # types, tests, data, and that nothing published changed; with -- --staged, a full build of what is staged (scripts/check.mjs)
npm run dictionary   # rebuilds everything that depends on the dictionary's sources, then checks (scripts/rebuild-dictionary.mjs)
npm run build        # checks the data, does the static export to out/, then trims and checks it (below)
npm start            # serves out/ on http://localhost:4173 (clean URLs + 404)
```

## Building and deploying

**Word pages in a build.** The Dizzjunarju has a page for every word (`/dizzjunarju/<word>`, about 12,200 of them). A local `npm run build` makes only a sample of about 20 (`SAMPLE_SLUGS` in `lib/word-page.ts`), so it doesn't write some 12,000 files into the Google Drive folder. `WORD_PAGES=all npm run build` makes them all, as GitHub Actions does (it sets `CI=true`); do that in a copy of the project outside the Drive folder. A Windows or macOS disk ignores capitals in file names, so there `Ingliż.html` and `ingliż.html` overwrite each other: a full build there warns that pages are missing, which GitHub's Linux build does not do (on Windows, `fsutil file setCaseSensitiveInfo <empty folder> enable` makes a folder case-sensitive for a faithful copy). `npm start` matches names exactly, capitals included, as GitHub Pages does.

**After the build** (`scripts/after-build.mjs`, part of `npm run build`, tests in `tests/after-build.test.ts`):
- It deletes the word pages' client-navigation files: for each page, the `<word>.txt` and the `<word>/` folder of `__next.*` files that Next writes so next/link can change pages without a reload. Word pages are only ever linked with a plain `<a>` (`wordHref`, `lib/word-href.ts`), so nothing asks for these files, and they would add about 36 KB to each page. Pages are found by their route in Next's `.next/prerender-manifest.json`, not by folder, so the book page's own `dizzjunarju.txt` and `dizzjunarju/__next.*` and every other page keep theirs. Linking to a word page with next/link would make it fetch the missing files (a 404, then a full page load): don't.
- It checks the result and fails the build on: a word page's folder holding anything but `__next.*` files (nothing is deleted then); any HTML still referring to a deleted file; a word page without its own HTML file (a warning on a local Windows or macOS build, see above); in a full build, a number of word pages different from what `data/dizzjunarju/words.json` asks for (one per entry, plus one per spelling of the words spelt the same); an address not in Unicode NFC form.
- **Size guard.** It prints the size of `out/` and of the word pages, and fails the build above 900 MB, warning above 700 MB: GitHub Pages publishes at most 1 GB, with a 10-minute limit on a deployment ([GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits); `actions/upload-pages-artifact` gives 1 GB as the officially supported artifact size). GitHub documents no limit on the number of files. A full build on 2026-12-20: 12,221 word pages averaging 21 KB, `out/` 639 MB before trimming and 273 MB after (12,735 files); `next build` took about 3 minutes on a 12-thread PC.
- A build on Windows is not quite GitHub's: Next 16 writes the other pages' segment files in subfolders there (`__next.!KG10KQ/__PAGE__.txt`) where Linux writes one name (`__next.!KG10KQ.__PAGE__.txt`, which the browser asks for), so `npm start` on a Windows build shows 404s for some prefetches that work on the live site.

**Deploying.** `.github/workflows/deploy.yml` runs the tests and the build and publishes `out/` to GitHub Pages on every push to `main`, and **every night at 00:05 Malta time** (the user, 2026-12-19): word pages list the game days up to the day they were built, so the nightly rebuild adds the day that just ended. It can also be run by hand from the Actions tab (Run workflow). One run at a time: a run in progress is never cancelled, a run that arrives meanwhile waits, and every run builds the latest commit. GitHub's caveats on scheduled runs ([events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)):
- a scheduled run can start late when GitHub is busy, and at very busy times be dropped; the next night's run catches up;
- it runs only on the default branch (`main`), from its latest commit;
- in a public repository GitHub turns the schedule off after 60 days with no activity in the repository (the nightly runs themselves don't count). If the site goes two months without a commit, turn it back on in the Actions tab (Deploy to GitHub Pages → Enable workflow), or push a commit before then;
- the time is read in `Europe/Malta` (`timezone`, available since March 2026); a runner that ignored it would run at 00:05 UTC, which is still after midnight in Malta.

## Data contract

```
data/kelma/answers.json        the answers, indexed by day
data/kelma/valid-guesses.json  every accepted guess (flat uppercase array): every 5-tile Dizzjunarju headword and listed form
```

Each answer entry is `{ day, word, gloss, root?, note? }`. `word` is exactly 5 Unicode characters, uppercase (GĦ and IE are two tiles). No difficulty tiers ship to the client.

The list is built from the Dizzjunarju. `scripts/build-kelma.mjs --from N` fills days N–364 with the commonest words, by how often they are used in real Maltese text (`data/source/kelma-usage.json`, written by `node scripts/kelma-usage.mjs <wiki-counts.tsv> <Leipzig words files…>` from the word-discovery counts), among words whose main dictionary entry is a tier 1–3 noun or adjective, with that entry's meaning on the card. `scripts/kelma-difficulty.mjs` (about 4 minutes) has a solver play every candidate and writes `data/source/kelma-difficulty.json`; words the solver needs more than 6 guesses for are left out. Days before N are never changed, so pass tomorrow's day index. Words you approve by hand go in `data/source/kelma-approved.json` (`{ word, tier, gloss, note }`): they skip the dictionary, tier and usage checks, and must also be in `valid-guesses.json`. Words you reject by hand go in `data/source/kelma-rejected.json` (`{ word, note }`): they are never answers.

```bash
node scripts/kelma-difficulty.mjs
node scripts/build-kelma.mjs --from 17
```

`npm run build` runs `scripts/validate-data.mjs` first. It fails the build if an answer is missing from the guess list, a word isn't 5 characters, a day repeats or skips, or an entry has extra fields.

Words and meanings come from Ġabra (University of Malta, MLRS), CC BY 4.0. Ġabra's site (`mlrs.research.um.edu.mt`) has redirected to `um.edu.mt` since at least 29 Sep 2026, so the credit links to the MLRS GitHub (`GABRA_URL` in `lib/site.ts`). Keep a safe copy of the lexicon dump: the pipeline can no longer re-download it.

## Kelma tal-llum (word of the day)

The home page's pop-up book opens on one rare word a day from `data/kelma/word-of-day.json`: Ġabra final tier 5, with a meaning, no flags, any length. To rebuild it from an updated sheet:

```bash
node scripts/import-word-of-day.mjs path/to/gabra-word-tiers-general.xlsx
```

The import shuffles the list in a fixed order. Day N shows entry N mod length, and the list wraps around after about four years. A word that's also a Kelma answer (on any day) is skipped, so the word of the day never gives a puzzle away. Re-importing changes the schedule from that day on.

## Sellum (word ladder)

A daily ladder from a start word to a target in exactly 4 one-letter steps, with 3 lives. Any shortest route is accepted: the browser runs one breadth-first search back from the target over the shared guess list, and a word is accepted only if it's still exactly the right number of steps away.

```
data/sellum/puzzles.json        one entry per day: { day, start, target, routes, example }
data/sellum/glosses.json        word -> gloss, or { lemma, gloss } for inflected forms (loaded at game end), from the Dizzjunarju
data/source/answer-candidates.json   generator input: [{ word, tier, gloss, flags }]
```

Regenerate the schedule (365 days) and the glosses:

```bash
node scripts/build-sellum.ts --from 70   # tomorrow's day index
node scripts/build-sellum-glosses.mjs
```

A pair qualifies when start and target are tier 1–3 Dizzjunarju headwords with no flags, they differ in exactly 4 places and are 4 steps apart (so every step puts one of the target's letters in place, never a detour through a letter the target doesn't have), there are at least 2 shortest routes in total, and at least 1 of those uses only dictionary words (tier 1–5, no flags). With the dictionary-only guess list (since 2026-12-08) that gives 382 pairs; until day 17 ladders could detour. `--from N` keeps days before N (their route counts are recounted; the check needs at least 1 route, since 9 played days dropped to 1). Start and target words rest for 35 days, pairs never repeat, and consecutive days don't share a start or target first letter. The build checks every puzzle (words in the list, distance exactly 4, a legal example, the route count, and no gaps in the days).

Sellum has its own epoch, `SELLUM_EPOCH` in `lib/day-index.ts`, and its own storage keys: `kelma:sellum:state` and `kelma:sellum:stats`.

## Għerq (root words)

Each day gives one root (K-T-B). The player finds the dictionary words that grow from it, scoring points by rarity (tiers 1–2: 1, tier 3: 2) towards five stars. Uncommon and rare words (tiers 4–5, or no data) are bonus words: 3 points and a golden pod if found. Their points count towards the stars (against the core total), but no star ever needs them; they are never hinted and not in the length counts. There are no lives or time limit. Hints reveal the meaning of the lowest-point word not yet found. Giving up shows the whole family; of the bonus words, only those found are listed, with a count of the rest. A plural, feminine or verb form of one of today's words gets a hint towards its dictionary form instead of "not a word".

```
data/gherq/puzzles.json   one entry per day: { day, root, words: [{ word, alts, pos, gloss, points }] }
data/gherq/lexicon.json     spelling -> root (or roots, or null): separates "not from this root" from "not a word"; lazy-loaded
data/gherq/forms.json       plural/feminine/verb form of a puzzle word -> { root: "pl" | "f" | "verb" }: "try the singular"; lazy-loaded
data/dizzjunarju/words.json generator input: the dictionary's words, roots, meanings and tiers
data/source/wordforms.json  generator input: { HEADWORD: { FORM: kind } } (for the "try the singular" hints)
data/source/word-sheet.json tiers and flags from the word-tiers sheet
```

```bash
node scripts/import-gabra.mjs path/to/gabra   # the unpacked dump folder (lexemes.bson, wordforms.bson)
node scripts/build-gherq.ts
```

The generator keeps three-letter roots (J or W anywhere is fine, ' is not) with 5–25 core (tier 1–3) noun/verb/adjective words, at least 2 of them worth 1 point; bonus words come on top. A short hand list in the build drops loan families that only share a spelling (P-S-J, W-Ż-J) and misfiled words. The build rejects any other root. It puts easier roots early in the week, never lets consecutive days share a radical, and lets a root come back only after 120 days, the longest-unplayed first, so 138 roots fill the year. It skips k-t-b, which the how-to-play page shows in full.

Since 2026-12-08 Għerq is built from the Dizzjunarju, so every word it shows or accepts is a dictionary headword, spelt as the dictionary spells it; `npm run build` fails on any game word (Kelma, word of the day, Sellum, Għerq, Fil and its bonus words) that is not one. `lexemes.json` (still used by the root review) is every verified Ġabra headword (not pending, archaic, hypothetical, multi-word, a proper noun or a place name) with its alternative spellings, from the dump `gabra_data_2026-06-01.tar.gz`. Tiers and flags come from `word-sheet.json` (`node scripts/placeholder-gherq-lexemes.mjs <xlsx>`); a word the sheet doesn't have has no tier, so it is a bonus word. Days already in `puzzles.json` keep their root when rebuilding, so played puzzles don't change. Ġabra's site no longer serves the dump: keep a safe copy.

Many sheet words have no root. To fill the gaps by hand:

```bash
node scripts/make-root-review.mjs     # writes gherq-root-review.xlsx: a suggested root per word, to approve or reject
node scripts/apply-root-review.mjs    # reads the answers into data/source/root-review.json and lexemes.json
node scripts/build-gherq.ts           # rebuilds the puzzles
```

Answers in `data/source/root-review.json` (word -> root, or null for no root) are kept: a re-import of the sheet applies them again, and answered words aren't asked again.

Għerq has its own epoch, `GHERQ_EPOCH` in `lib/day-index.ts`, and storage keys `kelma:gherq:{state,stats,tracked,finish-sent,visited,seen-help}`.

## The pop-up dictionary on the home page

`components/popup/PopupDictionary.tsx` is the search, the words and the families, as ordinary HTML; `components/popup/popup-scene.ts` is the 3D book around them (Three.js, about 150 KB compressed, loaded after the page). Which letters of a word are its root's is worked out in `lib/root-letters.ts`; what the book shows of a word is in `lib/home-book.ts`, used by the build (`lib/home-book-built.ts`, the word of the day) and by the browser. A search that finds nothing goes on to the dictionary page and is counted like one made there (`lib/missed-searches.ts`). The rules for how it looks and moves are in `docs/claude/design.md`.

## The street on the home page

`components/StreetScene.tsx` animates a felt-and-paper Maltese street: parallax on desktop (sky, far roofs, street and pavement move at different depths with the mouse), one plate on phones, and over it the sun, clouds, the bell and pigeons, butterflies, the lantern, Daisy walking the pavement (`components/street-walker.ts`) and the neighbour who waters her geraniums. It follows Malta's time of day (`lib/street-time.ts`, sunrise and sunset worked out from the date): a pink dawn, the normal day, an orange dusk with the sun low behind the roofs, and a dusky "blue hour" night with lit windows (cut from the street's own art and warmed, so each pane keeps its bars and paper grain as by day), the lantern on, a moon and stars (chosen over a deep navy night, whose dark band clashed with the sand page and outweighed the play buttons). The colour is a multiply layer over the art, so no new pictures were needed; its top and bottom colours stay close to the page's sand where the street fades into it. `components/street-light.tsx` adds the light of the hour: shadows that turn with the sun, lamplight on the wall and pavement, windows that go out one by one, and the fades between the times of day (tests in `tests/street-light.test.ts`). `/prototip/triq` shows the street at any hour. The art is in `data/source/street-scene/` (made in ChatGPT); `node scripts/build-street-scene.mjs` cuts it into `public/media/scene/` and measures every point the animation uses into `components/street-scene-geometry.json`. Replace a source image and run it again; the street must keep its layout (2000×750, door in the same place), since the window, lantern and bell are measured at fixed spots in the script.

## Dizzjunarju (the dictionary)

`/dizzjunarju` is the whole word list as a book: pages that turn, letter tabs, a search, a random-word button. Wide screens show the open book, scaled to fit; under 900px it shows one page at a time, sized to the screen. The cover is `public/media/dizzjunarju-cover.webp` (2:3, no lettering: the title is set over it in the page), and the book's green is `--color-book` / `--color-book-deep` in `app/globals.css`, sampled from that art. The book always closes on an end page, `public/media/dizzjunarju-end.webp` (the cat asleep on a pile of books), with "It-Tmiem" set over it. The first time in a visit (a browser tab) it starts with the closed book, a thick one lying on the table (`components/dizzjunarju/ThickBook.tsx`), opening (about 2 seconds; searching or jumping to a letter skips it, and with reduced motion it is a short cross-fade). The timings are `OPENING` at the top of `components/dizzjunarju/DictionaryBook.tsx`.

```
data/dizzjunarju/words.json          one row per entry: [word, label, meaning, root, tier, number, forms to show?]
data/dizzjunarju/forms.json          for each row, every other form of the word (for the search; loaded after the entries)
data/source/dizzjunarju-forms.json   forms added by hand: [{ word, pos?, kind, form, note }]
public/dizzjunarju-search/embeddings.bin    vectors for the "related words" search (6.9 MB, loaded on demand)
data/dizzjunarju/related.json        up to five related words for each word with no family (for the home page)
public/dizzjunarju-search/english.txt       related words worked out in advance for 20,000 English words (about 0.5 MB compressed)
```

```bash
node scripts/build-dizzjunarju.mjs path/to/gabra     # the unpacked dump folder
npm install --no-save @huggingface/transformers       # once, for the next step only
node scripts/build-dizzjunarju-embeddings.mjs
node scripts/build-dizzjunarju-home.mjs              # a minute; related words for the home page
node scripts/build-dizzjunarju-english.mjs           # a few minutes; inputs in ~/.cache/kelma-english/
```

Clean sheet rows go in (`data/source/word-sheet.json`: no flags, with a meaning), plus the words added by hand (below), and each sheet row must match a verified Ġabra entry exactly or the build stops. A row whose only flag is "archaic" goes in as well, labelled `ark.` after its part of speech and given tier 5 (the sheet's tier counts the spelling, and an old word often shares its spelling with a common one). Hypothetical rows stay out. No proper nouns and no English-only words: the few that the sheet doesn't flag are listed, with reasons, in `EXCLUDE` at the top of the build script. The word is spelt as Ġabra spells it (Malti, Ingliż). Nouns get their gender from Ġabra (the entry's own, or the word form spelt like the headword); where Ġabra gives none or both, the label is plain "n.". A word starting with a doubled consonant is spelt with the i it takes on its own or after a consonant (*issikka*, not *ssikka*; the i drops after a vowel, *hi ssikkat*); where Ġabra has the word both ways, the two become one entry with both sets of meanings, unless Ġabra gives them different roots (*issara* 1 and 2). The search treats that i as optional both ways, so *ssikka* finds *issikka* and *ilsien* finds *lsien*. Words spelt the same are numbered, most common first. Meanings are the sheet's, word for word.

Each entry carries the word's other forms from Ġabra. Ġabra mixes collected forms with ones built by rule (it gives *badtejn* as the dual of *bajd*) and nothing marks which is which, so an entry prints only the safest, one of each: a noun's plural (`pl.`), unless the headword is a collective, and an adjective's feminine (`f.`), plural and comparative (`komp.`). Everything else is searchable but not printed: single items of collectives, collectives, further plurals, a noun's other-gender form, and a verb's plain conjugation (no object or negative endings). So typing kotba, tifla or jikteb finds ktieb, tifel or kiteb, and the suggestion shows the form that matched. Ġabra's duals are not used at all, even for the search.

Words the sheet doesn't have are added by hand in `data/source/dizzjunarju-added.json` (`{ word, pos, tier, from, meaning?, gender?, root?, note }`). With `"from": "gabra"` the word must be a verified Ġabra entry, and its meaning, gender and forms come from Ġabra (mara, ġurdien: the sheet left them out because Ġabra has no frequency data for them). With `"from": "editor"` the word isn't verified in Ġabra (only pending, or not there at all), so the meaning and gender (`m`, `f` or `pl`) are written in the file, and the tier is the editor's judgement. The build stops if a hand-added word is already in the dictionary from the sheet, so the file never duplicates a row. About 4,400 verified Ġabra entries are missing from the sheet the same way, mostly rare derived words.

Sheet rows whose meaning was corrected by hand (koljatura) are listed in `CORRECTED` at the top of the build script, so they don't have to match Ġabra's text.

Forms you add by hand in `data/source/dizzjunarju-forms.json` are always printed, under their kind (`sing` one of a collective, `coll`, `f`, `m`, `pl`, `dual`, `comp`): that is how bebbux shows *sing.* bebbuxu, bebbuxa.

Rebuild the vectors, the home page's related words and the English table whenever `words.json` changes: all are indexed by row, and the page ignores a file whose counts don't match. Tests check they agree.

The search gives direct matches at once (Maltese words, typed with or without ġ ħ ż ċ, and English meanings), then "related words": entries whose meaning is close to the query even with no word in common. That part runs in the browser with the model `all-MiniLM-L6-v2`. The first related search downloads the model (about 24 MB) and the library that runs it (about 4.3 MB), both our own copies (`public/dizzjunarju-search/model/`; `lib/dizzjunarju-related.ts`), so nothing is loaded from Hugging Face; if either fails, the search just has no related words. It is skipped for queries that are Maltese words. One English word among the 20,000 commonest (FrequencyWords, CC BY-SA 4.0, kept to words in Open English WordNet, CC BY 4.0; credited on the about page) needs no model at all: `english.txt` lists its 12 closest entries, worked out by `scripts/build-dizzjunarju-english.mjs` with the larger bge-base-en-v1.5. Phrases and rarer words still use the model.

Unverified ("pending") sheet words are not in the dictionary. `node scripts/make-dictionary-review.mjs` writes `dizzjunarju-review.xlsx` to approve, correct or reject them; its "Archaic?" column marks an approved word for the `ark.` label. Running it again keeps the answers already in the sheet. What was done with each answered row is recorded by hand in `data/source/dizzjunarju-review.json` (a new entry, a form of another entry, a change to an entry's meaning, skipped or held), and `scripts/build-dizzjunarju.mjs` applies it.

The page used to show Maltese words for everyday things, one carousel per category. That is kept but not shown: `data/words/`, the drawings in `public/{hwawar,frott-u-haxix,id-dar,annimali,hut}/`, `lib/dizzjunarju.ts` and `components/dizzjunarju/WordCarousel.tsx`.

**Word pages** (2026-12-20). Every entry has its own page at `/dizzjunarju/<word as spelt>`, capitals kept, with `-1`, `-2` for words spelt the same (`wordHref` in `lib/word-href.ts`; permanent once live). Every exact spelling with no unnumbered entry has a page at the bare spelling listing its numbered words (`/dizzjunarju/għajn`: għajn¹ "spring", għajn² "eye"). The book numbers across capitals (Ingliż¹, ingliż²), so `/dizzjunarju/Ingliż` and `/dizzjunarju/ingliż` list the same two words, and both name the lowercase one as canonical. So `wordHref(spelling)` reaches a page for every book spelling, which is how the games link their words. The route is `app/(mt)/dizzjunarju/[slug]/page.tsx`; the data is `lib/word-page.ts` (`pageOf(slug)`), indexed once per build process, each page worked out once: meanings, the book's forms and (not for verbs, whose search forms include other stems' forms) the search's other forms with Ġabra's labels, the root family in book order, other words with a meaning word for word the same (family left out), the 6 closest by the related-words vectors (family and same-meaning words left out), the previous and next word in the book, and Ġabra's extras from `data/dizzjunarju/word-pages.json` (examples by meaning, a verb's table, a verbal noun's verb; no pronunciation, see below; a missing or half-written file just means no extras). "On Kelmtejn" lists the days the word was in a game (`gameDaysFor`, `lib/game-days.ts`: days before the build's Malta date, never today or later), grouped by game, Kelma's with the answer's tiles as the game spelt it (the day's answer from `lib/answers.ts`, which can differ from the page's word); among words spelt the same, a day is on the page of the entry it meant (`GameDay.hn`: għajn² has Kobba's 22 November), and a day that fits more than one (hn 0) is on the spelling's page. Each of those words links, under its heading, to the others and to the spelling's canonical page ("Words spelt the same"), so every page that search engines should index has a link in (the 16 capitalised twins, `Ingliż`, are reached only from the games and point to their lowercase page). The page's serif (`lib/fonts-serif-word.ts`) preloads only IBM Plex Serif bold, which every page shows; the regular is only for example sentences (1,194 words), so only those fetch it (26 KB less on the rest). The page (`components/dizzjunarju/WordPage.tsx`, styles in `word-page.css`) has breadcrumbs (Kelmtejn → Dizzjunarju → word), labels in the reader's language (the header button switches them in place, and the page's `lang` with them; the word and its forms stay `lang="mt"`, meanings `lang="en"`), and plain `<a>` links to other word pages. Every page's build reads the Malta date once (`BUILD_DAY`), so a build that runs past midnight gives all pages the same days. The book's headwords link to their pages. A local build makes `SAMPLE_SLUGS` only; CI or `WORD_PAGES=all` make all (see "Building and deploying"). Working out the related words for all ~12,200 pages takes about 4–5 minutes of CPU, shared across the build's workers. Size, measured on the sample: about 18–24 KB of HTML a page (kitba 23 KB), of which about 11 KB is Next's own page data and metadata, the same on every page.

**The word pages' Ġabra data** is `data/dizzjunarju/word-pages.json` (about 0.8 MB), written by `node scripts/build-word-pages.mjs path/to/gabra` (the unpacked dump; about 3 minutes; `--report FILE` lists every decision). It holds Ġabra's example sentences by meaning, the labelled forms, verb tables and a verbal noun's verb, for book entries matched to exactly one Ġabra entry by a shared meaning. No pronunciation: Ġabra's looks machine-made and often disagrees with Wiktionary. A verb table goes on only if every cell matches Wiktionary's table (745 verbs, `verbsConfirmed`), or is Wiktionary's own where Ġabra's is wrong or incomplete (320, `data/source/verb-tables.json`); an example only if it passes the site's Maltese check, has the right shape, and Claude read it and found it suitable (1,218 on 1,194 words). The rulings, the user's and Claude's, are in `data/source/word-page-examples.json`; the rules in full are in `docs/claude/history/2026-12-22-dizzjunarju.md`. Tests: `tests/word-pages-data.test.ts`.

The suggestion box under the book (`components/dizzjunarju/SuggestBox.tsx`) lets anyone suggest a missing word, with an optional description. When a search has no exact match, the results end with a link that fills the box in. Suggestions are anonymous and go to a Google Sheet through a Google Apps Script web app: `scripts/suggestion-box.gs` holds the script and its setup steps, and its URL goes in `SUGGEST_URL` in `lib/site.ts`. Each word gets one row, with a count of how many times it was suggested.

## Kobba, code name Fil (daily theme word search)

A new puzzle every midnight (Malta time) since 11 December 2026; puzzles 1–4 came out weekly, on Sundays. A 6×8 grid where every tile belongs to a word on the theme, which the banner shows ("Il-familja"). Only today's puzzle is shown. On the dev server, `/kobba?n=42` opens puzzle 42 (the old address /fil forwards to /kobba). Tiles are single characters, as in Kelma: GĦ and IE take two.

Players drag across tiles or tap them one by one (tap the last one again, or press Ikkonferma, to confirm); dragging back onto the tile before steps back. A wrong trace shakes; a word already found says "Diġà sibtha". Every 2 other words of 4+ letters fill the Ħjiel button, and a hint outlines the tiles of one unfound word, picked at random; the next hint waits until that word is found. The other words found are listed under the buttons. Found words turn green, and when the puzzle is solved every word is listed with its English meaning.

```
data/source/fil-themes.json   one theme per puzzle, in order: id, theme (mt/en), candidate words
data/fil/puzzles.json         built puzzles: grid, words with paths and meanings, bonus words
```

```bash
node scripts/build-fil.mjs      # lays out new or failing puzzles; keeps every layout that passes
node scripts/validate-fil.mjs   # also runs in npm run build (scripts/validate-data.mjs)
```

The check (`scripts/lib/fil-grid.mjs`, `checkPuzzle`) requires: all 48 tiles used exactly once, no two steps crossing diagonally (a word crossing itself counts too), every word spelt along neighbouring tiles, and each word traceable on only one set of tiles (the game checks tiles, not order). A puzzle that passes keeps its layout on rebuild, so a published puzzle never changes; one that fails is laid out again with exactly the same words. A new puzzle takes 6–9 of its theme's words adding up to 48 letters. Theme words must be Dizzjunarju headwords (their meanings come from `data/dizzjunarju/words.json`). Bonus words are the clean word-sheet words of 4+ letters that can be traced in that grid.

The 114 puzzles in `data/fil/puzzles.json` last until 30 March 2027; add themes to `data/source/fil-themes.json` and run the build before then (`scripts/fil-theme-candidates.mjs` and `scripts/fil-theme-check.mjs` help draft and check a batch). Until more are added, the game keeps showing the last one.

Progress is saved per puzzle (`kelma:fil:week:N`, N = puzzle number; the key kept its weekly name): found words, bonus words, hint credit, the outlined word and hints used.

## Permanent things (never change)

- `EPOCH` (Kelma, `2026-09-29`), `SELLUM_EPOCH` (`2026-09-30`) and `GHERQ_EPOCH` (`2026-09-29`) in `lib/day-index.ts`: each game's day 0. People already play, so launch day doesn't reset them: changing one shifts every saved game and streak. `npm run check` fails if one changes.
- Storage keys in `lib/storage.ts`: `kelma:normali:{state,stats}` (Kelma; named from its old Normali mode), `kelma:rejected-sent`, `kelma:{lang,settings,seen-help}`, Fil's `kelma:fil:week:N`, `kelma:fil:seen-help`.
- `FIL_EPOCH` (Sunday `2026-11-15`, puzzle 1) and `FIL_DAILY_START` (`2026-12-11`, puzzle 5, the first daily one) in `lib/day-index.ts`. Changing either renumbers the puzzles.

## Open items before launch

- **Search engines:** open to them since 2026-12-25, before the site is announced (the user's decision). `LAUNCHED` in `lib/site.ts` is the switch: `false` puts `noindex` on every page and empties the sitemap (`tests/launch.test.ts`). The sitemap, `https://kelmtejn.mt/sitemap.xml`, is for Google Search Console.
- **Maltese copy:** every string in `lib/i18n/mt.ts` is marked `// REVIEW` for a native speaker, as are the day and month names in `lib/day-index.ts`.
- **Real content:** the placeholder answers (7 days per mode) get replaced by the monthly pipeline, which writes the same files. The `SBULA` note is a placeholder.
- **Visitors:** Cloudflare Web Analytics (the user's choice, 2026-12-25; no cookies). `components/VisitorCount.tsx` puts its snippet on every page, with `CLOUDFLARE_ANALYTICS_TOKEN` from `lib/site.ts`; an empty token turns it off. The site isn't proxied by Cloudflare ("DNS only"), so Cloudflare can't add the snippet itself.
- **Finished games:** `lib/analytics.ts` sends each result to the suggestion box's script, which adds it to the "Game totals" tab, one row per game per day (the user, 2026-12-26: Cloudflare Web Analytics has no custom events). Only kelmtejn.mt sends, and the address is public, so the totals are a guide.
- **Suggestion box:** deploy `scripts/suggestion-box.gs` and set `SUGGEST_URL`; until then the form shows an error.

## The domain

The site is at **https://kelmtejn.mt** (since 2026-12-19). The domain is registered at the .mt registry (registry.mt) under the user's Handle, renewed yearly (next: 18 Dec 2027). Its nameservers are Cloudflare's (free plan; journey and razvan.ns.cloudflare.com), where the DNS records live: four A records for the root to GitHub Pages (185.199.108.153, .109, .110, .111) and `www` as a CNAME to simon897.github.io, all "DNS only" (grey cloud) so GitHub issues the HTTPS certificate. A TXT record (`google-site-verification`) keeps the domain verified in Google Search Console: never remove it. GitHub Pages has the custom domain set in the repo's settings, with Enforce HTTPS on. The deploy workflow gets the base path ("") and the URL from `actions/configure-pages`, so no code names the domain except the fallback in `lib/site.ts`. The old address, simon897.github.io/kelma, redirects page by page. Saved games and streaks are kept per address, so anything played at the old address stays there.

## Checking contrast

`scripts/contrast-audit.js` can be pasted into the browser console on any page. It resolves colours through a canvas, blends alpha over the parents, and lists WCAG failures.

## About page

`/about` (Maltese) and `/en/about` (English), both `components/AboutPage.tsx`, have, in this order (the user, 2026-12-26): where the dictionary comes from, what it can't do, a line on each game, "About me", written by the user (2026-12-11; the Maltese is Claude's translation), and the credits the licences ask for. It says nothing that needn't be said, and doesn't explain how the work is done. What is counted and kept is on `/privatezza` and `/en/privacy` (`components/PrivacyPage.tsx`), linked in every footer (the privacy page itself has none): keep it true when that changes. When the dictionary's sources change, check that both still say the right thing.

## Search (SEO)

Every page's metadata comes from `pageMetadata` in `lib/metadata.ts`: a title of its own (the home page and the Kelma game have descriptive ones, `homeTitle` and `kelmaTitle`), a description of its own (`seoDescriptions` in `lib/i18n`), a self canonical with hreflang links to the other language, and Open Graph tags. `noindex` is only for the old Normali/Diffiċli addresses that forward to Kelma and the unlinked prototypes (the bookshelf's `/prototip/kotba/antik` and `/prototip/kotba/gheruq`, moved there on 2026-12-20 because antik is a word with a page). `app/sitemap.ts` (built by `lib/sitemap.ts`) lists the pages in `INDEXED` (`lib/routes.ts`) in both languages, then every word page; `app/robots.ts` allows everything.

**Word pages** (`/dizzjunarju/<word>`) get their metadata from `wordPageMetadata` (`lib/metadata.ts`) with text from `lib/word-seo.ts`, all written from the entry in English (no Maltese is generated): the title is the word and as many of its meanings as fit in 60 characters, then "· Maltese dictionary · Kelmtejn" (`kitba: writing, handwriting · Maltese dictionary · Kelmtejn`; a very long word keeps at least 18 characters of meaning and runs past 60). Every title is unique (`titleOf`, `lib/word-page.ts`; a test checks all ~12,200): a spelling page counts its words (`għajn (2 words): spring (water) · …`), and words spelt the same whose titles would match add their word class (`eżatt (adjective): exact, precise`, `eżatt (adverb): …`), then their number if still the same. The description gives the word class, meanings, feminine and plural, and a few words of its root family, in about 160 characters. The canonical is the page's own full address, percent-encoded (`https://kelmtejn.mt/dizzjunarju/g%C4%A7ajn-1`), with no hreflang (one address serves both languages); Open Graph uses the Dizzjunarju's share picture. Each page carries JSON-LD (schema.org): a `WebPage` (`inLanguage` mt), a `BreadcrumbList` Kelmtejn → Dizzjunarju → word, matching the visible breadcrumbs, and the word as a `DefinedTerm` in the Dizzjunarju's `DefinedTermSet` (`inLanguage` sits on the page and the set: schema.org gives DefinedTerm none). The JSON-LD is written by the page component from the data it already has, so the page doesn't carry it twice. Spelling pages get the page and breadcrumbs only; the ones whose spelling has a capital (`Ingliż`) list the same words as the lowercase one and name it as their canonical (their JSON-LD's `@id`, `url` and last breadcrumb are the canonical's too), and only the canonical one is in the sitemap.

**The A–Z index** (the user's decision, 2026-12-20, like an "All categories" page): `/dizzjunarju/a-z` lists the book's 30 letters (`ALPHABET`: għ and ie are letters, ġ before g, ż before z) with their counts, and `/dizzjunarju/a-z/<letter>` (`a-z/g%C4%A7`) lists every page of that letter as a plain link, in book order: each entry once, and before a shared spelling's words its spelling page when that is the canonical one (`għajn`, `għajn¹`, `għajn²`; the capitalised twins such as `Ingliż` are left out). A letter over `AZ_PER_PAGE` (1,200) links is split evenly into numbered pages (`/dizzjunarju/a-z/t/2`); only t is, in two. Data `lib/word-index.ts`, addresses `lib/az-href.ts`, page `components/dizzjunarju/AzPage.tsx` (the word pages' frame, styles `az.css`), routes `app/(mt)/dizzjunarju/a-z/`; every index page is built in every build, sample or not. Each has a unique English title (`Maltese words starting with GĦ · Dizzjunarju · Kelmtejn`), a description, its canonical, breadcrumbs Kelmtejn → Dizzjunarju → A–Z → letter (`CollectionPage` and `BreadcrumbList` JSON-LD), the letter strip and previous/next page links; all are in the sitemap after launch. "Il-kliem kollu" / "All words" (`AllWordsLink`, `components/AllWordsLink.tsx`) links to it from the footer of the home page, the Dizzjunarju, every word, spelling and A–Z page, and the about, history and how-to pages (the last four had no footer: `AllWordsFooter` is a one-link footer). The full-screen games (Kelma, Sellum, Għerq, Kobba) and the forwarding pages have no footer and none was added, since a footer below a full-height game would make the game's page scroll. So every word page is three plain links from the home page (its footer's A–Z, a letter, the word). The sitemap gives a page's last-changed date only once a build has seen it change (docs/claude/google.md), escapes `'` for XML (`ta&apos;`), and fails the build past 50,000 addresses (`SITEMAP_MAX`). Same robots rule as every page: noindex until `LAUNCHED`. After launch, watch Search Console's "Crawled – currently not indexed" for the short pages (docs/claude/dizzjunarju.md). The site is at the root of kelmtejn.mt, so crawlers find `/robots.txt` and `/sitemap.xml`; submit `https://kelmtejn.mt/sitemap.xml` in Google Search Console. Each page has one h1, then h2 and h3 in order (no level skipped; a word page's sections are all h2, the side column's smaller "Same meaning" and "Related words" too, as peers of the word family). A new page: add it to `INDEXED` and give it a description.

**Share images.** Links shared on WhatsApp, Facebook or X show a 1200×630 picture from `public/og/`: one for each game (with its how-it-works page), one for the Dizzjunarju, and the street for every other page (`SHARE_IMAGE` in `lib/metadata.ts`). They are drawn by `scripts/share-images/template.html` in the site's tokens and font, and rendered with `node scripts/share-images/render.mjs` (needs Chrome and the internet for the font). Run it again when a game's tagline or the design changes, and commit the PNGs.

**Add to home screen.** `public/manifest.webmanifest` lets players install the site on a phone: it opens full screen with the tile icon (`icon-192.png`, `icon-512.png`, and `icon-maskable-512.png` for Android's shaped icons). Its paths are relative, so it works under `/kelma` and on the custom domain alike.

### Read and hear Maltese

`/malti` (`/en/maltese`) takes a pasted Maltese text, reads it aloud and shows what each word means (`components/malti/`). `lib/reader.ts` finds the dictionary word behind each word, `lib/read-words.ts` makes the short meanings, and `lib/speak.ts` plays the voice. The ready examples are in `data/source/listen-examples.json`, with the second at which each word starts, and their sounds in `public/media/sentences/`. Its form tags come from `data/dizzjunarju/form-tags.json`: run `node scripts/build-form-tags.mjs <Ġabra folder>` after `forms.json` changes. The word test that shared the page was removed on 2026-12-31; `/kemm-taf` and `/en/how-many-words` forward here.

### Game history

`/storja` (`/en/history`) shows a calendar of what this device played each day, with that day's words linked to the Dizzjunarju. Results are stored in localStorage under `kelma:history` (`lib/history.ts`), and the words are looked up by date (`lib/history-days.ts`). There are no accounts.
