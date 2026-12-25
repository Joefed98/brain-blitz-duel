// Builds the characters page: PICS=<studio pictures> FRAMES=<arena frames with the TV panels> node characters/source/build.mjs [folder for page screenshots]
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { WAYS, PICK, NOTES } from "./words.mjs";
const src = path.dirname(fileURLToPath(import.meta.url)), home = path.dirname(src), site = path.dirname(home);
execFileSync("python3", ["-c", `
import os,sys
from PIL import Image
P,F,H=sys.argv[1:]
for k in ("people","beasts","machines"):
    L=[(f"{P}/{k}/{n}.png",n) for n in ("hero","faces","lineup","poses","wear")]+[(f"{F}/{k}/{g}/{t}.png",f"{g}-{t}") for g in ("balance","ring") for t in ("tv-4","tv-16")]
    os.makedirs(f"{H}/frames/{k}",exist_ok=True)
    for p,n in L:
        o=f"{H}/frames/{k}/{n}.webp"
        if not os.path.exists(o) or os.path.getmtime(p)>os.path.getmtime(o): Image.open(p).convert("RGB").save(o,quality=88,method=5)
`, process.env.PICS, process.env.FRAMES, home], { stdio: "inherit" });
const SIZE = { hero: [1100, 1300], faces: [1500, 760], lineup: [1920, 600], poses: [1920, 720], wear: [1920, 720] }, size = (k, n) => (n === "lineup" && k === "people" ? [1920, 640] : SIZE[n] ?? [1920, 1080]);
const img = (k, n, alt = "") => { const [w, h] = size(k, n); return `<img src="frames/${k}/${n}.webp" width="${w}" height="${h}" alt="${alt}" loading="lazy">`; };
const fig = (k, n, cap, sub = "") => `<figure><a href="frames/${k}/${n}.webp">${img(k, n, cap)}</a><figcaption><b>${cap}</b>${sub}</figcaption></figure>`;
const way = (w) => `<section class="game" id="${w.id}"><h2>${w.n}. ${w.name}</h2><p class="lead">${w.line}</p>
<div class="big">${fig(w.id, "hero", "Up close")}<div><div>${fig(w.id, "faces", "Three of them, face on")}</div><h3>Who they are</h3><p>${w.who}</p><h3>What you wear</h3><p>${w.wears}</p></div></div>
<div class="wide">${fig(w.id, "poses", "Run, hit, fall, win")}</div><div class="wide">${fig(w.id, "wear", "One player, four looks", "Plain, bronze with a cap, diamond with a top hat, and neon circuit with a woolly hat and a trail")}</div><div class="wide">${fig(w.id, "lineup", "Side by side")}</div>
<div class="g2">${fig(w.id, "balance-tv-4", "Off Balance with 4")}${fig(w.id, "balance-tv-16", "Off Balance with 16")}${fig(w.id, "ring-tv-4", "Ring Out with 4")}${fig(w.id, "ring-tv-16", "Ring Out with 16")}</div>
<div class="two"><div><h3>For</h3><p>${w.good}</p></div><div><h3>Against</h3><p>${w.bad}</p></div></div></section>`;
fs.writeFileSync(`${home}/index.html`, `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Joulz party games, the characters</title><link rel="stylesheet" href="source/page.css"></head><body>
<nav aria-label="Sections"><div><a href="#sheet">All three</a>${WAYS.map((w) => `<a href="#${w.id}">${w.name}</a>`).join("")}<a href="#pick">My pick</a></div></nav><main>
<header><h1>Not chosen: who you play as</h1><p><b>Joe turned all three down on 25 December 2026. <a href="../cast-3/index.html">The Joulz cast</a> replaces them.</b></p><p>Three ways to draw the players, for Joe to pick one. The eight games passed; their characters didn’t. December 2026. Mockups only: nothing here is built. <a href="../round-3/index.html">Round 3</a> has the eight games.</p></header>
<section id="sheet" style="padding-top:0"><a href="sheets/three-directions.jpg"><img class="sheet" src="sheets/three-directions.jpg" width="3000" height="SHEETH" alt="The three directions side by side"></a></section>
${WAYS.map(way).join("\n")}
<section class="game" id="pick"><h2>${PICK.head}</h2><p class="lead" style="font-weight:500;font-size:19px;line-height:1.5">${PICK.why}</p><h3 style="margin-top:34px">Worth knowing</h3><ul>${NOTES.map((x) => `<li>${x}</li>`).join("")}</ul></section></main></body></html>\n`);
const md = (s) => s.replace(/<\/?b>/g, "**").replace(/<[^>]+>/g, "");
fs.writeFileSync(`${home}/README.md`, `# Party games: who you play as (not chosen)

**Joe turned all three down on 25 December 2026. [The Joulz cast](../cast-3/README.md) replaces them.**

Mockups only: no app code. Joe passed the eight games in [round 3](../round-3/README.md) but not their characters. These are three directions for him to pick from. Open \`index.html\`, or [the one sheet](sheets/three-directions.jpg).

${WAYS.map((w) => `## ${w.n}. ${w.name}\n\n${w.line} ${w.who}\n\n- **What you wear:** ${w.wears}\n- **For:** ${w.good}\n- **Against:** ${w.bad}`).join("\n\n")}

## ${PICK.head}

${PICK.why}

## Worth knowing

${NOTES.map((x) => `- ${md(x)}`).join("\n")}

## Rebuilding

The figures are sculpted as solids (\`source/sculpt.py\`) and drawn in Blender (\`bpy\` from PyPI, with \`scikit-image\`). \`OUT\` is the folder, \`FONT\` a TTF of Archivo Black, \`SCULPT_CACHE\` where finished solids are kept, \`DRAFT=1\` a quick look.

1. \`python source/studio.py people hero faces lineup poses wear\`, and the same for \`beasts\` and \`machines\`.
2. \`python source/arena.py people balance/tv-4 balance/tv-16 ring/tv-4 ring/tv-16\`, and the same for the others. The sets are round 3's own.
3. \`PICS=<out>/people FRAMES=<frames>/people node ../round-3/source/capture.mjs balance ring\` puts the TV panels on and checks the text, once per direction.
4. \`PICS=<out> FRAMES=<frames> node source/build.mjs\` writes this file, \`index.html\` and the sheet. The words are in \`source/words.mjs\`.
`);
const LAB = ["Up close", "Run, hit, fall, win", "Your colours, frame, hat and trail", "Off Balance, 4 and 16 players", "Ring Out, 4 and 16 players"], row = (cap, ...n) => `<h3>${cap}</h3><div class="r">${WAYS.map((w) => `<div class="${n[0]}">${n.map((x) => img(w.id, x)).join("")}</div>`).join("")}</div>`;
const sheet = `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="source/page.css"><style>body{width:3000px;padding:60px}h1{font-size:84px}h1+p{font-size:36px;color:var(--jz-text-2);margin-top:12px;max-width:none}.r{display:grid;grid-template-columns:repeat(3,1fr);gap:36px}.r img{display:block;width:100%;height:auto;border-radius:12px}.r img+img{margin-top:14px}.t{margin-top:44px}.t h2{font-size:56px}.t p{font-size:32px;font-weight:700;margin-top:8px}h3{font-size:32px;color:var(--jz-text-2);margin:40px 0 14px}</style><h1>Who you play as</h1><p>Three directions, each modelled in Blender, playing the same moves. Mockups only.</p><div class="r t">${WAYS.map((w) => `<div><h2>${w.n}. ${w.name}</h2><p>${w.line}</p></div>`).join("")}</div>${row(LAB[0], "hero", "faces")}${row(LAB[1], "poses")}${row(LAB[2], "wear")}${row(LAB[3], "balance-tv-4", "balance-tv-16")}${row(LAB[4], "ring-tv-4", "ring-tv-16")}`;
const { chromium } = createRequire(import.meta.url)("playwright"), types = { ".html": "text/html", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".jpg": "image/jpeg" };
const server = http.createServer((q, s) => { const u = decodeURIComponent(new URL(q.url, "http://x").pathname); if (u === "/characters/sheet") return s.writeHead(200, { "content-type": "text/html" }), s.end(sheet); fs.readFile(path.join(site, u), (e, b) => (e ? (s.writeHead(404), s.end()) : (s.writeHead(200, { "content-type": types[path.extname(u)] ?? "text/plain" }), s.end(b)))); }).listen(0);
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), base = `http://localhost:${server.address().port}/characters`; fs.mkdirSync(`${home}/sheets`, { recursive: true });
const open = async (u, w) => { const p = await browser.newPage({ viewport: { width: w, height: 1000 } }); p.on("response", (r) => r.status() >= 400 && console.log("missing", r.url())); await p.goto(`${base}/${u}`); await p.evaluate(async () => { document.querySelectorAll("img").forEach((i) => (i.loading = "eager")); await Promise.all([...document.images].map((i) => i.decode())); await document.fonts.ready; }); return p; };
{ const p = await open("sheet", 3000), h = await p.evaluate(() => Math.ceil(document.documentElement.scrollHeight)); await p.screenshot({ path: `${home}/sheets/three-directions.jpg`, type: "jpeg", quality: 85, fullPage: true }); const f = `${home}/index.html`; fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace("SHEETH", h)); console.log("sheet 3000 x", h); }
if (process.argv[2]) await Promise.all([[1280, "desk"], [390, "phone"]].map(async ([w, n]) => { const p = await open("index.html", w); console.log(n, "overflow", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await p.screenshot({ path: `${process.argv[2]}/ch-${n}.png`, fullPage: true }); }));
await browser.close(); server.close(); console.log("built");
