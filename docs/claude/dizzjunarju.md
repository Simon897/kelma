# Dictionary guide (Dizzjunarju)

Read `CLAUDE.md` first. The README's "Dizzjunarju" section has the full build details; this guide is
where to look, what to run, and what the user has decided. Add new decisions here.

Growing the word list (research, the weekly discovery batch, the suggestion box, the review sheet)
belongs to the Word discovery chat since 2026-12-13: see [word-discovery.md](word-discovery.md).

The user wants "no mistakes": a word goes in only when it's verified, and meanings are never guessed.

## Where things are

- The page `/dizzjunarju`: a book with turning pages, letter tabs, search and a random word
  (`components/dizzjunarju/DictionaryBook.tsx`, `DizzjunarjuPage.tsx`). Search and the entry format are in
  `lib/dizzjunarju-book.ts`; "related words" search in `lib/dizzjunarju-related.ts`. `?q=word` opens the
  book on a word.
- **A page for each word: planned, not started** (2026-12-14, the user: "probably the next major feature";
  "not now", the architecture comes first, "especially if I intend to add a filter system (for SEO
  purposes)"). Agreed so far: launch on kelmtejn.mt, not the github.io address, with Google Search
  Console; words with little content get noindex; the book stays and links to the pages. Still open:
  the address format (Maltese letters or not, words spelt the same), one bilingual page or one per
  language, which filter or hub pages to build (static export means each must be prebuilt, so a few
  meaningful hubs such as letter, root, word class or theme, not every combination), and build time.
  Addresses are permanent once live, so decide them before launch. A prototype for tabib and għajn was
  offered and put off.
- **Filters shelved** (2026-12-05, the user: not happy with their quality, "shelf them for now (all of
  them)"): `SHOW_FILTERS = false` in `DizzjunarjuPage.tsx` hides the whole row; the code and data stay.
  He also had the rarity chip ("Ta' kuljum") removed and the chips wrap instead of scrolling sideways.
  What was built, for when they come back:
- Filters (prototype, uncommitted): a row of chips **below the book** (the user moved it there,
  2026-12-05): the fixed themes in `data/dizzjunarju/themes.json`, and a theme the
  reader types in English. The user wasn't happy with the embedding themes (2026-12-05: close in meaning
  mixes "words for animals" with "words about animals"), so after a look at how dictionaries build
  categories (Oxford Topics, Longman Lexicon, Historical Thesaurus, WordNet, USAS, Wiktionary) the themes
  now come from **WordNet "is a kind of" links**, in two levels (Annimali › Għasafar, Ħut …), plus word
  class chips (nouns, verbs, adjectives): `prototypes/dizzjunarju-filters/build-wordnet.mjs` writes
  `data/dizzjunarju/themes-wordnet.json` and a report of every entry placed or held, with the reason
  (`wordnet-report.tsv`). It needs Open English WordNet 2025 (CC BY 4.0, credit it if this ships) and
  Princeton WordNet 3.0's `index.sense` for sense counts. An ambiguous English meaning is held, not
  guessed; about 840 entries are placed. `?temi=qodma` shows the old themes to compare. The bookshelf of special books (`BookShelf.tsx`, `lib/dizzjunarju-books.ts`:
  Il-Għeruq and Kliem antik) is **off for now**; its `/dizzjunarju/gheruq` and `/dizzjunarju/antik` pages
  still exist but nothing links to them.
- Data: `data/dizzjunarju/words.json` (one row per entry: word, label, meaning, root, tier, number, forms
  shown) and `forms.json` (every other form, for search). `public/dizzjunarju-search/embeddings.bin` holds
  the related-word vectors, indexed by row.
- **Related words for Maltese words** (2026-12-14, the user: "Yes, add it", after a test of the options
  against `data/source/related-search-test.json`): a Maltese word typed in full (`searchExact`'s `same`: its
  headwords, or if it is no headword, the entries it is a form of) shows as related words the entries whose
  meanings are closest to its own, read straight from `embeddings.bin`: no language model, so nothing big
  to download (`loadNear`, `makeNear`, `nearRows` in `lib/dizzjunarju-related.ts`; tests in
  `tests/dizzjunarju-related.test.ts`). A word's later meanings count for less (dar is "house" before "to
  turn"), two headwords spelt the same take turns (ħmar: donkey words and "blush" words), the word and
  its forms are left out, and nothing under 0.62 similarity shows (qattus had katastrofiku). Some slips
  still get through, as with English (ħobż "bread; loaf" finds vagabond, a "loafer"). The test set's
  Maltese words: 8 of 10 with a right word in the first five, against 0 of 10 before.
- **English related words keep all-MiniLM-L6-v2** (the same test, 2026-12-14): newer small models
  (bge-small, gte-small) were within noise of it on 50 English queries, multilingual ones (135 MB) were
  no better in English and didn't understand typed Maltese, WordNet query expansion added at most one
  query, and richer text per meaning (part of speech, root) scored worse.
- **One-word English searches answered in advance** (2026-12-14, the user approved it): the 20,000
  commonest English words each have their 12 closest entries worked out at build time with the larger
  bge-base-en-v1.5, in `public/dizzjunarju-search/english.txt` (`scripts/build-dizzjunarju-english.mjs`;
  row numbers of words.json in base 36). A one-word query in it (or a plural whose singular is: doctors,
  boxes, cities) is answered from the table, with no model and nothing from jsDelivr or Hugging Face;
  phrases and rarer words still load all-MiniLM-L6-v2 (`fromTable` in `lib/dizzjunarju-related.ts`, tried
  first in `wantRelated`). If the model fails, table words still work. The words: FrequencyWords' en_50k
  (CC BY-SA 4.0), kept to words Open English WordNet lists (CC BY 4.0), so no names; both are credited on
  the about page, and the table is shared under CC BY-SA 4.0. Its inputs and the build model live in
  `~/.cache/kelma-english/` and `~/.cache/kelma-models/`, outside the project. Its first line holds the
  number of rows and a check number of words.json: the page refuses a table of another size and the tests
  fail on any other words.json. On the test set's 50 English queries (41 answered from the table): hit@5
  0.86 as before, R@10 0.91 (the model alone 0.87); the table's own queries 39 of 41. It misses joyful
  (gawdjuż, ferħ, hena: the nouns, not ferħan) and racket (the games sense, not storbju "noise"). 1.0 MB raw,
  573 KB gzip (what GitHub Pages sends), 486 KB brotli, fetched on the first English search.
- Inputs: `data/source/word-sheet.json` (the word sheet: tiers, flags, meanings),
  `data/source/dizzjunarju-added.json` (words added by hand), `data/source/dizzjunarju-forms.json` (forms
  added by hand), and the Ġabra dump.
- **Search, words as they appear in a text** (2026-12-06, after the text-coverage check): besides the
  i in front of two consonants (istess finds stess), `searchExact` now drops the article (il-kelb,
  tal-belt, mill-iskola, also typed with a space: "il kelb", the user's ask; ix-, tad- only when they take
  on the word's first letter, so x-ray stays), a short
  word joined with an apostrophe (b'mod, f'dan), and tries a verb's i or j (irid finds ried through jrid:
  Ġabra lists only the j). "ta'" typed with its apostrophe ranks ta' above ta "to give". Tests in
  `tests/dizzjunarju-book.test.ts` ("words as they appear in a text").
- **Typos in Ġabra's meanings** (2026-12-11, the user found "tp gad about"): fixed through one list,
  `data/source/gloss-typos.json`. `build-dizzjunarju.mjs` and `import-gabra.mjs` apply it as they read Ġabra;
  `node scripts/fix-gloss-typos.mjs` applies it to the files already built (dictionary, word of the day, Sellum's
  meanings, the source lists); the data check fails the build if one comes back. Found by a scan for words used
  once in all the meanings and one letter off a common one ("tp", "resuljt", "momey", "be be"): add new finds to the list.
- **Real duals by hand** (2026-12-11, the user: the site's new name "isn't a word in the dictionary"): Ġabra's
  duals stay out (most are built by rule), but real ones go in `dizzjunarju-forms.json` with kind `dual`, shown
  on the entry and searchable. The first is kelmtejn under kelma (the site is Kelmtejn); on 2026-12-11 the user approved the 8 "real,
  recommend" rows of `data/discovery/duals-2026-12-11.csv` (sentejn, jumejn, sagħtejn, għajnejn, mitejn, elfejn,
  xofftejn, spallejn); its "unsure" rows wait for a decision. A hand form can carry `meaning` (part of the
  entry's meaning) to pick one of two entries spelt the same: għajnejn goes on għajn "eye", not "spring". The test "has none of
  the duals built by rule" lists the entries allowed a dual: add to it with each new one.
- **One-letter forms are dropped** in the build: Ġabra lists "a" as a form of speċjalista.
- **Benchmark** (2026-12-14, the user: "set a benchmark as I continue working on improving the dictionary"):
  [docs/dictionary-benchmark.md](../dictionary-benchmark.md) compares the Dizzjunarju with Dizzjunarju.mt, Glosbe
  and Ġabra, with 22 fixed searches and coverage of written Maltese. Rerun `node scripts/dictionary-benchmark.mjs`
  after big changes and add a row to its history table.
- **Misspellings in search** (2026-12-13, the user typed "karretun" for karrettun and got nothing): when no
  Maltese word or form is typed in full, from 4 letters search adds headwords and forms one letter away (two from 7
  letters): a letter added, dropped, changed or two swapped. They rank below every real match and don't count as
  Maltese, so related words still come and the search is still reported as missed. `editDistance` and the end of
  `searchExact` in `lib/dizzjunarju-book.ts`; tests "misspelt words".
- **Pronoun endings in search** (2026-12-06, the user: "Yes, fix both"): a word with a pronoun ending finds
  its headword first (wiċċu → wiċċ, qalli → qal, ħiltu → ħila, miegħu → ma'), ahead of a form of another
  word spelt the same (wiċċeċ "to grimace", qalla "to fry"); the book shows the typed word as the form
  that matched. `withoutEnding` in `lib/dizzjunarju-book.ts`; tests "words with a pronoun ending".
- **The everyday reading first** (2026-12-08, the user: ħadra is "a wedding party" in the book, but
  everyone reads it as green): `data/dizzjunarju/form-first.json` lists words that are a headword of their
  own but are read far more often as a form of another headword (ħadra → aħdar, kont → kien, trid → ried,
  taraġ → tarġa, tagħna → ta', and adjective plurals like żgħar → żgħir). Search puts that headword first,
  above even the same word typed exactly, and the headword spelt the same second. Hand-picked from the 266
  headwords that are also a form of an equally common word; the rest stay as they are (ħin, triq, suq and
  riħ are read as themselves). The games use the same list for their meanings (the games chat, 2026-12-08).
  To add one: the word must be in its headword's forms (a test checks).
- **Missing feminines and plurals of adjectives** (2026-12-08, the user: missing forms make the games
  reject good words): Ġabra's form tables leave out many, mostly participles and loan adjectives
  (magħrufa, interna, eżekuttiva, għajjiena, tajjba, qiegħdin). 198 added as search forms in
  `dizzjunarju-forms.json`: the regular ending (-a, -in, -i, and the last vowel dropped as in imqaddes →
  mqaddsa) tried on every adjective, and kept only where the form is in Maltese text at least 5 times
  (Wikipedia and Leipzig, lower case) and isn't already another word. Left out by hand: verb forms with an
  ending (tagħtina, talbna), bli, stessa, waħdi. Script: scratchpad `fem/find.mjs` (2026-12-08).
  Kelma takes the 5-tile ones as guesses (the games chat adds them after a dictionary change).
- **Hidden words fixed** (2026-12-06): ħafna (Ġabra's verified DET, meaning "many; numerous; plenty; very;
  a lot", its bare "mass; lot" written as "a lot") and tweġiba "response" are entries of their own; tmien
  (eight) and ħoloq (he created) are search forms of tmienja and ħalaq. tmien still lists tmun and tomna
  first (both tier 1, and tmien is a real plural of tomna); tmienja is third.
- **Common words from the text-coverage check** (2026-12-06, the user: "Yes, add them"): of the 99
  missing headwords, 85 are entries with meanings written by the editor (none is verified in Ġabra: staqsa,
  illi, ladarba, fomm, rispett, raġun, baġit, kunflitt …). Verbs that start with a doubled consonant take
  their i (irriżulta, iddiskuta). Past participles became search forms of their verbs, not entries
  (miktub/miktuba → kiteb, magħluq → għalaq, maħsub, msejjaħ, maħruġ, mitlub, mifrux, miġbur, miexi), as did
  bin (→ iben), jeħtieġ (→ ħtieġ) and staqsa's forms (jistaqsi …), in dizzjunarju-forms.json, kind
  "search". partikulari, propju and midja are pending in the word sheet, so they wait for the review.
- The suggestion box under the book (`components/dizzjunarju/SuggestBox.tsx`) sends readers' missing words
  to a Google Sheet through `scripts/suggestion-box.gs`. Searches that find nothing are sent there too,
  anonymously, once typing stops (`lib/missed-searches.ts`, 2026-12-13; `searchExact` reports a
  whole-word English match as `meaning`): the Word discovery chat uses them (word-discovery.md).
- The old category carousels are kept but not shown (`data/words/`, `lib/dizzjunarju.ts`,
  `WordCarousel.tsx`): don't delete them.

## Rebuilding

```bash
node scripts/build-dizzjunarju.mjs <unpacked Ġabra dump folder>   # words.json and forms.json
node scripts/build-dizzjunarju-embeddings.mjs                        # always after words.json changes
node scripts/build-dizzjunarju-english.mjs                           # always after words.json changes (a few minutes)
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
- **Roots Ġabra leaves out** (the user, 2026-12-10, for Għerq): `data/source/dizzjunarju-roots.json` gives a
  root to Semitic words that have none (participles like mfaqqar, nouns of one act like għajta, words
  Ġabra files under another part of speech). A root goes in only when Ġabra has it or the word follows a
  Maltese pattern of a root other entries already have; never for loanwords that only look Semitic
  (kalma, malja, kitarra, maktur). The build fails on a word with no rootless entry.
- **Months are words, not proper nouns** (the user, 2026-12-09): all twelve are in, as n.m., in small
  letters (april, though Ġabra writes April), with the English month name as the meaning, capitalised.
  marzu, ġunju and ottubru are in `dizzjunarju-added.json`, april came back out of `EXCLUDE`.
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
- **Never a hypothetical Ġabra entry** (a form Ġabra built by rule, not one in real use), also for words
  added by hand: the build skips them (2026-12-01). This caught *faraġ*, added by word discovery as the
  hypothetical verb "to console"; it is now Ġabra's real noun "solace; comfort; succour".
- **Archaic words (`ark.`)** (2026-12-01): a word is labelled archaic when Ġabra marks its verified entry
  archaic. Hand-added ones take `"archaic": true` in `dizzjunarju-added.json` (tier 5, like the sheet's).
  Research found Ġabra has only 115 archaic entries, 79 of them hypothetical; the 12 real ones missing
  were added (afdar, għaxwex, ħassula, ħawwaħ, ħewa "fresh air", ħtekk, miskra, riqi, sarraġ, tifġir,
  wesqa, ximek), giving 29. moqbejl was left out: its only source is Ġabra's public suggestion form.
  Wiktionary's labels (archaic, obsolete, dated) are uneven, often on one meaning only, and mark everyday
  words such as ħabb and ċanga "dated", so they are evidence for the user's review, not a source on their
  own: 124 candidates, with Ġabra, Wiktionary, tier and Wikipedia-usage evidence, are in
  `data/discovery/archaic-candidates-2026-12-01.csv`.
- **Archaic words from old dictionaries** (2026-12-05): the user chose Vassalli (1796) and Falzon (1845),
  both public domain, and set the rule **"Do not include any archaic words you are not confident of not
  making a mistake."** A word counts as confident only with a clear reading, no match in the dictionary or
  Ġabra (matched loosely), no use in Wikipedia or Leipzig, and no sign of being a formation, old spelling,
  loanword, plant or animal name, historical term or dialect. Falzon's whole dictionary gave 3 confident
  words and 38 probable ones held for his check (`data/discovery/falzon-archaic-2026-12-05.csv`; method in
  word-discovery.md).
- **Only verified archaic words** (2026-12-05, the user's decision): he can't judge words he has never
  heard, so the dictionary takes an archaic word only when a reliable source verifies it as archaic
  (today: an archaic entry Ġabra has verified). Lists built from my own judgement, like the Falzon list,
  stay as research and are not added, not even the 3 "confident" words.
- **Shelved** (2026-12-05): growing the archaic list is on hold until there's a reliable source. Aquilina's
  *Maltese–English Dictionary* (1987–90) labels archaic words, but it's print only (a 2010 University of
  Arizona digital edition never seems to have been published). The user could check a list against it at
  the University of Malta library: record Aquilina's label, volume and page, never his wording.

- **No English loanwords from the missing-words search** (2026-12-05, the user: "exclude loan words such
  as 'ditektiv'"): Maltese spellings of English words (ditektiv, vidjow, softwer, bejbisiter) are left
  out. I read this as English loans only: Italian and Sicilian loans (oċean, midalja, pjanu) are a large
  part of everyday Maltese and stay; ask him if a case is unclear.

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
  On 2026-12-09 he had 21 of those entries merged into the entry already there under another spelling
  (anke into anki, ġieb into ġab, turnavit into tornavit, paġama into piġama…): each is now a `form`
  record with `merged`, still found by search, its new senses added with `add`. Before adding a word,
  look for other spellings too: e/i, o/u, a vowel more or less, r/l (purċinell, pulċinell).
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
  hu, sitt, erba' …) as search forms. Tiers for these come from how many Wikipedia articles use the word (since 2026-12-13: 150+ → 1, 20+ → 2, 4+ → 3, else 4, fitted to Ġabra's tiers; everyday spoken words have levels set by the user; see word-discovery.md).
  The next candidates wait for his review (`data/discovery/`). Details in word-discovery.md.
- **Missing words from English added** (2026-12-05, the user: "I'm happy to add them"): the 282 Maltese
  words checked "right" in `data/discovery/missing-words-2026-12-05*.csv` (the 10,000 commonest English
  words) are in `dizzjunarju-added.json`, 11 from verified Ġabra entries and 271 with meanings written by
  the editor (most are pending or missing in Ġabra). Meanings use British spelling (colourful, pavement,
  motorway) and say which sense where English is ambiguous (lime (quicklime), orgni "organ (the musical
  instrument)"). Nouns without a Ġabra gender are plain "n.". Four that are pending in the word sheet
  (maestro, mango, fażull, newl) were left to the review. The "rare" ones (verified in Ġabra but unused)
  were not added; they wait for his say.

## Coverage forms (2026-12-14)

To find more of the commonest written words (the benchmark's coverage target, `docs/dictionary-benchmark.md`),
3,823 search forms (3,774 spellings) went on existing headwords in `data/source/dizzjunarju-forms.json`, all
kind "search" with a note "coverage gaps". No new entries, so words.json, the embeddings and the English table
did not change. What went in, and the rules to keep for later rounds:
- **Kept only where attested:** at least 5 uses in Maltese Wikipedia (lower case) plus the Leipzig Maltese
  corpora (news 2020, newscrawl 2012, web 2012), and not already found by search.
- **Prepositions with pronoun endings** (fih, bihom, lejha, għalija, bejnietna, nnifsi …): every person of each
  preposition. għaliha, għalina, għalikom, għalihom and minna read first as għal and minn (`form-first.json`), not
  as għali "expensive" and min "who".
- **Negatives in -x** made from each verb's forms (kienx, jridx, ma qalux), plus the copulas mhux, mhix,
  mhumiex, mhijiex on huwa. għad's negatives (għadx, għadux) go on the adverb "still".
- **Verb forms** of loan verbs and derived verbs (jinkludu, tippubblika, ffurmaw), **feminine/plural adjectives
  and participles** (a short list read by hand: ewlenija, mibnija, mdorrijin …), **noun plurals** in -iet/-ijiet,
  and -i only on nouns with no root (loans: numri, testi), because -i on a Semitic noun is usually "my" (ommi,
  rasi, oħti, missieri are left out).
- **Ġabra's forms with object or possessive endings** (rnexxielu, jagħmilha, saqajh), used 5+ times, on the
  entry with the same lemma and part of speech. Ġabra's duals stay out.
- **Participles and passives of everyday verbs** listed by hand (nstab, maqtul, miżjud, mdawwar, mitkellem).
- **Left out after reading:** forms that are other words (muri "walls", żbalji "mistakes", triqtu "his road",
  idejna "our hands", koloni "colonies"), inawgura (not awgura), qisha/qishom ("like", no entry), and the
  forms of sar "to become" (the dictionary only has sar "to ripen").
- **Two entries spelt the same:** the form goes on the commoner sense (ħalla "to leave", mar "to go", beda
  "to begin", qal "to say"); a plural both share stays on both (fatturi, pjani).

## Collectives and tuta (2026-12-17)

From the user's Kobba feedback, through the Games chat:
- **tuta is the mulberry**, not the blackberry (that is għollieq). Ġabra says blackberry; the fix is a `meaning`
  record in `dizzjunarju-review.json` (ref "2026-12-17 tuta", written by hand), not `gloss-typos.json`, which
  would also change għollieq's "blackberry bush".
- **Collectives in Kobba where there is one** (ŻEBBUĠ, not ŻEBBUĠA): Kobba can only use a collective the entry
  lists as kind "coll". Added in `dizzjunarju-forms.json`: naħal, nemel, qamel, żebbuġ, qargħ (Ġabra spells it
  qara'), ċiċri, piżelli (Ġabra calls these two plurals), and tut, qastan, ħjar, dulliegħ (not in Ġabra, used
  10–44 times in Maltese text). fażol was left out: not in Ġabra and not found in the texts.
- A kind given by hand now replaces Ġabra's kind for the same form (`build-dizzjunarju.mjs`), so ċiċri and
  piżelli show as collectives; no other entry changed.
