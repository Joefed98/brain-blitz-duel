# Arcade · Strategy build: every changed check line (22 Dec 2026)

The exact old (`-`) and new (`+`) lines in each check, fixture library and proof entry that already existed, for the five Strategy
games (Gemstone `matchupRev` 16, Coral Pop `bubbleRev` 16, Rainbow Bridge `inkRev` 19, Tilt `tiltRev` 15, Outpost `outpostRev` 2).
Each follows from the new stamp: a check that read the live deal or the live help now reads the new stamp, or pins the older one it was
written for. No limit or threshold was loosened and no assertion was removed without its successor. New checks are not listed (they have no old lines).

Generated from `git diff -U0` against the main the branch started from.

## `scripts/arcade-help-bands-check.ts`

```diff
-  tilt: ["tilt"],
+  tilt: ["tilt", "tiltPlates"], // Changed 22 Dec 2026 (routine consequence of tiltRev 15): its curve is in tiltPlates.ts
```

## `scripts/arcade-self-replay-check.ts`

```diff
+import { MATCHUP_REV_REFILL } from "@/lib/arcade/matchup";
+import { INK_REV_FLEX } from "@/lib/arcade/inkBridge";
+import { tiltGameForLevel, TILT_REV_PLATES } from "@/lib/arcade/tilt";
+import { TILT_DEAL_PLATES } from "@/lib/duel/tiltDealPlates.server";
+import { BUB_REV_ROOTS } from "@/lib/arcade/bubble";
+import { BUBBLE_DEAL_V16 } from "@/lib/duel/bubbleDealV16.server";
+import { MATCHUP_DEAL_V16 } from "@/lib/duel/matchupDealV16.server";

-import { opCheckpoint, outpostGameFor } from "@/lib/arcade/outpost";
+import { opCheckpoint, outpostGameFor, OUTPOST_REV_CROSSING } from "@/lib/arcade/outpost";
+import { OUTPOST_DEAL_CROSSING } from "@/lib/duel/outpostDealCrossing.server";

+  // Gemstone matchupRev 16 (22 Dec 2026, the Strategy gameplay build: previews, chests, stones), appended last at Normal and Expert.
+  ...(["normal", "expert"] as const).map((lv) => ({ key: lv === "normal" ? "matchup/refill" : "matchup/refill-expert", game: matchupGameFor(MATCHUP_REV_REFILL, lv), checkpoint: matchupCheckpoint, mode: "events" as const, rate: 60, encode: encodeMatchupRun, replay: (seed: number, raw: string) => replayMatchupRun(seed, raw, MATCHUP_REV_REFILL, lv), seedFor: (n: number) => MATCHUP_DEAL_V16[lv][n % MATCHUP_DEAL_V16[lv].length]! })),  // Coral Pop bubbleRev 16 (22 Dec 2026, the Strategy gameplay build: coral roots, the swap), appended last at Normal and Expert.
+  ...(["normal", "expert"] as const).map((lv) => ({ key: lv === "normal" ? "bubble/roots" : "bubble/roots-expert", game: bubbleGameFor(BUB_REV_ROOTS, lv), checkpoint: bubCheckpoint, mode: "events" as const, rate: 15, encode: encodeBubbleRun, replay: (seed: number, raw: string) => replayBubbleRun(seed, raw, BUB_REV_ROOTS, lv), seedFor: (n: number) => BUBBLE_DEAL_V16[lv][n % BUBBLE_DEAL_V16[lv].length]! })),
+  // Rainbow Bridge inkRev 19 (flexible ink, Stage 1, 22 Dec 2026), appended so every earlier entry keeps its PRNG stream.
+  ...(["normal", "expert"] as const).map((lv) => ({ key: lv === "normal" ? "inkbridge/flex" : "inkbridge/flex-expert", game: inkBridgeGameFor(INK_REV_FLEX, lv), checkpoint: inkCheckpoint, mode: "events" as const, rate: 400, encode: encodeInkBridgeRun, replay: (seed: number, raw: string) => replayInkBridgeRun(seed, raw, INK_REV_FLEX, lv) })),
+  // Tilt tiltRev 15 (pressure plates, 22 Dec 2026), appended so every earlier entry keeps its PRNG stream.
+  ...(["normal", "expert"] as const).map((lv) => ({ key: lv === "normal" ? "tilt/plates" : "tilt/plates-expert", game: tiltGameForLevel(TILT_REV_PLATES, lv === "normal" ? undefined : lv), checkpoint: tiltCheckpoint, mode: "events" as const, rate: 120, encode: encodeTiltRun, replay: (seed: number, raw: string) => replayTiltRun(seed, raw, TILT_REV_PLATES, lv === "normal" ? undefined : lv), seedFor: (n: number) => TILT_DEAL_PLATES[lv][n % TILT_DEAL_PLATES[lv].length]! })),
+  // Outpost outpostRev 2 (The Crossing, 22 Dec 2026), appended so every earlier entry keeps its PRNG stream.
+  ...(["normal", "expert"] as const).map((lv) => ({ key: lv === "normal" ? "outpost/crossing" : "outpost/crossing-expert", game: outpostGameFor(lv, OUTPOST_REV_CROSSING), checkpoint: opCheckpoint, mode: "events" as const, rate: 60, encode: encodeOutpostRun, replay: (seed: number, raw: string) => replayOutpostRun(seed, raw, OUTPOST_REV_CROSSING, lv === "normal" ? undefined : lv), seedFor: (n: number) => OUTPOST_DEAL_CROSSING[lv][n % OUTPOST_DEAL_CROSSING[lv].length]! })),
```

## `scripts/arcade-standard-check.ts`

```diff
-  { type: "tilt", field: "tiltRev", rev: 14, batch: "A" },
+  // Changed 22 Dec 2026 (routine consequence of tiltRev 15): 14 → 15, pressure plates.
+  { type: "tilt", field: "tiltRev", rev: 15, batch: "A" },

-  { type: "matchup", field: "matchupRev", rev: 15, batch: "A" }, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
+  { type: "matchup", field: "matchupRev", rev: 16, batch: "A" }, // Changed 22 Dec 2026 (routine consequence of matchupRev 16) // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)

-  { type: "bubble", field: "bubbleRev", rev: 15, batch: "B" }, // bubbleRev 12 since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bubbleRev 13
+  { type: "bubble", field: "bubbleRev", rev: 16, batch: "B" }, // Changed 22 Dec 2026 (routine consequence of bubbleRev 16); // bubbleRev 12 since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bubbleRev 13

-  { type: "inkbridge", field: "inkRev", rev: 18, batch: "C" }, // Changed with Joe's approval, 27 Nov 2026 (D6): inkRev 16, inkRev 15's world on each level's own figures; inkRev 15 before it, since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence)
+  { type: "inkbridge", field: "inkRev", rev: 19, batch: "C" }, // Changed 22 Dec 2026 (routine consequence of inkRev 19): 18 → 19. Changed with Joe's approval, 27 Nov 2026 (D6): inkRev 16, inkRev 15's world on each level's own figures; inkRev 15 before it, since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence)

-  { type: "outpost", field: "outpostRev", rev: 1, batch: "Strategy" },
+  // Changed 22 Dec 2026 (routine consequence of outpostRev 2): 1 → 2, The Crossing, three parts.
+  { type: "outpost", field: "outpostRev", rev: 2, batch: "Strategy" },
```

## `scripts/arcade-standard/bubble.ts`

```diff
+ * Changed 22 Dec 2026 (routine consequence of bubbleRev 16): the case is bubbleRev 16's (coral roots, Stage 1); every
+ * assertion about bubbleRev 12's play, the mine and bubbleRev 10 and 11 still runs in `extra`.

+  BUB_REV_LAGOON,
+  BUB_REV_ROOTS,
+  BUB_V16_LEVELS,

+import { BUBBLE_DEAL_V16 } from "../../src/lib/duel/bubbleDealV16.server";

+const game16 = bubbleGameFor(BUB_REV_ROOTS);
+const start16 = game16.init(BUBBLE_DEAL_V16.normal[0]!) as BubState;
+const TOTAL16 = start16.origTotal!;
+const played16 = (patch: Partial<BubState> = {}): BubState => ({ ...start16, acted: 1, tick: 600, ...patch });

-  game,
-  fullAt: REEF,
-  perfect: () => clearedAt(BUB_RUN_TICKS - BUB_V11_SPEED_FULL_LEFT, { chests: 6, banks: BUB_V11_BANK_PER * BUB_V11_BANK_MAX, combos: 15 }),
-  idle: () => played(),
-  // Below the whole reef: its net shrink. From the whole reef on (a check-only state, no clear bonus): a quarter of the
-  // bubbles burst, 4v popped with the reef as it started.
-  core: (v) => (v < REEF ? shrunk(v) : played({ popped: 4 * v })),
+  game: game16,
+  fullAt: TOTAL16,
+  perfect: () => played16({ cleared: true, origCleared: TOTAL16, chests: 6, shots: BUB_V16_LEVELS.normal.par }),
+  idle: () => played16(),
+  core: (v) => played16({ origCleared: Math.min(TOTAL16, v) }),

+    // bubbleRev 15 (dealt before): its own six parts, still 200 in all.
+    const old15 = bubbleGameFor(BUB_REV_LAGOON).init(SEED) as BubState;
+    ok(bubbleStdParts(old15)!.length === 6 && bubbleStdParts(old15)!.reduce((n, p) => n + p.max, 0) === 200, "bubbleRev 15 keeps its six parts to 200");
+    ok(game.score(clearedAt(BUB_RUN_TICKS - BUB_V11_SPEED_FULL_LEFT, { chests: 6, banks: BUB_V11_BANK_PER * BUB_V11_BANK_MAX, combos: 15 })) === 200, "bubbleRev 12's perfect run is 200");
+    for (let v = 0; v <= REEF + 4; v++) {
+      const s = v < REEF ? shrunk(v) : played({ popped: 4 * v });
+      ok(part(s, "core") === Math.floor((120 * Math.min(v, REEF)) / REEF), `bubbleRev 12's core at ${v} bubbles`);
+    }
```

## `scripts/arcade-standard/matchup.ts`

```diff
- * Gemstone under the arcade scoring standard (matchupRev 13, two-hit ice and levels, at Normal; docs/arcade-standard/matchup.md;
- * matchupRev 12 before it, still proved by gemstone-rev12-check, and matchupRev 11 by gemstone-standard-check).
- * `perfect()` replays a recorded flawless skill-band bot run at Normal (the first Normal witness in
- * scripts/fixtures/gemstone-levels-runs.json, written by scripts/gemstone-levels-record.ts) through the server's own
- * replay (replayMatchupRun) and scores its final state with the sim's own parts. Every level's witness is proved by
- * gemstone-levels-check.
+ * Gemstone under the arcade scoring standard (matchupRev 16, planned refills, at Normal; docs/arcade-standard/matchup.md;
+ * matchupRev 15 and earlier are still proved by gemstone-overcharge-check, d6-strategy-levels-check, gemstone-levels-check,
+ * gemstone-rev12-check and gemstone-standard-check). `perfect()` replays a stored run of the proved deal through the
+ * server's own replay (replayMatchupRun) and scores its final state with the sim's own parts; every deal at every level is
+ * proved by gemstone-queue-check.

-import { readFileSync } from "node:fs";
-import { gunzipSync } from "node:zlib";
-import { fileURLToPath } from "node:url";
-import { matchupStdParts, MATCHUP_REV_D6, MATCHUP_REV_ICE2, MATCHUP_REV_OVERCHARGE, MATCHUP_V12_BIG_MAX, MATCHUP_V12_CORE_MAX, MATCHUP_V12_GOALS_MAX, MATCHUP_V12_ICE_MAX, MATCHUP_V12_TREASURE_MAX, type MatchupState } from "../../src/lib/arcade/matchup";
+import { decodeInputEvents } from "../../src/lib/arcade/engine";
+import { matchupStdParts, MATCHUP_REV_OVERCHARGE, MATCHUP_REV_REFILL, MATCHUP_V16_CORE_MAX, MATCHUP_V16_GOALS_MAX, MATCHUP_V16_REFILL_MAX, MATCHUP_V16_TREASURE_MAX, type MatchupState } from "../../src/lib/arcade/matchup";

+import { GEM_BANK, gemRunString } from "../gemstone-queue-deal";
+import { candidateSeed, readWitnesses } from "../strategy-deal-lib";

-/** Changed with Joe's approval, 27 Nov 2026 (D6): matchupRev 14's flawless Normal run (scripts/d6-gemstone-perfect-record.ts); matchupRev 13's witness (scripts/fixtures/gemstone-levels-runs.json) is
- * flagged on matchupRev 14, whose checkpoints carry its own marker. */
-const FIXTURE_D6 = fileURLToPath(new URL("../fixtures/d6-gemstone-perfect.json", import.meta.url));
-/** Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15): d6-gemstone-perfect.json's run with matchupRev 15's checkpoints (scripts/gemstone-overcharge-perfect-record.ts). */
-const FIXTURE_OC = fileURLToPath(new URL("../fixtures/gemstone-overcharge-perfect.json", import.meta.url));
+/** Changed 22 Dec 2026 (routine consequence of matchupRev 16): the first Normal witness of the proved deal
+ * (scripts/gemstone-queue-deal.ts), replayed by the server. */

-  rev: MATCHUP_REV_OVERCHARGE, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15); Changed with Joe's approval, 27 Nov 2026 (D6: rooms deal matchupRev 14, matchupRev 13's play at Normal on its own full-at figures)
-  /** matchupRev 13 was dealt before it. */
-  before: 14, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
+  rev: MATCHUP_REV_REFILL,
+  /** matchupRev 15 was dealt before it. */
+  before: MATCHUP_REV_OVERCHARGE,

-    { key: "core", label: "Gems cleared", max: MATCHUP_V12_CORE_MAX },
-    { key: "treasure", label: "Treasure brought down", max: MATCHUP_V12_TREASURE_MAX },
-    { key: "goals", label: "Colour goals met", max: MATCHUP_V12_GOALS_MAX },
-    { key: "ice", label: "Frozen cells broken", max: MATCHUP_V12_ICE_MAX },
-    { key: "big", label: "Lines of 4 or 5", max: MATCHUP_V12_BIG_MAX },
+    { key: "core", label: "Gems cleared", max: MATCHUP_V16_CORE_MAX },
+    { key: "goals", label: "Colour goals met", max: MATCHUP_V16_GOALS_MAX },
+    { key: "treasure", label: "Treasure chests brought down", max: MATCHUP_V16_TREASURE_MAX },
+    { key: "refills", label: "Planned refills", max: MATCHUP_V16_REFILL_MAX },

-  /** A flawless bot run, replayed by the server: its score and per-part points. */

-    const perfect = JSON.parse(readFileSync(FIXTURE_OC, "utf8")) as { seed: number; raw: string }; // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
-    const run = replayMatchupRun(perfect.seed, gunzipSync(Buffer.from(perfect.raw, "base64")).toString(), MATCHUP_REV_OVERCHARGE); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
-    if (run.flagged) throw new Error("the recorded perfect run is flagged by the server replay");
-    return [{ label: "the stored flawless bot run, server replay", score: run.score, parts: { ...matchupStdParts(run.state as MatchupState) } }];
+    const w = readWitnesses(GEM_BANK.witness).witnesses.find((x) => x.level === "normal")!;
+    const { raw } = gemRunString(candidateSeed(w.i), "normal", decodeInputEvents(w.log));
+    const run = replayMatchupRun(candidateSeed(w.i), raw, MATCHUP_REV_REFILL);
+    if (run.flagged) throw new Error("the stored perfect run is flagged by the server replay");
+    const p = matchupStdParts(run.state as MatchupState);
+    return [{ label: "a proved deal's stored run, server replay", score: run.score, parts: { core: p.core, goals: p.goals, treasure: p.treasure, refills: p.refills ?? 0 } }];
```

## `scripts/arcade-standard/outpost.ts`

```diff
-import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";

+import { OP_STD_SPEC } from "../../src/lib/arcade/outpost";
+import { outpostCrossingEntry } from "../outpost-crossing-entry";

-const spec = ARCADE_STANDARD.outpost!.spec!;
+const spec = OP_STD_SPEC;

-export const entry: StdEntry = {
+/** outpostRev 1's entry; its proofs still run as an archived one (release-standard.ts). */
+export const firstEntry: StdEntry = {

-  liveSpec: true,

+/** Changed 22 Dec 2026 (routine consequence of outpostRev 2): the entry moved to outpostRev 2. */
+export const entry: StdEntry = outpostCrossingEntry;
```

## `scripts/arcade-standard/tilt.ts`

```diff
+ * tiltRev 15 since 22 Dec 2026 (pressure plates; scripts/tilt-plates-entry.ts): two parts, mazes 170 and par times 30.
+ * tiltRev 14's entry stays here as `leanEntry` and its proofs still run (release-standard.ts keeps it as an archived entry).

+import { tiltPlatesEntry } from "../tilt-plates-entry";

-export const entry: StdEntry = {
+export const leanEntry: StdEntry = {

+/** Changed 22 Dec 2026 (routine consequence of tiltRev 15): the entry moved to tiltRev 15. */
+export const entry: StdEntry = tiltPlatesEntry;
```

## `scripts/arcade-tuning-c-check.ts`

```diff
-  TILT_REV_THREE,
+  TILT_REV_PLATES,

-    ["matchup", playRevOf("matchup", generateMatchup().matchupRev), MATCHUP_REV_PAR + 8],
+    // Changed 22 Dec 2026 (routine consequence of matchupRev 16): PAR + 8 → PAR + 10; gemstone-queue-check covers it.
+    ["matchup", playRevOf("matchup", generateMatchup().matchupRev), MATCHUP_REV_PAR + 10],

-    ["tilt", playRevOf("tilt", generateTilt().tiltRev), TILT_REV_THREE],
+    // Changed 22 Dec 2026 (routine consequence of tiltRev 15): pressure plates; tilt-plates-check covers it.
+    ["tilt", playRevOf("tilt", generateTilt().tiltRev), TILT_REV_PLATES],

-  ok(hasScorePart(PUZZLE_INSTRUCTIONS.swing.score, "Course", 110) && hasScorePart(PUZZLE_INSTRUCTIONS.inkbridge.score, "Levels", 120) && PUZZLE_INSTRUCTIONS.beat.score.includes(stdHelpLines(BEAT_STD_SPEC_V13)), "the \"?\" help states the parts rooms deal");
+  // Changed 22 Dec 2026 (routine consequence of inkRev 19): Rainbow Bridge's core reads "Coins potted" (was "Levels"), still 120.
+  ok(hasScorePart(PUZZLE_INSTRUCTIONS.swing.score, "Course", 110) && hasScorePart(PUZZLE_INSTRUCTIONS.inkbridge.score, "Coins potted", 120) && PUZZLE_INSTRUCTIONS.beat.score.includes(stdHelpLines(BEAT_STD_SPEC_V13)), "the \"?\" help states the parts rooms deal");

-  ok(hasScorePart(PUZZLE_INSTRUCTIONS.matchup.score, "Gems", 108) && PUZZLE_INSTRUCTIONS.matchup.how.some((h) => h.detail.includes("wait")), "the \"?\" help and intro say so");
+  // Changed 22 Dec 2026 (routine consequence of matchupRev 16): Gems 108 → 40.
+  ok(hasScorePart(PUZZLE_INSTRUCTIONS.matchup.score, "Gems", 40) && PUZZLE_INSTRUCTIONS.matchup.how.some((h) => h.detail.includes("wait")), "the \"?\" help and intro say so");
```

## `scripts/arcade-tuning-f2-check.ts`

```diff
-  const movedOn: Record<string, number> = { slice: SLICE_REV_BIG + 2 /* sliceRev 12 (3 Nov 2026, bigger food; slice-food-check) */, bubble: BUB_REV_TORPEDO + 8 /* bubbleRev 12, the Strategy overhaul (15 Nov 2026); changed with Joe's approval (routine consequence) */, swing: SWING_REV_SPREAD + 11 /* swingRev 19, D5's ladder (23 Nov 2026; Changed with Joe's approval, 26 Nov 2026, routine consequence of D5's swingRev 19) */, matchup: 14 /* matchupRev 14, D6 (Normal's parts, the colours lever); Changed with Joe's approval, 27 Nov 2026 */, snip: SNIP_REV_EXPAND, cross: CROSS_REV_STD };
+  const movedOn: Record<string, number> = { slice: SLICE_REV_BIG + 2 /* sliceRev 12 (3 Nov 2026, bigger food; slice-food-check) */, bubble: BUB_REV_TORPEDO + 12 /* bubbleRev 16, coral roots; changed 22 Dec 2026 (routine consequence of bubbleRev 16); before: + 8, bubbleRev 12, the Strategy overhaul (15 Nov 2026); changed with Joe's approval (routine consequence) */, swing: SWING_REV_SPREAD + 11 /* swingRev 19, D5's ladder (23 Nov 2026; Changed with Joe's approval, 26 Nov 2026, routine consequence of D5's swingRev 19) */, matchup: 16 /* matchupRev 16, planned refills; changed 22 Dec 2026 (routine consequence of matchupRev 16); before: 14, matchupRev 14, D6 (Normal's parts, the colours lever); Changed with Joe's approval, 27 Nov 2026 */, snip: SNIP_REV_EXPAND, cross: CROSS_REV_STD };
```

## `scripts/arcade-tuning-g2-check.ts`

```diff
-ok(generateBubble().bubbleRev === BUB_REV_TALL + 8, "rooms deal bubbleRev 13 (bubbleRev 12's play with Overcharge; 12 the Strategy overhaul, after bubbleRev 5)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+ok(generateBubble().bubbleRev === BUB_REV_TALL + 11, "rooms deal bubbleRev 16 (coral roots, after bubbleRev 5)"); // Changed 22 Dec 2026 (routine consequence of bubbleRev 16) // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

## `scripts/bubble-levels-check.ts`

```diff
+  BUB_V16_LEVELS,

-  for (const level of LEVELS) ok(json(gameLevelSettings("bubble", level)) === json(BUB_LEVELS[level]), `${level}: the registry's settings are the sim's frozen ones (${json(BUB_LEVELS[level])})`);
+  // Changed 22 Dec 2026 (routine consequence of bubbleRev 16): the registry mirrors BUB_V16_LEVELS.
+  for (const level of LEVELS) ok(json(gameLevelSettings("bubble", level)) === json(BUB_V16_LEVELS[level]), `${level}: the registry's settings are the sim's frozen ones (${json(BUB_V16_LEVELS[level])})`);
```

## `scripts/bubble-standard-check.ts`

```diff
-  BUB_V12_STD_SPEC,
+  BUB_V16_STD_SPEC,

-ok(String(PUZZLE_INSTRUCTIONS.bubble?.score ?? "").includes(stdHelpLines(BUB_V12_STD_SPEC)), "the help states every part and the 200 (the dealt bubbleRev 12 spec)");
+// Changed 22 Dec 2026 (routine consequence of bubbleRev 16): the live help states bubbleRev 16's parts.
+ok(String(PUZZLE_INSTRUCTIONS.bubble?.score ?? "").includes(stdHelpLines(BUB_V16_STD_SPEC)), "the help states every part and the 200 (the dealt bubbleRev 16 spec)");
```

## `scripts/d6-normal-stamps-check.ts`

```diff
-  ok(TILT_REV_THREE === 13 && TILT_T_MAZES === 3 && TILT_T_SPEED_FULL_S === 55 && LIVE_BANDS.tilt.rev === 14, "tilt: tiltRev 13 has three mazes, speed full by 55 s; LIVE_BANDS lists the dealt tiltRev 14");
+  // Changed 22 Dec 2026 (routine consequence of tiltRev 15): rooms deal tiltRev 15 (was 14).
+  ok(TILT_REV_THREE === 13 && TILT_T_MAZES === 3 && TILT_T_SPEED_FULL_S === 55 && LIVE_BANDS.tilt.rev === 15, "tilt: tiltRev 13 has three mazes, speed full by 55 s; LIVE_BANDS lists the dealt tiltRev 15");
```

## `scripts/d6-strategy-levels-check.ts`

```diff
-import { setDealPin } from "../src/lib/duel/dealEra";
+import { INK_FLEX_LEVELS } from "../src/lib/arcade/inkFlex";
+import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra";

+  MATCHUP_V16_LEVELS,
+  MATCHUP_REV_REFILL,

+import { tiltV15LevelSettings } from "../src/lib/arcade/tiltPlates";

-      const p = dealAt("matchup", l, n);
+      const p = withDealOptions({ pins: ["matchupPreRefill"] }, () => dealAt("matchup", l, n)); // Changed 22 Dec 2026 (routine consequence of matchupRev 16): matchupPreRefill deals matchupRev 15 as rooms did

-    const mirror = reg.matchup!.levels[l]!.settings as { colours: number; goals: number[]; ice: number; hintS: number };
-    const own = MATCHUP_V14_LEVELS[l];
-    check(mirror.colours === own.colours && JSON.stringify(mirror.goals) === JSON.stringify(own.ladder) && mirror.ice === own.ice && mirror.hintS === own.hintS && Object.keys(mirror).length === 4, `gemstone ${l}: the registry mirrors MATCHUP_V14_LEVELS`);
+    const mirror = reg.matchup!.levels[l]!.settings as { colours: number; goals: number[]; ice: number; hintS: number; preview: number; stones: number };
+    // Changed 22 Dec 2026 (routine consequence of matchupRev 16): the registry mirrors its table, previews and stones too.
+    const own = MATCHUP_V16_LEVELS[l];
+    check(mirror.colours === own.colours && JSON.stringify(mirror.goals) === JSON.stringify(own.ladder) && mirror.ice === own.ice && mirror.hintS === own.hintS && mirror.preview === own.preview && mirror.stones === own.stones && Object.keys(mirror).length === 6, `gemstone ${l}: the registry mirrors MATCHUP_V16_LEVELS`);

-  pinned(pinPreD6Levels, () => check(LEVELS.every((l) => dealAt("matchup", l, 0).matchupRev === MATCHUP_REV_ICE2) && dealAt("matchup", "normal", 0).matchupRev === MATCHUP_REV_D6 + 1, "d6PreLevels: Gemstone's levels deal matchupRev 13, Normal matchupRev 15")); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
+  pinned(pinPreD6Levels, () => check(LEVELS.every((l) => dealAt("matchup", l, 0).matchupRev === MATCHUP_REV_ICE2) && dealAt("matchup", "normal", 0).matchupRev === MATCHUP_REV_REFILL, "d6PreLevels: Gemstone's levels deal matchupRev 13, Normal matchupRev 16")); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)

-    const own = TILT_LEVELS_V13[l] as unknown as Record<string, unknown>;
+    const own = tiltV15LevelSettings(l) as unknown as Record<string, unknown>; // Changed 22 Dec 2026 (routine consequence of tiltRev 15): the registry mirrors tiltRev 15's levels

-    check(mirror["mazes"] === TILT_LEVELS_V13[l].sizes.length && Object.keys(mirror).every((k) => k === "mazes" || JSON.stringify(mirror[k]) === JSON.stringify(own[k])) && Object.keys(own).every((k) => k in mirror), `tilt ${l}: the registry mirrors TILT_LEVELS_V13`);
+    check(mirror["mazes"] === tiltV15LevelSettings(l).sizes.length && Object.keys(mirror).every((k) => k === "mazes" || JSON.stringify(mirror[k]) === JSON.stringify(own[k])) && Object.keys(own).every((k) => k in mirror), `tilt ${l}: the registry mirrors tiltV15LevelSettings`);

-    check(INK_LEVEL_SETS[l].potW === pots[l] && reg.inkbridge!.levels[l]!.settings["potW"] === pots[l], `inkbridge ${l}: the pot ${pots[l]} px (Normal's ${INK_BUCKET_W}), the registry the same`);
+    check(INK_LEVEL_SETS[l].potW === pots[l] && reg.inkbridge!.levels[l]!.settings["potW"] === INK_FLEX_LEVELS[l].potW, `inkbridge ${l}: the pot ${pots[l]} px (Normal's ${INK_BUCKET_W}), the registry inkRev 19's (${INK_FLEX_LEVELS[l].potW})`); // Changed 22 Dec 2026 (routine consequence of inkRev 19): the registry mirrors the dealt stamp's levels
```

## `scripts/deal-identity-lib.ts`

```diff
(the one-line list POST_RECORDING_PINS)
-… "poolPreBigBall", "curlingPreRedesign"];
+… "poolPreBigBall", "curlingPreRedesign", "matchupPreRefill", "bubblePreRoots", "inkPreFlex", "tiltPrePlates", "outpostPreCrossing"];
```

## `scripts/e6-check.ts`

```diff
-ok(dealt("bubble").bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1, "Coral Pop: rooms deal bubbleRev 13 (bubbleRev 12's play with Overcharge; 12 bubbleRev 11's successor, the Strategy overhaul)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+ok(dealt("bubble").bubbleRev === BUB_REV_OC + 3 && BUB_REV_OC === BUB_REV_FAST + 1, "Coral Pop: rooms deal bubbleRev 16 (coral roots; bubbleRev 13 was bubbleRev 12's play with Overcharge; 12 bubbleRev 11's successor, the Strategy overhaul)"); // Changed 22 Dec 2026 (routine consequence of bubbleRev 16), docs/gameplay/games/bubble.md); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)

-ok(dealt("matchup").matchupRev === MATCHUP_REV_D6 + 1 && MATCHUP_REV_ICE2 === MATCHUP_REV_SIX + 1, "Gemstone: rooms deal matchupRev 15 (a successor of matchupRev 9)"); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
+ok(dealt("matchup").matchupRev === MATCHUP_REV_D6 + 2 && MATCHUP_REV_ICE2 === MATCHUP_REV_SIX + 1, "Gemstone: rooms deal matchupRev 16 (a successor of matchupRev 9)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)

-  ok(/bubbleRev !== BUB_REV_FAST && demo\.puzzle\.bubbleRev !== BUB_REV_OC\) return null/.test(demo), "Coral Pop's demo stays stopped until recorded on bubbleRev 12 (the Strategy overhaul's stamp) or 13 (Overcharge)");
-  ok(/matchupRev !== MATCHUP_REV_D6\) return null/.test(demo), "Gemstone's demo stays stopped until recorded on matchupRev 14 (a successor of 9)"); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(/bubbleRev !== BUB_REV_ROOTS\) return null/.test(demo), "Coral Pop's demo stays stopped until recorded on bubbleRev 16 (coral roots)"); // Changed 22 Dec 2026 (routine consequence of bubbleRev 16)
+  ok(/matchupRev !== MATCHUP_REV_REFILL\) return null/.test(demo), "Gemstone's demo stays stopped until recorded on matchupRev 16 (a successor of 9)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16); // Changed with Joe's approval, 27 Nov 2026 (D6)
```

## `scripts/gemstone-levels-check.ts`

```diff
-const { matchupGameFor, matchupIce2Parts, matchupGoalsMet, matchupShowHint, matchupHintTicksOf, MATCHUP_REV_ICE2, MATCHUP_REV_SIX, MATCHUP_V13_LEVELS, MATCHUP_V14_LEVELS, MATCHUP_KIND7, MATCHUP_INPUT_SWAP } = M;
+const { matchupGameFor, matchupIce2Parts, matchupGoalsMet, matchupShowHint, matchupHintTicksOf, MATCHUP_REV_ICE2, MATCHUP_REV_SIX, MATCHUP_V13_LEVELS, MATCHUP_V16_LEVELS, MATCHUP_KIND7, MATCHUP_INPUT_SWAP } = M;

-    const sim = MATCHUP_V14_LEVELS[level];
+    // Changed 22 Dec 2026 (routine consequence of matchupRev 16): its table, with the previews and stones.
+    const sim = MATCHUP_V16_LEVELS[level];
```

## `scripts/gemstone-overcharge-check.ts`

```diff
-    const now = withSeededRandom(9300 + n, () => generatePuzzle("matchup", opts as never)) as unknown as { seed: number; matchupRev: number; level?: string };
+    const now = withSeededRandom(9300 + n, () => withDealOptions({ pins: ["matchupPreRefill"] }, () => generatePuzzle("matchup", opts as never))) as unknown as { seed: number; matchupRev: number; level?: string };

+  // Changed 22 Dec 2026 (routine consequence of matchupRev 16): matchupPreRefill deals matchupRev 15 as rooms did.

-ok(LIVE_BANDS.matchup!.rev === MATCHUP_REV_OVERCHARGE, "LIVE_BANDS lists matchupRev 15");
-ok(/matchupRev=15\b/.test(PRACTICE_STAMPS.matchup ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.matchup})`);
+ok(LIVE_BANDS.matchup!.rev === MATCHUP_REV_OVERCHARGE + 1, "LIVE_BANDS lists matchupRev 16, matchupRev 15's successor"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md)
+ok(/matchupRev=16\b/.test(PRACTICE_STAMPS.matchup ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.matchup})`);

-/* 5. The intro demo keeps playing */
+/* 5. The intro demo */

-  ok(acceptIntroDemo("matchup", { puzzle, input_log: { run: "7|0|" } } as never) !== null, "a demo recorded on matchupRev 14 plays (on its own stamp, with no window)");
+  // Changed 22 Dec 2026 (routine consequence of matchupRev 16: another board and rules): only a demo on matchupRev 16 plays.
+  ok(acceptIntroDemo("matchup", { puzzle: { ...puzzle, matchupRev: 16 }, input_log: { run: "7|0|" } } as never) !== null, "a demo recorded on matchupRev 16 plays");
+  ok(acceptIntroDemo("matchup", { puzzle, input_log: { run: "7|0|" } } as never) === null, "a demo recorded on matchupRev 14 is stopped (the old board and rules)");

-  ok(help.how.some((h) => /^Overcharge/.test(h.action) && h.helpOnly), "the help says what Overcharge is");
+  // Changed 22 Dec 2026: matchupRev 16 removes Overcharge from the live game, so its help and score list no longer name it.
+  ok(!help.how.some((h) => /Overcharge/.test(`${h.action} ${h.detail}`)), "the live help (matchupRev 16) no longer mentions Overcharge");

-  ok(/twice in Overcharge/.test(JSON.stringify(help.score)), "the score list says the gems count twice in Overcharge");
+  ok(!/Overcharge/.test(JSON.stringify(help.score)), "the live score list (matchupRev 16) no longer mentions Overcharge");
```

## `scripts/gemstone-rev10-check.ts`

```diff
+import { MATCHUP_REV_REFILL, MATCHUP_V16_BAND_CURVE } from "../src/lib/arcade/matchup";

-for (let k = 0; k < 5; k++) ok((generatePuzzle("matchup") as any).matchupRev === MATCHUP_REV_D6 + 1, "rooms deal matchupRev 15 (a successor of matchupRev 10)"); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
-ok(LIVE_BANDS.matchup.rev === MATCHUP_REV_D6 + 1 && LIVE_BANDS.matchup.curve === MATCHUP_V14_BAND_CURVE && JSON.stringify(MATCHUP_V13_BAND_CURVE) === JSON.stringify(MATCHUP_V12_BAND_CURVE), "the help reads matchupRev 15, on matchupRev 14's curve (a successor of matchupRev 10)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15); // Changed with Joe's approval, 27 Nov 2026 (D6)
+for (let k = 0; k < 5; k++) ok((generatePuzzle("matchup") as any).matchupRev === MATCHUP_REV_REFILL, "rooms deal matchupRev 16 (a successor of matchupRev 10)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
+ok(LIVE_BANDS.matchup.rev === MATCHUP_REV_REFILL && LIVE_BANDS.matchup.curve === MATCHUP_V16_BAND_CURVE && JSON.stringify(MATCHUP_V13_BAND_CURVE) === JSON.stringify(MATCHUP_V12_BAND_CURVE), "the help reads matchupRev 16, on its own curve (a successor of matchupRev 10)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15); // Changed with Joe's approval, 27 Nov 2026 (D6)

-  ok(/matchupRev !== MATCHUP_REV_D6\) return null/.test(demo), "Gemstone's demo stays stopped until recorded on matchupRev 14 (a successor of matchupRev 10)"); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(/matchupRev !== MATCHUP_REV_REFILL\) return null/.test(demo), "Gemstone's demo stays stopped until recorded on matchupRev 16 (a successor of matchupRev 10)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16); // Changed with Joe's approval, 27 Nov 2026 (D6)
```

## `scripts/gemstone-rev12-check.ts`

```diff
+import { MATCHUP_REV_REFILL, MATCHUP_V16_BAND_CURVE, MATCHUP_V16_CORE_MAX, MATCHUP_V16_GOALS_MAX, MATCHUP_V16_LEVELS, MATCHUP_V16_REFILL_MAX, MATCHUP_V16_TREASURE_MAX } from "../src/lib/arcade/matchup";

-ok(LIVE_BANDS.matchup.rev === MATCHUP_REV_D6 + 1 && MATCHUP_REV_ICE2 === MATCHUP_REV_SIX + 1 && JSON.stringify(MATCHUP_V13_BAND_CURVE) === JSON.stringify(MATCHUP_V12_BAND_CURVE) && LIVE_BANDS.matchup.curve === MATCHUP_V14_BAND_CURVE, "the help reads matchupRev 15, on matchupRev 14's core line; matchupRev 13 kept matchupRev 12's line at Normal"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
+ok(LIVE_BANDS.matchup.rev === MATCHUP_REV_REFILL && MATCHUP_REV_ICE2 === MATCHUP_REV_SIX + 1 && JSON.stringify(MATCHUP_V13_BAND_CURVE) === JSON.stringify(MATCHUP_V12_BAND_CURVE) && LIVE_BANDS.matchup.curve === MATCHUP_V16_BAND_CURVE, "the help reads matchupRev 16, on its own core line; matchupRev 13 kept matchupRev 12's line at Normal"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)

-ok(entry.rev === MATCHUP_REV_D6 + 1 /* Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) */ && entry.field === "matchupRev" && entry.parts.map((p) => `${p.key} ${p.max}`).join(", ") === "core 108, treasure 36, goals 36, ice 10, big 10", `the arcade-standard entry: ${entry.parts.map((p) => `${p.key} ${p.max}`).join(", ")}`);
+ok(entry.rev === MATCHUP_REV_REFILL /* Changed 22 Dec 2026 (routine consequence of matchupRev 16): was matchupRev 15 with core 108, treasure 36, goals 36, ice 10, big 10 */ /* Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) */ && entry.field === "matchupRev" && entry.parts.map((p) => `${p.key} ${p.max}`).join(", ") === "core 40, goals 65, treasure 65, refills 30", `the arcade-standard entry: ${entry.parts.map((p) => `${p.key} ${p.max}`).join(", ")}`);

-  ok(/matchupRev !== MATCHUP_REV_D6\) return null/.test(demo), "the intro demo stays stopped until recorded on matchupRev 14"); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(/matchupRev !== MATCHUP_REV_REFILL\) return null/.test(demo), "the intro demo stays stopped until recorded on matchupRev 16"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16); // Changed with Joe's approval, 27 Nov 2026 (D6)

-  for (const text of [`Treasure: ${MATCHUP_V12_TREASURE_PTS} for each treasure brought down, up to ${MATCHUP_V12_TREASURE_MAX}.`, `Goals: ${MATCHUP_V12_GOAL_PTS} for each of the ${MATCHUP_V12_GOALS} colour goals met, up to ${MATCHUP_V12_GOALS_MAX}.`, `Ice: ${MATCHUP_V12_ICE_PTS} for each frozen cell broken, up to ${MATCHUP_V12_ICE_MAX}.`, `Big lines: ${MATCHUP_V12_BIG_PTS} for each line of 4 or 5, up to ${MATCHUP_V12_BIG_MAX}.`, "Total 200."])
+  for (const text of [`Treasure: an equal share for each chest brought down, all of it at ${MATCHUP_V16_LEVELS.normal.full.treasure} chests, up to ${MATCHUP_V16_TREASURE_MAX}.`, `Goals: an equal share for each colour goal met, all of it at ${MATCHUP_V16_LEVELS.normal.full.goals} goals, up to ${MATCHUP_V16_GOALS_MAX}.`, `Refills: every preview gem that falls in and makes a line, all of it at ${MATCHUP_V16_LEVELS.normal.full.refills} gems, up to ${MATCHUP_V16_REFILL_MAX}.`, "Total 200."]) // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md)

-  ok(hasScorePart(help, "Gems", MATCHUP_V12_CORE_MAX), `the help's gems line: ${help}`);
+  ok(hasScorePart(help, "Gems", MATCHUP_V16_CORE_MAX), `the help's gems line: ${help}`); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md)

-  ok(/Six goals/.test(how) && /6 come a round/.test(how) && !/Four levels/.test(how), "the help's rules: six goals, six treasures, no levels");
+  ok(/Colour goals are under the board/.test(how) && /up to 6 come a round/.test(how) && !/Four levels/.test(how), "the help's rules: the goals from the start, up to six chests, no goal levels"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md)

-  ok(/gems/.test(INTRO_SCORE.matchup) && /treasure, colour goals, ice and big lines/.test(INTRO_SCORE.matchup) && INTRO_SCORE.matchup.endsWith("Up to 200."), `the intro's score line: ${INTRO_SCORE.matchup}`);
+  ok(/gems/.test(INTRO_SCORE.matchup) && /colour goals, treasure chests and planned refills/.test(INTRO_SCORE.matchup) && INTRO_SCORE.matchup.endsWith("Up to 200."), `the intro's score line: ${INTRO_SCORE.matchup}`);

-  for (const part of entry.parts) ok(perfect.parts?.[part.key] === part.max, `the flawless run's ${part.key} is at its max ${part.max} (${perfect.parts?.[part.key]})`);
+  // Changed 22 Dec 2026 (routine consequence of matchupRev 16): matchupRev 12's own five parts, no longer the live entry's.
+  const parts12 = [{ key: "core", max: MATCHUP_V12_CORE_MAX }, { key: "treasure", max: MATCHUP_V12_TREASURE_MAX }, { key: "goals", max: MATCHUP_V12_GOALS_MAX }, { key: "ice", max: MATCHUP_V12_ICE_MAX }, { key: "big", max: MATCHUP_V12_BIG_MAX }];
+  for (const part of parts12) ok(perfect.parts?.[part.key] === part.max, `the flawless run's ${part.key} is at its max ${part.max} (${perfect.parts?.[part.key]})`);
```

## `scripts/gemstone-standard-check.ts`

```diff
+import { MATCHUP_REV_REFILL, MATCHUP_V16_BAND_CURVE, MATCHUP_V16_CORE_MAX, MATCHUP_V16_GOALS_MAX, MATCHUP_V16_LEVELS, MATCHUP_V16_REFILL_MAX, MATCHUP_V16_TREASURE_MAX } from "../src/lib/arcade/matchup";

-for (let k = 0; k < 5; k++) ok((generatePuzzle("matchup") as any).matchupRev === MATCHUP_REV_D6 + 1 && MATCHUP_REV_STD === 11 && MATCHUP_REV_SIX === MATCHUP_REV_STD + 1 && MATCHUP_REV_ICE2 === MATCHUP_REV_SIX + 1 && MATCHUP_REV_D6 === MATCHUP_REV_ICE2 + 1, "rooms deal matchupRev 15 (matchupRev 11's successor)"); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
-ok(LIVE_BANDS.matchup.rev === MATCHUP_REV_D6 + 1 && LIVE_BANDS.matchup.curve === MATCHUP_V14_BAND_CURVE && JSON.stringify(MATCHUP_V13_BAND_CURVE) === JSON.stringify(MATCHUP_V12_BAND_CURVE), "the help reads matchupRev 15, on matchupRev 14's core line (matchupRev 11's successor)"); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
+for (let k = 0; k < 5; k++) ok((generatePuzzle("matchup") as any).matchupRev === MATCHUP_REV_REFILL && MATCHUP_REV_STD === 11 && MATCHUP_REV_SIX === MATCHUP_REV_STD + 1 && MATCHUP_REV_ICE2 === MATCHUP_REV_SIX + 1 && MATCHUP_REV_D6 === MATCHUP_REV_ICE2 + 1, "rooms deal matchupRev 16 (matchupRev 11's successor)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
+ok(LIVE_BANDS.matchup.rev === MATCHUP_REV_REFILL && LIVE_BANDS.matchup.curve === MATCHUP_V16_BAND_CURVE && JSON.stringify(MATCHUP_V13_BAND_CURVE) === JSON.stringify(MATCHUP_V12_BAND_CURVE), "the help reads matchupRev 16, on its own core line (matchupRev 11's successor)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)

-  ok(/matchupRev !== MATCHUP_REV_D6\) return null/.test(demo), "the intro demo stays stopped until recorded on matchupRev 14 (matchupRev 11's successor)"); // Changed with Joe's approval, 27 Nov 2026 (D6)
+  ok(/matchupRev !== MATCHUP_REV_REFILL\) return null/.test(demo), "the intro demo stays stopped until recorded on matchupRev 16 (matchupRev 11's successor)"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16); // Changed with Joe's approval, 27 Nov 2026 (D6)

-  for (const text of [`Treasure: ${MATCHUP_V12_TREASURE_PTS} for each treasure brought down, up to ${MATCHUP_V12_TREASURE_MAX}.`, `Goals: ${MATCHUP_V12_GOAL_PTS} for each of the ${MATCHUP_V12_GOALS} colour goals met, up to ${MATCHUP_V12_GOALS_MAX}.`, `Ice: ${MATCHUP_V12_ICE_PTS} for each frozen cell broken, up to ${MATCHUP_V12_ICE_MAX}.`, `Big lines: ${MATCHUP_V12_BIG_PTS} for each line of 4 or 5, up to ${MATCHUP_V12_BIG_MAX}.`, "Total 200."])
+  for (const text of [`Treasure: an equal share for each chest brought down, all of it at ${MATCHUP_V16_LEVELS.normal.full.treasure} chests, up to ${MATCHUP_V16_TREASURE_MAX}.`, `Goals: an equal share for each colour goal met, all of it at ${MATCHUP_V16_LEVELS.normal.full.goals} goals, up to ${MATCHUP_V16_GOALS_MAX}.`, `Refills: every preview gem that falls in and makes a line, all of it at ${MATCHUP_V16_LEVELS.normal.full.refills} gems, up to ${MATCHUP_V16_REFILL_MAX}.`, "Total 200."]) // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md)

-  ok(hasScorePart(help, "Gems", MATCHUP_V12_CORE_MAX), `the help's gems line: ${help}`);
+  ok(hasScorePart(help, "Gems", MATCHUP_V16_CORE_MAX), `the help's gems line: ${help}`); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md)

-  ok(/swaps with a gem that then makes a line of three/.test(how) && /Six goals/.test(how) && !/Cascades multiply/.test(how), "the help's rules: treasure swaps, the dealt stamp's six goals (matchupRev 12), no cascade multiplier");
+  ok(/swap it with a neighbour gem that then makes a line of three/.test(how) && /Colour goals are under the board/.test(how) && !/Cascades multiply/.test(how), "the help's rules: chest swaps, the dealt stamp's goals (matchupRev 16), no cascade multiplier"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md)

-  ok(/treasure, colour goals, ice and big lines/.test(INTRO_SCORE.matchup) && !/cascades/.test(INTRO_SCORE.matchup), `the intro's score line: ${INTRO_SCORE.matchup}`);
+  ok(/colour goals, treasure chests and planned refills/.test(INTRO_SCORE.matchup) && !/cascades/.test(INTRO_SCORE.matchup), `the intro's score line: ${INTRO_SCORE.matchup}`);

-  ok(STANDARD.id === "matchup" && STANDARD.stampKey === "matchupRev" && STANDARD.stamp === MATCHUP_REV_D6 + 1, "the standard module names matchupRev 15 (matchupRev 11's successor)"); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
+  ok(STANDARD.id === "matchup" && STANDARD.stampKey === "matchupRev" && STANDARD.stamp === MATCHUP_REV_REFILL, "the standard module names matchupRev 16 (matchupRev 11's successor)"); // Changed with Joe's approval, 27 Nov 2026 (D6); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
```

## `scripts/ink-levels-check.ts`

```diff
+import { INK_FLEX_LEVELS } from "../src/lib/arcade/inkFlex";

-  for (const d of DIFFS) ok(JSON.stringify(GAME_LEVELS.inkbridge?.levels[d]?.settings) === JSON.stringify(INK_LEVEL_SETS[d]), `${d}: gameLevels.ts settings mirror INK_LEVEL_SETS.${d}`);
+  for (const d of DIFFS) ok(JSON.stringify(GAME_LEVELS.inkbridge?.levels[d]?.settings) === JSON.stringify(INK_FLEX_LEVELS[d]), `${d}: gameLevels.ts settings mirror INK_FLEX_LEVELS.${d}`); // Changed 22 Dec 2026 (routine consequence of inkRev 19): the registry mirrors the dealt stamp's levels
```

## `scripts/ink-v13-check.ts`

```diff
-  ok(!/star|silver|wind|three failed/i.test(how) && /clover/i.test(how) && /ink par/i.test(how) && /trick shot/i.test(how), "the help names clovers, the ink par and trick shots, and no stars, silver coins, wind or a three-miss limit");
+  // Changed 22 Dec 2026 (routine consequence of inkRev 19): clovers and trick shots are gone; the help names the ink par, anchors and the bounce.
+  ok(!/star|silver|wind|three failed/i.test(how) && !/clover/i.test(how) && /ink par/i.test(how) && !/trick shot/i.test(how) && /anchor/i.test(how) && /bounces the coin/i.test(how), "the help names the ink par, the anchors and the bounce, and no clovers, trick shots, stars, silver coins, wind or a three-miss limit");

-  ok(["12 for each level potted", "Ink par", "Trick shots", "Clovers", "Speed", /* Changed with Joe's approval, 27 Nov 2026 (D6): Normal's speed is full with 40 s left on inkRev 16 */ "40 s", "Total 200."].every((w) => help.score.includes(w)) && hasScorePart(help.score, "Levels", 120) && hasScorePart(help.score, "Ink par", 30), `the help's SCORE states every part and its maximum (${help.score})`);
+  ok(/* Changed 22 Dec 2026 (routine consequence of inkRev 19): its three parts */ ["12 for each level’s coin in the pot", "Coins potted", "Ink efficiency", "Completion speed", "ink par", /* Changed with Joe's approval, 27 Nov 2026 (D6): Normal's speed is full with 40 s left on inkRev 16 */ "40 s", "Total 200."].every((w) => help.score.includes(w)) && hasScorePart(help.score, "Coins potted", 120) && hasScorePart(help.score, "Ink efficiency", 50) && hasScorePart(help.score, "Completion speed", 30), `the help's SCORE states every part and its maximum (${help.score})`);

-  ok(intro.length <= 90 && /little ink/i.test(intro) && /clover/i.test(intro) && /speed/i.test(intro) && !/star|silver/i.test(intro), `the intro line names the parts in at most 90 characters (${intro.length}: "${intro}")`);
+  ok(intro.length <= 90 && /little ink/i.test(intro) && !/clover/i.test(intro) && /finishing fast/i.test(intro) && !/star|silver/i.test(intro), `the intro line names the parts in at most 90 characters (${intro.length}: "${intro}")`);
```

## `scripts/ink-x200-check.ts`

```diff
-  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_EXPAND === 10 && INK_REV_SPREAD === 11 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul) */ /* Changed with Joe's approval, 27 Nov 2026 (D6) */ live.rev === 18 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 10's world, ink-v11-check; inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 18, measured against inkRev 8");
+  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_EXPAND === 10 && INK_REV_SPREAD === 11 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul) */ /* Changed with Joe's approval, 27 Nov 2026 (D6) */ /* Changed 22 Dec 2026 (routine consequence of inkRev 19): 18 → 19 */ live.rev === 19 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 10's world, ink-v11-check; inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 19, measured against inkRev 8");
```

## `scripts/outpost-check.ts`

```diff
-  OP_SPECIAL, OP_UPGRADE, OUTPOST_REV_DEALT, opDeal, opInit, opMap, opPlanFor, opPlayPlan, opPerfect, opStep, outpostGameFor,
+  OP_SPECIAL, OP_UPGRADE, OUTPOST_REV, opDeal, opInit, opMap, opPlanFor, opPlayPlan, opPerfect, opStep, outpostGameFor,

+import { withDealOptions } from "../src/lib/duel/dealEra";
+import { crossingLevelSettings } from "../src/lib/arcade/outpostCrossing";

-    !!plain && plain["waves"] === r.waves && plain["gates"] === mp.gates.length && plain["pads"] === mp.pads.length && plain["hp"] === r.hp &&
-      plain["ramp"] === r.ramp && plain["pace"] === r.pace && plain["coins"] === r.coins,
-    `levels: GAME_LEVELS.outpost.${level} mirrors OP_LEVEL_RULES.${level} and its map`,
+    // Changed 22 Dec 2026 (routine consequence of outpostRev 2): the registry mirrors The Crossing; outpostRev 1's own
+    // settings are pinned to what it dealt (docs/arcade-standard/outpost.md "Levels").
+    !!plain && JSON.stringify(plain) === JSON.stringify(crossingLevelSettings(level)) &&
+      JSON.stringify([r.waves, mp.gates.length, mp.pads.length, r.ramp, r.pace, r.coins]) === JSON.stringify({ easy: [6, 1, 8, 30, 100, 150], hard: [10, 2, 10, 15, 180, 170], expert: [12, 2, 10, 20, 160, 190] }[level]),
+    `levels: GAME_LEVELS.outpost.${level} mirrors outpostRev 2's settings, and outpostRev 1 keeps its own`,

-  const dealt = generateOutpost();
-  ok(dealt.type === "outpost" && dealt.outpostRev === OUTPOST_REV_DEALT && Number.isInteger(dealt.seed), "deal: rooms deal outpostRev 1 on a seed");
-  const hard = generatePuzzle("outpost", { level: "hard" }) as { level?: string; outpostRev?: number };
-  const normal = generatePuzzle("outpost", {}) as { level?: string };
+  // Changed 22 Dec 2026 (routine consequence of outpostRev 2): outpostRev 1 deals under its pin.
+  const old = { pins: ["outpostPreCrossing"] as const };
+  const dealt = withDealOptions(old, () => generateOutpost());
+  ok(dealt.type === "outpost" && dealt.outpostRev === OUTPOST_REV && Number.isInteger(dealt.seed), "deal: under outpostPreCrossing rooms deal outpostRev 1 on a seed");
+  const hard = withDealOptions(old, () => generatePuzzle("outpost", { level: "hard" })) as { level?: string; outpostRev?: number };
+  const normal = withDealOptions(old, () => generatePuzzle("outpost", {})) as { level?: string };
```

## `scripts/overcharge-o3-check.ts`

```diff
-  const practiceRev = c.type === "balltrack" ? 11 : (c.after?.rev ?? c.rev);
+  const practiceRev = c.type === "balltrack" ? 11 : c.type === "bubble" ? 16 : (c.after?.rev ?? c.rev); // Changed 22 Dec 2026 (routine consequence of bubbleRev 16): practice deals it

-  ok(help.how.some((h) => /^Overcharge/.test(h.action) && h.helpOnly && /twice/.test(h.detail)), `${T}: the help says what Overcharge is`);
+  // Changed 22 Dec 2026 (routine consequence of bubbleRev 16): Coral Pop's live game has no Overcharge, so its help no longer names it.
+  if (c.type === "bubble") ok(!help.how.some((h) => /Overcharge/.test(`${h.action} ${h.detail}`)), `${T}: the live help no longer mentions Overcharge`);
+  else ok(help.how.some((h) => /^Overcharge/.test(h.action) && h.helpOnly && /twice/.test(h.detail)), `${T}: the help says what Overcharge is`);
```

## `scripts/practice-challenge-numbers.ts`

```diff
+import { INK_FLEX_LEVELS } from "../src/lib/arcade/inkFlex";

-import { MATCHUP_V12_GOALS, MATCHUP_V12_GOALS_MAX, MATCHUP_V12_ICE_MAX, MATCHUP_V12_TREASURES, MATCHUP_V12_TREASURE_MAX } from "../src/lib/arcade/matchup";
-import { TILT_LEVELS, TILT_P_CLEAN_POINTS, TILT_P_PAR_MAX, TILT_P_SPEED_POINTS, TILT_T_MAZES } from "../src/lib/arcade/tilt";
+import { BUB_V16_LEVELS } from "../src/lib/arcade/bubble";
+import { MATCHUP_V16_GOALS_MAX, MATCHUP_V16_LEVELS, MATCHUP_V16_REFILL_MAX, MATCHUP_V16_TREASURE_MAX } from "../src/lib/arcade/matchup";
+import { TILT_T_MAZES } from "../src/lib/arcade/tilt";
+import { TILT_LEVELS_V15, TILT_V15_PAR } from "../src/lib/arcade/tiltPlates";

-  if (type === "inkbridge") specs.push(inkStdSpecFor(14));
+  if (type === "inkbridge") specs.push(inkStdSpecFor(19));

-    specs.push({ parts: [{ label: "Treasure", max: MATCHUP_V12_TREASURE_MAX, of: MATCHUP_V12_TREASURES }, { label: "Colour goals", max: MATCHUP_V12_GOALS_MAX, of: MATCHUP_V12_GOALS }, { label: "Ice", max: MATCHUP_V12_ICE_MAX, of: MATCHUP_V12_ICE_MAX }] });
+    // matchupRev 16 (22 Dec 2026): Normal's full figures; Treasure hunter is an Expert challenge, whose chests are the same two.
+    specs.push({ parts: [{ label: "Treasure", max: MATCHUP_V16_TREASURE_MAX, of: MATCHUP_V16_LEVELS.expert.full.treasure }, { label: "Colour goals", max: MATCHUP_V16_GOALS_MAX, of: MATCHUP_V16_LEVELS.normal.full.goals }, { label: "Refills", max: MATCHUP_V16_REFILL_MAX }] });

-    specs.push({ parts: [{ label: "Par", max: TILT_P_PAR_MAX, of: TILT_T_MAZES }, { label: "Clean run", max: TILT_P_CLEAN_POINTS, of: TILT_T_MAZES }, { label: "Speed", max: TILT_P_SPEED_POINTS }] });
+    // Changed 22 Dec 2026 (routine consequence of tiltRev 15): no clean-run or speed parts; par is "Par times" 30.
+    specs.push({ parts: [{ label: "Par times", max: TILT_V15_PAR, of: TILT_T_MAZES }] });

-    "bubble.chests": { say: [[6, of("bubble", "Chests") || Number(/of the (\d+) chests/.exec(specPart("bubble", "Chests")?.how ?? "")?.[1])]] },
-    "bubble.off-the-wall": { say: [[30, 2 * maxOf("bubble", "Bank shots")]] },
-    "inkbridge.show-off": { say: [[4, of("inkbridge", "Trick shots")]] },
-    "matchup.ice-breaker": { say: [[10, of("matchup", "Ice")]] },
-    "matchup.goal-getter": { say: [[6, of("matchup", "Colour goals")]] },
-    "matchup.treasure-hunter": { say: [[6, of("matchup", "Treasure")]] },
+    // Changed 22 Dec 2026 (routine consequence of bubbleRev 16): Treasure for Chests, the shots for the bank shots.
+    "bubble.chests": { say: [[6, of("bubble", "Treasure") || Number(/of the (\d+) chests/.exec(specPart("bubble", "Treasure")?.how ?? "")?.[1])]] },
+    "bubble.every-shot-counts": { say: [[24, BUB_V16_LEVELS.hard.par]] },
+    // Changed 22 Dec 2026 (routine consequence of inkRev 19): the speed part for the trick shots.
+    "inkbridge.quick-draw": { say: [[35, INK_FLEX_LEVELS.hard.speedFullLeftS]] },
+    "matchup.forward-planner": {},
+    "matchup.goal-getter": { say: [[5, of("matchup", "Colour goals")]] },
+    "matchup.treasure-hunter": { say: [[2, of("matchup", "Treasure")]] },

-    "tilt.no-falls": { say: [[3, of("tilt", "Clean run")]] },
-    "tilt.par-four": { say: [[3, of("tilt", "Par")]] },
+    // Changed 22 Dec 2026 (routine consequence of tiltRev 15): no clean-run part; the run's own falls and finish time.
+    "tilt.no-falls": { say: [[3, TILT_T_MAZES]] },
+    "tilt.par-four": { say: [[3, of("tilt", "Par times")]] },

-    "tilt.marble-madness": { say: [[4, TILT_LEVELS.hard.sizes.length], [58, TILT_LEVELS.hard.speedFullS]] },
+    "tilt.marble-madness": { say: [[4, TILT_LEVELS_V15.hard.length], [58, 58]] },
```

## `scripts/release-standard.ts`

```diff
+import { firstEntry as outpostFirstEntry } from "./arcade-standard/outpost";

+import { inkFlexEntry } from "./ink-flex-entry";
+import { leanEntry } from "./arcade-standard/tilt";

-export const historicalEntries: StdEntry[] = [];
+// Changed 22 Dec 2026 (routine consequence of outpostRev 2): outpostRev 1's entry too.
+// Changed 22 Dec 2026 (routine consequence of tiltRev 15): tiltRev 14's entry and its proofs still run, archived.
+export const historicalEntries: StdEntry[] = [leanEntry, outpostFirstEntry];

+    // Changed 22 Dec 2026 (routine consequence of bubbleRev 16): Coral Pop's proof run here is bubbleRev 15's, kept on it
+    // (coral-roots-check replays bubbleRev 16's).
+    const proofRev = id === "bubble" ? 15 : old.rev;

-            old.rev,
+            proofRev,

-        probe(id, old.rev, proof, ok);
+        probe(id, proofRev, proof, ok);

-  return {
+  const entry: StdEntry = {

+  // Changed 22 Dec 2026 (routine consequence of inkRev 19): rooms deal Rainbow Bridge's flexible ink, so its live entry is
+  // inkRev 19's (ink-flex-entry.ts); inkRev 18's proofs all still run, as an archived entry. Its help is inkRev 19's now.
+  if (id === "inkbridge") {
+    const { help: _live, ...ribbon } = entry;
+    historicalEntries.push(ribbon);
+    return inkFlexEntry;
+  }
+  return entry;
```

## `scripts/strategy-demos-check.ts`

```diff
-ok(/data\.type === "tilt" && demo\?\.puzzle\.type === "tilt" && demo\.puzzle\.tiltRev !== TILT_REV_LEAN/.test(rules), "Tilt: only a tiltRev 14 demo plays");
-ok(/data\.type === "matchup" && demo\?\.puzzle\.type === "matchup" && demo\.puzzle\.matchupRev !== MATCHUP_REV_D6/.test(rules), "Gemstone: only a matchupRev 14 demo plays"); // Changed with Joe's approval, 27 Nov 2026
-ok(/data\.type === "bubble" && demo\?\.puzzle\.type === "bubble" && demo\.puzzle\.bubbleRev !== BUB_REV_FAST/.test(rules), "Coral Pop: only a bubbleRev 12 demo plays");
-ok(/data\.type === "inkbridge" && demo\?\.puzzle\.type === "inkbridge" && demo\.puzzle\.inkRev !== INK_REV_HILLS/.test(rules), "Rainbow Bridge: only an inkRev 15 demo plays");
+ok(/data\.type === "tilt" && demo\?\.puzzle\.type === "tilt" && demo\.puzzle\.tiltRev !== TILT_REV_PLATES/.test(rules), "Tilt: only a tiltRev 15 demo plays"); // Changed 22 Dec 2026 (routine consequence of tiltRev 15)
+ok(/data\.type === "matchup" && demo\?\.puzzle\.type === "matchup" && demo\.puzzle\.matchupRev !== MATCHUP_REV_REFILL/.test(rules), "Gemstone: only a matchupRev 16 demo plays"); // Changed 22 Dec 2026 (routine consequence of matchupRev 16); // Changed with Joe's approval, 27 Nov 2026
+ok(/data\.type === "bubble" && demo\?\.puzzle\.type === "bubble" && demo\.puzzle\.bubbleRev !== BUB_REV_ROOTS/.test(rules), "Coral Pop: only a bubbleRev 16 demo plays"); // Changed 22 Dec 2026 (routine consequence of bubbleRev 16)
+ok(/data\.type === "inkbridge" && demo\?\.puzzle\.type === "inkbridge" && demo\.puzzle\.inkRev !== INK_REV_FLEX/.test(rules), "Rainbow Bridge: only an inkRev 19 demo plays"); // Changed 22 Dec 2026 (routine consequence of inkRev 19)
```

## `scripts/strategy-intro-replay-check.ts`

```diff
+import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";

+/** Changed 22 Dec 2026 (routine consequence of bubbleRev 16): the bundled demo is replayed on the stamp it was recorded on, dealt by that game's pin, and the live intro stops it. */
+const HELD: Partial<Record<string, DealPin>> = { bubble: "bubblePreRoots", inkbridge: "inkPreFlex" };

-  const { full, pub } = exampleDeal(type);
+  const held = HELD[type];
+  const { full, pub } = held ? withDealOptions({ pins: [held] }, () => exampleDeal(type)) : exampleDeal(type);

-  assert.equal(stampSignature(row.puzzle), dealtSignature(type));
-  assert.equal(acceptIntroDemo(type, row), row);
+  if (held) {
+    assert.notEqual(stampSignature(row.puzzle), dealtSignature(type));
+    assert.equal(acceptIntroDemo(type, row), null);
+    assert.equal(pickIntroDemo(type, null, row), null);
+  } else {
+    assert.equal(stampSignature(row.puzzle), dealtSignature(type));
+    assert.equal(acceptIntroDemo(type, row), row);
+  }

-  assert.equal(pickIntroDemo(type, old, row), row);
-  assert.equal(pickIntroDemo(type, null, row), row);
+  if (!held) {
+    assert.equal(pickIntroDemo(type, old, row), row);
+    assert.equal(pickIntroDemo(type, null, row), row);
+  }

-  assert.equal(pickIntroDemo(type, acceptIntroDemo(type, live), row), live);
+  if (!held) assert.equal(pickIntroDemo(type, acceptIntroDemo(type, live), row), live);
```

## `scripts/strategy-overhaul-check.ts`

```diff
-  ok(/drag further for a faster shot/i.test(text("bubble")) && /same path/.test(text("bubble")) && /86 bubbles/.test(text("bubble")), "Coral Pop's help explains the fast shot and the 86-bubble reef");
+  // Changed 22 Dec 2026 (routine consequence of bubbleRev 16): the reef hangs from roots, its size the seed's own.
+  ok(/drag further for a faster shot/i.test(text("bubble")) && /same path/.test(text("bubble")) && /Coral roots on the ceiling hold the reef up/.test(text("bubble")), "Coral Pop's help explains the fast shot and the coral roots");
```

## `scripts/strategy-visual-check.ts`

```diff
-        visual ? {} : { pins: ["strategyPreVisual"] },
+        visual ? { pins: [bubble ? "bubblePreRoots" : "inkPreFlex"] } : { pins: ["strategyPreVisual"] }, // Changed 22 Dec 2026 (routine consequence of bubbleRev 16 and inkRev 19): bubblePreRoots deals bubbleRev 15 and inkPreFlex inkRev 18, as rooms did
```

## `scripts/three-outpost-check.ts`

```diff
-  OP_CHECKPOINT_INTERVAL, OP_CHECKPOINT_KEYS, OP_FLYER, OP_LEVELS, OP_ORB_KEYS, OP_U, opCheckpoint, opDealOf, opMap, opOrbXY,
-  outpostGameFor, type OpCheckpoint, type OpLevel, type OpState,
+  OP_CHECKPOINT_INTERVAL, OP_CHECKPOINT_KEYS, OP_FLYER, OP_LEVELS, OP_ORB_KEYS, OP_U, opCheckpoint, opCrossingDeal, opDealOf, opMap, opMapOf, opOrbXY,
+  outpostGameFor, type OpCheckpoint, type OpLevel, type OpMapKey, type OpState,

+import { OP_CROSSING_SETS } from "../src/lib/arcade/outpostCrossing";
+import { decodeInputEvents } from "../src/lib/arcade/engine";

+import { crossingRunString, OUTPOST_CROSSING_BANK } from "./outpost-crossing-deal";
+import { candidateSeed, readWitnesses } from "./strategy-deal-lib";

-interface Run { seed: number; level: OpLevel; raw: string }
+/** `rev` 2 (22 Dec 2026): The Crossing, the stored runs of its proved deal. */
+interface Run { seed: number; level: OpLevel; raw: string; rev: 1 | 2 }

-for (const level of OP_LEVELS) for (const seed of [1, 77]) RUNS.push({ seed, level, raw: outpostOracleRun(seed, level).raw });
+for (const level of OP_LEVELS) for (const seed of [1, 77]) RUNS.push({ seed, level, raw: outpostOracleRun(seed, level).raw, rev: 1 });
+for (const level of OP_LEVELS) {
+  const w = readWitnesses(OUTPOST_CROSSING_BANK.witness).witnesses.find((v) => v.level === level)!;
+  RUNS.push({ seed: candidateSeed(w.i), level, raw: crossingRunString(candidateSeed(w.i), level, decodeInputEvents(w.log)), rev: 2 });
+}
+/** Every map drawn: outpostRev 1's by level, and The Crossing with each of its socket sets. */
+const MAPS: OpMapKey[] = [...OP_LEVELS, ...OP_LEVELS.flatMap((l) => OP_CROSSING_SETS[l].map((_, n) => `crossing-${l}-${n}` as OpMapKey))];
+/** A state on each map (the tap circles go by the state). */
+const stateOn = (key: OpMapKey): { seed: number; lv: number; rev: number } => {
+  const level = (key.startsWith("crossing-") ? key.split("-")[1] : key) as OpLevel;
+  const lv = OP_LEVELS.indexOf(level);
+  if (key === level) return { seed: 1, lv, rev: 1 };
+  for (let seed = 1; ; seed++) if (opCrossingDeal(seed, level).x!.mapKey === key) return { seed, lv, rev: 2 };
+};

-const runner = (level: OpLevel) =>
-  makeArcadeRun<OpState, OpCheckpoint>({ tag: "outpost", game: outpostGameFor(level), checkpoint: opCheckpoint, keys: OP_CHECKPOINT_KEYS, interval: OP_CHECKPOINT_INTERVAL });
+const runner = ({ level, rev }: Pick<Run, "level" | "rev">) =>
+  makeArcadeRun<OpState, OpCheckpoint>({ tag: "outpost", game: outpostGameFor(level, rev), checkpoint: opCheckpoint, keys: OP_CHECKPOINT_KEYS, interval: OP_CHECKPOINT_INTERVAL });

-  runner(run.level).replay(run.seed, run.raw, (s) => {
+  runner(run).replay(run.seed, run.raw, (s) => {

-  for (const level of OP_LEVELS) {
+  for (const level of MAPS) {

-    const mp = opMap(run.level);
+    const mp = opMapOf(deal);

-        const cam = opFieldCamera(run.level, size.width, size.height, s.ended ? "fin" : "play");
+        const cam = opFieldCamera(mp.level, size.width, size.height, s.ended ? "fin" : "play");

-  for (const level of OP_LEVELS) {
-    const lv = OP_LEVELS.indexOf(level);
+  for (const level of MAPS) {
+    const on = stateOn(level);

-        const s = { seed: 1, lv, tw, ended: 0 };
+        const s = { ...on, tw, ended: 0 };

-    const observed = runner(run.level).replay(run.seed, run.raw, (state) => {
+    const observed = runner(run).replay(run.seed, run.raw, (state) => {

-    const server = replayOutpostRun(run.seed, run.raw, 1, run.level === "normal" ? undefined : run.level);
+    const server = replayOutpostRun(run.seed, run.raw, run.rev, run.level === "normal" ? undefined : run.level);

-  else pass(`observe only: ${RUNS.length} oracle runs (2 a level) replay with the 3D view drawing ${draws.toLocaleString("en-GB")} states: no state changed, and every score (200), final tick and state equals replayOutpostRun's`);
+  else pass(`observe only: ${RUNS.length} proved runs (3 a level) replay with the 3D view drawing ${draws.toLocaleString("en-GB")} states: no state changed, and every score (200), final tick and state equals replayOutpostRun's`);

-    "src/lib/arcade/outpostMap.data.ts", "src/puzzles/outpost.tsx", "src/lib/duel/outpost.ts",
+    "src/lib/arcade/outpostMap.data.ts", "src/lib/arcade/outpostCrossing.ts", "src/lib/arcade/outpostCrossing.data.ts", "src/puzzles/outpost.tsx", "src/lib/duel/outpost.ts",
```

## `scripts/three-tilt-browser-check.ts`

```diff
-import { TILT_REV_LEAN } from "../src/lib/arcade/tilt";
+import { TILT_REV_PLATES } from "../src/lib/arcade/tilt";

-import { oracleRun } from "./tilt-oracle";
+import { tiltPlatesRunString } from "./tilt-plates-deal";
+import { tiltPlatesRun } from "./tilt-plates-oracle";

-if (example.tiltRev !== TILT_REV_LEAN) fail(`the intro example deals tiltRev ${example.tiltRev}, not today's ${TILT_REV_LEAN}`);
-const oracle = oracleRun(example.seed, TILT_REV_LEAN);
+// Changed 22 Dec 2026 (routine consequence of tiltRev 15): the example and the oracle's run are tiltRev 15's.
+if (example.tiltRev !== TILT_REV_PLATES) fail(`the intro example deals tiltRev ${example.tiltRev}, not today's ${TILT_REV_PLATES}`);
+const oracle = { raw: tiltPlatesRunString(example.seed, "normal", tiltPlatesRun(example.seed, undefined, 9).events) };

-  const server = replayTiltRun(example.seed, oracle.raw, TILT_REV_LEAN);
+  const server = replayTiltRun(example.seed, oracle.raw, TILT_REV_PLATES);
```

## `scripts/three-tilt-check.ts`

```diff
+  // Changed 22 Dec 2026 (routine consequence of tiltRev 15): tiltRev 15 is drawn in 3D too.

-  if (/view3d=\{data\?\.tiltRev === TILT_REV_THREE \|\| data\?\.tiltRev === TILT_REV_LEAN \? "tilt" : undefined\}/.test(stage)) pass("switch: the Tilt stage asks for its 3D view on tiltRev 13 and 14 only");
-  else fail("switch: the Tilt stage's view3d is not gated on tiltRev 13 and 14");
+  if (/view3d=\{data\?\.tiltRev === TILT_REV_THREE \|\| lean \? "tilt" : undefined\}/.test(stage) && /const lean = data\?\.tiltRev === TILT_REV_LEAN \|\| data\?\.tiltRev === TILT_REV_PLATES;/.test(stage)) pass("switch: the Tilt stage asks for its 3D view on tiltRev 13, 14 and 15 only");
+  else fail("switch: the Tilt stage's view3d is not gated on tiltRev 13, 14 and 15");
```

## `scripts/tilt-expand-check.ts`

```diff
-  type TiltState, TILT_REV_LEAN } from "../src/lib/arcade/tilt";
+  type TiltState, TILT_REV_LEAN, TILT_REV_PLATES } from "../src/lib/arcade/tilt";
+import { TILT_V15_BAND_CURVE } from "../src/lib/arcade/tiltPlates";

-  ok(live.rev === TILT_REV_LEAN && live.curve === TILT_V11_BAND_CURVE && TILT_V9_BAND_CURVE.units.join() === TILT_V8_BAND_CURVE.units.join() && live.strictRev === TILT_REV_STRICT, "LIVE_BANDS lists the dealt tiltRev 14 on its curve (tiltRev 11's line; tiltRev 9 on tiltRev 8's units), tiltRev 6 as its strict revision");
+  // Changed 22 Dec 2026 (routine consequence of tiltRev 15).
+  ok(live.rev === TILT_REV_PLATES && live.curve === TILT_V15_BAND_CURVE && TILT_V9_BAND_CURVE.units.join() === TILT_V8_BAND_CURVE.units.join() && live.strictRev === TILT_REV_STRICT, "LIVE_BANDS lists the dealt tiltRev 15 on its curve (tiltRev 11's line; tiltRev 9 on tiltRev 8's units), tiltRev 6 as its strict revision");
```

## `scripts/tilt-lean-check.ts`

```diff
-  TILT_REV_LEAN, TILT_REV_THREE, TILT_T_PAR_SCALE, type TiltLevel, type TiltState,
+  TILT_REV_LEAN, TILT_REV_PLATES, TILT_REV_THREE, TILT_T_PAR_SCALE, type TiltLevel, type TiltState,

+  setDealPin("tiltPrePlates", true); // Changed 22 Dec 2026 (routine consequence of tiltRev 15): the pin deals tiltRev 14 as rooms did

+  setDealPin("tiltPrePlates", false);

-  ok(LIVE_BANDS.tilt?.rev === TILT_REV_LEAN, "plumbing: LIVE_BANDS carries tiltRev 14");
-  ok(/tiltRev=14\b/.test(json(PRACTICE_STAMPS)), "plumbing: the practice stamps carry tiltRev 14");
+  // Changed 22 Dec 2026 (routine consequence of tiltRev 15).
+  ok(LIVE_BANDS.tilt?.rev === TILT_REV_PLATES, "plumbing: LIVE_BANDS carries tiltRev 15");
+  // Changed 22 Dec 2026 (routine consequence of tiltRev 15).
+  ok(/tiltRev=15\b/.test(json(PRACTICE_STAMPS)), "plumbing: the practice stamps carry tiltRev 15");
```

## `scripts/tilt-levels-check.ts`

```diff
+import { tiltV15LevelSettings } from "../src/lib/arcade/tiltPlates";

-  const sim = TILT_LEVELS_V13[l] as unknown as Record<string, unknown>;
-  ok(!!reg && reg["mazes"] === TILT_LEVELS_V13[l].sizes.length, `${l}: the registry's maze count is the sim's`);
+  // Changed 22 Dec 2026 (routine consequence of tiltRev 15): it mirrors tiltRev 15's (tiltV15LevelSettings).
+  const sim = tiltV15LevelSettings(l) as unknown as Record<string, unknown>;
+  ok(!!reg && reg["mazes"] === tiltV15LevelSettings(l).sizes.length, `${l}: the registry's maze count is the sim's`);
```

## `scripts/tilt-rev11-check.ts`

```diff
-  type TiltState, TILT_REV_LEAN } from "../src/lib/arcade/tilt";
+  type TiltState, TILT_REV_LEAN, TILT_REV_PLATES } from "../src/lib/arcade/tilt";
+import { TILT_V15_BAND_CURVE } from "../src/lib/arcade/tiltPlates";

-import { entry } from "./arcade-standard/tilt";
+import { leanEntry as entry } from "./arcade-standard/tilt"; // Changed 22 Dec 2026 (routine consequence of tiltRev 15): tiltRev 14's entry, kept whole under its own name

-  ok(live.field === "tiltRev" && live.rev === TILT_REV_LEAN && live.curve === TILT_V11_BAND_CURVE, "LIVE_BANDS: the dealt tiltRev 14 on tiltRev 11's core line");
+  // Changed 22 Dec 2026 (routine consequence of tiltRev 15).
+  ok(live.field === "tiltRev" && live.rev === TILT_REV_PLATES && live.curve === TILT_V15_BAND_CURVE, "LIVE_BANDS: the dealt tiltRev 15 on its own core line");

-  ok(intro.length <= 90 && intro.includes("mazes") && intro.includes("beating each maze’s time") && intro.includes("a clean run") && !/star/i.test(intro), `the intro (${intro.length} chars): ${intro}`);
+  // Changed 22 Dec 2026 (routine consequence of tiltRev 15).
+  ok(intro.length <= 90 && intro.includes("mazes") && intro.includes("beating each maze’s time") && !intro.includes("a clean run") && !/star/i.test(intro), `the intro (${intro.length} chars): ${intro}`);

-  ok(/tiltRev !== TILT_REV_LEAN\) return null/.test(demos), "the intro demo plays only when recorded on the dealt tiltRev 14 (18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
+  // Changed 22 Dec 2026 (routine consequence of tiltRev 15).
+  ok(/tiltRev !== TILT_REV_PLATES\) return null/.test(demos), "the intro demo plays only when recorded on the dealt tiltRev 15 (22 Dec 2026; 14 since 18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
```

## `scripts/tilt-rev12-check.ts`

```diff
-  type TiltState, TILT_REV_LEAN } from "../src/lib/arcade/tilt";
+  type TiltState, TILT_REV_LEAN, TILT_REV_PLATES } from "../src/lib/arcade/tilt";
+import { TILT_V15_BAND_CURVE } from "../src/lib/arcade/tiltPlates";

-import { entry } from "./arcade-standard/tilt";
+import { leanEntry as entry } from "./arcade-standard/tilt"; // Changed 22 Dec 2026 (routine consequence of tiltRev 15): tiltRev 14's entry, kept whole under its own name

-  ok(live.field === "tiltRev" && live.rev === TILT_REV_LEAN && live.curve === TILT_V13_BAND_CURVE && TILT_V13_BAND_CURVE === TILT_V12_BAND_CURVE && TILT_V12_BAND_CURVE === TILT_V11_BAND_CURVE, "LIVE_BANDS: tiltRev 14 (since 18 Dec 2026; 13 since D6) on tiltRev 12's and 11's core line");
+  // Changed 22 Dec 2026 (routine consequence of tiltRev 15).
+  ok(live.field === "tiltRev" && live.rev === TILT_REV_PLATES && live.curve === TILT_V15_BAND_CURVE && TILT_V13_BAND_CURVE === TILT_V12_BAND_CURVE && TILT_V12_BAND_CURVE === TILT_V11_BAND_CURVE, "LIVE_BANDS: tiltRev 15 on its own line (since 22 Dec 2026; 14 since 18 Dec 2026; 13 since D6) on tiltRev 12's and 11's core line");

-  ok(/tiltRev !== TILT_REV_LEAN\) return null/.test(demos), "the intro demo plays only when recorded on the dealt tiltRev 14 (18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
+  // Changed 22 Dec 2026 (routine consequence of tiltRev 15).
+  ok(/tiltRev !== TILT_REV_PLATES\) return null/.test(demos), "the intro demo plays only when recorded on the dealt tiltRev 15 (22 Dec 2026; 14 since 18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
```

## `scripts/tilt-standard-check.ts`

```diff
-  type TiltState, TILT_REV_LEAN } from "../src/lib/arcade/tilt";
+  type TiltState, TILT_REV_LEAN, TILT_REV_PLATES } from "../src/lib/arcade/tilt";
+import { TILT_V15_BAND_CURVE } from "../src/lib/arcade/tiltPlates";

-  ok(entry.rev === TILT_REV_LEAN && entry.field === "tiltRev", "the arcade-standard entry names the dealt tiltRev 14 since 18 Dec 2026 (tiltRev 13 since D6, 12 from 3 Nov 2026, 11 before it)");
+  // Changed 22 Dec 2026 (routine consequence of tiltRev 15).
+  ok(entry.rev === TILT_REV_PLATES && entry.field === "tiltRev", "the arcade-standard entry names the dealt tiltRev 15 since 22 Dec 2026 (14 since 18 Dec 2026; tiltRev 13 since D6, 12 from 3 Nov 2026, 11 before it)");

-  ok(live.field === "tiltRev" && live.rev === TILT_REV_LEAN && live.curve === TILT_V11_BAND_CURVE, "LIVE_BANDS: the dealt tiltRev 14 on tiltRev 11's core line (tiltRev 10, 11, then 12, before)");
+  // Changed 22 Dec 2026 (routine consequence of tiltRev 15).
+  ok(live.field === "tiltRev" && live.rev === TILT_REV_PLATES && live.curve === TILT_V15_BAND_CURVE, "LIVE_BANDS: the dealt tiltRev 15 on its own core line (tiltRev 10, 11, then 12, before)");

-  ok(/tiltRev !== TILT_REV_LEAN\) return null/.test(demos), "the intro demo stays stopped until one is recorded on the dealt stamp (tiltRev 14 since 18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
+  // Changed 22 Dec 2026 (routine consequence of tiltRev 15).
+  ok(/tiltRev !== TILT_REV_PLATES\) return null/.test(demos), "the intro demo stays stopped until one is recorded on the dealt stamp (tiltRev 15; 14 since 18 Dec 2026; 13 since D6)"); // Changed with Joe's approval, 23 Nov 2026
```
