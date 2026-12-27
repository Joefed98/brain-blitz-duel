// node build.mjs: writes ../../index.html, the gallery.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { GAMES, GAPS, GH, DOC } from "./content.mjs"; import { MOTIF } from "./frames.mjs";
const D = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(D, "../../index.html");
const img = (n, alt, w = 390, h = 844, lazy = 1) => `<img src="frames/${n}.webp" width="${w}" height="${h}" alt="${alt}"${lazy ? ' loading="lazy"' : ""}>`;
const mot = (n) => `<svg viewBox="0 0 28 28" aria-hidden="true">${MOTIF[n]}</svg>`;
const li = (L) => `<ul>${L.map((t) => `<li>${t}</li>`).join("")}</ul>`;
const ctl = (g) => `<h3>Controls, first version and now</h3>
<div class="ctl"><figure><div class="shot">${img(`v1/${g.id}`, `${g.name}, first version`)}<i class="was" style="inset:${((844 - g.ctl.v1) / 8.44).toFixed(2)}% 0 0 0"></i></div><figcaption><b>First version</b>Controls cover ${g.ctl.was} of the play area</figcaption></figure>
<figure><div class="shot">${img(`${g.id}-play`, `${g.name}, now`)}${g.ctl.box ? `<i class="now" style="left:${g.ctl.box[0]}%;top:${g.ctl.box[1]}%;width:${g.ctl.box[2]}%;height:${g.ctl.box[3]}%"></i>` : ""}<i class="free" style="top:${((844 - g.ctl.v1) / 8.44).toFixed(2)}%"></i></div><figcaption><b>Now</b>${g.ctl.now === "0%" ? "No controls on the screen" : `Controls cover ${g.ctl.now}`}. The white line is where the old ones began</figcaption></figure>
<div class="how"><p class="gain"><b>${g.ctl.was}<span> to </span>${g.ctl.now}</b>of the play area under controls. ${g.ctl.gain}.</p><p>${g.ctl.then}</p><dl>${g.ctl.how.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join("")}</dl></div></div>`;
const room = (g) => !g.room ? "" : `<h3 id="${g.id}-room">${g.room.title}</h3><p class="sub">${g.room.lead}</p>
${g.room.table ? `<table class="dice">${g.room.table.map(([h, ...c], i) => `<tr><th scope="row">${h}</th>${c.map((x) => (i ? `<td>${x}</td>` : `<th scope="col">${x}</th>`)).join("")}</tr>`).join("")}</table>` : ""}
<div class="rtv">${g.room.tvs.map(([n, t]) => `<figure>${img(n, t, 1920, 1080)}<figcaption>${t}.</figcaption></figure>`).join("")}</div>
<div class="rph n${g.room.phones.length}">${g.room.phones.map(([n, t]) => `<figure>${img(n, t)}<figcaption>${t}.</figcaption></figure>`).join("")}<div class="notes">${g.room.notes.map(([t, d]) => `<div><h4>${t}</h4><p>${d}</p></div>`).join("")}</div></div>`;
const both = (g) => !g.one ? "" : `<h3 id="${g.id}-one">${g.one.title}</h3><p class="sub">${g.one.lead}</p>
<div class="rtv">${g.one.tvs.map(([n, t]) => `<figure>${img(n, t, 1920, 1080)}<figcaption>${t}.</figcaption></figure>`).join("")}</div>
<div class="rph n3">${g.one.phones.map(([n, t]) => `<figure>${img(n, t)}<figcaption>${t}.</figcaption></figure>`).join("")}<div class="notes">${g.one.notes.map(([t, d]) => `<div><h4>${t}</h4><p>${d}</p></div>`).join("")}</div></div>`;
const game = (g, i) => `<section id="${g.id}" class="game">
<header><h2>${mot(g.name)}${g.name}</h2><p class="hook">${g.hook}</p></header>
<figure class="tv">${img(g.id + "-tv", `${g.name} on a TV`, 1920, 1080, i)}<figcaption>On a TV. ${g.shots.tv}.</figcaption></figure>
<div class="trio">${["play", "win", "loss"].map((s) => `<figure>${img(`${g.id}-${s}`, `${g.name}: ${g.shots[s]}`)}<figcaption>${s === "play" ? "Mid-play. " : ""}${g.shots[s]}</figcaption></figure>`).join("")}</div>
${ctl(g)}
${room(g)}
${both(g)}
<dl class="facts"><div><dt>Live shape</dt><dd>${g.shape}</dd></div><div><dt>Length</dt><dd>${g.len}<small>${g.lenNote}</small></dd></div><div><dt>The moment you’d show a friend</dt><dd class="say">${g.friend}</dd></div></dl>
<h3>One round in six frames</h3>
<ol class="story">${g.story.map(([t, w, th], k) => `<li>${img(`${g.id}-s${k + 1}`, `${g.name}, frame ${k + 1}: ${w}`)}<b>${t}</b><p>${w}</p><p class="th"><span>Thumb</span>${th}</p></li>`).join("")}</ol>
<h3>The design</h3>
<div class="page">
<div class="wide"><h4>Rules</h4>${li(g.rules)}</div>
<div><h4>A fair start</h4><p>${g.fair}</p></div>
<div><h4>What the server decides, and when</h4><p>${g.server}</p></div>
<div class="wide lv">${g.levels.map(([n, t]) => `<div><h4>${n}</h4><p>${t}</p></div>`).join("")}</div>
<div><h4>Score and rating</h4><p>${g.score}</p></div>
<div><h4>A drop or a draw</h4><p>${g.drop}</p></div>
<div><h4>What the best ones taught</h4><p>${g.learn}</p></div>
<div><h4>What scripted players showed</h4><p>${g.found}</p></div>
<div><h4>More players</h4><p>${g.grow}</p></div>
<div class="${g.id === "bluff" ? "need" : ""}"><h4>What it needs from the server</h4><p>${g.need}</p></div>
</div></section>`;
const css = `@font-face{font-family:Archivo;src:url(assets/archivo-var-latin.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap}
:root{color-scheme:dark;--bg:#06080F;--sf:#0F1424;--s2:#1E2640;--ink:#EEF2FF;--t2:#B5C6DD;--t3:#8F9BBF;--gold:#E2C07A;--gut:max(16px,5vw)}
*{box-sizing:border-box;min-width:0}html{scroll-padding-top:16px}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Archivo,system-ui,sans-serif;overflow-x:clip;-webkit-font-smoothing:antialiased}
img{max-width:100%;height:auto;display:block}figure,h1,h2,h3,h4,p,ul,ol,dl,dd{margin:0;padding:0}a{color:var(--gold);text-underline-offset:3px}a:focus-visible{outline:3px solid var(--gold);outline-offset:3px;border-radius:4px}
main>*{padding-inline:var(--gut)}main>*>*{max-width:1240px;margin-inline:auto}
.top{padding-block:clamp(28px,5vw,64px) clamp(28px,4vw,48px)}h1{font-size:clamp(34px,5.6vw,60px);line-height:1.04;font-weight:900;font-stretch:114%;letter-spacing:-.015em}
.lead{font-size:clamp(17px,2vw,20px);line-height:1.5;color:var(--t2);max-width:62ch!important;margin-top:14px!important;margin-left:max(0px,calc((100% - 1240px)/2))!important}
.rank{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin-top:32px!important;list-style:none}.rank a{display:block;color:inherit;text-decoration:none}.rank .crop{aspect-ratio:16/10;overflow:hidden;border-radius:14px}.rank img{width:100%;height:100%;object-fit:cover}
.rank h2{font-size:26px;line-height:1.15;font-weight:900;font-stretch:112%;margin-top:14px;display:flex;gap:10px;align-items:baseline}.rank h2 i{font-style:normal;color:var(--t3)}.rank p{color:var(--t2);margin-top:6px}
.shot{position:relative}.shot img{width:100%;border-radius:clamp(14px,2.2vw,28px);box-shadow:0 0 0 1px #2a3352}.shot i{position:absolute;pointer-events:none}.was{border:2px dashed #ff6b80;border-radius:6px 6px clamp(14px,2.2vw,28px) clamp(14px,2.2vw,28px)}.now{border:2px dashed #ff6b80;border-radius:14px}.free{left:0;right:0;border-top:2px dashed #ffffff8c}
.ctl{display:grid;grid-template-columns:minmax(0,300px) minmax(0,300px) minmax(0,1fr);gap:clamp(12px,2.6vw,36px);margin-top:20px!important;align-items:start}.ctl figcaption b{display:block;color:var(--ink);font-size:17px}.how{color:var(--t2)}.gain b{display:block;color:var(--ink);font-size:clamp(34px,4.4vw,52px);line-height:1.05;font-weight:900;font-stretch:112%;margin-bottom:6px}.gain b span{color:var(--t3);font-size:.6em;font-weight:700}.how p+p{margin-top:8px}.how dl{margin-top:20px}.how dl div{display:grid;grid-template-columns:64px 1fr;gap:14px;padding-block:10px;border-top:1px solid var(--s2)}.how dt{font-weight:800;color:var(--ink)}
.sub{color:var(--t2);font-size:18px;margin-top:8px!important}.sub,.notes p{max-width:68ch}.dice{border-collapse:collapse;table-layout:fixed;margin-top:20px!important;width:100%;max-width:860px!important;margin-left:max(0px,calc((100% - 1240px)/2))!important;font-variant-numeric:tabular-nums}.dice th,.dice td{text-align:left;padding:10px 12px 10px 0;border-top:1px solid var(--s2);font-weight:400;color:var(--t2)}.dice tr:first-child th{border-top:0}.dice th[scope=row]{color:var(--t3)}.dice th[scope=col]{color:var(--ink);font-weight:800}.dice tr:nth-child(2) td{color:var(--gold);font-size:26px;line-height:1.2;font-weight:900}
.sub{margin-left:max(0px,calc((100% - 1240px)/2))!important}.rtv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(12px,2vw,28px);margin-top:24px!important}.rtv figure:only-child{grid-column:1/-1}.rtv img{width:100%;border-radius:12px}.rph{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(12px,2vw,28px);margin-top:32px!important}.rph img{width:100%;border-radius:clamp(14px,2.2vw,28px);box-shadow:0 0 0 1px #2a3352}.notes{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 48px}.notes h4{font-size:18px;line-height:1.3;margin-bottom:4px}.notes p{color:var(--t2)}.rph.n1{grid-template-columns:minmax(0,300px) minmax(0,1fr)}.rph.n1 .notes{grid-column:auto;align-content:start}
.rph.n3 .notes{grid-column:auto;grid-template-columns:1fr;align-content:start;gap:16px}
.ask{background:var(--sf);padding-block:clamp(28px,4vw,48px)}.ask h2,.end h2{font-size:clamp(24px,3vw,32px);line-height:1.1;font-weight:900;font-stretch:112%}.ask ol{margin-top:18px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 40px;padding-left:22px}.ask li::marker{color:var(--gold);font-weight:800}.ask li{padding-left:6px}.ask b{display:block}.ask li p{color:var(--t2)}.ask .ag{font-size:20px;margin-top:32px}.ask ul{margin-top:10px;padding-left:20px;color:var(--t2)}.ask ul li{padding:0 0 6px 6px}
.game{padding-block:clamp(48px,7vw,96px) 0}.game header h2{display:flex;align-items:center;gap:14px;font-size:clamp(36px,5vw,56px);line-height:1.05;font-weight:900;font-stretch:114%}.game header svg{width:1em;height:1em;color:var(--gold);flex:none}.hook{font-size:clamp(18px,2.2vw,22px);line-height:1.4;color:var(--t2);margin-top:8px}
.tv{margin-top:24px!important}.tv img{width:100%;border-radius:14px}figcaption{color:var(--t2);font-size:15px;margin-top:10px}
.trio{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(12px,2.6vw,36px);margin-top:36px!important;max-width:1080px!important}.trio img,.story img{width:100%;border-radius:clamp(14px,2.2vw,28px);box-shadow:0 0 0 1px #2a3352}
.facts{display:grid;grid-template-columns:1fr 1fr 1.7fr;gap:28px;margin-top:40px!important;padding-block:24px;border-block:1px solid var(--s2)}.facts dt{color:var(--t3);font-size:15px}.facts dd{font-size:24px;line-height:1.25;font-weight:800;margin-top:4px}.facts small{display:block;font-size:15px;line-height:1.4;font-weight:400;color:var(--t2);margin-top:6px}
h3{font-size:clamp(22px,2.6vw,28px);line-height:1.15;font-weight:900;font-stretch:110%;margin-top:clamp(40px,5vw,60px)!important}
.story{list-style:none;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:18px;margin-top:20px!important}.story b{display:block;margin-top:12px;font-size:17px}.story p{font-size:15px;line-height:1.45}.story .th{color:var(--t2);margin-top:8px;padding-top:8px;border-top:1px solid var(--s2)}.story .th span{display:block;font-weight:800;color:var(--ink)}
.page{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:28px 48px;margin-top:20px!important}.page .wide{grid-column:1/-1}.page h4{font-size:18px;font-weight:800;line-height:1.3;margin-bottom:6px}.page p,.page li{color:var(--t2);max-width:68ch}.page ul{padding-left:20px;columns:2;column-gap:48px}.page li{break-inside:avoid;margin-bottom:8px}.page li::marker{color:var(--t3)}
.lv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:28px;background:var(--sf);border-radius:14px;padding:22px 24px}.need{background:#2a1220;border-radius:14px;padding:18px 20px;margin:-18px -20px}
.end{margin-top:clamp(56px,8vw,104px);background:var(--sf);padding-block:clamp(36px,5vw,64px)}.gaps{margin-top:18px!important;display:grid}.gaps>div{display:grid;grid-template-columns:1.1fr .55fr 2.2fr;gap:20px;padding-block:14px;border-top:1px solid var(--s2)}.gaps b{font-weight:800}.gaps span,.gaps p{color:var(--t2)}.gaps .hot{color:#ff8a9b}
.note{padding-block:clamp(28px,4vw,48px) 72px;color:var(--t2)}.note p{max-width:72ch!important;margin-left:max(0px,calc((100% - 1240px)/2))!important;margin-bottom:10px!important}
@media(max-width:820px){.rph.n3 .notes{grid-column:1/-1}.ctl{grid-template-columns:repeat(2,minmax(0,1fr))}.how{grid-column:1/-1}.rph{grid-template-columns:repeat(2,minmax(0,1fr))}.rph.n1{grid-template-columns:1fr}.rph.n1 figure{max-width:300px}.notes{grid-template-columns:1fr}.story{grid-template-columns:repeat(3,minmax(0,1fr));gap:26px 16px}.rank{grid-template-columns:1fr;gap:26px}.ask ol,.page{grid-template-columns:1fr}.page ul{columns:1}.facts{grid-template-columns:1fr 1fr}.facts div:last-child{grid-column:1/-1}.need{margin:0}.gaps>div{grid-template-columns:1fr;gap:2px}}
@media(max-width:560px){.rtv{grid-template-columns:1fr}.dice{font-size:14px}.dice th,.dice td{padding-right:6px}.dice tr:nth-child(2) td{font-size:22px}.trio{grid-template-columns:repeat(3,78vw);overflow-x:auto;scroll-snap-type:x mandatory;margin-inline:calc(-1*var(--gut))!important;padding-inline:var(--gut);padding-block:2px;scroll-padding-inline:var(--gut)}.trio figure{scroll-snap-align:start}.story{grid-template-columns:repeat(2,minmax(0,1fr))}.lv,.facts{grid-template-columns:1fr;gap:18px}}`;
const html = `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Joulz versus games</title>
<meta name="claude:search" content="Mockups and designs, second pass, for three live games on Joulz: Blast Maze, Bluff and Spitfire. Bluff at two, six and sixteen players, Spitfire at eight and sixteen in one sky, on phones and a TV, with new smaller controls shown beside the first version, a six-frame storyboard and a page of design for each. Dark page with large rendered pictures, in order of confidence.">
<style>${css}</style></head><body><main>
<div class="top"><h1>Three games for a live rival</h1><p class="lead">Second pass. The controls are nearly gone, Bluff takes a full room, and so does Spitfire. Mockups only: nothing here can be played yet.</p>
<ol class="rank">${GAMES.map((g, i) => `<li><a href="#${g.id}"><div class="crop">${`<img src="frames/render/${g.id}/tv.webp" width="1920" height="1080" alt="">`}</div><h2><i>${i + 1}</i>${g.name}</h2><p>${g.why}</p></a></li>`).join("")}</ol></div>
<section class="ask"><h2>What I’d like from you</h2><ol>
<li><b>Are the controls clear enough now?</b><p>Lifting your thumb to fire in Spitfire is the boldest change. The rough version can try it against a guns button.</p></li>
<li><b>Is Bluff right for a room?</b><p>One player calls, everyone else backs a side. I’d rate only the game for two, because a big table is mostly luck.</p></li></ol>
<h2 class="ag">Settled from last time</h2><ul><li>The order is Blast Maze, Bluff, Spitfire.</li><li>Spitfire is <a href="#sky-one">one big sky for every room size</a>, up to sixteen.</li><li>Secret dice go into the server plan after the deploy. ${`<a href="${DOC}">The proposal is written</a>`} for the live server session to take in.</li><li>A rough Spitfire on two phones comes before any more art. <a href="${GH}/rough-spitfire-brief.md">The brief is ready</a>. It’s app code, so it needs its own session, and it can run on your Wi-Fi without the live server.</li><li>Spitfire is a working name, and it’s on <a href="${GH}/names-for-adviser.md">a list for your adviser</a>.</li></ul></section>
${GAMES.map(game).join("\n")}
<section class="end"><h2>What the server can’t do yet</h2><div class="gaps">${GAPS.map(([t, w, p]) => `<div><b>${t}</b><span class="${w === "Bluff" ? "hot" : ""}">${w}</span><p>${p}</p></div>`).join("")}</div></section>
<div class="note"><p>None of the three uses the third live shape, separate boards with effects between.</p><p>Only Captain Joulz is signed off. Everyone else at the tables is from the squad you haven’t passed yet, recoloured, as a stand-in. The names and scores are made up.</p><p>The figures come from scripted players in a rough model, not from people and not from game code. Nothing has been tried on a phone.</p></div>
</main></body></html>`;
fs.writeFileSync(OUT, html); console.log("index.html", (html.length / 1024).toFixed(0), "KB");
