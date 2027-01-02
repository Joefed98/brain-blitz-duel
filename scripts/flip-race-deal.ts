/**
 * Builds src/lib/duel/flipDealV19.server.ts (Roofbound, flipRev 19, 1 Jan 2027) and scripts/fixtures/flip-race-best.json.gz:
 * FLIP_RACE_DEAL_SIZE caves a level, each with the fastest run the search finds through it (scripts/flip-race/prove.ts, the real
 * controls through the real sim). A cave is kept only when that run is home with 12 seconds or more to spare, and scores exactly 200,
 * unflagged, through the server's own replay, and so does its mirror (every cave is dealt either way round, so there are twice as many).
 * The run is kept too, so flip-race-check can prove the 200 again on every dealt cave without searching. Seeds are tried in a fixed
 * stream, so a rebuild writes the same files.
 *
 *   bun scripts/flip-race-deal.ts [--level=easy]     (about a quarter of an hour on four processes)
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { rngStep, rngValue } from "../src/lib/arcade/engine";
import { FR_LEVEL_NAMES, type FrLevel } from "../src/lib/arcade/flipRaceLevels";
import { FR_RUN_TICKS } from "../src/lib/arcade/flipRace";
import { mirrorRun, packRun, raceAnswer } from "./flip-race/log";
import { replayFlipRaceRun } from "../src/lib/duel/flipRace";
import { prove } from "./flip-race/prove";

export const FLIP_RACE_DEAL_SIZE = 120;
const SPARE = 12 * 60,
  JOBS = 4,
  CHUNK = 6;
const OUT = "src/lib/duel/flipDealV19.server.ts",
  RUNS = "scripts/fixtures/flip-race-best.json.gz";
type Got = { seed: number; best: number; run: string };

function seedsOf(level: FrLevel, from: number): number[] {
  let rng = 0x1a7a ^ (FR_LEVEL_NAMES.indexOf(level) * 0x1000193);
  for (let i = 0; i < from; i++) rng = rngStep(rng);
  return Array.from({ length: CHUNK }, () => {
    rng = rngStep(rng);
    return rngValue(rng) & 0x7ffffffe;
  });
}
function work(level: FrLevel, from: number): Got[] {
  return seedsOf(level, from).map((seed) => {
    const p = prove(seed, level),
      best = p.state.done;
    if (!best || best > FR_RUN_TICKS - SPARE) return { seed, best: 0, run: "" };
    const fine = ([[seed, p.events], [seed | 1, mirrorRun(p.events)]] as const).every(([at, events]) => {
      const r = replayFlipRaceRun(at, raceAnswer(at, level, best, events), level, best);
      return r.score === 200 && !r.flagged;
    });
    return fine ? { seed, best, run: packRun(p.events) } : { seed, best: 0, run: "" };
  });
}
const child = (level: FrLevel, from: number): Promise<Got[]> =>
  new Promise((done, fail) => {
    const p = spawn("bun", [import.meta.path, "--worker", level, String(from)], {
      stdio: ["ignore", "pipe", "inherit"],
    });
    let out = "";
    p.stdout.on("data", (b: Buffer) => (out += b.toString()));
    p.on("close", (code) =>
      code === 0
        ? done(JSON.parse(out) as Got[])
        : fail(new Error(`${level} from ${from}: exit ${code}`)),
    );
  });
async function build(level: FrLevel): Promise<{ kept: Got[]; dropped: number }> {
  const all = new Map<number, Got[]>(),
    good = (): Got[] =>
      [...all.keys()]
        .sort((a, b) => a - b)
        .flatMap((k) => all.get(k)!)
        .filter((g) => g.best);
  let next = 0;
  await Promise.all(
    Array.from({ length: JOBS }, async () => {
      while (good().length < FLIP_RACE_DEAL_SIZE) {
        const at = next++ * CHUNK;
        all.set(at, await child(level, at));
        console.log(`${level}: ${good().length}`);
      }
    }),
  );
  // In the stream's own order, whatever order the processes finished in; a chunk begun late never pushes an earlier one out.
  const kept = good().slice(0, FLIP_RACE_DEAL_SIZE),
    last = kept.at(-1)!.seed,
    tried = [...all.keys()].sort((a, b) => a - b).flatMap((k) => all.get(k)!);
  return {
    kept,
    dropped: tried
      .slice(
        0,
        tried.findIndex((g) => g.seed === last),
      )
      .filter((g) => !g.best).length,
  };
}

if (import.meta.main) {
  if (process.argv[2] === "--worker") {
    console.log(JSON.stringify(work(process.argv[3] as FrLevel, Number(process.argv[4]))));
    process.exit(0);
  }
  const only = process.argv.find((a) => a.startsWith("--level="))?.slice(8),
    runs = (
      existsSync(RUNS) ? JSON.parse(gunzipSync(readFileSync(RUNS)).toString()) : {}
    ) as Record<string, { dropped: number; runs: Got[] }>;
  for (const level of FR_LEVEL_NAMES) {
    if (only && !only.split(",").includes(level)) continue;
    const { kept, dropped } = await build(level);
    runs[level] = { dropped, runs: kept };
    writeFileSync(RUNS, gzipSync(JSON.stringify(runs), { level: 9 }));
  }
  let text = `/**
 * Roofbound's deal for the lava sprint (flipRev 19, 1 Jan 2027): ${FLIP_RACE_DEAL_SIZE} caves a level, each [seed, best run in ticks], and each dealt either
 * way round (the last bit of the seed is the mirror). The best run is the fastest the search found (scripts/flip-race/prove.ts) by the
 * real controls; the time points are measured against it, and it scores exactly 200 through the server replay. Built by
 * \`bun scripts/flip-race-deal.ts\`; flip-race-check proves every one again, both ways round, from its stored run. Server-only.
 */
import type { FrLevel } from "@/lib/arcade/flipRaceLevels";

type Cave = readonly [seed: number, best: number];
export const FLIP_V19_DEAL: Readonly<Record<FrLevel, readonly Cave[]>> = {
`;
  for (const level of FR_LEVEL_NAMES)
    text += `  // ${runs[level]?.dropped ?? 0} dropped.\n  ${level}: [\n${(runs[level]?.runs ?? []).map((g) => `    [${g.seed}, ${g.best}],`).join("\n")}\n  ],\n`;
  text += `};

/** A room's cave at a level, and its best run (ticks). */
export function flipDealV19(level: FrLevel, roomSeed: number): { seed: number; best: number } {
  const list = FLIP_V19_DEAL[level],
    at = Math.abs(Math.trunc(roomSeed)) % (list.length * 2),
    [seed, best] = list[at >> 1]!;
  return { seed: seed | (at & 1), best };
}
`;
  writeFileSync(OUT, text);
}
