/**
 * Review frames for the Retro redesign's Rally (rallyRev 16) and Tempo (beatRev 15) builds (18 Dec 2026; Joe's gallery
 * #711): the practice screen of the check harness at 375×667 and 390×844, each game played by a real input log through
 * the dev audit hook (auditInput.ts; the run is an ordinary run), caught mid-play, at its finish and on RUN BANKED.
 * Rally plays a stored deal witness (a 200 run, scripts/fixtures/rally-redesign-deal-witness.json.gz) and, for the loss,
 * no input at all; Tempo plays the flawless player's log (d5-ladder-lib playDealt) and a run that stops tapping.
 *
 *   bun scripts/shots/rally-tempo-redesign-shots.ts --out=<dir> [rally|beat] [--2d]
 *
 * Frames are <out>/<game>-<scene>-<w>x<h>[-2d].png. A tool, not a check.
 */
import { existsSync, mkdirSync } from "node:fs";
import type { Browser, Page } from "playwright";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";
import { readWitnesses } from "../ladder-deal-lib";
import { RALLY_REDESIGN_DEAL_PLAN } from "../rally-redesign-deal";
import { playDealt } from "../d5-ladder-lib";
import { decodeBeatRun } from "../../src/lib/duel/beat";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = opt("out") ?? ".shots/rally-tempo-redesign";
const TWO_D = args.includes("--2d");
const named = args.filter((a) => !a.startsWith("--"));
const SIZES: [number, number][] = [
  [375, 667],
  [390, 844],
];
mkdirSync(OUT, { recursive: true });
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");

interface Shot {
  /** Seconds after the stage shows. */
  at: number;
  name: string;
}
interface Scene {
  name: string;
  puzzle: Record<string, unknown>;
  events: unknown[];
  shots: Shot[];
}

function rallyScenes(): Scene[] {
  const data = readWitnesses(RALLY_REDESIGN_DEAL_PLAN.witnessFile);
  const pick = (level: string) => data.witnesses.find((w) => w.level === level)!;
  const scene = (level: string, shots: Shot[]): Scene => {
    const w = pick(level);
    return { name: level, puzzle: { type: "rally", seed: w.seed, rallyRev: 16, ...(level === "normal" ? {} : { level }) }, events: w.events, shots };
  };
  const loss = pick("normal");
  return [
    scene("normal", [
      { at: 7, name: "mid-t7" },
      { at: 9, name: "mid-a" },
      { at: 11, name: "mid-t11" },
      { at: 14, name: "mid-b" },
      { at: 22, name: "mid-c" },
      { at: 36, name: "mid-t36" },
      { at: 50, name: "end-50" },
      { at: 53, name: "end-53" },
      { at: 55, name: "end-55" },
      { at: 57, name: "end-57" },
      { at: 59, name: "end-59" },
    ]),
    scene("easy", [{ at: 12, name: "mid" }]),
    scene("expert", [{ at: 35, name: "mid" }]),
    { name: "loss", puzzle: { type: "rally", seed: loss.seed, rallyRev: 16 }, events: [], shots: [{ at: 4, name: "end-4" }, { at: 6, name: "end-6" }, { at: 8, name: "end-8" }, { at: 11, name: "end-11" }] },
  ];
}

async function beatScenes(): Promise<Scene[]> {
  const out: Scene[] = [];
  for (const level of ["normal", "easy", "expert"] as const) {
    const { BEAT_DEAL_V13 } = await import("../../src/lib/duel/beatDealV13.server");
    const seed = BEAT_DEAL_V13[level][0]!;
    const puzzle = { type: "beat", seed, beatRev: 15, ...(level === "normal" ? {} : { level }) };
    const run = await playDealt("beat", puzzle as never, "perfect");
    const events = decodeBeatRun(run.raw).events as unknown[];
    out.push({
      name: level,
      puzzle,
      events,
      shots: level === "normal" ? [{ at: 20, name: "mid-a" }, { at: 50, name: "mid-b" }, { at: 60, name: "end-60" }, { at: 64, name: "end-64" }, { at: 67, name: "end-67" }, { at: 70, name: "end-70" }, { at: 73, name: "end-73" }] : [{ at: 45, name: "mid" }],
    });
    if (level === "normal") out.push({ name: "loss", puzzle, events: (events as { t: number }[]).filter((e) => e.t < 60 * 30), shots: [{ at: 72, name: "end-72" }, { at: 73, name: "end-73" }, { at: 74, name: "end-74" }, { at: 76.5, name: "end-76" }, { at: 79, name: "end-79" }] });
  }
  return out;
}

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-rally-tempo-shots", buildId: "rally-tempo-shots" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });

async function open(game: string, pub: unknown, events: unknown[], w: number, h: number): Promise<{ page: Page; close: () => Promise<void> }> {
  const { context, page } = await openThemeScreen(
    browser,
    server.origin,
    {
      name: game,
      mode: "practice",
      search: { page: game },
      plain: true,
      go: async (p) => {
        await p.locator("[data-game-page-play]").first().click({ timeout: 30_000 });
        // Park the cursor off the stage: Chromium sends a pointer move when the stage mounts under a resting cursor,
        // which would record a real drag over the played log.
        await p.mouse.move(1, 1);
        await p.locator("[data-game-stage]").waitFor({ timeout: 30_000 });
      },
    },
    { name: `${w}x${h}`, w, h, scale: 2 },
    async (ctx) => {
      if (!TWO_D) await ctx.addInitScript(`window.__DUELZ_3D__=[${JSON.stringify(game)}]; window.__DUELZ_3D_FULL__=true;`);
      await ctx.addInitScript((ev) => {
        (window as unknown as { __DUELZ_AUDIT_INPUT__: unknown }).__DUELZ_AUDIT_INPUT__ = { events: ev };
      }, events);
      await ctx.addInitScript(
        ([g, p]) => {
          let held: { puzzles?: Record<string, unknown> } | undefined;
          Object.defineProperty(window, "__harness", {
            configurable: true,
            get: () => held,
            set: (v) => {
              held = v;
              if (held?.puzzles) held.puzzles[g as string] = p;
            },
          });
        },
        [game, pub] as const,
      );
    },
  );
  return { page, close: () => context.close() };
}

const GAMES = named.length ? named : ["rally", "beat"];
for (const game of GAMES) {
  const scenes = game === "rally" ? rallyScenes() : await beatScenes();
  for (const scene of scenes) {
    const only = opt("scene");
    if (only && only !== scene.name) continue;
    const pub = splitPuzzle(scene.puzzle as never).pub ?? scene.puzzle;
    for (const [w, h] of SIZES) {
      try {
        const { page, close } = await open(game, pub, scene.events, w, h);
        const start = Date.now();
        for (const shot of scene.shots) {
          const wait = shot.at * 1000 - (Date.now() - start);
          if (wait > 0) await page.waitForTimeout(wait);
          await page.screenshot({ path: `${OUT}/${game}-${scene.name}-${shot.name}-${w}x${h}${TWO_D ? "-2d" : ""}.png` });
          console.log(`${game} ${scene.name} ${shot.name} ${w}x${h}`);
        }
        await close();
      } catch (e) {
        console.log(`${game} ${scene.name} ${w}x${h}: ${String((e as Error).message).split("\n")[0]}`);
      }
    }
  }
}
await browser.close();
await server.close();
process.exit(0);
