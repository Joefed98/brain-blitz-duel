/**
 * Grappler's run summary for the answer reveal on swingRev 24, the race through the forest (display only): the stored run replayed once
 * through the server's own replay, as the picture of the course in equal parts with where he fell in the river and where the
 * pterodactyl caught him. Older stamps: swingRunTrace.ts.
 */
import { grCourse } from "@/lib/arcade/grapplerCourse";
import { grShare, type GrState } from "@/lib/arcade/grapplerRace";
import { grLevelOf } from "@/lib/arcade/grapplerLevels";
import { replayGrapplerRun } from "./grapplerRace";
import type { SwingRunTrace } from "./swingRunTrace";

const PARTS = 24;
export type GrapplerRunTrace = Omit<SwingRunTrace, "result"> & { forest: NonNullable<SwingRunTrace["forest"]> };

export function traceGrapplerRun(seed: number, answer: string, level?: unknown, best?: number | null): GrapplerRunTrace {
  const finish = grCourse(seed, grLevelOf(level)).finish, at = (x: number): number => Math.max(0, Math.min(PARTS - 1, Math.trunc((PARTS * x) / finish)));
  const falls = new Array<number>(PARTS).fill(0), caught = new Array<number>(PARTS).fill(0);
  let fell = 0, birds = 0;
  const s: GrState = replayGrapplerRun(seed, answer, level, best, (q) => {
    if (q.falls > fell) falls[at(q.x)]!++;
    if (q.birds > birds) caught[at(q.x)]!++;
    [fell, birds] = [q.falls, q.birds];
  }).state;
  const won = s.done > 0, done = won ? PARTS : at(s.far);
  return {
    stretches: Array.from({ length: PARTS }, (_, k) => ({ swinging: true, state: k < done ? "cleared" : k === done ? "current" : "ahead", falls: falls[k]!, caught: caught[k]!, gates: [] })),
    cleared: done, total: PARTS, percent: grShare(s), underPar: 0, gates: 0, gateTotal: 0, falls: s.falls, caught: s.birds, bestStreak: 0, finished: won,
    forest: { high: s.high, overs: s.overs },
  };
}
