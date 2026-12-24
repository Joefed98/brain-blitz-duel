/**
 * Speed audit (Dec 2026), report only: the delay from a tap to its first visible response on common controls.
 * Each control is tapped (a real touch through CDP) on a settled page; we record the Event Timing entry for the
 * pointerup / click (input delay, processing, and the time to the next paint: "duration") and the first DOM change
 * after the tap. Five runs, fresh guest each run.
 *   bun scripts/audit-dec-2026/speed-taps.ts [--cpu=4] [--runs=5]
 */
import type { Page } from "playwright";
import { closeBrowser, median, newSession, ORIGIN, PHONE_M, sleep, speedState, worst } from "./speed-lib";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const cpu = Number(arg("cpu") ?? 4);
const runs = Number(arg("runs") ?? 5);
type T = { name: string; path: string; target: (p: Page) => import("playwright").Locator; undo?: (p: Page) => Promise<unknown> };
const TAPS: T[] = [
  { name: "Tab: Games (from Home)", path: "/", target: (p) => p.getByRole("link", { name: "Games", exact: true }).first() },
  { name: "Tab: You (from Games)", path: "/practice", target: (p) => p.getByRole("link", { name: "You", exact: true }).first() },
  { name: "Game tile (Games)", path: "/practice", target: (p) => p.locator("[data-practice-game='flow'] button, button[data-practice-game='flow']").first() },
  { name: "Games: chip 'All'", path: "/practice", target: (p) => p.getByRole("button", { name: "All", exact: true }).first() },
  { name: "Games: search button", path: "/practice", target: (p) => p.getByRole("button", { name: "Search games" }).first() },
  { name: "Game page: Play", path: "/practice?page=flow", target: (p) => p.locator("button[data-game-page-play]").first() },
  { name: "Home: Daily Puzzle card", path: "/", target: (p) => p.getByRole("button", { name: /Play: Daily Puzzle/ }).first() },
  { name: "Home: Create (Play friends)", path: "/", target: (p) => p.getByRole("button", { name: "Create", exact: true }).first() },
  { name: "Home: Join (Play friends)", path: "/", target: (p) => p.getByRole("button", { name: "Join", exact: true }).first() },
  { name: "Home: avatar (guest sheet)", path: "/", target: (p) => p.getByRole("link", { name: "Your profile" }).first() },
  { name: "You: Settings", path: "/profile", target: (p) => p.getByRole("button", { name: /^Settings$/ }).first() },
  { name: "You: Customise card (guest sheet)", path: "/profile", target: (p) => p.getByRole("button", { name: /Customise card/ }).first() },
  { name: "Settings: a switch", path: "/settings", target: (p) => p.getByRole("switch").first() },
];

const rows: Record<string, { first: number[]; inp: number[]; delay: number[]; proc: number[] }> = {};
for (let r = 0; r < runs; r++) {
  for (const t of TAPS) {
    const s = await newSession({ device: PHONE_M, cpu, init: "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: Date.now(), version: 1}))" });
    try {
      await s.page.goto(`${ORIGIN}${t.path}`, { timeout: 60_000 });
      const el = t.target(s.page);
      await el.waitFor({ timeout: 20_000 });
      await sleep(3500);
      const box = await el.boundingBox();
      if (!box) throw new Error("no box");
      const tap = await s.page.evaluate(() => performance.now());
      await s.page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await sleep(2500);
      const st = await speedState(s.page);
      const first = st.muts.find((m) => m > tap);
      const ev = st.events.filter(([name, at]) => at >= tap - 5 && /pointer|click|touch/.test(name));
      const worstEv = ev.sort((a, b) => b[2] - a[2])[0];
      const x = (rows[t.name] ??= { first: [], inp: [], delay: [], proc: [] });
      x.first.push(first == null ? NaN : Math.round(first - tap));
      x.inp.push(worstEv ? worstEv[2] : 16);
      x.delay.push(worstEv ? worstEv[3] : 0);
      x.proc.push(worstEv ? worstEv[4] : 0);
    } catch (e) {
      console.log(`${t.name}: ${(e as Error).message.split("\n")[0]!.slice(0, 100)}`);
    } finally {
      await s.ctx.close();
    }
  }
}
await closeBrowser();
console.log(`cpu ${cpu}×: name | first DOM change | tap→next paint (Event Timing duration) | input delay | processing  (median/worst)`);
for (const [n, x] of Object.entries(rows))
  console.log(`${n.padEnd(36)} ${median(x.first)}/${worst(x.first)}  ${median(x.inp)}/${worst(x.inp)}  ${median(x.delay)}/${worst(x.delay)}  ${median(x.proc)}/${worst(x.proc)}`);
