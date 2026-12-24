// node sheet.mjs [game …] : one sheet a game, from the finished screens in <game>/, in the app's own font.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), repo = join(root, "../../../../..");
const FIN = (n, t) => [[`${n}-1`, `${t}, beginning`], [`${n}-2`, `${t}, peak`], [`${n}-3`, `${t}, end`]];
const GAMES = {
  flip: { name: "Roofbound", rows: [[["start", "Start"], ["mid", "Mid-play"], ["crash-1", "Crash, 1: too late"], ["crash-2", "Crash, 2: he tumbles"], ["crash-3", "Crash, 3: back on a wall, running"]], [...FIN("win", "Win"), ...FIN("loss", "Loss")]],
    strips: [["Jump to the wall beside him", "wall"], ["Flip to the opposite wall", "over"]],
    why: "Changed from today: the cave glows with lava, and the runner is small and low so the next three gates stand open above his head. What kills is the hottest thing in the cave: black obsidian with red-hot edges, and open molten lava. The walls are dull and smooth and the safe path is dark cooled stone. The safe way is lit cool and the richer way gold. The number pills are gone." },
  ricochet: { name: "Moon Climb", rows: [[["start", "Start"], ["mid", "Mid-play: coiled to spring"], ["leap", "Mid-play: a clean streak lights his trail"], ["vine", "Mid-play: up the vine"], ["hit", "A hit knocks him down"]], [...FIN("win", "Win"), ...FIN("loss", "Loss")]],
    why: "Changed from today: the flat brick is now lit stone, with ice, moss and vines you can tell apart at a glance, because the surface decides the next jump. The pagodas sink into mist so blades and stars stand out, the Captain is twice the size, and the number pills are gone." },
  swing: { name: "Grappler", rows: [[["start", "Start"], ["mid", "Safe ring, or the long flight"], ["high", "High catch over the rock"], ["tunnel", "Low tunnel under the trunk"], ["chase", "The chase"], ["fall", "Into the river, back to his last vine"]], [...FIN("win", "Win"), ...FIN("loss", "Loss")]],
    why: "Changed from today: the jungle has real depth and stays quiet behind the play, so the Captain, his bending vine and the next two catches stand out. The rock, the trunk and the two rings show the choice before he lets go. The number pills are gone." },
  nightshift: { name: "Night Shift", rows: [[["start", "Start"], ["mid", "Mid-play"], ["after", "After the theft: the next lights show"], ["spotted", "Spotted, back to this floor's door"]], [...FIN("win", "Win"), ...FIN("loss", "Loss")]],
    why: "Changed from today: the bank is properly dark, so light now means danger. Every lit tile is a tile where he is caught, in one colour, and solid cover cuts the beam. The Captain, his growing bag and the gold carry the only other light. The row of words is gone." },
};
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
for (const id of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(GAMES)) {
  const G = GAMES[id], dir = id === "flip" ? "flip/review-fix" : id, src = (n, s) => { for (const e of ["png", "jpg"]) { const f = join(root, dir, `${n}-${s}.${e}`); if (existsSync(f)) return `data:image/${e === "jpg" ? "jpeg" : e};base64,${readFileSync(f).toString("base64")}`; } throw new Error(`${id}/${n}-${s} is missing`); };
  const fig = (n, t, w, h) => `<figure><img width=${w} height=${h} src="${src(n, `${w}x${h}`)}"><figcaption>${t}</figcaption></figure>`;
  const set = (w, h) => G.rows.map((r) => `<div class=r>${r.map(([n, t]) => fig(n, t, w, h)).join("")}</div>`).join("");
  const html = `<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${readFileSync(join(repo, "public/fonts/archivo-var-latin.woff2")).toString("base64")});font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0}body{width:2660px;padding:72px 70px;background:#2B3346;color:#F3F6FF;font:550 28px/1.4 A}h1{font:800 76px/1 A;letter-spacing:-.01em}h2{font:750 38px/1 A;margin:70px 0 28px}p{max-width:1900px;margin-top:22px;color:#DCE4F6}
.r{display:flex;gap:36px;margin-bottom:40px}figure img{display:block;border-radius:26px}figcaption{margin-top:14px;font:600 23px/1.3 A;color:#E3E9F8}</style>
<h1>${G.name}</h1><p>${G.why}</p>
<h2>390 × 844, play area 390 × 792 px</h2>${set(390, 844)}
${(G.strips ?? []).map(([t, n]) => `<h2>${t}</h2><div class=r>${["Running", "Push off", "The turn", "Landing", "Running on"].map((c, i) => fig(`${n}-${i + 1}`, c, 390, 844)).join("")}</div>`).join("")}
<h2>375 × 667, play area 375 × 615 px</h2>${set(375, 667)}`;
  const p = await b.newPage({ viewport: { width: 2660, height: 1000 }, deviceScaleFactor: 1 });
  await p.setContent(html); await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
  await p.screenshot({ path: join(root, dir, `${id}-sheet.jpg`), type: "jpeg", quality: 93, fullPage: true });
  await p.close(); console.log(id, "sheet");
}
await b.close();
