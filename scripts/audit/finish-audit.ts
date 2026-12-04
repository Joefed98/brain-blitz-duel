/**
 * Stage 12's arcade finish audit (4 Dec 2026; docs/stage12-game-identity/audit-arcade.md). A design tool, not a check.
 * Plays each arcade game in practice on its fixed intro example, twice:
 *
 *   bot    a skill-band bot's log at the Near-perfect level (scripts/audit/botLog.ts through the dev-only hook
 *          src/lib/arcade/auditInput.ts), played to the end;
 *   weak   the same bot at the Weak level, the run that fails or falls short early.
 *
 * Each run is recorded as a video (390×844, dark), and the report keeps: when the reveal appeared, the seconds left on
 * the frame's timer when the run ended, the named sound cues fired in the last 4 s before the reveal and the first 4 s
 * of it ("duelz-sound" events), the reveal's text and stored score. Frames and clips are then cut from the videos with
 * ffmpeg (scripts/audit/finish-frames.ts). The reveal's opening beat is allowed (`__DUELZ_ALLOW_REVEAL_BEAT__`), so the
 * reveal plays as a player sees it.
 *
 *   bun scripts/audit/finish-audit.ts [games…] [--out=.shots/finish-audit] [--url=http://127.0.0.1:5191] [--jobs=2]
 *       [--modes=bot,weak] [--size=390x844] [--theme=dark|light]
 *
 * It needs a dev server started with scripts/audit/vite.audit.config.ts (see that file).
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Browser, Page } from "playwright";

import { ARCADE_GROUPS } from "../../src/lib/duel/arcadeGroups";
import { RETIRED_TYPES } from "../../src/lib/duel/catalogue";
import { puzzleDef } from "../../src/lib/duel/registry";
import type { PuzzleType } from "../../src/lib/duel/types";
import type { SkillLevel } from "../arcade-skill-bands/human";
import { LIVE_BANDS } from "../../src/lib/arcade/liveBands";
import { minigolfGameFor } from "../../src/lib/arcade/minigolf";
import { minigolfCourseOf } from "../../src/lib/duel/minigolf";
import { orbitStartForPuzzle } from "../../src/lib/arcade/orbitRev3";
import { GAMES } from "../arcade-skill-bands/games";
import { Human } from "../arcade-skill-bands/human";
import { exampleFor } from "../shots/examples";
import { auditBotLog, type AuditLog } from "./botLog";

/**
 * Orbit's and Crazy Golf's intro examples are not bank seeds, so the bands tool's seed → game map (botLog.ts) builds
 * a different course for them; here they play the course the stage deals (the example's planets, its pars).
 */
async function finishBotLog(type: string, level: SkillLevel): Promise<AuditLog | null> {
  if (type !== "orbit" && type !== "minigolf") return auditBotLog(type, level);
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const spec: any = GAMES.find((g) => g.type === type);
  const bot = (await import(new URL(`../arcade-skill-bands/bots/${type}.ts`, import.meta.url).href)).bot;
  const puzzle: any = exampleFor(type as PuzzleType);
  const seed = Number(puzzle.seed);
  const field = (LIVE_BANDS as any)[type]?.field;
  const rev = field && typeof puzzle[field] === "number" ? puzzle[field] : null;
  const game: any = type === "orbit" ? { ...spec.gameFor(rev, spec.seedFor(0)), init: orbitStartForPuzzle(puzzle)! } : minigolfGameFor(puzzle.pars, rev, minigolfCourseOf(puzzle));
  const out = bot({ game, seed, rev, human: new Human(type, seed, level), fixes: true });
  let state = game.init(seed);
  const byTick = new Map((out.events ?? []).map((e: any) => [e.t, e]));
  while (!game.isOver(state) && state.tick < game.runTicks) state = game.step(state, byTick.get(state.tick + 1) ?? null);
  return { events: out.events, taps: out.taps, simScore: game.score(state), level };
  /* eslint-enable @typescript-eslint/no-explicit-any */
}

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = opt("out") ?? ".shots/finish-audit";
const ORIGIN = (opt("url") ?? "http://127.0.0.1:5191").replace(/\/$/, "");
const JOBS = Number(opt("jobs") ?? 2);
const MODES = (opt("modes") ?? "bot,weak").split(",") as ("bot" | "weak")[];
const [W, H] = (opt("size") ?? "390x844").split("x").map(Number) as [number, number];
/** --theme=light: the app's light appearance (localStorage "duelz-appearance:v1", read by APPEARANCE_BOOT). */
const THEME = opt("theme") === "light" ? "light" : "dark";
const REVEAL = "[data-reveal-score], [data-arcade-reveal]";

const ALL = ARCADE_GROUPS.flatMap((g) => g.games.filter((t) => !RETIRED_TYPES.has(t as PuzzleType))) as PuzzleType[];

const INIT = `(() => {
  let s = 20261013 >>> 0;
  Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.__DUELZ_ALLOW_REVEAL_BEAT__ = true;
  window.__cues = [];
  window.addEventListener("duelz-sound", (e) => { try { window.__cues.push({ cue: e.detail && e.detail.cue, t: Math.round(performance.now()) }); } catch {} });
})();`;

function serverFnName(url: string): string {
  const id = url.split("/_serverFn/")[1]?.split("?")[0] ?? "";
  try {
    return Buffer.from(decodeURIComponent(id), "base64").toString("utf8");
  } catch {
    return id;
  }
}

async function secondsLeft(page: Page): Promise<number | null> {
  const label = await page
    .locator("[aria-label$='seconds remaining']")
    .first()
    .getAttribute("aria-label", { timeout: 300 })
    .catch(() => null);
  const n = label ? parseInt(label, 10) : NaN;
  return Number.isFinite(n) ? n : null;
}

async function revealText(page: Page): Promise<string[]> {
  return page
    .evaluate((sel) => {
      const el = document.querySelector("[data-arcade-reveal]") ?? document.querySelector(".answer-reveal-content") ?? document.querySelector(sel);
      const root = el?.closest("[data-skin]") ?? el?.parentElement ?? el;
      return ((root as HTMLElement | null)?.innerText ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
    }, REVEAL)
    .catch(() => []);
}

async function play(browser: Browser, game: PuzzleType, mode: "bot" | "weak") {
  const level: SkillLevel = mode === "bot" ? "near" : "weak";
  const log = await finishBotLog(game, level).catch(() => null);
  const dir = join(OUT, game);
  mkdirSync(dir, { recursive: true });
  const entry: Record<string, unknown> = { level, simScore: log?.simScore ?? null, bot: Boolean(log) };
  const contextStart = Date.now();
  const context = await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: 1,
    colorScheme: THEME,
    recordVideo: { dir, size: { width: W, height: H } },
  });
  await context.addInitScript(INIT);
  if (THEME === "light") await context.addInitScript(() => localStorage.setItem("duelz-appearance:v1", "light"));
  if (log) {
    await context.addInitScript((l) => {
      (window as unknown as { __DUELZ_AUDIT_INPUT__?: unknown }).__DUELZ_AUDIT_INPUT__ = l;
    }, { events: log.events, taps: log.taps });
  }
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e.message ?? e).split("\n")[0]!));
  await page.route("**/_serverFn/**", async (route) => {
    const request = route.request();
    const body = request.postData() ?? "";
    if (/practiceGenerate/.test(serverFnName(request.url())))
      return route.continue({ postData: body.replace(/("k":\["type","example"\],"v":\[\{"t":1,"s":"\w+"\},)\{"t":2,"s":3\}/, '$1{"t":2,"s":2}') });
    return route.continue();
  });
  // Every sound the page plays, by slot name: playSound and ensureLoop log to window.__cues (dev server source only).
  await page.route(/\/src\/lib\/sound\.ts(\?.*)?$/, async (route) => {
    const response = await route.fetch();
    const text = (await response.text())
      .replace(/(export function playSound\(cue[^)]*\)\s*\{)/, "$1 try { window.__cues.push({ cue: String(cue), t: Math.round(performance.now()) }); } catch {}")
      .replace(/(export function ensureLoop\(id[^)]*\)\s*\{)/, "$1 try { window.__cues.push({ cue: 'loop:' + String(id), t: Math.round(performance.now()) }); } catch {}");
    return route.fulfill({ response, body: text });
  });
  const limit = puzzleDef(game).timeLimitMs ?? 60_000;
  let videoPath: string | null = null;
  try {
    await page.goto(`${ORIGIN}/practice?game=${game}`, { waitUntil: "domcontentloaded", timeout: 180_000 });
    await page.getByRole("button", { name: /^Ready/ }).first().waitFor({ timeout: 180_000 });
    await page.waitForTimeout(1500);
    await page.getByRole("button", { name: /^Ready/ }).first().click();
    await page.locator("[data-game-stage]").first().waitFor({ timeout: 30_000 });
    const playStart = Date.now();
    entry.playStartS = (playStart - contextStart) / 1000;
    let lastLeft: number | null = null;
    const deadline = playStart + limit + 60_000;
    while (Date.now() < deadline) {
      if ((await page.locator(REVEAL).count().catch(() => 0)) > 0) break;
      const left = await secondsLeft(page);
      if (left !== null) lastLeft = left;
      await page.waitForTimeout(200);
    }
    const revealWall = Date.now();
    const revealPerf = await page.evaluate(() => Math.round(performance.now()));
    entry.revealAtS = (revealWall - contextStart) / 1000;
    entry.playedS = Math.round((revealWall - playStart) / 100) / 10;
    entry.lastSecondsLeft = lastLeft;
    entry.endedEarly = lastLeft !== null && lastLeft > 3;
    await page.waitForTimeout(1800);
    await page.screenshot({ path: join(dir, `${mode}-reveal.png`) });
    await page.waitForTimeout(3500);
    await page.screenshot({ path: join(dir, `${mode}-reveal-late.png`) });
    entry.revealText = await revealText(page);
    entry.score = await page.locator("[data-reveal-score]").first().getAttribute("data-reveal-score", { timeout: 1000 }).catch(() => null);
    const cues = (await page.evaluate(() => (window as unknown as { __cues: { cue: string; t: number }[] }).__cues)) ?? [];
    entry.endCues = cues.filter((c) => c.t >= revealPerf - 4000 && c.t <= revealPerf).map((c) => `${c.cue} @${((c.t - revealPerf) / 1000).toFixed(1)}`);
    entry.revealCues = cues.filter((c) => c.t > revealPerf).map((c) => `${c.cue} @+${((c.t - revealPerf) / 1000).toFixed(1)}`);
    entry.runCues = [...new Set(cues.filter((c) => c.t < revealPerf - 4000).map((c) => c.cue))];
  } catch (error) {
    entry.error = String((error as Error).message ?? error).split("\n")[0];
    await page.screenshot({ path: join(dir, `${mode}-error.png`) }).catch(() => {});
  } finally {
    const video = page.video();
    await context.close();
    if (video) {
      videoPath = join(dir, `${mode}.webm`);
      try {
        renameSync(await video.path(), videoPath);
      } catch {
        videoPath = null;
      }
    }
  }
  entry.video = videoPath;
  if (errors.length) entry.pageErrors = [...new Set(errors)].slice(0, 5);
  return entry;
}

async function main() {
  const named = args.filter((a) => !a.startsWith("--")) as PuzzleType[];
  const games = named.length ? named : ALL;
  mkdirSync(OUT, { recursive: true });
  const reportPath = join(OUT, "report.json");
  const report: Record<string, Record<string, unknown>> = existsSync(reportPath) ? JSON.parse(readFileSync(reportPath, "utf8")) : {};
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });
  const queue = games.flatMap((g) => MODES.map((m) => [g, m] as const));
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const [game, mode] = job;
      const t = Date.now();
      const entry = await play(browser, game, mode);
      entry.seconds = Math.round((Date.now() - t) / 1000);
      (report[game] ??= {})[mode] = entry;
      writeFileSync(reportPath, JSON.stringify(report, null, 1));
      console.log(`${game} ${mode}: score ${entry.score} sim ${entry.simScore} played ${entry.playedS}s left ${entry.lastSecondsLeft}${entry.error ? ` ERROR ${entry.error}` : ""}`);
    }
  };
  try {
    await Promise.all(Array.from({ length: JOBS }, worker));
  } finally {
    await browser.close();
  }
}

if (import.meta.main) await main();
