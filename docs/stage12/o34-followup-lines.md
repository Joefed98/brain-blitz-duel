# O3 and O4 follow-up: two check changes found on the merged chain (approved by Joe, 4 Dec 2026)

Re-running O1–O4's lists on the top of the chain (#594 with main, #569, #573 and #586 merged in, 4 Dec 2026) found two failures that O3's and O4's own lists had missed. Neither comes from the merge: play-control-clearance-check fails the same way on #586 as pushed (f399a0ba), and replay-check on #594 before the merge. Both are routine consequences of the new stamps. Proposed in #604 and approved by Joe with every change as proposed: the line below and the four runs (routine consequence of O3's / O4's Overcharge stamps).

## `scripts/play-control-clearance-check.tsx` (O3's orbitRev 18)

orbitRev 18 is orbitRev 17's play with one Overcharge window, so `orbitXpRev(18)` is true: it keeps the expansion's view and the checkpoint corner, as O3's approved orbit-overhaul-check line already says. The line marked "Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)":

```diff
@@ -91 +91,2 @@ for (const { file, row, button, count, width, tall } of arcadeRows) {
-  assert.ok(orbitXpRev(12) && orbitXpRev(13) && orbitXpRev(14) && orbitXpRev(15) && orbitXpRev(16) && orbitXpRev(17) && !orbitXpRev(10) && !orbitXpRev(11) && !orbitXpRev(18) && !orbitXpRev(undefined), "orbit: orbitXpRev is orbitRev 12 to 17 only");
+  // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): orbitRev 18 is orbitRev 17's play with one Overcharge window, so it keeps the checkpoint corner too.
+  assert.ok(orbitXpRev(12) && orbitXpRev(13) && orbitXpRev(14) && orbitXpRev(15) && orbitXpRev(16) && orbitXpRev(17) && orbitXpRev(18) && !orbitXpRev(10) && !orbitXpRev(11) && !orbitXpRev(19) && !orbitXpRev(undefined), "orbit: orbitXpRev is orbitRev 12 to 18 only");
```

## `scripts/fixtures/replay-runs.json` (O4's four other stamps)

replay-check needs one stored run on each stamp rooms deal today. O4's proposal added Mahjong's (for hud-bands-check), but Summit, Thirteen, Bonk and Pull! had none. `bun scripts/replay-fixtures.ts --add=tripeaks,pyramid,whack,clayshoot` appends four runs:

- Summit, tripeaksRev 5: a "great" bot run, 135
- Thirteen, pyramidRev 5: a "great" bot run, 109
- Bonk, whackRev 6: the scripted run, 130
- Pull!, clayRev 12: the scripted run, 127

The 321 runs before compare equal, the `puzzles` section is unchanged, and the file's first 2,604,248 bytes are byte-identical. With them replay-check passes: 325 runs, every one of the 47 replayable games on the stamp rooms deal today.
