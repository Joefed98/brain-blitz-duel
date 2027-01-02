/** The dealt courses' proved best runs (scripts/fixtures/grappler-race-best.json.gz, written by scripts/grappler-race-deal.ts). */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import type { GrLevel } from "../../src/lib/arcade/grapplerLevels";
import { unpackRun } from "./log";

export interface Proof {
  seed: number;
  best: number;
  run: string;
}
let all: Record<GrLevel, { dropped: number; runs: Proof[] }> | null = null;
export const proofs = (level: GrLevel): Proof[] => (all ??= JSON.parse(gunzipSync(readFileSync(new URL("../fixtures/grappler-race-best.json.gz", import.meta.url))).toString()) as NonNullable<typeof all>)[level].runs;
/** The proved run of a dealt course. */
export function proofRun(level: GrLevel, seed: number): ArcadeInputEvent[] {
  const p = proofs(level).find((q) => q.seed === seed);
  if (!p) throw new Error(`grappler: course ${seed} is not in ${level}'s deal`);
  return unpackRun(p.run);
}
