# Design: creative direction

Since 2026-12-19 **Codex leads creative direction** for Kelmtejn: how the site looks and feels, the
illustrated world, Daisy, motion and new visual ideas. **Claude builds**: it turns approved designs into the
live site, keeps the games and the dictionary, runs the tests and the build, and is the only one that
commits and pushes (a push to `main` deploys). This guide is the design memory both share. When the user
decides something about the look, write it here in the same change.

## How Codex hands work over

- **Design in briefs and prototypes, not in live code.** Write each design as a brief in `docs/design/`
  (`YYYY-MM-DD-name.md`: the goal, what it looks like at 375 px and on desktop, motion, states, what art it
  needs, open questions). Prototypes go in `prototypes/` (standalone HTML) or a page under
  `app/(mt)/prototip/` (noindex, never linked). The user approves; then Claude builds it into the site.
- **Never commit, push, or edit the live components** (`components/`, `app/`, `lib/` outside the prototype
  folders) unless the user asks for that specific change. Never touch `data/`, the games or the dictionary.
- **One agent edits at a time.** The folder is shared with the Claude chats and synced by Google Drive;
  don't edit while another agent is working. Never write `dizzjunarju-review.xlsx`.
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
  uniform radii, fade-up-on-scroll). `PRODUCT.md` predates Għerq and Kobba and is partly out of date.
- **Tokens** are at the top of `app/globals.css`: page sand `--color-bg` #edd2a4, limestone 50–400, ink
  #2e2618 and ink-soft, sea (Sellum), soil (Għerq), tile-correct green (Kelma), luzzu red (Kobba), ochre,
  book green (Dizzjunarju). Use tokens, not new hex values. One font: Bricolage Grotesque.
- **Rules that don't bend:** phone first at 375 px wide; on the home page the play buttons stay above the
  fold at 375×667 and are the focus (motion never sits near them); WCAG 2.2 AA contrast measured in code;
  `prefers-reduced-motion` respected everywhere; touch targets of 44 px or more.

## Daisy

Daisy is the user's own cat and the brand's one character: a brown tabby with a white chest and a purple
collar. On the site she is never named until the user writes about her. The paper-cut street Daisy (lying
on her doorstep) is the master; other scenes reuse her. Drawings of her: `nano-banana/daisy-*.webp`
(front, three-quarter, expressions, parts). A Rive rig of a front-facing Daisy exists
(`prototypes/daisy-rive/`) but was not used: it doesn't match the street's lying paper-cut Daisy.

## The home page today (live)

The wordmark, then a strip of the street (`components/StreetScene.tsx`, through `HomeStreet.tsx`), the
four game cards standing on its pavement, the word of the day, and the way into the Dizzjunarju.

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
- **Trying things out:** `/prototip/triq` shows the home page with a slider for the hour, the whole day in 30
  seconds, and Daisy asleep or awake (`components/StreetLab.tsx`).

## Decisions so far

| Date | Decision |
|---|---|
| 2026-10-17 | The street becomes the home page's hero; cards stand on its pavement (version B). Paper-cut for every scene. Daisy is the brand icon. The user disliked paper "z z z" for sleeping (eyes shut only). |
| 2026-10-17 | Desktop parallax shipped. The user parked panning the street to reveal the cropped church and sun. |
| 2026-12-16 | Time of day shipped. Seasonal decorations (Christmas lights, wreath) dropped "for now". A livelier Daisy shipped instead of a Rive one. |
| 2026-12-16 | Night is a "blue hour", chosen over deep navy (a dark band that clashed with the sand page and outweighed the play buttons) and a lamp-lit amber night. |
| 2026-12-17 | Lit windows must match the day art (no flat yellow blocks); balconies must never be cut off. |
| 2026-12-19 | Six whole-new home pages were prototyped at `/prototip/dar` (a newspaper page, Maltese floor tiles, a dictionary-first page, a café table, a map of Malta, Daisy as host). The user rejected them all: "stick with what I have and develop it further." |
| 2026-12-21 | The user approved the light that falls on the street and had it pushed live. The same day the project was tidied: prototypes that had shipped or been rejected were moved out of it, to a "Kelma archive" folder beside it on the user's computer. A path here that no longer exists is there. |

## Next: Daisy walks the street (not started)

The user wants the street more active: Daisy gets up, walks along the street and things happen, keeping
everything she does now. Claude's draft plan (2026-12-19), for Codex to take over as creative director:

- **Events, mostly with what's already in the scene:** a stroll and a sniff of the plant pots; stalking
  and pouncing at the butterflies (day); creeping up on pigeons that fly off (day); dodging Nanna's drips;
  dozing in a patch of sun; chasing a moth round the lit lantern (night); ears to the bell; grooming and
  yawning between. Reactions to the player's games (a trot or a hop with hearts when a game is finished;
  back to her step to sleep when all are done).
- **Interaction kept:** eyes follow, tap to purr (she stops if walking). Possible new one: tap the pavement
  and she walks there.
- **Art, the big decision:** (A) a paper puppet, a side-view Daisy cut into pieces (head, body, four legs,
  two-part tail) animated in code, which suits the paper-cut style; (B) frame-by-frame drawings, smoother
  but much more art; (C) a new Rive rig.
- **Constraints:** she walks on the doorstep and pavement above the cards, never behind the play buttons;
  on phones she stays in the visible part of the street; calm pacing (one thing every 20–40 s, quiet for
  the first seconds); reduced motion keeps her on her step with occasional pose changes; transforms only,
  paused when the tab is hidden.
- **Open questions for the user:** the art approach; how lively; tap-to-call; may she leave the screen.

## The light on the street (live since 2026-12-21)

By Claude, at the user's request, prototyped first and then pushed live on their word. Balconies,
sills and house corners cast shadows that turn with Malta's sun. After dark the lantern, the fanlight and the
lit windows light the wall and the pavement, and the windows go out one by one until about 01:15. The colours
of dawn, day, dusk and night fade into one another over half an hour. No new art: it is all in
`components/street-light.tsx`, and Daisy's shadow follows the sun, or the lantern at night.

## Assets

- `data/source/street-scene/`: the street's source art. `public/media/scene/`: the cut pieces.
- `nano-banana/`: ChatGPT art and the prompts that made it (Daisy views, the style sheet, examples).
- `prototypes/`: the drawings behind Daisy's walk and Nanna, the book cover ideas, and the dictionary filters.
  Finished experiments are in the archive (see 2026-12-21 above).
- `public/annimali/`: animal pictures for the Dizzjunarju.
- `media-kit/`: the profile picture and animation.
- `app/(mt)/prototip/`: prototype pages (`triq`, the street at any hour).
