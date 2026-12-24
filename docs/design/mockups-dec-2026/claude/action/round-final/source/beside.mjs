// node beside.mjs : each game's mid-play, the current picture beside the corrected one, at both phone sizes: <game>/review-fix/mid-current-beside-new.jpg.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = join(dirname(fileURLToPath(import.meta.url)), "../.."), repo = join(root, "../../../../.."), font = readFileSync(join(repo, "public/fonts/archivo-var-latin.woff2")).toString("base64");
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const only = process.argv.slice(2);
for (const [id, name] of [["flip", "Roofbound"], ["ricochet", "Moon Climb"], ["swing", "Grappler"], ["nightshift", "Night Shift"]]) {
  if ((only.length && !only.includes(id)) || !existsSync(join(root, id, "review-fix/mid-390x844.jpg"))) continue;
  const old = id === "flip" ? "flip/review-fix/magenta" : `${id}/round-final`, pic = (d, w, h) => `<img width=${w} height=${h} src="data:image/jpeg;base64,${readFileSync(join(root, d, `mid-${w}x${h}.jpg`)).toString("base64")}">`;
  const pair = (w, h) => `<section><h2>${w} × ${h}</h2><div><figure>${pic(old, w, h)}<figcaption>${id === "flip" ? "Magenta, replaced" : "Current"}</figcaption></figure><figure>${pic(id + "/review-fix", w, h)}<figcaption>New</figcaption></figure></div></section>`;
  const p = await b.newPage({ viewport: { width: 1800, height: 1000 }, deviceScaleFactor: 2 });
  await p.setContent(`<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${font});font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0}body{width:1800px;padding:52px 56px;background:#2B3346;color:#F3F6FF;font:600 22px/1.3 A}h1{font:800 48px/1 A;margin-bottom:30px}h2{font:700 24px/1 A;margin-bottom:18px}main{display:flex;justify-content:space-between;align-items:flex-start}
section>div{display:flex;gap:24px}img{display:block;border-radius:22px}figcaption{margin-top:12px}</style><h1>${name}, mid-play</h1><main>${pair(390, 844)}${pair(375, 667)}</main>`);
  await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
  await p.screenshot({ path: join(root, id, "review-fix/mid-current-beside-new.jpg"), type: "jpeg", quality: 92, fullPage: true }); await p.close(); console.log(id);
}
await b.close();
