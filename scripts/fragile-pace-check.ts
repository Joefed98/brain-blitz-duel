/**
 * Fragile on the level pace (fragileRev 3, 2 Jan 2027): every seed the four levels deal (200 each: FRAGILE_PACE_DEAL, and
 * Normal's own FRAGILE_DEAL list) scores exactly 200 for the scripted player, unflagged, through the server replay, and the
 * stored lists have no seed twice. `bun scripts/fragile-pace-check.ts [--part=k/n]`
 */
import { FRAGILE_DEAL } from "../src/lib/duel/fragileDeal.server";
import { FRAGILE_PACE_DEAL } from "../src/lib/duel/fragilePaceDeal.server";
import { LEVELS } from "../src/lib/levels/levels";
import { fragileOracle } from "./fragile-player";

const [part, parts] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
let bad = 0;
for (const level of LEVELS) {
  const seeds = level === "normal" ? FRAGILE_DEAL.normal : FRAGILE_PACE_DEAL[level];
  if (seeds.length !== 200 || new Set(seeds).size !== 200) {
    bad++;
    console.log(`FAIL ${level}: ${seeds.length} seeds, ${new Set(seeds).size} different`);
  }
  const mine = seeds.filter((_, i) => i % parts === part - 1);
  const short = mine.filter((s) => !fragileOracle(s, level, 3));
  if (short.length) {
    bad++;
    console.log(`FAIL ${level}: ${short.length} seeds are not proved at 200 (${short.slice(0, 5).join(", ")})`);
  }
  console.log(`  ${level}: ${mine.length - short.length} of ${mine.length} seeds proved at 200`);
}
console.log(`${bad ? "FAIL " : ""}fragile-pace-check${parts > 1 ? ` part ${part}/${parts}` : ""}: ${bad} failed`);
process.exit(bad ? 1 : 0);
