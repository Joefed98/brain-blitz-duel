/**
 * The Storm's oracle and its planner (stormRev 1; docs/arcade-standard/storm.md).
 *
 * The planner is a receding-horizon dodger: every few ticks it tries a fan of targets round the spark (and every gold
 * cell in sight, and graze points beside the next bolts), rolls the spark toward each for a second or so through the
 * sim's own geometry (stormMove, stormClear, stormDodged), and keeps the best: no touch first, then gold cells, then
 * close calls (while the part isn't full), then room to spare. A close call is a last-moment dodge (the sim's rule), so
 * for the next bolts and lane patterns it also tries "stand in the strike's way, then step just out of it as it lands"
 * (a held first leg, then a point just outside the strike). Its inputs are what a phone sends: a target (kind 7,
 * whole world px) only on ticks where it changes, one a tick.
 *
 * The oracle (`stormOracleRun`) sees the whole dealt storm (it may plan ahead) and plays it flawlessly where it can;
 * storm-deal.ts keeps only seeds on which its log, encoded as the phone encodes it, scores exactly 200 through the
 * server replay. The skill-band bots (scripts/storm-bots.ts) use the same planner with a Human's limits: they only see a
 * threat once its warning has shown and they have reacted, think between plans, aim with error and lag behind.
 *
 *   bun scripts/storm-oracle.ts [--level=hard] [seed…]
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  stormCheckpoint, stormClampTarget, stormClear, stormDodged, stormGameFor, stormLive, stormMove, stormWindowFrom, STORM_DODGE_TICKS,
  STORM_CELL_R, STORM_CHECKPOINT_INTERVAL, STORM_CLOSE_EACH, STORM_CLOSE_MAX, STORM_F_DONE, STORM_F_SPENT, STORM_F_TOUCH, STORM_INPUT_TARGET,
  STORM_SPARK_R, STORM_TOP, STORM_W, STORM_H, STORM_BOLT, STORM_CLOSE, STORM_LANES, STORM_LANE_COUNT, STORM_SWEEP, STORM_WALL, stormLaneBand, type StormState, type StormThreat, STORM_REV, STORM_REV_SURVIVAL, type StormRev,
} from "../src/lib/arcade/storm";
import { encodeStormRun, replayStormRun } from "../src/lib/duel/storm";
import type { Level } from "../src/lib/levels/levels";

export interface PlanOpts {
  /** Ticks rolled out per candidate. */
  horizon: number;
  /** Which threats the planner may see at `tick` (the oracle: all). */
  sees: (th: StormThreat, index: number, tick: number) => boolean;
  /** Seek close calls (until the part is full). */
  grazes: boolean;
  /** Seek gold cells. */
  cells: boolean;
  /** Clearance (px) the planner treats as a touch. */
  safe: number;
  /** Fan directions and radii. */
  dirs: number;
  radii: readonly number[];
}

export const ORACLE_OPTS: PlanOpts = {
  horizon: 54,
  sees: () => true,
  grazes: true,
  cells: true,
  safe: 1,
  dirs: 12,
  radii: [14, 30, 52, 80, 120, 170, 240],
};

const CLOSE_NEED = STORM_CLOSE_MAX / STORM_CLOSE_EACH;

/** Unit directions (×1000) for the fan, computed once (script-only floats are fine). */
const fans = new Map<number, [number, number][]>();
function fan(n: number): [number, number][] {
  let f = fans.get(n);
  if (!f) {
    f = [];
    for (let i = 0; i < n; i++) f.push([Math.round(Math.cos((2 * Math.PI * i) / n) * 1000), Math.round(Math.sin((2 * Math.PI * i) / n) * 1000)]);
    fans.set(n, f);
  }
  return f;
}

interface Rolled {
  value: number;
  touch: boolean;
}

/** Rolls the spark toward (tx, ty) for the horizon and values the outcome. */
function rollout(s: StormState, tx: number, ty: number, o: PlanOpts, leg?: { x: number; y: number; ticks: number }): Rolled {
  const plan = s.plan;
  let px = s.px;
  let py = s.py;
  const T = tx * 256;
  const Ty = ty * 256;
  // With the close-call part full, keep a little more room.
  const safe = (s.closes >= CLOSE_NEED || !o.grazes ? o.safe + 3 : o.safe) * 256;
  let minClear = 60 * 256;
  let closes = 0;
  let cellsGot = 0;
  let cellScore = 0;
  let got = s.got;
  const local = new Map<number, number>();
  const wantClose = o.grazes && s.closes < CLOSE_NEED;
  /** The rolled places, so a close call can look back STORM_DODGE_TICKS (earlier ones from the state's trail). */
  const rolled: number[] = [];
  for (let k = 1; k <= o.horizon; k++) {
    const tick = s.tick + k;
    const m = leg && k <= leg.ticks ? stormMove(px, py, leg.x * 256, leg.y * 256, s.lv.speed) : stormMove(px, py, T, Ty, s.lv.speed);
    px = m.x;
    py = m.y;
    rolled.push(px, py);
    const back = tick - STORM_DODGE_TICKS;
    const fromTrail = back <= s.tick;
    const ox = fromTrail ? s.trail[(back % STORM_DODGE_TICKS) * 2]! : rolled[(back - s.tick - 1) * 2]!;
    const oy = fromTrail ? s.trail[(back % STORM_DODGE_TICKS) * 2 + 1]! : rolled[(back - s.tick - 1) * 2 + 1]!;
    for (let i = stormWindowFrom(plan, tick); i < plan.threats.length; i++) {
      const th = plan.threats[i]!;
      if (th.t0 > tick) break;
      if (!stormLive(th, tick) || !o.sees(th, i, s.tick)) continue;
      let f = local.get(i) ?? s.tf[i]!;
      if (f & STORM_F_SPENT) continue;
      const c = stormClear(th, tick, px, py);
      if (c <= safe) return { value: -1e12 + k * 1e8, touch: true };
      if (c < minClear) minClear = c;
      if (wantClose && !(f & (STORM_F_DONE | STORM_F_TOUCH)) && stormDodged(th, tick, px, py, ox, oy, s.lv.margin)) {
        f |= STORM_F_DONE;
        closes++;
        local.set(i, f);
      }
    }
    if (o.cells) {
      const reach = (STORM_CELL_R + STORM_SPARK_R - 1) * 256;
      for (let c = 0; c < plan.cells.length; c++) {
        const cell = plan.cells[c]!;
        if (tick < cell.t0 || tick > cell.end || got & (1 << c)) continue;
        const dx = px - cell.x;
        const dy = py - cell.y;
        if (dx * dx + dy * dy < reach * reach) {
          got |= 1 << c;
          cellsGot++;
          cellScore += 1e9 - k * 1e6;
        }
      }
    }
  }
  let value = cellScore + Math.min(minClear, 40 * 256) * 40;
  if (wantClose) value += Math.min(closes, CLOSE_NEED - s.closes) * 3e8;
  if (o.cells) {
    // Head for the next gold cell (alive or the next to appear) when none was reached.
    const next = nextCell(s, got, s.tick + o.horizon);
    if (next) {
      const dx = px - next.x;
      const dy = py - next.y;
      value -= Math.sqrt(dx * dx + dy * dy) * (next.live ? 400 : 40);
    }
  }
  // Keep some room to move: drift toward the middle a little.
  const cx = px - (STORM_W / 2) * 256;
  const cy = py - ((STORM_TOP + STORM_H) / 2) * 256;
  value -= Math.sqrt(cx * cx + cy * cy) * 6;
  return { value, touch: false };
}

function nextCell(s: StormState, got: number, by: number): { x: number; y: number; live: boolean } | null {
  let best: { x: number; y: number; live: boolean } | null = null;
  let bestT = Infinity;
  for (let c = 0; c < s.plan.cells.length; c++) {
    const cell = s.plan.cells[c]!;
    if (got & (1 << c) || cell.end < s.tick + 1) continue;
    if (cell.t0 < bestT && cell.t0 <= by + 240) {
      bestT = cell.t0;
      best = { x: cell.x, y: cell.y, live: cell.t0 <= by };
    }
  }
  return best;
}

/** The best target (whole px) for the state, or null to keep the current one. */
export function stormPlanTarget(s: StormState, o: PlanOpts): { x: number; y: number; touch: boolean } {
  const cands: [number, number][] = [[s.tx, s.ty], [s.px >> 8, s.py >> 8]];
  for (const [ux, uy] of fan(o.dirs)) for (const r of o.radii) cands.push([(s.px >> 8) + Math.round((ux * r) / 1000), (s.py >> 8) + Math.round((uy * r) / 1000)]);
  if (o.cells) {
    for (let c = 0; c < s.plan.cells.length; c++) {
      const cell = s.plan.cells[c]!;
      if (s.got & (1 << c) || cell.end <= s.tick || cell.t0 > s.tick + o.horizon) continue;
      cands.push([cell.x >> 8, cell.y >> 8]);
    }
  }
  /** Last-moment dodges: hold a point in the strike's way (`l`, for `ticks`), then step just out of it (`g`). */
  const dodges: { lx: number; ly: number; ticks: number; gx: number; gy: number }[] = [];
  if (o.grazes && s.closes < CLOSE_NEED) {
    const plan = s.plan;
    const px = s.px >> 8;
    const py = s.py >> 8;
    const out = STORM_SPARK_R + Math.max(2, s.lv.margin >> 1);
    const add = (lx: number, ly: number, gx: number, gy: number, go: number) => {
      const steps = Math.ceil(Math.hypot(gx - lx, gy - ly) / s.lv.speed);
      const reach = Math.ceil(Math.hypot(lx - px, ly - py) / s.lv.speed);
      for (const early of [1, 3]) {
        const ticks = go - s.tick - steps - early;
        if (ticks < 0 || reach > ticks + 2) continue;
        dodges.push({ lx, ly, ticks, gx, gy });
      }
    };
    for (let i = stormWindowFrom(plan, s.tick); i < plan.threats.length; i++) {
      const th = plan.threats[i]!;
      if (th.t0 > s.tick + o.horizon) break;
      if (th.go <= s.tick + 1 || th.go > s.tick + o.horizon || !o.sees(th, i, s.tick)) continue;
      if (th.k === STORM_BOLT) {
        const x = th.x >> 8;
        const half = th.w >> 1;
        add(x - half, py, x - half - out, py, th.go);
        add(x + half, py, x + half + out, py, th.go);
      } else if (th.k === STORM_LANES) {
        // Each safe lane's edge beside a lit lane: stand just inside the lit lane, then step into the safe one.
        const rows = th.x === 1;
        for (let l = 0; l < STORM_LANE_COUNT; l++) {
          if (th.w & (1 << l)) continue;
          const [a0, b0] = stormLaneBand(rows, l);
          const a = a0 >> 8;
          const b = b0 >> 8;
          if (l > 0 && th.w & (1 << (l - 1))) rows ? add(px, a - 4, px, a + out, th.go) : add(a - 4, py, a + out, py, th.go);
          if (l < STORM_LANE_COUNT - 1 && th.w & (1 << (l + 1))) rows ? add(px, b + 4, px, b - out, th.go) : add(b + 4, py, b - out, py, th.go);
        }
      }
    }
  }
  {
    // The big threats' safe places: each safe lane (its middle, and just inside its edges for a close call), a closing
    // ring's pocket, a sweep's or wall's gap.
    const plan = s.plan;
    const px = s.px >> 8;
    const py = s.py >> 8;
    const inset = STORM_SPARK_R + Math.max(2, s.lv.margin >> 1);
    for (let i = stormWindowFrom(plan, s.tick); i < plan.threats.length; i++) {
      const th = plan.threats[i]!;
      if (th.t0 > s.tick + o.horizon) break;
      if (th.end < s.tick || !o.sees(th, i, s.tick)) continue;
      if (th.k === STORM_LANES) {
        const rows = th.x === 1;
        for (let l = 0; l < STORM_LANE_COUNT; l++) {
          if (th.w & (1 << l)) continue;
          const [a0, b0] = stormLaneBand(rows, l);
          const a = Math.max(a0 >> 8, rows ? STORM_TOP : 0);
          const b = Math.min(b0 >> 8, rows ? STORM_H : STORM_W);
          const mids = [(a + b) >> 1, a + inset, b - inset];
          for (const m of mids) cands.push(rows ? [px, m] : [m, py]);
        }
      } else if (th.k === STORM_CLOSE) {
        const pocket = (th.vx >> 8) - STORM_SPARK_R - 6;
        cands.push([th.x >> 8, th.y >> 8], [(th.x >> 8) + pocket, th.y >> 8], [(th.x >> 8) - pocket, th.y >> 8], [th.x >> 8, (th.y >> 8) + pocket], [th.x >> 8, (th.y >> 8) - pocket]);
      } else if (th.k === STORM_SWEEP) {
        cands.push([px, th.y >> 8], [px, (th.y >> 8) - (th.w >> 1) + inset], [px, (th.y >> 8) + (th.w >> 1) - inset]);
      } else if (th.k === STORM_WALL) {
        cands.push([th.x >> 8, py], [(th.x >> 8) - (th.w >> 1) + inset, py], [(th.x >> 8) + (th.w >> 1) - inset, py]);
      }
    }
  }
  let best: [number, number] = [s.tx, s.ty];
  let bestV = -Infinity;
  let touch = true;
  const seen = new Set<number>();
  for (const [x0, y0] of cands) {
    const t = stormClampTarget(x0, y0);
    const key = t.x * 4096 + t.y;
    if (seen.has(key)) continue;
    seen.add(key);
    const r = rollout(s, t.x, t.y, o);
    if (r.value > bestV) {
      bestV = r.value;
      best = [t.x, t.y];
      touch = r.touch;
    }
  }
  let dodgeBest: { x: number; y: number } | null = null;
  for (const d of dodges) {
    const l = stormClampTarget(d.lx, d.ly);
    const g = stormClampTarget(d.gx, d.gy);
    const r = d.ticks > 0 ? rollout(s, g.x, g.y, o, { x: l.x, y: l.y, ticks: d.ticks }) : rollout(s, g.x, g.y, o);
    if (r.value > bestV) {
      bestV = r.value;
      dodgeBest = d.ticks > 0 ? l : g;
      touch = r.touch;
    }
  }
  if (dodgeBest) return { x: dodgeBest.x, y: dodgeBest.y, touch };
  if (touch) {
    // Every straight line touches something: try a dog-leg (a short first leg, then a second target).
    const legs: [number, number][] = [];
    for (const [ux, uy] of fan(12)) for (const r of [40, 90, 160]) legs.push([(s.px >> 8) + Math.round((ux * r) / 1000), (s.py >> 8) + Math.round((uy * r) / 1000)]);
    let legBest: { x: number; y: number } | null = null;
    for (const ticks of [6, 12, 20]) {
      for (const [ax, ay] of legs) {
        const a = stormClampTarget(ax, ay);
        for (const [bx, by] of legs) {
          const b = stormClampTarget(bx, by);
          const r = rollout(s, b.x, b.y, o, { x: a.x, y: a.y, ticks });
          if (r.value > bestV) {
            bestV = r.value;
            legBest = a;
            touch = r.touch;
          }
        }
      }
      if (!touch) break;
    }
    if (legBest) return { x: legBest.x, y: legBest.y, touch };
  }
  return { x: best[0], y: best[1], touch };
}

/** The oracle's run: its event log (what a phone sends) and the final state. */
export function stormOracleEvents(seed: number, level?: Level | null, opts: PlanOpts = ORACLE_OPTS, every = 2, rev: StormRev = STORM_REV): { events: ArcadeInputEvent[]; state: StormState } {
  const game = stormGameFor(level, rev);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  let sent = `${s.tx},${s.ty}`;
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    let ev: ArcadeInputEvent | null = null;
    if (s.tick % every === 0) {
      const p = stormPlanTarget(s, opts);
      const key = `${p.x},${p.y}`;
      if (key !== sent) {
        sent = key;
        ev = recordInput(events, { t, k: STORM_INPUT_TARGET, a: p.x, b: p.y, c: 0, d: 0 }, game.inputRanges);
      }
    }
    s = game.step(s, ev);
  }
  return { events, state: s };
}

/** A log played on the phone's own sim and encoded as the phone sends it (checkpoints included), then the server's replay. */
export function stormEncodeAndReplay(seed: number, events: ArcadeInputEvent[], level?: Level | null, rev: StormRev = STORM_REV) {
  const game = stormGameFor(level, rev);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % STORM_CHECKPOINT_INTERVAL === 0) checkpoints.push(stormCheckpoint(s));
  }
  const raw = encodeStormRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  return { raw, live: s, result: replayStormRun(seed, raw, level, undefined, rev) };
}

/** The oracle's log as the phone encodes it and its server replay. stormRev 2 pays nothing for a close call, so there it seeks none. */
export function stormOracleRun(seed: number, level?: Level | null, rev: StormRev = STORM_REV) {
  const { events } = stormOracleEvents(seed, level, rev === STORM_REV ? ORACLE_OPTS : { ...ORACLE_OPTS, grazes: false }, 2, rev);
  return { events, ...stormEncodeAndReplay(seed, events, level, rev) };
}

/** A quicker plan (a coarser fan, a decision every 4 ticks); where it falls short of 200 the full oracle plays the deal. */
const QUICK_OPTS: PlanOpts = { ...ORACLE_OPTS, grazes: false, horizon: 48, dirs: 8, radii: [24, 60, 120, 200] };

/** stormRev 2's proof of a deal: a log that the server replay scores, 200 on every dealt seed. */
export function stormProveV2(seed: number, level: Level) {
  // Last, the very plan that proved the seed for stormRev 1: the storm is the same, so that run is too.
  const plans: [PlanOpts, number][] = [[QUICK_OPTS, 4], [{ ...ORACLE_OPTS, grazes: false }, 2], [ORACLE_OPTS, 2]];
  let r = stormEncodeAndReplay(seed, [], level, STORM_REV_SURVIVAL).result;
  for (const [opts, every] of plans) {
    r = stormEncodeAndReplay(seed, stormOracleEvents(seed, level, opts, every, STORM_REV_SURVIVAL).events, level, STORM_REV_SURVIVAL).result;
    if (r.score === 200 && !r.flagged) return r;
  }
  return r;
}

if (import.meta.main) {
  const level = (process.argv.find((a) => a.startsWith("--level="))?.slice(8) ?? "normal") as Level;
  const seeds = process.argv.slice(2).filter((a) => !a.startsWith("--")).map(Number);
  /** --rev=1 for the first rules; today's by default. */
  const REV: StormRev = process.argv.includes("--rev=1") ? STORM_REV : STORM_REV_SURVIVAL;
  let full = 0;
  const list = seeds.length ? seeds : [1, 2, 3, 4, 5, 6, 7, 8];
  for (const seed of list) {
    const t0 = Date.now();
    const { result: r } = stormOracleRun(seed, level, REV);
    if (r.score === 200 && !r.flagged) full++;
    console.log(`${level} seed ${seed}: ${r.score} · survived ${r.survived}, hits ${r.hits}, cells ${r.cells}/${r.cellsDealt}, closes ${r.closes}, flagged ${r.flagged} (${Date.now() - t0} ms)`);
  }
  console.log(`${full} of ${list.length} at 200`);
}
