# Pinball's iPhone 11 edge line (stage 12, 5 Dec 2026)

arcade-fill-check fails Pinball at the iPhone 11 home-screen app size (414 × 896) on main (550677539 and 185dabc48):
"border line along the world's right edge, 7px inside (81% of it)". 390 × 844 passes.

## What the check is reading

The table's own wall, not a seam or a fill. Pinball's world is 390 px wide (`P4_WORLD_W`), drawn 370.97 px wide on
the app screen (21.52 → 392.48). The shooter lane's outer wall is a collision wall at world x 382 (`P4_LANE_OUTER`,
`wall(archRight, [P4_LANE_OUTER, …])` in `pinball4.ts`), drawn as the table's cyan neon rail. On screen it lands at
x 384.9: pixels 384–385 are rgb(156,255,239) and rgb(83,255,228) between dark purple, 7–8 px inside the world's right
edge, so it falls inside the check's 8 px line window. The left wall (world x 10) sits 9.5 px inside and falls outside
it. At 390 × 844 the same rail lands at k ≈ 7.6 too, but the rows two pixels either side read differently there.
Outside the world the screen is #070709 on main: Pinball's sides aren't filled until N1 (#641).

`pinball-right-edge-app.webp`: the app frame with the rail (red) and the world's edge (gold), and the edge enlarged.

## Why no fix in the game

The line is inside the world and is a collision wall: moving or dimming it would change the drawn game (and moving it
would need a new stamp). No fill can touch it. So nothing in the app changes in this PR.

## The check-line change (approved by Joe, 6 Dec 2026; was proposal PR #646)

Only Pinball's right edge, and only the line test's rows within 1.5 px of where the wall is drawn (k 7 and 8 at the app
size); the seam test, rows −2 to 6 (where a real edge line shows) and every other edge and game are unchanged. Passes
3 of 3 on Pinball. Exact lines (`scripts/arcade-fill-check.ts`):

```diff
@@ imports
+import { P4_LANE_OUTER, P4_WORLD_W } from "../src/lib/arcade/pinball4";
@@ after `const BORDER_KEPT = new Set(["snake"]);`
+// Changed with Joe's approval, 6 Dec 2026 (stage 12, Pinball's edge): a table's own collision wall standing inside the 8 px
+// line window is the game, not a frame. Pinball's shooter-lane outer wall is at world x P4_LANE_OUTER (382), 8 world px
+// from its right edge; only that edge's line test skips the rows within 1.5 px of where the wall is drawn. The seam test
+// and every other row and edge are unchanged.
+const WALL_KEPT: Partial<Record<string, { side: "bottom" | "top" | "left" | "right"; inset: number; worldW: number }>> = {
+  pinball: { side: "right", inset: P4_WORLD_W - P4_LANE_OUTER, worldW: P4_WORLD_W },
+};
@@ edgeProblems
-function edgeProblems(p: Pixels, world: Rect, side: "bottom" | "top" | "left" | "right", covered: Rect[], border: boolean): string[] {
+function edgeProblems(p: Pixels, world: Rect, side: "bottom" | "top" | "left" | "right", covered: Rect[], border: boolean, wallAt?: number): string[] {
@@ the line loop
   for (let k = -2; k <= 8; k++) {
+    if (wallAt !== undefined && Math.abs(k - wallAt) <= 1.5) continue;
@@ main
-          if (m.W - w.right > 3) for (const p of edgeProblems(pixels, w, "right", m.covered, border)) mine.push(`${where}: ${p}`);
+          const wall = WALL_KEPT[game];
+          const wallAt = (side: string) => (wall && wall.side === side ? (wall.inset * (w.right - w.left)) / wall.worldW : undefined);
+          if (m.W - w.right > 3) for (const p of edgeProblems(pixels, w, "right", m.covered, border, wallAt("right"))) mine.push(`${where}: ${p}`);
```

Approved by Joe on 6 Dec 2026 exactly as shown; folded into this PR (the marker reads "Changed with Joe's approval, 6 Dec 2026").
