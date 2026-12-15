// Only the seeds are dealt. The check replays every witness in strategy-redesign-proofs.
import seeds from "./strategySeeds.json";
export const strategyDeals = seeds;

export function strategySeed(game: keyof typeof seeds, level: unknown, draw: number): number {
  const bank =
    seeds[game][level === "easy" || level === "hard" || level === "expert" ? level : "normal"];
  return bank[(draw >>> 0) % bank.length]!;
}
