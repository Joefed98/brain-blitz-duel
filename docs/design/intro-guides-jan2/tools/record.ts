/**
 * Records the six guides' clips on the app's real play screens into ../clips/<game>.json. It uses the app's own recorder
 * (scripts/staged-demos/lib.ts) as it is, with the scripts in ../plays/ and nothing written outside this folder.
 *
 *   bun scripts/staged-demos-serve.ts 5397                                  the app on a throwaway local database
 *   bun docs/design/intro-guides-jan2/tools/record.ts breaker [--verbose]   one game
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";

import { usesArcadeClock } from "../../../../src/lib/duel/catalogue";
import type { PuzzleType } from "../../../../src/lib/duel/types";
import type { StagedDemoLog } from "../../../../src/lib/demo/staged";
import { ONBOARDING_KEY } from "../../../../src/lib/onboarding";
import { Driver, describe } from "../../../../scripts/staged-demos/lib";

/** What a play notes beside its clips (boxes in fractions of the play region, ticks): the camera and the marks read them. */
export type Notes = Record<string, unknown>;
/** A play may hand back an ending: clips played on in the sim alone, added to the finished log. */
export type GuidePlay = (d: Driver, notes: Notes) => Promise<void | ((log: StagedDemoLog) => void)>;

const args = process.argv.slice(2);
const url = args.find((a) => a.startsWith("--url="))?.slice(6) ?? "http://127.0.0.1:5397";
const games = args.filter((a) => !a.startsWith("--"));
const here = resolve(import.meta.dir, "..");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let failed = 0;
for (const game of games) {
  const { default: play } = (await import(`${here}/plays/${game}.ts`)) as { default: GuidePlay };
  const engine = usesArcadeClock(game as PuzzleType);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await context.addInitScript(
    ({ key, engine }) => {
      localStorage.setItem(key, "1");
      Object.defineProperty(Event.prototype, "timeStamp", { configurable: true, get: () => performance.now() });
      if (!engine) return;
      // Nothing looks at an arcade round while it is recorded.
      const off = (proto: object | undefined, names: string[]) => {
        for (const name of names) if (proto && name in proto) Object.defineProperty(proto, name, { configurable: true, writable: true, value: () => undefined });
      };
      off(globalThis.CanvasRenderingContext2D?.prototype, ["drawImage", "fill", "stroke", "fillRect", "strokeRect", "fillText", "strokeText"]);
    },
    { key: ONBOARDING_KEY, engine },
  );
  const page = await context.newPage();
  const notes: Notes = {};
  try {
    const d = new Driver(page, await context.newCDPSession(page), url, game as PuzzleType, args.includes("--verbose"));
    if (d.engine) await page.clock.install();
    await d.wire();
    await d.open();
    const ending = await play(d, notes);
    const fixture = await d.finish();
    ending?.(fixture.log);
    writeFileSync(`${here}/clips/${game}.json`, `${JSON.stringify({ game, puzzle: fixture.puzzle, stamps: fixture.stamps, log: fixture.log, notes })}\n`);
    console.log(`recorded ${describe(fixture)}`);
  } catch (error) {
    failed++;
    console.log(`FAILED ${game}: ${error instanceof Error ? error.message : String(error)}`);
  }
  await context.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
