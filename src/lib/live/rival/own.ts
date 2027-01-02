/**
 * This phone's own run in a ranked race, as samples: what the opponent is sent, and what the gap is measured from. The stage
 * publishes while the room asks (usePublishRival.ts). Display only: read off the state the stage holds, never written back.
 * Imports no sim and no Supabase, so a stage that publishes reaches neither.
 */
import type { RivalPlace, RivalSample } from "./rules";

const TICK_MS = 1000 / 60;
/** A hitch longer than this moves the run's clock at once; a smaller one is taken up over a second or so. */
const HITCH_MS = 400;

/** One run's samples. They are timed by the run's own ticks, so a frame that came late never makes a wobble. */
export class OwnRun {
  readonly samples: RivalSample[] = [];
  /** How long after the round's start this run's clock started (ms); null before its first tick. */
  offset: number | null = null;
  private tick = 0;
  note(place: RivalPlace, tick: number, now: number): void {
    if (tick <= this.tick) return;
    this.tick = tick;
    const run = tick * TICK_MS, late = now - run;
    this.offset = this.offset === null || Math.abs(late - this.offset) > HITCH_MS ? late : this.offset + (late - this.offset) * 0.08;
    const ms = Math.round(run + this.offset), last = this.samples[this.samples.length - 1];
    if (ms < 0 || (last && ms <= last[0])) return;
    this.samples.push([ms, ...place]);
  }
}

let run: { own: OwnRun; clock: () => number } | null = null;

/** The room wants this run; `clock` is the round's own, ms since its puzzle phase began. Returns the release. */
export function wantOwnRun(clock: () => number): { own: OwnRun; release: () => void } {
  const mine = { own: new OwnRun(), clock };
  run = mine;
  return {
    own: mine.own,
    release: () => {
      if (run === mine) run = null;
    },
  };
}
export const ownRunWanted = (): boolean => run !== null;
export const ownRunNow = (): OwnRun | null => run?.own ?? null;
export function publishOwnPlace(place: RivalPlace | null, tick: number): void {
  if (run && place) run.own.note(place, tick, run.clock());
}
