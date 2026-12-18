# Pending check changes for #738

All changes below await separate approval. Each minus line matches the current source at the indicated line. The plus lines are proposals. The historical pins, live stamp updates and Moon Climb adapter can be reviewed independently.

The fixed-aspect check at arcade-play-check.ts line 699 has no proposed edit. The [unchanged wording and source checks](checks.md#remaining-dependencies) still have no proposed edit. The older report's revision 7 proposals are superseded here. The old comments in the diffs refer to earlier approvals only.

## Historical pins

Use the previous Roofbound generator for historical deal membership and recorded score comparisons. The ladder check runs in its own process. The overhaul pin covers only the historical draws.

**scripts/flip-ladder-check.ts L47**

```diff
-import { DEAL_PINS } from "../src/lib/duel/dealEra";
+import { DEAL_PINS, setDealPin } from "../src/lib/duel/dealEra";
+setDealPin("flipPreCorridor", true);
```

**scripts/flip-overhaul-check.ts L103**

```diff
-    const p = generatePuzzle("flip" as any) as any;
+    const { setDealPin } = await import("../src/lib/duel/dealEra");
+    const prior = setDealPin("flipPreCorridor", true);
+    const p = (() => {
+      try { return generatePuzzle("flip" as any) as any; }
+      finally { setDealPin("flipPreCorridor", prior); }
+    })();
```

## High Rise

New rooms deal revision 14. Keep the level test, every historical comparison and the original scoring assertions.

**scripts/skyline-ladder-check.ts L80**

```diff
-    ok(loose(p).skylineRev === SKYLINE_REV_FLOORS + 1 && puzzleLevel(p) === level, `${level}: the deal is skylineRev 13${level === "normal" ? "" : ` stamped "${level}"`}`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+    ok(loose(p).skylineRev === SKYLINE_REV_FLOORS + 2 && puzzleLevel(p) === level, `${level}: the deal is skylineRev 14${level === "normal" ? "" : ` stamped "${level}"`}`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-levels-check.ts L106**

```diff
-    ok(puzzleLevel(p) === level && p.type === "skyline" && p.skylineRev === SKYLINE_REV_FLOORS + 1, `${level}: the deal stamps level "${level}" on skylineRev 13`); // Changed with Joe's approval, 23 Nov 2026 (D5's skylineRev 12); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+    ok(puzzleLevel(p) === level && p.type === "skyline" && p.skylineRev === SKYLINE_REV_FLOORS + 2, `${level}: the deal stamps level "${level}" on skylineRev 14`); // Changed with Joe's approval, 23 Nov 2026 (D5's skylineRev 12); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-overhaul-check.ts L188**

```diff
-ok(generateSkyline().skylineRev === SKYLINE_REV_FLOORS + 1 && SKYLINE_REV_FLOORS === 12, "rooms deal skylineRev 13"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(generateSkyline().skylineRev === SKYLINE_REV_FLOORS + 2 && SKYLINE_REV_FLOORS === 12, "rooms deal skylineRev 14"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-overhaul-check.ts L189**

```diff
-ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 1 && (LIVE_BANDS.skyline as { std?: { rev: number } }).std?.rev === SKYLINE_REV_FLOORS + 1, "LIVE_BANDS lists skylineRev 13 with its spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 2 && (LIVE_BANDS.skyline as { std?: { rev: number } }).std?.rev === SKYLINE_REV_FLOORS + 2, "LIVE_BANDS lists skylineRev 14 with its spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-overhaul-check.ts L190**

```diff
-ok(ARCADE_STANDARD.skyline.spec.rev === 13 && SKYLINE_STD_SPEC_V12.rev === 12, "the standard's spec is the dealt stamp's, skylineRev 13's (skylineRev 12's kept)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(ARCADE_STANDARD.skyline.spec.rev === 14 && SKYLINE_STD_SPEC_V12.rev === 12, "the standard's spec is the dealt stamp's, skylineRev 14's (skylineRev 12's kept)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-rev12-check.ts L40**

```diff
-  SKYLINE_STD_SPEC_V13, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  SKYLINE_STD_SPEC_V14, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-rev12-check.ts L122**

```diff
-      const want = { ...asRev(recorded, SKYLINE_REV_FLOORS + 1), seed: skylineDealSeedV12(level, loose(recorded).seed) };
+      const want = { ...asRev(recorded, SKYLINE_REV_FLOORS + 2), seed: skylineDealSeedV12(level, loose(recorded).seed) };
```

**scripts/skyline-rev12-check.ts L131**

```diff
-    ok(same === 6, `${level}: ${same} of 6 deals are skylineRev 13 on the proved deal's seed for the room seed skylineRev 11 dealt${level === "normal" ? "" : " (the level stamped)"}`);
+    ok(same === 6, `${level}: ${same} of 6 deals are skylineRev 14 on the proved deal's seed for the room seed skylineRev 11 dealt${level === "normal" ? "" : " (the level stamped)"}`);
```

**scripts/skyline-rev12-check.ts L140**

```diff
-  ok(loose(dealAt("skyline", "normal", 0)).skylineRev === SKYLINE_REV_FLOORS + 1, "the pins restore: the live deal is skylineRev 13"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  ok(loose(dealAt("skyline", "normal", 0)).skylineRev === SKYLINE_REV_FLOORS + 2, "the pins restore: the live deal is skylineRev 14"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-rev12-check.ts L226**

```diff
-  ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 1 && LIVE_BANDS.skyline.curve === SKYLINE_V12_BAND_CURVE && (LIVE_BANDS.skyline as { std?: unknown }).std === SKYLINE_STD_SPEC_V13, "LIVE_BANDS lists skylineRev 13, skylineRev 12's curve and skylineRev 13's spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 2 && LIVE_BANDS.skyline.curve === SKYLINE_V12_BAND_CURVE && (LIVE_BANDS.skyline as { std?: unknown }).std === SKYLINE_STD_SPEC_V14, "LIVE_BANDS lists skylineRev 14, skylineRev 12's curve and skylineRev 14's spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-rev12-check.ts L228**

```diff
-  ok(ARCADE_STANDARD.skyline.spec === SKYLINE_STD_SPEC_V13, "the standard's spec is the dealt stamp's, skylineRev 13's"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  ok(ARCADE_STANDARD.skyline.spec === SKYLINE_STD_SPEC_V14, "the standard's spec is the dealt stamp's, skylineRev 14's"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-rev12-check.ts L247**

```diff
-ok(/skylineRev=13\b/.test(PRACTICE_STAMPS["skyline"] ?? ""), `PRACTICE_STAMPS reads skylineRev=13, the dealt stamp (${PRACTICE_STAMPS["skyline"]})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(/skylineRev=14\b/.test(PRACTICE_STAMPS["skyline"] ?? ""), `PRACTICE_STAMPS reads skylineRev=14, the dealt stamp (${PRACTICE_STAMPS["skyline"]})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-standard-check.ts L126**

```diff
-ok(dealt.skylineRev === SKYLINE_REV_STD + 4, `rooms deal skylineRev 13, skylineRev 9's play with lives (${dealt.skylineRev})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(dealt.skylineRev === SKYLINE_REV_STD + 5, `rooms deal skylineRev 14, skylineRev 9's play with lives (${dealt.skylineRev})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/arcade-standard-check.ts L72**

```diff
-  { type: "skyline", field: "skylineRev", rev: 13, batch: "B" }, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  { type: "skyline", field: "skylineRev", rev: 14, batch: "B" }, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

## Moon Climb

The live stamp, practice signature, demo gate and spec move to revision 8. Keep the earlier stamp, curve and score part comparisons.

**scripts/ricochet-mid-check.ts L41**

```diff
-  MOON_MID_STD_SPEC, MOON_OC_REV, MOON_OC_STD_SPEC, MOON_REV, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): MOON_OC_REV, MOON_OC_STD_SPEC
+  MOON_MID_STD_SPEC, MOON_OC_REV, MOON_OC_STD_SPEC, MOON_GESTURE_STD_SPEC, MOON_REV, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): MOON_OC_REV, MOON_OC_STD_SPEC
```

**scripts/ricochet-mid-check.ts L166**

```diff
-  ok(MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === MOON_OC_REV, "2a: rooms deal ricoRev 6 (ricoRev 5's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === 8, "2a: rooms deal ricoRev 8 (gesture-proved towers with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

**scripts/ricochet-mid-check.ts L180**

```diff
-  ok(activeDealPins().length === 0 && generateRicochet().ricoRev === MOON_OC_REV, "2f: the pins restored, ricoRev 6 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(activeDealPins().length === 0 && generateRicochet().ricoRev === 8, "2f: the pins restored, ricoRev 8 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

**scripts/ricochet-mid-check.ts L184**

```diff
-  ok(LIVE_BANDS.ricochet!.rev === MOON_OC_REV && LIVE_BANDS.ricochet!.std === MOON_OC_STD_SPEC && json(MOON_OC_STD_SPEC.parts) === json(MOON_MID_STD_SPEC.parts) && LIVE_BANDS.ricochet!.curve === MOON_V5_BAND_CURVE, "2i: the live bands carry ricoRev 6's spec (ricoRev 5's parts) and ricoRev 5's curve");
+  ok(LIVE_BANDS.ricochet!.rev === 8 && LIVE_BANDS.ricochet!.std === MOON_GESTURE_STD_SPEC && MOON_GESTURE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts && json(MOON_OC_STD_SPEC.parts) === json(MOON_MID_STD_SPEC.parts) && LIVE_BANDS.ricochet!.curve === MOON_V5_BAND_CURVE, "2i: the live bands carry ricoRev 8's spec (ricoRev 5's parts) and ricoRev 5's curve");
```

**scripts/ricochet-mid-check.ts L185**

```diff
-  ok(ARCADE_STANDARD.ricochet!.spec === MOON_OC_STD_SPEC, "2j: the standard's spec is ricoRev 6's");
+  ok(ARCADE_STANDARD.ricochet!.spec === MOON_GESTURE_STD_SPEC && MOON_GESTURE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts, "2j: the standard's spec is ricoRev 8's");
```

**scripts/ricochet-mid-check.ts L186**

```diff
-  ok(/"ricochet": "[^"]*ricoRev=6/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "2k: the practice stamps carry ricoRev=6");
+  ok(/"ricochet": "[^"]*ricoRev=8/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "2k: the practice stamps carry ricoRev=8");
```

**scripts/ricochet-mid-check.ts L187**

```diff
-  ok(ACTION_DEMO_REVS.ricochet === MOON_MID_REV, "2l: the intro demo's stamp is ricoRev 5 (a ricoRev 4 demo stays stopped until one is recorded)");
+  ok(ACTION_DEMO_REVS.ricochet === 8, "2l: the intro demo's stamp is ricoRev 8 (a ricoRev 4 demo stays stopped until one is recorded)");
```

**scripts/ricochet-overhaul-check.ts L47**

```diff
-  MOON_BIG_BODY, MOON_BIG_HH, MOON_BIG_HW, MOON_BIG_REV, MOON_BIG_STD_SPEC, MOON_MID_BODY, MOON_MID_HH, MOON_MID_HW, MOON_MID_REV, MOON_MID_STD_SPEC, MOON_OC_REV, MOON_OC_STD_SPEC, MOON_LEDGE_HW, /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): MOON_OC_REV, MOON_OC_STD_SPEC */ MOON_SKY_R, MOON_STD_SPEC, MODE_FLIGHT, NINJA_BODY,
+  MOON_BIG_BODY, MOON_BIG_HH, MOON_BIG_HW, MOON_BIG_REV, MOON_BIG_STD_SPEC, MOON_MID_BODY, MOON_MID_HH, MOON_MID_HW, MOON_MID_REV, MOON_MID_STD_SPEC, MOON_OC_REV, MOON_OC_STD_SPEC, MOON_GESTURE_STD_SPEC, MOON_LEDGE_HW, /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): MOON_OC_REV, MOON_OC_STD_SPEC */ MOON_SKY_R, MOON_STD_SPEC, MODE_FLIGHT, NINJA_BODY,
```

**scripts/ricochet-overhaul-check.ts L389**

```diff
-  ok(MOON_BIG_REV === 4 && MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === MOON_OC_REV, "ricoRev 4 b: rooms deal ricoRev 6 (Overcharge on ricoRev 5's 30 × 60 ninja, 22 Nov 2026)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(MOON_BIG_REV === 4 && MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === 8, "ricoRev 4 b: rooms deal ricoRev 8 (gesture-proved towers with the vine controls)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

**scripts/ricochet-overhaul-check.ts L398**

```diff
-  ok(LIVE_BANDS.ricochet!.rev === MOON_OC_REV && LIVE_BANDS.ricochet!.std === MOON_OC_STD_SPEC && JSON.stringify(MOON_OC_STD_SPEC.parts) === JSON.stringify(MOON_MID_STD_SPEC.parts), "ricoRev 4 b: the live bands carry ricoRev 6's spec (ricoRev 5's parts)");
+  ok(LIVE_BANDS.ricochet!.rev === 8 && LIVE_BANDS.ricochet!.std === MOON_GESTURE_STD_SPEC && MOON_GESTURE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts && JSON.stringify(MOON_OC_STD_SPEC.parts) === JSON.stringify(MOON_MID_STD_SPEC.parts), "ricoRev 4 b: the live bands carry ricoRev 8's spec (ricoRev 5's parts)");
```

**scripts/ricochet-overhaul-check.ts L399**

```diff
-  ok(ARCADE_STANDARD.ricochet!.spec === MOON_OC_STD_SPEC, "ricoRev 4 b: the standard's spec is ricoRev 6's");
+  ok(ARCADE_STANDARD.ricochet!.spec === MOON_GESTURE_STD_SPEC && MOON_GESTURE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts, "ricoRev 4 b: the standard's spec is ricoRev 8's");
```

**scripts/ricochet-overhaul-check.ts L400**

```diff
-  ok(/ricochet": "[^"]*ricoRev=6/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "ricoRev 4 b: the practice stamps carry ricoRev=6");
+  ok(/ricochet": "[^"]*ricoRev=8/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "ricoRev 4 b: the practice stamps carry ricoRev=8");
```

**scripts/arcade-standard-check.ts L172**

```diff
-  { type: "ricochet", field: "ricoRev", rev: 6, batch: "Action" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  { type: "ricochet", field: "ricoRev", rev: 8, batch: "Action" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

## Grappler

The live stamp is 20. Retain the historical contracts and update the expected live stamp.

**scripts/swing-dark-check.ts L565**

```diff
-  ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE && SWING_V16_BAND_CURVE.points[1] === 140, "the help's numbers come from the revision rooms deal (swingRev 19 on rev 17's curve, after 16)");
+  ok(LIVE_BANDS.swing.rev === 20 && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE && SWING_V16_BAND_CURVE.points[1] === 140, "the help's numbers come from the revision rooms deal (swingRev 20 on rev 17's curve, after 16)");
```

**scripts/swing-dark-check.ts L581**

```diff
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 19 (after 16)");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== 20\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 20 (after 16)");
```

**scripts/swing-ladder-check.ts L136**

```diff
-  ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER && SWING_REV_LADDER === 19, "2b: LIVE_BANDS deals swingRev 19");
+  ok(LIVE_BANDS.swing.rev === 20 && SWING_REV_LADDER === 19, "2b: LIVE_BANDS deals swingRev 20");
```

**scripts/swing-ladder-check.ts L142**

```diff
-      if (p.swingRev === SWING_REV_LADDER && levelOk && SWING_LADDER_DEAL[level].includes(p.seed)) good++;
+      if (p.swingRev === 20 && levelOk && SWING_LADDER_DEAL[level].includes(p.seed)) good++;
```

**scripts/swing-ladder-check.ts L144**

```diff
-    ok(good === 4, `2c ${level}: deals swingRev 19${level === "normal" ? " with no level field" : ` stamped "${level}"`} from the level's own list (${good} of 4)`);
+    ok(good === 4, `2c ${level}: deals swingRev 20${level === "normal" ? " with no level field" : ` stamped "${level}"`} from the level's own list (${good} of 4)`);
```

**scripts/swing-ladder-check.ts L153**

```diff
-  ok(loose(dealAt("swing", "normal", 0)).swingRev === SWING_REV_LADDER, "2f: the pin restores: the live deal is swingRev 19");
+  ok(loose(dealAt("swing", "normal", 0)).swingRev === 20, "2f: the pin restores: the live deal is swingRev 20");
```

**scripts/swing-overhaul-check.ts L220**

```diff
-  ok(/<ArtStill\s+game=\{swingArtGameFor\(SWING_REV_BIG\)\}/.test(src), "the intro still is drawn by the game's own renderer on swingRev 18");
+  ok(/<ArtStill\s+game=\{swingArtGameFor\(20\)\}/.test(src), "the intro still is drawn by the game's own renderer on swingRev 20");
```

**scripts/swing-rev8-check.ts L122**

```diff
-  ok(playRevOf("swing", generateSwing().swingRev) === SWING_REV_SPREAD + 11 && SWING_REV_SPREAD === 8, "new Grappler rounds are stamped swingRev 19 (the ladder after the bigger hero after the sliding hooks, after rev 8, the taller cavern, the 200 expansion, the assault course, the swinging course and its dark ledge runs)");
+  ok(playRevOf("swing", generateSwing().swingRev) === SWING_REV_SPREAD + 12 && SWING_REV_SPREAD === 8, "new Grappler rounds are stamped swingRev 20 (the ladder after the bigger hero after the sliding hooks, after rev 8, the taller cavern, the 200 expansion, the assault course, the swinging course and its dark ledge runs)");
```

**scripts/swing-rework-check.ts L527**

```diff
-  ok(LIVE_BANDS.swing.rev === SWING_REV_REWORK + 4 && LIVE_BANDS.swing.rev === SWING_REV_LADDER && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE && bandPoints(SWING_V15_BAND_CURVE, 1000) === 140, "the help's numbers come from the revision rooms deal (rev 19, on rev 17's straight line)");
+  ok(LIVE_BANDS.swing.rev === SWING_REV_REWORK + 5 && LIVE_BANDS.swing.rev === 20 && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE && bandPoints(SWING_V15_BAND_CURVE, 1000) === 140, "the help's numbers come from the revision rooms deal (rev 20, on rev 17's straight line)");
```

**scripts/swing-rework-check.ts L544**

```diff
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(demo), "Grappler's intro demo stays stopped (a swingRev 15 one too) until one is recorded on swingRev 19");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== 20\) return null/.test(demo), "Grappler's intro demo stays stopped (a swingRev 15 one too) until one is recorded on swingRev 20");
```

**scripts/swing-slide-check.ts L520**

```diff
-  ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE, "the help's numbers come from the revision rooms deal (swingRev 19, rev 17's curve)");
+  ok(LIVE_BANDS.swing.rev === 20 && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE, "the help's numbers come from the revision rooms deal (swingRev 20, rev 17's curve)");
```

**scripts/swing-slide-check.ts L537**

```diff
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 19");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== 20\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 20");
```

**scripts/swing-x200-check.ts L344**

```diff
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(demo), "Grappler's intro demo plays only if it was recorded on swingRev 19 (a swingRev 13 to 18 one stays stopped)");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== 20\) return null/.test(demo), "Grappler's intro demo plays only if it was recorded on swingRev 20 (a swingRev 13 to 18 one stays stopped)");
```

## Roofbound

The live stamp is 15. These changes are separate from the historical deal pins.

**scripts/flip-deal-check.ts L52**

```diff
-  ok(LIVE_BANDS.flip.rev === FLIP_REV_GRACE && LIVE_BANDS.flip.curve === FLIP_V13_BAND_CURVE, "LIVE_BANDS reads flipRev 13 on its core line (flipRev 12 on flipRev 11's until 15 Nov 2026)");
+  ok(LIVE_BANDS.flip.rev === 15 && LIVE_BANDS.flip.curve === FLIP_V13_BAND_CURVE, "LIVE_BANDS reads flipRev 15 on its core line (flipRev 12 on flipRev 11's until 15 Nov 2026)");
```

**scripts/flip-deal-check.ts L57**

```diff
-  ok(/demo\?\.puzzle\.type === "flip" && demo\.puzzle\.flipRev !== FLIP_REV_GRACE\) return null/.test(demo), "the intro demo plays one recorded on flipRev 13 (the stamp rooms deal)");
+  ok(/demo\?\.puzzle\.type === "flip" && demo\.puzzle\.flipRev !== 15\) return null/.test(demo), "the intro demo plays one recorded on flipRev 15 (the stamp rooms deal)");
```

**scripts/flip-overhaul-check.ts L109**

```diff
-  ok(LIVE_BANDS.flip.rev === FLIP_REV_GRACE && LIVE_BANDS.flip.curve === F.FLIP_V13_BAND_CURVE, "LIVE_BANDS reads flipRev 13's core line");
+  ok(LIVE_BANDS.flip.rev === 15 && LIVE_BANDS.flip.curve === F.FLIP_V13_BAND_CURVE, "LIVE_BANDS reads flipRev 15's core line");
```

**scripts/flip-rev11-check.ts L123**

```diff
-ok(LIVE_BANDS.flip.rev === FLIP_REV_GRACE && LIVE_BANDS.flip.curve === FLIP_V13_BAND_CURVE, "the help reads flipRev 13's core line (flipRev 11's, dealt as flipRev 12, until 15 Nov 2026)");
+ok(LIVE_BANDS.flip.rev === 15 && LIVE_BANDS.flip.curve === FLIP_V13_BAND_CURVE, "the help reads flipRev 15's core line (flipRev 11's, dealt as flipRev 12, until 15 Nov 2026)");
```

**scripts/flip-rev11-check.ts L154**

```diff
-  ok(demo.includes('demo?.puzzle.type === "flip" && demo.puzzle.flipRev !== FLIP_REV_GRACE) return null;'), "the intro demo plays only when recorded on flipRev 13 (the stamp rooms deal)");
+  ok(demo.includes('demo?.puzzle.type === "flip" && demo.puzzle.flipRev !== 15) return null;'), "the intro demo plays only when recorded on flipRev 15 (the stamp rooms deal)");
```

**scripts/flip-x200-check.ts L129**

```diff
-ok(playRevOf("flip", FLIP_REV_GRACE - 1) === FLIP_REV_EXPAND && LIVE_BANDS.flip.rev === FLIP_REV_GRACE && liveStrictRev("flip") === FLIP_REV_STRICT, "LIVE_BANDS deals flipRev 13 (flipRev 12, flipRev 8's play, before 15 Nov 2026) and keeps flipRev 6 as its strict revision");
+ok(playRevOf("flip", FLIP_REV_GRACE - 1) === FLIP_REV_EXPAND && LIVE_BANDS.flip.rev === 15 && liveStrictRev("flip") === FLIP_REV_STRICT, "LIVE_BANDS deals flipRev 15 (flipRev 12, flipRev 8's play, before 15 Nov 2026) and keeps flipRev 6 as its strict revision");
```

## Moon Climb standard adapter

The adapter must pass both gesture edges to the replay, exercise a genuine neutral key tap and measure height from the body on the tested revision. The previous live revision is 7. The shared tests stay unchanged.

**scripts/arcade-standard/ricochet.ts L33**

```diff
-  MOON_MID_BODY, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
+  ninjaBodyFor, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
```

**scripts/arcade-standard/ricochet.ts L45**

```diff
-const REV = MOON_OC_REV; // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
+const REV = 8; // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
```

**scripts/arcade-standard/ricochet.ts L54**

```diff
-  const events: ArcadeInputEvent[] = taps.map((e) => ({ t: e.t, k: NINJA_INPUT_TAP, a: e.a, b: 0, c: 0, d: 0 }));
+  const events: ArcadeInputEvent[] = taps.map((e) => ({ t: e.t, k: NINJA_INPUT_TAP, a: e.a, b: e.b ?? 0, c: 0, d: 0 }));
```

**scripts/arcade-standard/ricochet.ts L68**

```diff
-  rev: 6, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  rev: 8, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

**scripts/arcade-standard/ricochet.ts L69**

```diff
-  before: MOON_MID_REV, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  before: 7, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

**scripts/arcade-standard/ricochet.ts L79**

```diff
-    { label: "one tap, then idle", score: replayMoonRun(4, moonRaw(4, [{ t: 3, a: 0 }]), REV).score },
+    { label: "one tap, then idle", score: replayMoonRun(4, moonRaw(4, [{ t: 3, a: 0, b: 1 }, { t: 6, a: 0, b: -1 }]), REV).score },
```

**scripts/arcade-standard/ricochet.ts L89**

```diff
-    at: (m: number) => ({ ...moonGame.init(3), acted: 1, best: MOON_MID_BODY.start + m * NINJA_PX_PER_M * 256 }), // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
+    at: (m: number) => ({ ...moonGame.init(3), acted: 1, best: ninjaBodyFor(REV).start + m * NINJA_PX_PER_M * 256 }), // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
```

## Deal identity

The recording predates all five Action pins. The 104 apparent differences per pin compare against missing fixture keys. List those switches with the other post-recording pins so the historical options keep their recorded inputs. The count goes from 106 to 111. Keep both the fixture and every equality check intact.

**scripts/deal-identity-lib.ts L153** · Historical pins

```diff
-export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge"]; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
+export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge", "swingPreLight", "ricoPreVines", "ricoPreGestures", "skylinePreGold", "flipPreCorridor"]; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
```

**scripts/deal-identity-check.ts L184** · Era count

```diff
-    ok(names.size === 106, `106 era switches (${names.size})`);
+    ok(names.size === 111, `111 era switches (${names.size})`);
```
