/**
 * The Storm's skill-band bots (stormRev 1; docs/arcade-standard/storm.md), built on the shared Human
 * (scripts/arcade-skill-bands/human.ts): weak, average, good, great, near-perfect, elite and flawless.
 *
 * A player plays through the real sim with the oracle's planner (scripts/storm-oracle.ts) but only as a person can:
 *  - they see a threat (or a gold cell) only once its warning is on screen and they have reacted to it (a reaction time
 *    drawn per threat, lapses included);
 *  - they replan only every so often (a think time a decision), look a shorter way ahead the weaker they are, and the
 *    weaker levels judge fewer directions;
 *  - the finger lands with aim error and its target reaches the spark a tracking lag late;
 *  - they slip now and then (a wrong direction), and only great players and better go looking for close calls.
 * Flawless is the oracle itself (the ceiling, no human limits).
 *
 * Script-only: floats and Math are fine here; the result is an input log the sim replays.
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { stormClampTarget, stormGameFor, stormIsOut, STORM_INPUT_TARGET, STORM_REV, stormThree, type StormRev, type StormState, type StormThreat } from "../src/lib/arcade/storm";
import type { Level } from "../src/lib/levels/levels";
import { Human, type SkillLevel } from "./arcade-skill-bands/human";
import { ORACLE_OPTS, stormOracleEvents, stormPlanTarget, stormThreeEvents, type PlanOpts } from "./storm-oracle";

interface BotShape {
  horizon: number;
  dirs: number;
  radii: readonly number[];
  grazes: boolean;
  /** A decision's base think time (an average player's), ms. */
  thinkMs: number;
  /** Aim error scale on the target (a drag lands less exactly than a tap). */
  aimScale: number;
}

const SHAPES: Record<Exclude<SkillLevel, "perfect">, BotShape> = {
  weak: { horizon: 24, dirs: 6, radii: [30, 80, 160], grazes: false, thinkMs: 260, aimScale: 2.2 },
  average: { horizon: 30, dirs: 8, radii: [24, 60, 120, 200], grazes: false, thinkMs: 220, aimScale: 2 },
  good: { horizon: 36, dirs: 8, radii: [20, 50, 90, 150, 220], grazes: false, thinkMs: 190, aimScale: 1.8 },
  great: { horizon: 42, dirs: 10, radii: [16, 40, 70, 110, 170, 240], grazes: true, thinkMs: 170, aimScale: 1.6 },
  near: { horizon: 48, dirs: 12, radii: [14, 30, 52, 80, 120, 170, 240], grazes: true, thinkMs: 150, aimScale: 1.5 },
  elite: { horizon: 50, dirs: 12, radii: [14, 30, 52, 80, 120, 170, 240], grazes: true, thinkMs: 140, aimScale: 1.4 },
};

/** A bot's run: its event log (what a phone sends) and the final state. */
export function stormBotEvents(
  seed: number,
  level: Level | null,
  skill: SkillLevel,
  human: Human = new Human("storm", seed, skill),
  /** `grazes: false` plays a level that would seek close calls without seeking them (the bands tool's --no-close). */
  override: { grazes?: boolean; cells?: boolean } = {},
  /** The rules played. stormRev 3's players also notice a gold cell only after reacting to it, and seek no close call. */
  rev: StormRev = STORM_REV,
): { events: ArcadeInputEvent[]; state: StormState } {
  const three = stormThree(rev);
  if (skill === "perfect") return three ? stormThreeEvents(seed, level, rev) : stormOracleEvents(seed, level, undefined, undefined, rev);
  const shape = SHAPES[skill];
  const game = stormGameFor(level, rev);
  let s = game.init(seed);
  // When each threat becomes known to the player: its warning shows (t0), then a reaction.
  const seenAt = s.plan.threats.map((th) => th.t0 + human.reactTicks());
  /** The moment they are looking at: a plan made for where the finger's lag leaves the spark still sees no more than this. */
  let now = 0;
  // (The stamps before the three storms keep the players their checks were written with.)
  const ahead = three && skill !== "weak" && skill !== "average";
  const opts: PlanOpts = {
    ...ORACLE_OPTS,
    horizon: shape.horizon,
    dirs: shape.dirs,
    radii: shape.radii,
    grazes: override.grazes ?? (shape.grazes && !three),
    cells: override.cells ?? true,
    safe: skill === "great" || skill === "near" || skill === "elite" ? 2 : 4,
    sees: (_th: StormThreat, i: number, tick: number) => (three ? now : tick) >= seenAt[i]!,
  };
  if (three) {
    const cellAt = s.plan.cells.map((c) => c.t0 + human.reactTicks());
    opts.seesCell = (i) => now >= cellAt[i]!;
  }
  const events: ArcadeInputEvent[] = [];
  let nextThink = 1 + human.reactTicks();
  /** Targets decided but not yet under the finger: [tick it lands, x, y]. */
  const pending: [number, number, number][] = [];
  let sent = `${s.tx},${s.ty}`;
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    if (stormIsOut(s)) {
      // Out until the next storm: hands off, then a fresh look at it.
      pending.length = 0;
      nextThink = s.tick + 1 + human.reactTicks();
      sent = "";
      s = game.step(s, null);
      continue;
    }
    if (s.tick >= nextThink) {
      now = s.tick;
      const lag = human.lagTicks();
      // From good up they steer from where the finger's lag leaves the spark, with the moves already on their way.
      let from = s;
      if (ahead)
        for (let k = 0; k < lag && !game.isOver(from); k++) {
          const due = pending.filter((q) => q[0] === from.tick + 1).at(-1);
          const next = game.step(from, due ? { t: from.tick + 1, k: STORM_INPUT_TARGET, a: due[1], b: due[2], c: 0, d: 0 } : null);
          if (stormIsOut(next) || next.hits > s.hits) break;
          from = next;
        }
      let p = stormPlanTarget(from, opts);
      if (human.slip(0.5)) {
        // A slip: a wrong direction for a moment.
        const a = human.u() * Math.PI * 2;
        p = { ...stormClampTarget((s.px >> 8) + Math.cos(a) * 80, (s.py >> 8) + Math.sin(a) * 80), touch: p.touch };
      }
      const aimed = stormClampTarget(Math.round(p.x + human.aim(1, shape.aimScale)), Math.round(p.y + human.aim(1, shape.aimScale)));
      pending.push([t + lag, aimed.x, aimed.y]);
      nextThink = s.tick + human.thinkTicks(shape.thinkMs);
    }
    let ev: ArcadeInputEvent | null = null;
    let take: [number, number, number] | null = null;
    while (pending.length && pending[0]![0] <= t) take = pending.shift()!;
    if (take && `${take[1]},${take[2]}` !== sent) {
      sent = `${take[1]},${take[2]}`;
      ev = recordInput(events, { t, k: STORM_INPUT_TARGET, a: take[1], b: take[2], c: 0, d: 0 }, game.inputRanges);
    }
    s = game.step(s, ev);
  }
  return { events, state: s };
}
