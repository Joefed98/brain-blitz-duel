# Arcade playthrough, 24 December 2026

Every arcade game in the catalogue (48), played in the real app in Chromium at 375x667 and 390x844 (47 px notch, 34 px home bar), on Easy and Expert, three ways: a strong run, a weak run and a run that ends early. The 17 games with a 3D view were played in 3D and again in the 2D fallback. **780 runs**, and with the replays after each fix more than 1,300 in all. Each run was a real Practice round: the tool feeds a recorded or proved input log to the game's own stage, the stage sends its own log, and the real server function grades it.

This looks for faults only, not for differences from the mockups. It proves nothing about a real phone: Joe does that testing.

**Result: 37 faults in 24 games. All are fixed on this branch.** In 780 of 780 runs the sim's score, the server's stored score, the performance box (where the game has one) and the answer reveal all show the same number.

## The faults, most serious first

| | Game | Fault | Picture (before) | Now |
| --- | --- | --- | --- | --- |
| 1 | The Storm | The page freezes for good as the answer reveal opens, when three hits were taken close together near the right edge: the picture looks for a free place for the hit's number in a loop that never ends. It hung on every try with that deal. | ![The Storm](playthrough-arcade/fault-storm-freeze.jpg) | ![The Storm](playthrough-arcade/after-storm-freeze.jpg) |
| 2 | Hover | The performance box's Continue cannot be tapped: the glass dome over the box takes the touch. Every run, both sizes. | ![Hover](playthrough-arcade/fault-hover.jpg) | ![Hover](playthrough-arcade/after-hover.jpg) |
| 3 | Roofbound | No live score anywhere during play: the cave draws none and the header was not asked to. | ![Roofbound](playthrough-arcade/fault-flip.jpg) | ![Roofbound](playthrough-arcade/after-flip.jpg) |
| 4 | Cue Ball | On a phone with a home bar the ball tray, the power gauge and the tip under the table are covered by the box's foot strip. | ![Cue Ball](playthrough-arcade/fault-pool.jpg) | ![Cue Ball](playthrough-arcade/after-pool.jpg) |
| 5 | Apex | In 3D the picture is far wider than the screen: at 390 the car, the lap clock and the pedals are off it, and at 375 the lap, clock and speed chips are cut. The shared stage clears the width of a canvas that already fills the screen. | ![Apex](playthrough-arcade/fault-racing-3d.jpg) | ![Apex](playthrough-arcade/after-racing-3d.jpg) |
| 6 | Five Hands | A crash in the drawing (a corner radius below 0) with the phone on its side: most of the table is not drawn. Not seen upright. | ![Five Hands](playthrough-arcade/fault-fivehands-side.jpg) | ![Five Hands](playthrough-arcade/after-fivehands-side.jpg) |
| 7 | Rally | The same kind of crash (a target ring's radius below 0) with the phone on its side: the play area goes black. Not seen upright. | ![Rally](playthrough-arcade/fault-rally-side.jpg) | ![Rally](playthrough-arcade/after-rally-side.jpg) |
| 8 | Spacewalk | The box leaves out the stored part "First deck" (25), so a best run's parts read 175 of 200. | ![Spacewalk](playthrough-arcade/fault-cross.jpg) | ![Spacewalk](playthrough-arcade/after-cross.jpg) |
| 9 | The Divide | The box leaves out the stored part "Speed" (15), so the parts do not reach the score. | ![The Divide](playthrough-arcade/fault-divide.jpg) | ![The Divide](playthrough-arcade/after-divide.jpg) |
| 10 | Pinball | The box shows 4 of the 8 stored parts, 120 points of a possible 200, so its parts do not sum to the score. | ![Pinball](playthrough-arcade/fault-pinball-box.jpg) | ![Pinball](playthrough-arcade/after-pinball-box.jpg) |
| 11 | Cue Ball | The result line says "Seven down, then the black" on Easy, where the rack needs five. | ![Cue Ball](playthrough-arcade/fault-pool-line.jpg) | ![Cue Ball](playthrough-arcade/after-pool-line.jpg) |
| 12 | Crazy Golf | Holes finished under par vanish from the reveal's scorecard, and the hole picture is cut at the foot with its result line below the fold. | ![Crazy Golf](playthrough-arcade/fault-minigolf.jpg) | ![Crazy Golf](playthrough-arcade/after-minigolf.jpg) |
| 13 | Pinball | The reveal's legend spills out of its row and hides the run's timeline. | ![Pinball](playthrough-arcade/fault-pinball.jpg) | ![Pinball](playthrough-arcade/after-pinball.jpg) |
| 14 | Summit | The reveal's picture is cut at the foot, through the stock and the waste pile. | ![Summit](playthrough-arcade/fault-tripeaks.jpg) | ![Summit](playthrough-arcade/after-tripeaks.jpg) |
| 15 | Top Bins | A mistimed kick has no word on the reveal: the goal shows a dot with a blank label. | ![Top Bins](playthrough-arcade/fault-freekick.jpg) | ![Top Bins](playthrough-arcade/after-freekick.jpg) |
| 16 | The Divide | The reveal prints "20/20" for Deep capture chains one character per line and breaks "25/25"; the room that takes shrinks the board to half size, squashed, with its "Close!" labels about 6 px. | ![The Divide](playthrough-arcade/fault-divide-reveal.jpg) | ![The Divide](playthrough-arcade/after-divide-reveal.jpg) |
| 17 | Cue Ball | After fouls the box's parts do not sum to its score and nothing says why: "Colours 28, Clear shots 6" beside a score of 1 (20 fouls, 100 points off). | ![Cue Ball](playthrough-arcade/fault-pool-fouls.jpg) | ![Cue Ball](playthrough-arcade/after-pool-fouls.jpg) |
| 18 | Moon Climb | The reveal's height and time run together ("72 mNone") and "150 m" breaks over two lines. | ![Moon Climb](playthrough-arcade/fault-ricochet.jpg) | ![Moon Climb](playthrough-arcade/after-ricochet.jpg) |
| 19 | Breaker | A label in the reveal is cut: "Bricks brok…". | ![Breaker](playthrough-arcade/fault-breaker.jpg) | ![Breaker](playthrough-arcade/after-breaker.jpg) |
| 20 | Breaker | Console error, two children with the same key, each time a combo charges. | console only | console only |
| 21 | Summit | The same console error as Breaker, from the shared combo word. | console only | console only |
| 22 | High Rise | The same console error as Breaker, from the shared combo word. | console only | console only |
| 23 | Outpost | The reveal's two special chips overlap: "Freeze ×1: held 7" covers the start of "Arc Chain ×2: 11 hit". | ![Outpost](playthrough-arcade/fault-outpost.jpg) | ![Outpost](playthrough-arcade/after-outpost.jpg) |
| 24 | Curl Champ | Wrong words on a win: a run of 150 to 199 celebrates a win, then its box says "Time ran out before release". | ![Curl Champ](playthrough-arcade/fault-curling-line.jpg) | ![Curl Champ](playthrough-arcade/after-curling-line.jpg) |
| 25 | Ringer | Wrong words on a win: a run that wins on the clock says "Time ran out after 8 balls" in its box. | ![Ringer](playthrough-arcade/fault-alleyroll-line.jpg) | ![Ringer](playthrough-arcade/after-alleyroll-line.jpg) |
| 26 | Flightpath | Wrong words on a win: a run that wins on the clock says "Time expired after 100 ring points" in its box. | ![Flightpath](playthrough-arcade/fault-bullseye-line.jpg) | ![Flightpath](playthrough-arcade/after-bullseye-line.jpg) |
| 27 | Downhill | GATES, TIME and KM/H are 9.1 px on a 375 px phone. | ![Downhill](playthrough-arcade/fault-downhill.jpg) | ![Downhill](playthrough-arcade/after-downhill.jpg) |
| 28 | Slipstream | LAP, KM/H, the place and the SPRINT chip are 9.1 px on a 375 px phone. | ![Slipstream](playthrough-arcade/fault-slipstream.jpg) | ![Slipstream](playthrough-arcade/after-slipstream.jpg) |
| 29 | Apex | The end plaque's labels are 9.0 px on a 375 px phone. | ![Apex](playthrough-arcade/fault-racing.jpg) | ![Apex](playthrough-arcade/after-racing.jpg) |
| 30 | Top Bins | The numbers on the reveal's goal dots are 9.2 px (375) and 9.7 px (390). | ![Top Bins](playthrough-arcade/fault-freekick.jpg) | ![Top Bins](playthrough-arcade/after-freekick.jpg) |
| 31 | Cue Ball | The foul chip's small word is 8.1 px on a 375 px phone; "18.3 / s" breaks over two lines in the reveal. | ![Cue Ball](playthrough-arcade/fault-pool-fouls.jpg) | ![Cue Ball](playthrough-arcade/after-pool-fouls.jpg) |
| 32 | The Storm | The numbers in the reveal picture's hits are 5.5 px. | ![The Storm](playthrough-arcade/fault-storm-hits.jpg) | ![The Storm](playthrough-arcade/after-storm-hits.jpg) |
| 33 | Circuit Duel | The numbers on the reveal picture's sources are 8.0 px on a 375 px phone. | ![Circuit Duel](playthrough-arcade/fault-circuit.jpg) | ![Circuit Duel](playthrough-arcade/after-circuit.jpg) |
| 34 | Curl Champ | The throw numbers on the reveal picture's stones are 8.6 px on a 375 px phone. | ![Curl Champ](playthrough-arcade/fault-curling.jpg) | ![Curl Champ](playthrough-arcade/after-curling.jpg) |
| 35 | Crazy Golf | The number on the reveal picture's flag is 6 to 8 px on the longer holes, and a stroke's number 9.7 px. | ![Crazy Golf](playthrough-arcade/fault-minigolf-flag.jpg) | ![Crazy Golf](playthrough-arcade/after-minigolf-flag.jpg) |
| 36 | The Reactor | The words in the reveal picture ("Heat held in band", "30 s") are 9.7 px on a 375 px phone. | ![The Reactor](playthrough-arcade/fault-reactor.jpg) | ![The Reactor](playthrough-arcade/after-reactor.jpg) |
| 37 | Circuit Duel | On a 375x667 phone the overdrive strip answers a finger over 39 px, under the 44 px every control must have. | ![Circuit Duel](playthrough-arcade/fault-circuit-od.jpg) | ![Circuit Duel](playthrough-arcade/after-circuit-od.jpg) |

"Fixed" means the same runs were captured again after the change and the fault is gone. Severity order: blocks the player, then wrong or missing facts, then broken words, then small text.

## Pinball's box: eight stored parts on four bumpers

The server stores eight parts and the box has four bumpers. Joe, 25 December 2026: no eight-line box; four lines, each the sum of related stored parts. The pairs are the signed picture's own:

| Bumper | Stored parts added up | At best |
| --- | --- | --- |
| Table + skill | General table 40, Skill shots 15 | 55 |
| Letters + drops | Letters 25, Drop targets 20 | 45 |
| Ramps + combos | Called ramps 30, Combinations 30 | 60 |
| Multi + jackpots | Multiball 15, Jackpots 25 | 40 |

60 of the dealt proof runs (15 a level), each stopped at nine points, were graded by the server: in 537 of 540 the four add up to the stored score exactly. The other 3 are the standard's minimum: a played run that earned nothing stores 1, with every part 0. No check line and no limit was changed; the reveal's breakdown still lists all eight.

## Every game

Scores are the server's, strong / weak / early. Two scores with a slash mean two different deals. The picture is one strip per game, as it plays now: the strong run's middle, finish, box and reveal, then the hardest level's weak run and its early end with its reveal.

### Retro

| Game | Runs played | Strong, weak, early (easy) | Strong, weak, early (hardest) | Result | Picture |
| --- | --- | --- | --- | --- | --- |
| Hover | 12 in 2D | 200, 137, 95 | 200, 134, 94 | **Fixed.** The performance box's Continue cannot be tapped: the glass dome over the box takes the touch. Every run, both sizes. | [![Hover](playthrough-arcade/hover.jpg)](playthrough-arcade/hover.jpg), [fault](playthrough-arcade/fault-hover.jpg) |
| Breaker | 12 in 2D | 200, 132, 20 | 200, 119, 2 | **Fixed.** A label in the reveal is cut: "Bricks brok…".<br>**Fixed.** Console error, two children with the same key, each time a combo charges. | [![Breaker](playthrough-arcade/breaker.jpg)](playthrough-arcade/breaker.jpg), [fault](playthrough-arcade/fault-breaker.jpg) |
| Rally | 12 in 2D | 200, 126, 12 | 200, 121, 1 | **Fixed.** The same kind of crash (a target ring's radius below 0) with the phone on its side: the play area goes black. Not seen upright. | [![Rally](playthrough-arcade/rally.jpg)](playthrough-arcade/rally.jpg), [fault](playthrough-arcade/fault-rally-side.jpg) |
| Wavefront | 12 in 2D | 200, 174, 10 | 200, 125, 11 | Pass | [![Wavefront](playthrough-arcade/wavefront.jpg)](playthrough-arcade/wavefront.jpg) |
| Fission | 12 in 2D | 200, 105, 33 | 200, 92, 15 | Pass | [![Fission](playthrough-arcade/burst.jpg)](playthrough-arcade/burst.jpg) |
| Tempo | 12 in 2D | 200, 90, 1 | 200, 97, 1 | Pass | [![Tempo](playthrough-arcade/beat.jpg)](playthrough-arcade/beat.jpg) |
| Meteor | 12 in 2D | 200, 109, 1 | 200, 144, 1 | Pass | [![Meteor](playthrough-arcade/snake.jpg)](playthrough-arcade/snake.jpg) |
| Spacewalk | 12 in 2D | 200, 102, 5 | 200, 78, 1 | **Fixed.** The box leaves out the stored part "First deck" (25), so a best run's parts read 175 of 200. | [![Spacewalk](playthrough-arcade/cross.jpg)](playthrough-arcade/cross.jpg), [fault](playthrough-arcade/fault-cross.jpg) |
| Pinball | 12 in 2D | 200, 169, 1 | 200, 130, 21 | **Fixed.** The box shows 4 of the 8 stored parts, 120 points of a possible 200, so its parts do not sum to the score.<br>**Fixed.** The reveal's legend spills out of its row and hides the run's timeline. | [![Pinball](playthrough-arcade/pinball.jpg)](playthrough-arcade/pinball.jpg), [fault](playthrough-arcade/fault-pinball-box.jpg), [fault](playthrough-arcade/fault-pinball.jpg) |
| Blockzone | 12 in 2D | 200, 93, 1 | 200, 89, 1 | Pass | [![Blockzone](playthrough-arcade/blockfall.jpg)](playthrough-arcade/blockfall.jpg) |
| Gold Rush | 12 in 2D | 200, 1, 1 | 200, 1, 1 | Pass | [![Gold Rush](playthrough-arcade/goldrush.jpg)](playthrough-arcade/goldrush.jpg) |
| Touchdown | 12 in 2D | 200, 64, 32 | 200, 64, 1 | Pass | [![Touchdown](playthrough-arcade/touchdown.jpg)](playthrough-arcade/touchdown.jpg) |

### Sports

| Game | Runs played | Strong, weak, early (easy) | Strong, weak, early (hardest) | Result | Picture |
| --- | --- | --- | --- | --- | --- |
| Flightpath | 12 in 2D, 12 in 3D | 200, 102, 175 | 200, 102, 133 | **Fixed.** Wrong words on a win: a run that wins on the clock says "Time expired after 100 ring points" in its box. | [![Flightpath](playthrough-arcade/bullseye.jpg)](playthrough-arcade/bullseye.jpg), [fault](playthrough-arcade/fault-bullseye-line.jpg) |
| Swish | 12 in 2D, 12 in 3D | 200, 100, 20 | 200, 120, 75 | Pass | [![Swish](playthrough-arcade/bintoss.jpg)](playthrough-arcade/bintoss.jpg) |
| Crazy Golf | 12 in 2D, 12 in 3D | 200, 95/97, 53/59 | 200, 120/99, 20/63 | **Fixed.** Holes finished under par vanish from the reveal's scorecard, and the hole picture is cut at the foot with its result line below the fold.<br>**Fixed.** The number on the reveal picture's flag is 6 to 8 px on the longer holes, and a stroke's number 9.7 px. | [![Crazy Golf](playthrough-arcade/minigolf.jpg)](playthrough-arcade/minigolf.jpg), [fault](playthrough-arcade/fault-minigolf.jpg), [fault](playthrough-arcade/fault-minigolf-flag.jpg) |
| Cue Ball | 12 in 2D, 12 in 3D | 200, 136, 1 | 200, 104, 1 | **Fixed.** On a phone with a home bar the ball tray, the power gauge and the tip under the table are covered by the box's foot strip.<br>**Fixed.** The result line says "Seven down, then the black" on Easy, where the rack needs five.<br>**Fixed.** The foul chip's small word is 8.1 px on a 375 px phone; "18.3 / s" breaks over two lines in the reveal.<br>**Fixed.** After fouls the box's parts do not sum to its score and nothing says why: "Colours 28, Clear shots 6" beside a score of 1 (20 fouls, 100 points off). | [![Cue Ball](playthrough-arcade/pool.jpg)](playthrough-arcade/pool.jpg), [fault](playthrough-arcade/fault-pool.jpg), [fault](playthrough-arcade/fault-pool-line.jpg), [fault](playthrough-arcade/fault-pool-fouls.jpg), [fault](playthrough-arcade/fault-pool-fouls.jpg) |
| Curl Champ | 12 in 2D, 12 in 3D | 200, 155, 111 | 200, 119, 115 | **Fixed.** The throw numbers on the reveal picture's stones are 8.6 px on a 375 px phone.<br>**Fixed.** Wrong words on a win: a run of 150 to 199 celebrates a win, then its box says "Time ran out before release". | [![Curl Champ](playthrough-arcade/curling.jpg)](playthrough-arcade/curling.jpg), [fault](playthrough-arcade/fault-curling.jpg), [fault](playthrough-arcade/fault-curling-line.jpg) |
| Home Run | 12 in 2D, 12 in 3D | 200, 80, 1 | 200, 80, 1 | Pass | [![Home Run](playthrough-arcade/homerun.jpg)](playthrough-arcade/homerun.jpg) |
| Top Bins | 12 in 2D, 12 in 3D | 200, 120, 184 | 200, 120, 94 | **Fixed.** A mistimed kick has no word on the reveal: the goal shows a dot with a blank label.<br>**Fixed.** The numbers on the reveal's goal dots are 9.2 px (375) and 9.7 px (390). | [![Top Bins](playthrough-arcade/freekick.jpg)](playthrough-arcade/freekick.jpg), [fault](playthrough-arcade/fault-freekick.jpg), [fault](playthrough-arcade/fault-freekick.jpg) |
| Apex | 12 in 2D, 12 in 3D | 200, 140, 120 | 200, 118, 101 | **Fixed.** The end plaque's labels are 9.0 px on a 375 px phone.<br>**Fixed.** In 3D the picture is far wider than the screen: at 390 the car, the lap clock and the pedals are off it, and at 375 the lap, clock and speed chips are cut. The shared stage clears the width of a canvas that already fills the screen. | [![Apex](playthrough-arcade/racing.jpg)](playthrough-arcade/racing.jpg), [fault](playthrough-arcade/fault-racing.jpg), [fault](playthrough-arcade/fault-racing-3d.jpg) |
| Ringer | 12 in 2D, 12 in 3D | 200, 120, 100 | 200, 120, 86 | **Fixed.** Wrong words on a win: a run that wins on the clock says "Time ran out after 8 balls" in its box. | [![Ringer](playthrough-arcade/alleyroll.jpg)](playthrough-arcade/alleyroll.jpg), [fault](playthrough-arcade/fault-alleyroll-line.jpg) |
| Downhill | 12 in 2D, 12 in 3D | 200, 156, 150 | 200, 150, 26 | **Fixed.** GATES, TIME and KM/H are 9.1 px on a 375 px phone. | [![Downhill](playthrough-arcade/downhill.jpg)](playthrough-arcade/downhill.jpg), [fault](playthrough-arcade/fault-downhill.jpg) |
| Slipstream | 12 in 2D, 12 in 3D | 200, 177, 194 | 200, 172, 190 | **Fixed.** LAP, KM/H, the place and the SPRINT chip are 9.1 px on a 375 px phone. | [![Slipstream](playthrough-arcade/slipstream.jpg)](playthrough-arcade/slipstream.jpg), [fault](playthrough-arcade/fault-slipstream.jpg) |
| Puck Rush | 12 in 2D, 12 in 3D | 200, 90, 195 | 200, 90, 1 | Pass | [![Puck Rush](playthrough-arcade/puckrush.jpg)](playthrough-arcade/puckrush.jpg) |

### Cards & Board

| Game | Runs played | Strong, weak, early (easy) | Strong, weak, early (hardest) | Result | Picture |
| --- | --- | --- | --- | --- | --- |
| Free Cell | 12 in 2D | 200, 40, 200 | 200, 24, 200 | Pass | [![Free Cell](playthrough-arcade/freecell.jpg)](playthrough-arcade/freecell.jpg) |
| Mahjong Solitaire | 12 in 2D | 200, 74, 200 | 200, 76, 200 | Pass | [![Mahjong Solitaire](playthrough-arcade/mahjong.jpg)](playthrough-arcade/mahjong.jpg) |
| Summit | 12 in 2D | 200, 92, 46 | 200, 95, 1 | **Fixed.** The reveal's picture is cut at the foot, through the stock and the waste pile.<br>**Fixed.** The same console error as Breaker, from the shared combo word. | [![Summit](playthrough-arcade/tripeaks.jpg)](playthrough-arcade/tripeaks.jpg), [fault](playthrough-arcade/fault-tripeaks.jpg) |
| Five Hands | 12 in 2D | 200, 1, 30 | 200, 1, 15 | **Fixed.** A crash in the drawing (a corner radius below 0) with the phone on its side: most of the table is not drawn. Not seen upright. | [![Five Hands](playthrough-arcade/fivehands.jpg)](playthrough-arcade/fivehands.jpg), [fault](playthrough-arcade/fault-fivehands-side.jpg) |
| Rummy Rush | 12 in 2D | 200, 60, 200 | 200, 1, 200 | Pass | [![Rummy Rush](playthrough-arcade/rummy.jpg)](playthrough-arcade/rummy.jpg) |

### Action

| Game | Runs played | Strong, weak, early (easy) | Strong, weak, early (hardest) | Result | Picture |
| --- | --- | --- | --- | --- | --- |
| Roofbound | 12 in 2D, 12 in 3D | 200, 144, 84 | 200, 128, 56 | **Fixed.** No live score anywhere during play: the cave draws none and the header was not asked to. | [![Roofbound](playthrough-arcade/flip.jpg)](playthrough-arcade/flip.jpg), [fault](playthrough-arcade/fault-flip.jpg) |
| Grappler | 12 in 2D | 200, 69, 1 | 200, 61, 1 | Pass | [![Grappler](playthrough-arcade/swing.jpg)](playthrough-arcade/swing.jpg) |
| Moon Climb | 12 in 2D | 200, 72, 4 | 200, 75, 2 | **Fixed.** The reveal's height and time run together ("72 mNone") and "150 m" breaks over two lines. | [![Moon Climb](playthrough-arcade/ricochet.jpg)](playthrough-arcade/ricochet.jpg), [fault](playthrough-arcade/fault-ricochet.jpg) |
| Iron Wall | 12 in 2D, 12 in 3D | 200, 60, 5 | 200, 61, 4 | Pass | [![Iron Wall](playthrough-arcade/bastion.jpg)](playthrough-arcade/bastion.jpg) |
| High Rise | 12 in 2D | 200, 85, 35 | 200, 85, 5 | **Fixed.** The same console error as Breaker, from the shared combo word. | [![High Rise](playthrough-arcade/skyline.jpg)](playthrough-arcade/skyline.jpg) |
| Orbit | 12 in 2D, 12 in 3D | 200, 71, 7 | 200, 82, 3 | Pass | [![Orbit](playthrough-arcade/orbit.jpg)](playthrough-arcade/orbit.jpg) |
| Night Shift | 12 in 2D | 200, 55, 1 | 200, 55, 1 | Pass | [![Night Shift](playthrough-arcade/nightshift.jpg)](playthrough-arcade/nightshift.jpg) |
| The Storm | 12 in 2D | 200, 104, 17 | 180, 96, 8 | **Fixed.** The page freezes for good as the answer reveal opens, when three hits were taken close together near the right edge: the picture looks for a free place for the hit's number in a loop that never ends. It hung on every try with that deal.<br>**Fixed.** The numbers in the reveal picture's hits are 5.5 px. | [![The Storm](playthrough-arcade/storm.jpg)](playthrough-arcade/storm.jpg), [fault](playthrough-arcade/fault-storm-freeze.jpg), [fault](playthrough-arcade/fault-storm-hits.jpg) |
| Charge & Bank | 12 in 2D | 200, 78, 14 | 200, 117, 52 | Pass | [![Charge & Bank](playthrough-arcade/chargebank.jpg)](playthrough-arcade/chargebank.jpg) |
| Vertigo | 12 in 2D, 12 in 3D | 200, 80, 25 | 200, 77, 9 | Pass | [![Vertigo](playthrough-arcade/vertigo.jpg)](playthrough-arcade/vertigo.jpg) |
| Swerve | 12 in 2D | 200, 74, 8 | 200, 74, 4 | Pass | [![Swerve](playthrough-arcade/swerve.jpg)](playthrough-arcade/swerve.jpg) |
| The Divide | 12 in 2D | 200, 180, 1 | 200, 72, 1 | **Fixed.** The box leaves out the stored part "Speed" (15), so the parts do not reach the score.<br>**Fixed.** The reveal prints "20/20" for Deep capture chains one character per line and breaks "25/25"; the room that takes shrinks the board to half size, squashed, with its "Close!" labels about 6 px. | [![The Divide](playthrough-arcade/divide.jpg)](playthrough-arcade/divide.jpg), [fault](playthrough-arcade/fault-divide.jpg), [fault](playthrough-arcade/fault-divide-reveal.jpg) |
| The Reactor | 12 in 2D | 200, 111, 8 | 200, 119, 17 | **Fixed.** The words in the reveal picture ("Heat held in band", "30 s") are 9.7 px on a 375 px phone. | [![The Reactor](playthrough-arcade/reactor.jpg)](playthrough-arcade/reactor.jpg), [fault](playthrough-arcade/fault-reactor.jpg) |

### Strategy

| Game | Runs played | Strong, weak, early (easy) | Strong, weak, early (hardest) | Result | Picture |
| --- | --- | --- | --- | --- | --- |
| Tilt | 12 in 2D, 12 in 3D | 200, 98, 2 | 200, 100, 1 | Pass | [![Tilt](playthrough-arcade/tilt.jpg)](playthrough-arcade/tilt.jpg) |
| Gemstone | 12 in 2D | 200, 53, 1 | 200, 36, 1 | Pass | [![Gemstone](playthrough-arcade/matchup.jpg)](playthrough-arcade/matchup.jpg) |
| Coral Pop | 12 in 2D | 200, 119, 19 | 200, 118, 6 | Pass | [![Coral Pop](playthrough-arcade/bubble.jpg)](playthrough-arcade/bubble.jpg) |
| Rainbow Bridge | 12 in 2D | 200, 85, 1 | 200, 85, 1 | Pass | [![Rainbow Bridge](playthrough-arcade/inkbridge.jpg)](playthrough-arcade/inkbridge.jpg) |
| Circuit Duel | 12 in 2D | 200, 135, 2 | 200, 151, 3 | **Fixed.** The numbers on the reveal picture's sources are 8.0 px on a 375 px phone.<br>**Fixed.** On a 375x667 phone the overdrive strip answers a finger over 39 px, under the 44 px every control must have. | [![Circuit Duel](playthrough-arcade/circuit.jpg)](playthrough-arcade/circuit.jpg), [fault](playthrough-arcade/fault-circuit.jpg), [fault](playthrough-arcade/fault-circuit-od.jpg) |
| Outpost | 12 in 2D | 200, 200, 47 | 200, 200, 10 | **Fixed.** The reveal's two special chips overlap: "Freeze ×1: held 7" covers the start of "Arc Chain ×2: 11 hit". | [![Outpost](playthrough-arcade/outpost.jpg)](playthrough-arcade/outpost.jpg), [fault](playthrough-arcade/fault-outpost.jpg) |

## Controls, frame rate, picture against collisions

**Controls.** Each game was opened again at both sizes and touched with real touches: a tap, a hold, a drag each way, the game's own gesture (Swish's flick, Cue Ball's pull and push, Curl Champ's throw, Apex's stick and so on) and every button. All 48 answered in 2D, and all 17 answered in 3D. One fault came out of it: Circuit Duel's overdrive strip (fixed).

**Frame rate.** `arcade-play-check` played every arcade game for 15 seconds of live play at 390x700, in the 2D view: 44 of the 48 drew a frame every 16.7 ms (60 a second), and the slowest were Apex 18.3 ms, Vertigo 18.2, Downhill 17.5, Slipstream 17.0 and Crazy Golf 16.8. The limit is 33.4 ms. Nothing visibly dropped. **This machine has no graphics chip, so it cannot judge the 3D views' speed;** that needs a phone.

**Picture against collisions.** The repo's own checks measure the drawn things against the sim's shapes with a limit of 2 px, and those measurements all passed here (`skyline-overhaul-check` and `burst-small-check` fail on other lines, listed below): `sports-looks-check` and `sports-looks-3d-check` (Flightpath, Swish, Ringer, Puck Rush), `three-minigolf-check` (worst 0.19 px), `three-curling-check` (0.40), `three-pool-check` (1.45), `three-orbit-check`, `three-vertigo-check`, `three-puckrush-check`, `three-racing-check`, `three-downhill-check`, `three-slipstream-check`, `three-tilt-check`, `three-outpost-check`, `freekick-v8-check`, `homerun-v7-check`, `flip-cave-check`, `swing-overhaul-check`, `ricochet-overhaul-check`, `skyline-overhaul-check` (its picture lines), `orbit-crash-check`, `swerve2-check`, `divide-check`, `nightshift-check`, `touchdown2-check`, `goldrush3-check`, `cross-x200-check`, `hover-x200-check`, `wavefront-ships-check`, `burst-small-check`, `bastion-valley-check`, `iron-wall-view-check`, `ink-v14-check`, `strategy-bounds-check` and `retro-bounds.ts` (Hover, Breaker, Pinball, Blockzone, Meteor). Games whose pieces are cells or cards (Gemstone, Circuit Duel, the card games, Charge & Bank, The Reactor) have no moving shapes to disagree. **The Storm, Tempo and Rally have no such measuring check**; they were judged by eye in the captures and nothing looked off.

**On its side.** All 48 games were also given a strong Easy run at 844x390. Two crashed in their drawing (Five Hands and Rally, both fixed); every run then stored 200.

## The play check's layout lines

`arcade-play-check` still fails for six arcade games, at every phone size it measures, on layout lines alone. It fails the same way on the batch without this branch. Their signed looks now fill the play area to the bottom, and the check still expects the older shape:

| Game | The first thing the check says, at 375x667 |
| --- | --- |
| Rally, Tempo, Top Bins | `play column ends 0.0 px above the bottom (want 16)` |
| Fission | `arena 375.0x615.0 is not the 390:650 world aspect` |
| Wavefront | `arena 375.0x615.0 is not the 390:800 world aspect` |
| Spacewalk | `arena 375.0x615.0 is not the 390:727 world aspect` |

Adding the six to `EDGE_SCENES` in `scripts/full-table-lib.ts` (the list Swish, Ringer and Flightpath are on) was tried on a scratch copy and is **not enough**: they then fail on the home bar and lowest-control lines instead. Joe, 25 December 2026: left as it is, for the looks check repair session. The evidence is in `docs/build-dec-2026/differences/bottom-edge-six.md`. No line was changed.

**After the last merge.** The batch brought a new practice intro and countdown (its pull request 909) on 25 December. Every game was then played again on the merged code: a strong Easy run at 375x667 in 2D (48 of 48 stored 200) and a weak Easy run at 390x844 in 3D (17 of 17 agree in the sim, the stored score, the box and the reveal). The 780-run table above is from before that merge.

## For the desktop sessions: the card games turned sideways

Joe, 25 December 2026: written down here, not fixed. The installed app locks itself upright (`public/manifest.webmanifest`, `"orientation": "portrait"`). A phone's browser tab does not, and a phone never gets the desktop layout (it has no fine pointer), so it keeps the phone's table in a short wide space. At 844x390 the table is 844x338, and at 667x375 it is 667x323.

![The five card games at 844x390](playthrough-arcade/cards-sideways.jpg)

| Game | At 844x390 |
| --- | --- |
| Summit | The peaks run off the top, and the stock and waste lie over their lower rows. |
| Free Cell | The cells and homes are off the top, the columns run off the bottom, and the buttons lie over the cards. |
| Rummy Rush | Only the hand shows, cut at the top. No stock, discard or button is on screen. |
| Five Hands | The cards in hand cover the grid, and most of the grid is off the screen. |
| Mahjong Solitaire | Everything is on screen, but the tiles are squashed to slivers whose faces cannot be read. |

**Why.** The table's unit is its width over 390, so at 844 wide everything is drawn 2.16 times its upright size, in a space only 156 units tall. The upright tables need about 600.

**What was fixed here.** Only the crash in Five Hands. `card-table-foot-check` now proves its cards can be drawn on tables 120 to 225 units tall, not that the game can be played there.

**The other 43 games** took a strong Easy run at 844x390 without a crash (Rally after its fix) and stored 200. Their look at that size was not judged.

## Checks that fail, and fail the same way without this branch

Each was run on the untouched batch too, with the same result. None was changed.

| Check | What it says |
| --- | --- |
| `arcade-play-check` | the six layout lines above, and Minesweeper's (`arena 375.0x542.9 is not the 380:644 world aspect`, not an arcade game) |
| `skyline-overhaul-check` | 1 of 1,895: the order of a room reveal's rows |
| `cards-check` | 22 of 226: it still pins older Summit and Free Cell stamps |
| `cards-board-overhaul-check` | older dealt stamps |
| `burst-small-check` | 25 of 418: it still expects `burstRev` 15 and the older deal; its 2 px drawing lines pass |
| `reveal-views-check` | Double Take: 1 row |
| `reveal-beat-check` | 1 of 3,781: Box Six's board is 324 px, not 328, at 390x844 |
| `reveal-marker-check` | Hover's crash mark colour |
| `presentation-geometry-check` | stops on an assertion |

## Notes: seen, and not faults

- **Four Sports games have no signed finish or box in this branch**: Top Bins, Apex, Downhill and Slipstream. They end the older way: the game's own end words or plaque, then the reveal. Nothing was missing from that older ending. (Flightpath, Swish, Ringer and Puck Rush got theirs in the batch during this audit and were played again.)
- **Some reveals have no picture of the run**: Gold Rush, Touchdown, Night Shift, Swerve, Ringer, Swish and Flightpath show the score, the line and the Breakdown button over an empty panel. No picture is built for them.
- **A score of 1 beside parts of 0** is the standard's rule (`docs/arcade-standard/README.md`): any played run scores at least 1. Seen in about a third of the early-end runs.
- **The Storm and Circuit Duel say "Round played" on a loss.** The server does not store which hazard ended the run, so the box cannot say it (`docs/build-dec-2026/differences/storm.md` and `circuit.md`, item 1).
- **Vertigo, Grappler and Moon Climb name the last setback, not the clock**, when a run that had fallen runs out of time ("Rolled off the edge", "Missed the last grip", "Blade hit"). That is the signed rule in `src/lib/roundEnd/setbacks.ts`. Vertigo's reveal says "Out of time, 9 falls" for the same run.
- **High Rise's box gives floors and points a floor** ("40", "x 5"), not a part's points. 40 x 5 is the stored 200.
- **The clock ring reads 0 after a win in the four older-ending games**, with time still left. `src/lib/arcade/clock.ts` says so on purpose ("The timer shows 0 but says no Time's up"); the games with a round end hold the time instead.
- **Slipstream in the 2D fallback**: the finish's gold or blue tint covers the world's box only, so a strip about 25 px wide at each side (375) and at the foot (390) stays untinted. In 3D there is no seam.
- **Slipstream's 3D reveal** is seen from straight above, where the infield's JOULZ reads upside down. That is the signed camera.

## How it was done

- `scripts/audit/playthrough/play.ts` plays and captures, `report.ts` lists what each run found, `controls.ts` presses every control by touch, `runs.ts` picks the runs (each deal's proved 200 run and the repo's skill bots). `scripts/audit/vite.audit.config.ts` serves the app. Tools, not checks: nothing runs them for you.
- Every run is tested for: console and page errors; the stage's log against the server's score; the box's parts and maxima against the stored score; the finish and box sounds firing once each; text under 10 px or cut with "…", in the page and in the canvas; anything past the screen's edges or in its bottom 16 px; the box's button answering a tap.
- Every game's captures were also looked at by eye, sheet by sheet.
