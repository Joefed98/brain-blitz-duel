/**
 * Real local Practice recording on a stepped clock for time-critical puzzle demos.
 * The existing Driver captures the original touches and stage state. Take only
 * new revisions. Review the scratch file before adding it to staged-demos.
 * Usage: bun scripts/audit/perfect/record.ts truecolours <new file> [local port]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { ONBOARDING_KEY } from "../../../src/lib/onboarding";
import type { PuzzleType } from "../../../src/lib/duel/types";
import { Driver, describe, fixturePath, VIEW, type Play } from "../../staged-demos/lib";

class Stepped extends Driver {
  override async wait(ms: number) {
    await super.wait(0);
    if (ms > 0) await this.page.clock.runFor(ms);
  }
}
const game = process.argv[2] as PuzzleType;
const output = process.argv[3]!;
const port = Number(process.argv[4] ?? 5398);
const previous = JSON.parse(readFileSync(fixturePath(game), "utf8"));
const { default: play } = (await import(`../../staged-demos/games/${game}.ts`)) as { default: Play };
const browser = await chromium.launch({ executablePath: process.env["CHROMIUM"] ?? "/usr/bin/chromium" });
try {
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await context.addInitScript((key) => {
    if (location.protocol === "http:") localStorage.setItem(key, "1");
    Object.defineProperty(Event.prototype, "timeStamp", { configurable: true, get: () => performance.now() });
  }, ONBOARDING_KEY);
  await context.clock.install({ time: Date.now() });
  const page = await context.newPage();
  const driver = new Stepped(page, await context.newCDPSession(page), "http://127.0.0.1:" + port, game, true);
  if (driver.engine) throw Error("Use the engine recorder");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await driver.wire();
  let ready = false;
  const opening = driver.open().finally(() => {
    ready = true;
  });
  await page
    .getByRole("button", { name: /^(Ready|Play)$/ })
    .first()
    .waitFor();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 400));
  for (let i = 0; i < 180 && !ready; i++) {
    if (await page.locator("[data-game-stage]").count()) break;
    await page.clock.fastForward(100);
    await page.waitForTimeout(20);
  }
  await opening;
  for (let i = 0; i < 50 && (await page.locator("[data-start-hold]").count()); i++) await page.clock.runFor(30);
  await play(driver);
  const f = await driver.finish();
  if (errors.length) throw Error(errors.join("\n"));
  if (f.stamps === previous.stamps) throw Error("Already a recording for this revision");
  writeFileSync(output, JSON.stringify(f) + "\n", { flag: "wx" });
  console.log(describe(f));
} finally {
  await browser.close();
}
