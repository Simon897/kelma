---
name: verify
description: Check a visible change to Kelmtejn by really using the site, before calling it done, committing it or showing it to the user. Use after any change to a page, a component, styles, motion or on-site text.
---

# Verify a change by using the site

Match the effort to the change. A wording or spacing fix needs the changed page at both widths. A new
feature, anything animated, and anything in a game need the whole list. If the user said how much
checking they want, that wins.

## Start

`npm run check` (under a minute). Then start the `dev` server from
`.claude/launch.json` in the browser pane: http://localhost:3000. It needs no data or account.

## Done means

Checked in whatever order suits the change:

1. **Both widths:** 375 × 812 and 1280 × 800. On the home page also 375 × 667: the dictionary's search box
   must be on screen without scrolling. Nothing scrolls sideways.
2. **Both languages:** `/` and `/en`. A saved language redirects the home page, so use the MT/EN button,
   and put it back afterwards.
3. **Try to break it:** the thing that should fail or be empty (a word that doesn't exist, no saved
   games, today's games all done, a double tap).
4. **Keyboard:** Tab reaches it, the focus ring shows, nothing hidden takes focus.
5. **Console:** no errors after a fresh load. Errors from a page that loaded mid-edit don't count.

## If it moves

- **Reduced motion:** `node scripts/shoot.mjs <url> <temp folder>` takes both widths with reduced motion on.
  The page must be complete and still.
- **The street:** look at dawn, day, dusk and night, and with Daisy asleep, at `/prototip/triq` (a slider for the hour, and a button that puts her to sleep).
- **The home page's pop-up book:** type a word, press Enter, tap the standing word and a word in its row, roll the dice. Then with 3D off
  (`--disable-3d-apis`) and with reduced motion.
- It stops when the tab is hidden or it is off screen.

## If the words changed

`node scripts/check-maltese.mjs <file>` (or `-` and the text through standard input, never inside the command), `// REVIEW` on new strings, and the English beside it.

## Report

Show a screenshot. Say what was checked and, just as plainly, what wasn't. A real iPhone or Android phone
can't be tested from here, so say so whenever touch or phone speed matters.

## Before a commit

Stage only the task's files, then `npm run check -- --staged` (about 7 minutes, so in the background): it builds exactly what is
staged, as GitHub will.
