/** A sprint's finger as a short string (for the proof runs' fixture), and as the answer a phone sends. */
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { FR_CHECKPOINT_INTERVAL, FR_INPUT_KIND, FR_RUN_TICKS, frCheckpoint, frInit, frScore, frStep, type FrCheckpoint } from "../../src/lib/arcade/flipRace";
import type { FrLevel } from "../../src/lib/arcade/flipRaceCourse";
import { encodeFlipRaceRun } from "../../src/lib/duel/flipRace";

type Ev = ArcadeInputEvent;
/** Ticks since the last touch in base 36, then the surface (0 to 5 down, 6 to b up). */
export const packRun = (ev: readonly Ev[]): string => {
  let t = 0;
  return ev
    .map((e) => {
      const o = `${(e.t - t).toString(36)}${(e.a + (e.b ? 0 : 6)).toString(12)}`;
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
      const q = parseInt(r.at(-1)!, 12);
      t += parseInt(r.slice(0, -1), 36);
      return { t, k: FR_INPUT_KIND, a: q % 6, b: q < 6 ? 1 : 0, c: 0, d: 0 };
    });
};
/** The same run in the same cave in a mirror (the seed's last bit turned). */
export const mirrorRun = (ev: readonly Ev[]): Ev[] => ev.map((e) => ({ ...e, a: 5 - e.a }));

/** Runs a log and writes the answer the stage would send, checkpoints and all. */
export function raceAnswer(seed: number, level: FrLevel, best: number, events: readonly Ev[]): string {
  const s = frInit(seed, level, best),
    checkpoints: FrCheckpoint[] = [];
  let i = 0;
  while (!s.done && s.tick < FR_RUN_TICKS) {
    frStep(s, events[i]?.t === s.tick + 1 ? events[i++]! : null);
    if (s.tick % FR_CHECKPOINT_INTERVAL === 0) checkpoints.push(frCheckpoint(s));
  }
  return encodeFlipRaceRun({ seed, claimedScore: frScore(s), events: events.slice(0, i), endTick: s.tick, checkpoints } as never);
}
