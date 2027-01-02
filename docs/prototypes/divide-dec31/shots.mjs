/* Plays a made-up player's round through the real page and saves pictures of it.
 *   node docs/prototypes/divide-dec31/shots.mjs <out folder> [level=normal] [player=strong] [seed=1010] [ticks=190,412,505,521,540,556,1170,1186] */
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { play, PLAYERS } from "./players.js";
const { chromium } = createRequire(import.meta.url)("playwright");
const [, , dir, level = "normal", who = "strong", seed = "1010", ticks = "190,412,505,521,540,556,1170,1186"] = process.argv;
if (!dir) throw new Error("say which folder the pictures go in");
const inputs = [];
const end = play(Number(seed), level, PLAYERS[who], (s, i) => { if (i !== undefined) inputs.push([s.tick - 1, i]); });
console.log(end.ended, (end.endTick / 60).toFixed(1) + " s", globalThis.Divide.score(end));
const own = "/opt/pw-browsers/chromium"; // the cloud machines keep their own browser here
const browser = await chromium.launch(existsSync(own) ? { executablePath: own } : {}), page = await browser.newPage({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 2 });
await page.goto("file://" + fileURLToPath(new URL("index.html", import.meta.url)));
await page.waitForTimeout(500);
await page.evaluate(([s, l, i]) => globalThis.divideProto.start(s, l, i), [Number(seed), level, inputs]);
const until = (t) => page.evaluate((to) => { let r; do r = globalThis.divideProto.run(1); while (r.tick < to && r.mode === "play"); return r; }, t);
for (const t of ticks.split(",").map(Number)) { await until(t); await page.screenshot({ path: `${dir}/divide-${String(t).padStart(4, "0")}.png` }); }
await page.evaluate(() => { for (let i = 0; i < 9000 && globalThis.divideProto.run(1).mode !== "over"; i++); });
await page.screenshot({ path: `${dir}/divide-result.png` });
await browser.close();
