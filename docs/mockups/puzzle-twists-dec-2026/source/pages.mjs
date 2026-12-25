// Fills the frame table in each game's README from the frames the kit draws, so the captions in
// the pictures' sheets and on the pages never drift apart.
//   node docs/mockups/puzzle-twists-dec-2026/source/pages.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ALL = ["checkout", "push", "balance", "tents", "gravity", "lightup", "kakuro", "trail", "spotdiff", "flood"];
const A = "<!-- frames:start -->", B = "<!-- frames:end -->";
for (const id of ALL) {
  const game = (await import(`./games/${id}.mjs`)).default;
  const file = join(root, id, "README.md");
  if (!existsSync(file)) continue;
  const today = ["375x667", "390x844"].map((s) => (existsSync(join(root, id, s, "0-today.png")) ? `[${s}](${s}/0-today.png)` : existsSync(join(root, id, s, "0-today-intro.png")) ? `[${s} (intro)](${s}/0-today-intro.png)` : "none"));
  const rows = [`| 0 | Today, captured from the live app | ${today[0]} | ${today[1]} |`, ...game.frames.map((f, i) => `| ${i + 1} | ${f.title} | [375×667](375x667/${i + 1}-${f.id}.png) | [390×844](390x844/${i + 1}-${f.id}.png) |`)];
  const table = `${A}\n| # | Frame | Small phone | Tall phone |\n| --- | --- | --- | --- |\n${rows.join("\n")}\n${B}`;
  const md = readFileSync(file, "utf8");
  const out = md.includes(A) ? md.replace(new RegExp(`${A}[\\s\\S]*?${B}`), table) : md;
  writeFileSync(file, out);
  console.log(`${id}: ${game.frames.length + 1} rows`);
}
