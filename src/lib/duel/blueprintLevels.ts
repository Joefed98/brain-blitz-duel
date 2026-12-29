/**
 * Blueprint's four levels (Pattern, Dec 2026, blueprintRev 1): plain data, one row a level, listed in GAME_LEVELS
 * (src/lib/levels/gameLevels.ts); the deal stamps `level` off Normal and copies the row's numbers into the stored puzzle,
 * so a later retune never changes a stored round.
 *
 * Base, tallest, views, live matching and the lamp are the signed design page's
 * (docs/mockups/new-games-dec-2026/games/blueprint.md). The target's cube range and fill are the page's deal's. The clock
 * is 120 s or under at every level (difficulty-check); speed is full by `fullByMs` (the page's 45 s at Normal).
 */

export type BlueprintLevelName = "easy" | "normal" | "hard" | "expert";
export const BLUEPRINT_LEVEL_NAMES: readonly BlueprintLevelName[] = ["easy", "normal", "hard", "expert"];

export interface BlueprintLevel {
  name: BlueprintLevelName;
  /** The base is n × n columns. */
  n: number;
  /** The tallest a column may stand (and the front and side views' height). */
  hm: number;
  /** 3: front, side and top; 2: front and side only. */
  views: 2 | 3;
  /** Easy: your shadows draw live as you build. Otherwise they update on Check, and a missed Check costs 5. */
  live: boolean;
  /** Normal and Hard: one lamp a puzzle keeps one view live. */
  lamp: boolean;
  timeLimitMs: number;
  fullByMs: number;
  /** The dealt target stack's fill (the chance a column stands) and its cube range. */
  fill: number;
  lo: number;
  hi: number;
}

export const BLUEPRINT_LEVELS: Readonly<Record<BlueprintLevelName, BlueprintLevel>> = {
  easy: { name: "easy", n: 3, hm: 2, views: 3, live: true, lamp: false, timeLimitMs: 90_000, fullByMs: 30_000, fill: 0.55, lo: 4, hi: 6 },
  normal: { name: "normal", n: 4, hm: 3, views: 3, live: false, lamp: true, timeLimitMs: 120_000, fullByMs: 45_000, fill: 0.5, lo: 7, hi: 10 },
  hard: { name: "hard", n: 4, hm: 4, views: 3, live: false, lamp: true, timeLimitMs: 120_000, fullByMs: 55_000, fill: 0.5, lo: 9, hi: 12 },
  expert: { name: "expert", n: 5, hm: 5, views: 2, live: false, lamp: false, timeLimitMs: 120_000, fullByMs: 65_000, fill: 0.4, lo: 12, hi: 16 },
};

export function blueprintLevelOf(level: string | null | undefined): BlueprintLevel {
  return level === "easy" || level === "hard" || level === "expert" ? BLUEPRINT_LEVELS[level] : BLUEPRINT_LEVELS.normal;
}

/** One plain line a level, for the intro and the "?" help (levelAbout.ts). */
export const BLUEPRINT_LEVEL_ABOUT: Readonly<Record<Exclude<BlueprintLevelName, "normal">, string>> = {
  easy: "A 3 × 3 base, up to 2 high, shadows drawn live.",
  hard: "A 4 × 4 base, up to 4 high, two peaks a side, shadows on Check, one lamp.",
  expert: "A 5 × 5 base, up to 5 high, front and side only.",
};
