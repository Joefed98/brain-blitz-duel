/**
 * How a moment keeps its pace on a slow phone (a tool, not a check): it plays live with the page's CPU slowed.
 *   bun scripts/moment-stage/pace.ts [query,…] [slow=6] [runs=3]     e.g. "scene=prepare&n=16"
 * Per run: the gaps between frames (median, 95th, longest), how many are over 50 ms, and the main thread's own work a
 * frame (scripts, style, layout and paint), which the graphics chip has no part in: this machine draws the light in
 * software, so its frame gaps are slower than any phone's.
 */
import { chromium } from "playwright";

import { startStageServer } from "./server";

const [list = "scene=prepare&n=16", slowArg = "6", runsArg = "3"] = process.argv.slice(2);
const server = await startStageServer("stage-pace", null);
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: (process.env.CH ?? "").split(" ").filter(Boolean) });
for (const query of list.split(",")) {
  const ms = /short/.test(query) ? 2_500 : 6_000;
  for (let run = 0; run < Number(runsArg); run++) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    if (process.env.NOGL) await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, k: string, ...a: unknown[]) { return /webgl/.test(k) ? null : (g as never as (...x: unknown[]) => unknown).call(this, k, ...a); } as never; });
    await page.goto(`${server.origin}/stage.html?${query}`);
    await page.waitForFunction("window.ready", null, { timeout: 60_000 });
    if (process.env.CSS) await page.addStyleTag({ content: process.env.CSS });
    const cdp = await context.newCDPSession(page);
    await cdp.send("Performance.enable");
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(slowArg) });
    const read = async () => Object.fromEntries(((await cdp.send("Performance.getMetrics")) as { metrics: { name: string; value: number }[] }).metrics.map((m) => [m.name, m.value]));
    const before = await read();
    const gaps = await page.evaluate(
      (length) =>
        new Promise<number[]>((done) => {
          const out: number[] = [];
          let last = 0, from = 0;
          (window as unknown as { play(): void }).play();
          const step = (t: number) => {
            if (!from) from = t;
            else out.push(t - last);
            last = t;
            if (t - from < length) requestAnimationFrame(step);
            else done(out);
          };
          requestAnimationFrame(step);
        }),
      ms,
    );
    const after = await read();
    const d = (k: string) => ((after[k]! - before[k]!) * 1000) / gaps.length;
    const s = [...gaps].sort((a, b) => a - b), at = (p: number) => s[Math.min(s.length - 1, Math.floor(s.length * p))]!.toFixed(1);
    console.log(`${query} x${slowArg}  ${gaps.length} frames  gap median ${at(0.5)} p95 ${at(0.95)} longest ${at(1)}  over 50 ms ${gaps.filter((g) => g > 50).length}  main thread a frame ${d("TaskDuration").toFixed(1)} ms (script ${d("ScriptDuration").toFixed(1)}, style ${d("RecalcStyleDuration").toFixed(1)}, layout ${d("LayoutDuration").toFixed(1)})`);
    let at0 = 0;
    const slow = gaps.map((g) => [(at0 += g), g] as const).filter(([, g]) => g > 40).map(([t, g]) => `${Math.round(t)}:${Math.round(g)}`);
    if (slow.length) console.log(`   slow frames (when:gap, ms)  ${slow.join("  ")}`);
    await context.close();
  }
}
await browser.close();
await server.close();
process.exit(0);
