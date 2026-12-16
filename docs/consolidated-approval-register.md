# Joulz consolidated approval register

> **Latest checkpoint** — [Blockers, evidence and exact approval diffs](release-review/README.md). Decisions 4.08–4.16 and 4.18 are implemented. Use the new proposals for 1.01 and 4.03. Keep the live difficulty guards. Earlier findings and original proposals below are preserved for comparison. No check or fixture change has been approved at this checkpoint.

**Decision draft for Joe** · All six approved puzzle implementations included at `bda825348d43f10e25dc64fffe1fba86c43efa96`. [Read the decision summary and investigation results first](consolidated-decision-summary.md). This register supersedes all category packets. No check edits are authorised by this document. Approval comments inside source diffs refer only to their original branches.

No proposed edits have been installed or run as modified checks. Each numbered file is a separate decision. Within a file the minus lines are existing text and plus lines are proposed text. Context lines remain unchanged. Source comments about earlier approval are historical annotations only. Group 5 contains unresolved evidence with no safe test edit. A line from a compressed fixture means its decoded JSON field. Review raw Markdown if the GitHub viewer truncates a long fixture.

### Fast review

Start with these file decisions. The two Summit approvals remain independent. Numbers identify files, not individual assertion counts.

| Question | Decisions |
|---|---|
| Which totals and pools change? | 1.09, 1.15–16, 1.19 and 3.27 |
| How should old and current scoring coexist? | 2.18 Summit, 2.19 Free Cell demos, 2.20 Summit offline, 2.67 Classic goals |
| What changes in the Word fixtures? | 2.34 and 2.103 |
| Which expectations concern board and control placement? | 3.02 shared arcade rule and 3.04–09 Pattern |
| What needs a separate decision? | 4.01–07 including Ballpark at 4.04. The nine status captions are 4.08–16. The optional historical difficulty scope is 4.17. Review the new Kakuro eligibility hold in 4.18 separately. |
| Which Logic changes need scrutiny? | 1.20, 2.109–119, 3.28–31 and 4.17. Joined changes affect 2.28–29, 2.55, 2.104, 3.02, 3.10 and 3.11. |
| What remains unresolved? | Group 5 |

The proposed TypeScript snippets were parsed in memory. The review removes duplicate imported names from the self-replay and help checks. No proposal was run to establish a passing result.

### Decision guide

| Group | Risk | Coverage required |
|---|---|---|
| 1. Mechanical revisions and catalogue | Lower | Keep predecessor stamps, the original SQL seed and historical score tests. Confirm current rooms and practice agree. |
| 2. Historical compatibility and fixtures | High | Verify both recorded and current rules. Archive prior fixtures byte for byte and run original proofs against their source before refreshing current examples. No replacement of a failed historical score. |
| 3. Presentation and layout | Medium | Keep size constraints and input tests. Compare both phone sizes, real controls and finish feedback. |
| 4. Behavioural decisions | High | Decide individually. Keep checks intact pending approval. A wording change affects the UI, while the Ballpark proposal concerns only test input. |
| 5. Runtime and unresolved evidence | Blocking investigation | No automatic expectation change. Reproduce and classify before accepting a release. |

### How overlaps were resolved

- One combined retirement and room policy replaces every single-category count. The database seed remains 21 retired and 249 stars. The upgraded catalogue has 30 retired, 74 active, 222 stars, 174 live Classic challenges and 65 eligible offline games. Attention, Cards and Strategy use four distinct games with an 800 maximum. All other Score Attack picks retain five.
- One combined pin set, one ordered suffix and one three-dimensional view list replace branch-local counts. The existing 106 era names gain 29. The joined sequence ends in Attention, Pattern, Number, Word and the five Logic layers. Speed’s own generation path remains separate. Historical room digests were generated twice with the new eras pinned. The expected historical individual deals are unchanged.
- Retro five contributes 29 current comparisons, the earlier Breaker proof and one portrait rule. The last is folded into Speed’s lane check. Fission 17 supersedes the earlier Fission changes. The two revision 16 replay pins share one call. Historical input logs, thresholds and separate fresh proofs remain required. Keep Hover 14, Moon Climb 8, current Strategy banks and separate Retro writers.
- Summit stamp and offline decisions are independent. Free Cell demo comparison uses the prior Normal example. Historical cards progress uses the original six goal scales. Keep the new live proof beside them.
- Number’s 3% inclusive boundary stays covered. Its proposed miss uses 4%. The Easy versus Normal ladder remains unchanged. Strategy’s old Coral demo acceptance requires the unmodified foundation overcharge proof at `f2d73cc271d1d49b6712a3d84892215f53ae250d` plus current historical, visual and intro checks.
- Labyrinth wording is already approved and implemented. Nine other copy choices are separate. There is no proposed broad exemption from the identity check.

### Fixture preservation

Before a refresh, preserve each original under `scripts/fixtures/archive/pre-consolidation/` using the identical basename and full original bytes. The following Git blob IDs identify the exact copies to retain. No archive or fixture was written during review. Require legacy grades on the recorded era, alongside current checks. The Number source’s five missing current recordings are a review hold. Do not count a missing recording as coverage.

| Fixture | Existing blob to retain |
|---|---|
| `scripts/fixtures/attention-demos.json` | `24cb67fa30db9b544b586e7f51e878e18831ab04` |
| `scripts/fixtures/deal-identity.json.gz` | `2d065dbbdebf78abc32f3d33b8b88f3a19159236` |
| `scripts/fixtures/number-demos.json` | `2d994ae91a97009aa7fb2521ffc93a09b96b62d2` |
| `scripts/fixtures/room-settings-legacy.json` | `f95e2b3c03b863d09971fda0b0d0b4ff4b7b1f60` |
| `scripts/fixtures/word-demos.json` | `e7caa6d9e5234c03214b6fec737a39484c1eb24f` |
| `scripts/fixtures/logic2-demos.json` | `c742d75d1be133fc0cf79dae8492a8083190faed` |
| `scripts/fixtures/celebrations-off.json` | `fe592742563c3c49af7404303e74d22dd2bafd02` |

## 1. Mechanical revisions and catalogue

19 decisions.

### 1.01 · `scripts/arcade-standard-check.ts`

Align the current roster and curve with the active revision. Keep earlier boundaries, transcripts and oracle cases at the original revisions.
- #742 46](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard-check.ts#L46)

Make the central roster agree with the new Breaker entry and room deal.
- #742 66](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard-check.ts#L66)

Make the central roster agree with the new Hover entry and room deal.
- #742 164](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard-check.ts#L164)

Make the central roster agree with the new Blockzone entry and room deal.
- Strategy. The live roster must match bubbleRev 15.
- Strategy. The live roster must match inkRev 18.

```diff
--- a/scripts/arcade-standard-check.ts
+++ b/scripts/arcade-standard-check.ts
@@ -45,3 +45,3 @@
   // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): brkRev 12, the clearable wall.
-  { type: "breaker", field: "brkRev", rev: 14, batch: "A" }, // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  { type: "breaker", field: "brkRev", rev: 15, batch: "A" },
   // tiltRev 11 (3 Nov 2026): tiltRev 10's mazes with no gold stars, scored on par times and a clean run (tilt-rev11-check).
@@ -65,3 +65,3 @@
   // hoverRev 11 (16 Nov 2026, the Retro overhaul stage 3): hoverRev 10 starting shielded. Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul).
-  { type: "hover", field: "hoverRev", rev: 13, batch: "A" }, // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  { type: "hover", field: "hoverRev", rev: 14, batch: "A" },
   // skylineRev 10 (Nov 2026, the scoring audit): skylineRev 9's play; perfect drops counted, so more floors never score less.
@@ -71,3 +71,3 @@
   // consequence of D5's skylineRev 12).
-  { type: "skyline", field: "skylineRev", rev: 13, batch: "B" }, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  { type: "skyline", field: "skylineRev", rev: 14, batch: "B" }, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
   { type: "bintoss", field: "binRev", rev: 9, batch: "B" },
@@ -80,3 +80,3 @@
   { type: "rally", field: "rallyRev", rev: 15, batch: "B" }, // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
-  { type: "bubble", field: "bubbleRev", rev: 13, batch: "B" }, // bubbleRev 12 since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bubbleRev 13
+  { type: "bubble", field: "bubbleRev", rev: 15, batch: "B" }, // bubbleRev 12 since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bubbleRev 13
   // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): beatRev 12, beatRev 11 with a
@@ -100,3 +100,3 @@
   // birds, from a proved deal; ink-v14-check).
-  { type: "inkbridge", field: "inkRev", rev: 16, batch: "C" }, // Changed with Joe's approval, 27 Nov 2026 (D6): inkRev 16, inkRev 15's world on each level's own figures; inkRev 15 before it, since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence)
+  { type: "inkbridge", field: "inkRev", rev: 18, batch: "C" }, // Changed with Joe's approval, 27 Nov 2026 (D6): inkRev 16, inkRev 15's world on each level's own figures; inkRev 15 before it, since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence)
   // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): Orbit deals orbitRev 15 (grace:
@@ -163,3 +163,3 @@
   // deals blockfallRev 2 since 3 Nov 2026 (90 s, no hold, four parts re-fitted).
-  { type: "blockfall", field: "blockfallRev", rev: 4, batch: "Retro" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  { type: "blockfall", field: "blockfallRev", rev: 5, batch: "Retro" },
   // Ringer (Alley Roll alleyRollRev 2, 3 Nov 2026): the cup stack and the gold cup; four parts.
@@ -171,3 +171,3 @@
   // ricoRev 5 (22 Nov 2026, D5): the 30 × 60 ninja. Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's ricoRev 5).
-  { type: "ricochet", field: "ricoRev", rev: 6, batch: "Action" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  { type: "ricochet", field: "ricoRev", rev: 8, batch: "Action" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
 ];
```

### 1.02 · `scripts/arcade-standard/blockfall.ts`

Align the current roster and curve with the active revision. Keep earlier boundaries, transcripts and oracle cases at the original revisions.
- #742 31](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard/blockfall.ts#L31)

Match Blockzone’s live standard spec, which is now 5. This declaration alone does not prove current gameplay.
- #742 32](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard/blockfall.ts#L32)

Record 4 as the predecessor of 5. The checker still requires exactly one revision step.

```diff
--- a/scripts/arcade-standard/blockfall.ts
+++ b/scripts/arcade-standard/blockfall.ts
@@ -30,4 +30,4 @@
   field: "blockfallRev",
-  rev: 4, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): Normal's play is blockfallRev 2's, the levels' 3's
-  before: 3, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  rev: 5,
+  before: 4,
   parts: spec.parts,
```

### 1.03 · `scripts/arcade-standard/breaker.ts`

Align the current roster and curve with the active revision. Keep earlier boundaries, transcripts and oracle cases at the original revisions.
- #742 31](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard/breaker.ts#L31)

Declare Breaker 15 in the live standard entry. The current perfect method still proves 14, so this alone is insufficient to verify 15.

```diff
--- a/scripts/arcade-standard/breaker.ts
+++ b/scripts/arcade-standard/breaker.ts
@@ -30,3 +30,3 @@
   field: "brkRev",
-  rev: BRK_REV_OVERCHARGE, // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  rev: 15,
   parts: [
```

### 1.04 · `scripts/arcade-standard/hover.ts`

Align the current roster and curve with the active revision. Keep earlier boundaries, transcripts and oracle cases at the original revisions.
- #742 47](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/arcade-standard/hover.ts#L47)

Declare Hover 14 in the live standard entry. The current perfect method still proves 13, so this alone is insufficient to verify 14.

```diff
--- a/scripts/arcade-standard/hover.ts
+++ b/scripts/arcade-standard/hover.ts
@@ -46,3 +46,3 @@
   // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul).
-  rev: HOVER_REV_OVERCHARGE, // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  rev: 14,
   parts: [
```

### 1.05 · `scripts/arcade-standard/ricochet.ts`

Align the current roster and curve with the active revision. Keep earlier boundaries, transcripts and oracle cases at the original revisions.

```diff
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
+const REV = 8; // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
 const moonGame = moonGameFor(REV);
@@ -53,3 +53,3 @@
 export function moonRaw(seed: number, taps: readonly MoonEvent[]): string {
-  const events: ArcadeInputEvent[] = taps.map((e) => ({ t: e.t, k: NINJA_INPUT_TAP, a: e.a, b: 0, c: 0, d: 0 }));
+  const events: ArcadeInputEvent[] = taps.map((e) => ({ t: e.t, k: NINJA_INPUT_TAP, a: e.a, b: e.b ?? 0, c: 0, d: 0 }));
   const at = new Map(events.map((e) => [e.t, e]));
@@ -67,4 +67,4 @@
   field: "ricoRev",
-  rev: 6, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
-  before: MOON_MID_REV, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  rev: 8, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  before: 7, // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   parts: spec.parts,
@@ -78,3 +78,3 @@
   played: () => [
-    { label: "one tap, then idle", score: replayMoonRun(4, moonRaw(4, [{ t: 3, a: 0 }]), REV).score },
+    { label: "one tap, then idle", score: replayMoonRun(4, moonRaw(4, [{ t: 3, a: 0, b: 1 }, { t: 6, a: 0, b: -1 }]), REV).score },
     { label: "a tap on the first tick", score: moonGame.score({ ...moonGame.init(9), acted: 1 }), want: 1 },
@@ -88,3 +88,3 @@
     fullAt: MOON_MID_LINES.fullM, // Changed with Joe's approval, 27 Nov 2026 (D5's ricoRev 5: the height line full at 220 m)
-    at: (m: number) => ({ ...moonGame.init(3), acted: 1, best: MOON_MID_BODY.start + m * NINJA_PX_PER_M * 256 }), // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
+    at: (m: number) => ({ ...moonGame.init(3), acted: 1, best: ninjaBodyFor(REV).start + m * NINJA_PX_PER_M * 256 }), // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
     parts: (s: MoonState) => moonStdParts(s),
```

### 1.06 · `scripts/breaker-standard-check.ts`

Align live expectations with the registered revision. Preserve historical predecessor relationships and old score checks.
- #742 123](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-standard-check.ts#L123)

Match the Breaker practice generator, keeping the old standard-room pin separate.
- #742 124](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-standard-check.ts#L124)

Require Breaker 15 while retaining the straight-line curve and point assertions.

```diff
--- a/scripts/breaker-standard-check.ts
+++ b/scripts/breaker-standard-check.ts
@@ -122,4 +122,4 @@
   // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14): these two lines name brkRev 14, on brkRev 13's line.
-  ok((breakerPuzzle.generate() as { brkRev?: number }).brkRev === BRK_REV_CLEAR + 2, "practice's own generate deals brkRev 14 (brkRev 11 before the Retro overhaul)");
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_CLEAR + 2 && LIVE_BANDS.breaker.curve === BRK_V13_BAND_CURVE && BRK_V13_BAND_CURVE.points.at(-1) === BRK_V11_BAND_CURVE.points.at(-1), "LIVE_BANDS names brkRev 14 and brkRev 13's straight line");
+  ok((breakerPuzzle.generate() as { brkRev?: number }).brkRev === 15, "practice's own generate deals brkRev 15 (brkRev 11 before the Retro overhaul)");
+  ok(LIVE_BANDS.breaker.rev === 15 && LIVE_BANDS.breaker.curve === BRK_V13_BAND_CURVE && BRK_V13_BAND_CURVE.points.at(-1) === BRK_V11_BAND_CURVE.points.at(-1), "LIVE_BANDS names brkRev 15 and brkRev 13's straight line");
   ok(roundMaxFor("breaker") === 200 && BRK_V11_MAX === 200, "the round maximum is 200 and the parts add to it");
```

### 1.07 · `scripts/bubble-standard-check.ts`

Align live expectations with the registered revision. Preserve historical predecessor relationships and old score checks.
- Strategy. Import the scoped deal helper for the historical generation below.
- Strategy. Test the original 12 → 13 succession with the historical generator. Keep every revision relationship in the assertion.

```diff
--- a/scripts/bubble-standard-check.ts
+++ b/scripts/bubble-standard-check.ts
@@ -36,2 +36,3 @@
 import { generateBubble } from "../src/lib/duel/arcade.server";
+import { withDealOptions } from "../src/lib/duel/dealEra";
 import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
@@ -78,3 +79,3 @@
 // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): rooms deal bubbleRev 12.
-ok(generateBubble().bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1, `rooms deal bubbleRev ${BUB_REV_OC}, bubbleRev ${BUB_REV_FAST}'s play with Overcharge`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+ok(withDealOptions({ pins: ["strategyPreRedesign"] }, () => generateBubble()).bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1, `pre-redesign rooms deal bubbleRev ${BUB_REV_OC}, bubbleRev ${BUB_REV_FAST}'s play with Overcharge`);
 ok(String(PUZZLE_INSTRUCTIONS.bubble?.score ?? "").includes(stdHelpLines(BUB_V12_STD_SPEC)), "the help states every part and the 200 (the dealt bubbleRev 12 spec)");
```

### 1.08 · `scripts/burst-standard-check.ts`

Align live expectations with the registered revision. Preserve historical predecessor relationships and old score checks.
- #743 Fission 117

 Current room stamp, retaining the level and any historical relationships.
- #743 Fission 118

 Current practice definition or cache stamp.
- #743 Fission 119

 Current LIVE_BANDS revision. Preserve all other conditions.

```diff
--- a/scripts/burst-standard-check.ts
+++ b/scripts/burst-standard-check.ts
@@ -116,5 +116,5 @@
 // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's burstRev 14): the next three lines read burstRev 14.
-ok(generateBurst().burstRev === BURST_REV_OVERCHARGE && (generatePuzzle("burst") as { burstRev?: number }).burstRev === BURST_REV_OVERCHARGE, "rooms deal burstRev 15 (burstRev 14's play with Overcharge; burstRev 13's rules with the middle atoms; burstRev 11 before the Retro overhaul)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-ok((burstPuzzle.generate() as { burstRev?: number }).burstRev === BURST_REV_SMALL, "the practice definition deals burstRev 14");
-ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 10's core line, dealt as burstRev 15; ROUND_MAX 200"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok(generateBurst().burstRev === 17 && (generatePuzzle("burst") as { burstRev?: number }).burstRev === 17, "rooms deal burstRev 17"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok((burstPuzzle.generate() as { burstRev?: number }).burstRev === 17, "the practice definition deals burstRev 17");
+ok(LIVE_BANDS.burst.rev === 17 && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 10's core line, dealt as burstRev 17; ROUND_MAX 200"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
 ok(burstWorldHFor(BURST_REV_STD) === BURST_TALL_H, "the 390 × 650 world");
```

### 1.09 · `scripts/category-pool-check.ts`

Require nine unique retirements, the correct live pool and distinct scheduled lengths. Keep original migration seed, historic grades, existing room lengths and earned progress.

```diff
--- a/scripts/category-pool-check.ts
+++ b/scripts/category-pool-check.ts
@@ -40,4 +40,5 @@
   counts.push(`${category} ${active.length}`);
-  if (active.length < MIN_ACTIVE)
-    fail(`${category}: ${active.length} active games, the lobby needs at least ${MIN_ACTIVE}`);
+  const minimum = category === "attention" ? 4 : MIN_ACTIVE;
+  if (active.length < minimum)
+    fail(`${category}: ${active.length} active games, the lobby needs at least ${minimum}`);
   for (const type of active)
@@ -76,7 +77,12 @@
 // Changed with Joe's approval, 13 Nov 2026: nine games retired (Number, Attention and Pattern lose one, one and two) and Minefield moved to Logic.
-const POOL: Record<string, number> = { word: 9, number: 8, speed: 6, attention: 6, pattern: 8, logic: 14, arcade: ACTIVE_ARCADE_GAMES.length };
+const POOL: Record<string, number> = { word: 8, number: 6, speed: 6, attention: 4, pattern: 8, logic: 14, arcade: ACTIVE_ARCADE_GAMES.length };
 // Changed with Joe's approval, 13 Nov 2026: Minefield is a Logic game and Ringer is retired, so both leave the "arcade, active" list.
-for (const type of ["mahjong", "homerun", "freekick", "racing", "freecell", "tripeaks", "fivehands", "pyramid", "minigolf", "pool", "curling", "blockfall"] as const) expect(type, "arcade", false);
+for (const type of ["mahjong", "racing", "freecell", "tripeaks", "fivehands", "minigolf", "pool", "curling", "blockfall"] as const) expect(type, "arcade", false);
 expect("minesweeper", "logic", false);
 expect("alleyroll", "arcade", true);
+for (const type of ["homerun", "freekick", "balltrack", "pyramid"] as const) expect(type, "arcade", true);
+for (const type of ["rally", "orbit", "bastion"] as const) expect(type, "arcade", false);
+for (const type of ["symscan", "countup"] as const) expect(type, "attention", true);
+for (const type of ["equation", "measure"] as const) expect(type, "number", true);
+expect("codeword", "word", true);
 for (const [category, want] of Object.entries(POOL)) {
@@ -94,4 +100,4 @@
 // Changed with Joe's approval, 13 Nov 2026: Slice, Ringer, Swish and Flightpath retired and Minefield moved to Logic (37 → 32 arcade); nine retired (92 → 83).
-if (ACTIVE_ARCADE_GAMES.length !== 32) fail(`${ACTIVE_ARCADE_GAMES.length} active arcade games, want 32 (Full House and Muggins practice only since 1 Nov 2026, Golf Solitaire since 3 Nov 2026; Slice, Ringer, Swish and Flightpath retired and Minefield to Logic on 13 Nov 2026)`);
-if (ACTIVE_PUZZLE_TYPES.length !== 83) fail(`${ACTIVE_PUZZLE_TYPES.length} active games, want 83`);
+if (ACTIVE_ARCADE_GAMES.length !== 28) fail(`${ACTIVE_ARCADE_GAMES.length} active arcade games, want 28`);
+if (ACTIVE_PUZZLE_TYPES.length !== 74) fail(`${ACTIVE_PUZZLE_TYPES.length} active games, want 74`);

@@ -166,3 +172,3 @@
 console.log(
-  `PASS: every lobby category has at least ${MIN_ACTIVE} active games (${counts.join(", ")}; ${ACTIVE_PUZZLE_TYPES.length} active, ${RETIRED_PUZZLE_TYPES.length} retired); Chroma Lines, Pipeline and Heave in Pattern; the 19 deleted games and Memory gone; grading, scoring and generators never read a category, and rooms store only types and the host's selection`,
+  `PASS: Attention has four live games and every other lobby category has at least ${MIN_ACTIVE} (${counts.join(", ")}; ${ACTIVE_PUZZLE_TYPES.length} active, ${RETIRED_PUZZLE_TYPES.length} retired); Chroma Lines, Pipeline and Heave in Pattern; the 19 deleted games and Memory gone; grading, scoring and generators never read a category, and rooms store only types and the host's selection`,
 );
```

### 1.10 · `scripts/cross-x200-check.ts`

Align live expectations with the registered revision. Preserve historical predecessor relationships and old score checks.
- #743 199

  Match crossRev 17 in the current room generator.

```diff
--- a/scripts/cross-x200-check.ts
+++ b/scripts/cross-x200-check.ts
@@ -198,3 +198,3 @@
   // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): rooms deal crossRev 13 since stage 3.
-  ok(generateCross().crossRev === CROSS_REV_FLOW + 4, "rooms deal crossRev 15 (crossRev 13's play with Overcharge: crossRev 12's rules on lighter traffic), the no-stop streak on crossRev 9's world"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok(generateCross().crossRev === CROSS_REV_FLOW + 6, "rooms deal crossRev 17"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
 }
```

### 1.11 · `scripts/flip-x200-check.ts`

Align live expectations with the registered revision. Preserve historical predecessor relationships and old score checks.

```diff
--- a/scripts/flip-x200-check.ts
+++ b/scripts/flip-x200-check.ts
@@ -128,3 +128,3 @@
 // its deal with the pin, and LIVE_BANDS names flipRev 13 on its own line (flip-overhaul-check).
-ok(playRevOf("flip", FLIP_REV_GRACE - 1) === FLIP_REV_EXPAND && LIVE_BANDS.flip.rev === FLIP_REV_GRACE && liveStrictRev("flip") === FLIP_REV_STRICT, "LIVE_BANDS deals flipRev 13 (flipRev 12, flipRev 8's play, before 15 Nov 2026) and keeps flipRev 6 as its strict revision");
+ok(playRevOf("flip", FLIP_REV_GRACE - 1) === FLIP_REV_EXPAND && LIVE_BANDS.flip.rev === 15 && liveStrictRev("flip") === FLIP_REV_STRICT, "LIVE_BANDS deals flipRev 15 (flipRev 12, flipRev 8's play, before 15 Nov 2026) and keeps flipRev 6 as its strict revision");
 // Since 29 Oct 2026 rooms deal flipRev 10 (the arcade scoring standard, arcade-standard-check proves its parts): LIVE_BANDS
```

### 1.12 · `scripts/hover-standard-check.ts`

Align live expectations with the registered revision. Preserve historical predecessor relationships and old score checks.
- #742 138](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-standard-check.ts#L138)

Expect Hover 14 in rooms while still requiring the original standard to be revision 10.
- #742 140](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-standard-check.ts#L140)

Read the actual Hover practice generator’s zoom constant instead of the fitted revision 12.
- #742 141](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-standard-check.ts#L141)

Match the live Hover help stamp to 14 and keep the fitted curve identity check.
- #742 152](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-standard-check.ts#L152)

Match the standard entry to 14, retaining the 200-point sum. This depends on the entry change at hover.ts line 47.

```diff
--- a/scripts/hover-standard-check.ts
+++ b/scripts/hover-standard-check.ts
@@ -137,6 +137,6 @@
   // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): since stage 3 rooms and practice deal hoverRev 11 (hoverRev 10 starting shielded), on hoverRev 10's core line.
-  ok(HOVER_REV_STANDARD === 10 && generateHover().hoverRev === HOVER_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */, "rooms deal hoverRev 13 (hoverRev 12's play with Overcharge); hoverRev 12 (D5: hoverRev 11's play on fitted lines)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(HOVER_REV_STANDARD === 10 && generateHover().hoverRev === 14, "rooms deal hoverRev 14 (zoomed course)");
   const stage = readFileSync("src/puzzles/hover.tsx", "utf8");
-  ok(/hoverRev: HOVER_REV_FIT \}\) satisfies HoverPuzzleData/.test(stage), "practice deals hoverRev 12"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
-  ok(LIVE_BANDS.hover.rev === HOVER_REV_OVERCHARGE && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS lists hoverRev 13 on hoverRev 12's core line"); /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(/hoverRev: HOVER_REV_ZOOM \}\) satisfies HoverPuzzleData/.test(stage), "practice deals hoverRev 14");
+  ok(LIVE_BANDS.hover.rev === 14 && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS lists hoverRev 14 on hoverRev 12's core line");
   ok(playRevOf("hover", HOVER_REV_STANDARD) === HOVER_REV_EXPAND && playRevOf("hover", HOVER_REV_EXPAND) === HOVER_REV_EXPAND, "older checks read hoverRev 10 as hoverRev 9's play");
@@ -151,3 +151,3 @@
   ok(/barriers/.test(INTRO_SCORE.hover) && /star chains/.test(INTRO_SCORE.hover) && /gold stars/.test(INTRO_SCORE.hover) && /tight gates/.test(INTRO_SCORE.hover) && INTRO_SCORE.hover.endsWith("Up to 200."), `the intro names the parts (${INTRO_SCORE.hover})`);
-  ok(STANDARD.stamp === HOVER_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && STANDARD.parts.reduce((a, p) => a + p.max, 0) === 200, "the standard module lists parts summing to 200"); // Changed with Joe's approval, 27 Nov 2026 (D5's hoverRev 12)
+  ok(STANDARD.stamp === 14 && STANDARD.parts.reduce((a, p) => a + p.max, 0) === 200, "the standard module lists parts summing to 200");
 }
```

### 1.13 · `scripts/hover-x200-check.ts`

Align live expectations with the registered revision. Preserve historical predecessor relationships and old score checks.
- #742 160](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-x200-check.ts#L160)

Expect room revision 14 while retaining the explicit revision 9 expansion anchor.
- #742 162](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-x200-check.ts#L162)

Verify that practice uses the zoom stamp. Keep the historical revision 10 to 9 play mapping.
- #742 167](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-x200-check.ts#L167)

Require revision 14 in the help registry without changing its score curve.

```diff
--- a/scripts/hover-x200-check.ts
+++ b/scripts/hover-x200-check.ts
@@ -159,5 +159,5 @@
   // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): since stage 3 rooms deal hoverRev 11, hoverRev 10 starting shielded.
-  ok(generateHover().hoverRev === HOVER_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): hoverRev 13, hoverRev 12's play with Overcharge */ && HOVER_REV_EXPAND === 9, "rooms deal hoverRev 13 (hoverRev 12 with Overcharge: hoverRev 9's play on the standard, starting shielded, fitted lines)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(generateHover().hoverRev === 14 && HOVER_REV_EXPAND === 9, "rooms deal hoverRev 14 (zoomed course)");
   const stage = readFileSync("src/puzzles/hover.tsx", "utf8");
-  ok(/hoverRev: HOVER_REV_FIT \}\) satisfies HoverPuzzleData/.test(stage) && playRevOf("hover", HOVER_REV_STANDARD) === HOVER_REV_EXPAND, "practice deals hoverRev 12 (hoverRev 10 is hoverRev 9's play)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(/hoverRev: HOVER_REV_ZOOM \}\) satisfies HoverPuzzleData/.test(stage) && playRevOf("hover", HOVER_REV_STANDARD) === HOVER_REV_EXPAND, "practice deals hoverRev 14 (hoverRev 10 is hoverRev 9's play)");
   ok(/height=\{hoverWorldHFor\(data\.hoverRev\)\}/.test(stage), "the stage sizes its arena from the stored revision");
@@ -166,3 +166,3 @@
   // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): the help reads hoverRev 11 (hoverRev 10 starting shielded) since stage 3, on the same curve.
-  ok(LIVE_BANDS.hover.rev === HOVER_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "the help reads the dealt revision's curve (hoverRev 10's core, on hoverRev 11)"); // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12)
+  ok(LIVE_BANDS.hover.rev === 14 && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "the help reads the dealt curve for hoverRev 14");
   ok(roundMaxFor("hover") === 200, "Hover's round maximum is 200");
```

### 1.14 · `scripts/ink-x200-check.ts`

Align live expectations with the registered revision. Preserve historical predecessor relationships and old score checks.
- Strategy. Only the live band has moved. Keep historical play, strict revision and any curve checks.

```diff
--- a/scripts/ink-x200-check.ts
+++ b/scripts/ink-x200-check.ts
@@ -124,3 +124,3 @@
   const wasInk = pinInkPreClover(true);
-  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_EXPAND === 10 && INK_REV_SPREAD === 11 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul) */ /* Changed with Joe's approval, 27 Nov 2026 (D6) */ live.rev === INK_REV_D6 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 10's world, ink-v11-check; inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures), measured against inkRev 8");
+  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_EXPAND === 10 && INK_REV_SPREAD === 11 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul) */ /* Changed with Joe's approval, 27 Nov 2026 (D6) */ live.rev === 18 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 10's world, ink-v11-check; inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 18, measured against inkRev 8");
   pinInkPreClover(wasInk);
```

### 1.15 · `scripts/practice-progress-check.ts`

Require nine unique retirements, the correct live pool and distinct scheduled lengths. Keep original migration seed, historic grades, existing room lengths and earned progress.

```diff
--- a/scripts/practice-progress-check.ts
+++ b/scripts/practice-progress-check.ts
@@ -161,3 +161,3 @@
     // Changed with Joe's approval, 13 Nov 2026: nine games retired, 83 live games × 3 levels = 249.
-    check(rules.STAR_TOTAL_MAX === 249 && ACTIVE_PUZZLE_TYPES.length * rules.STARS_PER_GAME === rules.STAR_TOTAL_MAX, `249 stars: ${ACTIVE_PUZZLE_TYPES.length} games × 3 levels`);
+    check(rules.STAR_TOTAL_MAX === 222 && ACTIVE_PUZZLE_TYPES.length * rules.STARS_PER_GAME === rules.STAR_TOTAL_MAX, `222 stars: ${ACTIVE_PUZZLE_TYPES.length} games × 3 levels`);
     check(rules.GEM_THRESHOLDS.map((g) => `${g.gem}:${g.stars}`).join() === NEEDS.map(([g, n]) => `${g}:${n}`).join(), "the gem thresholds are the master plan's");
```

### 1.16 · `scripts/retirement-check.ts`

Require nine unique retirements, the correct live pool and distinct scheduled lengths. Keep original migration seed, historic grades, existing room lengths and earned progress.

```diff
--- a/scripts/retirement-check.ts
+++ b/scripts/retirement-check.ts
@@ -1,3 +1,3 @@
 /**
- * retirement-check (13 Nov 2026, Joe's rule): retired games are out of the app. Every one of the 21 in RETIRED_TYPES
+ * retirement-check (13 Nov 2026, Joe's rule): retired games are out of the app. Every one of the 30 in RETIRED_TYPES
  * (src/lib/duel/catalogue.ts, the one switch) is hidden from every place a player can choose, play or earn from it, and
@@ -5,8 +5,8 @@
  *
- *  1. The switch: 21 retired games (the nine of 13 Nov 2026 among them); isPlayable says no to each and yes to the 83
+ *  1. The switch: 30 retired games (including both groups of nine); isPlayable says no to each and yes to the 74
  *     live ones; the counts (live games, categories, groups) come from it.
  *  2. Where games are offered: room picks, the Dailies' categories, Score Attack's and the Category Cup's picks (every
- *     one holds at least 5 live games), offline packs, Warm up, Practice challenges, recorded rated runs, the Daily
+ *     one can supply the scheduled number of distinct games), offline packs, Warm up, Practice challenges, recorded rated runs, the Daily
  *     archive's days, friend challenges, the shop's pool and Customise's skins: no retired game anywhere.
- *  3. Counting: the star total is every live game × 3 (249), a retired game's star never counts, and every gem
+ *  3. Counting: the star total is every live game × 3 (222), a retired game's star never counts, and every gem
  *     threshold is at most the live star total and rising (Diamond is every live star), so a retirement can't make a gem
@@ -17,3 +17,3 @@
  *     replay and grade to the same score, verdict and stored extra today, two or more rounds of each game.
- *  5. The database (local PostgreSQL 16, every migration): the mirror holds the 21 and 249; the star total and the badge
+ *  5. The database (local PostgreSQL 16, every migration): the mirror holds the 30 and 222; the star total and the badge
  *     facts leave a retired game's stars and completions out but keep them stored; Diamond unlocks at every live star; a
@@ -30,2 +30,3 @@
 import { ROOM_PICKS, pickTypes } from "../src/lib/duel/roomSettings";
+import { scoreAttackRounds } from "../src/lib/tournaments/rules";
 import { CUP_ROTATION } from "../src/lib/tournaments/eventRules";
@@ -57,2 +58,3 @@
 const EARLIER = ["rooftop", "swerve", "dual", "steady", "hotfloor", "dig", "junction", "wordfall", "snip", "pokersquares", "muggins", "golfsol"];
+const REDESIGN = ["symscan", "countup", "equation", "measure", "codeword", "homerun", "freekick", "balltrack", "pyramid"];
 const retired = [...RETIRED_TYPES] as string[];
@@ -60,5 +62,5 @@
 /* 1. The switch */
-check(retired.length === 21 && [...NINE, ...EARLIER].every((t) => RETIRED_TYPES.has(t as never)), `21 retired games, the nine of 13 Nov 2026 among them (${retired.length})`);
+check(retired.length === 30 && [...NINE, ...EARLIER, ...REDESIGN].every((t) => RETIRED_TYPES.has(t as never)), `30 retired games, including both groups of nine (${retired.length})`);
 check(retired.every((t) => !isPlayable(t)) && ACTIVE_PUZZLE_TYPES.every((t) => isPlayable(t)), "isPlayable: no for every retired game, yes for every live one");
-check(ACTIVE_PUZZLE_TYPES.length === 83 && PUZZLE_TYPES.length === ACTIVE_PUZZLE_TYPES.length + retired.length, `83 live games (${ACTIVE_PUZZLE_TYPES.length})`);
+check(ACTIVE_PUZZLE_TYPES.length === 74 && PUZZLE_TYPES.length === ACTIVE_PUZZLE_TYPES.length + retired.length, `74 live games (${ACTIVE_PUZZLE_TYPES.length})`);
 check(!isPlayable("not-a-game") && !isPlayable(undefined), "an unknown id is never playable");
@@ -66,3 +68,3 @@
 check(arcadeRetired.length === 0, `no retired game among the active arcade games (${arcadeRetired.join(", ")})`);
-check(["slice", "alleyroll", "bintoss", "bullseye"].every((t) => (RETIRED_ARCADE_GAMES as readonly string[]).includes(t as never)), "the four retired arcade games are in RETIRED_ARCADE_GAMES");
+check(["slice", "alleyroll", "bintoss", "bullseye", "balltrack", "homerun", "freekick", "pyramid"].every((t) => (RETIRED_ARCADE_GAMES as readonly string[]).includes(t as never)), "both groups of four retired arcade games are in RETIRED_ARCADE_GAMES");
 check([...ACTIVE_ARCADE_GAMES].sort().join() === [...typesInCategory("arcade")].sort().join(), "the active arcade worlds are exactly the live Arcade games");
@@ -76,3 +78,5 @@
   const n = pickTypes(pick).length;
-  check(n >= SCORE_ATTACK_ROUNDS && n >= 5, `Score Attack and the Category Cup: ${pick} holds at least 5 live games (${n})`);
+  const short = ["attention", "cards", "strategy"].includes(pick);
+  check(short ? n === 4 : n >= 5, `Distinct games in ${pick}: ${n}`);
+  check(SCORE_ATTACK_ROUNDS === 5 && scoreAttackRounds(pick) === (short ? 4 : 5), `Score Attack rounds for ${pick}`);
 }
@@ -111,3 +115,3 @@
 /* 3. Counting */
-check(STAR_TOTAL_MAX === ACTIVE_PUZZLE_TYPES.length * STARS_PER_GAME && STAR_TOTAL_MAX === 249, `the star total is every live game × 3 (${STAR_TOTAL_MAX})`);
+check(STAR_TOTAL_MAX === ACTIVE_PUZZLE_TYPES.length * STARS_PER_GAME && STAR_TOTAL_MAX === 222, `the star total is every live game × 3 (${STAR_TOTAL_MAX})`);
 check(!starCounts("slice", "classic") && starCounts("sudoku", "classic") && !starCounts("sudoku", "expert"), "a retired game's star never counts");
@@ -118,4 +122,4 @@
 check(mirror.starTotal === STAR_TOTAL_MAX && mirror.retired.join() === [...retired].sort().join(), "the server's mirror is RETIRED_TYPES and the star total");
-const migration = readFileSync("supabase/migrations/20261117300000_retired_games.sql", "utf8");
-const seed = /VALUES \(true, ARRAY\[([^\]]*)\]::text\[\], (\d+)\)/.exec(migration);
+const migration = readFileSync("supabase/migrations/20261216090000_consolidated_retirements.sql", "utf8");
+const seed = /target_ids constant text\[\] := ARRAY\[([^\]]*)\];[\s\S]+VALUES \(true, target_ids, (\d+)\)/.exec(migration);
 const seeded = seed ? [...seed[1]!.matchAll(/'([a-z]+)'/g)].map((m) => m[1]!).sort() : [];
@@ -180,3 +184,3 @@
     };
-    check(q("SELECT array_length(retired, 1) || ':' || star_total FROM public.game_retirement;") === "21:249", "the mirror holds 21 games and 249 stars");
+    check(q("SELECT array_length(retired, 1) || ':' || star_total FROM public.game_retirement;") === "30:222", "the mirror holds 30 games and 222 stars");
     const U = "00000000-0000-4000-8000-0000000000a1";
@@ -184,3 +188,3 @@
        INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth) VALUES ('${U}', 'Retiree', 'retiree', 3, DATE '1990-01-01');`);
-    // 248 live stars and one on a retired game (Gradient), and a completed challenge on each.
+    // 221 live stars and one on a retired game (Gradient), and a completed challenge on each.
     const liveGames = ACTIVE_PUZZLE_TYPES.slice();
@@ -191,14 +195,14 @@
     q(`INSERT INTO public.practice_progress (user_id, game_id, level, best_score, star_at, star_score) VALUES ${rows.join(", ")};`);
-    check(q(`SELECT public.practice_star_total('${U}');`) === "248", "the star total leaves the retired game's star out (248 of 249)");
+    check(q(`SELECT public.practice_star_total('${U}');`) === "221", "the star total leaves the retired game's star out (221 of 222)");
     check(q(`SELECT count(*) FROM public.practice_progress WHERE user_id = '${U}' AND game_id = 'tiles';`) === "1", "the retired game's star stays stored");
-    check(!/diamond/.test(q(`SELECT public.practice_sync_gems('${U}');`)) && /obsidian/.test(q(`SELECT array_to_string(array_agg(gem), ',') FROM public.gem_unlocks WHERE user_id = '${U}';`)), "248 live stars unlock Obsidian, not Diamond");
+    check(!/diamond/.test(q(`SELECT public.practice_sync_gems('${U}');`)) && /obsidian/.test(q(`SELECT array_to_string(array_agg(gem), ',') FROM public.gem_unlocks WHERE user_id = '${U}';`)), "221 live stars unlock Obsidian, not Diamond");
     const lastGame = liveGames.at(-1)!;
     q(`INSERT INTO public.practice_progress (user_id, game_id, level, best_score, star_at, star_score) VALUES ('${U}', '${lastGame}', 'hard', 190, now(), 190);`);
-    check(q(`SELECT public.practice_star_total('${U}');`) === "249" && /diamond/.test(q(`SELECT public.practice_sync_gems('${U}');`)), "every live star unlocks Diamond");
+    check(q(`SELECT public.practice_star_total('${U}');`) === "222" && /diamond/.test(q(`SELECT public.practice_sync_gems('${U}');`)), "every live star unlocks Diamond");
     const facts = q(`SELECT public.badge_facts('${U}', '{}'::jsonb)::text;`);
-    check(/"stars": 249/.test(facts) && !/"tiles"/.test(facts), `the badge facts count live stars only and leave Gradient out of the starred games`);
+    check(/"stars": 222/.test(facts) && !/"tiles"/.test(facts), `the badge facts count live stars only and leave Gradient out of the starred games`);
     // Bring-back through the server's sync: Gradient counts again; a gem once unlocked stays.
-    check(q(`SET ROLE service_role; SELECT public.game_retirement_sync(ARRAY['rooftop'], 252);`) === "t", "the server's sync changes the mirror");
-    check(q(`SELECT public.practice_star_total('${U}');`) === "250", "bring-back: the restored game's star counts again");
-    check(q(`SET ROLE service_role; SELECT public.game_retirement_sync(ARRAY['rooftop'], 252);`) === "f", "the sync writes only when the list changed");
+    check(q(`SET ROLE service_role; SELECT public.game_retirement_sync(ARRAY['rooftop'], 225);`) === "t", "the server's sync changes the mirror");
+    check(q(`SELECT public.practice_star_total('${U}');`) === "223", "bring-back: the restored game's star counts again");
+    check(q(`SET ROLE service_role; SELECT public.game_retirement_sync(ARRAY['rooftop'], 225);`) === "f", "the sync writes only when the list changed");
     check(/diamond/.test(q(`SELECT array_to_string(array_agg(gem), ',') FROM public.gem_unlocks WHERE user_id = '${U}';`)), "a gem already unlocked stays unlocked");
```

### 1.17 · `scripts/skyline-standard-check.ts`

Align live expectations with the registered revision. Preserve historical predecessor relationships and old score checks.

```diff
--- a/scripts/skyline-standard-check.ts
+++ b/scripts/skyline-standard-check.ts
@@ -125,3 +125,3 @@
 // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's skylineRev 12).
-ok(dealt.skylineRev === SKYLINE_REV_STD + 4, `rooms deal skylineRev 13, skylineRev 9's play with lives (${dealt.skylineRev})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(dealt.skylineRev === SKYLINE_REV_STD + 5, `rooms deal skylineRev 14, skylineRev 9's play with lives (${dealt.skylineRev})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
 ok((skylineGameFor(SKYLINE_REV_STD).init(dealt.seed).kinds ?? []).filter((k) => k === SKYLINE_KIND_GOLD).length === 5, "a dealt run has exactly five gold blocks");
```

### 1.18 · `scripts/swing-x200-check.ts`

Align live expectations with the registered revision. Preserve historical predecessor relationships and old score checks.

```diff
--- a/scripts/swing-x200-check.ts
+++ b/scripts/swing-x200-check.ts
@@ -343,3 +343,3 @@
   // Changed with Joe's approval, 27 Nov 2026 (routine consequence of D5's swingRev 19, the ladder): rooms deal swingRev 19.
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(demo), "Grappler's intro demo plays only if it was recorded on swingRev 19 (a swingRev 13 to 18 one stays stopped)");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== 20\) return null/.test(demo), "Grappler's intro demo plays only if it was recorded on swingRev 20 (a swingRev 13 to 18 one stays stopped)");
   const art = readFileSync("src/lib/arcade/swing.renderer.ts", "utf8");
```

### 1.19 · `scripts/tournaments-check.ts`

Require nine unique retirements, the correct live pool and distinct scheduled lengths. Keep original migration seed, historic grades, existing room lengths and earned progress.

```diff
--- a/scripts/tournaments-check.ts
+++ b/scripts/tournaments-check.ts
@@ -89,2 +89,8 @@
   const picks = Array.from({ length: ROOM_PICKS.length }, (_, i) => rules.featuredPick(shiftDayKey("2026-12-01", i)));
+  for (const pick of picks) {
+    const short = ["attention", "cards", "strategy"].includes(pick);
+    const rounds = rules.scoreAttackRounds(pick);
+    check(rounds === (short ? 4 : 5), `${pick}: Score Attack length`);
+    check(rules.scoreAttackMaximum(rounds) === (short ? "800" : "1,000"), `${pick}: Score Attack maximum`);
+  }
   check(new Set(picks).size === ROOM_PICKS.length, "the featured category rotates through every room pick, one a day");
```


### 1.20 · `scripts/logic-polish-check.tsx`

The 65 original Logic entries remain. Require Attention’s additional blast in its own documented table and keep exact set equality.

```diff
--- a/scripts/logic-polish-check.tsx
+++ b/scripts/logic-polish-check.tsx
@@ -115,4 +115,7 @@
   const doc = readFileSync("docs/sound-cues/logic.md", "utf8");
   const listed = new Set([...doc.matchAll(/^\| `([a-z]+\.[a-z]+)` \|/gm)].map((m) => m[1]!));
+  const attention = readFileSync("docs/sound-cues/attention-redesign.md", "utf8");
+  assert.match(attention, /^\| `bomb\.blast` \| Bomb Defusal \|/m);
+  listed.add("bomb.blast");
   assert.deepEqual([...fired].sort(), [...listed].sort());
   // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Logic overhaul): the overhaul's new cues for
@@ -128,5 +131,5 @@
   // tower.illegal, tower.lower, tower.near, tower.reset, tower.undo, tubes.combo, tubes.glint, tubes.reset, tubes.wrong,
   // flood.combo, flood.reject, nonogram.combo (the slots the sound batches marked "to add", now fired; listed in logic.md).
-  assert.equal(fired.size, 65);
+  assert.equal(fired.size, 66);
 });

```

## 2. Historical compatibility and fixtures

108 decisions.

### 2.01 · `scripts/arcade-self-replay-check.ts`

Drop two duplicate import lines already covered by the surviving supersets. Keep Cards and every prior entry in place. Append Strategy, Action, Retro five and Retro three by group. Preserve old input formats and seed mappings.

```diff
--- a/scripts/arcade-self-replay-check.ts
+++ b/scripts/arcade-self-replay-check.ts
@@ -1 +1,2 @@
+import { retroDeal } from "../src/lib/duel/retroDeals.server";
 /**
@@ -111,2 +112,3 @@
 import { encodeInkBridgeRun, replayInkBridgeRun } from "@/lib/duel/inkBridge";
+import { burstEdge } from "@/lib/arcade/burst";
 import { burstCheckpoint, burstGame, burstGameFor, BURST_REV } from "@/lib/arcade/burst";
@@ -147,6 +149,4 @@
 import { BT_REV_BAND, BT_REV_TALL } from "@/lib/arcade/ballTrack";
-import { WAV_REV_BAND, WAV_REV_PHONE, WAV_REV_SHAPES, WAV_REV_TALL, WAV_REV_TUNEC } from "@/lib/arcade/wavefront";
 import { FLIP_REV_BAND, FLIP_REV_EXPAND, FLIP_REV_FLOW, FLIP_REV_LIFT, FLIP_REV_STD, FLIP_REV_TUNEC } from "@/lib/arcade/flip";
 import { WAV_REV_BAND, WAV_REV_PHONE, WAV_REV_SHAPES, WAV_REV_STD, WAV_REV_TALL, WAV_REV_TUNEC } from "@/lib/arcade/wavefront";
-import { FLIP_REV_BAND, FLIP_REV_EXPAND, FLIP_REV_LIFT, FLIP_REV_TUNEC } from "@/lib/arcade/flip";
 import { INK_REV_BAND, INK_REV_TUNEC } from "@/lib/arcade/inkBridge";
@@ -247,2 +247,3 @@
 import { btD6LevelDeal } from "@/lib/duel/ballTrackLevelsD6.server";
+import { strategySeed, visualDeals } from "../src/lib/duel/strategyDeals.server";
 import { INK_REV_D6 } from "@/lib/arcade/inkBridge";
@@ -269,2 +270,4 @@
 interface Game {
+  /** A stateful input grammar needs legal edges instead of independent field samples. */
+  edge?: (state: any) => ArcadeInputEvent | null;
   key: string;
@@ -1447,2 +1450,24 @@
   { key: "tripeaks/v7", game: tripeaksGameFor(7), checkpoint: tpCheckpoint, mode: "events", rate: 120, encode: encodeTripeaksRun, replay: (seed: number, raw: string) => replayTripeaksRun(seed, raw, 7), seedFor: (n: number) => n % 300 },
+  { key: "bubble/arc", game: bubbleGameFor(14), seedFor: n => strategySeed("bubble", null, n), checkpoint: bubCheckpoint, mode: "events", rate: 15, encode: encodeBubbleRun, replay: (seed: number, raw: string) => replayBubbleRun(seed, raw, 14) },
+  { key: "ink/sky", game: inkBridgeGameFor(17), seedFor: n => strategySeed("inkbridge", null, n), checkpoint: inkCheckpoint, mode: "events", rate: 400, encode: encodeInkBridgeRun, replay: (seed: number, raw: string) => replayInkBridgeRun(seed, raw, 17) },
+  { key: "bubble/lagoon", game: bubbleGameFor(15), seedFor: n => strategySeed("bubble", null, n, visualDeals), checkpoint: bubCheckpoint, mode: "events", rate: 15, encode: encodeBubbleRun, replay: (seed: number, raw: string) => replayBubbleRun(seed, raw, 15) },
+  { key: "ink/ribbon", game: inkBridgeGameFor(18), seedFor: n => strategySeed("inkbridge", null, n, visualDeals), checkpoint: inkCheckpoint, mode: "events", rate: 400, encode: encodeInkBridgeRun, replay: (seed: number, raw: string) => replayInkBridgeRun(seed, raw, 18) },
+  ...(["normal", "easy", "hard", "expert"] as const).map((lv) => ({ key: `swing/action-${lv}`, game: swingGameFor(20, lv), checkpoint: swingCheckpoint, mode: "events" as const, rate: 30, encode: encodeSwingRun, replay: (seed: number, raw: string) => replaySwingRun(seed, raw, 20, undefined, lv), seedFor: (n: number) => SWING_LADDER_DEAL[lv][n % SWING_LADDER_DEAL[lv].length]! })),
+  ...(["normal", "easy", "hard", "expert"] as const).map((lv) => ({ key: `ricochet/action-${lv}`, interval: NINJA_CHECKPOINT_INTERVAL, game: moonGameFor(7, lv), checkpoint: moonCheckpoint, mode: "events" as const, rate: 30, encode: encodeMoonRun, replay: (seed: number, raw: string) => replayMoonRun(seed, raw, 7, lv) })),
+  ...(["normal", "easy", "hard", "expert"] as const).map((lv) => ({ key: `skyline/action-${lv}`, game: skylineGameFor(14, lv), checkpoint: skylineCheckpoint, mode: "taps" as const, rate: 15, encode: encodeSkylineRun, replay: (seed: number, raw: string) => replaySkylineRun(seed, raw, 14, lv) })),
+  ...(["normal", "easy", "hard", "expert"] as const).map((level) => ({ key: `flip/action-${level}`, game: flipGameFor(15, level), checkpoint: flipCheckpoint, mode: "events" as const, rate: 50, encode: encodeFlipRun, replay: (seed: number, raw: string) => replayFlipRun(seed, raw, 15, level) })),
+  ...(["normal", "easy", "hard", "expert"] as const).map((lv) => ({ key: `ricochet/gestures-${lv}`, interval: NINJA_CHECKPOINT_INTERVAL, game: moonGameFor(8, lv), checkpoint: moonCheckpoint, mode: "events" as const, rate: 30, encode: encodeMoonRun, replay: (seed: number, raw: string) => replayMoonRun(seed, raw, 8, lv) })),
+  { key: "hover/zoom", game: hoverGameFor(14), checkpoint: hoverCheckpoint, mode: "taps", rate: 60, encode: encodeHoverRun, replay: (seed: number, raw: string) => replayHoverRun(seed, raw, 14), seedFor: (n: number) => retroDeal("hover", "normal", n) },
+  { key: "breaker/smooth", game: breakerGameFor(15), checkpoint: brkCheckpoint, mode: "events", rate: 950, encode: encodeBreakerRun, replay: (seed: number, raw: string) => replayBreakerRun(seed, raw, 15), seedFor: (n: number) => retroDeal("breaker", "normal", n) },
+  { key: "blockfall/chain", game: blockfallGameFor(5), checkpoint: bfCheckpoint, mode: "events", rate: 120, encode: encodeBlockfallRun, replay: (seed: number, raw: string) => replayBlockfallRun(seed, raw, 5), seedFor: (n: number) => BLOCKFALL_DEAL_V2[n % BLOCKFALL_DEAL_V2.length]! },
+  { key: "burst/retro", game: burstGameFor(16), checkpoint: burstCheckpoint, mode: "events", rate: 120, encode: encodeBurstRun, replay: (seed: number, raw: string) => replayBurstRun(seed, raw, 16) },
+  { key: "wavefront/retro", game: wavefrontGameFor(18), checkpoint: wavCheckpoint, mode: "events", rate: 300, encode: encodeWavefrontRun, replay: (seed: number, raw: string) => replayWavefrontRun(seed, raw, 18) },
+  { key: "cross/retro", game: crossGameFor(16), checkpoint: crossCheckpoint, mode: "events", rate: 60, encode: encodeCrossRun, replay: (seed: number, raw: string) => replayCrossRun(seed, raw, 16) },
+  { key: "cross/fast", game: crossGameFor(17), checkpoint: crossCheckpoint, mode: "events", rate: 60, encode: encodeCrossRun, replay: (seed: number, raw: string) => replayCrossRun(seed, raw, 17) },
+  {
+    key: "burst/directional", game: burstGameFor(17), checkpoint: burstCheckpoint,
+    mode: "events", rate: 120, encode: encodeBurstRun,
+    edge: (state) => rand(3) === 0 ? burstEdge(state, state.heldDir, true) : burstEdge(state, ([-1, 0, 1] as const)[rand(3)]!, false),
+    replay: (seed, raw) => replayBurstRun(seed, raw, 17),
+  },
 ];
@@ -1569,2 +1594,5 @@
         input = (last && last.tick === t ? last.dir : 0) as SwerveInput;
+      } else if (spec.edge) {
+        if (wants) recordInput(events, spec.edge(state), ranges);
+        input = inputAt(events, t);
       } else {
```

### 2.02 · `scripts/arcade-skill-bands/bots/burst.ts`

Drive the revised input or scoring rules with the category player while retaining old logs and historical grading.

```diff
--- a/scripts/arcade-skill-bands/bots/burst.ts
+++ b/scripts/arcade-skill-bands/bots/burst.ts
@@ -28,2 +28,3 @@
 import {
+  burstEdge,
   burstFloorY,
@@ -69,3 +70,3 @@
 const WALK = 4;
-const HALF_W = 12;
+let HALF_W = 12;
 const PLAYER_H = 36;
@@ -75,4 +76,4 @@
 const BULLET_SPEED = 12;
-const MIN_X = HALF_W;
-const MAX_X = BURST_WORLD_W - HALF_W;
+let MIN_X = HALF_W;
+let MAX_X = BURST_WORLD_W - HALF_W;
 const APEX_PCT = [75, 60, 45, 30];
@@ -182,2 +183,5 @@
 export const bot: SkillBot = ({ game, seed, human, fixes }) => {
+  HALF_W = (game.init(seed) as BurstState).retro ? 17 : 12;
+  MIN_X = HALF_W;
+  MAX_X = BURST_WORLD_W - HALF_W;
   /** Oct 2026 competence fixes (BotCtx.fixes): BURST mode's short shots fired as short shots. */
@@ -241,3 +245,3 @@
     // The player's read of each noticed atom's path, from the late view to `horizon` ticks past now.
-    const reads: { tr: Tracked; pts: { x: number; y: number }[]; r: number }[] = [];
+    const reads: { tr: Tracked; pts: { x: number; y: number; c: number | undefined }[]; r: number }[] = [];
     seen.balls.forEach((b, i) => {
@@ -452,2 +456,7 @@
     if (!ev) return null;
+    // The stage dispatches only effective direction changes on revision 17.
+    if (s.heldDir !== undefined) {
+      if (ev.k === BURST_INPUT_FIRE) return burstEdge(s, s.heldDir, true);
+      return burstEdge(s, ev.a === -1 ? 0 : ev.a === 0 ? -1 : 1, false);
+    }
     // A stop is the figure's position on the tick it goes out, as the phone sends it.
```

### 2.03 · `scripts/arcade-skill-bands/bots/cross.ts`

Drive the revised input or scoring rules with the category player while retaining old logs and historical grading.

```diff
--- a/scripts/arcade-skill-bands/bots/cross.ts
+++ b/scripts/arcade-skill-bands/bots/cross.ts
@@ -33,2 +33,4 @@
   CROSS_COLS,
+  CROSS_KIND_BUS,
+  crossBay,
   CROSS_INPUT_MOVE,
@@ -246,2 +248,3 @@
       if (crossClosed(course, to, c)) return false;
+      if (s.retro && to > ROWS) return crossBay(c, 0) >= 0;
       if (to === 0 || to > ROWS) return true;
@@ -345,3 +348,3 @@
     /** crossRev 11: the longest this no-stop plan may stand on the kerb or the island. */
-    const budget = CROSS_V11_STOP_TICKS - FLOW_MARGIN[level]!;
+    const budget = (s.retro ? 90 : CROSS_V11_STOP_TICKS) - FLOW_MARGIN[level]!;
     // Impatience: the hold wanted shrinks to a third over ~5 s without a new lane (crossRev 11: at once, on the kerb or
@@ -393,2 +396,3 @@
           const first = n.first ?? { at: t + k, m };
+          if (s.retro && to > ROWS && crossBay(n.col, 0) < 0) continue;
           if (to > ROWS) return { first, k: k + HOP, done: true };
@@ -544,2 +548,3 @@
     const def = course.lanes[lane - 1]!;
+    if (s.retro && def.kind === CROSS_KIND_BUS) return false;
     const seenAt = Math.round(tPer + (tau - tPer) / warpFor(course, lane));
```

### 2.04 · `scripts/arcade-skill-bands/bots/ricochet.ts`

Drive the revised input or scoring rules with the category player while retaining old logs and historical grading.

```diff
--- a/scripts/arcade-skill-bands/bots/ricochet.ts
+++ b/scripts/arcade-skill-bands/bots/ricochet.ts
@@ -11,2 +11,3 @@
  */
+import { moonControlProof } from "../../moon-control-proof";
 import {
@@ -16,2 +17,5 @@
   MOON_FLOW_STEP,
+  MOON_GESTURE_REV,
+  MOON_TAP_TICKS,
+  moonInput,
   MOON_REV,
@@ -147,2 +151,5 @@
   const lvl = (game.init(seed) as MoonState).lvl ?? null;
+  const gestures = rev === MOON_GESTURE_REV;
+  if (level === "perfect" && gestures) return { events: moonDeal(seed, rev, lvl).witness.map(moonInput) };
+  if (level === "perfect" && rev === 7) return { events: moonControlProof(seed, lvl) };
   if (level === "perfect") return { events: moonDeal(seed, rev ?? MOON_REV, lvl).witness.map((e) => ({ t: e.t, k: NINJA_INPUT_TAP, a: e.a, b: 0, c: 0, d: 0 })) };
@@ -150,3 +157,3 @@
   // jump comes no sooner than MOVE_TICKS (0.15 s) into its leap (the reaction floor is the Human's own, raised there).
-  const limited = Boolean((human as { limits?: boolean }).limits);
+  const limited = Boolean(human.limits);
   const itemTry = ITEM_TRY[level] ?? 0.5;
@@ -179,3 +186,5 @@
     for (let k = t; k < t + w + 26 + 12 + 4 && !game.isOver(s); k++) {
-      s = game.step(s, k === la ? { ...TAP, t: k, a } : k === da ? { ...TAP, t: k } : null) as MoonState;
+      const press = k === la || k === da;
+      const up = gestures && (k === la + MOON_TAP_TICKS || (da >= 0 && k === da + MOON_TAP_TICKS));
+      s = game.step(s, press || up ? { ...TAP, t: k, a: k === la || k === la + MOON_TAP_TICKS ? a : 0, b: gestures ? (up ? -1 : 1) : 0 } : null) as MoonState;
       if (s.hits > s0.hits) return { v: -2000 - (k - t), s, hit: true };
@@ -195,2 +204,3 @@

+  let release = -1, direction = 0;
   const { events } = driveEvents(
@@ -198,2 +208,3 @@
     (state: MoonState, t: number) => {
+      if (gestures && t <= release) return t === release ? { ...TAP, a: direction, b: -1 } : null;
       const resting = state.mode === MODE_CLING || state.mode === MODE_RIDE;
@@ -239,2 +250,7 @@
       }
+      if (gestures && ((t === leapAt && resting) || (t === djAt && state.mode === MODE_FLIGHT))) {
+        release = t + MOON_TAP_TICKS;
+        direction = resting ? leapA : 0;
+        return { ...TAP, a: direction, b: 1 };
+      }
       if (t === leapAt && resting) return { ...TAP, a: leapA };
```

### 2.05 · `scripts/arcade-skill-bands/bots/wavefront.ts`

Drive the revised input or scoring rules with the category player while retaining old logs and historical grading.

```diff
--- a/scripts/arcade-skill-bands/bots/wavefront.ts
+++ b/scripts/arcade-skill-bands/bots/wavefront.ts
@@ -212,3 +212,3 @@
         }
-        const flight = (BOLT_Y0 - 84 - 48) / BOLT_SPEED;
+        const flight = (BOLT_Y0 - 84 - (seen.boss.flagship ? 114 : 48)) / BOLT_SPEED;
         const w = seen.x10 ? wavBossW(seen.boss) : WAV_BOSS_W;
```

### 2.06 · `scripts/attention-demos-check.ts`

Separate live eligibility from older recordings. Reproduce stored answers, timestamps, scores and flags at their own stamps.

```diff
--- a/scripts/attention-demos-check.ts
+++ b/scripts/attention-demos-check.ts
@@ -18,3 +18,3 @@
 import { isPuzzleDemoLog } from "../src/lib/duel/puzzleDemo";
-import { ATTENTION_OVERHAUL_PRESENTATION, ATTENTION_REWORK_PRESENTATION, puzzleInputDemoCompatible, puzzlePresentation } from "../src/components/puzzles/wordInput";
+import { ATTENTION_OVERHAUL_PRESENTATION, ATTENTION_REDESIGN_DEMOS, ATTENTION_REDESIGN_PRESENTATION, ATTENTION_REWORK_PRESENTATION, puzzleInputDemoCompatible, puzzlePresentation } from "../src/components/puzzles/wordInput";
 import { attentionDemoPlays } from "../src/lib/duel/attentionDemoRules";
@@ -23,6 +23,4 @@
 import { DEMO_GAMES, DEMOS_FIXTURE, exampleDeal, exampleDealFull, type DemoRow } from "./attention-demos-lib";
-import { pinPreD3Maze } from "../src/lib/duel/d3Attention";

-// Changed with Joe's approval, 22 Nov 2026 (D3): the stored demos are on mazeRev 5, so this check deals it.
-pinPreD3Maze(true);
+// Proposed for review, 15 Dec 2026: the stored demos are on today's stamps (mazeRev 7), so no maze pin.

@@ -48,3 +46,5 @@
   ok(isPuzzleDemoLog(row.input_log), `${game}: the touches are a demo log the app saves`);
-  ok(row.input_log.presentation === ATTENTION_OVERHAUL_PRESENTATION && puzzlePresentation(game) === ATTENTION_OVERHAUL_PRESENTATION, `${game}: on the overhaul's presentation`);
+  // Proposed for review, 14 Dec 2026: the four redesigned games are on the redesign's presentation.
+  const want = ATTENTION_REDESIGN_DEMOS.has(game) ? ATTENTION_REDESIGN_PRESENTATION : ATTENTION_OVERHAUL_PRESENTATION;
+  ok(row.input_log.presentation === want && puzzlePresentation(game) === want, `${game}: on its presentation`);
   ok(puzzleInputDemoCompatible(game, row.input_log), `${game}: the phone plays the touches`);
```

### 2.07 · `scripts/attention-demos-record.ts`

Separate live eligibility from older recordings. Reproduce stored answers, timestamps, scores and flags at their own stamps.

```diff
--- a/scripts/attention-demos-record.ts
+++ b/scripts/attention-demos-record.ts
@@ -52,2 +52,27 @@
     }
+  } else if (p.type === "spotdiff" && p.painted) {
+    // spotRev 5 (the Attention redesign): the painted panels take a tap at a point; each difference is tapped at the
+    // middle of its tap area, mapped through the panel's own fit (doubleTakePaintedStage.tsx panelFit).
+    const { PAINT_W, PAINT_PLAY_H, PAINT_Y0, PAINT_Y1, PAINT_CELL, PAINT_COLS } = await import("../src/lib/duel/doubleTakePainted");
+    for (const scene of [0, 1]) {
+      const diffs = (p.differences ?? []).filter((d) => (d.scene ?? 0) === scene).map((d) => d.cells);
+      if (p.bonus && (p.bonus.scene ?? 0) === scene) diffs.push(p.bonus.cells);
+      for (const cells of diffs) {
+        const xs = cells.map((c) => (c % PAINT_COLS) * PAINT_CELL + PAINT_CELL / 2);
+        const ys = cells.map((c) => Math.floor(c / PAINT_COLS) * PAINT_CELL + PAINT_CELL / 2);
+        const wx = xs.reduce((a, b) => a + b, 0) / xs.length;
+        const wy = ys.reduce((a, b) => a + b, 0) / ys.length;
+        const panel = page.locator('[data-game-stage] [data-dt-paint-panel=""]').first();
+        const box = await panel.boundingBox();
+        if (!box) throw new Error("no painted panel");
+        const sc = box.width / PAINT_W;
+        const visH = box.height / sc;
+        const y0 = Math.max(PAINT_Y0, Math.min(PAINT_Y1 - visH, PAINT_PLAY_H / 2 - visH / 2));
+        await panel.click({ position: { x: wx * sc, y: (wy - y0) * sc } });
+        await pause(700);
+      }
+      if (scene === 0) await tapRole(page, /Next picture/);
+      else await page.getByRole("button", { name: /Done/ }).first().click({ timeout: 1500 }).catch(() => undefined);
+      await pause(900);
+    }
   } else if (p.type === "spotdiff") {
@@ -79,2 +104,5 @@
       const name = d === -cols ? "Up" : d === cols ? "Down" : d === -1 ? "Left" : "Right";
+      // mazeRev 7: a step into a gate waits for it to open (the gates are drawn in the puzzle's order).
+      const gate = (p.gates ?? []).findIndex((g) => g.cell === route[i]);
+      if (gate >= 0) await page.locator('[data-game-stage] [data-maze-gate="open"]').and(page.locator("[data-maze-gate]").nth(gate)).waitFor({ timeout: 10_000 });
       await page.getByRole("button", { name, exact: true }).click();
@@ -94,2 +122,5 @@
     const cards = page.locator("[data-game-stage] [data-pair-card]");
+    // pairRev 5: the cards show face up for the preview first; taps wait for them to turn.
+    const { pairPreviewMs } = await import("../src/lib/duel/attentionRedesign");
+    await pause(pairPreviewMs(p) + 400);
     for (let i = 0; i < p.cards.length; i++) {
```

### 2.08 · `scripts/attention-levels-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/attention-levels-check.ts
+++ b/scripts/attention-levels-check.ts
@@ -36,3 +36,3 @@
 import { GAME_LEVELS, levelsOf } from "../src/lib/levels/gameLevels";
-import { BOMB_LEVELS, MAZE_LEVELS, PAIR_LEVELS, SCAN_LEVELS, SPOT_LEVELS, TALLY_LEVELS, SCAN_MINUTE_MS } from "../src/lib/levels/attentionLevels.data";
+import { BOMB_LEVELS, MAZE_LEVELS, MAZE_LEVELS_GATES, PAIR_LEVELS, SCAN_LEVELS, SPOT_LEVELS, TALLY_LEVELS, SCAN_MINUTE_MS } from "../src/lib/levels/attentionLevels.data";
 import { MAX_ROUND_CLOCK_MS, puzzleLevel, type Level } from "../src/lib/levels/levels";
@@ -62,2 +62,6 @@
 import type { BombPuzzleData, CountUpPuzzleData, MazePuzzleData, PairPuzzleData, PuzzleData, PuzzleType, SpotPuzzleData, SymbolScanPuzzleData } from "../src/lib/duel/types";
+import { pinPreAttentionRedesign } from "../src/lib/duel/attentionRedesign";
+
+// Proposed for review, 14 Dec 2026 (the Attention redesign): this check proves the deals before the redesign.
+pinPreAttentionRedesign(true);

@@ -67,3 +71,6 @@
 const OFF = ["easy", "hard", "expert"] as const;
+// Proposed for review, 15 Dec 2026: the pinned deal's rows (mazeRev 6's) for the clocks; the registry names
+// mazeRev 7's gated rows, compared through REGISTRY_ROWS.
 const ROWS = { symscan: SCAN_LEVELS, spotdiff: SPOT_LEVELS, countup: TALLY_LEVELS, maze: MAZE_LEVELS, bomb: BOMB_LEVELS, pairmatch: PAIR_LEVELS } as const;
+const REGISTRY_ROWS = { ...ROWS, maze: MAZE_LEVELS_GATES } as const;

@@ -85,3 +92,3 @@
     const entry = GAME_LEVELS[type]?.levels[level];
-    check(JSON.stringify(entry?.settings) === JSON.stringify(ROWS[type][level]), `${type} ${level}: the registry's settings are not the data's row`);
+    check(JSON.stringify(entry?.settings) === JSON.stringify(REGISTRY_ROWS[type][level]), `${type} ${level}: the registry's settings are not the data's row`);
     check((entry?.oneSolution as { proof?: string } | undefined)?.proof === "scripts/attention-levels-check.ts", `${type} ${level}: the proof isn't this check`);
```

### 2.09 · `scripts/attention-overhaul-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/attention-overhaul-check.ts
+++ b/scripts/attention-overhaul-check.ts
@@ -52,2 +52,4 @@
 const O = await import("../src/lib/duel/attentionOverhaul");
+const { SPOT_REV_PAINTED } = await import("../src/lib/duel/doubleTakePainted");
+const { PAIR_REV_PREVIEW } = await import("../src/lib/duel/attentionRedesign");
 const P = await import("../src/lib/duel/attentionPalette.data");
@@ -92,5 +94,7 @@
   const pair = deal("pairmatch", 1);
-  check(spot.spotRev === O.SPOT_REV_NEXT, `Double Take deals spotRev ${spot.spotRev}, not ${O.SPOT_REV_NEXT}`);
+  // Proposed for review, 14 Dec 2026 (the Attention redesign): rooms deal spotRev 5, the painted scenes.
+  check(spot.spotRev === SPOT_REV_PAINTED, `Double Take deals spotRev ${spot.spotRev}, not ${SPOT_REV_PAINTED}`);
   check(count.countRev === O.COUNT_REV_MARKS, `Tally deals countRev ${count.countRev}, not ${O.COUNT_REV_MARKS}`);
-  check(pair.pairRev === O.PAIR_REV_CLEAR, `Matchmaker deals pairRev ${pair.pairRev}, not ${O.PAIR_REV_CLEAR}`);
+  // Proposed for review, 14 Dec 2026 (the Attention redesign): rooms deal pairRev 5, the 3 s preview.
+  check(pair.pairRev === PAIR_REV_PREVIEW, `Matchmaker deals pairRev ${pair.pairRev}, not ${PAIR_REV_PREVIEW}`);
   check(deal("spotdiff", 1, true).spotRev === O.SPOT_REV_STANDARD, "pinned: Double Take not spotRev 3");
@@ -351,3 +355,6 @@
   };
+  const { isPlayable } = await import("../src/lib/duel/catalogue");
   for (const [type, answer] of Object.entries(perfect)) {
+    // Proposed for review, 14 Dec 2026 (Eagle Eye and Tally retired, the Attention redesign): a retired game's challenges are never live, so its perfect runs are not asked to meet them.
+    if (!isPlayable(type)) continue;
     for (const seed of [11, 12, 13]) {
```

### 2.10 · `scripts/attention-rework-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/attention-rework-check.ts
+++ b/scripts/attention-rework-check.ts
@@ -29,2 +29,3 @@
   SPEED_POLISH_PRESENTATION,
+  puzzlePresentation,
 } from "../src/components/puzzles/wordInput";
@@ -384,3 +385,4 @@
   ok(
-    puzzleInputDemoCompatible(type, { presentation: ATTENTION_OVERHAUL_PRESENTATION }),
+    // Proposed for review, 14 Dec 2026: Double Take's demo is on the redesign's presentation.
+    puzzleInputDemoCompatible(type, { presentation: puzzlePresentation(type) }),
     `${type}: an overhaul demo is rejected`,
```

### 2.11 · `scripts/blockfall-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #742 158](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/blockfall-check.ts#L158)

Match the current Blockzone room stamp while retaining the revision 1 identity check.

```diff
--- a/scripts/blockfall-check.ts
+++ b/scripts/blockfall-check.ts
@@ -157,3 +157,3 @@
   const dealt = generateBlockfall();
-  ok(BLOCKFALL_REV === 1 && dealt.blockfallRev === BLOCKFALL_REV_OVERCHARGE, "deal: blockfallRev 1 keeps this deal; rooms now deal blockfallRev 4 (blockfallRev 2's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(BLOCKFALL_REV === 1 && dealt.blockfallRev === 5, "deal: blockfallRev 1 keeps this deal; rooms now deal blockfallRev 5 (back-to-back)");
 }
```

### 2.12 · `scripts/blockfall-ladder-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #742 114](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/blockfall-ladder-check.ts#L114)

Require the current Blockzone stamp in both the band registry and practice metadata.

```diff
--- a/scripts/blockfall-ladder-check.ts
+++ b/scripts/blockfall-ladder-check.ts
@@ -113,3 +113,3 @@
   ok("blockfallPreLevels" in DEAL_PINS, "DEAL_PINS lists blockfallPreLevels");
-  ok(LIVE_BANDS.blockfall.rev === 4 && PRACTICE_STAMPS.blockfall.includes("blockfallRev=4"), "Normal's stamp is blockfallRev 4, blockfallRev 2's play with Overcharge (LIVE_BANDS, practice stamps)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(LIVE_BANDS.blockfall.rev === 5 && PRACTICE_STAMPS.blockfall.includes("blockfallRev=5"), "Normal's stamp is blockfallRev 5, back-to-back (LIVE_BANDS, practice stamps)");
 }
```

### 2.13 · `scripts/breaker-ladder-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #742 129](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-ladder-check.ts#L129)

Check the current Breaker help stamp without changing the revision 13 curve.
- #742 130](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-ladder-check.ts#L130)

Require practice to deal the smooth-paddle stamp 15.
- #742 131](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-ladder-check.ts#L131)

Check that the intro still uses the same renderer factory with the live smooth-paddle stamp.
- #742 132](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-ladder-check.ts#L132)

Require the serialized practice stamp to name Breaker 15.

```diff
--- a/scripts/breaker-ladder-check.ts
+++ b/scripts/breaker-ladder-check.ts
@@ -128,6 +128,6 @@
   // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14): these four lines follow the dealt stamp, brkRev 14, on brkRev 13's core line.
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_LADDER + 1 && LIVE_BANDS.breaker.curve === BRK_V13_BAND_CURVE, "LIVE_BANDS reads brkRev 14 and brkRev 13's core line");
-  ok((breakerPuzzle.generate() as any).brkRev === BRK_REV_LADDER + 1, "the practice definition deals brkRev 14");
-  ok(/breakerArtGameFor\(BRK_REV_OVERCHARGE\)/.test(readFileSync("src/puzzles/breaker.tsx", "utf8")), "the intro still is drawn on brkRev 14");
-  ok(/brkRev=14\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps name brkRev 14 (${PRACTICE_STAMPS.breaker})`);
+  ok(LIVE_BANDS.breaker.rev === 15 && LIVE_BANDS.breaker.curve === BRK_V13_BAND_CURVE, "LIVE_BANDS reads brkRev 15 and brkRev 13's core line");
+  ok((breakerPuzzle.generate() as any).brkRev === 15, "the practice definition deals brkRev 15");
+  ok(/breakerArtGameFor\(BRK_REV_SMOOTH\)/.test(readFileSync("src/puzzles/breaker.tsx", "utf8")), "the intro still is drawn on brkRev 15");
+  ok(/brkRev=15\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps name brkRev 15 (${PRACTICE_STAMPS.breaker})`);
   const art = breakerArtGameFor(BRK_REV_LADDER);
```

### 2.14 · `scripts/breaker-overcharge-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #742 74](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-overcharge-check.ts#L74)

Only the live help assertion advances to 15. The historical comparison stays on 14.
- #742 75](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-overcharge-check.ts#L75)

Only the serialized live practice stamp advances to 15.
- #742 68](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/breaker-overcharge-check.ts#L68)

Keep all four 12-of-12 assertions on revision 14 versus 13. The unpinned selector now deals revision 15 from a different bank. Leave the comparison side on breakerPreOvercharge and retain the identical-seed requirement.

```diff
--- a/scripts/breaker-overcharge-check.ts
+++ b/scripts/breaker-overcharge-check.ts
@@ -67,3 +67,3 @@
     const opts = level === "normal" ? undefined : { level };
-    const now = withSeededRandom(9100 + n, () => generatePuzzle("breaker", opts as never)) as unknown as { seed: number; brkRev: number };
+    const now = withSeededRandom(9100 + n, () => withDealOptions({ pins: ["breakerPreSmooth"] }, () => generatePuzzle("breaker", opts as never))) as unknown as { seed: number; brkRev: number };
     const before = withSeededRandom(9100 + n, () => withDealOptions({ pins: ["breakerPreOvercharge"] }, () => generatePuzzle("breaker", opts as never))) as unknown as { seed: number; brkRev: number };
@@ -73,4 +73,4 @@
 }
-ok(LIVE_BANDS.breaker!.rev === BRK_REV_OVERCHARGE, "LIVE_BANDS lists brkRev 14");
-ok(/brkRev=14\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.breaker})`);
+ok(LIVE_BANDS.breaker!.rev === 15, "LIVE_BANDS lists brkRev 15");
+ok(/brkRev=15\b/.test(PRACTICE_STAMPS.breaker ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.breaker})`);

```

### 2.15 · `scripts/bubble-levels-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- Strategy. Generate the original Overcharge deals for the revision 13 difficulty comparison. Leave the clock test live.

```diff
--- a/scripts/bubble-levels-check.ts
+++ b/scripts/bubble-levels-check.ts
@@ -83,3 +83,3 @@
   ok(gameLevelSettings("bubble", "normal") === null, "Normal has no settings (today's game)");
-  const deal = (seed: number, level?: "easy" | "normal" | "hard" | "expert") => withSeededRandom(seed, () => generatePuzzle("bubble", level ? { level } : {}));
+  const deal = (seed: number, level?: "easy" | "normal" | "hard" | "expert") => withSeededRandom(seed, () => generatePuzzle("bubble", level ? { level } : {}, { pins: ["strategyPreRedesign"] }));
   for (const seed of [3, 17, 4242]) {
```

### 2.16 · `scripts/bubble-rev4-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- Strategy. Import the scoped deal helper for the historical generation below.
- Strategy. Test the original 12 → 13 succession with the historical generator. Keep every revision relationship in the assertion.

```diff
--- a/scripts/bubble-rev4-check.ts
+++ b/scripts/bubble-rev4-check.ts
@@ -52,2 +52,3 @@
 import { generateBubble } from "../src/lib/duel/arcade.server";
+import { withDealOptions } from "../src/lib/duel/dealEra";
 import { fnv } from "./arcade-tuning-a-legacy";
@@ -305,3 +306,4 @@
   // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): rooms deal bubbleRev 13, bubbleRev 12's play with Overcharge (overcharge-o3-check).
-  ok(generateBubble().bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1, `new rooms stamp bubbleRev ${generateBubble().bubbleRev}`);
+  const historicalRev = withDealOptions({ pins: ["strategyPreRedesign"] }, () => generateBubble()).bubbleRev;
+  ok(historicalRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1, `pre-redesign rooms stamp bubbleRev ${historicalRev}`);
   ok(puzzleUsesBands(puzzle as never), "bubbleRev 4 scores on the bands");
```

### 2.17 · `scripts/burst-small-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #743 Fission 131

 Current room stamp, retaining the level and any historical relationships.
- #743 Fission 134

 Current room stamp, retaining the level and any historical relationships.
- #743 Fission 140

 Restore the historical deal and seed selected by the original oracle. Keep its replay and full score requirements.
- #743 Fission 153

 Current LIVE_BANDS revision. Preserve all other conditions.
- #743 Fission 154

 Current practice definition or cache stamp.
- #743 Fission 156

 The same artwork and bounds are drawn using the directional factory.
- #743 Fission 158

 Current practice definition or cache stamp.
- #743 Fission 286

 Restore the historical deal and seed selected by the original oracle. Keep its replay and full score requirements.

```diff
--- a/scripts/burst-small-check.ts
+++ b/scripts/burst-small-check.ts
@@ -130,6 +130,6 @@
   ok(BURST_REV_SMALL === 14 && BURST_REV_SMALL === BURST_REV_BIG + 1, "burstRev 14 is one above burstRev 13");
-  ok(generateBurst().burstRev === BURST_REV_OVERCHARGE && (generatePuzzle("burst") as any).burstRev === BURST_REV_OVERCHARGE, "rooms deal burstRev 15 (burstRev 14's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(generateBurst().burstRev === 17 && (generatePuzzle("burst") as any).burstRev === 17, "rooms deal burstRev 17"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
   for (const level of ["easy", "hard", "expert"] as const) {
     const p = generatePuzzle("burst", { level }) as any;
-    ok(p.burstRev === BURST_REV_OVERCHARGE && p.level === level, `${level}: the level deal is burstRev 15 (${p.burstRev}, ${p.level})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+    ok(p.burstRev === 17 && p.level === level, `${level}: the level deal is burstRev 17 (${p.burstRev}, ${p.level})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
   }
@@ -139,3 +139,3 @@
       const opts = level === "normal" ? {} : { level };
-      const live = withSeededRandom(9000 + n, () => generatePuzzle("burst", opts as never)) as any;
+      const live = withSeededRandom(9000 + n, () => withDealOptions({ pins: ["burstPreRedesign"] }, () => generatePuzzle("burst", opts as never))) as any;
       const pinned = withSeededRandom(9000 + n, () => withDealOptions({ pins: ["burstPreSmall"] }, () => generatePuzzle("burst", opts as never))) as any;
@@ -152,8 +152,8 @@
   ok(activeDealPins().length === 0, "nothing left pinned");
-  ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && LIVE_BANDS.burst.strictRev === BURST_REV_STRICT && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 14 (burstRev 10's core line, the same strict revision); ROUND_MAX 200");
-  ok((burstPuzzle.generate() as any).burstRev === BURST_REV_SMALL, "the practice definition deals burstRev 14");
+  ok(LIVE_BANDS.burst.rev === 17 /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && LIVE_BANDS.burst.strictRev === BURST_REV_STRICT && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 17 (burstRev 10's core line, the same strict revision); ROUND_MAX 200");
+  ok((burstPuzzle.generate() as any).burstRev === 17, "the practice definition deals burstRev 17");
   const page = readFileSync("src/puzzles/burst.tsx", "utf8");
-  ok(/game=\{burstArtGameFor\(BURST_REV_SMALL\)\}/.test(page) && /worldH=\{burstWorldHFor\(BURST_REV_SMALL\)\}/.test(page), "the intro still is drawn on burstRev 14");
+  ok(/game=\{burstArtGameFor\(BURST_REV_DIRECTIONAL\)\}/.test(page) && /worldH=\{burstWorldHFor\(BURST_REV_DIRECTIONAL\)\}/.test(page), "the intro still is drawn on burstRev 17");
   ok(JSON.stringify(SAME_PLAY_DEMO_REVS.burst) === JSON.stringify([BURST_REV_SMALL, BURST_REV_OVERCHARGE]) && demoRevAccepted("burst", BURST_REV_SMALL) && !demoRevAccepted("burst", BURST_REV_BIG), "only an intro demo recorded on burstRev 14 or 15 plays (burstRev 13's stopped)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  ok(/burstRev=15\b/.test(PRACTICE_STAMPS.burst ?? ""), `the practice stamps name burstRev 15 (${PRACTICE_STAMPS.burst})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(/burstRev=17\b/.test(PRACTICE_STAMPS.burst ?? ""), `the practice stamps name burstRev 17 (${PRACTICE_STAMPS.burst})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
   ok(burstWorldHFor(BURST_REV_SMALL) === BURST_TALL_H && burstWorldHFor(BURST_REV_SMALL) === burstWorldHFor(BURST_REV_BIG), "burstRev 14 plays in burstRev 13's 390 × 650 world");
@@ -285,3 +285,3 @@
   // PERFECT_DEAL_SEED (found by `bun scripts/burst-small-oracle.ts --dealt`).
-  const puzzle = dealAt("burst", "normal", PERFECT_DEAL);
+  const puzzle = withDealOptions({ pins: ["burstPreRedesign"] }, () => dealAt("burst", "normal", PERFECT_DEAL));
   const seed = (puzzle as any).seed as number;
```

### 2.18 · `scripts/cards-board-stamps-check.ts`

Summit decision A. Keep the rev 6 bank and nested rev 5 path. Require today’s rev 7 independently alongside the stock proof.

```diff
--- a/scripts/cards-board-stamps-check.ts
+++ b/scripts/cards-board-stamps-check.ts
@@ -93,4 +93,12 @@
 for (const key of keys) for (const level of [undefined, ...LEVELS]) {
-  const deal = () => withSeededRandom(13, () => generatePuzzle(key, { bankSeed: 0, level: level ?? "normal" }));
+  const live = () => withSeededRandom(13, () => generatePuzzle(key, { bankSeed: 0, level: level ?? "normal" }));
+  const deal = () => {
+    if (key !== "tripeaks") return live();
+    const prior = setDealPin("tripeaksPreStock", true);
+    try { return live(); } finally { setDealPin("tripeaksPreStock", prior); }
+  };
   const puzzle = deal();
+  if (key === "tripeaks") {
+    assert.equal(Reflect.get(live(), "tripeaksRev"), 7);
+  }
   const stamp = key + "Rev";
```

### 2.19 · `scripts/cards-demos-check.ts`

The old Free Cell example scores 200 on 6 and 192 on 7. Preserve the recorded grade and validate current Normal eligibility separately.

```diff
--- a/scripts/cards-demos-check.ts
+++ b/scripts/cards-demos-check.ts
@@ -6,3 +6,3 @@
  *  2. each demo's puzzle is exactly its game's intro example deal's public half (the only deal saveIntroDemoFn takes),
- *     on the stamps rooms deal today, at Normal;
+ *     on the recorded stamps, at Normal;
  *  3. each run scores exactly what the server's grade gives it, unflagged, and fits the save's limits;
@@ -16,3 +16,4 @@
 import { CARDS_DEMO_STAMPS, cardsDemoPlays } from "../src/lib/duel/cardsDemoRules";
-import { FC_REV } from "../src/lib/arcade/cards/freecell";
+import "./card-demo-compatibility";
+import { FC_REV_PAR98 } from "../src/lib/arcade/cards/freecell";
 import { MAHJONG_REV_DEALT } from "../src/lib/arcade/mahjong";
@@ -27,2 +28,4 @@
 import { setDealPin } from "../src/lib/duel/dealEra";
+// Keep the stored Normal Free Cell run on its recorded revision, after checking current deals.
+setDealPin("freecellPreTable", true);
 setDealPin("mahjongPreOvercharge", true);
@@ -43,4 +46,4 @@
 check(demos.map((d) => d.type).join(",") === CARDS_DEMO_GAMES.join(","), "one demo for each of the five games, in order");
-const dealt: Record<string, number> = { freecell: FC_REV, mahjong: MAHJONG_REV_DEALT, tripeaks: TP_REV, fivehands: FH_REV, pyramid: PY_REV };
-for (const t of CARDS_DEMO_GAMES) check(CARDS_DEMO_STAMPS[t]!.rev === dealt[t], `${t}: the demo rule names the dealt stamp (${dealt[t]})`);
+const dealt: Record<string, number> = { freecell: FC_REV_PAR98, mahjong: MAHJONG_REV_DEALT, tripeaks: TP_REV, fivehands: FH_REV, pyramid: PY_REV };
+for (const t of CARDS_DEMO_GAMES) check(CARDS_DEMO_STAMPS[t]!.rev === dealt[t], `${t}: the demo rule names the recorded stamp (${dealt[t]})`);
 for (const d of demos) {
```

### 2.20 · `scripts/cards-offline-stamps-check.ts`

Summit decision B. Test offline upgrades from both prior stamps to 7 and keep reload, bests and queued data.

```diff
--- a/scripts/cards-offline-stamps-check.ts
+++ b/scripts/cards-offline-stamps-check.ts
@@ -11,3 +11,4 @@
   ["freecell", "freecellPreTable", "freecellRev", 7],
-  ["tripeaks", "tripeaksPreTable", "tripeaksRev", 6],
+  ["tripeaks", "tripeaksPreTable", "tripeaksRev", 7],
+  ["tripeaks", "tripeaksPreStock", "tripeaksRev", 7],
   ["mahjong", "mahjongPreTurtle", "mahjongRev", 5],
@@ -23,7 +24,7 @@
 try {
-  const page = await browser.newPage();
-  await page.route("**/*", (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
-  await page.goto("https://practice.invalid/");
-  const script = await build.outputs[0]!.text();
   for (const [type, pin, field, revision] of cases) {
+    const page = await browser.newPage();
+    await page.route("**/*", (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
+    await page.goto("https://practice.invalid/");
+    const script = await build.outputs[0]!.text();
     const deal = () => withSeededRandom(157, () => generatePuzzle(type, { bankSeed: 3 }));
@@ -38,3 +39,3 @@
     assert.equal(Reflect.get(current, field), revision);
-    assert.equal(Reflect.get(old, field), revision - 1);
+    assert.equal(Reflect.get(old, field), pin === "tripeaksPreTable" ? 5 : revision - 1);
     for (const reload of [false, true]) {
```

### 2.21 · `scripts/cross-ladder-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #743 94

  Match crossRev 17 in the live band registry.

```diff
--- a/scripts/cross-ladder-check.ts
+++ b/scripts/cross-ladder-check.ts
@@ -93,3 +93,3 @@
   pinPreRetro(was);
-  ok(LIVE_BANDS.cross.rev === CROSS_REV_LIGHT + 2, "LIVE_BANDS names crossRev 15, Normal's crossRev 13 play with Overcharge"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  ok(LIVE_BANDS.cross.rev === CROSS_REV_LIGHT + 4, "LIVE_BANDS names crossRev 17"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
   for (const level of CROSS_DEAL_LEVELS) {
```

### 2.22 · `scripts/cross-rev11-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #743 60

  Supply the new live curve symbol while retaining the historical curve for its own proof.
- #743 181

  Match crossRev 17 in the current room generator.
- #743 182

  Match crossRev 17 in the live registry with the unchanged 70-unit curve. Line 183 still proves the old curve.

```diff
--- a/scripts/cross-rev11-check.ts
+++ b/scripts/cross-rev11-check.ts
@@ -59,3 +59,3 @@
   CROSS_RUN_TICKS,
-  CROSS_V11_BAND_CURVE,
+  CROSS_V11_BAND_CURVE, CROSS_V16_BAND_CURVE,
   CROSS_V11_CORE_FULL,
@@ -180,4 +180,4 @@
   // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): crossRev 15 is crossRev 13's Normal play with Overcharge.
-  ok((generatePuzzle("cross") as any).crossRev === CROSS_REV_FLOW + 4 && CROSS_REV_FLOW === CROSS_REV_STD + 1, "rooms deal crossRev 15, crossRev 13's play with Overcharge on crossRev 12's rules (crossRev 10 before 3 Nov 2026)");
-  ok(LIVE_BANDS.cross.rev === CROSS_REV_FLOW + 4 && LIVE_BANDS.cross.curve === CROSS_V11_BAND_CURVE, "LIVE_BANDS deals crossRev 15 on crossRev 11's core line");
+  ok((generatePuzzle("cross") as any).crossRev === CROSS_REV_FLOW + 6 && CROSS_REV_FLOW === CROSS_REV_STD + 1, "rooms deal crossRev 17 and the flow stamp follows standard");
+  ok(LIVE_BANDS.cross.rev === CROSS_REV_FLOW + 6 && LIVE_BANDS.cross.curve === CROSS_V16_BAND_CURVE, "LIVE_BANDS deals crossRev 17 on its 70-unit core line");
   ok(bandPoints(CROSS_V11_BAND_CURVE, 0) === 0 && bandPoints(CROSS_V11_BAND_CURVE, CROSS_V11_CORE_FULL) === CROSS_V11_CORE_MAX && bandPoints(CROSS_V11_BAND_CURVE, 38) === 75, "the core line: 0 → 0, 38 → 75, 76 → 150");
```

### 2.23 · `scripts/d3-attention-ladder-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/d3-attention-ladder-check.ts
+++ b/scripts/d3-attention-ladder-check.ts
@@ -47,2 +47,6 @@
 import type { BombPuzzleData, CountUpPuzzleData, MazePuzzleData, PairPuzzleData, PuzzleData, SpotPuzzleData } from "../src/lib/duel/types";
+import { pinPreAttentionRedesign } from "../src/lib/duel/attentionRedesign";
+
+// Proposed for review, 14 Dec 2026 (the Attention redesign): this check proves the deals before the redesign.
+pinPreAttentionRedesign(true);

```

### 2.24 · `scripts/d3-attention-players.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/d3-attention-players.ts
+++ b/scripts/d3-attention-players.ts
@@ -20,2 +20,3 @@
 import { mazeBestKeyOrder, mazeKeysOf, mazePathBetween } from "../src/lib/duel/mazeKeys";
+import { gateNextOpen, joinGateTimes, mazeGatesOf } from "../src/lib/duel/mazeGates";
 import { mazeLevel, leveled, spotMirrored } from "../src/lib/duel/attentionLevels";
@@ -57,6 +58,15 @@
   const lost = lostAt(m);
+  // mazeRev 7: a step into a gate waits for it to stand open, and its round-clock time rides in the answer (none on a
+  // maze without gates, so those plays are exactly as before).
+  const gates = new Map(mazeGatesOf(m).map((g) => [g.cell, g]));
+  const gateTimes: number[] = [];
   const push = (cell: number, ms: number) => {
     t += ms;
+    const gate = gates.get(cell);
+    if (gate && cell !== trail[trail.length - 1]) {
+      t = gateNextOpen(gate, t);
+      gateTimes.push(Math.round(t));
+    }
     trail.push(cell);
-    if (trail.length % 4 === 0) steps.push({ answer: encodeMazeTrail(trail, cols), atMs: t });
+    if (trail.length % 4 === 0) steps.push({ answer: joinGateTimes(encodeMazeTrail(trail, cols), gateTimes), atMs: t });
   };
@@ -77,3 +87,3 @@
   }
-  steps.push({ answer: encodeMazeTrail(trail, cols), atMs: t });
+  steps.push({ answer: joinGateTimes(encodeMazeTrail(trail, cols), gateTimes), atMs: t });
   return { steps };
```

### 2.25 · `scripts/d3-speed-ladder-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/d3-speed-ladder-check.ts
+++ b/scripts/d3-speed-ladder-check.ts
@@ -36,2 +36,6 @@
 import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
+
+// Proposed for review, 14 Dec 2026 (the Speed redesign's Flash tapRev 9): this check proves the deals before it
+// (speed-redesign-ladder-check measures tapRev 9's levels).
+setDealPin("speedPreRedesign", true);

```

### 2.26 · `scripts/d3-speed-oracles.ts`

The old player scored no perfect runs in the 24 Pull! trials. The source player passed the same integrated proof. Keep the old player for earlier stamps.

```diff
--- a/scripts/d3-speed-oracles.ts
+++ b/scripts/d3-speed-oracles.ts
@@ -17,3 +17,3 @@
 import { encodeWhackRun } from "../src/lib/duel/whack";
-import { clayCheckpoint, clayGameFor, clayGravity, clayWorldH, CLAY_CHECKPOINT_INTERVAL, CLAY_FLYING, CLAY_INPUT_SHOT, CLAY_W, type ClayState } from "../src/lib/arcade/clayShoot";
+import { clayBarrelOf, clayCheckpoint, clayGameFor, clayGravity, clayWorldH, CLAY_CHECKPOINT_INTERVAL, CLAY_FLYING, CLAY_INPUT_RELOAD, CLAY_INPUT_SHOT, CLAY_RELOAD_TICKS, CLAY_W, type ClayState } from "../src/lib/arcade/clayShoot";
 import { encodeClayRun } from "../src/lib/duel/clayShoot";
@@ -94,2 +94,18 @@
     if (t - lastShot < LIMIT_MOVE_TICKS) return null;
+    // clayRev 13 (the double barrel): with both barrels spent, the swipe down to reload (a move), then wait for it.
+    const barrel = clayBarrelOf(s);
+    if (barrel && barrel.rl >= 0 && t < barrel.rl) return null;
+    // Empty, or not full in a lull: no clay in the air and none launching before the reload is done.
+    const lull = (): boolean => {
+      for (let i = 0; i < s.status.length; i++) {
+        if (s.status[i] === CLAY_FLYING) return false;
+        const at = s.schedule.launch[i]!;
+        if (s.status[i] !== 2 && s.status[i] !== 3 && at >= t && at + LIMIT_REACT_MOVE_TICKS < t + CLAY_RELOAD_TICKS) return false;
+      }
+      return true;
+    };
+    if (barrel && barrel.rl < 0 && (barrel.sh <= 0 || (barrel.sh < 2 && lull()))) {
+      lastShot = t;
+      return { k: CLAY_INPUT_RELOAD, a: 0, b: 0, c: 0 };
+    }
     // The flying clay launched first, once a person could have reacted to it.
```

### 2.27 · `scripts/d6-strategy-levels-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- Strategy. Import the scoped deal helper for the historical generation below.
- Strategy. The D6 witnesses and level assertions belong to inkRev 16. The explicit pre-D6 pins elsewhere retain their scope.

```diff
--- a/scripts/d6-strategy-levels-check.ts
+++ b/scripts/d6-strategy-levels-check.ts
@@ -31,2 +31,3 @@
 import { generatePuzzle } from "../src/lib/duel/generate.server";
+import { withDealOptions } from "../src/lib/duel/dealEra";
 import { withSeededRandom } from "../src/lib/duel/random";
@@ -259,3 +260,3 @@
     for (let n = 0; n < 4; n++) {
-      const p = dealAt("inkbridge", l, n);
+      const p = withDealOptions({ pins: ["strategyPreRedesign"] }, () => dealAt("inkbridge", l, n));
       check(p.inkRev === INK_REV_D6 && p.level === l, `inkbridge ${l} ${n}: inkRev 16, level ${l}`);
@@ -287,3 +288,3 @@
   for (let n = 0; n < 4; n++) {
-    const p = dealAt("inkbridge", "normal", n);
+    const p = withDealOptions({ pins: ["strategyPreRedesign"] }, () => dealAt("inkbridge", "normal", n));
     check(p.inkRev === INK_REV_D6 && !("level" in p), `inkbridge normal ${n}: inkRev 16, no level`);
```

### 2.28 · `scripts/deal-identity-check.ts`

Pin count 106 to 135 and the exact ordered layer list. Speed uses its generation context outside this suffix. Retain signature checks and the current 56 Logic combinations.

```diff
--- a/scripts/deal-identity-check.ts
+++ b/scripts/deal-identity-check.ts
@@ -124,3 +124,3 @@
     // Changed with Joe's approval, 22 Nov 2026 (D3, re-applied after D2 and D4): its layers d3Speed and d3Maze, last.
-    ok(DEAL_LAYERS.map((l) => l.name).join(" ") === "standard pipesPlaced puzzleNotes parMoves operatorGaps partialCredit wordNov7 notesFree gameReviewNov15 logicOverhaul1 logic2 numberOverhaul patternNov15 wordOverhaul attentionOverhaul speedOverhaul pyramidPartial ballparkBullseyes topsyLine d3Speed d3Maze wordStar", "the layers in their order"); // Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
+    ok(DEAL_LAYERS.map((l) => l.name).join(" ") === "standard pipesPlaced puzzleNotes parMoves operatorGaps partialCredit wordNov7 notesFree gameReviewNov15 logicOverhaul1 logic2 numberOverhaul patternNov15 wordOverhaul attentionOverhaul speedOverhaul pyramidPartial ballparkBullseyes topsyLine d3Speed d3Maze wordStar attentionRedesign patternDec14 numberRedesign wordRedesign regionsGiven towerScatter floodWide killerSudoku logicDeadline", "the layers in their order"); // Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
     const names = new Set<DealPin>(DEAL_PIN_NAMES);
@@ -183,3 +183,3 @@
     // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): mahjongPreOvercharge, tripeaksPreOvercharge, pyramidPreOvercharge, clayPreOvercharge, whackPreOvercharge, 106.
-    ok(names.size === 106, `106 era switches (${names.size})`);
+    ok(names.size === 135, `135 era switches (${names.size})`);
   },
```

### 2.29 · `scripts/deal-identity-lib.ts`

Add the 29 switches absent from the foundation by name, including those inserted earlier in the list. Pin them for historical deals and room examples. Verify live generation separately.

```diff
--- a/scripts/deal-identity-lib.ts
+++ b/scripts/deal-identity-lib.ts
@@ -152,3 +152,3 @@
 // (d6-cards-levels-check and d6-sports-levels-check prove D6's).
-export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge"]; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
+export const POST_RECORDING_PINS: readonly DealPin[] = ["minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge", "strategyPreVisual", "strategyPreRedesign", "burstPreRedesign", "burstPreDirectional", "wavPreRedesign", "crossPreFast", "crossPreRedesign", "freecellPreTable", "tripeaksPreTable", "tripeaksPreStock", "mahjongPreTurtle", "preAttentionRedesign", "swingPreLight", "ricoPreVines", "ricoPreGestures", "skylinePreGold", "flipPreCorridor", "hoverPreZoom", "breakerPreSmooth", "blockfallPreChain", "prePatternDec14", "preNumberRedesign", "speedPreRedesign", "preWordRedesign", "preRegionsGiven", "preTowerScatter", "floodPreWide", "preLogicDeadline", "preKiller"]; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.

@@ -232,3 +232,3 @@
   // poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase and racingPreFive, so rooms compare on the stamps recorded.
-  return withPostRecordingPins(() => roomDigestsNow(seeds), ["preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "flipPreGrace", "orbitPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "minigolfPreCourse", "sportsPreOverhaul", "preD3Speed", "preD3Maze", "preWordStar", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "mahjongPreOvercharge"]); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (mahjongPreOvercharge appended: room 19 deals Mahjong); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
+  return withPostRecordingPins(() => roomDigestsNow(seeds), ["preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "flipPreGrace", "orbitPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "minigolfPreCourse", "sportsPreOverhaul", "preD3Speed", "preD3Maze", "preWordStar", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "mahjongPreOvercharge", "strategyPreVisual", "strategyPreRedesign", "burstPreRedesign", "burstPreDirectional", "wavPreRedesign", "crossPreFast", "crossPreRedesign", "freecellPreTable", "tripeaksPreTable", "tripeaksPreStock", "mahjongPreTurtle", "preAttentionRedesign", "swingPreLight", "ricoPreVines", "ricoPreGestures", "skylinePreGold", "flipPreCorridor", "hoverPreZoom", "breakerPreSmooth", "blockfallPreChain", "prePatternDec14", "preNumberRedesign", "speedPreRedesign", "preWordRedesign", "preRegionsGiven", "preTowerScatter", "floodPreWide", "preLogicDeadline", "preKiller"]); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (mahjongPreOvercharge appended: room 19 deals Mahjong); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
 }
```

### 2.30 · `scripts/depth-wordhunt-new.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/depth-wordhunt-new.ts
+++ b/scripts/depth-wordhunt-new.ts
@@ -12,2 +12,3 @@
 import { pinPreDepth } from "../src/lib/duel/wordDepth";
+import { pinPreWordRedesign } from "../src/lib/duel/wordRedesign";
 import { scoreWordHuntDepth, wordHuntValue, WORDHUNT_REV_DEPTH } from "../src/lib/duel/wordHunt";
@@ -106,3 +107,6 @@
   // Texts.
+  // Proposed for review, 14 Dec 2026: the help as it reads before the Word redesign (word-redesign-check proves rev 6's).
+  const redesign = pinPreWordRedesign(true);
   const help = PUZZLE_INSTRUCTIONS.wordhunt;
+  pinPreWordRedesign(redesign);
   // The text pass (F2, 4 Nov 2026) says "×1.5" in words: "extra for 6-letter words, double for 7 or more, double again through
```

### 2.31 · `scripts/fission-carry-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #743 Fission 80

 Current room stamp, retaining the level and any historical relationships.
- #743 Fission 81

 Current LIVE_BANDS revision. Preserve all other conditions.

```diff
--- a/scripts/fission-carry-check.ts
+++ b/scripts/fission-carry-check.ts
@@ -79,4 +79,4 @@
 // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's burstRev 14): the next two lines read burstRev 14.
-ok(generateBurst().burstRev === BURST_REV_OVERCHARGE, "rooms deal burstRev 15 (burstRev 14's play with Overcharge; burstRev 13 with the middle atoms; burstRev 11 before the Retro overhaul; was 9)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE && roundMaxFor("burst") === 200, "LIVE_BANDS deals burstRev 15 (was 9); ROUND_MAX 200"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok(generateBurst().burstRev === 17, "rooms deal burstRev 17"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok(LIVE_BANDS.burst.rev === 17 && roundMaxFor("burst") === 200, "LIVE_BANDS deals burstRev 17 (was 9); ROUND_MAX 200"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
 ok(burstWorldHFor(BURST_REV_CARRY) === BURST_TALL_H, "the 390 × 650 world");
```

### 2.32 · `scripts/fixtures/deal-identity.json.gz`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
Decompressed JSON, rooms property only. All 12064 individual deal digests stay unchanged. Two independent local generations agreed on the 16 room hashes. Preserve the baseline room capture.

```diff
--- a/scripts/fixtures/deal-identity.json.gz
+++ b/scripts/fixtures/deal-identity.json.gz
@@ -1 +1 @@
-{"11":"4dfdf6ddf2d2ac73788adc13","12":"12adf130c40cc6a25b4952d6","13":"4d42542fa68e4006b522306e","14":"2eecb33c386be49d2c5f37db","15":"50444469369053eecbf15d3f","16":"04da61ff78e85eac959b4d15","17":"7516b7894c76cf0394689fd1","18":"b083344f2afcdc541d6ac192","19":"8433150a136c24b539cbf34f","20":"867b9b8a85ddf1dddabfd4e1","21":"e46bf8f9a7b81bc6f1f5f768","22":"1f75504587fa6b15a1de0e04","23":"3f8c9d01dadf203156f0f574","24":"f5f018adf572d4447a2950b9","25":"1813c7b7209ea6e4a5294e09","26":"eb136257f906b9b956a5731a"}
+{"11":"1f84f8cb52f978087ffb98ed","12":"001009b60ecadeeffc2bee45","13":"f95eb9193313b1d6344417dd","14":"f309c145d5822f3cfede8075","15":"925006439a76339f07c1a4cb","16":"b5132fd1d13767210e84e22f","17":"7fde8cba145083137ed3233b","18":"27f43f59c2019ba5ff753577","19":"16f5f8d4b316bdc1e8e0f4aa","20":"1a94756da6c24d26badf92c9","21":"773f69a58e60103842d77047","22":"22ee476d73da5d4d3dac06f5","23":"ab93a466b420d4fa0b37dd1e","24":"e3314bd36b4c3e0ff112be66","25":"b0f1512bc77dfb68d9bb84bc","26":"cb1f5a96058c2faed41a0030"}
```

### 2.33 · `scripts/fixtures/room-settings-legacy.json`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/fixtures/room-settings-legacy.json
+++ b/scripts/fixtures/room-settings-legacy.json
@@ -1,4 +1,4 @@
 {
-  "note": "pickRoundOrder deals for older rooms (6 stored category lists x 200 seeds), recorded on main before room settings; re-recorded on 13 Nov 2026 (Changed with Joe's approval, 13 Nov 2026: nine games retired, Minefield to Logic, Tenfall to Speed, so older rooms deal from the new pools)",
-  "digest": "d613740eaf5d2a58241b9ca9e463af1176e80225bac4b8eb608cf23801020d89"
+  "note": "pickRoundOrder deals for older rooms (6 stored category lists x 200 seeds), nine-retirement pool, legacy settings format; re-recorded on 13 Nov 2026 (Changed with Joe's approval, 13 Nov 2026: nine games retired, Minefield to Logic, Tenfall to Speed, so older rooms deal from the new pools)",
+  "digest": "09e3b3606f948259a0f7c7bf57b1bdadb177e5b4663be5fb914554906ce1f10c"
 }
```

### 2.34 · `scripts/fixtures/word-demos.json`

Regenerated all nine rows with #735’s helper against the integrated runtime. The final changes relative to #735 are Forage exampleDigest 175773037 → 3623137158, forageVerdictRev 1 and Lookout publicDigest 1118754946 → 757860308. Public Forage digest 2338461092 stays fixed. The diff starts at the older integration fixture.

```diff
--- a/scripts/fixtures/word-demos.json
+++ b/scripts/fixtures/word-demos.json
@@ -1,9 +1,9 @@
 {"level":"near","runs":[
-{"type":"wordsmith","exampleId":"intro-1","exampleDigest":1158851185,"publicDigest":3044872996,"stamps":{"wordsmithRev":6},"steps":[{"answer":"WEER","atMs":1949},{"answer":"HEIR,WEER","atMs":6520},{"answer":"HEIR,WEER","atMs":7896},{"answer":"CREW,HEIR,WEER","atMs":10070},{"answer":"WHERE,CREW,HEIR,WEER","atMs":15105},{"answer":"HIRE,WHERE,CREW,HEIR,WEER","atMs":17500},{"answer":"REVIEW,HIRE,WHERE,CREW,HEIR,WEER","atMs":23399},{"answer":"VEER,REVIEW,HIRE,WHERE,CREW,HEIR,WEER","atMs":25274}],"score":70,"isCorrect":false,"seconds":100},
+{"type":"wordsmith","exampleId":"intro-1","exampleDigest":486870403,"publicDigest":2141415864,"stamps":{"wordsmithRev":7},"steps":[{"answer":"WEER","atMs":1949},{"answer":"WEER,HEIR","atMs":6520},{"answer":"WEER,HEIR","atMs":7896},{"answer":"WEER,HEIR,CREW","atMs":10070},{"answer":"WEER,HEIR,CREW,WHERE","atMs":15105},{"answer":"WEER,HEIR,CREW,WHERE,RICH","atMs":18171},{"answer":"WEER,HEIR,CREW,WHERE,RICH,WHICHEVER","atMs":27473}],"score":130,"isCorrect":true,"seconds":27.473},
 {"type":"tilegrid","exampleId":"intro-1","exampleDigest":1653100714,"publicDigest":2341717140,"stamps":{"puzzleScoreRev":3,"speedPar":1,"tileGridRev":4},"steps":[{"answer":"..R..............................................","atMs":7386},{"answer":"..R......E.......................................","atMs":7978},{"answer":"..R......E......F................................","atMs":8611},{"answer":"..R......E......F......U.........................","atMs":9043},{"answer":"..R......E......F......U......G..................","atMs":9642},{"answer":"..R......E......F......U......G......E...........","atMs":10288},{"answer":"..R......E......F......U......G......E......S....","atMs":10826},{"answer":"..R.P....E......F......U......G......E......S....","atMs":18792},{"answer":"..R.P....E.A....F......U......G......E......S....","atMs":19476},{"answer":"..R.P....E.A....F.R....U......G......E......S....","atMs":20206},{"answer":"..R.P....E.A....F.R....U.K....G......E......S....","atMs":20882},{"answer":"..R.P....E.A....F.R....U.K....G.A....E......S....","atMs":21374},{"answer":"..R.P....E.A....F.R....U.K....G.A....E.S....S....","atMs":21716},{"answer":"..R.P....E.A....F.R...HU.K....G.A....E.S....S....","atMs":29834},{"answer":"..R.P....E.A....F.R...HUNK....G.A....E.S....S....","atMs":30295}],"score":200,"isCorrect":true,"seconds":30.295},
 {"type":"wordslide","exampleId":"intro-1","exampleDigest":2809805765,"publicDigest":1375747842,"stamps":{"puzzleScoreRev":3,"speedPar":1,"wordSlideRev":6},"steps":[{"answer":"r4-","atMs":881},{"answer":"r4-,c0-","atMs":2019},{"answer":"r4-,c0-,c3+","atMs":3984},{"answer":"r4-,c0-,c3+,c3+","atMs":6071},{"answer":"r4-,c0-,c3+,c3+,r2-","atMs":6959},{"answer":"r4-,c0-,c3+,c3+,r2-,r1-","atMs":8351},{"answer":"r4-,c0-,c3+,c3+,r2-,r1-,r0-","atMs":9215},{"answer":"r4-,c0-,c3+,c3+,r2-,r1-,r0-,c4+","atMs":10274}],"score":200,"isCorrect":true,"seconds":10.274},
-{"type":"wordhunt","exampleId":"intro-1","exampleDigest":2173953918,"publicDigest":2595154827,"stamps":{"puzzleScoreRev":3,"speedPar":1,"wordHuntRev":5},"steps":[{"answer":"SITE:28-27-21-16","atMs":2320},{"answer":"LOGE:9-4-11-16,SITE:28-27-21-16","atMs":5181},{"answer":"READ:23-16-15-8,LOGE:9-4-11-16,SITE:28-27-21-16","atMs":9294},{"answer":"REEL:23-17-16-9,READ:23-16-15-8,LOGE:9-4-11-16,SITE:28-27-21-16","atMs":10986},{"answer":"TALE:1-2-9-16,REEL:23-17-16-9,READ:23-16-15-8,LOGE:9-4-11-16,SITE:28-27-21-16","atMs":15517},{"answer":"RATE:25-20-21-16,TALE:1-2-9-16,REEL:23-17-16-9,READ:23-16-15-8,LOGE:9-4-11-16,SITE:28-27-21-16","atMs":17945},{"answer":"LEER:9-16-17-23,RATE:25-20-21-16,TALE:1-2-9-16,REEL:23-17-16-9,READ:23-16-15-8,LOGE:9-4-11-16,SITE:28-27-21-16","atMs":21249},{"answer":"ELATE:16-9-15-21-22,LEER:9-16-17-23,RATE:25-20-21-16,TALE:1-2-9-16,REEL:23-17-16-9,READ:23-16-15-8,LOGE:9-4-11-16,SITE:28-27-21-16","atMs":26618},{"answer":"LITE:32-27-21-16,ELATE:16-9-15-21-22,LEER:9-16-17-23,RATE:25-20-21-16,TALE:1-2-9-16,REEL:23-17-16-9,READ:23-16-15-8,LOGE:9-4-11-16,SITE:28-27-21-16","atMs":27892}],"score":67,"isCorrect":false,"seconds":100},
-{"type":"wordsearch","exampleId":"intro-1","exampleDigest":2757229963,"publicDigest":468854665,"stamps":{"puzzleScoreRev":3,"speedPar":1,"wordSearchRev":6},"steps":[{"answer":"91.61","atMs":3329},{"answer":"91.61,17.10","atMs":6601},{"answer":"91.61,17.10,19.55","atMs":8758},{"answer":"91.61,17.10,19.55,92.99","atMs":13314},{"answer":"91.61,17.10,19.55,92.99,83.23","atMs":15906},{"answer":"91.61,17.10,19.55,92.99,83.23,83.29","atMs":20111}],"score":170,"isCorrect":true,"seconds":20.111},
+{"type":"wordhunt","exampleId":"intro-1","exampleDigest":3623137158,"publicDigest":2338461092,"stamps":{"forageVerdictRev":1,"puzzleScoreRev":3,"speedPar":1,"wordHuntRev":6},"steps":[{"answer":"SITE:28-27-21-16","atMs":2320},{"answer":"LOGE:9-4-11-16,SITE:28-27-21-16","atMs":5181},{"answer":"READ:23-16-15-8,LOGE:9-4-11-16,SITE:28-27-21-16","atMs":9294},{"answer":"REEL:23-17-16-9,READ:23-16-15-8,LOGE:9-4-11-16,SITE:28-27-21-16","atMs":10986},{"answer":"TALE:1-2-9-16,REEL:23-17-16-9,READ:23-16-15-8,LOGE:9-4-11-16,SITE:28-27-21-16","atMs":15517},{"answer":"RATE:25-20-21-16,TALE:1-2-9-16,REEL:23-17-16-9,READ:23-16-15-8,LOGE:9-4-11-16,SITE:28-27-21-16","atMs":17945},{"answer":"LEER:9-16-17-23,RATE:25-20-21-16,TALE:1-2-9-16,REEL:23-17-16-9,READ:23-16-15-8,LOGE:9-4-11-16,SITE:28-27-21-16","atMs":21249},{"answer":"ELATE:16-9-15-21-22,LEER:9-16-17-23,RATE:25-20-21-16,TALE:1-2-9-16,REEL:23-17-16-9,READ:23-16-15-8,LOGE:9-4-11-16,SITE:28-27-21-16","atMs":26618},{"answer":"LITE:32-27-21-16,ELATE:16-9-15-21-22,LEER:9-16-17-23,RATE:25-20-21-16,TALE:1-2-9-16,REEL:23-17-16-9,READ:23-16-15-8,LOGE:9-4-11-16,SITE:28-27-21-16","atMs":27892}],"score":80,"isCorrect":false,"seconds":100},
+{"type":"wordsearch","exampleId":"intro-1","exampleDigest":3045328202,"publicDigest":757860308,"stamps":{"puzzleScoreRev":3,"speedPar":1,"wordSearchRev":7},"steps":[{"answer":"91.61","atMs":3329},{"answer":"91.61,17.10","atMs":6601},{"answer":"91.61,17.10,19.55","atMs":8758},{"answer":"91.61,17.10,19.55,92.99","atMs":13314},{"answer":"91.61,17.10,19.55,92.99,83.23","atMs":15906},{"answer":"91.61,17.10,19.55,92.99,83.23,83.29","atMs":20111}],"score":170,"isCorrect":true,"seconds":20.111},
 {"type":"letterwheel","exampleId":"intro-1","exampleDigest":2810998740,"publicDigest":3175178726,"stamps":{"puzzleScoreRev":3,"speedPar":1,"wheelRev":6},"steps":[{"answer":"SAY","atMs":4968},{"answer":"SAY,VARY","atMs":7415},{"answer":"SAY,VARY,VAST","atMs":11703},{"answer":"SAY,VARY,VAST,STRIA","atMs":12847},{"answer":"SAY,VARY,VAST,STRIA,ITS","atMs":16465},{"answer":"SAY,VARY,VAST,STRIA,ITS,STAR","atMs":18594},{"answer":"SAY,VARY,VAST,STRIA,ITS,STAR,STAY","atMs":25130},{"answer":"SAY,VARY,VAST,STRIA,ITS,STAR,STAY,RAYS","atMs":26942},{"answer":"SAY,VARY,VAST,STRIA,ITS,STAR,STAY,RAYS,VISA","atMs":29991},{"answer":"SAY,VARY,VAST,STRIA,ITS,STAR,STAY,RAYS,VISA,STIR","atMs":32073},{"answer":"SAY,VARY,VAST,STRIA,ITS,STAR,STAY,RAYS,VISA,STIR,SATYR","atMs":33094},{"answer":"SAY,VARY,VAST,STRIA,ITS,STAR,STAY,RAYS,VISA,STIR,SATYR,TRAY","atMs":36368},{"answer":"SAY,VARY,VAST,STRIA,ITS,STAR,STAY,RAYS,VISA,STIR,SATYR,TRAY,VARSITY","atMs":41669},{"answer":"SAY,VARY,VAST,STRIA,ITS,STAR,STAY,RAYS,VISA,STIR,SATYR,TRAY,VARSITY,VISTA","atMs":45277},{"answer":"SAY,VARY,VAST,STRIA,ITS,STAR,STAY,RAYS,VISA,STIR,SATYR,TRAY,VARSITY,VISTA,STAIR","atMs":50180}],"score":180,"isCorrect":true,"seconds":50.18},
-{"type":"strikeout","exampleId":"intro-1","exampleDigest":13223719,"publicDigest":474370810,"stamps":{"puzzleScoreRev":3,"speedPar":1,"strikeoutRev":7},"steps":[{"answer":"0CHEMIST","atMs":2852},{"answer":"0CHEMIST,1DOLPHIN","atMs":6279},{"answer":"0CHEMIST,1DOLPHIN,2A","atMs":7471},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER","atMs":10842},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I","atMs":13613},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G","atMs":14337},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G,3N","atMs":15999},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G,3N,3E","atMs":17950},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G,3N,3E,3STEPPING","atMs":22150},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G,3N,3E,3STEPPING,4E","atMs":23897},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G,3N,3E,3STEPPING,4E,4I","atMs":25912},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G,3N,3E,3STEPPING,4E,4I,4U","atMs":27572},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G,3N,3E,3STEPPING,4E,4I,4U,4D","atMs":29059},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G,3N,3E,3STEPPING,4E,4I,4U,4D,4MUSTANG","atMs":31727}],"score":195,"isCorrect":true,"seconds":31.727},
+{"type":"strikeout","exampleId":"intro-1","exampleDigest":111723264,"publicDigest":1464319805,"stamps":{"puzzleScoreRev":3,"speedPar":1,"strikeoutRev":8},"steps":[{"answer":"0CHEMIST","atMs":2852},{"answer":"0CHEMIST,1DOLPHIN","atMs":6279},{"answer":"0CHEMIST,1DOLPHIN,2A","atMs":7471},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER","atMs":10842},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I","atMs":13613},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G","atMs":14337},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G,3N","atMs":15999},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G,3N,3E","atMs":17950},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G,3N,3E,3STEPPING","atMs":22150},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G,3N,3E,3STEPPING,4A","atMs":23897},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G,3N,3E,3STEPPING,4A,4U","atMs":25912},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G,3N,3E,3STEPPING,4A,4U,4D","atMs":29260},{"answer":"0CHEMIST,1DOLPHIN,2A,2TAXPAYER,3I,3G,3N,3E,3STEPPING,4A,4U,4D,4MUSTANG","atMs":31639}],"score":192,"isCorrect":true,"seconds":31.639},
 {"type":"codeword","exampleId":"intro-1","exampleDigest":827377697,"publicDigest":2575251725,"stamps":{"codewordRev":7,"puzzleScoreRev":3,"speedPar":1},"steps":[{"answer":"14R","atMs":4940},{"answer":"14R,8S","atMs":8344},{"answer":"14R,8S,11T","atMs":11227},{"answer":"14R,8S,11T,5X","atMs":13557},{"answer":"14R,8S,11T,5X,4U","atMs":16596},{"answer":"14R,8S,11T,5X,4U,3N","atMs":21918},{"answer":"14R,8S,11T,5X,4U,3N,6M","atMs":23833},{"answer":"14R,8S,11T,5X,4U,3N,6M,15C","atMs":27150},{"answer":"14R,8S,11T,5X,4U,3N,6M,15C,12I","atMs":32558}],"score":200,"isCorrect":true,"seconds":32.558},
```

### 2.35 · `scripts/flip-deal-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/flip-deal-check.ts
+++ b/scripts/flip-deal-check.ts
@@ -51,3 +51,3 @@
   ok(new Set(Array.from({ length: 4000 }, (_, n) => flipDealSeed(n * 7919 + 3))).size === FLIP_DEAL.length, "room seeds reach every course in the deal");
-  ok(LIVE_BANDS.flip.rev === FLIP_REV_GRACE && LIVE_BANDS.flip.curve === FLIP_V13_BAND_CURVE, "LIVE_BANDS reads flipRev 13 on its core line (flipRev 12 on flipRev 11's until 15 Nov 2026)");
+  ok(LIVE_BANDS.flip.rev === 15 && LIVE_BANDS.flip.curve === FLIP_V13_BAND_CURVE, "LIVE_BANDS reads flipRev 15 on its core line (flipRev 12 on flipRev 11's until 15 Nov 2026)");
   ok(entry.rev === FLIP_REV_GRACE && entry.before === FLIP_REV_DEAL, "the arcade-standard entry is flipRev 13, after 12");
@@ -56,3 +56,3 @@
   // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): the intro demo is recorded on the live stamp (scripts/action-demos-check.ts).
-  ok(/demo\?\.puzzle\.type === "flip" && demo\.puzzle\.flipRev !== FLIP_REV_GRACE\) return null/.test(demo), "the intro demo plays one recorded on flipRev 13 (the stamp rooms deal)");
+  ok(/demo\?\.puzzle\.type === "flip" && demo\.puzzle\.flipRev !== 15\) return null/.test(demo), "the intro demo plays one recorded on flipRev 15 (the stamp rooms deal)");
 }
```

### 2.36 · `scripts/flip-ladder-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/flip-ladder-check.ts
+++ b/scripts/flip-ladder-check.ts
@@ -46,3 +46,4 @@
 import { pinFlipPreLadder } from "../src/lib/duel/arcade.server";
-import { DEAL_PINS } from "../src/lib/duel/dealEra";
+import { DEAL_PINS, setDealPin } from "../src/lib/duel/dealEra";
+setDealPin("flipPreCorridor", true);
 import { FLIP_LADDER_DEALS } from "../src/lib/duel/flipLadderDeals.server";
```

### 2.37 · `scripts/flip-overhaul-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/flip-overhaul-check.ts
+++ b/scripts/flip-overhaul-check.ts
@@ -102,3 +102,8 @@
   for (let k = 0; k < 30; k++) {
-    const p = generatePuzzle("flip" as any) as any;
+    const { setDealPin } = await import("../src/lib/duel/dealEra");
+    const prior = setDealPin("flipPreCorridor", true);
+    const p = (() => {
+      try { return generatePuzzle("flip" as any) as any; }
+      finally { setDealPin("flipPreCorridor", prior); }
+    })();
     ok(p.flipRev === FLIP_REV_GRACE && FLIP_DEAL_V13.includes(p.seed), `deal ${k}: flipRev 13 on a proved course (${p.flipRev}, ${p.seed})`);
@@ -108,3 +113,3 @@
   ok(FLIP_DEAL_V13.length === 260 && built.dropped.length === 0, `all 260 witness courses dealt (${FLIP_DEAL_V13.length}; left out ${built.dropped.join(", ")})`);
-  ok(LIVE_BANDS.flip.rev === FLIP_REV_GRACE && LIVE_BANDS.flip.curve === F.FLIP_V13_BAND_CURVE, "LIVE_BANDS reads flipRev 13's core line");
+  ok(LIVE_BANDS.flip.rev === 15 && LIVE_BANDS.flip.curve === F.FLIP_V13_BAND_CURVE, "LIVE_BANDS reads flipRev 15's core line");
   ok(entry.rev === FLIP_REV_GRACE && entry.before === FLIP_REV_DEAL && entry.spec === F.FLIP_V13, "the arcade-standard entry is flipRev 13, after 12");
```

### 2.38 · `scripts/flip-rev11-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/flip-rev11-check.ts
+++ b/scripts/flip-rev11-check.ts
@@ -122,3 +122,3 @@
 }
-ok(LIVE_BANDS.flip.rev === FLIP_REV_GRACE && LIVE_BANDS.flip.curve === FLIP_V13_BAND_CURVE, "the help reads flipRev 13's core line (flipRev 11's, dealt as flipRev 12, until 15 Nov 2026)");
+ok(LIVE_BANDS.flip.rev === 15 && LIVE_BANDS.flip.curve === FLIP_V13_BAND_CURVE, "the help reads flipRev 15's core line (flipRev 11's, dealt as flipRev 12, until 15 Nov 2026)");
 ok(JSON.stringify(FLIP_V11_BAND_CURVE.units) === JSON.stringify([0, 120]) && JSON.stringify(FLIP_V11_BAND_CURVE.points) === JSON.stringify([0, 100]), "the help's curve is the straight line 0 → 0, 120 → 100");
@@ -153,3 +153,3 @@
   // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): the intro demo is recorded on the live stamp (scripts/action-demos-check.ts).
-  ok(demo.includes('demo?.puzzle.type === "flip" && demo.puzzle.flipRev !== FLIP_REV_GRACE) return null;'), "the intro demo plays only when recorded on flipRev 13 (the stamp rooms deal)");
+  ok(demo.includes('demo?.puzzle.type === "flip" && demo.puzzle.flipRev !== 15) return null;'), "the intro demo plays only when recorded on flipRev 15 (the stamp rooms deal)");
   const art = readFileSync("src/lib/arcade/flipArt.renderer.ts", "utf8");
```

### 2.39 · `scripts/hover-ladder-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #742 118](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-ladder-check.ts#L118)

Require the new live Hover revision while still checking the revision 12 band curve.
- #742 119](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-ladder-check.ts#L119)

Read revision 14 in the serialized practice stamp, which previously named 13.
- #742 120](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/hover-ladder-check.ts#L120)

Require the practice definition to generate 14 instead of the older default 12.

```diff
--- a/scripts/hover-ladder-check.ts
+++ b/scripts/hover-ladder-check.ts
@@ -117,5 +117,5 @@
   pinPreRetro(wasRetro);
-  ok(LIVE_BANDS.hover.rev === HOVER_REV_FIT + 1 && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS names hoverRev 13 (hoverRev 12's play with Overcharge) and its core line"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  ok(/hoverRev=13\b/.test(PRACTICE_STAMPS.hover ?? ""), `practice stamps name hoverRev 13 (${PRACTICE_STAMPS.hover})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  ok((hoverPuzzle.generate() as unknown as { hoverRev: number }).hoverRev === HOVER_REV_FIT, "practice's definition deals hoverRev 12");
+  ok(LIVE_BANDS.hover.rev === 14 && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS names hoverRev 14 (zoomed course) and its core line");
+  ok(/hoverRev=14\b/.test(PRACTICE_STAMPS.hover ?? ""), `practice stamps name hoverRev 14 (${PRACTICE_STAMPS.hover})`);
+  ok((hoverPuzzle.generate() as unknown as { hoverRev: number }).hoverRev === 14, "practice's definition deals hoverRev 14");
   const keys = Object.keys(HOVER_LEVEL_DEALS).sort().join();
```

### 2.40 · `scripts/hover-proof-player.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/hover-proof-player.ts
+++ b/scripts/hover-proof-player.ts
@@ -84,3 +84,3 @@
     d += hoverScrollOf(s, g);
-    while (g < s.pillars.length && d > s.pillars[g]!.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - HOVER_DISC_R)) g++;
+    while (g < s.pillars.length && d > s.pillars[g]!.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - (s.discR ?? HOVER_DISC_R))) g++;
     out.push(d);
@@ -101,3 +101,3 @@
   let H = 0;
-  while (H < 219 && dist[H + 1]! + HOVER_DISC_X + HOVER_DISC_R < known) H++;
+  while (H < 219 && dist[H + 1]! + HOVER_DISC_X + (s.discR ?? HOVER_DISC_R) < known) H++;
   H = Math.max(1, H);
@@ -110,5 +110,5 @@
       const left = p.x0 - d;
-      if (!(left + HOVER_PILLAR_W > HOVER_DISC_X - HOVER_DISC_R && left < HOVER_DISC_X + HOVER_DISC_R)) continue;
-      const ranges: [number, number][] = [[hoverGapTop(p, t0 + k) + HOVER_DISC_R, hoverGapTop(p, t0 + k) + p.gapH - HOVER_DISC_R]];
-      if (p.gap2Top !== undefined) ranges.push([p.gap2Top + HOVER_DISC_R, p.gap2Top + (p.gap2H ?? 0) - HOVER_DISC_R]);
+      if (!(left + HOVER_PILLAR_W > HOVER_DISC_X - (s.discR ?? HOVER_DISC_R) && left < HOVER_DISC_X + (s.discR ?? HOVER_DISC_R))) continue;
+      const ranges: [number, number][] = [[hoverGapTop(p, t0 + k) + (s.discR ?? HOVER_DISC_R), hoverGapTop(p, t0 + k) + p.gapH - (s.discR ?? HOVER_DISC_R)]];
+      if (p.gap2Top !== undefined) ranges.push([p.gap2Top + (s.discR ?? HOVER_DISC_R), p.gap2Top + (p.gap2H ?? 0) - (s.discR ?? HOVER_DISC_R)]);
       let tight: [number, number] | null = null;
@@ -116,3 +116,3 @@
       if (p.tightTop !== undefined) {
-        tight = [p.tightTop + HOVER_DISC_R, p.tightTop + (p.tightH ?? 0) - HOVER_DISC_R];
+        tight = [p.tightTop + (s.discR ?? HOVER_DISC_R), p.tightTop + (p.tightH ?? 0) - (s.discR ?? HOVER_DISC_R)];
         if (left <= HOVER_DISC_X && HOVER_DISC_X <= left + HOVER_PILLAR_W) centre = hoverCentreY(p);
@@ -130,3 +130,3 @@
     if (k > H && k - APEX_TICKS - 2 <= H) {
-      const end = p.x0 + HOVER_PILLAR_W + HOVER_DISC_R - HOVER_DISC_X;
+      const end = p.x0 + HOVER_PILLAR_W + (s.discR ?? HOVER_DISC_R) - HOVER_DISC_X;
       while (k < 218 && dist[k]! < end) k++;
@@ -142,3 +142,3 @@
     if (x0 - HOVER_STAR_R >= known) return;
-    const reach = HOVER_DISC_R + HOVER_STAR_R;
+    const reach = (s.discR ?? HOVER_DISC_R) + HOVER_STAR_R;
     let from = -1;
@@ -165,3 +165,3 @@
   let aim = bottom >> 1;
-  const nextAny = s.pillars.find((p) => p.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - HOVER_DISC_R) > dist[H]!);
+  const nextAny = s.pillars.find((p) => p.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - (s.discR ?? HOVER_DISC_R)) > dist[H]!);
   const next = nextAny && knownPillar(nextAny) ? nextAny : undefined;
@@ -189,3 +189,3 @@
       const dy = it.y(t0 + k) - y;
-      const rr = HOVER_DISC_R + it.r - 64;
+      const rr = (s.discR ?? HOVER_DISC_R) + it.r - 64;
       return dx * dx + dy * dy <= rr * rr;
@@ -200,3 +200,3 @@
           const y = n.y + v;
-          if (y - HOVER_DISC_R <= 512 || y + HOVER_DISC_R >= bottom - 512) continue;
+          if (y - (s.discR ?? HOVER_DISC_R) <= 512 || y + (s.discR ?? HOVER_DISC_R) >= bottom - 512) continue;
           if (b) {
@@ -258,6 +258,6 @@
       let k = H;
-      const enter = next.x0 - (HOVER_DISC_X + HOVER_DISC_R);
+      const enter = next.x0 - (HOVER_DISC_X + (s.discR ?? HOVER_DISC_R));
       let d = dist[H]!;
       let g = s.gates;
-      while (g < s.pillars.length && d > s.pillars[g]!.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - HOVER_DISC_R)) g++;
+      while (g < s.pillars.length && d > s.pillars[g]!.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - (s.discR ?? HOVER_DISC_R))) g++;
       while (d < enter && k < H + 200) {
@@ -268,5 +268,5 @@
       const gt = hoverGapTop(next, t0 + k);
-      if (next.tightTop !== undefined) nextGaps.push([next.tightTop + HOVER_DISC_R, next.tightTop + (next.tightH ?? 0) - HOVER_DISC_R]);
-      nextGaps.push([gt + HOVER_DISC_R, gt + next.gapH - HOVER_DISC_R]);
-      if (next.gap2Top !== undefined) nextGaps.push([next.gap2Top + HOVER_DISC_R, next.gap2Top + (next.gap2H ?? 0) - HOVER_DISC_R]);
+      if (next.tightTop !== undefined) nextGaps.push([next.tightTop + (s.discR ?? HOVER_DISC_R), next.tightTop + (next.tightH ?? 0) - (s.discR ?? HOVER_DISC_R)]);
+      nextGaps.push([gt + (s.discR ?? HOVER_DISC_R), gt + next.gapH - (s.discR ?? HOVER_DISC_R)]);
+      if (next.gap2Top !== undefined) nextGaps.push([next.gap2Top + (s.discR ?? HOVER_DISC_R), next.gap2Top + (next.gap2H ?? 0) - (s.discR ?? HOVER_DISC_R)]);
     }
@@ -280,3 +280,3 @@
         d += hoverScrollOf(s, g);
-        while (g < s.pillars.length && d > s.pillars[g]!.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - HOVER_DISC_R)) g++;
+        while (g < s.pillars.length && d > s.pillars[g]!.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - (s.discR ?? HOVER_DISC_R))) g++;
         k++;
@@ -308,3 +308,3 @@
         vu = tap ? HOVER_IMPULSE : clampV(vu + HOVER_GRAVITY);
-        yu = Math.max(HOVER_DISC_R, yu + vu);
+        yu = Math.max((s.discR ?? HOVER_DISC_R), yu + vu);
         su = tap ? 1 : su + 1;
@@ -360,3 +360,3 @@
     const seenTick = Math.max(0, s.tick - PROOF_LAG);
-    const known = distAt[seenTick]! + HOVER_WORLD_W * FP;
+    const known = distAt[seenTick]! + (s.discR ? 367 : HOVER_WORLD_W) * FP;
     let count = 0;
```

### 2.41 · `scripts/ink-v11-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- Strategy. Only the live band has moved. Keep historical play, strict revision and any curve checks.

```diff
--- a/scripts/ink-v11-check.ts
+++ b/scripts/ink-v11-check.ts
@@ -81,3 +81,3 @@
   const wasInk = pinInkPreClover(true);
-  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_SPREAD === INK_REV_EXPAND + 1 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ live.rev === INK_REV_D6 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures), measured against inkRev 8");
+  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_SPREAD === INK_REV_EXPAND + 1 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ live.rev === 18 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 18, measured against inkRev 8");
   pinInkPreClover(wasInk);
```

### 2.42 · `scripts/ink-v13-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- Strategy. Only the live band has moved. Keep historical play, strict revision and any curve checks.

```diff
--- a/scripts/ink-v13-check.ts
+++ b/scripts/ink-v13-check.ts
@@ -129,3 +129,3 @@
   ok(generateInkBridge().inkRev === INK_REV_CLOVER, "unpinned, rooms deal inkRev 13 again");
-  /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ ok(live.rev === INK_REV_D6 && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures) (inkRev 13's parts, ink-v14-check) on inkRev 13's core's straight line (12 a level), still against inkRev 8");
+  /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ ok(live.rev === 18 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 18 (inkRev 13's parts, ink-v14-check) on inkRev 13's core's straight line (12 a level), still against inkRev 8");
   ok(roundMaxFor("inkbridge") === 200 && stdSpecMax(INK_V13_STD) === 200, "the parts total 200, the round maximum");
```

### 2.43 · `scripts/ink-v14-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- Strategy. The unpinned room generator now returns 18. Historical checks keep their own pins.
- Strategy. Only the live band has moved. Keep historical play, strict revision and any curve checks.

```diff
--- a/scripts/ink-v14-check.ts
+++ b/scripts/ink-v14-check.ts
@@ -144,4 +144,4 @@
   pinInkPreHills(wasHills);
-  ok(generateInkBridge().inkRev === INK_REV_D6, "with inkRev 15's pin off, rooms deal inkRev 16 (D6: inkRev 15's world on each level's own figures)"); // Changed with Joe's approval, 27 Nov 2026 (D6)
-  ok(live.rev === INK_REV_D6 && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 16 (inkRev 14's parts) on inkRev 13's straight line (12 a level), still against inkRev 8"); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(generateInkBridge().inkRev === 18 && INK_REV_D6 === 16, "with inkRev 15's pin off, rooms deal inkRev 18"); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(live.rev === 18 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 18 (inkRev 14's parts) on inkRev 13's straight line (12 a level), still against inkRev 8"); // Changed with Joe's approval, 27 Nov 2026 (D6)
   ok(INK_V14_STD.field === "inkRev" && INK_V14_STD.rev === INK_REV_BIG && JSON.stringify(INK_V14_STD.parts) === JSON.stringify(INK_V13_STD.parts), "inkRev 14's spec is inkRev 13's parts (levels 120, ink par 30, trick shots 20, clovers 10, speed 20)");
```

### 2.44 · `scripts/ink-x200-oracle.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/ink-x200-oracle.ts
+++ b/scripts/ink-x200-oracle.ts
@@ -15,2 +15,3 @@
  */
+import { InkInputQueue } from "../src/lib/arcade/inkInputQueue";
 import { inputAt, recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
@@ -21,2 +22,3 @@
   inkPhoneLine,
+  inkLiveNow,
   INK_INPUT_LIFT,
@@ -49,4 +51,3 @@
   }
-  const r = put(Math.max(t, rel), { k: INK_INPUT_RELEASE, a: 1, b: 0, c: 0, d: 0 });
-  let presses = 1;
+  const r = put(Math.max(t, rel), { k: INK_INPUT_RELEASE, a: 0, b: 0, c: 0, d: 0 });
   for (const lv of live) {
@@ -55,3 +56,3 @@
     for (let j = 0; j < pts.length; j += 2) tt = put(tt, { k: INK_INPUT_STROKE, a: pts[j]!, b: pts[j + 1]!, c: j === 0 ? 1 : 0, d: 0 }) + 1;
-    put(tt, { k: INK_INPUT_LIFT, a: ++presses, b: 0, c: 0, d: 0 });
+    put(tt, { k: INK_INPUT_LIFT, a: 0, b: 0, c: 0, d: 0 });
   }
@@ -60,4 +61,22 @@

+/** Send a scheduled point or button through the same queue as the stage, one tick at a time. */
+export function proofInput(queue: InkInputQueue, s: InkState, ev: Ev, next?: Ev) {
+  const live = inkLiveNow(s) && s.dropping === 1;
+  if (ev.k === INK_INPUT_RELEASE) queue.press(ev.k);
+  if (ev.k === INK_INPUT_STROKE) {
+    const end = next?.k !== INK_INPUT_STROKE || next.c === 1;
+    queue.pointer(ev.c ? "down" : end ? "up" : "move", ev.a, ev.b, live);
+    if (ev.c && end) queue.pointer("up", ev.a, ev.b, live);
+  }
+  // LIFT is emitted by the preceding live pointer-up, sharing the RELEASE counter.
+  const payload = queue.next(live);
+  if (payload?.k !== ev.k) throw new Error(`Unsendable proof input at tick ${s.tick + 1}`);
+  return payload;
+}
+
 /** Plays one level from state `s` with the given release; returns the state when the level ends (or the run does). */
-function playLevel(game: ReturnType<typeof inkBridgeGameFor>, s0: InkState, lines: readonly number[][], rel: number, live: readonly { start: number; pts: number[] }[], log?: ArcadeInputEvent[]): InkState {
+function playLevel(game: ReturnType<typeof inkBridgeGameFor>, s0: InkState, committed: InkInputQueue, lines: readonly number[][], rel: number, live: readonly { start: number; pts: number[] }[], log?: ArcadeInputEvent[]): InkState {
+  // Trial releases branch from the same run counter. Only the selected play advances it.
+  const queue = log ? committed : new InkInputQueue();
+  queue.presses = committed.presses;
   const at = levelInputs(lines, rel, live, s0.tick + 1);
@@ -70,3 +89,6 @@
     const ev = at.get(t);
-    if (ev) recordInput(log ?? local, { ...ev, t }, game.inputRanges);
+    if (ev) {
+      const payload = proofInput(queue, s, ev, at.get(t + 1));
+      recordInput(log ?? local, { ...payload, d: 0, t }, game.inputRanges);
+    }
     s = game.step(s, inputAt(log ?? local, t));
@@ -93,2 +115,3 @@
   const events: ArcadeInputEvent[] = [];
+  const queue = new InkInputQueue();
   while (!game.isOver(s) && s.tick < game.runTicks) {
@@ -110,7 +133,7 @@
       let found = -1;
-      for (let r = s.tick + 1; r < s.tick + 80 + span && found < 0; r++) if (want(playLevel(game, s, lines, r, live))) found = r;
-      if (found < 0) for (let r = s.tick + 1; r < s.tick + 80 + span && found < 0; r++) if (playLevel(game, s, lines, r, live).levels > s.levels) found = r;
+      for (let r = s.tick + 1; r < s.tick + 80 + span && found < 0; r++) if (want(playLevel(game, s, queue, lines, r, live))) found = r;
+      if (found < 0) for (let r = s.tick + 1; r < s.tick + 80 + span && found < 0; r++) if (playLevel(game, s, queue, lines, r, live).levels > s.levels) found = r;
       if (found >= 0) rel = found;
     }
-    const next = playLevel(game, s, lines, rel, live, events);
+    const next = playLevel(game, s, queue, lines, rel, live, events);
     if (next.level === s.level && next.levels === s.levels && !game.isOver(next) && next.fails === s.fails) break;
@@ -129,3 +152,5 @@
   const raw = encodeInkBridgeRun({ seed, claimedScore: score, events, inputs: [], taps: [], endTick: r.tick, checkpoints } as never);
-  const replayed = replayInkBridgeRun(seed, raw, rev, level).score;
+  const replay = replayInkBridgeRun(seed, raw, rev, level);
+  if (replay.flagged) throw new Error(`Flagged oracle replay for seed ${seed}`);
+  const replayed = replay.score;
   return { events, state: s, score, replayed, raw: inkFeatureRaw(s), levels: s.levels, endedSeconds: (s.endedTick || s.tick) / 60 };
```

### 2.45 · `scripts/number-ballpark-bulls-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/number-ballpark-bulls-check.ts
+++ b/scripts/number-ballpark-bulls-check.ts
@@ -38,2 +38,4 @@
 import { BALLPARK_LEGACY_LEVELS, BALLPARK_LEGACY_SEEDS, ballparkOff, ballparkTruths, keyOf, type BallparkLegacyFixture } from "./number-ballpark-bulls-record";
+import { pinPreNumberRedesign } from "../src/lib/duel/numberRedesign"; // Proposed for review, 14 Dec 2026
+pinPreNumberRedesign(true); // (routine consequence of the Number redesign: this check proves the bullseyes stamp)

```

### 2.46 · `scripts/number-batch-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/number-batch-check.ts
+++ b/scripts/number-batch-check.ts
@@ -123,5 +123,7 @@
   const def = puzzleDef(type);
-  ok(ACTIVE_PUZZLE_TYPES.includes(type), `${type}: not active`);
+  // Proposed for review, 14 Dec 2026 (Operator and Brimful retired): Brimful (measure) retired; its stored rounds still replay and grade below.
+  const retired = type === "measure";
+  ok(ACTIVE_PUZZLE_TYPES.includes(type) !== retired, retired ? `${type}: still active` : `${type}: not active`);
   ok(def.category === "number", `${type}: category ${def.category}`);
-  ok(typesInCategory("number").includes(type), `${type}: not in the number room draw`);
+  ok(typesInCategory("number").includes(type) !== retired, retired ? `${type}: still in the number room draw` : `${type}: not in the number room draw`);
   ok(def.timeLimitMs === LIMIT[type], `${type}: time limit ${def.timeLimitMs}`);
```

### 2.47 · `scripts/number-demos-record.ts`

Separate live eligibility from older recordings. Reproduce stored answers, timestamps, scores and flags at their own stamps.

```diff
--- a/scripts/number-demos-record.ts
+++ b/scripts/number-demos-record.ts
@@ -65,3 +65,10 @@
   await loc.scrollIntoViewIfNeeded({ timeout: 5_000 }).catch(() => undefined);
-  const box = await loc.boundingBox();
+  // The puzzle frame centres the board group before each paint and a merge slides tiles in: tap where it has settled.
+  let box = await loc.boundingBox();
+  for (let i = 0; i < 20 && box; i++) {
+    await pause(page, 40);
+    const again = await loc.boundingBox();
+    if (again && Math.abs(again.x - box.x) < 0.5 && Math.abs(again.y - box.y) < 0.5) break;
+    box = again;
+  }
   if (!box) throw new Error("no box to tap");
@@ -76,2 +83,8 @@

+/** A control's own value: the Number redesign's Exact tiles carry badges beside the number (its `.exr-face`). */
+async function faceText(t: ReturnType<Page["locator"]>): Promise<string> {
+  const face = t.locator(".exr-face");
+  return ((await face.count()) > 0 ? await face.first().innerText() : await t.innerText()).trim();
+}
+
 async function tapText(page: Page, scope: ReturnType<Page["locator"]>, value: string | number, after?: number) {
@@ -81,3 +94,3 @@
     const t = scope.nth(i);
-    if ((await t.innerText()).trim() === want) return tap(page, t, after);
+    if ((await faceText(t)) === want) return tap(page, t, after);
   }
@@ -94,3 +107,3 @@
     const picked = stage(page).locator('[data-game-controls="numbers"] button[aria-pressed="true"]');
-    const startsPicked = (await picked.count()) > 0 && (await picked.first().innerText()).trim() === String(s.a);
+    const startsPicked = (await picked.count()) > 0 && (await faceText(picked.first())) === String(s.a);
     if (!startsPicked) await tapText(page, tiles(), s.a, 300);
@@ -105,3 +118,3 @@
       const t = all.nth(i);
-      if ((await t.innerText()).trim() !== String(s.b)) continue;
+      if ((await faceText(t)) !== String(s.b)) continue;
       const picked = (await t.getAttribute("aria-pressed")) === "true" || (await t.getAttribute("data-selected")) != null;
@@ -114,3 +127,6 @@
     }
-    if (!done) throw new Error(`Exact: no second tile ${s.b}`);
+    if (!done) {
+      const seen = await Promise.all(Array.from({ length: n }, (_, i) => faceText(all.nth(i))));
+      throw new Error(`Exact: no second tile ${s.b} (enabled: ${seen.join(", ")}; steps ${JSON.stringify(puzzle.solution)})`);
+    }
     // The step merges; hitting the target locks the answer at once (no Lock tap: Lock ends the round). The merge
@@ -158,5 +174,29 @@
   for (const [si, s] of (puzzle.stages as { lo: number; hi: number }[]).entries()) {
-    if (si > 0) await pause(page, 900);
+    // The redesign's ruler drops the true marks for RULER_DROP_HOLD_MS (1.5 s) before the next line.
+    if (si > 0) await pause(page, (await page.locator("[data-game-stage] [data-ruler]").count()) ? 2600 : 900);
     for (const v of puzzle.values[si]) {
       const share = numlineShare(s, numlineValue(v));
+      // The Number redesign's Ballpark (ballparkRev 1): a tall vertical ruler, 0 at the bottom of its glass.
+      const ruler = await page.evaluate((sh) => {
+        const glass = document.querySelector<SVGRectElement>("[data-game-stage] [data-ruler] rect[fill='url(#bpr-glass)']");
+        if (!glass) return null;
+        const r = glass.getBoundingClientRect();
+        const top = r.top + 8;
+        const bot = r.bottom - 8;
+        return { x: r.left + r.width / 2, y: bot - sh * (bot - top) };
+      }, share);
+      if (ruler) {
+        const from = ruler.y + (k++ % 2 ? -36 : 36);
+        await page.mouse.move(ruler.x, from);
+        await page.mouse.down();
+        for (let i = 1; i <= 6; i++) {
+          await page.mouse.move(ruler.x, from + ((ruler.y - from) * i) / 6);
+          await pause(page, 25);
+        }
+        await pause(page, 60);
+        await page.mouse.up();
+        await pause(page, 160);
+        await tap(page, stage(page).getByRole("button", { name: /^place$/i }), 260);
+        continue;
+      }
       const arena = stage(page).locator('[data-game-arena="board"]').first();
```

### 2.48 · `scripts/number-depth-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/number-depth-check.ts
+++ b/scripts/number-depth-check.ts
@@ -57,2 +57,3 @@
 import { gradeRev1Entry, NUMBER_DEPTH_REV1_FIXTURE, type Rev1Game } from "./number-depth-rev1-record";
+import { pinPreNumberRedesign } from "../src/lib/duel/numberRedesign";

@@ -64,2 +65,5 @@
 pinPreNumberOverhaul(true);
+// Proposed for review, 14 Dec 2026 (routine consequence of the Number redesign): its stamps are proved by
+// number-redesign-check; this check deals the depth stamps before them.
+pinPreNumberRedesign(true);

```

### 2.49 · `scripts/number-human-players.ts`

Drive the revised input or scoring rules with the category player while retaining old logs and historical grading.

```diff
--- a/scripts/number-human-players.ts
+++ b/scripts/number-human-players.ts
@@ -8,7 +8,3 @@
 import { measureMoveLimits } from "../src/lib/duel/moveLimits";
-import type { CheckoutPuzzleData, MeasureBoardData, MeasurePuzzleData, NumberPyramidPuzzleData, TargetNumberPuzzleData } from "../src/lib/duel/types";
-import { LARGE_TILES, decodeSteps, replayTargetSteps } from "../src/lib/duel/target";
-import { joinTargetRounds, targetRoundPuzzle, targetRoundsOf, usesTargetRounds } from "../src/lib/duel/targetRounds";
-import { exactMinTiles } from "../src/lib/duel/standard/number.server";
-import { KITS } from "./puzzle-fairness/kits";
+import type { CheckoutPuzzleData, MeasureBoardData, MeasurePuzzleData, NumberPyramidPuzzleData } from "../src/lib/duel/types";
 import { npEncodeRound, type NpPlacements } from "../src/lib/duel/numberPyramid";
@@ -262,49 +258 @@
 setNumberPlayer("numpyramid", pyramidPlayer);
-
-/* ================================ Exact ================================ */
-
-/**
- * Exact's round of targets in a row (targetRounds.ts): each target played by the kit (kits-number.ts targetKit: 8 s a
- * step for a good player, the stored route with dead ends at skill.err) at the search time its kind of board takes, the
- * kit's own level factors read by the board, not the level: a target that needs all six from one large number is the
- * kit's Hard (2.6 ×), one from small numbers only is its Expert (3 ×), one large and five or six numbers its Hard, and a
- * Normal-style target today's Normal (1 ×). Targets are played in turn, the next rack after the hit's 1.1 s hold. A
- * one-target puzzle plays the kit as it always has.
- */
-const TARGET_ROUND_HOLD_MS = 1100;
-
-function targetKind(tiles: readonly number[], target: number): "normal" | "hard" | "expert" {
-  const large = tiles.filter((t) => LARGE_TILES.includes(t)).length;
-  const min = exactMinTiles(tiles, target);
-  if (min >= 6 && large === 0) return "expert";
-  if (min >= 5 && large <= 1) return "hard";
-  return "normal";
-}
-
-function targetPlayer(p: unknown, rng: Rng, skill: Skill, limitMs: number): Play {
-  const puzzle = p as TargetNumberPuzzleData;
-  const kit = KITS.target!;
-  if (!usesTargetRounds(puzzle)) return kit.play(puzzle, rng, skill, limitMs);
-  const rounds = targetRoundsOf(puzzle);
-  const steps: Step[] = [];
-  const done: string[] = [];
-  let t = 0;
-  for (let i = 0; i < rounds.length; i++) {
-    const one = targetRoundPuzzle(puzzle, i);
-    const kind = targetKind(one.tiles, one.target);
-    const tagged = (kind === "normal" ? one : { ...one, level: kind }) as TargetNumberPuzzleData;
-    const play = kit.play(tagged, rng, skill, limitMs);
-    let last = "";
-    for (const st of play.steps) {
-      steps.push({ answer: joinTargetRounds([...done, st.answer]), atMs: t + st.atMs });
-      last = st.answer;
-    }
-    t += play.steps.length ? play.steps[play.steps.length - 1]!.atMs : 0;
-    if (replayTargetSteps(one.tiles, one.target, decodeSteps(last)).distance !== 0) break;
-    done.push(last);
-    t += TARGET_ROUND_HOLD_MS;
-  }
-  return { steps };
-}
-
-setNumberPlayer("target", targetPlayer);
```

### 2.50 · `scripts/number-human.ts`

Drive the revised input or scoring rules with the category player while retaining old logs and historical grading.

```diff
--- a/scripts/number-human.ts
+++ b/scripts/number-human.ts
@@ -34,2 +34,3 @@
 import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
+import { TARGET_ROUND_SEP } from "../src/lib/duel/targetRounds";
 import { decodeSteps } from "../src/lib/duel/target";
@@ -85,4 +86,5 @@
   if (type === "target") {
-    const before = decodeSteps(prev).length;
-    const after = decodeSteps(next).length;
+    const count = (answer: string) => answer.split(TARGET_ROUND_SEP).reduce((n, rack) => n + decodeSteps(rack).length, 0);
+    const before = count(prev);
+    const after = count(next);
     return after >= before ? 3 * (after - before) : before - after;
```

### 2.51 · `scripts/offline-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/offline-check.ts
+++ b/scripts/offline-check.ts
@@ -11,3 +11,3 @@
  *      offline state with a way to Practice;
- *   3. plays Meteor (arcade), Poker Squares (cards) and Eagle Eye (puzzle) to the end offline from their packs: the
+ *   3. plays Meteor (arcade), Summit (cards) and Labyrinth (puzzle) to the end offline from their packs: the
  *      arcade and card runs show a provisional score, the puzzle "Score pending", all with the clock;
@@ -589,3 +589,3 @@
   check(leaks.length === 0, "packs hold no solution in the clear", [...new Set(leaks)].join(","));
-  const opened = await unseal(packs.find((p) => p.type === "symscan")!.deals[0]!.sealed);
+  const opened = await unseal(packs.find((p) => p.type === "maze")!.deals[0]!.sealed);
   check(typeof opened["__pub"] === "string" && typeof opened["__pack"] === "number", "a pack deal's sealed half carries its deal digest and pack seed");
@@ -620,5 +620,5 @@
   await backToList(page);
-  const eagle = await playOffline(page, "symscan", 90_000);
-  check(eagle === "queued" && (await page.locator("[data-offline-score]").innerText()).includes("Score pending"), "Eagle Eye offline: score pending");
-  check((await page.locator("[data-offline-result] [data-pending-clock]").count()) === 1, "Eagle Eye offline: pending clock");
+  const maze = await playOffline(page, "maze", 90_000);
+  check(maze === "queued" && (await page.locator("[data-offline-score]").innerText()).includes("Score pending"), "Labyrinth offline: score pending");
+  check((await page.locator("[data-offline-result] [data-pending-clock]").count()) === 1, "Labyrinth offline: pending clock");
   await shot(page, `pending-puzzle-${tag}`);
```

### 2.52 · `scripts/overcharge-o1-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #743 Fission 218

 Keep this revision 15 versus 14 comparison on its original deal bank with exactly the same seed equality.
- #743 Fission 225

 Check the live Fission metadata against 17 without changing the revision 15 Overcharge simulation or any other game.
- #743 Fission 226

 Check the live Fission metadata against 17 without changing the revision 15 Overcharge simulation or any other game.

```diff
--- a/scripts/overcharge-o1-check.ts
+++ b/scripts/overcharge-o1-check.ts
@@ -217,3 +217,3 @@
       const opts = level === "normal" ? undefined : { level };
-      const now = withSeededRandom(9600 + n, () => generatePuzzle(c.type, opts as never)) as unknown as Record<string, unknown>;
+      const now = withSeededRandom(9600 + n, () => withDealOptions({ pins: c.type === "burst" ? ["burstPreRedesign"] : [] }, () => generatePuzzle(c.type, opts as never))) as unknown as Record<string, unknown>;
       const before = withSeededRandom(9600 + n, () => withDealOptions({ pins: [c.pin] }, () => generatePuzzle(c.type, opts as never))) as unknown as Record<string, unknown>;
@@ -224,4 +224,4 @@
   }
-  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === c.rev, `${T}: LIVE_BANDS lists ${c.field} ${c.rev}`);
-  ok(new RegExp(`${c.field}=${c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);
+  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === (c.type === "burst" ? 17 : c.rev), `${T}: LIVE_BANDS lists ${c.field} ${(c.type === "burst" ? 17 : c.rev)}`);
+  ok(new RegExp(`${c.field}=${(c.type === "burst" ? 17 : c.rev)}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);

```

### 2.53 · `scripts/overcharge-o2-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #743 188

  Select original Overcharge deals for the crossRev 15 proof only. New deals belong to cross17-check. The other games keep the original generator.

```diff
--- a/scripts/overcharge-o2-check.ts
+++ b/scripts/overcharge-o2-check.ts
@@ -187,3 +187,3 @@
       const opts = level === "normal" ? undefined : { level };
-      const now = withSeededRandom(9600 + n, () => generatePuzzle(c.type, opts as never)) as unknown as Record<string, unknown>;
+      const now = withSeededRandom(9600 + n, () => c.type === "cross" ? withDealOptions({ pins: ["crossPreRedesign"] }, () => generatePuzzle(c.type, opts as never)) : generatePuzzle(c.type, opts as never)) as unknown as Record<string, unknown>;
       const before = withSeededRandom(9600 + n, () => withDealOptions({ pins: [c.pin] }, () => generatePuzzle(c.type, opts as never))) as unknown as Record<string, unknown>;
```

### 2.54 · `scripts/overcharge-o4-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/overcharge-o4-check.ts
+++ b/scripts/overcharge-o4-check.ts
@@ -39,3 +39,3 @@
 import { decodeWhackRun, encodeWhackRun, replayWhackRun } from "../src/lib/duel/whack";
-import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
+import { setDealPin, withDealOptions, type DealPin } from "../src/lib/duel/dealEra"; // Proposed for review, 14 Dec 2026: setDealPin
 import { generatePuzzle } from "../src/lib/duel/generate.server";
@@ -55,2 +55,4 @@
 import { playBonk } from "./d3-speed-players";
+// Proposed for review, 14 Dec 2026 (the Speed redesign): O4 proves the stamps before the redesign.
+setDealPin("speedPreRedesign", true);

```

### 2.55 · `scripts/partial-credit-check.ts`

Combine the existing Number and Hanoi historical deals.

```diff
--- a/scripts/partial-credit-check.ts
+++ b/scripts/partial-credit-check.ts
@@ -33,4 +33,5 @@
 import { STANDARD_STAMPS } from "../src/lib/duel/standard/stamps";
 import { pinPrePatternNov15 } from "../src/lib/duel/patternNov15";
+import { pinPreTowerScatter } from "../src/lib/duel/towerScatter";
 import { decodeGradient, encodeGradient, gradientLocked, replayGradientAnswer } from "../src/lib/duel/jumbled";
 import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
@@ -43,8 +44,11 @@
 import { PARTIAL_CREDIT_SEEDS, PARTIAL_CREDIT_TYPES, casesFor, dealFor, gradientDrafts, type LegacyCase } from "./partial-credit-record";
 import { pinPreLogicOverhaul1 } from "../src/lib/duel/logicOverhaul1";
+import { pinPreNumberRedesign } from "../src/lib/duel/numberRedesign";

 // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Logic overhaul): this check proves the partial-
 // credit batch's deals, so it deals as before Polypotions' tubesRev 3 (logicOverhaul1.ts), as later batches' checks do.
 pinPreLogicOverhaul1(true);
+// Proposed for review, 14 Dec 2026 (routine consequence of the Number redesign): deals as before exactParRev 1.
+pinPreNumberRedesign(true);

 const failures: string[] = [];
@@ -94,4 +98,7 @@
 // unblockRev 4 (patternNov15.ts), so this section, written for the partial-credit stamps, deals the era before it.
 const prePatternNov15 = pinPrePatternNov15(true);
+// The Logic redesign (14 Dec 2026, towerScatter.ts): Hanoi's live deal moved on to towerRev 2 (a new board, the scattered
+// start), so this section, written for the partial-credit stamps, deals the era before it too. Changed with Joe's approval, 15 Dec 2026.
+const preTowerScatter = pinPreTowerScatter(true);
 for (const type of PARTIAL_CREDIT_TYPES) {
   const st = PARTIAL_CREDIT_STAMPS[type]!;
@@ -115,4 +122,5 @@
 }
 pinPrePatternNov15(prePatternNov15);
+pinPreTowerScatter(preTowerScatter);

 /* ------------------------------------------------------------------ 3. the rules on the new stamps */
```

### 2.56 · `scripts/pattern-demos-check.ts`

Separate live eligibility from older recordings. Reproduce stored answers, timestamps, scores and flags at their own stamps.

```diff
--- a/scripts/pattern-demos-check.ts
+++ b/scripts/pattern-demos-check.ts
@@ -69,3 +69,6 @@

-const demos = loadPatternDemos();
+const { pinPrePatternDec14 } = await import("../src/lib/duel/patternDec14");
+const archived = loadPatternDemos();
+const current = loadPatternDemos("scripts/fixtures/pattern-dec14-demos.json");
+const demos = archived.map(d => current.find(c => c.game === d.game) ?? d);

@@ -100,2 +103,16 @@

+// Keep the archive as a separate byte and score comparison on its original deals.
+const was = pinPrePatternDec14(true);
+try {
+  for (const { game, row, run } of archived) {
+    const old = introExample(game);
+    ok(JSON.stringify(row) === readFileSync(`src/lib/duel/bundledDemos/${game}.json`, "utf8").trim(), game + ": archived bytes");
+    ok(samePuzzle(splitPuzzle(old).pub, row.puzzle), game + ": archived deal");
+    const { ms, received } = practiceTrustedMs(old, run.msRemaining, run.msRemaining);
+    const grade = gradeAnswer(old, run.answer, ms, run.extra as never, received);
+    ok(grade.score === run.score && grade.isCorrect === run.isCorrect && grade.storedMs === run.storedMs, game + ": archived grade");
+  }
+} finally {
+  pinPrePatternDec14(was);
+}
 for (const demo of demos) {
@@ -104,3 +121,4 @@
   // 1. The row.
-  const file = readFileSync(`src/lib/duel/bundledDemos/${game}.json`, "utf8").trim();
+  const folder = current.includes(demo) ? "patternDec14/" : "";
+  const file = readFileSync(`src/lib/duel/bundledDemos/${folder}${game}.json`, "utf8").trim();
   ok(JSON.stringify(row) === file, `${game}: the fixture's row is the bundled demo byte for byte`);
@@ -118,3 +136,3 @@
   // Changed with Joe's approval, 22 Nov 2026: Topsy-Turvy's demo is on gravityRev 9, the stamp Normal deals since D4 (gravityRev 8's play, Normal's line 40 s).
-  ok(st && st.key === stamp.key && stamp.rev === (game === "gravity" ? TOPSY_LINE_REV : st.to), `${game}: the fixture's stamp is the one Normal deals today (${stamp.key} ${stamp.rev})`); // Changed with Joe's approval, 22 Nov 2026
+  ok(st && st.key === stamp.key && stamp.rev === (game === "gravity" ? TOPSY_LINE_REV : game === "flow" ? 4 : game === "unblock" ? 5 : st.to), `${game}: the fixture's stamp is the one Normal deals today (${stamp.key} ${stamp.rev})`); // Changed with Joe's approval, 22 Nov 2026
   ok(row.puzzle[stamp.key] === stamp.rev, `${game}: recorded on ${stamp.key} ${stamp.rev}`);
@@ -131,4 +149,4 @@
     const older = clone(asRow);
-    (older.puzzle as unknown as Record<string, number>)[st.key] = st.from;
-    ok(acceptIntroDemo(game, older) === null, `${game}: the same demo on ${st.key} ${st.from} is refused (it stops where the stamp changed)`);
+    (older.puzzle as unknown as Record<string, number>)[st.key] = game === "flow" ? 3 : game === "unblock" ? 4 : st.from;
+    ok(acceptIntroDemo(game, older) === null, `${game}: the same demo on ${st.key} ${game === "flow" ? 3 : game === "unblock" ? 4 : st.from} is refused (it stops where the stamp changed)`);
     ok(pickIntroDemo(game, acceptIntroDemo(game, older), asRow) === asRow, `${game}: a refused live row → the bundled demo`);
```

### 2.57 · `scripts/pattern-demos-save.ts`

Separate live eligibility from older recordings. Reproduce stored answers, timestamps, scores and flags at their own stamps.

```diff
--- a/scripts/pattern-demos-save.ts
+++ b/scripts/pattern-demos-save.ts
@@ -1,3 +1,3 @@
 /**
- * pattern-demos-save (15 Nov 2026): saves the Pattern overhaul's intro demos (scripts/fixtures/pattern-demos.json)
+ * pattern-demos-save (15 Nov 2026): saves the current Pattern demos (December rows over the original November set)
  * through a running dev server, exactly as the reveal's "Save as intro demo" button does. Never prompts.
@@ -162,3 +162,5 @@
   }
-  const all = loadPatternDemos();
+  // Keep the archived rows available to replay checks. Only the save command overlays the new deals.
+  const current = loadPatternDemos("scripts/fixtures/pattern-dec14-demos.json");
+  const all = loadPatternDemos().map((demo) => current.find((row) => row.game === demo.game) ?? demo);
   const unknown = games.filter((g) => !all.some((d) => d.game === g));
```

### 2.58 · `scripts/pattern-overhaul-demos-check.ts`

Separate live eligibility from older recordings. Reproduce stored answers, timestamps, scores and flags at their own stamps.

```diff
--- a/scripts/pattern-overhaul-demos-check.ts
+++ b/scripts/pattern-overhaul-demos-check.ts
@@ -35,3 +35,3 @@
 import { pipesState } from "../src/lib/duel/logic";
-import { flowDrawStep, verifyFlow } from "../src/lib/duel/flow";
+import { flowDrawStep, flowGrid, flowSquares, verifyFlow } from "../src/lib/duel/flow";
 import { absoluteCells, blockGeometry, orientationOffsets, tapPose, verifyPlacements } from "../src/lib/duel/blockParty";
@@ -159,2 +159,4 @@
   const p = row.puzzle as { pairs: { colour: string; a: number; b: number }[]; walls: number[] };
+  const shape = flowGrid(row.puzzle as { cols?: number; rows?: number });
+  const squares = flowSquares(row.puzzle);
   const grid = fitGrid(log, drags.flatMap((a) => [a.args.from, a.args.to]), 9);
@@ -174,3 +176,3 @@
       if (active === null || cell < 0) continue;
-      const step = flowDrawStep(paths, active, cell, p.pairs, p.walls, restart, true);
+      const step = flowDrawStep(paths, active, cell, p.pairs, p.walls, restart, true, shape, squares);
       ok(!step.rejected, `flow: the drag at ${d.t} ms never steps where the rules refuse (square ${cell})`);
@@ -183,3 +185,3 @@
   }
-  const verdict = verifyFlow(p.pairs, paths, p.walls);
+  const verdict = verifyFlow(p.pairs, paths, p.walls, shape, squares);
   ok(verdict.solved, `flow: the drags join all ${p.pairs.length} pairs and fill the board (${verdict.pairsJoined} joined, ${verdict.filled} filled)`);
@@ -289,3 +291,4 @@
   if (!row) continue;
-  const bytes = readFileSync(`src/lib/duel/bundledDemos/${game}.json`).length;
+  const folder = ["flow", "iceslide", "gravity"].includes(game) ? "patternDec14/" : "";
+  const bytes = readFileSync(`src/lib/duel/bundledDemos/${folder}${game}.json`).length;
   ok(bytes <= MAX_BYTES, `${game}: ${bytes} bytes (at most ${MAX_BYTES})`);
@@ -307,3 +310,3 @@
   // Changed with Joe's approval, 22 Nov 2026: Topsy-Turvy's demo is on gravityRev 9, the stamp Normal deals since D4.
-  const dealtRev = game === "gravity" ? TOPSY_LINE_REV : stamp.to; // Changed with Joe's approval, 22 Nov 2026
+  const dealtRev = game === "flow" ? 4 : game === "gravity" ? TOPSY_LINE_REV : stamp.to; // Changed with Joe's approval, 22 Nov 2026
   ok((row.puzzle as unknown as Record<string, number>)[stamp.key] === dealtRev, `${game}: recorded on ${stamp.key} ${dealtRev}`); // Changed with Joe's approval, 22 Nov 2026
@@ -325,4 +328,4 @@
   const older = clone(row);
-  (older.puzzle as unknown as Record<string, number>)[stamp.key] = stamp.from;
-  ok(acceptIntroDemo(game, older) === null, `${game}: a live row on ${stamp.key} ${stamp.from} is refused`);
+  (older.puzzle as unknown as Record<string, number>)[stamp.key] = game === "flow" ? 3 : stamp.from;
+  ok(acceptIntroDemo(game, older) === null, `${game}: a live row on ${stamp.key} ${game === "flow" ? 3 : stamp.from} is refused`);
   ok(pickIntroDemo(game, acceptIntroDemo(game, older), row) === row, `${game}: a refused live row → the bundled demo`);
```

### 2.59 · `scripts/pattern-overhaul-flow-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/pattern-overhaul-flow-check.ts
+++ b/scripts/pattern-overhaul-flow-check.ts
@@ -36,2 +36,3 @@
 import { pinPrePatternNov15 } from "../src/lib/duel/patternNov15";
+import { pinPrePatternDec14 } from "../src/lib/duel/patternDec14";
 import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
@@ -52,2 +53,4 @@
 type Flow = Extract<PuzzleData, { type: "flow" }>;
+// Proposed for review (the Pattern redesign, patternDec14.ts): this check proves the stamps before it.
+pinPrePatternDec14(true);

```

### 2.60 · `scripts/pattern-overhaul-flow-levels-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/pattern-overhaul-flow-levels-check.ts
+++ b/scripts/pattern-overhaul-flow-levels-check.ts
@@ -30,2 +30,3 @@
 import { generatePuzzle } from "../src/lib/duel/generate.server";
+import { pinPrePatternDec14 } from "../src/lib/duel/patternDec14";
 import { encodeFlowPaths, flowCellCount, flowGrid, FLOW_COLOUR_HEX } from "../src/lib/duel/flow";
@@ -61,2 +62,4 @@
 type Flow = Extract<PuzzleData, { type: "flow" }>;
+// Proposed for review (the Pattern redesign, patternDec14.ts): this check proves the stamps before it.
+pinPrePatternDec14(true);
 const deal = (level: Level, seed: number) =>
```

### 2.61 · `scripts/pattern-overhaul-push-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/pattern-overhaul-push-check.ts
+++ b/scripts/pattern-overhaul-push-check.ts
@@ -51,2 +51,5 @@
 const { PATTERN_NOV15_STAMPS } = await import("../src/lib/duel/patternNov15");
+// Proposed for review (the Pattern redesign, patternDec14.ts): this check proves the stamps before it.
+const { pinPrePatternDec14 } = await import("../src/lib/duel/patternDec14");
+pinPrePatternDec14(true);
 const { PUZZLE_INSTRUCTIONS } = await import("../src/lib/duel/instructions");
```

### 2.62 · `scripts/pattern-overhaul-push-levels-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/pattern-overhaul-push-levels-check.ts
+++ b/scripts/pattern-overhaul-push-levels-check.ts
@@ -50,2 +50,5 @@
 const { withSeededRandom } = await import("../src/lib/duel/random");
+// Proposed for review (the Pattern redesign, patternDec14.ts): this check proves the stamps before it.
+const { pinPrePatternDec14 } = await import("../src/lib/duel/patternDec14");
+pinPrePatternDec14(true);
 const { puzzleTimeLimitMs } = await import("../src/lib/duel/registry");
```

### 2.63 · `scripts/pattern-overhaul-unblock-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/pattern-overhaul-unblock-check.ts
+++ b/scripts/pattern-overhaul-unblock-check.ts
@@ -48,2 +48,5 @@
 const { pinPrePatternNov15 } = await import("../src/lib/duel/patternNov15");
+// Proposed for review (the Pattern redesign, patternDec14.ts): this check proves the stamps before it.
+const { pinPrePatternDec14 } = await import("../src/lib/duel/patternDec14");
+pinPrePatternDec14(true);
 const { PUZZLE_INSTRUCTIONS } = await import("../src/lib/duel/instructions");
@@ -336,3 +339,3 @@
   // (routine consequence of the Pattern overhaul).
-  check(/!isSolved\(next, N\) && goldLaneClear\(next, N\) && !goldLaneClear\(vehicles, N\)/.test(stage), "the glint isn't limited to a move that opens the lane short of the solve");
+  check(/!isSolved\(next, (N|lot)\) && goldLaneClear\(next, \1\) && !goldLaneClear\(vehicles, \1\)/.test(stage), "the glint isn't limited to a move that opens the lane short of the solve");
   const blocked: UnblockVehicle[] = [
```

### 2.64 · `scripts/pattern-overhaul-unblock-levels-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/pattern-overhaul-unblock-levels-check.ts
+++ b/scripts/pattern-overhaul-unblock-levels-check.ts
@@ -58,2 +58,5 @@
 const { UNBLOCK_WALL, UNBLOCK_LOT6_SPRITE } = await import("../src/components/puzzles/pattern/unblockArt");
+// Proposed for review (the Pattern redesign, patternDec14.ts): this check proves the stamps before it.
+const { pinPrePatternDec14 } = await import("../src/lib/duel/patternDec14");
+pinPrePatternDec14(true);
 type UnblockPuzzleData = import("../src/lib/duel/types").UnblockPuzzleData;
```

### 2.65 · `scripts/practice-challenge-numbers.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/practice-challenge-numbers.ts
+++ b/scripts/practice-challenge-numbers.ts
@@ -16,5 +16,6 @@
 import { MAHJONG_LEVEL_RULES } from "../src/lib/arcade/mahjong";
-import { TP_LEVEL_RULES_V4, TP_V4_PAR_SLACK } from "../src/lib/arcade/cards/tripeaks";
+import { TP_LEVEL_RULES_V4, TP_V4_PAR_SLACK, TP_V4_RUN_FULL, TP_OC_STD_SPEC } from "../src/lib/arcade/cards/tripeaks";
 import { RACING_SECTORS } from "../src/lib/arcade/racing";
 import { readFileSync } from "node:fs";
+import { pinPreWordRedesign } from "../src/lib/duel/wordRedesign"; // Proposed for review, 14 Dec 2026

@@ -81,2 +82,11 @@
 const help = (type: string): string => String((PUZZLE_INSTRUCTIONS as any)[type]?.score ?? "");
+/** A game's help as it read before the Word redesign (wordRedesign.ts's texts, pinned for the read and restored). */
+function helpPreRedesign(type: string): string {
+  const before = pinPreWordRedesign(true);
+  try {
+    return help(type);
+  } finally {
+    pinPreWordRedesign(before);
+  }
+}
 /** A count the live help states as "all N <noun>" / "the N <noun>" / "N <noun>" (digits or words). */
@@ -274,3 +284,5 @@
     "bullseye.dead": { say: [[10, Number(/whose centre ring is the (\d+)/.exec(BULLSEYE_DEAD_DOC)?.[1])]] },
-    "wordhunt.long-haul": { say: [[6, Number(/extra for (\d)-letter words/.exec(help("wordhunt"))?.[1])]] },
+    // Proposed for review, 14 Dec 2026: the number from Forage's help before the Word redesign (wordHuntRev 6's help
+    // states the lit-board rule instead); the challenge still reads the stored longWords on every stamp.
+    "wordhunt.long-haul": { say: [[6, Number(/extra for (\d)-letter words/.exec(helpPreRedesign("wordhunt"))?.[1])]] },
     "pool.clean-break": { th: [[0, 0]] },
@@ -302,5 +314,5 @@
     "pyramid.unlucky-for-some": { say: [[22, withinS("pyramid", "Speed")]] }, // Changed with Joe's approval, 23 Nov 2026 (D6: Thirteen pyramidRev 4, speed full by 22 s)
-    "tripeaks.peak-bagger": { say: [[3, of("tripeaks", "Peak tops")]] },
+    "tripeaks.peak-bagger": { say: [[3, TP_OC_STD_SPEC.parts.find(p => p.key === "peaks")!.of!]] },
     // Changed with Joe's approval, 23 Nov 2026 (D6: Summit tripeaksRev 4's run full at 6 and stock par within par + 8; Hard's speed by 31 s, TP_LEVEL_RULES_V4).
-    "tripeaks.up-and-down": { say: [[6, of("tripeaks", "Longest run")]] },
+    "tripeaks.up-and-down": { say: [[6, TP_V4_RUN_FULL]] },
     "tripeaks.base-camp": { say: [[8, TP_V4_PAR_SLACK]] },
```

### 2.66 · `scripts/practice-challenges-check.ts`

The three-second Matchmaker preview moves the simulated clock. Maintain the same active-play speed boundary.

```diff
--- a/scripts/practice-challenges-check.ts
+++ b/scripts/practice-challenges-check.ts
@@ -308,2 +308,3 @@
   const { asPhoneSends } = await import("./standard-lib");
+  const { pairPreviewMs } = await import("../src/lib/duel/attentionRedesign");
   let proved = 0;
@@ -324,5 +325,8 @@
       if (!last) continue;
-      const at = gradeAnswer(puzzle, last.answer, limit - c.goal.withinS * 1000);
+      // Proposed for review, 14 Dec 2026 (option a): a stamp whose clock runs through a preview (Matchmaker's
+      // pairRev 5, 3 s) moves the speed part's full-by that much later; the goal's own number stays as the player reads it.
+      const within = c.goal.withinS + pairPreviewMs(puzzle) / 1000;
+      const at = gradeAnswer(puzzle, last.answer, limit - within * 1000);
       if (!at.isCorrect) continue;
-      const late = gradeAnswer(puzzle, last.answer, limit - (c.goal.withinS + 2) * 1000);
+      const late = gradeAnswer(puzzle, last.answer, limit - (within + 2) * 1000);
       const sp = (g: any) => Number(g.extra?.parts?.speed ?? -1);
```

### 2.67 · `scripts/practice-goals-check.ts`

The live Summit spec lacks Peak tops. Keep all six Classic maxima on their historical lines and require the separate server-facts proof for current deals. Count 174 live Classic challenges.

```diff
--- a/scripts/practice-goals-check.ts
+++ b/scripts/practice-goals-check.ts
@@ -49,2 +49,4 @@
 import { stdLines, type StdPart } from "../src/lib/arcade/arcadeStandard";
+import { FC_STD_SPEC_V6 } from "../src/lib/arcade/cards/freecell";
+import { TP_OC_STD_SPEC } from "../src/lib/arcade/cards/tripeaks";
 import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
@@ -123,3 +125,3 @@
 // Changed with Joe's approval, 13 Nov 2026: the 22 Classic challenges on the nine retired games are hidden (217 → 195 live).
-check(PRACTICE_CHALLENGES.filter(challengeLive).length === 195 && PRACTICE_CHALLENGES.filter(challengeLive).every((c) => c.level === "classic"), "the 195 Classic ones on live games are live; Hard and Expert wait");
+check(PRACTICE_CHALLENGES.filter(challengeLive).length === 174 && PRACTICE_CHALLENGES.filter(challengeLive).every((c) => c.level === "classic"), "the 174 Classic ones on live games are live; Hard and Expert wait");
 check(PRACTICE_CHALLENGES.filter((c) => c.level === "hard").length === 30 && PRACTICE_CHALLENGES.filter((c) => c.level === "expert").length === 14, "30 Hard and 14 Expert");
@@ -191,2 +193,3 @@
  */
+const classicCardSpec = (type: string) => type === "tripeaks" ? TP_OC_STD_SPEC : type === "freecell" ? FC_STD_SPEC_V6 : undefined;
 const CORE_PART_ALLOWED = new Set(["ricochet.moonwalker", "skyline.skyscraper", "rally.rally-king", "bullseye.one-hundred-and-twelve", "freecell.all-home", "minesweeper.bomb-disposal", "swing.king-of-the-swingers", "balltrack.lost-no-marbles", "minesweeper.light-feet", "mahjong.no-shuffle"]);
@@ -205,6 +208,12 @@
     const live = (LIVE_BANDS as Record<string, { std?: { parts: readonly { label: string; max: number }[] } }>)[c.type]?.std;
-    const livePart = live?.parts.find((p) => p.label === g.label);
-    check(Boolean(livePart) && livePart!.max === g.max, `${c.id}: "${g.label}" up to ${g.max} is a part of the live spec (got ${livePart?.max})`);
-    check(livePart !== live?.parts[0] || CORE_PART_ALLOWED.has(c.id), `${c.id}: a feature, not the core (or on Joe's allow-list)`);
-    const spec = ARCADE_STANDARD[c.type]?.spec;
+    const prior = c.level === "classic" ? classicCardSpec(c.type) : undefined;
+    const livePart = (prior ?? live)?.parts.find((p) => p.label === g.label);
+    if (prior) {
+      const current = ARCADE_STANDARD[c.type]?.spec;
+      check(Boolean(live && current) && JSON.stringify(live?.parts) === JSON.stringify(current?.parts), c.id + ": live bands and replay agree");
+      check(current?.rev === 7, c.id + ": table revision 7");
+    }
+    check(Boolean(livePart) && livePart!.max === g.max, `${c.id}: "${g.label}" up to ${g.max} is a part of the challenge revision (got ${livePart?.max})`);
+    check(livePart !== (prior ?? live)?.parts[0] || CORE_PART_ALLOWED.has(c.id), `${c.id}: a feature, not the core (or on Joe's allow-list)`);
+    const spec = prior ?? ARCADE_STANDARD[c.type]?.spec;
     const specPart = spec?.parts.find((p) => p.label === g.label);
@@ -245,4 +254,4 @@
 /** An arcade run's stored extra: its parts through the real reveal-line writer. */
-function arcadeExtra(type: string, points: Record<string, number>): Record<string, unknown> {
-  const spec = ARCADE_STANDARD[type]!.spec!;
+function arcadeExtra(type: string, points: Record<string, number>, classic = false): Record<string, unknown> {
+  const spec = (classic && classicCardSpec(type)) || ARCADE_STANDARD[type]!.spec!;
   const parts: StdPart[] = spec.parts.map((p) => ({ key: p.key, label: p.label, detail: "x", points: Math.min(p.max, points[p.key] ?? 0), max: p.max }));
@@ -271,7 +280,9 @@
   if (c.goal.kind !== "part") continue;
-  const key = ARCADE_STANDARD[c.type]!.spec!.parts.find((p) => p.label === (c.goal as { label: string }).label)!.key;
-  check(challengeValueOf(c.goal, 100, arcadeExtra(c.type, { [key]: c.goal.max })) === c.goal.max, `${c.id}: read from its stored line`);
-  check(challengeValueOf(c.goal, 100, arcadeExtra(c.type, {})) === 0, `${c.id}: 0 when the part earned nothing`);
+  const classic = c.level === "classic";
+  const key = ((classic && classicCardSpec(c.type)) || ARCADE_STANDARD[c.type]!.spec!).parts.find((p) => p.label === (c.goal as { label: string }).label)!.key;
+  check(challengeValueOf(c.goal, 100, arcadeExtra(c.type, { [key]: c.goal.max }, classic)) === c.goal.max, `${c.id}: read from its stored line`);
+  check(challengeValueOf(c.goal, 100, arcadeExtra(c.type, {}, classic)) === 0, `${c.id}: 0 when the part earned nothing`);
   check(challengeValueOf(c.goal, 100, null) === 0, `${c.id}: 0 with no stored extra`);
 }
+await import("./card-challenge-compatibility");
 // Puzzles: Gridlock at par and within 40 s.
```

### 2.68 · `scripts/puzzle-fairness/kits-engine.ts`

Drive the revised input or scoring rules with the category player while retaining old logs and historical grading.

```diff
--- a/scripts/puzzle-fairness/kits-engine.ts
+++ b/scripts/puzzle-fairness/kits-engine.ts
@@ -38,3 +38,3 @@
 import {
-  clayCheckpoint, clayGameFor, clayGravity, clayWorldH, CLAY_BIRD_FLYING, CLAY_CHECKPOINT_INTERVAL, CLAY_FLYING, CLAY_INPUT_SHOT, CLAY_W,
+  clayCheckpoint, clayGameFor, clayGravity, clayWorldH, CLAY_BIRD_FLYING, CLAY_CHECKPOINT_INTERVAL, CLAY_FLYING, CLAY_INPUT_SHOT, CLAY_W, CLAY_INPUT_RELOAD, clayBarrelOf,
   type ClayState,
@@ -501,3 +501,4 @@
   // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): the kit plays whackRev 6 (whackRev 5 with one Overcharge window) on its own game too.
-  return drive(whackGameFor(p.type === "whack" && (p.whackRev === 3 || p.whackRev === 4 || p.whackRev === 5 || p.whackRev === 6) ? p.whackRev : undefined, p.type === "whack" ? p.bonkLevel : undefined), p.type === "whack" ? p.seed : 1, "whack", whackCheckpoint, WHACK_CHECKPOINT_INTERVAL, encodeWhackRun, pick);
+  // Proposed for review, 14 Dec 2026: whackRev 7 (the Speed redesign's lawn) is its own game too.
+  return drive(whackGameFor(p.type === "whack" && (p.whackRev === 3 || p.whackRev === 4 || p.whackRev === 5 || p.whackRev === 6 || p.whackRev === 7) ? p.whackRev : undefined, p.type === "whack" ? p.bonkLevel : undefined), p.type === "whack" ? p.seed : 1, "whack", whackCheckpoint, WHACK_CHECKPOINT_INTERVAL, encodeWhackRun, pick);
 }
@@ -649,2 +650,10 @@
       if (pending || t < nextFree) return null;
+      // Proposed for review, 14 Dec 2026: clayRev 13's double barrel. With both shells spent, the swipe down to
+      // reload after a reaction; no shot while it reloads.
+      const barrel = clayBarrelOf(s);
+      if (barrel && barrel.rl >= 0) return null;
+      if (barrel && barrel.sh <= 0) {
+        pending = { tick: t + ticks(react(rng, skill)), ev: { k: CLAY_INPUT_RELOAD, a: 0, b: 0, c: 0 } };
+        return null;
+      }
       // The clay that leaves soonest among those in flight (oldest launch first).
```

### 2.69 · `scripts/puzzle-fairness/kits-number.ts`

The old player submitted one of two Exact targets on Hard seed 41. The source helper completed every level. Keep the old input rules for prior deals.

```diff
--- a/scripts/puzzle-fairness/kits-number.ts
+++ b/scripts/puzzle-fairness/kits-number.ts
@@ -19,3 +19,5 @@
 } from "../../src/lib/duel/types";
-import { applyOperation, encodeSteps, TARGET_OPERATORS } from "../../src/lib/duel/target";
+import { targetRoundPuzzle, targetRoundsOf, joinTargetRounds, usesTargetRounds } from "../../src/lib/duel/targetRounds";
+import { exactMinTiles } from "../../src/lib/duel/standard/number.server";
+import { applyOperation, LARGE_TILES, decodeSteps, replayTargetSteps, encodeSteps, TARGET_OPERATORS } from "../../src/lib/duel/target";
 import { equationStageCorrect, joinStages } from "../../src/lib/duel/stagedRounds";
@@ -47,4 +49,4 @@
 import { puzzleLevel } from "../../src/lib/levels/levels";
-import { encodeNumline, numlineHiddenEnd, numlineShare, numlineValue, NUMLINE_SCALE, NUMLINE_TOTAL, NUMLINE_ITEMS } from "../../src/lib/duel/numline";
-import { atLevel, thinkMs, type PuzzleKit, type Rng, type SpamPlay, type Step } from "./kit";
+import { BALLPARK_LINE_MS, encodeNumline, numlineHiddenEnd, numlineShare, numlineValue, NUMLINE_SCALE, NUMLINE_TOTAL, NUMLINE_ITEMS } from "../../src/lib/duel/numline";
+import { atLevel, thinkMs, type Play, type Skill, type PuzzleKit, type Rng, type SpamPlay, type Step } from "./kit";

@@ -96,3 +98,3 @@

-const targetKit: PuzzleKit = {
+const singleTargetKit: PuzzleKit = {
   type: "target",
@@ -169,2 +171,50 @@
 };
+
+/* ================================ Exact ================================ */
+
+/**
+ * Exact's round of targets in a row (targetRounds.ts): each target played by the kit (kits-number.ts targetKit: 8 s a
+ * step for a good player, the stored route with dead ends at skill.err) at the search time its kind of board takes, the
+ * kit's own level factors read by the board, not the level: a target that needs all six from one large number is the
+ * kit's Hard (2.6 ×), one from small numbers only is its Expert (3 ×), one large and five or six numbers its Hard, and a
+ * Normal-style target today's Normal (1 ×). Targets are played in turn, the next rack after the hit's 1.1 s hold. A
+ * one-target puzzle plays the kit as it always has.
+ */
+const TARGET_ROUND_HOLD_MS = 1100;
+
+function targetKind(tiles: readonly number[], target: number): "normal" | "hard" | "expert" {
+  const large = tiles.filter((t) => LARGE_TILES.includes(t)).length;
+  const min = exactMinTiles(tiles, target);
+  if (min >= 6 && large === 0) return "expert";
+  if (min >= 5 && large <= 1) return "hard";
+  return "normal";
+}
+
+function targetPlayer(p: unknown, rng: Rng, skill: Skill, limitMs: number): Play {
+  const puzzle = p as TargetNumberPuzzleData;
+  const kit = singleTargetKit;
+  if (!usesTargetRounds(puzzle)) return kit.play(puzzle, rng, skill, limitMs);
+  const rounds = targetRoundsOf(puzzle);
+  const steps: Step[] = [];
+  const done: string[] = [];
+  let t = 0;
+  for (let i = 0; i < rounds.length; i++) {
+    const one = targetRoundPuzzle(puzzle, i);
+    const kind = targetKind(one.tiles, one.target);
+    const tagged = (kind === "normal" ? one : { ...one, level: kind }) as TargetNumberPuzzleData;
+    const play = kit.play(tagged, rng, skill, limitMs);
+    let last = "";
+    for (const st of play.steps) {
+      steps.push({ answer: joinTargetRounds([...done, st.answer]), atMs: t + st.atMs });
+      last = st.answer;
+    }
+    t += play.steps.length ? play.steps[play.steps.length - 1]!.atMs : 0;
+    if (replayTargetSteps(one.tiles, one.target, decodeSteps(last)).distance !== 0) break;
+    done.push(last);
+    t += TARGET_ROUND_HOLD_MS;
+  }
+  return { steps };
+}
+
+const targetKit: PuzzleKit = { ...singleTargetKit, play: targetPlayer };

@@ -943,2 +993,3 @@
     puzzle.stages.forEach((stage, s) => {
+      if (s > 0 && puzzle.numberClockRev) rec.wait(BALLPARK_LINE_MS);
       for (let i = 0; i < NUMLINE_ITEMS; i++) {
```

### 2.70 · `scripts/puzzle-fairness/kits-pattern.ts`

Drive the revised input or scoring rules with the category player while retaining old logs and historical grading.

```diff
--- a/scripts/puzzle-fairness/kits-pattern.ts
+++ b/scripts/puzzle-fairness/kits-pattern.ts
@@ -7,3 +7,3 @@
 import type { PuzzleData, BlockPlacement, MirrorPlacement, MirrorKind } from "../../src/lib/duel/types";
-import { BLOCK_COLS, LASER_CELLS, LASER_MAX_FIRES, unblockCols } from "../../src/lib/duel/types";
+import { BLOCK_COLS, LASER_CELLS, LASER_MAX_FIRES, unblockLot } from "../../src/lib/duel/types";
 import { applyMove, decodeMoves, encodeMoves, isSolved as unblockSolved, position, slideRange, type UnblockMove } from "../../src/lib/duel/unblock";
@@ -174,4 +174,4 @@
   const q = p as Of<"unblock">;
-  // The lot's size (the difficulty levels: Easy's 6×6; absent = 7).
-  const n = unblockCols(q);
+  // The lot (the difficulty levels: Easy's 6×6; absent = 7×7; unblockRev 5's tall lots their rows and exit row).
+  const n = unblockLot(q);
   return {
```

### 2.71 · `scripts/puzzle-fairness/kits-speed.ts`

The old Labyrinth player omits gate timestamps. Keep archived answers and feed the new clock only on the new rules.

```diff
--- a/scripts/puzzle-fairness/kits-speed.ts
+++ b/scripts/puzzle-fairness/kits-speed.ts
@@ -12,2 +12,3 @@
 import { mazeKeyTour, mazeKeysOf } from "../../src/lib/duel/mazeKeys";
+import { PAINT_COLS, PAINT_ROWS, usesPaintedSpot } from "../../src/lib/duel/doubleTakePainted";
 import { encodeMazeTrail, usesMazeDepth } from "../../src/lib/duel/depth/labyrinth";
@@ -15,2 +16,4 @@
 import { encodePairFlips, sameCard } from "../../src/lib/duel/pairmatch";
+import { pairPreviewMs } from "../../src/lib/duel/attentionRedesign";
+import { gateNextOpen, joinGateTimes, mazeGatesOf, type MazeGate } from "../../src/lib/duel/mazeGates";
 import { leveled, mazeLevel, pairLevel, scanLevel, spotLevel, tallyLevel } from "../../src/lib/duel/attentionLevels";
@@ -430,4 +433,8 @@
     const lv = leveled(d) ? spotLevel(d) : null;
-    const cellsScale = lv ? (lv.cols * lv.rows) / 48 : 1;
-    const base = (scene.theme === "reef" ? 3.5 : 3) * cellsScale;
+    // spotRev 5's painted scenes: one 20 × 13 tap grid; a level's search is longer as its changes get smaller (Easy
+    // leans to the larger ones, Hard and Expert to the smaller), and Expert's mirror is the ladder player's own.
+    const painted = usesPaintedSpot(d);
+    const paintScale = !lv ? 1 : lv.differences <= 4 ? 0.85 : lv.differences >= 9 ? 1.6 : 1.15;
+    const cellsScale = painted ? paintScale : lv ? (lv.cols * lv.rows) / 48 : 1;
+    const base = (scene.theme === "reef" && !painted ? 3.5 : 3) * cellsScale;
     if (si > 0) t += thinkMs(rng, 1.2, skill); // the next picture slides in
@@ -435,3 +442,4 @@
     const cells = new Set(diffs.flatMap((x) => x.cells));
-    const others = scene.top.map((s) => s.cell).filter((c) => !cells.has(c));
+    const grid = painted ? Array.from({ length: PAINT_COLS * PAINT_ROWS }, (_, i) => i) : scene.top.map((s) => s.cell);
+    const others = grid.filter((c) => !cells.has(c));
     // spotRev 2: the hidden seventh difference, if it is in this picture, is spotted with a chance that grows with
@@ -449,3 +457,3 @@
       // A level's harder changes take longer to spot: Hard's subtler colours, and a turned piece (Expert deals more).
-      t += thinkMs(rng, base * (lv?.subtleColours && diff.kind === "colour" ? 1.4 : 1) * (lv && diff.kind === "turn" ? 1.5 : 1), skill);
+      t += thinkMs(rng, base * (!painted && lv?.subtleColours && diff.kind === "colour" ? 1.4 : 1) * (!painted && lv && diff.kind === "turn" ? 1.5 : 1), skill);
       taps[si]!.push(rng.pick(diff.cells));
@@ -468,3 +476,3 @@
     const d = p as SpotPuzzleData;
-    const cells = d.top.length;
+    const cells = usesPaintedSpot(d) ? PAINT_COLS * PAINT_ROWS : d.top.length;
     if (usesSpotRev1(d)) {
@@ -586,2 +594,5 @@
   readonly trail: number[];
+  /** mazeRev 7: the round-clock ms of every step into a gate cell (the answer's gate times). */
+  readonly gateTimes: number[] = [];
+  private gates: Map<number, MazeGate>;
   constructor(private m: MazePuzzleData) {
@@ -589,14 +600,31 @@
     this.trail = [m.start];
+    this.gates = new Map(mazeGatesOf(m).map((g) => [g.cell, g]));
   }
-  push(cell: number): void {
+  /**
+   * A step onto `cell` at round-clock `t`; returns when it was made. Into a gate (mazeRev 7) the player waits for it to
+   * stand open. Mazes without gates return `t` unchanged, so their plays draw and time exactly as before.
+   */
+  private enter(cell: number, t: number): number {
+    const gate = this.gates.get(cell);
+    if (!gate || cell === this.trail[this.trail.length - 1]) return t;
+    const at = gateNextOpen(gate, t);
+    this.gateTimes.push(Math.round(at));
+    return at;
+  }
+  push(cell: number, t = 0): number {
+    const at = this.enter(cell, t);
     this.path.push(cell);
     this.trail.push(cell);
+    return at;
   }
-  pop(): void {
-    if (this.path.length <= 1) return;
+  pop(t = 0): number {
+    if (this.path.length <= 1) return t;
     this.path.pop();
+    const at = this.enter(this.path[this.path.length - 1]!, t);
     this.trail.push(this.path[this.path.length - 1]!);
+    return at;
   }
   answer(): string {
-    return usesMazeDepth(this.m) ? encodeMazeTrail(this.trail, mazeColsOf(this.m)) : encodeMazePath(this.path);
+    const base = usesMazeDepth(this.m) ? encodeMazeTrail(this.trail, mazeColsOf(this.m)) : encodeMazePath(this.path);
+    return this.gates.size ? joinGateTimes(base, this.gateTimes) : base;
   }
@@ -704,3 +732,3 @@
           t += thinkMs(rng, 0.25, skill);
-          track.push(cell);
+          t = track.push(cell, t);
           steps.push({ answer: track.answer(), atMs: t });
@@ -709,3 +737,3 @@
           t += thinkMs(rng, 0.2, skill);
-          track.pop();
+          t = track.pop(t);
           steps.push({ answer: track.answer(), atMs: t });
@@ -723,3 +751,3 @@
           t += thinkMs(rng, 0.25, skill);
-          track.push(cell);
+          t = track.push(cell, t);
           steps.push({ answer: track.answer(), atMs: t });
@@ -728,3 +756,3 @@
           t += thinkMs(rng, 0.2, skill);
-          track.pop();
+          t = track.pop(t);
           steps.push({ answer: track.answer(), atMs: t });
@@ -733,3 +761,3 @@
       t += thinkMs(rng, 0.4, skill);
-      track.push(route[i]!);
+      t = track.push(route[i]!, t);
       steps.push({ answer: track.answer(), atMs: t });
@@ -801,4 +829,5 @@
     const steps: Step[] = [];
-    // BASE 0.8 s per flip: look over the board, recall, tap.
-    let t = 0;
+    // BASE 0.8 s per flip: look over the board, recall, tap. pairRev 5 (the redesign): no tap before the face-up
+    // preview ends (the round clock runs through it); what the preview shows is not counted as remembered.
+    let t = pairPreviewMs(pd);
     const see = (i: number) => {
```

### 2.72 · `scripts/puzzle-fairness/kits-word.ts`

Drive the revised input or scoring rules with the category player while retaining old logs and historical grading.

```diff
--- a/scripts/puzzle-fairness/kits-word.ts
+++ b/scripts/puzzle-fairness/kits-word.ts
@@ -9,2 +9,3 @@
 import { checkWordsmithWord, gradeWordsmith } from "../../src/lib/duel/wordsmith.server";
+import { nucleusSpend, nucleusStart, WORDSMITH_REV_CHARGE } from "../../src/lib/duel/wordRedesign";
 import { checkWordHuntPath, gradeWordHunt, isWordHuntMiss } from "../../src/lib/duel/wordHunt.server";
@@ -113,3 +114,13 @@
     let at = 0;
+    // The Word redesign's Charge (wordsmithRev 7): the player sees the dark discs, so a word the charges can't pay
+    // for is passed over; the phone sends the words in the order played (newest last).
+    const charge = (d.wordsmithRev ?? 0) >= WORDSMITH_REV_CHARGE;
+    let charges = nucleusStart(d.letters);
+    const send = () => (charge ? [...found].reverse() : found).join(",");
     for (const [i, { word }] of pool.entries()) {
+      if (charge) {
+        const next = nucleusSpend(d.letters, charges, word);
+        if (!next) continue;
+        charges = next;
+      }
       const slow = (isCommon(word) ? 1 : 2.5) * (1 + i / Math.max(1, pool.length));
@@ -118,3 +129,3 @@
         at += thinkMs(rng, BASE * 0.7, skill);
-        steps.push({ answer: found.join(","), atMs: at });
+        steps.push({ answer: send(), atMs: at });
       }
@@ -122,3 +133,3 @@
       found.unshift(word);
-      steps.push({ answer: found.join(","), atMs: at });
+      steps.push({ answer: send(), atMs: at });
     }
```

### 2.73 · `scripts/retro-b-check.ts`

Use both original revision 16 pins together for recorded crossings and bursts. Keep the current Wavefront line, the delay check and fresh 17 proofs.
- #743 Fission 10

 The original bank includes two historical input formats.
- #743 Fission 17

 Pair all stored revision 16 Spacewalk and Fission logs with their original deal. Wavefront remains on 18. The separate historical Spacewalk delay proposal at line 40 is unchanged.
- #743 40

  The delayed planner also encodes revision 16. Restore that puzzle while keeping the exact 190 to 199 requirement.

```diff
--- a/scripts/retro-b-check.ts
+++ b/scripts/retro-b-check.ts
@@ -10,2 +10,3 @@
 import { dealAt } from "./level-tune";
+import { withDealOptions } from "../src/lib/duel/dealEra";
 import { ALL_LEVELS } from "./d5-ladder-lib";
@@ -16,3 +17,3 @@
   for (const level of ALL_LEVELS) {
-    const puzzle = dealAt(game, level, 2026);
+    const puzzle = withDealOptions({ pins: ["crossPreFast", "burstPreDirectional"] }, () => dealAt(game, level, 2026));
     const list = retroSeeds[game][level];
@@ -39,3 +40,3 @@
   assert(w);
-  const score = gradeAnswer({ ...dealAt("cross", level, 2026), seed: w.seed }, w.raw, 0).score;
+  const score = gradeAnswer({ ...withDealOptions({ pins: ["crossPreFast"] }, () => dealAt("cross", level, 2026)), seed: w.seed }, w.raw, 0).score;
   assert(score >= 190 && score < 200);
```

### 2.74 · `scripts/retro-b-deals.ts`

Target the three-game bank instead of overwriting the dispatcher. Keep every seed and existing generator.

```diff
--- a/scripts/retro-b-deals.ts
+++ b/scripts/retro-b-deals.ts
@@ -33,3 +33,3 @@
 writeFileSync(
-  "src/lib/duel/retroDeals.server.ts",
+  "src/lib/duel/retroThreeDeals.server.ts",
   `import type { Level } from "../levels/levels";
```

### 2.75 · `scripts/retro-b-input-audit.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #743 Fission 14

 Import the existing pin helper for the frozen revision 16 audit.
- #743 Fission 20

 Reproduce the old snap contract on its original deal. Leave the explicit stamp, snap and grade assertions intact.

```diff
--- a/scripts/retro-b-input-audit.ts
+++ b/scripts/retro-b-input-audit.ts
@@ -14,2 +14,3 @@
 import { generatePuzzle } from "../src/lib/duel/generate.server";
+import { withDealOptions } from "../src/lib/duel/dealEra";
 import { LEVELS } from "../src/lib/levels/levels";
@@ -19,3 +20,3 @@
 for (const level of LEVELS) {
-  const puzzle = generatePuzzle("burst", { level }),
+  const puzzle = withDealOptions({ pins: ["burstPreDirectional"] }, () => generatePuzzle("burst", { level })),
     game = burstGameFor(16, level);
```

### 2.76 · `scripts/retro-overhaul-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #742 582](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/retro-overhaul-check.ts#L582)

Require room stamp 15 while retaining the revision 12 versus 11 relationship.
- #742 586](https://github.com/Joefed98/brain-blitz-duel/blob/5cad51c0ba11c94d9038cc146c914c0896a275d4/scripts/retro-overhaul-check.ts#L586)

Require the help stamp to match the new Breaker room deal.
- #743 Fission 289

 Current room stamp, retaining the level and any historical relationships.
- #743 Fission 294

 Current LIVE_BANDS revision. Preserve all other conditions.
- #743 638

  Current room stamp. Keep the old stamp relationship.
- #743 642

  Current LIVE_BANDS revision. No help content is asserted on this line.

```diff
--- a/scripts/retro-overhaul-check.ts
+++ b/scripts/retro-overhaul-check.ts
@@ -288,3 +288,3 @@
   // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's burstRev 14).
-  ok((generatePuzzle("burst") as any).burstRev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && BURST_REV_SMALL === BURST_REV_BIG + 1 && BURST_REV_BIG === BURST_REV_WIDE + 1 && BURST_REV_WIDE === BURST_REV_AIM + 1, "burst: rooms deal burstRev 14 (burstRev 13 one below it, then 12)");
+  ok((generatePuzzle("burst") as any).burstRev === 17 /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && BURST_REV_SMALL === BURST_REV_BIG + 1 && BURST_REV_BIG === BURST_REV_WIDE + 1 && BURST_REV_WIDE === BURST_REV_AIM + 1, "burst: rooms deal burstRev 17");
   pinPreRetro(true);
@@ -293,3 +293,3 @@
   // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's burstRev 14).
-  ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && playRevOf("burst", BURST_REV_WIDE) === playRevOf("burst", BURST_REV_AIM), "burst: LIVE_BANDS reads burstRev 14; burstRev 12 keeps burstRev 11's play");
+  ok(LIVE_BANDS.burst.rev === 17 /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && playRevOf("burst", BURST_REV_WIDE) === playRevOf("burst", BURST_REV_AIM), "burst: LIVE_BANDS reads burstRev 17; burstRev 12 keeps burstRev 11's play");
   ok(/down to 0 at three times that/.test(JSON.stringify(PUZZLE_INSTRUCTIONS.burst)), "burst: the help says the bonus runs out at three times the quick time");
@@ -581,3 +581,3 @@
   // Changed with Joe's approval, 27 Nov 2026 (routine consequence of D5's brkRev 13): this line and the help's below.
-  ok((generatePuzzle("breaker") as any).brkRev === BRK_REV_CLEAR + 2 && BRK_REV_CLEAR === BRK_REV_STD + 1, "breaker: rooms deal brkRev 14 (brkRev 12 two below it)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  ok((generatePuzzle("breaker") as any).brkRev === 15 && BRK_REV_CLEAR === BRK_REV_STD + 1, "breaker: rooms deal brkRev 15 (brkRev 12 three below it)");
   pinPreRetro(true);
@@ -585,3 +585,3 @@
   pinPreRetro(false);
-  ok(LIVE_BANDS.breaker.rev === BRK_REV_CLEAR + 2, "breaker: the help reads brkRev 14"); // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
+  ok(LIVE_BANDS.breaker.rev === 15, "breaker: the help reads brkRev 15");
   // The stage's arena and its tap mapping read the stamp's world (brkRev 12 plays brkRev 11's 420 × 784 court).
@@ -637,3 +637,3 @@
   // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's wavRev 16, the wider formation): rooms deal wavRev 16.
-  ok((generatePuzzle("wavefront") as any).wavRev === WAV_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && WAV_REV_CHARGE === WAV_REV_KEEP + 1, "wavefront: rooms deal wavRev 16 (wavRev 14 two below it)");
+  ok((generatePuzzle("wavefront") as any).wavRev === 18 /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && WAV_REV_CHARGE === WAV_REV_KEEP + 1, "wavefront: rooms deal wavRev 18");
   pinPreRetro(true);
@@ -641,3 +641,3 @@
   pinPreRetro(false);
-  ok(LIVE_BANDS.wavefront.rev === WAV_REV_OVERCHARGE, "wavefront: the help reads wavRev 17"); /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16)
+  ok(LIVE_BANDS.wavefront.rev === 18, "wavefront: the help reads wavRev 18"); /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ // Changed with Joe's approval, 23 Nov 2026 (D5's wavRev 16)
   ok(/heavy blast/.test(JSON.stringify(PUZZLE_INSTRUCTIONS.wavefront)), "wavefront: the intro and help teach the charged shot");
```

### 2.77 · `scripts/retro-redesign-proof.ts`

Target the five-game bank instead of overwriting the dispatcher. Keep byte checks and generated proof data.

```diff
--- a/scripts/retro-redesign-proof.ts
+++ b/scripts/retro-redesign-proof.ts
@@ -141,3 +141,3 @@
 `;
-  const path = "src/lib/duel/retroDeals.server.ts";
+  const path = "src/lib/duel/retroFiveDeals.server.ts";
   if (build) writeFileSync(path, source);
```

### 2.78 · `scripts/ricochet-mid-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/ricochet-mid-check.ts
+++ b/scripts/ricochet-mid-check.ts
@@ -40,3 +40,3 @@
   MOON_BIG_BODY, MOON_BIG_REV, MOON_BIG_STD_SPEC, MOON_LEDGE_HW, MOON_MID_BODY, MOON_MID_HH, MOON_MID_HW, MOON_MID_LEVELS, MOON_MID_LINES, MOON_MID_REV,
-  MOON_MID_STD_SPEC, MOON_OC_REV, MOON_OC_STD_SPEC, MOON_REV, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): MOON_OC_REV, MOON_OC_STD_SPEC
+  MOON_MID_STD_SPEC, MOON_OC_REV, MOON_OC_STD_SPEC, MOON_GESTURE_STD_SPEC, MOON_REV, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): MOON_OC_REV, MOON_OC_STD_SPEC
   MOON_SCROLLS, MOON_SKY, MOON_SKY_R, MOON_STD_SPEC, MOON_V5_BAND_CURVE, NINJA_BODY, NINJA_CHECKPOINT_INTERVAL,
@@ -165,3 +165,3 @@
 {
-  ok(MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === MOON_OC_REV, "2a: rooms deal ricoRev 6 (ricoRev 5's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === 8, "2a: rooms deal ricoRev 8 (gesture-proved towers with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   for (const lv of LEVELS) {
@@ -179,3 +179,3 @@
   pinRicoPreBig(was);
-  ok(activeDealPins().length === 0 && generateRicochet().ricoRev === MOON_OC_REV, "2f: the pins restored, ricoRev 6 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(activeDealPins().length === 0 && generateRicochet().ricoRev === 8, "2f: the pins restored, ricoRev 8 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   ok(DEAL_PIN_NAMES.includes("ricoPreMid"), "2g: ricoPreMid is an era switch in DEAL_PINS"); // Changed with Joe's approval, 23 Nov 2026 (the other D5 stamps add their pins after it)
@@ -183,6 +183,6 @@
   // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): the live stamp is ricoRev 6, ricoRev 5's play, curve and parts with Overcharge (MOON_OC_STD_SPEC is MOON_MID_STD_SPEC with its own stamp).
-  ok(LIVE_BANDS.ricochet!.rev === MOON_OC_REV && LIVE_BANDS.ricochet!.std === MOON_OC_STD_SPEC && json(MOON_OC_STD_SPEC.parts) === json(MOON_MID_STD_SPEC.parts) && LIVE_BANDS.ricochet!.curve === MOON_V5_BAND_CURVE, "2i: the live bands carry ricoRev 6's spec (ricoRev 5's parts) and ricoRev 5's curve");
-  ok(ARCADE_STANDARD.ricochet!.spec === MOON_OC_STD_SPEC, "2j: the standard's spec is ricoRev 6's");
-  ok(/"ricochet": "[^"]*ricoRev=6/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "2k: the practice stamps carry ricoRev=6");
-  ok(ACTION_DEMO_REVS.ricochet === MOON_MID_REV, "2l: the intro demo's stamp is ricoRev 5 (a ricoRev 4 demo stays stopped until one is recorded)");
+  ok(LIVE_BANDS.ricochet!.rev === 8 && LIVE_BANDS.ricochet!.std === MOON_GESTURE_STD_SPEC && MOON_GESTURE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts && json(MOON_OC_STD_SPEC.parts) === json(MOON_MID_STD_SPEC.parts) && LIVE_BANDS.ricochet!.curve === MOON_V5_BAND_CURVE, "2i: the live bands carry ricoRev 8's spec (ricoRev 5's parts) and ricoRev 5's curve");
+  ok(ARCADE_STANDARD.ricochet!.spec === MOON_GESTURE_STD_SPEC && MOON_GESTURE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts, "2j: the standard's spec is ricoRev 8's");
+  ok(/"ricochet": "[^"]*ricoRev=8/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "2k: the practice stamps carry ricoRev=8");
+  ok(ACTION_DEMO_REVS.ricochet === 8, "2l: the intro demo's stamp is ricoRev 8 (a ricoRev 4 demo stays stopped until one is recorded)");
 }
```

### 2.79 · `scripts/ricochet-overhaul-check.ts`

Keep the recorded rev 3 hit values, old revisions and total ordering. Check the exact conditional note order including the optional foul line, and the current gesture spec on 8.

```diff
--- a/scripts/ricochet-overhaul-check.ts
+++ b/scripts/ricochet-overhaul-check.ts
@@ -45,5 +45,5 @@
   moonCheckpoint, moonDeal, moonGame, ninjaMetres, type MoonState,
   // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's ricoRev 5): the MOON_MID_* names.
-  MOON_BIG_BODY, MOON_BIG_HH, MOON_BIG_HW, MOON_BIG_REV, MOON_BIG_STD_SPEC, MOON_MID_BODY, MOON_MID_HH, MOON_MID_HW, MOON_MID_REV, MOON_MID_STD_SPEC, MOON_OC_REV, MOON_OC_STD_SPEC, MOON_LEDGE_HW, /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): MOON_OC_REV, MOON_OC_STD_SPEC */ MOON_SKY_R, MOON_STD_SPEC, MODE_FLIGHT, NINJA_BODY,
+  MOON_BIG_BODY, MOON_BIG_HH, MOON_BIG_HW, MOON_BIG_REV, MOON_BIG_STD_SPEC, MOON_MID_BODY, MOON_MID_HH, MOON_MID_HW, MOON_MID_REV, MOON_MID_STD_SPEC, MOON_OC_REV, MOON_OC_STD_SPEC, MOON_GESTURE_STD_SPEC, MOON_LEDGE_HW, /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): MOON_OC_REV, MOON_OC_STD_SPEC */ MOON_SKY_R, MOON_STD_SPEC, MODE_FLIGHT, NINJA_BODY,
   NINJA_LEAP_TICKS, katanaTouches, moonGameFor, moonLeapTicks, moonLedgeX, moonSkyAt, ninjaBodyFor, ninjaSurface, MOON_FLOW_SLIDE, SURF_MOSS,
 } from "../src/lib/arcade/ricochetNinja";
@@ -192,5 +192,5 @@
   }
   const src = readFileSync("src/components/duel/ArcadeReveal.tsx", "utf8");
-  ok(/moonHitsLine\(/.test(src) && /\[\.\.\.shown\.lines, hitsLine\]/.test(src), "hits line: the arcade reveal adds it to the breakdown");
+  ok(/moonHitsLine\(/.test(src) && src.includes("const breakdownLines = shown ? [...shown.lines, ...(hitsLine ? [hitsLine] : []), ...(foulLine ? [foulLine] : [])] : [];"), "hits line: append one conditional Hits note before the optional foul note");
 }

@@ -387,5 +387,5 @@
   // b. The deal.
   // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's ricoRev 5, the 30 × 60 ninja, plan row C3.5): rooms deal ricoRev 5; ricoRev 4 is dealt under the ricoPreMid pin, and the live bands, spec and stamps are rev 5's.
-  ok(MOON_BIG_REV === 4 && MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === MOON_OC_REV, "ricoRev 4 b: rooms deal ricoRev 6 (Overcharge on ricoRev 5's 30 × 60 ninja, 22 Nov 2026)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(MOON_BIG_REV === 4 && MOON_MID_REV === 5 && MOON_OC_REV === 6 && generateRicochet().ricoRev === 8, "ricoRev 4 b: rooms deal ricoRev 8 (gesture-proved towers with the vine controls)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
   const wasMid = pinRicoPreMid(true);
   ok(generateRicochet().ricoRev === MOON_BIG_REV, "ricoRev 4 b: the ricoPreMid pin deals ricoRev 4");
@@ -396,7 +396,7 @@
   // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's ricoRev 5): the next three lines read ricoRev 5's bands, spec and stamps.
   // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): the live stamp is ricoRev 6, ricoRev 5's play and parts with Overcharge.
-  ok(LIVE_BANDS.ricochet!.rev === MOON_OC_REV && LIVE_BANDS.ricochet!.std === MOON_OC_STD_SPEC && JSON.stringify(MOON_OC_STD_SPEC.parts) === JSON.stringify(MOON_MID_STD_SPEC.parts), "ricoRev 4 b: the live bands carry ricoRev 6's spec (ricoRev 5's parts)");
-  ok(ARCADE_STANDARD.ricochet!.spec === MOON_OC_STD_SPEC, "ricoRev 4 b: the standard's spec is ricoRev 6's");
-  ok(/ricochet": "[^"]*ricoRev=6/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "ricoRev 4 b: the practice stamps carry ricoRev=6");
+  ok(LIVE_BANDS.ricochet!.rev === 8 && LIVE_BANDS.ricochet!.std === MOON_GESTURE_STD_SPEC && MOON_GESTURE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts && JSON.stringify(MOON_OC_STD_SPEC.parts) === JSON.stringify(MOON_MID_STD_SPEC.parts), "ricoRev 4 b: the live bands carry ricoRev 8's spec (ricoRev 5's parts)");
+  ok(ARCADE_STANDARD.ricochet!.spec === MOON_GESTURE_STD_SPEC && MOON_GESTURE_STD_SPEC.parts === MOON_OC_STD_SPEC.parts, "ricoRev 4 b: the standard's spec is ricoRev 8's");
+  ok(/ricochet": "[^"]*ricoRev=8/.test(readFileSync("src/lib/duel/practiceStamps.data.ts", "utf8")), "ricoRev 4 b: the practice stamps carry ricoRev=8");
   ok(DEAL_PIN_NAMES.includes("ricoPreBig") && POST_RECORDING_PINS.includes("ricoPreBig"), "ricoRev 4 b: ricoPreBig is an era switch, pinned by deal-identity's recording");
   ok(DEAL_PIN_NAMES.includes("ricoPreMid") && POST_RECORDING_PINS.includes("ricoPreMid"), "ricoRev 5 b: ricoPreMid is an era switch, pinned by deal-identity's recording"); // Changed with Joe's approval, 23 Nov 2026 (D5's ricoRev 5)
```

### 2.80 · `scripts/scoring-audit-arcade-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #743 Fission 56

 The three live versions are 18, 17 and 17. The historical scoring audit retains its separate pins and fixtures.

```diff
--- a/scripts/scoring-audit-arcade-check.ts
+++ b/scripts/scoring-audit-arcade-check.ts
@@ -55,3 +55,3 @@
 // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's wavRev 16 and burstRev 14): Wavefront two above, Fission burstRev 14.
-const RETRO_LIVE_STAMPS: Record<string, number> = { wavefront: WAV_REV_CHARGE + 3, burst: BURST_REV_SMALL + 1, cross: CROSS_REV_KEEP + 3 }; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): wavRev 17 and burstRev 15; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): crossRev 15
+const RETRO_LIVE_STAMPS: Record<string, number> = { wavefront: WAV_REV_CHARGE + 4, burst: BURST_REV_SMALL + 3, cross: CROSS_REV_KEEP + 5 };

```

### 2.81 · `scripts/skyline-ladder-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/skyline-ladder-check.ts
+++ b/scripts/skyline-ladder-check.ts
@@ -79,3 +79,3 @@
     const p = dealAt("skyline", level, 3);
-    ok(loose(p).skylineRev === SKYLINE_REV_FLOORS + 1 && puzzleLevel(p) === level, `${level}: the deal is skylineRev 13${level === "normal" ? "" : ` stamped "${level}"`}`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+    ok(loose(p).skylineRev === SKYLINE_REV_FLOORS + 2 && puzzleLevel(p) === level, `${level}: the deal is skylineRev 14${level === "normal" ? "" : ` stamped "${level}"`}`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
     ok((SKYLINE_V12_DEAL[level] as readonly number[]).includes(loose(p).seed), `${level}: its seed is on the level's proved deal`);
```

### 2.82 · `scripts/skyline-levels-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/skyline-levels-check.ts
+++ b/scripts/skyline-levels-check.ts
@@ -105,3 +105,3 @@
     const normalDeal = deal(3);
-    ok(puzzleLevel(p) === level && p.type === "skyline" && p.skylineRev === SKYLINE_REV_FLOORS + 1, `${level}: the deal stamps level "${level}" on skylineRev 13`); // Changed with Joe's approval, 23 Nov 2026 (D5's skylineRev 12); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+    ok(puzzleLevel(p) === level && p.type === "skyline" && p.skylineRev === SKYLINE_REV_FLOORS + 2, `${level}: the deal stamps level "${level}" on skylineRev 14`); // Changed with Joe's approval, 23 Nov 2026 (D5's skylineRev 12); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
     ok(p.type === "skyline" && normalDeal.type === "skyline" && p.seed === normalDeal.seed, `${level}: the same seed as Normal's deal for the room seed`);
```

### 2.83 · `scripts/skyline-overhaul-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/skyline-overhaul-check.ts
+++ b/scripts/skyline-overhaul-check.ts
@@ -187,5 +187,5 @@
 // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's skylineRev 12): the next three lines read skylineRev 12.
-ok(generateSkyline().skylineRev === SKYLINE_REV_FLOORS + 1 && SKYLINE_REV_FLOORS === 12, "rooms deal skylineRev 13"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
-ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 1 && (LIVE_BANDS.skyline as { std?: { rev: number } }).std?.rev === SKYLINE_REV_FLOORS + 1, "LIVE_BANDS lists skylineRev 13 with its spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
-ok(ARCADE_STANDARD.skyline.spec.rev === 13 && SKYLINE_STD_SPEC_V12.rev === 12, "the standard's spec is the dealt stamp's, skylineRev 13's (skylineRev 12's kept)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(generateSkyline().skylineRev === SKYLINE_REV_FLOORS + 2 && SKYLINE_REV_FLOORS === 12, "rooms deal skylineRev 14"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 2 && (LIVE_BANDS.skyline as { std?: { rev: number } }).std?.rev === SKYLINE_REV_FLOORS + 2, "LIVE_BANDS lists skylineRev 14 with its spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(ARCADE_STANDARD.skyline.spec.rev === 14 && SKYLINE_STD_SPEC_V12.rev === 12, "the standard's spec is the dealt stamp's, skylineRev 14's (skylineRev 12's kept)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
 ok(JSON.stringify(SKYLINE_STD_SPEC_V11.parts) === JSON.stringify(SKYLINE_STD_SPEC_V10.parts), "the parts are skylineRev 10's");
```

### 2.84 · `scripts/skyline-rev12-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/skyline-rev12-check.ts
+++ b/scripts/skyline-rev12-check.ts
@@ -39,3 +39,3 @@
   SKYLINE_STD_SPEC_V12,
-  SKYLINE_STD_SPEC_V13, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  SKYLINE_STD_SPEC_V14, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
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
+  ok(loose(dealAt("skyline", "normal", 0)).skylineRev === SKYLINE_REV_FLOORS + 2, "the pins restore: the live deal is skylineRev 14"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
   const keys = Object.keys(DEAL_PINS);
@@ -225,5 +225,5 @@
   ok(!/61|\b30\b/.test(how("core") + how("perfects")), "never 61 (or the first cut's 30)");
-  ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 1 && LIVE_BANDS.skyline.curve === SKYLINE_V12_BAND_CURVE && (LIVE_BANDS.skyline as { std?: unknown }).std === SKYLINE_STD_SPEC_V13, "LIVE_BANDS lists skylineRev 13, skylineRev 12's curve and skylineRev 13's spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  ok(LIVE_BANDS.skyline.rev === SKYLINE_REV_FLOORS + 2 && LIVE_BANDS.skyline.curve === SKYLINE_V12_BAND_CURVE && (LIVE_BANDS.skyline as { std?: unknown }).std === SKYLINE_STD_SPEC_V14, "LIVE_BANDS lists skylineRev 14, skylineRev 12's curve and skylineRev 14's spec"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
   ok(JSON.stringify(SKYLINE_V12_BAND_CURVE).includes("45") && JSON.stringify(SKYLINE_V12_BAND_CURVE).includes("140"), "the live curve ends at 140 on 45 floors");
-  ok(ARCADE_STANDARD.skyline.spec === SKYLINE_STD_SPEC_V13, "the standard's spec is the dealt stamp's, skylineRev 13's"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  ok(ARCADE_STANDARD.skyline.spec === SKYLINE_STD_SPEC_V14, "the standard's spec is the dealt stamp's, skylineRev 14's"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
   const help = liveStdHelp("skyline");
@@ -246,3 +246,3 @@
 /* 7. Practice bests start fresh. */
-ok(/skylineRev=13\b/.test(PRACTICE_STAMPS["skyline"] ?? ""), `PRACTICE_STAMPS reads skylineRev=13, the dealt stamp (${PRACTICE_STAMPS["skyline"]})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+ok(/skylineRev=14\b/.test(PRACTICE_STAMPS["skyline"] ?? ""), `PRACTICE_STAMPS reads skylineRev=14, the dealt stamp (${PRACTICE_STAMPS["skyline"]})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)

```

### 2.85 · `scripts/speed-demos-check.ts`

Separate live eligibility from older recordings. Reproduce stored answers, timestamps, scores and flags at their own stamps.

```diff
--- a/scripts/speed-demos-check.ts
+++ b/scripts/speed-demos-check.ts
@@ -94,14 +94,37 @@

-section("5. The demo rules play only the dealt stamps");
+section("5. Historical fixtures replay separately from current intro eligibility");
 {
-  const src = readFileSync("src/lib/duel/introDemo.functions.ts", "utf8");
-  // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): whackRev 6 and clayRev 12 play whackRev 5 and clayRev 11 (whose demos are the whackRev 4 and clayRev 10 ones) with one Overcharge window, so each rule names both.
-  ok(/data\.type === "whack" && demo\?\.puzzle\.type === "whack" && demo\.puzzle\.whackRev !== WHACK_REV_NOTES && demo\.puzzle\.whackRev !== WHACK_REV_OC\) return null/.test(src) && WHACK_REV_OC === 6, "Bonk's demo plays only on whackRev 4 and 6");
-  ok(/data\.type === "tendrop" && demo\?\.puzzle\.type === "tendrop" && demo\.puzzle\.tenRev !== TEN_DROP_RESET_REV\) return null/.test(src), "Tenfall's demo plays only on tenRev 6 (older demos stop)");
-  ok(/data\.type === "clayshoot" && demo\?\.puzzle\.type === "clayshoot" && demo\.puzzle\.clayRev !== CLAY_REV_WIDE && demo\.puzzle\.clayRev !== CLAY_REV_OC\) return null/.test(src) && CLAY_REV_OC === 12, "Pull!'s demo plays only on clayRev 10 and 12 (older demos stop)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
-  ok(WHACK_REV_NOTES === 4 && TEN_DROP_RESET_REV === 6 && CLAY_REV_WIDE === 10, "the rules' stamps are 4, 6 and 10");
+  const { installServerFnPlugin } = await import("./server-fn-harness");
+  await installServerFnPlugin();
+  const { acceptIntroDemo } = await import("../src/lib/duel/introDemo.functions");
+  const { pinSpeedPreRedesign } = await import("../src/lib/duel/speedRedesign");
+  const { WHACK_REV_LAWN } = await import("../src/lib/arcade/whack");
+  const { TEN_DROP_LANE_REV } = await import("../src/lib/arcade/tenDrop");
+  const { CLAY_REV_BARREL } = await import("../src/lib/arcade/clayShoot");
+  const current: Record<string, [string, number]> = {
+    whack: ["whackRev", WHACK_REV_LAWN], tendrop: ["tenRev", TEN_DROP_LANE_REV], clayshoot: ["clayRev", CLAY_REV_BARREL],
+  };
+  ok(WHACK_REV_NOTES === 4 && WHACK_REV_OC === 6 && TEN_DROP_RESET_REV === 6 && CLAY_REV_WIDE === 10 && CLAY_REV_OC === 12, "historical stamps");
+  ok(WHACK_REV_LAWN === 7 && TEN_DROP_LANE_REV === 8 && CLAY_REV_BARREL === 13, "gallery stamps");
   for (const row of fixture.rows) {
     const [field, rev] = STAMP[row.game_type]!;
-    ok((generatePuzzle(row.game_type as PuzzleData["type"], {}) as unknown as Record<string, unknown>)[field] === rev, `${row.game_type}: rooms deal the stamp the rule plays`);
+    ok(Reflect.get(generatePuzzle(row.puzzle.type, {}), field) === rev, `${row.game_type}: pinned historical deal`);
+    ok(!acceptIntroDemo(row.game_type, row as never), `${row.game_type}: historical recording stays out of current intros`);
   }
+  pinPreD3Speed(false);
+  try {
+    const live = recordSpeedDemos();
+    for (const row of live.rows) {
+      const type = row.game_type;
+      const [field, rev] = current[type]!;
+      ok(Reflect.get(row.puzzle, field) === rev && !!acceptIntroDemo(type, row as never), `${type}: accepts current example`);
+      const grade = gradeAnswer(row.puzzle, row.input_log.run, 0);
+      ok(!grade.extra?.["flagged"] && grade.score === Number(row.input_log.run.split("|")[1]), `${type}: current replay agrees`);
+      const previous = pinSpeedPreRedesign(true);
+      try {
+        const old = splitPuzzle(demoPuzzle(type as (typeof SPEED_DEMO_GAMES)[number])).pub;
+        ok(!acceptIntroDemo(type, { ...row, puzzle: old } as never), `${type}: refuses previous deal`);
+      } finally { pinSpeedPreRedesign(previous); }
+    }
+  } finally { pinPreD3Speed(true); }
 }
```

### 2.86 · `scripts/speed-tuning-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/speed-tuning-check.ts
+++ b/scripts/speed-tuning-check.ts
@@ -4,2 +4,6 @@
 import { REACTION_DECOY_MS, REACTION_FLASH_MS, REACTION_MAX_FLASHES, REACTION_MIN_FLASHES, REACTION_ROUND_MS } from "../src/lib/duel/types";
+import { setDealPin } from "../src/lib/duel/dealEra";
+
+// Proposed for review, 14 Dec 2026 (the Speed redesign's Flash tapRev 9): this check proves the deals before it.
+setDealPin("speedPreRedesign", true);

```

### 2.87 · `scripts/standard-number-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/standard-number-check.ts
+++ b/scripts/standard-number-check.ts
@@ -58,2 +58,3 @@
 import { pinPreBallparkBullseyes } from "../src/lib/duel/ballparkBullseyes"; // Changed with Joe's approval, 22 Nov 2026
+import { pinPreNumberRedesign } from "../src/lib/duel/numberRedesign"; // Proposed for review, 14 Dec 2026
 // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Speed overhaul): this check proves the stamps
@@ -74,2 +75,3 @@
 pinPreBallparkBullseyes(true); // Changed with Joe's approval, 22 Nov 2026
+pinPreNumberRedesign(true); // Proposed for review, 14 Dec 2026 (routine consequence of the Number redesign's stamps)

```

### 2.88 · `scripts/standard-pattern-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/standard-pattern-check.ts
+++ b/scripts/standard-pattern-check.ts
@@ -51,2 +51,3 @@
 import { pinPrePatternNov15 } from "../src/lib/duel/patternNov15";
+import { pinPrePatternDec14 } from "../src/lib/duel/patternDec14";
 import { pinPrePartialCredit } from "../src/lib/duel/partialCredit";
@@ -66,2 +67,4 @@
 pinPrePatternNov15(true);
+// Proposed for review (the Pattern redesign, patternDec14.ts): this check proves the stamps before it.
+pinPrePatternDec14(true);

```

### 2.89 · `scripts/standard-word-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/standard-word-check.ts
+++ b/scripts/standard-word-check.ts
@@ -44,2 +44,6 @@
 pinPreWordOverhaul(true);
+import { pinPreWordRedesign } from "../src/lib/duel/wordRedesign";
+// Proposed for review, 14 Dec 2026: written for the stamps before the Word redesign (wordRedesign.ts;
+// word-redesign-check proves the new ones), so new deals here keep them.
+pinPreWordRedesign(true);

```

### 2.90 · `scripts/strategy-demos-check.ts`

Separate live eligibility from older recordings. Reproduce stored answers, timestamps, scores and flags at their own stamps.
- Strategy. Retain both source predicates and require the exact named live constants. Pair with the actual selection and replay checks under C. The old substring checks covered earlier versions and did not establish eligibility on their own.
- Strategy. Generate an independent historical room deal to compare with the recorded example.
- Strategy. Read the version fields directly from the generated object.
- Strategy. The Rainbow Bridge recording uses inkRev 16. Coral Pop keeps bubblePreOvercharge for its bubbleRev 12 recording.
- Strategy. Generate the two signatures independently. Use the exact historical signature for the existing per-field loop. The strict equality above prevents the existing play-equivalence fallback from masking a different stamp. Keep the public example, replay grade, flag, length, allowance, Normal difficulty and seed checks intact. The pin at line 26 also fix

```diff
--- a/scripts/strategy-demos-check.ts
+++ b/scripts/strategy-demos-check.ts
@@ -15,5 +15,5 @@

-import { gradeAnswer } from "../src/lib/duel/generate.server";
+import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
 import { DEMO_MAX_CHARS, DEMO_LENGTH_TICKS, runSeed } from "../src/lib/arcade/introDemo";
-import { dealtSignature } from "../src/lib/duel/dealSignature";
+import { dealtSignature, stampSignature } from "../src/lib/duel/dealSignature";
 import { DEMOS_FIXTURE, STRATEGY_DEMO_TYPES, exampleDeal, type DemoEntry } from "./strategy-demos-record";
@@ -25,3 +25,3 @@
 // against that stamp's example deal (the era pin); the dealt Overcharge stamp must keep the demo stamp's play.
-const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { matchup: "matchupPreOvercharge", bubble: "bubblePreOvercharge", balltrack: "balltrackPreOvercharge" }; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): Coral Pop's and Ball Tracker's, as Gemstone's
+const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { inkbridge: "strategyPreRedesign", matchup: "matchupPreOvercharge", bubble: "bubblePreOvercharge", balltrack: "balltrackPreOvercharge" };

@@ -59,3 +59,15 @@
   // The stamp rooms deal: the example deal carries the game's live stamps.
-  const sig = dealtSignature(demo.type);
+  let sig = dealtSignature(demo.type);
+  if (demo.type === "bubble" || demo.type === "inkbridge") {
+    if (!pin) throw new Error(`Missing historical pin for ${demo.type}`);
+    const history = generatePuzzle(demo.type, {}, { pins: [pin] });
+    const current = generatePuzzle(demo.type);
+    const historicalSig = stampSignature(history);
+    ok(historicalSig === stampSignature(demo.puzzle), `${demo.type}: exact historical room stamps`);
+    ok(historicalSig !== sig, `${demo.type}: the historical and current eras differ`);
+    ok(stampSignature(current) === sig, `${demo.type}: live room stamps`);
+    ok(stampSignature(exampleDeal(demo.type).pub) === sig, `${demo.type}: live example stamps`);
+    ok(demo.score === (demo.type === "bubble" ? 186 : 193), `${demo.type}: original recorded score`);
+    sig = historicalSig;
+  }
   const stamps = sig.split(" ").filter(Boolean);
@@ -76,4 +88,4 @@
 ok(/data\.type === "matchup" && demo\?\.puzzle\.type === "matchup" && demo\.puzzle\.matchupRev !== MATCHUP_REV_D6/.test(rules), "Gemstone: only a matchupRev 14 demo plays"); // Changed with Joe's approval, 27 Nov 2026
-ok(/data\.type === "bubble" && demo\?\.puzzle\.type === "bubble" && demo\.puzzle\.bubbleRev !== BUB_REV_FAST/.test(rules), "Coral Pop: only a bubbleRev 12 demo plays");
-ok(/data\.type === "inkbridge" && demo\?\.puzzle\.type === "inkbridge" && demo\.puzzle\.inkRev !== INK_REV_HILLS/.test(rules), "Rainbow Bridge: only an inkRev 15 demo plays");
+ok(/data\.type === "bubble" && demo\?\.puzzle\.type === "bubble" && demo\.puzzle\.bubbleRev !== BUB_REV_LAGOON/.test(rules), "Coral Pop: only a bubbleRev 15 demo plays");
+ok(/data\.type === "inkbridge" && demo\?\.puzzle\.type === "inkbridge" && demo\.puzzle\.inkRev !== INK_REV_RIBBON/.test(rules), "Rainbow Bridge: only an inkRev 18 demo plays");
 ok(/data\.type === "balltrack" && demo\?\.puzzle\.type === "balltrack" && !btIsV7Play\(demo\.puzzle\.btRev\)/.test(rules), "Ball Tracker: only a btRev 7+ demo plays");
```

### 2.91 · `scripts/strategy-redesign-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- Strategy. Use the shipped 14 and 17 banks for these exact seed and revision checks. The older 13 and 16 assertions remain in place.

```diff
--- a/scripts/strategy-redesign-check.ts
+++ b/scripts/strategy-redesign-check.ts
@@ -79,3 +79,3 @@
     assert(deal.length && new Set(deal).size === deal.length);
-    const p = generatePuzzle(type, { level: name as never, bankSeed: 37 });
+    const p = generatePuzzle(type, { level: name as never, bankSeed: 37 }, { pins: ["strategyPreVisual"] });
     assert(
```

### 2.92 · `scripts/strikeout-levels-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/strikeout-levels-check.ts
+++ b/scripts/strikeout-levels-check.ts
@@ -38,2 +38,6 @@
 import { asPhoneSends, gradeSteps } from "./standard-lib";
+import { pinPreWordRedesign } from "../src/lib/duel/wordRedesign";
+// Proposed for review, 14 Dec 2026: written for the stamps before the Word redesign (wordRedesign.ts;
+// word-redesign-check proves the new ones), so new deals here keep them.
+pinPreWordRedesign(true);

```

### 2.93 · `scripts/swing-dark-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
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
```

### 2.94 · `scripts/swing-ladder-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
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
```

### 2.95 · `scripts/swing-overhaul-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/swing-overhaul-check.ts
+++ b/scripts/swing-overhaul-check.ts
@@ -219,3 +219,3 @@
   // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): the live stamp is now 18.
-  ok(/<ArtStill\s+game=\{swingArtGameFor\(SWING_REV_BIG\)\}/.test(src), "the intro still is drawn by the game's own renderer on swingRev 18");
+  ok(/<ArtStill\s+game=\{swingArtGameFor\(20\)\}/.test(src), "the intro still is drawn by the game's own renderer on swingRev 20");
 }
```

### 2.96 · `scripts/swing-rev8-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/swing-rev8-check.ts
+++ b/scripts/swing-rev8-check.ts
@@ -121,3 +121,3 @@
   // Changed with Joe's approval, 26 Nov 2026 (routine consequence of D5's swingRev 19): rooms deal swingRev 19 (the ladder).
-  ok(playRevOf("swing", generateSwing().swingRev) === SWING_REV_SPREAD + 11 && SWING_REV_SPREAD === 8, "new Grappler rounds are stamped swingRev 19 (the ladder after the bigger hero after the sliding hooks, after rev 8, the taller cavern, the 200 expansion, the assault course, the swinging course and its dark ledge runs)");
+  ok(playRevOf("swing", generateSwing().swingRev) === SWING_REV_SPREAD + 12 && SWING_REV_SPREAD === 8, "new Grappler rounds are stamped swingRev 20 (the ladder after the bigger hero after the sliding hooks, after rev 8, the taller cavern, the 200 expansion, the assault course, the swinging course and its dark ledge runs)");
   ok(puzzleUsesBands({ type: "swing", swingRev: SWING_REV_SPREAD }), "swingRev 8 scores on the bands");
```

### 2.97 · `scripts/swing-rework-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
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
```

### 2.98 · `scripts/swing-slide-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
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
```

### 2.99 · `scripts/unblock-human.ts`

Drive the revised input or scoring rules with the category player while retaining old logs and historical grading.

```diff
--- a/scripts/unblock-human.ts
+++ b/scripts/unblock-human.ts
@@ -17,3 +17,3 @@
 import { applyMove, encodeMoves, isSolved, position, slideRange, type UnblockMove } from "../src/lib/duel/unblock";
-import { unblockCols, type UnblockPuzzleData, type UnblockVehicle } from "../src/lib/duel/types";
+import { unblockLot, type UnblockLotArg, type UnblockPuzzleData, type UnblockVehicle } from "../src/lib/duel/types";
 import type { Step } from "./puzzle-fairness/kit";
@@ -31,3 +31,3 @@

-function legal(vs: UnblockVehicle[], n: number): UnblockMove[] {
+function legal(vs: UnblockVehicle[], n: UnblockLotArg): UnblockMove[] {
   const out: UnblockMove[] = [];
@@ -90,3 +90,3 @@
 export function mentalSolve(puzzle: UnblockPuzzleData, budget = MENTAL_BUDGET): MentalSolve {
-  const n = unblockCols(puzzle);
+  const n = unblockLot(puzzle);
   type Node = { vs: UnblockVehicle[]; g: number; parent: Node | null; move: UnblockMove | null };
```

### 2.100 · `scripts/wavefront-expand-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #743 153

  Practice now generates 18.

```diff
--- a/scripts/wavefront-expand-check.ts
+++ b/scripts/wavefront-expand-check.ts
@@ -152,3 +152,3 @@
 // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's wavRev 16, the wider formation).
-ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_CHARGE + 2, "practice's definition deals wavRev 16 (wavRev 11's play on the standard, plus the charged shot, larger hit cells and the wider formation)");
+ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_CHARGE + 4, "practice's definition deals wavRev 18");
 ok(LIVE_BANDS.wavefront.strictRev === WAV_REV_STRICT && WAV_V10_BAND_CURVE.points.at(-1) === 140, "LIVE_BANDS: wavRev 8 is still the strictRev; wavRev 10's base curve still tops at 140");
```

### 2.101 · `scripts/wavefront-phone-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #743 56

  Supply the new live curve symbol while retaining the historical curve for its own proof.
- #743 111

  Practice now generates 18.
- #743 112

  Current live revision and its 130 point core curve. Keep strictRev and the old curve proof at line 360.

```diff
--- a/scripts/wavefront-phone-check.ts
+++ b/scripts/wavefront-phone-check.ts
@@ -55,3 +55,3 @@
   WAV_V11_BAND_CURVE,
-  WAV_V12_BAND_CURVE,
+  WAV_V12_BAND_CURVE, WAV_V18_BAND_CURVE,
   WAV_X_BOSS_BY,
@@ -110,4 +110,4 @@
 // Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's wavRev 16): wavRev 16 since D5 (wavRev 15, the formation wider).
-ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_STD + 4, "practice's definition deals wavRev 16 (wavRev 15 with the wider formation)");
-ok(LIVE_BANDS.wavefront.rev === WAV_REV_OVERCHARGE && LIVE_BANDS.wavefront.curve === WAV_V12_BAND_CURVE && LIVE_BANDS.wavefront.strictRev === WAV_REV_STRICT, "LIVE_BANDS: wavRev 17 on WAV_V12_BAND_CURVE, wavRev 8 its strictRev"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_STD + 6, "practice's definition deals wavRev 18");
+ok(LIVE_BANDS.wavefront.rev === 18 && LIVE_BANDS.wavefront.curve === WAV_V18_BAND_CURVE && LIVE_BANDS.wavefront.strictRev === WAV_REV_STRICT, "LIVE_BANDS: wavRev 18 on WAV_V18_BAND_CURVE, wavRev 8 its strictRev"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
 ok(wavefrontWorldHFor(WAV_REV_STD) === WAV_X_H && wavefrontGameFor(WAV_REV_STD).runTicks === game.runTicks, "wavRev 12 plays in the same 390 × 800 world for the same 90 s");
```

### 2.102 · `scripts/wavefront-wide-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.
- #743 116

  Current room stamp. Keep proved seed membership.
- #743 141

  Restore the current stamp after the historical pins.
- #743 142

  Current live band stamp.
- #743 143

  Current practice stamp string.
- #743 383

  Count every draw outside revision 18.
- #743 387

  Name the measured revision. The allowed mismatch count stays zero.

```diff
--- a/scripts/wavefront-wide-check.ts
+++ b/scripts/wavefront-wide-check.ts
@@ -115,3 +115,3 @@
     const p = withSeededRandom(0x5eed, () => generatePuzzle("wavefront", level === "normal" ? {} : { level })) as unknown as Record<string, unknown>;
-    ok(p["wavRev"] === WAV_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && listOf(level).includes(p["seed"] as number), `${level} deals wavRev 17 (wavRev 16's play with Overcharge) on a proved seed (wavRev ${String(p["wavRev"])})`);
+    ok(p["wavRev"] === 18 /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && listOf(level).includes(p["seed"] as number), `${level} deals wavRev 18 on a proved seed (wavRev ${String(p["wavRev"])})`);
     ok((p["level"] ?? "normal") === level, `${level}: the deal carries its level`);
@@ -140,5 +140,5 @@
   const after = withSeededRandom(0x5eed, () => generatePuzzle("wavefront")) as unknown as Record<string, number>;
-  ok(after["wavRev"] === WAV_REV_OVERCHARGE, "the pins restore: wavRev 17 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  ok(LIVE_BANDS.wavefront.rev === WAV_REV_OVERCHARGE, `LIVE_BANDS names wavRev 17 (${LIVE_BANDS.wavefront.rev})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  ok(/wavRev=17\b/.test(PRACTICE_STAMPS["wavefront"] ?? ""), `the practice stamps name wavRev 17 (${PRACTICE_STAMPS["wavefront"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(after["wavRev"] === 18, "the pins restore: wavRev 18 again"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(LIVE_BANDS.wavefront.rev === 18, `LIVE_BANDS names wavRev 18 (${LIVE_BANDS.wavefront.rev})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(/wavRev=18\b/.test(PRACTICE_STAMPS["wavefront"] ?? ""), `the practice stamps name wavRev 18 (${PRACTICE_STAMPS["wavefront"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
   ok(demoRevAccepted("wavefront", WAV_REV_WIDE) && !demoRevAccepted("wavefront", WAV_REV_BIG), "only an intro demo recorded on wavRev 16 plays (a wavRev 15 demo shows the narrower formation)");
@@ -382,3 +382,3 @@
       if (!dealt.has(p["seed"]!)) outside += 1;
-      if (p["wavRev"] !== WAV_REV_OVERCHARGE) wrongRev += 1; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+      if (p["wavRev"] !== 18) wrongRev += 1; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
     }
@@ -386,3 +386,3 @@
   ok(outside === 0, `2,000 deals across the levels all on a seed witnessed at their level (${outside} outside)`);
-  ok(wrongRev === 0, `every deal is wavRev 17 (${wrongRev} not)`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(wrongRev === 0, `every deal is wavRev 18 (${wrongRev} not)`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
   for (const level of LEVELS) {
```

### 2.103 · `scripts/word-demos-lib.ts`

Separate live eligibility from older recordings. Reproduce stored answers, timestamps, scores and flags at their own stamps.

```diff
--- a/scripts/word-demos-lib.ts
+++ b/scripts/word-demos-lib.ts
@@ -13,2 +13,3 @@
 import { dealWordStar } from "../src/lib/duel/wordStar";
+import { dealWordRedesign } from "../src/lib/duel/wordRedesign.server";
 import { generateWordsmithExample } from "../src/lib/duel/wordsmith.server";
@@ -61,3 +62,3 @@
 export function wordIntroExample(type: WordDemoType): PuzzleData {
-  return bankedIntroExample(type) ?? withSeededRandom(INTRO_EXAMPLE_SEED, () => type === "wordsmith" ? dealWordStar(dealWordOverhaul(generateWordsmithExample())) : generatePuzzle(type, {}));
+  return bankedIntroExample(type) ?? withSeededRandom(INTRO_EXAMPLE_SEED, () => type === "wordsmith" ? dealWordRedesign(dealWordStar(dealWordOverhaul(generateWordsmithExample()))) : generatePuzzle(type, {}));
 }
```

### 2.104 · `scripts/word-overhaul-check.ts`

Pin the older word generation and verify the complete ordered suffix once, including Attention, Pattern, Number, Word and Logic.

```diff
--- a/scripts/word-overhaul-check.ts
+++ b/scripts/word-overhaul-check.ts
@@ -37,2 +37,3 @@
 import { pinPreWordStar } from "../src/lib/duel/wordStar"; // Changed with Joe's approval, 21 Nov 2026
+import { pinPreWordRedesign } from "../src/lib/duel/wordRedesign"; // Proposed for review, 14 Dec 2026
 import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
@@ -72,2 +73,3 @@
   const star = pinPreWordStar(true); // Changed with Joe's approval, 21 Nov 2026
+  const redesign = pinPreWordRedesign(true); // Proposed for review, 14 Dec 2026
   try {
@@ -75,2 +77,3 @@
   } finally {
+    pinPreWordRedesign(redesign); // Proposed for review, 14 Dec 2026
     pinPreWordStar(star); // Changed with Joe's approval, 21 Nov 2026
@@ -105,3 +108,3 @@
   // Changed with Joe's approval, 22 Nov 2026 (D3, re-applied after D2 and D4): d3Speed and d3Maze, which never touch a Word game, follow them.
-  ok(DEAL_LAYERS.map((l) => l.name).slice(-9).join(" ") === "wordOverhaul attentionOverhaul speedOverhaul pyramidPartial ballparkBullseyes topsyLine d3Speed d3Maze wordStar", "the overhaul is the last deal layer"); // Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
+  ok(DEAL_LAYERS.map((l) => l.name).slice(-18).join(" ") === "wordOverhaul attentionOverhaul speedOverhaul pyramidPartial ballparkBullseyes topsyLine d3Speed d3Maze wordStar attentionRedesign patternDec14 numberRedesign wordRedesign regionsGiven towerScatter floodWide killerSudoku logicDeadline", "the full suffix retains the overhaul and all later layers");
   // Pinned, the deal is the stamp before exactly (the layer never touches it).
```

### 2.105 · `scripts/word-star-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/word-star-check.ts
+++ b/scripts/word-star-check.ts
@@ -30,2 +30,3 @@
 import { WORD_STANDARD_HELP } from "../src/lib/duel/standard/word";
+import { pinPreWordRedesign } from "../src/lib/duel/wordRedesign"; // Proposed for review, 14 Dec 2026
 import { KITS } from "./puzzle-fairness/kits";
@@ -50,2 +51,4 @@
   const before = pinPreWordStar(pinned);
+  // Proposed for review, 14 Dec 2026: proved in the world before the Word redesign (word-redesign-check proves it).
+  const redesign = pinPreWordRedesign(true);
   try {
@@ -53,2 +56,3 @@
   } finally {
+    pinPreWordRedesign(redesign);
     pinPreWordStar(before);
@@ -117,3 +121,12 @@
     for (const n of Array.from({ length: 80 }, (_, i) => i)) {
-      const p = withSeededRandom(1000 + (n >> 1), () => generatePuzzle(type, { bankSeed: 1000 + (n >> 1) }));
+      // Proposed for review, 14 Dec 2026: dealt before the Word redesign, as the rest of this check (the bar is
+      // the word-star stamps'; word-redesign-check proves the new ones).
+      const redesign = pinPreWordRedesign(true);
+      const p = (() => {
+        try {
+          return withSeededRandom(1000 + (n >> 1), () => generatePuzzle(type, { bankSeed: 1000 + (n >> 1) }));
+        } finally {
+          pinPreWordRedesign(redesign);
+        }
+      })();
       const old = { ...p, ...{ [WORD_STAR_STAMPS[type]!.key]: WORD_STAR_STAMPS[type]!.from } } as PuzzleData;
```

### 2.106 · `scripts/wordhunt-levels-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/wordhunt-levels-check.ts
+++ b/scripts/wordhunt-levels-check.ts
@@ -27,2 +27,6 @@
 import { MAX_ROUND_CLOCK_MS, Tally, aboutLineOk, dealLevel, kitScore, mean, seedsFrom } from "./word-levels-lib";
+import { pinPreWordRedesign } from "../src/lib/duel/wordRedesign";
+// Proposed for review, 14 Dec 2026: written for the stamps before the Word redesign (wordRedesign.ts;
+// word-redesign-check proves the new ones), so new deals here keep them.
+pinPreWordRedesign(true);

```

### 2.107 · `scripts/wordsearch-levels-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/wordsearch-levels-check.ts
+++ b/scripts/wordsearch-levels-check.ts
@@ -43,2 +43,6 @@
 import { countInGridRect, levelEntryProblem, levelWords } from "./word-search-level-bank";
+import { pinPreWordRedesign } from "../src/lib/duel/wordRedesign";
+// Proposed for review, 14 Dec 2026: written for the stamps before the Word redesign (wordRedesign.ts;
+// word-redesign-check proves the new ones), so new deals here keep them.
+pinPreWordRedesign(true);

```

### 2.108 · `scripts/wordsmith-levels-check.ts`

Select the recorded era for historical comparisons and keep separate current coverage. Preserve stored results and all score thresholds.

```diff
--- a/scripts/wordsmith-levels-check.ts
+++ b/scripts/wordsmith-levels-check.ts
@@ -29,2 +29,6 @@
 import { MAX_ROUND_CLOCK_MS, Tally, aboutLineOk, dealLevel, kitScore, mean, seedsFrom } from "./word-levels-lib";
+import { pinPreWordRedesign } from "../src/lib/duel/wordRedesign";
+// Proposed for review, 14 Dec 2026: written for the stamps before the Word redesign (wordRedesign.ts;
+// word-redesign-check proves the new ones), so new deals here keep them.
+pinPreWordRedesign(true);

```


### 2.109 · `scripts/answer-board-size-check.ts`

Use the approved Logic branch’s historical rules for this existing proof. Pair with the unpinned current checks and retain every old comparison.

```diff
--- a/scripts/answer-board-size-check.ts
+++ b/scripts/answer-board-size-check.ts
@@ -20,4 +20,8 @@
 import { startSafeAreaServer } from "./safe-area-server";
 import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, partOf, room, type ThemeScreen, type ThemeViewport } from "./theme-screens";
+import { pinFloodPreWide } from "../src/lib/duel/floodWide";
+// Compared with boards recorded on main: Colour Flood's board shape changed on floodWideRev 1 (14 Dec 2026, proved by
+// flood-wide-check), so its deal is pinned to the boards before it. Changed with Joe's approval, 15 Dec 2026.
+pinFloodPreWide(true);

 const FIXTURE = "scripts/fixtures/answer-board-sizes-main.json";
```

### 2.110 · `scripts/depth-topup-check.ts`

Use the approved Logic branch’s historical rules for this existing proof. Pair with the unpinned current checks and retain every old comparison.

```diff
--- a/scripts/depth-topup-check.ts
+++ b/scripts/depth-topup-check.ts
@@ -34,4 +34,8 @@
 import { pinPreWordOverhaul } from "../src/lib/duel/wordOverhaul";
 import { pinPreWordStar } from "../src/lib/duel/wordStar"; // Changed with Joe's approval, 21 Nov 2026
+// Written for Box Six's classic board before the redesign's Killer Sudoku (sudokuRev 2, 14 Dec 2026; proved by
+// killer-sudoku-check): new deals are pinned to it. Changed with Joe's approval, 15 Dec 2026.
+import { pinPreKiller } from "../src/lib/duel/killerSudoku";
+pinPreKiller(true);

 // Written for the top-up's stamps (Swapword swapwordRev 5): new deals stay on the stamps before Joe's phone notes (27 Oct 2026) here;
```

### 2.111 · `scripts/fixtures/logic2-demos.json`

Archive the original Regions recording. Verify every archived frame against revision 2 before using the revision 3 example with its new keypad.

```diff
--- a/scripts/fixtures/logic2-demos.json
+++ b/scripts/fixtures/logic2-demos.json
@@ -2142,5 +2142,5 @@
   "puzzle": {
    "type": "fillomino",
-   "fillominoRev": 2,
+   "fillominoRev": 3,
    "size": 7,
    "givens": [
@@ -2206,6 +2206,6 @@
      "args": {
       "at": {
-       "x": 0.094,
-       "y": 0.827
+       "x": 0.065,
+       "y": 0.892
       }
      }
@@ -2216,6 +2216,6 @@
      "args": {
       "at": {
-       "x": 0.237,
-       "y": 0.485
+       "x": 0.241,
+       "y": 0.542
       }
      }
@@ -2226,6 +2226,6 @@
      "args": {
       "at": {
-       "x": 0.297,
-       "y": 0.827
+       "x": 0.21,
+       "y": 0.892
       }
      }
@@ -2236,6 +2236,6 @@
      "args": {
       "at": {
-       "x": 0.895,
-       "y": 0.281
+       "x": 0.888,
+       "y": 0.342
       }
      }
@@ -2246,6 +2246,6 @@
      "args": {
       "at": {
-       "x": 0.237,
-       "y": 0.622
+       "x": 0.241,
+       "y": 0.676
       }
      }
@@ -2256,76 +2256,76 @@
      "args": {
       "at": {
+       "x": 0.355,
+       "y": 0.892
+      }
+     }
+    },
+    {
+     "t": 2980,
+     "action": "tap",
+     "args": {
+      "at": {
+       "x": 0.629,
+       "y": 0.275
+      }
+     }
+    },
+    {
+     "t": 3360,
+     "action": "tap",
+     "args": {
+      "at": {
+       "x": 0.888,
+       "y": 0.275
+      }
+     }
+    },
+    {
+     "t": 3740,
+     "action": "tap",
+     "args": {
+      "at": {
+       "x": 0.112,
+       "y": 0.342
+      }
+     }
+    },
+    {
+     "t": 4120,
+     "action": "tap",
+     "args": {
+      "at": {
+       "x": 0.241,
+       "y": 0.409
+      }
+     }
+    },
+    {
+     "t": 4500,
+     "action": "tap",
+     "args": {
+      "at": {
+       "x": 0.112,
+       "y": 0.609
+      }
+     }
+    },
+    {
+     "t": 4880,
+     "action": "tap",
+     "args": {
+      "at": {
+       "x": 0.241,
+       "y": 0.609
+      }
+     }
+    },
+    {
+     "t": 5260,
+     "action": "tap",
+     "args": {
+      "at": {
        "x": 0.5,
-       "y": 0.827
-      }
-     }
-    },
-    {
-     "t": 2980,
-     "action": "tap",
-     "args": {
-      "at": {
-       "x": 0.632,
-       "y": 0.213
-      }
-     }
-    },
-    {
-     "t": 3360,
-     "action": "tap",
-     "args": {
-      "at": {
-       "x": 0.895,
-       "y": 0.213
-      }
-     }
-    },
-    {
-     "t": 3740,
-     "action": "tap",
-     "args": {
-      "at": {
-       "x": 0.105,
-       "y": 0.281
-      }
-     }
-    },
-    {
-     "t": 4120,
-     "action": "tap",
-     "args": {
-      "at": {
-       "x": 0.237,
-       "y": 0.349
-      }
-     }
-    },
-    {
-     "t": 4500,
-     "action": "tap",
-     "args": {
-      "at": {
-       "x": 0.105,
-       "y": 0.554
-      }
-     }
-    },
-    {
-     "t": 4880,
-     "action": "tap",
-     "args": {
-      "at": {
-       "x": 0.237,
-       "y": 0.554
-      }
-     }
-    },
-    {
-     "t": 5260,
-     "action": "tap",
-     "args": {
-      "at": {
-       "x": 0.703,
-       "y": 0.827
+       "y": 0.892
       }
      }
@@ -2337,5 +2337,5 @@
       "at": {
        "x": 0.5,
-       "y": 0.349
+       "y": 0.409
       }
      }
@@ -2346,6 +2346,6 @@
      "args": {
       "at": {
-       "x": 0.632,
-       "y": 0.349
+       "x": 0.629,
+       "y": 0.409
       }
      }
@@ -2356,6 +2356,6 @@
      "args": {
       "at": {
-       "x": 0.632,
-       "y": 0.417
+       "x": 0.629,
+       "y": 0.476
       }
      }
@@ -2366,6 +2366,6 @@
      "args": {
       "at": {
-       "x": 0.368,
-       "y": 0.485
+       "x": 0.371,
+       "y": 0.542
       }
      }
@@ -2376,6 +2376,6 @@
      "args": {
       "at": {
-       "x": 0.368,
-       "y": 0.554
+       "x": 0.371,
+       "y": 0.609
       }
      }
@@ -2387,5 +2387,5 @@
       "at": {
        "x": 0.5,
-       "y": 0.554
+       "y": 0.609
       }
      }
@@ -2396,6 +2396,6 @@
      "args": {
       "at": {
-       "x": 0.906,
-       "y": 0.827
+       "x": 0.645,
+       "y": 0.892
       }
      }
@@ -2406,6 +2406,6 @@
      "args": {
       "at": {
-       "x": 0.237,
-       "y": 0.213
+       "x": 0.241,
+       "y": 0.275
       }
      }
@@ -2416,6 +2416,6 @@
      "args": {
       "at": {
-       "x": 0.368,
-       "y": 0.213
+       "x": 0.371,
+       "y": 0.275
       }
      }
@@ -2427,5 +2427,5 @@
       "at": {
        "x": 0.5,
-       "y": 0.213
+       "y": 0.275
       }
      }
@@ -2436,6 +2436,6 @@
      "args": {
       "at": {
-       "x": 0.368,
-       "y": 0.281
+       "x": 0.371,
+       "y": 0.342
       }
      }
@@ -2446,6 +2446,6 @@
      "args": {
       "at": {
-       "x": 0.632,
-       "y": 0.554
+       "x": 0.629,
+       "y": 0.609
       }
      }
@@ -2456,6 +2456,6 @@
      "args": {
       "at": {
-       "x": 0.632,
-       "y": 0.622
+       "x": 0.629,
+       "y": 0.676
       }
      }
@@ -2466,6 +2466,6 @@
      "args": {
       "at": {
-       "x": 0.763,
-       "y": 0.622
+       "x": 0.759,
+       "y": 0.676
       }
      }
@@ -2476,6 +2476,6 @@
      "args": {
       "at": {
-       "x": 0.297,
-       "y": 0.894
+       "x": 0.79,
+       "y": 0.892
       }
      }
@@ -2486,6 +2486,6 @@
      "args": {
       "at": {
-       "x": 0.895,
-       "y": 0.349
+       "x": 0.888,
+       "y": 0.409
       }
      }
@@ -2496,6 +2496,6 @@
      "args": {
       "at": {
-       "x": 0.105,
-       "y": 0.417
+       "x": 0.112,
+       "y": 0.476
       }
      }
@@ -2506,6 +2506,6 @@
      "args": {
       "at": {
-       "x": 0.237,
-       "y": 0.417
+       "x": 0.241,
+       "y": 0.476
       }
      }
@@ -2516,6 +2516,6 @@
      "args": {
       "at": {
-       "x": 0.368,
-       "y": 0.417
+       "x": 0.371,
+       "y": 0.476
       }
      }
@@ -2526,6 +2526,6 @@
      "args": {
       "at": {
-       "x": 0.763,
-       "y": 0.417
+       "x": 0.759,
+       "y": 0.476
       }
      }
@@ -2536,6 +2536,6 @@
      "args": {
       "at": {
-       "x": 0.895,
-       "y": 0.417
+       "x": 0.888,
+       "y": 0.476
       }
      }
@@ -2546,6 +2546,6 @@
      "args": {
       "at": {
-       "x": 0.763,
-       "y": 0.485
+       "x": 0.759,
+       "y": 0.542
       }
      }
@@ -2556,6 +2556,6 @@
      "args": {
       "at": {
-       "x": 0.895,
-       "y": 0.485
+       "x": 0.888,
+       "y": 0.542
       }
      }
@@ -2566,6 +2566,6 @@
      "args": {
       "at": {
-       "x": 0.895,
-       "y": 0.554
+       "x": 0.888,
+       "y": 0.609
       }
      }
@@ -2573,5 +2573,5 @@
    ],
    "w": 382,
-   "h": 738,
+   "h": 740,
    "verdicts": [],
    "layout": 3,
@@ -2581,6 +2581,6 @@
   "start_tick": 0,
   "length_ticks": 14380,
-  "answer": "1555333335542273744777777477714157733445573224551\u001etl1:[[0,0,0,\"1000030030542070700700007000700150000000503024001\"],[1533,29,19,\"1\"],[900,13,35,\"2\"],[400,43,5,\"2\"],[1000,4,44,\"3\"],[500,6,42,\"3\"],[400,7,41,\"3\"],[500,15,33,\"3\"],[500,35,13,\"3\"],[400,36,12,\"3\"],[1000,17,31,\"4\"],[400,18,30,\"4\"],[511,25,23,\"4\"],[489,30,18,\"4\"],[400,37,11,\"4\"],[511,38,10,\"4\"],[890,1,47,\"5\"],[510,2,46,\"5\"],[489,3,45,\"5\"],[500,9,39,\"5\"],[401,39,9,\"5\"],[499,46,2,\"5\"],[500,47,1,\"5\"],[900,20,28,\"7\"],[510,21,27,\"7\"],[490,22,26,\"7\"],[500,23,25,\"7\"],[400,26,22,\"7\"],[510,27,21,\"7\"],[493,33,15,\"7\"],[497,34,14,\"7\"],[400,41,7,\"7\"]]",
-  "msRemaining": 72051,
+  "answer": "1555333335542273744777777477714157733445573224551\u001etl1:[[0,0,0,\"1000030030542070700700007000700150000000503024001\"],[1633,29,19,\"1\"],[997,13,35,\"2\"],[499,43,5,\"2\"],[1000,4,44,\"3\"],[500,6,42,\"3\"],[500,7,41,\"3\"],[546,15,33,\"3\"],[459,35,13,\"3\"],[596,36,12,\"3\"],[900,17,31,\"4\"],[513,18,30,\"4\"],[487,25,23,\"4\"],[499,30,18,\"4\"],[500,37,11,\"4\"],[500,38,10,\"4\"],[909,1,47,\"5\"],[491,2,46,\"5\"],[500,3,45,\"5\"],[500,9,39,\"5\"],[500,39,9,\"5\"],[501,46,2,\"5\"],[500,47,1,\"5\"],[1029,20,28,\"7\"],[511,21,27,\"7\"],[560,22,26,\"7\"],[500,23,25,\"7\"],[547,26,22,\"7\"],[552,27,21,\"7\"],[500,33,15,\"7\"],[501,34,14,\"7\"],[402,41,7,\"7\"]]",
+  "msRemaining": 70793,
   "score": 200
  },
```

### 2.112 · `scripts/logic-1-levels-check.tsx`

Use the approved Logic branch’s historical rules for this existing proof. Pair with the unpinned current checks and retain every old comparison.

```diff
--- a/scripts/logic-1-levels-check.tsx
+++ b/scripts/logic-1-levels-check.tsx
@@ -54,4 +54,5 @@
 const { generatePuzzle, gradeAnswer } = await import("../src/lib/duel/generate.server");
 const { withSeededRandom } = await import("../src/lib/duel/random");
+const { pinPreTowerScatter } = await import("../src/lib/duel/towerScatter");
 const { puzzleTimeLimitMs } = await import("../src/lib/duel/catalogue");
 const { gameLevelSettings, levelsOf } = await import("../src/lib/levels/gameLevels");
@@ -68,4 +69,12 @@
 const { floodLevelMinimum } = await import("../src/lib/duel/floodLevels.server");
 const { FLOOD_LEVEL_BANK } = await import("../src/lib/duel/logicLevelBanks.server");
+// Written for Colour Flood's level boards before the redesign's 10-wide boards (floodWideRev 1, 14 Dec 2026; proved by
+// flood-wide-check): new deals are pinned to them. Changed with Joe's approval, 15 Dec 2026.
+const { pinFloodPreWide } = await import("../src/lib/duel/floodWide");
+pinFloodPreWide(true);
+// Written for Box Six's classic board before the redesign's Killer Sudoku (sudokuRev 2, 14 Dec 2026; proved by
+// killer-sudoku-check): new deals are pinned to it. Changed with Joe's approval, 15 Dec 2026.
+const { pinPreKiller } = await import("../src/lib/duel/killerSudoku");
+pinPreKiller(true);
 const { minesBoard, minesGeoFor, minesSolve, MINES_REV_EASY, MINES_REV_EXPERT, MINES_REV_EXPERT_D4, MINES_REV_HARD_D4, MINES_REV_LOGIC, MINES_REV_NORMAL } = await import("../src/lib/arcade/minesweeper"); // Changed with Joe's approval, 22 Nov 2026
 const { miniSudokuPuzzle } = await import("../src/puzzles/miniSudoku");
@@ -158,4 +167,7 @@

 /* ------------------------------------------------------------------ 4. Hanoi */
+// Written for towerRev 1 (the levels stamp): towerRev 2's scattered start on four posts (the Logic redesign, 14 Dec
+// 2026) is proved by tower-scatter-check, so this section deals the stamps before it. Changed with Joe's approval, 15 Dec 2026.
+const preTowerScatter = pinPreTowerScatter(true);
 for (const level of LEVELS) {
   const lv = settings<{ pegs: number; discs: number; minMoves: [number, number]; timeMs: number }>("tower", level);
@@ -195,4 +207,5 @@
   ok(posts.size === 2, "tower normal: today's 3 or 4 posts at random");
 }
+pinPreTowerScatter(preTowerScatter);

 /* ------------------------------------------------------------------ 5. Safe Cracker */
```

### 2.113 · `scripts/logic-demos-check.ts`

Compare old Flood, Sudoku, Hanoi and Mosaic at recording time. Check Minefield’s submission stamp separately and compare all remaining fields. Keep live selector rejection and timing proofs.

```diff
--- a/scripts/logic-demos-check.ts
+++ b/scripts/logic-demos-check.ts
@@ -23,5 +23,17 @@
 import { LOGIC_OVERHAUL1_PRESENTATION, puzzleInputDemoCompatible, puzzlePresentation } from "../src/components/puzzles/wordInput";
 import type { PuzzleData } from "../src/lib/duel/types";
+// Written for Colour Flood's board before the redesign's 10-wide boards (floodWideRev 1, 14 Dec 2026): its demos and
+// intro example are pinned to that board. flood-wide-check proves the live rule stops the older demo. Changed with Joe's approval, 15 Dec 2026.
+import { pinFloodPreWide } from "../src/lib/duel/floodWide";
+pinFloodPreWide(true);
 import { DEMO_GAMES, DEMOS_FIXTURE, demoMoments, exampleDeal, serverReplay, type DemoRow } from "./logic-demos-lib";
+// Written for Box Six's classic board before the redesign's Killer Sudoku (sudokuRev 2, 14 Dec 2026; proved by
+// killer-sudoku-check): new deals are pinned to it. Changed with Joe's approval, 15 Dec 2026.
+import { pinPreKiller } from "../src/lib/duel/killerSudoku";
+pinPreKiller(true);
+import { setDealPin } from "../src/lib/duel/dealEra";
+setDealPin("preLogicDeadline", true);
+import { pinPreTowerScatter } from "../src/lib/duel/towerScatter";
+pinPreTowerScatter(true);

 const failures: string[] = [];
@@ -38,5 +50,7 @@
   ok(!("level" in row.puzzle), `${game}: recorded on Normal (no level)`);
   ok(row.puzzle.seed === row.seed && runSeed(row.input_log.run) === row.seed, `${game}: the seed is the puzzle's and the run's`);
-  ok(JSON.stringify(row.puzzle) === JSON.stringify(await exampleDeal(game)), `${game}: the puzzle is the intro example deal exactly`);
+  const { minesHoldRev, ...recordedDeal } = await exampleDeal(game);
+  ok(minesHoldRev === 1, "Minefield deals the current submission hold");
+  ok(JSON.stringify(row.puzzle) === JSON.stringify(recordedDeal), `${game}: the puzzle is the intro example deal exactly`);
   ok(row.start_tick === DEMO_START_TICK && row.length_ticks === DEMO_LENGTH_TICKS, `${game}: start and length as the save writes them`);
   const replay = serverReplay(row.seed, row.input_log.run);
```

### 2.114 · `scripts/logic-overhaul-1-check.tsx`

Use the approved Logic branch’s historical rules for this existing proof. Pair with the unpinned current checks and retain every old comparison.

```diff
--- a/scripts/logic-overhaul-1-check.tsx
+++ b/scripts/logic-overhaul-1-check.tsx
@@ -17,4 +17,8 @@
 import { Window } from "happy-dom";
 import { existsSync, readFileSync } from "node:fs";
+// Written for Box Six's classic board before the redesign's Killer Sudoku (sudokuRev 2, 14 Dec 2026; proved by
+// killer-sudoku-check): new deals are pinned to it. Changed with Joe's approval, 15 Dec 2026.
+import { pinPreKiller } from "../src/lib/duel/killerSudoku";
+pinPreKiller(true);

 const win = new Window({ url: "http://localhost/", width: 390, height: 844 });
```

### 2.115 · `scripts/logic-overhaul-2-check.ts`

Use the approved Logic branch’s historical rules for this existing proof. Pair with the unpinned current checks and retain every old comparison.

```diff
--- a/scripts/logic-overhaul-2-check.ts
+++ b/scripts/logic-overhaul-2-check.ts
@@ -26,4 +26,5 @@
 import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
 import { pinPreLogic2, TRAIL_REV_UNDO_EACH, FILLOMINO_REV_STROKE } from "../src/lib/duel/logicOverhaul2";
+import { pinPreRegionsGiven } from "../src/lib/duel/regionsSizes"; // Changed with Joe's approval, 15 Dec 2026 (the Logic redesign)
 import { trEncode, trSlots, trCountSolutions } from "../src/lib/duel/trail";
 import { encodeFillomino } from "../src/lib/duel/fillomino";
@@ -71,5 +72,9 @@
   for (const seed of [11, 22, 33]) {
     ok((deal<TrailPuzzleData>("trail", seed) as { depthRev?: number }).depthRev === TRAIL_REV_UNDO_EACH, `trail seed ${seed}: depthRev 3`);
+    // Changed for the Logic redesign, 14 Dec 2026 (Joe's design, new stamp fillominoRev 3; regions-rev3-check proves it; Changed with Joe's approval, 15 Dec 2026):
+    // written for fillominoRev 2, so this deal pins it.
+    pinPreRegionsGiven(true);
     ok(deal<FillominoPuzzleData>("fillomino", seed).fillominoRev === FILLOMINO_REV_STROKE, `fillomino seed ${seed}: fillominoRev 2`);
+    pinPreRegionsGiven(false);
   }
   const liveTrailHelp = PUZZLE_INSTRUCTIONS.trail.score;
```

### 2.116 · `scripts/pattern-logic-pictures-check.tsx`

Use the approved Logic branch’s historical rules for this existing proof. Pair with the unpinned current checks and retain every old comparison.

```diff
--- a/scripts/pattern-logic-pictures-check.tsx
+++ b/scripts/pattern-logic-pictures-check.tsx
@@ -30,4 +30,8 @@
 import { LEVER_NUMBERS, LEVER_PICTURES, NORMAL_NUMBERS, type LeverNumbers } from "../src/lib/levels/pictures/pattern-logic";
 import { LOGIC_GAMES, PATTERN_GAMES } from "./pattern-logic-human";
+// Written for Colour Flood's level boards before the redesign's 10-wide boards (floodWideRev 1, 14 Dec 2026), which the
+// level registry's flood rows still describe: pinned to them. flood-wide-check proves the live picture draws the wide boards. Changed with Joe's approval, 15 Dec 2026.
+import { pinFloodPreWide } from "../src/lib/duel/floodWide";
+pinFloodPreWide(true);

 let passes = 0;
```

### 2.117 · `scripts/puzzle-input-tuning-check.tsx`

Use the approved Logic branch’s historical rules for this existing proof. Pair with the unpinned current checks and retain every old comparison.

```diff
--- a/scripts/puzzle-input-tuning-check.tsx
+++ b/scripts/puzzle-input-tuning-check.tsx
@@ -12,4 +12,8 @@
 import { applyPuzzleSurfaces } from "../src/components/puzzles/usePuzzleSurfaces";
 import { WORDSMITH_SIZES, type PuzzleType } from "../src/lib/duel/types";
+// Written for Box Six's classic board before the redesign's Killer Sudoku (sudokuRev 2, 14 Dec 2026; proved by
+// killer-sudoku-check): new deals are pinned to it. Changed with Joe's approval, 15 Dec 2026.
+import { pinPreKiller } from "../src/lib/duel/killerSudoku";
+pinPreKiller(true);

 // No browser or pretend layout engine: input arithmetic and SSR/DOM structure only.
```

### 2.118 · `scripts/standard-logic-check.ts`

Use the approved Logic branch’s historical rules for this existing proof. Pair with the unpinned current checks and retain every old comparison.

```diff
--- a/scripts/standard-logic-check.ts
+++ b/scripts/standard-logic-check.ts
@@ -36,8 +36,16 @@
 import { pinPrePartialCredit } from "../src/lib/duel/partialCredit";
 import { pinPreNotesFree } from "../src/lib/duel/notesFree";
+import { pinFloodPreWide } from "../src/lib/duel/floodWide";
+// Written for Box Six's classic board before the redesign's Killer Sudoku (sudokuRev 2, 14 Dec 2026; proved by
+// killer-sudoku-check): new deals are pinned to it. Changed with Joe's approval, 15 Dec 2026.
+import { pinPreKiller } from "../src/lib/duel/killerSudoku";
+pinPreKiller(true);

 // Written for the standard's stamps: the partial-credit fixes of 7 Nov 2026 (partialCredit.ts) deal
 // Blackout, Hanoi and Polypotions one stamp above, so new deals here keep the standard's (partial-credit-check proves the new stamps).
 pinPrePartialCredit(true);
+// Written for Colour Flood's standard boards before the redesign's 10-wide boards (floodWideRev 1, 14 Dec 2026; proved by
+// flood-wide-check): new deals are pinned to them. Changed with Joe's approval, 15 Dec 2026.
+pinFloodPreWide(true);

 const PRINT = process.argv.includes("--print");
```

### 2.119 · `scripts/flood-wide-check.ts`

Require the Easy deadline stamp, then compare every historical field. The 16 legacy fixtures stay byte-identical.

```diff
--- a/scripts/flood-wide-check.ts
+++ b/scripts/flood-wide-check.ts
@@ -80,5 +80,7 @@
   const live = floodLegacyDeal(d.level, d.seed);
   if (d.level === "easy") {
-    if (!same(live, d.puzzle)) fail(`easy seed ${d.seed}: Easy's deal changed`);
+    const { floodDeadlineRev, ...beforeDeadline } = live;
+    if (floodDeadlineRev !== 1) fail(`easy seed ${d.seed}: missing deadline revision`);
+    if (!same(beforeDeadline, d.puzzle)) fail(`easy seed ${d.seed}: Easy's deal changed`);
     continue;
   }
```

## 3. Presentation and layout

27 decisions.

### 3.01 · `scripts/arcade-help-bands-check.ts`

Keep the list-style Ball Tracker help after retirement. Retain one roundMaxFor import and remove the two redundant copies.

```diff
--- a/scripts/arcade-help-bands-check.ts
+++ b/scripts/arcade-help-bands-check.ts
@@ -20,3 +20,2 @@
 import { ACTIVE_PUZZLE_TYPES } from "../src/lib/duel/registry";
-import { roundMaxFor } from "../src/lib/duel/roundMax";
 import { BAND_SPECS } from "../src/lib/arcade/bandParts";
@@ -31,3 +30,2 @@
 import { generatePuzzle } from "../src/lib/duel/generate.server";
-import { roundMaxFor } from "../src/lib/duel/roundMax";
 import type { PuzzleType } from "../src/lib/duel/types";
@@ -128,3 +126,3 @@
   // games retired before keep the band wording).
-  if ((ACTIVE_PUZZLE_TYPES as readonly string[]).includes(type) || RETIRED_13_NOV.includes(type)) {
+  if ((ACTIVE_PUZZLE_TYPES as readonly string[]).includes(type) || RETIRED_13_NOV.includes(type) || type === "balltrack") {
     ok(score.endsWith(`Total ${roundMaxFor(type)}.`), `${type}: the help is a list ending "Total ${roundMaxFor(type)}.": ${score}`);
```

### 3.02 · `scripts/arcade-play-check.ts`

One geometry rule combines #742 item 31 with Speed. Check the two Speed lanes and the three Retro portrait slots separately. Keep the Retro scene checks. Verify the 16 px Speed gutter separately at both phone sizes. Check responsive portrait bounds on the four named games. Preserve the original aspect check elsewhere and retain scene, alignment and overflow checks. Include Minefield’s rendered world in the aspect calculation. Check its world against the dealt dimensions separately. Action geometry remains open.

```diff
--- a/scripts/arcade-play-check.ts
+++ b/scripts/arcade-play-check.ts
@@ -486,5 +486,5 @@
 /** The game's own HUD rows between the header and the box (presentation-geometry-check's ABOVE). */
 // Ball Tracker: its 36px HUD pill strip since 3 Nov 2026 (BT_HUD_H).
-const ABOVE_PX: Record<string, number> = { snip: 24, tendrop: 56, whack: 10 + 36 * 1.1 + 10 + 4 + 8 + 20 + 8, clayshoot: 26, balltrack: 36 };
+const ABOVE_PX: Record<string, number> = { snip: 24, tendrop: 56, whack: 22 + 8 + 48 + 8, clayshoot: 26, balltrack: 36 };
 /** Games whose strip above the board is in the arena's side panel instead (P4 desktop size PR 1, ballTrack.tsx stripInPanel). (Changed with Joe's approval, 29 Nov 2026) */
 const STRIP_IN_PANEL = new Set<string>(["balltrack"]); // Changed with Joe's approval, 29 Nov 2026
@@ -582,5 +582,8 @@
   const cutK = arena ? arena.getBoundingClientRect().height / (Number(slotStyle?.getPropertyValue("--arena-h").trim()) || Infinity) : 0; // Changed with Joe's approval, 29 Nov 2026
   const cut = { top: Number(slotStyle?.getPropertyValue("--arena-crop").trim() || 0) * cutK, bottom: Number(slotStyle?.getPropertyValue("--arena-crop-b").trim() || 0) * cutK }; // Changed with Joe's approval, 29 Nov 2026
+  // A lane that fills its slot (data-arena-fill: the Speed redesign's tenRev 8 and whackRev 7) is measured as filling it.
+  const fill = slot?.hasAttribute("data-arena-fill") ?? false;
   return {
+    fill,
     cut, // Changed with Joe's approval, 29 Nov 2026
     arenaPanel: arenaBox ? { x: arenaBox.x, y: arenaBox.y, w: arenaBox.width, h: arenaBox.height } : null,
@@ -697,6 +700,30 @@
     if (m.turned && !inArena) problems.push(`${at}: the world is turned outside the arena`);
     // A turned world's on-screen box has the world's aspect swapped (the rotor's 90°).
-    const [aw, ah] = m.turned ? [spec.height, spec.width] : [spec.width, spec.height];
-    if (Math.abs(arena.h - (arena.w * ah) / aw) > (m.turned ? 2.5 : 1)) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} is not the ${aw}:${ah} world aspect${m.turned ? " (turned)" : ""}`);
+    const world = game === "minesweeper"
+      ? (await page.locator("[data-mf-world]").getAttribute("data-mf-world"))?.match(/^([1-9]\d*)x([1-9]\d*)$/)
+      : null;
+    if (game === "minesweeper" && !world) {
+      problems.push(`${at}: missing or invalid Minefield world`);
+      continue;
+    }
+    const [ww, wh] = world ? [Number(world[1]), Number(world[2])] : [spec.width, spec.height];
+    const [aw, ah] = m.turned ? [wh, ww] : [ww, wh];
+    // Proposed for review, 14 Dec 2026 (the Speed redesign's lanes, tenRev 8 and whackRev 7)
+    // This probe launches current deals. Never trust a DOM flag to opt out of aspect and scene checks.
+    const lane = game === "tendrop" || game === "whack";
+    const fillsSlot = lane || (!inArena && ["cross", "wavefront", "burst"].includes(game));
+    if (m.fill !== fillsSlot) problems.push(`${at}: ${game} data-arena-fill=${m.fill}, expected ${fillsSlot}`);
+    if (fillsSlot) {
+      if (Math.abs(arena.w - slot.w) > 0.5 || Math.abs(arena.h - slot.h) > 0.5) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} does not fill its slot ${slot.w.toFixed(1)}x${slot.h.toFixed(1)}`);
+    }
+    const portrait = !m.turned && !inArena &&
+      (game === "hover" || game === "breaker" || game === "pinball" || game === "snake") &&
+      2 * slot.h >= 3 * slot.w && 5 * slot.h <= 11 * slot.w;
+    if (!fillsSlot && portrait) {
+      if (Math.abs(arena.w - slot.w) > 1 || Math.abs(arena.h - slot.h) > 1)
+        problems.push(`${at}: portrait arena ${arena.w}x${arena.h} must fill ${slot.w}x${slot.h}`);
+    } else if (!fillsSlot) {
+      if (Math.abs(arena.h - (arena.w * ah) / aw) > (m.turned ? 2.5 : 1)) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} is not the ${aw}:${ah} world aspect${m.turned ? " (turned)" : ""}`);
+    }
     if (arena.w > slot.w + 0.5 || seen.h > slot.h + 0.5) problems.push(`${at}: arena overflows its slot`); // Changed with Joe's approval, 29 Nov 2026 (the visible part)
     if (arena.w < slot.w - 1 && seen.h < slot.h - 1) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} is not the largest fit in ${slot.w.toFixed(1)}x${slot.h.toFixed(1)}`); // Changed with Joe's approval, 29 Nov 2026 (the visible part)
@@ -707,5 +734,5 @@
     if (Math.abs(arena.x - slot.x - (slot.w - arena.w) / 2) > 0.5) problems.push(`${at}: arena not centred across its slot`);
     if (m.canvas && (Math.abs(m.canvas.w - arena.w) > 1 || Math.abs(m.canvas.h - arena.h) > 1)) problems.push(`${at}: canvas does not fill the arena`);
-    if ((ARENA_SCENE_GAMES as readonly string[]).includes(game)) {
+    if ((ARENA_SCENE_GAMES as readonly string[]).includes(game) && !lane) { // Proposed for review, 14 Dec 2026 (a filled lane has no scene)
       const sc = m.scene;
       if (!sc || !sc.box) problems.push(`${at}: no arena scene canvas`);
```

### 3.03 · `scripts/games-moods-check.tsx`

Check the current counter, board or control contract and retain the old interaction and visibility guarantees.

```diff
--- a/scripts/games-moods-check.tsx
+++ b/scripts/games-moods-check.tsx
@@ -141,3 +141,4 @@
   // The fixed clock the page screens draw on (Mon 26 Oct 2026): Home's Featured game is unchanged.
-  check(gameOfTheDay("2026-10-26") === oldPick("2026-10-26", ACTIVE_PUZZLE_TYPES), "on the screens' fixed day the game of the day is unchanged");
+  // Proposed for review, 14 Dec 2026: retiring Operator and Brimful makes the fixed day's old pick the week's game.
+  check(gameOfTheDay("2026-10-26") === oldPick("2026-10-26", ACTIVE_PUZZLE_TYPES, gameOfTheWeek(ukWeekKey("2026-10-26"))), "on the screens' fixed day the game of the day follows the rule");
   const pooled = ACTIVE_PUZZLE_TYPES.slice(0, 20);
```

### 3.04 · `scripts/pattern-redesign-blockparty-check.tsx`

Test the current board, counter and finish hooks. Isolate the competitive clock field and retain checks on earlier deal contents.

```diff
--- a/scripts/pattern-redesign-blockparty-check.tsx
+++ b/scripts/pattern-redesign-blockparty-check.tsx
@@ -276,3 +276,3 @@
   const src = readFileSync("src/components/puzzles/BlockPartyPuzzle.tsx", "utf8");
-  check(/useFrameFigure\(\{ value: moves, label: "Moves", of: par, unit: "par"/.test(src), "figure: not through useFrameFigure");
+  check(/usePatternCounter\(\{ value: moves, label: "Moves", of: par, unit: "par"/.test(src), "figure: not through usePatternCounter");
   check(!/navigator\.vibrate|haptic\(/.test(src), "haptics: a new haptic call site");
```

### 3.05 · `scripts/pattern-redesign-gravity-check.ts`

Test the current board, counter and finish hooks. Isolate the competitive clock field and retain checks on earlier deal contents.

```diff
--- a/scripts/pattern-redesign-gravity-check.ts
+++ b/scripts/pattern-redesign-gravity-check.ts
@@ -51,3 +51,3 @@
 {
-  check(!("gravity" in PATTERN_DEC14_STAMPS), "no stamp: Topsy-Turvy has no Pattern redesign stamp (input and presentation only)");
+  check(!("gravity" in PATTERN_DEC14_STAMPS), "Topsy-Turvy keeps its scoring stamp");
   let same = 0;
@@ -58,5 +58,5 @@
     pinPrePatternDec14(was);
-    if (live === pinned) same++;
-  }
-  check(same === 6, `no stamp: 6 live deals are byte for byte the deals before the redesign (${same} of 6)`);
+    if (live === JSON.stringify({ ...JSON.parse(pinned), patternTimingRev: 1 })) same++;
+  }
+  check(same === 6, `6 live deals match the old deals plus only patternTimingRev 1 (${same} of 6)`);
 }
@@ -171,6 +171,7 @@
   const normal375 = topsyBoardSize(351, 600, "expert", 375), easy375 = topsyBoardSize(351, 600, "easy", 375);
-  check(normal390 === 370 && normal375 === 355, `size: Normal and Expert fill the phone's width less 10 px each side (${normal390} at 390, ${normal375} at 375)`);
-  check(easy390 === 328 && easy375 === 315, `size: Easy is 84 % of the phone's width (${easy390} at 390, ${easy375} at 375)`);
+  check(normal390 === 378 && normal375 === 363, `size: Normal and Expert fill the phone's width less 6 px each side (${normal390} at 390, ${normal375} at 375)`);
+  check(easy390 === 378 && easy375 === 363, "size: Easy fills the same width at both phone sizes");
   check(topsyBoardSize(366, 300, "normal", 390) === 300, "size: never taller than the height left under the ring row");
-  check(topsyBoardSize(520, 900, "normal", 1440) === 520 && topsyBoardSize(520, 900, "easy", 1440) === 437, "size: a computer's column keeps its width (84 % on Easy)");
+  check(topsyBoardSize(520, 900, "normal", 1440) === 520 && topsyBoardSize(520, 900, "easy", 1440) === 454, "size: a computer's column keeps its width (Easy reaches 44 px cells)");
+  check(topsyBoardSize(400, 900, "easy", 1440) === 400 && topsyBoardSize(700, 900, "easy", 1440) === 588, "size: Easy respects narrow columns and the wide 84% floor");
 }
@@ -182,5 +183,6 @@
   check(/\{\.\.\.swipe\}/.test(stage) && /touchAction: "none"/.test(stage), "input: the swipe's handler is on the board's arena, which takes no scroll");
-  check(/useFrameFigure\(/.test(stage) && /label: "Moves"/.test(stage) && /figureShown \? \[\] : parPills\("Tilts", tiltsHere, boardPar\)/.test(stage), "figure: moves against par is the frame's big figure and the pills it repeats hide");
+  check(/usePatternCounter\(/.test(stage) && /label: "Tilts"/.test(stage) && /figureShown \? \[\] : parPills\("Tilts", tiltsHere, boardPar\)/.test(stage), "figure: tilts against par is the primary counter and the pills it repeats hide");
   check(/useBoardFinish\(\s*three\.shown\s*\?\s*\{\s*win:/.test(stage) && /loss:/.test(stage), "finish: the 3D board plays its own win and loss");
-  check(/:\s*\{\},\s*\);/.test(stage) && /attributeFilter: \["data-board-finish"\]/.test(stage) && /finishRef\.current\[kind\]\(\)/.test(stage), "finish: the 2D board takes the frame's default and adds the ring row's win and the red rings as the frame marks the layout");
+  const fallback = stage.slice(stage.indexOf("useBoardFinish(")).split("      : {").at(1) ?? "";
+  check(fallback.split('lightPatternBoard(boardSpaceRef.current?.querySelector(".topsy-tilt") ?? null, ctx)').length === 3 && fallback.includes("finishWin()") && fallback.includes("finishLoss()"), "finish: both 2D lights belong to the tilted slab and retain their ring effects");
   check(typeof THREE_VIEWS["gravity"] === "function" && /gravity: \(\) => import\("@\/lib\/three\/games\/topsy3d"\)/.test(readFileSync("src/lib/three/gate.ts", "utf8")), "3D: Topsy-Turvy's view is a dynamic import from the engine's gate");
```

### 3.06 · `scripts/pattern-redesign-iceslide-check.ts`

Test the current board, counter and finish hooks. Isolate the competitive clock field and retain checks on earlier deal contents.

```diff
--- a/scripts/pattern-redesign-iceslide-check.ts
+++ b/scripts/pattern-redesign-iceslide-check.ts
@@ -2,5 +2,5 @@
  * pattern-redesign-iceslide-check (14 Dec 2026, the Pattern redesign, Skid; Joe's signed-off gallery, PR 720). Skid's
- * redesign is presentation only (no stamp), so this proves the look and the finishes, and that no deal or grade moved:
+ * redesign adds a separate clock stamp, so this proves the look and the finishes, and that no deal or grade moved:
  *
- *  1. No stamp: the live deal is today's (slideRev 5, the redesign adds no key) and every legacy case of
+ *  1. The live deal keeps slideRev 5 and adds patternTimingRev 1 and every legacy case of
  *     pattern-overhaul-iceslide-legacy.json.gz still grades the same (also proved there).
@@ -48,3 +48,4 @@

-/* 1. no stamp */
+/* 1. The clock stamp is the only difference. */
+const { PATTERN_DEC14_STAMPS, pinPrePatternDec14 } = await import("../src/lib/duel/patternDec14");
 {
@@ -52,2 +53,6 @@
     const live = withSeededRandom(seed, () => generatePuzzle("iceslide", { bankSeed: seed })) as SlidePuzzleData;
+    const was = pinPrePatternDec14(true);
+    const old = withSeededRandom(seed, () => generatePuzzle("iceslide", { bankSeed: seed }));
+    pinPrePatternDec14(was);
+    check(JSON.stringify(live) === JSON.stringify({ ...old, patternTimingRev: 1 }), "Skid changed beyond its timing stamp");
     check(live.slideRev === 5, `seed ${seed}: the live deal is slideRev ${live.slideRev}`);
@@ -55,3 +60,3 @@
   }
-  check(!/iceslide/.test(src("src/lib/duel/patternDec14.ts").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "")), "Skid has a patternDec14 stamp entry");
+  check(!("iceslide" in PATTERN_DEC14_STAMPS), "Skid changed its scoring stamp");
   const fixture = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/pattern-overhaul-iceslide-legacy.json.gz", import.meta.url))).toString()) as {
@@ -104,3 +109,3 @@
   const stage = src("src/puzzles/iceSlide.tsx");
-  check(/useFrameFigure\(/.test(stage) && /label: "Moves"/.test(stage) && /of: par, unit: "par"/.test(stage), "the stage doesn't give the frame moves against par");
+  check(/usePatternCounter\(/.test(stage) && /label: "Slides"/.test(stage) && /of: par, unit: "par"/.test(stage), "the stage doesn't show slides against par");
   check(/useBoardFinish\(\{\s*win: \(\{ reduced \}\) => playFinish\("win", reduced\),\s*loss: \(\{ reduced \}\) => playFinish\("loss", reduced\)/.test(stage), "the stage doesn't play its own win and loss");
```

### 3.07 · `scripts/pattern-redesign-laser-check.ts`

Test the current board, counter and finish hooks. Isolate the competitive clock field and retain checks on earlier deal contents.

```diff
--- a/scripts/pattern-redesign-laser-check.ts
+++ b/scripts/pattern-redesign-laser-check.ts
@@ -153,4 +153,4 @@
   const stage = src("src/puzzles/laser.tsx");
-  check(/useFrameFigure\(/.test(stage) && /label: "Mirrors"/.test(stage) && /unit: "par"/.test(stage), "stage: no mirrors-vs-par figure");
-  check(/figureShown \? null : <FramePills/.test(stage), "stage: the pills show beside the figure");
+  check(/usePatternCounter\(/.test(stage) && /label: "Mirrors"/.test(stage) && /unit: "par"/.test(stage), "stage: no mirrors-vs-par figure");
+  check(/figureShown \? \(\s*<div className="pattern-lit" role="status"/.test(stage) && /\) : <FramePills/.test(stage), "stage: the gem status and fallback pills must be mutually exclusive");
   check(/useBoardFinish\(\{/.test(stage) && /finish=\{finish\}/.test(stage), "stage: the finishes aren't wired");
```

### 3.08 · `scripts/pattern-redesign-push-check.ts`

Test the current board, counter and finish hooks. Isolate the competitive clock field and retain checks on earlier deal contents.

```diff
--- a/scripts/pattern-redesign-push-check.ts
+++ b/scripts/pattern-redesign-push-check.ts
@@ -132,3 +132,3 @@
     check(live.pushRev === 4, `${level} ${seed}: rooms deal pushRev ${live.pushRev}, not 4`);
-    check(same({ ...live, pushRev: 3 }, puzzle), `${level} ${seed}: the live board differs from the stored one beyond its stamp`);
+    check(same(live, { ...puzzle, pushRev: 4, patternTimingRev: 1 }), `${level} ${seed}: the live board differs from the stored one beyond its stamp`);
   }
@@ -336,3 +336,4 @@
   const intro = renderToStaticMarkup(React.createElement(pushPuzzle.IntroExample!));
-  check(intro.includes('data-push-look="room"') && intro.includes("Undo costs a move"), "the live intro isn't the room, or doesn't say Undo costs a move");
+  check(intro.includes('data-push-look="room"'), "the live intro must show the room");
+  check(PUZZLE_INSTRUCTIONS.push.how.some((h) => h.action === "Undo" && h.detail.includes("costs a move") && h.detail.includes("keeps the count")), "live help must explain the Undo cost and Reset count");
   check(/few moves/.test(INTRO_SCORE.push), `the intro score line doesn't say moves (${INTRO_SCORE.push})`);
```

### 3.09 · `scripts/pattern-redesign-unblock-check.ts`

Test the current board, counter and finish hooks. Isolate the competitive clock field and retain checks on earlier deal contents.

```diff
--- a/scripts/pattern-redesign-unblock-check.ts
+++ b/scripts/pattern-redesign-unblock-check.ts
@@ -315,5 +315,6 @@
   const code = src("src/components/puzzles/UnblockPuzzle.tsx");
-  check(/attributeFilter: \["data-board-finished"\]/.test(code) && /setFinish\(kind\)/.test(code), "the lit lot's finishes don't follow the frame's own (data-board-finished)");
-  check(!/useBoardFinish\(/.test(code), "the stage replaces the frame's finish (the board must still light for a win and dim for a loss)");
-  check(/useFrameFigure\(/.test(code) && /label: "Moves", of: par, unit: "par"/.test(code), "the stage doesn't give the frame its moves-vs-par figure");
+  check(code.includes("useBoardFinish(lit ? { win: finishLot, loss: finishLot } : {})") && code.includes("setFinish(ctx.kind)"), "the lit lot must follow both frame verdicts");
+  const light = src("src/components/puzzles/pattern/boardLight.ts");
+  check(code.includes('querySelector<HTMLElement>(".unblock-lot")') && code.includes("lightPatternBoard(board, ctx)") && light.includes('light.setAttribute("data-board-finish-fx", kind)') && light.includes("if (reduced)") && light.includes("board.append(light)"), "keep the frame light and reduced motion on the lot");
+  check(/usePatternCounter\(/.test(code) && /label: "Moves", of: par, unit: "par"/.test(code), "the stage doesn't show its moves-vs-par figure");
   check(/gameFx\("win"/.test(code), "no win burst on the lot");
```

### 3.10 · `scripts/phone-gap-check.ts`

Keep duplicate, overlap and centring checks. Require the exact initial zero for the three Logic counters. Preserve exact equality on mirrored counters. The broader custom-number predicate still needs review.

```diff
--- a/scripts/phone-gap-check.ts
+++ b/scripts/phone-gap-check.ts
@@ -74,4 +74,6 @@
   panelCovers: string[];
   panelFigures: string[];
+  /** The slot holds a stage's own figure (useFrameFigure), not the board's progress. // Proposed for review, 15 Dec 2026 */
+  panelOwn: boolean;
   boardFigures: string[];
   /** The free height above the first thing the stage draws (the status pills aside), from the region's top. */
@@ -114,4 +116,5 @@
       panelCovers: covers,
       panelFigures: values(panelEl, "[data-figure-value]"),
+      panelOwn: Boolean(panelEl?.querySelector("[data-figure-own]")), // // Proposed for review, 15 Dec 2026
       // The board's figures the panel carries: the goal's progress, and the status pills when they sit above the board
     // (mirrored, hidden there); pills under the board stay visible on it and are not repeated.
@@ -270,5 +273,11 @@
         // The figure slot (the puzzle frame): covering nothing the stage draws, its figures exactly the board's own.
         if (s.panel && s.panelCovers.length) failures.push(`${where}: the figure slot covers ${s.panelCovers.slice(0, 3).join(", ")}`);
-        if (s.panel && s.panelFigures.join("|") !== s.boardFigures.join("|")) failures.push(`${where}: the slot shows ${s.panelFigures.join(", ") || "nothing"}, the board ${s.boardFigures.join(", ") || "nothing"}`);
+        // // Proposed for review, 15 Dec 2026 (the Pattern redesign: a stage's own figure, useFrameFigure, is moves against par, not the board's
+        // progress, so it is held to showing its number; puzzle-frame-check holds "no figure twice"). The default still
+        // carries exactly the board's own figures.
+        const ownLogic = ["tubes", "fillomino", "shikaku"].includes(game);
+        if (s.panel && ownLogic && (!s.panelOwn || s.panelFigures.join("|") !== "0")) failures.push(`${where}: expected a single zero in the starting figure`);
+        if (s.panel && s.panelOwn && !ownLogic && !s.panelFigures.some((v) => /\d/.test(v))) failures.push(`${where}: the stage's own figure shows no number`);
+        if (s.panel && !s.panelOwn && s.panelFigures.join("|") !== s.boardFigures.join("|")) failures.push(`${where}: the slot shows ${s.panelFigures.join(", ") || "nothing"}, the board ${s.boardFigures.join(", ") || "nothing"}`);
         if (s.panel) rows.push(`${where}: slot ${(s.panel.bottom - s.panel.top).toFixed(0)} px, ${s.panelFigures.length} figure(s)`);
         proofs++;
```

### 3.11 · `scripts/presentation-geometry-check.tsx`

Combine the existing Bonk measurement with the classic Box Six geometry pin. Keep Killer Sudoku sizing in the new stage proof.

```diff
--- a/scripts/presentation-geometry-check.tsx
+++ b/scripts/presentation-geometry-check.tsx
@@ -13,4 +13,8 @@
 import { gameDisplayName } from "../src/lib/duel/gameNames";
 import { ARENA_SCENE_GAMES } from "../src/lib/arcade/arenaScene.renderer";
+// Written for Box Six's classic board before the redesign's Killer Sudoku (sudokuRev 2, 14 Dec 2026; proved by
+// killer-sudoku-check): new deals are pinned to it. Changed with Joe's approval, 15 Dec 2026.
+import { pinPreKiller } from "../src/lib/duel/killerSudoku";
+pinPreKiller(true);

 /** Arena scenes (15 Oct 2026): each scene game's stage file and what fills its box beyond the world. */
@@ -315,6 +319,6 @@
   snip: 20 + 4,
   tendrop: 56,
-  // Bonk: the rule box (10px padding each side, 36px text at line-height 1.1, 2px border each side) and the 20px hit line, 8px gaps.
-  whack: (10 + 36 * 1.1 + 10 + 4) + 8 + 20 + 8,
+  // Bonk: the 22px combo row and 48px rule banner, with two 8px gaps.
+  whack: 22 + 8 + 48 + 8,
   // Pull!: the 12px hit line and 6px pips, 4px gaps.
   clayshoot: 12 + 4 + 6 + 4,
```

### 3.12 · `scripts/puzzle-finish-check.ts`

Check the current counter, board or control contract and retain the old interaction and visibility guarantees.

```diff
--- a/scripts/puzzle-finish-check.ts
+++ b/scripts/puzzle-finish-check.ts
@@ -50,3 +50,4 @@
 const allPuzzleTypes = ACTIVE_PUZZLE_TYPES.filter((t) => puzzleInfo(t).category !== "arcade") as PuzzleType[];
-ok(allPuzzleTypes.length === 51, `51 active puzzle-category games (${allPuzzleTypes.length})`);
+// Proposed for review, 14 Dec 2026 (Operator and Brimful retired): 49.
+ok(allPuzzleTypes.length === 49, `49 active puzzle-category games (${allPuzzleTypes.length})`);
 // `bun scripts/puzzle-finish-check.ts <type…>` checks only those games (while writing their figures).
```

### 3.13 · `scripts/puzzle-frame-check.ts`

Use a live menu sample in place of Operator. Keep 13 games, both finish paths and the brightness checks.

```diff
--- a/scripts/puzzle-frame-check.ts
+++ b/scripts/puzzle-frame-check.ts
@@ -65,3 +65,3 @@
 /** One or more of each category, grid, keypad, pad, drag and no-controls boards. */
-const GAMES = ["sudoku", "tents", "kakuro", "numpyramid", "equation", "wordsearch", "strikeout", "wordslide", "maze", "flow", "nonogram", "unblock", "numhunt"];
+const GAMES = ["sudoku", "tents", "kakuro", "numpyramid", "target", "wordsearch", "strikeout", "wordslide", "maze", "flow", "nonogram", "unblock", "numhunt"];
 const SIZES: [number, number][] = [
@@ -199,2 +199,6 @@
           const tray = document.querySelector("[data-game-tray][data-placed]")?.getBoundingClientRect();
+          // Proposed for review (the Pattern redesign): a stage with its own finish (useBoardFinish) draws in its own
+          // world; the frame still marks the board, and the brightness assertions still judge its pixels.
+          const own = !el && document.querySelector("[data-game-arena][data-board-finished]");
+          if (own) return { kind: own.getAttribute("data-board-finished"), reduced: matchMedia("(prefers-reduced-motion: reduce)").matches, opacity: 1, off: 0 };
           if (!el) return null;
```

### 3.14 · `scripts/puzzle-surface-check.tsx`

Check the current counter, board or control contract and retain the old interaction and visibility guarantees.

```diff
--- a/scripts/puzzle-surface-check.tsx
+++ b/scripts/puzzle-surface-check.tsx
@@ -18,3 +18,4 @@
 // Changed with Joe's approval, 13 Nov 2026: Blackout, Gradient, Turntable and Bang On retired (Minefield, moved to Logic, is an engine game): 47.
-assert.equal(active.length, 47);
+// Proposed for review, 14 Dec 2026 (Operator and Brimful retired): 45.
+assert.equal(active.length, 45);
 assert.equal(surfaceState("bg-card ring-2 ring-primary"), "selected");
@@ -135,3 +136,4 @@
 // Changed with Joe's approval, 13 Nov 2026: the same 47 puzzles × 8 phases and sizes (was 51 × 8 = 408).
-assert.equal(phases, 376);
+// Proposed for review, 15 Dec 2026 (Operator and Brimful retired): the same 45 puzzles × 8 phases and sizes (was 47 × 8 = 376).
+assert.equal(phases, 360);
 mkdirSync("/tmp/puzzle-polish", { recursive: true });
```

### 3.15 · `scripts/shots/capture.ts`

Capture the approved controls and states. Preserve the same seed and reference sizes. This is a proposed tool change only.

```diff
--- a/scripts/shots/capture.ts
+++ b/scripts/shots/capture.ts
@@ -8,3 +8,3 @@
  *       [--video=<dir>] (each run also recorded as WebM under <dir>/<game>/)
- *       [--dpr=1] [--hold=2000] [--reduced-motion] [--3d] (3D views on, drawn at the full tier; the 3D engine)
+ *       [--dpr=1] [--hold=2000] [--untouched] [--reduced-motion] [--3d] (3D views on, drawn at the full tier; the 3D engine)
  *   bun scripts/shots/sheets.ts --in=<dir> --out=<dir>      (before/after contact sheets)
@@ -407,2 +407,12 @@
 /** Time runs out: jump the page clock past the round, stepping it for games whose loop needs frames. */
+async function lossBoard(page: Page, path: string) {
+  await page.clock.fastForward(200_000);
+  for (let i = 0; i < 60 && !(await page.locator("[data-board-finish]").count()) && !(await page.locator(REVEAL).count()); i++)
+    await page.clock.runFor(100);
+  if (await page.locator(REVEAL).count()) return;
+  await page.clock.runFor(1400);
+  await page.waitForTimeout(300);
+  if (!(await page.locator(REVEAL).count())) await page.screenshot({ path });
+}
+
 async function timeUp(page: Page) {
@@ -477,3 +487,4 @@
       entry["gapsStart"] = await run.page.evaluate(measurePlay);
-      if (driver?.partial) await driver.partial(ctx(run.page));
+      // --untouched: the board as dealt (a level deal the driver's honest inputs don't know).
+      if (driver?.partial && !flag("untouched")) await driver.partial(ctx(run.page));
       await run.page.waitForTimeout(500);
@@ -564,2 +575,4 @@
       if (partial && driver?.partial) await driver.partial(ctx(run.page));
+      // The loss on the board (the frame's useBoardFinish): a frame once the board's finish has played, before the reveal.
+      if (phase === "timeout") await lossBoard(run.page, file("lossboard"));
       await timeUp(run.page);
```

### 3.16 · `scripts/shots/drivers/matchup.ts`

Capture the approved controls and states. Preserve the same seed and reference sizes. This is a proposed tool change only.

```diff
--- a/scripts/shots/drivers/matchup.ts
+++ b/scripts/shots/drivers/matchup.ts
@@ -8,3 +8,3 @@
 import { matchupGameFor, matchupHintSwap, matchupTransform, matchupWorldH, MATCHUP_BOARD_X, MATCHUP_BOARD_Y, MATCHUP_CELL_PX, MATCHUP_INPUT_SWAP, type MatchupState } from "../../../src/lib/arcade/matchup";
-import { matchupShownPoint } from "../../../src/lib/arcade/matchup.renderer";
+import { gemLayout } from "../../../src/lib/arcade/matchup.renderer";

@@ -18,6 +18,5 @@
   const t = matchupTransform({ width: box.width, height: box.height }, worldH);
-  // matchupRev 12 draws its board zoomed (3 Nov 2026 polish, display only): tap the gem where it is drawn.
-  const at = matchupShownPoint(six, MATCHUP_BOARD_X + (col + 0.5) * MATCHUP_CELL_PX, MATCHUP_BOARD_Y + (row + 0.5) * MATCHUP_CELL_PX);
-  const x = box.x + t.offsetX + at.x * t.scale;
-  const y = box.y + t.offsetY + at.y * t.scale;
+  const g=gemLayout(box);
+  const x=box.x+(six ? g.x+(col+.5)*g.w : t.offsetX+(MATCHUP_BOARD_X+(col+.5)*MATCHUP_CELL_PX)*t.scale);
+  const y=box.y+(six ? g.y+(row+.5)*g.h : t.offsetY+(MATCHUP_BOARD_Y+(row+.5)*MATCHUP_CELL_PX)*t.scale);
   await ctx.page.mouse.click(x, y);
```

### 3.17 · `scripts/shots/drivers/tendrop.ts`

Capture the approved controls and states. Preserve the same seed and reference sizes. This is a proposed tool change only.

```diff
--- a/scripts/shots/drivers/tendrop.ts
+++ b/scripts/shots/drivers/tendrop.ts
@@ -64,3 +64,9 @@
       if (!box) throw new Error("Tenfall: no board");
-      await page.mouse.click(box.x + (step.x / W) * box.width, box.y + (step.y / H) * box.height);
+      // tenRev 8 (the Speed redesign) draws the lanes down to the controls: a world height maps onto the box's
+      // whole height (tdLaneMap in tenDrop.renderer.ts), the tile at its own shape.
+      const lane = await board.evaluate((el) => el.closest("[data-td-lane]") !== null);
+      const tileH = TILE_H * (box.width / W);
+      const top = step.y - TILE_H / 2 - 6;
+      const y = lane ? ((top + TILE_H) / (H + TILE_H)) * (box.height + tileH) - tileH + tileH / 2 : (step.y / H) * box.height;
+      await page.mouse.click(box.x + (step.x / W) * box.width, box.y + y);
       taps++;
```

### 3.18 · `scripts/shots/drivers/word.ts`

Capture the approved controls and states. Preserve the same seed and reference sizes. This is a proposed tool change only.

```diff
--- a/scripts/shots/drivers/word.ts
+++ b/scripts/shots/drivers/word.ts
@@ -137,5 +137,3 @@
       const words = p.words ?? [];
-      const box = await page.locator("[data-lw-wheel]").first().boundingBox();
       const spell = async (word: string) => {
-        if (!box) return;
         const used: number[] = [];
@@ -145,2 +143,6 @@
           used.push(i);
+          // The redesign: the wheel docks as a puck and grows once touched, so it is measured before every tap.
+          await page.waitForTimeout(200);
+          const box = await page.locator("[data-lw-wheel]").first().boundingBox();
+          if (!box) return;
           const a = -Math.PI / 2 + (2 * Math.PI * i) / letters.length;
@@ -220,4 +222,2 @@
 async function spellOnWheel(page: Page, letters: string, word: string) {
-  const box = await page.locator("[data-lw-wheel]").first().boundingBox();
-  if (!box) throw new Error("letterwheel: no wheel");
   const used: number[] = [];
@@ -227,2 +227,6 @@
     used.push(i);
+    // The redesign: the wheel docks as a puck and grows once touched, so it is measured before every tap.
+    await page.waitForTimeout(200);
+    const box = await page.locator("[data-lw-wheel]").first().boundingBox();
+    if (!box) throw new Error("letterwheel: no wheel");
     const a = -Math.PI / 2 + (2 * Math.PI * i) / letters.length;
@@ -376,3 +380,3 @@
           await page.waitForFunction(
-            (next) => document.querySelectorAll(`[data-so-solved="${next}"]`).length > 0,
+            (next) => document.querySelectorAll(`[data-so-solved="${next}"], [data-so-row="${next}"][data-so-row-state="solved"]`).length > 0,
             w,
```

### 3.19 · `scripts/shots/examples.ts`

Capture the approved controls and states. Preserve the same seed and reference sizes. This is a proposed tool change only.

```diff
--- a/scripts/shots/examples.ts
+++ b/scripts/shots/examples.ts
@@ -13,2 +13,3 @@
 import { dealWordStar } from "../../src/lib/duel/wordStar";
+import { dealWordRedesign } from "../../src/lib/duel/wordRedesign.server";

@@ -20,3 +21,3 @@
       type === "wordsmith"
-        ? dealWordStar(dealWordOverhaul(generateWordsmithExample()))
+        ? dealWordRedesign(dealWordStar(dealWordOverhaul(generateWordsmithExample())))
         : generatePuzzle(type, { unblockRow: null }),
```

### 3.20 · `scripts/shots/puzzle-frame-shots.ts`

Capture the approved controls and states. Preserve the same seed and reference sizes. This is a proposed tool change only.

```diff
--- a/scripts/shots/puzzle-frame-shots.ts
+++ b/scripts/shots/puzzle-frame-shots.ts
@@ -5,6 +5,23 @@
  *
- *   bun scripts/shots/puzzle-frame-shots.ts --out=<dir> --tag=today|after [games…]
+ *   bun scripts/shots/puzzle-frame-shots.ts --out=<dir> --tag=today|after [--finishes] [games…]
  *   python3 -I scripts/shots/puzzle-frame-sheet.py <today dir> <after dir> <out dir>
  *
- * Frames are <out>/<game>-<level>-<w>x<h>-<tag>.png and <game>-win-<w>x<h>-<tag>.png, <game>-loss-390x844-<tag>.png. A tool, not a check.
+ * Frames are <out>/<game>-<level>-<w>x<h>-<tag>.png and <game>-win-<w>x<h>-<tag>.png, <game>-loss-390x844-<tag>.png. A game in
+ * NEAR_SOLVERS is played to one move short of its solution before its win is fired, with a mid-way frame
+ * <game>-win-mid-<w>x<h>-<tag>.png. A tool, not a check.
+ *
+ * Options (the Pattern redesign, 14 Dec 2026; off by default, so the frames are as before without them):
+ *   --3d             turns on the 3D view of the named games (the engine's `window.__DUELZ_3D__`, full tier), for Topsy-Turvy's board;
+ *   --play-route     before a finish, plays the deal's first stored board route (`boardSolutions[0]`) on the arrow pad:
+ *                    all of it before the win, all but its last tilt before the loss, so the finish has its own board;
+ *   --finishes-only  draws only the win and loss frames;
+ *   --levels=a,b     the levels drawn (default easy,expert), e.g. --levels=easy,normal,expert;
+ *   --near-loss      a game in NEAR_SOLVERS plays half its solution before its loss, so the loss shows a network.
+ *   --loss-both      also draws the loss at 375×667.
+ *   --normal         also draws a Normal mid-play frame at both sizes (<game>-normal-<w>x<h>-<tag>.png; Chroma Lines with
+ *                    every other solution line drawn), and --normal-only draws only those (14 Dec 2026, round 3).
+ *   --finish-at=<ms> takes the win and loss frames this long after the finish starts (instead of 520 and 900 ms);
+ *   --mid            also draws a Normal frame mid-play where the game has a MID_PLAY entry (Lightbender: the first two
+ *                    pieces of the stored solution placed and one shot fired), at both sizes.
+ *   --mid-tilt       each level frame is taken mid-tilt, 160 ms into the deal's first stored route tilt (Topsy-Turvy).
  */
@@ -24,5 +41,17 @@
 const named = args.filter((a) => !a.startsWith("--"));
+const THREE_D = args.includes("--3d");
+const PLAY_ROUTE = args.includes("--play-route");
+const NEAR_LOSS = args.includes("--near-loss");
+const FINISHES_ONLY = args.includes("--finishes-only") || args.includes("--finishes");
+const FINISH_AT = opt("finish-at") ? Number(opt("finish-at")) : null;
+const MID = args.includes("--mid");
+const NORMAL_ONLY = args.includes("--normal-only");
+const LOSS_BOTH = args.includes("--loss-both");
+const NORMAL_MID = NORMAL_ONLY || MID || args.includes("--normal");
 /** Word, Number, Speed, Attention, Pattern, Logic. */
 const GAMES = named.length ? named : ["wordsearch", "numpyramid", "numhunt", "maze", "flow", "sudoku"];
-const LEVELS = ["easy", "expert"] as const;
+/** `--finishes`: only the win and loss frames (a busy machine's retry). */
+const LEVELS: readonly string[] = args.includes("--finishes") ? [] : (opt("levels")?.split(",") ?? ["easy", "expert"]);
+/** `--mid-tilt`: each level frame is taken mid-tilt, 160 ms after the deal's first stored route tilt is pressed (Topsy-Turvy). */
+const MID_TILT = args.includes("--mid-tilt");
 const SIZES: [number, number][] = [
@@ -40,4 +69,68 @@

-async function open(game: string, level: string, w: number, h: number): Promise<{ page: Page; close: () => Promise<void> }> {
-  const pub = splitPuzzle(withSeededRandom(41, () => generatePuzzle(game as never, { level: level as never }))).pub;
+/**
+ * The deal drawn: seed 41 at the level. Chroma Lines' Normal is drawn by the bank seed too (its live deal, flowRev 4,
+ * comes from the bank; without one a check-only fallback board is generated), added 14 Dec 2026 for the redesign. So
+ * is Tessellate's.
+ */
+function dealFor(game: string, level: string) {
+  // Tessellate's live Normal is a bank board too (blockRev 4 on the 7×7 board; without a bank seed the pre-depth 6×6
+  // board is drawn), added 14 Dec 2026 for the redesign's round 3.
+  const bank = (game === "flow" || game === "blockparty") && level === "normal" ? { bankSeed: 41 } : {};
+  return withSeededRandom(41, () => generatePuzzle(game as never, { level: level as never, ...bank } as never));
+}
+
+/**
+ * Chroma Lines (14 Dec 2026): its finishes need lines on the board, so the win frame draws every solution line with the
+ * pointer first (the last one a square short) and the loss frame every other line (its own win and loss then play on them).
+ */
+async function drawFlowLines(page: Page, level: string, every: number): Promise<void> {
+  const full = dealFor("flow", level) as { solution?: number[][] };
+  const lines = (full.solution ?? []).filter((_, i) => i % every === 0);
+  // The last line stops one square short, so the board isn't really solved (the round stays on screen for the frame).
+  if (lines.length) lines[lines.length - 1] = lines[lines.length - 1]!.slice(0, -1);
+  for (const path of lines) {
+    const at = async (cell: number) => {
+      const box = await page.locator(`[data-flow-cell="${cell}"]`).first().boundingBox();
+      return box ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : null;
+    };
+    const first = await at(path[0]!);
+    if (!first) return;
+    await page.mouse.move(first.x, first.y);
+    await page.mouse.down();
+    for (const cell of path.slice(1)) {
+      const p = await at(cell);
+      if (p) await page.mouse.move(p.x, p.y, { steps: 3 });
+    }
+    await page.mouse.up();
+  }
+  await page.waitForTimeout(300);
+}
+
+/**
+ * Before a finish is drawn, a game may play the round on screen so its own finish has something to show (the Pattern
+ * redesign, 14 Dec 2026). Skid: the win slides the stored route into the exit; the loss makes three slides first.
+ * Games without an entry are drawn on the untouched board, as before.
+ */
+const PLAY_BEFORE_FINISH: Record<string, (page: Page, kind: "win" | "loss", deal: Record<string, unknown>) => Promise<void>> = {
+  iceslide: async (page, kind, deal) => {
+    const route = String(deal["solution"] ?? "").split("");
+    const name: Record<string, string> = { U: "Up", D: "Down", L: "Left", R: "Right" };
+    // The win's grade is held (the harness's stand-in answers after a day), so the round stays on the board for the
+    // finish the tool plays.
+    if (kind === "win") await page.evaluate(() => {
+      const h = (window as unknown as { __harness?: { latencyMs?: number } }).__harness;
+      if (h) h.latencyMs = 86_400_000;
+    });
+    for (const dir of kind === "win" ? route : route.slice(0, 3)) {
+      await page.locator(`[data-game-stage] button[aria-label="${name[dir]}"]`).first().click({ timeout: 10_000 });
+      await page.waitForTimeout(1500);
+    }
+  },
+};
+
+async function open(game: string, level: string, w: number, h: number): Promise<{ page: Page; close: () => Promise<void>; full: Record<string, unknown>; priv: unknown; puzzle: Record<string, unknown>; route: string }> {
+  const full = dealFor(game, level) as unknown as Record<string, unknown>;
+  const split = splitPuzzle(full as never);
+  const pub = split.pub;
+  const route = ((full as unknown as { boardSolutions?: string[] }).boardSolutions ?? [])[0] ?? "";
   const { context, page } = await openThemeScreen(
@@ -52,4 +145,6 @@
         await p.locator("[data-game-page-play]").first().click({ timeout: 30_000 });
-        await p.locator("[data-game-stage]").waitFor({ timeout: 30_000 });
+        await p.locator("[data-game-stage]").waitFor({ timeout: THREE_D ? 90_000 : 30_000 });
         await p.locator("[data-game-tray][data-placed]").waitFor({ state: "attached", timeout: 30_000 }).catch(() => undefined);
+        // --3d: the 3D view loads three.js with the game; wait for it to draw (60 s at most).
+        if (THREE_D) await p.locator("[data-topsy-3d], [data-three-view][style*='visible']").first().waitFor({ state: "attached", timeout: 60_000 }).catch(() => undefined);
         await p.waitForTimeout(1800);
@@ -59,2 +154,4 @@
     async (ctx) => {
+      // The full tier (what a phone's GPU draws), as capture.ts --3d asks for it on software GL (dev builds only).
+      if (THREE_D) await ctx.addInitScript((ids) => Object.assign(window, { __DUELZ_3D__: ids, __DUELZ_3D_FULL__: true }), named);
       await ctx.addInitScript(
@@ -75,11 +172,124 @@
   );
-  return { page, close: () => context.close() };
-}
+  return { page, close: () => context.close(), full, priv: split.priv, puzzle: full, route };
+}
+
+/**
+ * A game's own board set up for its finish (added for the Pattern redesign, 14 Dec 2026; games without an entry are
+ * shot as before): Lightbender places its stored solution for the win, and the same with its last mirror turned the
+ * wrong way for the loss, so the finish draws a real beam.
+ */
+async function setUpFinish(game: string, kind: "win" | "loss", page: Page, full: Record<string, unknown>): Promise<void> {
+  if (game !== "laser") return;
+  const solution = ((full.solution as { cell: number; kind: string }[] | undefined) ?? []).map((p) => ({ ...p }));
+  if (kind === "loss") {
+    const last = [...solution].reverse().find((p) => p.kind === "/" || p.kind === "\\");
+    if (last) last.kind = last.kind === "/" ? "\\" : "/";
+  }
+  const tap = async (cell: number) => {
+    const box = await page.locator(`[data-laser-cell="${cell}"]`).first().boundingBox();
+    if (!box) throw new Error(`laser: no square ${cell}`);
+    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
+    await page.waitForTimeout(60);
+  };
+  for (const piece of solution) {
+    const splitter = piece.kind === "S-" || piece.kind === "S|";
+    await page.getByRole("button", { name: splitter ? "Select splitter" : "Select mirror" }).click();
+    await tap(piece.cell);
+    if (piece.kind === "\\" || piece.kind === "S|") await tap(piece.cell);
+  }
+  await page.waitForTimeout(400);
+}
+
+
+/**
+ * Games whose own win runs through the board they show (the water through Pipeline's network): the tool plays the deal
+ * to one move short of its solution on the page (a real solve would hand over to the reveal at once), so the win fired
+ * on the board shows across nearly all of it. Every other game's win is fired on the deal as dealt, as before.
+ */
+const NEAR_SOLVERS: Record<string, (page: Page, puzzle: Record<string, unknown>, share?: number) => Promise<void>> = {
+  // Pipeline (the Pattern redesign): each tile tapped clockwise into the stored solution's side-set, but the last.
+  pipes: async (page, puzzle, share = 1) => {
+    const tiles = (puzzle["tiles"] as { sides: number }[]) ?? [];
+    const solution = (puzzle["solution"] as number[]) ?? [];
+    const turn = (m: number) => ((m << 1) | (m >> 3)) & 15;
+    const taps: number[] = [];
+    // Cells in order of their distance from the source along the solved network (bits N1 E2 S4 W8), so a part-played
+    // board's water reaches as far as it was played.
+    const cols = (puzzle["cols"] as number | undefined) ?? 7;
+    const order: number[] = [];
+    const seen = new Set<number>([(puzzle["source"] as number | undefined) ?? 0]);
+    for (const q = [...seen]; q.length; ) {
+      const c = q.shift()!;
+      order.push(c);
+      const m = solution[c] ?? 0;
+      for (const [bit, dx, dy, back] of [[1, 0, -1, 4], [2, 1, 0, 8], [4, 0, 1, 1], [8, -1, 0, 2]] as const) {
+        const x = (c % cols) + dx, y = Math.floor(c / cols) + dy, n = y * cols + x;
+        if (!(m & bit) || x < 0 || x >= cols || y < 0 || n >= tiles.length || seen.has(n) || !((solution[n] ?? 0) & back)) continue;
+        seen.add(n);
+        q.push(n);
+      }
+    }
+    for (let cell = 0; cell < tiles.length; cell++) if (!seen.has(cell)) order.push(cell);
+    for (const cell of order) {
+      let now = tiles[cell]!.sides & 15;
+      const want = (solution[cell] ?? now) & 15;
+      for (let t = 0; t < 3 && now !== want; t++) {
+        taps.push(cell);
+        now = turn(now);
+      }
+    }
+    for (const cell of share < 1 ? taps.slice(0, Math.round(taps.length * share)) : taps.slice(0, -1)) {
+      // force: a tile mid-turn never reads as "stable"; the stage takes the tap all the same.
+      await page.locator(`[data-pipe-cell="${cell}"]`).click({ timeout: 15_000, force: true });
+      await page.waitForTimeout(40);
+    }
+    await page.waitForTimeout(1200);
+  },
+};
+
+/** `--mid`: a game's own Normal board mid-play (added for the Pattern redesign's round 3 comparison, 14 Dec 2026). */
+const MID_PLAY: Record<string, (page: Page, full: Record<string, unknown>) => Promise<void>> = {
+  laser: async (page, full) => {
+    const solution = ((full.solution as { cell: number; kind: string }[] | undefined) ?? []).filter((p) => p.kind === "/" || p.kind === "\\").slice(0, 2);
+    for (const piece of solution) {
+      await page.getByRole("button", { name: "Select mirror" }).click();
+      const box = await page.locator(`[data-laser-cell="${piece.cell}"]`).first().boundingBox();
+      if (!box) throw new Error(`laser: no square ${piece.cell}`);
+      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
+      await page.waitForTimeout(60);
+      if (piece.kind === "\\") {
+        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
+        await page.waitForTimeout(60);
+      }
+    }
+    await page.getByRole("button", { name: "Fire", exact: true }).click();
+    await page.waitForTimeout(2200);
+  },
+};

 for (const game of GAMES) {
-  for (const level of LEVELS) {
+  for (const [w, h] of NORMAL_MID ? SIZES : []) {
+    try {
+      const { page, close, full } = await open(game, "normal", w, h);
+      if (MID_PLAY[game]) await MID_PLAY[game]!(page, full);
+      else if (game === "flow" && (await page.locator("[data-flow-cell]").count()) > 0) await drawFlowLines(page, "normal", 2);
+      await page.screenshot({ path: `${OUT}/${game}-normal-${w}x${h}-${TAG}.png` });
+      await close();
+      console.log(`${game} normal ${w}x${h}`);
+    } catch (e) {
+      console.log(`${game} normal ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
+    }
+  }
+  if (NORMAL_ONLY) continue;
+  for (const level of FINISHES_ONLY ? [] : LEVELS) {
     for (const [w, h] of SIZES) {
       try {
-        const { page, close } = await open(game, level, w, h);
+        const { page, close, route } = await open(game, level, w, h);
         await page.screenshot({ path: `${OUT}/${game}-${level}-${w}x${h}-${TAG}.png` });
+        if (MID_TILT && route) {
+          const name: Record<string, string> = { U: "Up", D: "Down", L: "Left", R: "Right" };
+          await page.locator(`[data-game-stage] button[aria-label="${name[route[0]!]}"]`).first().click({ timeout: 10_000 });
+          await page.waitForTimeout(160);
+          await page.screenshot({ path: `${OUT}/${game}-${level}-mid-${w}x${h}-${TAG}.png` });
+        }
         await close();
@@ -97,5 +307,39 @@
     ["loss", 900, 390, 844],
+    // `--loss-both`: the loss at 375×667 too (the mockup sheets, 14 Dec 2026).
+    ...(LOSS_BOTH ? ([["loss", 900, 375, 667]] as const) : []),
   ] as const) {
     try {
-      const { page, close } = await open(game, "normal", w, h);
+      const { page, close, full, priv, puzzle, route } = await open(game, "normal", w, h);
+      if (PLAY_ROUTE && route) {
+        const dirs = (kind === "win" ? route : route.slice(0, -1)).split("");
+        const names: Record<string, string> = { U: "Up", D: "Down", L: "Left", R: "Right" };
+        for (const d of dirs) {
+          await page.getByRole("button", { name: names[d] ?? d, exact: true }).first().click({ timeout: 10_000 });
+          await page.waitForTimeout(650);
+        }
+      }
+      const near = kind === "win" || NEAR_LOSS ? NEAR_SOLVERS[game] : undefined;
+      if (near) {
+        await near(page, puzzle, kind === "win" ? 1 : 0.5);
+        await page.evaluate(([k, t]) => (window as unknown as { __duelzBoardFinish?: (kind: string, type: string) => number }).__duelzBoardFinish?.(k as string, t as string), [kind, game] as const);
+        // Mid-way (the water running) and once it has reached every pipe.
+        await page.waitForTimeout(550);
+        await page.screenshot({ path: `${OUT}/${game}-${kind}-mid-${w}x${h}-${TAG}.png` });
+        await page.waitForTimeout(1000);
+        await page.screenshot({ path: `${OUT}/${game}-${kind}-${w}x${h}-${TAG}.png` });
+        console.log(`${game} ${kind} ${w}x${h} (played to one move short)`);
+        await close();
+        continue;
+      }
+      if (game === "flow" && (await page.locator("[data-flow-cell]").count()) > 0) await drawFlowLines(page, "normal", kind === "win" ? 1 : 2);
+      await setUpFinish(game, kind, page, full);
+      await PLAY_BEFORE_FINISH[game]?.(page, kind, full);
+      // A stage that sets its own board up for a finish (development only, `__duelzFinishSetup`: Tessellate fills its
+      // board from the deal's solution for the win, all but its last pieces for the loss) gets the deal's private half.
+      const setUp = await page.evaluate(([k, p]) => {
+        const setup = (window as unknown as { __duelzFinishSetup?: (kind: string, priv: unknown) => void }).__duelzFinishSetup;
+        setup?.(k as string, p);
+        return Boolean(setup);
+      }, [kind, priv] as const);
+      if (setUp) await page.waitForTimeout(400);
       const ms = await page.evaluate(([k, t]) => {
@@ -105,3 +349,3 @@
       if (ms >= 0) {
-        await page.waitForTimeout(at);
+        await page.waitForTimeout(FINISH_AT ?? at);
         await page.screenshot({ path: `${OUT}/${game}-${kind}-${w}x${h}-${TAG}.png` });
```

### 3.21 · `scripts/shots/tile-scenes/backgrounds.ts`

Capture the approved controls and states. Preserve the same seed and reference sizes. This is a proposed tool change only.

```diff
--- a/scripts/shots/tile-scenes/backgrounds.ts
+++ b/scripts/shots/tile-scenes/backgrounds.ts
@@ -665,11 +665,14 @@
   }, { fade: 0.2 }),
-  // Pull!: the blue sky to the horizon, the tree line and the mown grass.
+  // Pull! (clayRev 13's range, the Speed redesign): the bright blue sky to the haze, blue hills, the tree line and the
+  // striped lawn.
   clayshoot: bg((c) => {
-    vgrad(c, [[0, "#1C4774"], [0.5, "#3A78AE"], [0.85, "#79AFD8"], [1, "#B4D3E7"]], 0, 78);
-    cloud(c, 86, 14, 30, "#FFE9B0", 0.5);
-    c.fillStyle = "#22432F";
+    vgrad(c, [[0, "#2A5CA8"], [0.45, "#4F82C6"], [0.8, "#8DB2DC"], [1, "#D3E0EA"]], 0, 78);
+    cloud(c, 86, 14, 30, "#FFFFFF", 0.45);
+    c.fillStyle = "#8FA4C0";
+    c.fillRect(0, 70, T, 6);
+    c.fillStyle = "#2F5A2C";
     c.fillRect(0, 74, T, 6);
-    vgrad(c, [[0, "#557E3C"], [1, "#2A4723"]], 80, T);
-    c.fillStyle = "rgba(255,255,255,0.05)";
-    for (let x = 0; x < T; x += 20) c.fillRect(x, 80, 10, T);
+    vgrad(c, [[0, "#4A8C3A"], [1, "#5EAE4A"]], 80, T);
+    c.fillStyle = "rgba(255,255,220,0.07)";
+    for (let y = 84, h = 4; y < T; y += h * 2, h += 3) c.fillRect(0, y, T, h);
   }, { fade: 0.3, spot: 0.2 }),
```

### 3.22 · `scripts/shots/tile-scenes/pattern.tsx`

Capture the approved controls and states. Preserve the same seed and reference sizes. This is a proposed tool change only.

```diff
--- a/scripts/shots/tile-scenes/pattern.tsx
+++ b/scripts/shots/tile-scenes/pattern.tsx
@@ -62,3 +62,4 @@

-  // Tessellate: the pegboard with three bevelled pieces in and an L-shaped gap left to fill.
+  // Tessellate: the pegboard with three bevelled pieces in and an L-shaped gap left to fill, in the live round's lit look
+  // (the Pattern redesign's cream board, brass stud and lacquered blocks).
   blockparty: domScene(() => (
@@ -67,2 +68,3 @@
         cols={4}
+        lit={{ cell: (TILE - 8) / 4 }}
         blockers={[5]}
@@ -78,3 +80,3 @@

-  // Chroma Lines: two pairs joined by their tubes, a third pair's dots waiting.
+  // Chroma Lines: two pairs joined by their tubes, a third pair's dots waiting, in the redesign's look (flowRev 4, 14 Dec 2026).
   flow: domScene(() => (
@@ -90,2 +92,3 @@
         paths={[[0, 4, 8, 12], [1, 2, 3, 7, 11], [5]]}
+        redesign
       />
@@ -111,6 +114,6 @@

-  // Heave: the hard-hat worker pushing a crate towards its hatched mark.
+  // Heave: the hard-hat worker pushing a crate towards its mark, in the redesign's lit room (pushRev 4, 14 Dec 2026).
   push: domScene(() => (
     <Box x={4} y={4} size={TILE - 8} attrs={{ "data-polish": "push" }}>
-      <WarehouseBoard cols={3} cells={9} walls={[0, 1, 2]} targets={[5]} crates={[4]} pusher={3} facing="R" />
+      <WarehouseBoard cols={3} cells={9} walls={[0, 1, 2]} targets={[5]} crates={[4]} pusher={3} facing="R" look="room" />
     </Box>
@@ -133,3 +136,3 @@

-  // Gridlock: the gold car with a lorry across its row to the exit.
+  // Gridlock: the gold car with a lorry across its row to the exit, in the redesign's lit look (14 Dec 2026).
   unblock: domScene(() => (
@@ -138,2 +141,3 @@
         size={176}
+        look="lit"
         vehicles={[
```

### 3.23 · `scripts/shots/tile-scenes/speed.tsx`

Capture the approved controls and states. Preserve the same seed and reference sizes. This is a proposed tool change only.

```diff
--- a/scripts/shots/tile-scenes/speed.tsx
+++ b/scripts/shots/tile-scenes/speed.tsx
@@ -2,3 +2,3 @@
 import type { ClayState } from "@/lib/arcade/clayShoot";
-import { drawClay, drawShatter } from "@/lib/arcade/clayShootArt.renderer";
+import { drawRangeClay, drawShatter } from "@/lib/arcade/clayShootArt.renderer";
 import { WHACK_COLS, WHACK_GAP_PX } from "@/lib/arcade/whack";
@@ -75,3 +75,3 @@
       drawShatter(c, clayAt(17, 17, false, 1), 0, 6, true);
-      drawClay(c, 31, 33, true, 1, 0, Math.max(1, Math.ceil(k * 2.2)), true);
+      drawRangeClay(c, 31, 33, false);
     });
```

### 3.24 · `scripts/sound-review-fixes-check.ts`

Check the current counter, board or control contract and retain the old interaction and visibility guarantees.

```diff
--- a/scripts/sound-review-fixes-check.ts
+++ b/scripts/sound-review-fixes-check.ts
@@ -62,3 +62,4 @@
   check(Boolean(e.loop) === NEW_GAME_SOUND_FILES[slot]!.loop, `${slot}: the recording's loop flag must match the slot's`);
-  check(live(prefixOf(slot)), `${slot}: not a live (unretired) game's slot`);
+  // Proposed for review, 14 Dec 2026: retired games keep their recordings (Operator and Brimful, 14 Dec 2026).
+  check(games.has(prefixOf(slot)), `${slot}: not a game's slot`);
 }
```

### 3.25 · `scripts/strategy-overhaul-check.ts`

Check the current counter, board or control contract and retain the old interaction and visibility guarantees.
- Strategy. Import the scoped deal helper for the historical generation below.
- Strategy. Test the original 12 → 13 succession with the historical generator. Keep every revision relationship in the assertion.
- Strategy. Check the actual conditional layout, preserving the legacy side and vertical offsets while adding the separate speed row. This is a proposed source-level check. The capture evidence independently verifies the rendered spacing.

```diff
--- a/scripts/strategy-overhaul-check.ts
+++ b/scripts/strategy-overhaul-check.ts
@@ -50,2 +50,3 @@
 import { generateBubble, generateInkBridge } from "../src/lib/duel/arcade.server";
+import { withDealOptions } from "../src/lib/duel/dealEra";
 import { INK_HILLS_DEAL } from "../src/lib/duel/inkHillsDeal.server";
@@ -74,3 +75,3 @@
 {
-  ok(generateBubble().bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1 && BUB_REV_FAST === BUB_REV_STD + 1, "rooms deal bubbleRev 13, bubbleRev 12's play with Overcharge (12 one above bubbleRev 11)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  ok(withDealOptions({ pins: ["strategyPreRedesign"] }, () => generateBubble()).bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1 && BUB_REV_FAST === BUB_REV_STD + 1, "pre-redesign rooms deal bubbleRev 13, bubbleRev 12's play with Overcharge (12 one above bubbleRev 11)");
   ok(BUB_RUN_TICKS <= 120 * TICKS_PER_SECOND, `the round is at most 120 s (${BUB_RUN_TICKS / TICKS_PER_SECOND} s)`);
@@ -206,3 +207,9 @@
   const coral = readFileSync("src/lib/arcade/bubble.renderer.ts", "utf8");
-  ok(/if \(state\?\.fast\)[\s\S]{0,400}BUB_SHOOTER_X \+ side \* 104/.test(coral), "Coral Pop's BANK, COMBO and TREASURE words sit beside the gun on bubbleRev 12");
+  ok(/if \(state\?\.fast\)[\s\S]{0,400}BUB_SHOOTER_X \+ \(aboveSpeed \? LAGOON_SPEED_X : side \* 104\)/.test(coral)
+    && /const side = gold \? 1 : -1;/.test(coral)
+    && /const aboveSpeed = state\.danger && !gold;/.test(coral)
+    && /bubShooterY\(state\) \+ \(aboveSpeed \? -25 : 4\)/.test(coral)
+    && /born, gold, held: true/.test(coral), "Coral Pop: rev 12 keeps the held offsets and current shot feedback sits above speed");
+  ok(/const LAGOON_SPEED_X = -109;/.test(coral)
+    && /ctx\.fillText\(speed, LAGOON_SPEED_X, 5\)/.test(coral), "Coral Pop: speed and shot feedback share a column with separate rows");
   // Rainbow Bridge: under the HUD, above every bird (birds start at y 130) and the pots.
```

### 3.26 · `scripts/three-tilt-check.ts`

Check the four registered views together. Retain the default-off switch, lazy-loading and fallback tests.

```diff
--- a/scripts/three-tilt-check.ts
+++ b/scripts/three-tilt-check.ts
@@ -17,3 +17,3 @@
  *     every draw, and the score, final tick, checkpoints and flag equal replayTiltRun's.
- *  4. The switch and loading: THREE_ENGINE_GAMES is empty (off by default), only Tilt has a view, the light modules
+ *  4. The switch and loading: THREE_ENGINE_GAMES is empty (off by default), Tilt, Bomb Defusal, Topsy-Turvy and Pull! have views, the light modules
  *     (gate, view, projection, rig, layout, the stage hook) never import three.js, three.js is imported only under
@@ -383,3 +383,3 @@
   const views = Object.keys(THREE_VIEWS);
-  if (views.length === 1 && views[0] === "tilt") pass("switch: Tilt is the only game with a 3D view");
+  if (views.join(" ") === "tilt bomb gravity clayshoot") pass("switch: four registered views, in order");
   else fail(`switch: 3D views for ${views.join(", ")}`);
```

### 3.27 · `scripts/tournaments-screens-check.tsx`

Require nine unique retirements, the correct live pool and distinct scheduled lengths. Keep original migration seed, historic grades, existing room lengths and earned progress.

```diff
--- a/scripts/tournaments-screens-check.tsx
+++ b/scripts/tournaments-screens-check.tsx
@@ -54,3 +54,3 @@
     cancelReason: null,
-    rounds: ev.kind === "score_attack" ? 5 : null,
+    rounds: ev.kind === "score_attack" && ev.pick !== "mixed" ? rules.scoreAttackRounds(ev.pick) : null,
     ...patch,
```


### 3.28 · `scripts/shots/drivers/grid.ts`

Match the Logic branch capture driver and artwork to the current rendered controls. Keep existing viewport coverage.

```diff
--- a/scripts/shots/drivers/grid.ts
+++ b/scripts/shots/drivers/grid.ts
@@ -35,9 +35,18 @@
     const size = puzzle.size as number;
     const [a, b] = edgeDots(size, (puzzle.solution as number[]).at(-1)!);
-    const xy = (d: number) => [FPAD + (d % (size + 1)) * FU, FPAD + Math.floor(d / (size + 1)) * FU];
+    // The live board's squares may stand taller than wide and its margin is slimmer (the Logic redesign, 14 Dec 2026):
+    // read both from the board's own viewBox.
+    const sel = "[data-logic-stage='fences'] svg";
+    const vb = await page.locator(sel).first().evaluate((el) => (el.getAttribute("viewBox") ?? "").split(/\s+/).map(Number));
+    const vbW = vb[2] || size * FU + 2 * FPAD;
+    const vbH = vb[3] || vbW;
+    const pad = (vbW - size * FU) / 2;
+    const uh = (vbH - 2 * pad) / size;
+    const xy = (d: number) => [pad + (d % (size + 1)) * FU, pad + Math.floor(d / (size + 1)) * uh];
     const [ax, ay] = xy(a);
     const [bx, by] = xy(b);
-    const at = await svgPoint(page, "[data-logic-stage='fences'] svg", size * FU + 2 * FPAD, (ax! + bx!) / 2, (ay! + by!) / 2);
-    await page.mouse.click(at.x, at.y);
+    const box = await page.locator(sel).first().boundingBox();
+    if (!box) throw new Error(`no box for ${sel}`);
+    await page.mouse.click(box.x + (((ax! + bx!) / 2) / vbW) * box.width, box.y + (((ay! + by!) / 2) / vbH) * box.height);
   },
   solveShotsMs: [120, 450, 850],
```

### 3.29 · `scripts/shots/tile-scenes/logic.tsx`

Match the Logic branch capture driver and artwork to the current rendered controls. Keep existing viewport coverage.

```diff
--- a/scripts/shots/tile-scenes/logic.tsx
+++ b/scripts/shots/tile-scenes/logic.tsx
@@ -8,5 +8,5 @@
 import { Board as LampBoard } from "@/puzzles/lightUp";
 import { LightsGrid } from "@/puzzles/lightsOut";
-import { SudokuGrid } from "@/puzzles/miniSudoku";
+import { EXAMPLE_CAGES as KILLER_CAGES, KillerBoard } from "@/puzzles/killerSudoku";
 import { Board as NonoBoard } from "@/puzzles/nonogram";
 import { Dial } from "@/puzzles/safeCracker";
@@ -124,11 +124,14 @@
   }),

-  // Box Six: the corner of the grid, a 2 × 3 box in its thick frame with big digits, one picked in gold.
+  // Box Six (Killer Sudoku since sudokuRev 2): the top-left corner of the intro's example board, dashed cages with
+  // their sums on tabs and lit digits, one square picked.
   sudoku: domScene(() => {
-    const values = [1, 2, 3, 0, 5, 0, 4, 5, 6, 0, 0, 3, 0, 3, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0];
-    const tones = values.map((_, cell) => (cell === 7 ? "entry" : "given")) as never;
-    return (
-      <Piece x={-2} y={-2} scale={1} w={180} h={180}>
-        <SudokuGrid values={values} tones={tones} selected={7} />
+    const solution = [1, 2, 3, 4, 5, 6, 4, 5, 6, 1, 2, 3, 2, 3, 1, 5, 6, 4, 5, 6, 4, 2, 3, 1, 3, 1, 2, 6, 4, 5, 6, 4, 5, 3, 1, 2];
+    const shown = new Set([0, 1, 2, 7, 13, 14]);
+    const values = solution.map((v, c) => (shown.has(c) ? v : 0));
+    const tones = values.map((_, c) => (c === 0 || c === 13 ? "given" : "entry")) as never;
+    return (
+      <Piece x={4} y={4} scale={0.58} w={168} h={168}>
+        <KillerBoard values={values} tones={tones} cages={KILLER_CAGES} selected={8} small />
       </Piece>
     );
```

### 3.30 · `scripts/theme-screens.ts`

Match the Logic branch capture driver and artwork to the current rendered controls. Keep existing viewport coverage.

```diff
--- a/scripts/theme-screens.ts
+++ b/scripts/theme-screens.ts
@@ -31,5 +31,5 @@
 // Changed with Joe's approval, 22 Nov 2026 (P2 hook 4): the full Box Six and Gemstone rounds are kept beside their public halves, so a room reveal
 // screen is answered with the round's real puzzle (roomNow's `revealed`).
-const PUZZLE_FULL = withSeededRandom(41, () => generatePuzzle("sudoku")) as PuzzleData; // Changed with Joe's approval, 22 Nov 2026
+const PUZZLE_FULL = withSeededRandom(41, () => generatePuzzle("sudoku", {}, { pins: ["preKiller"] })) as PuzzleData; // Changed with Joe's approval, 22 Nov 2026; the classic board pinned (sudokuRev 1), 15 Dec 2026
 export const PUZZLE = splitPuzzle(PUZZLE_FULL).pub as PuzzleData; // Changed with Joe's approval, 22 Nov 2026
 const ARCADE_FULL = withSeededRandom(41, () => generatePuzzle("matchup")) as PuzzleData; // Changed with Joe's approval, 22 Nov 2026
```

### 3.31 · `scripts/fixtures/celebrations-off.json`

Change only four Sudoku image cache keys. Preserve the previous snapshot, all standings and every other byte.

```diff
--- a/scripts/fixtures/celebrations-off.json
+++ b/scripts/fixtures/celebrations-off.json
@@ -1,6 +1,6 @@
 {
  "podium": "<div><div class=\"relative w-full bg-background  min-h-[100dvh]\" data-pa#idhape=\"disc\" data-skin=\"room\"><div a#ididden=\"true\" class=\"sc#idackground\"><div class=\"sc#idrift\"></div></div><div data-shell-column=\"page\" class=\"relative flex min-h-0 w-full flex-col justify-start mx-auto max-w-[430px] pad-safe min-h-[100dvh]\"><div class=\"mb-2 grid h-9 shrink-0 g#idols-[minmax(0,1fr)_auto] items-center gap-2\"><div class=\"min-w-0\"></div><div class=\"flex shrink-0 items-center\"><span class=\"relative inline-flex\"><button type=\"button\" a#idabel=\"Room options\" a#idaspopup=\"menu\" a#idxpanded=\"false\" data-#idenu=\"true\" class=\"#idenu-btn press\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"more\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><circle cx=\"5\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle><circle cx=\"12\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle><circle cx=\"19\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle></svg></button></span></div></div><div data-offline-banner=\"true\" role=\"status\" class=\"of-banner\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" data-icon=\"offline\" class=\"jz-icon -m-px shrink-0\" focusable=\"false\" a#ididden=\"true\" style=\"width: 18px; height: 18px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M7 18.5h10.5a3.5 3.5 0 0 0 .8-6.9A6 6 0 0 0 7.2 9.4 4.5 4.5 0 0 0 7 18.5z\"></path><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M3.5 3.5l17 17\"></path></svg><span>You\u2019re offline. Practice still works.</span></div><div class=\"relative flex flex-1 flex-col gap-2.5 text-left animate-phase-in\"><h1 class=\"text-center jz-text-display font-extrabold leading-tight text-foreground animate-wo#idcale-in\">You win!</h1><ol class=\"#idodium-cards\" a#idabel=\"Top three\" data-podium-cards=\"3\"><li class=\"#idodium-card\" data-podium-card=\"1\" data-place=\"1\"><span class=\"#idodium-plain\"><div class=\"jzcard jzca#idini\" data-tone=\"neutral\" data-ca#idize=\"mini\" data-ca#idind=\"guest\" data-ca#ideight=\"96\" role=\"img\" a#idabel=\"Me with a long name, guest\" data-skin-off=\"\" style=\"--jzca#id: 0.8566666666666667px; --pc-u: 0.8566666666666667px; width: 257px; height: 96px;\"><span class=\"jzca#idase\"></span><span class=\"jzca#idase jzca#idlain-edge\"></span><span class=\"jzca#idow\" style=\"top: calc(2 * var(--jzca#id)); right: calc(18 * var(--jzca#id)); bottom: calc(2 * var(--jzca#id)); left: calc(18 * var(--jzca#id));\"><span class=\"jzca#idand-av\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"0\" style=\"width: calc(64 * var(--jzca#id)); height: calc(64 * var(--jzca#id)); font-size: calc(calc(64 * var(--jzca#id)) * 0.46); --jzca#idwatch: var(--jz-player-0);\">M</span></span><span class=\"jzca#idext jzca#idand-name\"><span class=\"jzca#idit jzca#idame\" data-ca#idame=\"\" data-plain=\"\" style=\"font-size: 15.75px;\">Me with a long name</span><span class=\"jzca#idini-title\" data-ca#iditle=\"\">Guest</span></span></span></div></span></li><li class=\"#idodium-card\" data-podium-card=\"2\" data-place=\"2\"><span class=\"#idodium-plain\"><div class=\"jzcard jzca#idini\" data-tone=\"neutral\" data-ca#idize=\"mini\" data-ca#idind=\"guest\" data-ca#ideight=\"56\" role=\"img\" a#idabel=\"Another long player name, guest\" data-skin-off=\"\" style=\"--jzca#id: 0.5px; --pc-u: 0.5px; width: 150px; height: 56px;\"><span class=\"jzca#idase\"></span><span class=\"jzca#idase jzca#idlain-edge\"></span><span class=\"jzca#idow\" style=\"top: calc(2 * var(--jzca#id)); right: calc(18 * var(--jzca#id)); bottom: calc(2 * var(--jzca#id)); left: calc(18 * var(--jzca#id));\"><span class=\"jzca#idand-av\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"1\" style=\"width: calc(64 * var(--jzca#id)); height: calc(64 * var(--jzca#id)); font-size: calc(calc(64 * var(--jzca#id)) * 0.46); --jzca#idwatch: var(--jz-player-1);\">A</span></span><span class=\"jzca#idext jzca#idand-name\"><span class=\"jzca#idit jzca#idame\" data-ca#idame=\"\" data-plain=\"\" data-name-lines=\"2\" data-w#idk=\"\" style=\"font-size: 13px;\">Another long player name</span></span></span></div></span></li><li class=\"#idodium-card\" data-podium-card=\"3\" data-place=\"3\"><span class=\"#idodium-plain\"><div class=\"jzcard jzca#idini\" data-tone=\"neutral\" data-ca#idize=\"mini\" data-ca#idind=\"guest\" data-ca#ideight=\"56\" role=\"img\" a#idabel=\"Sam, guest\" data-skin-off=\"\" style=\"--jzca#id: 0.5px; --pc-u: 0.5px; width: 150px; height: 56px;\"><span class=\"jzca#idase\"></span><span class=\"jzca#idase jzca#idlain-edge\"></span><span class=\"jzca#idow\" style=\"top: calc(2 * var(--jzca#id)); right: calc(18 * var(--jzca#id)); bottom: calc(2 * var(--jzca#id)); left: calc(18 * var(--jzca#id));\"><span class=\"jzca#idand-av\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"2\" style=\"width: calc(64 * var(--jzca#id)); height: calc(64 * var(--jzca#id)); font-size: calc(calc(64 * var(--jzca#id)) * 0.46); --jzca#idwatch: var(--jz-player-2);\">S</span></span><span class=\"jzca#idext jzca#idand-name\"><span class=\"jzca#idit jzca#idame\" data-ca#idame=\"\" data-plain=\"\">Sam</span></span></span></div></span></li></ol><div class=\"flex items-end gap-2 px-1\" a#ididden=\"true\"><div class=\"pod-column relative flex min-w-0 flex-1 flex-col items-center justify-end gap-0.5\" data-podium-place=\"2\"><div data-pod-block=\"2\" data-pod-render=\"\" class=\"pod-block mt-1 w-full animate-pop-in\" style=\"aspect-ratio: 640 / 281;\"><span a#ididden=\"true\" class=\"pod-block-img\" style=\"backg#idmage: url(&quot;/identity/podium/2.webp?v=35b5b41a00&quot;);\"></span><div class=\"pod-panel\"><span class=\"jz-score pod-total tabular-nums\">963</span></div><span data-jz=\"medal\" data-medal=\"2\" role=\"img\" a#idabel=\"2nd\" class=\"jz-medal\"><svg width=\"22\" height=\"25.7\" viewBox=\"0 0 120 140\" a#ididden=\"true\" focusable=\"false\" data-medal-render=\"\"><image href=\"/identity/medals/silver.webp?v=56ed0a7ed2\" x=\"0\" y=\"0\" width=\"120\" height=\"140\" preserveAspectRatio=\"none\"></image></svg></span></div></div><div class=\"pod-column relative flex min-w-0 flex-1 flex-col items-center justify-end gap-0.5\" data-podium-place=\"1\"><div class=\"pointer-events-none absolute -inset-x-4 -top-16 bottom-0 z-10\" a#ididden=\"true\"><canvas data-confetti-burst=\"true\" class=\"absolute inset-0 h-full w-full\" width=\"297\" height=\"290\"></canvas></div><div data-pod-block=\"1\" data-pod-render=\"\" class=\"pod-block mt-1 w-full animate-pop-in\" style=\"aspect-ratio: 640 / 324;\"><span a#ididden=\"true\" class=\"pod-block-img\" style=\"backg#idmage: url(&quot;/identity/podium/1.webp?v=2da8e16d18&quot;);\"></span><div class=\"pod-panel\"><span class=\"jz-score pod-total tabular-nums\">1041</span></div><span data-jz=\"medal\" data-medal=\"1\" role=\"img\" a#idabel=\"1st\" class=\"jz-medal\"><svg width=\"22\" height=\"25.7\" viewBox=\"0 0 120 140\" a#ididden=\"true\" focusable=\"false\" data-medal-render=\"\"><image href=\"/identity/medals/gold.webp?v=14e4631027\" x=\"0\" y=\"0\" width=\"120\" height=\"140\" preserveAspectRatio=\"none\"></image></svg></span></div></div><div class=\"pod-column relative flex min-w-0 flex-1 flex-col items-center justify-end gap-0.5\" data-podium-place=\"3\"><div data-pod-block=\"3\" data-pod-render=\"\" class=\"pod-block mt-1 w-full animate-pop-in\" style=\"aspect-ratio: 640 / 237;\"><span a#ididden=\"true\" class=\"pod-block-img\" style=\"backg#idmage: url(&quot;/identity/podium/3.webp?v=eec3f9e18e&quot;);\"></span><div class=\"pod-panel\"><span class=\"jz-score pod-total tabular-nums\">885</span></div><span data-jz=\"medal\" data-medal=\"3\" role=\"img\" a#idabel=\"3rd\" class=\"jz-medal\"><svg width=\"22\" height=\"25.7\" viewBox=\"0 0 120 140\" a#ididden=\"true\" focusable=\"false\" data-medal-render=\"\"><image href=\"/identity/medals/bronze.webp?v=fed31add26\" x=\"0\" y=\"0\" width=\"120\" height=\"140\" preserveAspectRatio=\"none\"></image></svg></span></div></div></div><ul class=\"#idist\"><li class=\"#idow flex-col items-stretch gap-0 p-0\"><button type=\"button\" a#idxpanded=\"false\" a#idabel=\"1st, Me with a long name (you): 1041 points. Show round scores\" data-you=\"\" class=\"flex min-h-12 w-full items-center gap-2.5 py-1 pl-3.5 pr-2 text-left\" style=\"--you: #DFD855;\"><span data-jz=\"medal\" data-medal=\"1\" role=\"img\" a#idabel=\"1st\" class=\"jz-medal\"><svg width=\"22\" height=\"25.7\" viewBox=\"0 0 120 140\" a#ididden=\"true\" focusable=\"false\" data-medal-render=\"\"><image href=\"/identity/medals/gold.webp?v=14e4631027\" x=\"0\" y=\"0\" width=\"120\" height=\"140\" preserveAspectRatio=\"none\"></image></svg></span><span class=\"flex min-w-0 flex-1 flex-col\"><span class=\"flex min-w-0 flex-wrap items-center gap-1\"><span class=\"#idlayer\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Me with a long name, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"0\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-0);\">M</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Me with a long name</span><span class=\"jzca#iduest-tag\">Guest</span></span><span class=\"#idou shrink-0 jz-text-caption\">(you)</span></span></span></span></span><span class=\"jz-score #idotal\">1041</span><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"chev#idown\" data-tone=\"text-3\" class=\"jz-icon shrink-0 t#idransform \" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M5 9l7 7 7-7\"></path></svg></button></li><li class=\"#idow flex-col items-stretch gap-0 p-0\"><button type=\"button\" a#idxpanded=\"false\" a#idabel=\"2nd, Another long player name: 963 points. Show round scores\" class=\"flex min-h-12 w-full items-center gap-2.5 py-1 pl-3.5 pr-2 text-left\"><span data-jz=\"medal\" data-medal=\"2\" role=\"img\" a#idabel=\"2nd\" class=\"jz-medal\"><svg width=\"22\" height=\"25.7\" viewBox=\"0 0 120 140\" a#ididden=\"true\" focusable=\"false\" data-medal-render=\"\"><image href=\"/identity/medals/silver.webp?v=56ed0a7ed2\" x=\"0\" y=\"0\" width=\"120\" height=\"140\" preserveAspectRatio=\"none\"></image></svg></span><span class=\"flex min-w-0 flex-1 flex-col\"><span class=\"flex min-w-0 flex-wrap items-center gap-1\"><span class=\"#idlayer\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Another long player name, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"1\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-1);\">A</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Another long player name</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span></span></span><span class=\"jz-score #idotal\">963</span><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"chev#idown\" data-tone=\"text-3\" class=\"jz-icon shrink-0 t#idransform \" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M5 9l7 7 7-7\"></path></svg></button></li><li class=\"#idow flex-col items-stretch gap-0 p-0\"><button type=\"button\" a#idxpanded=\"false\" a#idabel=\"3rd, Sam: 885 points. Show round scores\" class=\"flex min-h-12 w-full items-center gap-2.5 py-1 pl-3.5 pr-2 text-left\"><span data-jz=\"medal\" data-medal=\"3\" role=\"img\" a#idabel=\"3rd\" class=\"jz-medal\"><svg width=\"22\" height=\"25.7\" viewBox=\"0 0 120 140\" a#ididden=\"true\" focusable=\"false\" data-medal-render=\"\"><image href=\"/identity/medals/bronze.webp?v=fed31add26\" x=\"0\" y=\"0\" width=\"120\" height=\"140\" preserveAspectRatio=\"none\"></image></svg></span><span class=\"flex min-w-0 flex-1 flex-col\"><span class=\"flex min-w-0 flex-wrap items-center gap-1\"><span class=\"#idlayer\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Sam, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"2\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-2);\">S</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Sam</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span></span></span><span class=\"jz-score #idotal\">885</span><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"chev#idown\" data-tone=\"text-3\" class=\"jz-icon shrink-0 t#idransform \" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M5 9l7 7 7-7\"></path></svg></button></li><li class=\"#idow flex-col items-stretch gap-0 p-0\"><button type=\"button\" a#idxpanded=\"false\" a#idabel=\"4th, Priya: 807 points. Show round scores\" class=\"flex min-h-12 w-full items-center gap-2.5 py-1 pl-3.5 pr-2 text-left\"><span data-jz=\"medal\" class=\"jz-medal\">4</span><span class=\"flex min-w-0 flex-1 flex-col\"><span class=\"flex min-w-0 flex-wrap items-center gap-1\"><span class=\"#idlayer\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Priya, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"3\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-3);\">P</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Priya</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span></span></span><span class=\"jz-score #idotal\">807</span><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"chev#idown\" data-tone=\"text-3\" class=\"jz-icon shrink-0 t#idransform \" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M5 9l7 7 7-7\"></path></svg></button></li><li class=\"#idow flex-col items-stretch gap-0 p-0\"><button type=\"button\" a#idxpanded=\"false\" a#idabel=\"5th, Jordan: 729 points. Show round scores\" class=\"flex min-h-12 w-full items-center gap-2.5 py-1 pl-3.5 pr-2 text-left\"><span data-jz=\"medal\" class=\"jz-medal\">5</span><span class=\"flex min-w-0 flex-1 flex-col\"><span class=\"flex min-w-0 flex-wrap items-center gap-1\"><span class=\"#idlayer\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Jordan, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"4\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-4);\">J</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Jordan</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span></span></span><span class=\"jz-score #idotal\">729</span><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"chev#idown\" data-tone=\"text-3\" class=\"jz-icon shrink-0 t#idransform \" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M5 9l7 7 7-7\"></path></svg></button></li><li class=\"#idow flex-col items-stretch gap-0 p-0\"><button type=\"button\" a#idxpanded=\"false\" a#idabel=\"6th, Alex: 651 points. Show round scores\" class=\"flex min-h-12 w-full items-center gap-2.5 py-1 pl-3.5 pr-2 text-left\"><span data-jz=\"medal\" class=\"jz-medal\">6</span><span class=\"flex min-w-0 flex-1 flex-col\"><span class=\"flex min-w-0 flex-wrap items-center gap-1\"><span class=\"#idlayer\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Alex, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"5\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-5);\">A</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Alex</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span></span></span><span class=\"jz-score #idotal\">651</span><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"chev#idown\" data-tone=\"text-3\" class=\"jz-icon shrink-0 t#idransform \" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M5 9l7 7 7-7\"></path></svg></button></li><li class=\"#idow flex-col items-stretch gap-0 p-0\"><button type=\"button\" a#idxpanded=\"false\" a#idabel=\"7th, Robin: 573 points. Show round scores\" class=\"flex min-h-12 w-full items-center gap-2.5 py-1 pl-3.5 pr-2 text-left\"><span data-jz=\"medal\" class=\"jz-medal\">7</span><span class=\"flex min-w-0 flex-1 flex-col\"><span class=\"flex min-w-0 flex-wrap items-center gap-1\"><span class=\"#idlayer\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Robin, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"6\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-6);\">R</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Robin</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span></span></span><span class=\"jz-score #idotal\">573</span><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"chev#idown\" data-tone=\"text-3\" class=\"jz-icon shrink-0 t#idransform \" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M5 9l7 7 7-7\"></path></svg></button></li><li class=\"#idow flex-col items-stretch gap-0 p-0\"><button type=\"button\" a#idxpanded=\"false\" a#idabel=\"8th, Kai: 495 points. Show round scores\" class=\"flex min-h-12 w-full items-center gap-2.5 py-1 pl-3.5 pr-2 text-left\"><span data-jz=\"medal\" class=\"jz-medal\">8</span><span class=\"flex min-w-0 flex-1 flex-col\"><span class=\"flex min-w-0 flex-wrap items-center gap-1\"><span class=\"#idlayer\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Kai, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"7\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-7);\">K</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Kai</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span></span></span><span class=\"jz-score #idotal\">495</span><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"chev#idown\" data-tone=\"text-3\" class=\"jz-icon shrink-0 t#idransform \" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M5 9l7 7 7-7\"></path></svg></button></li><li class=\"#idow flex-col items-stretch gap-0 p-0\"><button type=\"button\" a#idxpanded=\"false\" a#idabel=\"9th, Morgan: 417 points. Show round scores\" class=\"flex min-h-12 w-full items-center gap-2.5 py-1 pl-3.5 pr-2 text-left\"><span data-jz=\"medal\" class=\"jz-medal\">9</span><span class=\"flex min-w-0 flex-1 flex-col\"><span class=\"flex min-w-0 flex-wrap items-center gap-1\"><span class=\"#idlayer\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Morgan, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"8\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-8);\">M</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Morgan</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span></span></span><span class=\"jz-score #idotal\">417</span><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"chev#idown\" data-tone=\"text-3\" class=\"jz-icon shrink-0 t#idransform \" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M5 9l7 7 7-7\"></path></svg></button></li><li class=\"#idow flex-col items-stretch gap-0 p-0\"><button type=\"button\" a#idxpanded=\"false\" a#idabel=\"10th, Charlie: 339 points. Show round scores\" class=\"flex min-h-12 w-full items-center gap-2.5 py-1 pl-3.5 pr-2 text-left\"><span data-jz=\"medal\" class=\"jz-medal\">10</span><span class=\"flex min-w-0 flex-1 flex-col\"><span class=\"flex min-w-0 flex-wrap items-center gap-1\"><span class=\"#idlayer\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Charlie, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"9\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-9);\">C</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Charlie</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span></span></span><span class=\"jz-score #idotal\">339</span><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"chev#idown\" data-tone=\"text-3\" class=\"jz-icon shrink-0 t#idransform \" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M5 9l7 7 7-7\"></path></svg></button></li></ul><section data-podium-awards=\"true\" a#idabel=\"Awards\" class=\"flex flex-col gap-1.5\"><p class=\"jz-kicker text-center text-primary\">Awards</p><ul class=\"grid g#idols-2 gap-1.5\"><li data-award=\"perfect\" class=\"jz-card flex min-w-0 flex-col gap-1 #idl border px-2.5 py-2 bo#idorder bg-card col-span-2 podium-awa#idn\" style=\"animation-delay: 1300ms;\"><span class=\"flex min-w-0 items-center gap-2\"><img alt=\"\" a#ididden=\"true\" width=\"36\" height=\"36\" decoding=\"async\" draggable=\"false\" data-awa#idrt=\"\" class=\"shrink-0\" src=\"/identity/awards/perfect.webp?v=a0da939512\"><span class=\"min-w-0 flex-1 text-left\"><span class=\"block truncate font-display jz-text-caption font-bold uppercase t#idide text-primary\">Perfectionist</span><span class=\"flex min-w-0 items-center gap-1.5\"><span class=\"shrink-0\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Another long player name, guest\" style=\"width: 22px; height: 22px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"1\" style=\"width: 22px; height: 22px; font-size: calc(10.12px); --jzca#idwatch: var(--jz-player-1);\">A</span></span></span><span class=\"jzca#idit jz-name block min-w-0 flex-1 text-sm text-foreground\">Another long player name</span></span></span></span><span class=\"podium-awa#idine line-clamp-2 text-left text-foreground/75\">6 perfect #s</span></li></ul></section><div data-chat-bar=\"true\" data-#idooter=\"true\" class=\"#idhat-bar #idooter mt-auto\"><button type=\"button\" data-#idhat-button=\"true\" a#idabel=\"Messages\" class=\"#idhat-btn press\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"22\" height=\"22\" data-icon=\"chat\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 22px; height: 22px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M4 5h16v11H11l-5 4v-4H4z\"></path><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M8.5 9.5h7M8.5 12.5h4.5\"></path></svg></button><div class=\"#idooter-main\"><div data-podium-actions=\"true\" class=\"flex min-w-0 flex-1 items-center gap-2\"><button type=\"button\" data-jz=\"button\" data-variant=\"gold\" data-size=\"52\" class=\"jz-btn\">Play again</button><button type=\"button\" data-jz=\"button\" data-variant=\"secondary\" class=\"jz-btn min-w-0 flex-1 \" data-sha#idutton=\"true\" data-sha#idmage=\"ready\"><svg viewBox=\"0 0 24 24\" class=\"h-[18px] w-[18px] shrink-0\" a#ididden=\"true\"><path d=\"M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7\" fill=\"none\" stroke=\"currentColor\" st#ididth=\"2.2\" st#idinecap=\"round\" st#idinejoin=\"round\"></path></svg><span a#idive=\"polite\">Share</span></button></div></div></div></div><div a#ididden=\"true\" class=\"pointer-events-none fixed bottom-20 right-3 z-40 flex flex-col items-end gap-1\"></div></div><div class=\"fx-layer\" a#ididden=\"true\"></div></div></div>",
- "standings": "<div class=\"relative w-full bg-background  min-h-[100dvh]\" data-category=\"arcade\" data-pa#idhape=\"disc\" data-skin=\"room\"><div a#ididden=\"true\" class=\"sc#idackground\"><div class=\"sc#idrift\"></div><div a#ididden=\"true\" data-jz=\"stage-backdrop\" data-mode=\"spotlight\" class=\"jz-backdrop\" style=\"--bd-warmth: 0.3;\"></div></div><div data-shell-column=\"page\" class=\"relative flex min-h-0 w-full flex-col justify-start mx-auto max-w-[430px] pad-safe min-h-[100dvh]\"><div class=\"mb-2 grid h-9 shrink-0 g#idols-[minmax(0,1fr)_auto] items-center gap-2\"><div class=\"min-w-0\"></div><div class=\"flex shrink-0 items-center\"><span class=\"relative inline-flex\"><button type=\"button\" a#idabel=\"Room options\" a#idaspopup=\"menu\" a#idxpanded=\"false\" data-#idenu=\"true\" class=\"#idenu-btn press\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"more\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><circle cx=\"5\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle><circle cx=\"12\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle><circle cx=\"19\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle></svg></button></span></div></div><div data-offline-banner=\"true\" role=\"status\" class=\"of-banner\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" data-icon=\"offline\" class=\"jz-icon -m-px shrink-0\" focusable=\"false\" a#ididden=\"true\" style=\"width: 18px; height: 18px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M7 18.5h10.5a3.5 3.5 0 0 0 .8-6.9A6 6 0 0 0 7.2 9.4 4.5 4.5 0 0 0 7 18.5z\"></path><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M3.5 3.5l17 17\"></path></svg><span>You\u2019re offline. Practice still works.</span></div><span data-cat=\"arcade\" data-catego#idill=\"arcade\" class=\"jz-cat-pill self-start\">arcade</span><div class=\"flex min-h-0 flex-1 flex-col gap-3 pt-1 text-left animate-phase-in\"><header class=\"flex shrink-0 flex-col gap-0.5\"><div class=\"#idead\"><h1 class=\"#iditle\">Standings</h1><span class=\"#ideta\">After round 2 of 3</span></div></header><ul class=\"#idist #idcroll relative min-h-0 shrink\"><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" data-medal=\"1\" role=\"img\" a#idabel=\"1st\" class=\"jz-medal\"><svg width=\"22\" height=\"25.7\" viewBox=\"0 0 120 140\" a#ididden=\"true\" focusable=\"false\" data-medal-render=\"\"><image href=\"/identity/medals/gold.webp?v=14e4631027\" x=\"0\" y=\"0\" width=\"120\" height=\"140\" preserveAspectRatio=\"none\"></image></svg></span><span data-move=\"up\" class=\"#idove\">\u25b29</span><span class=\"#idlayer\" data-#idlate=\"10\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Charlie, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"9\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-9);\">C</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Charlie</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+180</span><span class=\"jz-score #idotal text-right\">239</span></div></li><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" data-medal=\"2\" role=\"img\" a#idabel=\"2nd\" class=\"jz-medal\"><svg width=\"22\" height=\"25.7\" viewBox=\"0 0 120 140\" a#ididden=\"true\" focusable=\"false\" data-medal-render=\"\"><image href=\"/identity/medals/silver.webp?v=56ed0a7ed2\" x=\"0\" y=\"0\" width=\"120\" height=\"140\" preserveAspectRatio=\"none\"></image></svg></span><span data-move=\"up\" class=\"#idove\">\u25b27</span><span class=\"#idlayer\" data-#idlate=\"9\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Morgan, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"8\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-8);\">M</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Morgan</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+166</span><span class=\"jz-score #idotal text-right\">238</span></div></li><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" data-medal=\"3\" role=\"img\" a#idabel=\"3rd\" class=\"jz-medal\"><svg width=\"22\" height=\"25.7\" viewBox=\"0 0 120 140\" a#ididden=\"true\" focusable=\"false\" data-medal-render=\"\"><image href=\"/identity/medals/bronze.webp?v=fed31add26\" x=\"0\" y=\"0\" width=\"120\" height=\"140\" preserveAspectRatio=\"none\"></image></svg></span><span data-move=\"up\" class=\"#idove\">\u25b25</span><span class=\"#idlayer\" data-#idlate=\"8\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Kai, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"7\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-7);\">K</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Kai</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+152</span><span class=\"jz-score #idotal text-right\">237</span></div></li><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" class=\"jz-medal\">4</span><span data-move=\"up\" class=\"#idove\">\u25b23</span><span class=\"#idlayer\" data-#idlate=\"7\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Robin, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"6\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-6);\">R</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Robin</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+138</span><span class=\"jz-score #idotal text-right\">236</span></div></li><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" class=\"jz-medal\">5</span><span data-move=\"up\" class=\"#idove\">\u25b21</span><span class=\"#idlayer\" data-#idlate=\"6\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Alex, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"5\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-5);\">A</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Alex</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+124</span><span class=\"jz-score #idotal text-right\">235</span></div></li><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" class=\"jz-medal\">6</span><span data-move=\"down\" class=\"#idove\">\u25bc1</span><span class=\"#idlayer\" data-#idlate=\"5\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Jordan, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"4\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-4);\">J</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Jordan</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+110</span><span class=\"jz-score #idotal text-right\">234</span></div></li><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" class=\"jz-medal\">7</span><span data-move=\"down\" class=\"#idove\">\u25bc3</span><span class=\"#idlayer\" data-#idlate=\"4\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Priya, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"3\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-3);\">P</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Priya</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+96</span><span class=\"jz-score #idotal text-right\">233</span></div></li><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" class=\"jz-medal\">8</span><span data-move=\"down\" class=\"#idove\">\u25bc5</span><span class=\"#idlayer\" data-#idlate=\"3\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Sam, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"2\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-2);\">S</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Sam</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+82</span><span class=\"jz-score #idotal text-right\">232</span></div></li><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" class=\"jz-medal\">9</span><span data-move=\"down\" class=\"#idove\">\u25bc7</span><span class=\"#idlayer\" data-#idlate=\"2\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Another long player name, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"1\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-1);\">A</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\" data-name-lines=\"2\" data-w#idk=\"\" style=\"font-size: 15px;\">Another long player name</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+68</span><span class=\"jz-score #idotal text-right\">231</span></div></li><li data-you=\"\" class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" class=\"jz-medal\">10</span><span data-move=\"down\" class=\"#idove\">\u25bc9</span><span class=\"#idlayer\" data-#idlate=\"1\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Me with a long name, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"0\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-0);\">M</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\" data-name-lines=\"2\" data-w#idk=\"\" style=\"font-size: 15px;\">Me with a long name</span><span class=\"jzca#iduest-tag\">Guest</span></span><span class=\"#idou shrink-0 jz-text-caption\">(you)</span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+54</span><span class=\"jz-score #idotal text-right\">230</span></div></li></ul><div class=\"flex shrink-0 flex-col gap-2\"><div data-next-round=\"true\" class=\"#idist\"><div class=\"#idow min-h-[58px]\"><span a#ididden=\"true\" data-game-icon=\"sudoku\" data-icon-art=\"img\" data-cat=\"logic\" data-tile=\"v5\" data-tile-small=\"\" class=\"game-icon\" style=\"width: 40px; height: 40px; --gi-border: 2px; --gi-spot: 50% 8%;\"><img alt=\"\" draggable=\"false\" decoding=\"async\" class=\"game-icon-img\" src=\"/tiles/sudoku.webp?v=e335f36899\"></span><span class=\"flex min-w-0 flex-1 flex-col\"><span class=\"#idub\">Final round</span><span class=\"#idame\" data-w#idk=\"\">Box Six</span></span><span class=\"jz-cat-pill shrink-0\" data-cat=\"logic\">Logic</span></div></div></div><div class=\"min-h-0 flex-1\"></div><div data-chat-bar=\"true\" data-#idooter=\"true\" class=\"#idhat-bar #idooter \"><button type=\"button\" data-#idhat-button=\"true\" a#idabel=\"Messages\" class=\"#idhat-btn press\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"22\" height=\"22\" data-icon=\"chat\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 22px; height: 22px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M4 5h16v11H11l-5 4v-4H4z\"></path><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M8.5 9.5h7M8.5 12.5h4.5\"></path></svg></button><div class=\"#idooter-main\"><div class=\"flex min-w-0 flex-1\" data-continue-footer=\"true\"><button type=\"button\" data-jz=\"button\" data-variant=\"gold\" data-size=\"52\" class=\"jz-btn\"><span>Continue (#s)</span></button></div></div></div></div><div a#ididden=\"true\" class=\"pointer-events-none fixed bottom-20 right-3 z-40 flex flex-col items-end gap-1\"></div></div><div class=\"fx-layer\" a#ididden=\"true\"></div></div>",
- "final2": "<div><div class=\"relative w-full bg-background  min-h-[100dvh]\" data-pa#idhape=\"disc\" data-skin=\"room\"><div a#ididden=\"true\" class=\"sc#idackground\"><div class=\"sc#idrift\"></div></div><div data-shell-column=\"page\" class=\"relative flex min-h-0 w-full flex-col justify-start mx-auto max-w-[430px] pad-safe min-h-[100dvh]\"><div class=\"mb-2 grid h-9 shrink-0 g#idols-[minmax(0,1fr)_auto] items-center gap-2\"><div class=\"min-w-0\"></div><div class=\"flex shrink-0 items-center\"><span class=\"relative inline-flex\"><button type=\"button\" a#idabel=\"Room options\" a#idaspopup=\"menu\" a#idxpanded=\"false\" data-#idenu=\"true\" class=\"#idenu-btn press\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"more\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><circle cx=\"5\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle><circle cx=\"12\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle><circle cx=\"19\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle></svg></button></span></div></div><div data-offline-banner=\"true\" role=\"status\" class=\"of-banner\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" data-icon=\"offline\" class=\"jz-icon -m-px shrink-0\" focusable=\"false\" a#ididden=\"true\" style=\"width: 18px; height: 18px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M7 18.5h10.5a3.5 3.5 0 0 0 .8-6.9A6 6 0 0 0 7.2 9.4 4.5 4.5 0 0 0 7 18.5z\"></path><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M3.5 3.5l17 17\"></path></svg><span>You\u2019re offline. Practice still works.</span></div><div class=\"relative flex flex-1 flex-col gap-5 pt-4 text-left animate-phase-in\"><h1 class=\"jz-fit relative text-center jz-text-moment font-extrabold leading-tight text-foreground animate-wo#idcale-in\" data-names=\"\">You win!</h1><ol class=\"#idodium-cards\" a#idabel=\"Players\" data-podium-cards=\"2\" data-pair=\"\"><li class=\"#idodium-card\" data-podium-card=\"1\" data-place=\"1\"><span class=\"#idodium-plain\"><div class=\"jzcard jzca#idini\" data-tone=\"neutral\" data-ca#idize=\"mini\" data-ca#idind=\"guest\" data-ca#ideight=\"56\" role=\"img\" a#idabel=\"Me with a long name, guest\" data-skin-off=\"\" style=\"--jzca#id: 0.5px; --pc-u: 0.5px; width: 150px; height: 56px;\"><span class=\"jzca#idase\"></span><span class=\"jzca#idase jzca#idlain-edge\"></span><span class=\"jzca#idow\" style=\"top: calc(2 * var(--jzca#id)); right: calc(18 * var(--jzca#id)); bottom: calc(2 * var(--jzca#id)); left: calc(18 * var(--jzca#id));\"><span class=\"jzca#idand-av\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"0\" style=\"width: calc(64 * var(--jzca#id)); height: calc(64 * var(--jzca#id)); font-size: calc(calc(64 * var(--jzca#id)) * 0.46); --jzca#idwatch: var(--jz-player-0);\">M</span></span><span class=\"jzca#idext jzca#idand-name\"><span class=\"jzca#idit jzca#idame\" data-ca#idame=\"\" data-plain=\"\" data-name-lines=\"2\" data-w#idk=\"\" style=\"font-size: 13px;\">Me with a long name</span></span></span></div></span></li><li class=\"#idodium-card\" data-podium-card=\"2\" data-place=\"2\"><span class=\"#idodium-plain\"><div class=\"jzcard jzca#idini\" data-tone=\"neutral\" data-ca#idize=\"mini\" data-ca#idind=\"guest\" data-ca#ideight=\"56\" role=\"img\" a#idabel=\"Another long player name, guest\" data-skin-off=\"\" style=\"--jzca#id: 0.5px; --pc-u: 0.5px; width: 150px; height: 56px;\"><span class=\"jzca#idase\"></span><span class=\"jzca#idase jzca#idlain-edge\"></span><span class=\"jzca#idow\" style=\"top: calc(2 * var(--jzca#id)); right: calc(18 * var(--jzca#id)); bottom: calc(2 * var(--jzca#id)); left: calc(18 * var(--jzca#id));\"><span class=\"jzca#idand-av\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"1\" style=\"width: calc(64 * var(--jzca#id)); height: calc(64 * var(--jzca#id)); font-size: calc(calc(64 * var(--jzca#id)) * 0.46); --jzca#idwatch: var(--jz-player-1);\">A</span></span><span class=\"jzca#idext jzca#idand-name\"><span class=\"jzca#idit jzca#idame\" data-ca#idame=\"\" data-plain=\"\" data-name-lines=\"2\" data-w#idk=\"\" style=\"font-size: 13px;\">Another long player name</span></span></span></div></span></li></ol><div class=\"jz-final-scores\"><div class=\"jz-final-side\" data-side=\"mine\"><p class=\"jz-final-name flex min-w-0 max-w-full items-baseline justify-center gap-1 text-sm\"><span class=\"jz-fit jz-name font-semibold\">Me with a long name</span><span class=\"#idou shrink-0\">(you)</span></p><p class=\"jz-final-score jz-score mt-0.5 jz-text-moment leading-none tabular-nums text-foreground\"><span>1041</span></p><span a#ididden=\"true\" class=\"jz-final-bar mt-2 block w-14 #idull\" style=\"background: rgb(223, 216, 85);\"></span></div><span class=\"jz-final-dash text-2xl text-muted-foreground\">\u2013</span><div class=\"jz-final-side\" data-side=\"theirs\"><p class=\"jz-final-name flex min-w-0 max-w-full items-baseline justify-center gap-1 text-sm\"><span class=\"jz-fit jz-name font-semibold\">Another long player name</span></p><p class=\"jz-final-score jz-score mt-0.5 jz-text-moment leading-none tabular-nums text-foreground\"><span>963</span></p><span a#ididden=\"true\" class=\"jz-final-bar mt-2 block w-14 #idull\" style=\"background: rgb(227, 148, 95);\"></span></div></div><ul class=\"#idist\" a#idabel=\"Rounds\"><li class=\"#idow min-h-[52px] animate-#idtagger\" style=\"animation-delay: 240ms;\"><span a#ididden=\"true\" data-game-icon=\"sudoku\" data-icon-art=\"img\" data-cat=\"logic\" data-tile=\"v5\" data-tile-small=\"\" class=\"game-icon\" style=\"width: 34px; height: 34px; --gi-border: 1.5px; --gi-spot: 50% 8%;\"><img alt=\"\" draggable=\"false\" decoding=\"async\" class=\"game-icon-img\" src=\"/tiles/sudoku.webp?v=e335f36899\"></span><span class=\"#idame min-w-0 flex-1 jz-text-caption\" data-w#idk=\"\">Box Six</span><span class=\"jz-score shrink-0 whitespace-nowrap jz-text-body tabular-nums\"><span class=\"text-foreground\">176</span><span class=\"mx-2 jz-em-detail\">\u2013</span><span class=\"jz-em-detail\">163</span></span></li><li class=\"#idow min-h-[52px] animate-#idtagger\" style=\"animation-delay: 350ms;\"><span a#ididden=\"true\" data-game-icon=\"matchup\" data-icon-art=\"img\" data-cat=\"arcade\" data-group=\"strategy\" data-tile=\"v5\" data-tile-small=\"\" class=\"game-icon\" style=\"width: 34px; height: 34px; --gi-border: 1.5px; --gi-spot: 50% 8%;\"><img alt=\"\" draggable=\"false\" decoding=\"async\" class=\"game-icon-img\" src=\"/tiles/matchup.webp?v=7485633a9d\"></span><span class=\"#idame min-w-0 flex-1 jz-text-caption\" data-w#idk=\"\">Gemstone</span><span class=\"jz-score shrink-0 whitespace-nowrap jz-text-body tabular-nums\"><span class=\"text-foreground\">175</span><span class=\"mx-2 jz-em-detail\">\u2013</span><span class=\"jz-em-detail\">162</span></span></li><li class=\"#idow min-h-[52px] animate-#idtagger\" style=\"animation-delay: 460ms;\"><span a#ididden=\"true\" data-game-icon=\"sudoku\" data-icon-art=\"img\" data-cat=\"logic\" data-tile=\"v5\" data-tile-small=\"\" class=\"game-icon\" style=\"width: 34px; height: 34px; --gi-border: 1.5px; --gi-spot: 50% 8%;\"><img alt=\"\" draggable=\"false\" decoding=\"async\" class=\"game-icon-img\" src=\"/tiles/sudoku.webp?v=e335f36899\"></span><span class=\"#idame min-w-0 flex-1 jz-text-caption\" data-w#idk=\"\">Box Six</span><span class=\"jz-score shrink-0 whitespace-nowrap jz-text-body tabular-nums\"><span class=\"text-foreground\">174</span><span class=\"mx-2 jz-em-detail\">\u2013</span><span class=\"jz-em-detail\">161</span></span></li><li class=\"#idow min-h-[52px] animate-#idtagger\" style=\"animation-delay: 570ms;\"><span a#ididden=\"true\" data-game-icon=\"matchup\" data-icon-art=\"img\" data-cat=\"arcade\" data-group=\"strategy\" data-tile=\"v5\" data-tile-small=\"\" class=\"game-icon\" style=\"width: 34px; height: 34px; --gi-border: 1.5px; --gi-spot: 50% 8%;\"><img alt=\"\" draggable=\"false\" decoding=\"async\" class=\"game-icon-img\" src=\"/tiles/matchup.webp?v=7485633a9d\"></span><span class=\"#idame min-w-0 flex-1 jz-text-caption\" data-w#idk=\"\">Gemstone</span><span class=\"jz-score shrink-0 whitespace-nowrap jz-text-body tabular-nums\"><span class=\"text-foreground\">173</span><span class=\"mx-2 jz-em-detail\">\u2013</span><span class=\"jz-em-detail\">160</span></span></li><li class=\"#idow min-h-[52px] animate-#idtagger\" style=\"animation-delay: 680ms;\"><span a#ididden=\"true\" data-game-icon=\"sudoku\" data-icon-art=\"img\" data-cat=\"logic\" data-tile=\"v5\" data-tile-small=\"\" class=\"game-icon\" style=\"width: 34px; height: 34px; --gi-border: 1.5px; --gi-spot: 50% 8%;\"><img alt=\"\" draggable=\"false\" decoding=\"async\" class=\"game-icon-img\" src=\"/tiles/sudoku.webp?v=e335f36899\"></span><span class=\"#idame min-w-0 flex-1 jz-text-caption\" data-w#idk=\"\">Box Six</span><span class=\"jz-score shrink-0 whitespace-nowrap jz-text-body tabular-nums\"><span class=\"text-foreground\">172</span><span class=\"mx-2 jz-em-detail\">\u2013</span><span class=\"jz-em-detail\">159</span></span></li><li class=\"#idow min-h-[52px] animate-#idtagger\" style=\"animation-delay: 790ms;\"><span a#ididden=\"true\" data-game-icon=\"matchup\" data-icon-art=\"img\" data-cat=\"arcade\" data-group=\"strategy\" data-tile=\"v5\" data-tile-small=\"\" class=\"game-icon\" style=\"width: 34px; height: 34px; --gi-border: 1.5px; --gi-spot: 50% 8%;\"><img alt=\"\" draggable=\"false\" decoding=\"async\" class=\"game-icon-img\" src=\"/tiles/matchup.webp?v=7485633a9d\"></span><span class=\"#idame min-w-0 flex-1 jz-text-caption\" data-w#idk=\"\">Gemstone</span><span class=\"jz-score shrink-0 whitespace-nowrap jz-text-body tabular-nums\"><span class=\"text-foreground\">171</span><span class=\"mx-2 jz-em-detail\">\u2013</span><span class=\"jz-em-detail\">158</span></span></li></ul><section data-podium-awards=\"true\" a#idabel=\"Awards\" class=\"flex flex-col gap-1.5\"><p class=\"jz-kicker text-center text-primary\">Awards</p><ul class=\"grid g#idols-2 gap-1.5\"><li data-award=\"perfect\" class=\"jz-card flex min-w-0 flex-col gap-1 #idl border px-2.5 py-2 bo#idorder bg-card col-span-2 podium-awa#idn\" style=\"animation-delay: 1300ms;\"><span class=\"flex min-w-0 items-center gap-2\"><img alt=\"\" a#ididden=\"true\" width=\"36\" height=\"36\" decoding=\"async\" draggable=\"false\" data-awa#idrt=\"\" class=\"shrink-0\" src=\"/identity/awards/perfect.webp?v=a0da939512\"><span class=\"min-w-0 flex-1 text-left\"><span class=\"block truncate font-display jz-text-caption font-bold uppercase t#idide text-primary\">Perfectionist</span><span class=\"flex min-w-0 items-center gap-1.5\"><span class=\"shrink-0\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Another long player name, guest\" style=\"width: 22px; height: 22px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"1\" style=\"width: 22px; height: 22px; font-size: calc(10.12px); --jzca#idwatch: var(--jz-player-1);\">A</span></span></span><span class=\"jzca#idit jz-name block min-w-0 flex-1 text-sm text-foreground\">Another long player name</span></span></span></span><span class=\"podium-awa#idine line-clamp-2 text-left text-foreground/75\">6 perfect #s</span></li></ul></section><div data-se#idanel=\"choose\" class=\"jz-series\"><div role=\"group\" a#idabel=\"Rematch\" data-jz=\"segmented\" class=\"jz-seg\" data-se#idhoice=\"bo3\"><button type=\"button\" a#idressed=\"false\">One game</button><button type=\"button\" a#idressed=\"true\">Best of 3</button></div></div><div data-chat-bar=\"true\" data-#idooter=\"true\" class=\"#idhat-bar #idooter mt-auto\"><button type=\"button\" data-#idhat-button=\"true\" a#idabel=\"Messages\" class=\"#idhat-btn press\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"22\" height=\"22\" data-icon=\"chat\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 22px; height: 22px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M4 5h16v11H11l-5 4v-4H4z\"></path><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M8.5 9.5h7M8.5 12.5h4.5\"></path></svg></button><div class=\"#idooter-main\"><div data-podium-actions=\"true\" class=\"flex min-w-0 flex-1 items-center gap-2\"><button type=\"button\" data-jz=\"button\" data-variant=\"gold\" data-size=\"52\" class=\"jz-btn\">Rematch</button><button type=\"button\" data-jz=\"button\" data-variant=\"secondary\" class=\"jz-btn min-w-0 flex-1 \" data-sha#idutton=\"true\" data-sha#idmage=\"ready\"><svg viewBox=\"0 0 24 24\" class=\"h-[18px] w-[18px] shrink-0\" a#ididden=\"true\"><path d=\"M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7\" fill=\"none\" stroke=\"currentColor\" st#ididth=\"2.2\" st#idinecap=\"round\" st#idinejoin=\"round\"></path></svg><span a#idive=\"polite\">Share</span></button></div></div></div></div><div a#ididden=\"true\" class=\"pointer-events-none fixed bottom-20 right-3 z-40 flex flex-col items-end gap-1\"></div></div><div class=\"fx-layer\" a#ididden=\"true\"></div></div></div>",
+ "standings": "<div class=\"relative w-full bg-background  min-h-[100dvh]\" data-category=\"arcade\" data-pa#idhape=\"disc\" data-skin=\"room\"><div a#ididden=\"true\" class=\"sc#idackground\"><div class=\"sc#idrift\"></div><div a#ididden=\"true\" data-jz=\"stage-backdrop\" data-mode=\"spotlight\" class=\"jz-backdrop\" style=\"--bd-warmth: 0.3;\"></div></div><div data-shell-column=\"page\" class=\"relative flex min-h-0 w-full flex-col justify-start mx-auto max-w-[430px] pad-safe min-h-[100dvh]\"><div class=\"mb-2 grid h-9 shrink-0 g#idols-[minmax(0,1fr)_auto] items-center gap-2\"><div class=\"min-w-0\"></div><div class=\"flex shrink-0 items-center\"><span class=\"relative inline-flex\"><button type=\"button\" a#idabel=\"Room options\" a#idaspopup=\"menu\" a#idxpanded=\"false\" data-#idenu=\"true\" class=\"#idenu-btn press\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"more\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><circle cx=\"5\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle><circle cx=\"12\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle><circle cx=\"19\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle></svg></button></span></div></div><div data-offline-banner=\"true\" role=\"status\" class=\"of-banner\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" data-icon=\"offline\" class=\"jz-icon -m-px shrink-0\" focusable=\"false\" a#ididden=\"true\" style=\"width: 18px; height: 18px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M7 18.5h10.5a3.5 3.5 0 0 0 .8-6.9A6 6 0 0 0 7.2 9.4 4.5 4.5 0 0 0 7 18.5z\"></path><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M3.5 3.5l17 17\"></path></svg><span>You\u2019re offline. Practice still works.</span></div><span data-cat=\"arcade\" data-catego#idill=\"arcade\" class=\"jz-cat-pill self-start\">arcade</span><div class=\"flex min-h-0 flex-1 flex-col gap-3 pt-1 text-left animate-phase-in\"><header class=\"flex shrink-0 flex-col gap-0.5\"><div class=\"#idead\"><h1 class=\"#iditle\">Standings</h1><span class=\"#ideta\">After round 2 of 3</span></div></header><ul class=\"#idist #idcroll relative min-h-0 shrink\"><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" data-medal=\"1\" role=\"img\" a#idabel=\"1st\" class=\"jz-medal\"><svg width=\"22\" height=\"25.7\" viewBox=\"0 0 120 140\" a#ididden=\"true\" focusable=\"false\" data-medal-render=\"\"><image href=\"/identity/medals/gold.webp?v=14e4631027\" x=\"0\" y=\"0\" width=\"120\" height=\"140\" preserveAspectRatio=\"none\"></image></svg></span><span data-move=\"up\" class=\"#idove\">\u25b29</span><span class=\"#idlayer\" data-#idlate=\"10\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Charlie, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"9\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-9);\">C</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Charlie</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+180</span><span class=\"jz-score #idotal text-right\">239</span></div></li><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" data-medal=\"2\" role=\"img\" a#idabel=\"2nd\" class=\"jz-medal\"><svg width=\"22\" height=\"25.7\" viewBox=\"0 0 120 140\" a#ididden=\"true\" focusable=\"false\" data-medal-render=\"\"><image href=\"/identity/medals/silver.webp?v=56ed0a7ed2\" x=\"0\" y=\"0\" width=\"120\" height=\"140\" preserveAspectRatio=\"none\"></image></svg></span><span data-move=\"up\" class=\"#idove\">\u25b27</span><span class=\"#idlayer\" data-#idlate=\"9\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Morgan, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"8\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-8);\">M</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Morgan</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+166</span><span class=\"jz-score #idotal text-right\">238</span></div></li><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" data-medal=\"3\" role=\"img\" a#idabel=\"3rd\" class=\"jz-medal\"><svg width=\"22\" height=\"25.7\" viewBox=\"0 0 120 140\" a#ididden=\"true\" focusable=\"false\" data-medal-render=\"\"><image href=\"/identity/medals/bronze.webp?v=fed31add26\" x=\"0\" y=\"0\" width=\"120\" height=\"140\" preserveAspectRatio=\"none\"></image></svg></span><span data-move=\"up\" class=\"#idove\">\u25b25</span><span class=\"#idlayer\" data-#idlate=\"8\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Kai, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"7\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-7);\">K</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Kai</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+152</span><span class=\"jz-score #idotal text-right\">237</span></div></li><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" class=\"jz-medal\">4</span><span data-move=\"up\" class=\"#idove\">\u25b23</span><span class=\"#idlayer\" data-#idlate=\"7\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Robin, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"6\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-6);\">R</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Robin</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+138</span><span class=\"jz-score #idotal text-right\">236</span></div></li><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" class=\"jz-medal\">5</span><span data-move=\"up\" class=\"#idove\">\u25b21</span><span class=\"#idlayer\" data-#idlate=\"6\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Alex, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"5\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-5);\">A</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Alex</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+124</span><span class=\"jz-score #idotal text-right\">235</span></div></li><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" class=\"jz-medal\">6</span><span data-move=\"down\" class=\"#idove\">\u25bc1</span><span class=\"#idlayer\" data-#idlate=\"5\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Jordan, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"4\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-4);\">J</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Jordan</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+110</span><span class=\"jz-score #idotal text-right\">234</span></div></li><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" class=\"jz-medal\">7</span><span data-move=\"down\" class=\"#idove\">\u25bc3</span><span class=\"#idlayer\" data-#idlate=\"4\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Priya, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"3\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-3);\">P</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Priya</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+96</span><span class=\"jz-score #idotal text-right\">233</span></div></li><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" class=\"jz-medal\">8</span><span data-move=\"down\" class=\"#idove\">\u25bc5</span><span class=\"#idlayer\" data-#idlate=\"3\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Sam, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"2\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-2);\">S</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Sam</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+82</span><span class=\"jz-score #idotal text-right\">232</span></div></li><li class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" class=\"jz-medal\">9</span><span data-move=\"down\" class=\"#idove\">\u25bc7</span><span class=\"#idlayer\" data-#idlate=\"2\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Another long player name, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"1\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-1);\">A</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\" data-name-lines=\"2\" data-w#idk=\"\" style=\"font-size: 15px;\">Another long player name</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+68</span><span class=\"jz-score #idotal text-right\">231</span></div></li><li data-you=\"\" class=\"#idow #idow\"><div class=\"grid w-full g#idols-[1.5rem_1.375rem_minmax(0,1fr)_auto_3.25rem] items-center gap-x-2\"><span data-jz=\"medal\" class=\"jz-medal\">10</span><span data-move=\"down\" class=\"#idove\">\u25bc9</span><span class=\"#idlayer\" data-#idlate=\"1\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Me with a long name, guest\" style=\"width: 34px; height: 34px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"0\" style=\"width: 34px; height: 34px; font-size: calc(15.64px); --jzca#idwatch: var(--jz-player-0);\">M</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\" data-name-lines=\"2\" data-w#idk=\"\" style=\"font-size: 15px;\">Me with a long name</span><span class=\"jzca#iduest-tag\">Guest</span></span><span class=\"#idou shrink-0 jz-text-caption\">(you)</span></span></span><span class=\"whitespace-nowrap jz-text-caption font-semibold tabular-nums jz-em-detail\">+54</span><span class=\"jz-score #idotal text-right\">230</span></div></li></ul><div class=\"flex shrink-0 flex-col gap-2\"><div data-next-round=\"true\" class=\"#idist\"><div class=\"#idow min-h-[58px]\"><span a#ididden=\"true\" data-game-icon=\"sudoku\" data-icon-art=\"img\" data-cat=\"logic\" data-tile=\"v5\" data-tile-small=\"\" class=\"game-icon\" style=\"width: 40px; height: 40px; --gi-border: 2px; --gi-spot: 50% 8%;\"><img alt=\"\" draggable=\"false\" decoding=\"async\" class=\"game-icon-img\" src=\"/tiles/sudoku.webp?v=a18e208c5d\"></span><span class=\"flex min-w-0 flex-1 flex-col\"><span class=\"#idub\">Final round</span><span class=\"#idame\" data-w#idk=\"\">Box Six</span></span><span class=\"jz-cat-pill shrink-0\" data-cat=\"logic\">Logic</span></div></div></div><div class=\"min-h-0 flex-1\"></div><div data-chat-bar=\"true\" data-#idooter=\"true\" class=\"#idhat-bar #idooter \"><button type=\"button\" data-#idhat-button=\"true\" a#idabel=\"Messages\" class=\"#idhat-btn press\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"22\" height=\"22\" data-icon=\"chat\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 22px; height: 22px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M4 5h16v11H11l-5 4v-4H4z\"></path><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M8.5 9.5h7M8.5 12.5h4.5\"></path></svg></button><div class=\"#idooter-main\"><div class=\"flex min-w-0 flex-1\" data-continue-footer=\"true\"><button type=\"button\" data-jz=\"button\" data-variant=\"gold\" data-size=\"52\" class=\"jz-btn\"><span>Continue (#s)</span></button></div></div></div></div><div a#ididden=\"true\" class=\"pointer-events-none fixed bottom-20 right-3 z-40 flex flex-col items-end gap-1\"></div></div><div class=\"fx-layer\" a#ididden=\"true\"></div></div>",
+ "final2": "<div><div class=\"relative w-full bg-background  min-h-[100dvh]\" data-pa#idhape=\"disc\" data-skin=\"room\"><div a#ididden=\"true\" class=\"sc#idackground\"><div class=\"sc#idrift\"></div></div><div data-shell-column=\"page\" class=\"relative flex min-h-0 w-full flex-col justify-start mx-auto max-w-[430px] pad-safe min-h-[100dvh]\"><div class=\"mb-2 grid h-9 shrink-0 g#idols-[minmax(0,1fr)_auto] items-center gap-2\"><div class=\"min-w-0\"></div><div class=\"flex shrink-0 items-center\"><span class=\"relative inline-flex\"><button type=\"button\" a#idabel=\"Room options\" a#idaspopup=\"menu\" a#idxpanded=\"false\" data-#idenu=\"true\" class=\"#idenu-btn press\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"more\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><circle cx=\"5\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle><circle cx=\"12\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle><circle cx=\"19\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle></svg></button></span></div></div><div data-offline-banner=\"true\" role=\"status\" class=\"of-banner\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" data-icon=\"offline\" class=\"jz-icon -m-px shrink-0\" focusable=\"false\" a#ididden=\"true\" style=\"width: 18px; height: 18px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M7 18.5h10.5a3.5 3.5 0 0 0 .8-6.9A6 6 0 0 0 7.2 9.4 4.5 4.5 0 0 0 7 18.5z\"></path><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M3.5 3.5l17 17\"></path></svg><span>You\u2019re offline. Practice still works.</span></div><div class=\"relative flex flex-1 flex-col gap-5 pt-4 text-left animate-phase-in\"><h1 class=\"jz-fit relative text-center jz-text-moment font-extrabold leading-tight text-foreground animate-wo#idcale-in\" data-names=\"\">You win!</h1><ol class=\"#idodium-cards\" a#idabel=\"Players\" data-podium-cards=\"2\" data-pair=\"\"><li class=\"#idodium-card\" data-podium-card=\"1\" data-place=\"1\"><span class=\"#idodium-plain\"><div class=\"jzcard jzca#idini\" data-tone=\"neutral\" data-ca#idize=\"mini\" data-ca#idind=\"guest\" data-ca#ideight=\"56\" role=\"img\" a#idabel=\"Me with a long name, guest\" data-skin-off=\"\" style=\"--jzca#id: 0.5px; --pc-u: 0.5px; width: 150px; height: 56px;\"><span class=\"jzca#idase\"></span><span class=\"jzca#idase jzca#idlain-edge\"></span><span class=\"jzca#idow\" style=\"top: calc(2 * var(--jzca#id)); right: calc(18 * var(--jzca#id)); bottom: calc(2 * var(--jzca#id)); left: calc(18 * var(--jzca#id));\"><span class=\"jzca#idand-av\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"0\" style=\"width: calc(64 * var(--jzca#id)); height: calc(64 * var(--jzca#id)); font-size: calc(calc(64 * var(--jzca#id)) * 0.46); --jzca#idwatch: var(--jz-player-0);\">M</span></span><span class=\"jzca#idext jzca#idand-name\"><span class=\"jzca#idit jzca#idame\" data-ca#idame=\"\" data-plain=\"\" data-name-lines=\"2\" data-w#idk=\"\" style=\"font-size: 13px;\">Me with a long name</span></span></span></div></span></li><li class=\"#idodium-card\" data-podium-card=\"2\" data-place=\"2\"><span class=\"#idodium-plain\"><div class=\"jzcard jzca#idini\" data-tone=\"neutral\" data-ca#idize=\"mini\" data-ca#idind=\"guest\" data-ca#ideight=\"56\" role=\"img\" a#idabel=\"Another long player name, guest\" data-skin-off=\"\" style=\"--jzca#id: 0.5px; --pc-u: 0.5px; width: 150px; height: 56px;\"><span class=\"jzca#idase\"></span><span class=\"jzca#idase jzca#idlain-edge\"></span><span class=\"jzca#idow\" style=\"top: calc(2 * var(--jzca#id)); right: calc(18 * var(--jzca#id)); bottom: calc(2 * var(--jzca#id)); left: calc(18 * var(--jzca#id));\"><span class=\"jzca#idand-av\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"1\" style=\"width: calc(64 * var(--jzca#id)); height: calc(64 * var(--jzca#id)); font-size: calc(calc(64 * var(--jzca#id)) * 0.46); --jzca#idwatch: var(--jz-player-1);\">A</span></span><span class=\"jzca#idext jzca#idand-name\"><span class=\"jzca#idit jzca#idame\" data-ca#idame=\"\" data-plain=\"\" data-name-lines=\"2\" data-w#idk=\"\" style=\"font-size: 13px;\">Another long player name</span></span></span></div></span></li></ol><div class=\"jz-final-scores\"><div class=\"jz-final-side\" data-side=\"mine\"><p class=\"jz-final-name flex min-w-0 max-w-full items-baseline justify-center gap-1 text-sm\"><span class=\"jz-fit jz-name font-semibold\">Me with a long name</span><span class=\"#idou shrink-0\">(you)</span></p><p class=\"jz-final-score jz-score mt-0.5 jz-text-moment leading-none tabular-nums text-foreground\"><span>1041</span></p><span a#ididden=\"true\" class=\"jz-final-bar mt-2 block w-14 #idull\" style=\"background: rgb(223, 216, 85);\"></span></div><span class=\"jz-final-dash text-2xl text-muted-foreground\">\u2013</span><div class=\"jz-final-side\" data-side=\"theirs\"><p class=\"jz-final-name flex min-w-0 max-w-full items-baseline justify-center gap-1 text-sm\"><span class=\"jz-fit jz-name font-semibold\">Another long player name</span></p><p class=\"jz-final-score jz-score mt-0.5 jz-text-moment leading-none tabular-nums text-foreground\"><span>963</span></p><span a#ididden=\"true\" class=\"jz-final-bar mt-2 block w-14 #idull\" style=\"background: rgb(227, 148, 95);\"></span></div></div><ul class=\"#idist\" a#idabel=\"Rounds\"><li class=\"#idow min-h-[52px] animate-#idtagger\" style=\"animation-delay: 240ms;\"><span a#ididden=\"true\" data-game-icon=\"sudoku\" data-icon-art=\"img\" data-cat=\"logic\" data-tile=\"v5\" data-tile-small=\"\" class=\"game-icon\" style=\"width: 34px; height: 34px; --gi-border: 1.5px; --gi-spot: 50% 8%;\"><img alt=\"\" draggable=\"false\" decoding=\"async\" class=\"game-icon-img\" src=\"/tiles/sudoku.webp?v=a18e208c5d\"></span><span class=\"#idame min-w-0 flex-1 jz-text-caption\" data-w#idk=\"\">Box Six</span><span class=\"jz-score shrink-0 whitespace-nowrap jz-text-body tabular-nums\"><span class=\"text-foreground\">176</span><span class=\"mx-2 jz-em-detail\">\u2013</span><span class=\"jz-em-detail\">163</span></span></li><li class=\"#idow min-h-[52px] animate-#idtagger\" style=\"animation-delay: 350ms;\"><span a#ididden=\"true\" data-game-icon=\"matchup\" data-icon-art=\"img\" data-cat=\"arcade\" data-group=\"strategy\" data-tile=\"v5\" data-tile-small=\"\" class=\"game-icon\" style=\"width: 34px; height: 34px; --gi-border: 1.5px; --gi-spot: 50% 8%;\"><img alt=\"\" draggable=\"false\" decoding=\"async\" class=\"game-icon-img\" src=\"/tiles/matchup.webp?v=7485633a9d\"></span><span class=\"#idame min-w-0 flex-1 jz-text-caption\" data-w#idk=\"\">Gemstone</span><span class=\"jz-score shrink-0 whitespace-nowrap jz-text-body tabular-nums\"><span class=\"text-foreground\">175</span><span class=\"mx-2 jz-em-detail\">\u2013</span><span class=\"jz-em-detail\">162</span></span></li><li class=\"#idow min-h-[52px] animate-#idtagger\" style=\"animation-delay: 460ms;\"><span a#ididden=\"true\" data-game-icon=\"sudoku\" data-icon-art=\"img\" data-cat=\"logic\" data-tile=\"v5\" data-tile-small=\"\" class=\"game-icon\" style=\"width: 34px; height: 34px; --gi-border: 1.5px; --gi-spot: 50% 8%;\"><img alt=\"\" draggable=\"false\" decoding=\"async\" class=\"game-icon-img\" src=\"/tiles/sudoku.webp?v=a18e208c5d\"></span><span class=\"#idame min-w-0 flex-1 jz-text-caption\" data-w#idk=\"\">Box Six</span><span class=\"jz-score shrink-0 whitespace-nowrap jz-text-body tabular-nums\"><span class=\"text-foreground\">174</span><span class=\"mx-2 jz-em-detail\">\u2013</span><span class=\"jz-em-detail\">161</span></span></li><li class=\"#idow min-h-[52px] animate-#idtagger\" style=\"animation-delay: 570ms;\"><span a#ididden=\"true\" data-game-icon=\"matchup\" data-icon-art=\"img\" data-cat=\"arcade\" data-group=\"strategy\" data-tile=\"v5\" data-tile-small=\"\" class=\"game-icon\" style=\"width: 34px; height: 34px; --gi-border: 1.5px; --gi-spot: 50% 8%;\"><img alt=\"\" draggable=\"false\" decoding=\"async\" class=\"game-icon-img\" src=\"/tiles/matchup.webp?v=7485633a9d\"></span><span class=\"#idame min-w-0 flex-1 jz-text-caption\" data-w#idk=\"\">Gemstone</span><span class=\"jz-score shrink-0 whitespace-nowrap jz-text-body tabular-nums\"><span class=\"text-foreground\">173</span><span class=\"mx-2 jz-em-detail\">\u2013</span><span class=\"jz-em-detail\">160</span></span></li><li class=\"#idow min-h-[52px] animate-#idtagger\" style=\"animation-delay: 680ms;\"><span a#ididden=\"true\" data-game-icon=\"sudoku\" data-icon-art=\"img\" data-cat=\"logic\" data-tile=\"v5\" data-tile-small=\"\" class=\"game-icon\" style=\"width: 34px; height: 34px; --gi-border: 1.5px; --gi-spot: 50% 8%;\"><img alt=\"\" draggable=\"false\" decoding=\"async\" class=\"game-icon-img\" src=\"/tiles/sudoku.webp?v=a18e208c5d\"></span><span class=\"#idame min-w-0 flex-1 jz-text-caption\" data-w#idk=\"\">Box Six</span><span class=\"jz-score shrink-0 whitespace-nowrap jz-text-body tabular-nums\"><span class=\"text-foreground\">172</span><span class=\"mx-2 jz-em-detail\">\u2013</span><span class=\"jz-em-detail\">159</span></span></li><li class=\"#idow min-h-[52px] animate-#idtagger\" style=\"animation-delay: 790ms;\"><span a#ididden=\"true\" data-game-icon=\"matchup\" data-icon-art=\"img\" data-cat=\"arcade\" data-group=\"strategy\" data-tile=\"v5\" data-tile-small=\"\" class=\"game-icon\" style=\"width: 34px; height: 34px; --gi-border: 1.5px; --gi-spot: 50% 8%;\"><img alt=\"\" draggable=\"false\" decoding=\"async\" class=\"game-icon-img\" src=\"/tiles/matchup.webp?v=7485633a9d\"></span><span class=\"#idame min-w-0 flex-1 jz-text-caption\" data-w#idk=\"\">Gemstone</span><span class=\"jz-score shrink-0 whitespace-nowrap jz-text-body tabular-nums\"><span class=\"text-foreground\">171</span><span class=\"mx-2 jz-em-detail\">\u2013</span><span class=\"jz-em-detail\">158</span></span></li></ul><section data-podium-awards=\"true\" a#idabel=\"Awards\" class=\"flex flex-col gap-1.5\"><p class=\"jz-kicker text-center text-primary\">Awards</p><ul class=\"grid g#idols-2 gap-1.5\"><li data-award=\"perfect\" class=\"jz-card flex min-w-0 flex-col gap-1 #idl border px-2.5 py-2 bo#idorder bg-card col-span-2 podium-awa#idn\" style=\"animation-delay: 1300ms;\"><span class=\"flex min-w-0 items-center gap-2\"><img alt=\"\" a#ididden=\"true\" width=\"36\" height=\"36\" decoding=\"async\" draggable=\"false\" data-awa#idrt=\"\" class=\"shrink-0\" src=\"/identity/awards/perfect.webp?v=a0da939512\"><span class=\"min-w-0 flex-1 text-left\"><span class=\"block truncate font-display jz-text-caption font-bold uppercase t#idide text-primary\">Perfectionist</span><span class=\"flex min-w-0 items-center gap-1.5\"><span class=\"shrink-0\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Another long player name, guest\" style=\"width: 22px; height: 22px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"1\" style=\"width: 22px; height: 22px; font-size: calc(10.12px); --jzca#idwatch: var(--jz-player-1);\">A</span></span></span><span class=\"jzca#idit jz-name block min-w-0 flex-1 text-sm text-foreground\">Another long player name</span></span></span></span><span class=\"podium-awa#idine line-clamp-2 text-left text-foreground/75\">6 perfect #s</span></li></ul></section><div data-se#idanel=\"choose\" class=\"jz-series\"><div role=\"group\" a#idabel=\"Rematch\" data-jz=\"segmented\" class=\"jz-seg\" data-se#idhoice=\"bo3\"><button type=\"button\" a#idressed=\"false\">One game</button><button type=\"button\" a#idressed=\"true\">Best of 3</button></div></div><div data-chat-bar=\"true\" data-#idooter=\"true\" class=\"#idhat-bar #idooter mt-auto\"><button type=\"button\" data-#idhat-button=\"true\" a#idabel=\"Messages\" class=\"#idhat-btn press\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"22\" height=\"22\" data-icon=\"chat\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 22px; height: 22px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M4 5h16v11H11l-5 4v-4H4z\"></path><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M8.5 9.5h7M8.5 12.5h4.5\"></path></svg></button><div class=\"#idooter-main\"><div data-podium-actions=\"true\" class=\"flex min-w-0 flex-1 items-center gap-2\"><button type=\"button\" data-jz=\"button\" data-variant=\"gold\" data-size=\"52\" class=\"jz-btn\">Rematch</button><button type=\"button\" data-jz=\"button\" data-variant=\"secondary\" class=\"jz-btn min-w-0 flex-1 \" data-sha#idutton=\"true\" data-sha#idmage=\"ready\"><svg viewBox=\"0 0 24 24\" class=\"h-[18px] w-[18px] shrink-0\" a#ididden=\"true\"><path d=\"M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7\" fill=\"none\" stroke=\"currentColor\" st#ididth=\"2.2\" st#idinecap=\"round\" st#idinejoin=\"round\"></path></svg><span a#idive=\"polite\">Share</span></button></div></div></div></div><div a#ididden=\"true\" class=\"pointer-events-none fixed bottom-20 right-3 z-40 flex flex-col items-end gap-1\"></div></div><div class=\"fx-layer\" a#ididden=\"true\"></div></div></div>",
  "lobby3": "<div class=\"relative w-full bg-background  min-h-[100dvh]\" data-pa#idhape=\"disc\" data-skin=\"room\"><div a#ididden=\"true\" class=\"sc#idackground\"><div class=\"sc#idrift\"></div></div><div data-shell-column=\"page\" class=\"relative flex min-h-0 w-full flex-col justify-start mx-auto max-w-[430px] pad-safe min-h-[100dvh]\"><div class=\"mb-2 grid h-9 shrink-0 g#idols-[minmax(0,1fr)_auto] items-center gap-2\"><div class=\"min-w-0\"></div><div class=\"flex shrink-0 items-center\"><span class=\"relative inline-flex\"><button type=\"button\" a#idabel=\"Room options\" a#idaspopup=\"menu\" a#idxpanded=\"false\" data-#idenu=\"true\" class=\"#idenu-btn press\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"more\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><circle cx=\"5\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle><circle cx=\"12\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle><circle cx=\"19\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle></svg></button></span></div></div><div data-offline-banner=\"true\" role=\"status\" class=\"of-banner\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" data-icon=\"offline\" class=\"jz-icon -m-px shrink-0\" focusable=\"false\" a#ididden=\"true\" style=\"width: 18px; height: 18px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M7 18.5h10.5a3.5 3.5 0 0 0 .8-6.9A6 6 0 0 0 7.2 9.4 4.5 4.5 0 0 0 7 18.5z\"></path><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M3.5 3.5l17 17\"></path></svg><span>You\u2019re offline. Practice still works.</span></div><div class=\"flex flex-1 flex-col gap-5 pt-1 text-left\"><div class=\"flex flex-wrap items-end gap-3\" data-lobby-code-row=\"true\"><div class=\"flex-1\"><p class=\"#ideta\">Room code</p><p class=\"#idode mt-1.5 animate-pop-in\">SAFE</p></div><div class=\"flex shrink-0 gap-2\"><button type=\"button\" data-jz=\"button\" data-variant=\"secondary\" class=\"jz-btn w-26 px-2\">Copy link</button><button type=\"button\" data-jz=\"button\" data-variant=\"secondary\" class=\"jz-btn w-19 px-2\">Share</button></div></div><div class=\"flex w-full flex-1 flex-col gap-5 text-left\"><section a#idabel=\"Room settings\" class=\"-mt-2 flex flex-col items-start gap-2.5\"><span role=\"group\" a#idabel=\"6 rounds, Mixed, about 12 min\" class=\"jz-facts\" data-#idummary=\"true\"><span data-jz=\"chip\" data-variant=\"status\" class=\"jz-status\" a#ididden=\"true\"><span class=\"jz-status-label\">6 rounds</span></span><span data-jz=\"chip\" data-variant=\"status\" class=\"jz-status\" a#ididden=\"true\"><span class=\"jz-status-label\">Mixed</span></span><span data-jz=\"chip\" data-variant=\"status\" class=\"jz-status\" a#ididden=\"true\"><span class=\"jz-status-label\">about 12 min</span></span></span><button type=\"button\" data-jz=\"button\" data-variant=\"secondary\" class=\"jz-btn\" data-#idettings=\"true\">Room settings</button></section><section a#idabel=\"Players\" class=\"flex flex-col gap-2\"><div class=\"#idead\"><h2 class=\"jz-section-title\">Players</h2><span class=\"#ideta\">3 of 16</span></div><div class=\"#ideter\" a#ididden=\"true\"><span style=\"width: 18.75%;\"></span></div><ul class=\"#idrid\" data-lobby-grid=\"true\"><li data-you=\"\" data-lobby-player=\"1\" class=\"#idell animate-pop-in\" style=\"--you: #DFD855;\"><span class=\"flex min-h-11 min-w-0 flex-1 items-center gap-2\"><span class=\"flex min-w-0 flex-1 flex-col\"><span class=\"#idame #idlate\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Me with a long name, guest\" style=\"width: 28px; height: 28px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"0\" style=\"width: 28px; height: 28px; font-size: calc(12.88px); --jzca#idwatch: var(--jz-player-0);\">M</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Me with a long name</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span><span class=\"#idub jz-text-caption leading-tight\" data-w#idk=\"\">You, host</span></span></span></li><li data-lobby-player=\"2\" class=\"#idell animate-pop-in\"><button class=\"flex min-h-11 min-w-0 flex-1 items-center gap-2\"><span class=\"flex min-w-0 flex-1 flex-col\"><span class=\"#idame #idlate\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Another long player name, guest\" style=\"width: 28px; height: 28px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"1\" style=\"width: 28px; height: 28px; font-size: calc(12.88px); --jzca#idwatch: var(--jz-player-1);\">A</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\" data-name-lines=\"2\" data-w#idk=\"\" style=\"font-size: 12.75px;\">Another long player name</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span></span></button><span class=\"relative inline-flex\"><button type=\"button\" a#idabel=\"Options for Another long player name\" a#idaspopup=\"menu\" a#idxpanded=\"false\" data-#idenu=\"true\" class=\"#idenu-btn press\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"more\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><circle cx=\"5\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle><circle cx=\"12\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle><circle cx=\"19\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle></svg></button></span></li><li data-lobby-player=\"3\" class=\"#idell animate-pop-in\"><button class=\"flex min-h-11 min-w-0 flex-1 items-center gap-2\"><span class=\"flex min-w-0 flex-1 flex-col\"><span class=\"#idame #idlate\"><span class=\"jzca#idhip\" data-ca#idize=\"chip\" data-ca#idind=\"guest\"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Sam, guest\" style=\"width: 28px; height: 28px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"2\" style=\"width: 28px; height: 28px; font-size: calc(12.88px); --jzca#idwatch: var(--jz-player-2);\">S</span></span><span class=\"jzca#idhip-text\"><span class=\"jzca#idit jzca#idhip-name jz-name\" data-ca#idame=\"\">Sam</span><span class=\"jzca#iduest-tag\">Guest</span></span></span></span></span></button><span class=\"relative inline-flex\"><button type=\"button\" a#idabel=\"Options for Sam\" a#idaspopup=\"menu\" a#idxpanded=\"false\" data-#idenu=\"true\" class=\"#idenu-btn press\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"more\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><circle cx=\"5\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle><circle cx=\"12\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle><circle cx=\"19\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"></circle></svg></button></span></li></ul></section><div data-chat-bar=\"true\" data-#idooter=\"true\" class=\"#idhat-bar #idooter mt-auto\"><button type=\"button\" data-#idhat-button=\"true\" a#idabel=\"Messages\" class=\"#idhat-btn press\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"22\" height=\"22\" data-icon=\"chat\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 22px; height: 22px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M4 5h16v11H11l-5 4v-4H4z\"></path><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M8.5 9.5h7M8.5 12.5h4.5\"></path></svg></button><div class=\"#idooter-main\"><button type=\"button\" data-jz=\"button\" data-variant=\"gold\" class=\"jz-btn\">Start game</button></div></div></div></div><div a#ididden=\"true\" class=\"pointer-events-none fixed bottom-20 right-3 z-40 flex flex-col items-end gap-1\"></div></div><div class=\"fx-layer\" a#ididden=\"true\"></div></div>",
  "reveal150": "<div class=\"relative w-full bg-background game-screen no-overscroll game-viewport ove#ididden\" data-category=\"logic\" data-puzzle-surface=\"sudoku\" data-puzzle-screen=\"\" data-#idcreen=\"\" data-pa#idhape=\"disc\" data-sha#idejections=\"true\" style=\"user-select: none; -webkit-tap-highlight-color: transparent; --#idop: #145A4E; --#idid: #0D3D35; --#idottom: #061916;\"><div a#ididden=\"true\" class=\"sc#idackground\"><div class=\"sc#idrift\"></div><div a#ididden=\"true\" data-jz=\"stage-backdrop\" data-mode=\"depth\" class=\"jz-backdrop\" style=\"--bd-warmth: 0;\"></div></div><div data-game-column=\"\" data-shell-column=\"game\" class=\"relative flex min-h-0 w-full flex-col justify-start pad-game-safe no-overscroll h-full ove#ididden\"><div data-skin=\"room\" data-answer-reveal=\"true\" class=\"relative flex min-h-0 flex-1 flex-col gap-2.5 px-3 text-left animate-phase-in\"><div data-#idc#idemplate=\"puzzle\" class=\"#idcreen\"><div data-#idlot=\"header\" class=\"#idlot-header\"><div data-#idead=\"true\" class=\"#idead shrink-0 items-center\"><span class=\"flex min-w-0 items-center gap-1.5\"><svg data-#idotif=\"\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"currentColor\" data-game-motif=\"sudoku\" class=\"jz-motif\" a#ididden=\"true\" focusable=\"false\" style=\"width: 18px; height: 18px; flex: 0 0 auto; color: var(--jz-motif-logic);\"><path fill-rule=\"evenodd\" d=\"M4 2H20A2 2 0 0 1 22 4V20A2 2 0 0 1 20 22H4A2 2 0 0 1 2 20V4A2 2 0 0 1 4 2ZM4.6 4H19.4A0.6 0.6 0 0 1 20 4.6V19.4A0.6 0.6 0 0 1 19.4 20H4.6A0.6 0.6 0 0 1 4 19.4V4.6A0.6 0.6 0 0 1 4.6 4Z\"></path><path d=\"M11.2 3H12.8V21H11.2Z\"></path><path d=\"M3 8.6H21V10H3Z\"></path><path d=\"M3 14H21V15.4H3Z\"></path><path d=\"M5.7 5.4H7.5A0.3 0.3 0 0 1 7.8 5.7V7.3A0.3 0.3 0 0 1 7.5 7.6H5.7A0.3 0.3 0 0 1 5.4 7.3V5.7A0.3 0.3 0 0 1 5.7 5.4Z\"></path><path d=\"M14.9 10.6H16.7A0.3 0.3 0 0 1 17 10.9V12.7A0.3 0.3 0 0 1 16.7 13H14.9A0.3 0.3 0 0 1 14.6 12.7V10.9A0.3 0.3 0 0 1 14.9 10.6Z\"></path><path d=\"M8.3 16.6H10.1A0.3 0.3 0 0 1 10.4 16.9V18.5A0.3 0.3 0 0 1 10.1 18.8H8.3A0.3 0.3 0 0 1 8 18.5V16.9A0.3 0.3 0 0 1 8.3 16.6Z\"></path><path d=\"M16.5 16.6H18.3A0.3 0.3 0 0 1 18.6 16.9V18.5A0.3 0.3 0 0 1 18.3 18.8H16.5A0.3 0.3 0 0 1 16.2 18.5V16.9A0.3 0.3 0 0 1 16.5 16.6Z\"></path></svg><span class=\"jz-fit #iditle min-w-0\">Box Six</span></span><span class=\"flex shrink-0 items-center gap-1\"><span role=\"group\" a#idabel=\"Round 1 of 2, #s\" class=\"jz-facts\" data-#ideta=\"true\"><span data-jz=\"chip\" data-variant=\"status\" class=\"jz-status\" a#ididden=\"true\"><span class=\"jz-status-label\">Round 1 of 2</span></span><span data-jz=\"chip\" data-variant=\"status\" class=\"jz-status\" a#ididden=\"true\"><span class=\"jz-status-label\">#s</span></span></span><button type=\"button\" data-#idanes-toggle=\"\" class=\"press game-f#idcon-button flex h-11 w-11 items-center justify-center text-foreground\" a#idabel=\"Who\u2019s ahead\" a#idressed=\"true\" title=\"Who\u2019s ahead\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"leaderboard\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M9 20.5V8.5h6v12M3.5 20.5v-7H9M15 20.5v-9.5h5.5v9.5M2.5 20.5h19\"></path><path fill=\"currentColor\" d=\"M12.4 2.8 10.8 5.2h1.2l-.4 1.9 1.6-2.4H12z\"></path></svg></button><div data-sound-controls=\"speaker\" class=\"game-f#idound\"><button type=\"button\" data-sound-channel=\"speaker\" class=\"press game-f#idcon-button flex h-11 w-11 items-center justify-center text-foreground\" a#idabel=\"Turn sound off\" a#idressed=\"true\" title=\"Sound\"><span class=\"relative flex items-center justify-center\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" data-icon=\"sound\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 20px; height: 20px;\"><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M4 9.5h3.5L12 5.5v13l-4.5-4H4z\"></path><path fill=\"none\" stroke=\"currentColor\" st#ididth=\"2\" st#idinejoin=\"round\" st#idinecap=\"round\" d=\"M15.5 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10\"></path></svg></span></button></div></span></div></div><div data-#idlot=\"body\" class=\"#idlot-body\"><div data-#idlot=\"score\" class=\"#idlot-score\"><div data-#idand=\"slim\" data-band-budget=\"68\" class=\"#idand\"><div data-a#ideter=\"\" data-a#idcore=\"150\" data-band=\"\" data-slim=\"\" data-a#idtep=\"4\" class=\"a#ideter\" style=\"width: 78px; --a#idize: 78px; --a#idolour: var(--jz-arc-4);\"><div class=\"a#ideter-dial\" style=\"height: 67px;\"><svg a#ididden=\"true\" width=\"78\" height=\"67\" viewBox=\"0 0 78 67\" class=\"a#ideter-svg\"><defs><filter id=\"a#idlow-_r_0_\" x=\"-30%\" y=\"-30%\" width=\"160%\" height=\"160%\" color-inte#idilters=\"sRGB\"><feDropShadow dx=\"0\" dy=\"0\" stdDeviation=\"2.5\" style=\"flood-color: var(--a#idolour, var(--jz-gold));\"></feDropShadow></filter></defs><circle cx=\"39\" cy=\"39\" r=\"31\" fill=\"none\" transform=\"rotate(135 39 39)\" st#idinecap=\"round\" class=\"a#ideter-track\" st#idasharray=\"146.0840583919254 194.77874452256717\"></circle><circle cx=\"39\" cy=\"39\" r=\"31\" fill=\"none\" transform=\"rotate(135 39 39)\" st#idinecap=\"round\" class=\"a#ideter-edge\" st#idasharray=\"109.56304379394405 194.77874452256717\"></circle><circle cx=\"39\" cy=\"39\" r=\"31\" fill=\"none\" transform=\"rotate(135 39 39)\" st#idinecap=\"round\" class=\"a#ideter-fill\" st#idasharray=\"109.56304379394405 194.77874452256717\" filter=\"url(#a#idlow-_r_0_)\"></circle></svg><div class=\"a#ideter-centre\" style=\"top: 39px;\"><p data-#idcore=\"150\" class=\"a#idcore shrink-0 whitespace-nowrap text-foreground animate-pop-in\"><span class=\"a#idco#idumber\">150</span><span class=\"a#idco#idabel\"> points</span></p></div></div></div><div data-#idand-side=\"\" class=\"#idand-side\"><p data-tier-reel=\"landed\" data-#idndex=\"2\" data-#idord=\"Charged\" class=\"jz-reel #idand-word #idand-tier\" data-#idord=\"tier\" style=\"--#idlow: var(--jz-arc-4); --#ideats: 2; --#ideat-ms: 480ms; --#idlow-px: 10px; --#idop: 1.02;\"><span class=\"feel-callout-host jz-#idord\" data-level=\"1\" data-#idallout=\"\"><span class=\"feel-callout-word\" data-text=\"Charged\">Charged</span></span></p><div data-ve#idow=\"\" class=\"#idand-verdict\"><div data-verdict=\"correct\" role=\"img\" a#idabel=\"Solved\" class=\"flex h-6 w-6 shrink-0 items-center justify-center #idull border-2 animate-pop-in bo#idatego#idccent text-catego#idccent\"><svg viewBox=\"0 0 24 24\" class=\"h-4 w-4\" fill=\"none\" stroke=\"currentColor\" st#ididth=\"2.4\" st#idinecap=\"round\" a#ididden=\"true\"><path d=\"m5 13 4.5 4.5L19 7\" class=\"animate-d#idtroke\" style=\"st#idasharray: 30; --d#idength: 30;\"></path></svg></div><span class=\"jz-fit #iderdict\">Solved in #s</span></div><span class=\"jz-fit #ideta\" data-#ideading=\"\">The solution</span></div></div></div><div data-#idlot=\"stage\" data-#idtage=\"\" class=\"#idlot-stage\"><div data-#idanes-view=\"\" class=\"#idanes-over\"><div data-#idanes=\"4\" class=\"#idanes\" role=\"img\" a#idabel=\"Another long player name leads; you are 2nd of 4\" style=\"--lane-name: 86px; --lane-gap: 8px; --lane-right: 12px; --lane-h: 40px; --lane-top: 20px;\"><div class=\"#idanes-block\" style=\"height: 180px;\"><span data-lane-guide=\"faint\" class=\"#iduide\" style=\"--at: 0.75;\"></span><span data-lane-guide=\"star\" class=\"#iduide\" style=\"--at: 0.875;\"><span class=\"#iduide-label\" a#ididden=\"true\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" data-icon=\"star\" class=\"jz-icon\" focusable=\"false\" a#ididden=\"true\" style=\"width: 18px; height: 18px;\"><path fill=\"currentColor\" stroke=\"currentColor\" st#ididth=\"1.5\" st#idinejoin=\"round\" d=\"M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z\"></path></svg></span></span><span data-lane-guide=\"faint\" class=\"#iduide\" style=\"--at: 0.95;\"></span><span data-lane-guide=\"flag\" class=\"#iduide\" style=\"--at: 1;\"><span class=\"#iduide-label\" a#ididden=\"true\"><svg width=\"13\" height=\"14\" viewBox=\"0 0 13 14\" a#ididden=\"true\"><path d=\"M2 1v12\" class=\"#idlag-pole\"></path><path d=\"M2.5 1.5h9l-2 3 2 3h-9z\" class=\"#idlag-cloth\"></path></svg></span></span><div data-lane=\"2\" class=\"#idane\" style=\"--row: 0; --lane-colour: #E3945F;\"><span class=\"jz-fit #idame\" data-fit-tight=\"\" style=\"font-size: 10px;\" data-fit-wrap=\"\" data-fit=\"10\">Another long player name</span><span class=\"#idrack\"><span class=\"#idine\"></span></span></div><div data-lane=\"1\" data-me=\"\" class=\"#idane\" style=\"--row: 1; --lane-colour: #DFD855;\"><span class=\"jz-fit #idame\">You</span><span class=\"#idrack\"><span class=\"#idine\"></span></span></div><div data-lane=\"3\" class=\"#idane\" style=\"--row: 2; --lane-colour: #ED3920;\"><span class=\"jz-fit #idame\">Sam</span><span class=\"#idrack\"><span class=\"#idine\"></span></span></div><div data-lane=\"4\" class=\"#idane\" style=\"--row: 3; --lane-colour: #D45389;\"><span class=\"jz-fit #idame\">Priya</span><span class=\"#idrack\"><span class=\"#idine\"></span></span></div><span class=\"#idunway\" style=\"--row: 0;\"><span data-dot=\"2\" data-x=\"0.7500\" data-lead=\"\" class=\"#idot\" style=\"left: 75%; --lane-colour: #E3945F;\"><svg data-lane-spark=\"true\" class=\"#idpark\" width=\"34\" height=\"34\" viewBox=\"-17 -17 34 34\" a#ididden=\"true\"><line x1=\"9\" y1=\"0\" x2=\"15\" y2=\"0\"></line><line x1=\"6.3639610306789285\" y1=\"6.363961030678928\" x2=\"10.606601717798213\" y2=\"10.606601717798211\"></line><line x1=\"5.51091059616309e-16\" y1=\"9\" x2=\"9.18485099360515e-16\" y2=\"15\"></line><line x1=\"-6.363961030678928\" y1=\"6.3639610306789285\" x2=\"-10.606601717798211\" y2=\"10.606601717798213\"></line><line x1=\"-9\" y1=\"1.102182119232618e-15\" x2=\"-15\" y2=\"1.83697019872103e-15\"></line><line x1=\"-6.363961030678929\" y1=\"-6.363961030678928\" x2=\"-10.606601717798215\" y2=\"-10.606601717798211\"></line><line x1=\"-1.6532731788489267e-15\" y1=\"-9\" x2=\"-2.7554552980815444e-15\" y2=\"-15\"></line><line x1=\"6.363961030678926\" y1=\"-6.363961030678929\" x2=\"10.60660171779821\" y2=\"-10.606601717798215\"></line></svg></span></span><span class=\"#idunway\" style=\"--row: 2;\"><span data-dot=\"3\" data-x=\"0.7500\" class=\"#idot\" style=\"left: 75%; --lane-colour: #ED3920;\"></span></span><span class=\"#idunway\" style=\"--row: 3;\"><span data-dot=\"4\" data-x=\"0.6850\" class=\"#idot\" style=\"left: 68.5%; --lane-colour: #D45389;\"></span></span><span class=\"#idunway\" style=\"--row: 1;\"><span data-dot=\"1\" data-x=\"0.7500\" data-me=\"\" class=\"#idot\" style=\"left: 75%; --lane-colour: #DFD855;\"><span data-lane-ring=\"true\" class=\"#iding\"></span></span></span></div></div></div><div data-skin-off=\"true\" class=\"answer-#idontent relative isolate flex w-full min-h-0 flex-1 flex-col items-center justify-start ove#id-hidden ove#id-auto text-base animate-#idettle\" data-solve-flourish=\"sudoku\" data-#ididden=\"\"><div a#ididden=\"true\" data-#idray=\"true\" class=\"#idray\"></div><div class=\"solution-switch\" data-solution-switch=\"solution\" role=\"tablist\" a#idabel=\"Board shown\"><button type=\"button\" role=\"tab\" a#idelected=\"true\" data-active=\"\" class=\"press solution-switch-btn\">Solution</button><button type=\"button\" role=\"tab\" a#idelected=\"false\" class=\"press solution-switch-btn\">Yours</button></div><div data-#idard=\"\" class=\"#idard\"><div class=\"logic-reveal\"><div class=\"logic-#idoard\"><div class=\"logic-#idair\" style=\"transition: none;\"><div class=\"logic-#idol\" data-solution-view=\"solution\" style=\"flex: 1 1 100%; max-width: 100%; g#idolumn: 1 / -1;\"><span class=\"logic-#idabel\" data-#idabel=\"correct\" style=\"display: none;\">Solution</span><div class=\"logic-squa#idare logic-sudoku-frame\"><div class=\"sudoku-grid logic-sudoku mx-auto grid aspect-square h-full max-h-full w-full max-w-full\" style=\"g#idemplate-columns: repeat(6, minmax(0px, 1fr)); g#idemplate-rows: repeat(6, minmax(0px, 1fr)); container-type: inline-size;\"><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top sudoku-box-left bg-card text-primary\" data-cell=\"0\" a#idabel=\"Row 1 column 1, 3, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 0; --logic-box: 0; --logic-dist: 0; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">3</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-primary\" data-cell=\"1\" a#idabel=\"Row 1 column 2, 6, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 0; --logic-box: 0; --logic-dist: 1; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">6</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-primary\" data-cell=\"2\" a#idabel=\"Row 1 column 3, 5, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 0; --logic-box: 0; --logic-dist: 2; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">5</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top sudoku-box-left bg-card text-primary\" data-cell=\"3\" a#idabel=\"Row 1 column 4, 4, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 0; --logic-box: 1; --logic-dist: 3; --puzzle-cell-radius: 7.700000000000001px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">4</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-foreground\" data-cell=\"4\" a#idabel=\"Row 1 column 5, 1, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 0; --logic-box: 1; --logic-dist: 4; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">1</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id sudoku-box-right bg-card text-primary\" data-cell=\"5\" a#idabel=\"Row 1 column 6, 2, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 0; --logic-box: 1; --logic-dist: 5; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">2</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id sudoku-box-left bg-card text-foreground\" data-cell=\"6\" a#idabel=\"Row 2 column 1, 4, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 1; --logic-box: 0; --logic-dist: 1; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">4</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id bg-card text-primary\" data-cell=\"7\" a#idabel=\"Row 2 column 2, 2, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 1; --logic-box: 0; --logic-dist: 2; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">2</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id bg-card text-foreground\" data-cell=\"8\" a#idabel=\"Row 2 column 3, 1, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 1; --logic-box: 0; --logic-dist: 3; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">1</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id sudoku-box-left bg-card text-foreground\" data-cell=\"9\" a#idabel=\"Row 2 column 4, 3, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 1; --logic-box: 1; --logic-dist: 4; --puzzle-cell-radius: 7.700000000000001px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">3</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id bg-card text-foreground\" data-cell=\"10\" a#idabel=\"Row 2 column 5, 5, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 1; --logic-box: 1; --logic-dist: 5; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">5</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id sudoku-box-right bg-card text-foreground\" data-cell=\"11\" a#idabel=\"Row 2 column 6, 6, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 1; --logic-box: 1; --logic-dist: 6; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">6</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top sudoku-box-left bg-card text-foreground\" data-cell=\"12\" a#idabel=\"Row 3 column 1, 1, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 2; --logic-box: 2; --logic-dist: 2; --puzzle-cell-radius: 7.700000000000001px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">1</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-foreground\" data-cell=\"13\" a#idabel=\"Row 3 column 2, 4, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 2; --logic-box: 2; --logic-dist: 3; --puzzle-cell-radius: 7.700000000000001px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">4</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-primary\" data-cell=\"14\" a#idabel=\"Row 3 column 3, 6, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 2; --logic-box: 2; --logic-dist: 4; --puzzle-cell-radius: 7.700000000000001px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">6</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top sudoku-box-left bg-card text-primary\" data-cell=\"15\" a#idabel=\"Row 3 column 4, 5, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 2; --logic-box: 3; --logic-dist: 5; --puzzle-cell-radius: 7.700000000000001px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">5</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-foreground\" data-cell=\"16\" a#idabel=\"Row 3 column 5, 2, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 2; --logic-box: 3; --logic-dist: 6; --puzzle-cell-radius: 7.700000000000001px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">2</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id sudoku-box-right bg-card text-primary\" data-cell=\"17\" a#idabel=\"Row 3 column 6, 3, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 2; --logic-box: 3; --logic-dist: 7; --puzzle-cell-radius: 7.700000000000001px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">3</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id sudoku-box-left bg-card text-primary\" data-cell=\"18\" a#idabel=\"Row 4 column 1, 5, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 3; --logic-box: 2; --logic-dist: 3; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">5</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id bg-card text-primary\" data-cell=\"19\" a#idabel=\"Row 4 column 2, 3, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 3; --logic-box: 2; --logic-dist: 4; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">3</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id bg-card text-primary\" data-cell=\"20\" a#idabel=\"Row 4 column 3, 2, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 3; --logic-box: 2; --logic-dist: 5; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">2</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id sudoku-box-left bg-card text-primary\" data-cell=\"21\" a#idabel=\"Row 4 column 4, 1, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 3; --logic-box: 3; --logic-dist: 6; --puzzle-cell-radius: 7.700000000000001px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">1</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id bg-card text-primary\" data-cell=\"22\" a#idabel=\"Row 4 column 5, 6, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 3; --logic-box: 3; --logic-dist: 7; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">6</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id sudoku-box-right bg-card text-primary\" data-cell=\"23\" a#idabel=\"Row 4 column 6, 4, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 3; --logic-box: 3; --logic-dist: 8; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">4</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top sudoku-box-left bg-card text-foreground\" data-cell=\"24\" a#idabel=\"Row 5 column 1, 2, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 4; --logic-box: 4; --logic-dist: 4; --puzzle-cell-radius: 7.700000000000001px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">2</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-primary\" data-cell=\"25\" a#idabel=\"Row 5 column 2, 5, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 4; --logic-box: 4; --logic-dist: 5; --puzzle-cell-radius: 7.700000000000001px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">5</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-primary\" data-cell=\"26\" a#idabel=\"Row 5 column 3, 4, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 4; --logic-box: 4; --logic-dist: 6; --puzzle-cell-radius: 7.700000000000001px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">4</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top sudoku-box-left bg-card text-foreground\" data-cell=\"27\" a#idabel=\"Row 5 column 4, 6, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 4; --logic-box: 5; --logic-dist: 7; --puzzle-cell-radius: 7.700000000000001px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">6</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-primary\" data-cell=\"28\" a#idabel=\"Row 5 column 5, 3, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 4; --logic-box: 5; --logic-dist: 8; --puzzle-cell-radius: 7.700000000000001px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">3</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id sudoku-box-right bg-card text-primary\" data-cell=\"29\" a#idabel=\"Row 5 column 6, 1, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 4; --logic-box: 5; --logic-dist: 9; --puzzle-cell-radius: 7.700000000000001px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">1</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id sudoku-box-left sudoku-box-bottom bg-card text-primary\" data-cell=\"30\" a#idabel=\"Row 6 column 1, 6, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 5; --logic-box: 4; --logic-dist: 5; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">6</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id sudoku-box-bottom bg-card text-primary\" data-cell=\"31\" a#idabel=\"Row 6 column 2, 1, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 5; --logic-box: 4; --logic-dist: 6; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">1</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id sudoku-box-bottom bg-card text-primary\" data-cell=\"32\" a#idabel=\"Row 6 column 3, 3, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 5; --logic-box: 4; --logic-dist: 7; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">3</span></button><button type=\"button\" disabled=\"\" data-tone=\"missed\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id sudoku-box-left sudoku-box-bottom bg-card text-primary\" data-cell=\"33\" a#idabel=\"Row 6 column 4, 2, missed\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 5; --logic-box: 5; --logic-dist: 8; --puzzle-cell-radius: 7.700000000000001px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit  \">2</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id sudoku-box-bottom bg-card text-foreground\" data-cell=\"34\" a#idabel=\"Row 6 column 5, 4, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 5; --logic-box: 5; --logic-dist: 9; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">4</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id sudoku-box-bottom sudoku-box-right bg-card text-foreground\" data-cell=\"35\" a#idabel=\"Row 6 column 6, 5, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 5; --logic-box: 5; --logic-dist: 10; --puzzle-cell-radius: 7.98px;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">5</span></button></div></div></div><div class=\"logic-#idol\" style=\"display: none;\"><span class=\"logic-#idabel\" data-#idabel=\"yours\" style=\"display: none;\">Yours</span><div class=\"logic-squa#idare logic-sudoku-frame\"><div class=\"sudoku-grid logic-sudoku mx-auto grid aspect-square h-full max-h-full w-full max-w-full\" style=\"g#idemplate-columns: repeat(6, minmax(0px, 1fr)); g#idemplate-rows: repeat(6, minmax(0px, 1fr)); container-type: inline-size;\"><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top sudoku-box-left bg-card text-primary\" data-cell=\"0\" a#idabel=\"Row 1 column 1, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 0; --logic-box: 0; --logic-dist: 0;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-primary\" data-cell=\"1\" a#idabel=\"Row 1 column 2, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 0; --logic-box: 0; --logic-dist: 1;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-primary\" data-cell=\"2\" a#idabel=\"Row 1 column 3, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 0; --logic-box: 0; --logic-dist: 2;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top sudoku-box-left bg-card text-primary\" data-cell=\"3\" a#idabel=\"Row 1 column 4, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 0; --logic-box: 1; --logic-dist: 3;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-foreground\" data-cell=\"4\" a#idabel=\"Row 1 column 5, 1, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 0; --logic-box: 1; --logic-dist: 4;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">1</span></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id sudoku-box-right bg-card text-primary\" data-cell=\"5\" a#idabel=\"Row 1 column 6, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 0; --logic-box: 1; --logic-dist: 5;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id sudoku-box-left bg-card text-foreground\" data-cell=\"6\" a#idabel=\"Row 2 column 1, 4, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 1; --logic-box: 0; --logic-dist: 1;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">4</span></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id bg-card text-primary\" data-cell=\"7\" a#idabel=\"Row 2 column 2, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 1; --logic-box: 0; --logic-dist: 2;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id bg-card text-foreground\" data-cell=\"8\" a#idabel=\"Row 2 column 3, 1, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 1; --logic-box: 0; --logic-dist: 3;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">1</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id sudoku-box-left bg-card text-foreground\" data-cell=\"9\" a#idabel=\"Row 2 column 4, 3, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 1; --logic-box: 1; --logic-dist: 4;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">3</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id bg-card text-foreground\" data-cell=\"10\" a#idabel=\"Row 2 column 5, 5, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 1; --logic-box: 1; --logic-dist: 5;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">5</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id sudoku-box-right bg-card text-foreground\" data-cell=\"11\" a#idabel=\"Row 2 column 6, 6, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 1; --logic-box: 1; --logic-dist: 6;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">6</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top sudoku-box-left bg-card text-foreground\" data-cell=\"12\" a#idabel=\"Row 3 column 1, 1, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 2; --logic-box: 2; --logic-dist: 2;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">1</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-foreground\" data-cell=\"13\" a#idabel=\"Row 3 column 2, 4, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 2; --logic-box: 2; --logic-dist: 3;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">4</span></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-primary\" data-cell=\"14\" a#idabel=\"Row 3 column 3, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 2; --logic-box: 2; --logic-dist: 4;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top sudoku-box-left bg-card text-primary\" data-cell=\"15\" a#idabel=\"Row 3 column 4, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 2; --logic-box: 3; --logic-dist: 5;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-foreground\" data-cell=\"16\" a#idabel=\"Row 3 column 5, 2, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 2; --logic-box: 3; --logic-dist: 6;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">2</span></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id sudoku-box-right bg-card text-primary\" data-cell=\"17\" a#idabel=\"Row 3 column 6, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 2; --logic-box: 3; --logic-dist: 7;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id sudoku-box-left bg-card text-primary\" data-cell=\"18\" a#idabel=\"Row 4 column 1, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 3; --logic-box: 2; --logic-dist: 3;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id bg-card text-primary\" data-cell=\"19\" a#idabel=\"Row 4 column 2, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 3; --logic-box: 2; --logic-dist: 4;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id bg-card text-primary\" data-cell=\"20\" a#idabel=\"Row 4 column 3, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 3; --logic-box: 2; --logic-dist: 5;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id sudoku-box-left bg-card text-primary\" data-cell=\"21\" a#idabel=\"Row 4 column 4, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 3; --logic-box: 3; --logic-dist: 6;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id bg-card text-primary\" data-cell=\"22\" a#idabel=\"Row 4 column 5, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 3; --logic-box: 3; --logic-dist: 7;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id sudoku-box-right bg-card text-primary\" data-cell=\"23\" a#idabel=\"Row 4 column 6, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 3; --logic-box: 3; --logic-dist: 8;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top sudoku-box-left bg-card text-foreground\" data-cell=\"24\" a#idabel=\"Row 5 column 1, 2, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 4; --logic-box: 4; --logic-dist: 4;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">2</span></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-primary\" data-cell=\"25\" a#idabel=\"Row 5 column 2, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 4; --logic-box: 4; --logic-dist: 5;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-primary\" data-cell=\"26\" a#idabel=\"Row 5 column 3, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 4; --logic-box: 4; --logic-dist: 6;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top sudoku-box-left bg-card text-foreground\" data-cell=\"27\" a#idabel=\"Row 5 column 4, 6, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 4; --logic-box: 5; --logic-dist: 7;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">6</span></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id bg-card text-primary\" data-cell=\"28\" a#idabel=\"Row 5 column 5, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 4; --logic-box: 5; --logic-dist: 8;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 sudoku-box-top bo#id sudoku-box-right bg-card text-primary\" data-cell=\"29\" a#idabel=\"Row 5 column 6, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 4; --logic-box: 5; --logic-dist: 9;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id sudoku-box-left sudoku-box-bottom bg-card text-primary\" data-cell=\"30\" a#idabel=\"Row 6 column 1, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 5; --logic-box: 4; --logic-dist: 5;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id sudoku-box-bottom bg-card text-primary\" data-cell=\"31\" a#idabel=\"Row 6 column 2, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 5; --logic-box: 4; --logic-dist: 6;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id sudoku-box-bottom bg-card text-primary\" data-cell=\"32\" a#idabel=\"Row 6 column 3, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 5; --logic-box: 4; --logic-dist: 7;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"entry\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id sudoku-box-left sudoku-box-bottom bg-card text-primary\" data-cell=\"33\" a#idabel=\"Row 6 column 4, empty\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 5; --logic-box: 5; --logic-dist: 8;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"idle\"></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id sudoku-box-bottom bg-card text-foreground\" data-cell=\"34\" a#idabel=\"Row 6 column 5, 4, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 5; --logic-box: 5; --logic-dist: 9;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">4</span></button><button type=\"button\" disabled=\"\" data-tone=\"given\" class=\"logic-sudoku-cell relative flex items-center justify-center font-display font-bold bo#idorder/60 bo#id bo#id sudoku-box-bottom sudoku-box-right bg-card text-foreground\" data-cell=\"35\" a#idabel=\"Row 6 column 6, 5, given\" style=\"font-size: max(15px, 8.66667cqw); --logic-row: 5; --logic-box: 5; --logic-dist: 10;\" data-puzzle-cell=\"standard\" data-puzzle-state=\"given\" data-puzzle-numeric=\"true\"><span class=\"logic-sudoku-digit logic-sudoku-given \">5</span></button></div></div></div></div></div><dl data-#idacts=\"\" class=\"logic-#idacts\" style=\"g#idemplate-columns: repeat(3, minmax(0px, 1fr));\"><div class=\"logic-#idact\" data-tone=\"good\"><dd>0</dd><dt>Right of 23</dt></div><div class=\"logic-#idact\"><dd>0</dd><dt>Wrong</dt></div><div class=\"logic-#idact\"><dd>23</dd><dt>Empty</dt></div></dl></div></div></div></div><div data-#idlot=\"footer\" class=\"#idlot-footer\"><div data-#idlayers=\"true\" class=\"flex shrink-0 items-center gap-2.5 pb-1\"><span class=\"flex shrink-0 -space-x-1.5\"><span class=\"inline-flex #idull ring-2 jz-#idg \"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Me with a long name, guest\" style=\"width: 22px; height: 22px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"0\" style=\"width: 22px; height: 22px; font-size: calc(10.12px); --jzca#idwatch: var(--jz-player-0);\">M</span></span></span><span class=\"inline-flex #idull ring-2 jz-#idg \"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Another long player name, guest\" style=\"width: 22px; height: 22px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"1\" style=\"width: 22px; height: 22px; font-size: calc(10.12px); --jzca#idwatch: var(--jz-player-1);\">A</span></span></span><span class=\"inline-flex #idull ring-2 jz-#idg \"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Sam, guest\" style=\"width: 22px; height: 22px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"2\" style=\"width: 22px; height: 22px; font-size: calc(10.12px); --jzca#idwatch: var(--jz-player-2);\">S</span></span></span><span class=\"inline-flex #idull ring-2 jz-#idg \"><span class=\"jzca#idisc\" data-tone=\"neutral\" data-ca#idize=\"disc\" role=\"img\" a#idabel=\"Priya, guest\" style=\"width: 22px; height: 22px;\"><span class=\"jzca#idnitial font-display\" data-ca#idnitial=\"\" data-player-badge=\"3\" style=\"width: 22px; height: 22px; font-size: calc(10.12px); --jzca#idwatch: var(--jz-player-3);\">P</span></span></span></span><span class=\"jz-fit #ideta min-w-0 flex-1\">4 of 4 finished, results in #s</span></div></div></div></div></div></div><div class=\"fx-layer\" a#ididden=\"true\"></div></div>",
```

## 4. Behavioural decisions and approval holds

16 decisions.

### 4.01 · `scripts/arcade-standard/inkbridge.ts`

Retain D6 built-state boundaries, logs and seeds 0, 7 and 41. Require a separate current public-layout replay and prepareSkyOracle on the same seed and difficulty.
- Strategy. Add the current proved bank and solver setup without replacing INK_HILLS_DEAL.
- Strategy. Run the current gameplay cases on live geometry and keep the D6 game for its historical replay cases.
- Strategy. Parameterise the replay without changing the historical default.
- Strategy. Match the replay version to the selected sim and reject a flagged or divergent score.
- Strategy. The entry must describe the live simulation and use its own score specification. Verify its predecessor 17 and keep the older D6 steps separately in extra.
- Strategy. Add three live Normal oracle seeds and their server replay results after the three historical runs, keeping the built state below.
- Strategy. Mirror the historical built-state boundary using the actual live initial state. Both built states supplement the six oracle runs.
- Strategy. Retain the original roomSeed inputs on D6. Add the same two idle runs and two never-released strokes using live Normal bank seeds. Match the simulation and replay revision for every log.
- Strategy. Keep the historical predecessor and specification identity explicitly when the entry metadata moves to 18. The existing par and non-paying stars/silver assertions below remain untouched.

```diff
--- a/scripts/arcade-standard/inkbridge.ts
+++ b/scripts/arcade-standard/inkbridge.ts
@@ -14,2 +14,4 @@
 import { INK_HILLS_DEAL } from "../../src/lib/duel/inkHillsDeal.server";
+import { visualDeals } from "../../src/lib/duel/strategyDeals.server";
+import { INK_REV_RIBBON, INK_REV_SKY, INK_V18_STD, prepareSkyOracle } from "../../src/lib/arcade/inkBridge";
 import { encodeInkBridgeRun, replayInkBridgeRun } from "../../src/lib/duel/inkBridge";
@@ -19,6 +21,8 @@

-const game = inkBridgeGameFor(INK_REV_D6); // Changed with Joe's approval, 27 Nov 2026 (D6): rooms deal inkRev 16 (inkRev 15's world on each level's own figures)
+const game = inkBridgeGameFor(INK_REV_D6);
+const current = inkBridgeGameFor(INK_REV_RIBBON);

 /** Plays a log on inkRev 14 and scores it through the server's encode + replay. */
-function replayed(seed: number, events: { t: number; k: number; a: number; b: number; c: number; d: number }[]): number {
+function replayed(seed: number, events: { t: number; k: number; a: number; b: number; c: number; d: number }[], rev: number = INK_REV_D6): number {
+  const game = inkBridgeGameFor(rev);
   let s = game.init(seed) as InkState;
@@ -31,3 +35,4 @@
   const raw = encodeInkBridgeRun({ seed, claimedScore: game.score(s), events, inputs: [], taps: [], endTick: s.tick, checkpoints } as never);
-  return replayInkBridgeRun(seed, raw, INK_REV_D6).score;
+  const result = replayInkBridgeRun(seed, raw, rev);
+  return !result.flagged && result.score === game.score(s) ? result.score : -1;
 }
@@ -43,6 +48,6 @@
   field: "inkRev",
-  rev: INK_REV_D6,
-  before: INK_REV_HILLS,
-  parts: INK_V16_STD.parts,
-  spec: INK_V16_STD,
+  rev: INK_REV_RIBBON,
+  before: INK_REV_SKY,
+  parts: INK_V18_STD.parts,
+  spec: INK_V18_STD,
   perfect: () => {
@@ -53,2 +58,8 @@
     });
+    for (const n of [0, 7, 19]) {
+      const seed = visualDeals.inkbridge.normal[n]!;
+      prepareSkyOracle(seed, null, INK_REV_RIBBON);
+      const o = inkOracleRun(seed, INK_REV_RIBBON);
+      runs.push({ label: `inkRev 18 oracle seed ${seed} (${o.levels} levels, server replay)`, score: o.levels === INK_LEVELS && o.replayed === o.score ? o.replayed : -1, parts: partsOf(o.state) });
+    }
     const s = game.init(roomSeed(3)) as InkState;
@@ -56,11 +67,22 @@
     runs.push({ label: "built state: ten levels at 30 s, every one within its ink par, 4 trick shots, both clovers", score: game.score(full), parts: partsOf(full) });
+    const live = current.init(visualDeals.inkbridge.normal[3]!) as InkState;
+    const liveFull: InkState = {
+      ...live, acted: 1, levels: INK_LEVELS, ended: 1, endedTick: 30 * 60, tick: 30 * 60,
+      inkPar: 1000 * INK_LEVELS, parLevels: INK_LEVELS, tricks: INK_CLOUD_LEVELS, shamrocks: INK_V13_CLOVERS,
+    };
+    runs.push({ label: "inkRev 18 built state", score: current.score(liveFull), parts: partsOf(liveFull) });
     return runs;
   },
-  played: () => [0, 1].map((n) => {
-    const seed = roomSeed(n);
-    return { label: `seed ${seed}: one stroke point, never released`, score: replayed(seed, [{ t: 30, k: INK_INPUT_STROKE, a: 100, b: 100, c: 1, d: 0 }]) };
-  }),
-  idle: () => [0, 1].map((n) => ({ label: `seed ${roomSeed(n)}: no input`, score: replayed(roomSeed(n), []) })),
+  played: () => [INK_REV_D6, INK_REV_RIBBON].flatMap(rev => [0, 1].map((n) => {
+    const seed = rev === INK_REV_D6 ? roomSeed(n) : visualDeals.inkbridge.normal[n]!;
+    return { label: `seed ${seed}: one stroke point, never released`, score: replayed(seed, [{ t: 30, k: INK_INPUT_STROKE, a: 100, b: 100, c: 1, d: 0 }], rev) };
+  })),
+  idle: () => [INK_REV_D6, INK_REV_RIBBON].flatMap(rev => [0, 1].map(n => {
+    const seed = rev === INK_REV_D6 ? roomSeed(n) : visualDeals.inkbridge.normal[n]!;
+    return { label: `inkRev ${rev} seed ${seed}: no input`, score: replayed(seed, [], rev) };
+  })),
   help: { terms: ["40 s", "12", "ink par"] }, // Changed with Joe's approval, 27 Nov 2026 (D6): Normal's speed is full with 40 s left on inkRev 16
   extra: (ok) => {
+    ok(INK_REV_D6 === INK_REV_HILLS + 1 && INK_V16_STD.rev === INK_REV_D6 && INK_V16_STD.field === "inkRev", "D6 follows Hills and keeps its original scoring revision");
+    ok(JSON.stringify(INK_V16_STD.parts) === JSON.stringify(INK_V18_STD.parts), "D6 and Ribbon retain the same scoring parts");
     // The ink-par part: 3 a level within par, a straight line from par to twice it, nothing past that.
```

### 4.02 · `scripts/fixtures/attention-demos.json`

Preserve the original timestamps and retired examples in an archive. Use the approved source recording for today’s eligibility. Verify the old logs against their original rules.

```diff
--- a/scripts/fixtures/attention-demos.json
+++ b/scripts/fixtures/attention-demos.json
@@ -432,1012 +432,38 @@
     "type": "spotdiff",
-    "top": [
-     {
-      "cell": 0,
-      "kind": "arrow",
-      "colour": "RED"
-     },
-     {
-      "cell": 1,
-      "kind": "triangle",
-      "colour": "GREEN"
-     },
-     {
-      "cell": 2,
-      "kind": "triangle",
-      "colour": "ORANGE"
-     },
-     {
-      "cell": 3,
-      "kind": "circle",
-      "colour": "BROWN"
-     },
-     {
-      "cell": 4,
-      "kind": "star",
-      "colour": "PURPLE"
-     },
-     {
-      "cell": 5,
-      "kind": "arrow",
-      "colour": "PINK"
-     },
-     {
-      "cell": 6,
-      "kind": "triangle",
-      "colour": "PINK"
-     },
-     {
-      "cell": 7,
-      "kind": "circle",
-      "colour": "ORANGE"
-     },
-     {
-      "cell": 8,
-      "kind": "hexagon",
-      "colour": "BLUE"
-     },
-     {
-      "cell": 9,
-      "kind": "star",
-      "colour": "GREEN"
-     },
-     {
-      "cell": 10,
-      "kind": "star",
-      "colour": "BLUE"
-     },
-     {
-      "cell": 11,
-      "kind": "triangle",
-      "colour": "ORANGE",
-      "rot": 90
-     },
-     {
-      "cell": 12,
-      "kind": "triangle",
-      "colour": "RED"
-     },
-     {
-      "cell": 13,
-      "kind": "hexagon",
-      "colour": "BROWN"
-     },
-     {
-      "cell": 14,
-      "kind": "arrow",
-      "colour": "GREEN"
-     },
-     {
-      "cell": 15,
-      "kind": "circle",
-      "colour": "ORANGE"
-     },
-     {
-      "cell": 16,
-      "kind": "star",
-      "colour": "BROWN"
-     },
-     {
-      "cell": 17,
-      "kind": "arrow",
-      "colour": "BROWN",
-      "rot": 90
-     },
-     {
-      "cell": 18,
-      "kind": "hexagon",
-      "colour": "BROWN"
-     },
-     {
-      "cell": 19,
-      "kind": "circle",
-      "colour": "BROWN"
-     },
-     {
-      "cell": 20,
-      "kind": "arrow",
-      "colour": "PINK",
-      "rot": 90
-     },
-     {
-      "cell": 21,
-      "kind": "hexagon",
-      "colour": "PINK"
-     },
-     {
-      "cell": 22,
-      "kind": "star",
-      "colour": "BLUE"
-     },
-     {
-      "cell": 23,
-      "kind": "hexagon",
-      "colour": "RED"
-     },
-     {
-      "cell": 24,
-      "kind": "triangle",
-      "colour": "RED"
-     },
-     {
-      "cell": 25,
-      "kind": "star",
-      "colour": "BROWN"
-     },
-     {
-      "cell": 26,
-      "kind": "triangle",
-      "colour": "BROWN",
-      "rot": 90
-     },
-     {
-      "cell": 27,
-      "kind": "star",
-      "colour": "ORANGE"
-     },
-     {
-      "cell": 28,
-      "kind": "hexagon",
-      "colour": "RED"
-     },
-     {
-      "cell": 29,
-      "kind": "triangle",
-      "colour": "PINK"
-     },
-     {
-      "cell": 30,
-      "kind": "arrow",
-      "colour": "RED",
-      "rot": 90
-     },
-     {
-      "cell": 31,
-      "kind": "square",
-      "colour": "GREEN"
-     },
-     {
-      "cell": 32,
-      "kind": "star",
-      "colour": "RED"
-     },
-     {
-      "cell": 33,
-      "kind": "circle",
-      "colour": "PINK"
-     },
-     {
-      "cell": 34,
-      "kind": "arrow",
-      "colour": "PURPLE"
-     },
-     {
-      "cell": 35,
-      "kind": "circle",
-      "colour": "BROWN"
-     },
-     {
-      "cell": 36,
-      "kind": "star",
-      "colour": "PINK"
-     },
-     {
-      "cell": 37,
-      "kind": "hexagon",
-      "colour": "RED"
-     },
-     {
-      "cell": 38,
-      "kind": "star",
-      "colour": "ORANGE"
-     },
-     {
-      "cell": 39,
-      "kind": "star",
-      "colour": "PINK"
-     },
-     {
-      "cell": 40,
-      "kind": "square",
-      "colour": "BLUE"
-     },
-     {
-      "cell": 41,
-      "kind": "circle",
-      "colour": "BROWN"
-     },
-     {
-      "cell": 42,
-      "kind": "circle",
-      "colour": "GREEN"
-     },
-     {
-      "cell": 43,
-      "kind": "arrow",
-      "colour": "PINK"
-     },
-     {
-      "cell": 44,
-      "kind": "hexagon",
-      "colour": "BLUE"
-     },
-     {
-      "cell": 45,
-      "kind": "star",
-      "colour": "RED"
-     },
-     {
-      "cell": 46,
-      "kind": "triangle",
-      "colour": "PINK"
-     },
-     {
-      "cell": 47,
-      "kind": "triangle",
-      "colour": "PINK"
-     }
-    ],
-    "bottom": [
-     {
-      "cell": 0,
-      "kind": "arrow",
-      "colour": "RED"
-     },
-     {
-      "cell": 1,
-      "kind": "triangle",
-      "colour": "GREEN"
-     },
-     {
-      "cell": 2,
-      "kind": "arrow",
-      "colour": "ORANGE"
-     },
-     {
-      "cell": 3,
-      "kind": "circle",
-      "colour": "BROWN"
-     },
-     {
-      "cell": 4,
-      "kind": "star",
-      "colour": "PURPLE"
-     },
-     {
-      "cell": 5,
-      "kind": "arrow",
-      "colour": "PINK"
-     },
-     {
-      "cell": 6,
-      "kind": "triangle",
-      "colour": "PINK"
-     },
-     {
-      "cell": 7,
-      "kind": "hexagon",
-      "colour": "ORANGE"
-     },
-     {
-      "cell": 8,
-      "kind": "hexagon",
-      "colour": "BLUE"
-     },
-     {
-      "cell": 9,
-      "kind": "star",
-      "colour": "GREEN"
-     },
-     {
-      "cell": 10,
-      "kind": "star",
-      "colour": "BLUE"
-     },
-     {
-      "cell": 11,
-      "kind": "triangle",
-      "colour": "ORANGE",
-      "rot": 90
-     },
-     {
-      "cell": 12,
-      "kind": "triangle",
-      "colour": "RED"
-     },
-     {
-      "cell": 13,
-      "kind": "hexagon",
-      "colour": "BROWN"
-     },
-     {
-      "cell": 14,
-      "kind": "arrow",
-      "colour": "GREEN"
-     },
-     {
-      "cell": 15,
-      "kind": "circle",
-      "colour": "ORANGE"
-     },
-     {
-      "cell": 16,
-      "kind": "star",
-      "colour": "BROWN"
-     },
-     {
-      "cell": 17,
-      "kind": "arrow",
-      "colour": "BROWN",
-      "rot": 90
-     },
-     {
-      "cell": 18,
-      "kind": "hexagon",
-      "colour": "BROWN"
-     },
-     {
-      "cell": 19,
-      "kind": "circle",
-      "colour": "BROWN"
-     },
-     {
-      "cell": 20,
-      "kind": "arrow",
-      "colour": "PINK",
-      "rot": 90
-     },
-     {
-      "cell": 21,
-      "kind": "hexagon",
-      "colour": "PINK"
-     },
-     {
-      "cell": 22,
-      "kind": "star",
-      "colour": "BLUE"
-     },
-     {
-      "cell": 23,
-      "kind": "hexagon",
-      "colour": "RED"
-     },
-     {
-      "cell": 24,
-      "kind": "triangle",
-      "colour": "PINK"
-     },
-     {
-      "cell": 25,
-      "kind": "star",
-      "colour": "BROWN"
-     },
-     {
-      "cell": 26,
-      "kind": "triangle",
-      "colour": "BROWN",
-      "rot": 90
-     },
-     {
-      "cell": 27,
-      "kind": "star",
-      "colour": "ORANGE"
-     },
-     {
-      "cell": 28,
-      "kind": "hexagon",
-      "colour": "RED"
-     },
-     {
-      "cell": 29,
-      "kind": "triangle",
-      "colour": "PINK"
-     },
-     {
-      "cell": 30,
-      "kind": "arrow",
-      "colour": "RED",
-      "rot": 90
-     },
-     {
-      "cell": 31,
-      "kind": "square",
-      "colour": "GREEN"
-     },
-     {
-      "cell": 32,
-      "kind": "star",
-      "colour": "RED"
-     },
-     {
-      "cell": 33,
-      "kind": "circle",
-      "colour": "PINK"
-     },
-     {
-      "cell": 34,
-      "kind": "arrow",
-      "colour": "PURPLE",
-      "flip": true
-     },
-     {
-      "cell": 35,
-      "kind": "circle",
-      "colour": "BROWN"
-     },
-     {
-      "cell": 36,
-      "kind": "square",
-      "colour": "PINK"
-     },
-     {
-      "cell": 37,
-      "kind": "hexagon",
-      "colour": "RED"
-     },
-     {
-      "cell": 38,
-      "kind": "square",
-      "colour": "ORANGE"
-     },
-     {
-      "cell": 39,
-      "kind": "star",
-      "colour": "PINK"
-     },
-     {
-      "cell": 40,
-      "kind": "square",
-      "colour": "BLUE"
-     },
-     {
-      "cell": 41,
-      "kind": "circle",
-      "colour": "BROWN"
-     },
-     {
-      "cell": 42,
-      "kind": "circle",
-      "colour": "GREEN"
-     },
-     {
-      "cell": 43,
-      "kind": "arrow",
-      "colour": "PINK"
-     },
-     {
-      "cell": 44,
-      "kind": "hexagon",
-      "colour": "BLUE"
-     },
-     {
-      "cell": 45,
-      "kind": "star",
-      "colour": "RED"
-     },
-     {
-      "cell": 46,
-      "kind": "triangle",
-      "colour": "PINK"
-     },
-     {
-      "cell": 47,
-      "kind": "triangle",
-      "colour": "PINK"
-     }
-    ],
+    "top": [],
+    "bottom": [],
     "reef": {
-     "top": [
-      {
-       "cell": 0,
-       "kind": "circle",
-       "colour": "PURPLE"
-      },
-      {
-       "cell": 1,
-       "kind": "triangle",
-       "colour": "PURPLE",
-       "rot": 90
-      },
-      {
-       "cell": 2,
-       "kind": "arrow",
-       "colour": "RED",
-       "rot": 90
-      },
-      {
-       "cell": 3,
-       "kind": "square",
-       "colour": "PURPLE"
-      },
-      {
-       "cell": 4,
-       "kind": "circle",
-       "colour": "PURPLE"
-      },
-      {
-       "cell": 5,
-       "kind": "triangle",
-       "colour": "PINK",
-       "rot": 90
-      },
-      {
-       "cell": 6,
-       "kind": "square",
-       "colour": "PURPLE"
-      },
-      {
-       "cell": 7,
-       "kind": "hexagon",
-       "colour": "RED"
-      },
-      {
-       "cell": 8,
-       "kind": "triangle",
-       "colour": "PURPLE",
-       "rot": 90
-      },
-      {
-       "cell": 9,
-       "kind": "hexagon",
-       "colour": "GREEN"
-      },
-      {
-       "cell": 10,
-       "kind": "circle",
-       "colour": "GREEN"
-      },
-      {
-       "cell": 11,
-       "kind": "arrow",
-       "colour": "GREEN"
-      },
-      {
-       "cell": 12,
-       "kind": "star",
-       "colour": "BROWN"
-      },
-      {
-       "cell": 13,
-       "kind": "triangle",
-       "colour": "PURPLE",
-       "rot": 90
-      },
-      {
-       "cell": 14,
-       "kind": "triangle",
-       "colour": "RED",
-       "rot": 90
-      },
-      {
-       "cell": 15,
-       "kind": "circle",
-       "colour": "BROWN"
-      },
-      {
-       "cell": 16,
-       "kind": "triangle",
-       "colour": "RED",
-       "rot": 90
-      },
-      {
-       "cell": 17,
-       "kind": "circle",
-       "colour": "BROWN"
-      },
-      {
-       "cell": 18,
-       "kind": "hexagon",
-       "colour": "ORANGE"
-      },
-      {
-       "cell": 19,
-       "kind": "arrow",
-       "colour": "PURPLE"
-      },
-      {
-       "cell": 20,
-       "kind": "square",
-       "colour": "RED"
-      },
-      {
-       "cell": 21,
-       "kind": "star",
-       "colour": "GREEN"
-      },
-      {
-       "cell": 22,
-       "kind": "square",
-       "colour": "RED"
-      },
-      {
-       "cell": 23,
-       "kind": "triangle",
-       "colour": "PINK"
-      },
-      {
-       "cell": 24,
-       "kind": "hexagon",
-       "colour": "BLUE"
-      },
-      {
-       "cell": 25,
-       "kind": "arrow",
-       "colour": "BROWN"
-      },
-      {
-       "cell": 26,
-       "kind": "triangle",
-       "colour": "ORANGE",
-       "rot": 90
-      },
-      {
-       "cell": 27,
-       "kind": "hexagon",
-       "colour": "GREEN"
-      },
-      {
-       "cell": 28,
-       "kind": "triangle",
-       "colour": "ORANGE",
-       "rot": 90
-      },
-      {
-       "cell": 29,
-       "kind": "arrow",
-       "colour": "GREEN",
-       "rot": 90
-      },
-      {
-       "cell": 30,
-       "kind": "square",
-       "colour": "PURPLE"
-      },
-      {
-       "cell": 31,
-       "kind": "triangle",
-       "colour": "PURPLE",
-       "rot": 90
-      },
-      {
-       "cell": 32,
-       "kind": "arrow",
-       "colour": "BLUE"
-      },
-      {
-       "cell": 33,
-       "kind": "arrow",
-       "colour": "PURPLE",
-       "rot": 90
-      },
-      {
-       "cell": 34,
-       "kind": "circle",
-       "colour": "GREEN"
-      },
-      {
-       "cell": 35,
-       "kind": "square",
-       "colour": "PURPLE"
-      },
-      {
-       "cell": 36,
-       "kind": "hexagon",
-       "colour": "RED"
-      },
-      {
-       "cell": 37,
-       "kind": "square",
-       "colour": "PINK"
-      },
-      {
-       "cell": 38,
-       "kind": "hexagon",
-       "colour": "RED"
-      },
-      {
-       "cell": 39,
-       "kind": "circle",
-       "colour": "PURPLE"
-      },
-      {
-       "cell": 40,
-       "kind": "hexagon",
-       "colour": "GREEN"
-      },
-      {
-       "cell": 41,
-       "kind": "circle",
-       "colour": "BLUE"
-      },
-      {
-       "cell": 42,
-       "kind": "hexagon",
-       "colour": "BLUE"
-      },
-      {
-       "cell": 43,
-       "kind": "hexagon",
-       "colour": "PINK"
-      },
-      {
-       "cell": 44,
-       "kind": "triangle",
-       "colour": "PINK"
-      },
-      {
-       "cell": 45,
-       "kind": "triangle",
-       "colour": "PINK"
-      },
-      {
-       "cell": 46,
-       "kind": "square",
-       "colour": "BLUE"
-      },
-      {
-       "cell": 47,
-       "kind": "square",
-       "colour": "BROWN"
-      }
-     ],
-     "bottom": [
-      {
-       "cell": 0,
-       "kind": "circle",
-       "colour": "PURPLE"
-      },
-      {
-       "cell": 1,
-       "kind": "triangle",
-       "colour": "PURPLE",
-       "rot": 90
-      },
-      {
-       "cell": 2,
-       "kind": "arrow",
-       "colour": "RED",
-       "rot": 90
-      },
-      {
-       "cell": 3,
-       "kind": "square",
-       "colour": "PURPLE"
-      },
-      {
-       "cell": 4,
-       "kind": "circle",
-       "colour": "PURPLE"
-      },
-      {
-       "cell": 5,
-       "kind": "triangle",
-       "colour": "PINK",
-       "rot": 90
-      },
-      {
-       "cell": 6,
-       "kind": "square",
-       "colour": "PURPLE"
-      },
-      {
-       "cell": 7,
-       "kind": "hexagon",
-       "colour": "RED"
-      },
-      {
-       "cell": 8,
-       "kind": "triangle",
-       "colour": "PURPLE",
-       "rot": 90
-      },
-      {
-       "cell": 9,
-       "kind": "hexagon",
-       "colour": "GREEN"
-      },
-      {
-       "cell": 10,
-       "kind": "circle",
-       "colour": "GREEN"
-      },
-      {
-       "cell": 11,
-       "kind": "arrow",
-       "colour": "GREEN"
-      },
-      {
-       "cell": 12,
-       "kind": "star",
-       "colour": "BROWN"
-      },
-      {
-       "cell": 13,
-       "kind": "triangle",
-       "colour": "PURPLE",
-       "rot": 90
-      },
-      {
-       "cell": 14,
-       "kind": "arrow",
-       "colour": "RED",
-       "rot": 90
-      },
-      {
-       "cell": 15,
-       "kind": "circle",
-       "colour": "BROWN"
-      },
-      {
-       "cell": 16,
-       "kind": "arrow",
-       "colour": "RED",
-       "rot": 90
-      },
-      {
-       "cell": 17,
-       "kind": "circle",
-       "colour": "BROWN"
-      },
-      {
-       "cell": 18,
-       "kind": "hexagon",
-       "colour": "ORANGE"
-      },
-      {
-       "cell": 19,
-       "kind": "arrow",
-       "colour": "PURPLE",
-       "small": true
-      },
-      {
-       "cell": 20,
-       "kind": "square",
-       "colour": "RED"
-      },
-      {
-       "cell": 21,
-       "kind": "star",
-       "colour": "GREEN"
-      },
-      {
-       "cell": 22,
-       "kind": "square",
-       "colour": "RED"
-      },
-      {
-       "cell": 23,
-       "kind": "triangle",
-       "colour": "PINK"
-      },
-      {
-       "cell": 24,
-       "kind": "hexagon",
-       "colour": "BLUE"
-      },
-      {
-       "cell": 25,
-       "kind": "arrow",
-       "colour": "BROWN"
-      },
-      {
-       "cell": 26,
-       "kind": "triangle",
-       "colour": "ORANGE",
-       "rot": 90
-      },
-      {
-       "cell": 27,
-       "kind": "hexagon",
-       "colour": "GREEN"
-      },
-      {
-       "cell": 28,
-       "kind": "triangle",
-       "colour": "ORANGE",
-       "rot": 90
-      },
-      {
-       "cell": 29,
-       "kind": "triangle",
-       "colour": "GREEN",
-       "rot": 90
-      },
-      {
-       "cell": 30,
-       "kind": "square",
-       "colour": "PURPLE"
-      },
-      {
-       "cell": 31,
-       "kind": "triangle",
-       "colour": "PURPLE",
-       "rot": 90
-      },
-      {
-       "cell": 32,
-       "kind": "arrow",
-       "colour": "BLUE"
-      },
-      {
-       "cell": 33,
-       "kind": "arrow",
-       "colour": "PURPLE",
-       "rot": 90
-      },
-      {
-       "cell": 34,
-       "kind": "circle",
-       "colour": "RED"
-      },
-      {
-       "cell": 35,
-       "kind": "square",
-       "colour": "PURPLE"
-      },
-      {
-       "cell": 36,
-       "kind": "hexagon",
-       "colour": "RED"
-      },
-      {
-       "cell": 37,
-       "kind": "square",
-       "colour": "PINK"
-      },
-      {
-       "cell": 38,
-       "kind": "hexagon",
-       "colour": "RED"
-      },
-      {
-       "cell": 39,
-       "kind": "circle",
-       "colour": "GREEN"
-      },
-      {
-       "cell": 40,
-       "kind": "hexagon",
-       "colour": "GREEN"
-      },
-      {
-       "cell": 41,
-       "kind": "circle",
-       "colour": "BLUE"
-      },
-      {
-       "cell": 42,
-       "kind": "hexagon",
-       "colour": "BLUE"
-      },
-      {
-       "cell": 43,
-       "kind": "hexagon",
-       "colour": "PINK"
-      },
-      {
-       "cell": 44,
-       "kind": "triangle",
-       "colour": "BLUE"
-      },
-      {
-       "cell": 45,
-       "kind": "triangle",
-       "colour": "PINK"
-      },
-      {
-       "cell": 46,
-       "kind": "square",
-       "colour": "BLUE"
-      },
-      {
-       "cell": 47,
-       "kind": "square",
-       "colour": "BROWN"
-      }
-     ]
+     "top": [],
+     "bottom": []
     },
-    "spotRev": 4,
+    "spotRev": 5,
     "timeLimitMs": 60000,
     "speedPar": 1,
-    "puzzleScoreRev": 3
+    "puzzleScoreRev": 3,
+    "painted": [
+     {
+      "scene": "camp",
+      "changes": [
+       "moon",
+       "mushroom",
+       "rabbit",
+       "flap",
+       "kettle",
+       "bat"
+      ]
+     },
+     {
+      "scene": "market",
+      "changes": [
+       "sign",
+       "basket",
+       "moon",
+       "bulb",
+       "apples",
+       "shoot",
+       "barrel"
+      ],
+      "hidden": "bulb"
+     }
+    ]
    },
@@ -1446,63 +472,63 @@
      {
-      "t": 1654,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.321,
-        "y": 0.416
-       }
-      }
-     },
-     {
-      "t": 2408,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.917,
-        "y": 0.169
-       }
-      }
-     },
-     {
-      "t": 3172,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.798,
-        "y": 0.416
-       }
-      }
-     },
-     {
-      "t": 3956,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.083,
-        "y": 0.354
-       }
-      }
-     },
-     {
-      "t": 4713,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.56,
-        "y": 0.416
-       }
-      }
-     },
-     {
-      "t": 5453,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.321,
-        "y": 0.169
-       }
-      }
-     },
-     {
-      "t": 6212,
+      "t": 1549,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.778,
+        "y": 0.188
+       }
+      }
+     },
+     {
+      "t": 2295,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.855,
+        "y": 0.401
+       }
+      }
+     },
+     {
+      "t": 3081,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.121,
+        "y": 0.43
+       }
+      }
+     },
+     {
+      "t": 3847,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.382,
+        "y": 0.356
+       }
+      }
+     },
+     {
+      "t": 4607,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.618,
+        "y": 0.356
+       }
+      }
+     },
+     {
+      "t": 5382,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.097,
+        "y": 0.197
+       }
+      }
+     },
+     {
+      "t": 6148,
       "action": "tap",
@@ -1516,68 +542,68 @@
      {
-      "t": 7437,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.56,
-        "y": 0.477
-       }
-      }
-     },
-     {
-      "t": 8187,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.083,
-        "y": 0.292
-       }
-      }
-     },
-     {
-      "t": 8937,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.798,
-        "y": 0.231
-       }
-      }
-     },
-     {
-      "t": 9687,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.679,
-        "y": 0.354
-       }
-      }
-     },
-     {
-      "t": 10453,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.917,
-        "y": 0.416
-       }
-      }
-     },
-     {
-      "t": 11186,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.321,
-        "y": 0.416
-       }
-      }
-     },
-     {
-      "t": 11938,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.44,
-        "y": 0.292
+      "t": 7382,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.737,
+        "y": 0.308
+       }
+      }
+     },
+     {
+      "t": 8184,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.334,
+        "y": 0.43
+       }
+      }
+     },
+     {
+      "t": 8982,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.855,
+        "y": 0.173
+       }
+      }
+     },
+     {
+      "t": 9784,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.472,
+        "y": 0.372
+       }
+      }
+     },
+     {
+      "t": 10583,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.31,
+        "y": 0.18
+       }
+      }
+     },
+     {
+      "t": 11347,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.86,
+        "y": 0.421
+       }
+      }
+     },
+     {
+      "t": 12123,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.589,
+        "y": 0.2
        }
@@ -1587,10 +613,19 @@
     "w": 382,
-    "h": 738,
+    "h": 740,
     "verdicts": [],
     "layout": 3,
+    "frame": {
+     "attrs": {
+      "data-category": "attention",
+      "data-puzzle-surface": "spotdiff",
+      "data-puzzle-screen": "",
+      "data-puzzle-play": "",
+      "data-particle-shape": "disc"
+     }
+    },
     "joystick": false,
-    "presentation": "nov15-attention-overhaul"
+    "presentation": "dec14-attention-redesign"
    },
-   "answer": "34,7,38,24,36,2|44,16,14,29,39,34,19\u001etl1:[[0,0,0,\"|\"],[1595,0,1,\"34\"],[800,2,1,\",7\"],[700,4,1,\",38\"],[800,7,1,\",24\"],[800,10,1,\",36\"],[700,13,1,\",2\"],[2000,16,0,\"44\"],[700,18,0,\",16\"],[800,21,0,\",14\"],[700,24,0,\",29\"],[800,27,0,\",39\"],[700,30,0,\",34\"],[800,33,0,\",19\"]]",
-   "msRemaining": 48047,
+   "answer": "35,217,222,167,172,21|135,226,17,189,25,237,51\u001etl1:[[0,0,0,\"|\"],[1495,0,1,\"35\"],[700,2,1,\",217\"],[800,6,1,\",222\"],[800,10,1,\",167\"],[800,14,1,\",172\"],[700,18,1,\",21\"],[2000,22,0,\"135\"],[800,25,0,\",226\"],[800,29,0,\",17\"],[800,32,0,\",189\"],[800,36,0,\",25\"],[800,39,0,\",237\"],[800,43,0,\",51\"]]",
+   "msRemaining": 47867,
    "score": 200,
@@ -4522,4 +3557,4 @@
      10,
-     9,
-     2,
+     11,
+     10,
      14,
@@ -4700,3 +3735,3 @@
      9,
-     1,
+     5,
      6,
@@ -4719,3 +3754,3 @@
      10,
-     12,
+     13,
      5,
@@ -4752,3 +3787,3 @@
      3,
-     9,
+     13,
      2,
@@ -4771,3 +3806,3 @@
      6,
-     10,
+     11,
      14,
@@ -4806,3 +3841,3 @@
     "exit": 436,
-    "mazeRev": 5,
+    "mazeRev": 7,
     "cols": 19,
@@ -4811,3 +3846,17 @@
     "puzzleScoreRev": 3,
-    "par": 120
+    "par": 120,
+    "gates": [
+     {
+      "cell": 137,
+      "offsetMs": 229
+     },
+     {
+      "cell": 349,
+      "offsetMs": 1562
+     },
+     {
+      "cell": 392,
+      "offsetMs": 2896
+     }
+    ]
    },
@@ -4816,3 +3865,3 @@
      {
-      "t": 1613,
+      "t": 1461,
       "action": "tap",
@@ -4826,3 +3875,3 @@
      {
-      "t": 1776,
+      "t": 1645,
       "action": "tap",
@@ -4836,3 +3885,3 @@
      {
-      "t": 1943,
+      "t": 1825,
       "action": "tap",
@@ -4846,3 +3895,3 @@
      {
-      "t": 2094,
+      "t": 2010,
       "action": "tap",
@@ -4856,3 +3905,3 @@
      {
-      "t": 2260,
+      "t": 2176,
       "action": "tap",
@@ -4866,3 +3915,3 @@
      {
-      "t": 2409,
+      "t": 2358,
       "action": "tap",
@@ -4876,3 +3925,3 @@
      {
-      "t": 2560,
+      "t": 2545,
       "action": "tap",
@@ -4886,3 +3935,3 @@
      {
-      "t": 2727,
+      "t": 2728,
       "action": "tap",
@@ -4896,3 +3945,3 @@
      {
-      "t": 2877,
+      "t": 2911,
       "action": "tap",
@@ -4906,3 +3955,3 @@
      {
-      "t": 3044,
+      "t": 3076,
       "action": "tap",
@@ -4916,3 +3965,3 @@
      {
-      "t": 3193,
+      "t": 3274,
       "action": "tap",
@@ -4926,3 +3975,3 @@
      {
-      "t": 3360,
+      "t": 3459,
       "action": "tap",
@@ -4936,3 +3985,3 @@
      {
-      "t": 3509,
+      "t": 3640,
       "action": "tap",
@@ -4946,3 +3995,3 @@
      {
-      "t": 3660,
+      "t": 3825,
       "action": "tap",
@@ -4956,3 +4005,3 @@
      {
-      "t": 3812,
+      "t": 3996,
       "action": "tap",
@@ -4966,3 +4015,3 @@
      {
-      "t": 3977,
+      "t": 4175,
       "action": "tap",
@@ -4976,3 +4025,3 @@
      {
-      "t": 4144,
+      "t": 4375,
       "action": "tap",
@@ -4986,3 +4035,3 @@
      {
-      "t": 4293,
+      "t": 4561,
       "action": "tap",
@@ -4996,3 +4045,3 @@
      {
-      "t": 4444,
+      "t": 4724,
       "action": "tap",
@@ -5006,3 +4055,3 @@
      {
-      "t": 4592,
+      "t": 4892,
       "action": "tap",
@@ -5016,3 +4065,3 @@
      {
-      "t": 4744,
+      "t": 5075,
       "action": "tap",
@@ -5026,3 +4075,3 @@
      {
-      "t": 4892,
+      "t": 5257,
       "action": "tap",
@@ -5036,3 +4085,3 @@
      {
-      "t": 5066,
+      "t": 5443,
       "action": "tap",
@@ -5046,3 +4095,3 @@
      {
-      "t": 5226,
+      "t": 5625,
       "action": "tap",
@@ -5056,3 +4105,3 @@
      {
-      "t": 5379,
+      "t": 8115,
       "action": "tap",
@@ -5066,3 +4115,3 @@
      {
-      "t": 5544,
+      "t": 8294,
       "action": "tap",
@@ -5076,3 +4125,3 @@
      {
-      "t": 5710,
+      "t": 8476,
       "action": "tap",
@@ -5086,3 +4135,3 @@
      {
-      "t": 5860,
+      "t": 8658,
       "action": "tap",
@@ -5096,3 +4145,3 @@
      {
-      "t": 6009,
+      "t": 8857,
       "action": "tap",
@@ -5106,3 +4155,3 @@
      {
-      "t": 6160,
+      "t": 9042,
       "action": "tap",
@@ -5116,3 +4165,3 @@
      {
-      "t": 6309,
+      "t": 9209,
       "action": "tap",
@@ -5126,3 +4175,3 @@
      {
-      "t": 6460,
+      "t": 9375,
       "action": "tap",
@@ -5136,3 +4185,3 @@
      {
-      "t": 6609,
+      "t": 9557,
       "action": "tap",
@@ -5146,3 +4195,3 @@
      {
-      "t": 6777,
+      "t": 9723,
       "action": "tap",
@@ -5156,3 +4205,3 @@
      {
-      "t": 6943,
+      "t": 9910,
       "action": "tap",
@@ -5166,3 +4215,3 @@
      {
-      "t": 7093,
+      "t": 10109,
       "action": "tap",
@@ -5176,3 +4225,3 @@
      {
-      "t": 7249,
+      "t": 10275,
       "action": "tap",
@@ -5186,3 +4235,3 @@
      {
-      "t": 7412,
+      "t": 10457,
       "action": "tap",
@@ -5196,3 +4245,3 @@
      {
-      "t": 7577,
+      "t": 10627,
       "action": "tap",
@@ -5206,3 +4255,3 @@
      {
-      "t": 7746,
+      "t": 10812,
       "action": "tap",
@@ -5216,3 +4265,3 @@
      {
-      "t": 7910,
+      "t": 10993,
       "action": "tap",
@@ -5226,3 +4275,3 @@
      {
-      "t": 8059,
+      "t": 11174,
       "action": "tap",
@@ -5236,3 +4285,3 @@
      {
-      "t": 8225,
+      "t": 11340,
       "action": "tap",
@@ -5246,3 +4295,3 @@
      {
-      "t": 8376,
+      "t": 11512,
       "action": "tap",
@@ -5256,3 +4305,3 @@
      {
-      "t": 8542,
+      "t": 11674,
       "action": "tap",
@@ -5266,3 +4315,3 @@
      {
-      "t": 8711,
+      "t": 11860,
       "action": "tap",
@@ -5276,3 +4325,3 @@
      {
-      "t": 8860,
+      "t": 12040,
       "action": "tap",
@@ -5286,3 +4335,3 @@
      {
-      "t": 9009,
+      "t": 12210,
       "action": "tap",
@@ -5296,3 +4345,3 @@
      {
-      "t": 9160,
+      "t": 12377,
       "action": "tap",
@@ -5306,3 +4355,3 @@
      {
-      "t": 9309,
+      "t": 12557,
       "action": "tap",
@@ -5316,3 +4365,3 @@
      {
-      "t": 9460,
+      "t": 12759,
       "action": "tap",
@@ -5326,3 +4375,3 @@
      {
-      "t": 9627,
+      "t": 12924,
       "action": "tap",
@@ -5336,3 +4385,3 @@
      {
-      "t": 9776,
+      "t": 14912,
       "action": "tap",
@@ -5346,3 +4395,3 @@
      {
-      "t": 9944,
+      "t": 15118,
       "action": "tap",
@@ -5356,3 +4405,3 @@
      {
-      "t": 10094,
+      "t": 15296,
       "action": "tap",
@@ -5366,3 +4415,3 @@
      {
-      "t": 10244,
+      "t": 15495,
       "action": "tap",
@@ -5376,3 +4425,3 @@
      {
-      "t": 10412,
+      "t": 15675,
       "action": "tap",
@@ -5386,3 +4435,3 @@
      {
-      "t": 10578,
+      "t": 15874,
       "action": "tap",
@@ -5396,3 +4445,3 @@
      {
-      "t": 10743,
+      "t": 16043,
       "action": "tap",
@@ -5406,3 +4455,3 @@
      {
-      "t": 10893,
+      "t": 16210,
       "action": "tap",
@@ -5416,3 +4465,3 @@
      {
-      "t": 11059,
+      "t": 16374,
       "action": "tap",
@@ -5426,3 +4475,3 @@
      {
-      "t": 11209,
+      "t": 16559,
       "action": "tap",
@@ -5436,3 +4485,3 @@
      {
-      "t": 11361,
+      "t": 16724,
       "action": "tap",
@@ -5446,3 +4495,3 @@
      {
-      "t": 11526,
+      "t": 16893,
       "action": "tap",
@@ -5456,3 +4505,3 @@
      {
-      "t": 11678,
+      "t": 17080,
       "action": "tap",
@@ -5466,3 +4515,3 @@
      {
-      "t": 11844,
+      "t": 17274,
       "action": "tap",
@@ -5476,3 +4525,3 @@
      {
-      "t": 11993,
+      "t": 17440,
       "action": "tap",
@@ -5486,3 +4535,3 @@
      {
-      "t": 12159,
+      "t": 17611,
       "action": "tap",
@@ -5496,3 +4545,3 @@
      {
-      "t": 12309,
+      "t": 17807,
       "action": "tap",
@@ -5506,3 +4555,3 @@
      {
-      "t": 12459,
+      "t": 17974,
       "action": "tap",
@@ -5516,3 +4565,3 @@
      {
-      "t": 12612,
+      "t": 18143,
       "action": "tap",
@@ -5526,3 +4575,3 @@
      {
-      "t": 12778,
+      "t": 18307,
       "action": "tap",
@@ -5536,3 +4585,3 @@
      {
-      "t": 12943,
+      "t": 18513,
       "action": "tap",
@@ -5546,3 +4595,3 @@
      {
-      "t": 13116,
+      "t": 18709,
       "action": "tap",
@@ -5556,3 +4605,3 @@
      {
-      "t": 13276,
+      "t": 18894,
       "action": "tap",
@@ -5566,3 +4615,3 @@
      {
-      "t": 13444,
+      "t": 19077,
       "action": "tap",
@@ -5576,3 +4625,3 @@
      {
-      "t": 13610,
+      "t": 19258,
       "action": "tap",
@@ -5586,3 +4635,3 @@
      {
-      "t": 13760,
+      "t": 19424,
       "action": "tap",
@@ -5596,3 +4645,3 @@
      {
-      "t": 13910,
+      "t": 19595,
       "action": "tap",
@@ -5606,3 +4655,3 @@
      {
-      "t": 14059,
+      "t": 19774,
       "action": "tap",
@@ -5616,3 +4665,3 @@
      {
-      "t": 14211,
+      "t": 19960,
       "action": "tap",
@@ -5626,3 +4675,3 @@
      {
-      "t": 14381,
+      "t": 20124,
       "action": "tap",
@@ -5636,3 +4685,3 @@
      {
-      "t": 14543,
+      "t": 20294,
       "action": "tap",
@@ -5646,3 +4695,3 @@
      {
-      "t": 14693,
+      "t": 20476,
       "action": "tap",
@@ -5656,3 +4705,3 @@
      {
-      "t": 14844,
+      "t": 20660,
       "action": "tap",
@@ -5666,3 +4715,3 @@
      {
-      "t": 15013,
+      "t": 20843,
       "action": "tap",
@@ -5676,3 +4725,3 @@
      {
-      "t": 15176,
+      "t": 21009,
       "action": "tap",
@@ -5686,3 +4735,3 @@
      {
-      "t": 15343,
+      "t": 21175,
       "action": "tap",
@@ -5696,3 +4745,3 @@
      {
-      "t": 15493,
+      "t": 21357,
       "action": "tap",
@@ -5706,3 +4755,3 @@
      {
-      "t": 15643,
+      "t": 21542,
       "action": "tap",
@@ -5716,3 +4765,3 @@
      {
-      "t": 15794,
+      "t": 21710,
       "action": "tap",
@@ -5726,3 +4775,3 @@
      {
-      "t": 15976,
+      "t": 21891,
       "action": "tap",
@@ -5736,3 +4785,3 @@
      {
-      "t": 16158,
+      "t": 22073,
       "action": "tap",
@@ -5746,3 +4795,3 @@
      {
-      "t": 16312,
+      "t": 22241,
       "action": "tap",
@@ -5756,3 +4805,3 @@
      {
-      "t": 16477,
+      "t": 22408,
       "action": "tap",
@@ -5766,3 +4815,3 @@
      {
-      "t": 16642,
+      "t": 22592,
       "action": "tap",
@@ -5776,3 +4825,3 @@
      {
-      "t": 16794,
+      "t": 22796,
       "action": "tap",
@@ -5786,3 +4835,3 @@
      {
-      "t": 16961,
+      "t": 22974,
       "action": "tap",
@@ -5796,3 +4845,3 @@
      {
-      "t": 17126,
+      "t": 23141,
       "action": "tap",
@@ -5806,3 +4855,3 @@
      {
-      "t": 17275,
+      "t": 23324,
       "action": "tap",
@@ -5816,3 +4865,3 @@
      {
-      "t": 17442,
+      "t": 23495,
       "action": "tap",
@@ -5826,3 +4875,3 @@
      {
-      "t": 17593,
+      "t": 23706,
       "action": "tap",
@@ -5836,3 +4885,3 @@
      {
-      "t": 17742,
+      "t": 23893,
       "action": "tap",
@@ -5846,3 +4895,3 @@
      {
-      "t": 17892,
+      "t": 24096,
       "action": "tap",
@@ -5856,3 +4905,3 @@
      {
-      "t": 18042,
+      "t": 24294,
       "action": "tap",
@@ -5866,3 +4915,3 @@
      {
-      "t": 18192,
+      "t": 24508,
       "action": "tap",
@@ -5876,3 +4925,3 @@
      {
-      "t": 18343,
+      "t": 24676,
       "action": "tap",
@@ -5886,3 +4935,3 @@
      {
-      "t": 18493,
+      "t": 24860,
       "action": "tap",
@@ -5896,3 +4945,3 @@
      {
-      "t": 18701,
+      "t": 25041,
       "action": "tap",
@@ -5906,3 +4955,3 @@
      {
-      "t": 18876,
+      "t": 25213,
       "action": "tap",
@@ -5916,3 +4965,3 @@
      {
-      "t": 19042,
+      "t": 25396,
       "action": "tap",
@@ -5926,3 +4975,3 @@
      {
-      "t": 19194,
+      "t": 25574,
       "action": "tap",
@@ -5936,3 +4985,3 @@
      {
-      "t": 19342,
+      "t": 25758,
       "action": "tap",
@@ -5946,3 +4995,3 @@
      {
-      "t": 19492,
+      "t": 25922,
       "action": "tap",
@@ -5956,3 +5005,3 @@
      {
-      "t": 19643,
+      "t": 26092,
       "action": "tap",
@@ -5966,3 +5015,3 @@
      {
-      "t": 19791,
+      "t": 26274,
       "action": "tap",
@@ -5976,3 +5025,3 @@
      {
-      "t": 19944,
+      "t": 26458,
       "action": "tap",
@@ -5986,3 +5035,3 @@
      {
-      "t": 20094,
+      "t": 26624,
       "action": "tap",
@@ -5996,3 +5045,3 @@
      {
-      "t": 20242,
+      "t": 26813,
       "action": "tap",
@@ -6001,2 +5050,12 @@
         "x": 0.743,
+        "y": 0.949
+       }
+      }
+     },
+     {
+      "t": 26996,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.581,
         "y": 0.949
@@ -6007,10 +5066,19 @@
     "w": 382,
-    "h": 738,
+    "h": 740,
     "verdicts": [],
     "layout": 3,
+    "frame": {
+     "attrs": {
+      "data-category": "attention",
+      "data-puzzle-surface": "maze",
+      "data-puzzle-screen": "",
+      "data-puzzle-play": "",
+      "data-particle-shape": "disc"
+     }
+    },
     "joystick": false,
-    "presentation": "nov15-attention-overhaul"
+    "presentation": "dec14-attention-redesign"
    },
-   "answer": "tRRRDLDLULDDDDRURURDDRRDDLDLLDLLDRRDLDLDRRDDRRDDRDRDRURULLURRRULLULLURRUURDRDLDRRDDDLDRRDDRUUURDDRURRRDDLLDLULDLDRRRRRURD\u001etl1:[[0,0,0,\"t\"],[1598,1,0,\"R\"],[100,2,0,\"R\"],[201,3,0,\"R\"],[99,4,0,\"D\"],[200,5,0,\"L\"],[200,6,0,\"D\"],[100,7,0,\"L\"],[200,8,0,\"U\"],[100,9,0,\"L\"],[200,10,0,\"D\"],[100,11,0,\"D\"],[200,12,0,\"D\"],[200,13,0,\"D\"],[100,14,0,\"R\"],[200,15,0,\"U\"],[100,16,0,\"R\"],[200,17,0,\"U\"],[100,18,0,\"R\"],[200,19,0,\"D\"],[100,20,0,\"D\"],[200,21,0,\"R\"],[100,22,0,\"R\"],[200,23,0,\"D\"],[200,24,0,\"D\"],[100,25,0,\"L\"],[200,26,0,\"D\"],[200,27,0,\"L\"],[100,28,0,\"L\"],[200,29,0,\"D\"],[100,30,0,\"L\"],[200,31,0,\"L\"],[100,32,0,\"D\"],[200,33,0,\"R\"],[100,34,0,\"R\"],[200,35,0,\"D\"],[100,36,0,\"L\"],[200,37,0,\"D\"],[200,38,0,\"L\"],[100,39,0,\"D\"],[200,40,0,\"R\"],[200,41,0,\"R\"],[100,42,0,\"D\"],[200,43,0,\"D\"],[100,44,0,\"R\"],[200,45,0,\"R\"],[200,46,0,\"D\"],[100,47,0,\"D\"],[200,48,0,\"R\"],[100,49,0,\"D\"],[200,50,0,\"R\"],[100,51,0,\"D\"],[200,52,0,\"R\"],[100,53,0,\"U\"],[200,54,0,\"R\"],[100,55,0,\"U\"],[200,56,0,\"L\"],[200,57,0,\"L\"],[100,58,0,\"U\"],[200,59,0,\"R\"],[100,60,0,\"R\"],[200,61,0,\"R\"],[200,62,0,\"U\"],[100,63,0,\"L\"],[200,64,0,\"L\"],[100,65,0,\"U\"],[200,66,0,\"L\"],[100,67,0,\"L\"],[200,68,0,\"U\"],[200,69,0,\"R\"],[100,70,0,\"R\"],[200,71,0,\"U\"],[100,72,0,\"U\"],[201,73,0,\"R\"],[199,74,0,\"D\"],[100,75,0,\"R\"],[200,76,0,\"D\"],[200,77,0,\"L\"],[100,78,0,\"D\"],[200,79,0,\"R\"],[100,80,0,\"R\"],[200,81,0,\"D\"],[100,82,0,\"D\"],[200,83,0,\"D\"],[100,84,0,\"L\"],[200,85,0,\"D\"],[200,86,0,\"R\"],[100,87,0,\"R\"],[200,88,0,\"D\"],[100,89,0,\"D\"],[200,90,0,\"R\"],[100,91,0,\"U\"],[200,92,0,\"U\"],[200,93,0,\"U\"],[200,94,0,\"R\"],[100,95,0,\"D\"],[200,96,0,\"D\"],[100,97,0,\"R\"],[200,98,0,\"U\"],[200,99,0,\"R\"],[100,100,0,\"R\"],[200,101,0,\"R\"],[100,102,0,\"D\"],[200,103,0,\"D\"],[100,104,0,\"L\"],[200,105,0,\"L\"],[100,106,0,\"D\"],[200,107,0,\"L\"],[100,108,0,\"U\"],[300,109,0,\"L\"],[100,110,0,\"D\"],[200,111,0,\"L\"],[100,112,0,\"D\"],[200,113,0,\"R\"],[100,114,0,\"R\"],[200,115,0,\"R\"],[100,116,0,\"R\"],[200,117,0,\"R\"],[100,118,0,\"U\"],[200,119,0,\"R\"],[100,120,0,\"D\"]]",
-   "msRemaining": 39597,
+   "answer": "tRRRDLDLULDDDDRURURDDRRDDLDLLDLLDRRDLDLDRRDDRRDDRDRDRURULLURRRULLULLURRUURDRDLDRRDDDLDRRDDRUUURDDRURRRDDLLDLULDLDRRRRRURD@8115,14912,21543\u001etl1:[[0,0,0,\"t\"],[1394,1,0,\"R\"],[199,2,0,\"R\"],[200,3,0,\"R\"],[200,4,0,\"D\"],[100,5,0,\"L\"],[200,6,0,\"D\"],[201,7,0,\"L\"],[200,8,0,\"U\"],[199,9,0,\"L\"],[101,10,0,\"D\"],[199,11,0,\"D\"],[200,12,0,\"D\"],[200,13,0,\"D\"],[201,14,0,\"R\"],[101,15,0,\"U\"],[198,16,0,\"R\"],[200,17,0,\"U\"],[200,18,0,\"R\"],[200,19,0,\"D\"],[100,20,0,\"D\"],[200,21,0,\"R\"],[201,22,0,\"R\"],[200,23,0,\"D\"],[199,24,0,\"D\"],[2500,25,0,\"L@8115\"],[100,26,5,\"D\"],[201,27,5,\"L\"],[199,28,5,\"L\"],[214,29,5,\"D\"],[186,30,5,\"L\"],[200,31,5,\"L\"],[100,32,5,\"D\"],[200,33,5,\"R\"],[200,34,5,\"R\"],[200,35,5,\"D\"],[200,36,5,\"L\"],[100,37,5,\"D\"],[201,38,5,\"L\"],[199,39,5,\"D\"],[200,40,5,\"R\"],[100,41,5,\"R\"],[201,42,5,\"D\"],[199,43,5,\"D\"],[200,44,5,\"R\"],[100,45,5,\"R\"],[200,46,5,\"D\"],[201,47,5,\"D\"],[199,48,5,\"R\"],[100,49,5,\"D\"],[200,50,5,\"R\"],[200,51,5,\"D\"],[201,52,5,\"R\"],[1999,53,0,\"U@8115,14912\"],[203,54,11,\"R\"],[97,55,11,\"U\"],[200,56,11,\"L\"],[201,57,11,\"L\"],[199,58,11,\"U\"],[200,59,11,\"R\"],[200,60,11,\"R\"],[100,61,11,\"R\"],[200,62,11,\"U\"],[200,63,11,\"L\"],[101,64,11,\"L\"],[199,65,11,\"U\"],[200,66,11,\"L\"],[200,67,11,\"L\"],[200,68,11,\"U\"],[200,69,11,\"R\"],[100,70,11,\"R\"],[200,71,11,\"U\"],[200,72,11,\"U\"],[202,73,11,\"R\"],[198,74,11,\"D\"],[100,75,11,\"R\"],[200,76,11,\"D\"],[200,77,11,\"L\"],[200,78,11,\"D\"],[105,79,11,\"R\"],[195,80,11,\"R\"],[200,81,11,\"D\"],[200,82,11,\"D\"],[100,83,11,\"D\"],[202,84,11,\"L\"],[198,85,11,\"D\"],[200,86,11,\"R\"],[200,87,11,\"R\"],[100,88,11,\"D\"],[201,89,11,\"D\"],[200,90,0,\"R@8115,14912,21543\"],[199,91,17,\"U\"],[100,92,17,\"U\"],[200,93,17,\"U\"],[200,94,17,\"R\"],[200,95,17,\"D\"],[100,96,17,\"D\"],[200,97,17,\"R\"],[200,98,17,\"U\"],[200,99,17,\"R\"],[200,100,17,\"R\"],[100,101,17,\"R\"],[300,102,17,\"D\"],[102,103,17,\"D\"],[198,104,17,\"L\"],[200,105,17,\"L\"],[301,106,17,\"D\"],[99,107,17,\"L\"],[200,108,17,\"U\"],[200,109,17,\"L\"],[200,110,17,\"D\"],[200,111,17,\"L\"],[100,112,17,\"D\"],[200,113,17,\"R\"],[200,114,17,\"R\"],[100,115,17,\"R\"],[200,116,17,\"R\"],[200,117,17,\"R\"],[200,118,17,\"U\"],[201,119,17,\"R\"],[101,120,17,\"D\"]]",
+   "msRemaining": 32994,
    "score": 200,
@@ -6080,3 +5148,3 @@
      {
-      "t": 1744,
+      "t": 2647,
       "action": "tap",
@@ -6085,18 +5153,18 @@
         "x": 0.5,
-        "y": 0.731
-       }
-      }
-     },
-     {
-      "t": 2461,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.421,
-        "y": 0.854
-       }
-      }
-     },
-     {
-      "t": 3178,
+        "y": 0.72
+       }
+      }
+     },
+     {
+      "t": 3346,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.666,
+        "y": 0.407
+       }
+      }
+     },
+     {
+      "t": 4078,
       "action": "tap",
@@ -6105,8 +5173,8 @@
         "x": 0.5,
-        "y": 0.617
-       }
-      }
-     },
-     {
-      "t": 3879,
+        "y": 0.635
+       }
+      }
+     },
+     {
+      "t": 4796,
       "action": "tap",
@@ -6115,8 +5183,8 @@
         "x": 0.5,
-        "y": 0.788
-       }
-      }
-     },
-     {
-      "t": 4594,
+        "y": 0.763
+       }
+      }
+     },
+     {
+      "t": 5546,
       "action": "tap",
@@ -6125,8 +5193,8 @@
         "x": 0.5,
-        "y": 0.502
-       }
-      }
-     },
-     {
-      "t": 5311,
+        "y": 0.55
+       }
+      }
+     },
+     {
+      "t": 6279,
       "action": "tap",
@@ -6135,8 +5203,8 @@
         "x": 0.5,
-        "y": 0.445
-       }
-      }
-     },
-     {
-      "t": 6017,
+        "y": 0.508
+       }
+      }
+     },
+     {
+      "t": 7026,
       "action": "tap",
@@ -6151,10 +5219,19 @@
     "w": 382,
-    "h": 738,
+    "h": 740,
     "verdicts": [],
     "layout": 3,
+    "frame": {
+     "attrs": {
+      "data-category": "attention",
+      "data-puzzle-surface": "bomb",
+      "data-puzzle-screen": "",
+      "data-puzzle-play": "",
+      "data-particle-shape": "disc"
+     }
+    },
     "joystick": false,
-    "presentation": "nov15-attention-overhaul"
+    "presentation": "dec14-attention-redesign"
    },
-   "answer": "w5,bA,w3,w6,w1,w0\u001etl1:[[0,0,0,\"\"],[1697,0,0,\"w5\"],[700,2,0,\",bA\"],[700,5,0,\",w3\"],[700,8,0,\",w6\"],[700,11,0,\",w1\"],[800,14,0,\",w0\"]]",
-   "msRemaining": 83980,
+   "answer": "w5,bA,w3,w6,w1,w0\u001etl1:[[0,0,0,\"\"],[2594,0,0,\"w5\"],[701,2,0,\",bA\"],[700,5,0,\",w3\"],[700,8,0,\",w6\"],[800,11,0,\",w1\"],[700,14,0,\",w0\"]]",
+   "msRemaining": 82971,
    "score": 200,
@@ -6288,3 +5365,3 @@
     ],
-    "pairRev": 4,
+    "pairRev": 5,
     "gold": {
@@ -6299,43 +5376,43 @@
      {
-      "t": 1721,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.114,
-        "y": 0.309
-       }
-      }
-     },
-     {
-      "t": 2021,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.693,
-        "y": 0.681
-       }
-      }
-     },
-     {
-      "t": 2512,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.307,
-        "y": 0.309
-       }
-      }
-     },
-     {
-      "t": 2820,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.693,
-        "y": 0.557
-       }
-      }
-     },
-     {
-      "t": 3312,
+      "t": 4928,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.118,
+        "y": 0.202
+       }
+      }
+     },
+     {
+      "t": 5244,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.691,
+        "y": 0.591
+       }
+      }
+     },
+     {
+      "t": 5808,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.309,
+        "y": 0.202
+       }
+      }
+     },
+     {
+      "t": 6144,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.691,
+        "y": 0.461
+       }
+      }
+     },
+     {
+      "t": 6678,
       "action": "tap",
@@ -6344,28 +5421,28 @@
         "x": 0.5,
-        "y": 0.309
-       }
-      }
-     },
-     {
-      "t": 3614,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.307,
-        "y": 0.929
-       }
-      }
-     },
-     {
-      "t": 4121,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.693,
-        "y": 0.309
-       }
-      }
-     },
-     {
-      "t": 4423,
+        "y": 0.202
+       }
+      }
+     },
+     {
+      "t": 6993,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.309,
+        "y": 0.851
+       }
+      }
+     },
+     {
+      "t": 7543,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.691,
+        "y": 0.202
+       }
+      }
+     },
+     {
+      "t": 7915,
       "action": "tap",
@@ -6374,38 +5451,38 @@
         "x": 0.5,
-        "y": 0.433
-       }
-      }
-     },
-     {
-      "t": 4910,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.886,
-        "y": 0.309
-       }
-      }
-     },
-     {
-      "t": 5209,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.114,
-        "y": 0.805
-       }
-      }
-     },
-     {
-      "t": 5686,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.114,
-        "y": 0.433
-       }
-      }
-     },
-     {
-      "t": 5986,
+        "y": 0.332
+       }
+      }
+     },
+     {
+      "t": 8446,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.882,
+        "y": 0.202
+       }
+      }
+     },
+     {
+      "t": 8792,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.118,
+        "y": 0.721
+       }
+      }
+     },
+     {
+      "t": 9331,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.118,
+        "y": 0.332
+       }
+      }
+     },
+     {
+      "t": 9642,
       "action": "tap",
@@ -6414,38 +5491,38 @@
         "x": 0.5,
-        "y": 0.557
-       }
-      }
-     },
-     {
-      "t": 6486,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.307,
-        "y": 0.433
-       }
-      }
-     },
-     {
-      "t": 6785,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.886,
-        "y": 0.681
-       }
-      }
-     },
-     {
-      "t": 7286,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.693,
-        "y": 0.433
-       }
-      }
-     },
-     {
-      "t": 7585,
+        "y": 0.461
+       }
+      }
+     },
+     {
+      "t": 10185,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.309,
+        "y": 0.332
+       }
+      }
+     },
+     {
+      "t": 10530,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.882,
+        "y": 0.591
+       }
+      }
+     },
+     {
+      "t": 11047,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.691,
+        "y": 0.332
+       }
+      }
+     },
+     {
+      "t": 11360,
       "action": "tap",
@@ -6454,58 +5531,58 @@
         "x": 0.5,
-        "y": 0.929
-       }
-      }
-     },
-     {
-      "t": 8070,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.886,
-        "y": 0.433
-       }
-      }
-     },
-     {
-      "t": 8372,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.307,
-        "y": 0.557
-       }
-      }
-     },
-     {
-      "t": 8871,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.114,
-        "y": 0.557
-       }
-      }
-     },
-     {
-      "t": 9152,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.114,
-        "y": 0.929
-       }
-      }
-     },
-     {
-      "t": 9636,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.886,
-        "y": 0.557
-       }
-      }
-     },
-     {
-      "t": 9919,
+        "y": 0.851
+       }
+      }
+     },
+     {
+      "t": 11918,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.882,
+        "y": 0.332
+       }
+      }
+     },
+     {
+      "t": 12248,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.309,
+        "y": 0.461
+       }
+      }
+     },
+     {
+      "t": 12796,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.118,
+        "y": 0.461
+       }
+      }
+     },
+     {
+      "t": 13146,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.118,
+        "y": 0.851
+       }
+      }
+     },
+     {
+      "t": 13694,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.882,
+        "y": 0.461
+       }
+      }
+     },
+     {
+      "t": 14043,
       "action": "tap",
@@ -6514,28 +5591,28 @@
         "x": 0.5,
-        "y": 0.805
-       }
-      }
-     },
-     {
-      "t": 10415,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.114,
-        "y": 0.681
-       }
-      }
-     },
-     {
-      "t": 10708,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.307,
-        "y": 0.681
-       }
-      }
-     },
-     {
-      "t": 11186,
+        "y": 0.721
+       }
+      }
+     },
+     {
+      "t": 14593,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.118,
+        "y": 0.591
+       }
+      }
+     },
+     {
+      "t": 14961,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.309,
+        "y": 0.591
+       }
+      }
+     },
+     {
+      "t": 15509,
       "action": "tap",
@@ -6544,43 +5621,53 @@
         "x": 0.5,
-        "y": 0.681
-       }
-      }
-     },
-     {
-      "t": 11487,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.886,
-        "y": 0.929
-       }
-      }
-     },
-     {
-      "t": 11986,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.307,
-        "y": 0.805
-       }
-      }
-     },
-     {
-      "t": 12286,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.693,
-        "y": 0.805
-       }
-      }
-     },
-     {
-      "t": 12770,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.886,
-        "y": 0.805
+        "y": 0.591
+       }
+      }
+     },
+     {
+      "t": 15850,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.882,
+        "y": 0.851
+       }
+      }
+     },
+     {
+      "t": 16416,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.309,
+        "y": 0.721
+       }
+      }
+     },
+     {
+      "t": 16760,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.691,
+        "y": 0.721
+       }
+      }
+     },
+     {
+      "t": 17323,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.882,
+        "y": 0.721
+       }
+      }
+     },
+     {
+      "t": 17642,
+      "action": "tap",
+      "args": {
+       "at": {
+        "x": 0.691,
+        "y": 0.851
        }
@@ -6590,10 +5677,19 @@
     "w": 382,
-    "h": 738,
+    "h": 740,
     "verdicts": [],
     "layout": 3,
+    "frame": {
+     "attrs": {
+      "data-category": "attention",
+      "data-puzzle-surface": "pairmatch",
+      "data-puzzle-screen": "",
+      "data-puzzle-play": "",
+      "data-particle-shape": "disc"
+     }
+    },
     "joystick": false,
-    "presentation": "nov15-attention-overhaul"
+    "presentation": "dec14-attention-redesign"
    },
-   "answer": "0,18,1,13,2,26,3,7,4,20,5,12,6,19,8,27,9,11,10,25,14,22,15,16,17,29,21,23,24,28@7586\u001etl1:[[0,0,0,\"\"],[1696,0,0,\"0\"],[299,1,0,\",18\"],[501,4,0,\",1\"],[299,6,0,\",13\"],[500,9,0,\",2\"],[300,11,0,\",26\"],[501,14,0,\",3\"],[300,16,0,\",7\"],[499,18,0,\",4\"],[300,20,0,\",20\"],[400,23,0,\",5\"],[300,25,0,\",12\"],[501,28,0,\",6\"],[299,30,0,\",19\"],[500,33,0,\",8\"],[300,35,0,\",27@7586\"],[500,38,5,\",9\"],[300,40,5,\",11\"],[501,43,5,\",10\"],[299,46,5,\",25\"],[500,49,5,\",14\"],[300,52,5,\",22\"],[501,55,5,\",15\"],[300,58,5,\",16\"],[399,61,5,\",17\"],[301,64,5,\",29\"],[500,67,5,\",21\"],[299,70,5,\",23\"],[500,73,5,\",24\"],[300,76,5,\",28\"]]",
-   "msRemaining": 76930,
+   "answer": "0,18,1,13,2,26,3,7,4,20,5,12,6,19,8,27,9,11,10,25,14,22,15,16,17,29,21,23,24,28@11361\u001etl1:[[0,0,0,\"\"],[4893,0,0,\"0\"],[300,1,0,\",18\"],[600,4,0,\",1\"],[300,6,0,\",13\"],[506,9,0,\",2\"],[294,11,0,\",26\"],[600,14,0,\",3\"],[400,16,0,\",7\"],[500,18,0,\",4\"],[300,20,0,\",20\"],[600,23,0,\",5\"],[300,25,0,\",12\"],[504,28,0,\",6\"],[396,30,0,\",19\"],[500,33,0,\",8\"],[300,35,0,\",27@11361\"],[600,38,6,\",9\"],[300,40,6,\",11\"],[500,43,6,\",10\"],[400,46,6,\",25\"],[504,49,6,\",14\"],[396,52,6,\",22\"],[505,55,6,\",15\"],[395,58,6,\",16\"],[601,61,6,\",17\"],[299,64,6,\",29\"],[600,67,6,\",21\"],[300,70,6,\",23\"],[600,73,6,\",24\"],[300,76,6,\",28\"]]",
+   "msRemaining": 72332,
    "score": 200,
```

### 4.03 · `scripts/fixtures/number-demos.json`

The source leaves five new recordings pending. Archive all eight originals first. This exact branch proposal retains two retired examples and Kakuro. Hold it. Removing five active examples loses coverage, and the retained Kakuro log failed browser replay. Resolve 4.18 and require six live proofs before adopting a replacement.

```diff
--- a/scripts/fixtures/number-demos.json
+++ b/scripts/fixtures/number-demos.json
@@ -3,464 +3,2 @@
  "demos": {
-  "balance": {
-   "game": "balance",
-   "puzzle": {
-    "type": "balance",
-    "scales": [
-     {
-      "fixed": [
-       {
-        "peg": 4,
-        "w": 2
-       }
-      ],
-      "tray": [
-       3,
-       5
-      ]
-     },
-     {
-      "fixed": [
-       {
-        "peg": 1,
-        "w": 4
-       },
-       {
-        "peg": 6,
-        "w": 9
-       }
-      ],
-      "tray": [
-       3,
-       3
-      ]
-     },
-     {
-      "fixed": [
-       {
-        "peg": 0,
-        "w": 5
-       },
-       {
-        "peg": 1,
-        "w": 8
-       }
-      ],
-      "tray": [
-       9,
-       4,
-       4
-      ]
-     },
-     {
-      "fixed": [
-       {
-        "peg": 7,
-        "w": 2
-       },
-       {
-        "peg": 3,
-        "w": 8
-       }
-      ],
-      "tray": [
-       4,
-       3,
-       9,
-       2
-      ]
-     }
-    ],
-    "timeLimitMs": 120000,
-    "balanceRev": 5,
-    "placeLimits": [
-     10,
-     11,
-     13,
-     15
-    ],
-    "speedPar": 1,
-    "puzzleScoreRev": 3,
-    "depthRev": 2
-   },
-   "log": {
-    "actions": [
-     {
-      "t": 655,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.38,
-        "y": 0.909
-       }
-      }
-     },
-     {
-      "t": 1106,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.088,
-        "y": 0.132
-       }
-      }
-     },
-     {
-      "t": 1703,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.909
-       }
-      }
-     },
-     {
-      "t": 2139,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.677,
-        "y": 0.158
-       }
-      }
-     },
-     {
-      "t": 4023,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.38,
-        "y": 0.909
-       }
-      }
-     },
-     {
-      "t": 4474,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.088,
-        "y": 0.14
-       }
-      }
-     },
-     {
-      "t": 5055,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.909
-       }
-      }
-     },
-     {
-      "t": 5523,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.441,
-        "y": 0.175
-       }
-      }
-     },
-     {
-      "t": 7393,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.259,
-        "y": 0.909
-       }
-      }
-     },
-     {
-      "t": 7823,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.912,
-        "y": 0.132
-       }
-      }
-     },
-     {
-      "t": 8414,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.38,
-        "y": 0.909
-       }
-      }
-     },
-     {
-      "t": 8873,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.795,
-        "y": 0.165
-       }
-      }
-     },
-     {
-      "t": 9456,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.909
-       }
-      }
-     },
-     {
-      "t": 9907,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.441,
-        "y": 0.176
-       }
-      }
-     },
-     {
-      "t": 11771,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.259,
-        "y": 0.771
-       }
-      }
-     },
-     {
-      "t": 12205,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.323,
-        "y": 0.109
-       }
-      }
-     },
-     {
-      "t": 12797,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.259,
-        "y": 0.909
-       }
-      }
-     },
-     {
-      "t": 13239,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.088,
-        "y": 0.212
-       }
-      }
-     },
-     {
-      "t": 13822,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.38,
-        "y": 0.909
-       }
-      }
-     },
-     {
-      "t": 14256,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.677,
-        "y": 0.158
-       }
-      }
-     },
-     {
-      "t": 14838,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.909
-       }
-      }
-     },
-     {
-      "t": 15295,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.559,
-        "y": 0.176
-       }
-      }
-     }
-    ],
-    "w": 382,
-    "h": 726,
-    "verdicts": [],
-    "layout": 3,
-    "joystick": false,
-    "presentation": "oct14-number-tuning",
-    "numberDemoRev": 1
-   },
-   "answer": "0,5|0,3|7,6,3|2,0,5,4#2,2,3,4\u001etl1:[[0,0,0,\"-,-|-,-|-,-,-|-,-,-,-#0,0,0,0\"],[2405,0,6,\"0,-|-,-|-,-,-|-,-,-,-#1\"],[1100,2,6,\"5|-,-|-,-,-|-,-,-,-#2\"],[2304,4,4,\"0,-|-,-,-|-,-,-,-#2,1\"],[1096,6,4,\"3|-,-,-|-,-,-,-#2,2\"],[2300,8,2,\"7,-,-|-,-,-,-#2,2,1\"],[1003,10,2,\"6,-|-,-,-,-#2,2,2\"],[997,12,2,\"3|-,-,-,-#2,2,3\"],[2300,14,0,\"2,-,-,-#2,2,3,1\"],[1100,16,0,\"0,-,-#2,2,3,2\"],[1000,18,0,\"5,-#2,2,3,3\"],[1000,20,0,\"4#2,2,3,4\"],[0,0,0,\"-,-|-,-|-,-,-|-,-,-,-#0,0,0,0\"],[0,0,6,\"0,-|-,-|-,-,-|-,-,-,-#1\"],[0,2,6,\"5|-,-|-,-,-|-,-,-,-#2\"],[0,4,4,\"0,-|-,-,-|-,-,-,-#2,1\"],[0,6,4,\"3|-,-,-|-,-,-,-#2,2\"],[0,8,2,\"7,-,-|-,-,-,-#2,2,1\"],[0,10,2,\"6,-|-,-,-,-#2,2,2\"],[0,12,2,\"3|-,-,-,-#2,2,3\"],[0,14,0,\"2,-,-,-#2,2,3,1\"],[0,16,0,\"0,-,-#2,2,3,2\"],[0,18,0,\"5,-#2,2,3,3\"],[39,20,0,\"4#2,2,3,4\"]]",
-   "msRemaining": 103312,
-   "extra": {},
-   "score": 200,
-   "isCorrect": true
-  },
-  "target": {
-   "game": "target",
-   "puzzle": {
-    "type": "target",
-    "tiles": [
-     9,
-     5,
-     100,
-     10,
-     50,
-     4
-    ],
-    "target": 714,
-    "speedPar": 1,
-    "puzzleScoreRev": 3,
-    "depthRev": 4
-   },
-   "log": {
-    "actions": [
-     {
-      "t": 682,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.174,
-        "y": 0.653
-       }
-      }
-     },
-     {
-      "t": 1113,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.622,
-        "y": 0.856
-       }
-      }
-     },
-     {
-      "t": 1563,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.826,
-        "y": 0.762
-       }
-      }
-     },
-     {
-      "t": 2829,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.826,
-        "y": 0.653
-       }
-      }
-     },
-     {
-      "t": 3247,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.133,
-        "y": 0.856
-       }
-      }
-     },
-     {
-      "t": 3698,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.762
-       }
-      }
-     },
-     {
-      "t": 4968,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.653
-       }
-      }
-     },
-     {
-      "t": 5399,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.622,
-        "y": 0.856
-       }
-      }
-     },
-     {
-      "t": 5829,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.826,
-        "y": 0.653
-       }
-      }
-     },
-     {
-      "t": 7083,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.378,
-        "y": 0.856
-       }
-      }
-     },
-     {
-      "t": 7513,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.174,
-        "y": 0.653
-       }
-      }
-     }
-    ],
-    "w": 382,
-    "h": 738,
-    "verdicts": [],
-    "layout": 3,
-    "joystick": false,
-    "presentation": "oct25-number-depth",
-    "numberDemoRev": 1
-   },
-   "answer": "9|×|4;100|+|50;5|×|150;750|-|36",
-   "msRemaining": 66111,
-   "extra": {},
-   "score": 200,
-   "isCorrect": true
-  },
   "equation": {
@@ -708,974 +246,2 @@
    "msRemaining": 76635,
-   "extra": {},
-   "score": 200,
-   "isCorrect": true
-  },
-  "numpyramid": {
-   "game": "numpyramid",
-   "puzzle": {
-    "type": "numpyramid",
-    "pyramids": [
-     {
-      "rows": 5,
-      "givens": [
-       null,
-       null,
-       44,
-       null,
-       null,
-       18,
-       null,
-       15,
-       11,
-       7,
-       1,
-       8,
-       7,
-       4,
-       null
-      ],
-      "tray": [
-       6,
-       92,
-       26,
-       94,
-       9,
-       24,
-       3,
-       50
-      ]
-     },
-     {
-      "rows": 5,
-      "givens": [
-       95,
-       53,
-       null,
-       null,
-       null,
-       null,
-       null,
-       null,
-       8,
-       null,
-       null,
-       null,
-       3,
-       null,
-       6
-      ],
-      "tray": [
-       15,
-       19,
-       23,
-       12,
-       5,
-       15,
-       11,
-       3,
-       42,
-       15,
-       11,
-       30
-      ]
-     },
-     {
-      "rows": 5,
-      "givens": [
-       null,
-       106,
-       102,
-       null,
-       53,
-       49,
-       null,
-       null,
-       null,
-       null,
-       null,
-       null,
-       null,
-       null,
-       null
-      ],
-      "tray": [
-       25,
-       28,
-       10,
-       15,
-       53,
-       12,
-       13,
-       208,
-       24,
-       12,
-       13,
-       12,
-       25
-      ]
-     },
-     {
-      "rows": 5,
-      "givens": [
-       null,
-       null,
-       null,
-       null,
-       null,
-       null,
-       null,
-       null,
-       null,
-       24,
-       null,
-       20,
-       null,
-       null,
-       null
-      ],
-      "tray": [
-       19,
-       108,
-       55,
-       22,
-       7,
-       234,
-       10,
-       30,
-       69,
-       126,
-       51,
-       57,
-       39,
-       27,
-       17
-      ]
-     }
-    ],
-    "speedPar": 1,
-    "puzzleScoreRev": 3,
-    "depthRev": 3
-   },
-   "log": {
-    "actions": [
-     {
-      "t": 661,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.592,
-        "y": 0.956
-       }
-      }
-     },
-     {
-      "t": 910,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.872,
-        "y": 0.758
-       }
-      }
-     },
-     {
-      "t": 1227,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.631,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 1478,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.221,
-        "y": 0.646
-       }
-      }
-     },
-     {
-      "t": 1777,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.423,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 2061,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.534
-       }
-      }
-     },
-     {
-      "t": 2361,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.683,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 2644,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.314,
-        "y": 0.534
-       }
-      }
-     },
-     {
-      "t": 2961,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.775,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 3227,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.407,
-        "y": 0.422
-       }
-      }
-     },
-     {
-      "t": 3528,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.683,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 3777,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.31
-       }
-      }
-     },
-     {
-      "t": 5876,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.732,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 6128,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.686,
-        "y": 0.758
-       }
-      }
-     },
-     {
-      "t": 6427,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.577,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 6677,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.314,
-        "y": 0.758
-       }
-      }
-     },
-     {
-      "t": 6960,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.134,
-        "y": 0.956
-       }
-      }
-     },
-     {
-      "t": 7227,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.128,
-        "y": 0.758
-       }
-      }
-     },
-     {
-      "t": 7527,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.866,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 7799,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.779,
-        "y": 0.646
-       }
-      }
-     },
-     {
-      "t": 8100,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.225,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 8376,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.407,
-        "y": 0.646
-       }
-      }
-     },
-     {
-      "t": 8660,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.369,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 8927,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.221,
-        "y": 0.646
-       }
-      }
-     },
-     {
-      "t": 9244,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.114,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 9501,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.686,
-        "y": 0.534
-       }
-      }
-     },
-     {
-      "t": 9804,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.134,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 10077,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.534
-       }
-      }
-     },
-     {
-      "t": 10377,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.775,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 10643,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.314,
-        "y": 0.534
-       }
-      }
-     },
-     {
-      "t": 10943,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.317,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 11227,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.593,
-        "y": 0.422
-       }
-      }
-     },
-     {
-      "t": 13327,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.762,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 13576,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.872,
-        "y": 0.758
-       }
-      }
-     },
-     {
-      "t": 13860,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.423,
-        "y": 0.956
-       }
-      }
-     },
-     {
-      "t": 14109,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.686,
-        "y": 0.758
-       }
-      }
-     },
-     {
-      "t": 14427,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.886,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 14676,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.758
-       }
-      }
-     },
-     {
-      "t": 14959,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.683,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 15243,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.314,
-        "y": 0.758
-       }
-      }
-     },
-     {
-      "t": 15526,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 15776,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.128,
-        "y": 0.758
-       }
-      }
-     },
-     {
-      "t": 16100,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.225,
-        "y": 0.956
-       }
-      }
-     },
-     {
-      "t": 16360,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.779,
-        "y": 0.646
-       }
-      }
-     },
-     {
-      "t": 16643,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.107,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 16910,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.593,
-        "y": 0.646
-       }
-      }
-     },
-     {
-      "t": 17212,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.114,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 17478,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.407,
-        "y": 0.646
-       }
-      }
-     },
-     {
-      "t": 17805,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.866,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 18060,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.221,
-        "y": 0.646
-       }
-      }
-     },
-     {
-      "t": 18360,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.225,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 18643,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.314,
-        "y": 0.534
-       }
-      }
-     },
-     {
-      "t": 18977,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.317,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 19244,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.31
-       }
-      }
-     },
-     {
-      "t": 21343,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.866,
-        "y": 0.817
-       }
-      }
-     },
-     {
-      "t": 21592,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.872,
-        "y": 0.689
-       }
-      }
-     },
-     {
-      "t": 21876,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.893,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 22128,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.686,
-        "y": 0.689
-       }
-      }
-     },
-     {
-      "t": 22427,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.762,
-        "y": 0.817
-       }
-      }
-     },
-     {
-      "t": 22677,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.689
-       }
-      }
-     },
-     {
-      "t": 22999,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.114,
-        "y": 0.817
-       }
-      }
-     },
-     {
-      "t": 23260,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.128,
-        "y": 0.689
-       }
-      }
-     },
-     {
-      "t": 23542,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.809,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 23826,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.593,
-        "y": 0.577
-       }
-      }
-     },
-     {
-      "t": 24109,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.866,
-        "y": 0.817
-       }
-      }
-     },
-     {
-      "t": 24360,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.407,
-        "y": 0.577
-       }
-      }
-     },
-     {
-      "t": 24659,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.775,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 24939,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.221,
-        "y": 0.577
-       }
-      }
-     },
-     {
-      "t": 25243,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.592,
-        "y": 0.886
-       }
-      }
-     },
-     {
-      "t": 25498,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.686,
-        "y": 0.465
-       }
-      }
-     },
-     {
-      "t": 25793,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.893,
-        "y": 0.817
-       }
-      }
-     },
-     {
-      "t": 26059,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.465
-       }
-      }
-     },
-     {
-      "t": 26360,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.732,
-        "y": 0.817
-       }
-      }
-     },
-     {
-      "t": 26626,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.314,
-        "y": 0.465
-       }
-      }
-     },
-     {
-      "t": 26926,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.134,
-        "y": 0.817
-       }
-      }
-     },
-     {
-      "t": 27176,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.593,
-        "y": 0.352
-       }
-      }
-     },
-     {
-      "t": 27459,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.775,
-        "y": 0.817
-       }
-      }
-     },
-     {
-      "t": 27726,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.407,
-        "y": 0.352
-       }
-      }
-     },
-     {
-      "t": 28027,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.683,
-        "y": 0.817
-       }
-      }
-     },
-     {
-      "t": 28292,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.24
-       }
-      }
-     }
-    ],
-    "w": 382,
-    "h": 722,
-    "verdicts": [],
-    "layout": 3,
-    "frame": {
-     "attrs": {
-      "data-category": "number",
-      "data-puzzle-surface": "numpyramid",
-      "data-puzzle-screen": "",
-      "data-puzzle-play": "",
-      "data-particle-shape": "disc"
-     }
-    },
-    "joystick": false,
-    "presentation": "oct13-number-polish",
-    "numberDemoRev": 1
-   },
-   "answer": "{\"active\":4,\"boards\":[\"0:3,1:7,3:5,4:2,6:4,14:6\",\"2:8,3:11,4:2,5:1,6:5,7:0,9:6,10:7,11:3,13:4\",\"0:7,3:4,6:12,7:1,8:0,9:8,10:2,11:3,12:6,13:9,14:5\",\"0:5,1:9,2:1,3:8,4:11,5:10,6:12,7:7,8:13,10:0,12:6,13:14,14:4\"]}\u001etl1:[[0,0,0,\"{\\\"active\\\":0,\\\"boards\\\":[\\\"\\\",\\\"\\\",\\\"\\\",\\\"\\\"]}\"],[2216,23,12,\"14:6\"],[600,23,16,\"6:4,\"],[599,23,20,\"4:2,\"],[611,23,24,\"3:5,\"],[589,23,28,\"1:7,\"],[500,23,32,\"0:3,\"],[1000,10,48,\"1\"],[1400,50,9,\"13:4\"],[500,51,12,\"1:3,1\"],[600,51,17,\"0:7,1\"],[500,50,23,\"9:6,\"],[600,50,27,\"7:0,\"],[604,50,31,\"6:5,\"],[497,50,35,\"5:1,\"],[599,50,39,\"4:2,\"],[600,50,43,\"3:11,\"],[600,50,48,\"2:8,\"],[1000,10,91,\"2\"],[1300,96,6,\"14:5\"],[500,97,9,\"3:9,1\"],[600,97,14,\"2:6,1\"],[600,97,19,\"1:3,1\"],[500,97,24,\"0:2,1\"],[600,96,30,\"9:8,\"],[500,96,34,\"8:0,\"],[600,96,38,\"7:1,\"],[602,96,42,\"6:12,\"],[600,96,47,\"3:4,\"],[598,96,51,\"0:7,\"],[1000,10,140,\"3\"],[1300,148,3,\"14:4\"],[600,149,6,\"3:14,1\"],[500,149,12,\"2:6,1\"],[600,149,17,\"0:0,1\"],[600,148,23,\"8:13,\"],[500,148,28,\"7:7,\"],[602,148,32,\"6:12,\"],[498,148,37,\"5:10,\"],[600,148,42,\"4:11,\"],[603,148,47,\"3:8,\"],[497,148,51,\"2:1,\"],[602,148,55,\"1:9,\"],[498,148,59,\"0:5,\"],[0,10,200,\"4\"],[0,10,3,\"0,\\\"boards\\\":[\\\"\\\",\\\"\\\",\\\"\\\",\\\"\"],[0,23,12,\"14:6\"],[0,23,16,\"6:4,\"],[0,23,20,\"4:2,\"],[0,23,24,\"3:5,\"],[0,23,28,\"1:7,\"],[0,23,32,\"0:3,\"],[0,10,48,\"1\"],[0,50,9,\"13:4\"],[0,51,12,\"1:3,1\"],[0,51,17,\"0:7,1\"],[0,50,23,\"9:6,\"],[0,50,27,\"7:0,\"],[0,50,31,\"6:5,\"],[0,50,35,\"5:1,\"],[0,50,39,\"4:2,\"],[0,50,43,\"3:11,\"],[0,50,48,\"2:8,\"],[0,10,91,\"2\"],[0,96,6,\"14:5\"],[0,97,9,\"3:9,1\"],[0,97,14,\"2:6,1\"],[0,97,19,\"1:3,1\"],[0,97,24,\"0:2,1\"],[0,96,30,\"9:8,\"],[0,96,34,\"8:0,\"],[0,96,38,\"7:1,\"],[0,96,42,\"6:12,\"],[0,96,47,\"3:4,\"],[0,96,51,\"0:7,\"],[0,10,140,\"3\"],[0,148,3,\"14:4\"],[0,149,6,\"3:14,1\"],[0,149,12,\"2:6,1\"],[0,149,17,\"0:0,1\"],[0,148,23,\"8:13,\"],[0,148,28,\"7:7,\"],[0,148,32,\"6:12,\"],[0,148,37,\"5:10,\"],[0,148,42,\"4:11,\"],[0,148,47,\"3:8,\"],[0,148,51,\"2:1,\"],[0,148,55,\"1:9,\"],[30,148,59,\"0:5,\"],[0,10,200,\"4\"]]",
-   "msRemaining": 90300,
    "extra": {},
@@ -2274,1276 +840,2 @@
    "msRemaining": 86812,
-   "extra": {},
-   "score": 200,
-   "isCorrect": true
-  },
-  "checkout": {
-   "game": "checkout",
-   "puzzle": {
-    "type": "checkout",
-    "checkoutRev": 4,
-    "stages": [
-     {
-      "wedges": [
-       20,
-       1,
-       18,
-       4,
-       13,
-       6,
-       10,
-       15,
-       2,
-       17,
-       3,
-       19,
-       7,
-       16,
-       8,
-       11,
-       14,
-       9,
-       12,
-       5
-      ],
-      "target": 41,
-      "maxDarts": 3,
-      "finish": 2,
-      "bigFinish": true
-     },
-     {
-      "wedges": [
-       20,
-       1,
-       18,
-       4,
-       13,
-       6,
-       10,
-       15,
-       2,
-       17,
-       3,
-       19,
-       7,
-       16,
-       8,
-       11,
-       14,
-       9,
-       12,
-       5
-      ],
-      "target": 63,
-      "maxDarts": 3,
-      "finish": 2,
-      "bigFinish": true
-     },
-     {
-      "wedges": [
-       20,
-       1,
-       18,
-       4,
-       13,
-       6,
-       10,
-       15,
-       2,
-       17,
-       3,
-       19,
-       7,
-       16,
-       8,
-       11,
-       14,
-       9,
-       12,
-       5
-      ],
-      "target": 100,
-      "maxDarts": 3,
-      "finish": 2,
-      "bigFinish": true
-     },
-     {
-      "wedges": [
-       18,
-       6,
-       4,
-       13,
-       15,
-       1,
-       19,
-       16,
-       14,
-       5,
-       9,
-       8,
-       11,
-       7,
-       3,
-       17,
-       20,
-       2,
-       12,
-       10
-      ],
-      "target": 104,
-      "maxDarts": 3,
-      "finish": 2,
-      "bigFinish": true
-     },
-     {
-      "wedges": [
-       7,
-       11,
-       2,
-       9,
-       17,
-       15,
-       19,
-       6,
-       5,
-       12,
-       14,
-       3,
-       4,
-       20,
-       13,
-       1,
-       10,
-       8,
-       16,
-       18
-      ],
-      "target": 111,
-      "maxDarts": 3,
-      "finish": 2,
-      "bigFinish": true
-     }
-    ],
-    "speedPar": 1,
-    "puzzleScoreRev": 3,
-    "depthRev": 3
-   },
-   "log": {
-    "actions": [
-     {
-      "t": 641,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.376
-       }
-      }
-     },
-     {
-      "t": 1058,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.175,
-        "y": 0.873
-       }
-      }
-     },
-     {
-      "t": 1596,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.319,
-        "y": 0.634
-       }
-      }
-     },
-     {
-      "t": 2039,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.825,
-        "y": 0.873
-       }
-      }
-     },
-     {
-      "t": 2592,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.743,
-        "y": 0.949
-       }
-      }
-     },
-     {
-      "t": 4400,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.376
-       }
-      }
-     },
-     {
-      "t": 4825,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.825,
-        "y": 0.873
-       }
-      }
-     },
-     {
-      "t": 5380,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.612,
-        "y": 0.379
-       }
-      }
-     },
-     {
-      "t": 5807,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.825,
-        "y": 0.873
-       }
-      }
-     },
-     {
-      "t": 6376,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.743,
-        "y": 0.949
-       }
-      }
-     },
-     {
-      "t": 8187,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.376
-       }
-      }
-     },
-     {
-      "t": 8607,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.873
-       }
-      }
-     },
-     {
-      "t": 9177,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.825,
-        "y": 0.873
-       }
-      }
-     },
-     {
-      "t": 9758,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.743,
-        "y": 0.949
-       }
-      }
-     },
-     {
-      "t": 11570,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.376
-       }
-      }
-     },
-     {
-      "t": 11990,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.825,
-        "y": 0.873
-       }
-      }
-     },
-     {
-      "t": 12509,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.514
-       }
-      }
-     },
-     {
-      "t": 12942,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.743,
-        "y": 0.873
-       }
-      }
-     },
-     {
-      "t": 13511,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.743,
-        "y": 0.949
-       }
-      }
-     },
-     {
-      "t": 15319,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.761,
-        "y": 0.456
-       }
-      }
-     },
-     {
-      "t": 15740,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.825,
-        "y": 0.873
-       }
-      }
-     },
-     {
-      "t": 16275,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.268,
-        "y": 0.607
-       }
-      }
-     },
-     {
-      "t": 16706,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.825,
-        "y": 0.873
-       }
-      }
-     },
-     {
-      "t": 17259,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.743,
-        "y": 0.949
-       }
-      }
-     }
-    ],
-    "w": 382,
-    "h": 738,
-    "verdicts": [],
-    "layout": 3,
-    "joystick": false,
-    "presentation": "oct25-number-depth",
-    "numberDemoRev": 1
-   },
-   "answer": "0:1,12:3|0:3,1:3|0:2,0:3|0:3,20:2|4:3,13:3\u001etl1:[[0,0,0,\"||||\"],[3917,0,4,\"0:1,12:3\"],[3800,9,3,\"0:3,1:3\"],[3400,17,2,\"0:2,0:3\"],[3710,25,1,\"0:3,20:2\"],[3790,34,0,\"4:3,13:3\"],[0,0,0,\"||||\"],[0,0,4,\"0:1,12:3\"],[0,9,3,\"0:3,1:3\"],[0,17,2,\"0:2,0:3\"],[0,25,1,\"0:3,20:2\"],[0,34,0,\"4:3,13:3\"]]",
-   "msRemaining": 71360,
-   "extra": {},
-   "score": 200,
-   "isCorrect": true
-  },
-  "numline": {
-   "game": "numline",
-   "puzzle": {
-    "type": "numline",
-    "numlineRev": 2,
-    "timeLimitMs": 90000,
-    "stages": [
-     {
-      "lo": 0,
-      "hi": 1,
-      "items": [
-       "4/5",
-       "7/9",
-       "22%",
-       "53%",
-       "1/10"
-      ]
-     },
-     {
-      "lo": 0,
-      "hi": 100,
-      "items": [
-       "2² + 2",
-       "90% of 60",
-       "9 × 7 + 12",
-       "9²",
-       "5² + 8"
-      ]
-     },
-     {
-      "lo": 0,
-      "hi": 1000,
-      "items": [
-       "6³",
-       "1,000 ÷ 13 + 600",
-       "5³",
-       "100√79",
-       "100√17"
-      ]
-     }
-    ],
-    "speedPar": 1,
-    "puzzleScoreRev": 3,
-    "depthRev": 3
-   },
-   "log": {
-    "actions": [
-     {
-      "t": 642,
-      "action": "drag",
-      "args": {
-       "from": {
-        "x": 0.847,
-        "y": 0.436
-       },
-       "to": {
-        "x": 0.753,
-        "y": 0.436
-       },
-       "ms": 370,
-       "path": [
-        [
-         0.816,
-         0.436,
-         77
-        ],
-        [
-         0.8,
-         0.436,
-         127
-        ],
-        [
-         0.784,
-         0.436,
-         177
-        ],
-        [
-         0.769,
-         0.436,
-         227
-        ],
-        [
-         0.753,
-         0.436,
-         277
-        ]
-       ]
-      }
-     },
-     {
-      "t": 1222,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.961
-       }
-      }
-     },
-     {
-      "t": 1587,
-      "action": "drag",
-      "args": {
-       "from": {
-        "x": 0.64,
-        "y": 0.436
-       },
-       "to": {
-        "x": 0.734,
-        "y": 0.436
-       },
-       "ms": 341,
-       "path": [
-        [
-         0.671,
-         0.436,
-         65
-        ],
-        [
-         0.687,
-         0.436,
-         115
-        ],
-        [
-         0.703,
-         0.436,
-         165
-        ],
-        [
-         0.718,
-         0.436,
-         215
-        ],
-        [
-         0.734,
-         0.436,
-         248
-        ]
-       ]
-      }
-     },
-     {
-      "t": 2138,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.961
-       }
-      }
-     },
-     {
-      "t": 2505,
-      "action": "drag",
-      "args": {
-       "from": {
-        "x": 0.358,
-        "y": 0.436
-       },
-       "to": {
-        "x": 0.264,
-        "y": 0.436
-       },
-       "ms": 372,
-       "path": [
-        [
-         0.343,
-         0.436,
-         47
-        ],
-        [
-         0.327,
-         0.436,
-         97
-        ],
-        [
-         0.311,
-         0.436,
-         147
-        ],
-        [
-         0.295,
-         0.436,
-         197
-        ],
-        [
-         0.28,
-         0.436,
-         247
-        ],
-        [
-         0.264,
-         0.436,
-         280
-        ]
-       ]
-      }
-     },
-     {
-      "t": 3089,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.961
-       }
-      }
-     },
-     {
-      "t": 3454,
-      "action": "drag",
-      "args": {
-       "from": {
-        "x": 0.431,
-        "y": 0.436
-       },
-       "to": {
-        "x": 0.525,
-        "y": 0.436
-       },
-       "ms": 357,
-       "path": [
-        [
-         0.462,
-         0.436,
-         64
-        ],
-        [
-         0.478,
-         0.436,
-         115
-        ],
-        [
-         0.494,
-         0.436,
-         164
-        ],
-        [
-         0.51,
-         0.436,
-         214
-        ],
-        [
-         0.525,
-         0.436,
-         265
-        ]
-       ]
-      }
-     },
-     {
-      "t": 4023,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.961
-       }
-      }
-     },
-     {
-      "t": 4387,
-      "action": "drag",
-      "args": {
-       "from": {
-        "x": 0.257,
-        "y": 0.436
-       },
-       "to": {
-        "x": 0.163,
-        "y": 0.436
-       },
-       "ms": 341,
-       "path": [
-        [
-         0.226,
-         0.436,
-         65
-        ],
-        [
-         0.21,
-         0.436,
-         115
-        ],
-        [
-         0.194,
-         0.436,
-         165
-        ],
-        [
-         0.179,
-         0.436,
-         215
-        ],
-        [
-         0.163,
-         0.436,
-         248
-        ]
-       ]
-      }
-     },
-     {
-      "t": 4938,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.961
-       }
-      }
-     },
-     {
-      "t": 6204,
-      "action": "drag",
-      "args": {
-       "from": {
-        "x": 0.035,
-        "y": 0.436
-       },
-       "to": {
-        "x": 0.129,
-        "y": 0.436
-       },
-       "ms": 373,
-       "path": [
-        [
-         0.066,
-         0.436,
-         70
-        ],
-        [
-         0.082,
-         0.436,
-         131
-        ],
-        [
-         0.098,
-         0.436,
-         183
-        ],
-        [
-         0.113,
-         0.436,
-         231
-        ],
-        [
-         0.129,
-         0.436,
-         281
-        ]
-       ]
-      }
-     },
-     {
-      "t": 6788,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.961
-       }
-      }
-     },
-     {
-      "t": 7154,
-      "action": "drag",
-      "args": {
-       "from": {
-        "x": 0.628,
-        "y": 0.436
-       },
-       "to": {
-        "x": 0.534,
-        "y": 0.436
-       },
-       "ms": 343,
-       "path": [
-        [
-         0.597,
-         0.436,
-         66
-        ],
-        [
-         0.581,
-         0.436,
-         114
-        ],
-        [
-         0.565,
-         0.436,
-         164
-        ],
-        [
-         0.549,
-         0.436,
-         214
-        ],
-        [
-         0.534,
-         0.436,
-         249
-        ]
-       ]
-      }
-     },
-     {
-      "t": 7721,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.961
-       }
-      }
-     },
-     {
-      "t": 8076,
-      "action": "drag",
-      "args": {
-       "from": {
-        "x": 0.616,
-        "y": 0.436
-       },
-       "to": {
-        "x": 0.711,
-        "y": 0.436
-       },
-       "ms": 351,
-       "path": [
-        [
-         0.648,
-         0.436,
-         76
-        ],
-        [
-         0.664,
-         0.436,
-         126
-        ],
-        [
-         0.679,
-         0.436,
-         176
-        ],
-        [
-         0.695,
-         0.436,
-         226
-        ],
-        [
-         0.711,
-         0.436,
-         259
-        ]
-       ]
-      }
-     },
-     {
-      "t": 8638,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.961
-       }
-      }
-     },
-     {
-      "t": 9004,
-      "action": "drag",
-      "args": {
-       "from": {
-        "x": 0.856,
-        "y": 0.436
-       },
-       "to": {
-        "x": 0.761,
-        "y": 0.436
-       },
-       "ms": 361,
-       "path": [
-        [
-         0.824,
-         0.436,
-         67
-        ],
-        [
-         0.808,
-         0.436,
-         114
-        ],
-        [
-         0.793,
-         0.436,
-         164
-        ],
-        [
-         0.777,
-         0.436,
-         214
-        ],
-        [
-         0.761,
-         0.436,
-         263
-        ]
-       ]
-      }
-     },
-     {
-      "t": 9571,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.961
-       }
-      }
-     },
-     {
-      "t": 9928,
-      "action": "drag",
-      "args": {
-       "from": {
-        "x": 0.262,
-        "y": 0.436
-       },
-       "to": {
-        "x": 0.357,
-        "y": 0.436
-       },
-       "ms": 370,
-       "path": [
-        [
-         0.278,
-         0.436,
-         43
-        ],
-        [
-         0.294,
-         0.436,
-         90
-        ],
-        [
-         0.31,
-         0.436,
-         141
-        ],
-        [
-         0.325,
-         0.436,
-         190
-        ],
-        [
-         0.341,
-         0.436,
-         240
-        ],
-        [
-         0.357,
-         0.436,
-         274
-        ]
-       ]
-      }
-     },
-     {
-      "t": 10505,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.961
-       }
-      }
-     },
-     {
-      "t": 11770,
-      "action": "drag",
-      "args": {
-       "from": {
-        "x": 0.355,
-        "y": 0.436
-       },
-       "to": {
-        "x": 0.261,
-        "y": 0.436
-       },
-       "ms": 339,
-       "path": [
-        [
-         0.323,
-         0.436,
-         65
-        ],
-        [
-         0.308,
-         0.436,
-         115
-        ],
-        [
-         0.292,
-         0.436,
-         165
-        ],
-        [
-         0.276,
-         0.436,
-         215
-        ],
-        [
-         0.261,
-         0.436,
-         248
-        ]
-       ]
-      }
-     },
-     {
-      "t": 12321,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.961
-       }
-      }
-     },
-     {
-      "t": 12687,
-      "action": "drag",
-      "args": {
-       "from": {
-        "x": 0.555,
-        "y": 0.436
-       },
-       "to": {
-        "x": 0.649,
-        "y": 0.436
-       },
-       "ms": 340,
-       "path": [
-        [
-         0.586,
-         0.436,
-         64
-        ],
-        [
-         0.602,
-         0.436,
-         114
-        ],
-        [
-         0.618,
-         0.436,
-         165
-        ],
-        [
-         0.633,
-         0.436,
-         214
-        ],
-        [
-         0.649,
-         0.436,
-         248
-        ]
-       ]
-      }
-     },
-     {
-      "t": 13238,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.961
-       }
-      }
-     },
-     {
-      "t": 13604,
-      "action": "drag",
-      "args": {
-       "from": {
-        "x": 0.278,
-        "y": 0.436
-       },
-       "to": {
-        "x": 0.184,
-        "y": 0.436
-       },
-       "ms": 340,
-       "path": [
-        [
-         0.262,
-         0.436,
-         31
-        ],
-        [
-         0.247,
-         0.436,
-         81
-        ],
-        [
-         0.231,
-         0.436,
-         131
-        ],
-        [
-         0.215,
-         0.436,
-         181
-        ],
-        [
-         0.2,
-         0.436,
-         214
-        ],
-        [
-         0.184,
-         0.436,
-         247
-        ]
-       ]
-      }
-     },
-     {
-      "t": 14154,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.961
-       }
-      }
-     },
-     {
-      "t": 14519,
-      "action": "drag",
-      "args": {
-       "from": {
-        "x": 0.734,
-        "y": 0.436
-       },
-       "to": {
-        "x": 0.828,
-        "y": 0.436
-       },
-       "ms": 346,
-       "path": [
-        [
-         0.765,
-         0.436,
-         66
-        ],
-        [
-         0.781,
-         0.436,
-         116
-        ],
-        [
-         0.796,
-         0.436,
-         166
-        ],
-        [
-         0.812,
-         0.436,
-         216
-        ],
-        [
-         0.828,
-         0.436,
-         250
-        ]
-       ]
-      }
-     },
-     {
-      "t": 15071,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.961
-       }
-      }
-     },
-     {
-      "t": 15440,
-      "action": "drag",
-      "args": {
-       "from": {
-        "x": 0.52,
-        "y": 0.436
-       },
-       "to": {
-        "x": 0.426,
-        "y": 0.436
-       },
-       "ms": 338,
-       "path": [
-        [
-         0.489,
-         0.436,
-         61
-        ],
-        [
-         0.473,
-         0.436,
-         111
-        ],
-        [
-         0.457,
-         0.436,
-         161
-        ],
-        [
-         0.442,
-         0.436,
-         211
-        ],
-        [
-         0.426,
-         0.436,
-         245
-        ]
-       ]
-      }
-     },
-     {
-      "t": 15988,
-      "action": "tap",
-      "args": {
-       "at": {
-        "x": 0.5,
-        "y": 0.961
-       }
-      }
-     }
-    ],
-    "w": 382,
-    "h": 722,
-    "verdicts": [],
-    "layout": 3,
-    "frame": {
-     "attrs": {
-      "data-category": "number",
-      "data-puzzle-surface": "numline",
-      "data-puzzle-screen": "",
-      "data-puzzle-play": "",
-      "data-particle-shape": "disc"
-     }
-    },
-    "joystick": false,
-    "presentation": "oct14-number-tuning",
-    "numberDemoRev": 1
-   },
-   "answer": "8001,7776,2200,5297,1002,599,5403,7503,8096,3304,2165,6768,1251,8891,4122\u001etl1:[[0,0,0,\"\"],[2602,0,0,\"8000\"],[900,4,0,\",7778\"],[1000,9,0,\",2200\"],[900,14,0,\",5300\"],[900,19,0,\",1000\"],[1900,24,0,\",600\"],[900,28,0,\",5400\"],[900,33,0,\",7500\"],[900,38,0,\",8100\"],[1000,43,0,\",3300\"],[1800,48,0,\",2160\"],[900,53,0,\",6769\"],[912,58,0,\",1250\"],[888,63,0,\",8888\"],[1000,68,0,\",4123\"],[0,0,0,\"\"],[0,0,0,\"8001\"],[0,4,0,\",7776\"],[0,9,0,\",2200\"],[0,14,0,\",5297\"],[0,19,0,\",1002\"],[0,24,0,\",599\"],[0,28,0,\",5403\"],[0,33,0,\",7503\"],[0,38,0,\",8096\"],[0,43,0,\",3304\"],[0,48,0,\",2165\"],[0,53,0,\",6768\"],[0,58,0,\",1251\"],[0,63,0,\",8891\"],[0,68,0,\",4122\"]]",
-   "msRemaining": 72609,
    "extra": {},
```

### 4.04 · `scripts/number-overhaul-measure-numline-check.ts`

The former intended miss lands on the inclusive 3% full-credit boundary. Use a 4% miss. Keep the exact 3% boundary case and the separate ladder guard unchanged.

```diff
--- a/scripts/number-overhaul-measure-numline-check.ts
+++ b/scripts/number-overhaul-measure-numline-check.ts
@@ -228,3 +228,3 @@

-  // Ballpark: line 1 exact, line 2 every marker 3 % off, line 3 two placed.
+  // Ballpark: line 1 exact, line 2 every marker 4 % off, line 3 two placed.
   for (const [label, era] of [["live", false], ["numlineRev 1", true]] as const) {
@@ -233,3 +233,3 @@
     const truths = gradeNumlineItems(p.stages, p.values ?? [], encodeNumline(new Array(15).fill(0)), p.numlineRev).map((r) => r.truth);
-    const off = (t: number) => (t > 5000 ? t - 300 : t + 300);
+    const off = (t: number) => (t > 5000 ? t - 400 : t + 400);
     const answer = encodeNumline([...truths.slice(0, 5), ...truths.slice(5, 10).map(off), ...truths.slice(10, 12)]);
@@ -244,3 +244,3 @@
     const rows = [...host.querySelectorAll(".nl-reveal-row")];
-    ok(rows.length === 5 && rows.every((r) => /3\.0% off/.test(r.textContent ?? "")), `Ballpark ${label}: each number says how far off it was (${rows.map((r) => r.textContent).join(" | ")})`);
+    ok(rows.length === 5 && rows.every((r) => /4\.0% off/.test(r.textContent ?? "")), `Ballpark ${label}: each number says how far off it was (${rows.map((r) => r.textContent).join(" | ")})`);
     ok(/Average off/.test(host.textContent ?? "") && /Worst miss/.test(host.textContent ?? ""), `Ballpark ${label}: the average and the worst miss explain the score`);
```

### 4.05 · `scripts/overcharge-o3-check.ts`

Coral’s archived demo is a negative case for the current selector. Require its positive historical proof on the foundation and both current intro replay and visual checks.
- Strategy. Keep the Overcharge test configuration at 13. Only the live band and practice stamp follow 15. The other games continue to use their own configured revisions.
- Strategy. Compare 13 with the same seed under bubblePreOvercharge on 12. Only Coral Pop needs the additional historical pin.
- Strategy. Use the real selector and genuine bundled row. The existing demo constructor remains a negative eligibility probe for Coral.
- Strategy. This changes the meaning of the current-tree Coral assertions. Keep the historical positives as independently required tests at the immutable base. Without that paired decision leave these lines untouched and report both failures.

```diff
--- a/scripts/overcharge-o3-check.ts
+++ b/scripts/overcharge-o3-check.ts
@@ -37,3 +37,4 @@
 import { generatePuzzle } from "../src/lib/duel/generate.server";
-import { acceptIntroDemo, type IntroDemoRow } from "../src/lib/duel/introDemo.functions";
+import { acceptIntroDemo, pickIntroDemo, type IntroDemoRow } from "../src/lib/duel/introDemo.functions";
+import { bundledIntroDemo } from "../src/lib/duel/bundledDemos";
 import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
@@ -201,3 +202,5 @@
       const opts = level === "normal" ? undefined : { level };
-      const now = quiet(() => withSeededRandom(9600 + n, () => generatePuzzle(c.type, opts as never))) as unknown as Puzzle;
+      const now = quiet(() => withSeededRandom(9600 + n, () =>
+        generatePuzzle(c.type, opts as never, c.type === "bubble" ? { pins: ["strategyPreRedesign"] } : undefined)
+      )) as unknown as Puzzle;
       const before = quiet(() => withSeededRandom(9600 + n, () => withDealOptions({ pins: [c.pin] }, () => generatePuzzle(c.type, opts as never)))) as unknown as Puzzle;
@@ -210,4 +213,5 @@
   }
-  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === c.rev, `${T}: LIVE_BANDS lists ${c.field} ${c.rev}`);
-  ok(new RegExp(`${c.field}=${c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);
+  const liveRev = c.type === "bubble" ? 15 : c.rev;
+  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === liveRev, `${T}: LIVE_BANDS lists ${c.field} ${liveRev}`);
+  ok(new RegExp(`${c.field}=${liveRev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);

@@ -302,4 +306,16 @@
   const demo = (rev: number): IntroDemoRow => ({ game_type: c.type, seed: 1, puzzle: { ...p0, [c.field]: rev } as never, input_log: { run: "1|0||0|", ...(c.type === "orbit" ? { orbitBeltPeriodTicks: ORBIT_BELT_PERIOD_TICKS, orbitBeltRevision: ORBIT_BELT_REVISION } : {}) }, start_tick: 0, length_ticks: 600 });
-  ok(acceptIntroDemo(c.type, demo(c.before)) !== null, `${T}: a demo recorded on ${c.field} ${c.before} still plays`);
-  ok(acceptIntroDemo(c.type, demo(c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.rev} plays`);
+  if (c.type === "bubble") {
+    const current = bundledIntroDemo("bubble");
+    if (!current || current.puzzle.type !== "bubble") throw new Error("Missing Coral Pop intro");
+    ok(current.puzzle.bubbleRev === 15 && acceptIntroDemo("bubble", current) === current, "Coral Pop: current Normal recording accepted");
+    const before = acceptIntroDemo("bubble", demo(c.before));
+    const overcharge = acceptIntroDemo("bubble", demo(c.rev));
+    ok(c.before === 12 && before === null, "Coral Pop: rev 12 refused in the current intro");
+    ok(c.rev === 13 && overcharge === null, "Coral Pop: rev 13 refused in the current intro");
+    ok(pickIntroDemo("bubble", before, current) === current, "Coral Pop: rev 12 falls back to the current recording");
+    ok(pickIntroDemo("bubble", overcharge, current) === current, "Coral Pop: rev 13 falls back to the current recording");
+  } else {
+    ok(acceptIntroDemo(c.type, demo(c.before)) !== null, `${T}: a demo recorded on ${c.field} ${c.before} still plays`);
+    ok(acceptIntroDemo(c.type, demo(c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.rev} plays`);
+  }

```

### 4.06 · `scripts/room-practice-grade-check.ts`

Require active players only on both close paths. Test the actual waiting and submission paths separately. Keep all room versus practice grades.

```diff
--- a/scripts/room-practice-grade-check.ts
+++ b/scripts/room-practice-grade-check.ts
@@ -237,3 +237,12 @@
 src(/r\.round_number === round && roomPlayers\.some\(\(p\) => p\.player_slot === r\.player_slot && p\.status === "active" && !isKnockedOut\(knockout, p\.player_slot\)\)/.test(route), "the phone counts active players' answers only");
-src((server.match(/await activeAnsweredCount\(client,/g) ?? []).length === 2, "both server functions count active players' answers only");
+const close = server.slice(server.indexOf("const waitingOn = activePlayers(players, room.format_state);"), server.indexOf("const reason = puzzleCloseReason("));
+src(close.includes("const waitingOn = activePlayers(players, room.format_state);") &&
+  close.includes("const slots = await answeredSlots(client, room.id, round);") &&
+  close.includes("const answered = waitingOn.filter((p) => slots.has(p.player_slot)).length;") &&
+  server.includes("const reason = puzzleCloseReason(puzzle, elapsed, answered, waitingOn.length, missingAllAway);"),
+  "phase advance counts answers from active slots only");
+src(server.includes("const answered = await activeAnsweredCount(client, room.id, data.roundNumber, players, room.format_state);") &&
+  server.includes("const slots = await answeredSlots(client, roomId, round);") &&
+  server.includes("return activePlayers(players, formatState).filter((p) => slots.has(p.player_slot)).length;"),
+  "submission counts answers from active slots only");
 src(!/submissionCount/.test(server), "no server count of every answer row is left");
```

### 4.07 · `scripts/run-checks.ts`

Pattern requests a 900 s timeout for one browser proof. Review independently. No test or shard should be skipped.

```diff
--- a/scripts/run-checks.ts
+++ b/scripts/run-checks.ts
@@ -48,2 +48,3 @@
   "three-tilt-browser-check.ts": 900_000,
+  "pattern-redesign-gravity-browser-check.ts": 900_000,
   // 74 active games × ~10 s each in headless Chromium (4 viewports each), plus starting a dev server.
```

### 4.08 · `src/puzzles/balance.tsx`

Separate copy approval. Preserve the identity check, live status semantics, timing and geometry. Recheck both phone widths after any change.

```diff
--- a/src/puzzles/balance.tsx
+++ b/src/puzzles/balance.tsx
@@ -700,3 +700,3 @@
       {inFrame && forceNow && <div ref={counter} className="nr-score" data-outcome={finish ?? undefined} role="status">
-        <span>{finish === "loss" ? "Time’s up" : <>Scale {current + 1}/{total}{placeLimits && `　|　Hangs ${hangs[current] ?? 0}/${placeLimits[current]}`}</>}</span>
+        <span>{finish === "loss" ? "Time ran out" : <>Scale {current + 1}/{total}{placeLimits && `　|　Hangs ${hangs[current] ?? 0}/${placeLimits[current]}`}</>}</span>
         <strong>{!finish && nudgeShown && selected === null && !holding ? "Pick a weight first" : finish === "win" ? "Balanced" :
```

### 4.09 · `src/puzzles/checkout.tsx`

Separate copy approval. Preserve the identity check, live status semantics, timing and geometry. Recheck both phone widths after any change.

```diff
--- a/src/puzzles/checkout.tsx
+++ b/src/puzzles/checkout.tsx
@@ -1012,3 +1012,3 @@
         <div className="nr-score" data-outcome={finish ?? undefined} role="status">
-          <span>{finish ? (finish === "win" ? "Game shot" : "Time’s up") : <>Board {stage + 1}/{boardCount} | {current.exactDarts ? "Exactly " : ""}{remaining} {remaining === 1 ? "dart" : "darts"} | {rule}</>}</span>
+          <span>{finish ? (finish === "win" ? "Game shot" : "Time ran out") : <>Board {stage + 1}/{boardCount} | {current.exactDarts ? "Exactly " : ""}{remaining} {remaining === 1 ? "dart" : "darts"} | {rule}</>}</span>
           <strong>{finish === "win" ? `${boardCount}/${boardCount} out` : finish === "loss" ? `${left} left` : bustSeen ? "Bust" : done ? "Game shot" : left}</strong>
```

### 4.10 · `src/puzzles/clayShoot.tsx`

Separate copy approval. Preserve the identity check, live status semantics, timing and geometry. Recheck both phone widths after any change.

```diff
--- a/src/puzzles/clayShoot.tsx
+++ b/src/puzzles/clayShoot.tsx
@@ -607,3 +607,3 @@
               <span className="speed-verdict" role="status" data-miss={!hud.hits || undefined}>
-                {hud.hits === clayTotal && !hud.birdHits ? "Clean sweep" : "Time’s up"}
+                {hud.hits === clayTotal && !hud.birdHits ? "Clean sweep" : "Time ran out"}
               </span>
```

### 4.11 · `src/puzzles/kakuro.tsx`

Separate copy approval. Preserve the identity check, live status semantics, timing and geometry. Recheck both phone widths after any change.

```diff
--- a/src/puzzles/kakuro.tsx
+++ b/src/puzzles/kakuro.tsx
@@ -384,3 +384,3 @@
           <span>{filled}/{board.white.length} filled　|　{doneRuns}/{runs.length} runs</span>
-          <strong>{finish === "win" ? "Solved" : "Time’s up"}</strong>
+          <strong>{finish === "win" ? "Solved" : "Time ran out"}</strong>
         </> : focused ? <>
```

### 4.12 · `src/puzzles/numberPyramid.tsx`

Separate copy approval. Preserve the identity check, live status semantics, timing and geometry. Recheck both phone widths after any change.

```diff
--- a/src/puzzles/numberPyramid.tsx
+++ b/src/puzzles/numberPyramid.tsx
@@ -582,3 +582,3 @@
         <StageProgress stage={stage} total={pyramidCount} quiet={stage > 0 && !!data.pyramids[stage - 1] && !npComplete(data.pyramids[stage - 1]!.givens, data.pyramids[stage - 1]!.tray, allPlacements[stage - 1] ?? {}, data.pyramids[stage - 1]!.rows) || NUMBER_STAGE_MOMENT_SOUND} />
-        <div className="nr-counter" data-outcome={finish ?? undefined} role="status">{finish ? (finish === "win" ? "Capstone" : "Time’s up") : label}　|　{finish ? `${golds}/${triples} gold seams` : complete ? "Built" : decoyAt !== null && xCells.has(decoyAt) ? "Decoy +1" : toGo ? `${toGo} to go` : "Check cracks"}</div>
+        <div className="nr-counter" data-outcome={finish ?? undefined} role="status">{finish ? (finish === "win" ? "Capstone" : "Time ran out") : label}　|　{finish ? `${golds}/${triples} gold seams` : complete ? "Built" : decoyAt !== null && xCells.has(decoyAt) ? "Decoy +1" : toGo ? `${toGo} to go` : "Check cracks"}</div>
         <div ref={arenaRef} data-game-arena="board" className="flex min-h-0 w-full flex-1 flex-col items-center justify-center" style={{ gap: gy + (finish ? 0 : shelf) }}>
```

### 4.13 · `src/puzzles/numlineRuler.tsx`

Separate copy approval. Preserve the identity check, live status semantics, timing and geometry. Recheck both phone widths after any change.

```diff
--- a/src/puzzles/numlineRuler.tsx
+++ b/src/puzzles/numlineRuler.tsx
@@ -329,3 +329,3 @@
       <div className="nr-score" data-numline-item data-outcome={finish ?? undefined} role="status">
-        {finish && <b>{finish === "win" ? "Line complete" : "Time’s up"} · </b>}
+        {finish && <b>{finish === "win" ? "Line complete" : "Time ran out"} · </b>}
         {dropped ? <span>{within}/{placedHere.length || NUMLINE_ITEMS} within {Math.round(bands.full * 100)}%</span> : <strong style={{ fontSize: item.length > 7 ? Math.min(44, Math.floor(W / (0.72 * item.length))) : undefined }}>{item}</strong>}
```

### 4.14 · `src/puzzles/targetNumber.tsx`

Separate copy approval. Preserve the identity check, live status semantics, timing and geometry. Recheck both phone widths after any change.

```diff
--- a/src/puzzles/targetNumber.tsx
+++ b/src/puzzles/targetNumber.tsx
@@ -650,3 +650,3 @@
         <span>{finish ? finishText() : <>Moves {steps.length}{par !== null && <>　|　Par {par}</>}</>}</span>
-        <strong>{finish ? (finish === "win" ? "Exact" : "Time’s up") :
+        <strong>{finish ? (finish === "win" ? "Exact" : "Time ran out") :
           closest === null || away === null || !steps.length ? "\u00a0" :
```

### 4.15 · `src/puzzles/tenDrop.tsx`

Separate copy approval. Preserve the identity check, live status semantics, timing and geometry. Recheck both phone widths after any change.

```diff
--- a/src/puzzles/tenDrop.tsx
+++ b/src/puzzles/tenDrop.tsx
@@ -468,3 +468,3 @@
         <span className="speed-verdict" role="status" data-miss="">
-          {hud.target > hud.total ? `${hud.target - hud.total} short` : "Time’s up"}
+          {hud.target > hud.total ? `${hud.target - hud.total} short` : "Time ran out"}
         </span>
```

### 4.16 · `src/puzzles/whack.tsx`

Separate copy approval. Preserve the identity check, live status semantics, timing and geometry. Recheck both phone widths after any change.

```diff
--- a/src/puzzles/whack.tsx
+++ b/src/puzzles/whack.tsx
@@ -424,3 +424,3 @@
             <div className={`bonk-lawn-banner ${whackGame.score(state.current) >= END_OF_RUN_FX_SCORE ? "is-gold" : "is-red"}`} role="status">
-              {whackGame.score(state.current) >= END_OF_RUN_FX_SCORE ? "Crowned" : state.current.bombs ? "Ouch!" : "Time’s up"}
+              {whackGame.score(state.current) >= END_OF_RUN_FX_SCORE ? "Crowned" : state.current.bombs ? "Ouch!" : "Time ran out"}
             </div>
```


### 4.17 · `scripts/logic-1-steps-check.ts`

Classic Sudoku scope only. Keep the wide Flood five-point requirement live. The optional pre-wide scope below is a separate decision. The last two lines switch the test to historical Flood. Do not accept those lines alone. Retain a separate identical live ladder run without this switch, even if balancing is deferred.

```diff
--- a/scripts/logic-1-steps-check.ts
+++ b/scripts/logic-1-steps-check.ts
@@ -16,4 +16,10 @@
 import type { PuzzleType } from "../src/lib/duel/types";
 import { average, bestTenth, finishRate, LOGIC_1_GAMES, runsFor, TUNE_LEVELS } from "./logic-1-tune";
+// Written for Box Six's classic board before the redesign's Killer Sudoku (sudokuRev 2, 14 Dec 2026; proved by
+// killer-sudoku-check): new deals are pinned to it. Changed with Joe's approval, 15 Dec 2026.
+import { pinPreKiller } from "../src/lib/duel/killerSudoku";
+pinPreKiller(true);
+import { pinFloodPreWide } from "../src/lib/duel/floodWide";
+pinFloodPreWide(true);

 export const SEEDS = 20;
```

### 4.18 · `src/components/puzzles/wordInput.ts`

Production eligibility decision. A retained Kakuro example passes the current filter but misplays the recorded first tap. Require the existing redesigned presentation marker for future Kakuro recordings too. This makes the obsolete example fall back to the still. Keep the archived log unchanged, require a newly recorded successful browser submission and rerun the save path. Never relabel the old log. No current fixture replacement is proposed without that recording.

```diff
--- a/src/components/puzzles/wordInput.ts
+++ b/src/components/puzzles/wordInput.ts
@@ -81,5 +81,5 @@
  * this presentation (scripts/number-demos-record.ts); older saved demos stop until recorded on it.
  */
-export const NUMBER_REDESIGN_DEMOS = new Set(["target", "numline", "numpyramid", "balance", "checkout"]);
+export const NUMBER_REDESIGN_DEMOS = new Set(["target", "numline", "numpyramid", "balance", "checkout", "kakuro"]);
 export const NUMBER_REDESIGN_PRESENTATION = "dec14-number-redesign";
 export const NUMBER_DEPTH_DEMOS = new Set(["target", "checkout"]);
```

## 5. Runtime issues and unexplained failures

**Investigation ledger.** See [the findings and disposition](consolidated-decision-summary.md) before reviewing the verbatim holds below. A passing source-helper comparison isolates a dependency. It does not make the unchanged integration check pass.

| Evidence | Required disposition |
|---|---|
| Historical Number example filter rejects five recordings. The phone refuses five obsolete presentations. The sixth, Kakuro, passes the filter but fails playback. See 4.18. | Keep the originals. Confirm still fallback or obtain current recordings on the shared intro frame before treating the five as covered. |
| The approved helpers passed on the complete runtime. Old Labyrinth player omits gate times. Exact Hard seed 41 submits only one target. Pull! player cannot prove the current quick-credit curve. Spacewalk’s historical player misses the current target. | Compare the source helper proposals in group 2. Keep historical inputs. Require both generations after approval. |
| Four Action examples and shared scoring | All six historical demos replay at their own stamps. Four no longer pass eligibility. The shared standard has 97 failures including mixed card revisions. Require independent current and historical adapters and demonstrations. |
| Pattern demo suites and the shared intro path | The old seven and four replacements matched on their own stamps. The seven current rows survived isolated PostgreSQL save and readback. Do not replace a rejected demo with an empty success. |
| Ballpark 91% Easy versus 92% Normal, three Killer Sudoku comparisons and wide Flood’s one-point gap, reproduced on the integrated runtime | Keep the ladder guard. Balancing remains deferred and the failure must be accounted for before interpreting a suite result. |
| Brief shared Captain overlap on a perfect reveal and intro whitespace | Retain the approved board geometry. Shared reveal work is deferred. The phone comparisons cover gameplay and cannot certify a new results design. |
| Action historical copy, old score expressions and adapter boundaries below | Reproduce using the recorded stamp. No safe mechanical rewrite has been identified. Keep thresholds and immutable inputs. |
| Shared registry and Retro writers | Both independent bank files reproduced byte for byte in scratch space. Never run a writer against the dispatcher. Static names and order passed. Run every appended replay after approval. |
| Logic integrated | The 135 era switches, ordered suffix and room digests are reconciled. Keep wide Flood balancing and the suspended-room device probe open. |

### Action lines under investigation

Existing text is retained verbatim. The former line 546 finding was resolved. Moon Climb’s conditional note is covered by 2.79. Entries superseded by a precise proposal above are omitted.


`scripts/flip-rev11-check.ts` line 143

```ts
  ok(hasScorePart(score, "Perfect landings", 60) && score.includes("12 for each landing") && hasScorePart(score, "Double flips", 20) && hasScorePart(score, "Flow streak", 20) && score.endsWith("Total 200."), `the help states every feature and the 200: ${score}`);
```

`scripts/flip-rev11-check.ts` line 146

```ts
  ok(/PERFECT/.test(all) && /flow streak/i.test(all) && /clean jump is a flip that lands with no crash on the way/.test(all) && /only a guide, a good line/.test(all) && /10 s/.test(all), "the help explains the PERFECT landing, the flow streak, clean jumps, the faint trails and the 10 s");
```

`scripts/flip-x200-check.ts` line 309

```ts
  ok(intro.some((l) => /sweet spot/i.test(`${l.action} ${l.detail}`)), "the intro names the sweet spots");
```

`scripts/flip-x200-check.ts` line 312

```ts
    ok(new RegExp(word, "i").test(all), `the help explains ${word}`);
```

`scripts/flip-x200-check.ts` line 320

```ts
  ok(/ Total 200\.$/.test(help.score) && /landing on one of the \d+ sweet spots/.test(help.score) && !/rising scale/.test(help.score), `"?" score help: ${help.score}`);
```

`scripts/swing-dark-check.ts` line 569

```ts
  ok(/Platform runs are in deep shade/.test(text) && /lost in the canopy’s shade, vines and all/.test(text) && /Land on a platform to light the next part/.test(text) && /Vines in the shade can’t be grabbed/.test(text), "the help explains the dark ledge runs (the jungle's deep shade)");
```

`scripts/swing-slide-check.ts` line 526

```ts
  ok(!/Gems/.test(text) && !/stars/i.test(text) && /Speed gates/.test(text) && /Par times/.test(text) && /Platform runs are in deep shade/.test(text) && /swinging ones included/.test(text), "no gems or stars; gates, pars and the dark (swinging vines included) kept");
```


`scripts/skyline-rev12-check.ts` line 230

```ts
  ok(help.includes("45 floors") && help.includes("24 perfect drops") && help.includes("5 in a row") && help.includes("of the 5 gold blocks") && !help.includes("61"), `the "?" help says 45, 24, 5 and 2 (${help.slice(0, 160)}…)`);
```

`scripts/arcade-standard-check.ts` line 98

```ts
  { type: "flip", field: "flipRev", rev: 13, batch: "C" },
```

`scripts/arcade-standard-check.ts` line 112

```ts
  { type: "swing", field: "swingRev", rev: 19, batch: "D" }, // swingRev 19 (23 Nov 2026): the ladder; swingRev 18 (15 Nov 2026): rev 17 on a 14 px body; swingRev 17 (3 Nov 2026): sliding hooks and the clean-swing streak; course 110 + pars 40 + gates 10 + streak 40
```

`scripts/arcade-standard-check.ts` line 230

```ts
  ok(!r || (r.field === e.field && r.rev === e.rev), `${e.type}: the roster's ${r?.field} ${r?.rev} is the entry's ${e.field} ${e.rev}`);
```

`scripts/arcade-standard-check.ts` line 251

```ts
    ok(e.spec.field === e.field && e.spec.rev === e.rev, `${t}: the sim's spec is ${e.spec.field} ${e.spec.rev}, the entry ${e.field} ${e.rev}`);
```

`scripts/arcade-standard-check.ts` line 257

```ts
  ok(dealt === e.rev, `${t}: rooms deal ${e.field} ${e.rev} (got ${String(dealt)})`);
```

`scripts/arcade-standard-check.ts` line 259

```ts
  ok(live?.field === e.field && live.rev === e.rev, `${t}: LIVE_BANDS lists ${e.field} ${e.rev} (has ${live?.field} ${live?.rev})`);
```

`scripts/arcade-standard/flip.ts` line 38

```ts
  rev: FLIP_REV_GRACE,
```

`scripts/arcade-standard/flip.ts` line 39

```ts
  before: FLIP_REV_DEAL,
```

`scripts/arcade-standard/flip.ts` line 41

```ts
  spec: FLIP_V13,
```

`scripts/arcade-standard/swing.ts` line 47

```ts
  rev: SWING_REV_LADDER, // Changed with Joe's approval, 26 Nov 2026 (swingRev 19)
```

`scripts/arcade-standard/swing.ts` line 48

```ts
  before: SWING_REV_BIG, // Changed with Joe's approval, 26 Nov 2026 (swingRev 18 before it)
```
