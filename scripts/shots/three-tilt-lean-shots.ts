/**
 * Tilt's leaned 3D table (tiltRev 14, the Strategy redesign build, 18 Dec 2026) beside today's 2D at the same sim tick
 * (a tool, not a check).
 *
 *   bun scripts/shots/three-tilt-lean-shots.ts [--url=http://127.0.0.1:5190] [--out=screenshots/action-build-dec-2026/tilt]
 *                                          [--ticks=90,300,620] [--level=near] [--log=<file.json>] [--size=390x844,375x667] [--no2d]
 *
 * Plays the practice round's fixed intro example with a skill-band bot's input log (scripts/audit/botLog.ts, through
 * the dev-only hook in src/lib/arcade/auditInput.ts) on a virtual clock, so the 2D and 3D pictures show the same tick.
 * The 3D view is the FULL tier (`__DUELZ_3D_FULL__`). A dev server must be running (`bun run dev`). Writes the raw PNGs
 * `tilt-<w>x<h>-<2d|3d>-t<tick>.png`; `--end` also shoots the finish at 300, 1300 and 2300 ms after the run ends (inside the 2.6 s hold). (`--endms=a,b,…` picks the times)
 */
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { auditBotLog } from "../audit/botLog";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const ORIGIN = arg("url") ?? "http://127.0.0.1:5190";
const OUT = arg("out") ?? "screenshots/action-build-dec-2026/tilt";
const TICKS = (arg("ticks") ?? "120,400,900").split(",").map(Number);
const ONLY3D = process.argv.includes("--no2d");
const SIZES = (arg("size") ?? "390x844,375x667").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const LEVEL = (arg("level") ?? "near") as "near" | "weak" | "great";
const END = process.argv.includes("--end");
mkdirSync(OUT, { recursive: true });
// `--log=<file.json>`: play a saved input log ({ events }) in place of the skill-band bot's (a fall frame, say).
const logFile = arg("log");
const log = logFile ? { events: (JSON.parse(readFileSync(logFile, "utf8")) as { events: ArcadeInputEvent[] }).events, taps: undefined, simScore: -1 } : await auditBotLog("tilt", LEVEL);
if (!log) throw new Error("no tilt bot log");
console.log(`bot ${LEVEL}: sim score ${log.simScore}, ${log.events?.length ?? 0} events`);

const fnName = (u: string) => {
  try {
    return Buffer.from(decodeURIComponent(u.split("/_serverFn/")[1]!.split("?")[0]!), "base64").toString();
  } catch {
    return "";
  }
};

async function open(width: number, height: number, three: boolean) {
  const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  if (process.env["SHOTS_CONSOLE"]) page.on("console", (m) => { if (m.type() === "warning" || m.type() === "error") console.log("console", m.type(), m.text().slice(0, 300)); });
  await page.clock.install({ time: new Date("2026-12-18T12:00:00Z") });
  await page.addInitScript(`window.__duelzEffects="full";
${three ? 'window.__DUELZ_3D__=["tilt"]; window.__DUELZ_3D_FULL__=true;' : 'window.__DUELZ_3D__=[];'}
window.__DUELZ_AUDIT_INPUT__=${JSON.stringify({ events: log!.events, taps: log!.taps })};
window.__arcadeProbe=(s)=>{ window.__tick=s.tick; window.__ended=s.ended; };`);
  await page.route("**/_serverFn/**", (route) => {
    const body = route.request().postData() ?? "";
    if (/practiceGenerate/.test(fnName(route.request().url()))) return route.continue({ postData: body.replace(/("k":\["type","example"\],"v":\[\{"t":1,"s":"\w+"\},)\{"t":2,"s":3\}/, '$1{"t":2,"s":2}') });
    return route.continue();
  });
  await page.goto(`${ORIGIN}/practice?game=tilt`, { timeout: 300_000 });
  const ready = page.getByRole("button", { name: /ready/i }).first();
  await ready.waitFor({ timeout: 300_000 });
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 50);
  await ready.click();
  return { browser, page };
}

const tickOf = (page: Page) => page.evaluate(() => (window as unknown as { __tick?: number }).__tick ?? -1);

async function stepTo(page: Page, tick: number, three: boolean): Promise<void> {
  for (let guard = 0; guard < 200_000; guard++) {
    const t = await tickOf(page);
    if (t >= tick) break;
    await page.clock.runFor(t < 0 || tick - t > 3 ? 16 : 1);
    if (three && t >= 0) await page.waitForFunction(() => !!document.querySelector("canvas[data-three-shown]"), null, { timeout: 120_000 });
  }
  await page.waitForTimeout(400);
}

for (const [w, h] of SIZES) {
  for (const three of process.argv.includes("--no2d") ? [true] : [false, true]) {
    const { browser, page } = await open(w, h, three);
    for (const tick of TICKS) {
      await stepTo(page, tick, three);
      const file = join(OUT, `tilt-${w}x${h}-${three ? "3d" : "2d"}-t${tick}.png`);
      await page.screenshot({ path: file });
      console.log(`wrote ${file} (tick ${await tickOf(page)})`);
    }
    if (END) {
      for (let guard = 0; guard < 100_000; guard++) {
        const ended = await page.evaluate(() => (window as unknown as { __ended?: number }).__ended ?? 0);
        if (ended) break;
        await page.clock.runFor(250);
        if (process.env["SHOTS_TRACE"] && !(await page.evaluate(() => !!document.querySelector("canvas[data-three-view]")))) {
          await page.screenshot({ path: join(OUT, "trace-gone.png") });
          console.log("gone:", (await page.evaluate(() => document.body.innerText)).slice(0, 400).replace(/\n/g, " | "));
          break;
        }
        if (process.env["SHOTS_TRACE"]) console.log("trace", await tickOf(page), await page.evaluate(() => `${location.pathname} shown=${!!document.querySelector("canvas[data-three-shown]")} canvas=${!!document.querySelector("canvas[data-three-view]")}`));
      }
      let at = 0;
      for (const ms of (arg("endms") ?? "300,1300,2300").split(",").map(Number)) {
        await page.clock.runFor(ms - at);
        at = ms;
        await page.waitForTimeout(300);
        const file = join(OUT, `tilt-${w}x${h}-${three ? "3d" : "2d"}-end${ms}.png`);
        await page.screenshot({ path: file });
        console.log(`wrote ${file}`);
      }
    }
    await browser.close();
  }
}
