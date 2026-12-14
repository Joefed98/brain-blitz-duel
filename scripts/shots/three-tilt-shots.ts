/**
 * Tilt's 2D and 3D side by side at the same sim tick (the 3D engine's look round, 14 Dec 2026; a tool, not a check).
 *
 *   bun scripts/shots/three-tilt-shots.ts [--url=http://127.0.0.1:5190] [--out=screenshots/three-engine-dec-2026]
 *                                         [--tick=240] [--strip=60,150,240,300,308,316,326,340] [--quick]
 *
 * Plays the practice round's fixed intro example with one recorded input log (scripts/fixtures/three-tilt-shots-input.json,
 * a turn that rolls the marble into a pit) on a virtual clock (Playwright's `page.clock`): every frame is stepped by
 * hand, so the 2D and 3D pictures show the same sim tick, whatever each takes to load or draw. The 3D view is always
 * the FULL tier (`__DUELZ_3D_FULL__`: antialiasing, soft shadows, physical materials), never the software light tier.
 * A dev server must be running (`bun run dev`). Writes per viewport `tilt-<w>x<h>-2d-vs-3d.jpg`, the contact sheet
 * `contact-sheet.jpg` (375×667 and 390×844), and `tilt-3d-frame-strip.jpg` (the 3D view at the strip's ticks, the 2D
 * under it) with the raw PNGs in `raw/`.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Page } from "playwright";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const ORIGIN = arg("url") ?? "http://127.0.0.1:5190";
const OUT = arg("out") ?? "screenshots/three-engine-dec-2026";
const TICK = Number(arg("tick") ?? 240);
const STRIP = (arg("strip") ?? "60,150,240,300,308,316,326,340").split(",").map(Number);
const RAW = join(OUT, "raw");
mkdirSync(RAW, { recursive: true });
const input = JSON.parse(readFileSync("scripts/fixtures/three-tilt-shots-input.json", "utf8")) as { events: unknown[] };

const fnName = (u: string) => {
  try {
    return Buffer.from(decodeURIComponent(u.split("/_serverFn/")[1]!.split("?")[0]!), "base64").toString();
  } catch {
    return "";
  }
};

async function open(width: number, height: number, three: boolean, lean?: number) {
  const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  if (process.env["SHOTS_CONSOLE"]) page.on("console", (m) => { if (m.type() === "warning" || m.type() === "error") console.log("console", m.type(), m.text().slice(0, 300)); });
  await page.clock.install({ time: new Date("2026-12-14T12:00:00Z") });
  await page.addInitScript(`window.__duelzEffects="full";
${three ? 'window.__DUELZ_3D__=["tilt"]; window.__DUELZ_3D_FULL__=true;' : ""}
${three && lean ? `window.__DUELZ_3D_LEAN__=${lean};` : ""}
window.__DUELZ_AUDIT_INPUT__=${JSON.stringify({ events: input.events })};
window.__arcadeProbe=(s)=>{ window.__tick=s.tick; };`);
  // The practice deal is the game's fixed intro example (the same deal in every run).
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

/** Steps the paused clock a millisecond at a time until the sim's tick is `tick` (the frame drawn at it). */
async function stepTo(page: Page, tick: number, three: boolean): Promise<void> {
  for (let guard = 0; guard < 200_000; guard++) {
    const t = await page.evaluate(() => (window as unknown as { __tick?: number }).__tick ?? -1);
    if (t === tick) break;
    if (t > tick) throw new Error(`stepped past tick ${tick} (at ${t})`);
    await page.clock.runFor(t < 0 || tick - t > 3 ? 16 : 1);
    if (three && t >= 0) {
      // The 3D view loads on real time (network, decode): wait for it before the run gets near the tick.
      await page.waitForFunction(() => !!document.querySelector("canvas[data-three-shown]"), null, { timeout: 120_000 });
    }
  }
  // Let the compositor show the frame (real time; the virtual clock stays where it is).
  await page.waitForTimeout(400);
}

async function shoot(width: number, height: number, three: boolean, ticks: number[], clip?: { x: number; y: number; width: number; height: number }, lean?: number): Promise<string[]> {
  const { browser, page } = await open(width, height, three, lean);
  const files: string[] = [];
  for (const tick of ticks) {
    await stepTo(page, tick, three);
    const file = join(RAW, `tilt-${width}x${height}-${three ? `3d${lean ? `-lean${lean}` : ""}` : "2d"}-t${tick}${clip ? "-crop" : ""}.png`);
    await page.screenshot({ path: file, ...(clip ? { clip } : {}) });
    files.push(file);
  }
  await browser.close();
  return files;
}

/** Composes the pictures with Pillow (python3 -I, a script in this repo's scripts/shots folder). */
function compose(spec: object): void {
  execFileSync("python3", ["-I", "scripts/shots/three-tilt-compose.py"], { input: JSON.stringify(spec), stdio: ["pipe", "inherit", "inherit"] });
}

const LEAN = arg("lean") ? Number(arg("lean")) : undefined;
if (process.argv.includes("--quick")) {
  // A quick look while tuning: the 3D view alone at 390×844 (--lean=25|35|45 for another camera).
  console.log((await shoot(390, 844, !process.argv.includes("--2d"), [TICK], undefined, LEAN)).join("\n"));
  process.exit(0);
}
/** The angle sheet (round 3): the 2D picture, then the 3D view at each camera lean Joe picks from, at the same tick. */
async function angles(): Promise<void> {
  const leans = (arg("angles") ?? "25,35,45").split(",").map(Number);
  const [two] = await shoot(390, 844, false, [TICK]);
  const frames: string[] = [two!];
  const labels = [`2D · today`];
  for (const lean of leans) {
    frames.push((await shoot(390, 844, true, [TICK], undefined, lean))[0]!);
    labels.push(`3D · camera ${lean}°${lean === 35 ? " (default)" : ""}`);
  }
  const out = join(OUT, "tilt-angles-390x844.jpg");
  compose({ kind: "angles", frames, labels, out, title: `Tilt 3D camera angles at sim tick ${TICK} (390×844, full tier; the board tips up to 12° as it turns)` });
  console.log(`wrote ${out}`);
}
if (process.argv.includes("--angles-only")) {
  await angles();
  process.exit(0);
}
const sheets: { label: string; left: string; right: string }[] = [];
for (const [w, h] of [[375, 667], [390, 844]] as const) {
  const [two] = await shoot(w, h, false, [TICK]);
  const [three] = await shoot(w, h, true, [TICK]);
  const out = join(OUT, `tilt-${w}x${h}-2d-vs-3d.jpg`);
  compose({ kind: "pair", left: two, right: three, labels: [`2D · ${w}×${h} · tick ${TICK}`, `3D full · ${w}×${h} · tick ${TICK}`], out });
  sheets.push({ label: `${w}×${h}`, left: two!, right: three! });
  console.log(`wrote ${out}`);
}
compose({ kind: "sheet", rows: sheets, out: join(OUT, "contact-sheet.jpg"), title: `Tilt, 2D vs 3D (full tier) at sim tick ${TICK}, the same deal and input` });
console.log(`wrote ${join(OUT, "contact-sheet.jpg")}`);
// The frame strip: the board around the disc at 390×844, 3D over 2D, at the strip's ticks.
const clip = { x: 0, y: 150, width: 390, height: 520 };
const strip3 = await shoot(390, 844, true, STRIP, clip);
const strip2 = await shoot(390, 844, false, STRIP, clip);
compose({ kind: "strip", top: strip3, bottom: strip2, ticks: STRIP, out: join(OUT, "tilt-3d-frame-strip.jpg") });
console.log(`wrote ${join(OUT, "tilt-3d-frame-strip.jpg")}`);
await angles();
writeFileSync(join(RAW, "README.txt"), `Raw frames of bun scripts/shots/three-tilt-shots.ts (tick ${TICK}; strip ${STRIP.join(", ")}).\n`);
