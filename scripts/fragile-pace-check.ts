/**
 * Fragile on the level pace (fragileRev 3 and 4, 2 Jan 2027): every seed the four levels deal (200 each: FRAGILE_PACE_DEAL,
 * FRAGILE_PACE2_DEAL, and Normal's own FRAGILE_DEAL list) scores exactly 200 for the scripted player, unflagged, through the server replay, and the
 * stored lists have no seed twice. `bun scripts/fragile-pace-check.ts [--part=k/n]`
 */
import { FRAGILE_DEAL } from "../src/lib/duel/fragileDeal.server";
import { FRAGILE_PACE_DEAL } from "../src/lib/duel/fragilePaceDeal.server";
import { FRAGILE_PACE2_DEAL } from "../src/lib/duel/fragilePace2Deal.server";
import { LEVELS } from "../src/lib/levels/levels";
import { fragileOracle } from "./fragile-player";

const [part, parts] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
let bad = 0;
// Normal plays the same on both stamps, so it is proved on the newer one.
for (const rev of [3, 4] as const) for (const level of rev === 3 ? (["easy", "hard", "expert"] as const) : LEVELS) {
  const seeds = level === "normal" ? FRAGILE_DEAL.normal : (rev === 3 ? FRAGILE_PACE_DEAL : FRAGILE_PACE2_DEAL)[level];
  if (seeds.length !== 200 || new Set(seeds).size !== 200) {
    bad++;
    console.log(`FAIL rev ${rev} ${level}: ${seeds.length} seeds, ${new Set(seeds).size} different`);
  }
  const mine = seeds.filter((_, i) => i % parts === part - 1);
  const short = mine.filter((s) => !fragileOracle(s, level, rev));
  if (short.length) {
    bad++;
    console.log(`FAIL rev ${rev} ${level}: ${short.length} seeds are not proved at 200 (${short.slice(0, 5).join(", ")})`);
  }
  console.log(`  rev ${rev} ${level}: ${mine.length - short.length} of ${mine.length} seeds proved at 200`);
}
console.log(`${bad ? "FAIL " : ""}fragile-pace-check${parts > 1 ? ` part ${part}/${parts}` : ""}: ${bad} failed`);
process.exit(bad ? 1 : 0);
