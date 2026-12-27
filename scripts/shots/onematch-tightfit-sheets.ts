/**
 * One Match and Tight Fit (27 Dec 2026), a tool: the built games in the real puzzle frame (the practice game page on the check
 * harness) at 390×844 and 375×667, for the sheets beside their mockups (PR 1003 and PR 986).
 *
 * Each picture is a real run: the round is the server's own deal at the picture's level and the log is one a thumb could send
 * (onematch-run.ts, tightfit-run.ts), fed to the stage tick by tick through the dev audit hook, exactly as a player's inputs are
 * recorded. The page clock is paused and stepped to the picture's sim tick. The box and the reveal carry the server's grade.
 *
 *   bun scripts/shots/onematch-tightfit-sheets.ts --out=<dir> [--size=390x844|375x667] [<game>-<state>…]
 *
 * Writes <out>/<game>-<state>-<size>.png at twice the size.
 */
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import type { Page } from "playwright";

import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { gradeAnswer } from "../../src/lib/duel/gradeAnswer.server";
import type { OneMatchPuzzleData } from "../../src/lib/duel/onematch";
import type { TightFitPuzzleData } from "../../src/lib/duel/tightfit";
import type { PuzzleData } from "../../src/lib/duel/types";
import { omTries, omWin } from "../../src/lib/arcade/onematchDeal";
import { tfWinEvents } from "../../src/lib/arcade/tightfitDeal";
import type { Level } from "../../src/lib/levels/levels";
import { FIXED_NOW } from "../fixed-clock";
import { oneMatchLog, oneMatchPhoneRun } from "../onematch-run";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, openThemeScreen } from "../theme-screens";
import { tightFitGameFor } from "../../src/lib/arcade/tightfit";
import { tightFitLog, tightFitPhoneRun } from "../tightfit-run";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = resolve(opt("out") ?? ".shots/new-games-dec27");
const only = args.filter((a) => !a.startsWith("--"));
const SIZES = [[390, 844], [375, 667]].filter(([w, h]) => !opt("size") || opt("size") === `${w}x${h}`) as [number, number][];
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");
mkdirSync(OUT, { recursive: true });

type Game = "onematch" | "tightfit";
interface Shot {
  game: Game;
  state: string;
  level: Level;
  seed?: number;
  log: (p: never) => ArcadeInputEvent[];
  /** The sim tick, or "end" and then `afterMs` of the finish. */
  tick: number | "end" | ((p: never, log: ArcadeInputEvent[]) => number);
  afterMs?: number;
  reveal?: boolean;
}
const om = (state: string, level: Level, more: Partial<Shot> = {}): Shot => ({ game: "onematch", state, level, log: (p: OneMatchPuzzleData) => oneMatchLog(p, 90), tick: 60, ...more }) as Shot;
const tf = (state: string, level: Level, more: Partial<Shot> = {}): Shot => ({ game: "tightfit", state, level, log: (p: TightFitPuzzleData) => tightFitLog(p, 40), tick: 110, ...more }) as Shot;
/** A player still looking: the first wall well on its way, the crystal as it arrived. */
const waits = (p: never) => tightFitLog(p as TightFitPuzzleData, 100);
/** The tick the first board is lit. */
const lit = (add: number) => (_p: never, log: ArcadeInputEvent[]) => log.find((e) => e.c === 0)!.t + add;
/** The tick a pair's first or second wall has been coming for `add` ticks. */
const atPair = (add: number, half: 1 | 2 = 1) => (p: never, log: ArcadeInputEvent[]) => {
  const { level = "normal", seed, walls } = p as TightFitPuzzleData;
  const g = tightFitGameFor(level, walls);
  let s = g.init(seed);
  while (s.pause > 0 || walls[s.i]!.pair !== half) s = g.step(s, (log.find((e) => e.t === s.tick + 1) ?? null) as never);
  return s.tick + (add || 40);
};
const SHOTS: Shot[] = [
  om("easy", "easy"),
  om("normal", "normal"),
  om("hard", "hard"),
  om("expert", "expert"),
  om("drag", "expert", { tick: (_p: never, log: ArcadeInputEvent[]) => log.findLast((e) => e.c === 1 && e.t < log.find((q) => q.c === 0)!.t)!.t } as Partial<Shot>),
  om("chain", "expert", { tick: lit(100) } as Partial<Shot>),
  om("win", "normal", { tick: "end", afterMs: 1500 }),
  om("box", "normal", { tick: "end", afterMs: 7000 }),
  om("loss", "normal", { tick: "end", afterMs: 1500, log: (p: never) => oneMatchLog(p, 300, nearly) }),
  om("lossbox", "normal", { tick: "end", afterMs: 7000, log: (p: never) => oneMatchLog(p, 300, nearly) }),
  om("reveal", "expert", { tick: "end", reveal: true, log: (p: never) => oneMatchLog(p, 300, nearly) }),
  tf("easy", "easy", { tick: 80, log: waits }),
  tf("normal", "normal", { tick: 80, log: waits }),
  tf("hard", "hard", { tick: 80, log: waits }),
  tf("expert", "expert", { tick: 39 }),
  tf("turning", "expert", { tick: (_p: never, log: ArcadeInputEvent[]) => log[0]!.t + 4 } as Partial<Shot>),
  tf("neat", "normal", { tick: (_p: never, log: ArcadeInputEvent[]) => log[0]!.t + 66 } as Partial<Shot>),
  tf("pair", "normal", { tick: atPair(70), log: waits }),
  tf("second", "expert", { tick: atPair(0, 2) }),
  tf("crash", "normal", { tick: 272, log: () => [] }),
  tf("late", "normal", { tick: 272, log: () => [{ t: 260, k: 7, a: 0, b: 0, c: 0, d: 0 }] }),
  tf("win", "expert", { tick: "end", afterMs: 1500 }),
  tf("box", "expert", { tick: "end", afterMs: 7000 }),
  tf("loss", "normal", { tick: "end", afterMs: 1300, log: (p: never) => tightFitLog(p, 12, some(p)) }),
  tf("lossbox", "normal", { tick: "end", afterMs: 7000, log: (p: never) => tightFitLog(p, 12, some(p)) }),
  tf("reveal", "normal", { tick: "end", reveal: true, log: (p: never) => tightFitLog(p, 12, some(p)) }),
];
/** The best bomb that does not clear the board. */
function nearly(board: OneMatchPuzzleData["boards"][number]) {
  const win = omWin(board);
  const t = [...omTries(board)].filter((q) => q.start !== win.start).sort((a, b) => b.count - a.count)[0]!;
  return { start: t.start, turns: t.turns };
}
const some = (p: TightFitPuzzleData) => (tick: number, i: number) => (i < 9 && i !== 5 ? tfWinEvents(p.walls, i, tick) : []);

const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-new-games${opt("cache") ?? ""}`, buildId: "new-games" });
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });

async function open(game: Game, pub: unknown, log: ArcadeInputEvent[], w: number, h: number, verdict: unknown) {
  const { context, page } = await openThemeScreen(
    browser,
    server.origin,
    {
      name: game,
      mode: "practice",
      search: { page: game },
      plain: true,
      go: async (p) => {
        await p.locator("[data-game-page-play]").first().waitFor({ timeout: 90_000 });
        const now = await p.evaluate(() => Date.now());
        await p.clock.pauseAt(now + 200);
        await p.locator("[data-game-page-play]").first().click({ timeout: 60_000 });
        for (let i = 0; i < 1200 && !(await p.locator("[data-game-arena]").count()); i++) await p.clock.runFor(20);
        await p.locator("[data-game-arena]").first().waitFor({ timeout: 60_000 });
      },
    },
    { name: `${w}x${h}`, w, h, scale: 2 },
    async (ctx) => {
      await ctx.clock.install({ time: FIXED_NOW });
      await ctx.addInitScript(
        ([g, p, vd, events]) => {
          let held: { puzzles?: Record<string, unknown> } | undefined;
          Object.defineProperty(window, "__harness", {
            configurable: true,
            get: () => held,
            set: (v) => {
              held = v;
              if (held?.puzzles) held.puzzles[g as string] = p;
              if (held) (held as { verdict?: unknown }).verdict = vd;
            },
          });
          // The stage reads the log once a sim tick (auditEventAt): the count is the sim's tick.
          const win = window as unknown as { __simTicks: number; __DUELZ_AUDIT_INPUT__: unknown };
          win.__simTicks = 0;
          win.__DUELZ_AUDIT_INPUT__ = {
            get events() {
              win.__simTicks++;
              return events;
            },
          };
        },
        [game, pub, verdict, log] as const,
      );
    },
  );
  page.on("pageerror", (e) => console.log(`page error ${game} ${w}x${h}:`, String(e)));
  return { page, close: () => context.close() };
}
const ticks = (page: Page) => page.evaluate(() => (window as unknown as { __simTicks: number }).__simTicks);
/** Steps the paused clock until the sim has run `target` ticks (or stops moving at the run's end). */
async function untilTick(page: Page, target: number): Promise<number> {
  let last = -1;
  let still = 0;
  for (let i = 0; i < 20000; i++) {
    const t = await ticks(page);
    if (t >= target) return t;
    still = t === last ? still + 1 : 0;
    if (still > 200) return t;
    last = t;
    const left = target - t;
    await page.clock.runFor(left > 40 ? Math.floor((left - 20) * (1000 / 60)) : 16);
  }
  throw new Error(`tick ${target} not reached`);
}

for (const [w, h] of SIZES)
  for (const shot of SHOTS) {
    if (only.length && !only.includes(`${shot.game}-${shot.state}`) && !only.includes(shot.game)) continue;
    const puzzle = generatePuzzle(shot.game, { bankSeed: shot.seed ?? 20261227, ...(shot.level === "normal" ? {} : { level: shot.level }) }) as never;
    const log = shot.log(puzzle);
    const run = shot.game === "onematch" ? oneMatchPhoneRun(puzzle, log) : tightFitPhoneRun(puzzle, log);
    const grade = gradeAnswer(puzzle as PuzzleData, run.answer, 5_000);
    const { page, close } = await open(shot.game, puzzle, log, w, h, grade);
    try {
      const target = shot.tick === "end" ? run.state.tick : typeof shot.tick === "function" ? shot.tick(puzzle, log) : shot.tick;
      const at = await untilTick(page, target);
      if (shot.afterMs) for (let ms = 0; ms < shot.afterMs; ms += 100) await page.clock.runFor(100);
      if (shot.reveal) {
        for (let i = 0; i < 200 && !(await page.locator("[data-answer-reveal], [data-reveal], [data-onematch-reveal], [data-tightfit-reveal]").count()); i++) {
          await page.clock.runFor(200);
          await page.locator(".matchbox button, .cutout-box button").first().click({ timeout: 50, force: true }).catch(() => undefined);
        }
        await page.clock.runFor(4000);
      }
      await page.waitForTimeout(250);
      await page.screenshot({ path: resolve(OUT, `${shot.game}-${shot.state}-${w}x${h}.png`) });
      console.log(`${shot.game} ${shot.state} ${w}x${h}: tick ${at}, stored ${grade.score}`);
    } catch (e) {
      console.log(`${shot.game} ${shot.state} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
      await page.screenshot({ path: resolve(OUT, `${shot.game}-${shot.state}-${w}x${h}-failed.png`) }).catch(() => undefined);
    }
    await close();
  }
await browser.close();
await server.close();
process.exit(0);
