/**
 * How the compare tool (scripts/shots/signed-compare.ts) reaches a game's pictures by real play. A category session adds one
 * file a game beside this one, `<id>.ts`, with a default export; nothing is registered anywhere. A picture with no recipe
 * still comes out: a win by the game's shots driver where it has one, anything else by asking for that finish on a
 * half-played board as the clock runs out (the sheet then says "asked for").
 */
import type { AuditInput, DriverCtx, FullPuzzle } from "../driver";

export interface Recipe {
  /** A real deal at this level; left out, the fixed intro example. */
  level?: "easy" | "medium" | "hard" | "expert";
  /** Stage state written before Ready (scripts/shots/seed.tsx). */
  seed?: (puzzle: FullPuzzle) => Record<string, unknown>;
  /** An arcade input log, applied tick by tick (src/lib/arcade/auditInput.ts). */
  audit?: (puzzle: FullPuzzle) => AuditInput | null;
  /** Real inputs once the board is up. For a finish: up to the one that ends the round (or leave the end to the clock). */
  play?: (ctx: DriverCtx) => Promise<void>;
}

/** "easy" and "expert" are the mid-play pictures; "win" and "loss-<cause>" the ends (causes: roundEnd/outcomes.data.ts). */
export type Recipes = Partial<Record<"easy" | "expert" | "win" | `loss-${string}`, Recipe>>;
