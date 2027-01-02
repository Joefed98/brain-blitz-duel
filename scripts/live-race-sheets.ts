/**
 * Pictures of the live races for a person to look at (docs/live/races/): for each game a sheet of a whole race at 390 x 844 with four
 * players, and with two and eight; and a clip of the first seconds after GO. Scripted players in the app's own screens, on a slowed
 * clock, so a machine with no graphics card draws every moment. A tool, not a check.
 *   bun scripts/live-race-sheets.ts <game …> [out=docs/live/races] [only=sheet|clip|tv]
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { raceTrack } from "../src/lib/live/games/race/field";
import { RACES } from "../src/lib/live/games/race/races";
import { openRace, openRaceTv, paceTo, slowClock, startRaceBench, startRaceTvBench, type RaceShot } from "./live-race-bench";
import { raceFixture } from "./live-race-kit";
import { CHROMIUM_PATHS } from "./theme-screens";

const args = process.argv.slice(2);
const arg = (name: string, or: string) => args.find((a) => a.startsWith(`${name}=`))?.slice(name.length + 1) ?? or;
const types = args.filter((a) => !a.includes("="));
const out = arg("out", "docs/live/races");
const only = arg("only", "");
mkdirSync(out, { recursive: true });
const NAMES: Record<string, string> = { hover: "Hover", downhill: "Downhill", vertigo: "Vertigo", swerve: "Swerve", slipstream: "Slipstream", racing: "Apex", ricochet: "Moon Climb", orbit: "Orbit" };
const SOLID = new Set(["downhill", "vertigo", "swerve", "slipstream", "racing"]);
/** Seats, this phone first: not the quickest, so there is somebody to chase. */
const WHO = { 2: [1, 0], 4: [1, 0, 2, 3], 8: [3, 0, 1, 2, 4, 5, 6, 7] } as const;
const arrive = (n: number) => Array.from({ length: n }, (_, i) => 1_200 + i * 30);
const until = (page: Page, cond: string, ms: number) => page.waitForFunction(cond, null, { timeout: ms, polling: 30 }).then(() => true, () => (console.log(`waited in vain for ${cond}`), false));
const pace = (page: Page, by: number) => page.evaluate((n) => (window as unknown as { __pace(n: number): void }).__pace(n), by);

const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
interface Cell {
  title: string;
  png: Buffer;
}
async function sheet(file: string, title: string, rows: Cell[][], width: number): Promise<void> {
  const page = await browser.newPage({ viewport: { width: 28 + rows[0]!.length * (width + 20), height: 900 } });
  const cell = (c: Cell) => `<figure><figcaption>${c.title}</figcaption><img width="${width}" src="data:image/jpeg;base64,${c.png.toString("base64")}"></figure>`;
  await page.setContent(`<style>body{margin:0;padding:24px;background:#10131c;color:#eef1fa;font:600 20px system-ui;width:max-content}h1{font-size:30px;margin:0 0 16px}div{display:flex;gap:20px;margin-bottom:24px}figure{margin:0}figcaption{margin-bottom:8px}img{display:block;border-radius:10px}</style><h1>${title}</h1>${rows.map((r) => `<div>${r.map(cell).join("")}</div>`).join("")}`);
  await page.waitForTimeout(400);
  writeFileSync(join(out, file), await page.screenshot({ fullPage: true, type: "jpeg", quality: 82 }));
  await page.close();
}
const shot = (page: Page) => page.screenshot({ type: "jpeg", quality: 92 });
/** A picture of a race that goes on: a solid game's takes seconds, so its clock all but stops while it is taken, or the next press would be late. */
async function shotOf(page: Page, by: number): Promise<Buffer> {
  await pace(page, 200);
  const png = await shot(page);
  await pace(page, by);
  return png;
}

/** When the racer on this phone is in the last stretch, and the middle of the race. */
function moments(type: string, run: number): { start: number; mid: number; last: number } {
  const { solo, seed, setup, runs } = raceFixture(type);
  const { course } = raceTrack(solo, { seed, level: setup.level, deal: setup.deal as number[] });
  const by = new Map(runs[run]!.map((e) => [e.t, e]));
  let s = course.init();
  let mid = 0, last = 0;
  while (!course.over(s) && s.tick < solo.runTicks) {
    s = course.step(s, by.get(s.tick + 1) ?? null);
    const share = course.far(s) / course.length;
    if (!mid && share >= 0.5) mid = s.tick;
    if (!last && share >= 7 / 8) last = s.tick;
  }
  return { start: solo.go + 330, mid, last };
}

async function sheets(type: string, origin: string): Promise<void> {
  // One page at a time, and slow enough that a thumb's press is never late: late, and a recorded run comes off its line.
  const slow = SOLID.has(type) ? 7 : 2;
  const open = (race: RaceShot, by = slow) => openRace(browser, origin, { arrive: arrive(race.who.length), ...race }, { w: 390, h: 844, scale: 2 }, slowClock(by));
  const at = moments(type, 1);
  const cells: Record<string, Cell> = {};
  {
    const { page, context, errors } = await open({ type, who: [...WHO[4]] });
    await until(page, `document.querySelector('[data-live-race]')?.dataset.liveRace === "count"`, 200_000);
    await page.waitForTimeout(500 * slow);
    cells["grid"] = { title: "4 players: the grid", png: await shotOf(page, slow) };
    for (const [name, tick, title] of [["start", at.start, "racing"], ["mid", at.mid + 12, "halfway"], ["last", at.last + 24, "the last stretch"]] as const) {
      await paceTo(page, "__race", tick, slow, slow, 1_500_000);
      cells[name] = { title: `4 players: ${title}`, png: await shotOf(page, slow) };
    }
    await until(page, `!!document.querySelector('.rcl-finish')`, 500_000);
    await page.waitForTimeout(900 * slow);
    cells["home"] = { title: "4 players: over the line", png: await shotOf(page, slow) };
    await until(page, `!!document.querySelector('[data-race-result="played"]')`, 900_000);
    await page.waitForTimeout(700 * slow);
    cells["result"] = { title: "4 players: the result", png: await shot(page) };
    if (errors.length) console.log(type, "page errors", errors.slice(0, 3));
    await context.close();
  }
  for (const n of [2, 8] as const) {
    const { page, context } = await open({ type, who: [...WHO[n]] });
    await until(page, `document.querySelector('[data-live-race]')?.dataset.liveRace === "count"`, 200_000);
    await page.waitForTimeout(500 * slow);
    if (n === 8) cells[`grid${n}`] = { title: `${n} players: the grid`, png: await shotOf(page, slow) };
    for (const [k, tick] of [at.start, at.start + 240].entries()) {
      await paceTo(page, "__race", tick, slow, slow, 600_000);
      cells[`race${n}${k}`] = { title: `${n} players: ${k ? "a little later" : "racing"}`, png: await shotOf(page, slow) };
    }
    await context.close();
    const end = await open({ type, who: [...WHO[n]], straight: true }, 1);
    await until(end.page, `!!document.querySelector('[data-race-result="played"]')`, 60_000);
    await end.page.waitForTimeout(700);
    cells[`result${n}`] = { title: `${n} players: the result`, png: await shot(end.page) };
    await end.context.close();
  }
  const row = (...names: string[]) => names.flatMap((n) => cells[n] ?? []);
  await sheet(`${type}.jpg`, `${NAMES[type]}, raced live`, [row("grid", "start", "mid", "last", "home", "result"), row("race20", "result2", "grid8", "race80", "race81", "result8")], 390);
}

/** The first seconds after GO, every moment of them drawn: frames as they come, each at its own time on the page's clock. */
async function clip(type: string, origin: string): Promise<void> {
  const by = SOLID.has(type) ? 20 : 6;
  const { solo } = raceFixture(type);
  const { page, context } = await openRace(browser, origin, { type, who: [...WHO[4]], arrive: arrive(4) }, { w: 390, h: 844, scale: 1 }, slowClock(2));
  await until(page, `document.querySelector('[data-live-race]')?.dataset.liveRace === "count"`, 200_000);
  await paceTo(page, "__race", Math.max(1, solo.go - 40), 2, 2, 120_000);
  await pace(page, by);
  const dir = mkdtempSync(join(tmpdir(), "race-clip-"));
  const t0 = await page.evaluate(() => performance.now());
  const list: { file: string; at: number }[] = [];
  for (let t = 0; t < 9_000; ) {
    const png = await page.screenshot({ type: "jpeg", quality: 90 });
    t = (await page.evaluate(() => performance.now())) - t0;
    const file = `f${String(list.length).padStart(5, "0")}.jpg`;
    writeFileSync(join(dir, file), png);
    list.push({ file, at: t });
  }
  writeFileSync(join(dir, "list.txt"), list.map((f, i) => `file '${f.file}'\nduration ${Math.max(0.001, ((list[i + 1]?.at ?? f.at + 33) - f.at) / 1000).toFixed(4)}`).join("\n"));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-i", join(dir, "list.txt"), "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-crf", "25", "-preset", "slow", "-movflags", "+faststart", join(out, `${type}.mp4`)]);
  rmSync(dir, { recursive: true });
  console.log(`${type}: ${list.length} frames in 9 s`);
  await context.close();
}

async function tv(type: string, origin: string): Promise<void> {
  const at = moments(type, 1);
  const cells: Cell[] = [];
  for (const n of [4, 16]) {
    const who = n === 4 ? [...WHO[4]] : Array.from({ length: 16 }, (_, i) => i);
    const live = await openRaceTv(browser, origin, { type, who }, undefined, slowClock(3));
    await paceTo(live.page, "__raceTv", at.start + 240, 3, 3, 400_000);
    cells.push({ title: `${n} players: the race`, png: await shot(live.page) });
    await live.context.close();
    const end = await openRaceTv(browser, origin, { type, who, straight: true });
    await until(end.page, `!!document.querySelector('[data-tv-race-result]')`, 60_000);
    await end.page.waitForTimeout(3_500);
    cells.push({ title: `${n} players: the result`, png: await shot(end.page) });
    await end.context.close();
  }
  await sheet(`${type}-tv.jpg`, `${NAMES[type]} on the room's TV`, [cells.slice(0, 2), cells.slice(2)], 960);
}

for (const type of types.length ? types : RACES.map((r) => r.type)) {
  const from = Date.now();
  if (only !== "tv") {
    const bench = await startRaceBench();
    if (only !== "clip") await sheets(type, bench.origin);
    if (only !== "sheet") await clip(type, bench.origin);
    await bench.close();
  }
  if (!only || only === "tv") {
    const bench = await startRaceTvBench();
    await tv(type, bench.origin);
    await bench.close();
  }
  console.log(`${type}: ${((Date.now() - from) / 1000).toFixed(0)} s`);
}
await browser.close();
process.exit(0);
