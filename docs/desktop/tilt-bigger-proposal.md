# Tilt upright and bigger on a computer: proposal (lane F, PR 3d, 1 Dec 2026)

**Status (1 Dec 2026):** Joe chose the full version (band top 130, panels shown and hidden, the Tilt-only 960 px column, the burst clamp), with one change: hud-bands-check keeps its third-of-the-world rule for every game and gets a Tilt-only allowance (step D below). Next: build only after #548 (lane A's header build) merges; Joe will say when. Then the PR shows every changed existing check line as exact before and after, the unchanged-pixels proof and one `arcade-play-check --desktop tilt` run at 896 px. Head: the commit that adds this note on `polish/f-desktop-3d`. Nothing built yet.

Joe (29 and 30 Nov 2026): Tilt stays upright but is drawn bigger on a computer, by trimming the empty table round the disc (the whole maze is always visible, so it is fair), without cutting the disc, rim, gates or anything the player needs, text pops kept visible (so a smaller top band, about 130).

## Measured (CSS px; disc with its rim is 434 world units across, so px = 434 x scale)

| Size | Panels | Today | Band 130 + wider column |
|---|---|---|---|
| 1366x768 | shown | 572 (1.32) | 633 (1.46) |
| 1366x768 | hidden | 397 (0.91) | 633 (1.46) (needs the hidden crop, step B) |
| 1920x1080 | shown | 632 (1.46) | 896 (2.06) (needs the wider column, step C) |
| 1920x1080 | hidden | 562 (1.30) | 896 (2.06) |

Without the wider column the 640 px column caps 1920x1080 at 632 px. At today's 75 band the visible world is 570 units of 820; at 130 it is 515.

## Two things the measurement found

1. **hud-bands-check caps a band's two sides together at a third of the world** (`band.top + band.bottom <= worldH / 3`, 273 units). Tilt's 75 + 175 = 250 passes; 130 + 175 = 305 fails ("leaves more than two thirds of its 820-unit world"). Within the check as it is, the largest top is 98 (disc 597 px at 1366x768, +4%). To use 130 the check's line needs one change (step D).
2. **A draw still reaches 78.8 units from the top** (a stroke of the success burst, hard deal 1 on the sideways tablet, tick 1380), inside a 130 band: hud-bands-check fails ("the band may be at most 78"). The pops' text sits at y 90 to 140 (`TILT_X_TEXT_Y` 140) and stays visible at 130; the burst must be kept inside the visible table (step E).

## The lines, before and after

**A. `src/lib/gameFrame/hudBands.ts` (lane A)**
```diff
-  // Tilt: a marble's success burst flies up to 78.6; the empty table under the disc, 190.2 from the foot.
-  tilt: { top: 75, bottom: 175, stamp: ["tiltRev", 13] },
+  // Tilt: the empty table above the disc (the pops' text strip sits at 90 to 140 and stays in view) and under it, 190.2 from the foot; the burst is kept inside the visible table (arcadeFx inset), also with the panels hidden.
+  tilt: { top: 130, bottom: 175, hidden: true, stamp: ["tiltRev", 13] },
```
```diff
 export interface HudBand {
   ...
+  /** Cut with the panels hidden too (Tilt): the HUD then shows in the corner, never in the world. */
+  hidden?: true;
 }
-export function hudCut(on: boolean, band: HudBand | undefined, worldH = Infinity): { top: number; bottom: number } {
-  if (!on || !band) return { top: 0, bottom: 0 };
+export function hudCut(on: boolean, band: HudBand | undefined, worldH = Infinity, panelsHidden = false): { top: number; bottom: number } {
+  if (!on || !band || (panelsHidden && !band.hidden)) return { top: 0, bottom: 0 };
```

**B. The crop with the panels hidden (the same rule on its three callers)**
```diff
 // src/components/puzzles/ArcadeArenaSlot.tsx:64
-  const { top: crop, bottom: cropB } = hudCut(arenaOn && ARENA_HUD_IN_PANEL && !panelsHidden, hudBand, height);
+  const { top: crop, bottom: cropB } = hudCut(arenaOn && ARENA_HUD_IN_PANEL, hudBand, height, panelsHidden);
 // src/components/puzzles/ArcadeCanvasStage.tsx:370
-          const cut = hudCut(Boolean(arenaRef.current && ARENA_HUD_IN_PANEL) && !arenaPanelsHidden(), hudBandRef.current, worldH);
+          const cut = hudCut(Boolean(arenaRef.current && ARENA_HUD_IN_PANEL), hudBandRef.current, worldH, arenaPanelsHidden());
 // src/lib/gameFrame/arenaHud.ts:40 (lane A)
-    const cut = hudCut(Boolean(onArena && ARENA_HUD_IN_PANEL) && !arenaPanelsHidden(), hudBandRef.current);
+    const cut = hudCut(Boolean(onArena && ARENA_HUD_IN_PANEL), hudBandRef.current, Infinity, arenaPanelsHidden());
```
and the HUD stays out of the world whenever a cut applies, even with the panels hidden (ArcadeCanvasStage.tsx:371):
```diff
-          withHudInWorld(!(arenaRef.current && ARENA_HUD_IN_PANEL) || arenaPanelsHidden(), () => ...
+          withHudInWorld((!(arenaRef.current && ARENA_HUD_IN_PANEL) || arenaPanelsHidden()) && !(cut.top || cut.bottom), () => ...
```
(Today's other banded games are unchanged: their bands have no `hidden`, so with the panels hidden `hudCut` still returns 0 and 0.)

**C. The Tilt-only wider column**
```diff
 // src/lib/duel/desktopModes.ts
-  tilt: { mode: "tall", why: "top-down maze, kept upright at full height" },
+  tilt: { mode: "tall", wideColumn: true, why: "top-down maze, kept upright at full height; its column is 960 px so the disc fills the height" },
 // (+ in DesktopModeInfo:  wideColumn?: boolean;)
 // src/components/duel/PhoneShell.tsx:686 (lane A), after data-desktop-cap
+      data-desktop-column={desktop && gameScreen && modeInfo?.wideColumn ? "" : undefined}
 // src/polish-layout/desktop-layout.css, after the "tall" column rule (max-width 640px)
+  [data-layout="desktop"][data-arcade-play][data-desktop-mode="tall"][data-desktop-column] > [data-shell-column="game"] {
+    max-width: 960px;
+  }
```
Frame time of the 896 px disc is not measured yet: `arcade-play-check --desktop tilt` (once) before the PR.

**D. Check-line proposals (scripts/hud-bands-check.ts); the cap line is now a Tilt-only allowance, not a rule change for all games**
```diff
 // line 80 (the slot's crop line, now with the panels-hidden argument)
-  assert.match(slot, /const \{ top: crop, bottom: cropB \} = hudCut\(arenaOn && ARENA_HUD_IN_PANEL && !panelsHidden, hudBand, height\);/, "the slot crops only on the arena with the HUD in the panel, the panels showing and a band");
+  assert.match(slot, /const \{ top: crop, bottom: cropB \} = hudCut\(arenaOn && ARENA_HUD_IN_PANEL, hudBand, height, panelsHidden\);/, "the slot crops only on the arena with the HUD in the panel and a band, with the panels hidden only for a band that says so");
 // line 90 (ArcadeCanvasStage)
-  assert.match(stage, /const cut = hudCut\(Boolean\(arenaRef\.current && ARENA_HUD_IN_PANEL\) && !arenaPanelsHidden\(\), hudBandRef\.current, worldH\);/, ...
+  assert.match(stage, /const cut = hudCut\(Boolean\(arenaRef\.current && ARENA_HUD_IN_PANEL\), hudBandRef\.current, worldH, arenaPanelsHidden\(\)\);/, ...
 // line 93 (the own-loop stages)
-  assert.match(own, /const cut = hudCut\(Boolean\(onArena && ARENA_HUD_IN_PANEL\) && !arenaPanelsHidden\(\), hudBandRef\.current\);/, ...
+  assert.match(own, /const cut = hudCut\(Boolean\(onArena && ARENA_HUD_IN_PANEL\), hudBandRef\.current, Infinity, arenaPanelsHidden\(\)\);/, ...
 // line 216: the third of the world stays the rule for every game; Tilt alone has an explicit allowance (Joe, 1 Dec 2026)
+  // Changed with Joe's approval, 1 Dec 2026 (Tilt bigger on a computer): the rule stays a third of the world for every game; a game may be listed here with its own, larger combined share, and Tilt alone is (130 + 175 of 820 is 37.2 %).
+  const COMBINED_CAP_EXCEPTIONS: Readonly<Record<string, number>> = { tilt: 0.4 };
-    assert.ok(band.top + (band.bottom ?? 0) <= seen.worldH / 3, `...leaves more than two thirds of its ...`);
+    assert.ok(band.top + (band.bottom ?? 0) <= seen.worldH * (COMBINED_CAP_EXCEPTIONS[type] ?? 1 / 3), `...leaves more of its ... than its allowance`);
+ // and one new assertion: no game other than Tilt is listed in COMBINED_CAP_EXCEPTIONS (Object.keys deepEqual ["tilt"]), so a second exception needs its own approval
 // two assertions added (new lines): hudCut(true, {...band, hidden: true}, 600, true) cuts the band; hudCut(true, band, 600, true) cuts nothing.
```
hudCut's own cap (a third of the world per side) is unchanged; Tilt's sides are 130 and 175 of 820 (273 allowed each).

**E. Keeping the burst inside the visible table** (display only, `src/lib/arcade/arcadeFx.renderer.ts`, not lane A): the success layer already reads the visible inset (`visibleInset`, `withArcadeFxInset`); its particles, rings and pops keep their places today. The change would hold each burst particle's centre at or below `visibleInset.top` (and above the foot inset) while an inset is set. Only a banded arena draw has an inset, so every other draw (phones, tablets, intros, replays, other games, whose draws never enter their bands) is unchanged pixel for pixel; hud-bands-check section 4 then passes at 130. I will show the exact lines in the PR, with the unchanged-pixels proof (arcade-fx-check and skins-default-check).

## Also needed in the PR
Tilt's intro demo, rated play and the Daily are unaffected (the trim is presentation only, desktop arena only). Shots 1366x768 and 1920x1080 (panels shown and hidden, before and after) and 375x667 for the phone; checks by name: hud-bands-check, arena-world-check, desktop-geometry-check, desktop-layout-check, desktop-fairness-check, arcade-fx-check, skins-default-check, tilt checks, `arcade-play-check --desktop tilt`.

## If Joe prefers the smaller step
Top 98 with the check unchanged (steps A, C, E; no step B or D): disc 597 px at 1366x768 (+4%), 896 px at 1920x1080 with the wider column.
