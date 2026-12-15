# Verification for the third pass

Run scripts with `bun scripts/<name>.ts` followed by any indicated arguments. Self-replay ran with `--part=1/4` through `--part=4/4`. TypeScript used the local binary. The existing checks and recorded demos are unchanged since the first draft. [Review the exact proposals](check-proposals.md) separately.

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
| `strategy-demos-check` | FAIL | Seven failures out of 55. Two signatures, the current Rainbow Bridge example and its replay grade and flag, and two live gate predicates. The historical check above reproduces the original deals. |
| `strategy-overhaul-check` | FAIL | One failure out of 222. Coral Pop room revision 13. The existing Gemstone spark assertion passes unchanged. |
| `strategy-redesign-check` | FAIL | The 41 base logs and 64 earlier Easy reefs pass. The assertion at line 81 asks the default deal to be 14. It stops there. The independent check verifies both generations. |
| `arcade-play-check matchup bubble inkbridge` | PASS | Three games, 15 seconds each in Chromium through the untracked /usr/bin/chromium shim. |
| `arcade-self-replay-check` | PASS | All 368 existing entries across four disjoint shards. The last two entries still cover revisions 14 and 17. Adding entries for 15 and 18 requires approval. |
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


In the previous pass, a separate direct run of the original `inkOracleRun` after `prepareSkyOracle(seed, null, 18)` completed all ten levels on Normal bank indices 0, 7 and 19. Each returned 200 locally and 200 in replay. Seeds were 301794028, 2014399686 and 1787895559. This is additional evidence for the proposal to extend oracle coverage. The existing historical oracle was left in place.

The proposed historical pins, live-stamp updates and additional self-replay entries are documentation only. The old playback requirements at `scripts/overcharge-o3-check.ts` lines 303 and 304 have no replacement proposed. The [version-aware playback proposal](investigations.md#demo-playback-proposal-awaiting-review) explains the distinction between historical support and current selection. Neither the proposal nor a check edit is applied.

The actual self-replay command passed all four groups. The previous pass’s separate in-memory Bun.Transpiler syntax probe of the proposal also reported nine duplicate import declarations in the unchanged self-replay source at lines 148–151, including WAV_REV_BAND. The unmodified source gives the same diagnostics under that probe. All 46 source line references were compared with the checkout and the TypeScript parser accepted all 15 proposed files. The proposals were not applied or run as checks.
