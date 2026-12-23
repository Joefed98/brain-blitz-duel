# Matchmaker

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `pairmatch` | Puzzles · Attention | `pairRev=5` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Attention**  
**Agreed** · 22 December 2026 · gameplay decision

## Objective

**Agreed** · Memorise the full layout, then find every matching pair within 90 seconds. Reward deliberate recall. The opening preview is separate from play and does not make every subsequent mismatch a memory mistake.

## Keep

**Agreed** · **Shared layout** — Every competitor sees the same arrangement for the same length of time. Each player works independently. The cards stay in their original positions.

**Agreed** · **Memory** — Track cards the player has turned over during actual play. Ignore taps on matched cards or a second tap on the same first card when assessing a turn.

## Cut

**Agreed** · Remove the timed gold-pair bonus, gold markers and separate streak points. Omit [earned peeks](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/pairmatch/README.md). A lucky early match should not unlock further information.

## Change

**Agreed** · Replace the [fixed three-second preview](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/duel/attentionRedesign.ts) with a full-board memorisation period scaled to the [number of pairs](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/levels/attentionLevels.data.ts). Show a countdown while all cards are face up. Turn the cards face down before starting the 90-second play clock. Exclude preview time from speed scoring.

## Add

**Agreed** · Expand the range of recognisable card illustrations while keeping colour and shape differences readable at the smallest Expert card size.

**Agreed** · Show rivals’ remaining pair counts without revealing card positions.

**Agreed** · After play, report total flips, mismatched attempts and the number of memory mistakes separately.

## Controls

**Agreed** · **Turns** — Tap or click two cards. Matching cards share the same colour and shape and stay face up. A mismatch turns back over. Keep the option to tap another card to skip the wait. Finish when all pairs are matched.

## Levels

| Status | Difficulty | Cards | Pairs | Preview | Play |
|---|---|---:|---:|---:|---:|
| **Agreed** | Easy | 16 | 8 | 4 s | 90 s |
| **Agreed** | Normal | 30 | 15 | 6 s | 90 s |
| **Agreed** | Hard | 42 | 21 | 8 s | 90 s |
| **Agreed** | Expert | 56 | 28 | 10 s | 90 s |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Completion | 150 | Match every pair within the play clock. |
| **Agreed** | Speed | 30 | Reward earlier completion after the preview. |
| **Agreed** | Memory accuracy | 20 | Deduct 2 per memory mistake, down to zero. |
| **Agreed** | **Total** | **200** | Finish within the full speed target without a memory mistake. |

**Agreed** · **Memory mistake** — Apply the [existing recall test](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/duel/attentionLevels.ts) across every level. When a turn starts, check whether the partner of the first card was turned over in an earlier turn and remains unmatched. If so, choosing the wrong second card costs 2 points. If the partner has never been turned over in play, a mismatch costs time only. Exclude the opening preview. Count at most one memory mistake per mismatched turn. Ten memory mistakes exhaust the accuracy bonus. Do not add a separate general mismatch deduction.

**Agreed** · **Example** — The player reveals a strawberry and a different card on turn one. Later they turn up the other strawberry first. Picking anything except the earlier strawberry now costs 2 points. Seeing the original strawberry only during the preview would not trigger a deduction.

## At time or failure

**Agreed** · An unknown partner costs time only. The precise unfinished score is open. Do not award completion speed on an unfinished board.

## Open details

**Agreed** · **Validation and open tuning** — Confirm level-specific speed targets and unfinished scoring. Check that the opening preview never consumes play time or enters the recall history, and that skipped animations preserve the flip order. Verify the server can reproduce the score from the deal and flip history. Preserve earlier replays and use a new gameplay version. Verify a human-feasible 200 on each level.

**Trial** · Test the 10-second Expert preview before changing it. Measure recall from turns played, excluding preview sightings. Keep Ranked in reserve.

## Mode fit

**Trial** · **Ranked** · Reserve  /  **Best fit** · Rooms  /  Parallel memory race.

**Trial** · Excellent for Rooms and Score Attack, very good for Knockout, reserve candidate for Ranked. Test whether speculative flipping can consistently beat deliberate memorisation before considering Ranked selection.
