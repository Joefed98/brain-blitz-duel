// node sheet_soldier.mjs <3D pictures dir> : draws the 2D heads and figures (soldier2d.js), saves them with the 3D pictures in pick/ (s1-* to s3-*), and lays out pick/soldier-helmet-1-2-or-3.png.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const here = dirname(fileURLToPath(import.meta.url)), pick = join(here, "../pick"), repo = join(here, "../../../../../..");
const V = ["s1", "s2", "s3"], VIEWS = ["three-quarter", "head-three-quarter", "head-front", "head-side"];
for (const v of V) { for (const n of VIEWS) copyFileSync(join(process.argv[2], `${v}-${n}.png`), join(pick, `${v}-${n}.png`)); copyFileSync(join(process.argv[2], `small-${v}-three-quarter.png`), join(pick, `small-${v}-three-quarter.png`)); }
const srv = createServer((q, r) => { if (q.url === "/") return r.setHeader("content-type", "text/html").end("<body></body>"); try { r.setHeader("content-type", "text/javascript"); r.end(readFileSync(join(here, q.url))); } catch { r.writeHead(404).end(); } }).listen(0);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), p = await b.newPage(); p.on("pageerror", (e) => console.log(e.stack)); await p.goto(`http://127.0.0.1:${srv.address().port}/`);
const pics = await p.evaluate(async (V) => {
  const m = await import("/soldier2d.js"), O = {}, make = (w, h, k, fn) => { const c = document.createElement("canvas"); c.width = w * k; c.height = h * k; const g = c.getContext("2d"); g.scale(k, k); fn(g); return c.toDataURL(); };
  for (const v of V) {
    O[`${v}-2d-three-quarter`] = make(504, 1013, 2, (g) => m.soldier(g, v));
    O[`${v}-2d-head-three-quarter`] = make(700, 600, 1.5, (g) => { g.scale(1 / 0.46, 1 / 0.46); g.translate(-114.4, -2.3); m.soldier(g, v); });
    O[`${v}-2d-head-front`] = make(700, 600, 1.5, (g) => { m.bustFront(g); m.headFront(g, v); });
    O[`small-${v}-2d-three-quarter`] = make(504, 1013, 280 / 925, (g) => m.soldier(g, v, { bold: 2 }));
  }
  return O;
}, V);
for (const [n, u] of Object.entries(pics)) writeFileSync(join(pick, n + ".png"), Buffer.from(u.split(",")[1], "base64"));
const pic = (n, h) => `<img src="data:image/png;base64,${readFileSync(join(pick, n + ".png")).toString("base64")}"${h ? ` style="height:${h}px"` : ""}>`, small = (n) => { const f = readFileSync(join(pick, n + ".png")); return pic(n, f.readUInt32BE(20) / 4); };
const T = { s1: ["1", "Wide visor", "Slots on the jaw, bolt on the ear, two-ring neck"], s2: ["2", "Deep visor", "Round vents, bolt on the forehead, smooth neck"], s3: ["3", "Stepped visor", "Slanted slots, large bolt on the side, ribbed neck"] };
const GROUNDS = ["radial-gradient(500px 200px at 50% 130%,#22408C,transparent 75%),linear-gradient(#0B1230,#101A44)", "linear-gradient(#8FC4EE,#E6EEF2)"];
const col = (v) => `<section><h2><b>${T[v][0]}</b><span>${T[v][1]}<i>${T[v][2]}</i></span></h2><div class=two><h3>3D</h3><h3>2D</h3></div>
<div class="two h">${pic(v + "-head-three-quarter")}${pic(v + "-2d-head-three-quarter")}${pic(v + "-head-front")}${pic(v + "-2d-head-front")}</div>
<div class="two f"><div>${pic(v + "-three-quarter", 830)}</div><div>${pic(v + "-2d-three-quarter", 830)}</div></div>
<div class="two h">${pic(v + "-head-side")}<div class=low>${GROUNDS.map((g) => `<div style="background:${g}">${small(`small-${v}-three-quarter`)}${small(`small-${v}-2d-three-quarter`)}</div>`).join("")}</div></div><div class=two><p>Side</p><p>70 px tall, 3D and 2D</p></div></section>`;
await p.setViewportSize({ width: 3000, height: 1000 });
await p.setContent(`<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${readFileSync(join(repo, "public/fonts/archivo-var-latin.woff2")).toString("base64")});font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0}body{width:3000px;padding:60px;background:radial-gradient(1900px 1300px at 50% 0,#7C89A8,#48536F 70%);color:#F3F6FF;font:600 26px A;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));column-gap:70px}
h2{display:flex;align-items:center;gap:24px;font:750 44px/1.1 A;margin-bottom:26px}h2 b{font:850 110px/1 A}h2 i{display:block;font:550 27px/1.3 A;color:#DCE4F6;margin-top:6px}h3{font:750 30px/1 A;text-align:center;margin-bottom:14px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:16px}.h img{width:100%;border-radius:18px;background:#5C6885;display:block}.f{margin:34px 0}.f div{display:flex;justify-content:center}p{text-align:center;margin-top:12px;color:#E3E9F8}
.low{display:grid;gap:16px}.low div{border-radius:18px;display:flex;justify-content:space-evenly;align-items:center}.low img{width:auto;background:none;border-radius:0}</style>${V.map(col).join("")}`);
await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
await p.screenshot({ path: join(pick, "soldier-helmet-1-2-or-3.png"), fullPage: true }); await b.close(); srv.close();
