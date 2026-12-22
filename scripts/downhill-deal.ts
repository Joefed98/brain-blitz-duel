/**
 * Builds Downhill's deal, src/lib/duel/downhillDeal.server.ts (downhillRev 1; docs/arcade-standard/downhill.md): one proved
 * list per level, DOWNHILL_DEAL_SIZE seeds each, every one proved by the oracle (scripts/downhill-oracle.ts) to score exactly
 * 200 through the server's own encode + replay path. Seeds come from a fixed hash of 0, 1, 2, … (salted per level); a
 * seed the oracle cannot take to 200 is dropped and counted.
 *
 *   bun scripts/downhill-deal.ts          # rebuild the file (the four levels in parallel, ~20 min)
 *   bun scripts/downhill-deal.ts --check  # prove the file is what this script builds, without writing
 *   bun scripts/downhill-deal.ts --one=hard  # one level's list as JSON on stdout (what the parallel build runs)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { downhillOracleRun } from "./downhill-oracle";
import type { Level } from "../src/lib/levels/levels";

export const DOWNHILL_DEAL_SIZE = 120;
export const DOWNHILL_DEAL_LEVELS = ["easy", "normal", "hard", "expert"] as const satisfies readonly Level[];
const FILE = new URL("../src/lib/duel/downhillDeal.server.ts", import.meta.url);

const SALT: Record<Level, number> = { easy: 0xd0e1, normal: 0xd0e2, hard: 0xd0e3, expert: 0xd0e4 };

export function downhillHashSeed(n: number, level: Level = "normal"): number {
  let x = (n + 1 + SALT[level] * 7919) * 0x9e3779b1;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return ((x >>> 0) % 0x7ffffffe) + 1;
}

/** The oracle's stored score on `seed` at `level` through the server replay (−1 when the replay flags it). */
export function downhillProvedScore(seed: number, level: Level): number {
  const r = downhillOracleRun(seed, level).result;
  return r.flagged ? -1 : r.score;
}

function buildLevel(level: Level): { seeds: number[]; dropped: number } {
  const seeds: number[] = [];
  let dropped = 0;
  for (let n = 0; seeds.length < DOWNHILL_DEAL_SIZE; n++) {
    const seed = downhillHashSeed(n, level);
    if (downhillProvedScore(seed, level) === 200) seeds.push(seed);
    else dropped++;
  }
  return { seeds, dropped };
}

const NAME: Record<Level, string> = { easy: "DOWNHILL_DEAL_EASY", normal: "DOWNHILL_DEAL", hard: "DOWNHILL_DEAL_HARD", expert: "DOWNHILL_DEAL_EXPERT" };

function fileText(built: Record<Level, { seeds: number[]; dropped: number }>): string {
  const lists = DOWNHILL_DEAL_LEVELS.map((level) => {
    const b = built[level];
    return `/** ${level[0]!.toUpperCase()}${level.slice(1)}: ${b.seeds.length} seeds (${b.dropped} dropped). */
export const ${NAME[level]}: readonly number[] = [
${b.seeds.map((s) => `  ${s},`).join("\n")}
];`;
  }).join("\n\n");
  return `/**
 * Downhill's deal (downhillRev 1, Dec 2026): ${DOWNHILL_DEAL_SIZE} seeds a level, each proved by the oracle
 * (scripts/downhill-oracle.ts) to score exactly 200 through the server replay at that level. Built by
 * \`bun scripts/downhill-deal.ts\`; downhill-check re-proves them (a sample, all with CHECKS_FULL=1). Rooms would deal
 * DOWNHILL_DEAL[room seed % length] (the level's own list off Normal).
 */
import type { Level } from "@/lib/levels/levels";

${lists}

/** Each level's proved list. */
export const DOWNHILL_DEALS: Readonly<Record<Level, readonly number[]>> = {
  easy: DOWNHILL_DEAL_EASY,
  normal: DOWNHILL_DEAL,
  hard: DOWNHILL_DEAL_HARD,
  expert: DOWNHILL_DEAL_EXPERT,
};

/** The proved seed a room deals for its own random seed at a level. */
export function downhillDealSeed(roomSeed: number, level: Level = "normal"): number {
  const list = DOWNHILL_DEALS[level];
  return list[(roomSeed >>> 0) % list.length]!;
}
`;
}

if (import.meta.main) {
  const one = process.argv.find((a) => a.startsWith("--one="))?.slice(6) as Level | undefined;
  if (one) {
    console.log(JSON.stringify(buildLevel(one)));
  } else {
    const out = await Promise.all(
      DOWNHILL_DEAL_LEVELS.map(async (level) => {
        const p = Bun.spawn(["bun", new URL(import.meta.url).pathname, `--one=${level}`], { stdout: "pipe", stderr: "inherit" });
        const text = await new Response(p.stdout).text();
        await p.exited;
        return [level, JSON.parse(text.trim().split("\n").pop()!)] as const;
      }),
    );
    const built = Object.fromEntries(out) as Record<Level, { seeds: number[]; dropped: number }>;
    const text = fileText(built);
    if (process.argv.includes("--check")) {
      const same = readFileSync(FILE, "utf8") === text;
      console.log(same ? "PASS downhill-deal: the file is what this script builds" : "FAIL downhill-deal: the file differs from this script's build");
      process.exit(same ? 0 : 1);
    }
    writeFileSync(FILE, text);
    for (const level of DOWNHILL_DEAL_LEVELS) console.log(`${level}: ${built[level].seeds.length} seeds, ${built[level].dropped} dropped`);
  }
}
