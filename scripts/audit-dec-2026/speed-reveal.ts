/**
 * Speed audit (Dec 2026), report only: the practice answer reveal and its big moment. A fresh phone plays a game from
 * its page with no input until the clock (or the run) ends, then the reveal's first 4 s are judged: the time from the
 * round's end (the stage leaving) to the reveal on screen, frames a second and the worst frame (requestAnimationFrame
 * gaps), long tasks and layout shift. Games: Eagle Eye (a 30 s puzzle) and Pinball (an arcade run that drains).
 * SPEED_BEAT=1 lets the reveal's opening beat play (automation skips it unless the page allows it).
 *   bun scripts/audit-dec-2026/speed-reveal.ts [--runs=5] [--cpus=1,4] [--games=symscan,pinball]
 */
import { closeBrowser, median, newSession, ORIGIN, PHONE_M, sleep, worst } from "./speed-lib";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const runs = Number(arg("runs") ?? 5);
const cpus = (arg("cpus") ?? "1,4").split(",").map(Number);
const games = (arg("games") ?? "symscan,pinball").split(",");
const INIT = `(() => {
  const R = (window.__rv = { frames: [], lt: [], cls: 0 });
  const loop = (t) => { R.frames.push(t); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) R.lt.push([e.startTime, e.duration]); }).observe({ type: "longtask", buffered: true }); } catch {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) R.cls += e.value; }).observe({ type: "layout-shift", buffered: true }); } catch {}
  if (${JSON.stringify(!!process.env.SPEED_BEAT)}) window.__DUELZ_ALLOW_REVEAL_BEAT__ = true;
  localStorage.setItem('duelz-terms:v1', JSON.stringify({ agreedAt: Date.now(), version: 1 }));
})()`;
for (const game of games) {
  for (const cpu of cpus) {
    const gap: number[] = [], fps: number[] = [], wf: number[] = [], lt: number[] = [], cls: number[] = [];
    for (let r = 0; r < runs; r++) {
      const s = await newSession({ device: PHONE_M, cpu, net: "fast", init: INIT });
      try {
        await s.page.goto(`${ORIGIN}/practice?page=${game}`, { timeout: 120_000 });
        await s.page.locator("button[data-game-page-play]").click({ timeout: 90_000 });
        await s.page.locator("[data-game-stage]").waitFor({ timeout: 60_000 });
        await s.page.waitForFunction(() => !document.querySelector("[data-game-stage]") || !!document.querySelector("[data-reveal-screen]"), null, { timeout: 150_000, polling: 50 });
        const end = await s.page.evaluate(() => performance.now());
        await s.page.locator("[data-reveal-screen]").first().waitFor({ timeout: 60_000 });
        const shown = await s.page.evaluate(() => performance.now());
        await s.page.evaluate(() => { const R = (window as unknown as { __rv: { cls: number } }).__rv; R.cls = 0; });
        await sleep(4000);
        const R = await s.page.evaluate((t0) => {
          const R = (window as unknown as { __rv: { frames: number[]; lt: [number, number][]; cls: number } }).__rv;
          const f = R.frames.filter((x) => x >= t0 && x <= t0 + 4000);
          const g = f.slice(1).map((x, i) => x - f[i]!);
          return { n: f.length, worst: Math.max(0, ...g), lt: R.lt.filter(([s]) => s >= t0 - 500).reduce((a, [, d]) => a + d, 0), cls: R.cls };
        }, shown);
        gap.push(Math.round(shown - end)); fps.push(Math.round(R.n / 4)); wf.push(Math.round(R.worst)); lt.push(Math.round(R.lt)); cls.push(+R.cls.toFixed(3));
      } catch (e) {
        console.log(`${game} ${cpu}x run ${r}: ${(e as Error).message.split("\n")[0]!.slice(0, 120)}`);
      } finally {
        await s.ctx.close();
      }
    }
    console.log(`${process.env.SPEED_BEAT ? "beat on " : ""}${game.padEnd(8)} ${cpu}x round end → reveal ${median(gap)}/${gap.length ? worst(gap) : "-"} ms | reveal's first 4 s: ${median(fps)} fps (lowest ${fps.length ? Math.min(...fps) : "-"}), worst frame ${median(wf)}/${wf.length ? worst(wf) : "-"} ms, long tasks ${median(lt)}/${lt.length ? worst(lt) : "-"} ms, CLS ${median(cls)} (${gap.length} runs)`);
  }
}
await closeBrowser();
