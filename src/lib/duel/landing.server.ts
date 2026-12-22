/**
 * Landing Lights' deal (server only): the arrival schedule from the room seed (salted by type), at the room's level,
 * built and proved by lib/arcade/landingDeal.ts and stored on the round, the same planes for every player.
 */
import { dealLanding } from "@/lib/arcade/landingDeal";
import { LANDING_REV, type LandingLevel } from "@/lib/arcade/landing";
import type { LandingPuzzleData } from "./landing";

export function generateLanding(seed: number, level: LandingLevel = "normal"): LandingPuzzleData {
  const deal = dealLanding(seed, level);
  // A Normal deal carries no level (as every game's); the others carry theirs.
  return { type: "landing", landingRev: LANDING_REV, ...(level !== "normal" ? { level } : {}), seed: seed >>> 0 || 1, arrivals: deal.arrivals };
}
