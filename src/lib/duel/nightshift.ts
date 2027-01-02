/**
 * Night Shift round plumbing (shiftRev 1, Dec 2026, first half; docs/arcade-standard/nightshift.md): the phone sends its
 * input log; the server replays it on the STORED seed (a seed from the level's proved deal, nightshiftDeal.server.ts) and
 * keeps its own score (makeArcadeRun). The stage reads a stored puzzle through `nightshiftDealOf`. shiftRev 2 (22 Dec 2026)
 * is the bank heist: the same log, clocks and grade, on its own floors, deal and score words.
 */
import { isLevel, type Level } from "@/lib/levels/levels";
import {
  NS_CHECKPOINT_INTERVAL, NS_CHECKPOINT_KEYS, NS_LEVELS, SHIFT_REV, SHIFT_REV_HEIST, SHIFT_REV_PACE, nightshiftGameFor, nightshiftStdParts, nsCheckpoint, nsLevelOf,
  type NsCheckpoint, type NsState,
} from "@/lib/arcade/nightshift";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";
import type { Graded } from "./resultShape";

export interface NightshiftPuzzleData {
  type: "nightshift";
  seed: number;
  shiftRev: 1 | 2 | 3;
  /** Absent at Normal (every Normal deal carries no level). */
  level?: Level;
  /** The round's clock at the deal's level (the run plus 3 s). */
  timeLimitMs?: number;
}

/** The round's clock at a level: the run plus 3 s, as the other arcade games. */
export function nightshiftTimeMs(level?: Level | null): number {
  return (NS_LEVELS[nsLevelOf(level)].runTicks / 60) * 1000 + 3_000;
}

/** A stored puzzle read as Night Shift's, or null (the stage's guard while the type is not in PuzzleData). */
export function nightshiftDealOf(puzzle: unknown): NightshiftPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "nightshift" || (p["shiftRev"] !== SHIFT_REV && p["shiftRev"] !== SHIFT_REV_HEIST && p["shiftRev"] !== SHIFT_REV_PACE)) return null;
  const seed = p["seed"];
  if (typeof seed !== "number" || !Number.isInteger(seed)) return null;
  const level = p["level"];
  if (level !== undefined && (!isLevel(level) || level === "normal")) return null;
  const timeLimitMs = p["timeLimitMs"];
  return { type: "nightshift", seed, shiftRev: p["shiftRev"], ...(level ? { level } : {}), ...(typeof timeLimitMs === "number" ? { timeLimitMs } : {}) };
}

const runs = new Map<string, ReturnType<typeof makeArcadeRun<NsState, NsCheckpoint>>>();
function runFor(level?: Level | null, rev: number = SHIFT_REV) {
  const name = nsLevelOf(level);
  let r = runs.get(`${name}|${rev}`);
  if (!r) {
    r = makeArcadeRun<NsState, NsCheckpoint>({
      tag: "nightshift", game: nightshiftGameFor(name, rev), checkpoint: nsCheckpoint, keys: NS_CHECKPOINT_KEYS, interval: NS_CHECKPOINT_INTERVAL,
    });
    runs.set(`${name}|${rev}`, r);
  }
  return r;
}

/** The wire format is the same at every level and on every stamp. */
export const encodeNightshiftRun = runFor("normal").encode;
export const decodeNightshiftRun = runFor("normal").decode;

export interface NightshiftResult extends FlatReplay<NsState, NsCheckpoint> {
  floors: number;
  seen: number;
  unseenFloors: number;
  finishTick: number;
  /** The clearing time, s to a tenth (0 when not cleared). */
  finishSeconds: number;
  parTicks: number;
  parts: StdPart[];
}

/** The single place a Night Shift score is worked out. */
export function replayNightshiftRun(seed: number, raw: string, level?: Level | null, observe?: (state: NsState) => void, rev: number = SHIFT_REV): NightshiftResult {
  const r = runFor(level, rev).replay(seed, raw, observe);
  const s = r.state;
  return { ...r, floors: Math.min(s.fi, 3), seen: s.seen, unseenFloors: s.unseenFloors, finishTick: s.finishTick, finishSeconds: s.finishTick ? Math.round((s.finishTick / 60) * 10) / 10 : 0, parTicks: s.parTicks, parts: nightshiftStdParts(s) };
}

/** The server's grade: the replay's own score, and the run's facts for the reveal and the round summary. */
export function gradeNightshiftAnswer(puzzle: unknown, answer: string, replayed?: NightshiftResult): Graded {
  const deal = nightshiftDealOf(puzzle);
  if (!deal) throw new Error("not a Night Shift puzzle");
  const run = replayed ?? replayNightshiftRun(deal.seed, answer, deal.level, undefined, deal.shiftRev);
  const s = run.state;
  return {
    answer,
    isCorrect: run.floors >= 3,
    score: run.score,
    reactionAvgMs: null,
    correctCount: run.floors,
    errors: null,
    extra: {
      shiftRev: deal.shiftRev,
      ...(deal.level ? { level: deal.level } : {}),
      floors: run.floors,
      seen: run.seen,
      unseenFloors: run.unseenFloors,
      steps: s.steps,
      // shiftRev 2: the bars held or carried out at the end.
      ...(deal.shiftRev >= SHIFT_REV_HEIST ? { bars: run.floors + (s.battery && run.floors < 3 ? 1 : 0) } : {}),
      // The tick each floor was cleared (0 when not), for the reveal's floor strip (display only).
      cleared: [...s.cleared],
      finishSeconds: run.finishSeconds,
      parSeconds: Math.round((run.parTicks / 60) * 10) / 10,
      parts: run.parts,
      flagged: run.flagged,
      clientLag: run.clientLag,
      clientTick: run.clientTick,
      desyncTick: run.desyncTick,
      inputs: decodeNightshiftRun(answer).events.length,
    },
    storedMs: 0,
  };
}
