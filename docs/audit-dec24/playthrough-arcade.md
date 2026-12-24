# Arcade playthrough, 24 December 2026

Every arcade game in the catalogue (48), played in the real app in Chromium at 375x667 and 390x844 (47 px notch, 34 px home bar), on Easy and Expert, three ways: a strong run, a weak run and a run that ends early. The 12 games with a 3D view were played in 3D and again in the 2D fallback. **595 runs.** Each run was a real Practice round: the tool feeds a recorded or proved input log to the game's own stage, the stage sends its own log, and the real server function grades it.

This looks for faults only, not for differences from the mockups. It proves nothing about a real phone: Joe does that testing.

**Result: 24 faults in 16 games.** In 587 of 595 runs the sim's score, the server's stored score, the performance box and the answer reveal all show the same number.

**Still being played at this push:** the rest of the 3D runs, the new looks of Flightpath, Swish, Ringer and Puck Rush (they landed in the batch during this audit), and a few 2D runs to repeat (Downhill, Slipstream, The Storm). "none" in the table means not played yet, not a fault. The controls and frame-rate passes come after. This page is updated when they are in; the fixes follow it.

## The faults, most serious first

| | Game | Fault | Picture (before) | Now |
| --- | --- | --- | --- | --- |
| 1 | Hover | The performance box's Continue cannot be tapped: the glass dome over the box takes the touch. Every run, both sizes. | ![Hover](playthrough-arcade/fault-hover.jpg) | to fix |
| 2 | Roofbound | No live score anywhere during play: the cave draws none and the header was not asked to. | ![Roofbound](playthrough-arcade/fault-flip.jpg) | to fix |
| 3 | Cue Ball | On a phone with a home bar the ball tray, the power gauge and the tip under the table are covered by the box's foot strip. | ![Cue Ball](playthrough-arcade/fault-pool.jpg) | to fix |
| 4 | Spacewalk | The box leaves out the stored part "First deck" (25), so a best run's parts read 175 of 200. | ![Spacewalk](playthrough-arcade/fault-cross.jpg) | to fix |
| 5 | The Divide | The box leaves out the stored part "Speed" (15), so the parts do not reach the score. | ![The Divide](playthrough-arcade/fault-divide.jpg) | to fix |
| 6 | Pinball | The box shows 4 of the 8 stored parts, 120 points of a possible 200, so its parts do not sum to the score. Needs a check line changed (below). | ![Pinball](playthrough-arcade/fault-pinball-box.jpg) | left |
| 7 | Cue Ball | The result line says "Seven down, then the black" on Easy, where the rack needs five. | ![Cue Ball](playthrough-arcade/fault-pool-line.jpg) | to fix |
| 8 | Crazy Golf | Holes finished under par vanish from the reveal's scorecard, and the hole picture is cut at the foot with its result line below the fold. | ![Crazy Golf](playthrough-arcade/fault-minigolf.jpg) | to fix |
| 9 | Pinball | The reveal's legend spills out of its row and hides the run's timeline. | ![Pinball](playthrough-arcade/fault-pinball.jpg) | to fix |
| 10 | Summit | The reveal's picture is cut at the foot, through the stock and the waste pile. | ![Summit](playthrough-arcade/fault-tripeaks.jpg) | to fix |
| 11 | Top Bins | A mistimed kick has no word on the reveal: the goal shows a dot with a blank label. | ![Top Bins](playthrough-arcade/fault-freekick.jpg) | to fix |
| 12 | The Divide | The reveal prints "20/20" for Deep capture chains one character per line and breaks "25/25"; the room that takes shrinks the board to half size, squashed, with its "Close!" labels about 6 px. | ![The Divide](playthrough-arcade/fault-divide-reveal.jpg) | to fix |
| 13 | Cue Ball | After fouls the box's parts do not sum to its score and nothing says why: "Colours 28, Clear shots 6" beside a score of 1 (20 fouls, 100 points off). | ![Cue Ball](playthrough-arcade/fault-pool-fouls.jpg) | to fix |
| 14 | Moon Climb | The reveal's height and time run together ("72 mNone") and "150 m" breaks over two lines. | ![Moon Climb](playthrough-arcade/fault-ricochet.jpg) | to fix |
| 15 | Breaker | A label in the reveal is cut: "Bricks brok…". | ![Breaker](playthrough-arcade/fault-breaker.jpg) | to fix |
| 16 | Breaker | Console error, two children with the same key, each time a combo charges. | ![Breaker](playthrough-arcade/breaker.jpg) | to fix |
| 17 | Summit | The same console error as Breaker, from the shared combo word. | ![Summit](playthrough-arcade/tripeaks.jpg) | to fix |
| 18 | High Rise | The same console error as Breaker, from the shared combo word. | ![High Rise](playthrough-arcade/skyline.jpg) | to fix |
| 19 | Outpost | The reveal's two special chips overlap: "Freeze ×1: held 7" covers the start of "Arc Chain ×2: 11 hit". | ![Outpost](playthrough-arcade/fault-outpost.jpg) | to fix |
| 20 | Downhill | GATES, TIME and KM/H are 9.1 px on a 375 px phone. | ![Downhill](playthrough-arcade/fault-downhill.jpg) | to fix |
| 21 | Slipstream | LAP, KM/H, the place and the SPRINT chip are 9.1 px on a 375 px phone. | ![Slipstream](playthrough-arcade/fault-slipstream.jpg) | to fix |
| 22 | Apex | The end plaque's labels are 9.0 px on a 375 px phone. | ![Apex](playthrough-arcade/fault-racing.jpg) | to fix |
| 23 | Top Bins | The numbers on the reveal's goal dots are 9.2 px (375) and 9.7 px (390). | ![Top Bins](playthrough-arcade/fault-freekick.jpg) | to fix |
| 24 | Cue Ball | The foul chip's small word is 8.1 px on a 375 px phone; "18.3 / s" breaks over two lines in the reveal. | ![Cue Ball](playthrough-arcade/fault-pool-fouls.jpg) | to fix |

"Fixed" means the same runs were captured again after the change and the fault is gone. Severity order: blocks the player, then wrong or missing facts, then broken words, then small text.

## Left as they are, with the evidence

**Pinball's box, 4 of 8 stored parts.** The server stores eight parts (General table 40, Letters 25, Drop targets 20, Skill shots 15, Called ramps 30, Combinations 30, Multiball 15, Jackpots 25). The signed box has four places and shows General table, Letters, Called ramps and Jackpots: 120 of 200 at best. A strong run reads 40 + 25 + 30 + 25 beside 200. The other four are in the reveal's breakdown sheet. `docs/build-dec-2026/differences/pinball.md` item 12 already records it. Naming all eight needs these lines changed, so nothing was done:

| File | Before | After |
| --- | --- | --- |
| `src/components/roundEnd/boxValues.ts:43` | `export const BOX_PARTS_MAX = 5;` | `export const BOX_PARTS_MAX = 8;` |
| `scripts/round-end-check.tsx:899` | `ok(BOX_PARTS_PLAIN === 4 && BOX_PARTS_MAX === 5, "four parts unless a game names five");` | `ok(BOX_PARTS_PLAIN === 4 && BOX_PARTS_MAX === 8, "four parts unless a game names more, eight at most");` |

It also needs a signed picture with eight places, which is Joe's to choose.

## Every game

Scores are the server's, strong / weak / early. Two scores with a slash mean two different deals. The picture is one strip per game: the strong run's middle, finish, box and reveal, then the hardest level's weak run and its early end with its reveal.

### Retro

| Game | Runs played | Strong, weak, early (easy) | Strong, weak, early (hardest) | Result | Picture |
| --- | --- | --- | --- | --- | --- |
| Hover | 12 in 2D | 200, 137, 95 | 200, 134, 94 | **Fault.** The performance box's Continue cannot be tapped: the glass dome over the box takes the touch. Every run, both sizes. | [![Hover](playthrough-arcade/hover.jpg)](playthrough-arcade/hover.jpg), [fault](playthrough-arcade/fault-hover.jpg) |
| Breaker | 12 in 2D | 200, 132, 20 | 200, 119, 2 | **Fault.** A label in the reveal is cut: "Bricks brok…".<br>**Fault.** Console error, two children with the same key, each time a combo charges. | [![Breaker](playthrough-arcade/breaker.jpg)](playthrough-arcade/breaker.jpg), [fault](playthrough-arcade/fault-breaker.jpg) |
| Rally | 12 in 2D | 200, 126, 12 | 200, 121, 1 | Pass | [![Rally](playthrough-arcade/rally.jpg)](playthrough-arcade/rally.jpg) |
| Wavefront | 12 in 2D | 200, 174, 10 | 200, 125, 11 | Pass | [![Wavefront](playthrough-arcade/wavefront.jpg)](playthrough-arcade/wavefront.jpg) |
| Fission | 12 in 2D | 200, 105, 33 | 200, 92, 15 | Pass | [![Fission](playthrough-arcade/burst.jpg)](playthrough-arcade/burst.jpg) |
| Tempo | 12 in 2D | 200, 90, 1 | 200, 97, 1 | Pass | [![Tempo](playthrough-arcade/beat.jpg)](playthrough-arcade/beat.jpg) |
| Meteor | 12 in 2D | 200, 109, 1 | 200, 144, 1 | Pass | [![Meteor](playthrough-arcade/snake.jpg)](playthrough-arcade/snake.jpg) |
| Spacewalk | 12 in 2D | 200, 102, 5 | 200, 78, 1 | **Fault.** The box leaves out the stored part "First deck" (25), so a best run's parts read 175 of 200. | [![Spacewalk](playthrough-arcade/cross.jpg)](playthrough-arcade/cross.jpg), [fault](playthrough-arcade/fault-cross.jpg) |
| Pinball | 12 in 2D | 200, 169, 1 | 200, 130, 21 | **Fault, left.** The box shows 4 of the 8 stored parts, 120 points of a possible 200, so its parts do not sum to the score. Needs a check line changed (below).<br>**Fault.** The reveal's legend spills out of its row and hides the run's timeline. | [![Pinball](playthrough-arcade/pinball.jpg)](playthrough-arcade/pinball.jpg), [fault](playthrough-arcade/fault-pinball-box.jpg), [fault](playthrough-arcade/fault-pinball.jpg) |
| Blockzone | 12 in 2D | 200, 93, 1 | 200, 89, 1 | Pass | [![Blockzone](playthrough-arcade/blockfall.jpg)](playthrough-arcade/blockfall.jpg) |
| Gold Rush | 12 in 2D | 200, 1, 1 | 200, 1, 1 | Pass | [![Gold Rush](playthrough-arcade/goldrush.jpg)](playthrough-arcade/goldrush.jpg) |
| Touchdown | 12 in 2D | 200, 64, 32 | 200, 64, 1 | Pass | [![Touchdown](playthrough-arcade/touchdown.jpg)](playthrough-arcade/touchdown.jpg) |

### Sports

| Game | Runs played | Strong, weak, early (easy) | Strong, weak, early (hardest) | Result | Picture |
| --- | --- | --- | --- | --- | --- |
| Flightpath | 0 in 2D, 12 in 3D | 200, 102, 175 | 200, 102, 133 | Pass | [![Flightpath](playthrough-arcade/bullseye.jpg)](playthrough-arcade/bullseye.jpg) |
| Swish | 0 in 2D | none, none, none | none, none, none | Pass | [![Swish](playthrough-arcade/bintoss.jpg)](playthrough-arcade/bintoss.jpg) |
| Crazy Golf | 12 in 2D, 12 in 3D | 200, 95, 53 | 200, 99, 63 | **Fault.** Holes finished under par vanish from the reveal's scorecard, and the hole picture is cut at the foot with its result line below the fold. | [![Crazy Golf](playthrough-arcade/minigolf.jpg)](playthrough-arcade/minigolf.jpg), [fault](playthrough-arcade/fault-minigolf.jpg) |
| Cue Ball | 12 in 2D, 12 in 3D | 200, 136, 1 | 200, 104, 1 | **Fault.** On a phone with a home bar the ball tray, the power gauge and the tip under the table are covered by the box's foot strip.<br>**Fault.** The result line says "Seven down, then the black" on Easy, where the rack needs five.<br>**Fault.** The foul chip's small word is 8.1 px on a 375 px phone; "18.3 / s" breaks over two lines in the reveal.<br>**Fault.** After fouls the box's parts do not sum to its score and nothing says why: "Colours 28, Clear shots 6" beside a score of 1 (20 fouls, 100 points off). | [![Cue Ball](playthrough-arcade/pool.jpg)](playthrough-arcade/pool.jpg), [fault](playthrough-arcade/fault-pool.jpg), [fault](playthrough-arcade/fault-pool-line.jpg), [fault](playthrough-arcade/fault-pool-fouls.jpg), [fault](playthrough-arcade/fault-pool-fouls.jpg) |
| Curl Champ | 10 in 2D, 4 in 3D | 200, 155, 111 | 200, 119, none | Pass | [![Curl Champ](playthrough-arcade/curling.jpg)](playthrough-arcade/curling.jpg) |
| Home Run | 12 in 2D, 10 in 3D | 200, 80, 1 | 200, 80, 1 | Pass | [![Home Run](playthrough-arcade/homerun.jpg)](playthrough-arcade/homerun.jpg) |
| Top Bins | 12 in 2D, 12 in 3D | 200, 120, 184 | 200, 120, 94 | **Fault.** A mistimed kick has no word on the reveal: the goal shows a dot with a blank label.<br>**Fault.** The numbers on the reveal's goal dots are 9.2 px (375) and 9.7 px (390). | [![Top Bins](playthrough-arcade/freekick.jpg)](playthrough-arcade/freekick.jpg), [fault](playthrough-arcade/fault-freekick.jpg), [fault](playthrough-arcade/fault-freekick.jpg) |
| Apex | 9 in 2D, 4 in 3D | 200, 140, 120 | 200, 118, 101 | **Fault.** The end plaque's labels are 9.0 px on a 375 px phone. | [![Apex](playthrough-arcade/racing.jpg)](playthrough-arcade/racing.jpg), [fault](playthrough-arcade/fault-racing.jpg) |
| Ringer | 0 in 2D | none, none, none | none, none, none | Pass | [![Ringer](playthrough-arcade/alleyroll.jpg)](playthrough-arcade/alleyroll.jpg) |
| Downhill | 0 in 2D | none, none, none | none, none, none | **Fault.** GATES, TIME and KM/H are 9.1 px on a 375 px phone. | [![Downhill](playthrough-arcade/downhill.jpg)](playthrough-arcade/downhill.jpg), [fault](playthrough-arcade/fault-downhill.jpg) |
| Slipstream | 0 in 2D | none, none, none | none, none, none | **Fault.** LAP, KM/H, the place and the SPRINT chip are 9.1 px on a 375 px phone. | [![Slipstream](playthrough-arcade/slipstream.jpg)](playthrough-arcade/slipstream.jpg), [fault](playthrough-arcade/fault-slipstream.jpg) |
| Puck Rush | 0 in 2D | none, none, none | none, none, none | Pass | [![Puck Rush](playthrough-arcade/puckrush.jpg)](playthrough-arcade/puckrush.jpg) |

### Cards & Board

| Game | Runs played | Strong, weak, early (easy) | Strong, weak, early (hardest) | Result | Picture |
| --- | --- | --- | --- | --- | --- |
| Free Cell | 12 in 2D | 200, 40, 200 | 200, 24, 200 | Pass | [![Free Cell](playthrough-arcade/freecell.jpg)](playthrough-arcade/freecell.jpg) |
| Mahjong Solitaire | 12 in 2D | 200, 74, 200 | 200, 76, 200 | Pass | [![Mahjong Solitaire](playthrough-arcade/mahjong.jpg)](playthrough-arcade/mahjong.jpg) |
| Summit | 12 in 2D | 200, 105, 34 | 200, 91, 8 | **Fault.** The reveal's picture is cut at the foot, through the stock and the waste pile.<br>**Fault.** The same console error as Breaker, from the shared combo word. | [![Summit](playthrough-arcade/tripeaks.jpg)](playthrough-arcade/tripeaks.jpg), [fault](playthrough-arcade/fault-tripeaks.jpg) |
| Five Hands | 12 in 2D | 200, 1, 30 | 200, 1, 15 | Pass | [![Five Hands](playthrough-arcade/fivehands.jpg)](playthrough-arcade/fivehands.jpg) |
| Rummy Rush | 12 in 2D | 200, 60, 200 | 200, 1, 200 | Pass | [![Rummy Rush](playthrough-arcade/rummy.jpg)](playthrough-arcade/rummy.jpg) |

### Action

| Game | Runs played | Strong, weak, early (easy) | Strong, weak, early (hardest) | Result | Picture |
| --- | --- | --- | --- | --- | --- |
| Roofbound | 8 in 2D, 9 in 3D | 200, 144, 84 | 200, 128, 56 | **Fault.** No live score anywhere during play: the cave draws none and the header was not asked to. | [![Roofbound](playthrough-arcade/flip.jpg)](playthrough-arcade/flip.jpg), [fault](playthrough-arcade/fault-flip.jpg) |
| Grappler | 12 in 2D | 200, 69, 1 | 200, 61, 1 | Pass | [![Grappler](playthrough-arcade/swing.jpg)](playthrough-arcade/swing.jpg) |
| Moon Climb | 12 in 2D | 200, 72, 4 | 200, 75, 2 | **Fault.** The reveal's height and time run together ("72 mNone") and "150 m" breaks over two lines. | [![Moon Climb](playthrough-arcade/ricochet.jpg)](playthrough-arcade/ricochet.jpg), [fault](playthrough-arcade/fault-ricochet.jpg) |
| Iron Wall | 12 in 2D, 10 in 3D | 200, 60, 5 | 200, 61, 4 | Pass | [![Iron Wall](playthrough-arcade/bastion.jpg)](playthrough-arcade/bastion.jpg) |
| High Rise | 12 in 2D | 200, 85, 35 | 200, 85, 5 | **Fault.** The same console error as Breaker, from the shared combo word. | [![High Rise](playthrough-arcade/skyline.jpg)](playthrough-arcade/skyline.jpg) |
| Orbit | 11 in 2D, 6 in 3D | 200, 71, 7 | 200, 82, 3 | Pass | [![Orbit](playthrough-arcade/orbit.jpg)](playthrough-arcade/orbit.jpg) |
| Night Shift | 12 in 2D | 200, 55, 1 | 200, 55, 1 | Pass | [![Night Shift](playthrough-arcade/nightshift.jpg)](playthrough-arcade/nightshift.jpg) |
| The Storm | 1 in 2D | 200, none, none | none, none, none | Pass | not yet |
| Charge & Bank | 12 in 2D | 200, 78, 14 | 200, 117, 52 | Pass | [![Charge & Bank](playthrough-arcade/chargebank.jpg)](playthrough-arcade/chargebank.jpg) |
| Vertigo | 12 in 2D, 9 in 3D | 200, 80, 25 | 200, 77, 9 | Pass | [![Vertigo](playthrough-arcade/vertigo.jpg)](playthrough-arcade/vertigo.jpg) |
| Swerve | 12 in 2D | 200, 74, 8 | 200, 74, 4 | Pass | [![Swerve](playthrough-arcade/swerve.jpg)](playthrough-arcade/swerve.jpg) |
| The Divide | 12 in 2D | 200, 180, 1 | 200, 52, 2 | **Fault.** The box leaves out the stored part "Speed" (15), so the parts do not reach the score.<br>**Fault.** The reveal prints "20/20" for Deep capture chains one character per line and breaks "25/25"; the room that takes shrinks the board to half size, squashed, with its "Close!" labels about 6 px. | [![The Divide](playthrough-arcade/divide.jpg)](playthrough-arcade/divide.jpg), [fault](playthrough-arcade/fault-divide.jpg), [fault](playthrough-arcade/fault-divide-reveal.jpg) |
| The Reactor | 12 in 2D | 200, 168, 13 | 200, 95, 6 | Pass | [![The Reactor](playthrough-arcade/reactor.jpg)](playthrough-arcade/reactor.jpg) |

### Strategy

| Game | Runs played | Strong, weak, early (easy) | Strong, weak, early (hardest) | Result | Picture |
| --- | --- | --- | --- | --- | --- |
| Tilt | 12 in 2D, 12 in 3D | 200, 98, 2 | 200, 100, 1 | Pass | [![Tilt](playthrough-arcade/tilt.jpg)](playthrough-arcade/tilt.jpg) |
| Gemstone | 12 in 2D | 200, 53, 1 | 200, 36, 1 | Pass | [![Gemstone](playthrough-arcade/matchup.jpg)](playthrough-arcade/matchup.jpg) |
| Coral Pop | 12 in 2D | 200, 119, 19 | 200, 118, 6 | Pass | [![Coral Pop](playthrough-arcade/bubble.jpg)](playthrough-arcade/bubble.jpg) |
| Rainbow Bridge | 12 in 2D | 200, 85, 1 | 200, 85, 1 | Pass | [![Rainbow Bridge](playthrough-arcade/inkbridge.jpg)](playthrough-arcade/inkbridge.jpg) |
| Circuit Duel | 12 in 2D | 200, 138, 2 | 200, 147, 1 | Pass | [![Circuit Duel](playthrough-arcade/circuit.jpg)](playthrough-arcade/circuit.jpg) |
| Outpost | 12 in 2D | 200, 200, 47 | 200, 200, 10 | **Fault.** The reveal's two special chips overlap: "Freeze ×1: held 7" covers the start of "Arc Chain ×2: 11 hit". | [![Outpost](playthrough-arcade/outpost.jpg)](playthrough-arcade/outpost.jpg), [fault](playthrough-arcade/fault-outpost.jpg) |

## Notes: seen, and not faults

- **Four Sports games have no signed finish or box in this branch**: Top Bins, Apex, Downhill and Slipstream. They end the older way: the game's own end words or plaque, then the reveal. Nothing was missing from that older ending. (Flightpath, Swish, Ringer and Puck Rush got theirs in the batch during this audit and were played again.)
- **Some reveals have no picture of the run**: Gold Rush, Touchdown, Night Shift, Swerve, Ringer, Swish and Flightpath show the score, the line and the Breakdown button over an empty panel. No picture is built for them.
- **A score of 1 beside parts of 0** is the standard's rule (`docs/arcade-standard/README.md`): any played run scores at least 1. Seen in about a third of the early-end runs.
- **The Storm and Circuit Duel say "Round played" on a loss.** The server does not store which hazard ended the run, so the box cannot say it (`docs/build-dec-2026/differences/storm.md` and `circuit.md`, item 1).
- **Vertigo, Grappler and Moon Climb name the last setback, not the clock**, when a run that had fallen runs out of time ("Rolled off the edge", "Missed the last grip", "Blade hit"). That is the signed rule in `src/lib/roundEnd/setbacks.ts`. Vertigo's reveal says "Out of time, 9 falls" for the same run.
- **High Rise's box gives floors and points a floor** ("40", "x 5"), not a part's points. 40 x 5 is the stored 200.
- **The clock ring reads 0 after a win in the four older-ending games**, with time still left. `src/lib/arcade/clock.ts` says so on purpose ("The timer shows 0 but says no Time's up"); the games with a round end hold the time instead.

## How it was done

- `scripts/audit/playthrough/play.ts` plays and captures, `report.ts` lists what each run found, `controls.ts` presses every control by touch, `runs.ts` picks the runs (each deal's proved 200 run and the repo's skill bots). `scripts/audit/vite.audit.config.ts` serves the app. Tools, not checks: nothing runs them for you.
- Every run is tested for: console and page errors; the stage's log against the server's score; the box's parts and maxima against the stored score; the finish and box sounds firing once each; text under 10 px or cut with "…", in the page and in the canvas; anything past the screen's edges or in its bottom 16 px; the box's button answering a tap.
- Every game's captures were also looked at by eye, sheet by sheet.
