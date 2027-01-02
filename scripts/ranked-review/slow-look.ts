/**
 * bun scripts/ranked-review/slow-look.ts <type> [--runs=normal:good:2,15,40:end,normal:none:1,…] [--slow=3] : look.ts's pictures with the page's own
 * clock slowed, so that a busy machine without a graphics card still draws a 3D game at its full frame count and the round clock never outruns the sim.
 * Nothing in the game changes: its performance.now, Date.now, timers and frame times all run at one speed.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { hashText } from "../puzzle-fairness/kit";
import { probePage } from "../shots/playthrough/probe";
import { dealFor, eventsOf, makeRng, type Level, type Players } from "./lib";
import { launch, openRound, targets, tickNow } from "./look";

const args = process.argv.slice(2), opt = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const type = args.find((a) => !a.startsWith("--"))!;
if (!process.env["RR_SLOT"]) process.exit(await Bun.spawn([join(import.meta.dir, "slot.sh"), "browser", "2", "bun", import.meta.path, ...args], { stdout: "inherit", stderr: "inherit" }).exited);
export const SLOW = (k: number) => `(() => { const k = ${k}, p0 = performance.now(), d0 = Date.now(), now = performance.now.bind(performance), date = Date.now, raf = window.requestAnimationFrame.bind(window), st = window.setTimeout.bind(window), si = window.setInterval.bind(window);
  window.__slowFrom = null; const at = (t) => window.__slowFrom === null ? t : window.__slowFrom + (t - window.__slowFrom) / k;
  performance.now = () => at(now()); Date.now = () => Math.round(d0 + performance.now() - p0);
  window.requestAnimationFrame = (f) => raf((t) => f(at(t)));
  window.setTimeout = (f, ms, ...a) => st(f, window.__slowFrom === null ? ms : (ms || 0) * k, ...a); window.setInterval = (f, ms, ...a) => si(f, window.__slowFrom === null ? ms : (ms || 0) * k, ...a); void date; window.__slowNow = now; })();`;
const slow = Number(opt("slow") ?? 3), dir = join(opt("out") ?? "/tmp/claude-0/s/759276648600/scratchpad/look", type);
mkdirSync(dir, { recursive: true });
const P = (await import(join(import.meta.dir, "players", `${type}.ts`))).default as Players;
const rest = (ms: number) => new Promise((f) => setTimeout(f, ms));
const browser = await launch();
const make = browser.newContext.bind(browser);
(browser as any).newContext = async (o: any) => { const c = await make(o); await c.addInitScript(SLOW(slow)); return c; };
for (const r of (opt("runs") ?? "normal:none:1,10").split(";")) {
  const [level, who, at, end] = r.split(":") as [Level, string, string, string?], deal = Number(opt("deal") ?? 0), puzzle = dealFor(type, level, deal);
  const run = who === "none" ? null : await ((P as any)[who] ?? P.rules![who])(puzzle, makeRng(hashText(`${type}:${level}:${deal}:${who}`)), level);
  const fonts: string[] = [], faults = new Set<string>();
  let note = "", o: Awaited<ReturnType<typeof openRound>> | null = null;
  const shot = async (name: string) => {
    await o!.page.screenshot({ path: join(dir, `${level}-${name}-${who}.jpg`), type: "jpeg", quality: 86 });
    const p = await o!.page.evaluate(probePage);
    fonts.push(`${name}:${p.minFont}`);
    p.faults.forEach((f: string) => faults.add(`[${name}] ${f}`));
  };
  try {
    o = await openRound(browser, type, puzzle, level);
    const { page } = o;
    await shot("intro");
    if (run) await page.evaluate((l) => void ((window as any).__DUELZ_AUDIT_INPUT__ = l), eventsOf(run.answer));
    await page.evaluate(() => { const w = window as any; w.__slowFrom = w.__slowNow(); });
    await page.getByRole("button", { name: /^Ready/ }).first().click();
    await page.locator("[data-game-stage]").first().waitFor({ timeout: 90_000 });
    const over = () => page.evaluate(() => !document.querySelector("[data-game-stage]") || !!document.querySelector("[data-round-end-box],[data-reveal-score],[data-arcade-reveal]"));
    let last = -1, seen = Date.now();
    const stuck = async () => { const t = await tickNow(page); if (t !== last) { last = t; seen = Date.now(); } return Date.now() - seen > 25_000; };
    for (const s of at.split(",").map(Number)) {
      while (last < s * 60 && !(await over()) && !(await stuck())) await rest(30);
      if ((await over()) || (await stuck())) break;
      await shot(`${s}s`);
      if (!note) note = `targets ${JSON.stringify(await targets(page))}`;
    }
    if (end) {
      while (!(await over()) && !(await stuck())) await rest(60);
      for (let i = 0; i < 4; i++) { await shot(`end${i}`); await rest(500 * slow); }
    }
  } catch (e) { note += ` STOPPED ${String((e as Error).message ?? e).split("\n")[0]}`; if (o) await shot("stopped").catch(() => undefined); }
  console.log(`${type} ${level} ${who}: smallest text ${fonts.join(" ")}; ${note}`);
  for (const f of [...(o?.faults ?? []), ...faults]) console.log(`   ${f}`);
  await o?.close();
}
await browser.close();
process.exit(0);
