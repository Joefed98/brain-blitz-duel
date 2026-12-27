/**
 * The Captain and each of the cast standing at the 40 px size, for the build sheets (docs/cast/README.md). A tool, not a check.
 *
 *   bun scripts/shots/cast-stills.ts [--out=<dir>]
 */
import { mkdirSync, writeFileSync } from "node:fs";

import { chromium } from "playwright";

import { CHARACTER_IDS } from "../../src/lib/arcade/cast/cast";
import { startHarnessServer } from "./downhill-harness-server";

const OUT = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? ".shots/cast";
mkdirSync(OUT, { recursive: true });
const { server, origin } = await startHarnessServer({ name: "cast-stills", entry: "scripts/cast/page.ts" });
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const page = await browser.newPage();
await page.goto(`${origin}/cast-stills.html`);
await page.waitForFunction(() => "castCheck" in window, null, { timeout: 60_000 });
for (const who of [null, ...CHARACTER_IDS])
  for (const [name, height, w, h] of [["40px", 40, 95, 160], ["large", 200, 220, 260]] as const) {
    const url = await page.evaluate((a) => (window as unknown as { castCheck: { still: (...x: unknown[]) => Promise<string> } }).castCheck.still(...a), [who, "front", height, w, h]);
    writeFileSync(`${OUT}/standing-${name}-${who ?? "captain"}.png`, Buffer.from(url.split(",")[1]!, "base64"));
  }
await browser.close();
await server.close();
process.exit(0);
