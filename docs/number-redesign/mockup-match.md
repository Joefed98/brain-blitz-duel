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
- **Counterweight's beam on Easy** is a little narrower than the mockup's (notches at most 50 px, so a 6-notch beam is
  300 px against the mockup's 340); wider notches would move the tap targets the intro demo was recorded on.
- **Integer Pyramid's tray** holds as many stones as the deal has (Expert can deal 17, the mockup draws 9), so on Expert
  the stones stay shorter than the mockup's to fit three tray rows. On every level the pyramid also keeps the frame's
  150 px figure slot clear (as Ballpark and Counterweight do), so its stones are a little smaller than the mockup's,
  whose figure is three compact lines under its own header.
- **Exact's Lock in** turns gold once there is a step to lock in (DESIGN.md: gold is the action that plays); the mockup
  draws it navy throughout.
- **Kakuro's keys**: the mockup has ⌫ and Undo; the build keeps Clear (one key wide two), since Kakuro has no undo.
- **Tiles**: no tile scene draws the live board, so the tiles are unchanged (`tile-scenes.ts` for Checkout, Kakuro,
  Counterweight and Integer Pyramid gave only encoder noise, up to 22 levels in a channel, and was not kept).
