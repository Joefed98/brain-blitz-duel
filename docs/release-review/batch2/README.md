# Consolidated release · second approval batch

**Hold the laptop run.** The eight authorised diffs are installed. Two live Classic goals disagree with grading, four current difficulty guards remain red and the installed Action check lacks browser support for two renderers. No release freeze or authorisation to publish recordings.

[Pending decisions and exact patches](register.md) · [Live and historical difficulty](measurement.md) · [15 supplementary diagnostics](scripts.md) · [First batch and source patches](../checkpoint.md) · [Earlier failure evidence](../../consolidated-investigations.md)

## What landed

Base `54dc0b6db9752487be5c90da8451173de5c1c3f8`. Applied in order from docs/release-review, with a second index reconstruction to check the resulting scripts. Twenty paths under scripts, including two byte-identical pre-consolidation archives. No source, asset, dependency, lockfile, bank or database migration changes. No previously proposed alternative scoring or recording patch added.

| Installed files | Integration branch verification |
|---|---|
| retro-prerequisites.diff | Both writers reproduced their respective dedicated TypeScript banks byte for byte in disposable storage. All 734 Retro Three rows also matched decoded replays. No shared dispatcher write. |
| scoring-coordinated.diff | arcade-standard-check passed 7,221 across 40 games. All 97 previous discrepancies cleared. [Per-game evidence](../scoring.md) includes the historical adapters. Current proof runs, component maxima, idle, intermediate, incorrect claim and replay checks remain. |
| populations.diff | puzzle-finish passed 46 games and 783 answers. puzzle-surface passed 42 games, 84 size audits and 336 phase checks. The latter excludes four arcadeRun games. Markup cannot prove no scrolling. |
| ballpark-combined.diff | number-levels-ladder-check numline passed 12/12. Elite full scores on seeds 0–95 remained 87/88/86/79. Combined 1,056 per level, including those same seeds, yielded 92/91/90/88%. Average scores 169.7/113.0/75.2/56.4. All thresholds unchanged. |
| number.diff and number-check.diff | Eight Chromium demos passed at 390×844 with zero pending. Historical fixtures preserved. Additional smaller viewport results below. |
| action.diff and action-check.diff | 150 passed, four draw failures at sampled ticks from unavailable document in Swing and Skyline. [A](harness.diff) extends the existing temporary Flip shim only during these draws. Isolated rerun 154/154 including archive, invalid stamps, stop rules and local saves. |
| Application | Project TypeScript and production build passed. Build warnings include deprecated inputValidator and inlineDynamicImports. Expanded script typing is a separate concern. |

Retro Five passed 495 current proofs and 58 historical comparisons. Retro Three checked 200 Cross 16, 176 Wavefront 18 and 358 Burst 16, plus deliberately late grades 197/197/196/196. Current Cross 17 and Burst 17 passed 200 and 358 respectively. Legacy probes passed 36 and 20. The first batch remains installed, including 2.74 and 2.77. The earlier bank reproduction blocker is closed.

The revised packet replaces the earlier 1.01–1.05 and 4.01 scoring proposals, 2.02/03/05/73, 3.12/14 and 4.03. Prior 1.15/19/20, 3.26/27, 4.04, 4.08–16 and 4.18 stay closed. Retire historical-only 4.17. Do not apply superseded files from earlier reviews.

## Demonstration evidence

All ten replacements matched generated examples and scored 200 through practiceGradeFn. Each was saved through its server function to a temporary loopback PostgreSQL database. getIntroDemoFn and pickIntroDemo recovered the exact puzzle and run or input log. Ten rows, no live calls or publishing. The original Action and Number JSON files remain byte-for-byte in scripts/fixtures/archive/pre-consolidation.

* Real Chromium Action intro playback showed five distinct nonempty frames for each of four games on both 390×844 and 375×667. These are windowed replays. Full run submission was checked separately through the server grader.
* At 375×667 the Number player submitted the matching answer at 200 for Balance, Checkout, Exact and Ballpark. Kakuro and Integer Pyramid initially missed submission under load. Kakuro subsequently submitted at 21.7 s within 22.9 s. Integer Pyramid missed again in serial multi-demo probes, then passed alone at 38.1 s within 39.6 s. These use a 360×340 intro box. Recheck timing on the laptop before relying on repeatability. Do not increase the deadline or replace the recordings on this evidence.

## Joe’s next decisions

1. **Mechanical shortlist** — review 1.06–1.09, 1.16 and 1.17 together by file in [mechanical](mechanical.diff). Their isolated commands passed, including 74 active and 30 retired. Review 1.12 separately because the revised Hover proposal also exercises the preceding era. Approve [A](harness.diff) separately to unblock Action. No blanket request for all files in a group.
2. **Historical compatibility** — prioritise 2.18–20 Cards and 2.75/79 Retro and Ricochet. Keep current room, demo, offline and bank proofs in addition to pins. Historical Pattern demos passed 243 and 433 assertions, Logic demos 112, Logic 2 demos 30, Flood wide passed and Pull! passed 294/294 with companion changes. Word demos passed 264. Keep 2.32–34, 2.111, 3.31 and 4.02 on hold until previous room, recording and visual captures are archived and independently replayable. A digest update alone proves no compatibility.
3. **Presentation** — 3.01, 3.04–08 and 3.11 passed isolated. Revised 3.08 checks the timing stamp independently of JSON order and compares the underlying board. Review 2.38/84/93/98 and 2.104 separately in [help and style](help-and-style.diff). Live help now describes the current Flip rules, level-specific Skyline thresholds and visible Swing platforms. Preserve older gameplay proofs. Word explicitly checks both Forage counters and allows only two exact Slider lock shadows. This last exception narrows the previous styling ban and needs visual-policy approval. Geometry rehearsal regenerated a local arena report which was restored and excluded.
4. **Behaviour and coverage** — 4.05 changes example selection expectations. 4.06 checks both active-slot paths and passed 26,384 on-time and 8,366 stored comparisons. 4.07 increases a Gravity browser time budget to 900 s. Hold pending measured need. Reject 3.13 as presently drafted if synthetic opacity and offset would replace real finish measurements. Require measured bounds on custom finishes. Hold 2.09 until the retired Attention examples are separately guarded on historical stamps. Hold 1.11 since its stamp change alone leaves old Flip vocabulary. Never approve changes that only hide a failing live proof.
5. **Classic progression** — choose whether the advertised clocks or today’s speed scoring should govern each challenge. Recommend preserving the named times and checking elapsed play for current stamps while honouring previous awards, old grades and saved completions. Require explicit boundary and old-stamp tests before any product edit.

## Confirmed defects and held investigations

Production Normal deals at seeds 6100, 6107, 6114 and 6121 reproduced both issues through gradeAnswer and challenge evaluation on correct solutions.

| Challenge | Evidence | Required decision |
|---|---|---|
| Exact · target.countdown | Needs 35 speed points in 30 s. Current maximum is 30 even at 1 s. At 31 s it gives 29. Unattainable on these stamps. | Keep 30 s, use the correct stamp-specific maximum with the elapsed cutoff. Preserve the prior 35-point rule for prior stamps. |
| Killer Sudoku · sudoku.speed | Promises 45 s. Full 40 points still awarded after 47 and 70 s, falling to 38 by 72 s. Late solves qualify. | Enforce the advertised limit prospectively or explicitly change the promise. Preserve existing achievements. |

[Practice proposals](practice.diff) are diagnostic only. Revised 2.65 and 2.67 passed 6,354 assertions with corrected Skyline gold constant, Spacewalk fast/streak thresholds and catalogue. Preserve old close-call evidence separately before replacing stale goal mappings. The 2.66 diagnostic reached 2,023 passes and two genuine failures. It uses current Spacewalk fast-dock proof and Matchmaker preview timing. Flow’s known solution yields 40 at 30 s and 39 at 31 s, isolating a player problem. The initial rehearsal also failed on Spacewalk’s missing fast field and two Flow kit assertions. The direct solution bypasses the kit, so retain an independent kit check before adoption. No production remedy installed.

## Remaining suite risks

These are the known red families and incomplete investigations. An isolated success leaves the installed check outstanding until separately approved and rerun. Untested queue entries are not counted as reproduced failures.

* **Current branch reruns** — four Action draw failures, three Killer Sudoku difficulty guards and one Flood guard. The proposed additive historical test reached 68 passes and the same four failures, including 16 additional passes. Keep live skill thresholds. See [measurement](measurement.md).
* **Earlier Action failures** — Flip rev11 4/728 and x200 10/677, Ricochet overhaul 5, Skyline rev12 9, Swing dark and slide three apiece. Original isolated revisions still failed help in several cases. Revised Flip rev11 728 including 56 legacy runs, Skyline 48, Swing 16,579 and 997, Ricochet 148 and Word overhaul 682 passed. Keep Action layout and performance checks open.
* **Players and historical proofs** — Pull! five oracle failures, Exact Hard seed 41 multi-target completion, Labyrinth gate timestamps, prior Strategy and Retro era assumptions, self-replay, room settings and offline stamp mismatches. Current Spacewalk proof is now green. Earlier deal-identity run was interrupted after 72 live and 24 cardsPreShare differences. Applying the prior 29 pins in a separate probe recovered all 1,248 live-variant fixture digests. Reconcile era selection and prove each room digest before replacement.
* **Catalogue, goals and demonstrations** — old category and retirement counts, practice goals and challenge helpers, Cards stamp/offline/demo checks, room source check, Attention and Word fixtures, Pattern demos 34+2, Logic demos 23+1 and Flood wide 16. Pattern had 31 timing, wording and geometry failures across six checks. Gridlock 3.09 and frame 3.13 reached the 240 s rehearsal cap, which is inconclusive. Recheck serially. No timeout waiver.
* **Additional risks** — intermittent Number playback and [supplementary script diagnostics](scripts.md). No confirmed loss of historical scoring or stored data. Keep the full suite on hold until the remaining changes are approved and individually rerun. Continue using one shard at a time on 8 GB WSL when the planning adviser authorises the run.
