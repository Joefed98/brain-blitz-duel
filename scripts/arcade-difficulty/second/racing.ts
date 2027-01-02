/**
 * Apex's second pair of hands (2 Jan 2027), written apart from the first: no speed profile and no shared controller. The driver
 * looks up the road for the next bend, brakes by eye once the speed he wants there is only just still to be had, and steers at a
 * point on the road ahead of him. Strengths differ in the speed they dare, when they brake, and how steady the thumb is.
 */
import { inputAt, recordInput, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { racingAltOf, racingBalanceSpeed, racingCleanX, racingAltBand, racingAltMouth, racingGoTick, racingPushReady, racingSegAt, racingTrackOf, RACING_BRAKE, RACING_INPUT_PUSH, RACING_INPUT_STICK, RACING_LAP_SEGS, RACING_RUN_TICKS, RACING_SEG, RACING_STEER_K, RACING_STICK_MAX, RACING_VMAX, type RacingState } from "../../../src/lib/arcade/racing";
import { racingV2StickFor } from "../../racing-oracle";
import { gameOf, play } from "../bands";
import { personFor, type Player, type Strength } from "../lib";

const HANDS: Record<Strength, { dare: number; wobble: number; brake: number; late: number; every: number; thumb: number; gain: number; lane: boolean; push: boolean }> = {
  beginner: { dare: 0.68, wobble: 0.16, brake: 0.5, late: 14, every: 12, thumb: 14, gain: 0.05, lane: false, push: false },
  good: { dare: 0.82, wobble: 0.08, brake: 0.75, late: 6, every: 7, thumb: 7, gain: 0.08, lane: false, push: true },
  master: { dare: 0.93, wobble: 0.03, brake: 0.92, late: 1, every: 4, thumb: 2, gain: 0.13, lane: true, push: true },
};

export const player: Player = (p, strength) => {
  const game = gameOf(p), h = HANDS[strength], human = personFor("racing-second", p.seed, strength);
  let s = game.init(p.seed) as RacingState;
  const track = racingTrackOf(s), alt = racingAltOf(s), events: ArcadeInputEvent[] = [];
  // How bold he feels at each bend, settled as he comes up to it (one word a segment of the race, steady through a bend).
  const mood = new Map<number, number>();
  const daring = (seg: number): number => {
    let from = seg;
    while (from > 0 && Math.sign(track.curve[(from - 1) % RACING_LAP_SEGS]!) === Math.sign(track.curve[seg % RACING_LAP_SEGS]!) && seg - from < 70) from--;
    if (!mood.has(from)) mood.set(from, Math.max(0.4, Math.min(1.08, h.dare * (1 + h.wobble * human.normal()))));
    return mood.get(from)!;
  };
  const line = (): number => {
    if (!h.lane || !alt) return 0;
    const seg = racingSegAt(s.s), near = racingCleanX(s) - 8000, mid = racingAltBand(s).centre, mouth = racingAltMouth(s);
    if (seg < alt.from - 30 || seg >= alt.to + 20) return 0;
    if (seg < alt.from + 4) return alt.side * near * Math.min(1, (seg - alt.from + 30) / 22);
    if (seg < alt.to - mouth) return alt.side * (near + (mid - near) * Math.min(1, (seg - alt.from) / (mouth * 0.7)));
    return alt.side * Math.max(0, mid - ((mid - near + 14000) * Math.min(1, (seg - alt.to + mouth) / (mouth * 0.75))));
  };
  let next = racingGoTick(s.rev) + human.reactTicks(), held = "", pushAt = 0;
  while (!game.isOver(s) && s.tick < game.runTicks) {
    const t = s.tick + 1;
    if (h.push && !s.pushAt && racingPushReady(s) && s.pedal > 0) pushAt ||= t + 20 + human.reactTicks();
    if (pushAt && (!racingPushReady(s) || s.pedal <= 0)) pushAt = 0;
    if (pushAt && t >= pushAt && !s.pushAt) recordInput(events, { t, k: RACING_INPUT_PUSH, a: 1, b: 0, c: 0, d: 0 }, game.inputRanges);
    else if (t >= next) {
      next = t + Math.max(1, h.every + human.int(-1, 1));
      const at = Math.floor(s.s / RACING_SEG), bite = RACING_BRAKE * h.brake;
      let pedal = 100;
      // Each bend in sight: can the speed wanted there still be had from here, his lateness allowed for?
      for (let k = 0; k < 110 && pedal > -100; k++) {
        const want = racingBalanceSpeed(track.curve[(at + k) % RACING_LAP_SEGS]!) * daring(at + k);
        const room = Math.max(0, k * RACING_SEG - s.v * (h.every / 2 + 2));
        const over = s.v * s.v - want * want - 2 * bite * room;
        if (over > 0) pedal = Math.min(pedal, s.v > want * 1.02 || room > 0 ? -Math.round(100 * h.brake * Math.min(1, 0.25 + over / (s.v * 400 + 1))) : 10);
        else if (k < 4 && s.v > want * 0.97) pedal = Math.min(pedal, 25);
      }
      // Steering: what the bend pushes, and back towards the line.
      const seen = Math.max(200, s.v), bend = track.curve[racingSegAt(s.s + s.v * (h.every / 2))]!;
      const hold = bend ? (Math.sign(bend) * RACING_STICK_MAX * s.v) / racingBalanceSpeed(bend) : 0;
      const back = ((line() - s.x) * h.gain * RACING_STICK_MAX * RACING_VMAX) / (RACING_STEER_K * seen);
      const stick = racingV2StickFor(Math.max(-100, Math.min(100, Math.round(hold + back)))) + h.thumb * 0.5 * human.normal();
      const a = Math.max(-100, Math.min(100, Math.round(stick / 4) * 4)), b = Math.round(pedal / 5) * 5;
      if (`${a},${b}` !== held) recordInput(events, { t, k: RACING_INPUT_STICK, a, b, c: 0, d: 0 }, game.inputRanges);
      held = `${a},${b}`;
    }
    s = game.step(s, inputAt(events, t)) as RacingState;
  }
  return play(p, { events }, (e) => (e.finishTick ? (racingGoTick(e.rev) + RACING_RUN_TICKS - e.finishTick) / 60 : null));
};
