# Kelmtejn: guide for Claude

A static site of Maltese word games and a Maltese–English dictionary, live at https://kelmtejn.mt. It was
called Kelma until 2026-12-11. Now Kelma is only the five-letter game, but the folder, repository, storage
keys and code names keep "kelma". The game shown as Kobba is `fil` in the code.

## Before working in an area, read its guide

| Area | Guide |
|---|---|
| Games: Kelma, Sellum, Għerq, Kobba, word of the day | [docs/claude/games.md](docs/claude/games.md) |
| The dictionary: page, search, word pages, build, content rules | [docs/claude/dizzjunarju.md](docs/claude/dizzjunarju.md) |
| Growing the dictionary: research, weekly batch, review sheet | [docs/claude/word-discovery.md](docs/claude/word-discovery.md) |
| Any Maltese text | [docs/claude/maltese.md](docs/claude/maltese.md) |
| Looks, the street, Daisy, motion | [docs/claude/design.md](docs/claude/design.md) |

The guides hold the user's decisions. When the user chooses or rejects something, write it in that area's
guide in the same change, because every chat and Codex work from them. The README is the technical reference.

## Commands

- `npm run dev`: http://localhost:3000 (`dev` in `.claude/launch.json`)
- `npm run check`: types, tests and data, about 15 seconds
- `npm run check -- --staged`: before a commit. Builds exactly what is staged in a clean copy, as GitHub
  will, about 5 minutes
- `npm run build`: here it makes only a sample of the 12,200 word pages. Never make them all in this
  folder: Google Drive would sync every one.

After a visible change, follow the `verify` skill. Before pushing a change to saved games, epochs, puzzle
data, the dictionary's data or the deployment, have a fresh agent review the diff with `REVIEW.md`.

## Who does what

- **A push to `main` goes live**, so only the main chat commits and pushes, and only when the user says so.
  The user alone decides to launch (`LAUNCHED` in `lib/site.ts` keeps the site out of search until then).
- **Commit only the task's own files.** The user keeps unrelated work here uncommitted, and the repository
  is public.
- **One chat edits at a time.** All chats and Codex share this folder and Google Drive syncs it, so a file
  can be locked for a moment (retry), and an old copy can overwrite newer work.
- **Never write `dizzjunarju-review.xlsx`**: the user edits it online, and a synced copy would undo their answers.
- **Codex leads creative direction** (the user's choice, 2026-12-19): it designs in `docs/design/`,
  `prototypes/` and `app/(mt)/prototip/`, and Claude builds. A design is a proposal until the user approves it.
- **One-off files** go in the scratchpad, not here. When a prototype is approved or rejected, record the
  decision in the guide and take the prototype out in the same change.

## Rules the code doesn't show

- **Letters:** a tile is one character, so GĦ and IE take two tiles in every game. Maltese also has ċ ġ ħ ż,
  and no c or y.
- **Words and meanings come from Ġabra** (University of Malta, CC BY 4.0). Credits say only "from Ġabra", and
  the licence is named once, at the end of the About page's dictionary section, because it must appear
  somewhere. No proper nouns, place names or English-only words in any word list. Meanings written by hand
  are marked as such, and never copied from another dictionary.
- **On-site text** is in `lib/i18n/mt.ts` and `en.ts` with the same keys. New Maltese gets `// REVIEW` for a
  native speaker, and is checked with `node scripts/check-maltese.mjs` or the `malti` agent.
- **Look:** phone first at 375 px, WCAG AA contrast measured in code, reduced motion respected, and the
  colour tokens in `app/globals.css` rather than new hex values.
- **Epochs and storage keys are permanent** (`lib/day-index.ts`, `lib/storage.ts`): changing one moves every
  player's saved games.

## Source data

Several builds need the Ġabra dump, `~/Downloads/gabra_data_2026-06-01.tar.gz`. Ġabra no longer serves it, so
keep that copy safe, and unpack it into a temporary folder.
