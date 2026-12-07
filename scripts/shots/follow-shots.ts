/**
 * Review shots for stage 3 PR 8 (Follow in rooms): a room's live Breaker round on the safe-area harness after this device's
 * answer is stored, at 375×667 and 390×844, dark and light (a game screen, so it stays dark in the light theme): the live
 * standings with the line about watching, then Sam's screen followed (the bar, the screen rebuilt from a stored Breaker run's
 * inputs, the switch row), and the same in a rated game's hidden finish (the last frame held, dimmed). The harness opens no
 * live channel, so the page's Follow opener is a stand-in (`__DUELZ_LIVE_OPENER__`, never read in a production build) that
 * hands over the run's log in chunks, as the followed phone would; the live scores are put into the live-seats store.
 * One contact sheet each to screenshots/follow-dec-2026/ (or --out=<dir>).
 *
 *   bun scripts/shots/follow-shots.ts [--out=<dir>]
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright";

import { decodeInputEvents } from "../../src/lib/arcade/engine";
import { followChunks } from "../../src/lib/live/follow/wire";
import { parseRun } from "../../src/lib/replay/steppers";
import { chromiumPath } from "../arcade-viewport-lib";
import { DEVICE_INIT } from "../device-emulation";
import { startSafeAreaServer } from "../safe-area-server";

const args = process.argv.slice(2);
const OUT = args.find((a) => a.startsWith("--out="))?.slice(6) ?? "screenshots/follow-dec-2026";
const SIZES = [[375, 667], [390, 844]] as const;
const THEMES = ["dark", "light"] as const;
const NAMES = ["Me", "Ali", "Sam", "Kit", "Jo"];

// A stored Breaker run (scripts/fixtures/replay-runs.json): its puzzle is the room's, its inputs Sam's, 40 s in.
const RUN = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: { type: string; puzzle: unknown; answer: string; score: number }[] }).runs
  .filter((r) => r.type === "breaker")
  .sort((a, b) => b.score - a.score)[0]!;
const AT_TICK = 40 * 60;
const CHUNKS = followChunks("3", { tick: AT_TICK, events: decodeInputEvents(parseRun(RUN.answer).inputField).filter((e) => e.t <= AT_TICK) }, 0, Date.now());

const iso = (ms: number) => new Date(ms).toISOString();
function room(type: string, puzzle: unknown) {
  const now = Date.now();
  const player = (slot: number) => ({
    id: `p${slot}`, duel_id: "d0000000-0000-4000-8000-000000000001", player_slot: slot, display_name: NAMES[slot - 1], user_id: `u${slot}`, ready_round: 2,
    intro_ready_round: 2, muted_by_host: false, last_reaction_at: null, last_seen_at: iso(now), status: "active", joined_at: iso(now - 60_000),
    // Me and Ali have finished round 2; Sam, Kit and Jo still play.
    submitted_round: slot <= 2 ? 2 : 1,
  });
  return {
    duel: {
      id: "d0000000-0000-4000-8000-000000000001", room_code: "SAFE", status: "in_progress", selected_categories: [], tournament_history: [], disbanded_at: null,
      host_user_id: "u1", max_players: 10, round_count: 6, round_order: Array(6).fill(type), no_maths: false,
      puzzles_public: Array(6).fill(puzzle), current_round: 2, phase: "puzzle", phase_started_at: iso(now - 30_000),
      round_started_at: iso(now - 30_000), next_duel_id: null, created_at: iso(now - 60_000),
    },
    players: [1, 2, 3, 4, 5].map(player),
    // Round 1's stored scores, so the header shows a real room total (it counts rounds up to the last one fully over).
    results: [
      ...[104, 131, 92, 140, 77].map((score, i) => ({ id: `q${i + 1}`, duel_id: "d0000000-0000-4000-8000-000000000001", player_slot: i + 1, round_number: 1, answer: "", is_correct: true, ms_remaining: 15_000, reaction_avg_ms: null, correct_count: null, errors: null, extra: null, score, submitted_at: iso(now - 120_000) })),
      { id: "r1", duel_id: "d0000000-0000-4000-8000-000000000001", player_slot: 1, round_number: 2, answer: "", is_correct: true, ms_remaining: 20_000, reaction_avg_ms: null, correct_count: null, errors: null, extra: null, score: 118, submitted_at: iso(now - 2_000) },
    ],
  };
}


async function shot(browser: Browser, origin: string, w: number, h: number, theme: string, mode: "standings" | "follow" | "hidden"): Promise<Buffer> {
  const puzzle = RUN.puzzle;
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await context.addInitScript(DEVICE_INIT);
  if (theme === "light") await context.addInitScript(`try { localStorage.setItem("duelz-appearance:v1", "light"); } catch {} document.addEventListener("DOMContentLoaded", () => document.documentElement.setAttribute("data-theme", "light"));`);
  const page: Page = await context.newPage();
  await page.addInitScript(
    (r) => {
      (window as unknown as Record<string, unknown>)["__harness"] = { puzzles: r.puzzles, verdict: { isCorrect: true, score: 118 }, latencyMs: 50, submissions: [], verdictAt: null, room: r.room };
      // The Follow stand-in: a channel that hands over Sam's log, as Sam's phone would on its Follow topic.
      (window as unknown as Record<string, unknown>)["__DUELZ_LIVE_OPENER__"] = {
        open() {
          let deliver: ((m: { payload: unknown }) => void) | null = null;
          const ch = {
            on(_t: string, _f: unknown, cb: (m: { payload: unknown }) => void) {
              deliver = cb;
              return ch;
            },
            subscribe(cb?: (s: string) => void) {
              setTimeout(() => {
                cb?.("SUBSCRIBED");
                for (const payload of r.chunks) deliver?.({ payload });
              }, 50);
              return ch;
            },
            send: async () => "ok",
          };
          return ch;
        },
        close() {},
      };
      try {
        localStorage.setItem("duelz_onboarding_seen", "1");
      } catch {
        /* the harness works without it */
      }
    },
    { puzzles: { breaker: puzzle }, room: room("breaker", puzzle), chunks: CHUNKS },
  );
  await page.goto(`${origin}/safe-area.html?mode=room`, { timeout: 180_000 });
  await page.waitForSelector("[data-live-standings]", { timeout: 120_000 });
  await page.evaluate(async (hidden) => {
    const store = (await import(/* @vite-ignore */ "/src/lib/live/liveSeats.ts")) as {
      setLiveSeats: (s: unknown) => void;
      subscribeLiveSeats: (fn: () => void) => () => void;
    };
    const mine = hidden ? { readings: [], hidden: true } : { readings: [{ key: "3", sc: 104 }, { key: "4", sc: 87 }, { key: "5", sc: 62 }], hidden: false };
    // One holder: the race feed's own (empty) readings are put back to this page's.
    const w = window as unknown as { __seats: unknown };
    w.__seats = mine;
    store.subscribeLiveSeats(() => store.setLiveSeats(w.__seats));
    store.setLiveSeats(mine);
  }, false);
  if (mode !== "standings") {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.click("[data-live-follow='3']");
    await page.waitForSelector("[data-follow-view]", { timeout: 60_000 });
    if (errors.length) throw new Error(`page errors: ${errors.join(" | ")}`);
    await page.waitForFunction(() => !document.querySelector("[data-follow-waiting]"), undefined, { timeout: 30_000 });
    await page.waitForTimeout(2500);
    if (mode === "hidden") {
      await page.evaluate(async () => {
        const store = (await import(/* @vite-ignore */ "/src/lib/live/liveSeats.ts")) as { setLiveSeats: (s: unknown) => void };
        const quiet = { readings: [], hidden: true };
        (window as unknown as { __seats: unknown }).__seats = quiet;
        store.setLiveSeats(quiet);
      });
      await page.waitForSelector("[data-follow-hidden]", { timeout: 20_000 });
    }
  }
  await page.waitForTimeout(700);
  const png = await page.screenshot();
  await context.close();
  return png;
}

async function sheet(frames: { label: string; png: Buffer }[], file: string): Promise<void> {
  const imgs = await Promise.all(frames.map((f) => loadImage(f.png)));
  const gap = 24;
  const label = 44;
  const scale = 0.5;
  const W = imgs.reduce((s, i) => s + i.width * scale + gap, gap);
  const H = Math.max(...imgs.map((i) => i.height * scale)) + label + gap;
  const c = createCanvas(Math.round(W), Math.round(H));
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#04060C";
  ctx.fillRect(0, 0, c.width, c.height);
  let x = gap;
  imgs.forEach((img, i) => {
    ctx.fillStyle = "#EEF2FF";
    ctx.font = "600 22px sans-serif";
    ctx.fillText(frames[i]!.label, x, 30);
    ctx.drawImage(img, x, label, img.width * scale, img.height * scale);
    x += img.width * scale + gap;
  });
  writeFileSync(file, c.toBuffer("image/jpeg", 88));
}

mkdirSync(OUT, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-follow-shots", buildId: "follow-shots" });
const browser = await chromium.launch({ executablePath: chromiumPath() });
try {
  for (const mode of ["standings", "follow", "hidden"] as const) {
    const frames: { label: string; png: Buffer }[] = [];
    for (const [w, h] of SIZES) for (const theme of THEMES) frames.push({ label: `${w}×${h} ${theme}`, png: await shot(browser, server.origin, w, h, theme, mode) });
    await sheet(frames, `${OUT}/breaker-${mode}.jpg`);
    console.log(`  breaker-${mode}: ${frames.length} frames`);
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
