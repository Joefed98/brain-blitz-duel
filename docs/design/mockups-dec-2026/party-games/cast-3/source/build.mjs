// Builds round three of the cast: PICS=<drawn pictures> FRAMES=<arena frames with the TV panels> node cast-3/source/build.mjs [folder for page screenshots]
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { CAST, OHM, CAP, RULE, LIGHT, GAMES, NOTES } from "./words.mjs";
const src = path.dirname(fileURLToPath(import.meta.url)), home = path.dirname(src), site = path.dirname(home), { PICS, FRAMES } = process.env, ALL = CAST.flatMap((c) => c.designs.map((d) => d.id));
const names = ["lineup", "shapes", "back", ...[...ALL, "ohm_trooper", "captain"].flatMap((d) => ["close-" + d, "poses-" + d])];
execFileSync("python3", ["-c", `
import os,sys
from PIL import Image
P,F,H,N=sys.argv[1:]; os.makedirs(H+"/frames",exist_ok=True)
L=[(f"{P}/studio/{n}.png",n) for n in N.split(",")]+[(f"{F}/{g}/{t}.png",f"{g}-{t}") for g in ("ring",) for t in ("tv-4","tv-16")]
for p,n in L:
    o=f"{H}/frames/{n}.webp"
    if not os.path.exists(p): print("not drawn:",n); continue
    if not os.path.exists(o) or os.path.getmtime(p)>os.path.getmtime(o): Image.open(p).convert("RGB").save(o,quality=88,method=5)
`, PICS, FRAMES, home, names.join(",")], { stdio: "inherit" });
const webp = (n) => { const b = fs.readFileSync(`${home}/frames/${n}.webp`), k = b.toString("latin1", 12, 16); return k === "VP8 " ? [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383] : [(b.readUIntLE(24, 3) & 0xffffff) + 1, (b.readUIntLE(27, 3) & 0xffffff) + 1]; };
const img = (n, alt = "") => { const [w, h] = webp(n); return `<img src="frames/${n}.webp" width="${w}" height="${h}" alt="${alt}" loading="lazy">`; };
const fig = (n, cap, sub = "") => `<figure><a href="frames/${n}.webp">${img(n, cap)}</a><figcaption><b>${cap}</b>${sub}</figcaption></figure>`;
const by = (i) => CAST.find((c) => c.id === i), two = (i) => by(i).designs.map((d) => ({ name: by(i).name, e: by(i).e, line: d.name, mine: d.id === by(i).pick }));
const ORDER = [...two("static"), ...two("spark"), { name: "Ohm", e: OHM.e, line: "Brought into line" }, { name: "Captain", e: CAP.e, line: "As signed" }, ...two("flux"), ...two("ember"), ...two("coil")];
const under = `<div class="names n12">${ORDER.map((c) => `<div style="--c:${c.e}"><b>${c.name}</b><span>${c.line}</span>${c.mine ? "<em>My pick</em>" : ""}</div>`).join("")}</div>`;
const card = (c, d, i) => `<div class="${d.id === c.pick ? "mine" : ""}"><a href="frames/close-${d.id}.webp">${img("close-" + d.id, `${c.name}, ${d.name}, up close`)}</a><h3>${i}${d.name}</h3><p class="line">${d.line}</p><p>${d.look}</p><p><b>Kit:</b> ${d.kit}</p><div class="mo"><a href="frames/poses-${d.id}.webp">${img("poses-" + d.id, `${d.name}: run, hit, fall, win`)}</a></div></div>`;
const one = (c) => `<section class="game" id="${c.id}"><h2>${c.name}</h2><p class="lead">${c.kind}. Two designs, each in a run, a hit, a fall and a win.</p><div class="d3" style="--n:2;--c:${c.e}">${c.designs.map((d, i) => card(c, d, `${i + 1}. `)).join("")}</div><h3 style="margin-top:28px">My pick</h3><p>${c.why}</p></section>`;
fs.writeFileSync(`${home}/index.html`, `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Joulz party games, the cast, round three</title><link rel="stylesheet" href="source/page.css"></head><body>
<nav aria-label="Sections"><div><a href="#sheet">The squad</a>${CAST.map((c) => `<a href="#${c.id}">${c.name}</a>`).join("")}<a href="#ohm">Ohm and the Captain</a><a href="#games">In Ring Out</a><a href="#notes">Worth knowing</a><a href="#earlier">Earlier rounds</a></div></nav><main>
<header><h1>The Joulz cast, round three</h1><p><b>Not chosen: better, but still not what Joe wants. <a href="../cast-4/index.html">Round four</a> replaces it.</b></p><p>${RULE}</p></header>
<section id="sheet" style="padding-top:0"><div class="wide">${fig("lineup", "Everyone, at the same scale")}</div>${under}<div class="wide">${fig("shapes", "Shape alone", "In the same order")}</div><div class="wide">${fig("back", "From behind", "Where most of the kit is worn")}</div><p style="margin-top:28px">${LIGHT}</p><p><a href="sheets/the-cast-3.jpg">Everything on one sheet</a></p></section>
${CAST.map(one).join("\n")}
<section class="game" id="ohm"><h2>Ohm and the Captain</h2><div class="d3" style="--n:2">${card(OHM, OHM.d, "Ohm, ")}${card(CAP, CAP.d, "Captain Joulz, ")}</div></section>
<section class="game" id="games"><h2>In Ring Out</h2><p>${GAMES}</p><div class="wide">${fig("ring-tv-4", "With 4")}</div><div class="wide">${fig("ring-tv-16", "With 16")}</div></section>
<section class="game" id="notes"><h2>Worth knowing</h2><ul>${NOTES.map((x) => `<li>${x}</li>`).join("")}</ul></section>
<section class="game" id="earlier"><h2>Earlier rounds</h2><p><b>Not chosen:</b> <a href="../cast-2/index.html">round two of the cast</a>, which read as robots, cyborgs and aliens; <a href="../cast/index.html">round one of the cast</a>, where only the Captain and Ohm passed; and <a href="../characters/index.html">Contenders, Heavyweights and Bruisers</a>.</p></section></main></body></html>\n`);
const md = (s) => s.replace(/<\/p><p>/g, "\n\n").replace(/<\/?p>/g, "").replace(/<\/?b>/g, "**").replace(/<[^>]+>/g, "");
fs.writeFileSync(`${home}/README.md`, `# Party games: the Joulz cast, round three

**Not chosen: better, but still not what Joe wants. [Round four](../cast-4/README.md) replaces it.**

${RULE} Open \`index.html\`, or [the one sheet](sheets/the-cast-3.jpg).

${LIGHT}

${CAST.map((c) => `## ${c.name}: ${c.kind.toLowerCase()}\n\n${c.designs.map((d, i) => `${i + 1}. **${d.name}.** ${d.line} ${d.look} **Kit:** ${d.kit}`).join("\n")}\n\n**My pick:** ${c.why}`).join("\n\n")}

## Ohm and the Captain

**Ohm.** ${OHM.d.look} ${OHM.d.kit}

**The Captain.** ${CAP.d.look}

## In Ring Out

${GAMES}

## Worth knowing

${NOTES.map((x) => `- ${md(x)}`).join("\n")}

## Earlier rounds, not chosen

[Round two of the cast](../cast-2/README.md), which read as robots, cyborgs and aliens. [Round one](../cast/README.md), where only the Captain and Ohm passed. [Contenders, Heavyweights and Bruisers](../characters/README.md).

## Rebuilding

The Captain's body and signed source come from \`../cast/source/\`, and the plate tools from \`../cast-2/source/kit.py\`. This round adds \`source/squad.py\` (the eleven suits), \`source/cloths.py\` (what each is made of), \`source/moves.py\` (how they stand and move), \`source/crew.py\` (puts them together), \`source/studio3.py\` and \`source/ring3.py\`. Blender is \`bpy\` from PyPI, with \`scikit-image\` and \`scipy\`. \`OUT\` is the folder, \`FONT\` a TTF of Archivo Black, \`SCULPT_CACHE\` where finished solids are kept, \`DRAFT=1\` a quick look.

1. \`python source/studio3.py lineup shapes back close-<design> poses-<design>\`
2. \`python source/ring3.py ring/tv-4 ring/tv-16\`. The set is round 3's own.
3. \`PICS=<out> FRAMES=<frames> node ../round-3/source/capture.mjs ring/tv-4 ring/tv-16\` puts the TV panels on and checks the text.
4. \`PICS=<out> FRAMES=<frames> node source/build.mjs\` writes this file, \`index.html\` and the sheet. The words are in \`source/words.mjs\`.
`);
const { chromium } = createRequire(import.meta.url)("playwright"), types = { ".html": "text/html", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".jpg": "image/jpeg" }, extra = {};
const server = http.createServer((q, s) => { const u = decodeURIComponent(new URL(q.url, "http://x").pathname); if (extra[u]) return s.writeHead(200, { "content-type": "text/html" }), s.end(extra[u]); fs.readFile(path.join(site, u), (e, b) => (e ? (s.writeHead(404), s.end()) : (s.writeHead(200, { "content-type": types[path.extname(u)] ?? "text/plain" }), s.end(b)))); }).listen(0);
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), base = `http://localhost:${server.address().port}`; fs.mkdirSync(`${home}/sheets`, { recursive: true });
const open = async (u, w) => { const p = await browser.newPage({ viewport: { width: w, height: 1000 } }); p.on("response", (r) => r.status() >= 400 && console.log("missing", r.url())); await p.goto(`${base}/${u}`); await p.evaluate(async () => { document.querySelectorAll("img").forEach((i) => (i.loading = "eager")); await Promise.all([...document.images].map((i) => i.decode())); await document.fonts.ready; }); return p; };
const cell = (c, d, t) => `<div class="c">${img("close-" + d.id)}<div><p class="k">${t}${d.id === c.pick ? `<em style="border-color:${c.e}">My pick</em>` : ""}</p><p class="s">${d.line}</p>${img("poses-" + d.id)}<p class="s">${d.kit}</p></div></div>`;
const row = (c) => `<h3 style="--c:${c.e}"><i></i>${c.name}<small>${c.kind}</small></h3><div class="r">${c.designs.map((d, i) => cell(c, d, `${i + 1}. ${d.name}`)).join("")}</div>`;
extra["/cast-3/sheet"] = `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="source/page.css"><style>body{width:3000px;padding:60px}h1{font-size:92px}h1+p{font-size:38px;color:var(--jz-text-2);margin-top:12px;max-width:none}img{display:block;width:100%;height:auto;border-radius:12px}h3{font-size:56px;margin:56px 0 18px}h3 i{display:inline-block;width:20px;height:42px;border-radius:6px;background:var(--c);margin-right:18px;vertical-align:-3px}h3 small{font-size:34px;font-weight:500;color:var(--jz-text-2);margin-left:20px}.r{display:grid;gap:36px;grid-template-columns:1fr 1fr}.c{display:grid;grid-template-columns:540px 1fr;gap:26px;align-items:start}.names b{font-size:34px}.names span,.names em{font-size:27px}.k{font-size:42px;font-weight:700;margin:0;max-width:none}.k em{font-style:normal;font-size:26px;border:3px solid;border-radius:99px;padding:3px 16px 5px;margin-left:16px;vertical-align:4px}.s{font-size:30px;color:var(--jz-text-2);max-width:none;margin:4px 0 18px;line-height:1.35}.c img+.s{margin-top:16px}</style><h1>The Joulz cast, round three</h1><p><b>Not chosen: better, but still not what Joe wants. <a href="../cast-4/index.html">Round four</a> replaces it.</b></p><p>A squad of soldiers in armour, all built on the Captain’s own signed body. Two designs for each of the five. Small pictures: a run, a hit, a fall and a win. Modelled in Blender. Mockups only.</p><div style="margin-top:36px">${img("lineup")}</div>${under}<div style="margin-top:36px">${img("shapes")}</div><div style="margin-top:24px">${img("back")}</div>${CAST.map(row).join("")}<h3 style="--c:${OHM.e}"><i></i>Ohm, brought into line, and the Captain, as signed</h3><div class="r">${cell(OHM, OHM.d, "Ohm")}${cell(CAP, CAP.d, "Captain Joulz")}</div><h3 style="--c:#fff"><i></i>My five in Ring Out, with 4 and 16 players</h3><div class="r">${img("ring-tv-4")}${img("ring-tv-16")}</div>`;
{ const p = await open("cast-3/sheet", 3000), h = await p.evaluate(() => Math.ceil(document.documentElement.scrollHeight)); await p.screenshot({ path: `${home}/sheets/the-cast-3.jpg`, type: "jpeg", quality: 85, fullPage: true }); console.log("sheet 3000 x", h); }
if (process.argv[2]) await Promise.all([[1280, "desk"], [390, "phone"]].map(async ([w, n]) => { const p = await open("cast-3/index.html", w); console.log(n, "overflow", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await p.screenshot({ path: `${process.argv[2]}/cast3-${n}.png`, fullPage: true }); }));
await browser.close(); server.close(); console.log("built");
