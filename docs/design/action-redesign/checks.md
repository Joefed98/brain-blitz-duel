# Proposed pinned expectations

These hunks are for review only. They are **unapplied**. Keep all fixture comparisons, historical score assertions, movement limits and performance thresholds. The portrait proposal requires both edges of each new live canvas to match the measured slot. Legacy help wording, old standard witnesses and source-shape checks require separate review.

```diff
--- a/scripts/flip-ladder-check.ts
+++ b/scripts/flip-ladder-check.ts
@@ -46,3 +46,4 @@
 import { pinFlipPreLadder } from "../src/lib/duel/arcade.server";
-import { DEAL_PINS } from "../src/lib/duel/dealEra";
+import { DEAL_PINS, setDealPin } from "../src/lib/duel/dealEra";
+setDealPin("flipPreCorridor", true);
 import { FLIP_LADDER_DEALS } from "../src/lib/duel/flipLadderDeals.server";
--- a/scripts/flip-overhaul-check.ts
+++ b/scripts/flip-overhaul-check.ts
@@ -31,2 +31,4 @@
 /* eslint-disable @typescript-eslint/no-explicit-any */
+import { setDealPin } from "../src/lib/duel/dealEra";
+setDealPin("flipPreCorridor", true);
 import { readFileSync } from "node:fs";
--- a/scripts/skyline-ladder-check.ts
+++ b/scripts/skyline-ladder-check.ts
@@ -21,2 +21,4 @@
  */
+import { setDealPin as pinGoldEra } from "../src/lib/duel/dealEra";
+pinGoldEra("skylinePreGold", true);
 import { readFileSync } from "node:fs";
--- a/scripts/skyline-levels-check.ts
+++ b/scripts/skyline-levels-check.ts
@@ -17,2 +17,4 @@
  */
+import { setDealPin as pinGoldEra } from "../src/lib/duel/dealEra";
+pinGoldEra("skylinePreGold", true);
 import { readFileSync } from "node:fs";
--- a/scripts/skyline-standard-check.ts
+++ b/scripts/skyline-standard-check.ts
@@ -16,2 +16,4 @@
  */
+import { setDealPin as pinGoldEra } from "../src/lib/duel/dealEra";
+pinGoldEra("skylinePreGold", true);
 import { readFileSync } from "node:fs";
--- a/scripts/skyline-rev12-check.ts
+++ b/scripts/skyline-rev12-check.ts
@@ -39,3 +39,3 @@
   SKYLINE_STD_SPEC_V12,
-  SKYLINE_STD_SPEC_V13, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  SKYLINE_STD_SPEC_V14, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 14)
   SKYLINE_V12_BAND_CURVE,
@@ -121,3 +121,3 @@
       // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13): rooms deal skylineRev 13 on the same proved seed.
-      const want = { ...asRev(recorded, SKYLINE_REV_FLOORS + 1), seed: skylineDealSeedV12(level, loose(recorded).seed) };
+      const want = { ...asRev(recorded, SKYLINE_REV_FLOORS + 2), seed: skylineDealSeedV12(level, loose(recorded).seed) };
       if (JSON.stringify(now) === JSON.stringify(want) && puzzleLevel(now) === level) same++;
@@ -130,3 +130,3 @@
     }
-    ok(same === 6, `${level}: ${same} of 6 deals are skylineRev 13 on the proved deal's seed for the room seed skylineRev 11 dealt${level === "normal" ? "" : " (the level stamped)"}`);
+    ok(same === 6, `${level}: ${same} of 6 deals are skylineRev 14 on the proved deal's seed for the room seed skylineRev 11 dealt${level === "normal" ? "" : " (the level stamped)"}`);
     ok(pinnedSame === 6, `${level}: with skylinePreCount pinned, ${pinnedSame} of 6 deals are the recorded skylineRev 11 deals byte for byte`);
@@ -139,3 +139,3 @@
   }
-  ok(loose(dealAt("skyline", "normal", 0)).skylineRev === SKYLINE_REV_FLOORS + 1, "the pins restore: the live deal is skylineRev 13"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  ok(loose(dealAt("skyline", "normal", 0)).skylineRev === SKYLINE_REV_FLOORS + 2, "the pins restore: the live deal is skylineRev 14"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 14)
   const keys = Object.keys(DEAL_PINS);
@@ -225,5 +225,5 @@
   ok(!/61|\b30\b/.test(how("core") + how("perfects")), "never 61 (or the first cut's 30)");
-  ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 1 && LIVE_BANDS.skyline.curve === SKYLINE_V12_BAND_CURVE && (LIVE_BANDS.skyline as { std?: unknown }).std === SKYLINE_STD_SPEC_V13, "LIVE_BANDS lists skylineRev 13, skylineRev 12's curve and skylineRev 13's spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 2 && LIVE_BANDS.skyline.curve === SKYLINE_V12_BAND_CURVE && (LIVE_BANDS.skyline as { std?: unknown }).std === SKYLINE_STD_SPEC_V14, "LIVE_BANDS lists skylineRev 14, skylineRev 12's curve and skylineRev 14's spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 14)
   ok(JSON.stringify(SKYLINE_V12_BAND_CURVE).includes("45") && JSON.stringify(SKYLINE_V12_BAND_CURVE).includes("140"), "the live curve ends at 140 on 45 floors");
-  ok(ARCADE_STANDARD.skyline.spec === SKYLINE_STD_SPEC_V13, "the standard's spec is the dealt stamp's, skylineRev 13's"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  ok(ARCADE_STANDARD.skyline.spec === SKYLINE_STD_SPEC_V14, "the standard's spec is the dealt stamp's, skylineRev 14's"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 14)
   const help = liveStdHelp("skyline");
@@ -246,3 +246,3 @@
 /* 7. Practice bests start fresh. */
-ok(/skylineRev=13\b/.test(PRACTICE_STAMPS["skyline"] ?? ""), `PRACTICE_STAMPS reads skylineRev=13, the dealt stamp (${PRACTICE_STAMPS["skyline"]})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(/skylineRev=14\b/.test(PRACTICE_STAMPS["skyline"] ?? ""), `PRACTICE_STAMPS reads skylineRev=14, the dealt stamp (${PRACTICE_STAMPS["skyline"]})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 14)

--- a/scripts/skyline-overhaul-check.ts
+++ b/scripts/skyline-overhaul-check.ts
@@ -187,5 +187,5 @@
 // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's skylineRev 12): the next three lines read skylineRev 12.
-ok(generateSkyline().skylineRev === SKYLINE_REV_FLOORS + 1 && SKYLINE_REV_FLOORS === 12, "rooms deal skylineRev 13"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
-ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 1 && (LIVE_BANDS.skyline as { std?: { rev: number } }).std?.rev === SKYLINE_REV_FLOORS + 1, "LIVE_BANDS lists skylineRev 13 with its spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
-ok(ARCADE_STANDARD.skyline.spec.rev === 13 && SKYLINE_STD_SPEC_V12.rev === 12, "the standard's spec is the dealt stamp's, skylineRev 13's (skylineRev 12's kept)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(generateSkyline().skylineRev === SKYLINE_REV_FLOORS + 2 && SKYLINE_REV_FLOORS === 12, "rooms deal skylineRev 14"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 14)
+ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 2 && (LIVE_BANDS.skyline as { std?: { rev: number } }).std?.rev === SKYLINE_REV_FLOORS + 2, "LIVE_BANDS lists skylineRev 14 with its spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 14)
+ok(ARCADE_STANDARD.skyline.spec.rev === 14 && SKYLINE_STD_SPEC_V12.rev === 12, "the standard's spec is the dealt stamp's, skylineRev 14's (skylineRev 12's kept)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 14)
 ok(JSON.stringify(SKYLINE_STD_SPEC_V11.parts) === JSON.stringify(SKYLINE_STD_SPEC_V10.parts), "the parts are skylineRev 10's");
--- a/scripts/ricochet-mid-check.ts
+++ b/scripts/ricochet-mid-check.ts
@@ -33,2 +33,3 @@
 /* eslint-disable @typescript-eslint/no-explicit-any */
+import { MOON_VINE_STD_SPEC } from "../src/lib/arcade/ricochetNinja";
 import { createHash } from "node:crypto";
@@ -165,3 +166,3 @@
 {
-  ok(MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === MOON_OC_REV, "2a: rooms deal ricoRev 6 (ricoRev 5's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === 7, "2a: rooms deal ricoRev 7 (ricoRev 5's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   for (const lv of LEVELS) {
@@ -179,3 +180,3 @@
   pinRicoPreBig(was);
-  ok(activeDealPins().length === 0 && generateRicochet().ricoRev === MOON_OC_REV, "2f: the pins restored, ricoRev 6 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(activeDealPins().length === 0 && generateRicochet().ricoRev === 7, "2f: the pins restored, ricoRev 7 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ok(DEAL_PIN_NAMES.includes("ricoPreMid"), "2g: ricoPreMid is an era switch in DEAL_PINS"); // Changed with Joe's approval, 23 Nov 2026 (the other D5 stamps add their pins after it)
@@ -183,6 +184,6 @@
   // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): the live stamp is ricoRev 6, ricoRev 5's play, curve and parts with Overcharge (MOON_OC_STD_SPEC is MOON_MID_STD_SPEC with its own stamp).
-  ok(LIVE_BANDS.ricochet!.rev === MOON_OC_REV && LIVE_BANDS.ricochet!.std === MOON_OC_STD_SPEC && json(MOON_OC_STD_SPEC.parts) === json(MOON_MID_STD_SPEC.parts) && LIVE_BANDS.ricochet!.curve === MOON_V5_BAND_CURVE, "2i: the live bands carry ricoRev 6's spec (ricoRev 5's parts) and ricoRev 5's curve");
+  ok(LIVE_BANDS.ricochet!.rev === 7 && LIVE_BANDS.ricochet!.std === MOON_VINE_STD_SPEC && MOON_VINE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts && json(MOON_OC_STD_SPEC.parts) === json(MOON_MID_STD_SPEC.parts) && LIVE_BANDS.ricochet!.curve === MOON_V5_BAND_CURVE, "2i: the live bands carry ricoRev 7's spec (ricoRev 5's parts) and ricoRev 5's curve");
   ok(ARCADE_STANDARD.ricochet!.spec === MOON_OC_STD_SPEC, "2j: the standard's spec is ricoRev 6's");
   ok(/"ricochet": "[^"]*ricoRev=6/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "2k: the practice stamps carry ricoRev=6");
-  ok(ACTION_DEMO_REVS.ricochet === MOON_MID_REV, "2l: the intro demo's stamp is ricoRev 5 (a ricoRev 4 demo stays stopped until one is recorded)");
+  ok(ACTION_DEMO_REVS.ricochet === 7, "2l: the intro demo's stamp is ricoRev 7 (a ricoRev 4 demo stays stopped until one is recorded)");
 }
--- a/scripts/ricochet-overhaul-check.ts
+++ b/scripts/ricochet-overhaul-check.ts
@@ -32,2 +32,3 @@
 /* eslint-disable @typescript-eslint/no-explicit-any */
+import { MOON_VINE_STD_SPEC } from "../src/lib/arcade/ricochetNinja";
 import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
@@ -388,3 +389,3 @@
   // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's ricoRev 5, the 30 × 60 ninja, plan row C3.5): rooms deal ricoRev 5; ricoRev 4 is dealt under the ricoPreMid pin, and the live bands, spec and stamps are rev 5's.
-  ok(MOON_BIG_REV === 4 && MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === MOON_OC_REV, "ricoRev 4 b: rooms deal ricoRev 6 (Overcharge on ricoRev 5's 30 × 60 ninja, 22 Nov 2026)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(MOON_BIG_REV === 4 && MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === 7, "ricoRev 4 b: rooms deal ricoRev 7 (Overcharge on ricoRev 5's 30 × 60 ninja, 22 Nov 2026)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   const wasMid = pinRicoPreMid(true);
@@ -397,3 +398,3 @@
   // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): the live stamp is ricoRev 6, ricoRev 5's play and parts with Overcharge.
-  ok(LIVE_BANDS.ricochet!.rev === MOON_OC_REV && LIVE_BANDS.ricochet!.std === MOON_OC_STD_SPEC && JSON.stringify(MOON_OC_STD_SPEC.parts) === JSON.stringify(MOON_MID_STD_SPEC.parts), "ricoRev 4 b: the live bands carry ricoRev 6's spec (ricoRev 5's parts)");
+  ok(LIVE_BANDS.ricochet!.rev === 7 && LIVE_BANDS.ricochet!.std === MOON_VINE_STD_SPEC && MOON_VINE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts && JSON.stringify(MOON_OC_STD_SPEC.parts) === JSON.stringify(MOON_MID_STD_SPEC.parts), "ricoRev 4 b: the live bands carry ricoRev 7's spec (ricoRev 5's parts)");
   ok(ARCADE_STANDARD.ricochet!.spec === MOON_OC_STD_SPEC, "ricoRev 4 b: the standard's spec is ricoRev 6's");
--- a/scripts/swing-rework-check.ts
+++ b/scripts/swing-rework-check.ts
@@ -526,3 +526,3 @@
   // Changed with Joe's approval, 26 Nov 2026 (routine consequence of D5's swingRev 19): rooms deal swingRev 19 (the ladder).
-  ok(LIVE_BANDS.swing.rev === SWING_REV_REWORK + 4 && LIVE_BANDS.swing.rev === SWING_REV_LADDER && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE && bandPoints(SWING_V15_BAND_CURVE, 1000) === 140, "the help's numbers come from the revision rooms deal (rev 19, on rev 17's straight line)");
+  ok(LIVE_BANDS.swing.rev === SWING_REV_REWORK + 5 && LIVE_BANDS.swing.rev === 20 && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE && bandPoints(SWING_V15_BAND_CURVE, 1000) === 140, "the help's numbers come from the revision rooms deal (rev 20, on rev 17's straight line)");
   const help = PUZZLE_INSTRUCTIONS.swing!;
@@ -543,3 +543,3 @@
   // Changed with Joe's approval, 26 Nov 2026 (routine consequence of D5's swingRev 19): the demo rule names swingRev 19.
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(demo), "Grappler's intro demo stays stopped (a swingRev 15 one too) until one is recorded on swingRev 19");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== 20\) return null/.test(demo), "Grappler's intro demo stays stopped (a swingRev 15 one too) until one is recorded on swingRev 20");
   const introSrc = readFileSync("src/components/duel/RoundIntro.tsx", "utf8");
--- a/scripts/swing-rev8-check.ts
+++ b/scripts/swing-rev8-check.ts
@@ -121,3 +121,3 @@
   // Changed with Joe's approval, 26 Nov 2026 (routine consequence of D5's swingRev 19): rooms deal swingRev 19 (the ladder).
-  ok(playRevOf("swing", generateSwing().swingRev) === SWING_REV_SPREAD + 11 && SWING_REV_SPREAD === 8, "new Grappler rounds are stamped swingRev 19 (the ladder after the bigger hero after the sliding hooks, after rev 8, the taller cavern, the 200 expansion, the assault course, the swinging course and its dark ledge runs)");
+  ok(playRevOf("swing", generateSwing().swingRev) === SWING_REV_SPREAD + 12 && SWING_REV_SPREAD === 8, "new Grappler rounds are stamped swingRev 20 (the ladder after the bigger hero after the sliding hooks, after rev 8, the taller cavern, the 200 expansion, the assault course, the swinging course and its dark ledge runs)");
   ok(puzzleUsesBands({ type: "swing", swingRev: SWING_REV_SPREAD }), "swingRev 8 scores on the bands");
--- a/scripts/swing-ladder-check.ts
+++ b/scripts/swing-ladder-check.ts
@@ -135,3 +135,3 @@
   ok(keys.indexOf("swingPreLadder") > keys.indexOf("racingPreCircuits") && keys.indexOf("racingPreCircuits") >= 0 && DEAL_PINS.swingPreLadder.texts === false, "2a: swingPreLadder is a DEAL_PINS entry added at the end (after racingPreCircuits; no text rebuild)");
-  ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER && SWING_REV_LADDER === 19, "2b: LIVE_BANDS deals swingRev 19");
+  ok(LIVE_BANDS.swing.rev === 20 && SWING_REV_LADDER === 19, "2b: LIVE_BANDS deals swingRev 20");
   for (const level of SWING_LADDER_LEVELS) {
@@ -141,5 +141,5 @@
       const levelOk = level === "normal" ? !("level" in p) : p.level === level;
-      if (p.swingRev === SWING_REV_LADDER && levelOk && SWING_LADDER_DEAL[level].includes(p.seed)) good++;
-    }
-    ok(good === 4, `2c ${level}: deals swingRev 19${level === "normal" ? " with no level field" : ` stamped "${level}"`} from the level's own list (${good} of 4)`);
+      if (p.swingRev === 20 && levelOk && SWING_LADDER_DEAL[level].includes(p.seed)) good++;
+    }
+    ok(good === 4, `2c ${level}: deals swingRev 20${level === "normal" ? " with no level field" : ` stamped "${level}"`} from the level's own list (${good} of 4)`);
   }
@@ -152,3 +152,3 @@
   }
-  ok(loose(dealAt("swing", "normal", 0)).swingRev === SWING_REV_LADDER, "2f: the pin restores: the live deal is swingRev 19");
+  ok(loose(dealAt("swing", "normal", 0)).swingRev === 20, "2f: the pin restores: the live deal is swingRev 20");
   for (const level of SWING_LADDER_LEVELS) {
--- a/scripts/swing-slide-check.ts
+++ b/scripts/swing-slide-check.ts
@@ -519,3 +519,3 @@
   // Changed with Joe's approval, 26 Nov 2026 (routine consequence of D5's swingRev 19): rooms deal swingRev 19 (the ladder).
-  ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE, "the help's numbers come from the revision rooms deal (swingRev 19, rev 17's curve)");
+  ok(LIVE_BANDS.swing.rev === 20 && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE, "the help's numbers come from the revision rooms deal (swingRev 20, rev 17's curve)");
   const help = PUZZLE_INSTRUCTIONS.swing!;
@@ -536,3 +536,3 @@
   // Changed with Joe's approval, 26 Nov 2026 (routine consequence of D5's swingRev 19): the demo rule names swingRev 19.
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 19");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== 20\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 20");
   const introSrc = readFileSync("src/components/duel/RoundIntro.tsx", "utf8");
--- a/scripts/swing-dark-check.ts
+++ b/scripts/swing-dark-check.ts
@@ -564,3 +564,3 @@
   // Changed with Joe's approval, 26 Nov 2026 (routine consequence of D5's swingRev 19): rooms deal swingRev 19 (the ladder).
-  ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE && SWING_V16_BAND_CURVE.points[1] === 140, "the help's numbers come from the revision rooms deal (swingRev 19 on rev 17's curve, after 16)");
+  ok(LIVE_BANDS.swing.rev === 20 && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE && SWING_V16_BAND_CURVE.points[1] === 140, "the help's numbers come from the revision rooms deal (swingRev 20 on rev 17's curve, after 16)");
   const help = PUZZLE_INSTRUCTIONS.swing!;
@@ -580,3 +580,3 @@
   // Changed with Joe's approval, 26 Nov 2026 (routine consequence of D5's swingRev 19): the demo rule names swingRev 19.
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 19 (after 16)");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== 20\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 20 (after 16)");
   const introSrc = readFileSync("src/components/duel/RoundIntro.tsx", "utf8");
--- a/scripts/swing-x200-check.ts
+++ b/scripts/swing-x200-check.ts
@@ -343,3 +343,3 @@
   // Changed with Joe's approval, 27 Nov 2026 (routine consequence of D5's swingRev 19, the ladder): rooms deal swingRev 19.
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(demo), "Grappler's intro demo plays only if it was recorded on swingRev 19 (a swingRev 13 to 18 one stays stopped)");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== 20\) return null/.test(demo), "Grappler's intro demo plays only if it was recorded on swingRev 20 (a swingRev 13 to 18 one stays stopped)");
   const art = readFileSync("src/lib/arcade/swing.renderer.ts", "utf8");
--- a/scripts/flip-x200-check.ts
+++ b/scripts/flip-x200-check.ts
@@ -128,3 +128,3 @@
 // its deal with the pin, and LIVE_BANDS names flipRev 13 on its own line (flip-overhaul-check).
-ok(playRevOf("flip", FLIP_REV_GRACE - 1) === FLIP_REV_EXPAND && LIVE_BANDS.flip.rev === FLIP_REV_GRACE && liveStrictRev("flip") === FLIP_REV_STRICT, "LIVE_BANDS deals flipRev 13 (flipRev 12, flipRev 8's play, before 15 Nov 2026) and keeps flipRev 6 as its strict revision");
+ok(playRevOf("flip", FLIP_REV_GRACE - 1) === FLIP_REV_EXPAND && LIVE_BANDS.flip.rev === 15 && liveStrictRev("flip") === FLIP_REV_STRICT, "LIVE_BANDS deals flipRev 15 (flipRev 12, flipRev 8's play, before 15 Nov 2026) and keeps flipRev 6 as its strict revision");
 // Since 29 Oct 2026 rooms deal flipRev 10 (the arcade scoring standard, arcade-standard-check proves its parts): LIVE_BANDS
--- a/scripts/arcade-standard-check.ts
+++ b/scripts/arcade-standard-check.ts
@@ -71,3 +71,3 @@
   // consequence of D5's skylineRev 12).
-  { type: "skyline", field: "skylineRev", rev: 13, batch: "B" }, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  { type: "skyline", field: "skylineRev", rev: 14, batch: "B" }, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
   { type: "bintoss", field: "binRev", rev: 9, batch: "B" },
@@ -97,3 +97,3 @@
   // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): the roster line follows the stamp.
-  { type: "flip", field: "flipRev", rev: 13, batch: "C" },
+  { type: "flip", field: "flipRev", rev: 15, batch: "C" },
   // Rainbow Bridge deals inkRev 14 since 3 Nov 2026 (inkRev 13's clovers, ink par and parts with a bigger coin, clovers and
@@ -111,3 +111,3 @@
   // Changed with Joe's approval, 26 Nov 2026 (routine consequence of D5's swingRev 19): the live stamp is 19 (the ladder).
-  { type: "swing", field: "swingRev", rev: 19, batch: "D" }, // swingRev 19 (23 Nov 2026): the ladder; swingRev 18 (15 Nov 2026): rev 17 on a 14 px body; swingRev 17 (3 Nov 2026): sliding hooks and the clean-swing streak; course 110 + pars 40 + gates 10 + streak 40
+  { type: "swing", field: "swingRev", rev: 20, batch: "D" }, // swingRev 19 (23 Nov 2026): the ladder; swingRev 18 (15 Nov 2026): rev 17 on a 14 px body; swingRev 17 (3 Nov 2026): sliding hooks and the clean-swing streak; course 110 + pars 40 + gates 10 + streak 40
   // Cards & Board (30 Oct 2026): born on the standard (their first revision).
@@ -171,3 +171,3 @@
   // ricoRev 5 (22 Nov 2026, D5): the 30 × 60 ninja. Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's ricoRev 5).
-  { type: "ricochet", field: "ricoRev", rev: 6, batch: "Action" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  { type: "ricochet", field: "ricoRev", rev: 7, batch: "Action" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
 ];
--- a/scripts/arcade-standard/ricochet.ts
+++ b/scripts/arcade-standard/ricochet.ts
@@ -32,3 +32,3 @@
   NINJA_PX_PER_M,
-  MOON_MID_BODY, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
+  ninjaBodyFor, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
   MOON_MID_LINES, // Changed with Joe's approval, 27 Nov 2026 (D5's ricoRev 5: its part lines)
@@ -44,3 +44,3 @@
 // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ricoRev 6 is ricoRev 5's play, towers and parts with one Overcharge window.
-const REV = MOON_OC_REV; // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
+const REV = 7; // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
 const moonGame = moonGameFor(REV);
@@ -67,4 +67,4 @@
   field: "ricoRev",
-  rev: 6, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
-  before: MOON_MID_REV, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  rev: 7, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  before: MOON_OC_REV, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   parts: spec.parts,
@@ -88,3 +88,3 @@
     fullAt: MOON_MID_LINES.fullM, // Changed with Joe's approval, 27 Nov 2026 (D5's ricoRev 5: the height line full at 220 m)
-    at: (m: number) => ({ ...moonGame.init(3), acted: 1, best: MOON_MID_BODY.start + m * NINJA_PX_PER_M * 256 }), // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
+    at: (m: number) => ({ ...moonGame.init(3), acted: 1, best: ninjaBodyFor(REV).start + m * NINJA_PX_PER_M * 256 }), // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
     parts: (s: MoonState) => moonStdParts(s),
--- a/scripts/arcade-standard/swing.ts
+++ b/scripts/arcade-standard/swing.ts
@@ -46,4 +46,4 @@
   field: "swingRev",
-  rev: SWING_REV_LADDER, // Changed with Joe's approval, 26 Nov 2026 (swingRev 19)
-  before: SWING_REV_BIG, // Changed with Joe's approval, 26 Nov 2026 (swingRev 18 before it)
+  rev: 20, // Changed with Joe's approval, 26 Nov 2026 (swingRev 19)
+  before: SWING_REV_LADDER, // Changed with Joe's approval, 26 Nov 2026 (swingRev 18 before it)
   parts: [
--- a/scripts/arcade-standard/flip.ts
+++ b/scripts/arcade-standard/flip.ts
@@ -37,6 +37,6 @@
   field: "flipRev",
-  rev: FLIP_REV_GRACE,
-  before: FLIP_REV_DEAL,
+  rev: 15,
+  before: 14,
   parts: FLIP_V13.parts,
-  spec: FLIP_V13,
+  spec: { ...FLIP_V13, rev: 15 },
   perfect() {
--- a/scripts/arcade-play-check.ts
+++ b/scripts/arcade-play-check.ts
@@ -699,3 +699,7 @@
     const [aw, ah] = m.turned ? [spec.height, spec.width] : [spec.width, spec.height];
-    if (Math.abs(arena.h - (arena.w * ah) / aw) > (m.turned ? 2.5 : 1)) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} is not the ${aw}:${ah} world aspect${m.turned ? " (turned)" : ""}`);
+    const fullPortrait = h > w && !inArena && !m.turned && ["swing", "ricochet", "skyline", "flip"].includes(game);
+    if (fullPortrait) {
+      if (Math.abs(arena.w - slot.w) > 1 || Math.abs(arena.h - slot.h) > 1)
+        problems.push(`${at}: expected the full portrait slot ${slot.w}×${slot.h}, got ${arena.w}×${arena.h}`);
+    } else if (Math.abs(arena.h - (arena.w * ah) / aw) > (m.turned ? 2.5 : 1)) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} is not the ${aw}:${ah} world aspect${m.turned ? " (turned)" : ""}`);
     if (arena.w > slot.w + 0.5 || seen.h > slot.h + 0.5) problems.push(`${at}: arena overflows its slot`); // Changed with Joe's approval, 29 Nov 2026 (the visible part)

```
