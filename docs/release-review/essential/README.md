# Essential release review • 17 December 2026

**Conditional go for the release process today under the reduced scope.** No confirmed essential defect remains in the targeted evidence. The automatic deploy trigger must be controlled before merging, and the actual production rehearsal must succeed before deployment. Joe retains sole approval for merge and deployment. Production implementation and test files are unchanged from 4192669289735ad81329819c507a8e49724123c6. This review used da86c552e03618b7c128c8a3ae440a2eae6695f7 with documentation only since that executable checkpoint.

[Gameplay evidence and contact sheets](gameplay.md) · [Checks and retries](checks.md) · [370 replay entries](replays.tsv) · [110 original non-passes](110.tsv) · [Risk decisions and deployment safety](risks.md) · [Ubuntu steps and rollback](../same-day/operations.md)

## Evidence behind the recommendation

* **Competitive and historical behaviour.** All four arcade self-replay partitions passed. The successful partitions contain 370 distinct entry indices and 14,770 successful runs. Parts 2 and 3 needed retries under lower load. The full round-engine comparison against the Git-proven legacy copy passed alone in 181.1 seconds after two timeouts under load. It covered 13,168 cases, 922 deals, 776,912 receipts, 118,513 grades, 39,513 rows, 3,701 windows and 34,722 ranking comparisons. Keep the earlier [31,821 scoring, 88 stored replays and 32 production-build rounds](../same-day/evidence.md).
* **Controls and play.** Current Logic solves, the 74-game control registry, Action controls, Orbit camera, Retro collision bounds, Fission input, Gravity and Three.js Tilt passed. Repeated room and practice geometry findings were confined to the difference between the home-indicator inset and old gap expectation. A real touch solve survived a viewport change in both motion settings. The demonstrations, desktop fallback and input checks in [the previous checkpoint](../same-day/README.md) remain applicable.
* **Saved data.** Retain the previous 147-migration local upgrade, preservation and idempotence evidence. One SQL migration differs from the reviewed main. No new migration, gameplay, data, fixture or check edit in this checkpoint. The mirror stores 30 retired IDs and 222 stars. The catalogue has 74 active games and 174 live Classic challenges. Stored stamps and earned progress remain protected.
* **Scope.** The four progression failures are expressly accepted and still red. Harmless movement, minor visual discrepancies, brightness and decorative seams are deferred. No waiver covers missing controls, competitive discrepancies, data loss or crashes. No additional full laptop suite or Ubuntu verification batch is justified on the present evidence.

## What is still incomplete

At this snapshot 32 of the original 110 non-passes have individual targeted passes, nine have open findings, four have partial evidence and 65 await equivalent reruns. The pending entries include 32 of 52 theme and wrapping partitions. Some script-level failures have independent positive gameplay evidence, which does not convert those scripts to passes. The 194 original passes remain in the original inventory. This is not a clean 304-entry suite.

The prior requirement to clear every visual finding before release is superseded by Joe's scope decision. Keep all original checks. Continue remaining visual and diagnostic work separately. Before any release, recheck remote heads, verify the approved tree, ensure a single deployment path and confirm Joe's final approval. A newly discovered functional discrepancy or changed executable tree requires reassessment.

## Earliest safe window

No further cloud test window is required for this narrower recommendation. Allow roughly 30–60 minutes for a clean Ubuntu checkout, preflight, controlled integration, deploy rehearsal, deployment and immediate smoke checks after approval if access, tools and credentials are ready. The estimate excludes any billing, access or migration discrepancy. The account billing lock does not guarantee that GitHub will continue blocking deployments.

Before merging, confirm the manual-only workflow arrangement and preserve a known good Worker ID and recovery point. Only merge the single approved integration tree. Once current main matches it, Joe can use the documented Ubuntu rehearsal. Stop on unexpected pending SQL, missing secrets, failed dry run, a changed main tree or an unexpected automatic deploy. After release verify room join, input, scoring, stored progress, Daily, four-game Score Attack and offline refresh.
