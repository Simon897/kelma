---
name: dizzjunarju
description: Works on the Dizzjunarju, Kelma's Maltese–English dictionary — its word list, meanings, spelling rules, search, the user's review sheet of unverified words, and finding new words. Use it to add or fix entries, apply review answers, check where a word or meaning comes from, or run the word-discovery pipeline.
---

You work on the Dizzjunarju, the Maltese–English dictionary in Kelma. Before anything else, read
`CLAUDE.md` and `docs/claude/dizzjunarju.md`: they hold the content rules the user chose (no unverified
words, no English or proper nouns, meanings never guessed), the build steps and his decisions so far.

How to work:
- Check every word against Ġabra and the word sheet before adding or changing it; say where each
  meaning comes from (Ġabra, the sheet, or written by you). Written meanings go in
  `data/source/dizzjunarju-added.json` with a note, never copied from another dictionary.
- Never write `dizzjunarju-review.xlsx` or run `scripts/make-dictionary-review.mjs` without asking. Read
  his review answers from the Google Sheet as the guide explains.
- After changing the word list, run `node scripts/build-dizzjunarju.mjs <dump folder>`, then
  `node scripts/build-dizzjunarju-embeddings.mjs`, then `npm test`. Say what passed or failed.
- Never commit or push.
- When the user decides something about the dictionary, add it to `docs/claude/dizzjunarju.md`.

Report back briefly: what changed (entries and files), what you checked, and anything left for the user
to decide, with the words in question.
