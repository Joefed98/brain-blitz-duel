# Colour Flood and Mosaic timing proposal for review

**No timing change is included in the visual round.** The five-point difficulty check is a separate decision.

## Current behaviour

Both the original and wide stages in `src/puzzles/colourFlood.tsx` and the stage in `src/puzzles/nonogram.tsx` compare the sampled clock against the phase start plus the deal limit (or game default) minus 400 ms. The first update at or beyond that threshold sets `submitted.current` and calls `onSubmit`. Subsequent handlers reject edits. The actual lost time depends on tick cadence. A normal solve or an exhausted Flood move budget already ends input independently.

Practice has a second expiry path in `src/routes/practice.tsx` around lines 789–796. It grades the saved draft after elapsed time exceeds the duration. The duel route `src/routes/duel.$code.tsx` computes both a displayed clock deadline and a room timeout around lines 508–519. A room's transport grace is not extra thinking time.

## Proposed implementation, subject to Joe's approval

1. In `src/lib/duel/types.ts` add optional literal fields `floodDeadlineRev?: 1` and `nonogramDeadlineRev?: 1` to the respective puzzle types. Stamp every newly generated level, including Easy and banked deals, in a final category-specific layer in `src/lib/duel/generate.server.ts` after the wide-board replacement. Provide a pre-change deal pin through `src/lib/duel/dealEra.ts` for historical checks. Leave stored puzzles and already-issued rounds untouched.
2. In the two puzzle files keep the current early effect verbatim for unstamped deals. For revision 1 remove the 400 ms advance. Use the same clock basis as the displayed timer, including any preparation time. Define D as phase start + puzzlePrepMs(puzzle) + puzzleTimeLimitMs(puzzle). Admit an input only while the current synchronised clock is strictly less than D and no submission has been claimed. Check this at the actual tap, keyboard, paint, drag, Undo and Reset handlers as well as during render. A delayed React tick must not grant overtime. Complete solves and exhausted move budgets still finish immediately.
3. Have one owner freeze and send the last legal encoded draft at the first observation of D, with zero time remaining on expiry. Use the same claim for the stage and parent timeout paths. Preserve a final pre-deadline edit even if its render effect has not flushed. Prevent post-deadline moves from entering the draft or the timeline. Coordinate a shared clock and claim interface with Merge Captain before implementing the route changes. Keep existing server replay, receipt-time caps and grace rules.
4. Regenerate `src/lib/duel/practiceStamps.data.ts` via `bun scripts/practice-stamps.ts`. The existing signature recognises fields ending in Rev. New practice bests use separate signatures. Do not backfill old bests, rescore stored answers or relabel old recordings. Historical identity checks may need a specific pin, subject to separate approval of the exact diff.

## Reproduction and acceptance plan for Merge Captain

Use an unfinished board in practice, then repeat in a two-player room. Throttle the grade response by two seconds. Record the countdown, last draft, visible board, submission count and stored answer. Make legal changes at D−401, D−400, D−200 and D−1 ms with a controlled clock. At D and D+1 attempt another tap, drag, key and Undo. Also finish early while the response is delayed, then try another input.

In practice, inspect the holding frame and the stage receiving `locked={false}` around line 1107. In the room inspect `sender.claimed` around lines 762 and 1022 and `locked={!!myResult}` around lines 1983 and 2054. A claimed send can precede the result that sets the lock. This is a code-path concern, not a reproduced live-room incident. Verify the frame blocks keyboard as well as pointer input throughout that interval.

For revision 1 expect all legal pre-D changes, no changes at or after D, one request and an identical draft, stored answer and reveal. Repeat across all levels, original and wide Flood, Mosaic paint and cross modes, reduced motion, a suspended tab and a delayed room tick. Replay unstamped fixtures at the original cutoff and compare grades byte for byte. Keep Minefield's simulation clock outside this proposal.
