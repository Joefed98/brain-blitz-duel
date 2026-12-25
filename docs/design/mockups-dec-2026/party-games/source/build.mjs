// Builds index.html, README.md and sheets/*.jpg from content.mjs and the frames: node source/build.mjs
// New PNG frames are packed to WebP first (and the PNGs removed).
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { LIST, GAMES, NIGHT, RANK, SERVER, NOTES } from "./content.mjs";
const src = path.dirname(fileURLToPath(import.meta.url)), home = path.dirname(src);
execFileSync("python3", ["-c", `
import glob,os,sys
from PIL import Image
from concurrent.futures import ProcessPoolExecutor as P
def f(p):
    Image.open(p).convert("RGB").save(p[:-3]+"webp",quality=84,method=5); os.remove(p)
if __name__=="__main__":
    with P(4) as e: list(e.map(f,glob.glob(sys.argv[1]+"/frames/*/*.png")))
`, home], { stdio: "inherit" });
const has = (f) => fs.existsSync(`${home}/frames/${f}.webp`), size = (f) => (f.includes("375x667") ? [750, 1334] : /390x844|-ph$/.test(f) ? [780, 1688] : [1920, 1080]);
const img = (f, alt, lazy = true) => { if (!has(f)) throw new Error("no frame " + f); const [w, h] = size(f); return `<img src="frames/${f}.webp" width="${w}" height="${h}" alt="${alt.replace(/"/g, "&quot;")}"${lazy ? ' loading="lazy"' : ""}>`; };
const fig = (f, cap, sub = "") => `<figure><a href="frames/${f}.webp">${img(f, cap)}</a><figcaption><b>${cap}</b>${sub}</figcaption></figure>`;
const list = (a) => `<ul>${a.map((x) => `<li>${x}</li>`).join("")}</ul>`, rows = (a) => a.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("");
const EXTRA = { storm: [["phone-storm-375x667", "In the storm"], ["phone-storm-390x844", "In the storm"]], tall: [["phone-say-390x844", "Saying it"]], talk: [["phone-say-390x844", "Talking big"]], ring: [["phone-crowd-375x667", "In the crowd"], ["phone-crowd-390x844", "In the crowd"]], loud: [], boat: [["story-5-ph", "The other side turns"]] };
const phones = (g) => [["phone-tv-375x667", "With a TV", "375 x 667"], ["phone-tv-390x844", "With a TV", "390 x 844"], ["phone-online-375x667", "Online, phone alone", "375 x 667"], ["phone-online-390x844", "Online, phone alone", "390 x 844"], ...EXTRA[g.id].map(([f, c]) => [f, c, f.includes("375") ? "375 x 667" : "390 x 844"])];
const game = (g) => { const p = phones(g); return `<section class="game" id="${g.id}"><h2>${g.name}${g.sub ? ` <span class="sub">${g.sub}</span>` : ""}</h2><p class="lead">${g.line}</p>
<dl class="facts"><dt>Players</dt><dd>${g.players}</dd><dt>Length</dt><dd>${g.length}</dd><dt>Plays as</dt><dd>${g.modes}</dd><dt>Whose idea</dt><dd>${g.whose}</dd></dl>
<p class="page">Page one: how it plays</p>
<div class="two"><div><h3>The rules</h3><ol class="rules">${g.rules.map((r) => `<li>${r}</li>`).join("")}</ol></div><div><h3>With 3 and with 12</h3><p>${g.crowd}</p></div></div>
<div class="wide">${fig(`${g.id}/tv-mid`, "The TV, mid-round", "1920 x 1080")}</div>
<div class="phones ${["", "", "", "", "", "five", "six"][p.length]}">${p.map(([f, c, s]) => fig(`${g.id}/${f}`, c, s)).join("")}</div>
<p class="page">Page two: why it works, and what might not</p>
<div class="two"><div>${fig(`${g.id}/tv-moment`, "The moment the room reacts", g.room)}</div><div>${fig(`${g.id}/tv-twelve`, "The same game with 12", "Everything is still at least 28 px on the TV.")}</div></div>
<div class="two"><div><h3>Scored to 200</h3><table>${rows(g.score)}</table><p style="margin-top:12px">${g.scoreNote}</p></div><div><h3>How the server decides</h3><p>${g.server}</p><h3 style="margin-top:20px">Lag</h3><p>${g.lag}</p></div></div>
<div class="two"><div><h3>What could go wrong</h3>${list(g.wrong)}</div><div><h3>The name</h3><p>${g.legal}</p></div></div>
<h3 style="margin-top:36px">One round, start to finish</h3><div class="story">${g.story.map(([t, s], i) => `<figure><span class="pair"><a href="frames/${g.id}/story-${i + 1}-tv.webp">${img(`${g.id}/story-${i + 1}-tv`, `${t}, on the TV`)}</a><a href="frames/${g.id}/story-${i + 1}-ph.webp">${img(`${g.id}/story-${i + 1}-ph`, `${t}, on Sam’s phone`)}</a></span><figcaption><b>${i + 1}. ${t}</b>${s}</figcaption></figure>`).join("")}</div>
<p style="margin-top:20px"><a href="sheets/${g.id}.jpg">Contact sheet for ${g.name}</a></p></section>`; };
const mine = LIST.filter((l) => l[9]).length;
const idea = ([n, who, pl, len, modes, tv, para, verdict]) => `<div class="idea"><div><h3>${n}</h3><div class="meta">${who}<br>Players: ${pl}<br>${len}<br>${modes}</div><span class="v">${verdict}</span></div><div><p>${para}</p><p class="tv"><b>On the TV:</b> ${tv}</p></div></div>`;
const nav = [["rank", "Ranking"], ...GAMES.map((g) => [g.id, g.name]), ["night", "Party Night"], ["list", "All the ideas"], ["server", "Live server"], ["notes", "Notes"]];
const html = `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Joulz party games</title><link rel="stylesheet" href="source/page.css"></head><body>
<nav aria-label="Sections"><div>${nav.map(([h, t]) => `<a href="#${h}">${t}</a>`).join("")}</div></nav><main>
<header><h1>Party games for Joulz</h1><p>Games where the fun comes from the other people in the room. ${LIST.length} ideas, ${mine} of them new, six worked up in full, and one evening that ties them together. December 2026, mockups only: nothing here is built.</p></header>
<section class="moved"><h2>Round 2 has moved on from this</h2><p>Joe wants action games on the TV, not talking games. Tall Story, Big Talk, Loudspeller and Same Boat are dropped, and so is the ranking below. Join the Storm and Ring Out carry on.</p><p><a href="round-3/index.html"><b>See the eight arena games in round 3</b></a>, <a href="characters/index.html">who you play as</a>, or <a href="round-2/index.html">their rules in round 2</a></p></section>
<section id="rank" style="padding-top:12px"><h2>The ranking</h2><p>Build Tall Story first, then Join the Storm. Keep Ring Out, but not as the pilot.</p>
<ol class="rank">${RANK.order.map(([n, w], i) => `<li><span class="n">${i + 1}</span><a href="#${GAMES[i].id}">${n}</a><p>${w}</p></li>`).join("")}</ol>
<div class="two"><div><h3>Ring Out as the pilot</h3>${RANK.pilot.map((p) => `<p style="margin-bottom:12px">${p}</p>`).join("")}</div><div><h3>The two to prototype first</h3>${RANK.first.map(([n, w]) => `<p style="margin-bottom:12px"><b>${n}.</b> ${w}</p>`).join("")}<p>${RANK.plumbing}</p></div></div></section>
${GAMES.map(game).join("\n")}
<section class="game" id="night"><h2>A Party Night</h2><p>${NIGHT.intro}</p><div class="night">${NIGHT.steps.map(([f, t, s]) => { const p = f.includes("phone"); return `<figure class="${p ? "p" : ""}"><a href="frames/${f}.webp">${img(f, t)}</a><figcaption><b>${t}</b>${s}</figcaption></figure>`; }).join("")}</div>
<div class="two"><div><h3>Where the layers go</h3><table>${rows(NIGHT.layers)}</table></div><div><h3>House rules</h3>${list(NIGHT.rules)}</div></div><p style="margin-top:20px"><a href="sheets/night.jpg">Contact sheet for the Party Night</a></p></section>
<section class="game" id="list"><h2>All ${LIST.length} ideas</h2><p>Every idea Joe already had is judged here, then ${mine} new ones. The label is my verdict.</p><div style="margin-top:28px">${LIST.map(idea).join("")}</div></section>
<section class="game" id="server"><h2>What the live server still needs</h2><p>Read from docs/live/server-plan.md and the code on claude/live-server-stage1-dec24. None of this exists yet.</p><div class="scroll"><table style="margin-top:24px;min-width:680px"><tr><th>What</th><th>Why it isn’t there today</th><th>Who needs it</th></tr>${rows(SERVER)}</table></div></section>
<section class="game" id="notes"><h2>Notes</h2><div style="margin-top:16px">${list(NOTES)}</div></section>
</main></body></html>\n`;
fs.writeFileSync(`${home}/index.html`, html);
fs.writeFileSync(`${home}/README.md`, `# Party games, December 2026

**Round 2 replaces this: [the eight arena games](round-2/README.md).** Joe wants action games on the TV. Tall Story, Big Talk, Loudspeller and Same Boat are dropped; Join the Storm and Ring Out carry on. What follows is round 1, kept as it was.

Ideas and mockups only: no app code. Open \`index.html\` for everything (all ${LIST.length} ideas, the six concepts, storyboards, the Party Night, the live-server list).

## Ranking

${RANK.order.map(([n, w], i) => `${i + 1}. **${n}.** ${w}`).join("\n")}

**Prototype first:** ${RANK.first.map((f) => f[0]).join(", then ")}. ${RANK.plumbing}

**Ring Out as the pilot:** ${RANK.pilot.join(" ")}

## Contact sheets

${[...GAMES.map((g) => [g.id, g.name]), ["night", "Party Night"]].map(([i, n]) => `- [${n}](sheets/${i}.jpg)`).join("\n")}

## Notes

${NOTES.map((n) => `- ${n}`).join("\n")}

## Rebuilding

- \`node source/capture.mjs [game[/frame]]\` draws the frames with the pre-installed Chromium and fails on cut text, TV text under 28 px, phone text under 13 px, text past an edge or text over text.
- \`node source/build.mjs\` packs the frames to WebP and writes \`index.html\`, this file and the sheets. The words are in \`source/content.mjs\`.
- \`assets/\` holds copies of the app's own tokens, font (Archivo, OFL), Captain Joulz and medals.
`);

/* ---- contact sheets ---- */
const cell = (f, t, h, s = "") => { const [w0, h0] = size(f); return `<figure style="width:${(h * w0) / h0}px"><img src="frames/${f}.webp" style="width:100%;height:${h}px"><figcaption><b>${t}</b>${s}</figcaption></figure>`; };
const shell = (title, line, body) => `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="source/page.css"><style>body{width:2400px;padding:56px}h1{font-size:72px}.r{display:flex;gap:28px;margin-top:34px;align-items:flex-start}figcaption{font-size:22px;line-height:1.3}figcaption b{font-size:26px}.lead{font-size:34px}img{object-fit:cover}</style><h1>${title}</h1><p class="lead" style="max-width:none">${line}</p>${body}`;
const sheet = (g) => shell(`${GAMES.indexOf(g) + 1}. ${g.name}${g.sub ? `, ${g.sub}` : ""}`, `${g.line} <span class="t2">Players: ${g.players}. ${g.length}.</span>`, `<div class="r">${cell(`${g.id}/tv-mid`, "TV, mid-round", 416)}${cell(`${g.id}/tv-moment`, "The moment the room reacts", 416)}${cell(`${g.id}/tv-twelve`, "With 12 players", 416)}</div><div class="r" style="justify-content:space-between">${phones(g).map(([f, c, s]) => cell(`${g.id}/${f}`, c, 690, s)).join("")}</div><div class="r" style="flex-wrap:wrap;gap:34px 28px">${g.story.map(([t], i) => `<figure style="width:551px"><span class="pair" style="grid-template-columns:1fr 112px">${img(`${g.id}/story-${i + 1}-tv`, "", false)}${img(`${g.id}/story-${i + 1}-ph`, "", false)}</span><figcaption><b>${i + 1}. ${t}</b></figcaption></figure>`).join("")}</div>`);
const night = shell("A Party Night", "Six friends, six rounds, about 25 minutes.", `<div class="r" style="flex-wrap:wrap;gap:34px 28px">${NIGHT.steps.map(([f, t]) => { const p = f.includes("phone"); return `<figure style="width:${551}px"><span style="display:flex;justify-content:center;height:310px;background:var(--jz-surface);border-radius:10px">${img(f, "", false).replace("<img", `<img style="height:310px;width:auto${p ? "" : ";max-width:100%"}"`)}</span><figcaption><b>${t}</b></figcaption></figure>`; }).join("")}</div><div class="r" style="justify-content:center">${["setup-375x667", "setup-390x844", "stake-375x667", "stake-390x844", "bid-390x844", "end-390x844"].map((f, i) => cell(`night/phone-${f}`, ["Setting up", "Setting up", "Double or nothing", "Double or nothing", "The Bid", "The end"][i], 690, f.includes("375") ? "375 x 667" : "390 x 844")).join("")}</div>`);
const { chromium } = createRequire(import.meta.url)("playwright");
const pages = Object.fromEntries([...GAMES.map((g) => [`/s/${g.id}`, sheet(g)]), ["/s/night", night]].map(([k, v]) => [k, v.replaceAll('src="frames', 'src="/frames').replaceAll('href="source', 'href="/source')]));
const types = { ".html": "text/html", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".jpg": "image/jpeg" };
const server = http.createServer((q, s) => { const u = decodeURIComponent(new URL(q.url, "http://x").pathname); if (pages[u]) return s.writeHead(200, { "content-type": "text/html" }), s.end(pages[u]); fs.readFile(path.join(home, u), (e, b) => (e ? (s.writeHead(404), s.end()) : (s.writeHead(200, { "content-type": types[path.extname(u)] ?? "text/plain" }), s.end(b)))); }).listen(0);
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), base = `http://localhost:${server.address().port}`;
fs.mkdirSync(`${home}/sheets`, { recursive: true });
await Promise.all(Object.keys(pages).map(async (u) => { const p = await browser.newPage({ viewport: { width: 2400, height: 1200 } }); p.on("response", (r) => r.status() >= 400 && console.log("missing", r.url())); await p.goto(base + u, { waitUntil: "networkidle" }); await p.screenshot({ path: `${home}/sheets/${u.slice(3)}.jpg`, type: "jpeg", quality: 84, fullPage: true }); await p.close(); }));
if (process.argv[2]) for (const [w, n] of [[1280, "desk"], [390, "phone"]]) { const p = await browser.newPage({ viewport: { width: w, height: 900 } }); await p.goto(`${base}/index.html`); await p.evaluate(async () => { document.querySelectorAll("img").forEach((i) => (i.loading = "eager")); await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); }); console.log(n, "overflow", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await p.screenshot({ path: `${process.argv[2]}/index-${n}.png`, fullPage: true }); }
await browser.close(); server.close(); console.log("built");
