/**
 * Every guide's sheets on one page, to look through: each game's steps and both sizes (shots.ts makes the sheets). A tool.
 *   bun scripts/guides/gallery.ts --sheets=<dir> --out=<dir>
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
mkdirSync(`${out}/s`, { recursive: true });
const ranked = new Set<string>([...RANKED_ROSTER]);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const games = (Object.keys(GUIDES) as PuzzleType[]).sort((a, b) => Number(ranked.has(b)) - Number(ranked.has(a)) || gameDisplayName(a).localeCompare(gameDisplayName(b)));
const jobs: [string, string][] = [];
const cards = games.map((type) => {
  const guide = JSON.parse(readFileSync(`public/guides/${type}.json`, "utf8")) as Guide;
  const pics = [375, 390].filter((w) => existsSync(`${sheets}/${type}-${w}.jpg`));
  for (const w of pics) jobs.push([`${sheets}/${type}-${w}.jpg`, `${out}/s/${type}-${w}.webp`]);
  return `<details id="${type}"><summary><b>${esc(gameDisplayName(type))}</b><span>${ranked.has(type) ? "Ranked, " : ""}${(guideMs(guide) / 1000).toFixed(0)} s. Ends on: ${esc(guide.steps.at(-1)!.title)}</span></summary>
<ol>${guide.steps.map((s) => `<li><b>${esc(s.title)}</b> <i>${KIND_NAMES[s.kind]}</i><br>${esc(s.words)}</li>`).join("")}</ol>
${pics.map((w) => `<figure><figcaption>${w === 375 ? "375 x 667" : "390 x 844"}</figcaption><a href="s/${type}-${w}.webp"><img loading="lazy" src="s/${type}-${w}.webp" alt="${esc(gameDisplayName(type))}, every step at ${w} px wide"></a></figure>`).join("")}</details>`;
});
const made = spawnSync("python3", ["-c", "import json,sys\nfrom PIL import Image\nfor a,b in json.load(sys.stdin): Image.open(a).convert('RGB').save(b, quality=68, method=4)"], { input: JSON.stringify(jobs), encoding: "utf8" });
if (made.status) throw new Error(made.stderr);
writeFileSync(
  `${out}/index.html`,
  `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Joulz intro guides: sheets</title>
<style>
:root{color-scheme:dark}
body{margin:0;padding:24px 16px 64px;background:#0e1320;color:#eef2ff;font:16px/1.5 system-ui,sans-serif}
main{max-width:1240px;margin:auto}
h1{font-size:24px;line-height:1.25;margin:0 0 8px;text-wrap:balance}
p{margin:0 0 20px;color:#b5c6dd;max-width:64ch}
details{border-top:1px solid #2a3550}
summary{display:flex;flex-wrap:wrap;gap:2px 12px;align-items:baseline;padding:14px 4px;cursor:pointer;min-height:24px}
summary span{color:#b5c6dd;font-size:14px}
summary:focus-visible{outline:2px solid #5fd6e8;outline-offset:2px}
ol{margin:0 0 16px;padding-left:24px;max-width:72ch}
li{margin:0 0 8px}
i{font-style:normal;color:#8fa3c0;font-size:14px}
figure{margin:0 0 24px}
figcaption{color:#b5c6dd;font-size:14px;margin:0 0 6px}
img{display:block;width:100%;height:auto;border-radius:8px}
</style></head><body><main>
<h1>Joulz intro guides: ${games.length} games</h1>
<p>Each row of a sheet is one step, left to right as it plays. Filmed from the app’s own intro in a computer browser, not on a phone. Open a game to see it; tap a sheet to see it full size.</p>
${cards.join("\n")}
</main></body></html>
`,
);
console.log(`${games.length} games, ${jobs.length} sheets: ${out}/index.html; no sheets for ${games.filter((g) => !jobs.some(([a]) => a.includes(`/${g}-`))).join(", ") || "none"}`);
