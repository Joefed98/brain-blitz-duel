import { PLAYERS, race } from "../../vertigo-roll-players";
import type { VgLevel } from "../../../src/lib/arcade/vertigo";
import { VERTIGO_REV_LEVELS, vrCourseOf, VR_U } from "../../../src/lib/arcade/vertigoRoll";
import { vertigoRollProof } from "../../vertigo-roll-line";
import type { ActionFrameRun } from "./types";

/** `best`, `master`, `good` or `beginner`: that computer player's run on the seed (`master3d`: in the 3D view; `proof`: the log stored with a dealt course). It prints where each section begins, by the clock. */
export function run(level: string, input: string, seed: number | null): ActionFrameRun {
  const solid = input.endsWith("3d"), who = PLAYERS[input.startsWith("proof") ? "best" : input === "oracle" ? "master" : input.replace(/3d$/, "")];
  if (!who) throw new Error(`vertigo: no input ${input}`);
  const s0 = seed ?? 8192 * 40, marks: string[] = [];
  let sec = -1, under = false, falls = 0;
  const proof = input.startsWith("proof") ? vertigoRollProof(s0, level, VERTIGO_REV_LEVELS) : null;
  if (proof) return { seed: s0, level, events: proof.events, data: { solid, rev: VERTIGO_REV_LEVELS } };
  const r = race(s0, level as VgLevel, who, 1, (s) => {
    const c = vrCourseOf(s), p = c.pieces[s.pi]!;
    if (p.sec !== sec) { sec = p.sec; marks.push(`${s.tick} ${c.sections[sec]!.kind}`); }
    const g = 4 * p.hw + 2 * Math.PI * 0.4 * VR_U, m = Math.abs(s.u - g * Math.round(s.u / g)), now = p.kind === 2 && m > p.hw + 0.63 * VR_U;
    if (now !== under) { under = now; marks.push(`${s.tick} ${now ? "under" : "top"}`); }
    if (s.falls > falls) { falls = s.falls; marks.push(`${s.tick} fall`); }
  }, VERTIGO_REV_LEVELS);
  console.log(`vertigo ${level} ${input} ${s0}: end ${r.s.ended} at ${r.s.tick}\n  ${marks.join(", ")}`);
  return { seed: s0, level, events: r.events, data: { solid, rev: VERTIGO_REV_LEVELS } };
}
