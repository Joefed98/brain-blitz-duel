/**
 * Circuit Duel's wires as shapes, shared by both its looks (circuit.renderer.ts for circuitRev 1, circuit2.renderer.ts for
 * circuitRev 2): a tile's wire as a path, where the pulse is on it, the route ahead and the live wire behind. Display only;
 * read from the state, never by the sim.
 */
import { CT_CROSS, CT_DX, CT_DY, CT_E, CT_N, CT_OPP, CT_P_ONE, CT_S, CT_W, ctAccepts, ctAhead, ctExitFor, ctIndex, ctOnBoard, type CtState } from "./circuit";
import type { CtLayout } from "./circuit.renderer";

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * A wire as point lists in its tile's own frame (origin at the centre, cw × ch): each end exactly on the middle of a tile
 * edge; a straight the line between two; a corner a quarter ellipse round the tile corner its two ends share (radii
 * cw/2 and ch/2), its first and last steps running straight out of the edge so a butt end lies flat on it; a cross two
 * straights. Every stroke on it is butt-ended, so nothing runs past the tile's edge; the widest (the groove, 0.32 of the
 * narrow side) stays inside every bend (the gallery's containment test, scripts/joulz-gallery/circuit-wires.ts).
 */
const CORNER_STEPS = 32;
const wireCache = new Map<string, readonly (readonly [number, number])[][]>();
function wireLines(m: number, cw: number, ch: number): readonly (readonly [number, number])[][] {
  const key = `${m}|${cw.toFixed(2)}|${ch.toFixed(2)}`;
  const hit = wireCache.get(key);
  if (hit) return hit;
  const hx = cw / 2;
  const hy = ch / 2;
  const end = (sd: number): [number, number] => [CT_DX[sd]! * hx, CT_DY[sd]! * hy];
  let out: [number, number][][] = [];
  if (m === CT_CROSS) out = [[end(CT_N), end(CT_S)], [end(CT_W), end(CT_E)]];
  else {
    const sides = [CT_N, CT_E, CT_S, CT_W].filter((sd) => (m & sd) !== 0);
    if (sides.length === 2) {
      const [a, b] = sides as [number, number];
      const pa = end(a);
      const pb = end(b);
      if (CT_OPP[a] === b) out = [[pa, pb]];
      else {
        const kx = pa[0] + pb[0];
        const ky = pa[1] + pb[1];
        const ta = Math.atan2((pa[1] - ky) / hy, (pa[0] - kx) / hx);
        const tb = Math.atan2((pb[1] - ky) / hy, (pb[0] - kx) / hx);
        let dt = tb - ta;
        while (dt > Math.PI) dt -= TAU;
        while (dt < -Math.PI) dt += TAU;
        const arc: [number, number][] = [];
        for (let i = 0; i <= CORNER_STEPS; i++) {
          const t = ta + (dt * i) / CORNER_STEPS;
          arc.push([kx + Math.cos(t) * hx, ky + Math.sin(t) * hy]);
        }
        const stub = (p: [number, number], q: [number, number], sd: number): [number, number] => {
          const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
          return [p[0] - CT_DX[sd]! * d, p[1] - CT_DY[sd]! * d];
        };
        out = [[pa, stub(pa, arc[1]!, a), ...arc.slice(2, -2), stub(pb, arc[CORNER_STEPS - 1]!, b), pb]];
      }
    }
  }
  if (wireCache.size > 400) wireCache.clear();
  wireCache.set(key, out);
  return out;
}

/** The wire as a path; `rot` (a turn in progress) turns it in the tile's unit square (the caller clips to the tile). */
export function wirePath(c: Ctx, m: number, cw: number, ch: number, rot = 0): void {
  const cs = Math.cos(rot);
  const sn = Math.sin(rot);
  c.beginPath();
  for (const pts of wireLines(m, cw, ch)) {
    pts.forEach(([x, y], i) => {
      let px = x;
      let py = y;
      if (rot) {
        const ux = x / cw;
        const uy = y / ch;
        px = (ux * cs - uy * sn) * cw;
        py = (ux * sn + uy * cs) * ch;
      }
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    });
  }
}

/**
 * Where the pulse is (canvas px): along its wire's own curve, scaled like the wire, so it rides it exactly. A side of 0 is
 * the tile's middle (circuitRev 3: a pulse launched, split or met there), reached or left at half way.
 */
export function ctPulsePoint(L: Pick<CtLayout, "bx" | "by" | "cw" | "ch">, m: number, x: number, y: number, from: number, to: number, p: number): [number, number] {
  const hx = L.cw / 2;
  const hy = L.ch / 2;
  const cx = L.bx + (x + 0.5) * L.cw;
  const cy = L.by + (y + 0.5) * L.ch;
  const f = clamp01(p / CT_P_ONE);
  if (!from || !to) {
    const side = from || to;
    const k = from ? 1 - Math.min(1, f * 2) : Math.max(0, f * 2 - 1);
    return [cx + (CT_DX[side] ?? 0) * hx * k, cy + (CT_DY[side] ?? 0) * hy * k];
  }
  const a = [CT_DX[from]! * hx, CT_DY[from]! * hy];
  const b = [CT_DX[to]! * hx, CT_DY[to]! * hy];
  if (m === CT_CROSS || CT_OPP[from] === to) return [cx + a[0]! + (b[0]! - a[0]!) * f, cy + a[1]! + (b[1]! - a[1]!) * f];
  const kx = a[0]! + b[0]!;
  const ky = a[1]! + b[1]!;
  const ta = Math.atan2((a[1]! - ky) / hy, (a[0]! - kx) / hx);
  const tb = Math.atan2((b[1]! - ky) / hy, (b[0]! - kx) / hx);
  let dt = tb - ta;
  while (dt > Math.PI) dt -= TAU;
  while (dt < -Math.PI) dt += TAU;
  const t = ta + dt * f;
  return [cx + kx + Math.cos(t) * hx, cy + ky + Math.sin(t) * hy];
}

/**
 * The route the pulse would take as the board is now: the tile it heads into, then up to `more` tiles after it, and
 * where it would end (`end`: "edge" off the board, "dead" into a tile it can't enter) if that comes first.
 */
export function ctRoute(s: CtState, more: number): { cells: { x: number; y: number; from: number; to: number }[]; end: null | { x: number; y: number; kind: "edge" | "dead" } } {
  const cells: { x: number; y: number; from: number; to: number }[] = [];
  const ahead = ctAhead(s);
  if (!ahead) return { cells, end: s.pulse ? { x: s.pulse.x, y: s.pulse.y, kind: "edge" } : null };
  let x = ahead.x;
  let y = ahead.y;
  let from = s.pulse ? CT_OPP[s.pulse.to]! : s.src.side;
  for (let i = 0; i <= more; i++) {
    const m = s.grid[ctIndex(x, y)]!;
    if (!ctAccepts(m, from)) return { cells, end: { x, y, kind: "dead" } };
    const to = ctExitFor(m, from);
    cells.push({ x, y, from, to });
    const nx = x + CT_DX[to]!;
    const ny = y + CT_DY[to]!;
    if (!ctOnBoard(nx, ny)) return { cells, end: i < more ? { x, y, kind: "edge" } : null };
    x = nx;
    y = ny;
    from = CT_OPP[to]!;
  }
  return { cells, end: null };
}

/**
 * The live wire behind the pulse at the buzzer (the win's surge runs back along it): from the pulse's own tile back
 * through each tile it came from, while that tile is still live (used, not yet replaced) and still holds the wire, at
 * most `most` tiles. Read from the state alone.
 */
export function livePath(s: CtState, most: number): { x: number; y: number; m: number }[] {
  const out: { x: number; y: number; m: number }[] = [];
  if (!s.pulse) return out;
  out.push({ x: s.pulse.x, y: s.pulse.y, m: s.pulse.from | s.pulse.to });
  let x = s.pulse.x;
  let y = s.pulse.y;
  let into = s.pulse.from;
  const seen = new Set<number>([ctIndex(x, y)]);
  while (out.length < most) {
    const nx = x + CT_DX[into]!;
    const ny = y + CT_DY[into]!;
    if (!ctOnBoard(nx, ny)) break;
    const i = ctIndex(nx, ny);
    const g = s.grid[i]!;
    const exit = CT_OPP[into]!;
    if (s.spent[i]! < 0 || !(g & exit) || seen.has(i)) break;
    const from = g === CT_CROSS ? CT_OPP[exit]! : g & ~exit & 15;
    if (!from || (from & (from - 1)) !== 0) break;
    seen.add(i);
    out.push({ x: nx, y: ny, m: exit | from });
    x = nx;
    y = ny;
    into = from;
  }
  return out;
}
