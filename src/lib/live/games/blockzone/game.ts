/**
 * Blockzone versus, blockzoneLiveRev 1 (24 Dec 2026; docs/live/games/blockzone.md): two players, a well each, the same
 * pieces in the same order from the seed. Clearing rows sends rows to the other player. Sent rows wait in a queue both can
 * see; the receiver's own clears cancel them, and what is left lands when its warning is up. A player whose well tops out
 * loses; if both last to the buzzer, the better board wins (tuning.ts `buzzer`).
 *
 * A prototype: no room, practice or rated game deals it, and Blockzone itself is untouched. Each well is played by
 * Blockzone's own step (blockfall.ts, blockfallRev 6: cascades, Hold, its kicks, bags and points), imported and unchanged.
 * This file adds only what passes between the wells. Both are settled on the server from the two players' inputs, so
 * neither phone decides what the other receives.
 *
 * One tick, the same for both seats so neither has an edge: both wells step; each player's clears cancel rows waiting for
 * them; rows whose warning is up land; then what each player has left over joins the other's queue.
 */
import {
  BF6_CORE_MAX, BF6_START_SQUARE, BF_INPUT_DOWN, BF_INPUT_DROP, BF_INPUT_HOLD, BF_INPUT_MOVE, BF_INPUT_SOFT, BF_INPUT_TURN, BF_W, BLOCKFALL_REV_CASCADE, bf6Init,
  bf6Resolve, bfCheckpoint, bfFits, bfStackHeight, blockfallGameFor, type BfState,
} from "@/lib/arcade/blockfall";
import { inputRange, rngBelow, TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { BLOCKFALL6_LEVELS } from "@/lib/arcade/retroLevels";
import type { FieldGame, FieldResult } from "../../field/game";
import { BLOCKZONE_LIVE_TUNING as T } from "./tuning";

export const BLOCKZONE_LIVE_REV = 1;
export const BLOCKZONE_LIVE_RUN_TICKS = T.seconds * TICKS_PER_SECOND;
/** The squares of rows a player was sent: Blockzone's steel starting squares, so its own renderer draws them. */
export const BLOCKZONE_LIVE_SENT_SQUARE = BF6_START_SQUARE;

/** Rows on their way: how many, and the tick they land on. */
export interface WaitingRows {
  rows: number;
  at: number;
}

export interface BlockzoneSeat {
  /** Blockzone's own state. Its `pts` is always 0 here: the points are moved to `score` each tick, so 200 never ends a match. */
  well: BfState;
  /** Blockzone's points, never above 200. They do not decide the match. */
  score: number;
  /** Rows sent by the other player and not landed yet, oldest first. */
  waiting: readonly WaitingRows[];
  /** The stream the landed rows' gaps come from: the same for both seats, so the nth landing has the same gap for either. */
  gaps: number;
  sent: number;
  cancelled: number;
  landed: number;
}

export interface BlockzoneLiveState {
  tick: number;
  seats: readonly [BlockzoneSeat, BlockzoneSeat];
}

const zone = blockfallGameFor(BLOCKFALL_REV_CASCADE);
const LEVEL = { ...BLOCKFALL6_LEVELS.normal, gravityPct: T.gravityPct, lockDelay: T.lockTicks, previews: T.previews };

export const waitingRows = (seat: Pick<BlockzoneSeat, "waiting">): number => seat.waiting.reduce((n, w) => n + w.rows, 0);
/** How high a player's stack stands with what is still waiting for them counted as landed: what the buzzer compares. */
export const blockzoneLiveHeight = (seat: BlockzoneSeat): number => bfStackHeight(seat.well.board) + waitingRows(seat);

function init(seed: number): BlockzoneLiveState {
  const seat = (): BlockzoneSeat => ({ well: { ...bf6Init(seed), lv6: LEVEL }, score: 0, waiting: [], gaps: (seed ^ 0x51c3a7d9) | 0, sent: 0, cancelled: 0, landed: 0 });
  return { tick: 0, seats: [seat(), seat()] };
}

const isOver = (s: BlockzoneLiveState): boolean => s.tick >= BLOCKZONE_LIVE_RUN_TICKS || s.seats.some((p) => p.well.ended === 2);

/** Takes up to `n` rows off the front of a queue. */
function cancel(waiting: readonly WaitingRows[], n: number): { waiting: readonly WaitingRows[]; used: number } {
  let left = n;
  const out = waiting.flatMap((w) => {
    const take = Math.min(left, w.rows);
    left -= take;
    return take === w.rows ? [] : [{ ...w, rows: w.rows - take }];
  });
  return { waiting: out, used: n - left };
}

/** Rows come up from the floor, full but for one gap. A square pushed out of the top ends the run; the falling piece rides up. */
function land(p: BlockzoneSeat, rows: number): BlockzoneSeat {
  const gap = rngBelow(p.gaps, BF_W);
  const { board, piece } = p.well;
  const out = board.slice(0, rows * BF_W).some((v) => v !== 0);
  const row = Array.from({ length: BF_W }, (_, x) => (x === gap.value ? 0 : BLOCKZONE_LIVE_SENT_SQUARE));
  const raised = [...board.slice(rows * BF_W), ...Array.from({ length: rows }, () => row).flat()];
  let y = piece.y;
  // It fitted before, so `rows` higher it fits again: this always ends.
  while (!bfFits(raised, piece.shape, piece.turn, piece.x, y)) y--;
  const well: BfState = { ...p.well, board: raised, piece: { ...piece, y }, ...(out ? { ended: 2, endTick: p.well.tick } : {}) };
  return { ...p, well, gaps: gap.state, landed: p.landed + rows };
}

/** One seat's tick on its own: its well, what it cancels, what lands on it. `send` is what is left for the other player. */
function turn(p: BlockzoneSeat, input: ArcadeInputEvent | null, tick: number): { seat: BlockzoneSeat; send: number } {
  const before = p.well;
  let well = zone.step(before, input);
  if (tick >= BLOCKZONE_LIVE_RUN_TICKS && !well.ended) well = { ...bf6Resolve(well), chain: null, ended: 1, endTick: tick };
  const byCascade = (well.chained ?? 0) - (before.chained ?? 0);
  const direct = well.lines - before.lines - byCascade;
  let seat: BlockzoneSeat = { ...p, well: { ...well, pts: 0 }, score: Math.min(BF6_CORE_MAX, p.score + (well.pts ?? 0)) };
  let send = 0;
  if (direct + byCascade > 0) {
    const { waiting, used } = cancel(p.waiting, T.cancels[direct as 0 | 1 | 2 | 3 | 4] + byCascade * T.cascadeCancels);
    send = Math.max(0, T.sends[direct as 0 | 1 | 2 | 3 | 4] + byCascade * T.cascadeSends - used);
    seat = { ...seat, waiting, cancelled: p.cancelled + used, sent: p.sent + send };
  }
  // Nothing lands while a clear is still playing out: it lands the moment the well is still.
  while (seat.waiting.length && seat.waiting[0]!.at <= tick && !seat.well.ended && !seat.well.chain) {
    seat = land({ ...seat, waiting: seat.waiting.slice(1) }, seat.waiting[0]!.rows);
  }
  return { seat, send };
}

function step(s: BlockzoneLiveState, inputs: readonly (ArcadeInputEvent | null)[]): BlockzoneLiveState {
  if (isOver(s)) return s;
  const tick = s.tick + 1;
  const [a, b] = [turn(s.seats[0], inputs[0] ?? null, tick), turn(s.seats[1], inputs[1] ?? null, tick)];
  const receive = (p: BlockzoneSeat, rows: number): BlockzoneSeat => (rows ? { ...p, waiting: [...p.waiting, { rows, at: tick + T.warnTicks }] } : p);
  return { tick, seats: [receive(a.seat, b.send), receive(b.seat, a.send)] };
}

/** Still in when the other is out; else, at the buzzer, what the tuning's `buzzer` compares. Both out on one tick is a draw. */
function winner(s: BlockzoneLiveState): number | null {
  const [a, b] = s.seats;
  const out = [a, b].map((p) => Number(p.well.ended === 2));
  if (out[0] !== out[1]) return out[0] ? 1 : 0;
  if (out[0]) return null;
  const lower = blockzoneLiveHeight(b) - blockzoneLiveHeight(a);
  const lead = T.buzzer === "points" ? a.score - b.score || lower : lower || a.well.lines - b.well.lines;
  return lead === 0 ? null : lead > 0 ? 0 : 1;
}

const result = (s: BlockzoneLiveState): FieldResult => ({ points: s.seats.map((p) => p.well.lines), winner: winner(s), endTick: s.tick });

/** Each seat's score out of 200, Blockzone's own points. The match's winner is `result().winner`, whatever these say. */
export const blockzoneLiveScores = (s: BlockzoneLiveState): number[] => s.seats.map((p) => p.score);

export const blockzoneLiveGame: FieldGame<BlockzoneLiveState> = {
  id: "blockzonelive",
  rev: BLOCKZONE_LIVE_REV,
  seats: 2,
  runTicks: BLOCKZONE_LIVE_RUN_TICKS,
  inputRanges: [
    inputRange(BF_INPUT_MOVE, [-(BF_W - 1), BF_W - 1]), inputRange(BF_INPUT_TURN, [-1, 1]), inputRange(BF_INPUT_DROP), inputRange(BF_INPUT_HOLD), inputRange(BF_INPUT_DOWN),
    inputRange(BF_INPUT_SOFT, [0, 1]),
  ],
  init,
  step,
  isOver,
  result,
  sums: (s) => [s.tick, ...s.seats.flatMap((p) => [bfCheckpoint(p.well).checksum, ...p.well.queue, p.score, p.gaps, p.sent, p.cancelled, p.landed, ...p.waiting.flatMap((w) => [w.rows, w.at])])],
};

/** The match with the seats swapped: what the other player sees (and the fairness proof's mirror). */
export const blockzoneLiveSwap = (s: BlockzoneLiveState): BlockzoneLiveState => ({ ...s, seats: [s.seats[1], s.seats[0]] });
