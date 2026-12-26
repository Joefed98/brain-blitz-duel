# Looks check repair: every changed check line

Each block is one file: `-` is the line before, `+` the line after. Made with `git diff -U0` against `claude/gameplay-batch-dec22`.

```diff
diff --git a/.github/ci/shards.ts b/.github/ci/shards.ts
@@ -110 +110,2 @@ export const SHARDS: Record<string, string[]> = {
-    "first-paint-check.ts",
+    "first-paint-check.ts@1/2",
+    "first-paint-check.ts@2/2",
@@ -131,2 +132,3 @@ export const SHARDS: Record<string, string[]> = {
-  // in Chromium, ~4 min) needs Chromium, so it rides on one of the lightest play jobs.
-  play9: ["bottom-clearance-check.ts@4/8", "arcade-device-bottom-check.ts@8/8", "standard-live-check.ts", "countdown-frames-check.ts@3/12"],
+  // in Chromium, ~4 min) needs Chromium, so it rides on one of the lightest play jobs. In thirds since 25 Dec 2026: ~7.5 min
+  // whole now, close to its 600 s limit.
+  play9: ["bottom-clearance-check.ts@4/8", "arcade-device-bottom-check.ts@8/8", "standard-live-check.ts@1/3", "standard-live-check.ts@2/3", "standard-live-check.ts@3/3", "countdown-frames-check.ts@3/12"],
@@ -138 +140 @@ export const SHARDS: Record<string, string[]> = {
-  // home-screen app, ~15-20 s a game with one page load each) in thirds alongside the lighter bottom-clearance parts.
+  // home-screen app, ~15-20 s a game with one page load each) in sixths (25 Dec 2026; in thirds a part passed 300 s), two alongside the lighter bottom-clearance parts.
@@ -141 +143 @@ export const SHARDS: Record<string, string[]> = {
-  play11: ["bottom-clearance-check.ts@6/8", "arcade-fill-check.ts@1/3", "beta-extras-check.ts", "countdown-frames-check.ts@5/12"],
+  play11: ["bottom-clearance-check.ts@6/8", "arcade-fill-check.ts@1/6", "arcade-fill-check.ts@4/6", "beta-extras-check.ts", "countdown-frames-check.ts@5/12"],
@@ -144 +146 @@ export const SHARDS: Record<string, string[]> = {
-  play12: ["bottom-clearance-check.ts@7/8", "arcade-fill-check.ts@2/3", "chat-notice-check.tsx", "countdown-frames-check.ts@6/12"],
+  play12: ["bottom-clearance-check.ts@7/8", "arcade-fill-check.ts@2/6", "arcade-fill-check.ts@5/6", "chat-notice-check.tsx", "countdown-frames-check.ts@6/12"],
@@ -149 +151 @@ export const SHARDS: Record<string, string[]> = {
-  play13: ["bottom-clearance-check.ts@8/8", "arcade-fill-check.ts@3/3", "play-tab-shift-check.ts", "celebrations-check.tsx", "countdown-frames-check.ts@7/12"],
+  play13: ["bottom-clearance-check.ts@8/8", "arcade-fill-check.ts@3/6", "arcade-fill-check.ts@6/6", "play-tab-shift-check.ts", "celebrations-check.tsx", "countdown-frames-check.ts@7/12"],
@@ -152 +154 @@ export const SHARDS: Record<string, string[]> = {
-  // desktop-geometry-check (17 Oct 2026: PC and laptop browsers at four sizes and while resizing, ~2-3 min with its
+  // desktop-geometry-check (17 Oct 2026: PC and laptop browsers at four sizes and while resizing, in thirds since 25 Dec 2026: ~6 min whole with its
@@ -155 +157 @@ export const SHARDS: Record<string, string[]> = {
-  play14: ["room-extras-check.ts", "desktop-geometry-check.tsx", "room-16-check.ts", "countdown-preview-check.ts@2/2", "countdown-frames-check.ts@8/12"],
+  play14: ["room-extras-check.ts", "desktop-geometry-check.tsx@1/3", "desktop-geometry-check.tsx@2/3", "desktop-geometry-check.tsx@3/3", "room-16-check.ts", "countdown-preview-check.ts@2/2", "countdown-frames-check.ts@8/12"],
@@ -172 +174,2 @@ export const SHARDS: Record<string, string[]> = {
-  play17: ["share-check.ts", "number-demos-check.ts@1/2", "goal-line-check.ts@1/3", "goal-line-check.ts@2/3", "goal-line-check.ts@3/3", "countdown-frames-check.ts@9/12", "practice-flow-check.ts@3/5", "room-go-check.ts@3/3"],
+  // signed-finish-check (25 Dec 2026: five games' own signed finishes, won and lost for real, ~5 min whole) in halves, here and on play19.
+  play17: ["share-check.ts", "number-demos-check.ts@1/2", "goal-line-check.ts@1/3", "goal-line-check.ts@2/3", "goal-line-check.ts@3/3", "countdown-frames-check.ts@9/12", "practice-flow-check.ts@3/5", "room-go-check.ts@3/3", "signed-finish-check.ts@1/2"],
@@ -181 +184 @@ export const SHARDS: Record<string, string[]> = {
-  play19: ["demo-intro-check.ts@5/6", "replay-board-check.ts", "arcade-device-bottom-check.ts@4/8", "countdown-frames-check.ts@11/12"],
+  play19: ["demo-intro-check.ts@5/6", "replay-board-check.ts", "arcade-device-bottom-check.ts@4/8", "countdown-frames-check.ts@11/12", "signed-finish-check.ts@2/2"],
@@ -183 +186,2 @@ export const SHARDS: Record<string, string[]> = {
-  // every practice pack, plays three games offline, uploads the queue and swaps in a new build's worker (~5 min).
+  // every practice pack, plays three games offline, uploads the queue and swaps in a new build's worker; in halves since 26 Dec 2026
+  // (every game's own finish now plays first, so the whole check came close to its 900 s limit).
@@ -185 +189 @@ export const SHARDS: Record<string, string[]> = {
-  play20: ["offline-check.ts", "arcade-device-bottom-check.ts@5/8", "number-demos-check.ts@2/2", "practice-flow-check.ts@2/5", "practice-flow-check.ts@5/5", "room-go-check.ts@2/3"],
+  play20: ["offline-check.ts@1/2", "offline-check.ts@2/2", "arcade-device-bottom-check.ts@5/8", "number-demos-check.ts@2/2", "practice-flow-check.ts@2/5", "practice-flow-check.ts@5/5", "room-go-check.ts@2/3"],
@@ -224 +228 @@ export const SHARDS: Record<string, string[]> = {
-  // desktop modes at 1440x900, ~3-4 min each with its dev server), desktop-fairness-check (~2 min), and
+  // desktop modes at 1440x900, ~3-4 min each with its dev server), desktop-fairness-check (~2 min a half since 25 Dec 2026), and
@@ -232,4 +236,4 @@ export const SHARDS: Record<string, string[]> = {
-  play22: ["desktop-layout-check.ts@1/3", "desktop-fairness-check.ts", "arena-world-check.ts@1/4", "names-fit-check.ts@1/6", "names-fit-check.ts@5/6"],
-  play23: ["desktop-layout-check.ts@2/3", "desktop-layout-check.ts@3/3", "arena-world-check.ts@2/4", "names-fit-check.ts@2/6", "names-fit-check.ts@6/6"],
-  play24: ["arcade-play-desktop-check.ts@1/2", "arena-world-check.ts@3/4", "card-art-fit-check.tsx@1/2", "names-fit-check.ts@3/6", "countdown-frames-check.ts@12/12"],
-  play25: ["arcade-play-desktop-check.ts@2/2", "arena-world-check.ts@4/4", "card-art-fit-check.tsx@2/2", "names-fit-check.ts@4/6"],
+  play22: ["desktop-layout-check.ts@1/3", "desktop-fairness-check.ts@1/2", "desktop-fairness-check.ts@2/2", "arena-world-check.ts@1/8", "arena-world-check.ts@5/8", "names-fit-check.ts@1/6", "names-fit-check.ts@5/6"],
+  play23: ["desktop-layout-check.ts@2/3", "desktop-layout-check.ts@3/3", "arena-world-check.ts@2/8", "arena-world-check.ts@6/8", "names-fit-check.ts@2/6", "names-fit-check.ts@6/6"],
+  play24: ["arcade-play-desktop-check.ts@1/2", "arena-world-check.ts@3/8", "arena-world-check.ts@7/8", "card-art-fit-check.tsx@1/2", "names-fit-check.ts@3/6", "countdown-frames-check.ts@12/12"],
+  play25: ["arcade-play-desktop-check.ts@2/2", "arena-world-check.ts@4/8", "arena-world-check.ts@8/8", "card-art-fit-check.tsx@2/2", "names-fit-check.ts@4/6"],
@@ -252,0 +257,2 @@ export const SHARDS: Record<string, string[]> = {
+    // overcharge-o2-check (24 Dec 2026): Spacewalk's 800 opening courses took ~4.5 min whole, in quarters of about a minute.
+    "overcharge-o2-check.ts@1/4",
@@ -283 +289,3 @@ export const SHARDS: Record<string, string[]> = {
-    "arcade-self-replay-check.ts@1/4",
+    // In eighths since 24 Dec 2026 (629 entries, about 354 when it went to quarters: a quarter ran past 300 s).
+    "arcade-self-replay-check.ts@1/8",
+    "arcade-self-replay-check.ts@5/8",
@@ -318,0 +327 @@ export const SHARDS: Record<string, string[]> = {
+    "overcharge-o2-check.ts@2/4",
@@ -323,2 +332,6 @@ export const SHARDS: Record<string, string[]> = {
-    // arcade-fx-check in thirds (3 Nov 2026: Curl Champ's, Apex's and Cue Ball's runs took the whole check past 5 min locally).
-    "arcade-fx-check.ts@2/3",
+    // arcade-fx-check in sixths (25 Dec 2026; thirds since 3 Nov 2026): a third with every new game in it ran 192-300 s on a busy 4-core machine.
+    "arcade-fx-check.ts@2/6",
+    "arcade-fx-check.ts@5/6",
+    // Outpost (25 Dec 2026): every level's 200 runs and its builds without a special, past 5 min whole, in quarters of about a minute or two.
+    "outpost-check.ts@1/4",
+    "outpost-check.ts@2/4",
@@ -361 +374,2 @@ export const SHARDS: Record<string, string[]> = {
-    "arcade-self-replay-check.ts@2/4",
+    "arcade-self-replay-check.ts@2/8",
+    "arcade-self-replay-check.ts@6/8",
@@ -398,0 +413 @@ export const SHARDS: Record<string, string[]> = {
+    "overcharge-o2-check.ts@3/4",
@@ -476,0 +492 @@ export const SHARDS: Record<string, string[]> = {
+    "overcharge-o2-check.ts@4/4",
@@ -480 +496,2 @@ export const SHARDS: Record<string, string[]> = {
-    "arcade-self-replay-check.ts@3/4",
+    "arcade-self-replay-check.ts@3/8",
+    "arcade-self-replay-check.ts@7/8",
@@ -536 +553,2 @@ export const SHARDS: Record<string, string[]> = {
-    "arcade-self-replay-check.ts@4/4",
+    "arcade-self-replay-check.ts@4/8",
+    "arcade-self-replay-check.ts@8/8",
@@ -783 +801 @@ export const SHARDS: Record<string, string[]> = {
-    // The Attention redesign's ladders (14 Dec 2026): the maze's part plays 480 mazes, ~4 min locally; the other two ~10 s.
+    // The Attention redesign's ladders (14 Dec 2026): the maze's part deals 240 mazes, ~2 min locally; the other two ~10 s.
@@ -804,2 +822,5 @@ export const SHARDS: Record<string, string[]> = {
-    // arcade-fx-check in thirds (3 Nov 2026: Curl Champ's, Apex's and Cue Ball's runs took the whole check past 5 min locally).
-    "arcade-fx-check.ts@1/3",
+    // arcade-fx-check in sixths (25 Dec 2026; thirds since 3 Nov 2026): a third with every new game in it ran 192-300 s on a busy 4-core machine.
+    "arcade-fx-check.ts@1/6",
+    "arcade-fx-check.ts@4/6",
+    "outpost-check.ts@3/4",
+    "outpost-check.ts@4/4",
@@ -845,2 +866,3 @@ export const SHARDS: Record<string, string[]> = {
-    // arcade-fx-check in thirds (3 Nov 2026: Curl Champ's, Apex's and Cue Ball's runs took the whole check past 5 min locally).
-    "arcade-fx-check.ts@3/3",
+    // arcade-fx-check in sixths (25 Dec 2026; thirds since 3 Nov 2026): a third with every new game in it ran 192-300 s on a busy 4-core machine.
+    "arcade-fx-check.ts@3/6",
+    "arcade-fx-check.ts@6/6",
diff --git a/scripts/answer-board-size-check.ts b/scripts/answer-board-size-check.ts
@@ -56,0 +57,6 @@ const types = ACTIVE_PUZZLE_TYPES.filter((t) => puzzleInfo(t).category !== "arca
+/**
+ * The signed looks' own boards (added 25 Dec 2026, Joe's standing rule). Before, these were not known as boards, so the check read
+ * nothing (Interlock, Swapword), one car (Gridlock) or only what lies inside the board's edge (Pipeline, Box Six, Round Trip, whose
+ * legend main drew inside the measured picture). The minimum each is held to is unchanged.
+ */
+const LOOK_BOARDS = ".il-board, [data-sw-board], [data-unblock-reveal-step], .pl-board, .killer-face, [data-rt-frame]";
@@ -94 +100 @@ async function measure(type: string, viewport: ThemeViewport, scenario: (typeof
-        page.evaluate(() => {
+        page.evaluate((lookBoards) => {
@@ -115,0 +122 @@ async function measure(type: string, viewport: ThemeViewport, scenario: (typeof
+                child.matches(lookBoards) ||
@@ -138 +145 @@ async function measure(type: string, viewport: ThemeViewport, scenario: (typeof
-        });
+        }, LOOK_BOARDS);
diff --git a/scripts/arcade-batch1-check.ts b/scripts/arcade-batch1-check.ts
@@ -261 +261,2 @@ const crossIntro = INTRO_SCORE.cross;
-ok(crossIntro.includes(`Up to ${roundMaxFor("cross")}`) && /cross/i.test(crossIntro) && /no-stop streak/.test(crossIntro), "Spacewalk intro states crossing, the no-stop streak, up to its maximum (crossRev 11)");
+// Changed 24 Dec 2026 (Joe's standing rule): crossRev 18 (22 Dec 2026, the cargo run) states the five cargoes, the decks, clean trips and speed.
+ok(crossIntro.includes(`Up to ${roundMaxFor("cross")}`) && /five cargoes/.test(crossIntro) && /decks/.test(crossIntro) && /clean trips/.test(crossIntro) && /speed/.test(crossIntro), "Spacewalk intro states the five cargoes, the decks, clean trips and speed, up to its maximum (crossRev 18)");
diff --git a/scripts/arcade-batch3-check.ts b/scripts/arcade-batch3-check.ts
@@ -20 +20 @@ import { INTRO_SCORE } from "../src/lib/duel/introScore";
-import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
+import { INTRO_SHORT, PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
@@ -137 +137,2 @@ section("legacy identity");
-ok(playRevOf("wavefront", generateWavefront().wavRev) === WAV_REV_TUNEC + 6 && playRevOf("breaker", generateBreaker().brkRev) === BRK_REV_TUNEF + 5 && playRevOf("burst", generateBurst().burstRev) === BURST_REV_BAND + 7 && playRevOf("swing", generateSwing().swingRev) === SWING_REV_TUNEC + 12, "new rounds are stamped with the score-band revisions (the batch-3 rules plus the Oct 2026 bands; Tuning A then Tuning C for Wavefront and Grappler, Wavefront's wavRev 11, Fission's burstRev 9 and Breaker's brkRev 10 after the phone notes, Tuning F's spread stars, taller worlds batch 3's taller cavern, the 200 expansion's swingRev 13 and the assault course's swingRev 14, the swinging course's swingRev 15 its dark ledge runs' swingRev 16 and its sliding hooks' swingRev 17 and the bigger hero's swingRev 18, then D5's ladder's swingRev 19, for Grappler, swing-x200-check, swing-assault-check, swing-rework-check, swing-dark-check and swing-slide-check; Breaker brkRev 4 adds Tuning B's 3.5 s Fireball, brkRev 5 Tuning F's 2.5 s one, arcade-tuning-f-check)");
+// Changed 24 Dec 2026 (Joe's standing rule): rooms deal swingRev 22, the race with the bigger Captain (swing-race-check, action-hero-check).
+ok(playRevOf("wavefront", generateWavefront().wavRev) === WAV_REV_TUNEC + 6 && playRevOf("breaker", generateBreaker().brkRev) === BRK_REV_TUNEF + 5 && playRevOf("burst", generateBurst().burstRev) === BURST_REV_BAND + 7 && playRevOf("swing", generateSwing().swingRev) === SWING_REV_TUNEC + 15, "new rounds are stamped with the score-band revisions (the batch-3 rules plus the Oct 2026 bands; Tuning A then Tuning C for Wavefront and Grappler, Wavefront's wavRev 11, Fission's burstRev 9 and Breaker's brkRev 10 after the phone notes, Tuning F's spread stars, taller worlds batch 3's taller cavern, the 200 expansion's swingRev 13 and the assault course's swingRev 14, the swinging course's swingRev 15 its dark ledge runs' swingRev 16 and its sliding hooks' swingRev 17 and the bigger hero's swingRev 18, then D5's ladder's swingRev 19 and the race's swingRev 22, for Grappler, swing-x200-check, swing-assault-check, swing-rework-check, swing-dark-check and swing-slide-check; Breaker brkRev 4 adds Tuning B's 3.5 s Fireball, brkRev 5 Tuning F's 2.5 s one, arcade-tuning-f-check)");
@@ -233,2 +234,4 @@ if (want("wavefront")) {
-  ok(!/block/i.test(text) && /armoured ship/.test(text), "Wavefront text says armoured ships, never blocks");
-  ok(/90 s/.test(PUZZLE_INSTRUCTIONS.wavefront.goal), "the intro says 90 seconds");
+  // Changed 24 Dec 2026 (Joe's standing rule): wavRev 19's help names the armour as "a plate that takes one more hit"; before: /armoured ship/.
+  ok(!/block/i.test(text) && /armour/.test(text) && /plate that takes one more hit/.test(text), "Wavefront text says what armour is, never blocks");
+  // Changed 24 Dec 2026 (Joe's standing rule): wavRev 19 says it with the ways a run ends; before: in the goal line.
+  ok(/90 seconds are up/.test(text), "the help says 90 seconds");
@@ -237 +240,2 @@ if (want("wavefront")) {
-  ok(/Destroy the boss fast for up to 10 more|a fast boss kill/.test(INTRO_SCORE.wavefront), "intro: destroying the boss fast scores more (Tuning C)");
+  // Changed 24 Dec 2026 (Joe's standing rule): wavRev 19's line gives the mothership and the speed their own points; before: /Destroy the boss fast for up to 10 more|a fast boss kill/.
+  ok(/mothership 20, speed 10/.test(INTRO_SCORE.wavefront), "intro: destroying the mothership, and fast, scores more");
@@ -301 +305,2 @@ if (want("breaker")) {
-  ok(/×3/.test(help) && /shots/.test(help) && !/×5 balls/.test(help), "help names ×3 shots, not ×5 balls");
+  // Changed 24 Dec 2026 (Joe's standing rule): brkRev 16's multi-balls are the Double Ball and the Triple Ball; before: "×3" and "shots".
+  ok(/Triple Ball \(up to 3 balls\)/.test(help) && !/×5 balls/.test(help) && !/5 balls/.test(help), "help names a Triple Ball of up to 3 balls, not ×5 balls");
@@ -354 +359,2 @@ if (want("burst")) {
-  ok(/atoms/.test(INTRO_SCORE.burst) && /fast wave clears and golden atoms/.test(INTRO_SCORE.burst) && /lives cost/.test(INTRO_SCORE.burst), "intro: atoms, lives and the burstRev 10 parts (score bands, then the standard)");
+  // Changed 24 Dec 2026 (Joe's standing rule): burstRev 18 scores the five waves, clear speed and accuracy, and a touch costs no points; before: atoms, golden atoms, "lives cost".
+  ok(/five waves/.test(INTRO_SCORE.burst) && /clear speed adds 30/.test(INTRO_SCORE.burst) && /accuracy 20/.test(INTRO_SCORE.burst) && /A touch costs a life, never points/.test(PUZZLE_INSTRUCTIONS.burst.how.map((h) => h.action).join(" ")), "intro: the five waves, clear speed and accuracy, and the help says a touch costs no points");
@@ -444,2 +450,6 @@ for (const type of (["wavefront", "swing", "breaker", "burst"] as const).filter(
-  for (const line of intro) ok(`${line.action} ${line.detail}`.length <= 46, `${type}: intro HOW line fits one line: ${line.action} ${line.detail}`);
-  ok(help.goal.length <= 34, `${type}: intro GOAL fits one line: ${help.goal}`);
+  // Changed 24 Dec 2026 (Joe's standing rule): the intro shows one short HOW line and the short goal (PuzzleInstructions.tsx), so those are measured at the same limits; before: every help HOW line <= 46 and help.goal <= 34.
+  const first = intro[0]!;
+  const shownHow = INTRO_SHORT[type]?.how ?? `${first.action} ${first.detail}`;
+  const shownGoal = INTRO_SHORT[type]?.goal ?? help.goal;
+  ok(shownHow.length > 0 && shownHow.length <= 46, `${type}: intro HOW line fits one line: ${shownHow}`);
+  ok(shownGoal.length > 0 && shownGoal.length <= 34, `${type}: intro GOAL fits one line: ${shownGoal}`);
diff --git a/scripts/arcade-device-bottom-check.ts b/scripts/arcade-device-bottom-check.ts
@@ -94 +94 @@ import { columnFoot } from "./full-table-lib";
-import { practiceGameUrl, showPracticeSide } from "./practice-side-lib";
+import { practiceGameUrl, warmRound } from "./practice-side-lib";
@@ -755 +755,2 @@ async function main() {
-      await warmUp(browser, `${origin}/practice`, (page) => showPracticeSide(page, first, 180_000).then(() => page.getByRole("button", { name: gameDisplayName(first), exact: true }).first().waitFor({ timeout: 180_000 })), { verbose: VERBOSE });
+      // Changed 25 Dec 2026 (as arcade-play-check since 1 Dec): warm the first game's round, not just its tile.
+      await warmUp(browser, practiceGameUrl(origin, first), (page) => warmRound(page), { verbose: VERBOSE });
diff --git a/scripts/arcade-fill-check.ts b/scripts/arcade-fill-check.ts
@@ -21 +21 @@
- * Each game loads once (~15 s); --part=k/n checks every n-th game from the k-th (CI runs it in thirds).
+ * Each game loads once (~15 s); --part=k/n checks every n-th game from the k-th (CI runs it in sixths).
@@ -39 +39 @@ import { BROWSER, DEVICE_INIT, IPHONE11_APP, emulateDevice, type DeviceConfig }
-import { practiceGameUrl, showPracticeSide } from "./practice-side-lib";
+import { practiceGameUrl, warmRound } from "./practice-side-lib";
@@ -294 +294,2 @@ async function main() {
-    await warmUp(browser, `${origin}/practice`, (page) => showPracticeSide(page, games[0]!, 180_000).then(() => page.getByRole("button", { name: gameDisplayName(games[0]!), exact: true }).first().waitFor({ timeout: 180_000 })), { verbose: VERBOSE });
+    // Changed 25 Dec 2026 (as arcade-play-check since 1 Dec): warm the first game's round, not just its tile.
+    await warmUp(browser, practiceGameUrl(origin, games[0]!), (page) => warmRound(page), { verbose: VERBOSE });
@@ -314,0 +316,3 @@ async function main() {
+        // Changed under Joe's standing rule, 25 Dec 2026 (the signed start flow, 24 Dec): the intro's last picture stays over the
+        // arena until its first frame (startGate.ts), so the clock stops only once it has gone; before, 390x844 judged the intro.
+        await page.waitForSelector(".round-intro", { state: "detached", timeout: 30_000 });
@@ -316,0 +321,3 @@ async function main() {
+        // As for the home-screen app below: a canvas resized just before the clock stopped is blank until the game's next frame.
+        await page.clock.runFor(50);
+        await page.waitForTimeout(100);
diff --git a/scripts/arcade-fx-check.ts b/scripts/arcade-fx-check.ts
@@ -19 +19 @@
- *  also runs sections 2 and 3 (a few seconds). Together the parts check exactly what one whole run does. CI runs thirds
+ *  also runs sections 2 and 3 (a few seconds). Together the parts check exactly what one whole run does. CI runs sixths
diff --git a/scripts/arcade-lowend-check.ts b/scripts/arcade-lowend-check.ts
@@ -41 +40,0 @@ import { MIN_FRAMES, SETTLE_MS, SLOW_SHARE, SLOW_WORK_MS, STALL_MS, WINDOW_MS, w
-import { gameDisplayName } from "../src/lib/duel/gameNames";
@@ -44 +43 @@ import { measure, startServer, type StepDown } from "./arcade-perf";
-import { showPracticeSide } from "./practice-side-lib";
+import { practiceGameUrl, warmRound } from "./practice-side-lib";
@@ -162 +161,2 @@ async function main() {
-    await warmUp(browser, `${origin}/practice`, (page) => showPracticeSide(page, FAST_GAME, 180_000).then(() => page.getByRole("button", { name: gameDisplayName(FAST_GAME as never), exact: true }).first().waitFor({ timeout: 180_000 })));
+    // Changed 25 Dec 2026 (as arcade-play-check since 1 Dec): warm the first game's round, not just its tile.
+    await warmUp(browser, practiceGameUrl(origin, FAST_GAME), (page) => warmRound(page));
diff --git a/scripts/arcade-review-fixes-check.ts b/scripts/arcade-review-fixes-check.ts
@@ -34 +33,0 @@ import { bubCellX, bubCellY, bubMineNearest, BUB_COLS, BUB_V11_MINE_POPS } from
-import { hoverGoldHudText } from "../src/lib/arcade/hover.renderer";
@@ -198 +197,2 @@ check(tpStuckLines({ ended: 3 })?.join(" ") === "NO PLAYS LEFT" && tpStuckLines(
-check(hoverGoldHudText({ stars: 4, totalStars: 10 }) === "GOLD STARS 4/10" && /text: hoverGoldHudText\(state\)/.test(read("src/lib/arcade/hover.renderer.ts")), "Hover: the HUD names the gold stars it counts");
+// Changed 24 Dec 2026 (Joe's standing rule): the signed Retro HUD writes the count in its right column, "GOLD" over "4/10" (hoverRev 16 has no stars and no row).
+check(/if\(state\.totalStars\) right\.push\(\["GOLD", \(state\.stars \?\? 0\)\+"\/"\+state\.totalStars, STAR_GOLD\]\)/.test(read("src/lib/arcade/hover.renderer.ts")), "Hover: the HUD names the gold stars it counts");
diff --git a/scripts/arcade-self-replay-check.ts b/scripts/arcade-self-replay-check.ts
@@ -1937 +1937,6 @@ const ENTRY_COST: Record<number, number> = {
-  348: 0.2, 349: 0.3, 350: 0.3, 351: 13.6, 352: 40.0, 353: 0.5,
+  348: 0.2, 349: 0.3, 350: 0.3, 351: 13.6, 352: 40.0, 353: 0.5,  // Changed 24 Dec 2026 (the looks check repair): every entry over 1.5 s added since, measured at 40 runs with two other parts
+  // running, so eight parts balance (~150-200 s each beside two others; the quarters had grown past 300 s). Costs only group the parts.
+  156: 1.8, 157: 4.1, 164: 1.9, 218: 2.2, 226: 1.7, 250: 2.1, 263: 1.6, 362: 2.3, 365: 39.9, 377: 4.0, 380: 2.2, 381: 2.1,
+  401: 1.7, 403: 4.1, 422: 17.1, 423: 28.6, 434: 42.8, 435: 71.8, 440: 2.4, 485: 2.2, 488: 6.9, 489: 15.9, 490: 12.0,
+  531: 10.8, 532: 2.8, 533: 4.2, 543: 2.9, 544: 14.0, 545: 27.9, 547: 3.7, 550: 2.7, 551: 3.0, 555: 4.8, 556: 2.6,
+  557: 7.5, 558: 4.9, 587: 8.8, 588: 2.0, 589: 1.6, 599: 8.2, 600: 1.6, 603: 2.5, 604: 4.3, 608: 17.4, 615: 2.6, 627: 1.7,
diff --git a/scripts/arcade-tuning-a-check.ts b/scripts/arcade-tuning-a-check.ts
@@ -83 +83,3 @@ import { generateOrbit, generateSkyline, generateSwing, generateTilt, generateWa
-import { skylineGameFor, SKYLINE_REV_EXPAND, SKYLINE_REV_STD, SKYLINE_REV_TALL } from "../src/lib/arcade/skyline";
+import { skylineGameFor, SKYLINE_REV_EXPAND, SKYLINE_REV_PAIRS, SKYLINE_REV_STD, SKYLINE_REV_TALL } from "../src/lib/arcade/skyline";
+import { SWING_REV_HERO } from "../src/lib/arcade/swingRace";
+import { withDealOptions } from "../src/lib/duel/dealEra";
@@ -135 +137,2 @@ if (want("skyline")) {
-  ok(generateSkyline().skylineRev === SKYLINE_REV_STD + 4, "new High Rise rounds are dealt skylineRev 13 (skylineRev 9's play with lives, the arcade scoring standard)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  // Changed 25 Dec 2026 (Joe's standing rule): rooms deal skylineRev 15 (the planned pairs, 22 Dec 2026), and skylineRev 13 still deals under its own era's pin; before: generateSkyline().skylineRev === SKYLINE_REV_STD + 4 on the live deal.
+  ok(generateSkyline().skylineRev === SKYLINE_REV_PAIRS && withDealOptions({ pins: ["skylinePreGold"] }, () => generateSkyline()).skylineRev === SKYLINE_REV_STD + 4, "new High Rise rounds are dealt skylineRev 15 (the planned pairs); skylinePreGold deals skylineRev 13 (skylineRev 9's play with lives, the arcade scoring standard)"); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
@@ -237 +240,2 @@ if (want("wavefront")) {
-  ok(help.how.some((h) => /triangle, a circle, a pentagon and an octagon/.test(h.detail)), "the help names the shapes");
+  // Changed 25 Dec 2026 (Joe's standing rule): wavRev 19's formations are ships behind lettered leaders, not shapes, so the help names each leader; before: /triangle, a circle, a pentagon and an octagon/.
+  ok(help.how.some((h) => /O shields its ships.*A gives each a plate.*V makes them dive.*F makes them fire faster/.test(h.detail)), "the help names the four leaders by their letters");
@@ -370 +374,2 @@ if (want("swing")) {
-  ok(playRevOf("swing", generateSwing().swingRev) === SWING_REV_TUNED + 13, "new Grappler rounds are stamped swingRev 19 (the ladder, after swingRev 6, 7, 8, 9, 13, 14, 15, 16, 17 and 18)");
+  // Changed 25 Dec 2026 (Joe's standing rule): rooms deal swingRev 22 (the race with the bigger Captain, 24 Dec 2026); before: playRevOf("swing", …) === SWING_REV_TUNED + 13.
+  ok(playRevOf("swing", generateSwing().swingRev) === SWING_REV_HERO, "new Grappler rounds are stamped swingRev 22 (the race, after swingRev 6, 7, 8, 9, 13 to 19 and 21)");
diff --git a/scripts/arcade-tuning-c-check.ts b/scripts/arcade-tuning-c-check.ts
@@ -56 +56,3 @@ import { flipGameFor, flipWarpAmp, FLIP_BAND_CURVE, FLIP_REV, FLIP_REV_BAND, FLI
-import { beatGameFor, BEAT_BAND_CURVE, BEAT_REV_BAND, BEAT_REV_TUNEC, BEAT_REV_TUNEF, BEAT_STD_SPEC, BEAT_V4_BAND_CURVE, BEAT_STD_SPEC_V13 } from "../src/lib/arcade/beat";
+import { beatGameFor, BEAT_BAND_CURVE, BEAT_REV_BAND, BEAT_REV_TUNEC, BEAT_REV_TUNEF, BEAT_STD_SPEC, BEAT_V4_BAND_CURVE } from "../src/lib/arcade/beat";
+import { BEAT_SONG_STD } from "../src/lib/arcade/beatSong";
+import { SWING_REV_HERO } from "../src/lib/arcade/swingRace";
@@ -201 +203,2 @@ section("New rounds carry the Tuning C stamps; Junction is practice only");
-    ["swing", playRevOf("swing", generateSwing().swingRev), SWING_REV_TUNEC + 12],
+    // Changed 25 Dec 2026 (Joe's standing rule): rooms deal swingRev 22 (the race with the bigger Captain, 24 Dec 2026); before: SWING_REV_TUNEC + 12.
+    ["swing", playRevOf("swing", generateSwing().swingRev), SWING_REV_HERO],
@@ -294 +297,2 @@ section("Grappler, Hover, Rainbow Bridge and Tempo: same play, new curves");
-  ok(hasScorePart(SWING_V20_HELP.score, "Course", 110) && hasScorePart(PUZZLE_INSTRUCTIONS.inkbridge.score, "Coins potted", 120) && PUZZLE_INSTRUCTIONS.beat.score.includes(stdHelpLines(BEAT_STD_SPEC_V13)), "the \"?\" help states the parts rooms deal");
+  // Changed 25 Dec 2026 (Joe's standing rule): Tempo's help reads beatRev 16's spec and Grappler's live help is the race's (Course 150, Speed 50), both read here beside the archived swingRev 20 help; before: beat.score.includes(stdHelpLines(BEAT_STD_SPEC_V13)).
+  ok(hasScorePart(SWING_V20_HELP.score, "Course", 110) && hasScorePart(PUZZLE_INSTRUCTIONS.swing.score, "Course", 150) && hasScorePart(PUZZLE_INSTRUCTIONS.swing.score, "Speed", 50) && hasScorePart(PUZZLE_INSTRUCTIONS.inkbridge.score, "Coins potted", 120) && PUZZLE_INSTRUCTIONS.beat.score.includes(stdHelpLines(BEAT_SONG_STD)), "the \"?\" help states the parts rooms deal");
@@ -388 +392,2 @@ if (want("flip")) {
-  ok(PUZZLE_INSTRUCTIONS.flip.how.some((h) => h.detail.includes("From 10 seconds")), "the intro says the corridor bends from 10 seconds");
+  // Changed 25 Dec 2026 (Joe's standing rule): rooms deal flipRev 16, the cave of 40 gates (no bending corridor), so the words say its gates and landings; before: h.detail.includes("From 10 seconds").
+  ok(/the cave.s 40 gates/.test(PUZZLE_INSTRUCTIONS.flip.goal) && PUZZLE_INSTRUCTIONS.flip.how.some((h) => h.action === "Gates:" && h.detail.includes("each one leaves a way through")) && !PUZZLE_INSTRUCTIONS.flip.how.some((h) => h.detail.includes("From 10 seconds")), "the intro and help say the cave's 40 gates, each with a way through, and no bending corridor");
diff --git a/scripts/arcade-tuning-e-check.ts b/scripts/arcade-tuning-e-check.ts
@@ -179 +179 @@ section("New rounds carry the Tuning E stamps; one world per stored revision");
-  ok(generateSkyline().skylineRev === SKYLINE_REV_STD + 4, `skyline: rooms deal skylineRev ${SKYLINE_REV_STD + 4} (skylineRev ${SKYLINE_REV_STD}'s play, the arcade scoring standard, after skylineRev ${SKYLINE_REV_LIFT} and ${SKYLINE_REV_TALL})`); // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+  ok(generateSkyline().skylineRev === SKYLINE_REV_STD + 6, `skyline: rooms deal skylineRev ${SKYLINE_REV_STD + 6} (the steel pairs, after skylineRev ${SKYLINE_REV_STD}'s arcade scoring standard, ${SKYLINE_REV_LIFT} and ${SKYLINE_REV_TALL})`); // Changed 24 Dec 2026 (Joe's standing rule): skylineRev 15 (22 Dec 2026) is dealt; before: + 4, skylineRev 13
@@ -475 +475,2 @@ section("Intro and \"?\" help");
-const WORLD_LINE = { skyline: /^Taller view/, snake: /^Field:/, snip: /^Taller courses/, hover: /^Sky:/ } as const;
+// Changed 24 Dec 2026 (Joe's standing rule): High Rise's help is skylineRev 15's: it says how high the tower goes ("The end: the run ends at 40 floors") where it said "Taller view".
+const WORLD_LINE = { skyline: /^The end/, snake: /^Field:/, snip: /^Taller courses/, hover: /^Sky:/ } as const;
diff --git a/scripts/arcade-tuning-f2-check.ts b/scripts/arcade-tuning-f2-check.ts
@@ -179 +179 @@ section("New rounds carry the Tuning F stamps; runs on them replay unchanged");
-  const movedOn: Record<string, number> = { slice: SLICE_REV_BIG + 2 /* sliceRev 12 (3 Nov 2026, bigger food; slice-food-check) */, bubble: BUB_REV_TORPEDO + 12 /* bubbleRev 16, coral roots; changed 22 Dec 2026 (routine consequence of bubbleRev 16); before: + 8, bubbleRev 12, the Strategy overhaul (15 Nov 2026); changed with Joe's approval (routine consequence) */, swing: SWING_REV_SPREAD + 11 /* swingRev 19, D5's ladder (23 Nov 2026; Changed with Joe's approval, 26 Nov 2026, routine consequence of D5's swingRev 19) */, matchup: 16 /* matchupRev 16, planned refills; changed 22 Dec 2026 (routine consequence of matchupRev 16); before: 14, matchupRev 14, D6 (Normal's parts, the colours lever); Changed with Joe's approval, 27 Nov 2026 */, snip: SNIP_REV_EXPAND, cross: CROSS_REV_STD };
+  const movedOn: Record<string, number> = { slice: SLICE_REV_BIG + 2 /* sliceRev 12 (3 Nov 2026, bigger food; slice-food-check) */, bubble: BUB_REV_TORPEDO + 12 /* bubbleRev 16, coral roots; changed 22 Dec 2026 (routine consequence of bubbleRev 16); before: + 8, bubbleRev 12, the Strategy overhaul (15 Nov 2026); changed with Joe's approval (routine consequence) */, swing: SWING_REV_SPREAD + 14 /* swingRev 22, the race with the bigger Captain (Changed 24 Dec 2026 (Joe's standing rule); action-hero-check); before: + 11, swingRev 19, D5's ladder (23 Nov 2026; Changed with Joe's approval, 26 Nov 2026, routine consequence of D5's swingRev 19) */, matchup: 16 /* matchupRev 16, planned refills; changed 22 Dec 2026 (routine consequence of matchupRev 16); before: 14, matchupRev 14, D6 (Normal's parts, the colours lever); Changed with Joe's approval, 27 Nov 2026 */, snip: SNIP_REV_EXPAND, cross: CROSS_REV_STD };
@@ -214 +214,2 @@ if (want("cross")) {
-  ok(PUZZLE_INSTRUCTIONS.cross.how.some((h) => /astronaut/.test(h.action) && /touch/.test(h.detail)), "the \"?\" help says only the astronaut itself is hit");
+  // Changed 24 Dec 2026 (Joe's standing rule): crossRev 18's help (the cargo run) says what is hit and what it costs.
+  ok(PUZZLE_INSTRUCTIONS.cross.how.some((h) => /^A hit/.test(h.action) && /costs a life/.test(h.detail)), "the \"?\" help says what a hit is and what it costs");
diff --git a/scripts/arcade-tuning-g1-check.ts b/scripts/arcade-tuning-g1-check.ts
@@ -362 +362,2 @@ section("Intro demos stay stopped until re-recorded on the taller revision");
-  ok(/data\.type === "breaker" && demo\?\.puzzle\.type === "breaker" && demo\.puzzle\.brkRev !== BRK_REV_CLEAR && demo\.puzzle\.brkRev !== BRK_REV_LADDER\) return null/.test(src), "Breaker's demo plays only on brkRev 12 and 13 (13 plays 12 exactly at Normal since D5's ladder; brkRev 6, 9, 10 and 11 before them)");
+  // Changed 25 Dec 2026 (Joe's standing rule): rooms deal brkRev 16 (the charged ball, 22 Dec 2026), another game, so the rule names it alone; before: brkRev !== BRK_REV_CLEAR && brkRev !== BRK_REV_LADDER.
+  ok(/data\.type === "breaker" && demo\?\.puzzle\.type === "breaker" && demo\.puzzle\.brkRev !== BRK_REV_CHARGE\) return null/.test(src), "Breaker's demo plays only on brkRev 16 (brkRev 6 and 9 to 13 before it)");
diff --git a/scripts/arcade-tuning-g2-check.ts b/scripts/arcade-tuning-g2-check.ts
@@ -48,0 +49 @@ import { ARCADE_REVEAL_RENDERERS, revealWorldH } from "../src/lib/arcade/revealR
+import { BEAT_REV_SONG } from "../src/lib/arcade/beatSong";
@@ -214 +215,2 @@ section("New rounds: stamps, start states, checksums, worlds by revision");
-  ok(playRevOf("beat", generateBeat().beatRev) === BEAT_REV_TALL + 7, "rooms deal beatRev 13 (D5's ladder, after beatRev 12, 11, 10, 9 and 6)");
+  // Changed 25 Dec 2026 (Joe's standing rule): rooms deal beatRev 16 (the six-section song with its choices, 22 Dec 2026); before: === BEAT_REV_TALL + 7.
+  ok(playRevOf("beat", generateBeat().beatRev) === BEAT_REV_SONG, "rooms deal beatRev 16 (the song and its choices, after beatRev 13, 12, 11, 10, 9 and 6)");
@@ -290 +292 @@ ok(generateBubble().bubbleRev === BUB_REV_TALL + 11, "rooms deal bubbleRev 16 (c
-  ok(/const BEAT_WORLD_H = beatWorldHFor\(data\?\.beatRev\)/.test(read("src/puzzles/beat.tsx")) && /<ArcadeArenaSlot width=\{BEAT_WORLD_W\} height=\{BEAT_WORLD_H\}[\s>]/.test(read("src/puzzles/beat.tsx")), "Tempo stage sizes from beatWorldHFor");
+  ok(/const BEAT_WORLD_H = beatWorldHFor\(data\?\.beatRev\)/.test(read("src/puzzles/beat.tsx")) && /<ArcadeArenaSlot portraitFill=\{highway\} width=\{BEAT_WORLD_W\} height=\{BEAT_WORLD_H\}[\s>]/.test(read("src/puzzles/beat.tsx")), "Tempo stage sizes from beatWorldHFor"); // Changed 25 Dec 2026 (Joe's standing rule): beatRev 16's highway fills a portrait box; before: <ArcadeArenaSlot width={BEAT_WORLD_W} ….
@@ -292 +294 @@ ok(generateBubble().bubbleRev === BUB_REV_TALL + 11, "rooms deal bubbleRev 16 (c
-  ok(/const BUB_WORLD_H = bubbleWorldHFor\(data\?\.bubbleRev\)/.test(read("src/puzzles/bubble.tsx")) && /<ArcadeArenaSlot width=\{BUB_WORLD_W\} height=\{BUB_WORLD_H\}[\s>]/.test(read("src/puzzles/bubble.tsx")), "Coral Pop stage sizes from bubbleWorldHFor");
+  ok(/const BUB_WORLD_H = bubbleWorldHFor\(data\?\.bubbleRev\)/.test(read("src/puzzles/bubble.tsx")) && /<ArcadeArenaSlot\s+width=\{lagoon \? LAGOON_VIEW\.width : BUB_WORLD_W\}\s+height=\{lagoon \? LAGOON_VIEW\.height : BUB_WORLD_H\}\s/.test(read("src/puzzles/bubble.tsx")), "Coral Pop stage sizes from bubbleWorldHFor"); // Changed 25 Dec 2026 (Joe's standing rule): bubbleRev 14's lagoon has its own view, every other stamp the world's own size; before: <ArcadeArenaSlot width={BUB_WORLD_W} height={BUB_WORLD_H}.
@@ -550,2 +552,3 @@ section("Intro demos stay stopped until re-recorded on the taller revision");
-      [...SAME_PLAY_DEMO_REVS.beat].sort((a, b) => a - b).join() === [BEAT_REV_STD + 1, BEAT_REV_STD + 2, BEAT_REV_STD + 3].join(),
-    "Tempo's demo plays only on beatRev 12, 13 and 14 (14 plays 13 with Overcharge; 13 plays 12 exactly at Normal since D5's ladder; beatRev 11, 10, 9 and 6 before them)",
+      // Changed 25 Dec 2026 (Joe's standing rule): beatRev 16 is another game (the song and its choices), so the list is 16 alone; before: [BEAT_REV_STD + 1, BEAT_REV_STD + 2, BEAT_REV_STD + 3].
+      [...SAME_PLAY_DEMO_REVS.beat].sort((a, b) => a - b).join() === [BEAT_REV_SONG].join(),
+    "Tempo's demo plays only on beatRev 16 (the song and its choices; beatRev 14 and below before it)",
@@ -556 +559,2 @@ section("Intro demos stay stopped until re-recorded on the taller revision");
-  ok(/data\.type === "bubble" && demo\?\.puzzle\.type === "bubble" && demo\.puzzle\.bubbleRev !== BUB_REV_FAST && demo\.puzzle\.bubbleRev !== BUB_REV_OC\) return null/.test(src), "Coral Pop's demo plays only on bubbleRev 8 (bubbleRev 10 since the phone notes, 11 since the arcade scoring standard, 12 since the Strategy overhaul, 12 and 13 since Overcharge)");
+  // Changed 25 Dec 2026 (Joe's standing rule): rooms deal bubbleRev 16 (the reef's roots, 22 Dec 2026), another game, so the rule names it alone; before: bubbleRev !== BUB_REV_FAST && bubbleRev !== BUB_REV_OC.
+  ok(/data\.type === "bubble" && demo\?\.puzzle\.type === "bubble" && demo\.puzzle\.bubbleRev !== BUB_REV_ROOTS\) return null/.test(src), "Coral Pop's demo plays only on bubbleRev 16 (bubbleRev 8 and 10 to 13 before it)");
@@ -560 +564,2 @@ section("Intro demos stay stopped until re-recorded on the taller revision");
-  ok(/data\.type === "clayshoot" && demo\?\.puzzle\.type === "clayshoot" && demo\.puzzle\.clayRev !== CLAY_REV_WIDE && demo\.puzzle\.clayRev !== CLAY_REV_OC\) return null/.test(src) && CLAY_REV === CLAY_REV_TALL, "Pull!'s demo plays only on clayRev 10 and 12 (the Speed overhaul, then Overcharge; clayRev 9 before them)");
+  // Changed 25 Dec 2026 (Joe's standing rule): the Speed games share one demo rule, and Pull!'s line in it names clayRev 15 (the bigger clays, 24 Dec 2026); before: clayRev !== CLAY_REV_WIDE && clayRev !== CLAY_REV_OC.
+  ok(/if \(demo && \[[^\]]*"clayshoot"[^\]]*\]\.includes\(type\)\)/.test(src) && /p\.type === "clayshoot" && p\.clayRev !== CLAY_REV_BODY\) return null/.test(src) && CLAY_REV === CLAY_REV_TALL, "Pull!'s demo plays only on clayRev 15 (the bigger clays; clayRev 9, 10 and 12 before it)");
diff --git a/scripts/arcade-tuning-g3-check.ts b/scripts/arcade-tuning-g3-check.ts
@@ -73 +72,0 @@ import {
-  SWING_REV_LADDER, // Changed with Joe's approval, 26 Nov 2026 (D5's swingRev 19 is the live revision)
@@ -81,0 +81 @@ import {
+import { SWING_REV_HERO } from "../src/lib/arcade/swingRace";
@@ -215 +215,2 @@ section("New rounds: stamps, start states, checksums, worlds by revision");
-    ok(generateSwing().swingRev === SWING_REV_LADDER, "rooms deal swingRev 19 (the ladder) unpinned");
+    // Changed 24 Dec 2026 (Joe's standing rule): rooms deal swingRev 22 (the race with the bigger Captain; action-hero-check).
+    ok(generateSwing().swingRev === SWING_REV_HERO, "rooms deal swingRev 22 (the race with the bigger Captain) unpinned");
@@ -548 +549 @@ section("Intro demos stay stopped until re-recorded on the taller revision");
-  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_LADDER\) return null/.test(src), "Grappler's demo plays only on swingRev 19");
+  ok(/data\.type === "swing" && demo\?\.puzzle\.type === "swing" && demo\.puzzle\.swingRev !== SWING_REV_HERO\) return null/.test(src), "Grappler's demo plays only on swingRev 22"); // Changed 24 Dec 2026 (Joe's standing rule): swingRev 22 is dealt
diff --git a/scripts/arena-world-check.ts b/scripts/arena-world-check.ts
@@ -131 +131,2 @@ try {
-        const wantRotate = device.arena && DESKTOP_MODES[type].mode === "rotate";
+        // Changed 24 Dec 2026 (Joe's standing rule): Cue Ball is played in its signed 3D view, which stands upright on every screen (its flat table is still turned: desktop-fairness-check); before: device.arena && DESKTOP_MODES[type].mode === "rotate".
+        const wantRotate = device.arena && DESKTOP_MODES[type].mode === "rotate" && type !== "pool";
diff --git a/scripts/attention-levels-check.ts b/scripts/attention-levels-check.ts
@@ -33,0 +34 @@ import { pinPreAttentionPlay } from "../src/lib/duel/attentionPlay/pin";
+import { setDealPin } from "../src/lib/duel/dealEra";
@@ -72,0 +74,2 @@ pinPreAttentionPlay(true);
+// Changed 24 Dec 2026 (Joe's standing rule): nor the Attention redesign's levels (14 Dec 2026, attention-redesign-*-checks). No assertion changed.
+setDealPin("preAttentionRedesign", true);
diff --git a/scripts/attention-overhaul-check.ts b/scripts/attention-overhaul-check.ts
@@ -69,0 +70,3 @@ const art = await import("../src/components/puzzles/attention/attentionArt");
+// Changed 24 Dec 2026 (Joe's standing rule): the Attention redesign (14 Dec 2026, Double Take spotRev 5 and Matchmaker pairRev 5) is held off too, for the same reason; before: not held.
+const { setDealPin } = await import("../src/lib/duel/dealEra");
+setDealPin("preAttentionRedesign", true);
@@ -294 +297,3 @@ for (const type of ["symscan", "spotdiff", "countup", "maze", "bomb", "pairmatch
-    check(readdirSync(dir).every((f) => f.endsWith(".webp")), `${game}: art that isn't WebP`);
+    // Changed 24 Dec 2026 (Joe's standing rule): the signed scenes and pictures sit in their own folders, so every file under the game's folder is read; before: readdirSync(dir).every((f) => f.endsWith(".webp")).
+    const files = (readdirSync(dir, { recursive: true, withFileTypes: true }) as import("node:fs").Dirent[]).filter((f) => f.isFile());
+    check(files.length > 0 && files.every((f) => f.name.endsWith(".webp")), `${game}: art that isn't WebP`);
@@ -333 +338,2 @@ for (const type of ["symscan", "spotdiff", "countup", "maze", "bomb", "pairmatch
-  const { challengesFor, evaluateChallenge } = await import("../src/lib/duel/practiceChallenges");
+  setDealPin("preAttentionRedesign", false);
+  const { challengesFor, challengeLive, evaluateChallenge, goalMet } = await import("../src/lib/duel/practiceChallenges");
@@ -363,2 +369,4 @@ for (const type of ["symscan", "spotdiff", "countup", "maze", "bomb", "pairmatch
-        const r = evaluateChallenge(c, { score: graded.score, isCorrect: graded.isCorrect, extra: graded.extra as Record<string, unknown> | null, level: "classic" });
-        check(r.met, `${type} seed ${seed}: a perfect run on the new stamp misses the challenge "${c.name}" (score ${graded.score})`);
+        const run = { score: graded.score, isCorrect: graded.isCorrect, extra: graded.extra as Record<string, unknown> | null, level: "classic" as const };
+        // Changed 24 Dec 2026 (Joe's standing rule): Tally is retired, so its challenges are closed: a perfect run still reaches each goal, and none is given; before: check(evaluateChallenge(c, run).met, …) for all three games.
+        const { met } = evaluateChallenge(c, run);
+        check(challengeLive(c) ? met : goalMet(c.goal, run) && !met, `${type} seed ${seed}: a perfect run on the new stamp misses the challenge "${c.name}" (score ${graded.score})`);
diff --git a/scripts/attention-redesign-ladder-check.ts b/scripts/attention-redesign-ladder-check.ts
@@ -8 +8 @@
-import { measure } from "./d3-ladder-lib";
+import { bothRows, bothRuns } from "./d3-ladder-lib";
@@ -16 +16 @@ const LEVELS = ["easy", "normal", "hard", "expert"] as const;
-/** Deals a level: the maze is slow to play (4 min for 60), the other two take seconds. */
+/** Deals a level: the maze is slow to deal (2 min for 60), the other two take seconds. */
@@ -24 +24 @@ for (const game of mine) {
-  const rows = LEVELS.map((level) => ({ level, average: measure(game, level, "average", DEALS[game]), elite: measure(game, level, "elite", DEALS[game]) }));
+  const rows = LEVELS.map((level) => bothRows(game, level, bothRuns(game, level, DEALS[game])));
diff --git a/scripts/attention-rework-check.ts b/scripts/attention-rework-check.ts
@@ -28,0 +29,2 @@ import {
+  ATTENTION_REDESIGN_DEMOS,
+  ATTENTION_REDESIGN_PRESENTATION,
@@ -386,0 +389,4 @@ for (const type of ["symscan", "spotdiff", "countup"]) {
+  // Changed 25 Dec 2026 (Joe's standing rule): the redesign of 14 Dec 2026 moved Double Take's controls again,
+  // so its overhaul demos stop too and only one on the redesign's presentation plays; before: the overhaul's played for all three.
+  const redesigned = ATTENTION_REDESIGN_DEMOS.has(type);
+  ok(redesigned === (type === "spotdiff"), `${type}: of the three only Double Take was redesigned`);
@@ -388,2 +394,6 @@ for (const type of ["symscan", "spotdiff", "countup"]) {
-    puzzleInputDemoCompatible(type, { presentation: ATTENTION_OVERHAUL_PRESENTATION }),
-    `${type}: an overhaul demo is rejected`,
+    puzzleInputDemoCompatible(type, { presentation: ATTENTION_OVERHAUL_PRESENTATION }) === !redesigned,
+    `${type}: ${redesigned ? "an overhaul demo still plays" : "an overhaul demo is rejected"}`,
+  );
+  ok(
+    puzzleInputDemoCompatible(type, { presentation: ATTENTION_REDESIGN_PRESENTATION }) === redesigned,
+    `${type}: ${redesigned ? "a redesign demo is rejected" : "a redesign demo plays"}`,
diff --git a/scripts/bottom-clearance-check.ts b/scripts/bottom-clearance-check.ts
@@ -67 +67 @@ import { columnFoot } from "./full-table-lib";
-import { practiceGameUrl, showPracticeSide } from "./practice-side-lib";
+import { practiceGameUrl, warmRound } from "./practice-side-lib";
@@ -729,12 +729,2 @@ async function main() {
-      await warmUp(
-        browser,
-        `${origin}/practice`,
-        (page) =>
-          showPracticeSide(page, games[0]!, 180_000).then(() =>
-            page
-              .getByRole("button", { name: gameDisplayName(games[0]!), exact: true })
-              .first()
-              .waitFor({ timeout: 180_000 }),
-          ),
-        { verbose: VERBOSE },
-      );
+      // Changed 25 Dec 2026 (as arcade-play-check since 1 Dec): warm the first game's round, not just its tile.
+      await warmUp(browser, practiceGameUrl(origin, games[0]!), (page) => warmRound(page), { verbose: VERBOSE });
diff --git a/scripts/bubble-levels-check.ts b/scripts/bubble-levels-check.ts
@@ -39 +39 @@ import {
-  BUB_REV_OC, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+  BUB_REV_ROOTS,
@@ -92 +92 @@ section("The registry, the deal and where levels apply");
-      ok(puzzleLevel(p) === level && p.bubbleRev === BUB_REV_OC, `seed ${seed}: a ${level} deal carries level ${level} on bubbleRev 13 (bubbleRev 12's play with Overcharge)`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
+      ok(puzzleLevel(p) === level && p.bubbleRev === BUB_REV_ROOTS, `seed ${seed}: a ${level} deal carries level ${level} on bubbleRev 16 (the coral roots)`); // Changed 24 Dec 2026 (Joe's standing rule): bubbleRev 16 (22 Dec 2026) is dealt; before: BUB_REV_OC, bubbleRev 13
diff --git a/scripts/burst-small-check.ts b/scripts/burst-small-check.ts
@@ -29,0 +30 @@
+import { BURST_FUSION_STD, BURST_REV_FUSION, BURST_V18_BAND_CURVE } from "../src/lib/arcade/burstFusion";
@@ -55 +55,0 @@ import {
-  BURST_V10_BAND_CURVE,
@@ -99,0 +100,3 @@ const LEVELS: Level[] = ["normal", "easy", "hard", "expert"];
+// Changed 25 Dec 2026 (Joe's standing rule): rooms deal burstRev 18 (splits, fusions and a boss, 22 Dec 2026), so burstRev 14 and 15's
+// deals are read under burstRev 15's own era; before: the same lines read the live deal.
+const inEra = <T,>(fn: () => T): T => withDealOptions({ pins: ["burstPreRedesign"] }, fn);
@@ -131 +134,2 @@ section("Rooms and every level deal burstRev 14; burstPreSmall deals burstRev 13
-  ok(generateBurst().burstRev === BURST_REV_OVERCHARGE && (generatePuzzle("burst") as any).burstRev === BURST_REV_OVERCHARGE, "rooms deal burstRev 15 (burstRev 14's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(generateBurst().burstRev === BURST_REV_FUSION && (generatePuzzle("burst") as any).burstRev === BURST_REV_FUSION, "rooms deal burstRev 18 (splits, fusions and a boss)");
+  ok(inEra(() => generateBurst().burstRev === BURST_REV_OVERCHARGE && (generatePuzzle("burst") as any).burstRev === BURST_REV_OVERCHARGE), "burstPreRedesign deals burstRev 15 (burstRev 14's play with Overcharge)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -133 +137,3 @@ section("Rooms and every level deal burstRev 14; burstPreSmall deals burstRev 13
-    const p = generatePuzzle("burst", { level }) as any;
+    const p = inEra(() => generatePuzzle("burst", { level })) as any;
+    const live = generatePuzzle("burst", { level }) as any;
+    ok(live.burstRev === BURST_REV_FUSION && live.level === level, `${level}: rooms deal the level on burstRev 18 (${live.burstRev}, ${live.level})`);
@@ -140 +146 @@ section("Rooms and every level deal burstRev 14; burstPreSmall deals burstRev 13
-      const live = withSeededRandom(9000 + n, () => generatePuzzle("burst", opts as never)) as any;
+      const live = withSeededRandom(9000 + n, () => inEra(() => generatePuzzle("burst", opts as never))) as any;
@@ -153,2 +159,3 @@ section("Rooms and every level deal burstRev 14; burstPreSmall deals burstRev 13
-  ok(LIVE_BANDS.burst.rev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) */ && LIVE_BANDS.burst.curve === BURST_V10_BAND_CURVE && LIVE_BANDS.burst.strictRev === BURST_REV_STRICT && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 14 (burstRev 10's core line, the same strict revision); ROUND_MAX 200");
-  ok((burstPuzzle.generate() as any).burstRev === BURST_REV_SMALL, "the practice definition deals burstRev 14");
+  // Changed 25 Dec 2026 (Joe's standing rule): the bands, the practice definition, the intro still, the demo rule and the practice stamps follow burstRev 18; before: BURST_REV_OVERCHARGE with BURST_V10_BAND_CURVE, burstRev 14 for the definition and the still, demos on 14 and 15, /burstRev=15\b/.
+  ok(LIVE_BANDS.burst.rev === BURST_REV_FUSION && LIVE_BANDS.burst.curve === BURST_V18_BAND_CURVE && LIVE_BANDS.burst.std === BURST_FUSION_STD && LIVE_BANDS.burst.strictRev === BURST_REV_STRICT && roundMaxFor("burst") === 200, "LIVE_BANDS reads burstRev 18 (its own core line and parts, the same strict revision); ROUND_MAX 200");
+  ok((burstPuzzle.generate() as any).burstRev === BURST_REV_FUSION, "the practice definition deals burstRev 18");
@@ -156,3 +163,3 @@ section("Rooms and every level deal burstRev 14; burstPreSmall deals burstRev 13
-  ok(/game=\{burstArtGameFor\(BURST_REV_SMALL\)\}/.test(page) && /worldH=\{burstWorldHFor\(BURST_REV_SMALL\)\}/.test(page), "the intro still is drawn on burstRev 14");
-  ok(JSON.stringify(SAME_PLAY_DEMO_REVS.burst) === JSON.stringify([BURST_REV_SMALL, BURST_REV_OVERCHARGE]) && demoRevAccepted("burst", BURST_REV_SMALL) && !demoRevAccepted("burst", BURST_REV_BIG), "only an intro demo recorded on burstRev 14 or 15 plays (burstRev 13's stopped)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  ok(/burstRev=15\b/.test(PRACTICE_STAMPS.burst ?? ""), `the practice stamps name burstRev 15 (${PRACTICE_STAMPS.burst})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(/game=\{burstArtGameFor\(BURST_REV_FUSION\)\}/.test(page) && /worldH=\{burstWorldHFor\(BURST_REV_FUSION\)\}/.test(page), "the intro still is drawn on burstRev 18");
+  ok(JSON.stringify(SAME_PLAY_DEMO_REVS.burst) === JSON.stringify([BURST_REV_FUSION]) && demoRevAccepted("burst", BURST_REV_FUSION) && ![BURST_REV_OVERCHARGE, BURST_REV_SMALL, BURST_REV_BIG].some((rev) => demoRevAccepted("burst", rev)), "only an intro demo recorded on burstRev 18 plays (burstRev 15, 14 and 13's stopped)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(/burstRev=18\b/.test(PRACTICE_STAMPS.burst ?? ""), `the practice stamps name burstRev 18 (${PRACTICE_STAMPS.burst})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
@@ -286 +293 @@ section("The parts sum to 200; a perfect run on a real deal scores 200 through g
-  const puzzle = dealAt("burst", "normal", PERFECT_DEAL);
+  const puzzle = inEra(() => dealAt("burst", "normal", PERFECT_DEAL));
diff --git a/scripts/cards-board-check.ts b/scripts/cards-board-check.ts
@@ -75,0 +76 @@ import { generatePuzzle } from "../src/lib/duel/generate.server";
+import { withDealOptions } from "../src/lib/duel/dealEra";
@@ -224 +225,2 @@ const extra = Array.from({ length: FULL ? 3000 : 1500 }, (_, n) => roomSeed(2000
-    const p = generatePuzzle("mahjong") as any;
+    // Changed 25 Dec 2026 (Joe's standing rule): this proves mahjongRev 4, so its deal is pinned to it (rooms deal mahjongRev 6 since 22 Dec 2026, the keystones and bridges; mahjong-bridges-check); before: unpinned.
+    const p = withDealOptions({ pins: ["mahjongPreTurtle", "mahjongPreBridges"] }, () => generatePuzzle("mahjong")) as any;
diff --git a/scripts/cards-board-overhaul-check.ts b/scripts/cards-board-overhaul-check.ts
@@ -49 +49,2 @@ const CARDS = await import("../src/lib/duel/cards");
-check(FC.FC_REV === 6 && TP.TP_REV === 4 && PY.PY_REV === 4 && FH.FH_REV === 4 && MJ.MAHJONG_REV_DEALT === 2, "the dealt stamps (freecellRev 6, tripeaksRev 4, pyramidRev 4, fiveHandsRev 4, mahjongRev 2)");
+// Changed 24 Dec 2026 (Joe's standing rule): Free Cell's base stamp is freecellRev 7 since the full table (22 Dec 2026); before: 6. The stamps rooms deal now have their own checks.
+check(FC.FC_REV === 7 && TP.TP_REV === 4 && PY.PY_REV === 4 && FH.FH_REV === 4 && MJ.MAHJONG_REV_DEALT === 2, "the base stamps (freecellRev 7, tripeaksRev 4, pyramidRev 4, fiveHandsRev 4, mahjongRev 2)");
diff --git a/scripts/cards-check.ts b/scripts/cards-check.ts
@@ -75,0 +76,2 @@ setDealPin("fivehandsPreDraft", true); setDealPin("freecellPreCosts", true); set
+// Changed 24 Dec 2026 (Joe's standing rule): Summit's later tables (tripeaksRev 6 and 7, 22 Dec 2026) are pinned off too, so these lines read tripeaksRev 5's deals.
+setDealPin("tripeaksPreTable", true); setDealPin("tripeaksPreStock", true);
@@ -521 +523,2 @@ const x14 = (total: number) => Math.min(200, Math.floor((total * 7) / 5));
-  ok(FC_REV === 6 && (generatePuzzle("freecell") as { freecellRev: number }).freecellRev === 6, "freecell: rooms deal freecellRev 6");
+  // Changed 24 Dec 2026 (Joe's standing rule): freecellRev 6 is dealt under its era pin (freecellRev 7, the full table, and 8 after it, 22 Dec 2026).
+  ok(FC_REV === 7 && withDealOptions({ pins: ["freecellPreTable"] }, () => (generatePuzzle("freecell") as { freecellRev: number }).freecellRev) === 6, "freecell: freecellRev 6 is dealt under its era pin");
diff --git a/scripts/cards-human-limits.ts b/scripts/cards-human-limits.ts
@@ -60 +60,3 @@ function mahjongDecider(): Decide {
-    const moves = MJ.mahjongMoves(s.face);
+    // The deal's own layout: Mahjong Solitaire deals the turtle since mahjongRev 5, and mahjongRev 6 lays bridges on it (22 Dec 2026).
+    const lay = MJ.mahjongLayoutFor(s);
+    const moves = MJ.mahjongMoves(s.face, lay);
@@ -62 +63,0 @@ function mahjongDecider(): Decide {
-    const lay = MJ.mahjongLayoutOf(s.face);
@@ -70 +71 @@ function mahjongDecider(): Decide {
-      for (let i = 0; i < after.length; i++) if (after[i]! >= 0 && !MJ.mahjongFree(s.face, i) && MJ.mahjongFree(after, i)) freed++;
+      for (let i = 0; i < after.length; i++) if (after[i]! >= 0 && !MJ.mahjongFree(s.face, i, lay) && MJ.mahjongFree(after, i, lay)) freed++;
diff --git a/scripts/cards-nov7-check.ts b/scripts/cards-nov7-check.ts
@@ -42 +42,2 @@ import { pinCardsPreShare } from "../src/lib/duel/arcade.server";
-import { TP_OC_STD_SPEC } from "../src/lib/arcade/cards/tripeaks"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
+import { FC_REV_COSTS, FC_STD_SPEC_V8 } from "../src/lib/arcade/cards/freecell";
+import { SUMMIT_STD_SPEC, TP_OC_STD_SPEC, TP_REV_PARK } from "../src/lib/arcade/cards/tripeaks"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
@@ -44,0 +46 @@ import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
+import { withDealOptions } from "../src/lib/duel/dealEra";
@@ -84 +86,2 @@ const sumOk = (parts: StdPart[] | null, score: number) => parts !== null && Math
-  ok(FC_REV === 6 && TP_REV === 4 && PY_REV === 4, "the dealt stamps: freecellRev 6, tripeaksRev 4, pyramidRev 4");
+  // Changed 25 Dec 2026 (Joe's standing rule): Free Cell's base stamp is freecellRev 7, the full table (22 Dec 2026); before: 6.
+  ok(FC_REV === 7 && TP_REV === 4 && PY_REV === 4, "the base stamps: freecellRev 7, tripeaksRev 4, pyramidRev 4");
@@ -85,0 +89 @@ const sumOk = (parts: StdPart[] | null, score: number) => parts !== null && Math
+  // Changed 25 Dec 2026 (Joe's standing rule): freecellRev 6 and tripeaksRev 5 are dealt under their era pins (freecellRev 8 and tripeaksRev 8 are dealt since 22 Dec 2026, read below); before: unpinned.
@@ -87,2 +91,2 @@ const sumOk = (parts: StdPart[] | null, score: number) => parts !== null && Math
-    const fc = generatePuzzle("freecell") as { freecellRev: number; seed: number };
-    const tp = generatePuzzle("tripeaks") as { tripeaksRev: number; seed: number };
+    const fc = withDealOptions({ pins: ["freecellPreTable", "freecellPreCosts"] }, () => generatePuzzle("freecell")) as { freecellRev: number; seed: number };
+    const tp = withDealOptions({ pins: ["tripeaksPreTable", "tripeaksPreStock", "tripeaksPrePark"] }, () => generatePuzzle("tripeaks")) as { tripeaksRev: number; seed: number };
@@ -96 +100,3 @@ const sumOk = (parts: StdPart[] | null, score: number) => parts !== null && Math
-  ok(dealt, "rooms deal freecellRev 6 (a bank index), tripeaksRev 5 (a bank index) and pyramidRev 5 (any seed)"); // Changed with Joe's approval, 23 Nov 2026 (D6: pyramidRev 4); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): tripeaksRev 5 and pyramidRev 5, each its stamp before's play with one Overcharge window
+  ok(dealt, "rooms dealt freecellRev 6 (a bank index) and tripeaksRev 5 (a bank index) under their era pins, and deal pyramidRev 5 (any seed)"); // Changed with Joe's approval, 23 Nov 2026 (D6: pyramidRev 4); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): tripeaksRev 5 and pyramidRev 5, each its stamp before's play with one Overcharge window
+  // Changed 25 Dec 2026 (Joe's standing rule): the stamps rooms deal today.
+  ok((generatePuzzle("freecell") as { freecellRev: number }).freecellRev === FC_REV_COSTS && (generatePuzzle("tripeaks") as { tripeaksRev: number }).tripeaksRev === TP_REV_PARK, "rooms deal freecellRev 8 and tripeaksRev 8");
@@ -104 +110,2 @@ const sumOk = (parts: StdPart[] | null, score: number) => parts !== null && Math
-  ok(LIVE_BANDS.freecell?.std === FC_STD_SPEC && LIVE_BANDS.tripeaks?.std === TP_OC_STD_SPEC && LIVE_BANDS.pyramid?.std === PY_OC_STD_SPEC && JSON.stringify(TP_OC_STD_SPEC.parts) === JSON.stringify(TP_STD_SPEC.parts) && JSON.stringify(PY_OC_STD_SPEC.parts) === JSON.stringify(PY_STD_SPEC.parts) && LIVE_BANDS.freecell?.rev === 6 && LIVE_BANDS.tripeaks?.rev === 5 && LIVE_BANDS.pyramid?.rev === 5, "LIVE_BANDS carries the new stamps and specs"); // Changed with Joe's approval, 23 Nov 2026 (D6: Thirteen pyramidRev 4). // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps: Free Cell freecellRev 6, Summit tripeaksRev 4; d6-normal-stamps-check proves them).
+  // Changed 25 Dec 2026 (Joe's standing rule): Free Cell and Summit moved on to freecellRev 8 and tripeaksRev 8 (22 Dec 2026); before: FC_STD_SPEC at 6 and TP_OC_STD_SPEC at 5.
+  ok(LIVE_BANDS.freecell?.std === FC_STD_SPEC_V8 && LIVE_BANDS.tripeaks?.std === SUMMIT_STD_SPEC && stdSpecMax(FC_STD_SPEC_V8) === 200 && stdSpecMax(SUMMIT_STD_SPEC) === 200 && LIVE_BANDS.pyramid?.std === PY_OC_STD_SPEC && JSON.stringify(TP_OC_STD_SPEC.parts) === JSON.stringify(TP_STD_SPEC.parts) && JSON.stringify(PY_OC_STD_SPEC.parts) === JSON.stringify(PY_STD_SPEC.parts) && LIVE_BANDS.freecell?.rev === FC_REV_COSTS && LIVE_BANDS.tripeaks?.rev === TP_REV_PARK && LIVE_BANDS.pyramid?.rev === 5, "LIVE_BANDS carries the new stamps and specs"); // Changed with Joe's approval, 23 Nov 2026 (D6: Thirteen pyramidRev 4). // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps: Free Cell freecellRev 6, Summit tripeaksRev 4; d6-normal-stamps-check proves them).
diff --git a/scripts/codeword-check.ts b/scripts/codeword-check.ts
@@ -54,0 +55 @@ import { dictionaryWords } from "../src/lib/duel/dictionary.server";
+import { RETIRED_TYPES } from "../src/lib/duel/catalogue";
@@ -93 +94,3 @@ check("different seeds differ", JSON.stringify(gen(5)) !== JSON.stringify(gen(6)
-  check("a word room deals Cryptogrid", dealt === 5);
+  // Changed 25 Dec 2026 (Joe's standing rule): Cryptogrid is retired from rooms (RETIRED_TYPES, practice only);
+  // section 1 above proves its board the same twice; before: dealt === 5, "a word room deals Cryptogrid".
+  check("Cryptogrid is retired, and none of 400 word rooms deals it", RETIRED_TYPES.has("codeword") && dealt === 0);
diff --git a/scripts/cross-ladder-check.ts b/scripts/cross-ladder-check.ts
@@ -22,0 +23 @@
+import { CROSS_REV_CARGO } from "../src/lib/arcade/crossCargo";
@@ -95 +96,2 @@ section("2. The stamp");
-  ok(LIVE_BANDS.cross.rev === CROSS_REV_LIGHT + 2, "LIVE_BANDS names crossRev 15, Normal's crossRev 13 play with Overcharge"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+  // Changed 25 Dec 2026 (Joe's standing rule): rooms deal crossRev 18 (the cargo run, 22 Dec 2026); before: LIVE_BANDS.cross.rev === CROSS_REV_LIGHT + 2.
+  ok(LIVE_BANDS.cross.rev === CROSS_REV_CARGO, "LIVE_BANDS names crossRev 18, the cargo run"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
diff --git a/scripts/cross-rev11-check.ts b/scripts/cross-rev11-check.ts
@@ -33,0 +34,2 @@ import { digest, stateDigest, type CrossLegacyRecord } from "./cross-rev11-legac
+import { CROSS_REV_CARGO } from "../src/lib/arcade/crossCargo";
+import { withDealOptions } from "../src/lib/duel/dealEra";
@@ -181,2 +183,3 @@ function scriptedRun(seed: number, waits: readonly number[]): ArcadeInputEvent[]
-  ok((generatePuzzle("cross") as any).crossRev === CROSS_REV_FLOW + 4 && CROSS_REV_FLOW === CROSS_REV_STD + 1, "rooms deal crossRev 15, crossRev 13's play with Overcharge on crossRev 12's rules (crossRev 10 before 3 Nov 2026)");
-  ok(LIVE_BANDS.cross.rev === CROSS_REV_FLOW + 4 && LIVE_BANDS.cross.curve === CROSS_V11_BAND_CURVE, "LIVE_BANDS deals crossRev 15 on crossRev 11's core line");
+  // Changed 24 Dec 2026 (Joe's standing rule): rooms deal crossRev 18, the cargo run (22 Dec 2026; cross18-check); under its era pin they still deal crossRev 15.
+  ok((generatePuzzle("cross") as any).crossRev === CROSS_REV_CARGO && withDealOptions({ pins: ["crossPreRedesign"] }, () => (generatePuzzle("cross") as any).crossRev) === CROSS_REV_FLOW + 4 && CROSS_REV_FLOW === CROSS_REV_STD + 1, "rooms deal crossRev 18, the cargo run (crossRev 15, crossRev 13's play with Overcharge on crossRev 12's rules, under its era pin)");
+  ok(LIVE_BANDS.cross.rev === CROSS_REV_CARGO && bandPoints(LIVE_BANDS.cross.curve, 5) === 100, "LIVE_BANDS deals crossRev 18 on its own core line (five cargoes, 100)"); // Changed 24 Dec 2026 (Joe's standing rule): before: crossRev 15 on crossRev 11's core line
@@ -193 +196,2 @@ function scriptedRun(seed: number, waits: readonly number[]): ArcadeInputEvent[]
-  ok(help.how.some((l) => l.action.startsWith("No-stop streak") && l.detail.includes("0.5 s") && l.detail.includes(`adds ${CROSS_V11_FLOW_EACH}, up to ${CROSS_V11_FLOW_MAX}`)), "the help states the no-stop rule: half a second, 10 each, up to 40");
+  // Changed 24 Dec 2026 (Joe's standing rule): crossRev 18 has no streak; its help states the order of the bays and what a hit costs.
+  ok(help.how.some((l) => l.action.startsWith("Pick your order") && l.detail.includes("five bays")) && help.how.some((l) => /^A hit/.test(l.action) && l.detail.includes("costs a life")) && !help.how.some((l) => /streak/i.test(l.action + l.detail)), "the help states the order of the five bays and what a hit costs, and no streak");
@@ -195 +199 @@ function scriptedRun(seed: number, waits: readonly number[]): ArcadeInputEvent[]
-  ok(intro.length <= 90 && /no-stop/.test(intro) && !/coin/i.test(intro) && /close calls/.test(intro) && /hits cost/.test(intro) && intro.endsWith("Up to 200."), `the intro line (${intro.length} characters): ${intro}`);
+  ok(intro.length <= 90 && /five cargoes/.test(intro) && !/coin/i.test(intro) && /clean trips/.test(intro) && /speed/.test(intro) && /* Changed 24 Dec 2026 (Joe's standing rule): crossRev 18's line; before: no-stop, close calls, hits cost */ intro.endsWith("Up to 200."), `the intro line (${intro.length} characters): ${intro}`);
diff --git a/scripts/d3-attention-ladder-check.ts b/scripts/d3-attention-ladder-check.ts
@@ -28,0 +29 @@ import { pinPreAttentionPlay } from "../src/lib/duel/attentionPlay/pin";
+import { setDealPin } from "../src/lib/duel/dealEra";
@@ -46 +47 @@ import { limitsRun } from "./d3-attention-proof";
-import { measure, type D3Game } from "./d3-ladder-lib";
+import { bothRows, bothRuns, type D3Game } from "./d3-ladder-lib";
@@ -51,0 +53,2 @@ pinPreAttentionPlay(true);
+// Changed 25 Dec 2026 (Joe's standing rule): and the Attention redesign (14 Dec 2026: mazeRev 7, spotRev 5, pairRev 5; attention-redesign-ladder-check), whose stamps came between; before: pinned to preAttentionPlay alone.
+setDealPin("preAttentionRedesign", true);
@@ -240 +243 @@ for (const type of mine) {
-  const rows = LEVELS.map((level) => ({ level, average: measure(type, level, "average", LADDER_DEALS), elite: measure(type, level, "elite", LADDER_DEALS) }));
+  const rows = LEVELS.map((level) => bothRows(type, level, bothRuns(type, level, LADDER_DEALS)));
diff --git a/scripts/d3-attention-players.ts b/scripts/d3-attention-players.ts
@@ -19,0 +20 @@ import { mazeColsOf, mazeCorridorNeighbours } from "../src/lib/duel/maze";
+import { gateNextOpen, joinGateTimes, mazeGatesOf } from "../src/lib/duel/mazeGates";
@@ -47 +48,6 @@ function branchWalk(m: MazePuzzleData, from: number, parent: number, max: number
-/** A keyed maze traced along the shortest walk through every key to the exit, as the kit traces a route. */
+/**
+ * A keyed maze traced along the shortest walk through every key to the exit, as the kit traces a route. At a shut
+ * gate (mazeRev 7) the player waits for it to open, as the kit's does (kits-speed.ts MazeTrace); before 25 Dec 2026 it
+ * walked on into it, which ends the trail there, so no keyed maze with gates was ever finished. Mazes without gates
+ * play exactly as before.
+ */
@@ -57,0 +64,3 @@ export function mazeKeysPlay(m: MazePuzzleData, rng: Rng, skill: Skill): Play {
+  const gates = new Map(mazeGatesOf(m).map((g) => [g.cell, g]));
+  const gateTimes: number[] = [];
+  const answer = () => joinGateTimes(encodeMazeTrail(trail, cols), gateTimes);
@@ -59,0 +69,5 @@ export function mazeKeysPlay(m: MazePuzzleData, rng: Rng, skill: Skill): Play {
+    const gate = gates.get(cell);
+    if (gate && cell !== trail[trail.length - 1]) {
+      t = gateNextOpen(gate, t);
+      gateTimes.push(Math.round(t));
+    }
@@ -61 +75 @@ export function mazeKeysPlay(m: MazePuzzleData, rng: Rng, skill: Skill): Play {
-    if (trail.length % 4 === 0) steps.push({ answer: encodeMazeTrail(trail, cols), atMs: t });
+    if (trail.length % 4 === 0) steps.push({ answer: answer(), atMs: t });
@@ -78 +92 @@ export function mazeKeysPlay(m: MazePuzzleData, rng: Rng, skill: Skill): Play {
-  steps.push({ answer: encodeMazeTrail(trail, cols), atMs: t });
+  steps.push({ answer: answer(), atMs: t });
diff --git a/scripts/d3-ladder-lib.ts b/scripts/d3-ladder-lib.ts
@@ -92,2 +92,21 @@ export function measure(game: D3Game, level: Level, bot: D3Bot, deals = 100, fro
-  const scores: number[] = [];
-  let finished = 0;
+  const runs: LadderRun[] = [];
+  for (let n = from; n < from + deals; n++) runs.push(runOf(dealAt(game, level, n), game, level, bot, n));
+  return rowOf(game, level, bot, runs);
+}
+
+/** One run's stored score and whether it finished. */
+export type LadderRun = [score: number, finished: boolean];
+
+function runOf(puzzle: PuzzleData, game: D3Game, level: Level, bot: D3Bot, n: number): LadderRun {
+  const play = playAs(bot, puzzle, `d3-ladder:${game}:${level}:${n}:${bot}`);
+  const run = gradeSteps(puzzle, asPhoneSends(puzzle, play.steps), play.timed);
+  return [run.score, run.isCorrect];
+}
+
+/**
+ * Both players' runs on the same deals, each dealt once (25 Dec 2026): an Expert Labyrinth takes about 2 s to deal and
+ * a tenth of that to play, and measuring the players one after the other dealt every maze twice. The figures are
+ * `measure`'s own; each player gets a fresh copy of the deal.
+ */
+export function bothRuns(game: D3Game, level: Level, deals = 100, from = 0): Record<D3Bot, LadderRun[]> {
+  const out: Record<D3Bot, LadderRun[]> = { average: [], elite: [] };
@@ -96,4 +115 @@ export function measure(game: D3Game, level: Level, bot: D3Bot, deals = 100, fro
-    const play = playAs(bot, puzzle, `d3-ladder:${game}:${level}:${n}:${bot}`);
-    const run = gradeSteps(puzzle, asPhoneSends(puzzle, play.steps), play.timed);
-    scores.push(run.score);
-    if (run.isCorrect) finished++;
+    for (const bot of ["average", "elite"] as const) out[bot].push(runOf(structuredClone(puzzle), game, level, bot, n));
@@ -100,0 +117,12 @@ export function measure(game: D3Game, level: Level, bot: D3Bot, deals = 100, fro
+  return out;
+}
+
+export const bothRows = (game: D3Game, level: Level, runs: Record<D3Bot, LadderRun[]>) => ({
+  level,
+  average: rowOf(game, level, "average", runs.average),
+  elite: rowOf(game, level, "elite", runs.elite),
+});
+
+function rowOf(game: D3Game, level: Level, bot: D3Bot, runs: readonly LadderRun[]): LadderRow {
+  const scores = runs.map(([score]) => score);
+  const finished = runs.filter(([, done]) => done).length;
diff --git a/scripts/d6-cards-levels-check.ts b/scripts/d6-cards-levels-check.ts
@@ -36 +36 @@ import { pinPreD6Levels } from "../src/lib/duel/d6Normal";
-import { setDealPin } from "../src/lib/duel/dealEra";
+import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra";
@@ -137 +137,2 @@ console.log("2. The deals: the new stamps, the clocks, the proved lists; d6PreLe
-      const fc = dealAt("freecell", l, n);
+      // Changed 25 Dec 2026 (Joe's standing rule): this proves freecellRev 6's levels, so the deal is pinned to them (freecellRev 7, the full table, and 8 came after, 22 Dec 2026); before: freecellPreCosts alone.
+      const fc = withDealOptions({ pins: ["freecellPreTable", "freecellPreCosts"] }, () => dealAt("freecell", l, n));
diff --git a/scripts/d6-strategy-levels-check.ts b/scripts/d6-strategy-levels-check.ts
@@ -40 +40 @@ import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra";
-import { inkBridgeGameFor, INK_BUCKET_W, INK_D6_FIGURES, INK_LEVEL_SETS, INK_REV_D6, INK_REV_HILLS, INK_RUN_TICKS } from "../src/lib/arcade/inkBridge";
+import { inkBridgeGameFor, INK_BUCKET_W, INK_D6_FIGURES, INK_LEVEL_SETS, INK_REV_D6, INK_REV_FLEX, INK_REV_HILLS, INK_RUN_TICKS } from "../src/lib/arcade/inkBridge";
@@ -266,0 +267,2 @@ console.log("4. Rainbow Bridge inkRev 16: the pot's width, each part on its leve
+  // Changed 25 Dec 2026 (Joe's standing rule): rooms deal inkRev 19 (flexible ink, 22 Dec 2026), so inkRev 16's deals are read under its own era's pin, and each line also reads the live stamp; before: dealAt("inkbridge", …) unpinned.
+  const inkD6Deal = (l: L | "normal", n: number) => pinned((on) => setDealPin("strategyPreRedesign", on), () => dealAt("inkbridge", l, n));
@@ -271,2 +273,3 @@ console.log("4. Rainbow Bridge inkRev 16: the pot's width, each part on its leve
-      const p = dealAt("inkbridge", l, n);
-      check(p.inkRev === INK_REV_D6 && p.level === l, `inkbridge ${l} ${n}: inkRev 16, level ${l}`);
+      const p = inkD6Deal(l, n);
+      const live = dealAt("inkbridge", l, n);
+      check(p.inkRev === INK_REV_D6 && p.level === l && live.inkRev === INK_REV_FLEX && live.level === l, `inkbridge ${l} ${n}: inkRev 16 in its era, inkRev 19 in rooms, level ${l}`);
@@ -299,2 +302,3 @@ console.log("4. Rainbow Bridge inkRev 16: the pot's width, each part on its leve
-    const p = dealAt("inkbridge", "normal", n);
-    check(p.inkRev === INK_REV_D6 && !("level" in p), `inkbridge normal ${n}: inkRev 16, no level`);
+    const p = inkD6Deal("normal", n);
+    const live = dealAt("inkbridge", "normal", n);
+    check(p.inkRev === INK_REV_D6 && !("level" in p) && live.inkRev === INK_REV_FLEX && !("level" in live), `inkbridge normal ${n}: inkRev 16 in its era, inkRev 19 in rooms, no level`);
diff --git a/scripts/depth-wordhunt-check.ts b/scripts/depth-wordhunt-check.ts
@@ -25,0 +26 @@ import { pinPreWordPlay } from "../src/lib/duel/wordPlay/stamps";
+import { setDealPin } from "../src/lib/duel/dealEra";
@@ -28,0 +30,2 @@ pinPreWordPlay(true);
+// Changed 25 Dec 2026 (Joe's standing rule): and the Word redesign (14 Dec 2026), whose stamps came between; before: pinned to preWordPlay alone.
+setDealPin("preWordRedesign", true);
diff --git a/scripts/desktop-buttons-check.tsx b/scripts/desktop-buttons-check.tsx
@@ -99 +99 @@ const SAMPLE_TEXT: Record<string, string[]> = {
-  bridges: ["Undo", "Reset"], fences: ["Undo", "Reset"], bomb: ["Defuse", "Reset"], countup: ["7", "⌫", "Enter"], spotdiff: ["Next picture"], symscan: ["Submit"], fillomino: ["5", "Eraser"],
+  bridges: ["Undo", "Reset"], fences: ["Undo", "Reset"], bomb: ["Defuse", "Reset"], spotdiff: ["Next picture"], fillomino: ["5", "Eraser"],
@@ -101,2 +101,2 @@ const SAMPLE_TEXT: Record<string, string[]> = {
-  tubes: ["Undo", "Reset"], checkout: ["Undo", "Throw"], equation: ["+", "−", "×", "÷", "Next"], kakuro: ["8", "Pencil", "Clear"],
-  measure: ["Fill", "Empty", "Reset"], numline: ["Place"], blockparty: ["Undo", "Reset"], laser: ["Fire", "Reset"], unblock: ["Undo", "Reset"],
+  tubes: ["Undo", "Reset"], checkout: ["Undo", "Throw"], kakuro: ["8", "Pencil", "Clear"],
+  numline: ["Place"], blockparty: ["Undo", "Reset"], laser: ["Fire", "Reset"], unblock: ["Undo", "Reset"],
@@ -104,0 +105,3 @@ const SAMPLE_TEXT: Record<string, string[]> = {
+  // Changed 25 Dec 2026 (Joe's standing rule): Tally, Operator, Brimful and Eagle Eye's buttons are retired with their games; the December games' buttons are read.
+  circuit: ["Hold for overdrive"], flow: ["Undo", "Undo, free", "Reset"], rings: ["Undo", "Reset", "Turn left", "Turn right"],
+  bintoss: ["Drag here to cancel"], numpyramid: ["Undo", "Skip"], trio: ["Undo", "Reset"],
@@ -121 +124,3 @@ for (const type of ["bridges", "fences"]) check(hintFor(type, "Undo", "actions",
-check(hintFor("shikaku", "Undo", "actions", 0) === null && hintFor("shikaku", "Reset", "actions", 1) === null, "buttons with no key get no hint (Shikaku)");
+// Changed 25 Dec 2026 (Joe's standing rule): Shikaku's Z and R work since the desktop pass, so its buttons say so; Integer Pyramid's Undo and Skip have no key.
+check(hintFor("shikaku", "Undo", "actions", 0) === "Z" && hintFor("shikaku", "Reset", "actions", 1) === "R", "Shikaku's Undo and Reset are hinted Z and R");
+check(hintFor("numpyramid", "Undo", "actions", 0) === null && hintFor("numpyramid", "Skip", "actions", 1) === null, "buttons with no key get no hint (Integer Pyramid)");
@@ -158 +163 @@ check(applyKeyHints(region, "maze") === 0, "a game with a hidden pad gets no hin
-doc.body.innerHTML = `<div id="r2"><button data-game-controls="actions">Submit</button><button data-game-controls="actions" disabled>Try</button></div>`;
+doc.body.innerHTML = `<div id="r2"><button data-game-controls="overdrive">Hold for overdrive</button><button data-game-controls="actions" disabled>Try</button></div>`;
@@ -160 +165,2 @@ const r2 = doc.getElementById("r2")! as unknown as ParentNode;
-check(applyKeyHints(r2, "symscan") === 1 && doc.querySelector("button")!.getAttribute("data-key-hint") === "Enter", "a controls row that is itself a button (Eagle Eye's Submit) gets its hint");
+// Changed 25 Dec 2026 (Joe's standing rule): Eagle Eye is retired; Circuit Duel's overdrive button is its row too; before: symscan's Submit, Enter.
+check(applyKeyHints(r2, "circuit") === 1 && doc.querySelector("button")!.getAttribute("data-key-hint") === "O", "a controls row that is itself a button (Circuit Duel's overdrive) gets its hint");
diff --git a/scripts/desktop-fairness-check.ts b/scripts/desktop-fairness-check.ts
@@ -26 +26 @@
- *   bun scripts/desktop-fairness-check.ts [--verbose]
+ *   bun scripts/desktop-fairness-check.ts [--part=k/2] [--verbose]   (part 1 plays Cue Ball, part 2 Apex and Free Cell)
@@ -30 +30 @@ import { join } from "node:path";
-import type { Page } from "playwright";
+import type { BrowserContext, Page } from "playwright";
@@ -52,0 +53,3 @@ const VERBOSE = process.argv.includes("--verbose");
+/** In halves since 25 Dec 2026 (252-301 s whole against run-checks' 300 s limit): the pure sections 1 and 2 run in both. */
+const PART = process.argv.find((a) => a.startsWith("--part="))?.slice(7).split("/").map(Number);
+if (PART && (PART[1] !== 2 || (PART[0] !== 1 && PART[0] !== 2))) throw new Error("desktop-fairness-check runs whole or as --part=1/2 or 2/2");
@@ -171,4 +174,4 @@ if (!CHROMIUM) {
-const GAMES = [
-  { type: "pool", mode: "rotate" },
-  { type: "racing", mode: "tall" },
-  { type: "freecell", mode: "wide" },
+const ALL_GAMES = [
+  { type: "pool", name: "Cue Ball (rotate)", mode: "rotate", part: 1 },
+  { type: "racing", name: "Apex (tall)", mode: "tall", part: 2 },
+  { type: "freecell", name: "Free Cell (wide)", mode: "wide", part: 2 },
@@ -175,0 +179 @@ const GAMES = [
+const GAMES = ALL_GAMES.filter((g) => !PART || g.part === PART[0]);
@@ -249,0 +254,8 @@ function cardGestures(size: { width: number; height: number }, W: number, H: num
+/**
+ * 24 Dec 2026: the cue is played in real time (poolCue.ts: held still for 120 ms on the way forward is a new, softer power). A
+ * computer busy enough to hold a scripted step back this long has not made the scripted gesture, so the round is opened
+ * again and played afresh, up to HAND_TRIES times; whatever the last one sent is judged as it stands.
+ */
+const HAND_STILL_MS = 100;
+const HAND_TRIES = 4;
+
@@ -306,0 +319 @@ async function play(page: Page, type: string): Promise<Captured> {
+  let stalled = false;
@@ -313,0 +327,5 @@ async function play(page: Page, type: string): Promise<Captured> {
+    await page.evaluate(() => {
+      const w = window as unknown as { __hand: { type: string; at: number }[] };
+      w.__hand = [];
+      for (const type of ["pointerdown", "pointermove", "pointerup"]) window.addEventListener(type, () => w.__hand.push({ type, at: performance.now() }), { capture: true });
+    });
@@ -318 +336,2 @@ async function play(page: Page, type: string): Promise<Captured> {
-    const path = [20, 50, 80, 110, 140, 170, 200, 160, 120, 80, 40, 20].map(back);
+    // 25 Dec 2026: the push goes on past where the cue was taken hold of, so the tip reaches the white whatever the hand's speed; before it stopped exactly there.
+    const path = [20, 50, 80, 110, 140, 170, 200, 160, 120, 80, 40, 0, -20].map(back);
@@ -327,0 +347,3 @@ async function play(page: Page, type: string): Promise<Captured> {
+    const hand = await page.evaluate(() => (window as unknown as { __hand: { type: string; at: number }[] }).__hand);
+    const push = hand.slice(hand.map((e) => e.type).lastIndexOf("pointerdown"));
+    stalled = hand[1]!.at - hand[0]!.at >= HAND_STILL_MS || push.some((e, i) => i > 0 && e.at - push[i - 1]!.at >= HAND_STILL_MS);
@@ -333 +355 @@ async function play(page: Page, type: string): Promise<Captured> {
-  return { ...got, cue, strokes, wantPayloads: cards?.payloads ?? null, rotated: geo.rotated, mode: geo.mode, scale: own.w / geo.W, ...{ W: geo.W, H: geo.H } } as Captured;
+  return { ...got, stalled, cue, strokes, wantPayloads: cards?.payloads ?? null, rotated: geo.rotated, mode: geo.mode, scale: own.w / geo.W, ...{ W: geo.W, H: geo.H } } as Captured;
@@ -340,0 +363,11 @@ function expected(strokes: { x: number; y: number }[][]): { x: number; y: number
+/**
+ * Changed 24 Dec 2026 (Joe's standing rule): since poolRev 9 (23 Dec 2026) Cue Ball's 3D view stands upright behind the white and is not
+ * turned, so the turned table is the flat one a device without 3D gets; the check plays that, and section 3b proves the 3D round
+ * stands upright. Before: whichever view the browser drew.
+ */
+async function flatTable(context: BrowserContext): Promise<void> {
+  await context.addInitScript(() => {
+    (window as unknown as { __DUELZ_3D__: string[] }).__DUELZ_3D__ = [];
+  });
+}
+
@@ -349 +382,3 @@ try {
-    for (const viewport of [...DESKTOPS, ...PHONES]) {
+    let tries = 0;
+    for (let v = 0; v < DESKTOPS.length + PHONES.length; v++) {
+      const viewport = [...DESKTOPS, ...PHONES][v]!;
@@ -351 +386 @@ try {
-      const { context, page } = await openThemeScreen(browser, server.origin, roomRound(game.type, true), viewport);
+      const { context, page } = await openThemeScreen(browser, server.origin, roomRound(game.type, true), viewport, game.type === "pool" ? flatTable : undefined);
@@ -355 +390,7 @@ try {
-        const got = (await play(page, game.type)) as Captured & { W: number; H: number; cue: { x: number; y: number }[]; strokes: { x: number; y: number }[][]; wantPayloads: unknown[] | null };
+        const got = (await play(page, game.type)) as Captured & { stalled: boolean; W: number; H: number; cue: { x: number; y: number }[]; strokes: { x: number; y: number }[][]; wantPayloads: unknown[] | null };
+        if (got.stalled && ++tries < HAND_TRIES) {
+          if (VERBOSE) console.log(`${at}: the hand was held up; played again`);
+          v--;
+          continue;
+        }
+        tries = 0;
@@ -415,0 +457,2 @@ try {
+  /* 3b. Cue Ball's 3D round on a desktop: upright, not turned */
+  if (GAMES.some((g) => g.type === "pool")) await poolIn3d();
@@ -420,0 +464,14 @@ try {
+async function poolIn3d(): Promise<void> {
+  const { context, page } = await openThemeScreen(browser, server.origin, roomRound("pool", true), DESKTOPS[0]!);
+  try {
+    await page.locator("[data-arcade-play] [data-game-arena]").first().waitFor({ timeout: 30_000 });
+    const three = await page.evaluate(() => ({ mode: document.querySelector("[data-arcade-play]")?.getAttribute("data-desktop-mode"), turned: Boolean(document.querySelector("[data-arena-rotor]")) }));
+    if (three.mode !== "tall" || three.turned) fail(`pool in 3D: desktop mode ${three.mode}${three.turned ? ", turned" : ""}, want tall and upright`);
+    proofs++;
+  } catch (e) {
+    fail(`pool in 3D: harness: ${String((e as Error).message ?? e).split("\n")[0]}`);
+  } finally {
+    await context.close();
+  }
+}
+
@@ -475 +532 @@ console.log(
-  `PASS: desktop fairness: ${proofs} proofs. A turned arena maps every point back exactly; keys and swipes on a turned world move it the way they move on screen; ${scanned} sim, replay and grader files never see the presentation; Cue Ball (rotate), Apex (tall) and Free Cell (wide) receive the scripted world points and the same payloads at 1440x900 and 1920x1080 and on every phone drawing them at 1 px a unit or more; the same payloads give the same sim state, score and checksum.`,
+  `PASS: desktop fairness: ${proofs} proofs. A turned arena maps every point back exactly; keys and swipes on a turned world move it the way they move on screen; ${scanned} sim, replay and grader files never see the presentation; ${GAMES.map((g) => g.name).join(", ")} receive${GAMES.length === 1 ? "s" : ""} the scripted world points and the same payloads at 1440x900 and 1920x1080 and on every phone drawing them at 1 px a unit or more; the same payloads give the same sim state, score and checksum.`,
diff --git a/scripts/desktop-geometry-check.tsx b/scripts/desktop-geometry-check.tsx
@@ -38 +38,2 @@
- *   bun scripts/desktop-geometry-check.tsx [--verbose] [--shots=<dir>]
+ *   bun scripts/desktop-geometry-check.tsx [--verbose] [--shots=<dir>] [--part=k/n]
+ *   (--part, 25 Dec 2026: every n-th page and game from the k-th; the resize, keys and touch runs go round the parts in turn)
@@ -57,0 +59,7 @@ const VERBOSE = args.includes("--verbose");
+const [PART, PARTS] = (args.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
+if (!(PART >= 1 && PART <= PARTS)) {
+  console.log("FAIL: bad --part");
+  process.exit(1);
+}
+/** Whether the i-th of a list is this part's (all of them without --part). */
+const mine = (i: number): boolean => i % PARTS === PART - 1;
@@ -214,0 +223,8 @@ function playProbe() {
+  // Changed 25 Dec 2026 (Joe's standing rule): Tilt and Orbit are live 3D views now; the 3D host draws at exactly SOFTWARE_RATIO (0.7,
+  // src/lib/three/host.ts) of the ratio on a software renderer, as desktop-layout-check already reads it; before: 1 for every canvas.
+  const softwareScale = (c: HTMLCanvasElement): number => {
+    const gl = c.matches("canvas[data-three-view]") && (window as unknown as { __DUELZ_3D_FULL__?: boolean }).__DUELZ_3D_FULL__ !== true ? c.getContext("webgl2") : null;
+    if (!gl) return 1;
+    const info = gl.getExtension("WEBGL_debug_renderer_info");
+    return /swiftshader|llvmpipe|softpipe|software/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) ? 0.7 : 1;
+  };
@@ -246 +262 @@ function playProbe() {
-    canvas: canvas ? { css: box(canvas), w: canvas.width, h: canvas.height } : null,
+    canvas: canvas ? { css: box(canvas), w: canvas.width, h: canvas.height, scale: softwareScale(canvas) } : null,
@@ -362 +378 @@ function judgePlay(m: ReturnType<typeof playProbe>, arcade: boolean, problems: s
-    const wantW = Math.round(m.canvas.css!.w * Math.min(m.dpr, 2));
+    const wantW = Math.round(m.canvas.css!.w * Math.min(m.dpr, 2) * m.canvas.scale);
@@ -452 +468 @@ try {
-  for (const p of pages) {
+  for (const p of pages.filter((_, i) => mine(i))) {
@@ -469 +485 @@ try {
-  for (const type of [...PUZZLES, ...ARCADE]) {
+  for (const type of [...PUZZLES, ...ARCADE].filter((_, i) => mine(i))) {
@@ -491 +507 @@ try {
-  {
+  if (mine(0)) {
@@ -513 +529 @@ try {
-  {
+  if (mine(1 % PARTS)) {
@@ -544 +560 @@ try {
-  {
+  if (mine(2 % PARTS)) {
diff --git a/scripts/desktop-layout-check.ts b/scripts/desktop-layout-check.ts
@@ -106 +106 @@ let judged = 0;
-async function open(browser: Browser, origin: string, screen: ThemeScreen, viewport: ThemeViewport, banners = false, touch = false, plainArena = false) {
+async function open(browser: Browser, origin: string, screen: ThemeScreen, viewport: ThemeViewport, banners = false, touch = false, plainArena = false, flat = false) {
@@ -112,0 +113 @@ async function open(browser: Browser, origin: string, screen: ThemeScreen, viewp
+    if (flat) await context.addInitScript(() => ((window as unknown as { __DUELZ_3D__: string[] }).__DUELZ_3D__ = []));
@@ -247 +248,3 @@ function probe() {
-      if (c.matches("canvas.sc-canvas, canvas.rg-3d, canvas.bt-3d")) {
+      // Changed 25 Dec 2026 (Joe's standing rule): so are the arcade stages' (data-three-view, data-arena-3d), in 3D for everyone since
+      // 24 December; before: only those three.
+      if (c.matches("canvas.sc-canvas, canvas.rg-3d, canvas.bt-3d, canvas[data-three-view], canvas[data-arena-3d]")) {
@@ -256 +259,3 @@ function probe() {
-      return { w: c.width, h: c.height, cssW: c.offsetWidth, cssH: c.offsetHeight, softwareVault };
+      // The stage's own scale (Bomb Defusal draws its whole look at scale(k)): the canvas is that much sharper, to stay crisp on screen.
+      const scale = Number(/scale\(([\d.]+)\)/.exec(c.closest<HTMLElement>(".bomb-look-in")?.style.transform ?? "")?.[1] ?? 1);
+      return { w: c.width, h: c.height, cssW: c.offsetWidth, cssH: c.offsetHeight, softwareVault, scale, pixelArt: getComputedStyle(c).imageRendering === "pixelated", idleFx: c.matches(".bomb-fx") };
@@ -381 +386 @@ function judgeFrame(m: Probe, type: PuzzleType, at: DeskGeometry, problems: stri
-function judgeGame(m: Probe, type: PuzzleType, problems: string[]) {
+function judgeGame(m: Probe, type: PuzzleType, problems: string[], want: string = DESKTOP_MODES[type].mode) {
@@ -384 +389,2 @@ function judgeGame(m: Probe, type: PuzzleType, problems: string[]) {
-  const at = spec ? deskGeometry(m.innerW, m.innerH, spec.ratio) : null;
+  // A turned board keeps the plain arena, so it must not be framed (Cue Ball's flat table, 25 Dec 2026).
+  const at = spec && want !== "rotate" ? deskGeometry(m.innerW, m.innerH, spec.ratio) : null;
@@ -389 +394,0 @@ function judgeGame(m: Probe, type: PuzzleType, problems: string[]) {
-  const want = DESKTOP_MODES[type].mode;
@@ -402 +407,11 @@ function judgeGame(m: Probe, type: PuzzleType, problems: string[]) {
-      const expected = c.softwareVault ? ratio * 0.7 : ratio;
+      // Changed 25 Dec 2026 (Joe's standing rule), two signed looks; before: the next lines for them too. Bomb Defusal's finish layer holds no
+      // pixels until the finish; Touchdown's key pictures are pixel art, drawn at their art's size and enlarged evenly.
+      if (c.idleFx) {
+        if (c.w !== 0) problems.push(`the finish's layer holds ${c.w}px while the game is live`);
+        continue;
+      }
+      if (c.pixelArt) {
+        if (!c.w || !c.h || Math.abs(c.cssW / c.w - c.cssH / c.h) > 0.05) problems.push(`a pixel picture of ${c.w}×${c.h} stretched to ${c.cssW}×${c.cssH}`);
+        continue;
+      }
+      const expected = (c.softwareVault ? ratio * 0.7 : ratio) * c.scale;
@@ -523 +538,4 @@ try {
-  for (const [type, viewport] of cases) {
+  // Changed 25 Dec 2026 (Joe's standing rule): Cue Ball's 3D view stands upright (poolRev 9), its flat table is still turned. Each is judged:
+  // the flat table at every size as before, and the 3D view upright; before: only the turned table.
+  const runs = cases.flatMap(([type, viewport]) => (type === "pool" ? [{ type, viewport, flat: true }, { type, viewport, flat: false }] : [{ type, viewport, flat: false }]));
+  for (const { type, viewport, flat } of runs) {
@@ -525 +543,2 @@ try {
-    const { context, page } = await open(browser, server.origin, screen, viewport);
+    const want = type === "pool" && !flat ? "tall" : DESKTOP_MODES[type].mode;
+    const { context, page } = await open(browser, server.origin, screen, viewport, false, false, false, flat);
@@ -531 +550 @@ try {
-      judgeGame(await page.evaluate(probe), type, problems);
+      judgeGame(await page.evaluate(probe), type, problems, want);
@@ -535 +554 @@ try {
-    await report(`${gameDisplayName(type)} (${type}, ${DESKTOP_MODES[type].mode}) ${viewport.name}`, problems, page);
+    await report(`${gameDisplayName(type)} (${type}, ${want}${flat ? ", flat" : ""}) ${viewport.name}`, problems, page);
diff --git a/scripts/expansion-e2-check.ts b/scripts/expansion-e2-check.ts
@@ -22,0 +23,2 @@ import { SNAKE_REV_OVERCHARGE } from "../src/lib/arcade/snake"; // Changed with
+import { BEAT_REV_SONG, BEAT_SONG_STD } from "../src/lib/arcade/beatSong";
+import { BURST_REV_FUSION } from "../src/lib/arcade/burstFusion";
@@ -73 +75,2 @@ ok((generatePuzzle("snake") as any).snakeRev === SNAKE_REV_LOOPS /* 22 Dec 2026:
-ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_LANES + 1 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1, "rooms deal beatRev 14 (beatRev 13's play with Overcharge; beatRev 12 and 11 before the ladder and the Retro overhaul, beatRev 10 before the scoring standard, beatRev 9 before the phone notes)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
+// Changed 25 Dec 2026 (Joe's standing rule): rooms deal beatRev 16 (the song and its choices, 22 Dec 2026); before: beatRev === BEAT_REV_LANES + 1.
+ok((generatePuzzle("beat") as any).beatRev === BEAT_REV_SONG && BEAT_REV_SONG === BEAT_REV_LANES + 3 && BEAT_REV_LANES === BEAT_REV_FLOOR + 1 && BEAT_REV_FLOOR === BEAT_REV_STD + 1 && BEAT_REV_STD === BEAT_REV_EASE + 1, "rooms deal beatRev 16 (the song and its choices; beatRev 14, beatRev 13's play with Overcharge, before it; beatRev 12 and 11 before the ladder and the Retro overhaul, beatRev 10 before the scoring standard, beatRev 9 before the phone notes)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
@@ -77 +80,2 @@ ok(ROUND_MAX.snake === 200 && ROUND_MAX.beat === 200, "ROUND_MAX: Meteor and Tem
-ok(LIVE_BANDS.snake.curve === SNAKE_V18_BAND_CURVE && LIVE_BANDS.beat.std?.rev === BEAT_REV_LANES + 1 && JSON.stringify(LIVE_BANDS.beat.std?.parts) === JSON.stringify(BEAT_STD_SPEC_V13.parts) && BEAT_STD_SPEC_V13.parts.length === BEAT_STD_SPEC.parts.length && BEAT_V10_BAND_CURVE === BEAT_V9_BAND_CURVE, "the help reads the new curves (Meteor: snakeRev 12's straight core line; Tempo's standard since beatRev 11)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
+// Changed 25 Dec 2026 (Joe's standing rule): Tempo's live spec is beatRev 16's (Shared notes 150, Choices 50); before: std.rev === BEAT_REV_LANES + 1 with BEAT_STD_SPEC_V13's parts.
+ok(LIVE_BANDS.snake.curve === SNAKE_V18_BAND_CURVE && LIVE_BANDS.beat.std?.rev === BEAT_REV_SONG && JSON.stringify(LIVE_BANDS.beat.std?.parts) === JSON.stringify(BEAT_SONG_STD.parts) && BEAT_SONG_STD.parts.map((p) => p.max).join() === "150,50" && BEAT_STD_SPEC_V13.parts.length === BEAT_STD_SPEC.parts.length && BEAT_V10_BAND_CURVE === BEAT_V9_BAND_CURVE, "the help reads the new curves (Meteor: snakeRev 12's straight core line; Tempo's standard since beatRev 11)"); // Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13)
@@ -85 +89,2 @@ ok(liveStrictRev("snake") === SNAKE_REV_STRICT && liveStrictRev("beat") === BEAT
-ok((generatePuzzle("burst") as any).burstRev === BURST_REV_OVERCHARGE /* Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): burstRev 15, burstRev 14's play with Overcharge */ && ROUND_MAX.burst === 200 && liveStrictRev("burst") === BURST_REV_STRICT && BURST_V6_BAND_CURVE.points.at(-1) === 140, "Fission is not E2's: burstRev 6 stays its strict revision (its strict curve, 140 at the top); rooms deal burstRev 14 (D5's middle atoms, after the Retro overhaul's 13; burstRev 11 before it, burstRev 10's play, the arcade scoring standard, after E9's burstRev 8 and the phone-test notes' 9) at 200");
+// Changed 25 Dec 2026 (Joe's standing rule): rooms deal burstRev 18 (splits, fusions and a boss, 22 Dec 2026); before: burstRev === BURST_REV_OVERCHARGE.
+ok((generatePuzzle("burst") as any).burstRev === BURST_REV_FUSION && BURST_REV_FUSION === BURST_REV_OVERCHARGE + 3 && ROUND_MAX.burst === 200 && liveStrictRev("burst") === BURST_REV_STRICT && BURST_V6_BAND_CURVE.points.at(-1) === 140, "Fission is not E2's: burstRev 6 stays its strict revision (its strict curve, 140 at the top); rooms deal burstRev 18 (splits, fusions and a boss, after D5's middle atoms on burstRev 14 and the Retro overhaul's 13; burstRev 11 before it, burstRev 10's play, the arcade scoring standard, after E9's burstRev 8 and the phone-test notes' 9) at 200");
diff --git a/scripts/first-paint-check.ts b/scripts/first-paint-check.ts
@@ -39,0 +40 @@ import { startSafeAreaServer } from "./safe-area-server";
+import { partOf } from "./theme-screens";
@@ -478,0 +480 @@ try {
+  const rounds: (() => Promise<void>)[] = [];
@@ -480,2 +482,2 @@ try {
-    for (const game of practiceGames) await practiceRound(game, false);
-    for (const game of roomGames) await roomRound(game, false);
+    for (const game of practiceGames) rounds.push(() => practiceRound(game, false));
+    for (const game of roomGames) rounds.push(() => roomRound(game, false));
@@ -483,2 +485,4 @@ try {
-  for (const game of latePracticeGames) await practiceRound(game, true);
-  for (const game of lateRoomGames) await roomRound(game, true);
+  for (const game of latePracticeGames) rounds.push(() => practiceRound(game, true));
+  for (const game of lateRoomGames) rounds.push(() => roomRound(game, true));
+  // `--part=k/n` (24 Dec 2026): every n-th round from the k-th; the parts together are the whole run.
+  for (const round of partOf(rounds, args)) await round();
diff --git a/scripts/fission-repeat-check.ts b/scripts/fission-repeat-check.ts
@@ -87 +87,6 @@ try {
-    for (let s = 0; s < 150 && !(await again.count()); s++) await page.clock.runFor(1000);
+    // Changed 25 Dec 2026 (Joe's standing rule): the round end holds on its performance box (24 Dec 2026) until Continue is pressed; before: the reveal came by itself.
+    const on = page.getByRole("button", { name: "Continue", exact: true });
+    for (let s = 0; s < 150 && !(await again.count()); s++) {
+      await page.clock.runFor(1000);
+      if (await on.count()) await on.first().click({ timeout: 5_000 }).catch(() => {});
+    }
diff --git a/scripts/goal-line-check.ts b/scripts/goal-line-check.ts
@@ -5 +5 @@
- * publish a progress count (Lamplighter, Shikaku, Trail, Tents and Trees), at 320x568, 375x667 and 390x844: the goal
+ * publish a progress count (Shikaku, Trail, Tents and Trees), at 320x568, 375x667 and 390x844: the goal
@@ -7,0 +8 @@
+ * Lamplighter's signed look (24 Dec 2026) has one count straight on the background instead: no goal line, that count whole.
@@ -9 +10 @@
- *   bun scripts/goal-line-check.ts [--shots=<dir>]
+ *   bun scripts/goal-line-check.ts [--shots=<dir>] [--part=k/3]   (part k is one of the three sizes)
@@ -17,0 +19 @@ if (shots) mkdirSync(shots, { recursive: true });
+const part = process.argv.find((a) => a.startsWith("--part="))?.slice(7).split("/").map(Number);
@@ -22 +24 @@ const SIZES: ThemeViewport[] = [
-];
+].filter((_, i) => !part || i % part[1]! === part[0]! - 1);
@@ -23,0 +26,2 @@ const TYPES = ["lightup", "shikaku", "trail", "tents"];
+/** Signed looks with their own count in place of the goal line (src/puzzles/logicB/kit.css). */
+const OWN_COUNT = ["lightup"];
@@ -35,0 +40 @@ let drawn = 0;
+let counts = 0;
@@ -45,0 +51,18 @@ try {
+          // Changed 24 Dec 2026 (Joe's standing rule): Lamplighter's signed look replaces the goal line with its own count, which must be whole in its place; before: a goal line for all four games.
+          if (OWN_COUNT.includes(type)) {
+            await page.waitForSelector("[data-lb-count]", { timeout: 15_000 });
+            const own = await page.evaluate(() => {
+              const el = document.querySelector<HTMLElement>("[data-lb-count]")!;
+              const range = document.createRange();
+              range.selectNodeContents(el);
+              const r = range.getBoundingClientRect();
+              const line = document.querySelector<HTMLElement>("[data-goal-line]");
+              return { text: el.textContent ?? "", size: parseFloat(getComputedStyle(el).fontSize), cut: el.scrollWidth > el.clientWidth + 0.5, left: r.left, right: r.right, w: window.innerWidth, line: !!line && line.getBoundingClientRect().height > 0 };
+            });
+            counts++;
+            if (!/\d/.test(own.text)) failures.push(`${key}: its own count shows no figure ("${own.text}")`);
+            if (own.cut || own.left < -0.5 || own.right > own.w + 0.5) failures.push(`${key}: its own count is cut: "${own.text}"`);
+            if (own.size < 10) failures.push(`${key}: its own count is ${own.size}px, under 10 px`);
+            if (own.line) failures.push(`${key}: a goal line is drawn beside its own count`);
+            continue;
+          }
@@ -106 +129 @@ if (failures.length) {
-console.log(`PASS goal-line-check: ${drawn} goal lines (${TYPES.join(", ")} at 320x568, 375x667 and 390x844; ${withProgress} with a progress count, ${wrapped} on two lines), the goal whole, never "…", the line still 24 px`);
+console.log(`PASS goal-line-check: ${drawn} goal lines and ${counts} own count(s) (${TYPES.join(", ")} at ${SIZES.map((s) => s.name).join(", ")}; ${withProgress} with a progress count, ${wrapped} on two lines), the goal whole, never "…", the line still 24 px`);
diff --git a/scripts/hills-ui-check.tsx b/scripts/hills-ui-check.tsx
@@ -204,2 +204,5 @@ setHillFunctionsForChecks({
-  const revealBlock = practice.slice(practice.indexOf('if (stage === "reveal" && graded)'), practice.indexOf("const StageComponent"));
-  check(revealBlock.length > 100 && !/[Hh]ill/.test(revealBlock.replace('hillRun.current && hillRule(type) === "best" ? load(type, true, HILL_LEVEL, true) : load(type, true)', "")), "nothing hill-related on the reveal but Play again");
+  const revealBlock = practice.slice(practice.indexOf('if (stage === "reveal" && graded)'), practice.indexOf("const clockActive = clockStart"));
+  // Changed 24 Dec 2026 (Joe's standing rule): Five Hands' "same deal" button (fiveHandsRev 5, 22 Dec 2026) names the hill run
+  // only to stay off it, so that one condition is allowed too (with #932's "no offline result still waiting" in it, 25 Dec 2026); the reveal's part ends where the live round's clock line starts
+  // (before: at "const StageComponent", which practice.tsx no longer has).
+  check(revealBlock.length > 100 && !/[Hh]ill/.test(revealBlock.replace('hillRun.current && hillRule(type) === "best" ? load(type, true, HILL_LEVEL, true) : load(type, true)', "").replace("SAME_DEAL_TYPES.has(type) && waitingRun === null && !hillRun.current", "")), "nothing hill-related on the reveal but Play again and the same-deal button staying off a hill run");
diff --git a/scripts/hover-ladder-check.ts b/scripts/hover-ladder-check.ts
@@ -48,0 +49 @@ import { HOVER_LEVELS, HOVER_LEVELS_V12, HOVER_RACE_LEVELS } from "../src/lib/ar
+import { HOVER_REV_RACE, HR_V16_BAND_CURVE } from "../src/lib/arcade/hoverRace";
@@ -118,3 +119,3 @@ section("2. The stamp and the pin");
-  ok(LIVE_BANDS.hover.rev === HOVER_REV_FIT + 1 && LIVE_BANDS.hover.curve === HOVER_V12_BAND_CURVE, "LIVE_BANDS names hoverRev 13 (hoverRev 12's play with Overcharge) and its core line"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  ok(/hoverRev=13\b/.test(PRACTICE_STAMPS.hover ?? ""), `practice stamps name hoverRev 13 (${PRACTICE_STAMPS.hover})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  ok((hoverPuzzle.generate() as unknown as { hoverRev: number }).hoverRev === HOVER_REV_FIT, "practice's definition deals hoverRev 12");
+  ok(LIVE_BANDS.hover.rev === HOVER_REV_RACE && LIVE_BANDS.hover.curve === HR_V16_BAND_CURVE, "LIVE_BANDS names hoverRev 16 (the race) and its core line"); // Changed 24 Dec 2026 (Joe's standing rule): hoverRev 16 (22 Dec 2026; hoverRace-check); before: hoverRev 13 on HOVER_V12_BAND_CURVE
+  ok(/hoverRev=16\b/.test(PRACTICE_STAMPS.hover ?? ""), `practice stamps name hoverRev 16 (${PRACTICE_STAMPS.hover})`); // Changed 24 Dec 2026 (Joe's standing rule); before: 13
+  ok((hoverPuzzle.generate() as unknown as { hoverRev: number }).hoverRev === HOVER_REV_RACE, "practice's definition deals hoverRev 16"); // Changed 24 Dec 2026 (Joe's standing rule); before: hoverRev 12
diff --git a/scripts/hud-channel-check.ts b/scripts/hud-channel-check.ts
@@ -138,0 +139,5 @@ for (const type of RETRO_TYPES) {
+  takeHud();
+  // Changed 24 Dec 2026 (Joe's standing rule): the signed Retro pictures draw no counts on the play screen; the games note
+  // them only while a computer's side panel lists them (retroFoot.renderer.ts sidePanel), so the items are read off the
+  // world, as that panel reads them. Before: read from the draw in the world.
+  pixels((ctx) => withHudInWorld(false, () => paint(ctx)), w, h);
diff --git a/scripts/hud-contrast-check.ts b/scripts/hud-contrast-check.ts
@@ -72,0 +73,4 @@ try {
+            // Changed 24 Dec 2026 (Joe's standing rule): the signed looks draw one count on the background in place of the pills, so its words and figures are read too; before: .jz-status-value only.
+            document.querySelectorAll("[data-play-count], [data-play-count] *").forEach((e) => {
+              if ([...e.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? "").trim()) && !e.closest(".sr-only")) push(e, "count");
+            });
@@ -88 +92,3 @@ try {
-            for (const dx of [-3, t.w + 3]) {
+            // A count's own small picture may stand beside its words, so a count is read just above and below them instead.
+            const at = t.kind === "count" ? [[t.w / 2, -2], [t.w / 2, t.h + 2]] : [[-3, t.h / 2], [t.w + 3, t.h / 2]];
+            for (const [dx, dy] of at as [number, number][]) {
@@ -90,2 +96,2 @@ try {
-              const py = Math.round((t.y + t.h / 2) * scale);
-              if (px < 0 || px >= png.width) continue;
+              const py = Math.round((t.y + dy) * scale);
+              if (px < 0 || px >= png.width || py < 0 || py >= png.height) continue;
@@ -98 +104 @@ try {
-            if (t.kind === "value") pills++;
+            if (t.kind !== "button") pills++;
@@ -118 +124 @@ if (scan) process.exit(0);
-if (pills === 0) failures.push("no label-and-value pill was drawn in any round");
+if (pills === 0) failures.push("no count or label-and-value pill was drawn in any round");
@@ -124 +130 @@ if (failures.length) {
-console.log(`PASS hud-contrast-check: ${judged} texts (${pills} pill values) at 4.5:1 or more`);
+console.log(`PASS hud-contrast-check: ${judged} texts (${pills} counts and pill values) at 4.5:1 or more`);
diff --git a/scripts/identity-screens-check.tsx b/scripts/identity-screens-check.tsx
@@ -544 +544,2 @@ for (const [who, n, shows] of [
-    const NEEDS: Record<string, number> = { amber: 10, "rose-quartz": 20, ruby: 30, jade: 50, amethyst: 75, aquamarine: 100, sapphire: 125, pearl: 150, obsidian: 200, diamond: 249 };
+    // Changed 25 Dec 2026 (Joe's standing pre-approval of 18 Dec for star totals): 324 with 108 live games; before: 249.
+    const NEEDS: Record<string, number> = { amber: 10, "rose-quartz": 20, ruby: 30, jade: 50, amethyst: 75, aquamarine: 100, sapphire: 125, pearl: 150, obsidian: 200, diamond: 324 };
@@ -736,2 +737,4 @@ for (const [who, n, shows] of [
-      /\{progress \? \(\s*<section aria-label="Mastery stars"/.test(source) &&
-        /\{starTotalLine\(progress\)\}/.test(source) && /const progress = usePracticeProgress\(\);/.test(source) &&
+      // Changed 25 Dec 2026 (Joe's standing rule): the signed You page shows the stars on a dial, "21 /324"; before: a "{starTotalLine(progress)}" line.
+      /<section aria-label="Mastery stars" data-profile-mastery=\{progress\?\.stars\}/.test(source) &&
+        /\{progress\?\.stars \?\? 0\}\s*<small>\/\{STAR_TOTAL_MAX\}<\/small>/.test(source) &&
+        /ariaLabel=\{progress \? `\$\{starTotalLine\(progress\)\}/.test(source) && /const progress = usePracticeProgress\(\);/.test(source) &&
@@ -739,2 +742,3 @@ for (const [who, n, shows] of [
-        starTotalLine(view) === "21 / 249 stars",
-      "Profile's Mastery stars section shows the server's star total out of 249",
+        // Changed 25 Dec 2026 (Joe's standing pre-approval of 18 Dec for star totals): 108 × 3 = 324; before: 249.
+        starTotalLine(view) === "21 / 324 stars",
+      "Profile's Mastery stars section shows the server's star total out of 324",
diff --git a/scripts/ink-v11-check.ts b/scripts/ink-v11-check.ts
@@ -37 +37 @@ import {
-  INK_REV_D6,
+  INK_REV_FLEX,
@@ -82 +82 @@ section("Rooms deal inkRev 11; older stamps unchanged");
-  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_SPREAD === INK_REV_EXPAND + 1 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ live.rev === INK_REV_D6 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures), measured against inkRev 8");
+  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_SPREAD === INK_REV_EXPAND + 1 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ /* Changed 24 Dec 2026 (Joe's standing rule): LIVE_BANDS lists inkRev 19 (the flexible ink); before: INK_REV_D6, inkRev 16. */ live.rev === INK_REV_FLEX && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 19, measured against inkRev 8");
diff --git a/scripts/killer-sudoku-stage-check.tsx b/scripts/killer-sudoku-stage-check.tsx
@@ -12 +12 @@
- *  5. Solving submits the one grid once; the finish follows the frame's mark (win: every tab gold; loss: the wrong
+ *  5. Solving submits the one grid once; the finish follows the shared round end (win: every tab gold; loss: the wrong
@@ -47,0 +48 @@ const { miniSudokuPuzzle } = await import("../src/puzzles/miniSudoku");
+const { setRoundEndMoment } = await import("../src/lib/roundEnd/moment");
@@ -186,2 +187,2 @@ for (const level of LEVELS) {
-  // The frame's win mark: every tab gold (held state).
-  const arena = root.querySelector("[data-game-arena]")!;
+  // The round end's win: every tab gold (held state).
+  // Changed 24 Dec 2026 (Joe's standing rule): the signed finish follows the shared round end; before: arena.setAttribute("data-board-finished", "win").
@@ -189 +190 @@ for (const level of LEVELS) {
-    arena.setAttribute("data-board-finished", "win");
+    setRoundEndMoment({ type: "sudoku", phase: "box", outcome: { result: "win" }, startedAt: 0, ms: Infinity, still: true });
@@ -192 +193 @@ for (const level of LEVELS) {
-  ok(root.querySelector("[data-killer-tray]")?.getAttribute("data-finish") === "win", `${level}: the frame's win mark plays the board's own finish`);
+  ok(root.querySelector("[data-killer-tray]")?.getAttribute("data-finish") === "win", `${level}: the round end's win plays the board's own finish`);
@@ -193,0 +195 @@ for (const level of LEVELS) {
+  setRoundEndMoment(null);
@@ -207 +209 @@ for (const level of LEVELS) {
-  const arena = root.querySelector("[data-game-arena]")!;
+  // Changed 24 Dec 2026 (Joe's standing rule): as above; before: arena.setAttribute("data-board-finished", "loss").
@@ -209 +211 @@ for (const level of LEVELS) {
-    arena.setAttribute("data-board-finished", "loss");
+    setRoundEndMoment({ type: "sudoku", phase: "box", outcome: { result: "loss", cause: "clock" }, startedAt: 0, ms: Infinity, still: true });
@@ -212 +214 @@ for (const level of LEVELS) {
-  ok(root.querySelector("[data-killer-tray]")?.getAttribute("data-finish") === "loss", "loss: the frame's loss mark plays the board's own finish");
+  ok(root.querySelector("[data-killer-tray]")?.getAttribute("data-finish") === "loss", "loss: the round end's loss plays the board's own finish");
@@ -215,0 +218 @@ for (const level of LEVELS) {
+  setRoundEndMoment(null);
diff --git a/scripts/logic-1-levels-check.tsx b/scripts/logic-1-levels-check.tsx
@@ -54,0 +55,5 @@ const { generatePuzzle, gradeAnswer } = await import("../src/lib/duel/generate.s
+// Changed 24 Dec 2026 (Joe's standing rule): Box Six became Killer Sudoku on 14 Dec 2026 (killer-sudoku-*-checks) and the
+// Logic games took new stamps on 22 Dec 2026 (logic-dec22-*-checks); this check proves the levels before them, so it deals
+// them as rooms did then. No assertion changed.
+const { setDealPin } = await import("../src/lib/duel/dealEra");
+for (const pin of ["preKiller", "tubesPreAgreed", "towerPreAgreed", "preTowerScatter", "floodPreAgreed", "floodPreWide"] as const) setDealPin(pin, true);
diff --git a/scripts/logic-levels-check.ts b/scripts/logic-levels-check.ts
@@ -244 +244,3 @@ if (GAMES.includes("trail")) check("trail easy: the count and \"to go\" follow t
-  assert.match(stage, /const toFill = data \? trToFill\(data\.givens\)/);
+  // Changed 24 Dec 2026 (Joe's standing rule): the signed Trail counts its path, "Path n/total", on the board's own squares; before: /const toFill = data \? trToFill\(data\.givens\)/.
+  assert.match(stage, /const total = data \? data\.givens\.length : 36;/);
+  assert.match(stage, /`Path \$\{dragLength\}\/\$\{total\}`/);
diff --git a/scripts/logic-overhaul-1-check.tsx b/scripts/logic-overhaul-1-check.tsx
@@ -35,0 +36,3 @@ g["CustomEvent"] = (win as unknown as Record<string, unknown>)["CustomEvent"];
+// Changed 25 Dec 2026 (Joe's standing rule): the stages move focus on the next frame (tower.tsx), which bun has no function for; before: no stub.
+g["requestAnimationFrame"] ??= (run: FrameRequestCallback) => setTimeout(() => run(performance.now()), 0) as unknown as number;
+g["cancelAnimationFrame"] ??= (id: number) => clearTimeout(id);
@@ -219,0 +223,2 @@ const press = (el: Element | null | undefined) =>
+    // Changed 25 Dec 2026 (Joe's standing rule): the stage takes no input after the round's own deadline, so the round starts now; before: phaseStartedAt: 0, now: 0.
+    const startedAt = Date.now();
@@ -221 +226 @@ const press = (el: Element | null | undefined) =>
-      React.createElement(nonogramPuzzle.Stage, { puzzle: p, locked: false, onSubmit: () => {}, onDraftAnswer: () => {}, phaseStartedAt: 0, now: 0, stateKey: "t-nono" } as never),
+      React.createElement(nonogramPuzzle.Stage, { puzzle: p, locked: false, onSubmit: () => {}, onDraftAnswer: () => {}, phaseStartedAt: startedAt, now: startedAt, stateKey: "t-nono" } as never),
@@ -246,0 +252 @@ const press = (el: Element | null | undefined) =>
+// Changed 25 Dec 2026 (Joe's standing rule): this board is sudokuRev 1's, so its deals are pinned to it (Killer Sudoku, dealt since 14 Dec 2026, has its own; killer-sudoku-stage-check); before: unpinned.
@@ -248 +254 @@ const press = (el: Element | null | undefined) =>
-  const p = generatePuzzle("sudoku", { bankSeed: 7 });
+  const p = generatePuzzle("sudoku", { bankSeed: 7 }, { pins: ["preKiller"] });
@@ -392 +398 @@ const press = (el: Element | null | undefined) =>
-  const dealt = generatePuzzle("sudoku", { bankSeed: 7 });
+  const dealt = generatePuzzle("sudoku", { bankSeed: 7 }, { pins: ["preKiller"] });
diff --git a/scripts/minefield-logic-check.ts b/scripts/minefield-logic-check.ts
@@ -20 +20 @@
-import { MINES_REV_HARD_D4, MINES_REV_NORMAL } from "../src/lib/arcade/minesweeper"; // Changed with Joe's approval, 22 Nov 2026
+import { MINES_REV_HARD_D4, MINES_REV_NORMAL_ACC } from "../src/lib/arcade/minesweeper"; // Changed with Joe's approval, 22 Nov 2026
@@ -186 +186,2 @@ function ok(cond: unknown, label: string): void {
-  ok(PRACTICE_STAMPS.minesweeper?.includes(`minesRev=${MINES_REV_NORMAL}`) === true, `practice stamps name minesRev ${MINES_REV_NORMAL} (${PRACTICE_STAMPS.minesweeper})`);
+  // Changed 25 Dec 2026 (Joe's standing rule): Normal deals minesRev 9, the accuracy part (22 Dec 2026); before: MINES_REV_NORMAL (3).
+  ok(PRACTICE_STAMPS.minesweeper?.split(" ").includes(`minesRev=${MINES_REV_NORMAL_ACC}`) === true, `practice stamps name minesRev ${MINES_REV_NORMAL_ACC} (${PRACTICE_STAMPS.minesweeper})`);
@@ -191 +192,2 @@ function ok(cond: unknown, label: string): void {
-  ok(PRACTICE_STAMPS.tendrop === "puzzleScoreRev=3 speedPar=1 tenRev=7", `Tenfall's stamps are unchanged (${PRACTICE_STAMPS.tendrop})`);
+  // Changed 25 Dec 2026 (Joe's standing rule): Tenfall deals tenRev 9; before: tenRev=7.
+  ok(PRACTICE_STAMPS.tendrop === "puzzleScoreRev=3 speedPar=1 tenRev=9", `Tenfall's stamps are unchanged (${PRACTICE_STAMPS.tendrop})`);
diff --git a/scripts/moments-decisions-check.ts b/scripts/moments-decisions-check.ts
@@ -189 +189,2 @@ const SITES: [string, string, string][] = [
-  ["N176", "src/components/async/AsyncRun.tsx", "runOver={runMs !== null && arcadeEndedEarly(runMs)}"],
+  // Changed 25 Dec 2026 (Joe's standing rule): the async run's length is called playMs there; before: runMs.
+  ["N176", "src/components/async/AsyncRun.tsx", "runOver={playMs !== null && arcadeEndedEarly(playMs)}"],
diff --git a/scripts/number-depth-check.ts b/scripts/number-depth-check.ts
@@ -323 +323,2 @@ for (const type of GAMES) {
-ok(/Elegance bonus/.test(DEPTH_HELP.target) && PUZZLE_INSTRUCTIONS.target.how.some((h) => /Elegance/.test(h.action)), "Exact: the elegance bonus is explained");
+// Changed 24 Dec 2026 (Joe's standing rule): Exact pays a par bonus since exactParRev 1 (14 Dec 2026), so the live help explains the par and its bonus (words as the 25 Dec sweep left them); before: /Elegance/ in both.
+ok(/Elegance bonus/.test(DEPTH_HELP.target) && PUZZLE_INSTRUCTIONS.target.how.some((h) => /^Par$/.test(h.action) && /fewest steps/.test(h.detail) && /bonus/.test(h.detail)), "Exact: the elegance bonus (older stamps) and the par bonus are explained");
diff --git a/scripts/offline-check.ts b/scripts/offline-check.ts
@@ -35 +35 @@
- *   bun scripts/offline-check.ts [--no-build] [--shots=<dir>]
+ *   bun scripts/offline-check.ts [--no-build] [--shots=<dir>] [--part=k/2]
@@ -51,0 +52 @@ import { showPracticeSide } from "./practice-side-lib";
+import { partOf } from "./theme-screens";
@@ -882,3 +883,9 @@ try {
-    await fullPass(browser);
-    await smallPass(browser);
-    await lazyPass(browser);
+    // `--part=k/2` (26 Dec 2026): the full pass, then the small phone and the new device; the parts together are the whole run.
+    const passesToRun = [
+      () => fullPass(browser),
+      async () => {
+        await smallPass(browser);
+        await lazyPass(browser);
+      },
+    ];
+    for (const pass of partOf(passesToRun, args)) await pass();
diff --git a/scripts/outpost-check.ts b/scripts/outpost-check.ts
@@ -41,0 +42,14 @@ let passes = 0;
+/**
+ * --part=k/n (25 Dec 2026: the whole check runs past 5 minutes on a busy machine): the slow jobs, each level's 200 runs
+ * and each level's builds without a special, are dealt round the parts; part 1 also runs everything quick. Together the
+ * parts check exactly what one whole run does.
+ */
+const partArg = process.argv.find((a) => a.startsWith("--part="))?.slice(7);
+const [PART, PARTS] = partArg ? (partArg.split("/").map(Number) as [number, number]) : [1, 1];
+if (!(Number.isInteger(PART) && Number.isInteger(PARTS) && PART >= 1 && PART <= PARTS)) {
+  console.log(`FAIL outpost-check: bad --part=${partArg}`);
+  process.exit(1);
+}
+const JOBS = ["taps:expert", "taps:hard", "runs:expert", "runs:hard", "runs:normal", "runs:easy", "taps:easy"];
+const mine = (job: string) => JOBS.indexOf(job) % PARTS === PART - 1;
+const quick = PART === 1;
@@ -48 +62 @@ function ok(cond: boolean, label: string): void {
-for (const level of ["easy", "hard", "expert"] as const) {
+for (const level of quick ? (["easy", "hard", "expert"] as const) : []) {
@@ -60 +74 @@ for (const level of ["easy", "hard", "expert"] as const) {
-for (let i = 1; i < OP_LEVELS.length; i++) {
+for (let i = 1; quick && i < OP_LEVELS.length; i++) {
@@ -63 +77 @@ for (let i = 1; i < OP_LEVELS.length; i++) {
-{
+if (quick) {
@@ -75,0 +90 @@ for (const level of OP_LEVELS) {
+  if (!mine(`runs:${level}`)) continue;
@@ -107 +122 @@ for (const level of OP_LEVELS) {
-  ok(sample.every((seed) => tapless("easy", seed)), `taps: on every Easy deal sampled (${sample.length}) a build that never fires a special still reaches 200`);
+  if (mine("taps:easy")) ok(sample.every((seed) => tapless("easy", seed)), `taps: on every Easy deal sampled (${sample.length}) a build that never fires a special still reaches 200`);
@@ -108,0 +124 @@ for (const level of OP_LEVELS) {
+    if (!mine(`taps:${level}`)) continue;
@@ -115 +131 @@ for (const level of OP_LEVELS) {
-{
+if (quick) {
@@ -157 +173 @@ for (const level of OP_LEVELS) {
-{
+if (quick) {
@@ -174 +190 @@ for (const level of OP_LEVELS) {
-{
+if (quick) {
diff --git a/scripts/overcharge-o2-check.ts b/scripts/overcharge-o2-check.ts
@@ -183,0 +184,10 @@ const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
+/**
+ * --part=k/n (24 Dec 2026): Spacewalk's 200 opening states are 800 full courses to generate (~4.5 min whole). Part 1 runs
+ * every check but those of the seeds it does not own; each other part starts only its own seeds' states, on every game.
+ * Together the n parts start exactly the 200 seeds a whole run does.
+ */
+const [PART, PARTS] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
+if (!(PARTS >= 1 && PART >= 1 && PART <= PARTS)) {
+  console.log(`FAIL: bad --part=${PART}/${PARTS}`);
+  process.exit(1);
+}
@@ -211,0 +222 @@ for (const c of CASES.filter((x) => only.length === 0 || only.includes(x.type)))
+    let begun = 0;
@@ -216,0 +228 @@ for (const c of CASES.filter((x) => only.length === 0 || only.includes(x.type)))
+      if (k % PARTS !== PART - 1) continue;
@@ -223,0 +236 @@ for (const c of CASES.filter((x) => only.length === 0 || only.includes(x.type)))
+      begun++;
@@ -226,0 +240,5 @@ for (const c of CASES.filter((x) => only.length === 0 || only.includes(x.type)))
+    ok(begun === Math.floor((200 - (PART - 1)) / PARTS) + (PART > 1 ? 1 : 0), `${T}: ${begun} seeds' states started in part ${PART}/${PARTS}`);
+  }
+  if (PART > 1) {
+    console.log(`  ${T}: part ${PART}/${PARTS}'s opening states, ${checks - n0} checks, ${failures.length - f0} failed (${Date.now() - t0} ms)`);
+    continue;
diff --git a/scripts/overcharge-o3-check.ts b/scripts/overcharge-o3-check.ts
@@ -115 +115 @@ const CASES: Case[] = [
-    after: { pin: "ricoPreVines", rev: 9, dropped: true },
+    after: { pin: "ricoPreVines", rev: 10, dropped: true }, // Changed 25 Dec 2026 (Joe's standing rule): rooms deal ricoRev 10 (the bigger Captain, 24 Dec 2026); before: rev: 9.
@@ -151 +151,2 @@ const CASES: Case[] = [
-    after: { pin: "orbitPreChase", rev: 20, dropped: true }, // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
+    // Changed 25 Dec 2026 (Joe's standing rule): rooms deal orbitRev 21 (the bigger craft, 24 Dec 2026); before: rev: 20.
+    after: { pin: "orbitPreChase", rev: 21, dropped: true }, // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
diff --git a/scripts/overcharge-o4-check.ts b/scripts/overcharge-o4-check.ts
@@ -65 +65,2 @@ setDealPin("speedPreRedesign", true); // clayRev 12 and whackRev 6
-const LIVE_REV: Partial<Record<string, number>> = { mahjong: 6, tripeaks: 8, clayshoot: 14, whack: 8 };
+// Changed 25 Dec 2026 (Joe's standing rule): rooms deal clayRev 15 (the bigger clays and gulls, 24 Dec 2026); before: clayshoot: 14.
+const LIVE_REV: Partial<Record<string, number>> = { mahjong: 6, tripeaks: 8, clayshoot: 15, whack: 8 };
diff --git a/scripts/pattern-logic-oct14-check.ts b/scripts/pattern-logic-oct14-check.ts
@@ -27,0 +28 @@ import { pinD5LegacyDeal } from "../src/lib/duel/d5Remodels";
+import { withDealOptions } from "../src/lib/duel/dealEra";
@@ -171 +172,2 @@ console.log(`Box Six sudokuRev 1: 60 boards, givens ${[...givens].sort((a, b) =>
-const bomb = withSeededRandom(7, () => generatePuzzle("bomb")) as BombPuzzleData;
+// Changed 24 Dec 2026 (Joe's standing rule): Bomb Defusal deals bombVersion 4 since 22 Dec 2026 (attentionPlay/); version 3 is dealt under its era pin.
+const bomb = withDealOptions({ pins: ["preAttentionPlay"] }, () => withSeededRandom(7, () => generatePuzzle("bomb"))) as BombPuzzleData;
diff --git a/scripts/pattern-logic-pictures-check.tsx b/scripts/pattern-logic-pictures-check.tsx
@@ -131,0 +132,17 @@ const RANGE: Record<string, Readonly<Record<string, readonly [string, string]>>>
+/* 2b. Every level's counts are what it deals (24 Dec 2026), for the games whose December deals left the registry's rows. */
+{
+  const COUNTS: Record<string, { count: string; twice?: boolean; exact?: boolean }> = {
+    unblock: { count: "cars", twice: true }, flow: { count: "pairs", twice: true }, iceslide: { count: "holes" }, shikaku: { count: "rects" }, trail: { count: "givens", exact: true },
+  };
+  for (const [game, { count, twice, exact }] of Object.entries(COUNTS)) {
+    for (const level of levelsOf(game).filter((l) => l !== "normal")) {
+      const n = LEVER_NUMBERS[game]!(level);
+      const drawn = n.kind === "board" ? n.marks / (twice ? 2 : 1) : NaN;
+      const dealt = Array.from({ length: DEALS }, (_, i) => DEALT[game]!(withSeededRandom(0x5eed + i, () => generatePuzzle(game as PuzzleType, { level, bankSeed: 0x9e3779b1 + i * 7919 } as Any)))[count]!);
+      const lo = Math.min(...dealt);
+      check(exact ? dealt.every((v) => v === drawn) : drawn <= lo && drawn >= lo - Math.max(2, Math.round(lo * 0.15)), `${game} ${level}: ${count} drawn ${drawn}, dealt ${lo}–${Math.max(...dealt)}`);
+    }
+  }
+  for (const level of levelsOf("safe")) check(/^\d+ dials$/.test(LEVER_NUMBERS.safe!(level).label), `safe ${level}: the picture still counts tries`);
+}
+
diff --git a/scripts/pattern-overhaul-demos-check.ts b/scripts/pattern-overhaul-demos-check.ts
@@ -4 +4 @@
- * blockRev 4, Pipeline pipesRev 5, Chroma Lines flowRev 3, Skid slideRev 5, Topsy-Turvy gravityRev 8).
+ * blockRev 4, Pipeline pipesRev 5, Chroma Lines flowRev 4, Skid slideRev 5, Topsy-Turvy gravityRev 8).
@@ -36 +36 @@ import { pipesState } from "../src/lib/duel/logic";
-import { flowDrawStep, verifyFlow } from "../src/lib/duel/flow";
+import { FLOW_GRID_NORMAL, flowDrawStep, flowSquares, verifyFlow } from "../src/lib/duel/flow";
@@ -40,0 +41 @@ import type { BlockPlacement, GravityDir, PuzzleData, PuzzleType } from "../src/
+import { PATTERN_DEC14_STAMPS } from "../src/lib/duel/patternDec14";
@@ -172,0 +174,2 @@ function replayFlowDemo(row: IntroDemoRow): void {
+  // Changed 24 Dec 2026 (Joe's standing rule): the demo was recorded again on flowRev 4, whose bridges and one-ways the rules read.
+  const squares = flowSquares(row.puzzle);
@@ -186 +189 @@ function replayFlowDemo(row: IntroDemoRow): void {
-      const step = flowDrawStep(paths, active, cell, p.pairs, p.walls, restart, true);
+      const step = flowDrawStep(paths, active, cell, p.pairs, p.walls, restart, true, FLOW_GRID_NORMAL, squares);
@@ -195 +198 @@ function replayFlowDemo(row: IntroDemoRow): void {
-  const verdict = verifyFlow(p.pairs, paths, p.walls);
+  const verdict = verifyFlow(p.pairs, paths, p.walls, FLOW_GRID_NORMAL, squares);
@@ -319 +322 @@ for (const game of GAMES) {
-  const dealtRev = game === "gravity" ? TOPSY_LINE_REV : stamp.to; // Changed with Joe's approval, 22 Nov 2026
+  const dealtRev = game === "gravity" ? TOPSY_LINE_REV : (PATTERN_DEC14_STAMPS[game as PuzzleType]?.to ?? stamp.to); // Changed with Joe's approval, 22 Nov 2026
diff --git a/scripts/pattern-overhaul-flow-check.ts b/scripts/pattern-overhaul-flow-check.ts
@@ -42,0 +43 @@ import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";
+import { pinPrePatternDec14 } from "../src/lib/duel/patternDec14";
@@ -45,0 +47,2 @@ pinPrePatternDec22(true);
+// Changed 25 Dec 2026 (Joe's standing rule): and before flowRev 4, the Pattern redesign (14 Dec 2026); before: pinned to prePatternDec22 alone.
+pinPrePatternDec14(true);
diff --git a/scripts/pattern-overhaul-flow-levels-check.ts b/scripts/pattern-overhaul-flow-levels-check.ts
@@ -49,0 +50 @@ import { buildLevelBank } from "./flow-bank";
+import { pinPrePatternDec14 } from "../src/lib/duel/patternDec14";
@@ -53,0 +55,2 @@ pinPrePatternDec22(true);
+// flowRev 4 (14 Dec 2026) has pattern-redesign-flow-check.ts; this check was written for the stamps before them.
+pinPrePatternDec14(true);
diff --git a/scripts/pattern-overhaul-gravity-levels-check.ts b/scripts/pattern-overhaul-gravity-levels-check.ts
@@ -38,0 +39 @@ import { Window } from "happy-dom";
+import { pinPrePatternDec14 } from "../src/lib/duel/patternDec14";
@@ -42,0 +44,2 @@ pinPrePatternDec22(true);
+// The 14 Dec 2026 stamps have pattern-redesign-gravity-check.ts; this check was written for the stamps before them.
+pinPrePatternDec14(true);
diff --git a/scripts/pattern-overhaul-iceslide-check.ts b/scripts/pattern-overhaul-iceslide-check.ts
@@ -31,0 +32 @@ import { Window } from "happy-dom";
+import { pinPrePatternDec14 } from "../src/lib/duel/patternDec14";
@@ -35,0 +37,2 @@ pinPrePatternDec22(true);
+// Changed 24 Dec 2026 (Joe's standing rule): nor the Pattern redesign's timing stamp on slideRev 5 (patternTimingRev, 14 Dec 2026). No assertion changed.
+pinPrePatternDec14(true);
diff --git a/scripts/pattern-overhaul-push-levels-check.ts b/scripts/pattern-overhaul-push-levels-check.ts
@@ -72,0 +73 @@ import type { PuzzleData, PushPuzzleData, SlideDir } from "../src/lib/duel/types
+import { pinPrePatternDec14 } from "../src/lib/duel/patternDec14";
@@ -76,0 +78,2 @@ pinPrePatternDec22(true);
+// pushRev 4 (14 Dec 2026) has pattern-redesign-push-check.ts; this check was written for the stamps before them.
+pinPrePatternDec14(true);
diff --git a/scripts/pattern-overhaul-unblock-check.ts b/scripts/pattern-overhaul-unblock-check.ts
@@ -31,0 +32 @@ import { Window } from "happy-dom";
+import { pinPrePatternDec14 } from "../src/lib/duel/patternDec14";
@@ -35,0 +37,2 @@ pinPrePatternDec22(true);
+// unblockRev 5 (14 Dec 2026, the tall lots) has pattern-redesign-unblock-check.ts; this check was written for the stamps before them.
+pinPrePatternDec14(true);
@@ -341 +344,2 @@ const fixture = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/pattern-o
-  check(/!isSolved\(next, N\) && goldLaneClear\(next, N\) && !goldLaneClear\(vehicles, N\)/.test(stage), "the glint isn't limited to a move that opens the lane short of the solve");
+  // Changed 24 Dec 2026 (Joe's standing rule): `lot` where it was `N`, since the tall lots (14 Dec 2026).
+  check(/!isSolved\(next, lot\) && goldLaneClear\(next, lot\) && !goldLaneClear\(vehicles, lot\)/.test(stage), "the glint isn't limited to a move that opens the lane short of the solve");
diff --git a/scripts/pattern-overhaul-unblock-levels-check.ts b/scripts/pattern-overhaul-unblock-levels-check.ts
@@ -30,0 +31 @@ import { Window } from "happy-dom";
+import { pinPrePatternDec14 } from "../src/lib/duel/patternDec14";
@@ -34,0 +36,2 @@ pinPrePatternDec22(true);
+// unblockRev 5 (14 Dec 2026, the tall lots) has pattern-redesign-unblock-check.ts; this check was written for the stamps before them.
+pinPrePatternDec14(true);
diff --git a/scripts/pattern-redesign-unblock-check.ts b/scripts/pattern-redesign-unblock-check.ts
@@ -22,2 +22,2 @@
- *  6. The finishes and sounds: the lit lot's win and loss play with the frame's own (data-board-finished) and the stage
- *     gives the frame its moves-vs-par figure (useFrameFigure); the CSS finishes end visible with reduced-motion rules;
+ *  6. The finishes and sounds: the lit lot's win and loss play with the frame's own (useBoardFinish) and the stage
+ *     gives the frame its moves-vs-par figure (usePatternCounter); the CSS finishes end visible with reduced-motion rules;
@@ -320,3 +320,4 @@ function bfsMinimum(start: UnblockVehicle[], C: number, R: number, E: number): n
-  check(/attributeFilter: \["data-board-finished"\]/.test(code) && /setFinish\(kind\)/.test(code), "the lit lot's finishes don't follow the frame's own (data-board-finished)");
-  check(!/useBoardFinish\(/.test(code), "the stage replaces the frame's finish (the board must still light for a win and dim for a loss)");
-  check(/useFrameFigure\(/.test(code) && /label: "Moves", of: par, unit: "par"/.test(code), "the stage doesn't give the frame its moves-vs-par figure");
+  // Changed 24 Dec 2026 (Joe's standing rule): since 15 Dec the frame calls the lot's finish (useBoardFinish), where the lot watched for data-board-finished.
+  check(/useBoardFinish\(!free && lit \? \{ win: finishLot, loss: finishLot \} : \{\}\)/.test(code) && /setFinish\(ctx\.kind\)/.test(code), "the lit lot's finishes don't follow the frame's own (useBoardFinish)");
+  check(/const finishLot = \(ctx: BoardFinishContext\) => \{[^}]*lightPatternBoard\(board, ctx\)/.test(code), "the lot's finish loses the frame's light (the board must still light for a win and dim for a loss)");
+  check(/usePatternCounter\(/.test(code) && /label: "Moves", of: par, unit: "par"/.test(code), "the stage doesn't give the frame its moves-vs-par figure");
diff --git a/scripts/practice-side-lib.ts b/scripts/practice-side-lib.ts
@@ -37,0 +38,11 @@ export function practiceGameUrl(origin: string, game: string): string {
+/**
+ * For a warm-up (browser-load.ts warmUp, on practiceGameUrl): the round dealt, its Ready pressed and its play screen up, so the
+ * dev server has compiled what the first measured load needs (the dealing code too, not just the catalogue).
+ */
+export async function warmRound(page: Page, timeout = 180_000): Promise<void> {
+  const ready = page.getByRole("button", { name: /^Ready/ }).first();
+  await ready.waitFor({ timeout });
+  await ready.click();
+  await page.locator("[data-game-stage]").first().waitFor({ timeout });
+}
+
diff --git a/scripts/presentation-geometry-check.tsx b/scripts/presentation-geometry-check.tsx
@@ -28,0 +29,4 @@ const SCENE_FILES: Record<(typeof ARENA_SCENE_GAMES)[number], string> = {
+  // Changed 24 Dec 2026 (Joe's standing rule): the nine games given their own arena scene since the September to December builds;
+  // before: missing here, so the check stopped at the first of them. Asserted the same way as the rest.
+  landing: "landing", puckrush: "puckrush", vertigo: "vertigo", goldrush: "goldrush", touchdown: "touchdown", divide: "divide",
+  storm: "storm", chargebank: "chargebank", circuit: "circuit",
@@ -30,0 +35,9 @@ const ARENA_SCENE_NOTES: Record<(typeof ARENA_SCENE_GAMES)[number], string> = {
+  landing: "the night field runs on past the airfield",
+  puckrush: "the arena floor runs on below the table",
+  vertigo: "the dusk sky and the sea of cloud run on past the course",
+  goldrush: "the bedrock and the night run on past the cave",
+  touchdown: "the world fills its slot; the ground's strata run on under the controls",
+  divide: "the board's night and ghost circuitry run on past its frame",
+  storm: "its own scene, painted past the world (stormScene)",
+  chargebank: "its own scene, painted past the world (chargeBankScene)",
+  circuit: "its own scene, painted past the world (circuitScene)",
@@ -141,0 +155,8 @@ for (const [width, height] of [[390, 700], [375, 667]]) {
+    // Changed 24 Dec 2026 (Joe's standing rule): the intro's example is Killer Sudoku's board since 14 Dec 2026 (its box edges are one line drawing);
+    // an unstamped board, live and on the reveal, keeps the cells' own borders. Before: .sudoku-grid in all three.
+    if (phase === "intro") {
+      assert.equal(root.querySelectorAll(".killer-board > .killer-cell").length, 36);
+      assert.equal(root.querySelector(".killer-box-line")?.getAttribute("d"), "M300 0V600M0 200H600M0 400H600");
+      checks++;
+      continue;
+    }
@@ -302 +323,2 @@ assert.match(frameCss, /\.game-frame-left \{\s*position: relative;/, "the left h
-assert.match(shell, /useStandaloneShortfall\(arcadePlay && constrained\);/, "the play screen measures an iOS home-screen app's shortfall");
+// Changed 24 Dec 2026 (Joe's standing rule): never inside a still picture of a stage; before: (arcadePlay && constrained).
+assert.match(shell, /useStandaloneShortfall\(arcadePlay && constrained && !still\);/, "the play screen measures an iOS home-screen app's shortfall");
@@ -335 +357,3 @@ const ABOVE: Record<string, number> = {
-const BELOW: Record<string, number> = { burst: 8 + 76, inkbridge: 8 + 48, bintoss: 72, stroop: 8 + 52 };
+// Changed 24 Dec 2026 (Joe's standing rule): the signed Rainbow Bridge draws its buttons in the picture and Swish has no cancel
+// strip, so neither takes height below its slot (room-practice-parity-check). Before: inkbridge: 8 + 48, bintoss: 72.
+const BELOW: Record<string, number> = { burst: 8 + 76, stroop: 8 + 52 };
diff --git a/scripts/puzzle-frame-check.ts b/scripts/puzzle-frame-check.ts
@@ -35,0 +36 @@ import { startSafeAreaServer } from "./safe-area-server";
+import { SIGNED_FINISH } from "./signed-finish";
@@ -79,0 +81,3 @@ const OWN_FINISH: Record<string, (page: Page, puzzle: never) => Promise<void>> =
+/** Games whose signed picture stands the board above the middle: by how much less room it has above than below (px). It is
+    held to that, not to the middle. Tents and Trees' field "stands at the signed height" (docs/build-dec-2026/differences/tents.md). */
+const SIGNED_RISE: Readonly<Record<string, number>> = { tents: 13 };
@@ -232 +236 @@ try {
-        const below = s.bottomLimit - s.groupBottom;
+        const below = s.bottomLimit - s.groupBottom - (SIGNED_RISE[game] ?? 0);
@@ -266,0 +271,5 @@ try {
+    // A game that draws its own signed finish is won and lost for real in signed-finish-check instead (25 Dec 2026).
+    if (game in SIGNED_FINISH) {
+      await context.close();
+      continue;
+    }
diff --git a/scripts/puzzle-input-tuning-check.tsx b/scripts/puzzle-input-tuning-check.tsx
@@ -111,2 +111,16 @@ for (const key of keys) {
-      if (["maze", "rings", "flood"].includes(key) && phase === "live") assert.equal(root.querySelectorAll('[data-puzzle-action="secondary"]').length, 0);
-      if (["target", "lightsout"].includes(key) && phase === "live") {
+      // Changed 24 Dec 2026 (Joe's standing rule): Turntable's agreed rules (docs/gameplay/games/rings.md, 22 Dec 2026) allow a free Undo and
+      // Reset; before: Turntable, like Labyrinth and Colour Flood, had no secondary control.
+      if (key === "rings" && phase === "live") {
+        assert.deepEqual([...root.querySelectorAll('[data-puzzle-action="secondary"]')].map((b) => b.getAttribute("aria-label")), ["Undo", "Reset"]);
+      }
+      if (["maze", "flood"].includes(key) && phase === "live") assert.equal(root.querySelectorAll('[data-puzzle-action="secondary"]').length, 0);
+      // Changed 24 Dec 2026 (Joe's standing rule): the signed Exact's Undo and Clear are word keys on its pad, at least 43 px high; before: the
+      // same two svg icon buttons as Blackout (Undo, Reset).
+      if (key === "target" && phase === "live") {
+        for (const word of ["Undo", "Clear"]) {
+          const button = [...root.querySelectorAll("button.nex-word")].find((b) => b.textContent === word);
+          assert.ok(button, `Exact: a ${word} key`);
+          assert.ok(Number(/height:\s*([\d.]+)px/.exec(button.getAttribute("style") ?? "")?.[1]) >= 43, `Exact: ${word} is tall enough to tap`);
+        }
+      }
+      if (key === "lightsout" && phase === "live") {
@@ -123 +137,3 @@ for (const key of keys) {
-        const grids = [...root.querySelectorAll(".sudoku-grid")];
+        // Changed 24 Dec 2026 (Joe's standing rule): Box Six is Killer Sudoku since 14 Dec 2026: 36 cells under one line drawing whose heavy
+        // lines are the box edges, column 3 and rows 2 and 4. Before: .sudoku-grid cells with .sudoku-box-* borders.
+        const grids = [...root.querySelectorAll(".killer-face")];
@@ -126,4 +142,3 @@ for (const key of keys) {
-          assert.equal(grid.querySelectorAll('.sudoku-box-top').length, 18);
-          assert.equal(grid.querySelectorAll('.sudoku-box-left').length, 12);
-          assert.equal(grid.querySelectorAll('.sudoku-box-bottom').length, 6);
-          assert.equal(grid.querySelectorAll('.sudoku-box-right').length, 6);
+          assert.equal(grid.querySelectorAll(".killer-board > .killer-cell").length, 36);
+          assert.equal(grid.querySelectorAll(".killer-box-line").length, 1);
+          assert.equal(grid.querySelector(".killer-box-line")?.getAttribute("d"), "M300 0V600M0 200H600M0 400H600");
diff --git a/scripts/replay-access-check.ts b/scripts/replay-access-check.ts
@@ -28,0 +29,2 @@ let checks = 0;
+// Changed 24 Dec 2026 (Joe's standing rule): the loaders refuse a room id that isn't a UUID (server reliability, Dec 2026), so the stand-in room has one; before: "r1".
+const ROOM = "00000000-0000-4000-8000-0000000000a1";
@@ -116 +118 @@ function room(phase: DuelPhase, status = "in_progress", round = 2): Db {
-        id: "00000000-0000-4000-8000-000000000001",
+        id: ROOM,
@@ -129,3 +131,3 @@ function room(phase: DuelPhase, status = "in_progress", round = 2): Db {
-      { duel_id: "00000000-0000-4000-8000-000000000001", user_id: "u1", player_slot: 1, display_name: "Ana", status: "active" },
-      { duel_id: "00000000-0000-4000-8000-000000000001", user_id: "u2", player_slot: 2, display_name: "Bo", status: "active" },
-      { duel_id: "00000000-0000-4000-8000-000000000001", user_id: "u3", player_slot: 3, display_name: "Cy", status: "active" },
+      { duel_id: ROOM, user_id: "u1", player_slot: 1, display_name: "Ana", status: "active" },
+      { duel_id: ROOM, user_id: "u2", player_slot: 2, display_name: "Bo", status: "active" },
+      { duel_id: ROOM, user_id: "u3", player_slot: 3, display_name: "Cy", status: "active" },
@@ -133 +135 @@ function room(phase: DuelPhase, status = "in_progress", round = 2): Db {
-    duel_secrets: [{ duel_id: "00000000-0000-4000-8000-000000000001", puzzles_private: [{}, {}] }],
+    duel_secrets: [{ duel_id: ROOM, puzzles_private: [{}, {}] }],
@@ -136 +138 @@ function room(phase: DuelPhase, status = "in_progress", round = 2): Db {
-        duel_id: "00000000-0000-4000-8000-000000000001",
+        duel_id: ROOM,
@@ -148 +150 @@ function room(phase: DuelPhase, status = "in_progress", round = 2): Db {
-        duel_id: "00000000-0000-4000-8000-000000000001",
+        duel_id: ROOM,
@@ -159 +161 @@ function room(phase: DuelPhase, status = "in_progress", round = 2): Db {
-        duel_id: "00000000-0000-4000-8000-000000000001",
+        duel_id: ROOM,
@@ -170 +172 @@ function room(phase: DuelPhase, status = "in_progress", round = 2): Db {
-        duel_id: "00000000-0000-4000-8000-000000000001",
+        duel_id: ROOM,
@@ -186 +188 @@ for (const phase of PHASES) {
-  const res = await loadRoundReplay(client, "u1", { roomId: "00000000-0000-4000-8000-000000000001", roundNumber: 2 });
+  const res = await loadRoundReplay(client, "u1", { roomId: ROOM, roundNumber: 2 });
@@ -209 +211 @@ for (const phase of PHASES) {
-  const res = await loadRoundReplay(client, "stranger", { roomId: "00000000-0000-4000-8000-000000000001", roundNumber: 2 });
+  const res = await loadRoundReplay(client, "stranger", { roomId: ROOM, roundNumber: 2 });
@@ -217 +219 @@ for (const status of ["in_progress", "waiting"]) {
-  const res = await loadGameReplays(client, "u1", { roomId: "00000000-0000-4000-8000-000000000001" });
+  const res = await loadGameReplays(client, "u1", { roomId: ROOM });
@@ -222,0 +225,5 @@ for (const status of ["in_progress", "waiting"]) {
+{
+  const { client, reads } = stub(room("result", "finished"));
+  const res = await loadRoundReplay(client, "u1", { roomId: "r1", roundNumber: 2 });
+  ok(!res.ok && reads.length === 0, "a room id that isn't a UUID is refused before anything is read");
+}
@@ -225 +232 @@ for (const status of ["in_progress", "waiting"]) {
-  const res = await loadGameReplays(client, "u2", { roomId: "00000000-0000-4000-8000-000000000001" });
+  const res = await loadGameReplays(client, "u2", { roomId: ROOM });
diff --git a/scripts/replay-sound-check.tsx b/scripts/replay-sound-check.tsx
@@ -24 +24 @@ for (const key of [
-  "MutationObserver", "ResizeObserver",
+  "MutationObserver", "ResizeObserver", "requestAnimationFrame", "cancelAnimationFrame", // the last two added 25 Dec 2026: Labyrinth's drawn garden animates
diff --git a/scripts/reveal-marker-check.ts b/scripts/reveal-marker-check.ts
@@ -34 +34,2 @@ const hover = hoverGame.init(17); hover.crashed = true;
-check('Hover', hover, hoverArtGame, hoverRevealGame, ['rgba(255,59,92,0.2)']);
+// Changed 24 Dec 2026 (Joe's standing rule): the signed Retro crash is the ship in crash red (hover.renderer.ts RETRO_RED); before: its red wash, 'rgba(255,59,92,0.2)'.
+check('Hover', hover, hoverArtGame, hoverRevealGame, ['#FF3B5C']);
diff --git a/scripts/room-practice-parity-check.tsx b/scripts/room-practice-parity-check.tsx
@@ -6 +6 @@ import { GameLayout, PhoneShell, isArcadeScreenType } from "../src/components/du
-import { FrameScore } from "../src/components/duel/GameFrame";
+import { FrameScore, NO_GOAL_LINE_GAMES } from "../src/components/duel/GameFrame";
@@ -23 +23,2 @@ const room = readFileSync("src/routes/duel.$code.tsx", "utf8").split("const fram
-const practice = readFileSync("src/routes/practice.tsx", "utf8").split("const StageComponent")[1] ?? "";
+// Changed 24 Dec 2026 (Joe's standing rule): the live round's part of practice.tsx starts at its clock line now (the Stage comes from the round's loader); before: split at "const StageComponent".
+const practice = readFileSync("src/routes/practice.tsx", "utf8").split("const clockActive = clockStart")[1] ?? "";
@@ -40,0 +42,14 @@ let arcadeHeaders = 0;
+/** Games whose signed picture draws its controls in the world: the touch areas over them, by name (24 Dec 2026). */
+const PICTURE_CONTROLS: Record<string, string[]> = {
+  swerve: ["Lance", "Fire"],
+  minigolf: ["Putt", "Chip", "Map"],
+  touchdown: ["Thrust"],
+  outpost: ["Bolt", "Frost", "Mortar", "Send early"],
+  inkbridge: ["Undo", "Reset", "Release"],
+  hover: ["Swipe right to boost"],
+  chargebank: ["Charge", "Bank"],
+  circuit: ["Hold for overdrive"],
+  // Added 25 Dec 2026 (Joe's standing rule): Top Bins' signed picture has its two shots on the grass, Apex's its push button on the road.
+  freekick: ["Direct", "Short pass"],
+  racing: ["Push to pass"],
+};
@@ -48,0 +64,2 @@ for (const [key, definition] of active) {
+  // Changed 24 Dec 2026 (Joe's standing rule): Ball Tracker is a Logic puzzle since 22 Dec 2026 (its effects world is kept for
+  // older rounds), so it has no arena slot; every other game with a world still must. Before: if (world).
@@ -50 +67,3 @@ for (const [key, definition] of active) {
-  if (world) {
+  if (key === "balltrack") {
+    assert.ok(!isArcadeScreenType(type) && !stage.includes("data-arena-slot"), `${key}: a puzzle board, no arena slot`);
+  } else if (world) {
@@ -77,0 +97,5 @@ for (const [key, definition] of active) {
+    } else if (key === "curling" && ((puzzle as { curlRev?: number }).curlRev ?? 1) >= 7) {
+      // Changed 24 Dec 2026 (Joe's standing rule): curlRev 7 (natural controls, 23 Dec 2026) has no buttons: the push throws and the
+      // hook at its end picks the turn. Before: every curlRev from 4 held the In, Out and Throw row, as the branch below.
+      assert.equal(inSlot.length, 0, `${key}: no controls over the sheet on curlRev 7`);
+      assert.equal(host.querySelectorAll("[data-game-controls]").length, 0, `${key}: no row below the world on curlRev 7`);
@@ -100,0 +125,7 @@ for (const [key, definition] of active) {
+    } else if (PICTURE_CONTROLS[key]) {
+      // Changed 24 Dec 2026 (Joe's standing rule): these signed pictures draw their controls inside the world, so the touch areas lie over
+      // them (play-control-clearance-check). Exactly these, all in the arena, and no row below it. Before: the rule below.
+      const arena = slot.querySelector("[data-game-arena]")!;
+      const names = [...arena.querySelectorAll("button, [role='button']")].map((b) => (b.getAttribute("aria-label") ?? b.textContent ?? "").split(",")[0]);
+      assert.deepEqual(names, PICTURE_CONTROLS[key], `${key}: exactly the controls its picture draws`);
+      assert.equal([...host.querySelectorAll("[data-game-controls]")].filter((c) => !arena.contains(c)).length, 0, `${key}: no row below the world`);
@@ -166 +197,4 @@ for (const [key, definition] of active) {
-        assert.ok(root.querySelector("[data-puzzle-play] [data-goal-line]"), `${key}: the goal line`);
+        // Changed 24 Dec 2026 (Joe's standing rule): Hundred Metres shows no goal line (Joe, 18 Dec 2026, NO_GOAL_LINE_GAMES): the stadium fills that
+        // room. Only it; before: every puzzle had the line.
+        assert.equal([...NO_GOAL_LINE_GAMES].join(), "sprint");
+        assert.equal(Boolean(root.querySelector("[data-puzzle-play] [data-goal-line]")), !NO_GOAL_LINE_GAMES.has(type), `${key}: the goal line`);
diff --git a/scripts/room-settings-check.tsx b/scripts/room-settings-check.tsx
@@ -109,4 +109,9 @@ for (let seed = 1; seed <= 400; seed++) {
-check(
-  Array.from({ length: 200 }, (_, s) => dealRoomRounds({ picks: ["sports"], rounds: roundCap(["sports"]) }, { seed: s + 1 }).types.includes("clayshoot")).every(Boolean),
-  "Sports alone at its cap deals Pull! (it is in the pool)",
-);
+// Changed 25 Dec 2026 (Joe's standing rule): Sports has 13 games since the new ones (the cap is 12 rounds), so a room at the cap leaves out exactly one, and no
+// game may be left out more than twice its fair share of 200 rooms; before: every room at the cap dealt Pull!.
+{
+  const sportsPool = pickTypes("sports");
+  const rooms = Array.from({ length: 200 }, (_, s) => dealRoomRounds({ picks: ["sports"], rounds: roundCap(["sports"]) }, { seed: s + 1 }).types);
+  const without = (t: PuzzleType) => rooms.filter((types) => !types.includes(t)).length;
+  check(rooms.every((types) => new Set(types).size === Math.min(roundCap(["sports"]), sportsPool.length)), "Sports alone at its cap deals as many different games as it has rounds");
+  check(sportsPool.includes("clayshoot") && without("clayshoot") <= (2 * 200 * (sportsPool.length - Math.min(roundCap(["sports"]), sportsPool.length))) / sportsPool.length, `Sports alone at its cap deals Pull! (it is in the pool; left out of ${without("clayshoot")} rooms of 200)`);
+}
@@ -287,2 +292,4 @@ for (const picks of SETS) {
-        const mine = deal.types.filter((t) => pickOf(t) === p);
-        const fresh = pickTypes(p).filter((t) => !last.includes(t)).length;
+        // Changed 25 Dec 2026 (Joe's standing rule): the pick each round was dealt under and the pool the dealer uses, as Snap and True Colours are
+        // also in Cards (alsoIn.ts); before: the game's main pick, which counted two of a Cards room's rounds under Speed.
+        const mine = deal.types.filter((_, i) => deal.picks[i] === p);
+        const fresh = pickTypes(p, picks).filter((t) => !last.includes(t)).length;
@@ -327 +334 @@ const PRE_SPLIT_ACTION = ["slice", "tilt", "matchup", "skyline", "bubble", "flip
-  (t) => !puzzleDef(t as PuzzleType).retired,
+  (t) => !puzzleDef(t as PuzzleType).retired && t !== "balltrack",
@@ -328,0 +336,2 @@ const PRE_SPLIT_ACTION = ["slice", "tilt", "matchup", "skyline", "bubble", "flip
+// Changed 25 Dec 2026 (Joe's standing rule): Ball Tracker is a Logic puzzle since btRev 11, so an arcade group can't hold it; before: it was one of the nine.
+check(puzzleDef("balltrack").category === "logic" && pickTypes("logic").includes("balltrack") && !ARCADE_PICKS.some((p) => pickTypes(p).includes("balltrack")), "Ball Tracker is Logic's, in no arcade group");
@@ -346 +355 @@ check(!pickTypes("retro").includes("orbit" as never), "Orbit is no longer a Retr
-check(same(pickTypes("action"), ["flip", "swing", "ricochet", "bastion", "skyline", "orbit"]) && same(pickTypes("strategy"), ["tilt", "matchup", "bubble", "inkbridge", "balltrack"]), "Action keeps Slice, Roofbound, Grappler (and Ricochet, back on 1 Nov 2026, High Rise, back on 3 Nov 2026, and Orbit, from Retro on 3 Nov 2026); Strategy is the five moved games");
+check(same(pickTypes("action"), ["flip", "swing", "ricochet", "bastion", "skyline", "orbit", "nightshift", "storm", "chargebank", "vertigo", "swerve", "divide", "reactor"]) && same(pickTypes("strategy"), ["tilt", "matchup", "bubble", "inkbridge", "circuit", "outpost"]), /* Changed 25 Dec 2026 (Joe's standing rule): the new games join both lists, Ball Tracker went to Logic */ "Action keeps Slice, Roofbound, Grappler (and Ricochet, back on 1 Nov 2026, High Rise, back on 3 Nov 2026, and Orbit, from Retro on 3 Nov 2026); Strategy is the five moved games");
diff --git a/scripts/safe-area-screens-check.tsx b/scripts/safe-area-screens-check.tsx
@@ -581 +581,4 @@ async function roomPlayHeader(): Promise<{ rows: string[]; geometry: Record<stri
-          if (!F.goal || !g.header || !near(F.goal.y, g.header.y + 52)) fails.push(`goal line at ${F.goal?.y}: want directly under the header`);
+          // Changed 25 Dec 2026 (Joe's standing rule): the signed looks of Box Six and Don't Break the Chain keep the goal line for a screen reader only (1 px, placement.css), so it must not be drawn; before: the next line for them too.
+          if (["sudoku", "chain"].includes(c.type)) {
+            if (F.goal && F.goal.h > 1) fails.push(`goal line drawn at ${F.goal.y}: this game's signed look has none`);
+          } else if (!F.goal || !g.header || !near(F.goal.y, g.header.y + 52)) fails.push(`goal line at ${F.goal?.y}: want directly under the header`);
diff --git a/scripts/score-row-build.ts b/scripts/score-row-build.ts
@@ -37,0 +38,3 @@ const OVERRIDES: Record<string, Partial<Pick<RowPart, "short" | "kind">>> = {
+  // The signed Swerve box's own short names (src/puzzles/boxes/swerveBox.tsx), so its four chips fit one line.
+  "swerve:Lance breaks": { short: "Lance" },
+  "swerve:Near misses": { short: "Near miss" },
diff --git a/scripts/scoring-audit-arcade-check.ts b/scripts/scoring-audit-arcade-check.ts
@@ -43 +43 @@ import {
-import { skylineGameFor, skylineStdParts, SKYLINE_REV_COUNT, SKYLINE_REV_STD, SKYLINE_V9_FULL_AT, type SkylineState } from "../src/lib/arcade/skyline";
+import { skylineGameFor, skylineStdParts, SKYLINE_REV_COUNT, SKYLINE_REV_PAIRS, SKYLINE_REV_STD, SKYLINE_V9_FULL_AT, type SkylineState } from "../src/lib/arcade/skyline";
@@ -45,0 +46,3 @@ import { stdSum } from "../src/lib/arcade/arcadeStandard";
+import { BURST_REV_FUSION } from "../src/lib/arcade/burstFusion";
+import { CROSS_REV_CARGO } from "../src/lib/arcade/crossCargo";
+import { WAV_REV_FLEET } from "../src/lib/arcade/wavefrontFleet";
@@ -56 +59,2 @@ pinPreRetro(true);
-const RETRO_LIVE_STAMPS: Record<string, number> = { wavefront: WAV_REV_CHARGE + 3, burst: BURST_REV_SMALL + 1, cross: CROSS_REV_KEEP + 3 }; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): wavRev 17 and burstRev 15; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): crossRev 15
+// Changed 25 Dec 2026 (Joe's standing rule): the 22 Dec 2026 gameplay build deals wavRev 19, burstRev 18 and crossRev 18; before: { wavefront: WAV_REV_CHARGE + 3, burst: BURST_REV_SMALL + 1, cross: CROSS_REV_KEEP + 3 }.
+const RETRO_LIVE_STAMPS: Record<string, number> = { wavefront: WAV_REV_FLEET, burst: BURST_REV_FUSION, cross: CROSS_REV_CARGO }; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): wavRev 17 and burstRev 15; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): crossRev 15
@@ -74 +78,2 @@ section("1. rooms deal the new stamps; each keeps the previous stamp's play");
-const LATER_DEALT: Partial<Record<string, number>> = { skyline: 13 }; // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
+// Changed 25 Dec 2026 (Joe's standing rule): High Rise deals skylineRev 15 (the planned pairs, 22 Dec 2026); before: { skyline: 13 }.
+const LATER_DEALT: Partial<Record<string, number>> = { skyline: SKYLINE_REV_PAIRS }; // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
@@ -249 +254,2 @@ for (const r of newRuns) {
-  ok(/every perfect drop counts the same, all of it at 24 perfect drops/.test(help("skyline").score) && !/share of your drops/.test(help("skyline").score), "High Rise's help: perfect drops counted, not a share");
+  // Changed 25 Dec 2026 (Joe's standing rule): skylineRev 15 scores floors alone (5 each, 200 at 40), perfect drops win width back; before: /every perfect drop counts the same, all of it at 24 perfect drops/.
+  ok(/5 for every floor that lands, trimmed or not, all of it at 40 floors/.test(help("skyline").score) && /They don’t score on their own/.test(all("skyline")) && !/share of your drops/.test(help("skyline").score), "High Rise's help: every landed floor counts the same, all of it at 40, and perfect drops don't score on their own");
diff --git a/scripts/scoring-bands-check.ts b/scripts/scoring-bands-check.ts
@@ -90,0 +91,3 @@ setDealPin("prePatternDec22", true);
+// Changed 24 Dec 2026 (Joe's standing rule): Heave states its own text since pushRev 4 (14 Dec 2026, patternText.ts PUSH_DEC14_HELP); this
+// check is about the standard's words, so it deals the Pattern games as rooms did before. No assertion changed.
+setDealPin("prePatternDec14", true);
diff --git a/scripts/scoring-rev3-check.ts b/scripts/scoring-rev3-check.ts
@@ -75,0 +76,4 @@ setDealPin("ringsPreGears", true);
+// Changed 24 Dec 2026 (Joe's standing rule): Box Six became Killer Sudoku on 14 Dec 2026 (120 s) and Heave's text and stamps changed the same
+// day; both have their own checks, so this one deals them as rooms did before. No assertion changed.
+setDealPin("preKiller", true);
+setDealPin("prePatternDec14", true);
diff --git a/scripts/scoring-targets-check.ts b/scripts/scoring-targets-check.ts
@@ -134 +134,2 @@ for (const [type, live] of Object.entries(LIVE_BANDS) as [LiveBandGame, (typeof
-  const dealt = (generatePuzzle(type as PuzzleType, {}, type === "balltrack" ? { pins: ["balltrackPreLogic"] } : undefined) as unknown as Record<string, unknown>)[live.field];
+  const dealt = (generatePuzzle(type as PuzzleType, {}, /* Changed 24 Dec 2026 (Joe's standing rule): Minefield's minesRev 9 (22 Dec 2026) is dealt only with no
+    older era pinned (logicDec22/live.ts), and this file pins the word games' preDepth, so it is dealt without that pin. */ type === "balltrack" || type === "minesweeper" ? { pins: ["balltrackPreLogic"] } : undefined) as unknown as Record<string, unknown>)[live.field];
@@ -286,2 +287,5 @@ section("Hanoi: the posts are the tap targets");
-  const src = readFileSync("src/puzzles/tower.tsx", "utf8");
-  ok(/<button[\s\S]{0,200}onClick=\{\(\) => onPeg\?\.\(peg\)\}[\s\S]{0,200}className=\{`relative flex h-full flex-1 flex-col/.test(src), "each post is a full-height, equal-width button (whatever the ring thickness)");
+  const src = readFileSync("src/puzzles/logicC/TowerBoard.tsx", "utf8");
+  // Changed 24 Dec 2026 (Joe's standing rule): the signed Hanoi draws its posts in TowerBoard.tsx, their box in tower-dec24.css.
+  // Before: read in tower.tsx, className={`relative flex h-full flex-1 flex-col.
+  const css = readFileSync("src/polish-logic/tower-dec24.css", "utf8");
+  ok(/<button[\s\S]{0,200}onClick=\{\(\) => onPeg\?\.\(peg\)\}[\s\S]{0,200}className="tw-peg"/.test(src) && /\[data-puzzle-surface\] \.tw-peg \{[^}]*flex: 1 1 0;[^}]*height: 100%;/.test(css), "each post is a full-height, equal-width button (whatever the ring thickness)");
diff --git a/scripts/shop-tryon-check.tsx b/scripts/shop-tryon-check.tsx
@@ -203 +203,2 @@ await click($(`[data-shop-set='${themed.id}']`));
-check($$("[data-shop-bundle-item]").map((r) => r.getAttribute("data-shop-bundle-item")).join() === themed.items.map((i) => i.id).join(), `a themed set's sheet lists every item (${themed.name})`);
+// Changed 25 Dec 2026 (Joe's standing rule): the open sheet's rows; the sheet just closed leaves a copy that plays its exit (sheetExit.ts); before: every row on the page.
+check($$("[data-shop-bundle-item]").filter((r) => !r.closest("[data-jz-exit]")).map((r) => r.getAttribute("data-shop-bundle-item")).join() === themed.items.map((i) => i.id).join(), `a themed set's sheet lists every item (${themed.name})`);
diff --git a/scripts/shots/looks-logic-c/sudoku.ts b/scripts/shots/looks-logic-c/sudoku.ts
@@ -41 +41 @@ const fill = (b: { givens: readonly number[] }, want: readonly number[], pick: n
-          await step(() => document.querySelector<HTMLElement>(".look-actions .look-btn")!.click());
+          await step(() => document.querySelector<HTMLElement>(".lc-actions .lc-btn")!.click());
diff --git a/scripts/signed-finish-check.ts b/scripts/signed-finish-check.ts
@@ -0,0 +1,226 @@
+/**
+ * The signed looks' own finishes, won and lost for real (25 Dec 2026, display only).
+ *
+ * Kakuro, Pyramid, Exact, Lookout and Ascend draw their signed win and loss themselves, from the real end of the round
+ * (lib/roundEnd/moment.ts), so puzzle-frame-check's shared light on the board's edge is not on their screens and its test hook
+ * draws nothing. Each is played here instead, in practice at 390×844 on one fixed deal: solved by its own driver for the win,
+ * left part-way to the clock for the loss, and solved again with prefers-reduced-motion. It fails if
+ *  - the finish does not change the picture (the mean change a channel in its first second, against the last frame of play);
+ *  - the performance box is over it within that second, or has not come within BOX_MS;
+ *  - the frame's shared light shows on the screen over the game's own finish;
+ *  - the box says the other result, or the win and the loss look alike.
+ *
+ *   bun scripts/signed-finish-check.ts [game ids…] [--part=k/n] [--shots=<dir>]
+ */
+import { existsSync, mkdirSync, writeFileSync } from "node:fs";
+import type { Browser, Page } from "playwright";
+
+import { generatePuzzle } from "../src/lib/duel/generate.server";
+import { withSeededRandom } from "../src/lib/duel/random";
+import { splitPuzzle } from "../src/lib/duel/secrets";
+import { checkLookoutSpacing, LOOKOUT_SPACE } from "../src/lib/duel/wordPlay/lookout";
+import { checkWordSearchPath, wsRowsOf } from "../src/lib/duel/wordSearch";
+import { startSafeAreaServer } from "./safe-area-server";
+import type { FullPuzzle } from "./shots/driver";
+import { SPEED_DRIVERS } from "./shots/drivers/speed";
+import { LOOK_DRIVERS } from "./shots/number-looks/drivers";
+import { SIGNED_FINISH } from "./signed-finish";
+import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "./theme-screens";
+
+/** How much a finish must change the screen in its first second (mean change a channel, 0–255); a still board reads 0. */
+const MOVED = 1;
+/** The longest the performance box may take to arrive (ms): the finish (at most 4 s) and the box's own entry. */
+const BOX_MS = 6_000;
+const W = 390, H = 844;
+
+type Kind = "win" | "loss";
+type Ctx = { page: Page; puzzle: FullPuzzle; wait: (ms: number) => Promise<void> };
+
+/** Lookout's words dragged out one by one; the win then reads the message (the round-ends recipe). */
+async function lookout(ctx: Ctx, kind: Kind): Promise<void> {
+  const { page, puzzle, wait } = ctx;
+  const words = puzzle.placements as { cells: number[] }[];
+  // The page's stand-in for the server answers a dragged word and the message with practice's own two checks (practiceCheckWordFn).
+  await page.exposeFunction("__lookoutCheck", (d: { word: string; found: string[]; path: number[] }) =>
+    d.word === LOOKOUT_SPACE ? checkLookoutSpacing(puzzle, d.found, d.path) : checkWordSearchPath(puzzle.placements, puzzle.size, d.path, d.found, puzzle.bonus, wsRowsOf(puzzle)),
+  );
+  await page.evaluate(() => {
+    type Call = (module: string, name: string) => (...args: { data: unknown }[]) => Promise<unknown>;
+    const w = window as unknown as { __harness: { call: Call }; __lookoutCheck: (d: unknown) => Promise<unknown> };
+    const rest = w.__harness.call;
+    w.__harness.call = (module, name) => (name === "practiceCheckWordFn" ? (a) => w.__lookoutCheck(a!.data) : rest(module, name));
+  });
+  const cells = page.locator('[data-look="lookout"] [data-ws-cell]');
+  const at = async (i: number) => {
+    const b = (await cells.nth(i).boundingBox())!;
+    return [b.x + b.width / 2, b.y + b.height / 2] as const;
+  };
+  for (const w of words.slice(0, kind === "win" ? -1 : 3)) {
+    await page.mouse.move(...(await at(w.cells[0]!)));
+    await page.mouse.down();
+    await page.mouse.move(...(await at(w.cells.at(-1)!)), { steps: 12 });
+    await page.mouse.up();
+    await wait(700);
+  }
+  if (kind === "win") await (await import("./shots/round-ends/wordsearch")).default.win.play(ctx as never);
+}
+async function ascend(ctx: Ctx, kind: Kind): Promise<void> {
+  await SPEED_DRIVERS["numhunt"]!.partial!(ctx as never);
+  if (kind === "win") await SPEED_DRIVERS["numhunt"]!.solve!(ctx as never);
+}
+const play = (game: string, ctx: Ctx, kind: Kind): Promise<void> =>
+  game === "wordsearch" ? lookout(ctx, kind) : game === "numhunt" ? ascend(ctx, kind) : LOOK_DRIVERS[game]!(ctx.page, ctx.puzzle as never, kind);
+
+type Shot = Uint8ClampedArray;
+async function screen(page: Page, name: string): Promise<Shot> {
+  const { createCanvas, loadImage } = await import("@napi-rs/canvas");
+  const png = await page.screenshot({ scale: "css" });
+  if (SHOTS) writeFileSync(`${SHOTS}/${name}.png`, png);
+  const img = await loadImage(png);
+  const g = createCanvas(img.width, img.height).getContext("2d");
+  g.drawImage(img, 0, 0);
+  return g.getImageData(0, 0, img.width, img.height).data;
+}
+/** The mean change a channel between two pictures (0–255). */
+const change = (a: Shot, b: Shot): number => {
+  let sum = 0;
+  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i]! - b[i]!);
+  return sum / a.length;
+};
+
+const SHOTS = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
+if (SHOTS) mkdirSync(SHOTS, { recursive: true });
+const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
+const part = process.argv.find((a) => a.startsWith("--part="))?.slice(7).split("/").map(Number);
+const games = (only.length ? only : Object.keys(SIGNED_FINISH)).filter((_, i) => !part || i % part[1]! === part[0]! - 1);
+const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
+if (!CHROMIUM) {
+  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
+  process.exit(1);
+}
+const failures: string[] = [];
+const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-signed-finish", buildId: "signed-finish-check" });
+fixThemeClock();
+const { chromium } = await import("playwright");
+const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });
+
+/** One round of `game` played to its end; the picture a second into the finish. */
+async function round(game: string, kind: Kind, still: boolean): Promise<Shot | null> {
+  const where = `${game} ${kind}${still ? " (reduced motion)" : ""}`;
+  const full = withSeededRandom(41, () => generatePuzzle(game as never)) as FullPuzzle;
+  const { context, page } = await openThemeScreen(
+    browser,
+    server.origin,
+    {
+      name: game,
+      mode: "practice",
+      search: { page: game },
+      plain: true,
+      go: async (p) => {
+        await p.locator("[data-game-page-play]").first().click({ timeout: 60_000 });
+        await p.locator("[data-game-stage] [data-game-arena]").first().waitFor({ timeout: 60_000 });
+        await p.waitForTimeout(1500);
+      },
+    },
+    { name: `${W}x${H}`, w: W, h: H, scale: 1 },
+    async (ctx) => {
+      // The loss runs its clock out: the page's clock can be moved on.
+      if (kind === "loss") await ctx.clock.install();
+      await ctx.addInitScript(
+        ([g, p]) => {
+          let held: { puzzles?: Record<string, unknown> } | undefined;
+          Object.defineProperty(window, "__harness", {
+            configurable: true,
+            get: () => held,
+            set: (v) => {
+              held = v;
+              if (held?.puzzles) held.puzzles[g as string] = p;
+            },
+          });
+        },
+        [game, game === "wordsearch" ? full : splitPuzzle(full).pub] as const,
+      );
+    },
+  );
+  try {
+    if (still) await page.emulateMedia({ reducedMotion: "reduce" });
+    await page.evaluate(async ([won, game]) => {
+      const w = window as unknown as { __harness: { verdict: unknown }; __end?: number; __box?: number };
+      const { roundEndNow: now } = (await import(/* @vite-ignore */ "/src/lib/roundEnd/moment.ts" as string)) as { roundEndNow: (type: string) => unknown };
+      // What the page's stand-in for the server stores, as the real one would grade it.
+      w.__harness.verdict = won ? { isCorrect: true, score: 190 } : { isCorrect: false, score: 80 };
+      // When the round's end reached the game (moment.ts, the page's own copy), and when the box arrived.
+      const watch = () => {
+        if (now(game)) w.__end ??= performance.now();
+        if (document.querySelector("[data-round-end-box]")) w.__box ??= performance.now();
+        if (w.__box === undefined) requestAnimationFrame(watch);
+      };
+      requestAnimationFrame(watch);
+      // The box is timed, not looked at: it stays off the pictures, so what moves in them is the game's own finish.
+      document.head.appendChild(document.createElement("style")).textContent = "[data-round-end-box] { visibility: hidden !important; } [data-round-end-box] * { visibility: hidden !important; }";
+    }, [kind === "win", game] as const);
+    await play(game, { page, puzzle: full, wait: (ms) => page.waitForTimeout(ms) }, kind);
+    if (kind === "loss") {
+      // Moved on in big steps to its last seconds (the header's timer says them), then let run: a jump past the end would land after the finish.
+      const left = () => page.evaluate(() => Number(/\d+/.exec(document.querySelector('.game-timer[role="timer"]')?.getAttribute("aria-label") ?? "")?.[0] ?? NaN));
+      for (let i = 0, s = await left(); i < 60 && s > 4; i++, s = await left()) {
+        await page.clock.fastForward(s > 14 ? 10_000 : s > 6 ? 2_000 : 500);
+        await page.waitForTimeout(30);
+      }
+    }
+    await page.waitForFunction(() => (window as unknown as { __end?: number }).__end !== undefined, undefined, { timeout: 20_000, polling: 50 });
+    const first = await screen(page, `${where}-1`);
+    await page.waitForTimeout(1000);
+    const shared = await page.evaluate(sharedLight);
+    const then = await screen(page, `${where}-2`);
+    const at = await page
+      .waitForFunction(() => (window as unknown as { __box?: number }).__box !== undefined, undefined, { timeout: BOX_MS, polling: 50 })
+      .then(() => page.evaluate(() => { const w = window as unknown as { __end: number; __box: number }; return { ms: w.__box - w.__end, says: document.querySelector("[data-round-end-box]")?.getAttribute("data-outcome") ?? "nothing" }; }), () => null);
+    const moved = change(first, then);
+    console.log(`  ${where}: moves ${moved.toFixed(1)}; box ${at ? `${at.says} after ${(at.ms / 1000).toFixed(1)} s` : "never"}`);
+    if (shared) failures.push(`${where}: the frame's shared light shows over the game's own finish`);
+    if (!still && moved < MOVED) failures.push(`${where}: its finish changes the screen by only ${moved.toFixed(2)} (want ${MOVED}+)`);
+    if (!at) failures.push(`${where}: no performance box ${BOX_MS / 1000} s after the end`);
+    else {
+      if (!still && at.ms < 1000) failures.push(`${where}: the performance box covers the finish after ${at.ms.toFixed(0)} ms (want 1000+)`);
+      if (at.says !== kind) failures.push(`${where}: the box says ${at.says}`);
+    }
+    return then;
+  } catch (e) {
+    failures.push(`${where}: harness: ${String((e as Error).message ?? e).split("\n")[0]}`);
+    return null;
+  } finally {
+    await context.close();
+  }
+}
+/** True where the frame's shared edge light is on top at the edge it is drawn on, so a player would see it. In the page. */
+function sharedLight(): boolean {
+  const el = document.querySelector<HTMLElement>("[data-board-finish-fx]");
+  if (!el) return false;
+  const r = el.getBoundingClientRect();
+  const old = el.style.pointerEvents;
+  el.style.pointerEvents = "auto";
+  const top = document.elementFromPoint(r.left + r.width / 2, r.top + 2);
+  el.style.pointerEvents = old;
+  return top === el || el.contains(top);
+}
+
+try {
+  for (const game of games) {
+    const win = await round(game, "win", false);
+    const loss = await round(game, "loss", false);
+    if (win && loss && change(win, loss) < MOVED) failures.push(`${game}: the win and the loss look alike (${change(win, loss).toFixed(2)} apart, want ${MOVED}+)`);
+    const calm = await round(game, "win", true);
+    if (calm && loss && change(calm, loss) < MOVED) failures.push(`${game}: with reduced motion the win looks like the loss (${change(calm, loss).toFixed(2)} apart, want ${MOVED}+)`);
+  }
+} finally {
+  await browser.close();
+  await server.close();
+}
+if (failures.length) {
+  for (const f of failures) console.log(`  ${f}`);
+  console.log(`FAIL: signed-finish-check: ${failures.length} problem(s)`);
+  process.exit(1);
+}
+console.log(`PASS: signed-finish-check: ${games.length} games won and lost for real at ${W}×${H}: each draws its own finish for a second or more, then its box, and a loss never looks like a win`);
+process.exit(0);
diff --git a/scripts/signed-finish.ts b/scripts/signed-finish.ts
@@ -0,0 +1,12 @@
+/**
+ * Games whose signed look draws its own win and loss from the real end of the round, never the frame's shared light on the
+ * board's edge (25 Dec 2026). puzzle-frame-check leaves its shared-light lines out for them; signed-finish-check wins and
+ * loses each one for real in their place.
+ */
+export const SIGNED_FINISH: Readonly<Record<string, string>> = {
+  kakuro: "docs/build-dec-2026/differences/kakuro.md",
+  numpyramid: "docs/build-dec-2026/differences/numpyramid.md",
+  target: "docs/build-dec-2026/differences/target.md",
+  wordsearch: "docs/build-dec-2026/differences/wordsearch.md",
+  numhunt: "docs/build-dec-2026/differences/numhunt.md",
+};
diff --git a/scripts/skyline-overhaul-check.ts b/scripts/skyline-overhaul-check.ts
@@ -722 +722,2 @@ section("11. Stage 3: the shared reveal: the score and its Breakdown tap (the st
-  const mount = async (puzzle: unknown, answer: string, score: number, reveal: unknown, practice: boolean) => {
+  // Changed 25 Dec 2026 (Joe's standing rule): the Room view (the chart) shows only with somebody beside you (journeys audit B25, 24 Dec 2026), so the room mounts two players and a run alone reads without it; before: every room mounted one player.
+  const mount = async (puzzle: unknown, answer: string, score: number, reveal: unknown, practice: boolean, beside = !practice) => {
@@ -727 +728 @@ section("11. Stage 3: the shared reveal: the score and its Breakdown tap (the st
-      root.render(React.createElement(ArcadeReveal, { puzzle, myAnswer: answer, myScore: score, myReveal: reveal, practice, players: [{ slot: 0, name: "You", isMe: true, score }], round: 1 } as never));
+      root.render(React.createElement(ArcadeReveal, { puzzle, myAnswer: answer, myScore: score, myReveal: reveal, practice, players: [{ slot: 0, name: "You", isMe: true, score }, ...(beside ? [{ slot: 1, name: "Ada", isMe: false, score: 90 }] : [])], round: 1 } as never));
@@ -760,0 +762,7 @@ section("11. Stage 3: the shared reveal: the score and its Breakdown tap (the st
+  {
+    const { host, root } = await mount({ type: "skyline", seed: 13, skylineRev: SKYLINE_REV_LIVES }, s10Raw, run.score, reveal, false, false);
+    const seen = order(host);
+    ok(seen.join() === "score,see breakdown,picture", `a room run with nobody beside it has no Room view (${seen.join(" → ")})`);
+    await act(async () => root.unmount());
+    host.remove();
+  }
diff --git a/scripts/small-text-check.ts b/scripts/small-text-check.ts
@@ -4 +4 @@
- * reveal line and Matchmaker's "Best streak". Draws each screen at 375x667 and 390x844 and reads every drawn text
+ * reveal line and Matchmaker's "Memory mistakes" ("Best streak" before pairRev 6). Draws each screen at 375x667 and 390x844 and reads every drawn text
@@ -74 +74,2 @@ const DRAWS: Draw[] = [
-  { name: "Matchmaker reveal", type: "pairmatch", screen: (t) => revealOf(t, 92), expectedText: "Best streak" },
+  // Changed 24 Dec 2026 (Joe's standing rule): the agreed Matchmaker (pairRev 6) counts mismatches and memory mistakes, not a streak; before: expectedText "Best streak".
+  { name: "Matchmaker reveal", type: "pairmatch", screen: (t) => revealOf(t, 92), expectedText: "Memory mistakes" },
diff --git a/scripts/sound-on-demand-check.ts b/scripts/sound-on-demand-check.ts
@@ -280 +280,2 @@ for (const type of games) {
-  check(/const soundsReady = useGameSoundsReady\(type\);/.test(intro) && /disabled=\{ready \|\| !dataReady \|\| !soundsReady\}/.test(intro), "the intro's Ready waits for the game's sounds");
+  // Changed 25 Dec 2026 (Joe's standing rule): the button's loading state holds it for the words (a loading Button is disabled) and `disabled` for the sounds; before: disabled={ready || !dataReady || !soundsReady}.
+  check(/const soundsReady = useGameSoundsReady\(type\);/.test(intro) && /loading=\{!dataReady\}\s*disabled=\{ready \|\| !soundsReady\}/.test(intro) && /disabled=\{disabled \|\| loading \|\| undefined\}/.test(readFileSync("src/design/components/Button.tsx", "utf8")), "the intro's Ready waits for the game's sounds");
diff --git a/scripts/speed-tuning-check.ts b/scripts/speed-tuning-check.ts
@@ -0,0 +1 @@
+import { setDealPin } from "../src/lib/duel/dealEra";
@@ -5,0 +7,3 @@ import { REACTION_DECOY_MS, REACTION_FLASH_MS, REACTION_MAX_FLASHES, REACTION_MI
+// Changed 24 Dec 2026 (Joe's standing rule): Flash deals tapRev 9 since the Speed redesign (14 Dec 2026, speed-redesign-check); this check proves
+// the timing before it, so it deals Flash as rooms did then. No assertion changed.
+setDealPin("speedPreRedesign", true);
diff --git a/scripts/stage-state-reload-check.tsx b/scripts/stage-state-reload-check.tsx
@@ -23,2 +23,3 @@ import { pinPrePatternDec22 } from "../src/lib/duel/patternDec22";
-// // The Pattern games' agreed gameplay (22 Dec 2026, patternDec22.ts) has its own checks; this one pins the stamps before it.
-pinPrePatternDec22(true);
+// The Pattern games' agreed gameplay (22 Dec 2026, patternDec22.ts) has its own checks; this one pins the stamps before it.
+// Changed 24 Dec 2026 (Joe's standing rule): pinned round the Pipes section only, since any pin also deals Exact as it was
+// before 22 Dec 2026; before: pinned for the whole check.
@@ -312 +313,4 @@ async function mountStage(room: Room, puzzle: PuzzleData) {
-    const plus = () => [...doc.querySelectorAll(".exact-ops button")].find((el) => el.textContent === "+");
+    // Changed 24 Dec 2026 (Joe's standing rule): the signed Exact's keypad: its signs are .nex-sign keys, a made number is its own key above the
+    // pool, and a number used up is a spent, disabled key. Before: .exact-ops buttons and data-state="consumed" tiles.
+    const plus = () => [...doc.querySelectorAll(".nex-sign")].find((el) => el.textContent === "+");
+    const spent = (id: number) => tile(id) === null && doc.querySelector<HTMLButtonElement>(`[data-exact-key="${id}"]`)?.disabled === true;
@@ -323 +327 @@ async function mountStage(room: Room, puzzle: PuzzleData) {
-    check(tile(1)?.getAttribute("data-state") === "consumed" && tile(0)?.textContent === String(a + b), `Exact seed ${seed}: the restored board is not the played one`);
+    check(spent(1) && tile(0)?.textContent === String(a + b), `Exact seed ${seed}: the restored board is not the played one`);
@@ -337 +341 @@ async function mountStage(room: Room, puzzle: PuzzleData) {
-    check(tile(2)?.getAttribute("data-state") === "consumed", `Exact seed ${seed}: the extended board was not stored`);
+    check(spent(2), `Exact seed ${seed}: the extended board was not stored`);
@@ -345,0 +350 @@ async function mountStage(room: Room, puzzle: PuzzleData) {
+pinPrePatternDec22(true);
@@ -392,0 +398 @@ async function mountStage(room: Room, puzzle: PuzzleData) {
+pinPrePatternDec22(false);
diff --git a/scripts/standard-live-check.ts b/scripts/standard-live-check.ts
@@ -70,0 +71,18 @@ const args = process.argv.slice(2);
+/**
+ * In thirds since 25 Dec 2026 (~7.5 min whole against run-checks' 300 s limit: Pipeline and Maze wait out their real clocks).
+ * Each part builds and serves the app, then plays its share of the practice rounds, dealt out longest first (SECONDS), so
+ * together the parts play every one; the room rounds and the stored arcade runs are graded once, in the last part.
+ */
+const PART = args.find((a) => a.startsWith("--part="))?.slice(7).split("/").map(Number);
+if (PART && !(PART[0]! >= 1 && PART[0]! <= PART[1]!)) throw new Error("standard-live-check: --part=k/n with k from 1 to n");
+const SECONDS: Partial<Record<PuzzleType, number>> = { pipes: 130, maze: 72, flood: 47, tower: 23 };
+function share(list: PuzzleType[]): PuzzleType[] {
+  if (!PART) return list;
+  const parts = Array.from({ length: PART[1]! }, (_, i) => ({ games: [] as PuzzleType[], seconds: i === PART[1]! - 1 ? 40 : 0 }));
+  for (const game of [...list].sort((a, b) => (SECONDS[b] ?? 13) - (SECONDS[a] ?? 13))) {
+    const lightest = parts.reduce((a, b) => (b.seconds < a.seconds ? b : a));
+    lightest.games.push(game);
+    lightest.seconds += SECONDS[game] ?? 13;
+  }
+  return parts[PART[0]! - 1]!.games;
+}
@@ -85 +103 @@ const named = args.filter((a) => !a.startsWith("--")) as PuzzleType[];
-const games: PuzzleType[] = named.length
+const games: PuzzleType[] = share(named.length
@@ -89 +107 @@ const games: PuzzleType[] = named.length
-    : DEFAULT_GAMES;
+    : DEFAULT_GAMES);
@@ -507 +525 @@ try {
-  roomCount = await roomRounds();
+  if (!PART || PART[0] === PART[1]) roomCount = await roomRounds();
diff --git a/scripts/standard-logic-check.ts b/scripts/standard-logic-check.ts
@@ -49,0 +50,2 @@ setDealPin("floodPreWide", true);
+// Changed 25 Dec 2026 (Joe's standing rule): Box Six became Killer Sudoku on a 120 s clock (sudokuRev 2, 14 Dec 2026; killer-sudoku-check); the worked examples here are the board before it; before: unpinned.
+setDealPin("preKiller", true);
diff --git a/scripts/standard-number-check.ts b/scripts/standard-number-check.ts
@@ -59,0 +60 @@ import { pinPreNumberDec22 } from "../src/lib/duel/numberGameplay";
+import { setDealPin } from "../src/lib/duel/dealEra";
@@ -62,0 +64,2 @@ pinPreNumberDec22(true);
+// Changed 25 Dec 2026 (Joe's standing rule): and before the Number redesign (14 Dec 2026), whose exactParRev 1 pays a par bonus in place of elegance (number-redesign-check); before: pinned to preNumberDec22 alone.
+setDealPin("preNumberRedesign", true);
diff --git a/scripts/standard-pattern-check.ts b/scripts/standard-pattern-check.ts
@@ -53,0 +54 @@ import { pinPrePartialCredit } from "../src/lib/duel/partialCredit";
+import { pinPrePatternDec14 } from "../src/lib/duel/patternDec14";
@@ -57,0 +59,2 @@ pinPrePatternDec22(true);
+// The 14 Dec 2026 stamps have the pattern-redesign checks; this check was written for the stamps before them.
+pinPrePatternDec14(true);
diff --git a/scripts/strikeout-levels-check.ts b/scripts/strikeout-levels-check.ts
@@ -39,0 +40 @@ import { pinPreWordPlay } from "../src/lib/duel/wordPlay/stamps";
+import { setDealPin } from "../src/lib/duel/dealEra";
@@ -42,0 +44,2 @@ pinPreWordPlay(true);
+// Changed 25 Dec 2026 (Joe's standing rule): and the Word redesign (14 Dec 2026), whose stamps came between; before: pinned to preWordPlay alone.
+setDealPin("preWordRedesign", true);
diff --git a/scripts/thumb-row-check.tsx b/scripts/thumb-row-check.tsx
@@ -38 +38 @@ check(Object.values(THUMB_ROW).every((k) => k === "buttons" || k === "drawn" ||
-check(hasThumbRow("tilt") === false && hasThumbRow("equation") === true && hasThumbRow(undefined) === false && thumbRowKindOf("freecell") === "drawn", "hasThumbRow is true only for a DOM-buttons game; an unknown game has none");
+check(hasThumbRow("tilt") === false && hasThumbRow("laser") === true /* Changed 25 Dec 2026 (Joe's standing rule): "equation" is retired, so it has no line */ && hasThumbRow(undefined) === false && thumbRowKindOf("freecell") === "drawn", "hasThumbRow is true only for a DOM-buttons game; an unknown game has none");
@@ -57,0 +58,2 @@ for (const type of active) {
+    // Changed 25 Dec 2026 (Joe's standing rule): the signed looks' bottom buttons are a row too (components/frame/Placement.tsx); before: not read.
+    if (/<PlayActions/.test(s)) dom.add("play actions");
diff --git a/scripts/wavefront-expand-check.ts b/scripts/wavefront-expand-check.ts
@@ -153 +153 @@ ok(playRevOf("wavefront", generateWavefront().wavRev) === WAV_REV_PHONE && WAV_R
-ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_CHARGE + 2, "practice's definition deals wavRev 16 (wavRev 11's play on the standard, plus the charged shot, larger hit cells and the wider formation)");
+ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_CHARGE + 5, "practice's definition deals wavRev 19 (the fleet; wavefront19-check)"); // Changed 24 Dec 2026 (Joe's standing rule): wavRev 19 (22 Dec 2026); before: + 2, wavRev 16
diff --git a/scripts/wavefront-phone-check.ts b/scripts/wavefront-phone-check.ts
@@ -28 +28 @@
-import { WAV_REV_OVERCHARGE } from "../src/lib/arcade/wavefront"; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+import { WAV_REV_FLEET, WAV_V19_BAND_CURVE } from "../src/lib/arcade/wavefrontFleet"; // Changed 24 Dec 2026 (Joe's standing rule)
@@ -111,2 +111,2 @@ ok(WAV_REV_PHONE === 11 && WAV_REV_STD === 12 && generateWavefront().wavRev ===
-ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_STD + 4, "practice's definition deals wavRev 16 (wavRev 15 with the wider formation)");
-ok(LIVE_BANDS.wavefront.rev === WAV_REV_OVERCHARGE && LIVE_BANDS.wavefront.curve === WAV_V12_BAND_CURVE && LIVE_BANDS.wavefront.strictRev === WAV_REV_STRICT, "LIVE_BANDS: wavRev 17 on WAV_V12_BAND_CURVE, wavRev 8 its strictRev"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+ok((wavefrontPuzzle.generate() as { wavRev?: number }).wavRev === WAV_REV_FLEET, "practice's definition deals wavRev 19 (the fleet)"); // Changed 24 Dec 2026 (Joe's standing rule): wavRev 19 (22 Dec 2026; wavefront19-check); before: WAV_REV_STD + 4, wavRev 16
+ok(LIVE_BANDS.wavefront.rev === WAV_REV_FLEET && LIVE_BANDS.wavefront.curve === WAV_V19_BAND_CURVE && LIVE_BANDS.wavefront.strictRev === WAV_REV_STRICT, "LIVE_BANDS: wavRev 19 on WAV_V19_BAND_CURVE, wavRev 8 its strictRev"); // Changed 24 Dec 2026 (Joe's standing rule): wavRev 19; before: wavRev 17 on WAV_V12_BAND_CURVE
diff --git a/scripts/wavefront-wide-check.ts b/scripts/wavefront-wide-check.ts
@@ -23,0 +24 @@
+import { WAV_REV_FLEET } from "../src/lib/arcade/wavefrontFleet";
@@ -144,3 +145,4 @@ setDealPin("wavPreRedesign", true);
-  ok(LIVE_BANDS.wavefront.rev === WAV_REV_OVERCHARGE, `LIVE_BANDS names wavRev 17 (${LIVE_BANDS.wavefront.rev})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  ok(/wavRev=17\b/.test(PRACTICE_STAMPS["wavefront"] ?? ""), `the practice stamps name wavRev 17 (${PRACTICE_STAMPS["wavefront"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
-  ok(demoRevAccepted("wavefront", WAV_REV_WIDE) && !demoRevAccepted("wavefront", WAV_REV_BIG), "only an intro demo recorded on wavRev 16 plays (a wavRev 15 demo shows the narrower formation)");
+  // Changed 25 Dec 2026 (Joe's standing rule): rooms deal wavRev 19 (the formations and the mothership, 22 Dec 2026), another game, so the bands, the practice stamps and the demo rule name it alone; before: rev === WAV_REV_OVERCHARGE, /wavRev=17\b/ and demoRevAccepted("wavefront", WAV_REV_WIDE).
+  ok(LIVE_BANDS.wavefront.rev === WAV_REV_FLEET, `LIVE_BANDS names wavRev 19 (${LIVE_BANDS.wavefront.rev})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(/wavRev=19\b/.test(PRACTICE_STAMPS["wavefront"] ?? ""), `the practice stamps name wavRev 19 (${PRACTICE_STAMPS["wavefront"]})`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
+  ok(demoRevAccepted("wavefront", WAV_REV_FLEET) && !demoRevAccepted("wavefront", WAV_REV_OVERCHARGE) && !demoRevAccepted("wavefront", WAV_REV_WIDE) && !demoRevAccepted("wavefront", WAV_REV_BIG), "only an intro demo recorded on wavRev 19 plays (wavRev 17, 16 and 15 demos show another game)");
diff --git a/scripts/word-levels-proof-check.ts b/scripts/word-levels-proof-check.ts
@@ -40,0 +41 @@ import { pinPreWordPlay } from "../src/lib/duel/wordPlay/stamps";
+import { setDealPin } from "../src/lib/duel/dealEra";
@@ -43,0 +45,2 @@ pinPreWordPlay(true);
+// Changed 25 Dec 2026 (Joe's standing rule): and the Word redesign (14 Dec 2026), whose stamps came between; before: pinned to preWordPlay alone.
+setDealPin("preWordRedesign", true);
diff --git a/scripts/word-star-check.ts b/scripts/word-star-check.ts
@@ -37,0 +38 @@ import { pinPreWordPlay } from "../src/lib/duel/wordPlay/stamps";
+import { setDealPin } from "../src/lib/duel/dealEra";
@@ -40,0 +42,2 @@ pinPreWordPlay(true);
+// Changed 25 Dec 2026 (Joe's standing rule): and the Word redesign (14 Dec 2026), whose stamps came between; before: pinned to preWordPlay alone.
+setDealPin("preWordRedesign", true);
diff --git a/scripts/wordhunt-levels-check.ts b/scripts/wordhunt-levels-check.ts
@@ -29,0 +30 @@ import { pinPreWordPlay } from "../src/lib/duel/wordPlay/stamps";
+import { setDealPin } from "../src/lib/duel/dealEra";
@@ -32,0 +34,2 @@ pinPreWordPlay(true);
+// Changed 25 Dec 2026 (Joe's standing rule): and the Word redesign (14 Dec 2026), whose stamps came between; before: pinned to preWordPlay alone.
+setDealPin("preWordRedesign", true);
diff --git a/scripts/x200/flip.ts b/scripts/x200/flip.ts
@@ -2,7 +2,6 @@
- * Roofbound's room proof for the arcade rule (flipRev 8, docs/expansions/x200-flip.md; rooms deal flipRev 9 since
- * 27 Oct 2026, flipRev 8's play on lifted curves, docs/arcade-phone-notes-oct-2026.md, and flipRev 10 since 29 Oct 2026, the same play on
- * the arcade scoring standard, docs/arcade-standard/flip.md): the n-th room deal through
- * the server's own generator (generateFlip: its stamp; the seed is the skill-band runner's n-th room seed, since the
- * generator draws it at random), the five input styles from the skill-band bot, every seeded item a state shows (the
- * course: hazards and their slides, cave heights, speed zones, checkpoints, gold stars, star trails and sweet spots;
- * never whether one was taken) and the course's guaranteed counts (flipV8Opportunities).
+ * Roofbound's room proof for the arcade rule: the n-th room deal is the server's own generator (generateFlip) under a fixed
+ * seed, so its stamp and its proved course are the live ones; the five input styles are the skill-band bot's; `schedule`
+ * lists every seeded item of the course.
+ * Changed 24 Dec 2026 (Joe's standing rule): rooms deal flipRev 16, the cave of forty gates (docs/gameplay/games/flip.md;
+ * flipRev 13 before it), so the room proof follows the live deal: each gate (place, kind, hazards, open face, gold landing)
+ * and each surface patch, and the counts of gates and gold landings every player is offered.
@@ -11 +10,2 @@
-import { flipGameFor, flipV8Opportunities, FLIP_REV_GRACE, FLIP_V8_CHECKPOINTS, type FlipState } from "../../src/lib/arcade/flip";
+import { flipGameFor } from "../../src/lib/arcade/flip";
+import { CV, FLIP_REV_CAVE, type CaveState } from "../../src/lib/arcade/flipCave";
@@ -13 +13 @@ import { generateFlip } from "../../src/lib/duel/arcade.server";
-import { flipDealSeedV13 } from "../../src/lib/duel/flipDealV13.server";
+import { withSeededRandom } from "../../src/lib/duel/random";
@@ -21,5 +21 @@ export const x200Room: X200Room = {
-  // flipRev 11 since 3 Nov 2026 (no star pickups, the flow streak; docs/arcade-standard/flip.md); flipRev 12 since the
-  // Action polish (flipRev 11's game, dealt only on the proved courses of flipDeal.server.ts).
-  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): rooms deal flipRev 13 (grace)
-  // from flipDealV13.server.ts, so the room proof follows the live deal.
-  rev: FLIP_REV_GRACE,
+  rev: FLIP_REV_CAVE,
@@ -28,5 +24,3 @@ export const x200Room: X200Room = {
-    const puzzle = generateFlip();
-    if (puzzle.flipRev !== FLIP_REV_GRACE) throw new Error(`rooms deal flipRev ${puzzle.flipRev}, not ${FLIP_REV_GRACE}`);
-    // The generator draws its room seed at random; the n-th room seed through the same deal map (a proved course).
-    const seed = flipDealSeedV13(roomSeed(n));
-    return { seed, game: flipGameFor(puzzle.flipRev) };
+    const puzzle = withSeededRandom(roomSeed(n), () => generateFlip());
+    if (puzzle.flipRev !== FLIP_REV_CAVE) throw new Error(`rooms deal flipRev ${puzzle.flipRev}, not ${FLIP_REV_CAVE}`);
+    return { seed: puzzle.seed, game: flipGameFor(puzzle.flipRev) };
@@ -37 +31 @@ export const x200Room: X200Room = {
-    const out = (style === "random" ? randomBot : bot)({ game: deal.game, seed: deal.seed, rev: FLIP_REV_GRACE, human });
+    const out = (style === "random" ? randomBot : bot)({ game: deal.game, seed: deal.seed, rev: FLIP_REV_CAVE, human });
@@ -40 +34 @@ export const x200Room: X200Room = {
-  schedule(state: FlipState) {
+  schedule(state: CaveState) {
@@ -42,12 +36,2 @@ export const x200Room: X200Room = {
-    state.segs.forEach((seg, i) => (out[`hazard:${i}`] = [seg.x0, seg.x1, seg.side, seg.kind, seg.group, seg.decision, seg.amp ?? 0, seg.per ?? 0, seg.ph ?? 0]));
-    (state.stars ?? []).forEach((star, i) => (out[`star:${i}`] = [star.x, star.side]));
-    const c = state.v8;
-    if (c) {
-      out.heights = c.hts;
-      out.zones = c.zones;
-      out.xs = [c.xs.length, c.xs[600], c.xs[1800], c.xs[3600]];
-      c.trails.forEach((trail, i) => (out[`trail:${i}`] = trail));
-      c.sweets.forEach((sweet, i) => (out[`sweet:${i}`] = [sweet.x0, sweet.x1, sweet.side]));
-    }
-    out.checkpoints = FLIP_V8_CHECKPOINTS;
-    out.warp = [state.warpPeriod, state.warpFloor, state.warpCeil];
+    state.cave.gates.forEach((gate, i) => (out[`gate:${i}`] = [gate.at, gate.until, gate.kind, gate.entry, gate.haz, gate.gold]));
+    state.cave.patches.forEach((patch, i) => (out[`patch:${i}`] = [patch.w, patch.a, patch.b, patch.k]));
@@ -56 +40,7 @@ export const x200Room: X200Room = {
-  opportunities: (state: FlipState) => flipV8Opportunities(state),
+  opportunities: (state: CaveState) => ({
+    gates: state.cave.gates.length,
+    gateTotal: CV.gates,
+    golds: state.cave.gates.filter((gate) => gate.gold).length,
+    goldTotal: CV.choices,
+    patches: state.cave.patches.length,
+  }),
diff --git a/scripts/x200/swing.ts b/scripts/x200/swing.ts
@@ -2,8 +2,7 @@
- * Grappler's room proof (the arcade rule; swingRev 17 since 3 Nov 2026, the sliding hooks and the clean-swing streak (no gems or stars),
- * swingRev 16 since 1 Nov 2026, the swinging course's dark ledge runs over 90 s, and swingRev 15 since 29 Oct 2026, the swinging course,
- * docs/arcade-standard/swing.md; swingRev 14's (the assault course) and 13's modules before it). A room deal is the
- * server's own generator (generateSwing: since swingRev 17 a course from its proved deal, swingSlideDeal.server.ts; built in the sim from that seed) under a fixed seed; every seeded item a
- * state shows is listed by `schedule`: the stretches (kind, hooks, squeeze, par, ledges, span), the hooks, the ledges,
- * the squeezes, the gates (and on older courses the gems and stars), the sliding hooks' rails (each hook at its home: a
- * grabbed one stops where it was grabbed, which is play, not the schedule), the dragon's stretch, the cave's roof and lava. None of it depends on play
- * (the dragon itself is not scheduled: it appears behind the hero at the stretch `chaseFrom`, the same rule for everyone).
+ * Grappler's room proof (the arcade rule). A room deal is the server's own generator (generateSwing) under a fixed seed;
+ * every seeded item a state shows is listed by `schedule`. None of it depends on play (the pterodactyl itself is not
+ * scheduled: it appears behind the hero at the ring `chaseFrom`, the same rule for everyone).
+ * Changed 24 Dec 2026 (Joe's standing rule): rooms deal swingRev 22, the race through the jungle with the bigger Captain
+ * (docs/arcade-standard/swing.md; swingRev 19's ladder before it), so the room proof follows the live deal: the rings
+ * (each sliding one at its home), their challenges and the platform each section starts from, the platforms, the sliding
+ * rings' rails, the rocks and trunks, the shortcuts, the start and the line.
@@ -14,4 +13,2 @@ import { withSeededRandom } from "../../src/lib/duel/random";
-import { swingGameFor, SWING_REV_LADDER, SWING_V16_BLOCKS, SWING_V16_RUNS, SWING_V16_SQUEEZES, SWING_V17_GATES, SWING_V17_SLIDER_TOTAL, type SwingState } from "../../src/lib/arcade/swing";
-
-/** Stretches a swingRev 16 or 17 course holds: a swinging stretch a block, the ledge runs' sections. */
-const STRETCHES = SWING_V16_BLOCKS - SWING_V16_RUNS.length + SWING_V16_RUNS.reduce((a, b) => a + b, 0);
+import { swingGameFor } from "../../src/lib/arcade/swing";
+import { SWING_REV_HERO, type SwingRaceState } from "../../src/lib/arcade/swingRace";
@@ -53,4 +50 @@ export const x200Room: X200Room = {
-  // Changed with Joe's approval, 16 Nov 2026 (routine consequence of the Action overhaul): rooms deal swingRev 18 (the
-  // bigger hero, swingRev 17's course rules) from its own proved deal, so the room proof follows the live deal.
-  // Changed with Joe's approval, 27 Nov 2026 (routine consequence of D5's swingRev 19, the ladder): rooms deal swingRev 19.
-  rev: SWING_REV_LADDER,
+  rev: SWING_REV_HERO,
@@ -60 +54 @@ export const x200Room: X200Room = {
-    if (puzzle.swingRev !== SWING_REV_LADDER) throw new Error(`room deal ${n}: swingRev ${puzzle.swingRev}, not ${SWING_REV_LADDER}`);
+    if (puzzle.swingRev !== SWING_REV_HERO) throw new Error(`room deal ${n}: swingRev ${puzzle.swingRev}, not ${SWING_REV_HERO}`);
@@ -66 +60 @@ export const x200Room: X200Room = {
-    const ctx = { game: deal.game, seed: deal.seed, rev: SWING_REV_LADDER, human };
+    const ctx = { game: deal.game, seed: deal.seed, rev: SWING_REV_HERO, human };
@@ -69 +63,2 @@ export const x200Room: X200Room = {
-  schedule(state: SwingState) {
+  schedule(state: SwingRaceState) {
+    const race = state.race;
@@ -71,3 +65,0 @@ export const x200Room: X200Room = {
-      // The features, item by item.
-      ...group(state.sections, "section", (k) => [k.kind, k.hook0, k.hooks, k.sq, k.par, k.from, k.to, k.x0, k.x1]),
-      chaseFrom: state.chaseFrom,
@@ -75,5 +67 @@ export const x200Room: X200Room = {
-      ...group(state.squeezes, "squeeze", (q) => [q.x0, q.x1, q.top, q.bottom]),
-      ...group(state.starSpots, "star", (p) => p),
-      ...group(state.gems, "gem", (p) => p),
-      ...group(state.gates, "gate", (g) => [g.x, g.y0, g.y1]),
-      // swingRev 17: the sliding hooks' rails (hook, home, half-length, period, phase).
+      // The sliding rings' rails (ring, home, half-length, period, phase).
@@ -81,4 +69,7 @@ export const x200Room: X200Room = {
-      // The hooks (each sliding one at its home) and the cave, one fingerprint each.
-      ...whole(state.anchors, "hooks", (a, i) => [state.sliders?.find((sl) => sl.i === i)?.x ?? a.x, a.y]),
-      ...whole(state.ceil, "ceiling", (v) => [v]),
-      ...whole(state.floor, "lava", (v) => [v]),
+      ...group(race.blocks, "block", (b) => [b.x0, b.x1, b.y0, b.y1]),
+      ...group(race.kinds, "kind", (k) => k),
+      ...group(race.from, "from", (f) => f),
+      ...group(race.low, "low", (r) => r),
+      // The rings (each sliding one at its home), one fingerprint.
+      ...whole(state.anchors, "rings", (a, i) => [state.sliders?.find((sl) => sl.i === i)?.x ?? a.x, a.y]),
+      course: [race.level, race.startX, race.finishX, race.body, state.chaseFrom],
@@ -87 +78 @@ export const x200Room: X200Room = {
-  opportunities(state: SwingState) {
+  opportunities(state: SwingRaceState) {
@@ -89,11 +80,2 @@ export const x200Room: X200Room = {
-      sections: (state.sections ?? []).length,
-      sectionTotal: STRETCHES,
-      squeezes: (state.squeezes ?? []).length,
-      squeezeTotal: SWING_V16_SQUEEZES,
-      // swingRev 17: no gems or stars; five gates; the sliding hooks.
-      stars: (state.starSpots ?? []).length,
-      starTotal: 0,
-      gems: (state.gems ?? []).length,
-      gemTotal: 0,
-      gates: (state.gates ?? []).length,
-      gateTotal: SWING_V17_GATES,
+      rings: state.anchors.length,
+      ledges: (state.ledges ?? []).length,
@@ -101,2 +83,2 @@ export const x200Room: X200Room = {
-      sliderTotal: SWING_V17_SLIDER_TOTAL,
-      pars: (state.sections ?? []).filter((k) => k.par > 0).length,
+      blocks: state.race.blocks.length,
+      shortcuts: state.race.low.length,
```
