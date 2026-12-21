# Kelma: guide for Claude

Kelmtejn is a small static site of Maltese word games plus a Maltese–English dictionary (Next.js static export,
no backend). The site was called Kelma until 2026-12-11; now Kelma is only its daily word game, and the
folder, repo, storage keys and code names keep "kelma". The site's name is `SITE_NAME` in `lib/site.ts`. The README is the full reference; this file is the map and the rules every chat follows.

## Areas

| Area | Guide | Agent | What's in it |
|---|---|---|---|
| Games | [docs/claude/games.md](docs/claude/games.md) | `games` | Kelma (Normali, Diffiċli), Sellum, Għerq, Fil (weekly), word of the day |
| Dictionary | [docs/claude/dizzjunarju.md](docs/claude/dizzjunarju.md) | `dizzjunarju` | The Dizzjunarju book: its page, search, entry format, build and content rules |
| Word discovery | [docs/claude/word-discovery.md](docs/claude/word-discovery.md) | the "Word discovery" chat | Growing the dictionary: research, the weekly discovery batch, the suggestion box, the review sheet, adding approved words |
| Maltese | [docs/claude/maltese.md](docs/claude/maltese.md) | `malti` (checks, never edits) | Spelling rules, the site's voice, the corrections log, `scripts/check-maltese.mjs` |
| Design | [docs/claude/design.md](docs/claude/design.md) | Codex (`AGENTS.md`) | Creative direction: the look, the illustrated world, Daisy, motion, new visual ideas |
| Site | this file and the README | the main chat | Home page and street scene, about page, shared layout, design tokens, deploying |

Before working in an area, read its guide. When you make or learn a decision in an area (the user chose
something, rejected something, or a rule changed), write it into that area's guide in the same change, so
every chat sees it. The main development chat handles anything that crosses areas, and commits and pushes.

**Codex leads creative direction** (since 2026-12-19, the user's choice). It designs in briefs
(`docs/design/`) and prototypes, and never commits, pushes or edits the live site; Claude builds what the
user approves. A design from Codex is a proposal, not the user's approval: build it only once the user
says so. The main chat can send Codex work with the Codex plugin (`/codex:rescue`) or `codex exec`.

## Commands

```bash
npm run dev     # http://localhost:3000 (.claude/launch.json has it as "dev")
npm test        # vitest: tests/*.test.ts
npm run build   # scripts/validate-data.mjs (all games' data and Fil's grids), the static export to out/,
                # then scripts/after-build.mjs (trims word pages' navigation files, checks, size guard)
```

A local build makes only a sample of the ~12,200 word pages; `WORD_PAGES=all` (or CI) makes them all: do
that in a copy outside the Drive folder, never in it. Link to word pages with a plain `<a>` (`wordHref`),
never next/link: their navigation files are deleted. Details: README, "Building and deploying".

## Rules

- **Nothing goes live without the user's OK.** A push to `main` deploys to GitHub Pages at
  https://kelmtejn.mt (since 2026-12-19; simon897.github.io/kelma redirects there) through `.github/workflows/deploy.yml`, which runs the tests and the build (and rebuilds `main` every night at
  00:05 Malta time, so word pages show the day just ended).
  Until launch it is hidden from search (`LAUNCHED = false` in `lib/site.ts`); only the user decides to launch.
  Commit only the files of the task at hand: the user keeps unrelated work uncommitted (for example
  `.gitignore`, `prototypes/`, `nano-banana/`, `kelma-design-system.zip`). Check a commit builds: `npm run build`
  (the site is at the root of its domain, so there is no base path).
- **One chat edits at a time.** All chats share this folder, and Google Drive syncs it: files can be
  briefly locked (retry), and an edit synced up while the user works online can cost them work. Never
  write `dizzjunarju-review.xlsx` (see the dictionary guide).
- **Maltese letters:** a tile is one character, so GĦ and IE take two tiles in every game. The other
  letters are ċ ġ ħ ż (no c or y in Maltese).
- **Words and meanings come from Ġabra** (University of Malta, MLRS, CC BY 4.0), credited on the site. Credits say only "from Ġabra";
  the licence is named and linked once, at the end of the About page's dictionary section (the user's
  choice, 2026-12-21: CC BY needs it somewhere).
  No proper nouns, place names or English-only words in any word list. Meanings written by hand are
  marked as such in the source files, and are never copied from another dictionary.
- **Maltese UI text** is in `lib/i18n/mt.ts`, with English in `lib/i18n/en.ts` (same keys). New Maltese
  strings get `// REVIEW` for a native speaker. Before writing Maltese read `docs/claude/maltese.md`; check
  new Maltese with `node scripts/check-maltese.mjs` or the `malti` agent, and log every correction there.
- **Look and feel:** `PRODUCT.md` (partly out of date: it predates Għerq and Fil) and the tokens at the
  top of `app/globals.css`. Paper-cut style for scenes, flat tiles for games; phone first, 375 px wide;
  WCAG AA contrast measured in code; reduced motion respected. Use the tokens, not new hex values.
- **Epochs and storage keys are permanent** once a game is live (`lib/day-index.ts`, `lib/storage.ts`):
  changing one moves every player's saved games.

## Source data

The Ġabra lexicon dump is `~/Downloads/gabra_data_2026-06-01.tar.gz` (Ġabra's site no longer serves it:
keep a safe copy). Several builds need it unpacked, for example `node scripts/build-dizzjunarju.mjs <folder>`;
unpack it into a temporary folder, not into the project.
