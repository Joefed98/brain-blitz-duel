// node build.cjs: writes index.html from words.cjs and hud/data.cjs. Pictures are in ../frames.
const fs = require("fs"), path = require("path"), G = require("./words.cjs"), { GAMES, PHONES } = require("./hud/data.cjs"), out = path.join(__dirname, "..");
const pic = (f, alt, c = "", eager) => `<button class="pic ${c}" data-full="frames/${f}.webp" data-alt="${alt}"><img src="frames/${f}.webp" alt="${alt}" width="${/phone/.test(f) ? 780 : 1920}" height="${/phone/.test(f) ? 1688 : 1080}" ${eager ? "" : 'loading="lazy"'} decoding="async"></button>`;
const from = { new: "New from me", Codex: "From Codex’s round", Joe: "From Joe’s list" };
const game = (w, i) => { const g = GAMES[w.k], ph = Object.keys(PHONES).filter(p => p === w.k || PHONES[p].of === w.k); return `<section class="game" id="${w.k}" style="--h:#${w.hue}"><div class="in">
<header><h2>${g.name}</h2><p class="what">${w.what}</p></header>
<div class="main">${pic(w.k + "-4", `${g.name} on the TV with four players`, "tv")}<div class="phones p${ph.length}">${ph.map(p => pic(`phone-${p}-390`, `${g.name} on ${PHONES[p].who}’s phone`, "ph")).join("")}</div></div>
<div class="two"><figure>${pic(w.k + "-16", `${g.name} on the TV with sixteen players`, "tv")}<figcaption>Sixteen players</figcaption></figure><figure>${pic(w.k + "-win", `${g.order[0]} wins ${g.name}`, "tv")}<figcaption>${g.order[0]} wins</figcaption></figure></div>
<div class="txt"><div><h3>How it plays</h3><p>${w.how}</p></div><div><h3>What counts</h3><p>${w.pays}</p></div><div><h3>My view</h3><p>${w.why}</p><p class="src">${from[w.from]}. Closest to ${w.near}.</p></div></div></div></section>`; };
const run = [["Join", 60, "Scan, pick a character"], ...["Jump Start", "Going Up", "Hot Potato", "Decoys", "Gold Grab", "Join the Storm"].map((n, i) => [n, 110, i === 5 ? "Double points" : ""]), ["Podium", 45, ""]], T = run.reduce((a, r) => a + r[1], 0);
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Joulz TV party games</title>
<meta name="claude:search" content="Picture gallery of twelve mock-up party games for Joulz, played on a TV with each phone as a controller. Each game shows the TV with four and sixteen players, the phone, and the winning moment, with short rules, scoring and a view on it. Dark, glowing metal and glass arenas. Also has a running order for a 13 minute night and the questions to decide.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
@font-face{font-family:Archivo;src:url(source/hud/archivo-var-latin.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap}
:root,:root[data-theme=light],:root[data-theme=dark]{color-scheme:dark;--bg:#06080f;--ink:#eef2ff;--dim:#b5c6dd;--line:#1e2640;--gold:#e2c07a}
*{box-sizing:border-box;min-width:0;margin:0}html{scroll-padding-top:64px}
body{background:var(--bg);color:var(--ink);font:17px/1.55 Archivo,system-ui,sans-serif;overflow-x:clip}
.in{max-width:1240px;margin:auto;padding-inline:max(16px,4vw)}
h1,h2,h3{line-height:1.02;font-weight:900;font-stretch:108%;text-wrap:balance}h1{font-size:clamp(34px,4.6vw,58px);letter-spacing:-.02em}h2{font-size:clamp(34px,4.6vw,58px);letter-spacing:-.02em}h3{font-size:17px;font-stretch:100%;margin-bottom:6px}
p{max-width:66ch;text-wrap:pretty}img{display:block;width:100%;height:auto}
.hero{position:relative}.hero>img{height:min(78vh,56vw);min-height:380px;object-fit:cover;object-position:50% 42%}.hero:after{content:"";position:absolute;inset:0;background:linear-gradient(#06080f00 45%,#06080fd0 78%,#06080f)}.hero .in{position:absolute;inset:auto 0 0;z-index:1;padding-bottom:12px}.hero p{margin-top:14px;font-size:clamp(17px,1.6vw,21px);color:var(--dim)}
nav{position:sticky;top:0;z-index:5;background:#06080ff2;border-bottom:1px solid var(--line);overflow-x:auto;scrollbar-width:none}nav div{display:flex;gap:4px;width:max-content;margin:auto;padding:6px 12px}nav a{flex:none;color:var(--ink);text-decoration:none;font-weight:700;font-size:15px;padding:0 11px;line-height:40px;border-radius:8px}nav a:hover,nav a:focus-visible{background:var(--line)}
.game{padding-block:clamp(44px,6vw,92px);background:radial-gradient(90% 520px at 50% 0,color-mix(in srgb,var(--h) 15%,#0000),#0000);border-top:1px solid color-mix(in srgb,var(--h) 45%,#0000)}
header{display:flex;align-items:baseline;gap:6px 20px;flex-wrap:wrap;margin-bottom:22px}.what{font-size:clamp(19px,2vw,25px);font-weight:700;color:var(--h)}
.pic{display:block;width:100%;padding:0;border:0;background:#000;cursor:zoom-in;overflow:hidden;color:inherit}.tv{border-radius:10px;box-shadow:0 0 0 1px #ffffff1f,0 0 0 7px #0b0e17,0 0 0 8px #ffffff24,0 26px 60px -10px color-mix(in srgb,var(--h,#345) 34%,#000)}.ph{border-radius:clamp(20px,2.4vw,30px);box-shadow:0 0 0 1px #ffffff2e,0 0 0 6px #0b0e17,0 0 0 7px #ffffff30,0 24px 50px #000}
.pic:focus-visible{outline:3px solid var(--gold);outline-offset:10px}
.main{display:grid;grid-template-columns:minmax(0,1fr) 25.2%;gap:30px;align-items:center;padding:8px}.phones{display:grid;gap:22px}.p2{grid-template-columns:1fr 1fr;gap:20px}.main:has(.p2){grid-template-columns:minmax(0,1fr) 38%}
.two{display:grid;grid-template-columns:1fr 1fr;gap:30px;padding:26px 8px 8px}figcaption{margin-top:18px;color:var(--dim);font-size:15px}
.txt{display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:18px 40px;margin-top:24px}.txt p{color:var(--dim)}.src{font-size:14.5px;margin-top:8px}
.plain{padding-block:clamp(44px,6vw,84px);border-top:1px solid var(--line)}.plain h2{margin-bottom:18px}.plain p+p{margin-top:12px}
.run{display:flex;gap:3px;margin:26px 0 10px}.run div{background:linear-gradient(175deg,#232c44,#101525);border-top:3px solid var(--gold);padding:12px 9px 14px;border-radius:0 0 8px 8px}.run b{display:block;font-weight:800;line-height:1.15}.run span{color:var(--dim);font-size:14.5px}
ol,ul{padding-left:1.25em;max-width:72ch}li{margin-top:12px;color:var(--dim)}li b{color:var(--ink)}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:36px 60px}.cols h3{font-size:22px;margin-bottom:4px}
dialog{border:0;padding:0;background:#000;max-width:100vw;max-height:100dvh;margin:auto}dialog::backdrop{background:#000d}dialog img{width:auto;max-width:100vw;max-height:100dvh;cursor:zoom-out}
@media(max-width:900px){.txt,.cols{grid-template-columns:1fr}.run{flex-wrap:wrap}.run div{flex:1 1 140px!important}}
@media(max-width:760px){.hero>img{min-height:0;height:auto}.hero:after{background:linear-gradient(#06080f00 24vw,#06080f 54vw)}.hero .in{position:relative;margin-top:-34px}}
@media(max-width:640px){.main,.main:has(.p2){grid-template-columns:1fr;gap:26px}.p1{width:62%;margin:auto}.p2{width:96%;margin:auto}.two{grid-template-columns:1fr;gap:20px}}
@media(prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}
</style></head><body>
<div class="hero"><img src="frames/night-podium.webp" alt="The end of a night: Nkechi first, Sam second, Kit third, with the rest of the squad behind them" width="1920" height="1080"><div class="in"><h1>Twelve games on the TV, a controller in every hand</h1><p>Real games, dark arenas, the signed Joulz cast. Two to sixteen people, about 13 minutes, points all the way. These are pictures only. Nothing here is built.</p></div></div>
<nav aria-label="Games"><div>${G.map(w => `<a href="#${w.k}">${GAMES[w.k].name}</a>`).join("")}<a href="#night">The night</a><a href="#joe">For Joe</a></div></nav>
${G.map(game).join("\n")}
<section class="plain" id="night"><div class="in"><h2>A night in ${Math.floor(T / 60)} minutes ${T % 60}</h2><p>Six games, each about 75 seconds of play with a short how-to before it and the result after. No two in a row use the same skill.</p>
<div class="run">${run.map(r => `<div style="flex:${Math.max(82, r[1])} 1 0"><b>${r[0]}</b><span>${Math.floor(r[1] / 60)}:${String(r[1] % 60).padStart(2, "0")}${r[2] ? "<br>" + r[2] : ""}</span></div>`).join("")}</div>
<div class="cols" style="margin-top:34px"><div><h3>Points</h3><p>First gets 100 and last gets 10, with even steps between. With four players that is 100, 70, 40, 10. With sixteen it is 100, 94, 88 and so on. The last game counts double, so nobody is safe and nobody is finished.</p></div><div><h3>Who is who</h3><p>Seven characters, sixteen seats. Your colour is the ring under your feet and the edge of your phone. When two people wear the same suit, the second has a broken ring and the third a double one. Names float over heads.</p></div><div><h3>Waiting</h3><p>If you are knocked out you are back in a few seconds, or you are given something better to do. Only the last 15 seconds of Ring Out and Last Floor, and a lost round of Deflect, leave anybody watching.</p></div><div><h3>Reading the room</h3><p>Red always means danger. Gold always means points. Each game keeps its own colour and its own room, so you know which one is on from the sofa.</p></div></div></div></section>
<section class="plain" id="joe"><div class="in"><h2>For Joe</h2><div class="cols"><div><h3>What I would do</h3><p>The games above are in the order I would keep them. I would build Jump Start and Going Up first. Each needs one touch and no contact between players, so they prove the TV, the phones and the delay before anything harder.</p><p>Then Join the Storm and Decoys, the two that are most our own. I would play Power Grab or Gold Grab in a night, never both, because both are about carrying. I would leave Deflect out.</p></div>
<div><h3>What I need from you</h3><ol><li><b>The look.</b> Is this the Joulz world, and which rooms are furthest from it?</li><li><b>The games.</b> Which do you keep, and which go?</li><li><b>Decoys and Dead Still.</b> Do my two new ones earn their place next to yours?</li></ol></div>
<div><h3>Not proved yet</h3><ul><li>Nobody has played any of these. Every number is a first guess.</li><li>These pictures are slow renders. The game on a TV will be simpler than this, and how much simpler is not tested.</li><li>Jump Start and Deflect depend on a short delay between phone and TV. That has to be measured on real sets.</li></ul></div>
<div><h3>Before a name is used</h3><ul><li>No name here has been searched. Your adviser should clear them.</li><li>Blast Maze and Last Floor are close to games people know. That needs a look too.</li></ul></div></div></div></section>
<dialog id="big" aria-label="Picture"><img alt=""></dialog>
<script>{const d=document.getElementById("big"),m=d.querySelector("img");for(const b of document.querySelectorAll(".pic"))b.onclick=()=>{m.src=b.dataset.full;m.alt=b.dataset.alt;d.showModal()};d.onclick=()=>d.close()}</script>
</body></html>`;
fs.writeFileSync(path.join(out, "index.html"), html); console.log("index.html", (html.length / 1024).toFixed(0) + " KB,", T + " s");
