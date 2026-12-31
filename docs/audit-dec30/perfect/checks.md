# Checks for draft [#1048](https://github.com/Joefed98/brain-blitz-duel/pull/1048)

## For the Merge Captain

The ten selected performance investigations and the requested repairs are complete. The [39-game table](performance.md) uses the original order. This draft is for handoff. The following decisions still belong to Joe.

- **Landing Lights**, revision 3, [waiting for play review](landing.md).
- **Hanoi**, revision 4, [waiting for play review](tower.md).
- **Hanoi speed check**, [exact old and proposed lines](tower.md#waiting-for-review--not-applied) at the top of the pull request as well. Approval is still pending. The file matches main.
- **Landing Lights test input**. The [Empty sky case](landing.md#empty-sky-test-awaiting-approval) lacks two fields required by TypeScript. The original and proposed lines are in the pull request. That line is unchanged.

All local results below are from code, server replays, local builds or Chromium on this cloud machine. The narrow windows use simulated touch. I did not test a physical phone. This covers the checks for the touched code and games. Joe runs the full suite.

- [Tight Fit](tightfit.md) and [One Match](onematch.md) use the release gameplay from [#1050](https://github.com/Joefed98/brain-blitz-duel/pull/1050). The older proposals and their results are labelled in the run list.
- [Regions](fillomino.md) revision 5 charges the original error once after Reset and Undo. All 1,680 boards reached 200 through both server grading paths. The older sample of 352 deals and 7,040 grades matched byte for byte.
- [Blueprint](blueprint.md) no longer filters a full studio room for its desktop software renderer. In six alternating production pairs, median time from a visible board to the first press fell from 2,948 to 382 ms. A press aimed at 240 ms can still run late. The test also included forced WebGL loss.

**Still running** · An additional full-depth `pattern-redesign-unblock-check` is rebuilding the Hard and Expert banks. Its result is not included in the run counts below. The ordinary pass on the final Gridlock code succeeded on 6,488 checks.

## Arcade performance at handoff

The release gameplay is unchanged by these measurements. The desktop check plays at 1440 × 900 and 1920 × 1080. The limit is 1.1 times a 60 Hz frame, about 18.3 ms. The narrow check uses its own budgets. The table uses the check’s verdict before rounding. One result covers both desktop sizes.

| Local server and pass | Tight Fit | Landing Lights | One Match | Overall |
|---|---|---|---|---|
| Production build · desktop | Pass · 18.2 ms | Pass · 17.4 ms | Pass · 17.4 ms | Pass |
| Production build · narrow | No reading | No reading | No reading | Fail |
| Vite development · desktop | Fail · 22.4 ms | Fail · 21.8 ms | Fail · 25.6 ms | Fail |
| Vite development · narrow | Pass · 23.3 ms | Pass · 22.1 ms | Pass · 20.6 ms | Pass |
| Vite development · desktop repeat | Fail · 23.8 ms | Pass · 18.3 ms | Fail · 19.9 ms | Fail |
| Production build · desktop repeat | Fail · 22.9 ms | Fail · 24.2 ms | Fail · 30.4 ms | Fail |

The narrow test imports `/src/lib/arcade/cross.ts` directly from Vite. The production server cannot resolve that source URL. None of the three narrow games reached the timing sample there. The Vite run completed all three. The second desktop passes used the repository’s desktop wrapper.

### Same computer, alternating production builds

I stopped the development server and paused the separate bank rebuild during the timed checks. The first and last passes ran the version just before the shared and individual speed work (`edfffe264`, including #1050). The middle two ran `03e50bd68`, including Regions and Blueprint. Each pass ran all three games with the same unmodified check. The games are the same versions in this comparison.

| Pass | Tight Fit | Landing Lights | One Match | Overall |
|---|---|---|---|---|
| Before 1 | Fail · 23.4 ms | Fail · 19.2 ms | Fail · 20.8 ms | Fail |
| After 1 | Fail · 20.4 ms | Pass · 18.2 ms | Fail · 19.8 ms | Fail |
| After 2 | Fail · 20.2 ms | Pass · 18.3 ms | Fail · 19.8 ms | Fail |
| Before 2 | Fail · 20.2 ms | Fail · 19.0 ms | Fail · 19.0 ms | Fail |

Landing Lights cleared 18.3 ms in both middle passes. The slowest reading improved for all three. Tight Fit and One Match missed in all four passes, including the two earlier builds. Earlier passes under the limit and the individual renderer comparisons are in [Tight Fit](tightfit.md), [Landing Lights](landing.md) and [One Match](onematch.md). These are separate from the shorter fixed-deal Play samples.

### Where Chromium spent time

The following diagnostic runs used the same desktop check on `03e50bd68` with additional observation. Each game ran separately. Recording the trace or sampling the CPU adds work of its own. These runs are included in the command list and do not replace the ordinary checks.

| Instrument | Tight Fit | Landing Lights | One Match |
|---|---|---|---|
| Frame and input events | Fail · 19.8 ms | Pass · 17.8 ms | Fail · 20.3 ms |
| Browser timeline | Fail · 21.4 ms | Pass · 17.6 ms | Pass · 18.2 ms |
| JavaScript CPU profile | Fail · 20.9 ms | Fail · 18.6 ms | Fail · 19.2 ms |

At 1920 × 1080, the median CPU time Chromium spent updating layers was 8.1 ms in Tight Fit, 3.9 ms in Landing Lights and 6.2 ms in One Match. In one 147 ms One Match frame, the browser's commit alone took 112 ms of CPU time. A further issue was variation in available processor time. Across the six play windows with CPU profiling, Linux reported 13–27% of virtual CPU time lost to other work on the host. I kept every reading, without adjusting the times or changing the 18.3 ms limit.

### Comparing the lighting work

The outer two runs used `03e50bd68`. The inner two used the new light drawing code. Each game ran separately through both desktop sizes in the standard production check without instrumentation.

| Game | Before 1 | After 1 | After 2 | Before 2 |
|---|---:|---:|---:|---:|
| One Match | Fail · 23.2 ms | Fail · 19.3 ms | Fail · 20.9 ms | Fail · 27.0 ms |
| Tight Fit | Fail · 18.9 ms | Fail · 18.8 ms | Fail · 18.6 ms | Fail · 19.2 ms |

I discarded the extra One Match light cache after timing actual moves. Both narrow and desktop play were slower in that trial. I also dropped the Tight Fit trial. See [One Match](onematch.md#follow-up-at-handoff) and [Tight Fit](tightfit.md#desktop-follow-up-at-handoff) for the actual moves.

### Final desktop and narrow checks

These are the ordinary checks with the code being handed off. I ran two local production builds in alternating order, then the desktop wrapper. I used the same script for the development build and its own narrow check. The desktop wrapper calls the same check with the desktop flag. The isolated bank rebuild was paused for each of these runs.

| Check and version | Tight Fit | Landing Lights | One Match | Overall |
|---|---|---|---|---|
| Production · Before 1 | Fail · 24.9 ms | Fail · 21.4 ms | Fail · 19.6 ms | Fail |
| Production · Final 1 | Fail · 19.1 ms | Fail · 18.4 ms | Fail · 21.1 ms | Fail |
| Production · Final 2 | Fail · 19.2 ms | Fail · 18.6 ms | Fail · 20.4 ms | Fail |
| Production · Before 2 | Fail · 20.4 ms | Fail · 18.8 ms | Pass · 18.0 ms | Fail |
| Production · final desktop wrapper | Fail · 19.3 ms | Fail · 19.5 ms | Fail · 18.9 ms | Fail |
| Vite · final desktop | Fail · 20.4 ms | Fail · 19.7 ms | Fail · 19.1 ms | Fail |
| Vite · final narrow | Pass · 19.7 ms | Pass · 19.5 ms | Pass · 19.8 ms | Pass |
| Vite · final desktop wrapper | Fail · 19.8 ms | Fail · 19.0 ms | Fail · 21.8 ms | Fail |

The first and last production rows use `edfffe264`. The two middle rows use `10fbfe17e`. Averaging just those two readings per game on each build gives 22.65→19.15 ms for Tight Fit, 20.10→18.50 ms for Landing Lights and 18.80→20.75 ms for One Match. The final desktop wrapper missed for all three. This remains a failed check even where the average improved. I kept the full timings, including runs below, at and above the printed 18.3 ms limit. The check compares the unrounded value.

I investigated the One Match result with [two more comparisons](onematch.md#alternating-the-original-and-finished-builds) in opposite build orders. All four final attempts failed. The median in those new checks was 21.3→20.0 ms. Pooling all six measurements per build put the median at 20.1→20.3 ms. A partial redraw experiment slowed play and was discarded. [Replaying each tick](onematch.md#isolating-the-cost-of-a-draw) isolated faster drawing at all three sizes, with all 5,946 pictures identical. A faster draw does not guarantee the whole page finishes its frame in time.

### Practice startup

**Fail** · `practice-flow-check`. The [full development and production details](practice-start.md#practice-startup-at-handoff) include the earlier build in the same environment.

| Local configuration | Before | Final |
|---|---|---|
| Vite · full | Fail · 178 passed, 5 failed | Fail · 179 passed, 4 failed |
| Production · start and calm | Fail · 104 passed, 3 failed | Fail · 98 passed, 9 failed |

At handoff both full checks of Roofbound’s frame time from GO exceeded 500 ms, at 1,250 and 667 ms. Two countdown digits exceeded 1,800 ms in the calm modes, including 1,866 ms on Labyrinth. The production start and calm failures include a trace where Roofbound showed no recognized screen markers for 16,816 ms with CPU slowdown. The original development build also had an interval of 14,116 ms without these markers. These failures are separate from the first press in [Blueprint](blueprint.md).

### Further rendering trial

The [opaque canvas comparison](practice-start.md#opaque-canvas-comparison) includes eight further production desktop runs in both build orders. The trial altered pictures at fractional pixel densities in One Match and Landing Lights. Tight Fit looked the same but played more slowly on both desktop sizes. No part of the experiment is in the branch.

## Checks that still fail

| Local check | Result | What failed |
|---|---|---|
| `TypeScript for changed files` | **Fail** | TS2741 at `scripts/arcade-standard/landing.ts:59`. Two test inputs omit `d`, also on main. The separate application `tsc --noEmit` passes. [Proposed test fix](landing.md#empty-sky-test-awaiting-approval) left for approval. |
| `practice-challenges-check` | **Fail** | 3,005 pass, three fail. Box Six (`sudoku`) and Exact (`target`) also fail on the original app. Hanoi compares a historical deal with the new challenge. The [exact line for approval](tower.md#waiting-for-review--not-applied) remains unapplied. It is also in the PR description. |
| `deal-identity-check` | **Fail** | 90 pass, 54 fail. The ten games revised on #1050 differ from the historical record. The 16 whole-room differences reproduce on main. The [three-build comparison](README.md#deal-comparison-after-the-1050-merge) isolates the two causes. No digest was replaced. |
| `logic-1-steps-check` | **Fail** | 52 pass, four fail. Three are Box Six, one is Colour Flood. [The same four on main](flood.md#extra-checks-of-earlier-versions). No level, bot or limit changed. |
| `celebrations-check` | **Fail** | 10,937 static checks passed earlier and 10,920 passed at handoff with `--no-browser`. The separate browser part still fails. |
| `celebrations-browser` | **Fail** | 86 pass, six fail with effects off. Podium, standings, final2, lobby3, reveal150 and home differ from the saved markup. The same six fail on main. |

### Exact reported challenge boundaries

```text
  FAIL sudoku.speed: 2 s later it isn't (40)
  FAIL tower.speed: 2 s later it isn't (30)
  FAIL target.countdown: finished with 30 s used, its speed part is full (30 of 35)
```

Hanoi's proposed change would select the current deal for the speed comparison. Both assertions and the limit stay in place. The historical version still has to reproduce its original grades.

## Check changes

- The only check edits made here were approved revision lines and their counts. A comment now includes Regions alongside Hanoi in the count of revisions since the recorded deals. See the literal changes for [Landing Lights](landing.md), [Hanoi](tower.md) and [Regions](fillomino.md#stamp-lines). Earlier Tight Fit and One Match proposals were withdrawn in favour of [#1050](https://github.com/Joefed98/brain-blitz-duel/pull/1050).
- The new Regions demo is for revision 5. The revision 4 archive is identical to its original. The requested removal from the replay collection was the single withdrawn One Match run at the old index 445. All 453 other runs and both puzzles in that collection matched the previous bytes. The lockfile matches the specified main commit.

## Local results by name

The result is the outcome for the relevant work. A pass with a failed attempt means the check was run again. A failing part or the unresolved browser part still counts as a failure. The two count columns include the original app, intermediate work, withdrawn proposals and retries. A timeout or an interruption counts as a failed run. Each invocation of a split check counts once. Counts cover command invocations. One command can check many assertions.

[Command-level results](check-runs.csv) list the recorded scopes and individual frame readings where available. The game notes explain which version a number belongs to. An empty scope means no additional selector was recorded. No device testing is claimed.

### Repository checks

| Name | Result | Runs passed | Runs failed | Scope or earlier failures |
|---|---|---:|---:|---|
| `arcade-device-bottom-check` | Pass | 8 | 1 | A Landing Lights warm-up stalled before the rerun. |
| `arcade-fx-check` | Pass | 4 | 1 | Initial runner timeout. The direct pass covers the games registered in this check. |
| `arcade-play-check` | **Fail** | 48 | 98 | At least one of the final desktop runs exceeded 18.3 ms. See each desktop and narrow attempt above and in the [run log](check-runs.csv). |
| `arcade-play-desktop-check` | **Fail** | 0 | 4 | The wrapper invokes the desktop check. The production run missed the limit, as shown above. |
| `arcade-self-replay-check` | Pass | 10 | 0 |  |
| `arcade-standard-check` | Pass | 12 | 1 | Initial failed run on the withdrawn Tight Fit work. Repeated on the release games. Among 104 current and historical entries the three live entries were 30, 38 and 62. |
| `attention-box-lines-check` | Pass | 5 | 1 | Initial Landing Lights results differed during the revision. See [the game note](landing.md). |
| `attention-play-check` | Pass | 8 | 0 |  |
| `balltrack-agreed-check` | Pass | 3 | 0 | Ball Tracker |
| `balltrack-check` | Pass | 1 | 0 | Ball Tracker |
| `balltrack-deal-check` | Pass | 1 | 0 | Ball Tracker |
| `balltrack-levels-check` | Pass | 1 | 0 | Ball Tracker |
| `balltrack-logic-check` | Pass | 3 | 0 | Ball Tracker |
| `blueprint-check` | Pass | 1 | 0 | Blueprint |
| `blueprint-checked-check` | Pass | 1 | 0 | Blueprint |
| `blueprint-kept-check` | Pass | 1 | 0 | Blueprint |
| `bottom-clearance-check` | Pass | 8 | 1 | A Landing Lights warm-up timed out before the rerun. |
| `brand-sounds-check` | Pass | 1 | 0 | Shared launch |
| `celebrations-check` | **Fail** | 2 | 1 | Static pass, browser failure. Both results count. |
| `ci-shards-check` | Pass | 1 | 0 | Handoff |
| `codebreaker-agreed-check` | Pass | 1 | 0 | Codebreaker |
| `codebreaker-check` | Pass | 1 | 0 | Codebreaker |
| `codebreaker-probes-check` | Pass | 1 | 0 | Codebreaker |
| `countdown-frames-check` | Pass | 15 | 0 | 39-game run and individual scopes. |
| `countdown-preview-check` | Pass | 14 | 1 | Includes the failed first run. The repeated 39-game run and per-game scopes are separate. |
| `cups-check` | Pass | 4 | 0 | Three Cups |
| `cups-server-check` | Pass | 4 | 0 | Three Cups |
| `deal-identity-check` | **Fail** | 3 | 6 | Ten games in #1050 and 16 saved rooms. See [the breakdown](README.md#deal-comparison-after-the-1050-merge). |
| `demo-intro-check` | Pass | 11 | 1 | Two Hanoi still frames were missing on the first attempt. |
| `design-lint-check` | Pass | 34 | 1 | A proposed visibility token failed and was removed from the product code. Warnings about existing art remain. |
| `desktop-buttons-check` | Pass | 30 | 0 |  |
| `desktop-geometry-check` | Pass | 2 | 0 | Desktop layout |
| `desktop-layout-check` | Pass | 14 | 0 | Selected game partitions only. |
| `desktop-no-cut-check` | Pass | 2 | 0 | Desktop layout |
| `difficulty-check` | Pass | 3 | 0 |  |
| `fair-intro-check` | Pass | 1 | 0 | Shared launch |
| `feel-combo-check` | Pass | 1 | 0 | Handoff |
| `feel-haptics-check` | Pass | 1 | 0 | Handoff |
| `feel-pitch-check` | Pass | 1 | 0 | Handoff |
| `fillomino-check` | Pass | 3 | 0 | Regions and shared effects, Regions revision 5 |
| `flood-agreed-check` | Pass | 1 | 0 | Colour Flood |
| `flood-cycle-check` | Pass | 1 | 0 | Colour Flood |
| `flood-wide-check` | Pass | 1 | 0 | Colour Flood |
| `frame-timer-check` | Pass | 2 | 0 | Shared launch, Desktop layout |
| `fx-check` | Pass | 3 | 0 | Regions and shared effects, Handoff |
| `game-catalogue-check` | Pass | 7 | 0 |  |
| `game-code-split-check` | Pass | 3 | 0 | Desktop layout, Handoff |
| `game-controls-check` | Pass | 31 | 0 |  |
| `game-guide-check` | Pass | 6 | 0 |  |
| `game-page-poster-check` | Pass | 11 | 0 |  |
| `gridlock-joint-check` | Pass | 2 | 0 | Gridlock |
| `haptics-check` | Pass | 1 | 0 | Handoff |
| `intro-category-line-check` | Pass | 1 | 1 | Timed out once. The retry is included. |
| `intro-demo-check` | Pass | 1 | 0 | Shared launch |
| `intro-score-text-check` | Pass | 7 | 0 |  |
| `landing-200-check` | Pass | 5 | 0 | Landing Lights revision 3 review, Landing Lights |
| `landing-check` | Pass | 3 | 0 | Landing Lights revision 3 review, Landing Lights |
| `landscape-check` | Pass | 1 | 0 | Tight Fit |
| `laser-tower-maze-check` | Pass | 1 | 0 | Hanoi revision 4 review |
| `logic-1-levels-check` | Pass | 2 | 0 | Hanoi revision 4 review, Colour Flood |
| `logic-1-steps-check` | **Fail** | 0 | 2 | Same four missed targets in the original app. |
| `logic-agreed-b-legacy-check` | Pass | 11 | 1 | Earlier Hanoi pin discrepancy. Ten further runs are counted under repeat-check. |
| `logic-current-check` | Pass | 2 | 0 | Hanoi revision 4 review, Colour Flood |
| `logic-deadline-check` | Pass | 1 | 0 | Colour Flood |
| `logic-demos-check` | Pass | 10 | 1 | Earlier Hanoi demo mismatch. See [Hanoi](tower.md). |
| `logic-grid-check` | Pass | 1 | 0 | Colour Flood |
| `logic-levels-check` | Pass | 1 | 0 | Regions revision 5 |
| `logic-overhaul-1-check` | Pass | 2 | 0 | Hanoi revision 4 review, Colour Flood |
| `logic-overhaul-2-check` | Pass | 3 | 0 | Regions and shared effects, Regions revision 5 |
| `logic-polish-check` | Pass | 9 | 0 |  |
| `logic-review-fixes-check` | Pass | 2 | 0 | Hanoi revision 4 review, Colour Flood |
| `logic-room-deadline-check` | Pass | 1 | 0 | Colour Flood |
| `logic2-demos-check` | Pass | 3 | 0 | Regions and shared effects, Regions revision 5 |
| `loopline-agreed-check` | Pass | 1 | 0 | Regions revision 5 |
| `moments-countdown-check` | Pass | 2 | 0 | Shared launch |
| `moments-intro-check` | Pass | 1 | 0 | Shared launch |
| `no-side-effect-imports-check` | Pass | 3 | 0 | Blueprint, Handoff |
| `no-wrap-check` | Pass | 1 | 0 | Shared launch |
| `nonogram-pair-flood-check` | Pass | 1 | 0 | Colour Flood |
| `offline-art-check` | Pass | 1 | 0 | Desktop layout |
| `onematch-200-check` | Pass | 4 | 0 | Earlier One Match work, since withdrawn, One Match |
| `onematch-check` | Pass | 4 | 0 | Earlier One Match work, since withdrawn, One Match |
| `onematch-polish-check` | Pass | 2 | 0 | One Match |
| `overcharge-check` | Pass | 1 | 0 | Handoff |
| `partial-credit-check` | Pass | 1 | 0 | Hanoi revision 4 review |
| `pattern-demos-check` | Pass | 2 | 0 | Pipeline, Blueprint |
| `pattern-overhaul-pipes-check` | Pass | 4 | 0 | Pipeline |
| `pattern-overhaul-pipes-levels-check` | Pass | 3 | 0 | Pipeline |
| `pattern-overhaul-unblock-check` | Pass | 2 | 0 | Gridlock |
| `pattern-overhaul-unblock-levels-check` | Pass | 2 | 0 | Gridlock |
| `pattern-redesign-unblock-check` | Pass | 1 | 0 | Gridlock |
| `pipeline-auto-check` | Pass | 5 | 0 | Pipeline |
| `pipeline-valve-check` | Pass | 3 | 0 | Pipeline |
| `pipes-check` | Pass | 3 | 0 | Pipeline |
| `pipes-undo-check` | Pass | 3 | 0 | Pipeline |
| `practice-bests-check` | Pass | 7 | 0 |  |
| `practice-challenge-fit-check` | Pass | 4 | 0 |  |
| `practice-challenges-check` | **Fail** | 0 | 6 | Box Six, Exact and Hanoi. The Hanoi check change needs approval. |
| `practice-flow-check` | **Fail** | 3 | 6 | The full run and the production checks of startup and reduced motion missed timing requirements. The separate earlier scoped passes and all failures count. |
| `practice-goals-check` | Pass | 4 | 0 |  |
| `practice-progress-check` | Pass | 2 | 0 | Shared launch, Desktop layout |
| `practice-receipt-check` | Pass | 1 | 0 | Shared launch |
| `practice-switch-check` | Pass | 2 | 0 | Shared launch, Desktop layout |
| `presentation-geometry-check` | Pass | 3 | 1 | The first aggregate run failed after a selector change. I restored the rule and reran the check unchanged. 414 plus 14 passed. |
| `puzzle-finish-check` | Pass | 2 | 0 | Tight Fit, Handoff |
| `puzzle-frame-check` | Pass | 1 | 0 | Shared launch |
| `puzzle-input-tuning-check` | Pass | 1 | 0 | Shared launch |
| `puzzle-surface-check` | Pass | 19 | 0 | Source and markup invariants only. Rendered measurements are separate. |
| `puzzles-a-check` | Pass | 4 | 0 | Three Cups |
| `puzzles-b-legacy-check` | Pass | 3 | 0 | Pipeline |
| `queens-agreed-check` | Pass | 1 | 0 | Regions revision 5 |
| `regions-agreed-check` | Pass | 2 | 0 | Four more parts, ten times each, under repeat-check. |
| `regions-rev3-check` | Pass | 3 | 0 | Regions and shared effects, Regions revision 5 |
| `repeat-check` | Pass | 9 | 0 | 20 runs of logic-agreed-b-legacy-check, 10 for each of four regions-agreed-check parts, 10 for each of three arcade-standard-check entries. 90 of 90 passed. |
| `replay-check` | Pass | 5 | 2 | Includes a runner timeout and the failed run before removing the one withdrawn One Match example. |
| `reveal-palette-check` | Pass | 11 | 0 |  |
| `reveal-score-check` | Pass | 7 | 1 | Includes a runner timeout, followed by direct runs. |
| `roundtrip-200-check` | Pass | 4 | 0 | Round Trip |
| `roundtrip-agreed-check` | Pass | 4 | 0 | Round Trip |
| `roundtrip-check` | Pass | 4 | 0 | Round Trip |
| `screen-bottom-check` | Pass | 3 | 1 | One failure on the ten-player standings at the last scroll position. Both the earlier and final builds passed all 21 screens in isolation. |
| `share-check` | Pass | 2 | 0 | Regions and shared effects, Handoff |
| `shared-fx-check` | Pass | 3 | 0 | Regions and shared effects, Handoff |
| `sound-batch6-check` | Pass | 1 | 0 | Shared launch |
| `sound-controls-check` | Pass | 1 | 0 | Shared launch |
| `sound-manifest-check` | Pass | 1 | 0 | Shared launch |
| `sound-moments-check` | Pass | 1 | 0 | Shared launch |
| `sound-nov-2026-check` | Pass | 1 | 0 | Shared launch |
| `sound-on-demand-check` | Pass | 1 | 0 | Shared launch |
| `sound-retheme-check` | Pass | 2 | 0 | Pipeline, Shared launch |
| `sound-review-fixes-check` | Pass | 1 | 0 | Shared launch |
| `sound-settings-check` | Pass | 1 | 0 | Shared launch |
| `speed-pipes-nov7-check` | Pass | 3 | 0 | Pipeline |
| `stage-state-reload-check` | Pass | 1 | 0 | Pipeline |
| `staged-demos-check` | Pass | 10 | 1 | Includes the Landing Lights stamp mismatch before the revision 3 clip was made. |
| `standard-logic-check` | Pass | 1 | 0 | Hanoi revision 4 review |
| `standard-pattern-check` | Pass | 2 | 0 | Pipeline, Blueprint |
| `standard-timeline-check` | Pass | 1 | 0 | Regions revision 5 |
| `theme-check` | Pass | 1 | 0 | Shared launch |
| `three-curling-check` | Pass | 1 | 0 | Blueprint |
| `three-tilt-check` | Pass | 1 | 0 | Blueprint |
| `tightfit-200-check` | Pass | 5 | 0 |  |
| `tightfit-check` | Pass | 4 | 0 |  |
| `tightfit-polish-check` | Pass | 2 | 0 | Tight Fit comparison, Tight Fit |
| `tile-scenes-check` | Pass | 11 | 0 |  |
| `tower-agreed-check` | Pass | 2 | 0 | Hanoi revision 4 review |
| `tower-scatter-check` | Pass | 1 | 0 | Hanoi revision 4 review |
| `ui-sounds-check` | Pass | 1 | 0 | Shared launch |

### Build, audit and recording tools

| Name | Result | Runs passed | Runs failed | Scope or earlier failures |
|---|---|---:|---:|---|
| `TypeScript for changed files` | **Fail** | 56 | 9 | Two TS2741 errors in the unchanged Empty sky test at scripts/arcade-standard/landing.ts:59. Application tsc --noEmit passed. The two d fields are awaiting approval. |
| `audit-dec30/blueprint-light` | Pass | 1 | 0 | Output matches all 384 original light samples. |
| `audit-dec30/fillomino` | Pass | 2 | 0 | Seed 41 and then all 1,680 deals in room and Practice. |
| `audit-dec30/landing` | Pass | 3 | 0 | Landing Lights revision 3 review |
| `audit-dec30/onematch` | Pass | 1 | 0 | Measurement for the withdrawn proposal. Superseded by [the release measurements](onematch.md). |
| `audit-dec30/pipes` | Pass | 2 | 0 | Earlier Pipeline measurement. See [Pipeline](pipes.md) for the retained repair. |
| `audit-dec30/practice-speed` | Pass | 5 | 0 | Descriptive observations. A completed run is separate from a frame limit. |
| `audit-dec30/puzzle-snapshot` | Pass | 1 | 0 | Earlier Tight Fit work, since withdrawn |
| `audit-dec30/tower` | Pass | 2 | 0 | Hanoi revision 4 review |
| `build` | Pass | 2 | 0 | Production build with the three CI placeholder values. The worker entry point and deployment configuration exist. |
| `celebrations-browser` | **Fail** | 0 | 4 | Six historic markup differences. Identical output on the last comparison with main. |
| `challenge-catalogue-doc` | Pass | 6 | 0 |  |
| `design-lint` | Pass | 1 | 0 | Hanoi revision 4 review |
| `game-catalogue` | Pass | 5 | 0 |  |
| `game-guide` | Pass | 5 | 0 |  |
| `harness-bundle` | Pass | 6 | 0 |  |
| `practice-stamps` | Pass | 5 | 0 |  |
| `reveal-palette` | Pass | 8 | 0 |  |
| `shots/tile-photos` | Pass | 3 | 2 | Two earlier exports failed on the withdrawn Tight Fit work. |
| `shots/tile-scenes` | Pass | 16 | 0 |  |
| `staged-demos-record` | Pass | 6 | 7 | Attempts include earlier recordings that did not complete. Only new revision recordings for the retained work are in the diff. |
| `staged-demos-watch` | Pass | 8 | 3 | See individual demo results and the two widths in the game notes. |
| `tower-contest-bank` | Pass | 2 | 0 | Hanoi revision 4 review |
| `tower-openings` | Pass | 1 | 0 | Hanoi revision 4 review |
| `tsc --noEmit` | Pass | 2 | 0 | Handoff |

### Additional local experiments

These are the temporary comparison programs with separate command logs. The names here identify the experiments in the CSV. Some concern earlier work that was withdrawn. These programs are outside the repository. The game notes contain the inputs, the results and any later comparisons. A successful reproduction can demonstrate a fault in the game.

| Name | Result | Runs passed | Runs failed | Scope or earlier failures |
|---|---|---:|---:|---|
| `balltrack-markup.ts` | Pass | 5 | 0 | Ball Tracker |
| `bp-shaders.ts` | Pass | 1 | 0 | Eight pairs comparing shader preparation on an isolated canvas. The full Practice trial rejected the change. |
| `bp-validate.ts` | Pass | 2 | 0 | 64 identical frames, including changes of layout, lighting and height. |
| `cb-contrast.ts` | Pass | 1 | 1 | First attempt failed. Reran on Codebreaker. |
| `codebreaker-markup.ts` | Pass | 1 | 0 | Codebreaker |
| `colour-smoke.ts` | Pass | 4 | 0 | Colour Flood, Ball Tracker |
| `combined-verify.ts` | Pass | 1 | 0 | Retained runs |
| `compare-era.ts` | Pass | 3 | 0 | Compared main, #1050 and this branch. All 1,508 individual deals and 16 rooms matched #1050. |
| `compare-pins.ts` | Pass | 3 | 0 | All 338 explicit option cases matched #1050. All corresponding pins agreed. |
| `confirm-public.ts` | Pass | 1 | 0 | All 39 public deals reproduced byte for byte. |
| `cp-compare-charge.ts` | Pass | 2 | 0 | Three Cups |
| `cups-markup.ts` | Pass | 4 | 0 | Three Cups |
| `desk.ts` | Pass | 1 | 0 | Earlier Tight Fit work, since withdrawn |
| `fillomino-markup.ts` | Pass | 2 | 0 | Regions and shared effects |
| `final-tf.ts` | Pass | 1 | 0 | Earlier Tight Fit work, since withdrawn |
| `flood-markup.ts` | Pass | 2 | 0 | Colour Flood |
| `fps.ts` | Pass | 2 | 0 | Earlier Tight Fit work, since withdrawn |
| `levels-intro.ts` | Pass | 2 | 0 | Earlier One Match work, since withdrawn |
| `ll-fast.ts` | Pass | 3 | 0 | Landing Lights revision 3 review |
| `ll-final-win.ts` | Pass | 1 | 0 | Landing Lights revision 3 review |
| `ll-finish.ts` | Pass | 1 | 0 | Landing Lights revision 3 review |
| `ll-first-proof.ts` | Pass | 1 | 0 | Landing Lights revision 3 review |
| `ll-fumes.ts` | Pass | 2 | 0 | Landing Lights revision 3 review |
| `ll-metrics.ts` | Pass | 1 | 0 | Landing Lights revision 3 review |
| `ll-proof.ts` | Pass | 1 | 0 | Landing Lights revision 3 review |
| `look-staged.ts` | **Fail** | 0 | 2 | Two failures capturing the withdrawn One Match demo. See the real app playback of the incoming demo in [One Match](onematch.md). |
| `lot-markup.ts` | Pass | 2 | 0 | Gridlock |
| `multilevel.ts` | Pass | 1 | 0 | Hanoi revision 4 review |
| `om-frames.ts` | Pass | 1 | 0 | Earlier One Match work, since withdrawn |
| `om-keys.ts` | Pass | 1 | 0 | Earlier One Match work, since withdrawn |
| `om-legacy-pre.ts` | Pass | 1 | 0 | Earlier One Match work, since withdrawn |
| `om-legacy.ts` | Pass | 1 | 0 | Earlier One Match work, since withdrawn |
| `om-random.ts` | Pass | 2 | 0 | Earlier One Match work, since withdrawn |
| `om-rest.ts` | Pass | 2 | 0 | Earlier One Match work, since withdrawn |
| `photo.ts` | Pass | 2 | 0 | Earlier Tight Fit work, since withdrawn, Landing Lights revision 3 review |
| `pipes-compare.ts` | Pass | 1 | 0 | Pipeline |
| `pipes-legacy.ts` | Pass | 2 | 0 | Pipeline |
| `pipes-stress.ts` | Pass | 1 | 0 | Pipeline |
| `pipes-try.ts` | Pass | 1 | 0 | Pipeline |
| `real-staged.ts` | Pass | 5 | 1 | One failed attempt and five passes during earlier work. |
| `regions-history.ts` | Pass | 1 | 0 | Regions revision 5 |
| `rg-grades.ts` | Pass | 1 | 0 | Regions revision 5 |
| `rg-identity.ts` | Pass | 2 | 0 | All 352 older Regions deals and 7,040 grades. |
| `rg-linked.ts` | Pass | 1 | 0 | Regions revision 5 |
| `rg5-level.ts` | Pass | 14 | 0 | Regions revision 5 |
| `room-baseline.sh` | Pass | 1 | 0 | Reproduced the room digest failure on the original app. |
| `roundtrip-markup.ts` | Pass | 5 | 0 | Round Trip |
| `shared-parity.ts` | Pass | 2 | 0 | Shared launch |
| `tf-faces.ts` | Pass | 1 | 0 | Tight Fit |
| `tower-retest.ts` | Pass | 1 | 0 | Hanoi revision 4 review |

### Additional comparisons for handoff

These checks use the measurements and files from the branch. They are separate from the repository check commands above.

| Comparison | Result | Coverage |
|---|---|---|
| Retained runs | Pass | Removing the single withdrawn One Match example yields the exact bytes now in `replay-runs.json`. All 453 remaining runs and both puzzle records match. |
| Stamp changes | Pass | The local changes to existing checks since #1050 match the old and new lines in [Landing Lights](landing.md#approved-stamp-lines), [Hanoi](tower.md#approved-stamp-lines) and [Regions](fillomino.md). The revision 4 Regions demo matches its archive. |
| Pending lines | Pass | The Hanoi speed comparison and the two missing Landing Lights fields remain as on main. Both proposed lines appear in the PR description. |
| Deal comparison across three builds | Pass | [Compared every digest](README.md#deal-comparison-after-the-1050-merge) in this sample with #1050. The historical fixture comparison above still fails. |
| Geometry of the final boards | Pass | All 39 Normal games at 375 × 667, 390 × 844, 1280 × 800 and 1440 × 900. All 156 stage sizes match the initial sweep, as do recorded arena, board, target, tray and cell measurements wherever present. |
| Particle comparison in Regions and Tight Fit | Pass | 232 event comparisons, 1,652 particles. The event lists, appearance and peak count matched, including reduced motion. |
| Spark reuse in play | Pass | [54 snapshots](practice-start.md#keeping-the-arcade-edge-and-reusing-sparks) of 424 sparks in each implementation. Appearance, order, motion, lifetime and cleanup matched. |
| Live Regions actions | Pass | 36 visits comparing three variants and 24 comparing the first and final versions. The eight board readings agreed. |
| Worker build | Pass | Production build, server entry point and deployment configuration verified on `10fbfe17e`. The build used the placeholder environment values from CI. |
| Branch contents | Pass | Both groundwork merges and #1050 are in the history. The lockfile, desktop play limit, Hanoi speed check and presentation geometry check match main. |
| Repeatability on the retained arcade entries | Pass | All three scored 200 on 40 perfect runs apiece. `arcade-standard-check` passed 857 checks for Landing Lights, 860 for One Match and 856 for Tight Fit. The corresponding `repeat-check` partitions then passed ten times each. |
| Bottom of the screen outside play | Pass | Repeated the unchanged check in isolation after the ten-player standings miss. Both builds passed all 21 screens. No edit to standings. |
| All-game measurements | Pass | 78 original and 78 final game and size combinations in the quick table. The four initial pairs and eight final pairs are separate. Verified the 312 before-and-after cells, the raw comparisons and the order of all 1,248 visits in the final pairs. |
| Final One Match draw comparison | Pass | 5,925 winning ticks across three sizes, plus 21 samples without input. Matching colour and alpha values. All 36 live visits advanced. |
| Partial One Match redraw | Pass for images, fail for performance | [The experiment](onematch.md#rejected-experiment) preserved every sampled pixel. It slowed the frame and input medians during moves at all three sizes. Discarded. |
| Opaque canvas | Fail | [The extended comparison](practice-start.md#opaque-canvas-comparison) changed images in One Match and Landing Lights. The alternative was slower during desktop Tight Fit play. Discarded. |
| Links and handoff | Pass | The check log, notes and PR use the same 39 games, measurements and approval lines. Checked local paths and headings. |

## GitHub Actions

I checked the annotations for the jobs on [`10fbfe17e`](https://github.com/Joefed98/brain-blitz-duel/commit/10fbfe17e). GitHub recorded ten failures before execution. Each reports “The job was not started because your account is locked due to a billing issue.” The other five jobs were skipped. These are separate from the local results above.

| Job | GitHub outcome |
|---|---|
| `build (production)` | Fail before start |
| `checks (a)` | Fail before start |
| `checks (b)` | Fail before start |
| `checks (c)` | Fail before start |
| `checks (d)` | Fail before start |
| `checks (e)` | Fail before start |
| `checks (f)` | Fail before start |
| `checks (g)` | Fail before start |
| `full (${{ matrix.shard }})` | Skipped |
| `full-suite-passed` | Skipped |
| `github.event_name == 'pull_request' && 'preview version' \|\| 'deploy (workers.dev)'` | Skipped |
| `migrations (guard + local PostgreSQL)` | Fail before start |
| `record-baseline` | Skipped |
| `typecheck (src)` | Fail before start |
| `weekly` | Skipped |
