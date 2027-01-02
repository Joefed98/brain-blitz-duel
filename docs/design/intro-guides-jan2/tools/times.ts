/** Each step's length, and each guide's: `bun docs/design/intro-guides-jan2/tools/times.ts` */
import { readFileSync } from "node:fs";
import { GAMES } from "../page/games";
import { stepTotal } from "../page/lesson";
const SCORE_MS = 4800;
for (const game of GAMES) {
  const rec = JSON.parse(readFileSync(new URL(`../clips/${game.id}.json`, import.meta.url), "utf8"));
  const ms = game.steps.map((s) => (s.parts.length ? stepTotal(s, rec) : SCORE_MS));
  console.log(game.id.padEnd(13), ms.map((m) => (m / 1000).toFixed(1)).join("  "), "=", (ms.reduce((a, b) => a + b, 0) / 1000).toFixed(1));
}
