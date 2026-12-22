/**
 * strip-fit-check (stage 3 PR 2, 1 Dec 2026; Joe's rule: games and boards never shrink). Headless Chromium on the safe-area
 * harness: every arcade game (category arcade or an arcade run) in a room, at 375×667 and 390×844, its world box
 * (`[data-arena-slot] > [data-game-arena]`, turned or not) measured with the race strip unfed and fed, in three states:
 *
 *   - a normal round (round 2 of 6), the strip fed four racers;
 *   - Overcharge on (lane C's window, driven through `overchargeFrame` as the arcade observer drives it; the header's
 *     "Double points" line must show), unfed and fed;
 *   - the final round (round 6 of 6, lane B's FINAL ROUND), fed four racers, of whom only your own dot may be drawn.
 *
 * Fails unless every world box in every state is exactly the normal round's unfed box (no pixel lost, nothing moved), the fed
 * strip draws its dots in the header, and the final round draws one dot at most. The racers go through Lane A's store
 * (`setRaceStripFeed`, the module the app itself imports), as the room's live feed sets it.
 *
 *   bun scripts/strip-fit-check.ts [game ids…] [--part=k/n]
 */
import { chromium, type Browser, type Page } from "playwright";

import { freezeClock } from "./browser-load";
import { chromiumPath, puzzleFor } from "./arcade-viewport-lib";
import { DEVICE_INIT } from "./device-emulation";
import { startSafeAreaServer } from "./safe-area-server";
import { ACTIVE_PUZZLE_TYPES, puzzleDef } from "../src/lib/duel/registry";

const args = process.argv.slice(2);
const part = /^--part=(\d+)\/(\d+)$/.exec(args.find((a) => a.startsWith("--part=")) ?? "");
const named = args.filter((a) => !a.startsWith("--"));
let games = (ACTIVE_PUZZLE_TYPES as string[]).filter((t) => {
  const d = puzzleDef(t as never) as { category: string; arcadeRun?: unknown };
  return (d.category === "arcade" || !!d.arcadeRun) && (!named.length || named.includes(t));
});
if (part) games = games.filter((_, i) => i % Number(part[2]) === Number(part[1]) - 1);
const SIZES = [[375, 667], [390, 844]] as const;
const ROUNDS = 6;

const iso = (ms: number) => new Date(ms).toISOString();
function room(type: string, puzzle: unknown, round: number) {
  const now = Date.now();
  const names = ["Me", "Jo", "Sam", "Bea"];
  const player = (slot: number) => ({
    id: `p${slot}`, duel_id: "d", player_slot: slot, display_name: names[slot - 1], user_id: `u${slot}`, ready_round: round,
    intro_ready_round: round, muted_by_host: false, last_reaction_at: null, last_seen_at: iso(now), status: "active", joined_at: iso(now - 60_000),
  });
  return {
    duel: {
      id: "d", room_code: "SAFE", status: "in_progress", selected_categories: [], tournament_history: [], disbanded_at: null,
      host_user_id: "u1", max_players: 10, round_count: ROUNDS, round_order: Array(ROUNDS).fill(type), no_maths: false,
      puzzles_public: Array(ROUNDS).fill(puzzle), current_round: round, phase: "intro", phase_started_at: iso(now + 500),
      round_started_at: iso(now + 500), next_duel_id: null, created_at: iso(now - 60_000),
    },
    players: [player(1), player(2), player(3), player(4)],
    results: [],
  };
}

type Box = { x: number; y: number; w: number; h: number } | null;
const RACERS = [
  { id: "1", colour: "#E2C07A", progress: 0.55, me: true },
  { id: "2", colour: "#4FA3FF", progress: 0.62 },
  { id: "3", colour: "#FF7A59", progress: 0.7 },
  { id: "4", colour: "#9A7BFF", progress: 0.31 },
];

async function open(browser: Browser, origin: string, type: string, w: number, h: number, round: number): Promise<Page> {
  const puzzle = puzzleFor(type);
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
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
    { puzzles: { [type]: puzzle }, room: room(type, puzzle, round) },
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

const world = (page: Page) =>
  page.evaluate(() => {
    const el = document.querySelector("[data-arena-slot] > [data-game-arena], [data-arena-slot] > [data-arena-rotor] > [data-game-arena]");
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  });
const feed = async (page: Page, racers: unknown) => {
  await page.evaluate(async (r) => {
    const mod = (await import(/* @vite-ignore */ "/src/lib/gameFrame/raceStripFeed.ts")) as { setRaceStripFeed: (f: unknown) => void };
    mod.setRaceStripFeed(r ? { racers: r } : null);
  }, racers);
  await page.waitForTimeout(120);
};
const dots = (page: Page) => page.evaluate(() => document.querySelectorAll("[data-game-frame-header] [data-race-dot], [data-race-strip] [data-race-dot]").length);
const overcharge = async (page: Page, on: boolean) => {
  await page.evaluate(async (go) => {
    const win = window as unknown as { __ocTimer?: number };
    if (win.__ocTimer) clearInterval(win.__ocTimer);
    const mod = (await import(/* @vite-ignore */ "/src/lib/feel/overcharge.ts")) as { overchargeFrame: (g: string, s: object, over: boolean) => void; resetOverchargeForTest: () => void };
    if (!go) {
      mod.resetOverchargeForTest();
      return;
    }
    const type = document.querySelector("[data-game-stage]")?.closest("[data-game-type]")?.getAttribute("data-game-type") ?? "breaker";
    const frame = () => mod.overchargeFrame(type, { tick: 1000, oc: { from: 900, to: 1380 } }, false);
    frame();
    win.__ocTimer = window.setInterval(frame, 200) as unknown as number;
  }, on);
  await page.waitForTimeout(250);
};
const headerText = (page: Page) => page.evaluate(() => document.querySelector("[data-game-frame-header]")?.textContent ?? "");
/** The final round's tag (FinalRoundTag, "FINAL" short in the header's round line; the tag carries aria-label "Final round"). */
const finalText = (page: Page) => page.evaluate(() => { const t = document.querySelector("[data-final-round-tag]"); return `${t?.getAttribute("aria-label") ?? ""} ${t?.textContent ?? ""}`; });
const eventText = (page: Page) => page.evaluate(() => document.querySelector("[data-overcharge-event]")?.textContent ?? "");

const failures: string[] = [];
let measured = 0;
const same = (a: Box, b: Box) => !!a && !!b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
const show = (b: Box) => (b ? `${b.w.toFixed(2)}×${b.h.toFixed(2)} at ${b.x.toFixed(2)},${b.y.toFixed(2)}` : "none");

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-strip-fit", buildId: "strip-fit" });
const browser = await chromium.launch({ executablePath: chromiumPath() });
try {
  // Warm the cold dev server once, unmeasured.
  await open(browser, server.origin, games[0] ?? "breaker", 390, 844, 2).then((p) => p.context().close()).catch(() => null);
  const queue = games.flatMap((t) => SIZES.map(([w, h]) => [t, w, h] as const));
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        const [type, w, h] = job;
        const tag = `${type} ${w}×${h}`;
        try {
          const page = await open(browser, server.origin, type, w, h, 2);
          await feed(page, null);
          const base = await world(page);
          if (!base) {
            failures.push(`${tag}: no world box`);
            await page.context().close();
            continue;
          }
          await feed(page, RACERS);
          const fedDots = await dots(page);
          const fed = await world(page);
          await overcharge(page, true);
          // Changed for #760 (Hybrid A, signed Dec 2026): Overcharge's announcement is the event pill "Overcharge ×2 · 6s" outside the
          // header (OverchargeEvent.tsx), not a "Double points" line in it; the world must still not move while it shows.
          const ocShown = /Overcharge/.test(await eventText(page));
          const ocFed = await world(page);
          await feed(page, null);
          const ocBare = await world(page);
          await overcharge(page, false);
          await page.context().close();
          measured += 4;
          if (fedDots < 2) failures.push(`${tag}: the fed strip drew ${fedDots} dots`);
          if (!same(fed, base)) failures.push(`${tag}, normal round: the world changed with the strip fed (${show(base)} → ${show(fed)})`);
          if (!ocShown) failures.push(`${tag}: Overcharge's "Double points" line didn't show`);
          if (!same(ocFed, base)) failures.push(`${tag}, Overcharge, strip fed: the world changed (${show(base)} → ${show(ocFed)})`);
          if (!same(ocBare, base)) failures.push(`${tag}, Overcharge, strip unfed: the world changed (${show(base)} → ${show(ocBare)})`);

          const last = await open(browser, server.origin, type, w, h, ROUNDS);
          await feed(last, null);
          const finalBare = await world(last);
          await feed(last, RACERS);
          const finalDots = await dots(last);
          const finalFed = await world(last);
          // Changed for #760 (Hybrid A, signed Dec 2026): the header's round line says FINAL (the short gold tag), not "final round".
          const finalShown = /\bfinal\b/i.test(await finalText(last)) && (await last.evaluate(() => Boolean(document.querySelector("[data-header-line] [data-final-round-tag]"))));
          await last.context().close();
          measured += 2;
          if (finalDots > 1) failures.push(`${tag}, final round: ${finalDots} dots drawn (only your own may show)`);
          if (!finalShown) failures.push(`${tag}, final round: the header doesn't say it is the final round`);
          if (!same(finalBare, base)) failures.push(`${tag}, final round, strip unfed: the world changed (${show(base)} → ${show(finalBare)})`);
          if (!same(finalFed, base)) failures.push(`${tag}, final round, strip fed: the world changed (${show(base)} → ${show(finalFed)})`);
          console.log(`  ${tag}: ${show(base)}, the same in all six states`);
        } catch (error) {
          failures.push(`${tag}: ${(error as Error).message.split("\n")[0]}`);
        }
      }
    }),
  );
} finally {
  await browser.close();
  await server.close();
}

console.log(`strip-fit-check: ${games.length} games × 2 sizes, ${measured} world boxes measured`);
if (failures.length) {
  console.log(`FAIL: ${failures.length} problems`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log("PASS: no world loses a pixel or moves with the race strip, in a normal round, during Overcharge and in the final round");
process.exit(0);
