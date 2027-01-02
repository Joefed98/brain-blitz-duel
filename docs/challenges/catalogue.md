# Practice challenges: the live catalogue

**Live.** Written by `bun scripts/challenge-catalogue-doc.ts` from `src/lib/duel/practiceChallenges.data.ts`, the one
data file the phone and the server read; practice-goals-check proves it matches the code and every number in every goal
against the live game (`scripts/practice-challenge-numbers.ts`). It replaces the draft Joe reviewed on 10 Nov 2026
(`catalogue-draft.md`, in the git history), with his renames (Five Hands' Full house is Handsome, Breaker's Gold rush
is Twenty-four carat) and the goals written in scoring language rewritten as the real action.

380 challenges over 133 games. 66 of them, on the 23 retired games, are
kept but hidden and count for nothing until their game returns (`RETIRED_TYPES`, 13 Nov 2026). Of the rest,
257 Classic ones are live in wave 2; the Hard and Expert ones are in the catalogue but switched off until wave 3.5
deals those levels (`LIVE_CHALLENGE_LEVELS`). Counts below are for live games.

Coins (● in the table): 16 Classic pay 100 (live), 18 Hard pay 100 and 9 Expert pay 250 once
their level is live; through the coin ledger (reason `challenge_reward`), once per challenge per account. A guest's
completions are kept and paid when that guest becomes an account.

A challenge is complete only when the server's own grade of a Practice run meets its check (`evaluateChallenge` in
`src/lib/duel/practiceChallenges.ts`, run by `src/lib/challenges/challenges.server.ts`). Rooms, the Daily and friend
challenges never count. How the checks read a run:

| Written as | Reads |
|---|---|
| finish | a puzzle on the scoring standard that finished (`extra.parts.kind` "finish") |
| `parts.speed`, `parts.efficiency` | that finish's speed and bonus points |
| `a.b` | a number (or true / false) the server stores in the run's `extra` |
| line “Label” | an arcade standard part's points, from its stored reveal line “Label: … → n of m” |
| tile “Label” | an arcade reveal tile's number |
| `score`, `isCorrect`, `reactionAvgMs` | the result's own columns |

#### Blackout (`lightsout`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Lights out, on par | Turn every light off in par presses. | Classic | Par | finish, `parts.efficiency` ≥ 20 |  | `lightsout.par` |
| Blink | Turn every light off within 20 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 20 s) |  | `lightsout.speed` |
| Power cut | Clear an Expert board in par presses. | Expert | Par | finish, `parts.efficiency` ≥ 20 | ● | `lightsout.power-cut` |

#### Box Six (`sudoku`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Ink, not pencil | Fill the grid without a single wrong digit. | Classic | Clean | finish, `parts.efficiency` ≥ 10 |  | `sudoku.clean` |
| Six by six by speed | Solve it within 45 s. | Classic | Speed | finish, `parts.speed` ≥ 40 (by 45 s) |  | `sudoku.speed` |
| Box clever | Score 200 on a Hard grid: no mistakes, within 44 s. | Hard | Perfect | `score` ≥ 200 | ● | `sudoku.box-clever` |

#### Hanoi (`tower`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Monk’s patience | Move the tower in the fewest possible moves. | Classic | Par | finish, `parts.efficiency` ≥ 20 |  | `tower.par` |
| Tower sprint | Move the tower within 45 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 45 s) |  | `tower.speed` |

#### Polypotions (`tubes`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Measured pour | Sort every flask in par pours. | Classic | Par | finish, `parts.efficiency` ≥ 20 |  | `tubes.measured-pour` |
| Potion master | Sort a Hard set within 40 s. | Hard | Speed | finish, `parts.speed` ≥ 30 (by 40 s) |  | `tubes.potion-master` |

#### Safe Cracker (`safe`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| First turn | Open the safe on your first try. | Classic | Clean | finish, `openedOn` = 1 |  | `safe.clean` |
| Light fingers | Open the safe within 30 s. | Classic | Speed | finish, `parts.speed` ≥ 40 (by 30 s) |  | `safe.speed` |
| Safe hands | Open an Expert safe on your first try. | Expert | Clean | finish, `openedOn` = 1 | ● | `safe.safe-hands` |

#### Mosaic (`nonogram`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Steady brush | Finish the picture with no wrong cells. | Classic | Clean | finish, `mistakes` = 0 |  | `nonogram.steady-brush` |
| Quick sketch | Finish the picture within 60 s. | Classic | Speed | finish, `parts.speed` ≥ 40 (by 60 s) |  | `nonogram.quick-sketch` |

#### Ball Tracker (`balltrack`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| First Go | Get every marble home on your first Go. | Classic | Clean | finish, `solvedAt` = 1 |  | `balltrack.first-go` |
| Fewest switches | Get every marble home in par changes. | Classic | Par | finish, `changes` ≤ `par` | ● | `balltrack.fewest-switches` |
| Marble rush | Get every marble home within 30 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 30 s) |  | `balltrack.marble-rush` |

#### Colour Flood (`flood`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| High tide | Flood the board in par moves. | Classic | Par | finish, `parts.efficiency` ≥ 20 |  | `flood.par` |
| Flash flood | Flood the board within 30 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 30 s) |  | `flood.speed` |
| Flood warning | Flood a Hard board in par moves. | Hard | Par | finish, `parts.efficiency` ≥ 20 |  | `flood.flood-warning` |

#### Tents and Trees (`tents`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Happy campers | Pitch every tent with none in the wrong place. | Classic | Clean | finish, `mistakes` = 0 |  | `tents.happy-campers` |
| Glamping | Score 200 on a Hard camp. | Hard | Perfect | `score` ≥ 200 | ● | `tents.glamping` |

#### Shikaku (`shikaku`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Clean cuts | Cut the grid with no wrong rectangles. | Classic | Clean | finish, `mistakes` = 0 |  | `shikaku.clean-cuts` |
| Sharp knife | Cut the grid within 45 s. | Classic | Speed | finish, `parts.speed` ≥ 40 (by 45 s) |  | `shikaku.sharp-knife` |

#### Lamplighter (`lightup`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| No dark corners | Light every square. | Classic | Finish | finish |  | `lightup.no-dark-corners` |
| Bright spark | Score 190 or more. | Classic | Big score | `score` ≥ 190 |  | `lightup.bright-spark` |
| Lighthouse keeper | Light an Expert board with no wrong lamps. | Expert | Clean | finish, `mistakes` = 0 |  | `lightup.lighthouse-keeper` |

#### Trail (`trail`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| No backtracking | Draw the whole path without undoing a step. | Classic | Clean | finish, `cleanPath` = 1 |  | `trail.no-backtracking` |
| Trailblazer | Finish the path within 40 s. | Classic | Speed | finish, `parts.speed` ≥ 40 (by 40 s) |  | `trail.trailblazer` |

#### Loopline (`fences`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Closed loop | Close the loop. | Classic | Finish | finish |  | `fences.closed-loop` |
| Clean loop | Close the loop with no wrong edges. | Classic | Clean | finish, `mistakes` = 0 |  | `fences.clean-loop` |
| Loop the loop | Score 200 on a Hard loop. | Hard | Perfect | `score` ≥ 200 | ● | `fences.loop-the-loop` |

#### Regions (`fillomino`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Right sizes | Fill the grid with no wrong numbers. | Classic | Clean | finish, `mistakes` = 0 |  | `fillomino.right-sizes` |
| Quick fill | Fill the grid within 45 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 45 s) |  | `fillomino.quick-fill` |

#### Island Link (`bridges`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Bridge builder | Link every island. | Classic | Finish | finish |  | `bridges.bridge-builder` |
| Chartered engineer | Link a Hard chain with no wrong bridges. | Hard | Clean | finish, `mistakes` = 0 |  | `bridges.chartered-engineer` |
| Iron bridge | Link an Expert chain within 83 s. | Expert | Speed | finish, `parts.speed` ≥ 40 (by 83 s) | ● | `bridges.iron-bridge` |

#### Crowns (`queens`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Heir apparent | Place every crown without a clash. | Classic | Clean | finish, `mistakes` = 0 |  | `queens.heir-apparent` |
| Swift coronation | Place every crown within 40 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 40 s) |  | `queens.swift-coronation` |
| Crowning glory | Place every crown on Hard without a clash. | Hard | Clean | finish, `mistakes` = 0 | ● | `queens.crowning-glory` |

#### Gridlock (`unblock`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Clear road | Bring every glowing car home in par moves. | Classic | Par | finish, `parts.efficiency` ≥ 20 |  | `unblock.par` |
| Rush hour | Bring every glowing car home within 40 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 40 s) |  | `unblock.speed` |
| Green wave | Score 200 on an Expert jam. | Expert | Perfect | `score` ≥ 200 | ● | `unblock.green-wave` |

#### Tessellate (`blockparty`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| No second thoughts | Fill the board without a clashing drop. | Classic | Clean | finish, `parts.efficiency` ≥ 20 |  | `blockparty.no-second-thoughts` |
| Snap fit | Fill the board within 40 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 40 s) |  | `blockparty.snap-fit` |

#### Skid (`iceslide`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Ice cool | Reach the exit in par slides. | Classic | Par | finish, `slides` ≤ `parSlides` |  | `iceslide.ice-cool` |
| Black ice | Score 200 on a Hard rink. | Hard | Perfect | `score` ≥ 200 |  | `iceslide.black-ice` |

#### Topsy-Turvy (`gravity`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Right way up | Send every marble home in par tilts. | Classic | Par | finish, `parts.efficiency` ≥ 20 |  | `gravity.right-way-up` |
| Head rush | Send every marble home within 40 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 40 s) |  | `gravity.head-rush` |

#### Gradient (`tiles`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Smooth blend | Rebuild the gradient in par swaps. | Classic | Par | finish, `parts.efficiency` ≥ 15 |  | `tiles.par` |
| Colour rush | Rebuild the gradient within 30 s. | Classic | Speed | finish, `parts.speed` ≥ 35 (by 30 s) |  | `tiles.speed` |
| Spectrum | Rebuild an Expert gradient in par swaps. | Expert | Par | finish, `parts.efficiency` ≥ 15 |  | `tiles.spectrum` |

#### Turntable (`rings`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Full circle | Line every jewel up on its mark. | Classic | Finish | finish |  | `rings.full-circle` |
| Spin doctor | Line every jewel up in par turns. | Classic | Par | finish, `parts.efficiency` ≥ 20 |  | `rings.spin-doctor` |
| Smooth operation | Line every jewel up within 25 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 25 s) |  | `rings.quick-hands` |

#### Lightbender (`laser`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| One shot | Light all six gems with your first shot. | Classic | Clean | finish, `fires` = 1 |  | `laser.one-shot` |
| Hall of mirrors | Light all six on the first shot with par mirrors. | Classic | Par | finish, `parts.efficiency` ≥ 20, `fires` = 1 |  | `laser.hall-of-mirrors` |
| Speed of light | Light all six within 30 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 30 s) | ● | `laser.speed-of-light` |

#### Chroma Lines (`flow`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| No redraws | Join every pair without redrawing a line. | Classic | Clean | finish, `redraws` = 0 |  | `flow.no-redraws` |
| Paint stripper | Join every pair within 30 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 30 s) |  | `flow.paint-stripper` |
| Spaghetti junction | Fill a Hard board. | Hard | Finish | finish |  | `flow.spaghetti-junction` |

#### Pipeline (`pipes`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| No leaks | Connect every pipe. | Classic | Finish | finish |  | `pipes.no-leaks` |
| Plumber’s par | Connect every pipe in par turns. | Classic | Par | finish, `parts.efficiency` ≥ 20 |  | `pipes.plumbers-par` |
| Mains pressure | Fill a Hard network within 56 s. | Hard | Speed | finish, `parts.speed` ≥ 30 (by 56 s) |  | `pipes.mains-pressure` |

#### Heave (`push`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Gold standard | Score 200 in the warehouse. | Classic | Perfect | `score` ≥ 200 |  | `push.gold-standard` |
| Heavy lifting | Finish in par moves. | Classic | Par | finish, `parts.efficiency` ≥ 20 |  | `push.heavy-lifting` |
| Crate expectations | Place every crate within 45 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 45 s) |  | `push.crate-expectations` |

#### Flash (`reaction`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Clean start | Catch every flash with no false starts. | Classic | Clean | `falseStarts` = 0, `misses` = 0, `taps` ≥ 1 |  | `reaction.clean-start` |
| Quarter second | Average under 250 ms. | Classic | Speed | `reactionAvgMs` < 250 |  | `reaction.quarter-second` |
| Steady hand | Catch all, no false starts, slowest within 50 ms of fastest. | Classic | Max-out | `depth.steady` ≥ 15 |  | `reaction.steady-hand` |
| Greased lightning | Average under 180 ms with no false starts on Hard. | Hard | Speed | `reactionAvgMs` < 180, `falseStarts` = 0, `misses` = 0 | ● | `reaction.greased-lightning` |

#### Bang On (`stopwatch`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| In the zone | Stop all ten watches in the gold zone. | Classic | Full set | every `depth.zone` true, `depth.zone` count = 10 |  | `stopwatch.in-the-zone` |
| Bang on | Hit dead centre five times. | Classic | Target | `depth.centreHits` ≥ 5 |  | `stopwatch.bang-on` |
| Ten in a row | Stop all ten in the zone without a break. | Hard | Streak | `depth.bestStreak` ≥ 10 |  | `stopwatch.ten-in-a-row` |

#### Ascend (`numhunt`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| No slips | Tap all 24 without a wrong tap. | Classic | Clean | finish, `wrongTaps` = 0 |  | `numhunt.no-slips` |
| In the flow | Tap all 24 in one unbroken run of right taps. | Classic | Streak | finish, `bestRun` ≥ 24 |  | `numhunt.in-the-flow` |
| Stairway | Tap all 24 within 30 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 30 s) |  | `numhunt.stairway` |

#### Don’t Break the Chain (`chain`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Unbroken | Tap all 40 charms. | Classic | Finish | finish |  | `chain.unbroken` |
| Chain reaction | Tap all 40 within 33 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 33 s) |  | `chain.chain-reaction` |
| Iron links | Tap all 48 on Hard. | Hard | Finish | finish |  | `chain.iron-links` |

#### Bonk (`whack`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Hedgehog friendly | Bonk 30 or more without a wrong hat or a hedgehog. | Classic | Clean | `hits` ≥ 30, `wrong` = 0, `bombs` = 0 |  | `whack.hedgehog-friendly` |
| Diamond geezer | Bonk every gopher that wears the hat under Now. | Classic | Full set | `hits` ≥ `totalTargets`, `totalTargets` ≥ 1 |  | `whack.diamond-geezer` |
| Combo king | Bonk 60 or more without one mistake. | Classic | Combo | `hits` ≥ 60, `wrong` = 0, `bombs` = 0, `empty` = 0 | ● | `whack.combo-king` |

#### Pull! (`clayshoot`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Bird lover | Hit 15 clays without hitting a bird. | Classic | Clean | `hits` ≥ 15, `birdHits` = 0 |  | `clayshoot.bird-lover` |
| Double trouble | Hit every clay of every pair and triple. | Classic | Full set | `depth.doublesHit` ≥ `depth.doublesTotal`, `depth.doublesTotal` ≥ 1 |  | `clayshoot.double-trouble` |
| Dead eye | Hit all 25 clays without a wasted shot or a bird. | Classic | Streak | `hits` ≥ 25, `birdHits` = 0, `emptyShots` = 0 | ● | `clayshoot.dead-eye` |

#### Hundred Metres (`sprint`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Clean pair of heels | Clear all ten hurdles. | Classic | Full set | finish, `cleared` ≥ 10 |  | `sprint.clean-pair-of-heels` |
| On your toes | Cross the line without a stumble. | Classic | Clean | finish, `stumbles` = 0 |  | `sprint.on-your-toes` |
| Photo finish | Cross the line within 11 s. | Classic | Speed | finish, `raceMs` ≤ 11000 | ● | `sprint.photo-finish` |

#### Snap (`snap`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Eyes peeled | Catch every match. | Classic | Full set | finish, `caught` ≥ `total` |  | `snap.eyes-peeled` |
| Look before you leap | Finish without a wrong tap. | Classic | Clean | finish, `wrong` = 0 |  | `snap.look-before-you-leap` |
| Hair trigger | Catch every match and average under 450 ms. | Classic | Speed | finish, `caught` ≥ `total`, `reactionAvgMs` < 450 | ● | `snap.hair-trigger` |

#### Mixed Signals (`stroop`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Sorted | Sort all 52 words. | Classic | Finish | `isCorrect`, `depth.standard` = 1 |  | `stroop.sorted` |
| All that glitters | Sort every gold word. | Classic | Full set | `depth.golds` ≥ `depth.goldWords`, `depth.goldWords` ≥ 1 |  | `stroop.all-that-glitters` |
| Colour blind | Sort all 52 words right in a row. | Classic | Streak | `depth.streak` ≥ 20 |  | `stroop.colour-blind` |

#### Eagle Eye (`symscan`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Sharp eyes | Finish all three grids clean. | Classic | Clean | finish, `cleanGrids` ≥ 3 |  | `symscan.sharp-eyes` |
| Bird of prey | Score 200 on Hard. | Hard | Perfect | `score` ≥ 200 | ● | `symscan.bird-of-prey` |

#### Double Take (`spotdiff`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Seventh sense | Find seven differences. | Classic | Full set | `found` ≥ 7 |  | `spotdiff.seventh-sense` |
| No guesswork | Find them all without a wrong tap. | Classic | Clean | finish, `wrongTaps` = 0 |  | `spotdiff.no-guesswork` |
| Spot on | Find them all within 40 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 40 s) |  | `spotdiff.spot-on` |

#### Tally (`countup`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Head count | Get all four trays right. | Classic | Finish | finish, `exactTrays` ≥ 4 |  | `countup.head-count` |
| Quick count | Get all four right within 30 s. | Classic | Speed | finish, `parts.speed` ≥ 50 (by 30 s) |  | `countup.quick-count` |

#### Labyrinth (`maze`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Shortest way out | Reach the flag in no more steps than the fastest way out. | Classic | Par | finish, `steps` ≤ `parSteps` |  | `maze.shortest-way-out` |
| Minotaur | Score 200 on a Hard maze. | Hard | Perfect | `score` ≥ 200 | ● | `maze.minotaur` |

#### Matchmaker (`pairmatch`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Golden couple | Finish with at most two memory mistakes. | Classic | Target | finish, `parts.efficiency` ≥ 16 |  | `pairmatch.golden-couple` |
| Total recall | Finish without a memory mistake. | Classic | Clean | finish, `parts.efficiency` ≥ 20 |  | `pairmatch.total-recall` |
| Speed dating | Find all 15 pairs within 56 s, the look included. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 56 s) |  | `pairmatch.speed-dating` |

#### Bomb Defusal (`bomb`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Cool head | Defuse the bomb. | Classic | Finish | finish |  | `bomb.cool-head` |
| Snip snip | Defuse it within 30 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 30 s) |  | `bomb.snip-snip` |
| Bomb squad | Defuse an Expert bomb. | Expert | Finish | finish | ● | `bomb.bomb-squad` |

#### Common Ground (`commonground`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Spitting image | Clear all 22 pairs without a wrong tap. | Classic | Clean | finish, `wrong` = 0 |  | `commonground.spitting-image` |
| Snap judgement | Clear all 22 pairs within 36 s. | Classic | Speed | finish, `parts.speed` ≥ 30 |  | `commonground.snap-judgement` |

#### Trio (`trio`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| No odd one out | Find ten trios without a wrong pick. | Classic | Clean | finish, `wrong` = 0 |  | `trio.no-odd-one-out` |
| Treble time | Find ten trios within 40 s. | Classic | Speed | finish, `goalAt` ≤ 40000 |  | `trio.treble-time` |
| Extra, extra | Find 16 trios. | Classic | Max-out | `found` ≥ 16 |  | `trio.extra-extra` |

#### True Colours (`truecolours`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Colour perfect | Get all 20 cards right. | Classic | Full set | finish, `right` ≥ 20 |  | `truecolours.colour-perfect` |
| Quick on the uptake | Finish, averaging under 700 ms a card. | Classic | Speed | finish, `reactionAvgMs` < 700 |  | `truecolours.quick-on-the-uptake` |
| True to type | Get all 20 cards right on Hard. | Hard | Clean | finish, `right` ≥ 20 | ● | `truecolours.true-to-type` |

#### Fragile (`fragile`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Full house of glass | Send every globe through the ring. | Classic | Finish | `won` = 1, `banked` ≥ `globes` |  | `fragile.full-house-of-glass` |
| Handle with care | Bank every globe without breaking one. | Classic | Clean | `banked` ≥ `globes`, `broken` = 0 |  | `fragile.handle-with-care` |
| Juggling act | Bank five juggled globes on Hard. | Hard | Max-out | line “Juggled” = 40 of 40 |  | `fragile.juggling-act` |

#### Landing Lights (`landing`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Cleared to land | Land 20 planes. | Classic | Target | `landed` ≥ 20 |  | `landing.cleared-to-land` |
| Eyes on the radar | Keep every plane apart to the end, with no close calls. | Classic | Clean | `survived` = 1, `close` = 0, `landed` ≥ 1 |  | `landing.eyes-on-the-radar` |
| Running on fumes | Land every low-fuel plane. | Classic | Full set | `survived` = 1, `diverted` = 0, `fuelLanded` ≥ 1 |  | `landing.running-on-fumes` |

#### One Match (`onematch`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Not one left standing | Clear all five boards. | Classic | Full set | `sweeps` ≥ 5 |  | `onematch.not-one-left-standing` |
| Matches to spare | Clear all five boards with half of every match left. | Classic | Speed | line “Match left” = 40 of 40 |  | `onematch.matches-to-spare` |
| Playing with fire | Clear all five boards on Expert. | Expert | Max-out | `sweeps` ≥ 5 |  | `onematch.playing-with-fire` |

#### Tight Fit (`tightfit`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Straight through the wall | Fit through every wall. | Classic | Clean | `passed` ≥ `wallCount`, `wallCount` ≥ 1 |  | `tightfit.straight-through-the-wall` |
| Neat fit | Fit ten walls in the fewest turns. | Classic | Par | `neat` ≥ 10 |  | `tightfit.neat-fit` |
| Light at the end | Reach the end of the tunnel on Expert. | Expert | Finish | `won` = 1 |  | `tightfit.light-at-the-end` |

#### Nucleus (`wordsmith`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Short and sweet | Score 150 or more with six words or fewer. | Classic | Max-out | `score` ≥ 150, `words` count ≤ 6 |  | `wordsmith.short-and-sweet` |
| Critical mass | Reach the target and score 150 or more. | Classic | Target | `score` ≥ 150 |  | `wordsmith.critical-mass` |
| Nuclear | Score 180 or more. | Classic | Big score | `score` ≥ 180 |  | `wordsmith.nuclear` |

#### Forage (`wordhunt`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Gold digger | Find a word through the gold tile. | Classic | Target | `goldWords` count ≥ 1 |  | `wordhunt.gold-digger` |
| Long haul | Find three words of six letters or more. | Classic | Target | `longWords` ≥ 3 |  | `wordhunt.long-haul` |
| Full basket | Find 15 words. | Classic | Target | `words` count ≥ 15 |  | `wordhunt.full-basket` |
| Forager supreme | Score 160 or more on Hard. | Hard | Big score | `score` ≥ 160 | ● | `wordhunt.forager-supreme` |

#### Interlock (`tilegrid`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Locked in | Place all 15 tiles. | Classic | Finish | finish |  | `tilegrid.locked-in` |
| One Done | Finish without a Done that fails. | Classic | Clean | finish, `parts.efficiency` ≥ 20 |  | `tilegrid.one-done` |

#### Slider (`wordslide`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Slick | Make all five words in par moves. | Classic | Par | finish, `parts.efficiency` ≥ 20 |  | `wordslide.par` |
| Slide rule | Make all five words within 33 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 33 s) |  | `wordslide.speed` |

#### Lookout (`wordsearch`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Between the lines | Find every word and read the message with no wrong Check. | Classic | Full set | finish, `parts.efficiency` ≥ 20 |  | `wordsearch.between-the-lines` |
| Eagle-eyed | Find all six within 40 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 40 s) |  | `wordsearch.eagle-eyed` |
| Crow’s nest | Score 195 or more on Hard. | Hard | Big score | `score` ≥ 195 | ● | `wordsearch.crows-nest` |

#### Roundabout (`letterwheel`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Double figures | Fill 10 crossword words. | Classic | Target | `slots` ≥ 10 |  | `letterwheel.double-figures` |
| Straight talker | Fill the crossword without entering a word that isn’t real. | Classic | Clean | finish, `misses` = 0 |  | `letterwheel.straight-talker` |
| Dizzy | Fill the crossword within 55 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 55 s) |  | `letterwheel.dizzy` |

#### Strikeout (`strikeout`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Five for five | Solve all five words. | Classic | Finish | finish |  | `strikeout.five-for-five` |
| Strike light | Solve all five with two strikes or fewer. | Classic | Clean | finish, `strikes` ≤ 2 |  | `strikeout.strike-light` |
| Clean slate | Solve all five without a single strike. | Classic | Max-out | finish, `strikes` = 0 |  | `strikeout.clean-slate` |

#### Cryptogrid (`codeword`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Clean crack | Crack it without a wrong letter. | Classic | Clean | finish, `parts.efficiency` ≥ 10 |  | `codeword.clean` |
| Codebreaker | Crack it within 60 s. | Classic | Speed | finish, `parts.speed` ≥ 40 (by 60 s) |  | `codeword.speed` |
| Enigma | Crack an Expert grid without a wrong letter. | Expert | Clean | finish, `wrongEntered` = 0 | ● | `codeword.enigma` |

#### Swapword (`swapword`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Swap shop | Finish in par swaps. | Classic | Par | finish, `parts.efficiency` ≥ 20 |  | `swapword.par` |
| Quick swap | Finish within 60 s. | Classic | Speed | finish, `parts.speed` ≥ 30 (by 60 s) |  | `swapword.speed` |

#### Word Thief (`wordthief`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Daylight robbery | Reach the goal within 55 s. | Classic | Speed | finish, `reachedMs` ≤ 55000 |  | `wordthief.daylight-robbery` |
| Clean getaway | Reach the goal without a refused word. | Classic | Clean | finish, `rejects` = 0 |  | `wordthief.clean-getaway` |
| Inside job | Grow words four times. | Classic | Combo | `grows` ≥ 4 |  | `wordthief.inside-job` |

#### Exact (`target`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Bang on target | Make the target exactly. | Classic | Finish | finish |  | `target.bang-on-target` |
| Elegant | Make it with the fewest numbers possible. | Classic | Par | finish, `tilesUsed` ≤ `minTiles` |  | `target.elegant` |
| Countdown | Make it within 30 s. | Classic | Speed | finish, `parts.speed` ≥ 35 (by 30 s) |  | `target.countdown` |

#### Operator (`equation`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| First time right | Get all four equations right first time. | Classic | Clean | finish, `cleanEquations` ≥ 4 |  | `equation.first-time-right` |
| Smooth operator | Fill a Hard set within 60 s. | Hard | Speed | finish, `parts.speed` ≥ 40 (by 60 s) |  | `equation.smooth-operator` |

#### Counterweight (`balance`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Perfectly balanced | Balance all four scales in par hangs. | Classic | Par | finish, `hangsUsed` ≤ `parHangs` |  | `balance.perfectly-balanced` |
| Heavyweight | Balance all four within 60 s. | Classic | Speed | finish, `parts.speed` ≥ 35 (by 60 s) |  | `balance.heavyweight` |

#### Integer Pyramid (`numpyramid`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Solid base | Build the two pyramids with no failed Check. | Classic | Clean | finish, `cleanPyramids` ≥ 2 |  | `numpyramid.solid-base` |
| Pharaoh | Score 180 on Expert. | Expert | Perfect | `score` ≥ 180 | ● | `numpyramid.pharaoh` |

#### Brimful (`measure`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Fill her up | Measure all four targets. | Classic | Finish | finish |  | `measure.fill-her-up` |
| Not a drop spilt | Measure all four in par pours. | Classic | Par | finish, `pours` ≤ `parPours` |  | `measure.not-a-drop-spilt` |
| Quick pint | Measure all four within 60 s. | Classic | Speed | finish, `parts.speed` ≥ 35 (by 60 s) |  | `measure.quick-pint` |

#### Checkout (`checkout`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Game shot | Check out all five targets. | Classic | Finish | finish |  | `checkout.game-shot` |
| Fewest darts | Check out all five in the fewest darts. | Classic | Par | finish, `darts` ≤ `fewestDarts` |  | `checkout.fewest-darts` |
| Big fish | Finish the round with a target checked out on the inner bull. | Classic | Max-out | finish, `bigFinishes` ≥ `bigBoards`, `bigBoards` ≥ 1 |  | `checkout.big-fish` |

#### Who Blows First (`blowfirst`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Not one lamp | Clear the rack without losing a lamp. | Classic | Clean | finish, `wrong` = 0, `blasts` = 0, `miscalled` = 0 |  | `blowfirst.not-one-lamp` |
| Hold your nerve | Clear the rack with 20 cuts on the last beat. | Classic | Target | finish, `last` ≥ 20 |  | `blowfirst.hold-your-nerve` |
| Ice cold | Score 190 on a Hard rack. | Hard | Max-out | `score` ≥ 190 |  | `blowfirst.ice-cold` |

#### Ballpark (`numline`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| In the ballpark | Mark all 15 with no number wildly off. | Classic | Clean | finish, `wild` = 0 |  | `numline.in-the-ballpark` |
| Bullseye | Get eight marks close enough to score in full. | Classic | Target | `withinFull` ≥ 8 |  | `numline.bullseye` |
| Fifteen bulls | Get all 15 marks close enough to score in full. | Classic | Max-out | `withinFull` ≥ 15 | ● | `numline.fifteen-bulls` |

#### Tenfall (`tendrop`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Ten out of ten | Hit all ten targets. | Classic | Finish | `cleared` ≥ 10 |  | `tendrop.ten-out-of-ten` |
| No overshoot | Hit all ten without going over. | Classic | Clean | `cleared` ≥ 10, `resets` = 0 |  | `tendrop.no-overshoot` |
| Nothing wasted | Hit all ten targets for the full 200. | Classic | Max-out | `cleared` ≥ 10, `score` ≥ 200 |  | `tendrop.gold-tens` |

#### Kakuro (`kakuro`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Sum total | Fill the grid without breaking a rule. | Classic | Clean | finish, `mistakes` = 0 |  | `kakuro.sum-total` |
| Mental arithmetic | Fill a Hard grid. | Hard | Finish | finish |  | `kakuro.mental-arithmetic` |
| Human calculator | Fill the grid within 60 s. | Classic | Speed | finish, `parts.speed` ≥ 40 (by 60 s) |  | `kakuro.human-calculator` |

#### Three Cups (`cups`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Shell game | Finish a run of Three Cups. | Classic | Finish | finish |  | `cups.shell-game` |
| Never fooled | Pick the right cup in every heat. | Classic | Clean | finish, `wrong` = 0, `missed` = 0 |  | `cups.never-fooled` |

#### Codebreaker (`codebreaker`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Lock picked | Crack the code. | Classic | Finish | finish |  | `codebreaker.lock-picked` |
| Elementary | Crack the code in 5 tries or fewer. | Classic | Clean | finish, `crackedOn` ≤ 5 |  | `codebreaker.by-the-book` |

#### Blueprint (`blueprint`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Drafted | Match all the shadows. | Classic | Finish | finish |  | `blueprint.drafted` |
| Not a cube spare | Match the shadows with par cubes. | Classic | Clean | finish, `cubes` ≤ `par` |  | `blueprint.not-a-cube-spare` |

#### Untangle (`untangle`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Loose ends | Uncross every thread. | Classic | Finish | finish |  | `untangle.loose-ends` |
| Straight through | Untangle it in par moves. | Classic | Clean | finish, `moves` ≤ `par` |  | `untangle.straight-through` |

#### Round Trip (`roundtrip`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| No place like home | Join every town and get back to Start. | Classic | Finish | finish |  | `roundtrip.no-place-like-home` |
| Travelling salesman | Close the shortest loop there is. | Classic | Par | finish, `parts.efficiency` ≥ 25 |  | `roundtrip.travelling-salesman` |
| Express tour | Close the loop within 30 s. | Classic | Speed | finish, `parts.speed` ≥ 25 |  | `roundtrip.express-tour` |

#### Iron Wall (`bastion`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Guns silent | Knock out five turrets. | Classic | Target | `silenced` ≥ 5 |  | `bastion.drones` |
| Hold the wall | Keep the base untouched. | Classic | Clean | line “Base health” = 50 of 50 |  | `bastion.base` |
| Quick hands | Make ten fast reloads. | Classic | Max-out | `fast` ≥ 10 |  | `bastion.quick-hands` |
| Stopped cold | Cut the tracks of six tanks. | Classic | Target | `cut` ≥ 6 | ● | `bastion.weak-at-the-knees` |

#### Roofbound (`flip`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Through the needle | Get home without a stumble. | Classic | Clean | from `flipRev` 19: `hits` = 0; before: `saves` = 0, from `flipRev` 19: `finished` = 1; before: `saves` = 0 |  | `flip.double-or-nothing` |
| Rock breaker | Smash six rocks. | Classic | Full set | from `flipRev` 19: `smashes` ≥ 6; before: `sweets` ≥ 20 |  | `flip.sweet-spot` |
| Cave runner | Get home on Hard with no more than one stumble. | Hard | Clean | from `flipRev` 19: `hits` ≤ 1; before: `saves` ≤ 2, from `flipRev` 19: `finished` = 1; before: `saves` ≤ 2 | ● | `flip.flow-rider` |

#### Grappler (`swing`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Dry feet | Cross the line without a fall. | Classic | Clean | `permille` ≥ 1000, `restarts` = 0 |  | `swing.gatecrasher` |
| Vine time | Catch 24 new vines in a row without a fall. | Classic | Streak | `streakBlocks` ≥ 3 |  | `swing.vine-time` |
| King of the swingers | Cross the line on Expert. | Expert | Max-out | `permille` ≥ 1000 |  | `swing.king-of-the-swingers` |

#### Moon Climb (`ricochet`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Moonlit summit | Climb to the summit, 190 m up. | Classic | Full set | `metres` ≥ 190 |  | `ricochet.scroll-keeper` |
| Lantern lift | Ride three sky lanterns. | Classic | Full set | `rides` ≥ 3 |  | `ricochet.lantern-lift` |
| Moonwalker | Climb to the summit on Hard. | Hard | Max-out | `metres` ≥ 200 |  | `ricochet.moonwalker` |

#### High Rise (`skyline`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Topping out | Build 40 floors. | Classic | Target | `blocks` ≥ 40 |  | `skyline.gold` |
| Spirit level | Lay 30 level floors. | Classic | Target | `perfects` ≥ 30 |  | `skyline.perfects` |
| Steady crane | Balance six pairs. | Classic | Target | `pairs` ≥ 6 |  | `skyline.steady-crane` |
| Skyscraper | Build 40 floors on Expert. | Expert | Max-out | `blocks` ≥ 40 | ● | `skyline.skyscraper` |

#### Slice (`slice`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Mild | Score 100 without cutting a chilli. | Classic | Clean | `score` ≥ 100, `bombsHit` = 0 |  | `slice.mild` |
| Golden delicious | Slice every golden fruit. | Classic | Full set | `goldenSliced` ≥ `goldenDealt`, `goldenDealt` ≥ 1 |  | `slice.golden-delicious` |
| Combo chef | Slice 110 foods in combos. | Classic | Combo | tile “Combo foods” ≥ 110 |  | `slice.combo-chef` |

#### Orbit (`orbit`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Sun seeker | Reach the sun. | Classic | Finish | `finished` = 1 |  | `orbit.sun-seeker` |
| Slingshot | Pull all four slingshots. | Classic | Full set | `slings` ≥ `slingsTotal`, `slingsTotal` ≥ 4 |  | `orbit.slingshot` |
| Stargazer | Fly into two black holes on Hard. | Hard | Full set | `jumps` ≥ 2 |  | `orbit.stargazer` |

#### The Storm (`storm`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Weathered | Outlast all three storms. | Classic | Finish | `outlasted` = 1 |  | `storm.weathered` |
| Silver lining | Collect all 30 gold cells. | Classic | Full set | `cells` ≥ 30 |  | `storm.silver-lining` |
| Dry as a bone | Outlast all three storms without a single hit. | Classic | Clean | `outlasted` = 1, `hits` = 0 | ● | `storm.dry-as-a-bone` |

#### Charge & Bank (`chargebank`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Living dangerously | Bank after the third warning light three times. | Classic | Target | `clutches` ≥ 3 |  | `chargebank.living-dangerously` |
| Safe deposit | Bank the whole target without losing a charge to a surge. | Classic | Clean | `banked` ≥ `target`, `target` ≥ 1, `wipes` = 0 |  | `chargebank.safe-deposit` |
| Money in the bank | Bank the whole target on Hard. | Hard | Max-out | `banked` ≥ `target`, `target` ≥ 1 |  | `chargebank.money-in-the-bank` |

#### Night Shift (`nightshift`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| In and out | Escape all three floors with the gold. | Classic | Finish | `floors` ≥ 3, `bars` ≥ 3 |  | `nightshift.in-and-out` |
| Clocking off | Escape all three floors within the target time. | Classic | Speed | `floors` ≥ 3, `finishSeconds` ≤ `parSeconds` |  | `nightshift.clocking-off` |
| Not a soul | Escape all three floors without being spotted. | Classic | Clean | `unseenFloors` ≥ 3, `seen` = 0 | ● | `nightshift.not-a-soul` |

#### Vertigo (`vertigo`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Head for heights | Reach the gate without a fall. | Classic | Clean | `finished` = 1, `falls` = 0 |  | `vertigo.head-for-heights` |
| Rolling start | Reach the gate by the target time. | Classic | Speed | line “Speed” = 50 of 50 |  | `vertigo.rolling-start` |
| Tightrope | Reach the gate on Expert without a fall. | Expert | Clean | `finished` = 1, `falls` = 0 | ● | `vertigo.tightrope` |

#### The Divide (`divide`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Land grab | Win without losing a life. | Classic | Clean | `won` = 1, `cuts` = 0 |  | `divide.land-grab` |
| Beacon hill | Take all three gold beacons. | Classic | Full set | `beacons` ≥ 3 |  | `divide.beacon-hill` |
| Divide and conquer | Win on Expert. | Expert | Finish | `won` = 1 |  | `divide.divide-and-conquer` |

#### One Bolt (`onebolt`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Short circuit | Blow up every hall. | Classic | Finish | `cleared` = 1 |  | `onebolt.short-circuit` |
| First strike | Clear 4 halls with their first bolt. | Classic | Clean | `first` ≥ 4 |  | `onebolt.first-strike` |
| Live wire | Blow up every hall on Expert. | Expert | Finish | `cleared` = 1 |  | `onebolt.live-wire` |

#### All-Rounder (`allrounder`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Full card | Make a mark in all five events. | Classic | Finish | `finished` = 1, `marked` ≥ 5 |  | `allrounder.full-card` |
| Sky high | Take every point in the pole vault. | Classic | Max-out | line “Pole vault” = 40 of 40 |  | `allrounder.sky-high` |
| Three golds | Take every point in three events on Hard. | Hard | Max-out | `full` ≥ 3 |  | `allrounder.three-golds` |

#### The Reactor (`reactor`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Cool running | Reach the buzzer without a meltdown. | Classic | Finish | `finished` = 1, `meltdown` < 1 |  | `reactor.cool-running` |
| All quiet | Clear every alarm first try. | Classic | Clean | `cleanAlarms` ≥ `alarms`, `alarms` ≥ 1 |  | `reactor.all-quiet` |
| Steady state | Hold all four systems in range for 48 s each. | Classic | Max-out | line “Systems maintained” = 60 of 60 |  | `reactor.steady-state` |

#### Tempo (`beat`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Fever pitch | Start four fevers. | Classic | Full set | `fevers` ≥ 4 |  | `beat.fever-pitch` |
| Golden ear | Choose Advanced all five times. | Classic | Max-out | `advanced` ≥ 5 |  | `beat.gold` |
| Encore | Score 185 or more. | Classic | Big score | `score` ≥ 185 | ● | `beat.score180` |

#### Blockzone (`blockfall`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Thirty rows | Clear 30 rows. | Classic | Target | `lines` ≥ 30 |  | `blockfall.thirty-lines` |
| Low rider | Clear 10 rows and finish within the bottom four rows. | Classic | Clean | `height` ≤ 4, `lines` ≥ 10 |  | `blockfall.low` |
| Multi-tasker | Clear four rows at once twice. | Classic | Combo | `quads` ≥ 2 |  | `blockfall.multi` |

#### Breaker (`breaker`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Twenty-four carat | Break every gold brick. | Classic | Full set | `goldBroken` ≥ `goldDealt`, `goldDealt` ≥ 1 |  | `breaker.twenty-four-carat` |
| No drops | Break 55 bricks without losing a life. | Classic | Clean | `bricks` ≥ 55, `losses` = 0 |  | `breaker.no-drops` |
| Wall breaker | Clear the whole wall on Hard. | Hard | Finish | `cleared` = 1 |  | `breaker.wall-breaker` |

#### Fission (`burst`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Golden touch | Set off five fusions. | Classic | Full set | `fusions` ≥ 5 |  | `burst.golden-touch` |
| Sharpshooter | Earn all 20 accuracy points. | Classic | Clean | `accuracyPts` ≥ 20 |  | `burst.sharpshooter` |
| Meltdown | Clear all five waves. | Classic | Finish | `done` = 1 |  | `burst.meltdown` |

#### Spacewalk (`cross`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Unscathed | Make four deliveries without a hit. | Classic | Clean | `crossings` ≥ 4, `livesLost` = 0 |  | `cross.unscathed` |
| Express delivery | Dock at four open bays. | Classic | Target | from `openBays` 0: `openBays` ≥ 4; before: `speed` ≥ 20 |  | `cross.express-delivery` |
| Keep moving | Make all five deliveries within 55 s. | Classic | Speed | `crossings` ≥ 5, `endedSeconds` ≤ 55 | ● | `cross.keep-moving` |

#### Hover (`hover`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Tight squeeze | Cross the line with two crashes at most. | Classic | Clean | from `hoverRev` 17: `finished` = 1; before: from `hoverRev` 16: `narrows` ≥ 4; before: `tightGates` ≥ 5, from `hoverRev` 17: `crashes` ≤ 2; before: from `hoverRev` 16: `narrows` ≥ 4; before: `tightGates` ≥ 5 |  | `hover.tight-squeeze` |
| Chain gang | Chain ten skips and rolls in a row. | Classic | Streak | from `hoverRev` 17: `bestChain` ≥ 10; before: from `hoverRev` 16: `bestRun` ≥ 10; before: `starChains` ≥ 5 |  | `hover.chain-gang` |
| All the way | Cross the finish line. | Classic | Finish | from `hoverRev` 16: `finished` = 1; before: `gates` ≥ `totalGates`, from `hoverRev` 16: `finished` = 1; before: `totalGates` ≥ 1 | ● | `hover.all-the-way` |

#### Stampede (`stampede`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Over the top | Get over all three walls. | Classic | Finish | line “Walls” = 50 of 50 |  | `stampede.over-the-top` |
| All present | Pass every saw and mob without losing a man. | Classic | Clean | line “Clean passes” = 30 of 30 |  | `stampede.all-present` |
| Strength in numbers | Score 175 on Hard. | Hard | Max-out | `score` ≥ 175 |  | `stampede.strength-in-numbers` |

#### Swerve (`swerve`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Close shave | Fly close past 50 rocks in one race. | Classic | Max-out | from `swerveRev` 6: `passes` ≥ 50; before: line “Near misses” = 50 of 50 |  | `swerve.close-shave` |
| Over and through | Finish with five flips that paid. | Classic | Full set | from `swerveRev` 6: `flips` ≥ 5; before: `lanceBreaks` ≥ 20, from `swerveRev` 6: `finished` = 1; before: `lanceBreaks` ≥ 20 |  | `swerve.lance-through` |
| Clean through | Finish the course on Hard without a hit. | Hard | Clean | from `swerveRev` 6: `crashes` = 0; before: line “Untouched” = 20 of 20, from `swerveRev` 6: `finished` = 1; before: line “Untouched” = 20 of 20 | ● | `swerve.clean-through` |

#### Pinball (`pinball`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Multiball madness | Start multiball. | Classic | Target | line “Multiball” = 15 of 15 |  | `pinball.multiball` |
| Spell it out | Spell J-O-U-L-Z in one game. | Classic | Max-out | line “Letters” = 25 of 25 |  | `pinball.joulz` |
| Jackpot | Hit three jackpots. | Classic | Full set | `jackpots` ≥ 3 | ● | `pinball.jackpot` |

#### Rally (`rally`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Pink pong | Strike pink pads five times. | Classic | Target | `targetHits` ≥ 5 |  | `rally.pink-pong` |
| Target practice | Score four narrow finishes. | Classic | Full set | `difficults` ≥ 4 |  | `rally.target-practice` |
| Rally king | Return 15 gold balls on Hard. | Hard | Target | `goldHits` ≥ 15 |  | `rally.rally-king` |

#### Meteor (`snake`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Star eater | Eat 30 stars. | Classic | Target | from `snakeRev` 19: `pellets` ≥ 30; before: from `snakeRev` 18: `pellets` ≥ 35; before: `meteorParts.core` ≥ 120 |  | `snake.star-eater` |
| Comet tail | Score 165 or more. | Classic | Big score | `score` ≥ 165 |  | `snake.comet-tail` |
| Golden comet | Eat six gold stars. | Classic | Full set | from `snakeRev` 19: `goldStars` ≥ 6; before: from `snakeRev` 18: `goldStars` ≥ 8; before: `goldStars` ≥ `goldStarsDealt`, from `snakeRev` 19: `goldStars` ≥ 6; before: from `snakeRev` 18: `goldStars` ≥ 8; before: `goldStarsDealt` ≥ 7 |  | `snake.golden-comet` |

#### Wavefront (`wavefront`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Boss fight | Destroy the mothership. | Classic | Finish | `bossKilled` ≥ 1 |  | `wavefront.boss-fight` |
| Saucer spotter | Shoot down three saucers. | Classic | Full set | `saucers` ≥ 3 |  | `wavefront.saucer-spotter` |
| Not a scratch | Destroy the mothership without losing a life. | Hard | Clean | `bossKilled` ≥ 1, `lives` ≥ 3 | ● | `wavefront.not-a-scratch` |

#### Circuit Duel (`circuit`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Fully wired | Light 120 fresh tiles. | Classic | Target | `fresh` ≥ 120 |  | `circuit.fully-wired` |
| No shorts | Reach the buzzer without a burn-out. | Classic | Clean | `burns` = 0, `dead` < 1, `fresh` ≥ 1 |  | `circuit.no-shorts` |
| Current affairs | Light 60 fresh tiles in a row. | Classic | Streak | `best` ≥ 60 |  | `circuit.current-affairs` |

#### Gold Rush (`goldrush`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| One and done | Bank 200 in one trip. | Classic | Max-out | `banked` ≥ 200, `trips` = 1 |  | `goldrush.one-and-done` |
| Finders keepers | Bank 100 without losing a gem. | Classic | Clean | `banked` ≥ 100, `lost` = 0 |  | `goldrush.finders-keepers` |
| Deep pockets | Dig 50 rows down. | Classic | Target | `deepest` ≥ 50 |  | `goldrush.deep-pockets` |

#### Touchdown (`touchdown`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Small steps | Land on all five pads. | Classic | Finish | `landedAll` = 1 |  | `touchdown.small-steps` |
| Feather touch | Make three perfect landings. | Classic | Target | `perfects` ≥ 3 |  | `touchdown.feather-touch` |
| The right stuff | Make five perfect landings on Hard. | Hard | Max-out | `perfects` ≥ 5 | ● | `touchdown.the-right-stuff` |

#### Past Lives (`pastlives`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Nine lives | Live nine lives. | Classic | Target | `livesDone` ≥ 9 |  | `pastlives.nine-lives` |
| Keep your distance | Live every life without touching a ghost. | Classic | Clean | `finished` = 1, `shields` ≥ `shieldsDealt` |  | `pastlives.keep-your-distance` |
| Standing room only | Live all 12 lives on Hard. | Hard | Finish | `finished` = 1 | ● | `pastlives.standing-room-only` |

#### Return to Sender (`sender`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Wrong address | Sink six ships with their own missiles. | Classic | Target | `returned` ≥ 6 |  | `sender.wrong-address` |
| City limits | Clear every wave with all three domes up. | Classic | Clean | `cleared` = 1, `domes` ≥ 3 |  | `sender.city-limits` |
| Sunk by sender | Clear every wave on Hard. | Hard | Finish | `cleared` = 1 | ● | `sender.sunk-by-sender` |

#### Swallow the Sun (`swallow`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Star supper | Eat the sun. | Classic | Finish | `sun` = 1 |  | `swallow.star-supper` |
| Thin slices | Skim and eat six worlds bigger than you. | Classic | Target | `skims` ≥ 6 |  | `swallow.thin-slices` |
| Whole in one piece | Eat the sun on Hard and never be torn. | Hard | Clean | `sun` = 1, `bumps` = 0 |  | `swallow.whole-in-one-piece` |

#### Flail (`flail`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Wrecking ball | Clear all six waves. | Classic | Finish | `cleared` = 1 |  | `flail.wrecking-ball` |
| Bowled over | Wreck six ships in one throw. | Classic | Target | `bestSwing` ≥ 6 |  | `flail.bowled-over` |
| Shields up | Clear Hard with three shields left. | Hard | Clean | `cleared` = 1, `shields` ≥ 3 |  | `flail.shields-up` |

#### Ringer (`alleyroll`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Off the cushion | Score four bank shots off the back cushion. | Classic | Full set | `banks` ≥ 4 |  | `alleyroll.off-the-cushion` |
| Hot hand | Land six balls in a row on 6 points or better. | Classic | Streak | `streak` ≥ 5 |  | `alleyroll.hot-hand` |
| Called it | Land in the gold cup five times on Hard. | Hard | Full set | `called` ≥ 5 |  | `alleyroll.called-it` |

#### Swish (`bintoss`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Trick shots | Sink five called shots. | Classic | Full set | `called` ≥ 5 |  | `bintoss.hoops` |
| Nothing but bucket | Sink eight throws. | Classic | Clean | `baskets` ≥ 8 |  | `bintoss.finish` |
| Bank manager | Sink three double calls on Hard. | Hard | Max-out | `doubles` ≥ 3 | ● | `bintoss.bank-manager` |

#### Flightpath (`bullseye`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Calm hands | Score 100 ring points. | Classic | Full set | `total` ≥ 100 |  | `bullseye.on-a-roll` |
| Dead centre | Put ten arrows in the X. | Classic | Max-out | line “Inner tens” = 20 of 20 |  | `bullseye.dead` |
| Read the wind | Put six arrows in the X on Hard. | Hard | Full set | `xs` ≥ 6 | ● | `bullseye.one-hundred-and-twelve` |

#### Crazy Golf (`minigolf`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Birdie | Hole one under par. | Classic | Par | from `golfRev` 6: `birdies` ≥ 1; before: line “Under par” ≥ 4 |  | `minigolf.birdie` |
| Par for the course | Hole all five in par or better. | Classic | Par | from `golfRev` 6: line “Par” = 80 of 80; before: line “Par” = 40 of 40 |  | `minigolf.par-for-the-course` |
| Quick round | Hole all five within 53 s. | Classic | Speed | from `golfRev` 6: `holed` ≥ 5; before: line “Speed” = 20 of 20, from `golfRev` 6: `finishS` ≤ 53; before: line “Speed” = 20 of 20 |  | `minigolf.quick-round` |
| Under, under | Hole all five in par or better on Hard. | Hard | Par | from `golfRev` 6: line “Par” = 80 of 80; before: line “Under par” = 20 of 20 | ● | `minigolf.under-under` |

#### Cue Ball (`pool`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Behind the eight | Pot the black. | Classic | Finish | from `poolRev` 8: line “Black” = 30 of 30; before: line “Black” = 10 of 10 |  | `pool.black` |
| Clean break | Pot the black without a foul. | Classic | Clean | from `poolRev` 8: line “Black” = 30 of 30; before: line “Black” = 10 of 10, `fouls` = 0 |  | `pool.clean-break` |
| Run out | Pot a ball straight after another, six times. | Classic | Streak | from `poolRev` 8: `follows` ≥ 6; before: line “Pots in a row” = 30 of 30 |  | `pool.streak` |

#### Curl Champ (`curling`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Shot stone | Finish holding shot. | Classic | Target | `holding` = 1 |  | `curling.shot-stone` |
| House party | Finish with four stones nearer than every red. | Classic | Max-out | line “Final house” = 80 of 80 |  | `curling.house-clearance` |
| Red ring circus | Stop all four stones in the red ring. | Classic | Full set | from `curlRev` 8: `inFourFoot` = 4; before: `inFourFoot` = 8 | ● | `curling.red-ring-circus` |

#### Home Run (`homerun`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Good eye | Leave five balls outside the zone alone. | Classic | Target | from `homerunRev` 8: `taken` ≥ 5; before: line “Good eye” = 20 of 20 |  | `homerun.good-eye` |
| Out of the park | Hit three home runs. | Classic | Full set | from `homerunRev` 8: `homers` ≥ 3; before: line “Home runs” = 30 of 30 |  | `homerun.homers` |
| Gap finder | Land five hits in the lit gaps. | Classic | Target | from `homerunRev` 8: `gapHits` ≥ 5; before: line “Gap hits” = 30 of 30 | ● | `homerun.gap-finder` |

#### Top Bins (`freekick`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Five alive | Score five in a row. | Classic | Streak | `bestRun` ≥ 5 |  | `freekick.five-alive` |
| Pass master | Score five goals off the short pass. | Classic | Target | `passGoals` ≥ 5 |  | `freekick.pass-master` |
| Top bins | Score four top bins. | Classic | Full set | line “Top corners” = 40 of 40 | ● | `freekick.top-bins` |

#### Apex (`racing`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Clean half | Drive four sectors clean. | Classic | Clean | from `racingRev` 6: `clean` ≥ 4; before: from `racingRev` 5: line “Clean sectors” ≥ 40; before: line “Clean sectors” ≥ 20 |  | `racing.clean-half` |
| Two hundred club | Average 200 km/h. | Classic | Speed | from `racingRev` 4: `pace10` ≥ 2000; before: line “Pace” ≥ 110 |  | `racing.two-hundred-club` |
| Grand slam | Drive all eight sectors clean on Expert. | Expert | Clean | from `racingRev` 5: `clean` ≥ 8; before: line “Clean sectors” = 40 of 40 |  | `racing.grand-slam` |

#### Downhill (`downhill`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Between the poles | Reach the finish without missing a gate. | Classic | Clean | `finished` = 1, `missed` = 0 |  | `downhill.between-the-poles` |
| Racing line | Finish fast: 30 time points or more. | Classic | Speed | from `downhillRev` 5: line “Time” ≥ 30; before: from `downhillRev` 4: line “Time” = 40 of 40; before: line “Time” = 50 of 50 |  | `downhill.racing-line` |
| Black run | Reach the finish on Expert. | Expert | Finish | `finished` = 1 | ● | `downhill.black-run` |

#### Slipstream (`slipstream`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Off the front | Finish ahead of all five rivals. | Classic | Finish | `finished` = 1, `beaten` ≥ `rivals` |  | `slipstream.off-the-front` |
| Catapult | Make three slingshots. | Classic | Target | `slingshots` ≥ 3 |  | `slipstream.catapult` |
| Gold medal | Finish ahead of every rival on Hard. | Hard | Finish | `finished` = 1, `beaten` ≥ `rivals` |  | `slipstream.gold-medal` |

#### Puck Rush (`puckrush`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Double hat-trick | Score six goals. | Classic | Target | `goals` ≥ 6 |  | `puckrush.double-hat-trick` |
| Clinical | Reach the target and score with every shot. | Classic | Clean | `finished` = 1, `goals` ≥ `shots` |  | `puckrush.clinical` |
| Power play | Reach the target within 30 s. | Classic | Speed | `finished` = 1, `endedSeconds` ≤ 30 |  | `puckrush.power-play` |

#### Five Hands (`fivehands`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Handsome | Score 150 or more. | Classic | Big score | `score` ≥ 150 |  | `fivehands.handsome` |
| Pick of the bunch | Pick the best bonus column on the table. | Classic | Par | `column` ≥ 0, `columnPoints` ≥ `bestColumnPoints` |  | `fivehands.pick-of-the-bunch` |
| High roller | Score 160 or more on Hard. | Hard | Big score | `score` ≥ 160 | ● | `fivehands.high-roller` |

#### Free Cell (`freecell`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| All home | Get all 40 cards home. | Classic | Finish | line “Cards” = 105 of 105 |  | `freecell.all-home` |
| By the book | Finish within an eighth over par. | Classic | Par | line “Par moves” = 50 of 50 |  | `freecell.by-the-book` |
| Card sharp | Finish within 32 s. | Classic | Speed | line “Speed” = 45 of 45 | ● | `freecell.card-sharp` |

#### Mahjong Solitaire (`mahjong`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Clean sweep | Clear every pair before time runs out. | Classic | Clean | line “Pairs” = 150 of 150, line “No shuffles” = 20 of 20 |  | `mahjong.no-shuffle` |
| Tile rush | Clear a Hard stack within 75 s. | Hard | Speed | line “Speed” = 30 of 30 |  | `mahjong.tile-rush` |

#### Minefield (`minesweeper`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Light feet | Clear the board without hitting a mine. | Classic | Clean | line “Safe squares” = 150 of 150, from `minesRev` 8: line “Accuracy” = 20 of 20; before: line “No mines hit” = 20 of 20 |  | `minesweeper.light-feet` |
| Sweep | Clear the board within 37 s. | Classic | Speed | line “Speed” = 30 of 30 |  | `minesweeper.sweep` |
| Bomb disposal | Clear an Expert field. | Expert | Finish | line “Safe squares” = 150 of 150 | ● | `minesweeper.bomb-disposal` |

#### Thirteen (`pyramid`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Lucky thirteen | Clear the pyramid. | Classic | Finish | line “Cleared” = 15 of 15 |  | `pyramid.lucky-thirteen` |
| Paired up | Make ten pairs from two pyramid cards. | Classic | Combo | line “Pyramid pairs” = 20 of 20 |  | `pyramid.paired-up` |
| Unlucky for some | Clear the pyramid within 22 s. | Classic | Speed | line “Speed” = 25 of 25 |  | `pyramid.unlucky-for-some` |

#### Summit (`tripeaks`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Peak bagger | Clear all three peak tops. | Classic | Full set | line “Peak tops” = 30 of 30 |  | `tripeaks.peak-bagger` |
| Up and down | Make a run of six cards. | Classic | Streak | line “Longest run” = 10 of 10 |  | `tripeaks.up-and-down` |
| Base camp | Clear it within 8 over stock par. | Classic | Par | line “Stock par” = 20 of 20 |  | `tripeaks.base-camp` |
| Summit sprint | Clear a Hard deal within 31 s. | Hard | Speed | line “Speed” = 25 of 25 | ● | `tripeaks.summit-sprint` |

#### Rummy Rush (`rummy`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Down and out | Go out with all seven cards combined. | Classic | Finish | `out` = 1, `melded` ≥ 7 |  | `rummy.down-and-out` |
| Beat the deal | Go out within the deal’s par in turns. | Classic | Par | `out` = 1, `turns` ≤ `par` |  | `rummy.beat-the-deal` |
| Melding mind | Go out within par on Hard. | Hard | Par | `out` = 1, `turns` ≤ `par` |  | `rummy.melding-mind` |

#### Hit Me (`hitme`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Hold the table | Deal with every ship and keep all 3 lives. | Classic | Clean | `cleared` = 1, `lives` ≥ 3 |  | `hitme.hold-the-table` |
| Card counter | Shoot down 26 ships with hands of 21. | Classic | Max-out | `part_goals` ≥ 90 |  | `hitme.card-counter` |
| Last card standing | Deal with every ship on Expert. | Expert | Finish | `cleared` = 1 |  | `hitme.last-card-standing` |

#### Coral Pop (`bubble`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Reef raider | Clear the whole reef. | Classic | Finish | line “Bubbles cleared” = 120 of 120 |  | `bubble.clear` |
| Treasure chest | Drop all six chests. | Classic | Full set | line “Treasure” = 60 of 60 |  | `bubble.chests` |
| Every shot counts | Clear the reef in 20 shots on Hard. | Hard | Max-out | line “Shots” = 20 of 20 |  | `bubble.every-shot-counts` |

#### Rainbow Bridge (`inkbridge`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Pot of gold | Pot all six coins. | Classic | Finish | line “Coins potted” = 60 of 60 |  | `inkbridge.pot-of-gold` |
| Ink saver | Pot every coin within its ink target. | Classic | Par | line “Ink saved” = 54 of 54 |  | `inkbridge.ink-saver` |
| Quick draw | Pot all six coins on Hard with 37 seconds left. | Hard | Max-out | line “Speed” = 31 of 31 |  | `inkbridge.quick-draw` |

#### Gemstone (`matchup`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Forward planner | Earn every refill point. | Classic | Max-out | line “Refills” = 30 of 30 |  | `matchup.forward-planner` |
| Goal getter | Meet five colour goals. | Classic | Full set | line “Colour goals” = 65 of 65 |  | `matchup.goal-getter` |
| Treasure hunter | Bring two treasure chests down on Expert. | Expert | Full set | line “Treasure” = 65 of 65 |  | `matchup.treasure-hunter` |

#### Tilt (`tilt`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| No falls | Finish all three mazes without a marble falling. | Classic | Clean | line “Mazes” = 170 of 170, `falls` = 0 |  | `tilt.no-falls` |
| Par four | Beat par time in all three mazes. | Classic | Par | line “Par times” = 30 of 30 |  | `tilt.par-four` |
| Marble madness | Finish all four Hard mazes within 58 s. | Hard | Speed | line “Mazes” = 170 of 170, `endedSeconds` ≤ 58 | ● | `tilt.marble-madness` |

#### Bring It Down (`bringdown`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Falling into place | Bring down every tower. | Classic | Finish | `won` = 1 |  | `bringdown.falling-into-place` |
| Demolition expert | Take all five blocks with one charge each. | Classic | Max-out | `oneCharge` ≥ 5 |  | `bringdown.demolition-expert` |
| Good neighbours | Bring down every tower on Hard and hit no homes. | Hard | Clean | `won` = 1, `homesHit` = 0 |  | `bringdown.good-neighbours` |

#### Outpost (`outpost`)

| Name | Goal | Level | Style | Check | Coin | Id |
|---|---|---|---|---|:-:|---|
| Not on my watch | Hold the outpost through every wave. | Classic | Finish | `finished` = 1, `held` ≥ `waves` |  | `outpost.not-on-my-watch` |
| Bring it on | Take all 20 points for starting waves early. | Classic | Max-out | from `outpostRev` 3: line “Sent early” = 20 of 20; before: line “Early waves defended” = 40 of 40 |  | `outpost.bring-it-on` |
| All heart | Hold every wave with all 100 health left. | Classic | Clean | `finished` = 1, from `outpostRev` 3: `health` ≥ 100; before: `hearts` ≥ 4 |  | `outpost.all-heart` |
