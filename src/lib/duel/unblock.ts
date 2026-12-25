/**
 * Unblock rules. Shared by the phone (to decide what a drag may do) and by the
 * server (to replay the moves a phone sends). Pure logic, no rendering.
 */

import { roomFor } from "./longRound";
import { UNBLOCK_COLS, lotOf, type UnblockGate, type UnblockLotArg, type UnblockVehicle } from "./types";

/*
 * Every rule takes the lot: a size `n` (columns = rows, the exit on row 2; `unblockCols(puzzle)`), 7 by default: every
 * deal before the difficulty levels, and Normal, Hard and Expert up to unblockRev 4; Easy's lot is 6×6
 * (src/lib/levels/pattern/unblock.levels.ts). The Pattern redesign's tall lots (unblockRev 5: Hard 7×8, Expert 7×9, the
 * exit on the middle row) pass the whole lot, `unblockLot(puzzle)`. A number and the same square lot as an object
 * play identically.
 */

export interface UnblockMove {
  id: number;
  /** New column for a horizontal vehicle, new row for a vertical one. */
  to: number;
}

export function vehicleCells(v: UnblockVehicle, lot: UnblockLotArg = UNBLOCK_COLS): number[] {
  const N = lotOf(lot).cols;
  return Array.from({ length: v.len }, (_, i) =>
    v.axis === "h" ? v.row * N + v.col + i : (v.row + i) * N + v.col,
  );
}

export function occupancy(vehicles: UnblockVehicle[], skipId?: number, N: UnblockLotArg = UNBLOCK_COLS): Set<number> {
  const cells = new Set<number>();
  for (const v of vehicles) {
    if (v.id === skipId) continue;
    for (const cell of vehicleCells(v, N)) cells.add(cell);
  }
  return cells;
}

export function position(v: UnblockVehicle): number {
  return v.axis === "h" ? v.col : v.row;
}

function withPosition(v: UnblockVehicle, to: number): UnblockVehicle {
  return v.axis === "h" ? { ...v, col: to } : { ...v, row: to };
}

/** The lowest and highest position this vehicle can slide to right now. */
export function slideRange(vehicles: UnblockVehicle[], id: number, lot: UnblockLotArg = UNBLOCK_COLS): { min: number; max: number } {
  const v = vehicles.find((entry) => entry.id === id);
  if (!v) return { min: 0, max: 0 };
  const { cols: N, rows } = lotOf(lot);
  // The far edge along the vehicle's own axis: the last column for a sideways car, the last row for an upright one.
  const end = v.axis === "h" ? N - 1 : rows - 1;
  const blocked = occupancy(vehicles, id, lot);
  const start = position(v);

  let min = start;
  while (min - 1 >= 0) {
    const cell = v.axis === "h" ? v.row * N + (min - 1) : (min - 1) * N + v.col;
    if (blocked.has(cell)) break;
    min -= 1;
  }
  let max = start;
  while (max + v.len <= end) {
    const next = max + v.len;
    const cell = v.axis === "h" ? v.row * N + next : next * N + v.col;
    if (blocked.has(cell)) break;
    max += 1;
  }
  return { min, max };
}

/** Where a drag actually lands: clamped to the first obstacle or the edge. */
export function clampSlide(vehicles: UnblockVehicle[], id: number, wanted: number, N: UnblockLotArg = UNBLOCK_COLS): number {
  const { min, max } = slideRange(vehicles, id, N);
  return Math.max(min, Math.min(max, wanted));
}

export function applyMove(vehicles: UnblockVehicle[], move: UnblockMove, N: UnblockLotArg = UNBLOCK_COLS): UnblockVehicle[] | null {
  const v = vehicles.find((entry) => entry.id === move.id);
  if (!v) return null;
  const { min, max } = slideRange(vehicles, move.id, N);
  if (!Number.isInteger(move.to) || move.to < min || move.to > max) return null;
  if (move.to === position(v)) return null;
  return vehicles.map((entry) => (entry.id === move.id ? withPosition(entry, move.to) : entry));
}

/** The position a gate asks of its vehicle: the end of its own lane. */
export function gatePosition(v: UnblockVehicle, side: 1 | -1, lot: UnblockLotArg = UNBLOCK_COLS): number {
  const { cols, rows } = lotOf(lot);
  return side === 1 ? (v.axis === "h" ? cols : rows) - v.len : 0;
}

/** Whether a gate's vehicle stands at it. */
export function gateHome(vehicles: readonly UnblockVehicle[], gate: UnblockGate, lot: UnblockLotArg = UNBLOCK_COLS): boolean {
  const v = vehicles.find((x) => x.id === gate.id);
  return !!v && position(v) === gatePosition(v, gate.side, lot);
}

/** Solved when the gold car's nose reaches the exit gap on the right edge (unblockRev 6: every marked vehicle at its gate at once). */
export function isSolved(vehicles: UnblockVehicle[], lot: UnblockLotArg = UNBLOCK_COLS): boolean {
  const gates = lotOf(lot).gates;
  if (gates) return gates.every((g) => gateHome(vehicles, g, lot));
  const gold = vehicles.find((v) => v.id === 0);
  if (!gold) return false;
  const { cols, exit } = lotOf(lot);
  return gold.axis === "h" && gold.row === exit && gold.col + gold.len === cols;
}

export function encodeMoves(moves: UnblockMove[]): string {
  return moves.map((m) => `${m.id}:${m.to}`).join(",");
}

export function decodeMoves(raw: string): UnblockMove[] {
  return raw
    .split(",")
    .map((part) => part.split(":"))
    .map(([id, to]) => ({ id: Number.parseInt(id ?? "", 10), to: Number.parseInt(to ?? "", 10) }))
    .filter((m) => Number.isInteger(m.id) && Number.isInteger(m.to))
    .slice(0, roomFor(200));
}

/** The moves a stamp counts: unblockRev 4 (the Pattern overhaul) the slides on the board, older stamps every slide. */
export function countedMoves(replay: UnblockReplay, undoGivesBack: boolean): number {
  return undoGivesBack ? replay.net : replay.moves;
}

export interface UnblockReplay {
  solved: boolean;
  /** Legal moves actually played. */
  moves: number;
  /**
   * The slides still on the board: every slide played less those Undo or Reset took back (unblockRev 4, the Pattern
   * overhaul: Undo gives the move back). Older stamps count `moves`.
   */
  net: number;
  /** The layout as it stood when the player stopped. */
  vehicles: UnblockVehicle[];
}

/** Replays the phone's moves on the stored layout; illegal moves are dropped. */
export function replayUnblock(start: UnblockVehicle[], moves: UnblockMove[], N: UnblockLotArg = UNBLOCK_COLS): UnblockReplay {
  let state = start.map((v) => ({ ...v }));
  let played = 0;
  const history = [state];
  for (const move of moves) {
    if (move.id === -1 && move.to === 0) { if (history.length > 1) history.pop(); state = history[history.length - 1]!; continue; }
    if (move.id === -2 && move.to === 0) { history.length = 1; state = history[0]!; continue; }
    const next = applyMove(state, move, N);
    if (!next) continue;
    state = next;
    history.push(state);
    played += 1;
    if (isSolved(state, N)) break;
  }
  return { solved: isSolved(state, N), moves: played, net: history.length - 1, vehicles: state };
}

export function serialiseLayout(vehicles: UnblockVehicle[]): string {
  return vehicles.map((v) => `${v.id}${v.axis}${v.len}${v.row}${v.col}`).join(",");
}

/** Reads "0h2,10v3,..." — the id may be more than one digit. */
export function parseLayout(raw: string): UnblockVehicle[] {
  const out: UnblockVehicle[] = [];
  for (const part of raw.split(",")) {
    const match = /^(\d+)([hv])(\d)(\d)(\d)$/.exec(part.trim());
    if (!match) continue;
    out.push({
      id: Number.parseInt(match[1]!, 10),
      axis: match[2] === "v" ? "v" : "h",
      len: Number.parseInt(match[3]!, 10),
      row: Number.parseInt(match[4]!, 10),
      col: Number.parseInt(match[5]!, 10),
    });
  }
  return out;
}
