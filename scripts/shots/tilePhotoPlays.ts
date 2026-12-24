/**
 * Plays of the tile photographs' own (tile-photos.ts), for a game whose looks recipe (round-ends/<id>.ts) has no mid-play or
 * stops at a moment that does not show the game at a glance. Real inputs on a real deal, as in recipe.ts.
 */
import type { PuzzleType } from "../../src/lib/duel/types";
import type { Recipe } from "./round-ends/recipe";

export const PHOTO_PLAYS: Partial<Record<PuzzleType, Recipe>> = {};
