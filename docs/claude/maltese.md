# Maltese: the guide for every chat that writes it

Claude's Maltese is fixed by its training: it doesn't improve between conversations. What improves is
this file. Every correction the user or a native speaker makes goes in the log below, so no chat makes
the same mistake twice. Read this file before writing or judging Maltese, and add to it when you learn
something.

## Who decides

1. **The user, or a native speaker they name.** The only judge of whether Maltese is right and sounds
   natural. Their corrections go in the log, with the date.
2. **Ġabra** (University of Malta, MLRS), entries marked verified. The source for words, spellings,
   genders, plurals and meanings. Ġabra has gaps (below) and its unverified entries hold junk, so a
   word missing from Ġabra is not wrong, and a word in it unverified is not right.
3. **The Kunsill tal-Malti's spelling rules** (KNM, *Deċiżjonijiet 1*). The official rules. Claude can't
   read them reliably: a rule from memory is a guess until the user confirms it, and then it goes here.
4. **This project's data:** the Dizzjunarju (`data/dizzjunarju/words.json`) and the games' word lists,
   built from Ġabra and the user's review.
5. **Claude, last.** Never invent a word, a spelling or a meaning. Say "I'm not sure" and mark it.

## The check

`node scripts/check-maltese.mjs` checks spelling against every Ġabra word form (3.1 million):

```bash
node scripts/check-maltese.mjs "Il-kelb tiegħi jħobb il-baħar"   # a sentence of your own; anyone else's goes in a file
node scripts/check-maltese.mjs lib/i18n/mt.ts                     # a file (only its quoted strings)
node scripts/check-maltese.mjs --word ippruvajt                   # what Ġabra says about one word
```

It lists the words it can't find, with Ġabra's nearest spellings: a missing dot or bar (`jhobb` →
`jħobb`, `tieghi` → `tiegħi`), `gh` for `għ`, a typo. It reads past the article (`tal-kelb`), the
apostrophe words (`b'mod`, `darb'oħra`), and the i that comes and goes at the start of a word (`istess`
or `stess`, `ikun` or `jkun`, `u mbagħad`).

The index lives outside the project, in `~/.kelma/gabra-forms.tsv` (136 MB, so Google Drive doesn't sync
it). If it's missing, the check says so and uses the Dizzjunarju only. To rebuild it, unpack the Ġabra dump
(`~/Downloads/gabra_data_2026-06-01.tar.gz`) into a temporary folder and run
`node --max-old-space-size=10000 scripts/check-maltese.mjs --build-index <folder>/tmp/gabra` (2 minutes).

**What a flag means.** It is a word to look at, not an error. On the site's own text (2026-12-19), most
flags were gaps in Ġabra, not mistakes:

- **Common words with no Ġabra entry:** li, oħra, ewwel, kollha, dik, hu, hi, erba'. The right ones are
  accepted in `scripts/lib/maltese-allow.txt`, each with its reason. Add only words certainly standard.
- **Forms Ġabra doesn't list:** verbs with endings (jiswewx, tagħtik, sibtiex), words with a pronoun
  ending (postha, tifsirtha), some plurals. Judge each one: find its main word with `--word`, then
  decide whether the form is regular.
- **Function words Ġabra marks unverified:** dan, din, imma, mhux. Fine.
- **English words** (bonus, puzzle): allowed only where the user chose them.

The check knows spelling only. It can't judge grammar, gender agreement (il-kelma ġdida, not ġdid), the
right word for the meaning, or whether a sentence sounds natural.

## The Maltese checker agent

The `malti` agent (`.claude/agents/malti.md`) reviews Maltese written by other chats or agents: it runs
the check, judges each flag against Ġabra and this guide, and reports what to fix, what's fine, and what
needs the user. It never edits files and never invents. Use it on any new Maltese before it reaches the
site, and on old text when time allows.

## Spelling rules

Only rules this project has confirmed or that are beyond doubt. Anything else: ask.

- **The alphabet:** a b ċ d e f ġ g għ h ħ i ie j k l m n o p q r s t u v w x ż z (30 letters). No c and no
  y. GĦ and IE are single letters, but two tiles in every game.
- **Dots and bars are part of the spelling:** ċ ġ ħ ż are different letters from c g h z, and għ from gh.
  The commonest slip, and the first thing the check catches.
- **The article:** il- before a consonant (il-kelb, il-ħobż), l- before a vowel (l-ilma). Before the
  "sun letters" ċ d n r s t x ż z the l becomes that letter: iċ-ċavetta, id-dar, in-nar, ir-ras, is-sema,
  it-tifel, ix-xemx, iż-żiemel, iz-zalza. After a word ending in a vowel the i drops (u l-kelb). Joined to
  prepositions: tal-, bil-, fil-, mal-, sal-, għall-, mill-, lill-, ġol-.
- **The apostrophe** marks a lost letter and is never left out: ta', ma', sa', erba', tista' (a lost għ),
  and b', f', m', x', t' before a vowel (b'mod, f'dan, m'hemmx, x'inhu, t'isfel).
- **The i at the start of a word** (2026-11-23, the user): a word starting with a doubled consonant is
  written with its i (issikka, not ssikka). Words starting with two *different* consonants (lsien,
  mnieħer, nfetaħ) follow Ġabra, without the i, until the user confirms the KNM rule. Claude could not
  verify that rule. In running text the site writes the i where it's needed to pronounce the word
  (Imbagħad at the start of a sentence, u mbagħad after a vowel).
- **Loanwords** take their Maltese spelling, not the Italian or English one (rinoċeront, peniżola; see
  the log). Everyday Italian and Sicilian loans are Maltese; English-only words stay out of word lists.
- **Capitals** follow Ġabra's headword (Malti, Ingliż). Months are ordinary words (the user, 2026-12-09).

## The site's voice

The site talks to one player, informally, as a Maltese person would (`PRODUCT.md`: "Copy sounds like a
Maltese person wrote it"): singular "you" (trid, tista', agħfas), short sentences, no officialese.
Maltese first, then English; every new Maltese string in `lib/i18n/mt.ts` gets `// REVIEW` until a native
speaker has read it. Meanings in the dictionary are in British English.

## Corrections log

Every fix the user or a native speaker makes, newest first. The pattern under each one is what to
learn from it.

| Date | Was | Is | Pattern |
|---|---|---|---|
| 2026-12-31 | jekk jogħġbok "if / it pleases you" (home page, reader) | "please" | Words together can mean something else than one by one. Read each shown sentence as a whole. |
| 2026-12-25 | 12 punti, 14 rotot | 12-il punt, 14-il rotta, 25 punt | The noun is plural from 2 to 10, then singular, with -il from 11 to 19. Use `counted` in `lib/counted.ts`. |
| 2026-12-25 | Tbiddel l-ebda ittra | Ma tbiddel l-ebda ittra | l-ebda needs ma. |
| 2026-12-25 | ma sibtiex, ma qtajtiex | ma sibthiex, ma qtajthiex | The h of -ha stays in the negative (sibtha, qtajtha). |
| 2026-12-25 | tinsabhom, tiħdlok | issibhom, teħodlok | Build a verb with endings from the right verb: issib, tieħu. |
| 2026-12-25 | ħjiliet, ippruvajt, nirriveduhom | ħjilijiet, ipprovajt, nirreveduhom | Follow the headword: ħjiel, ipprova, irreveda. |
| 2026-12-25 | Il-O, Il-M | L-O, L-M | A letter takes l- when its name starts with a vowel sound (M is "emme"). |
| 2026-12-25 | Il-bqija nstab … tiegħu | Il-bqija nstabu … tagħhom | "The rest" of several things takes the plural. The user wrote nstabu; tagħhom follows from it. |
| 2026-12-25 | nom femminil, Kompli ilgħab, għal-lum, Semitika | nom femminili, Kompli lgħab, għall-lum, semitika | femminili is the adjective, femminil the noun. |
| 2026-12-25 | Kelma tal-llum | Kelma tal-lum | One spelling everywhere. |
| 2026-12-25 | kull wieħed iżid (of a word), Mhux fil-lista | kull waħda żżid, Mhix fil-lista | Agree with kelma, feminine. |
| 2026-12-25 | kemm qrib inti, dan il-jum, tentattiv ħadt, naraw rotta | kemm int qrib, dakinhar, tentattiv għamilt, nuruk rotta | Don't copy the English order or verb. |
| 2026-12-25 | ma jiswewx xejn (cost nothing), titħawwad (shakes), Neħħejt (removed), ma nfetaħx (a sound) | ma titlef xejn, titheżżeż, Tneħħiet, ma ħadimx | Check the word means what the English means. |
| 2026-12-25 | Issettjar, Spelling, Kebbeb (drag), kliem relatat | Preferenzi, Kitba, Għaddi subgħajk, kliem relatati | The user's choice of word. |
| 2026-12-31 | Tista' ma tkunx (it may not be) | Jaf ma tkunx | "It may be" is jaf, not tista'. |
| 2026-12-31 | Erġa' pprova wara minuta | Erġa' pprova aktar tard | The user's wording. |
| 2026-12-31 | Ipprova tiegħek, waħda tiegħek | Ipprova sentenza tiegħek | Name the thing. |
| 2026-12-20 | anke, F'Mejju in Ġabra's example sentences on word pages | anki, F'mejju | Quoted sentences take the site's spellings too (the 2026-12-09 ones and small-letter months): `siteSpelling` in `scripts/build-word-pages.mjs`. |
| 2026-12-13 | karretun | karrettun | Doubled consonants matter; the user's own search found it. |
| 2026-12-13 | rinoċeronte | rinoċeront (f. rinoċeronta, pl. rinoċeronti) | Loans drop the Italian ending. |
| 2026-12-13 | peninsula | peniżola | Check a loan's Maltese spelling before offering it. |
| 2026-12-13 | żogħor as a misspelling | an old or dialect form of żgħar | Not every unfamiliar spelling is wrong; ask. |
| 2026-12-13 | spnott only | ispnott, also spelt spnott | Both spellings can be right. |
| 2026-12-09 | anke, ġieb, turnavit, paġama | anki, ġab, tornavit, piġama | The user's preferred spelling wins over Ġabra's variant. |
| 2026-12-09 | months as proper nouns | ordinary words, small letters in the dictionary | |
| 2026-11-23 | ssikka | issikka | A doubled first consonant keeps its i. |
| 2026-11-18 | "missing" lanġasa, tina, baliena, nbid, lsien | already headwords | Misspellings of existing words: check Ġabra first. |
| (Dizzjunarju) | tuta "blackberry" (Ġabra) | tuta "mulberry" | Ġabra's meanings can be wrong too. |

## Open questions for the user

Raised by the check or the `malti` agent, waiting for an answer. When answered, move each to the log.

The user proofread the doubtful lines on 2026-12-25 (the log above). The other lines, those still marked `// REVIEW`
in `lib/i18n/mt.ts` and most of the About page, haven't been read. On the same day the user said to **assume they are
correct for now**. So use them as they are and don't ask again, but keep the marks: they are not proofread.
This covers only the lines on the site that day. Maltese added later still needs the user's eye.

**Settled that day:** tistax is right (not tista'x). It appears 1,463 times in the Maltese texts behind the dictionary.

**Forms Ġabra spells differently: keep the site's?** tibda, jibdew, timla, jimlew, jiswa (Ġabra: tibdi, jimli,
jiswi …); tintbagħat, ntbagħtitx (Ġabra: tinbagħat, nbagħtitx); nstab (Ġabra: nsab); kaxxi (Ġabra: kaxex); testi
(Ġabra: testijiet); Issuġġerixxi with ġġ (Ġabra: issuġerixxa); iktibha (Ġabra: iktebha, unverified).

**Words not in Ġabra: keep?** tentattiv(i), grilja, dijagonali, kopji, doppji, frekwenti, obbligatorju, anonimi,
passat, arkajka, pronom, konġunzjoni, interjezzjoni, komparattiv; iċċekkja and its forms. English: bonus, puzzle,
layout, iOS's "Share → Add to Home Screen".

## English loans

From the Maltese language council's *Deċiżjonijiet 2* (short report, 2018), read on 2026-12-22. It was meant to take effect on
11 December 2023; whether it did was not confirmed.

- An established Maltese word comes first. Otherwise the tests are wide use and need.
- Loans that take Maltese endings (verbs, plurals) are spelt the Maltese way. Compounds keep the English spelling. For other single
  words, the writer chooses.
- A word of one syllable with a short vowel doubles its last consonant (blogg, sett, ġell), but not before -er, -ing or -is
  (skener).
- onlajn, softwer and ħardwer are in although they could count as compounds, because they are so widely used.
- A person word in -ist is masculine, with -ista as its feminine (terrorist, terrorista): the user, 2026-12-22.
