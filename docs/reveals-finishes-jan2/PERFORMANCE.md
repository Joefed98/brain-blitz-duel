# Finish and reveal frame times

**Open.** Premium still reports slower measurements. These comparisons use its work in temporary source trees. They do not qualify the draft for merge. The [original six-game sample](FOLLOWUP.md) and [original intervals](frame-times.csv) remain intact.

## How to read these runs

Both sides use the same shared frame and premium source. The control excludes the finish and reveal changes. Chromium at 390 × 844, 4× CPU slowdown via CDP, seeded Practice, no concurrent checks. Run order is before, after, after, before. The second pair reverses the game order. The puzzle drivers solve the same deals. Arcade inputs replay to 55 ticks before the end and the games play out. Each row pools requestAnimationFrame intervals from both passes.

The live window runs from 0.9 to 5.1 seconds after sampling starts. Finish includes the signed animation through its specified duration, excluding the extra card hold. Reveal covers the first eight seconds from the Continue click, including the cost of mounting the result. A gap ending in a window can include work from just before it. A positive change means slower. Each cell gives mean / median / 95th percentile in milliseconds. Mean changes use the full precision intervals. Counts are actual samples. These desktop measurements include rendering and scheduling noise and say nothing about phone performance.

## First rework

Both sides include one-style `b42515c89d` and premium `e3448bff3a`. The after side adds the draft through `70089572a0`. [11,453 individual gaps](rework-1.csv).

Separate CPU profiles showed repeated SVG construction in Counterweight, board measurements in Kakuro and repeated result drawing as the Practice clock ticked. Vertigo also copied WebGL scenery to the strip under the stage. The timed runs have the CPU profiler off.

The result board now reuses unchanged inputs while its win callback stays current. Counterweight keeps its gradient definitions and rays mounted. Exact limits animation updates to the moving pieces. Kakuro animates existing tile and light nodes. Vertigo holds the reflected strip at the settled pose.

| Game | Window | Before | After | Mean change | Frames before / after |
| --- | --- | --- | --- | --- | --- |
| balance | live | 21.9 / 16.7 / 33.3 | 22.2 / 16.7 / 33.3 | +0.35 | 384 / 378 |
| balance | finish | 85.2 / 83.2 / 249.9 | 67.4 / 50.0 / 249.9 | -17.84 | 87 / 112 |
| balance | reveal | 73.7 / 16.7 / 166.6 | 44.4 / 16.7 / 83.3 | -29.25 | 218 / 360 |
| divide | live | 47.2 / 33.4 / 83.4 | 41.8 / 33.4 / 66.8 | -5.38 | 171 / 201 |
| divide | finish | 37.1 / 33.3 / 66.7 | 36.3 / 33.3 / 66.7 | -0.82 | 184 / 190 |
| divide | reveal | 23.1 / 16.7 / 33.3 | 22.1 / 16.7 / 33.3 | -1.02 | 692 / 724 |
| kakuro | live | 18.6 / 16.7 / 16.8 | 22.2 / 16.7 / 49.9 | +3.58 | 452 / 397 |
| kakuro | finish | 76.8 / 50.1 / 183.2 | 88.7 / 50.0 / 249.9 | +11.98 | 94 / 80 |
| kakuro | reveal | 37.1 / 16.7 / 83.3 | 29.4 / 16.7 / 50.0 | -7.67 | 431 / 544 |
| storm | live | 49.4 / 33.3 / 166.6 | 43.2 / 33.3 / 100.1 | -6.25 | 171 / 195 |
| storm | finish | 27.2 / 16.7 / 66.6 | 22.1 / 16.7 / 50.0 | -5.07 | 239 / 287 |
| storm | reveal | 21.9 / 16.7 / 33.4 | 22.0 / 16.7 / 33.3 | +0.10 | 726 / 728 |
| target | live | 20.0 / 16.7 / 16.8 | 20.9 / 16.7 / 33.3 | +0.81 | 424 / 414 |
| target | finish | 56.1 / 33.4 / 133.3 | 56.7 / 33.4 / 200.0 | +0.52 | 122 / 120 |
| target | reveal | 28.4 / 16.7 / 50.0 | 26.8 / 16.7 / 33.4 | -1.65 | 561 / 598 |
| vertigo | live | 218.9 / 216.7 / 333.4 | 212.8 / 200.1 / 333.3 | -6.04 | 38 / 39 |
| vertigo | finish | 132.1 / 116.6 / 216.6 | 144.4 / 116.7 / 283.3 | +12.34 | 54 / 48 |
| vertigo | reveal | 33.7 / 16.7 / 50.0 | 31.1 / 16.7 / 50.1 | -2.62 | 475 / 515 |

Three finish means and one reveal mean were still higher. The first Kakuro pair was much slower and the second faster. Both are included. The solved Kakuro scores were 200 in the first pair and 185 in the reverse pair on both sides. Stored grades matched within each pair across all six games.

## Repeating the measurements

Run from the clean candidate checkout with Bun and Chromium installed. Set `PLAYWRIGHT_CHROMIUM` to the browser executable. Supply a Git tree containing the same batch, shared frame and premium revision, excluding this PR's changes. Inspect the source diff before testing. The driver overlays the control source through Vite and shares the same public assets, harness and server grader. Neither test merges branches.

```sh
bash docs/reveals-finishes-jan2/compare.sh "$control" played
bash docs/reveals-finishes-jan2/compare.sh "$control" catalogue
```

Each command prints its own temporary directory. Retain the revisions, gap CSV and Markdown report. Review every positive delta and unmatched pair. A completed script only means the browser run finished.

The catalogue run reads `ACTIVE_PUZZLE_TYPES` from the catalogue, alternates which build goes first every ten games, and records one pair per game. It lets a round without input end naturally or advances the Practice start time to exercise the existing timeout path. This measures idle finishes and their reveals. It does not establish performance for every winning solution, near miss or cause of loss. Use the separate played run for the six original examples.
