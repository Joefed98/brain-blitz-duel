/** Review only. Two phone-sized PlayerCard pages per take and a motion strip from the same browser animations.
 * bun scripts/shots/captain-shop-dec26.ts OUT [base commit]
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { CHROMIUM, harnessPage, startHarnessServer } from "../player-card-lib";
import { FRAME_WINDOWS } from "../../src/design/identity/card/frameWindows.data";
import { STILLS } from "./shop-stills";
import { COSMETICS_MOTION_CSS } from "../../src/design/identity/liveArt";

const out = resolve(process.argv[2]!);
const ref = process.argv[3] ?? "580bb7eefa3ff1f4bf2b941aaf76115231608e38";
const items = [
  ["card-art.tier.charge", "Charge"], ["card-art.lava", "Lava"], ["card-art.maple-dusk", "Maple Dusk"], ["card-art.frost", "Frost"],
  ["frame.s1-surge", "Season 1 Surge"], ["frame.championship", "Championship"], ["frame.firebird", "Firebird"], ["frame.gold", "Gold"],
] as const;
mkdirSync(out, { recursive: true });
const windows = { ...FRAME_WINDOWS };
const baseFile = out + "/baseWindows.ts";
writeFileSync(baseFile, execFileSync("git", ["show", ref + ":src/design/identity/card/frameWindows.data.ts"]));
const previous = (await import(baseFile)).FRAME_WINDOWS;
const server = startHarnessServer();
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  for (const [width, height] of [[375, 667], [390, 844]] as const) {
    const page = await browser.newPage({ viewport: { width, height } });
    const old = new Map<string, Buffer>();
    await page.route("**/previous/**", async route => {
      const path = new URL(route.request().url()).pathname.replace("/previous/", "public/").replace(/(frame|card-art)8\./, (_, kind) => kind + "7.");
      if (!old.has(path)) old.set(path, execFileSync("git", ["show", ref + ":" + path]));
      await route.fulfill({ contentType: "image/webp", body: old.get(path)! });
    });
    for (const state of ["Before", "After"]) {
      Object.assign(FRAME_WINDOWS, state === "Before" ? previous : windows);
      for (const start of [0, 4]) {
        const cards = items.slice(start, start + 4).map(([id, title]) => {
          let card = STILLS[id]!.html().replace("width:640px", "width:100%");
          if (state === "Before") card = card.replaceAll("/cosmetics/redrawn/", "/previous/cosmetics/redrawn/");
          return '<section><b>' + title + '</b>' + card + '</section>';
        }).join("");
        server.setPage(harnessPage('<main><header>' + state + '  ·  ' + width + ' × ' + height + '</header>' + cards + '</main>', {
          extraCss: COSMETICS_MOTION_CSS + "main{padding:0 16px;display:flex;height:100vh;flex-direction:column;justify-content:space-evenly}header{font:700 14px sans-serif;color:#fac661}b{display:block;margin-bottom:5px;font:600 13px sans-serif}section{min-width:0}",
        }));
        await page.goto(server.url, { waitUntil: "networkidle", timeout: 120000 });
        const key = [start ? "frames" : "cards", state, width].join("-");
        const motion = state === "After" && width === 375;
        for (let i = 0; i < (motion ? 48 : 1); i++) {
          await page.evaluate(ms => {
            for (const a of document.getAnimations()) {
              a.pause();
              a.currentTime = ms;
            }
          }, 400 + i * 125);
          await page.screenshot({ path: out + "/" + key + "-" + String(i).padStart(2, "0") + ".png" });
        }
        console.log(key, await page.evaluate(() => document.getAnimations().length));
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
  server.stop();
}
