/**
 * Overcharge on the header's round line: review shots (Joe, 4 Dec 2026; a design tool, not a check). Breaker's live round, the
 * header and the top of the world, before, during and just after the 8 s window, driven through lane C's own `overchargeFrame`
 * (as the arcade observer drives it) with the page's clock frozen so each still is that moment:
 *
 *  - a room's arcade round with 2 and 16 players (the safe-area harness, the strip fed through `setRaceStripFeed` as the room's
 *    live feed sets it; the racers move during the window, so the places change only when it ends);
 *  - Practice (the dev server's practice round of Breaker; no strip);
 *
 * at each size and theme. Frames: <scene>-<w>x<h>-<theme>-<1-before|2-during|3-after>.png; "after" is 200 ms into the dots' glide.
 *
 *   bun scripts/shots/oc-header-shots.ts [--out=<dir>] [--sizes=375x667,390x844] [--themes=dark,light] [--crop=220]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { chromium, type Browser, type Page } from "playwright";

import { freezeClock } from "../browser-load";
import { chromiumPath, puzzleFor } from "../arcade-viewport-lib";
import { DEVICE_INIT } from "../device-emulation";
import { startSafeAreaServer } from "../safe-area-server";
import { practiceGameUrl } from "../practice-side-lib";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = arg("out") ?? ".shots/oc-header";
const SIZES = (arg("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const THEMES = (arg("themes") ?? "dark,light").split(",");
const CROP = Number(arg("crop") ?? 220);
const GAME = "breaker";
const ROUNDS = 6;
mkdirSync(OUT, { recursive: true });

const iso = (ms: number) => new Date(ms).toISOString();
const NAMES = ["Me", "Jo", "Sam", "Bea", "Ali", "Kit", "Ray", "Viv", "Ned", "Ola", "Pip", "Raf", "Sia", "Tam", "Uma", "Zed"];
function room(n: number, puzzle: unknown) {
  const now = Date.now();
  const player = (slot: number) => ({
    id: `p${slot}`, duel_id: "d", player_slot: slot, display_name: NAMES[slot - 1], user_id: `u${slot}`, ready_round: 2, intro_ready_round: 2,
    muted_by_host: false, last_reaction_at: null, last_seen_at: iso(now), status: "active", joined_at: iso(now - 60_000), colour: slot - 1,
  });
  return {
    duel: {
      id: "d", room_code: "SAFE", status: "in_progress", selected_categories: [], tournament_history: [], disbanded_at: null, host_user_id: "u1",
      max_players: 16, round_count: ROUNDS, round_order: Array(ROUNDS).fill(GAME), no_maths: false, puzzles_public: Array(ROUNDS).fill(puzzle),
      current_round: 2, phase: "intro", phase_started_at: iso(now + 500), round_started_at: iso(now + 500), next_duel_id: null, created_at: iso(now - 60_000),
    },
    players: Array.from({ length: n }, (_, i) => player(i + 1)),
    results: [],
  };
}
const COLOURS = ["#E2C07A", "#4FA3FF", "#FF7A59", "#9A7BFF", "#3DD68C", "#FF5C93", "#36E2F5", "#F2C75C", "#8E80FF", "#4CC24A", "#FF9F43", "#C77DFF", "#00C2A8", "#FF6B6B", "#A0E426", "#6C8CFF"];
const racers = (n: number, after: boolean) =>
  Array.from({ length: n }, (_, i) => ({ id: String(i + 1), colour: COLOURS[i], me: i === 0, progress: after ? 0.78 - (((i + 5) * 7) % n) * (0.5 / n) : 0.25 + (i * 0.45) / n }));

async function theme(page: Page, t: string) {
  if (t === "light") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
}
async function feed(page: Page, r: unknown) {
  await page.evaluate(async (x) => {
    const mod = (await import(/* @vite-ignore */ "/src/lib/gameFrame/raceStripFeed.ts")) as { setRaceStripFeed: (f: unknown) => void };
    mod.setRaceStripFeed(x ? { racers: x } : null);
  }, r);
  await page.waitForTimeout(250);
}
async function oc(page: Page, tick: number) {
  await page.evaluate(async (t) => {
    const mod = (await import(/* @vite-ignore */ "/src/lib/feel/overcharge.ts")) as { overchargeFrame: (g: string, s: object, over: boolean) => void };
    mod.overchargeFrame("breaker", { tick: t, oc: { from: 900, to: 1380 } }, false);
  }, tick);
}
async function shoot(page: Page, name: string, w: number) {
  await page.screenshot({ path: join(OUT, `${name}.png`), clip: { x: 0, y: 0, width: w, height: CROP } });
  console.log(`  ${name}.png`);
}
/** The text during the window: its size, whether it fits on one line, and that it overlaps nothing (the name, the score,
 *  the timer's bar, the board) and stays inside the 52 px header. */
const measures: object[] = [];
async function measure(page: Page) {
  return page.evaluate(() => {
    const r = (sel: string) => document.querySelector(sel)?.getBoundingClientRect() ?? null;
    const el = document.querySelector("[data-line-overcharge]") as HTMLElement | null;
    if (!el) return { missing: true };
    const t = el.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(el);
    const ink = range.getBoundingClientRect();
    const header = r("[data-game-frame-header]");
    const name = r("[data-frame-name]") ?? r(".game-frame-label-text");
    const score = r("[data-game-frame-header] [data-frame-score]");
    const bar = r("[data-game-frame-header] .game-timer-bar");
    const board = r("[data-arena-slot]");
    const apart = (a: DOMRect | null) => !a || ink.right <= a.left || ink.left >= a.right || ink.bottom <= a.top || ink.top >= a.bottom;
    return {
      text: el.textContent,
      fontPx: parseFloat(getComputedStyle(el).fontSize),
      oneLine: el.scrollWidth <= el.clientWidth + 0.5 && ink.height <= t.height + 0.5,
      headerH: header?.height,
      insideHeader: !!header && ink.top >= header.top && ink.bottom <= header.bottom,
      clearOfName: apart(name), clearOfScore: apart(score), clearOfBar: apart(bar), clearOfBoard: !board || ink.bottom <= board.top,
      centredIn: { slotMid: Math.round((t.left + t.right) / 2), textMid: Math.round((ink.left + ink.right) / 2) },
    };
  });
}

/** Before (the window idle), during (5 s left) and 200 ms into the return glide. */
async function sequence(page: Page, base: string, w: number, n: number) {
  if (n) await feed(page, racers(n, false));
  await oc(page, 600);
  await page.waitForTimeout(300);
  await shoot(page, `${base}-1-before`, w);
  await oc(page, 1080);
  if (n) await feed(page, racers(n, true));
  await page.waitForTimeout(300);
  await shoot(page, `${base}-2-during`, w);
  measures.push({ shot: base, ...(await measure(page)) });
  await oc(page, 1400);
  await page.waitForTimeout(200);
  await shoot(page, `${base}-3-after`, w);
}

async function openRoom(browser: Browser, origin: string, w: number, h: number, n: number): Promise<Page> {
  const puzzle = puzzleFor(GAME);
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await context.addInitScript(DEVICE_INIT);
  const page = await context.newPage();
  await page.addInitScript(
    (r) => {
      (window as unknown as Record<string, unknown>)["__harness"] = { puzzles: r.puzzles, verdict: { isCorrect: false, score: 40 }, latencyMs: 50, submissions: [], verdictAt: null, room: r.room };
      try {
        localStorage.setItem("duelz_onboarding_seen", "1");
      } catch {
        /* the harness works without it */
      }
    },
    { puzzles: { [GAME]: puzzle }, room: room(n, puzzle) },
  );
  await page.clock.install();
  await page.goto(`${origin}/safe-area.html?mode=room`, { timeout: 180_000 });
  await page.waitForSelector(".round-intro", { timeout: 120_000 });
  await page.evaluate(() =>
    (window as unknown as { __harness: { update: (f: (r: { duel: Record<string, unknown> }) => void) => void } }).__harness.update((r) => {
      const at = new Date(Date.now() + 300).toISOString();
      r.duel["phase"] = "puzzle";
      r.duel["phase_started_at"] = at;
      r.duel["round_started_at"] = at;
    }),
  );
  await page.waitForSelector("[data-arcade-play] [data-game-stage]", { timeout: 60_000 });
  await freezeClock(page);
  await page.clock.runFor(200);
  await page.waitForTimeout(300);
  return page;
}

async function openPractice(browser: Browser, origin: string, w: number, h: number): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await context.addInitScript(DEVICE_INIT);
  await context.addInitScript(`try { localStorage.setItem("duelz_onboarding_seen", "1"); } catch {}`);
  const page = await context.newPage();
  await page.clock.install();
  await page.goto(practiceGameUrl(origin, GAME), { waitUntil: "domcontentloaded", timeout: 180_000 });
  const ready = page.getByRole("button", { name: /^Ready/ }).first();
  await ready.waitFor({ timeout: 180_000 });
  await ready.click();
  await page.clock.runFor(5000);
  await page.waitForSelector("[data-arcade-play] [data-game-stage]", { timeout: 60_000 });
  await freezeClock(page);
  await page.waitForTimeout(400);
  return page;
}

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-oc-header", buildId: "oc-header" });
const PORT = 5277;
const dev = spawn("npx", ["vite", "dev", "--port", String(PORT), "--host", "127.0.0.1", "--strictPort"], { stdio: "ignore", detached: true });
const devOrigin = `http://127.0.0.1:${PORT}`;
const browser = await chromium.launch({ executablePath: chromiumPath() });
try {
  for (const [w, h] of SIZES)
    for (const t of THEMES) {
      for (const n of [2, 16]) {
        const page = await openRoom(browser, server.origin, w, h, n);
        await theme(page, t);
        await sequence(page, `room${n}-${w}x${h}-${t}`, w, n);
        await page.context().close();
      }
      const page = await openPractice(browser, devOrigin, w, h);
      await theme(page, t);
      await sequence(page, `practice-${w}x${h}-${t}`, w, 0);
      await page.context().close();
    }
  writeFileSync(join(OUT, "measures.json"), JSON.stringify(measures, null, 1));
  for (const m of measures) console.log(JSON.stringify(m));
} finally {
  await browser.close();
  await server.close();
  try {
    process.kill(-dev.pid!);
  } catch {
    /* already gone */
  }
}
process.exit(0);
