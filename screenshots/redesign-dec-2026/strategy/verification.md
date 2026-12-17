# Verification for Strategy input review and Normal intro recordings

Run scripts with `bun scripts/<name>.ts` followed by any indicated arguments. Self-replay ran with `--part=1/4` through `--part=4/4`. TypeScript used the local binary. All previous assertions and recordings remain intact. Only the two explicitly requested entries were appended to the general self-replay list. The two new rows have an independent replay check. [Review the exact proposals](check-proposals.md) separately.

## Expert review rerun at 6ca77de00

[All 13 failures, source lines, before and after text and reasons](check-proposals.md) · [Deal-by-deal replay and timing](experts/README.md)

The documentation pass reran all thirteen failing checks in the table below. It also reran `strategy-visual-check`, `strategy-historical-demos-check` and `strategy-intro-replay-check`. All three passed. In a separate archive of the original PR base, `overcharge-o3-check bubble` and `strategy-demos-check` both passed. All 11 candidate regenerations matched. All 36 Expert proofs, the five additional bridge timing studies, 23 reef delay sweeps and 44 viewport captures completed. A read-only comparison verified all 37 proposed blocks against 47 original lines in 14 files. TypeScript parsed the proposed snippets in context in memory. They have not been installed, type-checked as replacements or run as altered checks.

The other results below come from the previous passes. The prior report missed the BANK source mismatch. The latest result below supersedes that count.

## Previous independent review

[Input audit, release windows and Expert deal study](input-review.md) · [Corrected BANK captures](intros/coral-bank.png) · [Reduced-motion sizing](intros/README.md#reduced-motion-sizing-investigation)

The review reran all thirteen failures below, both strategy demo checks for the current and historical stamps, strategy-visual-check, all four self-replay shards, the targeted new entries, design lint, reduced motion, TypeScript and the three-game arcade play check. Other checks below retain the results from the intro pass.

| Review run | Result | Evidence |
|---|---|---|
| `ink-ribbon-timing.ts` | PASS | 87 through the production queue. All 3,261 release schedules and 870 mixed trials scored 200 through unflagged server replay. Sensitivity tests are tabulated separately. |
| `arcade-self-replay-check 40 bubble/lagoon,ink/ribbon` | PASS | Both 40/40, also covered by the full four-shard run. |
| `shots/strategy-intros.ts --frames --coral` | PASS | Both sizes, 120 sampled frames each, plus both stills. Live pointer captures independently check the renderer. |

## Intro verification

[Recordings, playback captures and reduced-motion stills](intros/README.md)

| Check | Result | Evidence |
|---|---|---|
| `strategy-intro-replay-check` | PASS | Both current stamps, all 960 opening states, complete server replay and grading, checkpoints, eligibility and selection. |
| `intro-demo-check` | PASS | All 26 engine games replay without desync. |
| `demo-intro-check bubble inkbridge` | PASS | No layout shift on either game, with or without the demo. |

## Thirteen existing failures

All thirteen failed on their original assertions. No edits or replacements. The old fixture comparisons and source-pattern tests still target historical examples and old eligibility rules. The independent historical proof grades those inputs on their recorded versions.

| Check | Result | Evidence |
|---|---|---|
| `arcade-standard-check` | FAIL | Three failures out of 6,352. Coral Pop roster 13 versus 15. Rainbow Bridge generator and live band 16 versus 18. |
| `bubble-levels-check` | FAIL | Nine revision 13 expectations across three seeds and three difficulty levels. |
| `bubble-rev4-check` | FAIL | One live stamp expectation out of 107. |
| `bubble-standard-check` | FAIL | One revision 13 expectation out of 106. |
| `d6-strategy-levels-check` | FAIL | 16 inkRev 16 generation expectations, four per difficulty, out of 248 checks. |
| `ink-v11-check` | FAIL | One LIVE_BANDS revision 16 expectation out of 270. |
| `ink-v13-check` | FAIL | One LIVE_BANDS revision 16 expectation out of 80. |
| `ink-v14-check` | FAIL | Two revision 16 expectations out of 51 for the unpinned generator and live band. |
| `ink-x200-check` | FAIL | One LIVE_BANDS revision 16 expectation out of 581. |
| `overcharge-o3-check bubble` | FAIL | Eight failures out of 101. Four historical deal comparisons, two live registry checks and two old demo playback requirements. |
| `strategy-demos-check` | FAIL | Seven failures out of 55. Two signatures, the current Rainbow Bridge example and its replay grade and flag, and two live gate predicates. The historical demo check reproduces the original deals. |
| `strategy-overhaul-check` | FAIL | Two failures out of 222 on the latest rerun. Coral Pop room revision 13 and the BANK source expression at line 207. The existing Gemstone spark assertion passes unchanged. |
| `strategy-redesign-check` | FAIL | The 41 base logs and 64 earlier Easy reefs pass. The assertion at line 81 asks the default deal to be 14. It stops there. The independent check verifies both generations. |

## Existing passes

| Check | Result | Evidence |
|---|---|---|
| `arcade-play-check matchup bubble inkbridge` | PASS | All three measured 15-second games passed timing, movement and error checks in Chromium through the untracked /usr/bin/chromium shim. |
| `arcade-self-replay-check` | PASS | 370 entries across four disjoint shards (92, 92, 93, 93). The original cases remain at indices 0–367. Coral Pop 15 and Rainbow Bridge 18 are 368 and 369. |
| `arcade-slice-bubble-beat-check` | PASS |  |
| `design-lint-check` | PASS | Changed-line design checks. |
| `gemstone-levels-check` | PASS |  |
| `gemstone-overcharge-check` | PASS |  |
| `gemstone-rev10-check` | PASS |  |
| `gemstone-rev12-check` | PASS |  |
| `gemstone-standard-check` | PASS |  |
| `ink-birds-check` | PASS |  |
| `ink-levels-check` | PASS |  |
| `ink-line-check` | PASS |  |
| `ink-live-bottom-check` | PASS |  |
| `ink-live-check` | PASS |  |
| `ink-rainbow-check` | PASS |  |
| `ink-rev3-fix-check` | PASS |  |
| `matchup-check` | PASS |  |
| `reduced-motion-end-check` | PASS | End visibility and reduced motion. |
| `strategy-bounds-check` | PASS | 19 raster and rim samples. See the bounds image and measurement notes. |
| `strategy-historical-demos-check` | PASS | Exact original example deals, independent room signatures and server grades of 186 and 193. |
| `strategy-visual-check` | PASS | 49 original scores and state hashes. All 239 previous and 175 current deals reach 200 in unflagged server replays with identical final states. |
| `tsc --noEmit -p tsconfig.json` | PASS | TypeScript project. |


A fresh run of `inkOracleRun` after `prepareSkyOracle(seed, null, 18)` regenerated the exact corrected events on Normal seeds 301794028, 2014399686 and 1787895559. Each reached 200 locally and in unflagged server replay. The unchanged historical oracle checks still run.

The proposed historical pins and live-stamp changes remain documentation only. The playback requirements at `scripts/overcharge-o3-check.ts` lines 303 and 304 still fail. The archive proposal was declined. Current eligibility has not changed.
