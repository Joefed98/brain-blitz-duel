[Back to the decisions](README.md)

# How much of this is evidence?

I reviewed **580bb7eefa3ff1f4bf2b941aaf76115231608e38**, the fetched tip of `claude/gameplay-batch-dec22`. I used [gameNames.ts](../../../src/lib/duel/gameNames.ts) for display names, [catalogue.ts](../../../src/lib/duel/catalogue.ts) for active membership and shown clocks, and [registry.ts](../../../src/lib/duel/registry.ts) for game definitions. I matched each active definition’s name, read its goal, play instructions and score text through the registry, and used [arcadeGroups.ts](../../../src/lib/duel/arcadeGroups.ts) for the primary arcade shelf. That leaves 108 distinct active IDs. Registered retired games are excluded. The master plan supplied context. The two one-line briefs came from Joe’s request.

This is a judgement of the Normal game. I weighted decisions after the first successful move, whether players can explain a loss, and whether a fresh deal changes their plan. I treated clean input, score separation and watchability as different questions. A TV pick can be a poor ranked pick. A short game can be a good game even when stretching it to a minute would hurt it.

**Limits** — Automated runs and a read of the rules can expose a scoring cliff or an awkward first decision. They cannot measure human delight, retention, skill distributions, touchscreen feel or live latency. No device testing, interviews, real accounts, live opponents or production data. The new games are drawings and proposed rules. Nothing here retires or implements a game.

## Five calls that could go either way

- **Summit ahead of Five Hands.** Count the decisions that can be checked by the person who lost. In Summit a player can point to the draw that killed a ten-card run, worth up to 30, and the stock-par cost of drawing again. In Five Hands the column choice is excellent, but the attainable ceiling moves with the deal. Shared cards make that fair within a room. They make comparisons between rooms less useful.
- **Ringer out, Swish in.** Nine 20-point pockets buy 180. Five 24s and four 20s make 200. A player chasing 200 needs the wheel. A player chasing a reliable lead might never need it. In Swish the corresponding straight shot pays ten and a called double pays 25. Test the safe policy before cutting. If fixed-pocket consistency is actually poor, this is the cut I would revisit first.
- **The Storm behind The Divide.** The last 30 seconds of survival alone are worth about 47, more than all 20 cells together. Hiding from risk is often rational. In The Divide, deep chains, beacon capture and the finish clock can make one exposed loop solve three problems. That is the kind of risk worth learning.
- **Round Trip ahead of the deduction grids.** A 6% detour consumes about 15 of 25 length points on a linear curve. After the 30-second speed plateau, 15 seconds spent fixing it costs about eight speed points. There is room to make a second decision even after solving. The interpolation and the 24-point ceiling for a non-optimal loop are in [roundTrip.ts](../../../src/lib/duel/roundTrip.ts#L465).
- **True Colours out despite its ceiling.** A perfect run is demonstrably possible. That answers a different question from whether a guest can understand why a card demands the absent shape in the absent colour. Blind-test the first incorrect grab against Snap’s first rule change before taking it out.

### Ringer · can a repeatable swipe ignore the wheel?

**Yes, up to a point.** I ran two fixed straight swipes through the [phone input conversion](../../../src/lib/arcade/alleyrollSwipe.ts), [Normal rev 4 simulation](../../../src/lib/arcade/ringer3.ts) and [server replay](../../../src/lib/duel/alleyroll.ts). The side shot outscored the wheel shot at the first three precision settings. At the widest error it lost. That is a reason to test the cut with actual players.

| Perturbation | Pocket policy, median /200 | Pocket hits /900 | Wheel policy, median /200 | Cup hits /900 |
|---|---:|---:|---:|---:|
| Exact repetition | 126 | 635 | 58 | 351 |
| 1× | 122 | 590 | 48 | 313 |
| 2× | 66 | 325 | 48 | 266 |
| 3× | 30 | 156 | 38 | 195 |

**Method.** I searched straight, 120-world-pixel upward swipes with releases 0–88 in steps of four lane units, horizontal travel −15 to 120 by three pixels and durations 45–220 by five milliseconds. Keep first shots reaching the intended target on any of seeds 1–3. On seeds 1–20, try each at the 27 combinations of negative, zero and positive 1× errors. Maximise pocket hits or points from cups respectively. Take the first maximum. This produced release 12, travel +72, 125 ms for the pocket and 32, +90, 45 ms for the wheel.

Then repeat each chosen swipe 30 ticks after each ball becomes available on seeds 1001–1100. The 1× errors are independent uniform integers within ±3 release units, ±4 horizontal pixels and ±5 ms. Multiply the bounds by the row number. Same error stream per policy (32-bit LCG starting at 1129, multiplier 1664525, increment 1013904223, scale the unsigned fraction into each inclusive range). Both medians use total replay points including accidental scores. All 800 final logs replayed without a flag. Initial scratch trials omitted checkpoints or used raw sums instead of the simulation’s own score and were discarded after the server flagged them.

**Limit.** These are two intentionally repetitive strategies. The search uses a first-ball objective and excludes curved swipes. The error sizes are sensitivity tests, with no calibration to fingers. Neither player reads the reversal. A skilled player could beat both by timing the moving gold cup. I would reverse this cut if that is what regulars actually learn to do.

## Local runs

All checks below ran locally. A pass applies only to that script’s scope, including any built-in skips or old fixtures. A failure is recorded against the unmodified gameplay branch. No assertion, fixture or app file changed.

| Check | Result | Reading |
|---|---|---|
| `game-catalogue-check` | Pass | Generated catalogue matches definitions, including inactive entries. |
| `game-guide-check` | Pass | All 489 guide assertions. |
| `room-practice-grade-check` | Pass | 45,492 comparisons, including all 108 active games. Includes blank and junk inputs. |
| `action-demos-check` | Pass | Recorded intro runs and render checks. |
| `attention-demos-check` | Pass | Six intro examples. |
| `cards-demos-check` | Pass | Recorded hand and demo compatibility checks. |
| `logic-demos-check` | Pass | Minefield demo and compatibility. |
| `logic2-demos-check` | Pass | Additional Logic demo assertions. |
| `number-demos-check` | Fail | Kakuro never submitted in the batch. Isolated Chromium retry passed at 15.7 seconds with 200. |
| `pattern-demos-check` | Pass | Recorded Pattern fixtures. |
| `pattern-overhaul-demos-check` | Fail | Chroma Lines stamp expectation and 9 of 10 pairs joined, 72 squares filled. |
| `retro-demos-check` | Pass | Recorded Retro fixtures. |
| `speed-demos-check` | Pass | Recorded Speed fixtures. |
| `sports-demos-check` | Fail | Curl Champ stamp expectation and replay 174 versus stored 200. |
| `strategy-demos-check` | Pass | Recorded Strategy fixtures. |
| `word-demos-check` | Pass | Recorded Word fixtures. |
| `new-games-200-check` | Pass | Crowns and Common Ground. |
| `roundtrip-200-check` | Pass | 40 deals per level. |
| `landing-200-check` | Pass | 30 deals per level. |
| `truecolours-200-check` | Pass | 60 deals per level. |
| `arcade-self-replay-check` | Pass on rerun | Initial 240-second timeout. Rerun without that limit. self-replay checks passed for 629 selected entries |
| `arcade-play-check` | Timeout | The 1,350-second local limit interrupted Apex after 22 of 53 complete results. See observations below. |

### What the opening screens changed

I built a temporary copy of the gameplay branch with Vite’s Node preset and local placeholder configuration. An initial build lacked the archived asset manifest and an unconfigured Practice client could not deal. After restoring the build input and using local client settings I ran Chromium at 375 × 667. Each visit opened Normal Practice, pressed Ready, waited for the game stage, sent three fixed taps and captured a frame. The taps could miss, hit a countdown or land on a control. All 108 active IDs reached the stage. I reviewed the captured frames in contact sheets. This tests access and first impressions. The longer automation and score probes below are separate.
- **High Rise and The Reactor** both put a lot of light on the screen. I could ignore the city behind the suspended floor. In The Reactor the demand dial competes with output, three needles and a separate Steam key. That is why I would delay the steam task and keep the art.
- **Rummy Rush and Summit** both read well at this size. In Summit even a spectator can point at the exposed row, the next card and the empty parking space. In Rummy Rush the relevant information is split between the hand and a top discard with most of the stock unknowable. My cut is about decision quality.
- **Three Cups and Common Ground** have exceptionally clean response areas. Three Cups gives most of the screen to three large cups. The problem is dead time between decisions. In Common Ground the lockout sits right between the two pictures, exactly where I want the eye to return.
- **Round Trip** shows the cost of returning to start alongside current distance. That tiny figure is why reopening a loop looks like a calculation a normal player could actually make.
- **Trio** answered a bad selection with “Two solid, one hollow”. That is a strong piece of teaching. I would give True Colours the same first-miss test before acting on the retirement recommendation.
- **Pinball** already labels the letters, lock and jackpot on the table. Adding more instructions would be a mistake. A single changing objective could explain which shot matters right now.
- **Circuit Duel** gives Overdrive its own full-width control. That is a stronger competitive proposition than Pipeline’s patient dry solve. The next tile is already marked, so pressing the bar feels like making a promise about the next few tiles.
- **Top Bins** visibly offers Direct and Short pass before the kick. That second choice saves it from being another isolated flick test. The moving ball makes a clean approach part of the shot.
- **Hanoi** showed a scattered start with a par of 34. That is a lot of transfers on a small screen, even allowing for the interesting fourth post. The criticism is the time spent entering a plan once you know it.
- **Pipeline** opened at par 61. A quick player who can finish the dry board still has to turn the valve and wait for the last pipe to fill. My proposed 35-second auto-open needs a new, shorter witnessed board. Applying it directly to this one would be punitive.
- **Counterweight** is four scales in two pairs on Normal. Seeing one tray between two beams makes the cost of borrowing from the other scale much clearer than the global goal suggests.
- **Exact** offered 542, par four, with 100, 3, 6, 10, 1, 1. Try it before reading on. A short route is (100 − 10) × 6 + 3 − 1. An opponent who spots 540 still has a real decision about the last two steps.
- **Turntable** does show which gears mesh and which gear doubles. The missing piece is seeing where their jewels will end up before a charged turn. The photographed board had par four, so a single exploratory input is already expensive.

### Chromium play and layout

The repository’s arcade harness drives seeded gestures through live practice and checks layout separately. The list gives the first reported issue per game. The run shared CPU with other jobs. Treat frame timing as provisional. A failed layout expectation alone cannot establish a scoring fault or a visible defect on a physical phone.

- **Hover** — Pass.
- **Breaker** — Pass.
- **Rally** — Fail · layout 375x667: play column ends 0.0 px above the bottom (want 16).
- **Tempo** — Fail · layout 375x667: play column ends 0.0 px above the bottom (want 16).
- **Meteor** — Pass.
- **Fission** — Fail · layout 375x667: arena 375.0x615.0 is not the 390:650 world aspect.
- **Wavefront** — Fail · layout 375x667: arena 375.0x615.0 is not the 390:800 world aspect.
- **Orbit** — Pass.
- **High Rise** — Pass.
- **Spacewalk** — Fail · layout 375x667: arena 375.0x615.0 is not the 390:727 world aspect.
- **Rainbow Bridge** — Pass.
- **Swish** — Pass.
- **Flightpath** — Pass.
- **Coral Pop** — Pass.
- **Roofbound** — Pass.
- **Grappler** — Pass.
- **Tilt** — Pass.
- **Gemstone** — Pass.
- **Pinball** — Pass.
- **Mahjong Solitaire** — Pass.
- **Home Run** — Pass.
- **Top Bins** — Pass.
- **Apex** — Interrupted at timeout. Its separate opening capture shows the starting lights.

### Same-deal probes

I used the branch’s seeded generation and grading functions directly with seed 261226 and the same bank seed. All 108 generated, every empty answer at expiry scored zero and every clock agreed with the table. For the 48 active IDs that had a player in `scripts/puzzle-fairness/kits.ts`, I also called `runPlay` using the same new puzzle for the kit’s “average” and “near” presets. Those are synthetic input generators, some designed for older rules. No legacy deal pin. A kit can fail to express a current move or omit a timeline. The zero pairs for Pipeline, Safe Cracker and Turntable are inconclusive. Slider’s double 200 on one seed could just be an easy scramble. **Do not read the gap as a human skill estimate.**

| Game | ID | Average kit | Near kit |
|---|---|---:|---:|
| Double Take | `spotdiff` | 100 | 200 |
| Labyrinth | `maze` | 62 | 200 |
| Bomb Defusal | `bomb` | 174 | 194 |
| Matchmaker | `pairmatch` | 164 | 200 |
| Box Six | `sudoku` | 62 | 180 |
| Hanoi | `tower` | 83 | 199 |
| Polypotions | `tubes` | 17 | 200 |
| Safe Cracker | `safe` | 0 | 0 |
| Mosaic | `nonogram` | 64 | 180 |
| Colour Flood | `flood` | 113 | 200 |
| Tents and Trees | `tents` | 55 | 180 |
| Shikaku | `shikaku` | 83 | 180 |
| Lamplighter | `lightup` | 48 | 108 |
| Trail | `trail` | 70 | 180 |
| Loopline | `fences` | 59 | 180 |
| Regions | `fillomino` | 92 | 180 |
| Island Link | `bridges` | 32 | 180 |
| Codebreaker | `codebreaker` | 185 | 200 |
| Counterweight | `balance` | 90 | 200 |
| Exact | `target` | 98 | 200 |
| Integer Pyramid | `numpyramid` | 70 | 200 |
| Checkout | `checkout` | 72 | 200 |
| Ballpark | `numline` | 104 | 200 |
| Kakuro | `kakuro` | 69 | 173 |
| Gridlock | `unblock` | 46 | 200 |
| Tessellate | `blockparty` | 73 | 180 |
| Pipeline | `pipes` | 0 | 0 |
| Chroma Lines | `flow` | 87 | 120 |
| Skid | `iceslide` | 110 | 200 |
| Heave | `push` | 48 | 200 |
| Lightbender | `laser` | 171 | 200 |
| Topsy-Turvy | `gravity` | 47 | 198 |
| Turntable | `rings` | 0 | 0 |
| Blueprint | `blueprint` | 198 | 200 |
| Untangle | `untangle` | 186 | 200 |
| Ascend | `numhunt` | 76 | 200 |
| Don’t Break the Chain | `chain` | 0 | 200 |
| Bonk | `whack` | 115 | 197 |
| Tenfall | `tendrop` | 104 | 184 |
| Pull! | `clayshoot` | 90 | 198 |
| Nucleus | `wordsmith` | 169 | 199 |
| Interlock | `tilegrid` | 89 | 200 |
| Slider | `wordslide` | 200 | 200 |
| Forage | `wordhunt` | 116 | 188 |
| Lookout | `wordsearch` | 108 | 180 |
| Roundabout | `letterwheel` | 80 | 193 |
| Strikeout | `strikeout` | 104 | 198 |
| Swapword | `swapword` | 168 | 197 |
