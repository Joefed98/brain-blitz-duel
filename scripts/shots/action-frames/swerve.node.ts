import { SVR_LEVELS_8, type SvrLevel } from "../../../src/lib/arcade/swerveRaceLevels";
import { SWERVE_V8_DEAL } from "../../../src/lib/duel/swerveDealV8.server";
import { proofRun } from "../../swerve-race/proofs";
import type { ActionFrameRun } from "./types";

/** The race (swerveRev 8). `oracle` the proved best run; `idle` no input; `crash` the proved run with the hands taken off at 20 s; `crash<n>` at n s. */
export function run(level: string, input: string, seed: number | null): ActionFrameRun {
  const l = (level in SVR_LEVELS_8 ? level : "normal") as SvrLevel,
    s = seed ?? SWERVE_V8_DEAL[l][5]![0];
  const all = input === "idle" ? [] : proofRun(l, s, 8);
  const off = input.startsWith("crash") ? Number(input.slice(5) || 20) * 60 : Infinity;
  return { seed: s, level: l, events: all.filter((e) => e.t < off) };
}
