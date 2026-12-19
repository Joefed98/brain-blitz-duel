// Writes ../index.html: the picture list for the gallery (the nine games, each with its contact sheet, its phone page at
// every state and its design page). Open index.html in a browser (it works from file://).
//
//   node docs/mockups/new-games-dec-2026/src/index.mjs
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { GAMES, STATES, STATE_NAMES } from "./games.mjs";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..");
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const cards = GAMES.map((g) => `<section>
<h2>${esc(g.name)} <small>${esc(g.kind)}</small></h2>
<p>${esc(g.goal)}</p>
<p class="l"><a href="games/${g.id}.md">Design page</a> <a href="../../../screenshots/new-games-dec-2026/${g.id}-sheet.png">Contact sheet (png)</a> <a href="../../../screenshots/new-games-dec-2026/clips/${g.id}.mp4">Clip (mp4)</a> <a href="../../../screenshots/new-games-dec-2026/clips/${g.id}.gif">Clip (gif)</a> ${["divide","outpost","reactor"].includes(g.id) ? `<a href="../../../screenshots/new-games-dec-2026/clips/round-3/${g.id}.gif">Round 3 clip</a> ` : ""}${g.id === "reactor" ? `<a href="../../../screenshots/new-games-dec-2026/reactor-sheet-option-b.png">Option B sheet</a> <a href="../../../screenshots/new-games-dec-2026/reactor-sheet-option-c.png">Option C sheet</a> ` : ""}<a href="../../../screenshots/new-games-dec-2026/clips/round-2/${g.id}.gif">Round 2 clip</a>${g.id === "landing" ? ' <a href="landing-test.html">Drawing test (open on a phone)</a>' : ""}</p>
<p class="l">${STATES.map((s) => `<a href="${g.id}.html?s=${s}">${STATE_NAMES[s]}</a>`).join(" ")}</p>${g.id === "reactor" ? ["b", "c"].map((o) => `<p class="l">Option ${o.toUpperCase()}: ${STATES.map((s) => `<a href="${g.id}.html?s=${s}&o=${o}">${STATE_NAMES[s]}</a>`).join(" ")}</p>`).join("") : ""}
<a href="../../../screenshots/new-games-dec-2026/${g.id}-sheet.png"><img src="../../../screenshots/new-games-dec-2026/${g.id}-sheet.png" alt="${esc(g.name)} contact sheet" loading="lazy"></a>
</section>`).join("\n");
writeFileSync(join(OUT, "index.html"), `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>New games gallery, Dec 2026</title>
<style>
@font-face{font-family:"Archivo";src:url("assets/archivo-var-latin.woff2") format("woff2");font-weight:100 900;font-stretch:62% 125%}
body{margin:0;background:#06080f;color:#eef2ff;font-family:"Archivo",system-ui,sans-serif;padding:24px 20px 48px;max-width:1280px;margin-inline:auto}
h1{font-size:32px;margin:0 0 6px}p{color:#b5c6dd;font-size:16px;line-height:22px;margin:0 0 8px}
section{margin:28px 0;padding-top:16px;border-top:1px solid #223058}h2{font-size:24px;margin:0 0 4px}h2 small{font-size:15px;color:#8f9bbf;font-weight:600;margin-left:8px}
.l a{display:inline-block;margin:0 8px 6px 0;padding:6px 12px;border-radius:12px;background:#1c2a52;color:#eef2ff;text-decoration:none;font-size:14px;font-weight:700}
img{width:100%;border-radius:12px;margin-top:8px}
</style></head><body>
<h1>New games, solo mockups (Dec 2026, rounds 3 to 5)</h1>
<p>Round 3, the premium pass: 13 games, each sheet showing round 2 beside round 3; 11 signed off by Joe. Round 4, a look round for The Divide and Outpost: their sheets show round 3 beside round 4. Round 5, The Reactor with more machines: three layout options, each sheet round 3 beside round 4 (option A is the pick). Signed header (#739 Hybrid A) and answer reveal (#745 B). Mockups only: no game code. Each phone page takes <code>?s=&lt;state&gt;</code>; the pictures are in <code>screenshots/new-games-dec-2026/</code>. See README.md for the ranking.</p>
${cards}
</body></html>
`);
console.log("index.html");
