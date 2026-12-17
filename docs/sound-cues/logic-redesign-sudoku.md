# Logic redesign: Box Six's new sounds (ElevenLabs)

Box Six as Killer Sudoku (14 Dec 2026, the Logic redesign, `sudokuRev 2`). Each new moment has its own slot in
`src/lib/fx/manifest.ts`, playing a library recording as its stand-in until Joe's file arrives; then save it as
`public/sounds/<slot>.mp3` and point the slot's url there. Today's slots keep their sounds: a digit placed
(`sudoku.place`, the digit dropping in), a digit or notes cleared (`sudoku.clear`, the tile tapping flat), a pencil mark
(`sudoku.pencil`), a repeat in a row, column, box or cage (`sudoku.clash`, with the shared shake), Expert's clean Check
(`sudoku.check`) and the solve (`sudoku.solve`).

## Cues

| Cue | Trigger | Visual length |
|---|---|---|
| `sudoku.cageDone` | A digit completes a cage that adds up to its sum (not the last one, which is the solve) | The cage's tab turns gold and pops (the kit's match, about 400 ms) |
| `sudoku.cageOver` | A digit takes a cage over its sum, or fills it to the wrong sum, with no repeat | The digit shakes (the kit's wrong), the cage's outline and tab turn red |
| `sudoku.cagesGold` | The round is won on the board | Every cage's sum turns gold in turn, top to bottom (up to 1.3 s), sparks off each tab |
| `sudoku.cageLost` | The buzzer with the grid unfinished or wrong | The wrong squares are ringed red and every broken cage outlined red (300 ms) |

## To record

| # | Slot | Stand-in file | Prompt for ElevenLabs |
|---|---|---|---|
| 1 | `sudoku.cageDone` | `fillomino.region.mp3` | A small bright click and a soft rising two-note chime, like a tally adding up exactly, clean and satisfying, 0.5 s |
| 2 | `sudoku.cageOver` | `checkout.wrong.mp3` | A short muted wooden double knock with a low soft buzz, like numbers not adding up, gentle not harsh, 0.3 s |
| 3 | `sudoku.cagesGold` | `done.chimeSweep.mp3` | A quick cascade of warm glassy chimes rising one after another like sums lighting up in turn, ending on a gold shimmer, 1 s |
| 4 | `sudoku.cageLost` | `tents.lonely.mp3` | A single soft low muted pluck, a gentle "not quite", short, 0.2 s |
