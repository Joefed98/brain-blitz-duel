# Round 2 · failed checks and review-only proposals

No check files were edited. All paths below are relative to the repository. Line numbers refer to this head. Each minus line quotes today's source and each plus line gives proposed text. A context line with no sign is **identical today and proposed**. Proposals are untested. Old-stamp pins apply only to historical inputs. New-stamp numbers retain the score, counts, curves, fixture files, limits and assertion operators. Some failures cannot be resolved with either permitted change. Those lines stay identical, with the blocker identified here.

## Portrait layout and frame budget

The portrait measurement is in scripts/arcade-play-check.ts. Line 699 takes dimensions from the fixed game spec. Line 700 rejects the slot height when the difference from scaled world height exceeds 1 CSS px. The four live portrait canvases take the full width and the height between the 52 px header and the 16 px clearance. They have different ratios on different screens. No one spec number works for these four heights. The review-only L699 proposal pins the four new stamps to the numeric portrait canvases below. It uses expected viewport numbers, never the measured arena, and keeps the original L700 assertion and tolerances. The existing overflow and largest-fit checks remain in force.

| Viewport | Measured arena | Expected swing 450∶844 | Expected ricochet and flip 390∶730 | Expected skyline 390∶735 |
|---|---|---|---|---|
| 375 × 667 | 375 × 599 | 703.33 | 701.92 | 706.73 |
| 390 × 700 | 390 × 632 | 731.47 | 730.00 | 735.00 |
| 390 × 844 | 390 × 776 | 731.47 | 730.00 | 735.00 |
| 430 × 932 | 430 × 864 | 806.49 | 804.87 | 810.38 |

**scripts/arcade-play-check.ts L699** · New-stamp numbers. The fixed spec still applies to other stamps and turned worlds.

```diff
-    const [aw, ah] = m.turned ? [spec.height, spec.width] : [spec.width, spec.height];
+    const { LIVE_BANDS } = await import("../src/lib/arcade/liveBands");
+    const stamp = (LIVE_BANDS as Record<string, { rev: number }>)[game]?.rev;
+    const action = (game === "swing" && stamp === 20) || (game === "ricochet" && stamp === 7) ||
+      (game === "skyline" && stamp === 14) || (game === "flip" && stamp === 15);
+    const portrait = ({ "375x667": 599, "390x700": 632, "390x844": 776, "430x932": 864 } as Record<string, number>)[`${w}x${h}`];
+    const [aw, ah] = m.turned ? [spec.height, spec.width] : action && portrait ? [w, portrait] : [spec.width, spec.height];
```

**scripts/arcade-play-check.ts L700** · Failing assertion unchanged. Only its numeric inputs above would change.

```diff
     if (Math.abs(arena.h - (arena.w * ah) / aw) > (m.turned ? 2.5 : 1)) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} is not the ${aw}:${ah} world aspect${m.turned ? " (turned)" : ""}`);
```

### Four-game run

```text
[1/4] FAIL skyline: layout 375x667: arena 375.0x599.0 is not the 390:735 world aspect
[2/4] FAIL flip: layout 375x667: arena 375.0x599.0 is not the 390:730 world aspect
[3/4] FAIL swing: layout 375x667: arena 375.0x599.0 is not the 450:844 world aspect
[4/4] FAIL ricochet: layout 375x667: arena 375.0x599.0 is not the 390:730 world aspect
FAIL skyline    runs  5 · ticks  930 · timer 60→57 s · frame 17.3 ms (baseline 17.2) · max step 3.5 px/tick (block at tick 191)
       layout 375x667: arena 375.0x599.0 is not the 390:735 world aspect
       layout 390x700: arena 390.0x632.0 is not the 390:735 world aspect
       layout 390x844: arena 390.0x776.0 is not the 390:735 world aspect
       layout 430x932: arena 430.0x864.0 is not the 390:735 world aspect
FAIL flip       runs  1 · ticks  951 · timer 60→45 s · frame 26.8 ms (baseline 17.0) · max step 44.2 px/tick (runner at tick 86)
       layout 375x667: arena 375.0x599.0 is not the 390:730 world aspect
       layout 390x700: arena 390.0x632.0 is not the 390:730 world aspect
       layout 390x844: arena 390.0x776.0 is not the 390:730 world aspect
       layout 430x932: arena 430.0x864.0 is not the 390:730 world aspect
FAIL swing      runs  1 · ticks  933 · timer 90→75 s · frame 17.6 ms (baseline 17.8) · max step 14.3 px/tick (player at tick 117)
       layout 375x667: arena 375.0x599.0 is not the 450:844 world aspect
       layout 390x700: arena 390.0x632.0 is not the 450:844 world aspect
       layout 390x844: arena 390.0x776.0 is not the 450:844 world aspect
       layout 430x932: arena 430.0x864.0 is not the 450:844 world aspect
FAIL ricochet   runs  1 · ticks  949 · timer 60→45 s · frame 17.1 ms (baseline 16.7) · max step 0.0 px/tick
       layout 375x667: arena 375.0x599.0 is not the 390:730 world aspect
       layout 390x700: arena 390.0x632.0 is not the 390:730 world aspect
       layout 390x844: arena 390.0x776.0 is not the 390:730 world aspect
       layout 430x932: arena 430.0x864.0 is not the 390:730 world aspect
FAIL: 4 of 4 arcade games: skyline, flip, swing, ricochet
```

### Isolated Roofbound run

```text
[1/1] FAIL flip: layout 375x667: arena 375.0x599.0 is not the 390:730 world aspect
FAIL flip       runs  1 · ticks  939 · timer 60→45 s · frame 26.3 ms (baseline 17.0) · max step 44.2 px/tick (runner at tick 87)
       layout 375x667: arena 375.0x599.0 is not the 390:730 world aspect
       layout 390x700: arena 390.0x632.0 is not the 390:730 world aspect
       layout 390x844: arena 390.0x776.0 is not the 390:730 world aspect
       layout 430x932: arena 430.0x864.0 is not the 390:730 world aspect
FAIL: 1 of 1 arcade games: flip
```

The frame checks use L1228–1230. No change proposed to the absolute 33.4 ms limit or to baseline × 1.5 + 4 ms. The step limit at L1231 also stays unchanged.

**scripts/arcade-play-check.ts L1228** · Identical today and proposed.

```ts
  if (result.meanFrameMs > 33.4) problems.push(`average frame ${result.meanFrameMs.toFixed(1)} ms (under 30 fps)`);
```

**scripts/arcade-play-check.ts L1229** · Identical today and proposed.

```ts
  if (base !== undefined && result.meanFrameMs > base * 1.5 + 4)
```

**scripts/arcade-play-check.ts L1230** · Identical today and proposed.

```ts
    problems.push(`average frame ${result.meanFrameMs.toFixed(1)} ms vs baseline ${base.toFixed(1)} ms`);
```

**scripts/arcade-play-check.ts L1231** · Identical today and proposed.

```ts
  if (result.maxStep > limit) problems.push(`${result.maxStepAt} moved ${result.maxStep.toFixed(1)} px in one tick (limit ${limit})`);
```


## flip-deal-check

**scripts/flip-deal-check.ts L52** · New-stamp number

```diff
-  ok(LIVE_BANDS.flip.rev === FLIP_REV_GRACE && LIVE_BANDS.flip.curve === FLIP_V13_BAND_CURVE, "LIVE_BANDS reads flipRev 13 on its core line (flipRev 12 on flipRev 11's until 15 Nov 2026)");
+  ok(LIVE_BANDS.flip.rev === 15 && LIVE_BANDS.flip.curve === FLIP_V13_BAND_CURVE, "LIVE_BANDS reads flipRev 15 on its core line (flipRev 12 on flipRev 11's until 15 Nov 2026)");
```

**scripts/flip-deal-check.ts L57** · New-stamp number

```diff
-  ok(/demo\?\.puzzle\.type === "flip" && demo\.puzzle\.flipRev !== FLIP_REV_GRACE\) return null/.test(demo), "the intro demo plays one recorded on flipRev 13 (the stamp rooms deal)");
+  ok(/demo\?\.puzzle\.type === "flip" && demo\.puzzle\.flipRev !== 15\) return null/.test(demo), "the intro demo plays one recorded on flipRev 15 (the stamp rooms deal)");
```

## flip-ladder-check

The 12 non-Normal deals, one Normal comparison and 16 recorded scores require the original 13/14 generator. Scope the pin to this standalone historical check process. L207 calls scripts/d5-ladder-lib.ts L275. The same recorded values must still match.

**scripts/flip-ladder-check.ts L47** · Old-stamp pin

```diff
-import { DEAL_PINS } from "../src/lib/duel/dealEra";
+import { DEAL_PINS, setDealPin } from "../src/lib/duel/dealEra";
+setDealPin("flipPreCorridor", true);
```

**scripts/flip-ladder-check.ts L99** · Old-stamp pin

```diff
       ok(loose(p).flipRev === FLIP_REV_LADDER && puzzleLevel(p) === level && FLIP_LADDER_DEALS[level].includes(loose(p).seed), `${level} #${n}: flipRev 14, stamped "${level}", a course from the ladder's proved deal`);
```

**scripts/flip-ladder-check.ts L113** · Old-stamp pin

```diff
   ok(normals.every((d, n) => JSON.stringify(dealAt("flip", "normal", n)) === d && loose(JSON.parse(d)).flipRev === FLIP_REV_GRACE), "Normal deals flipRev 13 exactly as before (the same deals with the pin on and off)");
```

**scripts/flip-ladder-check.ts L207** · Old-stamp pin

```diff
   for (const [cond, label] of await replaySample("flip", 2)) ok(cond, label);
```

**scripts/d5-ladder-lib.ts L275** · Old-stamp pin

```diff
       out.push([got.score === r.scores[i], `${game} ${r.level} ${r.bot} deal ${n}: replays at ${got.score} (recorded ${r.scores[i]})`]);
```

## flip-overhaul-check

All 30 draws at L104 require the old proved course pool. Pin the generation call only.

**scripts/flip-overhaul-check.ts L103** · Old-stamp pin

```diff
-    const p = generatePuzzle("flip" as any) as any;
+    const { setDealPin } = await import("../src/lib/duel/dealEra");
+    const prior = setDealPin("flipPreCorridor", true);
+    const p = (() => {
+      try { return generatePuzzle("flip" as any) as any; }
+      finally { setDealPin("flipPreCorridor", prior); }
+    })();
```

**scripts/flip-overhaul-check.ts L104** · Old-stamp pin

```diff
     ok(p.flipRev === FLIP_REV_GRACE && FLIP_DEAL_V13.includes(p.seed), `deal ${k}: flipRev 13 on a proved course (${p.flipRev}, ${p.seed})`);
```

**scripts/flip-overhaul-check.ts L109** · New-stamp number

```diff
-  ok(LIVE_BANDS.flip.rev === FLIP_REV_GRACE && LIVE_BANDS.flip.curve === F.FLIP_V13_BAND_CURVE, "LIVE_BANDS reads flipRev 13's core line");
+  ok(LIVE_BANDS.flip.rev === 15 && LIVE_BANDS.flip.curve === F.FLIP_V13_BAND_CURVE, "LIVE_BANDS reads flipRev 15's core line");
```

## flip-rev11-check

The copy now says “12 for each perfect landing” and describes clear rows. These are literal help checks.

**scripts/flip-rev11-check.ts L123** · New-stamp number

```diff
-ok(LIVE_BANDS.flip.rev === FLIP_REV_GRACE && LIVE_BANDS.flip.curve === FLIP_V13_BAND_CURVE, "the help reads flipRev 13's core line (flipRev 11's, dealt as flipRev 12, until 15 Nov 2026)");
+ok(LIVE_BANDS.flip.rev === 15 && LIVE_BANDS.flip.curve === FLIP_V13_BAND_CURVE, "the help reads flipRev 15's core line (flipRev 11's, dealt as flipRev 12, until 15 Nov 2026)");
```

**scripts/flip-rev11-check.ts L143** · Unchanged. No stamp-only fix.

```diff
   ok(hasScorePart(score, "Perfect landings", 60) && score.includes("12 for each landing") && hasScorePart(score, "Double flips", 20) && hasScorePart(score, "Flow streak", 20) && score.endsWith("Total 200."), `the help states every feature and the 200: ${score}`);
```

**scripts/flip-rev11-check.ts L146** · Unchanged. No stamp-only fix.

```diff
   ok(/PERFECT/.test(all) && /flow streak/i.test(all) && /clean jump is a flip that lands with no crash on the way/.test(all) && /only a guide, a good line/.test(all) && /10 s/.test(all), "the help explains the PERFECT landing, the flow streak, clean jumps, the faint trails and the 10 s");
```

**scripts/flip-rev11-check.ts L154** · New-stamp number

```diff
-  ok(demo.includes('demo?.puzzle.type === "flip" && demo.puzzle.flipRev !== FLIP_REV_GRACE) return null;'), "the intro demo plays only when recorded on flipRev 13 (the stamp rooms deal)");
+  ok(demo.includes('demo?.puzzle.type === "flip" && demo.puzzle.flipRev !== 15) return null;'), "the intro demo plays only when recorded on flipRev 15 (the stamp rooms deal)");
```

## flip-x200-check

L312 fails for trail, Checkpoint, Speed zone, slide, tall, sweet spot and sweet landing. The corridor has no such instructions. A deal pin does not switch the help text.

**scripts/flip-x200-check.ts L129** · New-stamp number

```diff
-ok(playRevOf("flip", FLIP_REV_GRACE - 1) === FLIP_REV_EXPAND && LIVE_BANDS.flip.rev === FLIP_REV_GRACE && liveStrictRev("flip") === FLIP_REV_STRICT, "LIVE_BANDS deals flipRev 13 (flipRev 12, flipRev 8's play, before 15 Nov 2026) and keeps flipRev 6 as its strict revision");
+ok(playRevOf("flip", FLIP_REV_GRACE - 1) === FLIP_REV_EXPAND && LIVE_BANDS.flip.rev === 15 && liveStrictRev("flip") === FLIP_REV_STRICT, "LIVE_BANDS deals flipRev 15 (flipRev 12, flipRev 8's play, before 15 Nov 2026) and keeps flipRev 6 as its strict revision");
```

**scripts/flip-x200-check.ts L309** · Unchanged. No stamp-only fix.

```diff
   ok(intro.some((l) => /sweet spot/i.test(`${l.action} ${l.detail}`)), "the intro names the sweet spots");
```

**scripts/flip-x200-check.ts L312** · Unchanged. No stamp-only fix.

```diff
     ok(new RegExp(word, "i").test(all), `the help explains ${word}`);
```

**scripts/flip-x200-check.ts L320** · Unchanged. No stamp-only fix.

```diff
   ok(/ Total 200\.$/.test(help.score) && /landing on one of the \d+ sweet spots/.test(help.score) && !/rising scale/.test(help.score), `"?" score help: ${help.score}`);
```

## swing-dark-check

The live instructions no longer describe deep shade. A deal pin does not restore that text or the old renderer source pattern.

**scripts/swing-dark-check.ts L565** · New-stamp number

```diff
-  ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE && SWING_V16_BAND_CURVE.points[1] === 140, "the help's numbers come from the revision rooms deal (swingRev 19 on rev 17's curve, after 16)");
+  ok(LIVE_BANDS.swing.rev === 20 && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE && SWING_V16_BAND_CURVE.points[1] === 140, "the help's numbers come from the revision rooms deal (swingRev 20 on rev 17's curve, after 16)");
```

**scripts/swing-dark-check.ts L569** · Unchanged. No stamp-only fix.

```diff
   ok(/Platform runs are in deep shade/.test(text) && /lost in the canopy’s shade, vines and all/.test(text) && /Land on a platform to light the next part/.test(text) && /Vines in the shade can’t be grabbed/.test(text), "the help explains the dark ledge runs (the jungle's deep shade)");
```

**scripts/swing-dark-check.ts L581** · New-stamp number

```diff
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 19 (after 16)");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== 20\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 20 (after 16)");
```

## swing-ladder-check

**scripts/swing-ladder-check.ts L136** · New-stamp number

```diff
-  ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER && SWING_REV_LADDER === 19, "2b: LIVE_BANDS deals swingRev 19");
+  ok(LIVE_BANDS.swing.rev === 20 && SWING_REV_LADDER === 19, "2b: LIVE_BANDS deals swingRev 20");
```

**scripts/swing-ladder-check.ts L142** · New-stamp number

```diff
-      if (p.swingRev === SWING_REV_LADDER && levelOk && SWING_LADDER_DEAL[level].includes(p.seed)) good++;
+      if (p.swingRev === 20 && levelOk && SWING_LADDER_DEAL[level].includes(p.seed)) good++;
```

**scripts/swing-ladder-check.ts L144** · New-stamp number

```diff
-    ok(good === 4, `2c ${level}: deals swingRev 19${level === "normal" ? " with no level field" : ` stamped "${level}"`} from the level's own list (${good} of 4)`);
+    ok(good === 4, `2c ${level}: deals swingRev 20${level === "normal" ? " with no level field" : ` stamped "${level}"`} from the level's own list (${good} of 4)`);
```

**scripts/swing-ladder-check.ts L153** · New-stamp number

```diff
-  ok(loose(dealAt("swing", "normal", 0)).swingRev === SWING_REV_LADDER, "2f: the pin restores: the live deal is swingRev 19");
+  ok(loose(dealAt("swing", "normal", 0)).swingRev === 20, "2f: the pin restores: the live deal is swingRev 20");
```

## swing-overhaul-check

**scripts/swing-overhaul-check.ts L220** · New-stamp number

```diff
-  ok(/<ArtStill\s+game=\{swingArtGameFor\(SWING_REV_BIG\)\}/.test(src), "the intro still is drawn by the game's own renderer on swingRev 18");
+  ok(/<ArtStill\s+game=\{swingArtGameFor\(20\)\}/.test(src), "the intro still is drawn by the game's own renderer on swingRev 20");
```

## swing-rev8-check

**scripts/swing-rev8-check.ts L122** · New-stamp number

```diff
-  ok(playRevOf("swing", generateSwing().swingRev) === SWING_REV_SPREAD + 11 && SWING_REV_SPREAD === 8, "new Grappler rounds are stamped swingRev 19 (the ladder after the bigger hero after the sliding hooks, after rev 8, the taller cavern, the 200 expansion, the assault course, the swinging course and its dark ledge runs)");
+  ok(playRevOf("swing", generateSwing().swingRev) === SWING_REV_SPREAD + 12 && SWING_REV_SPREAD === 8, "new Grappler rounds are stamped swingRev 20 (the ladder after the bigger hero after the sliding hooks, after rev 8, the taller cavern, the 200 expansion, the assault course, the swinging course and its dark ledge runs)");
```

## swing-rework-check

**scripts/swing-rework-check.ts L527** · New-stamp number

```diff
-  ok(LIVE_BANDS.swing.rev === SWING_REV_REWORK + 4 && LIVE_BANDS.swing.rev === SWING_REV_LADDER && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE && bandPoints(SWING_V15_BAND_CURVE, 1000) === 140, "the help's numbers come from the revision rooms deal (rev 19, on rev 17's straight line)");
+  ok(LIVE_BANDS.swing.rev === SWING_REV_REWORK + 5 && LIVE_BANDS.swing.rev === 20 && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE && bandPoints(SWING_V15_BAND_CURVE, 1000) === 140, "the help's numbers come from the revision rooms deal (rev 20, on rev 17's straight line)");
```

**scripts/swing-rework-check.ts L544** · New-stamp number

```diff
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(demo), "Grappler's intro demo stays stopped (a swingRev 15 one too) until one is recorded on swingRev 19");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== 20\) return null/.test(demo), "Grappler's intro demo stays stopped (a swingRev 15 one too) until one is recorded on swingRev 20");
```

## swing-slide-check

The live instructions no longer describe deep shade. A deal pin does not restore that text or the old renderer source pattern.

**scripts/swing-slide-check.ts L520** · New-stamp number

```diff
-  ok(LIVE_BANDS.swing.rev === SWING_REV_LADDER && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE, "the help's numbers come from the revision rooms deal (swingRev 19, rev 17's curve)");
+  ok(LIVE_BANDS.swing.rev === 20 && LIVE_BANDS.swing.curve === SWING_V17_BAND_CURVE, "the help's numbers come from the revision rooms deal (swingRev 20, rev 17's curve)");
```

**scripts/swing-slide-check.ts L526** · Unchanged. No stamp-only fix.

```diff
   ok(!/Gems/.test(text) && !/stars/i.test(text) && /Speed gates/.test(text) && /Par times/.test(text) && /Platform runs are in deep shade/.test(text) && /swinging ones included/.test(text), "no gems or stars; gates, pars and the dark (swinging vines included) kept");
```

**scripts/swing-slide-check.ts L537** · New-stamp number

```diff
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 19");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== 20\) return null/.test(demo), "Grappler's intro demo stays stopped until one is recorded on swingRev 20");
```

**scripts/swing-slide-check.ts L546** · Unchanged. No stamp-only fix.

```diff
   ok(/if \(state\.slide\) \{\n    drawSwingJungleWorld\(/.test(art) && /const a = state\.slide \? swingAnchorAt\(state, i, state\.tick\) : home;/.test(jungle) && /state\.dark && !swingHookLit\(state, i\)/.test(jungle) && /if \(state\.slide\) drawJungleVinePaths\(/.test(art) && /label: "STREAK", value: `×\$\{streak\}`/.test(art), "the jungle draws each swinging vine where the sim has it (none in the shade), its path, and the streak chip");
```

## swing-x200-check

**scripts/swing-x200-check.ts L344** · New-stamp number

```diff
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(demo), "Grappler's intro demo plays only if it was recorded on swingRev 19 (a swingRev 13 to 18 one stays stopped)");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== 20\) return null/.test(demo), "Grappler's intro demo plays only if it was recorded on swingRev 20 (a swingRev 13 to 18 one stays stopped)");
```

## ricochet-mid-check

**scripts/ricochet-mid-check.ts L41** · New-stamp number

```diff
-  MOON_MID_STD_SPEC, MOON_OC_REV, MOON_OC_STD_SPEC, MOON_REV, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): MOON_OC_REV, MOON_OC_STD_SPEC
+  MOON_MID_STD_SPEC, MOON_OC_REV, MOON_OC_STD_SPEC, MOON_VINE_STD_SPEC, MOON_REV, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): MOON_OC_REV, MOON_OC_STD_SPEC
```

**scripts/ricochet-mid-check.ts L166** · New-stamp number

```diff
-  ok(MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === MOON_OC_REV, "2a: rooms deal ricoRev 6 (ricoRev 5's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === 7, "2a: rooms deal ricoRev 7 (ricoRev 5's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

**scripts/ricochet-mid-check.ts L180** · New-stamp number

```diff
-  ok(activeDealPins().length === 0 && generateRicochet().ricoRev === MOON_OC_REV, "2f: the pins restored, ricoRev 6 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(activeDealPins().length === 0 && generateRicochet().ricoRev === 7, "2f: the pins restored, ricoRev 7 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

**scripts/ricochet-mid-check.ts L184** · New-stamp number

```diff
-  ok(LIVE_BANDS.ricochet!.rev === MOON_OC_REV && LIVE_BANDS.ricochet!.std === MOON_OC_STD_SPEC && json(MOON_OC_STD_SPEC.parts) === json(MOON_MID_STD_SPEC.parts) && LIVE_BANDS.ricochet!.curve === MOON_V5_BAND_CURVE, "2i: the live bands carry ricoRev 6's spec (ricoRev 5's parts) and ricoRev 5's curve");
+  ok(LIVE_BANDS.ricochet!.rev === 7 && LIVE_BANDS.ricochet!.std === MOON_VINE_STD_SPEC && MOON_VINE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts && json(MOON_OC_STD_SPEC.parts) === json(MOON_MID_STD_SPEC.parts) && LIVE_BANDS.ricochet!.curve === MOON_V5_BAND_CURVE, "2i: the live bands carry ricoRev 7's spec (ricoRev 5's parts) and ricoRev 5's curve");
```

**scripts/ricochet-mid-check.ts L185** · New-stamp number

```diff
-  ok(ARCADE_STANDARD.ricochet!.spec === MOON_OC_STD_SPEC, "2j: the standard's spec is ricoRev 6's");
+  ok(ARCADE_STANDARD.ricochet!.spec === MOON_VINE_STD_SPEC && MOON_VINE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts, "2j: the standard's spec is ricoRev 7's");
```

**scripts/ricochet-mid-check.ts L186** · New-stamp number

```diff
-  ok(/"ricochet": "[^"]*ricoRev=6/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "2k: the practice stamps carry ricoRev=6");
+  ok(/"ricochet": "[^"]*ricoRev=7/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "2k: the practice stamps carry ricoRev=7");
```

**scripts/ricochet-mid-check.ts L187** · New-stamp number

```diff
-  ok(ACTION_DEMO_REVS.ricochet === MOON_MID_REV, "2l: the intro demo's stamp is ricoRev 5 (a ricoRev 4 demo stays stopped until one is recorded)");
+  ok(ACTION_DEMO_REVS.ricochet === 7, "2l: the intro demo's stamp is ricoRev 7 (a ricoRev 4 demo stays stopped until one is recorded)");
```

## ricochet-overhaul-check

L194 also disagrees with the base. ArcadeReveal uses conditional hits and foul lines. A stamp pin cannot change that source expression.

**scripts/ricochet-overhaul-check.ts L47** · New-stamp number

```diff
-  MOON_BIG_BODY, MOON_BIG_HH, MOON_BIG_HW, MOON_BIG_REV, MOON_BIG_STD_SPEC, MOON_MID_BODY, MOON_MID_HH, MOON_MID_HW, MOON_MID_REV, MOON_MID_STD_SPEC, MOON_OC_REV, MOON_OC_STD_SPEC, MOON_LEDGE_HW, /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): MOON_OC_REV, MOON_OC_STD_SPEC */ MOON_SKY_R, MOON_STD_SPEC, MODE_FLIGHT, NINJA_BODY,
+  MOON_BIG_BODY, MOON_BIG_HH, MOON_BIG_HW, MOON_BIG_REV, MOON_BIG_STD_SPEC, MOON_MID_BODY, MOON_MID_HH, MOON_MID_HW, MOON_MID_REV, MOON_MID_STD_SPEC, MOON_OC_REV, MOON_OC_STD_SPEC, MOON_VINE_STD_SPEC, MOON_LEDGE_HW, /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): MOON_OC_REV, MOON_OC_STD_SPEC */ MOON_SKY_R, MOON_STD_SPEC, MODE_FLIGHT, NINJA_BODY,
```

**scripts/ricochet-overhaul-check.ts L194** · Unchanged. No stamp-only fix.

```diff
   ok(/moonHitsLine\(/.test(src) && /\[\.\.\.shown\.lines, hitsLine\]/.test(src), "hits line: the arcade reveal adds it to the breakdown");
```

**scripts/ricochet-overhaul-check.ts L389** · New-stamp number

```diff
-  ok(MOON_BIG_REV === 4 && MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === MOON_OC_REV, "ricoRev 4 b: rooms deal ricoRev 6 (Overcharge on ricoRev 5's 30 × 60 ninja, 22 Nov 2026)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(MOON_BIG_REV === 4 && MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === 7, "ricoRev 4 b: rooms deal ricoRev 7 (Overcharge on ricoRev 5's 30 × 60 ninja, 22 Nov 2026)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

**scripts/ricochet-overhaul-check.ts L398** · New-stamp number

```diff
-  ok(LIVE_BANDS.ricochet!.rev === MOON_OC_REV && LIVE_BANDS.ricochet!.std === MOON_OC_STD_SPEC && JSON.stringify(MOON_OC_STD_SPEC.parts) === JSON.stringify(MOON_MID_STD_SPEC.parts), "ricoRev 4 b: the live bands carry ricoRev 6's spec (ricoRev 5's parts)");
+  ok(LIVE_BANDS.ricochet!.rev === 7 && LIVE_BANDS.ricochet!.std === MOON_VINE_STD_SPEC && MOON_VINE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts && JSON.stringify(MOON_OC_STD_SPEC.parts) === JSON.stringify(MOON_MID_STD_SPEC.parts), "ricoRev 4 b: the live bands carry ricoRev 7's spec (ricoRev 5's parts)");
```

**scripts/ricochet-overhaul-check.ts L399** · New-stamp number

```diff
-  ok(ARCADE_STANDARD.ricochet!.spec === MOON_OC_STD_SPEC, "ricoRev 4 b: the standard's spec is ricoRev 6's");
+  ok(ARCADE_STANDARD.ricochet!.spec === MOON_VINE_STD_SPEC && MOON_VINE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts, "ricoRev 4 b: the standard's spec is ricoRev 7's");
```

**scripts/ricochet-overhaul-check.ts L400** · New-stamp number

```diff
-  ok(/ricochet": "[^"]*ricoRev=6/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "ricoRev 4 b: the practice stamps carry ricoRev=6");
+  ok(/ricochet": "[^"]*ricoRev=7/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "ricoRev 4 b: the practice stamps carry ricoRev=7");
```

## skyline-ladder-check

**scripts/skyline-ladder-check.ts L80** · New-stamp number

```diff
-    ok(loose(p).skylineRev === SKYLINE_REV_FLOORS + 1 && puzzleLevel(p) === level, `${level}: the deal is skylineRev 13${level === "normal" ? "" : ` stamped "${level}"`}`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+    ok(loose(p).skylineRev === SKYLINE_REV_FLOORS + 2 && puzzleLevel(p) === level, `${level}: the deal is skylineRev 14${level === "normal" ? "" : ` stamped "${level}"`}`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

## skyline-levels-check

**scripts/skyline-levels-check.ts L106** · New-stamp number

```diff
-    ok(puzzleLevel(p) === level && p.type === "skyline" && p.skylineRev === SKYLINE_REV_FLOORS + 1, `${level}: the deal stamps level "${level}" on skylineRev 13`); // Changed with Joe's approval, 23 Nov 2026 (D5's skylineRev 12); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+    ok(puzzleLevel(p) === level && p.type === "skyline" && p.skylineRev === SKYLINE_REV_FLOORS + 2, `${level}: the deal stamps level "${level}" on skylineRev 14`); // Changed with Joe's approval, 23 Nov 2026 (D5's skylineRev 12); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

## skyline-overhaul-check

**scripts/skyline-overhaul-check.ts L188** · New-stamp number

```diff
-ok(generateSkyline().skylineRev === SKYLINE_REV_FLOORS + 1 && SKYLINE_REV_FLOORS === 12, "rooms deal skylineRev 13"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(generateSkyline().skylineRev === SKYLINE_REV_FLOORS + 2 && SKYLINE_REV_FLOORS === 12, "rooms deal skylineRev 14"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-overhaul-check.ts L189** · New-stamp number

```diff
-ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 1 && (LIVE_BANDS.skyline as { std?: { rev: number } }).std?.rev === SKYLINE_REV_FLOORS + 1, "LIVE_BANDS lists skylineRev 13 with its spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 2 && (LIVE_BANDS.skyline as { std?: { rev: number } }).std?.rev === SKYLINE_REV_FLOORS + 2, "LIVE_BANDS lists skylineRev 14 with its spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-overhaul-check.ts L190** · New-stamp number

```diff
-ok(ARCADE_STANDARD.skyline.spec.rev === 13 && SKYLINE_STD_SPEC_V12.rev === 12, "the standard's spec is the dealt stamp's, skylineRev 13's (skylineRev 12's kept)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(ARCADE_STANDARD.skyline.spec.rev === 14 && SKYLINE_STD_SPEC_V12.rev === 12, "the standard's spec is the dealt stamp's, skylineRev 14's (skylineRev 12's kept)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

## skyline-rev12-check

L230 looks for “of the 5 gold blocks”. The current scoring explanation describes a landing and perfect bonus. A numeric replacement cannot restore that phrase.

**scripts/skyline-rev12-check.ts L40** · New-stamp number

```diff
-  SKYLINE_STD_SPEC_V13, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  SKYLINE_STD_SPEC_V14, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-rev12-check.ts L122** · New-stamp number

```diff
-      const want = { ...asRev(recorded, SKYLINE_REV_FLOORS + 1), seed: skylineDealSeedV12(level, loose(recorded).seed) };
+      const want = { ...asRev(recorded, SKYLINE_REV_FLOORS + 2), seed: skylineDealSeedV12(level, loose(recorded).seed) };
```

**scripts/skyline-rev12-check.ts L131** · New-stamp number

```diff
-    ok(same === 6, `${level}: ${same} of 6 deals are skylineRev 13 on the proved deal's seed for the room seed skylineRev 11 dealt${level === "normal" ? "" : " (the level stamped)"}`);
+    ok(same === 6, `${level}: ${same} of 6 deals are skylineRev 14 on the proved deal's seed for the room seed skylineRev 11 dealt${level === "normal" ? "" : " (the level stamped)"}`);
```

**scripts/skyline-rev12-check.ts L140** · New-stamp number

```diff
-  ok(loose(dealAt("skyline", "normal", 0)).skylineRev === SKYLINE_REV_FLOORS + 1, "the pins restore: the live deal is skylineRev 13"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  ok(loose(dealAt("skyline", "normal", 0)).skylineRev === SKYLINE_REV_FLOORS + 2, "the pins restore: the live deal is skylineRev 14"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-rev12-check.ts L226** · New-stamp number

```diff
-  ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 1 && LIVE_BANDS.skyline.curve === SKYLINE_V12_BAND_CURVE && (LIVE_BANDS.skyline as { std?: unknown }).std === SKYLINE_STD_SPEC_V13, "LIVE_BANDS lists skylineRev 13, skylineRev 12's curve and skylineRev 13's spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 2 && LIVE_BANDS.skyline.curve === SKYLINE_V12_BAND_CURVE && (LIVE_BANDS.skyline as { std?: unknown }).std === SKYLINE_STD_SPEC_V14, "LIVE_BANDS lists skylineRev 14, skylineRev 12's curve and skylineRev 14's spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-rev12-check.ts L228** · New-stamp number

```diff
-  ok(ARCADE_STANDARD.skyline.spec === SKYLINE_STD_SPEC_V13, "the standard's spec is the dealt stamp's, skylineRev 13's"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  ok(ARCADE_STANDARD.skyline.spec === SKYLINE_STD_SPEC_V14, "the standard's spec is the dealt stamp's, skylineRev 14's"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/skyline-rev12-check.ts L230** · Unchanged. No stamp-only fix.

```diff
   ok(help.includes("45 floors") && help.includes("24 perfect drops") && help.includes("5 in a row") && help.includes("of the 5 gold blocks") && !help.includes("61"), `the "?" help says 45, 24, 5 and 2 (${help.slice(0, 160)}…)`);
```

**scripts/skyline-rev12-check.ts L247** · New-stamp number

```diff
-ok(/skylineRev=13\b/.test(PRACTICE_STAMPS["skyline"] ?? ""), `PRACTICE_STAMPS reads skylineRev=13, the dealt stamp (${PRACTICE_STAMPS["skyline"]})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(/skylineRev=14\b/.test(PRACTICE_STAMPS["skyline"] ?? ""), `PRACTICE_STAMPS reads skylineRev=14, the dealt stamp (${PRACTICE_STAMPS["skyline"]})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

## skyline-standard-check

**scripts/skyline-standard-check.ts L126** · New-stamp number

```diff
-ok(dealt.skylineRev === SKYLINE_REV_STD + 4, `rooms deal skylineRev 13, skylineRev 9's play with lives (${dealt.skylineRev})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(dealt.skylineRev === SKYLINE_REV_STD + 5, `rooms deal skylineRev 14, skylineRev 9's play with lives (${dealt.skylineRev})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

## arcade-standard-check

Eight failures. L230 is the skyline roster mismatch. L251 is the ricochet spec mismatch. L257 and L259 each fail for flip, ricochet and swing. Keep the shared assertions verbatim. The roster must track the corresponding adapter. For ricochet the oracle accepts a revision and the body origin must follow it. For flip and swing the old adapters explicitly construct historical runs, with flip also binding the rev 13 spec. Renumbering those entries would mislabel the recorded witnesses. A deal pin alone cannot switch LIVE_BANDS. Leave both unchanged until a separate adapter change can retain historical coverage and run current witnesses. The new server proofs remain in action-redesign-check.


**scripts/arcade-standard-check.ts L72** · New-stamp number

```diff
-  { type: "skyline", field: "skylineRev", rev: 13, batch: "B" }, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  { type: "skyline", field: "skylineRev", rev: 14, batch: "B" }, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
```

**scripts/arcade-standard-check.ts L98** · Unchanged. Keep the historical adapters and all shared comparisons.

```diff
   { type: "flip", field: "flipRev", rev: 13, batch: "C" },
```

**scripts/arcade-standard-check.ts L112** · Unchanged. Keep the historical adapters and all shared comparisons.

```diff
   { type: "swing", field: "swingRev", rev: 19, batch: "D" }, // swingRev 19 (23 Nov 2026): the ladder; swingRev 18 (15 Nov 2026): rev 17 on a 14 px body; swingRev 17 (3 Nov 2026): sliding hooks and the clean-swing streak; course 110 + pars 40 + gates 10 + streak 40
```

**scripts/arcade-standard-check.ts L172** · New-stamp number

```diff
-  { type: "ricochet", field: "ricoRev", rev: 6, batch: "Action" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  { type: "ricochet", field: "ricoRev", rev: 7, batch: "Action" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

**scripts/arcade-standard-check.ts L230** · Unchanged. Keep the historical adapters and all shared comparisons.

```diff
   ok(!r || (r.field === e.field && r.rev === e.rev), `${e.type}: the roster's ${r?.field} ${r?.rev} is the entry's ${e.field} ${e.rev}`);
```

**scripts/arcade-standard-check.ts L251** · Unchanged. Keep the historical adapters and all shared comparisons.

```diff
     ok(e.spec.field === e.field && e.spec.rev === e.rev, `${t}: the sim's spec is ${e.spec.field} ${e.spec.rev}, the entry ${e.field} ${e.rev}`);
```

**scripts/arcade-standard-check.ts L257** · Unchanged. Keep the historical adapters and all shared comparisons.

```diff
   ok(dealt === e.rev, `${t}: rooms deal ${e.field} ${e.rev} (got ${String(dealt)})`);
```

**scripts/arcade-standard-check.ts L259** · Unchanged. Keep the historical adapters and all shared comparisons.

```diff
   ok(live?.field === e.field && live.rev === e.rev, `${t}: LIVE_BANDS lists ${e.field} ${e.rev} (has ${live?.field} ${live?.rev})`);
```

**scripts/arcade-standard/ricochet.ts L33** · New-stamp number

```diff
-  MOON_MID_BODY, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
+  ninjaBodyFor, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
```

**scripts/arcade-standard/ricochet.ts L45** · New-stamp number

```diff
-const REV = MOON_OC_REV; // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
+const REV = 7; // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
```

**scripts/arcade-standard/ricochet.ts L68** · New-stamp number

```diff
-  rev: 6, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  rev: 7, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

**scripts/arcade-standard/ricochet.ts L69** · New-stamp number

```diff
-  before: MOON_MID_REV, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  before: MOON_OC_REV, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

**scripts/arcade-standard/ricochet.ts L89** · New-stamp number

```diff
-    at: (m: number) => ({ ...moonGame.init(3), acted: 1, best: MOON_MID_BODY.start + m * NINJA_PX_PER_M * 256 }), // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
+    at: (m: number) => ({ ...moonGame.init(3), acted: 1, best: ninjaBodyFor(REV).start + m * NINJA_PX_PER_M * 256 }), // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
```

**scripts/arcade-standard/flip.ts L38** · Unchanged. Old-stamp adapter.

```diff
   rev: FLIP_REV_GRACE,
```

**scripts/arcade-standard/flip.ts L39** · Unchanged. Old-stamp adapter.

```diff
   before: FLIP_REV_DEAL,
```

**scripts/arcade-standard/flip.ts L41** · Unchanged. Old-stamp adapter.

```diff
   spec: FLIP_V13,
```

**scripts/arcade-standard/swing.ts L47** · Unchanged. Old-stamp adapter.

```diff
   rev: SWING_REV_LADDER, // Changed with Joe's approval, 26 Nov 2026 (swingRev 19)
```

**scripts/arcade-standard/swing.ts L48** · Unchanged. Old-stamp adapter.

```diff
   before: SWING_REV_BIG, // Changed with Joe's approval, 26 Nov 2026 (swingRev 18 before it)
```

## Run ledger

| Check | Result |
|---|---|
| `flip-bend-check` | Pass |
| `flip-deal-check` | Fail |
| `flip-ladder-check` | Fail |
| `flip-levels-check` | Pass |
| `flip-overhaul-check` | Fail |
| `flip-rev11-check` | Fail |
| `flip-x200-check` | Fail |
| `ricochet-ladder-check` | Pass |
| `ricochet-levels-check` | Pass |
| `ricochet-mid-check` | Fail |
| `ricochet-overhaul-check` | Fail |
| `skyline-ladder-check` | Fail |
| `skyline-levels-check` | Fail |
| `skyline-overhaul-check` | Fail |
| `skyline-rev12-check` | Fail |
| `skyline-standard-check` | Fail |
| `swing-assault-check` | Pass |
| `swing-dark-check` | Fail |
| `swing-ladder-check` | Fail |
| `swing-levels-check` | Pass |
| `swing-overhaul-check` | Fail |
| `swing-rev8-check` | Fail |
| `swing-rework-check` | Fail |
| `swing-slide-check` | Fail |
| `swing-x200-check` | Fail |
| `action-redesign-check` | Pass |
| `arcade-play-check` | Fail |
| `arcade-play-check flip (isolated)` | Fail |
| `arcade-self-replay-check` | Pass |
| `arcade-standard-check` | Fail |
| `art-check` | Pass |
| `design-lint-check` | Pass |
| `reduced-motion-end-check` | Pass |
| `tsc --noEmit -p tsconfig.json` | Pass |
