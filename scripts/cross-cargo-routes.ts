/**
 * Spacewalk crossRev 18: routes a person can follow (docs/arcade-standard/cross.md "crossRev 18").
 *
 * The search looks for 15 ticks (HUMAN_LIMITS: 250 ms) before setting off and leaves at least 12 ticks between swipes
 * (200 ms, above the 150 ms a move takes). Traffic must stay clear, and a ship underneath, for the whole of every wait.
 *
 * crossRev 19 (the timetable) passes `timed`: the round's openings, so bridges carry the walker too.
 */
import {
  crossBay, crossBlocked, crossCheckpoint, crossColumnCentreFp, crossGameFor,
  CROSS_CHECKPOINT_INTERVAL, CROSS_COLS, CROSS_HOP_TICKS, CROSS_INPUT_MOVE, type CrossCourse, type CrossState,
} from "../src/lib/arcade/cross";
import { bayWindowAt, bridgeAt, cargoShipAt, CROSS_CARGO_JOURNEYS, CROSS_REV_CARGO, CROSS_REV_TIMETABLE, CROSS_TIMETABLE_RUN_TICKS, type BayWindow } from "../src/lib/arcade/crossCargo";
import { CROSS_CARGO_TUNING } from "../src/lib/arcade/crossCargoTuning";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodeCrossRun, replayCrossRun } from "../src/lib/duel/cross";
import type { Level } from "../src/lib/levels/levels";

export const LOOK_TICKS = 15;
export const SWIPE_TICKS = 12;
const LEFT = crossColumnCentreFp(0);
const RIGHT = crossColumnCentreFp(CROSS_COLS - 1);

interface Node { row: number; col: number; drift: number; carry: number; prev: Node | null; act: number }
export interface Route { acts: number[]; ticks: number }
/** crossRev 19: the openings, the bays already delivered, the tick the crossing starts on, and whether to dock only at an open bay. */
export interface Timed { table: readonly BayWindow[]; bays: number; start: number; needOpen: boolean }

/** Whether a ship under the walker carried them at the end of tick `rel`: always, but for a bridge that held them. */
function riding(course: CrossCourse, row: number, col: number, drift: number, carry: number, rel: number, timed?: Timed): boolean {
  if (!timed) return true;
  const bridge = bridgeAt(timed.table, timed.bays, col, drift, timed.start + rel);
  if (bridge < 0) return true;
  return carry >= 0 && carry !== bridge && cargoShipAt(course.lanes[row - 1]!, crossColumnCentreFp(col) + drift, rel) >= 0;
}

/** One swipe (or a wait, −1) and the 12 ticks to the next: the walker's place after it, or null if it costs a life. */
function after(course: CrossCourse, n: Node, act: number, at: number, open: number, timed?: Timed): Node | null {
  let { row, col, drift, carry } = n;
  let hop = 0;
  for (let i = 0; i < SWIPE_TICKS; i++) {
    const rel = at + i;
    const lane = row >= 1 && row <= 12 ? course.lanes[row - 1]! : null;
    if (lane?.kind === 4 && hop === 0 && riding(course, row, col, drift, carry, rel - 1, timed)) {
      const x = Math.min(RIGHT, Math.max(LEFT, crossColumnCentreFp(col) + drift + lane.speed * lane.dir));
      col = Math.min(CROSS_COLS - 1, Math.max(0, Math.trunc((x - LEFT + 13 * 256) / (26 * 256))));
      drift = x - crossColumnCentreFp(col);
    }
    if (i === 0) {
      if (act === 0) {
        if (row === 12 && (carry < 0 || crossBay(col, drift) !== carry)) return null;
        if (row === 12 && timed?.needOpen && !bayWindowAt(timed.table, carry, timed.start + rel)) return null;
        hop = CROSS_HOP_TICKS;
      } else if (act === 2) { if (col === 0) return null; col--; }
      else if (act === 3) { if (col === CROSS_COLS - 1) return null; col++; }
    }
    if (hop > 0 && --hop === 0) {
      row++;
      drift = 0;
      if (row > 12) return { row, col, drift, carry, prev: n, act };
    }
    if (hop > 0 || row === 0) continue;
    const def = course.lanes[row - 1]!;
    const x = crossColumnCentreFp(col) + drift;
    if (def.kind === 3) continue;
    const bridge = timed ? bridgeAt(timed.table, timed.bays, col, drift, timed.start + rel) : -1;
    if (def.kind === 4) {
      const sym = cargoShipAt(def, x, rel);
      if (bridge >= 0 && (sym < 0 || carry < 0 || carry === bridge)) {
        if (sym === bridge) carry = bridge;
        continue;
      }
      if (sym < 0) return null;
      if (carry < 0 && open & (1 << sym)) carry = sym;
    } else if (bridge < 0 && crossBlocked(def, x, rel, CROSS_CARGO_TUNING.halfPx * 256)) return null;
  }
  return { row, col, drift, carry, prev: n, act };
}

/**
 * The quickest route from a safe row to bay `bay`, boarding its own ship first of every bay in `open`; `rel` is the tick
 * of the crossing the first swipe is made on.
 */
export function cargoRoute(course: CrossCourse, from: { row: number; col: number; carry: number }, rel: number, bay: number, open: number, maxTicks = 1800, timed?: Timed): Route | null {
  let frontier: Node[] = [{ ...from, drift: 0, prev: null, act: -1 }];
  for (let t = 0; t < maxTicks; t += SWIPE_TICKS) {
    const seen = new Set<number>();
    const next: Node[] = [];
    for (const n of frontier)
      for (const act of [0, 2, 3, -1]) {
        const m = after(course, n, act, rel + t, open, timed);
        if (!m || (m.carry >= 0 && m.carry !== bay)) continue;
        if (m.row > 12) {
          const acts: number[] = [];
          for (let k: Node | null = m; k?.prev; k = k.prev) acts.push(k.act);
          return { acts: acts.reverse(), ticks: t + CROSS_HOP_TICKS };
        }
        const key = (m.row * 512 + ((crossColumnCentreFp(m.col) + m.drift) >> 10)) * 2 + (m.carry >= 0 ? 1 : 0);
        if (seen.has(key)) continue;
        seen.add(key);
        next.push(m);
      }
    frontier = next;
    if (!frontier.length) return null;
  }
  return null;
}

/** For each crossing (0–4) and bay (0–4), the quickest route from the crossing's start with every bay still open. */
export function routeTable(seed: number, level: Level): (Route | null)[][] {
  const s = crossGameFor(CROSS_REV_CARGO, level).init(seed);
  return s.courses.slice(0, CROSS_CARGO_JOURNEYS).map((c) =>
    [0, 1, 2, 3, 4].map((bay) => cargoRoute(c, { row: 0, col: CROSS_COLS >> 1, carry: -1 }, LOOK_TICKS + 1, bay, 31)));
}

/** The delivery order with the least time, from the route table. */
export function bestOrder(table: (Route | null)[][]): { order: number[]; ticks: number } | null {
  let best: { order: number[]; ticks: number } | null = null;
  const walk = (k: number, used: number, order: number[], ticks: number) => {
    if (best && ticks >= best.ticks) return;
    if (k === CROSS_CARGO_JOURNEYS) { best = { order: [...order], ticks }; return; }
    for (let b = 0; b < CROSS_CARGO_JOURNEYS; b++) {
      const r = table[k]![b];
      if (used & (1 << b) || !r) continue;
      walk(k + 1, used | (1 << b), [...order, b], ticks + r.ticks);
    }
  };
  walk(0, 0, [], 0);
  return best;
}

export interface CargoRun { raw: string; score: number; state: CrossState; events: ArcadeInputEvent[] }
/** Plays routes one after another on the real sim and encodes the log as the phone does. */
export function playRoutes(seed: number, level: Level, routes: Route[], look = LOOK_TICKS, rev = CROSS_REV_CARGO): CargoRun {
  const game = crossGameFor(rev, level);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints: ReturnType<typeof crossCheckpoint>[] = [];
  const tick = (a: number) => {
    const e = a < 0 ? null : { t: s.tick + 1, k: CROSS_INPUT_MOVE, a, b: 0, c: 0, d: 0 };
    if (e) events.push(e);
    s = game.step(s, e);
    if (s.tick % CROSS_CHECKPOINT_INTERVAL === 0) checkpoints.push(crossCheckpoint(s));
  };
  for (const route of routes) {
    while (s.tick < s.pauseUntil && !game.isOver(s)) tick(-1);
    for (let i = 0; i < look && !game.isOver(s); i++) tick(-1);
    for (const act of route.acts) for (let i = 0; i < SWIPE_TICKS && !game.isOver(s) && s.tick >= s.pauseUntil; i++) tick(i ? -1 : act);
  }
  const score = game.score(s);
  return { raw: encodeCrossRun({ seed, claimedScore: score, events, endTick: s.tick, checkpoints }), score, state: s, events };
}
export function replayed(seed: number, level: Level, run: CargoRun, rev = CROSS_REV_CARGO) {
  return replayCrossRun(seed, run.raw, rev, level);
}

/** crossRev 19: the quickest order and routes that dock every cargo while its bay is open, or null. */
export function openPlan(seed: number, level: Level): { order: number[]; routes: Route[]; ticks: number } | null {
  const s = crossGameFor(CROSS_REV_TIMETABLE, level).init(seed);
  const table = s.timetable!;
  let best: { order: number[]; routes: Route[]; ticks: number } | null = null;
  const walk = (k: number, bays: number, start: number, order: number[], routes: Route[]) => {
    const next: { bay: number; route: Route; end: number }[] = [];
    for (let bay = 0; bay < CROSS_CARGO_JOURNEYS; bay++) {
      if (bays & (1 << bay)) continue;
      const last = Math.max(...table.filter((w) => w.bay === bay).map((w) => w.to));
      // Every bay still to do must have an opening left.
      if (last <= start) return;
      const limit = Math.min(last, best ? best.ticks : CROSS_TIMETABLE_RUN_TICKS) - start - LOOK_TICKS;
      const route = cargoRoute(s.courses[k]!, { row: 0, col: CROSS_COLS >> 1, carry: -1 }, LOOK_TICKS + 1, bay, 31 & ~bays, limit, { table, bays, start, needOpen: true });
      if (route) next.push({ bay, route, end: start + LOOK_TICKS + route.ticks });
    }
    for (const { bay, route, end } of next.sort((a, b) => a.end - b.end)) {
      if (best && end >= best.ticks) break;
      if (k === CROSS_CARGO_JOURNEYS - 1) best = { order: [...order, bay], routes: [...routes, route], ticks: end };
      else walk(k + 1, bays | (1 << bay), end + CROSS_CARGO_TUNING.waitTicks, [...order, bay], [...routes, route]);
    }
  };
  walk(0, 0, 0, [], []);
  return best;
}
