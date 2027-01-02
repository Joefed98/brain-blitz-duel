/** A stored live Blockzone (trade.ts), read back for its result and its replay: every state, every attack, and what to say of it. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { replayFieldRecord } from "../../field/record";
import { liveScores, type LiveFieldExtra } from "../../field/round";
import { BLOCKZONE_TRADE, blockzoneTradeGame, tradeTurn, type BlockzoneTradeState } from "./trade";

export interface TradeEvent {
  tick: number;
  /** This player's, or the rival's. */
  mine: boolean;
  /** Rows sent out, and rows taken off, by the one clear. */
  sent: number;
  off: number;
}
export interface TradeMatch {
  /** One a tick, this player's well first. */
  states: BlockzoneTradeState[];
  events: TradeEvent[];
  end: number;
  final: readonly [number, number];
  won: boolean | null;
  scores: readonly [number, number];
  left: "me" | "them" | "both" | null;
  /** Whose well filled up. */
  full: "me" | "them" | "both" | null;
}

export function tradeMatchOf(seed: number, live: LiveFieldExtra, record: string): TradeMatch {
  const game = blockzoneTradeGame;
  const { logs } = replayFieldRecord(game, seed, live.setup, record);
  const byTick = logs.map((log) => new Map(log.map((e) => [e.t, e])));
  const mine = (s: BlockzoneTradeState): BlockzoneTradeState => (live.seat === 1 ? tradeTurn(s) : s);
  let s = game.init(seed, live.setup);
  const states = [mine(s)];
  const events: TradeEvent[] = [];
  while (s.tick < live.endTick && !game.isOver(s)) {
    const t = s.tick + 1;
    const was = states[states.length - 1]!;
    s = game.step(s, byTick.map((m) => m.get(t) ?? null));
    const now = mine(s);
    states.push(now);
    for (const i of [0, 1] as const) {
      const [a, b] = [was.seats[i].lane, now.seats[i].lane];
      if (b.sent > a.sent || b.answered > a.answered) events.push({ tick: t, mine: i === 0, sent: b.sent - a.sent, off: b.answered - a.answered });
    }
  }
  const [me, them] = [live.seat, 1 - live.seat];
  const scores = liveScores(game, live);
  const [a, b] = states[states.length - 1]!.seats.map((p) => p.well.ended === 2);
  return {
    states, events, end: live.endTick, final: [live.points[me]!, live.points[them]!], won: live.winner === null ? null : live.winner === me, scores: [scores[me]!, scores[them]!],
    left: live.left.length > 1 ? "both" : live.left.length ? (live.left[0] === me ? "me" : "them") : null, full: a && b ? "both" : a ? "me" : b ? "them" : null,
  };
}

const FULL = BLOCKZONE_TRADE.seconds * TICKS_PER_SECOND;
/** One line on how it ended, from this player's end. */
export function tradeWhy({ final: [mine, theirs], won, left, full, end }: Pick<TradeMatch, "final" | "won" | "left" | "full" | "end">, rival: string): string {
  if (left === "them") return `${rival} was gone for ten seconds, so the game is yours.`;
  if (left === "me") return `You were gone for ten seconds, so the game goes to ${rival}.`;
  if (full) {
    const s = Math.ceil((FULL - end) / TICKS_PER_SECOND);
    const when = end > FULL ? " in extra time" : s < 1 ? " at the very end" : s === 1 ? " with a second left" : ` with ${s} seconds left`;
    return `${full === "both" ? "Both wells" : full === "me" ? "Your well" : `${rival}’s well`} filled up${when}.`;
  }
  if (won === null) return "Level on points, and both stacks as high.";
  if (end > FULL) return `Level after ${BLOCKZONE_TRADE.seconds} seconds, so the next row won it.`;
  if (mine === theirs) return `Level on points, but ${won ? "your" : `${rival}’s`} stack was lower.`;
  return "Ahead on points when the time ran out.";
}

const rows = (n: number): string => `${n} ${n === 1 ? "row" : "rows"}`;
/** How long a moment's words stay up once it has passed. */
const SAID = 3 * TICKS_PER_SECOND;
/** The moment a replay is at. */
export function tradeMoment({ events, end, full }: Pick<TradeMatch, "events" | "end" | "full">, tick: number, rival: string): string {
  if (tick >= end) return full === "me" ? "Your well filled up" : full === "them" ? `${rival}’s well filled up` : full ? "Both wells filled up" : "Time";
  const at = events.filter((e) => e.tick <= tick).at(-1);
  if (!at || tick - at.tick > SAID) return "Both wells";
  if (at.mine) return at.sent ? `${rows(at.sent)} sent to ${rival}` : `You cancelled ${at.off}`;
  return at.sent ? `${rival} sent ${rows(at.sent)}` : `${rival} cancelled ${at.off}`;
}
/** Rows sent in all. */
export const sentBy = ({ events }: Pick<TradeMatch, "events">, mine: boolean): number => events.reduce((n, e) => n + (e.mine === mine ? e.sent : 0), 0);
