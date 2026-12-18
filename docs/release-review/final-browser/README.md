# Browser decision packet for Joe

**Hold the overnight run.** Integration source [7ccadf390125f0decadb13295aa5f51499896d13](https://github.com/Joefed98/brain-blitz-duel/commit/7ccadf390125f0decadb13295aa5f51499896d13) contains the two visual corrections. The four unified diffs here are review copies only. They replace the earlier phone, helper, Flood, Speed and retired-route proposals. Do not stack the older copies. No change to the desktop performance guard, full-suite workflow, timing or live data.

## Installed

* play9 [standard-live](../preflight/standard-live.diff) was applied as the complete approved unit from 983062f9d997cbbcf5a243eca8b1a49c5fee16da. Reverse applicability verified. At [de55b4f484eac550853808df03725da1120b5754](https://github.com/Joefed98/brain-blitz-duel/commit/de55b4f484eac550853808df03725da1120b5754), the runner passed [1/1 in 341.4 seconds](standard-live.txt) with JOULZ_TIMEOUT_SCALE=2, within the previous 600-second budget. This was a targeted quick-depth invocation before the two visual edits.
* Box Six now attaches the finish edge inside the moving board. Its own accessible banner supplies the outcome instead of two overlapping messages. The largest absolute difference in position or size between outline and board on wins was 63 px at 390×844 and 49 px at 375×667. On timeouts it was 20 px. **All eight after measurements were zero**, including reduced motion.
* Lookout keeps found letters at full opacity with navy ink (20,36,84). Previously they inherited 0.55 opacity and a brown mix. The solved sample includes 35 marked letters and the bonus. No tile or control dimensions changed in CSS.
* Project TypeScript and the production node-server build passed on the corrected source. Joe owns the separate idle Ubuntu desktop test. No device timing pass is inferred.

### Visual review

[All 80 original browser captures](gallery.md) · [grading and outline readings](grades.json) · [prior Forage, Exact, Flood and Speed reference captures](../preflight/README.md#pending-geometry-approval)

|Case|Before|After|
|---|---|---|
|Box Six solve|![before](before/sudoku-390-normal-win.png)|![after](after/sudoku-390-normal-win.png)|
|Box Six timeout with reduced motion|![before](before/sudoku-375-reduce-loss.png)|![after](after/sudoku-375-reduce-loss.png)|
|Lookout solve|![before](before/wordsearch-390-normal-win.png)|![after](after/wordsearch-390-normal-win.png)|

### Finish evidence and limits

The original 13 games include retired Operator. Exact was exercised additionally. Every one had a correct solve and an incorrect timeout under each motion preference at 390×844. The two edited games also ran at 375×667. All **64** after captures agreed with the real grader and board finish state. These are deterministic local component trials. The disposable build mounted PhoneShell, GameLayout and the practice stage. The probe invoked the timeout path with the current draft and zero remaining time, and used half the time remaining for solved grading. It did not wait through whole rounds or persist results.

Box Six, Lookout, Unblock, Number Hunt and Exact used DOM actions or drivers. For the other nine, the shot harness loaded solved or near-solved stage state before real submission and grading. These do not establish end-to-end input coverage. Retired Operator was mounted directly. Lookout used the path checker. The selected Box Six timeout and Lookout victory pairs used fresh pages. Earlier incomplete Lookout attempts and two Number Hunt attempts that assumed consecutive numbers were excluded and rerun with the actual deal. The captures sample 830 ms after grading, or 320 ms for reduced motion. They demonstrate outcomes, not animation duration.

## Approval units and browser gates

**Geometry only.** No rendering change is proposed by any check diff. The before and after visual target for each geometry proposal is identical. The shared zero-size tray exclusion in the phone unit also affects frame measurements. Rerun its consumers together.

* [Speed](speed.diff) covers play1 and play4 mobile geometry. Require the live full-slot surface, correctly placed HUD, artwork and input bounds. Keep fixed-world checks on the archived Tenfall 7 and Bonk 6 paths. The separate proposed command `bun scripts/speed-history-geometry.ts` passed [both archived deals](speed.txt) using the unchanged compressed fixture. Run explicitly alongside the mobile partitions after approval. It is not automatically selected by the suite. The [earlier live proof](../preflight/README.md#pending-geometry-approval) remains separate from desktop timing.
* [Colour Flood](flood.diff) covers play21 answer-board-size-check.ts. Keep the historical square-board comparisons and require all 140 current cells, aspect, positions, clipping and fit on three samples. The [targeted rerun](flood.txt) passed. The normal report prints the historical comparisons. The table below comes from separate DOM measurements. No production sizing adjustment is justified within the current header, facts, score and controls layout. The proposed floor is paired with a maximum-fit check within 0.5 px so an enlarged holder cannot hide an undersized board.

|Phone and stored score|Available holder px|Actual width px|Limit|
|---|---:|---:|---|
|375×667 · 176|319 × 290.609|207.578|height|
|375×667 · 92|319 × 359.609|256.859|height|
|390×844 · 176|334 × 439.609|314|height|
|390×844 · 92|334 × 508.609|334|width|

The available width is the smaller of the holder width and 10/14 of its height. All four measured widths are within 0.02 px of that maximum.

* [Phone counters and frame helper](phone.diff) covers play21 phone-gap-check.ts and the common puzzle-frame-lib.ts. The earlier geometry rehearsal exercised 60 draws. The final stricter [20 targeted draws](phone.txt) passed on Forage, Strikeout, Wordslide, Tilegrid and Exact across 360×780, 375×812, 390×844 and 430×932. The isolated draft initially had a broken comment which was corrected before the final run. Seed 41 expects 0/36 lit, zero words and points for Forage, 0/5 words and 12 strikes left for Strikeout, zero moves, par 6 and 0/5 words for Wordslide, zero words and 0/15 placed for Tilegrid, and zero moves, par 4 and goal 961 for Exact. The usual mirrored board values are still compared where the panel has no independent figure. Review separately because the practice roster changes from retired Cryptogrid and Operator to Forage and Exact. Room and finish evidence does not duplicate every retired phone-gap measurement. Rerun the full phone matrix and frame consumer after approval.

### Performance and finish holds

**[Retired routes](routes.diff) is an experimental unit. Hold installation.** Its first-paint and low-end portions both depend on the new local room helper. It keeps retired renderers available for testing without opening retired practice games. The harness uses generated deals and a local simulated room, not production multiplayer. It runs the same sample durations, throttle and numerical guards. The different route changes workload, so the samples establish coverage of the renderer and controls, not identical performance of the retired practice page.

|Gate|Evidence and decision|
|---|---|
|play3 first-paint-check.ts|[12 findings](first-paint.txt) in the named diagnostic run at 4× CPU slowdown. Ordinary Strikeout practice and room and both retired ordinary rooms passed. Matchmaker shifted from y=178 to 141 after 334 ms in practice and 353 ms in a room. Late standalone Strikeout and historical Cryptogrid and Eagle Eye changed stage or board bounds. Both late Matchmaker runs had two visible frames against three required. The named run exercises more combinations than the default. Default-relevant failures include Matchmaker practice, late Matchmaker practice and late Eagle Eye room. Trace the stage fit, late inset delivery and geometry hold before changing production. The shift is observed, the precise cause is open.|
|play5 arcade-lowend-check.ts|[One failure](low-end.txt). Tilt passed all three normal controls. At 4× slowdown, 390×844, Ball Tracker in a room drew 215 frames at **25.4 fps** versus the 30 fps minimum. Bubble in live practice drew 308 frames at **35.1 fps**. Both cleared 60 measured frames. Preserve both workloads. Recheck the room path on an idle reference host to separate host cost from renderer cost. A live-only substitution would conceal this failure.|
|play21 puzzle-frame-check.ts|[56 fresh-page held-state samples](light.md) repeated the correct verdicts under both motion preferences. Multiple mean-light readings miss the existing targets. The current untouched-board synthetic hook also measures a generic tray and tries to open retired Operator. Keep +12 mean light, +10 glow, +12 win/loss separation, 1 px alignment, visibility, timing and reduced-motion requirements. No replacement diff is offered for approval. The old synthetic proposal remains withdrawn. A paired, pre-verdict hold on identical solved artwork is still needed.|
|play24 arcade-play-desktop-check.ts@1/2|Joe's separate Ubuntu gate. Prior Tenfall 20.2 ms and Bonk 20.1 ms exceeded 18.3 ms here. [Existing baseline helper](../preflight/desktop.sh) pins an earlier source and tests only the pair. Do not treat it as evidence for a later candidate without checking the desktop dependencies.|

While the check changes are pending, the installed mobile Speed, phone-gap, Flood, first-paint and low-end checks still target the previous geometry or retired practice paths. The failures above from isolated proposals are distinct from these known installed incompatibilities. The earlier successful offline lifecycle and Number partition remain [prior evidence](../preflight/README.md), with Integer Pyramid a load-sensitive rerun risk. No additional fixture change is proposed.

### Sequence

1. Review Speed and Flood independently or together. Review the phone unit separately for its roster and shared helper. All four diffs were checked for clean application as a set. No proposed check was installed.
2. Resolve the first-paint and retired performance findings, establish the paired finish measurement, and obtain Joe's desktop result. Preserve all existing thresholds. Further source or check decisions require separate review.
3. Rerun affected checks on installed files before asking the adviser for the overnight decision. No candidate freeze, complete suite, merge, deployment or live database write.

### Supplemental compiler pass

The separate strict [proposed-script import graph](script-types.txt) failed with 18 diagnostics on lines also present verbatim in the installed source. The new standalone Speed script initially passed a possibly undefined executable path. Its final proposed version checks for Chromium explicitly and was rerun successfully. The remaining diagnostics are 15 index-signature accesses, one override modifier and two possible undefined values. The two indexed reads warrant review for empty game selections or absent results. No compiler guard was changed. This graph differs from earlier diagnostic inventories and is separate from the passing project TypeScript check.
