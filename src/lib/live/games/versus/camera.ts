/** What a phone draws of a live match for two: itself at this very moment, the rival as far as their doings are known. Pure but for its easing. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { FieldLag, type FieldPhone } from "../../field/phone";
import type { Look, VersusSpec } from "./spec";

export interface VersusView<S> extends Look<S> {
  /** Seconds left, seconds into extra time, and the count before it starts or resumes. */
  seconds: number;
  extra: number;
  count: number;
  /** The settled game, this player's view. */
  settled: S;
}

export class VersusCamera<S extends { tick: number }> {
  private readonly lag: FieldLag<S>;
  private shown = 0;
  constructor(private readonly phone: FieldPhone<S>, private readonly spec: VersusSpec<S>) {
    this.lag = new FieldLag(phone);
  }
  view(now: number, still = false): VersusView<S> | null {
    const { phone, spec } = this;
    if (!phone.settled) return null;
    const frames = phone.frames(now);
    const turn = (s: S): S => (phone.seat === 1 ? spec.turn(s) : s);
    const time = phone.time(now);
    // Never backwards, however the news comes in.
    this.shown = Math.max(Math.min(this.shown, time), time - this.lag.lag(now));
    const first = frames[0]!.tick;
    const last = frames[frames.length - 1]!;
    const back = Math.max(0, this.shown);
    const over = phone.phase === "done";
    const known = over ? last : frames[Math.min(frames.length - 1, Math.max(0, Math.ceil(back) - first))]!;
    const me = Math.max(0, phone.seat);
    const points = phone.done?.result?.points ?? phone.game.standing(phone.settled).points;
    const past = Math.max(0, time) / TICKS_PER_SECOND - spec.seconds;
    return {
      now: turn(last), known: turn(known), settled: turn(phone.settled), time, knownTime: over ? last.tick : back, points: [points[me]!, points[1 - me]!],
      waiting: false, over, away: phone.known[1 - me] === -1, still, replay: false,
      seconds: Math.max(0, Math.ceil(-past)), extra: phone.setup.decider ? Math.max(0, Math.ceil(past)) : 0, count: Math.max(0, Math.ceil(phone.startsIn(now) / 1000)),
    };
  }
}
