> **Final comparisons** · See [completion and release review](completion.md). The six linked sheets now cover nine pairs at each size. The original notes and four-state reproduction steps below describe the earlier review at e13615991.

# The Number build beside its signed-off mockups (Joe's rule, 14 Dec 2026)

Every game is checked against the round it is built from in the Number gallery (draft #717): Integer Pyramid round 5,
Checkout round 3, Exact, Ballpark, Counterweight and Kakuro round 2. The sheets are in
`screenshots/number-redesign-dec-2026/<game>-mockup-sheet.png`: the mockup beside the build at 390×844 and 375×667,
Easy and Expert in play, the win and the loss. Make them again with:

    git fetch origin claude/number-gallery-dec-2026
    git archive FETCH_HEAD docs/mockups/number-galleries | tar -x -C <dir>
    bun scripts/shots/number-mockup-shots.ts <dir>/docs/mockups/number-galleries <mockup frames>
    bun scripts/shots/number-redesign-shots.ts --out=<build frames> --tag=after
    python3 -I scripts/shots/number-mockup-sheet.py <mockup frames> <build frames> screenshots/number-redesign-dec-2026

Everything below is display only: no sim, tap, deal or scoring change.

## Closed in this pass

- **Checkout**: the live board is drawn in the mockup's colours (cream and black singles, red and green trebles and
  doubles, a gold x4 ring, a green and red bull, a black number ring with white numbers, minus wedges tinted red, thin
  wire rings, a soft light from above) in place of the rendered wooden board; it fills the width with 10 px each side;
  the frame's tray plate behind it is gone.
- **Kakuro**: one flat grid on a dark green bed with 2 px gaps; deep green clue squares with a thin diagonal and small
  pale clue numbers in their corners; cream squares with navy digits; the picked square's runs pale blue, the square
  ringed cyan; navy keys, Pencil reading "✎ Notes"; no tray plate.
- **Counterweight**: the beam near the top and the post to the foot; weights hang on long chains (40–240 px, the height
  left) at the notch's width; the notch tiles sit on top of the beam and turn with it; no wall or bench behind; the tray
  in the mockup's warm gold. The force bars are gone: the mockup has none (its figure carries the turning force).
- **Second pass (Joe's answers, 14 Dec 2026 23:40)**:
  - *Integer Pyramid*: the stones at the mockup's size. The figure keeps only the room the frame needs (72 px and two
    8 px gaps, not 150), and none on a 6- or 7-row pyramid, whose tighter rows (5 px across, 4 px down, 4 px edges)
    leave the frame that room already; the win counts no tray rows, so its stones take the whole height.
  - *Counterweight*: round numbered green weights (a fixed weight in slate) in place of the kettlebells, on the beam and
    in the tray, each drawn to its unchanged tap box; the beam drawn across the stage round the same notches (each
    notch's place and width, its tap target, unchanged), a hole at each notch; a slim brass post on a low base; on the
    win no stacked mini scales, one level beam with every weight hanging.
  - *Ballpark's win*: no shared "Final tally" ring over the ruler. The frame's `replacesTally` now holds on a win as it
    already did at the buzzer, and Ballpark sets it, so the win is the ruler with every mark labelled (bullseye or
    "n % off").
  - *Kakuro's win*: every square gold (the gold rule now outranks the gallery's cell colours).
  - *The 375 × 667 headlines*: Checkout's board leaves the frame its figure's room where the height limits it, and
    Integer Pyramid's tall pyramids fit under their headline.
  - *Checkout Expert's numbers* (21, 58, 28 …) are a rule of the level, not a look: Normal's boards 3 and 4 and every
    Hard and Expert board ("odd numbers" in the level line) deal 20 different values from 5 to 60 from the room seed
    (`unevenValues` in `checkout.server.ts`, since the number batch); the solver proves each board's route on them. Kept.
- **Integer Pyramid**: round 5's height rule: spare height goes into the gaps between rows and above the tray (18 px
  wider than a row gap); at the finish the tray is gone and the row gaps are capped at 24.

## Not matched, and why

- **The header, goal line and figure** are the shared puzzle frame's (one per app, every category), not the mockup's
  56 px header with Best and help or its stacked figure (label, number, working on three lines). Changing them for six
  games would split the frame; it is the frame foundation's call.
- **Checkout's ring widths**: the mockup draws its treble and double rings wider than a real board's for thumbs; the
  build draws the game's own hit geometry, so what you see is what a tap scores (each ring already takes a few units
  either side). Widening them would change which taps score what.
- **Ballpark's ruler** at Expert is about 15 % shorter than the mockup's 560 px: the frame keeps its figure slot clear
  above the board, and a taller ruler pushes the figure's label out.
- **Counterweight's notches** stay at most 50 px apart (the mockup's are about 56), so on Easy the weights hang a little
  nearer the post than the mockup's; the beam itself is drawn as wide as the mockup's round them. Wider notches would
  move every tap target. The scale's own weights are slate, not green, so they still read as ones that can't be moved
  (the mockup draws them all green).
- **Integer Pyramid's last Normal pyramid** has 5 rows (the mockup's win has 4), so its stones are as wide as 5 across
  allow.
- **Integer Pyramid's tray** holds as many stones as the deal has (Expert can deal 17, the mockup draws 9), so on Expert
  the stones stay a little shorter than the mockup's to fit three tray rows, most at 375 × 667. A two-row tray of
  narrower stones was tried and dropped: three-digit numbers no longer fitted.
- **Exact's Lock in** turns gold once there is a step to lock in (DESIGN.md: gold is the action that plays); the mockup
  draws it navy throughout.
- **Kakuro's keys**: the mockup has ⌫ and Undo; the build keeps Clear (one key wide two), since Kakuro has no undo.
- **Tiles**: no tile scene draws the live board, so the tiles are unchanged (`tile-scenes.ts` for Checkout, Kakuro,
  Counterweight and Integer Pyramid gave only encoder noise, up to 22 levels in a channel, and was not kept).
