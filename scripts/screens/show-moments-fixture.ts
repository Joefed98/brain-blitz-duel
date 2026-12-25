/**
 * The Daily results grid's review data (stage 8 PR 11; scripts/screens/show-moments.ts): the daily fixture's six
 * puzzle rounds with scores that reach the star line (175) on two tiles and a missed one, and a finished Daily Arcade
 * of three rounds (real dealt games, a fixed seed). Scores and results are made up.
 */
import { dealDaily } from "../../src/lib/duel/daily.server";
import type { DailyBoardView } from "../../src/lib/duel/daily";
import { gradeAnswer } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { dailyFixture, type HarnessDaily } from "../daily-fixture";

type Round = { round: number; type: string; startedAt: number | null; score: number | null; missed: boolean };
type View = { rounds: Round[]; total: number; roundCount: number };
type Reveal = { result: { score: number; is_correct: boolean } };

/** Six puzzle tiles: three stars (188, 200, 176), one missed. */
export const PUZZLE_SCORES: (number | null)[] = [188, 121, 96, 200, null, 176];
/** Three arcade tiles, one star. */
export const ARCADE_SCORES = [182, 134, 97];

function withScores(base: HarnessDaily, scores: (number | null)[]): HarnessDaily {
  const view = base.view as View;
  const rounds = view.rounds.map((r, i) => ({ ...r, score: scores[i] ?? 0, missed: scores[i] === null }));
  const total = rounds.reduce((sum, r) => sum + (r.score ?? 0), 0);
  const reveals = (base.reveals as Reveal[]).map((rev, i) => ({
    ...rev,
    missed: scores[i] === null,
    result: { ...rev.result, score: scores[i] ?? 0, is_correct: (scores[i] ?? 0) >= 120 },
  }));
  return { ...base, view: { ...view, rounds, total }, reveals };
}

let cached: { puzzle: HarnessDaily; arcade: HarnessDaily } | null = null;

export function showMomentsDaily(): { puzzle: HarnessDaily; arcade: HarnessDaily } {
  if (cached) return cached;
  const base = dailyFixture().after;
  const puzzle = withScores(base, PUZZLE_SCORES);
  const now = Date.now();
  const log = console.log;
  console.log = () => undefined;
  const { puzzles } = withSeededRandom(2711, () => dealDaily("arcade", { seed: 2711 }));
  console.log = log;
  const reveals = puzzles.map((p, i) => {
    let extra: unknown = null;
    try {
      extra = gradeAnswer(p, "", 0).extra ?? null;
    } catch {
      /* a sample row */
    }
    return {
      puzzle: p,
      result: { id: `a${i}`, duel_id: "daily-arcade", player_slot: 1, round_number: i + 1, answer: null, is_correct: true, ms_remaining: 0, reaction_avg_ms: null, correct_count: null, errors: null, extra, score: ARCADE_SCORES[i]!, submitted_at: new Date(now).toISOString() },
      missed: false,
      summary: "",
      detail: [],
      correctAnswer: null,
    };
  });
  const total = ARCADE_SCORES.reduce((a, b) => a + b, 0);
  const view = {
    roomId: "daily-room",
    attemptId: "b",
    roundCount: 3,
    rounds: puzzles.map((p, i) => ({ round: i + 1, type: p.type, startedAt: now - 60_000, score: ARCADE_SCORES[i]!, missed: false })),
    finished: true,
    total,
    closesAt: (base.view as { closesAt: number }).closesAt,
  };
  const status = { ...base.status, arcade: { state: "done", total, rank: 7, count: null, roomId: "daily-room" } } as HarnessDaily["status"];
  const me = { rank: 7, total, rounds: ARCADE_SCORES, finished: true, name: "Joe" };
  const boards = { ...base.boards, "arcade:today": { ...(base.boards["puzzle:today"] as DailyBoardView), me } };
  cached = {
    puzzle: { ...puzzle, status: { ...base.status, puzzle: { state: "done", total: (puzzle.view as View).total, rank: 4, count: null, roomId: "daily-room" } } as HarnessDaily["status"] },
    arcade: { status, boards, view, reveals },
  };
  return cached;
}
