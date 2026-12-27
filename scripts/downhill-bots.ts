/**
 * Downhill's skill-band bots (downhillRev 1; docs/arcade-standard/downhill.md), built on the shared Human
 * (scripts/arcade-skill-bands/human.ts): weak, average, good, great, near-perfect, elite and flawless.
 *
 * A player skis through the real sim as a person can:
 *  - they see only what the chase camera shows (downhillView.ts, remembered once seen; DH_SEE_ALL=1 for the whole
 *    course) and look only so far down the hill (a shorter way the weaker they are), and steer for the next gate they see on
 *    the oracle's pursuit line (scripts/downhill-oracle.ts), bent toward the gate after it only from good up;
 *  - only good players and better go for gold flags; near-perfect and elite also plan the lean with the oracle's fan of
 *    rollouts, on what they can see;
 *  - they decide only every so often (a think time), the finger lands with aim error (px off the line's mark) and the
 *    lean reaches the skis a tracking lag late; now and then they slip (a lean the wrong way for a moment);
 *  - the pole push (#724): from average up, on flat skis they swipe on the ring's next meeting by its rhythm, off it by a
 *    timing error (normal, `pushSd` ticks; the full push is ±4); a lean change that tick wins and the swipe is lost;
 *  - the tuck: near-perfect and elite tuck when their planner's rollouts say so, a tracking lag late.
 * Flawless is the oracle itself (the ceiling, no human limits).
 *
 * Script-only: floats and Math are fine here; the result is an input log the sim replays.
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { downhillBeat, downhillGameFor, DH_BEAT, DH_INPUT_ACT, DH_INPUT_LEAN, DH_LEAN_MAX, DH_PUSH, DH_TUCK, DOWNHILL_REV_V3, type DownhillState } from "../src/lib/arcade/downhill";
import type { Level } from "../src/lib/levels/levels";
import { Human, type SkillLevel } from "./arcade-skill-bands/human";
import { cameraSeen, downhillLineLean, downhillObjectives, downhillOracleRun, downhillPlan, ORACLE_LINE, type LineOpts, type Objective } from "./downhill-oracle";

interface BotShape {
  /** How far down the hill they look, px. */
  look: number;
  line: LineOpts;
  /** Plan with the oracle's rollouts (on what they see). */
  plans: boolean;
  /** A decision's base think time (an average player's), ms. */
  thinkMs: number;
  /** Aim error scale on the line's mark (px). */
  aimScale: number;
  /** The push's timing error, ticks (one standard deviation); null: never pushes. */
  pushSd: number | null;
  /** Tucks when the planner says so (planners only). */
  tucks: boolean;
}

const SHAPES: Record<Exclude<SkillLevel, "perfect">, BotShape> = {
  weak: { look: 200, line: { gold: false, bend: 0, gain: 0.8 }, plans: false, thinkMs: 260, aimScale: 2.4, pushSd: null, tucks: false },
  average: { look: 260, line: { gold: false, bend: 0, gain: 0.95 }, plans: false, thinkMs: 220, aimScale: 2, pushSd: 8, tucks: false },
  good: { look: 320, line: { gold: true, bend: 0.3, gain: 1.05 }, plans: false, thinkMs: 190, aimScale: 1.7, pushSd: 6, tucks: false },
  great: { look: 380, line: { gold: true, bend: 0.5, gain: 1.1 }, plans: false, thinkMs: 170, aimScale: 1.5, pushSd: 4.5, tucks: false },
  near: { look: 440, line: { ...ORACLE_LINE }, plans: true, thinkMs: 150, aimScale: 1.3, pushSd: 3.5, tucks: true },
  elite: { look: 480, line: { ...ORACLE_LINE }, plans: true, thinkMs: 140, aimScale: 1.2, pushSd: 2.5, tucks: true },
};

/** How much further down the hill a player looks on the long mountain (its speed over the first two stamps'). */
const LONG_LOOK = 2;

/** A bot's run: its event log (what a phone sends) and the final state. */
export function downhillBotEvents(seed: number, level: Level | null, skill: SkillLevel, human: Human = new Human("downhill", seed, skill), rev = 1): { events: ArcadeInputEvent[]; state: DownhillState } {
  if (skill === "perfect") {
    // Flawless is the oracle's proved run (the first of its move sets to score 200, as the deal proves it).
    const r = downhillOracleRun(seed, level);
    return { events: r.events, state: r.live };
  }
  const shape = SHAPES[skill];
  const game = downhillGameFor(level, rev);
  let s = game.init(seed);
  const all = downhillObjectives(s);
  // downhillRev 3 runs at about twice the speed: they look as far ahead in time as before.
  const long = rev >= DOWNHILL_REV_V3;
  const look = long ? shape.look * LONG_LOOK : shape.look;
  const memory = new Set<number>();
  const events: ArcadeInputEvent[] = [];
  let nextThink = 1 + human.reactTicks();
  /** Leans decided but not yet on the skis: [tick it lands, lean]. */
  const pending: [number, number][] = [];
  let sent = 0;
  let aimErr = 0;
  /** A tuck decided, and the tick it lands (null: none wanted). */
  let tuckAt: number | null = null;
  /** The swipe planned for the ring's next meeting: its tick and that meeting's beat. */
  let pushAt = -1;
  let pushBeat = -1;
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    if (s.tick >= nextThink) {
      const y = s.py / 256;
      const seen: Objective[] = cameraSeen(s, all, memory).filter((ob) => ob.y - y <= look);
      aimErr = human.aim(1, shape.aimScale);
      const plan = shape.plans ? downhillPlan(s, seen, shape.line, long ? [6, 20] : [4, 12], long ? 220 : 120, shape.tucks, false) : null;
      if (plan?.tuck && !s.tuck && tuckAt === null) tuckAt = t + human.lagTicks();
      if (!plan?.tuck) tuckAt = null;
      let lean = plan ? plan.lean : downhillLineLean(s, seen, shape.line, aimErr);
      if (shape.plans) lean += Math.round((aimErr * DH_LEAN_MAX) / (long ? 40 * LONG_LOOK : 40));
      if (human.slip(0.5)) lean = -Math.sign(lean || 1) * Math.round(DH_LEAN_MAX * (0.3 + 0.5 * human.u()));
      lean = Math.max(-DH_LEAN_MAX, Math.min(DH_LEAN_MAX, lean));
      pending.push([t + human.lagTicks(), lean]);
      nextThink = s.tick + human.thinkTicks(shape.thinkMs);
    }
    // The rhythm: on flat skis, one swipe planned for each meeting of the ring, off it by the player's timing error.
    if (shape.pushSd !== null && !s.tuck && s.flat > 0) {
      const { beat, off } = downhillBeat(s.flat);
      const meet = off <= 0 ? { beat, at: t - 1 - off } : { beat: beat + 1, at: t - 1 + DH_BEAT - off };
      if (meet.beat !== pushBeat && meet.at >= t) {
        pushBeat = meet.beat;
        // A swipe on tick t is graded on the flat count the skis carried into it (the state at t − 1).
        pushAt = Math.max(t, meet.at + 1 + Math.round(human.normal() * shape.pushSd));
      }
    }
    let ev: ArcadeInputEvent | null = null;
    let take: [number, number] | null = null;
    while (pending.length && pending[0]![0] <= t) take = pending.shift()!;
    if (take && (take[1] !== sent || events.length === 0)) {
      sent = take[1];
      ev = recordInput(events, { t, k: DH_INPUT_LEAN, a: take[1], b: 0, c: 0, d: 0 }, game.inputRanges);
    } else if (tuckAt !== null && t >= tuckAt && !s.tuck) {
      tuckAt = null;
      ev = recordInput(events, { t, k: DH_INPUT_ACT, a: DH_TUCK, b: 0, c: 0, d: 0 }, game.inputRanges);
    } else if (t === pushAt && !s.tuck) {
      ev = recordInput(events, { t, k: DH_INPUT_ACT, a: DH_PUSH, b: 0, c: 0, d: 0 }, game.inputRanges);
    }
    s = game.step(s, ev);
  }
  return { events, state: s };
}
