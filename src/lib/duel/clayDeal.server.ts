/**
 * Pull!'s deal from clayRev 14 (the agreed gameplay, 22 Dec 2026; docs/gameplay/games/clayshoot.md): a seed is dealt only
 * when a person's own pace (CLAY_AGREED's reactTicks and moveTicks), reloading only for what the next-group sign shows,
 * earns 200 on it whichever clay of each pair is shot first. The whole minute is played through the game itself, so the
 * launches, the reloads, the aim and the birds are proved together. Server only.
 */
import {
  clayBarrelOf, clayGameFor, clayNextGroup, CLAY_AGREED, CLAY_FLYING, CLAY_HIT, CLAY_INPUT_RELOAD, CLAY_INPUT_SHOT, CLAY_REV_AGREED, CLAY_REV_BARREL, CLAY_REV_BODY, CLAY_SHELLS, CLAY_TALL_H, CLAY_W, clayGravity,
  type ClayLevel,
} from "@/lib/arcade/clayShoot";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { NORMAL, type Level } from "@/lib/levels/levels";
import { PULL_AGREED_LEVELS, PULL_PACE2_LEVELS, PULL_PACE_LEVELS } from "@/lib/levels/speedLevels";
import { dealPinned } from "./dealEra";
import { levelPace2Live, levelPaceLive } from "./levelPace";
import { speedPreAgreedPinned } from "./speedGameplay";
import type { PuzzleData } from "./types";

/**
 * Every input of the proof's player. `secondFirst`: the later clay of each pair is shot first. `eager`: reloads after
 * every shot at a single whatever comes next (clayshoot-agreed-check compares the two).
 */
export function clayRoute(seed: number, level: ClayLevel | null, secondFirst = false, eager = false, late = 0, rev: number = CLAY_REV_BODY): { inputs: ArcadeInputEvent[]; score: number } {
  const game = clayGameFor(rev, level);
  let state = game.init(seed);
  const inputs: ArcadeInputEvent[] = [];
  const { launch, vx } = state.schedule;
  const { groups } = state.ag!;
  const gravity = clayGravity(state);
  let free = 0;
  while (!game.isOver(state)) {
    const t = state.tick + 1;
    const gun = clayBarrelOf(state)!;
    const loading = gun.rl >= 0 && t < gun.rl;
    const shells = gun.rl >= 0 && !loading ? CLAY_SHELLS : gun.sh;
    let input: ArcadeInputEvent | null = null;
    // What is still to shoot in the group that is flying, its launches to come included.
    const group = groups.find((g) => g[0]! < state.next && g.some((i) => state.status[i]! <= CLAY_FLYING));
    const left = group?.filter((i) => state.status[i]! <= CLAY_FLYING) ?? [];
    const next = clayNextGroup(state);
    const wanted = left.length || (next?.size ?? 0);
    const lastSingle = state.next > 0 && groups.some((g) => g.length === 1 && state.status[g[0]!] === CLAY_HIT && state.doneTick[g[0]!] === state.tick);
    if (!loading && ((shells < Math.min(CLAY_SHELLS, wanted) && (left.length === 0 || shells === 0)) || (eager && lastSingle))) input = { t, k: CLAY_INPUT_RELOAD, a: 0, b: 0, c: 0, d: 0 };
    else if (!loading && shells > 0 && t >= free && left.length) {
      const order = secondFirst && left.length > 1 && left[1] === group![1] ? [left[1]!] : left;
      const i = order.find((k) => state.status[k] === CLAY_FLYING && t >= launch[k]! + CLAY_AGREED.reactTicks + late);
      if (i !== undefined) {
        const x = Math.round((state.x[i]! + vx[i]!) / 256);
        const y = Math.round((state.y[i]! + state.vy[i]! + gravity) / 256);
        if (x >= 0 && x <= CLAY_W && y >= 0 && y <= CLAY_TALL_H) {
          input = { t, k: CLAY_INPUT_SHOT, a: x, b: y, c: 0, d: 0 };
          free = t + CLAY_AGREED.moveTicks + late;
        }
      }
    }
    if (input) inputs.push(input);
    state = game.step(state, input);
  }
  return { inputs, score: game.score(state) };
}

export const clayProved = (seed: number, level: ClayLevel | null, rev: number = CLAY_REV_BODY): boolean =>
  clayRoute(seed, level, false, false, 0, rev).score === 200 && clayRoute(seed, level, true, false, 0, rev).score === 200;

/** Deals that the proof has already passed, for the case that no other candidate does (clayshoot-agreed-check plays them). */
export const CLAY_PROVED_SEED: Readonly<Record<Level, number>> = { easy: 1000, normal: 1000, hard: 1000, expert: 1000 };
const TRIES = 60;
const nextSeed = (seed: number) => (Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b) & 0x7fffffff;

export function dealClayAgreed(puzzle: PuzzleData, name: Level = NORMAL): PuzzleData {
  if (puzzle.type !== "clayshoot" || puzzle.clayRev !== CLAY_REV_BARREL || speedPreAgreedPinned()) return puzzle;
  const level = name === NORMAL ? null : structuredClone((levelPace2Live() ? PULL_PACE2_LEVELS : levelPaceLive() ? PULL_PACE_LEVELS : PULL_AGREED_LEVELS)[name as keyof typeof PULL_AGREED_LEVELS]);
  const rev = dealPinned("clayPreBody") ? CLAY_REV_AGREED : CLAY_REV_BODY;
  const base = { ...puzzle, ...(level ? { pullLevel: level } : {}), clayRev: rev };
  let seed = puzzle.seed;
  for (let i = 0; i < TRIES; i++) {
    if (clayProved(seed, level, rev)) return { ...base, seed };
    seed = nextSeed(seed);
  }
  return { ...base, seed: CLAY_PROVED_SEED[name] };
}
