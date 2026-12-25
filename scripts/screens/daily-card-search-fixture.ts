/**
 * The Daily card's review data (scripts/screens/daily-card-search.ts and scripts/shots/daily-card-search-shots.ts): the
 * signed sheets' days, drawn by the real /daily route. Scores, places and players are made up.
 */
import { DAILY_RECORD_KEY } from "../../src/lib/duel/dailyRecord";
import { shiftDayKey, ukDayKey } from "../../src/lib/duel/daily";
import { dailyFixture, type HarnessDaily } from "../daily-fixture";
import { boardsFixture } from "../leaderboards-fixture";
import { ACCOUNT_FIXTURE } from "../theme-screens";

type Round = { round: number; type: string; startedAt: number | null; score: number | null; missed: boolean };
type View = { rounds: Round[]; total: number; roundCount: number; finished: boolean };
type Reveal = { missed: boolean; result: { score: number; is_correct: boolean } };

/** The signed sheets' six games, and the longest names; dealt out of the categories' order, as a real day can be. */
const GAMES = ["snap", "wordsmith", "queens", "checkout", "flow", "spotdiff"];
const LONG_GAMES = ["chain", "letterwheel", "balltrack", "numpyramid", "blockparty", "commonground"];
export const DAYS = {
  // Word, Number, Speed, Attention, Pattern, Logic, as the sheets list them.
  perfect: [200, 200, 200, 200, 200, 200],
  middling: [180, 164, 118, 152, 92, 130],
  poor: [74, 38, 52, null, 110, 20],
} as const;
/** Where each dealt round's score sits in that order. */
const AT = [2, 0, 5, 1, 4, 3];

export type DayName = keyof typeof DAYS | "long" | "closed";

export function dailyCardDay(name: DayName): HarnessDaily {
  const base = dailyFixture().after;
  const scores = DAYS[name === "long" || name === "closed" ? "middling" : name];
  const games = name === "long" ? LONG_GAMES : GAMES;
  const view = base.view as View;
  // Closed at midnight: the last two games never started.
  const reached = name === "closed" ? 4 : 6;
  const rounds = view.rounds.map((r, i) => {
    const score = i < reached ? scores[AT[i]!]! : null;
    return { ...r, type: games[i]!, score, missed: score === null && i < reached, startedAt: i < reached ? r.startedAt : null };
  });
  const total = rounds.reduce((sum, r) => sum + (r.score ?? 0), 0);
  const reveals = (base.reveals as Reveal[]).map((rev, i) => ({ ...rev, missed: rounds[i]!.missed, result: { ...rev.result, score: rounds[i]!.score ?? 0, is_correct: (rounds[i]!.score ?? 0) >= 120 } }));
  return {
    ...base,
    view: { ...view, rounds, total, finished: name !== "closed" },
    reveals,
    status: { ...base.status, puzzle: { state: "done", total, rank: null, count: null, roomId: "daily-room" } } as HarnessDaily["status"],
  };
}

/** An account on today's board, `rank` of `players`. */
export function dailyCardGlobals(rank: number, players = 214): Record<string, unknown> {
  const boards = boardsFixture();
  return { __harnessNavAccount: ACCOUNT_FIXTURE, __harnessBoards: { ...boards, daily: { ...boards.daily, players, me: { ...boards.daily.me!, rank } } } };
}

/** This device's Daily record with `days` in a row up to today (what the streak is read from). */
export function streakRecord(days: number): [string, string] {
  const today = ukDayKey(Date.now());
  return [DAILY_RECORD_KEY, JSON.stringify({ days: Array.from({ length: days }, (_, i) => shiftDayKey(today, i - days + 1)), best: {}, totals: {} })];
}
