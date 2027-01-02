/**
 * Builds Circuit Duel's circuitRev 3 deal (1 Jan 2027; docs/arcade-standard/circuit.md): C3_DEAL_SIZE seeds a level, each one
 * with a run that scores exactly 200 through the server's own replay. Seeds come from a fixed stream a level; the prover
 * (the made-up master of circuit3-bots.ts, with quicker eyes and a longer look, tried a few ways) plays each, and a seed
 * none of its runs takes to 200 is dropped and counted. The seeds go to src/lib/duel/circuit3Deal.server.ts, and the winning
 * logs to scripts/fixtures/circuit3-deal-witness.json.gz, so circuit3-check replays every dealt seed without searching.
 *
 *   bun scripts/circuit3-deal.ts
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { CIRCUIT_REV_SPLIT } from "../src/lib/arcade/circuit";
import { replayCircuitRun } from "../src/lib/duel/circuit";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { circuit3Run, type Skill } from "./circuit3-bots";
import { feelSeed, packEvents, type Witness } from "./feel-deal-lib";

export const C3_DEAL_SIZE = 500;
export const C3_WITNESS = "scripts/fixtures/circuit3-deal-witness.json.gz";
const SALT = 1_012_027;
const WORKERS = 4;
const PROVER: Skill = { gap: 11, see: 4, depth: 9, slip: 0, arm: 8, slack: 1.1, odSpare: 1.7, miss: 0, reach: 500 };
const WAYS: readonly Partial<Skill>[] = [
  {}, { arm: 7, depth: 8 }, { odSpare: 2.2 }, { slack: 1.25 }, { keen: 2 }, { arm: 6 }, { reach: 260 }, { odSpare: 1.4 }, { depth: 7, slack: 1.2 }, { odSpare: 3 }, { slack: 1.35, arm: 7 }, { depth: 6 }, { arm: 9, slack: 1.2 }, { keen: 2, odSpare: 2.2, slack: 1.2 },
];

/** The log that takes the seed to 200 through the server replay, or null. */
function prove(seed: number, level: Level): readonly ArcadeInputEvent[] | null {
  for (const way of WAYS) {
    const r = circuit3Run({ ...PROVER, ...way }, seed, level);
    if (r.score !== 200) continue;
    const server = replayCircuitRun(seed, r.raw, level, undefined, CIRCUIT_REV_SPLIT);
    if (server.score === 200 && !server.flagged) return r.events;
  }
  return null;
}
type Row = { n: number; seed: number; log: number[] | null };

async function main(): Promise<void> {
  const one = process.argv.find((a) => a.startsWith("--part="))?.slice(7);
  if (one) {
    // One worker: every WORKERS-th seed of every level's stream, until the level's share is proved.
    const rows: Record<string, Row[]> = {};
    for (const level of LEVELS) {
      const list: Row[] = [];
      let got = 0;
      for (let n = Number(one); got < C3_DEAL_SIZE / WORKERS; n += WORKERS) {
        const seed = feelSeed(SALT, n, level);
        const log = prove(seed, level);
        if (log) got++;
        list.push({ n, seed, log: log && packEvents(log) });
      }
      rows[level] = list;
    }
    console.log(JSON.stringify(rows));
    return;
  }
  const parts = await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
    const p = Bun.spawn(["bun", import.meta.path, `--part=${w}`], { stdout: "pipe", stderr: "inherit" });
    return JSON.parse((await new Response(p.stdout).text()).trim().split("\n").pop()!) as Record<Level, Row[]>;
  }));
  const witness = {} as Record<Level, Witness[]>;
  const dropped = {} as Record<Level, number>;
  for (const level of LEVELS) {
    const all = parts.flatMap((p) => p[level]).sort((a, b) => a.n - b.n);
    witness[level] = all.filter((r) => r.log).map((r) => ({ seed: r.seed, log: r.log! }));
    dropped[level] = all.length - witness[level].length;
  }
  writeFileSync(C3_WITNESS, gzipSync(JSON.stringify(witness), { level: 9 }));
  writeFileSync("src/lib/duel/circuit3Deal.server.ts", `/**
 * Circuit Duel's deal (circuitRev 3, 1 Jan 2027; docs/arcade-standard/circuit.md): ${C3_DEAL_SIZE} seeds a level, each with a run that
 * scores exactly 200 through the server replay at that level. Built by \`bun scripts/circuit3-deal.ts\`, whose winning logs are
 * in ${C3_WITNESS}: circuit3-check replays every one. Server-only.
 */
import type { Level } from "@/lib/levels/levels";

/** Each level's proved list. */
export const CIRCUIT3_DEALS: Readonly<Record<Level, readonly number[]>> = {
${LEVELS.map((l) => `  // ${dropped[l]} dropped.\n  ${l}: [\n${witness[l].map((r) => `    ${r.seed},`).join("\n")}\n  ],`).join("\n")}
};

/** The proved seed a round deals for its own random seed at a level. */
export function circuit3DealSeed(roomSeed: number, level: Level = "normal"): number {
  const list = CIRCUIT3_DEALS[level];
  return list[(roomSeed >>> 0) % list.length]!;
}
`);
  console.log(LEVELS.map((l) => `${l}: ${witness[l].length} proved, ${dropped[l]} dropped`).join("; "));
}
if (import.meta.main) await main();
