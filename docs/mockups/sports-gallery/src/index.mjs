// Writes ../index.html: every picture in the gallery, today's look first in each game, at 390×844.
//   node docs/mockups/sports-gallery/src/index.mjs
import { writeFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SHOTS } from "./shots.mjs";

const SRC = dirname(fileURLToPath(import.meta.url));
const GAMES = [
  ["apex", "1. Apex", "A 3D car on a sunset circuit, braking strips and sector gaps; the controls page; win under the chequered flag, loss rolling to a stop."],
  ["curl", "2. Curl Champ", "The throw camera behind the stone, the cut to the house, gold counting rings; four sweeping styles on the same throw; render vs live."],
  ["golf", "3. Crazy Golf", "A low aim camera with the aim to the first bounce and a power meter, swinging up as the ball rolls; the score card; win and loss."],
  ["cue", "4. Cue Ball", "A slight 3D tilt with real cloth, wood and lit balls, the aim to the first ball only; foul −5; slow-motion win, dimmed loss; render vs live."],
];
const css = readFileSync(join(SRC, "style.css"), "utf8").split("\nhtml,")[0];
const fig = (name, file, cap) => `<figure><img src="../../../screenshots/sports-gallery/${file}" alt="${cap}" loading="lazy"><figcaption><b>${name}</b>${cap ? ` · ${cap}` : ""}</figcaption></figure>`;
const sections = GAMES.map(([key, title, line]) => {
  const today = fig(`${key}-0-today`, `${key}-0-today-390x844.png`, "today");
  const shots = SHOTS.filter((s) => s.name.startsWith(key + "-"))
    .map((s) => (s.strip ? `<div class="strip">${fig(s.name, `${s.name}-390x844-strip.png`, `frame strip, ${s.strip.length} frames`)}</div>` : fig(s.name, `${s.name}-390x844.png`, "")))
    .join("");
  return `<section><h2>${title}</h2><p>${line}</p><div class="grid">${today}${shots}</div></section>`;
}).join("");
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>Sports redesign gallery (mockups only)</title>
<style>${css}
body{overflow:auto;height:auto;background:var(--jz-bg);color:var(--jz-text);font-family:Archivo,sans-serif;padding:20px 16px 40px}
h1{font-size:22px;margin:0 0 6px}h2{font-size:18px;margin:28px 0 4px;color:var(--jz-gold)}p{font-size:13px;color:var(--jz-text-2);margin:0 0 12px;line-height:1.45}
.grid{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start}figure{margin:0;width:180px}figure img{width:100%;border-radius:10px;border:1px solid var(--jz-line);display:block}
.strip{flex-basis:100%}.strip figure{width:100%;max-width:1100px}figcaption{font-size:12px;color:var(--jz-text-2);margin-top:5px;overflow-wrap:anywhere}figcaption b{color:var(--jz-text)}
</style></head><body><h1>Sports redesign gallery</h1><p>Mockups only: nothing in the app changes. Each game starts with today's look, then the new direction. Pictures at 390×844; 375×667 copies are beside them in screenshots/sports-gallery/. Details in README.md.</p>${sections}
<script>window.__mock={ready:true,setT(){return true},t:0}</script></body></html>`;
writeFileSync(join(SRC, "../index.html"), html);
console.log("index.html", html.length);
