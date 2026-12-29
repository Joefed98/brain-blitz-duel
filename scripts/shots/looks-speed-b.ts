/**
 * The Speed B looks build's pictures (Dec 2026): each game in the state its signed picture shows, at 390 × 844 and 375 × 667.
 *
 *   bun scripts/shots/looks-speed-b.ts <game> --out=<dir> [--shots=play:normal,win@0.62,box-win] [--sizes=390x844,375x667] [--ratio=1]
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

import { newGamesPage } from "./new-games-page";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const game = args.find((a) => !a.startsWith("--"))!;
const out = opt("out", ".");
const shots = opt("shots", "play:easy,play:normal,play:hard,play:expert,win@0.5,win@1,loss@0.5,loss@1,box-win,box-loss").split(",");
const sizes = opt("sizes", "390x844,375x667").split(",").map((s) => s.split("x").map(Number) as [number, number]);
mkdirSync(out, { recursive: true });

const { origin, close } = await newGamesPage("/looks-speed-b.html", "scripts/shots/looks-speed-b-page.tsx");
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
try {
  await Promise.all(sizes.map(async ([width, height]) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(opt("ratio", "1")) });
    page.on("pageerror", (e) => console.log(`page error: ${e.message}`));
    for (const shot of shots) {
      const [, view, level = "normal", at = "1"] = /^([a-z-]+)(?::(\w+))?(?:@([\d.]+))?$/.exec(shot)!;
      await page.goto(`${origin}/looks-speed-b.html?game=${game}&view=${view}&level=${level}&at=${at}`, { waitUntil: "load", timeout: 120_000 });
      await page.waitForFunction(() => document.body.dataset["ready"] === "1", undefined, { timeout: 60_000 });
      if (view === "play") await page.waitForTimeout(350); // a card's turn
      await page.screenshot({ path: `${out}/${game}-${view}-${level}${shot.includes("@") ? `-${at}` : ""}-${width}x${height}.png` });
    }
  }));
} finally {
  await browser.close();
  await close();
}
