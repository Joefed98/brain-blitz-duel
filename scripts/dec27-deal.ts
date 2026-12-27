/**
 * Builds the proved deals of One Bolt and Hit Me (boltRev 1, hitRev 1; docs/arcade-standard/onebolt.md and hitme.md):
 * src/lib/duel/oneboltDeal.server.ts and hitmeDeal.server.ts, 120 seeds a level, every one taken to exactly 200 by the
 * game's scripted prover through the server's own encode and replay. Seeds come from a fixed hash of 0, 1, 2, …; one the
 * prover cannot take to 200 is dropped and counted.
 *
 *   bun scripts/dec27-deal.ts [onebolt|hitme]           # rebuild (the levels in parallel)
 *   bun scripts/dec27-deal.ts [onebolt|hitme] --check   # prove the files are what this script builds
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { proveRun as proveBolt } from "./onebolt-lib";
import { proveRun as proveHit } from "./hitme-lib";
import type { Level } from "../src/lib/levels/levels";

export const DEAL_SIZE = 120;
const LEVEL_LIST = ["easy", "normal", "hard", "expert"] as const satisfies readonly Level[];
const GAMES = {
  onebolt: { salt: 0x0b17, name: "One Bolt", stamp: "boltRev 1", score: (seed: number, level: Level) => { const r = proveBolt(seed, level)?.result; return !r || r.flagged ? -1 : r.score; } },
  hitme: { salt: 0x2121, name: "Hit Me", stamp: "hitRev 1", score: (seed: number, level: Level) => { const r = proveHit(seed, level).result; return r.flagged ? -1 : r.score; } },
} as const;
type Game = keyof typeof GAMES;

export function dealHashSeed(game: Game, n: number, level: Level): number {
  let x = (n + 1 + (GAMES[game].salt + LEVEL_LIST.indexOf(level) * 7919) * 7919) * 0x9e3779b1;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return ((x >>> 0) % 0x7ffffffe) + 1;
}
/** The prover's stored score on a seed through the server replay (−1 when it is flagged or finds no run). */
export const provedScore = (game: Game, seed: number, level: Level): number => GAMES[game].score(seed, level);

function build(game: Game, level: Level): { seeds: number[]; dropped: number } {
  const seeds: number[] = [];
  let dropped = 0;
  for (let n = 0; seeds.length < DEAL_SIZE; n++) {
    const seed = dealHashSeed(game, n, level);
    if (!seeds.includes(seed) && provedScore(game, seed, level) === 200) seeds.push(seed);
    else dropped++;
  }
  return { seeds, dropped };
}

function fileText(game: Game, built: Record<Level, { seeds: number[]; dropped: number }>): string {
  const G = game.toUpperCase();
  const lists = LEVEL_LIST.map((l) => `  // ${built[l].dropped} dropped.\n  ${l}: [\n${built[l].seeds.map((s) => `    ${s},`).join("\n")}\n  ],`).join("\n");
  return `/**
 * ${GAMES[game].name}'s deal (${GAMES[game].stamp}, 27 Dec 2026): ${DEAL_SIZE} seeds a level, each proved by the scripted prover
 * (scripts/${game}-lib.ts) to score exactly 200 through the server replay at that level. Built by
 * \`bun scripts/dec27-deal.ts ${game}\`; ${game}-check re-proves them (a sample, all with CHECKS_FULL=1).
 */
import type { Level } from "@/lib/levels/levels";

/** Each level's proved list. */
export const ${G}_DEALS: Readonly<Record<Level, readonly number[]>> = {
${lists}
};

/** The proved seed a room deals for its own random seed at a level. */
export function ${game}DealSeed(roomSeed: number, level: Level = "normal"): number {
  const list = ${G}_DEALS[level];
  return list[(roomSeed >>> 0) % list.length]!;
}
`;
}

if (import.meta.main) {
  const one = process.argv.find((a) => a.startsWith("--one="))?.slice(6).split(":") as [Game, Level] | undefined;
  if (one) console.log(JSON.stringify(build(...one)));
  else {
    const games = (Object.keys(GAMES) as Game[]).filter((g) => process.argv.includes(g) || !(Object.keys(GAMES) as string[]).some((x) => process.argv.includes(x)));
    let bad = 0;
    for (const game of games) {
      const file = new URL(`../src/lib/duel/${game}Deal.server.ts`, import.meta.url);
      const out = await Promise.all(LEVEL_LIST.map(async (level) => {
        const p = Bun.spawn(["bun", new URL(import.meta.url).pathname, `--one=${game}:${level}`], { stdout: "pipe", stderr: "inherit" });
        const text = await new Response(p.stdout).text();
        return [level, JSON.parse(text.trim().split("\n").pop()!)] as const;
      }));
      const built = Object.fromEntries(out) as Record<Level, { seeds: number[]; dropped: number }>;
      const text = fileText(game, built);
      if (process.argv.includes("--check")) {
        const same = existsSync(file) && readFileSync(file, "utf8") === text;
        console.log(`${same ? "PASS" : "FAIL"} ${game}: the deal file is ${same ? "" : "not "}what this script builds`);
        if (!same) bad++;
      } else {
        writeFileSync(file, text);
        console.log(game, LEVEL_LIST.map((l) => `${l}: ${built[l].seeds.length} seeds, ${built[l].dropped} dropped`).join("; "));
      }
    }
    process.exit(bad ? 1 : 0);
  }
}
