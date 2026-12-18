# Logic • second visual review

Draft #730 continues from `9fa2607c8`. [Timing proposal](timing-proposal.md) · [Pending check proposals from the first pass](review-proposals.md)

Each sheet reads left to right from the approved #721 gallery to the previous build and the revision. Open the original JPEG to see the phone frames at CSS size. Rows show a played Normal deal, Easy, Expert, a win and a loss. The approved examples have different deals. The two practice builds use seed 41. The previous Easy, Expert and finish frames come from the first review's captures. Partial play was captured again against the original build.

| Game | Tall | Short | What to inspect |
|---|---|---|---|
| Shikaku | [390×844](../../screenshots/redesign-logic-dec-2026/round-2/shikaku-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-2/shikaku-375x667.jpg) | One Covered count. The cards and coloured edges remain. |
| Colour Flood | [390×844](../../screenshots/redesign-logic-dec-2026/round-2/flood-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-2/flood-375x667.jpg) | The short phone fits Normal in full. Expert shows 14 of 18 rows with drag and auto-follow. Moves include the actual limit and a separate par. |
| Mosaic | [390×844](../../screenshots/redesign-logic-dec-2026/round-2/nonogram-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-2/nonogram-375x667.jpg) | One matched-lines counter. Width and clue area still constrain the largest tiles. |
| Lamplighter | [390×844](../../screenshots/redesign-logic-dec-2026/round-2/lightup-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-2/lightup-375x667.jpg) | The legend and dark total are gone. Finish text sits above the masonry. |
| Tents and Trees | [390×844](../../screenshots/redesign-logic-dec-2026/round-2/tents-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-2/tents-375x667.jpg) | Wider field and matching action buttons. Dusk opacity is 0.49. The shared glow still lightens the scene compared with the approved 0.55. |
| Island Link | [390×844](../../screenshots/redesign-logic-dec-2026/round-2/bridges-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-2/bridges-375x667.jpg) | The counter gives way to finish text above the islands, keeping the car route clear. |
| Loopline | [390×844](../../screenshots/redesign-logic-dec-2026/round-2/fences-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-2/fences-375x667.jpg) | The counter becomes the result above the loop. Dot positions and hit mapping are unchanged. |
| Regions | [390×844](../../screenshots/redesign-logic-dec-2026/round-2/fillomino-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-2/fillomino-375x667.jpg) | The number pad carries the sizes. The extra legend is gone. |
| Trail | [390×844](../../screenshots/redesign-logic-dec-2026/round-2/trail-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-2/trail-375x667.jpg) | Closer square tiles, a single Path count and a finish above the route. |
| Polypotions | [390×844](../../screenshots/redesign-logic-dec-2026/round-2/tubes-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-2/tubes-375x667.jpg) | Larger glassware and thicker shelves. The count distinguishes the pour limit from par. The intro uses one larger row. |
| Safe Cracker | [390×844](../../screenshots/redesign-logic-dec-2026/round-2/safe-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-2/safe-375x667.jpg) | Tries remain on the vault. The cream card expands into the freed space. Dial numbers are drawn in CSS on the intro and reveal. Expert uses WebGL, other captures use the fallback. |
| Minefield | [390×844](../../screenshots/redesign-logic-dec-2026/round-2/minesweeper-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-2/minesweeper-375x667.jpg) | The safe, mine and hit figures share a centred row. The level and 52 px toggle remain. |
| Hanoi | [390×844](../../screenshots/redesign-logic-dec-2026/round-2/tower-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-2/tower-375x667.jpg) | The partial frame freezes the seventh legal move during the existing arc. Taller rounded rings, slim posts and a separate gold count. |
| Box Six | [390×844](../../screenshots/redesign-logic-dec-2026/round-2/sudoku-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-2/sudoku-375x667.jpg) | The selected cage line keeps its total and remaining cells at one size. The pad retains digit availability and notes. |

Safe Cracker details · [390×844](../../screenshots/redesign-logic-dec-2026/round-2/safe-details-390x844.jpg) · [375×667](../../screenshots/redesign-logic-dec-2026/round-2/safe-details-375x667.jpg)

Polypotions details · [390×844](../../screenshots/redesign-logic-dec-2026/round-2/tubes-details-390x844.jpg) · [375×667](../../screenshots/redesign-logic-dec-2026/round-2/tubes-details-375x667.jpg)

## Measured dimensions

Rounded CSS pixels, previous → revised. Measurements use the live board or tray, the visible paint window, a single resting flask, the Hanoi stage, the Minefield canvas and the Safe Cracker clue card. The Safe door stayed the same size. The activity samples use the same generation settings and capture dimensions. A square or fixed-aspect board can remain width-limited despite more vertical space.

### 390 × 844

| Game | Easy | Played Normal | Expert |
|---|---|---|
| Shikaku | 362×517 → 370×529 | 362×398 → 370×407 | 362×543 → 370×555 |
| Colour Flood | 370×370 → 370×370 | 370×518 → 370×518 | 360×648 → 360×648 |
| Mosaic | 380×410 → 380×410 | 380×434 → 380×434 | 379×551 → 379×551 |
| Lamplighter | 374×253 → 388×262 | 374×415 → 388×430 | 374×495 → 388×514 |
| Tents and Trees | 366×292 → 380×302 | 366×416 → 380×431 | 366×539 → 380×560 |
| Island Link | 366×366 → 380×380 | 366×366 → 380×380 | 366×366 → 380×380 |
| Loopline | 376×482 → 376×482 | 376×483 → 376×483 | 376×484 → 376×484 |
| Regions | 354×354 → 368×368 | 354×354 → 368×368 | 354×354 → 368×368 |
| Trail | 356×356 → 362×362 | 356×356 → 357×357 | 353×353 → 361×361 |
| Polypotions | 37×157 → 46×219 | 45×228 → 55×257 | 37×224 → 46×257 |
| Safe Cracker | 366×244 → 366×422 | 366×244 → 366×422 | 366×279 → 366×457 |
| Minefield | 390×716 → 390×716 | 390×714 → 390×714 | 390×714 → 390×714 |
| Hanoi | 366×302 → 366×350 | 366×362 → 366×422 | 366×452 → 366×530 |
| Box Six | 366×366 → 380×380 | 366×366 → 380×380 | 366×366 → 380×380 |

### 375 × 667

| Game | Easy | Played Normal | Expert |
|---|---|---|
| Shikaku | 313×447 → 338×483 | 347×382 → 355×391 | 298×447 → 322×483 |
| Colour Flood | 350×350 → 350×350 | 340×442 → 340×476 | 340×442 → 340×476 |
| Mosaic | 365×395 → 365×395 | 364×418 → 364×418 | 337×489 → 342×496 |
| Lamplighter | 359×243 → 373×252 | 359×398 → 373×413 | 313×414 → 373×494 |
| Tents and Trees | 351×281 → 365×291 | 351×399 → 365×414 | 295×433 → 301×441 |
| Island Link | 351×351 → 365×365 | 351×351 → 365×365 | 351×351 → 365×365 |
| Loopline | 361×463 → 361×463 | 361×464 → 361×464 | 361×465 → 361×465 |
| Regions | 339×339 → 353×353 | 339×339 → 353×353 | 339×339 → 353×353 |
| Trail | 341×341 → 347×347 | 338×338 → 345×345 | 339×339 → 347×347 |
| Polypotions | 36×150 → 44×210 | 43×172 → 49×176 | 36×172 → 42×176 |
| Safe Cracker | 351×187 → 351×245 | 351×193 → 351×251 | 351×226 → 351×284 |
| Minefield | 343×539 → 343×539 | 322×539 → 322×539 | 322×539 → 322×539 |
| Hanoi | 351×257 → 351×350 | 351×306 → 351×422 | 351×379 → 351×474 |
| Box Six | 351×351 → 365×365 | 351×351 → 365×365 | 351×351 → 365×365 |

## Verification

- Measured all 84 pairs of Easy, played Normal and Expert layouts in Chromium. No measured width or height decreased. Checked horizontal bounds, control clearance and the final images. Safe Cracker's Expert drums retain at least 18 px door-edge clearance. The short screen still limits Mosaic Expert to roughly 30 px cells. The boards retain their aspect ratios.
- The unchanged `phone-gap-check` passed all 20 layouts across Flood, Tents, Polypotions, Shikaku and Regions. The prior nine figure mismatches no longer reproduce. The pending phone-gap assertion proposal is unnecessary for this revision and was not applied.
- Normal play uses live stage interactions, including pointer-drawn cards, bridges, loop and trail, individual marks, dial steps and pad input. Minefield uses the development solver's safe taps stopped partway through the run. The Hanoi frame pauses the existing 340 ms drop at 81.6 ms in the capture harness. The Polypotions snapshots can differ by a pour during settling. Solves and timeout previews use the existing development hooks. The sheets are visual samples, not full recordings. Cutoffs and effects can differ from the illustrated mockup.
- Browser exercises included keyboard and pad entry, spent-digit removal, pencil marks, paint controls, Expert hidden labels, cancellation on Undo, Reset and replacement, and terminal action locks. The Easy Box Six and Normal Flood solutions each graded at 200 with the expected encoding. An initial reduced-motion keyboard run timed out waiting for submission. The paced rerun passed, including the exact 36-digit answer. This does not establish a maximum typing rate.
- Passed `logic-current-check` (all 56 sampled score ceilings), `killer-sudoku-stage-check` (113), `logic-polish-check`, `logic-review-fixes-check` (154), `minefield-logic-check` (53 including historical replay), `logic-art-check`, `logic-grid-check` and `logic2-demos-check` (30). The no-emit TypeScript check passed during development. The final visual build and Git whitespace checks passed. No physical device, live-room or full laptop run.
- The existing `logic-demos-check` still has 103 passes and eight failures concerning historical Hanoi recordings and the Minefield hold stamp. No check or fixture changed. The earlier difficulty finding remains open. The great bot averaged 190.6 on Hard and 189.6 on Expert in Flood. The required gap remains five points. No new balancing run or change to scoring, generation or timing was made.

## Differences and dependencies for visual review

The shared header, horizontal timer, faint backdrop and separate score reveal remain. The common frame reserves figure space when a board has enough room, even with no figure published (`PuzzleFrame.tsx`, `hasFigure = true`). This leaves more space above some square boards than below them. The revised counters use the existing goal slot, and Safe Cracker uses its labelled lamps. No shared positioning or backdrop rules changed.

The Tents win still combines local dusk and the shared glow. Minefield retains its existing canvas finish and mode geometry. The four games with finish text moved into the counter line use a compact result instead of the mockup's floating plate. Other games retain their local overlays. Dense boards, dynamic content, clue order and colour sequences vary by deal. The Safe Cracker WebGL and fallback finishes have different reflections. No shared finish, header or clock code changed.

This is a visual review checkpoint. The [deadline proposal and shared locking reproduction](timing-proposal.md) are separate from these changes. No final Merge Captain handover has been issued.
