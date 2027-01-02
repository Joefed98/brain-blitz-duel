/** A stored Cue Ball live match, read back for its result and its replay: every state, every shot, and what to say of it. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { POOL_INPUT_SHOT } from "@/lib/arcade/pool";
import { replayFieldRecord } from "../../field/record";
import { liveScores, type LiveFieldExtra } from "../../field/round";
import { opened } from "../opener";
import { cueBallBlackOpen, cueBallDown, cueBallLiveGame, type CueBallCall, type CueBallLiveState } from "./game";
import { CUE_BALL_LIVE_TUNING as T } from "./tuning";

export interface CueBallBeat {
  /** When the turn was settled, and when it was struck (the same for one that ran out). */
  tick: number;
  struck: number;
  mine: boolean;
  what: CueBallCall;
}
export interface CueBallMatch {
  /** One a tick, as the server had them. */
  states: CueBallLiveState[];
  /** Every shot as it was sent, by its tick: where a replay's cue points before it. */
  shots: { tick: number; seat: number; input: ArcadeInputEvent }[];
  beats: CueBallBeat[];
  seat: number;
  end: number;
  /** Balls down, the black with them: this player's and the rival's. Who won (null: a draw), and each one's score for the round. */
  final: readonly [number, number];
  won: boolean | null;
  scores: readonly [number, number];
  left: "me" | "them" | "both" | null;
  /** The last shot of a match that went to the black: whether both were on it, and whether its player was. */
  black: { mine: boolean; potted: boolean; open: boolean; both: boolean } | null;
  /** Played past its time, level: the next lead won it. */
  extra: boolean;
}

export function cueBallMatchOf(seed: number, live: LiveFieldExtra, record: string): CueBallMatch {
  const game = cueBallLiveGame;
  const { logs } = replayFieldRecord(game, seed, live.setup, record);
  const byTick = logs.map((log) => new Map(log.map((e) => [e.t, e])));
  const [me, them] = [live.seat, 1 - live.seat];
  let s = game.init(seed, live.setup);
  const states = [s];
  const shots: CueBallMatch["shots"] = [];
  const beats: CueBallBeat[] = [];
  while (s.tick < live.endTick && !game.isOver(s)) {
    const t = s.tick + 1;
    const was = s;
    const inputs = byTick.map((m) => m.get(t) ?? null);
    s = game.step(s, inputs);
    states.push(s);
    if (!was.play.table.shot && s.play.table.shot) shots.push({ tick: t, seat: s.play.turn, input: inputs[s.play.turn]! });
    const call = s.play.table.call;
    if (call && call.tick !== was.play.table.call?.tick) beats.push({ tick: t, struck: call.what === "timeout" ? t : (shots[shots.length - 1]?.tick ?? t), mine: call.seat === me, what: call.what });
  }
  const { table } = s.play;
  const last = table.call;
  const ended = table.blackTo !== null && last ? last : null;
  /** As the table lay when the last shot was struck. */
  const lay = ended ? states[Math.max(0, beats[beats.length - 1]!.struck - 1)]!.play.table : null;
  const potted = (seat: number) => cueBallDown(table, seat) + (ended?.what === "black-won" && ended.seat === seat ? 1 : 0);
  const scores = liveScores(game, live);
  return {
    states, shots, beats, seat: me, end: live.endTick, final: [potted(me), potted(them)], won: live.winner === null ? null : live.winner === me, scores: [scores[me]!, scores[them]!],
    left: live.left.length > 1 ? "both" : live.left.length ? (live.left[0] === me ? "me" : "them") : null,
    black: ended && lay ? { mine: ended.seat === me, potted: ended.what === "black-won", open: cueBallBlackOpen(lay, ended.seat), both: cueBallBlackOpen(lay, 0) && cueBallBlackOpen(lay, 1) } : null,
    extra: live.setup.decider && live.endTick > (T.seconds - T.rollSeconds - T.extraSeconds) * TICKS_PER_SECOND,
  };
}

/** One line on how it was won. `me`: null for the player's own page, a name for the TV. */
export function cueBallWhy({ black, won, left, extra }: Pick<CueBallMatch, "black" | "won" | "left" | "extra">, rival: string, me: string | null = null): string {
  const mine = me ?? "You";
  if (left === "both") return "Both players had gone.";
  if (left === "them") return `${rival} was gone for ten seconds${me ? "" : ", so the game is yours"}.`;
  if (left === "me") return `${mine} ${me ? "was" : "were"} gone for ten seconds, so the game goes to ${rival}.`;
  if (black) {
    const who = black.mine ? mine : rival;
    if (black.potted) return black.both ? `Both on the black, and ${who === "You" ? "you" : who} potted it.` : `${who} potted the black.`;
    return black.open ? `${who} potted the black with a foul.` : `${who} potted the black too soon.`;
  }
  if (won === null) return "Level on points when the time ran out.";
  return extra ? "Level when the time ran out, so the next lead won it." : "Ahead on points when the time ran out.";
}

const SAID: Record<CueBallCall, string> = {
  pot: "a pot", miss: "a miss", timeout: "out of time", scratch: "the white goes in", "wrong-ball": "the wrong ball first", "no-ball": "nothing hit", "their-ball": "the other player’s ball",
  "weak-break": "racked again", "black-won": "the black", "black-lost": "the black, and the match lost",
};
/** The moment a replay is at: the shot being played, or the one to come. */
export function momentWords({ beats, states }: Pick<CueBallMatch, "beats" | "states">, tick: number): string {
  if (!opened(states[Math.min(states.length - 1, tick)]!)) return "Who breaks?";
  const i = beats.findIndex((b) => b.tick > tick - 60);
  const n = i < 0 ? beats.length - 1 : i;
  const beat = beats[n];
  if (!beat) return "The break";
  return tick >= beat.struck ? `Shot ${n + 1}, ${SAID[beat.what]}` : `Shot ${n + 1}`;
}
