# Circuit Duel

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `circuit` | Arcade · Joulz | `circuitRev=1` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Joulz**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Keep one live pulse on a 6 × 8 board for up to 75 seconds. Plan a route, rotate wire tiles and decide how much of that route to spend at speed. Keep Overdrive at 1.9×. Remove its separate points and move all 30 to fresh wire. Joe has yet to play the game. The scoring split is agreed and the targets await playtesting.

## Keep

**Agreed** · **Opening** — An edge socket counts down before releasing the pulse. Read the opening line and prepare a route. Keep corners around the entire rim so an inward turn is available. Inside, use straight wires, bends and crossings. A crossing carries the pulse straight through.

**Agreed** · **Fresh wire** — The first completed traversal of a tile earns credit and starts its replacement timer. Used wire glows and fades. Crossing used wire again scores zero, leaves the streak intact without extending it and never resets the timer. Delay replacement on the occupied tile and the tile immediately ahead until clear. A replacement can earn fresh credit again.

## Cut

**Agreed** · Remove the standalone Overdrive award and extra power-ups.

## Change

**Agreed** · **Overdrive** — Hold the strip below the board with one thumb while turning tiles with the other. Hold Shift or O on desktop. Release to return to the current normal pace. The pulse speeds up through the round. No extra power-ups.

**Agreed** · **Example** — With 15 seconds left and a rival 12 points ahead, line up eight tiles. Hold Overdrive through the prepared stretch, then release early enough to plan the bend. The extra time can buy a longer run. Boosting into an unfinished turn can cost a spark.

## Add

**Agreed** · Show the immediate tile, a short route preview and a red warning for a broken connection.

## Controls

**Agreed** · **Turning** — Tap or click a tile to turn it 90° clockwise. The tile carrying the pulse is locked. On desktop use the arrow keys to select and Space to turn. Show a gold outline on the next tile, a faint preview of the following two and a red warning where the current route would fail.

## Levels

| Status | Starting values | Easy | Normal | Hard | Expert |
|---|---|---:|---:|---:|---:|
| **Trial** | Tiles per second before Overdrive | 0.85 → 1.6 | 1 → 2 | 1.2 → 2.4 | 1.4 → 2.8 |
| **Trial** | Sparks | 4 | 3 | 3 | 3 |
| **Trial** | First countdown | 3.5 s | 2.6 s | 2.1 s | 1.6 s |
| **Trial** | Restart countdown | 2.5 s | 2 s | 1.75 s | 1.5 s |
| **Trial** | Replacement delay | 5 s | 4 s | 3.5 s | 3 s |
| **Trial** | Interior mix in % (straight / bend / crossing) | 30 / 50 / 20 | 36 / 50 / 14 | 40 / 50 / 10 | 44 / 50 / 6 |
| **Trial** | Fresh tiles for 150 | 101 | 120 | 139 | 158 |

## Scoring

| Status | Component | Maximum | Starting rule to test |
|---|---|---:|---|
| **Agreed** | Fresh wire | 150 | Scale linearly to the level’s fresh tile target, capped at 150. Previously 120 points. |
| **Agreed** | Best streak | 30 | Longest uninterrupted run of fresh tiles, full at 24. A burn-out ends a streak. |
| **Agreed** | Sparks retained | 20 | No burn-outs earns 20, one earns 10, two or more earn zero. |
| **Agreed** | **Total** | **200** | Meet the fresh target and streak target with every spark intact. |

**Agreed** · The current build scores zero for no input and gives a played run at least one point. The earlier rule awarded up to 30 points for completing fresh tiles while Overdrive was held. It rewarded switching on just before a tile finished. Remove that bonus. Overdrive helps by allowing more wire to be completed in the same time. Show boosted stretches in the replay for context. Keep the result breakdown to the three scoring components.

## At time or failure

**Agreed** · **Burn-out** — Entering a tile without a matching connection or leaving the board costs one spark and ends the current streak. Keep the fresh count and best streak. With sparks left, restart from the next edge socket after its countdown. The clock keeps running. The last spark lost ends the run. At the buzzer count completed tiles only. Check the exact expiry tick and simultaneous events in replay.

## Open details

**Trial** · **Playtest priorities** — The development report’s elite bot had a median of 200 across 24 deals at each difficulty under the prior scoring. Its timing exceeds what most people can do. Test human planning time, sustained boosts versus last-instant taps, repeated loops, recovery after one mistake, ties and touch versus keyboard control. Retune fresh and streak targets from actual runs. Check rounding and the final tick, issue a new gameplay stamp and prove 200 on every deal under the new scoring. Keep previous replays unchanged.

## Mode fit

**Trial** · **Ranked tiebreak** · Priority  /  **Best fit** · Room finale  /  Identical starting boards, independent routes.

**Agreed** · **Parallel competition** — Identical starting layout, source sequence and replacement sequence for each cell. The same cell’s third replacement is identical even if it arrives at different times. Each player controls their own board. No route sharing, interference or ghosts. Keep the live score, remaining sparks, lead changes, rival burn-outs, significant streaks and boosts readable. Optional TV can show both boards in a duel.

**Agreed** · **Result** — Higher personal score wins. Other players can finish their own run. Preserve the final route picture with sources, fresh and reused wire, boosted sections and burn-outs.

**Trial** · **Fit** — Exceptional Room finale potential and a priority Ranked tiebreak candidate. Excellent for Score Attack and Weekend Cup, strong for Knockout. Keep the parallel format. Competitive selection depends on testing.
