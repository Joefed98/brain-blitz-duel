# Word • final visual review

Each sheet compares **approved #716 → 6a539acd8 → proposed**. Open an image at its original size to compare lettering and edges. The finish sheets show the live puzzle before the answer reveal.

| Game | 390 × 844 | 375 × 667 |
|---|---|---|
| Swapword | [Play](swapword-390-play.jpg) · [Finish](swapword-390-finish.jpg) · [Reduced](swapword-390-reduced.jpg) | [Play](swapword-375-play.jpg) · [Finish](swapword-375-finish.jpg) · [Reduced](swapword-375-reduced.jpg) |
| Slider | [Play](slider-390-play.jpg) · [Finish](slider-390-finish.jpg) · [Reduced](slider-390-reduced.jpg) | [Play](slider-375-play.jpg) · [Finish](slider-375-finish.jpg) · [Reduced](slider-375-reduced.jpg) |
| Interlock | [Play](interlock-390-play.jpg) · [Finish](interlock-390-finish.jpg) · [Reduced](interlock-390-reduced.jpg) | [Play](interlock-375-play.jpg) · [Finish](interlock-375-finish.jpg) · [Reduced](interlock-375-reduced.jpg) |
| Roundabout | [Play](roundabout-390-play.jpg) · [Finish](roundabout-390-finish.jpg) · [Reduced](roundabout-390-reduced.jpg) | [Play](roundabout-375-play.jpg) · [Finish](roundabout-375-finish.jpg) · [Reduced](roundabout-375-reduced.jpg) |
| Strikeout | [Play](strikeout-390-play.jpg) · [Finish](strikeout-390-finish.jpg) · [Reduced](strikeout-390-reduced.jpg) | [Play](strikeout-375-play.jpg) · [Finish](strikeout-375-finish.jpg) · [Reduced](strikeout-375-reduced.jpg) |
| Nucleus | [Play](nucleus-390-play.jpg) · [Finish](nucleus-390-finish.jpg) · [Reduced](nucleus-390-reduced.jpg) | [Play](nucleus-375-play.jpg) · [Finish](nucleus-375-finish.jpg) · [Reduced](nucleus-375-reduced.jpg) |
| Forage | [Play](forage-390-play.jpg) · [Finish](forage-390-finish.jpg) · [Reduced](forage-390-reduced.jpg) | [Play](forage-375-play.jpg) · [Finish](forage-375-finish.jpg) · [Reduced](forage-375-reduced.jpg) |
| Lookout | [Play](lookout-390-play.jpg) · [Finish](lookout-390-finish.jpg) · [Reduced](lookout-390-reduced.jpg) | [Play](lookout-375-play.jpg) · [Finish](lookout-375-finish.jpg) · [Reduced](lookout-375-reduced.jpg) |

[Temporary feedback at 390 × 844](feedback-390.jpg) · [Temporary feedback at 375 × 667](feedback-375.jpg)

These earlier and later moments use reduced motion. Nucleus and Forage now show a longest accepted word in the input well, leaving the discs and grid visible. Slider’s delayed On par stamp uses the action row after completion. The gallery reference is the corresponding finish illustration.

**Play** shows Easy, Normal, Hard, Expert and an in-progress Normal round. The approved designs are illustrations. Where #716 had no matching state, the sheet names the reference used. Hard uses Normal artwork. Except for Roundabout, the compact Easy and Expert sheets scale the approved 390-wide reference proportionally. Both builds use the native viewport.

**Finish** shows a successful run, a partially played timeout and an empty timeout. Strikeout and Swapword also show all attempts spent. **Reduced** repeats those states under reduced motion. The approved column uses the corresponding final win or loss illustration for comparison. #716 depicts some missed letters and paths that are private until reveal. The live boards mark outstanding pieces, tray letters or open clues without sending solutions to the browser.

### What changed

- Larger centred counters use matching label and value sizes, tabular numbers and dividers. Word totals and secondary information split over two lines where needed. The timer, header and background remain shared.
- Swapword uses the height formerly occupied by a hidden duplicate counter. On Normal the tile span rose from 415 to 459 px on the compact phone and 436 to 516 px on the tall phone. Slider adds turned brass ends, higher contrast shackles and a keyhole on secured rows.
- Strikeout uses a warmer active row, bevels, deeper gold edges and a separate numeric strikes warning. The last two strikes use a filled badge. The full keyboard and feedback line remain visible.
- Forage's tall Normal board grew from 444 to 493 px with brighter unlit faces and larger letters. Interlock preserves the full tray on compact screens and stretches the board into the extra height on tall screens.
- Nucleus keeps a circular board. The tall Normal gaps from counter to outer discs and discs to input measured 120 and 119 px. The compact recharge held the ring at y = 149 and the counter slot at 72 px throughout the spin.
- Roundabout's dock grew from 112 to 126 px and 144 to 174 px. The compact Normal crossword grew from 313 to 315 px. On tall phones the larger wheel takes 14 px from the crossword. The wheel still expands for tracing.
- Lookout keeps the length rules and gated bonus. Once the clue is available, it takes the completed list's place on short phones until the bonus is found. The list remains accessible to screen readers. [Bonus clue layouts](lookout-clue.jpg) and [Nucleus recharge](nucleus-recharge.jpg) show these transitions.
- The finish wave now paints the pieces themselves. The old colour filter was overridden by the artwork. The existing wave and reduced-motion durations remain unchanged.

### Verification

[64 viewport checks](checks.csv) · [Separate results observations](results.md) · [Separate Forage grading observation](forage.md)

Chromium ran the real stages in PhoneShell and GameLayout with seed 1 deals, split public payloads, local word and move validators and server grading. The two builds used the same phone harness. The clock was controlled. For finish comparisons the harness locked the played state and invoked the production playBoardFinish hook for the relevant outcome, then sampled the same board at both sizes and motion settings. Exhaustion used the stage's own final move and submission. These captures isolate the live finish from the later tally, signature and reveal. They do not test deployed room orchestration, network timing or physical phones.

Normal successes graded correct at 200 for seven games. Roundabout filled all 13 slots for 170 with an empty jar. The partial examples include two Strikeout solves, a four-move Slider position, two Lookout words, 18 lit Forage cells and two Nucleus words. The exhausted examples use 12 strikes and 21 swaps.

Each CSV row covers a real browser touch input and a twelve-frame layout sample. Inputs included exact Forage and Lookout paths, a cancelled Slider drag followed by a valid shift, a Swapword pair, a tray placement, a Solve key and a selected letter on each wheel. Cell span measures the top and bottom of the rendered cells, including the spaces between them. Clearance measures the gap from the counters and to the first lower control or legend. Checks included visible controls and centre hit tests. The data covers these deals, not every possible seed.

Targeted checks passed with 302 Word polish checks, 2,616 Word redesign checks and the Word completion script, including the Interlock boundary and Strikeout Easy revision 9 at 250/250. No assertions, fixtures, rules, migration or lockfile changed. Lookout publicDigest remains pending.

ESLint on the nine touched TypeScript files reports 633 Prettier errors and 18 warnings, down from 635 and 18 on 6a539acd8. The other lint rules report zero errors. The pass avoids reformatting unrelated code.

The clue sheet reads Easy, Normal, Hard and Expert, with the tall phone above the compact phone. The recharge sheet reads depleted, ABORIGINAL selected and recharged in the same phone order.
