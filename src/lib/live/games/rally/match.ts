/** A stored Rally live match, read back for its result and its replay: every state, every point, and what to say of it. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { liveScores, type LiveFieldExtra } from "../../field/round";
import { replayFieldRecord } from "../../field/record";
import { rallyLiveGame, rallyLiveTurn, type RallyLiveState } from "./game";
import { RALLY_LIVE_TUNING } from "./tuning";

export interface RallyPoint {
  tick: number;
  /** This player's point, and the score it made, theirs first or mine: `[mine, the rival's]`. */
  mine: boolean;
  score: readonly [number, number];
}
export interface RallyMatch {
  /** One a tick, from this player's end. */
  states: RallyLiveState[];
  points: RallyPoint[];
  end: number;
  /** This player's points and the rival's; who won (null: a draw); each one's score for the round. */
  final: readonly [number, number];
  won: boolean | null;
  scores: readonly [number, number];
  /** Who had left when it ended. */
  left: "me" | "them" | "both" | null;
}

export function rallyMatchOf(seed: number, live: LiveFieldExtra, record: string): RallyMatch {
  const game = rallyLiveGame;
  const { logs } = replayFieldRecord(game, seed, live.setup, record);
  const byTick = logs.map((log) => new Map(log.map((e) => [e.t, e])));
  const mine = (s: RallyLiveState): RallyLiveState => (live.seat === 1 ? rallyLiveTurn(s) : s);
  let s = game.init(seed, live.setup);
  const states = [mine(s)];
  const points: RallyPoint[] = [];
  while (s.tick < live.endTick && !game.isOver(s)) {
    const t = s.tick + 1;
    const was = states[states.length - 1]!.points;
    s = game.step(s, byTick.map((m) => m.get(t) ?? null));
    const now = mine(s);
    states.push(now);
    if (now.points[0] + now.points[1] > was[0] + was[1]) points.push({ tick: t, mine: now.points[0] > was[0], score: now.points });
  }
  const [me, them] = [live.seat, 1 - live.seat];
  const scores = liveScores(game, live);
  return {
    states, points, end: live.endTick, final: [live.points[me]!, live.points[them]!], won: live.winner === null ? null : live.winner === me, scores: [scores[me]!, scores[them]!],
    left: live.left.length > 1 ? "both" : live.left.length ? (live.left[0] === me ? "me" : "them") : null,
  };
}

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const said = (n: number): string => WORDS[n] ?? String(n);
const inSeconds = (n: number): string => `${said(n).toLowerCase()} ${n === 1 ? "second" : "seconds"}`;

/** One line on how it was won, from the points themselves. */
export function rallyWhy({ points, final: [mine, theirs], won, left, end }: Pick<RallyMatch, "points" | "final" | "won" | "left" | "end">, rival: string, ranked = false): string {
  if (left === "them") return `${rival} was gone for ten seconds, so the game is yours.${ranked ? " It counts as normal." : ""}`;
  if (left === "me") return `You were gone for ten seconds, so the game goes to ${rival}.`;
  const full = RALLY_LIVE_TUNING.seconds * TICKS_PER_SECOND;
  if (won === null) return mine === 0 ? "No points when the time ran out." : `${said(mine)} each when the time ran out.`;
  if (end > full) return `Level after ${RALLY_LIVE_TUNING.seconds} seconds, so the next point won it.`;
  const [top, low] = won ? [mine, theirs] : [theirs, mine];
  let run = 0;
  while (run < points.length && points[points.length - 1 - run]!.mine === won) run++;
  const from = points[points.length - run];
  const took = from ? Math.max(1, Math.round((points[points.length - 1]!.tick - from.tick) / TICKS_PER_SECOND)) : 0;
  if (top < RALLY_LIVE_TUNING.winPoints) return "Ahead when the time ran out.";
  if (low === 0) return "Five points without reply.";
  const before = top - run;
  if (before === low) return run === 1 ? `Level at ${low}–${low}, then the last point.` : `Level at ${low}–${low}, then ${run === 2 && took <= 10 ? "two quick" : said(run).toLowerCase()} points.`;
  if (run >= 3 && took <= 30) return `${said(run)} points in a row in ${inSeconds(took)}.`;
  return "First to five.";
}

export const clockWords = (ticks: number): string => {
  const s = Math.floor(ticks / TICKS_PER_SECOND);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const ORDER = ["first", "second", "third", "fourth", "fifth"];
/** The moment a replay is at: the last point won, or the next one. */
export function momentWords({ points }: Pick<RallyMatch, "points">, tick: number, rival: string): string {
  const past = points.filter((p) => p.tick <= tick);
  const at = past[past.length - 1];
  if (!at) return "The first serve";
  const n = ORDER[at.score[at.mine ? 0 : 1] - 1] ?? "last";
  return at.mine ? `Your ${n} point` : `${rival}’s ${n} point`;
}
