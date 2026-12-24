// node draw2d.mjs <skeleton.json> <drawn.json> : the 2D Captain's pictures (captain2d.js, top2d.js) into review-fix/2d/, then review-fix/captain-joulz-2d-sheet.png. 1,000 px standing at full size; small-* are 70 px at four times the size.
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const here = dirname(fileURLToPath(import.meta.url)), claude = join(here, "../.."), out = join(here, "../review-fix/2d"), repo = join(claude, "../../../..");
mkdirSync(out, { recursive: true });
const server = createServer((q, r) => { const u = q.url; if (u === "/") return r.setHeader("content-type", "text/html").end("<body></body>"); try { const f = readFileSync(u === "/skeleton.json" ? process.argv[2] : u === "/drawn.json" ? process.argv[3] : u.startsWith("/captain-joulz/") ? join(claude, u) : join(claude, "action", u)); r.setHeader("content-type", u.endsWith("js") ? "text/javascript" : "application/json").end(f); } catch { r.writeHead(404).end(); } }).listen(0);
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), p = await b.newPage(); p.on("pageerror", (e) => console.log(e.stack)); await p.goto(`http://127.0.0.1:${server.address().port}/`);
const MASTER = ["front", "three-quarter", "side", "back", "run", "climb", "swing", "crouch", "celebrate"], GAMES = ["ready", "coil", "wall", "hang", "hanglow", "soar", "dangle", "danglelow", "victor"], TOP = { "above-walk": 0, "above-sack-1": 1, "above-sack-2": 2, "above-sack-3": 3, "above-spent": 0 };
const pics = await p.evaluate(async ([MASTER, GAMES, TOP]) => {
  const C = await import("/captain-joulz/source/captain2d.js"), T = await import("/captain-joulz/source/top2d.js"), H = (await import("/captain-joulz/source/helmet2d.js")).HELMET, F = await import("/round-final/source/grappler.js"), K = await (await fetch("/skeleton.json")).json(), D = await (await fetch("/drawn.json")).json(), O = {};
  const vined = (n, k, bold) => { // the vine he climbs or swings from runs behind him; his fists close over it
    const s = C.captain(K[n], C.drawing(D, n, bold), k), W = s.canvas.width, H = s.canvas.height; if (n !== "climb" && n !== "swing") return s.canvas;
    const c = document.createElement("canvas"), up = 60 * k; c.width = W; c.height = H + up; const g = c.getContext("2d"), a = s.at.handL.map((v) => v / k), r = s.at.handR.map((v) => v / k), h = H / k; g.translate(0, up); g.scale(k, k);
    const pts = n === "climb" ? [[a[0] + 6, -70], [a[0] + 3, a[1] - 60], a, [mixx(a[0], r[0]), mixx(a[1], r[1])], r, [r[0] - 6, r[1] + 110], [r[0] + 6, h - 70], [r[0] + 14, h - 14]] : [[a[0] + 30, -70], [a[0] + 14, a[1] - 34], a, [a[0] - 26, a[1] + 60], [a[0] - 70, a[1] + 150], [a[0] - 84, a[1] + 230]];
    F.vine(g, pts, 5, 11, 2.3); g.setTransform(1, 0, 0, 1, 0, up); g.drawImage(s.canvas, 0, 0); return c; };
  const mixx = (u, v) => (u + v) / 2, trim = (c) => { const g = c.getContext("2d"), { width: w, height: h } = c, D = g.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (D[(y * w + x) * 4 + 3] > 3) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const q = document.createElement("canvas"); q.width = x1 - x0 + 5; q.height = y1 - y0 + 5; q.getContext("2d").drawImage(c, 2 - x0, 2 - y0); return q.toDataURL(); };
  for (const n of [...MASTER, ...GAMES]) O[n] = trim(vined(n, 2.5, 1)); for (const n of MASTER) O["small-" + n] = trim(vined(n, 0.7, 1.8));
  for (const n of ["front", "quarter", "side", "back"]) { const c = document.createElement("canvas"); c.width = 1050; c.height = 900; const g = c.getContext("2d"); g.scale(1.5, 1.5); H[n][1](g, {}); O["head-" + (n === "quarter" ? "three-quarter" : n)] = trim(c); }
  for (const [n, o] of Object.entries(TOP)) { const c = document.createElement("canvas"); c.width = 700; c.height = 900; const g = c.getContext("2d"); T.topCaptain(g, 350, 400, o === 3 || n.endsWith("spent") ? Math.PI : 0, 7, D[n], { loot: o }); O[n] = trim(c); }
  return O;
}, [MASTER, GAMES, TOP]);
for (const [n, u] of Object.entries(pics)) writeFileSync(join(out, n + ".png"), Buffer.from(u.split(",")[1], "base64"));
const pic = (n, k) => { const f = Buffer.from(pics[n].split(",")[1], "base64"); return `<img src="${pics[n]}" style="width:${f.readUInt32BE(16) * k}px;height:${f.readUInt32BE(20) * k}px">`; }, fig = (n, t, k) => `<figure>${pic(n, k)}<figcaption>${t}</figcaption></figure>`;
const three = (n) => { const f = readFileSync(join(out, "../3d", n + ".png")); return [f, f.readUInt32BE(16), f.readUInt32BE(20)]; };
const beside = (n, m, hgt) => { const [f, w, h] = three(m), q = Buffer.from(pics[n].split(",")[1], "base64"), k = hgt / h, k2 = hgt / q.readUInt32BE(20); return `<figure><div class=r><img src="data:image/png;base64,${f.toString("base64")}" style="width:${w * k}px;height:${hgt}px"><img src="${pics[n]}" style="width:${q.readUInt32BE(16) * k2}px;height:${hgt}px"></div></figure>`; };
const LAB = { front: "Front", "three-quarter": "Three-quarter", side: "Side", back: "Back", run: "Run", climb: "Climb", swing: "Swing", celebrate: "Celebrate", ready: "Ready", coil: "Coiled on the wall", wall: "Wall landing", crouch: "Crouch", hang: "Hanging", soar: "Letting go", dangle: "Out of time", victor: "Victory" };
const GROUNDS = ["radial-gradient(900px 260px at 50% 130%,#22408C,transparent 75%),linear-gradient(#0B1230,#101A44)", "linear-gradient(#8FC4EE,#E6EEF2)"];
await p.setViewportSize({ width: 2640, height: 1000 });
await p.setContent(`<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${readFileSync(join(repo, "public/fonts/archivo-var-latin.woff2")).toString("base64")});font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0}body{width:2640px;padding:64px 60px;background:radial-gradient(1700px 1300px at 50% 0,#8592B2,#4B5674 72%);color:#F3F6FF;font:600 26px A}h1{font:850 80px/1 A;margin-bottom:36px}h2{font:750 36px/1 A;margin:60px 0 28px}
.r{display:flex;justify-content:space-evenly;align-items:flex-end;gap:30px}figure{display:flex;flex-direction:column;align-items:center}figcaption{margin-top:16px;color:#EDF1FD}.heads{align-items:center}
.g{height:150px;border-radius:22px;display:flex;justify-content:space-evenly;align-items:center;margin-bottom:18px}</style><h1>Captain Joulz, drawn in 2D</h1>
<div class=r>${["front", "three-quarter", "side", "back"].map((n) => fig(n, LAB[n], 0.92)).join("")}</div>
<div class="r heads" style="margin-top:56px">${["front", "three-quarter", "side", "back"].map((n) => pic("head-" + n, 0.92)).join("")}</div>
<div class=r style="margin-top:64px">${["run", "climb", "swing", "crouch", "celebrate"].map((n) => fig(n, LAB[n], 0.48)).join("")}</div>
<h2>The same man: the 3D model beside the drawing</h2><div class=r>${[["three-quarter", "turn-three-quarter"], ["back", "turn-back"], ["side", "turn-side"]].map(([a, b]) => beside(a, b, 760)).join("")}</div>
<h2>70 px tall, as on a phone</h2>${GROUNDS.map((g) => `<div class=g style="background:${g}">${MASTER.map((n) => pic("small-" + n, 0.25)).join("")}</div>`).join("")}
<h2>His other moments in Moon Climb and Grappler</h2><div class=r>${["ready", "coil", "wall", "soar"].map((n) => fig(n, LAB[n], 0.46)).join("")}</div><div class=r style="margin-top:40px">${[ "hang", "dangle", "victor"].map((n) => fig(n, LAB[n], 0.46)).join("")}</div>
<h2>From straight above, in Night Shift</h2><div class=r>${[["above-walk", "Walking"], ["above-sack-1", "First haul"], ["above-sack-2", "Second"], ["above-sack-3", "Full sack"], ["above-spent", "Out of time"]].map(([n, t]) => fig(n, t, 0.62)).join("")}</div>`);
await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
await p.screenshot({ path: join(out, "../captain-joulz-2d-sheet.png"), fullPage: true });
await b.close(); server.close();
