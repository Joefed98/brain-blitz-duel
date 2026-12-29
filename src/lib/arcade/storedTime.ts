/**
 * The finish time as the server wrote it in the run's stored part lines ("Finish time: 75.7 s (target 78.5 s) → 50 of 50"),
 * for a performance box's result line. Read, never worked out: null when the stored lines hold none.
 */
import type { StoredRun } from "@/lib/roundEnd/storedRun";

export function storedTime(run: Pick<StoredRun, "extra">, part: string): string | null {
  const lines = (run.extra["reveal"] as { lines?: unknown } | undefined)?.lines;
  const line = Array.isArray(lines) ? lines.find((l): l is string => typeof l === "string" && l.startsWith(`${part}: `)) : undefined;
  return line?.slice(part.length + 2).match(/^\d[\d:]*(?:\.\d+)?(?: s)?(?= )/)?.[0] ?? null;
}
