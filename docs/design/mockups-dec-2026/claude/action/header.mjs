// node header.mjs <game id> <seconds into the round> <progress 0–1 | -> <out.png> [WxH] : the app's own header, photographed.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const [game, secs, at, out, size = "390x844"] = process.argv.slice(2);
const [width, height] = size.split("x").map(Number);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor: 2 })).newPage();
await p.clock.install({ time: new Date("2026-12-22T12:00:00Z") });
await p.goto(`http://127.0.0.1:5190/practice?game=${game}`, { timeout: 90000 });
const ready = p.getByRole("button", { name: /ready/i }).first();
await ready.waitFor({ timeout: 90000 });
await ready.click();
await p.locator(".game-frame-header .game-timer").first().waitFor({ timeout: 60000 });
await p.clock.runFor(4000);
await p.clock.fastForward(Number(secs) * 1000);
await p.clock.runFor(600);
if (at !== "-")
  await p.evaluate((at) => {
    const cell = (r, c) => `<rect class="${(r + c) % 2 ? "race-flag-light" : "race-flag-dark"}" x="${3 + c * 5}" y="${2 + r * 4.5}" width="5" height="4.5"/>`;
    const flag = `<svg class="race-strip-flag" viewBox="0 0 16 22" width="16" height="22"><rect class="race-flag-pole" x="1" y="2" width="1.6" height="19"/>${[0, 1, 2].flatMap((r) => [0, 1].map((c) => cell(r, c))).join("")}</svg>`;
    document.querySelector(".game-frame-left").insertAdjacentHTML("beforeend", `<div class="game-frame-line"><div class="game-frame-line-slot"><div class="race-strip"><span class="race-strip-track"><span class="race-strip-dot" data-me style="--racer-at:${at};--racer-colour:#3E68C9"></span></span>${flag}</div></div></div>`);
  }, Number(at));
await p.clock.runFor(300);
await p.screenshot({ path: out, clip: { x: 0, y: 0, width, height: 52 } });
await b.close();
