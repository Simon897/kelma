# Word discovery: finding words the Dizzjunarju is missing

**The Word discovery chat's one job** (the user, 2026-12-13): it is in charge of research and of growing
the dictionary, gradually and automatically, through the weekly discovery system below. It adds approved
words to the source files and rebuilds; the main chat commits and pushes. The Dizzjunarju chat keeps the
book itself (page, search, entry format, build script).

The method: read Maltese text, count its words, take away every word the dictionary or Ġabra already
has, and judge what's left. Nothing found here goes into the dictionary directly: candidates are reviewed
by the user first, and the content rules in [dizzjunarju.md](dizzjunarju.md) apply to every word.

## The weekly discovery system (agreed 2026-12-13)

1. **Signals from players**, all in the suggestion box's Google Sheet ("Kelma Form" in the user's Drive,
   written by `scripts/suggestion-box.gs`): the Suggestions tab (words readers ask for), the Rejected
   guesses tab (words Kelma and Sellum refused, with counts), and a new tab of dictionary searches that
   found nothing (anonymous: the search word only, like the suggestion box).
2. **Research around the themes** those signals show (food, titles and slang in the first suggestions:
   mazzita, krustini, barun, bażwi): Ġabra's verified entries not yet in the dictionary (found by meaning
   with the dictionary's embeddings), Maltese Wikipedia for real use, and Ġabra's unchecked suggestions
   as leads only, never as a meaning's source.
3. **A weekly batch of about 15 words** for the user, in a Google Sheet he answers on his phone (Add /
   Skip / Is a form of …), each with its signal, Ġabra status, usage, an example sentence and a draft
   meaning in our own words.
4. **Applying his answers** at the next run: add the approved words (`dizzjunarju-added.json`, forms in
   `dizzjunarju-forms.json`), rebuild, run the tests, mark the suggestion rows Added or Skipped, and
   record every decision in a ledger so a skipped word never comes back.
   New words go at the **end** of `dizzjunarju-added.json`: the home page shows the last five there as
   "New in the dictionary" (`lib/recent-words.ts`, the user asked for it 2026-12-21), so never re-sort the file.
   A respelling of a word already in the dictionary gets a note starting "Respelt", and the home page skips it.
5. **Runs weekly** (Sunday evening) as a scheduled task while the user's computer and Chrome are on (the
   sheets need his Google sign-in). Never writes `dizzjunarju-review.xlsx`; never commits or pushes.

First suggestions handled by the main chat (2026-12-13): barun, mazzita, krustini, bażwi added (editor
meanings); għożża was already in; DAĦNU, PAĠIR, PANIN (no meanings, look like Kelma guesses) left out.

### Daily since 2026-12-21

The user (2026-12-21): run it **daily**, with **at least 15 words** each time, shown **in a visual in the Word
discovery chat** (not the batch sheet), and **alert him when new words get hard to find**. This replaces the
weekly timing and the sheet; the rest of the steps below still hold.

- **Schedule:** the scheduled task `kelmtejn-weekly-words` (now daily, evenings) only messages the Word discovery
  chat, which does the run, so the words appear there.
- **Answers:** a form where every word goes in unless he taps Skip, with a box for fixes. Save them as
  `runs/<date>/answers.csv`, then apply, rebuild, test and hand over as in "The weekly run". Don't stack batches: if the
  last one is unanswered, show it again instead of making a new one.
- **Sources, in order:** players' signals; `leads.tsv` in the work folder and `leads-later.tsv` of
  extended run 2; then news, web and subtitle texts, less formal than Wikipedia:
  `web-counts.mjs <run>/web-counts.tsv` merges the counts in `kelma-discovery/freq`, and
  `find-candidates.mjs` reads that file in place of Wikipedia's (its "articles" column is then uses per 10
  million words). First run 2026-12-21: 564 candidates known to Ġabra, 16,911 unknown (mostly forms, English and junk).
- **When to alert him:** fewer than 15 words pass the checks in a run, the only ones left are narrow technical
  terms or doubtful spellings, or he skips a third or more of a batch. Never fill up to 15 with weak words.

### Where things are

- **The work folder**, outside the project: `%LOCALAPPDATA%\kelma-discovery` (`KELMA_DISCOVERY` overrides it).
  It holds the unpacked Ġabra dump (`gabra/tmp/gabra`), Wikipedia's word counts (`wiki/wiki-counts.tsv`,
  from the 2026-11-01 dump), a cache of meaning vectors (`cache/`) and one folder per run (`runs/<date>`:
  the sheets' CSVs, `signals.json`, `research.md`, `batch.json`, `batch.tsv`, `answers.csv`). If it's
  gone: unpack `~/Downloads/gabra_data_2026-06-01.tar.gz` into `gabra/`, and rebuild the word counts as
  in "How to rerun it" below (the Wikipedia download needs the user's OK).
- **"Kelma Form"** (id `1CXdTqr5i8ZDh5tcznKTOtKOKQHtSfm5RA73ZXy18U4o`): the suggestion box's sheet. The
  Rejected guesses and Missed searches tabs appear the first time the script writes to them.
- **"Kelmtejn – words to review"** (`data/discovery/batch-sheet.json`): the batch sheet in his Drive, made
  2026-12-13. One row per candidate, each week below the last: Week, Word, **Answer** (Add / Skip /
  Form of *word*), Draft meaning, **Your meaning** (optional), Part of speech, Why it's here, Ġabra,
  Wikipedia articles, Example, Notes.
- **The ledger** `data/discovery/ledger.json`: every decision on a word (added, skipped, form, exists),
  so nothing comes back. **Saved batches** `data/discovery/batches/<date>.json`.
- **Missed searches** are sent by `lib/missed-searches.ts` from the dictionary search (2.5 s after
  typing stops; only when the word isn't a headword, a form or a whole-word English meaning; one word
  of 3–30 letters, not junk; once per device per word; at most 10 a visit; only in the whole dictionary,
  not a special book or theme). The Apps Script stores them on the Missed searches tab
  (`kind=search`, at most 200 per 10 minutes for everyone together).

### The weekly run, step by step

Read each sheet with Claude in Chrome (he is signed in): open the sheet, then `fetch` its gviz CSV URL
from the page with `javascript_tool` (opening the URL directly downloads a file into the synced folder).
**gviz returns the first tab when a tab name doesn't exist**: `weekly-signals.mjs` checks each header.
`R` below is `%LOCALAPPDATA%\kelma-discovery\runs\<today>`.

1. **Apply last week's answers.** Save the batch sheet's CSV (`csv` in batch-sheet.json) as `R/answers.csv`,
   run `node scripts/discovery/weekly-apply.mjs R --dry`, then without `--dry`. A meaning he wrote is
   held: rewrite it in our own words in `data/discovery/batches/<week>.json` (`meaning`, `"rewritten": true`)
   and run again. If anything was added: `node scripts/build-dizzjunarju.mjs <work>/gabra/tmp/gabra`,
   `node scripts/build-dizzjunarju-embeddings.mjs`, `node scripts/build-dizzjunarju-english.mjs` (the
   English related-words table: every run that changes words.json must rerun it, or the tests fail),
   `node scripts/build-fil.mjs`, `npm test`.
2. **Signals.** Save Kelma Form's tabs as `R/suggestions.csv`, `R/rejected.csv`, `R/missed.csv`
   (`…/gviz/tq?tqx=out:csv&sheet=Suggestions`, `Rejected%20guesses`, `Missed%20searches`; skip a tab that
   doesn't exist). Run `node scripts/discovery/weekly-signals.mjs R`.
3. **Research.** `node scripts/discovery/weekly-research.mjs R --seed "<theme>" …`, with a few themes named
   from the signals (and recent additions, which it adds by itself). Read `R/research.md`, starting with
   **"His answers so far"**: what he kept and skipped, by Ġabra status, Wikipedia use, theme and kind,
   and the meanings he wrote himself. Leads are ranked by closeness to the theme, moved up when like a
   word he added (≈+) and down when like one he skipped (≈−).
4. **Choose about 15** and write `R/batch.json` (format at the top of `weekly-batch.mjs`). Weigh his past
   answers (below, "What his answers show") as well as these: prefer words people use (Wikipedia
   articles, a player's signal); pending Ġabra entries are leads only, their meaning drafted in our own
   words. Don't put two near-twins of one word in a batch (sniġ and tisniġ), nor a word close to one he
   added unless it's a different word in its own right. Skip proper nouns, English, forms of dictionary
   words, junk. Run `node scripts/discovery/weekly-batch.mjs R`.
5. **Paste** `R/batch.tsv` below the last row of the batch sheet: click the first empty cell in column A
   and dispatch a `paste` ClipboardEvent with the text on `.cell-input` (as done 2026-12-13).
6. **Mark Kelma Form** rows the run dealt with (Status: Added, Skipped, Already in, Form, In batch) —
   only once the user has said yes to writing to that sheet (asked 2026-12-13).
7. **Tell him** in one line, with the batch sheet's link, and tell the main chat what changed in the
   project (it commits). Never commit or push; never write `dizzjunarju-review.xlsx`.
8. **Hand the new words to the Games chat** (the user, 2026-12-13: "whenever words are added I want word
   discovery … to communicate with games"). After any run that adds, removes or respells a word, and only
   once the dictionary is rebuilt and the tests pass, message the Games chat
   (`local_70518aae-221f-472f-ba1b-1194d08b0415`) with the batch file's path and the words added, removed or
   respelt. Then stop editing project files until the Games chat says it's done: the two chats take turns.
   The rules for that step are in [games.md](games.md), "New dictionary words".

### What his answers show (keep this up to date)

The user (2026-12-13): "keep track of answers I give and use that as further basis while researching".
Every answer is in the ledger with what was put to him (`answer`, `theirs` for a meaning he wrote,
`pos`, `gabra`, `articles`, `why`, `draft`, and `meaning` for an added word), and `weekly-research.mjs`
reads them (above). After each batch, add here what the answers say; one batch is thin evidence, so say
how sure it is.

- Batch 2026-12-13 (12 of 15 kept; he said he was satisfied with its quality):
  - Kept every word in real use (7 of 7 with Wikipedia articles) and every pending word with a drafted
    meaning (6 of 6). Kept 5 of 8 words with no Wikipedia use.
  - Skipped kgħajka (a diminutive of a word already in), textuxa (a one-dish recipe term with no use)
    and stjuward (steward). Likely, not certain: diminutives of words already in, and narrow or rare
    terms, are weak candidates.
  - Gave ħaxwa its everyday slang sense, which Ġabra lacks: he values colloquial meanings. When a word
    has a common informal sense, ask about it in the notes.
  - Asked to review this batch in Claude, with a form, rather than in the sheet.
- 2026-12-13, **extended run before launch** (the user: "ignoring the 15 word rule … keep it manageable
  … the leads we find now will serve as a good foundation"): batch `2026-12-13-extended`, 183 words.
  Sources: `find-candidates.mjs` rerun against today's dictionary (pending Ġabra entries in real use,
  and the most-used words Ġabra lacks, mostly Italian-based), plus 12 verified Ġabra entries from 14
  themed searches. It covers most of the real headwords in the 2026-11-29 candidate list, which he never
  answered. It leaves out words still in the review sheet (istabbiliment, riċerkatur, patrimonju …),
  English loans, inflected forms, and verified entries with no use (most of them are learned or archaic).
  Shown in Claude as 4 themed forms where everything goes in unless he taps Skip. Answers go to
  `answers.csv` with Week `2026-12-13-extended` (the apply step now accepts a named batch).
  - **Answered the same day: 177 added, 7 skipped** (sebbiela, masjad, lapis, taħjit, siqi, and two he
    re-spelt). His fixes: rinoċeront (not rinoċeronte; f. rinoċeronta, pl. rinoċeronti, added as forms);
    ispnott also spelt spnott (a search form); kajman also "calm and composed"; peninsula is peniżola in
    Maltese (already in the dictionary); żogħor is an old or dialect variant of żgħar (kept as its own
    entry: in the dictionary żgħar is a verb and the plural of żgħir); no mention of the Dada art
    movement under dada.
  - What it shows (with the first batch): he keeps words in real use almost every time, Italian-based
    loans included, and nature words (plants, birds) with no Wikipedia use. He skips rare verified
    Ġabra entries with no use (3 of the 12 here), and corrects spellings that follow Italian too closely
    (rinoċeronte, peninsula): check the Maltese spelling of a loan before offering it.
- 2026-12-13, **second extended run** (the user: "prepare the next extended run"): batch
  `2026-12-13-extended2`, 177 words in 5 themed parts. Two sources: (1) a pass through everyday topics,
  about 900 words Claude listed topic by topic (home, food, shops, family, the body, weather, church and
  festa, sport, school, feelings) and checked against the dictionary: most were already in, so the core
  is well covered, and the gaps found were words like lavell, pultruna, luzzu, timpana, kwareżimal,
  rabja, taparsi, bħallikieku, qabelxejn; (2) `find-candidates.mjs` rerun against the dictionary: the
  most-used words of written Maltese still missing, mostly Italian-based (abbundanti, rikonoxximent,
  ċittadinanza, rarament, probabilment). Left out: English loans (gowler, skorer, futboler, ċampjin,
  vidjo, kejbil), spellings whose standard form is in (kameriera, ħabbaż, medalja), and words whose use
  was uncertain (żiblika, biberon, pompier). 69 more specialised words (sovranità, ġurisdizzjoni,
  defiċit …) wait in `leads-later.tsv` in the run folder for later runs.
  - **Answered the same day: 175 added, 2 skipped**, no fixes: xilokk and ġografija, both because the
    standard spelling was already in (xlokk, ġeografija). The everyday-topics check had looked up only
    the spelling Claude wrote. **Before offering a word, look for its other spellings in the
    dictionary** (a vowel more or less: xlokk/xilokk, ġeografija/ġografija).
  - He accepted every learned Italian-based word offered (adverbs in -ment, -zzjoni nouns, -ali/-anti
    adjectives): for him these are part of the language, so the formal leads are worth offering.

- 2026-12-21, **first daily batch** (`2026-12-21`, 20 words, from news and web text): **all 20 added**, no fixes, and he asked to
  carry on researching the same day (batch `2026-12-21b`, 29 words). Levels weigh web use as well as Wikipedia, which rates
  everyday words too rare (karburant, proteina, paniku, onestà at 2; kamin, skoss, grillu, investa at 3). kurjożità is a search spelling of kurżità.
  Rebuilding takes about 15 minutes, nearly all of it `build-dizzjunarju-english.mjs`: run that in the background.

- 2026-12-21, **second daily batch** (`2026-12-21b`, 29 words): **all 29 added**, no fixes. riklam is a search spelling of reklam.
  He asked to carry on again (batch `2026-12-21c`, 28 words).

- 2026-12-21, **third daily batch** (`2026-12-21c`, 28 words): **all 28 added**, no fixes.

### Research by themed agents (2026-12-21)

The user, after three batches approved whole: "research differently … deploy agent swarms … relay the instructions in detail
… a large but reasonable review list", then "make the agent swarm research different word themes". Eight research agents,
one theme each, then three `malti` agents that try to prove every row wrong. Briefs, lists and verdicts are in
`runs/2026-12-21-swarm` (`BRIEF.md`, `CHECK-BRIEF.md`: reuse them).

- **`scripts/discovery/check-words.mjs`** is the shared check: is a word new, how much is it used, what does Ġabra say, which
  dictionary words are spelt nearly the same; and `--en "bran, ladle"` finds English meanings with no Maltese word in the
  dictionary. Run `--build` (1.5 minutes) now and then: it only refreshes the usage and Ġabra index; the dictionary itself is read live.
- **What the agents found about supply:** old Semitic words are nearly exhausted in every theme (Ġabra's verified ones still
  missing are hardly used). Plenty is left among Italian-based adjectives, verbs, nouns of action, science, church, sport and medicine.
- Give each agent its own temporary subfolder: they share one scratchpad, and two overwrote each other's lists.

- **Result: 150 of 152 added** (`2026-12-21-swarm`, 140 words, all kept with no fixes; `2026-12-21-swarm-decided`, the doubtful
  ones he settled). The agents proposed 229 words: 196 passed the second check, 30 needed a decision and 3 were dropped.
- **His spelling decisions:** sigur (not sikur), ażil (not asil), dimenzja, konverżazzjoni, orfanatrofju, sintendi. The other
  spellings are search forms. **Kull meta and kull fejn are two words**, so they are phrases and stay out.
- **Other decisions:** għata "cover" is feminine; bavalor is a baby's bib; noli is hide-and-seek (gender still unknown, so it
  shows plain "n."); ġieli means "sometimes" only, not "ever".
- Participles of a verb already in (minsi, mifrud) are search forms by the rule in dizzjunarju.md, so don't offer them as words.
- **Still open:** Maltese words for corkscrew, toothpick, teapot, sugar bowl and tin opener (asked, not answered); 56 checked
  words held in `leads.tsv`; the other doubtful words (siċċa, trill, terran, iżmalt, formola, villeġġjatura and so on) in
  `joined.json` with their questions.

## How to rerun it

Large files stay outside the project (it syncs to Google Drive): use a temp or scratch folder.

```bash
# 1. the text: Maltese Wikipedia articles (about 27 MB; dumps.wikimedia.org/mtwiki/latest/)
curl -LO https://dumps.wikimedia.org/mtwiki/latest/mtwiki-latest-pages-articles.xml.bz2
bunzip2 -k mtwiki-latest-pages-articles.xml.bz2
# 2. an English word list (dwyl/english-words, public domain)
curl -LO https://raw.githubusercontent.com/dwyl/english-words/master/words_alpha.txt
# 3. the Ġabra dump, unpacked to temp (gives tmp/gabra with lexemes.bson and wordforms.bson)
tar xzf ~/Downloads/gabra_data_2026-06-01.tar.gz -C <temp>

node scripts/discovery/count-wikipedia.mjs <temp>/mtwiki-latest-pages-articles.xml <temp>/out   # ~15 s
node --max-old-space-size=6000 scripts/discovery/find-candidates.mjs \
  <temp>/out/wiki-counts.tsv <temp>/tmp/gabra <temp>/words_alpha.txt <temp>/out           # ~1.5 min
node scripts/discovery/make-review-list.mjs <temp>/out data/discovery/candidates-<date>.csv 300
```

Out come `gabra-known.tsv` and `gabra-unknown.tsv` (ranked candidates, with Ġabra's entries, the
lower-case share, the English-neighbour share, one example sentence and a guessed base form),
`likely-forms.tsv` (words that look like forms of a known word), `filtered.tsv` (every word dropped, and
why) and `summary.json`. `make-review-list.mjs` turns the top N of each list into a CSV for the user to
import into Google Sheets and answer. The pilot's judgements are in `scripts/discovery/pilot-judgements.tsv`.

### What the scripts do

- `maltese-text.mjs` strips wiki markup (templates, tables, refs, files, categories) and splits words the
  Maltese way: the article comes off (il-, ix-, tal-, fil-, fl-, mill-, għall-, bħall-, ġol- …, also
  before a number, as in fl-1990), elided b' f' m' x' s' t' come off, a final apostrophe stays (ta', ma',
  erba'), and compounds split on hyphens. Words are lower-cased; words with digits are skipped.
- `count-wikipedia.mjs` reads articles only (no redirects). For each word: frequency, number of articles,
  how often it's written in lower case away from the start of a sentence, how often it sits next to an
  English function word (the, of, and …), and a first example sentence.
- `find-candidates.mjs`, in this order:
  1. drops dictionary headwords and every form in `forms.json`, under either i-spelling
     (`otherISpelling`) and with a trailing hyphen (il-);
  2. looks every word up in Ġabra's lemmas and 4.5 million word forms (both i-spellings). A word whose
     Ġabra entry is a dictionary headword is a form of a known word, and goes;
  3. drops non-Maltese letters (c, y, anything outside a–z ċ ġ ħ ż and accented vowels), single letters,
     and words in fewer than 3 articles;
  4. drops likely proper nouns: written in lower case less than 60% of the time (30% for words Ġabra
     knows, since nazzjonali, istitut, assoċjazzjoni are capitalised in names);
  5. drops English, only for words Ġabra doesn't know, and only when the word is on the English list
     *and* is an English function word or sits next to one at least 15% of the time. (The plain list
     wrongly threw out li, blat, sew, irid, spiss and martu, which are also obscure English words.)
  6. drops plain-letter words of 4+ letters that are a known word without its ċ ġ ħ ż (ghal, hafna,
     bhala). Shorter ones stay: hu and hi are real words;
  7. drops particles of foreign names (de, di, del, von, et, al, la …) that Ġabra doesn't know;
  8. splits what's left into **known to Ġabra** (pending, or verified but not in the word sheet) and
     **unknown to Ġabra**, each ranked by number of articles, then frequency;
  9. guesses whether each word is a form of a known word (added 2026-11-29): takes off a verb prefix
     (j-, t-, n-, ji-, ti-, ni-) and an ending (pronouns -hom -ha -u …, plurals -i -iet -ijiet, verb
     endings -u -aw -ew -et, negative -x), puts back -a, -u, -i or nothing, and looks for a dictionary
     headword, then a Ġabra lemma or another candidate. Words unknown to Ġabra that match move to
     `likely-forms.tsv`; words Ġabra knows stay, with the guess in a column. On the pilot's top 100 it
     caught 28 of the 48 forms and wrongly tagged 1 of the 44 real words (ajru). It misses irregular
     forms (oħra, dik, sitt): those are added to the dictionary by hand when found.

## Pilot results (2026-11-28, Wikipedia dump of 2026-11-01)

8,089 articles, 247,952 distinct words. 17,336 are in the dictionary, and 3,429 more are Ġabra forms of
dictionary words. Dropped: 118,843 in fewer than 3 articles, 68,448 with non-Maltese letters, 18,977
mostly capitalised, 400 English, 221 missing ċ/ġ/ħ/ż, 50 single letters. Left: **1,211 candidates known
to Ġabra** (186 with a verified Ġabra lemma; 260 already in the word sheet) and **19,037 unknown to
Ġabra** (7,230 of them in 10+ articles).

### Hit rate in the top 100

| | real new headword | form of a word | spelling variant | other language | proper noun | typo/junk |
|---|---|---|---|---|---|---|
| Known to Ġabra | **67** | 31 | 2 | 0 | 0 | 0 |
| Unknown to Ġabra | **43** | 50 | 1 | 5 | 0 | 1 |

"Form of a word" includes forms of words that are missing themselves (attivitajiet of attività,
abitanti of abitant, jospita of ospita): those point to more new headwords.

### The main finding

The dictionary is missing many of the **commonest words in Maltese**, not just rare ones: li, ma, biex,
spiss, sew, blat, ġurnata, diġà, kważi, iżjed, inqas, imma, anke, bla, ewwel, tielet, billi (and, just
below the top 100, għand and ġo). Most aren't in the word sheet at all (it left out words with no
frequency data), and some (li, ewwel, blat, sew, oħra, dik, kollha) aren't in Ġabra either, not even as
forms. Some basic words in the dictionary also lack common forms (oħra, dik, kollha, erba', sitt, ikun, ġej).

Ġabra's pending glosses for these are often wrong or junk, as expected from its suggestion form: din
"faith" for the demonstrative, imorru "Good", għalih "aloof", jmiss "idk", għaddiet "??", peress
"xrt67", mingħand "?", eżistenti "exsistance", and kapulavur filed as an adjective.

### Real new headwords, known to Ġabra (67)

Frequency, articles, a note, and the first example sentence with its article. The examples come from
Wikipedia (CC BY-SA 4.0): if any is kept in the dictionary, credit "Wikipedija" and the article, and
share-alike applies to it.

| word | freq | articles | note | example *(article)* |
|---|---|---|---|---|
| biex | 21888 | 4226 | conj. "in order to"; verified in Ġabra, not in the word sheet. | Fl-1091, il-Konti Ruġġieru żbarka Malta b'qawwa militari biex juri l-kobor u s-sovranità tiegħu bħala l-mexxej ta' Malta. *(Malta)* |
| ma | 20282 | 3913 | negative particle "not"; verified in Ġabra. | Dan l-ilsien għandu sisien u għerq semitiku, ta' djalett Għarbi li ġej mit-Tramuntana tal-Afrika, għalhekk qatt ma kellu rabta mill-qrib mal-Għarbi Klassiku. *(Lingwa Maltija)* |
| nazzjonali | 9302 | 2378 | adj. "national"; verified (often capitalised in names). | Il-Malti huwa l-ilsien nazzjonali tar-Repubblika ta' Malta. *(Lingwa Maltija)* |
| magħruf | 4298 | 2353 | adj. "known, famous"; Ġabra pending (Falzon2013). *In the review sheet (pending).* | L-eqdem dokument magħruf bil-Malti, Il-Kantilena (Xidew il-Qada) ta’ Pietru Caxaro, imur mis-seklu 15. *(Lingwa Maltija)* |
| mhux | 6185 | 2342 | negative particle "not". *In the review sheet (pending).* | Madanakollu, meta partit jikseb il-maġġoranza tal-voti imma mhux tas-siġġijiet, il-partit jingħata aktar siġġijiet biex jiġi assigurat maġġoranza parlamentari. *(Malta)* |
| inqas | 3681 | 1840 | adv. "less". | Tajjeb li naraw li għalkemm il-klassi mgħallma tal-pajjiż kienet żgħira fl-għadd u għaldaqstant inqas meta mqabbla man-nies kollha, din ma kinitx … *(Lingwa Maltija)* |
| kważi | 2651 | 1384 | adv. "almost"; verified. | Hija u l-Polonja huma l-uniċi membri tal-Unjoni Ewropea bi projbizzjonijiet kważi totali fuq il-proċedura. *(Malta)* |
| peress | 2662 | 1360 | conj. "since" (peress li). *In the review sheet (pending).* | Il-provista tal-ilma toffri sfida għal Malta, peress li fiż-żmien sħun tas-sajf il-preċipitazzjoni tkun waħda minima filwaqt li dan ikun ukoll iż-żmien fejn … *(Malta)* |
| sabiex | 2679 | 1317 | conj. "in order to". *In the review sheet (pending).* | Imbagħad stati oħra mill-Italja ċentrali u tan-Nofsinhar issieħbu mal-Piemonte sabiex ikun jista' jinħoloq stat akbar. *(Italja)* |
| iżjed | 4121 | 1313 | adv. "more"; verified. | Jekk ngħoddu wkoll il-proċess ta’ kodifikazzjoni tal-kanoni bibliku, it-testi bibliċi ħadu iżjed minn elf sena biex jinkitbu. *(Bibbja)* |
| spiss | 2046 | 1140 | adv. "often". | Ġieli tbiegħed minn Malta biex jeħles mill-azzjonijiet ħżiena li spiss kienu jsirulu minn xi wħud. *(Pietru Pawl Saydon)* |
| ġurnata | 1730 | 1052 | n. "day"; verified, not in the word sheet. | Illum il-ġurnata, il-Belt Valletta tilqa' fi ħdanha għadd ta' dipartimenti u ministeri governattivi, mijiet ta' ħwienet u uffiċiji ta' kumpaniji … *(Valletta)* |
| importanza | 1572 | 1030 | n. "importance"; verified. | Dan tal-aħħar kien jaħkem fost il-professjonisti u kleriċi li kellhom rispett u importanza fost in-nies bla tagħlim. *(Lingwa Maltija)* |
| oriġinali | 1703 | 989 | adj. "original"; verified. | Fil-pjanijiet oriġinali, l-Ordni ried jibni menqa fiha jkunu jistgħu jirmiġġjaw xi bastimenti. *(Valletta)* |
| anke | 1374 | 909 | adv. "even"; already pending in the review sheet. *In the review sheet (pending).* | Il-fatti wara t-tradizzjoni, jekk hemm xi ħaġa, mhumiex magħrufa, u anke jekk Erculanju huwiex imsemmi hekk minħabba fiha. *(Vesuvju)* |
| imma | 2366 | 883 | conj. "but". | Għaxar snin wara, fl-1974, Malta saret Repubblika imma Malta żammet l-istatus tagħha bħala membru tal-Commonwealth. *(Malta)* |
| jiġifieri | 1397 | 837 | adv. "that is to say"; verified. | Iskrizzjoni minn Capua [6] għal IOVI VESVVIO tindika li kien meqjum bħala poter ta 'Ġove; jiġifieri, Vesuvju Ġupiter. *(Vesuvju)* |
| soċjali | 1866 | 809 | adj. "social"; verified. | Marks - awtur tar-rumanz soċjali Tejbilhom Ħajjithom *(Lingwa Maltija)* |
| bla | 1232 | 804 | prep. "without". | Dan tal-aħħar kien jaħkem fost il-professjonisti u kleriċi li kellhom rispett u importanza fost in-nies bla tagħlim. *(Lingwa Maltija)* |
| diġà | 1089 | 754 | adv. "already"; verified. | Ix-xogħol ma rnexxiex u minflok fl-ispazju li kien diġà tħaffer inħolqot roqgħa bini li bdiet tissejjaħ "Il-Mandraġġ" ambjent li fejn bdew jgħixu nies foqra. *(Valletta)* |
| ġeografija | 866 | 745 | n. "geography"; verified. | L-istudju xjentifiku dwar il-varjazzjoni skont post u spazju tal-fenomeni fiżiċi, bijoloġiċi u umani fuq id-Dinja jissejjaħ ġeografija, li ġejja … *(Ġeografija)* |
| xulxin | 1079 | 709 | pron. "each other"; verified. | Peress li l-kliem ta’ oriġini Għarbija huma l-biċċa l-kbira tagħhom kliem bażiku ta’ kuljum, huma l-aktar użati fost il-Maltin meta jitkellmu ma’ xulxin. *(Lingwa Maltija)* |
| assoċjazzjoni | 1077 | 682 | n. "association"; verified (often capitalised in names). | In-negozjanti kienu ngħaqdu bħala assoċjazzjoni u fl-1856 inbniet La Borsa (The Exchange) fi triq ir-Repubblika (dak iż-żmien imsejħa Strada Rjali). *(Malta)* |
| speċjali | 1075 | 666 | adj. "special"; verified. | L-element ta' konvenjenza politika beda jaqbad art ġmielu hekk kif l-ekonomija u l-kummerċ tjiebu, u dan ġara b'mod speċjali meta faqqgħet il-gwerra … *(Lingwa Maltija)* |
| żieda | 1247 | 630 | n. "increase"; verified. | Fl-1869, mal-ftuħ tal-Kanal tas-Swejz kien hemm żieda massiva fil-vapuri li kienu jidħlu Malta. *(Malta)* |
| annwali | 887 | 540 | adj. "yearly"; verified. | Fl-edizzjoni tal-2015 tar-Rapport annwali dwar il-Libertà tal-Ħsieb mill-Unjoni Internazzjonali Umanista u Etika, Malta kienet fil-kategorija ta’ … *(Malta)* |
| attività | 818 | 537 | n. "activity"; verified. | Aktar reċenti, fl-1928, żewġt irħula ntradmu kważi għalkollox minn xmara ta' lava, u fl-1947, frott l-attività vulkanika, iffurmaw żewġ krateri ġodda. *(Etna)* |
| kwalunkwe | 774 | 507 | det. "any". *In the review sheet (pending).* | Blogger, mill-banda l-oħra, għandu l-liberta' li jaffronta kwalunkwe tema bi kliem iċ-ċittadin fit-triq, ħafna drabi mingħajr ir-restrizzjoni … *(Blogg)* |
| imgħoddi | 690 | 480 | n./adj. "the past". | Il-Malti huwa lsien magħmul minn bċejjeċ lingwistiċi mħalltin li juru iż-żminijiet li għadda minnhom il-ġens fl-imgħoddi, imgħoddi mimli ħakmiet barranin … *(Lingwa Maltija)* |
| difiża | 945 | 473 | n. "defence"; verified. | Malta kellha l-klassi politika tagħha, il-qrati tagħha, reliġjon organizzata, u bażi infrastrutturali ta' marsiet u difiża tajbin ħafna għal dak iż-żmien. *(Lingwa Maltija)* |
| mużikali | 1038 | 460 | adj. "musical"; verified. | Fil-Polonja, hemm aktar minn 500 istituzzjoni ta' livell universitarju, b’fakultajiet tekniċi, mediċi, ekonomiċi, agrikoli, pedagoġiċi, teoloġiċi, mużikali, … *(Polonja)* |
| reliġjon | 988 | 456 | n. "religion"; verified. | Malta kellha l-klassi politika tagħha, il-qrati tagħha, reliġjon organizzata, u bażi infrastrutturali ta' marsiet u difiża tajbin ħafna għal dak iż-żmien. *(Lingwa Maltija)* |
| ġieħ | 619 | 442 | n. "honour, reputation"; verified. | Fit-12 ta' Settembru 2014 inkixef il-monument f’ġieħ il-President Guido De Marco quddiem il-bini tal-qorti. *(Guido de Marco)* |
| studju | 620 | 434 | n. "study"; Ġabra has no gloss. | Billi ġie l-ewwel wieħed fl-eżamijiet u għadda lill-istudenti tal-fakultajiet kollha, ingħata borża ta' studju mill-Gvern biex seta' jissokta l-istudji … *(Pietru Pawl Saydon)* |
| sempliċi | 645 | 425 | adj. "simple"; verified. | Dun Karm ikkuntentah u kitiblu tliet strofi sempliċi fuq mużika tal-Maestro Ġużè Abela Scolaro. *(Dun Karm Psaila)* |
| regolari | 535 | 411 | adj. "regular"; verified. | Fil-Kunsill tal-UE, il-ministri tal-pajjiżi membri jiltaqgħu b'mod regolari biex jadottaw il-liġijiet tal-UE u jikkoordinaw il-politika ta' bejniethom. *(Malta)* |
| kwalità | 543 | 401 | n. "quality"; verified. | Il-Griegi kienu jsejħu lill-gżira Μελίτη (Melite) li tfisser "għasel" jew "għasel ħelu" possibbilment minħabba l-produzzjoni ta' kwalità tal-għasel bnin Malti. *(Malta)* |
| verżjoni | 665 | 392 | n. "version"; verified. | Hija verżjoni riformata tal-Esperanto (lingwa maħluqa minn L. *(Ido)* |
| eżistenti | 548 | 392 | adj. "existing"; Ġabra gloss "exsistance" is wrong. | Zamenhof) li fl-1907 ġiet magħżula uffiċjalment mid-Delegazzjoni għall-Adozzjoni ta' Lingwa Awżiljarja Internazzjonali bħala l-aqwa proġett lingwistiku … *(Ido)* |
| żvilupp | 563 | 389 | n. "development"; verified. | Inkubatur Għal proġetti li għadhom fi stat ta' żvilupp *(Il-Paġna prinċipali)* |
| studja | 494 | 389 | v. "to study". | Dun Karm studja l-Filosofija fl-1888 u t-Teoloġija fl-1890 fl-Università ta' Malta. *(Dun Karm Psaila)* |
| etimoloġija | 446 | 378 | n. "etymology". | Din il-metatesi ġiet attestata bil-Kajkavian, iżda t-tifsira ta '"bank tax-xmara" hija mitlufa fil-Kroat modern u l-etimoloġija popolari tassoċjaha minflok … *(Żagreb)* |
| peniżola | 1266 | 376 | n. "peninsula". | Wara l-Assedju l-Kbir tal-1565, l-Ordni ddeċida li jibni belt ġdida fuq il-peniżola ta' Xiberras, bl-intenzjoni li il-belt isservi wkoll bħala fortizza li … *(Valletta)* |
| serje | 755 | 375 | n. "series"; verified. | Apparti dawn u ħafna binjiet oħra miftuħa għall-pubbliku wieħed jista' jammira il-fortifikazzjonijiet, mibnija bħala serje ta' bastjuni u ravellini, b'għoli … *(Valletta)* |
| mingħand | 493 | 374 | prep. "from (someone)"; one Ġabra gloss is "?". *In the review sheet (pending).* | Is-suldati Taljani ħadu l-Lazio fl-1870 mingħand il-Papa. *(Italja)* |
| istabbiliment | 569 | 364 | n. "establishment"; Ġabra has no gloss. *In the review sheet (pending).* | L-Albanija ddikjarat l-indipendenza tagħha mill-Imperu Ottoman fit-28 ta' Novembru, 1912, flimkien ma' l-istabbiliment tas-Senat u l-Gvern mill-Assemblea … *(Albanija)* |
| wiesa' | 485 | 351 | adj. "wide". *In the review sheet (pending).* | forma tal-għerf: din il-kategorija wiesa’ tinkludi it-testi kollha li ma joqogħdux fl-oħrajn. *(Bibbja)* |
| kapaċi | 479 | 349 | adj. "able"; verified. | Il-Kostituzzjoni ta' Malta tgħid li l-President għandu jaħtar bħala Prim Ministru dak il-membru tal-Kamra li hu l-aktar kapaċi li jmexxi l-maġġoranza … *(Malta)* |
| legali | 602 | 340 | adj. "legal"; verified. | Hu kien miżżewweġ lil Violet (imwielda Saliba), fejn kellhom tifel, Mario, u żewġt ibniet, Gianella u Fiorella, ilkoll membri tal-professjoni legali. *(Guido de Marco)* |
| agrikoltura | 625 | 339 | n. "agriculture". *In the review sheet (pending).* | L-era Neolitika fl-Albanija bdiet madwar is-sena 7000 QK u huwa evidenzjat fis-sejbiet li jindikaw id-domestikazzjoni tan-nagħaġ u l-mogħoż u l-agrikoltura … *(Albanija)* |
| kapulavur | 394 | 334 | n. "masterpiece" (Ġabra says ADJ). | Karatteristika oħra importanti ta’ Caravaggio hi l-kompożizzjoni tal-pittura bis-saħħa tad-dawl bħal ma naraw fil-kapulavur tiegħu, ‘il-Qtugħ ir-Ras ta’ San … *(Michelangelo Merisi da Caravaggio)* |
| però | 629 | 327 | conj. "but, however". | L-ilsien uffiċjali tal-Italja huwa t-Taljan però f'xi żoni żgħar wieħed jista' saħansitra jisma' l-Ġermaniż, is-Sloven jew il-Franċiż. *(Italja)* |
| negozju | 522 | 327 | n. "business"; verified. | L-ekonomija tal-Mediterran ġiet ideskritta bħala "Awtostrada" tan-negozju tad-dinja, u numru ta' vapuri kienu jidħlu Malta għal faħam u proviżjon ieħor … *(Malta)* |
| globali | 645 | 320 | adj. "global"; verified. | Malajr, Vonnie tispiċċa fil-mira ta’ skwadra mibgħuta biex joqtluha, hekk kif tiskopri konfoffa mill-aktar sofistikata biex il-qtil ta’ Bush isir avveniment … *(Alfred Sant)* |
| fawna | 553 | 312 | n. "fauna". | Il-flora u l-fawna fil-Polonja hija dik tal-Ewropa Kontinentali, biċ-ċikonja bajda u l-ajkla ta' denbu abjad magħżula bħala annimali nazzjonali, u l-peprin … *(Polonja)* |
| malli | 348 | 294 | conj. "as soon as". *In the review sheet (pending).* | Dan ir-rumanz inħataf malli deher, u llum ma tista ssib tixtrih imkien. *(Alfred Sant)* |
| leġġenda | 488 | 293 | n. "legend". | Hemm ukoll numru ta’ knejjes tal-grotta, fosthom il-grotta tal-Mellieħa, li hija Santwarju tat-Twelid tal-Madonna fejn, skont il-leġġenda, San Luqa pinġa … *(Malta)* |
| inizjali | 364 | 289 | adj. "initial". *In the review sheet (pending).* | It-terminu li jużaw dawn hu Tanak, li mhux kelma bl-ilsien Lhudi imma akronimu (T-N-K) magħmul mill-inizjali tal-partijiet li fihom inġabru is-36 ktieb: *(Bibbja)* |
| għajr | 358 | 288 | prep. "except". *In the review sheet (pending).* | Sema ieħor ma tafx għajr il-wiċċ t'ommha *(Dun Karm Psaila)* |
| sussegwenti | 350 | 286 | adj. "subsequent" (Ġabra says ADV). | L-espansjoni territorjali sussegwenti wasslet għall-ħolqien tar-Renju tal-Polonja fl-1025. *(Polonja)* |
| kemxejn | 343 | 267 | adv. "somewhat". | Il-Moldova għandha klima moderatament kontinentali; Il-viċinanza tagħha mal-Baħar l-Iswed tagħmel il-klima kemxejn kiesħa fil-ħarifa u fix-xitwa u … *(Moldova)* |
| kaċċa | 605 | 261 | n. "hunting"; verified. | Fi żmien meta l-Ordni ta' San Ġwann kien il-Birgu, din l-art kienet tintuża għall-kaċċa. *(L-Isla)* |
| apposta | 325 | 259 | adv. "on purpose". | Hemm moskea Musulmana waħda mibnija apposta, il-Moskea Mariam Al-Batool, għalkemm hemm ukoll ftit moskej improvizzati li jinsabu fi djar Musulmani mifruxa … *(Malta)* |
| reċentement | 288 | 253 | adv. "recently". | Matul it-Tieni Gwerra Dinjija, il-Ġermanja, l-Italja u l-Ungerija okkupaw u annessaw is-Slovenja, b'żona żgħira trasferita lill-Istat Indipendenti … *(Slovenja)* |
| faċilment | 298 | 250 | adv. "easily"; verified. | F'din il-parti tal-Italja wieħed jista' faċilment jilloka l-gżira maġġuri ta' Sqallija, il-gżira ta' Sardinja u l-izgħar stati indipendenti li huma fi ħdan … *(Italja)* |
| midja | 430 | 248 | n. "media"; Ġabra has no gloss. *In the review sheet (pending).* | Ir-rapporti kollha li dehru fil-midja barranija għamlu refe­renza għall-fatt li Mintoff kien politiku dominanti fix-xena politika Maltija, li ġġieled kontra … *(Dom Mintoff)* |
| kodiċi | 460 | 240 | n. "code". | Fil-21 ta’ Novembru 2022, il-gvern immexxi mill-Partit Laburista ppropona abbozz ta’ liġi li “jintroduċi klawżola ġdida fil-kodiċi kriminali tal-pajjiż li … *(Malta)* |

### Real new headwords, unknown to Ġabra (43)

These have no Ġabra meaning: each would need a meaning written and checked.

| word | freq | articles | note | example *(article)* |
|---|---|---|---|---|
| li | 155363 | 7064 | conj./pron. "that, who, which"; Ġabra lacks it. | Il-Wikipedija hi mmexxija mill-Fondazzjoni Wikimedia, fondazzjoni mingħajr fini ta' lukru, li tospita proġetti oħra b'kontenut ħieles u multilingwi. *(Il-Paġna prinċipali)* |
| ewwel | 18515 | 4366 | "first" (ordinal). | L-ewwel lessiku sistematiku huwa dak ta’ Giovanni Pietro Francesco Agius de Soldanis, li kiteb ukoll l-ewwel grammatika sistematika tal-lingwa u ppropona … *(Lingwa Maltija)* |
| abbażi | 1895 | 1516 | prep. "on the basis of" (abbażi ta'). | Il-Belt ġiet iddikjarata Sit ta’ Wirt Dinji minħabba l-valur universali straordinarju tagħha abbażi ta’ żewġ kriterji tal-għażla tal-UNESCO minn għaxra (fi … *(Valletta)* |
| sinifikanti | 2715 | 1457 | adj. "significant". | Sejba arkeoloġika sinifikanti mill-protostorja tal-Polonja hija insedjament imsaħħaħ f'Biskupin, attribwit għall-kultura Lusatian tal-Bronż tard (nofs … *(Polonja)* |
| billi | 2696 | 1377 | conj. "by (doing), since". | Dan jinkiseb billi ssir enfasi fuq iż-żamma tal-ilmijiet territorjali ta’ Malta u l-integrità tal-ispazju tal-ajru. *(Malta)* |
| tielet | 2461 | 1314 | "third" (ordinal). | F'din il-belt jiġu ċċelebrati żewġ festi prinċipali, dik ta' San Ġorġ, li l-festa liturġika tiegħu taħbat nhar it-23 ta' April, iżda tkun iċċelebrata … *(Rabat (Għawdex))* |
| la | 5821 | 1148 | conj. "neither, not even" (la … u lanqas); also "la" in Italian/French names. | Dizzjunarju manuskritt bikri, Dizionario Italiano e Maltese, ġie skopert fil-Biblioteca Vallicelliana f’Ruma fis-snin tmenin, flimkien ma’ grammatika, … *(Lingwa Maltija)* |
| arkitettura | 2467 | 1006 | n. "architecture". | Il-Belt Valletta għandha arkitettura mħallta għax fiha hemm binjiet bi stil Manneristiku, Barokk, Neoklassiku u anki dawk b'arkitettura moderna. *(Valletta)* |
| notevoli | 1499 | 963 | adj. "notable". | Wara t-Tieni Gwerra Dinjija, il-Mellieħa rat żviluppi notevoli, b'aktar bini, titjib ta' toroq u fl-infrastruttura (bħas-sistemi tad-dawl elettriku, drenaġġ … *(Mellieħa)* |
| eks | 1525 | 916 | "former" (eks-President); a prefix-like loan. | Bejn l-1961 u l-1963, mietu seba' attivisti Laburisti, fosthom il-kittieb prolifiku u l-eks-Ministru Ġużè Ellul Mercer, li kollha ġew midfuna fil-"miżbla". *(Dom Mintoff)* |
| sew | 1287 | 845 | adv. "well, properly; both … and". | Bil-mod il-mod, l-influwenza tar-renju l-ġdid fi Sqallija u ta' dawk li ġew wara bdiet kulma jmur tinħass, u sal-aħħar tas-seklu ħdax bdiet dieħla sew … *(Malta)* |
| eċċezzjonali | 918 | 803 | adj. "exceptional". | Għas-sentejn ta' wara, il-Commonwealth kienet waħda mill-potenzi l-kbar tal-Ewropa, rregolata b’mod eċċezzjonali. *(Polonja)* |
| erja | 1337 | 747 | n. "area". | Il-Polonja hija maqsuma f'sittax-il Voivodship u hija l-ħames l-aktar stat membru popolat tal-Unjoni Ewropea (UE), b'aktar minn 38 miljun ruħ, u s-seba' … *(Polonja)* |
| monumentali | 941 | 722 | adj. "monumental". | Hija tinsab fil-kumpless monumentali restawrat (Popov toranj, l-Osservatorju, il-Granarju Zakmardi) tal-Kunvent tal-Klarissi ta' qabel, mill-1650. *(Żagreb)* |
| pereżempju | 1319 | 698 | adv. "for example" (written as one word). | Malta tiddependi fuq ir-riżervi ta' taħt l-art tal-ilma ħelu (40 fil-mija), li jinġieb minn sistema ta' riżervi tal-ilma msejħin galleriji, bħal pereżempju, … *(Malta)* |
| era | 1312 | 680 | n. "era". | Skavi Neolitiċi indikaw żvilupp wiesa 'f'dik l-era; L-ewwel evidenza tal-produzzjoni tal-ġobon Ewropew (5500 QK) ġiet skoperta fil-Kuyavia Pollakka, u … *(Polonja)* |
| ippjanar | 817 | 666 | n. "planning". | Wara x-xoljiment tas-sistema komunista tiegħu, il-pajjiż għadda minn ippjanar ċentrali għal ekonomija tas-suq miftuħ. *(Albanija)* |
| minbarra | 892 | 636 | prep. "besides, apart from". | L-Italja hija peniżola, fis-sens li hija mdawra mill-baħar min-naħat kollha minbarra waħda (tat-Tramuntana tagħha). *(Italja)* |
| rigward | 998 | 633 | prep./n. "regarding". | dmax — Miktub minn Ray de Bono, dan il-blogg jittratta aħbarijiet u ġrajjiet kurrenti, u jħeġġeġ nies (kemm Maltin u barranin) b'opinjonijiet diversi sabiex … *(Blogg)* |
| skambju | 654 | 599 | n. "exchange". | Għalkemm il-pajjiż huwa teknikament mingħajr kosta, fl-1999 il-Moldova akkwistat mill-Ukrajna (bi skambju li ċediet medda ta' triq ikkontestata fil-Lvant … *(Moldova)* |
| rjali | 1508 | 598 | adj. "royal". | Ukoll, Otto ta lil Boleslaw regalia rjali u replika tal-Lanza Mqaddsa, li aktar tard intużaw fl-inkurunazzjoni tiegħu bħala l-ewwel Re tal-Polonja f'ċ. *(Polonja)* |
| pied | 2134 | 588 | n. "foot" (the measure; plural piedi). | L-ogħla punt tal-Polonja hija l-Muntanja Rysy f'elevazzjoni ta' 2,501 metru (8,205 pied), li tinsab fit-Tatras. *(Polonja)* |
| insedjament | 1192 | 585 | n. "settlement". | Sejba arkeoloġika sinifikanti mill-protostorja tal-Polonja hija insedjament imsaħħaħ f'Biskupin, attribwit għall-kultura Lusatian tal-Bronż tard (nofs … *(Polonja)* |
| blat | 1979 | 582 | n. "rock". | Gżejjer żgħar, blat fil-baħar u skolli. *(Malta)* |
| konservazzjoni | 1355 | 570 | n. "conservation". | Barra minn hekk, l-Albanija stabbilixxiet sħubija mal-Unjoni Internazzjonali għall-Konservazzjoni tan-Natura (IUCN), li tavvanza l-isforzi tagħha ta' … *(Albanija)* |
| total | 886 | 556 | n. "total" (minn total ta' 253). | Konsegwentement, id-delegazzjoni ffurmat kumitat ta’ ħidma li l-membri tiegħu ġew eletti b’242 vot minn total ta’ 253. *(Ido)* |
| bijografija | 582 | 520 | n. "biography". | minkejja li għall-ewwel il-Prim Ministru Robert Abela, il-kap tal-partit, laqa’ l-bijografija bil-ferħ, wara ċaħad li jkollu x’jaqsam magħha, għalkemm qatt … *(Dom Mintoff)* |
| stabbilixxa | 798 | 516 | v. "to establish". | Mas-seklu dsatax ħafna kliem Taljan kien stabbilixxa ruħu sew. *(Malta)* |
| reġjonali | 1023 | 499 | adj. "regional". | Malta għandha rappreżentant wieħed fil-Kumitat Ewropew tar-Reġjuni, l-assemblea tal-UE tar-rappreżentanti reġjonali u lokali. *(Malta)* |
| sede | 957 | 494 | n. "seat, headquarters". | Iż-żewġ baned għandhom is-sede tagħhom fiż-żewġ teatri ewlenin tal-Gżira: it-Teatru Astra tas-Soċjetà Filarmonika La Stella, u t-Teatru Aurora tas-Socjetà … *(Rabat (Għawdex))* |
| muniċipalità | 1043 | 480 | n. "municipality". | Mill-2022, il-voivodeships huma suddiviżi fi 380 kontea (powiats), li huma frammentati aktar f'2,477 muniċipalità (gminas). *(Polonja)* |
| ajru | 1057 | 474 | n./adj. "air" (Forzi tal-Ajru). | Malta sofriet aktar minn 3,000 attakk mill-ajru, għall-ewwel mill-Qawwa Ajrunawtika Taljana u mbagħad mill-Fliegerkorps Ġermaniż li kien stazzjonat fi Sqallija. *(Malta)* |
| abitant | 1215 | 459 | n. "inhabitant". | Il-Belt għandha popolazzjoni ta' 5,197 abitant (sal-2024). *(Valletta)* |
| inizjalment | 573 | 452 | adv. "initially". | Mibda fil-bidu tas-seklu 10, il-Polani kienu jaslu biex jiddominaw tribujiet Lechitic oħra fir-reġjun, inizjalment jiffurmaw federazzjoni tribali u aktar … *(Polonja)* |
| kostali | 928 | 451 | adj. "coastal". | It-theżżiża nħasset f'Tirana u ‘l bogħod sa Taranto, l-Italja, u Belgrad, is-Serbja, filwaqt li l-agħar żoni milquta kienu l-belt kostali ta' Durrës u … *(Albanija)* |
| kontinentali | 848 | 421 | adj. "continental". | Il-klima tal-Polonja hija tranżizzjonali moderata, u tvarja minn oċeaniċi fil-majjistral għal kontinentali fix-Xlokk. *(Polonja)* |
| restawr | 924 | 418 | n. "restoration". | Dan imbagħad wassal għal pressjoni akbar mill-Italja u laħaq il-qofol tagħha fir-restawr ta' Zog għall-awtorità. *(Albanija)* |
| okkupazzjoni | 776 | 418 | n. "occupation". | Il-moviment tar-reżistenza fi żmien il-gwerra, u l-Armia Krajowa (Armata tad-Dar), ġġieldu kontra l-okkupazzjoni Ġermaniża. *(Polonja)* |
| statali | 799 | 409 | adj. "state (owned)". | L-Innu jindaqq kuljum fuq il-mezzi tax-xandir, u anki waqt il-qadi uffiċjali tal-President ta' Malta, tal-Prim Ministru ta' Malta, u dawk tal-personaġġi … *(L-Innu Malti)* |
| ġestjoni | 742 | 407 | n. "management". | L-UNESCO kemm-il darba tintervjeni biex twissi lill-awtoritajiet li jieħdu ħsieb il-ġestjoni ta’ Sit ta’ Wirt Dinji, meta tħoss li xi proġett jista’ … *(Valletta)* |
| sussegwentement | 496 | 403 | adv. "subsequently". | L-Imperatur sussegwentement wiegħed li jirrispetta l-privileġġi u d-drittijiet politiċi kollha tar-Renju tal-Kroazja, u r-Reġina Maria Teresa tat … *(Kroazja)* |
| intern | 604 | 384 | adj./n. "internal; interior" (inkwiet intern). | Inkwiet intern fil-Partit Laburista u jaqa' l-Gvern. *(Alfred Sant)* |
| finalment | 480 | 380 | adv. "finally". | Il-belt issemmiet għall-ewwel darba fis-seklu 14 bl-ismijiet Warseuiensis (1321) u Varschewia (1342), imbagħad Warschouia (1482), aktar tard saret Warszowa … *(Varsavja)* |

### The rest of the top 100s

Known to Ġabra:

- **form** (31): din (feminine of dan ("this"); Ġabra's lemma din "faith" is a different word); magħrufa (feminine of magħruf); kellha (of kellu ("she had"); Ġabra wrongly files it under kelel); fih (of fi + -h ("in him")); fiha (of fi + -ha ("in her")); oħrajn (plural of ieħor); imsejjaħ (participle of sejjaħ ("called")); attivitajiet (plural of attività (itself missing, rank 31)); magħhom (of ma' + -hom ("with them")); għalih (of għal + -h ("for him"); Ġabra gloss "aloof" is wrong); istudji (plural of studju (i-spelling)); isiru (of sar ("they become"); Ġabra gloss "happened" is a guess); nnifsu (reflexive "himself", of nifs); miktub (participle of kiteb); msejjaħ (participle of sejjaħ); stmat (participle of stma ("estimated"; verb missing too)); studji (plural of studju); maqsum (participle of qasam); għaddiet (of għadda ("she passed"); Ġabra gloss "??"); faċilitajiet (plural of faċilità (missing too)); mibni (participle of bena); innifsu (reflexive "himself", of nifs); ilhom (of ilu + -hom); martu (of mara ("his wife"); pending in the review sheet); imorru (of mar ("they go"); Ġabra gloss "Good" is junk); magħquda (feminine of magħqud ("united"; missing too)); jismu (of isem ("his name")); jibdew (of beda); jmiss (of mess ("next, touching"); one Ġabra gloss is "idk"); mezzi (plural of mezz (verified in Ġabra, missing from the dictionary)); ngħataw (of ngħata)
- **variant** (2): iżvilupp (i-spelling of żvilupp (counted there)); istudju (i-spelling of studju)

Unknown to Ġabra:

- **form** (50): oħra (feminine of ieħor); kollha (of kollu); hu (short form of huwa ("he is")); erba' (of erbgħa (before a noun)); dik (feminine of dak); minnhom (of minn + -hom); fosthom (of fost + -hom); hi (short form of hija, of huwa); sitt (of sitta (before a noun)); jinkludu (of inkluda); rrikonoxxut (participle of irrikonoxxa (missing too), i dropped after a vowel); ikun (of kien (jkun after a consonant)); jinkludi (of inkluda); fihom (of fi + -hom); wħud (of wieħed (uħud "some", after a vowel)); imsejħa (participle of sejjaħ (feminine)); jiffurmaw (of ifforma / iffurma); ikunu (of kien); isir (of sar ("to become")); maħsub (participle of ħaseb); ddeżinjat (participle of iddeżinja (missing too)); ġej (participle of ġie); sentejn (dual of sena (a real dual)); ġejjin (participle of ġie (plural)); maqsuma (participle of qasam); mibnija (participle of bena); minnu (of minn + -u); abitanti (plural of abitant (missing, rank 59)); mhumiex (negative of huma); miegħu (of ma' + -u); missieru (of missier ("his father")); tantx (of tant with -x ("not much")); ilha (of ilu + -ha); msejħa (participle of sejjaħ (feminine)); jitqies (of tqies ("to be considered"; missing too)); ċittadini (plural of ċittadin (missing too)); iddeżinjati (participle of iddeżinja (plural)); viżitaturi (plural of viżitatur (missing too)); letterarji (plural of letterarju (missing too)); mifruxa (participle of firex); ngħatat (of ngħata); jibda (of beda); minnha (of minn + -ha); ġejja (participle of ġie (feminine)); immexxija (participle of mexxa (feminine)); nstabu (of nstab ("to be found"; missing too)); jospita (of ospita (missing too)); ijiem (plural of jum (jiem after a consonant)); mhuwiex (negative of huwa); tospita (of ospita)
- **foreign** (5): de ("de" in foreign names (de Soldanis, de Valette)); al (Arabic al- in names); di (Italian "di" in names and titles); del (Italian/Spanish "del" in names); et (Latin "et" (et al.))
- **junk** (1): km (abbreviation of kilometru)
- **variant** (1): istatus (i-spelling of status (status itself was dropped as English))

### Further down

Spot checks (not judged one by one) around ranks 500, 2,000 and 6,000 of the unknown list: still roughly
a third real headwords (konsulent, ipoteżi, preistorja, spedizzjoni, filosfu, reat, oligarkija), but more
technical, with more inflected forms (jiddependi, tokkupa, ikkollegata) and English creeping in (networks,
tornadoes, grilled). The known list still gives real words at rank 500 (birrerija, katekiżmu, terrur,
metafora, falkun).

## Known weaknesses, and what would raise the hit rate

- **Forms are still over a third of the unknown list** after the form step (participles like maħsub,
  immexxija, mhedda; i-spellings like ikun, ijiem; negatives like mhumiex). Participles (m-/im-) would be
  the next rule to add.
- **Ġabra lacks basic forms** (oħra, dik, kollha, ewwel), so "unknown to Ġabra" doesn't mean rare.
- The proper-noun and English tests go by counts, so a few words slip through either way (la, de, era).
- Wikipedia's Maltese is formal, full of Italian-based loanwords (-azzjoni, -ali, -ment), with many bot
  articles on places. Spoken and everyday words are thin.

## Decisions

- 2026-11-28: pilot run on Maltese Wikipedia (the user approved the download). Code in
  `scripts/discovery/`, judgements in `pilot-judgements.tsv`, large files outside the project. No
  dictionary change made.
- 2026-11-29: the user said to go ahead with the recommendation, adding words only where Claude is very
  confident (he hadn't reviewed them himself). Done, on top of the Dizzjunarju chat's review-sheet round
  of the same day:
  - **160 words from verified Ġabra entries** (`"from": "gabra"` in `dizzjunarju-added.json`), with
    Ġabra's meaning word for word; four have only a spelling fixed (favour, disillusioned, selfishness,
    programme). Left out: English (panel, upstream, downstream, positive, beige), entries with no meaning
    (modifikat, kompless, multilingwali), elisions of two words (band'oħra, xort'oħra, mezz'asta),
    EU-only meanings (esklużjoni "debarment", ċessjoni "assignment", kummerċjalizzazzjoni "marketing"),
    żina (two different words in one spelling), żejjed (Ġabra calls it a noun; iżżejjed went in) and
    żemżem.
  - **60 words with meanings written by the editor** (`"from": "editor"`): basic words Ġabra lacks or
    has only pending (li, ewwel, tieni, tielet, billi, sew, blat, għand, ġo, spiss, imma, bla, però …)
    and clear loanwords (arkitettura, sinifikanti, abitant, ċittadin …), with 8 plurals in
    `dizzjunarju-forms.json`. Noun gender only where certain; otherwise plain "n.". Left out as unclear:
    la, eks, ajru, intern. Rows still pending in the review sheet (istabbiliment, midja, wiesa') were
    left to the review.
  - **21 irregular forms** added as search forms (oħra, oħrajn, dik, din, hu, hi, sitt, erba', tlett,
    ikun, kollha, ġej …).
  - Tiers from the number of Wikipedia articles using the word: 300+ → 1, 80+ → 2, 20+ → 3, else 4.
  - Second round, unknown to Ġabra, top 100 after these additions and the form step: 49 real new
    headwords, 38 forms, 7 English or foreign, 4 junk, 2 spelling variants (judged without a file).
  - The next 600 candidates (300 of each list) are in `data/discovery/candidates-2026-11-29.csv` for
    the user to review. Nothing from it is added without his answers.
- 2026-12-13: the weekly system built (the user's decision, through the main chat: this chat's one job).
  Missed-search logging (`lib/missed-searches.ts`, tested in `tests/missed-searches.test.ts`), the four steps (`weekly-signals`, `weekly-research`,
  `weekly-batch`, `weekly-apply`, shared code in `weekly-lib.mjs`), the ledger (seeded with the first
  suggestions) and the batch sheet. First batch, 2026-12-13: 15 words around food and baking, titles,
  and colloquial speech (no player signals were new that week), 8 verified in Ġabra with Ġabra's
  meaning, 7 pending ones with drafted meanings. What the research showed: the verified Ġabra entries
  still missing are mostly rare (0 Wikipedia articles); the words people write are mostly pending ones.
  - Scheduled with the user's OK: the desktop app's task `kelmtejn-weekly-words`, Sundays at about
    19:00 local, in Auto mode (prompt in `~/.claude/scheduled-tasks/kelmtejn-weekly-words/SKILL.md`).
    Runs only while the app is open and the computer awake; a missed run happens at the next launch.
  - Still waiting for the user: his OK to write Status to "Kelma Form" (until then the run only reads it).
- 2026-12-13: **the first batch answered, in Claude instead of the sheet** (he asked to review here; a
  form in the chat, one Add / Skip / "Form of… / my meaning" choice per word). His answers were written
  to the run's `answers.csv` in the sheet's format and applied with `weekly-apply.mjs`, so the record is
  the same either way. 12 added (panina, ħaxwa, taħbiż, milgħaqa, qagħqa, dulċier, qamħirrum, stemma,
  persunaġġ, mastru, ċaċċarata, ħaxlief), 3 skipped (kgħajka, textuxa, stjuward). ħaxwa got his slang
  sense, rewritten by the editor: "stuffing, filling; (vulgar slang) a raw deal: being cheated, or
  landing in serious trouble". A batch word counts as answered once it is in the ledger, whichever way
  the answer came (its row in the sheet may stay empty).
- 2026-12-13: at the user's request, Claude updated the Apps Script in "Kelma Form" itself (pasted
  `scripts/suggestion-box.gs`, Deploy → Manage deployments → New version: version 2, same URL). The
  deployed code had been version 1 of 2026-11-17, without the rejected-guess handler: **refused guesses
  sent before 2026-12-13 were never recorded** (the old script ignored them). Both handlers checked live
  with invalid words (each answered `{"ok":false,"error":"word"}`, writing nothing).

- 2026-12-13: **levels (the dots) recalibrated** (the user: "Yes, do both"). Wikipedia counts the words
  of formal writing, so the old cut-offs (300/80/20) put hand-added words a level too rare. Fitted against
  Ġabra's own tiers on the ~10,500 entries that have both: **150+ articles → 1, 20+ → 2, 4+ → 3, else 4**
  matches Ġabra exactly for 55% of words (the old cut-offs: 46%). `tierOf` in `weekly-lib.mjs` uses them.
  512 hand-added entries moved up one level (2→1: 108, 3→2: 183, 4→3: 222). Only entries whose level still
  equalled the old formula changed: archaic words and the 11 set by hand (volpi, delfin …) kept theirs.
  - **Everyday words set by the user**: 45 spoken words that Wikipedia undercounts went to him as a form.
    21 to level 2 (maħmuġ, daqsekk, imqarrun, panina, kuxxin, gaġġa, miżbla, ganċ, presepju, ġuvni,
    burdata, spiżerija, parrukkier, bankina, raġun, imdorri, mbiegħed, paviment, ċintorin, brokkoli,
    kannol) and 10 to level 3 (qagħqa, pitrava, bakkaljaw, kaldarun, pitkalija, xbin, injorant, ħamster,
    ċita, pengwin). He kept 13 where they were (kanapè, ġaladarba, parrinu, parrina, abt, ħaxwa, taħbiż,
    milgħaqa, ċaċċarata, mirtilla, xehwa, lilà, valiġetta). Each entry's note says "Level … set by the
    user" or "Level checked by the user": a later recalibration leaves those alone.
  - karettun (added in the extended run) was a second spelling of karrettun, already in the dictionary
    at level 3: he wrote it "karrettun", so karettun is now only a search spelling of it.
  - Going forward: new words get their level from the cut-offs; an everyday word that comes out at 3 or
    4 with few Wikipedia articles goes in the batch with a suggested level for him to confirm.

## Falzon 1845 pilot: old dictionaries as a source of archaic words (2026-12-05)

The user chose old dictionaries as the way to find archaic words, after Ġabra (only 12 real archaic words
left to add) and Wiktionary (uneven labels) fell short. Both Vassalli's *Lexicon Melitense-Latino-Italum*
(1796) and G.B. Falzon's *Dizionario Maltese-Italiano-Inglese* (1845) are public domain. Note: Ġabra's
source "Falzon2013" is a different, modern dictionary (Grazio Falzon's *Basic English-Maltese
Dictionary*), so the old Falzon isn't in Ġabra.

- Scan: archive.org `bub_gb_Ec4NAAAAQAAJ` (Google's scan, Public Domain Mark), 339 pages. Printed page
  N is image n(N+22): `https://archive.org/download/bub_gb_Ec4NAAAAQAAJ/page/n60_w1400.jpg` is page 38.
- archive.org's OCR is unusable for headwords (small caps, special letters). Reading the page images
  and transcribing them works well.
- Falzon's spelling, to modern: u → w (Deuua = dewwa), h̄ → ħ, his special letter → għ (Disɑa =
  disgħa), iè → ie, accents mark stress. Watch for: hollow verbs written iè (Dièb jdub = dab, Dièq jduq
  = daq), o for u (Dobbièn = dubbien), dh for dħ (Dhùl = dħul).
- Pilot: pages 36–39 (letter D, Denna–Dobbien), 139 entries, 113 headwords. 54 are dictionary
  headwords, 8 are dictionary forms, 51 are missing. Of the 51 (my reading, for the user's review):
  18 likely archaic (diġment, dirik, dierek, dib, dieda, dinier, dirdiena, dirġla, diksa, difa, dika,
  dieħes, dhin, dhejjen, dirwix, dimisi, diddu, dibsi), 1 dialect (dikxiena, Gozitan), 6 modern words
  the dictionary lacks (dentiċi, dieħel, dment, divan, deru, dispensier), 8 old spellings, 16 regular
  formations (diminutives, agent nouns), 2 unsure readings. Transcription in
  `data/discovery/falzon-D-pilot-transcription.tsv`, review list in
  `data/discovery/falzon-D-pilot-2026-12-05.csv`.
- Lesson: modern usage was checked by counting the headword's own spelling on Wikipedia. That
  undercounts verbs, whose dictionary form (3rd person past) is rare in any text; a full run should count
  every form of the word.
- Scale: about 320 pages of entries, ~37 headwords a page, so ~12,000 entries and, at this rate,
  ~1,500 words not in the dictionary, ~500 of them likely archaic.

## Falzon 1845, the whole dictionary (2026-12-05)

The user asked for the full list, with one rule: **"Do not include any archaic words you are not confident
of not making a mistake."** So the confident list is short on purpose, and everything else is held with a
reason for his review.

- **Transcription:** all 309 pages, 6,218 candidate entries, in `data/discovery/falzon-1845-transcription.tsv`
  (page, Falzon's spelling, modern spelling, part of speech, Falzon's English, note). Left out while reading:
  regular t-/n- reflexive verbs (from p.93), m- participles (from p.131; pages 140, 172, 180 and 181 hold
  nothing else), plurals and cross-references. Candidates were written liberally; the filtering comes after.
- **g and ġ:** Falzon's plain g is modern ġ, and his dotted ġ is modern hard g (found at p.55; pages 1–54
  were then fixed from his letters). The scan numbers pages 273–274 as 266–267; the list uses the image
  numbering, so page P is always image n(P+22).
- **Matching is loose on purpose:** g/ġ, h/ħ, c/ċ, z/ż, w/u, accents, apostrophes and the i in front are
  ignored, and a "near" match also ignores doubled letters. A loose match can only move a word off the
  confident list. Each word is checked against the dictionary (headwords and forms), Ġabra (lexemes and
  word forms, with their pending, hypothetical and archaic flags), Maltese Wikipedia (article counts) and
  the three Leipzig Maltese corpora; for verbs, the imperfect Falzon gives is counted too.
- **Confident means all of these:** a clear reading; not in the dictionary or Ġabra, not even nearly;
  0 Wikipedia articles and 0 Leipzig uses; not a regular formation, old spelling, phrase, loanword, plant
  or animal name, historical term or dialect; and an everyday meaning whose modern word is different, or
  Falzon's own word that it was going out.
- **Result** (`data/discovery/falzon-archaic-2026-12-05.csv`, 3,054 rows, every word not in the
  dictionary): **3 confident** (ġaras "a bell", lewliemes "the day before yesterday", qarinża "a serenade",
  which Falzon says was "once much used"); **38 probably archaic but held** (old Semitic words for everyday
  things, such as beldi, għanem, mosbieħ, silf, qirra; any reading or spelling slip would put a wrong word in
  the dictionary); ~430 rare words I can't call archaic; and the rest held as formations (629), loanwords
  (198), plant and animal names (120), old spellings and phrases (108), historical terms (26), still used
  (544), or in Ġabra (783: verified but not archaic, or unverified).
- **Check on the method:** Falzon has several of Ġabra's verified archaic words, which the dictionary
  already carries (dagħdagħ, ġagħal, ħtekk, ħewa, sarraġ, xedd), and moqbejl.
- Falzon's own labels are rare: ejn "where" ("already disused" in 1845; held only for one Leipzig hit),
  qarinża, qoċċija ("rarely used", but today's quċċija custom keeps it) and għaża (in the dictionary).
- Scripts (in the session scratchpad, not the project): `falzon-prep.mjs` (merge and g/ġ fix),
  `falzon-match-all.mjs`, `falzon-pool.mjs`, `falzon-stems.mjs` (derivations of known stems) and
  `falzon-judge-all.mjs` with the hand judgements. Nothing was added to the dictionary.
- **Outcome:** the user hadn't heard of most of these words and couldn't judge them, so he chose a list of
  verified archaic words only (see dizzjunarju.md). The Falzon list stays as research; none of it is added.

## Missing words from English, pilot (2026-12-05)

The other direction: start from common English words and look for the ones the Dizzjunarju has no
Maltese word for. The user asked for it ("run through the Oxford English Dictionary (or another)") and
approved a pilot on the 5,000 commonest English words. The OED itself is paid and its terms forbid
pulling out entries in bulk, so open lists were used.

```bash
# English frequencies: film and TV subtitles (github.com/hermitdave/FrequencyWords, en_50k.txt, CC BY-SA 4.0)
# WordNet: Open English WordNet 2025 (english-wordnet-2025-index.sense-fixed.zip, CC BY 4.0) and
#          Princeton WordNet 3.0's dict/index.sense (sense counts). All three outside the project.
node scripts/discovery/missing-english.mjs en_50k.txt <oewn2025 folder> <WordNet-3.0/dict/index.sense> <out> 5000
node scripts/discovery/missing-sources.mjs <out> <gabra folder> <wiki-counts.tsv> <leipzig folder>
```

- **Step 1, the English list:** subtitle frequencies, folded onto WordNet's nouns, verbs and adjectives
  (cats -> cat, went -> go); names, swearing and helping verbs dropped. Subtitles skew to speech: "cop",
  "dude", sound words ("gasp", "beep") come high; a few first names WordNet lists in lower case slip through.
- **Step 2, coverage** against `words.json` (American spellings matched to British ones): of 5,000,
  **3,533 covered** (an entry's meaning is the word), **280 only inside** a longer meaning ("a young boy or
  girl"), **1,187 missing**. Real gaps among common words: nice, both, seem, weekend, bathroom, bedroom,
  customer, centre, battle, signal, permission, engineer, nightmare, birthday, camera, hungry, girl.
- **Step 3, Maltese candidates** for those 1,467 words, from three sources (`missing-sources.mjs`, API
  answers cached in `<out>/cache`): Ġabra (verified or pending, never hypothetical), English Wiktionary's
  translation tables (read through its API, about 30 batches of 50; it answers 429 to fast requests, so
  3 s between batches), and Wikidata (the Maltese title of the English Wikipedia article, nouns only).
  The 99 MB Wiktionary file from kaikki.org wasn't needed.
- **Results:** 366 of 1,467 English words got a candidate. Sources are thin: Wiktionary has Maltese for
  few common words ("battle", "customer", "nice" have none), Maltese Wikipedia is small, and Wikidata had
  almost no Maltese labels, so only **12 new words have two sources**. Kinds in the review file:
  - new word, two sources: 12; new word, one source but used in Maltese text: 166
  - meaning to add: 95 rows (81 English words) whose Maltese word is already a headword or form under
    another English meaning (girl -> tfajla, photograph -> ritratt, trade -> kummerċ, princess ->
    prinċipessa): synonym gaps, not missing words
  - one source, unused: 116; phrases (more than one word, not headwords): 96
- **Step 4, checked by hand:** the 12 two-source words and the commonest 48 one-source ones (Ġabra's note,
  Wiktionary's sense, and a Maltese Wikipedia sentence using the word): 32 right, 8 wrong (sergeant ->
  Supretendent, majesty -> majestuż, unknown -> seħta "curse", birthday -> Milied, which Ġabra itself says
  isn't used so, motive -> motif from a French sentence), 7 unsure, and 13 phrases, forms or names.
  Pending Ġabra rows are noisy (English words, slang, junk), so one source is never enough.
- **Output:** `data/discovery/missing-words-2026-12-05.csv` (kind, English word and rank, Maltese candidate,
  my check and note, whether it's already in the dictionary, each source's evidence, Wikipedia articles and
  Leipzig uses). Nothing was added to the dictionary; the words wait for the user's review.
- **His answer** (2026-12-05): "a lot of them look good", but **exclude loanwords such as ditektiv**.
  Read as English loans (Maltese spellings of English words: ditektiv, vidjow, ħelikopter, softwer,
  lejżer, ċermen); Italian loans stay. They are marked `loan` in the check column.
- **Round 2:** 105 more one-source words checked by hand (165 in all): 99 right, 16 wrong, 15 unsure,
  9 English loans, 16 phrases, 7 forms (plurals, feminines, verb tenses: the headword is noted) and
  3 names. Wrong ones include sunset -> estinzjoni ("extinction"), nickel -> xelin ("shilling"), and
  English words Ġabra's suggestion form took in (accountant, achievement, liquor, swamp).
- **Round 3, the full list** (he asked for "a full list first, before I check anything"): every new-word
  candidate is now checked, 294 rows: **121 right** (117 English words), **32 rare** (a new value: verified
  in Ġabra, but no use found in Maltese Wikipedia or Leipzig, for example ġewħan "hungry", buqa "pot",
  għallqa "execution"), 41 unsure, 36 wrong, 27 English loans, 19 phrases, 15 forms and 3 names. The 95
  "meaning to add" rows and the 96 multi-word phrases weren't checked one by one.
- **Words 5,001–10,000** (he asked for "next 5,000"): `missing-english.mjs ... 10000`, then
  `missing-sources.mjs <out> ... english-10000.tsv 5001` (a new out folder, so its own cache). Of the
  5,000: 1,559 covered, 284 inside, **3,157 missing**. Rarer words, so more gaps, and more noise in the
  list (wank, skype, aloha, a few names). 460 English words got a candidate; 15 two-source, 184 one-source
  used, 210 unused, 76 meaning-to-add rows, 70 phrases. All 409 new-word rows checked by hand:
  **171 right** (168 English words: spiżerija "pharmacy", qroll "coral", ċikonja "stork", tarzna
  "shipyard", bugħaddas "diver", the chemical elements, many -zzjoni/-ija words), **104 rare** (Ġabra's
  verified everyday-Maltese words nobody uses in the corpora: ġiferija "cowardice", tisbir "consolation"),
  42 unsure, 29 wrong, 27 English loans, 24 forms, 8 phrases and 4 names. Output:
  `data/discovery/missing-words-2026-12-05-part2.csv`, same columns.
- Next, if the user wants more: IATE (EU terminology, official Maltese; mostly formal terms), the kaikki.org
  Maltese file (Maltese headwords with English glosses, 99 MB, needs his OK), and words 10,001–20,000
  (expect more noise and fewer sources).

## Text coverage (2026-12-05)

The first release check the user picked: how much of real Maltese text the Dizzjunarju can look up.

```bash
node scripts/discovery/text-coverage.mjs data/discovery/text-coverage-2026-12-05.csv en_50k.txt <gabra folder> \
  wiki-counts.tsv mlt_news_2020_30K-words.txt mlt_newscrawl_2012_100K-words.txt mlt_web_2012_300K-words.txt
```

- Counts every running word (token) in Maltese Wikipedia and three Leipzig collections (news 2020, news
  2012, web 2012; 13 million words). A word is found if it, or the word after the article (il-, tal-,
  mill- …), is a headword or a form, with the book's search rules. Names (mostly capitalised) are left out
  of the share, since a dictionary doesn't list them (5–15% of the text).
- **Found: 84% of the words in Wikipedia and in news, 78% on the web** (web text is often typed without
  the Maltese letters: ghal, hafna). Another 1–3% the dictionary has, but **the book's search misses**:
  b'mod / f'dan (an apostrophe-joined word), l-istess, l-iskola, irġiel (the i in front of two consonants;
  Ġabra mostly spells stess, skola), and irid, isir, ifisser (Ġabra lists jrid, jsir, jfisser). Fixing
  those search rules would take news coverage to 87%. A further 1–3% are known words with a pronoun
  suffix (minnhom, fiha, pajjiżna).
- **Missing: about 9–11% of the words.** The 300 commonest missing ones, sorted by hand
  (`data/discovery/text-coverage-top300-2026-12-05.csv`), are two thirds forms and one third headwords
  (by frequency):
  - **Forms missing from forms.json** (Ġabra's form tables are incomplete): feminine and plural
    adjectives (magħrufa, ewlenija), verb forms (jibda, staqsiet, jingħata, kinitx, nibdew), duals
    (sentejn, jumejn, sagħtejn), plurals (każi, xogħlijiet, ijiem), the mhux family (mhix, mhu, mhuwiex,
    mhumiex) and prepositions with suffixes (miegħu, magħhom, lilu, għalija, warajh). Only 44 of the top
    1,750 are forms Ġabra itself has.
  - **99 headwords missing**, nearly all not in the word sheet at all: everyday words (staqsa "to ask",
    illi, ladarba, ħaddieħor, kulmin, qajla, infatti, mentri, rispett, raġun, fomm, bin, ġust, kopja,
    sett, passat, preżent) and many Latinate words of news (partikulari, kontinwu, federali, baġit,
    proċedura, kunflitt, reat, appell), plus past participles (miktub, magħluq, mitlub, miġbur).
- **Search fixed** (2026-12-06, the user: "do both"): the book now finds words copied with their
  article, apostrophe joins and verbs with i (see dizzjunarju.md). What's left of "search misses" in the
  coverage script is mostly suffixed forms (m'għandux).

## Words hidden as forms of other headwords (2026-12-06)

`node scripts/discovery/hidden-forms.mjs <project> <out.csv> <the same sources>` lists common words the
dictionary has only as a form of another headword, when every such headword is rare (tier 4–5) or 20 times
less common in the text. Coverage counts these as found, so it flatters the dictionary a little.

- 3,017 common words are found only as forms; 115 look suspicious (`data/discovery/hidden-words-2026-12-06.csv`,
  19 checked by hand in the check column). Most are fine (jaf of af, jinsab of nsab, żminijiet of żmien).
- **Words of their own hiding:** ħafna "a lot" (only as a form of ħfin "holding in one's fist"), tweġiba
  "an answer" (of tweġib "answering"), tmien "eight" (linked to tomna and tmun, not tmienja), ħoloq "he
  created" (not a form of ħalaq).
- **Suffixed words landing on an unrelated verb:** the book doesn't list nouns and prepositions with
  pronoun endings, but Ġabra has verb forms spelt the same, so wiċċu "his face" opens wiċċeċ "to grimace",
  qalli "he told me" opens qalla "to fry", taħtu, bejnu, mewtu, ruħu, ħiltu, żaqqu the same way.
- A Ġabra slip, fixed: "a" was a form of speċjalista.
- **Fixed** (2026-12-06, the user: "Yes, fix both"): ħafna and tweġiba added, tmien and ħoloq added as
  search forms, and the search tries a word without its pronoun ending (see dizzjunarju.md).
- **The 99 headwords added** (2026-12-06): 85 entries and 39 search forms (see dizzjunarju.md); 3 wait
  in the review. Coverage after: 85% of the words in news 2020 found directly (was 84%), 88% with the
  search rules, 90% counting pronoun endings; missing 8.5% (was 9.4%).

## Real duals (2026-12-11)

The scheduled research run asked for real Maltese duals (jumejn, sentejn …) for the user to approve: the
book drops Ġabra's duals because most are built by rule (see "Real duals by hand" in dizzjunarju.md).

- **Candidates:** Ġabra's 53 forms marked dual (`number: "dl"`), its -ejn/-ajn noun plurals (idejn,
  saqajn, widnejn, dirgħajn) and entries whose lemma ends -ejn/-ajn, and every -ejn/-ajn word used at
  least twice in Maltese Wikipedia or the three Leipzig corpora that, minus -ejn/-tejn/-ajn (with the
  vowel or -a put back), is a noun headword. Counts reuse the `wiki-counts.tsv` and Leipzig word lists
  of the text-coverage run (the article is taken off Leipzig's words). The scripts, `duals.mjs` and
  `write-csv.mjs` with the hand verdicts, stayed in the session scratchpad.
- **What Ġabra has:** only 53 duals, and its status is the headword's: nearly all are "verified" yet
  unused (badtejn, wardtajn), three aren't duals at all (dottorali, dwali, menqgħa), and two of the
  commonest real ones (sentejn, elfejn) aren't in it. So Ġabra's status says little; the text counts decide.
- **Result** (`data/discovery/duals-2026-12-11.csv`: dual, headword, meaning, verdict, Wikipedia uses
  (articles), Leipzig uses, Ġabra status, note), 81 rows:
  - **8 real, recommended:** sentejn (sena), jumejn (jum), sagħtejn (siegħa), għajnejn (għajn "eye",
    whose entry has no forms at all), mitejn (mija), elfejn (elf), xofftejn (xoffa), spallejn (spalla).
  - **11 already in:** kelmtejn (a dual); xahrejn and ġimagħtejn (search forms from the review sheet, not
    shown: could become kind dual); darbtejn, imnifsejn, ħaltejn (headwords of their own); idejn, saqajn,
    widnejn, dirgħajn (shown as plurals); riġlejn (a search form only; could be shown as pl).
  - **12 unsure:** spelling variants (ġimgħatejn, xufftejn), real but rarely written (irkopptejn,
    ġenbejn, ħuġbejn, biċċtejn, passejn, subgħajn, ħaddejn, daqqtejn, minkbejn), and griżmejn "throat",
    a word of its own with no headword.
  - **50 not real:** Ġabra's rule-built duals with no use, its misspellings and its three mistags.
- Left out of the CSV: words that only look like duals (fejn, bejn, lejn, xejn, tnejn, ħdejn, mnejn,
  safejn, dejn, tajn, oħrajn …), names (Baħrejn), English (krejn, onlajn) and splitting slips (bdejn and
  fidejn from b'idejn and f'idejn).
- Nothing was added to the dictionary; the user chooses which go in (kind `dual` in
  `dizzjunarju-forms.json`, then the rebuild, and the test's list of entries allowed a dual).
