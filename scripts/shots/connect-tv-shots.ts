/**
 * Photographs the TV's three pages of Connect a TV at 1920 × 1080, for the sheets in docs/design/rooms-tv/ (a design tool, not a check).
 *   bun scripts/shots/connect-tv-shots.ts [--out=.shots/connect-tv] [--origin=<a harness server already running>]
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { giveRoom, openTvPage, tvLobby } from "../room-features/tv-page";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = arg("out") ?? ".shots/connect-tv";
mkdirSync(OUT, { recursive: true });
const running = arg("origin");
const server = running ? { origin: running, close: async () => undefined } : await startSafeAreaServer({ cacheDir: "node_modules/.vite-room-features", buildId: "shots" });
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const shoot = async (kind: "party" | "classic", waiting: boolean) => {
  const page = await openTvPage(browser, server.origin);
  await page.waitForSelector('[data-tv-pair="waiting"] [data-tv-pair-code]', { timeout: 30_000, state: "attached" });
  await page.waitForTimeout(700);
  if (waiting) await page.screenshot({ path: `${OUT}/tv-waiting-1920x1080.png` });
  await giveRoom(page, tvLobby(), "B4T9WH", kind);
  await page.waitForSelector('[data-tv-pair="connected"]', { timeout: 20_000 });
  await page.waitForTimeout(1_500);
  if (waiting) await page.screenshot({ path: `${OUT}/tv-connected-1920x1080.png` });
  await page.evaluate(() => void ((window as unknown as Record<string, unknown>)["__harnessTvFail"] = true));
  await page.waitForSelector('[data-tv-pair="lost"]', { timeout: 30_000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/tv-lost-${kind}-1920x1080.png` });
  await page.context().close();
};
await Promise.all([shoot("party", true), shoot("classic", false)]);
await browser.close();
await server.close();
process.exit(0);
