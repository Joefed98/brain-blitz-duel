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
 *    lean reaches the skis a tracking lag late; now and then they slip (a lean the wrong way for a moment).
 * Flawless is the oracle itself (the ceiling, no human limits).
 *
 * Script-only: floats and Math are fine here; the result is an input log the sim replays.
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { downhillGameFor, DH_INPUT_LEAN, DH_LEAN_MAX, type DownhillState } from "../src/lib/arcade/downhill";
import type { Level } from "../src/lib/levels/levels";
import { Human, type SkillLevel } from "./arcade-skill-bands/human";
import { cameraSeen, downhillLineLean, downhillObjectives, downhillOracleEvents, downhillPlanLean, ORACLE_LINE, type LineOpts, type Objective } from "./downhill-oracle";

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
}

const SHAPES: Record<Exclude<SkillLevel, "perfect">, BotShape> = {
  weak: { look: 200, line: { gold: false, bend: 0, gain: 0.8 }, plans: false, thinkMs: 260, aimScale: 2.4 },
  average: { look: 260, line: { gold: false, bend: 0, gain: 0.95 }, plans: false, thinkMs: 220, aimScale: 2 },
  good: { look: 320, line: { gold: true, bend: 0.3, gain: 1.05 }, plans: false, thinkMs: 190, aimScale: 1.7 },
  great: { look: 380, line: { gold: true, bend: 0.5, gain: 1.1 }, plans: false, thinkMs: 170, aimScale: 1.5 },
  near: { look: 440, line: { ...ORACLE_LINE }, plans: true, thinkMs: 150, aimScale: 1.3 },
  elite: { look: 480, line: { ...ORACLE_LINE }, plans: true, thinkMs: 140, aimScale: 1.2 },
};

/** A bot's run: its event log (what a phone sends) and the final state. */
export function downhillBotEvents(seed: number, level: Level | null, skill: SkillLevel, human: Human = new Human("downhill", seed, skill)): { events: ArcadeInputEvent[]; state: DownhillState } {
  if (skill === "perfect") return downhillOracleEvents(seed, level);
  const shape = SHAPES[skill];
  const game = downhillGameFor(level);
  let s = game.init(seed);
  const all = downhillObjectives(s);
  const memory = new Set<number>();
  const events: ArcadeInputEvent[] = [];
  let nextThink = 1 + human.reactTicks();
  /** Leans decided but not yet on the skis: [tick it lands, lean]. */
  const pending: [number, number][] = [];
  let sent = 0;
  let aimErr = 0;
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    if (s.tick >= nextThink) {
      const y = s.py / 256;
      const seen: Objective[] = cameraSeen(s, all, memory).filter((ob) => ob.y - y <= shape.look);
      aimErr = human.aim(1, shape.aimScale);
      let lean = shape.plans ? downhillPlanLean(s, seen, shape.line, [4, 12], 120) : downhillLineLean(s, seen, shape.line, aimErr);
      if (shape.plans) lean += Math.round((aimErr * DH_LEAN_MAX) / 40);
      if (human.slip(0.5)) lean = -Math.sign(lean || 1) * Math.round(DH_LEAN_MAX * (0.3 + 0.5 * human.u()));
      lean = Math.max(-DH_LEAN_MAX, Math.min(DH_LEAN_MAX, lean));
      pending.push([t + human.lagTicks(), lean]);
      nextThink = s.tick + human.thinkTicks(shape.thinkMs);
    }
    let ev: ArcadeInputEvent | null = null;
    let take: [number, number] | null = null;
    while (pending.length && pending[0]![0] <= t) take = pending.shift()!;
    if (take && (take[1] !== sent || events.length === 0)) {
      sent = take[1];
      ev = recordInput(events, { t, k: DH_INPUT_LEAN, a: take[1], b: 0, c: 0, d: 0 }, game.inputRanges);
    }
    s = game.step(s, ev);
  }
  return { events, state: s };
}
