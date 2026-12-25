// Builds round 3: FRAMES=<finished PNGs> node round-3/source/build.mjs [folder for page screenshots]. Packs the frames to WebP, then writes index.html, README.md and the sheet.
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { GAMES } from "./data.mjs"; import { ORDER, TEXT, FIND, NOTES } from "./content.mjs";
const src = path.dirname(fileURLToPath(import.meta.url)), home = path.dirname(src), site = path.dirname(home), G = ORDER.map((id) => ({ ...GAMES.find((g) => g.id === id), ...TEXT[id] }));
execFileSync("python3", ["-c", `
import glob,os,sys
from PIL import Image
from concurrent.futures import ProcessPoolExecutor as P
def f(a):
    p,o=a; px="/wire/" in p or "/floor/" in p; os.makedirs(os.path.dirname(o),exist_ok=True); Image.open(p).convert("RGB").save(o,quality=88 if px else 86,method=5)
if __name__=="__main__":
    s,h=sys.argv[1:]; L=[(p,h+"/frames/"+os.path.relpath(p,s)[:-3]+"webp") for p in glob.glob(s+"/*/*.png")]
    with P(4) as e: list(e.map(f,[a for a in L if not os.path.exists(a[1]) or os.path.getmtime(a[0])>os.path.getmtime(a[1])]))
`, process.env.FRAMES, home], { stdio: "inherit" });
const size = (f) => (f.includes("375x667") ? [750, 1334] : f.includes("phone") ? [780, 1688] : f.includes("lineup") ? [1920, 784] : [1920, 1080]);
const img = (f, alt = "") => { if (!fs.existsSync(`${home}/frames/${f}.webp`)) throw new Error("no frame " + f); const [w, h] = size(f); return `<img src="frames/${f}.webp" width="${w}" height="${h}" alt="${alt}" loading="lazy">`; };
const fig = (f, cap, sub = "") => `<figure><a href="frames/${f}.webp">${img(f, cap)}</a><figcaption><b>${cap}</b>${sub}</figcaption></figure>`, list = (a) => `<ul>${a.map((x) => `<li>${x}</li>`).join("")}</ul>`;
const game = (g) => `<section class="game" id="${g.id}"><h2>${g.name}</h2><p class="lead">${g.line}</p><p style="margin-top:14px"><span class="style">${g.style}</span> ${g.place}</p>
<div class="g3">${fig(`${g.id}/moment`, "The moment", g.moment)}${fig(`${g.id}/tv-4`, "With 4")}${fig(`${g.id}/tv-16`, "With 16")}</div>
<div class="lo">${fig(`${g.id}/phone-390x844`, "The controller", "390 x 844")}${fig(`${g.id}/phone-375x667`, "The controller", "375 x 667")}<div><h3>Why ${g.style}</h3><p>${g.why}</p><h3>What it’s made of</h3><p>${g.made}</p><h3>How 16 stay readable</h3><p>${g.many}</p><p><a href="../round-2/index.html#${g.id}">Rules and scoring are in round 2</a></p></div></div></section>`;
const table = `<div class="scroll"><table style="margin-top:20px"><tr><th>Game</th><th>Style</th><th>Where it happens</th></tr>${G.map((g) => `<tr><td><a href="#${g.id}">${g.name}</a></td><td>${g.style}</td><td>${g.place}</td></tr>`).join("")}</table></div>`;
fs.writeFileSync(`${home}/index.html`, `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Joulz party games, round 3</title><link rel="stylesheet" href="source/page.css"></head><body>
<nav aria-label="Sections"><div><a href="#cast">The players</a>${G.map((g) => `<a href="#${g.id}">${g.name}</a>`).join("")}<a href="#notes">Notes</a></div></nav><main>
<header><h1>Eight party games, the finished look</h1><p>The same eight games as round 2, now drawn to the level of the signed Sports, Action and Retro looks. December 2026. Mockups only: nothing here is built. <a href="../round-2/index.html">Round 2</a> has the rules, and <a href="../index.html">round 1</a> has the long list.</p><p><b>Joe passed these eight looks, but not their characters.</b> <a href="../characters/index.html">Three new directions for the characters</a> are ready for a pick.</p>${table}<p><a href="sheets/all-eight.jpg">All eight on one sheet</a></p></header>
<section id="cast"><h2>The players</h2><p class="lead">Everyone is somebody now, not a letter on a blob.</p><div class="wide">${fig("cast/lineup", "All sixteen", "Lu and Marcus are guests, so they wear a plain hat with their letter")}</div><div style="margin-top:20px">${list(FIND)}</div></section>
${G.map(game).join("\n")}
<section class="game" id="notes"><h2>Worth knowing</h2><div style="margin-top:16px">${list(NOTES)}</div></section></main></body></html>\n`);
const md = (s) => s.replace(/<\/?b>/g, "**").replace(/<[^>]+>/g, "");
fs.writeFileSync(`${home}/README.md`, `# Party games, round 3: the finish

Mockups only: no app code. The same eight games as [round 2](../round-2/README.md), drawn to the level of the signed looks. Joe passed all eight looks, but not their characters: [three new directions](../characters/README.md) are ready for a pick. Open \`index.html\`, or [the sheet of all eight](sheets/all-eight.jpg).

| Game | Style | Where | Why that style |
|---|---|---|---|
${G.map((g) => `| **${g.name}** | ${g.style} | ${g.place} | ${g.why} |`).join("\n")}

## Finding yourself among 16

${FIND.map((x) => `- ${md(x)}`).join("\n")}

${G.map((g) => `- **${g.name}:** ${g.many}`).join("\n")}

## Worth knowing

${NOTES.map((x) => `- ${md(x)}`).join("\n")}

## Rebuilding

1. \`python source/blender/run.py balance ring roll notme storm grab cast\` draws the 3D arenas (Blender's \`bpy\` from PyPI; \`OUT\` is the folder, \`FONT\` a TTF of Archivo Black, \`DRAFT=1\` a quick look).
2. \`python source/blender/sprites.py sam,priya,...\` photographs the cast, then \`python source/pixel/wire.py\` and \`floor.py\` draw the two pixel games (\`SPRITES\`, \`OUT\`).
3. \`PICS=... FRAMES=... node source/capture.mjs\` adds the TV panels and phone controls. It fails on cut text, TV text under 28 px, phone text under 13 px, text past an edge or text over text.
4. \`FRAMES=... node source/build.mjs\` packs the frames and writes this file, \`index.html\` and the sheet. The words are in \`source/content.mjs\` and \`source/data.mjs\`.

\`assets/coins\` are the app's own profile pictures in each player's colour. The shirts use the app's card art from \`../round-2/assets/art\`.
`);
const sheet = `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="source/page.css"><style>body{width:3000px;padding:60px}h1{font-size:80px}.lead{font-size:36px;max-width:none}.r{margin-top:44px;padding-top:28px;border-top:2px solid var(--jz-line)}.r h2{font-size:50px;display:inline}.r p{display:inline;font-size:31px;margin-left:22px;color:var(--jz-text-2);max-width:none}.r p b{color:var(--jz-text)}.g{display:grid;grid-template-columns:repeat(3,1fr) 238px;gap:18px;margin-top:20px}img{display:block;width:100%;height:auto;border-radius:10px}.k{display:grid;grid-template-columns:repeat(3,1fr) 238px;gap:18px;font-size:28px;font-weight:700;color:var(--jz-text-2);margin-top:34px}</style><h1>Eight party games, the finished look</h1><p class="lead">Round 3: each in the style that suits it. Mockups only.</p><div class="k"><span>With 4</span><span>With 16</span><span>The moment</span><span>The phone</span></div>${G.map((g) => `<div class="r"><h2>${g.name}</h2><p><b>${g.style}.</b> ${g.place}. ${g.line}</p><div class="g">${img(`${g.id}/tv-4`)}${img(`${g.id}/tv-16`)}${img(`${g.id}/moment`)}${img(`${g.id}/phone-390x844`)}</div></div>`).join("")}`;
const { chromium } = createRequire(import.meta.url)("playwright"), types = { ".html": "text/html", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp" };
const server = http.createServer((q, s) => { const u = decodeURIComponent(new URL(q.url, "http://x").pathname); if (u === "/round-3/sheet") return s.writeHead(200, { "content-type": "text/html" }), s.end(sheet); fs.readFile(path.join(site, u), (e, b) => (e ? (s.writeHead(404), s.end()) : (s.writeHead(200, { "content-type": types[path.extname(u)] ?? "text/plain" }), s.end(b)))); }).listen(0);
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), base = `http://localhost:${server.address().port}/round-3`; fs.mkdirSync(`${home}/sheets`, { recursive: true });
const open = async (u, w) => { const p = await browser.newPage({ viewport: { width: w, height: 1000 } }); p.on("response", (r) => r.status() >= 400 && console.log("missing", r.url())); await p.goto(`${base}/${u}`); await p.evaluate(async () => { document.querySelectorAll("img").forEach((i) => (i.loading = "eager")); await Promise.all([...document.images].map((i) => i.decode())); await document.fonts.ready; }); return p; };
await Promise.all([(async () => { const p = await open("sheet", 3000); await p.screenshot({ path: `${home}/sheets/all-eight.jpg`, type: "jpeg", quality: 86, fullPage: true }); })(),
  ...(process.argv[2] ? [[1280, "desk"], [390, "phone"]] : []).map(async ([w, n]) => { const p = await open("index.html", w); console.log(n, "overflow", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await p.screenshot({ path: `${process.argv[2]}/r3-${n}.png`, fullPage: true }); })]);
await browser.close(); server.close(); console.log("built");
