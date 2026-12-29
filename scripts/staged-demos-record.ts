/**
 * Records staged intro demos (scripts/staged-demos/lib.ts) into scripts/fixtures/staged-demos/<game>.json. A tool, not a
 * check.
 *
 *   bun scripts/staged-demos-record.ts <game ...> [--url=http://127.0.0.1:5397] [--verbose] [--look [--shots=<dir>]]
 *
 * `--look` records nothing: it opens the round, saves a screenshot and prints what there is to touch and the state.
 *
 * The dev server is one already running (bun scripts/pattern-demos-serve.ts [port]: a throwaway local database); it never
 * starts its own. Then watch it: bun scripts/staged-demos-watch.ts <game ...>.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

import { usesArcadeClock } from "../src/lib/duel/catalogue";
import type { PuzzleType } from "../src/lib/duel/types";
import { ONBOARDING_KEY } from "../src/lib/onboarding";
import { describe, Driver, FIXTURE_DIR, fixturePath, VIEW, type Play } from "./staged-demos/lib";

const args = process.argv.slice(2);
const url = (args.find((a) => a.startsWith("--url="))?.slice(6) ?? process.env["DEMOS_URL"] ?? "http://127.0.0.1:5397").replace(/\/+$/, "");
const look = args.includes("--look");
const verbose = args.includes("--verbose");
const games = args.filter((a) => !a.startsWith("--"));
if (!games.length) throw new Error("name the games to record");
mkdirSync(FIXTURE_DIR, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env["CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let failed = 0;
try {
  for (const game of games) {
    const { default: play } = look ? { default: async () => undefined } : ((await import(`./staged-demos/games/${game}.ts`)) as { default: Play });
    const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    await context.addInitScript((key) => {
      try {
        localStorage.setItem(key, "1");
      } catch {
        /* none */
      }
      // A touch's own time follows the page's clock, stopped with it (a flick's speed is read from it).
      Object.defineProperty(Event.prototype, "timeStamp", { configurable: true, get: () => performance.now() });
    }, ONBOARDING_KEY);
    // Nothing looks at an arcade round while it is recorded, and painting it in software is most of the time it takes.
    if (!look && usesArcadeClock(game as PuzzleType))
      await context.addInitScript(() => {
        const off = (proto: object | undefined, names: string[]) => {
          for (const name of names) if (proto && name in proto) Object.defineProperty(proto, name, { configurable: true, writable: true, value: () => undefined });
        };
        off(globalThis.CanvasRenderingContext2D?.prototype, ["drawImage", "fill", "stroke", "fillRect", "strokeRect", "fillText", "strokeText"]);
        for (const gl of [globalThis.WebGLRenderingContext?.prototype, globalThis.WebGL2RenderingContext?.prototype]) off(gl, ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements"]);
      });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e.message).split("\n")[0]!));
    try {
      const driver = new Driver(page, await context.newCDPSession(page), url, game as PuzzleType, verbose);
      if (driver.engine) await page.clock.install();
      await driver.wire();
      await driver.open();
      if (look) {
        await driver.look(`${args.find((a) => a.startsWith("--shots="))?.slice(8) ?? "/tmp"}/look-${game}.png`);
        continue;
      }
      await play(driver);
      const fixture = await driver.finish();
      writeFileSync(fixturePath(game), `${JSON.stringify(fixture)}\n`);
      console.log(`recorded ${describe(fixture)}`);
      if (errors.length) console.log(`  page errors: ${[...new Set(errors)].slice(0, 3).join(" | ")}`);
    } catch (error) {
      failed++;
      console.log(`FAILED ${game}: ${error instanceof Error ? error.message : String(error)}`);
      await page.screenshot({ path: `/tmp/staged-${game}-failed.png`, timeout: 5000 }).catch(() => undefined);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
