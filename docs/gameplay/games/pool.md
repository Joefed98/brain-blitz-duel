# Cue Ball

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `pool` | Arcade · Sports | `poolRev=7` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Sports**  
**Agreed** · 20–21 December 2026 · Arcade record

## Objective

**Agreed** · Pot the assigned balls and finish with a legal black.

## Keep

**Agreed** · **Parallel.** 90 seconds, seven assigned spots or stripes, four opposing balls and black. Retain aim, power, follow, draw, side spin, cushion physics and fouls. Five required on Easy, seven otherwise. No streak or fifth-pot speed bonus.

**Changed** · 2 January 2027, `poolRev` 10 · Balls pay 22 each (154), the black 16, positions 6 each as before (it was 140, 30 and 30); a foul costs 5 on Easy and Normal, 8 on Hard and 10 on Expert (it was 5, 10, 10 and 15). The table, the cue and the layouts are as they were.

## Cut

**Agreed** · Remove streak and special pot-order bonuses.

## Change

**Agreed** · Judge position by the next legal direct shot left by the white.

## Add

**Agreed** · Allow a future shared table with a cushion lag.

## Controls

**Agreed** · 23 December 2026 · One cue action, built as `poolRev` 9. Drag to aim; take hold of the cue, pull it back and push it through the white to shoot. The length of the pull alone is the power. Spin is where the tip meets the white: a small cue ball beside the table holds a red dot for follow, draw and side, and it goes back to the middle after every shot. Letting go without pushing, or a second finger, puts the cue down and plays nothing.

**Agreed** · Two views, the same shot from both: from high behind the white, or above the whole table. Pinch in, or press the gold button (V on a computer), to rise; spread, or press again, to come down. After the strike the view lifts to show the roll, and always comes back behind the white. Phones without 3D, or on reduced motion or battery saver, play from above. The view behind the white is off for players until Joe's phone test (`scripts/phone-test-3d.sh`, then `/practice?game=pool&3d=pool`).

**Agreed** · The balls are seen turning as they roll. The table, its physics, the layouts, the aim line's length by level and the recorded shot (direction, power, tip) are `poolRev` 8's.

**Trial** · A slow drag turns the shot 0.03° a pixel, a fast one 0.30°. A full pull is 90 px. The lift takes 0.35 s, the return 0.45 s. All in `POOL9_TRIAL`.

## Levels

**Agreed** · Five assigned balls on Easy and seven otherwise. Tighten layouts and reduce assistance.

## Scoring

**Agreed** · Assigned balls 140 total, 28 per required Easy ball or 20 otherwise. Legal black 30. After a successful pot, any clear legal direct next pot from the resting white earns 6, up to 30. No designated position zones. Test deliberate cushion setups. **Trial** Scratch costs five seconds. **Trial** foul deductions 5/10/10/15. Tighten layouts and reduce assistance.

## At time or failure

**Agreed** · Apply scratch and foul costs. Keep legal pot credit at expiry. Live play ends on a legal black.

## Open details

**Agreed** · Check intentional cushion setups, tied lags and break faults.

## Mode fit

**Trial** · **Ranked** · Priority  /  **Best fit** · Ranked  /  Shared table after cushion challenge.

**Agreed** · **Live.** Independent lag off the far cushion, closest return to the starting cushion chooses who breaks. Shared table, seven per side. Retain turn on legal pot, pass after miss, opponent ball in hand on foul. Shot clocks. Legal black wins. Detail tied lag and break faults before build.
