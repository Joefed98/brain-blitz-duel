/**
 * What a phone draws of a live Blockzone (trade.ts): the player's own well at this very moment, so every press is answered on the
 * frame it is made, and the rival's as last known, so nothing they do is drawn before it has happened. What is coming is shown only
 * once the rival is known to have sent it. Someone watching sees both as last known. It only looks.
 */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { FieldLag, type FieldPhone } from "../../field/phone";
import { replayFieldRecord } from "../../field/record";
import { ATTACK } from "../kit/attack";
import { BLOCKZONE_TRADE, tradeTurn, type BlockzoneTradeState, type TradeSeat } from "./trade";

export interface TradeView {
  mine: TradeSeat;
  theirs: TradeSeat;
  /** This moment, in ticks with its fraction: what the walls drain by. */
  tick: number;
  /** This player's points as their well stands, and the rival's as the server has counted them; the stored ones once it is over. */
  points: readonly [number, number];
  /** Seconds left; 0 in extra time, whose seconds are `extra`. */
  seconds: number;
  extra: number;
  /** Seconds until the match starts or carries on. */
  count: number;
  /** How far behind now the rival's well is drawn, ms. */
  behindMs: number;
  over: boolean;
}

export class TradeCamera {
  private readonly lag: FieldLag<BlockzoneTradeState>;
  private final: BlockzoneTradeState | null = null;
  constructor(private readonly phone: FieldPhone<BlockzoneTradeState>) {
    this.lag = new FieldLag(phone, (p) => (p.seat >= 0 ? 1 - p.seat : (p.known[0] ?? 0) <= (p.known[1] ?? 0) ? 0 : 1));
  }

  /** The match as it ended: a phone's own settled game stops a moment short of it, so the last wells come from the record. */
  private ended(): BlockzoneTradeState | null {
    const record = this.phone.done?.record;
    if (record) this.final ??= replayFieldRecord(this.phone.game, Number.parseInt(record, 10), this.phone.setup, record).state;
    return this.final;
  }

  view(now: number): TradeView | null {
    const { phone } = this;
    if (!phone.settled) return null;
    const turn = (s: BlockzoneTradeState): BlockzoneTradeState => (phone.seat === 1 ? tradeTurn(s) : s);
    const over = phone.phase === "done";
    const end = over ? turn(this.ended() ?? phone.settled) : null;
    const time = phone.time(now);
    const lag = this.lag.lag(now);
    const [me, them] = phone.seat === 1 ? [1, 0] : [0, 1];
    const known = Math.max(phone.known[them!] ?? -1, phone.settled.tick);
    // A well is a picture of one moment, so a late message holds it still: it never runs into a guess and steps back.
    const late = end ?? turn(phone.at(Math.min(time - lag, known), now)!);
    const live = end ?? (phone.seat < 0 ? late : turn(phone.at(time, now)!));
    const sure = (p: TradeSeat): TradeSeat => {
      const waiting = p.lane.waiting.filter((h) => h.at - ATTACK.warn <= known);
      return waiting.length === p.lane.waiting.length ? p : { ...p, lane: { ...p.lane, waiting } };
    };
    const stored = phone.done?.result?.points;
    const past = Math.max(0, time) / TICKS_PER_SECOND - BLOCKZONE_TRADE.seconds;
    return {
      mine: end ? live.seats[0] : sure(live.seats[0]), theirs: late.seats[1], tick: end ? end.tick : Math.max(0, time),
      points: stored ? [stored[me!]!, stored[them!]!] : [live.seats[0].score, turn(phone.settled).seats[1].score],
      extra: !over && live.extra ? Math.max(1, Math.ceil(past)) : 0, seconds: Math.max(0, Math.ceil(end ? BLOCKZONE_TRADE.seconds - end.tick / TICKS_PER_SECOND : -past)),
      count: Math.max(0, Math.ceil(phone.startsIn(now) / 1000)), behindMs: (lag * 1000) / TICKS_PER_SECOND, over,
    };
  }
}
