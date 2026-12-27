/**
 * The Captain and each of the cast standing at the 40 px size, running Hundred Metres and in Crazy Golf's sweep, for the build sheets (docs/cast/README.md). A tool, not a check.
 *
 *   bun scripts/shots/cast-stills.ts [--out=<dir>]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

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
const ask = <T>(fn: string, ...args: unknown[]): Promise<T> => page.evaluate(([f, a]) => (window as unknown as { castCheck: Record<string, (...x: unknown[]) => Promise<never>> }).castCheck[f as string]!(...(a as unknown[])), [fn, args] as const);
const save = (name: string, url: string): void => writeFileSync(`${OUT}/${name}.png`, Buffer.from(url.split(",")[1]!, "base64"));
const golf = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: { type: string; puzzle: unknown; answer: string }[] }).runs.findLast((r) => r.type === "minigolf")!;
for (const who of [null, ...CHARACTER_IDS]) {
  for (const [name, height, w, h] of [["40px", 40, 95, 160], ["large", 200, 220, 260]] as const) save(`standing-${name}-${who ?? "captain"}`, await ask("still", who, "front", height, w, h));
  save(`sprint-${who ?? "captain"}`, await ask("runnerStill", who, 138, 160, 170));
  if (who) (await ask<string[]>("sweepStills", who, golf.puzzle, golf.answer, 0.45)).forEach((url, i) => save(`minigolf-${i ? who : "captain"}`, url));
}
await browser.close();
await server.close();
process.exit(0);
