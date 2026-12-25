// Builds round two of the cast: PICS=<drawn pictures> FRAMES=<arena frames with the TV panels> node cast-2/source/build.mjs [folder for page screenshots]
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { CAST, KEPT, YOURS, GAMES, GHOST, THINK, NOTES } from "./words.mjs";
const src = path.dirname(fileURLToPath(import.meta.url)), home = path.dirname(src), site = path.dirname(home), { PICS, FRAMES } = process.env, ALL = CAST.flatMap((c) => c.designs.map((d) => d.id));
const names = ["lineup", "shapes", "shapesall", "wear", ...CAST.map((c) => "options-" + c.id), ...ALL.flatMap((d) => ["close-" + d, "poses-" + d])];
execFileSync("python3", ["-c", `
import os,sys
from PIL import Image
P,F,H,N=sys.argv[1:]; os.makedirs(H+"/frames",exist_ok=True)
L=[(f"{P}/studio/{n}.png",n) for n in N.split(",")]+[(f"{F}/{g}/{t}.png",f"{g}-{t}") for g in ("balance","ring") for t in ("tv-4","tv-16")]+[(f"{P}/ghost/on/tuck.png","ghost")]
for p,n in L:
    o=f"{H}/frames/{n}.webp"
    if not os.path.exists(p): print("not drawn:",n); continue
    if not os.path.exists(o) or os.path.getmtime(p)>os.path.getmtime(o): Image.open(p).convert("RGB").save(o,quality=88,method=5)
if os.path.exists(f"{H}/frames/ghost.webp"): Image.open(f"{H}/frames/ghost.webp").crop((190,1000,710,1500)).save(f"{H}/frames/ghost-close.webp",quality=92)
`, PICS, FRAMES, home, names.join(",")], { stdio: "inherit" });
const webp = (n) => { const b = fs.readFileSync(`${home}/frames/${n}.webp`), k = b.toString("latin1", 12, 16); return k === "VP8 " ? [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383] : [(b.readUIntLE(24, 3) & 0xffffff) + 1, (b.readUIntLE(27, 3) & 0xffffff) + 1]; };
const img = (n, alt = "") => { const [w, h] = webp(n); return `<img src="frames/${n}.webp" width="${w}" height="${h}" alt="${alt}" loading="lazy">`; };
const fig = (n, cap, sub = "") => `<figure><a href="frames/${n}.webp">${img(n, cap)}</a><figcaption><b>${cap}</b>${sub}</figcaption></figure>`;
const by = (i) => CAST.find((c) => c.id === i), pick = (c) => c.designs.find((d) => d.id === c.pick), named = (i) => ({ name: by(i).name, e: by(i).e, line: `${pick(by(i)).name}. ${pick(by(i)).line}` });
const ORDER = [named("static"), named("spark"), { name: "Ohm", e: "#25e68c", line: "As you liked him." }, { name: "Captain Joulz", e: "#17cff5", line: "As signed." }, named("flux"), named("ember"), named("coil")];
const under = `<div class="names">${ORDER.map((c) => `<div style="--c:${c.e}"><b>${c.name}</b><span>${c.line}</span></div>`).join("")}</div>`;
const one = (c) => `<section class="game" id="${c.id}"><h2>${c.name}</h2><p class="lead">${c.kind}. ${c.designs.length === 2 ? "Two" : "Three"} designs, left to right.</p><div class="wide">${fig("options-" + c.id, c.designs.map((d, i) => `${i + 1}. ${d.name}`).join(", "))}</div><div class="d3" style="--n:${c.designs.length};--c:${c.e}">${c.designs.map((d, i) => `<div class="${d.id === c.pick ? "mine" : ""}"><a href="frames/close-${d.id}.webp">${img("close-" + d.id, `${c.name}, ${d.name}, up close`)}</a><h3>${i + 1}. ${d.name}</h3><p class="line">${d.line}</p><p>${d.look}</p><div class="mo"><a href="frames/poses-${d.id}.webp">${img("poses-" + d.id, `${d.name}: run, hit, fall, win`)}</a></div></div>`).join("")}</div><h3 style="margin-top:28px">My pick</h3><p>${c.why}</p></section>`;
fs.writeFileSync(`${home}/index.html`, `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Joulz party games, the cast, round two</title><link rel="stylesheet" href="source/page.css"></head><body>
<nav aria-label="Sections"><div><a href="#sheet">The cast</a>${CAST.map((c) => `<a href="#${c.id}">${c.name}</a>`).join("")}<a href="#games">In the games</a><a href="#yours">In your colours</a><a href="#ghost">As a ghost</a><a href="#notes">What I think</a><a href="#earlier">Earlier rounds</a></div></nav><main>
<header><h1>The Joulz cast, round two</h1><p><b>Not chosen. None of the five passed: they read as robots, cyborgs and aliens. <a href="../cast-3/index.html">Round three</a> replaces them.</b></p><p>Twelve new designs for five heroes, so you can choose one of each. ${KEPT} Mockups only: nothing here is built.</p></header>
<section id="sheet" style="padding-top:0"><div class="wide">${fig("lineup", "My pick of each, beside the Captain and Ohm")}</div>${under}<div class="wide">${fig("shapes", "Shape alone")}</div><div class="wide">${fig("shapesall", "All twelve designs in black", "Static, Spark, Flux, Ember, Coil")}</div><p><a href="sheets/the-cast-2.jpg">Everything on one sheet</a></p></section>
${CAST.map(one).join("\n")}
<section class="game" id="games"><h2>In the games</h2><p>${GAMES}</p><div class="g2">${fig("balance-tv-4", "Off Balance with 4")}${fig("balance-tv-16", "Off Balance with 16")}${fig("ring-tv-4", "Ring Out with 4")}${fig("ring-tv-16", "Ring Out with 16")}</div></section>
<section class="game" id="yours"><h2>In your colours</h2><p>${YOURS}</p><div class="wide">${fig("wear", "Five players, five colours, five card frames")}</div></section>
<section class="game" id="ghost"><h2>As a ghost, in Downhill</h2><p>${GHOST}</p><div class="gh">${fig("ghost", "On the phone")}${fig("ghost-close", "Closer")}</div></section>
<section class="game" id="notes"><h2>What I think</h2>${THINK}<h3 style="margin-top:34px">Worth knowing</h3><ul>${NOTES.map((x) => `<li>${x}</li>`).join("")}</ul></section>
<section class="game" id="earlier"><h2>Earlier rounds</h2><p><a href="../cast/index.html">Round one of the cast</a>, where only the Captain and Ohm passed.</p><p><b>Not chosen:</b> <a href="../characters/index.html">Contenders, Heavyweights and Bruisers</a>.</p></section></main></body></html>\n`);
const md = (s) => s.replace(/<\/p><p>/g, "\n\n").replace(/<\/?p>/g, "").replace(/<\/?b>/g, "**").replace(/<[^>]+>/g, "");
fs.writeFileSync(`${home}/README.md`, `# Party games: the Joulz cast, round two

**Not chosen. None of the five passed: they read as robots, cyborgs and aliens. [Round three](../cast-3/README.md) replaces them.**

Mockups only: no app code. ${KEPT} Twelve designs for five heroes. Open \`index.html\`, or [the one sheet](sheets/the-cast-2.jpg).

${CAST.map((c) => `## ${c.name}: ${c.kind.toLowerCase()}\n\n${c.designs.map((d, i) => `${i + 1}. **${d.name}.** ${d.line} ${d.look}`).join("\n")}\n\n**My pick:** ${c.why}`).join("\n\n")}

## In the games, in your colours, as a ghost

${GAMES}

${YOURS}

${GHOST}

## What I think

${md(THINK)}

## Worth knowing

${NOTES.map((x) => `- ${md(x)}`).join("\n")}

## Earlier rounds

[Round one of the cast](../cast/README.md), where only the Captain and Ohm passed. Not chosen: [Contenders, Heavyweights and Bruisers](../characters/README.md).

## Rebuilding

The skeleton, the Captain (his signed source) and Ohm come from \`../cast/source/\`. This round adds \`source/kit.py\` (how plates, shards and flames are cut), \`source/paint.py\` (the materials), \`source/designs.py\` (the twelve), \`source/finishes.py\` (what each is made of) and \`source/stances.py\`. Blender is \`bpy\` from PyPI, with \`scikit-image\` and \`scipy\`. \`OUT\` is the folder, \`FONT\` a TTF of Archivo Black, \`SCULPT_CACHE\` where finished solids are kept, \`DRAFT=1\` a quick look.

1. \`python source/studio.py lineup shapes shapesall wear options-<character> close-<design> poses-<design>\`
2. \`python source/arena.py balance/tv-4 balance/tv-16 ring/tv-4 ring/tv-16\`. The sets are round 3's own.
3. \`PICS=<out> FRAMES=<frames> node ../round-3/source/capture.mjs balance/tv-4 balance/tv-16 ring/tv-4 ring/tv-16\` puts the TV panels on and checks the text.
4. \`python source/ghost.py tuck\`, then \`python source/ghost.py put <signed Downhill frames> <out>/ghost/on\`.
5. \`PICS=<out> FRAMES=<frames> node source/build.mjs\` writes this file, \`index.html\` and the sheet. The words are in \`source/words.mjs\`.
`);
const { chromium } = createRequire(import.meta.url)("playwright"), types = { ".html": "text/html", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".jpg": "image/jpeg" }, extra = {};
const server = http.createServer((q, s) => { const u = decodeURIComponent(new URL(q.url, "http://x").pathname); if (extra[u]) return s.writeHead(200, { "content-type": "text/html" }), s.end(extra[u]); fs.readFile(path.join(site, u), (e, b) => (e ? (s.writeHead(404), s.end()) : (s.writeHead(200, { "content-type": types[path.extname(u)] ?? "text/plain" }), s.end(b)))); }).listen(0);
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), base = `http://localhost:${server.address().port}`; fs.mkdirSync(`${home}/sheets`, { recursive: true });
const open = async (u, w) => { const p = await browser.newPage({ viewport: { width: w, height: 1000 } }); p.on("response", (r) => r.status() >= 400 && console.log("missing", r.url())); await p.goto(`${base}/${u}`); await p.evaluate(async () => { document.querySelectorAll("img").forEach((i) => (i.loading = "eager")); await Promise.all([...document.images].map((i) => i.decode())); await document.fonts.ready; }); return p; };
const row = (c) => `<h3 style="--c:${c.e}"><i></i>${c.name}</h3><div class="r" style="grid-template-columns:repeat(3,1fr)">${c.designs.map((d, i) => `<div>${img("close-" + d.id)}<p class="k">${i + 1}. ${d.name}${d.id === c.pick ? `<em style="border-color:${c.e}">My pick</em>` : ""}</p><p class="s">${d.line}</p>${c.designs.length === 3 ? `<div style="margin-top:18px">${img("poses-" + d.id)}</div>` : ""}</div>`).join("")}${c.designs.length === 2 ? `<div class="mv">${img("options-" + c.id)}${c.designs.map((d) => img("poses-" + d.id)).join("")}</div>` : ""}</div>`;
extra["/cast-2/sheet"] = `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="source/page.css"><style>body{width:3000px;padding:60px}h1{font-size:92px}h1+p{font-size:38px;color:var(--jz-text-2);margin-top:12px;max-width:none}img{display:block;width:100%;height:auto;border-radius:12px}h3{font-size:56px;margin:64px 0 18px}h3 i{display:inline-block;width:20px;height:42px;border-radius:6px;background:var(--c);margin-right:18px;vertical-align:-3px}.r{display:grid;gap:24px}.names b{font-size:36px}.names span{font-size:27px}.k{font-size:38px;font-weight:700;margin:16px 0 0;max-width:none}.k em{font-style:normal;font-size:26px;border:3px solid;border-radius:99px;padding:3px 16px 5px;margin-left:16px;vertical-align:4px}.s{font-size:30px;color:var(--jz-text-2);max-width:none;margin:4px 0 0}.mv{display:grid;gap:24px;align-content:start}</style><h1>The Joulz cast, round two</h1><p>Twelve new designs for five heroes. The Captain is as signed and Ohm is as you liked him. Modelled in Blender. Small pictures: each one in a run, a hit, a fall and a win. Mockups only.</p><div style="margin-top:36px">${img("lineup")}</div>${under}<div style="margin-top:36px">${img("shapes")}</div>${CAST.map(row).join("")}<h3 style="--c:#fff"><i></i>Off Balance and Ring Out, with 4 and 16 players</h3><div class="r" style="grid-template-columns:repeat(2,1fr)">${["balance-tv-4", "balance-tv-16", "ring-tv-4", "ring-tv-16"].map((n) => img(n)).join("")}</div><h3 style="--c:#fff"><i></i>In a player’s colours, and as a ghost in Downhill</h3><div class="r" style="grid-template-columns:2150px 1fr;align-items:start"><div>${img("wear")}<p class="s" style="margin-top:14px">The helmet, the light and the shape stay theirs. The armour turns your colour and the edges take your card frame.</p></div>${img("ghost-close")}</div>`;
{ const p = await open("cast-2/sheet", 3000), h = await p.evaluate(() => Math.ceil(document.documentElement.scrollHeight)); await p.screenshot({ path: `${home}/sheets/the-cast-2.jpg`, type: "jpeg", quality: 85, fullPage: true }); console.log("sheet 3000 x", h); }
if (process.argv[2]) await Promise.all([[1280, "desk"], [390, "phone"]].map(async ([w, n]) => { const p = await open("cast-2/index.html", w); console.log(n, "overflow", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await p.screenshot({ path: `${process.argv[2]}/cast2-${n}.png`, fullPage: true }); }));
await browser.close(); server.close(); console.log("built");
