/**
 * The Speed games' level deals (the Speed overhaul, stage 3, 15 Nov 2026; src/lib/levels/speedLevels.ts): the deal hands
 * the resolved level here (generate.server.ts), and each game's builder deals the level's settings and stamps what its
 * grader and stage need. Normal never reaches this file (the deal passes no level), so every Normal deal is today's.
 */
import type { Level } from "@/lib/levels/levels";
import { gameLevelSettings } from "@/lib/levels/gameLevels";
import { BONK_PACE2_LEVELS, BONK_PACE_LEVELS, CHAIN_PACE_LEVELS, pullLevelClays, type AscendLevel, type BonkLevel, type ChainLevel, type FlashLevel, type PullLevel, type TenfallLevel } from "@/lib/levels/speedLevels";
import { tdLevelStages } from "@/lib/arcade/tenDrop";
import { generateClayShoot, generateTenDrop, generateWhack } from "./arcade.server";
import { generateChain } from "./chain.server";
import { buildReaction } from "@/puzzles/reaction";
import { buildNumberHunt } from "@/puzzles/numberHunt";
import type { PuzzleData, PuzzleType, WhackPuzzleData } from "./types";
import { d3SpeedDealSeed } from "./d3SpeedDeals.server";
import { levelPace2Live, levelPaceLive } from "./levelPace";
import { randomBelow } from "./random";
import { whackLawnDealSeed } from "./whackLawnDeals.server";
import { dealPinned } from "./dealEra";
import { speedPreRedesignPinned } from "./speedRedesign";

/**
 * D3 (22 Nov 2026): Bonk's and Tenfall's level deals play one of the level's proved seeds (d3SpeedDeals.server.ts, built
 * by scripts/d3-speed-deal.ts: a person exactly at the human limits scores 200 on each), drawn by the room's own random.
 */
function provedSeed<T extends { seed: number }>(game: "whack" | "tendrop", level: Level, puzzle: T): T {
  if (level === "normal") return puzzle;
  // whackRev 7 (the Speed redesign, 14 Dec 2026): Bonk's portrait lawns deal their own proved seeds (whackLawnDeals.server.ts);
  // a deal pinned before them keeps D3's list, so its draws are as before.
  const lawn = game === "whack" && !dealPinned("whackPreOvercharge") && !speedPreRedesignPinned();
  const seed = lawn ? whackLawnDealSeed(level, randomBelow(1 << 30)) : d3SpeedDealSeed(game, level, randomBelow(1 << 30));
  return seed === null ? puzzle : { ...puzzle, seed };
}

const bonkDeal = (row: BonkLevel): WhackPuzzleData => ({ ...generateWhack(), bonkLevel: { ...row, flips: [row.flips[0], row.flips[1]] } });

export function dealSpeedLevel(type: PuzzleType, level: Level | undefined): PuzzleData | null {
  // Chain's Normal is its own settings on the level pace (2 Jan 2027); before it, and in every other game, today's deal.
  if (type === "chain" && levelPaceLive()) return generateChain(undefined, CHAIN_PACE_LEVELS[level ?? "normal"]);
  // Bonk's Normal has a row of its own from the second lap (paceRev 2).
  if (type === "whack" && (level ?? "normal") === "normal" && levelPace2Live()) return bonkDeal(BONK_PACE2_LEVELS.normal);
  if (!level || level === "normal") return null;
  if (type === "reaction") {
    const settings = gameLevelSettings<FlashLevel>(type, level);
    return settings ? buildReaction(settings) : null;
  }
  if (type === "numhunt") {
    const settings = gameLevelSettings<AscendLevel>(type, level);
    return settings ? buildNumberHunt(settings) : null;
  }
  if (type === "chain") {
    const settings = gameLevelSettings<ChainLevel>(type, level);
    return settings ? generateChain(undefined, settings) : null;
  }
  if (type === "whack") {
    const settings = levelPace2Live() ? BONK_PACE2_LEVELS[level] : levelPaceLive() ? BONK_PACE_LEVELS[level] : gameLevelSettings<BonkLevel>(type, level);
    return settings ? provedSeed("whack", level, bonkDeal(settings)) : null;
  }
  if (type === "tendrop") {
    const settings = gameLevelSettings<TenfallLevel>(type, level);
    return settings ? provedSeed("tendrop", level, { ...generateTenDrop(), tenLevel: { stages: tdLevelStages(settings) } }) : null;
  }
  if (type === "clayshoot") {
    const settings = gameLevelSettings<PullLevel>(type, level);
    return settings ? { ...generateClayShoot(), pullLevel: pullLevelClays(settings) } : null;
  }
  return null;
}
