# Word, part A: what this branch needs in shared files

From the looks session for Slider (`wordslide`), Strikeout (`strikeout`), Swapword (`swapword`), Interlock (`tilegrid`) and
Forage (`wordhunt`), branch `claude/looks-word-a-dec24`, PR 874. Nothing here is applied on that branch. Each change was tried
in a throwaway copy on the branch as merged on 24 Dec 2026 (foundations `601ba2a35`, batch `096165ac2`); the result is given
under each. No limit moves for any other game.

| # | File | What fails now | Games |
|---|---|---|---|
| 1 | `scripts/phone-gap-check.ts` | 4 lines: thumb reach | Forage |
| 2 | `scripts/puzzle-frame-lib.ts` | the count strip covers `svg, svg` (4 lines in phone-gap-check, 2 in puzzle-frame-check) | Forage |
| 3 | `scripts/puzzle-frame-check.ts` | 10 lines: two a game | all five |
| 4 | `scripts/word-overhaul-check.ts` | 3 lines | the batch's file |

## 1. Forage's plaque, in phone-gap-check

Decided: the plaque stays where the signed picture puts it (`docs/design/signed-dec-2026/wordhunt/look/sheet.png`). Its
distance from the bottom of the screen, measured by the check:

| Phone | Plaque ends above the bottom | Limit now |
|---|---|---|
| 360×780 | 48.5 px | 40 |
| 375×812 | 51.75 px | 40 |
| 390×844 | 55 px | 40 |
| 430×932 | 63.95 px | 40 |

So Forage needs its own figure, **65 px**. `MAX_FOOT` stays 40 for every other game.

After `const MAX_FOOT = 40;`:

```diff
+/** A game whose signed December 2026 picture stands its lowest control higher (Joe, 24 Dec 2026): its own limit, in px. */
+const SIGNED_FOOT: Record<string, { why: string; px: number }> = {
+  wordhunt: { why: "docs/design/signed-dec-2026/wordhunt/look/sheet.png: the plaque stands higher than the old controls", px: 65 },
+};
```

At the thumb-reach line:

```diff
-          if (foot > MAX_FOOT)
+          const maxFoot = SIGNED_FOOT[game]?.px ?? MAX_FOOT;
+          if (foot > maxFoot)
             failures.push(
-              `${where}: the controls end ${foot.toFixed(0)} px above the bottom (at most ${MAX_FOOT}: thumb reach)`,
+              `${where}: the controls end ${foot.toFixed(0)} px above the bottom (at most ${maxFoot}: thumb reach)`,
             );
```

## 2. Forage's leaf sprays, in the count-strip rule

The two `svg`s are the faint leaf sprays in the ground's top corners (`.fg-spray`, `WoodlandGround` in
`src/components/puzzles/ForageLook.tsx`): 92×63 px, 24% strength, hidden from screen readers, no touch. The signed picture draws
them behind the count. They are ground, not board.

In `scripts/puzzle-frame-lib.ts` (`probeFrame`). The figure slot's own rule (`covers`) is unchanged:

```diff
-  const coveredBy = (over: DOMRect | null) =>
+  /** Ground art a signed picture draws behind its count, never a part of the board: Forage's faint leaf sprays. */
+  const GROUND_ART = ".fg-spray";
+  const coveredBy = (over: DOMRect | null, behind = "") =>
     over
       ? leaves
           .filter((el) => {
+            if (behind && el.matches(behind)) return false;
             const r = el.getBoundingClientRect();
```

```diff
-    stripCovers: coveredBy(strip),
+    stripCovers: coveredBy(strip, GROUND_ART),
```

`GROUND_ART` must stay inside `probeFrame`: the function runs in the page. If other games have ground art under their count, add
their class to the same list.

**Result of 1 and 2 together:** phone-gap-check passes for Forage at all four sizes.

## 3. The games' own finish, in puzzle-frame-check

The check plays the shared default finish through its test hook and asks it to light the board itself. Two reasons it can't here:
these games play their own signed finish in a live round, never the default one; and since 15 Dec 2026 the default lights only
the board's edge (`src/polish-layout/puzzle-frame.css`, section 3). What it measures (12 or more wanted):

| Game | "the win lights the board only" | "the win and the loss look alike" |
|---|---|---|
| Slider | 0.0 | 151.6 against 151.6 |
| Strikeout | 0.0 | 83.4 against 83.4 |
| Swapword | 0.0 | 142.9 against 142.9 |
| Interlock | 0.0 | 101.1 against 101.1 |
| Forage | 0.0 | 76.2 against 76.2 |

After `const WIN_LIGHT = 12;`:

```diff
+/** Games that play their own signed finish (their `roundEnd`) in place of the shared default (24 Dec 2026): the default's light
+    on the board is not asked of them. Everything else about it is still checked. */
+const OWN_FINISH: Record<string, string> = {
+  wordslide: "docs/design/signed-dec-2026/wordslide: the finish",
+  strikeout: "docs/design/signed-dec-2026/strikeout: the finish",
+  swapword: "docs/design/signed-dec-2026/swapword: the finish",
+  tilegrid: "docs/design/signed-dec-2026/tilegrid: the finish",
+  wordhunt: "docs/design/signed-dec-2026/wordhunt: the finish",
+};
```

The two lines:

```diff
-        if (lit - before.board < WIN_LIGHT) failures.push(
+        if (!(game in OWN_FINISH) && lit - before.board < WIN_LIGHT) failures.push(
```

```diff
-        if (lit - dimmed < WIN_LIGHT) failures.push(
+        if (!(game in OWN_FINISH) && lit - dimmed < WIN_LIGHT) failures.push(
```

The glow, the size of the effect, reduced motion and "drew nothing" are still checked, and all five pass them. The signed
finishes themselves are proved in a live round by `scripts/shots/word-a/order.ts` (all 12 ends: finish, box, answer reveal).

**Result of 2 and 3 together:** puzzle-frame-check passes for all five games at both sizes. The list may come from the round-end
registry instead of being written out; these five ids are what this branch needs.

## 4. word-overhaul-check (the batch's file)

The approved lines had not reached `claude/gameplay-batch-dec22` at `096165ac2`. As proposed in `docs/batch-health-dec24.md`:

Line 59 (new line):

```diff
+import { pinPreWordRedesign } from "../src/lib/duel/wordRedesign";
```

Line 62 (new line):

```diff
+pinPreWordRedesign(true); // the Word redesign (14 Dec 2026) deals one stamp later still
```

Line 110:

```diff
-  ok(DEAL_LAYERS.map((l) => l.name).slice(-9).join(" ") === "wordOverhaul attentionOverhaul speedOverhaul pyramidPartial ballparkBullseyes topsyLine d3Speed d3Maze wordStar", "the overhaul is the last deal layer"); // Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
+  ok(DEAL_LAYERS.map((l) => l.name).slice(-24).join(" ") === "wordOverhaul attentionOverhaul speedOverhaul pyramidPartial ballparkBullseyes topsyLine d3Speed tenfallAgreed whackAgreed clayAgreed d3Maze wordStar attentionRedesign patternDec14 numberRedesign wordRedesign regionsGiven towerScatter floodWide killerSudoku ringsGears patternDec22 logicDeadline logicDec22", "the overhaul is after every layer before it; only wordStar and wordRedesign after it touch a Word game"); // Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
```

Line 318:

```diff
-  ok(/free`/.test(wh) && /wordHuntFreeMissesOf\(puzzle\)\.base \+ wordHuntFreeMissesOf\(puzzle\)\.perWord \* found\.length/.test(wh), "forage: the miss allowance on screen"); // Changed with Joe's approval, 21 Nov 2026
+  ok(/free`/.test(wh) && /const free = wordHuntFreeMissesOf\(puzzle\);/.test(wh) && /const freeMisses = free\.base \+ free\.perWord \* found\.length;/.test(wh), "forage: the miss allowance on screen"); // Changed with Joe's approval, 21 Nov 2026
```

**Result:** word-overhaul-check: 679 passed, 0 failed.
