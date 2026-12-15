/**
 * Speed audit (Dec 2026), report only: the offline download. A fresh phone (4× CPU, the page on a fast connection;
 * CDP cannot slow the service worker's own fetches) finishes one Eagle Eye practice round, goes Back to the list
 * (which starts the worker's download and the packs) and at once opens Tilt's page and taps Play. Records when the
 * worker's download starts, its bytes and files over time, how long it runs, and Tilt's time from Play to its stage,
 * against the same steps on a phone where the download is off (the automation default).
 *   SPEED_NO_ROUTES=1 bun scripts/audit-dec-2026/speed-offline.ts [--runs=3]
 */
import { closeBrowser, median, newSession, ORIGIN, PHONE_M, sleep, worst } from "./speed-lib";

const runs = Number(process.argv.find((a) => a.startsWith("--runs="))?.slice(7) ?? 3);
for (const allow of [true, false]) {
  const start: number[] = [], mb: number[] = [], files: number[] = [], dur: number[] = [], play: number[] = [];
  for (let r = 0; r < runs; r++) {
    const s = await newSession({
      device: PHONE_M, cpu: 4, net: "fast",
      init: `localStorage.setItem('duelz-terms:v1', JSON.stringify({ agreedAt: Date.now(), version: 1 }));${allow ? "window.__DUELZ_ALLOW_PACKS__ = true;" : ""}`,
    });
    const t0 = Date.now();
    const sw: [number, number][] = [];
    let packs = 0;
    s.ctx.on("requestfinished", async (q) => {
      const fromWorker = !!q.serviceWorker();
      if (!fromWorker && !/practicePack|serverFn/.test(q.url())) return;
      const size = (await q.sizes().catch(() => null))?.responseBodySize ?? 0;
      if (fromWorker) sw.push([Date.now() - t0, size]);
      else if (/practicePack/.test(q.url())) packs++;
    });
    try {
      await s.page.goto(`${ORIGIN}/practice?page=symscan`, { timeout: 120_000 });
      await s.page.locator("button[data-game-page-play]").click({ timeout: 90_000 });
      await s.page.locator("[data-practice-reveal-actions]").waitFor({ timeout: 120_000 });
      await sleep(1500);
      await s.page.locator("[data-practice-reveal-actions] button").filter({ hasText: /back/i }).first().click();
      const back = Date.now() - t0;
      await sleep(800);
      await s.page.evaluate(() => (self as unknown as { __TSR_ROUTER__: { navigate: (o: unknown) => Promise<void> } }).__TSR_ROUTER__.navigate({ to: "/practice", search: { page: "tilt" } }));
      const btn = s.page.locator("button[data-game-page-play]");
      await btn.waitFor({ timeout: 60_000 });
      const p0 = Date.now();
      await btn.click();
      await s.page.locator("[data-game-stage]").waitFor({ timeout: 90_000 });
      play.push(Date.now() - p0);
      await sleep(60_000);
      const after = sw.filter(([t]) => t >= back - 200);
      if (after.length) {
        start.push(after[0]![0] - back);
        dur.push(after[after.length - 1]![0] - after[0]![0]);
      }
      mb.push(+(after.reduce((a, [, b]) => a + b, 0) / 1048576).toFixed(1));
      files.push(after.length);
      console.log(`  ${allow ? "download on" : "download off"} run ${r}: worker files ${after.length}, ${mb[mb.length - 1]} MB, first ${after[0] ? after[0][0] - back : "-"} ms after Back, packs calls ${packs}, Tilt Play → stage ${play[play.length - 1]} ms`);
    } catch (e) {
      console.log(`run ${r}: ${(e as Error).message.split("\n")[0]!.slice(0, 140)}`);
    } finally {
      await s.ctx.close();
    }
  }
  console.log(`${allow ? "download on " : "download off"}: starts ${median(start)} ms after Back | ${median(files)} files, ${median(mb)} MB in the first 60 s, over ${median(dur)} ms | Tilt Play → stage ${median(play)}/${play.length ? worst(play) : "-"} ms`);
}
await closeBrowser();
