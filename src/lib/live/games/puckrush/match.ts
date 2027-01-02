/** A stored Puck Rush live match, read back for its result and its replay: every state, every goal, and what to say of it. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { replayFieldRecord } from "../../field/record";
import { liveScores, type LiveFieldExtra } from "../../field/round";
import { puckRushLiveGame, puckRushLiveTurn, type PuckRushLiveState } from "./game";
import { PUCK_RUSH_LIVE_TUNING } from "./tuning";

export interface PuckRushGoal {
  tick: number;
  /** This player's goal, and the score it made: `[mine, the rival's]`. */
  mine: boolean;
  score: readonly [number, number];
}
export interface PuckRushMatch {
  /** One a tick, from this player's end. */
  states: PuckRushLiveState[];
  points: PuckRushGoal[];
  end: number;
  /** This player's goals and the rival's; who won (null: a draw); each one's score for the round. */
  final: readonly [number, number];
  won: boolean | null;
  scores: readonly [number, number];
  /** Who had left when it ended. */
  left: "me" | "them" | "both" | null;
}

export function puckRushMatchOf(seed: number, live: LiveFieldExtra, record: string): PuckRushMatch {
  const game = puckRushLiveGame;
  const { logs } = replayFieldRecord(game, seed, live.setup, record);
  const byTick = logs.map((log) => new Map(log.map((e) => [e.t, e])));
  const mine = (s: PuckRushLiveState): PuckRushLiveState => (live.seat === 1 ? puckRushLiveTurn(s) : s);
  let s = game.init(seed, live.setup);
  const states = [mine(s)];
  const points: PuckRushGoal[] = [];
  while (s.tick < live.endTick && !game.isOver(s)) {
    const t = s.tick + 1;
    const was = states[states.length - 1]!.goals;
    s = game.step(s, byTick.map((m) => m.get(t) ?? null));
    const now = mine(s);
    states.push(now);
    if (now.goals[0] + now.goals[1] > was[0] + was[1]) points.push({ tick: t, mine: now.goals[0] > was[0], score: now.goals });
  }
  const [me, them] = [live.seat, 1 - live.seat];
  const scores = liveScores(game, live);
  return {
    states, points, end: live.endTick, final: [live.points[me]!, live.points[them]!], won: live.winner === null ? null : live.winner === me, scores: [scores[me]!, scores[them]!],
    left: live.left.length > 1 ? "both" : live.left.length ? (live.left[0] === me ? "me" : "them") : null,
  };
}

const WORDS = ["No", "One", "Two", "Three", "Four", "Five"];

/** One line on how it was won, from the goals themselves. */
export function puckRushWhy({ final: [mine, theirs], won, left, end }: Pick<PuckRushMatch, "final" | "won" | "left" | "end">, rival: string): string {
  const { seconds, winGoals } = PUCK_RUSH_LIVE_TUNING;
  if (left === "them") return `${rival} was gone for ten seconds, so the game is yours.`;
  if (left === "me") return `You were gone for ten seconds, so the game goes to ${rival}.`;
  const full = seconds * TICKS_PER_SECOND;
  if (won === null) {
    const time = end > full ? "extra time" : `${seconds} seconds`;
    return mine === 0 ? `No goals after ${time}.` : `${WORDS[mine]} each after ${time}.`;
  }
  if (end > full) return `Level after ${seconds} seconds, so the next goal won it.`;
  if (Math.max(mine, theirs) < winGoals) return "Ahead when the time ran out.";
  const n = Math.floor((full - end) / TICKS_PER_SECOND);
  const spare = n < 1 ? "in the last second" : `with ${n} ${n === 1 ? "second" : "seconds"} left`;
  const comma = n < 1 ? " " : ", ";
  return won ? `First to five${comma}${spare}.` : `${rival} got to five ${spare}.`;
}

const ORDER = ["first", "second", "third", "fourth", "fifth"];
/** The moment a replay is at: the last goal. */
export function momentWords({ points }: Pick<PuckRushMatch, "points">, tick: number, rival: string): string {
  const past = points.filter((p) => p.tick <= tick);
  const at = past[past.length - 1];
  if (!at) return "The first puck";
  const n = ORDER[at.score[at.mine ? 0 : 1] - 1] ?? "last";
  return at.mine ? `Your ${n} goal` : `${rival}’s ${n} goal`;
}
