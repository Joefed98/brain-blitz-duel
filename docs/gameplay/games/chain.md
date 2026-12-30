# Don’t Break the Chain

| Type id | Category in the record | Stamps dealt on this branch · 30 December |
|---|---|---|
| `chain` | Puzzles · Speed | `chainClockRev=1` `chainCycleRev=1` `chainDepthRev=6` `chainTimeRev=1` `puzzleScoreRev=3` `rulesVersion=2` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Speed**  
**Agreed** · 22 December 2026 · gameplay decision

## Objective

**Agreed** · Follow the displayed sequence of coloured shapes before the time for each tap runs out. A break costs progress on the current board. Players can recover and finish the round. See the [existing rules](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/duel/chain.ts) and [level settings](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/levels/speedLevels.ts).

## Keep

**Agreed** · Deal a fresh board and sequence after each completed cycle. The arrow points back on a reversed board.

**Trial** · Two links before either change of direction, a gold arrow beside “Next” shows where the next row starts. The blue arrow still belongs to the current row. The countdown gets quieter after the first board and brightens as time runs short.

**Agreed** · Shorten the time allowed between taps as the chain grows. Retain the level progression below. Everyone plays the same boards in the same order.

## Cut

**Agreed** · Remove instant elimination on a wrong tap or missed deadline, separate milestone points and Overcharge. Drop the connected-charms proposal. Players can select the matching charm anywhere on the board without planning a route between neighbours.

## Change

**Agreed** · A wrong charm or a lapse in momentum visibly snaps the chain. Restart the current board from its first required charm, keeping the same layout, order and direction. Keep every completed board secure. The round clock keeps running.

**Agreed** · **Example** — On Normal, a mistake on link 24 takes the player back to 20 completed links. They start again at link 21, still in reverse. Repeating links cannot earn duplicate progress.

## Add

**Agreed** · Show a countdown around the next required charm in the sequence preview and compact rival progress in links. Track the longest uninterrupted chain across boards. After the round, report that best chain and separate counts for wrong selections and expired tap windows.

## Controls

**Agreed** · Tap or click the charm matching both the shape and colour of the next symbol in the preview. Keep similar decoys that share only one attribute. The physical chain grows by one link for each correct selection.

**Trial** · Slide from one match to the next on the same board. The press links the first immediately. Lift over a different charm to attempt the second. Crossing other charms does nothing. A wrong landing breaks the row. Lifting on open cloth, a linked charm or a changed board adds nothing. Use the arrow keys with Space or Enter, or focus a charm and press Space or Enter.

## Levels

| Status | Difficulty | Links | Charms per sequence | Boards | Reversed boards | Round clock |
|---|---|---:|---:|---:|---|---:|
| **Agreed** | Easy | 24 | 4 | 6 | None | 60 s |
| **Agreed** | Normal | 40 | 5 | 8 | 5 | 45 s |
| **Agreed** | Hard | 48 | 6 | 8 | 4 and 7 | 60 s |
| **Agreed** | Expert | 56 | 7 | 8 | 3, 5 and 7 | 70 s |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Chain completion | 150 | Finish the entire chain. Count each link at most once. |
| **Agreed** | Speed | 30 | Reward earlier completion. Time spent replaying a board counts. |
| **Agreed** | Accuracy | 20 | Deduct 5 for each break, down to zero. |
| **Agreed** | **Total** | **200** | Finish within the full speed target without a break. |

## At time or failure

**Agreed** · Play continues after four breaks exhaust the accuracy bonus.

**Trial** · Speed is full by 19 / 32 / 39 / 47 seconds from Easy to Expert and runs down to zero at the buzzer. An unfinished chain pays up to 130 in proportion to the links still standing. Each break pauses input for 340 ms. The first selection after a break has no tap deadline. The round clock continues.

**Trial** · Step through the breaks in the answer panel. A wrong pick shows the two charms side by side. A timeout shows the missing charm. A clean round shows the fastest complete row in play order, or the next match if no row was complete.

## Revision history

Revision 4 keeps the Easy spare link. Revision 5 charges all breaks on all levels with 600 ms to restart. It keeps the original full-speed targets of 30 / 33 / 40 / 50 seconds. Revision 6 keeps the same scoring weights. See [server replay and control measurements](../../audit-dec30/perfect/chain.md).

**Agreed** · **Validation** — Test recovery on the first and last links of each board, repeated breaks, reversed boards, and expiry during a restart. A single failed tap must never cause two penalties. Check the countdown and rival progress against server replay, including retry-heavy runs that exceed the previous input limit. Verify the longest chain across board transitions and a human-feasible 200 on every deal. Use a new gameplay version and preserve older replays and scoring.

## Mode fit

**Trial** · **Ranked** · Candidate  /  **Best fit** · Rooms  /  Parallel recovery race.

**Trial** · Good Ranked candidate, excellent for Rooms and Knockout, very good for Score Attack. Ranked selection remains open.
