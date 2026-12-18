# Player-facing checks

## Arcade and safe area

[Room samples](screens.jsonl) • [Phone contact sheet](phones.jpg) • [Bonk and Tenfall across devices](sheet.jpg) • [Reproduction](visible.ts.txt)

Chromium rendered all 30 room samples across 14 games. Each had an arena canvas and the centre hit an arena descendant. Visible buttons sampled inside the arena and control groups were enabled and hittable at centre. The six Bonk and Tenfall cases that previously reported no world because of missing CSS dimensions had real canvases on 390×844, 1180×820 and 1440×900. The screenshots establish visible playfields and UI, not every trajectory or input. Hover reached the banked state without player input in these captures. Retain previous scoring, touch and gameplay evidence alongside these samples.

Both failed room/practice partitions reached all 126 screens. Across 21 games at layout heights 848, 896 and 848 the practice and room outputs agreed. All 36 remaining messages concerned Cross, Wavefront and Fission ending at 862 instead of 880 on an 896 px display. Their bottom 34 px are reserved. The old check expects 16 px. Keep the original check red.

Fission separately failed 12 fixed-gap assertions in six states. Both controls remained 207×44 at y 818–862 and passed the existing unique, enabled and hit-target checks. [Prior live touch traces](../recovery-checkpoint/fission.jsonl) recorded press and release in both directions at all three layouts. [Input audit](fission.txt) found no snap, orphan or unexpected movement in the sampled level banks. The test grades archived winning logs and checks movement bounds, not physical iPhone system gestures. [Retro collision measurements](bounds.txt) passed at both phone widths. Orbit camera and Action controls passed. Retain [prior Wavefront projection evidence](../recovery-checkpoint/camera.txt) and the 1,910-target mapping evidence. No finding in these samples requires changing artwork or granting a blanket camera exemption.

## Puzzle controls and stored answers

[Resize traces](resize.jsonl) • [Touch reproduction](touch.ts.txt) • [Easy deal comparison](easy.ts.txt) • [Skid reproduction](ice.ts.txt) • [Counterweight reproduction](nudge.ts.txt)

* A standalone 414×896 → 414×848 resize with insets after the first Colour Flood touch moved the buttons. Both ordinary and reduced-motion runs completed 11 touchscreen actions in the expected order, submitted once and earned 200 through the room grader. No score, input or submission was lost in these samples. This controlled change between actions does not simulate every mid-gesture resize. The original standalone first-paint movement and insufficient Matchmaker samples remain outstanding. Ordinary Flood practice and room passed.
* Counterweight's old HUD-pill selector timed out. A separate current-deal room test tapped an empty notch with no weight selected. The real “Pick a weight first” text was present within both 375×667 and 390×844 screens. Earlier Number input verification proved hanging, moving and returning a weight. The first diagnostic attempted to select an enabled notch before a weight was selected. The real empty-notch tap probe uses screen coordinates.
* Two full Skid checks timed out. The guarded quick check completed with 4,624 passes and the first 60 failures captured. The script caps the failure list at 60. All reported failures compare Normal deals against pre-timing fixtures. Independent comparison of all 40 current Normal seeds found only patternTimingRev changed. Implicit and explicit Normal matched on all seeds. An independent shortest-path search agreed with the minimum. All 40 solution paths replayed to the exit and graded correct. All 50 preserved fixture grade sets matched. This does not exclude unreported differences beyond the cap. No fixture was rewritten.
* The corrupted Block Party bank read is absent. The file, overnight Git object and current Git object all hash to d395c3b9ba20dbe75857941e686ec95e628d16ca with [20,21,27,33] at the affected position. The full level check passed 2,783 assertions and recounted 900 boards. Gravity and Three.js Tilt browser checks passed. The whole 50-entry play21 shard has not been rerun. Use the individual evidence, never a clean shard label.

For reproduction from a checkout with the documented dependencies and Chromium, run the text probes through Bun from the repository root. For example the following writes only local screenshots and logs.

~~~bash
export out="$(mktemp -d)"
for probe in easy ice touch nudge visible; do
  bun - < "docs/release-review/essential/$probe.ts.txt" > "$out/$probe.log" 2>&1 || break
done
~~~
