# Topsy-Turvy

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `gravity` | Puzzles · Pattern | `gravityRev=9` `patternTimingRev=1` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Pattern**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Guide every marble into its matching cup across a sequence of boards. Every tilt affects all loose marbles. Decide which cups to fill first and where the remaining marbles will end up after a switch activates. The round has a single 120-second clock and unlimited tilts. Joe’s revised difficulty progression below supersedes the [earlier switch-hole plan](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/gravity/README.md).

## Keep

**Agreed** · **Cups** — Marbles roll over other colours’ cups. A marble entering its own cup stays there and blocks subsequent movement. Keep the opening tilt free of immediate finishes. Clear every cup to advance. The last board completes the round.

**Agreed** · **Fair play** — Give every player the same sequence of boards, switch locations and turn directions. Players solve independently. Show progress through the round and par for each board.

## Cut

**Agreed** · Remove all per-board tilt limits and forced advancement when tilts run out. Continue on the current board until cleared or the round clock expires. Keep stars out of scoring. Retain the incentive to solve efficiently.

## Change

**Agreed** · **Wall switches** — Show a striped three-square wall and a dashed outline of its next position. Its central pivot is the colour of the marble that works it; the cup has no mark of its own. Once the triggering roll settles, the wall turns 90 degrees. If a marble occupies its path, pulse the waiting wall and turn it at the end of the first roll that leaves the path clear. A filled switch stays filled.

**Agreed** · **Gravity switches** — Show a clockwise or anticlockwise arrow on a plate at the tray’s edge before activation, in the colour of the marble that works it. When the matching marble fills its cup and the roll settles, rotate the entire tray 90 degrees in the indicated direction. All loose marbles then roll towards the bottom of the screen under gravity. Locked marbles stay in their cups and move with the tray. The rotation and automatic roll cost no additional tilt.

**Agreed** · **Chain reactions** — An automatic roll can fill another switch cup and trigger its effect. Follow each move through to rest. A filled cup cannot repeatedly trigger itself. Make each rotation and resulting roll easy to follow.

## Add

**Agreed** · Show rivals’ completed marble counts without revealing their moves. Normal has 18 marbles in total. Keep the opening board approachable so the first few tilts show progress.

**Agreed** · Replay a shortest solution after the round. Mark the switch activations and show which rolls followed automatically.

**Agreed** · **Worked examples** — On Normal, filling blue immediately could turn a wall across purple’s direct route. Send purple through first, then fill blue. On Hard, a clockwise quarter-turn makes the old right edge the new bottom. A loose marble that was lined up to roll right can now reach its cup automatically. On Expert, it could fill a wall switch along the way.

## Controls

**Agreed** · **Board and controls** — Keep the 10 × 10 three-dimensional tray, stone obstacles, glass marbles and matching cups. Colour alone matches a marble to its cup: no patterns or marks on either. Swipe to tilt up, down, left or right, or use the arrow keys on a computer. No arrow pad is drawn. Every loose marble rolls until it reaches an edge, an obstacle or another marble.

**Agreed** · **Recovery** — Keep Undo and Reset on the current board. Undo returns the tilt and Reset returns the board’s tilts. Time continues. Restore the corresponding marble positions, cup states, board orientation, wall position and any pending turn when reversing play.

## Levels

| Status | Level | Boards | Marbles per board | Agreed challenge |
|---|---|---:|---:|---|
| **Agreed** | Easy | 2 | 3 | Fixed obstacles only. Learn how filled cups block movement. |
| **Agreed** | Normal | 3 | 6 | One rotating wall per board. A switch opens one route while closing another. |
| **Agreed** | Hard | 3 | 7 | Gravity switches rotate the whole tray and cause an automatic roll. |
| **Agreed** | Expert | 3 | 8 | Combine rotating walls and whole-board gravity switches. Plan the order and anticipate chain reactions. |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Completion | 150 | Clear every board within 120 seconds. |
| **Agreed** | Speed | 30 | Reward an earlier finish. The earlier gallery uses **Trial** 40 seconds for full points on Normal. Recheck the speed targets with the new mechanics. |
| **Agreed** | Tilt efficiency | 20 | Full credit at the combined minimum player tilts across the boards. Zero at 1.5 times that minimum or more. Extra tilts remain playable. |
| **Agreed** | **Total** | **200** | Clear every board at the combined minimum within the full speed target. |

## At time or failure

**Agreed** · Count player tilts using the [existing Undo and Reset rules](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/src/lib/duel/topsy.ts). A tilt that moves nothing does not count. Exclude automatic movement from both par and the player’s total. At expiry, award up to 120 for the share of marbles home plus up to 10 for early progress, applying the existing reduction for wasted movement. Cap unfinished scores at 130.

## Open details

**Trial** · **Validation** — Use a new gameplay version, proposed as gravityRev 10 in the gallery. Preserve the original limits and scoring for historical replays. Prove the minimum using the actual switch effects, orientation, automatic rolls and pending turns. Verify that changing the order of cup fills matters and that each deal has a human-feasible route to 200. Check that the old input log limits cannot silently end a legal run.

**Agreed** · **Open implementation details** — Specify the order when multiple switches fire on the same roll, the exact switch counts on Hard and Expert, and how to settle a chain already in motion at the buzzer. Validate Undo, Reset and scoring through a complete chain. The earlier two-switch reversal of the same wall is no longer a requirement for every Expert board.

**Agreed** · [Tilt refunds](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/duel/topsy.ts#L249-L285) · reviewed source.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Ranked  /  Parallel gravity and route planning.

**Trial** · Excellent candidate for Ranked, Rooms, Knockout and Score Attack. Ranked selection remains open.
