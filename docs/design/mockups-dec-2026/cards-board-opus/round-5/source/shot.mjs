/* One quick picture of a screen while drawing: node shot.mjs out.png "game=tripeaks&state=mid" ["…" …]   (several are joined in a row) */
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const [out, ...qs] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--allow-file-access-from-files"] });
const shots = [];
for (const q of qs) {
  const u = new URLSearchParams(q), w = +(u.get("w") ?? 390), h = +(u.get("h") ?? 844);
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: +(process.env.DPR ?? 1) });
  p.on("pageerror", (e) => console.log("ERR", e.message, e.stack?.split("\n")[1]));
  await p.goto(`file://${fileURLToPath(new URL("page.html", import.meta.url))}?${q}`);
  await p.evaluate(() => document.fonts.ready);
  shots.push((await p.screenshot()).toString("base64"));
  await p.close();
}
const p = await b.newPage({ viewport: { width: 100, height: 100 } });
await p.setContent(`<body style="margin:0;display:inline-flex;gap:8px;background:#333">${shots.map((s) => `<img src="data:image/png;base64,${s}">`).join("")}</body>`);
await (await p.$("body")).screenshot({ path: out });
await b.close();
