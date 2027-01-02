/**
 * event-ticker-frames-check (25 Dec 2026): the in-game event ticker leaves frame times where they are (docs/live/ticker.md).
 *
 * Three busy games (Breaker on canvas, Moon Climb's scrolling world, Flightpath in 3D) in a room of 16, a player finishing every half
 * second, more than any real round: once with the ticker and once with it off, turn about. For each, the work done inside the
 * game's animation frames, median and slowest twentieth. The quietest of each pair of runs is compared, so a busy machine doesn't
 * decide it.
 *
 *   bun scripts/event-ticker-frames-check.ts [game…] [--part=k/3]
 */
import { existsSync } from "node:fs";
import { chromium } from "playwright";

import { sixteen } from "./event-ticker-lib";
import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, openThemeScreen, partOf } from "./theme-screens";
import type { PuzzleType } from "../src/lib/duel/types";

const argv = process.argv.slice(2);
const given = argv.find((a) => a.startsWith("--origin="))?.slice(9);
const named = argv.filter((a) => !a.startsWith("--")) as PuzzleType[];
const GAMES = named.length ? named : partOf<PuzzleType>(["breaker", "ricochet", "bullseye"], argv);
const FINISHES = 9;

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const server = given ? { origin: given, close: async () => undefined } : await startSafeAreaServer({ cacheDir: `node_modules/.vite-event-ticker-frames-${GAMES[0]}`, buildId: "event-ticker-frames-check" });
const browser = await chromium.launch({ executablePath: CHROMIUM });

interface Took { mid: number; slow: number; busy: number; lines: number }
async function measure(type: PuzzleType, on: boolean): Promise<Took> {
  const { page, context } = await openThemeScreen(browser, server.origin, { name: type, mode: "room", plain: true, room: sixteen(type), globals: { __DUELZ_EVENT_TICKER__: on }, waitMs: 200 }, { name: "375x667", w: 375, h: 667 }, async (c) => {
    await c.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window);
      const w = window as unknown as { __work: number[] };
      w.__work = [];
      let at = 0;
      let sum = 0;
      window.requestAnimationFrame = (fn) =>
        raf((t) => {
          if (t !== at) {
            if (at) w.__work.push(sum);
            at = t;
            sum = 0;
          }
          const s = performance.now();
          fn(t);
          sum += performance.now() - s;
        });
    });
  });
  await page.waitForSelector("[data-game-frame-header]", { timeout: 60_000 });
  await page.waitForTimeout(1200);
  const cdp = await context.newCDPSession(page);
  await cdp.send("Performance.enable");
  const task = async () => (await cdp.send("Performance.getMetrics")).metrics.find((m) => m.name === "TaskDuration")!.value;
  const from = await task();
  // The same news reaches the room either way.
  const got = await page.evaluate(async (finishes) => {
    const w = window as unknown as { __work: number[]; __harness: { room: { duel: { current_round: number } }; update: (c: (r: { players: { player_slot: number; submitted_round?: number }[] }) => void) => void } };
    w.__work.length = 0;
    const seen = new Set<string>();
    for (let s = 2; s < 2 + finishes; s++) {
      w.__harness.update((r) => r.players.forEach((p) => p.player_slot === s && (p.submitted_round = w.__harness.room.duel.current_round)));
      await new Promise((ok) => setTimeout(ok, 500));
      document.querySelectorAll("[data-tick]").forEach((e) => seen.add(e.getAttribute("data-tick")!));
    }
    // A game with lives waits a packet's time for how each run ended: the last lines land after the last finish.
    for (let i = 0; i < 6; i++) {
      await new Promise((ok) => setTimeout(ok, 500));
      document.querySelectorAll("[data-tick]").forEach((e) => seen.add(e.getAttribute("data-tick")!));
    }
    return { work: w.__work, lines: seen.size };
  }, FINISHES);
  const busy = (((await task()) - from) * 1000) / ((FINISHES + 6) * 0.5);
  await context.close();
  const w = [...got.work].sort((a, b) => a - b);
  return { mid: w[Math.floor(w.length / 2)]!, slow: w[Math.floor(w.length * 0.95)]!, busy, lines: got.lines };
}

for (const type of GAMES) {
  const on: Took[] = [];
  const off: Took[] = [];
  for (const ticker of [false, true, true, false]) (ticker ? on : off).push(await measure(type, ticker));
  const best = (l: Took[], k: "mid" | "slow" | "busy") => Math.min(...l.map((x) => x[k]));
  const say = (k: "mid" | "slow" | "busy") => `${best(off, k).toFixed(2)} without, ${best(on, k).toFixed(2)} with`;
  console.log(`  ${type}: ms of work a frame ${say("mid")} (slowest twentieth ${say("slow")}); main thread, ms a second: ${say("busy")}`);
  check(on.every((x) => x.lines >= 3) && off.every((x) => x.lines === 0), `${type}: lines landed all through, and none with the ticker off (${on.map((x) => x.lines).join(", ")})`);
  check(best(on, "mid") <= best(off, "mid") * 1.1 + 0.3, `${type}: the game's frames take as long as before (${say("mid")} ms)`);
  check(best(on, "slow") <= best(off, "slow") * 1.15 + 0.8, `${type}: …its slowest twentieth too (${say("slow")} ms)`);
}
await browser.close();
await server.close();
console.log(`event-ticker-frames-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS event-ticker-frames-check: frame times stay where they were");
process.exit(0);
