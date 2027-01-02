/** A run's thumb as a short string (for the proof runs' fixture), and as the answer a phone sends. */
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import type { GrLevel } from "../../src/lib/arcade/grapplerLevels";
import { GR_CHECKPOINT_INTERVAL, GR_INPUT_KIND, GR_RUN_TICKS, grCheckpoint, grInit, grScore, grStep, type GrState } from "../../src/lib/arcade/grapplerRace";
import { encodeGrapplerRun } from "../../src/lib/duel/grapplerRace";

const D = 36;
export const packRun = (ev: readonly ArcadeInputEvent[]): string => {
  let t = 0;
  return ev
    .map((e) => {
      const o = `${(e.t - t).toString(D)}.${(e.a * 4 + e.c).toString(D)}.${(e.b + 8).toString(D)}`;
      t = e.t;
      return o;
    })
    .join(",");
};
export const unpackRun = (raw: string): ArcadeInputEvent[] => {
  let t = 0;
  return raw
    .split(",")
    .filter(Boolean)
    .map((r) => {
      const [d, ac, b] = r.split(".").map((q) => parseInt(q, D)) as [number, number, number];
      t += d;
      return { t, k: GR_INPUT_KIND, a: ac >> 2, b: b - 8, c: ac & 3, d: 0 };
    });
};
/** Plays a log and writes the answer the stage would send, checkpoints and all. `each`: every tick's state. */
export function runAnswer(seed: number, level: GrLevel, best: number, events: readonly ArcadeInputEvent[], each?: (s: GrState) => void): string {
  const s = grInit(seed, level, best), checkpoints: ReturnType<typeof grCheckpoint>[] = [];
  let i = 0;
  while (!s.done && s.tick < GR_RUN_TICKS) {
    grStep(s, events[i]?.t === s.tick + 1 ? events[i++]! : null);
    each?.(s);
    if (s.tick % GR_CHECKPOINT_INTERVAL === 0) checkpoints.push(grCheckpoint(s));
  }
  return encodeGrapplerRun({ seed, claimedScore: grScore(s), events: events.slice(0, i), endTick: s.tick, checkpoints } as never);
}
