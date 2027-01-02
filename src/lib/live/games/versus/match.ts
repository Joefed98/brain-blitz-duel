/** A stored live match for two, read back for its result and its replay. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { replayFieldRecord } from "../../field/record";
import { liveScores, type LiveFieldExtra } from "../../field/round";
import type { Look, VersusMatch, VersusSpec } from "./spec";

export function versusMatchOf<S extends { tick: number }>(spec: VersusSpec<S>, seed: number, live: LiveFieldExtra, record: string, rival: string): VersusMatch<S> {
  const { game } = spec;
  const byTick = replayFieldRecord(game, seed, live.setup, record).logs.map((log) => new Map(log.map((e) => [e.t, e])));
  const mine = (s: S): S => (live.seat === 1 ? spec.turn(s) : s);
  const scoreOf = (s: S): readonly [number, number] => {
    const { points } = game.standing(s);
    return [points[live.seat]!, points[1 - live.seat]!];
  };
  let s = game.init(seed, live.setup);
  const states = [mine(s)];
  const moments: VersusMatch<S>["moments"] = [];
  const course: VersusMatch<S>["course"] = [{ tick: 0, points: scoreOf(s) }];
  while (s.tick < live.endTick && !game.isOver(s)) {
    s = game.step(s, byTick.map((m) => m.get(s.tick + 1) ?? null));
    const was = states[states.length - 1]!;
    const now = mine(s);
    states.push(now);
    moments.push(...spec.moments(was, now, rival));
    const points = scoreOf(s);
    const last = course[course.length - 1]!.points;
    if (points[0] !== last[0] || points[1] !== last[1]) course.push({ tick: s.tick, points });
  }
  const [me, them] = [live.seat, 1 - live.seat];
  const scores = liveScores(game, live);
  return {
    states, moments, course, end: live.endTick, final: [live.points[me]!, live.points[them]!], won: live.winner === null ? null : live.winner === me, scores: [scores[me]!, scores[them]!],
    left: live.left.length > 1 ? "both" : live.left.length ? (live.left[0] === me ? "me" : "them") : null,
  };
}

/** How it was won, for every game: a forfeit in the same words, the rest in the game's own. `me`: a name, where there is no "you" (the TV). */
export function versusWhy<S extends { tick: number }>(spec: VersusSpec<S>, match: VersusMatch<S>, rival: string, me: string | null = null): string {
  if (match.left === "them") return me ? `${rival} was gone for ten seconds.` : `${rival} was gone for ten seconds, so the game is yours.`;
  if (match.left === "me") return me ? `${me} was gone for ten seconds.` : `You were gone for ten seconds, so the game goes to ${rival}.`;
  if (match.won !== null && match.end > spec.seconds * TICKS_PER_SECOND) return `Level after ${spec.seconds} seconds, so it went to extra time.`;
  return spec.why(match, rival, me);
}

/** The moment a replay is at: the last thing that happened. */
export const momentAt = <S>({ moments }: VersusMatch<S>, tick: number): string => moments.filter((m) => m.stop && m.tick <= tick).at(-1)?.text ?? "The start";

/** A stored match at `at` ticks, as a table draws it. */
export function lookAt<S extends { tick: number }>(spec: VersusSpec<S>, match: VersusMatch<S>, at: number, { turned, still, as }: { turned: boolean; still: boolean; as: Look<S>["as"] }): Look<S> {
  const own = match.states[Math.min(match.states.length - 1, Math.ceil(at))]!;
  const s = turned ? spec.turn(own) : own;
  const [a, b] = match.course.filter((c) => c.tick <= own.tick).at(-1)!.points;
  return { now: s, known: s, sure: s, time: at, knownTime: at, points: turned ? [b, a] : [a, b], waiting: false, over: at >= match.end, away: false, still, as };
}
