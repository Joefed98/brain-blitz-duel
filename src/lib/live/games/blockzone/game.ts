/**
 * Blockzone versus, blockzoneLiveRev 1 (24 Dec 2026; docs/live/games/blockzone.md): two players, a well each, the same
 * pieces in the same order from the seed. Clearing rows sends rows to the other player. Sent rows wait in a queue both can
 * see; the receiver's own clears cancel them, and what is left lands when its warning is up. A player whose well tops out
 * loses at once; if both last to the buzzer, more points win, and level points go to the lower stack (tuning.ts `buzzer`).
 * Level on both is a draw, except in a ranked or knockout match, where the next player to clear a row wins.
 *
 * A prototype: no room, practice or rated game deals it, and Blockzone itself is untouched. Each well is played by
 * Blockzone's own step (blockfall.ts, blockfallRev 6: cascades, Hold, its kicks, bags and points), imported and unchanged.
 * This file adds only what passes between the wells. Both are settled on the server from the two players' inputs, so
 * neither phone decides what the other receives. It fills in the live contract (field/game.ts) itself rather than through
 * `boardsGame`, whose effects can't be seen or cancelled by the board they are on their way to.
 *
 * One tick, the same for both seats so neither has an edge: both wells step; each player's clears cancel rows waiting for
 * them; rows whose warning is up land; then what each player has left over joins the other's queue.
 */
import {
  BF6_CORE_MAX, BF6_START_SQUARE, BF_INPUT_DOWN, BF_INPUT_DROP, BF_INPUT_HOLD, BF_INPUT_MOVE, BF_INPUT_SOFT, BF_INPUT_TURN, BF_W, BF_ZONE_RUN_TICKS, BLOCKFALL_REV_CASCADE, bf6Init,
  bf6Resolve, bfCheckpoint, bfFits, bfStackHeight, blockfallGameFor, type BfState,
} from "@/lib/arcade/blockfall";
import { inputRange, rngBelow, TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import type { FieldGame, FieldSetup } from "../../field/game";
import { BLOCKZONE_LIVE_TUNING, type BlockzoneLiveTuning } from "./tuning";

export const BLOCKZONE_LIVE_REV = 1;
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
  /** Blockzone's points, never above 200: the player's score for the round. */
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
  /** 1 in a ranked or knockout match, which must have a winner. */
  mustWin: number;
  /** Its extra time, when level at the buzzer: each seat's rows as it began. The first to have cleared more since then wins. */
  extra: readonly [number, number] | null;
}

const zone = blockfallGameFor(BLOCKFALL_REV_CASCADE);

export const waitingRows = (seat: Pick<BlockzoneSeat, "waiting">): number => seat.waiting.reduce((n, w) => n + w.rows, 0);
/** How high a player's stack stands with what is still waiting for them counted as landed: what level points at the buzzer go to. */
export const blockzoneLiveHeight = (seat: BlockzoneSeat): number => bfStackHeight(seat.well.board) + waitingRows(seat);

const out = (p: BlockzoneSeat): boolean => p.well.ended === 2;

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

/** A clear still playing out, for the checksum. */
const chainSums = ({ chain: c }: BfState): number[] => (c ? [c.phase, c.wait, c.link, ...c.rows, ...c.groups] : [0]);

/** Blockzone's own clock ends a well at 90 seconds. In extra time it is set back, inside its last speed, and runs on. */
const EXTRA_BACK = 10 * TICKS_PER_SECOND;
function setBack(p: BlockzoneSeat): BlockzoneSeat {
  const { well } = p;
  if (well.tick + 1 < BF_ZONE_RUN_TICKS) return p;
  return { ...p, well: { ...well, tick: well.tick - EXTRA_BACK, clearTick: well.clearTick - EXTRA_BACK, lockTick: well.lockTick - EXTRA_BACK } };
}

/** The match with the seats swapped: what the other player sees (and the fairness proof's mirror). */
export const blockzoneLiveSwap = (s: BlockzoneLiveState): BlockzoneLiveState => ({ ...s, seats: [s.seats[1], s.seats[0]], extra: s.extra && [s.extra[1], s.extra[0]] });

/** The game on a set of numbers: the dealt ones (`blockzoneLiveGame`), or others to try (scripts/live-blockzone-play.ts). */
export function blockzoneLiveWith(T: BlockzoneLiveTuning): FieldGame<BlockzoneLiveState> {
  if (T.warnTicks < 2 * T.delayTicks) throw new Error("blockzonelive: the warning must be at least twice the settling delay, or a player's own well could be corrected");
  if (T.seconds * TICKS_PER_SECOND > BF_ZONE_RUN_TICKS) throw new Error("blockzonelive: 90 seconds at most");
  // Normal's own numbers, written out: solo Blockzone may change its Normal, and a live match must not change with it.
  const LEVEL = { gravityPct: T.gravityPct, lockDelay: T.lockTicks, previews: T.previews, startMin: 0, startMax: 0, startGaps: 0, startRowMax: 0 };
  const fullTicks = T.seconds * TICKS_PER_SECOND;
  const runTicks = fullTicks + T.extraSeconds * TICKS_PER_SECOND;

  const init = (seed: number, setup: FieldSetup): BlockzoneLiveState => {
    const seat = (): BlockzoneSeat => ({ well: { ...bf6Init(seed), lv6: LEVEL }, score: 0, waiting: [], gaps: (seed ^ 0x51c3a7d9) | 0, sent: 0, cancelled: 0, landed: 0 });
    return { tick: 0, seats: [seat(), seat()], mustWin: setup.mustWin ? 1 : 0, extra: null };
  };

  /** Rows cleared since extra time began, seat 0's less seat 1's. */
  const extraLead = ({ seats: [a, b], extra }: BlockzoneLiveState): number => (extra ? a.well.lines - extra[0] - (b.well.lines - extra[1]) : 0);
  const isOver = (s: BlockzoneLiveState): boolean => s.seats.some(out) || s.tick >= runTicks || (s.tick >= fullTicks && (!s.extra || extraLead(s) !== 0));

  /** Still in when the other is out; else what `buzzer` compares. Both out on one tick is a draw, unless it must have a winner: then it compares the same. */
  const winner = (s: BlockzoneLiveState): number | null => {
    const [a, b] = s.seats;
    if (out(a) !== out(b)) return out(a) ? 1 : 0;
    if (out(a) && !s.mustWin) return null;
    const lower = blockzoneLiveHeight(b) - blockzoneLiveHeight(a);
    const lead = extraLead(s) || (T.buzzer === "points" ? a.score - b.score : 0) || lower;
    return lead === 0 ? null : lead > 0 ? 0 : 1;
  };

  /**
   * One seat's tick on its own: its well, what it cancels, what lands on it. `send` is what is left for the other player.
   * `clear`: a clear still playing out goes on ("play"), or is played out at once, the well then going on ("settle") or over ("end").
   */
  const turn = (p: BlockzoneSeat, input: ArcadeInputEvent | null, tick: number, clear: "play" | "settle" | "end"): { seat: BlockzoneSeat; send: number } => {
    const before = p.well;
    let well = zone.step(before, input);
    if (clear !== "play" && !well.ended) well = bf6Resolve(well);
    if (clear === "end" && !well.ended) well = { ...well, ended: 1, endTick: tick };
    const byCascade = (well.chained ?? 0) - (before.chained ?? 0);
    const direct = (well.lines - before.lines - byCascade) as 0 | 1 | 2 | 3 | 4;
    let seat: BlockzoneSeat = { ...p, well: { ...well, pts: 0 }, score: Math.min(BF6_CORE_MAX, p.score + (well.pts ?? 0)) };
    let send = 0;
    if (direct + byCascade > 0) {
      const { waiting, used } = cancel(p.waiting, T.cancels[direct] + byCascade * T.cascadeCancels);
      send = Math.max(0, T.sends[direct] + byCascade * T.cascadeSends - used);
      seat = { ...seat, waiting, cancelled: p.cancelled + used, sent: p.sent + send };
    }
    // Nothing lands while a clear is still playing out: it lands the moment the well is still.
    while (seat.waiting.length && seat.waiting[0]!.at <= tick && !seat.well.ended && !seat.well.chain) {
      seat = land({ ...seat, waiting: seat.waiting.slice(1) }, seat.waiting[0]!.rows);
    }
    return { seat, send };
  };

  const play = (s: BlockzoneLiveState, inputs: readonly (ArcadeInputEvent | null)[], clear: "play" | "settle" | "end"): BlockzoneLiveState => {
    const tick = s.tick + 1;
    const a = turn(s.seats[0], inputs[0] ?? null, tick, clear);
    const b = turn(s.seats[1], inputs[1] ?? null, tick, clear);
    const receive = (p: BlockzoneSeat, rows: number): BlockzoneSeat => (rows ? { ...p, waiting: [...p.waiting, { rows, at: tick + T.warnTicks }] } : p);
    return { ...s, tick, seats: [receive(a.seat, b.send), receive(b.seat, a.send)] };
  };

  const step = (s: BlockzoneLiveState, inputs: readonly (ArcadeInputEvent | null)[]): BlockzoneLiveState => {
    if (isOver(s)) return s;
    const tick = s.tick + 1;
    if (tick < fullTicks) return play(s, inputs, "play");
    const on = { ...s, seats: [setBack(s.seats[0]), setBack(s.seats[1])] as const };
    if (s.extra) return play(on, inputs, tick >= runTicks ? "end" : "play");
    const end = play(s, inputs, "end");
    if (!s.mustWin || winner(end) !== null || end.seats.some(out)) return end;
    // Clears made by the buzzer are in what was just compared, so they are played out first and none of them wins extra time.
    const level = play(on, inputs, "settle");
    return { ...level, extra: [level.seats[0].well.lines, level.seats[1].well.lines] };
  };

  return {
    id: "blockzonelive", rev: BLOCKZONE_LIVE_REV, seats: 2, oneLevel: true, runTicks, delayTicks: T.delayTicks, late: "queue", sendMs: 100,
    inputRanges: [
      inputRange(BF_INPUT_MOVE, [-(BF_W - 1), BF_W - 1]), inputRange(BF_INPUT_TURN, [-1, 1]), inputRange(BF_INPUT_DROP), inputRange(BF_INPUT_HOLD), inputRange(BF_INPUT_DOWN),
      inputRange(BF_INPUT_SOFT, [0, 1]),
    ],
    init, step, isOver,
    // The points are Blockzone's own, 0 to 200, so the round's score is them. The match decides the winner, whatever they say.
    standing: (s) => ({ points: s.seats.map((p) => p.score), winner: winner(s) }),
    score: (result, seat) => result.points[seat]!,
    sums: (s) => [
      s.tick, s.mustWin, ...(s.extra ?? [-1, -1]),
      ...s.seats.flatMap((p) => [
        bfCheckpoint(p.well).checksum, ...p.well.queue, p.well.held, p.well.fall, p.well.lock, p.well.resets, p.well.soft ?? 0, p.well.chained ?? 0, p.well.pieces, ...chainSums(p.well),
        p.score, p.gaps, p.sent, p.cancelled, p.landed, p.waiting.length, ...p.waiting.flatMap((w) => [w.rows, w.at]),
      ]),
    ],
  };
}

export const blockzoneLiveGame = blockzoneLiveWith(BLOCKZONE_LIVE_TUNING);
