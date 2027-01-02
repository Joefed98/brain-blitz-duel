/** The dealt courses' proved best runs (scripts/fixtures/swerve-levels-best.json.gz for swerveRev 8, swerve-sight-best.json.gz for 7, swerve-race-best.json.gz for 6; written by scripts/swerve-race-deal.ts). */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { SvrLevel, SvrRev } from "../../src/lib/arcade/swerveRaceLevels";
import { unpackRun } from "./log";
import type { Ev } from "./pilot";

export interface Proof {
  seed: number;
  best: number;
  run: string;
}
type All = Record<SvrLevel, { dropped: number; runs: Proof[] }>;
const all: Partial<Record<SvrRev, All>> = {};
export const proofs = (level: SvrLevel, rev: SvrRev): Proof[] =>
  (all[rev] ??= JSON.parse(
    gunzipSync(
      readFileSync(
        new URL(`../fixtures/swerve-${rev === 6 ? "race" : rev === 7 ? "sight" : "levels"}-best.json.gz`, import.meta.url),
      ),
    ).toString(),
  ) as All)[level].runs;
/** The proved run of a dealt course. */
export function proofRun(level: SvrLevel, seed: number, rev: SvrRev): Ev[] {
  const p = proofs(level, rev).find((q) => q.seed === seed);
  if (!p) throw new Error(`swerve: course ${seed} is not in ${level}'s deal`);
  return unpackRun(p.run);
}
