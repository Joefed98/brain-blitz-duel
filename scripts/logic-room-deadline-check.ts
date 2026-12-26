/** Real room route, simulated transport and two-second result delay. Run with Bun. */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { chromium } from "playwright";
import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room } from "./theme-screens";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { puzzlePrepMs, puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { splitTimeline } from "../src/lib/duel/standard/timeline";
import { gradeRoomAnswer } from "../src/lib/duel/roomGrade.server";
import { setDealPin } from "../src/lib/duel/dealEra";

setDealPin("floodPreAgreed", true); // Colour Flood floodRev 4 (22 Dec 2026) is flood-agreed-check's

const executablePath = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
assert.ok(executablePath, "set PLAYWRIGHT_CHROMIUM");
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-logic-deadline", buildId: "logic-room" });
fixThemeClock();
const browser = await chromium.launch({ executablePath });
type Harness = {
  room: { duel: { phase_started_at: string }; results: { answer: string }[] };
  submissions: { answer: string; msRemaining: number }[];
  latencyMs: number;
};
try {
  for (const game of ["flood", "nonogram"] as const) for (const reducedMotion of [false, true]) {
    const full = withSeededRandom(41, () => generatePuzzle(game, { bankSeed: 41 }));
    assert.ok(full.type === "flood" || full.type === "nonogram");
    const puzzle = { pub: splitPuzzle(full).pub, answer: "" };
    const { context, page } = await openThemeScreen(browser, server.origin,
      { name: game, mode: "room", room: room("in_progress", "puzzle", { players: 2, puzzle, rounds: 1 }), waitMs: 850, plain: true },
      { name: "short", w: 375, h: 667, desktop: true, reducedMotion });
    const started = await page.evaluate(() => {
      const h = (window as unknown as { __harness: Harness }).__harness;
      h.latencyMs = 2000;
      return h.room.duel.phase_started_at;
    });
    const end = Date.parse(started) + puzzlePrepMs(full) + puzzleTimeLimitMs(full);
    const submissions = () => page.evaluate(() => (window as unknown as { __harness: Harness }).__harness.submissions);
    const seq = full.type === "flood" ? full.solution : [0, 1, 2, 3, 4, 5];
    assert.ok(seq && seq.length >= 6);
    await page.locator(game === "flood" ? ".fw-pot" : ".mz-cell").first().waitFor();
    const hit = async (index: number, delta: number) => {
      await page.evaluate((clock) => { Date.now = () => clock; }, end + delta);
      if (game === "flood") await page.keyboard.press(String(seq[index]! + 1));
      else await page.locator(`[data-nono-index="${index}"]`).click({ force: true });
    };
    for (const [i, delta] of [-401, -400, -200, -1].entries()) {
      await hit(i, delta);
      await page.waitForTimeout(280);
      assert.equal((await submissions()).length, 0);
    }
    await hit(4, 0);
    await hit(5, 1);
    await page.waitForTimeout(2600);
    const calls = await submissions();
    assert.equal(calls.length, 1);
    const expected = seq.slice(0, 4).join(",");
    const sent = calls[0]!;
    assert.equal(sent.msRemaining, 0);
    assert.equal(splitTimeline(sent.answer).body, expected);
    const stored = await page.evaluate(() => (window as unknown as { __harness: Harness }).__harness.room.results.at(-1)?.answer);
    assert.equal(stored, sent.answer);
    const grade = gradeRoomAnswer(full, { phase: "puzzle", phaseStartedAt: started, nowMs: end + 150 }, sent.answer, sent.msRemaining);
    assert.equal(grade.graded.answer, expected);
    console.log("PASS", game, { reducedMotion, expected });
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
