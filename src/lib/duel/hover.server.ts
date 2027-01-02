/**
 * Server-only generation for Hover. One seed per round drives every pillar, so
 * everyone in the room flies the identical course; practice draws a fresh seed
 * each time it starts a round.
 */

import { retroDeal } from "./retroDeals.server";
import { HOVER_REV_ZOOM, HOVER_REV_FIT, HOVER_REV_OVERCHARGE, HOVER_REV_SHIELD, HOVER_REV_STANDARD } from "@/lib/arcade/hover";
import type { Level } from "@/lib/levels/levels";
import { dealPinned } from "./dealEra";
import { hoverLevelDealSeed } from "./hoverLevelDeals.server";

import { randomBelow } from "./random";
import { hover16DealSeed } from "./hoverDealV16.server";
import { hover17Deal } from "./hoverDealV17.server";
import { hover18Deal } from "./hoverDealV18.server";
import { HOVER_REV_RACE } from "@/lib/arcade/hoverRace";
import { HOVER_REV_LEVELS, HOVER_REV_SKIM } from "@/lib/arcade/hoverSkim";
import { HOVER_RACE_TIME_MS, type HoverPuzzleData } from "./types";

/** A fresh 32-bit seed from the platform CSPRNG. */
export function hoverSeed(): number {
  return randomBelow(0x7fff_ffff) + 1;
}

export function generateHover(level?: Level): HoverPuzzleData {
  const race = !dealPinned("hoverPreRace") && !dealPinned("preRetro") && !dealPinned("hoverPreFit") && !dealPinned("hoverPreOvercharge") && !dealPinned("hoverPreZoom");
  // hoverRev 17 (31 Dec 2026, the race Joe agreed): two engines, the skim and the roll, each level on its own proved courses
  // with each course's best run (hoverPreSkim, or any older pin: the rounds before it).
  // hoverRev 18 (2 Jan 2027): the same race on levels that really differ, from its own proved courses (hoverPreLevels: hoverRev 17).
  if (race && !dealPinned("hoverPreSkim") && !dealPinned("hoverPreLevels")) {
    const { seed, best } = hover18Deal(hoverSeed(), level ?? "normal");
    return { type: "hover", seed, hoverRev: HOVER_REV_LEVELS, timeLimitMs: HOVER_RACE_TIME_MS, raceBest: best };
  }
  if (race && !dealPinned("hoverPreSkim")) {
    const { seed, best } = hover17Deal(hoverSeed(), level ?? "normal");
    return { type: "hover", seed, hoverRev: HOVER_REV_SKIM, timeLimitMs: HOVER_RACE_TIME_MS, raceBest: best };
  }
  // hoverRev 16 (22 Dec 2026, the gameplay record): the flight race, each level on its own proved seeds (hoverPreRace, or
  // any older pin: the rounds before it).
  if (race)
    return { type: "hover", seed: hover16DealSeed(hoverSeed(), level ?? "normal"), hoverRev: HOVER_REV_RACE, timeLimitMs: HOVER_RACE_TIME_MS };
  // hoverRev 10 (the arcade scoring standard, 29 Oct 2026): hoverRev 9's play, scored in fixed parts to 200.
  // hoverRev 11 (the Retro overhaul, stage 3, 16 Nov 2026): hoverRev 10 starting shielded (preRetro: hoverRev 10).
  if (dealPinned("preRetro")) return { type: "hover", seed: hoverSeed(), hoverRev: HOVER_REV_STANDARD };
  // hoverRev 12 (D5, 23 Nov 2026): Normal's fitted full lines and the gap ladder, each level (Normal included) dealt only
  // on the seeds whose proof run, the flawless player held to the human limits, scores exactly 200
  // (hoverLevelDeals.server.ts); hoverPreFit: hoverRev 11 as rooms dealt it before.
  if (dealPinned("hoverPreFit")) return { type: "hover", seed: hoverSeed(), hoverRev: HOVER_REV_SHIELD };
  // hoverRev 13 (Overcharge, stage 12 O1, 3 Dec 2026): hoverRev 12's play on the same proved seeds, with one seeded 8 s
  // window of double barriers (hoverPreOvercharge: hoverRev 12 as rooms dealt it before).
  if (!dealPinned("hoverPreOvercharge") && !dealPinned("hoverPreZoom")) return { type: "hover", seed: retroDeal("hover", level, hoverSeed()), hoverRev: HOVER_REV_ZOOM };
  return { type: "hover", seed: hoverLevelDealSeed(level ?? "normal", hoverSeed()), hoverRev: dealPinned("hoverPreOvercharge") ? HOVER_REV_FIT : HOVER_REV_OVERCHARGE };
}
