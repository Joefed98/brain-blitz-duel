/**
 * Every guide's sheets on one page, to look through: each game's steps and both sizes (shots.ts makes the sheets). A tool.
 *   bun scripts/guides/gallery.ts --sheets=<dir> --out=<dir> [--ranked]
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

import { gameDisplayName } from "../../src/lib/duel/gameNames";
import { RANKED_ROSTER } from "../../src/lib/duel/rankedRoster";
import type { PuzzleType } from "../../src/lib/duel/types";
import { GUIDES } from "../../src/lib/guides/index.data";
import { guideMs, KIND_NAMES, type Guide } from "../../src/lib/guides/types";

const opt = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const sheets = opt("sheets") ?? "node_modules/.cache/guide-sheets";
const out = opt("out") ?? "node_modules/.cache/guide-gallery";
mkdirSync(`${out}`, { recursive: true });
const ranked = new Set<string>([...RANKED_ROSTER]);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const games = (Object.keys(GUIDES) as PuzzleType[]).filter((t) => !process.argv.includes("--ranked") || ranked.has(t)).sort((a, b) => Number(ranked.has(b)) - Number(ranked.has(a)) || gameDisplayName(a).localeCompare(gameDisplayName(b)));
/** Both sheets of a game in one picture, and every game's last step in one (a page is published file by file). */
const jobs: { sheets: string[]; to: string }[] = [];
const COLUMNS = 10;
const cards = games.map((type, i) => {
  const guide = JSON.parse(readFileSync(`public/guides/${type}.json`, "utf8")) as Guide;
  const pics = [375, 390].map((w) => `${sheets}/${type}-${w}.jpg`).filter((f) => existsSync(f));
  jobs.push({ sheets: pics, to: `${out}/${type}.webp` });
  const at = `background-size:${COLUMNS * 100}% auto;background-position:${((i % COLUMNS) / (COLUMNS - 1)) * 100}% ${games.length > COLUMNS ? (Math.floor(i / COLUMNS) / (Math.ceil(games.length / COLUMNS) - 1)) * 100 : 0}%`;
  return `<details id="${type}"><summary><span class="last" style="${at}"></span><b>${esc(gameDisplayName(type))}</b><span>${(guideMs(guide) / 1000).toFixed(0)} s. Ends on: ${esc(guide.steps.at(-1)!.title)}</span></summary>
<ol>${guide.steps.map((s) => `<li><b>${esc(s.title)}</b> <i>${KIND_NAMES[s.kind]}</i><br>${esc(s.words)}</li>`).join("")}</ol>
${pics.length ? `<figure><figcaption>375 x 667, then 390 x 844</figcaption><a href="${type}.webp"><img loading="lazy" src="${type}.webp" alt="${esc(gameDisplayName(type))}, every step at both sizes"></a></figure>` : ""}</details>`;
});
const PACK = `
import json, sys
from PIL import Image
d = json.load(sys.stdin)
n = len(d["jobs"]); k = d["columns"]
last = Image.new("RGB", (k * 232, -(-n // k) * 322), (14, 19, 32))
for i, job in enumerate(d["jobs"]):
    if not job["sheets"]: continue
    ims = [Image.open(f).convert("RGB") for f in job["sheets"]]
    both = Image.new("RGB", (max(im.width for im in ims), sum(im.height for im in ims)), (24, 28, 40))
    y = 0
    for im in ims:
        both.paste(im, (0, y)); y += im.height
    both.save(job["to"], quality=68, method=4)
    im = ims[0]; c = max(0, round((im.width - 8) / 240) - 2); x = 8 + c * 240; y = im.height - 410 + 48
    last.paste(im.crop((x, y, x + 232, y + 322)), ((i % k) * 232, (i // k) * 322))
last.save(d["last"], quality=78)
`;
const made = spawnSync("python3", ["-c", PACK], { input: JSON.stringify({ jobs, columns: COLUMNS, last: `${out}/last.webp` }), encoding: "utf8" });
if (made.status) throw new Error(made.stderr);
writeFileSync(
  `${out}/index.html`,
  `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Joulz intro guides: sheets</title>
<meta name="claude:search" content="Contact sheets of the step by step intro guides of a phone game app. Each game opens to its steps, their words and two film sheets, at 375 by 667 and 390 by 844, one row a step. Dark page with a grid of game pictures.">
<style>
:root{color-scheme:dark}
body{margin:0;padding:24px 16px 64px;background:#0e1320;color:#eef2ff;font:16px/1.5 system-ui,sans-serif}
main{max-width:1240px;margin:auto}
h1{font-size:24px;line-height:1.25;margin:0 0 8px;text-wrap:balance}
p{margin:0 0 20px;color:#b5c6dd;max-width:64ch}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px}
details[open]{grid-column:1/-1;background:#151c2e;border-radius:12px;padding:12px}
summary{display:flex;flex-direction:column;gap:4px;cursor:pointer;list-style:none}
summary::-webkit-details-marker{display:none}
summary .last{display:block;border-radius:10px;aspect-ratio:232/322;background-image:url(last.webp)}
details[open] .last{display:none}
summary b{font-size:17px}
summary span{color:#b5c6dd;font-size:14px;line-height:1.35}
summary:focus-visible{outline:2px solid #5fd6e8;outline-offset:2px}
h2{font-size:20px;margin:32px 0 12px}
ol{margin:0 0 16px;padding-left:24px;max-width:72ch}
li{margin:0 0 8px}
i{font-style:normal;color:#8fa3c0;font-size:14px}
figure{margin:0 0 24px}
figcaption{color:#b5c6dd;font-size:14px;margin:0 0 6px}
img{display:block;width:100%;height:auto;border-radius:8px}
</style></head><body><main>
<h1>Joulz intro guides: ${games.length} games</h1>
<p>Each row of a sheet is one step, left to right as it plays. Filmed from the app’s own intro in a computer browser, not on a phone. Open a game to see it; tap a sheet to see it full size.</p>
<h2>Ranked</h2><div class="grid">${cards.filter((_, i) => ranked.has(games[i]!)).join("\n")}</div>
${games.some((g) => !ranked.has(g)) ? `<h2>Practice and rooms</h2><div class="grid">${cards.filter((_, i) => !ranked.has(games[i]!)).join("\n")}</div>` : ""}
</main></body></html>
`,
);
console.log(`${games.length} games: ${out}/index.html; no sheets for ${games.filter((_, i) => !jobs[i]!.sheets.length).join(", ") || "none"}; one size only for ${games.filter((_, i) => jobs[i]!.sheets.length === 1).join(", ") || "none"}`);
