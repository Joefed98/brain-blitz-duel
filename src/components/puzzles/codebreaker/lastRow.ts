/** The last checked row's marks, for the peg reader's pins (display only): the stage writes what it shows, the box reads it. */
let last: { marks: readonly [number, number]; pegs: number } | null = null;

export function setLastRow(row: typeof last): void {
  last = row;
}
export const lastRow = (): typeof last => last;
