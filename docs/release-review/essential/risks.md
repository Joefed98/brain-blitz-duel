# Outstanding failures and deployment boundary

Joe accepted the four difficulty comparisons for this release subject to gameplay correctness. These are **failed and accepted**, never recorded as passes. Keep the live checks, sample populations, scoring and thresholds. See the [original measurements](../difficulty.md) and [holdout evidence](../recovery/decisions.md).

| Live guard | Original result | Required |
|---|---|---|
| Killer Sudoku Great, Normal to Hard | 177.6 → 180.5 | Drop at least 5 |
| Killer Sudoku Great, Hard to Expert | 180.5 → 182.7 | Drop at least 5 |
| Killer Sudoku near-perfect, Easy to Normal | 197.6 → 198.7 | Rise no more than 0.5 |
| Colour Flood Great, Hard to Expert | 190.6 → 189.6 | Drop at least 5 |

The live Logic check solved and graded both games at 200 at all four levels. Killer Sudoku's independent check passed. Colour Flood's wide check logged 64 historical reproductions and 5,856 regrades before its timeout. All 16 Easy deal differences were independently narrowed to floodDeadlineRev=1. Every other field was identical. The historical equality check still fails. The exhaustive remainder is incomplete. No adjustment was applied.

## After release

* Carry benchmark investigation and balancing separately. Carry minor cosmetic differences, brightness, seams, title and instruction placement and any harmless opening motion. Monitor old devices for input loss during resize and the previously load-sensitive Number introductions. Reopen immediately for incorrect answers, scoring, dropped input, unreadable outcomes or unusable controls.
* Keep [Meteor findings](../same-day/meteor.md) and legacy rendering checks. No artwork or assertion change. The separate current-renderer proposal is deferred under the narrower cosmetic scope. Old aspect and fixed-gap comparisons also remain red. Keep finish contrast, performance and retired-route tests intact.
* Continue residual theme, wrapping, browser and historical checks as separate evidence. These findings are not broadly waived. An actual clipped interactive target, inaccessible navigation, divergent camera advantage, wrong replay or lost progress changes the release recommendation. Passing smoke tests are not a clean full-suite result.

## Deployment safety

At review the production workflow was active. The latest main job on 5461428745cd8846e753b1e1748d70b82425c7b1 and a later checks job both returned a GitHub annotation that billing prevented the job from starting. [Main job](https://github.com/Joefed98/brain-blitz-duel/runs/151869007988) · [Later check](https://github.com/Joefed98/brain-blitz-duel/runs/153060706188). This is evidence about those jobs. It cannot establish the current balance or the health of Cloudflare or Supabase.

The Ubuntu script, migration runner and production workflow are unchanged from main. Manual deployment uses Git fetch, local build tools, Supabase Management API and Wrangler directly. GitHub Actions billing is not a prerequisite for that path. No immediate payment action is needed solely for manual deployment. Account billing must be resolved to restore Actions if still locked. Before merging check workflow and account status again. If Joe requires manual-only deployment, ensure the automatic main trigger cannot deploy, for example by temporarily disabling that workflow with owner approval before the merge. Do not rely on billing to keep it blocked. No workflow settings changed.

Use the [existing Ubuntu, migration and rollback sequence](../same-day/operations.md). The previous scratch-space restriction for planning was resolved with a short-lived memory-backed worktree. Both shell wrapper dry runs returned zero on da86c552e. That technique is for cloud planning only. Keep Ubuntu on Linux disk. The real rehearsal requires clean current main, Joe's external credentials, Bun 1.4.2, Node 22 and local PostgreSQL. Verify the merged tree, previous Worker ID, backup, singleton mirror and only the expected migration before the final prompt. A Worker rollback does not roll back retirement data. Do not use the integration SHA as the final main SHA. No live credentials or live state were tested.
