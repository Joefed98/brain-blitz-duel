// Photographs the screen, then the sheet for Joe's pick: node pick.mjs   (serve.mjs must be running)
import { chromium } from "playwright";
const at = "http://127.0.0.1:5300/docs/design/mockups-dec-2026/claude/strategy/bubble-round-2/source/", out = new URL("../", import.meta.url).pathname;
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const shot = async (url, viewport, file, full) => { const p = await b.newPage({ viewport, deviceScaleFactor: 2 }); p.on("pageerror", (e) => { console.log("ERR", e.message); process.exitCode = 1; }); await p.goto(at + url); await p.waitForSelector("body[data-ready]", { timeout: 50000 }); for (const f of p.frames().slice(1)) await f.waitForSelector("body[data-ready]", { timeout: 50000 }); await p.screenshot({ path: out + file, type: "jpeg", quality: 94, fullPage: full }); console.log("wrote", file); };
await shot("bubble.html?f=mid", { width: 390, height: 844 }, "mid-a-and-b.jpg");
await shot("pick.html", { width: 1000, height: 700 }, "sheet.jpg", true); await b.close();
