/**
 * Circuit Duel's oracle (circuitRev 1; docs/arcade-standard/circuit.md): a player who sees the whole state and plans
 * the route ahead. Its inputs are legal phone inputs: at most one event a tick, each in the declared ranges (k1 turn a
 * tile, k2 overdrive), recorded on the tick the sim applies it, exactly as the stage records them.
 *
 * The plan: from the tile the pulse heads into (or the waiting source), a depth-first search over every way each tile
 * can be turned to take the pulse (a straight or a cross runs straight on, a corner turns left or right), never off the
 * board or into a tile it can't enter, preferring fresh tiles, then fewer turns. A route is only kept when its turns fit:
 * the turns for its first i tiles (one a tick) must be done before the pulse reaches the i-th tile. A used tile that may be
 * replaced before the pulse gets to it is avoided. The plan is made again whenever the pulse enters a tile, a tile is
 * replaced or the plan's next turn is done; each tick the oracle sends overdrive on if it is off, else turns the first
 * tile on the route that isn't yet the way the route wants it.
 *
 *   bun scripts/circuit-oracle.ts [seeds…] [--level=normal]
 */
import type { Level } from "../src/lib/levels/levels";
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  CT_CHECKPOINT_INTERVAL, CT_OD_MAX, CT_DX, CT_DY, CT_INPUT_OVERDRIVE, CT_INPUT_TURN, CT_OPP, CT_P_ONE, circuitGameFor, ctAccepts, ctAhead, ctCheckpoint,
  ctExitFor, ctIndex, ctOnBoard, ctRotate, ctSpeedUnits, ctTileFor, type CtState,
} from "../src/lib/arcade/circuit";
import { encodeCircuitRun, replayCircuitRun } from "../src/lib/duel/circuit";

export interface CtPlanStep {
  x: number;
  y: number;
  /** The mask the route wants this tile turned to. */
  mask: number;
  /** Planned as the tile that replaces today's used one (turned only once it is laid). */
  swap: boolean;
}

/** Quarter turns from mask `m` to mask `want` (−1 when no number of turns gets there). */
export function ctTurnsTo(m: number, want: number): number {
  let x = m;
  for (let t = 0; t < 4; t++) {
    if (x === want) return t;
    x = ctRotate(x);
  }
  return -1;
}

/** The masks tile `m` can be turned to that take a pulse coming in by `from`, each with its turns (fewest first). */
export function ctOptions(m: number, from: number): { mask: number; turns: number }[] {
  const out: { mask: number; turns: number }[] = [];
  let x = m;
  for (let t = 0; t < 4; t++) {
    if (ctAccepts(x, from) && !out.some((o) => o.mask === x)) out.push({ mask: x, turns: t });
    x = ctRotate(x);
  }
  return out;
}

export interface PlanOptions {
  depth: number;
  /** The tick now. */
  now: number;
  /**
   * The tick the pulse enters each tile of the route: enter[0] the tile it heads into, enter[d] the d-th after it
   * (worked out tick by tick from today's speed and overdrive, so exact while nothing changes).
   */
  enter: readonly number[];
  /** Extra ticks kept free per turn (one input a tick): 0 for the oracle. */
  slack: number;
  /** The most tiles the search may look at (the deepest routes are cut off past it). */
  budget?: number;
  /** A player's plan (the bots): a tile replaced before the pulse gets there is unknown, so a route ends at it. */
  blind?: boolean;
}

interface Best {
  len: number;
  value: number;
  steps: CtPlanStep[];
}

/** A tile already on the route: its tile number, mask then, when the pulse leaves it and when it will be replaced (ticks from now). */
interface Visit {
  gen: number;
  mask: number;
  leaveAt: number;
  replaceAt: number;
}

/**
 * The best route of up to `depth` tiles from (x, y) entered by `from`: the longest that survives, then the most value
 * (fresh tiles early count most), then the fewest turns. A tile may be on the route more than once (a loop): it is
 * turned again once the pulse has left it, if the turns fit before the pulse comes back; once its fade has run out it is
 * planned as the tile that replaces it (the seed's next tile for that cell, fresh). A tile that may be replaced just as
 * the pulse heads into it is not planned on. `current` is the pulse's own tile.
 */
export function ctPlan(s: CtState, x: number, y: number, from: number, opts: PlanOptions, current: { x: number; y: number } | null): CtPlanStep[] {
  let best: Best = { len: -1, value: -Infinity, steps: [] };
  const visits = new Map<number, Visit>();
  const fade = s.lv.fadeTicks;
  const E = opts.enter;
  if (current) {
    // The pulse leaves its own tile as it enters the next (enter[0]); it was used then or before.
    const i = ctIndex(current.x, current.y);
    const spentAt = s.spent[i]!;
    const leaveAt = E[0]!;
    const replaceAt = spentAt >= 0 ? Math.max(leaveAt + 1, spentAt + fade) : leaveAt + fade;
    visits.set(i, { gen: s.gen[i]!, mask: s.grid[i]!, leaveAt, replaceAt });
  }
  const path: CtPlanStep[] = [];
  let nodes = 0;
  const budget = opts.budget ?? 60_000;
  const walk = (cx: number, cy: number, inFrom: number, d: number, taps: number, value: number) => {
    if (++nodes > budget) return;
    const i = ctIndex(cx, cy);
    const arrive = E[d]!;
    // From this tick on the tile is the one the pulse heads into, and waits.
    const headsIn = d === 0 ? opts.now : E[d - 1]!;
    const before = visits.get(i);
    const spentAt = s.spent[i]!;
    // The tile there now (or as the route left it): its number, mask, when it is replaced, and from when it may be turned.
    const gen = before ? before.gen : s.gen[i]!;
    const mask = before ? before.mask : s.grid[i]!;
    const replaceAt = before ? before.replaceAt : spentAt >= 0 ? spentAt + fade : Infinity;
    // Replaced before the pulse heads into it: planned as the seed's next tile for the cell (fresh).
    const swapped = d > 0 && replaceAt <= headsIn;
    let options: { mask: number; turns: number }[];
    let fresh: boolean;
    let tileGen = gen;
    if (swapped) {
      tileGen = gen + 1;
      fresh = true;
      // Its turns come after it is laid (a turn in the tick it is laid is lost).
      options = opts.blind ? [] : ctOptions(ctTileFor(s.seed, cx, cy, tileGen, s.lv), inFrom).filter((o) => o.turns <= arrive - replaceAt);
    } else {
      fresh = !before && spentAt < 0;
      // Back into a tile already on the route: its turns come after the pulse has left it.
      options = before ? ctOptions(mask, inFrom).filter((o) => o.turns <= arrive - before.leaveAt) : ctOptions(mask, inFrom);
    }
    // Fewest turns first (the budget then cuts the routes that need the most).
    options.sort((p, q) => p.turns - q.turns);
    let any = false;
    for (const o of options) {
      const t = taps + o.turns;
      // The turns for the tiles so far must be done (one a tick) by the tick the pulse enters this one.
      if (t * (1 + opts.slack) > arrive - opts.now) continue;
      any = true;
      const out = ctExitFor(o.mask, inFrom);
      const v = value + (fresh ? 1000 - d * 10 : 0) - o.turns;
      path.push({ x: cx, y: cy, mask: o.mask, swap: swapped });
      const leaveAt = E[d + 1]!;
      const was = swapped ? Infinity : replaceAt;
      visits.set(i, { gen: tileGen, mask: o.mask, leaveAt, replaceAt: fresh ? leaveAt + fade : Math.max(leaveAt + 1, was) });
      const nx = cx + CT_DX[out]!;
      const ny = cy + CT_DY[out]!;
      const len = d + 1;
      if (!ctOnBoard(nx, ny)) {
        // The route ends off the board: kept only if nothing longer survives (scored one short).
        if (d > best.len || (d === best.len && v > best.value)) best = { len: d, value: v, steps: path.slice() };
      } else if (len >= opts.depth) {
        if (len > best.len || (len === best.len && v > best.value)) best = { len, value: v, steps: path.slice() };
      } else walk(nx, ny, CT_OPP[out]!, d + 1, t, v);
      if (before) visits.set(i, before);
      else visits.delete(i);
      path.pop();
    }
    if (!any && (d > best.len || (d === best.len && value > best.value))) best = { len: d, value, steps: path.slice() };
  };
  walk(x, y, from, 0, 0, 0);
  return best.steps;
}

/** The tick the pulse enters each of the next `n` tiles, stepping today's speed (overdrive as now) tick by tick. */
export function ctEnterTicks(s: CtState, n: number, od = s.od === 1): number[] {
  const out: number[] = [];
  let t = s.tick;
  if (!s.pulse) {
    // The source: the pulse is in its tile at the release tick, and its progress starts the tick after.
    t = s.tick + s.wait;
    out.push(t);
  }
  let p = s.pulse ? s.pulse.p : 0;
  while (out.length < n) {
    t += 1;
    p += ctSpeedUnits(s.lv, t, od);
    if (p >= CT_P_ONE) {
      p -= CT_P_ONE;
      out.push(t);
    }
  }
  return out;
}

/** The oracle's next input for a state, or null (one a tick). */
export function ctOracleInput(s: CtState, depth = 10, useOd = true): ArcadeInputEvent | null {
  const t = s.tick + 1;
  // Overdrive until the Overdrive tiles part is full (and a few more), then let go.
  const wantOd = useOd && s.odFresh < CT_OD_MAX + 4;
  if (wantOd !== (s.od === 1)) return { t, k: CT_INPUT_OVERDRIVE, a: wantOd ? 1 : 0, b: 0, c: 0, d: 0 };
  const ahead = ctAhead(s);
  if (!ahead) return null;
  const from = s.pulse ? CT_OPP[s.pulse.to]! : s.src.side;
  const enter = ctEnterTicks(s, depth + 2);
  const current = s.pulse ? { x: s.pulse.x, y: s.pulse.y } : null;
  const plan = ctPlan(s, ahead.x, ahead.y, from, { depth, now: s.tick, enter, slack: 0 }, current);
  const seen = new Set<number>(s.pulse ? [ctIndex(s.pulse.x, s.pulse.y)] : []);
  for (const step of plan) {
    const i = ctIndex(step.x, step.y);
    // Only a tile's first visit on the route is turned now (a loop back turns it again once the pulse has left it).
    if (seen.has(i)) continue;
    seen.add(i);
    // A tile planned as its replacement: left alone until it is laid.
    if (step.swap) continue;
    const m = s.grid[i]!;
    if (m !== step.mask) return { t, k: CT_INPUT_TURN, a: step.x, b: step.y, c: 0, d: 0 };
  }
  return null;
}

/** The oracle's whole log on a seed at a level. */
export function circuitOracleEvents(seed: number, level: Level = "normal", depth = 10): { events: ArcadeInputEvent[]; state: CtState } {
  const game = circuitGameFor(level);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  while (!game.isOver(s)) {
    const ev = ctOracleInput(s, depth);
    const rec = ev ? recordInput(events, ev, game.inputRanges) : null;
    s = game.step(s, rec);
  }
  return { events, state: s };
}

/** Encodes a log as the phone does (claimed score and checkpoints from the live sim) and replays it on the server path. */
export function circuitRunThroughServer(seed: number, events: readonly ArcadeInputEvent[], level: Level = "normal") {
  const game = circuitGameFor(level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % CT_CHECKPOINT_INTERVAL === 0) checkpoints.push(ctCheckpoint(s));
  }
  const raw = encodeCircuitRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints });
  return { raw, live: s, result: replayCircuitRun(seed, raw, level) };
}

/** The oracle's log as the phone encodes it and its server replay. */
export function circuitOracleRun(seed: number, level: Level = "normal") {
  const { events } = circuitOracleEvents(seed, level);
  return { events, ...circuitRunThroughServer(seed, events, level) };
}

if (import.meta.main) {
  const level = (process.argv.find((a) => a.startsWith("--level="))?.slice(8) ?? "normal") as Level;
  const seeds = process.argv.slice(2).filter((a) => !a.startsWith("--")).map(Number);
  for (const seed of seeds.length ? seeds : [1, 2, 3, 4, 5]) {
    const t0 = Date.now();
    const { result: r, events } = circuitOracleRun(seed, level);
    console.log(`seed ${seed} ${level}: ${r.score} · fresh ${r.fresh}, od ${r.odFresh}, loops ${r.loops}, best ${r.best}, burns ${r.burns}, ${events.length} events, flagged ${r.flagged} (${Date.now() - t0} ms)`);
  }
}
