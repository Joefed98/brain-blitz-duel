/**
 * Review frames for Downhill (Sports, Dec 2026; Joe's signed-off gallery #724): play, the pole push, the tuck, the win,
 * the loss and the reveal, and the play view at each level, at 375×667 and 390×844, on the practice screen of the check
 * harness, with the 3D view on (the full tier, as a phone's GPU draws it) or, with --2d, the 2D renderer. The runs are
 * the oracle's (scripts/downhill-oracle.ts) fed through the dev audit hook, so each frame is an ordinary run:
 *
 *   bun scripts/shots/downhill-shots.ts --out=<dir> [--2d] [--scene=<name>] [--size=375x667]
 *
 * Frames are <out>/downhill-<scene>-<w>x<h>[-2d].png. A tool, not a check.
 */
import { existsSync, mkdirSync } from "node:fs";
import type { Browser, Page } from "playwright";

import { downhillGameFor, downhillScore, DH_INPUT_LEAN, DH_W, type DownhillState } from "../../src/lib/arcade/downhill";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { Level } from "../../src/lib/levels/levels";
import { downhillOracleEvents } from "../downhill-oracle";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = opt("out") ?? ".shots/downhill";
const FLAT = args.includes("--2d");
const SIZES: [number, number][] = (opt("size") ? [opt("size")!.split("x").map(Number) as [number, number]] : [
  [375, 667],
  [390, 844],
]);
mkdirSync(OUT, { recursive: true });
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");

interface Scene {
  name: string;
  level: Level;
  /** The input log and the sim tick to catch (or "end" + seconds after the finish). */
  events: (seed: number) => ArcadeInputEvent[];
  at: (seed: number, events: ArcadeInputEvent[]) => { tick: number } | { endPlus: number } | { reveal: true };
}

const deal = (level: Level) => withSeededRandom(41, () => generatePuzzle("downhill", level === "normal" ? {} : { level })) as unknown as { seed: number; level?: Level };

function run(seed: number, level: Level, events: readonly ArcadeInputEvent[], upTo = 1e9): DownhillState {
  const g = downhillGameFor(level === "normal" ? null : level);
  let s = g.init(seed);
  const by = new Map(events.map((e) => [e.t, e]));
  while (!s.ended && s.tick < upTo) s = g.step(s, by.get(s.tick + 1) ?? null);
  return s;
}

const oracle = (level: Level) => (seed: number) => downhillOracleEvents(seed, level === "normal" ? null : level).events;
/** A tick shortly after the oracle's first moment of kind k past `from`. */
const after = (level: Level, kinds: number[], delay: number, from = 300, flat = false, alone = false) => (seed: number, events: ArcadeInputEvent[]) => {
  const s = run(seed, level, events);
  void s;
  const g = downhillGameFor(level === "normal" ? null : level);
  let st = g.init(seed);
  const by = new Map(events.map((e) => [e.t, e]));
  while (!st.ended) {
    st = g.step(st, by.get(st.tick + 1) ?? null);
    const p = st.pops[st.pops.length - 1];
    if (st.tick > from && p && p.t === st.tick && kinds.includes(p.k)) {
      // With `flat`: only a moment whose skis still run flat `delay` ticks on (the rings show), as the gallery's push.
      // With `alone`: still tucked `delay` ticks on with no other moment since (the word over him is the tuck's).
      const later = alone ? run(seed, level, events, st.tick + delay) : null;
      const quiet = !later || (later.tuck === 1 && !later.pops.some((q) => q.t > st.tick));
      if (quiet && (!flat || (run(seed, level, events, st.tick + delay).flat > 0 && run(seed, level, events, st.tick + delay + 2).flat > 0))) return { tick: st.tick + delay };
    }
  }
  return { tick: 600 };
};
/**
 * The loss: the oracle's line to about two thirds of the course (the buzzer 600 px or more short of the finish), then a hard lean into the fence, and just before the
 * buzzer a lean back off it, so the clock runs out with him slow on the open snow (the gallery's loss), not on the fence.
 */
function lossEvents(seed: number): ArcadeInputEvent[] {
  const all = oracle("normal")(seed);
  // The finish, where the oracle's run ends: the buzzer must catch him well short of it (the arch far off, not overhead).
  const finishPy = run(seed, "normal", all).py;
  for (let cut = 1300; cut > 300; cut -= 50) {
    const ev = all.filter((e) => e.t < cut);
    ev.push({ t: cut, k: DH_INPUT_LEAN, a: 64, b: 0, c: 0, d: 0 });
    const s = run(seed, "normal", ev);
    if (s.ended !== 2 || finishPy - s.py < 600 * 256) continue;
    let best: { ev: ArcadeInputEvent[]; off: number } | null = null;
    for (const back of [30, 45, 60, 75]) {
      for (const a of [-40, -64]) {
        const e2 = [...ev, { t: s.endTick - back, k: DH_INPUT_LEAN, a, b: 0, c: 0, d: 0 }, { t: s.endTick - back + 40, k: DH_INPUT_LEAN, a: 0, b: 0, c: 0, d: 0 }];
        const s2 = run(seed, "normal", e2);
        const off = Math.abs(s2.px / 256 - DH_W / 2);
        if (s2.ended === 2 && s2.onFence === 0 && (!best || off < best.off)) best = { ev: e2, off };
      }
    }
    return best?.ev ?? ev;
  }
  return [{ t: 1, k: DH_INPUT_LEAN, a: 64, b: 0, c: 0, d: 0 }];
}

const SCENES: Scene[] = [
  { name: "play", level: "normal", events: oracle("normal"), at: () => ({ tick: 470 }) },
  { name: "gold", level: "normal", events: oracle("normal"), at: after("normal", [4], 14) },
  { name: "push", level: "normal", events: oracle("normal"), at: after("normal", [7], 6, 40, true) },
  { name: "tuck", level: "normal", events: oracle("normal"), at: after("normal", [11], 20, 300, false, true) },
  { name: "win", level: "normal", events: oracle("normal"), at: () => ({ endPlus: 1.9 }) },
  { name: "loss", level: "normal", events: lossEvents, at: () => ({ endPlus: 1.6 }) },
  { name: "reveal", level: "normal", events: oracle("normal"), at: () => ({ reveal: true }) },
  { name: "easy", level: "easy", events: oracle("easy"), at: () => ({ tick: 470 }) },
  { name: "hard", level: "hard", events: oracle("hard"), at: () => ({ tick: 470 }) },
  { name: "expert", level: "expert", events: oracle("expert"), at: () => ({ tick: 470 }) },
];

const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-downhill-shots${FLAT ? "-2d" : ""}`, buildId: `downhill-shots${FLAT ? "-2d" : ""}` });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });

async function open(pub: unknown, events: ArcadeInputEvent[], w: number, h: number, score: number): Promise<{ page: Page; close: () => Promise<void> }> {
  const { context, page } = await openThemeScreen(
    browser,
    server.origin,
    {
      name: "downhill",
      mode: "practice",
      search: { page: "downhill" },
      plain: true,
      go: async (p) => {
        await p.locator("[data-game-page-play]").first().click({ timeout: 30_000 });
        await p.locator("[data-game-stage]").waitFor({ timeout: 30_000 });
      },
    },
    { name: `${w}x${h}`, w, h, scale: 2 },
    async (ctx) => {
      await ctx.clock.install();
      if (!FLAT) await ctx.addInitScript("window.__DUELZ_3D__=['downhill']; window.__DUELZ_3D_FULL__=true;");
      await ctx.addInitScript((ev) => {
        (window as unknown as { __DUELZ_AUDIT_INPUT__: unknown }).__DUELZ_AUDIT_INPUT__ = { events: ev };
      }, events);
      await ctx.addInitScript(
        ([p, v]) => {
          let held: { puzzles?: Record<string, unknown> } | undefined;
          Object.defineProperty(window, "__harness", {
            configurable: true,
            get: () => held,
            set: (next) => {
              held = next;
              if (held?.puzzles) held.puzzles["downhill"] = p;
              // The harness's grade answers this run's own sim score (the server replays the same log to it).
              if (held) (held as { verdict?: unknown }).verdict = { isCorrect: true, score: v };
            },
          });
        },
        [pub, score] as const,
      );
    },
  );
  return { page, close: () => context.close() };
}

/** The sim tick the stage has reached (the arcade clock module the app reports to). */
async function tickOf(page: Page): Promise<number> {
  return page.evaluate(async () => {
    const clock = (await import(/* @vite-ignore */ "/src/lib/arcade/clock.ts")) as { arcadeMsRemaining: (ms: number) => number };
    return Math.round((60_000 - clock.arcadeMsRemaining(60_000)) / (1000 / 60));
  });
}

const only = opt("scene");
for (const scene of SCENES) {
  if (only && !only.split(",").includes(scene.name)) continue;
  const raw = deal(scene.level);
  const pub = splitPuzzle(raw as never).pub ?? raw;
  const events = scene.events(raw.seed);
  const at = scene.at(raw.seed, events);
  const end = run(raw.seed, scene.level, events);
  for (const [w, h] of SIZES) {
    try {
      const { page, close } = await open(pub, events, w, h, downhillScore(end));
      // The page clock is held from the stage's first frame and run tick by tick to the scene's moment.
      const now = await page.evaluate(() => Date.now());
      await page.clock.pauseAt(now + 1000);
      const goTo = async (tick: number) => {
        for (let guard = 0; guard < 4000; guard++) {
          const t = await tickOf(page);
          if (t >= tick) return;
          await page.clock.runFor(Math.max(17, Math.min(500, Math.floor(((tick - t) * 1000) / 60 / 2))));
        }
      };
      if ("tick" in at) await goTo(at.tick);
      else if ("endPlus" in at) {
        await goTo(end.tick);
        await page.clock.runFor(Math.round(at.endPlus * 1000));
      } else {
        await goTo(end.tick);
        await page.clock.runFor(800);
        await page.clock.resume();
        await page.locator("[data-answer-reveal], [data-reveal]").first().waitFor({ timeout: 20_000 }).catch(() => undefined);
        await page.waitForTimeout(1500);
      }
      await page.screenshot({ path: `${OUT}/downhill-${scene.name}-${w}x${h}${FLAT ? "-2d" : ""}.png` });
      await close();
      console.log(`downhill ${scene.name} ${w}x${h} (end ${end.ended} at ${end.tick})`);
    } catch (e) {
      console.log(`downhill ${scene.name} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
    }
  }
}
await browser.close();
await server.close();
process.exit(0);
