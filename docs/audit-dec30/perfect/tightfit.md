# Tight Fit · performance and display

## Scope after the change of direction

Use [PR #1050](https://github.com/Joefed98/brain-blitz-duel/pull/1050) for the puzzle, controls, deal, scoring and lesson. The earlier gameplay proposal on this branch was withdrawn. [Historic investigation and local checks](https://github.com/Joefed98/brain-blitz-duel/blob/c63bc9e141ee4304bbcada3efa58c5989945a7f6/docs/audit-dec30/perfect/tightfit.md) refer to that discarded implementation.

**Performance finding before further work.** The withdrawn implementation averaged 50.5 ms in the desktop development check and 35.4 ms on a local production build. The limit is 18.3 ms. Both failed. Compare the original release, the incoming renderer and the final renderer with the same Chromium. Isolate drawing and compositing, check motion and input, then run the unmodified game checks. Keep every input log.

## Approved stamp lines

`scripts/arcade-standard-check.ts`

```diff
-  { type: "tightfit", field: "tightFitRev", rev: 1, batch: "Pattern" },
+  { type: "tightfit", field: "tightFitRev", rev: 2, batch: "Pattern" },
```

`scripts/arcade-standard/tightfit.ts`

```diff
-  rev: 1,
+  rev: 2,
-      ok((p.level ?? "normal") === level && p.tightFitRev === 1 && p.walls.length === TIGHT_FIT_LEVEL_SPECS[level].walls, `tightfit: ${level} deals tightFitRev 1 at its level, ${TIGHT_FIT_LEVEL_SPECS[level].walls} walls`);
+      ok((p.level ?? "normal") === level && p.tightFitRev === 2 && p.walls.length === TIGHT_FIT_LEVEL_SPECS[level].walls, `tightfit: ${level} deals tightFitRev 2 at its level, ${TIGHT_FIT_LEVEL_SPECS[level].walls} walls`);
```

`src/lib/duel/practiceStamps.data.ts`

```diff
-  "tightfit": "puzzleScoreRev=3 speedPar=1 tightFitRev=1",
+  "tightfit": "puzzleScoreRev=3 speedPar=1 tightFitRev=2",
```

`src/lib/duel/introDemo.functions.ts` adds this acceptance line where there was none.

```diff
+  if (type === "tightfit" && demo && (demo.puzzle.type !== "tightfit" || demo.puzzle.tightFitRev !== TIGHT_FIT_REV)) return null;
```

## Original release observations

These observations describe the release before either draft changed this game.

The crystal is a good mental rotation puzzle. Two equally short first fits can leave different second turns. Keep that decision, the seeded walls, the shield counts and the four level layouts. The current controls interfere with it. In `Stage`, 14 still ticks (233 ms) on a swipe start a 4.5× charge. A slow read can cost a shield. Space can already be held independently. The aperture shows the goal but the leaning crystal hides its own front projection. The last turn is exactly when a player needs both. The fixed intro even draws three squares under a different hole.

On 40 Normal deals, a player who plans both holes but looks for 1.5 s instead of 1 s per wall takes 39.86 vs 33.95 s, yet scores 198.175 vs 200. On Expert, 48.64 vs 41.34 s earns 199.05 vs 200. The fixed full-speed window flattens too much of a clean race. The pair penalty itself works. A one-wall planner with 1.5 s per wall scores 185.6 on Normal. Fast, wasteful turns should keep costing their share.

The baseline local Practice capture at 390 × 844 reached the live board 4.778 s after Play, including the shared countdown. The longest in-play lock on rotating a new crystal is 44 ticks (733 ms after a crash, 333 ms after a pass). The two centre-hit targets are the menu and the tunnel. Two visible DOM words, one number and 0.70% text area. The Normal canvas is 375 × 599 and 390 × 776. At short height the crystal can cover the target during the approach.
