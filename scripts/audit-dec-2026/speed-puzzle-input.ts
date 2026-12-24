/**
 * Speed audit (Dec 2026), report only: puzzles in play. For each puzzle, a practice round on the 4× phone: 12 taps
 * spread over the board (some are moves, some miss), each one's Event Timing (tap → next paint, input delay), and
 * every long task during the 20 s of play.
 *   bun scripts/audit-dec-2026/speed-puzzle-input.ts [--cpu=4] [ids…]
 */
import { closeBrowser, median, newSession, ORIGIN, PHONE_M, sleep, speedState, worst } from "./speed-lib";

const cpu = Number(process.argv.find((a) => a.startsWith("--cpu="))?.slice(6) ?? 4);
const ids = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const GAMES = ids.length ? ids : ["unblock", "sudoku", "flow", "pipes", "nonogram", "tilegrid", "wordhunt", "codeword", "kakuro", "fences", "bridges", "laser", "tower", "flood", "symscan", "pairmatch"];
for (const g of GAMES) {
  const s = await newSession({ device: PHONE_M, cpu, init: "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: Date.now(), version: 1}))" });
  try {
    await s.page.goto(`${ORIGIN}/practice?page=${g}`);
    await s.page.locator("button[data-game-page-play]").click({ timeout: 60_000 });
    await s.page.locator("[data-game-stage]").waitFor({ timeout: 30_000 });
    await sleep(1500);
    const t0 = await s.page.evaluate(() => performance.now());
    const box = await s.page.locator("[data-game-stage] [data-game-arena], [data-game-stage]").first().boundingBox();
    for (let k = 0; k < 12 && box; k++) {
      await s.page.touchscreen.tap(box.x + box.width * (0.15 + 0.07 * k), box.y + box.height * (0.2 + 0.05 * (k % 6)));
      await sleep(700);
    }
    await sleep(1000);
    const st = await speedState(s.page);
    const ev = st.events.filter(([n, at]) => at > t0 && /pointerup|click|pointerdown/.test(n));
    const byTap = new Map<number, number>();
    for (const [, at, d] of ev) byTap.set(Math.round(at / 50), Math.max(byTap.get(Math.round(at / 50)) ?? 0, d));
    const d = [...byTap.values()];
    const delays = ev.map((e) => e[3]);
    const lt = st.longTasks.filter(([at]) => at > t0).map(([, x]) => x);
    console.log(`${g.padEnd(10)} taps measured ${d.length} | tap→paint ${median(d)}/${d.length ? worst(d) : "-"} | input delay ${median(delays)}/${delays.length ? worst(delays) : "-"} | long tasks ${lt.length}, longest ${lt.length ? Math.max(...lt) : 0}`);
  } catch (e) {
    console.log(`${g}: ${(e as Error).message.split("\n")[0]!.slice(0, 100)}`);
  } finally {
    await s.ctx.close();
  }
}
await closeBrowser();
