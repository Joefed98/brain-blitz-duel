# Speed visual review · draft #734

Each row shows the signed-off reference from [#718](https://github.com/Joefed98/brain-blitz-duel/pull/718), a fresh capture of `22264e54b` and the revised build. Open the images at native size. The two builds use the same dimensions, deals and scripted actions. Reference scores, timers and deals differ. The first column names the nearest available reference when the gallery lacks the exact moment or size. Only that column uses mockups.

| Game | Tall | Short | Look for |
| --- | --- | --- | --- |
| Flash | [390×844](flash-390.jpg) | [375×667](flash-375.jpg) | Waiting, genuine gold, orange and word traps, three hits, timeout and all-missed reveal |
| Ascend | [390×844](ascend-390.jpg) | [375×667](ascend-375.jpg) | Three finds, reshuffle, Easy clear, timeout and missed number |
| Don't Break the Chain | [390×844](chain-390.jpg) | [375×667](chain-375.jpg) | Nine links, reversal, full seven-charm Expert preview, complete and broken chains |
| Bonk | [390×844](bonk-390.jpg) | [375×667](bonk-375.jpg) | Rule change, larger lawn, combo, diamonds and finish |
| Tenfall | [390×844](tenfall-390.jpg) | [375×667](tenfall-375.jpg) | Clearance, subtraction, multiplication and live ten-target solve |
| Pull! | [390×844](pull-390.jpg) | [375×667](pull-375.jpg) | Clays in flight, scenery at the edges, strong run and zero hits |

## How to interpret the captures

Chromium ran the Practice components with local harness data. The clock was controlled to hold specific frames. For the arcade games the capture harness advanced the real loop in batches of at most 12 ticks. The positive runs used scripted pointer events at the current demo's input times. Tenfall translated the old coordinate plan to the actual moving tiles and the live stage emitted tile-ID events. Both sizes cleared all ten targets with 77 taps and graded at 200. Bonk graded at 200 and Pull! at 178 with all 25 clays hit. None was flagged. All six submitted positive-run logs were byte-identical between the two builds. The zero-hit Pull! run reached tick 3,600 at both sizes. The scenery comparisons use default rendering.

Strong finishes show the stage. Graded results use those submitted logs. Stored-result frames use the previous local database samples, including Flash with seven misses. The intro rows show the local fallback illustrations. These are automated captures, with no production recordings installed or physical handset testing. The shared header samples the live score once per second, so it can lag during a frozen or accelerated capture. In Bonk both the removed readout and the header read the very same whackGame.score function. The former updated on the game loop, explaining the reported 22 versus 25.

## Competitive compatibility

Only newly dealt Ascend rounds carry `ascendRev=1`. They retain layoutRev 1, show progress, keep the order out of keyboard traversal and reveal the missed number after timeout. Expert still counts down. Older deals retain the Next display and their previous signature. The generated Practice table changes only Ascend. The grader, timings, deal positions and touch sizes are unchanged. The new stamp separates future bests without rewriting stored ones.

Run `bun scripts/ascend-independent.tsx` for 20 seeds at each difficulty, 320 old/new replay and grade comparisons and four React solves, including shuffled boards. The Speed regression probe covers Flash windows, calibrated Chain clocks and lane inputs. The current demo eligibility probe accepted the six current presentations and excluded older recordings from new intros. The older Bonk, Tenfall and Pull! recordings still grade at 200, 186 and 200.

## For Merge Captain

- IntroStage in src/components/duel owns the tray, available height and aspect fitting. Its still scale is capped at 1. The game examples were enlarged or restyled locally. Further changes to the surrounding empty space or framing belong in the shared intro review.
- Tenfall's glow follows the actual removal plane. Its darker wood uses the 16 px inactive foot, so it is shallower than the mockup. Moving the line higher would misrepresent active tiles. The play box remains 390×720 or 375×543.
- Bonk gains 13.6 CSS pixels of lawn. Its measured boxes are 390×690 and 375×513. The arcade-play check and presentation-geometry report still assume a 95.6 px band. [The exact proposed update](bonk-height.patch) is for review only. The original [arena](../arena.patch), [active players](../active-players.patch) and [demos](../demos.patch) proposals remain unapplied.
- The previous review's two failing source checks remain open. No existing checks, shared header or layout rules, historical fixtures, stored data or lockfile were edited. No full suite, merge or deployment.
