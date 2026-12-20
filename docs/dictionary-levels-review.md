# How common are the dictionary's words? A check of the levels (2026-12-19)

The Dizzjunarju shows each entry's level as dots, 1 (commonest) to 5 (rare). The user asked for a thorough
check, against real Maltese text, that the levels match how often the words are actually used.

**In short:** the levels are mostly right. They agree with corpus frequency about as well as different kinds
of text agree with each other. 95% of entries are within one level of what the corpora say. 252 entries are
two or more levels off in a way the evidence supports, and the list proposes changing them. Another 176 are
words that are hardly ever written down, so written text can't judge them; those are your call.

Review list: [`data/discovery/levels-review-2026-12-19.csv`](../data/discovery/levels-review-2026-12-19.csv)
(453 rows, ordered: change, your call, keep).

**Applied 2026-12-19** (the user: "apply them"): the 251 "change" rows are in `data/source/dizzjunarju-levels.json`,
which `build-dizzjunarju.mjs` applies last. The "your call" and "keep" rows are unchanged.

## What was measured

Every entry was counted in about 170 million words of Maltese, by every spelling the search maps to it:
the headword and all its forms. For example, ġimgħa counts ġimgħa, ġimgħat and ġimagħtejn, and ipprovda
counts jipprovdi, tipprovdi, ipprovdut and the rest.

| Corpus | Kind of text | Words | Source |
|---|---|---|---|
| Maltese Wikipedia (2026 dump) | encyclopedia | 4.4M | the word-discovery counts |
| Leipzig news 2020, newscrawl 2012 | news | 2.1M | [Wortschatz Leipzig](https://wortschatz.uni-leipzig.de/en/download/Maltese) |
| MaCoCu Maltese web v2 | web | 30M | [OPUS](https://opus.nlpl.eu/) frequency list |
| HPLT v1.1 | web | 19M | OPUS |
| ParaCrawl v9 | web (mostly official sites) | 21M | OPUS |
| DGT, EU Bookshop, Tilde MODEL | EU law and publications | 96M | OPUS |
| QED | lecture subtitles | 0.3M | OPUS (too small to score; kept as a check) |

Each kind of text counts once, so the 96M words of EU law can't outvote everything else; EU texts count half.
An entry's score is the weighted average of log(uses per million words) over wiki, news, web and EU. The
proposed levels keep today's share of entries at each level (11% at level 1, 22% at 2, 29% at 3, 24% at 4,
14% at 5), so the dots keep their meaning. In use per million words, that works out as: level 1 above 58,
level 2 above 5.8, level 3 above 0.22, level 4 seen at least once, level 5 not seen in any corpus.

Care taken:
- **Names left out.** Only lower-case words count, so Malta, Sliema and Iraq don't count for malta "mortar",
  sliema "peace" or raq "to spit". The exception is words Maltese writes with a capital: months, languages
  and nationalities. Four OPUS lists are all lower case; their counts are scaled by each spelling's lower-case
  share in the cased web corpora.
- **Spellings that belong to another word.** A spelling that is a headword counts for that headword. A form
  shared by several entries is split between them. form-first.json decides the everyday reading. Forms that
  are really a noun with a possessive ending (ruħu "himself", listed under raħ "to leave") don't count for the
  other entry.
- **Words spelt the same** (wassal the verb and wassal "an escort") are judged as one set: counts can't tell
  their senses apart.
- **Levels the user set by hand** (notes saying "set by the user" or "checked by the user") are left alone.

## How well the levels agree

| | Spearman ρ |
|---|---|
| Combined score vs current level | **0.84** |
| Wikipedia vs current level | 0.78 |
| News vs current level | 0.80 |
| Web vs current level | 0.81 |
| EU texts vs current level | 0.74 |
| Kinds of text with each other | 0.77 – 0.92 |

| Current ↓ / proposed → | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| **1** | 885 | 309 | 52 | 11 | 4 |
| **2** | 318 | 1,572 | 513 | 44 | 10 |
| **3** | 44 | 494 | 1,927 | 605 | 166 |
| **4** | 13 | 75 | 718 | 1,454 | 361 |
| **5** | 1 | 7 | 26 | 507 | 965 |

58% of entries land on the same level and 95% within one level. A one-level difference is within the noise
of the method (the corpora themselves disagree that much), so the list only proposes moves of two levels or more.

## What the disagreements show

1. **Everyday words rated far too rare.** żmien "time" is at level 4 (it is used about 1,300 times per million
   words), ġimgħa "week" at 3, taħriġ "training" at 5, għada "tomorrow" at 4, re "king" at 4, ġuħ "hunger"
   and biża' "fear" at 5, and jiġifieri and pereżempju at 3. These come from the word sheet's tiers and look
   like plain errors.
2. **Loan verbs rated too rare.** ikkonsidra, ipprovda, ippermetta, żgura, iddependa and many more sit at
   3–4 but are among the commonest words in modern writing. Text uses their forms (jikkunsidra,
   jipprovdi), not the headword spelling, and the sheet's tiers seem to count only the headword spelling.
3. **Encyclopedia words rated too common.** ġeoloġija, tassonomija, erożjoni, muniċipali, bijografija,
   insedjament and peniżola are at level 1; outside Wikipedia they are much rarer (level 3). Most were added
   from Wikipedia counts. Across all hand-added entries the bias shows: written by the editor, on average
   0.4 levels too common, only 46% on the same level, against 63% for the sheet.
4. **Spellings that are really another word.** trid "chasing" (trid is "she wants"), żgħar "to become small"
   (żgħar is "small", plural), tgħin, taraġ, dwal, ħadra, nsib, tbigħ and fqar have levels 1–2 that come from
   the other word. As themselves they are rare. Likewise words that share a spelling with a town: naxxar
   "sb. who hangs clothes out", sliema "peace", żabbar, qawra, mellieħa.
5. **Words almost never written.** biskott, ombrellun, aranċata, antipast, kannokkjali, tetu "puppy",
   għamm "uncle", konstipat, najtklabb: corpora of written Maltese can't judge these. Many are probably
   common in speech. They stay as they are unless you say otherwise.

## The review list

`data/discovery/levels-review-2026-12-19.csv` has one row per entry two or more levels off, with the
evidence: uses per million words overall and in each kind of text, and the spellings that made the count.

| Advice | Rows | What it means |
|---|---|---|
| change | 159 | commoner than its level |
| change | 83 | rarer than its level |
| change | 9 | the spelling nearly always means another word; this sense is rare |
| your call | 176 | hardly ever written; may still be common in speech |
| your call | 15 | words spelt the same: counts can't tell the senses apart |
| your call | 4 | the count comes mostly from spellings shared with other words |
| keep | 4 | the count is noise (read by hand: għaġeb, seha, deha, mana') |
| keep | 2 | levels the user set (panina, pengwin) |
| keep | 1 | archaic (ġagħal): archaic words stay at level 5 |

**The games use the levels.** Kelma takes tier 1–3 words from words.json, and Għerq (also from words.json)
scores tiers 1–2, 3 and 4–5 differently. Sellum reads its own list (answer-candidates.json), so it doesn't follow.
159 of the 251 changes applied cross the line between tiers 3 and 4. The Games chat applied them from
2026-12-20 on: Kelma swapped TGĦIN for GĦADA, and Għerq replaced 12 days' roots and changed 27 words' points.

## What it couldn't measure

- **Spoken Maltese.** No open corpus of everyday speech or conversation exists. Korpus Malti (MLRS,
  [Hugging Face](https://huggingface.co/datasets/MLRS/korpus_malti)) has parliament transcripts, blogs and
  Maltese press, the closest to everyday language, but it needs a free Hugging Face login to download. Its
  fiction section isn't published.
- **Human judgement.** Francom, LaCross and Ussishkin (LREC 2010,
  [paper](http://www.lrec-conf.org/proceedings/lrec2010/pdf/666_Paper.pdf)) had 107 native speakers rate
  how familiar 1,536 Maltese verbs are. The ratings agreed only weakly with corpus counts (r = .14), which
  is the same blind spot as point 5 above. Their data page is no longer online.
- Two lemma-frequency resources, the MLRS distributional thesaurus and the Maltese Fiction Wordlist, are on
  [PORTULAN CLARIN](https://portulanclarin.net/repository/browse/maltese-fiction-wordlist/dd3d5a0849dc11e2a2aa782bcb074135d9cb4fe73e884aa3b771fd0a7a11a2b7/)
  behind a login.

## Rerunning it

The corpora (26 MB) and scripts are in `%LOCALAPPDATA%/kelma-discovery/freq`, outside the project:

```bash
cd "$LOCALAPPDATA/kelma-discovery/freq"
node score.mjs "<project folder>"      # counts every entry in every corpus -> scores.json, from.json
node analyze.mjs "<project folder>"    # combined score, agreement, proposed levels -> levels.json
node groups.mjs                        # spellings that belong to another word; bias by source
node review.mjs "<project folder>" "<project folder>/data/discovery/levels-review-<date>.csv"
```
