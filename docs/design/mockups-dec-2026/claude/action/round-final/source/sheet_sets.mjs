// node sheet_sets.mjs : one sheet a game, from the finished 2D screens in <game>/review-fix/.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = join(dirname(fileURLToPath(import.meta.url)), "../.."), repo = join(root, "../../../../..");
const SHOTS = [["start", "Start"], ["mid", "Mid-play"], ["win-1", "Win, beginning"], ["win-2", "Win, peak"], ["win-3", "Win, end"], ["loss-1", "Loss, beginning"], ["loss-2", "Loss, peak"], ["loss-3", "Loss, end"]];
const GAMES = {
  ricochet: ["Moon Climb", "Changed from today: the same straight-on shaft, redrawn so ice, moss, vines and stone are told apart at a glance, because the wall decides the next jump. The moon is the main light, the pagodas sink into the mist, and the Captain is twice the size."],
  swing: ["Grappler", "Changed from today: the same side-on jungle in clean layers, quiet at the back and bright at the front, so the Captain, his bending vine and the gold rings stand out."],
  nightshift: ["Night Shift", "Changed from today: still straight from above, but the bank is properly dark, so light means danger. The only lit floor is floor where he is caught, crates and walls cut the beam, and a thin cyan edge keeps the Captain in sight."],
};
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), font = readFileSync(join(repo, "public/fonts/archivo-var-latin.woff2")).toString("base64");
for (const [id, [name, why]] of Object.entries(GAMES)) {
  const row = (w, h) => `<div class=r>${SHOTS.map(([n, t]) => `<figure><img width=${w} height=${h} src="data:image/jpeg;base64,${readFileSync(join(root, id, "review-fix", `${n}-${w}x${h}.jpg`)).toString("base64")}"><figcaption>${t}</figcaption></figure>`).join("")}</div>`;
  const p = await b.newPage({ viewport: { width: 3500, height: 1000 }, deviceScaleFactor: 1 });
  await p.setContent(`<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${font});font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0}body{width:3500px;padding:72px 64px;background:#2B3346;color:#F3F6FF;font:550 30px/1.4 A}h1{font:800 76px/1 A}h2{font:750 38px/1 A;margin:64px 0 28px}p{max-width:2300px;margin-top:22px;color:#DCE4F6}
.r{display:flex;gap:36px}figure img{display:block;border-radius:26px}figcaption{margin-top:14px;font:600 25px/1.3 A;color:#E3E9F8}</style><h1>${name}</h1><p>${why}</p>
<h2>390 × 844, play area 390 × 792 px</h2>${row(390, 844)}<h2>375 × 667, play area 375 × 615 px</h2>${row(375, 667)}`);
  await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
  await p.screenshot({ path: join(root, id, "review-fix", `${id}-sheet.jpg`), type: "jpeg", quality: 92, fullPage: true }); await p.close(); console.log(id);
}
await b.close();
