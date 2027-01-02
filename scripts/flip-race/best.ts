/** The proved best runs of the dealt caves of Roofbound's lava sprint (scripts/fixtures/flip-race-best.json.gz, written by scripts/flip-race-deal.ts). */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import type { FrLevel } from "../../src/lib/arcade/flipRaceCourse";
import { mirrorRun, unpackRun } from "./log";

export interface Best {
  seed: number;
  best: number;
  run: string;
}
let all: Record<FrLevel, { runs: Best[] }> | null = null;
export const bestRuns = (level: FrLevel): readonly Best[] => (all ??= JSON.parse(gunzipSync(readFileSync(new URL("../fixtures/flip-race-best.json.gz", import.meta.url))).toString()) as Record<FrLevel, { runs: Best[] }>)[level].runs;
/** A dealt cave's best run, whichever way round it was dealt. */
export function bestRun(level: FrLevel, seed: number): ArcadeInputEvent[] {
  const b = bestRuns(level).find((r) => r.seed === (seed & ~1));
  if (!b) throw new Error(`no proved run for ${level} ${seed}`);
  const run = unpackRun(b.run);
  return seed & 1 ? mirrorRun(run) : run;
}
