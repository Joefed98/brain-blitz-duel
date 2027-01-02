# Rainbow Bridge

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `inkbridge` | Arcade · Strategy | `inkRev=18` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Strategy**  
**Agreed** · 21 December 2026 · gameplay decision

## Changed 1 January 2027 (`inkRev` 22)

Joe passed the prototype of 31 December: a drawn line is firm, and a pluck throws the coin (pull anywhere as it falls, let go as it lands). Six drops in 75 seconds.
Coins potted 60, ink saved 54, plucks 55, speed 31. The flexible ink, its anchors and the live levels below are gone from what rooms deal; older rounds keep
them. Rules, levels and the three players' scores: `docs/arcade-standard/inkbridge.md`, "inkRev 22".

## Changed 26 December 2026 (`inkRev` 20)

**Agreed** · A review with an outside critic found that ten drops over 120 seconds stretch the game. The direction Joe agreed: six
contrasting anchor puzzles in 75 seconds. This replaces "ten levels in 120 seconds" and the scoring table below: coins
potted 120 (20 each), ink efficiency 48 (8 each), completion speed 32 (all six only). Live levels: Normal 6, Hard and Expert 5
and 6. The rest of this page stands. The six questions are in [arcade-standard/inkbridge.md](../../arcade-standard/inkbridge.md).

**Trial** · Easy's pot is 88 px wide (110 before), so that level 4's line used twice can be told from any other line.

## Objective

**Agreed** · Draw a route for a gold coin to roll, spring and land in the pot. Let players discover different ways to solve the same course. The revised design needs implementation and testing.

## Keep

**Agreed** · **Timing** — Keep stationary and moving pots, obstructing birds and later levels with live drawing. On a live level, draw the first line before release and add more while the coin falls. Keep the current safeguards against drawing through birds or too close to the coin. Live strokes become solid when the player lifts their finger or releases the pointer.

**Agreed** · **Competition** — Give everyone identical layouts, movement schedules and ink limits. Each player draws independently. Use the events feed for level completions and changes of leader. Keep rival drawings hidden during play so they cannot reveal a solution.

## Cut

**Agreed** · Remove bouncing clouds from play. Keep clouds as distant scenery with no collision, rebound or scoring effect. Flexible ink is the only springboard.

**Agreed** · Remove collectible clovers and their bonus routes, separate trick-shot points and other collectible or power-up incentives. No points depend on following a prescribed route or using a particular obstacle.

**Agreed** · The earlier scoring for mandatory spring gaps and first-attempt pots is superseded. Players can experiment and retry within the clock.

## Change

**Agreed** · **Stage 1** — Use flexible ink and anchors. Clouds remain decorative. Check the player can predict the rebound.

**Agreed** · **Stage 2** — Add rotating paddles, one-way gates and moving platforms once the bounce is predictable. Retain the same span physics.

**Agreed** · **Flexible ink** — The unsupported length between supports determines how a stroke behaves. Short spans stay rigid, medium spans flex slightly and long unsupported spans bend under the coin before springing back. Use a single predictable rule with no material selector. Preview flexibility before release so players can adjust the span. Test the transition between behaviours and keep the preview consistent with the simulated bounce.

**Agreed** · **Example** — A bird blocks the line to a higher pot. Draw a ramp down to a long flexible span, use the rebound to clear the bird and add a short landing rail in flight to catch the moving pot. A shorter or more efficient solution earns the same completion credit.

## Add

**Agreed** · **Anchor points** — Give players places to support rails and control the flexible span.

**Agreed** · **Rotating paddles** — Introduce timed openings and deflections.

**Agreed** · **One-way gates** — Allow the coin through in one direction.

**Agreed** · **Moving platforms** — Create temporary opportunities to bridge gaps. Introduce features gradually and leave room for players to see and draw their routes.

**Agreed** · **Post-game comparison** — Show the players’ successful drawings side by side after play so they can compare solutions without giving them away during the round.

## Controls

**Agreed** · Ten levels in 120 seconds. Players draw freehand rainbow rails with a finger or pointer, then press Release to drop the coin. Keep the ink budget, the ink target for each level, undo with an ink refund and reset. A failed drop clears the lines. Retry while the clock runs, with no attempt limit.

## Levels

| Status | Level | Challenge |
|---|---|---|
| **Agreed** | Easy | Wide stationary pots, generous ink and no live drawing. Teach springboards by having the player draw a flexible bridge between two clearly marked anchors. |
| **Agreed** | Normal | Flexible rails, moving pots and two live levels, 9–10. |
| **Agreed** | Hard | Narrower pots, rotating obstacles and three live levels, 8–10. |
| **Agreed** | Expert | Moving birds, chained launches, tight ink budgets and four live levels, 7–10. |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Coins potted | 120 | Twelve per completed level. |
| **Agreed** | Ink efficiency | 50 | Up to five per potted level against that level’s ink target. |
| **Agreed** | Completion speed | 30 | Available only after potting all ten coins. |
| **Agreed** | **Total** | **200** | Pot all ten, meet every ink target and finish within the full speed target. |

## At time or failure

**Agreed** · A failed drop clears the lines. Retry while time remains. Score potted levels and their ink awards. Completion speed requires every coin.

## Open details

**Agreed** · **Why the clouds changed** — The [existing simulation](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/src/lib/arcade/inkBridge.ts) gives clouds a minimum rebound and tracks cloud tricks. Joe approved removing both. The first marked span teaches the same launch skill players use later. One rebound rule makes the result easier to predict. Recheck any layout that relied on a cloud for its route or score.

**Agreed** · **Testing** — Set the ink and speed curves, treatment of failed attempts for ink scoring, bounce strength, support spacing, moving contact timing and exact buzzer rules. Test fingertip and mouse precision, live drawing delays, alternative routes and attempts to bypass flexibility by joining very short strokes. Verify a human-feasible route to 200 on every updated deal under the revised physics. Use a new gameplay stamp and preserve earlier replays.

## Mode fit

**Trial** · **Ranked** · Very strong  /  **Best fit** · Rooms  /  Independent drawing. Compare solutions after play.

**Trial** · Very strong Ranked candidate. Exceptional potential for Rooms and Score Attack, excellent for Weekend Cup and Knockout. Final Ranked selection is open.
