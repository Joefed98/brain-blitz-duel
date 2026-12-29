/**
 * Review frames for the December 2026 looks build, Pattern part A (docs/build-dec-2026/): the live practice screen of
 * each game on a real deal at each level, mid-play, then the finish and the performance box, at the signed sizes.
 * A tool, not a check. The deals are seeded, so two runs draw the same boards.
 *
 *   bun scripts/shots/pattern-a-looks.ts <games…> [--out=.shots/pattern-a] [--levels=easy,normal,hard,expert]
 *       [--sizes=375x667,390x844] [--scenes=play,win,loss,box-win,box-loss] [--at=0.1,0.4,0.7,1] [--seed=41] [--dpr=1]
 *       [--reduced] [--url=<origin of a running --serve>]
 *   bun scripts/shots/pattern-a-looks.ts --serve [--port=5199]      (keeps the harness server up between runs)
 *
 * Each game's mid-play position is set by real inputs or the stage's own dev hook (`window.__joulzLook`, development
 * only), never by touching a deal. The finish and box are driven through the shared round-end moment (moment.ts).
 */
import { existsSync, mkdirSync } from "node:fs";
import type { Browser } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS } from "../theme-screens";
import { openLook } from "./pattern-a-open";
import { BOX_EXAMPLES } from "./pattern-a-box-examples";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = opt("out") ?? ".shots/pattern-a";
const GAMES = args.filter((a) => !a.startsWith("--"));
const LEVELS = (opt("levels") ?? "easy,normal,hard,expert").split(",");
const SCENES = (opt("scenes") ?? "play").split(",");
const AT = (opt("at") ?? "0.08,0.35,0.65,1").split(",").map(Number);
const SEED = Number(opt("seed") ?? 41);
const DPR = Number(opt("dpr") ?? 1);
const REDUCED = args.includes("--reduced");
const SIZES = (opt("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
mkdirSync(OUT, { recursive: true });
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");

const URL_ = opt("url");
const server = URL_ ? { origin: URL_, close: async () => undefined } : await startSafeAreaServer({ cacheDir: "node_modules/.vite-pattern-a", buildId: "pattern-a" });
if (args.includes("--serve")) {
  console.log(server.origin);
  await new Promise(() => undefined);
}
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });

async function shoot(game: string, level: string, [w, h]: [number, number], scene: string): Promise<void> {
  const base = `${OUT}/${game}-${level}-${w}x${h}`;
  const { page, errors, look, close } = await openLook(browser, server.origin, game, level, w, h, { seed: SEED, dpr: DPR, reduced: REDUCED });
  try {
    if (scene === "start") await page.screenshot({ path: `${base}-start.png` });
    else if (scene === "play" || scene === "kept") {
      const ok = await look(scene === "play" ? "mid" : "kept");
      await page.screenshot({ path: `${base}-${scene}.png` });
      if (!ok) console.log(`${game}: no look hook`);
    } else {
      const kind = scene.endsWith("win") ? "win" : "loss";
      await look(kind === "win" ? "solved" : "near");
      const mount = "/scripts/shots/round-end-mount.tsx";
      if (scene.startsWith("box")) {
        await page.evaluate(async ([m, g, k, ex]) => {
          const mod = await import(/* @vite-ignore */ m as string);
          await mod.mountBox(g, k, ex);
        }, [mount, game, kind, BOX_EXAMPLES[game]?.[kind]] as const);
        await page.waitForTimeout(2600);
        await page.screenshot({ path: `${base}-${scene}.png` });
      } else {
        for (const at of AT) {
          await page.evaluate(async ([m, g, k, a]) => {
            const mod = await import(/* @vite-ignore */ m as string);
            await mod.freezeFinish(g, k, a);
          }, [mount, game, kind, at] as const);
          await page.waitForTimeout(260);
          await page.screenshot({ path: `${base}-${scene}-${Math.round(at * 100)}.png` });
        }
      }
    }
    if (errors.length) console.log(`${game} ${level} ${scene} page errors: ${[...new Set(errors)].join(" | ")}`);
  } finally {
    await close();
  }
}

const jobs = GAMES.flatMap((game) => LEVELS.flatMap((level) => SIZES.flatMap((size) => SCENES.map((scene) => ({ game, level, size, scene })))));
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { game, level, size, scene } = job;
      try {
        await shoot(game, level, size, scene);
      } catch (e) {
        console.log(`${game} ${level} ${size.join("x")} ${scene}: ${String((e as Error).message).split("\n").slice(0, 2).join(" ")}`);
      }
    }
  }),
);
await browser.close();
await server.close();
process.exit(0);
