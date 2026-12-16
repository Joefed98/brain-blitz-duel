> Archived first-batch snapshot. See the [second approval batch](batch2/README.md) for the current status and pending decisions.

# Joulz approval checkpoint

**Hold the laptop run.** This review follows `87ac571ebd9f0746e1e5db824c99a21452195c51`. Only the eight approved script files changed. No production code, fixture, lockfile, historical record, scoring rule, generation rule or threshold changed.

[All 188 original decisions by status](status.md) · [Original exact proposals](../consolidated-approval-register.md) · [Prior release manifest](../consolidated-release-manifest.md)

## Approved changes on the branch

The reverse patch check matched all eight reviewed changes. Each row used Bun on the named script. The generator wrote only into disposable storage.

| Decision | File | Installed outcome |
|---|---|---|
| 1.15 | practice-progress-check.ts | 152 passed, including 222 stars |
| 1.19 | tournaments-check.ts | 194 passed, including four distinct rounds and 800 in Attention, Cards & Board and Strategy, five and 1,000 elsewhere |
| 1.20 | logic-polish-check.tsx | Passed. Exact 66-cue set including the documented Bomb Defusal blast |
| 2.74 | retro-b-deals.ts | Destination applied. Rebuild stopped before writing at Fission Normal with zero winning routes. See the isolated result below |
| 2.77 | retro-redesign-proof.ts | Dedicated file equality passed. 83 Hover, 400 Breaker and 12 Blockzone wins, plus 58 unchanged historical results |
| 3.26 | three-tilt-check.ts | 15 pass lines. Four ordered registrations and unchanged default engine selection |
| 3.27 | tournaments-screens-check.tsx | 22 passed |
| 4.04 | number-overhaul-measure-numline-check.ts | 871 passed with a 4% miss. Separate unchanged number-redesign-check.ts passed 297, including 3% full and 3.1% partial |

The extra live Normal Ballpark reveal probe on seed 11 found that every marker on line two at exactly 0.03 was close. One line-one marker was actually 0.030033333333 away because the share is fractional and its display position is rounded. This is why adding 300 to rounded positions is an unreliable general boundary oracle. Easy retains its separately stamped wider band.

## Held changes rehearsed in isolation

**1. Retro prerequisites.** [Exact 2.02, 2.03, 2.05 and 2.73](retro-prerequisites.diff). Review each separately. The three player files match #743. The current helpers use the old Fission dimensions, Spacewalk navigation and Wavefront behaviour. The installed generator found only ten Easy Fission routes and no Normal ones. Its Wavefront bank also diverged. Do not write those results to the release branch.

With those helpers and the approved destination, the isolated generator reproduced the dedicated bank byte for byte. All 734 records matched by game and level in order after JSON decoding, including the raw replay strings. Serialised object key order can differ. The committed fixture was untouched. The existing retro-b-check.ts mixes historical logs with today's deals and fails at line 32. The isolated 2.73 check passed all 200 Spacewalk 16, 176 Wavefront 18 and 358 Fission 16 replays and the four delayed finishes (197, 197, 196, 196). Keep current checks alongside it. All 358 Fission 17 proofs passed on the branch. The installed cross17-check.ts failed on Easy seed 301794028 at 190. With the proposed player that same seed scored 200 at tick 876 under its 1,020-tick par. The isolated cross17-check.ts passed all 200 proof rows.

**2. Shared scoring.** [Coordinated scoring diff](scoring-coordinated.diff) · [15-game breakdown and original 97 failures](scoring.md). Review this diff as the replacement for the separate roster and card patches and 1.01–1.05 and 4.01. It requires the Spacewalk player in 2.03. Do not install a roster change alone.

**Isolated outcome** — `bun scripts/arcade-standard-check.ts` passed 7,221 checks across all 40 rostered games, including the historical cases and the additional current Ink Bridge proofs. The four proposed non-fixture diffs reproduced all 14 rehearsed files byte for byte in a separate index. The installed scoring check still has the prior 97 failures until approval and a branch rerun. No scoring implementation change is requested.

The packet keeps the old adapters and runs them separately where the current game changed. Live room, band, spec identity and help checks run against the current entry. Historical runs keep their own score splits, core lines, extra tests, played and idle cases. Archived Spacewalk close calls belong to revision 15. Today's help must describe Fast docks. Wavefront keeps its former 150-point core in the historical adapter and checks the current 130-point core. Mahjong retains 40 original layout oracles and adds 40 Turtle oracles. The new Ink Bridge evidence includes current bank witnesses, live oracle indices 0, 7 and 19, built-state and unreleased-stroke checks alongside the original D6 cases. All 261 Roofbound historical wins remain.

Each affected game checks a real current server replay, an idle log, a false zero claim recomputed and flagged, and an independently fixed intermediate score with the matching input and checkpoint prefix. The intermediate pins are regression observations from this integration, not independent product specifications. The full-score checks also require the ordered component maxima. Original input repair and malformed-input checks remain in force. The proposal additionally compares all 32 Action grades and 49 Strategy archive grades and state hashes using their existing comparison rules.

| Game | Original failures | Live revision | Prefix tick | Points |
|---|---:|---:|---:|---:|
| Summit | 40 | 7 | 345 | 73 |
| Free Cell | 25 | 7 | 230 | 42 |
| Spacewalk | 5 | 17 | 520 | 82 |
| Mahjong | 4 | 5 | 36 | 85 |
| Blockzone | 3 | 5 | 2700 | 185 |
| Moon Climb | 3 | 8 | 1800 | 174 |
| Wavefront | 3 | 18 | 2280 | 112 |
| Breaker | 2 | 15 | 1662 | 8 |
| Fission | 2 | 17 | 2272 | 113 |
| Roofbound | 2 | 15 | 1800 | 145 |
| Hover | 2 | 14 | 1729 | 117 |
| Ink Bridge | 2 | 18 | 833 | 76 |
| Grappler | 2 | 20 | 2348 | 125 |
| High Rise | 1 | 14 | 720 | 144 |
| Bubble | 1 | 15 | 780 | 131 |

**3. Catalogue corrections.** [Exact replacement for 3.12 and 3.14](populations.diff). Both original proposals deducted only Operator and Brimful. The complete exclusions also include Eagle Eye, Tally and Cryptogrid. The other four retirements were outside both populations. The integrated filters gave the following results.

| Check | Population | Isolated result |
|---|---|---|
| 3.12 | Active catalogue excluding the arcade category, 51 − 5 = 46 | 46 games, 783 answers, zero failures |
| 3.14 | Non-retired registry entries outside arcade without arcadeRun, 47 − 5 = 42 | 84 size-labelled audits and 336 phase cases passed |

The difference consists of minesweeper, whack, tendrop and clayshoot. Each remains active. The surface check verifies markup across two sizes and four phases. It cannot establish rendered fit.

**4. Ballpark.** [Final combined sampling diff](ballpark-combined.diff). This replaces the earlier sampling-only diff. It keeps the exact original salts, seeds 0–95 and all thresholds, adds seeds 96–1055 only for Ballpark and reports the first 96 separately. The isolated ladder passed 12 of 12. The original subset remains visible and could regress without failing the expanded aggregate.

| Sample | Easy | Normal | Hard | Expert |
|---|---:|---:|---:|---:|
| Original elite wins of 96 | 87 | 88 | 86 | 79 |
| Expanded elite wins of 1,056 | 975 | 964 | 947 | 933 |
| Original average | 169.19 | 111.05 | 75.63 | 56.98 |
| Expanded average | 169.73 | 113.01 | 75.18 | 56.36 |

**5. Fixtures.** Still held for final authorisation. [Number recordings and archive](number.diff) · [Number history checks](number-check.diff) · [Action recordings and archive](action.diff) · [Action history checks](action-check.diff). The four diffs remain unchanged. The original fixtures are still installed. The earlier [ten-recording evidence](README.md) was gathered in isolation. Recheck playback, eligibility, submission, save and retrieval once authorised.

## Independent difficulty work

[Measuring players](players.ts) · [Every original and independent mean and finish count](player-results.txt) · [Earlier diagnostic evidence](difficulty.md)

Run `bun docs/release-review/players.ts` for the paired comparison or append `--sensitivity` for a smaller cage deduction time cost. The original 20 seeds and the next 120 are separate. The repeat of the main comparison matched exactly. Both models use the original skill settings, seeded randomness, 400 ms minimum input spacing, timeouts, phone answer conversion and server timeline grading. No live check uses these exploratory players.

| Great mean on additional 120 boards | Easy | Normal | Hard | Expert |
|---|---:|---:|---:|---:|
| Killer Sudoku original | 182.29 | 178.36 | 178.93 | 181.85 |
| Cage-aware, 9 seconds per advanced step or trial | 185.43 | 176.88 | 115.11 | 90.22 |
| Cage-aware, 4 seconds per advanced step and 8 per trial | 185.43 | 177.72 | 154.53 | 122.88 |
| Colour Flood original | 198.75 | 196.93 | 190.08 | 187.12 |
| Colour Flood two-move search | 197.92 | 190.29 | 165.42 | 91.72 |

**Killer Sudoku.** The player solves from givens and cages before using the stored solution solely for validation. All 560 grids matched. It uses the established placement and correction model, with the uncaged timing surcharge cancelled. The cage solver estimates cognitive effort but the model still places cells in the kit’s shuffled order. On 120 additional Expert deals Great finished 0 under the first timing assumption and 26 under the second. The original near-perfect Easy/Normal reversal drops from 1.05 on 20 deals to 0.36 on 120. The independent results show sensitivity to timing, especially around timeout. Compare with human solve times before proposing any replacement player or timing revision.

**Colour Flood.** The player sees no stored solution. At each input it maximises reachable region size over two moves, breaking ties by immediate growth and colour index. It replans after mistakes and respects both clock and move cap. Great finishes fell from 115 Hard to 63 Expert on 120 boards, compared with 120 and 119 using the original stored-route player. The two strategies give very different results. Preserve both measurements. The live Great score guard misses the required five-point drop under the original strategy. There is no evidence here to tighten the cap.

## Release disposition

- **Applied** — seven direct passes. The eighth destination edit is correct but a standalone rebuild remains blocked. Project TypeScript passed. No application or asset changes required a new production build in this checkpoint.
- **Verified only in isolation** — Spacewalk 17 passed 200 current proofs with the proposed player. Historical Retro and the regenerated bank matched. The current Strategy visual check also passed against both current banks and its 49 archived cases on the installed branch. The isolated changes do not clear the installed branch’s failures.
- **Script typing** — a supplementary strict TypeScript run extending the project settings to the proposed scoring scripts and their dependencies reported 15 errors on existing lines. The project config excludes scripts. These include duplicate puzzleLevel imports in arcade-skill-bands/games.ts, indexed access in the demo helper, Cross player and card specs, optional properties in games and entry, a swingRework cast and three fairness-kit errors. No diagnostic named the new scoring helper. Leave those unrelated changes outside this approval. The standard project type check is green.
- **Runtime defects** — no new live scoring, grading or data-loss defect was reproduced. The confirmed generator and old replay failures are in development tools. The production risk would be publishing a changed or incomplete bank. Never regenerate into the shared dispatcher.
- **Open investigations** — all five live difficulty comparisons remain unresolved on the installed branch. Neither alternative player is calibrated for adoption. Keep evaluating the separate Pattern timing, help and geometry, Flood identity, Word and Attention recordings, practice goals, room, historical revision, Action layout and performance and Summit challenge cases in the [earlier investigation record](../consolidated-investigations.md). Deferred balancing cannot turn a red check into a pass.
- **Next review** — consider the four Retro prerequisites first, then the coordinated scoring packet, the corrected counts and Ballpark sampling separately. Fixture approval is independent. Do not apply the historical-only 4.17 change. Keep all remaining decisions pending. No release freeze, full laptop run, merge or deployment.
