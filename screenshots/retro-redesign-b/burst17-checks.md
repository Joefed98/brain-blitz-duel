# Fission check review · burstRev 17

**Unapplied.** Every minus line is the current source and every plus line is the proposal. Identical lines stay protected. This list supersedes the Fission candidates in [the earlier review](checks.md). The earlier protected layout, help, demo and historical proof assertions remain unchanged.

The bank and physics have not changed since revision 16. A revision 16 transcript must still be tested as revision 16. The new proofs use fresh transcripts and a separate regression test.

### scripts/burst-standard-check.ts:117

**Pending** Current room stamp, retaining the level and any historical relationships.

```diff
-ok(generateBurst().burstRev === BURST_REV_OVERCHARGE && (generatePuzzle("burst") as { burstRev?: number }).burstRev === BURST_REV_OVERCHARGE, "rooms deal burstRev 15 (burstRev 14's play with Overcharge; burstRev 13's rules with the middle atoms; burstRev 11 before the Retro overhaul)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok(generateBurst().burstRev === 17 && (generatePuzzle("burst") as { burstRev?: number }).burstRev === 17, "rooms deal burstRev 17"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/burst-standard-check.ts:118

**Pending** Current practice definition or cache stamp.

```diff
-ok((burstPuzzle.generate() as { burstRev?: number }).burstRev === BURST_REV_SMALL, "the practice definition deals burstRev 14");
+ok((burstPuzzle.generate() as { burstRev?: number }).burstRev === 17, "the practice definition deals burstRev 17");
```

### scripts/burst-standard-check.ts:119

**Pending** Current LIVE_BANDS revision. Preserve all other conditions.

```diff
-ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 10's core line, dealt as burstRev 15; ROUND_MAX 200"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok(LIVE_BANDS.burst.rev === 17 && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 10's core line, dealt as burstRev 17; ROUND_MAX 200"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/fission-carry-check.ts:80

**Pending** Current room stamp, retaining the level and any historical relationships.

```diff
-ok(generateBurst().burstRev === BURST_REV_OVERCHARGE, "rooms deal burstRev 15 (burstRev 14's play with Overcharge; burstRev 13 with the middle atoms; burstRev 11 before the Retro overhaul; was 9)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok(generateBurst().burstRev === 17, "rooms deal burstRev 17"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/fission-carry-check.ts:81

**Pending** Current LIVE_BANDS revision. Preserve all other conditions.

```diff
-ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE && roundMaxFor("burst") === 200, "LIVE_BANDS deals burstRev 15 (was 9); ROUND_MAX 200"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok(LIVE_BANDS.burst.rev === 17 && roundMaxFor("burst") === 200, "LIVE_BANDS deals burstRev 17 (was 9); ROUND_MAX 200"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/burst-small-check.ts:131

**Pending** Current room stamp, retaining the level and any historical relationships.

```diff
-  ok(generateBurst().burstRev === BURST_REV_OVERCHARGE && (generatePuzzle("burst") as any).burstRev === BURST_REV_OVERCHARGE, "rooms deal burstRev 15 (burstRev 14's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(generateBurst().burstRev === 17 && (generatePuzzle("burst") as any).burstRev === 17, "rooms deal burstRev 17"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/burst-small-check.ts:134

**Pending** Current room stamp, retaining the level and any historical relationships.

```diff
-    ok(p.burstRev === BURST_REV_OVERCHARGE && p.level === level, `${level}: the level deal is burstRev 15 (${p.burstRev}, ${p.level})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+    ok(p.burstRev === 17 && p.level === level, `${level}: the level deal is burstRev 17 (${p.burstRev}, ${p.level})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/burst-small-check.ts:140

**Pending** Restore the historical deal and seed selected by the original oracle. Keep its replay and full score requirements.

```diff
-      const live = withSeededRandom(9000 + n, () => generatePuzzle("burst", opts as never)) as any;
+      const live = withSeededRandom(9000 + n, () => withDealOptions({ pins: ["burstPreRedesign"] }, () => generatePuzzle("burst", opts as never))) as any;
```

### scripts/burst-small-check.ts:147

**Keep unchanged** Keep the original seed mapping, entire payload and era comparison. Pin its input at line 140.

```diff
-      ok(a === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && b === BURST_REV_BIG && sa === burstDealSeedV14(sb, level) && list.includes(sa) && sorted(restLive) === sorted(restPinned), `${level} deal ${n}: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (${a} → ${b}, seed ${sa} / ${sb})`);
+      ok(a === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && b === BURST_REV_BIG && sa === burstDealSeedV14(sb, level) && list.includes(sa) && sorted(restLive) === sorted(restPinned), `${level} deal ${n}: burstPreSmall deals burstRev 13 on the room seed, burstRev 14 that seed's proved one (${a} → ${b}, seed ${sa} / ${sb})`);
```

### scripts/burst-small-check.ts:153

**Pending** Current LIVE_BANDS revision. Preserve all other conditions.

```diff
-  ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && LIVE_BANDS.burst.strictRev === BURST_REV_STRICT && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 14 (burstRev 10's core line, the same strict revision); ROUND_MAX 200");
+  ok(LIVE_BANDS.burst.rev === 17 /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && LIVE_BANDS.burst.strictRev === BURST_REV_STRICT && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 17 (burstRev 10's core line, the same strict revision); ROUND_MAX 200");
```

### scripts/burst-small-check.ts:154

**Pending** Current practice definition or cache stamp.

```diff
-  ok((burstPuzzle.generate() as any).burstRev === BURST_REV_SMALL, "the practice definition deals burstRev 14");
+  ok((burstPuzzle.generate() as any).burstRev === 17, "the practice definition deals burstRev 17");
```

### scripts/burst-small-check.ts:156

**Pending** The same artwork and bounds are drawn using the directional factory.

```diff
-  ok(/game=\{burstArtGameFor\(BURST_REV_SMALL\)\}/.test(page) && /worldH=\{burstWorldHFor\(BURST_REV_SMALL\)\}/.test(page), "the intro still is drawn on burstRev 14");
+  ok(/game=\{burstArtGameFor\(BURST_REV_DIRECTIONAL\)\}/.test(page) && /worldH=\{burstWorldHFor\(BURST_REV_DIRECTIONAL\)\}/.test(page), "the intro still is drawn on burstRev 17");
```

### scripts/burst-small-check.ts:157

**Keep unchanged** This tests the prior 14/15 demo policy. A separate approval is needed for demo eligibility. No substitution of accepted stamps proposed.

```diff
-  ok(JSON.stringify(SAME_PLAY_DEMO_REVS.burst) === JSON.stringify([BURST_REV_SMALL, BURST_REV_OVERCHARGE]) && demoRevAccepted("burst", BURST_REV_SMALL) && !demoRevAccepted("burst", BURST_REV_BIG), "only an intro demo recorded on burstRev 14 or 15 plays (burstRev 13's stopped)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(JSON.stringify(SAME_PLAY_DEMO_REVS.burst) === JSON.stringify([BURST_REV_SMALL, BURST_REV_OVERCHARGE]) && demoRevAccepted("burst", BURST_REV_SMALL) && !demoRevAccepted("burst", BURST_REV_BIG), "only an intro demo recorded on burstRev 14 or 15 plays (burstRev 13's stopped)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/burst-small-check.ts:158

**Pending** Current practice definition or cache stamp.

```diff
-  ok(/burstRev=15\b/.test(PRACTICE_STAMPS.burst ?? ""), `the practice stamps name burstRev 15 (${PRACTICE_STAMPS.burst})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(/burstRev=17\b/.test(PRACTICE_STAMPS.burst ?? ""), `the practice stamps name burstRev 17 (${PRACTICE_STAMPS.burst})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/burst-small-check.ts:286

**Pending** Restore the historical deal and seed selected by the original oracle. Keep its replay and full score requirements.

```diff
-  const puzzle = dealAt("burst", "normal", PERFECT_DEAL);
+  const puzzle = withDealOptions({ pins: ["burstPreRedesign"] }, () => dealAt("burst", "normal", PERFECT_DEAL));
```

### scripts/burst-small-check.ts:288

**Keep unchanged** Preserve the historical oracle, seed, full score, penalties and completion conditions. Restore its deal at line 286.

```diff
-  ok(seed === PERFECT_DEAL_SEED && (puzzle as any).burstRev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */, `deal ${PERFECT_DEAL} is burstRev 15 on seed ${PERFECT_DEAL_SEED} (${(puzzle as any).burstRev}, ${seed})`);
+  ok(seed === PERFECT_DEAL_SEED && (puzzle as any).burstRev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */, `deal ${PERFECT_DEAL} is burstRev 15 on seed ${PERFECT_DEAL_SEED} (${(puzzle as any).burstRev}, ${seed})`);
```

### scripts/burst-small-check.ts:293

**Keep unchanged** Preserve the historical oracle, seed, full score, penalties and completion conditions. Restore its deal at line 286.

```diff
-  ok(g.score === 200 && replay.score === 200 && !replay.flagged, `the oracle's run scores 200 through gradeAnswer and the server replay (${g.score}, ${replay.score})`);
+  ok(g.score === 200 && replay.score === 200 && !replay.flagged, `the oracle's run scores 200 through gradeAnswer and the server replay (${g.score}, ${replay.score})`);
```

### scripts/burst-small-check.ts:294

**Keep unchanged** Preserve the historical oracle, seed, full score, penalties and completion conditions. Restore its deal at line 286.

```diff
-  ok(p.core === BURST_V10_PARTS.core && p.clear === BURST_V10_PARTS.clear && p.gold === BURST_V10_PARTS.gold && p.lives === 0 && p.misses === 0, `every part at its maximum, no penalty (${JSON.stringify(p)})`);
+  ok(p.core === BURST_V10_PARTS.core && p.clear === BURST_V10_PARTS.clear && p.gold === BURST_V10_PARTS.gold && p.lives === 0 && p.misses === 0, `every part at its maximum, no penalty (${JSON.stringify(p)})`);
```

### scripts/burst-small-check.ts:296

**Keep unchanged** Preserve the historical oracle, seed, full score, penalties and completion conditions. Restore its deal at line 286.

```diff
-  ok(state.done === 1 && state.lives === BURST_LIVES && state.hits === BURST_V10_ATOMS && burstGoldenCount(state) >= BURST_V14_GOLD_FULL && (state.clearPts ?? 0) >= BURST_V14_CLEAR_FULL && (state.clearPts ?? 0) <= BURST_V10_CLEAR_PER_WAVE * 5, "a complete run: 87 atoms, the wave clears and golden atoms full, no life lost");
+  ok(state.done === 1 && state.lives === BURST_LIVES && state.hits === BURST_V10_ATOMS && burstGoldenCount(state) >= BURST_V14_GOLD_FULL && (state.clearPts ?? 0) >= BURST_V14_CLEAR_FULL && (state.clearPts ?? 0) <= BURST_V10_CLEAR_PER_WAVE * 5, "a complete run: 87 atoms, the wave clears and golden atoms full, no life lost");
```

### scripts/retro-overhaul-check.ts:289

**Pending** Current room stamp, retaining the level and any historical relationships.

```diff
-  ok((generatePuzzle("burst") as any).burstRev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && BURST_REV_SMALL === BURST_REV_BIG + 1 && BURST_REV_BIG === BURST_REV_WIDE + 1 && BURST_REV_WIDE === BURST_REV_AIM + 1, "burst: rooms deal burstRev 14 (burstRev 13 one below it, then 12)");
+  ok((generatePuzzle("burst") as any).burstRev === 17 /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && BURST_REV_SMALL === BURST_REV_BIG + 1 && BURST_REV_BIG === BURST_REV_WIDE + 1 && BURST_REV_WIDE === BURST_REV_AIM + 1, "burst: rooms deal burstRev 17");
```

### scripts/retro-overhaul-check.ts:294

**Pending** Current LIVE_BANDS revision. Preserve all other conditions.

```diff
-  ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && playRevOf("burst", BURST_REV_WIDE) === playRevOf("burst", BURST_REV_AIM), "burst: LIVE_BANDS reads burstRev 14; burstRev 12 keeps burstRev 11's play");
+  ok(LIVE_BANDS.burst.rev === 17 /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && playRevOf("burst", BURST_REV_WIDE) === playRevOf("burst", BURST_REV_AIM), "burst: LIVE_BANDS reads burstRev 17; burstRev 12 keeps burstRev 11's play");
```

### scripts/scoring-audit-arcade-check.ts:56

**Pending** The three live versions are 18, 17 and 17. The historical scoring audit retains its separate pins and fixtures.

```diff
-const RETRO_LIVE_STAMPS: Record<string, number> = { wavefront: WAV_REV_CHARGE + 3, burst: BURST_REV_SMALL + 1, cross: CROSS_REV_KEEP + 3 }; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): wavRev 17 and burstRev 15; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): crossRev 15
+const RETRO_LIVE_STAMPS: Record<string, number> = { wavefront: WAV_REV_CHARGE + 4, burst: BURST_REV_SMALL + 3, cross: CROSS_REV_KEEP + 5 };
```

### scripts/retro-b-input-audit.ts:14

**Pending** Import the existing pin helper for the frozen revision 16 audit.

```diff
-import { generatePuzzle } from "../src/lib/duel/generate.server";
+import { generatePuzzle } from "../src/lib/duel/generate.server";
+import { withDealOptions } from "../src/lib/duel/dealEra";
```

### scripts/retro-b-input-audit.ts:20

**Pending** Reproduce the old snap contract on its original deal. Leave the explicit stamp, snap and grade assertions intact.

```diff
-  const puzzle = generatePuzzle("burst", { level }),
+  const puzzle = withDealOptions({ pins: ["burstPreDirectional"] }, () => generatePuzzle("burst", { level })),
```

### scripts/retro-b-input-audit.ts:22

**Keep unchanged** This must continue to require the original stamp.

```diff
-  assert(puzzle.type === "burst" && puzzle.burstRev === 16);
+  assert(puzzle.type === "burst" && puzzle.burstRev === 16);
```

### scripts/retro-b-check.ts:10

**Pending** The original bank includes two historical input formats.

```diff
-import { dealAt } from "./level-tune";
+import { dealAt } from "./level-tune";
+import { withDealOptions } from "../src/lib/duel/dealEra";
```

### scripts/retro-b-check.ts:17

**Pending** Pair all stored revision 16 Spacewalk and Fission logs with their original deal. Wavefront remains on 18. The separate historical Spacewalk delay proposal at line 40 is unchanged.

```diff
-    const puzzle = dealAt(game, level, 2026);
+    const puzzle = withDealOptions({ pins: ["crossPreFast", "burstPreDirectional"] }, () => dealAt(game, level, 2026));
```

### scripts/retro-b-check.ts:31

**Keep unchanged** Preserve the perfect-score assertion.

```diff
-      assert(!r.flagged && r.score === 200);
+      assert(!r.flagged && r.score === 200);
```

### scripts/retro-b-check.ts:32

**Keep unchanged** Preserve the perfect-score assertion.

```diff
-      assert.equal(gradeAnswer({ ...puzzle, seed }, raw, 0).score, 200);
+      assert.equal(gradeAnswer({ ...puzzle, seed }, raw, 0).score, 200);
```

### scripts/overcharge-o1-check.ts:218

**Pending** Keep this revision 15 versus 14 comparison on its original deal bank with exactly the same seed equality.

```diff
-      const now = withSeededRandom(9600 + n, () => generatePuzzle(c.type, opts as never)) as unknown as Record<string, unknown>;
+      const now = withSeededRandom(9600 + n, () => withDealOptions({ pins: c.type === "burst" ? ["burstPreRedesign"] : [] }, () => generatePuzzle(c.type, opts as never))) as unknown as Record<string, unknown>;
```

### scripts/overcharge-o1-check.ts:225

**Pending** Check the live Fission metadata against 17 without changing the revision 15 Overcharge simulation or any other game.

```diff
-  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === c.rev, `${T}: LIVE_BANDS lists ${c.field} ${c.rev}`);
+  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === (c.type === "burst" ? 17 : c.rev), `${T}: LIVE_BANDS lists ${c.field} ${(c.type === "burst" ? 17 : c.rev)}`);
```

### scripts/overcharge-o1-check.ts:226

**Pending** Check the live Fission metadata against 17 without changing the revision 15 Overcharge simulation or any other game.

```diff
-  ok(new RegExp(`${c.field}=${c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);
+  ok(new RegExp(`${c.field}=${(c.type === "burst" ? 17 : c.rev)}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);
```

### scripts/overcharge-o1-check.ts:317

**Keep unchanged** Historical demo expectations are protected. They conflict with the current cannon geometry. No change proposed.

```diff
-  ok(acceptIntroDemo(c.type, demo(c.before("normal"))) !== null, `${T}: a demo recorded on ${c.field} ${c.before("normal")} still plays`);
+  ok(acceptIntroDemo(c.type, demo(c.before("normal"))) !== null, `${T}: a demo recorded on ${c.field} ${c.before("normal")} still plays`);
```

### scripts/overcharge-o1-check.ts:318

**Keep unchanged** Historical demo expectations are protected. They conflict with the current cannon geometry. No change proposed.

```diff
-  ok(acceptIntroDemo(c.type, demo(c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.rev} plays`);
+  ok(acceptIntroDemo(c.type, demo(c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.rev} plays`);
```

### scripts/arcade-standard-check.ts:55

**Keep unchanged** Keep the existing standard and help assertions. The revision 15 oracle is historical. Do not relabel it as a 17 run.

```diff
-  { type: "burst", field: "burstRev", rev: 15, batch: "A" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  { type: "burst", field: "burstRev", rev: 15, batch: "A" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
```

### scripts/arcade-standard-check.ts:257

**Keep unchanged** Keep the existing standard and help assertions. The revision 15 oracle is historical. Do not relabel it as a 17 run.

```diff
-  ok(dealt === e.rev, `${t}: rooms deal ${e.field} ${e.rev} (got ${String(dealt)})`);
+  ok(dealt === e.rev, `${t}: rooms deal ${e.field} ${e.rev} (got ${String(dealt)})`);
```

### scripts/arcade-standard-check.ts:259

**Keep unchanged** Keep the existing standard and help assertions. The revision 15 oracle is historical. Do not relabel it as a 17 run.

```diff
-  ok(live?.field === e.field && live.rev === e.rev, `${t}: LIVE_BANDS lists ${e.field} ${e.rev} (has ${live?.field} ${live?.rev})`);
+  ok(live?.field === e.field && live.rev === e.rev, `${t}: LIVE_BANDS lists ${e.field} ${e.rev} (has ${live?.field} ${live?.rev})`);
```

### scripts/arcade-standard-check.ts:302

**Keep unchanged** Keep the existing standard and help assertions. The revision 15 oracle is historical. Do not relabel it as a 17 run.

```diff
-    for (const p of e.parts) ok(help.includes(String(p.max)), `${t}: the help states ${p.label}'s maximum ${p.max}`);
+    for (const p of e.parts) ok(help.includes(String(p.max)), `${t}: the help states ${p.label}'s maximum ${p.max}`);
```

### scripts/arcade-standard-check.ts:303

**Keep unchanged** Keep the existing standard and help assertions. The revision 15 oracle is historical. Do not relabel it as a 17 run.

```diff
-    for (const p of e.parts.slice(1)) ok(help.includes(p.label), `${t}: the help names ${p.label}`);
+    for (const p of e.parts.slice(1)) ok(help.includes(p.label), `${t}: the help names ${p.label}`);
```

### scripts/arcade-standard-check.ts:304

**Keep unchanged** Keep the existing standard and help assertions. The revision 15 oracle is historical. Do not relabel it as a 17 run.

```diff
-    for (const term of e.help.terms ?? []) ok(help.includes(term), `${t}: the help says "${term}"`);
+    for (const term of e.help.terms ?? []) ok(help.includes(term), `${t}: the help says "${term}"`);
```

### scripts/fission-repeat-check.ts:31

**Keep unchanged** The separate-control layout expectation remains under independent review.

```diff
-const arrows = (g: Geometry) => g.boxes.filter((b) => /^Move (left|right) /.test(b));
+const arrows = (g: Geometry) => g.boxes.filter((b) => /^Move (left|right) /.test(b));
```

### scripts/fission-repeat-check.ts:35

**Keep unchanged** The separate-control layout expectation remains under independent review.

```diff
-  for (const problem of judge(g)) failures.push(`run ${run}, ${label}: ${problem}`);
+  for (const problem of judge(g)) failures.push(`run ${run}, ${label}: ${problem}`);
```

### scripts/fission-repeat-check.ts:37

**Keep unchanged** The separate-control layout expectation remains under independent review.

```diff
-  if (now.length !== 2) failures.push(`run ${run}, ${label}: ${now.length} arrow buttons, want 2`);
+  if (now.length !== 2) failures.push(`run ${run}, ${label}: ${now.length} arrow buttons, want 2`);
```

### scripts/fission-repeat-check.ts:39

**Keep unchanged** The separate-control layout expectation remains under independent review.

```diff
-  else if (!sameBoxes(first, now)) failures.push(`run ${run}, ${label}: the arrows moved (${first.join(" | ")} → ${now.join(" | ")})`);
+  else if (!sameBoxes(first, now)) failures.push(`run ${run}, ${label}: the arrows moved (${first.join(" | ")} → ${now.join(" | ")})`);
```
