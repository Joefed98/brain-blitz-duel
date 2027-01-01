/** The dealt courses' proved best runs (scripts/fixtures/swerve-race-best.json.gz, written by scripts/swerve-race-deal.ts). */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { SvrLevel } from "../../src/lib/arcade/swerveRaceLevels";
import { unpackRun } from "./log";
import type { Ev } from "./pilot";

export interface Proof {
  seed: number;
  best: number;
  run: string;
}
let all: Record<SvrLevel, { dropped: number; runs: Proof[] }> | null = null;
export const proofs = (level: SvrLevel): Proof[] =>
  (all ??= JSON.parse(
    gunzipSync(
      readFileSync(new URL("../fixtures/swerve-race-best.json.gz", import.meta.url)),
    ).toString(),
  ) as NonNullable<typeof all>)[level].runs;
/** The proved run of a dealt course. */
export function proofRun(level: SvrLevel, seed: number): Ev[] {
  const p = proofs(level).find((q) => q.seed === seed);
  if (!p) throw new Error(`swerve: course ${seed} is not in ${level}'s deal`);
  return unpackRun(p.run);
}
