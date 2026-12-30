import { OM_INPUT, OM_UNIT, omAdvanceTap, omBombAt, omLoose, type OneMatchBoard, type OneMatchState } from "./onematch";

export const omCancel = () => ({ k: OM_INPUT, a: -64, b: -64, c: 0 });

function centre(b: OneMatchBoard, i: number) {
  return { a: (i % b.w + 0.5) * OM_UNIT, b: (Math.floor(i / b.w) + 0.5) * OM_UNIT };
}

/** Keep the whole square. A release in a gap can also catch an unambiguous rim,
 * but never swap one bomb for a neighbour or choose between two equally close rims. */
export function omAim(board: OneMatchBoard, p: { a: number; b: number }) {
  if (omBombAt(board, p.a, p.b) >= 0) return p;
  let nearest = Infinity;
  let second = Infinity;
  let at = -1;
  for (let i = 0; i < board.cells.length; i++) {
    if (!board.cells[i]) continue;
    const q = centre(board, i);
    const d = Math.hypot(q.a - p.a, q.b - p.b);
    if (d < nearest) {
      second = nearest;
      nearest = d;
      at = i;
    } else if (d < second) second = d;
  }
  return nearest <= OM_UNIT * 0.61 && second - nearest > 2 ? centre(board, at) : p;
}

/** Left/right in reading order, up/down in column order. Each pair reaches every bomb. */
export function omKey(s: OneMatchState, key: string) {
  const board = s.boards[s.i];
  if (!board) return null;
  const accept = key === "Enter" || key === " ";
  if (s.burn || s.out) return accept ? omAdvanceTap() : null;
  if (key === "Escape") return omCancel();
  const input = (i: number, c: number) => ({ k: OM_INPUT, ...centre(board, i), c });
  if (key === "r" || key === "R") {
    const loose = omLoose(board);
    return loose >= 0 ? input(loose, 2) : null;
  }
  const current = s.match ? omBombAt(board, s.match.a, s.match.b) : s.focus ?? -1;
  if (accept && current >= 0) return input(current, 0);
  // Enter on an unselected board previews the first bomb. It never makes a blind choice.
  const vertical = key === "ArrowUp" || key === "ArrowDown";
  const step = key === "ArrowLeft" || key === "ArrowUp" ? -1 : 1;
  const order = (i: number) => vertical ? (i % board.w) * board.h + Math.floor(i / board.w) : i;
  const cell = (i: number) => vertical ? (i % board.h) * board.w + Math.floor(i / board.h) : i;
  const n = board.cells.length;
  let cursor = current >= 0 ? order(current) : step > 0 ? -1 : n;
  for (let i = 0; i < n; i++) {
    cursor = (cursor + n + step) % n;
    const at = cell(cursor);
    if (board.cells[at]) return input(at, 1);
  }
  return null;
}
