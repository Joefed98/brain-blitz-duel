/** The eight turns and mirrors of a square board, for dealing a banked board in any of them (22 Dec 2026). Pure. */
export function turnSquare(size: number, turn: number): (cell: number) => number {
  return (cell) => {
    let r = Math.floor(cell / size);
    let c = cell % size;
    if (turn & 4) c = size - 1 - c;
    for (let k = 0; k < (turn & 3); k++) [r, c] = [c, size - 1 - r];
    return r * size + c;
  };
}
