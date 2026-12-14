/**
 * Tilt's 3D layout (the 3D engine's pilot, 14 Dec 2026; display only, never read by the sim). Pure arithmetic with no
 * three.js import: where every piece of the board stands, in the disc's own frame (maze-centred world px, x right, z the
 * maze's y, height up), and the collision bound each one draws. The view (tilt3d.ts) places its meshes from this, and
 * three-tilt-check projects the same numbers to prove the bounds rule (CLAUDE.md rule 3).
 *
 * Collision, from the sim (tilt.ts): walls and shut gates are zero-thickness cell edges the marble's edge stops at; a
 * pit takes a marble whose centre comes within a cell's quarter of the pit cell's centre (each axis); a key is taken
 * within `keyReach` of its cell's centre (each axis); the marble is a disc of radius `br`. Cups and the disc's rim are
 * scenery (a marble is home once it leaves the maze through its exit).
 */
import { TILT_B_CUP, tiltCellCentre, type Maze, type TiltState } from "@/lib/arcade/tilt";

const FP = 256;
const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];

/**
 * Drawn sizes (world px). Walls and gates are 2.6 px (the 2D strips are 3): at Easy's zoom on a 390-px-wide phone a 3 px
 * strip reaches 2.05 CSS px past its edge, so 2.6 keeps the bounds rule on every level (three-tilt-check). Walls stand
 * 10 tall and shut gates 14 with a keyhole plate on top, standing in the gate's own plane (never wider than the bar), so
 * under the angled camera both show their height and a gate never reads as a wall.
 *
 * Sizes at least the 2D renderer's (Joe, 14 Dec 2026): the marble is drawn 6 % over the sim's radius (the angled
 * camera draws the far side ~3 % small); the cup's brass lip 5 % past the 2D cup's outer ring (its r + 2.5); the key
 * 10 % over the 2D key's length (the angled camera shortens a slanted key ~5 %) (1.66 × its size, cs × 0.54).
 */
export const TILT3D = {
  wallW: 2.6,
  wallH: 10,
  gateW: 2.6,
  gateH: 14,
  gatePlateR: 4.6,
  iceInset: 1,
  iceH: 0.8,
  pitDepth: 16,
  ringLift: 1.5,
  marbleGrow: 1.06,
  cupLip: 2.5,
  cupGrow: 1.05,
  keyLen2D: 1.66 * 0.54,
  keyGrow: 1.1,
} as const;

/** A piece: the prop (a mesh in public/3d/tilt/tilt.glb), its centre, scale and turn about the vertical (radians). */
export interface Piece {
  prop: "wall" | "ice" | "pit" | "marble" | "cup" | "key" | "gate";
  /** [x, height, z] in the disc's frame. */
  at: [number, number, number];
  scale: [number, number, number];
  turn: number;
  /** The collision bound it draws, in the disc's frame: [minX, minZ, maxX, maxZ] (null: scenery). */
  bound: [number, number, number, number] | null;
  tag?: string;
  /** A gate's keyhole plate: its radius, centred on the bar's middle at the bar's top, in the bar's own plane. */
  plate?: number;
}

export function mazeOf(state: Readonly<TiltState>): Maze {
  return state.list[Math.min(state.level, state.list.length - 1)]!;
}

/** The maze's half-width (px): maze-frame FP → disc frame is v / FP − half. */
export function halfOf(m: Maze): number {
  return (m.n * (m.cs / FP)) / 2;
}

function openNeighbour(m: Maze, c: number, d: number): number {
  const i = (c % m.n) + DX[d]!;
  const j = Math.trunc(c / m.n) + DY[d]!;
  if (i < 0 || j < 0 || i >= m.n || j >= m.n) return -1;
  const nc = j * m.n + i;
  if (!m.inside[nc]) return -1;
  const wall = d === 0 ? m.wallR[c] : d === 1 ? m.wallD[c] : d === 2 ? m.wallR[nc] : m.wallD[nc];
  return wall ? -1 : nc;
}

/** One cell edge as a segment in the disc frame. */
function edgeSegment(m: Maze, c: number, d: number): [number, number, number, number] {
  const cs = m.cs / FP;
  const o = halfOf(m);
  const x = (c % m.n) * cs - o;
  const y = Math.trunc(c / m.n) * cs - o;
  if (d === 0) return [x + cs, y, x + cs, y + cs];
  if (d === 1) return [x, y + cs, x + cs, y + cs];
  if (d === 2) return [x, y, x, y + cs];
  return [x, y, x + cs, y];
}

/** A bar along a segment: `w` wide, `h` tall, its round caps (the 2D strips' line caps) as w / 2 past each end. */
function bar(prop: Piece["prop"], seg: readonly number[], w: number, h: number, tag?: string): Piece {
  const [x0, y0, x1, y1] = seg as [number, number, number, number];
  const horizontal = y0 === y1;
  const len = Math.hypot(x1 - x0, y1 - y0);
  return {
    prop,
    at: [(x0 + x1) / 2, 0, (y0 + y1) / 2],
    scale: horizontal ? [len + w, h, w] : [w, h, len + w],
    turn: 0,
    bound: [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)],
    ...(tag ? { tag } : {}),
  };
}

/** The walls, exactly the edges the 2D renderer strokes (tiltArt.renderer.ts `walls`): each shared edge once. */
export function wallPieces(m: Maze): Piece[] {
  const out: Piece[] = [];
  for (let c = 0; c < m.n * m.n; c++) {
    if (!m.inside[c]) continue;
    for (let d = 0; d < 4; d++) {
      if (c === m.exit && d === m.exitDir) continue;
      if (c === m.exit2 && d === m.exitDir2) continue;
      if (openNeighbour(m, c, d) >= 0) continue;
      const i = (c % m.n) + DX[d]!;
      const j = Math.trunc(c / m.n) + DY[d]!;
      const nIn = i >= 0 && j >= 0 && i < m.n && j < m.n && m.inside[j * m.n + i] === 1;
      if (nIn && d >= 2) continue;
      out.push(bar("wall", edgeSegment(m, c, d), TILT3D.wallW, TILT3D.wallH));
    }
  }
  return out;
}

export function icePieces(m: Maze): Piece[] {
  if (!m.ice) return [];
  const cs = m.cs / FP;
  const o = halfOf(m);
  const out: Piece[] = [];
  for (let c = 0; c < m.n * m.n; c++) {
    if (m.ice[c] !== 1) continue;
    const x = (c % m.n) * cs - o;
    const y = Math.trunc(c / m.n) * cs - o;
    const k = TILT3D.iceInset;
    out.push({ prop: "ice", at: [x + cs / 2, 0, y + cs / 2], scale: [cs - 2 * k, TILT3D.iceH, cs - 2 * k], turn: 0, bound: [x, y, x + cs, y + cs] });
  }
  return out;
}

/** Pits: the sim's square catch zone (a cell's quarter each way of its centre), drawn exactly as wide. */
export function pitPieces(m: Maze): Piece[] {
  const cs = m.cs / FP;
  const o = halfOf(m);
  const q = cs / 4;
  return m.pits.map((p) => {
    const x = (p % m.n) * cs + cs / 2 - o;
    const y = Math.trunc(p / m.n) * cs + cs / 2 - o;
    return { prop: "pit", at: [x, 0, y], scale: [2 * q, TILT3D.pitDepth, 2 * q], turn: 0, bound: [x - q, y - q, x + q, y + q] } as Piece;
  });
}

/** The key prop's reach from its centre (its bounds' farthest corner in its own frame; tilt.py's key). */
export const KEY_PROP_REACH = Math.hypot(0.99, 0.43);
/** The key prop's length along its shank (tilt.py's key: x from −0.99 to 0.84). */
export const KEY_PROP_LEN = 1.83;

/**
 * Keys not yet taken: each the 2D key's length (its catch square is `keyReach` each way of the cell's centre; the
 * bounds check holds the drawn key within 2 px of it however the disc turns). `turn` keeps it upright on the screen as
 * the disc turns (the 2D key's −rot, then its −0.6).
 */
export function keyPieces(m: Maze, state: Readonly<TiltState>, rot: number): Piece[] {
  const reach = (m.keyReach ?? Math.trunc(m.cs / 3)) / FP;
  const o = halfOf(m);
  const s = (TILT3D.keyLen2D * TILT3D.keyGrow * (m.cs / FP)) / KEY_PROP_LEN;
  return (m.keys ?? []).flatMap((c, k) => {
    if (((state.keysGot ?? 0) >> k) & 1) return [];
    const p = tiltCellCentre(m, c);
    const x = p.x / FP - o;
    const y = p.y / FP - o;
    return [{ prop: "key", at: [x, 2, y], scale: [s, s, s], turn: -(rot + 0.6), bound: [x - reach, y - reach, x + reach, y + reach], tag: String(k) } as Piece];
  });
}

/** Gates still shut: a bar on the gated edge (the sim treats it as a wall until its key is taken). */
export function gatePieces(m: Maze, state: Readonly<TiltState>): Piece[] {
  const gates = m.gates ?? [];
  const out: Piece[] = [];
  for (let k = 0; 2 * k < gates.length; k++) {
    if (((state.keysGot ?? 0) >> k) & 1) continue;
    out.push({ ...bar("gate", edgeSegment(m, gates[2 * k]!, gates[2 * k + 1]!), TILT3D.gateW, TILT3D.gateH, String(k)), plate: TILT3D.gatePlateR });
  }
  return out;
}

/** A cup beyond an exit (tiltArt.renderer.ts cupOfB): scenery, never a collision. */
export function cupPiece(m: Maze, exit: number, exitDir: number, tag: string): Piece {
  const cs = m.cs / FP;
  const o = halfOf(m);
  const cx = (exit % m.n) * cs + cs / 2 - o + (DX[exitDir]! * cs) / 2;
  const cy = Math.trunc(exit / m.n) * cs + cs / 2 - o + (DY[exitDir]! * cs) / 2;
  const r = ((m.br / FP) * TILT_B_CUP) / 100;
  // The prop's lip is radius 1: scaled to the 2D cup's outer brass ring (r + 2.5), 5 % over.
  const s = (r + TILT3D.cupLip) * TILT3D.cupGrow;
  return { prop: "cup", at: [cx + DX[exitDir]! * r * 0.6, 0, cy + DY[exitDir]! * r * 0.6], scale: [s, s, s], turn: 0, bound: null, tag };
}

/** A marble at maze-frame FP (x, y): a sphere of the sim's radius resting on the disc. */
export function marblePiece(m: Maze, x: number, y: number, tag: string): Piece {
  const r = m.br / FP;
  const o = halfOf(m);
  const mx = x / FP - o;
  const my = y / FP - o;
  const g = r * TILT3D.marbleGrow;
  return { prop: "marble", at: [mx, g, my], scale: [g, g, g], turn: 0, bound: [mx - r, my - r, mx + r, my + r], tag };
}

/** The pieces with a collision bound for a state (the bounds check's list): walls, gates, pits, keys, marbles. */
export function collidingPieces(state: Readonly<TiltState>, rot = 0): Piece[] {
  const m = mazeOf(state);
  const out = [...wallPieces(m), ...gatePieces(m, state), ...pitPieces(m), ...keyPieces(m, state, rot), ...icePieces(m)];
  if (!state.aHome) out.push(marblePiece(m, state.x, state.y, "blue"));
  if (state.b && !state.bHome) out.push(marblePiece(m, state.b.x, state.b.y, "amber"));
  return out;
}
