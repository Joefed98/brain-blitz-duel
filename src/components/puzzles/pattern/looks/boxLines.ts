/**
 * The signed result lines of the first six Pattern boxes, each said only from what the server stored for the run (`extra`,
 * src/lib/duel/grade.ts). Where the signed words name something that is not stored (which piece, pair or marble was left),
 * the line is null and the box keeps the reveal's own.
 */
import type { StoredRun } from "@/lib/roundEnd/storedRun";

const figure = (run: StoredRun, key: string): number | null => {
  const value = run.extra[key];
  return typeof value === "number" ? value : null;
};

/** A solve is every piece in its place (the grade says so); how many is not stored. */
export function tessellateLine(run: StoredRun): string | null {
  return run.correct ? "All pieces locked in" : null;
}

/** The cubes on the platform and the deal's number of shadows. */
export function blueprintLine(run: StoredRun): string | null {
  const cubes = figure(run, "cubes");
  const views = run.puzzle.type === "blueprint" ? run.puzzle.views : null;
  return run.correct && cubes && views ? `${cubes} cubes cast all ${views} shadows` : null;
}

export function chromaLine(run: StoredRun): string | null {
  const pairs = figure(run, "pairs");
  return run.correct && pairs ? `All ${pairs} pairs connected` : null;
}

export function topsyLine(run: StoredRun): string | null {
  const home = figure(run, "home");
  return run.correct && home ? `${home} marbles home` : null;
}

export function skidLine(run: StoredRun): string | null {
  if (run.correct) {
    const slides = figure(run, "moves");
    return slides ? `${slides} slides to the exit` : null;
  }
  const away = figure(run, "movesFromExit");
  if (!away) return null;
  return away === 1 ? "One slide from the exit" : `${away} slides from the exit`;
}

/** A solve is one shot that lights every gem (verifyLaser), so the lit gems are all of them. */
export function lightLine(run: StoredRun): string | null {
  const gems = figure(run, "gemsLit");
  return run.correct && gems ? `All ${gems} gems in one shot` : null;
}
