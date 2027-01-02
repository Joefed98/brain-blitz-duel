/**
 * Flail's round plumbing (flailRev 1, Retro, Dec 2026; flailRev 2, 30 Dec 2026; flailRev 3, 1 Jan 2027; docs/arcade-standard/flail.md): the phone sends its thumb's log; the
 * server replays it on the STORED seed (one from the level's proved deal) at the stored level and
 * keeps its own score (makeArcadeRun).
 */
import type { Level } from "@/lib/levels/levels";
import { LEVELS } from "@/lib/levels/levels";
import { flailHot, flailLevelOf, FLAIL_CHECKPOINT_INTERVAL, FLAIL_CHECKPOINT_KEYS, FLAIL_LEVELS, FLAIL_REV, FLAIL_REV_DEALT, FLAIL_REV_FAIR, type FlailCheckpoint } from "@/lib/arcade/flail";
import { BALL_CHAIN, BALL_HOME, FLAIL_THROW_LEVELS } from "@/lib/arcade/flailThrow";
import { flailAnyCheckpoint, flailAnyGameFor, flailAnyParts, isFlailThrow, type FlailAnyState } from "@/lib/arcade/flailGame";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

export type { FlailPuzzleData } from "./types";
import type { FlailPuzzleData } from "./types";

export { FLAIL_TIME_MS } from "./types";

const STAMPS: readonly unknown[] = [FLAIL_REV, FLAIL_REV_FAIR, FLAIL_REV_DEALT];
/** A stored puzzle read as Flail's, or null. */
export function flailDealOf(puzzle: unknown): FlailPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "flail" || typeof p["seed"] !== "number" || !Number.isInteger(p["seed"]) || !STAMPS.includes(p["flailRev"])) return null;
  const level = p["level"];
  if (level !== undefined && !(typeof level === "string" && (LEVELS as readonly string[]).includes(level))) return null;
  return p as unknown as FlailPuzzleData;
}

const runs = new Map<string, ReturnType<typeof makeArcadeRun<FlailAnyState, FlailCheckpoint>>>();
function runFor(level?: Level | null, rev: number = FLAIL_REV) {
  const lv = flailLevelOf(level);
  const key = `${rev}:${lv}`;
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<FlailAnyState, FlailCheckpoint>({ tag: "flail", game: flailAnyGameFor(lv, rev), checkpoint: flailAnyCheckpoint, keys: FLAIL_CHECKPOINT_KEYS, interval: FLAIL_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

export const encodeFlailRun = runFor("normal").encode;
export const decodeFlailRun = runFor("normal").decode;

export interface FlailResult extends FlatReplay<FlailAnyState, FlailCheckpoint> {
  /** The last wave cleared (the boss is down). */
  cleared: boolean;
  killed: number;
  total: number;
  /** Swings that wrecked four or more and the most in one swing; on flailRev 3 throws that wrecked five or more, out and home, and the most in one. */
  bigs: number;
  bestSwing: number;
  /** flailRev 3: how many times the ball was thrown (0 on the older stamps). */
  throws: number;
  shields: number;
  maxShields: number;
  /** The wave the run ended in, 1 to 6. */
  wave: number;
  /** What took the last shield (flail.ts's HURT_*), 0 if the shields held. */
  cause: number;
  parts: StdPart[];
}

const facts = (s: FlailAnyState) => {
  const own = isFlailThrow(s) ? { bigs: s.cuts, bestSwing: s.best, throws: s.throws, maxShields: FLAIL_THROW_LEVELS[s.plan.level].shields } : { bigs: s.bigs, bestSwing: s.bestSwing, throws: 0, maxShields: FLAIL_LEVELS[s.plan.level].shields };
  return { cleared: s.ended === 1, killed: s.killed, total: s.plan.total, ...own, shields: s.shields, wave: s.wave + 1, cause: s.ended === 2 ? s.cause : 0, parts: flailAnyParts(s) ?? [] };
};

/** The single place a Flail score is worked out. `observe` (display only) sees every state the replay steps to. */
export function replayFlailRun(seed: number, raw: string, level?: Level | null, observe?: (state: FlailAnyState) => void, rev: number = FLAIL_REV): FlailResult {
  const r = runFor(level, rev).replay(seed, raw, observe);
  return { ...r, ...facts(r.state) };
}

/* ============================ The reveal's run picture ============================ */

export interface FlailMark {
  tick: number;
  x: number;
  y: number;
  /** The wreck's kind, or what did the damage. */
  n: number;
}
export interface FlailLoop {
  out: (readonly [number, number])[];
  home: (readonly [number, number])[];
  cut: number;
  hot: boolean;
}
/** The run as the reveal draws it (display only; the score is the replay's own). */
export interface FlailRunSummary extends FlailResult {
  /** The ball's path [x, y, hot 0/1], every third tick (whole world px). */
  path: (readonly [number, number, number])[];
  /** flailRev 3: each throw as its own path, whole world px: out, then home, and the ships it wrecked. */
  loops: FlailLoop[];
  wrecks: FlailMark[];
  hurts: FlailMark[];
  bigMarks: FlailMark[];
}
export function flailRunSummary(seed: number, raw: string, level?: Level | null, rev: number = FLAIL_REV): FlailRunSummary {
  const path: [number, number, number][] = [];
  const wrecks: FlailMark[] = [];
  const hurts: FlailMark[] = [];
  const bigMarks: FlailMark[] = [];
  const hot = FLAIL_LEVELS[flailLevelOf(level)].hot;
  const loops: FlailLoop[] = [];
  let away = false;
  const r = replayFlailRun(seed, raw, level, (s) => {
    if (isFlailThrow(s)) {
      if (s.tick % 3 === 0) path.push([s.bx >> 8, s.by >> 8, s.mode !== BALL_CHAIN && s.hot ? 1 : 0]);
      if (s.mode !== BALL_CHAIN) {
        if (!away) loops.push({ out: [], home: [], cut: 0, hot: s.hot === 1 });
        const loop = loops.at(-1)!;
        loop.cut = s.cut;
        if (s.age % 3 === 0 || s.age < 2) loop[s.mode === BALL_HOME ? "home" : "out"].push([s.bx >> 8, s.by >> 8]);
      }
      away = s.mode !== BALL_CHAIN;
    } else if (s.tick % 3 === 0) path.push([s.bx >> 8, s.by >> 8, (rev >= FLAIL_REV_FAIR ? flailHot(s) : s.speed >= hot) ? 1 : 0]);
    for (let i = s.events.length - 1; i >= 0 && s.events[i]!.t === s.tick; i--) {
      const e = s.events[i]!;
      const mark = { tick: e.t, x: e.x >> 8, y: e.y >> 8, n: e.n };
      if (e.k === "kill") wrecks.push(mark);
      else if (e.k === "hurt") hurts.push(mark);
      else if (e.k === "big" || e.k === "cut") bigMarks.push(mark);
    }
  }, rev);
  return { ...r, path, loops, wrecks, hurts, bigMarks };
}
