# Design guide

How the site looks and feels, and what the user has decided about it. Full history
as of 2026-12-22: [history](history/2026-12-22-design.md).

## Who designs

**Claude designs** (2026-12-29, replacing "either Codex or Claude"; Codex now researches social media, see `AGENTS.md`). For a new look, show the
user a prototype first (a small fix doesn't need one), and build nothing into the site until the user approves it. Another agent's word that it
was approved doesn't count. Build what is approved on its own branch with a pull request, and merge it once the design and any new Maltese are
approved. The merge itself needs no separate yes (the user, 2026-12-26).

When a prototype is approved or rejected, record the decision here and take the prototype out of the project in the
same change (to the "Kelma archive" folder on the Desktop if it isn't in git; never delete from there without asking).

## Briefs, prototypes and new art

- **Briefs** go in `docs/design/` (`YYYY-MM-DD-name.md`: the goal, what it looks like at 375 px and on desktop, motion, states, what art it
  needs, open questions). **Prototypes** go in `prototypes/` (standalone HTML) or a page under `app/(mt)/prototip/` (noindex, never linked).
- **New art** comes from the user's ChatGPT: write the prompt (see `nano-banana/*prompt*.md` for the ones
  that worked), the user generates the image, then it is traced or cut into the style. The user dislikes
  art that looks AI-made: no raw AI images on the site.

## The look

- **Paper is the world, stone is the game.** Scenes are paper-cut and felt (layered card with real grain
  and soft drop shadows); game interfaces (tiles, small pictures, buttons) are flat. Exceptions: the flat logo
  cat (must read at 24 px).
- **Maltese, mechanical, friendly** (`PRODUCT.md`). Every detail should trace back to something physically
  Maltese: globigerina limestone, galleriji, festa bunting, luzzu paint, terracotta pots, the cat. Not
  tourist-brochure Malta (flags, maps, Maltese-cross clip art), not generic SaaS (gradients, glass, soft
  uniform radii, fade-up-on-scroll).
- **Tokens** are at the top of `app/globals.css`: page sand `--color-bg` #edd2a4, limestone 50–400, ink
  #2e2618 and ink-soft, sea (Sellum), soil (Għerq), tile-correct green (Kelma), luzzu red (Kobba), ochre,
  book green (Dizzjunarju). Use tokens, not new hex values.
  **Text that can be tapped is the book's green** (`--color-link`; the user, 2027-01-02, in place of the blue, which didn't fit): links with their underline, words
  in lists with their arrow, never by colour alone. Headings on word pages are ink, not green (the home page still has two small green ones). The blue, sea, is Sellum's. Fonts: Bricolage Grotesque everywhere, and
  IBM Plex Serif for the dictionary's headwords and pages.
- **Rules that don't bend:** phone first at 375 px wide; on the home page the dictionary's search box stays
  above the fold at 375×667, and the games come straight after the book; WCAG 2.2 AA contrast measured in code;
  `prefers-reduced-motion` respected everywhere; touch targets of 44 px or more.

## Daisy

Daisy is the user's own cat and the brand's one character: a brown tabby with a white chest and a purple
collar. On the site she is never named until the user writes about her. The paper-cut street Daisy (lying
on her doorstep) is the master; other scenes reuse her. Drawings of her: `nano-banana/daisy-*.webp`
(front, three-quarter, expressions, parts). A Rive rig of a front-facing Daisy exists
(in the archive folder) but was not used: it doesn't match the street's lying paper-cut Daisy.

A redraw as a faithful copy of the real cat was tried and **scrapped** (2026-12-21): the site's Daisy stays as she is.

## The footer

One footer (`components/SiteFooter.tsx`, the user, 2026-12-31, after yellow.com.mt): the name, tagline and full email over a line, then links
in four columns: Dictionary, Games, Learn, Kelmtejn. The user chose it over one with a fifth column of popular words, and wanted
the link to the common words here so that the home page stays uncluttered. The games and the privacy page have no footer.

## The home page today (live)

The wordmark, a strip of the street (`components/StreetScene.tsx`, through `HomeStreet.tsx`), the dictionary as
a pop-up book, today's games as sideways cards (`GameCarousel.tsx`: swiped on phones and tablets, all side by side
on a laptop), the newest words, and the section that opens "Read and hear Maltese" (`/malti`).

- **The pop-up book** (`components/popup/`, Three.js) is the site's main feature. On a phone (under 640 px) it is
  a flip-over notepad: wire rings along the top, one page, and pages that flip up and over the rings. On anything
  wider it is an open book: two pages, a fold between them, and pages that turn from right to left. The word stands
  at the back in thick letters. The flat version, for no 3D or a slow start, has the same two shapes.
- **The word changes only when the reader taps** (or types). A tap on the standing word brings the next of its family,
  and a tap on a word in the row brings that one; the root's green letters stay up while the others change. A word with no
  family has related words instead (`data/dizzjunarju/related.json`). The family of the word of the day is built into
  the page, so the first taps need no download.
- **Beige and green only:** the site's beige behind the word, cream letters with a darker cut edge (or they fade into
  the beige), the root's in the cover's green. No scenery in the book: the street above has it. Its light follows
  Malta's clock, like the street's.
- **Paper, not plastic:** thick card with grain and cut edges, felt cover, quick lift, slight overshoot, settle. Nothing
  loops, typing interrupts any animation, and nothing is drawn while the book is at rest or off screen.
- **The words are ordinary HTML** laid on the page. Until the 3D has loaded the same page is drawn flat, in the
  same place; without 3D, or when the reader saves data, it stays that way and the 3D is never downloaded. With reduced
  motion nothing moves. A device that can't keep up gets fewer pixels, then no shadows.
- **Letters** come from the site's own font: `node scripts/build-popup-letters.mjs` (only if the font changes).

- **The street** is ChatGPT-made art in `data/source/street-scene/`, cut by
  `node scripts/build-street-scene.mjs` into `public/media/scene/` with every animated point measured into
  `components/street-scene-geometry.json`. Desktop has four parallax layers (sky, far, street, near) that
  follow the mouse; phones get one square plate. The street is cropped from the top and fades into the sand
  page at both edges; its height grows with its width so the balconies stay whole.
- **What moves** (a 30-second loop at 24 fps, in `apply()`): sun and clouds, the bell
  and pigeons, two butterflies, the lantern, the neighbour (Nanna) who waters her geraniums, Daisy.
- **Time of day** follows Malta's clock (`lib/street-time.ts`): pink dawn, day, orange dusk with a low sun,
  and a dusky "blue hour" night with the lantern on, moon, stars and lit windows. The colour is a multiply
  layer; lit windows are cut from the plate's own art and warmed, so panes keep their bars and grain.
- **Daisy** walks the pavement (`components/street-walker.ts`), frame by frame, and never leaves the screen.
  Tap the pavement to call her; tap her and she purrs. When all of today's games are done she sleeps.
- **Trying things out:** `/prototip/triq` shows the home page, book included, with a slider for the hour, the whole day in 30
  seconds, and Daisy asleep or awake (`components/StreetLab.tsx`).

## Decisions so far

| Date | Decision |
|---|---|
| 2026-10-17 | The street becomes the home page's hero; cards stand on its pavement (version B). Paper-cut for every scene. Daisy is the brand icon. The user disliked paper "z z z" for sleeping (eyes shut only). |
| 2026-10-17 | Desktop parallax shipped. The user parked panning the street to reveal the cropped church and sun. |
| 2026-12-16 | Time of day shipped. Seasonal decorations (Christmas lights, wreath) dropped "for now". A livelier Daisy shipped instead of a Rive one. |
| 2026-12-16 | Night is a "blue hour", chosen over deep navy (a dark band that clashed with the sand page and outweighed the play buttons) and a lamp-lit amber night. |
| 2026-12-17 | Lit windows must match the day art (no flat yellow blocks); balconies must never be cut off. |
| 2026-12-19 | Daisy will walk the street: frame-by-frame art, an event about every 20 s, tap the pavement to call her, never off screen. |
| 2026-12-19 | In the walking prototype, remove the two pavement planters flanking the doorstep. Keep the flowers on the windowsills. The live street is unchanged. |
| 2026-12-19 | The user rejected the five-building rebuild after seeing the comparison. Keep the existing paper-cut street artwork, remove the string and pennants, keep the windowsill flowers and the clear pavement, and bring the street life from the rebuild brief into `prototypes/daisy-on-the-street.html`. The rebuild layout and its house prompts are retired. |
| 2026-12-19 | The user asked for Nanna to fit the original paper-cut street more closely. The standalone Daisy prototype now previews a simpler face, larger paper shapes and a matching watering arm. See `prototypes/nanna/`. |
| 2026-12-19 | The user requested a slightly smaller Daisy and asked Claude to publish the revised street. The prototype uses 92% of Daisy's previous scale on both layouts, with the same paw position and tap area. Keep the rest of the scene at its existing scale. |
| 2026-12-19 | Live on the home page (commit ddc83e9): walking Daisy at 0.92 of Codex's scale (`SIZE` in `components/street-walker.ts`), Codex's redrawn Nanna, no planters or pennants, and Daisy watches Nanna water the geraniums by day. Codex's pigeon-stalking story was not built: the live pigeons fly from the bell rather than standing on the pavement. |
| 2026-12-19 | Live (commit 83c1afa): Codex's mobile-sleep patch (Daisy settles in four eased steps, stays asleep when petted and across rotation, a quieter sleeping street) and the night moth from his prototype, which circles the lantern and is what she hunts at night. The moth is drawn at Codex's size (scale 1.3), about twice the live butterflies. Not yet checked on a real iPhone or Android phone. |
| 2026-12-19 | Six whole-new home pages were prototyped at `/prototip/dar` (a newspaper page, Maltese floor tiles, a dictionary-first page, a café table, a map of Malta, Daisy as host). The user rejected them all: "stick with what I have and develop it further." |
| 2026-12-21 | A redraw of Daisy as a faithful replica of the user's real cat (from their photos, `docs/design/daisy-real-cat.md`) was prototyped. The user didn't like the results and scrapped the idea. |
| 2026-12-21 | "New in the dictionary" on the home page: Codex's 01 Index, then without its pause button. |
| 2026-12-21 | A › beside a headword's labels in the dictionary book shows on phones that the word opens its page, chosen from six prototypes. |
| 2026-12-21 | The user approved the light that falls on the street and had it pushed live. The same day the project was tidied: prototypes that had shipped or been rejected were moved out of it, to a "Kelma archive" folder beside it on the user's computer. A path here that no longer exists is there. |
| 2026-12-22 | Either Codex or Claude can design; the user chooses by asking. Replaced on 2026-12-29: Claude designs, and Codex researches social media. |
| 2026-12-23 | The dictionary becomes the site's main feature, above the games. The street and Daisy stay as they are. Three flat redesigns of the green booklet (a wall, a living page, a word drawer) did not impress; the user asked for an immersive 3D one, approved its written brief and then the prototype: the pop-up book, by Claude. The user then asked for green instead of red, and a minimal beige and green page instead of the prototype's sky and skyline, for the book to lie open for good instead of opening with the scroll (simpler), for its upright half to go, for it to be a flip-over notepad on a phone and an open book on a laptop, and for the word to change only on a tap (its family used to play by itself). It replaces the booklet with Daisy peeking over it. The games moved below it, and stay sideways cards: one row of four small ones was tried and turned down. Under the book, the "over 14,000 words" line and a short link, "Id-dizzjunarju sħiħ →" (the user's choice over a longer sentence, a button and a tab on the book). |
| 2026-12-24 | "My words" (Kliemi): save a word with one tap, look through the saved ones as flashcards. See below. |
| 2026-12-26 | The home page has too many things on it: featured cards for the word test, a line in place of the newest words, and small game tiles on phones were all tried and turned down. It stays as it was, **with one line at the very bottom**: "Learning Maltese?" and the link "Ipprova l-Malti tiegħek" / "Try out your Maltese" (the user's choice). The line opens a page of its own for the word test and the reader. |
| 2026-12-31 | The line at the bottom of the home page gives way to a section of its own, with the cat ("She listens"). The page it opens is now only for reading and hearing Maltese, "Word by word" on green, and the word test is off the site. See below. |
| 2027-01-01 | The learners section of the home page gets a neighbour, "Idjomi u Qwiel", on gold. See below. The user went through every expression one by one on 1 and 2 January, the page texts too; all 154 are approved. |
| 2027-01-01 | The interface was reviewed against Apple's guidelines, and the user approved all four steps of the plan ("happy to do all 4 steps"): polish, not a redesign. See below. |
| 2027-01-02 | The user doubted the blue of links and words in lists, and chose the book's green from four colours shown on real pages (blue, green, dark terracotta red, plain ink). Word pages had mixed blue and green links. The blue buttons outside Sellum are not decided. |

## Polish after Apple's guidelines · 1 January 2027

The user asked what Apple's Human Interface Guidelines could improve, and approved the plan's four steps from pictures. The look stays: no glass,
Apple fonts or Apple icons, and no dark version for now.

- **Keys look like keys:** the unused ones are as light as the tiles, with an edge. Before, they were almost the page's own colour (1.02 to 1).
- **The home page's search keeps the word that was searched**, with an × to clear it. A tap on the box selects it, so the next word can be typed
  straight over it. The dice, or another word of the family, empties it.
- **One kind of switch** (`components/Switch.tsx`): the iPhone's, for Slow and for Kelma's settings.
- **The book's letter tabs** are at least 24 px high on a computer.
- **Word pages and the A–Z lists keep the search box on screen** while they scroll: on a phone the search line only, on a computer the whole bar.
  Not on a screen lower than 480 px, which it would fill.
- **Plain words:** the page says "verb", not "v. | verb"; "Everyday word" to "Rare word" (their wording, in both languages), not "Level 1 of 5"; and Ġabra's "sb." and "sth." are shown as "somebody" and "something" everywhere
  (`lib/plain-meaning.ts`). Only the showing changes: the data, saved words and the games' files keep Ġabra's text, so compare that.
- **Pages cope with text at 200%** (the reader's own text size): sizes of text are in `rem`, boxes and icons in a page's header in px, and nothing
  runs off the side at 375 px. Above 125% the home page's pop-up book is the flat one, which grows with its text; the 3D page has one size and would cut it. The big book keeps its own fixed sizes: word pages have the same text.
- **Sellum's help shows a small finished ladder**, with the letter that changed held up in each row, in place of two explanations.
- **Fewer sizes of text:** 14, 16, 18, 20, 24 px and a page's title (`.page-title`: 36 px on a phone, 48 from a tablet up). Larger only for the
  home page's name and a word's own headword, smaller (12) for labels. Use one of these for anything new.

## Read and hear Maltese · 31 December 2026

`/malti`, `/en/maltese` (`components/malti/`): one box to paste a Maltese sentence into, which turns into its words. It replaces "Your Maltese" and
the word test. The user aims it at foreigners in Malta, with few features of high quality: **read it, hear it, understand it**. No microphone, and no
English to Maltese. "The most important thing is that users can instantly understand how to use the page."

- **The look, chosen from three layouts:** "Word by word" on the dictionary's green. Every word stands over its meaning; a tap opens its card with the
  word's sound, what it means here, the dictionary's word and a link to its page. The names are the user's choice: "Read and hear Maltese" and "Aqra u isma' bil-Malti".
- **The home page's section, chosen from three:** the cat with one sentence (`HomeMalti.tsx`), between the newest words and the footer. The user then asked
  for a sentence about her, and that she reacts to Play. They chose "Il-qattusa rieqda. Tqajjimhiex!" from three: she sleeps where she sits, "Hear it" makes
  her open one eye, the last word wakes her, and she falls asleep again. So nothing plays by itself. The words light up as they are said.
- **The cat moves in "one smooth animation"** (the user; swapping two drawings looked jerky). `components/cat/seated-cat.ts` is traced from the site's
  own seated drawings, and her head turns through every position: eyes first, then head, then body. She is calm and curious. Use it wherever she sits.
- **The voice** (`lib/speak.ts`) reads the ready examples from their own files (`public/media/sentences/`, the same computer voice as the dictionary,
  each one heard and approved by the user), and any other text through `lib/listen.ts`, in pieces of at most 200 characters. "Slow" is a second
  recording by the voice, never the first one played slower. The page says that the voice is a computer's and when the text is sent to it.
  A sentence in a ready example must sound finished: the voice went up on the last *a* of *rieqda* (the user, 2026-12-31). They chose the version with
  *rieqda* said 15% slower and falling by 35% (`<prosody rate="-15%" contour="…">` on the word), and each sentence recorded alone, 0.6 seconds apart (0.8 at the slow speed).
- **The Slow switch is an iPhone's** (the user, 2026-12-31: "exactly like a switch designed by Apple"): `components/Switch.tsx`, with its size,
  widening knob and sliding, in the logo's green (`--color-brand`; the user, the same day) with a thin light edge, since the page is green too. It works at once: a text being read goes on at the new speed. The square style of the rest of the site stays.
- **The whole text in English** stands under its words (the user, 2026-12-31, after "jien jisimni baqra" gave "I name cow"): `Whole.tsx`, by Google's
  standard model through `lib/translate.ts`, chosen in a blind test of 20 sentences. It comes by itself, without a button (the user approved the look and
  the wording the same day). It is always called automatic and carries Google's own badge,
  unchanged, as Google's rules ask; the ready examples have English of our own. If it can't come, one line says so and the words stay.
- **"Left today"** (the user, 2026-12-31, after reaching the limit): one quiet line under the links says how many new recordings and translations the visitor
  has left, and when to try again once one has run out (`LeftToday.tsx`, `lib/left.ts`). The numbers come with the service's answers, so the line
  appears after the first sentence of a visit; the ready examples don't count and show nothing.
- With a long text, Listen and the cat stay at the foot of the screen, and the page follows the word being said.
- **Words that mean something else together are shown as one** (the user, 2026-12-31: jekk jogħġbok is "please"): `data/source/phrases.json`, used by
  the reader through `lib/phrases.ts`. One box, one meaning, lit up together, and the card still gives each word's own entry.
  Where the same words can also be plain, the file says how to tell: kull ħadd "everyone" but kull Ħadd "every Sunday"; tqajjimhiex "don't wake her" but ma tqajjimhiex "you don't wake her"; bil-karta "by card" only after ħallas. A new phrase needs the user's yes to its
  meaning. The home page's sentence is tested against the reader, so the two can't differ.
- The words are worked out on the reader's device (`lib/read-words.ts`, `lib/reader.ts`, `lib/verb-meaning.ts`), and the text is not saved.
- **Articles and prepositions typed without their hyphen are found** (the user, after trying "it tiegiega ma kelliex bajd illum"): it, fit, tal, b
  or f before a word gives its entry and "Usually written “it-”". Correctly written text reads as before.
- **Missing Maltese letters are put back** (the user, 2026-12-31: most pasted text has g for ġ), in `lib/reader-letters.ts`: a word is corrected only when
  it isn't a word as typed and exactly one spelling is. The dotted line marks it, and one tap puts the typed word back, for one word or all. A word that is
  right both ways (sigriet, siġriet) stays, and its card asks "Did you mean siġriet?". What stands around it can settle that (the user asked for context the
  same day): in a text without one Maltese letter the everyday word wins over a rare one (liġi, ġara), and after an article gara stays, because ġara is a verb.
  Names stay, but **surnames are corrected so that the voice says them right** (the user): only those they have agreed to, in `NAMES`, now Żammit. The voice reads the corrected text. Measured on Ġabra's 1,489
  example sentences typed without the letters: 97% of 5,186 words come back, none as another word.
- **English words in a Maltese text are known as English** (the user, 2026-12-31, after "jien mort is-South Africa biex nara il-penguins"): the word itself stands
  under it, with its article ("the penguins"), a name of several words is one box, and the card gives the Maltese where the dictionary has it spelt alike (pengwin).
  Before, the reader took the nearest Maltese word: sorry was soru "nun". A Maltese word always comes first, and so does a usual mistake (kin, ax).
  In a text typed without Maltese letters, hut is still ħut. The words are `data/dizzjunarju/english-words.json` (`scripts/build-english-words.mjs`).
- **It must cope with learners' mistakes, and with the misspellings of Facebook posts** (the user, 2026-12-26 and 27): a usual mistake still finds the
  word, shown as a guess with a question mark, and a word written correctly always stays first. When nothing close is found it looks further: a syllable
  left out, several mistakes in one word, l-, fl- or ħa joined to a word. The tests (227 learner sentences, and mistakes-hard.ts) are in the project
  files, word-test/reader-test/, and the mistakes are weighed in `lib/reader-spelling.ts`.
- **A negative verb must not teach the opposite** (the user, 2026-12-28): stajtx says "I was not able", with no grammar terms.
- `data/dizzjunarju/form-tags.json` says what each form is ("they, present"): rebuild it with `scripts/build-form-tags.mjs` whenever `forms.json`
  changes (`npm run dictionary` does it).
- **The word test** ("How many Maltese words do you know?", 26 to 31 December 2026) was taken off the site by the user. Its addresses forward here, and
  its storage name, `kelma:word-test`, is never used again.

## Idioms and sayings · 1 January 2027

`/idjomi`, `/en/idioms` (`components/idioms/`): a searchable list, and a page for each expression. The user's choices: **gold**, **no pictures** on the home
section or these pages ("they look low quality"), and no button that hides the meaning. More sections of this kind will follow, with one theme.

- **The home page's two sections lie side by side** (`components/home-tabs/`): "Read and hear Maltese" on green, then the idioms. The user's idea: the page slides,
  the cat runs along with it, and the colour fades. Tabs and a coloured edge show that there is a second section. It moves only when the reader taps or swipes, both
  sections are in the page for search engines, and with reduced motion she is simply there.
- **One cat for every movement** (`components/cat/walking-cat.ts`, built on the sitting cat): she looked like three different cats when her run and her meal came from
  other drawings. She always faces the way she goes, and turns round first when the reader goes back in the middle of something.
- **Her bowl** (`components/cat/bowl.ts`) is always full and never moves, and the food is a high heap of biscuits. She stops short of it and walks up, so no leg passes over it.
- **No "Try:" words under the search**, and the line under the title begins "X'jgħid il-Malti" (the user, 2027-01-02).
- **The list is in a section for each topic**, with a row of topic links that stays on screen (the user, 2027-01-02, chose it over a start set with topic tiles and over
  groups by the things the expressions mention). No filter for idioms or sayings any more. Going to a topic adds no step to the browser's history.
- **A die picks a random expression** (the user's idea, the same day, `components/idioms/Dice.tsx`): the home page's and dictionary's own die, no words on it. It shows
  the expression under the search, so the reader can roll again. None comes
  back before all the others have been shown.
- **The home page's expression changes every Monday** (the user, 2027-01-02): a list of 52 short ones in `lib/idioms.ts`. The nightly build picks it, so nothing changes while
  a page is open.
- **The two sections' corners are round and flow into each other** (the user, 2027-01-02, was bothered by the hard steps where tab, strip and background met): the tabs reach the
  screen's edges, and the other section's tab curves into its strip.
- **For the next section:** one real object from the cat's day, in her own flat colours and soft gradients, light from above, no outlines or shine marks, sized against her.
- **The expressions** are in `data/source/idioms.json`. The expression is anybody's, but meanings, literal translations, examples and notes are written here, never copied
  from a collection. Each was looked up in real Maltese texts first. `approved` stays false until the user says yes to it. Running or building the site with
  `NEXT_PUBLIC_DRAFTS=1` shows them all, marked as a draft and closed to search engines: that is the test site. The live site shows only approved ones.
  An address (`slug`) is permanent once it is live.
- **An example uses the expression inside a sentence**, as people talk ("għax", "imma"), not after a colon at the end (the user, 2027-01-01: "it doesn't reflect how
  it would actually be used in real life"). Prefer a Maltese word to a loanword there: *bennej*, not *plamer*; *imgħallem*, not *maniġer*.

## My words (Kliemi) · 24 December 2026

A personal word box, **not a lesson**: the user had the count of what was left and the "I know it / still learning"
buttons removed, then the word beside the ribbon and a "clear all". Don't bring back scores, piles, streaks or progress.

- **The ribbon:** saving lays a green bookmark ribbon in the green cloth book. An outline, then cloth. No label beside
  it (its name is for screen readers and the tooltip). It hangs from the header on a word's page, stands in the page's
  margin in the big book (so no line gives up room, and no page break moves), and ends the headword's line in the home
  page's book. The code is `components/mywords/Ribbon.tsx`.
- **The way in:** the same ribbon with a number, beside the language button, on the home page and every dictionary page.
  Not in the games' headers.
- **The page** (`/kliemi`, `/en/my-words`, out of search): paper cards to turn, swipe and leaf through, and the list
  beside or under them. A × removes a word at once; "Erġa' żommha" puts it back in its place.
- **What is kept:** the spelling, its number, its part of speech and its first meaning, on the reader's device
  (`lib/my-words.ts`). The number alone isn't enough: when *stampa* "to print" gained a namesake "picture", it became
  stampa², and only the meaning tells which one the reader saved. What is shown comes from today's dictionary, respelt
  words are followed, and the list is never rewritten except by the reader's own saving and removing.

## The listen button · 25 December 2026

Every word can be heard, in Microsoft's Maltese voice Grace. The user chose it after judging it, and after their own
recordings, cut into pieces to build the other words, came out badly.

- **Where:** a green tile under the word on its own page, a bare speaker beside the word in the home page's book, and in
  the corner of a Kliemi card, only on the side with the Maltese word. Not in the big book, where every row would need
  one. The code is `components/SayButton.tsx` and `lib/say.ts`.
- **Say that it is a computer's voice.** Microsoft requires it. The button's name and the about page say it. **No label
  while a word plays** (the user had it removed, 25 December 2026); a label shows only if the sound can't be fetched.
- **The user's ear decides.** The voice breathes a *q* at the end of a word, so those 340 endings were repaired, and a
  measurement often passed what they heard as wrong. A word they mark wrong goes in `wrong` in
  `data/dizzjunarju/no-sound.json` and has no button until it is made again and they say it is right.
- **A word she keeps saying wrong:** another spelling often fixes it (*formola* for *formula*, *nidà* for *nida*). If not, the user
  records it, and her own sound is stretched and shifted to follow the recording (`shape.py`, kept with the other sound tools on
  the user's computer). Seven words were done so on 25 December 2026. The recordings never go on the site.
- **A word that loses its last vowel** (*akne* heard as "akn"): the voice drops an unstressed final *e*, mostly after n, m or ċ, and
  sometimes a stressed à or ò. An apostrophe after the vowel (*akne'*) or an h with its breath cut off (*akneh*) usually brings it back.
  The user heard and approved 16 such words on 25 and 26 December 2026. *Ġene* also needed its first *e* stretched.
- **Words in -ite** need a long stressed i ("ar-trijte"): the spelling *artrijte'* gives it. The user approved 12 of them on 25 and
  26 December 2026; *sinusite* and *meninġite* were right already.
- **A stressed -è can be lost too** (*kafè* heard as "kaf", the user, 31 December 2026; *kanapè*, *parkè* and *rosè* the same): it comes back when the
  word is written with an h ("kafeh") and the breath after the vowel is cut off. The user approved these by ear, and asked for the e of *kafè* to be a little
  longer. Seven in -ù had the same fault: the h was right for *tabù*, *tribù* and *tirabuxù*, and an apostrophe ("virtu'") for *virtù*, *skjavitù*,
  *servitù* and *bambù*. Listen to the end of every new word in -è or -ù.
- **A g before e or i said as ġ** (*gilda* heard as "ġilda", the user, 31 December 2026): the voice did this in about half of the 118 places.
  The cure is a hard g copied from another of its own words (*girwiel*, *tgerrem*) and joined to the word's vowel, which needs neither the
  paid voice nor the user's computer. A speech-recognition model checks the result. The user approved 31 by ear (31 December 2026); 37 more
  made the same way went live on the model's check alone. *Ixxengel*, *mxengel* and *ringiela* were right already.
- **An unstressed -ola needs a quick o** ("not doola, dola", the user, 31 December 2026): the voice makes the o of *girandola* or *virgola* too long.
  Taking whole pitch periods out of the o, down to 70 to 90 ms, fixes it; the user approved all 37 such words they heard, others such as
  *debboli*, *idolu* and *partikola* included. 21 more in -oli and -olu were shortened the same way without their ear. A stressed one
  (*skola*, *pistola*, *stola*, *kazzola*, *fażola*, *mazzola*, *aċċola*) is right as she says it, and so are *gabirjola* and *nannakola*.
- **A g at the end of a word can turn into ġ too** (*lag*, *illoggja*), with the same cure. A double g at the end (*magg*, *plagg*)
  must sound harsher than a single one, and still be a g: a kk ending was wrong. The user chose the gg of *aggressur*, and asked for the end
  to last a little longer.
- **Some short words stress their last a** (*liba* heard as "lijba", the user, 31 December 2026: "as if it had an accented a"): the voice stresses
  and drags the first vowel instead. The user approved five by ear: *liba* (written *libà'*, with about 30 ms taken out of the i), *wita* (written *wità*),
  and *xaba*, *ħala* and *safa*, made from the old recordings without the paid voice: a shorter, quieter first a, and a longer last a with its own
  rise in pitch. Between voiced sounds, as in *ħala*, that rise must glide; a jump sounded wrong. *Nida* was the same. The shape of a word doesn't
  say which: *duwa*, *għama*, *għana*, *għata*, *għera*, *ħama*, *ħara*, *mula*, *naqa*, *qila*, *saħa*, *sema*, *xifa* and *żina* are right as the voice says them.
  Ġabra doesn't mark stress, so ask the user.
- **The sounds** are in `public/sounds`, a dozen words to a file, packed by `scripts/build-sounds.mjs`. A new word has no
  button until its sound is made; `scripts/rebuild-dictionary.mjs` renews the list of those.

## Daisy's street: rules that stay

- An event about every 20 seconds, calm, and quiet for the first seconds. Frame-by-frame drawings.
- She never walks off screen or behind the play buttons. Her eyes follow the pointer. Tap the pavement
  to call her; tap her and she stops and purrs.
- Reduced motion keeps her on her step. Transforms only, paused when the tab is hidden.

## The light on the street (live since 2026-12-21)

By Claude, at the user's request, prototyped first and then pushed live on their word. Balconies,
sills and house corners cast shadows that turn with Malta's sun. After dark the lantern, the fanlight and the
lit windows light the wall and the pavement, and the windows go out one by one until about 01:15. The colours
of dawn, day, dusk and night fade into one another over half an hour. No new art: it is all in
`components/street-light.tsx`, and Daisy's shadow follows the sun, or the lantern at night.

## Dizzjunarju word pages · 19 December 2026

The user prefers the flat layout for word pages (Codex's `kitba-flat.html`, now in the archive). Keep the sand header, the meanings and family list, and the link into the dictionary book. They asked whether Codex could illustrate every word in the style of the fountain pen on *kiteb*. **No pictures on word pages for now** (the user, 2026-12-19). The pages are live.

**A search box at the top of every word page** (the user, 2026-12-25), so nobody goes back to the dictionary to look up
the next word: under the logo on a phone, between the logo and the buttons from 760 px. Suggestions and Enter go straight
to a word's page; only a search that finds nothing goes to the dictionary. The word list loads when the box is
first used (`components/dizzjunarju/WordSearch.tsx`, `lib/word-find.ts`). The A–Z pages have it too.

## The Dizzjunarju's thick book · 27 December 2026

The user found the book on `/dizzjunarju` flat, without the feel of a traditional thick dictionary, and sent a photo of one lying closed.
The user approved the new one ("I like it"), and suggested playing the opening only once a visit.

- **Closed**, it lies on the table seen from a corner: cloth boards that stand out past the pages, a rounded spine with gold lines and the
  title, a deep block of page edges, a green ribbon. The green and the cat on the cover stay.
- **It opens** as the reader comes to stand over it, in about 2 seconds. The last frame is the open book itself, with no swap.
- **Once a visit** (per browser tab, `BOOK_OPENED` in `lib/storage.ts`): after that the book is already open, from the first paint.
- **Open**, the page edges show beside and under the pages, and move from right to left as the reader goes through the alphabet.
- It is CSS 3D in `components/dizzjunarju/ThickBook.tsx`, with nothing to download first. Its numbers are rounded because the server draws
  the first picture. If its sizes change, `.dict-wait` in `globals.css` must change with them.

## Dizzjunarju cover direction

The user passed on the red balcony, harbour and gold binding concepts. Keep the existing book green (`#275430`) and Kelmtejn's typography and paper-cut style when exploring alternatives. No replacement has been chosen.

## New in the dictionary

The user approved **01 Index** for the home page, now beneath the games. Live. The brief is
`docs/design/recent-words.md`. Place green underlined serif headwords
directly on sand with small gold diamonds between entries and the part of speech and meaning below.
Keep the rolling row, swipe, keyboard focus and reduced-motion behaviour. **No pause button** (the user had it
removed, 2026-12-21). This is the user's exception to "nothing auto-rotates" and to WCAG's pause rule: the row stops on
hover, focus, touch and reduced motion, so don't add the button back. It shows the five newest words.

## Assets

- `data/source/street-scene/`: the street's source art. `public/media/scene/`: the cut pieces.
- `nano-banana/`: ChatGPT art and the prompts that made it (Daisy views, the style sheet, examples).
- `prototypes/`: the drawings behind Daisy's walk and Nanna, the book cover ideas, and the dictionary filters.
  Finished experiments are in the archive (see 2026-12-21 above).
- `public/annimali/`: animal pictures for the Dizzjunarju.
- `media-kit/`: the profile picture and animation.
- `app/(mt)/prototip/`: prototype pages (`triq`, the street at any hour).
