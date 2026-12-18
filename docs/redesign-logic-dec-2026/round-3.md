# Logic · final visual review on draft #730

**Shikaku colours** · [390×844](../../screenshots/redesign-logic-dec-2026/round-3/shikaku-colours-390x844.jpg) · [375×667](../../screenshots/redesign-logic-dec-2026/round-3/shikaku-colours-375x667.jpg)

The same seven rectangles cover 42 cells. Cream stays in the game. The two previews apply alternative fills, dark ink, matching inset borders and a lower shadow to the same live DOM. Both retain the existing four-colour assignment so touching cards differ. A uses mint, peach, blue and honey. B uses lilac, aqua, lime and rose. Joe has the final choice.

**Hard across all games** · [390×844](../../screenshots/redesign-logic-dec-2026/round-3/hard-390x844.jpg) · [375×667](../../screenshots/redesign-logic-dec-2026/round-3/hard-375x667.jpg)

**Safe Cracker intro and reveal** · [390×844](../../screenshots/redesign-logic-dec-2026/round-3/safe-details-390x844.jpg) · [375×667](../../screenshots/redesign-logic-dec-2026/round-3/safe-details-375x667.jpg)

[Timing, verification and check proposals](round-3-checks.md) · [Shared frame and clock observations](shared-observations.md)

## Compare the builds

Each row reads left to right from the approved #721 mockup through round two (`c6f09c9ec`) to the proposal. Rows show a played Normal board, Easy, Expert, victory and loss. The reference is gallery round three for Shikaku, Lamplighter, Loopline, Mosaic and Minefield, and round two for the rest. Open a sheet at original size for the phone pixels.

Practice captures use Chromium, the project harness and seed 41. The mockups use different examples and header artwork. The app keeps the shared timer, score and controls. Gameplay instructions stay out of the counter. The played boards use input scripts, including a short simulator run for Minefield. Hanoi pauses the seventh move in flight. The finish rows exercise development solve and finish hooks for comparison. A loss can start on a fresh board. Those stills illustrate the effect, not a scored run. The two Expert safe captures use WebGL. The other safe views use the fallback.

| Game | Tall | Short | Visual assessment and limits |
|---|---|---|---|
| Shikaku | [390×844](../../screenshots/redesign-logic-dec-2026/round-3/shikaku-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-3/shikaku-375x667.jpg) | The board grows vertically and the short Expert board now uses 355 px of width. Fixed pale numbers on the first cream trim. More width would cut into the rim. |
| Colour Flood | [390×844](../../screenshots/redesign-logic-dec-2026/round-3/flood-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-3/flood-375x667.jpg) | Expert now shows all **24 rows** at both sizes. Round two showed 18 on tall and 14 on short. The previous report mistook the tall window for the board height. Short paint patches are about 32×20 instead of 34×34. The narrower tray limits distortion. Only the separate pots take moves. Below 20 px per row the larger scrolling view returns. |
| Mosaic | [390×844](../../screenshots/redesign-logic-dec-2026/round-3/nonogram-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-3/nonogram-375x667.jpg) | Deeper wells and neutral five-cell guides. Red still signals an overfilled line or a wrong tile. Short Expert retains the clue area and gains only 1 px in height. |
| Lamplighter | [390×844](../../screenshots/redesign-logic-dec-2026/round-3/lightup-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-3/lightup-375x667.jpg) | Easy masonry grows by 165 px on tall. Taller rows preserve lamp centres and the light pools. Short Expert was already at the height limit and gives 1 px to clearance. Gold and red finish badges sit above the lights. |
| Tents and Trees | [390×844](../../screenshots/redesign-logic-dec-2026/round-3/tents-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-3/tents-375x667.jpg) | The field grows around the signs. On short Expert the extra width keeps trees distinct. Dusk deepens from 49% to 57%, with bright tents above it. The shared win glow still lightens the scene. |
| Island Link | [390×844](../../screenshots/redesign-logic-dec-2026/round-3/bridges-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-3/bridges-375x667.jpg) | The ocean grows by 182 px on tall. Islands remain circular, the road ends follow their shores and the badge leaves cars visible. The water pattern stretches with the ocean. |
| Loopline | [390×844](../../screenshots/redesign-logic-dec-2026/round-3/fences-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-3/fences-375x667.jpg) | The wire and dot hit test use the same taller grid. The finish badge clears the entire loop. The short board stops before the controls. |
| Regions | [390×844](../../screenshots/redesign-logic-dec-2026/round-3/fillomino-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-3/fillomino-375x667.jpg) | Taller tiles and matching region outlines bring the board closer to the pad. The short board reserves both button rows. |
| Trail | [390×844](../../screenshots/redesign-logic-dec-2026/round-3/trail-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-3/trail-375x667.jpg) | The played path reaches 17/36 in the sample. Field height rises from 357 to 555 on tall. One row pitch drives the stones, line centres and pointer mapping. The finish leaves the route visible. |
| Polypotions | [390×844](../../screenshots/redesign-logic-dec-2026/round-3/tubes-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-3/tubes-375x667.jpg) | Easy gains 96 px per flask on tall. Two-shelf layouts retain the room needed to lift and tilt a flask. More depth on one shelf would make the flasks disproportionately thin. |
| Safe Cracker | [390×844](../../screenshots/redesign-logic-dec-2026/round-3/safe-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-3/safe-375x667.jpg) | The door, metalwork and drums grow together. On tall Normal the card goes from 422 to 338 px and the door gains 84 px. On short Normal the card goes from 251 to 210 px. Short Expert keeps its door height to protect all nine clues, dial spacing and edge clearance. The intro dials grow from 34×44 to 62×76. |
| Minefield | [390×844](../../screenshots/redesign-logic-dec-2026/round-3/minesweeper-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-3/minesweeper-375x667.jpg) | Gameplay stays unchanged, including canvas proportions and input geometry. The reference and live mine patterns differ. |
| Hanoi | [390×844](../../screenshots/redesign-logic-dec-2026/round-3/tower-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-3/tower-375x667.jpg) | Longer posts, a wider smallest ring and a larger lift area retain the gold target. The result sits inside the available lift row so it stays visible on short phones. |
| Box Six | [390×844](../../screenshots/redesign-logic-dec-2026/round-3/sudoku-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-3/sudoku-375x667.jpg) | Cells are moderately taller. Sum tabs, dashed cages and the status line remain separate from the pad. On short phones only 18 px are available before the pencil and clear controls. |

## Playing area before and after

Round two → proposed, in rounded CSS pixels. These are board or tray bounds including clues where applicable. Colour Flood measures visible paint, Polypotions one resting flask, Safe Cracker the vault door, Minefield the canvas and Hanoi the entire playing stage. Measurements exclude the bottom action controls.

### 390 × 844

| Game | Easy | Played Normal | Expert |
|---|---|---|
| Shikaku | 370×529 → 370×660 | 370×407 → 370×549 | 370×555 → 370×660 |
| Colour Flood | 370×370 → 374×555 | 370×518 → 374×658 | 360×648 → 374×658 |
| Mosaic | 380×410 → 380×554 | 380×434 → 380×578 | 379×551 → 379×674 |
| Lamplighter | 388×262 → 388×427 | 388×430 → 388×670 | 388×514 → 388×670 |
| Tents and Trees | 380×302 → 380×443 | 380×431 → 380×660 | 380×560 → 380×660 |
| Island Link | 380×380 → 380×562 | 380×380 → 380×562 | 380×380 → 380×562 |
| Loopline | 376×482 → 376×584 | 376×483 → 376×587 | 376×484 → 376×589 |
| Regions | 368×368 → 368×509 | 368×368 → 368×509 | 368×368 → 368×509 |
| Trail | 362×362 → 362×567 | 357×357 → 357×555 | 361×361 → 361×557 |
| Polypotions | 46×219 → 46×315 | 55×257 → 55×257 | 46×257 → 46×257 |
| Safe Cracker | 332×236 → 332×320 | 332×236 → 332×320 | 332×201 → 332×285 |
| Minefield | 390×716 → 390×716 | 390×714 → 390×714 | 390×714 → 390×714 |
| Hanoi | 366×350 → 366×556 | 366×422 → 366×556 | 366×530 → 366×647 |
| Box Six | 380×380 → 380×460 | 380×380 → 380×460 | 380×380 → 380×460 |

### 375 × 667

| Game | Easy | Played Normal | Expert |
|---|---|---|
| Shikaku | 338×483 → 355×483 | 355×391 → 355×483 | 322×483 → 355×483 |
| Colour Flood | 350×350 → 359×481 | 340×476 → 359×481 | 340×476 → 318×481 |
| Mosaic | 365×395 → 365×497 | 364×418 → 364×497 | 342×496 → 342×497 |
| Lamplighter | 373×252 → 373×411 | 373×413 → 373×493 | 373×494 → 373×493 |
| Tents and Trees | 365×291 → 365×426 | 365×414 → 365×483 | 301×441 → 364×483 |
| Island Link | 365×365 → 365×471 | 365×365 → 365×471 | 365×365 → 365×471 |
| Loopline | 361×463 → 361×489 | 361×464 → 361×489 | 361×465 → 361×489 |
| Regions | 353×353 → 353×391 | 353×353 → 353×391 | 353×353 → 353×391 |
| Trail | 347×347 → 347×487 | 345×345 → 345×483 | 347×347 → 347×487 |
| Polypotions | 44×210 → 44×302 | 49×176 → 49×176 | 42×176 → 42×176 |
| Safe Cracker | 317×236 → 317×295 | 317×230 → 317×271 | 317×197 → 317×197 |
| Minefield | 343×539 → 343×539 | 322×539 → 322×539 | 322×539 → 322×539 |
| Hanoi | 351×350 → 351×423 | 351×422 → 351×487 | 351×474 → 351×487 |
| Box Six | 365×365 → 365×383 | 365×365 → 365×383 | 365×365 → 365×383 |
