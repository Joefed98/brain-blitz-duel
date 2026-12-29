# Three Cups

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `cups` | Puzzles · Attention | `cupsRev=1` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Attention**  
**Agreed** · 22 December 2026 · delegated review adopted

## Objective

**Agreed** · Follow the charge under a moving cup. Keep the round about continuous visual tracking.

## Keep

**Agreed** · Keep the visible starting charge, accelerating swaps, occasional feints, extra cups and a five-second selection window.

## Cut

**Agreed** · Skip hidden teleports, camera movement, point multipliers and any sound or shadow that identifies the answer.

## Change

**Agreed** · Every path must be traceable. A fake starts like a genuine exchange but both cups return visibly. Ignore input before the stop cue. A miss costs that shuffle, then show where the charge was and set up the next.

## Add

**Agreed** · Show the score by shuffle after everyone has chosen or the window closes. Offer a slow replay of the hardest miss afterwards. TV reveals wait for all picks.

## Controls

**Trial** · 12 shuffles, up to 115 seconds on Easy and 120 otherwise. Select one cup by touch, mouse or position key after it stops.

## Levels

| Status | Difficulty | What changes |
|---|---|---|
| **Trial** | Easy | Two to six swaps, fourth cup from round 7, one fake |
| **Trial** | Normal | Three to nine swaps, fourth cup from round 5 and fifth from 9, three fakes |
| **Trial** | Hard | Four to ten swaps, extra cups sooner and four fakes |
| **Trial** | Expert | Five to eleven swaps, five cups from round 7 and six fakes |

## Scoring

**Trial** · 150 for finishing all 12 with at least 10 right, or 11 on Expert. Up to 30 for decision time after the cups stop, excluding fixed animation. Award 20 less 8 per wrong or expired pick.

**Agreed** · Time decisions from the stop cue. Benchmark the curve before fixing thresholds.

## At time or failure

**Trial** · Give proportional credit for correct minus wrong picks across 12, floored at zero. An unanswered shuffle scores no hit. Play all shuffles even after missing the finish threshold.

## Open details

**Trial** · Test 30 and 60 fps playback for lost tracking, occlusion and device-dependent cues. A held click cannot pick early.

## Next batch: eight heats (`cupsRev` 3)

> **Next batch** · 26 December 2026 · Joe agreed the direction after the roster review (branch `codex/roster-review-dec26`, `docs/design/roster-review-dec26/README.md`); the numbers below are Trial until Joe has played them on his phone. Older rounds keep their own stamp's rules (`scripts/puzzles-a-check.ts`).

**Trial** · Eight heats of exactly nine seconds, on a beat no pick can move: the charge is shown, the cups swap for at most 4.7 s, 2.2 s to pick, 0.9 s to see it. A run is 74 s whatever the player does (it was up to 120). Seven right of eight is a finish, at every level.

**Trial** · Pick speed stays its own 30 points, timed from the moment the cups stop. Clean picks are 20, less 8 for each miss.

**Trial** · Later heats swap **two pairs at once**, and the charge's own cup is in at least two swaps in five, so no heat can be sat out. Guessing finishes less than once in 1,000 runs.

| Status | Level | Swaps, first heat to last | Extra cups | Two pairs at once | Fakes |
|---|---|---|---|---|---:|
| **Trial** | Easy | 3 to 6 | 4th from heat 4 | Never | 1 |
| **Trial** | Normal | 4 to 9 | 4th from heat 4, 5th from 7 | From heat 5 | 2 |
| **Trial** | Hard | 6 to 13 | 4th from heat 3, 5th from 6 | From heat 4 | 4 |
| **Trial** | Expert | 9 to 17 | 4th from heat 2, 5th from 5 | From heat 3 | 6 |

Numbers in `src/lib/duel/attentionPlay/cupsHeats.ts`.

## Mode fit

**Trial** · **Ranked** · Reserve  /  **Best fit** · Rooms  /  Parallel tracking and delayed TV reveals.
