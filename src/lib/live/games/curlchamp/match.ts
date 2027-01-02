/** A stored live Curl Champ, read back for its result and its replay: every state, every stone, and what to say of it. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { liveScores, type LiveFieldExtra } from "../../field/round";
import { replayFieldRecord } from "../../field/record";
import { curlChampLiveGame2, curlEnd, type CurlChampLiveState } from "./game";
import { CURL_CHAMP_LIVE_TUNING_V2 as T } from "./tuning";

export interface CurlThrow {
  /** Let go; at rest; and what it was: the nth first stone, an end's (from 0), an extra one. */
  from: number;
  to: number;
  mine: boolean;
  what: "first" | "end" | "extra";
  end: number;
  nth: number;
  /** The end's last stone for its thrower. */
  last: boolean;
  /** Never let go. */
  lost: boolean;
  startX: number;
  turn: number;
}
export interface CurlPoint {
  tick: number;
  mine: boolean;
  /** Its player's points after it. */
  n: number;
}
export interface CurlMatch {
  /** One a tick, as the server had them. `seat` is this player's. */
  states: CurlChampLiveState[];
  seat: number;
  throws: CurlThrow[];
  points: CurlPoint[];
  end: number;
  /** This player's points and the rival's; who won (null: a draw); each one's score for the round. */
  final: readonly [number, number];
  won: boolean | null;
  scores: readonly [number, number];
  /** Who had left when it ended. */
  left: "me" | "them" | "both" | null;
  /** The last end's count, and whether its last stone made it, by this player's side. */
  closing: { gain: readonly [number, number]; made: boolean } | null;
  extras: number;
}

export function curlMatchOf(seed: number, live: LiveFieldExtra, record: string): CurlMatch {
  const game = curlChampLiveGame2;
  const { logs } = replayFieldRecord(game, seed, live.setup, record);
  const byTick = logs.map((log) => new Map(log.map((e) => [e.t, e])));
  const me = live.seat;
  let s = game.init(seed, live.setup);
  const states = [s];
  const throws: CurlThrow[] = [];
  const points: CurlPoint[] = [];
  let out: CurlThrow | null = null;
  const firsts: (CurlThrow | null)[] = [null, null];
  let lay: readonly [number, number] = [0, 0];
  let closing: CurlMatch["closing"] = null;
  while (s.tick < live.endTick && !game.isOver(s)) {
    const t = s.tick + 1;
    const was = s;
    s = game.step(s, byTick.map((m) => m.get(t) ?? null));
    states.push(s);
    if (!s.openedAt) {
      for (const seat of [0, 1]) {
        const stage = s.opener.stage[seat]!;
        const before = was.opener.retakes === s.opener.retakes ? was.opener.stage[seat]! : 0;
        const held = s.opener.sheets[seat]!.held;
        if (stage === 1 && before === 0) throws.push((firsts[seat] = { from: t, to: t, mine: seat === me, what: "first", end: s.opener.retakes, nth: 0, last: false, lost: false, startX: held?.[3] ?? 0, turn: (held?.[2] ?? 0) & 1 }));
        else if (before === 1 && stage !== 1 && firsts[seat]) firsts[seat]!.to = t;
      }
      if (was.opener.retakes !== s.opener.retakes) for (const f of firsts) if (f && f.to === f.from) f.to = t;
      continue;
    }
    if (!was.openedAt) continue;
    const [a, b] = [was.play, s.play];
    const thrown = (lost: boolean): CurlThrow => {
      const held = b.table.sheet.held;
      const seat = a.turn;
      return { from: t, to: t, mine: seat === me, what: a.table.extras ? "extra" : "end", end: a.table.ends, nth: a.table.extras ? 0 : T.stones - a.table.left[seat]!, last: a.table.left[seat] === 1 && a.table.left[1 - seat] === 0, lost, startX: lost ? 0 : (held?.[3] ?? 0), turn: lost ? 0 : (held?.[2] ?? 0) & 1 };
    };
    // A finished end still on the ice counts as moving too: nobody can throw.
    if (b.moving && !a.moving && !b.table.clearAt) throws.push((out = thrown(false)));
    if (b.table.call && b.table.call !== a.table.call) {
      if (out) out.to = t;
      else throws.push((out = thrown(true)));
      const over = b.table.over || b.table.call.what === "end" || b.table.call.what === "extra";
      if (over) {
        for (const seat of [0, 1]) if (b.table.points[seat]! > a.table.banked[seat]!) points.push({ tick: t, mine: seat === me, n: b.table.points[seat]! });
        if (!a.table.extras) {
          const gain = curlEnd(a.table.extras ? b.table : { ...b.table, extras: 0, mark: null });
          closing = { gain: [gain[me]!, gain[1 - me]!], made: !out.lost && gain[a.turn]! > lay[a.turn]! };
        }
      }
      lay = over ? [0, 0] : curlEnd({ ...b.table, extras: 0, mark: null });
      out = null;
    }
  }
  if (out) out.to = s.tick;
  for (const f of firsts) if (f && f.to === f.from) f.to = s.tick;
  const scores = liveScores(game, live);
  return {
    states, seat: me, throws, points, end: live.endTick, final: [live.points[me]!, live.points[1 - me]!], won: live.winner === null ? null : live.winner === me, scores: [scores[me]!, scores[1 - me]!],
    left: live.left.length > 1 ? "both" : live.left.length ? (live.left[0] === me ? "me" : "them") : null, closing, extras: s.openedAt ? s.play.table.extras : 0,
  };
}

const WORDS = ["no", "one", "two", "three", "four", "five", "six"];
const said = (n: number): string => WORDS[n] ?? String(n);
const big = (text: string): string => text[0]!.toUpperCase() + text.slice(1);
/** One line on how it was won, from the stones themselves. */
export function curlWhy({ won, left, extras, closing, throws, states }: Pick<CurlMatch, "won" | "left" | "extras" | "closing" | "throws" | "states">, rival: string): string {
  if (left === "them") return `${rival} was gone for ten seconds, so the game is yours.`;
  if (left === "me") return `You were gone for ten seconds, so the game goes to ${rival}.`;
  const whose = won ? "Your" : `${rival}’s`;
  if (won === null) return extras ? `${big(said(extras))} extra ${extras === 1 ? "stone" : "stones"} each, and still level.` : "Level when it ended.";
  if (extras) return `Level after two ends. ${whose} extra stone was nearer.`;
  if (!states[states.length - 1]!.play.table.over) return won ? `Too far ahead for ${rival} to catch.` : "Too far ahead to catch.";
  const gain = closing ? closing.gain[won ? 0 : 1] : 0;
  const last = throws[throws.length - 1];
  if (gain > 0) return last && last.mine === won && closing!.made ? `${whose} last stone counted ${said(gain)}.` : `${big(said(gain))} in the last end.`;
  return "Ahead after the first end, and held on.";
}

const NTH = ["first", "second", "third"];
/** The moment a replay is at: the stone thrown, or the count after it. */
export function momentWords({ throws, states }: Pick<CurlMatch, "throws" | "states">, tick: number, rival: string): string {
  const s = states[Math.min(states.length - 1, tick)]!;
  if (!s.openedAt) return s.opener.winner === null ? "Nearest picks the order" : "The first stones";
  const { table } = s.play;
  if (table.over || (table.clearAt && table.call?.what !== "thrown" && table.call?.what !== "timeout")) return table.extras > (table.over ? 0 : 1) ? "The extra stones" : `End ${Math.min(T.ends, table.ends + (table.over ? 1 : 0))} is counted`;
  const at = throws.find((p) => p.what !== "first" && p.to >= tick);
  if (!at) return "The end";
  const whose = at.mine ? "Your" : `${rival}’s`;
  if (at.what === "extra") return `${whose} extra stone`;
  return at.last && at.end === T.ends - 1 ? `${whose} last stone` : `${whose} ${NTH[at.nth] ?? "last"} stone, end ${at.end + 1}`;
}

/** A chart's whole width: a match of the usual length, or this one if it was longer. */
export const USUAL_TICKS = 160 * TICKS_PER_SECOND;
