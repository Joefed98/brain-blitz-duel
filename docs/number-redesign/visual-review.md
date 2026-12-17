# Number visual review · #733

Each image has three columns in order. The approved #717 gallery is on the left, f6a5898b1 in the middle and the revised practice screen on the right. Open an image at original size and scroll through Easy, Normal, Expert, win and timeout. Captures are Chromium phone viewports, without device testing. Both builds use seed 41. The gallery uses illustrative deals. The shots use the real stages, a local network harness and a simulated deadline for partial attempts. The finish frames sample animations, so their phases vary.

| Game | Short phone | Tall phone |
| --- | --- | --- |
| Ballpark R2 | [375×667](../../screenshots/number-redesign-dec-2026/review/numline-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/review/numline-390x844.png) |
| Checkout R3 | [375×667](../../screenshots/number-redesign-dec-2026/review/checkout-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/review/checkout-390x844.png) |
| Counterweight R2 | [375×667](../../screenshots/number-redesign-dec-2026/review/balance-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/review/balance-390x844.png) |
| Integer Pyramid R5 | [375×667](../../screenshots/number-redesign-dec-2026/review/numpyramid-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/review/numpyramid-390x844.png) |
| Exact R2 | [375×667](../../screenshots/number-redesign-dec-2026/review/target-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/review/target-390x844.png) |
| Kakuro R2 | [375×667](../../screenshots/number-redesign-dec-2026/review/kakuro-375x667.png) | [390×844](../../screenshots/number-redesign-dec-2026/review/kakuro-390x844.png) |

## Measurements

Approximate CSS pixels from the Normal screenshots at native scale. Ruler height follows the light face from top to bottom, including the bevel. Checkout measures the dark outer disc excluding cyan halo, using the outermost rows with at least 20 dark pixels. Counterweight measures the stand below the pivot to the bottom of the foot. Pyramid measures the visible face of an occupied stone excluding its shadow and seams. Edges can vary a few pixels with shading and antialiasing.

| Element | Viewport | Approved | f6a5898b1 | Revised |
| --- | --- | ---: | ---: | ---: |
| Ruler height | 375×667 | 294 | 246 | 406 |
| Ruler height | 390×844 | 439 | 392 | 569 |
| Dartboard diameter | 375×667 | 347 | 337 | 349 |
| Dartboard diameter | 390×844 | 366 | 364 | 364 |
| Stand height | 375×667 | 210 | 125 | 301 |
| Stand height | 390×844 | 346 | 301 | 471 |
| Stone height | 375×667 | 70 | 37 | 58 |
| Stone height | 390×844 | 95 | 62 | 78 |

The updated brief frees more height than the gallery's instructions and header allowed. The ruler and stand use that room. The Normal pyramid in the gallery has four rows and one shelf row. The generated Normal board has five rows and needs two shelf rows. Matching the illustration's individual stone height would crowd the bottom controls. The Expert shelf reserves all its rows even after a placement so the board stays put.

## Visual decisions and remaining differences

* **Ballpark** keeps the deal's tick count, hidden endpoints and numbered subdivisions. Adding the gallery's extra divisions to an unmarked line would give the player more information. The expression is centred. The dock holds the line and placement counts. After a drop the original position, gap, true position and error are separate, with labels spread vertically.
* **Checkout** already had the R3 base colours for active play. The scoring disc was 78% of the radius instead of 83%, with narrower rings, a larger bull and a hard halo. The revised disc uses 83%, the double starts at 86% of that disc and the treble spans 50–63%. Both views use charcoal #1b1b1d, cream #efe3c2, red #d3343f, green #1f9b50, surround #14110c with #3b2f1d edge, wire #b9b9b9, white radial highlight and cyan #22e4ff finish lines. The red inner bull and green outer bull use radii 5 and 10 in the 200-unit drawing, slightly above the illustrative 4.15 and 9.13 for touch. The optional quadruple retains its original inner location for existing input mapping. Aim feedback sits beside the score. Scoring regions follow the updated radii with the existing thumb tolerance. Encoded darts and grades are unchanged.
* **Counterweight** keeps the pivot, engraved beam, metal links, round weights and wood tray. The actual torque determines tilt and the generated tray determines its contents. The display shows the scale and hang budget, with numeric force replaced by direction on Expert. A bad selection temporarily replaces the force with guidance.
* **Integer Pyramid** uses taller beveled stones, gold seams and a separate loose-stone shelf. Deal-specific numbers, tray rows and decoy count remain intact. The Easy shot uses the open board because the first few moves already solve this small deal.
* **Exact** keeps the lit target and uses larger tiles with stable room for two rows. When only three numbers remain, the row centres in that space. The counter shows the closest made value, moves and par. Step references use normal digits inside CSS circles so they do not depend on enclosed-numeral glyphs. Start again has a 44 px target. The shared victory graphic is reduced and placed over locked controls on these six stages.
* **Kakuro** shows the active run's remaining sum and open count. A tapped clue takes priority. The combination strip is focusable, horizontally scrollable and uses larger type. The grid uses the available width and keeps the generated aspect ratio. Clear acts on the selected cell. The mockup's Undo would require a history of entries, erasures, notes and selection changes, plus a decision on how mistakes and restored rounds behave. No such gameplay change was made.

### Kakuro timeout

The 375×667 discrepancy was an animation capture. The board had 12 entries, the public-half counter computes 12, and sampling the shared overlay during the same timeout showed 0 followed by intermediate values, then 12 of 16 before dismissal. The shared animation starts its count after 140 ms and runs for 560 ms in `src/lib/fx/finishMoment.ts`. The right-hand comparison shows the settled value. The reveal separately counts correct squares.

### Shared dependencies and review boundary

The real header, timer, background, global finish animation, result framework and desktop layout remain shared. These explain differences from the illustrated header, footer awards and finish timing. The Number styles suppress duplicated instructions and mirrored progress only on the redesigned stages. The five pending intro recordings still depend on the shared frame. Merge Captain should also check the central backdrop and finish placement with these local stages when integrating. No changes to shared rules, retirement lists, migrations, stored data, grading, revisions or lockfile.

The Ballpark Easy/Normal difficulty inversion and the pending 3% reveal assertion proposal remain separate in [completion](completion.md) and [check changes](check-changes.md). No tuning or existing assertion edits were made.

## Targeted verification

Passed `tsc --noEmit`, `number-redesign-check` (297), `number-completion-check` (all four levels), `number-ballpark-bulls-check`, `number-overhaul-checkout-kakuro-check`, `number-overhaul-balance-target-check`, `number-overhaul-equation-pyramid-check` and `number-input-check`. Both motion settings held both lines for 1,500 ms and sent one answer. Keyboard and touch Kakuro corrections and Counterweight hang, move and return passed. An additional round trip from dart positions to hit detection covered 432 samples across both board types, all scoring bands, the bulls and three offsets. The shot runs used the production components bundled for the local harness. No full laptop suite or deployment.
