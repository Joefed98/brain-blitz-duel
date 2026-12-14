# Check lines the Number redesign needs changed (for Joe's yes first)

**Not applied.** CLAUDE.md: never loosen or delete an assertion; any changed check line (count checks included) goes to
Joe exactly as a diff for his yes first. These are the routine consequences of the redesign's new stamps
(`src/lib/duel/numberRedesign.ts`) and the two retirements: checks written for today's stamps pin new deals to them with
`pinPreNumberRedesign(true)`, as every earlier batch did, and the counts move. No assertion is loosened or deleted.
Until these are applied the checks named below fail on this branch for exactly these reasons.

Each diff is against the branch's base (#729's head, f2d73cc2). `<date>` is the day Joe says yes.

## Exact (exactParRev 1)

### scripts/standard-number-check.ts
Fails today: `Exact slow: got 182, want 179` (the live deal is now on the par stamp: 150 + 30 × 18 ÷ 45 … + 20).

```diff
@@ imports
+import { pinPreNumberRedesign } from "../src/lib/duel/numberRedesign"; // Changed with Joe's approval, <date>
@@ after pinPreBallparkBullseyes(true);
+pinPreNumberRedesign(true); // Changed with Joe's approval, <date> (routine consequence of the Number redesign's stamps)
```

### scripts/number-depth-check.ts
Fails today: `Exact: the elegance bonus is explained` (the live help names the par bonus).

```diff
@@ imports
+import { pinPreNumberRedesign } from "../src/lib/duel/numberRedesign";
@@ after pinPreNumberOverhaul(true);
+// Changed with Joe's approval, <date> (routine consequence of the Number redesign): its stamps are proved by
+// number-redesign-check; this check deals the depth stamps before them.
+pinPreNumberRedesign(true);
```

### scripts/partial-credit-check.ts
Fails today: `target 6100 … 6135: pinned deal matches main's` (six deals now carry exactParRev and par).

```diff
@@ imports
+import { pinPreNumberRedesign } from "../src/lib/duel/numberRedesign";
@@ after pinPreLogicOverhaul1(true);
+// Changed with Joe's approval, <date> (routine consequence of the Number redesign): deals as before exactParRev 1.
+pinPreNumberRedesign(true);
```

### scripts/deal-identity-check.ts and scripts/deal-identity-lib.ts
A new layer and a new era switch, appended last.

```diff
@@ scripts/deal-identity-check.ts, the layers in their order
-… topsyLine d3Speed d3Maze wordStar", "the layers in their order");
+… topsyLine d3Speed d3Maze wordStar numberRedesign", "the layers in their order"); // Changed with Joe's approval, <date> (the Number redesign's layer, last)
@@ scripts/deal-identity-check.ts, the era switches' count
-(the current count)
+(the current count + 1): preNumberRedesign, appended
@@ scripts/deal-identity-lib.ts POST_RECORDING_PINS
-… "clayPreOvercharge", "whackPreOvercharge"];
+… "clayPreOvercharge", "whackPreOvercharge", "preNumberRedesign"]; // Changed with Joe's approval, <date> (the Number redesign, appended)
```

## Ballpark (ballparkRev 1)

### scripts/number-ballpark-bulls-check.ts
Fails today (5 of 19): its "live" deal is now on ballparkRev 1 (the wider bands), not the bullseyes stamp it proves.
With this one pin it passes 19 of 19 (run on a scratch copy, 14 Dec 2026).

```diff
@@ imports
+import { pinPreNumberRedesign } from "../src/lib/duel/numberRedesign"; // Changed with Joe's approval, <date>
+pinPreNumberRedesign(true); // (routine consequence of the Number redesign: this check proves the bullseyes stamp)
```

### scripts/number-levels-ladder-check.ts: a finding, not a routine pin (Joe's call)
Fails today (1 of 89): `numline: the elite reaches 200 on Easy at least as often as on Normal (90 % ≥ 92 %)`. The wider
bands (full credit within 3 %, bullseye 1.5 %) lift Normal's elite a little more than Easy's. Sessions don't decide
difficulty, so this is left to Joe: pin the check to today's stamps, or retune Easy's Ballpark. A trial run with
`pinPreNumberRedesign(true)` on a scratch copy gave unrelated failures in other games (measure, checkout), so that pin
is **not** proposed until it is understood.
