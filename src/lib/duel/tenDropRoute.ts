/**
 * Tenfall tenRev 9's proved route (the agreed gameplay, 22 Dec 2026, docs/gameplay/games/tendrop.md): a player who sees
 * only what the phone shows (the tiles on the board and the next three), thinks before each target and leaves a real gap
 * between taps. For each target they take the fewest tiles that make it from what they can see, the soonest finish among
 * equals; with none in sight they build towards it (to half, where ×2 falls; else within ten) or wait for the next tile. The deal keeps a seed only when that route is inside the
 * level's full-speed time and never waits long, and its tiles are the efficiency par, so no deal asks anyone to sit out
 * the quick answers for one late tile. Pure; used by the deal and the check, never by the sim.
 */
import { TD_CONFIG, TD_MUL2, TD_PREVIEW_TILES, TD_RUN_TICKS, tdApply, tdKind, tdSpawnTicks, tdZoneAt, type TenDropPlan, type TenDropStage } from "@/lib/arcade/tenDrop";

/** Trial: the route's pace, in ticks (60 a second). */
export const TD_ROUTE = {
  /** Reading a new target before the first tap. */
  think: 90,
  /** Between taps. */
  gap: 36,
  /** The longest wait for a tile that can be used at all. */
  maxWait: 150,
  /** A tile is tapped only this long after it starts to show, and never lower than this world y. */
  settle: 24,
  lowestY: 430,
} as const;

export interface TdRoute {
  /** Each target's taps: the tile's place in the stream and the tick. */
  taps: { tile: number; tick: number }[][];
  endTick: number;
  longestWait: number;
  /** Targets the player had to start before a whole answer was in sight. */
  built: number;
}

interface Node {
  total: number;
  tick: number;
  used: number[];
}
const BEAM = 14;
const DEPTH_MAX = 12;

export function tdRoute(plan: TenDropPlan, stages: readonly TenDropStage[], pace: { think: number; gap: number } = TD_ROUTE): TdRoute | null {
  const stream = plan.stream!;
  const spawns = tdSpawnTicks(stages);
  // The last tick each tile can still be tapped comfortably: its fall follows the zone's speed, tick by tick.
  const fallen = new Int32Array(TD_RUN_TICKS + 2);
  for (let t = 1; t <= TD_RUN_TICKS + 1; t++) fallen[t] = fallen[t - 1]! + stages[tdZoneAt(t, stages)]!.speed;
  const reach = (TD_ROUTE.lowestY + TD_CONFIG.tileH) * 256;
  const until = spawns.map((at) => {
    let t = Math.min(TD_RUN_TICKS, at);
    while (t < TD_RUN_TICKS && fallen[t + 1]! - fallen[Math.min(TD_RUN_TICKS, at)]! <= reach) t++;
    return t;
  });
  const gone = new Set<number>();
  const taps: TdRoute["taps"] = [];
  let now = 0;
  let longestWait = 0;
  let built = 0;
  for (const target of plan.targets) {
    let ready = now + pace.think;
    let waited = 0;
    let found: Node | null = null;
    let base = 0;
    const done: { tile: number; tick: number }[] = [];
    const commit = (node: Node) => {
      let tick = ready - pace.gap;
      for (const tile of node.used) {
        tick = Math.max(tick + pace.gap, spawns[tile]! + TD_ROUTE.settle);
        done.push({ tile, tick });
        gone.add(tile);
      }
    };
    while (!found) {
      if (ready >= TD_RUN_TICKS || waited > TD_ROUTE.maxWait) return null;
      // What the phone shows when the player starts: arrived tiles still up, and the next three.
      const seen: number[] = [];
      let coming = 0;
      for (let i = 0; i < spawns.length && coming < TD_PREVIEW_TILES; i++) {
        if (spawns[i]! > ready) coming++;
        if (!gone.has(i) && until[i]! >= ready) seen.push(i);
      }
      const doubles = seen.some((i) => tdKind(stream[i]!) === TD_MUL2) || stages[tdZoneAt(ready, stages)]!.mul2 > 0;
      const buildTo = doubles ? target >> 1 : target - 10;
      let build: Node | null = null;
      let level: Node[] = [{ total: base, tick: ready - pace.gap, used: [] }];
      for (let depth = 0; depth < DEPTH_MAX && level.length && !found; depth++) {
        const byTotal = new Map<number, Node[]>();
        for (const node of level) {
          const tried = new Set<number>();
          for (const i of seen) {
            if (node.used.includes(i)) continue;
            const tick = Math.max(node.tick + pace.gap, spawns[i]! + TD_ROUTE.settle);
            if (tick > until[i]! || tick > TD_RUN_TICKS) continue;
            // Of two of the same tile in reach at the same moment, the one that falls away first.
            const key = stream[i]! * 8192 + tick;
            if (tried.has(key)) continue;
            tried.add(key);
            const total = tdApply(stream[i]!, node.total);
            if (total === null || total > target || total === node.total) continue;
            const next = { total, tick, used: [...node.used, i] };
            if (total === target) {
              if (!found || tick < found.tick) found = next;
              continue;
            }
            if (total <= buildTo && total > base && (!build || total > build.total || (total === build.total && next.used.length < build.used.length))) build = next;
            const list = byTotal.get(total);
            if (!list) byTotal.set(total, [next]);
            else if (list.length < BEAM) list.push(next);
            else {
              let worst = 0;
              for (let k = 1; k < list.length; k++) if (list[k]!.tick > list[worst]!.tick) worst = k;
              if (list[worst]!.tick > tick) list[worst] = next;
            }
          }
        }
        level = [...byTotal.values()].flat();
      }
      const step = build as Node | null;
      if (!found && step) {
        commit(step);
        base = step.total;
        ready = step.tick + pace.gap;
        built++;
      } else if (!found) {
        const nextSpawn = spawns.find((t) => t > ready);
        if (nextSpawn === undefined) return null;
        waited += nextSpawn - ready;
        ready = nextSpawn;
      }
    }
    longestWait = Math.max(longestWait, waited);
    commit(found);
    taps.push(done);
    now = found.tick;
  }
  return { taps, endTick: now, longestWait, built };
}
