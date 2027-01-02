/**
 * Live Blockzone's wells as they are drawn (display only): this player's by Blockzone's own renderer, unchanged, with the attack's
 * walls on it; a player's whole well in small, for the header; and a well at any size with its name's colour, for the replay and the
 * TV. Everything stands where the rules have it: a square is a square of the board.
 */
import { BF6_START_SQUARE, BF_H, BF_HIDDEN, BF_W, bfCells, type BfState } from "@/lib/arcade/blockfall";
import { BF_COLOURS } from "@/lib/arcade/blockfall.renderer";
import { blockzoneLayout, drawBlockzoneNeon, type BlockzoneLayout } from "@/lib/arcade/blockzoneNeon.renderer";
import { ATTACK_INKS, drawAttackFlights, drawAttackHits, drawAttackWalls, type AttackGate, type Spot } from "../kit/attackLook.renderer";
import type { AttackMoment } from "../kit/attackWatch";
import { waitingIn } from "../kit/attack";
import type { TradeSeat } from "./trade";

/** The attack's walls stand on the well's own. */
export function gateOf(L: BlockzoneLayout, you: string = ATTACK_INKS.you, them: string = ATTACK_INKS.them): AttackGate {
  const wide = Math.max(4, L.s * 0.2);
  return { left: Math.max(wide / 2 + 1, L.x - 2), right: L.x + L.s * BF_W + 2, foot: L.y + L.s * BF_H, unit: L.s, wide, you, them };
}
/** Where the squares of a clear set off from. */
export function clearSpots(L: BlockzoneLayout, well: BfState): Spot[] {
  const rows = well.cleared.length ? well.cleared.map((r) => r - BF_HIDDEN) : [BF_H - 1];
  return Array.from({ length: 8 }, (_, i) => ({ x: L.x + L.s * (1 + ((i * 3.7) % 8)), y: L.y + L.s * (rows[i % rows.length]! + 0.5) }));
}

export interface WellLook {
  moments: readonly AttackMoment[];
  now: number;
  tick: number;
  still: boolean;
  /** The player is away, or the match was lost there: unlit. */
  dim?: boolean;
  inks?: readonly [string, string];
}
/** A player's well, whole, in `width` × `height` from the context's own corner. */
export function drawWell(c: CanvasRenderingContext2D, seat: TradeSeat, width: number, height: number, look: WellLook): BlockzoneLayout {
  const L = blockzoneLayout(width, height);
  // Blockzone's own end of a run (its lock sweep and "Run banked") belongs to a run played alone.
  drawBlockzoneNeon(c, { ...seat.well, ended: 0 }, { width, height });
  const gate = gateOf(L, ...(look.inks ?? []));
  drawAttackWalls(c, gate, seat.lane, look.tick, look.still);
  drawAttackHits(c, gate, look.moments, look.now, look.still);
  if (look.dim) {
    c.save();
    c.globalCompositeOperation = "saturation";
    c.fillStyle = "#777777";
    c.fillRect(0, 0, width, height);
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "rgba(4,6,18,0.5)";
    c.fillRect(0, 0, width, height);
    c.restore();
  }
  return L;
}

/** One well alone over the whole picture, `top` down from it. */
export function drawOne(c: CanvasRenderingContext2D, seat: TradeSeat, width: number, height: number, top: number, look: WellLook): void {
  c.fillStyle = "#070A24";
  c.fillRect(0, 0, width, height);
  c.save();
  c.translate(0, top);
  drawWell(c, seat, width, height - top, look);
  c.restore();
}

export const SMALL_WELL = { w: 26, h: 45 };
const CELL = 2.1;
const STEEL = "#8793B8";
/** The whole of a well in the header: its squares, the piece in hand and, at its side, what is coming to it. */
export function drawSmallWell(c: CanvasRenderingContext2D, seat: TradeSeat | null, ink: string, attacker: string, away: boolean): void {
  const { w, h } = SMALL_WELL;
  const [x0, y0] = [1.5, 1.5];
  c.clearRect(0, 0, w, h);
  c.fillStyle = "#04060F";
  c.fillRect(0, 0, BF_W * CELL + 3, h);
  const put = (col: number, row: number, colour: string): void => {
    if (row < 0) return;
    c.fillStyle = colour;
    c.fillRect(x0 + col * CELL, y0 + row * CELL, CELL - 0.3, CELL - 0.3);
  };
  let top = BF_H;
  if (seat) {
    const { board, piece, chain, ended } = seat.well;
    for (let row = 0; row < BF_H; row++)
      for (let col = 0; col < BF_W; col++) {
        const v = board[(row + BF_HIDDEN) * BF_W + col]!;
        if (!v) continue;
        top = Math.min(top, row);
        put(col, row, away || ended === 2 ? "#5A6890" : v === BF6_START_SQUARE ? STEEL : (BF_COLOURS[v - 1]?.rim ?? STEEL));
      }
    if (!ended && !chain && !away) for (const [cx, cy] of bfCells(piece.shape, piece.turn)) put(piece.x + cx, piece.y + cy - BF_HIDDEN, "#FFFFFF");
    const coming = Math.min(BF_H, waitingIn(seat.lane));
    c.fillStyle = attacker;
    for (let i = 0; i < coming; i++) c.fillRect(w - 2.4, h - 1.5 - (i + 1) * CELL, 2.4, CELL - 0.3);
  }
  c.strokeStyle = away ? "#66708C" : BF_H - top >= 15 ? "#FF4A4F" : ink;
  c.lineWidth = 1.5;
  c.strokeRect(0.75, 0.75, BF_W * CELL + 1.5, h - 1.5);
}

/** Two wells side by side, for the replay and the TV: where each stands, and what flies between them. `inks` by the wells' own order. */
export interface PairLook {
  moments: readonly [readonly AttackMoment[], readonly AttackMoment[]];
  now: number;
  tick: number;
  still: boolean;
  dim?: readonly [boolean, boolean];
  inks: readonly [string, string];
}
export function drawPair(c: CanvasRenderingContext2D, seats: readonly [TradeSeat, TradeSeat], width: number, height: number, { wells: [w, h], top, left }: { wells: readonly [number, number]; top: number; left: readonly [number, number] }, look: PairLook): void {
  c.fillStyle = "#070A24";
  c.fillRect(0, 0, width, height);
  const gates = ([0, 1] as const).map((i) => {
    c.save();
    c.translate(left[i]!, top);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    const inks = [look.inks[i]!, look.inks[1 - i]!] as const;
    const L = drawWell(c, seats[i]!, w, h, { moments: look.moments[i]!, now: look.now, tick: look.tick, still: look.still, dim: look.dim?.[i] ?? false, inks });
    c.restore();
    const gate = gateOf(L, ...inks);
    return { L, gate: { ...gate, left: gate.left + left[i]!, right: gate.right + left[i]!, foot: gate.foot + top } };
  });
  if (look.still) return;
  for (const i of [0, 1] as const) {
    const { L, gate } = gates[i]!;
    const to = gates[1 - i]!.gate;
    const sent = look.moments[i]!.filter((m) => m.k === "send");
    const from = clearSpots(L, seats[i]!.well).map((p) => ({ x: p.x + left[i]!, y: p.y + top }));
    drawAttackFlights(c, gate, sent, look.now, { from, rival: { x: i ? to.right : to.left, y: to.foot - 2 * to.unit }, big: L.s });
  }
}
