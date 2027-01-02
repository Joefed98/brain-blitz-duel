/**
 * Landing Lights' deal (server only): the arrival schedule from the room seed (salted by type), at the room's level,
 * built and proved by lib/arcade/landingDeal.ts and stored on the round, the same planes for every player.
 */
import { dealLanding } from "@/lib/arcade/landingDeal";
import { LANDING_REV, LANDING_REV_FIRST, LANDING_REV_PACE, LANDING_REV_RECORD, type LandingLevel } from "@/lib/arcade/landing";
import { attentionPlayDealt } from "./attentionPlay/pin";
import { levelPace2Live, levelPaceLive } from "./levelPace";
import type { LandingPuzzleData } from "./landing";

export function generateLanding(seed: number, level: LandingLevel = "normal"): LandingPuzzleData {
  // The Attention gameplay build's stamp, unless a check pins an era before it.
  const landingRev = attentionPlayDealt() ? (levelPace2Live() ? LANDING_REV : levelPaceLive() ? LANDING_REV_PACE : LANDING_REV_RECORD) : LANDING_REV_FIRST;
  const deal = dealLanding(seed, level, landingRev);
  // A Normal deal carries no level (as every game's); the others carry theirs.
  return { type: "landing", landingRev, ...(level !== "normal" ? { level } : {}), seed: seed >>> 0 || 1, arrivals: deal.arrivals };
}
