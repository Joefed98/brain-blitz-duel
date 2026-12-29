/**
 * Tilt's maze edges in the disc's own frame (world px, the maze's middle the origin): the walls both the 2D painters and
 * the 3D views draw. Pure arithmetic, display only; moved here from lib/three/games/tilt3dLayout.ts (24 Dec 2026) so the
 * 2D picture asks for nothing of the 3D engine's.
 */
import type { Maze } from "./tilt";

const FP = 256;
const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];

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
export function edgeSegment(m: Maze, c: number, d: number): [number, number, number, number] {
  const cs = m.cs / FP;
  const o = halfOf(m);
  const x = (c % m.n) * cs - o;
  const y = Math.trunc(c / m.n) * cs - o;
  if (d === 0) return [x + cs, y, x + cs, y + cs];
  if (d === 1) return [x, y + cs, x + cs, y + cs];
  if (d === 2) return [x, y, x, y + cs];
  return [x, y, x + cs, y];
}

/** The walls as segments, exactly the edges the 2D renderer strokes (tiltArt.renderer.ts `walls`): each shared edge once. */
export function wallEdges(m: Maze): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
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
      out.push(edgeSegment(m, c, d));
    }
  }
  return out;
}
