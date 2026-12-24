/**
 * Games audit, Dec 2026 (report only; not a check): section 6, a game's first seconds, for group A games the speed
 * report did not measure at normal speed or frame by frame (docs/audit-dec-2026/speed-and-smoothness.md measured Play →
 * playable for every game at 4× and the arcade games' frame rates at 1× and 4×). On the local production build
 * (games-env.ts), a fresh browser per run, 390×844 at pixel ratio 3, a fast link, the game's page settled, then Play:
 *   - Play → playable: the tap to the live stage ([data-game-stage]) after the 3-2-1;
 *   - frames over the first 5 s of the live round, counted by requestAnimationFrame: frames per second, the 95th
 *     percentile and the longest gap between frames, and long tasks in those 5 s.
 * Each game at CPU 1× and 4× (DevTools throttling), 3 runs each, median reported. Headless Chromium rasterises in
 * software, so 4× is pessimistic next to a phone's GPU.
 *   bun scripts/audit-dec-2026/games-first-seconds.ts <game…> [--runs=3] [--out=<json>]
 */
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const RUNS = Number(opt("runs") ?? 3);
const games = args.filter((a) => !a.startsWith("--"));
const ORIGIN = "http://127.0.0.1:4494";
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const med = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor((s.length - 1) / 2)]!; };
const out: Record<string, unknown> = {};
for (const game of games) {
  for (const cpu of [1, 4]) {
    const runs: { playable: number; fps: number; p95: number; worst: number; longTasks: number }[] = [];
    for (let i = 0; i < RUNS; i++) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
      await ctx.route(/fonts\.googleapis\.com|fonts\.gstatic\.com|sentry|tally\.so|challenges\.cloudflare/, (r) => r.abort());
      await ctx.addInitScript(`try { localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: Date.now(), version: 1})); localStorage.setItem('duelz-level-intro:v1', '1'); } catch {}
        window.__lt = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch {}`);
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      try {
        await page.goto(`${ORIGIN}/practice?page=${game}`, { timeout: 90_000 });
        const play = page.locator("button[data-game-page-play]").first();
        await play.waitFor({ timeout: 60_000 });
        await sleep(2500);
        if (cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
        const t0 = await page.evaluate(() => performance.now());
        await play.click();
        await page.locator("[data-game-stage]").first().waitFor({ timeout: 60_000 });
        const r = await page.evaluate(async (start) => {
          const at = performance.now();
          const gaps: number[] = [];
          let last = at;
          await new Promise<void>((done) => {
            const f = (t: number) => { gaps.push(t - last); last = t; if (t - at < 5000) requestAnimationFrame(f); else done(); };
            requestAnimationFrame(f);
          });
          const s = [...gaps].sort((a, b) => a - b);
          const lt = (window as unknown as { __lt: [number, number][] }).__lt.filter(([t]) => t >= at);
          return { playable: at - start, fps: gaps.length / ((last - at) / 1000), p95: s[Math.floor(s.length * 0.95)] ?? 0, worst: s[s.length - 1] ?? 0, longTasks: lt.length };
        }, t0);
        runs.push(r);
      } catch (e) {
        console.log(game, cpu, "ERROR", String((e as Error).message).slice(0, 120));
      }
      await ctx.close();
    }
    if (!runs.length) continue;
    const row = { playableMs: Math.round(med(runs.map((r) => r.playable))), fps: Math.round(med(runs.map((r) => r.fps))), p95Ms: Math.round(med(runs.map((r) => r.p95))), worstMs: Math.round(med(runs.map((r) => r.worst))), longTasks: med(runs.map((r) => r.longTasks)), runs: runs.length };
    out[`${game}@${cpu}x`] = row;
    console.log(game.padEnd(12), `${cpu}x`, JSON.stringify(row));
  }
}
const file = opt("out");
if (file) writeFileSync(file, JSON.stringify(out, null, 1));
await browser.close();
