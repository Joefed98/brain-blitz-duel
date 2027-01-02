/** The second by which a deal's speed points are full, where the puzzle carries it (a tool's reading, never a grade). */
export function puzzleSpeedLine(puzzle: unknown): number | null {
  const p = puzzle as Record<string, unknown>;
  for (const k of ["levelFullByS", "speedFullByS", "fullByS"]) if (typeof p[k] === "number") return p[k] as number;
  for (const k of ["levelFullByMs", "speedFullByMs", "fullByMs"]) if (typeof p[k] === "number") return (p[k] as number) / 1000;
  return null;
}
