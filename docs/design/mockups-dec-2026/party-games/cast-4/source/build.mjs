// Builds round four of the cast: DRAWN=<finished pictures> PLAY=<game frames> PHONES=<ghost and shop screens> FRAMES=<the arena with its TV panels> node cast-4/source/build.mjs [folder for page screenshots]
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { CAST, CAP, IDEA, UNIT, RANGE, THREE, GAMES, OWN, NOTES } from "./words.mjs";
const src = path.dirname(fileURLToPath(import.meta.url)), home = path.dirname(src), site = path.dirname(home), { DRAWN, PLAY, PHONES, FRAMES, PY = "python3" } = process.env, W = CAST.map((c) => c.id);
execFileSync(PY, ["-c", `
import os,sys
from PIL import Image
D,P,Q,F,H,W=sys.argv[1:]; W=W.split(","); o=H+"/frames"; os.makedirs(o,exist_ok=True)
L=[(f"{D}/studio/{n}.png",n) for n in ["lineup","back","shapes"]+["close-"+w for w in W+["captain"]]+["range-"+w for w in W]]+[(f"{P}/{g}-{w}.png",f"{g}-{w}") for g in ("grappler","moon-climb","roofbound","spacewalk") for w in W]+[(f"{Q}/{n}.png",n) for n in ("ghost","shop")]+[(f"{F}/ring/{t}.png","ring-"+t) for t in ("tv-4","tv-16")]
S="${process.env.SIGNED ?? ""}"
for p,n in L:
    f=f"{o}/{n}.webp"
    if not os.path.exists(p): print("not drawn:",n); continue
    if os.path.exists(f) and os.path.getmtime(p)<os.path.getmtime(f): continue
    im=Image.open(p).convert("RGB")
    if n.startswith(("grappler","moon-climb")):  # the app's own header, from that game's signed frame
        b=Image.open(S+("/swing" if n.startswith("g") else "/ricochet")+"/mid-390x844.jpg").convert("RGB"); b.paste(im,(0,104)); im=b
    im.save(f,quality=88,method=5)
    g=next((g for g in ("grappler","moon-climb","roofbound","spacewalk") if n.startswith(g+"-")),None)
    if g: x,y,s={"grappler":(40,690,500),"moon-climb":(60,840,500),"roofbound":(142,1080,500),"spacewalk":(258,760,380)}[g]; im.crop((x,y,x+s,y+s)).resize((500,500),0 if g=="spacewalk" else 3).save(f"{o}/{n}-near.webp",quality=88,method=5)
`, DRAWN, PLAY, PHONES, FRAMES, home, W.join(",")], { stdio: "inherit" });
const webp = (n) => { const b = fs.readFileSync(`${home}/frames/${n}.webp`), k = b.toString("latin1", 12, 16); return k === "VP8 " ? [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383] : [(b.readUIntLE(24, 3) & 0xffffff) + 1, (b.readUIntLE(27, 3) & 0xffffff) + 1]; };
const img = (n, alt = "") => { const [w, h] = webp(n); return `<img src="frames/${n}.webp" width="${w}" height="${h}" alt="${alt}" loading="lazy">`; };
const fig = (n, cap, sub = "") => `<figure><a href="frames/${n}.webp">${img(n, cap)}</a><figcaption><b>${cap}</b>${sub}</figcaption></figure>`;
const by = (i) => (i === "captain" ? CAP : CAST.find((c) => c.id === i)), ORDER = ["amp", "ohm", "volta", "captain", "farad", "gauss"].map(by);
const under = `<div class="names n6">${ORDER.map((c) => `<div style="--c:${c.e}"><b>${c.name}</b><span>${c.unit}</span></div>`).join("")}</div>`;
const near = (g, c) => `<a href="frames/${g}-${c.id}.webp">${img(`${g}-${c.id}-near`, `${c.name} in ${GAMES.find((x) => x[0] === g)[1]}`)}</a>`;
const one = (c) => `<section class="game" id="${c.id}" style="--c:${c.e}"><h2>${c.name}</h2><p class="lead">${c.unit}. ${c.line}</p><div class="who"><a href="frames/close-${c.id}.webp">${img("close-" + c.id, `${c.name}, up close`)}</a><div><p>${c.look}</p><p><b>Kit:</b> ${c.kit}</p><p><b>At home in:</b> ${c.home}.</p><div class="four">${GAMES.map((g) => `<figure>${near(g[0], c)}<figcaption>${g[1]}</figcaption></figure>`).join("")}</div></div></div><div class="wide">${fig("range-" + c.id, "Swinging, climbing, running, drifting, shoving")}</div></section>`;
fs.writeFileSync(`${home}/index.html`, `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Joulz party games, the cast, round four</title><link rel="stylesheet" href="source/page.css"></head><body>
<nav aria-label="Sections"><div><a href="#sheet">The squad</a><a href="#three">First three</a>${CAST.map((c) => `<a href="#${c.id}">${c.name}</a>`).join("")}<a href="#games">In the games</a><a href="#arena">Arena</a><a href="#ghost">Ghost and shop</a><a href="#notes">Worth knowing</a><a href="#earlier">Earlier rounds</a></div></nav><main>
<header><h1>The Joulz cast, round four</h1><p>${IDEA}</p></header>
<section id="sheet" style="padding-top:0"><div class="wide">${fig("lineup", "The squad and the Captain, at one scale")}</div>${under}<p style="margin-top:28px">${UNIT}</p><p>${RANGE}</p><div class="wide">${fig("shapes", "Shape alone")}</div><div class="wide">${fig("back", "From behind", "What you see in games like Roofbound")}</div><p><a href="sheets/the-cast-4.jpg">Everything on one sheet</a></p></section>
<section class="game" id="three"><h2>The three to show players first</h2><ol class="three">${THREE.map(([n, t]) => { const c = CAST.find((x) => x.name === n); return `<li style="--c:${c.e}"><a href="#${c.id}">${img("close-" + c.id, n)}</a><h3>${n}</h3><p>${t}</p></li>`; }).join("")}</ol></section>
${CAST.map(one).join("\n")}
<section class="game" id="captain"><h2>Captain Joulz</h2><div class="who"><a href="frames/close-captain.webp">${img("close-captain", "Captain Joulz, as signed")}</a><div><p>As signed, and not touched: his own model, suit, visor, bolt and cape. The five are built on his body, at his scale.</p></div></div></section>
<section class="game" id="games"><h2>In the games</h2>${GAMES.map(([g, n, t]) => `<h3>${n}</h3><p>${t}</p><div class="five">${CAST.map((c) => `<a href="frames/${g}-${c.id}.webp">${img(`${g}-${c.id}`, `${c.name} in ${n}`)}</a>`).join("")}</div>`).join("")}</section>
<section class="game" id="arena"><h2>In Ring Out</h2><p>The game is as you passed it. In a party the plates take each player’s colour, so four people can pick the Captain and still find themselves.</p><div class="wide">${fig("ring-tv-4", "With 4")}</div><div class="wide">${fig("ring-tv-16", "With 16")}</div></section>
<section class="game" id="ghost"><h2>As a ghost, and in the shop</h2><div class="two">${fig("ghost", "Ghost", "You’re Volta. Freya’s best climb is Farad, see-through and in his own light.")}${fig("shop", "Shop card", OWN)}</div></section>
<section class="game" id="notes"><h2>Worth knowing</h2><ul>${NOTES.map((x) => `<li>${x}</li>`).join("")}</ul></section>
<section class="game" id="earlier"><h2>Earlier rounds</h2><p><b>Not chosen:</b> <a href="../cast-3/index.html">round three</a>, better but still not what you wanted; <a href="../cast-2/index.html">round two</a>, which read as robots, cyborgs and aliens; <a href="../cast/index.html">round one</a>, where only the Captain and Ohm passed; and <a href="../characters/index.html">Contenders, Heavyweights and Bruisers</a>.</p></section></main></body></html>\n`);
const md = (s) => s.replace(/<\/?b>/g, "**").replace(/<[^>]+>/g, "");
fs.writeFileSync(`${home}/README.md`, `# Party games: the Joulz cast, round four

${IDEA} Open \`index.html\`, or [the one sheet](sheets/the-cast-4.jpg).

${md(UNIT)}

${md(RANGE)}

## The three to show players first

${THREE.map(([n, t], i) => `${i + 1}. **${n}.** ${t}`).join("\n")}

${CAST.map((c) => `## ${c.name}\n\n${c.unit}. ${c.line}\n\n${c.look}\n\n**Kit:** ${c.kit}\n\n**At home in:** ${c.home}.`).join("\n\n")}

## In the games

${GAMES.map(([, n, t]) => `- **${n}.** ${t}`).join("\n")}
- **Ring Out.** With 4 and with 16 on the TV.

## What you buy

${OWN}

## Worth knowing

${NOTES.map((x) => `- ${md(x)}`).join("\n")}

## Earlier rounds, not chosen

[Round three](../cast-3/README.md), better but still not what Joe wanted. [Round two](../cast-2/README.md). [Round one](../cast/README.md). [Contenders, Heavyweights and Bruisers](../characters/README.md).

## How it is made

\`source/\`: \`forge.py\` cuts plate from outlines and bends it to the body, \`unit.py\` is the kit they share, \`squad.py\` is the five, \`coats.py\` and \`finish.py\` the paint and wear, \`poses4.py\` the poses. \`studio4.py\`, \`sprites4.py\` and \`ring4.py\` draw them in Blender. \`toon.py\`, \`games.mjs\` and \`others.py\` set them into the signed games, \`phones.mjs\` draws the ghost and the shop card, and \`build.mjs\` makes this page and the sheet.
`);
const sheet = `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><link rel="stylesheet" href="source/page.css"><style>html,body{padding:0;margin:0}body{width:2400px;padding:56px 0 64px;font-size:26px;line-height:36px}.p{padding:0 64px}h1{font-size:84px;line-height:92px;margin:0 0 14px}h2{font-size:50px;line-height:58px;margin:56px 0 22px}img{display:block;width:100%;height:auto}.n{display:grid;grid-template-columns:repeat(6,1fr);gap:24px;padding:22px 64px 0}.n div{border-top:7px solid var(--c);padding-top:12px}.n b{font-size:34px;display:block}.c{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.c>div{position:relative}.c .t{padding:14px 0 10px}.c b{font-size:34px}.c img{border-radius:12px;height:760px;object-fit:cover;object-position:50% 12%}.r{display:grid;grid-template-columns:230px repeat(5,1fr);gap:16px;align-items:center;margin-bottom:16px}.r img{border-radius:12px}.r b{font-size:32px;line-height:38px}.a{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-bottom:24px}.e{display:grid;grid-template-columns:540px 540px 1fr;gap:24px;align-items:start}.a img,.e img{border-radius:12px}.m{display:grid;gap:43px}.t3{display:grid;grid-template-columns:repeat(3,1fr);gap:40px}.t3 b{font-size:36px;display:block;border-top:7px solid var(--c);padding-top:14px;margin-bottom:6px}</style></head><body>
<div class="p"><h1>The Joulz cast, round four</h1><p style="max-width:1900px;margin:0 0 28px">${IDEA}</p></div>${img("lineup")}<div class="n">${ORDER.map((c) => `<div style="--c:${c.e}"><b>${c.name}</b>${c.unit}</div>`).join("")}</div>
<div class="p"><h2>Up close</h2><div class="c">${["volta", "ohm", "farad", "amp", "gauss", "captain"].map(by).map((c) => `<div>${img("close-" + c.id)}<div class="t"><b>${c.name}</b><br>${c.line}</div></div>`).join("")}</div>
<h2>Small, inside the games</h2>${GAMES.map(([g, n]) => `<div class="r"><b>${n}</b>${["volta", "ohm", "farad", "amp", "gauss"].map((w) => img(`${g}-${w}-near`)).join("")}</div>`).join("")}
<h2>In the arena, as a ghost, in the shop, and in motion</h2><div class="a">${img("ring-tv-4")}${img("ring-tv-16")}</div><div class="e">${img("ghost")}${img("shop")}<div class="m">${["farad", "volta", "ohm"].map((w) => img("range-" + w)).join("")}</div></div>
<h2>The three to show players first</h2><div class="t3">${THREE.map(([n, t], i) => `<div style="--c:${CAST.find((x) => x.name === n).e}"><b>${i + 1}. ${n}</b>${t}</div>`).join("")}</div></div></body></html>`;
const type = { html: "text/html; charset=utf-8", css: "text/css", webp: "image/webp", woff2: "font/woff2", ttf: "font/ttf", jpg: "image/jpeg" };
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]); if (u === "/cast-4/sheet") return r.setHeader("content-type", type.html).end(sheet.replaceAll('src="frames', 'src="/cast-4/frames').replace("source/page.css", "/cast-4/source/page.css").replaceAll(' loading="lazy"', "")); const f = path.join(site, u); if (!fs.existsSync(f)) { console.log("missing", u); return r.writeHead(404).end(); } r.setHeader("content-type", type[f.split(".").pop()] ?? "application/octet-stream").end(fs.readFileSync(f)); }).listen(0);
const { chromium } = createRequire("/opt/")("playwright"), b = await chromium.launch(), at = `http://127.0.0.1:${server.address().port}/cast-4/`; fs.mkdirSync(`${home}/sheets`, { recursive: true });
{ const p = await b.newPage({ viewport: { width: 2400, height: 1200 } }); await p.goto(at + "sheet", { waitUntil: "networkidle" }); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: `${home}/sheets/the-cast-4.jpg`, type: "jpeg", quality: 86, fullPage: true }); console.log("sheet", await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight])); }
for (const w of [1280, 390]) { const p = await b.newPage({ viewport: { width: w, height: 900 } }); await p.goto(at + "index.html", { waitUntil: "networkidle" }); console.log("page", w, "overflow", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await p.evaluate(async () => { document.querySelectorAll("img").forEach((i) => (i.loading = "eager")); await Promise.all([...document.images].map((i) => i.decode())); }); if (process.argv[2]) await p.screenshot({ path: `${process.argv[2]}/page-${w}.png`, fullPage: true }); }
await b.close(); server.close();
