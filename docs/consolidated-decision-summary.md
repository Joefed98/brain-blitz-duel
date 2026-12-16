# Consolidated release decision summary

> **Latest checkpoint** — [Blockers, evidence and exact approval diffs](release-review/README.md). Decisions 4.08–4.16 and 4.18 are implemented. Use the new proposals for 1.01 and 4.03. Keep the live difficulty guards. Earlier findings and original proposals below are preserved for comparison. No check or fixture change has been approved at this checkpoint.

**Hold the laptop run.** All six puzzle categories are visually approved and integrated. The implementation under review is `bda825348d43f10e25dc64fffe1fba86c43efa96`. No implementation handover is missing. All 17 manifest refs matched their recorded GitHub heads and are ancestors. The last observed main was `5461428745cd8846e753b1e1748d70b82425c7b1`.

[Exact approval register](consolidated-approval-register.md) · [Investigation evidence](consolidated-investigations.md) · [Manifest](consolidated-release-manifest.md) · [Phone comparisons](../screenshots/consolidated-six/README.md)

## Decisions for Joe and the planning adviser

| Priority | Review | Recommendation |
|---|---|---|
| 1 | **Kakuro demo** · 4.18 | The accepted recording targets the wrong cell and never submits. Require a fresh successful recording or authorise the proposed still fallback. Keep the old log. Hold the Number fixture change in 4.03. |
| 2 | **Live balancing** · 4.17 and Group 5 | Keep the live guards. Killer Sudoku fails three comparisons, Colour Flood one and Ballpark one. Deferring balancing still leaves these checks red. Resolve the release policy before spending a laptop run. |
| 3 | **Shared scoring and demos** · 1.01, 2.18–20, 2.67, 2.79 and Group 5 | Separate historical replay proofs from current scoring adapters. The shared standard has 97 failures across 15 games. Preserve all old demos. Decide whether the four obsolete Action recordings and five missing Number examples require replacements before release. These fallbacks do not exercise demo save and replay. |
| 4 | **Mechanical review** · 1.09, 1.15–16, 1.19–20, 2.28–29, 2.74, 2.77, 2.104, 3.26 and 3.31 | Group catalogue arithmetic, the documented cue, the ordered layers, pin count, separate bank paths, registered views and cache keys. Verify the live and recorded sets independently. Keep scoring adapters out of bulk approval. |
| 5 | **Historical scrutiny** · 2.01–05, 2.18–20, 2.32–34, 2.55–58, 2.67–72, 2.109–119 | Require both generations. Keep the two Summit decisions separate. Preserve the seven original fixture blobs. Review the Word helper in 2.103 with 2.34 and the joined arcade replay order in 2.01. |
| 6 | **Behaviour and coverage** · 3.02, 3.10 and 4.01–07 | Decide on the live ink solver, recording replacements, Ballpark’s intended miss at 4% while keeping exactly 3% fully credited, Coral eligibility, waiting versus submitted room slots and the browser timeout. No change to ranking, rewards or progression. |
| 7 | **Production wording** · 4.08–16 | Nine independent “Time’s up” to “Time ran out” proposals for the six Number games and Pull!, Tenfall and Bonk. Labyrinth alone was authorised and changed. The identity check still reports nine failures. |

## Where an approval could lose coverage

- Pinning an entire file to an old revision can hide a live regression. Require a current counterpart, especially for Killer Sudoku, Flood, Hanoi, Summit and Retro. Do not approve moving the entire difficulty ladder to legacy boards in isolation.
- Replacing a fixture or dropping a missing demo can hide a failed save, eligibility check or replay. Retain the original bytes, test archived grades and test the actual current selector. Require the archived positive case for Coral. A check with a pending recording is incomplete.
- A generic number in a figure or a board’s own reported aspect can hide a wrong counter or incorrect scale. Keep exact Logic zeros, independent board and control dimensions, old frame bounds and overflow tests. The Action aspect and performance holds still need their own evidence.
- Preserve every registered seed index and the invalid-input repair proof. Keep the current total, spec identity, predecessor and component limits. A perfect aggregate score alone cannot validate a score split.
- A longer timeout can hide a hang. Review 4.07 separately. Keep the same browser proof and run it individually on the target laptop.

## What changed with Logic

The register keeps previous decision numbers. There are 188 file decisions, including 18 new ones. The single-branch counts 110/111 and earlier combined 130 are superseded by 135. The Word suffix now has 18 layers. The proposed 16 room digests did not change. Decisions 2.55 and 3.11 combine Hanoi with Number and classic Box Six with Bonk. Decisions 3.02 and 3.10 combine Minefield and Logic counters with prior layout proposals. The extra Attention sound cue is 1.20. The separate Moon Climb breakdown expression moved from Group 5 into 2.79. The Kakuro hold in 4.18 follows the new browser evidence.

## Next gate

Review the unresolved cases in the evidence before approving any test edits. Rerun affected checks with historical and live proofs together, then repeat the targeted build, browser and database checks on the resulting tree. Recheck the main base, signed-off heads and dependency lock. On WSL Ubuntu with 8 GB use the [existing local workflow](ci/full-suite-local.md), one shard at a time. Joe’s adviser decides when to run it. Keep production deployment with Joe.
