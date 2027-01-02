/**
 * Blockzone versus, blockzoneLiveRev 2, "Trade" (Joe, 2 Jan 2027; docs/live/attack/README.md, docs/live/games/blockzone.md): two
 * players, a well each, the same pieces in the same order from the seed. Clearing two, three or four rows at once sends one, two or
 * four rows to the other player, and one more for each clear made with the very next piece. What a clear is worth first takes off
 * the rows coming to the player who made it. The attack itself (warning, answer, caps, rest) is every live game's: ../kit/attack.ts.
 *
 * What is new since rev 1 (game.ts, which still replays its own records): the streak, never more than four rows at once with two
 * seconds between, eight waiting at most, rows that come up only as a piece locks, and a hit that never ends a run by itself. Also
 * here: a level match in the room's deciding last round plays on, as in every other live game.
 *
 * Each well is played by Blockzone's own step (blockfall.ts, blockfallRev 6), imported and unchanged, and with nobody attacking it
 * is Blockzone's own run. Both are settled on the server from the two players' presses. One tick is the same for both seats: both
 * wells step; each clear answers; due rows land; then what each has left over joins the other's queue.
 */
import {
  BF6_CORE_MAX, BF6_START_SQUARE, BF_INPUT_DOWN, BF_INPUT_DROP, BF_INPUT_HOLD, BF_INPUT_MOVE, BF_INPUT_SOFT, BF_INPUT_TURN, BF_W, BF_ZONE_RUN_TICKS, BLOCKFALL_REV_CASCADE, bf6Init,
  bf6Resolve, bfCheckpoint, bfFits, bfStackHeight, blockfallGameFor, type BfState,
} from "@/lib/arcade/blockfall";
import { inputRange, rngBelow, TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import type { FieldGame, FieldSetup } from "../../field/game";
import { ATTACK, attackComes, attackDue, attackLands, attackMiss, attackPlay, attackSums, checkAttack, NO_ATTACK, waitingIn, type AttackLane } from "../kit/attack";

export const BLOCKZONE_TRADE_REV = 2;

export const BLOCKZONE_TRADE = {
  /** The match's length, and the most it plays on for when it is level and must be settled. 90 at most: the well's own clock stops there. */
  seconds: 90,
  extraSeconds: 30,
  /** What a piece that clears 0, 1, 2, 3 or 4 rows by itself is worth. Rows a fall clears after it are worth points only. */
  worth: [0, 0, 1, 2, 4] as readonly number[],
  /** A hit never lifts a stack above this row, so a hit alone never ends a run. */
  brim: 17,
  /** How far behind real time the server settles a tick: a press this late still counts on the moment it was made. */
  delayTicks: 18,
};
export type BlockzoneTradeNumbers = typeof BLOCKZONE_TRADE;

export interface TradeSeat {
  /** Blockzone's own state. Its `pts` is always 0 here: the points are moved to `score` each tick, so 200 never ends a match. */
  well: BfState;
  /** Blockzone's points, never above 200: the player's score for the round. */
  score: number;
  lane: AttackLane;
  /** The stream the landed rows' gaps come from: the same for both seats, so the nth landing has the same gap for either. */
  gaps: number;
}
export interface BlockzoneTradeState {
  tick: number;
  seats: readonly [TradeSeat, TradeSeat];
  /** 1 where a level match must be settled: a ranked or knockout match, or the last round of a level room. */
  settle: number;
  /** Its extra time: each seat's rows as it began. The first to have cleared more since then wins. */
  extra: readonly [number, number] | null;
}

const zone = blockfallGameFor(BLOCKFALL_REV_CASCADE);
/** Normal's own numbers, written out: solo Blockzone may change its Normal, and a live match must not change with it. */
const LEVEL = { gravityPct: 100, lockDelay: 30, previews: 3, startMin: 0, startMax: 0, startGaps: 0, startRowMax: 0 };

const out = (p: TradeSeat): boolean => p.well.ended === 2;
/** How high a stack stands with what is still coming counted as landed: what level points at the buzzer go to. */
export const tradeHeight = (p: TradeSeat): number => bfStackHeight(p.well.board) + waitingIn(p.lane);
/** The match from the other seat. */
export const tradeTurn = (s: BlockzoneTradeState): BlockzoneTradeState => ({ ...s, seats: [s.seats[1], s.seats[0]], extra: s.extra && [s.extra[1], s.extra[0]] });

/** Rows come up from the floor, full but for one gap; the piece in hand rides up. Only ever called with room for them. */
function land(p: TradeSeat, rows: number, tick: number): TradeSeat {
  const gap = rngBelow(p.gaps, BF_W);
  const { board, piece } = p.well;
  const row = Array.from({ length: BF_W }, (_, x) => (x === gap.value ? 0 : BF6_START_SQUARE));
  const raised = [...board.slice(rows * BF_W), ...Array.from({ length: rows }, () => row).flat()];
  let y = piece.y;
  // It fitted before, so `rows` higher it fits again: this always ends.
  while (!bfFits(raised, piece.shape, piece.turn, piece.x, y)) y--;
  return { ...p, well: { ...p.well, board: raised, piece: { ...piece, y } }, gaps: gap.state, lane: attackLands(p.lane, rows, tick) };
}

/** Blockzone's own clock ends a well at 90 seconds. In extra time it is set back, inside its last speed, and runs on. */
const EXTRA_BACK = 10 * TICKS_PER_SECOND;
function setBack(p: TradeSeat): TradeSeat {
  const { well } = p;
  if (well.tick + 1 < BF_ZONE_RUN_TICKS) return p;
  return { ...p, well: { ...well, tick: well.tick - EXTRA_BACK, clearTick: well.clearTick - EXTRA_BACK, lockTick: well.lockTick - EXTRA_BACK } };
}

/** A clear still playing out, for the checksum. */
const chainSums = ({ chain: c }: BfState): number[] => (c ? [c.phase, c.wait, c.link, ...c.rows, ...c.groups] : [0]);

export function blockzoneTradeWith(T: BlockzoneTradeNumbers): FieldGame<BlockzoneTradeState> {
  checkAttack(ATTACK, T.delayTicks);
  if (T.seconds * TICKS_PER_SECOND > BF_ZONE_RUN_TICKS) throw new Error("blockzonelive: 90 seconds at most");
  const fullTicks = T.seconds * TICKS_PER_SECOND;
  const runTicks = fullTicks + T.extraSeconds * TICKS_PER_SECOND;

  const init = (seed: number, setup: FieldSetup): BlockzoneTradeState => {
    const seat = (): TradeSeat => ({ well: { ...bf6Init(seed), lv6: LEVEL }, score: 0, lane: NO_ATTACK, gaps: (seed ^ 0x51c3a7d9) | 0 });
    return { tick: 0, seats: [seat(), seat()], settle: setup.mustWin || setup.decider ? 1 : 0, extra: null };
  };

  /** Rows cleared since extra time began, seat 0's less seat 1's. */
  const extraLead = ({ seats: [a, b], extra }: BlockzoneTradeState): number => (extra ? a.well.lines - extra[0] - (b.well.lines - extra[1]) : 0);
  const isOver = (s: BlockzoneTradeState): boolean => s.seats.some(out) || s.tick >= runTicks || (s.tick >= fullTicks && (!s.extra || extraLead(s) !== 0));

  /** Still in when the other is out; else more points, then the lower stack. Both out on one tick is a draw, unless it must be settled. */
  const winner = (s: BlockzoneTradeState): number | null => {
    const [a, b] = s.seats;
    if (out(a) !== out(b)) return out(a) ? 1 : 0;
    if (out(a) && !s.settle) return null;
    const lead = extraLead(s) || a.score - b.score || tradeHeight(b) - tradeHeight(a);
    return lead === 0 ? null : lead > 0 ? 0 : 1;
  };

  /**
   * One seat's tick on its own: its well, what its clear answers, what lands on it. `send` is what is left for the other player.
   * `clear`: a clear still playing out goes on ("play"), or is played out at once, the well then going on ("settle") or over ("end").
   */
  const turn = (p: TradeSeat, input: ArcadeInputEvent | null, tick: number, clear: "play" | "settle" | "end"): { seat: TradeSeat; send: number } => {
    const before = p.well;
    let well = zone.step(before, input);
    if (clear !== "play" && !well.ended) well = bf6Resolve(well);
    if (clear === "end" && !well.ended) well = { ...well, ended: 1, endTick: tick };
    // The rows the piece itself cleared; those a fall clears after it are the cascade's.
    const direct = well.lines - before.lines - ((well.chained ?? 0) - (before.chained ?? 0));
    const locked = well.pieces > before.pieces;
    let seat: TradeSeat = { ...p, well: { ...well, pts: 0 }, score: Math.min(BF6_CORE_MAX, p.score + (well.pts ?? 0)) };
    let send = 0;
    if (direct > 0) {
      const played = attackPlay(p.lane, T.worth[direct] ?? 0);
      send = played.send;
      seat = { ...seat, lane: played.lane };
    } else if (locked) seat = { ...seat, lane: attackMiss(p.lane) };
    if (!seat.well.ended && !seat.well.chain) {
      // Between two pieces: one has just locked, or its clear has just played out.
      const rows = attackDue(seat.lane, tick, locked || !!before.chain, T.brim - bfStackHeight(seat.well.board));
      if (rows) seat = land(seat, rows, tick);
    }
    return { seat, send };
  };

  const play = (s: BlockzoneTradeState, inputs: readonly (ArcadeInputEvent | null)[], clear: "play" | "settle" | "end"): BlockzoneTradeState => {
    const tick = s.tick + 1;
    const a = turn(s.seats[0], inputs[0] ?? null, tick, clear);
    const b = turn(s.seats[1], inputs[1] ?? null, tick, clear);
    // What is sent at the buzzer could never land, and would only change whose stack is lower.
    const receive = (p: TradeSeat, rows: number, from: number): TradeSeat => (rows && clear !== "end" ? { ...p, lane: attackComes(p.lane, rows, from, tick) } : p);
    return { ...s, tick, seats: [receive(a.seat, b.send, 1), receive(b.seat, a.send, 0)] };
  };

  const step = (s: BlockzoneTradeState, inputs: readonly (ArcadeInputEvent | null)[]): BlockzoneTradeState => {
    if (isOver(s)) return s;
    const tick = s.tick + 1;
    if (tick < fullTicks) return play(s, inputs, "play");
    const on = { ...s, seats: [setBack(s.seats[0]), setBack(s.seats[1])] as const };
    if (s.extra) return play(on, inputs, tick >= runTicks ? "end" : "play");
    const end = play(s, inputs, "end");
    if (!s.settle || winner(end) !== null || end.seats.some(out)) return end;
    // Clears made by the buzzer are in what was just compared, so they are played out first and none of them wins extra time.
    const level = play(on, inputs, "settle");
    return { ...level, extra: [level.seats[0].well.lines, level.seats[1].well.lines] };
  };

  return {
    id: "blockzonelive", rev: BLOCKZONE_TRADE_REV, seats: 2, oneLevel: true, runTicks, delayTicks: T.delayTicks, late: "queue", sendMs: 100,
    inputRanges: [
      inputRange(BF_INPUT_MOVE, [-(BF_W - 1), BF_W - 1]), inputRange(BF_INPUT_TURN, [-1, 1]), inputRange(BF_INPUT_DROP), inputRange(BF_INPUT_HOLD), inputRange(BF_INPUT_DOWN),
      inputRange(BF_INPUT_SOFT, [0, 1]),
    ],
    init, step, isOver,
    // The points are Blockzone's own, 0 to 200, so the round's score is them. The match decides the winner, whatever they say.
    standing: (s) => ({ points: s.seats.map((p) => p.score), winner: winner(s) }),
    score: (result, seat) => result.points[seat]!,
    sums: (s) => [
      s.tick, s.settle, ...(s.extra ?? [-1, -1]),
      ...s.seats.flatMap((p) => [
        bfCheckpoint(p.well).checksum, ...p.well.queue, p.well.held, p.well.fall, p.well.lock, p.well.resets, p.well.soft ?? 0, p.well.chained ?? 0, p.well.pieces, ...chainSums(p.well),
        p.score, p.gaps, ...attackSums(p.lane),
      ]),
    ],
  };
}

export const blockzoneTradeGame = blockzoneTradeWith(BLOCKZONE_TRADE);
