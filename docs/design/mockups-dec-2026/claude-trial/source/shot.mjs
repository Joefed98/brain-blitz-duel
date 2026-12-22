// Photographs the mockup pages. node shot.mjs <game> <frame[,frame…]> [--out=dir] [--dpr=2] [--port=5300]
import { chromium } from "playwright";
const [game, frames, ...rest] = process.argv.slice(2);
const opt = (n, d) => rest.find((a) => a.startsWith(`--${n}=`))?.split("=")[1] ?? d;
const out = opt("out", new URL(`../${game}/`, import.meta.url).pathname), dpr = Number(opt("dpr", 2));
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
await Promise.all(frames.split(",").map(async (f) => {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr });
  let bad; const err = new Promise((k) => (bad = k)); p.on("pageerror", (e) => { console.log(f, "ERR", (e.stack ?? e.message).slice(0, 500)); bad(); }); p.on("response", (r) => { if (r.status() >= 500) { console.log(f, r.status(), r.url()); bad(); } }); p.on("console", (m) => { if (m.type() === "error" && !/404/.test(m.text()) || opt("log", 0)) console.log(f, m.text().slice(0, 300)); });
  await p.goto(`http://127.0.0.1:${opt("port", 5300)}/docs/design/mockups-dec-2026/claude-trial/source/${game}.html?f=${f}&ss=${dpr}`);
  await Promise.race([err, p.waitForSelector("body[data-ready]", { timeout: Number(opt("wait", 60)) * 1000 }).catch(() => console.log(f, "NOT READY"))]);
  await p.screenshot({ path: `${out}/${f}.jpg`, type: "jpeg", quality: 94 }); console.log("wrote", f); await p.close();
}));
await b.close();
