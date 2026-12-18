/**
 * Trio's levels (Dec 2026; Joe's round 3 table, signed off 18 Dec 2026). Plain data: the deal (trio.server.ts
 * `generateTrio`) reads the level's goal, full-by and extras from standard/trioRules.ts, and the deck and table size from
 * trio.ts. Normal has no entry: twelve cards on the table, all four differences (shape, colour, count, fill), 10 trios.
 *
 * Every dealt table holds a trio whichever trios the player takes, as deep as the goal (`proveTrioDeal`), and every
 * level's deals reach 200 through the server's grade (scripts/trio-check.ts). Trio is not a one-answer game: any trio
 * on the table counts.
 */
import type { GameLevels } from "../gameLevels";

export type TrioLevelSettings = {
  /** Cards on the table. */
  table: number;
  /** Differences on the cards (Easy: shape, colour and fill, one mark on every card). */
  features: number;
  /** Trios to find for a finish. */
  goal: number;
};

const OPEN = { open: "any trio on the table counts; every dealt table is proved to hold one (scripts/trio-check.ts)" } as const;

export const LEVELS_TRIO: GameLevels<TrioLevelSettings> = {
  levels: {
    easy: { settings: { table: 12, features: 3, goal: 6 }, oneSolution: OPEN },
    hard: { settings: { table: 12, features: 4, goal: 12 }, oneSolution: OPEN },
    expert: { settings: { table: 9, features: 4, goal: 10 }, oneSolution: OPEN },
  },
};
