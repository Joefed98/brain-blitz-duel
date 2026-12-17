# Speed · final visual review for #734

**Awaiting Joe’s visual approval.** The sheets show the signed-off #718 reference, the previous draft at `e09e84afa` and this revision, from left to right. Open the original images at full size to inspect the edges. When #718 only supplied a tall finish, its column is labelled 390×844 and fitted proportionally. Some rows reuse the nearest reference, including the normal Ascend board for each timer sample and the Pull! timeout for partial and empty runs.

| Game | 390×844 | 375×667 | Short playback in sequence |
| --- | --- | --- | --- |
| Flash | [Compare](flash-390.jpg) | [Compare](flash-375.jpg) | [Three hits, false start, all missed](flash.mp4) |
| Ascend | [Compare](ascend-390.jpg) | [Compare](ascend-375.jpg) | [Countdown and reset](perimeter.mp4) · [Ignition and timeout](ascend.mp4) |
| Don’t Break the Chain | [Compare](chain-390.jpg) | [Compare](chain-375.jpg) | [Unbroken, then a broken chain](chain.mp4) |
| Bonk | [Compare](bonk-390.jpg) | [Compare](bonk-375.jpg) | [Crown and hedgehog](bonk.mp4) |
| Tenfall | [Compare](tenfall-390.jpg) | [Compare](tenfall-375.jpg) | [Final target and shortfall](tenfall.mp4) |
| Pull! | [Compare](pull-390.jpg) | [Compare](pull-375.jpg) | [Clean sweep, eight hits, zero hits](pull.mp4) |

## What to look for

- Flash keeps the existing bolt and reaction times, false-start margin and red no-hit finish. The controlled run uses three 210 ms hits or a tap 185 ms early. The larger Average and Golds counters occupy the same 36 px line as before.
- Ascend draws one rounded orange path in board pixels. The starting point stays at top centre. The moving end retreats along the perimeter. Normal samples show 0, 3.75, 7.5, 11.25, 14.9 and 15 seconds. A new path on each shuffle prevents interpolation across reset. Easy has no timer. Normal, Hard and Expert use 15, 10 and 8 seconds respectively. The ring ends when there is no further layout. The count never supplies the next number. The completed Easy board lights in order without a lingering combo callout. On Normal, the fourth number, 28, is singled out only after timeout. The clock supplies a fallback if the frame’s loss animation is skipped.
- Chain uses the same enamel, rim and highlights in the sequence and on the board. The reversal has gold left arrows and a direction label. Unbroken occupies the counter line above the gold chain. The failure strip shows where and why the run ended.
- Bonk’s crown and hedgehog were already present during the first second. The previous banner continued asking for taps. It now uses the same space for Crowned, Ouch! after a hedgehog hit, or Time’s up. The recorded loss has no taps, so it makes no false claim of a hedgehog hit.
- Tenfall shows a burst and Every target hit when the final total is 87. An unfinished 21 against 25 shows 4 short before the targets tally. The clearance glow stays at the real removal boundary.
- Pull! has a visible grass gap behind the box, a shaded side, a contact shadow and a cast shadow. All 25 clays with no bird hit earn Clean sweep. Ordinary and empty finishes show Time’s up before the shot map and tally. Reload prompts stop at the finish. The zero tally fits the compact phone.

## Scope of verification

These are Chromium Practice captures with the real components, controlled clocks, scripted browser inputs and a delayed grading response to keep the end states available. The 390×844 clips sample runtime frames, without audio. Each finish is about two seconds. Capture cadence varies under load. The perimeter clip compresses the 15-second interval to about five seconds and holds the endpoints. Arcade simulation steps are accelerated before the finish, so the independently refreshed header score can trail the board. The authoritative scores below come from grading the submitted answers. The clips end before the subsequent result page.

- The browser probe checked all four Ascend levels at both sizes with standard and reduced motion. The path length, first disc after each sampled change and disappearance of the ring on the final layout matched the deal. A separate timeout probe saw no marked disc at 59,999 ms, then only 28 after the 60,000 ms deadline at both sizes with both motion settings.
- Grading the arcade pointer runs on both builds at both sizes gave Bonk 200 and 0, Tenfall 200 and 12, and Pull! 178, 47 and 0. None was flagged. This pass did not repeat the [earlier local room storage and reveal exercise](../README.md).
- TypeScript and the staged diff check passed. The independent Ascend check passed 80 deals, 320 replay and grade comparisons and four client solves. Speed review passed the Flash windows including Expert seed 5, Chain clock and lock cases, 6,848 reachable Tenfall tile IDs and Bonk centres. The redesign checks passed 294/294, the ladder 27/27 and the game guide 366/366. Tap-log checks passed 36 historical grades, 36 reveals and 381 tampering cases.
- A separate compatibility probe accepted the three current puzzle presentations and rejected their pre-redesign equivalents. Current arcade demos graded 200, 200 and 178. Historical Bonk, Tenfall and Pull! recordings graded 200, 186 and 200 and stayed out of current intros. No recordings were installed.

## Still open

The shared intro tray caps stills at scale 1 and controls the unused space around examples. That frame remains with Merge Captain. No shared layout, generation, scoring, competitive timing, input rules, existing checks, historical fixtures or lockfile changed. Bang On stays retired.

[Four exact check proposals](checks.md) remain separate and unapplied. No full laptop suite, merge or deployment. This is a visual review, pending approval before handover.
