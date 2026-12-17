# Next approval batch and verification plan

**Review only.** All four diffs are against the diagnostic implementation. No install, fixture update, new scoring, hardware exemption, timeout change or threshold change is requested beyond the exact helper changes below. Changes were exercised only in disposable copies or probes.

## B1 · replace invalid live navigation for five named retirements

[Exact retired-route diff](retired.diff). Keep all screen positions, widths, theme probes and line checks. For Eagle Eye, Tally, Operator and Brimful preserve the saved-level write and reload. For the Cryptogrid link, stop asking the catalogue to click Hard. Confirm the hydrated Games list, at least one visible game and absence of the retired title as a game page, catalogue tile, personal tile or hero. This intentionally changes which surface is measured for retired links. It leaves the existing stored Word answer and historical evidence in place. It does not test a historical level selector. Do not apply if that selector must be rendered separately before the next run.

The 26 affected theme draws fall in precisely the 24 failed theme partitions. The 32 affected wrapping draws fall in precisely the 28 failed wrapping partitions. No passing partition contains those targeted level interactions. The full before/after draw lists matched in order after normalising just the Cryptogrid label. 3,613 no-wrap draws, 2,890 theme screen draws and the separate intro-colours draw. Probed the helper in Chromium on five types at 375×667, 390×844 and 1366×768. All 15 reached the fallback. First pass stopped on a 30 s Brimful reload timeout after ten successes during concurrent work. The six Brimful/Cryptogrid probes then completed at unchanged deadlines. This is targeted evidence. The 52 failed partitions have not passed as a group.

## B2 · Safe Cracker, separate rendering-policy review

[Exact software-renderer diff](vault.diff). The existing Three.js host deliberately uses 0.7 of the capped pixel ratio on software GL. The original check reproduced 301 vs 430 on the isolated 1440×900 case. The proposed version detects the actual renderer of the Safe Cracker vault independently and requires 301 in this case. It also checks height and retains the two-pixel tolerance. No choice between passing ratios is permitted. Hardware, unidentified renderers, forced full tier and other games keep the original width requirement. Review this separately because it explicitly changes the expected resolution for a software-rendered vault. The proposed check passed the isolated Safe Cracker case. A separate dev full-tier control rendered 430×340 for 430×340 CSS, selected ratio 1 and passed. This is a forced full-tier control on the same host, not a hardware GPU measurement. Rerun desktop-layout @3/3 on approval.

## N1 · Pull! helper pair

[Oracle only](pull.diff) and [skill player](pull-player.diff). Review together. The first extracts only the Pull! hunk set from batch3 players.diff. The second enables a genuine double-barrel reload after both shells have been spent in the independent skill player. No change to the idle or spam players, earlier non-barrel game rules, timing limits, Overcharge assertions or evidence. The live game and scoring remain unchanged. The skill player is shared. Recheck its downstream fairness and distribution reports before accepting any resulting output differences.

| Isolated speed-redesign-check.ts | Result |
|---|---|
| Unmodified | 289/294. No perfect oracle deals across four levels. No doubled units across 12 skill runs. |
| Oracle only | 293/294. Overcharge still absent. |
| Both | 294/294. The same independent replay, grade, component and positive-window checks ran. |

The unmodified number-completion-check.ts passed Easy through Expert in this environment. Retain the earlier Exact observation for seed-specific follow-up. There is no request to install the separate Number player change.

## Keep the remaining items open

* **Live UI.** Resolve visible discrepancies using the [visual review](visual.md). No approval to lower the 16 px baseline, 30-channel seam limit, brightness, centring, sampling, performance or DPR standards is implied. Obtain Joe's explicit product decision about intentional full-height art and safe-area treatment. Keep controls safe even where artwork reaches the edge.
* **Feedback.** Counterweight's current framed path renders neither the legacy pill summary nor its old “Pick a weight first” nudge. The old selector independently timed out. Establish whether the replacement feedback is accessible and sufficient. Number and Word intentionally hide the old goal row, affecting Counterweight, Lookout and Chain. Verify a legible instruction and progress for players before replacing any requirement.
* **Fixtures.** Keep celebrations-off unchanged. Two differences include a Box Six asset URL change, and the other two involve reveal markup and home content. A complete structural comparison is needed before any baseline can be accepted. Keep retired desktop and low-end routes on hold, including the previously withheld routes patch. Do not use a passing substitute game to erase Ball Tracker evidence.
* **Number and standard-live.** The independent unchanged Number check passed all eight recordings in Chromium with zero pending. Exact submitted at 9.5 s vs 11.0 s loop, Integer Pyramid 38.3 vs 39.6, Brimful 32.0 vs 33.4. The laptop logged 20.520 vs 11.015 for Exact and no submit for the other two. Repeat both parts serially before attributing cause. The earlier independent standard-live pass remains supporting evidence only. The laptop’s closed contexts require another complete targeted standard-live run.
* **Independent checks.** The four live ladder failures remain. On the separate 160-seed holdout the original Killer player showed Normal minus Hard 0.32 and Hard minus Expert −4.11 vs 5. The alternative cage-aware player failed every Expert solve. The original Flood gap was 4.76 against 5 with interval 2.67–6.73. The bounded player cleared 105/160 Expert. Preserve every live guard. Obtain representative paired human evidence before balancing if the measuring discrepancy remains. The independent seal result (1/47 failed) and mood result (4/82 failed) are still separate. The shelf renderer filters membership against visible games, so seven retired source references alone do not establish a visible leak. Retain the [earlier non-browser ledger](../batch3/failures.md) for remaining identity, history, demo, sound, Classic and help checks. It is a prior investigation, not a fresh pass or an instruction to install prior patches.

## Minimum rerun sequence

1. Use a stable host, a new network clone on Linux storage, one shard at a time, same quick-depth environment. Verify the fetched commit with git fsck --full, a clean status, and the bank checksum below. If feasible also hash the actual runner slot at startup and after any new syntax error. Preserve host memory and disk diagnostics, browser stderr, guard and kernel logs. Stop on another unexplained source mismatch or fatal signal. Do not repair the original checkout in place.
2. On the diagnostic SHA, run the narrow unchanged infrastructure probes first. These are diagnostic and can be deferred to the repaired candidate to avoid duplicate cost. Use the [existing Ubuntu setup and logging wrapper](../overnight/ubuntu.md). Substitute the reviewed recovery SHA only after approval. The following commands assume the documented clean clone, ROOT, and checkout. No full-suite invocation is included.

```bash
set -euo pipefail
SHA=c6dff0c764afd488b29c560fc6bb427e1d60fe67
test "$(git rev-parse HEAD)" = "$SHA"
test -z "$(git status --porcelain)"
git fsck --full
printf '%s  %s\n' d6c98cfdd5acdee315148da112f4f8383c620eb8411fec78aeb3bd1e8002ee31 src/lib/duel/blockPartyBank.server.ts | sha256sum -c -
bash "$ROOT/run.sh" "$SHA" checks 'number-demos-check.ts@1/2,number-demos-check.ts@2/2,standard-live-check.ts'
```

3. After repairs, repeat all 50 play21 entries including its 29 passes because the shared slot read divergent source. Rerun the 89 remaining non-passes individually by exact suffix from [inventory.tsv](inventory.tsv). That is **139 distinct entries** as a conservative baseline before dependency expansion. Add the recovered bottom-clearance @3/8 and crashed then passed no-wrap @41/96 as reliability controls. Reconcile passing controls with the original evidence. Verify the check names against the repaired plan before generating any selection. No test should be dropped from the permanent suite.
4. If only helper changes land and the draw order stays stable, use failed partitions plus any additional affected draws. A production change to a shared frame, shell, renderer, catalogue or CSS requires the affected passing siblings too. Rerun the whole affected family when reach is uncertain. A change confined to a non-browser measuring player requires its consumers only.
5. A complete second browser run is not needed to diagnose this archive. A composite release result is credible only after input integrity is established, all prior non-passes have valid results, affected passes are repeated and evidence is mapped to a single reviewed implementation. If the first run's corruption cannot be bounded, repeat its remaining four completed no-wrap shards too. If integrity doubts extend across both runs or shared changes affect nearly all screens, recommend a clean full run on a stable machine. Joe and his planning adviser retain that decision.

### Selection validation

The actual TypeScript runner in dry-run mode accepted the diagnostic selection of three, the two reliability controls, the complete 50-entry play21 selection and [the other 89 entries](other-failures.txt). The last file is a comma-separated manifest for the checks option. Individual selections run alone, so batch by affected shard when startup cost or reproduction of cross-check effects matters. These are overlapping selections for planning, not a direction to run all selections sequentially.

### Additional B1 evidence

In an isolated copy with the proposed navigation helpers, the actual no-wrap probe for the former Cryptogrid Hard link at 375×667 passed all 109 measured texts. The actual Tally theme draw at 414×896 passed 25 text contrast measurements at 4.5:1 and controls at 44×44 or larger. These are single draws, not full partition results. Rendered historical games, replays and archives are unaffected by this test-only proposal.
