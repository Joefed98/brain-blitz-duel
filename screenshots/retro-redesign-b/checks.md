# Existing check review · Round 3

**No proposed replacement has been applied.** The only addition to an existing check in Round 3 is a new self-replay entry at the end of the roster. The original 32 proposals are retained, with the four Spacewalk live stamp comparisons updated to 17. The 70-unit curve is still CROSS_V16_BAND_CURVE. Four further line proposals below restore historical inputs or import the pin helper. The original report is available at [beeb3fe17](https://github.com/Joefed98/brain-blitz-duel/blob/beeb3fe17/screenshots/retro-redesign-b/checks.md).

[Implementation and experiment evidence](round3.md) · [Ready investigation](#ready-investigation) · [Verification](#command-results)

Each entry gives the file and one-based line, then the exact current source on the minus line and exact proposed text on the plus line. For protected lines the replacement is identical. These are review pairs, not an executable patch. Comments in the source are historical and confer no approval for a change here.

Only new live stamp values and their own curves, or restoring a historical input, are candidates. The extra bottom-clearance run hit a 90 s Ready timeout for Spacewalk on the cold start. On retry Fission timed out first and Spacewalk was measured. Between these runs all three were measured. Both outputs appear below. No test threshold, help expectation, demo eligibility, layout assertion or historical proof is proposed for relaxation. Repeated failures at the same source line appear separately in the output below. A candidate alone does not imply that the suite would pass.

### scripts/cross-ladder-check.ts:94

**Candidate · pending**  Match crossRev 17 in the live band registry.

```diff
-  ok(LIVE_BANDS.cross.rev === CROSS_REV_LIGHT + 2, "LIVE_BANDS names crossRev 15, Normal's crossRev 13 play with Overcharge"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok(LIVE_BANDS.cross.rev === CROSS_REV_LIGHT + 4, "LIVE_BANDS names crossRev 17"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

### scripts/cross-rev11-check.ts:60

**Candidate · pending**  Supply the new live curve symbol while retaining the historical curve for its own proof.

```diff
-  CROSS_V11_BAND_CURVE,
+  CROSS_V11_BAND_CURVE, CROSS_V16_BAND_CURVE,
```

### scripts/cross-rev11-check.ts:181

**Candidate · pending**  Match crossRev 17 in the current room generator.

```diff
-  ok((generatePuzzle("cross") as any).crossRev === CROSS_REV_FLOW + 4 && CROSS_REV_FLOW === CROSS_REV_STD + 1, "rooms deal crossRev 15, crossRev 13's play with Overcharge on crossRev 12's rules (crossRev 10 before 3 Nov 2026)");
+  ok((generatePuzzle("cross") as any).crossRev === CROSS_REV_FLOW + 6 && CROSS_REV_FLOW === CROSS_REV_STD + 1, "rooms deal crossRev 17 and the flow stamp follows standard");
```

### scripts/cross-rev11-check.ts:182

**Candidate · pending**  Match crossRev 17 in the live registry with the unchanged 70-unit curve. Line 183 still proves the old curve.

```diff
-  ok(LIVE_BANDS.cross.rev === CROSS_REV_FLOW + 4 && LIVE_BANDS.cross.curve === CROSS_V11_BAND_CURVE, "LIVE_BANDS deals crossRev 15 on crossRev 11's core line");
+  ok(LIVE_BANDS.cross.rev === CROSS_REV_FLOW + 6 && LIVE_BANDS.cross.curve === CROSS_V16_BAND_CURVE, "LIVE_BANDS deals crossRev 17 on its 70-unit core line");
```

### scripts/cross-rev11-check.ts:192

**Protected · no edit**  Protected copy check. The current game has a 1.5 s streak allowance, a 30 point cap and no close calls.

```diff
-  ok(help.how.some((l) => l.action.startsWith("No-stop streak") && l.detail.includes("0.5 s") && l.detail.includes(`adds ${CROSS_V11_FLOW_EACH}, up to ${CROSS_V11_FLOW_MAX}`)), "the help states the no-stop rule: half a second, 10 each, up to 40");
+  ok(help.how.some((l) => l.action.startsWith("No-stop streak") && l.detail.includes("0.5 s") && l.detail.includes(`adds ${CROSS_V11_FLOW_EACH}, up to ${CROSS_V11_FLOW_MAX}`)), "the help states the no-stop rule: half a second, 10 each, up to 40");
```

### scripts/cross-rev11-check.ts:194

**Protected · no edit**  Protected copy check. The current game has a 1.5 s streak allowance, a 30 point cap and no close calls.

```diff
-  ok(intro.length <= 90 && /no-stop/.test(intro) && !/coin/i.test(intro) && /close calls/.test(intro) && /hits cost/.test(intro) && intro.endsWith("Up to 200."), `the intro line (${intro.length} characters): ${intro}`);
+  ok(intro.length <= 90 && /no-stop/.test(intro) && !/coin/i.test(intro) && /close calls/.test(intro) && /hits cost/.test(intro) && intro.endsWith("Up to 200."), `the intro line (${intro.length} characters): ${intro}`);
```

### scripts/cross-x200-check.ts:199

**Candidate · pending**  Match crossRev 17 in the current room generator.

```diff
-  ok(generateCross().crossRev === CROSS_REV_FLOW + 4, "rooms deal crossRev 15 (crossRev 13's play with Overcharge: crossRev 12's rules on lighter traffic), the no-stop streak on crossRev 9's world"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok(generateCross().crossRev === CROSS_REV_FLOW + 6, "rooms deal crossRev 17"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

### scripts/wavefront-expand-check.ts:153

**Candidate · pending**  Practice now generates 18.

```diff
-ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_CHARGE + 2, "practice's definition deals wavRev 16 (wavRev 11's play on the standard, plus the charged shot, larger hit cells and the wider formation)");
+ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_CHARGE + 4, "practice's definition deals wavRev 18");
```

### scripts/wavefront-phone-check.ts:56

**Candidate · pending**  Supply the new live curve symbol while retaining the historical curve for its own proof.

```diff
-  WAV_V12_BAND_CURVE,
+  WAV_V12_BAND_CURVE, WAV_V18_BAND_CURVE,
```

### scripts/wavefront-phone-check.ts:111

**Candidate · pending**  Practice now generates 18.

```diff
-ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_STD + 4, "practice's definition deals wavRev 16 (wavRev 15 with the wider formation)");
+ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_STD + 6, "practice's definition deals wavRev 18");
```

### scripts/wavefront-phone-check.ts:112

**Candidate · pending**  Current live revision and its 130 point core curve. Keep strictRev and the old curve proof at line 360.

```diff
-ok(LIVE_BANDS.wavefront.rev === WAV_REV_OVERCHARGE && LIVE_BANDS.wavefront.curve === WAV_V12_BAND_CURVE && LIVE_BANDS.wavefront.strictRev === WAV_REV_STRICT, "LIVE_BANDS: wavRev 17 on WAV_V12_BAND_CURVE, wavRev 8 its strictRev"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok(LIVE_BANDS.wavefront.rev === 18 && LIVE_BANDS.wavefront.curve === WAV_V18_BAND_CURVE && LIVE_BANDS.wavefront.strictRev === WAV_REV_STRICT, "LIVE_BANDS: wavRev 18 on WAV_V18_BAND_CURVE, wavRev 8 its strictRev"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/wavefront-wide-check.ts:116

**Candidate · pending**  Current room stamp. Keep proved seed membership.

```diff
-    ok(p["wavRev"] === WAV_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && listOf(level).includes(p["seed"] as number), `${level} deals wavRev 17 (wavRev 16's play with Overcharge) on a proved seed (wavRev ${String(p["wavRev"])})`);
+    ok(p["wavRev"] === 18 /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && listOf(level).includes(p["seed"] as number), `${level} deals wavRev 18 on a proved seed (wavRev ${String(p["wavRev"])})`);
```

### scripts/wavefront-wide-check.ts:141

**Candidate · pending**  Restore the current stamp after the historical pins.

```diff
-  ok(after["wavRev"] === WAV_REV_OVERCHARGE, "the pins restore: wavRev 17 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(after["wavRev"] === 18, "the pins restore: wavRev 18 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/wavefront-wide-check.ts:142

**Candidate · pending**  Current live band stamp.

```diff
-  ok(LIVE_BANDS.wavefront.rev === WAV_REV_OVERCHARGE, `LIVE_BANDS names wavRev 17 (${LIVE_BANDS.wavefront.rev})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(LIVE_BANDS.wavefront.rev === 18, `LIVE_BANDS names wavRev 18 (${LIVE_BANDS.wavefront.rev})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/wavefront-wide-check.ts:143

**Candidate · pending**  Current practice stamp string.

```diff
-  ok(/wavRev=17\b/.test(PRACTICE_STAMPS["wavefront"] ?? ""), `the practice stamps name wavRev 17 (${PRACTICE_STAMPS["wavefront"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(/wavRev=18\b/.test(PRACTICE_STAMPS["wavefront"] ?? ""), `the practice stamps name wavRev 18 (${PRACTICE_STAMPS["wavefront"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/wavefront-wide-check.ts:144

**Protected · no edit**  Demo playback eligibility is a behavior contract. The redesign accepts only its own demo. Changing which historical demos must play needs separate review.

```diff
-  ok(demoRevAccepted("wavefront", WAV_REV_WIDE) && !demoRevAccepted("wavefront", WAV_REV_BIG), "only an intro demo recorded on wavRev 16 plays (a wavRev 15 demo shows the narrower formation)");
+  ok(demoRevAccepted("wavefront", WAV_REV_WIDE) && !demoRevAccepted("wavefront", WAV_REV_BIG), "only an intro demo recorded on wavRev 16 plays (a wavRev 15 demo shows the narrower formation)");
```

### scripts/wavefront-wide-check.ts:383

**Candidate · pending**  Count every draw outside revision 18.

```diff
-      if (p["wavRev"] !== WAV_REV_OVERCHARGE) wrongRev += 1; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+      if (p["wavRev"] !== 18) wrongRev += 1; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/wavefront-wide-check.ts:387

**Candidate · pending**  Name the measured revision. The allowed mismatch count stays zero.

```diff
-  ok(wrongRev === 0, `every deal is wavRev 17 (${wrongRev} not)`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(wrongRev === 0, `every deal is wavRev 18 (${wrongRev} not)`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/burst-standard-check.ts:117

**Candidate · pending**  Current room stamp, retaining the level and any historical relationships.

```diff
-ok(generateBurst().burstRev === BURST_REV_OVERCHARGE && (generatePuzzle("burst") as { burstRev?: number }).burstRev === BURST_REV_OVERCHARGE, "rooms deal burstRev 15 (burstRev 14's play with Overcharge; burstRev 13's rules with the middle atoms; burstRev 11 before the Retro overhaul)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok(generateBurst().burstRev === 16 && (generatePuzzle("burst") as { burstRev?: number }).burstRev === 16, "rooms deal burstRev 16"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/burst-standard-check.ts:118

**Candidate · pending**  Current practice definition or cache stamp.

```diff
-ok((burstPuzzle.generate() as { burstRev?: number }).burstRev === BURST_REV_SMALL, "the practice definition deals burstRev 14");
+ok((burstPuzzle.generate() as { burstRev?: number }).burstRev === 16, "the practice definition deals burstRev 16");
```

### scripts/burst-standard-check.ts:119

**Candidate · pending**  Current LIVE_BANDS revision. Preserve all other conditions.

```diff
-ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 10's core line, dealt as burstRev 15; ROUND_MAX 200"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok(LIVE_BANDS.burst.rev === 16 && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 10's core line, dealt as burstRev 16; ROUND_MAX 200"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/fission-carry-check.ts:80

**Candidate · pending**  Current room stamp, retaining the level and any historical relationships.

```diff
-ok(generateBurst().burstRev === BURST_REV_OVERCHARGE, "rooms deal burstRev 15 (burstRev 14's play with Overcharge; burstRev 13 with the middle atoms; burstRev 11 before the Retro overhaul; was 9)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok(generateBurst().burstRev === 16, "rooms deal burstRev 16"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/fission-carry-check.ts:81

**Candidate · pending**  Current LIVE_BANDS revision. Preserve all other conditions.

```diff
-ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE && roundMaxFor("burst") === 200, "LIVE_BANDS deals burstRev 15 (was 9); ROUND_MAX 200"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok(LIVE_BANDS.burst.rev === 16 && roundMaxFor("burst") === 200, "LIVE_BANDS deals burstRev 16 (was 9); ROUND_MAX 200"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/burst-small-check.ts:131

**Candidate · pending**  Current room stamp, retaining the level and any historical relationships.

```diff
-  ok(generateBurst().burstRev === BURST_REV_OVERCHARGE && (generatePuzzle("burst") as any).burstRev === BURST_REV_OVERCHARGE, "rooms deal burstRev 15 (burstRev 14's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(generateBurst().burstRev === 16 && (generatePuzzle("burst") as any).burstRev === 16, "rooms deal burstRev 16"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/burst-small-check.ts:134

**Candidate · pending**  Current room stamp, retaining the level and any historical relationships.

```diff
-    ok(p.burstRev === BURST_REV_OVERCHARGE && p.level === level, `${level}: the level deal is burstRev 15 (${p.burstRev}, ${p.level})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+    ok(p.burstRev === 16 && p.level === level, `${level}: the level deal is burstRev 16 (${p.burstRev}, ${p.level})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/burst-small-check.ts:140

**Candidate · pending**  Restore the revision 15 side of the twelve paired draws without changing the random stream.

```diff
-      const live = withSeededRandom(9000 + n, () => generatePuzzle("burst", opts as never)) as any;
+      const live = withSeededRandom(9000 + n, () => withDealOptions({ pins: ["burstPreRedesign"] }, () => generatePuzzle("burst", opts as never))) as any;
```

### scripts/burst-small-check.ts:147

**Protected · no edit**  Keep the original seed mapping, entire payload and era comparison. Pin its input at line 140.

```diff
-      ok(a === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && b === BURST_REV_BIG && sa === burstDealSeedV14(sb, level) && list.includes(sa) && sorted(restLive) === sorted(restPinned), `${level} deal ${n}: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (${a} → ${b}, seed ${sa} / ${sb})`);
+      ok(a === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && b === BURST_REV_BIG && sa === burstDealSeedV14(sb, level) && list.includes(sa) && sorted(restLive) === sorted(restPinned), `${level} deal ${n}: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (${a} → ${b}, seed ${sa} / ${sb})`);
```

### scripts/burst-small-check.ts:153

**Candidate · pending**  Current LIVE_BANDS revision. Preserve all other conditions.

```diff
-  ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && LIVE_BANDS.burst.strictRev === BURST_REV_STRICT && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 14 (burstRev 10's core line, the same strict revision); ROUND_MAX 200");
+  ok(LIVE_BANDS.burst.rev === 16 /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && LIVE_BANDS.burst.strictRev === BURST_REV_STRICT && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 16 (burstRev 10's core line, the same strict revision); ROUND_MAX 200");
```

### scripts/burst-small-check.ts:154

**Candidate · pending**  Current practice definition or cache stamp.

```diff
-  ok((burstPuzzle.generate() as any).burstRev === BURST_REV_SMALL, "the practice definition deals burstRev 14");
+  ok((burstPuzzle.generate() as any).burstRev === 16, "the practice definition deals burstRev 16");
```

### scripts/burst-small-check.ts:156

**Candidate · pending**  Match the actual intro art and world stamp in both exact source expressions.

```diff
-  ok(/game=\{burstArtGameFor\(BURST_REV_SMALL\)\}/.test(page) && /worldH=\{burstWorldHFor\(BURST_REV_SMALL\)\}/.test(page), "the intro still is drawn on burstRev 14");
+  ok(/game=\{burstArtGameFor\(BURST_REV_RETRO\)\}/.test(page) && /worldH=\{burstWorldHFor\(BURST_REV_RETRO\)\}/.test(page), "the intro still is drawn on burstRev 16");
```

### scripts/burst-small-check.ts:157

**Protected · no edit**  Demo playback eligibility is a behavior contract. The redesign accepts only its own demo. Changing which historical demos must play needs separate review.

```diff
-  ok(JSON.stringify(SAME_PLAY_DEMO_REVS.burst) === JSON.stringify([BURST_REV_SMALL, BURST_REV_OVERCHARGE]) && demoRevAccepted("burst", BURST_REV_SMALL) && !demoRevAccepted("burst", BURST_REV_BIG), "only an intro demo recorded on burstRev 14 or 15 plays (burstRev 13's stopped)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(JSON.stringify(SAME_PLAY_DEMO_REVS.burst) === JSON.stringify([BURST_REV_SMALL, BURST_REV_OVERCHARGE]) && demoRevAccepted("burst", BURST_REV_SMALL) && !demoRevAccepted("burst", BURST_REV_BIG), "only an intro demo recorded on burstRev 14 or 15 plays (burstRev 13's stopped)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/burst-small-check.ts:158

**Candidate · pending**  Current practice definition or cache stamp.

```diff
-  ok(/burstRev=15\b/.test(PRACTICE_STAMPS.burst ?? ""), `the practice stamps name burstRev 15 (${PRACTICE_STAMPS.burst})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(/burstRev=16\b/.test(PRACTICE_STAMPS.burst ?? ""), `the practice stamps name burstRev 16 (${PRACTICE_STAMPS.burst})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/burst-small-check.ts:286

**Candidate · pending**  Restore the revision 15 oracle input. The pin returns seed 1719686143 and 200 in both graders. The new bank returns 974707114, which the old log cannot prove.

```diff
-  const puzzle = dealAt("burst", "normal", PERFECT_DEAL);
+  const puzzle = withDealOptions({ pins: ["burstPreRedesign"] }, () => dealAt("burst", "normal", PERFECT_DEAL));
```

### scripts/burst-small-check.ts:288

**Protected · no edit**  Preserve the historical oracle, seed, full score, penalties and completion conditions. Restore its deal at line 286.

```diff
-  ok(seed === PERFECT_DEAL_SEED && (puzzle as any).burstRev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */, `deal ${PERFECT_DEAL} is burstRev 15 on seed ${PERFECT_DEAL_SEED} (${(puzzle as any).burstRev}, ${seed})`);
+  ok(seed === PERFECT_DEAL_SEED && (puzzle as any).burstRev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */, `deal ${PERFECT_DEAL} is burstRev 15 on seed ${PERFECT_DEAL_SEED} (${(puzzle as any).burstRev}, ${seed})`);
```

### scripts/burst-small-check.ts:293

**Protected · no edit**  Preserve the historical oracle, seed, full score, penalties and completion conditions. Restore its deal at line 286.

```diff
-  ok(g.score === 200 && replay.score === 200 && !replay.flagged, `the oracle's run scores 200 through gradeAnswer and the server replay (${g.score}, ${replay.score})`);
+  ok(g.score === 200 && replay.score === 200 && !replay.flagged, `the oracle's run scores 200 through gradeAnswer and the server replay (${g.score}, ${replay.score})`);
```

### scripts/burst-small-check.ts:294

**Protected · no edit**  Preserve the historical oracle, seed, full score, penalties and completion conditions. Restore its deal at line 286.

```diff
-  ok(p.core === BURST_V10_PARTS.core && p.clear === BURST_V10_PARTS.clear && p.gold === BURST_V10_PARTS.gold && p.lives === 0 && p.misses === 0, `every part at its maximum, no penalty (${JSON.stringify(p)})`);
+  ok(p.core === BURST_V10_PARTS.core && p.clear === BURST_V10_PARTS.clear && p.gold === BURST_V10_PARTS.gold && p.lives === 0 && p.misses === 0, `every part at its maximum, no penalty (${JSON.stringify(p)})`);
```

### scripts/burst-small-check.ts:296

**Protected · no edit**  Preserve the historical oracle, seed, full score, penalties and completion conditions. Restore its deal at line 286.

```diff
-  ok(state.done === 1 && state.lives === BURST_LIVES && state.hits === BURST_V10_ATOMS && burstGoldenCount(state) >= BURST_V14_GOLD_FULL && (state.clearPts ?? 0) >= BURST_V14_CLEAR_FULL && (state.clearPts ?? 0) <= BURST_V10_CLEAR_PER_WAVE * 5, "a complete run: 87 atoms, the wave clears and golden atoms full, no life lost");
+  ok(state.done === 1 && state.lives === BURST_LIVES && state.hits === BURST_V10_ATOMS && burstGoldenCount(state) >= BURST_V14_GOLD_FULL && (state.clearPts ?? 0) >= BURST_V14_CLEAR_FULL && (state.clearPts ?? 0) <= BURST_V10_CLEAR_PER_WAVE * 5, "a complete run: 87 atoms, the wave clears and golden atoms full, no life lost");
```

### scripts/retro-overhaul-check.ts:289

**Candidate · pending**  Current room stamp, retaining the level and any historical relationships.

```diff
-  ok((generatePuzzle("burst") as any).burstRev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && BURST_REV_SMALL === BURST_REV_BIG + 1 && BURST_REV_BIG === BURST_REV_WIDE + 1 && BURST_REV_WIDE === BURST_REV_AIM + 1, "burst: rooms deal burstRev 14 (burstRev 13 one below it, then 12)");
+  ok((generatePuzzle("burst") as any).burstRev === 16 /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && BURST_REV_SMALL === BURST_REV_BIG + 1 && BURST_REV_BIG === BURST_REV_WIDE + 1 && BURST_REV_WIDE === BURST_REV_AIM + 1, "burst: rooms deal burstRev 16");
```

### scripts/retro-overhaul-check.ts:294

**Candidate · pending**  Current LIVE_BANDS revision. Preserve all other conditions.

```diff
-  ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && playRevOf("burst", BURST_REV_WIDE) === playRevOf("burst", BURST_REV_AIM), "burst: LIVE_BANDS reads burstRev 14; burstRev 12 keeps burstRev 11's play");
+  ok(LIVE_BANDS.burst.rev === 16 /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && playRevOf("burst", BURST_REV_WIDE) === playRevOf("burst", BURST_REV_AIM), "burst: LIVE_BANDS reads burstRev 16; burstRev 12 keeps burstRev 11's play");
```

### scripts/retro-overhaul-check.ts:638

**Candidate · pending**  Current room stamp. Keep the old stamp relationship.

```diff
-  ok((generatePuzzle("wavefront") as any).wavRev === WAV_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && WAV_REV_CHARGE === WAV_REV_KEEP + 1, "wavefront: rooms deal wavRev 16 (wavRev 14 two below it)");
+  ok((generatePuzzle("wavefront") as any).wavRev === 18 /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && WAV_REV_CHARGE === WAV_REV_KEEP + 1, "wavefront: rooms deal wavRev 18");
```

### scripts/retro-overhaul-check.ts:642

**Candidate · pending**  Current LIVE_BANDS revision. No help content is asserted on this line.

```diff
-  ok(LIVE_BANDS.wavefront.rev === WAV_REV_OVERCHARGE, "wavefront: the help reads wavRev 17"); /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16)
+  ok(LIVE_BANDS.wavefront.rev === 18, "wavefront: the help reads wavRev 18"); /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16)
```

### scripts/arcade-standard-check.ts:55

**Protected · no edit**  The standard binds old proofs to their actual revision. Relabelling it would misrepresent those proofs. A separate new standard needs its own review.

```diff
-  { type: "burst", field: "burstRev", rev: 15, batch: "A" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  { type: "burst", field: "burstRev", rev: 15, batch: "A" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/arcade-standard-check.ts:88

**Protected · no edit**  The standard binds old proofs to their actual revision. Relabelling it would misrepresent those proofs. A separate new standard needs its own review.

```diff
-  { type: "cross", field: "crossRev", rev: 15, batch: "C" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  { type: "cross", field: "crossRev", rev: 15, batch: "C" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

### scripts/arcade-standard-check.ts:93

**Protected · no edit**  The standard binds old proofs to their actual revision. Relabelling it would misrepresent those proofs. A separate new standard needs its own review.

```diff
-  { type: "wavefront", field: "wavRev", rev: 17, batch: "C" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  { type: "wavefront", field: "wavRev", rev: 17, batch: "C" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/arcade-standard-check.ts:257

**Protected · no edit**  The standard binds old proofs to their actual revision. Relabelling it would misrepresent those proofs. A separate new standard needs its own review.

```diff
-  ok(dealt === e.rev, `${t}: rooms deal ${e.field} ${e.rev} (got ${String(dealt)})`);
+  ok(dealt === e.rev, `${t}: rooms deal ${e.field} ${e.rev} (got ${String(dealt)})`);
```

### scripts/arcade-standard-check.ts:259

**Protected · no edit**  The standard binds old proofs to their actual revision. Relabelling it would misrepresent those proofs. A separate new standard needs its own review.

```diff
-  ok(live?.field === e.field && live.rev === e.rev, `${t}: LIVE_BANDS lists ${e.field} ${e.rev} (has ${live?.field} ${live?.rev})`);
+  ok(live?.field === e.field && live.rev === e.rev, `${t}: LIVE_BANDS lists ${e.field} ${e.rev} (has ${live?.field} ${live?.rev})`);
```

### scripts/arcade-standard-check.ts:261

**Protected · no edit**  The standard binds old proofs to their actual revision. Relabelling it would misrepresent those proofs. A separate new standard needs its own review.

```diff
-  if (e.before !== undefined) ok(e.rev === e.before + 1, `${t}: ${e.field} ${e.rev} is one above the stamp dealt before it (${e.before})`);
+  if (e.before !== undefined) ok(e.rev === e.before + 1, `${t}: ${e.field} ${e.rev} is one above the stamp dealt before it (${e.before})`);
```

### scripts/arcade-standard-check.ts:302

**Protected · no edit**  Help wording and maximum checks stay intact.

```diff
-    for (const p of e.parts) ok(help.includes(String(p.max)), `${t}: the help states ${p.label}'s maximum ${p.max}`);
+    for (const p of e.parts) ok(help.includes(String(p.max)), `${t}: the help states ${p.label}'s maximum ${p.max}`);
```

### scripts/arcade-standard-check.ts:303

**Protected · no edit**  Help wording and maximum checks stay intact.

```diff
-    for (const p of e.parts.slice(1)) ok(help.includes(p.label), `${t}: the help names ${p.label}`);
+    for (const p of e.parts.slice(1)) ok(help.includes(p.label), `${t}: the help names ${p.label}`);
```

### scripts/arcade-standard-check.ts:304

**Protected · no edit**  Help wording and maximum checks stay intact.

```diff
-    for (const term of e.help.terms ?? []) ok(help.includes(term), `${t}: the help says "${term}"`);
+    for (const term of e.help.terms ?? []) ok(help.includes(term), `${t}: the help says "${term}"`);
```

### scripts/arcade-standard/burst.ts:147

**Protected · no edit**  The standard binds old proofs to their actual revision. Relabelling it would misrepresent those proofs. A separate new standard needs its own review.

```diff
-  rev: BURST_REV_OVERCHARGE, // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  rev: BURST_REV_OVERCHARGE, // Changed with Joe's approval, 23 Nov 2026 (D5's burstRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/arcade-standard/cross.ts:38

**Protected · no edit**  The standard binds old proofs to their actual revision. Relabelling it would misrepresent those proofs. A separate new standard needs its own review.

```diff
-  rev: CROSS_REV_OVERCHARGE,
+  rev: CROSS_REV_OVERCHARGE,
```

### scripts/arcade-standard/cross.ts:39

**Protected · no edit**  The standard binds old proofs to their actual revision. Relabelling it would misrepresent those proofs. A separate new standard needs its own review.

```diff
-  before: CROSS_REV_OVERCHARGE - 1,
+  before: CROSS_REV_OVERCHARGE - 1,
```

### scripts/arcade-standard/cross.ts:40

**Protected · no edit**  The standard binds old proofs to their actual revision. Relabelling it would misrepresent those proofs. A separate new standard needs its own review.

```diff
-  parts: CROSS_OC_STD.parts,
+  parts: CROSS_OC_STD.parts,
```

### scripts/arcade-standard/cross.ts:50

**Protected · no edit**  Help wording and maximum checks stay intact.

```diff
-  help: { terms: ["Rows and crossings", "No-stop streak", "Close calls", "hit costs 15"] },
+  help: { terms: ["Rows and crossings", "No-stop streak", "Close calls", "hit costs 15"] },
```

### scripts/arcade-standard/wavefront.ts:69

**Protected · no edit**  The standard binds old proofs to their actual revision. Relabelling it would misrepresent those proofs. A separate new standard needs its own review.

```diff
-  rev: WAV_REV_OVERCHARGE,
+  rev: WAV_REV_OVERCHARGE,
```

### scripts/arcade-standard/wavefront.ts:70

**Protected · no edit**  The standard binds old proofs to their actual revision. Relabelling it would misrepresent those proofs. A separate new standard needs its own review.

```diff
-  before: WAV_REV_WIDE,
+  before: WAV_REV_WIDE,
```

### scripts/arcade-standard/wavefront.ts:71

**Protected · no edit**  The standard binds old proofs to their actual revision. Relabelling it would misrepresent those proofs. A separate new standard needs its own review.

```diff
-  parts: WAVEFRONT_STD_OC.parts,
+  parts: WAVEFRONT_STD_OC.parts,
```

### scripts/arcade-play-check.ts:475

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-const ARCADE_BOTTOM_PX = 16;
+const ARCADE_BOTTOM_PX = 16;
```

### scripts/arcade-play-check.ts:700

**Protected · no edit**  The responsive world fills the available height. This check requires a fixed aspect ratio.

```diff
-    if (Math.abs(arena.h - (arena.w * ah) / aw) > (m.turned ? 2.5 : 1)) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} is not the ${aw}:${ah} world aspect${m.turned ? " (turned)" : ""}`);
+    if (Math.abs(arena.h - (arena.w * ah) / aw) > (m.turned ? 2.5 : 1)) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} is not the ${aw}:${ah} world aspect${m.turned ? " (turned)" : ""}`);
```

### scripts/arcade-play-check.ts:728

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-    if (Math.abs(gap - ARCADE_BOTTOM_PX) > 0.5) problems.push(`${at}: play column ends ${gap.toFixed(1)} px above the bottom (want ${ARCADE_BOTTOM_PX})`);
+    if (Math.abs(gap - ARCADE_BOTTOM_PX) > 0.5) problems.push(`${at}: play column ends ${gap.toFixed(1)} px above the bottom (want ${ARCADE_BOTTOM_PX})`);
```

### scripts/arcade-play-check.ts:729

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-    if (m.lowest > 0 && Math.abs(h - m.lowest - ARCADE_BOTTOM_PX) > 0.5) problems.push(`${at}: lowest control ends ${(h - m.lowest).toFixed(1)} px above the bottom (want exactly ${ARCADE_BOTTOM_PX})`);
+    if (m.lowest > 0 && Math.abs(h - m.lowest - ARCADE_BOTTOM_PX) > 0.5) problems.push(`${at}: lowest control ends ${(h - m.lowest).toFixed(1)} px above the bottom (want exactly ${ARCADE_BOTTOM_PX})`);
```

### scripts/arcade-play-check.ts:732

**Protected · no edit**  The integrated hold controls overlap the world. The helper only counts buttons below the slot. Preserve both button count and position checks.

```diff
-      if (c.y < slot.y + slot.h - 0.5 || c.y + c.h > h + 0.5) problems.push(`${at}: control not between the arena and the bottom edge`);
+      if (c.y < slot.y + slot.h - 0.5 || c.y + c.h > h + 0.5) problems.push(`${at}: control not between the arena and the bottom edge`);
```

### scripts/arcade-play-check.ts:748

**Protected · no edit**  An actual home inset can change available height. Keep the comparison across layouts.

```diff
-    if (!plain.arena || !inset.arena || Math.abs(inset.arena.w - plain.arena.w) > 0.5 || Math.abs(inset.arena.h - plain.arena.h) > 0.5) problems.push(`layout 390x844 with a 34 px home bar: arena ${inset.arena?.w.toFixed(1)}x${inset.arena?.h.toFixed(1)}, not its no-inset ${plain.arena?.w.toFixed(1)}x${plain.arena?.h.toFixed(1)}`);
+    if (!plain.arena || !inset.arena || Math.abs(inset.arena.w - plain.arena.w) > 0.5 || Math.abs(inset.arena.h - plain.arena.h) > 0.5) problems.push(`layout 390x844 with a 34 px home bar: arena ${inset.arena?.w.toFixed(1)}x${inset.arena?.h.toFixed(1)}, not its no-inset ${plain.arena?.w.toFixed(1)}x${plain.arena?.h.toFixed(1)}`);
```

### scripts/arcade-play-check.ts:749

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-    if (Math.abs(inset.pad - ARCADE_BOTTOM_PX) > 0.5) problems.push(`layout 390x844 with a 34 px home bar: play column padded ${inset.pad} px at the bottom (want ${ARCADE_BOTTOM_PX})`);
+    if (Math.abs(inset.pad - ARCADE_BOTTOM_PX) > 0.5) problems.push(`layout 390x844 with a 34 px home bar: play column padded ${inset.pad} px at the bottom (want ${ARCADE_BOTTOM_PX})`);
```

### scripts/arcade-play-check.ts:750

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-    if (inset.lowest > 0 && Math.abs(844 - inset.lowest - ARCADE_BOTTOM_PX) > 0.5) problems.push(`layout 390x844 with a 34 px home bar: lowest control ${(844 - inset.lowest).toFixed(1)} px above the bottom (want ${ARCADE_BOTTOM_PX})`);
+    if (inset.lowest > 0 && Math.abs(844 - inset.lowest - ARCADE_BOTTOM_PX) > 0.5) problems.push(`layout 390x844 with a 34 px home bar: lowest control ${(844 - inset.lowest).toFixed(1)} px above the bottom (want ${ARCADE_BOTTOM_PX})`);
```

### scripts/arcade-play-check.ts:784

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-    if (Math.abs(screenGap - ARCADE_BOTTOM_PX) > 0.5) problems.push(`${at}: play column ends ${screenGap.toFixed(1)} px above the bottom of the screen (want ${ARCADE_BOTTOM_PX})`);
+    if (Math.abs(screenGap - ARCADE_BOTTOM_PX) > 0.5) problems.push(`${at}: play column ends ${screenGap.toFixed(1)} px above the bottom of the screen (want ${ARCADE_BOTTOM_PX})`);
```

### scripts/arcade-play-check.ts:786

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-    if (Math.abs(IPHONE11_APP.screenH - lowest - ARCADE_BOTTOM_PX) > 0.5) problems.push(`${at}: ${app.lowest > 0 ? "lowest control" : "arena box"} ends ${(IPHONE11_APP.screenH - lowest).toFixed(1)} px above the bottom of the screen (want exactly ${ARCADE_BOTTOM_PX})`);
+    if (Math.abs(IPHONE11_APP.screenH - lowest - ARCADE_BOTTOM_PX) > 0.5) problems.push(`${at}: ${app.lowest > 0 ? "lowest control" : "arena box"} ends ${(IPHONE11_APP.screenH - lowest).toFixed(1)} px above the bottom of the screen (want exactly ${ARCADE_BOTTOM_PX})`);
```

### scripts/arcade-play-check.ts:787

**Protected · no edit**  An actual home inset can change available height. Keep the comparison across layouts.

```diff
-    if (!safari.arena || !app.arena || Math.abs(app.arena.w - safari.arena.w) > 0.5 || Math.abs(app.arena.h - safari.arena.h) > 0.5) problems.push(`${at}: arena ${app.arena?.w.toFixed(1)}x${app.arena?.h.toFixed(1)}, not Safari's ${safari.arena?.w.toFixed(1)}x${safari.arena?.h.toFixed(1)} on the same phone`);
+    if (!safari.arena || !app.arena || Math.abs(app.arena.w - safari.arena.w) > 0.5 || Math.abs(app.arena.h - safari.arena.h) > 0.5) problems.push(`${at}: arena ${app.arena?.w.toFixed(1)}x${app.arena?.h.toFixed(1)}, not Safari's ${safari.arena?.w.toFixed(1)}x${safari.arena?.h.toFixed(1)} on the same phone`);
```

### scripts/arcade-viewport-lib.ts:35

**Protected · no edit**  The integrated hold controls overlap the world. The helper only counts buttons below the slot. Preserve both button count and position checks.

```diff
-export const BOTTOM_GAP = 16;
+export const BOTTOM_GAP = 16;
```

### scripts/arcade-viewport-lib.ts:156

**Protected · no edit**  The integrated hold controls overlap the world. The helper only counts buttons below the slot. Preserve both button count and position checks.

```diff
-        return r.height > 0 && r.top >= slotBottom - 1;
+        return r.height > 0 && r.top >= slotBottom - 1;
```

### scripts/arcade-viewport-lib.ts:189

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-  const want = SCREEN_H - BOTTOM_GAP;
+  const want = SCREEN_H - BOTTOM_GAP;
```

### scripts/arcade-viewport-lib.ts:193

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-  if (Math.abs(g.column - want) > 0.5) out.push(`the column ends at ${g.column}, not ${want}`);
+  if (Math.abs(g.column - want) > 0.5) out.push(`the column ends at ${g.column}, not ${want}`);
```

### scripts/arcade-viewport-lib.ts:196

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-  if (g.clip && g.clip.bottom < want - 0.5) out.push(`clipped at ${g.clip.bottom} by ${g.clip.by}, above ${want}`);
+  if (g.clip && g.clip.bottom < want - 0.5) out.push(`clipped at ${g.clip.bottom} by ${g.clip.by}, above ${want}`);
```

### scripts/fission-repeat-check.ts:31

**Protected · no edit**  The integrated hold controls overlap the world. The helper only counts buttons below the slot. Preserve both button count and position checks.

```diff
-const arrows = (g: Geometry) => g.boxes.filter((b) => /^Move (left|right) /.test(b));
+const arrows = (g: Geometry) => g.boxes.filter((b) => /^Move (left|right) /.test(b));
```

### scripts/fission-repeat-check.ts:35

**Protected · no edit**  The integrated hold controls overlap the world. The helper only counts buttons below the slot. Preserve both button count and position checks.

```diff
-  for (const problem of judge(g)) failures.push(`run ${run}, ${label}: ${problem}`);
+  for (const problem of judge(g)) failures.push(`run ${run}, ${label}: ${problem}`);
```

### scripts/fission-repeat-check.ts:37

**Protected · no edit**  The integrated hold controls overlap the world. The helper only counts buttons below the slot. Preserve both button count and position checks.

```diff
-  if (now.length !== 2) failures.push(`run ${run}, ${label}: ${now.length} arrow buttons, want 2`);
+  if (now.length !== 2) failures.push(`run ${run}, ${label}: ${now.length} arrow buttons, want 2`);
```

### scripts/fission-repeat-check.ts:39

**Protected · no edit**  The integrated hold controls overlap the world. The helper only counts buttons below the slot. Preserve both button count and position checks.

```diff
-  else if (!sameBoxes(first, now)) failures.push(`run ${run}, ${label}: the arrows moved (${first.join(" | ")} → ${now.join(" | ")})`);
+  else if (!sameBoxes(first, now)) failures.push(`run ${run}, ${label}: the arrows moved (${first.join(" | ")} → ${now.join(" | ")})`);
```

### scripts/arcade-room-practice-check.ts:73

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-      for (const problem of judge(g)) failures.push(`${type} ${mode}, ${label}: ${problem}`);
+      for (const problem of judge(g)) failures.push(`${type} ${mode}, ${label}: ${problem}`);
```

### scripts/bottom-clearance-check.ts:78

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-export const ARCADE_BOTTOM_PX = 16;
+export const ARCADE_BOTTOM_PX = 16;
```

### scripts/bottom-clearance-check.ts:185

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-        ? clipped || visibleBottom + inset - b.bottom < 16 - 0.5
+        ? clipped || visibleBottom + inset - b.bottom < 16 - 0.5
```

### scripts/bottom-clearance-check.ts:262

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-      if (m.columnGap == null || Math.abs(m.columnGap - ARCADE_BOTTOM_PX) > 0.5)
+      if (m.columnGap == null || Math.abs(m.columnGap - ARCADE_BOTTOM_PX) > 0.5)
```

### scripts/bottom-clearance-check.ts:263

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-        failures.push(
+        failures.push(
```

### scripts/bottom-clearance-check.ts:264

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-          `${where}: arcade play column ends ${m.columnGap}px above the bottom (want ${ARCADE_BOTTOM_PX})`,
+          `${where}: arcade play column ends ${m.columnGap}px above the bottom (want ${ARCADE_BOTTOM_PX})`,
```

### scripts/bottom-clearance-check.ts:265

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-        );
+        );
```

### scripts/bottom-clearance-check.ts:266

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-      if (m.lowestGap != null && Math.abs(m.lowestGap - ARCADE_BOTTOM_PX) > 0.5)
+      if (m.lowestGap != null && Math.abs(m.lowestGap - ARCADE_BOTTOM_PX) > 0.5)
```

### scripts/bottom-clearance-check.ts:267

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-        failures.push(`${where}: lowest control ends ${m.lowestGap}px above the bottom (want exactly ${ARCADE_BOTTOM_PX})`);
+        failures.push(`${where}: lowest control ends ${m.lowestGap}px above the bottom (want exactly ${ARCADE_BOTTOM_PX})`);
```

### scripts/bottom-clearance-check.ts:272

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-    for (const b of m.bad)
+    for (const b of m.bad)
```

### scripts/bottom-clearance-check.ts:273

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-      failures.push(
+      failures.push(
```

### scripts/bottom-clearance-check.ts:274

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-        `${where}: "${b.label}" bottom ${b.bottom}px, ${b.clearance}px clearance${b.clipped ? ", clipped by the game region" : ""}`,
+        `${where}: "${b.label}" bottom ${b.bottom}px, ${b.clearance}px clearance${b.clipped ? ", clipped by the game region" : ""}`,
```

### scripts/bottom-clearance-check.ts:275

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-      );
+      );
```

### scripts/bottom-clearance-check.ts:374

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-    if (m.columnGap == null || Math.abs(m.columnGap - ARCADE_BOTTOM_PX) > 0.5)
+    if (m.columnGap == null || Math.abs(m.columnGap - ARCADE_BOTTOM_PX) > 0.5)
```

### scripts/bottom-clearance-check.ts:375

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-      failures.push(`${where}: arcade play column ends ${m.columnGap}px above the bottom of the screen (want ${ARCADE_BOTTOM_PX})`);
+      failures.push(`${where}: arcade play column ends ${m.columnGap}px above the bottom of the screen (want ${ARCADE_BOTTOM_PX})`);
```

### scripts/bottom-clearance-check.ts:376

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-    if (m.lowestGap == null || Math.abs(m.lowestGap - ARCADE_BOTTOM_PX) > 0.5)
+    if (m.lowestGap == null || Math.abs(m.lowestGap - ARCADE_BOTTOM_PX) > 0.5)
```

### scripts/bottom-clearance-check.ts:377

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-      failures.push(`${where}: ${m.lowestIs} ends ${m.lowestGap}px above the bottom of the screen (want exactly ${ARCADE_BOTTOM_PX})`);
+      failures.push(`${where}: ${m.lowestIs} ends ${m.lowestGap}px above the bottom of the screen (want exactly ${ARCADE_BOTTOM_PX})`);
```

### scripts/bottom-clearance-check.ts:403

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-      if (m.columnGap == null || Math.abs(m.columnGap - ARCADE_BOTTOM_PX) > 0.5)
+      if (m.columnGap == null || Math.abs(m.columnGap - ARCADE_BOTTOM_PX) > 0.5)
```

### scripts/bottom-clearance-check.ts:404

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-        failures.push(`${where}: arcade play column ends ${m.columnGap}px above the bottom (want ${ARCADE_BOTTOM_PX})`);
+        failures.push(`${where}: arcade play column ends ${m.columnGap}px above the bottom (want ${ARCADE_BOTTOM_PX})`);
```

### scripts/bottom-clearance-check.ts:405

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-      if (m.lowestGap != null && Math.abs(m.lowestGap - ARCADE_BOTTOM_PX) > 0.5)
+      if (m.lowestGap != null && Math.abs(m.lowestGap - ARCADE_BOTTOM_PX) > 0.5)
```

### scripts/bottom-clearance-check.ts:406

**Protected · no edit**  The design uses the real safe inset (0 or 34 in the captures). The existing layout contract uses a fixed 16 px.

```diff
-        failures.push(`${where}: lowest control ends ${m.lowestGap}px above the bottom (want exactly ${ARCADE_BOTTOM_PX})`);
+        failures.push(`${where}: lowest control ends ${m.lowestGap}px above the bottom (want exactly ${ARCADE_BOTTOM_PX})`);
```

### scripts/bottom-clearance-check.ts:755

**Protected · no edit**  The Ready timeout was specific to the first game loaded in each run. Preserve the timeout.

```diff
-        await readyButton.waitFor({ timeout: 90_000 });
+        await readyButton.waitFor({ timeout: 90_000 });
```

### scripts/retro-b-check.ts:10

**Candidate · pending**  Bring in the existing historical pin helper for lines 17 and 40.

```diff
-import { dealAt } from "./level-tune";
+import { dealAt } from "./level-tune"; import { withDealOptions } from "../src/lib/duel/dealEra";
```

### scripts/retro-b-check.ts:17

**Candidate · pending**  Pair the stored crossRev 16 input and checkpoints with the era in which they were recorded. Keep the other games unchanged. The unpinned grade is 190 on the first run and the historical grade is 200.

```diff
-    const puzzle = dealAt(game, level, 2026);
+    const puzzle = game === "cross" ? withDealOptions({ pins: ["crossPreFast"] }, () => dealAt(game, level, 2026)) : dealAt(game, level, 2026);
```

### scripts/retro-b-check.ts:31

**Protected · no edit**  Keep all thresholds and both server assertions. This log is a revision 16 proof and requires its original puzzle at grading.

```diff
-      assert(!r.flagged && r.score === 200);
+      assert(!r.flagged && r.score === 200);
```

### scripts/retro-b-check.ts:32

**Protected · no edit**  Keep all thresholds and both server assertions. This log is a revision 16 proof and requires its original puzzle at grading.

```diff
-      assert.equal(gradeAnswer({ ...puzzle, seed }, raw, 0).score, 200);
+      assert.equal(gradeAnswer({ ...puzzle, seed }, raw, 0).score, 200);
```

### scripts/retro-b-check.ts:38

**Protected · no edit**  Keep all thresholds and both server assertions. This log is a revision 16 proof and requires its original puzzle at grading.

```diff
-  const w = crossingBank(level, true).find((w) => retroSeeds.cross[level].includes(w.seed));
+  const w = crossingBank(level, true).find((w) => retroSeeds.cross[level].includes(w.seed));
```

### scripts/retro-b-check.ts:40

**Candidate · pending**  The delayed planner also encodes revision 16. Restore that puzzle while keeping the exact 190 to 199 requirement.

```diff
-  const score = gradeAnswer({ ...dealAt("cross", level, 2026), seed: w.seed }, w.raw, 0).score;
+  const score = gradeAnswer({ ...withDealOptions({ pins: ["crossPreFast"] }, () => dealAt("cross", level, 2026)), seed: w.seed }, w.raw, 0).score;
```

### scripts/retro-b-check.ts:41

**Protected · no edit**  Keep all thresholds and both server assertions. This log is a revision 16 proof and requires its original puzzle at grading.

```diff
-  assert(score >= 190 && score < 200);
+  assert(score >= 190 && score < 200);
```

### scripts/overcharge-o2-check.ts:156

**Protected · no edit**  Preserve the original crossRev 15 and predecessor comparison including seed and level equality.

```diff
-    rev: CROSS_REV_OVERCHARGE,
+    rev: CROSS_REV_OVERCHARGE,
```

### scripts/overcharge-o2-check.ts:188

**Candidate · pending**  Select original Overcharge deals for the crossRev 15 proof only. New deals belong to cross17-check. The other games keep the original generator.

```diff
-      const now = withSeededRandom(9600 + n, () => generatePuzzle(c.type, opts as never)) as unknown as Record<string, unknown>;
+      const now = withSeededRandom(9600 + n, () => c.type === "cross" ? withDealOptions({ pins: ["crossPreRedesign"] }, () => generatePuzzle(c.type, opts as never)) : generatePuzzle(c.type, opts as never)) as unknown as Record<string, unknown>;
```

### scripts/overcharge-o2-check.ts:189

**Protected · no edit**  Preserve the original crossRev 15 and predecessor comparison including seed and level equality.

```diff
-      const before = withSeededRandom(9600 + n, () => withDealOptions({ pins: [c.pin] }, () => generatePuzzle(c.type, opts as never))) as unknown as Record<string, unknown>;
+      const before = withSeededRandom(9600 + n, () => withDealOptions({ pins: [c.pin] }, () => generatePuzzle(c.type, opts as never))) as unknown as Record<string, unknown>;
```

### scripts/overcharge-o2-check.ts:190

**Protected · no edit**  Preserve the original crossRev 15 and predecessor comparison including seed and level equality.

```diff
-      if (now[c.field] === c.rev && before[c.field] === c.before(level) && now.seed === before.seed && now.level === before.level) same++;
+      if (now[c.field] === c.rev && before[c.field] === c.before(level) && now.seed === before.seed && now.level === before.level) same++;
```

### scripts/overcharge-o2-check.ts:193

**Protected · no edit**  Preserve the original crossRev 15 and predecessor comparison including seed and level equality.

```diff
-    ok(same === 8, `${T} ${level}: 8 of 8 deals are ${c.field} ${c.rev} on ${c.field} ${c.before(level)}'s seed; ${c.pin} deals ${c.field} ${c.before(level)} (${same})`);
+    ok(same === 8, `${T} ${level}: 8 of 8 deals are ${c.field} ${c.rev} on ${c.field} ${c.before(level)}'s seed; ${c.pin} deals ${c.field} ${c.before(level)} (${same})`);
```

### scripts/overcharge-o2-check.ts:195

**Protected · no edit**  This generic registry comparison depends on the revision used for historical game proofs. Changing that revision would relabel the proofs. Keep this protected pending separate review.

```diff
-  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === c.rev, `${T}: LIVE_BANDS lists ${c.field} ${c.rev}`);
+  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === c.rev, `${T}: LIVE_BANDS lists ${c.field} ${c.rev}`);
```

### scripts/overcharge-o2-check.ts:196

**Protected · no edit**  This generic registry comparison depends on the revision used for historical game proofs. Changing that revision would relabel the proofs. Keep this protected pending separate review.

```diff
-  ok(new RegExp(`${c.field}=${c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);
+  ok(new RegExp(`${c.field}=${c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);
```

### scripts/overcharge-o2-check.ts:287

**Protected · no edit**  Keep demo eligibility expectations intact. A revision 13 or 15 demo has different courses from the redesigned game.

```diff
-  ok(acceptIntroDemo(c.type, demo(c.before("normal"))) !== null, `${T}: a demo recorded on ${c.field} ${c.before("normal")} still plays`);
+  ok(acceptIntroDemo(c.type, demo(c.before("normal"))) !== null, `${T}: a demo recorded on ${c.field} ${c.before("normal")} still plays`);
```

### scripts/overcharge-o2-check.ts:288

**Protected · no edit**  Keep demo eligibility expectations intact. A revision 13 or 15 demo has different courses from the redesigned game.

```diff
-  ok(acceptIntroDemo(c.type, demo(c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.rev} plays`);
+  ok(acceptIntroDemo(c.type, demo(c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.rev} plays`);
```

## Ready investigation

A standalone local probe used /usr/bin/chromium via the uncommitted shim, the same practice catalogue warm-up, seeded random, clock installation, device setup, practice URL and generation request handling as bottom-clearance-check. Every intro used a fresh browser context. It stopped at the original 90-second Ready wait. It never clicked Ready, entered gameplay or called a layout measurement. A second cold process also tracked request starts and responses.

| Fresh dev server | First game | Subsequent games, same process |
|---|---|---|
| 1 | Spacewalk timed out at 90 s on “Making a puzzle” | Wavefront 9.87 s, Fission 5.01 s, Spacewalk 5.08 s |
| 2 | Fission ready in 60.70 s | Spacewalk 6.49 s, Wavefront 5.57 s, Fission 4.59 s |

The first timeout reproduced independently of layout. No practiceGenerate response was seen before that timeout and the page had no uncaught exception. On the second server the cold deal request took 57.785 s. Warm responses took 60–94 ms. The auth connection also failed on successful warm loads, so it does not by itself distinguish the timeout. Cold startup and slow deal delivery are plausible contributors. Server compilation, host load and upstream time were not isolated. The first run overlapped CPU-heavy experiments. No application, server, timeout, layout or assertion workaround was introduced.

## Command results

Earlier results are explicitly dated. The complete suite was not rerun in Round 3. The four layout failures are retained for the separate investigation. The original full-bank checker passed on the revision 16 head, then failed on the first old checkpoint log after the generator advanced. A separate verification graded all 734 historical proofs with the matching era and replayed all 200 new proofs through both graders. The full self-replay run began before the last Round 1 formation and checkpoint edits. Round 2 repeated the three affected entries with 40 runs each and replayed all 734 proofs and 36 legacy grades. Browser checks used the local shim for /usr/bin/chromium.

| Check | Result | Run |
|---|---|---|
| `arcade-help-bands-check` | Pass | Round 3 |
| `arcade-play-check cross wavefront burst` | Fail | Round 2 |
| `arcade-room-practice-check cross wavefront burst` | Fail | Round 2 |
| `arcade-score-bands-check` | Pass | Round 3 |
| `arcade-self-replay-check` | Pass | Round 1 |
| `arcade-skill-bands --rev=now --seeds=30 --levels=average,near,perfect (measurement)` | Pass | Round 1 |
| `arcade-standard-check` | Fail | Round 3 |
| `bottom-clearance-check cross wavefront burst` | Fail | Round 2 |
| `burst-ladder-check` | Pass | Round 2 |
| `burst-renderer-performance-check` | Pass | Round 2 |
| `burst-small-check` | Fail | Round 2 |
| `burst-standard-check` | Fail | Round 2 |
| `burst-swing-score-check` | Pass | Round 2 |
| `cross-ladder-check` | Fail | Round 3 |
| `cross-rev11-check` | Fail | Round 3 |
| `cross-x200-check` | Fail | Round 3 |
| `design-lint-check` | Pass | Round 3 |
| `fission-carry-check` | Fail | Round 2 |
| `fission-repeat-check` | Fail | Round 2 |
| `reduced-motion-end-check` | Pass | Round 3 |
| `retro-b-check` | Fail | Round 3 |
| `retro-b-legacy` | Pass | Round 3 |
| `retro-levels-check` | Pass | Round 3 |
| `retro-overhaul-check` | Fail | Round 3 |
| `arcade-self-replay-check 40 cross/retro,wavefront/retro,burst/retro` | Pass | Round 2 |
| `tsc --noEmit -p tsconfig.json` | Pass | Round 3 |
| `wavefront-deal-check` | Pass | Round 2 |
| `wavefront-expand-check` | Fail | Round 2 |
| `wavefront-ladder-check` | Pass | Round 2 |
| `wavefront-phone-check` | Fail | Round 2 |
| `wavefront-ships-check` | Pass | Round 2 |
| `wavefront-wide-check` | Fail | Round 2 |
| `cross17-check` | Pass | Round 3 |
| `cross16-legacy` | Pass | Round 3 |
| `Historical grading with crossPreFast (734)` | Pass | Round 3 |
| `arcade-self-replay-check 40 cross/fast,cross/retro,cross/overcharge` | Pass | Round 3 |
| `arcade-skill-bands cross --rev=now --seeds=30 --levels=average,near,perfect` | Pass | Round 3 |
| `overcharge-o2-check cross` | Fail | Round 3 |
| `cross17-study 0` | Pass | Round 3 |
| `cross17-study 409` | Pass | Round 3 |
| `cross17-study 503` | Pass | Round 3 |
| `cross17-study 607` | Pass | Round 3 |

### Verification scope

The original project TypeScript configuration includes the application and config files. A separate exploratory type scan with the three new scripts as entry points also checks their imports. Existing diagnostics in the skill-band and puzzle-fairness helpers and retro-b-cross.ts remain outside the project configuration. No assertion or shared helper was changed to silence them.

The focused self-replay run passed 40/40 for each of cross/overcharge, cross/retro and cross/fast. The live 30-seed skill-band sample returned medians 150, 197 and 200. The [full-bank study](round3.md) uses explicit human limits and exact dealt seeds. The original cross-ladder-check passed 99 and failed the single live revision assertion. The independent overcharge-o2-check passed 93 of 101. Its eight failures are four legacy deal comparisons, registry and practice stamps, and two demo acceptance checks. Direct checks of the revision 17 window and doubled units passed.

## Failure output

### arcade-play-check

```text
[1/3] FAIL burst (dev server 3562 MB): layout 375x667: arena 375.0x615.0 is not the 390:650 world aspect
[2/3] FAIL wavefront (dev server 3655 MB): layout 375x667: arena 375.0x615.0 is not the 390:800 world aspect
[3/3] FAIL cross (dev server 3745 MB): layout 375x667: arena 375.0x615.0 is not the 390:727 world aspect
dev server memory: peak 3745 MB after a game; 0 restart(s) over the 7000 MB line (restarts only in the desktop pass)
FAIL burst      runs  1 · ticks  948 · timer 90→75 s · frame 18.5 ms (baseline 16.7) · max step 11.4 px/tick (ball0 at tick 134)
       layout 375x667: arena 375.0x615.0 is not the 390:650 world aspect
       layout 375x667: play column ends 0.0 px above the bottom (want 16)
       layout 375x667: lowest control ends 0.0 px above the bottom (want exactly 16)
       layout 375x667: control not between the arena and the bottom edge
       layout 375x667: control not between the arena and the bottom edge
       layout 390x700: arena 390.0x648.0 is not the 390:650 world aspect
       layout 390x700: play column ends 0.0 px above the bottom (want 16)
       layout 390x700: lowest control ends 0.0 px above the bottom (want exactly 16)
       layout 390x700: control not between the arena and the bottom edge
       layout 390x700: control not between the arena and the bottom edge
       layout 390x844: arena 390.0x792.0 is not the 390:650 world aspect
       layout 390x844: play column ends 0.0 px above the bottom (want 16)
       layout 390x844: lowest control ends 0.0 px above the bottom (want exactly 16)
       layout 390x844: control not between the arena and the bottom edge
       layout 390x844: control not between the arena and the bottom edge
       layout 430x932: arena 430.0x880.0 is not the 390:650 world aspect
       layout 430x932: play column ends 0.0 px above the bottom (want 16)
       layout 430x932: lowest control ends 0.0 px above the bottom (want exactly 16)
       layout 430x932: control not between the arena and the bottom edge
       layout 430x932: control not between the arena and the bottom edge
       layout 1280x800: control not between the arena and the bottom edge
       layout 1280x800: control not between the arena and the bottom edge
       layout 390x844 with a 34 px home bar: arena 390.0x758.0, not its no-inset 390.0x792.0
       layout 390x844 with a 34 px home bar: play column padded 34 px at the bottom (want 16)
       layout 390x844 with a 34 px home bar: lowest control 34.0 px above the bottom (want 16)
       layout iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): play column ends 34.0 px above the bottom of the screen (want 16)
       layout iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): lowest control ends 34.0 px above the bottom of the screen (want exactly 16)
FAIL wavefront  runs  1 · ticks  945 · timer 90→75 s · frame 19.1 ms (baseline 16.7) · max step 0.0 px/tick
       layout 375x667: arena 375.0x615.0 is not the 390:800 world aspect
       layout 375x667: play column ends 0.0 px above the bottom (want 16)
       layout 390x700: arena 390.0x648.0 is not the 390:800 world aspect
       layout 390x700: play column ends 0.0 px above the bottom (want 16)
       layout 390x844: arena 390.0x792.0 is not the 390:800 world aspect
       layout 390x844: play column ends 0.0 px above the bottom (want 16)
       layout 430x932: arena 430.0x880.0 is not the 390:800 world aspect
       layout 430x932: play column ends 0.0 px above the bottom (want 16)
       layout 390x844 with a 34 px home bar: arena 390.0x758.0, not its no-inset 390.0x792.0
       layout 390x844 with a 34 px home bar: play column padded 34 px at the bottom (want 16)
       layout iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): play column ends 34.0 px above the bottom of the screen (want 16)
       layout iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): arena box ends 34.0 px above the bottom of the screen (want exactly 16)
FAIL cross      runs  2 · ticks  931 · timer 60→55 s · frame 17.3 ms (baseline 16.7) · max step 26.0 px/tick (walker at tick 41)
       layout 375x667: arena 375.0x615.0 is not the 390:727 world aspect
       layout 375x667: play column ends 0.0 px above the bottom (want 16)
       layout 390x700: arena 390.0x648.0 is not the 390:727 world aspect
       layout 390x700: play column ends 0.0 px above the bottom (want 16)
       layout 390x844: arena 390.0x792.0 is not the 390:727 world aspect
       layout 390x844: play column ends 0.0 px above the bottom (want 16)
       layout 430x932: arena 430.0x880.0 is not the 390:727 world aspect
       layout 430x932: play column ends 0.0 px above the bottom (want 16)
       layout 390x844 with a 34 px home bar: arena 390.0x758.0, not its no-inset 390.0x792.0
       layout 390x844 with a 34 px home bar: play column padded 34 px at the bottom (want 16)
       layout iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): play column ends 34.0 px above the bottom of the screen (want 16)
       layout iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): arena box ends 34.0 px above the bottom of the screen (want exactly 16)
FAIL: 3 of 3 arcade games: burst, wavefront, cross
```

### arcade-room-practice-check

```text
burst: no controls under the arena, room = practice
cross: no controls under the arena, room = practice
wavefront: no controls under the arena, room = practice
3 games × practice and room × 3 layouts: 18 play screens measured as an iPhone 11 home-screen app
FAIL: 36 problems
  - cross practice, as laid out (848): the column ends at 862, not 880
  - cross practice, as laid out (848): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - burst practice, as laid out (848): the column ends at 862, not 880
  - burst practice, as laid out (848): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - cross practice, layout grown to the screen (896): the column ends at 862, not 880
  - cross practice, layout grown to the screen (896): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - burst practice, layout grown to the screen (896): the column ends at 862, not 880
  - burst practice, layout grown to the screen (896): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - cross practice, short again (848): the column ends at 862, not 880
  - cross practice, short again (848): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - burst practice, short again (848): the column ends at 862, not 880
  - burst practice, short again (848): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - wavefront practice, as laid out (848): the column ends at 862, not 880
  - wavefront practice, as laid out (848): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - wavefront practice, layout grown to the screen (896): the column ends at 862, not 880
  - wavefront practice, layout grown to the screen (896): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - wavefront practice, short again (848): the column ends at 862, not 880
  - wavefront practice, short again (848): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - cross room, as laid out (848): the column ends at 862, not 880
  - cross room, as laid out (848): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - cross room, layout grown to the screen (896): the column ends at 862, not 880
  - cross room, layout grown to the screen (896): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - burst room, as laid out (848): the column ends at 862, not 880
  - burst room, as laid out (848): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - cross room, short again (848): the column ends at 862, not 880
  - cross room, short again (848): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - wavefront room, as laid out (848): the column ends at 862, not 880
  - wavefront room, as laid out (848): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - burst room, layout grown to the screen (896): the column ends at 862, not 880
  - burst room, layout grown to the screen (896): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - wavefront room, layout grown to the screen (896): the column ends at 862, not 880
  - wavefront room, layout grown to the screen (896): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - burst room, short again (848): the column ends at 862, not 880
  - burst room, short again (848): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - wavefront room, short again (848): the column ends at 862, not 880
  - wavefront room, short again (848): clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
```

### arcade-standard-check

```text
  - burst: rooms deal burstRev 15 (got 16)
  - burst: LIVE_BANDS lists burstRev 15 (has burstRev 16)
  - cross: rooms deal crossRev 15 (got 17)
  - cross: LIVE_BANDS lists crossRev 15 (has crossRev 17)
  - cross: the help states No-stop streak's maximum 40
  - cross: the help names Close calls
  - cross: the help says "Close calls"
  - wavefront: rooms deal wavRev 17 (got 18)
  - wavefront: LIVE_BANDS lists wavRev 17 (has wavRev 18)
  - wavefront: the help states Ships, hits and waves's maximum 150
FAIL arcade-standard-check: 10 of 6352 checks failed
```

### bottom-clearance-check

```text
FAIL cross (Spacewalk): 1 problem(s)
FAIL wavefront (Wavefront): 8 problem(s)
FAIL burst (Fission): 26 problem(s)
  cross: waitFor: Timeout 90000ms exceeded.
  wavefront stage 375x667: arcade play column ends 0px above the bottom (want 16)
  wavefront stage 375x587 (667 with 80px toolbar): arcade play column ends 0px above the bottom (want 16)
  wavefront stage 390x844: arcade play column ends 0px above the bottom (want 16)
  wavefront stage 390x764 (844 with 80px toolbar): arcade play column ends 0px above the bottom (want 16)
  wavefront stage 375x667 with a 34px home bar: arcade play column ends 34px above the bottom (want 16)
  wavefront stage 390x844 with a 34px home bar: arcade play column ends 34px above the bottom (want 16)
  wavefront stage iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): arcade play column ends 34px above the bottom of the screen (want 16)
  wavefront stage iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): arena box ends 34px above the bottom of the screen (want exactly 16)
  burst stage 375x667: arcade play column ends 0px above the bottom (want 16)
  burst stage 375x667: lowest control ends 0px above the bottom (want exactly 16)
  burst stage 375x667: "[controls=pad]" bottom 667px, 0px clearance
  burst stage 375x667: "Move left" bottom 667px, 0px clearance
  burst stage 375x667: "Move right" bottom 667px, 0px clearance
  burst stage 375x587 (667 with 80px toolbar): arcade play column ends 0px above the bottom (want 16)
  burst stage 375x587 (667 with 80px toolbar): lowest control ends 0px above the bottom (want exactly 16)
  burst stage 375x587 (667 with 80px toolbar): "[controls=pad]" bottom 587px, 0px clearance
  burst stage 375x587 (667 with 80px toolbar): "Move left" bottom 587px, 0px clearance
  burst stage 375x587 (667 with 80px toolbar): "Move right" bottom 587px, 0px clearance
  burst stage 390x844: arcade play column ends 0px above the bottom (want 16)
  burst stage 390x844: lowest control ends 0px above the bottom (want exactly 16)
  burst stage 390x844: "[controls=pad]" bottom 844px, 0px clearance
  burst stage 390x844: "Move left" bottom 844px, 0px clearance
  burst stage 390x844: "Move right" bottom 844px, 0px clearance
  burst stage 390x764 (844 with 80px toolbar): arcade play column ends 0px above the bottom (want 16)
  burst stage 390x764 (844 with 80px toolbar): lowest control ends 0px above the bottom (want exactly 16)
  burst stage 390x764 (844 with 80px toolbar): "[controls=pad]" bottom 764px, 0px clearance
  burst stage 390x764 (844 with 80px toolbar): "Move left" bottom 764px, 0px clearance
  burst stage 390x764 (844 with 80px toolbar): "Move right" bottom 764px, 0px clearance
  burst stage 375x667 with a 34px home bar: arcade play column ends 34px above the bottom (want 16)
  burst stage 375x667 with a 34px home bar: lowest control ends 34px above the bottom (want exactly 16)
  burst stage 390x844 with a 34px home bar: arcade play column ends 34px above the bottom (want 16)
  burst stage 390x844 with a 34px home bar: lowest control ends 34px above the bottom (want exactly 16)
  burst stage iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): arcade play column ends 34px above the bottom of the screen (want 16)
  burst stage iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): lowest control ends 34px above the bottom of the screen (want exactly 16)
FAIL: 35 problem(s): a control under 12px clearance or clipped, an arcade column or lowest control not 16px up (in a browser or a home-screen app), or a seam (2/3 games measured)
```

### burst-small-check

```text
FAIL burst-small-check: 25 of 418 checks failed
  ✗ rooms deal burstRev 15 (burstRev 14's play with Overcharge)
  ✗ easy: the level deal is burstRev 15 (16, easy)
  ✗ hard: the level deal is burstRev 15 (16, hard)
  ✗ expert: the level deal is burstRev 15 (16, expert)
  ✗ normal deal 0: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 346292914 / 32949639)
  ✗ normal deal 5: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 1552559434 / 1664169656)
  ✗ normal deal 31: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 974707114 / 813748957)
  ✗ easy deal 0: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 1512584765 / 32949639)
  ✗ easy deal 5: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 1724429715 / 1664169656)
  ✗ easy deal 31: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 2048639558 / 813748957)
  ✗ hard deal 0: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 1248437562 / 32949639)
  ✗ hard deal 5: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 2136024942 / 1664169656)
  ✗ hard deal 31: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 635750602 / 813748957)
  ✗ expert deal 0: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 736020618 / 32949639)
  ✗ expert deal 5: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 1153375457 / 1664169656)
  ✗ expert deal 31: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (16 → 13, seed 1733390373 / 813748957)
  ✗ LIVE_BANDS reads burstRev 14 (burstRev 10's core line, the same strict revision); ROUND_MAX 200
  ✗ the practice definition deals burstRev 14
  ✗ the intro still is drawn on burstRev 14
  ✗ only an intro demo recorded on burstRev 14 or 15 plays (burstRev 13's stopped)
  ✗ the practice stamps name burstRev 15 (burstRev=16 puzzleScoreRev=3 speedPar=1)
  ✗ deal 5 is burstRev 15 on seed 1719686143 (16, 974707114)
  ✗ the oracle's run scores 200 through gradeAnswer and the server replay (75, 195)
  ✗ every part at its maximum, no penalty ({"core":140,"clear":35,"gold":25,"lives":5,"misses":0,"atoms":87,"total":195})
  ✗ a complete run: 87 atoms, the wave clears and golden atoms full, no life lost
```

### burst-standard-check

```text
FAIL burst-standard-check: 3 of 90692 checks failed
  ✗ rooms deal burstRev 15 (burstRev 14's play with Overcharge; burstRev 13's rules with the middle atoms; burstRev 11 before the Retro overhaul)
  ✗ the practice definition deals burstRev 14
  ✗ LIVE_BANDS reads burstRev 10's core line, dealt as burstRev 15; ROUND_MAX 200
```

### cross-ladder-check

```text
  FAIL LIVE_BANDS names crossRev 15, Normal's crossRev 13 play with Overcharge
FAIL: 99 passed, 1 failed
```

### cross-rev11-check

```text
  ✗ rooms deal crossRev 15, crossRev 13's play with Overcharge on crossRev 12's rules (crossRev 10 before 3 Nov 2026)
  ✗ LIVE_BANDS deals crossRev 15 on crossRev 11's core line
  ✗ the help states the no-stop rule: half a second, 10 each, up to 40
  ✗ the intro line (81 characters): Fast pays only at dock five. Link no-stop crossings. Hits cost points. Up to 200.
FAIL cross-rev11-check: 4 of 493 checks failed
```

### cross-x200-check

```text
rooms deal crossRev 15 (crossRev 13's play with Overcharge: crossRev 12's rules on lighter traffic), the no-stop streak on crossRev 9's world
FAIL cross-x200-check: 1 of 210629 checks failed
```

### fission-carry-check

```text
FAIL fission-carry-check: 2 of 224946 checks failed
  ✗ rooms deal burstRev 15 (burstRev 14's play with Overcharge; burstRev 13 with the middle atoms; burstRev 11 before the Retro overhaul; was 9)
  ✗ LIVE_BANDS deals burstRev 15 (was 9); ROUND_MAX 200
```

### fission-repeat-check

```text
run 1, live:
run 2, live:
run 3, live:
run 3, layout grown to the screen:
run 3, short again:
run 4, live:
FAIL: 18 problems
  - run 1, live: the column ends at 862, not 880
  - run 1, live: clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - run 1, live: 0 arrow buttons, want 2
  - run 2, live: the column ends at 862, not 880
  - run 2, live: clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - run 2, live: 0 arrow buttons, want 2
  - run 3, live: the column ends at 862, not 880
  - run 3, live: clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - run 3, live: 0 arrow buttons, want 2
  - run 3, layout grown to the screen: the column ends at 862, not 880
  - run 3, layout grown to the screen: clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - run 3, layout grown to the screen: 0 arrow buttons, want 2
  - run 3, short again: the column ends at 862, not 880
  - run 3, short again: clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - run 3, short again: 0 arrow buttons, want 2
  - run 4, live: the column ends at 862, not 880
  - run 4, live: clipped at 862 by div[data-arena-slot][data-arena-fill][data-scene], above 880
  - run 4, live: 0 arrow buttons, want 2
```

### retro-overhaul-check

```text
  ✗ burst: rooms deal burstRev 14 (burstRev 13 one below it, then 12)
  ✗ burst: LIVE_BANDS reads burstRev 14; burstRev 12 keeps burstRev 11's play
  ✗ wavefront: rooms deal wavRev 16 (wavRev 14 two below it)
  ✗ wavefront: the help reads wavRev 17
FAIL retro-overhaul-check: 4 of 4885 checks failed
```

### wavefront-expand-check

```text
  ✗ practice's definition deals wavRev 16 (wavRev 11's play on the standard, plus the charged shot, larger hit cells and the wider formation)
FAIL wavefront-expand-check: 1 of 2024 checks failed
```

### wavefront-phone-check

```text
  ✗ practice's definition deals wavRev 16 (wavRev 15 with the wider formation)
  ✗ LIVE_BANDS: wavRev 17 on WAV_V12_BAND_CURVE, wavRev 8 its strictRev
FAIL wavefront-phone-check: 2 of 986 checks failed
```

### wavefront-wide-check

```text
  ✗ easy deals wavRev 17 (wavRev 16's play with Overcharge) on a proved seed (wavRev 18)
  ✗ normal deals wavRev 17 (wavRev 16's play with Overcharge) on a proved seed (wavRev 18)
  ✗ hard deals wavRev 17 (wavRev 16's play with Overcharge) on a proved seed (wavRev 18)
  ✗ expert deals wavRev 17 (wavRev 16's play with Overcharge) on a proved seed (wavRev 18)
  ✗ the pins restore: wavRev 17 again
  ✗ LIVE_BANDS names wavRev 17 (18)
  ✗ the practice stamps name wavRev 17 (puzzleScoreRev=3 speedPar=1 wavRev=18)
  ✗ only an intro demo recorded on wavRev 16 plays (a wavRev 15 demo shows the narrower formation)
  ✗ every deal is wavRev 17 (2000 not)
FAIL wavefront-wide-check: 9 of 95 checks failed
```

### bottom-clearance-check burst wavefront cross · retry

```text
FAIL burst (Fission): 1 problem(s)
FAIL wavefront (Wavefront): 8 problem(s)
FAIL cross (Spacewalk): 8 problem(s)
  burst: waitFor: Timeout 90000ms exceeded.
  wavefront stage 375x667: arcade play column ends 0px above the bottom (want 16)
  wavefront stage 375x587 (667 with 80px toolbar): arcade play column ends 0px above the bottom (want 16)
  wavefront stage 390x844: arcade play column ends 0px above the bottom (want 16)
  wavefront stage 390x764 (844 with 80px toolbar): arcade play column ends 0px above the bottom (want 16)
  wavefront stage 375x667 with a 34px home bar: arcade play column ends 34px above the bottom (want 16)
  wavefront stage 390x844 with a 34px home bar: arcade play column ends 34px above the bottom (want 16)
  wavefront stage iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): arcade play column ends 34px above the bottom of the screen (want 16)
  wavefront stage iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): arena box ends 34px above the bottom of the screen (want exactly 16)
  cross stage 375x667: arcade play column ends 0px above the bottom (want 16)
  cross stage 375x587 (667 with 80px toolbar): arcade play column ends 0px above the bottom (want 16)
  cross stage 390x844: arcade play column ends 0px above the bottom (want 16)
  cross stage 390x764 (844 with 80px toolbar): arcade play column ends 0px above the bottom (want 16)
  cross stage 375x667 with a 34px home bar: arcade play column ends 34px above the bottom (want 16)
  cross stage 390x844 with a 34px home bar: arcade play column ends 34px above the bottom (want 16)
  cross stage iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): arcade play column ends 34px above the bottom of the screen (want 16)
  cross stage iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): arena box ends 34px above the bottom of the screen (want exactly 16)
FAIL: 17 problem(s): a control under 12px clearance or clipped, an arcade column or lowest control not 16px up (in a browser or a home-screen app), or a seam (2/3 games measured)
```

### retro-b-check

```text
[cross] client/server desync {
  tick: 300,
  client: {
    tick: 300,
    crossings: 1,
    lane: 0,
    col: 6,
    hop: 0,
    hopDir: 1,
    reached: 0,
    crossStart: 315,
    pauseUntil: 315,
    laneSpeed: 327,
    lives: 4,
    clean: 1,
    flags: 0,
    checksum: 3660872179,
  },
  server: {
    tick: 300,
    crossings: 1,
    lane: 0,
    col: 6,
    hop: 0,
    hopDir: 1,
    reached: 0,
    crossStart: 315,
    pauseUntil: 315,
    laneSpeed: 327,
    lives: 4,
    clean: 1,
    flags: 0,
    checksum: 1180523855,
  },
}
27 |           ? replayCrossRun(seed, raw, 16, level)
28 |           : game === "burst"
29 |             ? replayBurstRun(seed, raw, 16, level)
30 |             : replayWavefrontRun(seed, raw, 18, level);
31 |       assert(!r.flagged && r.score === 200);
32 |       assert.equal(gradeAnswer({ ...puzzle, seed }, raw, 0).score, 200);
                  ^
AssertionError: Expected values to be strictly equal:

190 !== 200

 generatedMessage: true,
     actual: 190,
   expected: 200,
   operator: "strictEqual",
       diff: "simple",
       code: "ERR_ASSERTION"

      at scripts/retro-b-check.ts:32:14

Bun v1.4.2 (Linux x64)
```

### overcharge-o2-check cross

```text
  Spacewalk crossRev 15: 101 checks, 8 failed (274213 ms)
  FAIL Spacewalk normal: 8 of 8 deals are crossRev 15 on crossRev 13's seed; crossPreOvercharge deals crossRev 13 (0)
  FAIL Spacewalk easy: 8 of 8 deals are crossRev 15 on crossRev 14's seed; crossPreOvercharge deals crossRev 14 (0)
  FAIL Spacewalk hard: 8 of 8 deals are crossRev 15 on crossRev 14's seed; crossPreOvercharge deals crossRev 14 (0)
  FAIL Spacewalk expert: 8 of 8 deals are crossRev 15 on crossRev 14's seed; crossPreOvercharge deals crossRev 14 (0)
  FAIL Spacewalk: LIVE_BANDS lists crossRev 15
  FAIL Spacewalk: the practice stamps follow (crossRev=17 puzzleScoreRev=3 speedPar=1)
  FAIL Spacewalk: a demo recorded on crossRev 13 still plays
  FAIL Spacewalk: a demo recorded on crossRev 15 plays
overcharge-o2-check: FAIL (8 of 101)
```
