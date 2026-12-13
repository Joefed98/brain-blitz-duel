/**
 * Night Shift's kit players (shiftRev 1, the first half): figures only, never targets. A bot plans from where it stands
 * with the sim's own rules, but only `horizon` beats ahead (it reads the guards' walks that far), re-plans every
 * `decideEvery` beats (its reaction time: 2 beats ≈ 0.27 s, the human limit), and now and then (`blunder`) walks
 * straight at its goal for a while without looking. "random" taps a random tile every half second; "rush" walks straight
 * to the battery and the exit, tapping every beat; "perfect" is the oracle.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { saltSeed, seededRng } from "../src/lib/duel/seededRng";
import {
  NS_BEAT, NS_COLS, NS_ROWS, nsCol, nsDistances, nsInit, nsNeighbours, nsRow, nsSeenAt, nsStep, nsStepToward, type NsState,
} from "../src/lib/arcade/nightshift";
import type { Level } from "../src/lib/levels/levels";
import { go, phoneRun } from "./nightshift-lib";
import { nightshiftOracleEvents } from "./nightshift-oracle";

export const NS_KITS = ["nothing", "random", "rush", "weak", "average", "good", "great", "near", "perfect"] as const;
export type NsKit = (typeof NS_KITS)[number];

interface Bot {
  horizon: number;
  decideEvery: number;
  blunder: number;
}

export const NS_BOTS: Record<"weak" | "average" | "good" | "great" | "near", Bot> = {
  weak: { horizon: 2, decideEvery: 4, blunder: 0.2 },
  average: { horizon: 4, decideEvery: 3, blunder: 0.1 },
  good: { horizon: 8, decideEvery: 2, blunder: 0.05 },
  great: { horizon: 16, decideEvery: 2, blunder: 0.02 },
  near: { horizon: 32, decideEvery: 2, blunder: 0.005 },
};

/** A plan from `s` looking `horizon` beats ahead: the tiles to stand on at the next beats. */
export function plan(s: NsState, horizon: number): number[] {
  const floor = s.floors[s.fi]!;
  const toExit = nsDistances(floor.grid, floor.exit);
  const toBat = nsDistances(floor.grid, floor.battery);
  const left = (tile: number, bat: number) => (bat ? toExit[tile]! : toBat[tile]! + toBat[floor.exit]!);
  const beat0 = Math.trunc(s.fTick / NS_BEAT);
  // `ahead` adds up how far from done the path was beat by beat, so among equal plans the one that moves first wins
  // (a long horizon would otherwise wait and re-plan the same wait for ever).
  type Node = { tile: number; bat: number; prev: Node | null; depth: number; ahead: number };
  let layer: Node[] = [{ tile: s.pos, bat: s.battery, prev: null, depth: 0, ahead: 0 }];
  let best: Node | null = null;
  for (let d = 0; d < horizon && layer.length; d++) {
    const next = new Map<number, Node>();
    for (const n of layer) {
      for (const to of [...nsNeighbours(floor.grid, n.tile), n.tile]) {
        const bat = n.bat || to === floor.battery ? 1 : 0;
        const node: Node = { tile: to, bat, prev: n, depth: d + 1, ahead: n.ahead + left(to, bat) };
        if (bat && to === floor.exit) {
          if (!best || node.ahead < best.ahead) best = node;
          continue;
        }
        if (nsSeenAt(floor, s.lv, beat0 + d + 1, to)) continue;
        const k = to * 2 + bat;
        const had = next.get(k);
        if (!had || node.ahead < had.ahead) next.set(k, node);
      }
    }
    layer = [...next.values()];
    if (best) break;
  }
  if (!best) {
    let bestCost = Infinity;
    for (const n of layer) {
      const cost = left(n.tile, n.bat) * 1000 + n.ahead;
      if (cost < bestCost) {
        best = n;
        bestCost = cost;
      }
    }
  }
  const out: number[] = [];
  for (let n: Node | null = best; n && n.prev; n = n.prev) out.push(n.tile);
  return out.reverse();
}

export function nightshiftBotEvents(seed: number, level: Level, kit: NsKit, runSeed = 1): ArcadeInputEvent[] {
  if (kit === "nothing") return [];
  if (kit === "perfect") return nightshiftOracleEvents(seed, level);
  const rng = seededRng(saltSeed(seed ^ runSeed, `ns-${kit}`));
  let s = nsInit(seed, level);
  const events: ArcadeInputEvent[] = [];
  const bot = kit === "random" || kit === "rush" ? null : NS_BOTS[kit];
  let queue: number[] = [];
  let blundering = 0;
  while (!s.ended) {
    const t = s.tick + 1;
    let e: ArcadeInputEvent | null = null;
    const beatTick = (s.fTick + 1) % NS_BEAT === 0;
    const floor = s.floors[s.fi]!;
    if (kit === "random") {
      if (t % 30 === 0) e = go(t, rng.below(NS_COLS), rng.below(NS_ROWS));
    } else if (kit === "rush") {
      if (beatTick) {
        const goal = s.battery ? floor.exit : floor.battery;
        if (s.target !== goal) e = go(t, nsCol(goal), nsRow(goal));
      }
    } else if (bot && beatTick) {
      const beat = (s.fTick + 1) / NS_BEAT;
      if (beat % bot.decideEvery === 0 || queue.length === 0) {
        if (blundering > 0) blundering -= 1;
        else if (rng.next() < bot.blunder) blundering = 2;
        queue = blundering > 0 ? [] : plan(s, bot.horizon);
      }
      let tile: number;
      if (blundering > 0) tile = nsStepToward(floor.grid, s.pos, s.battery ? floor.exit : floor.battery);
      else tile = queue.shift() ?? s.pos;
      if (tile !== s.target) e = go(t, nsCol(tile), nsRow(tile));
    }
    if (e) events.push(e);
    const before = s.fi;
    s = nsStep(s, e);
    if (s.fi !== before || s.pos === s.floors[s.fi]?.start) queue = queue.length && s.fi === before ? queue : [];
  }
  return events;
}

export function nightshiftBotRun(seed: number, level: Level, kit: NsKit, runSeed = 1) {
  return phoneRun(seed, level, nightshiftBotEvents(seed, level, kit, runSeed));
}
