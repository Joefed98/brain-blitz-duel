import type { SvLevel } from "../../../src/lib/arcade/swerve2";
import { SWERVE_V4_DEAL } from "../../../src/lib/duel/swerveDealV4.server";
import { swerve4OracleRun } from "../../swerve2-oracle";
import type { ActionFrameRun } from "./types";

/** `oracle` the perfect run; `idle` no input; `crash` the perfect run with the hand taken off at 20 s; `crash<n>` at n s. */
export function run(level: string, input: string, seed: number | null): ActionFrameRun {
  const s = seed ?? SWERVE_V4_DEAL[level as SvLevel][5]!;
  const all = input === "idle" ? [] : swerve4OracleRun(s, level as SvLevel).events;
  const off = input.startsWith("crash") ? Number(input.slice(5) || 20) * 60 : Infinity;
  return { seed: s, level, events: all.filter((e) => e.t < off) };
}
