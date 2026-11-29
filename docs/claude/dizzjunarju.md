# Dictionary guide (Dizzjunarju)

Read `CLAUDE.md` first. The README's "Dizzjunarju" section has the full build details; this guide is
where to look, what to run, and what the user has decided. Add new decisions here.

The user wants "no mistakes": a word goes in only when it's verified, and meanings are never guessed.

## Where things are

- The page `/dizzjunarju`: a book with turning pages, letter tabs, search and a random word
  (`components/dizzjunarju/DictionaryBook.tsx`, `DizzjunarjuPage.tsx`). Search and the entry format are in
  `lib/dizzjunarju-book.ts`; "related words" search in `lib/dizzjunarju-related.ts`. `?q=word` opens the
  book on a word.
- Data: `data/dizzjunarju/words.json` (one row per entry: word, label, meaning, root, tier, number, forms
  shown) and `forms.json` (every other form, for search). `public/dizzjunarju-search/embeddings.bin` holds
  the related-word vectors, indexed by row.
- Inputs: `data/source/word-sheet.json` (the word sheet: tiers, flags, meanings),
  `data/source/dizzjunarju-added.json` (words added by hand), `data/source/dizzjunarju-forms.json` (forms
  added by hand), and the Ġabra dump.
- The suggestion box under the book (`components/dizzjunarju/SuggestBox.tsx`) sends readers' missing words
  to a Google Sheet through `scripts/suggestion-box.gs`.
- The old category carousels are kept but not shown (`data/words/`, `lib/dizzjunarju.ts`,
  `WordCarousel.tsx`): don't delete them.

## Rebuilding

```bash
node scripts/build-dizzjunarju.mjs <unpacked Ġabra dump folder>   # words.json and forms.json
node scripts/build-dizzjunarju-embeddings.mjs                        # always after words.json changes
npm test                                                             # tests/dizzjunarju-book.test.ts checks the rules below
```

The build stops if a sheet row doesn't match a verified Ġabra entry, or a hand-added word clashes with
one. Fil's meanings come from `words.json`: after a dictionary change, `node scripts/build-fil.mjs` picks
them up (layouts don't change).

## Content rules (the user's decisions)

- **Clean rows only:** sheet rows with no flags and a meaning. Pending, hypothetical and proper-noun rows
  stay out; archaic rows go in labelled `ark.` with tier 5.
- **No proper nouns, place names or English-only words.** Ones the sheet doesn't flag are listed with a
  reason in `EXCLUDE` at the top of `scripts/build-dizzjunarju.mjs` (for example `drink`, `panel`).
- **Meanings are the sheet's / Ġabra's, word for word.** Corrected sheet rows are listed in `CORRECTED`
  (koljatura).
- **Words added by hand** (since 2026-11-18) go in `dizzjunarju-added.json`. With `"from": "gabra"` the
  meaning comes from a verified Ġabra entry (mara, ġurdien, diffiċli); with `"from": "editor"` the word
  isn't verified in Ġabra and the meaning is written by Claude (nanna, volpi, delfin, minestra, kosksu,
  brokkoli, kuxxin, pannell). Check the spelling against Ġabra first: several "missing" words were
  misspellings of existing headwords (lanġasa, tina, baliena, nbid, lsien). Words already pending in the
  review sheet are left to the review.
- **Noun gender** comes from Ġabra; where Ġabra gives none or both, the label is plain "n.". Never guessed.
- **The i in front** (2026-11-23): a word starting with a doubled consonant is spelt with its i
  (issikka, not ssikka; the i drops only after a vowel, "hi ssikkat"). Words Ġabra had both ways became
  one entry with every meaning, unless Ġabra gives different roots (issara 1 and 2). Search treats that i
  as optional both ways. Words starting with two *different* consonants (lsien, mnieħer, nfetaħ) still
  follow Ġabra, without the i, until the user confirms the official spelling rule (KNM's decisions).
- Long meanings wrap onto up to 3 lines, then "…". Headword capitals follow Ġabra (Malti, Ingliż).

## The review sheet

Unverified ("pending") sheet words are reviewed by the user in a **native Google Sheet**,
"dizzjunarju-review" (id `1IF5S2URs_n7VffLkfrnqqoscFuU38Bc3MHQe55tph3Y`, Review tab).

- **Never write `dizzjunarju-review.xlsx`** or run `scripts/make-dictionary-review.mjs` without asking:
  the folder syncs to Google Drive, and a regenerated file once cost him a day of answers. Read his
  answers from the Google Sheet in the built-in browser (he signs in there), through the sheet's
  `/gviz/tq?tqx=out:csv&sheet=Review` URL. Don't download into the synced folder unasked.
- **His answered copy (2026-11-29)** is the uploaded `dizzjunarju-review.xlsx` opened in Google Sheets
  (id `13ncIvEek2YDGhz5cBFq-UJe_6qbjw6Ys`, gid `278642030`), not the native sheet above, which holds an
  older, partial set of answers. Read it with Claude in Chrome: open the sheet, then `fetch` its
  `/gviz/tq?tqx=out:csv&gid=278642030` URL from the page (opening the CSV URL directly downloads a file).
- **Applying his answers:** `data/source/dizzjunarju-review.json` has one record per answered row (by
  Ref), saying what was done with it: `add` (a new entry), `form` (a search form, or a printed plural,
  feminine or comparative, of another entry), `meaning` (adds to or replaces an entry's meaning),
  `skip` (with the reason) or `held` (waiting for his answer to `question`). `build-dizzjunarju.mjs`
  reads it. Each record is decided by hand from his answer: check spellings (gh for għ, h for ħ, g for
  ġ), existing entries (with and without the i in front, with and without the apostrophe), and
  inflected forms, before adding. The first round (2026-11-29): 281 entries, 80 forms, 58 meanings; he
  answered the 24 held rows the same day. He had wata deleted ("to be useful" is wrong; EXCLUDE).
- **How his answers are applied** (his decisions, 2026-11-29):
  - Inflected forms (verb forms, words with a pronoun ending like martu or ħbieha, plurals) become
    search forms of their main word, not entries. Only a form whose main word isn't in the dictionary
    gets an entry of its own.
  - "Add to existing word": Ġabra's meaning stays first and his follows, repeats removed. "Replace":
    his meaning replaces Ġabra's. Either way the entry is marked as hand-edited.
  - Place names and surnames stay out, even when he approved the row. Where the row also has a real
    meaning (qlejgħa "small fortress"), only that part goes in.
  - His corrected meanings mostly came from Google's AI overviews, so possibly from other dictionaries:
    each one is rewritten in our own short words (and marked as written by hand), never pasted.
  - Meanings are in British English (he left out "organizza" for its American spelling).
  - A headword is one word (he left out "ski tal-baħar": "more than one word").
- About three quarters of the pending rows come from Ġabra's public suggestion form (source
  `UserFeedback`): unchecked, and some meanings are junk ("?", "no idea", "I am sorry", or the joke
  "If I knew I would not need a dictionary" on sintesi). Rows from academic word lists (Spagnol 2011,
  Falzon 2013, DM 2015) are more reliable.

## Growing the dictionary

- About 4,400 verified Ġabra entries aren't in the word sheet (it left out words with no frequency data).
  Mostly rare derived words, but they have checked meanings: the cheapest source of new entries. The
  user said "not now" on 2026-11-18.
- Planned next (2026-11-26): a pilot that finds Maltese words missing from the dictionary in Maltese
  Wikipedia (CC BY-SA), filters out known forms, English, proper nouns and typos, and reports how many of
  the top candidates are real new headwords. If it's worth it: add the EU texts, drafted meanings with
  example sentences, and candidates sent to the review sheet. Nothing is ever published without review.
- **Pilot done** (2026-11-28): see [word-discovery.md](word-discovery.md) for the scripts, the results
  and how to rerun. Top-100 hit rate: 67 real new headwords among words Ġabra knows, 43 among words it
  doesn't. Main finding: many of the commonest Maltese words are missing (li, ma, biex, spiss, ġurnata,
  diġà, ewwel), most of them not in the word sheet at all.
- **First additions from word discovery** (2026-11-29, the user's go-ahead "if you're very confident"):
  160 verified Ġabra entries and 60 words with meanings written by the editor, all in
  `dizzjunarju-added.json` with a note saying where they came from, plus 21 irregular forms (oħra, dik,
  hu, sitt, erba' …) as search forms. Tiers for these come from how many Wikipedia articles use the word.
  The next candidates wait for his review (`data/discovery/`). Details in word-discovery.md.
