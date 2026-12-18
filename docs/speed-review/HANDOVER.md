# Merge Captain handover · Speed · draft #734

Branch `claude/redesign-speed-dec-2026-ypo8pm`. The handover commit is the draft head. The final delivery message records the SHA verified against the branch and PR refs.

## Final delta from 72e4b88f9

Only Tenfall’s final celebration CSS changed in the application. The burst grows from 72% to 86% of the board width, with alternating gold and ivory rays. The larger outlined victory caption sits below the burst. The 950 ms animation and static reduced-motion treatment remain. No gameplay geometry, clearance line, tile art, counter, input, clock, grading or generation change.

[390×844 comparison](final/tenfall-victory-390.jpg) · [375×667 comparison](final/tenfall-victory-375.jpg)

Columns show #718, the previous draft head, the revised celebration and reduced motion. The mockup is the available 390×844 reference, fitted proportionally. The final motion column samples the actual CSS animation at 520 ms. The prior capture used a live frame, so ray length also varies by timing. The previous compact capture shows 119 before the header refreshed to the graded 200. Each Practice run used 77 scripted pointer actions against the same deal. All four submitted logs scored 200 without flags. The measured boards remained 390×720 and 375×543. Reduced motion reported no burst animation.

## Work carried forward

- Flash replays the full stamped deal. Gold, traps, false starts and misses agree with grading. An empty run has no victory effect.
- Ascend keeps independent play on new deals, the continuous orange perimeter, simultaneous reshuffles and the missed-number highlight after play. Historical deals keep their earlier presentation.
- Don’t Break the Chain uses calibrated, monotonic room timing on new deals. The compact chain, polished charms and directional sequence remain.
- Bonk and Tenfall retain enlarged boards and corresponding touch and keyboard targets. The crown and hedgehog play before the tally. Tenfall reports the actual shortfall.
- Pull! retains the continuous landscape, grounded box, Clays counter, clean sweep and zero-hit finish. Bang On remains retired.

[Six-game gallery and clips before the last Tenfall adjustment](final/README.md) · [Compatibility and phone checks](revision/README.md) · [Earlier grading, storage and reveal evidence](README.md)

## Pull! score explanation

Normal demo seed `2107625504`, clayRev 13. Replaying the recorded input returned 178 unflagged. All 25 shots hit, with zero birds, all seven pairs and an unbroken 25-hit streak worth 48 streak pips. The raw hit total was 22 orange × 5 + 3 gold × 10 + 10 perfect = 150. The 10 Overcharge credits cannot raise that capped total. The hit curve converts 150 to 110.

| Component | Earned | Maximum | Available |
| --- | ---: | ---: | ---: |
| Mapped hits | 110 | 110 | 0 |
| Quick hits | 33 | 40 | 7 |
| Doubles | 10 | 14 | 4 |
| Streak | 25 | 36 | 11 |
| **Total** | **178** | **200** | **22** |

The base is 110 + 33 = 143. Each clay earns up to seven quick credits. Full credit applies through tick 24 (400 ms) after launch, then falls in integer steps to zero by tick 36 (600 ms). This run earned 126 of 175 raw credits. Normal scales that to floor(126 × 100 / 85) = 148 of 175. The quick part uses 148/175. The doubles and streak parts each use its square, with each award rounded down. No extra targets were needed. The same clean run needs at least 149 raw credits, 23 more than recorded, to receive all three maximums.

| Level | Clays | Minimum raw quick credits for full speed weighting | Server proof seed | Grade |
| --- | ---: | ---: | ---: | ---: |
| Easy | 20 | 119 / 140 | 1481280342 | 200 |
| Normal | 25 | 149 / 175 | 2107625504 | 200 |
| Hard | 30 | 168 / 210 | 1481280342 | 200 |
| Expert | 36 | 167 / 252 | 1481280342 | 200 |

The existing [input proof](../../scripts/d3-speed-oracles.ts) produced one unflagged clayRev 13 run per level through the server grader, including the same Normal deal. It uses ordinary input logs, the game’s reload limits and the repository’s reaction and movement bounds with exact aim. This establishes legal reachability on each difficulty. It does not establish a human recording or guarantee every seed. See the [scoring implementation](../../src/lib/arcade/clayShoot.ts) and [level definitions](../../src/lib/levels/speedLevels.ts).

## Verification and release dependencies

The final targeted runs passed `bun scripts/speed-review.tsx` and `bun scripts/speed-redesign-check.ts` (294/294). The first covered Flash windows, Chain timing and lock, 6,848 reachable Tenfall tile IDs and Bonk centres. No full laptop suite, merge, deployment or stored-data changes.

**Shared intro frame stays with Merge Captain.** IntroStage controls the tray, height and aspect fitting and caps still scale at 1. Remaining intro whitespace belongs to that shared review. The game boards need no resizing to compensate.

**Open check issues.** The earlier room grading check failed one source assertion. The historical Speed demo check failed three source assertions (51/54 passed). Bonk height expectations still use the previous band. The broad fill exemption is a coverage gap. No further gameplay blocker was identified in the targeted evidence. Current demo compatibility was verified locally. Production demo inventory was not inspected or changed.

## Four proposals pending Joe’s approval

These are review text only. Each original patch passed `git apply --check` against the unchanged scripts. Minus lines are the current assertions and plus lines are the exact proposed replacements. No existing assertion, fixture, shared layout policy or lockfile was changed in this pass.

### [Arena fill eligibility](arena.patch)

```diff
--- a/scripts/arcade-play-check.ts
+++ b/scripts/arcade-play-check.ts
@@ -702,5 +702,8 @@
     const [aw, ah] = m.turned ? [spec.height, spec.width] : [spec.width, spec.height];
     // Changed with Joe's approval, 14 Dec 2026 (the Speed redesign's lanes, tenRev 8 and whackRev 7)
-    if (m.fill) {
+    // This probe launches current deals. Never trust a DOM flag to opt out of aspect and scene checks.
+    const lane = game === "tendrop" || game === "whack";
+    if (m.fill !== lane) problems.push(`${at}: ${game} data-arena-fill=${m.fill}, expected ${lane}`);
+    if (lane) {
       if (Math.abs(arena.w - slot.w) > 0.5 || Math.abs(arena.h - slot.h) > 0.5) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} does not fill its slot ${slot.w.toFixed(1)}x${slot.h.toFixed(1)}`);
     } else if (Math.abs(arena.h - (arena.w * ah) / aw) > (m.turned ? 2.5 : 1)) problems.push(`${at}: arena ${arena.w.toFixed(1)}x${arena.h.toFixed(1)} is not the ${aw}:${ah} world aspect${m.turned ? " (turned)" : ""}`);
@@ -713,5 +716,5 @@
     if (Math.abs(arena.x - slot.x - (slot.w - arena.w) / 2) > 0.5) problems.push(`${at}: arena not centred across its slot`);
     if (m.canvas && (Math.abs(m.canvas.w - arena.w) > 1 || Math.abs(m.canvas.h - arena.h) > 1)) problems.push(`${at}: canvas does not fill the arena`);
-    if ((ARENA_SCENE_GAMES as readonly string[]).includes(game) && !m.fill) { // Changed with Joe's approval, 14 Dec 2026 (a filled lane has no scene)
+    if ((ARENA_SCENE_GAMES as readonly string[]).includes(game) && !lane) { // Changed with Joe's approval, 14 Dec 2026 (a filled lane has no scene)
       const sc = m.scene;
       if (!sc || !sc.box) problems.push(`${at}: no arena scene canvas`);
```

### [Bonk height in both geometry checks](revision/bonk-height.patch)

```diff
--- a/scripts/arcade-play-check.ts
+++ b/scripts/arcade-play-check.ts
@@ -487,3 +487,3 @@
 // Ball Tracker: its 36px HUD pill strip since 3 Nov 2026 (BT_HUD_H).
-const ABOVE_PX: Record<string, number> = { snip: 24, tendrop: 56, whack: 10 + 36 * 1.1 + 10 + 4 + 8 + 20 + 8, clayshoot: 26, balltrack: 36 };
+const ABOVE_PX: Record<string, number> = { snip: 24, tendrop: 56, whack: 22 + 8 + 48 + 8, clayshoot: 26, balltrack: 36 };
 /** Games whose strip above the board is in the arena's side panel instead (P4 desktop size PR 1, ballTrack.tsx stripInPanel). (Changed with Joe's approval, 29 Nov 2026) */
--- a/scripts/presentation-geometry-check.tsx
+++ b/scripts/presentation-geometry-check.tsx
@@ -316,4 +316,4 @@
   tendrop: 56,
-  // Bonk: the rule box (10px padding each side, 36px text at line-height 1.1, 2px border each side) and the 20px hit line, 8px gaps.
-  whack: (10 + 36 * 1.1 + 10 + 4) + 8 + 20 + 8,
+  // Bonk: the 22px combo row and 48px rule banner, with two 8px gaps.
+  whack: 22 + 8 + 48 + 8,
   // Pull!: the 12px hit line and 6px pips, 4px gaps.
```

### [Active player counts](active-players.patch)

```diff
--- a/scripts/room-practice-grade-check.ts
+++ b/scripts/room-practice-grade-check.ts
@@ -236,5 +236,14 @@
 // Changed with Joe's approval, 6 Dec 2026 (batch: stage 9's knockout also leaves out knocked-out players).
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
 src(/const \{ gradeRoomAnswer \} = await import\("\.\/roomGrade\.server"\);/.test(server) && !/gradeAnswer\(puzzle, data\.answer/.test(server), "submitAnswerFn grades through gradeRoomAnswer");
```

### [Historical and current demo eligibility](demos.patch)

```diff
--- a/scripts/speed-demos-check.ts
+++ b/scripts/speed-demos-check.ts
@@ -93,15 +93,38 @@
 }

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
