/**
 * The Divide's round plumbing (divideRev 1, 2 and 3, Joulz; docs/arcade-standard/divide.md): the phone sends its swipe
 * log; the server replays it on the STORED seed (a seed from the level's proved deal, divideDeal.server.ts) at the
 * stored level and keeps its own score (makeArcadeRun). `divideDealOf` reads a stored puzzle defensively (the stage and
 * reveal accept any puzzle).
 */
import type { Level } from "@/lib/levels/levels";
import { LEVELS } from "@/lib/levels/levels";
import {
  divideCheckpoint, divideGameFor, divideGridAt, divideLevelOf, divideStdParts, divideWon, dividePct, DIVIDE_CHECKPOINT_INTERVAL, DIVIDE_CHECKPOINT_KEYS, DIVIDE_REV, DIVIDE_REV_CAGE, DIVIDE_REV_DEEP,
  type DivideCheckpoint, type DivideLoop, type DivideState,
} from "@/lib/arcade/divide";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { isDivide3, type Divide3State } from "@/lib/arcade/divide3";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

export type { DividePuzzleData } from "./types";
import type { DividePuzzleData } from "./types";

/** The round's clock: divideRev 3's 75 s run + 3 s (kept in types.ts with the other clocks). */
export { DIVIDE_TIME_MS } from "./types";

/** A stored puzzle read as The Divide's, or null. */
export function divideDealOf(puzzle: unknown): DividePuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "divide" || typeof p["seed"] !== "number" || !Number.isInteger(p["seed"]) || (p["divideRev"] !== DIVIDE_REV && p["divideRev"] !== DIVIDE_REV_DEEP && p["divideRev"] !== DIVIDE_REV_CAGE)) return null;
  const level = p["level"];
  if (level !== undefined && !(typeof level === "string" && (LEVELS as readonly string[]).includes(level))) return null;
  return p as unknown as DividePuzzleData;
}

/** The open cells a run's percentages are of (divideRev 3: less the deal's solid blocks). */
export const divideFieldOf = (s: DivideState): number => (isDivide3(s) ? (s as Divide3State).field : divideGridAt(s.rev).field);

const runs = new Map<string, ReturnType<typeof makeArcadeRun<DivideState, DivideCheckpoint>>>();
function runFor(level?: Level | null, rev: number = DIVIDE_REV) {
  const lv = divideLevelOf(level);
  const key = `${rev}:${lv}`;
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<DivideState, DivideCheckpoint>({ tag: "divide", game: divideGameFor(lv, rev), checkpoint: divideCheckpoint, keys: DIVIDE_CHECKPOINT_KEYS, interval: DIVIDE_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

export const encodeDivideRun = runFor("normal").encode;
export const decodeDivideRun = runFor("normal").decode;

export interface DivideResult extends FlatReplay<DivideState, DivideCheckpoint> {
  /** Percent of the field claimed (whole) and the cells. */
  pct: number;
  land: number;
  /** The target reached and not out of lives. */
  won: boolean;
  cuts: number;
  beacons: number;
  chainPts: number;
  loops: readonly DivideLoop[];
  /** divideRev 3: sparks caged, cuts brought home alight, and the biggest cut (percent). Absent before it. */
  cages?: number;
  saves?: number;
  biggest?: number;
  parts: StdPart[];
}

/** The single place a Divide score is worked out. `observe` (display only) sees every state the replay steps to. */
export function replayDivideRun(seed: number, raw: string, level?: Level | null, observe?: (state: DivideState) => void, rev: number = DIVIDE_REV): DivideResult {
  const r = runFor(level, rev).replay(seed, raw, observe);
  const s = r.state;
  return {
    ...r,
    pct: dividePct(s.land, divideFieldOf(s)),
    land: s.land,
    won: divideWon(s),
    cuts: s.cuts,
    beacons: s.beacons,
    chainPts: s.chainPts,
    loops: s.loops,
    ...(isDivide3(s)
      ? { cages: (s as Divide3State).cages, saves: (s as Divide3State).saves, biggest: dividePct(s.loops.reduce((n, l) => Math.max(n, l.n), 0), divideFieldOf(s)) }
      : {}),
    parts: divideStdParts(s) ?? [],
  };
}

/** A near miss on the reveal's board (whole world px) and the loop it was on. */
export interface DivideNearMark {
  tick: number;
  x: number;
  y: number;
}

/** The run as the reveal draws it (display only; the score is the replay's own). */
export interface DivideRunSummary extends DivideResult {
  nearMarks: DivideNearMark[];
  cutMarks: DivideNearMark[];
}

/** The stored run replayed through the real sim for the reveal's board. Never a grade: the score is the replay's. */
export function divideRunSummary(seed: number, raw: string, level?: Level | null, rev: number = DIVIDE_REV): DivideRunSummary {
  const nearMarks: DivideNearMark[] = [];
  const cutMarks: DivideNearMark[] = [];
  let nears = 0;
  let cuts = 0;
  const r = replayDivideRun(seed, raw, level, (s) => {
    if (s.nears > nears) {
      const p = s.pops[s.pops.length - 1];
      if (p && p.k === 3) nearMarks.push({ tick: s.tick, x: p.x, y: p.y });
    }
    if (s.cuts > cuts) {
      // divideRev 3 can lose a life on your own land (the patrol), with no wire to mark.
      const hit = isDivide3(s) ? (s as Divide3State).hit : null;
      if (hit) cutMarks.push({ tick: s.tick, x: hit.x >> 8, y: hit.y >> 8 });
      else if (s.cut) cutMarks.push({ tick: s.tick, x: s.cut.x, y: s.cut.y });
    }
    nears = s.nears;
    cuts = s.cuts;
  }, rev);
  return { ...r, nearMarks, cutMarks };
}
