// Builds round 2: node round-2/source/build.mjs [folder for page screenshots]. Packs the frames to WebP, then writes index.html, README.md and the sheets.
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { DECIDED, GAMES, BEST, RANK, EASE, FIND, NEED, NOTES } from "./content.mjs";
const src = path.dirname(fileURLToPath(import.meta.url)), home = path.dirname(src), site = path.dirname(home);
execFileSync("python3", ["-c", `
import glob,os,sys
from PIL import Image
from concurrent.futures import ProcessPoolExecutor as P
def f(p):
    Image.open(p).convert("RGB").save(p[:-3]+"webp",quality=84,method=5); os.remove(p)
if __name__=="__main__":
    with P(4) as e: list(e.map(f,glob.glob(sys.argv[1]+"/frames/*/*.png")))
`, home], { stdio: "inherit" });
const G = Object.fromEntries(GAMES.map((g) => [g.id, g])), size = (f) => (f.includes("375x667") ? [750, 1334] : f.includes("phone") ? [780, 1688] : [1920, 1080]);
const img = (f, alt = "") => { if (!fs.existsSync(`${home}/frames/${f}.webp`)) throw new Error("no frame " + f); const [w, h] = size(f); return `<img src="frames/${f}.webp" width="${w}" height="${h}" alt="${alt.replace(/"/g, "&quot;")}" loading="lazy">`; };
const fig = (f, cap, sub = "") => `<figure><a href="frames/${f}.webp">${img(f, cap)}</a><figcaption><b>${cap}</b>${sub}</figcaption></figure>`;
const list = (a) => `<ul>${a.map((x) => `<li>${x}</li>`).join("")}</ul>`, rows = (a) => a.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("");
for (const g of GAMES) { const n = g.score.slice(0, -1).map((r) => { const m = [...r[1].matchAll(/(\d+)/g)].map((x) => +x[1]); return Math.max(...m); }).reduce((a, b) => a + b); if (n !== 200) throw new Error(`${g.name} scores ${n}`); }
const game = (g, i) => `<section class="game" id="${g.id}"><h2>${i + 1}. ${g.name}</h2><p class="lead">${g.line}</p><p class="shoutq">${g.shout}</p>
<dl class="facts"><dt>Players</dt><dd>${g.players}</dd><dt>Length</dt><dd>${g.length}</dd><dt>Whose idea</dt><dd>${g.whose}</dd></dl>
<div class="pair2">${fig(`${g.id}/tv-4`, "On the TV with 4")}${fig(`${g.id}/tv-16`, "On the TV with 16")}</div>
<div class="two"><div><h3>How it plays</h3><ol class="rules">${g.how.map((x) => `<li>${x}</li>`).join("")}</ol></div><div><h3>Winning</h3><p>${g.win}</p><h3 class="gap">Knocked out: ${g.out[0].toLowerCase()}</h3><p>${g.out[1]}</p></div></div>
<h3 style="margin-top:36px">One great moment</h3><div class="strip4">${g.strip.map((t, k) => `<figure><a href="frames/${g.id}/m${k + 1}.webp">${img(`${g.id}/m${k + 1}`, t)}</a><figcaption><b>${k + 1}. ${t}</b></figcaption></figure>`).join("")}</div>
<div class="ctl">${fig(`${g.id}/phone-390x844`, "The controller", "390 x 844")}${fig(`${g.id}/phone-375x667`, "The controller", "375 x 667")}${fig(`${g.id}/phone-out`, g.out[0], "390 x 844")}<div><h3>The thumbs</h3><p>${g.phone}</p><h3 class="gap">Scored to 200</h3><table>${rows(g.score)}</table></div></div>
<div class="two"><div><h3>With a 150 ms delay <span class="tick">${g.lag[0]}</span></h3><p>${g.lag[1]}</p></div><div><h3>For the live server <span class="tick">${g.server[0]}</span></h3><p>${g.server[1]}</p></div><div><h3>What could go wrong</h3><p>${g.risk}</p></div><div><h3>How close to other games, and the name</h3><p>${g.legal}</p>${g.note ? `<p style="margin-top:12px">${g.note}</p>` : ""}</div></div></section>`;
const table = `<div class="scroll"><table style="min-width:640px;margin-top:20px"><tr><th>Fun</th><th>Game</th><th>For the live server</th><th>With a 150 ms delay</th></tr>${RANK.why.map(([id], i) => `<tr><td>${i + 1}</td><td><b>${G[id].name}</b></td><td>${G[id].server[0]} (${EASE.indexOf(id) + 1} of 8)</td><td>${G[id].lag[0]}</td></tr>`).join("")}</table></div>`;
const nav = [["rank", "Ranking"], ["find", "Finding yourself"], ...GAMES.map((g) => [g.id, g.name]), ["show", "In the show"], ["need", "Live server"], ["notes", "Notes"]];
fs.writeFileSync(`${home}/index.html`, `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Joulz party games, round 2</title><link rel="stylesheet" href="source/page.css"></head><body>
<nav aria-label="Sections"><div>${nav.map(([h, t]) => `<a href="#${h}">${t}</a>`).join("")}</div></nav><main>
<header><h1>Eight party games for the TV</h1><p>Everyone on one screen at the same moment, phones as controllers, and always somebody to shout at. Round 2, December 2026. Mockups only: nothing here is built. <a href="../index.html">Round 1 is here.</a></p></header>
<section id="rank" style="padding-top:12px"><h2>The ranking</h2><div class="moved" style="margin-top:20px"><h2>${DECIDED}</h2><p><a href="../round-3/index.html"><b>See round 3</b></a></p></div><p class="lead">${RANK.lead}</p><ol class="rank">${RANK.why.map(([id, w], i) => `<li><span class="n">${i + 1}</span><a href="#${id}">${G[id].name}</a><p>${w}</p></li>`).join("")}</ol>
<div class="two"><div><h3>Why Off Balance goes first</h3>${RANK.first.map((p) => `<p style="margin-bottom:12px">${p}</p>`).join("")}</div><div><h3>Fun against difficulty</h3>${table}<p style="margin-top:14px">${RANK.other}</p></div></div>
<p style="margin-top:24px"><a href="sheets/best-four.jpg">The best four side by side</a> and <a href="sheets/all-eight.jpg">all eight on one sheet</a></p></section>
<section class="game" id="find"><h2>Finding yourself in a second</h2><div class="wide">${fig("show/everyone", "Sixteen players", "Colour, initial, frame and card art, all at once")}</div><div style="margin-top:20px">${list(FIND)}</div>
<h3 style="margin-top:30px">One controller for everything</h3><p>The phone is always held upright. The left half is a stick that starts wherever your thumb lands, and the right half is one big button. Six of the eight use both; Join the Storm and Live Wire use the whole phone as the stick. Learn one game and you can play them all.</p></section>
${GAMES.map(game).join("\n")}
<section class="game" id="show"><h2>How it sits in the show</h2><p>The TV show session’s round 2 set, with a party game in it. Its title card opens the round, the arena takes the whole stage, and its stacks take over again when the round ends.</p><div class="pair2">${fig("show/title", "Before: the title card")}${fig("show/after", "After: the stacks grow")}</div></section>
<section class="game" id="need"><h2>What the live server still needs</h2><p>None of this exists yet.</p><div class="scroll"><table style="margin-top:20px;min-width:640px"><tr><th>What</th><th>Today</th><th>Who needs it</th></tr>${rows(NEED)}</table></div></section>
<section class="game" id="notes"><h2>Worth knowing</h2><div style="margin-top:16px">${list(NOTES)}</div></section>
</main></body></html>\n`);
const strip = (s) => s.replace(/<[^>]+>/g, "");
fs.writeFileSync(`${home}/README.md`, `# Party games, round 2: the arena games

Mockups only: no app code. Open \`index.html\` for the eight concepts, or the sheets: [the best four](sheets/best-four.jpg), [all eight](sheets/all-eight.jpg).

**${DECIDED}** [See round 3](../round-3/README.md). ${RANK.lead}

| Fun | Game | In a line | Live server | 150 ms delay |
|---|---|---|---|---|
${RANK.why.map(([id], i) => `| ${i + 1} | **${G[id].name}** | ${G[id].line} | ${G[id].server[0]} (${EASE.indexOf(id) + 1} of 8) | ${G[id].lag[0]} |`).join("\n")}

## Why Off Balance goes first

${RANK.first.join("\n\n")}

${RANK.other}

## What the live server still needs

| What | Today | Who needs it |
|---|---|---|
${NEED.map((r) => `| ${r.join(" | ")} |`).join("\n")}

## Worth knowing

${NOTES.map((n) => `- ${strip(n)}`).join("\n")}

## Rebuilding

- \`node source/capture.mjs [game[/frame]]\` draws the frames with three.js in the pre-installed Chromium, and fails on cut text, TV text under 28 px, phone text under 13 px, text past an edge or text over text.
- \`node source/build.mjs\` packs them and writes this file, \`index.html\` and the sheets. The words are in \`source/content.mjs\`.
- \`assets/art\` is the app's own card art; \`assets/captain-*.webp\` are cut from the TV show session's pose sheet.
`);
/* ---- sheets ---- */
const shell = (w, title, line, body) => `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="source/page.css"><style>body{width:${w}px;padding:60px}h1{font-size:76px}.lead{font-size:36px;max-width:none}img{border-radius:12px;display:block;width:100%;height:auto}figcaption{font-size:24px;line-height:1.3}p{max-width:none}</style><h1>${title}</h1><p class="lead">${line}</p>${body}`;
const best = shell(2800, "The best four", RANK.lead, `<style>.c{display:grid;grid-template-columns:repeat(4,1fr);gap:36px;margin-top:44px}.c h2{font-size:50px}.c>div>p{font-size:27px;line-height:1.35}.c figure{margin-top:20px}.fx{display:grid;grid-template-columns:225px 1fr;gap:26px;margin-top:22px}.fx dl{font-size:25px;line-height:1.35}.fx dt{color:var(--jz-text-2);margin-top:12px}.fx dt:first-child{margin-top:0}.fx dd{margin:0;font-weight:700}</style><div class="c">${BEST.map((id, i) => { const g = G[id]; return `<div><h2>${i + 1}. ${g.name}</h2><p style="margin-top:10px;min-height:74px">${g.line}</p><figure>${img(`${id}/tv-4`)}<figcaption>With 4</figcaption></figure><figure>${img(`${id}/tv-16`)}<figcaption>With 16</figcaption></figure><figure>${img(`${id}/${id === "roll" ? "m3" : "m4"}`)}<figcaption>The moment</figcaption></figure><div class="fx">${img(`${id}/phone-390x844`)}<dl><dt>To win</dt><dd>${g.win}</dd><dt>Knocked out</dt><dd>${g.out[0]}</dd><dt>Length</dt><dd>${g.length}</dd><dt>150 ms delay</dt><dd>${g.lag[0]}</dd><dt>Live server</dt><dd>${g.server[0]}</dd></dl></div></div>`; }).join("")}</div>`);
const all = shell(3000, "Eight party games for the TV", "In order of fun. Each row: 4 players, 16 players, one great moment in four frames, the controller, and the phone once you’re knocked out.", `<style>.r{margin-top:42px;padding-top:26px;border-top:2px solid var(--jz-line)}.r h2{font-size:44px;display:inline}.r .l{display:inline;font-size:30px;margin-left:20px;color:var(--jz-text-2)}.g{display:grid;grid-template-columns:repeat(2,660px) repeat(2,484px) 1fr 1fr;gap:16px;margin-top:18px}.g>div{display:grid;gap:16px;align-content:space-between}.g img{border-radius:10px}</style>${GAMES.map((g, i) => `<div class="r"><h2>${i + 1}. ${g.name}</h2><p class="l">${g.line} <b>Live server: ${g.server[0].toLowerCase()}. Delay: ${g.lag[0].toLowerCase()}.</b></p><div class="g"><div>${img(`${g.id}/tv-4`)}<p style="font-size:27px;line-height:1.4"><b>To win:</b> ${g.win}<br><b>Knocked out:</b> ${g.out[0].toLowerCase()}.</p></div><div>${img(`${g.id}/tv-16`)}<p style="font-size:27px;line-height:1.4"><b>Players:</b> ${g.players}. <b>Length:</b> ${g.length[0].toLowerCase() + g.length.slice(1)}.</p></div><div>${img(`${g.id}/m1`)}${img(`${g.id}/m3`)}</div><div>${img(`${g.id}/m2`)}${img(`${g.id}/m4`)}</div>${img(`${g.id}/phone-390x844`)}${img(`${g.id}/phone-out`)}</div></div>`).join("")}`);
const { chromium } = createRequire(import.meta.url)("playwright");
const pages = { "best-four": best, "all-eight": all }, types = { ".html": "text/html", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp" };
const server = http.createServer((q, s) => { const u = decodeURIComponent(new URL(q.url, "http://x").pathname), p = pages[u.replace("/round-2/s-", "")]; if (p) return s.writeHead(200, { "content-type": "text/html" }), s.end(p); fs.readFile(path.join(site, u), (e, b) => (e ? (s.writeHead(404), s.end()) : (s.writeHead(200, { "content-type": types[path.extname(u)] ?? "text/plain" }), s.end(b)))); }).listen(0);
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), base = `http://localhost:${server.address().port}/round-2`;
fs.mkdirSync(`${home}/sheets`, { recursive: true });
const ready = (p) => p.evaluate(async () => { document.querySelectorAll("img").forEach((i) => (i.loading = "eager")); await Promise.all([...document.images].map((i) => i.decode())); await document.fonts.ready; });
await Promise.all([...Object.keys(pages).map(async (u) => { const p = await browser.newPage({ viewport: { width: u === "best-four" ? 2800 : 3000, height: 1200 } }); p.on("response", (r) => r.status() >= 400 && console.log("missing", r.url())); await p.goto(`${base}/s-${u}`); await ready(p); await p.screenshot({ path: `${home}/sheets/${u}.jpg`, type: "jpeg", quality: 85, fullPage: true }); }),
  ...(process.argv[2] ? [[1280, "desk"], [390, "phone"]] : []).map(async ([w, n]) => { const p = await browser.newPage({ viewport: { width: w, height: 900 } }); p.on("response", (r) => r.status() >= 400 && console.log("missing", r.url())); await p.goto(`${base}/index.html`); await ready(p); console.log(n, "overflow", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await p.screenshot({ path: `${process.argv[2]}/r2-${n}.png`, fullPage: true }); })]);
await browser.close(); server.close(); console.log("built");
