// Builds the cast page: PICS=<drawn pictures> FRAMES=<arena frames with the TV panels> node cast/source/build.mjs [folder for page screenshots]
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { CAST, WHY_COIL, RULE, WEAR, SAME, FIND, GHOST, VIEW, NOTES } from "./words.mjs";
const src = path.dirname(fileURLToPath(import.meta.url)), home = path.dirname(src), site = path.dirname(home), { PICS, FRAMES } = process.env, FOUR = [["sam", "Sam", "#00BF9F"], ["kit", "Kit", "#0087C7"], ["oskar", "Oskar", "#F7DFB7"], ["tamsin", "Tamsin", "#ED3920"]];
const conv = () => execFileSync("python3", ["-c", `
import os,sys
from PIL import Image
P,F,H=sys.argv[1:]; os.makedirs(H+"/frames",exist_ok=True)
L=[(f"{P}/studio/{n}.png",n) for n in ["lineup","shapes","wear","same"]+[k+"-"+w for k in ("close","poses") for w in ("captain","static","spark","ohm","flux","ember","coil")]]+[(f"{F}/{g}/{t}.png",f"{g}-{t}") for g in ("balance","ring") for t in ("tv-4","tv-16")]+[(f"{P}/ghost/on/tuck.png","ghost"),(f"{P}/find.png","find")]
for p,n in L:
    o=f"{H}/frames/{n}.webp"
    if not os.path.exists(p): print("not drawn:",n); continue
    if not os.path.exists(o) or os.path.getmtime(p)>os.path.getmtime(o): Image.open(p).convert("RGB").save(o,quality=88,method=5)
g=Image.open(f"{H}/frames/ghost.webp"); g.crop((190,1000,710,1500)).save(f"{H}/frames/ghost-close.webp",quality=92)
`, PICS, FRAMES, home], { stdio: "inherit" });
const { chromium } = createRequire(import.meta.url)("playwright"), types = { ".html": "text/html", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png" }, extra = {};
const server = http.createServer((q, s) => { const u = decodeURIComponent(new URL(q.url, "http://x").pathname); if (extra[u]) return s.writeHead(200, { "content-type": "text/html" }), s.end(extra[u]); fs.readFile(u.startsWith("/drawn/") ? path.join(FRAMES, u.slice(7)) : path.join(site, u), (e, b) => (e ? (s.writeHead(404), s.end()) : (s.writeHead(200, { "content-type": types[path.extname(u)] ?? "text/plain" }), s.end(b)))); }).listen(0);
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), base = `http://localhost:${server.address().port}`; fs.mkdirSync(`${home}/sheets`, { recursive: true });
const open = async (u, w, h = 1000) => { const p = await browser.newPage({ viewport: { width: w, height: h } }); p.on("response", (r) => r.status() >= 400 && console.log("missing", r.url())); await p.goto(`${base}/${u}`); await p.evaluate(async () => { document.querySelectorAll("img").forEach((i) => (i.loading = "eager")); await Promise.all([...document.images].map((i) => i.decode())); await document.fonts.ready; }); return p; };
// Four Captains in one game: the frame as it is, with the four names the TV puts up when their owners tap
{ const at = JSON.parse(fs.readFileSync(`${PICS}/balance/tv-16.json`)); extra["/cast/find"] = `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="source/page.css"><style>body{margin:0;width:1920px;height:1080px;position:relative;overflow:hidden}img{display:block;filter:saturate(.55) brightness(.62)}.n{position:absolute;z-index:2;transform:translate(-50%,-100%);background:#0b1020;color:#fff;font:800 34px/1 Archivo;padding:10px 18px 12px;border-radius:12px;border:4px solid var(--c)}.n:after{content:"";position:absolute;left:50%;top:100%;border:12px solid transparent;border-top-color:var(--c);transform:translateX(-50%)}.side:after{left:100%;top:50%;border-color:transparent transparent transparent var(--c);transform:translateY(-50%)}.h{position:absolute;inset:0;background:url(/drawn/balance/tv-16.png);-webkit-mask:var(--m);mask:var(--m)}</style><img src="/drawn/balance/tv-16.png" width="1920" height="1080">${FOUR.map(([id, n, c]) => { const [x, y] = at[id], [nx, ny] = id === "tamsin" ? [x - 175, Math.max(150, y - 60)] : [x, y - 215]; return `<div class="h" style="--m:radial-gradient(ellipse 105px 135px at ${x}px ${y - 85}px,#000 82%,transparent 100%)"></div><div class="n ${id === "tamsin" ? "side" : ""}" style="left:${nx}px;top:${ny}px;--c:${c}">${n}</div>`; }).join("")}`; const p = await open("cast/find", 1920, 1080); await p.screenshot({ path: `${PICS}/find.png` }); await p.close(); }
conv();
const SIZE = { lineup: [2400, 860], shapes: [2400, 700], wear: [1920, 720], same: [1920, 860], ghost: [780, 1688], "ghost-close": [520, 500] }, size = (n) => SIZE[n] ?? (n.startsWith("close") ? [1000, 1200] : n.startsWith("poses") ? [1920, 720] : [1920, 1080]);
const img = (n, alt = "") => { const [w, h] = size(n); return `<img src="frames/${n}.webp" width="${w}" height="${h}" alt="${alt}" loading="lazy">`; };
const fig = (n, cap, sub = "") => `<figure><a href="frames/${n}.webp">${img(n, cap)}</a><figcaption><b>${cap}</b>${sub}</figcaption></figure>`;
const ORDER = ["static", "spark", "ohm", "captain", "flux", "ember", "coil"].map((i) => CAST.find((c) => c.id === i)); // left to right in the line-up
const under = `<div class="names">${ORDER.map((c) => `<div style="--c:${c.e}"><b>${c.name}</b><span>${c.line}</span></div>`).join("")}</div>`;
const one = (c) => `<section class="game" id="${c.id}"><h2>${c.name}</h2><p class="lead">${c.kind}. ${c.line}</p><div class="big">${fig("close-" + c.id, "Up close")}<div><div>${fig("poses-" + c.id, "Run, hit, fall, win")}</div><h3>The look</h3><p>${c.look}</p><h3>Why you’d want them</h3><p>${c.want}</p></div></div></section>`;
const games = `<div class="g2">${fig("balance-tv-4", "Off Balance with 4")}${fig("balance-tv-16", "Off Balance with 16")}${fig("ring-tv-4", "Ring Out with 4")}${fig("ring-tv-16", "Ring Out with 16")}</div>`;
fs.writeFileSync(`${home}/index.html`, `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Joulz party games, the cast</title><link rel="stylesheet" href="source/page.css"></head><body>
<nav aria-label="Sections"><div><a href="#sheet">The cast</a>${CAST.map((c) => `<a href="#${c.id}">${c.name}</a>`).join("")}<a href="#yours">Make it yours</a><a href="#games">In the games</a><a href="#ghost">As a ghost</a><a href="#notes">What I think</a><a href="#old">Not chosen</a></div></nav><main>
<header><h1>The Joulz cast, round one</h1><p><b>Only Captain Joulz and Ohm passed. <a href="../cast-3/index.html">Round three</a> replaces the other five.</b></p><p>Seven heroes from one world: Captain Joulz as you signed him, and six new ones. You pick one, and that’s you in the party games and your ghost in the others. December 2026. Mockups only: nothing here is built.</p></header>
<section id="sheet" style="padding-top:0"><div class="wide">${fig("lineup", "All seven, under the same light")}</div>${under}<div class="wide">${fig("shapes", "Shape alone", "Each one still says who it is in black")}</div><p>${WHY_COIL}</p><p><a href="sheets/the-cast.jpg">Everything on one sheet</a></p></section>
${CAST.map(one).join("\n")}
<section class="game" id="yours"><h2>Make it yours</h2><div class="two"><div><h3>Always theirs</h3><p>${RULE.theirs}</p></div><div><h3>Always yours</h3><p>${RULE.yours}</p></div></div><div class="wide">${fig("wear", "Colours, frame, hat and trail", "Left to right: " + WEAR.map((w, i) => (i ? w.replace(/^Your/, "your") : w)).join("; "))}</div></section>
<section class="game" id="games"><h2>In the games</h2>${games}<h3 style="margin-top:44px">When four people pick the Captain</h3><p>${SAME}</p><div class="wide">${fig("same", "Four Captains, four owners", "Sam, Kit, Oskar and Tamsin")}</div><div class="wide">${fig("find", "The same four in a game of 16")}</div><ul>${FIND.map((x) => `<li>${x}</li>`).join("")}</ul></section>
<section class="game" id="ghost"><h2>As a ghost, in Downhill</h2><p>${GHOST}</p><div class="gh">${fig("ghost", "On the phone")}${fig("ghost-close", "Closer")}</div></section>
<section class="game" id="notes"><h2>${VIEW.head}</h2>${VIEW.why}<h3 style="margin-top:34px">Worth knowing</h3><ul>${NOTES.map((x) => `<li>${x}</li>`).join("")}</ul></section>
<section class="game" id="old"><h2>Not chosen</h2><p>The three directions before this one: Contenders, Heavyweights and Bruisers. You turned all three down on 25 December. They’re kept <a href="../characters/index.html">on their own page</a> for the record.</p><a href="../characters/sheets/three-directions.jpg"><img class="sheet old" src="../characters/sheets/three-directions.jpg" alt="The three directions that were not chosen" loading="lazy"></a></section></main></body></html>\n`);
const md = (s) => s.replace(/<\/p><p>/g, "\n\n").replace(/<\/?p>/g, "").replace(/<\/?b>/g, "**").replace(/<[^>]+>/g, "");
fs.writeFileSync(`${home}/README.md`, `# Party games: the Joulz cast, round one

**Only Captain Joulz and Ohm passed. [Round three](../cast-3/README.md) replaces the other five.**

Mockups only: no app code. Seven heroes from one world: Captain Joulz as signed, and six new ones. A player picks one, and it is them in the party games and their ghost in the others. Open \`index.html\`, or [the one sheet](sheets/the-cast.jpg). [Off Balance and Ring Out](../round-3/README.md) are exactly as Joe passed them.

${CAST.map((c) => `## ${c.name}\n\n**${c.kind}.** ${c.line} ${c.look} ${c.want}`).join("\n\n")}

${WHY_COIL}

## Make it yours

- **Always theirs:** ${RULE.theirs}
- **Always yours:** ${RULE.yours}

## When several people pick the same one

${SAME}

${FIND.map((x) => `- ${md(x)}`).join("\n")}

## As a ghost

${GHOST}

## ${VIEW.head}

${md(VIEW.why)}

## Worth knowing

${NOTES.map((x) => `- ${md(x)}`).join("\n")}

## Not chosen

[Contenders, Heavyweights and Bruisers](../characters/README.md), turned down on 25 December 2026.

## Rebuilding

The Captain is his signed source, copied unchanged into \`source/captain/\` from \`claude/looks-foundations-dec24\` (\`scripts/three-art/captain/\`). The others are sculpted as solids on the same skeleton (\`source/body.py\`, \`source/heroes.py\`) and drawn in Blender (\`bpy\` from PyPI, with \`scikit-image\`). \`OUT\` is the folder, \`FONT\` a TTF of Archivo Black, \`SCULPT_CACHE\` where finished solids are kept, \`DRAFT=1\` a quick look.

1. \`python source/studio.py lineup shapes wear same close-<who> poses-<who>\`
2. \`python source/arena.py balance/tv-4 balance/tv-16 ring/tv-4 ring/tv-16\`. The sets are round 3's own.
3. \`PICS=<out> FRAMES=<frames> node ../round-3/source/capture.mjs balance/tv-4 balance/tv-16 ring/tv-4 ring/tv-16\` puts the TV panels on and checks the text.
4. \`python source/ghost.py tuck\`, then \`python source/ghost.py put <signed Downhill frames> <out>/ghost/on\`. The signed frames are \`docs/design/signed-dec-2026/downhill/look/full-set/frames/\` on \`claude/signed-pack-dec24\`.
5. \`PICS=<out> FRAMES=<frames> node source/build.mjs\` writes this file, \`index.html\` and the sheet. The words are in \`source/words.mjs\`.
`);
extra["/cast/sheet"] = `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="source/page.css"><style>body{width:3000px;padding:60px}h1{font-size:92px}h1+p{font-size:38px;color:var(--jz-text-2);margin-top:12px;max-width:none}img{display:block;width:100%;height:auto;border-radius:12px}h3{font-size:36px;margin:52px 0 16px}.r{display:grid;gap:24px}.names b{font-size:36px}.names span{font-size:26px}.k{font-size:30px;font-weight:700;margin:12px 0 0;max-width:none}.s{font-size:28px;color:var(--jz-text-2);max-width:none;margin:0 0 16px}</style><h1>The Joulz cast</h1><p>Captain Joulz as signed, and six new heroes from his world. Modelled in Blender. Mockups only.</p><div style="margin-top:36px">${img("lineup")}</div>${under}<div style="margin-top:36px">${img("shapes")}</div><h3>Up close</h3><div class="r" style="grid-template-columns:repeat(7,1fr);gap:16px">${ORDER.map((c) => `<div>${img("close-" + c.id)}</div>`).join("")}</div><h3>Run, hit, fall, win</h3><div class="r" style="grid-template-columns:repeat(2,1fr)">${CAST.slice(1).map((c) => `<div>${img("poses-" + c.id)}<p class="k">${c.name}</p></div>`).join("")}</div><h3>Make it yours: colours, frame, hat and trail</h3><p class="s">The shape, the helmet and the light stay theirs. The plates, the cloth and the metal edges turn yours.</p>${img("wear")}<h3>Off Balance and Ring Out, with 4 and 16 players</h3><div class="r" style="grid-template-columns:repeat(2,1fr)">${["balance-tv-4", "balance-tv-16", "ring-tv-4", "ring-tv-16"].map((n) => img(n)).join("")}</div><div class="r" style="grid-template-columns:1.31fr 1.31fr .62fr;align-items:start"><div><h3>Four people picked the Captain</h3>${img("same")}</div><div><h3>Finding them among 16</h3>${img("find")}</div><div><h3>As a ghost, in Downhill</h3><img src="frames/ghost-close.webp"></div></div>`;
{ const p = await open("cast/sheet", 3000), h = await p.evaluate(() => Math.ceil(document.documentElement.scrollHeight)); await p.screenshot({ path: `${home}/sheets/the-cast.jpg`, type: "jpeg", quality: 85, fullPage: true }); console.log("sheet 3000 x", h); }
if (process.argv[2]) await Promise.all([[1280, "desk"], [390, "phone"]].map(async ([w, n]) => { const p = await open("cast/index.html", w); console.log(n, "overflow", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await p.screenshot({ path: `${process.argv[2]}/cast-${n}.png`, fullPage: true }); }));
await browser.close(); server.close(); console.log("built");
