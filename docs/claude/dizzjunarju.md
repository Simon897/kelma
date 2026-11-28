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
- The step that applies his answers to the dictionary isn't written yet.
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
