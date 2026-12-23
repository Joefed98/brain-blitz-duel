# Bonk

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `whack` | Puzzles · Speed | `puzzleScoreRev=3` `speedPar=1` `whackRev=7` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Speed**  
**Agreed** · 22 December 2026 · gameplay decision

## Objective

**Agreed** · In 60 seconds, hit gophers wearing the hat shown on the active banner. Watch for the next hat colour and judge whether to tap now or wait for a change. The [earlier build](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/arcade/whack.ts) prevents appearances spanning a change. The new rules deliberately allow overlaps from Normal onwards.

## Keep

**Agreed** · **Pace and fairness** — Gophers appear more quickly as the round progresses. All players receive the same sequence of appearances, hazards and banner changes. Each player’s taps affect only their own board.

## Cut

**Agreed** · Remove diamonds, separate combo points and Overcharge. Do not add other power-ups. Consecutive hits can trigger satisfying feedback without changing the score.

## Change

**Agreed** · **Advance warning** — Keep the current hat prominent. Show the upcoming colour and a countdown before the switch. Give each colour a clearly distinguishable hat shape as a second cue.

**Agreed** · **Overlapping appearances** — A gopher can remain visible as the active colour changes. Judge its hat against the active banner at the moment of the tap. A gopher that becomes eligible at the switch starts its reaction clock then. A matching gopher that appears after a switch starts its clock when it appears. A target that stops matching is no longer eligible.

**Agreed** · **Example** — Gold is active and the countdown shows red next. A red hat appears shortly before the switch. An immediate tap costs 3 points. Waiting until red becomes active earns a correct hit, with reaction time measured from the switch. The two-second warning in the example is a tuning illustration.

## Add

**Agreed** · Show live rival scores. Keep the current rule, upcoming rule and switch timing legible alongside the action. Use consecutive-hit effects that leave all hats, hazards and the countdown visible.

## Controls

**Agreed** · Tap or click the burrow of a matching gopher. A hit ends that appearance. Avoid wrong hats, empty burrows and hedgehogs. A mistake costs points and the round continues.

## Levels

| Status | Difficulty | Grid | Challenge |
|---|---|---|---|
| **Agreed** | Easy | 3 × 3 | Longer appearances and simple switches. |
| **Agreed** | Normal | 3 × 4 | Gophers can stay visible across changes. |
| **Agreed** | Hard | 4 × 5 | Five to seven switches and more hedgehogs. |
| **Agreed** | Expert | 5 × 6 | Seven to nine switches, multiple simultaneous targets and one hedgehog in five appearances. |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Correct targets hit | 180 | Reward eligible gophers hit across the round. A single appearance can score once. |
| **Agreed** | Reaction speed | 20 | Measure from the start of each target’s eligible window. |
| **Agreed** | **Total** | **200** | Maximise correct hits and speed while avoiding mistakes. |

**Agreed** · Deduct 3 for a wrong hat, 3 for an empty burrow and 5 for a hedgehog. No extra points for streaks or for hits near a switch.

## At time or failure

**Agreed** · Close the active window at expiry. Only eligible hits count. The effect of missed targets on reaction scoring still needs calibration.

## Open details

**Agreed** · **Validation** — Use a fresh gameplay version and preserve the earlier schedules and scoring for historical rounds. Validate rule changes and taps on the server using the same clock as the player. Test taps immediately before, at and after a switch. Ensure every scored target gives a human enough time to react, especially when it becomes eligible late in an appearance. Verify a human-feasible 200 at all levels.

**Agreed** · **Open tuning** — Establish the countdown length, minimum eligible window, full-credit hit rate, reaction-speed curve and treatment of missed targets in that calculation. Test that ignoring difficult targets cannot improve the overall score.

## Mode fit

**Trial** · **Ranked** · Reserve  /  **Best fit** · Rooms  /  Parallel rule changes.

**Trial** · Excellent for Rooms and Score Attack, very good for Knockout, reserve candidate for Ranked.
