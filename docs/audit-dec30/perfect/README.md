# Attention, Pattern and Logic · 30 December

The [performance table](performance.md) covers every playable game here. It records the first sweep before shared work and fixes the order for ten individual investigations. The [catalogue](../../../src/lib/duel/catalogue.ts), [names](../../../src/lib/duel/gameNames.ts) and [registry](../../../src/lib/duel/registry.ts) agree on 39 playable games in these categories, including three in Practice only. The six retired ids have no playable rounds or current briefs.

## Scope update

Landing Lights and Hanoi retain their earlier proposed gameplay for review. Tight Fit and One Match take the gameplay from [PR #1050](https://github.com/Joefed98/brain-blitz-duel/pull/1050). The shared Play path comes first. Individual performance work stops at the ten selected in the table. The requested control fixes cover Tight Fit on a keyboard and Pipeline during reset and on reverse.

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

The replay and deal checks cover multiple games and can take longer than the check runner's 300 s budget here. A timeout remains a timeout. Where that happened, I ran the same check directly or used its own partitions. Individual notes report the runs taken during each game. Results here are dated by the game under review.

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
