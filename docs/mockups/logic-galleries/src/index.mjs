// Writes ../index.html, the picture list: one section per game with the plan, then every picture (390×844 shown,
// both sizes linked). Pictures are read from screenshots/logic-galleries/ in this repo; nothing loads from the network.
//
//   node docs/mockups/logic-galleries/src/index.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SHOTS, GAMES } from "./shots.mjs";

const SRC = dirname(fileURLToPath(import.meta.url));
const OUT = join(SRC, "..");
const PICS = "../../../screenshots/logic-galleries/";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

let body = "";
for (const g of GAMES) {
  const shots = SHOTS.filter((s) => s.game === g.id);
  const pages = [...new Set(shots.map((s) => s.url))];
  body += `<section id="${g.id}"><h2><i></i>${esc(g.name)}${g.stamp ? ' <span class="stamp">new stamp</span>' : ""}</h2><p class="plan">${esc(g.plan)}</p>`;
  if (!shots.length) {
    body += `<p class="todo">Not drawn yet.</p></section>`;
    continue;
  }
  body += `<div class="grid">`;
  for (const s of shots) {
    const file = (sz) => `${s.name}-${sz}${s.strip ? "-strip" : ""}.png`;
    const ok = existsSync(join(OUT, PICS, file("390x844")));
    body += `<figure class="${s.strip ? "strip" : ""}"><a href="${PICS}${file("390x844")}"><img loading="lazy" src="${PICS}${file("390x844")}" alt="${esc(s.name)}"></a>
<figcaption><b>${esc(s.name)}${s.strip ? " (frame strip)" : ""}</b>${esc(s.cap || "")} <span class="sz"><a href="${PICS}${file("375x667")}">375×667</a> <a href="${PICS}${file("390x844")}">390×844</a>${ok ? "" : " (not shot yet)"}</span></figcaption></figure>`;
  }
  body += `</div><p class="pages">Pages: ${pages.map((u) => `<a href="${u}">${esc(u)}</a>`).join(", ")}</p></section>`;
}

const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Logic galleries (mockups only)</title>
<link rel="icon" href="data:,">
<style>
@font-face { font-family: "Archivo"; src: url("assets/archivo-var-latin.woff2") format("woff2"); font-weight: 100 900; font-stretch: 62% 125%; }
body { margin: 0; background: #04060c; color: #eef2ff; font: 600 15px/1.4 "Archivo", system-ui, sans-serif; padding: 24px 20px 60px; }
h1 { font-size: 24px; font-weight: 800; font-stretch: 115%; margin: 0 0 6px; }
.lede { color: #b5c6dd; max-width: 860px; margin: 0 0 8px; }
h2 { font-size: 20px; font-weight: 800; margin: 36px 0 4px; display: flex; align-items: center; gap: 9px; }
h2 i { width: 10px; height: 10px; background: #2ed3b7; transform: rotate(45deg); display: inline-block; }
.plan { color: #b5c6dd; max-width: 860px; margin: 0 0 14px; }
.todo, .pages { color: #8f9bbf; font-size: 13px; }
.grid { display: flex; flex-wrap: wrap; gap: 18px; }
figure { margin: 0; width: 210px; }
figure.strip { width: 100%; }
figure img { width: 100%; border-radius: 10px; border: 1px solid #1e2640; display: block; background: #000; }
figure.strip img { width: auto; max-width: 100%; max-height: 460px; }
figcaption { font-size: 13px; line-height: 17px; color: #b5c6dd; margin-top: 6px; }
figcaption b { display: block; color: #eef2ff; font-weight: 700; margin-bottom: 2px; }
.sz { display: block; margin-top: 3px; }
a { color: #22e4ff; }
.stamp { font-size: 12px; font-weight: 800; color: #04060c; background: #e2c07a; border-radius: 10px; padding: 2px 8px; }
nav { display: flex; flex-wrap: wrap; gap: 6px 14px; margin: 10px 0 0; font-size: 14px; }
</style>
</head>
<body>
<h1>Logic galleries (mockups only)</h1>
<p class="lede">Joe’s agreed picks for the fourteen Logic games, as phone mockups. In every game the board sits centred vertically between the header and the controls and grows up and down with the level; number pads hold only the digits the deal uses; nothing is cut with “…” (text shrinks to fit, 10 px at the least, or takes two lines); every game has an in-world finish for a win and for a loss. Each game shows Easy, Normal, Hard and Expert. Every picture is taken at 375×667 and 390×844 (2×); the 390×844 one is shown. Nothing under <code>src/</code> or <code>supabase/</code> changes. Plan, new stamps and build cost: <a href="README.md">README.md</a>.</p>
<nav>${GAMES.map((g) => `<a href="#${g.id}">${esc(g.name)}</a>`).join("")}</nav>
${body}
</body>
</html>
`;
writeFileSync(join(OUT, "index.html"), html);
console.log("index.html");
