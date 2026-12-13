/**
 * Game screenshot audit, Dec 2026 (report only): every live arcade game at 390x844, DPR 2, Normal level, three frames:
 *   start  the stage 0.7 s after Ready;
 *   mid    the busiest frame (largest PNG: the most detail) sampled between 25 % and 85 % of the round;
 *   end    the last frame before the reveal appears (the run's end moment / payoff; the reveal itself is saved too).
 * Method as scripts/audit/audit-capture.ts (practice from /practice?game=<id> on the fixed intro example, Math.random
 * seeded, the skill-band bot's Near-perfect input log played through the dev-only hook src/lib/arcade/auditInput.ts);
 * a game with no bot gets scripted taps and swipes, and the report says so. A design tool, not a check.
 *
 *   bun scripts/audit-dec-2026/arcade-capture.ts [games…] [--url=<origin>] [--out=.shots/game-audit-dec-2026] [--jobs=3]
 *
 * Frames: <out>/arcade/<group>/<game>-{start,mid,end,reveal}.png; <out>/arcade-report.json.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Browser, Page } from "playwright";

import { ARCADE_GROUPS } from "../../src/lib/duel/arcadeGroups";
import { gameDisplayName } from "../../src/lib/duel/gameNames";
import { ACTIVE_PUZZLE_TYPES, puzzleDef } from "../../src/lib/duel/registry";
import type { PuzzleType } from "../../src/lib/duel/types";
import { auditBotLog, type AuditLog } from "../audit/botLog";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const CHROMIUM = process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium";
const OUT = opt("out") ?? ".shots/game-audit-dec-2026";
const JOBS = Number(opt("jobs") ?? 3);
const ORIGIN = (opt("url") ?? "http://127.0.0.1:5191").replace(/\/$/, "");
const W = 390;
const H = 844;
const REVEAL = "[data-reveal-score], [data-arcade-reveal]";

const SEED_RANDOM = `(() => {
  let s = 20261013 >>> 0;
  Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { localStorage.setItem("duelz-arrow-control", "arrows"); } catch { /* ignore */ }
})();`;

export function arcadeGroupOf(game: PuzzleType): string {
  return ARCADE_GROUPS.find((g) => g.games.includes(game))?.id ?? "other";
}

/** Every live arcade game: the ones in an arcade group (Minefield, Bonk, Tenfall and Pull! are puzzle-side). */
export const ARCADE_GAMES: PuzzleType[] = ACTIVE_PUZZLE_TYPES.filter((t) => ARCADE_GROUPS.some((g) => g.games.includes(t)));

function serverFnName(url: string): string {
  const id = url.split("/_serverFn/")[1]?.split("?")[0] ?? "";
  try {
    return Buffer.from(decodeURIComponent(id), "base64").toString("utf8");
  } catch {
    return id;
  }
}

function prng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAP_ONLY = new Set<string>(["hover", "flip", "ricochet", "skyline", "swing"]);
const SKIP_BUTTON = /help|sound|mute|music|quit|leave|back|give up|menu|settings|\?|close|play again/i;

async function scriptedInput(page: Page, rnd: () => number, game: string) {
  const arena =
    (await page.locator("[data-game-arena]").first().boundingBox().catch(() => null)) ??
    (await page.locator("[data-game-stage]").first().boundingBox().catch(() => null));
  if (!arena) return;
  const x = arena.x + arena.width * (0.12 + 0.76 * rnd());
  const y = arena.y + arena.height * (0.2 + 0.7 * rnd());
  if (TAP_ONLY.has(game)) {
    await page.mouse.click(x, y);
    await page.waitForTimeout(game === "hover" ? 230 + rnd() * 120 : 300 + rnd() * 500);
    return;
  }
  const r = rnd();
  if (r < 0.4) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.waitForTimeout(40);
    await page.mouse.up();
  } else if (r < 0.75) {
    const ang = rnd() < 0.45 ? -Math.PI / 2 + (rnd() - 0.5) * 1.2 : rnd() * Math.PI * 2;
    const len = 60 + rnd() * 140;
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let k = 1; k <= 6; k++) {
      await page.mouse.move(x + (Math.cos(ang) * len * k) / 6, y + (Math.sin(ang) * len * k) / 6);
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
  } else {
    const buttons = page.locator("[data-game-stage] button:visible");
    const n = await buttons.count().catch(() => 0);
    if (!n) return;
    const b = buttons.nth(Math.floor(rnd() * n));
    const label = `${(await b.getAttribute("aria-label").catch(() => "")) ?? ""} ${(await b.textContent().catch(() => "")) ?? ""}`;
    if (SKIP_BUTTON.test(label)) return;
    await b.click({ timeout: 800 }).catch(() => {});
  }
}

/** Apex: the one-thumb stick drawn at the bottom centre; push it up (throttle) and steer a little. */
async function racingInput(page: Page, rnd: () => number) {
  const box = await page.locator("[data-game-arena]").first().boundingBox();
  if (!box) return;
  const x = box.x + box.width / 2;
  const y = box.y + box.height * 0.88;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 50, { steps: 4 });
  for (let i = 0; i < 8; i++) {
    await page.mouse.move(x + (rnd() - 0.5) * 70, y - 50, { steps: 2 });
    await page.waitForTimeout(220);
  }
  await page.mouse.up();
}

const revealUp = async (page: Page) => (await page.locator(REVEAL).count().catch(() => 0)) > 0;

async function captureGame(browser: Browser, game: PuzzleType) {
  const group = arcadeGroupOf(game);
  const dir = join(OUT, "arcade", group);
  mkdirSync(dir, { recursive: true });
  const file = (phase: string) => join(dir, `${game}-${phase}.png`);
  const limitMs = puzzleDef(game).timeLimitMs ?? 60_000;
  const bot: AuditLog | null = await auditBotLog(game).catch(() => null);
  const entry: Record<string, unknown> = {
    name: gameDisplayName(game),
    group,
    input: bot ? `bot (${bot.level}, sim score ${bot.simScore})` : "scripted taps and swipes (no skill-band bot)",
    clockS: Math.round(limitMs / 1000),
  };
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  await context.addInitScript(SEED_RANDOM);
  if (bot)
    await context.addInitScript((log) => {
      (window as unknown as { __DUELZ_AUDIT_INPUT__?: unknown }).__DUELZ_AUDIT_INPUT__ = log;
    }, { events: bot.events, taps: bot.taps });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e.message ?? e).split("\n")[0]!));
  await page.route("**/_serverFn/**", async (route) => {
    const request = route.request();
    const name = serverFnName(request.url());
    const body = request.postData() ?? "";
    if (/practiceGenerate/.test(name))
      return route.continue({
        postData: body.replace(/("k":\["type","example"\],"v":\[\{"t":1,"s":"\w+"\},)\{"t":2,"s":3\}/, '$1{"t":2,"s":2}'),
      });
    return route.continue();
  });
  try {
    await page.goto(`${ORIGIN}/practice?game=${encodeURIComponent(game)}`, { waitUntil: "domcontentloaded", timeout: 120_000 });
    const ready = page.getByRole("button", { name: /^Ready/ }).first();
    await ready.waitFor({ timeout: 150_000 });
    await page.waitForTimeout(600);
    await ready.click();
    await page.locator("[data-game-stage]").first().waitFor({ timeout: 60_000 });
    const t0 = Date.now();
    await page.waitForTimeout(700);
    await page.screenshot({ path: file("start") });
    const rnd = prng([...game].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7));
    const play = async () => {
      if (bot) return page.waitForTimeout(250);
      if (game === "racing") return racingInput(page, rnd).catch(() => {});
      await scriptedInput(page, rnd, game).catch(() => {});
      await page.waitForTimeout(120 + rnd() * 200);
    };
    let best: { size: number; png: Buffer; at: number } | null = null;
    let lastSampleAt = 0;
    const ring: { png: Buffer; at: number }[] = [];
    const deadline = t0 + limitMs + 60_000;
    while (Date.now() < deadline && !(await revealUp(page))) {
      const el = Date.now() - t0;
      if (Date.now() - lastSampleAt > 650) {
        lastSampleAt = Date.now();
        const png = await page.screenshot().catch(() => null);
        if (png) {
          ring.push({ png, at: el });
          if (ring.length > 5) ring.shift();
          if (el >= limitMs * 0.25 && el <= limitMs * 0.85 && (!best || png.length > best.size)) best = { size: png.length, png, at: el };
        }
      }
      await play();
    }
    entry.runS = Math.round((Date.now() - t0) / 1000);
    if (best) {
      writeFileSync(file("mid"), best.png);
      entry.midAtS = Math.round(best.at / 1000);
    } else if (ring.length) {
      // The run ended before 25 % of the round: the busiest frame we have.
      const pick = [...ring].sort((a, b) => b.png.length - a.png.length)[0]!;
      writeFileSync(file("mid"), pick.png);
      entry.midAtS = Math.round(pick.at / 1000);
      entry.midNote = "run ended early; busiest frame sampled";
    }
    // The end moment: the frame about one second before the reveal appeared (ring frames are ~0.65 s apart).
    if (ring.length) {
      const pick = ring[Math.max(0, ring.length - 2)]!;
      writeFileSync(file("end"), pick.png);
      entry.endAtS = Math.round(pick.at / 1000);
    }
    await page.locator(REVEAL).first().waitFor({ timeout: 150_000 });
    await page.waitForTimeout(1800);
    await page.screenshot({ path: file("reveal") });
    entry.score = await page
      .locator("[data-reveal-score]")
      .first()
      .getAttribute("data-reveal-score", { timeout: 1000 })
      .catch(() => null);
  } catch (error) {
    entry.error = String((error as Error).message ?? error).split("\n")[0];
    await page.screenshot({ path: file("error") }).catch(() => {});
  } finally {
    if (errors.length) entry.pageErrors = [...new Set(errors)].slice(0, 5);
    await context.close();
  }
  return entry;
}

async function main() {
  if (!existsSync(CHROMIUM)) throw new Error(`no Chromium at ${CHROMIUM}`);
  const named = args.filter((a) => !a.startsWith("--")) as PuzzleType[];
  const games = named.length ? named : ARCADE_GAMES;
  mkdirSync(OUT, { recursive: true });
  const reportPath = join(OUT, "arcade-report.json");
  const report: Record<string, unknown> = existsSync(reportPath) ? JSON.parse(readFileSync(reportPath, "utf8")) : {};
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ executablePath: CHROMIUM });
  const queue = [...games];
  const worker = async () => {
    for (let game = queue.shift(); game; game = queue.shift()) {
      const t = Date.now();
      const entry = await captureGame(browser, game);
      entry.seconds = Math.round((Date.now() - t) / 1000);
      report[game] = entry;
      writeFileSync(reportPath, JSON.stringify(report, null, 1));
      console.log(`${game}: ${JSON.stringify(entry)}`);
    }
  };
  try {
    await Promise.all(Array.from({ length: JOBS }, worker));
  } finally {
    await browser.close();
  }
}

if (import.meta.main) await main();
