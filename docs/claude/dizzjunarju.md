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
  **2026-12-19, the user, on the proposal** (claude.ai/artifact/F7VBB2PHAKmMY5dkb3kjMY): one page per word
  for both languages (the labels follow the reader's language); no hub pages for now; extras at launch left
  to Claude: the word family (same root) and the word's past game appearances (never a future date: work out
  in the browser which are past); the verb table after launch. First step: one page, designed by Codex
  (`docs/design/2026-12-19-word-page.md`), then built by Claude. Address format still to confirm; proposed:
  `/dizzjunarju/<word as spelt, Maltese letters kept>`, with `-1`, `-2` for words spelt the same. Rules: only
  the book's words get pages; no Maltese written by Claude (examples, usage); thin words get noindex (replaced 2026-12-19: all indexed, see below).
  Codex's design chosen: `prototypes/word-page/kitba-flat.html`. The user, 2026-12-19: no pictures for now.
  **Pilot built** (local, not pushed): `/prototip/kitba` (noindex), `components/dizzjunarju/WordPage.tsx`
  with `lib/word-page.ts` (data for one word, read at build time; tests in `tests/word-page.test.ts`).
  Game days are filtered by the build date, so a page never shows a future day; a day that passes after
  the build shows from the next build. Links to other words go to the book (`dizzjunarju?q=`) until word
  pages have their own addresses.
  The user then asked for **every extra from the proposal on kitba, "to have an idea of the possibilities"**
  (2026-12-19), so the pilot also shows: Ġabra's pronunciation, example sentences and "verbal noun of
  kiteb" (copied by `scripts/word-page-pilot.mjs <gabra dir> <word>` into `data/dizzjunarju/pilot/`), the
  forms the search knows (kitbiet), the verb's table (past, present, imperative; no object endings), "other
  words for <meaning>" (exact same meaning), "close in meaning" (the book's related-words vectors, read at
  build time; mixed quality, labelled as picked by computer), a search title and description, and its own
  share picture (`node scripts/share-images/render.mjs --word kitba` → `public/og/dizzjunarju/`). Not shown:
  hubs (the user said none for now) and links from the games (need the addresses first). Which extras stay
  is the user's choice. Ġabra's examples are its corpus sentences, CC BY 4.0, shown with their source.
  The user liked all of them, and asked for **more samples** (2026-12-19): 11 pages at
  `/prototip/dizzjunarju/<word>` (index at `/prototip/dizzjunarju`, list in `SAMPLE_WORDS`, `lib/word-page.ts`),
  at the proposed address format, Maltese letters kept: kitba, kiteb (verb), tabib, għajn-1/-2 (spelt the
  same), sabiħ (adjective), kif (thin), qattus, bidwi (past Kelma), twerdin (rare), raħ (archaic). Links
  between samples go page to page. Findings: the build writes Maltese file names (`għajn-2.html`) fine, but
  the dev server only matches them if the encoded spelling is listed too (done in development only);
  Ġabra repeats some example sentences with small differences, so the script keeps one of each. "Same
  meaning" matches whole meanings only ("spring (water)" must not match the season). Ġabra's examples cover
  4,330 of the book's 11,097 spellings (48% at level 1, 14% at level 5). Example sources discussed: Ġabra
  first, with the user approving; Korpus Malti is CC BY-NC-SA (ask MLRS); Tatoeba CC BY; hand-written later.
  The user added the level (the book's five dots and "Livell n minn 5") to the pages, then decided
  (2026-12-19, ahead of making the pages site-wide): **the address format is confirmed**:
  `kelmtejn.mt/dizzjunarju/<word as spelt, Maltese letters kept>`, `-1`, `-2` for words spelt the same;
  permanent once live. **No share picture per word**: every word page uses the Dizzjunarju's
  (`public/og/dizzjunarju.png`). Size measured on the samples: about 42 KB of HTML plus about 36 KB of
  Next's navigation files per page, so about 0.8–0.9 GB for 11,665 words against GitHub Pages' 1 GB:
  the navigation files must go (links to word pages are plain links), and the page made lighter.
  More answers (2026-12-19): **"On Kelmtejn" covers all the games** (Kelma, word of the day, Sellum,
  Għerq, Kobba), past days only. **Link to word pages** from the book's entries, the games' end screens
  and the word of the day, and give the pages **breadcrumbs: Home → Dizzjunarju → <word>**. Examples: the
  user asked Claude to check Ġabra's examples itself and pass on only the ones it can't settle (a check
  of the text and its source, not writing Maltese). The new Maltese labels wait for the user's review
  later; keep them in mind. **Game days stay current by a daily rebuild** (the user, 2026-12-19): a
  scheduled run of the deploy workflow just after midnight Malta time; pages show only days up to the
  build date (late at worst, never early). **Thin pages are indexed and in the sitemap like the rest**
  (the user, 2026-12-19, replacing the 14 December rule that they get noindex): after launch, watch
  Search Console's "Crawled – currently not indexed"; if Google skips many short pages, noindex those then.
  First check of Ġabra's 5,774 examples (the site's Maltese checker plus length, numbers, names, whole
  sentence, word present): 1,170 pass everything (1,049 words). 2,180 fail only on words missing from
  Ġabra's forms, mostly forms with pronoun endings Ġabra doesn't list (rasu, miegħu, ommi) but also English
  words (woodwork, pushchairs): teaching the check those endings should clear most. The rest have numbers,
  names, length or fragment problems: leave them out rather than ask the user. Ġabra can't tell whether a
  sentence is natural or suitable (crime news, politics): that needs reading.
- **Word pages, site-wide** (built 2026-12-20, replacing the pilot and its `/prototip/dizzjunarju` samples):
  route `app/(mt)/dizzjunarju/[slug]/page.tsx`, data `lib/word-page.ts` (`pageOf`), page
  `components/dizzjunarju/WordPage.tsx` + `word-page.css`, search text and JSON-LD `lib/word-seo.ts`, sitemap
  `lib/sitemap.ts`; tests `tests/word-page.test.ts`. Every entry at `wordSlug(w, hn)`; every exact spelling with
  no unnumbered entry gets a **spelling page** listing its numbered words (556 on 2026-12-20). The book numbers
  across capitals (Ingliż¹ n.m., ingliż² aġġ.; 16 such groups), so Ingliż and ingliż both have a spelling page
  listing both words, and both name the lowercase one as canonical (only it is in the sitemap): any book
  spelling's `wordHref(w)` reaches a page, which is how the games link. Links between word pages are plain
  `<a>` with `wordHref`. **Breadcrumbs** Kelmtejn → Dizzjunarju → word (the home crumb shows the site's name,
  not a "Home" label, so it needs no Maltese). "On Kelmtejn" groups `gameDaysFor`'s days by game (Kelma with
  the day's answer as tiles), only days before the build's Malta date; for words spelt the same a day is on
  the page of the entry it meant (`GameDay.hn`, the games' side), and on the spelling's page only when it
  fits more than one (hn 0). Word pages preload only Plex Serif bold (`lib/fonts-serif-word.ts`); the
  regular, for examples only, loads where used. Content rules kept from the pilot (family, same meaning,
  close in meaning, now also excluding same-meaning words before taking the top 6); changed: **a verb lists no
  "other forms"** (the search's forms of sab include nsab's nstab, and object endings), only its table; other
  words keep the search's forms, labelled with Ġabra's kinds. Extras (examples by meaning, verb
  tables, verbal noun's verb) come from `data/dizzjunarju/word-pages.json`. Structured data: WebPage,
  BreadcrumbList, DefinedTerm in a DefinedTermSet (schema.org has no inLanguage on DefinedTerm, so it sits on the
  page and the set). Title "word: meanings · Dizzjunarju · Kelmtejn" within 60 characters, description about
  160. **Titles are unique** across all pages (`titleOf`, tested over every page): a spelling page says
  "(2 words)", and words spelt the same whose titles would match add their word class, then their number
  (10 pairs on 2026-12-20: eżatt, kieni, ċuċ, qabel, soċjalist, baħnan, ħabbej, infidil, fessej, ħabsi). Each
  word spelt the same links to the others and to its spelling's page under its heading (the spelling pages
  had no link in). The side column's "Same meaning" and "Related words" are h2s styled smaller (`wp-h2s`),
  peers of the family, not sections inside it. **The user, 2026-12-20:** the near-meaning list is headed
  "Kliem relatati" / "Related words" (was "Qrib fit-tifsira" / "Close in meaning"), with no note that a
  computer picked it; and word pages carry **no source line** (Ġabra, CC BY 4.0) at the foot: to mention
  it less often, the credit is on the About page and the Dizzjunarju page, which every word page links to,
  and that meets CC BY's "any reasonable manner". The examples still say "Eżempju minn Ġabra". Local builds and the dev server make `SAMPLE_SLUGS` only; CI or `WORD_PAGES=all` make all. The
  bookshelf prototypes moved to `/prototip/kotba/antik` and `/prototip/kotba/gheruq` (antik is a word). The
  book's headwords link to their pages (a 44 px target from padding, so the book's layout doesn't move).
  A › after the headword's labels (after għerq, or after the word type when there is no root) shows on a
  phone that the word opens its page: the user chose it on 2026-12-21 from six prototypes
  (`/prototip/kliem`: underline, arrow, whole row, colour, "Ara l-paġna", one-time hint), and placed it
  beside the labels rather than at the end of the line. The › is a link too, hidden from screen readers and
  the keyboard (`.dict-chev` in `app/globals.css`).
  New labels wait for review (`// REVIEW`): wordCrumbs "Fejn inti", wordAround "Fil-ktieb", wordSpeltSame "Kliem
  miktub l-istess", allWords "Il-kliem kollu" (wordGames' kelmaHard was removed with the hard mode).
- **A–Z index** (the user's decision, 2026-12-20: an index of every word, linked from the footer, like an
  "All categories" page): `/dizzjunarju/a-z` and `/dizzjunarju/a-z/<letter>` (`lib/word-index.ts`,
  `AzPage.tsx`; README, "The A–Z index"). The book's letters and order; every entry once, plus the canonical
  spelling pages; letters over 1,200 links split into `/<letter>/2` (only t). "Il-kliem kollu" in the
  footer of every page that has one; the full-screen games have none (a footer would make them scroll).
- **The word pages' Ġabra data** (`data/dizzjunarju/word-pages.json`, built 2026-12-20, replacing the pilot's
  `data/dizzjunarju/pilot/` and `scripts/word-page-pilot.mjs`, both deleted): `node scripts/build-word-pages.mjs
  <unpacked dump>` (about 3 minutes; `--report FILE` lists every decision, `--to-read FILE` the sentences
  waiting for reading). Shape `{ v: 1, source, words: { <slug>: { ex?: [[meaning index, sentence]], fm?:
  [[form, label]], vn?: <verb slug>, vb?: { perf, impf, imp: [[who, form]] } } } }`, empty fields left out;
  tests `tests/word-pages-data.test.ts`. Rules and results (2026-12-20):
  - **Matching**: a Ġabra entry (verified: not pending, not hypothetical) belongs to a book entry only when they
    share a meaning and it is the only entry of that spelling and word class that does (10,645), or by
    elimination (8). 30 Ġabra entries that share a meaning with two same-spelt book entries, and 35 book
    entries with several candidates and no shared meaning, get no data; 1,036 book entries have no Ġabra entry.
  - **No pronunciation** (`ph` dropped): Ġabra's `phonetic` field looks machine-made (ħ always written h, no
    vowel length, final devoicing wrong: ħobż as hɔbs) and agreed with Wiktionary's IPA for 24 of 34 words.
  - **Verb tables only where Wiktionary agrees.** Ġabra's verb forms are mostly generated, and compared cell by
    cell with Wiktionary's conjugation tables, a third of the verbs differ somewhere (beda: Ġabra jibdi,
    Wiktionary jibda; għadda: għaddit / għaddejt; wera: p3 pl urejna; laqa': imperative aiqa'). So a table
    needs, besides one verified, positive, object-free form in every cell and the headword as the past "he",
    a cell-by-cell match with Wiktionary, the i the book adds to a doubled first consonant aside (issemmi /
    ssemmi, the 2026-11-23 issikka rule). The confirmed verbs are `verbsConfirmed` in
    `data/source/word-page-examples.json`: 203 of the 2,646 tables that pass Ġabra's own checks (309 verbs
    whose Wiktionary page was read; the other 2,337 not yet). Two Ġabra entries for one verb (ipprova,
    pprova) give one table when their forms agree. Checking the rest means fetching about 2,300 Wiktionary
    pages (some 2 hours at one every 3 seconds).
  - **Verbal nouns** (`vn`): only when Ġabra marks the word a verbal noun and names its verb, or its root has
    exactly one verified verb, and that verb has a table: 5 now (44 before the tables were cut). Matching
    "Xing" to "to X" in the meanings was tried and left out: it picks the wrong verb of the root (tiżjid to
    żied, not żejjed; tiswiq to saq, not sewwaq).
  - **Forms** (`fm`, not on verbs): the search's forms that Ġabra labels with a number (sg, pl, coll ...),
    duals left out: 5,968 entries.
  - **Examples** (`ex`): Ġabra's corpus sentences, never edited (only the tokenising undone). One goes on when
    (a) the site's Maltese check (`scripts/check-maltese.mjs`, now importable) passes, a word Ġabra lacks
    being accepted only as a preposition with a pronoun ending from Wiktionary's tables (fuqu, miegħu), a
    verified Ġabra noun with a possessive ending (rasu, ommi), 'il, or a word Wiktionary has as Maltese in that
    spelling and doesn't mark misspelt, nonstandard, obsolete, archaic, dated or a pronunciation spelling
    (`wiktionary` in the same file, 459 words; never the open-question forms tibda, jibda, jimla, jiswa,
    tistax and the like); (b) it is a whole sentence of 5–25 words, no digits, at most two names, no quotes,
    brackets or tokenising left (a space before a full stop, "' il"), with the word or one of its forms in it;
    (c) it sits under the book meaning its Ġabra gloss matches; (d) Claude read it and found it natural and
    suitable: no violence, crime, accidents or deaths, politics or public affairs, contentious religion, real
    people or organisations or news about them, sex, drugs, drink or gambling, fragments, English, typing slips,
    or a sentence that doesn't show the meaning (`read` and `readOut` with the reason, in the same file).
    Near copies are kept once; at most 2 per meaning and 3 per word, shortest and plainest first.
    Result: 1,218 examples on 1,194 words. Claude read 1,559 sentences and left out 371. 1,780 more
    wait on a word none of the evidence above settles (sew, minbarra, bħall, għaddej, warajh ...): they stay off
    the pages and off the review list, as the "no unverified words" rule asks. The review list
    (`data/discovery/word-page-examples-review-2026-12-20.csv`) is empty: every sentence was either settled
    or left out. The user's own rulings, if any, go in `approved` / `rejected` and win.
  - **The site's spellings in the sentences** (the user, 2026-12-20): a published sentence takes the site's
    spellings, by `siteSpelling` in `build-word-pages.mjs`, applied as the file is written (and by
    `node scripts/build-word-pages.mjs --site-spelling` to the file already built): anke → anki, ġieb → ġab,
    turnavit → tornavit, paġama → piġama (the 2026-12-09 entry of the corrections log in `docs/claude/maltese.md`),
    and month names in small letters (F'Mejju → F'mejju, Bejn Jannar u Marzu → Bejn jannar u marzu) unless one
    starts the sentence (Diċembru, bix-xita …). Whole words only. Rulings keep Ġabra's text; the test compares
    through the same function.
  - **Second check (2026-12-20, the malti agent):** a sample of 80 published examples (60 random, seed
    20261220, plus the 20 shortest) found 5 problems (6%): one shows another meaning (blokka "lump": a block
    of flats), four look like slips (nersqu for nirsqu, mportanti after a consonant, ċagħaq, "Dan huwa
    forma"). Those, and 7 with a weak fit or an open spelling question (nstabet, każi, bankijiet,
    imbarazz), were moved to `readOut` and taken off every page: 1,205 examples remain. The rate suggests
    others remain in the unsampled ones; a full second read is the way to find them. Open for the user:
    whether quoted Ġabra sentences take his spellings (anke → anki, months in small letters); the
    ċagħak / ċagħaq headword pair; blokka's meaning "a piece of marijuana resin" on a family site.
    New labels to ask him about: wordNear "Kliem relatati" (his wording; the site's other label
    for the same idea is dictRelated "Kliem relatat", kliem taking the masculine singular), Passat / Preżent / Imperattiv (not in Ġabra), kelma arkajka, "Kelma ta' qabel"
    beside "Kelma li jmiss" (maybe "Il-kelma ta' qabel"), "Kif tinqara", "Fejn inti".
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
  Il-Għeruq and Kliem antik) is **off for now**; its `/prototip/kotba/gheruq` and `/prototip/kotba/antik` pages (at `/dizzjunarju/…` until 2026-12-20)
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
  **Second scan, 2026-12-20** (the user saw "Engish" and "Engligh" on Ingliż's page and in its title; a reader
  found wirt's "inheitance"): every word in the meanings checked against Open English WordNet's words (with
  plural, -ed, -ing, -ly … endings taken off) and the 3,000 commonest words of en_50k (the full 50,000 let
  subtitle typos like "strenght" through), and against Wikipedia's list of common misspellings. 53 sure
  corrections added (Ingliż, wirt, maqbar "cemetary", Portugiż "Portugese", kastiljan "Castillian", loki "watercloset" …;
  54 meanings). Left as they are, as not sure: epidemy (mxija; an old English word), enlighted (iddawwal; old
  English), chastize (a variant), smokey (daħna), mimated (mimmat), corphene (lampuka; coryphene?), firemane
  (najjar), stratched (ngiref: stretched or scratched?), seafring vessel (qoxra: seafaring?). Għerq's
  `puzzles.json` copies the meanings, so `fix-gloss-typos.mjs` now fixes it too (19 + 3 places). After a fix,
  rebuild the search files (`build-dizzjunarju-embeddings.mjs`, `build-dizzjunarju-english.mjs`) and the games'
  links (`build-game-links.mjs`: Sellum's ĦATEN is keyed by its meaning).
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

## Levels check (2026-12-19)

The user asked for a check of the levels (the dots) against real usage. The report is
[docs/dictionary-levels-review.md](../dictionary-levels-review.md), and the review list is
`data/discovery/levels-review-2026-12-19.csv`. The user said "apply them" (2026-12-19): the 251 "change" rows (archaic ġagħal left at 5) are in
`data/source/dizzjunarju-levels.json` ({ word, label, meaning?, tier, was, note }), which the build applies last, over
the sheet and hand-added tiers; the "your call" rows (mostly words hardly ever written) are unchanged. Corpora and scripts are in
`%LOCALAPPDATA%/kelma-discovery/freq`. What to remember when setting a level:
- Count all of a word's forms, not just the headword spelling: loan verbs live in their forms (jipprovdi, not ipprovda).
- Wikipedia alone overrates encyclopedia words (ġeoloġija, tassonomija); weigh news and web text too.
- A spelling that is mostly another word (trid, żgħar, naxxar) says nothing about this entry's own sense.
- Written corpora can't judge spoken everyday words (biskott, ombrellun): those need the user's judgement.
- Levels feed the games: Kelma takes tiers 1–3 and Għerq scores by tier, both from words.json (Sellum has its own list,
  answer-candidates.json). Changes go through the Games chat, for tomorrow onwards.

## Spoken spellings (2026-12-20)

- rimiżolja (pl. rimiżolji, odds and ends) was already in the book, but searches for the user's mum's
  rumużulji and the user's rimużolji found nothing: spoken words are rarely written (no spelling of it is in
  the 170M-word corpus), so people type them with their own vowels. Both are now kind "search" forms of
  RIMIŻOLJA in `dizzjunarju-forms.json`. Add such spellings only from a real speaker or source, never the
  variants an AI answer lists (Google's overview offered remiżolji as "standard" with nothing behind it).
- **"Did you mean" for other vowels** (2026-12-21, the user: "Build the vowel-forgiving search. Make it only
  for zero results searches"): when a search finds nothing at all (no Maltese word or form, no English
  meaning, none of the one-or-two-letter misspelling matches), search looks for headwords and forms with the
  same consonants and other vowels (each run of vowels as one mark, `vowelKey`: qittos finds qattus, beħir
  baħar) and offers up to three under "Forsi ridt:" / "Did you mean:", fewest letter changes first, then the
  commoner level; a form that matched shows in brackets. No related words then. It still counts as a missed
  search (lib/missed-searches.ts). `otherVowels` and `ExactResult.vowel` in `lib/dizzjunarju-book.ts`,
  `results()` in `DictionaryBook.tsx`; tests "other vowels (did you mean)". Measured first (shared notes,
  dialect-search-2026-12-20.md): the right word in the three for 98-99% of 1-3 vowel slips and 83% of Ġabra's
  vowel variants, first for 70-90%; collapsing vowels beat dropping them (half the false suggestions). Not
  fixable this way: a dialect spelling that is itself another word (12% of Ġabra's variants): add it as a
  search form. The "Missed searches" tab of the suggestion box sheet is the real test set to check it on.
