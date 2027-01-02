/** Draws the cast's portraits in every room colour into public/party/captain/: `bun scripts/party/portraits.ts` (after a change of cast or of its colours). */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { PLAYER_COLOURS } from "../../src/lib/duel/playerLook";
import { startTheatre } from "./theatre/server";

const out = "public/party/captain";
mkdirSync(out, { recursive: true });
const { origin, close } = await startTheatre("party-portraits");
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 300, height: 300 } });
page.on("pageerror", (e) => console.log(e.message));
await page.goto(`${origin}/theatre.html?portraits`);
await page.waitForFunction(() => (window as never as { theatre?: { ready: boolean } }).theatre?.ready, null, { timeout: 60_000 });
for (const [i] of PLAYER_COLOURS.entries()) {
  const url = await page.evaluate((n) => (window as never as { theatre: { portrait(c: number): string } }).theatre.portrait(n), i);
  const png = `${out}/${i}.png`;
  writeFileSync(png, Buffer.from(url.split(",")[1]!, "base64"));
  const made = Bun.spawnSync(["ffmpeg", "-loglevel", "error", "-y", "-i", png, "-vf", "scale=150:150:flags=lanczos", "-quality", "84", `${out}/${i}.webp`]);
  if (made.exitCode) throw new Error(made.stderr.toString());
  rmSync(png);
}
await browser.close();
await close();
