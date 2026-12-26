/**
 * Rummy Rush's round plumbing (Dec 2026, rummyRev 1; the first half: written, unregistered): the stored puzzle, the
 * phone's run encoding, the server replay and the grade. The phone sends its move log; the server replays it on the
 * STORED seed and level and keeps its own score (makeArcadeRun), exactly as the other Cards & Board games do.
 *
 * Standalone for now: Rummy Rush is not in the PuzzleData union, the registry or grade.ts's switch. The second half adds
 * a `case "rummy"` that calls `gradeRummyAnswer` (or inlines it as golfsol's case does).
 */
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";
import type { Graded } from "./resultShape";
import {
  RUMMY_CHECKPOINT_INTERVAL,
  RUMMY_CHECKPOINT_KEYS,
  RUMMY_HAND,
  RUMMY_OUT,
  RUMMY_REV,
  RUMMY_REV_PAR,
  rummyCheckpoint,
  rummyGameAt,
  rummyArrange,
  rummyMeldedForScore,
  type RummyCheckpoint,
  type RummyState,
} from "@/lib/arcade/cards/rummy";
import { RUMMY_LEVELS, RUMMY_LEVELS_V2, rummyLevelOf, type RummyLevelName } from "@/lib/arcade/cards/rummyLevels";
import { dealPinned } from "./dealEra";

export interface RummyPuzzleData {
  type: "rummy";
  /** The room seed salted by type (generate.server.ts `gameSeed`); the sim picks the level's bank deal from it. */
  seed: number;
  /** 1: the first rules, born on the arcade scoring standard. 2 (22 Dec 2026): combined cards and the deal's turn par. */
  rummyRev?: number;
  /** Absent: Normal. */
  level?: "easy" | "hard" | "expert";
  timeLimitMs?: number;
}

export function isRummyPuzzle(puzzle: unknown): puzzle is RummyPuzzleData {
  const p = puzzle as Partial<RummyPuzzleData> | null | undefined;
  return !!p && p.type === "rummy" && typeof p.seed === "number";
}

/** The stored puzzle as a Rummy Rush deal, or null (reads cleanly before the PuzzleData union has it). */
export function rummyDealOfPuzzle(puzzle: unknown): RummyPuzzleData | null {
  return isRummyPuzzle(puzzle) ? (puzzle as RummyPuzzleData) : null;
}

/** The round's clock: the level's run plus 3 s for the last move to reach the server (as the other card games). */
export function rummyTimeLimitMs(level?: string | null, rev?: number | null): number {
  const row = rummyLevelOf(level);
  return ((rev ?? RUMMY_REV) >= RUMMY_REV_PAR ? RUMMY_LEVELS_V2[row.name] : row).runS * 1_000 + 3_000;
}

/** The deal: one stored puzzle a round (the second half's generatePuzzle branch calls this with `gameSeed(type, context)`). */
export function generateRummy(seed: number, level?: RummyLevelName | null): RummyPuzzleData {
  const row = rummyLevelOf(level);
  // rummyRev 2 (22 Dec 2026): its own deals, the turn par. Checks written for rummyRev 1 pin rummyPrePar.
  const rummyRev = dealPinned("rummyPrePar") ? RUMMY_REV : RUMMY_REV_PAR;
  return {
    type: "rummy",
    seed: seed >>> 0,
    rummyRev,
    ...(row.name !== "normal" ? { level: row.name } : {}),
    timeLimitMs: rummyTimeLimitMs(row.name, rummyRev),
  };
}

const RUNS = new Map<string, ReturnType<typeof makeArcadeRun<RummyState, RummyCheckpoint>>>();
function runAt(level?: string | null, rev?: number | null) {
  const name = rummyLevelOf(level).name;
  const key = `${name}/${(rev ?? RUMMY_REV) >= RUMMY_REV_PAR ? RUMMY_REV_PAR : RUMMY_REV}`;
  let r = RUNS.get(key);
  if (!r) {
    r = makeArcadeRun<RummyState, RummyCheckpoint>({ tag: "rummy", game: rummyGameAt(name, rev), checkpoint: rummyCheckpoint, keys: RUMMY_CHECKPOINT_KEYS, interval: RUMMY_CHECKPOINT_INTERVAL });
    RUNS.set(key, r);
  }
  return r;
}

export const encodeRummyRun = runAt(null).encode;
export const decodeRummyRun = runAt(null).decode;
/** A level's encoder (the wire format is the same at every level; the run length differs). */
export function encodeRummyRunAt(level?: string | null, rev?: number | null) {
  return runAt(level, rev).encode;
}

/**
 * One turn of the run, from the server's replay (display only: the reveal's turn strip): where the card came from
 * (0 the stock, 1 the discard pile), the card thrown, and the cards in melds after the discard (7 on going out).
 */
export type RummyTurn = [from: number, threw: number, melded: number];

export interface RummyResult extends FlatReplay<RummyState, RummyCheckpoint> {
  melded: number;
  out: boolean;
  turns: number;
  finishSeconds: number;
  pileDraws: number;
  /** Every completed turn, in order (the replay's own states, observed; never changes the score). */
  turnLog: RummyTurn[];
}

/** Reads a stored turn log back (the round's extra), or null when it is missing or malformed. */
export function rummyTurnLogOf(value: unknown): RummyTurn[] | null {
  if (!Array.isArray(value)) return null;
  const ok = value.every((t) => Array.isArray(t) && t.length === 3 && t.every((n) => Number.isInteger(n)));
  return ok ? (value as RummyTurn[]) : null;
}

/** The single place a Rummy Rush score is worked out (no stamp: rummyRev 1; a level deal on its level's game). */
export function replayRummyRun(seed: number, raw: string, rev?: number | null, level?: string | null): RummyResult {
  const turnLog: RummyTurn[] = [];
  let prev: RummyState | null = null;
  const r = runAt(level, rev).replay(seed, raw, (state) => {
    if (prev && state.turns > prev.turns) {
      const threw = state.pile[state.pile.length - 1]!;
      turnLog.push([prev.drew, threw, state.ended === RUMMY_OUT ? RUMMY_HAND : Math.min(RUMMY_HAND, rummyArrange(state.rest).melded)]);
    }
    prev = state;
  });
  const s = r.state;
  const out = s.ended === RUMMY_OUT;
  return { ...r, melded: rummyMeldedForScore(s), out, turns: s.turns, finishSeconds: out ? Math.round((s.finishTick / 60) * 10) / 10 : 0, pileDraws: s.pileDraws, turnLog };
}

/** The answer as `gradeAnswer` returns it, for the second half's one-line dispatch. */
export function gradeRummyAnswer(puzzle: unknown, answer: string, replayed?: RummyResult): Graded {
  if (!isRummyPuzzle(puzzle)) throw new Error("not a Rummy Rush puzzle");
  const run = replayed ?? replayRummyRun(puzzle.seed, answer, puzzle.rummyRev, puzzle.level);
  return {
    answer,
    isCorrect: run.out,
    score: run.score,
    reactionAvgMs: null,
    correctCount: run.melded,
    errors: null,
    extra: {
      rummyRev: puzzle.rummyRev ?? RUMMY_REV,
      ...(puzzle.level ? { level: puzzle.level } : {}),
      melded: run.melded,
      hand: RUMMY_HAND,
      out: run.out,
      turns: run.turns,
      // rummyRev 2: the deal's turn par.
      ...(run.state.par !== undefined ? { par: run.state.par } : {}),
      pileDraws: run.pileDraws,
      // The reveal's turn strip (display only): [from, card thrown, cards in melds after it] a turn, from the replay.
      turnLog: run.turnLog,
      // The seven that counted and the leftover points (display only: the reveal's final table).
      rest: run.state.ended === RUMMY_OUT ? run.state.hand : run.state.rest,
      finishSeconds: run.finishSeconds,
      endedSeconds: run.endedSeconds,
      flagged: run.flagged,
      clientLag: run.clientLag,
      clientTick: run.clientTick,
      desyncTick: run.desyncTick,
      inputs: decodeRummyRun(answer).events.length,
      claimedScore: decodeRummyRun(answer).claimedScore,
      ...(run.reason ? { reason: run.reason } : {}),
    },
    storedMs: 0,
  };
}

/** Every level's name, Normal first (the checks and the kit report walk them). */
export const RUMMY_LEVEL_ORDER: readonly RummyLevelName[] = ["normal", "easy", "hard", "expert"];
export { RUMMY_LEVELS };
