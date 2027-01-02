/**
 * Builds src/lib/duel/swerveDealV8.server.ts (Swerve, swerveRev 8, 2 Jan 2027) and scripts/fixtures/swerve-levels-best.json.gz:
 * SWERVE_RACE_DEAL_SIZE courses a level, each with the fastest run the search finds on it (scripts/swerve-race/pilot.ts `prove`,
 * the real controls through the real sim). A course is kept only when that run finishes with 12 seconds or more to spare, and
 * scores exactly 200, unflagged, through the server's own replay. The run is kept too, so swerve-levels-check can prove the 200 again
 * on every dealt course without searching. Seeds are tried in a fixed stream, so a rebuild writes the
 * same kind of files: the same candidates, tried in the same order.
 * (swerveRev 7's deal and runs, swerveDealV7.server.ts and swerve-sight-best.json.gz, and swerveRev 6's were written by this script on 2 Jan 2027
 * and 31 Dec 2026 and are never rebuilt.)
 *
 *   bun scripts/swerve-race-deal.ts [--level=easy]     (about a quarter of an hour on four processes)
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { rngStep, rngValue } from "../src/lib/arcade/engine";
import { SVR_LEVEL_NAMES, type SvrLevel } from "../src/lib/arcade/swerveRaceCourse";
import { SVR_RUN_TICKS } from "../src/lib/arcade/swerveRace";
import { packRun, raceAnswer } from "./swerve-race/log";
import { replaySwerveRaceRun } from "../src/lib/duel/swerveRace";
import { prove } from "./swerve-race/pilot";

export const SWERVE_RACE_DEAL_SIZE = 120;
/** What the best run must leave of the 90 seconds (ticks): less on a harder level, which is what makes it one. */
export const SPARE: Readonly<Record<SvrLevel, number>> = { easy: 12 * 60, normal: 12 * 60, hard: 7 * 60, expert: 4 * 60 };
// How hard the proof looks. At 24 it flies a clean race with a hit here and there, as the best people will; at 56 (swerveRev 6) it flies
// one with no mistake in it, about 11 s quicker on Normal, and the 50 for time was out of a person's reach.
const WIDTH = 24,
  JOBS = Number(process.env["JOBS"] ?? 4),
  CHUNK = 6;
const OUT = "src/lib/duel/swerveDealV8.server.ts",
  RUNS = "scripts/fixtures/swerve-levels-best.json.gz";
type Got = { seed: number; best: number; run: string };

function seedsOf(level: SvrLevel, from: number): number[] {
  let rng = 0x5e77 ^ (SVR_LEVEL_NAMES.indexOf(level) * 0x1000193);
  for (let i = 0; i < from; i++) rng = rngStep(rng);
  return Array.from({ length: CHUNK }, () => {
    rng = rngStep(rng);
    return rngValue(rng) & 0x7fffffff;
  });
}
function work(level: SvrLevel, from: number): Got[] {
  return seedsOf(level, from).map((seed) => proved(level, seed));
}
function proved(level: SvrLevel, seed: number): Got {
  const p = prove(seed, level, WIDTH),
    best = p.state.done;
  if (!best || best > SVR_RUN_TICKS - SPARE[level]) return { seed, best: 0, run: "" };
  const r = replaySwerveRaceRun(seed, raceAnswer(seed, level, best, p.events), level, best, 8);
  return r.score === 200 && !r.flagged
    ? { seed, best, run: packRun(p.events) }
    : { seed, best: 0, run: "" };
}
const child = (level: SvrLevel, from: number): Promise<Got[]> =>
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
async function build(level: SvrLevel): Promise<{ kept: Got[]; dropped: number }> {
  const all = new Map<number, Got[]>(),
    good = (): Got[] =>
      [...all.keys()]
        .sort((a, b) => a - b)
        .flatMap((k) => all.get(k)!)
        .filter((g) => g.best);
  let next = 0;
  await Promise.all(
    Array.from({ length: JOBS }, async () => {
      while (good().length < SWERVE_RACE_DEAL_SIZE) {
        const at = next++ * CHUNK;
        all.set(at, await child(level, at));
        console.log(`${level}: ${good().length}`);
      }
    }),
  );
  // In the stream's own order, whatever order the processes finished in; a chunk begun late never pushes an earlier one out.
  const kept = good().slice(0, SWERVE_RACE_DEAL_SIZE),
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
    console.log(JSON.stringify(work(process.argv[3] as SvrLevel, Number(process.argv[4]))));
    process.exit(0);
  }
  const only = process.argv.find((a) => a.startsWith("--level="))?.slice(8),
    runs = (
      existsSync(RUNS) ? JSON.parse(gunzipSync(readFileSync(RUNS)).toString()) : {}
    ) as Record<string, { dropped: number; runs: Got[] }>;
  // --again=easy:123,expert:456 proves just those courses again, in their places (2 Jan 2027: the two whose run the camera's limit changed).
  const again = process.argv.find((a) => a.startsWith("--again="))?.slice(8);
  if (again) {
    for (const job of again.split(",")) {
      const [level, seed] = job.split(":") as [SvrLevel, string],
        got = proved(level, Number(seed)),
        list = runs[level]!.runs,
        at = list.findIndex((g) => g.seed === got.seed);
      if (at < 0 || !got.best)
        throw new Error(`${job}: ${at < 0 ? "not in the deal" : "no proof"}`);
      console.log(`${job}: ${list[at]!.best} ticks before, ${got.best} now`);
      list[at] = got;
    }
    writeFileSync(RUNS, gzipSync(JSON.stringify(runs), { level: 9 }));
  }
  for (const level of again ? [] : SVR_LEVEL_NAMES) {
    if (only && !only.split(",").includes(level)) continue;
    const { kept, dropped } = await build(level);
    runs[level] = { dropped, runs: kept };
    writeFileSync(RUNS, gzipSync(JSON.stringify(runs), { level: 9 }));
  }
  let text = `/**
 * Swerve's deal (swerveRev 8, 2 Jan 2027): ${SWERVE_RACE_DEAL_SIZE} courses a level, each [seed, best run in ticks]. The best run is the fastest the
 * search found (scripts/swerve-race/pilot.ts), flown through the real controls; the time points are measured against it, and it scores
 * exactly 200 through the server replay. Built by \`bun scripts/swerve-race-deal.ts\`; swerve-levels-check proves every one again from its
 * stored run. A room deals the level's list at [room seed % length]. Server-only.
 */
import type { SvrLevel } from "@/lib/arcade/swerveRaceLevels";

type Course = readonly [seed: number, best: number];
export const SWERVE_V8_DEAL: Readonly<Record<SvrLevel, readonly Course[]>> = {
`;
  for (const level of SVR_LEVEL_NAMES)
    text += `  // ${runs[level]?.dropped ?? 0} dropped.\n  ${level}: [\n${(runs[level]?.runs ?? []).map((g) => `    [${g.seed}, ${g.best}],`).join("\n")}\n  ],\n`;
  text += `};

/** A room's course at a level, and its best run (ticks). */
export function swerveDealV8(level: SvrLevel, roomSeed: number): { seed: number; best: number } {
  const list = SWERVE_V8_DEAL[level], [seed, best] = list[Math.abs(Math.trunc(roomSeed)) % list.length]!;
  return { seed, best };
}
`;
  writeFileSync(OUT, text);
}
