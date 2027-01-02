# Local verification

Tests ran in the Linux workspace. Browser checks and stills use headless Chromium. No phone checks or device sign-off. No test assertions, reference images for tests, tolerances or game stamps were edited.

The gallery check reads the active catalogue again and verifies both sets of six images per game. It checks every image dimension and loads all 218 game and viewport combinations over localhost. The first attempt used a file URL, which the managed browser blocks. The final pass used a local HTTP server.

The first `answer-board-size-check` measured 260 room reveals and flagged 11 cases. The follow-up ran `answer-board-size-check codebreaker balance wordsearch flood --report` and passed all 20 cases for those four games. After merging the shared typography update, I reran the full check at 866a3f29c6. All 260 cases across 63 puzzles passed at both widths. The separate reduced-motion fit check passed all 32 samples. The board-size run logged simulation mismatch warnings from the room harness on some empty attempts. The independent arcade replay check passed 841 entries.

The result column is the latest local run of each named check. Earlier failures include development runs before the affected game was corrected. The first arcade FX and Divide runs reached a local shell timeout. Reruns use the same repository checks without that wrapper.

176 passed out of 177 named checks.

| Check | Result | Earlier unsuccessful run |
| --- | --- | --- |
| `answer-board-size-check` | PASS | fail |
| `arcade-batch3-check` | PASS |  |
| `arcade-fx-check` | PASS | timeout |
| `arcade-phone-notes-check` | PASS |  |
| `arcade-play-check` | PASS |  |
| `arcade-self-replay-check` | PASS |  |
| `arcade-tuning-a-check` | PASS |  |
| `arcade-tuning-g2-check` | PASS |  |
| `arcade-tuning-g3-check` | PASS |  |
| `attention-overhaul-check` | PASS |  |
| `attention-pattern-check` | PASS |  |
| `attention-play-check` | PASS |  |
| `balltrack-logic-check` | PASS |  |
| `bastion-overhaul-check` | PASS |  |
| `blowfirst-check` | PASS |  |
| `blowfirst-polish-check` | PASS |  |
| `blueprint-check` | PASS |  |
| `blueprint-checked-check` | PASS |  |
| `blueprint-kept-check` | PASS |  |
| `bomb-v3-check` | PASS |  |
| `breaker16-check` | PASS |  |
| `cards-board-check` | PASS |  |
| `cards-board-overhaul-check` | PASS |  |
| `cards-solitaire-check` | PASS |  |
| `cast-check` | FAIL |  |
| `chain-agreed-check` | PASS |  |
| `chain-cycles-check` | PASS |  |
| `chargebank4-check` | PASS |  |
| `circuit3-check` | PASS |  |
| `clay-check` | PASS |  |
| `clayshoot-agreed-check` | PASS |  |
| `clayshoot-body-check` | PASS |  |
| `codebreaker-agreed-check` | PASS |  |
| `common-ground-check` | PASS |  |
| `cross19-check` | PASS |  |
| `cups-check` | PASS |  |
| `curling-overhaul-check` | PASS |  |
| `design-lint` | PASS |  |
| `design-lint-check` | PASS |  |
| `desktop-buttons-check` | PASS |  |
| `divide3-check` | PASS | timeout |
| `downhill-looks-check` | PASS |  |
| `fivehands-draft-check` | PASS |  |
| `flail-throw-check` | PASS |  |
| `flip-overhaul-check` | PASS | fail |
| `flood-wide-check` | PASS |  |
| `fragile-polish-check` | PASS |  |
| `freecell-costs-check` | PASS |  |
| `gallery` | PASS | fail |
| `gemstone-levels-check` | PASS |  |
| `gemstone-queue-check` | PASS |  |
| `haptics-check` | PASS |  |
| `hitme-check` | PASS |  |
| `hitme-polish-check` | PASS |  |
| `interlock-play-check` | PASS |  |
| `iron-wall-3d-check` | PASS |  |
| `iron-wall-view-check` | PASS |  |
| `killer-sudoku-stage-check` | PASS |  |
| `landing-check` | PASS |  |
| `landscape-check` | PASS |  |
| `laser-check` | PASS |  |
| `logic-art-check` | PASS |  |
| `logic-levels-check` | PASS |  |
| `logic-overhaul-1-check` | PASS |  |
| `logic-overhaul-2-check` | PASS |  |
| `logic-polish-check` | PASS |  |
| `logic-review-fixes-check` | PASS |  |
| `mahjong-bridges-check` | PASS |  |
| `minefield-logic-check` | PASS |  |
| `minigolf-v7-check` | PASS |  |
| `nightshift-heist-check` | PASS |  |
| `nonogram-pair-flood-check` | PASS |  |
| `number-levels-measure-numline-check` | PASS |  |
| `number-overhaul-balance-target-check` | PASS |  |
| `number-overhaul-checkout-kakuro-check` | PASS |  |
| `number-overhaul-equation-pyramid-check` | PASS |  |
| `number-overhaul-measure-numline-check` | PASS |  |
| `number-word-review-fixes-check` | PASS | fail |
| `onebolt-check` | PASS |  |
| `onematch-check` | PASS |  |
| `onematch-polish-check` | PASS |  |
| `orbit-fuel-check` | PASS |  |
| `orbit-overhaul-check` | PASS |  |
| `orbit-rev3-replay-check` | PASS | fail |
| `outpost-crossing-check` | PASS |  |
| `pastlives-check` | PASS |  |
| `pattern-attention-speed-review-fixes-check` | PASS |  |
| `pattern-logic-pictures-check` | PASS |  |
| `pattern-overhaul-blockparty-check` | PASS |  |
| `pattern-overhaul-flow-check` | PASS |  |
| `pattern-overhaul-gravity-check` | PASS |  |
| `pattern-overhaul-gravity-levels-check` | PASS |  |
| `pattern-overhaul-iceslide-check` | PASS | fail |
| `pattern-overhaul-laser-check` | PASS | fail |
| `pattern-overhaul-pipes-check` | PASS |  |
| `pattern-overhaul-push-check` | PASS | fail |
| `pattern-overhaul-push-levels-check` | PASS |  |
| `pattern-overhaul-unblock-check` | PASS |  |
| `pattern-redesign-gravity-check` | PASS |  |
| `pattern-redesign-laser-check` | PASS |  |
| `pattern-redesign-push-check` | PASS |  |
| `pinball13-check` | PASS |  |
| `pipeline-auto-check` | PASS |  |
| `pipeline-valve-check` | PASS |  |
| `play-control-clearance-check` | PASS |  |
| `polish-a-check` | PASS |  |
| `pool-overhaul-check` | PASS |  |
| `puckrush-v3-check` | PASS |  |
| `push-walk-check` | PASS |  |
| `puzzle-finish-check` | PASS |  |
| `queens-check` | PASS |  |
| `racing-looks-check` | PASS |  |
| `reduced-motion-end-check` | PASS |  |
| `retro-summary-check` | PASS | fail |
| `reveal-beat-check` | PASS | fail |
| `reveal-fold-check` | PASS |  |
| `reveal-marker-check` | PASS |  |
| `reveal-reduced-fit-check` | PASS |  |
| `reveal-score-check` | PASS |  |
| `reveal-views-check` | PASS |  |
| `reveal-window-check` | PASS |  |
| `ricochet-overhaul-check` | PASS |  |
| `rings5-check` | PASS |  |
| `roofbound-3d-check` | PASS |  |
| `round-end-check` | PASS |  |
| `roundtrip-agreed-check` | PASS |  |
| `score-bug-check` | PASS |  |
| `scoring-targets-check` | PASS |  |
| `sender-check` | PASS |  |
| `shikaku-lightup-check` | PASS |  |
| `signed-finish-check` | PASS |  |
| `skid-save-check` | PASS |  |
| `skyline-overhaul-check` | PASS |  |
| `slipstream-looks-check` | PASS |  |
| `snap-agreed-check` | PASS |  |
| `snap-check` | PASS |  |
| `sound-review-fixes-check` | PASS | fail |
| `speed-overhaul-check` | PASS | fail |
| `sports-looks-3d-check` | PASS |  |
| `sports-looks-check` | PASS |  |
| `sprint-agreed-check` | PASS |  |
| `sprint-check` | PASS |  |
| `startup-tables-check` | PASS |  |
| `storm-three-check` | PASS |  |
| `strategy-overhaul-check` | PASS | fail |
| `strikeout-levels-check` | PASS |  |
| `strikeout-play-check` | PASS |  |
| `swapword-play-check` | PASS |  |
| `swerve-auto-check` | PASS |  |
| `swing-overhaul-check` | PASS | fail |
| `tendrop-agreed-check` | PASS |  |
| `tendrop-check` | PASS |  |
| `tendrop-depth-check` | PASS |  |
| `tessellate-joins-check` | PASS |  |
| `thief-play-check` | PASS |  |
| `three-downhill-check` | PASS |  |
| `three-orbit-check` | PASS |  |
| `three-slipstream-check` | PASS |  |
| `tightfit-check` | PASS |  |
| `tightfit-polish-check` | PASS |  |
| `tower-agreed-check` | PASS |  |
| `trail-check` | PASS |  |
| `trio-check` | PASS |  |
| `trio-short-check` | PASS |  |
| `truecolours-200-check` | PASS |  |
| `truecolours-agreed-check` | PASS |  |
| `truecolours-check` | PASS |  |
| `tsc` | PASS |  |
| `tubes-agreed-check` | PASS |  |
| `untangle-check` | PASS |  |
| `untangle-legal-check` | PASS |  |
| `vertigo-roll-check` | PASS |  |
| `whack-agreed-check` | PASS |  |
| `whack-check` | PASS |  |
| `word-overhaul-check` | PASS |  |
| `word-polish-check` | PASS |  |
| `wordthief-check` | PASS |  |

## Scope and exceptions

Checks ran throughout the work, with affected checks repeated after fixes. This was not a fresh run of every check at the last merge. Skid's effect checks gave intermittent failures on the portal and exit during development. The unchanged `pattern-overhaul-iceslide-check` passed all 697 assertions on rerun. All 16 sections of `landscape-check` completed, including Orbit, even though the dev server logged a temporary compilation error during a merge.

**FAIL — `cast-check`**. The full run flagged 348 of 15,226 assertions on the captain's outline and brightness. I compared against an archive of the batch base at `9bc2dbba39` in the same environment. Its `--only=sprinter` run failed 288 of 1,072 assertions and its `--only=run flip` run failed 60 of 1,006. These account for the same total. Some pixel counts vary. I used a local Bun preload to point Playwright at the installed `/usr/bin/chromium` because this check hardcodes an unavailable browser location. No assertions changed. The cast and play artwork are outside this pass.

**PASS — live play and finishes.** The arcade play run at `695c533b3c` passed 54 of 54 games for 15 seconds of live play each. The signed finish check played five games at 390 × 844 with wins, losses and reduced-motion wins. These checks sample desktop Chromium. They cannot establish frame rates on a physical device.

**Repository checks outside the table.** `git diff --exit-code origin/claude/batch-dec30 -- bun.lock` passed. `git diff --check` against the batch passed for the game component, puzzle, arcade and gallery directories. The whole-branch check failed on two whitespace-only lines inherited from the shared frame in `src/routes/duel.$code.tsx` at 1796 and 2167. I left that route with its owner.
