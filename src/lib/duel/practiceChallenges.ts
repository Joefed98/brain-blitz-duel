/**
 * Practice challenges (6 Nov 2026; the full catalogue since wave 2 C1b, 11 Nov 2026): 261 challenges over the 92 active
 * games (practiceChallenges.data.ts, docs/challenges/catalogue.md), each read only from what the server stores with a
 * graded run. Nothing here changes how a game plays or scores.
 *
 * `evaluateChallenge` is the one checker: the server calls it on its own graded result (src/lib/challenges/
 * challenges.server.ts), never on anything the phone says. The phone uses the same functions only to draw progress.
 *
 *   part   an arcade game on the arcade scoring standard: one of its parts (the reveal line "<Label>: … → N of M",
 *          extra.reveal.lines, built by the server's replay) reaching `max` in a single run;
 *   bonus  a puzzle on the scoring standard: a finish (extra.parts.kind "finish") whose bonus (par or clean,
 *          extra.parts.efficiency) reaches `max`;
 *   speed  the same finish with its speed points (extra.parts.speed) at `max`: solved by the game's "full by" time;
 *   score  one run scoring `score` or more (the bar shows the best run so far);
 *   check  every condition holds in one run (stored fields, reveal lines and tiles; practiceChallenges.data.ts).
 *
 * Every number is the game's own: practice-goals-check proves each against the live specs, the standard's rules and
 * the sims' constants, so a retune that moves one fails the check. Shared and pure; no registry import.
 */
import { isPlayable } from "./catalogue";
import {
  CATALOGUE,
  LIVE_CHALLENGE_LEVELS,
  type ChallengeCond,
  type ChallengeGoal,
  type ChallengeLevel,
  type CmpOp,
  type PracticeChallenge,
} from "./practiceChallenges.data";

export type { ChallengeCond, ChallengeGoal, ChallengeLevel, PracticeChallenge } from "./practiceChallenges.data";
export { LIVE_CHALLENGE_LEVELS } from "./practiceChallenges.data";

/**
 * Games held out of the challenge pool: ones with no recorded real graded runs, so practice-challenges-check can't prove
 * their challenges read fields real runs carry. Empty since 24 Dec 2026 (Joe): Ball Tracker, Three Cups, Top Bins and
 * Turntable, held on 21 Dec, have play kits (scripts/challenge-kits.ts) and are back, their stored completions with them.
 */
export const CHALLENGE_POOL_HELD: readonly string[] = [];

export const PRACTICE_CHALLENGES: readonly PracticeChallenge[] = CATALOGUE.filter((c) => !CHALLENGE_POOL_HELD.includes(c.type));

const BY_ID = new Map(CATALOGUE.map((c) => [c.id, c]));
/** A challenge by id (undefined for an id not in the catalogue). */
export function challengeById(id: string): PracticeChallenge | undefined {
  return BY_ID.get(id);
}

/**
 * Whether a challenge can be completed now: its level is dealt and its game is playable (a retired game's challenges
 * are hidden and count for nothing, 13 Nov 2026; their stored completions stay and return with the game).
 */
export function challengeLive(c: PracticeChallenge): boolean {
  return LIVE_CHALLENGE_LEVELS.includes(c.level) && isPlayable(c.type) && !CHALLENGE_POOL_HELD.includes(c.type);
}

/** Issued by the server only for newly sealed timed challenges. */
export interface ClassicClock {
  rev: 1;
  elapsedMs: number;
  exactPar: boolean;
  correct: boolean;
}

/** A graded run as the server stores it. */
export interface GradedRun {
  classicClock?: ClassicClock | undefined;
  score: number;
  isCorrect?: boolean | undefined;
  reactionAvgMs?: number | null | undefined;
  extra: Record<string, unknown> | null | undefined;
  /** The dealt level (wave 3.5); a run with none is Classic. */
  level?: ChallengeLevel | null;
}

/** A standard part line as the server stores it: "<Label>: <detail> → <points> of <max>". */
const STD_PART_LINE = /^([^:→]+): .* → (-?\d+) of (\d+)$/;

function partLine(extra: Record<string, unknown> | null | undefined, label: string): { points: number; max: number } | null {
  // mahjongRev 6 (22 Dec 2026) and 7 have no Shuffle part: "Clean sweep" (id mahjong.no-shuffle) reads the pairs on the scale it was set on (150 and 20).
  if ((extra?.["mahjongRev"] === 6 || extra?.["mahjongRev"] === 7 || extra?.["mahjongRev"] === 8) && (label === "Pairs" || label === "No shuffles")) {
    const max = label === "Pairs" ? 150 : 20;
    const pairs = Number(extra["pairs"]);
    const of = Number(extra["of"]);
    return of > 0 && pairs >= 0 ? { points: Math.floor((max * Math.min(pairs, of)) / of), max } : null;
  }
  const lines = (extra?.["reveal"] as { lines?: unknown } | undefined)?.lines;
  if (!Array.isArray(lines)) return null;
  for (const line of lines) {
    if (typeof line !== "string") continue;
    const m = STD_PART_LINE.exec(line);
    if (m && m[1] === label) return { points: Math.max(0, Number(m[2])), max: Number(m[3]) };
  }
  return null;
}

/** A value at a dotted path of the stored extra: numbers as they are, booleans as 1 / 0, else null. */
export function extraNumber(extra: Record<string, unknown> | null | undefined, path: string): number | null {
  let v: unknown = extra;
  for (const k of path.split(".")) {
    if (!v || typeof v !== "object") return null;
    v = (v as Record<string, unknown>)[k];
  }
  if (typeof v === "boolean") return v ? 1 : 0;
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function extraArray(extra: Record<string, unknown> | null | undefined, path: string): unknown[] | null {
  let v: unknown = extra;
  for (const k of path.split(".")) {
    if (!v || typeof v !== "object") return null;
    v = (v as Record<string, unknown>)[k];
  }
  return Array.isArray(v) ? v : null;
}

function tileNumber(extra: Record<string, unknown> | null | undefined, label: string): number | null {
  const tiles = (extra?.["reveal"] as { tiles?: unknown } | undefined)?.tiles;
  if (!Array.isArray(tiles)) return null;
  for (const t of tiles) {
    const tt = t as { label?: unknown; value?: unknown } | null;
    if (tt?.label !== label) continue;
    const m = /^\s*(-?\d+)/.exec(String(tt.value ?? ""));
    return m ? Number(m[1]) : null;
  }
  return null;
}

function cmp(a: number, op: CmpOp, b: number): boolean {
  switch (op) {
    case "eq":
      return a === b;
    case "gte":
      return a >= b;
    case "lte":
      return a <= b;
    case "lt":
      return a < b;
    case "gt":
      return a > b;
  }
}

function isFinish(extra: Record<string, unknown> | null | undefined): boolean {
  if (extra?.["standard"] !== 1) return false;
  const parts = extra["parts"] as { kind?: string } | undefined;
  return parts?.kind === "finish";
}

/** One condition on one run: whether it holds, and the measure it read (for the progress bar). */
export function condOn(cond: ChallengeCond, run: GradedRun): { ok: boolean; value: number | null } {
  const extra = run.extra;
  switch (cond.c) {
    case "finish": {
      const ok = isFinish(extra);
      return { ok, value: ok ? 1 : 0 };
    }
    case "score": {
      const v = Number.isFinite(run.score) ? Math.max(0, run.score) : 0;
      return { ok: cmp(v, cond.op, cond.v), value: v };
    }
    case "correct":
      return { ok: run.isCorrect === true, value: run.isCorrect === true ? 1 : 0 };
    case "avgMs": {
      const v = typeof run.reactionAvgMs === "number" && Number.isFinite(run.reactionAvgMs) ? run.reactionAvgMs : null;
      return { ok: v !== null && cmp(v, cond.op, cond.v), value: v };
    }
    case "field": {
      const a = extraNumber(extra, cond.path);
      const b = typeof cond.v === "string" ? extraNumber(extra, cond.v.slice(1)) : cond.v;
      return { ok: a !== null && b !== null && cmp(a, cond.op, b), value: a };
    }
    case "len": {
      const arr = extraArray(extra, cond.path);
      const n = arr ? arr.length : null;
      return { ok: n !== null && cmp(n, cond.op, cond.v), value: n };
    }
    case "all": {
      const arr = extraArray(extra, cond.path);
      const ok = Boolean(arr && arr.length > 0 && arr.every((x) => x === true));
      return { ok, value: ok ? 1 : 0 };
    }
    case "line": {
      const p = partLine(extra, cond.label);
      return { ok: p !== null && cmp(p.points, cond.op, cond.v), value: p ? p.points : null };
    }
    case "full": {
      const p = partLine(extra, cond.label);
      return { ok: p !== null && p.max === cond.max && p.points >= cond.max, value: p ? p.points : null };
    }
    case "tile": {
      const v = tileNumber(extra, cond.label);
      return { ok: v !== null && cmp(v, cond.op, cond.v), value: v };
    }
    case "since": {
      const stamp = extraNumber(extra, cond.path);
      return condOn(stamp !== null && stamp >= cond.from ? cond.then : cond.before, run);
    }
  }
}

/** The condition a check's progress bar follows: `bar`, else the last one with a numeric target. */
function barCond(goal: Extract<ChallengeGoal, { kind: "check" }>): ChallengeCond | null {
  if (goal.bar !== undefined) return goal.all[goal.bar] ?? null;
  for (let i = goal.all.length - 1; i >= 0; i--) {
    const c = goal.all[i]!;
    // A rule that changed with a stamp: the bar follows the dealt stamp's (`then`).
    if (c.c === "since") return c;
    if (c.c === "full" || ((c.c === "score" || c.c === "line" || c.c === "tile" || c.c === "len") && (c.op === "gte" || c.op === "gt")))
      return c;
    if (c.c === "field" && typeof c.v === "number" && (c.op === "gte" || c.op === "gt") && c.v > 1) return c;
  }
  return null;
}

/** The challenge's target on its progress bar (the part's or bonus's maximum, the score needed, or 1 for a yes / no). */
export function challengeTarget(goal: ChallengeGoal): number {
  if (goal.kind === "score") return goal.score;
  if (goal.kind !== "check") return goal.max;
  const found = barCond(goal);
  if (!found) return 1;
  const c = found.c === "since" ? found.then : found;
  if (c.c === "full") return c.max;
  if (c.c === "field") return typeof c.v === "number" ? c.v : 1;
  return "v" in c && typeof c.v === "number" ? c.v : 1;
}

/**
 * Keep the original Classic progress units when the table revisions change the
 * scoring lines. Only the server replay supplies these fields. A missing metric
 * never earns progress. Earlier revisions still read their own reveal lines.
 */
function tableProgress(label: string, extra: Record<string, unknown>): number | null {
  const count = (key: string) => {
    const n = extra[key];
    return typeof n === "number" && Number.isSafeInteger(n) && n >= 0 ? n : null;
  };
  // The old integer falloff awards full credit at the boundary and floors partial credit.
  const falling = (max: number, n: number, full: number, zero: number) =>
    n <= full ? max : n >= zero ? 0 : Math.floor((max * (zero - n)) / (zero - full));
  const finished = extra["finished"] === true;
  if (extra["tripeaksRev"] === 6 || extra["tripeaksRev"] === 7 || extra["tripeaksRev"] === 8 || extra["tripeaksRev"] === 9) {
    // tripeaksRev 8 and 9 have no speed points: their challenge still reads the Hard deal's time (full by 31 s, none at 45 s).
    if (label === "Speed" && (extra["tripeaksRev"] === 8 || extra["tripeaksRev"] === 9)) {
      const seconds = extra["finishSeconds"];
      return finished && typeof seconds === "number" ? falling(25, Math.ceil(seconds), 31, 45) : 0;
    }
    if (label === "Peak tops") return Math.min(3, count("peaks") ?? 0) * 10;
    if (label === "Longest run") return Math.floor((10 * Math.min(6, count("bestRun") ?? 0)) / 6);
    if (label === "Stock par") {
      const turns = count("stockTurns");
      // tripeaksRev 9's figure is a target, 3 to 6 over the deal's fewest already.
      const par = count("stockPar");
      return finished && turns !== null && par !== null && turns <= 23 && par <= 23
        ? falling(20, turns, Math.min(23, par + (extra["tripeaksRev"] === 9 ? 3 : 8)), 23)
        : 0;
    }
  }
  // mahjongRev 6 has no Shuffle: Hard's challenge still reads the clear's time (full by its full-Speed time, none at the buzzer).
  if (extra["mahjongRev"] === 6 && label === "Speed") {
    const seconds = extra["clearedSeconds"];
    return extra["cleared"] === true && typeof seconds === "number" ? falling(30, Math.ceil(seconds), 75, 120) : 0;
  }
  // mahjongRev 7 (26 Dec 2026) runs 75 s in all, so any Hard clear is one "within 75 s".
  if ((extra["mahjongRev"] === 7 || extra["mahjongRev"] === 8) && label === "Speed") return extra["cleared"] === true ? 30 : 0;
  if (extra["freecellRev"] === 7 || extra["freecellRev"] === 8 || extra["freecellRev"] === 9) {
    if (label === "Cards") {
      const home = count("home");
      const sorted = count("sorted");
      // freecellRev 9's Normal has 36 cards, and a finish is every one of them.
      if (extra["freecellRev"] === 9) return finished ? 105 : Math.min(104, Math.floor((105 * (home ?? 0)) / 36));
      if (home === 40 && finished) return 105;
      if (home === null || sorted === null || home >= 40 || sorted > 40 - home) return 0;
      return Math.floor((105 * (2 * home + sorted)) / 80);
    }
    if (label === "Par moves") {
      const moves = count("moves");
      const par = count("par");
      return finished && moves !== null && par !== null && par > 0 ? falling(50, 8 * moves, 9 * par, 12 * par) : 0;
    }
    if (label === "Speed") {
      const seconds = extra["finishSeconds"];
      return finished && typeof seconds === "number" && Number.isFinite(seconds) && seconds > 0
        ? falling(45, Math.round(seconds * 60), (extra["freecellRev"] === 9 ? 28 : 32) * 60, 120 * 60)
        : 0;
    }
  }
  return null;
}

/**
 * What one graded run gives a challenge: the part's or bonus's points, the run's score, the bar's measure, or for a
 * yes / no check 1 when it holds. Read only from the stored score and extra (the server's own grade); a run with no
 * such part reads 0. A check's value counts towards its target only on a run that meets every condition but the bar's
 * (otherwise it reads at most target − 1, so a bar never shows done for a run that didn't complete it).
 */
export function challengeValueOf(goal: ChallengeGoal, score: number, extra: Record<string, unknown> | null | undefined, run?: Partial<GradedRun>): number {
  if (goal.kind === "score") return Number.isFinite(score) ? Math.max(0, score) : 0;
  if (goal.kind === "part") {
    const progress = extra && tableProgress(goal.label, extra);
    if (progress != null) return progress;
    const p = partLine(extra, goal.label);
    return p ? p.points : 0;
  }
  if (goal.kind === "bonus" || goal.kind === "speed") {
    // A puzzle on the scoring standard: only a finish counts.
    if (!isFinish(extra)) return 0;
    const parts = extra!["parts"] as { efficiency?: number; speed?: number };
    const v = goal.kind === "bonus" ? parts.efficiency : parts.speed;
    if (typeof v !== "number" || !Number.isFinite(v)) return 0;
    // A game whose speed part got smaller since the goal was written says its new most (`speedMax`): all of it meets the
    // goal, on the goal's own scale, so a best stored on an older round never counts as done.
    const most = goal.kind === "speed" ? extra!["speedMax"] : undefined;
    if (typeof most === "number" && most < goal.max) return v >= most ? goal.max : Math.min(v, goal.max - 1);
    // The Logic games' newer 30 + 20 split stores its own maximums: read on the goal's scale, so stored bests keep their meaning.
    const of = extra![goal.kind === "bonus" ? "cleanOf" : "speedOf"];
    return Math.max(0, typeof of === "number" && of > 0 ? Math.floor((v * goal.max) / of) : v);
  }
  const full: GradedRun = { score, extra, isCorrect: run?.isCorrect, reactionAvgMs: run?.reactionAvgMs };
  const target = challengeTarget(goal);
  const met = goal.all.every((c) => condOn(c, full).ok);
  if (met) return Math.max(target, barValue(goal, full));
  const v = barValue(goal, full);
  return Math.max(0, Math.min(target - (target > 1 ? 1 : target), v));
}

function barValue(goal: Extract<ChallengeGoal, { kind: "check" }>, run: GradedRun): number {
  const c = barCond(goal);
  if (!c) return goal.all.every((x) => condOn(x, run).ok) ? 1 : 0;
  const v = condOn(c, run).value;
  return v === null ? 0 : Math.max(0, v);
}

/** Whether one run completes a challenge's goal (ignoring its level). */
export function goalMet(goal: ChallengeGoal, run: GradedRun): boolean {
  if (goal.kind === "check") return goal.all.every((c) => condOn(c, run).ok);
  return challengeValueOf(goal, run.score, run.extra) >= challengeTarget(goal);
}

/**
 * The checker: whether one server-graded run completes a challenge, and the value it shows on the bar. A Hard or
 * Expert challenge never completes while its level isn't live, and only on a run dealt at its level.
 */
export function evaluateChallenge(c: PracticeChallenge, run: GradedRun): { met: boolean; value: number } {
  let value = challengeValueOf(c.goal, run.score, run.extra, run);
  const clock = run.classicClock;
  if (clock?.rev === 1 && c.goal.kind === "speed" && (c.id === "target.countdown" || c.id === "sudoku.speed")) {
    // Keep the stored progress scale (35 for Countdown). Never reclassify an old best of 30 as done.
    const required = c.id === "target.countdown" && clock.exactPar ? 30 : c.goal.max;
    const qualifies = clock.correct && run.isCorrect === true && clock.elapsedMs >= 0 &&
      clock.elapsedMs <= c.goal.withinS * 1000 && value >= required;
    const met = qualifies && challengeLive(c) && (run.level ?? "classic") === c.level;
    return { met, value: met ? c.goal.max : Math.min(value, c.goal.max - 1) };
  }
  const level = run.level ?? "classic";
  const met = challengeLive(c) && level === c.level && goalMet(c.goal, run);
  return { met, value };
}

/** The stored fields that say how long a run took (seconds or ms). */
const TIME_FIELDS = ["finishSeconds", "endedSeconds", "raceMs"] as const;

/**
 * A run only the phone timed (the offline queue), as a coin challenge may read it (Joe, 26 Dec 2026): how long it took
 * is the phone's word, so it is left out: the speed points and their part of the score, the reaction average and the
 * run's own times. What was found, cleared or got right stays, so a coin challenge that needs no clock still completes.
 */
export function withoutPhoneTime(run: GradedRun): GradedRun {
  const { classicClock: _clock, ...rest } = run;
  const extra = run.extra ? { ...run.extra } : run.extra;
  let score = run.score;
  if (extra) {
    for (const f of TIME_FIELDS) delete extra[f];
    const line = partLine(extra, "Speed");
    const parts = extra["parts"] as { speed?: unknown } | undefined;
    if (parts && typeof parts === "object" && typeof parts.speed === "number") {
      score -= parts.speed;
      extra["parts"] = { ...parts, speed: 0 };
    } else if (line) score -= line.points;
    // A smaller most would read "all of it" at nought.
    delete extra["speedMax"];
    const reveal = extra["reveal"] as { lines?: unknown } | undefined;
    if (Array.isArray(reveal?.lines)) extra["reveal"] = { ...reveal, lines: reveal.lines.filter((l) => !(typeof l === "string" && l.startsWith("Speed: "))) };
  }
  return { ...rest, score: Math.max(0, score), reactionAvgMs: null, extra };
}

/** The challenges for one game. */
export function challengesFor(type: string): PracticeChallenge[] {
  return PRACTICE_CHALLENGES.filter((c) => c.type === type);
}
