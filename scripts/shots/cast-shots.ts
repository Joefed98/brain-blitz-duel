/**
 * Review frames of a character in play (27 Dec 2026; docs/cast/README.md): the games that draw the Captain, on
 * the practice screen, part-way through a planned or stored run, as the Captain and as each of the cast. A tool, not a check.
 *
 *   bun scripts/shots/cast-shots.ts [--out=<dir>] [--who=captain,switch] [--scene=swing,ricochet,downhill,downhill-flat,inkbridge,nightshift,flip,flip-flat,slipstream,slipstream-flat] [--size=375x667]
 *
 * Writes <out>/<scene>-<who>-<w>x<h>.png, two pixels to a point.
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";

import { chromium } from "playwright";

import { decodeInputEvents, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { MOON_REV_HERO } from "../../src/lib/arcade/moonRace";
import { SWING_REV_HERO, swingRaceInit } from "../../src/lib/arcade/swingRace";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { PuzzleType } from "../../src/lib/duel/types";
import { downhillOracleEvents } from "../downhill-oracle";
import { moonRacePlan } from "../moon-race-oracle";
import { startSafeAreaServer } from "../safe-area-server";
import { swingRacePlan } from "../swing-race-oracle";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";

const opt = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = opt("out") ?? ".shots/cast";
const WHO = (opt("who") ?? "captain,switch").split(",");
const SIZES = (opt("size") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
mkdirSync(OUT, { recursive: true });
type Scene = { type: PuzzleType; tick: number; three?: boolean; events?: (seed: number) => ArcadeInputEvent[] };
/** A scene with no plan of its own plays the newest stored run of its game (scripts/fixtures/replay-runs.json). */
const SCENES: Record<string, Scene> = {
  swing: { type: "swing", tick: 210, events: (seed) => swingRacePlan(swingRaceInit(seed, "normal", SWING_REV_HERO)).events },
  ricochet: { type: "ricochet", tick: 246, events: (seed) => moonRacePlan(seed, "normal", 40, 12, MOON_REV_HERO).events },
  downhill: { type: "downhill", tick: 470, three: true, events: (seed) => downhillOracleEvents(seed, null).events },
  "downhill-flat": { type: "downhill", tick: 470, events: (seed) => downhillOracleEvents(seed, null).events },
  inkbridge: { type: "inkbridge", tick: 420 },
  nightshift: { type: "nightshift", tick: 300 },
  flip: { type: "flip", tick: 420, three: true },
  "flip-flat": { type: "flip", tick: 420 },
  slipstream: { type: "slipstream", tick: 420, three: true },
  "slipstream-flat": { type: "slipstream", tick: 420 },
};
const RUNS = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: { type: string; puzzle: unknown; answer: string }[] }).runs;
const jobs = (opt("scene")?.split(",") ?? Object.keys(SCENES)).flatMap((scene) => {
  const { type, events } = SCENES[scene]!;
  const stored = events ? undefined : RUNS.findLast((run) => run.type === type)!;
  const raw = (stored?.puzzle ?? withSeededRandom(41, () => generatePuzzle(type, {}))) as unknown as { seed: number };
  const log = events ? events(raw.seed) : decodeInputEvents(stored!.answer.split("|")[2]!);
  return SIZES.flatMap(([w, h]) => WHO.map((who) => ({ scene, who, w, h, log, pub: splitPuzzle(raw as never).pub ?? raw })));
});
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-cast-shots", buildId: "cast-shots" });
fixThemeClock();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
async function draw(): Promise<void> {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const { scene, who, w, h, log, pub } = job;
    const { type, tick, three = false } = SCENES[scene]!;
    const { context, page } = await openThemeScreen(
      browser,
      server.origin,
      {
        name: scene,
        mode: "practice",
        search: { page: type },
        plain: true,
        go: async (p) => {
          await p.evaluate(async (item) => {
            const mod = (await import(/* @vite-ignore */ "/src/lib/skins/equipped.ts")) as { setGameLookSource: (f: () => Promise<Record<string, string | null>>) => void };
            mod.setGameLookSource(async () => ({ character: item }));
          }, who === "captain" ? null : `character.${who}`);
          await p.locator("[data-game-page-play]").first().click({ timeout: 30_000 });
          await p.locator("[data-game-stage]").waitFor({ timeout: 30_000 });
        },
      },
      { name: `${w}x${h}`, w, h, scale: 2 },
      async (ctx) => {
        await ctx.clock.install();
        await ctx.addInitScript(
          ([p, events, three, game]) => {
            const win = window as unknown as Record<string, unknown>;
            if (three) Object.assign(win, { __DUELZ_3D__: [game], __DUELZ_3D_FULL__: true });
            win["__DUELZ_AUDIT_INPUT__"] = { events };
            let held: { puzzles?: Record<string, unknown> } | undefined;
            Object.defineProperty(window, "__harness", {
              configurable: true,
              get: () => held,
              set: (next) => {
                held = next;
                if (held?.puzzles) held.puzzles[game as string] = p;
              },
            });
          },
          [pub, log, three, type] as const,
        );
      },
    );
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
    const at = () => page.evaluate(async () => ((await import(/* @vite-ignore */ "/src/lib/arcade/clock.ts")) as { arcadeMsRemaining: (ms: number) => number }).arcadeMsRemaining(600_000)).then((ms) => Math.round((600_000 - ms) / (1000 / 60)));
    // The 3D view is drawn by the processor here, and a long flat run is slow, so the clock jumps a few ticks a frame until close; the run is the same.
    if (three || tick > 300) for (let i = 0; (await at()) < tick - 40 && i < 400; i++) await page.clock.fastForward(64);
    for (let t = await at(), i = 0; t < tick && i < 2000; t = await at(), i++) await page.clock.runFor(tick - t > 6 ? Math.min(400, Math.floor(((tick - t) * 1000) / 120)) : 17);
    await page.waitForTimeout(400); // his suit's pictures, which come by the real clock
    await page.clock.runFor(17);
    await page.screenshot({ path: `${OUT}/${scene}-${who}-${w}x${h}.png` });
    console.log(`${scene} ${who} ${w}x${h} at tick ${await at()}`);
    await context.close();
  }
}
// One at a time: a 3D stage and the clock run by hand are heavy together.
await draw();
await browser.close();
await server.close();
process.exit(0);
