# Finish visibility · second pass

[Gallery](index.html) · [Per-game notes](README.md) · [Original checks](CHECKS.md)

## When the card appears

The stage keeps its send deadline. The performance card waits another 600 ms after the action, or 480 ms after the banner on the 12 banner games. A tight room clock spends only the spare time before the existing box and reveal reservations. Reduced motion gets the existing still with no extra wait. The score, server response, box layout and reveal clock are unchanged.

The following are three successive pictures of the same seeded win in desktop Chromium at 375 × 667. The middle capture is approximately 180 ms after the original send boundary. The harness also checks that the card is absent in the first two frames and present in the third. The table below that covers the full catalogue, including the loss paths.

| Game | In motion | Settled | Card |
| --- | --- | --- | --- |
| Breaker | [motion](sequence/breaker/motion.jpg) | [clear](sequence/breaker/clear.jpg) | [card](sequence/breaker/card.jpg) |
| Rally | [motion](sequence/rally/motion.jpg) | [clear](sequence/rally/clear.jpg) | [card](sequence/rally/card.jpg) |
| Pinball | [motion](sequence/pinball/motion.jpg) | [clear](sequence/pinball/clear.jpg) | [card](sequence/pinball/card.jpg) |
| Wavefront | [motion](sequence/wavefront/motion.jpg) | [clear](sequence/wavefront/clear.jpg) | [card](sequence/wavefront/card.jpg) |
| Blockzone | [motion](sequence/blockfall/motion.jpg) | [clear](sequence/blockfall/clear.jpg) | [card](sequence/blockfall/card.jpg) |
| Grappler | [motion](sequence/swing/motion.jpg) | [clear](sequence/swing/clear.jpg) | [card](sequence/swing/card.jpg) |
| Swerve | [motion](sequence/swerve/motion.jpg) | [clear](sequence/swerve/clear.jpg) | [card](sequence/swerve/card.jpg) |
| Vertigo | [motion](sequence/vertigo/motion.jpg) | [clear](sequence/vertigo/clear.jpg) | [card](sequence/vertigo/card.jpg) |
| The Divide | [motion](sequence/divide/motion.jpg) | [clear](sequence/divide/clear.jpg) | [card](sequence/divide/card.jpg) |
| The Storm | [motion](sequence/storm/motion.jpg) | [clear](sequence/storm/clear.jpg) | [card](sequence/storm/card.jpg) |
| Hover | [motion](sequence/hover/motion.jpg) | [clear](sequence/hover/clear.jpg) | [card](sequence/hover/card.jpg) |

## Every game

`finish-visibility-check` uses the registered definitions for 110 games. It covers 252 ordinary and reduced-motion run cases and 116 puzzle outcomes. Times below are the signed animation durations in ms. An additional wait is never added to a puzzle that already has its outcome.

For the 58 puzzle sequences, a separate mounted Chromium run at 375 × 667 signalled submission on the displayed Practice board with no grade. At 290 ms, seven boards already knew the outcome. On the other 51, the check found visible pieces or outlines with nonzero bounds, no score overlay and an animation schedule ending at 2,000 ms. This tests the pending state, not every combination of inputs. A grade cancels that motion immediately in favour of the signed finish. The other 52 games use the run clock, including One Match.

| Game | Win | Loss by cause | Before the card |
| --- | ---: | --- | --- |
| [Nucleus](index.html#wordsmith) | 3700 | 3400 | Moving pieces during grading |
| [Interlock](index.html#tilegrid) | 3800 | 3200 | Moving pieces during grading |
| [Counterweight](index.html#balance) | 3800 | 3500 | Moving pieces during grading |
| [Exact](index.html#target) | 3400 | 3500 | Moving pieces during grading |
| [Ascend](index.html#numhunt) | 3500 | 3800 | Signed finish straight away |
| [Double Take](index.html#spotdiff) | 3800 | 3600 | Moving pieces during grading |
| [Forage](index.html#wordhunt) | 3900 | 3500 | Moving pieces during grading |
| [Gridlock](index.html#unblock) | 3500 | 3700 | Moving pieces during grading |
| [Tessellate](index.html#blockparty) | 3700 | 3800 | Moving pieces during grading |
| [Pipeline](index.html#pipes) | 3700 | 3200 | Board outlines during grading |
| [Box Six](index.html#sudoku) | 3700 | 3200 | Moving pieces during grading |
| [Chroma Lines](index.html#flow) | 3500 | 3400 | Moving pieces during grading |
| [Skid](index.html#iceslide) | 3600 | 3400 | Moving pieces during grading |
| [Heave](index.html#push) | 3800 | 3200 | Board outlines during grading |
| [Lightbender](index.html#laser) | 3800 | 3200 | Moving pieces during grading |
| [Hanoi](index.html#tower) | 3600 | 3600 | Moving pieces during grading |
| [Labyrinth](index.html#maze) | 3700 | 3500 | Board outlines during grading |
| [Polypotions](index.html#tubes) | 3800 | 3500 | Moving pieces during grading |
| [Safe Cracker](index.html#safe) | 4000 | 3500 | Moving pieces during grading |
| [Bomb Defusal](index.html#bomb) | 3900 | 3300 | Moving pieces during grading |
| [Topsy-Turvy](index.html#gravity) | 3800 | 3500 | Moving pieces during grading |
| [Don’t Break the Chain](index.html#chain) | 3800 | 3600 | Signed finish straight away |
| [Mosaic](index.html#nonogram) | 3800 | 3800 | Moving pieces during grading |
| [Matchmaker](index.html#pairmatch) | 3800 | 3200 | Moving pieces during grading |
| [Colour Flood](index.html#flood) | 3800 | 3800 | Moving pieces during grading |
| [Turntable](index.html#rings) | 3600 | 3500 | Board outlines during grading |
| [Hover](index.html#hover) | 2700 | 2700 | Banner then 480 ms |
| [Swerve](index.html#swerve) | 3600 | 3400 | 600 ms clear |
| [High Rise](index.html#skyline) | 3800 | clock 3200, lives 3900 | 600 ms clear |
| [Flightpath](index.html#bullseye) | 3400 | 3200 | 600 ms clear |
| [Gemstone](index.html#matchup) | 4000 | 4000 | 600 ms clear |
| [Breaker](index.html#breaker) | 2600 | 2600 | Banner then 480 ms |
| [Pinball](index.html#pinball) | 3200 | drain 3200, clock 3000 | Banner then 480 ms |
| [Minefield](index.html#minesweeper) | 3800 | 3200 | 600 ms clear |
| [Mahjong Solitaire](index.html#mahjong) | 3000 | 3000 | 600 ms clear |
| [Apex](index.html#racing) | 3400 | clock 3000, overtaken 3400 | 600 ms clear |
| [Free Cell](index.html#freecell) | 3400 | 3000 | 600 ms clear |
| [Summit](index.html#tripeaks) | 3000 | 3000 | 600 ms clear |
| [Five Hands](index.html#fivehands) | 3400 | 3200 | 600 ms clear |
| [Crazy Golf](index.html#minigolf) | 3400 | clock 3000, strokes 3000 | 600 ms clear |
| [Cue Ball](index.html#pool) | 3400 | clock 3000, jaw 3000, scratch 3000 | 600 ms clear |
| [Curl Champ](index.html#curling) | 3400 | clock 3000, outdrawn 3000 | 600 ms clear |
| [Blockzone](index.html#blockfall) | 2700 | 2700 | Banner then 480 ms |
| [Puck Rush](index.html#puckrush) | 3500 | 3000 | 600 ms clear |
| [Vertigo](index.html#vertigo) | 3400 | edge 3400, clock 3400 | 600 ms clear |
| [Past Lives](index.html#pastlives) | 3600 | 3000 | 600 ms clear |
| [Return to Sender](index.html#sender) | 3400 | 3400 | 600 ms clear |
| [Flail](index.html#flail) | 3400 | 2800 | Banner then 480 ms |
| [Outpost](index.html#outpost) | 4000 | 4000 | 600 ms clear |
| [Rally](index.html#rally) | 3200 | clock 3000, drain 3200 | Banner then 480 ms |
| [Coral Pop](index.html#bubble) | 4000 | 4000 | 600 ms clear |
| [Tempo](index.html#beat) | 3200 | clock 3000, notes 3000, hold 3200 | Banner then 480 ms |
| [Meteor](index.html#snake) | 2700 | 2700 | Banner then 480 ms |
| [Spacewalk](index.html#cross) | 3200 | clock 3000, gap 3200, traffic 3200 | Banner then 480 ms |
| [Moon Climb](index.html#ricochet) | 3700 | clock 3200, blade 3900 | 600 ms clear |
| [Bonk](index.html#whack) | 3600 | 3500 | Moving pieces during grading |
| [Tents and Trees](index.html#tents) | 4000 | 3500 | Moving pieces during grading |
| [Shikaku](index.html#shikaku) | 3900 | 3100 | Moving pieces during grading |
| [Lamplighter](index.html#lightup) | 3900 | 3800 | Moving pieces during grading |
| [Wavefront](index.html#wavefront) | 3200 | line 3200, ship 3200, clock 3000 | Banner then 480 ms |
| [Iron Wall](index.html#bastion) | 3400 | 3000 | 600 ms clear |
| [Roofbound](index.html#flip) | 3400 | 3400 | 600 ms clear |
| [Rainbow Bridge](index.html#inkbridge) | 4000 | 4000 | 600 ms clear |
| [Fission](index.html#burst) | 3000 | clock 3000, impact 3000 | Banner then 480 ms |
| [Orbit](index.html#orbit) | 3400 | 3400 | 600 ms clear |
| [Grappler](index.html#swing) | 3600 | grip 3400, clock 3300 | 600 ms clear |
| [Tilt](index.html#tilt) | 4000 | 4000 | 600 ms clear |
| [Ball Tracker](index.html#balltrack) | 3800 | 3800 | Moving pieces during grading |
| [Lookout](index.html#wordsearch) | 3900 | 3500 | Moving pieces during grading |
| [Roundabout](index.html#letterwheel) | 3900 | 3400 | Moving pieces during grading |
| [Strikeout](index.html#strikeout) | 3600 | 3100 | Moving pieces during grading |
| [Swapword](index.html#swapword) | 3300 | 3100 | Moving pieces during grading |
| [Word Thief](index.html#wordthief) | 3800 | 3500 | Moving pieces during grading |
| [Tenfall](index.html#tendrop) | 3800 | 3400 | Signed finish straight away |
| [Pull!](index.html#clayshoot) | 3600 | 3400 | Moving pieces during grading |
| [Downhill](index.html#downhill) | 3400 | clock 3000, penalty 3200, slower 3200 | 600 ms clear |
| [Slipstream](index.html#slipstream) | 3400 | clock 3000, outsprinted 3400 | 600 ms clear |
| [Gold Rush](index.html#goldrush) | 2700 | 2700 | Banner then 480 ms |
| [Integer Pyramid](index.html#numpyramid) | 3800 | 3500 | Moving pieces during grading |
| [Trail](index.html#trail) | 3700 | 3500 | Moving pieces during grading |
| [Checkout](index.html#checkout) | 3900 | 3500 | Moving pieces during grading |
| [Ballpark](index.html#numline) | 3500 | 3500 | Moving pieces during grading |
| [Loopline](index.html#fences) | 3800 | 3200 | Moving pieces during grading |
| [Regions](index.html#fillomino) | 3900 | 3200 | Moving pieces during grading |
| [Island Link](index.html#bridges) | 3900 | 3800 | Moving pieces during grading |
| [Kakuro](index.html#kakuro) | 3600 | 3500 | Moving pieces during grading |
| [Crowns](index.html#queens) | 3800 | 3400 | Moving pieces during grading |
| [Common Ground](index.html#commonground) | 3600 | 3400 | Moving pieces during grading |
| [Three Cups](index.html#cups) | 3900 | 3500 | Moving pieces during grading |
| [Snap](index.html#snap) | 3800 | 3600 | Signed finish straight away |
| [Who Blows First](index.html#blowfirst) | 3600 | 3200 | Signed finish straight away |
| [Trio](index.html#trio) | 3900 | 3600 | Moving pieces during grading |
| [Night Shift](index.html#nightshift) | 3600 | clock 3400, beam 3600 | 600 ms clear |
| [Hundred Metres](index.html#sprint) | 3400 | 3600 | Signed finish straight away |
| [The Storm](index.html#storm) | 3600 | 3200 | 600 ms clear |
| [Charge & Bank](index.html#chargebank) | 3600 | 3400 | 600 ms clear |
| [Circuit Duel](index.html#circuit) | 3600 | 3400 | 600 ms clear |
| [Round Trip](index.html#roundtrip) | 3900 | 3700 | Moving pieces during grading |
| [True Colours](index.html#truecolours) | 3800 | 3300 | Signed finish straight away |
| [Landing Lights](index.html#landing) | 3900 | 3400 | 600 ms clear |
| [Fragile](index.html#fragile) | 3200 | 3000 | 600 ms clear |
| [Codebreaker](index.html#codebreaker) | 3700 | 3800 | Moving pieces during grading |
| [Blueprint](index.html#blueprint) | 3700 | 3600 | Moving pieces during grading |
| [Untangle](index.html#untangle) | 3900 | 3600 | Board outlines during grading |
| [The Divide](index.html#divide) | 3600 | 3400 | 600 ms clear |
| [One Match](index.html#onematch) | 3800 | 3200 | 600 ms clear |
| [Tight Fit](index.html#tightfit) | 3800 | 3200 | 600 ms clear |
| [One Bolt](index.html#onebolt) | 3400 | 2800 | 600 ms clear |
| [Hit Me](index.html#hitme) | 3400 | 2900 | 600 ms clear |
| [All-Rounder](index.html#allrounder) | 3600 | 2800 | 600 ms clear |
