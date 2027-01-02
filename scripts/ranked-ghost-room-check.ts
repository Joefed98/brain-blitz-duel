/**
 * ranked-ghost-room-check (2 Jan 2027; docs/rated/ghosts.md): a ranked race as the phone draws it, in the app's own room screen
 * (scripts/safe-area-harness.tsx), against a stored run. ranked-ghost-check proves the parts; this is the whole way to the picture.
 *
 *   1. A recorded opponent's run, and a live opponent's batches twice a second: the ghost is given to the game and moves with every
 *      frame, never standing still for a quarter of a second and never leaping;
 *   2. the score bar's line says how far apart the two are, in tenths of a second;
 *   3. the picture has the ghost in it, and nothing was sent or scored because of it;
 *   4. an ordinary room's race has neither.
 *
 *   bun scripts/ranked-ghost-room-check.ts [--shots=<folder>]
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { chromium, type Page } from "playwright";

import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, openThemeScreen, room } from "./theme-screens";
import { runTracks } from "../src/lib/rated/ghostTrack.server";
import { unpackRival } from "../src/lib/rated/rivalTrack";
import type { PuzzleData } from "../src/lib/duel/types";

const SHOTS = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
let passes = 0;
const failures: string[] = [];
const check = (ok: boolean, label: string) => {
  if (ok) passes++;
  else failures.push(label);
  console.log(`  ${ok ? "ok" : "FAIL"} ${label}`);
};
type Run = { answer: string; puzzle: PuzzleData };
const runs = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: Run[] }).runs;
/** A flat game and a 3D one: what differs between the nine is the drawing, which ranked-ghost-check draws for each. */
const CASES = [["swing", "recorded"], ["swing", "live"], ["racing", "recorded"], ["racing", "none"]] as const;

interface Seen { views: ([number, number, number] | null)[]; ms: number[]; line: string[]; sent: number }

async function watch(page: Page, kind: "recorded" | "live" | "none", run: unknown, samples: unknown): Promise<Seen> {
  return page.evaluate(
    async ({ kind, run, samples }) => {
      const at = <T,>(p: string) => import(/* @vite-ignore */ p) as Promise<T>;
      const { setRatedBackend } = await at<typeof import("../src/lib/rated/backend")>("/src/lib/rated/backend.ts");
      const { courseGhostsNow } = await at<typeof import("../src/lib/arcade/courseGhosts.renderer")>("/src/lib/arcade/courseGhosts.renderer.ts");
      const live = await at<typeof import("../src/lib/live/rival/live")>("/src/lib/live/rival/live.ts");
      const wire = await at<typeof import("../src/lib/live/rival/wire")>("/src/lib/live/rival/wire.ts");
      const store = await at<typeof import("../src/lib/live/rival/store")>("/src/lib/live/rival/store.ts");
      const h = (window as unknown as { __harness: { submissions: unknown[] } }).__harness;
      if (kind === "recorded") setRatedBackend({ status: async () => null, match: async () => null, opponentScore: async () => null, opponentRun: async () => ({ round: 1, run }) } as never);
      const out: Seen = { views: [], ms: [], line: [], sent: 0 };
      // The opponent's phone: the last second and a half of their run, twice a second, as its packets carry them.
      const all = samples as [number, number, number, number, number][];
      const phone = kind === "live" ? setInterval(() => {
        const now = store.rivalRaceNow()?.now;
        if (now === undefined) return;
        const sent = all.filter((s) => s[0] <= now - 80);
        if (sent.length) live.hearRivalTrail(wire.packTrail(sent));
      }, 500) : null;
      const end = performance.now() + 14_000;
      let first = 0;
      await new Promise<void>((done) => {
        const frame = (t: number) => {
          const g = courseGhostsNow().find((x) => x.rival);
          if (g && !first) first = t;
          // Four seconds of it, from a second after it is first there.
          if (kind === "none" ? t > end - 9_000 : first && t > first + 1_000) {
            out.views.push(g ? [g.gx, g.gy, g.gz ?? 0] : null);
            out.ms.push(t);
            const line = document.querySelector('[data-event-slot="gap"] .dsb-words')?.textContent;
            if (line && out.line[out.line.length - 1] !== line) out.line.push(line);
          }
          if (t > end || (first && t > first + 5_000)) done();
          else requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      });
      if (phone) clearInterval(phone);
      out.sent = h.submissions.length;
      return out;
    },
    { kind, run, samples },
  );
}

const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-ranked-ghost-room", buildId: "ranked-ghost-room-check" });
const browser = await chromium.launch({ executablePath: CHROMIUM });
for (const [type, kind] of CASES) {
  const id = `${type}, ${kind === "none" ? "an ordinary room" : `a ${kind} opponent`}`;
  const stored = runs.filter((r) => r.puzzle?.type === type).at(-1)!;
  const track = runTracks(stored.puzzle, stored.answer)!.run!;
  const samples = unpackRival(track);
  const two = () => {
    const r = room("in_progress", "puzzle", { players: kind === "recorded" ? 1 : 2, arcade: true, arcadeType: type, arcadePuzzle: stored.puzzle })();
    r.players.forEach((p, i) => (p.display_name = ["NovaByte", "Kez"][i]!));
    return r;
  };
  const { page, context } = await openThemeScreen(browser, server.origin, { name: id, mode: "room", plain: true, room: two, globals: {}, waitMs: 0 }, { name: "375x667", w: 375, h: 667, ...(SHOTS ? { scale: 2 } : {}) }, async (c) => {
    if (kind !== "none") await c.addInitScript(() => sessionStorage.setItem("duelz-rated-room:v1:SAFE", "00000000-0000-4000-8000-000000000001"));
  });
  try {
    await page.waitForSelector("[data-game-region] canvas", { timeout: 60_000 });
    const seen = await watch(page, kind, track, samples);
    if (kind === "none") {
      check(seen.views.length > 10 && seen.views.every((v) => v === null) && seen.line.length === 0 && (await page.locator("[data-duel-bar]").count()) === 0, `${id}: no ranked ghost, no line, no score bar`);
      continue;
    }
    const there = seen.views.filter(Boolean).length;
    check(seen.views.length > 20 && there === seen.views.length, `${id}: the ghost is there on every frame (${there} of ${seen.views.length})`);
    // Where the opponent's run itself moves, so must the ghost: the longest it stood still, and its largest step for the time it took.
    let still = 0, longest = 0, leap = 0;
    const speed = (i: number) => Math.hypot(...seen.views[i]!.map((v, k) => v - seen.views[i - 1]![k]!)) / Math.max(4, seen.ms[i]! - seen.ms[i - 1]!);
    const speeds = seen.views.slice(1).map((_, i) => speed(i + 1)).sort((a, b) => a - b), usual = speeds[Math.floor(speeds.length * 0.9)]!;
    for (let i = 1; i < seen.views.length; i++) {
      const moved = speed(i) > 0;
      still = moved ? 0 : still + seen.ms[i]! - seen.ms[i - 1]!;
      longest = Math.max(longest, still);
      leap = Math.max(leap, speed(i) / usual);
    }
    check(longest < 250, `${id}: it never stands still for a quarter of a second (${Math.round(longest)} ms at most)`);
    check(leap < 4, `${id}: nor leaps (its fastest frame ${leap.toFixed(1)} times its usual pace)`);
    check(seen.line.length > 0 && seen.line.every((l) => / (level|\d+\.\d s (ahead|behind))$/.test(l)), `${id}: the line says how far apart they are (${seen.line.slice(0, 3).join("; ")})`);
    check(seen.sent === 0, `${id}: nothing was sent for it`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${type}-${kind}-375x667.png` });
    if (SHOTS) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SHOTS}/${type}-${kind}-390x844.png` });
    }
  } catch (e) {
    check(false, `${id}: ${String((e as Error).message ?? e).split("\n")[0]}`);
  } finally {
    await context.close();
  }
}
await browser.close();
await server.close();
console.log(`ranked-ghost-room-check: ${passes} passed, ${failures.length} failed`);
console.log(failures.length ? "FAIL" : "PASS ranked-ghost-room-check: the opponent's ghost moves with every frame in the room, and the line says how far apart they are");
process.exit(failures.length ? 1 : 0);
