# Downhill

| Type id | Category in the record | Stamps dealt |
|---|---|---|
| `downhill` | Arcade · Sports | `downhillRev=6` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Sports**  
**Agreed** · 20–21 December 2026 · Arcade record

## Objective

**Agreed** · Finish with the fastest adjusted ski time.

## Keep

**Agreed** · Countdown and simultaneous start. Chase view, drag steer or optional tilt, timed downward pole-push swipe, still finger to tuck. Aggressive carving slows. Poles and fences matter. Splits a third and two thirds of the way through the gates.

**Agreed** · 23 December 2026 · A long, tall, steep mountain fit for a race between friends (`downhillRev` 3), in place of 24 gates and 60 seconds. The slope changes as you go and sets how fast you run.

**Trial** · 1,700 m long and a 700 m drop at every level, on a slope 30 m wide: four pitches (23° to 35°) and four glides (15° to 17°), their order dealt by the seed. A 120 second run clock.

| Trial | Easy | Normal | Hard | Expert |
|---|--:|--:|--:|--:|
| Gates | 40 | 48 | 54 | 60 |
| Splits after gates | 13, 26 | 16, 32 | 18, 36 | 20, 40 |
| Gate width | 6.6 m | 5.6 m | 4.9 m | 4.4 m |
| Runs of four linked gates | 0 | 2 | 4 | 6 |
| Target time, about | 85 s | 75 s | 70 s | 66 s |

**Agreed** · 26 December 2026 · A shorter hill where every clean gate counts (`downhillRev` 4), after the outside review: a fast run used to lose nothing for a gate missed under the target time.

**Trial** · 1,050 m long and a 433 m drop, three pitches and three glides, a 75 second run clock. Course 100, clean gates 60, time 40. A missed gate still adds two seconds.

| Trial, `downhillRev` 4 | Easy | Normal | Hard | Expert |
|---|--:|--:|--:|--:|
| Gates | 25 | 30 | 33 | 36 |
| Splits after gates | 8, 16 | 10, 20 | 11, 22 | 12, 24 |
| Runs of four linked gates | 0 | 2 | 3 | 4 |
| Open stretches of three | 2 | 2 | 2 | 2 |
| Target time, about | 56 s | 50 s | 47 s | 44 s |

**Agreed** · 31 December 2026 · The race (`downhillRev` 5, `docs/build-dec-2026/races-final-dec31.md`): one long, steep mountain in parts, on a 90 second clock, against five other skiers, with a split at the end of each part. Real skiing: carving keeps speed and a skid loses it, the poles are knocked flat by leaning into them, the push is a swipe down and lift in rhythm, the tuck is a drag down and hold, and crouching before a roll keeps him low.

**Trial** · Course 150 and time 50, against a proved best run. A missed gate adds two seconds. A fall takes all his speed and holds him half a second, growing to one and a half.

| Trial, `downhillRev` 5 | Easy | Normal | Hard | Expert |
|---|--:|--:|--:|--:|
| Length | 1,484 m | 1,455 m | 1,411 m | 1,322 m |
| Gates | 37 | 38 | 40 | 40 |
| Best run, about | 70 s | 68 s | 67 s | 69 s |

**Trial** · 2 January 2027 · Levels that really differ (`downhillRev` 6), after the ranked review found the level changed nothing. The same race and skis; each level is a longer mountain with more gates, set narrower and wider across.

| Trial, `downhillRev` 6 | Easy | Normal | Hard | Expert |
|---|--:|--:|--:|--:|
| Length | 1,544 m | 1,629 m | 1,694 m | 1,796 m |
| Gates | 37 | 42 | 49 | 54 |
| Best run, about | 68 s | 73 s | 75 s | 80 s |

## Cut

**Agreed** · Drop gold flags, collection and gate points. (26 December 2026: points for clean gates are back, see Keep.)

## Change

**Agreed** · Missing a gate adds time. Clipping one costs momentum.

## Add

**Agreed** · Show splits and a personal best for repeat practice.

## Controls

**Agreed** · Drag or tilt, swipe down for a pole push, hold still to tuck. 23 December 2026: tilt and tuck work together. With tilt on, a finger that pushes or holds still leaves the steering to the tilt; sliding it sideways takes the steering over.

**Trial** · A lean up to 40 % keeps the tuck; a harder one stands you up, and you fold again as it eases while the finger still holds. A finger takes over from tilt after 18 px. Tilt is read 30 times a second.

## Levels

**Agreed** · Tighten linked turns and spacing. From `downhillRev` 6 (2 January 2027) each level is also a longer mountain with more gates on it, so a harder level leaves less time to spare. The gates by level are in the table above (Trial).

## Scoring

**Agreed** · **Result.** Fastest adjusted time. **Trial** Add two seconds per missed gate (one second until `downhillRev` 3), clipping costs momentum. Shortcuts never pay. No gold flags, collection or gate points. **Agreed** Progress 0–149, finish 150 plus 50 on adjusted time: all 50 at the target time, then **Trial** 2 fewer a second, none 25 seconds after. Practice targets, splits, personal best, optional ghost and retry. Non-contact rivals when supported. Tighten linked turns and spacing.

**Agreed** · 26 December 2026 (`downhillRev` 4) · Three parts: **Trial** course 0–99, 100 at the finish; clean gates 60, an equal share for each gate taken without touching a pole; adjusted time 40, 2 fewer a second after the target time, none 20 seconds after. The two seconds a missed gate adds stay, because a room places finishers by the adjusted time.

**Agreed** · 31 December 2026: a quick swipe down and lift is a push, a drag down that is held is the tuck, a sideways drag leans. Holding still no longer tucks.

## At time or failure

**Agreed** · Use adjusted time for finishers and verified course progress for unfinished skiers.

## Open details

**Agreed** · Check that deliberate misses never make a shortcut worthwhile. Tested 23 December 2026 on `downhillRev` 3 with the best line the planner finds: leaving out one of the sharpest gates saved up to 1.2 seconds, so at one second a miss it paid now and then. A missed gate now adds two seconds, and none of the gates tested pays. Tested again 26 December 2026 on `downhillRev` 4: 0.8 seconds at the most. On `downhillRev` 5, 31 December 2026: the gates that bend the line most were timed on every mountain before it was dealt. On a few, one saved more than the penalty (2.8 seconds at the worst), so no mountain where one saves more than 1.8 seconds is dealt.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Time trial  /  Later non-contact skiers.
