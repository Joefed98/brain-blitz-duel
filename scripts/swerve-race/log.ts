/** A race's thumbs as a short string (for the proof runs' fixture), and as the answer a phone sends. */
import {
  svrCheckpoint,
  svrInit,
  svrScore,
  svrStep,
  SVR_CHECKPOINT_INTERVAL,
  SVR_RUN_TICKS,
} from "../../src/lib/arcade/swerveRace";
import type { SvrLevel, SvrRev } from "../../src/lib/arcade/swerveRaceCourse";
import { encodeSwerveRaceRun } from "../../src/lib/duel/swerveRace";
import type { Ev } from "./pilot";

const D = 36;
export const packRun = (ev: readonly Ev[]): string => {
  let t = 0;
  return ev
    .map((e) => {
      const o = `${(e.t - t).toString(D)}.${(e.a + 32).toString(D)}.${(e.b + 32).toString(D)}.${e.c.toString(D)}`;
      t = e.t;
      return o;
    })
    .join(",");
};
export const unpackRun = (raw: string): Ev[] => {
  let t = 0;
  return raw
    .split(",")
    .filter(Boolean)
    .map((r) => {
      const [d, a, b, c] = r.split(".").map((q) => parseInt(q, D)) as [
        number,
        number,
        number,
        number,
      ];
      t += d;
      return { t, k: 1, a: a - 32, b: b - 32, c, d: 0 };
    });
};

/** Flies a log and writes the answer the stage would send, checkpoints and all. */
export function raceAnswer(
  seed: number,
  level: SvrLevel,
  best: number,
  events: readonly Ev[],
  rev: SvrRev = 7,
): string {
  const s = svrInit(seed, level, best, rev),
    checkpoints: ReturnType<typeof svrCheckpoint>[] = [];
  let i = 0;
  while (!s.done && s.tick < SVR_RUN_TICKS) {
    const e = events[i]?.t === s.tick + 1 ? events[i++]! : null;
    svrStep(s, e);
    if (s.tick % SVR_CHECKPOINT_INTERVAL === 0) checkpoints.push(svrCheckpoint(s));
  }
  return encodeSwerveRaceRun({
    seed,
    claimedScore: svrScore(s),
    events: events.slice(0, i),
    endTick: s.tick,
    checkpoints,
  } as never);
}
