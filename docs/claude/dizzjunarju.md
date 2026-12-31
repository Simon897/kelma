# Dictionary guide (Dizzjunarju)

What the user has decided about the dictionary, and what must hold. The README's "Dizzjunarju" section has the build
details. Full history, with test results and superseded plans: [history](history/2026-12-22-dizzjunarju.md).
Growing the word list has its own guide: [word-discovery.md](word-discovery.md).

The user wants **"no mistakes"**: a word goes in only when it is verified, and a meaning is never guessed.

## Where things are

- The book at `/dizzjunarju`: `components/dizzjunarju/`, search in `lib/dizzjunarju-book.ts`, related words in
  `lib/dizzjunarju-related.ts`. `?q=word` opens it on a word. The A–Z index: `lib/word-index.ts`.
- Word pages: `app/(mt)/dizzjunarju/[slug]`, `lib/word-page.ts`, `lib/word-seo.ts`.
- Built data: `data/dizzjunarju/words.json` (one row per entry) and `forms.json` (other forms, for search).
- Sources in `data/source/`: `word-sheet.json`, `dizzjunarju-added.json` (words added by hand), `-forms.json`,
  `-roots.json`, `-levels.json`, `-review.json` (the user's sheet answers) and `gloss-typos.json`.

**To rebuild after any change to a source: `npm run dictionary`** (about 4 minutes, or 15 if the vectors kept in `~/.cache/kelma-models` are gone; run it in the background). It
does every step in order and ends with the checks. If words were added, removed or respelt, follow "New dictionary words" in [games.md](games.md) after it.
**Every time words are added, update the total the site shows** (the user, 2026-12-26), in the same pull request: `WORD_TOTAL` in `lib/site.ts`, a whole
thousand rounded down, feeds every text and the descriptions for Google. Then redraw the share picture as the note there says. A test fails when either is old.
Word pages' examples and verb tables are separate: `node scripts/build-word-pages.mjs <dump>`, about 3 minutes.
A full run on 2026-12-24 would also have dropped or moved 43 older examples and forms, so compare its result before keeping it.
`npm run build` in this folder makes only sample word pages; `WORD_PAGES=all` or CI makes them all.

## What goes in

- **Clean, verified words only.** Never a pending or hypothetical Ġabra entry as a source, also for words added by hand.
- **No proper nouns, place names, surnames or English-only words**, even when the user approves the row. If the word
  also has an ordinary meaning (qlejgħa "small fortress"), only that goes in. Exclusions the sheet doesn't flag are in
  `EXCLUDE` in `build-dizzjunarju.mjs`, with the reason.
- **Words for people from a place** (Qormi, Munxari, belti) go in, all of them (the user, 2026-12-25: "either everything or nothing"),
  though place names stay out. The missing ones are still to be collected and shown to the user in a batch.
- **Loans:** Italian and Sicilian ones are everyday Maltese and go in. English loans go in only when widely used and needed,
  with no everyday Maltese word for them, marked `"origin": "en"` (the user, 2026-12-22; the spelling rules are in
  [maltese.md](maltese.md)). Ones already in, such as klabb and sport, stay.
- **Months are words:** all twelve, n.m., in small letters.
- **A headword is one word.** "Ski tal-baħar", "kull meta" and "kull fejn" are phrases, so they stay out.
- **Common words with a meaning of their own get an entry, even when they are a form of another word** (the user, 2026-12-26):
  prepositions with a pronoun ending (miegħek "with you", tiegħi, għandi), and small words such as hu, din, kollha, waħdi, għadni,
  ilni, mhix and ruħi. 211 went in that day, all those seen in at least three of six text collections; the rarer ones (taħtkom, minfloki) are
  only search forms of the main word. "You" says "(one person)" or "(several people)".
- **Other inflected forms are search forms, not entries:** forms of verbs, nouns and adjectives (ktibtlu, kelbi, plurals), and
  participles of a verb already in. A form gets its own entry only if its main word isn't in the dictionary. The user wants
  each one found **and explained** ("I wrote to him", not just "to write"): see "Explaining a verb form" below.
  Exception: everyday participles used as adjectives that the user approved, such as nieżel, tiela', maqful, miksur and
  misruq (2026-12-25), like dieħel. Give each its verb's root in `data/source/dizzjunarju-roots.json`.
- **Archaic words (`ark.`, level 5) only when a reliable source verifies them:** today, a verified archaic Ġabra
  entry. The user can't judge words they have never heard, so lists built on Claude's judgement (Falzon 1845) stay as
  research. Growing the archaic list is **shelved** until there is a source. Aquilina's dictionary could confirm one:
  record the label, volume and page, never the wording.
- **Before adding a word, look for its other spellings:** the i in front, a vowel more or less, e/i, o/u, r/l, gh for għ, an
  apostrophe. Several "missing" words were already in (lanġasa, xlokk, peniżola).
- New words go at the **end** of `dizzjunarju-added.json`, because the home page shows the last five. Never re-sort it.
  Until a word is added after miegħek, it shows five rarer ones instead (`SHOWCASE` in `lib/recent-words.ts`; the user, 2026-12-27).
  A note that starts "Respelt" keeps a respelling off the home page.

## How an entry reads

- **Meanings** are Ġabra's word for word when it has a verified entry (`"from": "gabra"`). Otherwise Claude writes one
  in short, plain words, marked `"from": "editor"`: British English, saying which sense where English is ambiguous.
  **Never copied from another dictionary.** If the user sends a meaning, rewrite it, as theirs may come from one.
- "Add to existing word" puts Ġabra's meaning first and the user's after; "Replace" replaces it.
- **Gender** comes from Ġabra, or from the user. Otherwise the label is plain "n.". Never guessed.
- **The i in front:** a word starting with a doubled consonant is spelt with it (issikka). Two different consonants
  (lsien, mnieħer) follow Ġabra, until the user confirms the official rule. Search treats that i as optional.
- **One entry per word:** other spellings are search forms (anke → anki, ġieb → ġab, turnavit → tornavit, ċagħak → ċagħaq, kawza → kawża).
  Capitals follow Ġabra (Malti, Ingliż).
- **Roots** missing in Ġabra are added only when Ġabra confirms them elsewhere or the word follows a pattern of a
  root other entries have. Never for loanwords that only look Semitic (kitarra). **One letter to a tile**, GĦ aside:
  Ġabra's m-n-tn-j and k-m-pl-j are shown as m-n-t-n-j and k-m-p-l-j (the user, 2026-12-23). The build does it.
- **Real duals only**, added by hand with kind `dual` and the user's yes (kelmtejn, sentejn, jumejn, sagħtejn,
  għajnejn, mitejn, elfejn, xofftejn, spallejn; since 2026-12-25 irkopptejn, biċċtejn, passejn, subgħajn, ħaddejn, daqqtejn, minkbejn). Ġabra's duals are mostly built by rule, so they stay out.
- **Collectives** the games need are forms of kind `coll` (tut, naħal, ħjar). fażol stays out. tuta is the mulberry.
- **Wrong meanings:** a typo goes in `gloss-typos.json`; a wrong meaning gets a `meaning` record in
  `dizzjunarju-review.json`. Unsure ones are left as they are.
- **A respelling** is a `respell` record in `dizzjunarju-review.json`: the old spelling stays searchable, and Ġabra's printed
  forms are dropped, so add the plural and feminine in the new spelling by hand. A puzzle word goes in `lib/game-links.ts`.
- Long meanings wrap to 3 lines, then "…".

## Levels (the five dots)

- From use in real text: Wikipedia articles 150+ → 1, 20+ → 2, 4+ → 3, else 4, weighed against news and web text.
  Count **all of a word's forms**, but not another word spelt the same (liem "which" made liem "to blame" level 1). Written text can't judge spoken everyday words, so ask the user about those.
- Levels the user set or checked say so in the entry's note: never recalculate them. Corrections go in
  `dizzjunarju-levels.json`. Levels feed Kelma and Għerq, so follow "New dictionary words" in [games.md](games.md). Where a change would renumber words spelt the same,
  add `"keepNumber": true`, so each address (`/ħalla-1`) keeps its word.

## Search

- Works on words as they appear in text: with the article (il-kelb, "il kelb"), joined by an apostrophe (b'mod), a
  verb's i or j (irid), pronoun endings (wiċċu finds wiċċ).
- **The everyday reading first** (`form-first.json`): ħadra finds aħdar before the wedding party.
- Misspellings of one letter, or two from 7 letters, rank below every real match. **Other vowels** ("Forsi
  ridt:") are offered **only when a search finds nothing**, up to three. Both still count as missed searches.
- Search forms (kind "search") must be used at least 5 times in real text, or come from a real speaker or source (rimużolji), never from an
  AI answer's list. A form that is really another word stays out (muri, żbalji); -i on a
  Semitic noun is usually "my", not a plural (ommi). Between two entries spelt the same, the form goes on the commoner sense.
- Related words for English and Maltese words come from tables built in advance; only phrases and rarer English
  words load a language model. The tables must match `words.json`, or the tests fail.
- Suggestions and searches that find nothing go anonymously to the suggestion sheet.
- **Every form in a verb table is a search form**, and so are the forms of 307 loan verbs in -a that have no table (`search` in
  `verb-tables-built.json`: by rule, after the user approved 10 samples on 2026-12-26; never shown on a page). After a table
  changes, run `build-word-pages.mjs`, then `build-dizzjunarju.mjs`. A test fails if a form is missing.
  Where the o of a loan verb loses its stress, texts often write u (jippruvaw, jivvutaw): a u spelling found in texts is a search form too.
- After a big change, rerun the [benchmark](../dictionary-benchmark.md) and add a row to its history.

## Explaining a verb form

- Typing a verb's form shows what it means under its verb, in the three search boxes (the book, the home page, the word pages):
  ktibt is “I wrote” or “you wrote” (one person). It is made from the verb's **first** meaning (`lib/verb-meaning.ts`) and the form's
  tags (`form-tags.json`, rebuilt whenever `forms.json` changes), by `explainForm` in `lib/dizzjunarju-book.ts`. Nothing is stored.
- "he/it" and "she/it", because Maltese has no separate "it". The headword is explained too (kiteb, “he/it wrote”).
- A form without tags, a misspelling and a meaning that doesn't start with "to" get no explanation, never a guess.
- After changing a verb's first meaning to one that starts with an irregular English verb, check its past in `lib/verb-meaning.ts`.
- **Forms with endings** (ktibtlu “I wrote to/for him”, jridhiex “he/it does not want her/it”; the user, 2026-12-27) are worked out as they are
  typed, by the text reader's rules (`endings` in `lib/reader.ts`, `searchBook` in `lib/dizzjunarju-book.ts`), so no list is stored. They matched
  Ġabra's own reading for 97% of 5,928 such forms seen in real texts (the rules were tuned on that list). Of 200 others picked at random, about 3 in 100 were wrong, judged by
  Claude, not a native speaker. Where English has no sure place for the pronoun, nothing is explained.

## The book page

- **Filters are shelved**, all of them (`SHOW_FILTERS = false`): the user wasn't happy with their quality. Keep the code and
  data. If they return: below the book, chips that wrap, themes from WordNet "is a kind of" links, no rarity chip.
- The bookshelf of special books is off; its two pages are at `/prototip/kotba/`.
- The old category carousels are hidden, not deleted (`data/words/`, `lib/dizzjunarju.ts`, `WordCarousel.tsx`): keep them.
- One page at a time on phones. A › beside a headword's labels shows that the word opens its page.

## Word pages (live)

- **Address, permanent:** `/dizzjunarju/<word as spelt, Maltese letters kept>`, with `-1`, `-2` for words spelt the
  same, plus a page for the spelling itself listing them. So when a namesake arrives, the old address becomes that page. A respelt
  word's old address leads to the new one (the user, 2026-12-22): add it to `data/source/moved-addresses.json`, and
  `after-build.mjs` writes the page. The dev server doesn't have these. Ask the user before removing a word. The published
  check fails if an address leads nowhere.
- An English loan (`"origin": "en"`) says "mill-Ingliż" / "from English" beside its part of speech.
- **Sensitive words** (the user, 2026-12-22): abuse, sexual violence, suicide and killing, vulgar words and slurs, listed in
  `data/source/sensitive-words.json`. They keep their entry, search and indexed page, but are never featured: not among the
  home page's new words, as the word of the day, or as a game's answer, theme word or suggested route, and they get no example
  sentence. Where only one sense is sensitive (pastizz), only that sense is left out. Ordinary news words (terroriżmu, abort)
  are not on it. The rule and its check are in `lib/sensitive-words.ts`.
- One page serves both languages. It is built in English and opens so for new visitors (the user, 2026-12-28); a saved choice wins, and
  someone who came from a Maltese page of the site stays in Maltese (`useLang` in `WordPage.tsx`). The A–Z pages do the same. Links to word pages are plain `<a>` with `wordHref`. Titles are unique.
- **Every page is indexed** and in the sitemap, thin ones too. After launch, watch Search Console's "Crawled –
  currently not indexed" and reconsider if Google skips many. The site has been open to search engines since 2026-12-25.
- **On the page:** meanings, level, word family, forms, same meaning, "Kliem relatati" / "Related words" (with no
  note that a computer picked them), examples, a verb table where confirmed, and "On Kelmtejn", past days only (a nightly rebuild
  adds yesterday). Breadcrumbs: Kelmtejn → Dizzjunarju → word.
- **"Report a mistake"** (the user, 2026-12-27) comes after everything about the word itself. It opens the dictionary's suggestion
  box with the word and its number filled in (`lib/suggest-link.ts`). Reports land in the sheet's Suggestions tab with the
  missing words: a word that is already in the dictionary is a report.
- **Not on the page, by the user's choice:** pictures (for now), a share picture per word (all use the Dizzjunarju's), a source
  line at the foot, hub pages by theme or class. Pronunciation is left out because Ġabra's is unreliable.
- **Examples** are Ġabra's sentences, never written by Claude, labelled "Eżempju minn Ġabra". One is shown only if it
  passes the Maltese check, is a whole sentence of 5–25 words that shows the meaning, and has been read and found natural.
  Leave out violence, crime, accidents, deaths, politics, contentious religion, real people or organisations, sex,
  drugs, drink, gambling, and anything doubtful. At most 2 per meaning and 3 per word. They take the site's spellings (anki, months in small letters).
- **Verb tables:** 1,907 of 3,878 verbs (2026-12-28), of three kinds and two of their own. 745 are Ġabra's and agree with Wiktionary in all 16 forms (`verbsConfirmed` in
  `data/source/word-page-examples.json`). 320 are Wiktionary's, where Ġabra has a wrong form or none (the user, 2026-12-24;
  `data/source/verb-tables.json`; CC BY-SA 4.0, credited on the About page).
  840 are worked out from similar verbs (the user, 2026-12-26: "Add the ones seen in real text"; `tables` in
  `data/source/verb-tables-built.json`): no match in Wiktionary is needed, but at least four different forms are found in real
  texts, a verb with a Maltese root agrees with Ġabra in every form (except the 11 below and those of the second round), and no rival spelling is in use. Tested on tables already
  known, 706 of 716 came out fully right. xtaq is corrected by hand from the texts (nixtieq, xtieq).
  24 of them are everyday verbs added after a look at each (the user, 2026-12-27: "Yes, start now"). 11 differ from Ġabra or have
  nothing there (jixtri, not jixtara): the texts have our forms and not Ġabra's, and Wiktionary or similar verbs agree. fadal has only three
  forms in texts, but Wiktionary agrees in all 16. In the present plural,
  Wiktionary's automatic tables often have a vowel the texts never do (jisarqu for jisirqu): trust Ġabra and the texts there.
  A new one from Wiktionary needs the same meaning in Wiktionary (a same-spelled verb's table can match: għażel "to spin" and "to choose"),
  different forms found in real texts (four, or six if Wiktionary is the only source), and no rival spelling in use: vowels,
  o/u, single or double letters, -ixxejt or -ejt. Verbs that failed are in `verbsHeld`, by reason.
  A fresh review on 2026-12-25 found no wrong form in 60 tables picked at random, and took off five older ones that were another verb's
  (dar³, ħażen², tewa², bera, ħaba).
- **The user's choice between two forms** (15 questions, 2026-12-27) gave nine more tables: għen has għent and għenna; ħalaq keeps ħalaq
  and ħlaqt, though texts mostly write ħoloq and ħolqot, which the search finds; ikkalkula has jikkalkulaw. It also respelt six entries: waġġa' is
  now weġġa', bala' is bela', straħ is strieħ, roħos is raħas, appoġġa is appoġġja, and ftehem is one entry with ftiehem (ftehimt,
  niftiehmu). liem "to blame" went from level 1 to 5: its level counted liem "which", and the user has never heard the verb. It has no table.
- **Common verbs, second round** (the user, 2026-12-28: "Both groups"): 48 more at levels 1 and 2, mostly passives (issejjaħ, tneħħa,
  jitmexxew) and loans (skarta). Where Ġabra has another form (jitneħħi, jiswi, jifdi), the texts have ours and not Ġabra's; the forms nobody
  writes, such as "I was moved", follow the tables of similar verbs. xeraq has three forms in texts, and Ġabra and Wiktionary agree
  on its past. Many of the verbs still left at these levels are rare ones that share a spelling with a common word, like liem.
- **kellu and af** don't fit the 16 forms (`own` in `data/source/verb-tables-built.json`; the user, 2026-12-28: "Good as it is"). kellu has past,
  present and future (kelli, għandi, se jkolli), the only verb with a Futur column; af has its past in two words (kont naf). af stays
  the headword: the user wasn't sure between af and jaf, and jaf finds it.
- **Thirty more answers** (the user, 2026-12-28) gave 55 tables. Loans in -ixxa have the long past (ikkontribwixxiet, not ikkontribwiet, which the search
  finds). The user chose it for three verbs, and the others follow. issuġġerixxa, eżawrixxa, eżegwixxa and attribwixxa show both, because texts mostly have the short one
  (issuġġeriet). The past "they" of nżamm, nħall, nħass, ntemm, ndaqq and
  ngħadd shows both spellings, -ew first (nżammew / nżammu): the user wasn't sure, Wiktionary has -ew, and texts mostly have -u. jiċċaqalqu,
  not jiċċaqilqu; hedejt; bellejt and jbill; jishru; jaħter; nħraqt; tjibt; ittieħidt; tħeġġu.
- **Entries joined** the same day: weża with uża ("not a standard maltese word"), the verb għad with qal, nqal with ntqal, stabilixxa with stabbilixxa; nxara is
  now nxtara. diem and dam stay two, and diem has no table because its past is dam. 26 rare verbs went to level 5: a common word is spelt
  the same (qal "to seek shelter"), and the user wouldn't use them. They would use barra, xita, beraħ, dell, kenn and għama as verbs, so those keep theirs.
- **o or u:** where a loan verb's o loses its stress, 33 tables show both spellings, the o first (jipprovaw / jippruvaw). The user
  chose the o, isn't sure, and hears both (2026-12-27); real texts prefer the u in 26 of the 29 they saw. ivvota, stona, sposta and
  imposta follow the same treatment without a question of their own. inkolla, sfronda and żmonta stay search-only: too few of their
  forms are found in texts. No official rule was found.
- **Verbs still without a table** stay so until each is settled. The user chose between two forms for 20 of the least certain
  (2026-12-26): Claude's form was right for 7 of 16, so never publish a low-confidence table unasked. Where the two
  disagreed, Ġabra's form was usually right. To check a doubtful form, ask the user to choose between two, never to approve one.
- The **A–Z index** (`/dizzjunarju/a-z`) is linked as "Il-kliem kollu" in every footer; the full-screen games have none.

## Crediting Ġabra

The licences are named only in the small-print credits at the end of the About page, and must stay there with their links and
"with changes": Ġabra (CC BY 4.0), Wiktionary's verb tables and FrequencyWords (CC BY-SA 4.0), Open English WordNet (CC BY 4.0).

**Where the meanings come from** is said one way everywhere: about half from Ġabra, the rest added for Kelmtejn and may contain
mistakes. The site doesn't mention AI (the user, 2026-12-27: it draws bad feedback and needn't be stated). So never say or imply that a
person wrote or checked the meanings either: no "by hand" or "reviewed". The line that the voice is a computer's stays, because
[Microsoft's rules](https://learn.microsoft.com/en-us/legal/ai-code-of-conduct) ask for it. The text is `SOURCES` in `lib/i18n`, and `tests/sources.test.ts` fails when "about half" stops being true.
The About page gives the sources and the limits, but not the methods (the user: "not expose my methods too much").

## The review sheet

Unverified words the user reviews are in the Google Sheet "dizzjunarju-review" (id
`1IF5S2URs_n7VffLkfrnqqoscFuU38Bc3MHQe55tph3Y`, Review tab). A fuller answered copy from 2026-11-29 is
`13ncIvEek2YDGhz5cBFq-UJe_6qbjw6Ys`, gid `278642030`.

- **Never write `dizzjunarju-review.xlsx`** or run `make-dictionary-review.mjs` without asking: a regenerated file
  once cost the user a day of answers.
- Read answers from the open sheet through its `/gviz/tq?tqx=out:csv&sheet=Review` address, fetched inside the page.
  Opening that address directly downloads a file into the synced folder.
- Each answer gets one record in `dizzjunarju-review.json`: `add`, `form`, `meaning`, `skip` with a reason, or `held` with
  a question. Decide each by hand. Words still pending there are left to the review, not added another way.
- Rows from Ġabra's public suggestion form (`UserFeedback`) are often junk. Academic lists are more reliable.

## Settled on 2026-12-25

- maħruq "burnt" stays an entry. blokka keeps its drug meaning, which is never featured (`sensitive-words.json`).
- The 195 "your call" rows of the levels check stay as they are for now. The user isn't convinced the levels are accurate and wants
  to review them one day.

## Waiting for the user

- The rest of the verbs with two spellings in use: `twoSpellingsInUse` in `verbsHeld`. They have no table until the user picks one.
  Chosen on 2026-12-25: għedt, urejt, isostni, jbigħ, stabbilixxejt.
- The rare verified words from the missing-words search, and about 4,400 verified Ġabra entries not in the sheet
  (the user said "not now").
- New labels marked `// REVIEW`: the list is in [maltese.md](maltese.md).
