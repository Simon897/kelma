# Dictionary benchmark

How the Dizzjunarju compares with the other Maltese–English dictionaries online, as a fixed baseline to
measure improvements against. **Baseline: 14 December 2026** (dictionary at commit 2007b8b, 11,665 entries).

Rerun: `node scripts/dictionary-benchmark.mjs` (about 4 minutes; it needs the Maltese Wikipedia word counts
from the word-discovery runs, `%LOCALAPPDATA%\kelma-discovery\wiki\wiki-counts.tsv`). The fixed searches are
in `data/source/dictionary-benchmark.json`: keep them as they are, so runs stay comparable, and add new cases
at the end with a date. Related-words quality has its own test, `data/source/related-search-test.json`.
Add each rerun to the history table at the end.

## Who was compared

| Dictionary | What it is | State on 14 Dec 2026 |
|---|---|---|
| **Kelmtejn's Dizzjunarju** | Ġabra's lexicon, cleaned, plus hand-checked additions; English meanings; search in the browser | 11,665 entries, 40,941 searchable forms |
| **Dizzjunarju.mt** | The National Dictionary of Maltese (University of Malta, launched June 2026) | Rich entries, but few so far: about 130 entry pages in its sitemap, and it says it is "growing every day" |
| **Glosbe** | Crowd-sourced translation dictionary built from parallel texts | Online; big, uneven |
| **Ġabra** (MLRS, University of Malta) | The lexicon our words come from | Offline: its pages return "not found" |
| **maltesedictionary.org.mt** | The older official online dictionary | Now redirects to Ġabra's address, so offline too |

Not scored: Google Translate (a translator, not a dictionary: no forms, roots or levels), apps, and paper
dictionaries (Aquilina).

## Score 1: the 22 fixed searches

A pass means the expected headword (or for English, the expected Maltese word) is in the first three results.

| Kind of search | Searches | Kelmtejn | Dizzjunarju.mt | Glosbe |
|---|---|---|---|---|
| Maltese headword (tabib, mara) | 2 | 2 | 1 | 2 |
| Typed without Maltese letters (hobz, ghajn, xebh) | 3 | 3 | 0 | 3 ¹ |
| Forms: plural, verb form, pronoun ending, article, the i, dual (kotba, jikteb, qalbi, il-kelb, ssikka, kelmtejn) | 6 | 6 | 0 | 0 |
| Misspelt (karretun, qatus) | 2 | 2 | 0 | 0 |
| Less common word, loanwords (bosk, kompjuter, mowbajl) | 3 | 3 | 0 | 2 |
| English to Maltese (dog, bread, kitchen, cart) | 4 | 4 | 0 | 4 |
| English synonym, English description (physician, "the room where you cook") | 2 | 0 ² | 1 | 1 |
| **Total** | **22** | **20** | **2** | **12** |

¹ Glosbe gives the right translation ("bread" for hobz) but doesn't show the word's proper spelling.
² Both are found by the related-words list under the results, once its model has loaded (tabib, kċina); the
score counts only the direct results.

## Score 2: how much of written Maltese it covers (Kelmtejn only)

The commonest words of Maltese Wikipedia that are written in lower case (so not names), and the share a reader
looking them up finds as a Maltese word: a headword or one of its forms.

| Words | Share of the words | Share of their uses in text |
|---|---|---|
| Top 1,000 | 89.9% | 95.8% |
| Top 5,000 | 71.3% | 91.4% |
| Top 20,000 | 44.9% | 87.7% |

The other dictionaries can't be measured this way: Ġabra is offline, Dizzjunarju.mt has too few entries, and
Glosbe has no list of entries.

What the misses are, among the commonest 4,000 words (in order of frequency):
- **Verb forms:** jinkludu, jinkludi, jiffurmaw, nstabu, jitqies, jibda, ngħatat, jipprovdu, jkollhom, tibda,
  jirreferi, tlestiet, jingħata, tifforma.
- **Prepositions with endings:** fih, fiha, fihom, bejniethom, nnifsu.
- **Negatives:** kienx, kinux, kinitx, mhumiex, mhix.
- **Feminine and plural forms of adjectives and participles:** ewlenija, mibnija, immexxija, mhedda, urbana,
  urbani, etniċi, terrestri, mnaqqxa, mdawra, iddeżinjata.
- **Plurals of everyday nouns:** ijiem (jum), biċċiet (biċċa), artefatti.
- **Short words joined with an apostrophe:** b', f', darb'oħra.
- Not gaps: English, Latin and Italian words (of, and, de, del, von), abbreviations (km, mm, eċċ).

## Features

| | Kelmtejn | Dizzjunarju.mt | Glosbe |
|---|---|---|---|
| English meaning | Yes | Yes | Yes (translations) |
| Definition in Maltese | No | Yes | No |
| Pronunciation | No | Yes: IPA and audio | Not checked |
| Example sentences | No | Yes, from real use | Yes, from parallel texts (unchecked quality) |
| Idioms and phrases | No | Yes | Some |
| Word history (etymology) | No | Yes | No |
| Root and word family | Root shown | Yes | No |
| Forms listed on the entry | Yes | Yes | No |
| Finds a word from its forms | Yes (40,941 forms) | Some (tabiba → tabib) | No |
| Typing without ċ ġ ħ ż, misspellings | Yes | No | Partly |
| Related words (by meaning) | Yes, English and Maltese | No | No |
| How common a word is | Yes (5 levels) | No | No |
| Size | 11,665 entries | About 130 so far | Large, uneven |
| Readers can suggest words | Yes | Yes (contact page) | Yes (crowd-sourced) |

## Where it stands

- **Ahead on finding words.** No other dictionary online finds a word from a form, without Maltese letters, or
  misspelt; with Ġabra offline, Kelmtejn may be the only searchable copy of its lexicon on the web.
- **Ahead on size for now.** Dizzjunarju.mt is the one to watch: its entries are far richer, and it will grow.
- **Behind on depth.** No pronunciation, examples, Maltese definitions, idioms or word history.

## Targets to measure against

1. **Coverage:** close the gaps above, first the commonest: verb forms of common verbs, prepositions with
   endings (fih, fiha, fihom), negatives (kienx, kinux, mhumiex), and everyday plurals (ijiem, biċċiet). Target:
   top 1,000 above 95% of the words; top 5,000 above 80%.
2. **Fixed searches:** 22 of 22, with physician and the description found directly (the advance table
   scheduled for 2026-12-14 at 20:00 helps here).
3. **Depth:** example sentences for the commonest words. They must be our own or properly licensed:
   never copied from Dizzjunarju.mt, Glosbe or any other dictionary (CLAUDE.md).
4. **Recheck Dizzjunarju.mt** at each rerun: its size, and whether its search finds forms and misspellings.

## History

| Date | Commit | Entries | Fixed searches | Top 1,000 (words / uses) | Top 5,000 | Top 20,000 | Notes |
|---|---|---|---|---|---|---|---|
| 2026-12-14 | 2007b8b | 11,665 | 20 / 22 | 89.9% / 95.8% | 71.3% / 91.4% | 44.9% / 87.7% | Baseline. Dizzjunarju.mt 2/22, Glosbe 12/22, Ġabra offline |
| 2026-12-14 | (uncommitted) | 11,665 | 20 / 22 | 95.4% / 97.6% | 80.6% / 94.7% | 54.5% / 91.5% | Coverage forms: 3,823 search forms on existing headwords (44,765 forms in all); no new entries |
