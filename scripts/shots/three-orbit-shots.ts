/**
 * Orbit's 3D chase view (orbitRev 19, the Action redesign build, 18 Dec 2026) beside today's 2D at the same sim tick
 * (a tool, not a check).
 *
 *   bun scripts/shots/three-orbit-shots.ts [--url=http://127.0.0.1:5190] [--out=screenshots/action-build-dec-2026/orbit]
 *                                          [--ticks=90,300,620] [--level=near] [--size=390x844,375x667] [--no2d]
 *
 * Plays the practice round's fixed intro example with a skill-band bot's input log (scripts/audit/botLog.ts, through
 * the dev-only hook in src/lib/arcade/auditInput.ts) on a virtual clock, so the 2D and 3D pictures show the same tick.
 * The 3D view is the FULL tier (`__DUELZ_3D_FULL__`). A dev server must be running (`bun run dev`). Writes the raw PNGs
 * `orbit-<w>x<h>-<2d|3d>-t<tick>.png`; `--end` also shoots the finish at 300, 1300 and 2300 ms after the run ends (inside the 2.6 s hold). (`--endms=a,b,…` picks the times)
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { auditBotLog } from "../audit/botLog";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const ORIGIN = arg("url") ?? "http://127.0.0.1:5190";
const OUT = arg("out") ?? "screenshots/action-build-dec-2026/orbit";
const TICKS = (arg("ticks") ?? "90,300,620").split(",").map(Number);
const ONLY3D = process.argv.includes("--no2d");
const SIZES = (arg("size") ?? "390x844,375x667").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const LEVEL = (arg("level") ?? "near") as "near";
const END = process.argv.includes("--end");
mkdirSync(OUT, { recursive: true });
const log = await auditBotLog("orbit", LEVEL);
if (!log) throw new Error("no orbit bot log");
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
${three ? 'window.__DUELZ_3D__=["orbit"]; window.__DUELZ_3D_FULL__=true;' : 'window.__DUELZ_3D__=[];'}
window.__DUELZ_AUDIT_INPUT__=${JSON.stringify({ events: log!.events, taps: log!.taps })};
window.__arcadeProbe=(s)=>{ window.__tick=s.tick; window.__ended=s.ended; };`);
  await page.route("**/_serverFn/**", (route) => {
    const body = route.request().postData() ?? "";
    if (/practiceGenerate/.test(fnName(route.request().url()))) return route.continue({ postData: body.replace(/("k":\["type","example"\],"v":\[\{"t":1,"s":"\w+"\},)\{"t":2,"s":3\}/, '$1{"t":2,"s":2}') });
    return route.continue();
  });
  await page.goto(`${ORIGIN}/practice?game=orbit`, { timeout: 300_000 });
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
      const file = join(OUT, `orbit-${w}x${h}-${three ? "3d" : "2d"}-t${tick}.png`);
      await page.screenshot({ path: file });
      console.log(`wrote ${file} (tick ${await tickOf(page)})`);
    }
    if (END) {
      for (let guard = 0; guard < 100_000; guard++) {
        const ended = await page.evaluate(() => (window as unknown as { __ended?: number }).__ended ?? 0);
        if (ended) break;
        await page.clock.runFor(250);
      }
      let at = 0;
      for (const ms of (arg("endms") ?? "300,1300,2300").split(",").map(Number)) {
        await page.clock.runFor(ms - at);
        at = ms;
        await page.waitForTimeout(300);
        const file = join(OUT, `orbit-${w}x${h}-${three ? "3d" : "2d"}-end${ms}.png`);
        await page.screenshot({ path: file });
        console.log(`wrote ${file}`);
      }
    }
    await browser.close();
  }
}
