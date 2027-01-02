/**
 * Draws each party game's picture for the round's intro, from the game itself: `bun scripts/party/stills.ts [game…]` into
 * public/party/<game>.webp, after a change to how its field looks. No names and no words.
 */
import { rmSync } from "node:fs";
import { chromium } from "playwright";
import { PARTY_TYPES, type PartyType } from "../../src/lib/party/catalogue";
import { startTheatre } from "./theatre/server";

/** A good moment of each: how many play, the seed and the tick. */
const MOMENTS: Readonly<Record<PartyType, readonly [n: number, seed: number, tick: number]>> = {
  offbalance: [8, 3, 1_300], ringout: [8, 3, 1_100], joinstorm: [8, 3, 1_400], jumpstart: [6, 3, 1_500], lastfloor: [6, 3, 760], hotpotato: [7, 3, 900], brink: [6, 3, 560],
  goldgrab: [6, 3, 900], deadstill: [6, 3, 900], deflect: [6, 3, 1_500], blastmaze: [6, 3, 1_500], spitfire: [6, 3, 1_500], goingup: [8, 3, 860], bluff: [8, 3, 900], decoys: [8, 3, 1_500],
};
const named = process.argv.slice(2);
const { origin, close } = await startTheatre();
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const type of PARTY_TYPES.filter((t) => !named.length || named.includes(t))) {
  const [n, seed, tick] = MOMENTS[type];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on("pageerror", (e) => console.log(type, e.message));
  await page.goto(`${origin}/theatre.html?view=tv&game=${type}&n=${n}&seed=${seed}&seat=0`, { timeout: 90_000 });
  await page.waitForFunction(() => "theatre" in window, null, { timeout: 90_000 });
  await page.evaluate(async (at) => {
    const { theatre } = window as never as { theatre: { ready: boolean; draw(t: number): void } };
    for (let i = 0; i < 400 && !theatre.ready; i++) {
      theatre.draw(Math.max(0, at - 60));
      await new Promise((r) => setTimeout(r, 100));
    }
    for (let k = 60; k >= 0; k -= 3) theatre.draw(Math.max(0, at - k));
  }, tick);
  await page.addStyleTag({ content: ".tvp-name, .tvp-call { display: none !important; }" });
  const png = `public/party/${type}.png`;
  await page.screenshot({ path: png });
  await page.close();
  const made = Bun.spawnSync(["ffmpeg", "-loglevel", "error", "-y", "-i", png, "-vf", "scale=640:360:flags=lanczos", "-quality", "82", `public/party/${type}.webp`]);
  if (made.exitCode) throw new Error(made.stderr.toString());
  rmSync(png);
}
await browser.close();
await close();
