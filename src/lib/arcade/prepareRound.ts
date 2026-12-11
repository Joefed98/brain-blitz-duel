/**
 * Speed fix F6 (Dec 2026, docs/audit-dec-2026/speed-and-smoothness.md section 2): the games that build and prove their
 * course or deal from the seed (Grappler, Roofbound, Moon Climb at a level, Rainbow Bridge, Muggins, Thirteen). RoundIntro
 * builds them 120 ms after it opens, which since practice's quick start (the intro opening in its 3-2-1) landed inside
 * the countdown and froze its digits for up to 2 s on a slow phone. Practice's quick start now awaits this while
 * "Making a puzzle" is up, so the countdown runs clean and RoundIntro's own build is a cache hit. Loading only: each
 * builder is the one RoundIntro calls, with the same arguments, and caches its result by seed.
 */
import type { PuzzleData } from "@/lib/duel/types";

/** Builds `puzzle`'s course or deal (once; a cache hit after), or does nothing for any other game. Never rejects. */
export function prepareRound(puzzle: PuzzleData | null | undefined): Promise<void> {
  if (!puzzle) return Promise.resolve();
  const p = puzzle as PuzzleData & { seed: number; level?: unknown; swingRev?: number; flipRev?: number; ricoRev?: number; inkRev?: number | null };
  const done = (work: Promise<unknown>) => work.then(() => undefined, () => undefined);
  switch (puzzle.type) {
    case "swing":
      return done(import("@/lib/arcade/swing").then((m) => m.prepareSwingCourse(p.seed, p.swingRev, p.level)));
    case "flip":
      return done(import("@/lib/arcade/flip").then((m) => m.prepareFlipCourse(p.seed, p.flipRev, p.level)));
    case "ricochet":
      return p.level ? done(import("@/lib/arcade/ricochetNinja").then((m) => m.moonGameFor(p.ricoRev, p.level).init(p.seed))) : Promise.resolve();
    case "inkbridge":
      return done(import("@/lib/arcade/inkBridge").then((m) => m.prepareInkLevels(p.seed, p.inkRev, p.level)));
    case "muggins":
      return done(import("@/lib/arcade/cards/muggins").then((m) => m.mgDeal(p.seed)));
    case "pyramid":
      return done(import("@/lib/arcade/cards/pyramid").then((m) => m.pyDeal(p.seed)));
    default:
      return Promise.resolve();
  }
}
