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
  NS2, NS_BEAT, NS_COLS, NS_ROWS, nsCarried, nsCol, nsDistances, nsGridAt, nsInit, nsModeAt, nsNeighbours, nsRow, nsSeenAt, nsStep, nsStepToward, nsWalkBeats, type NsState,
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

/** shiftRev 2's plan: the same look ahead with its doors, shutters, conveyors and lights (the tile to step onto each beat). */
function heistPlan(s: NsState, horizon: number): number[] {
  const floor = s.floors[s.fi]!;
  const toGold = nsWalkBeats(floor, false, floor.battery);
  const toExit = nsWalkBeats(floor, true, floor.exit);
  const far = 400;
  const left = (tile: number, since: number) => (since >= 0 ? (toExit[tile]! < 0 ? far : toExit[tile]!) : (toGold[tile]! < 0 ? far : toGold[tile]!) + toExit[floor.battery]!);
  const beat0 = Math.trunc(s.fTick / NS_BEAT);
  type Node = { tile: number; since: number; to: number; prev: Node | null; ahead: number };
  let layer: Node[] = [{ tile: s.pos, since: s.battery ? Math.min(NS2.warm, beat0 - s.takenBeat!) : -1, to: -1, prev: null, ahead: 0 }];
  let best: Node | null = null;
  for (let d = 0; d < horizon && layer.length && !best; d++) {
    const next = new Map<number, Node>();
    const b = beat0 + d + 1;
    for (const n of layer) {
      const had = n.since >= 0;
      for (const to of [...nsNeighbours(nsGridAt(floor, b, had), n.tile), n.tile]) {
        const tile = nsCarried(floor, to);
        const since = had ? Math.min(NS2.warm, n.since + 1) : tile === floor.battery ? 0 : -1;
        const node: Node = { tile, since, to, prev: n, ahead: n.ahead + left(tile, since) };
        if (since >= 0 && tile === floor.exit) {
          if (!best || node.ahead < best.ahead) best = node;
          continue;
        }
        const mode = nsModeAt(since);
        if (nsSeenAt(floor, s.lv, b, tile, mode) || (to !== tile && nsSeenAt(floor, s.lv, b, to, mode))) continue;
        const k = tile * 100 + since + 1;
        const had2 = next.get(k);
        if (!had2 || node.ahead < had2.ahead) next.set(k, node);
      }
    }
    layer = [...next.values()];
  }
  if (!best) {
    let cost = Infinity;
    for (const n of layer) {
      const c = left(n.tile, n.since) * 1000 + n.ahead;
      if (c < cost) {
        best = n;
        cost = c;
      }
    }
  }
  const out: number[] = [];
  for (let n: Node | null = best; n && n.prev; n = n.prev) out.push(n.to);
  return out.reverse();
}

/** A plan from `s` looking `horizon` beats ahead: the tiles to stand on at the next beats. */
export function plan(s: NsState, horizon: number): number[] {
  if (s.rev >= 2) return heistPlan(s, horizon);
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

export function nightshiftBotEvents(seed: number, level: Level, kit: NsKit, runSeed = 1, rev = 1): ArcadeInputEvent[] {
  if (kit === "nothing") return [];
  if (kit === "perfect") return nightshiftOracleEvents(seed, level, rev);
  const rng = seededRng(saltSeed(seed ^ runSeed, `ns-${kit}`));
  let s = nsInit(seed, level, rev);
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
      if (blundering > 0) tile = rev >= 2 ? (s.battery ? floor.exit : floor.battery) : nsStepToward(floor.grid, s.pos, s.battery ? floor.exit : floor.battery);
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

export function nightshiftBotRun(seed: number, level: Level, kit: NsKit, runSeed = 1, rev = 1) {
  return phoneRun(seed, level, nightshiftBotEvents(seed, level, kit, runSeed, rev), rev);
}
