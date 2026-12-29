/**
 * A race game's time left (22 Dec 2026, docs/gameplay/platform-rules.md "Races"): what a finisher had left of the round's
 * clock at the tick its replay crossed the line, so a round's placing (score, then time used) follows the verified finish
 * time and never the submission's arrival. An unfinished run has none left.
 */
export function raceStoredMs(limitMs: number, finishTick: number | null): number {
  if (finishTick === null) return 0;
  return Math.max(0, Math.min(limitMs, Math.round(limitMs - (finishTick * 1000) / 60)));
}
