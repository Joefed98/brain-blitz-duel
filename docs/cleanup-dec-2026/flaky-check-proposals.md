# Flaky checks: four proposals for Joe (1 Dec 2026)

**Joe's decisions, 1 Dec 2026:** proposals 1, 3 and 4 (option A) approved as written and applied; proposal 2: only the pre-created CDP session is approved and applied (no re-runs of late rounds; the retry part of the patch is NOT applied). Each applied line is marked "Changed with Joe's approval, 1 Dec 2026".

**Originally, nothing here was applied.** Each item is the exact before and after, for Joe's approval (rule 4: a change to an existing
check is a proposal). A change here, if approved, should carry the comment "Changed with Joe's approval, <date>".

---

## 1. `plus-check` line 310 reads the analytics rows before they arrive (`scripts/plus-check.ts`)

**Cause.** Analytics writes are fire-and-forget (`recordEvents`, never awaited), so `analytics.events` rows can still be in
flight when the check reads them. The file's own helper `events()` (line 228) calls `await flushAnalytics()` before it
counts; line 310 reads the table directly with `q(...)`, with no flush, three checks before the next `events()` call that
would have flushed. (The ledger tables on the lines around it are written synchronously, so only this line is exposed.)

**Before** (line 310):

```ts
    check(q(`SELECT count(*) FROM analytics.events WHERE event = 'plus_perk_granted' AND player_id = '${JOE}' AND props ->> 'test' = 'true'`) === "8", "plus_perk_granted says they were test rewards");
```

**After:**

```ts
    await flushAnalytics(); // Changed with Joe's approval, <date>: wait for the fire-and-forget analytics rows, as events() does
    check(q(`SELECT count(*) FROM analytics.events WHERE event = 'plus_perk_granted' AND player_id = '${JOE}' AND props ->> 'test' = 'true'`) === "8", "plus_perk_granted says they were test rewards");
```

(`flushAnalytics` is already in scope: imported at line 212 of the same function.) Not reproduced locally (it needs a slow
write to lose the race); the cause is the unflushed read, the same race `events()` was written to close.

---

## 2. `first-paint-check` flake: a puzzle stage moving 48 px after first paint

**Cause (reproduced).** It is the *standalone-late* pass. The app's geometry hold (`useGeometryHold`, PhoneShell.tsx,
`HOLD_MAX_MS` = 400 ms from the round's mount) keeps the round hidden until the insets arrive, then gives up. The check
delivers the late geometry from the stage's first frame through a Playwright binding that **creates a CDP session and then
sends two calls** (`__applyLate`), with no upper bound on how long that takes. On a loaded runner that round trip can
outlast the hold; the insets then land after the round is visible and the stage drops by the top inset, **48 px**.

**Evidence.** I added a delay before the binding's sends (test hook, not in the proposal) and ran the late pass on Nucleus
(wordsmith): 0 ms passes; 250 ms: the room round fails (`stage at (12, 96) ... ends at (12, 144)`, the 48 px move); 500 ms: practice and
room both fail the same way. Under six busy loops on the 4 cores (the other way to load it) the pass still passed,
the late geometry landing within a few frames: the failure needs the delivery to be slow, which a CI runner compiling Vite
chunks can make it. So this is a timing fault of the check's delivery, not a layout fault in the app: the app promises the hold only for
what iOS does (insets within a frame or two).

**Proposal (two small edits, one file).** (a) Make the CDP session before the round starts, so delivery is two quick calls.
(b) Treat late geometry that lands more than 300 ms after the stage's first frame as outside what the hold promises: run
that round again (twice at most) and say so ("RETRY ... landed 568 ms after the stage's first frame"); on the third time it
fails as today, with the lateness visible in the log. Tried with the delay hook: 0 ms passes with no retry; a constant
500 ms retries twice and then fails with `RETRY ... landed 568 ms` lines naming the cause. (A one-off slow delivery
that passes on the retry was not run.) The patch is also `docs/cleanup-dec-2026/first-paint-check.patch` (`git apply`):

```diff
--- a/scripts/first-paint-check.ts	2026-12-01 00:28:12.371093075 +0000
+++ b/scripts/first-paint-check.ts	2026-12-01 00:30:15.939762031 +0000
@@ -33,7 +33,7 @@
  *   bun scripts/first-paint-check.ts [games…] [--verbose] [--late-only]
  */
 import { existsSync } from "node:fs";
-import type { Page } from "playwright";
+import type { CDPSession, Page } from "playwright";
 
 import { startSafeAreaServer } from "./safe-area-server";
 import { DEVICE_INIT, IPHONE11_APP, emulateDevice, type DeviceConfig } from "./device-emulation";
@@ -114,6 +114,21 @@
 const RECORD_MS = 1200;
 const CPU_SLOWDOWN = 4;
 
+/**
+ * The app's geometry hold (PhoneShell HOLD_MAX_MS) waits 400 ms at most from the round's mount for the insets. Geometry that
+ * reaches the page later than this budget after the stage's first frame (a loaded runner's CDP round trip, not a layout fault)
+ * is outside what the hold promises, so that round is run again, twice at most, before it counts.
+ */
+const LATE_BUDGET_MS = 300;
+const MAX_LATE_ATTEMPTS = 3;
+/** A late round's CDP session, made before the round starts so that sending the geometry is two quick calls, not a session first. */
+const lateSessions = new WeakMap<Page, CDPSession>();
+/** Milliseconds from the first recorded frame to the first frame at the final height; null if it never landed. */
+function lateLandedMs(recorded: Frame[]): number | null {
+  const at = recorded.find((f) => f.innerH === IPHONE11_APP.h);
+  return at ? at.t - recorded[0]!.t : null;
+}
+
 const puzzles: Record<string, PuzzleData> = {};
 for (const type of new Set([
   ...practiceGames,
@@ -330,7 +345,7 @@
     // The geometry iOS settles late: the short layout viewport and the insets, sent (not
     // awaited by the page) from the stage's first frame.
     await context.exposeBinding("__applyLate", async ({ page }) => {
-      const cdp = await page.context().newCDPSession(page);
+      const cdp = lateSessions.get(page) ?? (await page.context().newCDPSession(page));
       await Promise.all([
         cdp.send(
           "Emulation.setSafeAreaInsetsOverride" as never,
@@ -340,7 +355,6 @@
         ),
         page.setViewportSize({ width: IPHONE11_APP.w, height: IPHONE11_APP.h }),
       ]);
-      await cdp.detach().catch(() => {});
     });
   }
   await context.addInitScript(
@@ -363,6 +377,7 @@
     { puzzles, room, key: ONBOARDING_KEY, game },
   );
   const page = await context.newPage();
+  if (late) lateSessions.set(page, await context.newCDPSession(page));
   const errors: string[] = [];
   page.on("pageerror", (e) => errors.push(e.message.split("\n")[0]!));
   try {
@@ -407,7 +422,8 @@
   );
 }
 
-async function practiceRound(game: PuzzleType, late: boolean) {
+/** Returns true when a late round should be run again (see LATE_BUDGET_MS). */
+async function practiceRound(game: PuzzleType, late: boolean, attempt = 1): Promise<boolean> {
   const where = `${late ? "standalone late " : ""}practice ${game} (${gameDisplayName(game)})`;
   const { page, close } = await open("practice", null, where, late, game);
   try {
@@ -420,16 +436,23 @@
     await page.evaluate(RECORDER(late));
     await ready.click();
     const frames = await record(page);
-    report(where, judge(frames, late), frames);
+    const problems = judge(frames, late);
+    const landed = late ? lateLandedMs(frames) : null;
+    if (problems.length && late && (landed === null || landed > LATE_BUDGET_MS) && attempt < MAX_LATE_ATTEMPTS) {
+      console.log(`RETRY ${where}: the late geometry landed ${landed === null ? "never" : `${Math.round(landed)} ms`} after the stage's first frame (budget ${LATE_BUDGET_MS} ms); attempt ${attempt} of ${MAX_LATE_ATTEMPTS}`);
+      return true;
+    }
+    report(where, problems, frames);
   } catch (error) {
     failures.push(`${where}: ${String((error as Error).message ?? error).split("\n")[0]}`);
     console.log(`FAIL ${where}: did not run`);
   } finally {
     await close();
   }
+  return false;
 }
 
-async function roomRound(game: PuzzleType, late: boolean) {
+async function roomRound(game: PuzzleType, late: boolean, attempt = 1): Promise<boolean> {
   const where = `${late ? "standalone late " : ""}room ${game} (${gameDisplayName(game)})`;
   const { page, close } = await open("room", roomState(game), where, late);
   try {
@@ -455,13 +478,20 @@
       };
     });
     const frames = await record(page);
-    report(where, judge(frames, late), frames);
+    const problems = judge(frames, late);
+    const landed = late ? lateLandedMs(frames) : null;
+    if (problems.length && late && (landed === null || landed > LATE_BUDGET_MS) && attempt < MAX_LATE_ATTEMPTS) {
+      console.log(`RETRY ${where}: the late geometry landed ${landed === null ? "never" : `${Math.round(landed)} ms`} after the stage's first frame (budget ${LATE_BUDGET_MS} ms); attempt ${attempt} of ${MAX_LATE_ATTEMPTS}`);
+      return true;
+    }
+    report(where, problems, frames);
   } catch (error) {
     failures.push(`${where}: ${String((error as Error).message ?? error).split("\n")[0]}`);
     console.log(`FAIL ${where}: did not run`);
   } finally {
     await close();
   }
+  return false;
 }
 
 try {
@@ -469,8 +499,8 @@
     for (const game of practiceGames) await practiceRound(game, false);
     for (const game of roomGames) await roomRound(game, false);
   }
-  for (const game of latePracticeGames) await practiceRound(game, true);
-  for (const game of lateRoomGames) await roomRound(game, true);
+  for (const game of latePracticeGames) for (let a = 1; await practiceRound(game, true, a); a++);
+  for (const game of lateRoomGames) for (let a = 1; await roomRound(game, true, a); a++);
 } finally {
   await browser.close();
   await server.close();
```

---

## 3. `arcade-play-check` cold-start timeout on the first game in a run (`scripts/arcade-play-check.ts`)

**Cause (from reading the code; not reproduced).** The existing warm-up compiles the *Games catalogue* (`/practice`, finding
the first game's tile). The first measured load is a different route: `practiceGameUrl(origin, game)`, the game's
`?game=` intro, which loads RoundIntro, the game's chunk, its sounds and then the play screen. None of those is compiled by the warm-up, so on a cold
dev server the first game still pays the cold compile inside its own measured `ready.waitFor({ timeout: 60_000 })`.
(Later games find them warm, which is why only the first game times out.)

**Before** (lines 412–415):

```ts
    // Compile the app once, unmeasured, so the first game's load does not race the cold dev server.
    if (games.length)
      await warmUp(browser, `${origin}/practice`, (page) =>
        practiceGameButton(page, games[0]!, 180_000).then(() => undefined));
```

**After:**

```ts
    // Compile the app once, unmeasured, so the first game's load does not race the cold dev server.
    // Changed with Joe's approval, <date>: warm what the first game's measured load loads (its ?game= intro, Ready and play screen),
    // not just the catalogue tile.
    if (games.length)
      await warmUp(browser, practiceGameUrl(origin, games[0]!), async (page) => {
        const ready = page.getByRole("button", { name: /^Ready/ });
        await ready.waitFor({ timeout: 180_000 });
        await ready.click();
        await page.locator("[data-arcade-play] [data-game-stage]").first().waitFor({ timeout: 180_000 });
      });
```

`warmUp` already catches and logs a failure ("did not render; carrying on") and closes its own context, so a game
whose play screen is not `[data-arcade-play]` only logs; nothing is judged during the warm-up. The same call stays in
the desktop pass's restart branch (line 423) unchanged unless Joe wants the same there.

---

## 4. `pattern-overhaul-push-levels-check` at its 300 s limit (298.1 s on a slow machine)

**Where the time goes** (timed here, 4-core machine, the whole check 187 s, 4626 assertions): section 2 (the bank: every
board's stored solution walked, and the forward solver on a sample of each level and on Normal's bank) **154 s**;
sections 3–5 (Normal byte for byte, the grid, 200 / the kit / the step) **32 s**; sections 6–7 (grading reads the level, the stuck hint) **under a second**.
On the slow machine that is roughly 240 s in the bank. The check has no `--part` support today.

**Option A, recommended (one line, `scripts/run-checks.ts` `TIMEOUT_OVERRIDES`).**

Before:

```ts
const TIMEOUT_OVERRIDES: Record<string, number> = {
  "snip-check.ts": 1_800_000,
```

After:

```ts
const TIMEOUT_OVERRIDES: Record<string, number> = {
  "snip-check.ts": 1_800_000,
  // Changed with Joe's approval, <date>: the Heave levels' bank section (every stored solution walked, the forward solver
  // on a sample of each level) takes ~154 s of ~187 s on a 4-core machine and ~240 s of 298 s on a slow one.
  "pattern-overhaul-push-levels-check.ts": 600_000,
```

It sits in shard f (`.github/ci/shards.ts`, listed there since the 21 Nov rebalance, which measured it at ~436 s on a Checks run: so on CI it can already run past 300 s, not only on a slow laptop). A longer limit only matters when it is needed; whether shard f's 45-minute job limit has room for the extra minutes in the worst case is not measured here and should be looked at in the next run's per-check times. ci-shards-check does not read these timeouts.

**Option B (more work, no limit change): split by `--part=k/n`.** The three levels' bank loops (`for (const level of LEVELS)` in
section 2) are independent: part 1 = easy + sections 1, 3–7, part 2 = hard, part 3 = expert, each ~60–80 s here, listed as
`pattern-overhaul-push-levels-check.ts@1/3`..`@3/3` in `.github/ci/shards.ts` with the usual `--part=k/n` handling. This needs a code change
to the check itself and a shards.ts edit (and ci-shards-check proves every part runs once); not written here because Option A is one line.
