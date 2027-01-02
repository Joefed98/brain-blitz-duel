/**
 * Builds Fragile's proved deals for revision 3, the level pace (2 Jan 2027): for Easy, Hard and Expert the first 200 seeds
 * of a fixed sequence that the scripted player (scripts/fragile-player.ts) takes to exactly 200, unflagged, through the
 * server replay on FRAGILE_PACE_LEVELS. Normal's settings are revision 2's, so it keeps that list (each proved again).
 * `bun scripts/fragile-pace-deal.ts` writes src/lib/duel/fragilePaceDeal.server.ts, `--check` compares it byte for byte.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { rngBelow } from "../src/lib/arcade/engine";
import { fragileOracle } from "./fragile-player";

const COUNT = 200;
const FILE = new URL("../src/lib/duel/fragilePaceDeal.server.ts", import.meta.url);
const LEVELS = ["easy", "hard", "expert"] as const;

const lists = LEVELS.map((level, k) => {
  let rng = (0x46525033 + k * 7919) | 0;
  const seeds: number[] = [];
  let dropped = 0;
  while (seeds.length < COUNT) {
    const d = rngBelow(rng, 0x7fffffff);
    rng = d.state;
    if (seeds.includes(d.value)) continue;
    if (fragileOracle(d.value, level, 3)) seeds.push(d.value);
    else dropped++;
  }
  return { level, seeds, dropped };
});
const rows = (s: number[]) => Array.from({ length: Math.ceil(s.length / 10) }, (_, k) => `    ${s.slice(k * 10, k * 10 + 10).join(", ")},`).join("\n");
const text = `/**
 * Fragile's deal on the level pace (fragileRev 3, 2 Jan 2027): ${COUNT} seeds a level, each proved by the scripted player to
 * score exactly 200 through the server replay. Built by \`bun scripts/fragile-pace-deal.ts\`. Normal keeps FRAGILE_DEAL's list.
 * Server-only. Dropped while building: ${lists.map((l) => `${l.level} ${l.dropped}`).join(", ")}.
 */
/* prettier-ignore */
export const FRAGILE_PACE_DEAL: Readonly<Record<"easy" | "hard" | "expert", readonly number[]>> = {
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
