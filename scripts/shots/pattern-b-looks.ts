/**
 * Review pictures of the December 2026 looks of Pattern, part B (Pipeline, Heave, Turntable, Trio, Gridlock, Untangle):
 * a tool, not a check. The registered stage in the real puzzle frame on the Practice route, on real deals at each level,
 * at 375x667 and 390x844, beside the signed pictures' crops where the signed pack is unpacked.
 *
 *   bun scripts/shots/pattern-b-looks.ts --serve                      (keeps one dev server up; prints its address)
 *   bun scripts/shots/pattern-b-looks.ts <game> [--url=<origin>] [--levels=easy,normal,hard,expert]
 *       [--states=start,mid,win@0.5,loss@1,box,lossbox] [--sizes=375x667,390x844] [--dpr=1] [--out=<dir>] [--seed=41]
 *       [--reduced] [--tag=x]
 *
 * `win@0.5` holds the finish half way through (roundEnd/moment.ts, the shared field every game draws from).
 */
import { DRIVERS } from "./drivers";
import { existsSync, mkdirSync } from "node:fs";
import type { Browser, Page } from "playwright";

import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";
import { LOOKS_PLAYS } from "./pattern-b-plays";

const args = process.argv.slice(2);
const opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const flag = (n: string) => args.includes(`--${n}`);

if (flag("serve")) {
  const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-pattern-b-looks", buildId: "pattern-b-looks" });
  console.log(server.origin);
  await new Promise(() => {});
}

const GAME = args.find((a) => !a.startsWith("--"))!;
const play = LOOKS_PLAYS[GAME];
if (!play) throw new Error(`name one of ${Object.keys(LOOKS_PLAYS).join(", ")}`);
const OUT = opt("out") ?? ".shots/pattern-b";
const LEVELS = (opt("levels") ?? "easy,expert").split(",");
const STATES = (opt("states") ?? "start,mid").split(",");
const SIZES = (opt("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const SEED = Number(opt("seed") ?? 41);
const TAG = opt("tag") ? `-${opt("tag")}` : "";
mkdirSync(OUT, { recursive: true });

const server = opt("url") ? { origin: opt("url")!, close: async () => {} } : await startSafeAreaServer({ cacheDir: "node_modules/.vite-pattern-b-looks", buildId: "pattern-b-looks" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)))! });

async function open(pub: unknown, w: number, h: number, reveal: "" | "win" | "loss" = ""): Promise<{ page: Page; close: () => Promise<void> }> {
  const { context, page } = await openThemeScreen(
    browser,
    server.origin,
    { name: GAME, mode: "practice", search: { page: GAME }, plain: true },
    { name: `${w}x${h}`, w, h, scale: Number(opt("dpr") ?? 1), ...(flag("reduced") ? { reducedMotion: true } : {}) } as never,
    async (ctx) => {
      if (reveal === "loss") await ctx.clock.install();
      await ctx.addInitScript(
        ({ p, game, verdict }) => {
          let held: Record<string, unknown> | undefined;
          Object.defineProperty(window, "__harness", {
            configurable: true,
            get: () => held,
            set: (val: Record<string, unknown>) => {
              held = val;
              if (!held) return;
              (held["puzzles"] as Record<string, unknown>)[game] = p;
              // The grade is held: the board stays up while the finish and the box are looked at.
              held["latencyMs"] = verdict ? 60 : 600_000;
              if (verdict) held["verdict"] = verdict;
            },
          });
        },
        { p: pub, game: GAME, verdict: reveal === "win" ? { isCorrect: true, score: play!.winBox.score } : reveal === "loss" ? { isCorrect: false, score: play!.lossBox.score } : null },
      );
    },
  );
  page.on("pageerror", (e) => console.log(`page error ${w}x${h}:`, String(e).slice(0, 300)));
  return { page, close: () => context.close() };
}

async function shot(level: string, state: string, w: number, h: number): Promise<void> {
  const full = withSeededRandom(SEED, () => generatePuzzle(GAME as never, { bankSeed: SEED, ...(level !== "normal" ? { level } : {}) } as never)) as never;
  // "reveal" and "lossreveal": the answer reveal after the round, on the whole deal (the server sends it back complete).
  const reveal = state === "reveal" ? "win" : state === "lossreveal" ? "loss" : "";
  const { page, close } = await open(reveal ? full : splitPuzzle(full).pub, w, h, reveal);
  try {
    const [kind, at] = state.split("@") as [string, string | undefined];
    const values = play!.seed(full, kind === "reveal" || kind === "yours" ? "win" : kind === "solve" ? "start" : kind);
    await page.evaluate(async (v) => {
      const seed = (await import(/* @vite-ignore */ "/scripts/shots/seed.tsx")) as { seedStageState: (k: string[], v: Record<string, unknown>) => void };
      seed.seedStageState(["practice-1", "practice-2", "practice-3"], v);
    }, values);
    await page.locator("[data-game-page-play]").first().click({ timeout: 30_000 });
    await page.locator("[data-game-stage] [data-stage-column]").first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(900);
    // "solve": the game's own driver plays the whole answer on the screen.
    if (kind === "solve") {
      await (play!.solve?.(page, full) ?? DRIVERS[GAME as keyof typeof DRIVERS]!.solve!({ page, puzzle: full } as never));
      await page.waitForTimeout(700);
      console.log(`${GAME} ${level} ${w}x${h} solved:`, (await page.locator("[data-play-count]").first().innerText().catch(() => "no count")).replace(/\n/g, "  "), "|", await page.locator("[data-game-stage] button:enabled").count(), "buttons live");
    } else await play!.after?.(page, full, kind);
    if (reveal) {
      if (reveal === "loss") await page.clock.fastForward(300_000);
      await page.locator("[data-reveal-score]").first().waitFor({ timeout: 30_000 });
      if (reveal === "loss") await page.clock.runFor(6_000);
      await page.waitForTimeout(reveal === "win" ? 7_000 : 2_000);
      // Its picture of the player's own board, where it opens on the numbers.
      if (opt("view")) await page.locator("button, [role=tab], [role=radio], label").filter({ hasText: new RegExp(opt("view")!, "i") }).first().click({ timeout: 4_000 }).catch(() => console.log("no such view"));
      await page.waitForTimeout(800);
    }
    const loss = kind.startsWith("loss");
    const outcome = loss ? { result: "loss", cause: "clock" } : { result: "win" };
    if ((kind === "win" || kind === "loss") && at !== undefined) {
      await page.evaluate(
        async ({ game, outcome: o, ms, ago }) => {
          const m = (await import(/* @vite-ignore */ "/scripts/shots/pattern-b-mount.tsx")) as typeof import("./pattern-b-mount");
          m.holdFinish(game, o as never, ms, ago, ago >= ms);
        },
        { game: GAME, outcome, ms: loss ? play!.lossMs : play!.winMs, ago: 0 },
      );
      const ms = loss ? play!.lossMs : play!.winMs;
      await page.waitForTimeout(Math.max(0, ms * Number(at)));
      await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
    } else if (kind === "intro") {
      await page.evaluate(async (game) => {
        const m = (await import(/* @vite-ignore */ "/scripts/shots/pattern-b-mount.tsx")) as typeof import("./pattern-b-mount");
        await m.mountIntro(game);
      }, GAME);
      await page.waitForTimeout(900);
    } else if (kind.endsWith("yours")) {
      await page.evaluate(
        async ({ game, p, a, ok }) => {
          const m = (await import(/* @vite-ignore */ "/scripts/shots/pattern-b-mount.tsx")) as typeof import("./pattern-b-mount");
          await m.mountReveal(game, p as never, a, ok, null);
        },
        { game: GAME, p: full as unknown, a: play!.answer(full, kind), ok: !loss },
      );
      await page.waitForTimeout(1500);
    } else if (kind.endsWith("box")) {
      await page.evaluate(
        async ({ game, outcome: o, box }) => {
          const m = (await import(/* @vite-ignore */ "/scripts/shots/pattern-b-mount.tsx")) as typeof import("./pattern-b-mount");
          m.holdBoxPhase(game, o as never);
          await m.mountBox(game, { ...(box as object), outcome: o } as never);
        },
        { game: GAME, outcome, box: loss ? play!.lossBox : play!.winBox },
      );
      await page.waitForTimeout(1500);
    }
    if (flag("answers")) console.log(state, await page.evaluate(() => JSON.stringify((window as unknown as { __harness: { submissions: unknown } }).__harness.submissions)));
    await page.evaluate(() => document.fonts.ready);
    if (flag("rects") || opt("rects")) {
      console.log(await page.evaluate((v) => {
        const out: string[] = [];
        for (let el = document.querySelector(v.replace("_", " ")); el; el = el.parentElement) {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          out.push(`${el.tagName}.${String(el.className).slice(0, 70)} ${el.getAttributeNames().filter((n) => n.startsWith("data-")).slice(0, 8).join(",")} [${r.x},${r.y} ${r.width}x${r.height}] ${cs.position} ov=${cs.overflow} p=${cs.padding} t=${cs.transform} s=${cs.scale} z=${cs.zoom}`);
        }
        return out.join("\n");
      }, opt("rects") ?? "[data-game-arena]"));
    }
    const file = `${OUT}/${GAME}-${level}-${state}-${w}x${h}${TAG}.png`;
    await page.screenshot({ path: file });
    console.log(file);
  } catch (e) {
    console.log(`FAILED ${level} ${state} ${w}x${h}: ${String((e as Error).message).slice(0, 400)}`);
    await page.screenshot({ path: `${OUT}/failed.png` }).catch(() => {});
  } finally {
    await close();
  }
}

const jobs = LEVELS.flatMap((l) => STATES.flatMap((s) => SIZES.map(([w, h]) => () => shot(l, s, w, h))));
// Two pages at a time: the clips and finishes stay on time.
await Promise.all([0, 1].map(async (k) => { for (let i = k; i < jobs.length; i += 2) await jobs[i]!(); }));
await browser.close();
await server.close();
process.exit(0);
