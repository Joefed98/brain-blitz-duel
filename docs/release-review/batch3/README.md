# Overnight readiness and third approval batch

**Hold the release run at e4781e703429a16ddcc1879c77dbf4266a92e275.** This is an integration checkpoint. An overnight diagnostic on it would predictably be red. Reserve the 14-hour window for the first SHA through the browser gates below. Independent difficulty measurements can continue in parallel.

* [Exact browser and separate failure register](failures.md)
* [Every outstanding approval, risk class and affected shards](register.md)
* [All 304 scheduled browser entries and limits](matrix.md)
* [Ubuntu commands and archiving](ubuntu.md)

## Installed and verified

From f9b984bbe296142a807020c95f2e9d6522d4025a, dba2bb68a installed the 18 authorised batch2 entries only. All 18 returned zero on the integration checkout. These runs were targeted, not complete shards.

* 1.06 · `scripts/breaker-standard-check.ts`

* 1.07 · `scripts/bubble-standard-check.ts`

* 1.09 · `scripts/category-pool-check.ts`

* 1.17 · `scripts/skyline-standard-check.ts`

* 2.18 · `scripts/cards-board-stamps-check.ts`

* 2.20 · `scripts/cards-offline-stamps-check.ts`

* 1.08 · `scripts/burst-standard-check.ts`

* 1.16 · `scripts/retirement-check.ts`

* A · `scripts/action-demos-check.ts`

* 2.19 · `scripts/cards-demos-check.ts`

* 2.75 · `scripts/retro-b-input-audit.ts`

* 3.01 · `scripts/arcade-help-bands-check.ts`

* 3.05 · `scripts/pattern-redesign-gravity-check.ts`

* 3.07 · `scripts/pattern-redesign-laser-check.ts`

* 2.79 · `scripts/ricochet-overhaul-check.ts`

* 3.04 · `scripts/pattern-redesign-blockparty-check.tsx`

* 3.06 · `scripts/pattern-redesign-iceslide-check.ts`

* 3.08 · `scripts/pattern-redesign-push-check.ts`

* summit · `scripts/summit-stock-check.ts`

* cards · `scripts/card-challenge-compatibility.ts`

* burst · `scripts/burst17-proofs.ts`

* score · `scripts/arcade-standard-check.ts`

* offline · `scripts/offline-delta-check.ts`

Action now covers Swing and Skyline, replay, draw and local save. Summit, Free Cell, Fission and shared scoring passed independently (7,221 scoring checks). Current Coral Pop bank evidence comes from the isolated Strategy run. Catalogue checks confirm 74 active and 30 retired. Project TypeScript and the production Cloudflare build returned zero. Separate script diagnostics remain open. No live database changes, full run, freeze, merge or deployment.

### Classic production changes at e4781e703

Before edits, seeds 6100, 6107, 6114 and 6121 showed correct Exact par solutions worth 30 speed points rejected at 29,999 and 30,000 ms. Killer Sudoku earned 40 even at 45,001 and 70,000 ms and incorrectly qualified. The new authenticated private __classicClockRev=1 applies only to newly sealed target and sudoku deals including packs. The server derives elapsed time from the puzzle limit and the smaller of trusted remaining time and graded stored time. Correctness, level and elapsed time must all qualify. The device and queue use the same decision.

Countdown uses 30 speed points for par deals and 35 before par, within 30,000 ms inclusive. The completion scale stays 35 so existing bests do not silently become completions. Sudoku needs 40 within 45,000 ms inclusive. Existing unmarked seals retain the prior point-only rules. No public gameplay stamp, scoring, difficulty, schema, achievement ID or existing row changed.

New g classic-clock-check.ts passed 144 live and queued cases including ±1 ms, exact boundaries, invalid, incomplete and incorrect answers, with 12 older tokens. Isolated PostgreSQL confirmed repeat submissions preserved completion timestamps and neither zero-coin goal issued coins. This verifies the exercised cases only. Keep the browser offline path in the gate.

## Scope and real pre-flight

Reviewed scripts/full-suite-local.sh, scripts/full-suite-local.ts, scripts/run-checks.ts, .github/ci/shards.ts, .github/workflows/full-suite.yml and docs/ci/full-suite-local.md against the actual planner and browser import classification. ci-shards-check passed 3,181 checks. Of 768 routine files, 85 run in 41 browser shards at quick depth. The other 683 belong to a–g. Type checking and standalone production build are separate, though individual browser tests build their own app. A check's name does not classify it. Action demos run in e, Cards offline in play21.

The numbered shards are play1–15 and play17–25. Eight theme shards split 2,890 draws into 80 parts, nine no-wrap shards split 3,613 into 96. play21 includes the catch-all and starts first in the one-job plan with 50 entries. The wrapper prepares detached slots with the CI arcade baseline. On 8 GB leave the server guard and default 2× timeout scale enabled. Explicit overrides remain fixed. The runner evaluates process status and failure output. It can retry a timeout before assertions once and retry non-passes after a logged server restart. Ordinary failing assertions stand.

Two named-check lists used separate detached slots, Bun 1.4.2, system Chromium, one job each, guard on, timeout scale 2, network namespaces off. They overlapped other work on a 16 GB container. Direct probes supplement these lists. Timing and performance need serial confirmation. Neither list passed.

* play21 installed passes in the named runs included number-input, practice-challenge-fit and pattern-redesign-gravity-browser (548 s, inside 600 s). Keep 4.07 uninstalled. Gridlock 3.09 also completed in isolation. No need to raise a limit on that evidence.
* play17 number-demos-check.ts@1/2 passed. play20 @2/2 failed for two games, then passed a separate named rerun in 102.8 s. This is intermittent. See failures for play20, play21 and the arcade probes. The earlier frame timeout resolved into actual assertions. Browser evidence here does not extend to the whole theme, no-wrap, shot or device matrices.

## Review sequence

145 open items after removing 18 of 158 and adding S, K, M, R and W. 15 A only, 8 AB, 1 ABC, 113 B only, 8 D only. Thus 24 potentially touch the overnight suite. This is conservative import reach, not 24 failures. The 46 IDs below have coordinated review diffs. Other open items retain prior evidence. Ignore past approval language in archived patch context. Each proposed change still needs explicit permission. None is installed.

1. Lower risk grouped review — [standards](standards.diff) (12), [players](players.diff) (2). Historical pins need matching current proofs. The players improve multi-target Exact and Pull! reload measurement. These files are disjoint. Run their consumers including shared helpers after installation.
2. Review by era — [release history](release-history.diff) (9), [demo eras](demo-era.diff) (6), [Speed pair](speed-pair.diff) (2). Keep live help, replay and selection separate from archive checks. Burst 2.17 supersedes the earlier failed trial. Speed 2.85 fails without 2.68. Do not install either alone. Assess any narrowing of accepted evidence against independent current checks.
3. Browser priority — [Phone](phone.diff) (1) is held after four Forage geometry failures. [Word](word.diff) (4) is one unit. W requires the old archive, current recordings, demo helper and Wordsmith kit. Without 2.72 fresh reproduction failed. [Retro](retro.diff) (1) is diagnostic only pending policy review. Do not lock in questionable eligibility simply because this rehearsal passed.
4. Scrutiny — [seal](seal.diff) (1) changes a blanket prohibition into one exact claim-hash exception. [Classic](classic.diff) (4) includes a catalogue regeneration and removal of obsolete cross.near-miss from live checks. Hold until the former goal is independently preserved. Flow now measures both bridge lanes, using 11, 11, 11 and 13 steps. [Geometry](geometry.diff) (2) keeps 3.11 held. K verifies eight current boards at two sizes through markup, including cell order, box lines, cages and labels. It does not prove pixel fit. [Moods](moods.diff) (2) includes runtime shelf configuration. Obtain product approval first.

The combined diffs were checked for patch applicability. Results in the register refer to individual or companion rehearsals, never a green combined run. A full instalment of these proposals is not recommended.

## Earliest useful start and reruns

First resolve active-route fixtures, Word and Retro selection, Number playback, answer and finish geometry, full-bleed arcade coverage and the offline path. Rehearse amended tests in isolation and obtain exact approvals. Confirm the implicated entries on an unchanged branch serially, then the relevant shared shards. Budget at least one further approval and repair cycle and several hours of targeted browser time. The wider render matrix remains unmeasured. No reliable freeze date yet.

A browser SHA can be fixed independently once those gates are met and no intended runtime or shared harness changes remain. B-only measurements and D reports can continue. Passing the browser suite alone cannot establish deployability.

* Same SHA, one transient environment failure — retain both outcomes and rerun the named entry alone. A missing or aborted shard needs a shard rerun. Never combine partial reports into a full pass.
* Localised check or fixture change — rerun that check and all consumers. For shared helpers, part splits, route lists, baselines or shard setup rerun affected shards. Use the new SHA and compare plans. A subset does not certify a new SHA.
* Global CSS, frame, input timing, dependency locks, shared generation, grade, seals, offline lifecycle, runner or broad shard changes — repeat the entire browser matrix after targeted checks. If a later commit changes only independent measurements or docs, verify the diff, browser import closure, generated assets and plan equivalence and have the adviser record any reliance on the earlier SHA.

## Difficulty gate outside the laptop

Keep the original live guards and [independent holdout](../batch2/measurement.md). Killer's original Hard minus Expert is −4.78 on the 60-board holdout, with interval −8.28 to −1.35. Cage-aware completion depends strongly on assumed deduction time. Flood's 5.65 difference has interval 2.27 to 9.17 and the independent Near player finishes only 36/60 Expert, below 75%. Neither changing players nor enlarging the sample alone establishes all four guards.

Human tests are unnecessary to start browser verification. If an independently reproduced measuring error explains the failures and unchanged guards pass, they need not block deployment. Otherwise require representative telemetry or a player study before accepting disputed progression or changing the model. Start with at least 12 players of varied experience, two unseen boards per level per game per player, counterbalanced order, recorded input times, scores, correctness, failures and timeouts. Compare within-player results with player-level uncertainty. This is a screening floor. Expand if adjacent levels remain indistinguishable. No threshold or gameplay change is proposed.
