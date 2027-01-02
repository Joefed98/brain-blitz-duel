/**
 * Stampede's test players (stampede-check, the deal builder, the staged demos): what a thumb would send, tick by tick.
 * `oracle` splits every gate best; the others misjudge, react late and pick the wrong side now and then. `random` drags
 * about and lifts for no reason. Two lazy ones: `sendone` ignores every limit and always leaves a man or two in the gate
 * that adds, the crowd in the other; `wiggle` stays in the middle and only twitches the thumb.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { ST_CHECKPOINT_INTERVAL, ST_EDGE, ST_FAN, ST_GATE, ST_HALF, ST_INPUT, ST_MAN, ST_RUN_TICKS, ST_STEER, ST_TURN, ST_WALL, STAMPEDE_REV, stampedeGameFor, stAt, stBest, stCheckpoint, stCuts, stGateOut, stInit, stPack, stRoad, stStep, stWide, type StRow, type StState } from "../src/lib/arcade/stampede";
import { STAMPEDE_LEVELS } from "../src/lib/arcade/stampedeLevels";
import { encodeStampedeRun } from "../src/lib/duel/stampede";
import type { Level } from "../src/lib/levels/levels";
import { seededRng } from "../src/lib/duel/seededRng";

export type StPlayer = "oracle" | "great" | "good" | "beginner" | "random" | "sendone" | "wiggle";
/** off: how far out it steers (px); wait: ticks to read a row; wrong: wrong side in a hundred; split: tries for the split in a hundred; fan: lifts for the waiting men in a hundred. */
const SKILL = {
  oracle: { off: 0, wait: 0, wrong: 0, split: 100, fan: 100 },
  great: { off: 2, wait: 6, wrong: 1, split: 97, fan: 95 },
  good: { off: 8, wait: 14, wrong: 8, split: 60, fan: 75 },
  beginner: { off: 20, wait: 24, wrong: 25, split: 15, fan: 30 },
  sendone: { off: 0, wait: 0, wrong: 0, split: 100, fan: 100 },
} as const;
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));

export function stampedePlay(seed: number, level: Level, who: StPlayer, luck = 1, rev: number = STAMPEDE_REV): { events: ArcadeInputEvent[]; state: StState } {
  const rng = seededRng(luck * 7919 + seed);
  const road = stRoad(seed, level);
  const speed = STAMPEDE_LEVELS[level].speed;
  const events: ArcadeInputEvent[] = [];
  let s = stInit(seed, level, rev);
  let a = 0;
  let b = 0;
  const gauss = () => rng.next() + rng.next() + rng.next() - 1.5;
  let row = -1;
  let mind = { off: 0, wrong: false, split: true, fan: true, ready: 0 };
  let until = 0;
  while (!s.ended) {
    let x = a;
    let held = 1;
    if (who === "random") {
      if (s.tick >= until) {
        until = s.tick + rng.int(20, 60);
        x = rng.int(-ST_EDGE, ST_EDGE);
        held = rng.below(100) < 65 ? 1 : 0;
      } else held = b;
    } else if (who === "wiggle") {
      if (s.tick % 30 === 1) x = a > 0 ? -8 : 8;
      held = 0;
    } else {
      const K = SKILL[who];
      let j = s.ri;
      while (road.rows[j]?.t === ST_MAN) j++;
      const next = road.rows[j];
      if (next && row !== j) {
        row = j;
        mind = { off: gauss() * K.off, wrong: rng.below(100) < K.wrong, split: rng.below(100) < K.split, fan: rng.below(100) < K.fan, ready: s.tick + K.wait };
      }
      const men = road.rows.slice(s.ri, j);
      if (next && s.tick >= mind.ready && !s.climb) {
        const eta = Math.max(0, Math.ceil((next.z - s.z) / speed));
        const spot = placeFor(s, next, s.tick + eta, mind.split, mind.wrong, who === "sendone");
        x = spot.x + (next.t === ST_WALL ? 0 : mind.off);
        held = spot.f > 0 && eta <= ST_FAN + 2 ? 0 : 1;
        // Waiting men first, while there is still time to be in place for what comes next.
        if (men.length) {
          const spread = stWide(s.n, ST_FAN);
          const near = men.slice(0, 3);
          const mid = (Math.max(...near.map((m) => m.x)) + Math.min(...near.map((m) => m.x))) / 2;
          const lastMan = Math.ceil((men[men.length - 1]!.z - s.z) / speed);
          const go = mind.fan ? 0 : 1;
          const back = Math.abs(mid - spot.x) / ST_STEER + (spot.f > 0 ? 0 : ST_FAN);
          if (eta > back + 3) {
            // Stand as near the next spot as still sweeps up the men in reach.
            const lo = Math.max(...near.map((m) => m.x)) - spread;
            const hi = Math.min(...near.map((m) => m.x)) + spread;
            x = go === 0 && lo <= hi ? Math.max(lo + 2, Math.min(hi - 2, spot.x)) : mid;
            held = go;
          }
          if (lastMan < 0) held = 1;
        }
      }
    }
    // Any thumb moves on a stretch of road; one already in the right place gives a twitch, so its gate counts.
    if (who !== "random" && who !== "wiggle" && !s.climb && s.turn < ST_TURN) {
      const gate = road.rows.slice(s.ri).find((r) => r.t === ST_GATE || r.t === ST_WALL);
      if (gate && gate.z - s.z < speed * 26 && gate.z - s.z > speed * 8) x += x > 0 ? -ST_TURN : ST_TURN;
    }
    x = Math.round(clamp(x, ST_EDGE));
    let e: ArcadeInputEvent | null = null;
    if (x !== a || held !== b) {
      a = x;
      b = held;
      e = { t: s.tick + 1, k: ST_INPUT, a, b, c: 0, d: 0 };
      events.push(e);
    }
    s = stStep(s, e);
  }
  return { events, state: s };
}

/** The best place at a row for a squad of `n` (the same question every tick until the squad or the row changes). */
const spots = new Map<string, { x: number; f: number }>();
function bestSpot(s: StState, row: StRow, at: number, blind: boolean): { x: number; f: number } {
  const key = `${s.seed}|${s.level}|${row.z}|${s.n}|${row.amp ? at : 0}|${blind}`;
  let b = spots.get(key);
  if (!b) {
    if (spots.size > 2_000) spots.clear();
    b = stBest(s.n, blind ? row.gates!.map((g) => ({ k: g.k, v: g.v })) : row.gates!, stCuts(row, at));
    spots.set(key, b);
  }
  return b;
}

/** Where to be when the row arrives: the best split, or one whole gate; clear of a trap. */
function placeFor(s: StState, row: StRow, at: number, split: boolean, wrong: boolean, blind: boolean): { x: number; f: number } {
  if (row.t === ST_WALL) return { x: s.x / 256, f: 0 };
  if (row.t === ST_GATE) {
    const cuts = stCuts(row, at);
    const gates = row.gates!;
    if (split && !wrong) return bestSpot(s, row, at, blind);
    const order = gates.map((g, i) => ({ i, v: stGateOut(g, s.n) })).sort((p, q) => q.v - p.v);
    const g = order[wrong ? order.length - 1 : 0]!.i;
    const r = stPack(s.n);
    const lo = g === 0 ? -ST_HALF : cuts[g - 1]! / 256;
    const hi = g === cuts.length ? ST_HALF : cuts[g]! / 256;
    return { x: g === 0 ? hi - r - 4 : g === cuts.length ? lo + r + 4 : (lo + hi) / 2, f: 0 };
  }
  const mid = stAt(row, at) / 256;
  const r = stPack(s.n) + row.w / 2 + 5;
  const sides = [mid - r, mid + r].sort((p, q) => Math.abs(p - s.x / 256) - Math.abs(q - s.x / 256));
  const x = Math.abs(sides[0]!) <= ST_EDGE ? sides[0]! : Math.abs(sides[1]!) <= ST_EDGE ? sides[1]! : sides[0]!;
  return { x: wrong ? s.x / 256 : x, f: 0 };
}

/** A run nobody touches. */
export const ARCADE_NO_EVENTS: ArcadeInputEvent[] = [];

/** The log the phone would send of these inputs: its checkpoints every ST_CHECKPOINT_INTERVAL ticks and its own score. */
export function stampedeLog(seed: number, level: Level, events: readonly ArcadeInputEvent[], rev: number = STAMPEDE_REV): { raw: string; state: StState } {
  const g = stampedeGameFor(level, rev);
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints = [];
  let s = g.init(seed);
  while (!g.isOver(s) && s.tick < ST_RUN_TICKS) {
    s = g.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % ST_CHECKPOINT_INTERVAL === 0) checkpoints.push(stCheckpoint(s));
  }
  return { raw: encodeStampedeRun({ seed, claimedScore: g.score(s), events: [...events], endTick: s.tick, checkpoints }), state: s };
}
/**
 * The inputs that prove a dealt seed at a revision: the perfect player's, or on stampedeRev 2 its revision 1 run where the player
 * itself sets off for a gate too late (its bigger squad there changes its mind about the men on the way).
 */
export function stampedeProof(seed: number, level: Level, rev: number = STAMPEDE_REV): ArcadeInputEvent[] {
  const { events } = stampedePlay(seed, level, "oracle", 1, rev);
  if (rev === STAMPEDE_REV) return events;
  const game = stampedeGameFor(level, rev);
  return game.score(stampedeLog(seed, level, events, rev).state) === 200 ? events : stampedePlay(seed, level, "oracle").events;
}
/** The perfect player's run as the phone sends it. */
export const stampedeBest = (seed: number, level: Level = "normal", rev: number = STAMPEDE_REV) => stampedeLog(seed, level, stampedeProof(seed, level, rev), rev);
