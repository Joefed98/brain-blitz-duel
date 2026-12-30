/**
 * Builds the proved deals of Fragile (src/lib/duel/fragileDeal.server.ts) and Bring It Down (bringdownDeal.server.ts):
 * for each level the first seeds of a fixed sequence that the game's oracle takes to exactly 200, unflagged, through the
 * server replay. `bun scripts/fragile-bringdown-deal.ts <fragile|bringdown> <level>` prints one level's list as JSON;
 * with `write` and the eight lists' folder it writes the two files (they are frozen once dealt: never rebuild them).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { BRINGDOWN_LEVELS, bringdownCity } from "../src/lib/arcade/bringdown";
import { rngBelow } from "../src/lib/arcade/engine";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { bringdownOracle } from "./bringdown-player";
import { blockFaults } from "./bringdown-solve";
import { fragileOracle } from "./fragile-player";

const COUNT = 200;
const GAMES = { fragile: { oracle: fragileOracle, base: 0x46524147, name: "Fragile", up: "FRAGILE" }, bringdown: { oracle: bringdownOracle, base: 0x42444f57, name: "Bring It Down", up: "BRINGDOWN" } } as const;
type Game = keyof typeof GAMES;

function build(game: Game, level: Level): { seeds: number[]; dropped: number } {
  const g = GAMES[game];
  let rng = (g.base + LEVELS.indexOf(level) * 7919) | 0;
  const seeds: number[] = [];
  let dropped = 0;
  while (seeds.length < COUNT) {
    const d = rngBelow(rng, 0x7fffffff);
    rng = d.state;
    if (seeds.includes(d.value)) continue;
    // A block of Bring It Down must also have its gap, its fork and its homes as the level says (blockFaults).
    const sound = game === "fragile" || bringdownCity(d.value, level).every((b, i) => !blockFaults(b, BRINGDOWN_LEVELS[level], i).length);
    if (sound && g.oracle(d.value, level)) seeds.push(d.value);
    else dropped++;
  }
  return { seeds, dropped };
}

const [what, arg] = process.argv.slice(2);
if (what === "write" && arg) {
  for (const game of Object.keys(GAMES) as Game[]) {
    const g = GAMES[game];
    const lists = LEVELS.map((level) => ({ level, ...(JSON.parse(readFileSync(`${arg}/${game}-${level}.json`, "utf8")) as { seeds: number[]; dropped: number }) }));
    const rows = (s: number[]) => Array.from({ length: Math.ceil(s.length / 10) }, (_, k) => `    ${s.slice(k * 10, k * 10 + 10).join(", ")},`).join("\n");
    writeFileSync(
      new URL(`../src/lib/duel/${game}Deal.server.ts`, import.meta.url),
      `/**
 * ${g.name}'s deal (${game}Rev 1, 27 Dec 2026): ${COUNT} seeds a level, each proved by the scripted player
 * (scripts/${game}-player.ts) to score exactly 200 through the server replay at that level. Built by
 * \`bun scripts/fragile-bringdown-deal.ts\`; ${game}-check proves every seed again. Rooms deal the level's list at
 * [room seed % length]. Server-only. Dropped while building: ${lists.map((l) => `${l.level} ${l.dropped}`).join(", ")}.
 */
import type { Level } from "@/lib/levels/levels";
import type { ${game === "fragile" ? "Fragile" : "Bringdown"}PuzzleData } from "./types";

/* prettier-ignore */
export const ${g.up}_DEAL: Readonly<Record<Level, readonly number[]>> = {
${lists.map((l) => `  ${l.level}: [\n${rows(l.seeds)}\n  ],`).join("\n")}
};

/** The puzzle a room (or practice) deals for its own random seed; \`level\` is stored only off Normal. */
export function generate${game === "fragile" ? "Fragile" : "Bringdown"}(roomSeed: number, level?: Level | null): ${game === "fragile" ? "Fragile" : "Bringdown"}PuzzleData {
  const list = ${g.up}_DEAL[level ?? "normal"];
  const seed = list[(roomSeed >>> 0) % list.length]!;
  return { type: "${game}", seed, ${game}Rev: 1,${game === "fragile" ? " fragileInputRev: 1," : ""} ...(level && level !== "normal" ? { level } : {}) };
}
`,
    );
  }
} else if (what && arg && what in GAMES && (LEVELS as readonly string[]).includes(arg)) {
  console.log(JSON.stringify(build(what as Game, arg as Level)));
} else {
  console.error("usage: fragile-bringdown-deal.ts <fragile|bringdown> <level> | write <folder>");
  process.exit(2);
}
