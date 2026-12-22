# The Storm (`storm`), gallery round (mockups only)

The Storm (`stormRev` 1, draft PR #703, branch `claude/zen-johnson-22knuq-storm`) upgraded to the bar Joe signed off for the
Retro and Action redesigns (#711, #712). Nothing here is built: no sim, renderer, stage or other `src/` file changed. Open
`index.html` in a browser (works from disk, loads nothing from the network). Each page shows TODAY (the real stage) beside
the mockup at 390 × 844 and 375 × 667; the mockup phones are drawn live. Reduce Motion shows a still; `?t=<s>` or
`window.__freeze(t)` draws every phone at time t; `phone.html?m=<moment>&w=<px>&h=<px>` shows one phone alone.

| Page | What it shows |
| --- | --- |
| `01-play.html` | The start (2.4 s), a lane warning (11.5 s), the strike with a close call (12.0 s), a closing ring (21.5 s), STORM 5's twin lanes (80.2 s) |
| `02-finishes.html` | Win (outlasted the storm, 90 s) and loss (struck down): the moment, the payoff, RUN BANKED |
| `03-reveal.html` | The reveal with its run picture, outlasted and struck down |

Files: `assets/storm.js` (everything drawn: the plain, the storm front, threats, the spark, the HUD, the finishes, the
reveal), `assets/storm.css` (page chrome, the game frame's header, the RUN BANKED card, the reveal screen),
`assets/tokens.css` (a copy of `src/design/tokens.css`, font paths pointed at `assets/fonts/`), `assets/fonts/` (Archivo,
OFL), `today/` (TODAY's frames as WebP).

The mockup moments are hand placed in the game's own 390 × 780 world (60 px top band, six 65 px column lanes, six 120 px row
lanes, spark radius 9, gold cells radius 10, orange sparks radius 8), and every threat is drawn on the shape it collides with
(the bounds rule); the scenery never takes a threat's colours or shapes.

## TODAY

`scripts/joulz-gallery/storm-today.ts` (a copy of #703's `scripts/shots/storm-shots.ts` on Playwright's fake clock, so each
frame lands on a chosen sim tick; run it from a checkout of #703: `bun scripts/joulz-gallery/storm-today.ts
[--out=<dir>]`). It mounts the real `StormStage` and `StormReveal` through #703's `scripts/shots/storm-harness.tsx`, so
TODAY's header is the harness's 52 px stand-in ("THE STORM"), not the game frame. Play and the win: the oracle's run of
`STORM_DEAL[3]` (outlasted, 0 hits, 20 gold, 12 close calls). The loss: the weak bot's run of `STORM_DEAL[5]` (struck down
at 19.3 s). The reveals: those two runs. TODAY's strike frame lands just after the strike (the 20-tick strike is shorter
than the fake clock's drift); the close call shows.

Pictures: `bun scripts/joulz-gallery/storm-gallery.ts [--today=<storm-today output>]` loads `phone.html` for every
moment at both sizes (device scale 2), fails on a page error, a network request or text cut with "…", writes
`screenshots/joulz-games-gallery/storm/<moment>-<w>x<h>.png` (and `today-<moment>-<w>x<h>.png`) and the contact sheet
`screenshots/joulz-games-gallery/storm-sheet.png`. The PNGs were then re-saved with PIL's `optimize` (lossless).

## Against the rules, item by item

- **The world fills the screen down to the controls.** There are no controls (drag anywhere), so the world runs to the
  bottom. At 390 × 844 the 390 × 780 world fills the 390 × 784 play box. At 375 × 667 the world is fitted by height
  (303 × 607) and the plain, the rain, the motes and the storm front carry on into both side strips, the arena's edge
  marked by a faint cyan storm fence with posts (the spark can't pass it); the strips are dimmed a touch so the arena reads.
  Today: the same fit, the strips plain night.
- **The space is alive (Joe's note for this game).** Today the arena is bare night with a faint grid. Upgraded: a storm
  front over the top band (violet cloud lobes that drift, sheet lightning and short forks inside it, never in the arena, a
  warm rim where it meets the plain); a wet slate plain below (slabs with hairline cracks, puddles holding the sky's light
  with rain rings, drifting cloud shadows, a soft fall into shadow at the edges); gold circuit runs along the slab seams
  with current pulsing along them; charge motes rising in the air; rain; the spark lighting the wet ground round it.
  **Faint lane hints**: the slabs sit on the six column lanes (two slabs to a row lane), so the lanes read before they
  light. **The gold cells' glow**: a lit hexagonal cell with the bolt, a soft gold glow and a ring of the life it has left.
  The storm warms as it rises (the front and plain from violet to red by STORM 5, heavier rain).
- **Every telegraph and strike stays the clearest thing on screen.** All the scenery is drawn under every threat, and no
  scenery uses a threat's look (gold hatching, cyan outlines, red). While a lane pattern or a closing ring is on, the storm
  takes the light: the plain dims under a veil and the motes fade, so the warning sits on a quiet ground. Lane warnings:
  lit lanes charge in gold (hatching streaming toward the ground, dashed edges on the exact band, a fuse filling along the
  lane's edge as the strike nears, the charge gathering in the front over each lane, flicker speeding up); safe lanes
  outlined in cyan with chevrons and SAFE. Strikes: every lit lane a near-opaque sheet of lightning, white-hot bolts in the
  core, a cyan edge flash. Closing ring: the doomed ground washed red, the ring a solid glowing band once it closes,
  chevrons pointing in, the gold SAFE pocket. Orange sparks: a lit orb with its trail and the edge arrow before it.
- **A slim HUD with one big main figure.** Seconds survived, big (40 px) and centred on the storm front; hits left as three
  gold bolts on the left (the lost ones grey, the one just lost red); the storm's stage as a chip with five pips on the
  right. The score moves to the game frame's header (secondary), and close calls are told as they happen (a small
  "CLOSE +4") and on the reveal. Today the arena's own HUD band repeats the score and the survived figure under a header.
- **No big banners over play.** Only small juice words: CLOSE +4, +2 GOLD, SAFE. Today's "YOU OUTLASTED IT" and "STRUCK
  DOWN at 19 s" (28–30 px across the arena) become designed finishes with a small word each.
- **A designed in-world WIN and LOSS before RUN BANKED.** Win (90 s): the timer ring runs out, the last lane warning dies
  before it strikes (its charge draining up into the front), the front parts and gold light falls through in shafts; then
  the plain's circuit lights up gold from the spark outward in rings, the spark flares with rays, gold rises off the plain,
  "STORM OUTLASTED" small by the spark; then RUN BANKED (Survived 90.0 s, Gold 20 / 20, Close calls 12, Hits 0 · untouched,
  Score 200). Loss (the third hit): the bolt lands dead on the spark, its lane flares red-white, a white-hot burst with a
  shock ring, a red edge, the last bolt pip red; then the struck lanes scorched, a crater with a hot rim where the spark
  stood, its embers scattered, the front sunk red, "STRUCK DOWN · 19.3 s" small; then RUN BANKED (19.3 s, 5 / 20, 0, 3,
  Score 31). The card is #712's.
- **The reveal's run picture is kept**, upgraded: today's picture (path, gold taken and missed, close calls as cyan rings,
  numbered red hits) and its four big numbers, legend and four parts are all there. The picture is drawn on the game's own
  plain, the path coloured by the storm stage it was run in (pale gold to red), the start ringed and an outlasted run's end
  lit; under it a timeline of the 90 s in its five storm stages with every gold cell, close call and hit on it; the score on
  the reveal meter's gold arc with one verdict line ("Outlasted the storm" / "Struck down"). The picture sizes from the space
  left, so the reveal never scrolls at either size. (The mockup's run paths are made up; the numbers are the TODAY runs'.)
- **No text cut with "…".** Checked by the picture tool on every phone, and by eye on every PNG.
- **Identity.** Black and gold with electricity: the gold spark, gold cells, gold circuit, cyan lightning, the game's own
  red and orange; Archivo. Today's colours (#F2C75C, #4FE3FF, #FF4D5E, #FF7A3C) are kept.

## What would need a new stamp

Nothing: every change is display only (scenery, the HUD's layout, the finishes, the reveal). The finishes hold the submit
while they play, as other games' end cards do. The HUD band stays the world's top 60 px (the storm front is drawn there),
so the arena's shape is unchanged.

## Open questions for Joe

1. **The Joulz category's colour.** The header's dot and tint use gold here, since the category's colour is decided in the
   second half. Swap when it is set.
2. **Close calls in the HUD.** The mockup drops the running count from the HUD (the one big figure rule); close calls show
   as they happen and on the reveal. Keep it that way, or a small count beside the hits?
3. **The timer ring and the big seconds** both tell time (one counting down, one up). Keep both, or drop the ring in this
   game's header?
4. **The storm fence at 375 × 667**: is a marked edge right, or should the arena's edge be invisible with the scene
   running on?
5. **The win finish's length**: the moment and payoff as drawn need about 1.5 s before RUN BANKED. The loss about 1.2 s.
