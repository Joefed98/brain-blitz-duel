// Writes ../index.html, the picture list: one section per game with the plan, then every picture (390×844 shown,
// both sizes linked). Pictures are read from screenshots/number-galleries/ in this repo; nothing loads from the network.
//
//   node docs/mockups/number-galleries/src/index.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SHOTS, GAMES } from "./shots.mjs";
import { SHOTS as SHOTS2, GAMES as GAMES2 } from "./round2/shots.mjs";

const SRC = dirname(fileURLToPath(import.meta.url));
const OUT = join(SRC, "..");
const PICS = "../../../screenshots/number-galleries/";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// round 5 first: Integer Pyramid fills the height
const R5 = [
  ["pyramid-r5-levels-390x844", "Integer Pyramid at 390×844: today beside round 5 at Easy, Normal, Hard and Expert. Pyramid and tray fill the height between the figure and Undo / Skip."],
  ["pyramid-r5-levels-375x667", "Integer Pyramid at 375×667: today beside round 5 at Easy, Normal, Hard and Expert."],
];
const body5 = `<div class="grid">${R5.map(([n, cap]) => `<figure class="strip"><a href="${PICS}round-5/${n}.png"><img loading="lazy" src="${PICS}round-5/${n}.png" alt="${n}"></a><figcaption><b>${n}</b>${esc(cap)}</figcaption></figure>`).join("")}</div>
<p class="pages">Page: <a href="round-5/pyramid.html">round-5/pyramid.html</a></p>`;

// round 4: Integer Pyramid sized to the width
const R4 = [
  ["pyramid-r4-levels-390x844", "Integer Pyramid at 390×844: today beside round 4 at Easy, Normal, Hard and Expert. The bottom row fills the width with 10 px each side; the tray stones match."],
  ["pyramid-r4-levels-375x667", "Integer Pyramid at 375×667: today beside round 4 at Easy, Normal, Hard and Expert."],
];
const body4 = `<div class="grid">${R4.map(([n, cap]) => `<figure class="strip"><a href="${PICS}round-4/${n}.png"><img loading="lazy" src="${PICS}round-4/${n}.png" alt="${n}"></a><figcaption><b>${n}</b>${esc(cap)}</figcaption></figure>`).join("")}</div>
<p class="pages">Page: <a href="round-4/pyramid.html">round-4/pyramid.html</a></p>`;

// round 3: two sheets of pairs (Checkout, Integer Pyramid), then round 2, then round 1
const R3 = [
  ["checkout-r3-levels-390x844", "Checkout at 390×844: today beside round 3 at Easy, Normal and Expert. The board fills the width with 10 px each side and stays centred."],
  ["checkout-r3-normal-375x667", "Checkout at 375×667, Normal: the stage’s height sets the board here, still nearly the full width."],
  ["pyramid-r3-levels-390x844", "Integer Pyramid at 390×844: today beside round 3 at Easy, Normal and Expert. Expert stands before the decoy goes in: no red mark."],
  ["pyramid-r3-decoy-390x844", "Integer Pyramid: the decoy at Hard and Expert, before (in the tray, unmarked, its stone ringed) and after (put in: cracked, the cross and the explanation)."],
  ["pyramid-r3-expert-375x667", "Integer Pyramid at 375×667: today’s Expert, then round 3 before and after the decoy."],
];
const body3 = `<div class="grid">${R3.map(([n, cap]) => `<figure class="strip"><a href="${PICS}round-3/${n}.png"><img loading="lazy" src="${PICS}round-3/${n}.png" alt="${n}"></a><figcaption><b>${n}</b>${esc(cap)}</figcaption></figure>`).join("")}</div>
<p class="pages">Pages: <a href="round-3/checkout.html">round-3/checkout.html</a>, <a href="round-3/pyramid.html">round-3/pyramid.html</a></p>`;

// round 2 first: today | round 2 pairs, one picture per state at each size
let body2 = "";
for (const g of GAMES2) {
  const shots = SHOTS2.filter((s) => s.game === g.id);
  body2 += `<section><h2><i></i>${esc(g.name)}</h2><p class="plan">${esc(g.plan)}</p><div class="grid">`;
  for (const s of shots) {
    const file = (sz) => `round-2/${s.name}-${sz}.png`;
    const ok = existsSync(join(OUT, PICS, file("390x844")));
    body2 += `<figure class="pair"><a href="${PICS}${file("390x844")}"><img loading="lazy" src="${PICS}${file("390x844")}" alt="${esc(s.name)}"></a>
<figcaption><b>${esc(s.name)}</b>${esc(s.cap || "")} <span class="sz"><a href="${PICS}${file("375x667")}">375×667</a> <a href="${PICS}${file("390x844")}">390×844</a>${ok ? "" : " (not shot yet)"}</span></figcaption></figure>`;
  }
  body2 += `</div><p class="pages">Page: <a href="round-2/${g.id}.html">round-2/${g.id}.html</a></p></section>`;
}

let body = "";
for (const g of GAMES) {
  const shots = SHOTS.filter((s) => s.game === g.id);
  const pages = [...new Set(shots.map((s) => s.url))];
  body += `<section><h2><i></i>${esc(g.name)}</h2><p class="plan">${esc(g.plan)}</p>`;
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
<title>Number galleries (mockups only)</title>
<link rel="icon" href="data:,">
<style>
@font-face { font-family: "Archivo"; src: url("assets/archivo-var-latin.woff2") format("woff2"); font-weight: 100 900; font-stretch: 62% 125%; }
body { margin: 0; background: #04060c; color: #eef2ff; font: 600 15px/1.4 "Archivo", system-ui, sans-serif; padding: 24px 20px 60px; }
h1 { font-size: 24px; font-weight: 800; font-stretch: 115%; margin: 0 0 6px; }
.lede { color: #b5c6dd; max-width: 860px; margin: 0 0 8px; }
h2 { font-size: 20px; font-weight: 800; margin: 36px 0 4px; display: flex; align-items: center; gap: 9px; }
h2 i { width: 10px; height: 10px; background: #3ddc84; transform: rotate(45deg); display: inline-block; }
.plan { color: #b5c6dd; max-width: 860px; margin: 0 0 14px; }
.todo, .pages { color: #8f9bbf; font-size: 13px; }
.grid { display: flex; flex-wrap: wrap; gap: 18px; }
figure { margin: 0; width: 210px; }
figure.strip { width: 100%; }
figure.pair { width: 420px; }
h1.round { margin-top: 48px; }
figure img { width: 100%; border-radius: 10px; border: 1px solid #1e2640; display: block; background: #000; }
figure.strip img { width: auto; max-width: 100%; max-height: 460px; }
figcaption { font-size: 13px; line-height: 17px; color: #b5c6dd; margin-top: 6px; }
figcaption b { display: block; color: #eef2ff; font-weight: 700; margin-bottom: 2px; }
.sz { display: block; margin-top: 3px; }
a { color: #22e4ff; }
</style>
</head>
<body>
<h1>Number galleries (mockups only)</h1>
<p class="lede">Joe’s agreed plan for the Number category, as phone mockups. Operator and Brimful retire and are skipped. In every game the board sits centred vertically between the header and the controls and grows up and down with the level, one big working figure sits in the same place (under the goal line), and the working shows as you go. Every picture is taken at 375×667 and 390×844 (2×); the 390×844 one is shown. Nothing under <code>src/</code> or <code>supabase/</code> changes.</p>
<h1 class="round">Round 5 (Integer Pyramid fills the height)</h1>
<p class="lede">Joe’s verdict on round 4: the pyramid used the width but not the height. Round 5 changes Integer Pyramid only: the pyramid and its tray together fill the height between the figure (“N to go”) and Undo / Skip. Stones grow taller where the width allows; the rest goes into the space between rows and above the tray, so the group stays centred. Width, stone look and the tray matching the bottom row are unchanged.</p>
${body5}
<h1 class="round">Round 4 (Number signed off)</h1>
<p class="lede">Number is signed off: Checkout as in round 3; Exact, Ballpark, Counterweight and Kakuro as in round 2; Integer Pyramid as in round 3 with one change, shown here: its stones grow so the bottom row fills the width (10 px each side) at every level, the tray stones match, and both stay centred between the working figure and Undo / Skip. Stone art, gold seams and the decoy are unchanged.</p>
${body4}
<h1 class="round">Round 3 (Joe’s verdict on round 2)</h1>
<p class="lede">Exact, Ballpark, Counterweight and Kakuro are signed off as they are in round 2, and so is the rest of Integer Pyramid. Round 3 changes two things: Checkout’s dartboard fills the width, and Integer Pyramid’s red decoy mark appears only after the player has put the decoy’s number in.</p>
${body3}
<h1 class="round">Round 2 (Joe’s review of round 1)</h1>
<p class="lede">Round 2 starts from today’s game and upgrades it. Every picture puts today (cut from the audit sheet on PR 704, same level and phone size; the audit has no finish, so the win and loss pictures set today’s Normal frame beside them) next to round 2. Rules for every game: today’s Number gradient shows behind every board; no figure shows twice on screen, and the one big working figure sits in the same place each time; every board is centred between the header and the controls and grows up and down with the level.</p>
${body2}
<h1 class="round">Round 1</h1>
${body}
</body>
</html>
`;
writeFileSync(join(OUT, "index.html"), html);
console.log("index.html");
