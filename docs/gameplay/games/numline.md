# Ballpark

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `numline` | Puzzles · Number | `ballparkRev=1` `depthRev=3` `numberClockRev=1` `numlineRev=2` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Number**  
**Agreed** · 22 December 2026 · gameplay decision

## Objective

**Agreed** · Estimate five values on each of three number lines. As expressions get harder, the ruler gives fewer visual clues. See the [current ruler](https://github.com/Joefed98/brain-blitz-duel/blob/bf811eed085a8927c8edd1679e7166138a75dd35/src/puzzles/numlineRuler.tsx) and [existing Easy intervals](https://github.com/Joefed98/brain-blitz-duel/blob/bf811eed085a8927c8edd1679e7166138a75dd35/src/lib/levels/gameLevels.ts).

## Keep

**Agreed** · After each set of five, reveal the true positions and the percentage error for each estimate. Measure the gap as a percentage of the full line length, including on scales that cross zero.

## Cut

**Agreed** · Remove reference pins completely, including the counter and the ability to reveal an exact value anywhere. The ruler already provides reference points for estimation.

**Agreed** · Remove separate bullseye bonuses, hidden endpoints and the extra penalty for very inaccurate guesses. Distance already reduces the score.

## Change

**Agreed** · Apply the same markings to all three lines at each difficulty. Keep both endpoint values visible throughout. Use subtle, evenly spaced dashes with a slightly longer halfway dash. Counts below exclude the endpoints.

## Add

**Agreed** · **Example** — On a Normal line from 0 to 1,000, the longer centre dash represents 500. For 45% of 1,000, place the marker halfway between the fourth and fifth dashes from zero.

**Agreed** · Show each rival’s number of completed estimates. Show average percentage error after the round.

## Controls

**Agreed** · Drag the marker to the estimated position and confirm. Each confirmed placement locks. Ask for 15 estimates in total, including fractions, percentages, powers and square roots.

## Levels

| Status | Difficulty | Lines and values | Interior dashes on each line | Full credit within |
|---|---|---|---|---:|
| **Agreed** | Easy | Straightforward values on 0–10, 0–100 and 0–1 | 9 numbered dashes at tenths | 4% |
| **Agreed** | Normal | Fractions, percentages and powers on scales including 0–1, 0–100 and 0–1,000 | 9 unnumbered dashes at tenths | 3% |
| **Agreed** | Hard | Harder fractions, negative values and roots, including −100 to 100 | 3 unnumbered dashes at 25%, 50% and 75% | 3% |
| **Agreed** | Expert | Large ranges up to 10,000, complex expressions, fractions and negatives | 1 unnumbered dash at halfway | 3% |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Placement accuracy | 150 | Multiply 150 by mean accuracy across all 15 estimates. |
| **Agreed** | Speed | 30 | Scale the time bonus by the same mean accuracy. |
| **Agreed** | Consistency | 20 | Award the proportion of 15 estimates inside the full-credit band, including the boundary. |
| **Agreed** | **Total** | **200** | All 15 within tolerance and full speed credit. |

**Trial** · 90 seconds, or 75 on Expert. Full speed credit within 60 seconds, or 45 on Expert.

## At time or failure

**Agreed** · Placing all 15 markers alone never guarantees 150. The existing accuracy curve gives full credit inside the band and falls evenly to zero at 20% error, or 25% on Easy. The gallery’s unfinished-round baseline gives up to 8 per placement according to accuracy and up to 10 for early progress, capped at 130. Confirm the unfinished-round rule and speed targets during testing. No clock change agreed.

## Open details

**Agreed** · **Validation** — Give rivals identical lines and markings. Check the dash counts, labels and locked answers on all three lines, including on small screens and across negative ranges. A zero crossing must not add a duplicate dash. Check the tolerance boundaries, zero-error placements, partially completed rounds and a human-feasible 200 at each level. Use a new gameplay version for the change (gallery proposal ballparkRev 2). Preserve old rounds and scoring. Review the outstanding Easy difficulty check separately with Joe before any change.

## Next batch: place and name in turn (`ballparkRev` 3)

> **Next batch** · 26 December 2026 · Joe agreed the direction after the roster review (branch `codex/roster-review-dec26`, `docs/design/roster-review-dec26/README.md`); the numbers below are Trial until Joe has played them on his phone. Older rounds keep their own stamp's rules (`scripts/puzzles-a-check.ts`).

**Trial** · The same three lines of five marks, but the steps take turns: **place** a number, then **name** one already marked, from four choices. Eight to place, seven to name.

**Trial** · A right name is worth a perfect mark and stays on the ruler with its value, a landmark for the numbers still to place on that line. A wrong one earns nothing and leaves no landmark.

**Trial** · The four choices sit 8%, 5%, 7% and 9% of the line apart (Easy to Expert), always wider than the full-credit band. 70 seconds, full speed by 45 (Expert 65 and 42); it was 90 and 60 (Expert 75 and 45). Lines, dashes, tolerance and the 150 + 30 + 20 are `ballparkRev` 2's.

Numbers in `src/lib/duel/ballparkNames.ts`.

## Mode fit

**Trial** · **Ranked** · Reserve  /  **Best fit** · Score Attack  /  Parallel estimation on identical lines.

**Trial** · Ranked reserve. Very good for Rooms and Knockout. Excellent for Score Attack.
