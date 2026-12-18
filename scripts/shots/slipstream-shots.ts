/**
 * Review frames for Slipstream (Sports, Dec 2026; Joe's signed-off gallery #725, round 3): play (in a slipstream), the
 * swoop, the cover, the sprint, the bell, the win, the loss and the reveal, and the play view at each level, at
 * 375×667 and 390×844, on the practice screen of the check harness, with the 3D view on (the full tier, as a phone's
 * GPU draws it) or, with --2d, the 2D renderer. The runs are the oracle's (scripts/slipstream-oracle.ts) or a bot's
 * (scripts/slipstream-bots.ts), fed through the dev audit hook, so each frame is an ordinary run:
 *
 *   bun scripts/shots/slipstream-shots.ts --out=<dir> [--2d] [--scene=<name>] [--size=375x667]
 *
 * Frames are <out>/slipstream-<scene>-<w>x<h>[-2d].png. A tool, not a check.
 */
import { existsSync, mkdirSync } from "node:fs";
import type { Browser, Page } from "playwright";

import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { slipstreamGameFor, slipstreamPlace, SS_INPUT_SWIPE, SS_LAP, type SlipstreamState } from "../../src/lib/arcade/slipstream";
import { slipstreamBellTick, slipstreamOpenAttack } from "../../src/lib/arcade/slipstreamHud.renderer";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { Level } from "../../src/lib/levels/levels";
import { slipstreamBotEvents } from "../slipstream-bots";
import { ORACLE_PLANS, slipstreamOracleEvents } from "../slipstream-oracle";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = opt("out") ?? ".shots/slipstream";
const FLAT = args.includes("--2d");
const SIZES: [number, number][] = opt("size")
  ? [opt("size")!.split("x").map(Number) as [number, number]]
  : [
      [375, 667],
      [390, 844],
    ];
mkdirSync(OUT, { recursive: true });
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");

type At = { tick: number } | { endPlus: number } | { reveal: true };
interface Scene {
  name: string;
  level: Level;
  events: (seed: number) => ArcadeInputEvent[];
  at: (seed: number, events: ArcadeInputEvent[]) => At;
}

const lv = (level: Level) => (level === "normal" ? null : level);
const deal = (level: Level) => withSeededRandom(41, () => generatePuzzle("slipstream", level === "normal" ? {} : { level })) as unknown as { seed: number; level?: Level };

/** Every state of a run (the sim's own steps). */
function states(seed: number, level: Level, events: readonly ArcadeInputEvent[]): SlipstreamState[] {
  const g = slipstreamGameFor(lv(level));
  let s = g.init(seed);
  const by = new Map(events.map((e) => [e.t, e]));
  const out = [s];
  while (!g.isOver(s)) {
    s = g.step(s, by.get(s.tick + 1) ?? null);
    out.push(s);
  }
  return out;
}

const oracle = (level: Level) => (seed: number) => slipstreamOracleEvents(seed, lv(level)).events;
/** The oracle's plan with no cover swipe: an attack's window runs its course (the gallery's cover frame, before it). */
const noCover = (level: Level) => (seed: number) => slipstreamOracleEvents(seed, lv(level), ORACLE_PLANS.map((p) => ({ ...p, cover: 0 }))).events;
/** A run that doesn't win: an average rider's. */
const average = (level: Level) => (seed: number) => {
  for (const skill of ["average", "weak", "good"] as const) {
    const r = slipstreamBotEvents(seed, lv(level), skill);
    if (r.state.ended === 1 && slipstreamPlace(r.state) > 1) return r.events;
  }
  return slipstreamBotEvents(seed, lv(level), "average").events;
};

/** A tick `delay` after the first moment of kind k past `from`. */
const afterPop = (level: Level, kinds: number[], delay: number, from = 300) => (seed: number, events: ArcadeInputEvent[]): At => {
  for (const s of states(seed, level, events)) {
    const p = s.pops[s.pops.length - 1];
    if (s.tick > from && p && p.t === s.tick && kinds.includes(p.k)) return { tick: s.tick + delay };
  }
  return { tick: 900 };
};

/** The cover frame: an attack's window open on a rival close ahead, a third of the way through it. */
const coverAt = (level: Level) => (seed: number, events: ArcadeInputEvent[]): At => {
  for (const s of states(seed, level, events)) {
    const o = s.tick > 400 ? slipstreamOpenAttack(s) : null;
    if (o && o.left < 0.7) return { tick: s.tick };
  }
  return { tick: 900 };
};

/** The sprint frame: 20 ticks into the oracle's first sprint on the bell lap. */
const sprintAt = (level: Level) => (seed: number, events: ArcadeInputEvent[]): At => {
  const all = states(seed, level, events);
  for (const s of all) if (s.pos >= 2 * SS_LAP && s.sprint === 1 && s.energy > 0) return { tick: s.tick + 20 };
  return { tick: all[all.length - 1]!.tick - 120 };
};

/** The bell: 40 ticks after the leader starts the last lap. */
const bellAt = (level: Level) => (seed: number, events: ArcadeInputEvent[]): At => {
  for (const s of states(seed, level, events)) {
    const b = slipstreamBellTick(s);
    if (b >= 0) return { tick: b + 40 };
  }
  return { tick: 3000 };
};

const SCENES: Scene[] = [
  { name: "play", level: "normal", events: oracle("normal"), at: afterPop("normal", [3], 50, 500) },
  { name: "swoop", level: "normal", events: oracle("normal"), at: afterPop("normal", [7, 8], 8) },
  { name: "cover", level: "normal", events: noCover("normal"), at: coverAt("normal") },
  { name: "sprint", level: "normal", events: oracle("normal"), at: sprintAt("normal") },
  { name: "bell", level: "normal", events: oracle("normal"), at: bellAt("normal") },
  { name: "win", level: "normal", events: oracle("normal"), at: () => ({ endPlus: 1.9 }) },
  { name: "loss", level: "normal", events: average("normal"), at: () => ({ endPlus: 1.6 }) },
  { name: "reveal", level: "normal", events: oracle("normal"), at: () => ({ reveal: true }) },
  { name: "easy", level: "easy", events: oracle("easy"), at: afterPop("easy", [3], 50, 500) },
  { name: "hard", level: "hard", events: oracle("hard"), at: afterPop("hard", [3], 50, 500) },
  { name: "expert", level: "expert", events: oracle("expert"), at: afterPop("expert", [3], 50, 500) },
];

const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-slipstream-shots${FLAT ? "-2d" : ""}`, buildId: `slipstream-shots${FLAT ? "-2d" : ""}` });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });

async function open(pub: unknown, events: ArcadeInputEvent[], w: number, h: number, score: number): Promise<{ page: Page; close: () => Promise<void> }> {
  const { context, page } = await openThemeScreen(
    browser,
    server.origin,
    {
      name: "slipstream",
      mode: "practice",
      search: { page: "slipstream" },
      plain: true,
      go: async (p) => {
        await p.locator("[data-game-page-play]").first().click({ timeout: 30_000 });
        await p.locator("[data-game-stage]").waitFor({ timeout: 30_000 });
      },
    },
    { name: `${w}x${h}`, w, h, scale: 2 },
    async (ctx) => {
      await ctx.clock.install();
      if (!FLAT) await ctx.addInitScript("window.__DUELZ_3D__=['slipstream']; window.__DUELZ_3D_FULL__=true;");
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
              if (held?.puzzles) held.puzzles["slipstream"] = p;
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
  const all = states(raw.seed, scene.level, events);
  const end = all[all.length - 1]!;
  const g = slipstreamGameFor(lv(scene.level));
  const swipes = events.filter((e) => e.k === SS_INPUT_SWIPE).length;
  for (const [w, h] of SIZES) {
    try {
      const { page, close } = await open(pub, events, w, h, g.score(end));
      const now = await page.evaluate(() => Date.now());
      await page.clock.pauseAt(now + 1000);
      const goTo = async (tick: number) => {
        for (let guard = 0; guard < 6000; guard++) {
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
        await page.waitForTimeout(2500);
      }
      await page.screenshot({ path: `${OUT}/slipstream-${scene.name}-${w}x${h}${FLAT ? "-2d" : ""}.png` });
      await close();
      console.log(`slipstream ${scene.name} ${w}x${h} (end ${end.ended} place ${slipstreamPlace(end)} at ${end.tick}, score ${g.score(end)}, ${swipes} swipes)`);
    } catch (e) {
      console.log(`slipstream ${scene.name} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
    }
  }
}
await browser.close();
await server.close();
process.exit(0);
