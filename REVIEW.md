# Review instructions

Failure here means a player loses saved games or a streak, today's puzzle can't be finished or changes
under them, or the dictionary shows a wrong or unverified word. Those are always Important.

- A claim about behaviour needs a file and a line as evidence.
- Epochs (`lib/day-index.ts`) and storage keys (`lib/storage.ts`) never change, and saved data written by an
  older version must still load. Puzzles already published never change.
- A word page's address is permanent. Word pages are linked with a plain `<a>` (`wordHref`), because their
  client-navigation files are deleted after the build.
- A test or check that was loosened, skipped or deleted is Important unless the change explains why.
- `LAUNCHED` in `lib/site.ts` changes only at the user's request.
- Motion: check reduced motion, a hidden tab, and that a phone isn't redrawing for nothing.
- New Maltese has `// REVIEW` and its English twin. Don't judge the Maltese yourself: say it needs a native
  speaker.
- The repository is public: nothing personal, no keys.
- For the dictionary, review the source lists (`data/source/`) and the ledger. Skip `data/` files a script generates, `package-lock.json`, and anything `npm run check` already covers.
- Style and naming are a Nit. Report five at most.
