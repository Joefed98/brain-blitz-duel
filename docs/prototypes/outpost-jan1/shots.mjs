/* Plays the page by touch in a phone-sized browser and saves pictures.   NODE_PATH=$(npm root -g) node shots.mjs <out folder> [width] [height] [level] [seed] */
import { createRequire } from "node:module"; import { createServer } from "node:http"; import { readFileSync, existsSync } from "node:fs";
const { chromium } = createRequire(process.env.NODE_PATH + "/")("playwright");
const [out = ".", w = 390, h = 760, level = "normal", seed = ""] = process.argv.slice(2), dir = new URL(".", import.meta.url).pathname;
const T = { html: "text/html", js: "text/javascript", css: "text/css", webp: "image/webp", mp3: "audio/mpeg", woff2: "font/woff2" };
const srv = createServer((q, r) => { const f = dir + (q.url === "/" ? "index.html" : q.url.slice(1).split("?")[0]); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[f.split(".").pop()] || "text/plain" }); r.end(readFileSync(f)); }).listen(0);
const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(), bad = [];
p.on("pageerror", (e) => bad.push(String(e))); p.on("console", (m) => m.type() === "error" && bad.push(m.text()));
await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForTimeout(700);
const shot = (n) => p.screenshot({ path: `${out}/${w}x${h}-${level}-${n}.png` });
await p.evaluate(([l, s]) => OUTPOST.load(s ? +s : DEALS[l][0][0], l), [level, seed]); await p.waitForTimeout(300); await shot("0-brief");
await p.tap("#start"); await p.waitForTimeout(400);
const spotAt = (i) => p.evaluate((i) => { const s = OUTPOST.G.D.valley.spots[i], v = OUTPOST.V, r = document.getElementById("c").getBoundingClientRect(); return [r.left + v.x0 + s.x * v.S, r.top + v.y0 + (s.y - 4) * v.S]; }, i);
// The moves come from the good made-up player's round on the same deal, done by tapping what a thumb would tap.
import { playRound } from "./players.mjs";
const plan = playRound(await p.evaluate(() => OUTPOST.G.D.seed), level, process.env.WHO || "good").log; let n = 0, fights = 0, done = 0, missed = 0;
for (const [tick, a] of plan) {
  while (await p.evaluate((t) => OUTPOST.G.phase !== "over" && OUTPOST.G.tick < t, tick)) { await p.waitForTimeout(30); }
  const was = await p.evaluate(() => [OUTPOST.G.log.length, OUTPOST.G.phase, OUTPOST.G.wave]); if (was[1] === "over") break;
  if (a.do === "go" || a.do === "bridge") { await p.tap("#go"); if (a.do === "bridge" && fights++ < 2) { await p.waitForTimeout(700); await shot("3-bridge" + fights); } }
  else {
    const open = await p.evaluate(() => OUTPOST.u.spot); if (open !== a.spot) { const [x, y] = await spotAt(a.spot); await p.touchscreen.tap(x, y); await p.waitForTimeout(60); }
    if (n++ === 0 || n === 5) await shot("1-spot" + n); if (a.do === "up" && !done) { await shot("2-upgrade"); done = 1; }
    const sel = a.do === "build" ? `.card[data-k=${a.k}]` : `.path[data-p="${a.path}"]`; await p.tap(sel).catch(() => {}); await p.waitForTimeout(40);
  }
  const now = await p.evaluate(() => OUTPOST.G.log.length); if (now === was[0]) missed++;
  if (was[2] >= 3 && !fights.x) { await p.waitForTimeout(200); await shot(`4-wave${was[2] + 1}`); }
}
while (await p.evaluate(() => OUTPOST.G.phase !== "over")) await p.waitForTimeout(200);
await p.waitForTimeout(1500); await shot("5-end");
const r = await p.evaluate(() => { const { G, O } = OUTPOST; return { score: O.score(G), again: O.score(O.replay(G.D.seed, G.D.level, G.log)).total, secs: G.tick / 30, wide: document.documentElement.scrollWidth > innerWidth }; });
console.log(JSON.stringify({ w, h, level, taps: plan.length, missed, ...r, errors: bad })); await b.close(); srv.close();
