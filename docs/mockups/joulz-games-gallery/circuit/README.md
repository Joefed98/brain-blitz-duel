# Circuit Duel (`circuit`): gallery rounds 1, 2 and 3 (mockups only)

Mockups of Circuit Duel (draft PR #701, `circuitRev 1`) brought to the bar Joe signed off for the Retro and Action
redesigns (#711, #712). Nothing here is built into the app: open `index.html` in a browser (it works from `file://`,
nothing loads from the network). Every page shows **TODAY beside the mockup** at 390 × 844 and 375 × 667.

**Both sides show the same run on the same board.** TODAY is the real stage (`CircuitStage`, Normal, deal
`CIRCUIT_DEALS.normal[11]` = 1583049006) playing the great bot's run (198, no burn-outs) and the average bot's (38, three
burn-outs). The mockups draw `assets/data.js`: those two runs replayed through the real sim (`replayCircuitRun`,
`circuitTraceOf`), every 2 ticks round each moment. So the board, the pulse, the route ahead and every count in a mockup
are TODAY's at that moment; only the look and layout change.

| Page | What it shows |
| --- | --- |
| `01-play.html` | Live play (tick 2,400, 61 fresh tiles), overdrive held (tick 300) and the first burn-out (tick 858) |
| `02-finishes.html` | The WIN (still live at the buzzer) and the LOSS (the last spark burnt out): moment, payoff, RUN BANKED, and both playing whole |
| `03-reveal.html` | The reveal's run picture for the win run and the loss run |
| `render.html` | One phone filling the window (`?s=<scene>&w=&h=&t=`), for the pictures |

Shared drawing is `assets/cd.js` (the board, HUD, pad, finishes, run picture; game art in code, no images) and
`assets/cd.css` (chrome on `--jz-*` tokens, `assets/tokens.css` copied from #712 with Archivo). `window.__freeze(t)` draws
every phone at time t; Reduce Motion shows each scene's still.

Pictures: `screenshots/joulz-games-gallery/circuit/<nn-moment>-<375|390>.png` (device pixel ratio 2) and the contact
sheet `screenshots/joulz-games-gallery/circuit-sheet.png` (every moment, TODAY beside the mockup, both sizes). TODAY's
frames are `today/today-<moment>-<375|390>.png`.

Scripts (in `scripts/joulz-gallery/`):

- `circuit-today.ts`: TODAY from the real stage through `scripts/shots/circuit-harness.tsx` (needs the game branch, a
  Vite dev server it starts itself). It extends `scripts/shots/circuit-shots.ts`: more moments, and overdrive pressed on
  the OVERDRIVE bar's own touch area on the bot's exact ticks (the stage sends the bar's state each tick, so a bot's
  overdrive events in the dev audit log were undone at once and the "great" run burnt out; with the presses on the bar,
  the run on screen is the run the server scores, 61 fresh tiles at 40 s as in the sim).
- `circuit-data.ts`: writes `assets/data.js` from the same runs.
- `circuit-gallery.ts [--root=<dir>] [--check]`: the mockup PNGs and the sheet; fails on a console or page error, a
  network request, text under 10 px, text cut with "…" or any wire outside its tile (it passes).
- `circuit-wires.ts [--root=<dir>]`: round 3's containment test on its own (circuit-gallery.ts runs it too).

## Round 3 (Joe's notes, 14 Dec 2026)

Round 2's look stays (copper on raised panels, dim until live, gold glow, join sparks, the tall tiles, the slim strip).
Two fixes; every picture and the sheet are redrawn. Display only: no new stamp.

### 1. Every wire sits inside its own tile

Round 2 drew each wire with round line caps, so every end bulged half a wire's width past its tile's edge: into the
next tile, and past the board's edge on the top row and both side columns (the reveal's copper did the same). Now:

- **One wire geometry** (`CD.wireLines` in `assets/cd.js`): every wire is a list of points in its tile's own frame. Each
  end lands **exactly on the middle of a tile edge**; a straight is the line between two; a corner is a quarter ellipse
  round the tile corner its two ends share (radii half the tile's width and height), sampled in 64 steps, its first and
  last steps running straight out of the edge so the wire leaves the edge square. Everything that follows a wire uses
  it: the cable (groove, edge, body, glow, light), the terminals, the route preview, the win's surge and bolts, the
  reveal's run picture, and the pulse (whose stored position is the same curve scaled, so it rides the wire exactly).
- **Square ends.** Every wire stroke ends butt (flat) on the edge, so nothing runs past it. The groove, the widest
  stroke (0.32 of the tile's narrow side), stays inside the tightest bend of every corner.
- **Terminals on the edge.** The copper plate at each wire end now sits flush on the edge's middle, the groove's width
  across, drawn over the wire's end, so where a tile's wire starts and ends is unmistakable (round 2's sat 3.5 px in,
  hidden under the groove).
- **A wire caught turning** (0.1 s) turns inside its tile's unit square and is clipped to its tile.
- **The reveal's margin** is 14 px (was 8), so the numbered source sockets on the board's edge are never cut.

**The containment test** (`scripts/joulz-gallery/circuit-wires.ts`, run by `circuit-gallery.ts` in both modes): every
wire shape (the six two-sided tiles and the cross) at 13 tile sizes (the board's 62.3 × 76.8 tiles at 390 × 844 and
59.8 × 60.6 at 375 × 667, and square run-picture cells of 30–80 px):

1. *Geometry*: each wire sampled finely (117,000 cross-sections); at every sample the stroke's cross-section at each
   width a wire is drawn with (the cable's groove, the surge, the run picture, the route preview) lies inside the tile's
   rectangle (to 0.01 px), and each end lies on the middle of an edge the tile names, within 0.5 px, each edge once.
2. *Pixels*: the real drawing functions (`CD.tileWire`, also mid-turn; `CD.routeWire`; `CD.surgeWire`; `CD.runWire`)
   painted alone at device pixel ratio 2 with every shadow switched off (the soft glow halo may spill; the wire and its
   core may not): no device pixel lying wholly outside the tile is painted (about 20 million looked at).
3. *The pulse*: every stored pulse position in both runs (332 at the two board sizes) lies inside its tile and within
   0.5 px of its wire.

It passes. It also fails as it should: with round 2's round caps put back it reports every shape at every size.
I looked at every picture's top row and side columns as well: every wire stops on the edge.

### 2. The win's lightning: two options

Round 2's thin white scribbles from the pulse to the board's four corners (and the pulse's own thin arcs during the
finish) are gone in both.

- **Option A, bolts** (`04a-win-moment-bolts`, `05a-win-payoff-bolts`): a BOLD gold-white bolt (a white core, a gold
  body, a wide gold glow) follows the live path: in the moment it traces back from the pulse along the lit wire (to the
  end of the live wire in 0.9 s), jagged a little off it, forking off at the joins it passes (each fork tapering, with a
  sub-fork); in the payoff the whole live wire crackles with it, re-struck 12 times a second, forking at most joins,
  until RUN BANKED.
- **Option B, no bolts** (`04b-win-moment-calm`, `05b-win-payoff-calm`): no lightning. The white-gold light runs back
  along the lit wire (round 2's surge), the board's frame lights, then every wire turns gold from the pulse outwards;
  STILL LIVE is larger (20 px) on a dark plate with a gold edge and carries the win with the gold board and the gold
  CIRCUIT HELD strip.

In both, STILL LIVE sits above or below the pulse, whichever covers less of the live wire.

**Recommendation: option B.** The gold board is the payoff, and bolts over it fight it: in A's payoff the bolt is gold
on gold and reads as clutter over the very wire it follows, and in the moment it hides the copper-to-gold wire the round
2 look is built on. B keeps one idea (the wire you kept alive is the lightning), reads at a glance on both sizes, costs
nothing per frame, and leaves STILL LIVE as the one word. If Joe wants a single beat of lightning, A's trace in the
moment only (0.9 s, then B's payoff) is the variant to try.

The sheet shows both options as labelled rows (A then B, moment and payoff, both sizes); `02-finishes.html` plays them
side by side and holds each beat.

### Open questions for Joe (round 3)

1. **The win**: B as recommended, A, or A's moment with B's payoff?
2. **Terminals**: the flush copper plates at each wire end: right weight, or lighter?

## Round 2 (Joe's notes, 14 Dec 2026)

Round 1's pages, pictures and sheet are redrawn in place; the TODAY frames are unchanged. Everything below is display and
layout only: no new stamp.

### 1. Wire look: raised panels with copper wire

Today's thin grey pipes read like a diagram. Now every tile is a **raised dark panel** (a face lit from above, a light top
and left bevel, a dark bottom and right one, a shadow under it, 2.5 px gaps to the tray) with a **copper wire set into a
groove** (the groove's dark cut and lower lip, the wire's dark edge, its body, the light along its top; copper terminals
where it meets the panel's edge; a cross still bridges).

- **Copper is dim** (a dull brown with a faint sheen) until the pulse has run through it.
- **Live wire glows gold** and lights its panel from inside, so the live path is the one bright line on the board.
- **A small spark** (a white star in a gold glow, flickering) sits where two live tiles join: their wires meet at the
  shared edge and both are still live.
- **Spent wire** cools from gold to amber as its 4 s fuse runs down and flickers in its last 30 %; the corner fuse ring
  turns red then. A spent tile's join sparks go out a moment before the tile is replaced.
- **A newly laid tile** flashes white, then settles to copper.
- **The tile ahead** has a gold-faced panel and gold corner brackets; the **route preview** is a dashed light over the
  next two tiles; the red ring still marks where the route would burn out.
- **Burn-outs** blow their panel red (flare, cracks, sparks, smoke); **overdrive** lights the tray's frame gold and
  whitens the pulse. All read on the new panels.
- Applied everywhere the board appears: live play, overdrive, burn-outs, both finishes and the reveal's run picture
  (the same panels and dim copper, the run lit over it, sparks at the joins of the wire still live at the end).

### 2. Space: the board takes the height, overdrive is a slim strip

The board keeps its 6 × 8 grid. The width is the limit for a tile (6 across with 8 px margins), so square tiles could not
grow; the extra height goes into **taller tiles**. The board runs full width from 4 px under the HUD to 14 px above the
strip (room for a source socket on the bottom edge); **nothing is left over** (if a screen ever gave less height than width, the code keeps square tiles and centres
the board). A corner wire on a tall tile is a quarter ellipse, and the pulse's position is scaled the same way, so it
stays on its wire.

| | 390 × 844 round 1 | 390 × 844 round 2 | 375 × 667 round 1 | 375 × 667 round 2 |
| --- | --- | --- | --- | --- |
| Tile (w × h) | 62.3 × 62.3 | 62.3 × 76.8 | 59.8 × 59.8 | 59.8 × 60.6 |
| Board (w × h) | 374 × 499 | 374 × 614 | 359 × 479 | 359 × 485 |
| OVERDRIVE (h) | 171 (a pad) | 52 (a strip) | 52 | 44 |

The **OVERDRIVE strip** is one row: a bolt and HOLD FOR OVERDRIVE (17 / 16 px) on the left, the speed ("1.5 tiles/s")
on the right, the speed meter a 3 px segmented line along its foot. Pressed it is gold metal with crackle (OVERDRIVE
1.9×); the finishes use it for CIRCUIT HELD and NO POWER. The round 1 chevron rail is gone with the tall pad.

### 3. Finishes, redrawn

The same beats as round 1, in the new look and layout:

- **WIN, CIRCUIT HELD:** STILL LIVE by the pulse held white-hot, rings out of it, the light running back along the live
  route; then power spreads from the pulse, turning every copper wire gold with sparks at every join and arcs to the
  board's corners; the strip turns gold (CIRCUIT HELD · 75 s live · no burn-outs); then RUN BANKED.
- **LOSS, the last spark:** LAST SPARK by the blown panel; then the power dies across the board from it, the copper
  going to dark ash wire by wire with embers, the word turning to CIRCUIT DEAD, the strip dark (NO POWER); then RUN
  BANKED.

`circuit-gallery.ts --check` passes: no console or page errors, no network, no text under 10 px, nothing cut with "…".

### Open questions for Joe (round 2)

1. **Taller tiles** on 390 × 844 (62 × 77): happy with the panels being taller than wide, or would you rather square
   tiles (62 × 62) with the board centred and the spare 120 px given to the HUD or a gap?
2. **Copper tone:** dim enough to keep the gold path the obvious one, or darker still?
3. **Join sparks:** on every live join (as drawn), or only the newest few by the pulse?
4. **The strip's speed text** ("1.5 tiles/s"): keep, or the label alone?

## Round 1: what changed, against the rules

1. **The world fills the screen down to the controls.** Today the stage scales its fixed 384 × 640 world to fit: on
   390 × 844 about 150 px of black is left under the OVERDRIVE bar; on 375 × 667 the world shrinks to 92 % with bands
   either side. Now: the game header, a slim HUD strip (58 / 48 px), the 6 × 8 board edge to edge (8 px margins, square
   tiles of 62 / 60 px, were 61 / 55), and the OVERDRIVE pad takes every pixel from 10 px under the board to the home
   bar's clearance (171 px tall on 390 × 844, 52 px on 375 × 667). On the tall pad a rail of chevrons runs at the pulse's
   speed and a meter fills to it, so the space shows what holding it does. The PCB backdrop runs to every edge.
2. **Clear item readability.** Wires are cables in etched channels with solder pads at the tile edges; crosses bridge.
   Used wire glows hot gold and cools as its fuse runs down, with a small fuse ring in the tile's corner (red in the
   last 30 %) so the replacement is never a surprise. The tile ahead has gold corner brackets, the next two tiles a
   dashed light, a red ring marks where the route would burn out, the pulse is a white-hot spark with arcs, a new tile
   flashes white as it is laid, the waiting source is a gold socket with its countdown as a ring.
3. **A slim HUD with ONE big main figure: fresh tiles** (38 px; sparks as three bolts and the streak small). Why fresh
   tiles over the score: it is the Wire run, 120 of the 200, the number each tap moves and the one the reveal leads with;
   the score is already in the game header (shown once), and the other three parts only settle at the end.
4. **No big banners over play.** Today's 300 × 64 BURNT OUT · 2 LEFT and CIRCUIT DEAD boxes and the 260 × 56 STILL LIVE
   AT THE BUZZER box over the board are gone. A burn-out is now the tile itself (red flare, cracks, sparks, smoke), a
   small red BURNT OUT by it, the lost bolt cracking in the HUD and a thin red edge. Small juice words only: +1, STREAK
   16, BURNT OUT, STILL LIVE, LAST SPARK, CIRCUIT DEAD (15–17 px, by the action).
5. **A designed in-world WIN and LOSS before RUN BANKED** (#712's three beats).
   - WIN, still live at the buzzer: the pulse holds white-hot, rings roll out, a light runs back along the lit route, the
     frame lights gold, STILL LIVE by it. Payoff: power spreads from the pulse to every wire on the board, arcs jump to
     the corners, the fresh-tiles figure grows, the pad turns gold (CIRCUIT HELD · 75 s live · no burn-outs). Then the
     board dims under RUN BANKED: fresh tiles, best streak, overdrive tiles, sparks kept, score.
   - LOSS, the last spark burnt out: the tile blows (red burst, cracks, sparks, smoke), the last bolt cracks, LAST SPARK
     by it. Payoff: the power dies across the board from that tile, wire by wire to dark with a few embers, the word
     becomes CIRCUIT DEAD and the pad goes dark (NO POWER). Then RUN BANKED on the dark board.
6. **The reveal's run picture is kept** and brought to the bar: the board full width (366 / 351 px, today capped at 300),
   four big numbers above it with fresh tiles the main one, the run in the game's own art on the final board (fresh gold,
   overdrive white-hot, loops cyan), sources numbered 1, 2, 3 in order, a small arrow showing the way it ran in tiles it
   crossed once, each burn-out a red tile with a cross, the pulse where a live run ended; the stored score top right; on
   390 × 844 the four parts and practice's Back and Play again, on 375 × 667 the parts fold away so nothing scrolls.
7. **No text cut with "…"**: checked by `circuit-gallery.ts` on every picture and page (and nothing under 10 px).
8. **The look is kept:** black and gold, electricity. The same board, tiles, gold live wire, gold pulse, gold pad and
   lightning bolts for sparks as today, upgraded (materials, light, arcs), not re-skinned.

## Round 1: what would need a new stamp

Nothing. Every change is display, layout or input mapping: the sim, its board, timings, sources, scoring and deal are
unchanged. The board drawn larger and the pad moved outside the 384 × 640 world mean the stage maps taps to cells and
to the pad through the new layout, and the finishes hold the submit while they play (about 3 s, as the action games'
end cards). New sound slots for Joe: `circuit.stillLive`, `circuit.powerUp`, `circuit.lastSpark`, `circuit.powerDown`.

## Round 1: open questions for Joe

1. **The tall pad.** On 390 × 844 the OVERDRIVE pad is 171 px tall (it takes all the height the square board leaves).
   Keep it that tall with the speed rail, or give some of it to a taller HUD or a larger gap?
2. **The main figure** is fresh tiles. Or would you rather the score be the big figure (and leave the header without it)?
3. **The header score** counts live (sparks kept included until one is lost). Keep, or show it only at the end?
4. **The fuse ring** on used tiles (the time until a tile is replaced): helpful, or one thing too many?
5. **The finishes' words:** STILL LIVE / CIRCUIT HELD for the win, LAST SPARK / CIRCUIT DEAD / NO POWER for the loss.
6. **The reveal's arrows** show the run's direction only where it crossed a tile once (a full run loops over most of
   the board). Worth keeping?
7. The game's category and colour (from #701) are still open: the mockups use gold and "Joulz · Round 6 of 6".
