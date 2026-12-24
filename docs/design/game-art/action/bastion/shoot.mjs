// node shoot.mjs "<query>" out.png [more pairs…]
import { createRequire } from "node:module"; const { chromium } = createRequire(process.cwd() + "/")("playwright");
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const a = process.argv.slice(2);
for (let i = 0; i < a.length; i += 2) { const p = await b.newPage({ viewport: { width: 400, height: 400 } }); let bad; const err = new Promise((k) => (bad = k)); p.on("pageerror", (e) => { console.log("ERR", e.name, e.message, String(e.stack).slice(0, 700)); bad(); }); p.on("response", (x) => { if (x.status() >= 500) bad(); if (x.status() >= 400 && !/favicon/.test(x.url())) console.log(x.status(), x.url()); }); p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log(m.text().slice(0, 300)); });
  await p.goto(`http://127.0.0.1:5300/docs/design/mockups-dec-2026/claude/action/source/iron.html?${a[i]}`);
  await Promise.race([err, p.waitForSelector("body[data-ready]", { timeout: 45000 }).catch(() => console.log("NOT READY"))]);

  const url = await p.evaluate(() => window.PNG); const { writeFileSync } = await import("node:fs"); writeFileSync(a[i + 1], Buffer.from(url.split(",")[1], "base64")); console.log("wrote", a[i + 1], await p.evaluate(() => [window.WIRE, window.BOARDS, window.BAGN, window.HOGS, window.RUNS].join())); const mz = await p.evaluate(() => window.MUZ ?? null); if (mz) writeFileSync(a[i + 1] + ".json", JSON.stringify(mz)); await p.close(); }
await b.close();
