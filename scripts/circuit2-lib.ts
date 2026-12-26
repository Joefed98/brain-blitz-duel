/**
 * Circuit Duel's script helpers for circuitRev 2 (22 Dec 2026; docs/arcade-standard/circuit.md): a log played and replayed
 * on that stamp, and the paced player that proves its deals. circuitRev 1's oracle turns a tile every tick; this one keeps
 * to what two thumbs can do:
 *
 *  - one thumb turns tiles, never two turns closer than PACED.tapTicks (150 ms, the human limits' fastest tap);
 *  - the other holds or lets go of OVERDRIVE, never two changes closer than PACED.odTicks (a third of a second);
 *  - it plans PACED.depth tiles ahead and never uses a tile it hasn't seen: a route ends at a tile that will have been
 *    replaced (the planner's `blind`).
 *
 *   bun scripts/circuit2-lib.ts [--level=normal] [--count=20]     # the paced player on the level's deal
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  CIRCUIT_REV_WIRE, CT_CHECKPOINT_INTERVAL, CT_INPUT_OVERDRIVE, CT_INPUT_TURN, CT_OPP, circuitGameFor, ctAhead, ctCheckpoint, ctIndex, ctOnBoard, type CtState,
} from "../src/lib/arcade/circuit";
import { encodeCircuitRun, replayCircuitRun, type CircuitResult } from "../src/lib/duel/circuit";
import { CIRCUIT_DEALS } from "../src/lib/duel/circuitDeal.server";
import type { Level } from "../src/lib/levels/levels";
import { ctEnterTicks, ctPlan, type CtPlanStep } from "./circuit-oracle";

export interface CircuitRun2 {
  raw: string;
  live: CtState;
  liveScore: number;
  result: CircuitResult;
}

/** Plays a log on circuitRev 2 as the phone does, encodes it and replays it on the server path. */
export function circuitRun2(seed: number, events: readonly ArcadeInputEvent[], level: Level = "normal"): CircuitRun2 {
  const game = circuitGameFor(level, CIRCUIT_REV_WIRE);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % CT_CHECKPOINT_INTERVAL === 0) checkpoints.push(ctCheckpoint(s));
  }
  const raw = encodeCircuitRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints });
  return { raw, live: s, liveScore: game.score(s), result: replayCircuitRun(seed, raw, level, undefined, CIRCUIT_REV_WIRE) };
}

export const PACED = { tapTicks: 9, odTicks: 20, depth: 8, budget: 6_000 } as const;

/** Whether a route runs its whole depth and stays on the board after it. */
function whole(plan: readonly CtPlanStep[], depth: number): boolean {
  return plan.length >= depth;
}

/** The paced player's log on a seed: `depth` tiles ahead, OVERDRIVE whenever the route still holds at that speed. */
export function pacedEvents(seed: number, level: Level = "normal", depth: number = PACED.depth, budget: number = PACED.budget): ArcadeInputEvent[] {
  const game = circuitGameFor(level, CIRCUIT_REV_WIRE);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  let tapAt = -1_000;
  let odAt = -1_000;
  let plan: CtPlanStep[] = [];
  let key = "";
  const planAt = (od: boolean) => {
    const ahead = ctAhead(s);
    if (!ahead) return [];
    const from = s.pulse ? CT_OPP[s.pulse.to]! : s.src.side;
    // Ticks until the thumb is free again count against the first turn.
    const now = Math.max(s.tick, tapAt + PACED.tapTicks - 1);
    return ctPlan(s, ahead.x, ahead.y, from, { depth, now, enter: ctEnterTicks(s, depth + 2, od), slack: PACED.tapTicks - 1, budget, blind: true }, s.pulse ? { x: s.pulse.x, y: s.pulse.y } : null);
  };
  const firstTurn = (): CtPlanStep | null => {
    const seen = new Set<number>(s.pulse ? [ctIndex(s.pulse.x, s.pulse.y)] : []);
    for (const step of plan) {
      const i = ctIndex(step.x, step.y);
      if (seen.has(i)) continue;
      seen.add(i);
      if (!step.swap && s.grid[i] !== step.mask) return step;
    }
    return null;
  };
  while (!game.isOver(s)) {
    let ev: ArcadeInputEvent | null = null;
    const t = s.tick + 1;
    // Look again when the pulse moves on, a new tile is laid or the source changes (never twice on one picture).
    const seen = `${s.pulse ? ctIndex(s.pulse.x, s.pulse.y) : -1}/${s.fresh + s.loops}/${s.gen.reduce((a, b) => a + b, 0)}/${s.src.k}`;
    if (seen !== key) {
      key = seen;
      const fast = planAt(true);
      const want = s.pulse !== null && whole(fast, Math.min(depth, 6));
      plan = want ? fast : planAt(false);
      if (want !== (s.od === 1)) {
        if (t - odAt >= PACED.odTicks) {
          ev = { t, k: CT_INPUT_OVERDRIVE, a: want ? 1 : 0, b: 0, c: 0, d: 0 };
          odAt = t;
        } else {
          plan = planAt(s.od === 1);
          key = "";
        }
      }
    }
    if (!ev && t - tapAt >= PACED.tapTicks) {
      const todo = firstTurn();
      if (todo && ctOnBoard(todo.x, todo.y)) {
        ev = { t, k: CT_INPUT_TURN, a: todo.x, b: todo.y, c: 0, d: 0 };
        tapAt = t;
      }
    }
    s = game.step(s, ev ? recordInput(events, ev, game.inputRanges) : null);
  }
  return events;
}

export const pacedRun = (seed: number, level: Level = "normal", depth?: number, budget?: number) => circuitRun2(seed, pacedEvents(seed, level, depth, budget), level);

if (import.meta.main) {
  const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const levels = (arg("level")?.split(",") ?? ["easy", "normal", "hard", "expert"]) as Level[];
  const count = Number(arg("count") ?? 20);
  for (const level of levels) {
    const t0 = Date.now();
    const rows = CIRCUIT_DEALS[level].slice(0, count).map((seed) => pacedRun(seed, level).result);
    const short = rows.filter((r) => r.score < 200);
    console.log(`${level}: ${rows.length - short.length} of ${rows.length} at 200 · ${Date.now() - t0} ms · short: ${short.map((r) => `${r.score} (fresh ${r.fresh}, best ${r.best}, burns ${r.burns})`).join("; ")}`);
  }
}
