# Attention, Pattern and Logic · 30 December

Each game has its own diagnosis, plan, result and checks. Order follows the [game briefs](../../design/game-briefs-dec30/README.md). The [catalogue](../../../src/lib/duel/catalogue.ts), [names](../../../src/lib/duel/gameNames.ts) and [registry](../../../src/lib/duel/registry.ts) agree on 39 playable games in these categories, including three in Practice only. The six retired ids have no playable rounds or current briefs.

## How to read a comparison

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
bun scripts/audit-dec30/tightfit.ts
```

The first two browser sizes are 390 × 844 and 375 × 667. Desktop uses 1440 × 900 and 1280 × 800. The second size in each pair is a resize of the same attempt to expose stale positions and lost state. The default deal is Normal on seed 41. Use `--seed`, `--level` and `--shots` with an equals sign to change the seed, set a level or save pictures. The local harness requests a site icon it does not ship. A 404 for `favicon.ico` is reported by the probe and has no game asset behind it.

## Shared results

The replay and deal checks cover multiple games and can take longer than the check runner's 300 s budget here. A timeout remains a timeout. Where that happened, I ran the same check directly or used its own partitions. Individual notes report the runs taken during each game. Results here are dated by the game under review.

| At game | Check | Runner | Direct result |
|---|---|---|---|
| Tight Fit | `replay-check` | Timeout | Pass, 19,661 checks across 755 recorded runs |
| Tight Fit | `deal-identity-check` | Timeout | Partitions 1 and 2 pass. Partitions 3 and 4 in progress. |
| Tight Fit | `reveal-score-check` | Timeout | Re-run in progress |
| Tight Fit | `arcade-fx-check` | Timeout | Queued for a direct re-run |
