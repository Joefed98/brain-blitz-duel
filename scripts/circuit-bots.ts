/**
 * Circuit Duel's skill-band bots (circuitRev 1; docs/arcade-standard/circuit.md). Report tools only: nothing in the app
 * imports them.
 *
 * A player looks at the board, works out the route a few tiles ahead (the oracle's planner, `ctPlan`, cut to the
 * level's depth, with slack for their slower taps), and taps the first tile on it that needs turning. Each tap is a
 * gesture with its own human time (weak about 420 ms, elite about 160 ms, never under the human limits' 150 ms), so a
 * weak player can't keep up once the pulse speeds up. A slip taps the tile beside the one meant. After a burn-out the
 * player reacts to the new source before planning. A new tile on the route takes a moment's thought (a base 450 ms,
 * scaled by the level) before its first tap. Players can't know which tile will replace a used one, so their plan ends
 * at a tile that will be replaced before the pulse gets there. Overdrive (the other thumb, so it costs no tap time) is held by
 * good players and better while the next few tiles need no turning, until the Overdrive part is full; weak and average
 * players never hold it. The perfect level is the oracle (scripts/circuit-oracle.ts). On circuitRev 2 (22 Dec 2026)
 * Overdrive has no part to fill, so they go on holding it whenever the route ahead is clear.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { CIRCUIT_REV, CIRCUIT_REV_WIRE, CT_COLS, CT_INPUT_OVERDRIVE, CT_INPUT_TURN, CT_OD_MAX, CT_OPP, CT_ROWS, circuitGameFor, ctAhead, ctIndex, type CtState } from "../src/lib/arcade/circuit";
import type { Level } from "../src/lib/levels/levels";
import { driveEvents } from "./arcade-skill-bands/bot";
import { Human, HUMAN_LIMITS, type SkillLevel } from "./arcade-skill-bands/human";
import { circuitOracleEvents, ctEnterTicks, ctPlan } from "./circuit-oracle";

/** The base time (an average player's) to read a new tile on the route and work out its turns. */
const THINK_MS = 450;

interface Style {
  /** Tiles planned ahead. */
  depth: number;
  /** A tap's base time, ms (scaled by the level's timing spread). */
  tapMs: number;
  /** Tiles ahead that must need no turning before overdrive is held (0: never). */
  odClear: number;
}

const STYLE: Record<Exclude<SkillLevel, "perfect">, Style> = {
  weak: { depth: 2, tapMs: 420, odClear: 0 },
  average: { depth: 3, tapMs: 330, odClear: 0 },
  good: { depth: 4, tapMs: 260, odClear: 4 },
  great: { depth: 5, tapMs: 215, odClear: 3 },
  near: { depth: 6, tapMs: 185, odClear: 3 },
  elite: { depth: 7, tapMs: 165, odClear: 2 },
};

/** A bot's log on a seed at a game level and skill level. */
export function circuitBotEvents(seed: number, level: Level, skill: SkillLevel, rev: number = CIRCUIT_REV): ArcadeInputEvent[] {
  if (skill === "perfect") return circuitOracleEvents(seed, level).events;
  const game = circuitGameFor(level, rev);
  const human = new Human("circuit", seed * 4 + ["easy", "normal", "hard", "expert"].indexOf(level), skill, HUMAN_LIMITS);
  const st = STYLE[skill];
  const tapTicks = () => Math.max(human.moveTicks(), Math.round((st.tapMs + human.timingMs(2)) / (1000 / 60)));
  let busyUntil = 0;
  let lastSource = -1;
  let odNext = 0;
  let lastTarget = -1;
  const { events } = driveEvents<CtState>(game, (s, t) => {
    // A new source (the start, or after a burn-out): the player sees it and reacts before planning.
    if (s.src.k !== lastSource) {
      lastSource = s.src.k;
      busyUntil = Math.max(busyUntil, s.tick + human.reactTicks());
    }
    const ahead = ctAhead(s);
    const from = s.pulse ? CT_OPP[s.pulse.to]! : s.src.side;
    const current = s.pulse ? { x: s.pulse.x, y: s.pulse.y } : null;
    const slack = Math.max(0, Math.round(st.tapMs / (1000 / 60)) - 1);
    const planAt = (od: boolean) =>
      ahead ? ctPlan(s, ahead.x, ahead.y, from, { depth: st.depth, now: s.tick, enter: ctEnterTicks(s, st.depth + 2, od), slack, budget: 4000, blind: true }, current) : [];
    const firstTurn = (plan: ReturnType<typeof ctPlan>) => {
      const seen = new Set<number>(current ? [ctIndex(current.x, current.y)] : []);
      for (const step of plan) {
        const i = ctIndex(step.x, step.y);
        if (seen.has(i)) continue;
        seen.add(i);
        if (step.swap) continue;
        if (s.grid[i] !== step.mask) return step;
      }
      return null;
    };
    const plan = planAt(s.od === 1);
    const todo = firstTurn(plan);
    // Overdrive: the other thumb (no tap time), decided at most every 20 ticks on what the player sees: held while the
    // route at overdrive speed still survives their whole look-ahead and its first tiles need no turning.
    if (st.odClear > 0 && s.pulse && s.tick >= odNext) {
      const fast = s.od === 1 ? plan : planAt(true);
      const clear = fast.length >= st.depth && fast.slice(0, st.odClear).every((p) => p.swap || s.grid[ctIndex(p.x, p.y)] === p.mask);
      const want = clear && (rev >= CIRCUIT_REV_WIRE || s.odFresh < CT_OD_MAX + 2);
      if (want !== (s.od === 1)) {
        odNext = s.tick + 20;
        return { k: CT_INPUT_OVERDRIVE, a: want ? 1 : 0, b: 0, c: 0, d: 0 };
      }
    }
    if (st.odClear > 0 && !s.pulse && s.od === 1) return { k: CT_INPUT_OVERDRIVE, a: 0, b: 0, c: 0, d: 0 };
    if (s.tick < busyUntil || !todo) return null;
    // A new tile to work on: the player reads it and works out its turns first.
    const target = ctIndex(todo.x, todo.y);
    if (target !== lastTarget) {
      lastTarget = target;
      busyUntil = s.tick + human.thinkTicks(THINK_MS);
      return null;
    }
    busyUntil = s.tick + tapTicks();
    let x = todo.x;
    let y = todo.y;
    if (human.slip()) {
      // A slip: the tile beside the one meant.
      if (human.chance(0.5)) x = Math.min(CT_COLS - 1, Math.max(0, x + (human.chance(0.5) ? 1 : -1)));
      else y = Math.min(CT_ROWS - 1, Math.max(0, y + (human.chance(0.5) ? 1 : -1)));
    }
    void t;
    return { k: CT_INPUT_TURN, a: x, b: y, c: 0, d: 0 };
  }, game.init(seed));
  return events;
}
