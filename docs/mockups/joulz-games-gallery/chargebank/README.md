## Charge & Bank (`chargebank`, round 1 of the gallery)

Mockups only: nothing under `src/` changed, no sim, renderer, stage or stamp. Open
`docs/mockups/joulz-games-gallery/chargebank/index.html` from disk (nothing loads from the network). Every page shows
**today** beside the **mockup** at 390 × 844 and 375 × 667, animated (Reduce Motion shows a still;
`window.__freeze(t)` draws every phone at time t).

| Page | What it shows |
| --- | --- |
| `index.html` | Every moment below on one page, with the notes against the rules |
| `01-play.html` | Calm (charging), Warning (two lights), Clutch bank (BANK on the third light), Surge (wiped) |
| `02-finishes.html` | The win (vault sealed) and the loss (caught holding), each ending on RUN BANKED |
| `03-reveal.html` | The reveal with its run picture, on two real runs (a strong run, a run with a wipe) |

Files: `assets/cb.js` (the kit, the scene drawn from a plain state object as the renderer draws from the sim's state,
the finishes, the reveal and the today-beside-mockup sheets), `assets/cb.css`, `assets/tokens.css` (a copy of
`src/design/tokens.css`, font URLs made relative), `assets/fonts/` (Archivo, OFL), `assets/runs.js` (generated) and
`today/` (TODAY's frames as WebP).

TODAY: the real stage (`ChargebankStage`, `bankRev 1`, Normal, seed 301794028) through the screenshot harness of
`scripts/shots/chargebank-shots.ts`, played for the whole minute by `scripts/joulz-gallery/chargebank-today.ts` (taps
on the pads, clutch banks, one warning held through so the surge wipes, the buzzer) and the reveal of the near-perfect
and weak bots' runs, as #698's frames. Today has no finish (the buzzer stops the stage), so the finishes' TODAY is the
buzzer frame. The harness draws a plain 60 px title in place of the game frame's header.

Pictures: `screenshots/joulz-games-gallery/chargebank/<moment>[-<frame>]-<w>x<h>.png` (device scale 2), TODAY in
`screenshots/joulz-games-gallery/chargebank/today/`, and the contact sheet
`screenshots/joulz-games-gallery/chargebank-sheet.png` (TODAY beside MOCKUP, both sizes, every moment). To reproduce:

```
bun scripts/joulz-gallery/chargebank-today.ts          # TODAY (the real stage, ~3 min)
bun scripts/joulz-gallery/chargebank-runs.ts           # the reveal's two runs → assets/runs.js
bun scripts/joulz-gallery/chargebank-mockups.ts        # the mockup PNGs and the sheet
```

(`chargebank-today.ts` writes PNGs; the pages read WebP copies in `today/`.) `chargebank-mockups.ts` fails on a page
error, a network request, text under 10 px, text overflowing its box or any "…".

### What changed, against the rules

- **The world fills the screen down to the controls.** Today the board stops short (a black band under the pads at
  390 × 844, side bars at 375 × 667). The mockup's board is the whole arena, edge to edge; the pads end 16 px above the
  home bar (16 px above the foot on 375 × 667) and the board's floor runs on under them to the screen's foot.
- **The two meters and the two pads at their best size.** The meters take every pixel between the surge lamps and the
  pads (457 px tall on 390 × 844, 349 on 375 × 667; today about 388 and 326). The pads are big thumb targets (18 % of the
  arena, 112–146 px), CHARGE 58 % of the width on the left as today. The meters stay a CHARGE zone for hammering.
- **Readable items.** CHARGE is a glass tube of gold energy (graduations, motes rising, arcs under a bright surface),
  the value held and the multiplier on it in white on a dark stroke and a gold chip, and a ×1 to ×6 ladder lighting up
  the tube's edge as the hold pays more. BANK is a steel vault of stacked cyan cells, filling towards the next
  milestone ("TO 10,000"): the fill tells you how close you are without a second number.
- **A slim HUD with one big figure.** BANKED, 40 px gold, top left (36 px on the small phone). Today's second copy of
  the banked total (in the bank meter) and its three lines of counts are gone; one small chip remains, Clutched. The
  timer is the game frame's ring (today's thin time bar in the world is dropped).
- **The surge lights unmissable.** Three big bulbs (42 px housings) on a live cable across the board: dark glass with a
  cold filament when off; lit, they blaze red with a halo, arcs run between them and, from the second light, down both
  edges of the screen; the board pulses red at the third, and BANK turns red-hot, then gold-white with a ring for
  BANK NOW. A clutch flips the lit lamps to gold.
- **No big banners over play.** Today's CLUTCH, SURGE DODGED and WIPED are 22 px banners across both meters. The
  mockup's juice words are small (17–19 px) and sit inside one meter: CLUTCH +3,452 in the vault, WIPED −2,610 and
  LOST 2,480 in the tube, VAULT SEALED in the empty tube.
- **Feel.** A clutch is gold lightning carrying the charge across into the vault, the top cells flashing gold and
  BANKED counting up with a flash. A wipe is one branching bolt from the third lamp into the tube: the glass cracks, the
  charge drains red, sparks fall, a short shake.
- **WIN and LOSS, designed in the world, then RUN BANKED** (about 4 s, then the scene dims and the card counts up, as
  the Action gallery's finishes):
  - **Win = the buzzer finds nothing unbanked** (every charge banked; shown on a clutch two seconds from the end). The
    lamps turn gold one by one, gold lightning rings the vault, three gold bolts slide shut across it, the cells turn
    gold from the bottom, "ALL SAFE" and VAULT SEALED; BANK reads SEALED.
  - **Loss = the buzzer catches charge unbanked** (the greedy hold at ×5.6): the tube overloads, the glass cracks, the
    gold turns red and drains out of the cracks as falling sparks while the held value counts down, LOST 2,480; the
    lamps flicker and die, the pads go dark (TIME).
  - The card's figures in the finishes are illustrative; the real card shows the server's stored score.
- **The reveal's run picture is kept, upgraded.** Today's picture (four big numbers, the banked line over time, the
  warnings, the parts) is the same data: one big BANKED (with the points beside it, smaller), three small figures
  (Clutched, Biggest, Under a light), and the chart now fills the screen's spare height (today leaves a third of the
  screen empty): the banked line in glowing gold stepping up at each deposit, the value held as a gold glow along the
  floor, each warning a band with a small lamp on top (red a surge, cyan a fizzle), clutch diamonds, deposits under a
  light gold, in a calm grey, each wipe a red bolt with what it took, the biggest deposit and the final figure
  labelled, FULL 27,000 dashed; the key, the parts, what was lost, Back and Play again. Both runs are real (the bots'
  logs replayed through the sim by `chargebank-runs.ts`).
- **No text cut with "…"**: the tube's value shrinks to fit, never cuts; the picture tool checks every string.
- **The look kept**: today's near-black board, gold CHARGE, cyan BANK, red warnings, the same pads and words. It is
  today's game upgraded with light, glass, metal and electricity.

### What would need a new stamp

Nothing: every change is display only (drawn from the sim's state and the last events; the pads' drawn rectangles
would move to the new layout, and the stage's touch zones `CB_TOUCH_ZONES` with them, as input mapping). The finishes
hold the submit while they play, as the Action games' end cards do. Charge & Bank is still unregistered (`bankRev 1`,
never dealt), so even a rule change would cost nothing yet.

### Open questions for Joe

1. **Win and loss.** Win = nothing unbanked at the buzzer; loss = charge caught unbanked. Should a run that was wiped
   by the last surge also count as a loss (the same overload, the red bolt instead of the drain)? And is a tiny amount
   unbanked (today's weak bot leaves 42) still a loss, or only above a threshold (say 500)?
2. **The bank meter's number.** The mockup drops the bank meter's own figure (BANKED is the one big figure) and shows
   only the cells and "TO 10,000". Keep it that way, or put a small figure back in the vault?
3. **The Clutched chip**: the one small chip in the HUD. Clutched, or the run's surges "3 / 6" (clutched of those
   dealt so far), or nothing?
4. **The multiplier ladder** up the tube's edge (×1 to ×6): useful, or is the ×2.5 chip enough?
5. **Cyan for the vault**: kept from today. Joe's brief says black and gold with electricity; should the vault go gold
   too (risking CHARGE and BANK reading alike)?
