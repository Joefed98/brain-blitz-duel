/**
 * Hit Me's deal on hitRev 3 (tool code; docs/arcade-standard/hitme.md "Rev 3"): 120 seeds a level, each taken to exactly 200 through
 * the server replay by the master player (a few tries) or the prover. Writes src/lib/duel/hitmeDealV3.server.ts and the proving logs,
 * scripts/fixtures/hitme-rev3-witness.json.gz (ticks since the last move, then the lane × 2, and 1 more for a shot), so the
 * proof replays them in seconds.
 *
 *   bun scripts/hitme-rev3-deal.ts --level=easy --work=<folder>   # one level's seeds and logs into the folder
 *   bun scripts/hitme-rev3-deal.ts --work=<folder> --merge        # the two files from the four levels
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { HIT_REV_COUNT } from "../src/lib/arcade/hitme";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { hitmeHands } from "./arcade-difficulty/players/hitme";
import { dealHashSeed } from "./dec27-deal";
import { hitmeRunOf, proveEvents } from "./hitme-lib";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SIZE = 120;
const TRIES = 12;
const work = arg("work");
if (!work) throw new Error("--work=<folder>");

function prove(seed: number, level: Level): readonly ArcadeInputEvent[] | null {
  for (let salt = 0; salt < TRIES; salt++) {
    const log: ArcadeInputEvent[] = [];
    hitmeHands("master", seed, level, HIT_REV_COUNT, log, salt);
    const r = hitmeRunOf(seed, level, log, HIT_REV_COUNT).result;
    if (r.score === 200 && !r.flagged) return log;
  }
  const run = hitmeRunOf(seed, level, proveEvents(seed, level, 30, 18, HIT_REV_COUNT), HIT_REV_COUNT);
  return run.result.score === 200 && !run.result.flagged ? run.events : null;
}

type Kept = { seeds: number[]; logs: number[][]; dropped: number[]; next: number };
if (process.argv.includes("--merge")) {
  const built = Object.fromEntries(LEVELS.map((l) => [l, JSON.parse(readFileSync(`${work}/${l}.json`, "utf8")) as Kept])) as Record<Level, Kept>;
  for (const l of LEVELS) if (built[l].seeds.length !== SIZE) throw new Error(`${l}: ${built[l].seeds.length} of ${SIZE}`);
  const lists = LEVELS.map((l) => `  // ${built[l].dropped.length} dropped.\n  ${l}: [\n${built[l].seeds.map((s) => `    ${s},`).join("\n")}\n  ],`).join("\n");
  writeFileSync(new URL("../src/lib/duel/hitmeDealV3.server.ts", import.meta.url), `/**
 * Hit Me's deal on hitRev 3 (2 Jan 2027): ${SIZE} seeds a level, each proved to score exactly 200 through the server replay at that
 * level. Built by \`bun scripts/hitme-rev3-deal.ts\`; the logs are in scripts/fixtures/hitme-rev3-witness.json.gz.
 */
import type { Level } from "@/lib/levels/levels";

/** Each level's proved list. */
export const HITME_DEALS_V3: Readonly<Record<Level, readonly number[]>> = {
${lists}
};
`);
  const out = Object.fromEntries(LEVELS.map((l) => [l, built[l].seeds.map((seed, i) => ({ seed, log: built[l].logs[i] }))]));
  writeFileSync(new URL("fixtures/hitme-rev3-witness.json.gz", import.meta.url), gzipSync(JSON.stringify(out), { level: 9 }));
  console.log(LEVELS.map((l) => `${l}: ${built[l].dropped.length} dropped`).join("\n"));
} else {
  const level = LEVELS.find((l) => l === arg("level"))!;
  const file = `${work}/${level}.json`;
  const k: Kept = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { seeds: [], logs: [], dropped: [], next: 0 };
  while (k.seeds.length < SIZE) {
    const seed = dealHashSeed("hitme", k.next++, level);
    const log = k.seeds.includes(seed) ? null : prove(seed, level);
    if (log) {
      k.seeds.push(seed);
      k.logs.push(log.flatMap((e, i) => [e.t - (i ? log[i - 1]!.t : 0), e.a * 2 + e.b]));
    } else k.dropped.push(seed);
    writeFileSync(file, JSON.stringify(k));
    console.log(level, k.seeds.length, "dropped", k.dropped.length);
  }
}
