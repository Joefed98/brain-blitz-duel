/**
 * Tessellate's studs and sockets (blockRev 5, 22 Dec 2026, docs/gameplay/games/blockparty.md). Shared, pure.
 *
 * A connector sits on one side of one square of a piece and turns and flips with it, so a placement carries its pose
 * (0-3 quarter turns, +4 flipped over; blockParty.ts orientationOffsets). A stud must meet a socket of its own kind
 * across a shared edge, and a socket its stud. Facing an empty square either can wait. Facing a peg, the board's edge or
 * any other side of a piece it is a clash.
 */
import { orientationOffsets, type BlockGeometry, type Offsets } from "./blockParty";
import type { BlockConnector, BlockPlacement } from "./types";

export const BLOCK_REV_JOINS = 5;

/** The connector kinds, each its own shape and colour. */
export const BLOCK_JOIN_KINDS = ["round", "wedge", "block"] as const;

export interface PosedConnector {
  /** Index into the puzzle's connectors. */
  id: number;
  /** The square it sits on and the way it faces, in the posed piece's own rows and columns. */
  r: number;
  c: number;
  dr: number;
  dc: number;
  kind: number;
  stud: boolean;
}

/** A piece's connectors after `rot` quarter turns and an optional flip (the flip first, as orientationOffsets). */
export function posedConnectors(connectors: readonly BlockConnector[], piece: number, rot: number, flip: boolean, geo: BlockGeometry): PosedConnector[] {
  const base = geo.pieces[piece]!.cells;
  const turn = (r: number, c: number): [number, number] => {
    let p: [number, number] = flip ? [r, -c] : [r, c];
    for (let i = 0; i < ((rot % 4) + 4) % 4; i++) p = [p[1], -p[0]];
    return p;
  };
  const all = base.map(([r, c]) => turn(r, c));
  const r0 = Math.min(...all.map(([r]) => r)), c0 = Math.min(...all.map(([, c]) => c));
  return connectors.flatMap((k, id) => {
    if (k.piece !== piece) return [];
    const [r, c] = turn(k.r, k.c), [dr, dc] = turn(k.dr, k.dc);
    return [{ id, r: r - r0, c: c - c0, dr, dc: dc === 0 ? 0 : dc, kind: k.kind, stud: k.stud }];
  });
}

export const poseOf = (rot: number, flip: boolean): number => (((rot % 4) + 4) % 4) + (flip ? 4 : 0);

/** Whether a placement's squares are its piece in the pose it claims. */
export function poseFits(p: BlockPlacement, geo: BlockGeometry): boolean {
  if (!Number.isInteger(p.pose) || p.pose! < 0 || p.pose! > 7 || !geo.pieces[p.piece]) return false;
  const want: Offsets = orientationOffsets(p.piece, p.pose! & 3, p.pose! > 3, geo.pieces);
  const rows = p.cells.map((x) => Math.floor(x / geo.cols)), cols = p.cells.map((x) => x % geo.cols);
  const r0 = Math.min(...rows), c0 = Math.min(...cols);
  return want.length === p.cells.length && want.every(([r, c]) => p.cells.includes((r0 + r) * geo.cols + c0 + c));
}

export interface BoardConnector {
  id: number;
  piece: number;
  cell: number;
  /** The square it faces, or null off the board. */
  to: number | null;
  dr: number;
  dc: number;
  kind: number;
  stud: boolean;
}

/** Every placed connector on the board. */
export function boardConnectors(connectors: readonly BlockConnector[], placed: readonly BlockPlacement[], geo: BlockGeometry): BoardConnector[] {
  const n = geo.cols;
  return placed.flatMap((p) => {
    const r0 = Math.min(...p.cells.map((x) => Math.floor(x / n))), c0 = Math.min(...p.cells.map((x) => x % n));
    const pose = p.pose ?? 0;
    return posedConnectors(connectors, p.piece, pose & 3, pose > 3, geo).map((k) => {
      const r = r0 + k.r, c = c0 + k.c, tr = r + k.dr, tc = c + k.dc;
      return { id: k.id, piece: p.piece, cell: r * n + c, to: tr >= 0 && tr < n && tc >= 0 && tc < n ? tr * n + tc : null, dr: k.dr, dc: k.dc, kind: k.kind, stud: k.stud };
    });
  });
}

export interface JoinState {
  /** Joins made, each counted once. */
  matched: number;
  /** The connectors that clash. */
  clashes: BoardConnector[];
  /** Every piece in a clash, on either side of it. A drop makes a clash when the dropped piece is in one. */
  clashing: Set<number>;
  joined: Set<number>;
}

export function joinState(connectors: readonly BlockConnector[], placed: readonly BlockPlacement[], blockers: readonly number[], geo: BlockGeometry): JoinState {
  const on = boardConnectors(connectors, placed, geo);
  const owner = new Map<number, number>();
  for (const p of placed) for (const c of p.cells) owner.set(c, p.piece);
  const pegs = new Set(blockers);
  const out: JoinState = { matched: 0, clashes: [], clashing: new Set(), joined: new Set() };
  for (const k of on) {
    const other = k.to === null ? undefined : owner.get(k.to);
    if (k.to !== null && !pegs.has(k.to) && other === undefined) continue;
    const mate = on.find((m) => m.to === k.cell && m.cell === k.to && m.kind === k.kind && m.stud !== k.stud);
    if (mate) {
      out.joined.add(k.id);
      if (k.stud) out.matched++;
      continue;
    }
    out.clashes.push(k);
    out.clashing.add(k.piece);
    if (other !== undefined) out.clashing.add(other);
  }
  return out;
}
