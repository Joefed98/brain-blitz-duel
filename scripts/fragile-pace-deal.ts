/**
 * Builds Fragile's proved deals for revision 3, the level pace (2 Jan 2027): for Easy, Hard and Expert the first 200 seeds
 * of a fixed sequence that the scripted player (scripts/fragile-player.ts) takes to exactly 200, unflagged, through the
 * server replay on FRAGILE_PACE_LEVELS. Normal's settings are revision 2's, so it keeps that list (each proved again).
 * `--lap=2` is the same for revision 4 (the second lap, FRAGILE_PACE2_LEVELS), into fragilePace2Deal.server.ts.
 * `bun scripts/fragile-pace-deal.ts` writes src/lib/duel/fragilePaceDeal.server.ts, `--check` compares it byte for byte.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { rngBelow } from "../src/lib/arcade/engine";
import { fragileOracle } from "./fragile-player";

const COUNT = 200;
const LAP2 = process.argv.includes("--lap=2");
const REV = LAP2 ? 4 : 3;
const FILE = new URL(LAP2 ? "../src/lib/duel/fragilePace2Deal.server.ts" : "../src/lib/duel/fragilePaceDeal.server.ts", import.meta.url);
const LEVELS = ["easy", "hard", "expert"] as const;

const lists = LEVELS.map((level, k) => {
  let rng = (0x46525033 + k * 7919) | 0;
  const seeds: number[] = [];
  let dropped = 0;
  while (seeds.length < COUNT) {
    const d = rngBelow(rng, 0x7fffffff);
    rng = d.state;
    if (seeds.includes(d.value)) continue;
    if (fragileOracle(d.value, level, REV)) seeds.push(d.value);
    else dropped++;
  }
  return { level, seeds, dropped };
});
const rows = (s: number[]) => Array.from({ length: Math.ceil(s.length / 10) }, (_, k) => `    ${s.slice(k * 10, k * 10 + 10).join(", ")},`).join("\n");
const text = `/**
 * Fragile's deal on the level pace${LAP2 ? "'s second lap" : ""} (fragileRev ${REV}, 2 Jan 2027): ${COUNT} seeds a level, each proved by the scripted player to
 * score exactly 200 through the server replay. Built by \`bun scripts/fragile-pace-deal.ts${LAP2 ? " --lap=2" : ""}\`. Normal keeps FRAGILE_DEAL's list.
 * Server-only. Dropped while building: ${lists.map((l) => `${l.level} ${l.dropped}`).join(", ")}.
 */
/* prettier-ignore */
export const ${LAP2 ? "FRAGILE_PACE2_DEAL" : "FRAGILE_PACE_DEAL"}: Readonly<Record<"easy" | "hard" | "expert", readonly number[]>> = {
${lists.map((l) => `  ${l.level}: [\n${rows(l.seeds)}\n  ],`).join("\n")}
};
`;
if (process.argv.includes("--check")) {
  const same = readFileSync(FILE, "utf8") === text;
  console.log(same ? "fragile-pace-deal: the file is what this builds" : "FAIL fragile-pace-deal: the file differs");
  process.exit(same ? 0 : 1);
}
writeFileSync(FILE, text);
console.log(`fragile-pace-deal: written (dropped ${lists.map((l) => `${l.level} ${l.dropped}`).join(", ")})`);
