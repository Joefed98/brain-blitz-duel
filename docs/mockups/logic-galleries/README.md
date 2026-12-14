# Logic galleries (mockups only, December 2026)

**Signed off by Joe, 14 Dec 2026.** All fourteen games are approved as drawn: round 3 for Lamplighter, Loopline,
Minefield, Shikaku and Mosaic, and round 2 for the other nine. Mosaic keeps square tiles. This draft PR stays open as
the build reference.

These are phone mockups of Joe’s agreed picks for the fourteen Logic games. **Mockups only**: nothing under `src/` or
`supabase/` changes, `bun.lock` is untouched, no stamp is dealt, and this branch is never merged.

Open `index.html` for the whole picture list. Every other page is one phone screen:

- `<game>.html?s=easy|normal|hard|expert|win|loss|…` draws one state. Add `&t=<seconds>` to freeze a frame of the
  finish.
- `compare.html?g=<game>` puts today’s Normal frame beside the proposal’s Normal frame. Today’s frame is cut from the
  logic sheet of the Dec 2026 screenshot audit, PR 704, and kept in `assets/today/`.

The pictures are in `screenshots/logic-galleries/`, each taken at 375×667 and 390×844 (2×). Files ending
`-strip.png` are frame strips, with each frame’s time printed under it.

## Round 3 (Joe’s review of round 2)

**Signed off as round 2 drew them, and not changed:** Colour Flood, Tents and Trees, Island Link, Regions, Trail,
Polypotions, Safe Cracker, Hanoi and Box Six (Killer Sudoku).

Round 3 lives in `round-3/`. It started as an exact copy of round 2, and only five pages changed. The pages open the
same way as round 2’s (`<game>.html?s=…`, `pair.html`, `sheet.html`).

The pictures are in `screenshots/logic-galleries/round-3/`, for the five changed games only. Each game has today
beside round 3 at Easy, Normal and Expert, plus a win and a loss, at both sizes, plus `<game>-gallery.png`.

| Game | Round 3 | New stamp? |
|---|---|---|
| Lamplighter | Back on today’s dark floor: unlit squares stay near-black with today’s faint outline. Where a lamp reaches, the light is crisp and bright, so lit and unlit can’t be confused. Walls are raised charcoal blocks with a white edge and a shadow. Round 2’s wood, gold bulbs and finishes are kept. | No |
| Loopline | The neon wire is kept. The board grows into the free space: squares up to 1.3× taller than wide and minimal side padding. It fills about 72% of the height at 390×844 and 93% at 375×667 (round 2: 55% and 71%). | No |
| Minefield | The board reaches down to about 8 px above Reveal / Flag at every level, with squares up to 1.25× taller than wide. Reveal and Flag are unchanged. | No |
| Shikaku | A landscape board is turned the long way up when that gives bigger squares. Only Easy turns: 10×7 shows as 7 wide × 10 tall, the same puzzle turned 90° (display only). Easy now fills 78% of the height at 390×844 (round 2: 39%). | No |
| Mosaic | The tiles are as big as the width allows: a row-clue gutter only as wide as its clues, trimmed margins, and clue numbers up to 22 px. | No |

**Centring.** `round-3/src/shoot.mjs` now also measures where each board’s drawing sits between the header rows and
the controls. It fails any board at Easy, Normal or Expert with more than 16 px more room below than above (sitting
high). All fourteen Easy boards pass, so none sits high. Safe Cracker’s Easy at 390×844 sits 20 px low; it is
signed off, so it is listed as a note and left alone.

Shikaku and Mosaic were centred in round 2 too. They read as high because they were small next to today’s low board.

**For Joe:**

- Mosaic’s Easy (5×5) and Normal (8×8) boards are square and already as wide as the screen: they fill about 56% of
  the height at 390×844 and 75% at 375×667, centred. **Joe’s decision: Mosaic keeps square tiles** (no taller tiles).
- Lamplighter’s Easy board (9×6) is likewise limited by the width: small, but centred.
- Loopline’s and Minefield’s squares are now slightly taller than wide.

## Round 2 (Joe’s review of round 1)

Round 2 lives in `round-2/`, next to round 1, which is left as it was. The rules Joe added for every game:

- **Start from today’s game and upgrade it.** Keep its palette, objects and identity, and improve the lighting, size,
  space, clarity and finishes. Change a game fundamentally only where that was agreed.
- **The teal Logic gradient sits behind every board** (today’s puzzle stage: `--category-logic` over navy).
- **No figure is shown twice.** Each number appears in one place only: a chip, the banner or the result strip.
- **Boards are centred and fill the width.** `round-2/src/shoot.mjs` fails a board narrower than the screen less
  40 px unless it fills the height.

How to look at it:

- `round-2/<game>.html?s=easy|normal|expert|win|loss` draws one phone screen.
- `round-2/pair.html?g=<game>&s=<state>&w=390&h=844` puts today, cut from the PR 704 audit, beside the upgrade. Win
  and loss pair with today’s Normal, because today has no finish.
- `round-2/sheet.html?g=<game>` is the gallery: today’s Easy, Normal and Expert on the left, the upgrade’s five
  states on the right.

Pictures are in `screenshots/logic-galleries/round-2/`:

- `<game>-<easy|normal|expert|win|loss>-<375x667|390x844>.png`, ten per game: today on the left, the upgrade beside it.
- `<game>-gallery.png`, one per game.

### What changed per game, and the stamps

| Game | Round 2 | New stamp? |
|---|---|---|
| Shikaku | Back on today’s pale grid, filling the width, with today’s numbers. Placed rectangles sit on it as cards, with the size shown once. Win: the cards turn gold. Loss: the gaps are outlined in red dashes. | No |
| Colour Flood | A hybrid of today’s six paints and round 1’s pills: glossy, wet shine, touching pills joined into patches, paint running in from the pool, today’s ball pots. Cells are 34–44 px, 10 wide, growing taller. | **Yes**, as round 1: 10-wide boards |
| Mosaic | Today’s green. Filled tiles stand up glossy with a hard shadow; empty ones are flat sunken cream wells; a crossed-out tile has a bold red ×. The board grows instead of the cells shrinking. | No |
| Lamplighter | Today’s dark room, lamp warmth and bulb, with three obvious states: raised near-black walls, sunken slate unlit floor, warm lit floor. The light is crisp, never blurred or solid yellow. | No |
| Tents and Trees | As round 1. | No |
| Island Link | The board grows to the width. A deep, lit sea with shallows, foam and slowly swaying wave crests. Win: bigger gold Joulz cars caught mid-crossing on the bridges. | No |
| Loopline | As round 1, the board grown to the width. | No |
| Regions | As round 1, cleaner, the board grown to the width. | **Yes**, option A: every region size given at least once |
| Trail | As round 1, the board grown a little. Unvisited squares are dim basalt stones, not flat grey. | No |
| Polypotions | As round 1. | No |
| Safe Cracker | As round 1. The clue card grows up into the spare height, so clues are 15–24 px (round 1: 15 px). | No |
| Minefield | Today’s cream tiles, upgraded (no grass). Today’s rule is kept: a hit costs 5, leaves a crater and play goes on. Loss: at the buzzer every mine is shown, right flags ringed gold and wrong ones struck through. There is a big Reveal / Flag toggle and the board fills the space. | No |
| Hanoi | As round 1: option A, 4 posts. | **Yes**: scattered start, gold target post, 4 posts |
| Box Six | **Killer Sudoku, confirmed by Joe** (not retired). Round 1’s Killer polished: darker cage dashes, bigger sums on tabs, and a pad of 1–6 only with counts left. | **Yes**: new rules (cages, solver, grader, help) |

Four new stamps in round 2: Colour Flood, Regions, Hanoi and Box Six. Minefield keeps today’s rule, so it needs none.
The build costs are as in round 1’s table below, except Box Six: it is now the Killer at **L**, and the restyle is
dropped.

Notes for Joe:

- Today’s side of each pair is cut from the audit’s contact sheet, so it is softer than the upgrade.
- Box Six’s cage puzzles and Minefield’s boards are seeded mockups. They are not proved to have one solution, or to
  clear without guessing.

## Round 1

### Rules every game keeps

- **The board is centred.** It sits vertically between the header and goal line (and the info row, where a game has
  one) and the controls. It grows up and down round that centre with the level. Today’s Easy boards sit low, with
  300–420 px empty above them.
- **Same rows at every level.** A game’s rows above and below the board are the same at every level, so the board’s
  centre never moves.
- **Number pads hold only the digits the deal uses.** For example, Regions shows only the region sizes in the deal.
- **Lit, physical materials** inside the board: card, paint, ceramic, stone, canvas, wood, neon, glass and steel. The
  tokens are copied from `src/design/tokens.css` (dark), and the font is Archivo.
- **No text is cut with “…”.** Text shrinks to fit, never under 10 px, or takes two lines.
- **A win and a loss finish for every game, played on the board itself.** A result strip then replaces the controls.
- **`src/shoot.mjs` checks every page at both sizes.** It fails on any console error, any network request, text under
  10 px, text cut with an ellipsis, or anything drawn past the screen’s edge.

### The picks, the new stamps and the build cost

Cost is in build sessions (one session is roughly one PR with its checks and review pictures):

- **S**: about half a session, display only.
- **M**: about one session.
- **L**: two or more sessions, because the game needs a new stamp (deal, grader or level data, checks with legacy
  fixtures, `practice-stamps.ts`, intro still).

All costs assume the shared frame comes first (the centred board and fit-to-text goal line). That frame is about one
session, shared by all fourteen games.

| # | Game | Joe’s pick, as drawn | New stamp? | Cost |
|---|---|---|---|---|
| 1 | Shikaku | **Card look.** A felt card table in a wooden rail, the numbers as poker chips. Each rectangle you draw is laid as a playing card, with its size as the card’s index and a trim colour no touching card shares. Win: the cards lift gold in a ripple, “Table cleared”. Loss: the missing cards show as red dashed outlines. | No | M |
| 2 | Colour Flood | **Liquid look.** Glossy paint pools with rounded joins, and the colour buttons drawn as paint drops. Cells are 34 px or more, so the board is 10 wide at every level and grows taller (10×10, 10×14, 10×17, 10×24 with stones). Where the rows don’t fit (Expert at both sizes; Normal and Hard at 375×667), the board is a window that follows the flood’s edge, with a rail at the side. Win: the last colour pours across the board in a wave. Loss: the dry pools drain. | **Yes**: 10-wide boards in place of 14×14, 12×17 and 14×24. Par and spare moves need re-measuring. | L |
| 3 | Mosaic | **The board grows instead of the cells shrinking.** Ceramic tiles in a wooden frame, at least 32 px at 390×844 and about 29 px at 375×667 Expert (25 px today). A crossed-out tile has a bold brick-red ×. Win: the hidden picture fills in full colour. Loss: wrong tiles are ringed and the true picture shows faintly. | No; the puzzle sizes are unchanged. The pictures need a bank of recognisable images if the win is to name one (“A house!”). | M |
| 4 | Lamplighter | **Three states you can’t mix up:** dark basalt walls with white numbers, pale grey-blue unlit floor, and gold lit floor. Edges are hard, rays are thin lines, and there is no blur anywhere. A key above the board names the three states at every level. Clashing lamps turn red with a dashed red line between them. Win: the lamps flare and the rays run out. Loss: the dark squares are outlined. | No | M |
| 5 | Tents and Trees | **Campsite.** A mown, striped field, pines, canvas tents with guy lines, and wooden signposts that turn gold when met (“?” on Hard and Expert). The grass mark is a mown patch with a tuft. Win: dusk falls and each tent’s lantern lights. Loss: red rings and missing-tent outlines. | No | M |
| 6 | Island Link | **Sea and sand islands with wooden plank bridges.** Each island’s number counts down the bridges it still needs and turns gold at 0. Win: gold cars with the Joulz bolt on the roof drive over the bridges (no boats). Loss: islands still short ring red. | No | M |
| 7 | Loopline | **Neon wire** on a dark board, with studs at the dots. Clues turn gold when met and red when over. The board grows with the level (5×5 → 8×8). Win: a current runs once round the loop. Loss: the broken ends spark red. | No | M |
| 8 | Regions | **Option A: every region size in the solution is given as a starting number at least once** (today some sizes are missing), shown by the “Sizes given” row. The pad holds only the sizes used. Lit tiles, a colour per number, a gold edge on a right-size region, and the board grows with the level. | **Yes**: the deal must keep a given of every size (generator filter, uniqueness re-proved, bands re-measured). | L |
| 9 | Trail | **A glowing path from 1 to 36** over stepping stones, with fixed numbers gold-edged and the path’s end pulsing. Win: the glow runs 1 → 36. Loss: the break is shown with the right route faint. | No | M |
| 10 | Polypotions | **Glass flasks** on wooden shelves: liquid with a meniscus and glow, a symbol on each colour, a cork on a finished flask. Expert shows only each flask’s top colour. Win: every flask corks and glows. Loss: out of pours, mixed flasks cloud over. | No | M |
| 11 | Safe Cracker | **3D vault door** with bolts, hinges, locking pins and a spoked wheel; drum dials; tries as lamps; clues on a paper card. The Expert dial strip is fixed: all six drums sit in one row and shrink with the door, inside the screen at both sizes. Win: the door swings open on gold. Loss: the lamps go red and the drums roll to the code. | No | M |
| 12 | Minefield | **The board fills today’s ~227 px empty strip.** Easy cells are about 45 px, and the counters ride in the goal line, not in a row of their own. A 60 px full-width Reveal / Flag switch. Turf tiles, dug earth, pennant flags. Win: the flags turn gold. Loss: the mine bursts and the rest appear. | No | S |
| 13 | Hanoi | **Option A: scattered starting rings and a gold target post** (gold rod and base), with no ring on the gold post at the start. Today 2 of 7 to 8 of 12 rings already sit on it. | **Yes**, and it **needs 4 posts at every level** (see below). | L |
| 14 | Box Six | **Today’s 6×6 sudoku restyled** (lit tiles, the board centred and larger, pad 1–6 with counts left) **beside a Killer Sudoku version.** The Killer version has dashed cages with sums, the selected cage in teal and its running sum shown. Its givens are 8, 3, 1 and 0 by level. **Joe decides: Killer Sudoku, or retire Box Six.** | Restyle: no. Killer: **yes**, as new rules (cage generator, uniqueness solver, grader, help text). | Restyle M; Killer L |

### Things to know before building

- **Hanoi option A needs 4 posts.** A start with nothing on the gold post can’t be solved in a playable number of
  moves on 3 posts. A full search over every start gives these fewest-move ranges:

  | Posts, rings | Fewest moves from a start with nothing on gold |
  |---|---|
  | 3 posts, 9 rings | 256–511 |
  | 3 posts, 10 rings | 512–1,023 |
  | 3 posts, 12 rings | 2,048–4,095 |
  | 4 posts, 7 / 9 / 10 / 12 rings | 13–25 / 21–41 / 25–49 / 41–81 |

  The mockups use 4 posts everywhere: Easy 7 rings (par 21), Normal 9 (par 33), Hard 10 (par 41) and Expert 12
  (par 60). Today Hard and Expert use 3 posts.
- **Colour Flood’s 34 px rule changes the boards.** At 14 wide a 34 px cell does not fit a phone’s width, so the
  mockup keeps 10 columns and makes the boards taller. That is a new deal, so it needs a new stamp.
- **Minefield’s loss is drawn as a mine ending the round.** In today’s game a hit costs 5 and play goes on. Joe should
  say which he wants the loss finish to show.
- **The boards are not real deals.** They are seeded drawings and were not checked for a unique answer:
  - Polypotions deals were not proved solvable within the pours.
  - Minefield boards were not checked as no-guess.
  - Safe Cracker clues fit the chosen codes, but the code was not checked as the only answer.
- **The figures in the result strips are illustrative**, not computed by the scoring. That includes the points
  (+186 and so on) and the card and move counts.

## Rebuilding

Run these from the repository root:

```bash
node docs/mockups/logic-galleries/src/build.mjs
```

```bash
NODE_PATH=$(npm root -g) node docs/mockups/logic-galleries/src/shoot.mjs
```

```bash
node docs/mockups/logic-galleries/src/index.mjs
```

`shoot.mjs [filter]` serves this folder locally and takes every picture in `src/shots/<game>.mjs` at both sizes.
`src/kit.css` and `src/kit.js` are the shared frame. `src/pages/<game>.js` is each phone page.
