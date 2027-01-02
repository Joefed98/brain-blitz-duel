/**
 * Builds src/lib/duel/swingDeal24.server.ts (Grappler, swingRev 24, 2 Jan 2027) and scripts/fixtures/grappler-race-best.json.gz:
 * SWING24_DEAL_SIZE courses a level, each with its proved best run.
 *
 * The best run is not a machine's perfect one. It is the fastest of three goes by the master (scripts/grappler/players.ts), whose thumb
 * lands early or late as a very good person's does, so a person that good comes near it and can beat it: a master scores 185 to 200.
 * Each course is the one of six on which a learned routine does worst, and is kept only when its best run takes 57 to 73 seconds and
 * scores exactly 200, unflagged, through the server's own replay. The run is kept too, so grappler-race-check can prove the 200 again on
 * every dealt course. Seeds are tried in a fixed stream, so a rebuild writes the same files.
 *
 *   bun scripts/grappler-race-deal.ts [--level=easy]     (about ten minutes on four processes)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { GR_LEVEL_NAMES, type GrLevel } from "../src/lib/arcade/grapplerLevels";
import { replayGrapplerRun } from "../src/lib/duel/grapplerRace";
import { packRun, runAnswer } from "./grappler/log";
import { against, play, thinker } from "./grappler/players";

export const SWING24_DEAL_SIZE = 120;
const GOES = 3, QUICK = 57 * 60, SLOW = 73 * 60, JOBS = 4, CHUNK = 6, FROM = 1_000_000;
const OUT = "src/lib/duel/swingDeal24.server.ts", RUNS = "scripts/fixtures/grappler-race-best.json.gz";
type Got = { seed: number; best: number; run: string };

function work(level: GrLevel, from: number): Got[] {
  return Array.from({ length: CHUNK }, (_, k) => {
    const seed = against(level, from + k, FROM + GR_LEVEL_NAMES.indexOf(level) * 100_000);
    let best = 0, log: ArcadeInputEvent[] = [];
    for (let go = 0; go < GOES; go++) {
      const mine: ArcadeInputEvent[] = [], s = play(seed, level, thinker("master", seed * 17 + go), { log: mine });
      if (s.done && (!best || s.done < best)) [best, log] = [s.done, mine];
    }
    if (best < QUICK || best > SLOW) return { seed, best: 0, run: "" };
    const r = replayGrapplerRun(seed, runAnswer(seed, level, best, log), level, best);
    return r.score === 200 && !r.flagged ? { seed, best, run: packRun(log) } : { seed, best: 0, run: "" };
  });
}
async function build(level: GrLevel): Promise<{ kept: Got[]; dropped: number }> {
  const all = new Map<number, Got[]>(), tried = (): Got[] => [...all.keys()].sort((a, b) => a - b).flatMap((k) => all.get(k)!);
  let next = 0;
  await Promise.all(
    Array.from({ length: JOBS }, async () => {
      while (tried().filter((g) => g.best).length < SWING24_DEAL_SIZE) {
        const at = next++ * CHUNK, p = Bun.spawn(["bun", import.meta.path, "--worker", level, String(at)], { stdout: "pipe", stderr: "inherit" });
        all.set(at, JSON.parse(await new Response(p.stdout).text()) as Got[]);
      }
    }),
  );
  // In the stream's own order, whatever order the processes finished in, and no course twice.
  const seen = new Set<number>(), kept: Got[] = [], list = tried();
  let dropped = 0;
  for (const g of list) {
    if (kept.length === SWING24_DEAL_SIZE) break;
    if (g.best && !seen.has(g.seed)) kept.push(g);
    else dropped++;
    seen.add(g.seed);
  }
  console.log(`${level}: ${kept.length}, ${dropped} dropped`);
  return { kept, dropped };
}

if (import.meta.main) {
  if (process.argv[2] === "--worker") {
    console.log(JSON.stringify(work(process.argv[3] as GrLevel, Number(process.argv[4]))));
    process.exit(0);
  }
  const only = process.argv.find((a) => a.startsWith("--level="))?.slice(8);
  const runs = (existsSync(RUNS) ? JSON.parse(gunzipSync(readFileSync(RUNS)).toString()) : {}) as Record<string, { dropped: number; runs: Got[] }>;
  for (const level of GR_LEVEL_NAMES) {
    if (only && !only.split(",").includes(level)) continue;
    const { kept, dropped } = await build(level);
    runs[level] = { dropped, runs: kept };
    writeFileSync(RUNS, gzipSync(JSON.stringify(runs), { level: 9 }));
  }
  let text = `/**
 * Grappler's deal (swingRev 24, 2 Jan 2027): ${SWING24_DEAL_SIZE} courses a level, each [seed, best run in ticks]. The best run is the fastest of three goes by
 * the master player (scripts/grappler/players.ts), played through the real controls with a person's slips; the time points are measured
 * against it, and it scores exactly 200 through the server replay. Built by \`bun scripts/grappler-race-deal.ts\`; grappler-race-check
 * proves every one again from its stored run. A room deals the level's list at [room seed % length]. Server-only.
 */
import type { GrLevel } from "@/lib/arcade/grapplerLevels";

type Course = readonly [seed: number, best: number];
export const SWING24_DEAL: Readonly<Record<GrLevel, readonly Course[]>> = {
`;
  for (const level of GR_LEVEL_NAMES) text += `  // ${runs[level]?.dropped ?? 0} dropped.\n  ${level}: [\n${(runs[level]?.runs ?? []).map((g) => `    [${g.seed}, ${g.best}],`).join("\n")}\n  ],\n`;
  text += `};

/** A room's course at a level, and its best run (ticks). */
export function swingDeal24(level: GrLevel, roomSeed: number): { seed: number; best: number } {
  const list = SWING24_DEAL[level], [seed, best] = list[Math.abs(Math.trunc(roomSeed)) % list.length]!;
  return { seed, best };
}
`;
  writeFileSync(OUT, text);
}
