# Logic · timing and verification

[Visual comparisons](round-3.md) · [Shared observations](shared-observations.md) · [Original timing proposal](timing-proposal.md)

## Competitive changes

Only newly issued Colour Flood and Mosaic puzzles get `floodDeadlineRev: 1` or `nonogramDeadlineRev: 1`. The final deal layer runs after the wide bank replacement. The generated practice signature file changed only those two games. Old bests stay under their original signatures. The new `preLogicDeadline` pin reproduces the prior deals.

D is phase start plus preparation plus the advertised limit. An unfinished revision 1 board accepts legal changes strictly before D. Each handler samples the route clock and checks the rendered time too. It immediately updates the saved draft so a late React tick cannot lose the edit. The first expiry render freezes and submits once. Existing solve and move-budget ends still apply. Unstamped deals keep the sampled D−400 ms cutoff. No change to bank contents, limits, grading, transport grace, recorded demos, stored runs or historical answers.

## Checks run

- `logic-deadline-check.tsx` passed 64 stage cases across four levels, both games, Practice and Rooms clocks, both motion settings and both revisions. The independent clocks put the unused source past D. Inputs at D−401, D−400, D−200 and D−1, including a final Mosaic drag, were checked against D and D+1 attempts before a fresh render. The final draft, submission count, historical grade equivalence and stored answer passed. It also compared all 16 historical Easy Flood deals and the Mosaic intro byte for byte after isolating the single new stamp.
- `logic-room-deadline-check.ts` passed four two-player room route cases using the project harness with a two-second delayed result. Flood keyboard input yielded `2,1,3,1` and Mosaic pointer input yielded `0,1,2,3`. Both motion modes had one submission, zero time remaining, identical stored wire answer and matching server-graded answer. The Practice browser probe reproduced the same four outcomes using the route and a delayed grading stub. No production traffic.
- `room-send-check` passed 45 checks and `room-draft-check` passed 35. `practice-bests-check` passed 519. `practice-stamps --check` confirmed 104 current entries.
- `logic-current-check` passed all 56 game/level combinations on seed 41, including maximum-score probes with ideal answers. These establish reachability under the grader. Human solve time is a separate question.
- Chromium input checks passed for Box Six exhaustion, corrections and pencil notes, complete Box Six and Colour Flood runs graded at 200, and Polypotions hidden labels, cancelled effects and terminal shortcuts. Played comparison frames include real drags through Trail, Loopline, Shikaku and Island Link.
- `logic-polish-check`, `logic-review-fixes-check` (154), `killer-sudoku-stage-check` (113), `logic-art-check`, `logic-grid-check`, `logic2-demos-check` (30), `minefield-logic-check` (53 including 30 historical replays), design lint, its self-check and TypeScript passed. The five-game phone-gap probe passed 20 layouts across Flood, Tents, Polypotions, Shikaku and Regions. No phone-gap check edit is needed for those samples.
- `flood-wide-check` preserved 64 historical deals and 5,856 historical grade comparisons, including pinned and current replay. Its 16 current Easy failures are detailed below. The bank proofs and cycle tests reported no other failures.

## Exact pending check edits for Joe

None applied. Existing assertions, historical checks and fixtures remain unchanged.

1. `scripts/logic-demos-check.ts` passed 102 and failed nine. Retain the [seven Hanoi and one Minefield proposals](review-proposals.md#reproduced-on-this-branch). For the new Mosaic metadata mismatch add exactly these two lines immediately after `pinPreKiller(true);` in that same historical check.

```diff
+import { setDealPin } from "../src/lib/duel/dealEra";
+setDealPin("preLogicDeadline", true);
```

2. `scripts/flood-wide-check.ts` failed only for Easy seeds 4100 through 4205 in steps of seven. Keep the historical fixture intact. In the Easy branch at line 82 the proposed replacement is

```diff
-    if (!same(live, d.puzzle)) fail(`easy seed ${d.seed}: Easy's deal changed`);
+    const { floodDeadlineRev, ...beforeDeadline } = live;
+    if (floodDeadlineRev !== 1) fail(`easy seed ${d.seed}: missing deadline revision`);
+    if (!same(beforeDeadline, d.puzzle)) fail(`easy seed ${d.seed}: Easy's deal changed`);
```

3. `scripts/deal-identity-check.ts` passed 143 of 146. Every recorded deal digest, whole-room digest and live signature matched. The three failures concern a pin with no recorded variant (104 missing comparisons), the ordered layer list and the pin count. Exact string edits on this branch, with all other characters retained:

| File and line | Replace | With |
|---|---|---|
| scripts/deal-identity-lib.ts 153, POST_RECORDING_PINS | `"floodPreWide", "preKiller"];` | `"floodPreWide", "preKiller", "preLogicDeadline"];` |
| scripts/deal-identity-check.ts 125 | `floodWide killerSudoku"` | `floodWide killerSudoku logicDeadline"` |
| scripts/deal-identity-check.ts 185 | `names.size === 110` | `names.size === 111` |
| scripts/deal-identity-check.ts 185 | `110 era switches` | `111 era switches` |

## After deployment

Leave Flood difficulty unchanged. The previous great-bot Hard/Expert means of 190.6 and 189.6 differ by one point against the existing five-point threshold. Compare human completion rates, unused moves, timeouts and score spread on the new timing signature before considering balancing. No threshold, historical pin or scoring adjustment for difficulty is requested in this pass.
