/**
 * What a phone draws of The Storm live: this player's arena at this very moment, and the other player as of the last moment their
 * inputs are known (`FieldLag`), so nothing of theirs is drawn and then taken back. What lands on this player was sent three seconds
 * before, so the other phone's line never moves it. Floats are fine here: this only looks at the game.
 */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { stormPartsSum, STORM_RUN_TICKS, STORM_THREE_TICKS } from "@/lib/arcade/storm";
import { FieldLag, type FieldPhone } from "../../field/phone";
import { seatIn, type StormLiveState, type StormSeat } from "./game";

export interface StormLiveView {
  mine: StormSeat;
  /** As drawn: the place is between two ticks'. */
  theirs: StormSeat;
  /** The ticks the two are drawn at. */
  tick: number;
  theirTick: number;
  points: readonly [number, number];
  seconds: number;
  count: number;
  behindMs: number;
}

/** A seat between two ticks: its spark part of the way, unless it was put somewhere else (the shared return). */
export function between(a: StormSeat, b: StormSeat, share: number): StormSeat {
  if (share <= 0 || Math.abs(b.run.px - a.run.px) + Math.abs(b.run.py - a.run.py) > 40 * 256) return a;
  return { ...a, run: { ...a.run, px: a.run.px + (b.run.px - a.run.px) * share, py: a.run.py + (b.run.py - a.run.py) * share } };
}
/** The fastest the other spark is drawn, px a tick: twice its own speed. */
export const HURRY = 26;
/** Seconds until the next storm, for someone out of this one. */
export const backIn = (tick: number): number => Math.ceil((STORM_THREE_TICKS - (tick % STORM_THREE_TICKS)) / TICKS_PER_SECOND);

export class StormLiveCamera {
  private readonly lag: FieldLag<StormLiveState>;
  /** Where the other spark was last drawn, 1/256 px. */
  private was: { now: number; storm: number; x: number; y: number } | null = null;
  constructor(private readonly phone: FieldPhone<StormLiveState>) {
    this.lag = new FieldLag(phone);
  }

  view(now: number): StormLiveView | null {
    const { phone } = this;
    if (!phone.settled) return null;
    const over = phone.phase === "done";
    const frames = over ? [phone.settled] : phone.frames(now);
    const last = frames[frames.length - 1]!;
    const time = phone.time(now);
    const lag = this.lag.lag(now);
    const me = phone.seat === 1 ? 1 : 0;
    const back = over ? last.tick : Math.max(0, time - lag);
    let j = frames.length - 1;
    while (j > 0 && frames[j]!.tick > back) j--;
    const [p, q] = [frames[j]!, frames[Math.min(frames.length - 1, j + 1)]!];
    const other = me ? 0 : 1;
    let theirs = between(p.seats[other], q.seats[other], Math.min(1, Math.max(0, back - p.tick)));
    // After late news the other spark hurries to its place; it is never simply there.
    const { was } = this;
    const storm = Math.floor(p.tick / STORM_THREE_TICKS);
    if (seatIn(theirs) && was && was.storm === storm && now >= was.now) {
      const [dx, dy] = [theirs.run.px - was.x, theirs.run.py - was.y];
      const far = Math.hypot(dx, dy);
      const most = (HURRY * 256 * Math.max(1, now - was.now) * TICKS_PER_SECOND) / 1000;
      if (far > most) theirs = { ...theirs, run: { ...theirs.run, px: was.x + (dx * most) / far, py: was.y + (dy * most) / far } };
    }
    this.was = seatIn(theirs) ? { now, storm, x: theirs.run.px, y: theirs.run.py } : null;
    const mine = last.seats[me];
    const stored = phone.done?.result?.points;
    return {
      mine, theirs, tick: last.tick, theirTick: p.tick,
      points: stored ? [stored[me]!, stored[other]!] : [stormPartsSum(mine.run), stormPartsSum(theirs.run)],
      seconds: Math.max(0, Math.ceil((STORM_RUN_TICKS - Math.max(0, time)) / TICKS_PER_SECOND)),
      count: Math.max(0, Math.ceil(phone.startsIn(now) / 1000)), behindMs: (lag * 1000) / TICKS_PER_SECOND,
    };
  }
}
