# Attention, Pattern and Logic · 30 December

The [catalogue](../../../src/lib/duel/catalogue.ts), [names](../../../src/lib/duel/gameNames.ts) and [registry](../../../src/lib/duel/registry.ts) agree on 39 playable games in these categories, including three in Practice only. The six retired ids have no playable rounds or current briefs.

## Handoff

The [performance table](performance.md) compares all 39 games before and after the work and links to the alternating runs. The first sweep determined the ten games for individual review. The [check report](checks.md) gives every local result by name and links to the individual runs, including failures and retries.

1. [Landing Lights](landing.md) revision 3 is waiting for Joe to play.
2. [Hanoi](tower.md) revision 4 is waiting for Joe to play. The [speed check proposal](tower.md#waiting-for-review--not-applied) still needs his approval. Its exact old and new lines are in the pull request.

[Tight Fit](tightfit.md) and [One Match](onematch.md) use the gameplay from [PR #1050](https://github.com/Joefed98/brain-blitz-duel/pull/1050). The earlier proposals are withdrawn. Only the one never-dealt One Match example was removed from the stored runs.

The [shared work](practice-start.md) and ten individual performance reviews are complete. The requested repairs also cover Tight Fit on a keyboard, [Pipeline](pipes.md) after Reset and on reverse, [Regions](fillomino.md) charging a mistake twice and the [Blueprint](blueprint.md) desktop pause. Regions uses a new stamp. The other repairs keep their existing stamps.

## Deal comparison after the #1050 merge

**Fail** · The full `deal-identity-check` now reports differences in the individual deals as well as the saved rooms. The four parts failed 20 of 47, 20 of 47, 7 of 27 and 7 of 23 checks respectively. In total, 90 checks passed and 54 failed. I isolated each source by running the repository's `variantDigests`, `dealDigest` and `roomDigests` on three trees. Each read the same untouched fixture. I took all 13 games whose Practice stamps differ from main. The individual sample includes both banked and unbanked generation, six seeds with no additional pin and two seeds for each of 26 historical options. The options column repeats the banked case for the first of those two seeds using explicit options. The numbers count **differences** from the recorded digests.

| Source | Individual deals out of 1,508 | Explicit options out of 338 | Rooms out of 16 |
|---|---:|---:|---:|
| Main `b6cdac5858` | 0 | 0 | 16 |
| [#1050](https://github.com/Joefed98/brain-blitz-duel/pull/1050) alone, `05208e67d1` | 1,160 | 260 | 16 |
| This branch | 1,160 | 260 | 16 |

I compared the actual digest for every key. The branch matches #1050 on all 1,508 deals, 338 options and 16 rooms. All three versions return exactly the same room digests. Explicit options and their equivalent pins also agree in every build.

The individual differences are the ten games whose release stamps went to 2 in #1050. Each has 116 changed deals and 26 changed option results. The ids are `blowfirst`, `bringdown`, `flail`, `fragile`, `hitme`, `onematch`, `pastlives`, `sender`, `stampede` and `tightfit`. The historical cases for Regions, Landing Lights and Hanoi all match the saved values. This test compares fresh generation to a historical record. The [server replay results](checks.md) cover the stored runs. I left the identity check, its library and its fixture unchanged.

## Reading the earlier individual audits

- **Before** is the app at `69c30e6fc`, just after both groundwork merges onto `b6cdac5858`. **After** is the individual game commit, with later corrections called out separately. All browser observations use local headless Chromium. There are no physical-device or production-service measurements.
- **First move** starts on Play in Practice. A controlled browser clock advances through the countdown to the first frame with a live stage, excluding an intro, preview, held stage or loading placeholder. A game's own study, shuffle or input delay is separate wherever it adds time. This is a comparison of the time the game requires. A harness supplies an already generated public deal, so these numbers do not measure a network, a cold bundle download or a player's reaction time. A single frame of difference is noise. The [app measurements](../measurements.md) describe other routes, device loads and waits.
- **Wait** is the longest game-imposed interval during a live attempt when the player cannot make another meaningful move. A buffered move counts. A continuing effect does not count if it leaves input open. The notes separate the initial count and the post-play finish from this number.
- **Targets** count visible controls whose centres hit them or their children. This includes the game menu and a gesture surface. A single SVG, canvas or delegated grid can support many choices. Where that matters, the note gives the board choices as well. Counts use a live Normal sample about a second after the gate opens. They exclude disabled and covered controls.
- **Words** count visible DOM words. Numbers are counted separately. Area is the union of the visible text rectangles as a percentage of the viewport. This excludes hidden accessibility text, text clipped by ancestors, canvas pixels and lettering baked into art. Game-specific canvas wording is reviewed separately.
- **Gap** is the difference in score out of 200 for two specified strategies over the same deals. These are scripted players, not human skill percentiles. The notes give the inputs so that a higher gap can be judged alongside ease of entry, the cost of a mistake and the route to 200. Stored games use their stored version and the server's grade.

## Repeating the measurements

Use a fresh snapshot of the app under study. The measurement scripts are descriptive and have no acceptance limits. For the before run use the same scripts with the older app. Set `PLAYWRIGHT_CHROMIUM` to the local Chromium binary if needed.

```sh
bun scripts/harness-bundle.ts --build=/tmp/joulz-snapshot
bun scripts/audit-dec30/puzzle-snapshot.ts tightfit --bundle=/tmp/joulz-snapshot
bun scripts/audit-dec30/puzzle-snapshot.ts tightfit --desktop --bundle=/tmp/joulz-snapshot
```

The first two browser sizes are 390 × 844 and 375 × 667. Desktop uses 1440 × 900 and 1280 × 800. The second size in each pair is a resize of the same attempt to expose stale positions and lost state. The default deal is Normal on seed 41. Use `--seed`, `--level` and `--shots` with an equals sign to change the seed, set a level or save pictures. The local harness requests a site icon it does not ship. A 404 for `favicon.ico` is reported by the probe and has no game asset behind it.

## Shared results

These are the earlier runs, before the change of scope. The replay and deal checks cover multiple games and can take longer than the check runner's 300 s budget here. Where that happened, I ran the same check directly or used its own partitions. See the [handoff results](checks.md) for the retained builds.

| At game | Check | Runner | Direct result |
|---|---|---|---|
| Tight Fit | `replay-check` | Timeout | Pass, 19,661 checks across 755 recorded runs |
| Tight Fit | `deal-identity-check` | Timeout | Parts 1–3 pass, 47, 47 and 27 checks. Part 4 fails the whole-room comparison. See below. |
| Tight Fit | `reveal-score-check` | Timeout | Pass, 2,202 stored rows |
| Tight Fit | `arcade-fx-check` | Timeout | Pass, 317,698 assertions across the 65 games in the effects registry. This sweep does not drive the three newer stages. |

### Whole rooms

`deal-identity-check --part=4/4` reports `FAIL rooms: 16 whole rooms identical to main (16 differ)`. I called the same `roomDigests(SEEDS.roomSeeds)` from the unchanged app at `69c30e6fc` and again on this branch with both new arcade games. All 16 differ from the historical fixture on both trees. The two generated maps are byte-for-byte identical to each other. The other 22 checks in part 4 passed. No re-recording or check change was applied or proposed. The failing line remains

```ts
    ok(Object.keys(fixture.rooms).length === SEEDS.roomSeeds.length && diffs.length === 0, `rooms: ${SEEDS.roomSeeds.length} whole rooms identical to main (${diffs.length} differ)`);
```

### Practice challenges

The Landing Lights review included the practice challenge suite with a local PostgreSQL 17.12 database. These failures also occur in the original app at `69c30e6fc`. No check edits are proposed.

```text
  FAIL sudoku.speed: 2 s later it isn't (40)
  FAIL target.countdown: finished with 30 s used, its speed part is full (30 of 35)
```

`scripts/practice-challenges-check.ts` still requires the following.

```ts
      check(sp(at) >= c.goal.max, `${c.id}: finished with ${c.goal.withinS} s used, its speed part is full (${sp(at)} of ${c.goal.max})`);
      check(sp(late) < c.goal.max, `${c.id}: 2 s later it isn't (${sp(late)})`);
```
