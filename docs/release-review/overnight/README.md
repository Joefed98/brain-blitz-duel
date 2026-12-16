# Overnight browser readiness • geometry batch

**Implementation** `c6dff0c764afd488b29c560fc6bb427e1d60fe67` on `codex/consolidated-release-dec15`. This is a verification checkpoint. No release freeze, merge, full-suite run or deployment.

[Clean Ubuntu commands and recovery](ubuntu.md) · [Finish gallery](gallery.md) · [Paired measurements](pairs.md) · [Prior evidence](../final-browser/README.md)

## Installed changes

The three exact approvals from `90fb6a45591cbe8650bf69f31b53d6dd34aa978e` were applied together at `b3f38a428fac90252dd3c3075181c1cc5a0618ab`. Reverse applicability was checked. No part of routes.diff was installed. Matchmaker's board registration correction is the only production edit in this batch.

|Gate|Verification|
|---|---|
|[Speed](../final-browser/speed.diff), play1 and play4|[Both mobile games](mobile.txt) passed live input, timer, movement and geometry. Tenfall 20.4 ms, Bonk 19.6 ms against the mobile baseline rules. Peak 4,042 MB and zero restarts. [Separate historical script](history.txt) passed Tenfall 7 and Bonk 6. Run it explicitly with `bun scripts/speed-history-geometry.ts`. The 41-shard planner does not schedule this standalone script.|
|[Phone gap and shared helper](../final-browser/phone.diff), play21|[60/60 draws](phone.txt) across 15 games and four sizes. The second helper consumer, puzzle-frame-check.ts, is assessed separately below.|
|[Colour Flood](../final-browser/flood.diff), play21|[Passed](flood.txt) at 375×667 and 390×844 for scores 176 and 92, including history, current 10×14 cell positioning, visibility and maximum fit. Other games use unchanged answer-size logic.|
|[Attention](attention.txt)|48/48 old deals and 3,426/3,426 grades matched, with the current revision 5 preview and gold-window proof.|
|Compiler and production bundle|Project TypeScript and the node-server production build both passed.|

## Joe's laptop desktop result

**Pass for the two tested games on that laptop.** Joe ran implementation `875354cf1f3009d59964a82bcd558f64f54923a5` after a complete WSL restart in a fresh isolated clone. At 1440×900 and 1920×1080, Tenfall and Bonk each recorded 16.7 ms against 18.3 ms. Peak server memory was 4,130 MB with zero restarts. The earlier Vite segmentation fault and a corrupt Git object in the old repository remain separate observations. Neither establishes the other's cause.

The pair result carries forward as the desktop baseline. Comparison against the implementation above found unchanged Tenfall and Bonk game code, desktop wrapper, desktop timing function, thresholds, restart policy, package manifest and lockfile. The shared arcade-play script changed its **mobile** geometry proof and now guards its CLI entry with import.meta.main. The desktop wrapper still spawns that script directly. Changes to other puzzles can affect shared bundle load. Joe's result is not a fresh benchmark of the later SHA or the whole play24 partition. Retain the scheduled desktop run. No reason to repeat the isolated pair now unless its dependencies or startup path change.

## Matchmaker and late viewport

The original revision 5 lattice used provisional dimensions until useLayoutEffect measured the arena. The frame saw room for a figure slot and translated the board +34 px. The measured placement used −3 px. [Before](before.txt), practice and room both moved from y=178 to y=141 at the same 390×612 size. Registering the arena only once fit exists prevents the provisional placement. No board dimensions, start clock, game rules, input, preview duration or global geometry hold changed. The pre-measurement board remains rendered.

[First isolated edit rehearsal](fix1.txt) passed ordinary practice and rooms. Late-start failures under load included too few visible frames. In one pre-fix diagnostic, the first recorded height was 896, the next at 681 ms was still 896, and 848 appeared at 1,203 ms. That missed the unchanged 1,200 ms window. The current hold is capped at 400 ms. No extra wait or frame tolerance was added. This is distinct from the measured 37 px placement error.

The [installed joint rerun](installed.txt) ran alone after the build. Eleven findings include short samples, geometry arriving outside the observation window and actual visible changes. In late Matchmaker practice the stage fell from 714 to 666 px high and the board from 660 to 612 px with their top positions unchanged. Strikeout also changed in multiple steps. The old 37 px translation did not recur in the recorded cases. Zero or one visible frame is insufficient to establish stability.

The [installed Matchmaker-only repeat](isolated.txt) passed the ordinary room with five visible frames. Ordinary practice and both late cases each recorded just two visible frames against three required. Keep this gate open. The placement correction is supported by the ordinary isolated rehearsal and the room result. There is no complete installed first-paint pass.

The late test requests safe-area insets and viewport resize via two browser operations at the first stage frame. If delivery spans the 400 ms hold, partially settled geometry can become visible. Some traces show the 48 px viewport reduction separately from the inset change. This is a real observation in the emulation. Reproduction on an actual reopened iPhone home-screen app is unconfirmed. Record real device or independent host timing before changing a shared hold, adding delays or altering gameplay. The named selection includes extra room and late Strikeout cases outside the proposed defaults.


## Finish findings

The 13 original games plus Exact each submitted a valid solve and an unfinished timeout at 390×844 in both motion modes. Box Six repeated at 375×667. All 60 outcomes matched the grader. The [90 screenshots](gallery.md) include 30 pre-verdict captures. These are local component trials using the integrated stages, real grades and the same seeded-state limitations described in the [preceding packet](../final-browser/README.md#finish-evidence-and-limits). The probe does not certify every input path or server round trip.

**Box Six needs no further wording edit.** The earlier 830 ms shot fell inside the 700–950 ms fade. Both settled wins had opacity 1 and the text “Solved” and “all 13 cages add up”. Reduced motion used no banner animation. The four timeouts showed “Out of time” with the supporting line. The edge offset remained zero in all eight finish cases.

|390×844 normal|375×667 reduced|
|---|---|
|![Settled win](finishes/sudoku-390-normal-win.png)|![Reduced win](finishes/sudoku-375-reduce-win.png)|

**play21 is red.** The [installed default](frame.txt) timed out after 30 s at the practice Play locator. The error does not print the game name. The default still includes retired Operator, which has no current practice entry. The [independent live selection](liveframe.txt) used the same check and helper in the disposable copy with Exact in place of Operator, without editing the assertions. All 13 ran. It reported **40 findings** plus repeated ResizeObserver warnings. The warnings remain unattributed.

|Count|Interpretation and next decision|
|---:|---|
|10 interior, 7 glow, 5 separation|Measured failures. Reproduce on the actual custom finish before judging visibility. The paired shots do not support a blanket relaxation.|
|9 absent generic markers|Kakuro, Integer Pyramid and Exact each missed three generic effect-marker assertions. Verify their own held visuals and timing independently before any replacement.|
|3 zero-width clips|Lookout, Strikeout and Wordslide had no measurable generic tray for the clip. The installed helper removes empty rectangles from the centring group. The finish sampler still reads a zero-width rectangle directly. Use visible artwork with explicit positive bounds in a future proposal.|
|2 alignment|Box Six and Unblock each reported a 10 px difference relative to the outer tray. The Box Six edge matches its actual board at 0 px. Keep Unblock open until matched to its own artwork.|
|4 centring|Strikeout gaps 34/23 and 37/28. Wordslide 33/23 and 69/59. These differences exceed the tighter 8 px frame allowance even though the separate 24 px phone check passes. Inspect the visible artwork and reserved padding before changing expectations.|

Reproduce the independent selection with `bun scripts/puzzle-frame-check.ts sudoku tents kakuro numpyramid target wordsearch strikeout wordslide maze flow nonogram unblock numhunt --report`. This additional run does not clear the default route. No existing frame assertion edit is ready or installed.

The live redesigns use individual finishes, sometimes darkening the board behind the verdict. An untouched-board hook, a hidden tray or a missing generic effect marker can fail to describe the actual finish. The paired measurements also show real shortfalls against generic brightness targets. This remains a visual acceptance risk. No pass is inferred from the correct grades. Keep the current +12 interior, +10 glow, +12 separation, 1 px alignment, visibility, duration and reduced-motion guards. No proposal to replace them with marker presence or changed pixels.

## Joe's decisions on retired games

**Hold the original routes.diff.** Two narrower, independently applicable proposals follow. Neither changes the live catalogue, score, reachability of stored history or performance limits. Both change which tests run automatically. Approval must include that scheduling decision. No automatic skip is installed.

1. [First paint](first-paint.diff), play3. Replace inaccessible Cryptogrid and Eagle Eye practice starts with live Strikeout and Matchmaker. Keep retired rooms available through `bun scripts/first-paint-check.ts codeword symscan --verbose`. This runs both ordinary and late room variants. Live default counts stay at 18 practice, 4 room, 7 late practice and 2 late room visits. A historical room does not replicate retired practice navigation. The previous [room results](../final-browser/first-paint.txt) show clear ordinary starts and late movements. A repeat on Eagle Eye passed both under one trace. Preserve both outcomes.
2. [Low-end](low-end.diff), play5. Keep the five active trials at 4× and all three Tilt controls. Retain Ball Tracker's canvas source check and a named room benchmark using `bun scripts/arcade-lowend-check.ts balltrack`. If approved, run it alongside future changes to shared canvas performance or that renderer and record it separately from the active suite. The guard still requires 30 fps and 60 measured frames. The new roster fails if a selected live game becomes retired, Ball Tracker is reactivated or a named selection is unknown. The diagnostic uses the same instrumented measurement with a local simulated historical room entry. This differs from active practice overhead.

The installed practice launch is obsolete. The [previous 25.4 fps](../final-browser/low-end.txt) and [repeat 22.8 fps over 194 frames](history-perf.txt) are real historical performance misses on this host, independent of the navigation failure. Bubble passed at 35.1 fps in the earlier trial. It cannot stand as proof of Ball Tracker performance. The named historical trial still returns failure below the floor. No renderer adjustment is proposed. Preserve the original diagnostic results. The two new diffs were checked for clean application. Evidence for the historical and active paths comes from isolated trials, not an installed full-roster pass.

## What can proceed independently

* A historical-only profiling investigation, the separate non-browser measurements and evidence analysis can run in parallel once this exact source is selected. They do not change any browser output. If the old launch paths are retained for the initial night, play3 and play5 are expected failures. The rest of the run still has value, but the whole report cannot be marked passed.
* A check-only roster or harness approval after the run calls for rerunning the affected entries and their shared consumers on the new SHA. Preserve the original report. A frame-only harness change requires play21 frame and phone measurements where the helper changed. First-paint changes require play3. Changes to shared arcade measurement require play5 plus any other importing check. A Matchmaker-only production correction calls for affected Attention practice, room, demo, replay and geometry checks. A shared layout, rendering, timing, generation, dependency or workflow change with unbounded impact needs fresh broad verification and another full-run decision.
* The dry run on the geometry checkpoint enumerated 41 browser shards, 304 entries and one job. Subsequent changes here are confined to Matchmaker and documentation. The recovery helper keeps each invocation in a separate output directory. Run its plan on the exact chosen commit before beginning. A subset never substitutes for a clean full result.

## Earliest practical run

For an **initial diagnostic overnight run**, the implementation SHA at the top is usable if Joe and his adviser explicitly accept an expected red report. Do not treat it as clean release verification. The most efficient route to a single clean run is to decide the roster changes and settle the shared-frame acceptance criteria first. The three predictable gates are play3 first-paint, play5 low-end and play21 puzzle-frame. A separate historical profiler need not delay other shards. The late home-screen behaviour and unresolved finish/word centring decisions carry a higher risk because a subsequent shared production fix may affect many shards. No new desktop failure is assumed. There is no evidence yet for a guaranteed clean overnight candidate.
